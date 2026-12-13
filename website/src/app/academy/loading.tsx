import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

/** Academy route loading state matching hero + 8x8 puzzle board and move controls. */
export default function AcademyLoading() {
  return (
    <div className="shell-wide py-8 sm:py-12" role="status" aria-label="Loading chess academy">
      <div className="grid gap-6 md:grid-cols-2 md:items-center">
        <div className="order-last grid gap-4 md:order-first">
          <Skeleton shape="pill" className="h-7 w-44" />
          <Skeleton shape="media" className="h-14 w-full max-w-md" />
          <Skeleton shape="line" className="h-5 w-4/5" />
        </div>
        <div className="order-first flex justify-center md:order-last">
          <Skeleton shape="circle" className="size-52 sm:size-64" />
        </div>
      </div>

      <Card className="bento-canopy mt-10 grid gap-6 lg:grid-cols-2 lg:items-center">
        <Skeleton shape="media" className="mx-auto aspect-square w-full max-w-sm" />
        <div className="grid gap-4">
          <Skeleton shape="pill" className="h-6 w-36" />
          <Skeleton shape="line" className="h-7 w-4/5" />
          <Skeleton shape="control" className="h-11 w-full" />
          <div className="flex gap-2">
            <Skeleton shape="control" className="h-10 w-32" />
            <Skeleton shape="control" className="h-10 w-32" />
          </div>
        </div>
      </Card>
    </div>
  );
}
