import { Metadata } from "next";
import Link from "next/link";
import { condensed } from "@/app/(home)/font";
import { paths } from "@/constants";
import { getBlogPostMetadata } from "@/lib/blog";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const post = await getBlogPostMetadata(slug);

  return {
    title: post.title,
    description: post.description,
    alternates: {
      canonical: post.canonicalUrl,
    },
    openGraph: {
      url: post.canonicalUrl,
    },
  };
}

export default function MdxLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${condensed.variable} text-link px-5 pb-32 sm:px-6`}>
      <header className="flex justify-between py-5 text-lg font-medium">
        <Link href="/">William</Link>
        <Link href={paths.notes}>All notes</Link>
      </header>
      {children}
    </div>
  );
}
