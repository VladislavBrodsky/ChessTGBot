import { qrSvg } from "@/lib/qr";
import { SITE, telegramLink, WEBSITE_CAMPAIGNS } from "@/lib/config";
import { QrDockClient } from "@/components/QrDockClient";

/**
 * Fixed bottom-end QR dock & laptop QR launch pill.
 * Generates the QR SVG on the server and delegates interactive modal opening to QrDockClient.
 */
export async function QrDock() {
  const href = telegramLink(WEBSITE_CAMPAIGNS.qr);
  const svg = await qrSvg(href);
  return <QrDockClient href={href} svg={svg} webUrl={`${SITE.appUrl}/en/login`} />;
}
