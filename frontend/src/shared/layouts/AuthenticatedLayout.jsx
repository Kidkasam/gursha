import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { LiveBalanceBadge } from '@/modules/ledger-wallet';
import {
  IconWallet,
  IconUser,
  IconLogOut,
  IconChevronDown,
  IconShieldCheck,
  IconSparkles,
  IconPlay,
  IconZap,
  IconBuilding,
} from '@/shared/ui';

// Live rolling activity feed data (Freecash signature ticker)
const LIVE_ACTIVITIES = [
  { id: 1, text: 'Dawit K. earned +5.00 ETB watching Telebirr 30s', time: 'Just now', icon: '🔥', type: 'earn' },
  { id: 2, text: 'Abebe B. cashed out 250 ETB via Telebirr', time: '1m ago', icon: '⚡', type: 'cashout' },
  { id: 3, text: 'Selam T. earned +10.00 ETB watching Airlines 60s', time: '2m ago', icon: '🎉', type: 'earn' },
  { id: 4, text: 'Yohannes G. cashed out 150 ETB via CBE Birr', time: '4m ago', icon: '💸', type: 'cashout' },
  { id: 5, text: 'Bethelhem D. earned +2.50 ETB watching Feres Ride', time: '5m ago', icon: '✨', type: 'earn' },
];

export default function AuthenticatedLayout({ user, onLogout, children }) {
  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';
  const location = useLocation();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [tickerIndex, setTickerIndex] = useState(0);
  const userMenuRef = useRef(null);

  // Rotate Freecash-style activity ticker every 3.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % LIVE_ACTIVITIES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  // Close user dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    if (userMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [userMenuOpen]);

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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      {/* ========================================================
          1. TOP APP HEADER (Freecash Ticker + Balance + User)
          ======================================================== */}
      <header className="sticky top-0 z-40 h-16 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Mobile Brand Logo & Desktop Ticker */}
        <div className="flex items-center gap-4 sm:gap-6 flex-1 min-w-0">
          {/* Brand Logo (Visible on mobile/tablet, desktop has sidebar) */}
          <Link to="/feed" className="flex items-center gap-2.5 lg:hidden shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/25">
              <span className="text-base font-black font-amharic">ጉ</span>
            </div>
            <span className="font-black text-lg tracking-tight text-white">
              Gursha<span className="text-emerald-400">.</span>
            </span>
          </Link>

          {/* Freecash-Style Live Community Activity Ticker */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800/90 text-xs max-w-md truncate shadow-inner">
            <span className="text-sm shrink-0">{currentActivity.icon}</span>
            <span className="truncate text-slate-300 font-medium">
              {currentActivity.text}
            </span>
            <span className="text-[10px] text-slate-500 font-mono shrink-0 ml-auto pl-2 border-l border-slate-800">
              {currentActivity.time}
            </span>
          </div>
        </div>

        {/* Right Section: Coin Balance + User Menu */}
        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
          {/* Live Freecash Gold Coin Balance */}
          <LiveBalanceBadge />

          {/* User Profile Pill Dropdown */}
          {user && (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/90 hover:bg-slate-850 transition-all focus:outline-none"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center text-xs font-black shadow-xs">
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

              {/* User Dropdown */}
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-slate-900 rounded-2xl shadow-2xl border border-slate-800 py-2 z-50 animate-scale-in">
                  <div className="px-4 py-2.5 border-b border-slate-800">
                    <p className="text-xs font-black text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-slate-400 font-mono truncate">{user.phone}</p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-950 text-emerald-400 border border-emerald-500/30">
                        {user.role || 'Viewer'}
                      </span>
                      <span className="text-[10px] text-slate-500">ID #{user.id}</span>
                    </div>
                  </div>

                  <div className="py-1 text-xs text-slate-300">
                    <Link
                      to="/feed"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-800/80 hover:text-white transition"
                    >
                      <IconPlay className="w-4 h-4 text-emerald-400" />
                      <span>Watch & Earn Feed</span>
                    </Link>

                    <Link
                      to="/wallet"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-800/80 hover:text-white transition"
                    >
                      <IconWallet className="w-4 h-4 text-amber-400" />
                      <span>Cashout Shop</span>
                    </Link>

                    <Link
                      to="/settings"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-800/80 hover:text-white transition"
                    >
                      <IconUser className="w-4 h-4 text-slate-400" />
                      <span>Account Settings</span>
                    </Link>

                    {isAdvertiser && (
                      <Link
                        to="/advertiser"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-800/80 hover:text-white transition"
                      >
                        <IconBuilding className="w-4 h-4 text-purple-400" />
                        <span>Advertiser Portal</span>
                      </Link>
                    )}
                  </div>

                  <div className="pt-1 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogout?.();
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-400 hover:bg-red-950/30 transition"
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
          2. MAIN BODY (Sidebar + Page Content)
          ======================================================== */}
      <div className="flex flex-1 min-h-[calc(100vh-4rem)]">
        {/* Left Sticky Sidebar (Desktop Freecash Navigation) */}
        <aside className="hidden lg:flex w-64 flex-col justify-between border-r border-slate-850 bg-slate-950/60 p-4 shrink-0">
          <div className="space-y-6">
            {/* Sidebar Brand Header */}
            <Link to="/feed" className="flex items-center gap-3 px-2 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 group-hover:scale-105 transition-transform">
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

            {/* Main Navigation Links (Freecash Style) */}
            <nav className="space-y-1.5 text-xs font-bold">
              {/* Earn / Ad Feed */}
              <NavLink
                to="/feed"
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
                    isActive
                      ? 'bg-emerald-600/15 text-emerald-400 border border-emerald-500/30 shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <span className="text-base">🎯</span>
                  <span>Watch & Earn</span>
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 shadow-xs">
                  HOT
                </span>
              </NavLink>

              {/* Cashout / Wallet */}
              <NavLink
                to="/wallet"
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all ${
                    isActive
                      ? 'bg-amber-600/15 text-amber-300 border border-amber-500/30 shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <span className="text-base">⚡</span>
                  <span>Cashout Shop</span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Instant
                </span>
              </NavLink>

              {/* Account Settings */}
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                    isActive
                      ? 'bg-slate-800 text-white border border-slate-700 shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                  }`
                }
              >
                <span className="text-base">⚙️</span>
                <span>Profile Settings</span>
              </NavLink>

              {/* Advertiser Portal (if allowed) */}
              {isAdvertiser && (
                <div className="pt-3 border-t border-slate-850">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3.5 block mb-1">
                    Advertiser Suite
                  </span>
                  <NavLink
                    to="/advertiser"
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                        isActive
                          ? 'bg-purple-600/15 text-purple-300 border border-purple-500/30 shadow-xs'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                      }`
                    }
                  >
                    <span className="text-base">📊</span>
                    <span>Campaign Portal</span>
                  </NavLink>
                </div>
              )}

              {/* Admin Portal (if allowed) */}
              {isAdmin && (
                <div className="pt-2">
                  <NavLink
                    to="/admin/payouts"
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                        isActive
                          ? 'bg-red-600/15 text-red-300 border border-red-500/30 shadow-xs'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                      }`
                    }
                  >
                    <span className="text-base">🛡️</span>
                    <span>Admin Payouts</span>
                  </NavLink>
                </div>
              )}
            </nav>
          </div>

          {/* Sidebar Footer Widget */}
          <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-medium">Cashout Gate:</span>
              <span className="font-bold text-amber-400 font-mono">100 ETB</span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-semibold text-amber-400">Telebirr</span>
              <span>&bull;</span>
              <span className="font-semibold text-purple-400">CBE Birr</span>
              <span>&bull;</span>
              <span className="text-emerald-400">Airtime</span>
            </div>
          </div>
        </aside>

        {/* Main Center Content View */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* ========================================================
          3. MOBILE BOTTOM NAVIGATION (Freecash App Style)
          ======================================================== */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-slate-800 h-16 px-4 flex items-center justify-around text-center select-none">
        <NavLink
          to="/feed"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
              isActive ? 'text-emerald-400 scale-105' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <span className="text-lg">🎯</span>
          <span>Earn</span>
        </NavLink>

        <NavLink
          to="/wallet"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
              isActive ? 'text-amber-400 scale-105' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <span className="text-lg">⚡</span>
          <span>Cashout</span>
        </NavLink>

        {isAdvertiser && (
          <NavLink
            to="/advertiser"
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
                isActive ? 'text-purple-400 scale-105' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <span className="text-lg">📊</span>
            <span>Ads</span>
          </NavLink>
        )}

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[10px] font-bold transition-all ${
              isActive ? 'text-white scale-105' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <span className="text-lg">⚙️</span>
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
}
