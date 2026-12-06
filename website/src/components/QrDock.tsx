import { qrSvg } from "@/lib/qr";
import { telegramLink, WEBSITE_CAMPAIGNS } from "@/lib/config";

/**
 * Fixed bottom-end QR dock. Compact, centered, and unobtrusive.
 * Shown at 1600px+ where the shell leaves a clear side gutter.
 * At narrower widths the footer still provides a desktop QR.
 */
export async function QrDock() {
  const svg = await qrSvg(telegramLink(WEBSITE_CAMPAIGNS.qr));
  return (
    <aside
      aria-label="Scan to play in Telegram"
      className="fixed bottom-5 end-5 z-50 hidden flex-col items-center justify-center rounded-media border border-line bg-surface/95 p-3 backdrop-blur-md [box-shadow:0_12px_28px_-8px_rgba(0,0,0,0.12)] min-[1600px]:flex"
    >
      <div
        className="mx-auto flex size-20 items-center justify-center rounded-control bg-white p-1 [&_svg]:block [&_svg]:size-full"
        dangerouslySetInnerHTML={{ __html: svg }}
        role="img"
        aria-label="QR code that opens Web3Chess in Telegram"
      />
      <div className="mt-2 w-full text-center">
        <p className="font-mono text-overline font-bold uppercase text-fg leading-tight">
          Scan to play
        </p>
      </div>
    </aside>
  );
}
