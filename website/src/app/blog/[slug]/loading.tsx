import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

/** Article route skeleton matching header, takeaways, prose + 8x8 diagram, and sticky desktop rail. */
export default function ArticleLoading() {
  return (
    <div className="shell-wide py-6 md:py-10" role="status" aria-label="Loading chess guide">
      <Skeleton shape="pill" className="mb-6 h-5 w-48" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
        <div className="grid gap-4">
          <div className="flex gap-2">
            <Skeleton shape="pill" className="h-6 w-24" />
            <Skeleton shape="pill" className="h-6 w-20" />
          </div>
          <Skeleton shape="media" className="h-14 w-full max-w-2xl" />
          <Skeleton shape="line" className="h-5 w-4/5 max-w-xl" />
        </div>
        <div className="hidden justify-center lg:flex">
          <Skeleton shape="media" className="size-56" />
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid gap-6">
          <Card className="bento-canopy grid gap-3">
            <Skeleton shape="pill" className="h-6 w-32" />
            <Skeleton shape="line" className="h-4 w-full" />
            <Skeleton shape="line" className="h-4 w-5/6" />
          </Card>
          <Card className="grid gap-4">
            <Skeleton shape="line" className="h-8 w-2/3" />
            <Skeleton shape="line" className="h-4 w-full" />
            <Skeleton shape="line" className="h-4 w-full" />
            <Skeleton shape="media" className="mx-auto aspect-square w-full max-w-sm" />
            <Skeleton shape="line" className="h-4 w-11/12" />
          </Card>
        </div>
        <aside className="hidden gap-4 lg:grid lg:content-start">
          <Card className="bento-canopy grid gap-3">
            <Skeleton shape="pill" className="h-5 w-28" />
            <Skeleton shape="line" className="h-6 w-full" />
            <Skeleton shape="control" className="h-11 w-full" />
          </Card>
        </aside>
      </div>
    </div>
  );
}
