"use client";

import { play, playInOrder, type Act } from "./acts";
import styles from "./home.module.css";
import { Seat } from "./seat";

export function Opening() {
  return (
    <h1 className={styles.sentence} data-shoved ref={playInOrder}>
      <span className="sr-only">
        AI-native product engineer with a keen eye for design, building high
        value user experiences, fast.
      </span>
      <span aria-hidden="true">
        <span className={styles.above}>
          AI-native product <br />
          engineer with
        </span>
        <span className={styles.middle}>
          <span className={styles.before}>a keen eye</span>
          <span className={styles.gap}>
            <Seat fit={0.37} swell={0.28} lift={false} />
          </span>
          <br className={styles.narrow} />
          <span className={styles.after}>for design,</span>
        </span>
        <span className={styles.below}>
          <Word act="build">building</Word> <br className={styles.narrow} />
          <Word act="reach">high</Word> value <br />
          user experiences, <br className={styles.narrow} />
          <Word act="dash">fast.</Word>
        </span>
      </span>
    </h1>
  );
}

/** A word that does what it says when the page opens, and again when it is pointed at. */
function Word({ act, children }: { act: Act; children: string }) {
  const parts = act === "build" ? [...children] : [children];
  return (
    <span
      data-act={act}
      className={styles.word}
      onPointerEnter={({ currentTarget, pointerType }) => {
        // A finger that lands here may be about to scroll. A tap ends in a click.
        if (pointerType === "mouse") play(currentTarget);
      }}
      onClick={({ currentTarget }) => play(currentTarget)}
    >
      {parts.map((part, index) => (
        <span key={index}>{part}</span>
      ))}
    </span>
  );
}
