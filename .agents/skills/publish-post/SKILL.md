---
name: publish-post
description: >-
  Use this skill when the user wants to convert a Markdown draft staged in `_inbox/`
  into a validated, sanitized, publish-ready AstroPaper blog post, optimize and
  strip EXIF from referenced images, run privacy/currency-dollar checks, and verify
  the local build before pushing to `main`.
---

# Publish Post Workflow

When asked to publish a draft from `_inbox/` (with an optional target slug):

1. **Inspect Collection Schema & Callout Support**:
   - Read `src/content.config.ts` to confirm the exact blog content directory (`src/content/posts`) and required frontmatter fields (`title`, `pubDatetime`, `description`, `tags`, `draft`, etc.).
   - Check `astro.config.ts` to confirm `rehypeCallouts` is active (preserving Obsidian `> [!note]` / `> [!warning]` / `> [!tip]` syntax natively).

2. **Normalize Frontmatter**:
   - Build valid YAML frontmatter matching `src/content.config.ts`.
   - Set `pubDatetime` to the current IST ISO-8601 timestamp (`YYYY-MM-DDTHH:mm:ss+05:30`) unless specified.
   - Keep `draft: false` only when preparing the final commit after local preview approval; never commit unfinished `draft: true` files to the public repository.

3. **Migrate, Optimize & Strip EXIF from Media**:
   - Scan the draft for Obsidian embeds (`![[file.png]]`, `![[file.png|alt]]`) and Markdown images (`![alt](...)`), resolving them inside `_inbox/`.
   - Run the bundled `sharp` helper:
     `node .agents/skills/publish-post/scripts/optimize-media.mjs <source-image> src/assets/images/<slug>`
     - Strips all EXIF/GPS/camera metadata from every raster image.
     - Converts rasters larger than 500 KB to lossless `.webp` (sharp waveforms/UI captures); preserves `.svg` untouched; normalizes filenames to kebab-case.
   - Rewrite image links in the post to relative Astro asset paths (`../../assets/images/<slug>/<filename>`).

4. **Translate Obsidian Syntax**:
   - Resolve `[[Note Name|Alias]]` / `[[Note Name]]`: link to an existing published post slug if one matches, otherwise replace with clean plain text (`Alias` or `Note Name`).
   - Preserve Obsidian callouts (`> [!note]`, `> [!tip]`, `> [!warning]`) natively since `rehypeCallouts` is configured in `astro.config.ts`.

5. **Mandatory Pre-Publish Redaction & Math Lint**:
   - Scan the converted Markdown (and image filenames/alt text) and explicitly report any hits before writing/committing:
     - **Privacy/IP**: Windows/local paths (`C:\Users\`, `/Users/`), client/employer names, internal project codes, API keys/tokens, private IPs/MACs/serial numbers.
     - **KaTeX / Dollar Collisions**: Unbalanced `$` / `$$` delimiters, or unescaped literal currency `$` (e.g., `\$5`, `\$25`) outside code fences that would accidentally trigger inline math.
   - Stop and ask the user if any potential proprietary/private detail appears.

6. **Build, Preview & Confirm**:
   - Write the post to `src/content/posts/<slug>.md`.
   - Run `pnpm run build` and verify zero TypeScript, Astro, KaTeX, asset, or Pagefind errors.
   - Remind the user to inspect via `pnpm run preview` (checking light/dark theme, KaTeX rendering, Mermaid diagrams, and `<ClientRouter />` navigation).
   - Summarize all changed files, confirm `_inbox/` remains untracked, and ask for explicit approval before running `git commit` and `git push origin main`.
