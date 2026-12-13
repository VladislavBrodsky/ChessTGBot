import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

/** Wagers route loading state matching hero + 2-column Stake Calculator & Pot Allocation split. */
export default function WagersLoading() {
  return (
    <div className="shell-wide py-8 sm:py-12" role="status" aria-label="Loading wagers calculator">
      <div className="grid gap-6 md:grid-cols-2 md:items-center">
        <div className="order-last grid gap-4 md:order-first">
          <Skeleton shape="pill" className="h-7 w-40" />
          <Skeleton shape="media" className="h-14 w-full max-w-md" />
          <Skeleton shape="line" className="h-5 w-4/5" />
        </div>
        <div className="order-first flex justify-center md:order-last">
          <Skeleton shape="circle" className="size-52 sm:size-64" />
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <Card key={i} className="bento-canopy grid gap-4">
            <Skeleton shape="pill" className="h-6 w-32" />
            <Skeleton shape="line" className="h-8 w-3/4" />
            <Skeleton shape="media" className="h-28 w-full" />
            <Skeleton shape="control" className="h-12 w-full" />
          </Card>
        ))}
      </div>
    </div>
  );
}
