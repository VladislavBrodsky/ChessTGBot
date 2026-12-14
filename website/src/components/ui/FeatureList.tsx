"use client";

import { useState } from "react";
import { Card } from "./Card";
import { Icon, type IconName } from "@/icons";
import { DuotoneIcon } from "./DuotoneIcon";
import { MetaLine } from "./MetaLine";

export function FeatureList({
  items,
  variant = "card",
}: {
  items: { icon: IconName; title: string; body: string; status?: string }[];
  variant?: "card" | "embedded";
}) {
  const [expanded, setExpanded] = useState(0);

  const list = (
    <ul>
      {items.map((item, index) => {
        const isOpen = expanded === index;
        return (
          <li key={item.title}>
            <DuotoneIcon name={item.icon} tone={index === 0 ? "accent" : "neutral"} size="sm" />
            <div className="feature-list-content">
              <h3>
                <span className="hidden font-semibold text-fg md:inline">{item.title}</span>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? -1 : index)}
                  className="feature-list-trigger md:hidden"
                >
                  <span>{item.title}</span>
                  <Icon
                    name="caret-right"
                    size={16}
                    className={`mt-1 shrink-0 text-fg-muted transition-transform duration-150 ${isOpen ? "rotate-90" : ""}`}
                  />
                </button>
              </h3>
              {item.status && <MetaLine className="feature-list-status" items={item.status} />}
              <p className={isOpen ? "block" : "hidden md:block"}>{item.body}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );

  if (variant === "embedded") {
    return <div className="feature-list feature-list--embedded">{list}</div>;
  }

  return <Card className="feature-list">{list}</Card>;
}
