"use client";

import { useState } from "react";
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

const blues = ["#0b2a8f", "#1f4fe3", "#5c93fa", "#82aeff"];

/** Darker ranks higher. The last one still stands out from the page. */
function blueAt(place: number) {
  const at = ((place - 1) / 19) * (blues.length - 1);
  const index = Math.min(blues.length - 2, Math.floor(at));
  const share = Math.round((1 - at + index) * 100);
  return `color-mix(in srgb, ${blues[index]} ${share}%, ${blues[index + 1]})`;
}

function District({
  area: { number, d, x, y, size },
  place,
  onPoint,
}: {
  area: (typeof paris.areas)[number];
  place: number;
  onPoint?: () => void;
}) {
  return (
    <g
      data-first={place === 1 || undefined}
      style={{ transformOrigin: `${x}px ${y}px` }}
      onPointerEnter={onPoint}
      onClick={onPoint}
    >
      <path
        d={d}
        fill={blueAt(place)}
        style={{ transitionDelay: `${place * 14}ms` }}
      />
      <text
        x={x}
        y={y + size * 0.36}
        fontSize={size}
        fill={place < 12 ? "#fff" : "#061a5e"}
      >
        {number}
      </text>
    </g>
  );
}

/** Paris, ranked for someone. */
export function Paris() {
  const [person, setPerson] = useState(0);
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
