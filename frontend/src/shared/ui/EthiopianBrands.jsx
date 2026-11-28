import React from 'react';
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
      <img src={src} alt={alt} className={imgClass} />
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
 * Step 01 Story Visual: Tilted cluster of authentic Ethiopian Brand Ad Quests with official logos.
 */
export function QuestBrandDeck() {
  const quests = [
    {
      brand: 'Ethio Telecom',
      tag: '5G Ultra',
      reward: '+2.50 ETB',
      logo: '/images/brands/ethio-telecom.png',
      gradient: 'from-[#005A9C] via-[#0066B3] to-[#083B66]',
      accent: 'text-[#8CC63F]',
      ring: 'border-[#8CC63F]/35',
      rotate: '-rotate-6 translate-y-2',
    },
    {
      brand: 'Ethiopian Airlines',
      tag: 'Africa Connect',
      reward: '+10.00 ETB',
      logo: '/images/brands/ethiopian-airlines.png',
      gradient: 'from-[#065F46] via-[#047857] to-[#022C22]',
      accent: 'text-[#FCDC04]',
      ring: 'border-[#FCDC04]/40',
      rotate: '-rotate-1 -translate-y-1 z-10',
    },
    {
      brand: 'Tomoca Coffee',
      tag: 'Roast Story',
      reward: '+3.00 ETB',
      logo: '/images/brands/tomoca.png',
      gradient: 'from-[#451A03] via-[#78350F] to-[#270E02]',
      accent: 'text-amber-300',
      ring: 'border-amber-400/35',
      rotate: 'rotate-6 translate-y-3',
    },
    {
      brand: 'RIDE Addis',
      tag: 'Transport Promo',
      reward: '+5.00 ETB',
      logo: '/images/brands/ride.png',
      gradient: 'from-[#713F12] via-[#854D0E] to-[#422006]',
      accent: 'text-[#FDE047]',
      ring: 'border-yellow-300/35',
      rotate: 'rotate-2 translate-y-4',
    },
  ];

  return (
    <div className="relative py-6 px-2 flex items-center justify-center">
      <div className="grid grid-cols-2 gap-3.5 max-w-sm w-full">
        {quests.map((q) => (
          <div
            key={q.brand}
            className={`group rounded-2xl bg-gradient-to-br ${q.gradient} border ${q.ring} p-4 shadow-2xl transform transition-all duration-300 hover:rotate-0 hover:-translate-y-1.5 hover:scale-[1.03] ${q.rotate}`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="h-8 w-14 rounded-lg bg-white px-1.5 py-1 flex items-center justify-center shadow-sm shrink-0">
                <img src={q.logo} alt={q.brand} className="w-full h-full object-contain" />
              </div>
              <span className={`whitespace-nowrap shrink-0 font-mono text-xs font-black ${q.accent}`}>
                {q.reward}
              </span>
            </div>
            <span className="whitespace-nowrap inline-block text-[9px] font-bold uppercase tracking-wider text-white/75">
              {q.tag}
            </span>
            <p className="text-sm font-black text-white leading-snug">{q.brand}</p>
            <div className="mt-2.5 h-1 w-full rounded-full bg-white/15 overflow-hidden">
              <div className="h-full w-2/3 rounded-full bg-white/80 group-hover:w-full transition-all duration-500" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Step 02 Story Visual: Orbital Proof-of-Attention verification diagram with slow rotating orbit ring.
 */
export function AttentionOrbitDiagram() {
  const nodes = [
    {
      label: 'Addis · City Match',
      Icon: IconTarget,
      pos: 'top-2 left-1/2 -translate-x-1/2',
      floatClass: 'animate-float-slow',
    },
    {
      label: '15s Recall Quiz',
      Icon: IconClock,
      pos: 'right-1 sm:right-3 top-1/2 -translate-y-1/2',
      floatClass: 'animate-float-delayed',
    },
    {
      label: 'Tab Focus Lock',
      Icon: IconShieldCheck,
      pos: 'bottom-2 left-1/2 -translate-x-1/2',
      floatClass: 'animate-float-slow',
    },
    {
      label: 'Human Verified',
      Icon: IconCheck,
      pos: 'left-1 sm:left-3 top-1/2 -translate-y-1/2',
      floatClass: 'animate-float-delayed',
    },
  ];

  return (
    <div className="relative h-72 sm:h-80 w-full max-w-md mx-auto flex items-center justify-center select-none">
      {/* Slowly rotating outer dashed orbit ring */}
      <div
        aria-hidden="true"
        className="w-56 h-56 sm:w-64 sm:h-64 rounded-full border border-dashed border-emerald-500/35 animate-spin-slow"
      />
      {/* Static inner ambient halo ring */}
      <div
        aria-hidden="true"
        className="absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border border-white/[0.08] bg-emerald-500/[0.04]"
      />

      {/* Central Gursha Emblem */}
      <div className="absolute z-10 w-20 h-20 rounded-3xl bg-gradient-to-tr from-[#0066B3] via-emerald-500 to-[#8CC63F] p-[1.5px] shadow-[0_0_40px_rgba(16,185,129,0.3)] animate-float-slow">
        <div className="w-full h-full rounded-[22px] bg-[#080a0f] flex flex-col items-center justify-center">
          <span className="text-2xl font-black font-amharic text-emerald-400">ጉ</span>
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
            Verified
          </span>
        </div>
      </div>

      {/* 4 Upright Floating Verification Nodes */}
      {nodes.map(({ label, Icon, pos, floatClass }) => (
        <div key={label} className={`absolute ${pos} z-20`}>
          <div
            className={`${floatClass} flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0e121b] border border-white/[0.11] shadow-xl text-[11px] font-bold text-slate-200 whitespace-nowrap transition-transform duration-300 hover:scale-105 hover:border-emerald-500/40`}
          >
            <Icon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Step 03 Story Visual: Fanned floating stack of official Telebirr, CBE Birr, and Ethio Telecom cards.
 */
export function EthiopianPayoutFan() {
  return (
    <div className="relative h-64 sm:h-72 w-full max-w-md mx-auto flex items-center justify-center group select-none">
      {/* Back Card: Ethio Telecom */}
      <div className="absolute w-44 sm:w-48 h-28 sm:h-32 rounded-2xl bg-gradient-to-br from-[#14532D] to-[#16A34A] border border-[#8CC63F]/45 p-3.5 shadow-2xl transform -rotate-12 -translate-x-16 translate-y-2 transition-transform duration-300 group-hover:-rotate-[18deg] group-hover:-translate-x-24 animate-float-delayed flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="h-7 w-14 rounded-lg bg-white px-1.5 py-0.5 flex items-center justify-center">
            <img
              src="/images/brands/ethio-telecom.png"
              alt="Ethio Telecom"
              className="w-full h-full object-contain"
            />
          </div>
          <IconEmvChip className="w-6 h-4 text-emerald-200/80" />
        </div>
        <p className="font-mono text-xs font-bold text-white/90">•••• +251</p>
      </div>

      {/* Middle Card: CBE Birr */}
      <div className="absolute w-44 sm:w-48 h-28 sm:h-32 rounded-2xl bg-gradient-to-br from-[#4A1259] to-[#6D1B7B] border border-[#D4AF37]/50 p-3.5 shadow-2xl transform rotate-12 translate-x-16 translate-y-2 transition-transform duration-300 group-hover:rotate-[18deg] group-hover:translate-x-24 animate-float-delayed flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="h-7 w-11 rounded-lg bg-white p-1 flex items-center justify-center">
            <img
              src="/images/brands/cbe-birr.svg"
              alt="CBE Birr"
              className="w-full h-full object-contain"
            />
          </div>
          <IconEmvChip className="w-6 h-4 text-[#D4AF37]" />
        </div>
        <p className="font-mono text-xs font-bold text-white/95">•••• 1000</p>
      </div>

      {/* Front Hero Card: Telebirr */}
      <div className="relative z-10 w-52 sm:w-56 h-34 sm:h-36 rounded-2xl bg-gradient-to-br from-[#004C82] via-[#0066B3] to-[#0072BC] border border-[#8CC63F]/60 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.6)] flex flex-col justify-between transition-transform duration-300 group-hover:-translate-y-2.5 group-hover:scale-[1.03] animate-float-slow">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shadow-sm">
              <img
                src="/images/brands/telebirr.svg"
                alt="Telebirr"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#B8EA6C] block">
                ቴሌብር Wallet
              </span>
              <span className="text-sm font-black text-white leading-tight block">Telebirr</span>
            </div>
          </div>
          <IconEmvChip className="w-7 h-5 text-[#B8EA6C] shrink-0" />
        </div>
        <div className="flex items-end justify-between">
          <span className="font-mono text-[11px] text-white/80">•••• 09XX</span>
          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#8CC63F] text-[#052E16]">
            Instant ETB
          </span>
        </div>
      </div>
    </div>
  );
}
