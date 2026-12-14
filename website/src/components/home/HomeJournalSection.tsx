import { BlogCard } from "@/components/BlogCard";
import { ButtonLink } from "@/components/ui/Button";
import { SnapRail } from "@/components/ui/SnapRail";
import { Icon } from "@/icons";
import { getPublishedEnglishPosts } from "@/content/blog";

export function HomeJournalSection() {
  return (
    <section id="blog" className="shell-wide home-section" aria-labelledby="journal-heading">
      <div className="section-index">
        <span>05 / Grandmaster tactics</span>
        <span>Read. Think. Win</span>
      </div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h2 id="journal-heading" className="editorial-title">
          Online chess tactics &amp; opening guides
        </h2>
        <ButtonLink href="/blog" variant="secondary" size="sm">
          All stories
          <Icon name="arrow-up-right" size={16} />
        </ButtonLink>
      </div>
      <SnapRail className="home-story-grid sm:grid gap-4" label="Stories and guides" breakpoint="sm">
        {getPublishedEnglishPosts().slice(0, 3).map((post) => (
          <BlogCard key={post.slug} post={post} />
        ))}
      </SnapRail>
    </section>
  );
}
