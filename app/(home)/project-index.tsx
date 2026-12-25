"use client";

import Link from "next/link";
import { carryOn } from "./header";
import styles from "./work.module.css";

/** All the work by name, for who came for one thing. */
export function ProjectIndex({
  stops,
}: {
  stops: { title: string; stop: string }[];
}) {
  return (
    <nav
      data-index
      data-stop={stops[0].stop}
      aria-label="Projects"
      className={styles.index}
    >
      {stops.map(({ title, stop }) => (
        <Link key={stop} href={`#${stop}`} onClick={carryOn}>
          {title}
        </Link>
      ))}
    </nav>
  );
}
