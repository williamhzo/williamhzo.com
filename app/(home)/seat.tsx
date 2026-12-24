import styles from "./home.module.css";

/** A place for the fish. One em wide, so the fish is sized by the type it sits on. */
export function Seat({
  fit,
  swell,
  lift = true,
  back,
}: {
  fit: number;
  swell: number;
  lift?: boolean;
  back?: string;
}) {
  return (
    <span
      data-seat
      data-fit={fit}
      data-swell={swell}
      data-lift={lift || undefined}
      data-back={back}
      className={styles.seat}
    />
  );
}
