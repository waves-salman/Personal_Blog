// Public CV data rendered by `src/pages/cv.astro`.
// Keep strictly to standard public resume details: omit phone numbers,
// street addresses, client/customer names, and proprietary metrics.

export type CvLink = {
  label: string;
  url: string;
};

export type CvExperience = {
  role: string;
  organization: string;
  period: string;
  location?: string;
  highlights: string[];
  tags?: string[];
};

export type CvProject = {
  name: string;
  summary: string;
  period?: string;
  tech: string[];
  url?: string;
  postSlug?: string;
};

export type CvSkillGroup = {
  category: string;
  items: string[];
};

export type CvEducation = {
  degree: string;
  institution: string;
  period: string;
  details?: string;
};

export type CvData = {
  header: {
    name: string;
    role: string;
    location?: string;
    summary: string;
    email: string;
    links: CvLink[];
  };
  experience: CvExperience[];
  projects: CvProject[];
  skills: CvSkillGroup[];
  education: CvEducation[];
  lastUpdated: string;
};

export const CV: CvData = {
  header: {
    name: "Salman P Y",
    role: "Power Electronics Engineer",
    location: "Ernakulam, India",
    summary:
      "Industrial battery chargers, PCB hardware, and embedded control — from KiCad schematics through bring-up, testing, and field commissioning.",
    email: "hello@salmanpy.dev",
    links: [
      {
        label: "LinkedIn",
        url: "https://www.linkedin.com/in/salman-py/",
      },
    ],
  },
  experience: [
    {
      role: "Power Electronics Engineer",
      organization: "Waves Electronics Pvt. Ltd.",
      period: "July 2023 – Present",
      location: "Ernakulam, India",
      highlights: [
        "KiCad schematics and PCB layouts for gate-driver, power-interface, and analog support circuits, including bring-up and legacy board modernization.",
        "Hardware and PCB design for industrial SCR-based battery chargers and a 20 kHz SiC MOSFET charger prototype.",
        "On-site commissioning, service, and fault diagnosis for utility and marine battery charger installations.",
      ],
      tags: ["KiCad", "SCR Chargers", "SiC / IGBT", "Bring-Up"],
    },
  ],
  projects: [
    {
      name: "Industrial PSFB Battery Charger Prototype",
      summary:
        "20 kHz isolated 2.4 kW (24 V, 100 A) charger prototype: 3-phase rectifier feeding a SiC MOSFET Phase-Shifted Full-Bridge stage, modeled in PLECS and controlled with TI C2000 (F28379D).",
      tech: ["PSFB", "SiC MOSFET", "PLECS", "TI C2000"],
    },
    {
      name: "Low-Side Shunt Battery Discharge Indicator",
      summary:
        "Shunt-sensing detector using differential filtering, active hysteresis, and a low-noise power architecture to extract weak discharge signals in heavy SCR switching noise.",
      tech: ["Analog", "Differential Filtering", "KiCad"],
    },
  ],
  skills: [
    {
      category: "Hardware & Power",
      items: ["KiCad", "Gate drivers", "PSFB", "SiC / IGBT", "SCR systems"],
    },
    {
      category: "Embedded & Tools",
      items: ["TI C2000 (F28379D)", "STM32G4", "PLECS", "LTspice", "Lab debug"],
    },
  ],
  education: [
    {
      degree: "B.Tech in Electrical & Electronics Engineering",
      institution: "SCMS School of Engineering & Technology",
      period: "2019 – 2023",
      details: "Ernakulam, India",
    },
  ],
  lastUpdated: "2026-12-24",
};
