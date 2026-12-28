import React, { useState } from 'react';
import {
  Modal,
  Button,
  TextInput,
  IconWallet,
  IconCheck,
  IconAlertCircle,
  IconSparkles,
} from '@/shared/ui';
import { topUpCampaignApi } from '../api/campaignApi';
import CampaignCheckoutActions from './CampaignCheckoutActions';
import { ManualBankProofFields } from './ManualBankProofFields';
import { useTranslation } from '@/shared/i18n';
import { formatETB } from '@/shared/utils';
import { useToast } from '@/shared/hooks';

const PRESET_AMOUNTS = [250, 500, 1000, 2500, 5000];

export default function CampaignTopUpModal({
  isOpen,
  onClose,
  campaign,
  onSuccess,
}) {
  const { showToast } = useToast();
  const { t, lang } = useTranslation();

  const [phase, setPhase] = useState('amount'); // 'amount' | 'funding' | 'success'
  const [amount, setAmount] = useState('500');
  const [customAmount, setCustomAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('chapa');
  const [bankProvider, setBankProvider] = useState('cbe');
  const [bankReference, setBankReference] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [depositData, setDepositData] = useState(null);
  const [error, setError] = useState('');

  const rewardPerView = Number(campaign?.reward_per_view ?? 2.5);
  const activeAmount = customAmount ? parseFloat(customAmount) || 0 : parseFloat(amount) || 0;
  const estimatedViews = rewardPerView > 0 ? Math.floor(activeAmount / rewardPerView) : 0;

  const resetState = () => {
    setPhase('amount');
    setAmount('500');
    setCustomAmount('');
    setPaymentMethod('chapa');
    setBankProvider('cbe');
    setBankReference('');
    setProofNote('');
    setLoading(false);
    setDepositData(null);
    setError('');
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handlePresetClick = (val) => {
    setAmount(String(val));
    setCustomAmount('');
  };

  const handleProceedToFund = async (e) => {
    e.preventDefault();
    setError('');

    if (activeAmount < 1) {
      setError(lang === 'am' ? 'ዝቅተኛው መጠን 1 ብር ነው።' : 'Minimum top-up amount is 1 ETB.');
      return;
    }

    if (paymentMethod === 'manual_bank' && bankReference.trim().length < 6) {
      setError(
        lang === 'am'
          ? 'ቢያንስ 6 ፊደላት/ቁጥሮች ያለው የባንክ ወይም የቴሌብር ማጣቀሻ ያስገቡ።'
          : 'Please enter a valid 6+ character bank or Telebirr transaction reference.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await topUpCampaignApi({
        campaign_id: campaign?.id,
        amount: activeAmount,
        payment_method: paymentMethod,
        ...(paymentMethod === 'manual_bank'
          ? {
              bank_provider: bankProvider,
              bank_reference: bankReference.trim(),
              proof_note: proofNote.trim() || undefined,
            }
          : {}),
      });
      setDepositData(res);
      if (res?.verified_via_api) {
        setPhase('success');
        onSuccess?.();
        showToast(t('advertiser.bankAutoVerifiedToast'), 'success');
      } else {
        setPhase('funding');
        if (res?.requires_manual_approval) {
          onSuccess?.();
        }
        showToast(
          res?.requires_manual_approval
            ? lang === 'am'
              ? 'የባንክ ደረሰኝ ማረጋገጫ ተልኳል!'
              : 'Bank transfer proof recorded for admin approval!'
            : lang === 'am'
            ? 'የበጀት መጨመሪያ ትዕዛዝ ተፈጥሯል! ክፍያውን ያረጋግጡ።'
            : 'Top-up checkout created! Complete payment to activate.',
          'info'
        );
      }
    } catch (err) {
      if (import.meta.env?.DEV) {
        console.error('Failed to create top-up checkout:', err);
      }
      setError(err?.response?.data?.message || (lang === 'am' ? 'በጀት መጨመር አልተቻለም።' : 'Failed to initiate top-up.'));
    } finally {
      setLoading(false);
    }
  };

  const handleTopUpActivated = () => {
    setPhase('success');
    showToast(
      lang === 'am' ? 'የማስታወቂያው በጀት በተሳካ ሁኔታ ተጨምሯል!' : 'Escrow topped up successfully!',
      'success'
    );
    onSuccess?.();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        phase === 'amount'
          ? t('advertiser.topUpModal')
          : phase === 'funding'
          ? lang === 'am'
            ? 'የዋስትና ክፍያ ያረጋግጡ'
            : 'Confirm Escrow Payment'
          : lang === 'am'
          ? 'በጀቱ በተሳካ ሁኔታ ተጨምሯል'
          : 'Top-Up Completed'
      }
    >
      {/* PHASE 1: SELECT TOP-UP AMOUNT */}
      {phase === 'amount' && (
        <form onSubmit={handleProceedToFund} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-950/60 text-red-400 rounded-xl text-xs font-semibold border border-red-800 flex items-center gap-2">
              <IconAlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-[#09090b] rounded-lg border border-white/[0.08] p-3.5 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {lang === 'am' ? 'ንቁ ማስታወቂያ' : 'Active Campaign'}
            </span>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white truncate max-w-[220px]">
                {campaign?.title}
              </h4>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/80">
                {lang === 'am' ? 'ቀሪ፡ ' : 'Reserves: '}
                {formatETB(campaign?.remaining_budget ?? 0)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              {lang === 'am' ? `የሚጨመር መጠን (${t('common.etb')})` : 'Select Top-Up Amount (ETB)'}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_AMOUNTS.map((val) => {
                const isSelected = !customAmount && amount === String(val);
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handlePresetClick(val)}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border transition text-center ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-950/80 text-emerald-300 shadow-xs'
                        : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {val} {t('common.etb')}
                  </button>
                );
              })}
            </div>
          </div>

          <TextInput
            label={lang === 'am' ? `ወይም ሌላ መጠን ያስገቡ (${t('common.etb')})` : 'Or Enter Custom Amount (ETB)'}
            placeholder="e.g. 1500"
            type="number"
            min="1"
            step="1"
            value={customAmount}
            onChange={(e) => {
              setCustomAmount(e.target.value);
              setAmount('');
            }}
          />

          {/* Reach Projection */}
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">
              {lang === 'am' ? 'ተጨማሪ የተረጋገጡ እይታዎች፡' : 'Additional Verified Views:'}
            </span>
            <span className="font-mono font-black text-emerald-400">
              {lang === 'am' ? `+${estimatedViews} እይታዎች` : `+${estimatedViews} verified views`}
            </span>
          </div>

          {/* Funding Method Selector */}
          <div className="space-y-2.5 p-3 rounded-xl bg-[#09090b] border border-white/[0.08]">
            <label className="block text-[11px] font-bold text-zinc-300 uppercase tracking-wider">
              {t('advertiser.paymentMethodLabel')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('chapa')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition ${
                  paymentMethod === 'chapa'
                    ? 'border-emerald-500 bg-emerald-950/70 text-emerald-300'
                    : 'border-white/[0.08] bg-black/40 text-zinc-400 hover:text-white'
                }`}
              >
                {t('advertiser.paymentMethodChapa')}
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('manual_bank')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition ${
                  paymentMethod === 'manual_bank'
                    ? 'border-emerald-500 bg-emerald-950/70 text-emerald-300'
                    : 'border-white/[0.08] bg-black/40 text-zinc-400 hover:text-white'
                }`}
              >
                {t('advertiser.paymentMethodManualBank')}
              </button>
            </div>

            {paymentMethod === 'manual_bank' && (
              <ManualBankProofFields
                t={t}
                bankProvider={bankProvider}
                setBankProvider={setBankProvider}
                bankReference={bankReference}
                setBankReference={setBankReference}
                proofNote={proofNote}
                setProofNote={setProofNote}
              />
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <Button type="button" variant="secondary" size="md" onClick={handleClose}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={loading}
              disabled={loading || activeAmount < 1}
              className="font-bold shadow-xs"
            >
              {lang === 'am' ? 'ወደ ክፍያ ቀጥል →' : 'Continue to Payment →'}
            </Button>
          </div>
        </form>
      )}

      {/* PHASE 2: ESCROW PAYMENT CONFIRMATION */}
      {phase === 'funding' && depositData && (
        <div className="space-y-4 py-1">
          <div className="text-center space-y-1">
            <div className="w-11 h-11 rounded-lg bg-[#09090b] text-emerald-400 flex items-center justify-center text-xl mx-auto border border-emerald-500/35">
              <IconWallet className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="text-base font-black text-white">
              {lang === 'am' ? 'የዋስትና ክፍያ ያረጋግጡ' : 'Confirm Escrow Funding'}
            </h3>
            <p className="text-xs text-slate-400">
              {lang === 'am'
                ? `${formatETB(activeAmount)} ለ ~${estimatedViews} ተጨማሪ እይታዎች`
                : `Top up ${formatETB(activeAmount)} to extend reach by ~${estimatedViews} views.`}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 text-[11px] font-mono text-zinc-400">
            <span className="text-zinc-200">{lang === 'am' ? 'ቴሌብር' : 'Telebirr'}</span>
            <span>·</span>
            <span className="text-zinc-200">{lang === 'am' ? 'ሲቢኢ ብር' : 'CBE Birr'}</span>
            <span>·</span>
            <span className="text-zinc-500">{lang === 'am' ? 'ቻፓ' : 'Chapa Engine'}</span>
          </div>

          <CampaignCheckoutActions
            depositData={depositData}
            mockLabel={
              lang === 'am'
                ? `${formatETB(activeAmount)} ወደ በጀት አስገባ`
                : `Fund ${formatETB(activeAmount)} to Escrow Pool`
            }
            onActivated={handleTopUpActivated}
            secondaryButton={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setPhase('amount')}
                className="w-full text-xs text-slate-400 hover:text-white"
              >
                {lang === 'am' ? '← መጠኑን ቀይር' : '← Change Amount'}
              </Button>
            }
          />
        </div>
      )}

      {/* PHASE 3: SUCCESS CELEBRATION */}
      {phase === 'success' && (
        <div className="space-y-4 py-2 text-center">
          <div className="w-12 h-12 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center mx-auto">
            <IconCheck className="w-6 h-6 stroke-[3]" />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] text-emerald-400">
              <IconSparkles className="w-3.5 h-3.5 text-emerald-400" />{' '}
              {lang === 'am' ? 'ዋስትና ተሞልቷል' : 'Escrow Credited'}
            </div>
            <h3 className="text-lg font-black text-white">
              {lang === 'am' ? 'በጀቱ በተሳካ ሁኔታ ተጨምሯል!' : 'Budget Successfully Credited!'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {lang === 'am'
                ? `የማስታወቂያው የዋስትና በጀት በ ${formatETB(activeAmount)} ተጨምሯል።`
                : `Your campaign escrow pool has been boosted with an additional ${formatETB(activeAmount)}.`}
            </p>
          </div>

          <div className="pt-2">
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleClose}
              className="w-full font-bold text-xs"
            >
              {lang === 'am' ? 'ወደ ዳሽቦርድ ተመለስ' : 'Return to Dashboard'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
