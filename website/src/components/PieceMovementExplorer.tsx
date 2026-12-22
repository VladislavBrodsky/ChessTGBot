"use client";

import { useState, type CSSProperties } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { BlurCrossfade } from "@/components/ui/BlurCrossfade";
import { FogBoard } from "@/components/FogBoard";
import { ChessPieceIcon, type ChessPiece } from "@/components/ChessPieceIcon";

interface PieceDemo {
  id: string;
  label: string;
  glyph: ChessPiece;
  tag: string;
  summary: string;
  tip: string;
  fen: string;
  origin: string[];
  targets: string[];
  captures?: string[];
}

const PIECE_DEMOS: readonly PieceDemo[] = [
  {
    id: "knight",
    label: "Knight",
    glyph: "knight",
    tag: "Jumps over pieces",
    summary: "Moves in an L-shape (2 squares + 1 perpendicular). The only piece that leaps over friends and foes.",
    tip: "A knight on e4 controls up to 8 squares at once.",
    fen: "4k3/8/8/8/4N3/8/8/4K3 w - - 0 1",
    origin: ["e4"],
    targets: ["d6", "f6", "g5", "g3", "f2", "d2", "c3", "c5"],
  },
  {
    id: "bishop",
    label: "Bishop",
    glyph: "bishop",
    tag: "Long diagonal sniper",
    summary: "Slides any number of open squares diagonally. Each bishop stays on its starting square color forever.",
    tip: "Pair both bishops on open diagonals to slice across the board.",
    fen: "4k3/8/8/8/3B4/8/8/4K3 w - - 0 1",
    origin: ["d4"],
    targets: ["a1", "b2", "c3", "e5", "f6", "g7", "h8", "a7", "b6", "c5", "e3", "f2", "g1"],
  },
  {
    id: "rook",
    label: "Rook",
    glyph: "rook",
    tag: "Files & ranks · 5 pts",
    summary: "Slides horizontally or vertically across open ranks and files. Essential for controlling the 7th rank and endgames.",
    tip: "Put rooks behind passed pawns and on open files.",
    fen: "4k3/8/8/8/3R4/8/8/4K3 w - - 0 1",
    origin: ["d4"],
    targets: ["d1", "d2", "d3", "d5", "d6", "d7", "d8", "a4", "b4", "c4", "e4", "f4", "g4", "h4"],
  },
  {
    id: "queen",
    label: "Queen",
    glyph: "queen",
    tag: "Rook + Bishop · 9 pts",
    summary: "Combines rook and bishop movement in every straight and diagonal direction.",
    tip: "Avoid bringing the queen out too early when minor pieces can harass her.",
    fen: "4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1",
    origin: ["d4"],
    targets: ["d1", "d2", "d3", "d5", "d6", "d7", "d8", "a4", "b4", "c4", "e4", "f4", "g4", "h4", "a1", "b2", "c3", "e5", "f6", "g7", "h8", "a7", "b6", "c5", "e3", "f2", "g1"],
  },
  {
    id: "pawn",
    label: "Pawn",
    glyph: "pawn",
    tag: "Promotes on 8th rank",
    summary: "Advances 1 square forward (or 2 from its starting rank) and captures 1 square diagonally forward.",
    tip: "Reaching the 8th rank promotes a pawn into a Queen, Rook, Bishop, or Knight.",
    fen: "4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1",
    origin: ["e4"],
    targets: ["e5"],
    captures: ["d5"],
  },
  {
    id: "king",
    label: "King",
    glyph: "king",
    tag: "Must stay safe",
    summary: "Steps 1 square in any direction, but can never move onto an attacked square.",
    tip: "Tuck your king away early, then activate it toward the center in the endgame.",
    fen: "4k3/8/8/8/4K3/8/8/8 w - - 0 1",
    origin: ["e4"],
    targets: ["d5", "e5", "f5", "d4", "f4", "d3", "e3", "f3"],
  },
  {
    id: "castling",
    label: "Castling",
    glyph: "rook",
    tag: "King + Rook in 1 move",
    summary: "King moves 2 squares toward a rook (g1 or c1), and the rook hops over to f1 or d1 when neither has moved.",
    tip: "Cannot castle out of check, through check, or into check.",
    fen: "4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1",
    origin: ["e1", "h1", "a1"],
    targets: ["g1", "f1", "c1", "d1"],
  },
  {
    id: "en-passant",
    label: "En Passant",
    glyph: "pawn",
    tag: "Immediate reply only",
    summary: "If Black plays d7–d5 beside White's e5 pawn, White may capture diagonally onto d6 on the very next turn.",
    tip: "Miss the immediate reply and the en passant option disappears.",
    fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1",
    origin: ["e5"],
    targets: ["d6"],
    captures: ["d5"],
  },
];

export function PieceMovementExplorer() {
  const [selectedId, setSelectedId] = useState<string>("knight");
  const current = PIECE_DEMOS.find((item) => item.id === selectedId) ?? PIECE_DEMOS[0];

  const squareStyles: Record<string, CSSProperties> = {};
  for (const sq of current.origin) {
    squareStyles[sq] = { backgroundColor: "rgba(34, 165, 89, 0.28)" };
  }
  for (const sq of current.targets) {
    squareStyles[sq] = { backgroundColor: "rgba(200, 255, 61, 0.36)" };
  }
  for (const sq of current.captures ?? []) {
    squareStyles[sq] = { boxShadow: "inset 0 0 0 2px rgba(255, 77, 79, 0.72)", backgroundColor: "rgba(255, 77, 79, 0.16)" };
  }

  return (
    <Card data-interactive-workspace className="bento-canopy relative mb-6 overflow-hidden border border-line">
      <div className="relative z-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="accent" icon="strategy">Interactive 8×8 Board</Badge>
            <span className="affect-status-chip">{current.tag}</span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap" role="group" aria-label="Select a chess piece or special rule">
            {PIECE_DEMOS.map((piece) => {
              const active = piece.id === current.id;
              return (
                <button
                  key={piece.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(piece.id)}
                  className={`inline-flex min-h-11 flex-col items-center justify-center gap-1 rounded-control border px-1.5 py-1.5 text-overline font-semibold transition-colors cursor-pointer sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-3 sm:text-caption ${
                    active
                      ? "border-mint-border bg-mint-tint text-fg-win"
                      : "border-line bg-inset text-fg-muted hover:text-fg"
                  }`}
                >
                  <ChessPieceIcon piece={piece.glyph} className="size-4 shrink-0" />
                  <span className="truncate max-w-full">
                    {piece.id === "en-passant" ? (
                      <>
                        <span className="sm:hidden">Passant</span>
                        <span className="hidden sm:inline">{piece.label}</span>
                      </>
                    ) : (
                      piece.label
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <BlurCrossfade contentKey={current.id}>
            <div className="rounded-media border border-line bg-inset p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-title font-semibold text-fg">{current.label}</h3>
                <span className="affect-status-chip affect-status-chip--active">
                  {current.targets.length} legal {current.targets.length === 1 ? "square" : "squares"}
                </span>
              </div>
              <p className="text-body-sm text-fg-muted">{current.summary}</p>
              <p className="text-caption font-medium text-fg pt-1 border-t border-line">{current.tip}</p>
            </div>
          </BlurCrossfade>
        </div>

        <div className="mx-auto w-full max-w-[20rem] space-y-2.5">
          <FogBoard
            key={current.id}
            position={current.fen}
            label={`${current.label} legal move highlights`}
            showNotation
            squareStyles={squareStyles}
          />
          <div className="flex flex-wrap items-center justify-center gap-3 text-caption text-fg-muted" aria-hidden="true">
            <span className="inline-flex items-center gap-1.5">
              <i className="size-2.5 rounded-full bg-win-fill" />
              Origin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="size-2.5 rounded-full bg-volt border border-line" />
              Legal square
            </span>
            {current.captures && current.captures.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <i className="size-2.5 rounded-full bg-loss-fill" />
                Capture
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
