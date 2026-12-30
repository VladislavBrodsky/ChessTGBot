"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/icons";
import { campaignForCta, telegramLink } from "@/lib/config";

type CommandGroup = "Quick Actions" | "Pages" | "Featured Strategy Guides";

interface CommandItem {
  id: string;
  group: CommandGroup;
  label: string;
  hint: string;
  icon: IconName;
  keywords: string;
  href?: string;
  external?: boolean;
  action?: "toggle-theme";
}

const COMMAND_ITEMS: readonly CommandItem[] = [
  // Quick Actions
  {
    id: "act-puzzle",
    group: "Quick Actions",
    label: "Try Mate-in-1 Puzzle",
    hint: "/academy#challenge",
    icon: "target",
    keywords: "puzzle tactic mate challenge play board sound",
    href: "/academy#challenge",
  },
  {
    id: "act-payout",
    group: "Quick Actions",
    label: "Estimate Match Payout",
    hint: "95/3/2 split",
    icon: "scales",
    keywords: "calculator stake wager usdt fee payout pot",
    href: "/#viral-highlights",
  },
  {
    id: "act-theme",
    group: "Quick Actions",
    label: "Toggle Dark / Light Theme",
    hint: "Switch appearance",
    icon: "sparkle",
    keywords: "dark light mode theme color obsidian alabaster",
    action: "toggle-theme",
  },
  {
    id: "act-telegram",
    group: "Quick Actions",
    label: "Launch Telegram Chess Arena",
    hint: "Open in Telegram",
    icon: "telegram-logo",
    keywords: "telegram bot launch play arena startapp",
    href: telegramLink(campaignForCta("command_palette")),
    external: true,
  },

  // Pages (all 8 public routes)
  {
    id: "page-home",
    group: "Pages",
    label: "Home — Play Chess & Win Crypto",
    hint: "/",
    icon: "crown-simple",
    keywords: "home landing main overview web3chess",
    href: "/",
  },
  {
    id: "page-how",
    group: "Pages",
    label: "How It Works — Step-by-Step Guide",
    hint: "/how-it-works",
    icon: "lightning",
    keywords: "how it works setup guide onboarding steps",
    href: "/how-it-works",
  },
  {
    id: "page-wagers",
    group: "Pages",
    label: "Wagers & Payouts — 95/3/2 Calculator",
    hint: "/wagers",
    icon: "wallet",
    keywords: "wagers stakes money crypto usdt ton fees withdrawal",
    href: "/wagers",
  },
  {
    id: "page-academy",
    group: "Pages",
    label: "Chess Academy — 100 Free Tactics Levels",
    hint: "/academy",
    icon: "graduation-cap",
    keywords: "academy tactics levels coach ai practice learn",
    href: "/academy",
  },
  {
    id: "page-fair-play",
    group: "Pages",
    label: "Fair Play & Anti-Cheat Rules",
    hint: "/fair-play",
    icon: "shield-check",
    keywords: "fair play rules anti cheat server validation clocks",
    href: "/fair-play",
  },
  {
    id: "page-rules",
    group: "Pages",
    label: "Official FIDE Chess Rules Guide",
    hint: "/rules",
    icon: "book-open-text",
    keywords: "rules fide pieces castling en passant checkmate stalemate",
    href: "/rules",
  },
  {
    id: "page-blog",
    group: "Pages",
    label: "Web3Chess Journal — 39 Strategy Guides",
    hint: "/blog",
    icon: "strategy",
    keywords: "blog journal articles guides news openings",
    href: "/blog",
  },
  {
    id: "page-play",
    group: "Pages",
    label: "Play in Telegram or Browser",
    hint: "/play",
    icon: "paper-plane-tilt",
    keywords: "play launch browser web qr code telegram",
    href: "/play",
  },
  {
    id: "page-referrals",
    group: "Pages",
    label: "Referral Program — 6-Tier 2% Match Pool",
    hint: "/referrals",
    icon: "share-network",
    keywords: "referral affiliate invite friends rake 2% tiers earn network",
    href: "/referrals",
  },

  // Featured Strategy Guides
  {
    id: "guide-smothered",
    group: "Featured Strategy Guides",
    label: "Smothered Mate: King Boxed In by Its Own Pieces",
    hint: "Tactics",
    icon: "strategy",
    keywords: "smothered mate knight sacrifice philidor tactic",
    href: "/blog/smothered-mate-king-boxed-in-by-its-own-pieces",
  },
  {
    id: "guide-fried-liver",
    group: "Featured Strategy Guides",
    label: "The Fried Liver Attack: Punish Weak f7 Pawns",
    hint: "Openings",
    icon: "strategy",
    keywords: "fried liver attack c57 opening italian knight sacrifice f7",
    href: "/blog/the-fried-liver-attack-punish-weak-f7-pawns",
  },
  {
    id: "guide-fen-pgn",
    group: "Featured Strategy Guides",
    label: "FEN vs PGN: Chess Position or Game Record",
    hint: "Academy",
    icon: "strategy",
    keywords: "fen pgn notation format diagram position",
    href: "/blog/fen-vs-pgn-chess-position-or-game-record",
  },
  {
    id: "guide-blitz",
    group: "Featured Strategy Guides",
    label: "What Is Blitz Chess? Time Controls & Rules",
    hint: "Match Rules",
    icon: "strategy",
    keywords: "blitz chess time controls 3+0 bullet rapid clocks",
    href: "/blog/what-is-blitz-chess-time-controls-and-rules",
  },
  {
    id: "guide-smith-morra",
    group: "Featured Strategy Guides",
    label: "Smith-Morra Gambit: Crush the Sicilian Defense",
    hint: "Openings",
    icon: "strategy",
    keywords: "smith morra gambit sicilian defense opening",
    href: "/blog/smith-morra-gambit-crush-the-sicilian-defense",
  },
  {
    id: "guide-zwischenzug",
    group: "Featured Strategy Guides",
    label: "The In-Between Move: How Zwischenzug Wins Blitz",
    hint: "Academy",
    icon: "strategy",
    keywords: "zwischenzug in between move tactic blitz",
    href: "/blog/the-art-of-the-in-between-move-zwischenzug",
  },
];

const GROUP_ORDER: readonly CommandGroup[] = [
  "Quick Actions",
  "Pages",
  "Featured Strategy Guides",
];

/**
 * Keyboard-first quick-jump Command Palette (⌘K / Ctrl+K).
 * Zero external dependencies; native modal dialog with instant filtering and full arrow navigation.
 */
export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMAND_ITEMS;
    return COMMAND_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.includes(q),
    );
  }, [query]);

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      group,
      items: filtered.filter((item) => item.group === group),
    })).filter((entry) => entry.items.length > 0);
  }, [filtered]);

  const safeActiveIndex = filtered.length > 0 ? activeIndex % filtered.length : 0;

  useEffect(() => {
    const node = dialogRef.current;
    if (!node || !open) return;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    if (!node.open) node.showModal();
    root.style.overflow = "hidden";
    window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      root.style.overflow = prevOverflow;
      if (node.open) node.close();
    };
  }, [open]);

  const handleClose = () => {
    setQuery("");
    setActiveIndex(0);
    onClose();
  };

  const executeItem = (item: CommandItem) => {
    handleClose();
    if (item.action === "toggle-theme") {
      const btn = document.querySelector<HTMLButtonElement>(".theme-toggle-btn");
      btn?.click();
      return;
    }
    if (item.external && item.href) {
      window.open(item.href, "_blank", "noopener,noreferrer");
      return;
    }
    if (item.href) {
      router.push(item.href);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (event.key === "Enter") {
      const target = filtered[safeActiveIndex];
      if (target) {
        event.preventDefault();
        executeItem(target);
      }
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Quick search and navigation"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClose={() => {
        if (open) handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
      onKeyDown={handleKeyDown}
      className="command-dialog"
    >
      {open && (
        <div className="command-panel">
          <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
            <Icon name="magnifying-glass" size={18} className="shrink-0 text-fg-muted" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              placeholder="Jump to a page, puzzle, calculator, or guide..."
              aria-label="Search Web3Chess pages, actions, and guides"
              className="command-input min-w-0 flex-1 bg-transparent text-body text-fg outline-none"
            />
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close quick search"
              className="grid size-11 shrink-0 place-items-center rounded-control border border-line bg-inset text-fg-muted transition-colors hover:text-fg cursor-pointer"
            >
              <Icon name="x" size={18} />
            </button>
          </div>

          <div className="command-results" role="listbox" aria-label="Quick search results">
            {grouped.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-body-sm font-medium text-fg">
                  No matches for &ldquo;{query.trim()}&rdquo;
                </p>
                <p className="mt-1 text-caption text-fg-muted">
                  Try searching for puzzle, wagers, rules, or fried liver
                </p>
              </div>
            ) : (
              grouped.map(({ group, items }) => (
                <div key={group} className="py-2">
                  <p className="px-4 pb-1.5 font-mono text-overline font-semibold uppercase tracking-wider text-fg-muted">
                    {group}
                  </p>
                  {items.map((item) => {
                    const flatIndex = filtered.indexOf(item);
                    const isActive = flatIndex === safeActiveIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        data-active={isActive ? "true" : undefined}
                        onPointerMove={() => setActiveIndex(flatIndex)}
                        onClick={() => executeItem(item)}
                        className="command-item flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left cursor-pointer"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="grid size-8 shrink-0 place-items-center rounded-control border border-line bg-inset text-fg-win">
                            <Icon name={item.icon} size={16} />
                          </span>
                          <span className="min-w-0 truncate text-body-sm font-medium text-fg">
                            {item.label}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2 text-caption text-fg-muted">
                          <span className="hidden font-mono sm:inline">{item.hint}</span>
                          <Icon name="arrow-right" size={14} className={isActive ? "text-fg-win" : "text-fg-muted"} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-inset px-4 py-2.5 text-caption text-fg-muted">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <kbd className="command-kbd">↑↓</kbd>
                <span>Navigate</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="command-kbd">↵</kbd>
                <span>Open</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="command-kbd">Esc</kbd>
                <span>Close</span>
              </span>
            </div>
            <span className="hidden font-mono sm:inline">⌘K / Ctrl+K</span>
          </div>
        </div>
      )}
    </dialog>
  );
}
