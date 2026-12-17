"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/Card";
import { useMemo, useState, useRef, useEffect } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { CANVAS_TEMPLATES } from "./templates";
import type { CanvasTemplate } from "./types";
import { exportCanvasPng, renderCanvas, getBotCommand } from "./engine";

const CATEGORIES = ["All", ...new Set(CANVAS_TEMPLATES.map((template) => template.category))];

function TemplatePreview({ template }: { template: CanvasTemplate }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let cancelled = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      document.fonts.ready
        .then(() => {
          if (!cancelled) return renderCanvas(target, template, "square", { thumbnail: true });
        })
        .then(() => { if (!cancelled) setState("ready"); })
        .catch(() => { if (!cancelled) setState("failed"); });
    }, { rootMargin: "240px" });
    observer.observe(target);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [template]);

  return (
    <div className="relative aspect-square overflow-hidden rounded-media border border-line bg-inset" aria-busy={state === "loading"}>
      <canvas
        ref={canvas}
        width={540}
        height={540}
        className="block h-full w-full"
        role="img"
        aria-label={`${template.tag}. ${template.headline}. ${template.body}. ${template.cta}`}
      />
      {state === "loading" && <Skeleton shape="media" className="absolute! inset-0" />}
      {state === "failed" && (
        <p className="absolute inset-0 grid place-items-center bg-inset p-4 text-center text-caption">
          Preview unavailable. Open the editor to retry
        </p>
      )}
    </div>
  );
}

export function CanvasLibrary({
  onSelectTemplate,
}: {
  onSelectTemplate?: (id: string) => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [failure, setFailure] = useState<{id: string; message: string} | null>(null);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const filteredTemplates = useMemo(() => {
    return CANVAS_TEMPLATES.filter((tmpl) => {
      const matchesCategory =
        selectedCategory === "All" || tmpl.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        tmpl.name.toLowerCase().includes(q) ||
        tmpl.headline.toLowerCase().includes(q) ||
        tmpl.body.toLowerCase().includes(q) ||
        tmpl.tag.toLowerCase().includes(q) ||
        tmpl.purpose.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  async function handleQuickExport(template: CanvasTemplate) {
    try {
      setFailure(null);
      setExportingId(template.id);
      const offscreenCanvas = document.createElement("canvas");
      await renderCanvas(offscreenCanvas, template, "square");
      const filename = `web3chess-${template.id}-square.png`;
      await exportCanvasPng(offscreenCanvas, filename);
    } catch {
      setFailure({ id: template.id, message: "PNG export failed. Try again or open the editor" });
    } finally {
      setExportingId(null);
    }
  }

  async function handleCopyCommand(template: CanvasTemplate) {
    try {
      const cmd = getBotCommand(template);
      await navigator.clipboard.writeText(cmd);
      clearTimeout(copyTimer.current);
      setFailure(null);
      setCopiedId(template.id);
      copyTimer.current = setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setFailure({ id: template.id, message: "Copy unavailable. Open the editor and select Caption to copy manually" });
    }
  }

  function handleOpenStudio(id: string) {
    if (onSelectTemplate) {
      onSelectTemplate(id);
    }
    const studioEl = document.getElementById("studio");
    if (studioEl) {
      studioEl.focus({ preventScroll: true });
      studioEl.scrollIntoView({ behavior: "auto" });
    }
  }

  return (
    <section id="templates" className="w-full flex flex-col gap-6" aria-labelledby="library-heading">
      {/* ── HEADER & SEARCH / FILTER ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <span className="eyebrow text-fg-muted">TEMPLATES DIRECTORY</span>
          <h2 id="library-heading" className="editorial-title mt-2 text-fg">
            Social Canvas Templates
          </h2>
          <p className="text-body-sm text-fg-muted max-w-[54ch] mt-1">
            Browse {CANVAS_TEMPLATES.length} ready-to-customize layouts formatted for Telegram posts, X cards, and vertical stories.
          </p>
        </div>

        {/* Search Input */}
        <div className="w-full md:w-72">
          <Input
            ref={search}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates or hooks..."
            className="w-full text-body"
            aria-label="Search templates"
          />
        </div>
      </div>

      {/* ── CATEGORY PILLS ── */}
      <label className="grid gap-2 text-caption font-semibold lg:hidden">
        Template category
        <Select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}>
          {CATEGORIES.map((cat) => <option key={cat}>{cat}</option>)}
        </Select>
      </label>
      <div role="group" aria-label="Template category" className="hidden flex-wrap items-center gap-2 lg:flex">
        {CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-11 px-3.5 py-1.5 text-caption font-semibold rounded-control transition-colors ${
                isSelected
                  ? "bg-inverse text-fg-inverse"
                  : "bg-surface hover:bg-wash text-fg-muted hover:text-fg border border-line"
              }`}
              aria-pressed={isSelected}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* ── TEMPLATES GRID ── */}
      <p className="text-caption text-fg-muted" role="status">
        {filteredTemplates.length} {filteredTemplates.length === 1 ? "template" : "templates"}
      </p>
      {filteredTemplates.length === 0 ? (
        <Card className="text-center flex flex-col items-center gap-3">
          <p className="text-lead font-medium text-fg">No matching templates found</p>
          <p className="text-caption text-fg-muted">
            Try searching for another keyword or reset the category filter.
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setSelectedCategory("All");
              search.current?.focus();
              setSearchQuery("");
            }}
          >
            Reset filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => {
            const isCopied = copiedId === template.id;
            const isExporting = exportingId === template.id;

            return (
              <article
                key={template.id}
                className="site-card flex min-w-0 flex-col gap-4 bg-surface"
              >
                {/* Top Meta Line */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-overline text-fg-muted font-bold">
                      TEMPLATE {template.number}
                    </span>
                    <span className="tag text-overline py-0.5">
                      {template.category}
                    </span>
                  </div>

                  <h3 className="text-title font-bold text-fg">
                    {template.name}
                  </h3>

                  <p className="text-caption text-fg-muted">
                    {template.purpose}
                  </p>
                </div>

                <TemplatePreview template={template} />

                {/* Proof Items List */}
                <ul className="flex flex-col gap-1 text-caption text-fg-muted border-t border-line pt-3">
                  {template.proof.map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span aria-hidden="true" className="text-fg-muted font-bold">•</span>
                      <span className="min-w-0">{item}</span>
                    </li>
                  ))}
                </ul>

                {failure?.id === template.id && <p role="alert" className="text-caption">{failure.message}</p>}
                {/* Card Actions */}
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-3 border-t border-line">
                  <button
                    type="button"
                    onClick={() => handleOpenStudio(template.id)}
                    className="flex-1 min-h-11 py-2.5 px-3 rounded-control bg-inverse text-fg-inverse hover:opacity-90 font-semibold text-caption text-center transition-opacity"
                  >
                    Edit in Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickExport(template)}
                    disabled={exportingId !== null}
                    className="min-h-11 py-2.5 px-3 rounded-control bg-wash hover:bg-wash/80 border border-line text-fg text-caption font-semibold transition-colors"
                    title="Quick download 1:1 PNG"
                  >
                    {isExporting ? "Saving..." : "PNG"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyCommand(template)}
                    className="min-h-11 py-2.5 px-3 rounded-control bg-wash hover:bg-wash/80 border border-line text-fg text-caption font-semibold transition-colors"
                    title="Copy bot command"
                  >
                    {isCopied ? "Copied" : "Cmd"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
