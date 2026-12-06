"use client";

import React, { useEffect, useId, useState, type RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface AnimatedBeamProps {
  className?: string;
  containerRef: RefObject<HTMLElement | null>;
  fromRef: RefObject<HTMLElement | null>;
  toRef: RefObject<HTMLElement | null>;
  curvature?: number;
  reverse?: boolean;
  pathColor?: string;
  pathWidth?: number;
  pathOpacity?: number;
  gradientStartColor?: string;
  gradientStopColor?: string;
  delay?: number;
  duration?: number;
  paused?: boolean;
  /** Dim the beam without unmounting when a secondary branch is inactive (e.g. Draw mode). */
  dimmed?: boolean;
}

/**
 * Magic UI `AnimatedBeam` engineered with non-crossing horizontal Cubic Bezier S-curves.
 * Connects the right edge of `fromRef` to the left edge of `toRef` so multi-branch fan-in
 * and fan-out pipelines never tangle or cross over each other.
 */
export function AnimatedBeam({
  className = "",
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  reverse = false,
  pathColor = "var(--line-hairline)",
  pathWidth = 1.75,
  pathOpacity = 0.9,
  gradientStartColor = "var(--color-win-fill)",
  gradientStopColor = "var(--color-win)",
  delay = 0,
  duration = 2.8,
  paused = false,
  dimmed = false,
}: AnimatedBeamProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const [pathD, setPathD] = useState("");
  const [svgDimensions, setSvgDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updatePath = () => {
      const container = containerRef.current;
      const fromEl = fromRef.current;
      const toEl = toRef.current;
      if (!container || !fromEl || !toEl) return;

      const containerRect = container.getBoundingClientRect();
      const rectA = fromEl.getBoundingClientRect();
      const rectB = toEl.getBoundingClientRect();
      if (containerRect.width === 0 || containerRect.height === 0) return;

      const svgWidth = containerRect.width;
      const svgHeight = containerRect.height;
      setSvgDimensions({ width: svgWidth, height: svgHeight });

      const leftToRight = rectA.left <= rectB.left;
      const startX = leftToRight
        ? rectA.right - containerRect.left
        : rectA.left - containerRect.left;
      const startY = rectA.top - containerRect.top + rectA.height / 2;
      const endX = leftToRight
        ? rectB.left - containerRect.left
        : rectB.right - containerRect.left;
      const endY = rectB.top - containerRect.top + rectB.height / 2;

      const midX = (startX + endX) / 2;
      const d =
        curvature === 0
          ? `M ${startX},${startY} C ${midX},${startY} ${midX},${endY} ${endX},${endY}`
          : `M ${startX},${startY} C ${midX},${startY + curvature * 0.25} ${midX},${endY + curvature * 0.25} ${endX},${endY}`;
      setPathD(d);
    };

    updatePath();
    const resizeObserver = new ResizeObserver(updatePath);
    if (containerRef.current) resizeObserver.observe(containerRef.current);
    window.addEventListener("resize", updatePath);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updatePath);
    };
  }, [containerRef, fromRef, toRef, curvature]);

  const animateBeam = !reduced && !paused && !dimmed;
  const gradientCoordinates = reverse
    ? {
        x1: ["95%", "-15%"],
        x2: ["108%", "-2%"],
      }
    : {
        x1: ["-15%", "95%"],
        x2: ["-2%", "108%"],
      };

  return (
    <svg
      fill="none"
      width={svgDimensions.width}
      height={svgDimensions.height}
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none absolute inset-0 transform-gpu transition-opacity duration-200 ${dimmed ? "opacity-30" : "opacity-100"} ${className}`}
      viewBox={`0 0 ${svgDimensions.width || 1} ${svgDimensions.height || 1}`}
      aria-hidden="true"
    >
      {pathD && (
        <>
          <path
            d={pathD}
            stroke={pathColor}
            strokeWidth={pathWidth}
            strokeOpacity={pathOpacity}
            strokeLinecap="round"
          />
          {animateBeam && (
            <path
              d={pathD}
              strokeWidth={pathWidth + 1}
              stroke={`url(#${id})`}
              strokeOpacity="1"
              strokeLinecap="round"
            />
          )}
        </>
      )}
      <defs>
        <motion.linearGradient
          className="transform-gpu"
          id={id}
          gradientUnits="userSpaceOnUse"
          initial={{ x1: "0%", x2: "0%", y1: "0%", y2: "0%" }}
          animate={
            animateBeam
              ? {
                  x1: gradientCoordinates.x1,
                  x2: gradientCoordinates.x2,
                  y1: ["0%", "0%"],
                  y2: ["0%", "0%"],
                }
              : undefined
          }
          transition={{
            delay,
            duration,
            ease: [0.16, 1, 0.3, 1],
            repeat: Infinity,
            repeatDelay: 0.25,
          }}
        >
          <stop stopColor={gradientStartColor} stopOpacity="0" />
          <stop offset="20%" stopColor={gradientStartColor} stopOpacity="0.95" />
          <stop offset="55%" stopColor={gradientStopColor} stopOpacity="1" />
          <stop offset="100%" stopColor={gradientStopColor} stopOpacity="0" />
        </motion.linearGradient>
      </defs>
    </svg>
  );
}
