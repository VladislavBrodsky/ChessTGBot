import { ButtonLink } from "@/components/ui/Button";
import { Faq } from "@/components/Faq";
import { Card } from "@/components/ui/Card";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { QrDock } from "@/components/QrDock";
import { PageHero } from "@/components/PageHero";
import { ChessSculpture } from "@/components/ChessSculpture";
import { CanvasWorkspace } from "@/components/canvas/CanvasWorkspace";
import { CanvasStyleGuide } from "@/components/canvas/CanvasStyleGuide";
import { pageMetadata, jsonLd, breadcrumbData, faqData } from "@/lib/seo";

const CANVAS_FAQS = [
  {
    question: "What formats and aspect ratios are supported in Canvas Studio?",
    answer:
      "Canvas Studio supports four high-resolution social formats: 1:1 Square (1080×1080) for feed posts and carousel cards, 4:5 Portrait (1080×1350) for mobile feeds, 16:9 Wide (1920×1080) for X banners and YouTube thumbnails, and 9:16 Story (1080×1920) for Telegram stories, Reels, and vertical video covers.",
  },
  {
    question: "Can I customize the chess positions and headlines on the canvases?",
    answer:
      "Yes. The live studio allows you to edit the headline hook, tag, body copy, proof bullet points, CTA button, disclaimer note, and visual assets including 3D chess sculptures and real 8×8 FEN chessboard tactical positions with zero quality loss.",
  },
  {
    question: "How do I use the exported canvases with the Telegram CMO bot?",
    answer:
      "Every template includes a one-click 'Copy Bot Command' button that generates the exact CLI command (such as /post kind=telegram category=Tactics ...) needed for autonomous scheduling or publishing in the Telegram channel.",
  },
  {
    question: "Are exported PNGs and SVGs free to use for community and affiliate promotion?",
    answer:
      "Yes. All exported vector graphics, PNGs, and SVGs are free to download and use for promoting Web3Chess matches, organizing tournaments, streaming, sharing affiliate links, and community growth.",
  },
] as const;

export const metadata = {
  ...pageMetadata(
    "Chess Marketing Canvas Studio: Templates & Design",
    "Design, preview, and download high-conversion marketing graphics for Telegram, X, and Instagram. 12 viral templates, 4 aspect ratios, and instant PNG export.",
    "/canvas",
    [
      "chess marketing templates",
      "chess canvas studio",
      "telegram chess graphics",
      "chess social media templates",
      "web3chess canvas",
      "chess post generator",
    ],
  ),
  robots: { index: false, follow: false },
};

export default function CanvasPage() {
  return (
    <div>
      <Nav />
      <main id="main" className="shell-wide page-flow">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@graph": [
                breadcrumbData([
                  { name: "Home", path: "" },
                  { name: "Canvas Studio", path: "/canvas" },
                ]),
                faqData(CANVAS_FAQS),
              ],
            }),
          }}
        />

        <PageHero
          variant="editorial"
          eyebrow="Brand Canvas Studio"
          title="Canvas & templates library"
          lead="Customise, preview, and export branded Web3Chess graphics for Telegram, X, and Instagram across square, portrait, wide, and story formats."
          visual={<ChessSculpture variant="home" />}
        >
          <div className="page-hero-actions flex flex-wrap gap-3">
            <ButtonLink href="#studio" size="lg">Open the editor</ButtonLink>
            <ButtonLink href="#templates" variant="ghost">Browse templates</ButtonLink>
          </div>
        </PageHero>

        {/* 1 & 2. Interactive Studio + Templates Library */}
        <CanvasWorkspace />

        {/* 3. Brand Canvas Design Guidelines */}
        <CanvasStyleGuide />
        <section id="faq" aria-labelledby="canvas-faq-heading" className="space-y-6">
          <h2 id="canvas-faq-heading" className="editorial-title">Canvas questions</h2>
          <Card><Faq groupName="canvas-faq" items={CANVAS_FAQS} /></Card>
        </section>
      </main>
      <Footer />
      <QrDock />
    </div>
  );
}
