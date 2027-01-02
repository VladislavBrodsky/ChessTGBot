'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { FaCrown, FaFire } from 'react-icons/fa';
import { FiChevronRight, FiSettings, FiUser } from 'react-icons/fi';
import LayoutWrapper from '@/components/LayoutWrapper';
import XPProgressBar from '@/components/XPProgressBar';
import DailyTasks from '@/components/DailyTasks';
import ReferralDashboard, { type ReferralStats } from '@/components/ReferralDashboard';
import { GameHistoryList } from '@/components/game/GameHistoryList';
import { Avatar } from '@/components/ui/Avatar';
import { Badge, BadgeRow } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { MetaLine } from '@/components/ui/MetaLine';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  BreakdownSkeleton,
  RatingTrendSkeleton,
  Skeleton,
  SkeletonList,
  StatTileSkeleton,
} from '@/components/ui/Skeleton';
import { useUser } from '@/context/UserContext';
import { useSWRFetch } from '@/hooks/useSWRFetch';
import { getFullPhotoUrl } from '@/lib/api';
import { formatUsd } from '@/lib/settlement';
import { telegramHaptic } from '@/lib/telegram';

type ProfileView = 'overview' | 'referrals' | 'history';

// SVG Elo history chart component
function EloHistoryChart({ recentGames, currentElo }: { recentGames: any[]; currentElo: number }) {
  const t = useTranslations('Index');
  const WIDTH = 300;
  const HEIGHT = 76;
  const PAD = 8;

  if (!recentGames || recentGames.length === 0) {
    const midY = PAD + (HEIGHT - PAD * 2) / 2;
    return (
      <div className="relative">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" preserveAspectRatio="none" style={{ height: HEIGHT }} aria-hidden="true">
          <path d={`M ${PAD},${midY} L ${WIDTH - PAD},${midY}`} stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.4" fill="none" />
        </svg>
        <p className="absolute inset-0 flex items-center justify-center text-caption font-medium text-brand-muted">{t('no_rating_history')}</p>
      </div>
    );
  }

  const history = [currentElo];
  let tempElo = currentElo;
  for (let i = 0; i < Math.min(recentGames.length, 10); i++) {
    tempElo -= recentGames[i].elo_change || 0;
    history.push(tempElo);
  }
  history.reverse();

  const minVal = Math.min(...history) - 20;
  const maxVal = Math.max(...history) + 20;
  const range = maxVal - minVal;

  const pts = history.map((val, i) => {
    const x = PAD + (i / Math.max(1, history.length - 1)) * (WIDTH - PAD * 2);
    const y = PAD + (1 - (val - minVal) / Math.max(1, range)) * (HEIGHT - PAD * 2);
    return { x, y, val };
  });

  const pathD = pts.map((p, i) => (i === 0 ? `M ${p.x},${p.y}` : `L ${p.x},${p.y}`)).join(' ');
  const areaD = `${pathD} L ${pts[pts.length - 1].x},${HEIGHT - PAD} L ${pts[0].x},${HEIGHT - PAD} Z`;

  const isPositiveTrend = history[history.length - 1] >= history[0];
  const strokeColor = isPositiveTrend ? 'var(--color-brand-success)' : 'var(--color-brand-danger)';

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="w-full"
      preserveAspectRatio="none"
      style={{ height: HEIGHT }}
      role="img"
      aria-label={`${t('rating_trend')}: ${history[0]} → ${currentElo}`}
    >
      <defs>
        <linearGradient id="eloChartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill="url(#eloChartGrad)" />
      <path d={pathD} stroke={strokeColor} strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <path key={i} d={`M ${p.x},${p.y} L ${p.x},${p.y}`} stroke={strokeColor} strokeWidth="6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

export default function ProfilePage() {
  const t = useTranslations('Index');
  const tc = useTranslations('Common');
  const tp = useTranslations('Profile');
  const tr = useTranslations('Referral');
  const locale = useLocale();

  const { stats, statsError, syncStats } = useUser();
  const { data: referralPreview } = useSWRFetch<ReferralStats>('/api/v1/users/referrals/stats', {
    revalidateOnFocus: false,
  });

  const [activeView, setActiveView] = useState<ProfileView>('overview');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'overview' || requested === 'referrals' || requested === 'history') {
      setActiveView(requested);
    }
  }, []);

  const tgUser = stats || (typeof window !== 'undefined' ? (window as any).Telegram?.WebApp?.initDataUnsafe?.user : null);

  const header = (
    <PageHeader
      title={t('nav_profile')}
      icon={<FiUser />}
      actions={
        <Link href={`/${locale}/settings`} aria-label={t('nav_settings')} className="ui-icon-button">
          <FiSettings size={20} aria-hidden="true" />
        </Link>
      }
    />
  );

  if (statsError && !stats) {
    return (
      <LayoutWrapper className="w-full" hideHeaderControls>
        <main className="w-full app-page mx-auto">
          {header}
          <ErrorState title={t('load_failed')} message={t('load_failed')} onRetry={() => syncStats()} retryLabel={t('retry')} />
        </main>
      </LayoutWrapper>
    );
  }

  const unlockedItems: string[] = (() => {
    if (Array.isArray(stats?.unlocked_items)) return stats.unlocked_items;
    if (typeof stats?.unlocked_items !== 'string') return [];
    try {
      const parsed = JSON.parse(stats.unlocked_items);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  })();

  const displayName = stats ? `${stats.first_name} ${stats.last_name || ''}`.trim() : tgUser?.first_name || t('combatant');

  const milestoneName = (milestoneCode: string) => {
    switch (milestoneCode) {
      case 'recruit': return tr('milestone_recruit');
      case 'architect': return tr('milestone_architect');
      case 'commander': return tr('milestone_commander');
      case 'elite': return tr('milestone_elite');
      default: return tr('milestone_recruit');
    }
  };

  const tierName = (name: string) => {
    switch (name.toLowerCase()) {
      case 'pawn': return tr('tier_pawn');
      case 'knight': return tr('tier_knight');
      case 'master': return tr('tier_master');
      case 'elite': return tr('tier_elite');
      default: return tr('tier_recruit');
    }
  };

  const nextMilestone = Array.isArray(referralPreview?.milestones)
    ? referralPreview.milestones.find(item => !item.reached) ?? referralPreview.milestones[referralPreview.milestones.length - 1] ?? null
    : null;
  const activatedReferrals = referralPreview?.activated_referrals ?? 0;

  return (
    <LayoutWrapper className="w-full" hideHeaderControls>
      <main className="w-full app-page flex flex-col items-center mx-auto">
        {header}

        {/* Pinned Identity Hero Card (Avatar, Streak/Boosters, XP Progress) */}
        <Card variant="solid" className="ui-hero-card w-full p-4 space-y-4">
          <div className="flex items-center gap-4">
            {stats ? (
              <Avatar
                className={`profile-avatar ${
                  unlockedItems.includes('border_platinum')
                    ? 'profile-avatar--platinum'
                    : unlockedItems.includes('border_gold')
                    ? 'profile-avatar--gold'
                    : unlockedItems.includes('border_silver')
                    ? 'profile-avatar--silver'
                    : unlockedItems.includes('border_bronze')
                    ? 'profile-avatar--bronze'
                    : ''
                }`}
                size="xl"
                src={getFullPhotoUrl(stats.photo_url)}
                name={displayName}
              />
            ) : (
              <Skeleton variant="circular" width={64} height={64} className="shrink-0" />
            )}

            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="t-title-2 text-brand-primary break-words">{displayName}</h2>
              <div className="min-h-[26px] flex items-center">
                {!stats ? (
                  <Skeleton variant="rectangular" width={96} height={26} className="rounded-chip" />
                ) : stats.study_streak > 0 || stats.xp_multiplier > 1.0 || unlockedItems.length > 0 ? (
                  <BadgeRow>
                    {stats.study_streak > 0 && (
                      <Badge variant="amber" icon={<FaFire aria-hidden="true" />}>
                        {stats.study_streak} {t('day_streak')}
                      </Badge>
                    )}
                    {stats.xp_multiplier > 1.0 && (
                      <Badge variant="purple">{stats.xp_multiplier}x XP</Badge>
                    )}
                    {unlockedItems.length > 0 && (
                      <Badge variant="secondary">
                        {unlockedItems.length} {tc('profile_styles')}
                      </Badge>
                    )}
                  </BadgeRow>
                ) : null}
              </div>
            </div>
          </div>

          {stats ? (
            <XPProgressBar xp={stats.xp} level={stats.level} levelLabel={t('level')} />
          ) : (
            <div aria-busy="true" className="space-y-2">
              <Skeleton textRole="label" width="60%" />
              <Skeleton variant="rectangular" height={12} className="rounded-full" />
            </div>
          )}
        </Card>

        {/* Focused 3-View Switcher (Eliminates Endless Mixed-Domain Scroll) */}
        <SegmentedControl<ProfileView>
          size="sm"
          aria-label={tp('views_aria')}
          value={activeView}
          onChange={setActiveView}
          options={[
            { value: 'overview', label: tp('tab_overview') },
            { value: 'referrals', label: tp('tab_referrals') },
            {
              value: 'history',
              label: tp('tab_history'),
              badge: stats?.recent_games?.length ? stats.recent_games.length : undefined,
            },
          ]}
        />

        {activeView === 'overview' && (
          <div className="w-full space-y-4">
            {/* Chess Performance Summary */}
            <section aria-labelledby="profile-stats-heading" className="w-full space-y-2.5">
              <h2 id="profile-stats-heading" className="sr-only">{t('player_statistics')}</h2>

              <div className="w-full grid grid-cols-2 gap-2">
                {!stats ? (
                  <StatTileSkeleton metaLines={2} />
                ) : (
                  <div className="ui-stat ui-stat--accent">
                    <span className="ui-stat__label">{t('elo')}</span>
                    <span className="ui-stat__value">{Number.isFinite(stats.elo) ? stats.elo : '—'}</span>
                    <MetaLine className="ui-stat__meta">
                      <span>{tp('global_rank')} {Number.isFinite(stats.global_rank) ? `#${stats.global_rank}` : '—'}</span>
                      <span>{tp('percentile')} {Number.isFinite(stats.percentile) ? `${stats.percentile.toFixed(0)}%` : '—'}</span>
                    </MetaLine>
                  </div>
                )}

                {!stats ? (
                  <StatTileSkeleton metaLines={2} />
                ) : (
                  <div className="ui-stat">
                    <span className="ui-stat__label">{tp('games_played')}</span>
                    <span className="ui-stat__value">{stats.games_played || 0}</span>
                    <span className="ui-stat__meta">{tp('total_score')}: {stats.total_score?.toFixed(1) || '0.0'} pts</span>
                  </div>
                )}
              </div>

              {/* Unified Match Breakdown + Rating Trend Card */}
              {!stats ? (
                <div className="space-y-2.5">
                  <BreakdownSkeleton />
                  <RatingTrendSkeleton />
                </div>
              ) : (
                <div className="w-full rounded-2xl border border-brand-border bg-brand-surface p-3.5 space-y-3">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-caption font-semibold text-brand-muted">{tp('breakdown')}</span>
                      <span className="text-caption font-semibold text-brand-success">
                        {stats.win_rate?.toFixed(1) || 0}% {t('win_rate')}
                      </span>
                    </div>

                    <div className="flex h-2.5 w-full overflow-hidden rounded-full border border-brand-border-opacity-10 bg-brand-elevated">
                      {stats.games_played > 0 ? (
                        <>
                          <div className="h-full bg-brand-success" style={{ width: `${stats.win_rate}%` }} title={`${t('wins')}: ${stats.win_rate}%`} />
                          <div className="h-full bg-brand-muted" style={{ width: `${stats.draw_rate}%` }} title={`${t('draws')}: ${stats.draw_rate}%`} />
                          <div className="h-full bg-brand-danger" style={{ width: `${stats.loss_rate}%` }} title={`${t('losses')}: ${stats.loss_rate}%`} />
                        </>
                      ) : (
                        <div className="h-full w-full bg-brand-elevated" />
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-0.5 text-center">
                      <div className="flex flex-col">
                        <span className="text-caption font-semibold text-brand-success">{tp('wins')}</span>
                        <span className="mt-0.5 text-sm font-semibold tabular-nums text-brand-primary">{stats.wins || 0}</span>
                        <span className="text-caption font-bold tabular-nums text-brand-muted">({stats.win_rate?.toFixed(0) || 0}%)</span>
                      </div>
                      <div className="flex flex-col border-x border-brand-border-opacity-10">
                        <span className="text-caption font-semibold text-brand-muted">{tp('draws')}</span>
                        <span className="mt-0.5 text-sm font-semibold tabular-nums text-brand-primary">{stats.draws || 0}</span>
                        <span className="text-caption font-bold tabular-nums text-brand-muted">({stats.draw_rate?.toFixed(0) || 0}%)</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-caption font-semibold text-brand-danger">{tp('losses')}</span>
                        <span className="mt-0.5 text-sm font-semibold tabular-nums text-brand-primary">{stats.losses || 0}</span>
                        <span className="text-caption font-bold tabular-nums text-brand-muted">({stats.loss_rate?.toFixed(0) || 0}%)</span>
                      </div>
                    </div>
                  </div>

                  {Number.isFinite(stats.elo) && (
                    <div className="space-y-1 border-t border-brand-border pt-3">
                      <div className="flex items-center justify-between px-0.5">
                        <span className="t-label text-brand-primary">{t('rating_trend')}</span>
                        {(stats.recent_games?.length ?? 0) > 0 && (
                          <span className="text-caption font-medium tabular-nums text-brand-muted">
                            {t('recent_games_count', { count: Math.min(stats.recent_games!.length, 10) })}
                          </span>
                        )}
                      </div>
                      <EloHistoryChart recentGames={stats.recent_games} currentElo={Number.isFinite(stats.elo) ? stats.elo : 0} />
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* 1-Row Referral Quest Launchpad -> Opens Dedicated Referrals Tab */}
            <button
              type="button"
              onClick={() => {
                telegramHaptic('selection');
                setActiveView('referrals');
              }}
              aria-label={tr('open_referral_hub')}
              className="ui-tap-target ui-list-row ui-list-row--interactive w-full cursor-pointer text-start"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="ui-icon-tile ui-icon-tile--gold shrink-0" aria-hidden="true">
                  <FaCrown size={15} />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="t-label text-brand-primary">{tr('dashboard_title')}</span>
                    {referralPreview?.commission_tier && (
                      <Badge variant="amber">{tierName(referralPreview.commission_tier.name)}</Badge>
                    )}
                  </div>
                  {referralPreview && Number.isFinite(referralPreview.total_earnings_usdt) ? (
                    <MetaLine className="t-caption text-brand-muted">
                      <span className="font-semibold text-brand-action">
                        {tp('earned_summary', {
                          amount: formatUsd(Math.round(referralPreview.total_earnings_usdt * 100)),
                        })}
                      </span>
                      {nextMilestone && (
                        <span>
                          {tp('milestone_summary', {
                            current: Math.min(activatedReferrals, nextMilestone.target),
                            target: nextMilestone.target,
                            rank: milestoneName(nextMilestone.code),
                          })}
                        </span>
                      )}
                    </MetaLine>
                  ) : (
                    <p className="t-caption truncate text-brand-muted">{tr('hub_subtitle')}</p>
                  )}
                </div>
              </div>
              <FiChevronRight size={18} className="shrink-0 text-brand-muted rtl:rotate-180" aria-hidden="true" />
            </button>

            {/* Active Daily Missions */}
            <DailyTasks />
          </div>
        )}

        {activeView === 'referrals' && (
          <ReferralDashboard hideHeader />
        )}

        {activeView === 'history' && (
          <section aria-label={t('recent_activity')} className="w-full space-y-2">
            {!stats ? (
              <SkeletonList count={3} />
            ) : stats.recent_games && stats.recent_games.length > 0 ? (
              <GameHistoryList games={stats.recent_games} />
            ) : (
              <EmptyState
                title={t('no_games_logged')}
                description={t('initiate_combat')}
              />
            )}
          </section>
        )}
      </main>
    </LayoutWrapper>
  );
}
