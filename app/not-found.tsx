import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "./(home)/copy";

export const metadata: Metadata = {
  title: notFound.title,
};

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-(--breakpoint-md) flex-col items-start gap-6 px-6 pt-24 pb-24">
      <h1 className="text-accent font-medium">{notFound.title}</h1>
      <p>{notFound.text}</p>
      <Link
        href="/"
        className="text-muted-foreground hover:text-accent transition-colors duration-150"
      >
        {notFound.link}
      </Link>
    </section>
  );
}
