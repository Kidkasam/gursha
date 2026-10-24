import React from 'react';
import { LiveBalanceBadge } from '@/modules/ledger-wallet';
import { Button } from '@/shared/ui';

export default function AuthenticatedLayout({ user, onLogout, onNavigate, currentRoute, children }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="flex justify-between items-center px-6 py-4 bg-white shadow-sm border-b">
        <div className="flex items-center gap-6">
          <span className="font-black text-2xl tracking-tight text-emerald-600 cursor-pointer" onClick={() => onNavigate?.('feed')}>
            Gursha
          </span>
          {onNavigate && (
            <nav className="flex gap-4 text-sm font-medium">
              <button
                onClick={() => onNavigate('feed')}
                className={`${currentRoute === 'feed' ? 'text-emerald-600 font-bold' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Watch Ads
              </button>
              <button
                onClick={() => onNavigate('wallet')}
                className={`${currentRoute === 'wallet' ? 'text-emerald-600 font-bold' : 'text-gray-600 hover:text-gray-900'}`}
              >
                My Wallet
              </button>
              <button
                onClick={() => onNavigate('settings')}
                className={`${currentRoute === 'settings' ? 'text-emerald-600 font-bold' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Profile
              </button>
            </nav>
          )}
        </div>
        
        <div className="flex items-center gap-4">
          <LiveBalanceBadge />
          {user && (
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-800">{user.name}</p>
              <p className="text-xs text-emerald-600 capitalize">{user.role || 'viewer'}</p>
            </div>
          )}
          {onLogout && (
            <Button variant="secondary" onClick={onLogout} className="text-xs px-3 py-1.5">
              Sign Out
            </Button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6">{children}</main>

      <footer className="border-t bg-white py-4 px-6 text-center text-xs text-gray-500">
        Gursha Attention Economy Platform &copy; 2026
      </footer>
    </div>
  );
}
