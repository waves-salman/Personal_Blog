/**
 * Rehype plugin that runs after `rehype-mermaid` and wraps each inline
 * Mermaid SVG in a focusable, horizontally scrollable `div.diagram-wrapper`.
 * On phones the SVG keeps a readable minimum width (see global.css) and
 * scrolls inside the post instead of shrinking its labels to a few pixels.
 */
export const rehypeDiagramWrapper = () => tree => {
  const isMermaidSvg = node =>
    node.type === "element" &&
    node.tagName === "svg" &&
    String(node.properties?.id ?? "").startsWith("mermaid");

  const wrap = node => {
    if (!node.children) return;
    node.children = node.children.map(child => {
      if (isMermaidSvg(child)) {
        return {
          type: "element",
          tagName: "div",
          properties: {
            className: ["diagram-wrapper"],
            tabIndex: 0,
            role: "region",
            ariaLabel: "Diagram",
          },
          children: [child],
        };
      }
      wrap(child);
      return child;
    });
  };

  wrap(tree);
};
