import { RouteSkeleton } from "@/components/RouteSkeleton";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

/** Wagers route loading state matching hero + 2-column Stake Calculator & Pot Allocation split. */
export default function WagersLoading() {
  return (
    <RouteSkeleton layout="guide">
      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <Card key={i} className="grid gap-4">
            <Skeleton shape="pill" className="h-6 w-32" />
            <Skeleton shape="line" className="h-8 w-3/4" />
            <Skeleton shape="media" className="h-28 w-full" />
            <Skeleton shape="control" className="h-12 w-full" />
          </Card>
        ))}
      </div>
    </RouteSkeleton>
  );
}
