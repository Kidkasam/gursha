import React, { useState, useEffect } from 'react';
import {
  Modal,
  Button,
  TextInput,
  IconSmartphone,
  IconBank,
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
  initialMethod = PayoutMethod.TELEBIRR,
  onClose,
  onCashout,
  availableBalance = 0,
}) {
  const [method, setMethod] = useState(initialMethod);
  const [account, setAccount] = useState('');
  const [amount, setAmount] = useState(String(MIN_CASHOUT_ETB));
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      setMethod(initialMethod || PayoutMethod.TELEBIRR);
      setAccount('');
      setAmount(
        availableBalance >= MIN_CASHOUT_ETB
          ? String(Math.floor(availableBalance))
          : String(MIN_CASHOUT_ETB)
      );
      setErrors({});
      setLoading(false);
    }
  }, [isOpen, initialMethod, availableBalance]);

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
      if (!/^(\+2519|09|9|\+2517|07|7)\d{8}$/.test(cleanAccount)) {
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
      activeColor: 'border-amber-400/70 bg-amber-500/15 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.12)]',
      iconColor: 'text-amber-400',
    },
    {
      id: PayoutMethod.CBE_BIRR,
      name: 'CBE Birr',
      subtitle: 'Commercial Bank',
      badge: 'Verified',
      icon: IconBank,
      activeColor: 'border-purple-400/70 bg-purple-500/15 text-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.12)]',
      iconColor: 'text-purple-400',
    },
    {
      id: PayoutMethod.AIRTIME,
      name: 'Airtime',
      subtitle: 'Direct top-up',
      badge: '0% Fee',
      icon: IconZap,
      activeColor: 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.12)]',
      iconColor: 'text-emerald-400',
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Request Instant Cashout">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Revolut-style Vault Balance Summary */}
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
            canCashout
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                canCashout
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
              }`}
            >
              <IconWallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Available Balance
              </p>
              <p className="text-xl font-black font-mono tracking-tight text-white">
                {formatETB(availableBalance)}
              </p>
            </div>
          </div>
          {!canCashout ? (
            <span className="text-[11px] font-bold text-amber-300 bg-amber-500/15 px-2.5 py-1 rounded-full border border-amber-500/30">
              Min {MIN_CASHOUT_ETB} ETB
            </span>
          ) : (
            <span className="text-[11px] font-bold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-500/30">
              Eligible ✓
            </span>
          )}
        </div>

        {/* Gateway Selector Cards */}
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Disbursement Card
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
                  className={`p-3 rounded-2xl border text-left transition-all relative ${
                    isSelected
                      ? `${opt.activeColor} font-semibold`
                      : 'border-white/[0.07] bg-[#080a0f] hover:bg-[#141926] text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <IconComp className={`w-4 h-4 ${opt.iconColor}`} />
                      <span className="text-xs font-black text-white">{opt.name}</span>
                    </div>
                    {isSelected ? (
                      <span className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                        <IconCheck className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{opt.subtitle}</p>
                </button>
              );
            })}
          </div>
          {errors.method && <p className="text-xs text-red-400">{errors.method}</p>}
        </div>

        {/* Account / Phone Number */}
        <div>
          <TextInput
            label={method === PayoutMethod.CBE_BIRR ? 'CBE Account / Phone Number' : 'Ethio Telecom / Safaricom Number'}
            placeholder={method === PayoutMethod.CBE_BIRR ? '1000XXXXXXXX or 09XXXXXXXX' : '0911223344'}
            value={account}
            onChange={(e) => {
              setAccount(e.target.value);
              if (errors.account) setErrors((prev) => ({ ...prev, account: undefined }));
            }}
            error={errors.account}
            disabled={loading}
          />
          <p className="text-[11px] text-slate-400 mt-1.5">
            {method === PayoutMethod.TELEBIRR
              ? 'Transferred straight to your Telebirr registered phone.'
              : method === PayoutMethod.AIRTIME
              ? 'Airtime top-up is credited immediately to this line.'
              : 'Direct transfer to your CBE account or CBE Birr mobile wallet.'}
          </p>
        </div>

        {/* Revolut-style Tactile Amount Input & Denomination Quick-Chips */}
        <div className="flex flex-col gap-2.5">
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

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-400 font-medium">Quick chips:</span>
            {[100, 200, 500].map((val) => {
              const chipSelected = Number(amount) === val;
              return (
                <button
                  type="button"
                  key={val}
                  onClick={() => handleQuickAmount(val)}
                  disabled={!canCashout || availableBalance < val}
                  className={`px-3 py-1 text-xs font-bold rounded-full border transition ${
                    chipSelected
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/[0.08] bg-[#080a0f] hover:bg-white/[0.07] text-slate-300'
                  } disabled:opacity-35 disabled:cursor-not-allowed`}
                >
                  {val} ETB
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleQuickAmount('max')}
              disabled={!canCashout}
              className="px-3 py-1 text-xs font-black rounded-full border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 transition disabled:opacity-35 disabled:cursor-not-allowed"
            >
              Max ({Math.floor(availableBalance)} ETB)
            </button>
          </div>
        </div>

        {errors.form && (
          <div className="p-3 rounded-2xl bg-red-950/60 border border-red-500/35 text-red-300 text-xs flex items-center gap-2">
            <IconAlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errors.form}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.07]">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
            className="border-white/[0.1] bg-transparent hover:bg-white/[0.05] text-slate-300"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            disabled={!canCashout || loading}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black shadow-lg shadow-emerald-500/20"
          >
            Confirm Cashout →
          </Button>
        </div>
      </form>
    </Modal>
  );
}
