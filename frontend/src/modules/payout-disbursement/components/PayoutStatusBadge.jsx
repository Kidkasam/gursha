import React from 'react';
import { Badge } from '@/shared/ui';

export default function PayoutStatusBadge({ status = 'pending' }) {
  const variants = {
    pending: 'warning',
    processing: 'info',
    completed: 'success',
    rejected: 'danger',
  };

  return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
}
