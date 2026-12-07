import { qrSvg } from "@/lib/qr";
import { telegramLink, WEBSITE_CAMPAIGNS } from "@/lib/config";
import { ShineBorder } from "@/components/magicui/shine-border";

/**
 * Fixed bottom-end QR dock. Compact, centered, and unobtrusive.
 * Shown at 1600px+ where the shell leaves a clear side gutter.
 * At narrower widths the footer still provides a desktop QR.
 */
export async function QrDock() {
  const href = telegramLink(WEBSITE_CAMPAIGNS.qr);
  const svg = await qrSvg(href);
  return (
    <aside
      aria-label="Scan to play in Telegram"
      className="fixed bottom-5 end-5 z-50 hidden flex-col items-center justify-center overflow-hidden rounded-media border border-mint-border/70 bg-surface/95 p-3 backdrop-blur-md [box-shadow:0_12px_28px_-8px_rgba(0,0,0,0.12)] min-[1600px]:flex"
    >
      <ShineBorder duration={12} borderWidth={1} />
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open Web3Chess in Telegram"
        className="relative z-10 flex flex-col items-center"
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
      </a>
    </aside>
  );
}
