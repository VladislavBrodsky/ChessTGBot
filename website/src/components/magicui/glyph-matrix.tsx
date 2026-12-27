"use client";

import React, { useEffect, useRef, useState } from "react";

export interface GlyphMatrixProps extends React.HTMLAttributes<HTMLCanvasElement> {
  /** Characters to randomly pick from */
  glyphs?: string;
  /** Cell size in px (also controls monospace font size) */
  cellSize?: number;
  /** Probability (0–1) a cell mutates each tick */
  mutationRate?: number;
  /** Tick interval in ms */
  interval?: number;
  /** Fade out toward bottom (0 = no fade, 1 = full fade at bottom) */
  fadeBottom?: number;
  /** Base glyph color (any valid CSS color) */
  color?: string;
  /** Optional accent glyph color for freshly mutated / highlighted cells */
  accentColor?: string;
  /** Fraction (0–1) of cells tinted with accentColor */
  accentRatio?: number;
}

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseCssColor(input: string, fallback: Rgba): Rgba {
  if (typeof document === "undefined") return fallback;
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const probeCtx = probe.getContext("2d");
  if (!probeCtx) return fallback;
  probeCtx.fillStyle = `rgb(${fallback.r}, ${fallback.g}, ${fallback.b})`;
  probeCtx.fillStyle = input;
  probeCtx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probeCtx.getImageData(0, 0, 1, 1).data;
  return { r, g, b, a: a / 255 };
}

/**
 * Magic UI `GlyphMatrix` — animated canvas grid of subtly shifting monospace glyphs
 * with bottom fade, dual-tone emerald accent pulses, tab-visibility pause, and
 * `prefers-reduced-motion` compliance.
 */
export function GlyphMatrix({
  glyphs = "01·•+*/\\<>=",
  cellSize = 18,
  mutationRate = 0.035,
  interval = 95,
  fadeBottom = 0.38,
  color = "#8b928e",
  accentColor = "#10b981",
  accentRatio = 0.22,
  className = "",
  style,
  ...props
}: GlyphMatrixProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseRgbaRef = useRef<Rgba>({ r: 139, g: 146, b: 142, a: 1 });
  const accentRgbaRef = useRef<Rgba>({ r: 16, g: 185, b: 129, a: 1 });
  const drawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    baseRgbaRef.current = parseCssColor(color, { r: 139, g: 146, b: 142, a: 1 });
    accentRgbaRef.current = parseCssColor(accentColor, { r: 16, g: 185, b: 129, a: 1 });
    drawRef.current?.();
  }, [color, accentColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cols = 0;
    let rows = 0;
    let cells: string[] = [];
    let alphas: number[] = [];
    let accents: Uint8Array = new Uint8Array(0);
    let raf = 0;
    let last = 0;
    let stopped = false;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (w === 0 || h === 0) return;

      // Ambient low-alpha backdrop does not need Retina backing store (4x fewer pixels).
      const responsiveCell = w < 768 ? Math.max(cellSize, 24) : Math.max(cellSize, 18);
      canvas.width = Math.floor(w);
      canvas.height = Math.floor(h);
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      cols = Math.ceil(w / responsiveCell);
      rows = Math.ceil(h / responsiveCell);
      const total = cols * rows;

      cells = new Array(total);
      alphas = new Array(total);
      accents = new Uint8Array(total);

      for (let i = 0; i < total; i++) {
        cells[i] = glyphs[Math.floor(Math.random() * glyphs.length)];
        const isAccent = Math.random() < accentRatio;
        accents[i] = isAccent ? 1 : 0;
        alphas[i] = isAccent
          ? 0.1 + Math.random() * 0.22
          : 0.035 + Math.random() * 0.15;
      }
      ctx.font = `${responsiveCell - 4}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textBaseline = "top";
    };

    const paintCell = (x: number, y: number, i: number, responsiveCell: number) => {
      const px = x * responsiveCell;
      const py = y * responsiveCell;
      ctx.clearRect(px, py, responsiveCell, responsiveCell);
      const fade = fadeBottom > 0 ? Math.max(0.12, 1 - (y / rows) * fadeBottom) : 1;
      const c = accents[i] === 1 ? accentRgbaRef.current : baseRgbaRef.current;
      const a = alphas[i] * fade * c.a;
      if (a <= 0.01) return;
      ctx.fillStyle = `rgba(${c.r}, ${c.g}, ${c.b}, ${a.toFixed(3)})`;
      ctx.fillText(cells[i], px, py);
    };

    const drawAll = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (w === 0 || h === 0 || cols === 0 || rows === 0) return;
      ctx.clearRect(0, 0, w, h);

      const responsiveCell = w < 768 ? Math.max(cellSize, 24) : Math.max(cellSize, 18);
      ctx.font = `${responsiveCell - 4}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textBaseline = "top";

      const base = baseRgbaRef.current;
      const acc = accentRgbaRef.current;

      for (let y = 0; y < rows; y++) {
        const fade = fadeBottom > 0 ? Math.max(0.12, 1 - (y / rows) * fadeBottom) : 1;
        const py = y * responsiveCell;
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const c = accents[i] === 1 ? acc : base;
          const a = alphas[i] * fade * c.a;
          if (a <= 0.01) continue;
          ctx.fillStyle = `rgba(${c.r}, ${c.g}, ${c.b}, ${a.toFixed(3)})`;
          ctx.fillText(cells[i], x * responsiveCell, py);
        }
      }
    };

    drawRef.current = drawAll;

    const tick = (t: number) => {
      if (stopped || motionQuery.matches || document.hidden) {
        raf = 0;
        return;
      }

      if (t - last >= interval) {
        last = t;
        const total = cols * rows;
        const { clientWidth: w } = canvas;
        if (total > 0 && w > 0) {
          // Incremental dirty-cell paint (~50x fewer fillText calls per frame than full redraw).
          const responsiveCell = w < 768 ? Math.max(cellSize, 24) : Math.max(cellSize, 18);
          const mutations = Math.min(24, Math.max(4, Math.floor(total * mutationRate)));
          for (let n = 0; n < mutations; n++) {
            const i = Math.floor(Math.random() * total);
            const x = i % cols;
            const y = Math.floor(i / cols);
            cells[i] = glyphs[Math.floor(Math.random() * glyphs.length)];
            const isAccent = Math.random() < accentRatio * 1.25;
            accents[i] = isAccent ? 1 : 0;
            alphas[i] = isAccent
              ? 0.13 + Math.random() * 0.25
              : 0.04 + Math.random() * 0.16;
            paintCell(x, y, i, responsiveCell);
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (stopped || raf !== 0 || motionQuery.matches || document.hidden) return;
      raf = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const syncActivity = () => {
      if (motionQuery.matches || document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    let initialized = false;
    let idleId = 0;
    let fallbackTimer = 0;
    let ro: ResizeObserver | null = null;

    const cleanupTriggers = () => {
      if (idleId && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
        idleId = 0;
      }
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = 0;
      }
      window.removeEventListener("pointermove", initNow);
      window.removeEventListener("pointerdown", initNow);
      window.removeEventListener("touchstart", initNow);
      window.removeEventListener("scroll", initNow);
      window.removeEventListener("keydown", initNow);
    };

    const initNow = () => {
      if (stopped || initialized) return;
      initialized = true;
      cleanupTriggers();
      resize();
      drawAll();
      syncActivity();
      ro = new ResizeObserver(() => {
        resize();
        drawAll();
      });
      ro.observe(canvas);
    };

    // Defer canvas setup until first user interaction or post-hydration idle so FCP/LCP/TBT stay 0ms blocked.
    window.addEventListener("pointermove", initNow, { passive: true, once: true });
    window.addEventListener("pointerdown", initNow, { passive: true, once: true });
    window.addEventListener("touchstart", initNow, { passive: true, once: true });
    window.addEventListener("scroll", initNow, { passive: true, once: true });
    window.addEventListener("keydown", initNow, { passive: true, once: true });

    fallbackTimer = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(initNow, { timeout: 2000 });
      } else {
        initNow();
      }
    }, 5500);

    document.addEventListener("visibilitychange", syncActivity);
    motionQuery.addEventListener("change", syncActivity);

    return () => {
      stopped = true;
      cleanupTriggers();
      stopLoop();
      drawRef.current = null;
      ro?.disconnect();
      document.removeEventListener("visibilitychange", syncActivity);
      motionQuery.removeEventListener("change", syncActivity);
    };
  }, [glyphs, cellSize, mutationRate, interval, fadeBottom, accentRatio]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none block h-full w-full ${className}`.trim()}
      style={{ width: "100%", height: "100%", display: "block", ...style }}
      aria-hidden="true"
      {...props}
    />
  );
}

/**
 * Sitewide theme-synced Glyph Matrix ambient backdrop.
 * Watches `<html data-theme>` so toggling Dark <-> Light recolors the matrix live.
 */
export function GlyphMatrixBackground() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const root = document.documentElement;
    const syncTheme = () => {
      setTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");
    };
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  const isLight = theme === "light";

  return (
    <div className="site-glyph-backdrop" aria-hidden="true">
      <GlyphMatrix
        glyphs="01·•+*/\<>="
        cellSize={18}
        mutationRate={0.02}
        interval={180}
        fadeBottom={0.45}
        color={isLight ? "#78716c" : "#78756f"}
        accentColor={isLight ? "#0b6b46" : "#10b981"}
        accentRatio={isLight ? 0.18 : 0.24}
      />
    </div>
  );
}
