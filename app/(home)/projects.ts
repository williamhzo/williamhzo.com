import type { StaticImageData } from "next/image";
import { paths } from "@/constants";
import athena from "@/public/work/athena.webp";
import maximals from "@/public/work/maximals.webp";
import quartier from "@/public/work/quartier.webp";
import shape from "@/public/work/shape.webp";

export type ProjectProps = {
  title: string;
  description: string;
  url: string;
  domain: string;
  image: StaticImageData;
  ground: string;
  ink: string;
  /** The letter the fish sits on. */
  seat: string;
  /** The part of the picture that stays when it is cropped, and on phones. */
  focus: string;
  focusSmall: string;
  /** The shape of the picture on phones, where the usual one cuts through something. */
  ratioSmall?: string;
  /** Another colour for the back of the fish, where its own would disappear. */
  back?: string;
};

/** Each project gets a screen in a colour from the work itself. */
export const projects: ProjectProps[] = [
  {
    title: "Maximals",
    description:
      "Designed and built the product experience and onchain interactions for this art collection by MACBETH.",
    url: paths.maximals,
    domain: "maximals.shape.network",
    image: maximals,
    ground: "#0e4f47",
    ink: "#f6e7d6",
    seat: "i",
    focus: "35% 70%",
    focusSmall: "35% 50%",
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
    seat: "i",
    focus: "0 0",
    focusSmall: "100% 0",
    ratioSmall: "11 / 10",
  },
  {
    title: "Shape",
    description: "The network for onchain objects.",
    url: paths.shape,
    domain: "shape.network",
    image: shape,
    ground: "#ffd900",
    ink: "#17150f",
    seat: "a",
    focus: "50% 0",
    focusSmall: "50% 0",
    back: "#ff9a2b",
  },
  {
    title: "Athena Research",
    description: "Keep aviation moving.",
    url: paths.athena,
    domain: "athenaresearch.xyz",
    image: athena,
    ground: "#d9d4ff",
    ink: "#3a2ec4",
    seat: "e",
    focus: "0 0",
    focusSmall: "100% 50%",
    ratioSmall: "24 / 25",
  },
];
