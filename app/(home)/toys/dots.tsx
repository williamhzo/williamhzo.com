"use client";

import { useCallback } from "react";
import { clamp, mix } from "../pufferfish";
import styles from "./toys.module.css";
import { mountToy, smooth } from "./toy";

const INK = "#17150f";

/** How far a point is outside each shape. Below 0 is inside. */
const shapes = [
  (x: number, y: number) => {
    const angle = Math.atan2(y, x);
    return Math.hypot(x, y) - 0.78 - Math.cos(angle * 6) * 0.24;
  },
  (x: number, y: number) => Math.hypot(x, y) - 1,
  (x: number, y: number) => Math.max(Math.abs(x), Math.abs(y)) - 0.88,
  (x: number, y: number) =>
    Math.max(Math.abs(x) * 0.88 - (y + 1) * 0.475, y - 0.8),
];

/** A sheet of dots that take turns being a shape, and get out of the way of your hand. */
export function Dots() {
  const start = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    let state = new Float32Array();
    let key = "";
    let from = 0;
    let to = 0;
    let since = 1;
    let origin = { x: 0, y: 0 };
    let chosen = 0;
    return mountToy(
      canvas,
      ({ ctx, width, height, isStacked, time, dt, drift, still, pointer }) => {
        const cell = clamp(Math.sqrt(width * height) / 44, 11, 24);
        const columns = Math.ceil(width / cell) + 1;
        const rows = Math.ceil(height / cell) + 1;
        if (key !== `${columns} ${rows}`) {
          key = `${columns} ${rows}`;
          state = new Float32Array(columns * rows * 4);
        }
        const { isClicked } = pointer;
        if (isClicked) chosen += 1;
        const wanted = (chosen + Math.floor(drift * 1.5)) % shapes.length;
        if (wanted !== to && since >= 1) {
          from = to;
          to = wanted;
          since = 0;
          origin = pointer.isClicked
            ? { x: pointer.x, y: pointer.y }
            : { x: width / 2, y: height };
        }
        since = still ? 1 : Math.min(1, since + dt / 0.9);

        const middle = isStacked
          ? { x: width * 0.5, y: height * 0.54 }
          : { x: width * 0.48, y: height * 0.57 };
        const size = Math.min(
          height * 0.34,
          width * (isStacked || width < 700 ? 0.42 : 0.215),
        );
        const turn = still ? 0 : Math.sin(time * 0.5) * 0.09;
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        const far = Math.hypot(width, height);
        const reach = Math.min(width, height) * 0.24;
        const path = new Path2D();
        for (let row = 0; row < rows; row++)
          for (let column = 0; column < columns; column++) {
            const at = (row * columns + column) * 4;
            const homeX = column * cell;
            const homeY = row * cell;
            const u = (homeX - middle.x) / size;
            const v = (homeY - middle.y) / size;
            const x = u * cos - v * sin;
            const y = u * sin + v * cos;
            // The change runs over the sheet like a wave.
            const away = Math.hypot(homeX - origin.x, homeY - origin.y) / far;
            const changed = smooth((since * 1.6 - away) / 0.6);
            const inside = mix(shapes[from](x, y), shapes[to](x, y), changed);
            const crest = Math.sin(clamp(changed, 0, 1) * Math.PI);
            const full = smooth(0.5 - inside * 2.6);
            const near = smooth(1.7 - Math.hypot(u, v));
            const radius =
              cell *
              (mix(0.08 * near, 0.56, full) +
                crest * (since < 1 ? 0.1 : 0) * near);

            let goalX = 0;
            let goalY = 0;
            if (pointer.isOver) {
              const dx = homeX - pointer.x;
              const dy = homeY - pointer.y;
              const distance = Math.hypot(dx, dy) || 1;
              const push =
                Math.max(0, 1 - distance / reach) ** 1.4 * reach * 0.62;
              goalX = (dx / distance) * push;
              goalY = (dy / distance) * push;
            }
            if (still) {
              state[at] = goalX;
              state[at + 1] = goalY;
            } else {
              state[at + 2] +=
                ((goalX - state[at]) * 190 - state[at + 2] * 13) * dt;
              state[at + 3] +=
                ((goalY - state[at + 1]) * 190 - state[at + 3] * 13) * dt;
              state[at] += state[at + 2] * dt;
              state[at + 1] += state[at + 3] * dt;
            }
            if (radius < 0.3) continue;
            const px = homeX + state[at];
            const py = homeY + state[at + 1];
            path.moveTo(px + radius, py);
            path.arc(px, py, radius, 0, Math.PI * 2);
          }
        ctx.fillStyle = INK;
        ctx.fill(path);
      },
    );
  }, []);
  return (
    <div className={styles.toy}>
      <canvas ref={start} aria-hidden="true" className={styles.clickable} />
      <p
        data-result="The dots take another shape."
        aria-live="polite"
        className="sr-only"
      />
    </div>
  );
}
