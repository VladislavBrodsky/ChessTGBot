"use client";

import { useState } from "react";
import { BlogCard, type BlogSummary } from "./BlogCard";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { Input } from "./ui/Input";
import { Select } from "./ui/Select";
import { Icon } from "@/icons";
import { BLOG_CATEGORIES } from "@/content/blog-taxonomy";

const ALL = "All stories";
const PAGE_SIZE = 9;

const LANG_OPTIONS = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
  { id: "ru", label: "Русский" },
  { id: "all", label: "All languages" },
] as const;

type LangFilter = (typeof LANG_OPTIONS)[number]["id"];

export function BlogFeed({
  posts,
  featuredSlug,
}: {
  posts: BlogSummary[];
  /** The editor's pick is shown above the feed, so it is not repeated until a filter is applied. */
  featuredSlug?: string;
}) {
  const [category, setCategory] = useState(ALL);
  const [lang, setLang] = useState<LangFilter>("en");
  const [query, setQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const langScoped = posts.filter((post) => {
    const postLang = post.lang ?? "en";
    return lang === "all" || postLang === lang;
  });

  const categories = [
    ALL,
    ...BLOG_CATEGORIES.filter((item) => langScoped.some((post) => post.category === item)),
  ];
  const needle = query.trim().toLowerCase();
  const filtering = category !== ALL || needle !== "" || lang !== "en";
  const filtered = langScoped.filter(
    (p) =>
      (filtering || p.slug !== featuredSlug) &&
      (category === ALL || p.category === category) &&
      (p.title + " " + p.excerpt).toLowerCase().includes(needle),
  );
  const shown = filtered.slice(0, visibleLimit);
  const remaining = Math.max(0, filtered.length - shown.length);

  const reset = () => {
    setQuery("");
    setCategory(ALL);
    setLang("en");
    setVisibleLimit(PAGE_SIZE);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter articles by language">
        {LANG_OPTIONS.map((opt) => (
          <Button
            key={opt.id}
            variant={lang === opt.id ? "primary" : "secondary"}
            size="sm"
            aria-pressed={lang === opt.id}
            className="min-h-11"
            onClick={() => {
              setLang(opt.id);
              setCategory(ALL);
              setVisibleLimit(PAGE_SIZE);
            }}
          >
            {opt.label}
          </Button>
        ))}
      </div>

      <div className="blog-toolbar">
        <label className="blog-category-select text-caption font-semibold">
          Topic
          <Select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            className="mt-2"
          >
            {categories.map((item) => <option key={item}>{item}</option>)}
          </Select>
        </label>
        <fieldset className="blog-category-buttons">
          <legend className="mb-2 text-caption font-semibold">Topic</legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <Button
                key={item}
                variant={category === item ? "primary" : "secondary"}
                aria-pressed={category === item}
                className="min-h-11 py-2.5"
                onClick={() => {
                  setCategory(item);
                  setVisibleLimit(PAGE_SIZE);
                }}
                size="sm"
              >
                {item}
              </Button>
            ))}
          </div>
        </fieldset>
        <label className="blog-search text-caption font-semibold">
          Search the journal
          <span className="relative mt-2 block">
            <Icon name="magnifying-glass" size={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-fg-muted" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleLimit(PAGE_SIZE);
              }}
              type="search"
              placeholder="Openings, tactics, Telegram…"
              className="ps-11"
            />
          </span>
        </label>
      </div>
      <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4">
        <p className="text-caption text-fg-muted" role="status">
          {filtered.length} {filtering ? "" : "more "}
          {filtered.length === 1 ? "story" : "stories"}
          {filtering ? " found" : " to explore"}
        </p>
        {filtering && (
          <Button variant="ghost" size="sm" className="-me-3.5 min-h-11" onClick={reset}>
            Clear filters
          </Button>
        )}
      </div>
      {shown.length ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((post) => (
              <BlogCard key={post.slug} post={post} />
            ))}
          </div>
          {remaining > 0 && (
            <div className="mt-6 flex justify-center">
              <Button
                variant="secondary"
                className="min-h-11"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
              >
                Show {Math.min(PAGE_SIZE, remaining)} more stories ({remaining} left)
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card className="bento-canopy text-center">
          <Icon name="book-open-text" size={32} className="mx-auto" />
          <h3 className="mt-4 text-title">No stories in this position</h3>
          <p className="mt-2 text-body text-fg-muted">
            Try another topic or clear the filters.
          </p>
          <Button variant="secondary" className="mt-5" onClick={reset}>
            Show all stories
          </Button>
        </Card>
      )}
    </div>
  );
}
