import { Link } from "@/components/link";
import { paths } from "@/constants";
import { getBlogPosts } from "@/lib/blog";
import styles from "./home.module.css";
import { Opening } from "./opening";
import { Project } from "./project";
import { projects } from "./projects";
import { Seat } from "./seat";
import { Stage } from "./stage";
import { Title } from "./title";

const elsewhere = [
  { label: "Email", href: "mailto:hi@williamhzo.com" },
  { label: "X", href: paths.x },
  { label: "GitHub", href: paths.github },
  { label: "LinkedIn", href: paths.linkedin },
];

const monthYear = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default function Home() {
  return (
    <Stage>
      <Header />
      <Opening />
      <Work />
      <Writing />
      <Contact />
    </Stage>
  );
}

function Header() {
  return (
    <header className={styles.header}>
      <p>William</p>
      <nav className={styles.nav}>
        <Link href="#work">Work</Link>
        <Link href="#writing">Writing</Link>
        <Link href="#contact">Get in touch</Link>
      </nav>
    </header>
  );
}

function Work() {
  return (
    <section>
      <h2 id="work" className={styles.heading}>
        Work
      </h2>
      {projects.map((project) => (
        <Project key={project.title} {...project} />
      ))}
    </section>
  );
}

async function Writing() {
  const posts = await getBlogPosts();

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
    </section>
  );
}

function Contact() {
  return (
    <footer id="contact" className={styles.contact}>
      <span className={styles.edge}>
        <Seat fit={0.17} swell={0.65} />
      </span>
      <p className={styles.today}>
        Paris based, always open to chat about AI tools & workflows, design,
        craft, building communities, product, motorcycles, shipping fast & more.
      </p>
      <h2 className={styles.closing}>
        <Link href={paths.cal}>
          <Title seat="i" swell={0.4}>
            Get in touch
          </Title>
        </Link>
      </h2>
      <ul role="list" className={styles.elsewhere}>
        {elsewhere.map((link) => (
          <li key={link.label}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </footer>
  );
}
