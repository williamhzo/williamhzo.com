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
import { focusOnSeen, isForNewTab } from "./header";
import styles from "./home.module.css";

/**
 * What can take the focus in a pinned layer always counts as on screen, even before its turn or
 * after it. Reaching it with the keyboard goes to the moment it is shown.
 */
function goToFocused({ target, currentTarget }: FocusEvent<HTMLElement>) {
  if (target.matches(":is(a, button):focus-visible"))
    bringUp(target, currentTarget);
}

function bringUp(target: Element, page: HTMLElement) {
  const stop = target.closest<HTMLElement>("[data-stop]")?.dataset.stop;
  if (!stop) return;
  document.getElementById(stop)?.scrollIntoView();
  target.scrollIntoView({ block: "nearest" });
  page.dispatchEvent(new Event(SETTLE));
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
  if (isElsewhere || isForNewTab(event)) return;
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, "", pathname + search);
}

const CALM = "(prefers-reduced-motion: reduce)";

function watchCalm(onChange: () => void) {
  const calm = window.matchMedia(CALM);
  calm.addEventListener("change", onChange);
  return () => calm.removeEventListener("change", onChange);
}

function onClick(event: MouseEvent<HTMLElement>) {
  dropHash(event);
  // A screen reader can press what is not on screen, without a pointer or the focus.
  const pressed = (event.target as Element).closest("a, button");
  if (pressed && !event.detail && pressed !== document.activeElement)
    bringUp(pressed, event.currentTarget);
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
    let settling = 0;
    let landing = 0;
    // The scroll follows an address, and the project follows the scroll.
    const onArrival = () => {
      cancelAnimationFrame(landing);
      window.clearTimeout(settling);
      landing = requestAnimationFrame(focusOnSeen);
      settling = window.setTimeout(focusOnSeen, 300);
    };
    onArrival();
    window.addEventListener("popstate", onArrival);
    return () => {
      window.removeEventListener("popstate", onArrival);
      cancelAnimationFrame(landing);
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
      onClickCapture={onClick}
      className={`${condensed.variable} ${styles.page}`}
    >
      <canvas aria-hidden="true" className={styles.canvas} />
      {children}
    </div>
  );
}
