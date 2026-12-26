import Link from "next/link";
import { Logo } from "./Logo";
import { PlayButton } from "./PlayButton";
import { home } from "@/content/home";
import { SITE, telegramLink, WEBSITE_CAMPAIGNS } from "@/lib/config";
import { qrSvg } from "@/lib/qr";
import { Badge } from "./ui/Badge";
import { Icon, type IconName } from "@/icons";

const CHANNELS: readonly {
  href: string;
  label: string;
  ariaLabel: string;
  analytics: string;
  icon?: IconName;
  github?: boolean;
}[] = [
  {
    href: telegramLink(WEBSITE_CAMPAIGNS.footer),
    label: "Bot",
    ariaLabel: "Open Telegram bot",
    analytics: "Footer Channel: Telegram Bot",
    icon: "telegram-logo",
  },
  {
    href: SITE.telegramChannel,
    label: "News",
    ariaLabel: "Join Announcements channel",
    analytics: "Footer Channel: Announcements Channel",
    icon: "lightning",
  },
  {
    href: SITE.telegramChat,
    label: "Chat",
    ariaLabel: "Join Community chat",
    analytics: "Footer Channel: Player Community Chat",
    icon: "chats-circle",
  },
  {
    href: SITE.treasuryExplorerUrl,
    label: "TON Explorer",
    ariaLabel: "Open the Tonviewer blockchain explorer on TON",
    analytics: "Footer Channel: TON Explorer",
    icon: "wallet",
  },
  {
    href: "https://github.com/VladislavBrodsky/ChessTGBot",
    label: "GitHub",
    ariaLabel: "View open source repository on GitHub",
    analytics: "Footer Channel: GitHub Repo",
    github: true,
  },
];

export async function Footer() {
  const footerQr = await qrSvg(telegramLink(WEBSITE_CAMPAIGNS.qr));

  return (
    <footer className="shell-wide pb-28 pt-4 sm:pt-6 lg:pb-8">
      <div data-surface="ink" className="site-footer-panel">
        {/* Top Architectural Brand + Primary Launch Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <div className="flex flex-wrap items-center gap-4">
            <Logo inverse />
            <p className="hidden max-w-[34ch] text-caption text-fg-muted sm:block">
              Server-validated chess inside Telegram. Free Coach practice and optional equal-stake USDT matches.
            </p>
          </div>
          <PlayButton variant="primary" size="md" trackingLocation="footer_header" className="w-full sm:w-auto" />
        </div>

        {/* Navigation Columns + Channel Rail + Desktop QR */}
        <div className="grid items-start gap-8 py-6 lg:grid-cols-[1fr_auto] lg:gap-12">
          <div className="min-w-0 space-y-6">
            <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
              {home.footer.columns.map((col, index) => (
                <div
                  key={col.title}
                  className={`space-y-2 ${index === 2 ? "col-span-2 border-t border-line pt-4 sm:col-span-1 sm:border-t-0 sm:pt-0" : ""}`}
                >
                  <p className="font-mono text-overline font-semibold uppercase text-fg-muted">
                    {col.title}
                  </p>
                  <ul className={`grid gap-0.5 ${index === 2 ? "grid-cols-2 gap-x-6 sm:grid-cols-1" : ""}`}>
                    {col.links.map((l) => {
                      const isExternal = l.href.startsWith("http");
                      return (
                        <li key={l.label}>
                          {isExternal ? (
                            <a
                              href={l.href}
                              className="link inline-flex min-h-11 min-w-11 items-center py-1 text-caption sm:text-body-sm text-fg-muted hover:text-fg transition-colors"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {l.label}
                            </a>
                          ) : (
                            <Link
                              href={l.href}
                              className="link inline-flex min-h-11 min-w-11 items-center py-1 text-caption sm:text-body-sm text-fg-muted hover:text-fg transition-colors"
                            >
                              {l.label}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>

            {/* Clean Architectural Channel Strip (single-line rail on narrow mobile) */}
            <div className="legal-jump-rail border-t border-line pt-5">
              {CHANNELS.map((ch) => (
                <a
                  key={ch.label}
                  href={ch.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={ch.ariaLabel}
                  data-analytics-label={ch.analytics}
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-control border border-line bg-elevated px-3 text-caption font-medium text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                >
                  {ch.github ? (
                    <svg className="size-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                    </svg>
                  ) : ch.icon ? (
                    <Icon name={ch.icon} size={16} className="shrink-0" />
                  ) : null}
                  <span>{ch.label}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="hidden max-w-40 text-center lg:block">
            <div className="inline-block rounded-media bg-white border border-line p-2.5">
              <div
                className="size-24 [&>svg]:size-full"
                dangerouslySetInnerHTML={{ __html: footerQr }}
                role="img"
                aria-label="QR code that opens Web3Chess in Telegram"
              />
            </div>
            <p className="mt-2 text-caption font-medium text-fg">Scan to play</p>
          </div>
        </div>

        {/* Legal Disclaimers & Copyright */}
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <Badge tone="outline">18+ wager matches</Badge>
          <p className="max-w-[85ch] text-caption text-fg-muted">
            {`${home.footer.legal} © ${new Date().getFullYear()} ${SITE.name}.`}
          </p>
        </div>
      </div>
    </footer>
  );
}
