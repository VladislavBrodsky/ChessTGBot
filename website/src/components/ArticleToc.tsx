"use client";

import { useEffect, useState } from "react";

export type TocItem = { id: string; text: string };

/** "On this page" rail with deterministic viewport scroll-spy through the bottom section. */
export function ArticleToc({ items, label = "On this page" }: { items: TocItem[]; label?: string }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((node): node is HTMLElement => node !== null);
    if (!headings.length) return;

    let frame = 0;
    const update = () => {
      const doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 80) {
        setActive(headings[headings.length - 1].id);
        return;
      }
      const triggerLine = 148;
      let current = headings[0].id;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= triggerLine) {
          current = heading.id;
        }
      }
      setActive(current);
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("hashchange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [items]);

  return (
    <nav aria-label={label}>
      <p className="mb-3 text-caption font-semibold">{label}</p>
      <ol className="article-toc">
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined}>
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
