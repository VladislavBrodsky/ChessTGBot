'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { FaTrophy } from 'react-icons/fa';
import { FiInfo } from 'react-icons/fi';
import { apiFetch } from '@/lib/api';
import { telegramHaptic } from '@/lib/telegram';
import { useUser } from '@/context/UserContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

interface Standing { rank: number; name: string; score: number; wins: number; games: number; prize_gram: number; is_me: boolean }
interface Weekly {
  enabled: boolean;
  started: boolean;
  seconds_to_start: number;
  seconds_left: number;
  prize_pool_gram: number;
  prizes_gram: number[];
  rules: { score: { win: number; draw: number; loss: number }; min_plies: number; max_games_per_opponent: number; max_games_per_day: number; min_games_to_place: number; min_account_age_days: number };
  players: number;
  standings: Standing[];
  me: { rank: number | null; score: number; games: number; wins: number; games_to_place: number } | null;
}

const PATH = '/api/v1/arena/weekly';
async function readWeekly(): Promise<Weekly | null> {
  const response = await apiFetch(PATH, { cache: 'no-store' });
  // Lets the frontend ship before the backend route exists.
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Tournament unavailable');
  const data = await response.json();
  if (!data || !Array.isArray(data.standings) || !Array.isArray(data.prizes_gram)) throw new Error('Tournament unavailable');
  return data;
}

export function formatCountdown(seconds: number): { d: number; h: number; m: number } {
  const s = Math.max(0, Math.floor(seconds));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60) };
}

export default function WeeklyTournamentCard() {
  const t = useTranslations('WeeklyTournament');
  const locale = useLocale();
  const router = useRouter();
  const { stats, loadingStats } = useUser();
  const { data, error } = useSWR(stats ? PATH : null, readWeekly, { refreshInterval: 60_000, errorRetryCount: 1 });
  const [rules, setRules] = useState(false);

  if ((!stats && !loadingStats) || error || data === null || data?.enabled === false) return null;
  if (!stats || !data) {
    // Mirrors the loaded card (header, stats panel, 5 rows, button) so the swap does not shift the page.
    return <Card variant="solid" className="p-4 space-y-3 border-amber-400/40" aria-busy="true" aria-label={t('title')}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="ui-icon-tile ui-icon-tile--gold"><FaTrophy size={19} aria-hidden="true" /></span>
          <div className="min-w-0"><h2 className="t-title-3 leading-snug">{t('title')}</h2><Skeleton textRole="caption" width="16ch" /></div>
        </div>
        <Button variant="secondary" size="sm" className="shrink-0 rounded-full text-xs" disabled>{t('rules_button')}</Button>
      </div>
      <div className="rounded-2xl border border-brand-border/60 bg-brand-elevated/40 p-3 space-y-2">
        <Skeleton textRole="caption" width="14ch" className="mx-auto" />
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[t('my_rank'), t('points'), t('games')].map(label => (
            <div key={label}><dt className="ui-stat__label">{label}</dt><dd className="t-numeric"><Skeleton textRole="numeric" width="3ch" className="mx-auto" /></dd></div>
          ))}
        </dl>
      </div>
      <ol className="space-y-1.5" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(i => <li key={i} className="ui-list-row"><Skeleton textRole="body" width="40%" /></li>)}
      </ol>
      <Button variant="primary" className="w-full font-bold" disabled>{t('play')}</Button>
    </Card>;
  }

  const cd = formatCountdown(data.started ? data.seconds_left : data.seconds_to_start);
  const countdown = t(data.started ? 'ends_in' : 'starts_in', cd);
  const top = data.standings.slice(0, 5);
  const me = data.me;
  const nf = (n: number) => n.toLocaleString(locale);

  return <>
    <Card variant="solid" className="p-4 space-y-3 border-amber-400/40" aria-labelledby="weekly-tournament-title">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="ui-icon-tile ui-icon-tile--gold shrink-0"><FaTrophy size={18} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h2 id="weekly-tournament-title" className="t-title-3 leading-snug">{t('title')}</h2>
            <p className="t-caption text-brand-gold-ink font-semibold leading-snug tabular-nums">{t('pool', { amount: nf(data.prize_pool_gram) })}</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" className="shrink-0 flex items-center gap-1.5 rounded-full text-xs"
          onClick={() => { telegramHaptic('selection'); setRules(true); }} aria-label={t('rules_title')}>
          <FiInfo size={14} aria-hidden="true" /><span>{t('rules_button')}</span>
        </Button>
      </div>

      <div className="rounded-2xl border border-brand-border/60 bg-brand-elevated/40 p-3 space-y-2">
        <p className="t-caption text-brand-muted text-center" aria-live="polite">{countdown}</p>
        {me && data.started && (
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div><dt className="ui-stat__label">{t('my_rank')}</dt><dd className="t-numeric">{me.rank ? `#${me.rank}` : '—'}</dd></div>
            <div><dt className="ui-stat__label">{t('points')}</dt><dd className="t-numeric">{nf(me.score)}</dd></div>
            <div><dt className="ui-stat__label">{t('games')}</dt><dd className="t-numeric">{nf(me.games)}</dd></div>
          </dl>
        )}
        {me && data.started && me.games_to_place > 0 && (
          <p className="t-caption text-brand-muted text-center">{t('to_place', { count: me.games_to_place })}</p>
        )}
      </div>

      {top.length > 0 ? (
        <ol className="space-y-1.5" aria-label={t('standings')}>
          {top.map(s => (
            <li key={s.rank} className={`ui-list-row ${s.is_me ? 'border-brand-action/60' : ''}`}>
              <span className="flex items-center gap-2 min-w-0">
                <span className="t-numeric-sm tabular-nums w-6 text-brand-muted">#{s.rank}</span>
                <span className="t-body font-medium truncate">{s.name}{s.is_me ? ` · ${t('you')}` : ''}</span>
              </span>
              <span className="flex items-center gap-3 shrink-0">
                <span className="t-numeric-sm tabular-nums">{t('pts', { count: s.score })}</span>
                <span className="t-numeric-sm tabular-nums text-brand-gold-ink font-semibold">{t('gram', { amount: nf(s.prize_gram) })}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="t-caption text-brand-muted text-center">{data.started ? t('empty') : t('prizes_line', { first: data.prizes_gram[0], second: data.prizes_gram[1], third: data.prizes_gram[2] })}</p>
      )}

      <Button variant="primary" className="w-full font-bold" onClick={() => { telegramHaptic('selection'); router.push(`/${locale}/game`); }}>
        {data.started ? t('play') : t('warm_up')}
      </Button>
    </Card>

    <Modal isOpen={rules} onClose={() => setRules(false)} title={t('rules_title')} description={t('pool', { amount: nf(data.prize_pool_gram) })}>
      <div className="space-y-3">
        <ul className="space-y-1.5 t-body text-brand-muted list-disc ps-5">
          <li>{t('rule_window')}</li>
          <li>{t('rule_score', data.rules.score)}</li>
          <li>{t('rule_games', { plies: data.rules.min_plies, opp: data.rules.max_games_per_opponent, day: data.rules.max_games_per_day })}</li>
          <li>{t('rule_place', { count: data.rules.min_games_to_place, days: data.rules.min_account_age_days })}</li>
          <li>{t('rule_payout')}</li>
        </ul>
        <ol className="grid grid-cols-2 gap-1.5">
          {data.prizes_gram.map((p, i) => (
            <li key={i} className="ui-list-row"><span className="t-numeric-sm">#{i + 1}</span><span className="t-numeric-sm text-brand-gold-ink">{t('gram', { amount: nf(p) })}</span></li>
          ))}
        </ol>
        <Button variant="secondary" className="w-full" onClick={() => setRules(false)}>{t('close')}</Button>
      </div>
    </Modal>
  </>;
}
