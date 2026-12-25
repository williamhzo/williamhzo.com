import { clamp } from "../pufferfish";

export type Frame = {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Seconds. */
  time: number;
  dt: number;
  /** How far the scroll is through this project, from 0 to 1. */
  drift: number;
  /** Everything should be where it ends up, at once. */
  still: boolean;
  pointer: {
    x: number;
    y: number;
    isOver: boolean;
    isDown: boolean;
    /** Moved since the last frame, while held down. */
    dragX: number;
    /** Moved since this project came on. */
    hasMoved: boolean;
    /** Clicked or tapped since the last frame. */
    isClicked: boolean;
  };
};

export const smooth = (t: number) => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};

/**
 * Runs a drawing on a canvas for as long as its project is on screen. `draw`
 * returns whether someone is playing with it, which puts the hint away.
 */
export function mountToy(
  canvas: HTMLCanvasElement,
  draw: (frame: Frame) => boolean,
) {
  const ctx = canvas.getContext("2d")!;
  const layer = canvas.closest<HTMLElement>("[data-project]")!;
  const inside = layer.parentElement!;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cleanUp = new AbortController();
  const { signal } = cleanUp;
  const pointer = {
    x: 0,
    y: 0,
    isOver: false,
    isDown: false,
    dragX: 0,
    hasMoved: false,
    isClicked: false,
  };
  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;

  const isShown = () =>
    calm.matches ||
    (layer.hasAttribute("data-shown") && inside.hasAttribute("data-seen"));

  function step(now: number) {
    frame = 0;
    const dt = clamp((now - last) / 1000, 0.001, 1 / 24);
    last = now;
    ctx.clearRect(0, 0, width, height);
    const isPlayed = draw({
      ctx,
      width,
      height,
      time: now / 1000,
      dt,
      drift: Number(layer.style.getPropertyValue("--drift")) || 0,
      still: calm.matches,
      pointer,
    });
    if (isPlayed) layer.setAttribute("data-played", "");
    pointer.dragX = 0;
    pointer.isClicked = false;
    if (!calm.matches) wake();
  }

  function wake() {
    if (!frame && width && isShown()) frame = requestAnimationFrame(step);
  }

  function onPointer(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (pointer.isDown) pointer.dragX += x - pointer.x;
    pointer.x = x;
    pointer.y = y;
    pointer.hasMoved = true;
    pointer.isOver =
      pointer.isDown ||
      (event.pointerType === "mouse" &&
        x > 0 &&
        y > 0 &&
        x < width &&
        y < height);
    wake();
  }

  window.addEventListener("pointermove", onPointer, { passive: true, signal });
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      onPointer(event);
      pointer.isDown = true;
      pointer.isOver = true;
      if (event.pointerType === "mouse")
        canvas.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  for (const type of ["pointerup", "pointercancel"] as const)
    window.addEventListener(
      type,
      ({ pointerType }) => {
        pointer.isDown = false;
        if (pointerType !== "mouse") pointer.isOver = false;
        wake();
      },
      { signal },
    );
  canvas.addEventListener(
    "click",
    () => {
      pointer.isClicked = true;
      wake();
    },
    { signal },
  );

  const sizing = new ResizeObserver(() => {
    const ratio = Math.min(window.devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    wake();
  });
  const watching = new MutationObserver(() => {
    if (!isShown()) pointer.hasMoved = false;
    wake();
  });
  watching.observe(layer, { attributeFilter: ["data-shown"] });
  watching.observe(inside, { attributeFilter: ["data-seen"] });
  document.fonts.ready.then(() => !signal.aborted && sizing.observe(canvas));

  return () => {
    cleanUp.abort();
    cancelAnimationFrame(frame);
    sizing.disconnect();
    watching.disconnect();
  };
}
