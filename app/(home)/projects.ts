import type { ComponentType } from "react";
import type { StaticImageData } from "next/image";
import { paths } from "@/constants";
import athena from "@/public/work/athena.webp";
import klap from "@/public/work/klap.webp";
import quartier from "@/public/work/quartier.webp";
import scenes from "@/public/work/scenes.webp";
import shape from "@/public/work/shape.webp";
import { Dial } from "./toys/dial";
import { Dots } from "./toys/dots";
import { Fan } from "./toys/fan";
import { Paris } from "./toys/paris";
import { Tulip } from "./toys/tulip";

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
  Toy: ComponentType;
  /** What to do with it, for as long as nobody has. */
  /** On the button that plays the toy. */
  hint: string;
};

/** Each project gets a screen in a colour from the work itself. */
export const projects: ProjectProps[] = [
  {
    title: "Scenes",
    description:
      "Every independent radio station hides behind its own tiny play button. I designed and built one player for the good ones.",
    role: "Design and engineering",
    years: "2026 – now",
    facts: [
      "About 190 handpicked stations in 42 countries",
      "One lives on a narrowboat, one in a shipping container",
      "On the web and Google Play, iPhone on TestFlight",
    ],
    url: paths.scenes,
    domain: "scenesradio.com",
    image: scenes,
    alt: "The Scenes homepage: a row of radio stations, each with a play button, and the live player below",
    ground: "#ea1aff",
    ink: "#0d0d0f",
    Toy: Dial,
    hint: "Turn the dial",
  },
  {
    title: "Klap",
    description:
      "Startups run on workflows nobody designed. At Klap, I work out what should replace them, then design and build it.",
    role: "Product Engineer",
    years: "2026 – now",
    facts: [
      "Three people and an AI called Lisa",
      "Custom tools, sales ops and AI for tech startups",
      "Scenes is one of its in-house products",
    ],
    url: paths.klap,
    domain: "klap.cc",
    image: klap,
    alt: "The Klap homepage: “Your unfair advantage” over a close-up of a red tulip",
    ground: "#ff5b52",
    ink: "#2b0a0c",
    Toy: Tulip,
    hint: "Get closer",
  },
  {
    title: "Quartier",
    description:
      "Every Parisian knows the best arrondissement, and no two agree. I built a map that ranks all 20, so they can argue about the data instead.",
    role: "Solo project",
    years: "2026",
    facts: [
      "10 dimensions, from housing prices to nightlife",
      "Tourists and families get different rankings",
      "Open data, open source, in French and English",
    ],
    source: { label: "Quartier on GitHub", url: paths.quartierRepo },
    url: paths.quartier,
    domain: "quartier.sh",
    image: quartier,
    alt: "Quartier’s map of Paris, with the 20 arrondissements shaded by score",
    ground: "#a9cbff",
    ink: "#0b2a8f",
    Toy: Paris,
    hint: "Next in line",
  },
  {
    title: "Shape",
    description:
      "Shape is an Ethereum network for NFTs. I designed and built marketplaces and agentic fintech products, plus the tools other developers start from.",
    role: "Product Engineer",
    years: "2024 – 2026",
    facts: [
      "Builder Kit, an open-source starter for onchain apps",
      "An MCP server that lets AI agents read the chain",
      "Ran hackathons, wrote guides and docs",
    ],
    source: { label: "Builder Kit on GitHub", url: paths.builderkit },
    url: paths.shape,
    domain: "shape.network",
    image: shape,
    alt: "The Shape homepage: “The network for onchain objects”",
    ground: "#ffd900",
    ink: "#17150f",
    Toy: Dots,
    hint: "Give it a poke",
  },
  {
    title: "Athena",
    description:
      "An aircraft part’s history sits in emails, PDFs and spreadsheets. I built shared digital records for aerospace parts, from architecture to design.",
    role: "Staff Product Engineer",
    years: "2025 – 2026",
    facts: [
      "For repair shops, their customers and their suppliers",
      "One record per part, a separate view for each company",
    ],
    url: paths.athena,
    domain: "athena.aero",
    image: athena,
    alt: "An earlier Athena homepage: “Keep aviation moving” beside a wireframe jet engine",
    ground: "#d9d4ff",
    ink: "#3a2ec4",
    Toy: Fan,
    hint: "Give it a spin",
  },
];
