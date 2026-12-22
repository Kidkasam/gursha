import React from 'react';
import { motion } from 'framer-motion';
import GurshaLogo from './GurshaLogo';
import { useTranslation } from '@/shared/i18n/LanguageContext';
import { IconCheck, IconClock, IconShieldCheck, IconTarget, IconEmvChip } from './icons';

/**
 * Official Ethiopian bank, wallet, and brand logos sourced cleanly from
 * local verified SVG/PNG brand assets under /images/brands/.
 */

function BrandLogoMedallion({
  src,
  alt,
  bgClass = 'bg-white',
  paddingClass = 'p-1.5',
  sizeClass = 'w-11 h-11',
  imgClass = 'w-full h-full object-contain',
}) {
  return (
    <div
      className={`${sizeClass} rounded-xl ${bgClass} ${paddingClass} flex items-center justify-center shadow-md shrink-0 overflow-hidden`}
    >
      <img src={src} alt={alt} loading="lazy" decoding="async" className={imgClass} />
    </div>
  );
}

export const ETHIOPIAN_RAILS = [
  {
    id: 'telebirr',
    name: 'Telebirr',
    amharic: 'ቴሌብር',
    settlement: '< 60s Instant Mobile Wallet',
    bg: 'from-[#005A9C] to-[#0072BC]',
    border: 'border-[#8CC63F]/50',
    badgeText: 'text-[#B8EA6C]',
    logoSrc: '/images/brands/telebirr.svg',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/telebirr.svg"
        alt="Telebirr official logo"
        bgClass="bg-white"
        paddingClass="p-1.5"
      />
    ),
  },
  {
    id: 'cbe-birr',
    name: 'CBE Birr',
    amharic: 'ንግድ ባንክ',
    settlement: 'Direct Commercial Bank Deposit',
    bg: 'from-[#4A1259] to-[#6D1B7B]',
    border: 'border-[#D4AF37]/50',
    badgeText: 'text-[#F3D878]',
    logoSrc: '/images/brands/cbe-birr.svg',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/cbe-birr.svg"
        alt="CBE Birr official logo"
        bgClass="bg-white"
        paddingClass="p-1.5"
      />
    ),
  },
  {
    id: 'ethio-telecom',
    name: 'Ethio Airtime',
    amharic: 'ኢትዮ ቴሌኮም',
    settlement: 'Zero-Fee Balance Top-Up',
    bg: 'from-[#14532D] to-[#16A34A]',
    border: 'border-[#8CC63F]/50',
    badgeText: 'text-emerald-100',
    logoSrc: '/images/brands/ethio-telecom.png',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/ethio-telecom.png"
        alt="Ethio Telecom official logo"
        bgClass="bg-white"
        sizeClass="w-16 h-10"
        paddingClass="px-2 py-1"
      />
    ),
  },
  {
    id: 'chapa',
    name: 'Chapa Pay',
    amharic: 'ቻፓ',
    settlement: 'Escrow & Merchant Gateway',
    bg: 'from-[#0D1B2A] to-[#1B3147]',
    border: 'border-[#7ED321]/45',
    badgeText: 'text-[#A7E95B]',
    logoSrc: '/images/brands/chapa.svg',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/chapa.svg"
        alt="Chapa official logo"
        bgClass="bg-white"
        paddingClass="p-1.5"
      />
    ),
  },
  {
    id: 'awash',
    name: 'Awash Bank',
    amharic: 'አዋሽ ባንክ',
    settlement: 'AwashBirr Pro Rail',
    bg: 'from-[#172554] to-[#1E40AF]',
    border: 'border-[#F59E0B]/45',
    badgeText: 'text-amber-300',
    logoSrc: '/images/brands/awash.svg',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/awash.svg"
        alt="Awash International Bank official logo"
        bgClass="bg-white"
        paddingClass="p-1.5"
      />
    ),
  },
  {
    id: 'dashen',
    name: 'Dashen Bank',
    amharic: 'ዳሽን ባንክ',
    settlement: 'Dashen Amole Digital Rail',
    bg: 'from-[#0C2D48] to-[#0F4C81]',
    border: 'border-sky-300/35',
    badgeText: 'text-sky-200',
    logoSrc: '/images/brands/dashen.svg',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/dashen.svg"
        alt="Dashen Bank official logo"
        bgClass="bg-white"
        paddingClass="p-1"
      />
    ),
  },
  {
    id: 'boa',
    name: 'Bank of Abyssinia',
    amharic: 'አቢሲኒያ ባንክ',
    settlement: 'BOA Apollo Digital Transfer',
    bg: 'from-[#451A03] to-[#78350F]',
    border: 'border-[#FBBF24]/50',
    badgeText: 'text-amber-200',
    logoSrc: '/images/brands/boa.png',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/boa.png"
        alt="Bank of Abyssinia official logo"
        bgClass="bg-white"
        sizeClass="w-16 h-10"
        paddingClass="px-2 py-1"
      />
    ),
  },
  {
    id: 'hibret',
    name: 'Hibret Bank',
    amharic: 'ሕብረት ባንክ',
    settlement: 'Hibret Instant Bank Rail',
    bg: 'from-[#134E4A] to-[#3B0764]',
    border: 'border-teal-300/40',
    badgeText: 'text-teal-200',
    logoSrc: '/images/brands/hibret.svg',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/hibret.svg"
        alt="Hibret Bank official logo"
        bgClass="bg-white"
        paddingClass="p-1.5"
      />
    ),
  },
  {
    id: 'zemen',
    name: 'Zemen Bank',
    amharic: 'ዘመን ባንክ',
    settlement: 'Zemen Direct Bank Account',
    bg: 'from-[#7F1D1D] to-[#9F1239]',
    border: 'border-rose-300/40',
    badgeText: 'text-rose-200',
    logoSrc: '/images/brands/zemen.svg',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/zemen.svg"
        alt="Zemen Bank official logo"
        bgClass="bg-white"
        sizeClass="w-16 h-10"
        paddingClass="px-2 py-1"
      />
    ),
  },
  {
    id: 'kacha',
    name: 'Kacha Mobile',
    amharic: 'ካቻ',
    settlement: 'Licensed Ethiopian DFS Wallet',
    bg: 'from-[#7C2D12] to-[#B45309]',
    border: 'border-amber-300/45',
    badgeText: 'text-amber-100',
    logoSrc: '/images/brands/kacha.svg',
    mark: (
      <BrandLogoMedallion
        src="/images/brands/kacha.svg"
        alt="Kacha official logo"
        bgClass="bg-white"
        paddingClass="p-1.5"
      />
    ),
  },
];

/**
 * Step 01 Story Visual: Standard aligned 2x2 grid of Ethiopian Brand Ad Quests.
 */
export function QuestBrandDeck() {
  const { t, lang } = useTranslation();
  const unit = t('common.etb');

  const quests = [
    {
      brand: 'Ethio Telecom',
      tag: lang === 'am' ? '5G አገልግሎት' : '5G Ultra',
      reward: `+2.50 ${unit}`,
      logo: '/images/brands/ethio-telecom.png',
      progress: 'w-4/5',
    },
    {
      brand: 'Ethiopian Airlines',
      tag: lang === 'am' ? 'አፍሪካ ኮኔክት' : 'Africa Connect',
      reward: `+10.00 ${unit}`,
      logo: '/images/brands/ethiopian-airlines.png',
      progress: 'w-11/12',
    },
    {
      brand: 'Tomoca Coffee',
      tag: lang === 'am' ? 'የቡና ታሪክ' : 'Roast Story',
      reward: `+3.00 ${unit}`,
      logo: '/images/brands/tomoca.png',
      progress: 'w-2/3',
    },
    {
      brand: 'RIDE Addis',
      tag: lang === 'am' ? 'የትራንስፖርት ማስታወቂያ' : 'Transport Promo',
      reward: `+5.00 ${unit}`,
      logo: '/images/brands/ride.png',
      progress: 'w-3/4',
    },
  ];

  return (
    <div className="py-2 flex items-center justify-center">
      <div className="grid grid-cols-2 gap-3 max-w-md w-full">
        {quests.map((q, idx) => (
          <motion.div
            key={q.brand}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: idx * 0.045, ease: [0.22, 1, 0.36, 1] }}
            className="group rounded-xl bg-[#111113] border border-white/[0.08] hover:border-emerald-500/40 hover:-translate-y-0.5 p-4 shadow-xl transition-[border-color,transform] duration-200"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="h-8 w-12 rounded-lg bg-white px-1.5 py-1 flex items-center justify-center shadow-sm shrink-0">
                <img src={q.logo} alt={q.brand} loading="lazy" decoding="async" className="w-full h-full object-contain" />
              </div>
              <span className="whitespace-nowrap shrink-0 font-mono text-xs font-bold text-emerald-400 tabular-nums">
                {q.reward}
              </span>
            </div>
            <span className="whitespace-nowrap inline-block text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              {q.tag}
            </span>
            <p className="text-sm font-bold text-white leading-snug mt-0.5 truncate">{q.brand}</p>
            <div className="mt-3 h-1 w-full rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className={`h-full ${q.progress} rounded-full bg-emerald-500 group-hover:w-full transition-all duration-300`}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/**
 * Step 02 Story Visual: Standard structured Proof-of-Attention verification grid card.
 */
export function AttentionOrbitDiagram() {
  const { lang } = useTranslation();

  const checks = [
    {
      label: lang === 'am' ? 'አዲስ አበባ · ከተማ' : 'Addis · City Match',
      detail: lang === 'am' ? 'በከተማ የተመረጠ' : 'Geo Matched',
      Icon: IconTarget,
    },
    {
      label: lang === 'am' ? 'የ15 ሰከንድ ጥያቄ' : '15s Recall Quiz',
      detail: lang === 'am' ? 'ሰዓት-ቆጣሪ ንቁ' : 'Timed Check',
      Icon: IconClock,
    },
    {
      label: lang === 'am' ? 'ገጽ መቀየር አይቻልም' : 'Tab Focus Lock',
      detail: lang === 'am' ? 'ማሳለፍ አይቻልም' : 'Anti-Scrub',
      Icon: IconShieldCheck,
    },
    {
      label: lang === 'am' ? 'እውነተኛ ተመልካች' : 'Human Verified',
      detail: lang === 'am' ? '1 ስልክ 1 ሰው' : 'Device Guard',
      Icon: IconCheck,
    },
  ];

  return (
    <div className="w-full max-w-md mx-auto rounded-xl bg-[#111113] border border-white/[0.08] p-5 shadow-xl space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#09090b] border border-white/[0.1] flex items-center justify-center shrink-0">
            <GurshaLogo size="sm" showWordmark={false} />
          </div>
          <div>
            <p className="text-xs font-bold text-white leading-tight">
              {lang === 'am' ? 'ትክክለኛ እይታ መቆጣጠሪያ' : 'Attention Integrity Engine'}
            </p>
            <p className="text-[10px] font-mono text-zinc-400">
              {lang === 'am' ? 'ትኩረት + እይታ + ጥያቄ' : 'Focus + Visibility + Recall'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-400">
          <span className="w-1.5 h-1.5 rotate-45 bg-emerald-400 animate-pulse" />
          {lang === 'am' ? 'ንቁ' : 'Verified'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {checks.map(({ label, detail, Icon }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.32, delay: idx * 0.045, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2.5 p-3 rounded-lg bg-[#09090b] border border-white/[0.07] hover:border-emerald-500/35 hover:-translate-y-0.5 transition-[border-color,transform] duration-200"
          >
            <div className="w-7 h-7 rounded-md bg-[#111113] border border-white/[0.08] flex items-center justify-center text-emerald-400 shrink-0">
              <Icon className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{label}</p>
              <p className="text-[10px] font-mono text-zinc-400 truncate">{detail}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/**
 * Step 03 Story Visual: Standard aligned settlement rails list (Telebirr, CBE Birr, Ethio Telecom).
 */
export function EthiopianPayoutFan() {
  const { t, lang } = useTranslation();
  const unit = t('common.etb');

  const rails = [
    {
      name: lang === 'am' ? 'ቴሌብር (Telebirr)' : 'Telebirr',
      subtitle: lang === 'am' ? 'ፈጣን የሞባይል ዋሌት' : 'Instant Mobile Wallet',
      mask: '•••• 09XX',
      speed: lang === 'am' ? '< 60 ሰከንድ · 0% ክፍያ' : `< 60s · Instant ${unit}`,
      logo: '/images/brands/telebirr.svg',
      badgeTone: 'text-emerald-400',
    },
    {
      name: lang === 'am' ? 'ሲቢኢ ብር (CBE Birr)' : 'CBE Birr',
      subtitle: lang === 'am' ? 'ቀጥታ የንግድ ባንክ ሂሳብ' : 'Commercial Bank Deposit',
      mask: '•••• 1000',
      speed: lang === 'am' ? 'ቀጥተኛ · 0% ክፍያ' : 'Direct · T+0 Rail',
      logo: '/images/brands/cbe-birr.svg',
      badgeTone: 'text-zinc-200',
    },
    {
      name: lang === 'am' ? 'ኢትዮ ቴሌኮም አየር ሰዓት' : 'Ethio Airtime',
      subtitle: lang === 'am' ? 'ቀጥታ የስልክ መሙያ' : 'Direct Balance Top-Up',
      mask: '•••• +251',
      speed: lang === 'am' ? '0% የአገልግሎት ክፍያ' : '0% Fee · Instant',
      logo: '/images/brands/ethio-telecom.png',
      badgeTone: 'text-emerald-400',
    },
  ];

  return (
    <div className="w-full max-w-md mx-auto space-y-2.5">
      {rails.map((rail, idx) => (
        <motion.div
          key={rail.name}
          initial={{ opacity: 0, x: 14 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.36, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-xl bg-[#111113] border border-white/[0.08] hover:border-emerald-500/35 hover:-translate-y-0.5 px-4 py-3.5 shadow-lg transition-[border-color,transform] duration-200 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-white p-1.5 flex items-center justify-center shrink-0">
              <img src={rail.logo} alt={rail.name} loading="lazy" decoding="async" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs sm:text-sm font-bold text-white truncate">{rail.name}</p>
                <IconEmvChip className="w-4 h-3 text-zinc-500 shrink-0" />
              </div>
              <p className="text-[11px] text-zinc-400 truncate">{rail.subtitle}</p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className={`font-mono text-[11px] font-bold block ${rail.badgeTone}`}>
              {rail.speed}
            </span>
            <span className="font-mono text-[10px] text-zinc-500 block mt-0.5">{rail.mask}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
