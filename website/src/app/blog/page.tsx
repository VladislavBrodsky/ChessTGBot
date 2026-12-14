import { QrDock } from "@/components/QrDock";
import { articleLanguage, getPublishedPosts } from "@/content/blog";
import { BlogCard } from "@/components/BlogCard";
import { BlogFeed } from "@/components/BlogFeed";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { MobileCta } from "@/components/MobileCta";
import { pageMetadata, jsonLd, breadcrumbData } from "@/lib/seo";
import { Icon } from "@/icons";
import { PageHero } from "@/components/PageHero";
import { PlayButton } from "@/components/PlayButton";
import { ChessSculpture } from "@/components/ChessSculpture";
import { ButtonLink } from "@/components/ui/Button";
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
  const summaries = BLOG_POSTS.map(
    ({
      slug,
      title,
      subtitle,
      excerpt,
      category,
      author,
      readingTime,
      publishedAt,
      lang,
    }) => ({
      lang,
      slug,
      title,
      subtitle,
      excerpt,
      category,
      author,
      readingTime,
      publishedAt,
    }),
  );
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
          eyebrow="The Web3Chess journal"
          icon="book-open-text"
          title={
            <>
              Moves worth
              <br />
              reading
            </>
          }
          lead="Opening ideas, tactical patterns, and a closer look at the game we’re building. Take something useful into your next match."
          visual={<ChessSculpture variant="journal" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <PlayButton size="lg" pulsating trackingLocation="blog_hero" />
            <ButtonLink href="#stories" variant="ghost">
              Find your next idea
              <Icon name="arrow-right" size={16} />
            </ButtonLink>
          </div>
        </PageHero>
        <section aria-label="Featured story">
          <div className="section-index">
            <span>Editor’s pick</span>
            <span>Curated strategy</span>
          </div>
          <BlogCard post={featured} featured />
        </section>
        <section id="stories" aria-labelledby="stories-heading">
          <div className="section-index">
            <span>01 / All stories</span>
            <span>Latest tactics &amp; strategy</span>
          </div>
          <h2 id="stories-heading" className="editorial-title mb-6">
            Find your next idea
          </h2>
          <BlogFeed posts={summaries} featuredSlug={featured.slug} />
        </section>
        <PageFinalCta location="blog_final" title="Turn the theory into a win" body="Practise what you just read against Free Coach, then take it into a match when you are ready." secondaryHref="/academy" secondaryLabel="Open the Academy" />
      </main>
      <Footer />
      <QrDock />
      <MobileCta />
    </div>
  );
}
