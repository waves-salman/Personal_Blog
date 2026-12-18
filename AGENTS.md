# AGENTS.md

## Project Architecture
- **Framework**: Astro 7 (Static Output) using AstroPaper v7. Check `src/content.config.ts`, `astro-paper.config.ts`, and `astro.config.ts` before editing schema or site config.
- **Content**: Blog posts live in `src/content/posts/`; static pages (such as `about.md`) live in `src/content/pages/`.
- **Portfolio & Comments**: Lightweight `/projects` page backed by `src/data/projects.ts`; vanilla-JS Giscus comments live in `src/components/Comments.astro` (configured in `src/data/giscus.ts` and mounted via `src/custom/PostEnd.astro`).
- **Styling**: Tailwind CSS v4 (`src/styles/global.css`). Keep custom CSS minimal and use AstroPaper's CSS variables (`--background`, `--foreground`, `--accent`, `--border`).
- **Math & Diagrams**:
  - Inline math: `$E = mc^2$`; display math: `$$...$$` (build-time via `remark-math` + `rehype-katex` inside `astro.config.ts`'s `unified(...)` processor). Escape literal currency dollars (`\$`) in prose so two prices in one paragraph don't trigger math mode. KaTeX CSS is not global: `rehypeMathFlag` sets `hasMath`, and `PostLayout.astro` links the stylesheet only on posts that render math.
  - Diagrams: Fenced ` ```mermaid ` blocks become inline SVG at build time via `src/utils/rehypeMermaidCached.js`. Rendered SVGs are cached in `src/assets/mermaid/<hash>.svg` and **must be committed**: Cloudflare and CI builds have no Chromium and only read the cache. After adding or editing a diagram, run `pnpm run build` locally (needs `pnpm exec playwright install chromium` once per machine) and commit the new SVG. No Mermaid JS ships to the browser; light/dark colours come from the `svg[id^="mermaid"]` overrides in `src/styles/global.css`. Prefer `flowchart TB` so diagrams stay legible in the 768px column.
- **Headers**: Security headers (CSP, HSTS, etc.) and cache rules live in `public/_headers`. Adding a third-party script, iframe, or analytics beacon requires updating the CSP there.
- **Fonts**: Served as `woff2` only via Astro's `fonts` config; add a weight only if a class actually uses it.
  - Schematics/waveforms/photos: Store optimized, EXIF-stripped `.svg` or `.webp` assets in `src/assets/images/<post-slug>/` and reference via relative Markdown paths (`../../assets/images/<post-slug>/<filename>`).
- **Client-Side JS**: Keep client JS near zero—do not add React/Vue/heavy UI libraries. Any inline script (e.g., Giscus theme sync) must handle Astro `<ClientRouter />` soft navigations (`astro:page-load` / `astro:after-swap` / `data-astro-rerun`).

## Engineering, Privacy & Publishing Guardrails
- **Public repo hygiene**: Never commit `_inbox/`, unfinished `draft: true` posts, local machine paths (`C:\Users\...`), client/employer names, proprietary schematics, internal IP/MAC/serial data, or raw unoptimized photos with EXIF metadata.
- **Config edits**: Always merge into `astro.config.ts`'s `unified(...)` processor and `integrations`—never overwrite AstroPaper's built-in plugins (`rehypeCallouts`, `rehypeInlineToc`, `rehypeTableWrapper`) or Shiki transformers.
- **Verification**: Every change must pass `pnpm run check` (`eslint`, `prettier --check`, `astro check`, Astro static build, Pagefind indexing, and `copy-pagefind.mjs`; run `pnpm run format` if formatting fails) cleanly on Windows before committing. Always ask before running `git commit` or `git push`.
