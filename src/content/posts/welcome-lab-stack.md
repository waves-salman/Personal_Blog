---
title: "Lab Notebook Stack: Bring-Up & Smoke Test"
author: "Salman P Y"
pubDatetime: 2026-12-14T21:45:00+05:30
featured: true
draft: false
tags:
  - meta
  - tooling
  - bring-up
description: >-
  Day-1 smoke test verifying Shiki code highlighting, KaTeX math, theme-synced
  Mermaid diagrams, Obsidian callouts, static SVGs, and Pagefind search.
---

This post serves as the Day-1 smoke test (`bringup-smoke-sentinel`) for **Salman's Engineering Lab**—built on AstroPaper with zero-runtime-cost static hosting on Cloudflare Pages (\$0/month, and \$0 extra for cookie-free Web Analytics).

## Callouts & Authoring Notes

> [!note]
> Obsidian-style callouts (`> [!note]`, `> [!tip]`, `> [!warning]`) are rendered natively at build time via `rehype-callouts` and styled to match AstroPaper's light and dark themes.

> [!tip]
> Literal currency values like \$0 or \$25 must be escaped as `\$` in prose so two prices in one paragraph do not trigger inline KaTeX math mode.

> [!warning]
> Never commit `_inbox/` drafts, `draft: true` posts, local machine paths, or unstripped camera photos to the public repository.

## Shiki Code & Diff Highlighting

A minimal register bring-up snippet in C, followed by a configuration diff:

```c
#include <stdint.h>

#define GPIO_MODER (*(volatile uint32_t *)0x40020000U)

void led_init(void) {
  GPIO_MODER &= ~(0x3U << 10);
  GPIO_MODER |= (0x1U << 10); // PA5 push-pull output
}
```

```diff
- const timeoutMs = 1000;
+ const timeoutMs = 2500; // Allow PLL lock before SPI probe
```

## Build-Time KaTeX Math

Inline equations such as $E = mc^2$ and an RC low-pass cutoff $f_c = \frac{1}{2\pi R C}$ render directly to static HTML with zero client JavaScript.

Wide multi-term display equations scroll horizontally inside `.katex-display` on narrow mobile viewports without breaking page width:

$$
H(j\omega) = \frac{V_{\text{out}}(j\omega)}{V_{\text{in}}(j\omega)} = \frac{1}{1 + j\omega R_1 C_1 + (j\omega)^2 L_1 C_1 + j\omega R_2 C_2 + \frac{R_1}{R_{\text{load}}} + (j\omega)^3 L_1 C_1 R_2 C_2}
$$

## Theme-Synced Mermaid Diagrams

The diagram below renders client-side via `astro-mermaid` and updates when toggling Light/Dark mode or navigating via `<ClientRouter />`:

```mermaid
flowchart LR
  A["Draft in _inbox/"] --> B["publish-post skill"]
  B --> C{"Privacy & $ lint"}
  C -->|Pass| D["Astro + KaTeX Build"]
  D --> E["Cloudflare Pages"]
```

## Static SVG Asset Pipeline

Optimized `.svg` and EXIF-stripped `.webp` assets live under `src/assets/images/<post-slug>/`:

![Engineering Lab Publishing Pipeline](../../assets/images/welcome-lab-stack/pipeline-diagram.svg)

## Comments Readiness

Vanilla-JS Giscus comments are scaffolded in `src/components/Comments.astro` and mounted in `src/custom/PostEnd.astro`, guarded behind `src/data/giscus.ts` (`enabled: false`) until GitHub Discussions IDs are configured on the public repository.
