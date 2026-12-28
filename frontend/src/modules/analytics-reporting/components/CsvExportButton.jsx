import React, { useState } from 'react';
import { Button } from '@/shared/ui';
import { apiClient } from '@/shared/utils';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';

export default function CsvExportButton({ campaignId, campaignTitle = 'campaign' }) {
  const [downloading, setDownloading] = useState(false);
  const { showToast } = useToast();
  const { t, lang } = useTranslation();

  const handleDownload = async () => {
    if (!campaignId) return;
    setDownloading(true);
    try {
      const response = await apiClient.get(`/analytics/campaign/${campaignId}/leads/csv`, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const sanitized = campaignTitle.toLowerCase().replace(/[^a-z0-9]/gi, '_');
      link.setAttribute('download', `gursha_leads_${sanitized}_${campaignId}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      showToast(
        lang === 'am' ? 'የተረጋገጡ መሪዎች CSV በተሳካ ሁኔታ ወርዷል።' : 'Opt-in leads CSV exported successfully.',
        'success'
      );
    } catch (err) {
      if (import.meta.env?.DEV) {
        console.error('Failed to export leads CSV:', err);
      }
      showToast(
        err?.response?.data?.message ||
          (lang === 'am' ? 'CSV መረጃውን ማውረድ አልተቻለም።' : 'Unable to export leads CSV.'),
        'error'
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleDownload}
      disabled={downloading}
      loading={downloading}
      className="font-semibold text-xs whitespace-nowrap"
    >
      {t('advertiser.exportLeadsCsv')}
    </Button>
  );
}
