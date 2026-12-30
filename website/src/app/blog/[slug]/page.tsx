import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  articleLanguage,
  getPublishedPosts,
  getBlogPostBySlug,
  getRelatedBlogPosts,
  languageAlternates,
} from "@/content/blog";
import { ARTICLE_LABELS, LANGUAGE_META, formatArticleDate } from "@/content/blog-i18n";
import { Badge } from "@/components/ui/Badge";
import { BlogCard } from "@/components/BlogCard";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { ArticleProgress } from "@/components/blog/ArticleProgress";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { MobileCta } from "@/components/MobileCta";
import { QrDock } from "@/components/QrDock";
import { SnapRail } from "@/components/ui/SnapRail";
import { SITE } from "@/lib/config";
import { Icon } from "@/icons";
import { fitTitle, jsonLd } from "@/lib/seo";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ArticleToc } from "@/components/ArticleToc";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { PlayButton } from "@/components/PlayButton";
import { DuotoneIcon } from "@/components/ui/DuotoneIcon";
import { headingId } from "@/lib/format";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Articles scheduled for later are rendered on demand once they go live.
export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  return getPublishedPosts().map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return {
      title: "Article Not Found",
    };
  }

  const url = `${SITE.url}/blog/${post.slug}`;
  const lang = articleLanguage(post);
  const languages = languageAlternates(post, SITE.url);
  // Single slug words ("can", "you", "if") are not keywords; listing them only
  // reads as stuffing to engines that still look at meta keywords. The generic
  // English terms only fit English articles.
  const keywords = lang === "en"
    ? [post.title, post.category, "chess tactics", "speed chess", "chess strategy", "play chess online"]
    : [post.title, ARTICLE_LABELS[lang].categories[post.category]];

  return {
    title: fitTitle(post.title),
    description: post.metaDescription ?? post.excerpt,
    keywords,
    authors: [{ name: post.author.name }],
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url,
      siteName: "Web3Chess Chronicles",
      type: "article",
      locale: LANGUAGE_META[lang].openGraph,
      publishedTime: new Date(post.publishedAt).toISOString(),
      modifiedTime: new Date(post.updatedAt ?? post.publishedAt).toISOString(),
      authors: [post.author.name],
      section: post.category,
      tags: keywords.slice(0, 5),
      images: [
        {
          url: `${url}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [`${url}/opengraph-image`],
    },
    alternates: {
      canonical: url,
      ...(languages ? { languages } : {}),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
      },
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = getRelatedBlogPosts(post.slug);
  const articleUrl = `${SITE.url}/blog/${post.slug}`;
  const lang = articleLanguage(post);
  const labels = ARTICLE_LABELS[lang];
  const isAcademyArticle =
    post.category === "Tactics" ||
    post.category === "Openings" ||
    post.category === "Academy";

  // Stable, unique ids for every section heading: deep links, "On this page" rail, scroll-spy.
  const takenIds = new Set<string>();
  const headingIds = new Map<number, string>();
  post.content.forEach((block, index) => {
    if (block.type !== "heading" || !block.text) return;
    const id = headingId(block.text, takenIds);
    takenIds.add(id);
    headingIds.set(index, id);
  });
  const sourcesId = post.sources?.length ? headingId(labels.sources, takenIds) : null;
  if (sourcesId) takenIds.add(sourcesId);
  const toc = [
    ...post.content.flatMap((block, index) => {
      const id = headingIds.get(index);
      return id && block.text ? [{ id, text: block.text }] : [];
    }),
    ...(sourcesId ? [{ id: sourcesId, text: labels.sources }] : []),
  ];

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${articleUrl}#article`,
        headline: post.title,
        description: post.excerpt,
        articleSection: post.category,
        keywords: [post.title, post.category, ...post.takeaways].join(", "),
        inLanguage: LANGUAGE_META[lang].tag,
        author: {
          "@type": post.author.kind ?? "Person",
          name: post.author.name,
          ...(post.author.kind === "Organization" ? { url: SITE.url } : { jobTitle: post.author.role }),
        },
        publisher: {
          "@type": "Organization",
          name: "Web3Chess",
          url: SITE.url,
          logo: {
            "@type": "ImageObject",
            url: `${SITE.url}/brand/w3chess-avatar.png`,
          },
        },
        citation: post.sources?.map((source) => source.url),
        datePublished: new Date(post.publishedAt).toISOString(),
        dateModified: new Date(
          post.updatedAt ?? post.publishedAt,
        ).toISOString(),
        image: `${articleUrl}/opengraph-image`,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": articleUrl,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${articleUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: labels.home,
            item: SITE.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: labels.blog,
            item: `${SITE.url}/blog`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: articleUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen text-fg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />
      <Nav />
      <ArticleProgress />

      <main
        id="main"
        lang={lang === "en" ? undefined : LANGUAGE_META[lang].tag}
        className="reading-page shell-wide page-flow"
      >
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-caption text-fg-muted [&>a]:inline-flex [&>a]:min-h-11 [&>a]:min-w-11 [&>a]:items-center"
        >
          <Link href="/" className="transition-colors hover:text-fg">
            {labels.home}
          </Link>
          <Icon name="caret-right" size={12} />
          <Link href="/blog" className="transition-colors hover:text-fg">
            {labels.blog}
          </Link>
          <Icon name="caret-right" size={12} />
          <span className="text-fg font-semibold">{labels.categories[post.category]}</span>
        </nav>

        {/* Article Header Container */}
        <header className={post.coverImage
          ? "grid gap-4 sm:gap-6 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_320px]"
          : "space-y-4 sm:space-y-6 max-w-4xl"}>
          {post.coverImage && (
            <Image
              src={post.coverImage}
              width={1000}
              height={1000}
              sizes="(max-width: 639px) 240px, 320px"
              alt=""
              loading="eager"
              className="order-last mx-auto h-auto w-full max-w-[240px] lg:order-none sm:max-w-xs lg:col-start-2 lg:row-start-1 lg:row-span-4 lg:self-center"
            />
          )}

          {/* Reading time and dates */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1 text-caption text-fg-muted">
              <Icon name="clock" size={14} />
              {post.readingTime}
            </span>
            <span className="text-caption text-fg-muted">
              <time dateTime={post.publishedAt}>{formatArticleDate(post.publishedAt, lang)}</time>
              {post.updatedAt && post.updatedAt !== post.publishedAt && (
                <> · {labels.updated} <time dateTime={post.updatedAt}>{formatArticleDate(post.updatedAt, lang)}</time></>
              )}
            </span>
          </div>

          {/* Headline */}
          <h1 className="poster article-title text-fg">
            {post.title}
          </h1>

          {/* Subtitle / Lead */}
          <p className="text-lead text-fg-muted">{post.subtitle}</p>

          {/* Author Badge & Mobile Share */}
          <div className="flex flex-wrap items-center justify-between gap-3.5 pt-6 border-t border-line">
            <div className="flex items-center gap-3.5">
              <div className="grid size-11 place-items-center rounded-full bg-inverse text-body font-semibold text-fg-inverse">
                {post.author.name.charAt(0)}
              </div>
              <div>
                <p className="text-body-sm font-semibold text-fg leading-tight">
                  {post.author.name}
                </p>
                <p className="mt-0.5 text-caption text-fg-muted">
                  {post.author.role}
                </p>
              </div>
            </div>
            <div className="lg:hidden">
              <CopyLinkButton href={articleUrl} label="Copy link" />
            </div>
          </div>
        </header>

        <div className="article-layout">
        <div className="article-column space-y-8 md:space-y-12">
        {toc.length > 1 && (
          <details className="group rounded-media border border-line bg-surface px-4 py-1.5 lg:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-body-sm font-semibold text-fg marker:hidden">
              <span>{labels.onThisPage}</span>
              <Icon
                name="caret-right"
                size={16}
                className="text-fg-muted transition-transform duration-150 group-open:rotate-90"
              />
            </summary>
            <ol className="mt-3 grid gap-1.5 border-t border-line pt-3 text-caption text-fg-muted">
              {toc.map((entry, idx) => (
                <li key={entry.id}>
                  <a
                    href={`#${entry.id}`}
                    className="flex min-h-11 items-center gap-2 rounded-control px-2 hover:bg-inset hover:text-fg"
                  >
                    <span className="font-mono text-fg-win">{String(idx + 1).padStart(2, "0")}</span>
                    <span>{entry.text}</span>
                  </a>
                </li>
              ))}
            </ol>
          </details>
        )}

        {/* Key Takeaways Box */}
        {post.takeaways && post.takeaways.length > 0 && (
          <section className="site-card border border-line bg-surface">
            <div className="flex items-center gap-2.5 mb-5">
              <Badge tone="accent" icon="lightning">{labels.takeaways}</Badge>
            </div>
            <ul className="grid gap-3.5 sm:grid-cols-2">
              {post.takeaways.map((takeaway, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-body-sm text-fg"
                >
                  <Icon
                    name="check-circle"
                    size={16}
                    className="shrink-0 text-fg-win mt-0.5"
                  />
                  <span>{takeaway}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <ArticleBody
          post={post}
          headingIds={headingIds}
          articleUrl={articleUrl}
          shareLabels={lang === "en" ? undefined : labels.share}
        />

        {post.sources?.length && sourcesId ? (
          <Card id={sourcesId} className="max-w-3xl border border-line">
            <h2 className="text-heading-sm font-semibold">{labels.sources}</h2>
            <ul className="mt-3 divide-y divide-line text-body">
              {post.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} className="link-inline flex min-h-11 items-center py-2 [overflow-wrap:anywhere]" rel="noopener noreferrer">
                    {source.title}
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
        <Card variant="elevated" className="relative max-w-3xl overflow-hidden border-mint-border">
          <div className="relative z-10">
            <div className="mb-3 flex items-center gap-3">
              <DuotoneIcon name={isAcademyArticle ? "graduation-cap" : "lightning"} tone="accent" size="md" />
              <h2 className="text-heading-sm font-semibold">
                {isAcademyArticle ? labels.academyPracticeTitle : labels.practiceTitle}
              </h2>
            </div>
            <p className="text-body text-fg-muted">
              {isAcademyArticle ? labels.academyPracticeBody : labels.practiceBody}
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <PlayButton
                size="md"
                label={isAcademyArticle ? labels.academyPrimaryCta : labels.playPrimaryCta}
                trackingLocation={isAcademyArticle ? "academy_article_bottom_cta" : "play_article_bottom_cta"}
                className="w-full sm:w-auto"
              />
              <ButtonLink
                href={post.cta?.href ?? (isAcademyArticle ? "/academy#challenge" : "/play")}
                variant="secondary"
                className="w-full sm:w-auto"
              >
                {post.cta?.label ?? (isAcademyArticle ? labels.academySecondaryCta : labels.playSecondaryCta)}
                <Icon name="arrow-up-right" size={18} />
              </ButtonLink>
            </div>
          </div>
        </Card>
        </div>
        {toc.length > 1 && (
          <aside className="article-rail space-y-5" aria-label="Article navigation">
            <ArticleToc items={toc} label={labels.onThisPage} />
            <div className="border-t border-line pt-4">
              <CopyLinkButton href={articleUrl} label={labels.share.copy} />
            </div>
            <div className="space-y-3 rounded-media border border-line bg-surface p-4">
              <div className="flex items-center gap-3">
                <Image
                  src={isAcademyArticle ? "/illustrations/arena-hub-3d.webp" : "/illustrations/mystery-box-3d.webp"}
                  alt=""
                  width={36}
                  height={36}
                  sizes="36px"
                  className="size-9 shrink-0 rounded-control object-contain"
                />
                <div className="min-w-0">
                  <span className="block font-mono text-overline font-semibold uppercase text-fg-win">
                    {isAcademyArticle ? labels.railAcademyOverline : labels.railPlayOverline}
                  </span>
                  <p className="text-body-sm font-semibold text-fg leading-snug">
                    {isAcademyArticle ? labels.railAcademyTitle : labels.railPlayTitle}
                  </p>
                </div>
              </div>
              <p className="text-caption text-fg-muted">
                {isAcademyArticle ? labels.railAcademyBody : labels.railPlayBody}
              </p>
              <PlayButton
                size="sm"
                variant="ghost"
                label={isAcademyArticle ? labels.academyPrimaryCta : labels.playPrimaryCta}
                trackingLocation={isAcademyArticle ? "academy_article_sticky_rail" : "play_article_sticky_rail"}
                className="w-full"
              />
            </div>
          </aside>
        )}
        </div>

        {/* Related Articles Section */}
        {relatedPosts.length > 0 && (
          <section
            aria-labelledby="related-heading"
            className="related-stories space-y-6 pt-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2
                id="related-heading"
                className="eyebrow"
              >
                {labels.related}
              </h2>
              <Link
                href="/blog"
                className="link-inline inline-flex min-h-11 items-center gap-1.5 text-caption font-semibold"
              >
                {labels.viewAll}
                <Icon name="arrow-right" size={14} />
              </Link>
            </div>

            <SnapRail className="home-story-grid sm:grid gap-4" label={labels.related} breakpoint="sm">
              {relatedPosts.map((related) => (
                <BlogCard key={related.slug} post={related} />
              ))}
            </SnapRail>
          </section>
        )}
      </main>

      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
