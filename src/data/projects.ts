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
      "Offline Windows desktop tool (Python, PyWebView, Typst, PyInstaller) compiling 9 synchronized technical PDFs (90 pages) from one validated JSON state in ~153 ms warm.",
    category: "ai-tooling",
    status: "active",
    tags: ["typst", "python", "pywebview", "automation"],
    postSlug: "typst-ai-document-automation",
    postLinkLabel: "Architecture write-up",
  },
  {
    title: "Offline Expense Report Generator",
    summary:
      "Lightweight 5-package desktop expense tool with live ~21 ms in-memory Typst PNG previews, atomic PDF exports, and automated pytest layout checks.",
    category: "ai-tooling",
    status: "active",
    tags: ["typst", "python", "pywebview", "pytest"],
    postSlug: "typst-ai-document-automation",
    postHash: "one-blueprint-two-scales",
    postLinkLabel: "Case study",
  },
];
