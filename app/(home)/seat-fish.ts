import { POKE } from "./pufferfish";

/** Where projects slide over each other, the next one takes over as it covers the last. Elsewhere, once it is what you are reading. */
const STACKED =
  "(min-width: 64rem) and (min-height: 34rem) and (min-aspect-ratio: 7/5)";

/**
 * The fish stays in the sentence until that scrolls away. Then it sits on the
 * title being read, or waits on the next one. It puffs up the first time you
 * reach the end.
 */
export function seatFish(page: HTMLElement | null) {
  if (!page) return;
  const seats = [...page.querySelectorAll<HTMLElement>("[data-seat]")];
  const [first, ...others] = seats;
  const last = seats[seats.length - 1];
  const y = (seat: HTMLElement) =>
    seat.getBoundingClientRect().bottom / window.innerHeight;
  const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isStacked = window.matchMedia(STACKED);
  let current = first;
  let greeting = 0;
  let hasGreeted = false;

  function update() {
    const isAtEnd =
      document.documentElement.scrollHeight -
        window.scrollY -
        window.innerHeight <
      40;
    const reach = isStacked.matches ? 0.72 : 0.45;
    const shown = others.filter((seat) => y(seat) > 0.04 && y(seat) < 0.95);
    const next = isAtEnd
      ? last
      : y(first) > 0.25
        ? first
        : (shown.findLast((seat) => y(seat) < reach) ?? shown[0] ?? current);

    if (isAtEnd && !greeting && !hasGreeted && !isCalm.matches)
      greeting = window.setTimeout(() => {
        hasGreeted = true;
        page!.dispatchEvent(new Event(POKE));
      }, 1000);
    if (!isAtEnd) {
      window.clearTimeout(greeting);
      greeting = 0;
    }

    current.toggleAttribute("data-fish", current === next);
    next.setAttribute("data-fish", "");
    current = next;
  }

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  return () => {
    window.clearTimeout(greeting);
    window.removeEventListener("scroll", update);
    window.removeEventListener("resize", update);
  };
}
