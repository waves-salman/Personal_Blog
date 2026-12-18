---
title: "From Word to Typst: Generating Factory Test Reports and Manuals in Milliseconds"
author: "Salman P Y"
pubDatetime: 2026-12-16T20:22:00+05:30
modDatetime: 2026-12-18T21:00:00+05:30
featured: true
draft: false
tags:
  - typst
  - ai-tooling
  - automation
  - python
  - workflow
description: >-
  Test reports, certificates, crate labels and a 56-page manual used to mean
  retyping the same customer details, hand calculations, and fighting Word.
  How a hardware engineer used AI coding agents to replace all of it with one
  offline tool, with measured benchmarks and the rules that kept the agents
  honest.
---

Every unit we ship comes with a stack of paperwork (test reports, certificates, a crate label, a user manual), each written at a different stage, from testing to packing. None of it is hard. All of it is tedious: the same customer details retyped into every document, test calculations worked out by hand, tables that break the moment Word decides to reflow a page, and every new manual started as a copy of the last one, then combed through for each rating and customer detail that had to change.

I'm a hardware guy, not a software developer. I still ended up building the tool that replaced that routine: enter the details once, and it produces all nine documents (90 pages) with the calculations done. I didn't hand-write its Python, JavaScript, or templates. AI coding agents wrote them. My part was deciding what the tool had to do, writing the rules the agents worked under, and checking every PDF.

This post covers the stack, the real numbers, and what AI agents could and couldn't do on their own.

## What I Built

Two tools share the same design:

- **A documentation suite.** Nine PDFs from one project file: test reports in filled-in and blank versions, an inspection report, four strict one-page documents (certificates, packing slip, crate label), and the 56-page manual.
- **An expense report generator.** A smaller tool with a live preview that redraws as you type.

Both run as normal Windows programs from a folder. No Python install, no terminal, no internet.

## Why Typst Instead of Word, LaTeX, or HTML-to-PDF

| Engine               | Compile speed        | What you must install        | Getting data in                | Page layout control        |
| :------------------- | :------------------- | :--------------------------- | :----------------------------- | :------------------------- |
| Word / Office macros | Slow                 | Microsoft Office             | Fragile (COM automation)       | Medium                     |
| LaTeX                | Seconds per document | Multi-GB TeX distribution    | Escape every special character | High                       |
| HTML-to-PDF          | Medium               | A bundled browser (~150 MB+) | Good                           | Medium (page-break quirks) |
| Typst (Python wheel) | Milliseconds         | A ~60 MB wheel, nothing else | Native JSON via `sys.inputs`   | High                       |

To be fair to the browser option: my packaged app is still 198 MB (99 MB zipped). Typst is 60 MB of that. Most of the rest is PDF and image libraries I chose to add (PyMuPDF 38 MB, NumPy 26 MB, Pillow 13 MB). The win isn't a tiny download. It's that nothing has to be installed on the factory PC.

The reason that mattered most is data injection. In a template-plus-LaTeX pipeline, a field like `100% R&D_cost: $45 & tax` breaks the build unless every `%`, `_`, `$`, and `&` is escaped. With Typst, the app passes the whole project as one JSON string and the template parses it. Every value is plain data. Nothing needs escaping.

## How It Fits Together

```mermaid
flowchart TB
  UI["Form UI (PyWebView / Edge WebView2)"] --> Val["Validation rules (Python)"]
  Val --> State["One JSON project file"]
  State --> Cache["Per-document input hash"]
  Cache --> Pool["Warm Typst compilers"]
  Pool --> T1["1-page certificates"]
  Pool --> T2["Test reports"]
  Pool --> T3["56-page manual"]
  T1 & T2 & T3 --> Preview["In-memory PNG preview"]
  T1 & T2 & T3 --> Export["Atomic PDF export"]
  T1 & T2 & T3 --> Tests["pytest layout checks"] --> Pkg["PyInstaller --onedir"]
```

Each layer has one job. The window is an HTML form running in Windows' built-in Edge WebView2. Python owns every calculation and rule check. The JSON file is the only source of truth. Typst only handles layout.

## The Template and the Safety Net

A Typst template reads the JSON payload and lays it out:

```typst
// templates/report.typ (Typst 0.15)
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

On the Python side, one long-lived `typst.Compiler` per template serves both the live preview (PNG) and the export (PDF). A `pytest` check guards the page budget:

```python
import base64
import io
import json

import typst
from pypdf import PdfReader

_COMPILER = typst.Compiler(
    "templates/report.typ",
    root="templates",
    font_paths=["./.font_cache"],  # only the ~20 fonts the templates use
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

That one-page assertion matters more than it looks. A few millimetres of extra padding, or a customer name longer than usual, pushes the signature block of a certificate onto a second page. Nobody notices until it's printed. With the check in the test suite, the build fails instead.

The manual gets stricter checks: a minimum number of PDF bookmarks, and a scan of the last line on every page so a section heading never sits alone at the bottom.

## Making It Fast

I re-ran every number below on the day this post was updated.

**Machine:** HP laptop, AMD Ryzen 3 5300U (4 cores / 8 threads), 8 GB RAM, NVMe SSD, Windows 11. **Software:** Python 3.13 with `typst` 0.15.0 for the suite; Python 3.14 with `typst` 0.15.2 for the expense tool.

**Method:** everything compiles in memory; nothing is written to disk. "Cold" means a fresh Python process compiling each template for the first time. "Warm" is the median of 10 compiles on the same compiler (20 for the expense tool). Each benchmark ran in three separate processes. The figures below are the range across the second and third runs. The first run was slower (the full suite took 1.8 s cold instead of 0.89 s) because Windows hadn't cached the files yet.

| What                                       | Cold       | Warm (median) |
| :----------------------------------------- | :--------- | :------------ |
| 1-page certificate or label                | 27–38 ms   | 4–7 ms        |
| 5-page test report                         | 63–74 ms   | 14 ms         |
| 10-page inspection report                  | 95–109 ms  | 19–23 ms      |
| 56-page manual                             | 400–430 ms | 61–70 ms      |
| All 9 documents (90 pages), one at a time  | ~890 ms    | 155–160 ms    |
| All 9 documents, 8 threads                 | n/a        | 78–103 ms     |
| Check which documents changed (all 9)      | n/a        | 33–41 ms      |
| Expense report PDF (incl. compiler setup)  | 145–170 ms | ~4 ms         |
| Expense report live preview (PNG, 120 PPI) | n/a        | ~19 ms        |

Five things got it there.

### 1. Don't Let Typst Scan Every Font on the PC

By default Typst scans the whole Windows font folder on first use. Pointing it at a small folder with hardlinks to only the 20 font files the templates use, and setting `ignore_system_fonts=True`, cut the first compile from 3.5 s to about 0.25 s in my coldest run, and from about 140 ms to about 27 ms once Windows had the files cached.

### 2. Keep One Compiler per Template Alive

Calling `typst.compile()` from scratch re-reads the template, fonts, and images every time. A `typst.Compiler` kept in memory remembers them. That alone takes the manual from about 420 ms to about 65 ms. Each compiler gets its own lock, so different templates can still compile in parallel threads. The parallel run finishes in about the time the manual takes on its own, which shows the compiles really do run concurrently: the manual is the floor.

### 3. Load Images Once, Not on Every Page

In Typst, an `image(...)` call inside a page header or background is re-processed on every page. Defining it once at the top of the file (`#let logo = image("logo.png")`) and reusing the variable fixes that. Together with the font folder and resized photos, it took the manual from about 4.5 s to about 0.42 s cold. This is the least obvious fix on the list.

### 4. Only Rebuild What Changed

Each document gets a SHA-256 hash of the JSON fields it actually uses, plus its template files. Change a date on the guarantee certificate and only that certificate recompiles. Checking all nine takes 33–41 ms:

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

### 5. Show the Window First, Load the Heavy Parts Later

Compile speed means nothing if the app takes several seconds to open. A tool that feels slow to launch gets used reluctantly, then not at all. So the window comes first: the form appears straight away, and only once it's on screen does a background thread import Typst and compile each template once in memory. By the time someone has typed a few fields, the compilers are already warm, and the first click on Generate is as fast as the hundredth. Heavy modules load only when a feature first needs them, not at startup.

Two Windows details made it feel solid. The live preview renders straight to memory as PNG, so an open PDF viewer can never lock a file the app needs. And exports go to a `.tmp` file first, then `os.replace()` swaps it in, so a crash never leaves a half-written PDF. The project file gets the same treatment, which makes export and import safe: one JSON file you can save, back up, email, or open on another PC, and a save interrupted by a crash or power cut can never leave it half-written.

## How the AI Part Actually Worked

Here's the claim, stated carefully: **you no longer need to be a programmer to build a tool like this. You do still need to be an engineer.**

The agents wrote the code. What they couldn't do was know what a correct test certificate looks like, which readings count as out of tolerance, or that a technician will leave a PDF open in Edge while hitting Generate again. Everything that made the tool trustworthy came from writing those things down.

Four habits made the difference.

**1. A rules file the agents read before every task.** The project has an `AGENTS.md` describing how the code must behave. For example:

- Never keep the window object in a public attribute. pywebview inspects public attributes and crashes on the native window handle (`0x80004002`).
- Write files to a temporary path, then replace. Never write over a file that might be open.
- Use forward slashes in every Typst path, even on Windows.
- Escape `@` in email addresses inside Typst, or it's read as a citation.

I didn't know most of these in advance. They came from things breaking: an agent made the mistake, I saw the failure, and the fix went into the rules file so the next session wouldn't repeat it.

**2. A test suite the agents must pass before saying "done."** The rules file says no task is finished until the 53-test suite passes. The packaging script refuses to build the `.exe` if any test fails. I can't review Python line by line, but I can read "53 passed" and open the PDFs.

**3. Pinned versions, because models write old Typst.** Models have seen far more LaTeX than Typst, and they confidently write syntax Typst has since replaced. My own rules file had the old `json.decode(...)` call in its example until I noticed, which meant the agents kept copying the deprecated form from my own instructions. Pinning `typst` in `requirements.txt` and keeping one known-good template in the repo keeps that in check: the compiler fails fast, and the agent fixes it against the reference.

**4. Designing the UI together, with hard constraints.** The agents can produce a working form in minutes. Getting one that is consistent and not confusing took many rounds. What helped most was giving them rules they couldn't argue with: the whole workflow must fit a 14-inch laptop screen without scrolling, the same action always looks the same, and nothing appears that the person at that stage doesn't need. Then I'd look at the result, point out what felt wrong, and go again.

The trap with agents is that the first version _looks_ finished: it runs, it's styled, it has every button. It's still a draft.

What worked best was using a stronger reasoning model at the start, to ask me questions, pin down the JSON structure, and design the checks. Then a faster model handled the day-to-day template and UI edits once those guardrails were in the repo.

## Where This Stack Hurts

- **Windows-only by design.** WebView2, `pythonnet`, `.bat` launchers, and Windows font paths are baked in. If you need macOS or Linux, use something else.
- **Corporate antivirus.** Unsigned executables can trigger Windows Defender or SmartScreen. Use `--onedir` (not `--onefile`, which unpacks to a temp folder on every launch) and `--noupx` to reduce false positives, and bundle your fonts.
- **When Word still wins.** If a customer, auditor, or legal team needs an editable `.docx` with Track Changes, Typst is the wrong tool.

## When to Use This Approach

Good fit:

- One set of data drives several documents that must agree with each other.
- The people using it need a desktop tool with zero setup.
- You want a live preview and automatic page-budget checks.

Skip it when:

- Recipients need editable Word files.
- Several people must edit the same data at once. This is a single-user desktop tool.

## What Changed

Each document is still made at its own stage. The difference is that the details are typed once, the calculations aren't done by hand, and every manual is generated for the unit it ships with, not edited from someone else's copy.

The bigger change is who can build tools like this. The hard part was never the Python. It was knowing what correct looks like and writing it down well enough that a machine could check it. Engineers already do that every day.

If you're sitting on a pile of templates at work, I'd like to hear what you'd automate first. Leave a comment below, or follow along via [RSS](/rss.xml) for the next posts in this series.
