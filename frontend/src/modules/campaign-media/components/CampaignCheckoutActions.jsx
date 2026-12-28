import React, { useState } from 'react';
import { Button } from '@/shared/ui';
import { verifyCampaignDepositApi } from '../api/campaignApi';
import { useTranslation } from '@/shared/i18n';
import { useToast } from '@/shared/hooks';
import { openSafeExternalUrl } from '@/shared/utils';

function extractDepositReference(depositData) {
  if (depositData?.deposit_reference) {
    return depositData.deposit_reference;
  }

  const checkoutUrl = String(depositData?.checkout_url || '');
  if (!checkoutUrl) return '';

  try {
    return new URL(checkoutUrl).searchParams.get('reference') || '';
  } catch {
    const match = checkoutUrl.match(/reference=([^&]+)/);
    return match ? match[1] : '';
  }
}

/**
 * Shared checkout step footer for both CampaignCreateModal and CampaignTopUpModal.
 * Opens Chapa's hosted checkout and verifies server-side when CHAPA_SECRET_KEY is live,
 * or keeps the 1-click simulation fallback when running without gateway credentials.
 */
export default function CampaignCheckoutActions({
  depositData,
  mockLabel,
  onActivated,
  secondaryButton = null,
}) {
  const { showToast } = useToast();
  const { t, lang } = useTranslation();
  const [busy, setBusy] = useState(false);

  if (!depositData) return null;

  const reference = extractDepositReference(depositData);
  const checkoutUrl = String(depositData.checkout_url || '');
  const isManualBank =
    Boolean(depositData.requires_manual_approval) || depositData.payment_method === 'manual_bank';
  const isMock = !isManualBank && (Boolean(depositData.is_mock) || checkoutUrl.includes('mock_checkout=1'));

  if (isManualBank) {
    return (
      <div className="space-y-3 pt-2">
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
          <p className="font-bold text-amber-300">
            {lang === 'am' ? 'የባንክ ማስረጃ በማረጋገጥ ላይ ነው' : 'Transfer Proof Queued for Verification'}
          </p>
          <p className="text-[11px] text-zinc-300 leading-relaxed">
            {lang === 'am'
              ? `ማጣቀሻ ${reference || ''} ተመዝግቧል። አስተዳዳሪው የባንክ ደረሰኙን ሲያረጋግጥ ማስታወቂያው በራሱ ይነቃል።`
              : `Reference ${reference || ''} has been logged. An admin will verify your transfer receipt shortly and activate this escrow pool.`}
          </p>
        </div>

        {secondaryButton}
      </div>
    );
  }

  const handleOpenCheckout = () => {
    if (checkoutUrl && !openSafeExternalUrl(checkoutUrl)) {
      showToast(
        lang === 'am'
          ? 'ያልተፈቀደ ወይም ደህንነቱ ያልተጠበቀ የክፍያ አድራሻ ነው።'
          : 'Invalid or unsafe checkout URL blocked.',
        'error'
      );
    }
  };

  const handleConfirmOrVerify = async () => {
    if (!reference) return;

    setBusy(true);
    try {
      const res = await verifyCampaignDepositApi(reference);

      onActivated?.(res);
    } catch (err) {
      const fallbackErr = isMock
        ? lang === 'am'
          ? 'ክፍያ ማረጋገጥ አልተቻለም።'
          : 'Payment simulation failed.'
        : lang === 'am'
        ? 'ክፍያው በቻፓ ላይ ገና አልተጠናቀቀም።'
        : 'Payment not completed on Chapa yet.';

      showToast(err?.response?.data?.message || fallbackErr, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2 pt-2">
      {!isMock && checkoutUrl && (
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleOpenCheckout}
          className="w-full font-bold shadow-sm shadow-emerald-600/20 text-sm py-3"
        >
          {lang === 'am' ? 'በቻፓ የክፍያ ገጽ ይክፈሉ ↗' : 'Pay on Chapa Checkout ↗'}
        </Button>
      )}

      <Button
        type="button"
        variant={isMock ? 'primary' : 'secondary'}
        size={isMock ? 'lg' : 'md'}
        onClick={handleConfirmOrVerify}
        loading={busy}
        disabled={busy || !reference}
        className={`w-full font-bold ${isMock ? 'shadow-sm shadow-emerald-600/20 text-sm py-3' : 'text-xs'}`}
      >
        {busy
          ? t('common.saving')
          : isMock
          ? mockLabel
          : lang === 'am'
          ? 'ከፍዬ ጨርሻለሁ — አረጋግጥ እና አንቃ'
          : 'I Paid on Chapa — Verify & Activate'}
      </Button>

      {isMock && checkoutUrl && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleOpenCheckout}
          className="w-full text-xs text-slate-400 hover:text-white"
        >
          {lang === 'am' ? 'የሙከራ ክፍያ ገጽ ክፈት ↗' : 'Open External Gateway Checkout ↗'}
        </Button>
      )}

      {secondaryButton}
    </div>
  );
}
