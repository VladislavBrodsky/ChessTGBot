#!/usr/bin/env node
/**
 * Illustrated avatars for the fictional leaderboard players that have no photo.
 *
 * Every avatar is vector art drawn from a per-player look (gender, age, skin tone,
 * hair, facial hair, head covering, glasses, outfit, light) so the set is varied
 * and matches each name and country. Writes, per player:
 *   public/images/leaderboard-preview/illustrated/<id>.svg  full-size master (any resolution)
 *   public/images/leaderboard-preview/<id>.webp             256 px avatar used by the UI
 *
 *   node scripts/leaderboard-avatars.mjs                 # all players
 *   node scripts/leaderboard-avatars.mjs --only nour,sora
 *   node scripts/leaderboard-avatars.mjs --sheet /tmp/sheet.png   # also a review contact sheet
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public/images/leaderboard-preview');
const SVG_DIR = path.join(OUT_DIR, 'illustrated');
const AVATAR_PX = 256;
const CX = 256;

// ---------------------------------------------------------------- palettes

const SKIN = {
  s1: { base: '#f4dac6', shade: '#cfa38a', light: '#fff1e6', lip: '#c56f73', blush: '#f09a9a' },
  s2: { base: '#ebc9ac', shade: '#c4987a', light: '#fbe4d0', lip: '#b96a66', blush: '#e5948a' },
  s3: { base: '#eccca8', shade: '#c79f7b', light: '#fde7cd', lip: '#c27a72', blush: '#ee9f94' },
  s4: { base: '#d6aa83', shade: '#ab7d59', light: '#eecaa6', lip: '#a35f56', blush: '#d6866f' },
  s5: { base: '#c08f66', shade: '#956645', light: '#dbae86', lip: '#925247', blush: '#c4765e' },
  s6: { base: '#a5714b', shade: '#7a4e32', light: '#c28e66', lip: '#7f443a', blush: '#b4644c' },
  s7: { base: '#87573a', shade: '#5f3b25', light: '#a8724e', lip: '#69382f', blush: '#9b5843' },
  s8: { base: '#633d27', shade: '#432817', light: '#86553a', lip: '#522d27', blush: '#7a4333' },
};

const HAIR = {
  black: '#15100e', softblack: '#241a16', darkbrown: '#35231a', brown: '#5c3a24', chestnut: '#6f3a20',
  caramel: '#9b6a3a', lightbrown: '#8a6446', sandy: '#b48f5c', blonde: '#d6b26d', platinum: '#e6d8bb',
  auburn: '#8a361c', ginger: '#b4542a', grey: '#a6a39e', saltpepper: '#6e6a66', ash: '#8b7b6a',
};

const IRIS = { darkbrown: '#3a2416', brown: '#5b3a1f', hazel: '#7d5f2c', green: '#4d7a4c', blue: '#4f80b4', grey: '#6d8092' };

/** Cinematic backdrops: top/bottom gradient, key-light glow, rim light and bokeh tint. */
const BG = {
  ember: { top: '#1c2a36', bottom: '#060a0e', glow: '#ff8a3d', rim: '#ffb46e', bokeh: '#ffb46e' },
  dusk: { top: '#2b1746', bottom: '#0a0615', glow: '#ff5fa2', rim: '#ff9fca', bokeh: '#ff7ab4' },
  jade: { top: '#0e392e', bottom: '#03120d', glow: '#59efbd', rim: '#93ffdc', bokeh: '#59efbd' },
  garnet: { top: '#3a101b', bottom: '#110409', glow: '#ff5a4f', rim: '#ff9d8d', bokeh: '#ff6f5f' },
  cobalt: { top: '#13285d', bottom: '#050b1f', glow: '#5aa0ff', rim: '#a3caff', bokeh: '#6fb0ff' },
  amber: { top: '#46290e', bottom: '#140a03', glow: '#ffbf4a', rim: '#ffd98c', bokeh: '#ffc45e' },
  steel: { top: '#233140', bottom: '#080d13', glow: '#9cc4ec', rim: '#d8ecff', bokeh: '#a9cdef' },
  neon: { top: '#1b0e3b', bottom: '#060312', glow: '#2fd8ff', rim: '#ff52d9', bokeh: '#3fe0ff' },
  moss: { top: '#2c3317', bottom: '#0c0f05', glow: '#e3cf73', rim: '#f4e4a3', bokeh: '#e6d27e' },
  dune: { top: '#4b3017', bottom: '#180e06', glow: '#ff9f4a', rim: '#ffc78c', bokeh: '#ffad62' },
  plum: { top: '#391437', bottom: '#10040e', glow: '#d77bff', rim: '#f0b9ff', bokeh: '#d98bff' },
  ice: { top: '#1a3949', bottom: '#051119', glow: '#7fe3ff', rim: '#ccf5ff', bokeh: '#8fe6ff' },
};

// ---------------------------------------------------------------- the 40 looks
// g: f|m · skin s1–s8 · key: side of the key light (l|r) · tilt: head tilt in degrees.

export const LOOKS = {
  nour: { g: 'f', age: 27, skin: 's5', hair: { style: 'long', color: 'darkbrown', wave: 9, len: 448, part: -22 }, eyes: { color: 'darkbrown', h: 11 }, mouth: 'grin', outfit: { style: 'crew', color: '#c7922f' }, bg: 'dune', key: 'l', tilt: -3, earrings: 'hoop' },
  sora: { g: 'm', age: 24, skin: 's3', hair: { style: 'sidepart', color: 'black', side: 1 }, eyes: { color: 'darkbrown', h: 8.5, crease: false }, mouth: 'smile', outfit: { style: 'hoodie', color: '#55687e' }, bg: 'cobalt', key: 'r', tilt: 2 },
  dmitri: { g: 'm', age: 41, skin: 's1', hair: { style: 'short', color: 'darkbrown', volume: 4 }, beard: { style: 'full' }, eyes: { color: 'grey', h: 9.5 }, brow: 7.5, mouth: 'smirk', outfit: { style: 'turtleneck', color: '#1d1f24' }, bg: 'steel', key: 'l', tilt: -1, jaw: 64 },
  isabella: { g: 'f', age: 29, skin: 's2', hair: { style: 'long', color: 'auburn', wave: 3, len: 440, part: 24 }, eyes: { color: 'green', h: 11.5 }, mouth: 'grin', outfit: { style: 'vneck', color: '#e8dcc8' }, bg: 'ember', key: 'r', tilt: 3, freckles: true },
  youssef: { g: 'm', age: 34, skin: 's5', hair: { style: 'curly', color: 'black' }, beard: { style: 'short' }, eyes: { color: 'brown', h: 10 }, mouth: 'smile', outfit: { style: 'shirt', color: '#5d6b3a', collar: '#76874b' }, bg: 'jade', key: 'l', tilt: -2 },
  akira: { g: 'm', age: 55, skin: 's3', hair: { style: 'receding', color: 'saltpepper' }, glasses: { style: 'rect', color: '#1b1b1d', weight: 3.2 }, eyes: { color: 'darkbrown', h: 8.5, crease: false }, mouth: 'smile', outfit: { style: 'blazer', color: '#2d3138', shirt: '#eef0f2' }, bg: 'steel', key: 'r', tilt: 1, jaw: 58 },
  sofia: { g: 'f', age: 31, skin: 's1', hair: { style: 'bun', color: 'blonde' }, eyes: { color: 'blue', h: 11 }, mouth: 'smile', outfit: { style: 'turtleneck', color: '#7a2f45' }, bg: 'dusk', key: 'l', tilt: -2, earrings: 'stud' },
  khalid: { g: 'm', age: 38, skin: 's5', hair: { style: 'quiff', color: 'black' }, beard: { style: 'short', drop: 8 }, eyes: { color: 'darkbrown', h: 9.5 }, brow: 7.5, mouth: 'smile', outfit: { style: 'blazer', color: '#3a2c22', shirt: '#f3efe6' }, bg: 'amber', key: 'r', tilt: 1 },
  arjun: { g: 'm', age: 28, skin: 's6', hair: { style: 'sidepart', color: 'black', side: -1, volume: 18 }, beard: { style: 'stubble' }, eyes: { color: 'darkbrown', h: 10 }, mouth: 'grin', outfit: { style: 'crew', color: '#2e3340' }, bg: 'ember', key: 'l', tilt: -2 },
  beatriz: { g: 'f', age: 26, skin: 's7', hair: { style: 'afro', color: 'darkbrown' }, eyes: { color: 'darkbrown', h: 11 }, mouth: 'grin', outfit: { style: 'crew', color: '#e0664f' }, bg: 'neon', key: 'r', tilt: 3, earrings: 'hoop' },
  salma: { g: 'f', age: 33, skin: 's4', hair: { style: 'hijab', color: '#c98f94', trim: '#f0dcd8' }, eyes: { color: 'brown', h: 11 }, mouth: 'smile', outfit: { style: 'crew', color: '#e9dfd2' }, bg: 'plum', key: 'l', tilt: -2 },
  aoi: { g: 'f', age: 23, skin: 's3', hair: { style: 'bobBangs', color: 'softblack' }, eyes: { color: 'darkbrown', h: 9.5, crease: false }, mouth: 'smile', outfit: { style: 'crew', color: '#a99ad6' }, bg: 'ice', key: 'r', tilt: 2, earrings: 'stud' },
  nikita: { g: 'm', age: 25, skin: 's1', hair: { style: 'messy', color: 'sandy', volume: 6 }, eyes: { color: 'blue', h: 10 }, mouth: 'smirk', outfit: { style: 'hoodie', color: '#26272b' }, bg: 'garnet', key: 'l', tilt: -3 },
  ethan: { g: 'm', age: 32, skin: 's2', hair: { style: 'quiff', color: 'brown' }, beard: { style: 'stubble' }, eyes: { color: 'blue', h: 10 }, mouth: 'grin', outfit: { style: 'crew', color: '#26406b' }, bg: 'ember', key: 'r', tilt: 2, jaw: 64 },
  mariam: { g: 'f', age: 36, skin: 's4', hair: { style: 'hijab', color: '#1f6a55', trim: '#123f33' }, eyes: { color: 'hazel', h: 11 }, mouth: 'smile', outfit: { style: 'crew', color: '#f1e8d8' }, bg: 'amber', key: 'r', tilt: 2 },
  ren: { g: 'm', age: 27, skin: 's3', hair: { style: 'fringe', color: 'softblack' }, eyes: { color: 'darkbrown', h: 9, crease: false }, mouth: 'soft', outfit: { style: 'shirt', color: '#17181c', collar: '#25272d' }, bg: 'neon', key: 'l', tilt: -1 },
  jonas: { g: 'm', age: 35, skin: 's1', hair: { style: 'sidepart', color: 'sandy', side: 1, volume: 10 }, beard: { style: 'short', color: 'sandy' }, eyes: { color: 'blue', h: 10 }, mouth: 'smile', outfit: { style: 'shirt', color: '#4c6f99', collar: '#5f84b0' }, bg: 'moss', key: 'l', tilt: -2 },
  fatima: { g: 'f', age: 30, skin: 's5', hair: { style: 'hijab', color: '#17161a', trim: '#b8954a' }, eyes: { color: 'darkbrown', h: 11.5 }, liner: true, mouth: 'smile', outfit: { style: 'crew', color: '#17161a' }, bg: 'dune', key: 'r', tilt: 2 },
  priya: { g: 'f', age: 30, skin: 's6', hair: { style: 'long', color: 'black', wave: 0, len: 452, part: 0 }, eyes: { color: 'darkbrown', h: 11.5 }, liner: true, mouth: 'grin', outfit: { style: 'vneck', color: '#1f8c8c' }, bg: 'plum', key: 'l', tilt: -2, earrings: 'drop', noseStud: true },
  rafael: { g: 'm', age: 29, skin: 's5', hair: { style: 'curly', color: 'darkbrown', volume: 12 }, beard: { style: 'stubble' }, eyes: { color: 'brown', h: 10 }, mouth: 'grin', outfit: { style: 'shirt', color: '#f2efe8', collar: '#ffffff' }, bg: 'jade', key: 'r', tilt: 3 },
  hassan: { g: 'm', age: 47, skin: 's5', hair: { style: 'receding', color: 'saltpepper' }, beard: { style: 'short', color: 'grey' }, eyes: { color: 'darkbrown', h: 9.5 }, brow: 7, mouth: 'smile', outfit: { style: 'blazer', color: '#5a4030', shirt: '#dfe7ee' }, bg: 'dune', key: 'l', tilt: -1, jaw: 64 },
  yui: { g: 'f', age: 25, skin: 's2', hair: { style: 'longBangs', color: 'black', len: 452 }, eyes: { color: 'darkbrown', h: 10, crease: false }, mouth: 'smile', outfit: { style: 'crew', color: '#f3ede2' }, bg: 'dusk', key: 'r', tilt: 2 },
  irina: { g: 'f', age: 38, skin: 's1', hair: { style: 'long', color: 'platinum', wave: 6, len: 372, part: -26 }, eyes: { color: 'grey', h: 10.5 }, mouth: 'smirk', outfit: { style: 'blazer', color: '#16171b', shirt: '#16171b' }, bg: 'ice', key: 'l', tilt: -2, earrings: 'stud' },
  olivia: { g: 'f', age: 34, skin: 's8', hair: { style: 'puff', color: 'black' }, eyes: { color: 'darkbrown', h: 11 }, mouth: 'grin', outfit: { style: 'turtleneck', color: '#d8a33a' }, bg: 'jade', key: 'r', tilt: 2, earrings: 'hoop' },
  mehdi: { g: 'm', age: 30, skin: 's4', hair: { style: 'buzz', color: 'black' }, beard: { style: 'short' }, eyes: { color: 'hazel', h: 10 }, brow: 7.5, mouth: 'smile', outfit: { style: 'hoodie', color: '#5b6342' }, bg: 'garnet', key: 'r', tilt: 1, jaw: 64 },
  daichi: { g: 'm', age: 33, skin: 's3', hair: { style: 'short', color: 'black', volume: 6 }, glasses: { style: 'round', color: '#b38b4a', weight: 2.6 }, eyes: { color: 'darkbrown', h: 9, crease: false }, mouth: 'smile', outfit: { style: 'sweater', color: '#8a3f3a', shirt: '#e8ecef' }, bg: 'ember', key: 'l', tilt: -1 },
  lena: { g: 'f', age: 27, skin: 's1', hair: { style: 'long', color: 'ginger', wave: 10, len: 446, part: 0 }, eyes: { color: 'green', h: 11 }, mouth: 'smile', outfit: { style: 'crew', color: '#2f5c45' }, bg: 'amber', key: 'l', tilt: -3, freckles: true },
  rashid: { g: 'm', age: 44, skin: 's5', hair: { style: 'ghutra', color: 'black' }, beard: { style: 'full', color: 'saltpepper', drop: 14 }, eyes: { color: 'darkbrown', h: 9.5 }, brow: 7.5, mouth: 'smile', outfit: { style: 'kandura', color: '#f4f2ec' }, bg: 'dusk', key: 'r', tilt: 1, jaw: 62 },
  rohan: { g: 'm', age: 36, skin: 's7', hair: { style: 'short', color: 'black', volume: 10 }, beard: { style: 'full', drop: 10 }, eyes: { color: 'darkbrown', h: 10 }, brow: 7.5, mouth: 'smile', outfit: { style: 'kurta', color: '#c9822c' }, bg: 'cobalt', key: 'l', tilt: -2 },
  camila: { g: 'f', age: 28, skin: 's4', hair: { style: 'long', color: 'chestnut', wave: 11, len: 450, part: 22, tips: 'caramel' }, eyes: { color: 'brown', h: 11.5 }, mouth: 'grin', outfit: { style: 'vneck', color: '#b8283a' }, bg: 'ember', key: 'r', tilt: 3, earrings: 'hoop' },
  dalia: { g: 'f', age: 41, skin: 's4', hair: { style: 'bob', color: 'black', part: -24 }, eyes: { color: 'brown', h: 10.5 }, liner: true, mouth: 'smile', outfit: { style: 'blazer', color: '#d9c6a6', shirt: '#2a2a2e' }, bg: 'jade', key: 'l', tilt: -2, earrings: 'pearl' },
  kaito: { g: 'm', age: 22, skin: 's3', hair: { style: 'messy', color: 'caramel', volume: 20 }, eyes: { color: 'darkbrown', h: 9.5, crease: false }, mouth: 'grin', outfit: { style: 'hoodie', color: '#e2742f' }, bg: 'neon', key: 'r', tilt: 3 },
  sergei: { g: 'm', age: 52, skin: 's1', hair: { style: 'receding', color: 'grey' }, beard: { style: 'mustache', color: 'grey' }, eyes: { color: 'blue', h: 9 }, brow: 7, mouth: 'soft', outfit: { style: 'sweater', color: '#2f3f5c', shirt: '#cfdceb' }, bg: 'steel', key: 'l', tilt: -1, jaw: 66 },
  noah: { g: 'm', age: 30, skin: 's8', hair: { style: 'fade', color: 'black' }, beard: { style: 'short' }, eyes: { color: 'darkbrown', h: 10 }, mouth: 'grin', outfit: { style: 'crew', color: '#4d5a3a' }, bg: 'cobalt', key: 'r', tilt: 2, jaw: 64 },
  hind: { g: 'f', age: 29, skin: 's5', hair: { style: 'curlyLong', color: 'darkbrown' }, eyes: { color: 'darkbrown', h: 11.5 }, liner: true, mouth: 'smile', outfit: { style: 'crew', color: '#b45a37' }, bg: 'garnet', key: 'l', tilt: -2, earrings: 'hoop' },
  misaki: { g: 'f', age: 30, skin: 's2', hair: { style: 'ponytail', color: 'darkbrown' }, eyes: { color: 'brown', h: 10, crease: false }, mouth: 'grin', outfit: { style: 'vneck', color: '#6e8fb5' }, bg: 'dusk', key: 'l', tilt: -2, earrings: 'stud' },
  felix: { g: 'm', age: 45, skin: 's2', hair: { style: 'sidepart', color: 'ash', side: -1, volume: 8 }, glasses: { style: 'rect', color: '#111', weight: 5 }, eyes: { color: 'grey', h: 9.5 }, mouth: 'smirk', outfit: { style: 'turtleneck', color: '#28453a' }, bg: 'moss', key: 'r', tilt: 1, jaw: 60 },
  shamsa: { g: 'f', age: 27, skin: 's5', hair: { style: 'hijab', color: '#d8c3a0', trim: '#8a6a3c' }, eyes: { color: 'darkbrown', h: 11.5 }, liner: true, mouth: 'grin', outfit: { style: 'crew', color: '#f0e6d6' }, bg: 'neon', key: 'l', tilt: -2 },
  ananya: { g: 'f', age: 24, skin: 's6', hair: { style: 'long', color: 'softblack', wave: 7, len: 432, part: -20 }, eyes: { color: 'darkbrown', h: 11.5 }, mouth: 'grin', outfit: { style: 'crew', color: '#e0a325' }, bg: 'cobalt', key: 'r', tilt: 2, bindi: true, earrings: 'drop' },
  lucas: { g: 'm', age: 26, skin: 's2', hair: { style: 'wavy', color: 'brown' }, beard: { style: 'stubble' }, eyes: { color: 'hazel', h: 10 }, mouth: 'grin', outfit: { style: 'crew', color: '#f1f0ec' }, bg: 'moss', key: 'l', tilt: -2 },
};

// ---------------------------------------------------------------- geometry helpers

const r1 = n => Math.round(n * 10) / 10;
const pt = ([x, y]) => `${r1(x)},${r1(y)}`;
const R = (dx, y) => [CX + dx, y];
const L = (dx, y) => [CX - dx, y];
const mirrorX = pts => pts.map(([x, y]) => [2 * CX - x, y]);

function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mix(a, b, t) {
  const pa = a.match(/\w\w/g).map(h => parseInt(h, 16));
  const pb = b.match(/\w\w/g).map(h => parseInt(h, 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const lighten = (c, t) => mix(c, '#ffffff', t);
const darken = (c, t) => mix(c, '#000000', t);

/** Catmull-Rom spline through points, as cubic segments (no leading M). */
function spline(pts, tension = 1) {
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2 = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += ` C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return d;
}

/** A closed shape from chains joined by straight lines; a chain is smoothed unless {line:true}. */
function shape(...chains) {
  let d = '';
  chains.forEach((chain, i) => {
    const pts = Array.isArray(chain) ? chain : chain.pts;
    d += `${i === 0 ? 'M' : ' L'}${pt(pts[0])}`;
    d += Array.isArray(chain) ? spline(pts) : chain.line
      ? pts.slice(1).map(p => ` L${pt(p)}`).join('') : spline(pts, chain.tension ?? 1);
  });
  return `${d} Z`;
}

function closedSpline(pts, tension = 1) {
  const n = pts.length;
  let d = `M${pt(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2 = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += ` C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return `${d} Z`;
}

const circles = (list, fill, extra = '') =>
  list.map(([x, y, r]) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${fill}" ${extra}/>`).join('');

// ---------------------------------------------------------------- hair

function hairParts(look, W, rand) {
  const h = look.hair;
  const style = h.style;
  const t = 228; // temple / sideburn bottom
  const back = [];
  const front = [];
  const sheen = [];

  const capOuter = vol => [L(W + 2, t), L(W + 9, 184), L(W - 1, 132), L(60, 101 - vol * 0.6), [CX, 91 - vol], R(60, 101 - vol * 0.6), R(W - 1, 132), R(W + 9, 184), R(W + 2, t)];
  const capInner = hl => [R(W - 6, t), R(W - 10, 190), R(W - 22, hl + 20), R(44, hl + 5), [CX, hl], L(44, hl + 5), L(W - 22, hl + 20), L(W - 10, 190), L(W - 6, t)];
  const sided = (pts, side) => (side < 0 ? mirrorX(pts).reverse() : pts);
  const topSheen = (y = 112, w = 46) => sheen.push(`M${pt(L(w, y + 6))} Q${pt([CX, y - 12])} ${pt(R(w - 8, y + 4))}`);

  switch (style) {
    case 'short': {
      const v = h.volume ?? 6;
      front.push(shape(capOuter(v), capInner(h.line ?? 142)));
      topSheen(108 - v * 0.6);
      break;
    }
    case 'buzz': {
      front.push(shape([L(W + 1, t), L(W + 5, 184), L(W - 4, 134), L(58, 106), [CX, 99], R(58, 106), R(W - 4, 134), R(W + 5, 184), R(W + 1, t)], capInner(144)));
      break;
    }
    case 'sidepart': {
      const v = h.volume ?? 14;
      const s = h.side ?? 1;
      const inner = sided([R(W - 6, t), R(W - 10, 190), R(W - 24, 158), R(36, 134), [CX, 138], L(30, 150), L(58, 164), L(W - 14, 184), L(W - 6, t)], s);
      front.push(shape(capOuter(v), inner));
      const part = sided([L(28, 96 - v * 0.4), L(32, 118), L(36, 146)], s);
      sheen.push(`M${pt(part[0])} Q${pt(part[1])} ${pt(part[2])}`);
      const sw = sided([L(20, 112 - v * 0.4), [CX + 20, 102 - v * 0.6], R(66, 124)], s);
      sheen.push(`M${pt(sw[0])} Q${pt(sw[1])} ${pt(sw[2])}`);
      break;
    }
    case 'quiff': {
      front.push(shape(capOuter(26), [R(W - 6, t), R(W - 10, 188), R(W - 22, 158), R(40, 138), [CX + 4, 128], L(36, 136), L(W - 22, 158), L(W - 10, 188), L(W - 6, t)]));
      sheen.push(`M${pt(L(42, 104))} Q${pt([CX - 4, 64])} ${pt(R(44, 98))}`);
      sheen.push(`M${pt(L(20, 118))} Q${pt([CX + 6, 84])} ${pt(R(58, 116))}`);
      break;
    }
    case 'receding': {
      front.push(shape(capOuter(-4), [R(W - 6, t), R(W - 10, 186), R(W - 18, 150), R(46, 122), R(20, 130), [CX, 136], L(20, 130), L(46, 122), L(W - 18, 150), L(W - 10, 186), L(W - 6, t)]));
      break;
    }
    case 'curly':
    case 'fade': {
      const fade = style === 'fade';
      const v = fade ? 0 : h.volume ?? 8;
      const rr = fade ? 13 : 21;
      front.push(shape(capOuter(v), capInner(fade ? 140 : 146)));
      const ring = [];
      for (let a = 196; a <= 344; a += fade ? 11 : 14) {
        const rad = (a * Math.PI) / 180;
        ring.push([CX + (W + (fade ? 0 : 8)) * Math.cos(rad), 190 + (fade ? 94 : 100 + v) * Math.sin(rad), rr + (rand() - 0.5) * 5]);
      }
      for (let x = -60; x <= 60; x += 20) ring.push([CX + x, (fade ? 138 : 146) + Math.abs(x) * 0.12, fade ? 9 : 13]);
      front.push({ circles: ring });
      break;
    }
    case 'messy':
    case 'wavy': {
      const wavy = style === 'wavy';
      const v = h.volume ?? 16;
      const outer = [];
      for (let a = 180; a <= 360; a += 12) {
        const rad = (a * Math.PI) / 180;
        const bump = (a / 12) % 2 ? (wavy ? 5 : 9) : 0;
        outer.push([CX + (W + 6 + bump * 0.4) * Math.cos(rad), 188 + (96 + v + bump) * Math.sin(rad)]);
      }
      outer[0] = L(W + 2, t);
      outer[outer.length - 1] = R(W + 2, t);
      const fringe = wavy
        ? [R(W - 6, t), R(W - 10, 196), R(W - 18, 168), R(52, 162), R(30, 176), [CX + 6, 160], L(18, 178), L(44, 168), L(64, 184), L(W - 12, 192), L(W - 6, t)]
        : [R(W - 6, t), R(W - 10, 194), R(W - 18, 164), R(54, 178), R(40, 150), R(22, 176), [CX + 4, 150], L(14, 178), L(30, 152), L(50, 180), L(W - 18, 160), L(W - 10, 194), L(W - 6, t)];
      const jittered = fringe.map((p, i) => (i < 2 || i > fringe.length - 3 ? p : [p[0] + (rand() - 0.5) * 12, p[1] + (rand() - 0.5) * 16]));
      front.push(shape({ pts: outer, tension: 0.6 }, { pts: jittered, tension: wavy ? 0.8 : 0.45 }));
      topSheen(104 - v * 0.6, 40);
      break;
    }
    case 'fringe': {
      front.push(shape(
        [L(W + 10, 262), L(W + 12, 196), L(W + 2, 136), L(60, 96), [CX, 86], R(60, 96), R(W + 2, 136), R(W + 12, 196), R(W + 10, 262)],
        { pts: [R(W - 2, 262), R(W - 8, 214), R(W - 16, 180), R(52, 190), R(36, 172), R(18, 188), [CX + 2, 174], L(16, 190), L(34, 172), L(52, 192), L(W - 16, 178), L(W - 8, 214), L(W - 2, 262)], tension: 0.7 },
      ));
      topSheen(104, 44);
      break;
    }
    case 'long':
    case 'bob':
    case 'longBangs':
    case 'bobBangs': {
      const bangs = style.endsWith('Bangs');
      const isBob = style.startsWith('bob');
      const len = isBob ? 332 : h.len ?? 440;
      const wave = h.wave ?? 0;
      const part = h.part ?? 0;
      const side = [];
      for (let y = 200; y <= len - 20; y += 30) side.push([W + 26 + Math.sin(y / 26) * wave, y]);
      const backPts = [[CX, 88], R(W - 4, 100), R(W + 20, 148), ...side.map(([dx, y]) => R(dx, y)), R(W + 16, len), [CX, len + 6], L(W + 16, len), ...side.slice().reverse().map(([dx, y]) => L(dx, y)), L(W + 20, 148), L(W - 4, 100)];
      back.push(closedSpline(backPts, 0.9));
      if (bangs) {
        const sideDown = side.filter(([, y]) => y < len - 10);
        front.push(shape(
          [L(W + 18, len - 4), ...sideDown.slice().reverse().map(([dx, y]) => L(dx - 4, y)), L(W + 14, 150), L(52, 98), [CX, 90], R(52, 98), R(W + 14, 150), ...sideDown.map(([dx, y]) => R(dx - 4, y)), R(W + 18, len - 4)],
          [R(W - 2, len - 16), R(W - 4, 260), R(W - 10, 204), R(W - 14, 186)],
          { pts: [R(W - 14, 186), R(60, 190), R(40, 184), R(20, 188), [CX, 184], L(20, 188), L(40, 184), L(60, 190), L(W - 14, 186)], tension: 0.5 },
          [L(W - 14, 186), L(W - 10, 204), L(W - 4, 260), L(W - 2, len - 16)],
        ));
        sheen.push(`M${pt(L(50, 118))} Q${pt([CX, 100])} ${pt(R(46, 116))}`);
      } else {
        // two curtains meeting at the parting
        const px = CX + part;
        const curtain = s => {
          const away = s > 0 ? R : L;
          const reach = part * s > 0 ? 0.6 : 1.25; // the side away from the part sweeps further over the brow
          const sd = side.map(([dx, y]) => away(dx, y));
          return shape(
            [[px, 96], away(56, 96), away(W + 8, 126), away(W + 22, 192), ...sd, away(W + 28 + wave * 0.5, len - 2)],
            [away(W + 2, len - 26), away(W - 2, Math.min(340, len - 40)), away(W - 4, 272), away(W - 12, 208), away(W - 30, 162), [CX + s * 26 * (2 - reach) + (reach > 1 ? -s * 30 : 0), 132 + (reach > 1 ? 10 : 0)], [px + s * 3, 112]],
          );
        };
        front.push(curtain(1), curtain(-1));
        sheen.push(`M${pt([px + 10, 104])} Q${pt(R(54, 104))} ${pt(R(W + 12, 160))}`);
        sheen.push(`M${pt([px - 10, 104])} Q${pt(L(54, 104))} ${pt(L(W + 12, 160))}`);
      }
      if (h.tips) front.push({ tips: true });
      break;
    }
    case 'bun': {
      back.push(circles([[CX, 76, 38]], 'url(#hairGrad)'));
      back.push({ ring: [CX, 76, 38] });
      front.push(shape([L(W + 3, t), L(W + 8, 184), L(W - 2, 132), L(58, 102), [CX, 94], R(58, 102), R(W - 2, 132), R(W + 8, 184), R(W + 3, t)], [R(W - 6, t), R(W - 10, 192), R(W - 22, 160), R(40, 140), [CX, 136], L(40, 140), L(W - 22, 160), L(W - 10, 192), L(W - 6, t)]));
      sheen.push(`M${pt(L(30, 136))} Q${pt(L(24, 106))} ${pt(L(12, 96))}`, `M${pt(R(34, 136))} Q${pt(R(28, 106))} ${pt(R(14, 96))}`);
      front.push({ strand: `M${pt(L(W - 8, 178))} C${pt(L(W - 2, 214))} ${pt(L(W - 10, 248))} ${pt(L(W - 4, 282))}` });
      break;
    }
    case 'ponytail': {
      back.push(closedSpline([R(30, 98), R(W + 26, 128), R(W + 52, 210), R(W + 50, 300), R(W + 34, 392), R(W + 22, 330), R(W + 20, 236), R(W + 2, 160), R(24, 118)], 0.9));
      front.push(shape([L(W + 2, t), L(W + 8, 184), L(W - 2, 132), L(58, 100), [CX, 92], R(58, 100), R(W - 2, 132), R(W + 8, 184), R(W + 2, t)],
        { pts: [R(W - 6, t), R(W - 10, 190), R(W - 20, 158), R(36, 146), [CX, 156], L(34, 170), L(62, 180), L(W - 10, 196), L(W - 6, t)], tension: 0.8 }));
      sheen.push(`M${pt(L(40, 116))} Q${pt([CX, 96])} ${pt(R(56, 110))}`);
      front.push({ tie: R(W + 16, 132) });
      break;
    }
    case 'afro': {
      const ring = [];
      for (let a = 0; a < 360; a += 15) {
        const rad = (a * Math.PI) / 180;
        ring.push([CX + 146 * Math.cos(rad), 184 + 132 * Math.sin(rad), 32 + (rand() - 0.5) * 8]);
      }
      back.push(`<ellipse cx="${CX}" cy="184" rx="148" ry="134" fill="url(#hairGrad)"/>`);
      back.push({ circles: ring });
      const line = [];
      for (let x = -76; x <= 76; x += 19) line.push([CX + x, 140 + Math.abs(x) * 0.18, 15]);
      front.push({ circles: line });
      break;
    }
    case 'puff': {
      const ring = [];
      for (let a = 0; a < 360; a += 24) {
        const rad = (a * Math.PI) / 180;
        ring.push([CX + 44 * Math.cos(rad), 86 + 32 * Math.sin(rad), 19 + (rand() - 0.5) * 5]);
      }
      back.push(`<ellipse cx="${CX}" cy="86" rx="52" ry="40" fill="url(#hairGrad)"/>`);
      back.push({ circles: ring });
      front.push(shape([L(W + 2, t), L(W + 6, 184), L(W - 3, 132), L(58, 104), [CX, 97], R(58, 104), R(W - 3, 132), R(W + 6, 184), R(W + 2, t)], capInner(138)));
      sheen.push(`M${pt(L(44, 118))} Q${pt([CX, 104])} ${pt(R(40, 116))}`);
      break;
    }
    case 'curlyLong': {
      const ring = [];
      for (let y = 120; y <= 430; y += 26) {
        const spread = W + 30 + Math.min(1, (y - 120) / 120) * 14;
        ring.push([CX - spread + (rand() - 0.5) * 8, y, 26 + (rand() - 0.5) * 6], [CX + spread + (rand() - 0.5) * 8, y, 26 + (rand() - 0.5) * 6]);
      }
      for (let a = 200; a <= 340; a += 16) {
        const rad = (a * Math.PI) / 180;
        ring.push([CX + (W + 20) * Math.cos(rad), 176 + 104 * Math.sin(rad), 28]);
      }
      back.push(closedSpline([[CX, 70], R(W + 30, 110), R(W + 56, 260), R(W + 50, 440), L(W + 50, 440), L(W + 56, 260), L(W + 30, 110)]));
      back.push({ circles: ring });
      const curls = [];
      for (let y = 190; y <= 420; y += 30) curls.push([CX - W - 14 - (y > 330 ? 16 : 0), y, 17], [CX + W + 14 + (y > 330 ? 16 : 0), y, 17]);
      front.push(shape(capOuter(6), [R(W - 6, t), R(W - 12, 186), R(W - 26, 156), R(40, 140), R(4, 128), [CX - 8, 132], L(40, 142), L(W - 26, 156), L(W - 12, 186), L(W - 6, t)]));
      front.push({ circles: curls });
      break;
    }
    default:
      break;
  }
  return { back, front, sheen };
}

// ---------------------------------------------------------------- one avatar

export function avatarSvg(id, look) {
  const rand = rng(id);
  const skin = SKIN[look.skin];
  const bg = BG[look.bg];
  const fem = look.g === 'f';
  const key = look.key === 'r' ? 1 : -1;
  const rim = -key;
  const hairStyle = look.hair.style;
  const covered = hairStyle === 'hijab' || hairStyle === 'ghutra';
  const hairColor = HAIR[look.hair.color] ?? look.hair.color;
  const beardColor = HAIR[look.beard?.color] ?? hairColor;
  const browColor = covered ? '#2a1c15' : ['platinum', 'blonde', 'grey', 'sandy'].includes(look.hair.color)
    ? darken(hairColor, 0.38) : darken(hairColor, 0.12);
  const vary = rng(`${id}:face`);
  const vr = (a, b) => a + vary() * (b - a);
  const W = look.faceW ?? (fem ? 84 : 88) + vr(-3, 3);
  const J = look.jaw ?? (fem ? 50 : 60) + vr(-3, 3);
  const eyeGap = vr(36, 40);
  const eyeW = vr(19, 22);
  const noseScale = vr(0.85, 1.15);
  const mouthScale = vr(0.9, 1.15);
  const browArch = vr(-2, 3);
  const C = fem ? 20 : 26;
  const chinY = fem ? 342 : 348;
  const eyeY = 240;
  const mouthY = fem ? 312 : 314;
  const old = look.age >= 45;
  const lip = fem ? skin.lip : mix(skin.lip, skin.base, 0.5);
  const outfit = look.outfit;
  const shoulderY = fem ? 402 : 394;
  const N = fem ? 27 : 33;

  const facePath = `M${CX},118 C${CX + 58},118 ${CX + W},150 ${CX + W},222 C${CX + W},264 ${CX + J + 12},300 ${CX + J},320 C${CX + J - 10},334 ${CX + C},${chinY - 2} ${CX},${chinY} C${CX - C},${chinY - 2} ${CX - J + 10},334 ${CX - J},320 C${CX - J - 12},300 ${CX - W},264 ${CX - W},222 C${CX - W},150 ${CX - 58},118 ${CX},118 Z`;

  // ---- defs
  const kx = CX + key * 150;
  const defs = `
  <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg.top}"/><stop offset="1" stop-color="${bg.bottom}"/></linearGradient>
  <radialGradient id="glow" cx="${kx}" cy="110" r="330" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${bg.glow}" stop-opacity=".62"/><stop offset=".45" stop-color="${bg.glow}" stop-opacity=".16"/><stop offset="1" stop-color="${bg.glow}" stop-opacity="0"/></radialGradient>
  <radialGradient id="halo" cx="${CX - key * 40}" cy="210" r="230" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${bg.rim}" stop-opacity=".22"/><stop offset="1" stop-color="${bg.rim}" stop-opacity="0"/></radialGradient>
  <radialGradient id="bokeh"><stop offset="0" stop-color="${bg.bokeh}" stop-opacity=".9"/><stop offset=".55" stop-color="${bg.bokeh}" stop-opacity=".45"/><stop offset="1" stop-color="${bg.bokeh}" stop-opacity="0"/></radialGradient>
  <radialGradient id="vignette" cx="256" cy="230" r="370" gradientUnits="userSpaceOnUse"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
  <linearGradient id="faceShade" x1="${key < 0 ? 160 : 352}" y1="0" x2="${key < 0 ? 352 : 160}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${skin.light}" stop-opacity=".42"/><stop offset=".42" stop-color="${skin.light}" stop-opacity="0"/><stop offset=".58" stop-color="${skin.shade}" stop-opacity="0"/><stop offset="1" stop-color="${skin.shade}" stop-opacity=".85"/></linearGradient>
  <linearGradient id="vShade" x1="0" y1="118" x2="0" y2="${chinY}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${skin.shade}" stop-opacity=".18"/><stop offset=".3" stop-color="${skin.shade}" stop-opacity="0"/><stop offset=".85" stop-color="${skin.shade}" stop-opacity="0"/><stop offset="1" stop-color="${skin.shade}" stop-opacity=".35"/></linearGradient>
  <radialGradient id="cheekLight" cx="${CX + key * 40}" cy="250" r="70" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${skin.light}" stop-opacity=".55"/><stop offset="1" stop-color="${skin.light}" stop-opacity="0"/></radialGradient>
  <linearGradient id="neckShade" x1="0" y1="${chinY - 20}" x2="0" y2="${chinY + 60}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${darken(skin.shade, 0.25)}" stop-opacity=".9"/><stop offset="1" stop-color="${skin.shade}" stop-opacity=".25"/></linearGradient>
  <linearGradient id="hairGrad" x1="${key < 0 ? 140 : 372}" y1="80" x2="${key < 0 ? 372 : 140}" y2="300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${lighten(hairColor, 0.22)}"/><stop offset=".45" stop-color="${hairColor}"/><stop offset="1" stop-color="${darken(hairColor, 0.35)}"/></linearGradient>
  <linearGradient id="beardGrad" x1="${key < 0 ? 160 : 352}" y1="0" x2="${key < 0 ? 352 : 160}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${lighten(beardColor, 0.15)}"/><stop offset="1" stop-color="${darken(beardColor, 0.3)}"/></linearGradient>
  <linearGradient id="clothGrad" x1="${key < 0 ? 40 : 472}" y1="0" x2="${key < 0 ? 472 : 40}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${lighten(outfit.color, 0.16)}"/><stop offset=".5" stop-color="${outfit.color}"/><stop offset="1" stop-color="${darken(outfit.color, 0.42)}"/></linearGradient>
  <linearGradient id="clothFade" x1="0" y1="${shoulderY}" x2="0" y2="512" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
  <radialGradient id="blush"><stop offset="0" stop-color="${skin.blush}" stop-opacity=".8"/><stop offset="1" stop-color="${skin.blush}" stop-opacity="0"/></radialGradient>
  <clipPath id="faceClip"><path d="${facePath}"/></clipPath>
  <clipPath id="rimSide"><rect x="${rim > 0 ? CX + 24 : 0}" y="0" width="${CX - 24}" height="512"/></clipPath>`;

  // ---- background
  let bgSvg = `<rect width="512" height="512" fill="url(#bgGrad)"/><rect width="512" height="512" fill="url(#glow)"/>`;
  for (let i = 0; i < 7; i++) {
    let x = 20 + rand() * 472;
    const y = 24 + rand() * 300;
    if (Math.abs(x - CX) < 150) x = x < CX ? x - 150 : x + 150;
    if (x < 0 || x > 512) continue;
    const r = 10 + rand() * 30;
    bgSvg += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="url(#bokeh)" opacity="${r1(0.18 + rand() * 0.32)}"/>`;
  }
  bgSvg += `<rect width="512" height="512" fill="url(#halo)"/>`;

  // ---- hair
  const hair = covered ? { back: [], front: [], sheen: [] } : hairParts(look, W, rand);
  const renderHairPart = part => {
    if (typeof part === 'string') return part.startsWith('<') ? part : `<path d="${part}" fill="url(#hairGrad)"/>`;
    if (part.circles) return circles(part.circles, 'url(#hairGrad)') + part.circles.filter((_, i) => i % 2 === 0)
      .map(([x, y, r]) => `<path d="M${r1(x - r * 0.5)},${r1(y - r * 0.2)} q${r1(r * 0.4)},${r1(-r * 0.5)} ${r1(r * 0.9)},${r1(-r * 0.1)}" stroke="${lighten(hairColor, 0.3)}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".35"/>`).join('');
    if (part.ring) return `<path d="M${part.ring[0] - 24},${part.ring[1] - 14} q24,-24 48,0" stroke="${lighten(hairColor, 0.35)}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".4"/>`;
    if (part.strand) return `<path d="${part.strand}" stroke="url(#hairGrad)" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    if (part.tie) return `<ellipse cx="${part.tie[0]}" cy="${part.tie[1]}" rx="7" ry="11" fill="${darken(outfit.color, 0.1)}" transform="rotate(30 ${part.tie[0]} ${part.tie[1]})"/>`;
    if (part.tips) {
      const tip = HAIR[look.hair.tips] ?? look.hair.tips;
      return `<linearGradient id="tipsGrad" x1="0" y1="250" x2="0" y2="440" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${tip}" stop-opacity="0"/><stop offset="1" stop-color="${tip}" stop-opacity=".9"/></linearGradient><rect x="0" y="200" width="512" height="312" fill="url(#tipsGrad)" clip-path="url(#curtains)"/>`;
    }
    return '';
  };
  const curtainPaths = hair.front.filter(p => typeof p === 'string' && !p.startsWith('<'));
  const tipsClip = look.hair.tips ? `<clipPath id="curtains">${curtainPaths.map(d => `<path d="${d}"/>`).join('')}</clipPath>` : '';
  const hairBack = hair.back.map(renderHairPart).join('');
  const hairShadow = curtainPaths.map(d => `<path d="${d}" fill="${darken(skin.shade, 0.2)}" opacity=".35" transform="translate(${rim * 4} 7)"/>`).join('');
  const hairFront = hair.front.map(renderHairPart).join('')
    + hair.sheen.map(d => `<path d="${d}" stroke="${lighten(hairColor, 0.4)}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".32"/>`).join('');

  // ---- body & outfit
  const sw = fem ? 204 : 226;
  const bodyPath = `M${CX - sw},512 C${CX - sw + 10},${shoulderY + 48} ${CX - 150},${shoulderY + 8} ${CX - 62},${shoulderY} L${CX + 62},${shoulderY} C${CX + 150},${shoulderY + 8} ${CX + sw - 10},${shoulderY + 48} ${CX + sw},512 Z`;
  const neckPath = `M${CX - N},286 C${CX - N},340 ${CX - N - 2},400 ${CX - N - 10},470 L${CX + N + 10},470 C${CX + N + 2},400 ${CX + N},340 ${CX + N},286 Z`;
  const clothDark = darken(outfit.color, 0.35);
  const clothLight = lighten(outfit.color, 0.12);
  let behindNeck = `<ellipse cx="${CX}" cy="${shoulderY + 4}" rx="${N + 22}" ry="16" fill="${clothDark}"/>`;
  let outfitSvg = `<path d="${bodyPath}" fill="url(#clothGrad)"/>`;
  const cut = d => `<path d="${d}" fill="url(#neckFill)"/>`; // re-expose skin in a neckline
  let overlay = '';
  switch (outfit.style) {
    case 'crew':
      overlay += cut(`M${CX - N - 9},${shoulderY - 2} Q${CX},${shoulderY + 44} ${CX + N + 9},${shoulderY - 2} Z`);
      overlay += `<path d="M${CX - N - 10},${shoulderY - 2} Q${CX},${shoulderY + 46} ${CX + N + 10},${shoulderY - 2}" stroke="${clothDark}" stroke-width="6" fill="none"/>`;
      break;
    case 'vneck':
      overlay += cut(`M${CX - N - 8},${shoulderY - 2} L${CX},${shoulderY + 66} L${CX + N + 8},${shoulderY - 2} Z`);
      overlay += `<path d="M${CX - N - 9},${shoulderY - 2} L${CX},${shoulderY + 68} L${CX + N + 9},${shoulderY - 2}" stroke="${clothDark}" stroke-width="5" fill="none" stroke-linejoin="round"/>`;
      break;
    case 'shirt': {
      overlay += cut(`M${CX - N - 4},${shoulderY - 6} L${CX},${shoulderY + 58} L${CX + N + 4},${shoulderY - 6} Z`);
      const col = outfit.collar ?? clothLight;
      overlay += `<path d="M${CX - N - 6},${shoulderY - 22} L${CX - 4},${shoulderY + 58} L${CX - 30},${shoulderY + 62} L${CX - N - 30},${shoulderY + 6} Z" fill="${col}" stroke="${clothDark}" stroke-width="2"/>`;
      overlay += `<path d="M${CX + N + 6},${shoulderY - 22} L${CX + 4},${shoulderY + 58} L${CX + 30},${shoulderY + 62} L${CX + N + 30},${shoulderY + 6} Z" fill="${col}" stroke="${clothDark}" stroke-width="2"/>`;
      overlay += `<path d="M${CX},${shoulderY + 64} L${CX},512" stroke="${clothDark}" stroke-width="2.5" opacity=".7"/><circle cx="${CX + 6}" cy="${shoulderY + 84}" r="3" fill="${clothLight}"/><circle cx="${CX + 6}" cy="${shoulderY + 112}" r="3" fill="${clothLight}"/>`;
      break;
    }
    case 'blazer': {
      const shirt = outfit.shirt ?? '#f2f2f2';
      overlay += `<path d="M${CX - 44},${shoulderY - 2} L${CX},${shoulderY + 118} L${CX + 44},${shoulderY - 2} Z" fill="${shirt}"/>`;
      if (shirt !== outfit.color) {
        overlay += cut(`M${CX - N + 4},${shoulderY - 6} L${CX},${shoulderY + 34} L${CX + N - 4},${shoulderY - 6} Z`);
        overlay += `<path d="M${CX - N - 4},${shoulderY - 18} L${CX - 2},${shoulderY + 34} L${CX - 22},${shoulderY + 40} L${CX - N - 18},${shoulderY + 4} Z" fill="${lighten(shirt, 0.3)}" stroke="${darken(shirt, 0.2)}" stroke-width="1.5"/>`;
        overlay += `<path d="M${CX + N + 4},${shoulderY - 18} L${CX + 2},${shoulderY + 34} L${CX + 22},${shoulderY + 40} L${CX + N + 18},${shoulderY + 4} Z" fill="${lighten(shirt, 0.3)}" stroke="${darken(shirt, 0.2)}" stroke-width="1.5"/>`;
      } else {
        overlay += cut(`M${CX - N - 6},${shoulderY - 4} Q${CX},${shoulderY + 30} ${CX + N + 6},${shoulderY - 4} Z`);
      }
      const lapel = s => `<path d="M${CX + s * 50},${shoulderY - 6} L${CX + s * 6},${shoulderY + 120} L${CX + s * 26},${shoulderY + 134} L${CX + s * 74},${shoulderY + 50} L${CX + s * 64},${shoulderY + 36} L${CX + s * 78},${shoulderY + 14} Z" fill="${s === key ? clothLight : darken(outfit.color, 0.15)}" stroke="${clothDark}" stroke-width="2" stroke-linejoin="round"/>`;
      overlay += lapel(-1) + lapel(1);
      break;
    }
    case 'turtleneck': {
      const top = chinY - 8;
      const tw = N + 12;
      behindNeck = '';
      overlay += `<path d="M${CX - tw},${top + 8} C${CX - tw - 2},${top + 36} ${CX - tw - 8},${shoulderY - 8} ${CX - tw - 20},${shoulderY + 10} L${CX + tw + 20},${shoulderY + 10} C${CX + tw + 8},${shoulderY - 8} ${CX + tw + 2},${top + 36} ${CX + tw},${top + 8} Z" fill="url(#clothGrad)"/>`;
      overlay += `<path d="M${CX - tw - 2},${top + 10} C${CX - tw},${top - 4} ${CX + tw},${top - 4} ${CX + tw + 2},${top + 10} L${CX + tw + 3},${top + 30} C${CX + tw - 10},${top + 40} ${CX - tw + 10},${top + 40} ${CX - tw - 3},${top + 30} Z" fill="${clothLight}"/>`;
      overlay += `<path d="M${CX - tw - 3},${top + 30} C${CX - tw + 10},${top + 40} ${CX + tw - 10},${top + 40} ${CX + tw + 3},${top + 30}" stroke="${clothDark}" stroke-width="3" fill="none" opacity=".8"/>`;
      overlay += `<path d="M${CX - 16},${top + 44} q2,22 -2,40 M${CX + 18},${top + 46} q-2,20 2,38" stroke="${clothDark}" stroke-width="2" fill="none" opacity=".35"/>`;
      break;
    }
    case 'hoodie':
      behindNeck = `<path d="M${CX - 96},${shoulderY + 22} C${CX - 98},${shoulderY - 30} ${CX - 60},${shoulderY - 44} ${CX},${shoulderY - 40} C${CX + 60},${shoulderY - 44} ${CX + 98},${shoulderY - 30} ${CX + 96},${shoulderY + 22} Z" fill="${clothDark}"/>`;
      overlay += cut(`M${CX - N - 8},${shoulderY - 4} Q${CX},${shoulderY + 40} ${CX + N + 8},${shoulderY - 4} Z`);
      overlay += `<path d="M${CX - N - 30},${shoulderY - 6} C${CX - N - 20},${shoulderY + 40} ${CX + N + 20},${shoulderY + 40} ${CX + N + 30},${shoulderY - 6}" stroke="${clothLight}" stroke-width="10" fill="none" opacity=".9"/>`;
      overlay += `<path d="M${CX - 18},${shoulderY + 30} L${CX - 22},${shoulderY + 96}" stroke="${lighten(outfit.color, 0.55)}" stroke-width="4" stroke-linecap="round"/><path d="M${CX + 18},${shoulderY + 30} L${CX + 20},${shoulderY + 90}" stroke="${lighten(outfit.color, 0.55)}" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 'sweater': {
      const shirt = outfit.shirt ?? '#eeeeee';
      overlay += `<path d="M${CX - N - 12},${shoulderY - 4} Q${CX},${shoulderY + 52} ${CX + N + 12},${shoulderY - 4} Z" fill="${shirt}"/>`;
      overlay += cut(`M${CX - N + 2},${shoulderY - 6} L${CX},${shoulderY + 24} L${CX + N - 2},${shoulderY - 6} Z`);
      overlay += `<path d="M${CX - N - 4},${shoulderY - 16} L${CX - 2},${shoulderY + 24} L${CX - 24},${shoulderY + 30} L${CX - N - 14},${shoulderY + 2} Z" fill="${lighten(shirt, 0.3)}" stroke="${darken(shirt, 0.25)}" stroke-width="1.5"/>`;
      overlay += `<path d="M${CX + N + 4},${shoulderY - 16} L${CX + 2},${shoulderY + 24} L${CX + 24},${shoulderY + 30} L${CX + N + 14},${shoulderY + 2} Z" fill="${lighten(shirt, 0.3)}" stroke="${darken(shirt, 0.25)}" stroke-width="1.5"/>`;
      overlay += `<path d="M${CX - N - 14},${shoulderY - 4} Q${CX},${shoulderY + 56} ${CX + N + 14},${shoulderY - 4}" stroke="${clothDark}" stroke-width="7" fill="none"/>`;
      break;
    }
    case 'kurta':
      behindNeck = '';
      overlay += `<path d="M${CX - N - 6},${shoulderY - 30} Q${CX},${shoulderY - 18} ${CX + N + 6},${shoulderY - 30} L${CX + N + 10},${shoulderY - 4} Q${CX},${shoulderY + 10} ${CX - N - 10},${shoulderY - 4} Z" fill="${clothLight}" stroke="${clothDark}" stroke-width="2"/>`;
      overlay += `<rect x="${CX - 9}" y="${shoulderY + 4}" width="18" height="110" fill="${darken(outfit.color, 0.12)}"/>`;
      overlay += [24, 52, 80].map(dy => `<circle cx="${CX}" cy="${shoulderY + dy}" r="3.4" fill="${lighten(outfit.color, 0.6)}"/>`).join('');
      overlay += `<path d="M${CX - 120},${shoulderY + 30} q40,10 70,60 M${CX + 120},${shoulderY + 30} q-40,10 -70,60" stroke="${lighten(outfit.color, 0.35)}" stroke-width="3" fill="none" opacity=".45"/>`;
      break;
    case 'kandura':
      overlay += cut(`M${CX - N - 6},${shoulderY - 4} Q${CX},${shoulderY + 30} ${CX + N + 6},${shoulderY - 4} Z`);
      overlay += `<path d="M${CX - N - 7},${shoulderY - 4} Q${CX},${shoulderY + 32} ${CX + N + 7},${shoulderY - 4}" stroke="${darken(outfit.color, 0.12)}" stroke-width="5" fill="none"/>`;
      overlay += `<path d="M${CX + 4},${shoulderY + 22} L${CX + 6},${shoulderY + 96}" stroke="${darken(outfit.color, 0.15)}" stroke-width="3"/><ellipse cx="${CX + 6}" cy="${shoulderY + 104}" rx="5" ry="10" fill="${darken(outfit.color, 0.15)}"/>`;
      break;
    default:
      break;
  }
  const bodyRim = `<path d="M${CX + rim * 74},${shoulderY + 1} C${CX + rim * 150},${shoulderY + 8} ${CX + rim * (sw - 10)},${shoulderY + 48} ${CX + rim * sw},512" fill="none" stroke="${bg.rim}" stroke-width="4" opacity=".7" stroke-linecap="round"/>`;
  const bodySvg = `${behindNeck}<path d="${neckPath}" fill="url(#neckFill)"/><path d="${neckPath}" fill="url(#neckShade)" opacity=".65"/>${outfitSvg}${overlay}<path d="${bodyPath}" fill="url(#clothFade)"/>${bodyRim}`;
  const neckFillDef = `<linearGradient id="neckFill" x1="${key < 0 ? CX - N : CX + N}" y1="0" x2="${key < 0 ? CX + N : CX - N}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${skin.base}"/><stop offset="1" stop-color="${skin.shade}"/></linearGradient>`;

  // ---- head coverings drawn under the face (hijab drape)
  let coverBack = '';
  let coverFront = '';
  if (hairStyle === 'hijab') {
    const hc = look.hair.color;
    coverBack = `<linearGradient id="hijabGrad" x1="${key < 0 ? 60 : 452}" y1="0" x2="${key < 0 ? 452 : 60}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${lighten(hc, 0.2)}"/><stop offset=".5" stop-color="${hc}"/><stop offset="1" stop-color="${darken(hc, 0.4)}"/></linearGradient>`;
    const drape = shape([L(W + 120, 512), L(W + 86, 440), L(W + 42, 384), L(W + 30, 316), L(W + 34, 232), L(W + 24, 148), L(70, 92), [CX, 82], R(70, 92), R(W + 24, 148), R(W + 34, 232), R(W + 30, 316), R(W + 42, 384), R(W + 86, 440), R(W + 120, 512)]);
    coverBack += `<path d="${drape}" fill="url(#hijabGrad)"/>`;
    coverBack += `<path d="M${CX - 60},${chinY + 10} C${CX - 30},${chinY + 60} ${CX + 40},${chinY + 70} ${CX + 120},${chinY + 120} M${CX - 100},${chinY + 40} C${CX - 60},${chinY + 100} ${CX + 10},${chinY + 120} ${CX + 70},${chinY + 170} M${CX + 40},${chinY + 20} C${CX + 70},${chinY + 50} ${CX + 110},${chinY + 60} ${CX + 160},${chinY + 100}" stroke="${darken(hc, 0.35)}" stroke-width="3" fill="none" opacity=".45"/>`;
    const frame = shape([L(W + 22, 316), L(W + 24, 232), L(W + 16, 152), L(62, 102), [CX, 94], R(62, 102), R(W + 16, 152), R(W + 24, 232), R(W + 22, 316)], [R(W - 10, 316), R(W - 6, 236), R(W - 14, 172), R(50, 140), [CX, 132], L(50, 140), L(W - 14, 172), L(W - 6, 236), L(W - 10, 316)]);
    coverFront = `<path d="${frame}" fill="url(#hijabGrad)"/><path d="M${pt(R(W - 9, 300))} C${pt(R(W - 5, 236))} ${pt(R(W - 10, 166))} ${pt(R(48, 140))} Q${pt([CX, 126])} ${pt(L(48, 140))} C${pt(L(W - 10, 166))} ${pt(L(W - 5, 236))} ${pt(L(W - 9, 300))}" stroke="${look.hair.trim}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    coverFront += `<path d="M${pt(L(W + 4, 160))} C${pt(L(W + 10, 120))} ${pt(L(40, 96))} ${pt([CX + 10, 100])}" stroke="${lighten(hc, 0.35)}" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>`;
  }
  if (hairStyle === 'ghutra') {
    const g = '#f3f1ea';
    coverBack = `<linearGradient id="ghutraGrad" x1="${key < 0 ? 60 : 452}" y1="0" x2="${key < 0 ? 452 : 60}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="${g}"/><stop offset="1" stop-color="#bdb6a8"/></linearGradient>`;
    const ghutra = shape(
      [L(W + 104, 512), L(W + 58, 432), L(W + 36, 344), L(W + 34, 240), L(W + 20, 150), L(64, 94), [CX, 84], R(64, 94), R(W + 20, 150), R(W + 34, 240), R(W + 36, 344), R(W + 58, 432), R(W + 104, 512)],
      [R(W + 2, 512), R(W - 2, 436), R(W - 6, 340), R(W - 8, 238), R(W - 14, 170), R(48, 140), [CX, 134], L(48, 140), L(W - 14, 170), L(W - 8, 238), L(W - 6, 340), L(W - 2, 436), L(W + 2, 512)],
    );
    coverFront = `<path d="${ghutra}" fill="url(#ghutraGrad)"/>`;
    coverFront += `<path d="M${pt(L(W + 20, 260))} C${pt(L(W + 30, 340))} ${pt(L(W + 44, 420))} ${pt(L(W + 70, 500))} M${pt(R(W + 22, 270))} C${pt(R(W + 30, 350))} ${pt(R(W + 46, 430))} ${pt(R(W + 74, 506))} M${pt(L(W + 6, 200))} C${pt(L(W + 14, 300))} ${pt(L(W + 20, 380))} ${pt(L(W + 30, 470))}" stroke="#c9c2b4" stroke-width="3" fill="none" opacity=".7"/>`;
    const agal = (y, rx, w, c) => `<path d="M${r1(CX - rx)},${y} A${r1(rx)} 22 0 0 0 ${r1(CX + rx)},${y}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    coverFront += agal(104, W + 12, 8, '#151515') + agal(116, W + 14, 7, '#1d1d1d');
    coverFront += `<path d="M${r1(CX - W)},112 A${r1(W)} 20 0 0 0 ${r1(CX + W)},112" stroke="#4a4a4a" stroke-width="1.6" fill="none" opacity=".7"/>`;
  }

  // ---- ears
  const ear = s => {
    const ex = CX + s * (W + 3);
    return `<ellipse cx="${ex}" cy="246" rx="13" ry="23" fill="${s === key ? skin.base : skin.shade}"/><path d="M${ex - s * 2},232 q${s * 7},12 0,26" stroke="${darken(skin.shade, 0.2)}" stroke-width="2.4" fill="none" opacity=".6"/>`;
  };
  const ears = covered ? '' : ear(-1) + ear(1);

  // ---- face
  const faceRim = `<path d="${facePath}" fill="none" stroke="${bg.rim}" stroke-width="5" opacity=".85" clip-path="url(#rimSide)"/>`;
  let faceSvg = `<path d="${facePath}" fill="${skin.base}"/><g clip-path="url(#faceClip)"><rect x="150" y="110" width="212" height="250" fill="url(#vShade)"/><rect x="150" y="110" width="212" height="250" fill="url(#faceShade)"/><rect x="150" y="110" width="212" height="250" fill="url(#cheekLight)"/></g>${faceRim}`;

  // blush & freckles
  faceSvg += `<ellipse cx="${CX - 50}" cy="282" rx="26" ry="15" fill="url(#blush)" opacity="${fem ? 0.55 : 0.25}"/><ellipse cx="${CX + 50}" cy="282" rx="26" ry="15" fill="url(#blush)" opacity="${fem ? 0.55 : 0.25}"/>`;
  if (look.freckles) {
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1;
      const x = CX + side * (20 + rand() * 46);
      const y = 260 + rand() * 30;
      faceSvg += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(0.8 + rand() * 0.9)}" fill="${mix(skin.shade, '#8a4a2a', 0.25)}" opacity=".4"/>`;
    }
  }

  // brows
  const browY = fem ? 212 : 210;
  const bw = look.brow ?? (fem ? 4.6 : 6.4);
  const brow = s => `<path d="M${CX + s * 15},${browY + 5} Q${CX + s * (eyeGap - 6)},${browY - (fem ? 8 : 5) - browArch} ${CX + s * 56},${browY + 3}" stroke="${browColor}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`;
  faceSvg += brow(-1) + brow(1);

  // eyes
  const eyes = look.eyes;
  const eh = eyes.h ?? 10;
  const iris = IRIS[eyes.color] ?? eyes.color;
  const crease = eyes.crease ?? true;
  let eyeDefs = '';
  const eye = s => {
    const cx = CX + s * eyeGap;
    const ix = cx - s * eyeW;
    const ox = cx + s * (eyeW + 1);
    const oy = eyeY - (eyes.tilt ?? 1.5);
    const shapeD = `M${ix},${eyeY} C${ix + s * 8},${eyeY - eh} ${ox - s * 10},${oy - eh - 1} ${ox},${oy} C${ox - s * 8},${oy + eh * 0.72} ${ix + s * 8},${eyeY + eh * 0.68} ${ix},${eyeY} Z`;
    const top = `M${ix},${eyeY} C${ix + s * 8},${eyeY - eh} ${ox - s * 10},${oy - eh - 1} ${ox},${oy}`;
    const clipId = `eye${s > 0 ? 'R' : 'L'}`;
    eyeDefs += `<clipPath id="${clipId}"><path d="${shapeD}"/></clipPath>`;
    let svg = `<path d="${shapeD}" fill="#f3eee8"/>`;
    svg += `<g clip-path="url(#${clipId})"><circle cx="${cx + key * 1.2}" cy="${eyeY + 0.5}" r="${r1(Math.min(9.6, eh * 0.95))}" fill="${iris}"/><circle cx="${cx + key * 1.2}" cy="${eyeY + 0.5}" r="${r1(Math.min(9.6, eh * 0.95))}" fill="none" stroke="${darken(iris, 0.45)}" stroke-width="1.6"/><circle cx="${cx + key * 1.2}" cy="${eyeY + 0.5}" r="4.4" fill="#0b0706"/><rect x="${ix - 30}" y="${eyeY - 20}" width="60" height="9" fill="${skin.shade}" opacity=".35" transform="translate(${s * 10} 0)"/></g>`;
    svg += `<circle cx="${cx + key * 3.6}" cy="${eyeY - 2.6}" r="2.2" fill="#fff" opacity=".95"/>`;
    svg += `<path d="${top}" stroke="#1a110d" stroke-width="${fem ? 3.6 : 2.6}" fill="none" stroke-linecap="round"/>`;
    if (fem || look.liner) svg += `<path d="M${ox},${oy} l${s * (look.liner ? 8 : 5)},${look.liner ? -5 : -3}" stroke="#1a110d" stroke-width="${look.liner ? 3 : 2.4}" stroke-linecap="round"/>`;
    if (crease) svg += `<path d="M${ix + s * 3},${eyeY - eh * 0.85} C${ix + s * 10},${eyeY - eh - 6} ${ox - s * 10},${oy - eh - 7} ${ox - s * 1},${oy - 4}" stroke="${darken(skin.shade, 0.15)}" stroke-width="1.6" fill="none" opacity=".55"/>`;
    svg += `<path d="M${ix + s * 4},${eyeY + eh * 0.5} C${ix + s * 12},${eyeY + eh * 0.9} ${ox - s * 8},${oy + eh * 0.85} ${ox - s * 2},${oy + 3}" stroke="${skin.shade}" stroke-width="1.4" fill="none" opacity=".45"/>`;
    if (old) svg += `<path d="M${ix + s * 4},${eyeY + eh + 3} q${s * 16},6 ${s * 30},0" stroke="${skin.shade}" stroke-width="1.6" fill="none" opacity=".5"/>`;
    return svg;
  };
  faceSvg += eye(-1) + eye(1);

  // nose
  const ns = -key;
  faceSvg += `<path d="M${CX + ns * 7},250 C${CX + ns * 9},266 ${CX + ns * 14},278 ${CX + ns * 12},287" stroke="${skin.shade}" stroke-width="2.8" fill="none" opacity=".6" stroke-linecap="round"/>`;
  faceSvg += `<path transform="translate(${CX} 292) scale(${r1(noseScale * 10) / 10} 1) translate(${-CX} -292)" d="M${CX - 15},288 C${CX - 11},297 ${CX - 4},298 ${CX},294 C${CX + 4},298 ${CX + 11},297 ${CX + 15},288" stroke="${darken(skin.shade, 0.1)}" stroke-width="2.4" fill="none" opacity=".75" stroke-linecap="round"/>`;
  faceSvg += `<ellipse cx="${CX + key * 3}" cy="281" rx="5.5" ry="4" fill="${skin.light}" opacity=".6"/><ellipse cx="${CX}" cy="302" rx="13" ry="3" fill="${skin.shade}" opacity=".3"/>`;
  if (look.noseStud) faceSvg += `<circle cx="${CX - 13}" cy="290" r="2.2" fill="#f2d27a"/>`;
  if (look.bindi) faceSvg += `<circle cx="${CX}" cy="203" r="3.4" fill="#b3202e"/>`;

  // age lines
  if (old) {
    faceSvg += `<path d="M${CX - 28},292 C${CX - 37},302 ${CX - 38},314 ${CX - 33},326 M${CX + 28},292 C${CX + 37},302 ${CX + 38},314 ${CX + 33},326" stroke="${skin.shade}" stroke-width="2.2" fill="none" opacity=".5" stroke-linecap="round"/>`;
    faceSvg += `<path d="M${CX - 34},170 q34,-6 68,0 M${CX - 26},182 q26,-5 52,0" stroke="${skin.shade}" stroke-width="1.8" fill="none" opacity=".4" stroke-linecap="round"/>`;
  }

  // mouth
  const my = mouthY;
  const lipDark = darken(lip, 0.35);
  const mouth = look.mouth ?? 'smile';
  faceSvg += `<g transform="translate(${CX} ${my}) scale(${r1(mouthScale * 100) / 100} 1) translate(${-CX} ${-my})">`;
  if (mouth === 'grin') {
    faceSvg += `<path d="M${CX - 27},${my - 3} C${CX - 14},${my + 1} ${CX + 14},${my + 1} ${CX + 27},${my - 3} C${CX + 19},${my + 16} ${CX - 19},${my + 16} ${CX - 27},${my - 3} Z" fill="#3a1614"/>`;
    faceSvg += `<clipPath id="mouthClip"><path d="M${CX - 27},${my - 3} C${CX - 14},${my + 1} ${CX + 14},${my + 1} ${CX + 27},${my - 3} C${CX + 19},${my + 16} ${CX - 19},${my + 16} ${CX - 27},${my - 3} Z"/></clipPath>`;
    faceSvg += `<g clip-path="url(#mouthClip)"><rect x="${CX - 28}" y="${my - 6}" width="56" height="11" fill="#efe7dc"/><path d="M${CX - 16},${my - 2} v7 M${CX},${my - 2} v8 M${CX + 16},${my - 2} v7" stroke="#d9d0c4" stroke-width="1"/></g>`;
    faceSvg += `<path d="M${CX - 28},${my - 3} C${CX - 14},${my - 11} ${CX - 4},${my - 8} ${CX},${my - 6} C${CX + 4},${my - 8} ${CX + 14},${my - 11} ${CX + 28},${my - 3} C${CX + 14},${my} ${CX - 14},${my} ${CX - 28},${my - 3} Z" fill="${lip}"/>`;
    faceSvg += `<path d="M${CX - 21},${my + 9} C${CX - 10},${my + 20} ${CX + 10},${my + 20} ${CX + 21},${my + 9} C${CX + 10},${my + 14} ${CX - 10},${my + 14} ${CX - 21},${my + 9} Z" fill="${lip}" opacity=".9"/>`;
    faceSvg += `<path d="M${CX - 30},${my - 6} q3,4 2,8 M${CX + 30},${my - 6} q-3,4 -2,8" stroke="${skin.shade}" stroke-width="1.8" fill="none" opacity=".55" stroke-linecap="round"/>`;
  } else {
    const lift = mouth === 'smirk' ? [0, -6] : mouth === 'soft' ? [-1, -1] : [-4, -4];
    faceSvg += `<path d="M${CX - 24},${my + lift[0]} C${CX - 14},${my - 6} ${CX - 6},${my - 4} ${CX},${my - 2} C${CX + 6},${my - 4} ${CX + 14},${my - 6} ${CX + 24},${my + lift[1]} C${CX + 12},${my + 2} ${CX - 12},${my + 2} ${CX - 24},${my + lift[0]} Z" fill="${darken(lip, 0.08)}"/>`;
    faceSvg += `<path d="M${CX - 21},${my + 1} C${CX - 11},${my + 14} ${CX + 11},${my + 14} ${CX + 21},${my + 1} C${CX + 10},${my + 4} ${CX - 10},${my + 4} ${CX - 21},${my + 1} Z" fill="${lip}"/>`;
    faceSvg += `<path d="M${CX - 25},${my - 1 + lift[0]} C${CX - 12},${my + 5} ${CX + 12},${my + 5} ${CX + 25},${my - 1 + lift[1]}" stroke="${lipDark}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    faceSvg += `<ellipse cx="${CX + key * 4}" cy="${my + 7}" rx="7" ry="2.4" fill="#fff" opacity=".22"/>`;
  }

  faceSvg += '</g>';

  // facial hair
  let beardSvg = '';
  const beard = look.beard;
  if (beard) {
    const drop = beard.drop ?? (beard.style === 'full' ? 18 : 6);
    const outer = [L(W - 2, 236), L(W + 1, 268), L(J + 10, 306), L(J - 2, 332), L(C + 8, chinY + drop - 5), [CX, chinY + drop], R(C + 8, chinY + drop - 5), R(J - 2, 332), R(J + 10, 306), R(W + 1, 268), R(W - 2, 236)];
    const inner = [R(W - 10, 236), R(W - 14, 264), R(50, 290), R(32, 306), R(28, my + 9), [CX, my + 17], L(28, my + 9), L(32, 306), L(50, 290), L(W - 14, 264), L(W - 10, 236)];
    const mustache = `M${CX - 31},${my - 3} C${CX - 22},${my - 15} ${CX - 7},${my - 13} ${CX},${my - 10} C${CX + 7},${my - 13} ${CX + 22},${my - 15} ${CX + 31},${my - 3} C${CX + 19},${my - 6} ${CX + 8},${my - 5} ${CX},${my - 5} C${CX - 8},${my - 5} ${CX - 19},${my - 6} ${CX - 31},${my - 3} Z`;
    if (beard.style === 'stubble') {
      beardSvg = `<path d="${shape(outer, inner)}" fill="${beardColor}" opacity=".22"/><path d="${mustache}" fill="${beardColor}" opacity=".2"/>`;
    } else if (beard.style === 'mustache') {
      beardSvg = `<path d="${mustache}" fill="url(#beardGrad)" transform="translate(0 1) scale(1 1.15) translate(0 ${-my * 0.13})"/>`;
    } else {
      beardSvg = `<path d="${shape(outer, inner)}" fill="url(#beardGrad)" opacity=".95"/><path d="${mustache}" fill="url(#beardGrad)"/><path d="M${CX - 9},${my + 20} q9,${drop * 0.5 + 6} 18,0 Z" fill="url(#beardGrad)"/>`;
      beardSvg += `<path d="M${CX - 40},${chinY - 6} q8,10 4,22 M${CX + 34},${chinY - 4} q-6,12 0,20 M${CX - 6},${chinY + drop - 14} q4,8 10,6" stroke="${lighten(beardColor, 0.3)}" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>`;
    }
  }

  // glasses
  let glassesSvg = '';
  if (look.glasses) {
    const gl = look.glasses;
    const rx = gl.style === 'round' ? 20 : 9;
    const lens = s => `<rect x="${r1(CX + s * eyeGap - 29)}" y="${eyeY - 20}" width="58" height="${gl.style === 'round' ? 42 : 38}" rx="${rx}" fill="#ffffff" fill-opacity=".07" stroke="${gl.color}" stroke-width="${gl.weight}"/><path d="M${r1(CX + s * eyeGap - 18)},${eyeY + 12} l22,-26" stroke="#fff" stroke-width="3" opacity=".22" stroke-linecap="round"/>`;
    glassesSvg = lens(-1) + lens(1) + `<path d="M${r1(CX - eyeGap + 29)},${eyeY - 4} Q${CX},${eyeY - 11} ${r1(CX + eyeGap - 29)},${eyeY - 4}" stroke="${gl.color}" stroke-width="${gl.weight}" fill="none"/><path d="M${r1(CX - eyeGap - 29)},${eyeY - 8} L${r1(CX - W - 2)},${eyeY - 10} M${r1(CX + eyeGap + 29)},${eyeY - 8} L${r1(CX + W + 2)},${eyeY - 10}" stroke="${gl.color}" stroke-width="${gl.weight}"/>`;
  }

  // earrings
  let earringSvg = '';
  if (look.earrings && !covered) {
    const at = s => [CX + s * (W + 3), 266];
    earringSvg = [-1, 1].map(s => {
      const [x, y] = at(s);
      if (look.earrings === 'hoop') return `<circle cx="${x}" cy="${y + 12}" r="11" fill="none" stroke="#e5bd62" stroke-width="3.2"/>`;
      if (look.earrings === 'drop') return `<path d="M${x},${y} l0,10" stroke="#e5bd62" stroke-width="2"/><ellipse cx="${x}" cy="${y + 17}" rx="4" ry="7" fill="#e5bd62"/>`;
      if (look.earrings === 'pearl') return `<circle cx="${x}" cy="${y + 2}" r="5" fill="#f4eee4"/><circle cx="${x - 1.5}" cy="${y}" r="1.6" fill="#fff"/>`;
      return `<circle cx="${x}" cy="${y}" r="3.6" fill="#f2d27a"/>`;
    }).join('');
  }

  // ---- compose (head group tilts around the neck)
  const tilt = look.tilt ?? 0;
  const head = `<g transform="rotate(${tilt} ${CX} 330)">${ears}${faceSvg}<g clip-path="url(#faceClip)">${hairShadow}</g>${beardSvg}${glassesSvg}${coverFront}${hairFront}${earringSvg}</g>`;
  const headBack = `<g transform="rotate(${tilt} ${CX} 330)">${hairBack}</g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="46 40 420 420" width="420" height="420">
<title>Illustrated avatar: ${id}</title>
<defs>${defs}${neckFillDef}${eyeDefs}${tipsClip}${hairStyle === 'hijab' || hairStyle === 'ghutra' ? coverBack.match(/<linearGradient[\s\S]*?<\/linearGradient>/)[0] : ''}</defs>
${bgSvg}
${headBack}
${bodySvg}
${hairStyle === 'hijab' ? coverBack.replace(/<linearGradient[\s\S]*?<\/linearGradient>/, '') : ''}
${head}
<rect width="512" height="512" fill="url(#vignette)"/>
</svg>
`;
}

// ---------------------------------------------------------------- manifest

function describe(look) {
  const parts = [`${look.g === 'f' ? 'woman' : 'man'}, ${look.age}`, `skin ${look.skin}`];
  const h = look.hair;
  parts.push(h.style === 'hijab' ? 'hijab' : h.style === 'ghutra' ? 'ghutra and agal' : `${h.color} ${h.style} hair`);
  if (look.beard) parts.push(`${look.beard.style} beard`);
  if (look.glasses) parts.push(`${look.glasses.style} glasses`);
  if (look.earrings) parts.push(`${look.earrings} earrings`);
  parts.push(`${look.outfit.style} ${look.outfit.color}`, `${look.bg} backdrop, key light ${look.key === 'r' ? 'right' : 'left'}`);
  return parts.join('; ');
}

function writeManifest() {
  const file = path.join(OUT_DIR, 'manifest.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  manifest.illustrated = {
    generation: 'Vector illustrations drawn by frontend/scripts/leaderboard-avatars.mjs from the looks below; fictional adults, no real person depicted.',
    usage: 'Avatars for the fictional leaderboard profiles that have no photo portrait.',
    format: { avatar: { width: AVATAR_PX, height: AVATAR_PX, encoding: 'WebP', quality: 86 }, master: { encoding: 'SVG', viewBox: '46 40 420 420' } },
    avatars: Object.entries(LOOKS).map(([id, look]) => ({ id, asset: `${id}.webp`, master: `illustrated/${id}.svg`, look: describe(look) })),
  };
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
}

// ---------------------------------------------------------------- cli

async function main() {
  const args = process.argv.slice(2);
  const onlyArg = args.indexOf('--only');
  const only = onlyArg >= 0 ? new Set(args[onlyArg + 1].split(',')) : null;
  const sheetArg = args.indexOf('--sheet');
  const sheet = sheetArg >= 0 ? args[sheetArg + 1] : null;
  mkdirSync(SVG_DIR, { recursive: true });
  const ids = Object.keys(LOOKS).filter(id => !only || only.has(id));
  const tiles = [];
  for (const id of ids) {
    const svg = avatarSvg(id, LOOKS[id]);
    writeFileSync(path.join(SVG_DIR, `${id}.svg`), svg);
    await sharp(Buffer.from(svg), { density: 160 }).resize(AVATAR_PX, AVATAR_PX).webp({ quality: 86, effort: 6 }).toFile(path.join(OUT_DIR, `${id}.webp`));
    if (sheet) tiles.push(await sharp(Buffer.from(svg), { density: 160 }).resize(200, 200).png().toBuffer());
    process.stdout.write(`${id} `);
  }
  process.stdout.write('\n');
  if (!only) writeManifest();
  if (sheet) {
    const cols = 8;
    const rows = Math.ceil(tiles.length / cols);
    await sharp({ create: { width: cols * 204, height: rows * 204, channels: 3, background: '#111' } })
      .composite(tiles.map((input, i) => ({ input, left: (i % cols) * 204 + 2, top: Math.floor(i / cols) * 204 + 2 })))
      .png().toFile(sheet);
    console.log(`sheet: ${sheet} (${ids.join(', ')})`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch(err => { console.error(err); process.exit(1); });
}
