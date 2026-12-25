import { Link } from "@/components/link";
import { paths } from "@/constants";
import { getBlogPosts } from "@/lib/blog";
import { About } from "./about";
import { colophon } from "./copy";
import { Header } from "./header";
import styles from "./home.module.css";
import { Seat, Title } from "./lettering";
import { Opening } from "./opening";
import { Stage } from "./stage";
import { Work } from "./work";

const elsewhere = [
  { label: "Calendar", href: paths.cal },
  { label: "X", href: paths.x },
  { label: "GitHub", href: paths.github },
  { label: "LinkedIn", href: paths.linkedin },
];

const featuredPosts = ["shape", "pixel-perfect"];

const monthYear = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default function Home() {
  return (
    <Stage>
      <Work>
        <Header />
        <Opening />
      </Work>
      <About />
      <Writing />
      <Contact />
    </Stage>
  );
}

async function Writing() {
  const posts = (await getBlogPosts()).filter(({ slug }) =>
    featuredPosts.includes(slug),
  );

  return (
    <section id="writing" className={styles.writing}>
      <h2 className={styles.title}>
        <Title seat="i">Writing</Title>
      </h2>
      <ul role="list">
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
      <Link href={paths.notes} className={styles.allNotes}>
        All notes
      </Link>
    </section>
  );
}

function Contact() {
  return (
    <footer id="contact" className={styles.contact}>
      <span className={styles.edge}>
        <Seat fit={0.17} swell={0.65} />
      </span>
      <div className={styles.aside}>
        <p className={styles.today}>
          Based in Paris. Always happy to talk product, design, AI tools,
          motorcycles or coffee.
        </p>
        <p className={styles.colophon}>
          {colophon.text}{" "}
          <Link href={colophon.link.url}>{colophon.link.label}</Link>
        </p>
        <ul role="list" className={styles.elsewhere}>
          {elsewhere.map((link) => (
            <li key={link.label}>
              <Link href={link.href}>{link.label}</Link>
            </li>
          ))}
        </ul>
      </div>
      <h2 className={styles.closing}>
        <Link href={paths.email}>
          <span data-riser className={styles.riser}>
            <Title seat="i" swell={0.9}>
              Get in touch
            </Title>
          </span>
        </Link>
      </h2>
    </footer>
  );
}
