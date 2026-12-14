"use client";

import { useState } from "react";
import { MagicCard } from "./magicui/magic-card";
import { Badge } from "./ui/Badge";
import { DuotoneIcon } from "./ui/DuotoneIcon";
import { Icon, type IconName } from "@/icons";

interface FairPlayLayer {
  id: "validation" | "clocks" | "pairing" | "audit";
  step: string;
  title: string;
  tag: string;
  icon: IconName;
  summary: string;
  meta: string;
}

const FAIR_PLAY_LAYERS: readonly FairPlayLayer[] = [
  {
    id: "validation",
    step: "01",
    title: "The server keeps the board",
    tag: "FIDE Rules Check",
    icon: "cpu",
    summary:
      "The backend validates every move against the authoritative position before committing. Your device renders the board; it cannot force an illegal move or inject state.",
    meta: "Deterministic validation · Anti-tamper state",
  },
  {
    id: "clocks",
    step: "02",
    title: "The clock is part of the game",
    tag: "Server Timestamps",
    icon: "clock",
    summary:
      "Server-side timestamps govern every tick inside Bullet, Blitz, and Rapid controls. Disconnecting or closing Telegram never pauses your running match clock.",
    meta: "Zero client pause · NTP-aligned settlement",
  },
  {
    id: "pairing",
    step: "03",
    title: "Rating-based matchmaking",
    tag: "Anti-Collusion",
    icon: "users-three",
    summary:
      "Dynamic ELO brackets pair you with players of comparable skill, exact stake, and identical clock. Wager queues automatically block same-IP and referral-linked pairings.",
    meta: "ELO bracket · Same IP & referral guard",
  },
  {
    id: "audit",
    step: "04",
    title: "Your moves must be your own",
    tag: "Zero Engine Tolerance",
    icon: "shield-check",
    summary:
      "Chess engines, bots, and outside assistance are prohibited in real matches. Report any suspected game and moderators review the full stored move list.",
    meta: "Stored move PGN · Manual dispute review",
  },
];

export function FairPlayVerifier() {
  const [activeId, setActiveId] = useState<FairPlayLayer["id"]>("validation");
  const [simulateIllegal, setSimulateIllegal] = useState(false);

  const active =
    FAIR_PLAY_LAYERS.find((layer) => layer.id === activeId) ?? FAIR_PLAY_LAYERS[0];

  return (
    <MagicCard
      className="bento-canopy border border-line bg-surface"
      data-interactive-workspace
    >
      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="accent" icon="shield-check">
              4-Layer Integrity Protocol
            </Badge>
            <span className="font-mono text-overline font-semibold text-fg-muted">
              Verified backend rules
            </span>
          </div>

          <ul className="divide-y divide-line border-y border-line">
            {FAIR_PLAY_LAYERS.map((layer) => {
              const selected = layer.id === activeId;
              return (
                <li key={layer.id}>
                  <button
                    type="button"
                    aria-expanded={selected}
                    onClick={() => setActiveId(layer.id)}
                    className="flex min-h-11 w-full items-start gap-3 py-3 text-left transition-colors cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-control border font-mono text-overline font-bold ${
                        selected
                          ? "border-mint-border bg-mint-tint text-fg-win"
                          : "border-line bg-inset text-fg-muted"
                      }`}
                    >
                      {layer.step}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-body-sm font-semibold text-fg">
                          {layer.title}
                        </strong>
                        <span className="font-mono text-overline font-semibold text-fg-win">
                          {layer.tag}
                        </span>
                      </div>
                      {selected && (
                        <p className="mt-1.5 text-caption leading-relaxed text-fg-muted">
                          {layer.summary}
                        </p>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div
          className="flex flex-col justify-between gap-5 rounded-media border border-line bg-inset p-4 sm:p-5"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div className="flex items-center gap-2.5">
              <DuotoneIcon name={active.icon} tone="accent" size="sm" />
              <div>
                <p className="text-overline font-mono font-semibold uppercase text-fg-muted">
                  Layer {active.step} · Live Check
                </p>
                <p className="text-body-sm font-semibold text-fg">{active.tag}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-mint-border bg-mint-tint px-2.5 py-1 font-mono text-overline font-semibold text-fg-win">
              Enforced
            </span>
          </div>

          {active.id === "validation" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-caption font-medium text-fg-muted">
                  Simulate client payload validation
                </span>
                <div
                  className="inline-flex rounded-control border border-line bg-surface p-0.5"
                  role="group"
                  aria-label="Simulate legal or illegal move payload"
                >
                  <button
                    type="button"
                    aria-pressed={!simulateIllegal}
                    onClick={() => setSimulateIllegal(false)}
                    className={`min-h-11 rounded-control px-3 text-caption font-semibold transition-colors cursor-pointer ${
                      !simulateIllegal
                        ? "bg-mint-tint text-fg-win"
                        : "text-fg-muted hover:text-fg"
                    }`}
                  >
                    Legal Nf3
                  </button>
                  <button
                    type="button"
                    aria-pressed={simulateIllegal}
                    onClick={() => setSimulateIllegal(true)}
                    className={`min-h-11 rounded-control px-3 text-caption font-semibold transition-colors cursor-pointer ${
                      simulateIllegal
                        ? "bg-canvas text-fg"
                        : "text-fg-muted hover:text-fg"
                    }`}
                  >
                    Illegal Pin
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-control border border-line bg-surface p-3.5 font-mono text-caption">
                <div className="flex items-center justify-between gap-2 text-fg-muted">
                  <span>1. Client payload</span>
                  <span className="text-fg">
                    {simulateIllegal ? "Bd7-a4 (exposed King)" : "Ng1-f3"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-fg-muted">
                  <span>2. FIDE legality check</span>
                  <span className={simulateIllegal ? "text-fg font-semibold" : "text-fg-win font-semibold"}>
                    {simulateIllegal ? "REJECTED · King in check" : "PASS · Legal move"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-line pt-2 text-fg-muted">
                  <span>3. Authoritative state</span>
                  <span className="text-fg">
                    {simulateIllegal ? "Unchanged (rev 18)" : "Committed (rev 19)"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {active.id === "clocks" && (
            <div className="space-y-3 rounded-control border border-line bg-surface p-3.5">
              <div className="flex items-center justify-between text-caption">
                <span className="font-medium text-fg-muted">Server White Clock</span>
                <span className="font-mono font-semibold tabular-nums text-fg-win">
                  02:48.4 · Running
                </span>
              </div>
              <div className="flex items-center justify-between text-caption">
                <span className="font-medium text-fg-muted">Disconnect tolerance</span>
                <span className="font-mono font-semibold text-fg">Clock stays live</span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2.5 text-caption">
                <span className="font-medium text-fg-muted">Client clock override</span>
                <span className="font-mono font-semibold text-fg-muted">Ignored</span>
              </div>
            </div>
          )}

          {active.id === "pairing" && (
            <div className="divide-y divide-line rounded-control border border-line bg-surface px-3.5">
              {[
                { label: "Dynamic ELO pool", value: "Matched bracket" },
                { label: "IP & device guard", value: "Blocks same IP" },
                { label: "Referral link guard", value: "Blocks upline/downline" },
                { label: "Stake & time control", value: "Exact match required" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 py-2.5 text-caption"
                >
                  <span className="text-fg-muted">{row.label}</span>
                  <span className="font-mono font-semibold text-fg-win">{row.value}</span>
                </div>
              ))}
            </div>
          )}

          {active.id === "audit" && (
            <div className="space-y-2.5 rounded-control border border-line bg-surface p-3.5 text-caption">
              <div className="flex items-center justify-between font-mono text-overline text-fg-muted">
                <span>STORED MATCH LOG</span>
                <span>PGN + TIMESTAMPS</span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2">
                <span className="font-mono text-fg">14... Nxd4 15. Nxd4</span>
                <span className="font-mono text-fg-muted">1.2s / 0.9s</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-fg">15... Bg4 16. f3</span>
                <span className="font-mono text-fg-muted">1.8s / 1.1s</span>
              </div>
              <div className="flex items-center gap-2 border-t border-line pt-2 text-fg-muted">
                <Icon name="shield-check" size={14} className="shrink-0 text-fg-win" />
                <span>Copy Match ID and report inside Telegram bot chat</span>
              </div>
            </div>
          )}

          <p className="text-caption text-fg-muted">{active.meta}</p>
        </div>
      </div>
    </MagicCard>
  );
}
