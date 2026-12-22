"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/icons";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function CopyLinkButton({ href, label = "Copy bot link" }: { href: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const manual = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const prevWidthRef = useRef<number | null>(null);
  const widthTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (state === "manual") {
      manual.current?.focus();
      manual.current?.select();
    }
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  // Affect UI width-morphing button transition when label swaps between idle & copied.
  useLayoutEffect(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    btn.style.width = "";
    const nextWidth = btn.getBoundingClientRect().width;
    const prevWidth = prevWidthRef.current;
    prevWidthRef.current = nextWidth;

    if (reduced || prevWidth === null || Math.abs(prevWidth - nextWidth) < 1) {
      return;
    }

    if (widthTimerRef.current !== null) {
      window.clearTimeout(widthTimerRef.current);
    }
    btn.style.transition = "none";
    btn.style.width = `${prevWidth}px`;
    void btn.offsetWidth;
    btn.style.transition = "";
    btn.style.width = `${nextWidth}px`;

    widthTimerRef.current = window.setTimeout(() => {
      if (buttonRef.current) buttonRef.current.style.width = "";
      widthTimerRef.current = null;
    }, 240);

    return () => {
      if (widthTimerRef.current !== null) {
        window.clearTimeout(widthTimerRef.current);
        widthTimerRef.current = null;
      }
    };
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(href);
      setState("copied");
    } catch {
      setState("manual");
    }
  }

  const isCopied = state === "copied";

  return (
    <div className="grid min-w-0 max-w-full justify-items-start gap-2">
      <Button
        ref={buttonRef}
        variant="secondary"
        onClick={copy}
        className={`site-button-morph whitespace-nowrap ${
          isCopied ? "border-mint-border bg-mint-tint text-fg-win" : ""
        }`}
      >
        {isCopied ? (
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="check-draw-svg"
          >
            <path
              d="M3.25 8.5L6.5 11.75L12.75 4.75"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              className="check-draw-path"
            />
          </svg>
        ) : (
          <Icon name="copy" size={16} />
        )}
        <span key={isCopied ? "copied" : "idle"} className="showcase-selection-feedback">
          {isCopied ? "Link copied" : label}
        </span>
      </Button>
      <span className="sr-only" role="status">
        {isCopied ? "Link copied to clipboard" : ""}
      </span>
      {state === "manual" && (
        <label className="grid min-w-0 w-full gap-2 text-caption">
          Copy this link manually
          <Input ref={manual} value={href} readOnly onFocus={(event) => event.target.select()} />
        </label>
      )}
    </div>
  );
}
