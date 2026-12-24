"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { Link } from "@/components/link";
import styles from "./home.module.css";
import type { ProjectProps } from "./projects";
import { Title } from "./title";

export function Project({
  title,
  description,
  url,
  domain,
  image,
  ground,
  ink,
  seat,
  focus,
  focusSmall,
  ratioSmall,
  back,
}: ProjectProps) {
  return (
    <>
      <span />
      <article
        className={styles.project}
        style={
          {
            "--ground": ground,
            "--ink": ink,
            "--focus": focus,
            "--focus-small": focusSmall,
            "--ratio-small": ratioSmall,
          } as CSSProperties
        }
        // A project under the next one counts as on screen, so the keyboard needs help to bring it back.
        onFocus={({ target, currentTarget }) => {
          if (target.matches(":focus-visible"))
            currentTarget.previousElementSibling?.scrollIntoView();
        }}
      >
        <Link href={url} className={styles.projectLink}>
          <h3 className={styles.title}>
            <Title seat={seat} back={back}>
              {title}
            </Title>
          </h3>
          <div className={styles.about}>
            <p>{description}</p>
            <p className={styles.domain}>{domain}</p>
          </div>
          <Image
            src={image}
            alt=""
            sizes="(min-width: 64rem) and (min-aspect-ratio: 7/5) 76vw, (min-width: 48rem) 100vw, 140vw"
            loading="eager"
            className={styles.picture}
          />
        </Link>
      </article>
    </>
  );
}
