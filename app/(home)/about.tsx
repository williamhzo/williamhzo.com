import styles from "./about.module.css";
import { about } from "./copy";
import home from "./home.module.css";
import { Title } from "./lettering";

export function About() {
  const [lead, ...others] = about.paragraphs;
  return (
    <section id="about" className={styles.about}>
      <div className={styles.story}>
        <h2 className={`${home.title} ${styles.title}`}>
          <Title seat="i" swell={0.35}>
            {about.title}
          </Title>
        </h2>
        <div className={styles.text}>
          <p className={styles.lead}>{lead}</p>
          {others.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
      <ul role="list" className={styles.path}>
        {about.path.map(({ company, role, years, note }) => (
          <li key={company}>
            <h3 className={home.postTitle}>{company}</h3>
            <p>
              {role}
              {note && <span>{note}</span>}
            </p>
            <p className={styles.years}>{years}</p>
          </li>
        ))}
      </ul>
      <p className={styles.languages}>{about.languages}</p>
    </section>
  );
}
