"use client";

import React, { useState, useRef, useSyncExternalStore } from "react";
import { campaignForCta, telegramLink, WEBSITE_CAMPAIGNS } from "@/lib/config";
import { resolveAttributedLaunchParam, trackPlayClick } from "@/lib/analytics";
import { TelegramIcon } from "./icons";
import { buttonClass } from "./ui/button-styles";

const noopSubscribe = () => () => {};

type Props = {
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "onDark" | "ghost";
  startapp?: "arena";
  label?: string;
  className?: string;
  trackingLocation?: string;
};

interface Ripple {
  x: number;
  y: number;
  size: number;
  key: number;
}

export function PlayButton({
  size = "md",
  variant = "primary",
  startapp,
  label = "Play in Telegram",
  className = "",
  trackingLocation = "play_button",
}: Props) {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const rippleSequence = useRef(0);
  const baseParameter = startapp === "arena" ? WEBSITE_CAMPAIGNS.play : campaignForCta(trackingLocation);
  const launchParameter = useSyncExternalStore(
    noopSubscribe,
    () => resolveAttributedLaunchParam(baseParameter),
    () => baseParameter,
  );

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackPlayClick(trackingLocation, launchParameter);

    if (!e.detail || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rippleSize = Math.max(rect.width, rect.height) * 2;
    const x = e.clientX - rect.left - rippleSize / 2;
    const y = e.clientY - rect.top - rippleSize / 2;

    const newRipple = { x, y, size: rippleSize, key: ++rippleSequence.current };
    setRipples([newRipple]);
  };

  const rippleColor =
    variant === "ghost"
      ? "rgba(0, 0, 0, 0.12)"
      : "rgba(255, 255, 255, 0.4)";

  return (
    <a
      href={telegramLink(launchParameter)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      data-analytics-label={trackingLocation}
      data-track-cta="play_in_telegram"
      className={`relative overflow-hidden cursor-pointer ${buttonClass(variant === "ghost" ? "secondary" : "primary", className, size)}`}
    >
      <TelegramIcon className={`relative z-10 ${size === "lg" ? "size-5" : "size-4"}`} />
      <span className="relative z-10 flex items-center gap-2">{label}</span>
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        {ripples.map((ripple) => (
          <span
            key={ripple.key}
            onAnimationEnd={() => setRipples([])}
            className="animate-rippling absolute rounded-full"
            style={
              {
                width: `${ripple.size}px`,
                height: `${ripple.size}px`,
                top: `${ripple.y}px`,
                left: `${ripple.x}px`,
                backgroundColor: rippleColor,
                transform: "scale(0)",
                "--duration": "600ms",
              } as React.CSSProperties
            }
          />
        ))}
      </span>
    </a>
  );
}
