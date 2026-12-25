"use client";

import { useCallback } from "react";
import { clamp, mix } from "../pufferfish";
import styles from "./toys.module.css";
import { mountToy, smooth } from "./toy";

const DARK = "#2b0a0c";
const LIGHT = "#ffe3da";

/** From the back to the front: how far it leans, how long and wide it is, how it catches the light. */
const petals = [
  { lean: -0.16, long: 0.98, wide: 0.27, light: 0.08 },
  { lean: 0.2, long: 1, wide: 0.27, light: -0.12 },
  { lean: -0.62, long: 0.92, wide: 0.3, light: 0.4 },
  { lean: 0.62, long: 0.9, wide: 0.3, light: -0.5 },
  { lean: 0.02, long: 0.86, wide: 0.33, light: 0.62 },
];

/** Light above 0 and dark below, for a point in flower lengths around the foot of the petals. */
function shade(
  x: number,
  y: number,
  bloom: number,
  turns: { cos: number; sin: number }[],
  hasLeaf: boolean,
) {
  let value = 0;
  // The stem
  const bend = x - y * y * 0.06 + 0.02;
  if (y > -0.03 && Math.abs(bend) < 0.035) value = -0.95;
  // A leaf
  const leaf = Math.hypot((x - 0.2 - y * 0.12) / 0.1, (y - 0.42) / 0.36);
  if (hasLeaf && leaf < 1) value = -0.7 + leaf * 0.35;
  for (const [index, { lean, long, wide, light }] of petals.entries()) {
    const { cos, sin } = turns[index];
    const along = (x * sin - y * cos) / long;
    if (along < -0.02 || along > 1) continue;
    // Petals curl outwards as they open.
    const across =
      x * cos + y * sin - Math.sign(lean) * bloom * along ** 3 * 0.2;
    const half =
      wide * Math.sin(Math.PI * clamp(along, 0, 1) ** 0.72) ** 0.72 + 0.012;
    const edge = Math.abs(across) / half;
    if (edge > 1) continue;
    const vein = Math.sin(across * 74) * 0.09 * along;
    value =
      light +
      (across / half) * -0.42 +
      vein +
      (along - 0.5) * 0.35 -
      smooth((edge - 0.8) / 0.2) * 0.5;
  }
  return value;
}

/** A tulip printed in halftone. It opens as you get near. */
export function Tulip() {
  const start = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    const result = canvas.nextElementSibling as HTMLElement;
    let bloom = 0;
    let sway = 0;
    let swayVelocity = 0;
    let press = 0;
    /** Seconds it stays open after a tap. */
    let open = 0;
    let lens = { x: 0, y: 0 };
    return mountToy(
      canvas,
      ({ ctx, width, height, isStacked, time, dt, drift, still, pointer }) => {
        const cell = clamp(Math.sqrt(width * height) / 74, 6.5, 15);
        const long = isStacked
          ? Math.min(height * 0.6, width * (width < 700 ? 0.78 : 0.82))
          : width < 700
            ? height * 0.7
            : Math.min(height * 0.64, width * 0.4);
        const foot = {
          x: width * (isStacked ? 0.48 : 0.47),
          y: height * (isStacked ? 0.62 : width < 700 ? 0.74 : 0.8),
        };
        const ease = (speed: number) => (still ? 1 : 1 - Math.exp(-dt * speed));

        const heart = { x: foot.x, y: foot.y - long * 0.45 };
        const near = pointer.isOver
          ? smooth(
              1.25 -
                Math.hypot(pointer.x - heart.x, pointer.y - heart.y) /
                  (long * 0.8),
            )
          : 0;
        if (pointer.isClicked) open = still && open ? 0 : 2.4;
        else if (!still) open = Math.max(0, open - dt);
        result.dataset.result = `The tulip ${still && open ? "closes" : "opens"}.`;
        const goal = drift * 0.75 + Math.max(near, open ? 1 : 0) * 0.8;
        bloom = mix(
          bloom,
          clamp(goal, 0, width < 700 ? 0.5 : isStacked ? 0.6 : 0.7),
          ease(5),
        );
        press = mix(press, pointer.isOver ? 1 : 0, ease(9));
        if (pointer.isOver) {
          const isFar = press < 0.1;
          lens = {
            x: isFar ? pointer.x : mix(lens.x, pointer.x, ease(16)),
            y: isFar ? pointer.y : mix(lens.y, pointer.y, ease(16)),
          };
        }
        const lean = pointer.isOver
          ? clamp((pointer.x - foot.x) / width, -0.5, 0.5) * 0.24
          : Math.sin(time * 0.8) * 0.03;
        if (still) sway = 0;
        else {
          swayVelocity += ((lean - sway) * 60 - swayVelocity * 9) * dt;
          sway += swayVelocity * dt;
        }

        const turns = petals.map(({ lean }) => {
          const angle = lean * mix(0.34, 1.35, bloom) + sway;
          return { cos: Math.cos(angle), sin: Math.sin(angle) };
        });
        const reach = cell * 9;
        const dark = new Path2D();
        const light = new Path2D();
        const columns = Math.ceil(width / cell) + 1;
        const rows = Math.ceil(height / (cell * 0.866)) + 1;
        for (let row = 0; row < rows; row++)
          for (let column = 0; column < columns; column++) {
            const x = (column + (row % 2) * 0.5) * cell;
            const y = row * cell * 0.866;
            const value = shade(
              (x - foot.x) / long,
              (y - foot.y) / long,
              bloom,
              turns,
              !isStacked,
            );
            if (!value) continue;
            const close =
              press *
              Math.exp(-(((x - lens.x) ** 2 + (y - lens.y) ** 2) / reach ** 2));
            const radius =
              cell *
              0.6 *
              Math.sqrt(clamp(Math.abs(value), 0, 1)) *
              (1 + close * 0.55);
            if (radius < 0.4) continue;
            const path = value > 0 ? light : dark;
            path.moveTo(x + radius, y);
            path.arc(x, y, radius, 0, Math.PI * 2);
          }
        ctx.fillStyle = DARK;
        ctx.fill(dark);
        ctx.fillStyle = LIGHT;
        ctx.fill(light);
      },
    );
  }, []);
  return (
    <div className={`${styles.toy} ${styles.deep}`}>
      <canvas ref={start} aria-hidden="true" className={styles.clickable} />
      <p
        data-result="The tulip opens."
        aria-live="polite"
        className="sr-only"
      />
    </div>
  );
}
