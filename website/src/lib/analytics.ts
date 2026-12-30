import {
  GA_MEASUREMENT_ID,
  SOCIAL_WEB_CAMPAIGNS,
  WEBSITE_CAMPAIGNS,
  telegramLink,
  type SocialChannel,
  type WebsiteLaunchParameter,
} from "./config";

/**
 * Google Analytics (GA4) & Data Collection Utilities.
 * gtag.js loads first-party through the Google tag gateway (src/app/a3k);
 * consent defaults live in src/app/layout.tsx. Page views and outbound
 * clicks come from GA4 enhanced measurement. This module adds Core Web Vitals
 * and the funnel events (play_in_telegram, share, puzzles, FAQ, scroll).
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export { GA_MEASUREMENT_ID };

/**
 * Safe gtag wrapper that checks for browser environment and gtag availability.
 */
export function gtag(...args: unknown[]): void {
  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag(...args);
  }
}

/**
 * Generic GA4 custom event dispatcher.
 */
export function trackEvent(
  action: string,
  params: Record<string, unknown> = {},
): void {
  gtag("event", action, params);
}

const GTM_STORAGE_KEY = "w3c_gtm_attribution_v1";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

export interface GtmAttribution {
  landing_path?: string;
  social_channel?: SocialChannel;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
}

function detectSocialChannel(utmSource?: string, referrer?: string): SocialChannel | undefined {
  const src = (utmSource || "").trim().toLowerCase();
  if (src === "yt" || src.includes("youtube")) return "yt";
  if (src === "ig" || src.includes("instagram")) return "ig";
  if (src === "fb" || src.includes("facebook") || src === "meta") return "fb";
  if (src === "x" || src.includes("twitter")) return "x";
  if (src === "tg" || src.includes("telegram")) return "tg";

  if (referrer) {
    try {
      const host = new URL(referrer).hostname.toLowerCase();
      if (host === "youtu.be" || host.endsWith("youtube.com")) return "yt";
      if (host.endsWith("instagram.com")) return "ig";
      if (host.endsWith("facebook.com") || host.endsWith("fb.com")) return "fb";
      if (host === "t.co" || host.endsWith("x.com") || host.endsWith("twitter.com")) return "x";
      if (host === "t.me" || host.endsWith("telegram.org")) return "tg";
    } catch {
      // Ignore malformed referrer strings.
    }
  }
  return undefined;
}

/**
 * Captures first-touch GTM campaign UTMs + allowlisted social channel into
 * sessionStorage so downstream Telegram handoffs credit YouTube/IG/FB/X
 * without exposing visitor IDs or arbitrary URL strings.
 */
export function captureGtmAttribution(): void {
  if (typeof window === "undefined") return;
  try {
    const existingRaw = window.sessionStorage.getItem(GTM_STORAGE_KEY);
    const existing: GtmAttribution = existingRaw ? (JSON.parse(existingRaw) as GtmAttribution) : {};
    const params = new URLSearchParams(window.location.search);
    const next: GtmAttribution = {
      landing_path: existing.landing_path || window.location.pathname,
      ...existing,
    };
    let changed = !existing.landing_path;
    for (const key of UTM_KEYS) {
      const value = params.get(key)?.trim().slice(0, 120);
      if (value && next[key] !== value) {
        next[key] = value;
        changed = true;
      }
    }
    if (!next.social_channel) {
      const detected = detectSocialChannel(next.utm_source, document.referrer);
      if (detected) {
        next.social_channel = detected;
        changed = true;
      }
    }
    if (changed) {
      window.sessionStorage.setItem(GTM_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function resolveAttributedLaunchParam(baseParam: WebsiteLaunchParameter): WebsiteLaunchParameter {
  captureGtmAttribution();
  const ch = getGtmAttribution().social_channel;
  if (!ch || !(ch in SOCIAL_WEB_CAMPAIGNS)) return baseParam;
  const map = SOCIAL_WEB_CAMPAIGNS[ch];
  if (baseParam === WEBSITE_CAMPAIGNS.academy) return map.academy;
  if (baseParam === WEBSITE_CAMPAIGNS.play || baseParam === "arena") return map.play;
  return map.home;
}

export function getGtmAttribution(): GtmAttribution {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(GTM_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GtmAttribution) : {};
  } catch {
    return {};
  }
}

/**
 * Tracks a website click toward Telegram. This is a handoff attempt, not a
 * confirmed Telegram arrival, registered player, game, or revenue event.
 */
export function trackPlayClick(location: string, startapp: WebsiteLaunchParameter): void {
  const destination = telegramLink(startapp);
  const attribution = getGtmAttribution();

  // Keep the established event name for trend continuity; classify its stage
  // explicitly so a click cannot be reported as an acquired player or income.
  trackEvent("play_in_telegram", {
    funnel_stage: "telegram_handoff_click",
    click_location: location,
    startapp_param: startapp,
    destination_url: destination,
    ...attribution,
    device_type:
      typeof window !== "undefined" && window.innerWidth < 1024
        ? "mobile"
        : "desktop",
  });
}

/**
 * Interactive chess puzzle telemetry (move attempts, solutions, reveals, hints).
 */
export function trackPuzzleInteraction(
  puzzleId: string,
  action: "start" | "move_try" | "solve" | "reveal" | "hint" | "switch",
  extra: Record<string, unknown> = {},
): void {
  trackEvent("chess_puzzle_interaction", {
    puzzle_id: puzzleId,
    puzzle_action: action,
    ...extra,
  });

  if (action === "solve") {
    trackEvent("unlock_achievement", {
      achievement_id: `puzzle_solved_${puzzleId}`,
      event_category: "engagement",
    });
  }
}

/**
 * Viral share tracking (Telegram forward, Copy link, X post).
 */
export function trackShareClick(
  method: "telegram" | "x" | "copy_link",
  context: string,
  url: string,
): void {
  trackEvent("share", {
    funnel_stage: method === "copy_link" ? "copy_completed" : "share_intent",
    method,
    content_type: context,
    item_id: url,
    ...getGtmAttribution(),
  });
}

/**
 * FAQ interaction tracking to analyze user information gaps.
 */
export function trackFaqToggle(question: string, isOpen: boolean): void {
  if (isOpen) {
    trackEvent("faq_expand", {
      question_title: question.slice(0, 100),
    });
  }
}

/**
 * Scroll depth milestone telemetry (25%, 50%, 75%, 90%, 100%).
 */
export function trackScrollDepth(depthPercent: number, pagePath: string): void {
  trackEvent("scroll_depth", {
    depth_percent: depthPercent,
    page_path: pagePath,
  });
}

/**
 * Core Web Vitals field data (LCP, INP, CLS, FCP, TTFB) in the GA4 shape
 * recommended by Google's web-vitals guide. `value` carries the delta so
 * summing it per page gives the final value; CLS is scaled by 1000 because
 * GA4 event values are integers.
 */
export function trackWebVitals(metric: {
  id: string;
  name: string;
  value: number;
  delta: number;
  rating?: string;
}): void {
  const scale = metric.name === "CLS" ? 1000 : 1;
  trackEvent("web_vitals", {
    metric_name: metric.name,
    metric_id: metric.id,
    metric_value: Math.round(metric.value * scale),
    metric_delta: Math.round(metric.delta * scale),
    metric_rating: metric.rating || "unknown",
    value: Math.round(metric.delta * scale),
    non_interaction: true,
  });
}
