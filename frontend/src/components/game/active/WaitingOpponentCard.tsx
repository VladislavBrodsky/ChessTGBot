'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { FaChessKnight, FaCopy, FaCheck, FaShareAlt } from 'react-icons/fa';
import { GlyphMatrix } from '@/components/ui/GlyphMatrix';

export interface WaitingOpponentCardProps {
  gameState: any;
  userId?: number | null;
  gameId: string;
  inviteLink: string;
  copied: boolean;
  onCopyInvite: () => void;
  onShareInvite: () => void;
  onAbortGame: () => void;
  tWaitingOpponentTitle: string;
  tShareInviteHint: string;
  tWagerTier: string;
  tFreeMatch: string;
  tTimeControl: string;
  tInviteOnTelegram: string;
  tCancelRefundMatch: string;
  tWaitingKeepOpen: string;
}

export function WaitingOpponentCard({
  gameState,
  userId,
  inviteLink,
  copied,
  onCopyInvite,
  onShareInvite,
  onAbortGame,
  tWaitingOpponentTitle,
  tShareInviteHint,
  tWagerTier,
  tFreeMatch,
  tTimeControl,
  tInviteOnTelegram,
  tCancelRefundMatch,
  tWaitingKeepOpen,
}: WaitingOpponentCardProps) {
  const tc = useTranslations('Common');
  return (
    <div className="w-full max-w-md md:max-w-xl lg:max-w-2xl flex flex-col items-center gap-6 mx-auto px-1 animate-fade-in">
      <div className="w-full glass-panel fx-border-beam p-6 rounded-3xl border border-brand-border-opacity-10 bg-brand-surface flex flex-col items-center text-center shadow-premium relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-80" aria-hidden="true">
          <GlyphMatrix opacity={0.11} cellSize={22} mutationRate={0.04} interval={150} fadeBottom={0.7} />
        </div>
        {/* Ambient corner backlights */}
        <div className="absolute top-0 end-0 w-24 h-24 bg-[radial-gradient(circle,rgba(255,255,255,0.08)_0%,transparent_70%)] rounded-full -me-6 -mt-6 pointer-events-none" aria-hidden="true" />
        <div className="absolute bottom-0 start-0 w-24 h-24 bg-[radial-gradient(circle,rgba(59,130,246,0.15)_0%,transparent_70%)] rounded-full -ms-6 -mb-6 pointer-events-none" aria-hidden="true" />

        {/* Radar / Sonar pulse loading widget */}
        <div className="relative z-10 w-28 h-28 flex items-center justify-center rounded-full border border-brand-border-opacity-10 bg-brand-void mb-5 shadow-inner-glow">
          <div className="absolute inset-0 rounded-full border border-brand-primary/20 animate-ping opacity-40" />
          <div className="absolute w-20 h-20 rounded-full border border-brand-primary/10 animate-pulse opacity-60" />
          <div className="absolute w-14 h-14 rounded-full bg-brand-surface border border-brand-border-opacity-10 flex items-center justify-center shadow-premium">
            <FaChessKnight className="text-xl text-brand-action fx-breathe" aria-hidden="true" />
          </div>
        </div>

        <div className="relative z-10 flex flex-col space-y-1.5 mb-6">
          <span className="text-caption font-semibold text-brand-muted normal-case tracking-normal animate-pulse">
            {tWaitingOpponentTitle}
          </span>
          <span className="text-sm font-bold text-brand-primary normal-case tracking-normal">
            {tShareInviteHint}
          </span>
        </div>

        {/* Match details card */}
        <div className="relative z-10 w-full grid grid-cols-2 gap-3 mb-6 bg-brand-void/50 border border-brand-border-opacity-5 rounded-2xl p-4 shadow-sm">
          <div className="flex flex-col items-start text-start">
            <span className="text-caption font-bold text-brand-muted normal-case tracking-normal mb-1">
              {tWagerTier}
            </span>
            <span className="text-sm font-semibold text-brand-action tabular-nums">
              {gameState?.bid_amount > 0 
                ? `$${(gameState.bid_amount / 100).toFixed(2)} USDT` 
                : tFreeMatch}
            </span>
          </div>
          <div className="flex flex-col items-end text-end border-s border-brand-border-opacity-10 ps-3">
            <span className="text-caption font-bold text-brand-muted normal-case tracking-normal mb-1">
              {tTimeControl}
            </span>
            <span className="text-sm font-semibold text-brand-gold normal-case tabular-nums">
              {gameState?.time_control_seconds >= 60 
                ? `${gameState.time_control_seconds / 60} MIN` 
                : `${gameState?.time_control_seconds || 600}s`}
            </span>
          </div>
        </div>

        {/* Share link widget */}
        <div className="relative z-10 w-full space-y-3">
          <div className="relative w-full flex items-center bg-brand-void/80 border border-brand-border-opacity-10 rounded-xl px-3.5 py-3 shadow-inner-glow overflow-hidden">
            <span dir="ltr" className="text-caption font-mono text-brand-muted truncate select-all pe-8 w-full text-start">
              {inviteLink}
            </span>
            <button type="button"
              onClick={onCopyInvite}
              aria-label={copied ? tc('copied') : tc('copy')}
              className="ui-tap-target absolute end-1 text-brand-muted hover:text-brand-primary p-2 cursor-pointer transition-colors duration-150 active:scale-90"
            >
              {copied ? <FaCheck className="text-brand-action text-caption" aria-hidden="true" /> : <FaCopy className="text-caption" aria-hidden="true" />}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 w-full">
            <motion.button type="button"
              whileTap={{ scale: 0.985 }}
              onClick={onShareInvite}
              className="ui-tap-target fx-cta-sheen w-full action-button py-3.5 rounded-xl flex items-center justify-center gap-2 text-sm normal-case font-semibold tracking-normal cursor-pointer"
            >
              <FaShareAlt size={13} aria-hidden="true" />
              <span>{tInviteOnTelegram}</span>
            </motion.button>

            {gameState?.white_player_id === userId && (
              <motion.button type="button"
                whileTap={{ scale: 0.985 }}
                onClick={onAbortGame}
                className="ui-tap-target w-full bg-brand-rose-opacity-10 border border-brand-rose-opacity-20 hover:bg-brand-rose-opacity-20 text-brand-danger py-3 rounded-xl flex items-center justify-center gap-2 text-sm normal-case font-semibold tracking-normal cursor-pointer transition-all shadow-sm"
              >
                <span>{tCancelRefundMatch}</span>
              </motion.button>
            )}
          </div>
        </div>

      </div>
      
      <div className="w-full text-center px-4">
        <p className="text-caption font-semibold text-brand-muted normal-case tracking-normal leading-relaxed">
          {tWaitingKeepOpen}
        </p>
      </div>
    </div>
  );
}
