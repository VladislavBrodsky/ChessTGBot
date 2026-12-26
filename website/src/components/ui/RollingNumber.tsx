"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;

interface DigitToken {
  kind: "digit" | "static";
  char: string;
  key: string;
}

function subscribeReducedMotion(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function tokenizeRightAnchored(formatted: string): DigitToken[] {
  const chars = Array.from(formatted);
  const tokens: DigitToken[] = new Array(chars.length);
  let digitIndexFromRight = 0;
  let staticIndexFromRight = 0;
  for (let i = chars.length - 1; i >= 0; i--) {
    const ch = chars[i];
    if (ch >= "0" && ch <= "9") {
      tokens[i] = { kind: "digit", char: ch, key: `d${digitIndexFromRight++}` };
    } else {
      tokens[i] = { kind: "static", char: ch, key: `s${staticIndexFromRight++}-${ch}` };
    }
  }
  return tokens;
}

function RollingDigit({
  digit,
  initialDigit,
  numericValue,
  duration,
  reduced,
}: {
  digit: number;
  initialDigit: number;
  numericValue: number;
  duration: number;
  reduced: boolean;
}) {
  const stripRef = useRef<HTMLSpanElement>(null);
  const prevDigitRef = useRef<number>(initialDigit);
  const prevNumericRef = useRef<number>(numericValue);

  useEffect(() => {
    const strip = stripRef.current;
    const fromDigit = prevDigitRef.current;
    const prevNumeric = prevNumericRef.current;
    prevDigitRef.current = digit;
    prevNumericRef.current = numericValue;
    if (!strip) return;

    const setPosition = (pos: number) => {
      strip.style.transform = `translate3d(0, ${-(pos / DIGITS.length) * 100}%, 0)`;
    };

    if (fromDigit === digit || reduced) {
      setPosition(digit);
      return;
    }

    const direction: 1 | -1 = numericValue >= prevNumeric ? 1 : -1;
    let delta = digit - fromDigit;
    if (direction === 1 && delta < 0) delta += 10;
    if (direction === -1 && delta > 0) delta -= 10;

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Affect UI quartic ease-out: 1 - (1 - t)^4
      const eased = 1 - Math.pow(1 - t, 4);
      const current = fromDigit + delta * eased;
      const wrapped = ((current % 10) + 10) % 10;
      setPosition(t >= 1 ? digit : wrapped);
      if (t < 1) {
        frame = window.requestAnimationFrame(tick);
      }
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [digit, numericValue, duration, reduced]);

  const initialTransform = `translate3d(0, ${-(digit / DIGITS.length) * 100}%, 0)`;

  return (
    <span className="rolling-digit-slot" aria-hidden="true">
      <span
        ref={stripRef}
        className="rolling-digit-strip"
        style={{ transform: initialTransform }}
      >
        {DIGITS.map((d, idx) => (
          <span key={idx} className="rolling-digit-cell">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Zero-dependency Affect UI-inspired rolling digit odometer.
 * Drives transforms directly via requestAnimationFrame (zero per-frame React re-renders).
 * Keeps currency symbols, signs, commas, and decimal points static while only
 * changed digits roll vertically with quartic ease-out.
 */
export function RollingNumber({
  value,
  decimals = 2,
  prefix = "",
  suffix = "",
  duration = 380,
  className = "",
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  const [prevValue, setPrevValue] = useState(value);
  const [fromValue, setFromValue] = useState(value);
  const [hasChanged, setHasChanged] = useState(false);

  if (value !== prevValue) {
    setFromValue(prevValue);
    setPrevValue(value);
    if (!hasChanged) setHasChanged(true);
  }

  const formattedNumber = useMemo(
    () =>
      value.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }),
    [value, decimals],
  );

  const formattedFrom = useMemo(
    () =>
      fromValue.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }),
    [fromValue, decimals],
  );

  const accessibleText = `${prefix}${formattedNumber}${suffix}`;

  const tokens = useMemo(
    () => (hasChanged && !reduced ? tokenizeRightAnchored(formattedNumber) : []),
    [formattedNumber, hasChanged, reduced],
  );

  const fromTokensByKey = useMemo(() => {
    if (!hasChanged || reduced) return new Map<string, number>();
    const map = new Map<string, number>();
    for (const tok of tokenizeRightAnchored(formattedFrom)) {
      if (tok.kind === "digit") map.set(tok.key, Number(tok.char));
    }
    return map;
  }, [formattedFrom, hasChanged, reduced]);

  // Render a flat single node on SSR/first paint; mount 11-slot odometer strips only on change.
  if (!hasChanged || reduced) {
    return (
      <span className={`rolling-number relative tabular-nums ${className}`}>
        {accessibleText}
      </span>
    );
  }

  return (
    <span className={`rolling-number relative ${className}`}>
      <span className="sr-only">{accessibleText}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {prefix ? <span style={{ whiteSpace: "pre" }}>{prefix}</span> : null}
        {tokens.map((token) =>
          token.kind === "digit" ? (
            <RollingDigit
              key={token.key}
              digit={Number(token.char)}
              initialDigit={fromTokensByKey.get(token.key) ?? Number(token.char)}
              numericValue={value}
              duration={duration}
              reduced={reduced}
            />
          ) : (
            <span key={token.key}>{token.char}</span>
          ),
        )}
        {suffix ? <span style={{ whiteSpace: "pre" }}>{suffix}</span> : null}
      </span>
    </span>
  );
}
