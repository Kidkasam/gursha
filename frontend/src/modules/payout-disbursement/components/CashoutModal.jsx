import React, { useState, useEffect } from 'react';
import { Modal, Button, TextInput } from '@/shared/ui';
import { formatETB } from '@/shared/utils';
import { PayoutMethod, MIN_CASHOUT_ETB } from '../types';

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
      subtitle: 'Instant mobile wallet disbursement',
      badge: 'Instant',
      color: 'border-amber-400 bg-amber-50/50',
    },
    {
      id: PayoutMethod.CBE_BIRR,
      name: 'CBE Birr',
      subtitle: 'Commercial Bank of Ethiopia',
      badge: 'Reliable',
      color: 'border-purple-400 bg-purple-50/50',
    },
    {
      id: PayoutMethod.AIRTIME,
      name: 'Ethio Telecom Airtime',
      subtitle: 'Direct mobile phone recharge',
      badge: 'Zero Fees',
      color: 'border-emerald-400 bg-emerald-50/50',
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Request Earnings Cashout">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Balance Status Banner */}
        <div className={`p-4 rounded-xl border flex items-center justify-between ${
          canCashout ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Available Balance</p>
            <p className="text-xl font-bold text-gray-900">{formatETB(availableBalance)}</p>
          </div>
          {!canCashout ? (
            <span className="text-xs font-medium text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">
              Min {MIN_CASHOUT_ETB} ETB required
            </span>
          ) : (
            <span className="text-xs font-medium text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
              Eligible for cashout
            </span>
          )}
        </div>

        {/* Gateway Selector Cards */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-gray-600">
            Select Disbursement Gateway
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {methodOptions.map((opt) => {
              const isSelected = method === opt.id;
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
                      ? `${opt.color} ring-2 ring-emerald-500 shadow-sm font-semibold`
                      : 'border-gray-200 bg-white hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-gray-900">{opt.name}</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-1">{opt.subtitle}</p>
                </button>
              );
            })}
          </div>
          {errors.method && <p className="text-xs text-red-500">{errors.method}</p>}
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
          <p className="text-[11px] text-gray-400 mt-1">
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
              <span className="text-xs text-gray-400">Quick amounts:</span>
              {[100, 200, 500].map((val) => (
                <button
                  type="button"
                  key={val}
                  onClick={() => handleQuickAmount(val)}
                  disabled={availableBalance < val}
                  className="px-2.5 py-1 text-xs rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 disabled:opacity-40 transition"
                >
                  {val} ETB
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleQuickAmount('max')}
                className="px-2.5 py-1 text-xs rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold transition"
              >
                Max ({Math.floor(availableBalance)} ETB)
              </button>
            </div>
          )}
        </div>

        {errors.form && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
            {errors.form}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t">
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
