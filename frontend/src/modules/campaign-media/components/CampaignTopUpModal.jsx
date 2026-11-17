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
import { topUpCampaignApi, confirmCampaignDepositApi } from '../api/campaignApi';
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

  const [phase, setPhase] = useState('amount'); // 'amount' | 'funding' | 'success'
  const [amount, setAmount] = useState('500');
  const [customAmount, setCustomAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [activating, setActivating] = useState(false);
  const [depositData, setDepositData] = useState(null);
  const [error, setError] = useState('');

  const rewardPerView = Number(campaign?.reward_per_view ?? 2.5);
  const activeAmount = customAmount ? parseFloat(customAmount) || 0 : parseFloat(amount) || 0;
  const estimatedViews = rewardPerView > 0 ? Math.floor(activeAmount / rewardPerView) : 0;

  const resetState = () => {
    setPhase('amount');
    setAmount('500');
    setCustomAmount('');
    setLoading(false);
    setActivating(false);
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
      setError('Minimum top-up amount is 1 ETB.');
      return;
    }

    setLoading(true);
    try {
      const res = await topUpCampaignApi({
        campaign_id: campaign?.id,
        amount: activeAmount,
      });
      setDepositData(res);
      setPhase('funding');
      showToast('Top-up checkout created! Complete payment to activate.', 'info');
    } catch (err) {
      console.error('Failed to create top-up checkout:', err);
      setError(err?.response?.data?.message || 'Failed to initiate top-up.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!depositData) return;

    let ref = depositData.deposit_reference;
    if (!ref && depositData.checkout_url) {
      try {
        const urlObj = new URL(depositData.checkout_url);
        ref = urlObj.searchParams.get('reference');
      } catch {
        const match = depositData.checkout_url.match(/reference=([^&]+)/);
        if (match) ref = match[1];
      }
    }

    setActivating(true);
    try {
      await confirmCampaignDepositApi({ tx_ref: ref });
      setPhase('success');
      showToast('🎉 Escrow topped up successfully!', 'success');
      onSuccess?.();
    } catch (err) {
      console.error('Failed to confirm top up deposit:', err);
      showToast(err?.response?.data?.message || 'Payment simulation failed.', 'error');
    } finally {
      setActivating(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        phase === 'amount'
          ? 'Top Up Campaign Escrow'
          : phase === 'funding'
          ? 'Confirm Escrow Payment'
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

          <div className="bg-slate-950/80 rounded-2xl border border-slate-800 p-3.5 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Active Campaign
            </span>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white truncate max-w-[220px]">
                {campaign?.title}
              </h4>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/80">
                Reserves: {formatETB(campaign?.remaining_budget ?? 0)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              Select Top-Up Amount (ETB)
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
                    {val} ETB
                  </button>
                );
              })}
            </div>
          </div>

          <TextInput
            label="Or Enter Custom Amount (ETB)"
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
            <span className="text-slate-400 font-medium">Additional Verified Views:</span>
            <span className="font-mono font-black text-emerald-400">
              +{estimatedViews} verified views
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <Button type="button" variant="secondary" size="md" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={loading}
              disabled={loading || activeAmount < 1}
              className="font-bold shadow-xs"
            >
              Continue to Payment →
            </Button>
          </div>
        </form>
      )}

      {/* PHASE 2: ESCROW PAYMENT CONFIRMATION */}
      {phase === 'funding' && depositData && (
        <div className="space-y-4 py-1">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-amber-950/80 text-amber-400 flex items-center justify-center text-xl mx-auto border border-amber-800 shadow-xs">
              <IconWallet className="w-6 h-6 text-amber-400" />
            </div>
            <h3 className="text-base font-black text-white">
              Confirm Escrow Funding
            </h3>
            <p className="text-xs text-slate-400">
              Top up <strong className="text-white">{formatETB(activeAmount)}</strong> to extend reach by{' '}
              <strong className="text-emerald-400">~{estimatedViews} views</strong>.
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
            <span className="font-semibold text-amber-400">Telebirr</span>
            <span>&bull;</span>
            <span className="font-semibold text-purple-400">CBE Birr</span>
            <span>&bull;</span>
            <span className="text-slate-500">Chapa Engine</span>
          </div>

          <div className="space-y-2 pt-2">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleConfirmPayment}
              loading={activating}
              disabled={activating}
              className="w-full font-bold shadow-sm shadow-emerald-600/20 text-sm py-3"
            >
              {activating
                ? 'Processing Deposit...'
                : `⚡ Fund ${formatETB(activeAmount)} to Escrow Pool`}
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPhase('amount')}
              className="w-full text-xs text-slate-400 hover:text-white"
            >
              &larr; Change Amount
            </Button>
          </div>
        </div>
      )}

      {/* PHASE 3: SUCCESS CELEBRATION */}
      {phase === 'success' && (
        <div className="space-y-4 py-2 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-500/20">
            <IconCheck className="w-7 h-7 text-white stroke-[3]" />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-950/80 text-emerald-400 border border-emerald-800">
              <IconSparkles className="w-3.5 h-3.5 text-emerald-400" /> Escrow Credited
            </div>
            <h3 className="text-lg font-black text-white">
              Budget Successfully Credited!
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Your campaign escrow pool has been boosted with an additional{' '}
              <strong className="text-white">{formatETB(activeAmount)}</strong>.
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
              Return to Dashboard
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
