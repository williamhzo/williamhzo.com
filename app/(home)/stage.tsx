"use client";

import {
  useCallback,
  useRef,
  useSyncExternalStore,
  type FocusEvent,
  type ReactNode,
} from "react";
import { Special_Gothic_Condensed_One } from "next/font/google";
import { mountBlink } from "./blink";
import { SETTLE } from "./engine";
import styles from "./home.module.css";

const condensed = Special_Gothic_Condensed_One({
  subsets: ["latin"],
  variable: "--font-condensed",
  weight: "400",
});

/**
 * A link in a pinned layer always counts as on screen, even before its turn or
 * after it. Reaching it with the keyboard goes to the moment it is shown.
 */
function goToFocused({ target, currentTarget }: FocusEvent<HTMLElement>) {
  if (!target.matches("a:focus-visible")) return;
  const stop = target.closest<HTMLElement>("[data-stop]")?.dataset.stop;
  if (!stop) return;
  document.getElementById(stop)?.scrollIntoView();
  target.scrollIntoView({ block: "nearest" });
  currentTarget.dispatchEvent(new Event(SETTLE));
}

const CALM = "(prefers-reduced-motion: reduce)";

function watchCalm(onChange: () => void) {
  const calm = window.matchMedia(CALM);
  calm.addEventListener("change", onChange);
  return () => calm.removeEventListener("change", onChange);
}

/** The page, with a canvas over the screen for the fish. */
export function Stage({ children }: { children: ReactNode }) {
  // Which link had the focus, for when the page starts over.
  const focused = useRef(-1);
  const start = useCallback((page: HTMLDivElement | null) => {
    const canvas = page?.querySelector<HTMLCanvasElement>(":scope > canvas");
    if (!page || !canvas) return;
    const links = [...page.querySelectorAll("a")];
    links[focused.current]?.focus({ preventScroll: true });
    const unmount = mountBlink(page, canvas);
    return () => {
      focused.current = links.findIndex(
        (link) => link === document.activeElement,
      );
      unmount();
    };
  }, []);
  const isCalm = useSyncExternalStore(
    watchCalm,
    () => window.matchMedia(CALM).matches,
    () => false,
  );
  return (
    <div
      // Starts over, so that nothing of a dive halfway through is left behind.
      key={String(isCalm)}
      id="top"
      data-home
      ref={start}
      onFocus={goToFocused}
      className={`${condensed.variable} ${styles.page}`}
    >
      <canvas aria-hidden="true" className={styles.canvas} />
      {children}
    </div>
  );
}
