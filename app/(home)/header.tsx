"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import styles from "./home.module.css";

/**
 * The next Tab carries on from the place a link leads to. What is pinned comes
 * earlier in the page than the spot it is shown at.
 */
export function carryOn({ currentTarget }: MouseEvent<HTMLAnchorElement>) {
  const stop = currentTarget.hash.slice(1);
  const place =
    document.querySelector<HTMLElement>(`[data-stop="${stop}"]`) ??
    document.getElementById(stop);
  if (!place) return;
  place.tabIndex = -1;
  window.setTimeout(() => place.focus({ preventScroll: true }));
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
