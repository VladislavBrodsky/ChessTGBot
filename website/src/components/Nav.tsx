"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Logo } from "./Logo";
import { MetaLine } from "./ui/MetaLine";
import { PlayButton } from "./PlayButton";
import { AnimatedThemeToggler } from "./magicui/animated-theme-toggler";
import { home } from "@/content/home";
import { Icon } from "@/icons";
import { BRAND } from "@/lib/brand";

const CommandPalette = dynamic(
  () => import("./CommandPalette").then((m) => m.CommandPalette),
  { ssr: false },
);

interface SectionAnchor {
  id: string;
  label: string;
}

const SECTION_LABELS: Record<string, string> = {
  "viral-highlights": "Overview",
  rewards: "Rewards",
  "app-screens": "Screens",
  play: "Arena",
  infrastructure: "Ecosystem",
  academy: "Academy",
  challenge: "Puzzle",
  wagers: "Stakes",
  blog: "Guides",
  faq: "FAQ",
  "rules-overview": "Rules",
  journey: "Steps",
  ecosystem: "Features",
  eligibility: "Eligibility",
  "fair-play": "Fair play",
  withdrawals: "Withdrawals",
  responsible: "Responsible play",
  "telegram-data": "Telegram",
  "wallet-records": "Wallet",
  "game-data": "Games",
  "storage-tracking": "Storage",
  studio: "Studio",
  templates: "Templates",
  "style-guide": "Guide",
  "studio-preview": "Preview",
  "studio-copy": "Text",
  "studio-size": "Size",
  "studio-art": "Artwork",
  "studio-finish": "Theme",
  calculator: "Calculator",
  flow: "Settlement",
  openings: "Openings",
  roadmap: "Levels",
  "fair-play-rules": "Rules",
  "step-by-step": "Pieces",
  "special-moves": "Special moves",
  "checkmate-stalemate": "Checkmate",
  "clocks-time": "Clocks",
  stories: "Stories",
  "network-estimator": "Estimator",
  "duel-share": "Duel",
  safeguards: "Safeguards",
  "wallet-rails": "Wallet",
  comparison: "Compare",
  support: "Support",
};

function labelForSection(el: HTMLElement): string {
  if (SECTION_LABELS[el.id]) return SECTION_LABELS[el.id];
  const heading = el.querySelector("h2, h3");
  const raw = heading?.textContent?.trim() ?? el.id.replace(/-/g, " ");
  return raw.split(/[:·—]/)[0].trim().slice(0, 16);
}

export function Nav() {
  const path = usePathname();
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sections, setSections] = useState<SectionAnchor[]>([]);
  const [activeSection, setActiveSection] = useState<string>("");
  const dialog = useRef<HTMLDialogElement>(null);
  const jumpRailRef = useRef<HTMLElement>(null);
  const headerNavRef = useRef<HTMLElement>(null);
  const stickyNavRef = useRef<HTMLDivElement>(null);

  const handleNavHover = (
    container: HTMLElement | null,
    target: HTMLElement | null,
  ) => {
    if (!container) return;
    if (!target || target.classList.contains("site-nav-current")) {
      container.removeAttribute("data-wash-visible");
      return;
    }
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    container.style.setProperty("--nw-x", `${tRect.left - cRect.left}px`);
    container.style.setProperty("--nw-y", `${tRect.top - cRect.top}px`);
    container.style.setProperty("--nw-w", `${tRect.width}px`);
    container.style.setProperty("--nw-h", `${tRect.height}px`);
    container.setAttribute("data-wash-visible", "true");
  };

  useEffect(() => {
    let frame = 0;
    const heroActions = document.querySelector<HTMLElement>(
      ".hero-actions, .page-hero-details",
    );
    const footer = document.querySelector<HTMLElement>("footer.shell-wide");
    const check = () => {
      frame = 0;
      const pastHero = heroActions
        ? heroActions.getBoundingClientRect().bottom < 0
        : window.scrollY > 420;
      const hitsFooter = footer
        ? footer.getBoundingClientRect().top <= 88
        : false;
      setStuck(pastHero && !hitsFooter);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [path]);

  const showJumpRail =
    path === "/terms" ||
    path === "/privacy" ||
    path === "/rules" ||
    path === "/canvas" ||
    path === "/CREATIVES" ||
    path.startsWith("/blog/");

  // Discover in-page sections for the compact mobile section-jump rail on long reading/reference routes
  useEffect(() => {
    let cleanupScroll: (() => void) | null = null;
    const frame = window.requestAnimationFrame(() => {
      if (!showJumpRail) {
        setSections([]);
        setActiveSection("");
        return;
      }
      const mobile = window.matchMedia("(max-width: 1023px)");
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>("main section[id], main div[id='challenge'], main div[id='studio']"),
      ).filter((el) => el.id && el.id !== "top");

      const discovered: SectionAnchor[] = [];
      const seen = new Set<string>();
      for (const el of nodes) {
        const label = labelForSection(el);
        if (!seen.has(label)) {
          seen.add(label);
          discovered.push({ id: el.id, label });
        }
      }
      setSections(discovered);
      setActiveSection(discovered[0]?.id ?? "");

      if (discovered.length === 0) return;
      const targets = discovered
        .map((item) => document.getElementById(item.id))
        .filter((el): el is HTMLElement => el !== null);

      let spyFrame = 0;
      const updateActive = () => {
        spyFrame = 0;
        if (!mobile.matches) return;
        const triggerLine = (jumpRailRef.current?.closest(".site-sticky-wrap")?.clientHeight ?? 108) + 24;
        let current = targets[0]?.id ?? "";
        for (const el of targets) {
          const bounds = el.getBoundingClientRect();
          if (!bounds.width || !bounds.height) continue;
          if (bounds.top <= triggerLine) {
            current = el.id;
          } else {
            break;
          }
        }
        setActiveSection(current);
      };
      const scheduleSpy = () => {
        if (mobile.matches && !spyFrame) spyFrame = window.requestAnimationFrame(updateActive);
      };
      const resize = new ResizeObserver(scheduleSpy);
      for (const target of targets) resize.observe(target);
      updateActive();
      window.addEventListener("scroll", scheduleSpy, { passive: true });
      window.addEventListener("resize", scheduleSpy, { passive: true });
      cleanupScroll = () => {
        resize.disconnect();
        if (spyFrame) window.cancelAnimationFrame(spyFrame);
        window.removeEventListener("scroll", scheduleSpy);
        window.removeEventListener("resize", scheduleSpy);
      };
    });

    return () => {
      window.cancelAnimationFrame(frame);
      cleanupScroll?.();
    };
  }, [path, showJumpRail]);

  // Keep active mobile jump pill scrolled into view horizontally without scrolling the page
  useEffect(() => {
    const rail = jumpRailRef.current;
    if (!rail || !activeSection) return;
    const activePill = rail.querySelector<HTMLElement>(`[data-jump-id="${activeSection}"]`);
    if (!activePill) return;
    const railRect = rail.getBoundingClientRect();
    const pillRect = activePill.getBoundingClientRect();
    if (pillRect.left < railRect.left || pillRect.right > railRect.right) {
      rail.scrollBy({
        left: pillRect.left + pillRect.width / 2 - (railRect.left + railRect.width / 2),
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
  }, [activeSection]);

  useEffect(() => {
    const node = dialog.current;
    if (!node || !open) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    node.showModal();
    root.style.overflow = "hidden";
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      root.style.overflow = previousOverflow;
      if (node.open) node.close();
    };
  }, [open]);

  // Global ⌘K / Ctrl+K shortcut for quick-jump Command Palette
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(false);
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const links = (mobile = false) =>
    home.nav.map((item) => {
      const normalized = item.href.startsWith("/#")
        ? path === "/"
          ? item.href.slice(1)
          : item.href
        : item.href.startsWith("#") && path !== "/"
          ? `/${item.href}`
          : item.href;
      const isHash = normalized.startsWith("#");
      const active =
        !item.href.includes("#") &&
        (path === item.href || path.startsWith(`${item.href}/`));
      const className = mobile
        ? `flex min-h-12 items-center justify-between rounded-control px-3 text-title font-medium ${active ? "border border-mint-border bg-mint-tint text-fg-win font-semibold" : "text-fg hover:bg-surface"}`
        : `site-nav-link ${active ? "site-nav-current" : ""}`;
      const content = (
        <>
          {item.label}
          {mobile && <Icon name="arrow-right" size={18} />}
        </>
      );
      if (isHash) {
        return (
          <a key={item.href} href={normalized} onClick={() => setOpen(false)} className={className}>
            {content}
          </a>
        );
      }
      return (
        <Link
          key={item.href}
          href={normalized}
          aria-current={active ? "page" : undefined}
          onClick={() => setOpen(false)}
          className={className}
        >
          {content}
        </Link>
      );
    });

  return (
    <>
      <div className="reading-progress" aria-hidden="true" />
      <header className="site-header">
        <div className="shell-wide flex min-h-20 items-center justify-between gap-3">
          <Link
            href="/"
            aria-label={`${BRAND.wordmark} home`}
            className="inline-flex min-h-11 items-center"
          >
            <Logo />
          </Link>
          <nav
            ref={headerNavRef}
            aria-label="Main"
            onPointerLeave={() => handleNavHover(headerNavRef.current, null)}
            onPointerOver={(event) => {
              if (event.pointerType !== "mouse") return;
              const link = (event.target as HTMLElement).closest<HTMLElement>(".site-nav-link");
              handleNavHover(headerNavRef.current, link);
            }}
            className="site-nav-rail hidden items-center gap-0.5 lg:flex"
          >
            <span aria-hidden="true" className="site-nav-wash" />
            {links()}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Quick search (⌘K)"
              title="Quick search (⌘K)"
              className="hidden min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-2.5 text-fg-muted transition-colors hover:border-line-strong hover:text-fg sm:inline-flex cursor-pointer"
            >
              <Icon name="magnifying-glass" size={18} />
              <kbd className="command-kbd hidden xl:inline-flex">⌘K</kbd>
            </button>
            <AnimatedThemeToggler />
            <PlayButton trackingLocation="nav_header" className="hidden! sm:inline-flex!" />
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="grid size-11 place-items-center rounded-control border border-line bg-surface text-fg transition-colors hover:bg-inset lg:hidden"
            >
              <Icon name="list" size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Sticky navigation: Mobile section-jump pills (<1024px) + Desktop editorial rail (>=1024px) */}
      <div
        inert={!stuck}
        aria-hidden={!stuck}
        className={`site-sticky-wrap fixed inset-x-0 z-50 transition-[transform,visibility] duration-200 ${
          stuck ? "translate-y-0 visible" : "pointer-events-none -translate-y-full invisible"
        }`}
      >
        {/* Desktop Editorial Rail */}
        <nav
          aria-label="Sticky"
          className="site-sticky-nav shell-wide hidden min-h-14 items-center justify-between gap-3 py-1.5 lg:flex"
        >
          <Link
            href="/"
            aria-label={`${BRAND.wordmark} home`}
            className="inline-flex min-h-11 items-center"
          >
            <Logo compact />
          </Link>
          <div
            ref={stickyNavRef}
            onPointerLeave={() => handleNavHover(stickyNavRef.current, null)}
            onPointerOver={(event) => {
              if (event.pointerType !== "mouse") return;
              const link = (event.target as HTMLElement).closest<HTMLElement>(".site-nav-link");
              handleNavHover(stickyNavRef.current, link);
            }}
            className="site-nav-rail flex items-center gap-0.5"
          >
            <span aria-hidden="true" className="site-nav-wash" />
            {links()}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Quick search (⌘K)"
              title="Quick search (⌘K)"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 text-fg-muted transition-colors hover:border-line-strong hover:text-fg cursor-pointer"
            >
              <Icon name="magnifying-glass" size={16} />
              <kbd className="command-kbd hidden xl:inline-flex">⌘K</kbd>
            </button>
            <AnimatedThemeToggler size="sm" />
            <PlayButton trackingLocation="nav_sticky" size="sm" />
          </div>
        </nav>

        {/* Mobile Compact Header + Full-Width Section Jump Sub-Row */}
        <div className="lg:hidden">
          <div className="shell-wide flex min-h-12 items-center justify-between gap-2 py-1">
            <Link
              href="/"
              aria-label={`${BRAND.wordmark} home`}
              className="inline-flex min-h-11 shrink-0 items-center"
            >
              <Logo compact />
            </Link>
            <div className="flex shrink-0 items-center gap-1.5">
              <AnimatedThemeToggler size="sm" />
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                aria-expanded={open}
                aria-controls="mobile-menu"
                className="grid size-11 shrink-0 place-items-center rounded-control border border-line bg-surface text-fg transition-colors hover:bg-inset"
              >
                <Icon name="list" size={18} />
              </button>
            </div>
          </div>
          {sections.length > 1 && (
            <div className="border-t border-line">
              <nav
                ref={jumpRailRef}
                aria-label="Jump to section"
                className="mobile-jump-rail"
              >
                {sections.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    data-jump-id={sec.id}
                    aria-current={activeSection === sec.id ? "location" : undefined}
                    className="mobile-jump-pill"
                  >
                    {sec.label}
                  </a>
                ))}
              </nav>
            </div>
          )}
        </div>
      </div>

      <dialog
        id="mobile-menu"
        ref={dialog}
        aria-label="Navigation menu"
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              "a[href], button:not([disabled])",
            ),
          );
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        onCancel={() => setOpen(false)}
        onClose={(event) => { if (!event.currentTarget.open) setOpen(false); }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className="site-mobile-menu fixed inset-0 z-[110] m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 text-fg backdrop:bg-black/70 backdrop:backdrop-blur-md"
      >
        <div
          className="site-mobile-menu-panel mx-auto max-h-full overscroll-contain overflow-y-auto rounded-b-card bg-canvas text-fg border-b border-line p-6"
          style={{
            paddingTop: "max(1.5rem, env(safe-area-inset-top))",
            paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
            paddingInline: "max(1.5rem, var(--site-safe-gutter))",
          }}
        >
          <div className="flex items-center justify-between">
            <Logo />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="grid size-11 place-items-center rounded-control border border-line bg-surface text-fg transition-colors hover:bg-inset"
            >
              <Icon name="x" size={20} />
            </button>
          </div>
          <nav aria-label="Mobile" className="my-4 grid divide-y divide-line border-y border-line">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setPaletteOpen(true);
              }}
              className="flex min-h-12 w-full items-center justify-between rounded-control px-3 text-title font-medium text-fg hover:bg-surface cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon name="magnifying-glass" size={18} className="text-fg-win" />
                Quick search
              </span>
              <Icon name="arrow-right" size={18} />
            </button>
            {links(true)}
          </nav>
          <div className="mb-4 grid grid-cols-2 gap-2">
            <Link
              href="/play"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-control border border-line bg-surface px-3 text-caption font-medium text-fg transition-colors hover:border-line-strong"
            >
              <Icon name="telegram-logo" size={14} className="shrink-0 text-fg-win" />
              <span>Play options</span>
            </Link>
            <Link
              href="/referrals"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-control border border-line bg-surface px-3 text-caption font-medium text-fg transition-colors hover:border-line-strong"
            >
              <Icon name="share-network" size={14} className="shrink-0 text-fg-win" />
              <span>Referrals</span>
            </Link>
          </div>
          <PlayButton trackingLocation="nav_mobile_drawer" size="lg" className="w-full" />
          <MetaLine className="mt-4 text-fg-muted" items="No download · Free Coach practice" />
        </div>
      </dialog>
      {paletteOpen && (
        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      )}
    </>
  );
}
