import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fromHtmlIsomorphic } from "hast-util-from-html-isomorphic";
import { createMermaidRenderer } from "mermaid-isomorphic";

/**
 * Rehype plugin that turns ```mermaid code blocks into inline SVG at build
 * time, with a committed on-disk cache.
 *
 * Each diagram is keyed by a hash of its source plus the Mermaid config and
 * stored as `src/assets/mermaid/<key>.svg`. On a cache hit the SVG is read
 * from disk, so hosted builds (e.g. Cloudflare) never need a browser. On a
 * miss the diagram is rendered with headless Chromium via mermaid-isomorphic
 * (Playwright) and written to the cache; commit the new file.
 */
const CACHE_DIR = path.resolve("src/assets/mermaid");

let renderer;

const isMermaidPre = node =>
  node.type === "element" &&
  node.tagName === "pre" &&
  node.children?.length === 1 &&
  node.children[0].type === "element" &&
  node.children[0].tagName === "code" &&
  (node.children[0].properties?.className ?? []).includes("language-mermaid");

const textOf = node =>
  node.type === "text"
    ? node.value
    : (node.children ?? []).map(child => textOf(child)).join("");

const collect = (node, found) => {
  if (!node.children) return;
  node.children.forEach((child, index) => {
    if (isMermaidPre(child)) {
      found.push({ parent: node, index, source: textOf(child).trim() });
    } else {
      collect(child, found);
    }
  });
};

async function renderToCache(job, mermaidConfig) {
  // Created lazily so cache-hit builds never launch a browser.
  renderer ??= createMermaidRenderer();
  const fail = cause =>
    new Error(
      `Mermaid diagram ${job.key} is not in src/assets/mermaid/ and could not ` +
        "be rendered here (it needs Playwright Chromium). Run `pnpm run build` " +
        "on a machine with `pnpm exec playwright install chromium`, then " +
        "commit the new src/assets/mermaid/*.svg file.",
      { cause }
    );

  let results;
  try {
    results = await renderer([job.source], {
      mermaidConfig,
      prefix: `mermaid-${job.key}`,
    });
  } catch (error) {
    throw fail(error);
  }
  const [result] = results;
  if (result.status === "rejected") throw fail(result.reason);

  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(job.file, result.value.svg, "utf8");
  return result.value.svg;
}

export const rehypeMermaidCached =
  ({ mermaidConfig = {} } = {}) =>
  async tree => {
    const jobs = [];
    collect(tree, jobs);
    if (jobs.length === 0) return;

    const configKey = JSON.stringify(mermaidConfig);

    for (const job of jobs) {
      job.key = createHash("sha256")
        .update(`${configKey}\n${job.source}`)
        .digest("hex")
        .slice(0, 16);
      job.file = path.join(CACHE_DIR, `${job.key}.svg`);

      const svg = existsSync(job.file)
        ? readFileSync(job.file, "utf8")
        : await renderToCache(job, mermaidConfig);

      const svgNode = fromHtmlIsomorphic(svg, { fragment: true }).children.find(
        child => child.type === "element" && child.tagName === "svg"
      );
      if (!svgNode) throw new Error(`Mermaid diagram ${job.key}: no <svg>`);
      job.parent.children[job.index] = svgNode;
    }
  };
