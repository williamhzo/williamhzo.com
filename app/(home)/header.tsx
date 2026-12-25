"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import styles from "./home.module.css";

/**
 * The next Tab carries on from the place a hash names. What is pinned comes
 * earlier in the page than the spot it is shown at.
 */
export function focusOn(hash: string, isProject = false) {
  const stop = CSS.escape(hash.slice(1));
  // The row of names has the same stop as the first project.
  const pinned = `${isProject ? "[data-project]" : ""}[data-stop="${stop}"]`;
  const place =
    document.querySelector<HTMLElement>(pinned) ??
    document.getElementById(stop);
  if (!place) return;
  place.tabIndex = -1;
  place.focus({ preventScroll: true });
}

export function carryOn({ currentTarget }: MouseEvent<HTMLAnchorElement>) {
  const { hash } = currentTarget;
  const isProject = !!currentTarget.closest("[data-index]");
  window.setTimeout(() => focusOn(hash, isProject));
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
