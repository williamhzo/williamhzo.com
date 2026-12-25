"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import styles from "./home.module.css";

/** The next Tab carries on from here. */
function focusOn(place: HTMLElement) {
  place.tabIndex = -1;
  place.focus({ preventScroll: true });
}

/** What is pinned comes earlier in the page than the spot a link leads to. */
export function carryOn(event: MouseEvent<HTMLAnchorElement>) {
  if (isForNewTab(event)) return;
  const { hash } = event.currentTarget;
  // The row of names has the same stop as the first project.
  const isProject = event.currentTarget.closest("[data-index]");
  const pinned = `${isProject ? "[data-project]" : ""}[data-stop="${hash.slice(1)}"]`;
  const place = document.querySelector<HTMLElement>(
    `${pinned}, section${hash}, footer${hash}`,
  );
  if (place) window.setTimeout(() => focusOn(place));
}

export const isForNewTab = ({ metaKey, ctrlKey, shiftKey }: MouseEvent) =>
  metaKey || ctrlKey || shiftKey;

/** What the scroll is on. It knows the project before the blink has shown it. */
function findSeen(isCalm: boolean) {
  const middle = window.innerHeight / 2;
  const find = (selector: string, y: number) =>
    [...document.querySelectorAll<HTMLElement>(selector)].findLast(
      (one) => one.getBoundingClientRect().top <= y,
    );
  const look = find("[data-looks] > *", isCalm ? middle : 1);
  return (
    find("section, footer", middle) ??
    document.querySelector<HTMLElement>(
      look ? `[data-project][data-stop="${look.id}"]` : "header",
    )!
  );
}

/** For when the browser went to a place on its own, and left the focus elsewhere. */
export function focusOnSeen(isCalm: boolean) {
  const focused = document.activeElement!;
  // A page opened at the top starts there by itself.
  if (focused === document.body && !window.scrollY) return;
  const seen = findSeen(isCalm);
  const isPinned = focused.closest("[data-stop]");
  const { top, bottom } = focused.getBoundingClientRect();
  const isStillGood = isPinned
    ? seen.matches("[data-project]") && focused.closest("[data-index]")
    : focused !== document.body && bottom > 0 && top < window.innerHeight;
  if (!isStillGood && !seen.contains(focused)) focusOn(seen);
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
