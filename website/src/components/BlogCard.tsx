import { Badge } from "@/components/ui/Badge";
import Image from "next/image";
import Link from "next/link";
import type { BlogPost } from "@/content/blog";
import { LANGUAGE_META } from "@/content/blog-i18n";
import { Icon, type IconName } from "@/icons";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { ShineBorder } from "@/components/magicui/shine-border";
import { articleArt, chessArt } from "@/lib/chess-art";

export type BlogSummary = Pick<
  BlogPost,
  | "slug"
  | "title"
  | "subtitle"
  | "excerpt"
  | "category"
  | "author"
  | "readingTime"
  | "publishedAt"
  | "lang"
>;
const categoryIcons: Record<BlogPost["category"], IconName> = {
  Tactics: "target",
  Openings: "strategy",
  Product: "device-mobile",
  Academy: "graduation-cap",
  "Chess News": "globe",
  "Chess Culture": "chats-circle",
  "Match Rules": "scales",
};
const SHORT_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatCardDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? isoDate : SHORT_DATE.format(parsed);
}

export function BlogCard({
  post,
  featured = false,
}: {
  post: BlogSummary;
  featured?: boolean;
}) {
  // A Russian or Spanish guide in an English list says so before the reader opens it.
  const foreign = post.lang && post.lang !== "en" ? LANGUAGE_META[post.lang] : undefined;
  return (
    <article
      lang={foreign?.tag}
      className={`site-card journal-card bento-canopy group min-w-0 border border-line bg-surface relative overflow-hidden ${featured ? "journal-featured" : ""}`}
    >
      {featured && <ShineBorder duration={10} />}
      <div className={`flex flex-col ${featured ? "" : "h-full"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <DuotoneIcon name={categoryIcons[post.category]} tone={featured ? "accent" : "neutral"} size="sm" />
            <Badge>{post.category}</Badge>
          </span>
          <span className="flex items-center gap-1 text-caption text-fg-muted">
            <Icon name="clock" size={16} />
            {post.readingTime}
            {foreign && <span className="font-semibold text-fg"> · {foreign.name}</span>}
          </span>
        </div>
        {featured ? (
          <h2 className="journal-title mt-4 font-medium">
            <Link href={`/blog/${post.slug}`} className="journal-link">
              {post.title}
            </Link>
          </h2>
        ) : (
          <h3 className="journal-title mt-4 font-medium">
            <Link href={`/blog/${post.slug}`} className="journal-link">
              {post.title}
            </Link>
          </h3>
        )}
        <p className="journal-excerpt mt-3 text-body-sm text-fg-muted">{post.excerpt}</p>
        <div className="journal-foot">
          <time dateTime={post.publishedAt} className="text-caption text-fg-muted">
            {formatCardDate(post.publishedAt)}
          </time>
          <span
            aria-hidden="true"
            className="journal-read inline-flex min-h-11 items-center gap-1.5 text-caption font-semibold text-fg-win"
          >
            Read guide
            <Icon name="arrow-up-right" size={16} />
          </span>
        </div>
      </div>
      {featured && (
        <div className="journal-art">
          <Image
            src={`/illustrations/${chessArt[articleArt(post.slug, post.category)].file}.webp`}
            width={1000}
            height={1000}
            sizes="(max-width: 767px) 180px, 240px"
            alt=""
            className="h-auto w-full"
          />
        </div>
      )}
    </article>
  );
}
