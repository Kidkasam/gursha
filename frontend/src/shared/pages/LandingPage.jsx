import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/modules/auth-identity';
import {
  Button,
  IconPlay,
  IconShieldCheck,
  IconWallet,
  IconCheck,
  IconSparkles,
  IconZap,
  IconClock,
  IconChevronDown,
  IconBuilding,
  IconSmartphone,
} from '@/shared/ui';

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Interactive Quiz Demo State
  const [quizDemoAnswered, setQuizDemoAnswered] = useState(false);
  const [quizDemoFeedback, setQuizDemoFeedback] = useState(null);

  const handleDemoAnswer = (choice) => {
    setQuizDemoAnswered(true);
    if (choice === 'Telebirr SuperApp') {
      setQuizDemoFeedback({
        success: true,
        text: '🎉 Correct! That is 100% verified attention. +2.50 ETB credited!',
      });
    } else {
      setQuizDemoFeedback({
        success: false,
        text: 'Incorrect. The ad featured Telebirr SuperApp! Try again.',
      });
    }
  };

  const handleDemoReset = () => {
    setQuizDemoAnswered(false);
    setQuizDemoFeedback(null);
  };

  const faqs = [
    {
      q: 'How much can I earn by watching videos on Gursha?',
      a: 'Viewers earn between 2.00 ETB and 5.00 ETB for each verified video view, depending on the campaign duration (15s, 30s, or 60s) and advertiser budget. Your balance is credited to your Ledger Wallet immediately upon passing the 15-second recall check.',
    },
    {
      q: 'How and when can I cash out my earnings?',
      a: 'The minimum cashout threshold is 100 ETB. Once your ledger balance reaches 100 ETB, you can request an instant withdrawal directly to your registered Telebirr or CBE Birr account. Disbursements are processed automatically or within 15 minutes by our automated payout engine.',
    },
    {
      q: 'Why is there a 15-second attention check quiz after each video?',
      a: 'Gursha is built on Proof-of-Attention. Unlike YouTube or Facebook ads where users click skip or look away, Gursha guarantees Ethiopian advertisers 100% attentive human viewership. The short question ensures genuine brand recall and protects the reward pool from automated bot farms.',
    },
    {
      q: 'Can I open multiple tabs or let videos play in the background?',
      a: 'No. Gursha features strict client and server-side anti-fraud telemetry: videos auto-pause if you switch browser tabs, seek-skipping is blocked, and concurrent multi-tab viewing triggers an active session lock. Only genuine, focused viewing qualifies for rewards.',
    },
    {
      q: 'How do businesses and brands advertise on Gursha?',
      a: 'Businesses can sign up with an Advertiser account, launch campaigns in minutes with target Ethiopian cities (Addis Ababa, Hawassa, Adama, Dire Dawa, Bahir Dar, Mekelle), set custom recall questions, and fund their escrow reserve via Chapa with Telebirr or CBE Birr.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-white relative overflow-x-hidden">
      {/* Background ambient decorative glows */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[550px] bg-gradient-to-b from-emerald-600/15 via-teal-600/10 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed -bottom-40 -right-40 w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* ========================================================
          1. STICKY GLASSMORPHISM TOP NAVIGATION
          ======================================================== */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-950/80 border-b border-slate-800/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 transition-transform group-hover:scale-105">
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
            <a href="#for-viewers" className="hover:text-emerald-400 transition">
              For Viewers
            </a>
            <a href="#for-advertisers" className="hover:text-emerald-400 transition">
              For Advertisers
            </a>
            <a href="#payouts" className="hover:text-emerald-400 transition">
              Payouts
            </a>
            <a href="#faq" className="hover:text-emerald-400 transition">
              FAQ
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
                  className="font-bold text-xs shadow-md shadow-emerald-600/30"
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
                  className="font-bold text-xs bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/register')}
                  className="font-bold text-xs shadow-md shadow-emerald-600/25 bg-emerald-600 hover:bg-emerald-500 text-white"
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
          <div className="md:hidden border-b border-slate-800 bg-slate-950/95 px-5 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5 text-sm font-semibold text-slate-300">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="hover:text-emerald-400 py-1"
              >
                How It Works
              </a>
              <a
                href="#for-viewers"
                onClick={() => setMobileMenuOpen(false)}
                className="hover:text-emerald-400 py-1"
              >
                For Viewers
              </a>
              <a
                href="#for-advertisers"
                onClick={() => setMobileMenuOpen(false)}
                className="hover:text-emerald-400 py-1"
              >
                For Advertisers
              </a>
              <a
                href="#payouts"
                onClick={() => setMobileMenuOpen(false)}
                className="hover:text-emerald-400 py-1"
              >
                Payouts
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="hover:text-emerald-400 py-1"
              >
                FAQ
              </a>
            </div>
            <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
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
                    className="w-full font-bold text-xs bg-slate-900 border-slate-700 text-slate-200"
                  >
                    Sign In
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => navigate('/register')}
                    className="w-full font-bold text-xs bg-emerald-600 hover:bg-emerald-500"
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
          2. HERO SECTION
          ======================================================== */}
      <section className="relative pt-10 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        {/* Ethiopian Pill Badge */}
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 text-xs sm:text-sm font-semibold mb-6 shadow-sm shadow-emerald-900/30 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-amharic text-emerald-300">የኢትዮጵያ #1 የተረጋገጠ የቪዲዮ ሽልማት ፕላትፎርም</span>
          <span className="text-slate-500 hidden sm:inline">&bull;</span>
          <span className="hidden sm:inline text-slate-300">Telebirr & CBE Birr Supported</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight max-w-5xl mx-auto leading-[1.1] sm:leading-[1.1]">
          Turn Genuine Attention Into{' '}
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
            Instant ETB.
          </span>
        </h1>

        {/* Amharic Subtitle */}
        <p className="mt-4 text-base sm:text-xl font-bold font-amharic text-amber-200/90 max-w-3xl mx-auto">
          ማስታወቂያዎችን በጥሞና ይመልከቱ፣ አጭር ጥያቄ ይመልሱ፣ በቴሌብር እና በሲቢኢ ብር ወዲያውኑ ገንዘብዎን ያግኙ።
        </p>

        {/* English Detailed Subtitle */}
        <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Ethiopian viewers earn up to <strong className="text-white">5.00 ETB per video</strong>. Top brands receive 100% human-verified, anti-skip views with guaranteed brand comprehension.
        </p>

        {/* Primary Call to Action Buttons */}
        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md mx-auto">
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate('/register')}
            className="w-full sm:w-auto font-black text-sm px-8 py-3.5 shadow-xl shadow-emerald-600/30 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl flex items-center justify-center gap-2"
          >
            <IconSparkles className="w-5 h-5" />
            <span>Start Watching & Earning</span>
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={() => navigate('/login')}
            className="w-full sm:w-auto font-bold text-sm px-7 py-3.5 bg-slate-900/90 hover:bg-slate-800 text-slate-200 border-slate-700/80 rounded-2xl flex items-center justify-center gap-2"
          >
            <IconBuilding className="w-5 h-5 text-emerald-400" />
            <span>For Advertisers</span>
          </Button>
        </div>

        {/* Trust Badges Strip */}
        <div className="mt-10 sm:mt-12 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs font-semibold text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>Instant Telebirr Payouts</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-400" />
            <span>CBE Birr Supported</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Min 100 ETB Cashout Gate</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>15s Anti-Cheat Proof</span>
          </div>
        </div>
      </section>

      {/* ========================================================
          3. REAL-TIME PLATFORM METRICS COUNTER BAR
          ======================================================== */}
      <section className="border-y border-slate-800/80 bg-slate-900/50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 text-center">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total ETB Disbursed
              </span>
              <div className="text-2xl sm:text-4xl font-black text-emerald-400 font-mono">
                250,000+ <span className="text-sm font-sans font-bold text-emerald-200">ETB</span>
              </div>
              <p className="text-[11px] text-slate-400">Paid directly to Ethiopian viewers</p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Comprehension Recall
              </span>
              <div className="text-2xl sm:text-4xl font-black text-white font-mono">
                98.4%
              </div>
              <p className="text-[11px] text-slate-400">Verified 15s quiz pass rate</p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Disbursement Speed
              </span>
              <div className="text-2xl sm:text-4xl font-black text-amber-400 font-mono">
                &lt; 60 Sec
              </div>
              <p className="text-[11px] text-slate-400">Average Telebirr transfer time</p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Bot / Fraud Rate
              </span>
              <div className="text-2xl sm:text-4xl font-black text-cyan-400 font-mono">
                0.0%
              </div>
              <p className="text-[11px] text-slate-400">Cloudflare Turnstile + Telemetry</p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          4. HOW IT WORKS (3 SIMPLE STEPS FOR VIEWERS)
          ======================================================== */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-14">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            Simple 3-Step Process
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            How Gursha Works
          </h2>
          <p className="text-sm text-slate-400">
            No complicated tasks or hidden catches. Just watch real brand video ads, answer a quick comprehension check, and collect your Birr.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {/* Step 1 */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-emerald-500/50 transition-all shadow-lg group">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-black text-xl border border-emerald-500/20 group-hover:scale-110 transition-transform">
              1
            </div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>Watch Verified Ads</span>
              <IconPlay className="w-4 h-4 text-emerald-400" />
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Browse the live feed of sponsored videos from Ethiopian companies (15s to 60s). Watch with full attention without switching tabs or fast-forwarding.
            </p>
            <div className="pt-2 text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
              <IconCheck className="w-3.5 h-3.5" />
              <span>Full HD Video Streaming</span>
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-emerald-500/50 transition-all shadow-lg group">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center font-black text-xl border border-amber-500/20 group-hover:scale-110 transition-transform">
              2
            </div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>15s Attention Quiz</span>
              <IconShieldCheck className="w-4 h-4 text-amber-400" />
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Once the video ends, a 15-second recall question confirms you were watching attentively. Simple multiple-choice questions verify your attention.
            </p>
            <div className="pt-2 text-xs font-semibold text-amber-400 flex items-center gap-1.5">
              <IconCheck className="w-3.5 h-3.5" />
              <span>Anti-bot Proof-of-Attention</span>
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-emerald-500/50 transition-all shadow-lg group">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center font-black text-xl border border-teal-500/20 group-hover:scale-110 transition-transform">
              3
            </div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>Telebirr Cashout</span>
              <IconWallet className="w-4 h-4 text-teal-400" />
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Earnings accumulate in your digital Ledger Wallet in real-time. Reach 100 ETB and withdraw straight to Telebirr or CBE Birr in under 60 seconds.
            </p>
            <div className="pt-2 text-xs font-semibold text-teal-400 flex items-center gap-1.5">
              <IconCheck className="w-3.5 h-3.5" />
              <span>100 ETB Minimum Cashout</span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          5. INTERACTIVE ATTENTION DEMO SIMULATOR
          ======================================================== */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <div className="bg-gradient-to-br from-slate-900 via-emerald-950/40 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
          {/* Subtle glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-xl mx-auto text-center space-y-3 mb-8">
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20">
              Try The Live Experience
            </span>
            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Interactive Attention Check Simulator
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              Test how quick and rewarding it is to complete a Gursha attention verification:
            </p>
          </div>

          {/* Mock Video Container */}
          <div className="bg-slate-950 rounded-2xl border border-slate-800 p-5 space-y-4 max-w-lg mx-auto shadow-inner">
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-850 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-white">Ethio Telecom 5G Ultra Promo</span>
              </div>
              <span className="text-emerald-400 font-mono font-bold">+2.50 ETB</span>
            </div>

            {/* Video Player Mockup */}
            <div className="relative aspect-video rounded-xl bg-slate-900 overflow-hidden flex flex-col justify-between p-4 border border-slate-800">
              <div className="flex justify-between items-center text-[10px] text-slate-400">
                <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-300 font-medium">
                  30s Brand Video
                </span>
                <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                  <IconShieldCheck className="w-3.5 h-3.5" /> Tab Active
                </span>
              </div>

              <div className="text-center space-y-1">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40">
                  <IconPlay className="w-6 h-6 fill-current" />
                </div>
                <p className="text-xs text-slate-200 font-bold">
                  &ldquo;Seamless payments powered by Telebirr SuperApp&rdquo;
                </p>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 w-full animate-pulse" />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0:30 / 0:30</span>
                  <span className="text-emerald-400 font-bold">Video Completed ✓</span>
                </div>
              </div>
            </div>

            {/* Quiz Question Box */}
            <div className="bg-slate-900/90 rounded-xl p-4 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                  <IconClock className="w-3 h-3" /> 15s Attention Check
                </span>
                <span className="text-[10px] font-mono text-slate-400">Question 1 of 1</span>
              </div>
              <p className="text-xs font-bold text-white">
                What domestic mobile payment service was featured in the video?
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                {['Telebirr SuperApp', 'Cash Payment', 'Foreign Bank', 'Paper Check'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={quizDemoAnswered}
                    onClick={() => handleDemoAnswer(opt)}
                    className="py-2 px-3 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-emerald-600 hover:border-emerald-500 hover:text-white text-slate-200 transition text-left truncate disabled:cursor-not-allowed"
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {/* Feedback toast */}
              {quizDemoFeedback && (
                <div
                  className={`p-3 rounded-lg text-xs font-bold flex items-center justify-between ${
                    quizDemoFeedback.success
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/50'
                      : 'bg-red-950/80 text-red-300 border border-red-500/50'
                  }`}
                >
                  <span>{quizDemoFeedback.text}</span>
                  <button
                    type="button"
                    onClick={handleDemoReset}
                    className="underline text-[10px] ml-2 text-white hover:text-slate-200"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          6. FOR ADVERTISERS & LOCAL BRANDS
          ======================================================== */}
      <section id="for-advertisers" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-slate-850">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <span>Advertiser Enterprise Suite</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              Stop Paying For Skipped Ads and Ghost Clicks.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Traditional social media and video ads suffer from 80%+ skip rates, silent tab muting, and click fraud. Gursha guarantees <strong className="text-white">100% video completion</strong> with verified proof-of-attention before any advertiser ETB is deducted.
            </p>

            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <IconCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Guaranteed Cost-Per-Verified-View (CPV)</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    You only pay when a real human finishes 100% of your video and correctly answers your custom brand recall question.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <IconCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Targeted Regional & City Reach</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Filter by Ethiopian commercial centers: Addis Ababa, Hawassa, Adama, Dire Dawa, Bahir Dar, Mekelle, Gondar, and Jimma.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <IconCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Self-Serve Escrow Funding via Chapa</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Deposit budget using Telebirr, CBE Birr, or card with full auditability and download detailed CSV campaign performance logs.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 flex items-center gap-4">
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/login')}
                className="font-bold text-xs px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-600/25"
              >
                Access Advertiser Portal →
              </Button>
            </div>
          </div>

          {/* Comparison Matrix Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <h3 className="text-lg font-black text-white text-center pb-2 border-b border-slate-800">
              Traditional Ads vs. Gursha Verified CPV
            </h3>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-red-950/30 border border-red-500/20 space-y-1.5">
                <div className="text-xs font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span>✕ Traditional Social Media / Banner Ads</span>
                </div>
                <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                  <li>Users skip after 5 seconds or mute audio</li>
                  <li>Click farms and background tab farming</li>
                  <li>Zero evidence whether viewer remembered your brand</li>
                  <li>Pay for invisible impressions</li>
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 space-y-1.5 shadow-md">
                <div className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span>✓ Gursha Attention-Verified Video</span>
                </div>
                <ul className="text-xs text-slate-300 space-y-1 list-disc list-inside font-medium">
                  <li>100% complete video playback required</li>
                  <li>15-second recall check proves brand memory</li>
                  <li>Auto-pauses if viewer leaves the tab</li>
                  <li>Zero waste: only pay when attention is verified</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          7. SUPPORTED ETHIOPIAN DISBURSEMENT ECOSYSTEM
          ======================================================== */}
      <section id="payouts" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-slate-850">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
            Trusted Ethiopian Banking
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Direct Mobile Payout Gateways
          </h2>
          <p className="text-sm text-slate-400">
            No overseas cards or crypto needed. Cash out directly to your Ethiopian phone number.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {/* Telebirr */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center space-y-3 hover:border-amber-500/50 transition">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/20">
              <IconSmartphone className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-white font-amharic">ቴሌብር Telebirr</h4>
            <p className="text-xs text-slate-400">
              Direct mobile wallet transfer. Instant credit to your 09... or 07... account.
            </p>
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">
              Instant Settlement
            </span>
          </div>

          {/* CBE Birr */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center space-y-3 hover:border-purple-500/50 transition">
            <div className="w-14 h-14 rounded-2xl bg-purple-500/10 text-purple-400 flex items-center justify-center mx-auto border border-purple-500/20">
              <IconBuilding className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-white font-amharic">CBE Birr (ንግድ ባንክ)</h4>
            <p className="text-xs text-slate-400">
              Commercial Bank of Ethiopia mobile banking account deposits.
            </p>
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded">
              Direct Bank Deposit
            </span>
          </div>

          {/* Airtime */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center space-y-3 hover:border-emerald-500/50 transition">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/20">
              <IconZap className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-white">Mobile Airtime</h4>
            <p className="text-xs text-slate-400">
              Convert your rewards into immediate Ethio Telecom mobile airtime top-ups.
            </p>
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded">
              Zero Transaction Fee
            </span>
          </div>
        </div>
      </section>

      {/* ========================================================
          8. FREQUENTLY ASKED QUESTIONS (FAQ)
          ======================================================== */}
      <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-t border-slate-850">
        <div className="text-center space-y-2 mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            Got Questions?
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-400">
            Everything you need to know about Gursha rewards, cashout policies, and verification.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between text-sm sm:text-base font-bold text-white hover:text-emerald-400 transition"
                >
                  <span>{faq.q}</span>
                  <IconChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ml-3 ${
                      isOpen ? 'rotate-180 text-emerald-400' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800/60 pt-3 animate-fade-in">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================================
          9. BOTTOM CALL TO ACTION
          ======================================================== */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
        <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 border border-emerald-500/30 rounded-3xl p-8 sm:p-14 shadow-2xl relative overflow-hidden">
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
          10. COMPREHENSIVE FOOTER
          ======================================================== */}
      <footer className="border-t border-slate-850 bg-slate-950/90 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-amber-500 flex items-center justify-center text-white font-black font-amharic text-sm">
                ጉ
              </div>
              <span className="text-xl font-black text-white">Gursha.</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Ethiopia&apos;s verified video reward ecosystem. Connecting local consumers and businesses through proof-of-attention incentives.
            </p>
            <div className="text-[11px] text-slate-500">
              Addis Ababa, Ethiopia &middot; support@gursha.et
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h4>
            <ul className="text-xs text-slate-400 space-y-1.5">
              <li>
                <a href="#how-it-works" className="hover:text-emerald-400 transition">
                  How It Works
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/feed')}
                  className="hover:text-emerald-400 transition text-left"
                >
                  Rewarded Ad Feed
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/wallet')}
                  className="hover:text-emerald-400 transition text-left"
                >
                  Wallet & Cashout
                </button>
              </li>
              <li>
                <a href="#payouts" className="hover:text-emerald-400 transition">
                  Telebirr & CBE Payouts
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Advertisers</h4>
            <ul className="text-xs text-slate-400 space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/advertiser')}
                  className="hover:text-emerald-400 transition text-left"
                >
                  Campaign Portal
                </button>
              </li>
              <li>
                <a href="#for-advertisers" className="hover:text-emerald-400 transition">
                  Proof-of-Attention CPV
                </a>
              </li>
              <li>
                <a href="#for-advertisers" className="hover:text-emerald-400 transition">
                  Demographic Targeting
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="hover:text-emerald-400 transition text-left"
                >
                  Advertiser Sign In
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Security & Trust</h4>
            <ul className="text-xs text-slate-400 space-y-1.5">
              <li>
                <a href="#faq" className="hover:text-emerald-400 transition">
                  Proof of Attention Engine
                </a>
              </li>
              <li>
                <span className="text-slate-500">Cloudflare Anti-Bot Verification</span>
              </li>
              <li>
                <span className="text-slate-500">Double-Entry Immutable Ledger</span>
              </li>
              <li>
                <span className="text-slate-500">Terms of Service & Privacy</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-10 pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <div>
            &copy; {new Date().getFullYear()} Gursha Technologies PLC. All rights reserved. Addis Ababa, Ethiopia.
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span>100 ETB Cashout Gate</span>
            <span>&bull;</span>
            <span className="text-amber-400">ቴሌብር Telebirr</span>
            <span>&bull;</span>
            <span className="text-purple-400">CBE Birr</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
