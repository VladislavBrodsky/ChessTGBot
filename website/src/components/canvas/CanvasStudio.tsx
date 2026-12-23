"use client";

import { useDeferredValue, useEffect, useRef, useState, type SetStateAction } from "react";
import { Modal } from "@/components/ui/Modal";
import { Icon } from "@/icons";
import {
  CANVAS_FORMATS,
  type CanvasFormat,
  type CanvasTheme,
  type CanvasArtType,
  type CanvasTemplate,
} from "./types";
import { CANVAS_TEMPLATES } from "./templates";
import {
  renderCanvas,
  generateSvg,
  exportCanvasPng,
  getBotCommand,
} from "./engine";

const FEN_PRESETS = [
  {
    name: "Smothered Mate (Philidor)",
    fen: "6k1/5ppp/8/8/8/8/5QPP/4R1K1 w - - 0 1",
  },
  {
    name: "Opera Game (Morphy 1858)",
    fen: "4kb1r/p2n1ppp/4p3/1B1p4/3P4/4PN2/1P1B1PPP/R3K2R w KQk - 0 1",
  },
  {
    name: "Kasparov's Immortal (1999)",
    fen: "b2r3r/k4p1p/p2q1np1/NppP4/3p1Q2/P4PPB/1PP4P/1K1RR3 w - - 0 25",
  },
  {
    name: "Fischer's Game of Century",
    fen: "r3r1k1/pp3pbp/1qp1b1p1/2B5/2BP4/1Pn2N2/P1Q2PPP/R4RK1 b - - 4 17",
  },
  {
    name: "The Immortal Game (1851)",
    fen: "r1bk3r/p2pBpNp/n4n2/1p1NP2P/6P1/3P4/P1P1K3/q5b1 b - - 1 23",
  },
  {
    name: "Tactics Drill (Qh6)",
    fen: "r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4",
  },
  {
    name: "Opening Trap (Fried Liver)",
    fen: "r1bqkb1r/ppp2ppp/2np1n2/4p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5",
  },
  {
    name: "Initial Board",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  },
];

export function CanvasStudio({
  initialTemplateId,
  selectedId: controlledId,
  activeTemplate: controlledTemplate,
  onSelectTemplate,
  onChangeTemplate,
}: {
  initialTemplateId?: string;
  selectedId?: string;
  activeTemplate?: CanvasTemplate;
  onSelectTemplate?: (id: string) => void;
  onChangeTemplate?: (action: SetStateAction<CanvasTemplate>) => void;
}) {
  const [internalId, setInternalId] = useState<string>(
    initialTemplateId || CANVAS_TEMPLATES[0].id
  );
  const selectedId = controlledId ?? internalId;

  const baseTemplate =
    CANVAS_TEMPLATES.find((t) => t.id === selectedId) || CANVAS_TEMPLATES[0];

  const [internalTemplate, setInternalTemplate] = useState<CanvasTemplate>({
    ...baseTemplate,
  });
  const activeTemplate = controlledTemplate ?? internalTemplate;
  const setActiveTemplate = onChangeTemplate ?? setInternalTemplate;

  const [format, setFormat] = useState<CanvasFormat>("square");
  const [exporting, setExporting] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [showGuides, setShowGuides] = useState<boolean>(false);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [showBroadcastModal, setShowBroadcastModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Deferred value keeps canvas drawing non-blocking while inputs remain synchronous.
  const deferredTemplate = useDeferredValue(activeTemplate);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
  }, []);

  function showToast(msg: string) {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }

  function handleSelectTemplate(newId: string) {
    if (onSelectTemplate) {
      onSelectTemplate(newId);
      return;
    }
    setInternalId(newId);
    const tmpl = CANVAS_TEMPLATES.find((t) => t.id === newId);
    if (tmpl) {
      setInternalTemplate({ ...tmpl });
    }
  }

  function handleReset() {
    const tmpl = CANVAS_TEMPLATES.find((t) => t.id === selectedId);
    if (tmpl) {
      setActiveTemplate({ ...tmpl });
      showToast("Reset to template preset");
    }
  }

  // Redraw canvas whenever deferred template, format, or options change
  useEffect(() => {
    let isCancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // A late image decode from an older edit must never overwrite the current frame.
    const frame = document.createElement("canvas");
    renderCanvas(frame, deferredTemplate, format, { showGuides, flipped })
      .then(() => {
        if (isCancelled) return;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Preview unavailable");
        canvas.width = frame.width;
        canvas.height = frame.height;
        context.drawImage(frame, 0, 0);
        setPreviewFailed(false);
      })
      .catch(() => {
        if (!isCancelled) setPreviewFailed(true);
      });

    return () => {
      isCancelled = true;
    };
  }, [deferredTemplate, format, showGuides, flipped]);

  async function handleCopyBotCommand() {
    try {
      const cmd = getBotCommand(activeTemplate);
      await navigator.clipboard.writeText(cmd);
      showToast("Copied bot command: " + cmd.slice(0, 32) + "...");
    } catch {
      showToast("Clipboard access denied");
    }
  }

  async function handleExportPng() {
    if (exporting) return;
    setExporting(true);
    try {
      const cleanId = activeTemplate.id.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const filename = `web3chess-${cleanId}-${format}.png`;
      const output = document.createElement("canvas");
      await renderCanvas(output, activeTemplate, format, { flipped, showGuides: false });
      await exportCanvasPng(output, filename);
      showToast(`Download started for ${filename}`);
    } catch {
      showToast("PNG export failed. Your edits are intact. Try again");
    } finally {
      setExporting(false);
    }
  }

  async function handleCopySvg() {
    try {
      const svg = generateSvg(activeTemplate, format);
      await navigator.clipboard.writeText(svg);
      showToast("Copied SVG code to clipboard");
    } catch {
      showToast("Clipboard access denied");
    }
  }

  function handleToggleTheme() {
    setActiveTemplate((prev) => {
      const nextTheme: CanvasTheme =
        prev.theme === "ink" ? "canvas" : prev.theme === "canvas" ? "paper" : "ink";
      return { ...prev, theme: nextTheme };
    });
  }

  const currentFormatSpec = CANVAS_FORMATS[format];

  return (
    <div className="w-full flex flex-col gap-6" id="studio" tabIndex={-1} data-interactive-workspace>
      {/* ── TOP ACTION & TOOLBAR BAR ── */}
      <div
        data-surface="ink"
        className="rounded-card p-4 sm:p-5 flex flex-col gap-3.5 border border-line"
      >
        {/* Row 1: Format Segmented Control + Template Selector */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {(["square", "portrait", "wide", "story"] as CanvasFormat[]).map(
              (fmt) => {
                const spec = CANVAS_FORMATS[fmt];
                const isSelected = format === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`min-h-11 px-3 py-2 text-caption font-semibold rounded-control border transition-colors duration-fast ${
                      isSelected
                        ? "border-mint-border bg-mint-tint text-fg-win"
                        : "border-transparent bg-inset text-fg hover:bg-wash"
                    }`}
                    aria-pressed={isSelected}
                  >
                    {spec.label}
                  </button>
                );
              }
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
            <label htmlFor="studio-signal-select" className="eyebrow text-fg-muted shrink-0">
              Template
            </label>
            <select
              id="studio-signal-select"
              value={selectedId}
              onChange={(e) => handleSelectTemplate(e.target.value)}
              className="site-select min-h-11 w-full sm:w-auto sm:min-w-[18rem] max-w-full bg-surface text-fg border border-line rounded-control px-3 py-2 text-caption font-medium focus:outline-none focus:ring-1 focus:ring-mint"
            >
              {CANVAS_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id} className="bg-black text-white">
                  {t.number} · {t.name} ({t.category})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Studio Controls & Export Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={handleToggleTheme}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-control bg-inset hover:bg-wash text-caption font-medium text-fg transition-colors"
              title="Cycle theme (Ink, Canvas, Paper)"
            >
              <Icon
                name={
                  activeTemplate.theme === "ink"
                    ? "sparkle"
                    : activeTemplate.theme === "paper"
                      ? "book-open-text"
                      : "globe"
                }
                size={16}
              />
              <span>
                {activeTemplate.theme === "ink"
                  ? "Ink"
                  : activeTemplate.theme === "paper"
                    ? "Paper"
                    : "Canvas"}
              </span>
            </button>

            {/* Safe Area Guides Toggle */}
            <button
              type="button"
              onClick={() => setShowGuides(!showGuides)}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-control text-caption font-medium transition-colors ${
                showGuides
                  ? "border border-mint-border bg-mint-tint text-fg-win"
                  : "bg-inset hover:bg-wash text-fg"
              }`}
              title="Toggle safe margin guide overlays"
              aria-pressed={showGuides}
            >
              <Icon name="strategy" size={16} />
              <span>Guides</span>
            </button>

            {/* Copy Bot Command */}
            <button
              type="button"
              onClick={handleCopyBotCommand}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-3 py-2 rounded-control bg-inset hover:bg-wash text-caption font-medium text-fg transition-colors"
              title="Copy /post command for Telegram bot"
            >
              <Icon name="copy" size={16} />
              <span className="hidden sm:inline">Bot Command</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Copy SVG */}
            <button
              type="button"
              onClick={handleCopySvg}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-control bg-inset hover:bg-wash text-caption font-medium text-fg transition-colors"
              title="Copy SVG vector markup"
            >
              <span className="font-mono text-caption">&lt;&gt;</span>
              <span>SVG</span>
            </button>

            {/* Share / Caption Modal */}
            <button
              type="button"
              onClick={() => setShowBroadcastModal(true)}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-control border border-mint-border bg-mint-tint hover:bg-surface text-caption font-semibold text-fg-win transition-colors"
              title="View caption and Telegram command"
            >
              <Icon name="telegram-logo" size={16} />
              <span>Caption</span>
            </button>

            {/* Export PNG */}
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportPng}
              className="site-button site-button-primary min-h-11 gap-1.5 px-4 py-2 text-caption font-semibold"
              title="Download high-resolution PNG"
            >
              <Icon name="arrow-up-right" size={16} className="rotate-90" />
              <span>{exporting ? "Preparing…" : "Export PNG"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── TOAST NOTIFICATION ── */}
      {previewFailed && <p role="alert">Preview unavailable. Check your design and connection, then edit to retry</p>}
      {toastMessage && !showBroadcastModal && (
        <div
          role="status"
          aria-live="polite"
          className="bg-surface text-fg-win text-caption px-4 py-2.5 rounded-control font-medium border border-mint-border shadow-card self-center flex items-center gap-2 transition-all"
        >
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── MAIN WORKSPACE (Preview + Live Editor Form) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT / CENTER: CANVAS PREVIEW STAGE (Cols 1-7 on desktop) */}
        <div className="lg:col-span-7 bg-surface border border-line rounded-card p-4 sm:p-6 flex flex-col items-center gap-4 min-w-0">
          {/* Stage Header Info */}
          <div className="w-full flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-caption text-fg-muted border-b border-line pb-3">
            <span className="font-semibold text-fg">
              {currentFormatSpec.label}
            </span>
            <span className="font-mono text-overline">
              {currentFormatSpec.width} × {currentFormatSpec.height}px · {currentFormatSpec.use}
            </span>
          </div>

          {/* Canvas Wrapper */}
          <div className="w-full flex items-center justify-center p-3 sm:p-5 bg-wash rounded-media overflow-hidden border border-line-soft">
            <canvas
              ref={canvasRef}
              width={currentFormatSpec.width}
              height={currentFormatSpec.height}
              className="block max-h-[540px] max-w-full w-auto h-auto rounded-control border border-line"
            />
          </div>

          {/* Quick Guidance Under Canvas */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 text-caption text-fg-muted pt-2 border-t border-line">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tag">Ready for Social</span>
              <span>Full-resolution PNG &amp; SVG export</span>
            </div>
            <div className="font-mono text-overline">
              THEME: {activeTemplate.theme.toUpperCase()}
            </div>
          </div>
        </div>

        {/* RIGHT: LIVE TEMPLATE EDITOR (Cols 8-12 on desktop) */}
        <div className="lg:col-span-5 bg-surface border border-line rounded-card p-5 sm:p-6 flex flex-col gap-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div className="flex flex-col">
              <span className="eyebrow text-fg-muted">LIVE EDITOR</span>
              <h2 className="text-title font-medium text-fg">Customise Canvas</h2>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-11 px-2 text-caption font-semibold text-fg-muted hover:text-fg underline transition-colors"
              title="Reset fields to template presets"
            >
              Reset to preset
            </button>
          </div>

          {/* 1. Tag / Badge */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="input-tag" className="text-caption font-semibold text-fg">
              Overline Tag
            </label>
            <input
              id="input-tag"
              type="text"
              value={activeTemplate.tag}
              onChange={(e) => {
                const value = e.target.value;
                setActiveTemplate((p) => ({ ...p, tag: value }));
              }}
              className="site-input"
              placeholder="e.g. Settle It on the Board"
            />
          </div>

          {/* 2. Headline / Hook */}
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="input-headline" className="text-caption font-semibold text-fg">
                Headline / Hook
              </label>
              <span className="text-overline text-fg-muted font-mono">
                USE *WORD* TO HIGHLIGHT
              </span>
            </div>
            <textarea
              id="input-headline"
              rows={2}
              value={activeTemplate.headline}
              onChange={(e) => {
                const value = e.target.value;
                setActiveTemplate((p) => ({ ...p, headline: value }));
              }}
              className="site-input font-condensed font-bold text-lead uppercase tracking-tight"
              placeholder="YOUR FRIEND&#10;YOUR NEXT RIVAL"
            />
          </div>

          {/* 3. Body / Subhead */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="input-body" className="text-caption font-semibold text-fg">
              Subhead / Body Copy
            </label>
            <input
              id="input-body"
              type="text"
              value={activeTemplate.body}
              onChange={(e) => {
                const value = e.target.value;
                setActiveTemplate((p) => ({ ...p, body: value }));
              }}
              className="site-input"
              placeholder="Send an invite · Agree the stake · Play chess"
            />
          </div>

          {/* 4. CTA Button Text */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="input-cta" className="text-caption font-semibold text-fg">
              CTA Action Label
            </label>
            <input
              id="input-cta"
              type="text"
              value={activeTemplate.cta}
              onChange={(e) => {
                const value = e.target.value;
                setActiveTemplate((p) => ({ ...p, cta: value }));
              }}
              className="site-input"
              placeholder="Challenge a friend"
            />
          </div>

          {/* 5. Proof Rows (3 points) */}
          <div className="flex flex-col gap-2">
            <span className="text-caption font-semibold text-fg">
              Proof Points (3 Single-Line Facts)
            </span>
            {[0, 1, 2].map((idx) => (
              <input
                key={idx}
                type="text"
                aria-label={`Proof point ${idx + 1}`}
                value={activeTemplate.proof[idx] || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setActiveTemplate((p) => {
                    const newProof = [...p.proof] as [string, string, string];
                    newProof[idx] = val;
                    return { ...p, proof: newProof };
                  });
                }}
                className="site-input text-caption"
                placeholder={`Proof item ${idx + 1}`}
              />
            ))}
          </div>

          {/* 6. Visual Art Asset Type */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="select-art" className="text-caption font-semibold text-fg">
              Visual Asset
            </label>
            <select
              id="select-art"
              value={activeTemplate.art}
              onChange={(e) => {
                const art = e.target.value as CanvasArtType;
                setActiveTemplate((p) => ({
                  ...p,
                  art,
                }));
              }}
              className="site-input site-select"
            >
              <option value="sculpture">3D Chess Sculpture</option>
              <option value="clock">Twin-Dial Blitz Clock</option>
              <option value="academy">Open Academy Book</option>
              <option value="stakes">Pawn Balance Scale</option>
              <option value="fair-play">Kings &amp; Shield</option>
              <option value="board">8×8 Chessboard (FEN)</option>
            </select>
          </div>

          {/* 7. If Board: FEN Position & Presets */}
          {activeTemplate.art === "board" && (
            <div className="flex flex-col gap-2 p-3 bg-wash rounded-media border border-line-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="input-fen" className="text-caption font-semibold text-fg">
                  Board FEN Position
                </label>
                <button
                  type="button"
                  onClick={() => setFlipped(!flipped)}
                  className={`inline-flex min-h-9 items-center gap-1.5 text-overline font-semibold px-2.5 py-1 rounded-control transition-colors ${
                    flipped
                      ? "bg-mint text-black"
                      : "bg-surface text-fg border border-line hover:bg-wash"
                  }`}
                  title="Flip board perspective between White and Black"
                >
                  <Icon name="arrow-counter-clockwise" size={14} />
                  <span>{flipped ? "Black perspective" : "White perspective"}</span>
                </button>
              </div>
              <input
                id="input-fen"
                type="text"
                value={
                  activeTemplate.fen ||
                  "r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4"
                }
                onChange={(e) => {
                  const fen = e.target.value;
                  setActiveTemplate((p) => ({ ...p, fen }));
                }}
                className="site-input font-mono text-overline"
                placeholder="rnbqkbnr/..."
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {FEN_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setActiveTemplate((p) => ({ ...p, fen: preset.fen }))
                    }
                    className="px-2.5 py-1.5 text-overline font-semibold bg-surface border border-line rounded-control hover:bg-surface/80"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 8. Disclaimer Note */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="input-note" className="text-caption font-semibold text-fg">
              Footnote Disclaimer
            </label>
            <input
              id="input-note"
              type="text"
              value={activeTemplate.note}
              onChange={(e) => {
                const note = e.target.value;
                setActiveTemplate((p) => ({ ...p, note }));
              }}
              className="site-input text-caption"
              placeholder="USDT matches · 18+ where permitted"
            />
          </div>

          {/* Quick Actions in Editor footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportPng}
              className="flex-1 min-h-12 py-3 px-4 rounded-control bg-fg text-fg-inverse font-semibold text-caption hover:opacity-90 transition-opacity text-center"
            >
              Download {currentFormatSpec.label} PNG
            </button>
            <button
              type="button"
              onClick={handleCopyBotCommand}
              className="min-h-12 py-3 px-4 rounded-control bg-wash hover:bg-wash/80 border border-line text-fg font-semibold text-caption transition-colors"
            >
              Copy Bot Command
            </button>
          </div>
        </div>
      </div>

      {/* ── SHARE CAPTION & BOT COMMAND MODAL ── */}
      <Modal
        open={showBroadcastModal}
        onClose={() => setShowBroadcastModal(false)}
        title="Caption & Share Details"
        icon="paper-plane-tilt"
      >
        <div className="grid min-w-0 gap-5">
          <p className="text-caption text-fg-muted">Ready-to-paste caption and bot command for Telegram</p>
          <p role="status" className="empty:hidden text-caption">{toastMessage}</p>
          {/* Telegram Command */}
          <div className="flex flex-col gap-2">
            <span className="text-caption font-semibold text-fg">
              Telegram Bot Command
            </span>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 p-3 bg-inverse text-fg-inverse font-mono text-caption rounded-control overflow-x-auto">
                {getBotCommand(activeTemplate)}
              </code>
              <button
                type="button"
                onClick={handleCopyBotCommand}
                className="min-h-11 px-4 py-2.5 bg-mint text-black font-semibold text-caption rounded-control shrink-0 hover:opacity-90"
              >
                Copy
              </button>
            </div>
          </div>

          {/* Caption Draft Preview */}
          <div className="flex flex-col gap-2">
            <span className="text-caption font-semibold text-fg">
              Suggested Social Caption
            </span>
            <div className="p-3 bg-wash rounded-media border border-line text-caption font-sans text-fg whitespace-pre-line">
              {activeTemplate.caption}
              {"\n\n"}
              Play free or challenge friends: {activeTemplate.destination}
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-line">
            <button
              type="button"
              onClick={() => setShowBroadcastModal(false)}
              className="min-h-11 px-4 py-2.5 rounded-control text-caption font-semibold text-fg-muted hover:text-fg"
            >
              Close
            </button>
            <a
              href={activeTemplate.destination}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 px-5 py-2.5 rounded-control bg-mint text-black font-semibold text-caption hover:opacity-90"
            >
              <span>Open in Telegram</span>
              <Icon name="arrow-up-right" size={16} />
            </a>
          </div>
        </div>
      </Modal>
    </div>
  );
}
