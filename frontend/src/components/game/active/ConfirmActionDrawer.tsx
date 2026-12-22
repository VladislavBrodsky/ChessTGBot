'use client';

import React from 'react';
import { Drawer } from '@/components/ui/Drawer';
import { Button } from '@/components/ui/Button';

export interface ConfirmConfig {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  onConfirm: () => void;
}

export interface ConfirmActionDrawerProps {
  confirmConfig: ConfirmConfig | null;
  onClose: () => void;
}

export function ConfirmActionDrawer({
  confirmConfig,
  onClose,
}: ConfirmActionDrawerProps) {
  return (
    <Drawer
      isOpen={Boolean(confirmConfig)}
      onClose={onClose}
      title={confirmConfig?.title ?? ''}
      description={confirmConfig?.message}
      layer={110}
      footer={
        confirmConfig ? (
          <div className="flex w-full flex-col gap-2.5">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => {
                confirmConfig.onConfirm();
                onClose();
              }}
            >
              {confirmConfig.confirmText}
            </Button>
            <Button
              variant="secondary"
              size="md"
              className="w-full"
              onClick={onClose}
            >
              {confirmConfig.cancelText}
            </Button>
          </div>
        ) : null
      }
    >
      {null}
    </Drawer>
  );
}
