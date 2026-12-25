import { clamp } from "../pufferfish";

export type Frame = {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** The words are above and under the drawing instead of beside it. */
  isStacked: boolean;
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
    /** Clicked or tapped since the last frame, or asked to play with the button. */
    isClicked: boolean;
  };
};

export const smooth = (t: number) => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};

/** Runs a drawing on a canvas for as long as its project is on screen. */
export function mountToy(
  canvas: HTMLCanvasElement,
  draw: (frame: Frame) => void,
) {
  const ctx = canvas.getContext("2d")!;
  const layer = canvas.closest<HTMLElement>("[data-project]")!;
  const inside = layer.parentElement!;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  // The same screens as in toys.module.css
  const stacked = window.matchMedia(
    "(max-aspect-ratio: 1), (max-width: 47.99rem) and (min-height: 34.01rem)",
  );
  const cleanUp = new AbortController();
  const { signal } = cleanUp;
  const pointer = {
    x: 0,
    y: 0,
    isOver: false,
    isDown: false,
    dragX: 0,
    isClicked: false,
  };
  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  /** How far the pointer went while held down: letting go after a drag is not a click. */
  let dragged = 0;

  const isShown = () =>
    calm.matches ||
    (layer.hasAttribute("data-shown") && inside.hasAttribute("data-seen"));

  function step(now: number) {
    frame = 0;
    const dt = clamp((now - last) / 1000, 0.001, 1 / 24);
    last = now;
    ctx.clearRect(0, 0, width, height);
    draw({
      ctx,
      width,
      height,
      isStacked: stacked.matches,
      time: now / 1000,
      dt,
      drift: Number(layer.style.getPropertyValue("--drift")) || 0,
      still: calm.matches,
      pointer,
    });
    pointer.dragX = 0;
    pointer.isClicked = false;
    if (!calm.matches) wake();
  }

  function wake() {
    if (!frame && width && isShown()) frame = requestAnimationFrame(step);
  }

  function onPointer(event: PointerEvent) {
    // A second finger is there to zoom.
    if (!event.isPrimary || !isShown()) return;
    const box = canvas.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return;
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (pointer.isDown) {
      pointer.dragX += x - pointer.x;
      dragged += Math.abs(x - pointer.x);
    }
    pointer.x = x;
    pointer.y = y;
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
      if (event.button || !event.isPrimary) return;
      onPointer(event);
      pointer.isDown = true;
      dragged = 0;
      pointer.isOver = true;
      if (event.pointerType === "mouse")
        canvas.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  for (const type of ["pointerup", "pointercancel"] as const)
    window.addEventListener(
      type,
      ({ pointerType, isPrimary }) => {
        if (!isPrimary) return;
        pointer.isDown = false;
        if (pointerType !== "mouse") pointer.isOver = false;
        wake();
      },
      { signal },
    );
  const play = () => {
    pointer.isClicked = true;
    wake();
  };
  canvas.addEventListener("click", () => dragged < 8 && play(), { signal });
  const result = layer.querySelector<HTMLElement>("[data-result]");
  layer.querySelector("[data-play]")?.addEventListener(
    "click",
    () => {
      play();
      if (!result) return;
      result.textContent = result.dataset.result!;
      // Empty again, or pressing twice would say it once.
      window.setTimeout(() => (result.textContent = ""), 1000);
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
  const watching = new MutationObserver(wake);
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
