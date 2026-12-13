import { Card } from "./ui/Card";
import { MetaLine } from "./ui/MetaLine";
import { Skeleton } from "./ui/Skeleton";
import { Icon } from "@/icons";

/**
 * Zero-CLS placeholder matching the exact geometry of `GlobeShowcase` and `ChessEcosystemOrbit`
 * (heading, optional match bar, square stage, inspector/node row, and footer).
 */
export function ShowcaseSkeleton({ kind }: { kind: "globe" | "ecosystem" }) {
  return (
    <Card
      className="showcase-panel showcase-skeleton bento-canopy relative overflow-hidden"
      data-interactive-workspace
      role="status"
      aria-busy="true"
      aria-label={kind === "globe" ? "Loading global arena" : "Loading chess ecosystem"}
    >
      <div className="showcase-panel-heading">
        <span>{kind === "globe" ? "Global play illustration" : "Arena ecosystem"}</span>
        <span className="showcase-loading-dot" aria-hidden="true" />
      </div>
      {kind === "globe" && (
        <div className="globe-match" aria-hidden="true">
          <div className="flex justify-center">
            <Skeleton shape="pill" className="h-5 w-44" />
          </div>
          <div className="flex justify-center">
            <Skeleton shape="line" className="h-4 w-36" />
          </div>
        </div>
      )}
      <div className="showcase-loading-stage loading-sheen relative" aria-hidden="true">
        {kind === "ecosystem" && (
          <span className="pointer-events-none absolute inset-4 rounded-full border border-dashed border-line" />
        )}
        <div>
          <Icon name={kind === "globe" ? "globe" : "cpu"} size={28} />
        </div>
      </div>
      {kind === "ecosystem" ? (
        <>
          <div className="ecosystem-inspector loading-sheen" aria-hidden="true">
            <Skeleton shape="circle" className="size-8" />
            <Skeleton shape="line" className="h-4 w-44" />
          </div>
          <div className="showcase-panel-footer">
            <MetaLine className="flex justify-center" items="USDT matches · GRAM rewards · Telegram play" />
          </div>
        </>
      ) : (
        <div className="globe-node-list" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid gap-1.5">
              <Skeleton shape="line" className="h-4 w-20" />
              <Skeleton shape="line" className="h-3 w-14" />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
