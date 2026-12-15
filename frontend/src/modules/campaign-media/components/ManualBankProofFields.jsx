import React from 'react';
import { TextInput } from '@/shared/ui';

export const BANK_PROVIDER_OPTIONS = [
  { value: 'cbe', key: 'advertiser.providerCbe' },
  { value: 'telebirr', key: 'advertiser.providerTelebirr' },
  { value: 'dashen', key: 'advertiser.providerDashen' },
  { value: 'awash', key: 'advertiser.providerAwash' },
  { value: 'abyssinia', key: 'advertiser.providerAbyssinia' },
  { value: 'other', key: 'advertiser.providerOther' },
];

export function ManualBankProofFields({
  t,
  bankProvider,
  setBankProvider,
  bankReference,
  setBankReference,
  proofNote,
  setProofNote,
}) {
  return (
    <div className="space-y-2.5 pt-1">
      <div>
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
          {t('advertiser.bankProviderLabel')}
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {BANK_PROVIDER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setBankProvider(opt.value)}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition text-center ${
                bankProvider === opt.value
                  ? 'border-emerald-500 bg-emerald-950/70 text-emerald-300'
                  : 'border-white/[0.08] bg-black/40 text-zinc-400 hover:text-white'
              }`}
            >
              {t(opt.key)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <TextInput
          label={t('advertiser.bankRefLabel')}
          placeholder="e.g. FT261215CBE01"
          value={bankReference}
          onChange={(e) => setBankReference(e.target.value)}
          required
        />
        <TextInput
          label={t('advertiser.proofNoteLabel')}
          placeholder={t('advertiser.proofNotePlaceholder')}
          value={proofNote}
          onChange={(e) => setProofNote(e.target.value)}
        />
      </div>
    </div>
  );
}
