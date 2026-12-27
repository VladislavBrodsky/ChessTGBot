import type { ReactNode } from "react";
import { Card } from "./ui/Card";
import { Skeleton } from "./ui/Skeleton";

function Lines() {
  return (
    <div className="grid w-full max-w-lg gap-2 max-sm:justify-items-center">
      <Skeleton shape="line" className="h-4 w-full" />
      <Skeleton shape="line" className="h-4 w-4/5" />
      <Skeleton shape="line" className="h-4 w-1/2" />
    </div>
  );
}

type HeroArtVariant = "sculpture" | "board" | "chronicle";

function HeroPlaceholder({
  home,
  heroArt = "sculpture",
}: {
  home: boolean;
  heroArt?: HeroArtVariant;
}) {
  return (
    <div className={home ? "home-landing-hero" : "page-hero content-first-hero"}>
      <div className={home ? "home-landing-copy" : "page-hero-copy"}>
        <Skeleton shape="pill" className="h-7 w-44 max-w-full" />
        <div className={home ? "hero-title w-full" : "page-title w-full"}>
          <Skeleton shape="line" className={home ? "h-[0.8em] w-3/5" : "h-[0.92em] w-3/5"} />
          <Skeleton shape="line" className={home ? "mt-[0.16em] h-[0.8em] w-4/5" : "mt-[0.18em] h-[0.92em] w-4/5"} />
        </div>
        <Lines />
        <div className="flex w-full flex-wrap gap-2.5">
          <Skeleton className="h-14 w-full sm:w-52" />
          <Skeleton className="h-11 w-full sm:w-40" />
        </div>
        <Skeleton shape="line" className="h-5 w-3/4" />
      </div>
      <div className={home ? "home-landing-art" : "hero-visual"}>
        {heroArt === "board" ? (
          <div className="mx-auto w-full max-w-[360px] rounded-card border border-line bg-surface p-4 grid gap-3">
            <div className="flex items-center justify-between gap-2">
              <Skeleton shape="line" className="h-4 w-28" />
              <Skeleton shape="pill" className="h-6 w-20" />
            </div>
            <Skeleton shape="media" className="aspect-square w-full" />
            <Skeleton shape="line" className="h-4 w-4/5" />
          </div>
        ) : heroArt === "chronicle" ? (
          <div className="mx-auto w-full max-w-[380px] rounded-card border border-line bg-surface p-5 grid gap-4">
            <div className="flex items-center justify-between gap-2">
              <Skeleton shape="pill" className="h-6 w-28" />
              <Skeleton shape="line" className="h-4 w-16" />
            </div>
            <Skeleton shape="media" className="h-44 w-full" />
            <div className="grid gap-2">
              <Skeleton shape="line" className="h-4 w-full" />
              <Skeleton shape="line" className="h-4 w-2/3" />
            </div>
          </div>
        ) : (
          <div className="chess-stage">
            <div className="sculpture-scene">
              <Skeleton shape="circle" className="chess-sculpture aspect-square w-full" />
            </div>
          </div>
        )}
        <Skeleton shape="line" className="mx-auto h-5 w-3/5" />
      </div>
    </div>
  );
}

type Layout = "play" | "home" | "guide" | "article" | "legal" | "studio";

export function RouteSkeleton({
  layout,
  heroArt = "sculpture",
  children,
}: {
  layout: Layout;
  heroArt?: HeroArtVariant;
  children?: ReactNode;
}) {
  const legal = layout === "legal";
  const home = layout === "home";
  return (
    <main id="main" className="min-h-screen">
      <span className="sr-only" role="status">Loading page</span>
      <div className="route-placeholder" aria-busy="true">
        <div aria-hidden="true" className="site-header">
          <div className="shell-wide flex min-h-20 items-center justify-between">
            <Skeleton className="h-11 w-24" />
            <Skeleton className="h-11 w-24 lg:w-48" />
          </div>
        </div>
        <div aria-hidden="true" className={legal ? "shell-prose page-flow py-8 md:py-14" : home ? "shell-wide" : "shell-wide page-flow"}>
          {home || layout === "guide" ? (
            <HeroPlaceholder home={home} heroArt={home ? "sculpture" : heroArt} />
          ) : layout === "play" ? (
            <div className="mx-auto max-w-5xl play-page">
              <div className="play-launch-intro mb-8 sm:mb-10">
                <Skeleton shape="line" className="h-12 w-3/4" />
                <Lines />
                <Skeleton shape="line" className="h-5 w-2/3" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {[0, 1].map((index) => <Card key={index} className="grid gap-5"><Skeleton className="size-12" /><Lines /><Lines /><Skeleton className="h-14" /></Card>)}
              </div>
            </div>
          ) : layout === "article" ? (
            <div className="grid max-w-4xl gap-4 sm:gap-6">
              <Skeleton shape="line" className="my-3 h-5 w-48 max-w-full" />
              <Skeleton shape="line" className="h-5 w-64 max-w-full" />
              <div className="grid gap-2">
                <Skeleton shape="line" className="h-8 w-full" />
                <Skeleton shape="line" className="h-8 w-3/4" />
              </div>
              <Lines />
              <div className="flex items-center gap-3 border-t border-line pt-5">
                <Skeleton className="size-11 rounded-full" />
                <Skeleton shape="line" className="h-5 w-40" />
              </div>
              <Skeleton className="h-14 lg:hidden" />
            </div>
          ) : (
            <div className="grid max-w-3xl gap-5">
              <Skeleton shape="line" className="h-5 w-40" />
              <Skeleton shape="line" className="h-14 w-4/5" />
              <Lines />
            </div>
          )}
          {children ?? (layout === "play" ? null : layout === "studio" ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton shape="card" className="aspect-square w-full" />
              <Card className="grid content-start gap-4"><Lines /><Skeleton className="h-12" /></Card>
            </div>
          ) : (
            <Card className={legal || layout === "article" ? "grid max-w-3xl gap-6" : "grid gap-6 md:grid-cols-2"}>
              <Lines />
              <Lines />
            </Card>
          ))}
        </div>
      </div>
    </main>
  );
}
