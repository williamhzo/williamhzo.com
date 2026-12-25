"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import styles from "./home.module.css";

/** The next Tab carries on from here. */
function focusOn(place: HTMLElement | null) {
  if (!place) return;
  place.tabIndex = -1;
  place.focus({ preventScroll: true });
}

/** What is pinned comes earlier in the page than the spot it is shown at. */
export function focusOnHash(hash: string, isProject = false) {
  const stop = CSS.escape(hash.slice(1));
  // The row of names has the same stop as the first project.
  const pinned = `${isProject ? "[data-project]" : ""}[data-stop="${stop}"]`;
  focusOn(document.querySelector(pinned) ?? document.getElementById(stop));
}

/** For when the browser went back to where you were, and left the focus behind. */
export function focusOnSeen() {
  const { innerWidth, innerHeight } = window;
  const { top, bottom } = document.activeElement!.getBoundingClientRect();
  if (bottom > 0 && top < innerHeight) return;
  const seen = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  focusOn(
    seen?.closest<HTMLElement>("[data-stop], section, footer") ??
      // Halfway through a blink there is nothing to point at.
      document.querySelector<HTMLElement>("[data-seen] > [data-shown]") ??
      document.querySelector("header"),
  );
}

export function carryOn({ currentTarget }: MouseEvent<HTMLAnchorElement>) {
  const { hash } = currentTarget;
  const isProject = !!currentTarget.closest("[data-index]");
  window.setTimeout(() => focusOnHash(hash, isProject));
}

export function Header() {
  return (
    <header data-stop="top" className={styles.header}>
      <p>William</p>
      <nav className={styles.nav}>
        <Link href="#work" onClick={carryOn}>
          Work
        </Link>
        <Link href="#about" onClick={carryOn}>
          About
        </Link>
        <Link href="#writing" onClick={carryOn}>
          Writing
        </Link>
        <Link href="#contact" onClick={carryOn}>
          Get in touch
        </Link>
      </nav>
    </header>
  );
}
