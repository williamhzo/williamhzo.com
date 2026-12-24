import type { StaticImageData } from "next/image";
import { paths } from "@/constants";
import athena from "@/public/work/athena.webp";
import klap from "@/public/work/klap.webp";
import quartier from "@/public/work/quartier.webp";
import scenes from "@/public/work/scenes.webp";
import shape from "@/public/work/shape.webp";

export type ProjectProps = {
  title: string;
  description: string;
  url: string;
  domain: string;
  image: StaticImageData;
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
      "Designed and built a live player for handpicked independent radio stations around the world.",
    url: paths.scenes,
    domain: "scenesradio.com",
    image: scenes,
    ground: "#ea1aff",
    ink: "#0d0d0f",
    focus: "50% 0",
    focusSmall: "0 0",
    focusSquare: "0 0",
  },
  {
    title: "Klap",
    description:
      "Building and shipping products for tech startups, from strategy and UX to full-stack code.",
    url: paths.klap,
    domain: "klap.cc",
    image: klap,
    ground: "#ff5b52",
    ink: "#2b0a0c",
    focus: "50% 0",
    focusSmall: "0 0",
    focusSquare: "0 0",
  },
  {
    title: "Quartier",
    description:
      "Built a liveability map of Paris based on French open data, helping people find their ideal neighborhood.",
    url: paths.quartier,
    domain: "quartier.sh",
    image: quartier,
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
      "Designed and built marketplaces, agentic fintech products and open-source builder tools.",
    url: paths.shape,
    domain: "shape.network",
    image: shape,
    ground: "#ffd900",
    ink: "#17150f",
    focus: "50% 0",
    focusSmall: "50% 0",
    focusSquare: "50% 0",
  },
  {
    title: "Athena",
    description:
      "Built shared digital records for aerospace parts, from architecture to design.",
    url: paths.athena,
    domain: "athena.aero",
    image: athena,
    ground: "#d9d4ff",
    ink: "#3a2ec4",
    focus: "0 0",
    focusSmall: "100% 50%",
    focusSquare: "0 50%",
    ratioSmall: "24 / 25",
  },
];
