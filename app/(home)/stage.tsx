"use client";

import {
  useCallback,
  useRef,
  useSyncExternalStore,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { mountBlink } from "./blink";
import { SETTLE } from "./engine";
import { condensed } from "./font";
import { focusOnHash, focusOnSeen } from "./header";
import styles from "./home.module.css";

/**
 * What can take the focus in a pinned layer always counts as on screen, even before its turn or
 * after it. Reaching it with the keyboard goes to the moment it is shown.
 */
function goToFocused({ target, currentTarget }: FocusEvent<HTMLElement>) {
  if (!target.matches(":is(a, button):focus-visible")) return;
  const stop = target.closest<HTMLElement>("[data-stop]")?.dataset.stop;
  if (!stop) return;
  document.getElementById(stop)?.scrollIntoView();
  target.scrollIntoView({ block: "nearest" });
  currentTarget.dispatchEvent(new Event(SETTLE));
}

/**
 * Going back to an address with a hash lands on what the hash names, wherever
 * you were. Without it the browser goes back to where you left.
 */
function dropHash(event: MouseEvent<HTMLElement>) {
  const link = (event.target as Element).closest("a");
  if (!window.location.hash || !link) return;
  // This page stays where it is when a link opens another tab or an email.
  const isElsewhere = link.target || link.origin !== window.location.origin;
  if (isElsewhere || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, "", pathname + search);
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
    if (focused.current < 0) focusOnHash(window.location.hash);
    else links[focused.current].focus({ preventScroll: true });
    const unmount = mountBlink(page, canvas);
    let settling = 0;
    // The scroll comes back after this, and the project with it.
    const onBack = () => {
      window.clearTimeout(settling);
      settling = window.setTimeout(focusOnSeen, 300);
    };
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
      window.clearTimeout(settling);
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
      onClickCapture={dropHash}
      className={`${condensed.variable} ${styles.page}`}
    >
      <canvas aria-hidden="true" className={styles.canvas} />
      {children}
    </div>
  );
}
