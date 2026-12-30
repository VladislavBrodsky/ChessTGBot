'use client';

import React, { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { FiInfo, FiArrowRight, FiZap, FiCheckCircle, FiShield } from 'react-icons/fi';
import { FaFire } from 'react-icons/fa';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { MetaLine } from '@/components/ui/MetaLine';
import { Modal } from '@/components/ui/Modal';
import { telegramHaptic } from '@/lib/telegram';
import { useAnimationsEnabled } from '@/hooks/useAnimationsEnabled';

/**
 * Animated "Vibing" GRAM vector icon with ambient pulsing halo and floating motion.
 * Respects reduced-motion and in-app animation settings.
 */
export function VibingGramIcon({
  size = 36,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const animationsEnabled = useAnimationsEnabled();

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Static ambient radial halo (no GPU blur animation) */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.24) 0%, transparent 72%)' }}
        aria-hidden="true"
      />
      <motion.div
        animate={
          animationsEnabled
            ? {
                y: [-2.5, 2.5, -2.5],
                rotate: [-2, 2, -2],
                scale: [1, 1.05, 1],
              }
            : false
        }
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="relative flex items-center justify-center"
      >
        <Image
          src="/images/leaderboard-preview/gram.svg"
          alt="GRAM Token"
          width={size}
          height={size}
          className="drop-shadow-[0_0_12px_rgba(48,161,245,0.85)] select-none pointer-events-none"
          priority
        />
      </motion.div>
    </div>
  );
}

const ELIGIBLE_TIERS = [
  {
    name: 'Silver',
    glyph: '♞',
    boxStyle: 'border-brand-border bg-brand-elevated text-brand-primary',
    badgeStyle: 'text-brand-muted bg-brand-surface border-brand-border',
  },
  {
    name: 'Gold',
    glyph: '♛',
    boxStyle: 'border-amber-500/35 bg-brand-amber-opacity-10 text-brand-gold-ink',
    badgeStyle: 'text-brand-gold-ink bg-brand-surface border-brand-border',
  },
  {
    name: 'Platinum',
    glyph: '♚',
    boxStyle: 'border-cyan-500/35 bg-brand-cyan-opacity-10 text-brand-primary',
    badgeStyle: 'text-brand-primary bg-brand-surface border-brand-border',
  },
  {
    name: 'Ruby',
    glyph: '♜',
    boxStyle: 'border-rose-500/35 bg-brand-rose-opacity-10 text-brand-danger',
    badgeStyle: 'text-brand-danger bg-brand-surface border-brand-border',
  },
];

/**
 * 100 GRAM Grand Vault Modal & Trigger Card.
 * High-engagement Web3 iGaming jackpot mechanic:
 * - Cycle: Every 1,000 draws
 * - Eligible: Silver Tier and Above
 * - Phase 1 (1–800): Vault Charging
 * - Phase 2 (801–1,000): The Hot Zone (climbing odds from 1/200 until won)
 */
export function GramVaultPreview() {
  const t = useTranslations('GramVaultPreview');
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isMarketplace = pathname?.includes('/marketplace');

  const handleOpenModal = () => {
    telegramHaptic('selection');
    setOpen(true);
  };

  const handleGoToMarketplace = () => {
    telegramHaptic('medium');
    setOpen(false);
    if (isMarketplace) {
      document.getElementById('marketplace-vaults-title')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Home Dashboard Trigger Card */}
      <Card
        variant="solid"
        className="relative overflow-hidden p-4 cursor-pointer border-brand-border hover:border-sky-500/40 transition-all group select-none shadow-[0_0_15px_rgba(56,189,248,0.06)] hover:shadow-[0_0_20px_rgba(56,189,248,0.15)]"
        onClick={handleOpenModal}
        aria-labelledby="gram-vault-preview-title"
      >
        <div
          className="absolute -top-10 -end-10 w-32 h-32 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.14) 0%, transparent 70%)' }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <VibingGramIcon size={36} />
            <div className="min-w-0">
              <h2 id="gram-vault-preview-title" className="t-title-3 leading-snug break-words">
                {t('title')}
              </h2>
              <p className="t-caption text-brand-muted leading-snug break-words">{t('status')}</p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenModal();
            }}
            className="shrink-0 flex items-center gap-1.5 px-3 rounded-full bg-brand-cyan-opacity-10 border border-brand-border text-brand-primary transition-colors text-xs font-semibold cursor-pointer active:scale-95"
            aria-label={t('details')}
          >
            <FiInfo size={14} className="text-[var(--badge-cyan-ink)]" aria-hidden="true" />
            <span className="max-[380px]:sr-only">{t('details')}</span>
          </Button>
        </div>
      </Card>

      {/* High Stakes Jackpot Rules Modal */}
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={
          <div className="flex items-center gap-2.5">
            <VibingGramIcon size={26} />
            <span className="font-extrabold">{t('title')}</span>
          </div>
        }
        description={
          <MetaLine className="t-caption text-brand-muted font-medium">
            <span>{t('status')}</span>
            <span className="text-[var(--badge-cyan-ink)] font-semibold">1,000 Draw Cycle</span>
          </MetaLine>
        }
        maxWidth="md"
      >
        <div className="space-y-4 pt-1">
          {/* Hero Banner with Subtle Glow & Floating Vibing GRAM */}
          <div className="relative overflow-hidden rounded-3xl border border-brand-border bg-brand-elevated p-5 sm:p-6 text-center">
            <div className="relative z-10 flex flex-col items-center">
              {/* Grand Jackpot Vault Pill */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-cyan-opacity-10 border border-brand-border mb-3">
                <span className="inline-flex rounded-full h-2 w-2 bg-[var(--badge-cyan-ink)]" aria-hidden="true" />
                <span className="text-xs font-bold text-[var(--badge-cyan-ink)]">
                  100 GRAM Jackpot Vault
                </span>
              </div>

              {/* Floating Vibing Icon */}
              <VibingGramIcon size={64} className="mb-2" />

              {/* Grand Prize Hero Figure */}
              <div className="flex flex-wrap items-center justify-center gap-2 mt-1 mb-2">
                <span className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-brand-primary">
                  100
                </span>
                <span className="text-2xl sm:text-3xl font-black text-[var(--badge-cyan-ink)]">
                  GRAM
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-brand-amber-opacity-10 border border-brand-border text-brand-gold-ink self-center">
                  GRAND PRIZE
                </span>
              </div>

              <p className="t-caption text-brand-muted max-w-sm mx-auto leading-relaxed">
                {t('summary')}
              </p>
            </div>
          </div>

          {/* Vault Mechanics: 2-Phase Progression & Benefits */}
          <div className="rounded-2xl border border-brand-border bg-brand-surface p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-brand-muted">
                Vault Progression
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-brand-elevated border border-brand-border text-brand-muted">
                Draws 1–1,000
              </span>
            </div>

            <div className="space-y-2.5">
              {/* Phase 1: Community Vault Power */}
              <div className="rounded-xl border border-brand-border bg-brand-elevated p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="ui-icon-tile ui-icon-tile--info w-7 h-7 shrink-0">
                      <FiZap size={14} aria-hidden="true" />
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-brand-primary break-words">
                      {t('phase_one_title')}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-brand-cyan-opacity-10 text-[var(--badge-cyan-ink)] border border-brand-border shrink-0">
                    <FiZap size={12} aria-hidden="true" />
                    Live Meter
                  </span>
                </div>
                <p className="text-xs text-brand-muted leading-relaxed ps-9">
                  {t('phase_one')}
                </p>
              </div>

              {/* Connecting Step Indicator */}
              <div className="flex items-center justify-center -my-0.5">
                <span className="text-xs font-semibold text-brand-muted flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-elevated border border-brand-border">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" />
                  80% Charge Unlocks Hot Zone
                </span>
              </div>

              {/* Phase 2: The Hot Zone Surge */}
              <div className="relative rounded-xl border border-amber-500/35 bg-brand-amber-opacity-10 p-3 space-y-2 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="ui-icon-tile ui-icon-tile--gold w-7 h-7 shrink-0">
                      <FaFire size={14} aria-hidden="true" />
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-brand-gold-ink break-words">
                      {t('phase_two_title')}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-surface text-brand-gold-ink border border-brand-border shrink-0">
                    <FaFire size={12} aria-hidden="true" />
                    Jackpot Surge
                  </span>
                </div>
                <p className="text-xs text-brand-muted leading-relaxed ps-9">
                  {t('phase_two')}
                </p>
              </div>

              {/* Guaranteed Perk Banner */}
              <div className="flex items-start gap-3 p-3 rounded-xl bg-brand-emerald-opacity-10 border border-brand-emerald-opacity-20">
                <span className="ui-icon-tile ui-icon-tile--success w-7 h-7 shrink-0">
                  <FiCheckCircle size={15} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-brand-primary break-words">
                      Guaranteed Rewards & Direct Drop
                    </span>
                    <span className="text-xs font-bold text-brand-success shrink-0">
                      Instant Credit
                    </span>
                  </div>
                  <p className="text-xs text-brand-muted leading-tight mt-0.5">
                    {t('chance')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Qualifying Crates Grid */}
          <div className="rounded-2xl border border-brand-border bg-brand-surface p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-brand-muted">
                {t('eligible_tiers')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-emerald-opacity-10 border border-brand-emerald-opacity-20 text-brand-success text-xs font-semibold">
                <FiShield size={12} aria-hidden="true" />
                <span>100% Verified RNG</span>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ELIGIBLE_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={`group relative flex flex-col items-center justify-between p-2.5 rounded-xl border ${tier.boxStyle} text-center select-none`}
                >
                  <span className="text-xl sm:text-2xl mb-1 select-none" aria-hidden="true">
                    {tier.glyph}
                  </span>
                  <span className="text-xs font-bold text-brand-primary truncate w-full">
                    {tier.name}
                  </span>
                  <span
                    className={`mt-1 inline-flex items-center justify-center px-1.5 py-0.5 rounded text-xs font-semibold border ${tier.badgeStyle}`}
                  >
                    Eligible
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-muted shrink-0" aria-hidden="true" />
              <p className="text-xs text-brand-muted text-center font-medium">
                {t('current_box')}
              </p>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="space-y-2 pt-1">
            {isMarketplace ? (
              <Button variant="action" size="lg" onClick={handleGoToMarketplace} rightIcon={<FiArrowRight size={16} className="rtl:rotate-180" />} className="w-full">
                {t('cta')}
              </Button>
            ) : (
              <Link
                href={`/${locale}/marketplace`}
                onClick={handleGoToMarketplace}
                className="ui-button action-button w-full inline-flex items-center justify-center gap-2 min-h-12 px-5 py-3 text-base rounded-2xl"
              >
                <span>{t('cta')}</span>
                <FiArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />
              </Link>
            )}

            <Button
              variant="ghost"
              className="w-full text-xs font-semibold text-brand-muted hover:text-brand-primary"
              onClick={() => setOpen(false)}
            >
              {t('close')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
