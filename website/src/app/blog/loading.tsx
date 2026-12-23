import { RouteSkeleton } from "@/components/RouteSkeleton";
import { Skeleton } from "@/components/ui/Skeleton";
import { Card } from "@/components/ui/Card";

export default function JournalLoading() {
  return (
    <RouteSkeleton layout="guide" heroArt="chronicle">
      <Card className="grid items-center gap-6 md:grid-cols-[1fr_15rem]">
        <div className="grid gap-4">
          <Skeleton shape="pill" className="h-7 w-36" />
          <Skeleton shape="line" className="h-8 w-4/5" />
          <Skeleton shape="line" className="h-5 w-full" />
        </div>
        <Skeleton shape="media" className="mx-auto size-44 md:size-60" />
      </Card>
    </RouteSkeleton>
  );
}
