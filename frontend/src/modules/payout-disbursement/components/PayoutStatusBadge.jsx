import React from 'react';
import { Badge } from '@/shared/ui';

export default function PayoutStatusBadge({ status = 'pending' }) {
  const variants = {
    pending: 'warning',
    processing: 'info',
    completed: 'success',
    rejected: 'danger',
    failed: 'danger',
  };

  const labels = {
    pending: 'Pending Approval',
    processing: 'Processing',
    completed: 'Disbursed',
    rejected: 'Rejected & Refunded',
    failed: 'Failed',
  };

  const normalized = (status || 'pending').toLowerCase();

  return (
    <Badge variant={variants[normalized] || 'default'} className="capitalize font-medium tracking-wide">
      {labels[normalized] || normalized}
    </Badge>
  );
}
