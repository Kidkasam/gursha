import React from 'react';
import { LiveBalanceBadge } from '@/modules/ledger-wallet';

export default function AuthenticatedLayout({ children }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="flex justify-between items-center px-6 py-4 bg-white shadow-sm border-b">
        <span className="font-bold text-xl text-emerald-600">Gursha</span>
        
        {/* Live balance badge managed entirely by ledger-wallet */}
        <LiveBalanceBadge />
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6">{children}</main>

      <footer className="border-t bg-white py-4 px-6 text-center text-xs text-gray-500">
        Gursha Attention Economy Platform &copy; 2026
      </footer>
    </div>
  );
}
