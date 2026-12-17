import { RouteSkeleton } from "@/components/RouteSkeleton";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ArticleLoading() {
  return (
    <RouteSkeleton layout="article">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid gap-4">
          <Skeleton shape="card" className="h-40 w-full" />
          <Skeleton shape="line" className="h-8 w-2/3" />
          <Skeleton shape="line" className="h-5 w-full" />
          <Skeleton shape="line" className="h-5 w-4/5" />
        </div>
        <Skeleton shape="card" className="hidden h-64 lg:block" />
      </div>
    </RouteSkeleton>
  );
}
