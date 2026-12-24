const SPRING =
  "linear(0, 0.19 7%, 0.62 17%, 0.96 27%, 1.11 36%, 1.13 42%, 1.03 58%, 0.98 70%, 1)";

/** What a word does, in place of saying it: "building" goes up letter by letter, "high" reaches, "fast." darts off and back. */
const acts = {
  build: (letter: number, spring: string) => ({
    keyframes: [
      { transform: "none", easing: "ease-out" },
      { transform: "scaleY(0.42)", offset: 0.24, easing: spring },
      { transform: "none" },
    ],
    timing: { duration: 640, delay: letter * 60 },
  }),
  reach: () => ({
    keyframes: [
      { transform: "none", easing: "cubic-bezier(0.3, 0, 0.2, 1)" },
      {
        transform: "scale(0.96, 1.12)",
        offset: 0.3,
        easing: "cubic-bezier(0.4, 0, 0.6, 1)",
      },
      { transform: "scale(1.03, 0.92)", offset: 0.62, easing: "ease-out" },
      { transform: "none" },
    ],
    timing: { duration: 720 },
  }),
  dash: () => ({
    keyframes: [
      { transform: "none", easing: "ease-out" },
      {
        transform: "translateX(-0.1em) skewX(9deg)",
        offset: 0.22,
        easing: "cubic-bezier(0.5, 0, 0.1, 1)",
      },
      {
        transform: "translateX(0.75em) skewX(-20deg)",
        offset: 0.5,
        easing: "cubic-bezier(0.4, 0, 0.3, 1)",
      },
      { transform: "translateX(-0.03em) skewX(5deg)", offset: 0.82 },
      { transform: "none" },
    ],
    timing: { duration: 760 },
  }),
};

export type Act = keyof typeof acts;

/** Plays the act of a word, unless it is still busy with the last one. */
export function play(word: HTMLElement, delay = 0) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (word.getAnimations({ subtree: true }).length) return;
  const act = acts[word.dataset.act as Act];
  // An easing the browser does not know throws here, where CSS would skip it.
  const spring = CSS.supports("animation-timing-function", SPRING)
    ? SPRING
    : "ease-out";
  [...word.children].forEach((part, index) => {
    const { keyframes, timing } = act(index, spring);
    const start = "delay" in timing ? Number(timing.delay) : 0;
    part.animate(keyframes, {
      ...timing,
      delay: delay + start,
      fill: "backwards",
    });
  });
}

/** Once, as the page opens, the sentence builds up and then darts. "high" waits to be pointed at. */
export function playInOrder(sentence: HTMLElement | null) {
  const words =
    sentence?.querySelectorAll<HTMLElement>(
      "[data-act]:not([data-act='reach'])",
    ) ?? [];
  words.forEach((word, index) => play(word, 350 + index * 1250));
}
