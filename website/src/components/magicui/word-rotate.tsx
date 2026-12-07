"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface WordRotateProps {
  words: readonly string[];
  duration?: number;
  className?: string;
}

/**
 * Magic UI `WordRotate`: cycles smoothly through high-attention value props in place.
 * Falls back to the first static phrase under `prefers-reduced-motion`.
 */
export function WordRotate({
  words,
  duration = 2600,
  className = "",
}: WordRotateProps) {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || words.length < 2) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, duration);
    return () => window.clearInterval(id);
  }, [duration, reduced, words.length]);

  if (reduced || words.length === 0) {
    return <span className={className}>{words[0] ?? ""}</span>;
  }

  return (
    <span className={`inline-flex overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[index]}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
          className="inline-block"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
