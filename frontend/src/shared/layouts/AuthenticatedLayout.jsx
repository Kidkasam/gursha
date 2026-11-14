import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LiveBalanceBadge } from '@/modules/ledger-wallet';
import {
  IconWallet,
  IconUser,
  IconLogOut,
  IconChevronDown,
  IconShield,
  IconShieldCheck,
} from '@/shared/ui';

export default function AuthenticatedLayout({ user, onLogout, children }) {
  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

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

  const navLinkClass = ({ isActive }) =>
    `relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
      isActive
        ? 'bg-slate-100 text-slate-950 font-bold'
        : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
    }`;

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Sleek Top Brand Micro-Ticker */}
      <div className="bg-slate-950 text-slate-300 text-[11px] py-1 px-4 text-center font-medium tracking-wide flex items-center justify-center gap-3 border-b border-slate-800/80 select-none">
        <span className="flex items-center gap-1.5 text-amber-400 font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> ቴሌብር Telebirr &bull; CBE Birr
        </span>
        <span className="text-slate-700 hidden sm:inline">&bull;</span>
        <span className="hidden sm:inline text-slate-400">
          Min 100 ETB Cashout Gate
        </span>
        <span className="text-slate-700 hidden md:inline">&bull;</span>
        <span className="hidden md:inline text-emerald-400 font-medium flex items-center gap-1">
          <IconShield className="w-3 h-3 text-emerald-400 inline" /> 15s Anti-Scrub Attention Verification
        </span>
      </div>

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-xs px-4 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-4">
          {/* Logo & Navigation Links */}
          <div className="flex items-center gap-6 sm:gap-8">
            <Link to="/feed" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-xs group-hover:bg-emerald-700 transition-colors">
                <span className="text-sm font-black font-amharic">ጉ</span>
              </div>
              <div className="flex flex-col">
                <span className="font-black text-lg tracking-tight text-slate-950 leading-none flex items-center">
                  Gursha<span className="text-emerald-600">.</span>
                </span>
                <span className="text-[9px] font-bold text-slate-400 tracking-wider uppercase font-amharic">
                  ጉርሻ &bull; Attention Platform
                </span>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              <NavLink to="/feed" className={navLinkClass}>
                Watch Ads
              </NavLink>
              <NavLink to="/wallet" className={navLinkClass}>
                My Wallet
              </NavLink>
              <NavLink to="/settings" className={navLinkClass}>
                Profile
              </NavLink>
              {isAdvertiser && (
                <NavLink to="/advertiser" className={navLinkClass}>
                  Advertiser Portal
                </NavLink>
              )}
              {isAdmin && (
                <>
                  <NavLink to="/admin" className={navLinkClass}>
                    Admin Portal
                  </NavLink>
                  <NavLink to="/admin/payouts" className={navLinkClass}>
                    Payout Queue
                  </NavLink>
                </>
              )}
            </nav>
          </div>

          {/* Right Section: Balance, User Menu, Mobile Toggle */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <LiveBalanceBadge />

            {/* User Profile Dropdown Button */}
            {user && (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-full border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] font-bold">
                    {userInitials}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-800 max-w-[100px] truncate">
                    {user.name}
                  </span>
                  <IconChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {/* Dropdown Menu */}
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-scale-in">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono truncate">{user.phone}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {user.role || 'Viewer'}
                      </span>
                    </div>

                    <div className="py-1 text-xs text-slate-700">
                      <Link
                        to="/feed"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 transition-colors"
                      >
                        <span className="text-slate-400">📹</span> Watch Ads
                      </Link>
                      <Link
                        to="/wallet"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 transition-colors"
                      >
                        <IconWallet className="w-3.5 h-3.5 text-slate-400" /> My Wallet & Cashout
                      </Link>
                      <Link
                        to="/settings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 transition-colors"
                      >
                        <IconUser className="w-3.5 h-3.5 text-slate-400" /> Profile Settings
                      </Link>
                    </div>

                    {onLogout && (
                      <div className="pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setUserMenuOpen(false);
                            onLogout();
                          }}
                          className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors font-medium"
                        >
                          <IconLogOut className="w-3.5 h-3.5" /> Sign Out
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
            >
              <span className="text-sm font-bold">☰</span>
            </button>
          </div>
        </div>

        {/* Mobile Slide-down Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden pt-3 mt-2 border-t border-slate-100 flex flex-col gap-1 text-xs animate-fade-in">
            <NavLink
              to="/feed"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              📹 Watch Ads
            </NavLink>
            <NavLink
              to="/wallet"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              💳 My Wallet
            </NavLink>
            <NavLink
              to="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              👤 Profile Settings
            </NavLink>
            {isAdvertiser && (
              <NavLink
                to="/advertiser"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                📊 Advertiser Portal
              </NavLink>
            )}
            {isAdmin && (
              <>
                <NavLink
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  ⚡ Admin Portal
                </NavLink>
                <NavLink
                  to="/admin/payouts"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  💸 Payout Queue
                </NavLink>
              </>
            )}
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
        {children}
      </main>

      {/* Minimalist Production Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-5 px-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-600 font-medium text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Gursha (ጉርሻ) Attention Economy &bull; Addis Ababa, Ethiopia &copy; {new Date().getFullYear()}</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>Telebirr &bull; CBE Birr &bull; Airtime</span>
            <span>&bull;</span>
            <span className="text-emerald-700 font-semibold flex items-center gap-1">
              <IconShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" /> 100% Verified Attention
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
