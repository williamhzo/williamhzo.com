import { POSTS } from "@/lib/blog";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  const { default: Post, metadata } = await import(`@/content/${slug}.mdx`);

  const dateObj = new Date(metadata.publishedDate);
  const formattedDate = dateObj.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <article>
      <h1 className="max-w-[14ch] pt-16 font-(family-name:--font-condensed) text-[clamp(3.5rem,11.5vw,12rem)] leading-[0.94] tracking-[-0.012em] text-balance sm:pt-24">
        {metadata.title}
      </h1>
      <div className="mt-10 mb-14 grid gap-3 border-y-2 py-5 text-lg sm:mb-20 sm:grid-cols-[1fr_auto] sm:gap-8">
        <p className="max-w-[48ch] text-pretty">{metadata.description}</p>
        <time dateTime={metadata.publishedDate}>{formattedDate}</time>
      </div>
      <div className="prose prose-lg prose-headings:text-link prose-headings:font-medium prose-headings:tracking-tight prose-a:text-link prose-a:underline-offset-4 marker:text-link prose-hr:border-link/20 prose-pre:rounded-none prose-pre:bg-[#17150f] mx-auto text-pretty text-[#17150f]">
        <Post />
      </div>
    </article>
  );
}

export function generateStaticParams() {
  return POSTS.map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;
