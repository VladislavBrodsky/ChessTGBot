'use client';
import { useTranslations } from 'next-intl';
import { useUser } from '@/context/UserContext';
import { useGramQuote } from '@/hooks/useGramQuote';
import { GramAmount } from '@/components/ui/GramAmount';
import { Skeleton } from '@/components/ui/Skeleton';

export function GramBalances() {
  const t = useTranslations('Gram');
  const { walletBalance, gramRewardsNano, loadingBalance, balanceError } = useUser();
  const { quote, loading } = useGramQuote();
  return (
    <div className="space-y-3 border-t border-brand-border pt-3">
      <div className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <span className="t-caption text-brand-muted">{t('equivalent')}</span>
        {loadingBalance || loading ? (
          <Skeleton textRole="caption" width="7rem" />
        ) : balanceError || !quote ? (
          <span className="min-w-28 text-end t-caption text-brand-muted">{t('rate_unavailable')}</span>
        ) : (
          <GramAmount estimate={(walletBalance / 100) * Number(quote.gram_per_usdt)} className="t-label font-semibold text-brand-primary" />
        )}
      </div>
      <div className="ui-stat ui-stat--accent p-3.5 rounded-2xl">
        <div className="flex items-center justify-between gap-3">
          <span className="t-caption font-semibold text-brand-primary">{t('earned')}</span>
          {loadingBalance ? (
            <Skeleton width={100} height={22} />
          ) : (
            <GramAmount nano={balanceError ? null : gramRewardsNano} className="t-title-3 font-bold text-brand-action" />
          )}
        </div>
      </div>
    </div>
  );
}
