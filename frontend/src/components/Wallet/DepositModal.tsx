'use client';

import TonConnectProvider from '@/components/TonConnectProvider';

import { useState, useEffect, useRef, useCallback, useId, useMemo } from "react";
import { createPortal } from "react-dom";
import { FaWallet } from "react-icons/fa";
import { FiAlertCircle, FiArrowRight, FiCheckCircle } from "react-icons/fi";
import { SiTether } from "react-icons/si";
import { apiFetch } from "@/lib/api";
import { telegramHaptic } from "@/lib/telegram";
import { copyToClipboard } from "@/lib/clipboard";
import { logTelemetryEvent } from "@/lib/telemetry";
import { useTonConnectUI, useTonWallet } from '@tonconnect/ui-react';
import { beginCell, Address, Cell } from '@ton/core';
import { useNavbarHideWhileMounted } from "@/context/NavbarContext";
import { useUser } from "@/context/UserContext";
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Drawer } from '@/components/ui/Drawer';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

import {
  DepositSuccessView,
  ManualDepositSection,
} from './deposit';

class DepositFeedbackError extends Error {}

type DepositTab = 'crypto' | 'direct';

// Card checkout happens outside the Mini App (Telegram opens Stripe in its
// browser), so the player returns to a modal that knows nothing about the
// payment. Remember the session, and keep asking the server about it, so the
// balance and a success screen appear without the player doing anything.
// verify-session asks Stripe and credits through the idempotent server path.
const PENDING_STRIPE_KEY = 'deposit_pending_stripe';
const PENDING_STRIPE_MAX_AGE_MS = 30 * 60 * 1000;

type PendingStripe = { sessionId: string; startedAt: number };

function readPendingStripe(): PendingStripe | null {
  try {
    const raw = typeof window !== 'undefined' ? window.sessionStorage.getItem(PENDING_STRIPE_KEY) : null;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.sessionId !== 'string' || typeof parsed?.startedAt !== 'number') return null;
    if (Date.now() - parsed.startedAt > PENDING_STRIPE_MAX_AGE_MS) {
      window.sessionStorage.removeItem(PENDING_STRIPE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writePendingStripe(pending: PendingStripe | null) {
  try {
    if (pending) window.sessionStorage.setItem(PENDING_STRIPE_KEY, JSON.stringify(pending));
    else window.sessionStorage.removeItem(PENDING_STRIPE_KEY);
  } catch {
    // Storage can be unavailable in some WebViews; polling still works in memory.
  }
}

export interface DepositModalProps {
  onClose: () => void;
  onSuccess: () => void;
  walletAddress?: string;
  chosenWager?: number;
  walletBalance?: number;
}

// USDT-only settlement: the platform credits deposits solely in USDT (1:1 USD).
// The backend rejects any other asset (see wallet.py _is_usdt_master), so the UI
// must only ever settle USDT. Users holding BTC/ETH can bridge into their OWN
// TON wallet, then use this same verified deposit path. Volatile assets and
// third-party bridge status are never credited directly.
const USDT_ASSET = {
  symbol: 'USDT',
  name: 'Tether USDT',
  decimals: 6,
  master: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs',
} as const;

const BASE_QUICK_AMOUNTS = ['5', '10', '25', '50'] as const;

function formatShortAddress(addr: string): string {
  const clean = addr.trim();
  if (!clean) return '';
  return clean.length > 14 ? `${clean.slice(0, 6)}…${clean.slice(-4)}` : clean;
}

function DepositModalContent({
  onClose,
  onSuccess,
  walletAddress,
  chosenWager,
  walletBalance,
}: DepositModalProps) {
  useNavbarHideWhileMounted();
  const tw = useTranslations('Wallet');
  const tc = useTranslations('Common');
  const ti = useTranslations('Index');
  const [tonConnectUI] = useTonConnectUI();
  const wallet = useTonWallet();
  const { walletAddress: linkedWalletAddress } = useUser();
  const amountInputId = useId();

  // A player without a TON wallet cannot use the connected-wallet tab, and most
  // newcomers have none, so they open on manual transfer. Most call sites omit the
  // walletAddress prop, so the account's linked wallet is the real signal. Decided
  // once at open: TonConnect restores its session asynchronously and tabs that
  // reorder under the player's thumb are worse than a stale default.
  const hasWallet = Boolean(walletAddress || linkedWalletAddress || wallet);
  const [tabOrder] = useState<DepositTab[]>(() =>
    hasWallet ? ['crypto', 'direct'] : ['direct', 'crypto']
  );
  const [activeTab, setActiveTab] = useState<DepositTab>(tabOrder[0]);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);
  const [windowDimensions, setWindowDimensions] = useState<{ width: number; height: number }>({ width: 400, height: 600 });
  const [verificationSuccess, setVerificationSuccess] = useState<boolean>(false);

  const hasShortfall = chosenWager !== undefined && walletBalance !== undefined && chosenWager > walletBalance;
  const shortfallGrossAmount = useMemo(() => {
    if (!hasShortfall) return null;
    return (Math.ceil((chosenWager! - walletBalance!) / 0.95) / 100).toFixed(2);
  }, [hasShortfall, chosenWager, walletBalance]);

  const [depositAmount, setDepositAmount] = useState<string>(() => shortfallGrossAmount ?? "10");

  const quickAmounts = useMemo(() => {
    if (
      shortfallGrossAmount &&
      !BASE_QUICK_AMOUNTS.some((preset) => Number(preset) === Number(shortfallGrossAmount))
    ) {
      return [shortfallGrossAmount, ...BASE_QUICK_AMOUNTS.slice(0, 3)];
    }
    return [...BASE_QUICK_AMOUNTS];
  }, [shortfallGrossAmount]);

  const [processing, setProcessing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [copiedAmount, setCopiedAmount] = useState<boolean>(false);
  const [copiedWallet, setCopiedWallet] = useState<boolean>(false);
  const [copiedMemo, setCopiedMemo] = useState<boolean>(false);
  const [memoConfirmed, setMemoConfirmed] = useState<boolean>(false);
  const [masterWallet, setMasterWallet] = useState<string>("");
  const [loadingDepositConfig, setLoadingDepositConfig] = useState(true);
  const [manualTxHash, setManualTxHash] = useState<string>("");

  const funnelStateRef = useRef<'opened' | 'initiated' | 'submitted' | 'completed'>('opened');
  const [gasGrantMsg, setGasGrantMsg] = useState<string>("");
  const [gasGrantBusy, setGasGrantBusy] = useState<boolean>(false);
  const [balanceTelegramId, setBalanceTelegramId] = useState<number | null>(null);
  const [balanceMemo, setBalanceMemo] = useState<string>("");

  // Destination and memo must come from the same authenticated balance response.
  const hasVerifiedAccountId = Boolean(masterWallet && balanceMemo && balanceTelegramId);
  const memoComment = balanceMemo;

  const parsedAmount = parseFloat(depositAmount);
  const isValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const platformFeeUsd = isValidAmount ? parsedAmount * 0.05 : 0;
  const creditedUsd = isValidAmount ? parsedAmount * 0.95 : 0;

  const connectedDisplayAddress = formatShortAddress(
    walletAddress || linkedWalletAddress || wallet?.account?.address || ''
  );

  useEffect(() => {
    logTelemetryEvent('deposit_modal_open', {
      source: chosenWager !== undefined ? 'wager_top_up' : 'wallet',
      chosen_wager: chosenWager,
      wallet_balance: walletBalance,
      default_tab: tabOrder[0],
      has_wallet: hasWallet,
    });
    // Opening the modal is a single lifecycle event. Subsequent prop changes
    // should not create duplicate funnel entries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectTab = (tab: DepositTab) => {
    if (tab !== activeTab) logTelemetryEvent('deposit_tab_selected', { tab, from: activeTab });
    setActiveTab(tab);
    setErrorMessage("");
  };

  const trackDepositInitiated = (method: string, amount: number) => {
    funnelStateRef.current = 'initiated';
    logTelemetryEvent('deposit_initiated', { method, amount_usd: amount });
  };

  const trackDepositCompleted = (method: string, creditedAmount: number) => {
    funnelStateRef.current = 'completed';
    logTelemetryEvent('deposit_completed', {
      method,
      credited_amount_cents: creditedAmount,
    });
  };

  const closeDeposit = () => {
    if (funnelStateRef.current === 'submitted') {
      logTelemetryEvent('deposit_submitted_pending', { method: activeTab });
    } else if (funnelStateRef.current !== 'completed') {
      logTelemetryEvent('deposit_abandoned', {
        stage: funnelStateRef.current,
        method: activeTab,
      });
    }
    onClose();
  };

  const loadDepositConfig = useCallback(async () => {
    setLoadingDepositConfig(true);
    setMasterWallet("");
    setBalanceMemo("");
    setBalanceTelegramId(null);
    try {
      const balanceRes = await apiFetch("/api/v1/wallet/balance");
      if (!balanceRes.ok) throw new Error("Balance request failed");
      const data = await balanceRes.json();
      const accountId = Number(data.telegram_id);
      const address = String(data.master_wallet_address || "");
      const memo = String(data.deposit_memo || "");
      Address.parse(address);
      if (!Number.isSafeInteger(accountId) || accountId <= 0 || memo !== `ref_${accountId}`) {
        throw new Error("Invalid deposit configuration");
      }
      setMasterWallet(address);
      setBalanceTelegramId(accountId);
      setBalanceMemo(memo);
    } catch (err) {
      console.error("Failed to load deposit configuration", err);
    } finally {
      setLoadingDepositConfig(false);
    }
  }, []);

  useEffect(() => { void loadDepositConfig(); }, [loadDepositConfig]);

  // Gas wall escape hatch: the platform sends a TON splash to wallets that
  // hold USDT but can't pay jetton-transfer gas (server-side gated).
  const handleGasGrant = async () => {
    if (gasGrantBusy) return;
    setGasGrantBusy(true);
    setGasGrantMsg("");
    try {
      const res = await apiFetch("/api/v1/wallet/gas-grant", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        telegramHaptic('success');
        setGasGrantMsg(tw('gas_sent'));
      } else {
        setGasGrantMsg(data.detail || tw('gas_unavailable'));
      }
    } catch {
      setGasGrantMsg(tw('gas_network_error'));
    } finally {
      setGasGrantBusy(false);
    }
  };

  const handleWeb3Deposit = async () => {
    if (!hasVerifiedAccountId) {
      setErrorMessage(tw('account_unavailable'));
      return;
    }
    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) {
      setErrorMessage(tw('invalid_amount'));
      return;
    }

    if (!wallet) {
      setErrorMessage(tw('connect_title'));
      return;
    }

    trackDepositInitiated('onchain_wallet', amt);
    setProcessing(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const tokensNeeded = amt;
      const amountUnits = BigInt(Math.round(tokensNeeded * Math.pow(10, USDT_ASSET.decimals)));

      if (amountUnits <= BigInt(0)) {
        throw new DepositFeedbackError(tw('invalid_amount'));
      }

      const attachedTon = "100000000"; // 0.1 TON gas fee attached for Jettons

      // Construct a comment cell using @ton/core
      const commentCell = beginCell()
        .storeUint(0, 32)
        .storeStringTail(memoComment)
        .endCell();

      // Pre-check user's on-chain USDT balance to prevent submitting transfers without enough tokens
      try {
        const balRes = await apiFetch(`/api/v1/wallet/onchain-balances?user_address=${encodeURIComponent(wallet.account.address)}`);
        if (balRes.ok) {
          const balData = await balRes.json();
          const usdtUnits = balData?.usdt_units ?? 0;
          const usdtBalance = usdtUnits / 1e6;
          if (usdtBalance < tokensNeeded) {
            throw new DepositFeedbackError(tw('token_balance_low', { balance: usdtBalance.toFixed(2), required: tokensNeeded.toFixed(2) }));
          }
        }
      } catch (balErr: any) {
        if (balErr instanceof DepositFeedbackError) {
          throw balErr;
        }
        // proceed if onchain balance lookup fails transiently
      }

      const jettonWalletRes = await apiFetch(
        `/api/v1/wallet/jetton-wallet?user_address=${encodeURIComponent(wallet.account.address)}&jetton_master=${encodeURIComponent(USDT_ASSET.master)}`,
      );
      if (!jettonWalletRes.ok) {
        throw new DepositFeedbackError(tw('address_lookup_failed'));
      }
      const jettonWalletData = await jettonWalletRes.json();
      const targetAddress = String(jettonWalletData.jetton_wallet_address || "");
      try {
        if (Address.parse(targetAddress).equals(Address.parse(masterWallet))) {
          throw new Error("Jetton wallet equals deposit wallet");
        }
      } catch {
        throw new DepositFeedbackError(tw('address_lookup_failed'));
      }

      // Construct standard Jetton transfer payload
      const transferPayload = beginCell()
        .storeUint(0x0f8a7ea5, 32) // opcode
        .storeUint(0, 64) // query_id
        .storeCoins(amountUnits) // amount
        .storeAddress(Address.parse(masterWallet)) // destination
        .storeAddress(Address.parse(wallet.account.address)) // response_destination
        .storeBit(0) // custom_payload
        .storeCoins(BigInt(50000000)) // forward_ton_amount (0.05 TON)
        .storeBit(1) // forward_payload in reference
        .storeRef(commentCell)
        .endCell();

      const payloadBase64 = transferPayload.toBoc().toString('base64');

      // Prompt wallet signature
      const result = await tonConnectUI.sendTransaction({
        validUntil: Math.floor(Date.now() / 1000) + 300,
        messages: [
          {
            address: targetAddress,
            amount: attachedTon,
            payload: payloadBase64
          }
        ]
      });
      funnelStateRef.current = 'submitted';
      logTelemetryEvent('deposit_submitted', {
        method: 'onchain_wallet',
        amount_usd: amt,
      });

      // Parse signed BOC and calculate hash
      const cell = Cell.fromBase64(result.boc);
      const messageHash = cell.hash().toString('hex');

      setSuccessMessage(tw('verifying_transaction'));
      telegramHaptic('medium');

      // Verify on backend
      const verifyRes = await apiFetch("/api/v1/wallet/deposit/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message_hash: messageHash
        })
      });

      if (verifyRes.ok) {
        const data = await verifyRes.json();
        trackDepositCompleted('onchain_wallet', data.credited_amount);
        setSuccessMessage(tw('deposit_credited', { amount: `$${(data.credited_amount / 100).toFixed(2)}` }));
        onSuccess();
        telegramHaptic('success');
        setTimeout(() => {
          closeDeposit();
          setSuccessMessage("");
        }, 3000);
      } else {
        await verifyRes.json().catch(() => ({}));

        if (verifyRes.status === 404) {
          // TonAPI might be lagging behind the blockchain.
          // Show a reassuring pending message.
          setErrorMessage("");
          setSuccessMessage(tw('pending_transaction'));
          telegramHaptic('success');
          setTimeout(() => { closeDeposit(); setSuccessMessage(""); }, 6000);
        } else {
          // A real validation error from the backend
          setSuccessMessage("");
          setErrorMessage(tw('verification_failed'));
          telegramHaptic('error');
        }
      }
    } catch (err: any) {
      console.error(err);
      setSuccessMessage("");
      let msg = err instanceof DepositFeedbackError ? err.message : tw('deposit_not_confirmed');
      const providerMessage = String(err.message || '').toLowerCase();
      if (providerMessage.includes('enough funds') || providerMessage.includes('insufficient funds')) {
        msg = tw('gas_fee_needed');
      }
      setErrorMessage(msg);
      telegramHaptic('error');
    } finally {
      setProcessing(false);
    }
  };

  const handleManualVerify = async () => {
    if (!hasVerifiedAccountId) {
      setErrorMessage(tw('account_unavailable'));
      return;
    }
    if (!manualTxHash.trim()) return;
    trackDepositInitiated('manual_transfer', parseFloat(depositAmount) || 0);
    funnelStateRef.current = 'submitted';
    logTelemetryEvent('deposit_submitted', {
      method: 'manual_transfer',
      amount_usd: parseFloat(depositAmount) || 0,
    });
    setProcessing(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      setSuccessMessage(tw('verifying_transaction'));
      telegramHaptic('medium');

      const verifyRes = await apiFetch("/api/v1/wallet/deposit/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message_hash: manualTxHash.trim()
        })
      });

      if (verifyRes.ok) {
        const data = await verifyRes.json();
        trackDepositCompleted('manual_transfer', data.credited_amount);
        setSuccessMessage(tw('deposit_credited', { amount: `$${(data.credited_amount / 100).toFixed(2)}` }));
        onSuccess();
        telegramHaptic('success');
        setManualTxHash("");
        setTimeout(() => {
          closeDeposit();
          setSuccessMessage("");
        }, 3000);
      } else {
        const errData = await verifyRes.json().catch(() => ({}));
        setSuccessMessage("");
        if (verifyRes.status === 404) {
          setErrorMessage("");
          setSuccessMessage(tw('pending_transaction'));
          telegramHaptic('success');
          setTimeout(() => {
            closeDeposit();
            setSuccessMessage("");
          }, 6000);
        } else {
          setErrorMessage(errData?.detail || tw('verification_failed'));
          telegramHaptic('error');
        }
      }
    } catch (err: any) {
      console.error(err);
      setSuccessMessage("");
      setErrorMessage(tw('verification_failed'));
      telegramHaptic('error');
    } finally {
      setProcessing(false);
    }
  };

  // Handle window resizing for full-screen confetti
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setWindowDimensions({ width: window.innerWidth, height: window.innerHeight });
    }
  }, []);

  const twRef = useRef(tw);
  twRef.current = tw;
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  const stripeFinishedRef = useRef<boolean>(false);

  const finishStripeDeposit = useCallback((creditedCents: number) => {
    if (stripeFinishedRef.current) return;
    stripeFinishedRef.current = true;
    writePendingStripe(null);
    trackDepositCompleted('stripe', creditedCents);
    setVerificationSuccess(true);
    setSuccessMessage(twRef.current('deposit_credited', { amount: `$${(creditedCents / 100).toFixed(2)}` }));
    setShowConfetti(true);
    telegramHaptic('success');
    onSuccessRef.current();

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('status') || url.searchParams.has('session_id')) {
        url.searchParams.delete('status');
        url.searchParams.delete('session_id');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
    }
  }, []);

  // Poll server to verify Stripe Checkout completion
  const verifyStripeSession = useCallback(async (sessionId: string) => {
    setProcessing(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await apiFetch(`/api/v1/wallet/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.status === "completed") {
          finishStripeDeposit(data.credited_amount);
        } else {
          let verified = false;
          for (let i = 0; i < 5; i++) {
            await new Promise(r => setTimeout(r, 2000));
            const retryRes = await apiFetch(`/api/v1/wallet/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`);
            if (retryRes.ok) {
              const retryData = await retryRes.json();
              if (retryData.status === "completed") {
                finishStripeDeposit(retryData.credited_amount);
                verified = true;
                break;
              }
            }
          }
          if (!verified) {
            setErrorMessage(twRef.current('pending_transaction'));
          }
        }
      } else {
        setErrorMessage(twRef.current('verification_failed'));
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(twRef.current('verification_failed'));
    } finally {
      setProcessing(false);
    }
  }, [finishStripeDeposit]);

  // Check URL parameters for Stripe checkout redirections or historical sessions on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const status = params.get('status');
      const sessionId = params.get('session_id');
      if (status === 'success' && sessionId) {
        verifyStripeSession(sessionId);
        return;
      }

      // Check for saved pending Stripe checkout session
      const saved = readPendingStripe();
      if (saved) {
        verifyStripeSession(saved.sessionId).then(() => {
          writePendingStripe(null);
        }).catch(() => {});
      }
    }
  }, [verifyStripeSession]);

  // Portaled to document.body so a transformed/filtered ancestor can never
  // scope this fixed overlay (the leaderboard-modal stacking trap).
  if (typeof document === 'undefined') return null;

  if (verificationSuccess) {
    return createPortal(
      <DepositSuccessView
        showConfetti={showConfetti}
        windowDimensions={windowDimensions}
        successMessage={successMessage}
        walletBalance={walletBalance}
        onClose={() => {
          setVerificationSuccess(false);
          setSuccessMessage("");
          closeDeposit();
        }}
      />,
      document.body
    );
  }

  const drawerDescription =
    !hasShortfall && typeof walletBalance === 'number' && Number.isFinite(walletBalance) ? (
      <>
        {tw('your_balance')}: <bdi className="font-semibold text-brand-primary tabular-nums">${(walletBalance / 100).toFixed(2)} USDT</bdi>
      </>
    ) : undefined;

  return (
    <Drawer
      isOpen
      title={tw('deposit_invoice')}
      description={drawerDescription}
      onClose={() => { if (!processing) closeDeposit(); }}
      maxHeight="90dvh"
    >
      <div className="space-y-4">
        {/* ── Contextual Shortfall Callout (when opened for a wager/upgrade) ── */}
        {hasShortfall && (
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-brand-border bg-brand-elevated p-3">
            <div className="min-w-0">
              <span className="text-caption font-medium text-brand-muted block truncate">{tw('your_balance')}</span>
              <span className="t-numeric-sm font-mono text-brand-primary tabular-nums block">
                <bdi>${(walletBalance! / 100).toFixed(2)} USDT</bdi>
              </span>
            </div>
            <div className="min-w-0 text-end">
              <span className="text-caption font-medium text-brand-muted block truncate">{tw('deficit_needed')}</span>
              <span className="t-numeric-sm font-mono text-brand-success tabular-nums block">
                <bdi>+${((chosenWager! - walletBalance!) / 100).toFixed(2)} USDT</bdi>
              </span>
            </div>
          </div>
        )}

        {/* ── 1. Unified Amount & Net Credit Calculator ── */}
        <div className="rounded-2xl border border-brand-border bg-brand-elevated p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={amountInputId} className="text-sm font-semibold text-brand-primary">
              {tw('amount_usd')}
            </label>
            <Badge variant="emerald">
              <SiTether size={12} aria-hidden="true" />
              <span>USDT · TON</span>
            </Badge>
          </div>

          {/* One-Tap Quick Amount Presets */}
          <div role="group" aria-label={tw('quick_amounts')} className="grid grid-cols-4 gap-2">
            {quickAmounts.map((preset) => {
              const isSelected = isValidAmount && Math.abs(parsedAmount - Number(preset)) < 0.005;
              return (
                <button
                  key={preset}
                  type="button"
                  disabled={processing}
                  aria-pressed={isSelected}
                  onClick={() => {
                    telegramHaptic('selection');
                    setDepositAmount(preset);
                    if (errorMessage) setErrorMessage("");
                  }}
                  className={`ui-tap-target min-h-11 rounded-xl border text-sm font-semibold tabular-nums transition-colors cursor-pointer disabled:opacity-50 ${
                    isSelected
                      ? 'border-emerald-500/50 bg-brand-emerald-opacity-10 text-brand-success font-bold'
                      : 'border-brand-border bg-brand-surface text-brand-primary hover:border-brand-border-opacity-30'
                  }`}
                >
                  <bdi>${preset}</bdi>
                </button>
              );
            })}
          </div>

          {/* Custom USD / USDT Input (16px font stops iOS WKWebView zoom) */}
          <div className="relative flex items-center">
            <span aria-hidden="true" className="absolute start-3.5 text-base font-semibold font-mono text-brand-muted pointer-events-none">
              $
            </span>
            <input
              id={amountInputId}
              name="deposit_amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="1"
              value={depositAmount}
              disabled={processing}
              dir="ltr"
              onChange={(e) => {
                setDepositAmount(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder="10.00"
              className="w-full min-h-12 rounded-xl bg-brand-surface border border-brand-border ps-8 pe-16 py-2.5 text-base font-semibold font-mono text-brand-primary placeholder:text-brand-muted tabular-nums focus:outline-none focus:border-brand-primary transition-colors disabled:opacity-50"
            />
            <span aria-hidden="true" className="absolute end-3.5 text-caption font-bold font-mono text-brand-muted pointer-events-none">
              USDT
            </span>
          </div>

          {/* Transparent Single Fee & Net Credit Summary */}
          {isValidAmount && (
            <dl className="pt-2 border-t border-brand-border space-y-1.5 text-caption">
              <div className="flex items-center justify-between gap-2 text-brand-muted">
                <dt>{tw('platform_fee')} (5%)</dt>
                <dd className="font-mono tabular-nums">
                  <bdi>-${platformFeeUsd.toFixed(2)}</bdi>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 font-bold text-brand-primary">
                <dt>{tw('credited_balance')}</dt>
                <dd className="font-mono text-sm text-brand-success tabular-nums">
                  <bdi>+${creditedUsd.toFixed(2)} USDT</bdi>
                </dd>
              </div>
            </dl>
          )}
        </div>

        {/* ── 2. Payment Method Selector ── */}
        <fieldset disabled={processing} className={processing ? 'opacity-50' : ''}>
          <legend className="sr-only">{tw('top_up')}</legend>
          <SegmentedControl
            aria-label={tw('top_up')}
            value={activeTab}
            options={tabOrder.map((tab) => ({
              value: tab,
              label: tab === 'crypto' ? tw('tab_crypto') : tw('tab_direct'),
            }))}
            onChange={selectTab}
          />
        </fieldset>

        {/* ── 3A. Connected TON Wallet Flow ── */}
        {activeTab === 'crypto' && !hasVerifiedAccountId && (
          loadingDepositConfig ? (
            <div aria-busy="true" className="space-y-3">
              <Skeleton variant="rectangular" width="100%" height={84} className="rounded-2xl" />
              <Skeleton variant="rectangular" width="100%" height={48} className="rounded-2xl" />
            </div>
          ) : (
            <ErrorState
              title={ti('load_failed')}
              message={tw('account_unavailable')}
              onRetry={() => { void loadDepositConfig(); }}
              retryLabel={ti('retry')}
            />
          )
        )}

        {activeTab === 'crypto' && hasVerifiedAccountId && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (wallet) {
                void handleWeb3Deposit();
              } else {
                tonConnectUI.openModal();
              }
            }}
            className="space-y-3"
          >
            {/* Wallet Connection Status Surface */}
            <div className="rounded-2xl border border-brand-border bg-brand-elevated p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`ui-icon-tile shrink-0 ${wallet ? 'ui-icon-tile--success' : ''}`}>
                    <FaWallet size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-brand-primary truncate">
                      {wallet ? tw('connected_status') : tw('no_wallet')}
                    </p>
                    {connectedDisplayAddress && (
                      <p className="font-mono text-caption text-brand-muted truncate" dir="ltr">
                        <bdi>{connectedDisplayAddress}</bdi>
                      </p>
                    )}
                  </div>
                </div>
                <Badge variant={wallet ? 'emerald' : 'secondary'}>
                  {wallet ? tw('active') : tw('unlinked')}
                </Badge>
              </div>
              <p className="text-caption text-brand-muted leading-snug">
                {tw('connected_deposit')}
              </p>
            </div>

            {/* Primary Checkout Action */}
            {!wallet ? (
              <Button
                type="button"
                variant="primary"
                size="lg"
                leftIcon={<FaWallet size={15} />}
                onClick={() => tonConnectUI.openModal()}
                className="w-full"
              >
                {walletAddress ? tw('reconnect') : tw('connect_to_deposit')}
              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={processing}
                disabled={processing || !isValidAmount}
                leftIcon={<FaWallet size={15} />}
                className="w-full"
              >
                {processing
                  ? tw('waiting')
                  : isValidAmount
                  ? `${tw('connected_deposit_cta')} · $${parsedAmount.toFixed(2)}`
                  : tw('connected_deposit_cta')}
              </Button>
            )}

            {/* Gas Wall Escape Hatch */}
            {wallet && (
              <div className="flex flex-col items-center space-y-1">
                <button
                  type="button"
                  onClick={handleGasGrant}
                  disabled={gasGrantBusy}
                  className="ui-tap-target min-h-11 px-3 text-caption font-semibold text-brand-muted hover:text-brand-primary transition-colors cursor-pointer disabled:opacity-50"
                >
                  {gasGrantBusy ? tw('gas_requesting') : tw('gas_link')}
                </button>
                {gasGrantMsg && (
                  <p role="status" aria-live="polite" className="text-caption font-semibold text-brand-muted leading-relaxed text-center px-2">
                    {gasGrantMsg}
                  </p>
                )}
              </div>
            )}

            {/* Switch to Direct Transfer */}
            <button
              type="button"
              onClick={() => {
                telegramHaptic('light');
                selectTab('direct');
              }}
              className="ui-tap-target min-h-11 w-full px-3.5 py-2.5 rounded-2xl border border-brand-border bg-brand-surface flex items-center justify-between gap-2 text-caption font-semibold text-brand-muted hover:text-brand-primary hover:bg-brand-elevated transition-colors cursor-pointer"
            >
              <span>{tw('manual_transfer')}</span>
              <FiArrowRight size={14} aria-hidden="true" className="shrink-0 rtl:rotate-180" />
            </button>
          </form>
        )}

        {/* ── 3B. Direct Manual Transfer Flow ── */}
        {activeTab === 'direct' && !hasVerifiedAccountId && (
          loadingDepositConfig ? (
            <div aria-busy="true" className="space-y-3">
              <Skeleton variant="rectangular" width="100%" height={200} className="rounded-2xl" />
              <Skeleton variant="rectangular" width="100%" height={44} className="rounded-2xl" />
            </div>
          ) : (
            <ErrorState
              title={ti('load_failed')}
              message={tw('account_unavailable')}
              onRetry={() => { void loadDepositConfig(); }}
              retryLabel={ti('retry')}
            />
          )
        )}

        {activeTab === 'direct' && hasVerifiedAccountId && (
          <ManualDepositSection
            depositAmount={depositAmount}
            masterWallet={masterWallet}
            memoComment={memoComment}
            copiedAmount={copiedAmount}
            copiedWallet={copiedWallet}
            copiedMemo={copiedMemo}
            memoConfirmed={memoConfirmed}
            manualTxHash={manualTxHash}
            processing={processing}
            onCopyAmount={() => {
              if (!isValidAmount) return;
              copyToClipboard(parsedAmount.toFixed(2)).then((ok) => {
                if (!ok) return;
                setCopiedAmount(true);
                telegramHaptic('light');
                setTimeout(() => setCopiedAmount(false), 2000);
              });
            }}
            onCopyWallet={() => {
              copyToClipboard(masterWallet).then((ok) => {
                if (!ok) return;
                setCopiedWallet(true);
                logTelemetryEvent('deposit_address_copied', {
                  field: 'master_wallet',
                  method: 'manual_transfer',
                });
                telegramHaptic('light');
                setTimeout(() => setCopiedWallet(false), 2000);
              });
            }}
            onCopyMemo={() => {
              copyToClipboard(memoComment).then((ok) => {
                if (!ok) return;
                setCopiedMemo(true);
                setMemoConfirmed(true);
                logTelemetryEvent('deposit_address_copied', {
                  field: 'memo',
                  method: 'manual_transfer',
                });
                telegramHaptic('medium');
                setTimeout(() => setCopiedMemo(false), 2500);
              });
            }}
            setMemoConfirmed={setMemoConfirmed}
            setManualTxHash={setManualTxHash}
            onManualVerify={handleManualVerify}
            commentMemoText={tw('comment_memo')}
          />
        )}

        {/* ── Status & Error Feedback ── */}
        {(Boolean(successMessage.trim()) || Boolean(errorMessage)) && (
          <div className="space-y-2">
            {Boolean(successMessage.trim()) && (
              <div
                role="status"
                aria-live="polite"
                className="p-3 bg-brand-emerald-opacity-10 border border-brand-emerald-opacity-20 rounded-xl text-brand-success text-caption font-semibold flex items-center justify-center gap-2 text-center"
              >
                <FiCheckCircle size={15} className="shrink-0" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}
            {Boolean(errorMessage) && (
              <div
                role="alert"
                className="p-3 bg-brand-rose-opacity-10 border border-brand-rose-opacity-20 rounded-xl text-brand-danger text-caption font-semibold flex items-center justify-center gap-2 text-center"
              >
                <FiAlertCircle size={15} className="shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>
        )}

        {chosenWager !== undefined && (
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={closeDeposit}
            disabled={processing}
            className="w-full"
          >
            {tc('back')}
          </Button>
        )}
      </div>
    </Drawer>
  );
}

export default function DepositModal(props: DepositModalProps) {
  return <TonConnectProvider><DepositModalContent {...props} /></TonConnectProvider>;
}
