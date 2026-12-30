'use client';

import useSWR from 'swr';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { FaCheckCircle, FaGraduationCap, FaPlay, FaTrophy } from 'react-icons/fa';
import { apiFetch } from '@/lib/api';
import { telegramHaptic } from '@/lib/telegram';
import { useUser } from '@/context/UserContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';

interface DailyChallengePayload {
  date: string;
  already_solved: boolean;
  id: number;
  title: string;
  stage: number;
  stage_name: string;
  theme: string;
  difficulty: number;
  description: string;
  xp_reward: number;
  move_count: number;
}

const DAILY_PATH = '/api/v1/gamification/academy/daily';

async function readDailyChallenge(): Promise<DailyChallengePayload | null> {
  const res = await apiFetch(DAILY_PATH, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Daily challenge unavailable');
  const data = await res.json();
  if (!data || typeof data.id !== 'number' || typeof data.title !== 'string') {
    throw new Error('Invalid daily challenge payload');
  }
  return data;
}

export default function DailyChallengeHomeCard() {
  const t = useTranslations('Academy');
  const locale = useLocale();
  const router = useRouter();
  const { stats, loadingStats } = useUser();
  const { data, error } = useSWR(stats ? DAILY_PATH : null, readDailyChallenge, {
    revalidateOnFocus: false,
    errorRetryCount: 1,
  });

  if ((!stats && !loadingStats) || error || data === null) return null;

  if (!stats || !data) {
    return (
      <Card variant="solid" className="p-4 space-y-3" aria-busy="true" aria-label={t('daily_challenge')}>
        <div className="flex items-start gap-3">
          <span className="ui-icon-tile ui-icon-tile--info shrink-0">
            <FaGraduationCap size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Skeleton textRole="eyebrow" width="12ch" />
              <Skeleton variant="rectangular" width={72} height={26} className="rounded-chip" />
            </div>
            <Skeleton textRole="title-3" width="80%" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Skeleton textRole="body" width="90%" />
          <Skeleton textRole="caption" width="52%" />
        </div>
        <Button variant="secondary" size="md" className="w-full" disabled>
          {t('start_puzzle')}
        </Button>
      </Card>
    );
  }

  return (
    <Card variant="solid" className="p-4 space-y-3" aria-labelledby="home-daily-challenge-title">
      <div className="flex items-start gap-3">
        <span className="ui-icon-tile ui-icon-tile--info shrink-0">
          <FaGraduationCap size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="ui-eyebrow">{t('daily_challenge')}</p>
            {data.already_solved ? (
              <Badge variant="emerald" icon={<FaCheckCircle aria-hidden="true" />}>
                {t('completed')}
              </Badge>
            ) : (
              <Badge variant="emerald" icon={<FaTrophy aria-hidden="true" />}>
                <bdi dir="ltr">+{data.xp_reward} XP</bdi>
              </Badge>
            )}
          </div>
          <h2 id="home-daily-challenge-title" className="t-title-3 text-brand-primary leading-snug break-words">
            {data.title}
          </h2>
        </div>
      </div>

      <div className="space-y-1">
        <p className="t-body text-brand-muted leading-snug">{data.description}</p>
        <p className="t-caption text-brand-muted">{t('daily_challenge_free')}</p>
      </div>

      <Button
        variant="secondary"
        size="md"
        className="w-full"
        leftIcon={<FaPlay size={14} aria-hidden="true" />}
        onClick={() => {
          telegramHaptic('selection');
          router.push(`/${locale}/academy/puzzle?mode=daily`);
        }}
      >
        {t('start_puzzle')}
      </Button>
    </Card>
  );
}
