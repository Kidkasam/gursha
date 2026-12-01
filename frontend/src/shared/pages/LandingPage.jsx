import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { useAuth } from '@/modules/auth-identity';
import {
  getHomeRouteForRole,
  getPortalLabelForRole,
  getRoleDisplayTitle,
  normalizeRole,
} from '@/shared/utils';
import {
  Button,
  SpotlightCard,
  SlidingTabs,
  SpinningCounter,
  LearnMoreButton,
  ScrollReveal,
  EthiopianRailMatrix,
  ContactUsSection,
  GurshaLogo,
  ETHIOPIAN_RAILS,
  QuestBrandDeck,
  AttentionOrbitDiagram,
  EthiopianPayoutFan,
  IconCheck,
  IconChevronSym,
  IconBuilding,
} from '@/shared/ui';

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const actorRole = isAuthenticated ? normalizeRole(user) : 'guest';
  const actorHomeRoute = getHomeRouteForRole(actorRole);
  const actorPortalLabel = getPortalLabelForRole(actorRole);
  const actorRoleTitle = getRoleDisplayTitle(actorRole);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [heroPhone, setHeroPhone] = useState('');
  const [testimonialFilter, setTestimonialFilter] = useState('all');

  const storyRef = useRef(null);
  const { scrollYProgress: storyProgress } = useScroll({
    target: storyRef,
    offset: ['start 0.78', 'end 0.58'],
  });
  const spinePathLength = useTransform(storyProgress, [0, 1], [0.06, 1]);

  const handleHeroQuickSignup = (e) => {
    e.preventDefault();
    const cleaned = heroPhone.trim();
    if (cleaned) {
      navigate(`/register?phone=${encodeURIComponent(cleaned)}`);
    } else {
      navigate('/register');
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const testimonials = [
    {
      name: 'Yohannes M.',
      city: 'Bole, Addis Ababa',
      role: 'viewer',
      roleLabel: 'Viewer',
      proof: '165.00 ETB Settled',
      proofStyle: 'bg-[#0066B3]/20 text-[#B8EA6C] border-[#8CC63F]/35',
      quote:
        'Cashed out 165 ETB to Telebirr while waiting near Megenagna. Transfer arrived in under a minute without extra steps.',
    },
    {
      name: 'Tigist H.',
      city: 'Piassa, Addis Ababa',
      role: 'advertiser',
      roleLabel: 'Local Café Owner',
      proof: '98.4% Recall Rate',
      proofStyle: 'bg-[#6D1B7B]/25 text-[#F3D878] border-[#D4AF37]/40',
      quote:
        'Social video boosted clicks, not memory. On Gursha, our 30s menu clip had 98% recall answers from verified Addis viewers.',
    },
    {
      name: 'Dawit A.',
      city: 'Adama',
      role: 'viewer',
      roleLabel: 'Engineering Student',
      proof: '240.00 ETB Settled',
      proofStyle: 'bg-[#6D1B7B]/25 text-[#F3D878] border-[#D4AF37]/40',
      quote:
        'Clean interface with no fake promises. Doing 3 or 4 brand quests after class covers my weekly data package and coffee.',
    },
    {
      name: 'Saba T.',
      city: 'Hawassa',
      role: 'viewer',
      roleLabel: 'Freelance Designer',
      proof: '120.00 ETB Settled',
      proofStyle: 'bg-[#15803D]/25 text-emerald-200 border-[#8CC63F]/35',
      quote:
        'I appreciate that payouts work with local accounts directly. Converting rewards straight to Ethio Telecom airtime took seconds.',
    },
    {
      name: 'Bereket G.',
      city: 'Bahir Dar',
      role: 'advertiser',
      roleLabel: 'Retail Brand Lead',
      proof: '0% Ghost Impressions',
      proofStyle: 'bg-[#0D1B2A] text-[#A7E95B] border-[#7ED321]/35',
      quote:
        'Escrow only settles once viewers stay on the tab and pass the question. Exporting verified recall leads via CSV made reporting simple.',
    },
    {
      name: 'Hanna B.',
      city: 'Dire Dawa',
      role: 'viewer',
      roleLabel: 'Pharmacy Intern',
      proof: '190.00 ETB Settled',
      proofStyle: 'bg-[#0066B3]/20 text-[#B8EA6C] border-[#8CC63F]/35',
      quote:
        'Videos are short (15–30 seconds), questions are fair, and the 100 ETB ledger progress bar shows the exact balance at every step.',
    },
  ];

  const visibleTestimonials = testimonials
    .filter((t) => testimonialFilter === 'all' || t.role === testimonialFilter)
    .slice(0, 3);

  const faqs = [
    {
      q: 'What is Gursha and how do I earn real Birr?',
      a: 'Gursha (ጉርሻ) connects Ethiopian brands with real viewers. Instead of paying social platforms for skippable impressions, advertisers escrow budgets that pay you 1.50 to 10.00 ETB whenever you watch a full video and pass a short 15-second recall check.',
    },
    {
      q: 'What is the minimum withdrawal amount?',
      a: 'Once your Verified Vault reaches 100.00 ETB, you can withdraw directly to Telebirr, CBE Birr, or Ethio Telecom Airtime with zero platform cashout fees.',
    },
    {
      q: 'Why can’t I skip the video or switch browser tabs?',
      a: 'Advertisers fund rewards exclusively for verified human attention. If you switch tabs or fast-forward, the anti-cheat engine pauses the countdown so real viewers keep earning genuine payouts.',
    },
    {
      q: 'How do local businesses launch an ad campaign?',
      a: 'Create an Advertiser account, pick target Ethiopian cities (Addis Ababa, Hawassa, Adama, Dire Dawa, Bahir Dar, Mekelle), set your recall question, and fund escrow via Chapa with Telebirr or CBE Birr.',
    },
  ];

  const telebirrRail = ETHIOPIAN_RAILS[0];
  const cbeRail = ETHIOPIAN_RAILS[1];

  return (
    <div className="min-h-screen bg-[#080a0f] text-slate-100 font-sans selection:bg-emerald-500 selection:text-white relative overflow-x-clip">
      {/* Subtle architectural ambient light */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[520px] bg-gradient-to-b from-emerald-500/10 via-[#0066B3]/[0.05] to-transparent rounded-full blur-3xl pointer-events-none -z-10"
      />

      {/* ========================================================
          1. STICKY GLASSMORPHIC TOP NAVIGATION
          ======================================================== */}
      <header className="sticky top-0 z-50 backdrop-blur-2xl bg-[#080a0f]/85 border-b border-white/[0.06] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          {/* Authentic Gursha Crest Logo */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-left focus:outline-none group"
            aria-label="Gursha Home"
          >
            <GurshaLogo size="md" showTagline />
          </button>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-300">
            <a href="#how-it-works" className="hover:text-emerald-400 transition">
              How It Works
            </a>
            <a href="#payouts" className="hover:text-emerald-400 transition">
              Ethiopian Rails
            </a>
            <a href="#testimonials" className="hover:text-emerald-400 transition">
              Reviews
            </a>
            <a href="#faq" className="hover:text-emerald-400 transition">
              FAQ
            </a>
            <a href="#contact" className="hover:text-emerald-400 transition">
              Contact
            </a>
          </nav>

          {/* Auth Action Buttons */}
          <div className="hidden sm:flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 hidden lg:inline">
                  Welcome back, <strong className="text-white">{user?.name || actorRoleTitle}</strong>
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(actorHomeRoute)}
                  className="font-bold text-xs shadow-md shadow-emerald-600/25"
                >
                  Go to {actorPortalLabel} →
                </Button>
              </div>
            ) : (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/login')}
                  className="font-bold text-xs bg-[#0e121b] border-white/[0.1] text-slate-200 hover:bg-[#141926]"
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/register')}
                  className="font-black text-xs shadow-md shadow-emerald-500/20 bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                >
                  Start Earning →
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 text-slate-400 hover:text-white rounded-lg focus:outline-none"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Nav Collapse */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden border-b border-white/[0.08] bg-[#080a0f]/95 overflow-hidden"
            >
              <div className="px-5 py-4 space-y-3">
                <div className="flex flex-col space-y-2.5 text-sm font-semibold text-slate-300">
                  <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 py-1">
                    How It Works
                  </a>
                  <a href="#payouts" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 py-1">
                    Ethiopian Rails
                  </a>
                  <a href="#testimonials" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 py-1">
                    Reviews
                  </a>
                  <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 py-1">
                    FAQ
                  </a>
                  <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 py-1">
                    Contact
                  </a>
                </div>
                <div className="pt-3 border-t border-white/[0.07] flex flex-col gap-2">
                  {isAuthenticated ? (
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => navigate(actorHomeRoute)}
                      className="w-full font-bold text-xs"
                    >
                      Open {actorPortalLabel} →
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => navigate('/login')}
                        className="w-full font-bold text-xs bg-[#0e121b] border-white/[0.1] text-slate-200"
                      >
                        Sign In
                      </Button>
                      <Button
                        variant="primary"
                        size="md"
                        onClick={() => navigate('/register')}
                        className="w-full font-black text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                      >
                        Start Earning (Create Account)
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ========================================================
          2. 3-COLUMN AUTHENTIC HERO SECTION + DOCKED METRICS BAR
          ======================================================== */}
      <section className="relative pt-8 pb-14 sm:pt-14 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-5 items-center">
          {/* LEFT: Copy, Editorial Staggered Title, Rating Strip */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 space-y-6 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2.5 border-l-2 border-emerald-500 pl-3 text-xs tracking-wide text-slate-300 mx-auto lg:mx-0">
              <span className="font-amharic font-semibold text-white">
                የኢትዮጵያ #1 የቪዲዮ ሽልማት
              </span>
              <span className="text-slate-600">/</span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                Telebirr &amp; CBE Birr
              </span>
            </div>

            <div className="space-y-3.5">
              <h1 className="font-display text-4xl sm:text-5xl xl:text-[54px] font-bold text-white tracking-[-0.028em] leading-[1.04]">
                Earn real ETB for{' '}
                <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                  verified attention.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg mx-auto lg:mx-0">
                Watch 15–60 second Ethiopian brand quests, pass one fast recall question, and withdraw directly to <strong className="text-white">Telebirr</strong>, <strong className="text-white">CBE Birr</strong>, or <strong className="text-white">Ethio Airtime</strong>.
              </p>
              <p className="text-xs sm:text-sm font-semibold font-amharic text-amber-200/85">
                ማስታወቂያዎችን በጥሞና ይመልከቱ — በቴሌብር እና በሲቢኢ ብር ወዲያውኑ ገቢ ያግኙ።
              </p>
            </div>

            {/* Authentic Star Rating & Trust Row */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
              <div className="flex items-center gap-1" aria-label="4.9 out of 5 rating">
                {[0, 1, 2, 3, 4].map((star) => (
                  <span
                    key={star}
                    className="w-5 h-5 rounded-[5px] bg-emerald-500 text-slate-950 flex items-center justify-center transition-transform hover:scale-110"
                  >
                    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
                      <path d="M8 1.5l1.95 4.1 4.55.62-3.32 3.18.81 4.52L8 11.74l-3.99 2.18.81-4.52L1.5 6.22l4.55-.62L8 1.5z" />
                    </svg>
                  </span>
                ))}
              </div>
              <span className="text-xs font-mono font-bold text-white">4.9 / 5</span>
              <span className="text-xs text-slate-400">Trusted across Addis, Adama &amp; Hawassa</span>
            </div>

            <div className="pt-1 flex justify-center lg:justify-start">
              <LearnMoreButton onClick={() => scrollToSection('how-it-works')}>
                See how brands fund rewards
              </LearnMoreButton>
            </div>
          </motion.div>

          {/* CENTER: Studio Editorial Ethiopian Viewer + Floating Brand Cards */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-3 relative flex items-center justify-center py-2"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-emerald-500/10 blur-3xl rounded-full pointer-events-none"
            />
            <div className="relative w-64 sm:w-72 lg:w-full max-w-[300px] mx-auto">
              <img
                src="/images/hero-viewer.jpg"
                alt="Ethiopian viewer earning rewards on smartphone"
                className="w-full h-auto object-cover select-none rounded-3xl"
                style={{
                  maskImage:
                    'radial-gradient(ellipse 84% 92% at 50% 44%, black 52%, transparent 94%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 84% 92% at 50% 44%, black 52%, transparent 94%)',
                }}
              />

              {/* Floating Verified Payout Badge (Top Right) */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
                className="absolute top-6 -right-3 sm:-right-4 z-20"
              >
                <div className="px-3 py-1.5 rounded-xl bg-[#0e121b]/95 border border-emerald-500/40 shadow-2xl flex items-center gap-2 backdrop-blur-md">
                  <span className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                    <IconCheck className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  <div className="leading-tight">
                    <span className="font-mono text-xs font-black text-emerald-400 block">
                      +5.00 ETB
                    </span>
                    <span className="text-[9px] text-slate-400 font-semibold block">
                      Quest Credited
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Floating Authentic Telebirr Chip (Bottom Left) */}
              <motion.div
                animate={{ y: [0, 5, 0] }}
                transition={{ repeat: Infinity, duration: 5.2, delay: 0.4, ease: 'easeInOut' }}
                className="absolute bottom-14 -left-3 sm:-left-5 z-20"
              >
                <div className="px-3 py-2 rounded-xl bg-gradient-to-br from-[#005A9C] to-[#0072BC] border border-[#8CC63F]/60 shadow-2xl flex items-center gap-2 -rotate-6 transition-transform duration-300 hover:rotate-0 hover:scale-105">
                  <div className="scale-75 -m-1">{telebirrRail.mark}</div>
                  <div className="leading-tight pr-1">
                    <span className="text-[11px] font-black text-white block">Telebirr</span>
                    <span className="text-[9px] font-amharic font-bold text-[#B8EA6C] block">
                      ቴሌብር
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Floating Authentic CBE Birr Chip (Bottom Right) */}
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ repeat: Infinity, duration: 4.8, delay: 0.9, ease: 'easeInOut' }}
                className="absolute bottom-6 -right-2 sm:-right-4 z-20"
              >
                <div className="px-3 py-2 rounded-xl bg-gradient-to-br from-[#4A1259] to-[#6D1B7B] border border-[#D4AF37]/55 shadow-2xl flex items-center gap-2 rotate-6 transition-transform duration-300 hover:rotate-0 hover:scale-105">
                  <div className="scale-75 -m-1">{cbeRail.mark}</div>
                  <div className="leading-tight pr-1">
                    <span className="text-[11px] font-black text-white block">CBE Birr</span>
                    <span className="text-[9px] font-amharic font-bold text-[#F3D878] block">
                      ንግድ ባንክ
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* RIGHT: Functional Quick-Start or Actor Workspace Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-4"
          >
            <SpotlightCard glowColor="emerald" className="p-6 shadow-2xl backdrop-blur-xl">
              {isAuthenticated ? (
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-400">
                      Signed In · {actorRoleTitle}
                    </p>
                    <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                      Welcome back,{' '}
                      <span className="font-editorial italic font-normal text-emerald-400">
                        {user?.name?.split(' ')[0] || 'Member'}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {actorRole === 'admin'
                        ? 'Oversee system ledger balance, anti-cheat telemetry, and pending Telebirr/CBE Birr payouts.'
                        : actorRole === 'advertiser'
                        ? 'Track live campaign escrow pools, 15s brand recall scores, and verified lead exports.'
                        : 'Stream Ethiopian brand quests, keep your 7-day ladder active, and withdraw at 100 ETB.'}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={() => navigate(actorHomeRoute)}
                      className="w-full justify-center py-3 text-xs sm:text-sm font-black bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 rounded-xl shadow-[0_0_24px_rgba(16,185,129,0.28)]"
                    >
                      Open {actorPortalLabel} →
                    </Button>

                    {actorRole === 'viewer' && (
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => navigate('/wallet')}
                        className="w-full justify-center py-2.5 text-xs font-bold bg-white/[0.06] hover:bg-white/[0.1] text-white border-white/[0.1] rounded-xl"
                      >
                        Open Cashout Shop
                      </Button>
                    )}

                    {actorRole === 'advertiser' && (
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => navigate('/settings')}
                        className="w-full justify-center py-2.5 text-xs font-bold bg-white/[0.06] hover:bg-white/[0.1] text-white border-white/[0.1] rounded-xl"
                      >
                        Account Settings
                      </Button>
                    )}

                    {actorRole === 'admin' && (
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => navigate('/admin/payouts')}
                        className="w-full justify-center py-2.5 text-xs font-bold bg-white/[0.06] hover:bg-white/[0.1] text-white border-white/[0.1] rounded-xl"
                      >
                        Open Disbursement Queue
                      </Button>
                    )}
                  </div>

                  <p className="text-[11px] font-mono text-center text-slate-500 pt-1 border-t border-white/[0.06]">
                    {actorRole === 'viewer'
                      ? '100 ETB threshold · 0% cashout fee'
                      : actorRole === 'advertiser'
                      ? 'Verified Attention CPV · Chapa Escrow'
                      : 'Double-Entry Governance Active'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <h2 className="font-display text-xl font-bold text-white tracking-tight">
                      Start Earning <span className="font-editorial italic font-normal text-emerald-400">Free</span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Register with your Ethiopian mobile number in 30 seconds.
                    </p>
                  </div>

                  <form onSubmit={handleHeroQuickSignup} className="space-y-3">
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-xs font-bold font-mono text-slate-400 border-r border-white/[0.08] pr-2.5 my-2.5">
                        ET +251
                      </span>
                      <input
                        type="tel"
                        placeholder="911 22 33 44"
                        value={heroPhone}
                        onChange={(e) => setHeroPhone(e.target.value)}
                        aria-label="Ethiopian phone number"
                        className="w-full pl-20 pr-3.5 py-2.5 text-sm rounded-xl bg-[#080a0f] border border-white/[0.1] focus:outline-none focus:border-emerald-500 text-white placeholder-slate-500 font-mono transition"
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full justify-center py-3 text-xs sm:text-sm font-black bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 rounded-xl shadow-[0_0_24px_rgba(16,185,129,0.28)]"
                    >
                      Start Watching Free →
                    </Button>
                  </form>

                  <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    <span className="h-px flex-1 bg-white/[0.07]" />
                    <span>OR</span>
                    <span className="h-px flex-1 bg-white/[0.07]" />
                  </div>

                  <div className="space-y-2">
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => navigate('/register')}
                      className="w-full justify-center py-2.5 text-xs font-bold bg-white/[0.06] hover:bg-white/[0.1] text-white border-white/[0.1] rounded-xl"
                    >
                      Create Free Viewer Account
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => navigate('/login')}
                      className="w-full justify-center py-2.5 text-xs font-bold bg-[#080a0f] hover:bg-[#141926] text-slate-300 border-white/[0.08] rounded-xl flex items-center gap-2"
                    >
                      <IconBuilding className="w-4 h-4 text-[#8CC63F]" />
                      <span>Advertiser Portal Sign In</span>
                    </Button>
                  </div>

                  <p className="text-[11px] font-mono text-center text-slate-500 pt-1">
                    No deposit required · 100 ETB threshold
                  </p>
                </div>
              )}
            </SpotlightCard>
          </motion.div>
        </div>

        {/* HERO BOTTOM DOCKED SPINNING-COUNTER METRICS STRIP (Preserved!) */}
        <div className="mt-10 sm:mt-12 rounded-2xl bg-[#0e121b]/90 border border-white/[0.08] px-5 py-6 sm:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center shadow-2xl">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 block">
              Total ETB Disbursed
            </span>
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono flex items-baseline justify-center gap-1">
              <SpinningCounter value={250000} decimals={0} suffix="+" rollOnMount />
              <span className="text-xs font-sans font-bold text-emerald-200">ETB</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 block">
              Comprehension Recall
            </span>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono flex justify-center">
              <SpinningCounter value={98.4} decimals={1} suffix="%" rollOnMount />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 block">
              Telebirr Transfer Time
            </span>
            <div className="text-2xl sm:text-3xl font-black text-[#B8EA6C] font-mono flex justify-center">
              <SpinningCounter value={60} decimals={0} prefix="< " suffix=" Sec" rollOnMount />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 block">
              Bot &amp; Skip Fraud
            </span>
            <div className="text-2xl sm:text-3xl font-black text-cyan-300 font-mono">0.0%</div>
          </div>
        </div>
      </section>

      {/* ========================================================
          3. HONEST CURVED-PATH STORY (STEPS 01–03 WITH FRAMER MOTION SCROLL)
          ======================================================== */}
      <section
        id="how-it-works"
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-t border-white/[0.06]"
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-2xl mx-auto space-y-2 mb-16"
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400 block">
            Transparent Economics
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.02em] leading-tight">
            Why do brands pay viewers?
            <span className="block font-editorial italic font-normal text-[1.12em] text-emerald-400 mt-0.5">
              Here is the honest model.
            </span>
          </h2>
        </motion.div>

        <div ref={storyRef} className="relative">
          {/* Scroll-Drawn Flowing Sinuous SVG Spine Connecting Steps 01 -> 02 -> 03 */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 900"
            preserveAspectRatio="none"
            className="hidden lg:block pointer-events-none absolute left-1/2 -translate-x-1/2 top-8 bottom-8 w-28 h-[calc(100%-4rem)] z-0"
          >
            <defs>
              <linearGradient id="gurshaCurveGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0066B3" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#10B981" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#8CC63F" stopOpacity="0.85" />
              </linearGradient>
            </defs>
            <path
              d="M60 20 C 16 170, 104 300, 60 450 C 16 600, 104 730, 60 880"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <motion.path
              d="M60 20 C 16 170, 104 300, 60 450 C 16 600, 104 730, 60 880"
              fill="none"
              stroke="url(#gurshaCurveGrad)"
              strokeWidth="3.5"
              strokeLinecap="round"
              style={{ pathLength: spinePathLength }}
            />
          </svg>

          <div className="space-y-16 lg:space-y-24 relative z-10">
            {/* STEP 01 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5"
              >
                <SpotlightCard glowColor="emerald" className="p-6 sm:p-8 shadow-xl">
                  <span className="inline-block lg:hidden font-mono text-xs font-bold text-emerald-400 mb-2">
                    01 / BRAND BUDGETS
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug tracking-tight">
                    Brands route ad spend directly to{' '}
                    <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                      your attention
                    </span>
                    .
                  </h3>
                  <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Ethiopian companies spend large budgets on banner ads people skip in two seconds. On Gursha, they fund verified quests directly—so their marketing Birr pays the people who actually watch.
                  </p>
                </SpotlightCard>
              </motion.div>

              <div className="hidden lg:flex lg:col-span-2 justify-center">
                <motion.div
                  whileHover={{ scale: 1.12 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  className="w-12 h-12 rounded-full bg-emerald-500 text-slate-950 font-mono font-black text-sm flex items-center justify-center ring-8 ring-[#080a0f] shadow-[0_0_25px_rgba(16,185,129,0.45)]"
                >
                  01
                </motion.div>
              </div>

              <div className="lg:col-span-5">
                <QuestBrandDeck />
              </div>
            </div>

            {/* STEP 02 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 order-2 lg:order-1">
                <AttentionOrbitDiagram />
              </div>

              <div className="hidden lg:flex lg:col-span-2 justify-center order-2">
                <motion.div
                  whileHover={{ scale: 1.12 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  className="w-12 h-12 rounded-full bg-[#0066B3] text-white font-mono font-black text-sm flex items-center justify-center ring-8 ring-[#080a0f] border border-[#8CC63F]/60 shadow-[0_0_25px_rgba(0,102,179,0.45)]"
                >
                  02
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 order-1 lg:order-3"
              >
                <SpotlightCard glowColor="cyan" className="p-6 sm:p-8 shadow-xl">
                  <span className="inline-block lg:hidden font-mono text-xs font-bold text-cyan-300 mb-2">
                    02 / CITY &amp; PROOF MATCH
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug tracking-tight">
                    We match local campaigns and{' '}
                    <span className="font-editorial italic font-normal text-[1.08em] text-[#8CC63F]">
                      verify recall in 15s
                    </span>
                    .
                  </h3>
                  <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Stream promos tailored to Addis Ababa, Hawassa, Adama, or Bahir Dar. Stay on the active tab, answer one quick comprehension question, and lock in real attention without bots or click farms.
                  </p>
                </SpotlightCard>
              </motion.div>
            </div>

            {/* STEP 03 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5"
              >
                <SpotlightCard glowColor="amber" className="p-6 sm:p-8 shadow-xl">
                  <span className="inline-block lg:hidden font-mono text-xs font-bold text-amber-300 mb-2">
                    03 / INSTANT BIRR CASHOUT
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug tracking-tight">
                    Real everyday Birr,{' '}
                    <span className="font-editorial italic font-normal text-[1.08em] text-[#D4AF37]">
                      settled straight home
                    </span>
                    .
                  </h3>
                  <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    No overnight wealth claims—just honest extra ETB for weekly mobile data, buna, or transport. Once your ledger reaches 100 ETB, withdraw directly to Telebirr, CBE Birr, or airtime with zero fees.
                  </p>
                </SpotlightCard>
              </motion.div>

              <div className="hidden lg:flex lg:col-span-2 justify-center">
                <motion.div
                  whileHover={{ scale: 1.12 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  className="w-12 h-12 rounded-full bg-[#6D1B7B] text-[#F3D878] font-mono font-black text-sm flex items-center justify-center ring-8 ring-[#080a0f] border border-[#D4AF37]/60 shadow-[0_0_25px_rgba(109,27,123,0.45)]"
                >
                  03
                </motion.div>
              </div>

              <div className="lg:col-span-5">
                <EthiopianPayoutFan />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          4. DYNAMIC ETHIOPIAN REWARD RAILS MATRIX
          ======================================================== */}
      <section
        id="payouts"
        className="py-20 border-t border-white/[0.06] bg-[#0a0d14]/60"
      >
        <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2 mb-8">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#8CC63F] block">
            Authentic Ethiopian Rails
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.02em]">
            Rewards, your way.{' '}
            <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400 block sm:inline">
              Pick local wallets &amp; banks.
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Live domestic disbursement rails cycling continuously—hover any card for settlement speed.
          </p>
        </ScrollReveal>

        <div className="max-w-7xl mx-auto px-2 sm:px-6">
          <EthiopianRailMatrix />
        </div>

        <div className="mt-8 flex justify-center">
          <LearnMoreButton
            onClick={() =>
              navigate(
                actorRole === 'admin'
                  ? '/admin/payouts'
                  : actorRole === 'advertiser'
                  ? '/advertiser'
                  : actorRole === 'viewer'
                  ? '/wallet'
                  : '/register'
              )
            }
          >
            {actorRole === 'admin'
              ? 'Review Payout Disbursement Queue'
              : actorRole === 'advertiser'
              ? 'Fund Campaign Escrow via Local Rails'
              : 'Open Cashout Shop & 3D Payout Cards'}
          </LearnMoreButton>
        </div>
      </section>

      {/* ========================================================
          5. AUTHENTIC TESTIMONIALS SECTION
          ======================================================== */}
      <section
        id="testimonials"
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-white/[0.06]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <ScrollReveal className="space-y-2 max-w-xl">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400 block">
              Verified Community Voices
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.02em]">
              From Addis to{' '}
              <span className="font-editorial italic font-normal text-[1.06em] text-emerald-400">
                Hawassa.
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Real viewers cashing out to Ethiopian rails and local brands measuring genuine recall.
            </p>
          </ScrollReveal>

          <SlidingTabs
            tabs={[
              { id: 'all', label: 'All Voices' },
              { id: 'viewer', label: 'Earners (ETB)' },
              { id: 'advertiser', label: 'Local Brands' },
            ]}
            activeId={testimonialFilter}
            onChange={setTestimonialFilter}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {visibleTestimonials.map((item, idx) => (
              <motion.div
                key={item.name}
                layout
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.28, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              >
                <SpotlightCard
                  glowColor={item.role === 'advertiser' ? 'purple' : 'emerald'}
                  className="p-6 h-full flex flex-col justify-between gap-5 transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
                      <div className="flex items-center gap-0.5 text-emerald-400">
                        {[0, 1, 2, 3, 4].map((s) => (
                          <svg key={s} viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
                            <path d="M8 1.5l1.95 4.1 4.55.62-3.32 3.18.81 4.52L8 11.74l-3.99 2.18.81-4.52L1.5 6.22l4.55-.62L8 1.5z" />
                          </svg>
                        ))}
                      </div>
                      <span className="text-[11px] font-mono text-emerald-400/95 tracking-tight">
                        {item.proof}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/[0.06] flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-xs font-mono font-bold text-white shrink-0">
                      {item.name
                        .split(' ')
                        .map((p) => p[0])
                        .join('')}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{item.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {item.roleLabel} · {item.city}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </section>

      {/* ========================================================
          6. FREQUENTLY ASKED QUESTIONS (Framer Motion Smooth Collapse)
          ======================================================== */}
      <section
        id="faq"
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-t border-white/[0.06]"
      >
        <ScrollReveal className="text-center space-y-2 mb-12">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400 block">
            Got Questions?
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.02em]">
            Frequently Asked{' '}
            <span className="font-editorial italic font-normal text-[1.06em] text-emerald-400">
              Questions
            </span>
          </h2>
          <p className="text-sm text-slate-400">
            Clear answers about ETB rewards, local cashout rules, and verification.
          </p>
        </ScrollReveal>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="bg-[#0e121b] border border-white/[0.07] hover:border-white/[0.14] rounded-2xl overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between text-sm sm:text-base font-bold text-white hover:text-emerald-400 transition-colors"
                >
                  <span>{faq.q}</span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className={`shrink-0 ml-3 ${isOpen ? 'text-emerald-400' : 'text-slate-400'}`}
                  >
                    <IconChevronSym className="w-4 h-4" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-white/[0.06] pt-3">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================================
          7. INTERACTIVE CONTACT US SECTION
          ======================================================== */}
      <ContactUsSection />

      {/* ========================================================
          8. BOTTOM CALL TO ACTION
          ======================================================== */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="bg-gradient-to-br from-[#064E3B] via-[#0c2d24] to-[#0e121b] border border-emerald-500/30 rounded-3xl p-8 sm:p-14 shadow-2xl relative overflow-hidden"
        >
          <div className="max-w-2xl mx-auto space-y-4">
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-[-0.025em] leading-[1.08]">
              {actorRole === 'advertiser' ? (
                <>
                  Ready to Launch Your{' '}
                  <span className="font-editorial italic font-normal text-[1.08em] text-[#B8EA6C]">
                    Next Quest?
                  </span>
                </>
              ) : actorRole === 'admin' ? (
                <>
                  Operations{' '}
                  <span className="font-editorial italic font-normal text-[1.08em] text-[#B8EA6C]">
                    Control Room Ready.
                  </span>
                </>
              ) : actorRole === 'viewer' ? (
                <>
                  Continue Earning{' '}
                  <span className="font-editorial italic font-normal text-[1.08em] text-[#B8EA6C]">
                    Real ETB
                  </span>
                </>
              ) : (
                <>
                  Ready to Start Earning{' '}
                  <span className="font-editorial italic font-normal text-[1.08em] text-[#B8EA6C]">
                    Real ETB?
                  </span>
                </>
              )}
            </h2>
            <p className="text-sm sm:text-base text-emerald-100/90 font-amharic font-medium">
              አሁኑኑ ይመዝገቡ፣ ማስታወቂያዎችን በመመልከት በየቀኑ በቴሌብር ተጨማሪ ገቢ ያግኙ።
            </p>
            <p className="text-xs sm:text-sm text-slate-300">
              {isAuthenticated
                ? `Signed in as ${user?.name || actorRoleTitle}. Jump directly into your ${actorPortalLabel.toLowerCase()}.`
                : 'Create your free Gursha account in less than 30 seconds. No deposit required.'}
            </p>
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              {isAuthenticated ? (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => navigate(actorHomeRoute)}
                    className="w-full sm:w-auto font-black text-sm px-8 py-3.5 bg-white text-slate-950 hover:bg-emerald-50 rounded-2xl shadow-xl"
                  >
                    Open {actorPortalLabel} →
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() =>
                      navigate(
                        actorRole === 'admin'
                          ? '/admin/payouts'
                          : actorRole === 'viewer'
                          ? '/wallet'
                          : '/settings'
                      )
                    }
                    className="w-full sm:w-auto font-bold text-sm px-7 py-3.5 bg-slate-950/60 text-white border-slate-700/80 hover:bg-slate-900 rounded-2xl"
                  >
                    {actorRole === 'admin'
                      ? 'Disbursement Queue'
                      : actorRole === 'viewer'
                      ? 'Cashout Shop'
                      : 'Account Settings'}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => navigate('/register')}
                    className="w-full sm:w-auto font-black text-sm px-8 py-3.5 bg-white text-slate-950 hover:bg-emerald-50 rounded-2xl shadow-xl"
                  >
                    Create Free Account →
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => navigate('/login')}
                    className="w-full sm:w-auto font-bold text-sm px-7 py-3.5 bg-slate-950/60 text-white border-slate-700/80 hover:bg-slate-900 rounded-2xl"
                  >
                    Sign In
                  </Button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* ========================================================
          9. AUTHENTIC STRUCTURED EDITORIAL FOOTER
          ======================================================== */}
      <footer className="border-t border-white/[0.08] bg-[#06080c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/[0.06]">
            {/* Brand & Addis Ababa Studio Info */}
            <div className="lg:col-span-5 space-y-5">
              <GurshaLogo size="md" showTagline />

              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
                Ethiopia&apos;s verified proof-of-attention marketplace. Domestic brands fund campaign escrow pools directly so viewers earn real Birr—not empty promises.
              </p>

              <div className="pt-1 space-y-1.5 text-xs text-slate-400 font-mono">
                <p className="text-slate-300">Bole Medhanialem · Addis Ababa, Ethiopia</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <a
                    href="mailto:support@gursha.et"
                    className="hover:text-emerald-400 transition-colors"
                  >
                    support@gursha.et
                  </a>
                  <a
                    href="tel:+251116674200"
                    className="hover:text-emerald-400 transition-colors"
                  >
                    +251 11 667 4200
                  </a>
                </div>
              </div>
            </div>

            {/* Role-Aware Platform Links */}
            <div className="lg:col-span-2 space-y-3.5">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                Platform
              </h3>
              <ul className="space-y-2.5 text-xs font-medium text-slate-300">
                <li>
                  <a href="#how-it-works" className="hover:text-emerald-400 transition-colors">
                    How It Works
                  </a>
                </li>

                {actorRole === 'guest' && (
                  <>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/register')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Viewer Sign Up
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Advertiser Sign In
                      </button>
                    </li>
                    <li>
                      <a href="#payouts" className="hover:text-emerald-400 transition-colors">
                        Settlement Rails
                      </a>
                    </li>
                  </>
                )}

                {actorRole === 'viewer' && (
                  <>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/feed')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Quest Offerwall
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/wallet')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Cashout Shop
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/settings')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Profile Settings
                      </button>
                    </li>
                  </>
                )}

                {actorRole === 'advertiser' && (
                  <>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/advertiser')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Campaign Portal
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/settings')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Account Settings
                      </button>
                    </li>
                    <li>
                      <a href="#contact" className="hover:text-emerald-400 transition-colors">
                        Brand Support
                      </a>
                    </li>
                  </>
                )}

                {actorRole === 'admin' && (
                  <>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/admin')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Control Room
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/admin/payouts')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Disbursement Queue
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/advertiser')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        Campaign Oversight
                      </button>
                    </li>
                  </>
                )}
              </ul>
            </div>

            {/* Resources & Trust */}
            <div className="lg:col-span-2 space-y-3.5">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                Resources
              </h3>
              <ul className="space-y-2.5 text-xs font-medium text-slate-300">
                <li>
                  <a href="#payouts" className="hover:text-emerald-400 transition-colors">
                    Ethiopian Rails
                  </a>
                </li>
                <li>
                  <a href="#testimonials" className="hover:text-emerald-400 transition-colors">
                    Community Reviews
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-emerald-400 transition-colors">
                    FAQ &amp; Recall Rules
                  </a>
                </li>
                <li>
                  <a href="#contact" className="hover:text-emerald-400 transition-colors">
                    Contact Support
                  </a>
                </li>
              </ul>
            </div>

            {/* Direct Domestic Settlement Rails */}
            <div className="lg:col-span-3 space-y-3.5">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                Supported Settlement
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {[ETHIOPIAN_RAILS[0], ETHIOPIAN_RAILS[1], ETHIOPIAN_RAILS[2], ETHIOPIAN_RAILS[4]].map(
                  (rail) => (
                    <a
                      key={rail.id}
                      href="#payouts"
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#0c1018] border border-white/[0.06] hover:border-white/[0.15] transition-colors group"
                    >
                      <img
                        src={rail.logoSrc}
                        alt={rail.name}
                        className="w-5 h-5 rounded object-contain bg-white p-0.5 shrink-0"
                      />
                      <span className="text-[11px] font-semibold text-slate-300 group-hover:text-white truncate">
                        {rail.name}
                      </span>
                    </a>
                  )
                )}
              </div>
              <p className="text-[11px] font-mono text-slate-500">
                0% platform withdrawal fee · Min 100 ETB
              </p>
            </div>
          </div>

          {/* Bottom Utility Bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                &copy; {new Date().getFullYear()} Gursha Technologies PLC · Addis Ababa
              </span>
              <span className="hidden sm:inline text-slate-700">|</span>
              <span className="font-mono">Double-Entry ETB Ledger</span>
            </div>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="font-mono text-slate-400 hover:text-emerald-400 transition-colors"
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
