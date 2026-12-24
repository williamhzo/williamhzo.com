import {
  clamp,
  mix,
  mountPufferfish,
  POKE,
  type Placement,
} from "./pufferfish";

const HOP_SECONDS = 0.75;
const LEAP = 70;
/** Heights of the fish above its seat, relative to its size. */
const SEATED = 0.86;
const LIFTED = 1.09;
const TOP_WITH_SPINES = 2.3;
/** How far a nearby pointer puffs the fish without a poke. */
const NEAR = 0.45;

/**
 * Seats the fish on the `[data-fish]` seat inside the canvas's parent, and hops
 * it across whenever that attribute moves. A seat sets:
 * - `data-fit`: the size of the fish relative to the width of the seat;
 * - `data-swell`: how much bigger it gets puffed;
 * - `data-lift`: rises as it puffs, so its belly stays on the line;
 * - `data-back`: another colour for its back.
 * A poke writes `--puff` to the seat's closest `[data-shoved]` element. The
 * smaller swelling when a pointer comes near stays with the fish.
 */
export function mountHoppingFish(canvas: HTMLCanvasElement | null) {
  const stage = canvas?.parentElement;
  if (!canvas || !stage) return;

  let place: Placement | undefined;
  let perched: HTMLElement | undefined;
  let takeoff = { x: 0, y: 0 };
  let hop = 1;
  /** Whether the poke from the last seat has worn off. */
  let calm = true;
  /** Fades out while a poke from the last seat wears off. */
  let swelling = 1;
  let drawn:
    | { x: number; y: number; width: number; height: number }
    | undefined;
  let isTouched = false;
  let settling: { seat: HTMLElement; push: number } | undefined;

  function isOnFish(event: MouseEvent) {
    if (!drawn) return false;
    const view = canvas!.getBoundingClientRect();
    return (
      Math.hypot(
        (event.clientX - view.left - drawn.x) / drawn.width,
        (event.clientY - view.top - drawn.y) / drawn.height,
      ) < 1
    );
  }

  function onPointer(event: PointerEvent) {
    const over = isOnFish(event);
    stage!.style.cursor = over ? "pointer" : "";
    stage!.toggleAttribute("data-on-fish", over);
    if (event.type !== "pointerdown") return;
    // A finger may be about to scroll, so a touch only counts once it ends in a click.
    isTouched = event.pointerType !== "mouse";
    if (over && !isTouched) stage!.dispatchEvent(new Event(POKE));
  }

  /** The fish can sit in front of a link, which should not open when the fish is what was clicked. */
  function onClick(event: MouseEvent) {
    if (!event.detail || !isOnFish(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (isTouched) stage!.dispatchEvent(new Event(POKE));
  }

  /** A new poke always moves the new surroundings, even if the last one is still wearing off. */
  function onPoke() {
    if (hop === 1) calm = true;
  }

  const shove = (seat: HTMLElement, push: number) =>
    seat
      .closest<HTMLElement>("[data-shoved]")
      ?.style.setProperty("--puff", push.toFixed(3));

  const unmount = mountPufferfish(
    canvas,
    ({ width, height, puff, dt, still }) => {
      const view = canvas.getBoundingClientRect();
      const push = clamp((puff - NEAR) / (1 - NEAR), 0, 1.1);
      const seat = stage.querySelector<HTMLElement>("[data-seat][data-fish]")!;
      const { fit, swell, lift, back } = seat.dataset;

      if (settling) {
        settling.push *= Math.exp(-dt * 9);
        if (settling.push < 0.005) settling.push = 0;
        shove(settling.seat, settling.push);
        if (!settling.push) settling = undefined;
      }

      if (seat !== perched) {
        if (perched && calm && push) settling = { seat: perched, push };
        calm = push === 0;
        if (place) takeoff = { x: place.x, y: place.y };
        const isOffScreen = Math.abs(takeoff.y - height / 2) > height;
        hop = still || !place || isOffScreen ? 1 : 0;
        perched = seat;
      }

      hop = Math.min(1, hop + dt / HOP_SECONDS);
      const air = Math.max(0, (hop - 0.15) / 0.85);
      const eased = air * air * (3 - 2 * air);
      const landed = hop === 1;

      const box = seat.getBoundingClientRect();
      const base = Number(fit) * box.width;
      const size = mix(
        place?.size ?? base,
        base,
        still ? 1 : 1 - Math.exp(-dt * 8),
      );
      const floor = box.bottom - view.top;
      const headroom = box.bottom - 10;
      swelling = mix(
        swelling,
        landed && calm ? 1 : 0,
        still ? 1 : 1 - Math.exp(-dt * 10),
      );
      const swollen = Math.min(
        size * (1 + swelling * Math.max(0, puff) * Number(swell)),
        Math.max(size, headroom / TOP_WITH_SPINES),
      );
      const raised =
        lift === undefined
          ? SEATED
          : mix(SEATED, LIFTED, clamp(puff * swelling, 0, 1));
      const x = clamp(
        box.left - view.left + box.width / 2,
        swollen * 1.55,
        width - swollen * 1.55,
      );
      const y = floor - swollen * raised;
      const leap = clamp(headroom - size * TOP_WITH_SPINES + 6, 0, LEAP);

      const isGoingRight = x - takeoff.x >= 4;
      const facing = hop < 0.7 && isGoingRight ? -1 : 1;
      // Going up it climbs first, ahead of the project opening below it. Going
      // down it clears what it sat on before it falls.
      const climb =
        y < takeoff.y - 120
          ? 1 - (1 - Math.min(1, hop / 0.6)) ** 3
          : y > takeoff.y + 120
            ? air ** 3
            : eased;
      place = {
        x: mix(takeoff.x, x, landed ? 1 : eased),
        y: landed
          ? y
          : Math.max(
              mix(takeoff.y, y, climb) - Math.sin(air * Math.PI) * leap,
              8 + size * 1.5 - view.top,
            ),
        size,
        facing: mix(
          place?.facing ?? facing,
          facing,
          still ? 1 : 1 - Math.exp(-dt * 10),
        ),
        puff: hop > 0.85 && !landed ? 0.35 : 0,
        weight: clamp(4.2 - swollen / 40, 1.6, 3),
        back: back && `color-mix(in oklab, ${back} ${hop * 100}%, #ffc21a)`,
      };

      calm ||= push === 0;
      if (landed && calm && seat !== settling?.seat) shove(seat, push);

      drawn = {
        x: place.x,
        y: place.y,
        width: swollen * 1.15,
        height: swollen * mix(0.84, 1.14, clamp(puff, 0, 1)),
      };
      return { ...place, size: swollen };
    },
  );

  stage.addEventListener("pointermove", onPointer, { passive: true });
  stage.addEventListener("pointerdown", onPointer);
  stage.addEventListener("click", onClick, true);
  stage.addEventListener(POKE, onPoke);
  return () => {
    unmount();
    stage.removeEventListener("pointermove", onPointer);
    stage.removeEventListener("pointerdown", onPointer);
    stage.removeEventListener("click", onClick, true);
    stage.removeEventListener(POKE, onPoke);
  };
}
