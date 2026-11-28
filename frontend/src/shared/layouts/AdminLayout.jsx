import React from 'react';
import { NavLink, Link } from 'react-router-dom';

export default function AdminLayout({ children }) {
  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${
      isActive
        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 font-bold'
        : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border-transparent'
    }`;

  return (
    <div className="min-h-screen bg-[#080a0f] text-slate-100 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-[#080a0f] text-white p-6 flex flex-col gap-6 border-b md:border-b-0 md:border-r border-white/[0.06]">
        <Link to="/admin" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-black font-amharic text-slate-950">
            ጉ
          </div>
          <span className="font-black text-lg tracking-tight">Gursha Admin</span>
        </Link>
        <nav className="flex flex-col gap-1.5 text-xs">
          <NavLink to="/admin" end className={navLinkClass}>
            Control Room Overview
          </NavLink>
          <NavLink to="/admin/payouts" className={navLinkClass}>
            Disbursement Queue
          </NavLink>
          <NavLink to="/feed" className={navLinkClass}>
            Return to Feed
          </NavLink>
        </nav>
      </aside>
      <main className="flex-1 p-6 sm:p-8">{children}</main>
    </div>
  );
}
