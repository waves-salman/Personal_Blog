---
title: "Building Fast, Offline Document Generators with Typst, PyWebView, and AI"
author: "Salman P Y"
pubDatetime: 2026-12-16T20:22:00+05:30
featured: true
draft: false
tags:
  - typst
  - ai-tooling
  - automation
  - python
  - workflow
description: >-
  How a Python, PyWebView, and Typst desktop blueprint replaces fragile Word and
  Excel templates, backed by real compile benchmarks, live PNG previews, and
  automated layout gates.
---

One late engineering spec change rarely stays inside a single file. It ripples across test reports, blank shop-floor inspection sheets, compliance certificates, packing paperwork, and the equipment manual. Hunting through scattered Word and Excel templates by hand is slow and fragile, and one missed number breaks downstream traceability.

To replace that copy-paste loop, I built an offline Windows desktop pattern around **Python, `pywebview`, `typst`, `pytest`, and `PyInstaller`**, using AI coding tools to scaffold the UI and layout markup. On a 9-document, 90-page technical package, the warm parallel build finishes in **~153 ms**. On a lightweight 5-package expense tool, live in-app PNG previews render in **~21 ms** per keystroke.

## Why Typst Over Word, LaTeX, and Headless Chromium

When an AI coding assistant generates or refactors document layouts, the typesetting engine shapes both reliability and iteration speed.

| Engine                   | AI Readability          | Cold / Warm Compile | Packaging Footprint       | Native Data Injection          | Layout Determinism         |
| :----------------------- | :---------------------- | :------------------ | :------------------------ | :----------------------------- | :------------------------- |
| **Word / Office Macros** | Low (XML / COM)         | Slow                | Requires Office           | Fragile                        | Medium                     |
| **LaTeX**                | Medium (verbose macros) | Seconds to minutes  | Multi-GB TeX Live         | Template string escaping       | High                       |
| **HTML-to-PDF**          | High                    | Medium              | ~150 MB+ headless browser | Good                           | Medium (pagination quirks) |
| **Typst**                | **High (clean syntax)** | **ms-scale (Rust)** | **Single Python wheel**   | **Native JSON (`sys.inputs`)** | **High**                   |

Three technical properties matter most here:

1. **Zero escaping bugs via `sys.inputs`:** In a Jinja + LaTeX pipeline, an innocent field value like `100% R&D_cost: $45 & tax` breaks compilation unless every `%`, `_`, `$`, and `&` is escaped cleanly. Passing a JSON string into Typst via `sys.inputs` and parsing it inside the template treats every string as literal data by default.
2. **Sub-second Rust feedback loop:** Recompiling a single page takes milliseconds, which is fast enough to power both a live desktop preview and automated `pytest` layout assertions on every AI edit.
3. **Self-contained Python wheel:** Installing `typst` embeds the compiler directly in memory. Teammates do not need TeX Live, Microsoft Word, or a bundled headless Chromium binary.

## The Offline Desktop Architecture

To get adoption on a shop floor or in operations, an internal tool cannot require Python, Git, or a terminal. It needs to launch as a normal Windows desktop window from a portable folder.

```mermaid
flowchart LR
  UI["Form UI (PyWebView / Edge WebView2)"] --> Val["Domain Validation (Python DRC)"]
  Val --> State["Single JSON State"]
  State --> Cache["SHA-256 Input-Hash Cache"]
  Cache --> Pool["Persistent Typst Compiler Pool"]
  Pool --> T1["1-Page Certs"]
  Pool --> T2["Test Reports"]
  Pool --> T3["56-Page Manual"]
  T1 & T2 & T3 --> Preview["In-Memory PNG Live Preview (~21 ms)"]
  T1 & T2 & T3 --> Export["Atomic PDF Export"]
  T1 & T2 & T3 --> Tests["pytest Layout Audits"] --> Pkg["PyInstaller (--onedir --noupx)"]
```

The separation of concerns is strict: `pywebview` (backed by Windows' built-in Edge WebView2 runtime) handles only the HTML/CSS/JS form UI, Python owns every calculation and domain rule check before rendering, a single JSON file acts as the source of truth across all templates, and Typst handles only presentation.

## The Template, Live Preview & Automated Verification Loop

In Typst 0.13+, `json.decode(...)` was deprecated in favor of `json(bytes(...))`. Pinning your Typst version (`0.15.x` in these builds) and keeping one canonical template in the repository keeps both your code and AI-generated edits clean:

```typst
// templates/report.typ (Typst 0.15+)
#let data = json(bytes(sys.inputs.payload))

#set page(paper: "a4", margin: 18mm)
#set text(font: ("Segoe UI", "Arial"), size: 10pt)

= #data.title
*Reference:* #data.ref_id | *Date:* #data.date

#table(
  columns: (1fr, auto, auto),
  [*Item*], [*Category*], [*Amount*],
  ..data.items.map(item => (
    item.description,
    item.category,
    item.amount_formatted,
  )).flatten(),
)
```

On the Python side, keeping a persistent `typst.Compiler` instance warm lets you serve both fast PDF exports and instant base64 PNG previews for the UI, while `pytest` + `pypdf` gates every build:

```python
import base64
import io
import json
from pathlib import Path
import typst
from pypdf import PdfReader

_COMPILER = typst.Compiler(
    "templates/report.typ",
    root="templates",
    font_paths=["./.font_cache"],  # ~20 hardlinked .ttf files
    ignore_system_fonts=True,
)


def render_preview_pngs(payload: dict, ppi: float = 120.0) -> list[str]:
    pages = _COMPILER.compile(
        sys_inputs={"payload": json.dumps(payload, ensure_ascii=False)},
        format="png",
        ppi=ppi,
    )
    page_list = [pages] if isinstance(pages, bytes) else pages
    return [
        "data:image/png;base64," + base64.b64encode(p).decode("ascii")
        for p in page_list
    ]


def test_certificate_stays_single_page():
    pdf_bytes = _COMPILER.compile(
        sys_inputs={"payload": json.dumps({
            "title": "Compliance Certificate",
            "ref_id": "REF-001",
            "date": "2026-12-16",
            "items": [{"description": "Bench check", "category": "QA", "amount_formatted": "PASS"}],
        })}
    )
    reader = PdfReader(io.BytesIO(pdf_bytes))
    assert len(reader.pages) == 1
    assert "REF-001" in reader.pages[0].extract_text()
```

### Catching Silent Page Spills and Orphan Headings

The `pytest` gate pays for itself the first time an AI assistant tweaks table padding or a user enters a longer description. On a strict 1-page compliance certificate, a few extra millimeters of spacing silently pushes a signature block onto page 2. With `len(reader.pages) == 1` wired into the pre-packaging test run, that regression fails the build immediately instead of shipping to a technician.

For the 56-page equipment manual, page counts alone are not enough. Automated `PyMuPDF` checks in the test suite also verify the PDF outline bookmark count (`len(doc.get_toc()) >= 15`) and scan the last content line of every page to flag trailing orphan section headings or warning-box headers stranded at the bottom of a page. During development, `typst.compile(..., format="png")` also lets a vision-capable AI agent inspect clipped tables or awkward margins in the same sub-second loop.

## Four Systems Tricks That Keep It Feeling Instant

Internal tools lose users the moment they feel sluggish. Below are the measured numbers from both production builds (`typst==0.15.0` / `0.15.2`, `pywebview==6.2.1`, `pyinstaller==6.22.3`):

| Workload / Benchmark                         | Cold          | Warm (Persistent Compiler) | Notes                       |
| :------------------------------------------- | :------------ | :------------------------- | :-------------------------- |
| **Typst font scan (default system fonts)**   | ~2,735 ms     | N/A                        | Scans 500+ Windows fonts    |
| **Typst font scan (20-font hardlink cache)** | **~312 ms**   | N/A                        | **~8.8× faster** cold start |
| **Expense Report PDF (1 page)**              | ~261 ms       | **~4.4 ms**                | Median across 10 runs       |
| **Expense Live PNG Preview (120 PPI)**       | N/A           | **~20.6 ms**               | Base64 PNG straight to UI   |
| **1-page compliance / cert sheets**          | 35–44 ms      | **7–14 ms**                | 4 single-page templates     |
| **5-page technical reports**                 | 65–125 ms     | **16–19 ms**               | Populated & blank variants  |
| **10-page inspection reports**               | 95–120 ms     | **24–30 ms**               | Populated & blank variants  |
| **56-page equipment manual**                 | ~727 ms       | **~67 ms**                 | **~11× speedup** warm       |
| **Full 9-doc / 90-page suite**               | ~1.29 s (seq) | **~153 ms** (parallel)     | `ThreadPoolExecutor`        |
| **SHA-256 fingerprint check (all 9 docs)**   | N/A           | **~44 ms**                 | Skips unchanged PDFs        |

### 1. Skip Scanning 500+ Windows Fonts (~8.8× Faster Cold Start)

On Windows, a cold `typst.compile(...)` call spends roughly **2.7 seconds** scanning the system font directory. Creating a tiny cache directory in `%LOCALAPPDATA%` with hardlinks (`os.link`) to only the ~20 `.ttf` files the templates actually use, then passing `font_paths=[cache_dir]` and `ignore_system_fonts=True`, drops that cold-start scan to **~312 ms**.

### 2. Keep Persistent Per-Template `typst.Compiler` Instances Warm

Calling `typst.compile(path, ...)` from scratch re-parses the template and reloads fonts and images every time. Caching one `typst.Compiler` per template—protected by one `threading.Lock` per template—keeps the font book, parsed AST, and decoded images warm in memory while still allowing _different_ templates to compile concurrently in a `ThreadPoolExecutor`. That single change drops the 56-page manual from **727 ms** to **67 ms** and brings the entire 9-document, 90-page suite down to **~153 ms**.

### 3. Live PNG Preview and Atomic Writes (Killing Windows File Locks)

On Windows, if a teammate leaves an exported PDF open in Edge or Adobe Acrobat, Windows locks the file on disk and any rebuild crashes with `PermissionError`. Instead of writing temporary PDFs to disk and embedding a heavy PDF.js viewer, the Expense Report Generator renders pages directly to memory via `format="png"` (`ppi=120`) and streams base64 data URIs into the WebView2 pane in **~20.6 ms**. Zero disk I/O, zero file locks.

For final PDF exports, writing to a `.tmp` file first and swapping with `os.replace(tmp_path, dest)` guarantees a crash never leaves a half-written PDF, and catching `PermissionError` surfaces a clear prompt telling the user which open file is blocking the save.

### 4. Selective Input-Hash Caching

When a single JSON project drives 9 documents, changing a calibration date on a 1-page certificate should not recompile a 56-page manual. Hashing only the specific JSON keys each template consumes, plus the template file's own hash, checks all 9 documents in **~44 ms**:

```python
import hashlib
import json
from pathlib import Path


def doc_fingerprint(
    doc_id: str,
    payload: dict,
    watched_keys: tuple[str, ...],
    template_path: Path,
) -> str:
    slice_data = {k: payload.get(k) for k in watched_keys}
    h = hashlib.sha256()
    h.update(doc_id.encode("utf-8"))
    h.update(json.dumps(slice_data, sort_keys=True, ensure_ascii=False).encode("utf-8"))
    h.update(template_path.read_bytes())
    return h.hexdigest()
```

Combined with lazy-loading `typst` in a background thread after the PyWebView window paints (and keeping a clean dark UI with minimal clicks), the app feels responsive from the first second.

## One Blueprint, Two Scales

The same core architecture scaled across two very different tools:

- **Multi-Document Engineering Suite (Heavy End):** Generates 9 synchronized PDFs (90 total pages), including populated test reports, blank shop-floor sheets, strict 1-page compliance certificates, and a 56-page manual, from one JSON file. Packaged with `PyInstaller --onedir`, the folder is **~198 MB unpacked (~99 MB zipped)**. Notably, `pywebview` plus the WebView2 bridge and `pythonnet` is only **~2.4 MB**; `typst` is **~60 MB**; the remaining footprint comes from domain-specific CAD drawing and PDF auditing libraries (`PyMuPDF` ~38 MB, `NumPy` ~26 MB, `Pillow` ~13 MB, `ezdxf` ~1 MB).
- **Expense Report Generator (Light End):** Built with just five packages in `requirements.txt` (`pywebview`, `typst`, `pyinstaller`, `pytest`, `pypdf`). Using `--exclude-module` in PyInstaller to strip `tkinter`, `unittest`, `pytest`, and `pypdf` out of the runtime bundle keeps the final distribution lean while delivering **4.4 ms** warm PDF exports and **20.6 ms** live PNG previews.

## Where This Stack Hurts (Real Tradeoffs)

This blueprint is fast, not magic. Three real rough edges showed up in practice:

- **LLM Typst version drift:** Models have far more LaTeX than Typst in their training data and routinely hallucinate older Typst syntax (`locate` instead of `context`, `json.decode` instead of `json(bytes(...))`, or deprecated table arguments). Pinning `typst` in `requirements.txt`, keeping one canonical reference template in the repo, and letting the sub-second compiler fail fast keeps that drift contained.
- **PyInstaller friction on corporate Windows:** Unsigned executables can trigger Windows Defender or SmartScreen warnings. Prefer `--onedir` over `--onefile` to avoid multi-second temp-folder extraction on every launch, pass `--noupx` to reduce antivirus false positives, and always either bundle your `.ttf` fonts or use the Windows font hardlink cache so target machines never silently fall back to the wrong typeface.
- **When Word still wins:** If an external customer, auditor, or legal team requires an editable `.docx` file with Track Changes, Typst is the wrong tool.

## What AI Handled vs. What the Engineer Still Owns

The division of labor stayed clear across both projects. AI excelled at scaffolding the PyWebView HTML/CSS/JS forms, translating tabular layouts into Typst markup, writing hash-caching boilerplate, and generating `pytest` suites. Engineering judgment still owned the canonical JSON schema, domain validation rules (what counts as an out-of-tolerance reading), real-world edge cases like long text wrapping and Windows file locks, and final visual review of the PDFs.

In practice, pairing a stronger reasoning model upfront (to interview requirements, lock down the JSON schema, and design the verification gates) before dropping to a faster everyday coding model for incremental UI and template edits once those guardrails live in the repo gave the best speed-to-reliability ratio.

## When to Use This Stack (and When Not To)

**Great fit when:**

- One dataset drives multiple synchronized PDFs, certificates, or reports.
- Teammates need an offline Windows desktop tool with zero runtime setup.
- You want sub-second live previews and automated layout/page-budget tests.

**Skip it when:**

- Downstream recipients require editable `.docx` files.
- You need real-time multi-user cloud collaboration rather than a local desktop tool.
