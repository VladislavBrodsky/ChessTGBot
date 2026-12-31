import { BlogCard } from "@/components/BlogCard";
import { Eyebrow } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { SnapRail } from "@/components/ui/SnapRail";
import { getBlogPostBySlug } from "@/content/blog";
import { Icon } from "@/icons";

/**
 * Hand-picked articles at the foot of an indexed product page. Google had found every
 * article from the sitemap but crawled none (Search Console, Nov 2026); links from pages
 * it already indexes are what raise their crawl priority. Unpublished or removed slugs
 * are skipped, so a list can never render a dead link.
 */
export function RelatedGuides({
  slugs,
  heading = "Related guides",
  id = "related-guides",
  className,
}: {
  slugs: readonly string[];
  heading?: string;
  id?: string;
  /** Only for pages whose <main> has no section spacing of its own (e.g. /play). */
  className?: string;
}) {
  const posts = slugs.map((slug) => getBlogPostBySlug(slug)).filter((post) => post !== undefined);
  if (posts.length === 0) return null;

  return (
    <section aria-labelledby={`${id}-heading`} className={className}>
      <div className="related-guides-head mb-6 flex flex-col items-center text-center gap-3 md:flex-row md:items-end md:justify-between md:text-start">
        <div className="flex flex-col items-center space-y-2 md:items-start">
          <Eyebrow icon="book-open-text">From the blog</Eyebrow>
          <h2 id={`${id}-heading`} className="editorial-title">
            {heading}
          </h2>
        </div>
        <ButtonLink href="/blog" variant="secondary" size="sm">
          All guides
          <Icon name="arrow-right" size={14} />
        </ButtonLink>
      </div>
      <SnapRail className="home-story-grid sm:grid gap-4" label={heading} breakpoint="sm">
        {posts.map((post) => (
          <BlogCard key={post.slug} post={post} />
        ))}
      </SnapRail>
    </section>
  );
}
