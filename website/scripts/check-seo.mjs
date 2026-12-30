import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const websiteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appRoot = path.join(websiteRoot, ".next", "server", "app");
const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://web3chess.online").replace(/\/$/, "");

function htmlFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return htmlFiles(fullPath);
    return entry.name.endsWith(".html") ? [fullPath] : [];
  });
}

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1];
}

const sitemap = readFileSync(path.join(appRoot, "sitemap.xml.body"), "utf8");
const robots = readFileSync(path.join(appRoot, "robots.txt.body"), "utf8");
const sitemapUrls = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]));
assert(robots.includes(`${baseUrl}/sitemap.xml`), "robots.txt must advertise the sitemap");

const pages = htmlFiles(appRoot).filter((file) => !/\/(?:_not-found|_global-error)\.html$/.test(file));
assert(pages.length >= 10, `Expected at least 10 public HTML pages, found ${pages.length}`);

const anchors = new Map();
const localLinks = [];
for (const file of pages) {
  const route = path.relative(appRoot, file).replace(/\.html$/, "").replace(/(^|\/)index$/, "");
  const url = `${baseUrl}${route ? `/${route}` : ""}`;
  const html = readFileSync(file, "utf8");
  // Ignore serialized React data and JSON-LD when checking navigable HTML.
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const ids = new Set([...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  anchors.set(new URL(url).pathname, ids);
  for (const [, href] of markup.matchAll(/<a\s[^>]*?\bhref="([^"]*)"/gi)) {
    const target = new URL(href.replaceAll("&amp;", "&"), url);
    if (target.origin === new URL(baseUrl).origin) localLinks.push({ route, target });
  }
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const descriptionTag = html.match(/<meta\b[^>]*\bname="description"[^>]*>/i)?.[0];
  const canonicalTags = [...html.matchAll(/<link\b[^>]*\brel="canonical"[^>]*>/gi)].map((match) => match[0]);
  const h1Count = [...html.matchAll(/<h1\b/gi)].length;

  assert(title && title.length <= 70, `${route || "/"}: missing or excessively long title`);
  assert(descriptionTag && attribute(descriptionTag, "content"), `${route || "/"}: missing description`);
  assert.equal(canonicalTags.length, 1, `${route || "/"}: expected one canonical`);
  assert.equal(attribute(canonicalTags[0], "href"), url, `${route || "/"}: canonical mismatch`);
  assert.equal(h1Count, 1, `${route || "/"}: expected one H1, found ${h1Count}`);
  for (const heading of html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const text = heading[2].replace(/<[^>]*>/g, "").trim();
    assert(!text.endsWith("."), `${route || "/"}: titles must not end with a full stop: ${text}`);
  }
  for (const lead of html.matchAll(/<p\b[^>]*class="[^"]*\b(?:hero-lead|section-lead)\b[^"]*"[^>]*>([\s\S]*?)<\/p>/gi)) {
    const text = lead[1].replace(/<[^>]*>/g, "").trim();
    assert(!text.endsWith("."), `${route || "/"}: hero/section subtitles must not end with a full stop: ${text}`);
  }
  // A deliberately noindex page (e.g. the internal /CREATIVES tool) must stay OUT of the sitemap;
  // every indexable page must be in it.
  const robotsTag = html.match(/<meta\b[^>]*\bname="robots"[^>]*>/i)?.[0];
  const noindex = /\bnoindex\b/i.test(robotsTag ? attribute(robotsTag, "content") ?? "" : "");
  if (noindex) assert(!sitemapUrls.has(url), `${route || "/"}: noindex page listed in sitemap`);
  else assert(sitemapUrls.has(url), `${route || "/"}: missing from sitemap`);
}

for (const { route, target } of localLinks) {
  const pathname = target.pathname.replace(/\/$/, "") || "/";
  const ids = anchors.get(pathname);
  if (!ids && /\.[a-z0-9]+$/i.test(pathname)) continue; // Downloads and feeds have no page template.
  assert(ids, `${route || "/"}: missing page for ${target.href}`);
  if (target.hash) {
    const fragment = decodeURIComponent(target.hash.slice(1));
    assert(ids.has(fragment), `${route || "/"}: missing anchor for ${target.href}`);
  }
}
console.log(`Checked ${localLinks.length} internal links and their fragment targets.`);

// The match walkthrough is a demonstration, not a live transaction status. Check the
// actual prerendered HTML, including hidden disclosure targets and the launch destination.
const homeMarkup = readFileSync(path.join(appRoot, "index.html"), "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
const landing = homeMarkup.match(/<section\b[^>]*aria-labelledby="home-title"[^>]*>[\s\S]*?<\/section>/)?.[0];
assert(landing, "Content-first home hero must render");
assert(landing.indexOf('id="home-title"') < landing.indexOf('data-analytics-label="hero"'), "Title precedes launch CTA");
assert(landing.indexOf('data-analytics-label="hero"') < landing.indexOf('data-art="home"'), "Launch CTA precedes decorative artwork");
assert.doesNotMatch(landing, /play-shimmer|data-vibrant="true"|aurora-text/);
assert(homeMarkup.indexOf('id="app-screens"') < homeMarkup.indexOf('id="viral-highlights"'), "Product screens precede marketing modules");
assert.match(homeMarkup, /<details class="home-extra-details[^"]*"><summary>Explore referrals and Telegram features<\/summary>/);
const playMarkup = readFileSync(path.join(appRoot, "play.html"), "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
assert.match(playMarkup, /data-platform-options/);
assert.match(playMarkup, /Open in Telegram/);
assert.match(playMarkup, /Play in browser/);
assert.doesNotMatch(playMarkup, /Choose launch platform|class="[^"]*chess-stage/);
for (const route of ["academy", "rules", "wagers", "fair-play", "how-it-works", "blog", "referrals", "canvas"]) {
  const markup = readFileSync(path.join(appRoot, `${route}.html`), "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const hero = markup.match(/<section\b[^>]*class="page-hero content-first-hero"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert(hero && hero.indexOf('id="page-title"') < hero.indexOf('data-art='), `${route}: title precedes decorative artwork`);
}
console.log("Checked content-first header order, visible launch options and homepage disclosures.");
const trace = homeMarkup.match(/data-match-trace="example"[\s\S]*?<\/ol>/)?.[0];
assert(trace, "Home match walkthrough must be marked as an example");
assert.match(trace, /Example flow/);
assert.doesNotMatch(trace, /viral-live-badge|4 verified stages|protocol guarantees/i);
const disclosures = [...trace.matchAll(/<button\b[^>]*aria-expanded="(true|false)"[^>]*aria-controls="([^"]+)"[^>]*>/g)];
assert.equal(disclosures.length, 4, "Trace must render four expandable stages");
assert.equal(disclosures.filter((match) => match[1] === "true").length, 1, "One stage starts expanded");
assert.equal(new Set(disclosures.map((match) => match[2])).size, 4, "Stage targets must be unique");
for (const [, expanded, id] of disclosures) {
  const target = [...trace.matchAll(/<p\b[^>]*>/g)].find(([tag]) => attribute(tag, "id") === id)?.[0];
  assert(target, `Missing stage description ${id}`);
  assert.equal(/\shidden(?:=|\s|>)/.test(target), expanded === "false", `Visibility must match aria-expanded for ${id}`);
}
assert.match(homeMarkup, /Example only, not live match or payout status/);
assert.match(homeMarkup, /data-columns="2"[^>]*aria-label="Choose platform showcase"/);
assert.match(homeMarkup, /Clock examples/);
assert.match(homeMarkup, /3\+0 · Blitz/);
assert.doesNotMatch(homeMarkup, /3\+2 Popular|Live ELO Queue/);
const matchupLink = [...homeMarkup.matchAll(/<a\b[^>]*>/g)].find(([tag]) => attribute(tag, "data-analytics-label") === "viral_volt_cta")?.[0];
assert(matchupLink && new URL(attribute(matchupLink, "href")).searchParams.get("startapp") === "mk_web_play_arena", "Find a match must launch matchmaking");
assert.match(homeMarkup, /aria-label="Pause Telegram preview animation"/);
assert.match(homeMarkup, /aria-label="Pause referral network animation"/);
console.log("Checked homepage disclosure semantics, example labels, matchmaking destination and motion controls.");

// Each guide starts with one pressed choice and a clearly labelled, non-live example.
function verifyGuideSelection(route, label, count) {
  const markup = readFileSync(path.join(appRoot, `${route}.html`), "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const start = markup.indexOf(`aria-label="${label}"`);
  assert(start >= 0, `${route}: missing ${label} controls`);
  const group = markup.slice(start, markup.indexOf("</div>", start));
  assert.equal([...group.matchAll(/<button\b/g)].length, count, `${route}: ${label} choices`);
  assert.equal([...group.matchAll(/aria-pressed="true"/g)].length, 1, `${route}: one active choice`);
  return markup;
}
const fairPlayMarkup = verifyGuideSelection("fair-play", "Choose a fair play topic", 4);
verifyGuideSelection("fair-play", "Try a sample chess move", 2);
assert.match(fairPlayMarkup, /Local chess rules example · No live server request/);
assert.match(fairPlayMarkup, /Illustrative guide, not a live integrity check/);
assert.match(fairPlayMarkup, /Legal move/);
assert.doesNotMatch(fairPlayMarkup, /NTP-aligned settlement|4-Layer Integrity Protocol|REJECTED · King in check/);
const journeyMarkup = verifyGuideSelection("how-it-works", "Player journey steps", 4);
assert.match(journeyMarkup, /Open your new arena in Telegram/);
console.log("Checked guide choices, initial states, and fair play sample labelling.");

// Task-first guides and financial examples must not imply a live transaction or preselected stake.
assert(journeyMarkup.indexOf('id="journey"') < journeyMarkup.indexOf('id="rules-overview"'),
  "The getting-started journey must precede detailed match rules");
const wagersMarkup = verifyGuideSelection("wagers", "Settlement example stake", 3);
verifyGuideSelection("wagers", "Settlement example result", 2);
verifyGuideSelection("wagers", "Lobby stake preset in USDT", 9);
assert.match(wagersMarkup, /Match payout calculator/);
assert.match(wagersMarkup, /Refund per player on a draw/);
assert.match(wagersMarkup, /9\.50 USDT|9\.50<\/span>/);
assert.match(wagersMarkup, /This example does not place or preselect a wager/);
assert.match(wagersMarkup, /An illustrative app-balance example/);
assert.doesNotMatch(wagersMarkup, /Live escrow and payout settlement flow|Play 5 USDT in Telegram|detail-card-watermark/);
assert(wagersMarkup.indexOf('id="calculator"') < wagersMarkup.indexOf('id="flow"'), "Calculate before inspecting wallet details");
assert.match(wagersMarkup, /Read the detailed wallet safeguards/);
console.log("Checked task-first guide order, calculated example and explicit balance outcomes.");




const keywordPath = path.join(websiteRoot, "docs", "KEYWORD_MAP_150.csv");
const keywordLines = readFileSync(keywordPath, "utf8").trim().split(/\r?\n/);
assert.equal(keywordLines[0], "id,cluster,query,intent,target,status,priority", "Keyword map header changed");
assert.equal(keywordLines.length - 1, 150, "Keyword map must contain exactly 150 candidates");
const queries = keywordLines.slice(1).map((line) => {
  const fields = [...line.matchAll(/"((?:[^"]|"")*)"/g)].map((match) => match[1].replaceAll('""', '"'));
  assert.equal(fields.length, 7, `Malformed keyword row: ${line}`);
  return fields[2].toLocaleLowerCase();
});
assert.equal(new Set(queries).size, 150, "Keyword map contains duplicate queries");

console.log(`SEO check passed: ${pages.length} public pages, ${sitemapUrls.size} sitemap URLs, 150 unique keyword candidates.`);
