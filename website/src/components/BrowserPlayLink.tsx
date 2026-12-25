"use client";

import { Icon } from "@/icons";
import { buttonClass } from "@/components/ui/button-styles";
import { getGtmAttribution, trackEvent } from "@/lib/analytics";

export function BrowserPlayLink({
  href,
  trackingLocation,
  size = "lg",
  className = "w-full",
  label = "Play in browser",
}: {
  href: string;
  trackingLocation: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-analytics-label={trackingLocation}
      data-track-cta="play_in_browser"
      onClick={() =>
        trackEvent("play_in_browser", {
          funnel_stage: "browser_handoff_click",
          click_location: trackingLocation,
          destination_url: href,
          ...getGtmAttribution(),
        })
      }
      className={buttonClass("secondary", className, size)}
    >
      {label}
      <Icon name="arrow-up-right" size={size === "lg" ? 18 : 16} />
    </a>
  );
}
