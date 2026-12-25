import type { CSSProperties } from "react";
import Image from "next/image";
import { Link } from "@/components/link";
import home from "./home.module.css";
import type { ProjectProps } from "./projects";
import styles from "./work.module.css";

/** The picture takes the width. Everything there is to read sits above it. */
export function Project({
  title,
  description,
  url,
  domain,
  image,
  alt,
  ground,
  ink,
  focus,
  focusSmall,
  focusSquare,
  ratioSmall,
}: ProjectProps) {
  return (
    <article
      className={styles.project}
      style={
        {
          "--ground": ground,
          "--ink": ink,
          "--focus": focus,
          "--focus-small": focusSmall,
          "--focus-square": focusSquare,
          "--ratio-small": ratioSmall,
        } as CSSProperties
      }
    >
      <Link href={url} className={styles.link}>
        <h2 data-tall className={`${home.title} ${styles.title}`}>
          <span className={home.lettering}>{title}</span>
        </h2>
        <div className={styles.about}>
          <p className={styles.description}>{description}</p>
          <p className={styles.domain}>{domain}</p>
        </div>
        <span className={styles.picture}>
          <Image
            src={image}
            alt={alt}
            sizes="(min-width: 48rem) 100vw, 140vw"
            loading="eager"
          />
        </span>
      </Link>
    </article>
  );
}
