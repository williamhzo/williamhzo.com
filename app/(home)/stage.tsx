"use client";

import type { ReactNode } from "react";
import { Special_Gothic_Condensed_One } from "next/font/google";
import { mountHoppingFish } from "./hopping-fish";
import styles from "./home.module.css";
import { seatFish } from "./seat-fish";

const condensed = Special_Gothic_Condensed_One({
  subsets: ["latin"],
  variable: "--font-condensed",
  weight: "400",
});

/** The page, with a canvas that stays over the screen for a fish that moves between seats. */
export function Stage({ children }: { children: ReactNode }) {
  return (
    <div
      data-home
      className={`${condensed.variable} ${styles.page}`}
      ref={seatFish}
    >
      <canvas
        ref={mountHoppingFish}
        aria-hidden="true"
        className="pointer-events-none sticky top-0 z-10 -mb-[100dvh] block h-dvh w-full"
      />
      {children}
    </div>
  );
}
