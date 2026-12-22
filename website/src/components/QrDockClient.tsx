"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/icons";
import { Modal } from "@/components/ui/Modal";
import { PlayButton } from "@/components/PlayButton";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { buttonClass } from "@/components/ui/button-styles";

export function QrDockClient({
  href,
  svg,
  webUrl,
}: {
  href: string;
  svg: string;
  webUrl: string;
}) {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const footer = document.querySelector<HTMLElement>("footer");
      const footerVisible = footer ? footer.getBoundingClientRect().top < window.innerHeight + 24 : false;
      setVisible(window.scrollY > 360 && !footerVisible);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <>
      {/* Compact laptop/desktop bridge pill (1024px-1599px) — cleanly inset, zero right-edge clip */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Telegram QR code and launch options"
        aria-hidden={!visible}
        tabIndex={visible ? 0 : -1}
        style={{ insetInlineEnd: "max(1.25rem, env(safe-area-inset-right))" }}
        className={`group fixed bottom-5 z-40 hidden min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface/95 px-3.5 py-2 text-caption font-semibold text-fg backdrop-blur-md transition-[opacity,transform,background-color,border-color] duration-200 hover:border-mint-border hover:bg-elevated min-[1024px]:flex min-[1600px]:hidden ${
          visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <Icon name="qr-code" size={16} className="shrink-0 text-fg-win" />
        <span className="whitespace-nowrap">Scan QR</span>
      </button>

      {/* Wide-screen side-gutter QR dock (1600px+) */}
      <aside
        aria-label="Scan to play in Telegram"
        aria-hidden={!visible}
        style={{ insetInlineEnd: "max(1.25rem, env(safe-area-inset-right))" }}
        className={`fixed bottom-5 z-40 hidden flex-col items-center justify-center overflow-hidden rounded-media border border-line-strong bg-surface/95 p-3 backdrop-blur-md transition-[opacity,transform] duration-200 min-[1600px]:flex ${
          visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <button
          type="button"
          tabIndex={visible ? 0 : -1}
          onClick={() => setOpen(true)}
          aria-label="Expand Web3Chess Telegram QR code"
          className="relative z-10 flex cursor-pointer flex-col items-center bg-transparent border-0 p-0"
        >
          <div
            className="mx-auto flex size-20 items-center justify-center rounded-control border border-line bg-white p-1 [&_svg]:block [&_svg]:size-full"
            dangerouslySetInnerHTML={{ __html: svg }}
            role="img"
            aria-label="QR code that opens Web3Chess in Telegram"
          />
          <div className="mt-2 flex items-center justify-center gap-1.5">
            <p className="font-mono text-overline font-semibold uppercase text-fg-muted leading-tight">
              Scan to play
            </p>
          </div>
        </button>
      </aside>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="Instant Mobile & Desktop Launch"
        title="Scan to play in Telegram"
        icon="qr-code"
        footer={
          <div className="grid gap-2 sm:grid-cols-2">
            <PlayButton size="md" trackingLocation="qr_modal" className="w-full" />
            <a
              href={webUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass("secondary", "w-full", "md")}
            >
              Play in browser
              <Icon name="arrow-up-right" size={16} />
            </a>
          </div>
        }
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <div
            className="flex size-44 items-center justify-center rounded-media border border-line bg-white p-2.5 [&_svg]:block [&_svg]:size-full"
            dangerouslySetInnerHTML={{ __html: svg }}
            role="img"
            aria-label="QR code that opens Web3Chess in Telegram"
          />
          <p className="max-w-[36ch]">
            Point your phone camera at this QR code to launch Web3Chess inside Telegram with zero app store downloads or passwords.
          </p>
          <CopyLinkButton href={href} label="Copy Telegram invite link" />
        </div>
      </Modal>
    </>
  );
}
