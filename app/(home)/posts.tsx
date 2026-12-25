import { Link } from "@/components/link";
import { paths } from "@/constants";
import type { Metadata } from "@/lib/blog";
import styles from "./home.module.css";

const monthYear = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function Posts({ posts }: { posts: Metadata[] }) {
  return (
    <ul role="list" className={styles.posts}>
      {posts.map((post) => (
        <li key={post.slug}>
          <Link href={paths.post(post.slug)} className={styles.post}>
            <h3 className={styles.postTitle}>{post.title}</h3>
            <p>{post.description}</p>
            <p className={styles.date}>
              {monthYear.format(new Date(post.publishedDate))}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
