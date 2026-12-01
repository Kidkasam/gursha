import React from 'react';
import { StatusPill } from '@/shared/ui';

export default function PayoutStatusBadge({ status = 'pending' }) {
  const tones = {
    pending: 'amber',
    processing: 'cyan',
    completed: 'emerald',
    rejected: 'rose',
    failed: 'rose',
  };

  const labels = {
    pending: 'Pending Approval',
    processing: 'Processing',
    completed: 'Disbursed',
    rejected: 'Rejected · Refunded',
    failed: 'Failed',
  };

  const normalized = (status || 'pending').toLowerCase();

  return (
    <StatusPill
      status={labels[normalized] || normalized}
      tone={tones[normalized] || 'neutral'}
    />
  );
}
