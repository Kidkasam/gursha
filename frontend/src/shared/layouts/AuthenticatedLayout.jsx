import React, { useState, useRef, useEffect, useCallback } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LiveBalanceBadge } from '@/modules/ledger-wallet';
import {
  TextSwap,
  IconWallet,
  IconUser,
  IconLogOut,
  IconChevronDown,
  IconPlay,
  IconBuilding,
  IconShieldCheck,
  IconTarget,
  IconZap,
  IconSettings,
} from '@/shared/ui';

const LIVE_ACTIVITIES = [
  { id: 1, text: 'Dawit K. completed Telebirr 30s Quest (+5.00 ETB)', time: 'Just now' },
  { id: 2, text: 'Abebe B. cashed out 250 ETB via Telebirr', time: '1m ago' },
  { id: 3, text: 'Selam T. completed Airlines 60s Quest (+10.00 ETB)', time: '2m ago' },
  { id: 4, text: 'Yohannes G. withdrew 150 ETB to CBE Birr', time: '4m ago' },
  { id: 5, text: 'Bethelhem D. completed Feres Quest (+2.50 ETB)', time: '5m ago' },
];

export default function AuthenticatedLayout({ user, onLogout, children }) {
  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const [userMenuRendered, setUserMenuRendered] = useState(false);
  const [userMenuPhase, setUserMenuPhase] = useState('');
  const [tickerIndex, setTickerIndex] = useState(0);
  const userMenuRef = useRef(null);
  const closeTimerRef = useRef(null);

  const openMenu = useCallback(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setUserMenuRendered(true);
    requestAnimationFrame(() => setUserMenuPhase('is-open'));
  }, []);

  const closeMenu = useCallback(() => {
    setUserMenuPhase('is-closing');
    const closeMs =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--dropdown-close-dur')
      ) || 150;
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setUserMenuPhase('');
      setUserMenuRendered(false);
    }, closeMs);
  }, []);

  const toggleMenu = () => {
    if (userMenuPhase === 'is-open') closeMenu();
    else openMenu();
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % LIVE_ACTIVITIES.length);
    }, 3600);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        closeMenu();
      }
    };
    if (userMenuRendered) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [userMenuRendered, closeMenu]);

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const currentActivity = LIVE_ACTIVITIES[tickerIndex];

  return (
    <div className="min-h-screen bg-[#080a0f] text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white relative">
      {/* Subtle top canvas ambient radial wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-emerald-500/[0.06] via-transparent to-transparent -z-0"
      />

      {/* ========================================================
          1. TOP GLASSMORPHIC HEADER
          ======================================================== */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.06] bg-[#080a0f]/85 backdrop-blur-2xl px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 sm:gap-6 flex-1 min-w-0">
          {/* Mobile Brand Logo */}
          <Link to="/feed" className="flex items-center gap-2.5 lg:hidden shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <span className="text-base font-black font-amharic">ጉ</span>
            </div>
            <span className="font-black text-lg tracking-tight text-white">
              Gursha<span className="text-emerald-400">.</span>
            </span>
          </Link>

          {/* Live Community Activity Ticker Pill */}
          <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#0e121b] border border-white/[0.07] text-xs max-w-md min-w-0 shadow-inner">
            <span className="block min-w-0 truncate text-slate-300 font-medium">
              <TextSwap text={currentActivity.text} className="truncate max-w-full align-bottom" />
            </span>
            <span className="text-[10px] text-slate-500 font-mono shrink-0 ml-auto pl-2.5 border-l border-white/[0.07]">
              {currentActivity.time}
            </span>
          </div>
        </div>

        {/* Right Section: Balance + Origin-Aware User Menu */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <LiveBalanceBadge />

          {user && (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={toggleMenu}
                aria-expanded={userMenuPhase === 'is-open'}
                className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-xl border border-white/[0.08] hover:border-white/[0.16] bg-[#0e121b] hover:bg-[#141926] transition-all focus:outline-none"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center text-xs font-black">
                  {userInitials}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-bold text-white max-w-[90px] truncate leading-tight">
                    {user.name}
                  </span>
                  <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider font-mono">
                    {user.role || 'Viewer'}
                  </span>
                </div>
                <IconChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
              </button>

              {userMenuRendered && (
                <div
                  data-origin="top-right"
                  className={`t-dropdown ${userMenuPhase} absolute right-0 mt-2 w-60 bg-[#0e121b] rounded-2xl shadow-2xl border border-white/[0.1] py-2 z-50`}
                >
                  <div className="px-4 py-2.5 border-b border-white/[0.07]">
                    <p className="text-xs font-black text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-slate-400 font-mono truncate">{user.phone}</p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        {user.role || 'Viewer'}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">ID #{user.id}</span>
                    </div>
                  </div>

                  <div className="py-1 text-xs text-slate-300">
                    <Link
                      to="/feed"
                      onClick={closeMenu}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                    >
                      <IconPlay className="w-4 h-4 text-emerald-400" />
                      <span>Quest Offerwall</span>
                    </Link>

                    <Link
                      to="/wallet"
                      onClick={closeMenu}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                    >
                      <IconWallet className="w-4 h-4 text-amber-400" />
                      <span>Cashout Shop</span>
                    </Link>

                    <Link
                      to="/settings"
                      onClick={closeMenu}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                    >
                      <IconUser className="w-4 h-4 text-slate-400" />
                      <span>Account Settings</span>
                    </Link>

                    {isAdvertiser && (
                      <Link
                        to="/advertiser"
                        onClick={closeMenu}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                      >
                        <IconBuilding className="w-4 h-4 text-purple-400" />
                        <span>Advertiser Portal</span>
                      </Link>
                    )}

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={closeMenu}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                      >
                        <IconShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>Admin Control Room</span>
                      </Link>
                    )}
                  </div>

                  <div className="pt-1 border-t border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => {
                        closeMenu();
                        onLogout?.();
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 transition"
                    >
                      <IconLogOut className="w-4 h-4 text-red-400" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* ========================================================
          2. MAIN BODY (Sidebar Rail + Content Canvas)
          ======================================================== */}
      <div className="flex flex-1 min-h-[calc(100vh-4rem)] relative">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:flex w-64 flex-col justify-between border-r border-white/[0.06] bg-[#080a0f]/80 p-4 shrink-0">
          <div className="space-y-6">
            <Link to="/feed" className="flex items-center gap-3 px-2 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                <span className="text-xl font-black font-amharic">ጉ</span>
              </div>
              <div className="flex flex-col">
                <span className="font-black text-xl tracking-tight text-white">
                  Gursha<span className="text-emerald-400">.</span>
                </span>
                <span className="text-[10px] text-slate-500 font-medium font-amharic -mt-0.5">
                  የተረጋገጠ ሽልማት
                </span>
              </div>
            </Link>

            <nav className="space-y-1.5 text-xs font-bold">
              <NavLink
                to="/feed"
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all border ${
                    isActive
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.08)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border-transparent'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <IconTarget className="w-4 h-4 shrink-0" />
                  <span>Quests &amp; Earn</span>
                </div>
                <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                  LIVE
                </span>
              </NavLink>

              <NavLink
                to="/wallet"
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all border ${
                    isActive
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.08)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border-transparent'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <IconZap className="w-4 h-4 shrink-0" />
                  <span>Cashout Shop</span>
                </div>
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25">
                  Instant
                </span>
              </NavLink>

              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all border ${
                    isActive
                      ? 'bg-white/[0.08] text-white border-white/[0.14]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border-transparent'
                  }`
                }
              >
                <IconSettings className="w-4 h-4 shrink-0" />
                <span>Profile Settings</span>
              </NavLink>

              {isAdvertiser && (
                <div className="pt-3 mt-2 border-t border-white/[0.06]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3.5 block mb-1.5">
                    Advertiser Suite
                  </span>
                  <NavLink
                    to="/advertiser"
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all border ${
                        isActive
                          ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                          : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border-transparent'
                      }`
                    }
                  >
                    <IconBuilding className="w-4 h-4 shrink-0" />
                    <span>Campaign Portal</span>
                  </NavLink>
                </div>
              )}

              {isAdmin && (
                <div className="pt-2 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3.5 block mb-1">
                    Operations
                  </span>
                  <NavLink
                    to="/admin"
                    end
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all border ${
                        isActive
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border-transparent'
                      }`
                    }
                  >
                    <IconBuilding className="w-4 h-4 shrink-0" />
                    <span>Control Room</span>
                  </NavLink>
                  <NavLink
                    to="/admin/payouts"
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all border ${
                        isActive
                          ? 'bg-red-500/10 text-red-300 border-red-500/30'
                          : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border-transparent'
                      }`
                    }
                  >
                    <IconShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Admin Payouts</span>
                  </NavLink>
                </div>
              )}
            </nav>
          </div>

          {/* Sidebar Footer Vault Widget */}
          <div className="p-3.5 rounded-2xl bg-[#0e121b] border border-white/[0.07] space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-medium">Cashout Gate</span>
              <span className="font-bold text-amber-300 font-mono">100 ETB</span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-semibold text-amber-400">Telebirr</span>
              <span className="text-white/15">/</span>
              <span className="font-semibold text-purple-400">CBE Birr</span>
              <span className="text-white/15">/</span>
              <span className="text-emerald-400">Airtime</span>
            </div>
          </div>
        </aside>

        {/* Main Content View */}
        <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* ========================================================
          3. MOBILE BOTTOM BAR
          ======================================================== */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#080a0f]/95 backdrop-blur-2xl border-t border-white/[0.08] h-16 px-4 flex items-center justify-around text-center select-none">
        <NavLink
          to="/feed"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[10px] font-bold transition-all ${
              isActive ? 'text-emerald-400 scale-105' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <IconTarget className="w-5 h-5" />
          <span>Quests</span>
        </NavLink>

        <NavLink
          to="/wallet"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[10px] font-bold transition-all ${
              isActive ? 'text-amber-400 scale-105' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <IconZap className="w-5 h-5" />
          <span>Cashout</span>
        </NavLink>

        {isAdvertiser && (
          <NavLink
            to="/advertiser"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 text-[10px] font-bold transition-all ${
                isActive ? 'text-purple-400 scale-105' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <IconBuilding className="w-5 h-5" />
            <span>Ads</span>
          </NavLink>
        )}

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[10px] font-bold transition-all ${
              isActive ? 'text-white scale-105' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <IconSettings className="w-5 h-5" />
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
}
