# AGENTS.md

## Project Architecture
- **Framework**: Astro 7 (Static Output) using AstroPaper v7. Check `src/content.config.ts`, `astro-paper.config.ts`, and `astro.config.ts` before editing schema or site config.
- **Content**: Blog posts live in `src/content/posts/`; static pages (such as `about.md`) live in `src/content/pages/`. The Tags nav link appears automatically once there are `MIN_POSTS_FOR_TAGS` (5) published posts (`src/components/Header.astro`); its absence below that is intended.
- **Portfolio & Comments**: Lightweight `/projects` page backed by `src/data/projects.ts`; vanilla-JS Giscus comments live in `src/components/Comments.astro` (configured in `src/data/giscus.ts` and mounted via `src/custom/PostEnd.astro`).
- **Styling**: Tailwind CSS v4 (`src/styles/global.css`). Keep custom CSS minimal and use AstroPaper's CSS variables (`--background`, `--foreground`, `--accent`, `--border`).
- **Math & Diagrams**:
  - Inline math: `$E = mc^2$`; display math: `$$...$$` (build-time via `remark-math` + `rehype-katex` inside `astro.config.ts`'s `unified(...)` processor). Escape literal currency dollars (`\$`) in prose so two prices in one paragraph don't trigger math mode. KaTeX CSS is not global: `rehypeMathFlag` sets `hasMath`, and `PostLayout.astro` links the stylesheet only on posts that render math.
  - Schematics/waveforms/photos: Store optimized, EXIF-stripped `.svg` or `.webp` assets in `src/assets/images/<post-slug>/` and reference via relative Markdown paths (`../../assets/images/<post-slug>/<filename>`).
  - Diagrams: Fenced ` ```mermaid ` blocks become inline SVG at build time via `src/utils/rehypeMermaidCached.js`. Rendered SVGs are cached in `src/assets/mermaid/<hash>.svg` and **must be committed**: Cloudflare and CI builds have no Chromium and only read the cache. After adding or editing a diagram, run `pnpm run build` locally (needs `pnpm exec playwright install chromium` once per machine) and commit the new SVG. No Mermaid JS ships to the browser; light/dark colours come from the `svg[id^="mermaid"]` overrides in `src/styles/global.css`. Prefer `flowchart TB` so diagrams stay legible in the 768px column.
- **Headers**: Security headers (CSP, HSTS, etc.) and cache rules live in `public/_headers`. Adding a third-party script, iframe, or analytics beacon requires updating the CSP there. `astro preview` ignores `_headers`, so verify header/CSP changes on the deployed site (browser console on a post, comments, and search).
- **Fonts**: Served as `woff2` only via Astro's `fonts` config; add a weight only if a class actually uses it.
- **Client-Side JS**: Keep client JS near zero—do not add React/Vue/heavy UI libraries. Any inline script (e.g., Giscus theme sync) must handle Astro `<ClientRouter />` soft navigations (`astro:page-load` / `astro:after-swap` / `data-astro-rerun`).

## Engineering, Privacy & Publishing Guardrails
- **Public repo hygiene**: Never commit `_inbox/`, `.claude/` (local tooling), unfinished `draft: true` posts, local machine paths (`C:\Users\...`), client/employer names, proprietary schematics, internal IP/MAC/serial data, or raw unoptimized photos with EXIF metadata.
- **Posts about work tools**: Describe them without employer, customer, or workplace specifics. Screenshots and sample PDFs come from a fake demo project, never real output (blurring leaks). Benchmark claims state the method, machine specs, and ranges; re-measure with the scripts in `_inbox/bench/` (use runs 2–3) rather than copying figures from another project's README.
- **Editing a published post**: Bump `modDatetime` on substantial rewrites. Renaming a heading changes its anchor, so update any `postHash` in `src/data/projects.ts` that pointed at it.
- **Config edits**: Always merge into `astro.config.ts`'s `unified(...)` processor and `integrations`—never overwrite AstroPaper's built-in plugins (`rehypeCallouts`, `rehypeInlineToc`, `rehypeTableWrapper`) or Shiki transformers.
- **Verification**: Every change must pass `pnpm run check` (`eslint`, `prettier --check`, `astro check`, Astro static build, Pagefind indexing, and `copy-pagefind.mjs`; run `pnpm run format` if formatting fails) cleanly on Windows before committing. Always ask before running `git commit` or `git push`.

## Build Traps
- **Build like Cloudflare.** Cloudflare builds from a fresh clone with no Chromium, while a local build can pass on Astro's cached renders. Before trusting a change that touches Markdown/rehype plugins or diagrams, delete `.astro/` and `node_modules/.astro/`, set `PLAYWRIGHT_BROWSERS_PATH` to a non-existent folder, and run `pnpm exec astro build`. It must pass.
- **Static imports in remark/rehype plugins.** They run after Vite's module runner closes, so an `import()` inside a plugin fails with "Vite module runner has been closed". Import everything at the top of the file.
