'use client';

import { useEffect, useRef } from 'react';
import { useAnimationsEnabled } from '@/hooks/useAnimationsEnabled';

export interface GlyphMatrixProps {
  /** Pool of characters rendered in the matrix grid. Defaults to chess symbols & notation. */
  glyphs?: string;
  /** Grid cell size in CSS pixels. */
  cellSize?: number;
  /** Probability (0–1) a cell mutates on each tick. */
  mutationRate?: number;
  /** Tick interval in milliseconds when animated. */
  interval?: number;
  /** Fraction of height (0–1) that fades smoothly toward transparent at the bottom. */
  fadeBottom?: number;
  /** Base opacity of rendered glyphs (0–1). Keep subtle (0.08–0.18) behind UI content. */
  opacity?: number;
  /** Explicit CSS colour override; defaults to the active theme's `--text-muted` token. */
  color?: string;
  className?: string;
}

const DEFAULT_CHESS_GLYPHS = '·•+♔♕♖♗♘♙#=x';

/**
 * Lightweight, theme-aware chess adaptation of Magic UI's GlyphMatrix.
 * Renders algebraic/piece symbols on a single HTML5 canvas, caps DPR at 2x,
 * pauses when offscreen or hidden, and renders a single static frame under
 * reduced motion (`useAnimationsEnabled`).
 */
export function GlyphMatrix({
  glyphs = DEFAULT_CHESS_GLYPHS,
  cellSize = 22,
  mutationRate = 0.035,
  interval = 140,
  fadeBottom = 0.65,
  opacity = 0.14,
  color,
  className = '',
}: GlyphMatrixProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationsEnabled = useAnimationsEnabled();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const chars = Array.from(glyphs.length > 0 ? glyphs : DEFAULT_CHESS_GLYPHS);
    const pick = () => chars[Math.floor(Math.random() * chars.length)];

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let grid: string[] = [];
    let intensities: number[] = [];
    let resolvedColor = color || 'currentColor';
    let rafId: number | null = null;
    let lastTick = 0;
    let isVisible = true;
    let disposed = false;

    const readThemeColor = () => {
      if (color) {
        resolvedColor = color;
        return;
      }
      const token = getComputedStyle(document.documentElement)
        .getPropertyValue('--text-muted')
        .trim();
      if (token) resolvedColor = token;
    };

    const initGrid = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.max(1, Math.ceil(width / cellSize));
      rows = Math.max(1, Math.ceil(height / cellSize));
      const total = cols * rows;
      grid = new Array(total);
      intensities = new Array(total);
      for (let i = 0; i < total; i += 1) {
        grid[i] = pick();
        intensities[i] = 0.25 + Math.random() * 0.75;
      }
    };

    const draw = () => {
      if (!ctx || width === 0 || height === 0) return;
      ctx.clearRect(0, 0, width, height);
      ctx.font = `500 ${Math.round(cellSize * 0.56)}px ui-monospace, SFMono-Regular, "Roboto Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = resolvedColor;

      const fadeStart = fadeBottom > 0 ? Math.max(0, 1 - fadeBottom) : 1;

      for (let r = 0; r < rows; r += 1) {
        const rowRatio = rows > 1 ? r / (rows - 1) : 0;
        let rowFade = 1;
        if (fadeBottom > 0 && rowRatio > fadeStart) {
          rowFade = Math.max(0, 1 - (rowRatio - fadeStart) / Math.max(0.01, 1 - fadeStart));
        }
        if (rowFade <= 0.01) continue;

        const y = r * cellSize + cellSize / 2;
        for (let c = 0; c < cols; c += 1) {
          const idx = r * cols + c;
          const alpha = opacity * rowFade * intensities[idx];
          if (alpha <= 0.005) continue;
          ctx.globalAlpha = alpha;
          ctx.fillText(grid[idx], c * cellSize + cellSize / 2, y);
        }
      }
      ctx.globalAlpha = 1;
    };

    const mutate = () => {
      const total = grid.length;
      for (let i = 0; i < total; i += 1) {
        if (Math.random() < mutationRate) {
          grid[i] = pick();
          intensities[i] = 0.25 + Math.random() * 0.75;
        }
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      if (disposed || !animationsEnabled || !isVisible || document.hidden) {
        rafId = null;
        return;
      }
      if (now - lastTick >= interval) {
        lastTick = now;
        mutate();
        draw();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!animationsEnabled || disposed || rafId !== null || !isVisible || document.hidden) return;
      lastTick = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    readThemeColor();
    initGrid();
    draw();
    startLoop();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            initGrid();
            draw();
          })
        : null;
    resizeObserver?.observe(canvas);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((entry) => entry.isIntersecting);
              if (isVisible) {
                draw();
                startLoop();
              } else {
                stopLoop();
              }
            },
            { threshold: 0 },
          )
        : null;
    intersectionObserver?.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      readThemeColor();
      draw();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const onVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        draw();
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      themeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [animationsEnabled, cellSize, color, fadeBottom, glyphs, interval, mutationRate, opacity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
