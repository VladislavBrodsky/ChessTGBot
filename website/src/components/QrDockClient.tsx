"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/icons";
import { ShineBorder } from "@/components/magicui/shine-border";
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
      setVisible(window.scrollY > 280);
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
      {/* Compact laptop/desktop bridge pill (1024px-1599px) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Telegram QR code and launch options"
        aria-hidden={!visible}
        tabIndex={visible ? 0 : -1}
        className={`group fixed bottom-5 end-5 z-50 hidden items-center gap-1.5 rounded-full border border-mint-border bg-surface/95 px-3 py-2 text-caption font-semibold text-fg backdrop-blur-md transition-[opacity,transform,background-color] duration-200 hover:bg-inset min-[1024px]:flex min-[1600px]:hidden ${
          visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <i className="size-1.5 rounded-full bg-win-fill" aria-hidden="true" />
        <Icon name="qr-code" size={16} className="text-fg-win" />
        <span>QR</span>
        <span className="max-w-0 overflow-hidden whitespace-nowrap transition-all duration-200 group-hover:max-w-16 group-focus-visible:max-w-16">
          · Play
        </span>
      </button>

      {/* Wide-screen side-gutter QR dock (1600px+) */}
      <aside
        aria-label="Scan to play in Telegram"
        aria-hidden={!visible}
        className={`fixed bottom-5 end-5 z-50 hidden flex-col items-center justify-center overflow-hidden rounded-media border border-mint-border bg-surface/95 p-3 backdrop-blur-md transition-[opacity,transform] duration-200 min-[1600px]:flex ${
          visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <ShineBorder duration={12} borderWidth={1} />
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
            <i className="size-1.5 rounded-full bg-win-fill" aria-hidden="true" />
            <p className="font-mono text-overline font-bold uppercase text-fg leading-tight">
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
