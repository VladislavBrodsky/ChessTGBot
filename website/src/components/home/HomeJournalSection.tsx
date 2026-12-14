import Link from "next/link";
import { BlogCard } from "@/components/BlogCard";
import { Icon } from "@/icons";
import { getPublishedEnglishPosts } from "@/content/blog";

export function HomeJournalSection() {
  return (
    <section id="blog" className="shell-wide home-section" aria-labelledby="journal-heading">
      <div className="section-index">
        <span>05 / Grandmaster tactics</span>
        <span>Read. Think. Win</span>
      </div>
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="journal-heading" className="editorial-title">
          Online chess tactics &amp; opening guides
        </h2>
        <Link
          href="/blog"
          className="link-inline inline-flex min-h-11 shrink-0 items-center gap-1.5 text-caption font-semibold text-fg-win"
        >
          <span>All stories</span>
          <Icon name="arrow-up-right" size={15} />
        </Link>
      </div>
      <div className="home-journal-grid">
        {getPublishedEnglishPosts().slice(0, 3).map((post) => (
          <BlogCard key={post.slug} post={post} />
        ))}
      </div>
    </section>
  );
}
