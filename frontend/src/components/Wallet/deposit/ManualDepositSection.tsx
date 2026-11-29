'use client';

import { useTranslations } from 'next-intl';
import React, { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { QrCode } from '@/components/ui/QrCode';
import { FaCopy, FaCheck, FaQrcode, FaExternalLinkAlt } from 'react-icons/fa';
import { FiAlertTriangle, FiChevronDown, FiClock } from 'react-icons/fi';

export interface ManualDepositSectionProps {
  depositAmount: string;
  masterWallet: string;
  memoComment: string;
  copiedAmount: boolean;
  copiedWallet: boolean;
  copiedMemo: boolean;
  memoConfirmed: boolean;
  manualTxHash: string;
  processing: boolean;
  onCopyAmount: () => void;
  onCopyWallet: () => void;
  onCopyMemo: () => void;
  setMemoConfirmed: (val: boolean) => void;
  setManualTxHash: (val: string) => void;
  onManualVerify: () => void;
  commentMemoText: string;
}

export function ManualDepositSection({
  depositAmount,
  masterWallet,
  memoComment,
  copiedAmount,
  copiedWallet,
  copiedMemo,
  memoConfirmed,
  manualTxHash,
  processing,
  onCopyAmount,
  onCopyWallet,
  onCopyMemo,
  setManualTxHash,
  onManualVerify,
  commentMemoText,
}: ManualDepositSectionProps) {
  const tw = useTranslations('Wallet');
  const tc = useTranslations('Common');
  const [showManualVerify, setShowManualVerify] = useState(Boolean(manualTxHash.trim()));
  const [showQr, setShowQr] = useState(false);

  const parsedAmount = parseFloat(depositAmount);
  const formattedSendAmount = !isNaN(parsedAmount) && parsedAmount > 0 ? parsedAmount.toFixed(2) : null;

  // Standard TON transfer URI with prefilled destination address and memo
  const tonTransferUri = masterWallet
    ? `ton://transfer/${masterWallet}?text=${encodeURIComponent(memoComment)}`
    : '';

  return (
    <div className="space-y-3">
      {/* ── Guided 2-Step Transfer Surface ── */}
      <div className="rounded-2xl border border-brand-border bg-brand-elevated p-3.5 space-y-3.5">
        {/* Exact Amount to Send (when valid) */}
        {formattedSendAmount && (
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-brand-border">
            <div className="min-w-0">
              <span className="text-caption font-semibold text-brand-muted block">
                {tw('send_exact_amount')}
              </span>
              <span className="t-numeric font-mono text-brand-primary tabular-nums" dir="ltr">
                <bdi>{formattedSendAmount} USDT</bdi>
              </span>
            </div>
            <button
              type="button"
              aria-label={tw('copy_amount')}
              onClick={onCopyAmount}
              className="ui-tap-target min-h-11 shrink-0 inline-flex items-center gap-1.5 px-3 rounded-xl bg-brand-surface border border-brand-border text-caption font-semibold text-brand-primary hover:border-brand-border-opacity-30 transition-colors cursor-pointer"
            >
              {copiedAmount ? (
                <>
                  <FaCheck className="text-brand-success" size={12} aria-hidden="true" />
                  <span className="text-brand-success font-bold">{tc('copied')}</span>
                </>
              ) : (
                <>
                  <FaCopy className="text-brand-muted" size={12} aria-hidden="true" />
                  <span>{tc('copy')}</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Step 1 — Destination Address */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption font-semibold text-brand-primary">{tw('step_address')}</span>
            <Badge variant="cyan">TON · USDT</Badge>
          </div>
          <div className="w-full p-2.5 rounded-xl border border-brand-border bg-brand-surface flex items-center justify-between gap-2">
            <span className="font-mono text-caption text-brand-primary font-semibold truncate select-all min-w-0" dir="ltr">
              {masterWallet}
            </span>
            <button
              type="button"
              aria-label={tw('copy_address')}
              onClick={onCopyWallet}
              className="ui-tap-target min-h-11 shrink-0 inline-flex items-center gap-1.5 px-3 rounded-xl bg-brand-elevated border border-brand-border text-caption font-semibold text-brand-primary hover:border-brand-border-opacity-30 transition-colors cursor-pointer"
            >
              {copiedWallet ? (
                <>
                  <FaCheck className="text-brand-success" size={12} aria-hidden="true" />
                  <span className="text-brand-success font-bold">{tc('copied')}</span>
                </>
              ) : (
                <>
                  <FaCopy className="text-brand-muted" size={12} aria-hidden="true" />
                  <span>{tc('copy')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Step 2 — Required Memo / Comment */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption font-semibold text-brand-primary">
              {tw('step_memo', { memo: commentMemoText || tw('comment_memo') })}
            </span>
            <Badge variant={memoConfirmed ? 'emerald' : 'amber'}>
              {memoConfirmed ? tc('copied') : tc('required')}
            </Badge>
          </div>
          <div className="w-full p-2.5 rounded-xl border border-amber-500/40 bg-brand-amber-opacity-10 flex items-center justify-between gap-2">
            <span className="font-mono text-sm text-brand-gold-ink font-bold select-all min-w-0 truncate" dir="ltr">
              {memoComment}
            </span>
            <button
              type="button"
              aria-label={tw('copy_memo')}
              onClick={onCopyMemo}
              className="ui-tap-target min-h-11 shrink-0 inline-flex items-center gap-1.5 px-3 rounded-xl bg-brand-surface border border-amber-500/40 text-caption font-bold text-brand-gold-ink hover:bg-brand-elevated transition-colors cursor-pointer"
            >
              {copiedMemo ? (
                <>
                  <FaCheck className="text-brand-success" size={12} aria-hidden="true" />
                  <span className="text-brand-success font-bold">{tc('copied')}</span>
                </>
              ) : (
                <>
                  <FaCopy size={12} aria-hidden="true" />
                  <span>{tc('copy')}</span>
                </>
              )}
            </button>
          </div>
          <p className="text-caption text-brand-gold-ink flex items-start gap-2 pt-0.5 leading-snug">
            <FiAlertTriangle className="shrink-0 mt-0.5" size={14} aria-hidden="true" />
            <span>{tw('memo_description')}</span>
          </p>
        </div>

        {/* TON Transfer QR Code & Deep Link */}
        {tonTransferUri && (
          <div className="pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowQr(!showQr)}
                className="ui-tap-target min-h-11 inline-flex items-center gap-2 px-3 rounded-xl bg-brand-surface border border-brand-border text-caption font-semibold text-brand-primary hover:border-brand-border-opacity-30 transition-colors cursor-pointer"
                aria-expanded={showQr}
              >
                <FaQrcode size={13} aria-hidden="true" className="text-brand-muted" />
                <span>{showQr ? tw('qr_hide') : tw('qr_scan_prompt')}</span>
              </button>

              <a
                href={tonTransferUri}
                className="ui-tap-target min-h-11 inline-flex items-center gap-1.5 px-3 rounded-xl bg-brand-surface border border-brand-border text-caption font-semibold text-brand-primary hover:border-brand-border-opacity-30 transition-colors"
                rel="noopener noreferrer"
              >
                <span>{tw('open_wallet_app')}</span>
                <FaExternalLinkAlt size={10} aria-hidden="true" className="text-brand-muted" />
              </a>
            </div>

            {showQr && (
              <div className="mt-3 p-4 rounded-xl bg-white border border-brand-border flex flex-col items-center justify-center space-y-2">
                <QrCode value={tonTransferUri} size={180} fgColor="currentColor" bgColor="transparent" className="text-black" alt="TON Transfer QR Code" />
                <p className="text-caption text-brand-secondary font-mono text-center max-w-[200px] truncate" dir="ltr">
                  {memoComment}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Auto-credit reassurance */}
        <div className="flex items-center gap-2 pt-2 border-t border-brand-border text-caption text-brand-muted">
          <FiClock className="shrink-0 text-brand-success" size={14} aria-hidden="true" />
          <span>{tw('auto_credit_hint')}</span>
        </div>
      </div>

      {/* ── Step 3 — Optional Manual Hash Verification (Progressive Disclosure) ── */}
      <div className="rounded-2xl border border-brand-border bg-brand-surface overflow-hidden">
        <button
          type="button"
          aria-expanded={showManualVerify}
          aria-controls="manual-deposit-verify-panel"
          onClick={() => setShowManualVerify(!showManualVerify)}
          className="ui-tap-target min-h-11 w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-start text-caption font-semibold text-brand-muted hover:text-brand-primary transition-colors cursor-pointer"
        >
          <span>{tw('step_verify')}</span>
          <FiChevronDown
            size={16}
            aria-hidden="true"
            className={`shrink-0 transition-transform duration-150 ${showManualVerify ? 'rotate-180' : ''}`}
          />
        </button>

        {showManualVerify && (
          <form
            id="manual-deposit-verify-panel"
            onSubmit={(e) => {
              e.preventDefault();
              onManualVerify();
            }}
            className="px-3.5 pb-3.5 pt-1 border-t border-brand-border space-y-2"
          >
            <label htmlFor="manual-deposit-hash" className="sr-only">
              {tw('step_verify')}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="manual-deposit-hash"
                name="tx_hash"
                type="text"
                value={manualTxHash}
                disabled={processing}
                onChange={(e) => setManualTxHash(e.target.value)}
                placeholder={tw('tx_hash_placeholder')}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
                dir="ltr"
                className="min-w-0 flex-1 min-h-11 bg-brand-elevated border border-brand-border rounded-xl py-2 px-3 text-base text-brand-primary placeholder:text-brand-muted font-mono focus:outline-none focus:border-brand-primary transition-colors"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={processing}
                disabled={processing || !manualTxHash.trim()}
                className="shrink-0 sm:w-auto w-full"
              >
                {processing ? tw('checking') : tw('verify')}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
