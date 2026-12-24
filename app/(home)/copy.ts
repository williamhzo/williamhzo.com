import { paths } from "@/constants";

export const about = {
  title: "Hi",
  paragraphs: [
    "I’m William, a product engineer in Paris. I’m happiest where product, design and engineering overlap, which is how I usually end up doing all three.",
    "I trained as a mechanical engineer. I pulled metal parts apart in a test lab, helped build a 20,000 m² car park in Bordeaux and rolled out supply chain software for Airbus.",
    "Then I spent 13 months backpacking through 19 countries, teaching myself to code on the way. I came back, became the first frontend engineer at Mansa, and have been shipping products since.",
  ],
  languages: "French, English, Spanish and a little Portuguese",
  path: [
    { company: "Klap", role: "Product Engineer", years: "2026 – now" },
    {
      company: "Athena",
      role: "Staff Product Engineer",
      years: "2025 – 2026",
    },
    { company: "Shape", role: "Product Engineer", years: "2024 – 2026" },
    {
      company: "Deca",
      role: "Product Engineer, web and iOS",
      years: "2023 – 2026",
      note: "A social platform with 100K+ users",
    },
    {
      company: "Mansa",
      role: "Frontend Engineer, then Lead",
      years: "2020 – 2022",
      note: "First frontend hire, then a team of four",
    },
  ],
};

export const colophon = {
  text: "The fish is TypeScript on a canvas. No video, no library. Go on, poke it.",
  link: { label: "Read its source", url: paths.repo },
};

export const notFound = {
  title: "Something fishy",
  text: "This page doesn’t exist, or it swam off.",
  link: "Back to the homepage",
};
