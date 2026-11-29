'use client';

import { useTranslations } from 'next-intl';
import { lazy, Suspense } from 'react';
import { Drawer } from '@/components/ui/Drawer';
import { Skeleton } from '@/components/ui/Skeleton';
import type { DepositModalProps } from './DepositModal';
import type { WalletSelectorModalProps } from './WalletSelectorModal';

const Deposit = lazy(() => import('./DepositModal'));
const WalletSelector = lazy(() => import('./WalletSelectorModal'));

function WalletDialogSkeleton({ title, onClose }: { title: string; onClose: () => void }) {
  return <Drawer isOpen onClose={onClose} title={title} maxHeight="90dvh">
    <div aria-busy="true" className="space-y-4">
      <Skeleton variant="rectangular" height={188} className="rounded-2xl" />
      <Skeleton variant="rectangular" height={44} className="rounded-xl" />
      <Skeleton variant="rectangular" height={132} className="rounded-2xl" />
      <Skeleton variant="rectangular" height={48} className="rounded-2xl" />
    </div>
  </Drawer>;
}

export function DepositDialog(props: DepositModalProps) {
  const tw = useTranslations('Wallet');
  return <Suspense fallback={<WalletDialogSkeleton title={tw('deposit_invoice')} onClose={props.onClose} />}><Deposit {...props} /></Suspense>;
}

export function WalletSelectorDialog(props: WalletSelectorModalProps) {
  return <Suspense fallback={<WalletDialogSkeleton title={props.tw('link_ton')} onClose={props.onClose} />}><WalletSelector {...props} /></Suspense>;
}
