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
}

export const PROJECTS: Project[] = [
  {
    title: "Engineering Lab Blog & Publishing Pipeline",
    summary:
      "Static AstroPaper engineering notebook with build-time KaTeX, theme-synced Mermaid diagrams, EXIF-stripped media pipeline, and Pagefind search.",
    category: "ai-tooling",
    status: "active",
    tags: ["astro", "katex", "mermaid", "cloudflare-pages"],
    postSlug: "welcome-lab-stack",
  },
  // Example Hardware Entry:
  // {
  //   title: "USB-PD Programmable Bench Supply",
  //   summary: "Compact KiCad rev-A board with INA226 telemetry and soft-start sequencing.",
  //   category: "hardware",
  //   status: "in-progress",
  //   tags: ["kicad", "usb-pd", "power-electronics"],
  //   repoUrl: "https://github.com/waves-salman/<repo>",
  //   postSlug: "usb-pd-bringup",
  // },
  // Example Firmware Entry:
  // {
  //   title: "RP2040 DMA Logic Analyzer Firmware",
  //   summary: "Zero-copy PIO + DMA capture engine streaming over USB CDC.",
  //   category: "firmware",
  //   status: "completed",
  //   tags: ["c", "rp2040", "pio", "dma"],
  // },
];
