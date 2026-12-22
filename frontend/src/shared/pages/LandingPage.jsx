import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useMotionValueEvent,
} from 'framer-motion';
import { useAuth } from '@/modules/auth-identity';
import { LanguageToggle, useTranslation } from '@/shared/i18n';
import {
  getHomeRouteForRole,
  getPortalLabelForRole,
  getRoleDisplayTitle,
  normalizeRole,
} from '@/shared/utils';
import {
  Button,
  SpotlightCard,
  TiltCard,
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

const EASE_SMOOTH_OUT = [0.22, 1, 0.36, 1];
const VIEWPORT_ONCE = { once: true, amount: 0.22 };

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { t, lang } = useTranslation();
  const actorRole = isAuthenticated ? normalizeRole(user) : 'guest';
  const actorHomeRoute = getHomeRouteForRole(actorRole);
  const rawPortalLabel = getPortalLabelForRole(actorRole);
  const rawRoleTitle = getRoleDisplayTitle(actorRole);
  const actorPortalLabel =
    actorRole === 'guest'
      ? lang === 'am'
        ? 'ዋና ገጽ'
        : 'Home'
      : t(`common.portals.${actorRole}`, rawPortalLabel);
  const actorRoleTitle =
    actorRole === 'guest'
      ? lang === 'am'
        ? 'እንግዳ'
        : 'Guest'
      : t(`common.roles.${actorRole}`, rawRoleTitle);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [heroPhone, setHeroPhone] = useState('');
  const [testimonialFilter, setTestimonialFilter] = useState('all');

  const heroRef = useRef(null);
  const storyRef = useRef(null);

  const { scrollY, scrollYProgress } = useScroll();
  useMotionValueEvent(scrollY, 'change', (latest) => {
    const next = latest > 18;
    setHeaderScrolled((prev) => (prev === next ? prev : next));
  });

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroCardY = useTransform(heroScrollProgress, [0, 1], [0, -18]);
  const heroGlowY = useTransform(scrollYProgress, [0, 1], [0, 96]);

  const { scrollYProgress: storyProgress } = useScroll({
    target: storyRef,
    offset: ['start 0.78', 'end 0.58'],
  });
  const spinePathLength = useTransform(storyProgress, [0, 1], [0.06, 1]);

  // Step badges illuminate smoothly as the scroll spine passes each milestone
  const step1Scale = useTransform(storyProgress, [0.02, 0.14, 0.28], [0.95, 1.07, 1]);
  const step1Border = useTransform(
    storyProgress,
    [0.02, 0.14],
    ['rgba(255,255,255,0.14)', 'rgba(16,185,129,0.75)']
  );
  const step1Color = useTransform(storyProgress, [0.02, 0.14], ['#94a3b8', '#34d399']);
  const step1Shadow = useTransform(
    storyProgress,
    [0.02, 0.14],
    ['0 10px 25px rgba(0,0,0,0.4)', '0 0 24px rgba(16,185,129,0.3)']
  );

  const step2Scale = useTransform(storyProgress, [0.36, 0.5, 0.64], [0.95, 1.07, 1]);
  const step2Border = useTransform(
    storyProgress,
    [0.36, 0.5],
    ['rgba(255,255,255,0.14)', 'rgba(16,185,129,0.75)']
  );
  const step2Color = useTransform(storyProgress, [0.36, 0.5], ['#94a3b8', '#34d399']);
  const step2Shadow = useTransform(
    storyProgress,
    [0.36, 0.5],
    ['0 10px 25px rgba(0,0,0,0.4)', '0 0 24px rgba(16,185,129,0.3)']
  );

  const step3Scale = useTransform(storyProgress, [0.7, 0.84, 0.96], [0.95, 1.07, 1]);
  const step3Border = useTransform(
    storyProgress,
    [0.7, 0.84],
    ['rgba(255,255,255,0.14)', 'rgba(16,185,129,0.75)']
  );
  const step3Color = useTransform(storyProgress, [0.7, 0.84], ['#94a3b8', '#34d399']);
  const step3Shadow = useTransform(
    storyProgress,
    [0.7, 0.84],
    ['0 10px 25px rgba(0,0,0,0.4)', '0 0 24px rgba(16,185,129,0.3)']
  );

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

  const rawTestimonials = t('landing.testimonialsList');
  const testimonials = Array.isArray(rawTestimonials) ? rawTestimonials : [];

  const visibleTestimonials = testimonials
    .filter((item) => testimonialFilter === 'all' || item.role === testimonialFilter)
    .slice(0, 3);

  const rawFaqs = t('landing.faqsList');
  const faqs = Array.isArray(rawFaqs) ? rawFaqs : [];

  const telebirrRail = ETHIOPIAN_RAILS[0];
  const cbeRail = ETHIOPIAN_RAILS[1];

  return (
    <div className="min-h-screen bg-[#080a0f] text-slate-100 font-sans selection:bg-emerald-500 selection:text-white relative overflow-x-clip">
      {/* Subtle architectural ambient light */}
      <motion.div
        aria-hidden="true"
        style={{ y: heroGlowY }}
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[520px] bg-gradient-to-b from-emerald-500/10 via-[#0066B3]/[0.05] to-transparent rounded-full blur-3xl pointer-events-none -z-10"
      />

      {/* ========================================================
          1. STICKY GLASSMORPHIC TOP NAVIGATION
          ======================================================== */}
      <header
        className={`sticky top-0 z-50 backdrop-blur-2xl border-b transition-[background-color,border-color,box-shadow] duration-300 ${
          headerScrolled
            ? 'bg-[#080a0f]/95 border-white/[0.1] shadow-[0_12px_36px_rgba(0,0,0,0.48)]'
            : 'bg-[#080a0f]/75 border-white/[0.05]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          {/* Authentic Gursha Crest Logo */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-left focus:outline-none group shrink-0 whitespace-nowrap"
            aria-label="Gursha Home"
          >
            <GurshaLogo size="md" showTagline />
          </button>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-zinc-300 shrink-0 whitespace-nowrap">
            <a href="#how-it-works" className="hover:text-emerald-400 transition">
              {t('landing.howItWorks')}
            </a>
            <a href="#payouts" className="hover:text-emerald-400 transition">
              {t('landing.ethiopianRails')}
            </a>
            <a href="#testimonials" className="hover:text-emerald-400 transition">
              {t('landing.reviews')}
            </a>
            <a href="#faq" className="hover:text-emerald-400 transition">
              {t('landing.faq')}
            </a>
            <a href="#contact" className="hover:text-emerald-400 transition">
              {t('landing.contact')}
            </a>
          </nav>

          {/* Auth Action Buttons + Language Toggle */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <LanguageToggle />
            <div className="hidden sm:flex items-center gap-3 shrink-0">
              {isAuthenticated ? (
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-zinc-400 hidden xl:inline whitespace-nowrap">
                    {t('landing.welcomeBackPrefix')}{' '}
                    <strong className="text-white">{user?.name || actorRoleTitle}</strong>
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(actorHomeRoute)}
                    className="font-bold text-xs shadow-md shadow-emerald-600/25 whitespace-nowrap shrink-0"
                  >
                    {t('landing.goToPortal', { portal: actorPortalLabel })}
                  </Button>
                </div>
              ) : (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate('/login')}
                    className="font-bold text-xs bg-[#0e121b] border-white/[0.1] text-slate-200 hover:bg-[#141926] whitespace-nowrap shrink-0"
                  >
                    {t('common.signIn')}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate('/register')}
                    className="font-black text-xs shadow-md shadow-emerald-500/20 bg-emerald-500 hover:bg-emerald-400 text-slate-950 whitespace-nowrap shrink-0"
                  >
                    {t('landing.startEarningNav')}
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-slate-400 hover:text-white rounded-lg focus:outline-none shrink-0"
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

        {/* Scroll Reading Progress Hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-emerald-500/80 via-emerald-400 to-teal-300/90"
        />

        {/* Mobile Nav Collapse */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_SMOOTH_OUT }}
              className="lg:hidden absolute inset-x-0 top-full border-b border-white/[0.08] bg-[#080a0f] shadow-2xl"
            >
              <div className="px-5 py-4 space-y-3">
                <div className="flex flex-col space-y-1 text-sm font-semibold text-slate-300">
                  <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 min-h-[44px] flex items-center py-2">
                    {t('landing.howItWorks')}
                  </a>
                  <a href="#payouts" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 min-h-[44px] flex items-center py-2">
                    {t('landing.ethiopianRails')}
                  </a>
                  <a href="#testimonials" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 min-h-[44px] flex items-center py-2">
                    {t('landing.reviews')}
                  </a>
                  <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 min-h-[44px] flex items-center py-2">
                    {t('landing.faq')}
                  </a>
                  <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-400 min-h-[44px] flex items-center py-2">
                    {t('landing.contact')}
                  </a>
                </div>
                <div className="pt-3 border-t border-white/[0.07] flex flex-col gap-2">
                  {isAuthenticated ? (
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => navigate(actorHomeRoute)}
                      className="w-full min-h-[44px] font-bold text-xs"
                    >
                      {t('landing.openPortal', { portal: actorPortalLabel })}
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => navigate('/login')}
                        className="w-full min-h-[44px] font-bold text-xs bg-[#0e121b] border-white/[0.1] text-slate-200"
                      >
                        {t('common.signIn')}
                      </Button>
                      <Button
                        variant="primary"
                        size="md"
                        onClick={() => navigate('/register')}
                        className="w-full min-h-[44px] font-black text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                      >
                        {t('landing.startEarningCta')}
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
      <section
        ref={heroRef}
        className="relative pt-8 pb-14 sm:pt-14 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-5 items-center">
          {/* LEFT: Copy, Editorial Staggered Title, Rating Strip */}
          <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_SMOOTH_OUT }}
              className="inline-flex items-center gap-2.5 border-l-2 border-emerald-500 pl-3 text-xs tracking-wide text-slate-300 mx-auto lg:mx-0"
            >
              <span className="font-amharic font-semibold text-white">
                {t('landing.heroEyebrowKicker')}
              </span>
              <span className="text-slate-600">/</span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                {t('landing.heroEyebrowRails')}
              </span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05, ease: EASE_SMOOTH_OUT }}
              className="space-y-3.5"
            >
              <h1 className="font-display text-4xl sm:text-5xl xl:text-[54px] font-bold text-white tracking-[-0.028em] leading-[1.04]">
                {t('landing.heroHeadlineStart')}{' '}
                <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                  {t('landing.heroHeadlineAccent')}
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg mx-auto lg:mx-0">
                {t('landing.heroSub')}
              </p>
              <p className="text-xs sm:text-sm font-semibold font-amharic text-zinc-400">
                {t('landing.heroAmharicNote')}
              </p>
            </motion.div>

            {/* Authentic Star Rating & Trust Row */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.1, ease: EASE_SMOOTH_OUT }}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1"
            >
              <div className="flex items-center gap-1" aria-label={t('landing.starRatingAria')}>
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
              <span className="text-xs text-slate-400">{t('landing.trustedCities')}</span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.15, ease: EASE_SMOOTH_OUT }}
              className="pt-1 flex justify-center lg:justify-start"
            >
              <LearnMoreButton onClick={() => scrollToSection('how-it-works')}>
                {t('landing.seeHowBrandsFund')}
              </LearnMoreButton>
            </motion.div>
          </div>

          {/* CENTER: Framed Editorial Viewer Card with 3D Hover Tilt & Scroll Depth */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08, ease: EASE_SMOOTH_OUT }}
            style={{ y: heroCardY }}
            className="lg:col-span-3 relative flex items-center justify-center py-2"
          >
            <TiltCard
              glowColor="emerald"
              maxTilt={6}
              className="w-full max-w-[300px] mx-auto"
              cardClassName="border-white/[0.1] shadow-2xl overflow-hidden"
            >
              <div className="relative bg-[#09090b]">
                <img
                  src="/images/hero-viewer.jpg"
                  alt="Ethiopian viewer earning rewards on smartphone"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-auto object-cover select-none block"
                />
              </div>

              <div className="px-3.5 py-3 border-t border-white/[0.08] bg-[#111113] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <IconCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                  <div className="leading-tight min-w-0">
                    <span className="font-mono text-xs font-bold text-emerald-400 flex items-center gap-1.5 tabular-nums">
                      <span>+5.00 {t('common.etb')}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    </span>
                    <span className="text-[10px] text-zinc-400 block truncate">
                      {t('landing.questCreditedBadge')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <img
                    src={telebirrRail.logoSrc}
                    alt="Telebirr"
                    title="Telebirr"
                    className="w-6 h-6 rounded-md bg-white p-0.5 object-contain border border-white/[0.1]"
                  />
                  <img
                    src={cbeRail.logoSrc}
                    alt="CBE Birr"
                    title="CBE Birr"
                    className="w-6 h-6 rounded-md bg-white p-0.5 object-contain border border-white/[0.1]"
                  />
                </div>
              </div>
            </TiltCard>
          </motion.div>

          {/* RIGHT: Functional Quick-Start or Actor Workspace Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14, ease: EASE_SMOOTH_OUT }}
            className="lg:col-span-4"
          >
            <SpotlightCard glowColor="emerald" className="p-6 shadow-2xl backdrop-blur-xl">
              {isAuthenticated ? (
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-400">
                      {t('landing.signedInHeader', { role: actorRoleTitle })}
                    </p>
                    <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                      {t('landing.welcomeBackPrefix')}{' '}
                      <span className="font-editorial italic font-normal text-emerald-400">
                        {user?.name?.split(' ')[0] || t('landing.memberFallback')}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {actorRole === 'admin'
                        ? t('landing.adminCardDesc')
                        : actorRole === 'advertiser'
                        ? t('landing.advertiserCardDesc')
                        : t('landing.viewerCardDesc')}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={() => navigate(actorHomeRoute)}
                      className="w-full justify-center py-3 text-xs sm:text-sm font-black bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 rounded-xl shadow-[0_0_24px_rgba(16,185,129,0.28)]"
                    >
                      {t('landing.openPortal', { portal: actorPortalLabel })}
                    </Button>

                    {actorRole === 'viewer' && (
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => navigate('/wallet')}
                        className="w-full justify-center py-2.5 text-xs font-bold bg-white/[0.06] hover:bg-white/[0.1] text-white border-white/[0.1] rounded-xl"
                      >
                        {t('landing.openCashoutShop')}
                      </Button>
                    )}

                    {actorRole === 'advertiser' && (
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => navigate('/settings')}
                        className="w-full justify-center py-2.5 text-xs font-bold bg-white/[0.06] hover:bg-white/[0.1] text-white border-white/[0.1] rounded-xl"
                      >
                        {t('landing.accountSettings')}
                      </Button>
                    )}

                    {actorRole === 'admin' && (
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => navigate('/admin/payouts')}
                        className="w-full justify-center py-2.5 text-xs font-bold bg-white/[0.06] hover:bg-white/[0.1] text-white border-white/[0.1] rounded-xl"
                      >
                        {t('landing.openDisbursementQueue')}
                      </Button>
                    )}
                  </div>

                  <p className="text-[11px] font-mono text-center text-slate-500 pt-1 border-t border-white/[0.06]">
                    {actorRole === 'viewer'
                      ? t('landing.viewerGateFoot')
                      : actorRole === 'advertiser'
                      ? t('landing.advertiserGateFoot')
                      : t('landing.adminGateFoot')}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <h2 className="font-display text-xl font-bold text-white tracking-tight">
                      {t('landing.startEarningFreeTitle')}{' '}
                      <span className="font-editorial italic font-normal text-emerald-400">
                        {t('landing.freeAccentWord')}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      {t('landing.register30s')}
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
                        aria-label={t('auth.ethiopianPhone')}
                        className="w-full pl-20 pr-3.5 py-2.5 text-sm rounded-xl bg-[#080a0f] border border-white/[0.1] focus:outline-none focus:border-emerald-500 text-white placeholder-slate-500 font-mono transition"
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full justify-center py-3 text-xs sm:text-sm font-black bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 rounded-xl shadow-[0_0_24px_rgba(16,185,129,0.28)]"
                    >
                      {t('landing.startWatchingFree')}
                    </Button>
                  </form>

                  <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    <span className="h-px flex-1 bg-white/[0.07]" />
                    <span>{t('landing.orDivider')}</span>
                    <span className="h-px flex-1 bg-white/[0.07]" />
                  </div>

                  <div className="space-y-2">
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => navigate('/register')}
                      className="w-full justify-center py-2.5 text-xs font-bold bg-white/[0.06] hover:bg-white/[0.1] text-white border-white/[0.1] rounded-xl"
                    >
                      {t('landing.createFreeViewerAccount')}
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => navigate('/login')}
                      className="w-full justify-center py-2.5 text-xs font-bold bg-[#080a0f] hover:bg-[#141926] text-slate-300 border-white/[0.08] rounded-xl flex items-center gap-2"
                    >
                      <IconBuilding className="w-4 h-4 text-[#8CC63F]" />
                      <span>{t('landing.advertiserPortalSignIn')}</span>
                    </Button>
                  </div>

                  <p className="text-[11px] font-mono text-center text-slate-500 pt-1">
                    {t('landing.noDepositThreshold')}
                  </p>
                </div>
              )}
            </SpotlightCard>
          </motion.div>
        </div>

        {/* HERO BOTTOM DOCKED SPINNING-COUNTER METRICS STRIP */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.42, ease: EASE_SMOOTH_OUT }}
          className="mt-10 sm:mt-12 rounded-xl bg-[#111113] border border-white/[0.08] px-5 py-6 sm:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center shadow-xl"
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.35, delay: 0, ease: EASE_SMOOTH_OUT }}
            className="space-y-1"
          >
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-400 block">
              {t('landing.statDisbursed')}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono flex items-baseline justify-center gap-1 tabular-nums">
              <SpinningCounter value={250000} decimals={0} suffix="+" rollWhenVisible />
              <span className="text-xs font-sans font-bold text-zinc-300">{t('common.etb')}</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.35, delay: 0.04, ease: EASE_SMOOTH_OUT }}
            className="space-y-1"
          >
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-400 block">
              {t('landing.statRecall')}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono flex justify-center tabular-nums">
              <SpinningCounter value={98.4} decimals={1} suffix="%" rollWhenVisible />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.35, delay: 0.08, ease: EASE_SMOOTH_OUT }}
            className="space-y-1"
          >
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-400 block">
              {t('landing.statTransfer')}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono flex justify-center tabular-nums">
              <SpinningCounter
                value={60}
                decimals={0}
                prefix="< "
                suffix={t('landing.secSuffix')}
                rollWhenVisible
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.35, delay: 0.12, ease: EASE_SMOOTH_OUT }}
            className="space-y-1"
          >
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-400 block">
              {t('landing.statFraud')}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono flex items-center justify-center gap-1.5 tabular-nums">
              <span>0.0%</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400/90 animate-pulse" />
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* ========================================================
          3. STANDARD ARCHITECTURAL 3-STEP FLOW (STEPS 01–03)
          ======================================================== */}
      <section
        id="how-it-works"
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-t border-white/[0.06]"
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.45, ease: EASE_SMOOTH_OUT }}
          className="text-center max-w-2xl mx-auto space-y-2 mb-16"
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400 block">
            {t('landing.transparentEconomics')}
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.02em] leading-tight">
            {t('landing.storyHeadline')}
            <span className="block font-editorial italic font-normal text-[1.12em] text-emerald-400 mt-0.5">
              {t('landing.storyHeadlineItalic')}
            </span>
          </h2>
        </motion.div>

        <div ref={storyRef} className="relative">
          {/* Straight Architectural Vertical Axis Spine Connecting Steps 01 -> 02 -> 03 */}
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute left-1/2 -translate-x-1/2 top-8 bottom-8 w-px bg-white/[0.08] z-0"
          >
            <motion.div
              className="w-full h-full bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-300 origin-top shadow-[0_0_12px_rgba(16,185,129,0.45)]"
              style={{ scaleY: spinePathLength }}
            />
          </div>

          <div className="space-y-14 lg:space-y-20 relative z-10">
            {/* STEP 01 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <motion.div
                initial={{ opacity: 0, x: -14, y: 10 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.45, ease: EASE_SMOOTH_OUT }}
                className="lg:col-span-5"
              >
                <SpotlightCard glowColor="emerald" className="p-6 sm:p-8 shadow-xl">
                  <span className="inline-block lg:hidden font-mono text-xs font-bold text-emerald-400 mb-2">
                    {t('landing.step1Kicker')}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug tracking-tight">
                    {t('landing.step1TitleStart')}{' '}
                    <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                      {t('landing.step1TitleItalic')}
                    </span>
                    .
                  </h3>
                  <p className="mt-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {t('landing.step1Body')}
                  </p>
                </SpotlightCard>
              </motion.div>

              <div className="hidden lg:flex lg:col-span-2 justify-center">
                <motion.div
                  style={{
                    scale: step1Scale,
                    borderColor: step1Border,
                    color: step1Color,
                    boxShadow: step1Shadow,
                  }}
                  className="w-10 h-10 rounded-lg bg-[#111113] border font-mono font-bold text-xs flex items-center justify-center"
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
                  style={{
                    scale: step2Scale,
                    borderColor: step2Border,
                    color: step2Color,
                    boxShadow: step2Shadow,
                  }}
                  className="w-10 h-10 rounded-lg bg-[#111113] border font-mono font-bold text-xs flex items-center justify-center"
                >
                  02
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, x: 14, y: 10 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.45, ease: EASE_SMOOTH_OUT }}
                className="lg:col-span-5 order-1 lg:order-3"
              >
                <SpotlightCard glowColor="emerald" className="p-6 sm:p-8 shadow-xl">
                  <span className="inline-block lg:hidden font-mono text-xs font-bold text-emerald-400 mb-2">
                    {t('landing.step2Kicker')}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug tracking-tight">
                    {t('landing.step2TitleStart')}{' '}
                    <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                      {t('landing.step2TitleItalic')}
                    </span>
                    .
                  </h3>
                  <p className="mt-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {t('landing.step2Body')}
                  </p>
                </SpotlightCard>
              </motion.div>
            </div>

            {/* STEP 03 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <motion.div
                initial={{ opacity: 0, x: -14, y: 10 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.45, ease: EASE_SMOOTH_OUT }}
                className="lg:col-span-5"
              >
                <SpotlightCard glowColor="emerald" className="p-6 sm:p-8 shadow-xl">
                  <span className="inline-block lg:hidden font-mono text-xs font-bold text-emerald-400 mb-2">
                    {t('landing.step3Kicker')}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug tracking-tight">
                    {t('landing.step3TitleStart')}{' '}
                    <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                      {t('landing.step3TitleItalic')}
                    </span>
                    .
                  </h3>
                  <p className="mt-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {t('landing.step3Body')}
                  </p>
                </SpotlightCard>
              </motion.div>

              <div className="hidden lg:flex lg:col-span-2 justify-center">
                <motion.div
                  style={{
                    scale: step3Scale,
                    borderColor: step3Border,
                    color: step3Color,
                    boxShadow: step3Shadow,
                  }}
                  className="w-10 h-10 rounded-lg bg-[#111113] border font-mono font-bold text-xs flex items-center justify-center"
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
          <span className="t-stagger-line font-mono text-[11px] uppercase tracking-[0.18em] text-[#8CC63F]">
            {t('landing.railsEyebrow')}
          </span>
          <h2 className="t-stagger-line t-stagger-line--2 font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.02em]">
            {t('landing.railsTitleStart')}{' '}
            <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400 block sm:inline">
              {t('landing.railsTitleItalic')}
            </span>
          </h2>
          <p className="t-stagger-line t-stagger-line--3 text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            {t('landing.railsSub')}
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
              ? t('landing.railsBtnAdmin')
              : actorRole === 'advertiser'
              ? t('landing.railsBtnAdvertiser')
              : t('landing.railsBtnViewer')}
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
            <span className="t-stagger-line font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400">
              {t('landing.testimonialsEyebrow')}
            </span>
            <h2 className="t-stagger-line t-stagger-line--2 font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.02em]">
              {t('landing.testimonialsTitleStart')}{' '}
              <span className="font-editorial italic font-normal text-[1.06em] text-emerald-400">
                {t('landing.testimonialsTitleItalic')}
              </span>
            </h2>
            <p className="t-stagger-line t-stagger-line--3 text-xs sm:text-sm text-slate-400">
              {t('landing.testimonialsSub')}
            </p>
          </ScrollReveal>

          <SlidingTabs
            tabs={[
              { id: 'all', label: t('landing.tabAllVoices') },
              { id: 'viewer', label: t('landing.tabEarners') },
              { id: 'advertiser', label: t('landing.tabLocalBrands') },
            ]}
            activeId={testimonialFilter}
            onChange={setTestimonialFilter}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.4, ease: EASE_SMOOTH_OUT }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {visibleTestimonials.map((item, idx) => (
              <motion.div
                key={item.name}
                layout
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3, delay: idx * 0.04, ease: EASE_SMOOTH_OUT }}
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
        </motion.div>
      </section>

      {/* ========================================================
          6. FREQUENTLY ASKED QUESTIONS (Framer Motion Smooth Collapse)
          ======================================================== */}
      <section
        id="faq"
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-t border-white/[0.06]"
      >
        <ScrollReveal className="text-center space-y-2 mb-12">
          <span className="t-stagger-line font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400">
            {t('landing.faqEyebrow')}
          </span>
          <h2 className="t-stagger-line t-stagger-line--2 font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.02em]">
            {t('landing.faqTitleStart')}{' '}
            <span className="font-editorial italic font-normal text-[1.06em] text-emerald-400">
              {t('landing.faqTitleItalic')}
            </span>
          </h2>
          <p className="t-stagger-line t-stagger-line--3 text-xs sm:text-sm text-slate-400">
            {t('landing.faqSub')}
          </p>
        </ScrollReveal>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{
                  duration: 0.32,
                  delay: Math.min(idx, 5) * 0.035,
                  ease: EASE_SMOOTH_OUT,
                }}
                data-open={isOpen ? 'true' : 'false'}
                className="t-acc bg-[#111113] border border-white/[0.08] hover:border-white/[0.14] rounded-xl overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between text-sm sm:text-base font-bold text-white hover:text-emerald-400 transition-colors"
                >
                  <span>{faq.q}</span>
                  <span
                    className={`t-acc-chevron shrink-0 ml-3 ${
                      isOpen ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    <IconChevronSym className="w-4 h-4" />
                  </span>
                </button>
                <div className="t-acc-panel">
                  <div className="t-acc-panel-inner">
                    <div className="px-5 pb-5 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-white/[0.06] pt-3">
                      {faq.a}
                    </div>
                  </div>
                </div>
              </motion.div>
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
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.45, ease: EASE_SMOOTH_OUT }}
          className="bg-[#111113] border border-white/[0.1] border-t-2 border-t-emerald-500/60 rounded-xl p-8 sm:p-12 shadow-2xl relative overflow-hidden"
        >
          <div className="max-w-2xl mx-auto space-y-4">
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-[-0.025em] leading-[1.08]">
              {actorRole === 'advertiser' ? (
                <>
                  {t('landing.ctaAdvertiserStart')}{' '}
                  <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                    {t('landing.ctaAdvertiserItalic')}
                  </span>
                </>
              ) : actorRole === 'admin' ? (
                <>
                  {t('landing.ctaAdminStart')}{' '}
                  <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                    {t('landing.ctaAdminItalic')}
                  </span>
                </>
              ) : actorRole === 'viewer' ? (
                <>
                  {t('landing.ctaViewerStart')}{' '}
                  <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                    {t('landing.ctaViewerItalic')}
                  </span>
                </>
              ) : (
                <>
                  {t('landing.ctaGuestStart')}{' '}
                  <span className="font-editorial italic font-normal text-[1.08em] text-emerald-400">
                    {t('landing.ctaGuestItalic')}
                  </span>
                </>
              )}
            </h2>
            <p className="text-sm sm:text-base text-zinc-300 font-amharic font-medium">
              {t('landing.ctaAmharicLine')}
            </p>
            <p className="text-xs sm:text-sm text-zinc-400">
              {isAuthenticated
                ? t('landing.ctaSignedInSub', {
                    name: user?.name || actorRoleTitle,
                    portal: actorPortalLabel,
                  })
                : t('landing.ctaGuestSub')}
            </p>
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              {isAuthenticated ? (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => navigate(actorHomeRoute)}
                    className="w-full sm:w-auto font-bold text-sm px-8 py-3 bg-emerald-500 text-slate-950 hover:bg-emerald-400 rounded-lg shadow-lg"
                  >
                    {t('landing.openPortal', { portal: actorPortalLabel })}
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
                    className="w-full sm:w-auto font-bold text-sm px-7 py-3 bg-[#09090b] text-white border-white/[0.12] hover:bg-white/[0.06] rounded-lg"
                  >
                    {actorRole === 'admin'
                      ? t('landing.disbursementQueueBtn')
                      : actorRole === 'viewer'
                      ? t('landing.cashoutShopBtn')
                      : t('landing.accountSettings')}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => navigate('/register')}
                    className="w-full sm:w-auto font-bold text-sm px-8 py-3 bg-emerald-500 text-slate-950 hover:bg-emerald-400 rounded-lg shadow-lg"
                  >
                    {t('landing.createFreeAccount')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => navigate('/login')}
                    className="w-full sm:w-auto font-bold text-sm px-7 py-3 bg-[#09090b] text-white border-white/[0.12] hover:bg-white/[0.06] rounded-lg"
                  >
                    {t('common.signIn')}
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
                {t('landing.footerAbout')}
              </p>

              <div className="pt-1 space-y-1.5 text-xs text-slate-400 font-mono">
                <p className="text-slate-300">{t('landing.footerAddress')}</p>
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
                {t('landing.footerPlatform')}
              </h3>
              <ul className="space-y-2.5 text-xs font-medium text-slate-300">
                <li>
                  <a href="#how-it-works" className="hover:text-emerald-400 transition-colors">
                    {t('landing.howItWorks')}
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
                        {t('landing.viewerSignUp')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        {t('landing.advertiserSignIn')}
                      </button>
                    </li>
                    <li>
                      <a href="#payouts" className="hover:text-emerald-400 transition-colors">
                        {t('landing.settlementRailsLink')}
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
                        {t('common.portals.viewer')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/wallet')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        {t('landing.cashoutShopBtn')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/settings')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        {t('nav.accountSettings')}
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
                        {t('common.portals.advertiser')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/settings')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        {t('landing.accountSettings')}
                      </button>
                    </li>
                    <li>
                      <a href="#contact" className="hover:text-emerald-400 transition-colors">
                        {t('landing.brandSupportLink')}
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
                        {t('common.portals.admin')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/admin/payouts')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        {t('landing.disbursementQueueBtn')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate('/advertiser')}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        {t('nav.campaignOversight')}
                      </button>
                    </li>
                  </>
                )}
              </ul>
            </div>

            {/* Resources & Trust */}
            <div className="lg:col-span-2 space-y-3.5">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                {t('landing.footerResources')}
              </h3>
              <ul className="space-y-2.5 text-xs font-medium text-slate-300">
                <li>
                  <a href="#payouts" className="hover:text-emerald-400 transition-colors">
                    {t('landing.ethiopianRails')}
                  </a>
                </li>
                <li>
                  <a href="#testimonials" className="hover:text-emerald-400 transition-colors">
                    {t('landing.communityReviewsLink')}
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-emerald-400 transition-colors">
                    {t('landing.faqRulesLink')}
                  </a>
                </li>
                <li>
                  <a href="#contact" className="hover:text-emerald-400 transition-colors">
                    {t('landing.contactSupportLink')}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/terms')}
                    className="hover:text-emerald-400 transition-colors"
                  >
                    {t('landing.termsLink')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/privacy')}
                    className="hover:text-emerald-400 transition-colors"
                  >
                    {t('landing.privacyLink')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/anti-fraud')}
                    className="hover:text-emerald-400 transition-colors"
                  >
                    {t('landing.antiFraudLink')}
                  </button>
                </li>
              </ul>
            </div>

            {/* Direct Domestic Settlement Rails */}
            <div className="lg:col-span-3 space-y-3.5">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                {t('landing.footerSettlement')}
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
                        loading="lazy"
                        decoding="async"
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
                {t('landing.footerSettlementNote')}
              </p>
            </div>
          </div>

          {/* Bottom Utility Bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                {t('landing.footerCopyright', { year: new Date().getFullYear() })}
              </span>
              <span className="hidden sm:inline text-slate-700">|</span>
              <span className="font-mono">{t('landing.footerLedgerTag')}</span>
            </div>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="font-mono text-slate-400 hover:text-emerald-400 transition-colors"
            >
              {t('landing.backToTop')}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
