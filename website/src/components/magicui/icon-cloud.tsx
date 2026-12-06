"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { ShowcaseMotionControl } from "../ui/ShowcaseMotionControl";
import { useShowcaseActivity } from "../home/useShowcaseActivity";

/** A small, SVG-native 3D cloud with a clear central safe zone for the sculptural 3D Mystery Box. */
export function IconCloud({
  children,
  center,
  ariaLabel = "Mystery Box rewards orbiting a ceramic chess box",
}: {
  children: ReactNode;
  center: ReactNode;
  ariaLabel?: string;
}) {
  const icons = Children.toArray(children);
  const { ref, active } = useShowcaseActivity();
  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const angle = useRef(-Math.PI / 4);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const running = active && !paused && !hovered;

  useEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    let frame = 0;
    let last = 0;
    let radius = Math.max(68, Math.min(96, stage.clientWidth / 2 - 26));
    const paint = () => {
      nodes.current.forEach((node, i) => {
        if (!node) return;
        const phase = angle.current + (i * Math.PI * 2) / icons.length;
        const depth = Math.sin(phase);
        // Shallow elliptical tilt gives convincing 3D depth while preserving a central exclusion zone.
        node.style.transform = `translate3d(${Math.cos(phase) * radius}px, ${depth * radius * 0.78}px, 0) scale(${1 + depth * 0.1})`;
        node.style.zIndex = depth > 0 ? "3" : "1";
        node.style.opacity = String(0.86 + (depth + 1) * 0.07);
      });
    };
    const observer = new ResizeObserver(() => {
      radius = Math.max(68, Math.min(96, stage.clientWidth / 2 - 26));
      paint();
    });
    observer.observe(stage);
    paint();
    const tick = (time: number) => {
      if (time - last >= 36) {
        if (last) angle.current += (Math.min(time - last, 80) * Math.PI * 2) / 30000;
        last = time;
        paint();
      }
      frame = requestAnimationFrame(tick);
    };
    if (running) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [running, icons.length, ref]);

  return (
    <div className="vault-cloud-frame" data-running={running || undefined}>
      <div
        ref={ref}
        className="vault-cloud"
        role="group"
        aria-label={ariaLabel}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="vault-cloud-guide" aria-hidden="true" />
        <div className="vault-cloud-center" aria-hidden="true">
          {center}
        </div>
        {icons.map((icon, i) => (
          <div
            key={i}
            ref={(node) => {
              nodes.current[i] = node;
            }}
            className="vault-cloud-token"
            style={{
              transform: `translate3d(calc(var(--cloud-radius) * ${Math.cos(-Math.PI / 4 + (i * Math.PI * 2) / icons.length)}), calc(var(--cloud-radius) * ${Math.sin(-Math.PI / 4 + (i * Math.PI * 2) / icons.length) * 0.78}), 0)`,
            }}
          >
            {icon}
          </div>
        ))}
      </div>
      <div className="vault-motion-dock">
        <ShowcaseMotionControl name="vault" paused={paused} onToggle={() => setPaused((value) => !value)} />
      </div>
    </div>
  );
}
