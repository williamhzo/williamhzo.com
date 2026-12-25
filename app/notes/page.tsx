import type { Metadata } from "next";
import { getBlogPosts } from "@/lib/blog";
import home from "../(home)/home.module.css";
import { Title } from "../(home)/lettering";
import { Perch } from "../(home)/perch";
import styles from "../(home)/perch.module.css";
import { Posts } from "../(home)/posts";

const intro =
  "On design, code and building products. Published whenever the blog paralysis lifts.";

export const metadata: Metadata = {
  title: "Notes",
  description: intro,
  alternates: {
    canonical: "/notes",
  },
};

export default async function NotesPage() {
  return (
    <Perch>
      <h1 className={`${home.title} ${styles.title}`}>
        <Title seat="o">Notes</Title>
      </h1>
      <p className={styles.intro}>{intro}</p>
      <Posts posts={await getBlogPosts()} />
    </Perch>
  );
}
