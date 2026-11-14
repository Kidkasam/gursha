import React from 'react';
import { NavLink, Link } from 'react-router-dom';

export default function AdminLayout({ children }) {
  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
      isActive ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-slate-950 text-white p-6 flex flex-col gap-6 border-r border-slate-800">
        <Link to="/admin" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center font-black font-amharic text-white">
            ጉ
          </div>
          <span className="font-black text-lg tracking-tight">Gursha Admin</span>
        </Link>
        <nav className="flex flex-col gap-1.5 text-xs">
          <NavLink to="/admin" end className={navLinkClass}>
            ⚡ Control Room Overview
          </NavLink>
          <NavLink to="/admin/payouts" className={navLinkClass}>
            💸 Disbursement Queue
          </NavLink>
          <NavLink to="/feed" className={navLinkClass}>
            📺 Return to Feed
          </NavLink>
        </nav>
      </aside>
      <main className="flex-1 p-6 sm:p-8">{children}</main>
    </div>
  );
}
