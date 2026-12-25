import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "./(home)/copy";
import home from "./(home)/home.module.css";
import { Title } from "./(home)/lettering";
import { Perch } from "./(home)/perch";
import styles from "./(home)/perch.module.css";

export const metadata: Metadata = {
  title: notFound.title,
};

export default function NotFound() {
  return (
    <Perch>
      <h1 className={`${home.title} ${styles.title}`}>
        <Title seat="i">{notFound.title}</Title>
      </h1>
      <p className={styles.intro}>{notFound.text}</p>
      <Link href="/" className={styles.back}>
        {notFound.link}
      </Link>
    </Perch>
  );
}
