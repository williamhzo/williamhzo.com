"use client";

import { useCallback, useRef } from "react";
import { clamp, mix } from "../pufferfish";
import styles from "./toys.module.css";
import { mountToy } from "./toy";

type Vec = [number, number, number];

const INK = "#3a2ec4";
const BLADES = 24;
const HUB = 0.24;
const TIP = 0.87;

/** A point on a blade: `r` from hub to tip, `s` from its front edge to its back one. */
function onBlade(angle: number, r: number, s: number): Vec {
  const radius = mix(HUB, TIP, r);
  const twist = mix(0.95, 0.28, r);
  const chord = mix(0.17, 0.3, Math.sin(r * Math.PI * 0.62));
  const sweep = -0.42 * r * r;
  const across = (s - 0.5) * chord;
  const turn = angle + sweep + (across * Math.cos(twist)) / radius;
  return [
    Math.cos(turn) * radius,
    Math.sin(turn) * radius,
    across * Math.sin(twist) * 1.5 - r * 0.06,
  ];
}

const steps = Array.from({ length: 11 }, (_, index) => index / 10);

/** The front of a jet engine in wireframe. It spins as long as you push it. */
export function Fan() {
  const label = useRef<HTMLParagraphElement>(null);
  const start = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    let spin = 0;
    let speed = 0.5;
    let lastDrift = 0;
    let yaw = -0.5;
    let pitch = 0.1;
    let said = "";
    let labelWidth = 0;
    return mountToy(
      canvas,
      ({ ctx, width, height, isStacked, dt, drift, still, pointer }) => {
        const size = isStacked
          ? Math.min(height * 0.33, width * 0.36)
          : Math.min(height * 0.37, width * (width < 700 ? 0.36 : 0.23));
        const centre = {
          x: width * (isStacked || width < 700 ? 0.56 : 0.52),
          y: height * (isStacked ? 0.49 : 0.58),
        };
        const ease = (rate: number) => (still ? 1 : 1 - Math.exp(-dt * rate));

        const isUpper = pointer.y < centre.y;
        if (pointer.isDown && pointer.dragX) {
          const push = ((isUpper ? 1 : -1) * pointer.dragX) / size;
          spin += push;
          speed = mix(speed, push / dt, 0.35);
        } else if (!pointer.isDown) {
          speed += (0.22 - speed) * ease(0.7);
          if (pointer.isClicked) speed += 7;
          spin += still ? (pointer.isClicked ? 0.6 : 0) : speed * dt;
        } else speed *= 0.86;
        spin += (drift - lastDrift) * 2.6;
        lastDrift = drift;

        const lookX = pointer.isOver ? (pointer.x - centre.x) / width : 0;
        const lookY = pointer.isOver ? (pointer.y - centre.y) / height : 0;
        yaw = mix(yaw, -0.5 + clamp(lookX, -0.6, 0.6) * 0.5, ease(4));
        pitch = mix(pitch, 0.1 + clamp(lookY, -0.6, 0.6) * 0.32, ease(4));
        const [cy, sy, cp, sp] = [
          Math.cos(yaw),
          Math.sin(yaw),
          Math.cos(pitch),
          Math.sin(pitch),
        ];
        const project = ([x, y, z]: Vec): [number, number] => {
          const rx = x * cy + z * sy;
          const rz = -x * sy + z * cy;
          const ry = y * cp - rz * sp;
          const near = y * sp + rz * cp;
          const scale = (size * 3.4) / (3.4 + near);
          return [centre.x + rx * scale, centre.y + ry * scale];
        };
        const trace = (path: Path2D, points: Vec[]) =>
          points.forEach((point, index) => {
            const [x, y] = project(point);
            if (index) path.lineTo(x, y);
            else path.moveTo(x, y);
          });
        const ring = (radius: number, z: number, count = 96) =>
          Array.from({ length: count + 1 }, (_, index): Vec => {
            const angle = (index / count) * Math.PI * 2;
            return [Math.cos(angle) * radius, Math.sin(angle) * radius, z];
          });

        ctx.strokeStyle = INK;
        ctx.lineJoin = "round";
        const fine = Math.max(0.8, size / 520);

        // The casing: a lip that curls over and a barrel that runs back.
        const lip = [
          [1.0, 0.02],
          [1.03, -0.13],
          [1.1, -0.2],
          [1.18, -0.17],
          [1.25, 0],
          [1.3, 0.28],
          [1.32, 0.62],
          [1.3, 1],
          [1.24, 1.4],
        ];
        const casing = new Path2D();
        lip.forEach(([radius, z]) => trace(casing, ring(radius, z)));
        for (let index = 0; index < 48; index++) {
          const angle = (index / 48) * Math.PI * 2;
          trace(
            casing,
            lip.map(
              ([radius, z]): Vec => [
                Math.cos(angle) * radius,
                Math.sin(angle) * radius,
                z,
              ],
            ),
          );
        }
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = fine;
        ctx.stroke(casing);
        ctx.globalAlpha = 1;
        const rims = new Path2D();
        trace(rims, ring(1.1, -0.2));
        trace(rims, ring(1, 0.02));
        ctx.lineWidth = fine * 3;
        ctx.stroke(rims);

        // Which blade is under the pointer
        let held = -1;
        if (pointer.isOver) {
          let best = size * 0.12;
          for (let index = 0; index < BLADES; index++)
            for (const r of [0.2, 0.4, 0.6, 0.8, 1]) {
              const angle = spin + (index / BLADES) * Math.PI * 2;
              const [x, y] = project(onBlade(angle, r, 0.5));
              const distance = Math.hypot(x - pointer.x, y - pointer.y);
              if (distance >= best) continue;
              best = distance;
              held = index;
            }
        }

        for (let index = 0; index < BLADES; index++) {
          const angle = spin + (index / BLADES) * Math.PI * 2;
          const outline = new Path2D();
          trace(outline, [
            ...steps.map((r) => onBlade(angle, r, 0)),
            ...steps.map((_, at) => onBlade(angle, 1 - at / 10, 1)),
          ]);
          outline.closePath();
          ctx.fillStyle = index === held ? INK : "#d9d4ff";
          ctx.fill(outline);
          ctx.lineWidth = fine * 2;
          ctx.stroke(outline);
          const ribs = new Path2D();
          for (const s of [0.25, 0.5, 0.75])
            trace(
              ribs,
              steps.map((r) => onBlade(angle, r, s)),
            );
          for (const r of [0.2, 0.4, 0.6, 0.8])
            trace(
              ribs,
              [0, 0.5, 1].map((s) => onBlade(angle, r, s)),
            );
          ctx.strokeStyle = index === held ? "#d9d4ff" : INK;
          ctx.globalAlpha = 0.5;
          ctx.lineWidth = fine * 0.8;
          ctx.stroke(ribs);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = INK;
        }

        // The spinner, with the spiral that tells people on the ground it is running
        const cone = new Path2D();
        trace(cone, ring(HUB, -0.02, 48));
        cone.closePath();
        ctx.fillStyle = "#d9d4ff";
        ctx.fill(cone);
        ctx.lineWidth = fine * 1.7;
        ctx.stroke(cone);
        const nose = new Path2D();
        for (const t of [0.75, 0.5, 0.25])
          trace(nose, ring(HUB * Math.sqrt(t), -0.02 - (1 - t) * 0.26, 40));
        for (let index = 0; index < 12; index++) {
          const angle = spin + (index / 12) * Math.PI * 2;
          trace(
            nose,
            steps.map(
              (t): Vec => [
                Math.cos(angle) * HUB * Math.sqrt(t),
                Math.sin(angle) * HUB * Math.sqrt(t),
                -0.02 - (1 - t) * 0.26,
              ],
            ),
          );
        }
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = fine * 0.8;
        ctx.stroke(nose);
        ctx.globalAlpha = 1;
        const spiral = new Path2D();
        trace(
          spiral,
          Array.from({ length: 40 }, (_, index): Vec => {
            const t = index / 39;
            const angle = spin + t * 5.6;
            const radius = HUB * 0.9 * Math.sqrt(t);
            return [
              Math.cos(angle) * radius,
              Math.sin(angle) * radius,
              -0.03 - (1 - t * 0.74) * 0.26,
            ];
          }),
        );
        ctx.lineWidth = Math.max(2.5, size * 0.014);
        ctx.lineCap = "round";
        ctx.stroke(spiral);

        const text =
          held < 0
            ? ""
            : `Blade ${String(held + 1).padStart(2, "0")} of ${BLADES}`;
        if (label.current) {
          if (text !== said) {
            label.current.textContent = text;
            labelWidth = label.current.offsetWidth;
          }
          said = text;
          const x = Math.min(pointer.x + 18, width - labelWidth - 8);
          label.current.style.transform = `translate(${x}px, ${pointer.y + 18}px)`;
        }
      },
    );
  }, []);
  return (
    <div className={styles.toy}>
      <canvas ref={start} aria-hidden="true" className={styles.draggable} />
      <p
        data-result="The engine speeds up."
        aria-live="polite"
        className="sr-only"
      />
      <p ref={label} aria-hidden="true" className={styles.tag} />
    </div>
  );
}
