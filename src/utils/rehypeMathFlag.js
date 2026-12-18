/**
 * Rehype plugin that runs after `rehype-katex` and records whether the
 * document rendered any math. It sets `hasMath: true` on the Astro
 * frontmatter, which the post page reads via `remarkPluginFrontmatter` to
 * load the KaTeX stylesheet only on posts that need it.
 */
export const rehypeMathFlag = () => (tree, file) => {
  const hasKatex = node => {
    const className = node.properties?.className;
    if (
      node.type === "element" &&
      Array.isArray(className) &&
      className.includes("katex")
    ) {
      return true;
    }
    return Array.isArray(node.children) && node.children.some(hasKatex);
  };

  if (!hasKatex(tree)) return;

  file.data.astro ??= {};
  file.data.astro.frontmatter ??= {};
  file.data.astro.frontmatter.hasMath = true;
};
