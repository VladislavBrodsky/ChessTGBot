"use client";

import { useEffect, useRef } from "react";

const DEFAULT_COLORS = ["#d1ffca", "#a8e89e", "#22a559", "#166534"];
const MASTERY_COLORS = ["#d1ffca", "#a8e89e", "#22c55e", "#f5c451", "#fde68a", "#166534"];
const LIFETIME_MS = 1500;

/**
 * Dependency-free Magic UI `Confetti` burst in the botanical mint family (with Tournament Brass
 * added on 3/3 mastery). Mount inside a `relative` container and change `burst` (any truthy,
 * changing value) to fire once. Skipped entirely under `prefers-reduced-motion`.
 */
export function Confetti({
  burst,
  celebration = "default",
  className = "",
}: {
  burst: unknown;
  celebration?: "default" | "mastery";
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!burst) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const colors = celebration === "mastery" ? MASTERY_COLORS : DEFAULT_COLORS;
    const particleCount = celebration === "mastery" ? 96 : 72;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const originX = rect.width / 2;
    const originY = rect.height * 0.55;
    const particles = Array.from({ length: particleCount }, (_, i) => {
      const angle = (Math.PI * 2 * i) / particleCount + (i % 5) * 0.11;
      const speed = 3 + (i % 7) * 0.9;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.2,
        size: 4 + (i % 4),
        color: colors[i % colors.length],
        spin: (i % 2 ? 1 : -1) * (0.1 + (i % 5) * 0.03),
        rot: i,
      };
    });

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, rect.width, rect.height);
      const fade = Math.max(0, 1 - elapsed / LIFETIME_MS);
      for (const p of particles) {
        p.vy += 0.16;
        p.vx *= 0.992;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.spin;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      if (elapsed < LIFETIME_MS) frame = window.requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, rect.width, rect.height);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [burst, celebration]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-20 h-full w-full ${className}`}
    />
  );
}
