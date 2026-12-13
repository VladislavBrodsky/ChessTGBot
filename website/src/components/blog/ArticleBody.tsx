import type { ReactNode } from "react";
import Link from "next/link";
import type { BlogPost } from "@/content/blog";
import { ChessPositionCard } from "@/components/ChessPositionCard";
import { ShareButtons, type ShareLabels } from "@/components/ShareButtons";

function renderFormattedText(text: string): ReactNode {
  if (!text || !text.includes("[")) return text;
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const label = match[1];
    const href = match[2];
    const isInternal = href.startsWith("/");
    if (isInternal) {
      parts.push(
        <Link
          key={`${match.index}-${href}`}
          href={href}
          className="font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg transition-colors"
        >
          {label}
        </Link>,
      );
    } else {
      parts.push(
        <a
          key={`${match.index}-${href}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg transition-colors"
        >
          {label}
        </a>,
      );
    }
    lastIndex = linkRegex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length > 0 ? parts : text;
}

export function ArticleBody({
  post,
  headingIds,
  articleUrl,
  shareLabels,
}: {
  post: BlogPost;
  headingIds: Map<number, string>;
  articleUrl: string;
  shareLabels?: ShareLabels;
}) {
  return (
    <article className="article-body site-card space-y-6 border border-line bg-surface text-body text-fg">
      {post.content.map((block, index) => {
        switch (block.type) {
          case "heading":
            return (
              <h2
                key={index}
                id={headingIds.get(index)}
                className="scroll-mt-28 font-medium leading-tight text-fg pt-3 first:pt-0"
              >
                {block.text}
              </h2>
            );
          case "subheading":
            return (
              <h3 key={index} className="font-medium text-fg pt-2">
                {block.text}
              </h3>
            );
          case "paragraph":
            return (
              <p key={index} className="text-body text-fg-muted leading-relaxed">
                {renderFormattedText(block.text ?? "")}
              </p>
            );
          case "quote":
            return (
              <blockquote
                key={index}
                className="my-6 rounded-control border-s-4 border-line-strong bg-inset p-5 text-lead font-medium text-fg"
              >
                {renderFormattedText(block.text ?? "")}
              </blockquote>
            );
          case "callout":
            return (
              <div
                key={index}
                className="my-6 rounded-media bg-mint-tint border border-mint-border p-5 text-fg"
              >
                <p className="text-body font-medium text-fg">
                  {renderFormattedText(block.text ?? "")}
                </p>
              </div>
            );
          case "chess_position":
            return (
              <ChessPositionCard
                key={index}
                fen={
                  block.fen ||
                  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
                }
                caption={block.caption}
              />
            );
          case "list":
            return (
              <ul key={index} className="my-4 space-y-3 list-none">
                {block.items?.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3.5 text-body text-fg-muted"
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-mint-border bg-mint font-mono text-overline font-bold text-black mt-0.5">
                      {i + 1}
                    </span>
                    <span>{renderFormattedText(item)}</span>
                  </li>
                ))}
              </ul>
            );
          default:
            return null;
        }
      })}

      {/* Share Section */}
      <div className="pt-8 border-t border-line">
        <ShareButtons title={post.title} url={articleUrl} labels={shareLabels} />
      </div>
    </article>
  );
}
