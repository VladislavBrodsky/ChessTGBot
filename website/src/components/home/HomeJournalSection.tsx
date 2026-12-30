import Link from "next/link";
import { BlogCard } from "@/components/BlogCard";
import { Eyebrow } from "@/components/ui/Badge";
import { Icon } from "@/icons";
import { firstArticleFen, getPublishedEnglishPosts } from "@/content/blog";

export function HomeJournalSection() {
  return (
    <section id="blog" className="shell-wide home-section" aria-labelledby="journal-heading">
      <div className="home-journal-head mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="space-y-2">
          <Eyebrow icon="book-open-text">From the journal</Eyebrow>
          <h2 id="journal-heading" className="editorial-title">
            Online chess tactics &amp; opening guides
          </h2>
        </div>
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
          <BlogCard
            key={post.slug}
            post={{
              slug: post.slug,
              title: post.title,
              subtitle: post.subtitle,
              excerpt: post.excerpt,
              category: post.category,
              author: post.author,
              readingTime: post.readingTime,
              publishedAt: post.publishedAt,
              lang: post.lang,
              previewFen: firstArticleFen(post),
            }}
          />
        ))}
      </div>
    </section>
  );
}
