"use client";

import { useCallback, useRef } from "react";
import { clamp, mix } from "../pufferfish";
import styles from "./toys.module.css";
import { mountToy } from "./toy";

const stations = [
  { name: "worldwide fm", city: "London", zone: "Europe/London" },
  { name: "fip", city: "Paris", zone: "Europe/Paris" },
  { name: "dublab", city: "Los Angeles", zone: "America/Los_Angeles" },
  { name: "nts 1", city: "London", zone: "Europe/London" },
  { name: "operator radio", city: "Rotterdam", zone: "Europe/Amsterdam" },
  { name: "le mellotron", city: "Paris", zone: "Europe/Paris" },
  { name: "rinse fm", city: "London", zone: "Europe/London" },
];

const INK = "#0d0d0f";
const SLICE = 3;

const noise = (seed: number) => {
  const value = Math.sin(seed * 91.7) * 43758.5453;
  return value - Math.floor(value);
};

const timeIn = (timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

/** A radio dial. Names break up into static between two stations. */
export function Dial() {
  const label = useRef<HTMLParagraphElement>(null);
  const spoken = useRef<HTMLParagraphElement>(null);
  const start = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    const family = getComputedStyle(canvas).fontFamily;
    let names: { image: HTMLCanvasElement; width: number }[] = [];
    let drawnAt = "";
    let at = 0;
    let speed = 0;
    let offset = 0;
    let lastDrift = 0;
    let isHeld = false;
    let isTurned = false;
    let said = "";

    /** Every name as large as it can be and still fit the screen. */
    function render(size: number, room: number) {
      names = stations.map(({ name }) => {
        const image = document.createElement("canvas");
        const ctx = image.getContext("2d")!;
        ctx.font = `400 ${size}px ${family}`;
        const full = ctx.measureText(name).width;
        const fit = Math.min(1, room / full);
        const font = `400 ${size * fit}px ${family}`;
        const width = Math.ceil(full * fit + size * 0.1);
        image.width = width * 2;
        image.height = size * 2.4;
        ctx.scale(2, 2);
        ctx.font = font;
        ctx.fillStyle = INK;
        ctx.textBaseline = "alphabetic";
        ctx.fillText(name, size * 0.05, size * 0.92);
        return { image, width };
      });
    }

    return mountToy(
      canvas,
      ({ ctx, width, height, time, dt, drift, still, pointer }) => {
        const size = Math.round(
          Math.min(height * 0.62, width * (width < 700 ? 0.4 : 0.3)),
        );
        if (drawnAt !== `${size} ${width}`) render(size, width * 0.88);
        drawnAt = `${size} ${width}`;
        const gap = size * 0.55;
        const centres: number[] = [];
        let x = 0;
        for (const name of names) {
          centres.push(x + name.width / 2);
          x += name.width + gap;
        }
        const last = names.length - 1;
        const where = (value: number) => {
          const index = clamp(Math.floor(value), 0, last - 1);
          return mix(centres[index], centres[index + 1], value - index);
        };

        // Scrolling turns the knob too.
        offset += (drift - lastDrift) * 2.2;
        lastDrift = drift;
        // The names stay under the hand.
        const here = clamp(Math.floor(at), 0, last - 1);
        const pull = -pointer.dragX / (centres[here + 1] - centres[here]);
        if (pointer.isDown) {
          isHeld = true;
          at += pull;
          speed = mix(speed, pull / dt, 0.4);
        } else {
          if (isHeld) offset = Math.round(at + speed * 0.16);
          isHeld = false;
          const goal = clamp(Math.round(offset), 0, last);
          offset = clamp(offset, -0.4, last + 0.4);
          if (pointer.isClicked) offset = goal === last ? 0 : goal + 1;
          if (still) {
            at = clamp(Math.round(offset), 0, last);
            speed = 0;
          } else {
            speed += ((goal - at) * 90 - speed * 15) * dt;
            at += speed * dt;
          }
        }
        at = clamp(at, -0.3, last + 0.3);
        const nearest = clamp(Math.round(at), 0, last);
        const detuned = clamp((Math.abs(at - nearest) - 0.03) * 2.6, 0, 1);

        const shift = width / 2 - where(at);
        const top = (height - size * 1.35) / 2;
        const scale = height - Math.max(26, height * 0.1);
        // The needle
        ctx.fillStyle = "#fff";
        ctx.fillRect(width / 2 - 2, top - size * 0.02, 4, scale - top + 6);

        for (const [index, { image, width: long }] of names.entries()) {
          const left = shift + centres[index] - long / 2;
          if (left > width || left + long < 0) continue;
          const away = index === nearest ? detuned : 1;
          const rows = Math.ceil((size * 1.2) / SLICE);
          const tick = still ? 0 : Math.floor(time * 18);
          ctx.globalAlpha = index === nearest ? 1 : 0.9;
          for (let row = 0; row < rows; row++) {
            const wave =
              Math.sin(row * 0.19 + time * 7) * 0.5 +
              (noise(row * 1.7 + tick * 3.1 + index) - 0.5);
            const slip = away * away * wave * size * 0.17;
            if (away > 0.3 && noise(row + tick * 7) < away * 0.34) continue;
            ctx.drawImage(
              image,
              0,
              row * SLICE * 2,
              long * 2,
              SLICE * 2,
              left + slip,
              top + row * SLICE,
              long,
              SLICE + 0.5,
            );
          }
        }
        ctx.globalAlpha = 1;

        // The scale under it
        const step = size * 0.11;
        const from = -(-where(at) % step) - step;
        ctx.fillStyle = INK;
        for (let mark = -from - step * 2; mark < width + step; mark += step) {
          const id = Math.round((mark - shift) / step);
          const isTall = id % 5 === 0;
          const long = height * (isTall ? 0.075 : 0.04);
          ctx.fillRect(shift + id * step - 1, scale - long, 2, long);
        }

        const { name, city, zone } = stations[nearest];
        // The time is only looked up when it can have changed.
        const now = detuned > 0.5 ? "" : `${nearest} ${Math.floor(time)}`;
        if (label.current && now !== said) {
          label.current.textContent = now && `${city}, ${timeIn(zone)}`;
          said = now;
        }
        // Scrolling past should not read out every station.
        isTurned ||= pointer.isDown || pointer.isClicked;
        const isTuned = !pointer.isDown && nearest === Math.round(offset);
        if (spoken.current && isTurned && isTuned && !detuned) {
          spoken.current.textContent = name;
          isTurned = false;
        }
      },
    );
  }, []);
  return (
    <div className={`${styles.toy} ${styles.band}`}>
      <canvas ref={start} aria-hidden="true" className={styles.draggable} />
      <p ref={spoken} aria-live="polite" className="sr-only" />
      <p ref={label} className={styles.onAir} />
    </div>
  );
}
