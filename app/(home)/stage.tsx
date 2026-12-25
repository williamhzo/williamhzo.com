"use client";

import {
  useCallback,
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
  // Pinned, it is on screen by now, even if the dive still has it larger than the window.
  if (isCalmNow()) target.scrollIntoView({ block: "nearest" });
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
const isCalmNow = () => window.matchMedia(CALM).matches;

function watchCalm(onChange: () => void) {
  const calm = window.matchMedia(CALM);
  calm.addEventListener("change", onChange);
  return () => calm.removeEventListener("change", onChange);
}

function onClick(event: MouseEvent<HTMLElement>) {
  dropHash(event);
  // A screen reader can press what is not on screen, without a pointer or the focus.
  const pressed = (event.target as Element).closest(
    "[data-project] :is(a, button)",
  );
  if (pressed && !event.detail && pressed !== document.activeElement)
    bringUp(pressed, event.currentTarget);
}

/** Which link had the focus when the page went away, for when it is back. */
let left = -1;

/** The page, with a canvas over the screen for the fish. */
export function Stage({ children }: { children: ReactNode }) {
  const start = useCallback((page: HTMLDivElement | null) => {
    const canvas = page?.querySelector<HTMLCanvasElement>(":scope > canvas");
    if (!page || !canvas) return;
    const links = [...page.querySelectorAll("a")];
    const unmount = mountBlink(page, canvas);
    let settling = 0;
    let landing = 0;
    let link: HTMLElement | undefined = links[left];
    const land = () => {
      const { top = 0, bottom = 0 } = link?.getBoundingClientRect() ?? {};
      if (bottom > 0 && top < window.innerHeight)
        link?.focus({ preventScroll: true });
      link = undefined;
      focusOnSeen(isCalmNow());
    };
    // The scroll follows an address. Some browsers take the focus away again after it.
    const onArrival = () => {
      cancelAnimationFrame(landing);
      window.clearTimeout(settling);
      landing = requestAnimationFrame(land);
      settling = window.setTimeout(land, 300);
    };
    onArrival();
    window.addEventListener("popstate", onArrival);
    return () => {
      window.removeEventListener("popstate", onArrival);
      cancelAnimationFrame(landing);
      window.clearTimeout(settling);
      left = links.findIndex((link) => link === document.activeElement);
      unmount();
    };
  }, []);
  const isCalm = useSyncExternalStore(watchCalm, isCalmNow, () => false);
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
