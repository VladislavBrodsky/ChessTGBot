import { ICON_PATHS, type IconName } from "@/icons/generated";
import { ART_LIBRARY, type ArtKind, type ArtLayer, type CreativeProject } from "./model";

const palette = {
  canvas: "#E5E5E5",
  paper: "#FFFFFF",
  ink: "#0A0A0A",
  mint: "#D1FFCA",
  muted: "#444444",
  mutedOnInk: "#C6C6C6",
  line: "#C9C9C9",
};

const TITLE_FAMILY = '"Barlow Condensed", "Arial Narrow", sans-serif';
const BODY_FAMILY = '"Onest", sans-serif';

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function image(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error(`Could not load ${src}`));
    element.src = src;
  });
  imageCache.set(src, promise);
  promise.catch(() => imageCache.delete(src));
  return promise;
}

function iconImage(name: IconName, color: string): Promise<HTMLImageElement> {
  const path = ICON_PATHS[name];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="${color}">${path}</svg>`;
  return image(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
}

function cleanLabel(value: string): string {
  return value.trim().replace(/[.\s]+$/, "");
}

function fitSingleLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, initial: number, min: number, family: string, weight = 500) {
  let size = initial;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 1;
  } while (size >= min);
  return min;
}

interface Word { text: string; accent: boolean }
interface Title { lines: Word[][]; fontSize: number; overflow: boolean }

/** `*word*` marks an accent run, as in the board templates: mint on ink, a mint marker on light surfaces. */
function parseWords(line: string): Word[] {
  const words: Word[] = [];
  let accent = false;
  for (const chunk of line.split(/(\*)/)) {
    if (chunk === "*") { accent = !accent; continue; }
    for (const word of chunk.split(/\s+/)) if (word) words.push({ text: word, accent });
  }
  return words;
}

const joinWords = (words: Word[]) => words.map((word) => word.text).join(" ");

function wrapTitle(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, initialSize: number, minSize: number, maxLines = 3): Title {
  const source = cleanLabel(text).split("\n").flatMap((line) => line.trim() ? [parseWords(line.trim())] : []);
  for (let fontSize = initialSize; fontSize >= minSize; fontSize -= 2) {
    ctx.font = `700 ${fontSize}px ${TITLE_FAMILY}`;
    const lines: Word[][] = [];
    for (const sourceLine of source) {
      let current: Word[] = [];
      for (const word of sourceLine) {
        const next = [...current, word];
        if (current.length && ctx.measureText(joinWords(next)).width > maxWidth) {
          lines.push(current);
          current = [word];
        } else current = next;
      }
      if (current.length) lines.push(current);
    }
    if (lines.length <= maxLines && lines.every((line) => ctx.measureText(joinWords(line)).width <= maxWidth)) {
      return { lines, fontSize, overflow: false };
    }
  }
  ctx.font = `700 ${minSize}px ${TITLE_FAMILY}`;
  return { lines: source.slice(0, maxLines), fontSize: minSize, overflow: true };
}

/** Draws a wrapped title and returns its height. */
function drawTitle(ctx: CanvasRenderingContext2D, title: Title, x: number, y: number, ink: boolean, fg: string) {
  const size = title.fontSize;
  ctx.font = `700 ${size}px ${TITLE_FAMILY}`;
  ctx.textBaseline = "top";
  const lineHeight = size * 0.91;
  const space = ctx.measureText(" ").width;
  title.lines.forEach((words, index) => {
    const top = y + index * lineHeight;
    const groups: Word[] = [];
    for (const word of words) {
      const last = groups[groups.length - 1];
      if (last && last.accent === word.accent) last.text += ` ${word.text}`;
      else groups.push({ ...word });
    }
    let cursor = x;
    for (const group of groups) {
      const width = ctx.measureText(group.text).width;
      if (group.accent && !ink) roundRect(ctx, cursor - size * 0.06, top + size * 0.01, width + size * 0.12, size * 0.84, size * 0.08, palette.mint);
      ctx.fillStyle = group.accent && ink ? palette.mint : fg;
      ctx.fillText(group.text, cursor, top);
      cursor += width + space;
    }
  });
  return title.lines.length * lineHeight;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, fill: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokeRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, stroke: string, lineWidth: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function artBounds(project: CreativeProject, layer: ArtLayer) {
  const size = layer.size * project.width;
  return { x: layer.x * project.width - size / 2, y: layer.y * project.height - size / 2, size };
}

export interface RenderResult {
  canvas: HTMLCanvasElement;
  warnings: string[];
}

interface Frame {
  ctx: CanvasRenderingContext2D;
  project: CreativeProject;
  w: number;
  h: number;
  unit: number;
  isWide: boolean;
  isStory: boolean;
  ink: boolean;
  fg: string;
  muted: string;
  padX: number;
  padTop: number;
  padBottom: number;
  safeWidth: number;
  warnings: string[];
  selectedId?: string;
}

async function drawLogo(f: Frame, x: number, y: number, scale = 1) {
  // Use the shipped vector wordmark rather than recreating the letterforms.
  try {
    const logo = await image("/brand/w3chess-logo.svg");
    f.ctx.save();
    if (f.ink) f.ctx.filter = "invert(1)";
    f.ctx.drawImage(logo, x, y, 150 * f.unit * scale, 78 * f.unit * scale);
    f.ctx.restore();
  } catch {
    f.warnings.push("Brand mark could not load");
  }
}

function drawTag(f: Frame, align: "left" | "right") {
  const { ctx, unit, padX, padTop, safeWidth } = f;
  const tag = cleanLabel(f.project.tag);
  if (!tag) return;
  const tagSize = fitSingleLine(ctx, tag, safeWidth * 0.34 - 34 * unit, 22 * unit, 14 * unit, BODY_FAMILY, 600);
  const tagWidth = Math.min(safeWidth * 0.38, ctx.measureText(tag).width + 40 * unit);
  const tagX = align === "right" ? padX + safeWidth - tagWidth : padX;
  roundRect(ctx, tagX, padTop + 7 * unit, tagWidth, 43 * unit, 10 * unit, palette.mint);
  ctx.fillStyle = palette.ink;
  ctx.textBaseline = "middle";
  ctx.font = `600 ${tagSize}px ${BODY_FAMILY}`;
  ctx.fillText(tag, tagX + 19 * unit, padTop + 29 * unit, tagWidth - 35 * unit);
}

async function drawLayers(f: Frame) {
  const { ctx, project, w, h, unit, ink } = f;
  for (const layer of project.layers) {
    const asset = ART_LIBRARY.find((item) => item.kind === layer.kind);
    if (!asset) continue;
    try {
      const art = await image(asset.src);
      const { size } = artBounds(project, layer);
      ctx.save();
      ctx.translate(layer.x * w, layer.y * h);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      ctx.drawImage(art, -size / 2, -size / 2, size, size);
      if (f.selectedId === layer.id) {
        ctx.setLineDash([10 * unit, 8 * unit]);
        ctx.strokeStyle = ink ? palette.mint : palette.ink;
        ctx.lineWidth = 2 * unit;
        ctx.strokeRect(-size / 2, -size / 2, size, size);
      }
      ctx.restore();
    } catch {
      f.warnings.push(`${asset.label} artwork could not load`);
    }
  }
}

function drawSubtitle(f: Frame, x: number, y: number, width: number) {
  const { ctx, unit } = f;
  const subtitle = cleanLabel(f.project.subtitle);
  const size = fitSingleLine(ctx, subtitle, width, 30 * unit, 19 * unit, BODY_FAMILY, 500);
  ctx.fillStyle = f.muted;
  ctx.textBaseline = "top";
  ctx.font = `500 ${size}px ${BODY_FAMILY}`;
  ctx.fillText(subtitle, x, y, width);
  if (ctx.measureText(subtitle).width > width) f.warnings.push("Subtitle is too long for this size. Shorten it before export.");
  return size;
}

/** The action row. "bar" is the classic rounded bar; "pill" is the round, segmented call to action. */
async function drawAction(f: Frame, x: number, y: number, width: number, style: "bar" | "pill") {
  const { ctx, unit, ink } = f;
  const height = 78 * unit;
  const pill = style === "pill";
  roundRect(ctx, x, y, width, height, pill ? height / 2 : 14 * unit, ink ? palette.mint : palette.ink);
  let textX = x + 23 * unit;
  if (pill) {
    const dot = height - 16 * unit;
    roundRect(ctx, x + 8 * unit, y + 8 * unit, dot, dot, dot / 2, ink ? palette.ink : palette.mint);
    try {
      const arrow = await iconImage("arrow-up-right", ink ? palette.mint : palette.ink);
      ctx.drawImage(arrow, x + 8 * unit + dot * 0.27, y + 8 * unit + dot * 0.27, dot * 0.46, dot * 0.46);
    } catch { /* The label still reads without the arrow. */ }
    textX = x + dot + 26 * unit;
  }
  const chipWidth = Math.min(width * (pill ? 0.34 : 0.37), (pill ? 230 : 270) * unit);
  const chipX = x + width - chipWidth - 10 * unit;
  roundRect(ctx, chipX, y + 9 * unit, chipWidth, height - 18 * unit, pill ? (height - 18 * unit) / 2 : 9 * unit, ink ? palette.paper : palette.mint);
  const cta = cleanLabel(f.project.cta);
  const ctaWidth = chipX - textX - 14 * unit;
  const ctaSize = fitSingleLine(ctx, cta, ctaWidth, 29 * unit, 17 * unit, BODY_FAMILY, 600);
  ctx.fillStyle = ink ? palette.ink : palette.paper;
  ctx.textBaseline = "middle";
  ctx.font = `600 ${ctaSize}px ${BODY_FAMILY}`;
  ctx.fillText(cta, textX, y + height / 2, ctaWidth);
  if (ctx.measureText(cta).width > ctaWidth) f.warnings.push("Action label is too long for this size.");
  const url = cleanLabel(f.project.urlLabel);
  const urlWidth = chipWidth - (pill ? 28 : 49) * unit;
  const urlSize = fitSingleLine(ctx, url, urlWidth, 20 * unit, 13 * unit, BODY_FAMILY, 600);
  ctx.fillStyle = palette.ink;
  ctx.font = `600 ${urlSize}px ${BODY_FAMILY}`;
  if (pill) {
    ctx.textAlign = "center";
    ctx.fillText(url, chipX + chipWidth / 2, y + height / 2, urlWidth);
    ctx.textAlign = "left";
  } else {
    ctx.fillText(url, chipX + 12 * unit, y + height / 2, urlWidth);
    try {
      const arrow = await iconImage("arrow-up-right", palette.ink);
      ctx.drawImage(arrow, chipX + chipWidth - 34 * unit, y + 25 * unit, 25 * unit, 25 * unit);
    } catch { /* The URL remains visible if the icon cannot load. */ }
  }
  if (ctx.measureText(url).width > urlWidth) f.warnings.push("URL label is too long for this size.");
  return height;
}

function drawNote(f: Frame, x: number, y: number, width: number) {
  const { ctx, unit } = f;
  const note = cleanLabel(f.project.note);
  const size = fitSingleLine(ctx, note, width, 18 * unit, 13 * unit, BODY_FAMILY, 500);
  ctx.fillStyle = f.muted;
  ctx.textBaseline = "top";
  ctx.font = `500 ${size}px ${BODY_FAMILY}`;
  ctx.fillText(note, x, y, width);
  if (ctx.measureText(note).width > width) f.warnings.push("Footer note is too long for this size.");
}

function drawGlow(f: Frame, cx: number, cy: number, radius: number, strength = 0.16) {
  const gradient = f.ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  gradient.addColorStop(0, `rgba(209, 255, 202, ${strength})`);
  gradient.addColorStop(1, "rgba(209, 255, 202, 0)");
  f.ctx.fillStyle = gradient;
  f.ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

async function renderClassic(f: Frame) {
  const { ctx, project, h, unit, isWide, isStory, ink, fg, padX, padTop, padBottom, safeWidth } = f;
  await drawLogo(f, padX, padTop);
  drawTag(f, "right");

  const titleWidth = isWide ? safeWidth * 0.57 : safeWidth;
  const titleY = padTop + 120 * unit;
  const title = wrapTitle(ctx, project.title.toUpperCase(), titleWidth, (isStory ? 124 : 112) * unit, 56 * unit);
  if (title.overflow) f.warnings.push("Headline is too long for this size. Shorten it before export.");
  const titleHeight = drawTitle(ctx, title, padX, titleY, ink, fg);

  // Social presets place artwork in the right half of the canvas. Constrain the
  // supporting line to the copy column so it cannot disappear beneath that art.
  const subtitleY = titleY + titleHeight + 22 * unit;
  const subtitleWidth = project.layers.length && !isWide ? safeWidth * 0.52 : titleWidth;
  const subtitleSize = drawSubtitle(f, padX, subtitleY, subtitleWidth);

  const actionY = h - padBottom - 118 * unit;
  const proofY = isWide ? h * 0.58 : isStory ? h * 0.67 : Math.max(h * 0.62, subtitleY + subtitleSize + 44 * unit);

  // On square/portrait classic layouts, keep default right-hand artwork clearly below
  // the headline + subtitle band so multi-line titles never collide with 3D sculptures.
  const savedLayers = f.project.layers;
  if (!isWide && savedLayers.length === 1 && savedLayers[0].id === "art-1") {
    const layer = savedLayers[0];
    const minTop = subtitleY + subtitleSize + (isStory ? 34 : 18) * unit;
    const maxBottom = actionY - 18 * unit;
    const bandH = Math.max(180 * unit, maxBottom - minTop);
    const maxArtPx = Math.min(layer.size * f.w, bandH * 1.06, f.w * 0.44);
    const adjustedY = (minTop + Math.min(maxBottom, minTop + bandH) - maxArtPx * 0.02) / 2 / f.h;
    const finalY = Math.max(layer.y, adjustedY);
    f.project = {
      ...f.project,
      layers: [{ ...layer, y: Math.min(0.76, finalY), size: maxArtPx / f.w }],
    };
  }
  await drawLayers(f);
  f.project = { ...f.project, layers: savedLayers };

  const proofWidth = isWide ? safeWidth * 0.52 : safeWidth * 0.47;
  const proofStep = (isStory ? 58 : 52) * unit;
  for (let index = 0; index < 3; index++) {
    const line = cleanLabel(project.proofs[index]);
    if (!line) continue;
    const rowY = proofY + index * proofStep;
    try {
      const icon = await iconImage(project.proofIcons[index], fg);
      ctx.drawImage(icon, padX, rowY + 3 * unit, 27 * unit, 27 * unit);
    } catch { /* The text remains readable if an icon fails. */ }
    const available = proofWidth - 43 * unit;
    const size = fitSingleLine(ctx, line, available, 23 * unit, 15 * unit, BODY_FAMILY, 600);
    ctx.fillStyle = fg;
    ctx.textBaseline = "top";
    ctx.font = `600 ${size}px ${BODY_FAMILY}`;
    ctx.fillText(line, padX + 42 * unit, rowY, available);
    if (ctx.measureText(line).width > available) f.warnings.push(`Proof ${index + 1} is too long for this size.`);
    if (index < 2) {
      ctx.fillStyle = ink ? palette.muted : palette.line;
      ctx.fillRect(padX, rowY + proofStep - 8 * unit, proofWidth, unit);
    }
  }

  const actionWidth = isWide ? safeWidth * 0.58 : safeWidth;
  const actionHeight = await drawAction(f, padX, actionY, actionWidth, "bar");
  drawNote(f, padX, actionY + actionHeight + 19 * unit, actionWidth);
}

async function renderStat(f: Frame) {
  const { ctx, project, w, h, unit, isWide, isStory, ink, fg, padX, padTop, padBottom, safeWidth } = f;
  if (ink) drawGlow(f, w * 0.78, h * 0.62, Math.max(w, h) * 0.55, 0.12);
  drawTag(f, "left");
  // Art sits behind the copy so the figure always reads on top.
  await drawLayers(f);

  const footerTop = h - padBottom - 96 * unit;
  const colWidth = isWide ? safeWidth * 0.58 : safeWidth;
  const copyWidth = project.layers.length && !isWide ? safeWidth * 0.56 : colWidth * 0.86;
  const statTop = padTop + (isStory ? 150 : 110) * unit;
  const stat = cleanLabel(project.stat);
  if (!stat) f.warnings.push("The big number layout needs a figure. Add one before export.");
  const budget = (footerTop - statTop) * (isStory ? 0.34 : 0.4);
  let size = (isStory ? 440 : isWide ? 400 : 380) * unit;
  let metrics: TextMetrics;
  ctx.textBaseline = "alphabetic";  // measure and draw against the same baseline
  for (;;) {
    ctx.font = `700 ${size}px ${TITLE_FAMILY}`;
    metrics = ctx.measureText(stat || "0");
    const height = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    if ((metrics.width <= colWidth && height <= budget) || size <= 96 * unit) break;
    size -= 4 * unit;
  }
  ctx.fillStyle = ink ? palette.mint : palette.ink;
  ctx.fillText(stat, padX + metrics.actualBoundingBoxLeft, statTop + metrics.actualBoundingBoxAscent);
  let y = statTop + metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent + 30 * unit;

  const label = cleanLabel(project.statLabel);
  if (label) {
    const labelSize = fitSingleLine(ctx, label, colWidth, 40 * unit, 22 * unit, BODY_FAMILY, 600);
    ctx.fillStyle = fg;
    ctx.textBaseline = "top";
    ctx.font = `600 ${labelSize}px ${BODY_FAMILY}`;
    ctx.fillText(label, padX, y, colWidth);
    if (ctx.measureText(label).width > colWidth) f.warnings.push("The figure's label is too long for this size.");
    y += labelSize * 1.2 + 26 * unit;
  }
  ctx.fillStyle = ink ? palette.muted : palette.line;
  ctx.fillRect(padX, y, copyWidth, 2 * unit);
  y += 34 * unit;

  const title = wrapTitle(ctx, project.title.toUpperCase(), copyWidth, (isStory ? 92 : 78) * unit, 44 * unit);
  if (title.overflow) f.warnings.push("Headline is too long for this size. Shorten it before export.");
  y += drawTitle(ctx, title, padX, y, ink, fg) + 18 * unit;
  y += drawSubtitle(f, padX, y, copyWidth);
  if (y > footerTop - 16 * unit) f.warnings.push("Copy is too long for the big number layout. Shorten the title or subtitle.");

  await drawLogo(f, padX, footerTop, 1);
  const actionWidth = Math.min(safeWidth - 190 * unit, isWide ? safeWidth * 0.42 : safeWidth * 0.64);
  const actionHeight = await drawAction(f, padX + safeWidth - actionWidth, footerTop, actionWidth, "pill");
  drawNote(f, padX, footerTop + actionHeight + 16 * unit, safeWidth);
}

function drawPlayerRow(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, sw: number, you: boolean) {
  const r = sw * 0.045;
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, 0, Math.PI * 2);
  ctx.fillStyle = you ? palette.mint : "rgba(255, 255, 255, 0.24)";
  ctx.fill();
  roundRect(ctx, x + 2 * r + sw * 0.04, y + r - sw * 0.018, width * 0.36, sw * 0.036, sw * 0.018, "rgba(255, 255, 255, 0.22)");
  const clockWidth = sw * 0.25, clockHeight = sw * 0.095;
  roundRect(ctx, x + width - clockWidth, y + r - clockHeight / 2, clockWidth, clockHeight, clockHeight * 0.3,
    you ? palette.mint : "rgba(255, 255, 255, 0.10)");
  ctx.fillStyle = you ? palette.ink : "#F2F2F2";
  ctx.font = `600 ${clockHeight * 0.56}px ${BODY_FAMILY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("3:00", x + width - clockWidth / 2, y + r);
  ctx.textAlign = "left";
}

/** A phone showing a Mini App game screen: two clocks, the chosen artwork as the board card, and a Play button.
 * It shows no chess position, so nothing in it needs the exact board renderer. */
async function drawPhone(f: Frame, x: number, y: number, pw: number, ph: number, art: ArtKind) {
  const { ctx, unit } = f;
  const radius = pw * 0.17;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.38)";
  ctx.shadowBlur = 60 * unit;
  ctx.shadowOffsetY = 26 * unit;
  roundRect(ctx, x, y, pw, ph, radius, "#161616");
  ctx.restore();
  strokeRoundRect(ctx, x + unit, y + unit, pw - 2 * unit, ph - 2 * unit, radius, "rgba(255, 255, 255, 0.16)", 2 * unit);

  const inset = pw * 0.04;
  const sx = x + inset, sy = y + inset, sw = pw - 2 * inset, sh = ph - 2 * inset;
  const screenRadius = radius - inset;
  roundRect(ctx, sx, sy, sw, sh, screenRadius, "#0C0C0C");
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, screenRadius);
  ctx.clip();
  roundRect(ctx, sx + sw * 0.35, sy + sw * 0.045, sw * 0.3, sw * 0.085, sw * 0.0425, "#000000");

  const pad = sw * 0.07, inner = sw - 2 * pad;
  let cy = sy + sw * 0.22;
  try {
    const logo = await image("/brand/w3chess-logo.svg");
    ctx.save();
    ctx.filter = "invert(1)";
    ctx.drawImage(logo, sx + pad, cy, sw * 0.3, sw * 0.156);
    ctx.restore();
  } catch { /* The screen still reads without the mark. */ }
  cy += sw * 0.24;
  drawPlayerRow(ctx, sx + pad, cy, inner, sw, false);
  cy += sw * 0.15;

  const cardHeight = Math.min(inner, sh - (cy - sy) - sw * 0.6);
  roundRect(ctx, sx + pad, cy, inner, cardHeight, sw * 0.06, "#141914");
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(sx + pad, cy, inner, cardHeight, sw * 0.06);
  ctx.clip();
  const square = inner / 8;
  ctx.fillStyle = "rgba(209, 255, 202, 0.09)";
  for (let row = 0; row * square < cardHeight; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 0) ctx.fillRect(sx + pad + col * square, cy + row * square, square, square);
    }
  }
  const asset = ART_LIBRARY.find((item) => item.kind === art);
  if (asset) {
    try {
      const artwork = await image(asset.src);
      const size = Math.min(inner, cardHeight) * 1.02;
      ctx.drawImage(artwork, sx + pad + (inner - size) / 2, cy + (cardHeight - size) / 2, size, size);
    } catch {
      f.warnings.push(`${asset.label} artwork could not load`);
    }
  }
  ctx.restore();
  cy += cardHeight + sw * 0.05;
  drawPlayerRow(ctx, sx + pad, cy, inner, sw, true);
  cy += sw * 0.15;

  const buttonHeight = sw * 0.15;
  roundRect(ctx, sx + pad, cy, inner, buttonHeight, buttonHeight / 2, palette.mint);
  ctx.fillStyle = palette.ink;
  ctx.font = `700 ${buttonHeight * 0.42}px ${BODY_FAMILY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Play", sx + sw / 2, cy + buttonHeight / 2);
  ctx.textAlign = "left";
  ctx.restore();
}

async function renderSpotlight(f: Frame) {
  const { ctx, project, h, unit, isWide, isStory, ink, fg, padX, padTop, padBottom, safeWidth } = f;
  await drawLogo(f, padX, padTop);
  drawTag(f, "right");

  const leftCol = isWide ? safeWidth * 0.5 : safeWidth * 0.54;
  const titleY = padTop + 120 * unit;
  const title = wrapTitle(ctx, project.title.toUpperCase(), leftCol, (isStory ? 112 : isWide ? 104 : 94) * unit, 48 * unit);
  if (title.overflow) f.warnings.push("Headline is too long for this size. Shorten it before export.");
  const titleHeight = drawTitle(ctx, title, padX, titleY, ink, fg);
  const subtitleY = titleY + titleHeight + 22 * unit;
  const subtitleSize = drawSubtitle(f, padX, subtitleY, leftCol);

  const actionY = h - padBottom - 118 * unit;
  const cardHeight = (isStory ? 76 : 66) * unit;
  const gap = (isStory ? 18 : 14) * unit;
  let cardY = subtitleY + subtitleSize + (isStory ? 60 : 38) * unit;
  for (let index = 0; index < 3; index++) {
    const line = cleanLabel(project.proofs[index]);
    if (!line) continue;
    // Glass cards: a translucent surface with a hairline edge, after the reference UI fragments.
    roundRect(ctx, padX, cardY, leftCol, cardHeight, 18 * unit, ink ? "rgba(255, 255, 255, 0.07)" : "rgba(255, 255, 255, 0.72)");
    strokeRoundRect(ctx, padX, cardY, leftCol, cardHeight, 18 * unit, ink ? "rgba(209, 255, 202, 0.30)" : palette.line, 1.5 * unit);
    const tile = 42 * unit;
    roundRect(ctx, padX + 12 * unit, cardY + (cardHeight - tile) / 2, tile, tile, 11 * unit, palette.mint);
    try {
      const icon = await iconImage(project.proofIcons[index], palette.ink);
      ctx.drawImage(icon, padX + 12 * unit + tile * 0.21, cardY + (cardHeight - tile) / 2 + tile * 0.21, tile * 0.58, tile * 0.58);
    } catch { /* The text remains readable if an icon fails. */ }
    const available = leftCol - 86 * unit;
    const size = fitSingleLine(ctx, line, available, 23 * unit, 15 * unit, BODY_FAMILY, 600);
    ctx.fillStyle = fg;
    ctx.textBaseline = "middle";
    ctx.font = `600 ${size}px ${BODY_FAMILY}`;
    ctx.fillText(line, padX + 70 * unit, cardY + cardHeight / 2, available);
    if (ctx.measureText(line).width > available) f.warnings.push(`Proof ${index + 1} is too long for this size.`);
    cardY += cardHeight + gap;
  }
  if (cardY - gap > actionY - 20 * unit) f.warnings.push("Copy is too long for the phone layout. Shorten the title or proofs.");

  const rightX = padX + leftCol + 40 * unit;
  const rightWidth = padX + safeWidth - rightX;
  const regionTop = padTop + 92 * unit;
  const regionHeight = actionY - 40 * unit - regionTop;
  const phoneHeight = Math.min(regionHeight, rightWidth / 0.49);
  const phoneWidth = phoneHeight * 0.49;
  const phoneX = rightX + (rightWidth - phoneWidth) / 2;
  const phoneY = regionTop + (regionHeight - phoneHeight) / 2;
  if (ink) drawGlow(f, phoneX + phoneWidth / 2, phoneY + phoneHeight / 2, phoneHeight * 0.75);
  await drawPhone(f, phoneX, phoneY, phoneWidth, phoneHeight, project.screenArt);
  await drawLayers(f);

  const actionWidth = isWide ? leftCol : safeWidth;
  const actionHeight = await drawAction(f, padX, actionY, actionWidth, "pill");
  drawNote(f, padX, actionY + actionHeight + 19 * unit, actionWidth);
}

/** Renders one exact-size output. Preview decorations are opt-in and never exported. */
export async function renderProject(project: CreativeProject, options: { guides?: boolean; selectedId?: string; previewMaxDimension?: number } = {}): Promise<RenderResult> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  const scale = options.previewMaxDimension ? Math.min(1, options.previewMaxDimension / Math.max(project.width, project.height)) : 1;
  canvas.width = Math.round(project.width * scale);
  canvas.height = Math.round(project.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable in this browser");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const { width: w, height: h } = project;
  const isWide = w / h > 1.35;
  const isStory = h / w > 1.5;
  const ink = project.theme === "ink";
  const f: Frame = {
    ctx, project, w, h, isWide, isStory, ink,
    unit: Math.min(w / 1080, h / 1080),
    fg: ink ? palette.paper : palette.ink,
    muted: ink ? palette.mutedOnInk : palette.muted,
    padX: w * (isWide ? 0.055 : 0.07),
    padTop: h * (isStory ? 0.13 : isWide ? 0.085 : 0.065),
    padBottom: h * (isStory ? 0.12 : 0.07),
    safeWidth: 0,
    warnings: [],
    selectedId: options.selectedId,
  };
  f.safeWidth = w - 2 * f.padX;

  ctx.fillStyle = palette[project.theme];
  ctx.fillRect(0, 0, w, h);
  if (project.layout === "stat") await renderStat(f);
  else if (project.layout === "spotlight") await renderSpotlight(f);
  else await renderClassic(f);

  if (options.guides) {
    ctx.save();
    ctx.strokeStyle = ink ? palette.mint : palette.ink;
    ctx.lineWidth = 2 * f.unit;
    ctx.setLineDash([10 * f.unit, 8 * f.unit]);
    ctx.strokeRect(f.padX, f.padTop, f.safeWidth, h - f.padTop - f.padBottom);
    ctx.restore();
  }
  return { canvas, warnings: f.warnings };
}

export async function downloadPng(project: CreativeProject) {
  const result = await renderProject(project);
  if (result.warnings.length) throw new Error(result.warnings[0]);
  const blob = await new Promise<Blob | null>((resolve) => result.canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG export failed");
  downloadBlob(blob, `${fileStem(project)}-${project.width}x${project.height}.png`);
}

export function fileStem(project: CreativeProject) {
  return (project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "web3chess-creative").slice(0, 48);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
