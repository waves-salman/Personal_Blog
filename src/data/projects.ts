export type ProjectCategory = "hardware" | "firmware" | "ai-tooling";

export type ProjectStatus = "active" | "in-progress" | "completed" | "archived";

export interface Project {
  title: string;
  summary: string;
  category: ProjectCategory;
  status: ProjectStatus;
  tags: string[];
  repoUrl?: string;
  postSlug?: string;
  postHash?: string;
  postLinkLabel?: string;
}

export const PROJECTS: Project[] = [
  {
    title: "Multi-Document Engineering Suite Generator",
    summary:
      "Offline Windows desktop tool (Python, PyWebView, Typst, PyInstaller) that compiles 9 synchronized technical PDFs (90 pages) from one validated JSON file in about 0.1 s warm. Built with AI coding agents.",
    category: "ai-tooling",
    status: "active",
    tags: ["typst", "python", "pywebview", "automation"],
    postSlug: "typst-ai-document-automation",
    postLinkLabel: "Architecture write-up",
  },
  {
    title: "Offline Expense Report Generator",
    summary:
      "Lightweight 5-package desktop expense tool with ~19 ms in-memory Typst PNG previews, ~4 ms PDF exports, and automated pytest layout checks.",
    category: "ai-tooling",
    status: "active",
    tags: ["typst", "python", "pywebview", "pytest"],
    postSlug: "typst-ai-document-automation",
    postHash: "what-i-built",
    postLinkLabel: "Case study",
  },
];
