import type { ReactNode } from "react";
import { Project } from "./project";
import { ProjectIndex } from "./project-index";
import { projects } from "./projects";
import styles from "./work.module.css";

const stopOf = (index: number) => (index ? `work-${index + 1}` : "work");

/** Scrolling goes from `children` into the eye of the fish. The work is what it sees, one project to a blink. */
export function Work({ children }: { children: ReactNode }) {
  return (
    <div className={styles.pinned}>
      <div className={styles.stage}>
        <div>{children}</div>
        <div data-through className={styles.through}>
          <div className={styles.layers}>
            <ProjectIndex
              stops={projects.map(({ title }, index) => ({
                title,
                stop: stopOf(index),
              }))}
            />
            {projects.map((project, index) => (
              <div
                key={project.title}
                data-project
                data-stop={stopOf(index)}
                className={styles.layer}
              >
                <Project {...project} />
              </div>
            ))}
          </div>
          <span data-veil className={styles.veil} />
        </div>
      </div>
      <div data-dive className={styles.dive} />
      <div data-looks className={styles.looks}>
        {projects.map((project, index) => (
          <span
            key={project.title}
            id={stopOf(index)}
            className={styles.look}
          />
        ))}
      </div>
    </div>
  );
}
