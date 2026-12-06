import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

/** Journal route loading state matching the toolbar + 3-column story grid. */
export default function BlogLoading() {
  return (
    <div className="shell-wide py-8 sm:py-12" role="status" aria-label="Loading chess journal">
      <div className="grid gap-4 max-w-2xl">
        <Skeleton shape="pill" className="h-7 w-36" />
        <Skeleton shape="media" className="h-12 w-3/4" />
        <Skeleton shape="line" className="h-5 w-full" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Card key={i} className="grid gap-3">
            <Skeleton shape="pill" className="h-5 w-24" />
            <Skeleton shape="line" className="h-6 w-11/12" />
            <Skeleton shape="line" className="h-4 w-full" />
            <Skeleton shape="line" className="h-4 w-2/3" />
            <div className="mt-2 flex items-center justify-between pt-3 border-t border-line">
              <Skeleton shape="line" className="h-4 w-24" />
              <Skeleton shape="line" className="h-4 w-20" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
