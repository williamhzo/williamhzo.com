import { paths } from "@/constants";

export const about = {
  title: "Hi",
  paragraphs: [
    "I’m William, a product engineer in Paris. I figure out what to build, design it and write the code, usually in that order.",
    "I trained as a mechanical engineer. I pulled industrial parts apart in a test lab, helped build a 20,000 m² car park in Bordeaux and rolled out supply chain software for Airbus as a Capgemini consultant.",
    "Then I spent 13 months backpacking through 19 countries, teaching myself to code on the way. I came back, became the first frontend engineer at Mansa and ended up leading a team of four. Since then: a social app, an Ethereum network, aircraft parts and a lot of radio.",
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
      note: "Loans for freelancers. Hired six frontend engineers",
    },
    {
      company: "Capgemini",
      role: "Consultant",
      years: "2017 – 2019",
      note: "Purchasing, then supply chain software for Airbus",
    },
  ],
};

export const colophon = {
  text: "The fish is drawn in TypeScript, on a canvas. Go on, poke it.",
  link: { label: "Read its source", url: paths.fish },
};

export const notFound = {
  title: "Something fishy",
  text: "This page doesn’t exist, or it swam off.",
  link: "Back to the homepage",
};
