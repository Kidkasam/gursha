import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GurshaLogo } from '@/shared/ui';
import { LanguageToggle, useTranslation } from '@/shared/i18n';

const POLICY_COPY = {
  en: {
    eyebrow: 'Governance & Compliance · Ethiopia',
    backHome: '← Back to Gursha',
    tabs: [
      { id: 'terms', path: '/terms', label: 'Terms of Service' },
      { id: 'privacy', path: '/privacy', label: 'Privacy Policy' },
      { id: 'anti-fraud', path: '/anti-fraud', label: 'Anti-Fraud & NBE Rules' },
    ],
    sections: {
      terms: {
        title: 'Terms of Service & Escrow Rules',
        updated: 'Effective December 2026',
        intro:
          'Gursha connects Ethiopian brands funding escrow ad pools with verified adult viewers (18+) who earn ETB for attentive playback and recall verification.',
        items: [
          {
            heading: '1. Account Eligibility & Phone Binding',
            body: 'Viewers must be at least 18 years old and verify an active Ethiopian mobile number via OTP or Telegram before earning or withdrawing ETB rewards.',
          },
          {
            heading: '2. Double-Entry Wallet & 100 ETB Threshold',
            body: 'All earned credits and cashout debits are recorded atomically in an immutable double-entry ledger. Viewers may withdraw cleanly with 0% platform fee once available balance reaches 100.00 ETB.',
          },
          {
            heading: '3. Advertiser Escrow Commitment',
            body: 'Campaign budgets enter active circulation only after verified gateway or clearinghouse settlement. Unused remaining escrow stays isolated per campaign.',
          },
        ],
      },
      privacy: {
        title: 'Privacy & Telemetry Notice',
        updated: 'Effective December 2026',
        intro:
          'We collect only the minimum identity, demographic, and playback verification signals needed to prevent bot farming and deliver Ethiopian city/age targeting.',
        items: [
          {
            heading: '1. Profile & Recovery Contact Data',
            body: 'Phone numbers handle OTP/Telegram verification and domestic Telebirr/CBE payouts. Optional recovery emails are used strictly for password recovery links and advertiser receipts.',
          },
          {
            heading: '2. Security & Session Telemetry',
            body: 'During active ad playback, Gursha evaluates seek counts, tab focus, and hashed hardware/device fingerprints to enforce single-session attention without selling raw device histories to third parties.',
          },
          {
            heading: '3. Opt-In Market Survey Responses',
            body: 'Campaign sponsors only receive aggregated demographic metrics or survey answers tied to campaigns you explicitly engaged with.',
          },
        ],
      },
      'anti-fraud': {
        title: 'Anti-Fraud Policy & NBE Ceilings',
        updated: 'Effective December 2026',
        intro:
          'To keep advertiser ROI authentic and align with National Bank of Ethiopia (NBE) digital wallet safeguards, automated anti-cheat rules apply across all accounts.',
        items: [
          {
            heading: '1. Daily Rewarded Cap & Duplicate-Watch Prevention',
            body: 'Viewer accounts are capped at 15 verified ads per 24 hours, locked to one concurrent playback session, and cannot earn multiple payouts from the same campaign.',
          },
          {
            heading: '2. Device & Payout Destination Limits',
            body: 'At most 2 verified accounts may operate from the same hardware fingerprint, and a single Telebirr/CBE destination cannot be shared across multiple Sybil viewer accounts.',
          },
          {
            heading: '3. NBE Withdrawal Ceilings & Audit Logging',
            body: 'Cumulative withdrawals are capped at 5,000 ETB per 24 hours and 30,000 ETB per 30 days. Fraudulent seek/tab/multi-account withdrawals may be rejected with ledger audit trails.',
          },
        ],
      },
    },
  },
  am: {
    eyebrow: 'አስተዳደር እና ህጋዊ ደንቦች · ኢትዮጵያ',
    backHome: '← ወደ ጉርሻ ተመለስ',
    tabs: [
      { id: 'terms', path: '/terms', label: 'የአጠቃቀም ደንቦች' },
      { id: 'privacy', path: '/privacy', label: 'የግላዊነት ፖሊሲ' },
      { id: 'anti-fraud', path: '/anti-fraud', label: 'ፀረ-ማጭበርበር እና NBE' },
    ],
    sections: {
      terms: {
        title: 'የአጠቃቀም ደንቦች እና የዋስትና በጀት',
        updated: 'ከታኅሣሥ 2026 ጀምሮ ተግባራዊ',
        intro:
          'ጉርሻ የኢትዮጵያ ብራንዶችን ከተረጋገጡ (18+) ተመልካቾች ጋር የሚያገናኝ የተረጋገጠ የትኩረት ሽልማት መድረክ ነው።',
        items: [
          {
            heading: '1. የተመልካች ብቁነት እና የስልክ ማረጋገጫ',
            body: 'ተመልካቾች ቢያንስ 18 ዓመት ሊሞላቸው እና ሽልማት ከማግኘታቸው በፊት የኢትዮጵያ ስልክ ቁጥራቸውን በOTP ወይም በቴሌግራም ማረጋገጥ አለባቸው።',
          },
          {
            heading: '2. ድርብ-መዝገብ እና የ100 ብር መለኪያ',
            body: 'እያንዳንዱ ሽልማት እና ወጪ በማይለወጥ ድርብ-መዝገብ ይመዘገባል። ቀሪ ሂሳብዎ 100.00 ብር ሲደርስ ያለምንም የአገልግሎት ክፍያ ማውጣት ይችላሉ።',
          },
          {
            heading: '3. የአስተዋዋቂ በጀት ጥበቃ',
            body: 'ማስታወቂያዎች ወደ ዝርዝር የሚገቡት የዋስትና ክፍያው በተረጋገጠ መንገድ ከገባ በኋላ ብቻ ነው።',
          },
        ],
      },
      privacy: {
        title: 'የግላዊነት እና የቴሌሜትሪ ፖሊሲ',
        updated: 'ከታኅሣሥ 2026 ጀምሮ ተግባራዊ',
        intro:
          'ቦቶችን ለመከላከል እና ትክክለኛ የኢትዮጵያ ከተማ/ዕድሜ ምርጫ ለማቅረብ አስፈላጊውን መረጃ ብቻ እንጠቀማለን።',
        items: [
          {
            heading: '1. የመገለጫ እና የኢሜይል መረጃ',
            body: 'ስልክ ቁጥር ለማረጋገጫ እና ለቴሌብር/ሲቢኢ ክፍያ ያገለግላል። የመልሶ ማግኛ ኢሜይል የይለፍ ቃል ለመቀየር ብቻ ይውላል።',
          },
          {
            heading: '2. የደህንነት እና የትኩረት ቴሌሜትሪ',
            body: 'ማስታወቂያ ሲታይ ቪዲዮ ማሳለፍን፣ የገጽ መቀየርን እና የመሳሪያ ኮድን ለደህንነት ብቻ እንፈትሻለን።',
          },
          {
            heading: '3. የተጠቃሚ አስተያየት',
            body: 'አስተዋዋቂዎች የሚያዩት የተጠቃለለ ስነ-ሕዝብ መረጃ እና የተመረጡ የዳሰሳ ጥያቄ ውጤቶችን ብቻ ነው።',
          },
        ],
      },
      'anti-fraud': {
        title: 'የፀረ-ማጭበርበር ፖሊሲ እና የብሔራዊ ባንክ (NBE) ገደቦች',
        updated: 'ከታኅሣሥ 2026 ጀምሮ ተግባራዊ',
        intro:
          'የማስታወቂያ ትኩረትን እውነተኛ ለማድረግ እና የብሔራዊ ባንክ የዲጂታል ክፍያ ደንቦችን ለመጠበቅ የሚከተሉት ህጎች ይተገበራሉ።',
        items: [
          {
            heading: '1. የቀን ገደብ እና ተደጋጋሚ እይታ ክልከላ',
            body: 'ተመልካቾች በ24 ሰዓት ውስጥ እስከ 15 የተረጋገጡ ማስታወቂያዎችን ብቻ ማየት ይችላሉ፤ አንድ ማስታወቂያ ከአንድ ጊዜ በላይ አይከፈልም።',
          },
          {
            heading: '2. የመሳሪያ እና የክፍያ ቁጥር ገደብ',
            body: 'በአንድ መሳሪያ እስከ 2 መለያዎች ብቻ ይፈቀዳሉ፤ አንድ የቴሌብር ወይም የሲቢኢ ቁጥር ለብዙ መለያዎች መጠቀም አይፈቀድም።',
          },
          {
            heading: '3. የNBE የገንዘብ ማውጫ ጣሪያ',
            body: 'በ24 ሰዓት እስከ 5,000 ብር እና በ30 ቀን እስከ 30,000 ብር ድረስ ብቻ ማውጣት ይፈቀዳል።',
          },
        ],
      },
    },
  },
};

export default function LegalPolicyPage({ section = 'terms' }) {
  const navigate = useNavigate();
  const { lang } = useTranslation();
  const copy = POLICY_COPY[lang === 'am' ? 'am' : 'en'];
  const active = copy.sections[section] || copy.sections.terms;

  return (
    <div className="min-h-screen bg-[#080a0f] text-slate-100 px-4 sm:px-6 lg:px-8 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <GurshaLogo size="md" showText={true} />
          </Link>

          <div className="flex items-center gap-3">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-3 py-1.5 rounded-lg bg-[#111113] border border-white/[0.08] hover:border-white/[0.18] text-xs font-semibold text-slate-200 transition"
            >
              {copy.backHome}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {copy.tabs.map((tab) => {
            const isActive = tab.id === section;
            return (
              <Link
                key={tab.id}
                to={tab.path}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition ${
                  isActive
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-[#111113] border-white/[0.08] text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <article className="rounded-2xl border border-white/[0.08] bg-[#111113] p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="space-y-2 pb-4 border-b border-white/[0.07]">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-400">
              {copy.eyebrow}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {active.title}
            </h1>
            <p className="text-xs font-mono text-slate-500">{active.updated}</p>
            <p className="text-sm text-slate-300 leading-relaxed pt-1">{active.intro}</p>
          </div>

          <div className="space-y-5">
            {active.items.map((item) => (
              <section
                key={item.heading}
                className="p-4 rounded-xl bg-[#09090b] border border-white/[0.06] space-y-1.5"
              >
                <h2 className="font-display text-sm sm:text-base font-bold text-white">
                  {item.heading}
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{item.body}</p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
