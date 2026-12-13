import Link from "next/link";
import { BlogCard } from "@/components/BlogCard";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SnapRail } from "@/components/ui/SnapRail";
import { Icon } from "@/icons";
import { getPublishedEnglishPosts, getPublishedPosts } from "@/content/blog";
import { TRENDING_GUIDES } from "@/content/home-sections";

export function HomeJournalSection() {
  return (
    <section id="blog" className="shell-wide home-section" aria-labelledby="journal-heading">
      <div className="section-index">
        <span>05 / Grandmaster tactics</span>
        <span>Read. Think. Win</span>
      </div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <h2 id="journal-heading" className="editorial-title">
          Online chess tactics, opening traps &amp; speed chess guides
        </h2>
        <ButtonLink href="/blog" variant="secondary">
          All stories
          <Icon name="arrow-up-right" size={18} />
        </ButtonLink>
      </div>
      <SnapRail className="home-story-grid sm:grid gap-4" label="Stories and guides" breakpoint="sm">
        {getPublishedEnglishPosts().slice(0, 3).map((post) => (
          <BlogCard key={post.slug} post={post} />
        ))}
      </SnapRail>

      <Card className="mt-5 hidden border border-line sm:block">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <span className="eyebrow">Trending Guides &amp; Opening Weapons</span>
          <Link href="/blog" className="link-inline inline-flex min-h-11 items-center gap-1.5 text-caption font-semibold">
            Explore all {getPublishedPosts().length} guides
            <Icon name="arrow-right" size={14} />
          </Link>
        </div>
        <ul className="guide-links">
          {TRENDING_GUIDES.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="guide-link">
                <span className="guide-link-cat">
                  <span>{item.cat}</span>
                  <Icon name="arrow-up-right" size={14} />
                </span>
                <span className="guide-link-title">{item.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
