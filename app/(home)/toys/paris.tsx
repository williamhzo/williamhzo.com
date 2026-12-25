"use client";

import { useState, type CSSProperties } from "react";
import styles from "./toys.module.css";
import paris from "./paris.json";

const people = ["tourist", "young professional", "family", "business owner"];

const ordinal = (number: number) =>
  number === 1
    ? "1st"
    : number === 2
      ? "2nd"
      : number === 3
        ? "3rd"
        : `${number}th`;

/**
 * Darker ranks higher, and the last one still stands out from the page. The blues in between
 * are left out, because neither white nor dark numbers are easy to read on them.
 */
const colorsAt = (place: number) =>
  place < 12
    ? {
        fill: `color-mix(in srgb, #3063ea ${(place - 1) * 10}%, #0b2a8f)`,
        ink: "#fff",
      }
    : {
        fill: `color-mix(in srgb, #82aeff ${(place - 12) * 12.5}%, #5c93fa)`,
        ink: "#061a5e",
      };

function District({
  area: { number, d, x, y, size },
  place,
  wait = 0,
  onPoint,
}: {
  area: (typeof paris.areas)[number];
  place: number;
  /** Milliseconds before it changes color. */
  wait?: number;
  onPoint?: () => void;
}) {
  const { fill, ink } = colorsAt(place);
  return (
    <g
      data-first={place === 1 || undefined}
      style={
        {
          transformOrigin: `${x}px ${y}px`,
          "--wait": `${wait}ms`,
        } as CSSProperties
      }
      onPointerEnter={onPoint}
      onClick={onPoint}
    >
      <path d={d} fill={fill} />
      <text x={x} y={y + size * 0.36} fontSize={size} fill={ink}>
        {number}
      </text>
    </g>
  );
}

/** Paris, ranked for someone. */
export function Paris() {
  const [person, setPerson] = useState(0);
  const [before, setBefore] = useState(0);
  const [pointed, setPointed] = useState<number>();
  const best = paris.areas.find(({ ranks }) => ranks[person] === 1)!;
  const area = paris.areas.find(({ number }) => number === pointed) ?? best;
  const rank = area.ranks[person];

  /** The button at the foot of the project goes down the ranking. */
  function listen(toy: HTMLDivElement) {
    const button = toy.closest("[data-project]")!.querySelector("[data-play]")!;
    const goOn = () => {
      const next = (rank % paris.areas.length) + 1;
      setPointed(
        paris.areas.find(({ ranks }) => ranks[person] === next)!.number,
      );
    };
    button.addEventListener("click", goOn);
    return () => button.removeEventListener("click", goOn);
  }

  return (
    <div ref={listen} className={styles.paris}>
      <div className={styles.verdict}>
        <div role="group" aria-label="Rank Paris for" className={styles.people}>
          {people.map((name, index) => (
            <button
              key={name}
              type="button"
              aria-pressed={index === person}
              onClick={() => {
                setBefore(person);
                setPerson(index);
                setPointed(undefined);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <p aria-live="polite" className={styles.sentence}>
          For a {people[person]},{" "}
          {rank === 1
            ? `it’s the ${ordinal(area.number)}.`
            : `the ${ordinal(area.number)} comes ${ordinal(rank)}.`}
        </p>
        <ol className="sr-only">
          {[...paris.areas]
            .sort((a, b) => a.ranks[person] - b.ranks[person])
            .map(({ number, name }) => (
              <li key={number}>
                {ordinal(number)}, {name}
              </li>
            ))}
        </ol>
      </div>
      <svg
        viewBox="-6 -6 1012 548"
        aria-hidden="true"
        className={styles.map}
        onPointerLeave={() => setPointed(undefined)}
      >
        {paris.areas.map((one) => (
          <District
            key={one.number}
            area={one}
            place={one.ranks[person]}
            // Down the ranking, but there is never more than one winner.
            wait={one.ranks[before] === 1 ? 18 : one.ranks[person] * 18}
            onPoint={() => setPointed(one.number)}
          />
        ))}
        {/* Once more on top, or its neighbours would cover its edges */}
        {pointed && (
          <g key={pointed} className={styles.pointed}>
            <District area={area} place={rank} />
          </g>
        )}
      </svg>
    </div>
  );
}
