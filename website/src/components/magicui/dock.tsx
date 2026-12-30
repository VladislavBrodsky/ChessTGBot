"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";

interface DockRegistryItem {
  el: HTMLElement;
  setScale: (scale: number, lift: number) => void;
}

interface DockContextValue {
  register: (id: symbol, item: DockRegistryItem) => () => void;
  magnification: number;
  distance: number;
  disableMagnification: boolean;
}

const DockContext = createContext<DockContextValue | null>(null);

export interface DockProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Peak scale factor for the item directly under the pointer (e.g. 1.16). */
  magnification?: number;
  /** Pointer falloff radius in px (default 110). */
  distance?: number;
  /** Disable pointer magnification while keeping dock styling. */
  disableMagnification?: boolean;
}

/**
 * Magic UI `Dock` — single-row macOS-style interactive magnification dock.
 * Uses zero external runtime dependencies and pure rAF-throttled GPU `transform`
 * updates (zero React re-renders on pointermove, respects `prefers-reduced-motion`).
 */
export function Dock({
  magnification = 1.15,
  distance = 112,
  disableMagnification = false,
  className = "",
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: DockProps) {
  const itemsRef = useRef<Map<symbol, DockRegistryItem>>(new Map());
  const pointerXRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const canMagnifyRef = useRef<boolean>(false);

  useEffect(() => {
    const mq = window.matchMedia(
      "(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    const sync = () => {
      canMagnifyRef.current = mq.matches && !disableMagnification;
      if (!canMagnifyRef.current) {
        itemsRef.current.forEach((item) => item.setScale(1, 0));
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [disableMagnification]);

  const flushFrame = useCallback(() => {
    rafRef.current = 0;
    const px = pointerXRef.current;
    itemsRef.current.forEach((item) => {
      if (px === null || !canMagnifyRef.current) {
        item.setScale(1, 0);
        return;
      }
      const rect = item.el.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const delta = Math.abs(px - center);
      if (delta >= distance) {
        item.setScale(1, 0);
        return;
      }
      // Smooth raised-cosine bell curve from 1 -> magnification
      const ratio = 0.5 * (1 + Math.cos((Math.PI * delta) / distance));
      const scale = 1 + (magnification - 1) * ratio;
      const lift = -3.5 * ratio;
      item.setScale(scale, lift);
    });
  }, [distance, magnification]);

  const scheduleFlush = useCallback(() => {
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(flushFrame);
    }
  }, [flushFrame]);

  const register = useCallback((id: symbol, item: DockRegistryItem) => {
    itemsRef.current.set(id, item);
    return () => {
      itemsRef.current.delete(id);
    };
  }, []);

  return (
    <DockContext.Provider
      value={{ register, magnification, distance, disableMagnification }}
    >
      <div
        onPointerMove={(e) => {
          onPointerMove?.(e);
          if (!canMagnifyRef.current || e.pointerType !== "mouse") return;
          pointerXRef.current = e.clientX;
          scheduleFlush();
        }}
        onPointerLeave={(e) => {
          onPointerLeave?.(e);
          pointerXRef.current = null;
          scheduleFlush();
        }}
        className={`magic-dock ${className}`.trim()}
        {...props}
      >
        {children}
      </div>
    </DockContext.Provider>
  );
}

export interface DockItemProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export function DockItem({
  active = false,
  className = "",
  children,
  ...props
}: DockItemProps) {
  const ctx = useContext(DockContext);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const el = btnRef.current;
    if (!ctx || !el) return;
    const id = Symbol("dock-item");
    return ctx.register(id, {
      el,
      setScale: (scale, lift) => {
        if (scale <= 1.001 && lift === 0) {
          el.style.removeProperty("--dock-scale");
          el.style.removeProperty("--dock-lift");
        } else {
          el.style.setProperty("--dock-scale", scale.toFixed(3));
          el.style.setProperty("--dock-lift", `${lift.toFixed(2)}px`);
        }
      },
    });
  }, [ctx]);

  return (
    <button
      ref={btnRef}
      type="button"
      aria-pressed={active}
      data-active={active ? "true" : undefined}
      className={`magic-dock-item ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
