import { Card } from "./ui/Card";
import { MetaLine } from "./ui/MetaLine";
import { Skeleton } from "./ui/Skeleton";
import { Icon } from "@/icons";

/**
 * Zero-CLS placeholder matching the geometry of `ChessEcosystemOrbit`
 * (heading, square orbital stage, inspector row, and footer).
 */
export function ShowcaseSkeleton() {
  return (
    <Card
      className="showcase-panel showcase-skeleton bento-canopy relative overflow-hidden"
      data-interactive-workspace
      role="status"
      aria-busy="true"
      aria-label="Loading chess ecosystem"
    >
      <div className="showcase-panel-heading">
        <span>Arena ecosystem</span>
        <span className="showcase-loading-dot" aria-hidden="true" />
      </div>
      <div className="showcase-loading-stage loading-sheen relative" aria-hidden="true">
        <span className="pointer-events-none absolute inset-4 rounded-full border border-dashed border-line" />
        <div>
          <Icon name="cpu" size={28} />
        </div>
      </div>
      <div className="ecosystem-inspector loading-sheen" aria-hidden="true">
        <Skeleton shape="circle" className="size-8" />
        <Skeleton shape="line" className="h-4 w-44" />
      </div>
      <div className="showcase-panel-footer">
        <MetaLine className="flex justify-center" items="USDT matches · GRAM rewards · Telegram play" />
      </div>
    </Card>
  );
}
