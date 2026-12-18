# Salman P Y

Notes on hardware, firmware, and engineering tools.

**Live site:** <https://blog.salmanpy.workers.dev/>

## Stack

- **Framework:** [Astro 7](https://astro.build/) (static output) based on [AstroPaper](https://github.com/satnaing/astro-paper)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Math & Diagrams:** Build-time KaTeX (`remark-math` + `rehype-katex`), Mermaid pre-rendered to theme-aware inline SVG (rendered locally with Playwright Chromium, cached in `src/assets/mermaid/`, so hosted builds need no browser)
- **Search & Comments:** [Pagefind](https://pagefind.app/) static search and lazy-mounted [Giscus](https://giscus.app/) comments
- **Hosting:** Cloudflare Workers Static Assets (`wrangler.jsonc` + `public/_headers`)

## Commands

| Command                 | Action                                                                    |
| :---------------------- | :------------------------------------------------------------------------ |
| `pnpm install`          | Install dependencies                                                      |
| `pnpm dev`              | Start local dev server at `localhost:4321`                                |
| `pnpm run build`        | Run `astro check`, build static site, index with Pagefind, and copy index |
| `pnpm run preview`      | Preview the production build locally                                      |
| `pnpm run lint`         | Run ESLint                                                                |
| `pnpm run format:check` | Check Prettier formatting                                                 |
| `pnpm run check`        | Run lint, format check, and full production build (mirrors CI)            |
| `pnpm run verify`       | Run full check, then open production preview in browser                   |

## License

Built on [AstroPaper](https://github.com/satnaing/astro-paper) (MIT License — see [LICENSE](LICENSE)).
