"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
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

const initialFilters = { category: ALL, lang: "en" as LangFilter, query: "", visibleLimit: PAGE_SIZE };

export function BlogFeed({
  posts,
  featuredSlug,
}: {
  posts: BlogSummary[];
  /** The editor's pick is shown above the feed, so it is not repeated until a filter is applied. */
  featuredSlug?: string;
}) {
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const nextIndex = useRef<number | null>(null);
  const [filters, setFilters] = useState(initialFilters);
  const { category, lang, query, visibleLimit } = filters;

  // Store per history entry so Back restores this visit without publishing searches in URLs.
  function update(change: Partial<typeof filters>) {
    const next = { ...filters, visibleLimit: PAGE_SIZE, ...change };
    setFilters(next);
    try {
      window.history.replaceState({ ...window.history.state, journalFeed: next }, "");
    } catch {
      // Embedded browsers may limit frequent history writes. Filtering still works.
    }
  }

  useEffect(() => {
    function restore() {
      const saved = window.history.state?.journalFeed;
      if (!saved || typeof saved.query !== "string" ||
          !LANG_OPTIONS.some(({ id }) => id === saved.lang) ||
          !Number.isSafeInteger(saved.visibleLimit) || saved.visibleLimit < PAGE_SIZE) {
        setFilters(initialFilters);
        return;
      }
      const validTopic = posts.some((post) => post.category === saved.category &&
        (saved.lang === "all" || (post.lang ?? "en") === saved.lang));
      setFilters({
        lang: saved.lang, query: saved.query, visibleLimit: saved.visibleLimit,
        category: validTopic ? saved.category : ALL,
      });
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [posts]);

  useLayoutEffect(() => {
    if (nextIndex.current === null) return;
    const card = results.current?.children[nextIndex.current];
    nextIndex.current = null;
    card?.querySelector<HTMLAnchorElement>("a")?.focus();
  }, [visibleLimit]);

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
  const totalAll = posts.length;
  const activeLangMeta = LANG_OPTIONS.find((opt) => opt.id === lang);
  const showLangContext = lang !== "all" && category === ALL && needle === "" && totalAll > filtered.length;

  const reset = () => {
    search.current?.focus();
    update(initialFilters);
  };

  return (
    <div>
      <div className="mb-4 hidden flex-wrap items-center gap-1.5 lg:flex" role="group" aria-label="Filter articles by language">
        {LANG_OPTIONS.map((opt) => (
          <Button
            key={opt.id}
            variant={lang === opt.id ? "primary" : "secondary"}
            size="sm"
            aria-pressed={lang === opt.id}
            className="min-h-11"
            onClick={() => {
              update({ lang: opt.id, category: ALL });
            }}
          >
            {opt.id === "all" && <Icon name="globe" size={14} className="shrink-0" />}
            {opt.label}
          </Button>
        ))}
      </div>

      <div className="blog-toolbar">
        <div className="blog-category-select grid-cols-2 gap-3">
          <label className="min-w-0 text-caption font-semibold">
            Language
            <Select
              className="mt-2"
              value={lang}
              onChange={(event) => {
                update({ lang: event.target.value as LangFilter, category: ALL });
              }}
            >
              {LANG_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
            </Select>
          </label>
          <label className="min-w-0 text-caption font-semibold">
            Topic
            <Select
              value={category}
              onChange={(event) => {
                update({ category: event.target.value });
              }}
              className="mt-2"
            >
              {categories.map((item) => <option key={item}>{item}</option>)}
            </Select>
          </label>
        </div>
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
                  update({ category: item });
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
              ref={search}
              value={query}
              onChange={(e) => {
                update({ query: e.target.value });
              }}
              type="search"
              placeholder="Openings, tactics, Telegram…"
              className="ps-11"
            />
          </span>
        </label>
      </div>
      <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-caption text-fg-muted" role="status">
          {remaining
            ? `Showing ${shown.length} of ${filtered.length}${showLangContext && activeLangMeta ? ` ${activeLangMeta.label}` : ""} stories`
            : `${filtered.length} ${filtered.length === 1 ? "story" : "stories"}${filtering ? " found" : ""}`}
          {showLangContext ? ` · ${totalAll} total across EN, ES, RU` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {showLangContext && (
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11"
              onClick={() => update({ lang: "all", category: ALL })}
            >
              View all {totalAll}
            </Button>
          )}
          {filtering && shown.length > 0 && (
            <Button variant="ghost" size="sm" className="-me-3.5 min-h-11" onClick={reset}>
              Clear filters
            </Button>
          )}
        </div>
      </div>
      {shown.length ? (
        <>
          <div ref={results} id="journal-results" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((post, idx) => (
              <div
                key={`${lang}-${category}-${post.slug}`}
                className="blog-card-rise grid"
                style={{ ["--rise-delay" as string]: `${Math.min(idx, 5) * 30}ms` }}
              >
                <BlogCard post={post} />
              </div>
            ))}
          </div>
          {remaining > 0 && (
            <div className="mt-6 flex justify-center">
              <Button
                variant="secondary"
                className="min-h-11"
                aria-controls="journal-results"
                onClick={() => {
                  nextIndex.current = shown.length;
                  update({ visibleLimit: visibleLimit + PAGE_SIZE });
                }}
              >
                Show {Math.min(PAGE_SIZE, remaining)} more {remaining === 1 ? "story" : "stories"}
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card className="text-center">
          <Icon name="book-open-text" size={32} className="mx-auto" />
          <h3 className="mt-4 text-title">No matching stories</h3>
          <p className="mt-2 text-body text-fg-muted">
            {query.trim() ? <>No results for “<bdi className="break-all">{query.trim()}</bdi>”. </> : null}
            Try another topic or clear the filters.
          </p>
          <Button variant="secondary" className="mt-5" onClick={reset}>
            Reset to English stories
          </Button>
        </Card>
      )}
    </div>
  );
}
