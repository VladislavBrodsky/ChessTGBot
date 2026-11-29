'use client';

import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/Input';
import React, { useState } from "react";
import { apiFetch } from "@/lib/api";
import { Drawer } from "@/components/ui/Drawer";
import { Button } from "@/components/ui/Button";
import { telegramHaptic } from "@/lib/telegram";
import { FiAlertCircle, FiCheckCircle, FiLink } from "react-icons/fi";

interface WithdrawModalProps {
  onClose: () => void;
  onSuccess: () => void;
  balance: number;
  initialWithdrawAddress: string;
}

export function isValidTonAddress(addr: string): boolean {
  const clean = addr.trim();
  if (!clean) return false;
  // User-friendly (48 chars, Base64 or Base64url)
  if (/^[A-Za-z0-9_+/-]{48}$/.test(clean)) return true;
  // Raw hex format (workchain:64 hex chars)
  if (/^(-1|0):[0-9a-fA-F]{64}$/.test(clean)) return true;
  return false;
}

export default function WithdrawModal({
  onClose,
  onSuccess,
  balance,
  initialWithdrawAddress,
}: WithdrawModalProps) {
  const tw = useTranslations('Wallet');
  const [withdrawAmount, setWithdrawAmount] = useState<string>("10");
  const [withdrawAddress, setWithdrawAddress] = useState<string>("");
  const [processing, setProcessing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [pendingConfirmation, setPendingConfirmation] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [checked1, setChecked1] = useState<boolean>(false);
  const [checked2, setChecked2] = useState<boolean>(false);

  const amt = parseFloat(withdrawAmount);
  const isAmountValid = !isNaN(amt) && amt >= 10;
  const isInsufficient = !isNaN(amt) && Math.round(amt * 100) > balance;
  const hasEnteredAddress = Boolean(withdrawAddress.trim());
  const isInvalidAddressFormat = hasEnteredAddress && !isValidTonAddress(withdrawAddress);
  const isFormValid = !isInsufficient && !isInvalidAddressFormat && hasEnteredAddress && isAmountValid && checked1 && checked2;

  const handleWithdrawSubmit = async () => {
    if (isNaN(amt) || amt < 10) {
      telegramHaptic('warning');
      setErrorMessage(tw('withdraw_minimum', { amount: '$10.00' }));
      return;
    }

    if (Math.round(amt * 100) > balance) {
      telegramHaptic('warning');
      setErrorMessage(tw('insufficient_balance'));
      return;
    }

    if (!withdrawAddress.trim()) {
      telegramHaptic('warning');
      setErrorMessage(tw('specify_target_address'));
      return;
    }

    if (!isValidTonAddress(withdrawAddress)) {
      telegramHaptic('warning');
      setErrorMessage(tw('invalid_address'));
      return;
    }

    if (!checked1 || !checked2) {
      telegramHaptic('warning');
      setErrorMessage(tw('confirm_all_warnings'));
      return;
    }

    setProcessing(true);
    setErrorMessage("");
    setSuccessMessage("");
    setPendingConfirmation(false);

    try {
      const res = await apiFetch("/api/v1/wallet/withdraw", {
        method: "POST",
        body: JSON.stringify({
          amount: Math.round(amt * 100),
          address: withdrawAddress.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        telegramHaptic('success');
        if (data.status === 'pending_confirmation') {
          setPendingConfirmation(true);
          onSuccess();
          setTimeout(() => {
            onClose();
            setPendingConfirmation(false);
          }, 8000);
        } else {
          setSuccessMessage(tw('withdraw_submitted', { amount: `$${amt.toFixed(2)}` }));
          onSuccess();
          setTimeout(() => {
            onClose();
            setSuccessMessage("");
          }, 3000);
        }
      } else {
        const errData = await res.json().catch(() => null);
        telegramHaptic('error');
        setErrorMessage(errData?.detail || tw('withdraw_failed'));
      }
    } catch (_err) {
      telegramHaptic('error');
      setErrorMessage(tw('withdraw_network_error'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Drawer
      isOpen={true}
      onClose={onClose}
      title={tw('withdraw_title')}
      description={<>{tw('available_balance')}: <bdi className="font-semibold text-brand-primary tabular-nums">${(balance / 100).toFixed(2)} USDT</bdi></>}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleWithdrawSubmit();
        }}
        className="space-y-4"
      >
        <Input
          name="withdraw_amount"
          type="number"
          inputMode="decimal"
          label={tw('withdraw_amount')}
          value={withdrawAmount}
          onChange={(event) => {
            setWithdrawAmount(event.target.value);
            if (errorMessage) setErrorMessage('');
          }}
          min="10"
          step="0.01"
          dir="ltr"
          error={isInsufficient ? tw('insufficient_balance') : undefined}
          helperText={!isInsufficient ? tw('withdraw_minimum', { amount: '$10.00' }) : undefined}
          placeholder={tw('amount_placeholder')}
          rightIcon={
            balance >= 1000 ? (
              <button
                type="button"
                onClick={() => {
                  setWithdrawAmount((balance / 100).toFixed(2));
                  telegramHaptic('selection');
                }}
                className="ui-tap-target px-2.5 py-1 rounded-lg text-xs font-bold bg-brand-surface border border-brand-border text-brand-primary hover:text-brand-success hover:border-brand-emerald-opacity-20 transition-colors cursor-pointer"
                aria-label={tw('set_max_amount')}
              >
                MAX
              </button>
            ) : undefined
          }
        />

        <div>
          <Input
            name="withdraw_address"
            type="text"
            label={tw('target_address')}
            value={withdrawAddress}
            dir="ltr"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(event) => {
              setWithdrawAddress(event.target.value);
              if (errorMessage) setErrorMessage('');
            }}
            error={isInvalidAddressFormat ? tw('invalid_address') : undefined}
            placeholder={tw('target_placeholder')}
          />
          {initialWithdrawAddress ? (
            !withdrawAddress ? (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawAddress(initialWithdrawAddress);
                    telegramHaptic('selection');
                  }}
                  className="ui-tap-target min-h-11 w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-brand-surface border border-brand-border hover:border-brand-emerald-opacity-20 hover:bg-brand-elevated transition-colors cursor-pointer group text-start"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FiLink className="text-brand-success shrink-0" size={14} aria-hidden="true" />
                    <span className="text-caption font-semibold text-brand-primary group-hover:text-brand-success transition-colors truncate">
                      {tw('use_connected_wallet')}
                    </span>
                  </div>
                  <span className="font-mono text-caption text-brand-muted select-none shrink-0" dir="ltr">
                    <bdi>{initialWithdrawAddress.slice(0, 6)}…{initialWithdrawAddress.slice(-4)}</bdi>
                  </span>
                </button>
              </div>
            ) : withdrawAddress === initialWithdrawAddress ? (
              <div className="pt-1.5 flex items-center justify-between gap-2 px-1 text-caption">
                <span className="flex items-center gap-1.5 text-brand-muted truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-success shrink-0" aria-hidden="true" />
                  <span className="truncate">{tw('using_connected_wallet')}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawAddress('');
                    telegramHaptic('light');
                  }}
                  className="ui-tap-target text-brand-muted hover:text-brand-primary font-semibold text-caption shrink-0 transition-colors cursor-pointer"
                >
                  {tw('clear_address')}
                </button>
              </div>
            ) : (
              <div className="pt-1.5 flex items-center justify-between gap-2 px-1 text-caption">
                <span className="text-brand-muted truncate">{tw('custom_destination')}</span>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawAddress(initialWithdrawAddress);
                    telegramHaptic('selection');
                  }}
                  className="ui-tap-target text-brand-success font-semibold text-caption shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>{tw('use_connected_wallet')}</span>
                </button>
              </div>
            )
          ) : (
            <p className="pt-1.5 px-0.5 text-caption text-brand-muted">
              {tw('ton_network_hint')}
            </p>
          )}
        </div>

        {/* Fee Breakdown Display */}
        {!isNaN(amt) && amt > 0 && (
          <dl className="p-3.5 rounded-2xl bg-brand-elevated border border-brand-border space-y-1.5 text-sm font-medium text-brand-muted">
            <div className="flex justify-between gap-2">
              <dt>{tw('requested_amount')}</dt>
              <dd className="font-mono font-bold text-brand-primary tabular-nums"><bdi>${amt.toFixed(2)}</bdi></dd>
            </div>
            <div className="flex justify-between gap-2 text-brand-danger">
              <dt>{tw('withdraw_fee')}</dt>
              <dd className="font-mono font-bold tabular-nums"><bdi>-$1.50</bdi></dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-brand-border pt-2 mt-1 font-bold text-brand-primary">
              <dt>{tw('you_receive')}</dt>
              <dd className="font-mono text-brand-success tabular-nums">
                <bdi>${Math.max(0, amt - 1.50).toFixed(2)} USDT</bdi>
              </dd>
            </div>
          </dl>
        )}

        {/* Safety Checklist */}
        <fieldset className="space-y-1 pt-0.5 text-start">
          <legend className="sr-only">{tw('withdraw_title')}</legend>
          <label className="ui-tap-target min-h-11 flex items-center gap-3 text-caption font-medium text-brand-muted cursor-pointer">
            <input
              type="checkbox"
              className="accent-brand-primary w-4 h-4 shrink-0 rounded cursor-pointer"
              checked={checked1}
              onChange={(e) => setChecked1(e.target.checked)}
            />
            <span className="leading-snug">{tw('check1')}</span>
          </label>
          <label className="ui-tap-target min-h-11 flex items-center gap-3 text-caption font-medium text-brand-muted cursor-pointer">
            <input
              type="checkbox"
              className="accent-brand-primary w-4 h-4 shrink-0 rounded cursor-pointer"
              checked={checked2}
              onChange={(e) => setChecked2(e.target.checked)}
            />
            <span className="leading-snug">{tw('check2')}</span>
          </label>
        </fieldset>

        {pendingConfirmation && (
          <div role="status" aria-live="polite" className="p-3.5 bg-brand-emerald-opacity-10 border border-brand-emerald-opacity-20 rounded-2xl text-center space-y-1.5">
            <div className="text-brand-success text-sm font-semibold flex items-center justify-center gap-1.5">
              <FiCheckCircle size={15} aria-hidden="true" />
              <span>{tw('confirmation_sent')}</span>
            </div>
            <p className="text-caption text-brand-muted leading-relaxed">
              {tw('confirm_in_bot')}
            </p>
          </div>
        )}

        {successMessage && (
          <div role="status" aria-live="polite" className="p-3 bg-brand-emerald-opacity-10 border border-brand-emerald-opacity-20 rounded-xl text-brand-success text-sm font-semibold flex items-center justify-center gap-2 text-center">
            <FiCheckCircle size={15} className="shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div role="alert" className="p-3 bg-brand-rose-opacity-10 border border-brand-rose-opacity-20 rounded-xl text-brand-danger text-sm font-semibold flex items-center justify-center gap-2 text-center">
            <FiAlertCircle size={15} className="shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={processing}
          disabled={processing || pendingConfirmation || !isFormValid}
          className="w-full"
        >
          {processing
            ? tw('signing_tx')
            : isInsufficient
            ? tw('insufficient_balance')
            : isInvalidAddressFormat
            ? tw('invalid_address')
            : tw('request_withdraw')}
        </Button>
      </form>
    </Drawer>
  );
}
