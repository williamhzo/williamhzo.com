import {
  clamp,
  drawFish,
  eyeOf,
  mix,
  type Fish,
  type Pupil,
} from "./pufferfish";

/** Sent to the page to puff the fish up for a while. */
export const POKE = "pufferfish:poke";
/** Skips to the end of whatever is under way. */
export const SETTLE = "pufferfish:settle";

const HOP_SECONDS = 0.72;
const LEAP = 84;
const SEATED = 0.86;
const LIFTED = 1.09;
const TOP_WITH_SPINES = 2.3;
/** Half the width and height of the fish relative to its size, at rest and puffed. */
const FLAT = { x: 1.12, y: 0.82 };
const ROUND = { x: 1.3, y: 1.26 };
/** The body and the two upper fins when it is round, in fish sizes: x, y, radius. */
const SHAPE = [
  [0, 0, 1.16],
  [0.72, -1.06, 0.17],
  [1.15, -0.32, 0.17],
];
/** How fast a push travels through the lettering, in ems of it a second. */
const WAVE = 24;
const GRAVITY = 3400;
/** How much of the eye the pupil fills once you are in it. */
const DILATION = 0.86;
const STEP = 1 / 120;
/** How much faster than the clock the springs run. */
const PACE = 1.3;

/** Springs move in small, even steps, so they look the same on every screen. */
function stepsOf(dt: number) {
  const count = Math.ceil((dt * PACE) / STEP);
  return { count, by: (dt * PACE) / count };
}

type View = {
  width: number;
  height: number;
  dt: number;
  now: number;
  still: boolean;
  /** Screens scrolled since the last frame. */
  jump: number;
};

type Zoom = {
  /** How far into the eye, from 0 to 1. */
  progress: number;
  /** Called with where the pupil is, so a layer can be shown through it. */
  onPupil: (pupil: Pupil) => void;
};

type Direction = {
  /** Where the fish should be. */
  seat?: HTMLElement;
  /** Puffs the fish at least this much. */
  puff?: number;
  zoom?: Zoom;
  /** There is no fish to see. */
  isAway?: boolean;
  /** What the fish belongs to stays where it is while the page scrolls. */
  isPinned?: boolean;
  /** Draws over everything, the fish included. */
  paintOver?: (ctx: CanvasRenderingContext2D) => void;
};

/** The round hole the fish makes in the lettering as it grows: around where it sat, and how far it has moved since. */
type Clearing = {
  x: number;
  y: number;
  moveX: number;
  moveY: number;
  radius: number;
  rest: number;
  /** Takes over from the bowing, from 0 to 1. */
  blend: number;
};

type Letter = {
  element: HTMLElement;
  x: number;
  y: number;
  /** Position, scale and turn away from rest, each with its velocity. */
  state: Float32Array;
};

type Group = {
  element: HTMLElement;
  isSentence: boolean;
  letters: Letter[];
  width: number;
  height: number;
  em: number;
  isResting: boolean;
};

const X = 0;
const Y = 1;
const SX = 2;
const SY = 3;
const TURN = 4;

const bell = (distance: number, width: number) =>
  Math.exp(-((distance / width) ** 2));

/** Letters are boxes of their own, which loses the kerning between them. This puts it back. */
function kern(group: HTMLElement) {
  const style = getComputedStyle(group);
  const context = document.createElement("canvas").getContext("2d")!;
  context.font = `${style.fontWeight} 1000px ${style.fontFamily}`;
  const width = (text: string) => context.measureText(text).width;
  for (const word of group.querySelectorAll<HTMLElement>("[data-word]")) {
    const letters = [...word.querySelectorAll<HTMLElement>("[data-letter]")];
    letters.forEach((letter, index) => {
      if (!index) return;
      const a = letters[index - 1].dataset.letter!;
      const b = letter.dataset.letter!;
      const gap = (width(a + b) - width(a) - width(b)) / 1000;
      letter.style.marginLeft = Math.abs(gap) > 0.0005 ? `${gap}em` : "";
    });
  }
}

function measure(element: HTMLElement): Group {
  const em = Number.parseFloat(getComputedStyle(element).fontSize);
  const letters = [
    ...element.querySelectorAll<HTMLElement>("[data-letter]"),
  ].map((letter) => {
    let x = letter.offsetWidth / 2;
    let y = letter.offsetHeight / 2;
    let node: HTMLElement | null = letter;
    while (node && node !== element) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    return { element: letter, x, y, state: new Float32Array(10) };
  });
  return {
    element,
    isSentence: element.dataset.shoved === "sentence",
    letters,
    width: element.offsetWidth,
    height: element.offsetHeight,
    em,
    isResting: true,
  };
}

/**
 * Runs the page: seats the fish, puffs it up, and moves every letter around it.
 * `direct` is called first in each frame to move the page and say where the
 * fish belongs.
 */
export function mountEngine(
  page: HTMLElement,
  canvas: HTMLCanvasElement,
  direct: (view: View) => Direction,
) {
  const ctx = canvas.getContext("2d")!;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const seats = [...page.querySelectorAll<HTMLElement>("[data-seat]")];
  const pointer = { x: 0, y: 0, seen: false };
  const cleanUp = new AbortController();
  const { signal } = cleanUp;

  let groups = new Map<HTMLElement, Group>();
  let width = 0;
  let height = 0;
  let frame = 0;
  let isReady = false;
  let last = performance.now();

  // Puffing
  let puff = 0;
  let velocity = 0;
  let pokedAt = -Infinity;
  let heldUntil = 0;
  const past: { at: number; push: number }[] = [];

  // Sitting and hopping
  let perched: HTMLElement | undefined;
  let place: { x: number; y: number; size: number; facing: number } | undefined;
  let takeoff = { x: 0, y: 0 };
  let hop = 1;
  let swelling = 1;
  let lift = 0;
  let liftVelocity = 0;
  let seatY = 0;
  let seatVelocity = 0;
  let squash = 1;
  let squashVelocity = 0;
  let wasGone = false;
  let lastFish: Fish | undefined;
  let leaving: { fish: Fish; at: number } | undefined;

  // Looking around
  let yaw = 0.42;
  let pitch = 0;
  let gazeX = -0.3;
  let gazeY = 0.1;

  let drawn = { x: 0, y: 0, width: 0, height: 0 };
  let dirty: [number, number, number, number][] = [];

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const { letters } of groups.values())
      for (const { element } of letters) element.style.transform = "";
    groups = new Map(
      [...page.querySelectorAll<HTMLElement>("[data-shoved]")].map(
        (element) => [element, measure(element)],
      ),
    );
  }

  /** It gulps itself full, holds its breath, and lets go in two sighs. */
  function wanted(now: number) {
    const since = now - pokedAt;
    if (now < heldUntil) {
      if (since < 120) return 0.42;
      if (since < 250) return 0.74;
      return 1;
    }
    const after = now - heldUntil;
    if (after < 170) return 0.62;
    if (after < 300) return 0.5;
    return 0;
  }

  function onPoke() {
    const now = performance.now();
    const isHeld = now < heldUntil;
    if (!isHeld) pokedAt = now;
    heldUntil = now + 1900;
    velocity += isHeld ? 5 : 3;
    squashVelocity -= 5;
    wake();
  }

  const isOnFish = (event: MouseEvent) =>
    drawn.width > 0 &&
    Math.hypot(
      (event.clientX - drawn.x) / drawn.width,
      (event.clientY - drawn.y) / drawn.height,
    ) < 1;

  let isTouch = false;
  function onPointer(event: PointerEvent) {
    const over = isOnFish(event);
    page.style.cursor = over ? "pointer" : "";
    page.toggleAttribute("data-on-fish", over);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.seen = event.pointerType === "mouse";
    wake();
    if (event.type !== "pointerdown") return;
    // A finger may be about to scroll, so a touch only counts once it ends in a click.
    isTouch = event.pointerType !== "mouse";
    if (over && !isTouch) onPoke();
  }

  /** The fish can sit in front of a link, which should not open when the fish is what was clicked. */
  function onClick(event: MouseEvent) {
    if (!event.detail || !isOnFish(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (isTouch) onPoke();
  }

  const pushAt = (time: number) => {
    for (let i = past.length - 1; i > 0; i--)
      if (past[i - 1].at <= time) return past[i].push;
    return past[0]?.push ?? 0;
  };

  /** Moves the letters of one group around a fish at `x`, `y`, both relative to the group. */
  function shove(
    group: Group,
    fish: { x: number; y: number; size: number; swell: number } | undefined,
    zoom: Clearing | undefined,
    now: number,
    dt: number,
    ratio: number,
    left: number,
  ) {
    const { letters, em, isSentence, width: groupWidth } = group;
    const groupHeight = group.height * ratio;
    if (!fish && !zoom && group.isResting) return;
    let isResting = true;

    for (const letter of letters) {
      const { state } = letter;
      const goal = [0, 0, 0, 0, 0];

      if (fish) {
        const dx = letter.x - fish.x;
        const dy = letter.y * ratio - fish.y;
        const side = Math.tanh(dx / (em * 0.12));
        const delay = Math.hypot(dx, dy) / em / WAVE;
        const push = pushAt(now - delay * 1000);
        const swollen = fish.size * (1 + Math.max(0, push) * fish.swell);
        const fat = clamp(push, 0, 1.2);
        const wider = swollen * mix(FLAT.x, ROUND.x, fat) - fish.size * FLAT.x;
        const taller = swollen * mix(FLAT.y, ROUND.y, fat) - fish.size * FLAT.y;

        if (!isSentence) {
          // The fish stands on this line, so the letters under it duck and the others lean away.
          const wall = dx < 0 ? fish.x + left * 0.5 : em * 4.5;
          const room = clamp(Math.abs(dx) / wall, 0, 1);
          const give = wider * 0.34;
          goal[X] = side * give * (1 - room) ** 2;
          goal[SX] =
            -clamp((2 * give * (1 - room)) / wall, 0, 0.3) * Math.abs(side);
          goal[SY] = -0.3 * push * bell(dx, em * 0.62);
          goal[TURN] =
            side * 0.13 * push * bell(Math.abs(dx) - em * 0.45, em * 0.5);
        } else if (Math.abs(dy) < em * ratio * 0.5) {
          // Its own line is squeezed against the margins.
          const wall = dx < 0 ? fish.x : Math.max(em, groupWidth - fish.x);
          const room = clamp(Math.abs(dx) / wall, 0, 1);
          const give = Math.max(0, wider - em * 0.03);
          goal[X] = Math.sign(dx) * give * (1 - room);
          goal[SX] = -clamp(give / wall, 0, 0.3);
          goal[TURN] = 0;
        } else {
          // The lines above and below bow around it, like fabric over a ball.
          const up = Math.sign(dy);
          const wall =
            dy < 0 ? fish.y + em * 0.25 : groupHeight - fish.y + em * 0.1;
          const room = clamp((Math.abs(dy) - em * ratio * 0.94) / wall, 0, 1);
          const reach = em * 1.25;
          const give =
            Math.max(0, taller - em * (0.02 + (ratio - 1) * 0.3)) *
            bell(dx, reach);
          goal[Y] = up * give * (1 - room) ** 1.35;
          goal[X] = (dx / reach) * give * 0.55 * (1 - room);
          goal[SY] = (-0.55 * give * (1 - room * 0.4)) / em;
          goal[TURN] =
            clamp(
              -up * (dx / reach) * (give / em) * 0.62 * (1 - room),
              -0.3,
              0.3,
            ) * -1;
        }
      }

      if (zoom) {
        const dx = letter.x - zoom.x;
        const dy = letter.y * ratio - zoom.y;
        const distance = Math.hypot(dx, dy) || 1;
        const out = Math.max(0, zoom.radius - zoom.rest);
        const { blend } = zoom;
        const turn = clamp((dx / em) * (dy / em) * 0.02, -0.5, 0.5);
        goal[X] = mix(goal[X], (dx / distance) * out + zoom.moveX, blend);
        goal[Y] = mix(goal[Y], (dy / distance) * out + zoom.moveY, blend);
        goal[SX] *= 1 - blend;
        goal[SY] *= 1 - blend;
        goal[TURN] = mix(goal[TURN], turn * Math.min(1, out / em), blend);
      }

      const { count, by } = stepsOf(dt);
      const stiffness = zoom ? 900 : 430;
      const damping = zoom ? 60 : 21;
      for (let axis = 0; axis < 5; axis++) {
        for (let i = 0; i < count; i++) {
          state[axis + 5] +=
            ((goal[axis] - state[axis]) * stiffness -
              state[axis + 5] * damping) *
            by;
          state[axis] += state[axis + 5] * by;
        }
        const unit = axis < 2 ? em : 1;
        if (
          Math.abs(state[axis]) > unit * 0.0006 ||
          Math.abs(state[axis + 5]) > unit * 0.01
        )
          isResting = false;
      }

      letter.element.style.transform = `translate(${state[X].toFixed(2)}px, ${(state[Y] / ratio).toFixed(2)}px) rotate(${state[TURN].toFixed(4)}rad) scale(${(1 + state[SX]).toFixed(4)}, ${(1 + state[SY]).toFixed(4)})`;
    }

    group.isResting = isResting && !fish;
    if (group.isResting)
      for (const letter of letters) {
        letter.state.fill(0);
        letter.element.style.transform = "";
      }
  }

  /** Taps the letters under the fish, as when it lands on them. */
  function tap(group: Group | undefined, x: number, force: number) {
    if (!group) return;
    group.isResting = false;
    for (const letter of group.letters) {
      const near = bell(letter.x - x, group.em * 0.7);
      letter.state[SY + 5] -= force * near;
      letter.state[TURN + 5] +=
        Math.sign(letter.x - x) *
        force *
        0.3 *
        bell(letter.x - x, group.em) *
        (1 - near);
    }
  }

  const sections = [...page.children].filter((one) => one !== canvas);
  let section = sections[0];
  let through = 0;
  let shape = "";
  /** Turning a phone changes how long everything is. This keeps you where you were. */
  function stay() {
    const { width: across, height: down } = sections[0].getBoundingClientRect();
    const now = `${across} ${down}`;
    if (shape && now !== shape) {
      const { top, height: long } = section.getBoundingClientRect();
      window.scrollBy({ top: top + through * long, behavior: "instant" });
    } else {
      section =
        sections.findLast((one) => one.getBoundingClientRect().top <= 0) ??
        sections[0];
      const { top, height: long } = section.getBoundingClientRect();
      through = -top / long;
    }
    shape = now;
  }

  const links = [...page.querySelectorAll<HTMLElement>("header a")];
  let isSettling = false;

  let lastScroll = window.scrollY;
  /** Moves everything on by a frame. Returns whether anything is left to move after it. */
  function step(now: number) {
    const dt = clamp((now - last) / 1000, 0.001, 1 / 24);
    last = now;
    const still = calm.matches;
    stay();
    // Settling is what a jump back up does too.
    const jump = isSettling
      ? -Infinity
      : (window.scrollY - lastScroll) / height;
    isSettling = false;
    const isScrolling = window.scrollY !== lastScroll;
    lastScroll = window.scrollY;
    const ease = (speed: number) => (still ? 1 : 1 - Math.exp(-dt * speed));

    const {
      seat = seats[0],
      puff: led = 0,
      zoom,
      isAway = false,
      isPinned = false,
      paintOver,
    } = direct({
      width,
      height,
      dt,
      now,
      still,
      jump,
    });

    const group = groups.get(seat.closest<HTMLElement>("[data-shoved]")!);
    const { fit, swell: swellBy, lift: lifts } = seat.dataset;
    const swell = Number(swellBy);
    const isGone = isAway || !!zoom;

    // Hop when the seat changes
    if (seat !== perched) {
      if (place) takeoff = { x: place.x, y: place.y };
      const isOffScreen = Math.abs(takeoff.y - height / 2) > height;
      // It jumps out of the picture before the big one arrives, and drops back in after.
      // A long jump up lands well into the dive, with the big one already there.
      const hasRoom = !zoom || zoom.progress > 0.9;
      if (isGone && !wasGone && lastFish && hasRoom && !still)
        leaving = { fish: lastFish, at: now };
      if (wasGone && !isGone) takeoff = { x: width * 0.6, y: -120 };
      hop = still || !place || isOffScreen || isGone ? 1 : 0;
      perched?.removeAttribute("data-fish");
      perched = seat;
      seatVelocity = 0;
      seatY = Number.NaN;
      lift = 0;
      liftVelocity = 0;
    }
    const wasInAir = hop < 1;
    hop = Math.min(1, hop + dt / HOP_SECONDS);
    const landed = hop === 1;

    const box = seat.getBoundingClientRect();
    const base = Number(fit) * box.width;
    const size = mix(place?.size ?? base, base, ease(8));

    // Thrown up a little when a scroll stops short
    const ground = group
      ? group.element.getBoundingClientRect().bottom
      : box.bottom;
    const moved = (ground - seatY) / dt;
    // Smoothed, because a slow scroll moves on some frames and not on others. A jump is no scroll.
    const speed =
      Math.abs(moved) < 9000 ? mix(seatVelocity, moved, ease(20)) : 0;
    seatY = ground;
    if (landed && !wasInAir && !still && lifts !== undefined) {
      const change = clamp(speed - seatVelocity, -900, 900);
      liftVelocity += Math.max(0, change) * 0.33;
      liftVelocity = Math.min(liftVelocity, 270) - GRAVITY * dt;
      lift += liftVelocity * dt;
      if (lift <= 0) {
        if (liftVelocity < -160) {
          const at = group?.element.getBoundingClientRect();
          if (at)
            tap(
              group,
              box.left + box.width / 2 - at.left,
              -liftVelocity * 0.012,
            );
          squashVelocity -= 6;
        }
        lift = 0;
        liftVelocity = 0;
      }
    }
    seatVelocity = speed;

    // Puff
    const nearness =
      pointer.seen && place && !isGone
        ? clamp(
            1 -
              (Math.hypot(pointer.x - place.x, pointer.y - place.y) - size) /
                (size * 1.7),
            0,
            1,
          )
        : 0;
    const midair = !landed ? Math.sin(hop * Math.PI) * 0.5 : 0;
    const target = Math.max(wanted(now), nearness * 0.3, led, midair);
    const { count, by } = stepsOf(dt);
    if (still) puff = target;
    else
      for (let i = 0; i < count; i++) {
        const isGrowing = target > puff;
        velocity +=
          ((target - puff) * (isGrowing ? 330 : 95) -
            velocity * (isGrowing ? 17 : 13)) *
          by;
        puff += velocity * by;
      }
    puff = clamp(puff, -0.12, 1.25);
    past.push({ at: now, push: puff });
    while (past.length > 90) past.shift();

    if (still) squash = 1;
    else
      for (let i = 0; i < count; i++) {
        squashVelocity += ((1 - squash) * 420 - squashVelocity * 15) * by;
        squash += squashVelocity * by;
      }

    // Place
    swelling = mix(swelling, landed ? 1 : 0.25, ease(10));
    const headroom = box.bottom - 10;
    const swollen = Math.min(
      size * (1 + swelling * Math.max(0, puff) * swell),
      Math.max(size, headroom / TOP_WITH_SPINES),
    );
    const isInLine = lifts === undefined;
    const raised = mix(SEATED, LIFTED, clamp(puff * swelling, 0, 1));
    const x = isInLine
      ? box.left + box.width / 2
      : clamp(box.left + box.width / 2, swollen * 1.35, width - swollen * 1.35);
    const y = isInLine
      ? box.bottom - size * SEATED
      : box.bottom - swollen * raised - lift;

    const air = Math.max(0, (hop - 0.12) / 0.88);
    const eased = air * air * (3 - 2 * air);
    const above = takeoff.y - y;
    // The page can move the seat past where it took off from, so one curve fades into the other.
    const climb = mix(
      eased,
      above > 0 ? 1 - (1 - Math.min(1, hop / 0.62)) ** 3 : air ** 2.6,
      clamp(Math.abs(above) / 240, 0, 1),
    );
    const leap = clamp(headroom - size * TOP_WITH_SPINES + 6, 0, LEAP);
    const before = place;
    place = {
      x: mix(takeoff.x, x, landed ? 1 : eased),
      y: landed ? y : mix(takeoff.y, y, climb) - Math.sin(air * Math.PI) * leap,
      size,
      facing: mix(
        place?.facing ?? 1,
        hop < 0.7 && x - takeoff.x >= 4 ? -1 : 1,
        ease(10),
      ),
    };

    const at = group?.element.getBoundingClientRect();
    if (wasInAir && landed && !still) {
      squashVelocity -= 9;
      if (at) tap(group, x - at.left, 5.5);
    }

    // Look
    const lookX = pointer.seen
      ? clamp((pointer.x - place.x) / (width * 0.5), -1, 1)
      : -0.3;
    const lookY = pointer.seen
      ? clamp((pointer.y - place.y) / (height * 0.5), -1, 1)
      : 0.1;
    gazeX = mix(gazeX, lookX, ease(8));
    gazeY = mix(gazeY, lookY, ease(8));
    yaw = mix(yaw, 0.5 + lookX * 0.42, ease(3));
    pitch = mix(pitch, lookY * 0.2, ease(3));

    const drift =
      before && !landed
        ? clamp((place.y - before.y) / dt / 2600, -0.4, 0.4)
        : 0;
    // It rattles as the air comes out.
    const leak = velocity < 0 ? clamp(-velocity / 9, 0, 1) : 0;
    const fish: Fish = {
      ...place,
      size: swollen,
      puff: Math.max(puff, -0.12),
      weight: clamp(4.2 - swollen / 40, 1.6, 3),
      yaw,
      pitch,
      gazeX,
      gazeY,
      roll:
        (still ? 0 : Math.sin(now / 19) * 0.09 * leak) - drift * place.facing,
      stretch: clamp(squash + Math.abs(drift) * 0.5, 0.7, 1.35),
    };

    // Phones scroll without waiting for this. On a title the canvas is part of the page, so both move as one.
    canvas.style.position = isPinned ? "" : "absolute";
    canvas.style.transform = isPinned ? "" : `translateY(${lastScroll}px)`;

    // Clear only what the last frame drew
    for (const rect of dirty) ctx.clearRect(...rect);
    dirty = [];
    const paint = (one: Fish) => {
      const reach = one.size * 2;
      const isVisible =
        one.y > -reach &&
        one.y < height + reach &&
        one.x > -reach &&
        one.x < width + reach;
      if (!isVisible) return;
      dirty.push([one.x - reach, one.y - reach, reach * 2, reach * 2]);
      return drawFish(ctx, now / 1000, one, still);
    };

    let zoomed: Clearing | undefined;
    if (zoom) {
      const p = zoom.progress;
      // Growing by the same factor at every step looks like moving in at a steady speed.
      const dive = clamp((p - 0.16) / 0.84, 0, 1);
      const pupilSize = mix(0.42, DILATION, clamp(dive * 1.4, 0, 1));
      const end = (Math.hypot(width, height) * 0.56) / DILATION / 0.215;
      const start = fish.size;
      const zoomedSize =
        start * (end / start) ** (dive * dive * (1.6 - 0.6 * dive));
      const face = clamp(dive * 2.2, 0, 1);
      const grown: Fish = {
        ...fish,
        size: zoomedSize,
        weight: mix(fish.weight, 1.1, face),
        yaw: mix(yaw, 0.725, face),
        pitch: mix(pitch, 0.367, face),
        gazeX: mix(gazeX, 0, face),
        gazeY: mix(gazeY, 0, face),
        pupil: mix(mix(0.52, 0.4, clamp(puff, 0, 1)), pupilSize, face),
        hollow: dive > 0,
        facing: 1,
        roll: fish.roll * (1 - face),
        stretch: mix(fish.stretch, 1, face),
      };
      // Bring the eye to the middle of the screen while the fish grows around it.
      const eye = eyeOf(grown);
      const centre = clamp(dive * 1.6, 0, 1);
      const pull = centre * centre * (3 - 2 * centre);
      grown.x = mix(place.x, width / 2 - eye.x, pull);
      grown.y = mix(place.y, height / 2 - eye.y, pull);
      const pupil = paint(grown);
      zoom.onPupil(dive > 0 && pupil ? pupil : { x: 0, y: 0, radius: 0 });
      // The menu is out of reach while the fish is over it.
      for (const link of links) {
        const one = link.getBoundingClientRect();
        const dx = (one.x + one.width / 2 - grown.x) / grown.size;
        const dy = (one.y + one.height / 2 - grown.y) / grown.size;
        const isCovered = SHAPE.some(
          ([x, y, radius]) => Math.hypot(dx - x, dy - y) < radius,
        );
        link.toggleAttribute("data-covered", dive > 0 && isCovered);
      }
      if (at && dive > 0)
        zoomed = {
          x: place.x - at.left,
          y: place.y - at.top,
          moveX: grown.x - place.x,
          moveY: grown.y - place.y,
          radius: grown.size * 1.25,
          rest: base * FLAT.x,
          blend: clamp(dive * 3.2, 0, 1),
        };
      drawn = {
        x: grown.x,
        y: grown.y,
        width: dive > 0.2 ? 0 : grown.size * 1.15,
        height: grown.size,
      };
    } else if (isAway) {
      drawn = { x: 0, y: 0, width: 0, height: 0 };
    } else {
      paint(fish);
      drawn = {
        x: place.x,
        y: place.y,
        width: swollen * 1.15,
        height: swollen * mix(0.84, 1.14, clamp(puff, 0, 1)),
      };
    }
    seat.toggleAttribute("data-fish", true);
    if (leaving) {
      const since = (now - leaving.at) / 1000;
      const { fish: one } = leaving;
      const gone = { ...one, y: one.y - 2100 * since, stretch: 1.3 };
      gone.x += 260 * since;
      paint(gone);
      if (gone.y < -one.size * 2) leaving = undefined;
    }
    if (!zoom) for (const link of links) link.removeAttribute("data-covered");
    if (paintOver) {
      paintOver(ctx);
      dirty.push([0, 0, width, height]);
    }
    lastFish = fish;
    wasGone = isGone;

    if (still) return isScrolling || now < heldUntil + 400;
    // Nobody sees it breathe when its title is off screen.
    const isUnseen = isAway || (landed && !zoom && !dirty.length);
    let isMoving =
      isScrolling ||
      !isUnseen ||
      !!paintOver ||
      !!leaving ||
      Math.abs(velocity) > 0.01;
    for (const one of groups.values()) {
      const isHere = one === group;
      if (!isHere && one.isResting) continue;
      const rect = one.element.getBoundingClientRect();
      if (rect.bottom < -height || rect.top > height * 2) continue;
      const ratio = rect.height / one.height || 1;
      shove(
        one,
        isHere && landed
          ? { x: x - rect.left, y: place.y - rect.top, size: base, swell }
          : undefined,
        isHere ? zoomed : undefined,
        now,
        dt,
        ratio,
        rect.left,
      );
      // Letters around a fish never rest.
      isMoving ||= !one.isResting && !(isHere && isUnseen);
    }
    return isMoving;
  }

  function loop(now: number) {
    frame = step(now) ? requestAnimationFrame(loop) : 0;
  }

  /** Starts the loop again, which stops when there is nothing to move. */
  function wake() {
    if (frame || !isReady) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  const sizing = new ResizeObserver(() => {
    resize();
    wake();
  });
  document.fonts.ready.then(() => {
    if (signal.aborted) return;
    page.querySelectorAll<HTMLElement>("[data-shoved]").forEach(kern);
    resize();
    sizing.observe(canvas);
    isReady = true;
    wake();
  });
  window.addEventListener("scroll", wake, { passive: true, signal });
  window.addEventListener("pointermove", onPointer, { passive: true, signal });
  window.addEventListener("pointerdown", onPointer, { signal });
  page.addEventListener("click", onClick, { capture: true, signal });
  page.addEventListener(POKE, onPoke, { signal });
  page.addEventListener(
    SETTLE,
    () => {
      isSettling = true;
      wake();
    },
    { signal },
  );

  return () => {
    isReady = false;
    cleanUp.abort();
    cancelAnimationFrame(frame);
    sizing.disconnect();
  };
}

/**
 * The fish stays in the sentence until that scrolls away. Then it sits on the
 * title being read, or waits on the next one.
 */
export function createSeating(page: HTMLElement, hasLeft: () => boolean) {
  const [first, ...others] = page.querySelectorAll<HTMLElement>("[data-seat]");
  let current = first;
  return (height: number) => {
    const y = (seat: HTMLElement) =>
      seat.getBoundingClientRect().bottom / height;
    const isAtEnd =
      document.documentElement.scrollHeight -
        window.scrollY -
        window.innerHeight <
      40;
    const shown = others.filter((seat) => y(seat) > 0.04 && y(seat) < 0.95);
    current = isAtEnd
      ? others[others.length - 1]
      : y(first) > 0.25 && !hasLeft()
        ? first
        : (shown.findLast((seat) => y(seat) < 0.6) ?? shown[0] ?? current);
    return { seat: current, isAtEnd };
  };
}
