import type { StaticImageData } from "next/image";
import { paths } from "@/constants";
import athena from "@/public/work/athena.webp";
import klap from "@/public/work/klap.webp";
import quartier from "@/public/work/quartier.webp";
import scenes from "@/public/work/scenes.webp";
import shape from "@/public/work/shape.webp";

export type ProjectProps = {
  title: string;
  /** What was missing, then what William did about it. */
  description: string;
  role?: string;
  years?: string;
  /** Up to three short things a reader can check. */
  facts?: string[];
  /** Where the code is public. */
  source?: { label: string; url: string };
  url: string;
  domain: string;
  image: StaticImageData;
  alt: string;
  ground: string;
  ink: string;
  /** The part of the picture that stays when it is cropped, and on phones. */
  focus: string;
  focusSmall: string;
  /** The part that stays in a frame close to square. */
  focusSquare: string;
  /** The shape of the picture on phones, where the usual one cuts through something. */
  ratioSmall?: string;
};

/** Each project gets a screen in a colour from the work itself. */
export const projects: ProjectProps[] = [
  {
    title: "Scenes",
    description:
      "The best independent radio stations each hide behind their own tiny play button. I designed and built one good player for them all.",
    role: "Design and engineering",
    years: "2026 – now",
    facts: [
      "190+ handpicked stations in 40+ countries",
      "On the web and Android, iPhone in beta",
      "Live from a narrowboat, a container and a park kiosk",
    ],
    url: paths.scenes,
    domain: "scenesradio.com",
    image: scenes,
    alt: "The Scenes homepage: a row of radio stations, each with a play button, and the live player below",
    ground: "#ea1aff",
    ink: "#0d0d0f",
    focus: "50% 0",
    focusSmall: "0 0",
    focusSquare: "0 0",
  },
  {
    title: "Klap",
    description:
      "Startups outgrow their tools fast. I design and build the next ones, from strategy and UX to full-stack code.",
    role: "Product Engineer",
    years: "2026 – now",
    facts: [
      "A small team of former startup operators",
      "Custom tools, automation and AI workflows",
      "Scenes is one of its in-house products",
    ],
    url: paths.klap,
    domain: "klap.cc",
    image: klap,
    alt: "The Klap homepage: “Your unfair advantage” over a close-up of a red tulip",
    ground: "#ff5b52",
    ink: "#2b0a0c",
    focus: "50% 0",
    focusSmall: "0 0",
    focusSquare: "0 0",
  },
  {
    title: "Quartier",
    description:
      "Every Parisian knows the best arrondissement, and no two agree. I built a map that ranks all 20, so they can argue about the data instead.",
    role: "Solo project",
    years: "2026",
    facts: [
      "10 dimensions, from housing prices to nightlife",
      "Official open data, in French and English",
      "Open source, MIT license",
    ],
    source: { label: "Quartier on GitHub", url: paths.quartierRepo },
    url: paths.quartier,
    domain: "quartier.sh",
    image: quartier,
    alt: "Quartier’s map of Paris, with the 20 arrondissements shaded by score",
    ground: "#a9cbff",
    ink: "#0b2a8f",
    focus: "0 0",
    focusSmall: "100% 0",
    focusSquare: "100% 0",
    ratioSmall: "11 / 10",
  },
  {
    title: "Shape",
    description:
      "Shape is an Ethereum network for digital art. I designed and built marketplaces, agentic fintech products and the open-source kit builders start from.",
    role: "Product Engineer",
    years: "2024 – 2026",
    facts: [
      "Builder Kit, an open-source starter for onchain apps",
      "An MCP server that lets AI agents read the chain",
      "Hackathons, guides and most of the docs",
    ],
    source: { label: "Shape on GitHub", url: paths.shapeRepos },
    url: paths.shape,
    domain: "shape.network",
    image: shape,
    alt: "The Shape homepage: “The network for onchain objects”",
    ground: "#ffd900",
    ink: "#17150f",
    focus: "50% 0",
    focusSmall: "50% 0",
    focusSquare: "50% 0",
  },
  {
    title: "Athena",
    description:
      "An aircraft part leaves its story in emails, PDFs and spreadsheets. I built shared digital records for aerospace parts, from architecture to design.",
    role: "Staff Product Engineer",
    years: "2025 – 2026",
    facts: [
      "Several products, from infrastructure to interface",
      "Back to aerospace, after Airbus supply chain work",
    ],
    url: paths.athena,
    domain: "athena.aero",
    image: athena,
    alt: "The Athena homepage: “Keep aviation moving” beside a wireframe jet engine",
    ground: "#d9d4ff",
    ink: "#3a2ec4",
    focus: "0 0",
    focusSmall: "100% 50%",
    focusSquare: "0 50%",
    ratioSmall: "24 / 25",
  },
];
