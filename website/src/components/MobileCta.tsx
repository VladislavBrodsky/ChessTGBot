"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlayButton } from "./PlayButton";
import { Icon, type IconName } from "@/icons";

const DOCK_LINKS: readonly {
  href: string;
  label: string;
  icon: IconName;
}[] = [
  { href: "/", label: "Home", icon: "crown-simple" },
  { href: "/wagers", label: "Wagers", icon: "coins" },
  { href: "/academy", label: "Academy", icon: "graduation-cap" },
];

/**
 * Persistent floating thumb-zone navigation dock on mobile/tablet (<1024px).
 * Gives instant 1-tap access to Home, Wagers, Academy, More (Bottom Sheet), and Play,
 * hiding gracefully only while an input keyboard or native <dialog> is active.
 */
export function MobileCta() {
  const [hidden, setHidden] = useState(false);
  const path = usePathname();

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 1023px)");
    const sync = () => {
      if (!mobile.matches) {
        setHidden(true);
        return;
      }
      const editing = Boolean(
        document.activeElement?.matches('input, textarea, select, [contenteditable="true"]'),
      );
      const modalOpen = Boolean(document.querySelector("dialog[open]"));
      setHidden(editing || modalOpen);
    };

    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
    });

    sync();
    mobile.addEventListener("change", sync);
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", sync);
    return () => {
      observer.disconnect();
      mobile.removeEventListener("change", sync);
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", sync);
    };
  }, [path]);

  if (path === "/canvas" || path === "/CREATIVES") return null;

  return (
    <div
      data-mobile-cta
      inert={hidden}
      aria-hidden={hidden}
      className={`mobile-dock-shell fixed inset-x-0 bottom-0 z-50 transition-transform duration-200 lg:hidden ${
        hidden ? "translate-y-full pointer-events-none" : "translate-y-0"
      }`}
    >
      <nav aria-label="Mobile quick navigation" className="mobile-dock-bar">
        {DOCK_LINKS.map((item) => {
          const active =
            item.href === "/" ? path === "/" : path === item.href || path.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="mobile-dock-tab"
              data-active={active ? "true" : undefined}
            >
              <Icon name={item.icon} size={18} className="shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("w3c:open-mobile-menu"))}
          className="mobile-dock-tab cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Icon name="list" size={18} className="shrink-0" />
          <span>More</span>
        </button>

        <PlayButton
          trackingLocation="sticky_mobile_dock"
          size="sm"
          label="Play"
          className="mobile-dock-play shrink-0"
        />
      </nav>
    </div>
  );
}
