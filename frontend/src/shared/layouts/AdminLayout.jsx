import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { GurshaLogo } from '@/shared/ui';

export default function AdminLayout({ children }) {
  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${
      isActive
        ? 'bg-white/[0.08] text-white border-white/[0.12] font-bold'
        : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border-transparent'
    }`;

  return (
    <div className="min-h-screen bg-[#080a0f] text-slate-100 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-[#080a0f] text-white p-6 flex flex-col gap-6 border-b md:border-b-0 md:border-r border-white/[0.06]">
        <Link to="/admin" className="flex items-center gap-2.5">
          <GurshaLogo size="sm" showWordmark={false} />
          <span className="font-display font-bold text-lg tracking-tight">Gursha Admin</span>
        </Link>
        <nav className="flex flex-col gap-1.5 text-xs">
          <NavLink to="/admin" end className={navLinkClass}>
            Control Room Overview
          </NavLink>
          <NavLink to="/admin/payouts" className={navLinkClass}>
            Disbursement Queue
          </NavLink>
          <NavLink to="/admin/deposits" className={navLinkClass}>
            Bank Deposits
          </NavLink>
          <NavLink to="/admin/campaigns" className={navLinkClass}>
            Campaign Moderation
          </NavLink>
          <NavLink to="/admin/users" className={navLinkClass}>
            Users &amp; Roles
          </NavLink>
          <NavLink to="/admin/tickets" className={navLinkClass}>
            Support Tickets
          </NavLink>
          <NavLink to="/admin/audit-logs" className={navLinkClass}>
            Audit Logs
          </NavLink>
          <NavLink to="/advertiser" className={navLinkClass}>
            Campaign Oversight
          </NavLink>
        </nav>
      </aside>
      <main className="flex-1 p-6 sm:p-8">{children}</main>
    </div>
  );
}
