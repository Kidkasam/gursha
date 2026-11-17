import React, { useState, useEffect } from 'react';
import {
  Modal,
  Button,
  TextInput,
  IconSmartphone,
  IconBuilding,
  IconZap,
  IconWallet,
  IconCheck,
  IconAlertCircle,
} from '@/shared/ui';
import { formatETB } from '@/shared/utils';
import { PayoutMethod, MIN_CASHOUT_ETB } from '../types';
import { triggerWalletRefresh } from '@/modules/ledger-wallet';

export default function CashoutModal({
  isOpen,
  onClose,
  onCashout,
  availableBalance = 0,
}) {
  const [method, setMethod] = useState(PayoutMethod.TELEBIRR);
  const [account, setAccount] = useState('');
  const [amount, setAmount] = useState(String(MIN_CASHOUT_ETB));
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      setMethod(PayoutMethod.TELEBIRR);
      setAccount('');
      setAmount(availableBalance >= MIN_CASHOUT_ETB ? String(Math.floor(availableBalance)) : String(MIN_CASHOUT_ETB));
      setErrors({});
      setLoading(false);
    }
  }, [isOpen, availableBalance]);

  const canCashout = availableBalance >= MIN_CASHOUT_ETB;

  const validate = () => {
    const errs = {};
    const numAmount = Number(amount);

    if (!numAmount || isNaN(numAmount)) {
      errs.amount = 'Please enter a valid amount.';
    } else if (numAmount < MIN_CASHOUT_ETB) {
      errs.amount = `Minimum withdrawal is ${MIN_CASHOUT_ETB} ETB.`;
    } else if (numAmount > availableBalance) {
      errs.amount = `Amount exceeds your available balance of ${formatETB(availableBalance)}.`;
    }

    const cleanAccount = account.trim().replace(/[\s-]/g, '');
    if (!cleanAccount) {
      errs.account = 'Please enter your phone or account number.';
    } else if (method === PayoutMethod.TELEBIRR || method === PayoutMethod.AIRTIME) {
      if (!/^(\+2519|09|9)\d{8}$/.test(cleanAccount)) {
        errs.account = 'Enter a valid Ethiopian phone number (e.g. 0911223344).';
      }
    } else if (method === PayoutMethod.CBE_BIRR && cleanAccount.length < 8) {
      errs.account = 'Enter a valid CBE account or phone number.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canCashout || loading) return;
    if (!validate()) return;

    setLoading(true);
    try {
      await onCashout({
        method,
        account_number: account.trim(),
        amount: Number(amount),
      });
      triggerWalletRefresh();
      onClose();
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        form: err.message || 'Withdrawal failed. Please try again.',
      }));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAmount = (val) => {
    const target = val === 'max' ? Math.floor(availableBalance) : val;
    setAmount(String(target));
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const methodOptions = [
    {
      id: PayoutMethod.TELEBIRR,
      name: 'Telebirr',
      subtitle: 'Instant mobile wallet',
      badge: 'Instant',
      icon: IconSmartphone,
      activeColor: 'border-amber-500 bg-amber-950/60 text-amber-200',
      iconColor: 'text-amber-400',
    },
    {
      id: PayoutMethod.CBE_BIRR,
      name: 'CBE Birr',
      subtitle: 'Commercial Bank of Ethiopia',
      badge: 'Reliable',
      icon: IconBuilding,
      activeColor: 'border-purple-500 bg-purple-950/60 text-purple-200',
      iconColor: 'text-purple-400',
    },
    {
      id: PayoutMethod.AIRTIME,
      name: 'Airtime',
      subtitle: 'Direct phone top-up',
      badge: 'Zero Fee',
      icon: IconZap,
      activeColor: 'border-emerald-500 bg-emerald-950/60 text-emerald-200',
      iconColor: 'text-emerald-400',
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Request Earnings Cashout">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Balance Status Banner */}
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
            canCashout
              ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
              : 'bg-amber-950/40 border-amber-800/80 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                canCashout ? 'bg-emerald-900/60 text-emerald-400 border border-emerald-700/60' : 'bg-amber-900/60 text-amber-400 border border-amber-700/60'
              }`}
            >
              <IconWallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Available Balance</p>
              <p className="text-xl font-bold font-mono tracking-tight text-white">{formatETB(availableBalance)}</p>
            </div>
          </div>
          {!canCashout ? (
            <span className="text-xs font-semibold text-amber-300 bg-amber-950/80 px-2.5 py-1 rounded-full border border-amber-800">
              Min {MIN_CASHOUT_ETB} ETB required
            </span>
          ) : (
            <span className="text-xs font-semibold text-emerald-300 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-800">
              Eligible for cashout
            </span>
          )}
        </div>

        {/* Gateway Selector Cards */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Select Disbursement Gateway
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {methodOptions.map((opt) => {
              const isSelected = method === opt.id;
              const IconComp = opt.icon;
              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => {
                    setMethod(opt.id);
                    if (errors.method) setErrors((prev) => ({ ...prev, method: undefined }));
                  }}
                  className={`p-3 rounded-xl border text-left transition-all relative ${
                    isSelected
                      ? `${opt.activeColor} ring-2 ring-emerald-500 shadow-sm font-semibold`
                      : 'border-slate-800 bg-slate-950/60 hover:bg-slate-850 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <IconComp className={`w-4 h-4 ${opt.iconColor}`} />
                      <span className="text-sm font-bold text-white">{opt.name}</span>
                    </div>
                    {isSelected ? (
                      <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                        <IconCheck className="w-2.5 h-2.5" />
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-1">{opt.subtitle}</p>
                </button>
              );
            })}
          </div>
          {errors.method && <p className="text-xs text-red-400">{errors.method}</p>}
        </div>

        {/* Account / Phone Number */}
        <div>
          <TextInput
            label={method === PayoutMethod.CBE_BIRR ? 'CBE Account Number / Phone' : 'Ethio Telecom Phone Number'}
            placeholder={method === PayoutMethod.CBE_BIRR ? '1000XXXXXXXX or 09XXXXXXXX' : '0911223344'}
            value={account}
            onChange={(e) => {
              setAccount(e.target.value);
              if (errors.account) setErrors((prev) => ({ ...prev, account: undefined }));
            }}
            error={errors.account}
            disabled={loading}
          />
          <p className="text-[11px] text-slate-500 mt-1">
            {method === PayoutMethod.TELEBIRR
              ? 'Funds will be transferred directly to your Telebirr registered phone.'
              : method === PayoutMethod.AIRTIME
              ? 'Airtime recharge will be sent immediately to this phone number.'
              : 'Direct bank transfer to your CBE account or mobile wallet.'}
          </p>
        </div>

        {/* Amount Input & Quick Buttons */}
        <div className="flex flex-col gap-2">
          <TextInput
            type="number"
            min={MIN_CASHOUT_ETB}
            step="1"
            label="Cashout Amount (ETB)"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
            }}
            error={errors.amount}
            disabled={loading || !canCashout}
          />

          {canCashout && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-slate-400">Quick amounts:</span>
              {[100, 200, 500].map((val) => (
                <button
                  type="button"
                  key={val}
                  onClick={() => handleQuickAmount(val)}
                  disabled={availableBalance < val}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-800 bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition"
                >
                  {val} ETB
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleQuickAmount('max')}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-emerald-800 bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 transition"
              >
                Max ({Math.floor(availableBalance)} ETB)
              </button>
            </div>
          )}
        </div>

        {errors.form && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-red-400 text-xs flex items-center gap-2">
            <IconAlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errors.form}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            disabled={!canCashout || loading}
          >
            Confirm & Cash Out
          </Button>
        </div>
      </form>
    </Modal>
  );
}
