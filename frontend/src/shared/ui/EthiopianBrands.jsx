import React, { useState } from 'react';
import { motion } from 'framer-motion';
import GurshaLogo from './GurshaLogo';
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
        {quests.map((q, idx) => (
          <motion.div
            key={q.brand}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -6, scale: 1.03, rotate: 0 }}
            className={`group rounded-2xl bg-gradient-to-br ${q.gradient} border ${q.ring} p-4 shadow-2xl ${q.rotate}`}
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
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/**
 * Step 02 Story Visual: Orbital Proof-of-Attention verification diagram with Framer Motion orbit.
 */
export function AttentionOrbitDiagram() {
  const nodes = [
    {
      label: 'Addis · City Match',
      Icon: IconTarget,
      pos: 'top-2 left-1/2 -translate-x-1/2',
      delay: 0,
    },
    {
      label: '15s Recall Quiz',
      Icon: IconClock,
      pos: 'right-1 sm:right-3 top-1/2 -translate-y-1/2',
      delay: 0.6,
    },
    {
      label: 'Tab Focus Lock',
      Icon: IconShieldCheck,
      pos: 'bottom-2 left-1/2 -translate-x-1/2',
      delay: 1.2,
    },
    {
      label: 'Human Verified',
      Icon: IconCheck,
      pos: 'left-1 sm:left-3 top-1/2 -translate-y-1/2',
      delay: 1.8,
    },
  ];

  return (
    <div className="relative h-72 sm:h-80 w-full max-w-md mx-auto flex items-center justify-center select-none">
      {/* Framer Motion rotating outer dashed orbit ring */}
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 32, ease: 'linear' }}
        className="w-56 h-56 sm:w-64 sm:h-64 rounded-full border border-dashed border-emerald-500/35"
      />
      {/* Static inner ambient halo ring */}
      <div
        aria-hidden="true"
        className="absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border border-white/[0.08] bg-emerald-500/[0.03]"
      />

      {/* Central Authentic Gursha Crest */}
      <motion.div
        animate={{ y: [0, -5, 0] }}
        transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}
        className="absolute z-10 w-20 h-20 rounded-3xl bg-[#0b1019] border border-white/[0.14] shadow-[0_0_40px_rgba(16,185,129,0.2)] flex flex-col items-center justify-center gap-0.5"
      >
        <GurshaLogo size="md" showWordmark={false} />
        <span className="text-[8px] font-mono uppercase tracking-[0.2em] text-slate-400">
          Verified
        </span>
      </motion.div>

      {/* 4 Upright Floating Verification Nodes */}
      {nodes.map(({ label, Icon, pos, delay }) => (
        <div key={label} className={`absolute ${pos} z-20`}>
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ repeat: Infinity, duration: 4, delay, ease: 'easeInOut' }}
            whileHover={{ scale: 1.06, borderColor: 'rgba(16, 185, 129, 0.45)' }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0e121b] border border-white/[0.11] shadow-xl text-[11px] font-bold text-slate-200 whitespace-nowrap"
          >
            <Icon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{label}</span>
          </motion.div>
        </div>
      ))}
    </div>
  );
}

/**
 * Step 03 Story Visual: Spring-animated fanned stack of Telebirr, CBE Birr, and Ethio Telecom cards.
 */
export function EthiopianPayoutFan() {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative h-64 sm:h-72 w-full max-w-md mx-auto flex items-center justify-center select-none"
    >
      {/* Back Card: Ethio Telecom */}
      <motion.div
        animate={{
          rotate: hovered ? -18 : -11,
          x: hovered ? -88 : -60,
          y: hovered ? 6 : 8,
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="absolute w-44 sm:w-48 h-28 sm:h-32 rounded-2xl bg-gradient-to-br from-[#14532D] to-[#16A34A] border border-[#8CC63F]/45 p-3.5 shadow-2xl flex flex-col justify-between"
      >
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
      </motion.div>

      {/* Middle Card: CBE Birr */}
      <motion.div
        animate={{
          rotate: hovered ? 18 : 11,
          x: hovered ? 88 : 60,
          y: hovered ? 6 : 8,
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="absolute w-44 sm:w-48 h-28 sm:h-32 rounded-2xl bg-gradient-to-br from-[#4A1259] to-[#6D1B7B] border border-[#D4AF37]/50 p-3.5 shadow-2xl flex flex-col justify-between"
      >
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
      </motion.div>

      {/* Front Hero Card: Telebirr */}
      <motion.div
        animate={{
          y: hovered ? -10 : 0,
          scale: hovered ? 1.03 : 1,
        }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="relative z-10 w-52 sm:w-56 h-34 sm:h-36 rounded-2xl bg-gradient-to-br from-[#004C82] via-[#0066B3] to-[#0072BC] border border-[#8CC63F]/60 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.6)] flex flex-col justify-between"
      >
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
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#B8EA6C] block">
                ቴሌብር Wallet
              </span>
              <span className="font-display text-sm font-bold text-white leading-tight block">
                Telebirr
              </span>
            </div>
          </div>
          <IconEmvChip className="w-7 h-5 text-[#B8EA6C] shrink-0" />
        </div>
        <div className="flex items-end justify-between">
          <span className="font-mono text-[11px] text-white/80">•••• 09XX</span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#B8EA6C]">
            Instant ETB
          </span>
        </div>
      </motion.div>
    </div>
  );
}
