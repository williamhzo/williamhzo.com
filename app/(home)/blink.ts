import { createSeating, mountEngine } from "./engine";
import { drawEyelids } from "./eyelids";
import { createLooks } from "./looks";
import { clamp } from "./pufferfish";
import { createScrub, createView, greet, rise, JUMP } from "./scenes";

/** Seconds for the lids to meet, and to stay together. */
const SHUTTING = 0.13;
const HELD = 0.04;
/** How far they come down on their own while you scroll towards the next project. */
const HEAVY = 0.36;

/** Once behind the eye you stay there, and every blink is a change of project. */
export function mountBlink(page: HTMLElement, canvas: HTMLCanvasElement) {
  const dive = page.querySelector<HTMLElement>("[data-dive]")!;
  const view = createView(page.querySelector<HTMLElement>("[data-through]")!);
  const layers = [...page.querySelectorAll<HTMLElement>("[data-project]")];
  const inside = layers[0].parentElement!;
  const index = inside.querySelector<HTMLElement>("[data-index]")!;
  const names = [...index.querySelectorAll("a")];
  const looks = page.querySelector<HTMLElement>("[data-looks]")!;
  const firstSeat = page.querySelector<HTMLElement>("[data-seat]")!;
  const lookAt = createLooks(looks);
  const greeting = greet(page);
  const scrub = createScrub();
  let progress = 0;
  let current = 0;
  let shut = 0;
  let held = 0;
  let drift = 0;
  const seatOf = createSeating(page, () => progress === 1);

  function show(next: number) {
    // Tab carries on from the project on screen, not from the one a link led to before.
    if (layers[current].contains(document.activeElement)) {
      layers[next].tabIndex = -1;
      layers[next].focus({ preventScroll: true });
    }
    current = next;
    layers.forEach((layer, at) =>
      layer.toggleAttribute("data-shown", at === next),
    );
    names.forEach((name, at) => {
      if (at === next) name.setAttribute("aria-current", "true");
      else name.removeAttribute("aria-current");
    });
    index.style.color = getComputedStyle(layers[next].firstElementChild!).color;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    index.style.color = "#fff";
  else show(0);

  const unmount = mountEngine(page, canvas, (frame) => {
    const { width, height, dt, jump, still } = frame;
    rise(page, height, still);
    const { bottom } = looks.getBoundingClientRect();
    const isInside = bottom > height * 0.72;
    progress = still
      ? 1
      : scrub(
          clamp(window.scrollY / dive.offsetHeight, 0, 1),
          // Nobody sees the dive once it is off screen, so a jump past it does not play it.
          isInside && (jump < JUMP || bottom > height) ? dt : Infinity,
          jump,
        );
    const { seat, isAtEnd } = seatOf(height);
    greeting.update(isAtEnd);
    inside.toggleAttribute("data-seen", progress > 0 && bottom > 0);
    if (still)
      return { seat: window.scrollY < height * 0.5 ? firstSeat : seat };

    const { index: looked, near, through } = lookAt(dt);
    // Reached with the keyboard: there is nothing to wait for.
    const isSettling = jump === -Infinity;
    if (!isInside || isSettling || (jump < -JUMP && progress < 1)) {
      if (looked !== current) show(looked);
      shut = 0;
      held = 0;
    }
    // Turning back before the lids meet opens them again.
    const isShutting = looked !== current || held > 0;
    if (isShutting) {
      shut = Math.min(1, shut + dt / SHUTTING);
      if (shut === 1) {
        if (looked !== current) show(looked);
        held += dt;
        if (held > HELD) held = 0;
      }
    } else shut += (near * HEAVY - shut) * (1 - Math.exp(-dt * 11));
    const { style } = layers[current];
    style.setProperty("--shut", shut.toFixed(4));
    // Starts after the point the links land on. The old picture stays where it is until the lids meet.
    if (looked === current) drift = clamp((through - 0.32) / 0.68, 0, 1);
    style.setProperty("--drift", drift.toFixed(4));
    inside.toggleAttribute("data-dark", shut > 0.2);

    if (!progress) view.shut();
    if (progress < 1)
      return {
        seat: firstSeat,
        isPinned: true,
        puff: clamp(progress * 5, 0, 1),
        zoom: progress ? { progress, onPupil: view.through } : undefined,
      };
    view.open();
    return {
      seat: isInside ? firstSeat : seat,
      isAway: isInside,
      isPinned: isInside,
      paintOver:
        shut > 0.001
          ? (ctx) => drawEyelids(ctx, width, height, shut)
          : undefined,
    };
  });
  return () => {
    unmount();
    greeting.stop();
  };
}
