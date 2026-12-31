import { QrDock } from "@/components/QrDock";
import { articleLanguage, firstArticleFen, getPublishedPosts } from "@/content/blog";
import { BlogCard } from "@/components/BlogCard";
import { BlogFeed } from "@/components/BlogFeed";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { MobileCta } from "@/components/MobileCta";
import { pageMetadata, jsonLd, breadcrumbData } from "@/lib/seo";
import { Icon } from "@/icons";
import { PageHero } from "@/components/PageHero";
import { PlayButton } from "@/components/PlayButton";
import { HeroBoardArt } from "@/components/HeroBoardArt";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Badge";
import { PageFinalCta } from "@/components/PageFinalCta";

export const metadata = pageMetadata(
  "Chess Strategy, Tactics & Opening Guides",
  "Master speed chess with grandmaster tactics, opening traps, blitz time management routines, and Web3 chess game analysis in the Web3Chess Chronicles.",
  "/blog",
  [
    "chess strategy guides",
    "chess opening traps",
    "speed chess tactics",
    "blitz chess tips",
    "smothered mate chess puzzle",
    "arabian mate tactics",
    "zwischenzug in chess",
    "blackburne shilling gambit trap",
    "web3 chess blog",
  ],
);
export const revalidate = 60;

export default function BlogHubPage() {
  const BLOG_POSTS = getPublishedPosts();
  // The featured slot heads an English page, so it is always an English article.
  const englishPosts = BLOG_POSTS.filter((p) => articleLanguage(p) === "en");
  const featured = englishPosts.find((p) => p.featured) || englishPosts[0];
  const summaries = BLOG_POSTS.map((post) => {
    const {
      slug,
      title,
      subtitle,
      excerpt,
      category,
      author,
      readingTime,
      publishedAt,
      lang,
    } = post;
    return {
      lang,
      slug,
      title,
      subtitle,
      excerpt,
      category,
      author,
      readingTime,
      publishedAt,
      previewFen: firstArticleFen(post),
    };
  });
  return (
    <div>
      <Nav />
      <main
        id="main"
        className="shell-wide page-flow"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(breadcrumbData([
              { name: "Home", path: "" },
              { name: "Chess Journal", path: "/blog" },
            ])),
          }}
        />
        <PageHero
          variant="editorial"
          eyebrow="The Web3Chess journal"
          icon="book-open-text"
          title="Moves worth reading"
          lead="Opening ideas, tactical patterns, and a closer look at the game we’re building"
          visual={<HeroBoardArt variant="journal" guideCount={BLOG_POSTS.length} />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" trackingLocation="blog_hero" />
            <ButtonLink href="#stories" variant="ghost">
              Find your next idea
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
          <ul className="hero-proof" aria-label="Journal highlights">
            <li className="hero-proof-chip" data-accent="true">
              <Icon name="book-open-text" size={14} className="hero-proof-icon" />
              <span>{BLOG_POSTS.length} Guides</span>
            </li>
            <li className="hero-proof-chip">
              <Icon name="strategy" size={14} className="hero-proof-icon" />
              <span>FEN Diagrams</span>
            </li>
            <li className="hero-proof-chip">
              <Icon name="target" size={14} className="hero-proof-icon" />
              <span>Free Tactics</span>
            </li>
          </ul>
        </PageHero>
        <section aria-label="Featured story">
          <div className="section-index">
            <span>Editor’s pick</span>
            <span>Curated strategy</span>
          </div>
          <BlogCard post={featured} featured />
        </section>
        <section id="stories" aria-labelledby="stories-heading">
          <div className="section-head mb-6 space-y-2">
            <Eyebrow icon="book-open-text">Browse library</Eyebrow>
            <h2 id="stories-heading" className="editorial-title">
              Find your next idea
            </h2>
          </div>
          <BlogFeed posts={summaries} featuredSlug={featured.slug} />
        </section>
        <PageFinalCta location="blog_final" title="Turn the theory into a win" body="Practise what you just read against Free Coach, then take it into a match when you are ready" secondaryHref="/academy" secondaryLabel="Open the Academy" />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
