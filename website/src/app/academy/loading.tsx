import { RouteSkeleton } from "@/components/RouteSkeleton";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

/** Academy route loading state matching hero + 8x8 puzzle board and move controls. */
export default function AcademyLoading() {
  return (
    <RouteSkeleton layout="guide">
      <Card className="grid gap-6 lg:grid-cols-2 lg:items-center">
        <Skeleton shape="media" className="mx-auto aspect-square w-full max-w-sm" />
        <div className="grid gap-4">
          <Skeleton shape="pill" className="h-6 w-36" />
          <Skeleton shape="line" className="h-7 w-4/5" />
          <Skeleton shape="control" className="h-11 w-full" />
          <div className="flex gap-2">
            <Skeleton shape="control" className="h-11 min-w-0 flex-1" />
            <Skeleton shape="control" className="h-11 min-w-0 flex-1" />
          </div>
        </div>
      </Card>
    </RouteSkeleton>
  );
}
