import { clamp } from "./pufferfish";

/** Which project the scroll is on, and how close it is to the next or the last one. */
export function createLooks(looks: HTMLElement) {
  const { children } = looks;
  let lastScroll = window.scrollY;
  let resting = 0;
  let effort = 0;
  return (dt: number) => {
    const each = (children[0] as HTMLElement).offsetHeight;
    const { top } = looks.getBoundingClientRect();
    const at = clamp(-top / each, 0, children.length - 0.001);
    const nearest = Math.round(at);
    const isEdge = nearest > 0 && nearest < children.length;
    const near = isEdge ? clamp(1 - Math.abs(at - nearest) / 0.42, 0, 1) : 0;

    resting = Math.abs(window.scrollY - lastScroll) > 0.5 ? 0 : resting + dt;
    lastScroll = window.scrollY;
    // Nobody wants to look at a picture through half an eye.
    const isResting = resting > 0.35;
    effort += ((isResting ? 0 : 1) - effort) * (1 - Math.exp(-dt * 7));
    const index = Math.floor(at);
    return {
      index,
      /** How far through this one, from 0 to 1. */
      through: at - index,
      near: near * near * (3 - 2 * near) * effort,
    };
  };
}
