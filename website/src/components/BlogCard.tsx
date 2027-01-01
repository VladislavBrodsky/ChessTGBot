import Image from "next/image";
import Link from "next/link";
import type { BlogPost } from "@/content/blog";
import { LANGUAGE_META } from "@/content/blog-i18n";
import { Icon, type IconName } from "@/icons";
import { StaticChessBoard } from "@/components/StaticChessBoard";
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
> & { previewFen?: string };

const categoryIcons: Record<BlogPost["category"], IconName> = {
  Tactics: "target",
  Openings: "strategy",
  Product: "device-mobile",
  Academy: "graduation-cap",
  "Chess News": "globe",
  "Chess Culture": "chats-circle",
  "Match Rules": "scales",
};

const categoryHues: Record<BlogPost["category"], "violet" | "sapphire" | "emerald"> = {
  Tactics: "violet",
  Openings: "violet",
  Academy: "violet",
  Product: "sapphire",
  "Chess News": "sapphire",
  "Chess Culture": "sapphire",
  "Match Rules": "emerald",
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
  const hue = categoryHues[post.category];
  return (
    <article
      lang={foreign?.tag}
      data-hue={hue}
      className={`site-card journal-card group min-w-0 border border-line bg-surface relative overflow-hidden ${featured ? "journal-featured" : ""}`}
    >
      <div className={`flex flex-col ${featured ? "" : "h-full"}`}>
        {/* Single clean metadata line: bare category icon + label on left, read time on right */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-caption">
          <span className="inline-flex min-w-0 items-center gap-1.5 font-medium hue-ink">
            <Icon name={categoryIcons[post.category]} size={14} className="shrink-0" />
            <span>{post.category}</span>
          </span>
          <span className="font-mono text-caption text-fg-muted">
            {post.readingTime}
            {foreign && <span className="font-semibold text-fg"> · {foreign.name}</span>}
          </span>
        </div>

        {featured ? (
          <h2 className="journal-title mt-3 font-medium">
            <Link href={`/blog/${post.slug}`} className="journal-link inline-flex min-h-11 items-center">
              {post.title}
            </Link>
          </h2>
        ) : (
          <h3 className="journal-title mt-3 font-medium">
            <Link href={`/blog/${post.slug}`} className="journal-link inline-flex min-h-11 items-center">
              {post.title}
            </Link>
          </h3>
        )}

        <p className="journal-excerpt mt-2 line-clamp-2 text-body-sm text-fg-muted">{post.excerpt}</p>

        {!featured && post.previewFen && (
          <div
            className="mt-3.5 flex items-center gap-3 border-t border-line pt-3"
            aria-hidden="true"
          >
            <div className="w-14 shrink-0">
              <StaticChessBoard fen={post.previewFen} compact />
            </div>
            <span className="min-w-0 text-caption text-fg-muted">
              Includes verified FEN board &amp; move breakdown
            </span>
          </div>
        )}

        <div className="journal-foot">
          <time dateTime={post.publishedAt} className="text-caption text-fg-muted">
            {formatCardDate(post.publishedAt)}
          </time>
          <span
            aria-hidden="true"
            className="journal-read inline-flex min-h-11 items-center gap-1.5 text-caption font-semibold text-fg-win"
          >
            Read guide
            <Icon name="arrow-up-right" size={15} />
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
