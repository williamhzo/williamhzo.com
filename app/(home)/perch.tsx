"use client";

import { useCallback, type ReactNode } from "react";
import Link from "next/link";
import { mountEngine } from "./engine";
import { condensed } from "./font";
import home from "./home.module.css";
import styles from "./perch.module.css";

/** A page of its own, where the fish only has one title to sit on. */
export function Perch({ children }: { children: ReactNode }) {
  const start = useCallback((page: HTMLDivElement | null) => {
    const canvas = page?.querySelector<HTMLCanvasElement>(":scope > canvas");
    if (page && canvas) return mountEngine(page, canvas, () => ({}));
  }, []);
  return (
    <div
      ref={start}
      className={`${condensed.variable} ${home.page} ${styles.perch}`}
    >
      <canvas aria-hidden="true" className={home.canvas} />
      <div>
        <header className={home.header}>
          <Link href="/">William</Link>
        </header>
        {children}
      </div>
    </div>
  );
}
