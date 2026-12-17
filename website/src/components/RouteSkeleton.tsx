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

function HeroPlaceholder({ home }: { home: boolean }) {
  return (
    <div className={home ? "hero-section" : "page-hero"}>
      <div className={home ? "home-hero-context" : "page-hero-context"}>
        <Skeleton shape="pill" className="h-7 w-44 max-w-full max-sm:mx-auto" />
        {home && <Skeleton shape="line" className="mx-auto mt-2 h-5 w-60 max-w-full sm:hidden" />}
      </div>
      <div className="hero-visual">
        <div className="chess-stage">
          <div className="sculpture-scene">
            <Skeleton shape="circle" className="chess-sculpture aspect-square w-full" />
          </div>
        </div>
        <div className="stage-caption">
          <Skeleton shape="line" className="mx-auto h-5 w-3/5" />
          {home && (
            <>
              <Skeleton shape="line" className="mx-auto mt-2 h-7 w-2/3 sm:hidden" />
              <Skeleton shape="line" className="mx-auto mt-2 h-5 w-4/5" />
            </>
          )}
        </div>
      </div>
      <div className={home ? "hero-copy" : "page-hero-copy flex-col gap-5"}>
        <div className="hero-intro">
          <div className={home ? "hero-title w-full" : "page-title w-full"}>
            <Skeleton shape="line" className="h-[0.8em] w-3/5 max-sm:mx-auto" />
            <Skeleton shape="line" className="mt-[0.16em] h-[0.8em] w-4/5 max-sm:mx-auto" />
          </div>
          <Lines />
        </div>
        <div className="hero-details">
          <div className="flex w-full flex-wrap gap-2.5">
            <Skeleton className="h-14 w-full sm:w-52" />
            <Skeleton className="h-11 w-full sm:w-40" />
          </div>
          {home && (
            <div className="grid w-full gap-2 max-sm:justify-items-center">
              <Skeleton shape="line" className="h-5 w-3/4" />
              <Skeleton shape="line" className="h-5 w-2/5 sm:hidden" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type Layout = "home" | "guide" | "article" | "legal" | "studio";

export function RouteSkeleton({ layout, children }: { layout: Layout; children?: ReactNode }) {
  const legal = layout === "legal";
  const home = layout === "home";
  return (
    <main id="main" className="min-h-screen">
      <span className="sr-only" role="status">Loading page</span>
      <div className="route-placeholder" aria-busy="true">
        <div aria-hidden="true" className="site-header shell-wide flex min-h-20 items-center justify-between">
          <Skeleton className="h-11 w-24" />
          <Skeleton className="h-11 w-24 lg:w-48" />
        </div>
        <div aria-hidden="true" className={legal ? "shell-prose page-flow py-8 md:py-14" : home ? "shell-wide" : "shell-wide page-flow"}>
          {home || layout === "guide" ? (
            <HeroPlaceholder home={home} />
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
          {children ?? (layout === "studio" ? (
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
