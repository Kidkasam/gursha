import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/modules/auth-identity';
import {
  Button,
  SpotlightCard,
  SlidingTabs,
  SpinningCounter,
  LearnMoreButton,
  ScrollReveal,
  EthiopianRailMatrix,
  ContactUsSection,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [heroPhone, setHeroPhone] = useState('');
  const [heroShown, setHeroShown] = useState(false);
  const [testimonialFilter, setTestimonialFilter] = useState('all');

  useEffect(() => {
    const raf = requestAnimationFrame(() => setHeroShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);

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
    <div className="min-h-screen bg-[#080a0f] text-slate-100 font-sans selection:bg-emerald-500 selection:text-white relative overflow-x-hidden">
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
          {/* Brand Logo */}
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-[#0066B3] via-emerald-500 to-[#8CC63F] flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 transition-transform group-hover:scale-105">
              <span className="text-xl sm:text-2xl font-black font-amharic">ጉ</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center">
                Gursha<span className="text-emerald-400">.</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium -mt-1 font-amharic">
                የኢትዮጵያ የተረጋገጠ የቪዲዮ ሽልማት
              </span>
            </div>
          </div>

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
                  Welcome back, <strong className="text-white">{user?.name || 'Viewer'}</strong>
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(user?.role === 'advertiser' ? '/advertiser' : '/feed')}
                  className="font-bold text-xs shadow-md shadow-emerald-600/25"
                >
                  Go to {user?.role === 'advertiser' ? 'Portal' : 'Feed'} →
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
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-white/[0.08] bg-[#080a0f]/95 px-5 py-4 space-y-3 animate-fade-in">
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
                  onClick={() => navigate(user?.role === 'advertiser' ? '/advertiser' : '/feed')}
                  className="w-full font-bold text-xs"
                >
                  Open {user?.role === 'advertiser' ? 'Advertiser Portal' : 'Rewarded Feed'} →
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
        )}
      </header>

      {/* ========================================================
          2. 3-COLUMN AUTHENTIC HERO SECTION + DOCKED METRICS BAR
          ======================================================== */}
      <section className="relative pt-8 pb-14 sm:pt-14 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-5 items-center">
          {/* LEFT: Copy, Staggered Title, Rating Strip */}
          <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <span className="font-amharic">የኢትዮጵያ #1 የቪዲዮ ሽልማት</span>
              <span className="text-emerald-500/40">|</span>
              <span className="text-slate-300">Telebirr &amp; CBE Birr</span>
            </div>

            {/* transitions.dev 18-texts-reveal */}
            <div className={`t-stagger space-y-3 ${heroShown ? 'is-shown' : ''}`}>
              <h1 className="t-stagger-line text-4xl sm:text-5xl xl:text-[52px] font-black text-white tracking-tight leading-[1.06]">
                Earn real ETB for{' '}
                <span className="bg-gradient-to-r from-emerald-400 via-[#8CC63F] to-teal-300 bg-clip-text text-transparent">
                  verified attention.
                </span>
              </h1>
              <p className="t-stagger-line t-stagger-line--2 text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg mx-auto lg:mx-0">
                Watch 15–60 second Ethiopian brand quests, pass one fast recall question, and withdraw directly to <strong className="text-white">Telebirr</strong>, <strong className="text-white">CBE Birr</strong>, or <strong className="text-white">Ethio Airtime</strong>.
              </p>
              <p className="t-stagger-line t-stagger-line--3 text-xs sm:text-sm font-bold font-amharic text-amber-200/85">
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
              <span className="text-xs font-bold text-white">4.9 / 5</span>
              <span className="text-xs text-slate-400">Trusted across Addis, Adama &amp; Hawassa</span>
            </div>

            <div className="pt-1 flex justify-center lg:justify-start">
              <LearnMoreButton onClick={() => scrollToSection('how-it-works')}>
                See how brands fund rewards
              </LearnMoreButton>
            </div>
          </div>

          {/* CENTER: Studio Editorial Ethiopian Viewer + Floating Brand Cards */}
          <div className="lg:col-span-3 relative flex items-center justify-center py-2">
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
              <div className="absolute top-6 -right-3 sm:-right-4 z-20 animate-float-slow">
                <div className="px-3 py-1.5 rounded-xl bg-[#0e121b]/95 border border-emerald-500/40 shadow-2xl flex items-center gap-2 backdrop-blur-md transition-transform duration-300 hover:scale-105">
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
              </div>

              {/* Floating Authentic Telebirr Chip (Bottom Left) */}
              <div className="absolute bottom-14 -left-3 sm:-left-5 z-20 animate-float-delayed">
                <div className="px-3 py-2 rounded-xl bg-gradient-to-br from-[#005A9C] to-[#0072BC] border border-[#8CC63F]/60 shadow-2xl flex items-center gap-2 -rotate-6 transition-transform duration-300 hover:rotate-0 hover:scale-105">
                  <div className="scale-75 -m-1">{telebirrRail.mark}</div>
                  <div className="leading-tight pr-1">
                    <span className="text-[11px] font-black text-white block">Telebirr</span>
                    <span className="text-[9px] font-amharic font-bold text-[#B8EA6C] block">
                      ቴሌብር
                    </span>
                  </div>
                </div>
              </div>

              {/* Floating Authentic CBE Birr Chip (Bottom Right) */}
              <div className="absolute bottom-6 -right-2 sm:-right-4 z-20 animate-float-slow">
                <div className="px-3 py-2 rounded-xl bg-gradient-to-br from-[#4A1259] to-[#6D1B7B] border border-[#D4AF37]/55 shadow-2xl flex items-center gap-2 rotate-6 transition-transform duration-300 hover:rotate-0 hover:scale-105">
                  <div className="scale-75 -m-1">{cbeRail.mark}</div>
                  <div className="leading-tight pr-1">
                    <span className="text-[11px] font-black text-white block">CBE Birr</span>
                    <span className="text-[9px] font-amharic font-bold text-[#F3D878] block">
                      ንግድ ባንክ
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Functional Quick-Start Card */}
          <div className="lg:col-span-4">
            <SpotlightCard glowColor="emerald" className="p-6 shadow-2xl backdrop-blur-xl">
              <div className="space-y-4">
                <div className="space-y-1 text-center sm:text-left">
                  <h2 className="text-lg font-black text-white tracking-tight">
                    Start Earning <span className="text-emerald-400">Free</span>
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

                <p className="text-[11px] text-center text-slate-500 pt-1">
                  No deposit required · 100 ETB cashout threshold
                </p>
              </div>
            </SpotlightCard>
          </div>
        </div>

        {/* HERO BOTTOM DOCKED SPINNING-COUNTER METRICS STRIP (Preserved!) */}
        <div className="mt-10 sm:mt-12 rounded-2xl bg-[#0e121b]/90 border border-white/[0.08] px-5 py-6 sm:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center shadow-2xl">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Total ETB Disbursed
            </span>
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono flex items-baseline justify-center gap-1">
              <SpinningCounter value={250000} decimals={0} suffix="+" rollOnMount />
              <span className="text-xs font-sans font-bold text-emerald-200">ETB</span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Comprehension Recall
            </span>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono flex justify-center">
              <SpinningCounter value={98.4} decimals={1} suffix="%" rollOnMount />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Telebirr Transfer Time
            </span>
            <div className="text-2xl sm:text-3xl font-black text-[#B8EA6C] font-mono flex justify-center">
              <SpinningCounter value={60} decimals={0} prefix="< " suffix=" Sec" rollOnMount />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Bot &amp; Skip Fraud
            </span>
            <div className="text-2xl sm:text-3xl font-black text-cyan-300 font-mono">0.0%</div>
          </div>
        </div>
      </section>

      {/* ========================================================
          3. HONEST CURVED-PATH STORY (STEPS 01–03 WITH ANIMATIONS)
          ======================================================== */}
      <section
        id="how-it-works"
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-t border-white/[0.06]"
      >
        <ScrollReveal className="text-center max-w-2xl mx-auto space-y-2 mb-16">
          <span className="t-stagger-line text-[11px] font-bold uppercase tracking-widest text-emerald-400">
            Transparent Economics
          </span>
          <h2 className="t-stagger-line t-stagger-line--2 text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
            Why do brands pay viewers?
            <span className="block text-emerald-400 mt-1">Here is the honest model.</span>
          </h2>
        </ScrollReveal>

        <div className="relative">
          {/* Animated Flowing Sinuous SVG Spine Connecting Steps 01 -> 02 -> 03 */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 900"
            preserveAspectRatio="none"
            className="hidden lg:block pointer-events-none absolute left-1/2 -translate-x-1/2 top-8 bottom-8 w-28 h-[calc(100%-4rem)] z-0"
          >
            <defs>
              <linearGradient id="gurshaCurveGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0066B3" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#10B981" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#8CC63F" stopOpacity="0.65" />
              </linearGradient>
            </defs>
            <path
              d="M60 20 C 16 170, 104 300, 60 450 C 16 600, 104 730, 60 880"
              fill="none"
              stroke="url(#gurshaCurveGrad)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M60 20 C 16 170, 104 300, 60 450 C 16 600, 104 730, 60 880"
              fill="none"
              stroke="#6ee7b7"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="10 14"
              className="animate-flow-dash"
            />
          </svg>

          <div className="space-y-16 lg:space-y-24 relative z-10">
            {/* STEP 01 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <ScrollReveal className="lg:col-span-5">
                <SpotlightCard glowColor="emerald" className="p-6 sm:p-8 shadow-xl">
                  <span className="inline-block lg:hidden font-mono text-xs font-black text-emerald-400 mb-2">
                    01 / BRAND BUDGETS
                  </span>
                  <h3 className="t-stagger-line text-xl sm:text-2xl font-black text-white leading-snug">
                    Brands route ad spend directly to{' '}
                    <span className="text-emerald-400">your attention</span>.
                  </h3>
                  <p className="t-stagger-line t-stagger-line--2 mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Ethiopian companies spend large budgets on banner ads people skip in two seconds. On Gursha, they fund verified quests directly—so their marketing Birr pays the people who actually watch.
                  </p>
                </SpotlightCard>
              </ScrollReveal>

              <div className="hidden lg:flex lg:col-span-2 justify-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500 text-slate-950 font-mono font-black text-sm flex items-center justify-center ring-8 ring-[#080a0f] shadow-[0_0_25px_rgba(16,185,129,0.45)] transition-transform duration-300 hover:scale-110">
                  01
                </div>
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
                <div className="w-12 h-12 rounded-full bg-[#0066B3] text-white font-mono font-black text-sm flex items-center justify-center ring-8 ring-[#080a0f] border border-[#8CC63F]/60 shadow-[0_0_25px_rgba(0,102,179,0.45)] transition-transform duration-300 hover:scale-110">
                  02
                </div>
              </div>

              <ScrollReveal className="lg:col-span-5 order-1 lg:order-3">
                <SpotlightCard glowColor="cyan" className="p-6 sm:p-8 shadow-xl">
                  <span className="inline-block lg:hidden font-mono text-xs font-black text-cyan-300 mb-2">
                    02 / CITY &amp; PROOF MATCH
                  </span>
                  <h3 className="t-stagger-line text-xl sm:text-2xl font-black text-white leading-snug">
                    We match local campaigns and{' '}
                    <span className="text-[#8CC63F]">verify recall in 15s</span>.
                  </h3>
                  <p className="t-stagger-line t-stagger-line--2 mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Stream promos tailored to Addis Ababa, Hawassa, Adama, or Bahir Dar. Stay on the active tab, answer one quick comprehension question, and lock in real attention without bots or click farms.
                  </p>
                </SpotlightCard>
              </ScrollReveal>
            </div>

            {/* STEP 03 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <ScrollReveal className="lg:col-span-5">
                <SpotlightCard glowColor="amber" className="p-6 sm:p-8 shadow-xl">
                  <span className="inline-block lg:hidden font-mono text-xs font-black text-amber-300 mb-2">
                    03 / INSTANT BIRR CASHOUT
                  </span>
                  <h3 className="t-stagger-line text-xl sm:text-2xl font-black text-white leading-snug">
                    Real everyday Birr,{' '}
                    <span className="text-[#D4AF37]">settled straight home</span>.
                  </h3>
                  <p className="t-stagger-line t-stagger-line--2 mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    No overnight wealth claims—just honest extra ETB for weekly mobile data, buna, or transport. Once your ledger reaches 100 ETB, withdraw directly to Telebirr, CBE Birr, or airtime with zero fees.
                  </p>
                </SpotlightCard>
              </ScrollReveal>

              <div className="hidden lg:flex lg:col-span-2 justify-center">
                <div className="w-12 h-12 rounded-full bg-[#6D1B7B] text-[#F3D878] font-mono font-black text-sm flex items-center justify-center ring-8 ring-[#080a0f] border border-[#D4AF37]/60 shadow-[0_0_25px_rgba(109,27,123,0.45)] transition-transform duration-300 hover:scale-110">
                  03
                </div>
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
          <span className="t-stagger-line text-[11px] font-bold uppercase tracking-widest text-[#8CC63F]">
            Authentic Ethiopian Rails
          </span>
          <h2 className="t-stagger-line t-stagger-line--2 text-3xl sm:text-4xl font-black text-white tracking-tight">
            Rewards, your way.{' '}
            <span className="text-emerald-400 block sm:inline">
              Pick local wallets &amp; banks.
            </span>
          </h2>
          <p className="t-stagger-line t-stagger-line--3 text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Live domestic disbursement rails cycling continuously—hover any card for settlement speed.
          </p>
        </ScrollReveal>

        <div className="max-w-7xl mx-auto px-2 sm:px-6">
          <EthiopianRailMatrix />
        </div>

        <div className="mt-8 flex justify-center">
          <LearnMoreButton onClick={() => navigate(isAuthenticated ? '/wallet' : '/register')}>
            Open Cashout Shop &amp; 3D Payout Cards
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
            <span className="t-stagger-line text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              Verified Community Voices
            </span>
            <h2 className="t-stagger-line t-stagger-line--2 text-3xl sm:text-4xl font-black text-white tracking-tight">
              From Addis to Hawassa.
            </h2>
            <p className="t-stagger-line t-stagger-line--3 text-xs sm:text-sm text-slate-400">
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

        <ScrollReveal replayKey={testimonialFilter}>
          <div className="t-stagger-line grid grid-cols-1 md:grid-cols-3 gap-6">
            {visibleTestimonials.map((item) => (
              <SpotlightCard
                key={item.name}
                glowColor={item.role === 'advertiser' ? 'purple' : 'emerald'}
                className="p-6 flex flex-col justify-between gap-5 transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-emerald-400">
                      {[0, 1, 2, 3, 4].map((s) => (
                        <svg key={s} viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
                          <path d="M8 1.5l1.95 4.1 4.55.62-3.32 3.18.81 4.52L8 11.74l-3.99 2.18.81-4.52L1.5 6.22l4.55-.62L8 1.5z" />
                        </svg>
                      ))}
                    </div>
                    <span
                      className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${item.proofStyle}`}
                    >
                      {item.proof}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-white/[0.06] flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-xs font-black text-white shrink-0">
                    {item.name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-white truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {item.roleLabel} · {item.city}
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* ========================================================
          6. FREQUENTLY ASKED QUESTIONS (transitions.dev 21-accordion)
          ======================================================== */}
      <section
        id="faq"
        className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-t border-white/[0.06]"
      >
        <ScrollReveal className="text-center space-y-2 mb-12">
          <span className="t-stagger-line text-xs font-bold uppercase tracking-widest text-emerald-400">
            Got Questions?
          </span>
          <h2 className="t-stagger-line t-stagger-line--2 text-3xl sm:text-4xl font-black text-white tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="t-stagger-line t-stagger-line--3 text-sm text-slate-400">
            Clear answers about ETB rewards, local cashout rules, and verification.
          </p>
        </ScrollReveal>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                data-open={isOpen ? 'true' : 'false'}
                className="t-acc bg-[#0e121b] border border-white/[0.07] hover:border-white/[0.14] rounded-2xl overflow-hidden transition-colors"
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
        <div className="bg-gradient-to-r from-[#064E3B] via-[#0F3F2E] to-[#0e121b] border border-emerald-500/30 rounded-3xl p-8 sm:p-14 shadow-2xl relative overflow-hidden">
          <div className="max-w-2xl mx-auto space-y-4">
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              Ready to Start Earning Real ETB?
            </h2>
            <p className="text-sm sm:text-base text-emerald-100/90 font-amharic font-medium">
              አሁኑኑ ይመዝገቡ፣ ማስታወቂያዎችን በመመልከት በየቀኑ በቴሌብር ተጨማሪ ገቢ ያግኙ።
            </p>
            <p className="text-xs sm:text-sm text-slate-300">
              Create your free Gursha account in less than 30 seconds. No deposit required.
            </p>
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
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
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          9. COMPACT FOOTER
          ======================================================== */}
      <footer className="border-t border-white/[0.06] bg-[#080a0f] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#0066B3] via-emerald-500 to-[#8CC63F] flex items-center justify-center text-white font-black font-amharic text-xs">
                ጉ
              </div>
              <span className="text-lg font-black text-white">Gursha.</span>
            </div>
            <p className="text-xs text-slate-400">
              Verified video rewards paid in ETB via Telebirr &amp; CBE Birr.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-400"
          >
            <a href="#how-it-works" className="hover:text-emerald-400 transition">
              How It Works
            </a>
            <button
              type="button"
              onClick={() => navigate('/feed')}
              className="hover:text-emerald-400 transition"
            >
              Ad Feed
            </button>
            <button
              type="button"
              onClick={() => navigate('/wallet')}
              className="hover:text-emerald-400 transition"
            >
              Wallet
            </button>
            <a href="#faq" className="hover:text-emerald-400 transition">
              FAQ
            </a>
            <a href="#contact" className="hover:text-emerald-400 transition">
              Contact
            </a>
          </nav>
        </div>

        <div className="max-w-7xl mx-auto mt-6 pt-5 border-t border-white/[0.05] flex flex-col sm:flex-row items-start sm:items-center justify-between text-[11px] text-slate-500 gap-2">
          <span>
            &copy; {new Date().getFullYear()} Gursha Technologies PLC &middot; Addis Ababa, Ethiopia
          </span>
          <a href="mailto:support@gursha.et" className="hover:text-slate-300 transition">
            support@gursha.et
          </a>
        </div>
      </footer>
    </div>
  );
}
