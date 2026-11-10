import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LiveBalanceBadge } from '@/modules/ledger-wallet';
import { Button } from '@/shared/ui';

export default function AuthenticatedLayout({ user, onLogout, children }) {
  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const navLinkClass = ({ isActive }) =>
    `relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
      isActive
        ? 'bg-slate-100 text-slate-950 font-bold'
        : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Minimal Top Brand Micro-Ticker */}
      <div className="bg-slate-950 text-slate-300 text-[11px] py-1 px-4 text-center font-medium tracking-wide flex items-center justify-center gap-3 border-b border-slate-800/80">
        <span className="flex items-center gap-1.5 text-amber-400 font-bold">
          <span>🇪🇹</span> ቴሌብር Telebirr &bull; CBE Birr
        </span>
        <span className="text-slate-700 hidden sm:inline">&bull;</span>
        <span className="hidden sm:inline text-slate-400">
          Min 100 ETB Cashout Gate
        </span>
        <span className="text-slate-700 hidden md:inline">&bull;</span>
        <span className="hidden md:inline text-emerald-400 font-medium">
          15s Anti-Scrub Attention Verification
        </span>
      </div>

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-xs px-4 sm:px-6 py-2.5">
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
                    Admin
                  </NavLink>
                  <NavLink to="/admin/payouts" className={navLinkClass}>
                    Payout Queue
                  </NavLink>
                </>
              )}
            </nav>
          </div>

          {/* Right Section: Balance, User, Logout */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <LiveBalanceBadge />

            {user && (
              <div className="hidden sm:flex flex-col text-right pr-1">
                <span className="text-xs font-bold text-slate-900 leading-tight">
                  {user.name}
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-700">
                  {user.role || 'Viewer'}
                </span>
              </div>
            )}

            {onLogout && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onLogout}
                className="text-xs text-slate-500 hover:text-slate-900"
              >
                Sign Out
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Row */}
        <div className="flex lg:hidden overflow-x-auto gap-1 pt-2 mt-2 border-t border-slate-100">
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
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
        {children}
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-5 px-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-600 font-medium text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Gursha (ጉርሻ) Attention Economy &copy; {new Date().getFullYear()}</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>Telebirr &bull; CBE Birr &bull; Airtime</span>
            <span>&bull;</span>
            <span className="text-emerald-700 font-semibold">100% Verified Attention</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
