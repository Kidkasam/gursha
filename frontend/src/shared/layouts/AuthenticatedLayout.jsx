import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LiveBalanceBadge } from '@/modules/ledger-wallet';
import { Button } from '@/shared/ui';

export default function AuthenticatedLayout({ user, onLogout, children }) {
  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const navLinkClass = ({ isActive }) =>
    `relative px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 ${
      isActive
        ? 'bg-emerald-50 text-emerald-800 shadow-xs'
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100/70'
    }`;

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col font-sans">
      {/* Top Brand Micro-Ticker */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white text-[11px] py-1 px-4 text-center font-medium tracking-wide flex items-center justify-center gap-3">
        <span className="flex items-center gap-1 text-amber-300 font-bold">
          <span>🇪🇹</span> ቴሌብር Telebirr & CBE Birr
        </span>
        <span className="text-emerald-400/60 hidden sm:inline">•</span>
        <span className="hidden sm:inline text-slate-200">
          Min 100 ETB Cashout Gate
        </span>
        <span className="text-emerald-400/60 hidden md:inline">•</span>
        <span className="hidden md:inline text-emerald-300 font-semibold">
          15s Anti-Scrub Attention Verification
        </span>
      </div>

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-4">
          {/* Logo & Navigation Links */}
          <div className="flex items-center gap-6 sm:gap-8">
            <Link to="/feed" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-amber-500 flex items-center justify-center text-white shadow-sm shadow-emerald-600/30 group-hover:scale-105 transition-transform">
                <span className="text-base font-black font-amharic">ጉ</span>
              </div>
              <div className="flex flex-col">
                <span className="font-black text-xl tracking-tight text-gray-950 leading-none flex items-center gap-1">
                  Gursha<span className="text-emerald-600">.</span>
                </span>
                <span className="text-[10px] font-bold text-amber-700 tracking-wider uppercase font-amharic">
                  ጉርሻ • Attention Platform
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

          {/* Right Section: Balance, User, Logout */}
          <div className="flex items-center gap-3 sm:gap-4">
            <LiveBalanceBadge />

            {user && (
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-bold text-gray-900 leading-tight">
                  {user.name}
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-700">
                  {user.role || 'Viewer'}
                </span>
              </div>
            )}

            {onLogout && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onLogout}
                className="text-xs px-2.5 sm:px-3 py-1.5 border border-slate-200"
              >
                Sign Out
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Row */}
        <div className="flex lg:hidden overflow-x-auto gap-1 pt-2.5 mt-2 border-t border-slate-100">
          <NavLink to="/feed" className={navLinkClass}>
            Watch
          </NavLink>
          <NavLink to="/wallet" className={navLinkClass}>
            Wallet
          </NavLink>
          <NavLink to="/settings" className={navLinkClass}>
            Profile
          </NavLink>
          {isAdvertiser && (
            <NavLink to="/advertiser" className={navLinkClass}>
              Advertiser
            </NavLink>
          )}
          {isAdmin && (
            <>
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
              <NavLink to="/admin/payouts" className={navLinkClass}>
                Payouts
              </NavLink>
            </>
          )}
        </div>
      </header>

      {/* Page Body Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {children}
      </main>

      {/* Authentic Ethiopian Tech Footer */}
      <footer className="border-t border-slate-200 bg-white/90 py-6 px-6 mt-12 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-gray-600 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Gursha (ጉርሻ) Attention Economy Platform &copy; {new Date().getFullYear()}</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-gray-400">
            <span>Telebirr &bull; CBE Birr &bull; Ethio Telecom</span>
            <span>&bull;</span>
            <span className="text-emerald-700 font-semibold">100% Verified Viewer Attention</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
