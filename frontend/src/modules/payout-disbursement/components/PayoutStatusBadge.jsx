import React from 'react';
import { StatusPill } from '@/shared/ui';
import { useTranslation } from '@/shared/i18n';

export default function PayoutStatusBadge({ status = 'pending' }) {
  const { t } = useTranslation();
  const tones = {
    pending: 'amber',
    processing: 'cyan',
    completed: 'emerald',
    rejected: 'rose',
    failed: 'rose',
  };

  const normalized = (status || 'pending').toLowerCase();
  const label = t(`admin.statusLabels.${normalized}`, normalized);

  return (
    <StatusPill
      status={label}
      tone={tones[normalized] || 'neutral'}
    />
  );
}
