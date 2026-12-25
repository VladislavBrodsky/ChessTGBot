"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Weighted alabaster/obsidian 3D motion: smooth rAF lerp damping toward pointer target
 * (no React re-renders, zero idle loop when centered, halts offscreen & under reduced motion).
 */
export function SculptureMotion({ children }: { children: ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);
  const object = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const surface = scene.current;
    const sculpture = object.current;
    if (!surface || !sculpture) return;

    const preference = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let visible = true;
    let frame = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const step = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      const settled =
        Math.abs(targetX - currentX) < 0.002 &&
        Math.abs(targetY - currentY) < 0.002;

      if (settled && targetX === 0 && targetY === 0) {
        frame = 0;
        surface.dataset.tracking = "false";
        sculpture.style.removeProperty("transform");
        return;
      }

      sculpture.style.transform = `translate3d(${(currentX * 10).toFixed(2)}px, ${(currentY * 7).toFixed(2)}px, 0) rotateX(${(-currentY * 2.4).toFixed(2)}deg) rotateY(${(currentX * 3.2).toFixed(2)}deg)`;
      frame = settled ? 0 : requestAnimationFrame(step);
    };

    const ensureLoop = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };

    const reset = () => {
      targetX = 0;
      targetY = 0;
      if (!preference.matches || !visible || document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
        currentX = 0;
        currentY = 0;
        surface.dataset.tracking = "false";
        sculpture.style.removeProperty("transform");
      } else {
        ensureLoop();
      }
    };

    const move = (event: PointerEvent) => {
      if (
        !preference.matches ||
        !visible ||
        document.hidden ||
        event.pointerType !== "mouse"
      )
        return;
      const bounds = surface.getBoundingClientRect();
      targetX = Math.max(
        -1,
        Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1),
      );
      targetY = Math.max(
        -1,
        Math.min(1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1),
      );
      surface.dataset.tracking = "true";
      ensureLoop();
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) reset();
    });
    observer.observe(surface);
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerleave", reset);
    surface.addEventListener("pointercancel", reset);
    preference.addEventListener("change", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerleave", reset);
      surface.removeEventListener("pointercancel", reset);
      preference.removeEventListener("change", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, []);

  return (
    <div ref={scene} className="sculpture-scene">
      <div className="sculpture-arrival">
        <div ref={object} className="sculpture-object">
          {children}
        </div>
      </div>
    </div>
  );
}
