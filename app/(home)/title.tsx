import styles from "./home.module.css";
import { Seat } from "./seat";

/** Lettering with room for the fish on top of its first `seat` letter. An "i" gives up its dot to the fish, and gets it back. Poke the fish and the letters give way. */
export function Title({
  seat,
  swell = 0.45,
  back,
  children,
}: {
  seat: string;
  swell?: number;
  back?: string;
  children: string;
}) {
  const at = children.indexOf(seat);
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" data-shoved className={styles.lettering}>
        <span className={styles.before}>{children.slice(0, at)}</span>
        <span className={styles.stool}>
          {seat === "i" ? "ı" : seat}
          {seat === "i" && <span className={styles.dot}>i</span>}
          <Seat fit={0.17} swell={swell} back={back} />
        </span>
        <span className={styles.after}>{children.slice(at + 1)}</span>
      </span>
    </>
  );
}
