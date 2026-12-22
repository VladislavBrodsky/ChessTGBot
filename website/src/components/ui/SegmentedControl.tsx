"use client";

import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Button } from "./Button";
import { useGlideIndicator } from "./useGlideIndicator";

/**
 * Affect UI-inspired SegmentedControl with a measured gliding pill indicator,
 * constant font-weight (zero horizontal jitter), fine-pointer drag scrubbing,
 * scale(0.97) press dip, and arrow-key navigation.
 */
export function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
  renderLabel,
  columns = 4,
}: {
  label: string;
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
  renderLabel?: (value: T) => ReactNode;
  /** Options per row; choose a divisor of the option count so no row is left with a lone pill. */
  columns?: 2 | 3 | 4;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  useGlideIndicator(containerRef, value, {
    xVar: "--seg-x",
    yVar: "--seg-y",
    wVar: "--seg-w",
    hVar: "--seg-h",
    activeAttr: "data-has-indicator",
    readyAttr: "data-ready",
  });

  function selectAtPointer(clientX: number, clientY: number) {
    const container = containerRef.current;
    if (!container) return;
    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>("button[data-segment-index]"),
    );
    for (const btn of buttons) {
      const rect = btn.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        const idx = Number(btn.dataset.segmentIndex);
        const option = options[idx];
        if (option !== undefined && option !== value) {
          onChange(option);
        }
        return;
      }
    }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    containerRef.current?.setAttribute("data-pressing", "true");
    // Enable smooth drag scrubbing on fine pointers; touch keeps crisp tap-on-click.
    if (event.pointerType === "mouse") {
      draggingRef.current = true;
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    selectAtPointer(event.clientX, event.clientY);
  }

  function endPress() {
    draggingRef.current = false;
    containerRef.current?.removeAttribute("data-pressing");
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = value === null ? -1 : options.indexOf(value);
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % options.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex =
        currentIndex < 0
          ? options.length - 1
          : (currentIndex - 1 + options.length) % options.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = options.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const nextOption = options[nextIndex];
    if (nextOption !== undefined) {
      onChange(nextOption);
      const targetBtn = containerRef.current?.querySelector<HTMLButtonElement>(
        `button[data-segment-index="${nextIndex}"]`,
      );
      targetBtn?.focus();
    }
  }

  return (
    <div
      ref={containerRef}
      className="site-segmented"
      data-columns={columns}
      role="group"
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPress}
      onPointerCancel={endPress}
      onPointerLeave={endPress}
      onKeyDown={onKeyDown}
    >
      <span aria-hidden="true" className="site-segmented-indicator" />
      {options.map((option, index) => (
        <Button
          key={option}
          variant="soft"
          data-segment-index={index}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
        >
          {renderLabel ? renderLabel(option) : option}
        </Button>
      ))}
    </div>
  );
}
