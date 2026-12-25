"use client";

import { play, type Act } from "./acts";
import styles from "./home.module.css";
import { Letters, Seat } from "./lettering";

export function Opening() {
  return (
    <h1 className={styles.sentence}>
      <span className="sr-only">
        AI-native product engineer with a keen eye for design, building high
        value user experiences, fast.
      </span>
      <span aria-hidden="true" data-shoved="sentence" className={styles.lines}>
        <Letters>AI-native product</Letters> <br />
        <Letters>engineer with</Letters> <br />
        <Letters>a keen eye</Letters>
        <span className={styles.gap}>
          <Seat fit={0.37} swell={0.5} lift={false} />
        </span>
        <br className={styles.narrow} />
        <Letters>for design,</Letters> <br />
        <Word act="build">building</Word> <br className={styles.narrow} />
        <Word act="reach">high</Word> <Letters>value</Letters> <br />
        <Letters>user experiences,</Letters> <br className={styles.narrow} />
        <Word act="dash">fast.</Word>
      </span>
    </h1>
  );
}

/** A word that does what it says when it is pointed at. */
function Word({ act, children }: { act: Act; children: string }) {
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
      <Letters>{children}</Letters>
    </span>
  );
}
