import React from 'react';

export default function AdminLayout({ children }) {
  return (
    <div className="min-h-screen bg-gray-100 flex">
      <aside className="w-64 bg-gray-900 text-white p-6 flex flex-col gap-4">
        <span className="font-bold text-lg text-emerald-400">Gursha Admin</span>
        <nav className="flex flex-col gap-2 text-sm text-gray-300">
          <a href="#overview" className="hover:text-white py-1">Overview</a>
          <a href="#payouts" className="hover:text-white py-1">Payout Queue</a>
          <a href="#campaigns" className="hover:text-white py-1">Campaigns</a>
        </nav>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
