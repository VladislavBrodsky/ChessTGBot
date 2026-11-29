'use client';

import TonConnectProvider from '@/components/TonConnectProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useState, useEffect, useRef } from "react";
import { FaArrowDown, FaCheck, FaCopy, FaWallet } from "react-icons/fa";
import { FiChevronRight } from "react-icons/fi";
import { useTonConnectUI, useTonWallet } from "@tonconnect/ui-react";
import { apiFetch } from "@/lib/api";
import { copyToClipboard } from "@/lib/clipboard";
import { telegramHaptic } from "@/lib/telegram";
import { Drawer } from "@/components/ui/Drawer";
import { useUser } from "@/context/UserContext";
import { useToast } from "@/context/ToastContext";
import { useTranslations } from "next-intl";

export interface WalletSelectorModalProps {
  onClose: () => void;
  onConnected?: () => void;
  onDeposit?: () => void;
  tw: any;
}

/**
 * TON Connect compatible wallets. Platform deposits settle in USDT on TON.
 */
const WALLETS = [
  {
    app_name: "gramwallet",
    name: "Gram Wallet",
    subtitle: "gramwallet.io · Official GRAM wallet",
    featured: true,
    badge: "GRAM",
    iconUrl: "https://static.gramwallet.io/gramwallet/icon-288.png",
  },
  {
    app_name: "telegram-wallet",
    name: "Wallet",
    subtitle: "by Telegram · Built-in",
    featured: false,
    badge: null,
    iconUrl: "https://wallet.tg/images/logo-288.png",
  },
  {
    app_name: "tonkeeper",
    name: "Tonkeeper",
    subtitle: "tonkeeper.com",
    featured: false,
    badge: null,
    iconUrl: "https://tonkeeper.com/assets/tonconnect-icon.png",
  },
  {
    app_name: "mytonwallet",
    name: "MyTonWallet",
    subtitle: "mytonwallet.io",
    featured: false,
    badge: null,
    iconUrl: "https://static.mywallet.io/mywallet/icon-288.png",
  },
];

function WalletSelectorModalContent({
  onClose,
  onConnected,
  onDeposit,
  tw,
}: WalletSelectorModalProps) {
  const [tonConnectUI] = useTonConnectUI();
  const wallet = useTonWallet();
  const [connecting, setConnecting] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [brokenIcons, setBrokenIcons] = useState<Record<string, boolean>>({});
  const { stats } = useUser();
  const toast = useToast();
  const ti = useTranslations('Index');
  const tc = useTranslations('Common');
  const feedback = useRef({ onConnected, toast, ti });
  useEffect(() => { feedback.current = { onConnected, toast, ti }; }, [onConnected, toast, ti]);
  const address = wallet?.account.address;
  const telegramId = Number(stats?.telegram_id);

  // Saving a wallet is attributed to the API-confirmed account. Callback
  // changes after balance refresh must not start another save/request loop.
  useEffect(() => {
    if (!address || !Number.isSafeInteger(telegramId) || telegramId <= 0) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await apiFetch('/api/v1/users/wallet', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ telegram_id: telegramId, wallet_address: address }),
        });
        if (!res.ok) throw new Error('Wallet account sync unavailable');
        if (!cancelled) { setConnecting(null); feedback.current.onConnected?.(); }
      } catch {
        if (!cancelled) feedback.current.toast.error(feedback.current.ti('action_failed'));
      }
    })();
    return () => { cancelled = true; };
  }, [address, telegramId]);

  const handleSelectWallet = async (appName: string) => {
    telegramHaptic('selection');
    setConnecting(appName);
    try {
      await tonConnectUI.openSingleWalletModal(appName);
    } catch {
      try {
        await tonConnectUI.openModal();
      } catch {
        // ignore
      }
    } finally {
      setConnecting(null);
    }
  };

  const handleDisconnect = async () => {
    telegramHaptic('medium');
    await tonConnectUI.disconnect();
  };

  const getShortAddress = (addr: string) =>
    addr.length > 14 ? `${addr.slice(0, 6)}…${addr.slice(-6)}` : addr;

  const copyAddress = () => {
    if (wallet?.account.address) {
      copyToClipboard(wallet.account.address).then((ok) => {
        if (!ok) return;
        telegramHaptic('light');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title={wallet ? tw('connected_status') : tw('connect_title')}
      description="TON Connect"
    >
      <div className="space-y-4">
        {/* ── CONNECTED STATE ── */}
        {wallet ? (
          <div className="space-y-3">
            <div className="rounded-2xl border border-brand-emerald-opacity-20 bg-brand-emerald-opacity-10 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="ui-icon-tile ui-icon-tile--success shrink-0">
                  <FaCheck size={15} aria-hidden="true" />
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-caption font-semibold text-brand-muted">
                    {tw('connected_status')}
                  </span>
                  <span className="text-sm font-semibold font-mono truncate text-brand-primary" dir="ltr">
                    <bdi>{getShortAddress(wallet.account.address)}</bdi>
                  </span>
                </div>
              </div>

              <button
                type="button"
                aria-label={copied ? tc('copied') : tw('copy_address')}
                onClick={copyAddress}
                className="ui-tap-target min-h-11 shrink-0 inline-flex items-center gap-1.5 px-3 rounded-xl bg-brand-surface border border-brand-border text-caption font-semibold text-brand-primary hover:bg-brand-elevated transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <FaCheck size={12} className="text-brand-success" aria-hidden="true" />
                    <span className="text-brand-success font-bold">{tc('copied')}</span>
                  </>
                ) : (
                  <>
                    <FaCopy size={12} className="text-brand-muted" aria-hidden="true" />
                    <span>{tc('copy')}</span>
                  </>
                )}
              </button>
            </div>

            {onDeposit && (
              <Button
                variant="primary"
                size="lg"
                leftIcon={<FaArrowDown size={14} />}
                onClick={onDeposit}
                className="w-full"
              >
                {tw('deposit_invoice')}
              </Button>
            )}

            <Button
              variant="destructive"
              size="md"
              onClick={handleDisconnect}
              className="w-full"
            >
              {tw('disconnect_wallet')}
            </Button>
          </div>
        ) : (
          /* ── WALLET PICKER ── */
          <div className="space-y-3">
            <p className="text-caption text-brand-muted leading-snug">
              {tw('connect_desc')}
            </p>

            <div className="space-y-2">
              {WALLETS.map((w) => {
                const isConnectingThis = connecting === w.app_name;
                return (
                  <button
                    type="button"
                    key={w.app_name}
                    onClick={() => handleSelectWallet(w.app_name)}
                    disabled={connecting !== null}
                    className={`ui-tap-target w-full rounded-2xl border p-3.5 flex items-center gap-3.5 text-start transition-colors cursor-pointer disabled:opacity-50 ${
                      w.featured
                        ? 'border-brand-emerald-opacity-20 bg-brand-emerald-opacity-10 hover:bg-brand-elevated'
                        : 'border-brand-border bg-brand-elevated hover:bg-brand-surface'
                    }`}
                  >
                    {brokenIcons[w.app_name] ? (
                      <span className="ui-icon-tile shrink-0">
                        <FaWallet size={16} aria-hidden="true" />
                      </span>
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={w.iconUrl}
                        alt=""
                        width={44}
                        height={44}
                        className="w-11 h-11 rounded-xl shrink-0 object-cover bg-brand-surface border border-brand-border"
                        onError={() => setBrokenIcons((prev) => ({ ...prev, [w.app_name]: true }))}
                      />
                    )}

                    <div className="flex flex-col flex-1 min-w-0 gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-brand-primary">
                          {w.name}
                        </span>
                        {w.badge && (
                          <Badge variant="emerald">{w.badge}</Badge>
                        )}
                      </div>
                      <span className="text-caption text-brand-muted truncate w-full">
                        {w.subtitle}
                      </span>
                    </div>

                    <div className="shrink-0 w-5 flex items-center justify-center text-brand-muted">
                      {isConnectingThis ? (
                        <span
                          aria-hidden="true"
                          className="w-4 h-4 rounded-full border-2 border-brand-primary border-t-transparent animate-spin"
                        />
                      ) : (
                        <FiChevronRight size={18} aria-hidden="true" className="rtl:rotate-180" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-caption text-brand-muted text-center pt-1">
              {tw('powered_by_ton_connect')}
            </p>
          </div>
        )}
      </div>
    </Drawer>
  );
}

export default function WalletSelectorModal(props: WalletSelectorModalProps) {
  return <TonConnectProvider><WalletSelectorModalContent {...props} /></TonConnectProvider>;
}
