import { POKE } from "./engine";
import { clamp, type Pupil } from "./pufferfish";
import { play } from "./acts";

/** The closing words start flat and stand up as they come into view, until they fill the screen. */
export function rise(page: HTMLElement, height: number, still: boolean) {
  const riser = page.querySelector<HTMLElement>("[data-riser]")!;
  const contact = riser.closest("footer")!;
  const box = contact.getBoundingClientRect();
  if (box.top > height) return;
  const aside = contact.querySelector("div")!.getBoundingClientRect();
  const em = Number.parseFloat(getComputedStyle(riser).fontSize);
  // Room for the fish, puffed, between the words and the text above them.
  const room = box.bottom - aside.bottom - em * 0.62 - em * 0.12;
  const full = clamp(room / (em * 0.72), 1, 2.6);
  const progress = still
    ? 1
    : clamp(1 - box.top / Math.min(height, box.height), 0, 1);
  const eased = 1 - (1 - progress) ** 2;
  riser.style.transform = `scaleY(${(0.3 + (full - 0.3) * eased).toFixed(4)})`;
}

/** Titles on upright screens are as tall as the room above the text and picture lets them be. */
export function standUp(page: HTMLElement) {
  const titles = [...page.querySelectorAll<HTMLElement>("[data-tall]")];
  const sizing = new ResizeObserver(() => {
    for (const title of titles) {
      const natural = title.firstElementChild as HTMLElement;
      const tall = clamp(title.clientHeight / natural.offsetHeight, 1, 3.2);
      title.style.setProperty("--tall", tall.toFixed(3));
    }
  });
  titles.forEach((title) => sizing.observe(title));
  return () => sizing.disconnect();
}

/** Shows what the fish does: once as the page opens, and once when you reach the end. */
export function greet(page: HTMLElement) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const timers: number[] = [];
  let farewell = 0;
  let hasSaidBye = false;
  const poke = () => page.dispatchEvent(new Event(POKE));

  if (!calm.matches && window.scrollY < 80) {
    timers.push(window.setTimeout(poke, 700));
    // The air it lets out blows the last word away.
    timers.push(
      window.setTimeout(() => {
        const word = page.querySelector<HTMLElement>("[data-act='dash']");
        if (word) play(word);
      }, 2680),
    );
  }

  return {
    update(isAtEnd: boolean) {
      if (isAtEnd && !farewell && !hasSaidBye && !calm.matches)
        farewell = window.setTimeout(() => {
          hasSaidBye = true;
          poke();
        }, 900);
      if (!isAtEnd && farewell) {
        window.clearTimeout(farewell);
        farewell = 0;
      }
    },
    stop() {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(farewell);
    },
  };
}

/** A move this long, in screens, is a jump to another place and not a scroll. */
export const JUMP = 1.2;
/** How much of a dive goes by in a second after such a jump. */
const FLIGHT = 1.25;

/** Follows a value that jumps with every notch of the wheel. */
export function createScrub() {
  let value = 0;
  let isFlying = false;
  return (wanted: number, dt: number, jump: number) => {
    // A link into the work flies there slowly enough to see it. Jumping back up settles at once.
    if (jump > JUMP) isFlying = true;
    const move =
      (wanted - value) * (1 - Math.exp(-(jump < -JUMP ? Infinity : dt) * 16));
    value += isFlying ? Math.min(move, dt * FLIGHT) : move;
    if (Math.abs(wanted - value) < 0.0005) {
      value = wanted;
      isFlying = false;
    }
    return value;
  };
}

/** Shows a layer through the pupil. It is dark until the pupil is wide enough to see in. */
export function createView(layer: HTMLElement) {
  const inside = layer.firstElementChild as HTMLElement;
  const veil = layer.querySelector<HTMLElement>("[data-veil]")!;
  return {
    through({ x, y, radius }: Pupil) {
      const { left, top } = layer.getBoundingClientRect();
      const reach = Math.hypot(window.innerWidth, window.innerHeight) / 2;
      const wide = clamp(radius / reach, 0, 1);
      const at = `${(x - left).toFixed(1)}px ${(y - top).toFixed(1)}px`;
      layer.style.clipPath = `circle(${(radius ? radius + 1 : 0).toFixed(1)}px at ${at})`;
      inside.style.transformOrigin = at;
      inside.style.transform = `scale(${(1.35 - 0.35 * wide).toFixed(4)})`;
      const dark = 1 - clamp((wide - 0.12) / 0.6, 0, 1);
      veil.style.opacity = dark.toFixed(3);
      layer.toggleAttribute("data-dark", dark > 0.5);
    },
    shut() {
      layer.style.clipPath = "circle(0)";
    },
    open() {
      layer.style.clipPath = "none";
      inside.style.transform = "";
      veil.style.opacity = "0";
      layer.removeAttribute("data-dark");
    },
  };
}
