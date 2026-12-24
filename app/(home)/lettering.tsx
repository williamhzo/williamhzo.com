import { Fragment, type ReactNode } from "react";
import styles from "./home.module.css";

/** A place for the fish. One em wide, so the fish is sized by the type it sits on. */
export function Seat({
  fit,
  swell,
  lift = true,
}: {
  fit: number;
  swell: number;
  lift?: boolean;
}) {
  return (
    <span
      data-seat
      data-fit={fit}
      data-swell={swell}
      data-lift={lift || undefined}
      className={styles.seat}
    />
  );
}

/** Text cut into letters that can each be moved. Words stay whole. */
export function Letters({
  children,
  seatAt,
  seat,
}: {
  children: string;
  seatAt?: number;
  seat?: ReactNode;
}) {
  const words = children.split(" ");
  const starts = words.map((_, index) =>
    words.slice(0, index).reduce((sum, word) => sum + word.length + 1, 0),
  );
  return words.map((word, index) => (
    <Fragment key={index}>
      {index > 0 && " "}
      <span data-word className={styles.word}>
        {[...word].map((letter, at) => {
          const isSeat = starts[index] + at === seatAt;
          return (
            <span
              key={at}
              data-letter={letter}
              className={isSeat ? styles.stool : styles.letter}
            >
              <span>{isSeat && letter === "i" ? "ı" : letter}</span>
              {isSeat && letter === "i" && (
                <span className={styles.dot}>i</span>
              )}
              {isSeat && seat}
            </span>
          );
        })}
      </span>
    </Fragment>
  ));
}

/** Lettering, with the fish on top of its first `seat` letter. An "i" gives up its dot to the fish, and gets it back. */
export function Title({
  seat,
  swell = 0.8,
  children,
}: {
  seat: string;
  swell?: number;
  children: string;
}) {
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" data-shoved="title" className={styles.lettering}>
        <Letters
          seatAt={children.indexOf(seat)}
          seat={<Seat fit={0.17} swell={swell} />}
        >
          {children}
        </Letters>
      </span>
    </>
  );
}
