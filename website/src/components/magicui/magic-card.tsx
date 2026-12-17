"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { Card } from "@/components/ui/Card";

export interface MagicCardProps extends React.ComponentProps<typeof Card> {
  /** Radius of the pointer spotlight in pixels. */
  gradientSize?: number;
}

/**
 * Magic UI `MagicCard` adapted to the Concrete Poster design system.
 * Writes pointer coordinates directly to CSS custom properties via rAF (zero React re-renders).
 */
export function MagicCard({
  children,
  className = "",
  gradientSize = 260,
  style,
  onPointerMove,
  onPointerLeave,
  ...props
}: MagicCardProps) {
  const frameRef = useRef<number>(0);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(event);
      if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const target = event.currentTarget;
      const clientX = event.clientX;
      const clientY = event.clientY;
      cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(() => {
        const rect = target.getBoundingClientRect();
        target.style.setProperty("--spot-x", `${clientX - rect.left}px`);
        target.style.setProperty("--spot-y", `${clientY - rect.top}px`);
        target.style.setProperty("--spot-opacity", "1");
      });
    },
    [onPointerMove]
  );

  const handlePointerLeave = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerLeave?.(event);
      cancelAnimationFrame(frameRef.current);
      event.currentTarget.style.setProperty("--spot-opacity", "0");
    },
    [onPointerLeave]
  );

  return (
    <Card
      className={`magic-card ${className}`}
      style={{ "--spot-size": `${gradientSize}px`, ...style } as React.CSSProperties}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      {...props}
    >
      {children}
    </Card>
  );
}
