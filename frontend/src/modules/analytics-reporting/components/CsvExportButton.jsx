import React from 'react';
import { Button } from '@/shared/ui';

export default function CsvExportButton({ campaignId }) {
  const handleDownload = () => {
    window.location.href = `/api/analytics/campaign/${campaignId}/leads/csv`;
  };

  return (
    <Button variant="secondary" onClick={handleDownload}>
      Export Opt-In Leads (.CSV)
    </Button>
  );
}
