import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

/** Artwork-first route-level loading state matching the mobile-first Concrete Poster hero + Bento rhythm. */
export default function Loading() {
  return (
    <div className="shell-wide py-8 sm:py-12" role="status" aria-label="Loading page">
      <div className="grid gap-6 md:grid-cols-2 md:items-center">
        <div className="order-last grid gap-4 md:order-first">
          <Skeleton shape="pill" className="h-7 w-44" />
          <Skeleton shape="media" className="h-14 w-full max-w-md" />
          <Skeleton shape="line" className="h-5 w-full max-w-lg" />
          <Skeleton shape="line" className="h-5 w-4/5 max-w-md" />
          <div className="flex flex-wrap gap-3 pt-2">
            <Skeleton shape="control" className="h-14 w-48" />
            <Skeleton shape="control" className="h-12 w-40" />
          </div>
        </div>
        <div className="order-first flex justify-center md:order-last">
          <Skeleton shape="circle" className="size-56 sm:size-72" />
        </div>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Card key={i} className="bento-canopy grid gap-3">
            <Skeleton shape="pill" className="h-6 w-28" />
            <Skeleton shape="line" className="h-7 w-4/5" />
            <Skeleton shape="line" className="h-4 w-full" />
            <Skeleton shape="line" className="h-4 w-3/4" />
          </Card>
        ))}
      </div>
    </div>
  );
}
