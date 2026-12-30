'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  FaChartLine,
  FaCheck,
  FaCheckCircle,
  FaCrown,
  FaCopy,
  FaLock,
  FaQrcode,
  FaShareAlt,
  FaTrophy,
  FaUsers,
} from 'react-icons/fa';
import { GramAmount, GramMark } from '@/components/ui/GramAmount';
import { useUser } from '@/context/UserContext';
import { useSWRFetch } from '@/hooks/useSWRFetch';
import { useAnimationsEnabled } from '@/hooks/useAnimationsEnabled';
import { telegramHaptic } from '@/lib/telegram';
import { mainMiniAppLink, shareInvitation } from '@/lib/invitations';
import { logTelemetryEvent } from '@/lib/telemetry';
import { copyToClipboard } from '@/lib/clipboard';
import { formatUsd } from '@/lib/settlement';
import { Avatar } from './ui/Avatar';
import { Badge, BadgeRow } from './ui/Badge';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { CountUp } from './ui/CountUp';
import { EmptyState } from './ui/EmptyState';
import { ErrorState } from './ui/ErrorState';
import { MetaLine } from './ui/MetaLine';
import { SectionHeader } from './ui/PageHeader';
import { SegmentedControl } from './ui/SegmentedControl';
import { Skeleton, StatTileSkeleton } from './ui/Skeleton';
import { ReferralQrModal } from './ReferralQrModal';

interface EarningPoint { date: string; amount: number; }
interface ReferralRewardTerms {
  required_games: number;
  referrer_bonus_cents: number;
  referrer_xp_bonus?: number;
  recruit_bonus_cents?: number;
  recruit_xp_bonus?: number;
  gram_reward_nano: string;
  gram_requires_deposit: boolean;
  daily_bonus_cap: number;
  daily_bonuses_used?: number;
}
interface ReferralProgress {
  joined: number;
  pending_activity: number;
  qualified: number;
  usdt_credited: number;
  gram_credited: number;
}
interface ReferralCommissionTier {
  name: string;
  level: number;
  active_depth: number;
  tier_max_depth: number;
  wager_l1_percent: number;
  subscription_l1_percent: number;
  next_tier_name?: string | null;
  next_tier_level?: number | null;
}
interface ReferralMilestone {
  target: number;
  code: string;
  xp_reward: number;
  usdt_reward_cents: number;
  reached: boolean;
  credited: boolean;
}
interface RecentReferralItem {
  display_name: string;
  joined_at: string;
  qualifying_games: number;
  required_games: number;
  has_deposited: boolean;
  qualified: boolean;
  usdt_credited: boolean;
  gram_credited: boolean;
}
interface ReferralStats {
  reward_terms?: ReferralRewardTerms;
  milestone_progress?: ReferralProgress;
  commission_tier?: ReferralCommissionTier;
  milestones?: ReferralMilestone[];
  recent_referrals?: RecentReferralItem[];
  qualifying_min_moves?: number;
  gram_rewards_nano?: string;
  gram_rewarded_referrals?: number;
  total_referrals: number;
  activated_referrals?: number;
  activation_rate?: number;
  active_referrals: number;
  total_earnings_usdt: number;
  earnings_chart: EarningPoint[];
}
interface ReferralDashboardProps {
  referralCode?: string;
  botUsername?: string;
  hideHeader?: boolean;
}

type TrackerTab = 'milestones' | 'friends';

function EarningsChart({ data, label, peakLabel }: { data: EarningPoint[]; label: string; peakLabel: string }) {
  const gradId = useId();
  const values = new Map(data.map(point => [point.date, point.amount]));
  const today = new Date();
  const amounts = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - (29 - index));
    return Math.max(0, values.get(date.toISOString().slice(0, 10)) || 0);
  });
  const peak = Math.max(0.01, ...amounts);
  const coords = amounts.map((amount, index) => ({
    x: 8 + (index * 284) / 29,
    y: 76 - (amount / peak) * 60,
  }));
  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)},82 L ${coords[0].x.toFixed(1)},82 Z`;

  return (
    <div className="space-y-1.5 rounded-xl border border-brand-border bg-brand-elevated p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 t-caption font-semibold text-brand-muted">
          <FaChartLine size={12} aria-hidden="true" />
          {label}
        </span>
        <span className="t-caption font-semibold tabular-nums text-brand-action">{peakLabel}</span>
      </div>
      <svg viewBox="0 0 300 86" role="img" aria-label={label} className="h-16 w-full text-brand-action">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={linePath} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function ReferralStatsSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTileSkeleton metaLines={1} />
        <StatTileSkeleton metaLines={1} />
        <StatTileSkeleton metaLines={1} />
        <StatTileSkeleton metaLines={1} />
      </div>
      <Card variant="solid" className="space-y-3 p-4" aria-hidden="true">
        <Skeleton variant="rectangular" height={44} className="w-full rounded-2xl" />
        <div className="space-y-2">
          <div className="flex justify-between gap-2">
            <Skeleton textRole="body" width="45%" />
            <Skeleton textRole="caption" width="18%" />
          </div>
          <Skeleton variant="rectangular" height={10} className="w-full rounded-full" />
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {[0, 1, 2, 3].map(i => (
            <Skeleton key={i} variant="rectangular" height={56} className="w-full rounded-xl" />
          ))}
        </div>
      </Card>
    </div>
  );
}

/** Referral metrics come only from /users/referrals/stats; unavailable is never shown as zero. */
export default function ReferralDashboard({ referralCode, botUsername, hideHeader = false }: ReferralDashboardProps = {}) {
  const t = useTranslations('Referral');
  const offer = useTranslations('BalanceOpportunity');
  const inviteText = useTranslations('Invitations');
  const tg = useTranslations('Gram');
  const ti = useTranslations('Index');
  const locale = useLocale();
  const animations = useAnimationsEnabled();
  const { stats: user, syncStats, syncBalance } = useUser();
  const { data, error, isLoading, mutate } = useSWRFetch<ReferralStats>('/api/v1/users/referrals/stats', {
    refreshInterval: 30000,
    revalidateOnFocus: true,
  });

  const [feedback, setFeedback] = useState('');
  const [copied, setCopied] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [activeTab, setActiveTab] = useState<TrackerTab>('milestones');
  const [selectedMilestoneCode, setSelectedMilestoneCode] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') {
        void Promise.resolve(mutate()).catch(() => undefined);
        void Promise.resolve(syncBalance?.()).catch(() => undefined);
      }
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [mutate, syncBalance]);

  const referralStats =
    data &&
    Number.isFinite(data.total_referrals) &&
    Number.isFinite(data.active_referrals) &&
    Number.isFinite(data.total_earnings_usdt)
      ? data
      : null;

  const code = user?.referral_code || referralCode || '';
  const validCode = /^[A-Za-z0-9_-]{1,60}$/.test(code);
  const bot = (user?.bot_username || botUsername || process.env.NEXT_PUBLIC_BOT_USERNAME || 'chess_matbot').replace(/^@+/, '');
  const inviteLink = validCode ? mainMiniAppLink(bot, `ref_${code}`) : '';
  const compactLinkDisplay = validCode ? `t.me/${bot}?startapp=ref_${code}` : '';

  const milestoneName = (milestoneCode: string) => {
    switch (milestoneCode) {
      case 'recruit': return t('milestone_recruit');
      case 'architect': return t('milestone_architect');
      case 'commander': return t('milestone_commander');
      case 'elite': return t('milestone_elite');
      default: return t('milestone_recruit');
    }
  };

  const tierName = (name: string) => {
    switch (name.toLowerCase()) {
      case 'pawn': return t('tier_pawn');
      case 'knight': return t('tier_knight');
      case 'master': return t('tier_master');
      case 'elite': return t('tier_elite');
      default: return t('tier_recruit');
    }
  };

  const milestones = useMemo(
    () => (Array.isArray(referralStats?.milestones) ? referralStats.milestones : []),
    [referralStats?.milestones],
  );
  const recentReferrals = useMemo(
    () => (Array.isArray(referralStats?.recent_referrals) ? referralStats.recent_referrals : []),
    [referralStats?.recent_referrals],
  );
  const activatedCount = referralStats?.activated_referrals ?? 0;
  const nextMilestone = useMemo(
    () => milestones.find(item => !item.reached) ?? milestones[milestones.length - 1] ?? null,
    [milestones],
  );
  const inspectedMilestone = useMemo(
    () => milestones.find(item => item.code === selectedMilestoneCode) ?? nextMilestone,
    [milestones, selectedMilestoneCode, nextMilestone],
  );

  const copyInvite = async () => {
    if (!validCode) return;
    logTelemetryEvent('referral_copy', { source: 'referral_dashboard' });
    if (await copyToClipboard(inviteLink)) {
      setFeedback('');
      setCopied(true);
      telegramHaptic('success');
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      setFeedback(offer('copy_failed'));
    }
  };

  const shareInvite = () => {
    if (!validCode) return;
    telegramHaptic('selection');
    try {
      if (shareInvitation(inviteLink, inviteText('referral_share_text')) === false) throw new Error('Share blocked');
      setFeedback(offer('share_opened'));
      logTelemetryEvent('referral_share_opened', { source: 'referral_dashboard' });
    } catch {
      setFeedback(offer('share_failed'));
    }
  };

  const rewardTerms = referralStats?.reward_terms;
  const dailyCap = rewardTerms?.daily_bonus_cap ?? 0;
  const dailyUsed = Math.max(0, rewardTerms?.daily_bonuses_used ?? 0);
  const dailyRemaining = Math.max(0, dailyCap - dailyUsed);
  const dailyPct = dailyCap > 0 ? Math.min(100, Math.round((dailyUsed / dailyCap) * 100)) : 0;

  const progressTransition = animations ? 'transition-[width] duration-700 ease-out' : '';
  const hasTrackerContent = Boolean(
    milestones.length > 0 ||
    referralStats?.commission_tier ||
    referralStats?.milestone_progress ||
    recentReferrals.length > 0 ||
    (referralStats?.earnings_chart && referralStats.earnings_chart.length > 0)
  );

  const peakChartAmount = referralStats?.earnings_chart?.length
    ? Math.max(...referralStats.earnings_chart.map(point => Math.max(0, point.amount)))
    : 0;

  return (
    <section aria-labelledby={hideHeader ? undefined : 'referrals-heading'} className="w-full space-y-3">
      {!hideHeader && (
        <SectionHeader
          id="referrals-heading"
          title={t('dashboard_title')}
          action={
            referralStats?.commission_tier ? (
              <Badge variant="amber" icon={<FaCrown aria-hidden="true" />}>
                {tierName(referralStats.commission_tier.name)}
              </Badge>
            ) : undefined
          }
        />
      )}

      {/* 1. Action-First Invite & Earn Hub */}
      <Card variant="solid" className="space-y-3.5 p-4">
        <div className="space-y-2">
          <div className="space-y-0.5">
            <h3 className="t-title-3 text-brand-primary">{t('hub_headline')}</h3>
            <p className="t-caption text-brand-muted">{t('hub_subtitle')}</p>
          </div>

          {/* Give & Get Reward Strip */}
          {rewardTerms ? (
            <div className="space-y-1.5">
              <BadgeRow>
                <Badge variant="emerald">
                  <bdi dir="ltr">+{formatUsd(rewardTerms.referrer_bonus_cents)} USDT</bdi>
                </Badge>
                {typeof rewardTerms.referrer_xp_bonus === 'number' && rewardTerms.referrer_xp_bonus > 0 && (
                  <Badge variant="amber">
                    <bdi dir="ltr">+{rewardTerms.referrer_xp_bonus} XP</bdi>
                  </Badge>
                )}
                <Badge variant="cyan" icon={<GramMark className="h-3.5 w-3.5" />}>
                  <bdi dir="ltr">+1 GRAM</bdi>
                </Badge>
              </BadgeRow>
              {typeof rewardTerms.recruit_bonus_cents === 'number' && typeof rewardTerms.recruit_xp_bonus === 'number' && (
                <p className="t-caption text-brand-muted">
                  {t('friend_gets_perk', {
                    amount: formatUsd(rewardTerms.recruit_bonus_cents),
                    xp: rewardTerms.recruit_xp_bonus,
                  })}
                </p>
              )}
            </div>
          ) : isLoading ? (
            <div className="flex flex-wrap gap-2" aria-hidden="true">
              <Skeleton variant="rectangular" width={88} height={26} className="rounded-chip" />
              <Skeleton variant="rectangular" width={72} height={26} className="rounded-chip" />
              <Skeleton variant="rectangular" width={84} height={26} className="rounded-chip" />
            </div>
          ) : null}
        </div>

        {/* Rolling 24h Daily Bonus Slots Progress Bar */}
        {rewardTerms && dailyCap > 0 && (
          <div className="space-y-1.5 rounded-xl border border-brand-border bg-brand-elevated p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="t-caption font-semibold text-brand-primary">{t('daily_cap_label')}</span>
              <span
                dir="ltr"
                className={`t-caption font-bold tabular-nums ${
                  dailyUsed >= dailyCap ? 'text-brand-gold-ink' : 'text-brand-action'
                }`}
              >
                {Math.min(dailyUsed, dailyCap)} / {dailyCap}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label={t('daily_cap_label')}
              aria-valuemin={0}
              aria-valuemax={dailyCap}
              aria-valuenow={Math.min(dailyUsed, dailyCap)}
              className="w-full"
            >
              {dailyCap <= 10 ? (
                <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${dailyCap}, minmax(0, 1fr))` }} aria-hidden="true">
                  {Array.from({ length: dailyCap }, (_, idx) => (
                    <span
                      key={idx}
                      className={`h-2 rounded-full border ${
                        idx < dailyUsed
                          ? 'border-brand-emerald-opacity-20 bg-brand-action'
                          : 'border-brand-border bg-brand-surface'
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <div className="h-2 w-full overflow-hidden rounded-full border border-brand-border bg-brand-surface" aria-hidden="true">
                  <div
                    className={`h-full rounded-full bg-brand-action ${progressTransition}`}
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
              )}
            </div>

            <p className="t-caption text-brand-muted">
              {dailyUsed >= dailyCap
                ? t('daily_cap_reached')
                : t('daily_cap_remaining', { remaining: dailyRemaining })}
            </p>
          </div>
        )}

        {/* Primary Share CTA + Streamlined Copy/QR Row */}
        {validCode ? (
          <div className="space-y-2">
            <Button
              variant="action"
              size="lg"
              onClick={shareInvite}
              leftIcon={<FaShareAlt size={16} />}
              className="w-full text-base font-semibold"
            >
              {t('share_now')}
            </Button>

            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={copyInvite}
                aria-label={copied ? t('copied') : t('copy_link_aria')}
                className="ui-tap-target flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-brand-border bg-brand-elevated px-3 py-2 text-start transition-colors hover:border-brand-border-opacity-30 cursor-pointer"
              >
                <span className="min-w-0 flex-1 truncate font-mono text-caption text-brand-primary" dir="ltr">
                  {compactLinkDisplay}
                </span>
                <span className={`inline-flex shrink-0 items-center gap-1.5 t-caption font-semibold ${copied ? 'text-brand-action' : 'text-brand-muted'}`}>
                  {copied ? <FaCheck size={12} aria-hidden="true" /> : <FaCopy size={12} aria-hidden="true" />}
                  <span>{copied ? t('copied') : t('copy')}</span>
                </span>
              </button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  telegramHaptic('selection');
                  setShowQrModal(true);
                }}
                aria-label={t('qr_code_button')}
                leftIcon={<FaQrcode size={16} className="text-brand-action" />}
                className="shrink-0 px-3"
              >
                {t('qr_short')}
              </Button>
            </div>
          </div>
        ) : (
          <ErrorState title={t('your_link')} message={ti('load_failed')} onRetry={() => syncStats()} retryLabel={ti('retry')} />
        )}

        {error && referralStats && <p role="status" className="t-caption text-brand-danger">{offer('failed')}</p>}
        {feedback && <p role="status" className="t-caption text-brand-muted">{feedback}</p>}
      </Card>

      {/* 2. Unified Performance Metrics & Interactive Gamification Hub */}
      {!referralStats && (error || !isLoading) ? (
        <ErrorState title={ti('load_failed')} message={ti('load_failed')} onRetry={() => mutate()} retryLabel={ti('retry')} />
      ) : !referralStats && isLoading ? (
        <ReferralStatsSkeleton />
      ) : referralStats ? (
        <>
          {/* Unified 2x2 Metrics Grid (Zero Duplication, 320px Safe) */}
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={offer('progress_title')}>
            <div className="ui-stat">
              <dt className="flex items-center justify-between gap-1 t-caption font-semibold text-brand-muted" aria-label={offer('joined')}>
                <span className="truncate">{offer('stage_joined')}</span>
                <FaUsers size={13} className="shrink-0" aria-hidden="true" />
              </dt>
              <dd className="ui-stat__value">
                <CountUp value={referralStats.total_referrals} format={n => n.toLocaleString(locale)} />
              </dd>
              <dd className="ui-stat__meta">
                {t('active_this_week_meta', { count: referralStats.active_referrals.toLocaleString(locale) })}
              </dd>
            </div>

            <div className="ui-stat ui-stat--accent">
              <dt className="flex items-center justify-between gap-1 t-caption font-semibold text-brand-action" aria-label={offer('qualified')}>
                <span className="truncate">{offer('stage_qualified')}</span>
                <FaCheckCircle size={13} className="shrink-0" aria-hidden="true" />
              </dt>
              <dd className="ui-stat__value">
                {(referralStats.milestone_progress?.qualified ?? referralStats.activated_referrals ?? 0).toLocaleString(locale)}
              </dd>
              <dd className="ui-stat__meta">
                {referralStats.milestone_progress
                  ? t('pending_count_meta', { count: referralStats.milestone_progress.pending_activity.toLocaleString(locale) })
                  : t('active_sublabel')}
              </dd>
            </div>

            <div className="ui-stat ui-stat--gold">
              <dt className="flex items-center justify-between gap-1 t-caption font-semibold text-brand-gold-ink">
                <span className="truncate">{t('earnings_label')}</span>
                <FaChartLine size={13} className="shrink-0" aria-hidden="true" />
              </dt>
              <dd className="ui-stat__value whitespace-nowrap">
                <bdi>{formatUsd(Math.round(referralStats.total_earnings_usdt * 100))}</bdi>
                <span className="sr-only"> USDT</span>
              </dd>
              {referralStats.milestone_progress ? (
                <dd className="ui-stat__meta flex flex-wrap items-baseline gap-x-1.5">
                  <span>{offer('usdt_credited')}</span>
                  <span className="font-semibold tabular-nums text-brand-primary">
                    {referralStats.milestone_progress.usdt_credited.toLocaleString(locale)}
                  </span>
                </dd>
              ) : (
                <dd className="ui-stat__meta">{t('total_earned')}</dd>
              )}
            </div>

            <div className="ui-stat ui-stat--info">
              <dt className="flex items-center justify-between gap-1 t-caption font-semibold text-brand-muted">
                <span className="truncate">{tg('referral_earned')}</span>
              </dt>
              <dd className="pt-0.5">
                <GramAmount nano={referralStats.gram_rewards_nano} className="t-numeric text-brand-primary" />
              </dd>
              <dd className="ui-stat__meta">
                {typeof referralStats.gram_rewarded_referrals === 'number'
                  ? tg('referral_qualified', { count: referralStats.gram_rewarded_referrals })
                  : t('perk_gram_reward')}
              </dd>
            </div>
          </dl>

          {/* Interactive Gamification & Friend Progress Panel */}
          {hasTrackerContent && (
            <Card variant="solid" className="space-y-4 p-4">
              <SegmentedControl<TrackerTab>
                size="sm"
                aria-label={t('tracker_tabs_aria')}
                value={activeTab}
                onChange={setActiveTab}
                options={[
                  { value: 'milestones', label: t('tab_milestones') },
                  {
                    value: 'friends',
                    label: t('tab_friends'),
                    badge: referralStats.total_referrals > 0 ? referralStats.total_referrals.toLocaleString(locale) : undefined,
                  },
                ]}
              />

              {activeTab === 'milestones' ? (
                <div className="space-y-3.5">
                  {/* Milestone Rank Ladder & Progress Bar */}
                  {milestones.length > 0 && nextMilestone && (
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <span className={`ui-icon-tile shrink-0 ${nextMilestone.reached ? 'ui-icon-tile--success' : 'ui-icon-tile--gold'}`}>
                            <FaTrophy size={16} aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="t-label text-brand-primary break-words">
                              {milestones.every(m => m.reached)
                                ? t('all_milestones_reached')
                                : t('next_milestone_title', { rank: milestoneName(nextMilestone.code) })}
                            </p>
                            <p className="t-caption text-brand-muted">
                              {milestones.every(m => m.reached)
                                ? t('milestone_unlocked')
                                : t('milestone_remaining', { count: Math.max(0, nextMilestone.target - activatedCount) })}
                            </p>
                          </div>
                        </div>

                        <span dir="ltr" className="t-numeric-sm tabular-nums text-brand-primary shrink-0 pt-0.5">
                          {activatedCount.toLocaleString(locale)} / {nextMilestone.target.toLocaleString(locale)}
                        </span>
                      </div>

                      {/* Milestone Progress Track */}
                      <div
                        role="progressbar"
                        aria-label={t('milestone_progress_aria', { current: activatedCount, target: nextMilestone.target })}
                        aria-valuemin={0}
                        aria-valuemax={nextMilestone.target}
                        aria-valuenow={Math.min(activatedCount, nextMilestone.target)}
                        className="app-progress-track relative h-2.5 w-full overflow-hidden rounded-full border"
                      >
                        <div
                          className={`absolute start-0 top-0 h-full rounded-full app-progress-fill--secured ${progressTransition}`}
                          style={{ width: `${Math.min(100, Math.round((activatedCount / Math.max(1, nextMilestone.target)) * 100))}%` }}
                        />
                      </div>

                      {/* Interactive 4-Node Milestone Stepper */}
                      <div className="grid grid-cols-2 gap-1.5 min-[360px]:grid-cols-4" role="group" aria-label={t('tab_milestones')}>
                        {milestones.map((item) => {
                          const isSelected = inspectedMilestone?.code === item.code;
                          const isCurrentTarget = !item.reached && nextMilestone.code === item.code;
                          const compactXp =
                            item.xp_reward >= 1000
                              ? `${Number((item.xp_reward / 1000).toFixed(1))}k XP`
                              : `${item.xp_reward} XP`;
                          return (
                            <button
                              key={item.code}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => {
                                telegramHaptic('selection');
                                setSelectedMilestoneCode(item.code);
                              }}
                              className={`ui-tap-target flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-2 text-center transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-brand-action bg-brand-emerald-opacity-10 text-brand-primary'
                                  : item.reached
                                  ? 'border-brand-emerald-opacity-20 bg-brand-elevated text-brand-primary'
                                  : isCurrentTarget
                                  ? 'border-brand-border-opacity-30 bg-brand-elevated text-brand-primary'
                                  : 'border-brand-border bg-brand-surface text-brand-muted hover:bg-brand-elevated'
                              }`}
                            >
                              <span className={`inline-flex items-center gap-1 t-numeric-sm tabular-nums ${item.reached ? 'text-brand-action' : 'text-brand-primary'}`}>
                                {item.reached ? (
                                  <FaCheck size={11} aria-hidden="true" />
                                ) : isCurrentTarget ? (
                                  <FaTrophy size={11} className="text-brand-gold-ink" aria-hidden="true" />
                                ) : (
                                  <FaLock size={10} className="text-brand-muted" aria-hidden="true" />
                                )}
                                <span>{item.target}</span>
                              </span>
                              <span className="t-caption text-brand-gold-ink tabular-nums" dir="ltr">
                                {item.usdt_reward_cents > 0 ? `+${formatUsd(item.usdt_reward_cents)}` : `+${compactXp}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Inspected Milestone Detail Bar */}
                      {inspectedMilestone && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-border bg-brand-elevated px-3 py-2.5">
                          <div className="min-w-0 space-y-0.5">
                            <p className="t-label text-brand-primary">{milestoneName(inspectedMilestone.code)}</p>
                            <MetaLine className="t-caption text-brand-muted">
                              <span>{t('milestone_target_friends', { count: inspectedMilestone.target })}</span>
                              <bdi dir="ltr" className="text-brand-gold-ink font-semibold">+{inspectedMilestone.xp_reward.toLocaleString(locale)} XP</bdi>
                              {inspectedMilestone.usdt_reward_cents > 0 && (
                                <bdi dir="ltr" className="text-brand-action font-semibold">+{formatUsd(inspectedMilestone.usdt_reward_cents)} USDT</bdi>
                              )}
                            </MetaLine>
                          </div>
                          <Badge variant={inspectedMilestone.credited || inspectedMilestone.reached ? 'emerald' : 'secondary'}>
                            {inspectedMilestone.credited
                              ? t('milestone_credited')
                              : inspectedMilestone.reached
                              ? t('milestone_unlocked')
                              : `${Math.min(activatedCount, inspectedMilestone.target)}/${inspectedMilestone.target}`}
                          </Badge>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Ongoing Commission Tier Card */}
                  {referralStats.commission_tier && (
                    <div className="space-y-2.5 rounded-xl border border-brand-border bg-brand-elevated p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <span className="ui-icon-tile ui-icon-tile--gold shrink-0">
                            <FaCrown size={15} aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="t-label text-brand-primary break-words">
                              {t('commission_tier_title', { tier: tierName(referralStats.commission_tier.name) })}
                            </p>
                            <MetaLine className="t-caption text-brand-muted">
                              <span>{t('tier_wager_rate', { rate: referralStats.commission_tier.wager_l1_percent })}</span>
                              <span>{t('tier_vip_rate', { rate: referralStats.commission_tier.subscription_l1_percent })}</span>
                              <span>{t('tier_depth', { depth: referralStats.commission_tier.active_depth })}</span>
                            </MetaLine>
                          </div>
                        </div>
                        <Badge variant="secondary">
                          {t('tier_level_badge', { level: referralStats.commission_tier.level })}
                        </Badge>
                      </div>

                      {referralStats.commission_tier.next_tier_name && referralStats.commission_tier.next_tier_level ? (
                        <div className="space-y-1">
                          <div
                            role="progressbar"
                            aria-label={t('next_tier_hint', {
                              tier: tierName(referralStats.commission_tier.next_tier_name),
                              level: referralStats.commission_tier.next_tier_level,
                            })}
                            aria-valuemin={1}
                            aria-valuemax={referralStats.commission_tier.next_tier_level}
                            aria-valuenow={Math.min(referralStats.commission_tier.level, referralStats.commission_tier.next_tier_level)}
                            className="h-1.5 w-full overflow-hidden rounded-full border border-brand-border bg-brand-surface"
                          >
                            <div
                              className={`h-full rounded-full bg-brand-action ${progressTransition}`}
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.round((referralStats.commission_tier.level / referralStats.commission_tier.next_tier_level) * 100),
                                )}%`,
                              }}
                            />
                          </div>
                          <p className="t-caption text-brand-muted">
                            {t('next_tier_hint', {
                              tier: tierName(referralStats.commission_tier.next_tier_name),
                              level: referralStats.commission_tier.next_tier_level,
                            })}
                          </p>
                        </div>
                      ) : (
                        <p className="t-caption text-brand-action">{t('max_tier_hint')}</p>
                      )}
                    </div>
                  )}

                  {/* 30-Day Earnings Area Sparkline */}
                  {Array.isArray(referralStats.earnings_chart) && referralStats.earnings_chart.length > 0 && (
                    <EarningsChart
                      data={referralStats.earnings_chart}
                      label={t('chart_label')}
                      peakLabel={t('chart_peak', { amount: formatUsd(Math.round(peakChartAmount * 100)) })}
                    />
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {/* Conversion Funnel & Credits Issued Breakdown */}
                  {referralStats.milestone_progress && (
                    <div className="space-y-2.5 rounded-xl border border-brand-border bg-brand-elevated p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="t-caption font-semibold text-brand-primary">{t('conversion_label')}</span>
                        <span dir="ltr" className="t-caption font-semibold tabular-nums text-brand-muted">
                          {referralStats.milestone_progress.qualified.toLocaleString(locale)} / {referralStats.milestone_progress.joined.toLocaleString(locale)}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={t('conversion_label')}
                        aria-valuemin={0}
                        aria-valuemax={Math.max(1, referralStats.milestone_progress.joined)}
                        aria-valuenow={referralStats.milestone_progress.qualified}
                        className="h-2 w-full overflow-hidden rounded-full border border-brand-border bg-brand-surface"
                      >
                        <div
                          className={`h-full rounded-full bg-brand-action ${progressTransition}`}
                          style={{
                            width: `${
                              referralStats.milestone_progress.joined > 0
                                ? Math.min(100, Math.round((referralStats.milestone_progress.qualified / referralStats.milestone_progress.joined) * 100))
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                      <MetaLine className="t-caption text-brand-muted">
                        <span>{offer('issued_title')}</span>
                        <span>{offer('usdt_credited')}: {referralStats.milestone_progress.usdt_credited.toLocaleString(locale)}</span>
                        <span>{offer('gram_credited')}: {referralStats.milestone_progress.gram_credited.toLocaleString(locale)}</span>
                      </MetaLine>
                    </div>
                  )}

                  {/* Recent / Progressing Friends List */}
                  <div className="space-y-2">
                    <p className="ui-eyebrow">{t('recent_friends_title')}</p>
                    {recentReferrals.length > 0 ? (
                      <ul className="space-y-2">
                        {recentReferrals.map((friend, idx) => {
                          const reqGames = Math.max(1, friend.required_games || 3);
                          const played = Math.min(reqGames, Math.max(0, friend.qualifying_games));
                          return (
                            <li key={`${friend.display_name}-${friend.joined_at}-${idx}`} className="ui-list-row">
                              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <Avatar size="sm" name={friend.display_name} />
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <p className="t-label truncate text-brand-primary">{friend.display_name}</p>
                                  <MetaLine className="t-caption text-brand-muted">
                                    <span className="tabular-nums">{t('friend_matches_progress', { played, required: reqGames })}</span>
                                    <span className={`inline-flex items-center gap-1 ${friend.has_deposited ? 'text-brand-action' : 'text-brand-muted'}`}>
                                      {friend.has_deposited && <FaCheck size={10} aria-hidden="true" />}
                                      {friend.has_deposited ? t('friend_deposit_done') : t('friend_deposit_needed')}
                                    </span>
                                  </MetaLine>
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-col items-end gap-1.5">
                                <Badge variant={friend.usdt_credited || friend.gram_credited ? 'emerald' : friend.qualified ? 'cyan' : 'secondary'}>
                                  {friend.usdt_credited || friend.gram_credited
                                    ? t('friend_status_credited')
                                    : friend.qualified
                                    ? t('friend_status_qualified')
                                    : t('friend_status_progress')}
                                </Badge>
                                <div
                                  className="grid w-16 gap-1"
                                  style={{ gridTemplateColumns: `repeat(${reqGames}, minmax(0, 1fr))` }}
                                  role="progressbar"
                                  aria-label={t('friend_matches_progress', { played, required: reqGames })}
                                  aria-valuemin={0}
                                  aria-valuemax={reqGames}
                                  aria-valuenow={played}
                                >
                                  {Array.from({ length: reqGames }, (_, seg) => (
                                    <span
                                      key={seg}
                                      className={`h-1.5 rounded-full ${seg < played ? 'bg-brand-action' : 'bg-brand-elevated border border-brand-border'}`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : referralStats.total_referrals === 0 ? (
                      <EmptyState
                        icon={<FaUsers size={22} className="text-brand-action" aria-hidden="true" />}
                        title={t('friends_empty_title')}
                        description={t('friends_empty_desc')}
                        actionLabel={validCode ? t('share_now') : undefined}
                        onAction={validCode ? shareInvite : undefined}
                      />
                    ) : (
                      <p className="t-caption text-brand-muted">{t('friends_sync_hint')}</p>
                    )}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* 3. Single Source of Truth: Qualification Checklist & Honest Terms */}
          <Card variant="solid" className="space-y-3 p-4">
            <div className="flex items-start gap-3">
              <span className="ui-icon-tile ui-icon-tile--info shrink-0">
                <GramMark className="h-5 w-5" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <h3 className="t-title-3 text-brand-primary">{tg('referral_reward')}</h3>
                <p className="t-caption text-brand-muted">{tg('referral_credited_once')}</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="ui-eyebrow">{tg('referral_needs')}</p>
              <ol className="ui-steps">
                <li><span>{tg('referral_step_join')}</span></li>
                <li>
                  <span>
                    {tg('referral_step_deposit')}
                    <span className="ui-steps__hint">{t('gram_deposit_hint')}</span>
                  </span>
                </li>
                <li>
                  <span>
                    {tg('referral_step_matches')}
                    {typeof referralStats.qualifying_min_moves === 'number' && (
                      <span className="ui-steps__hint">
                        {tg('referral_minimum', { moves: referralStats.qualifying_min_moves })}
                      </span>
                    )}
                  </span>
                </li>
              </ol>
            </div>

            <div className="space-y-1 border-t border-brand-border pt-3 t-caption text-brand-muted">
              {rewardTerms && (
                <p className="text-brand-primary font-medium">
                  {offer('bonus', {
                    amount: (rewardTerms.referrer_bonus_cents / 100).toFixed(2),
                    cap: rewardTerms.daily_bonus_cap,
                  })}
                </p>
              )}
              <p>{offer('separate')}</p>
              <p>{offer('delayed')}</p>
            </div>
          </Card>
        </>
      ) : null}

      {validCode && (
        <ReferralQrModal
          isOpen={showQrModal}
          onClose={() => setShowQrModal(false)}
          inviteLink={inviteLink}
          botUsername={bot}
          code={code}
        />
      )}
    </section>
  );
}
