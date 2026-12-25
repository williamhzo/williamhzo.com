import type { CSSProperties } from "react";
import Image from "next/image";
import { Link } from "@/components/link";
import home from "./home.module.css";
import styles from "./project.module.css";
import type { ProjectProps } from "./projects";

/** Something of the project to play with, what there is to know in the corners, and the real thing one click away. */
export function Project({
  title,
  description,
  role,
  years,
  facts = [],
  source,
  url,
  domain,
  image,
  alt,
  ground,
  ink,
  Toy,
  hint,
}: ProjectProps) {
  return (
    <article
      className={styles.project}
      style={{ "--ground": ground, "--ink": ink } as CSSProperties}
    >
      <div className={styles.head}>
        <h2 className={`${home.title} ${styles.title}`}>{title}</h2>
        <div className={styles.about}>
          <p className={styles.description}>{description}</p>
          <p>
            {role}
            {role && years && ", "}
            <span className="whitespace-nowrap">{years}</span>
          </p>
        </div>
      </div>
      <Toy />
      <div className={styles.foot}>
        <ul role="list" className={styles.facts}>
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
          {source && (
            <li>
              <Link href={source.url}>{source.label}</Link>
            </li>
          )}
        </ul>
        <button type="button" data-play className={styles.hint}>
          {hint}
        </button>
        <Link href={url} className={styles.real}>
          <span className={styles.picture}>
            <Image src={image} alt={alt} sizes="24rem" loading="eager" />
          </span>
          <span className={styles.domain}>{domain}</span>
        </Link>
      </div>
    </article>
  );
}
