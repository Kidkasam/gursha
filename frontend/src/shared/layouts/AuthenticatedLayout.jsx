import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { LiveBalanceBadge } from '@/modules/ledger-wallet';
import {
  GurshaLogo,
  TextSwap,
  IconWallet,
  IconCoins,
  IconUser,
  IconLogOut,
  IconChevronDown,
  IconPlay,
  IconBuilding,
  IconShieldCheck,
  IconTarget,
  IconZap,
  IconSettings,
  IconSearch,
  IconX,
  IconFilter,
} from '@/shared/ui';
import { getHomeRouteForRole, getRoleDisplayTitle, normalizeRole } from '@/shared/utils';
import { LanguageToggle, useTranslation } from '@/shared/i18n';

export default function AuthenticatedLayout({ user, onLogout, children }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const role = normalizeRole(user);
  const homeRoute = getHomeRouteForRole(role);
  const roleLabel = t(`common.roles.${role}`, getRoleDisplayTitle(role));
  const isViewer = role === 'viewer';
  const isAdvertiser = role === 'advertiser';
  const isAdmin = role === 'admin';

  const [userMenuRendered, setUserMenuRendered] = useState(false);
  const [userMenuPhase, setUserMenuPhase] = useState('');
  const [tickerIndex, setTickerIndex] = useState(0);
  const [jumpQuery, setJumpQuery] = useState('');
  const [jumpOpen, setJumpOpen] = useState(false);
  const [mobileAdminDrawerOpen, setMobileAdminDrawerOpen] = useState(false);
  const userMenuRef = useRef(null);
  const jumpRef = useRef(null);
  const closeTimerRef = useRef(null);

  const tickerList = t(`nav.tickers.${role}`);
  const tickerItems = Array.isArray(tickerList) && tickerList.length > 0
    ? tickerList
    : [{ text: 'Verified 15s recall checks', time: 'Gursha' }];

  const jumpDestinations = useMemo(() => {
    if (isAdmin) {
      return [
        { label: t('nav.controlRoom'), path: '/admin', hint: t('common.etb') },
        { label: t('nav.disbursementQueue'), path: '/admin/payouts', hint: 'Telebirr / CBE' },
        { label: t('nav.bankDeposits'), path: '/admin/deposits', hint: 'FT Proof' },
        { label: t('nav.campaignModeration'), path: '/admin/campaigns', hint: t('common.campaigns', 'Ads') },
        { label: t('nav.userDirectory'), path: '/admin/users', hint: 'RBAC' },
        { label: t('nav.supportTickets'), path: '/admin/tickets', hint: 'GRS' },
        { label: t('nav.auditLogs'), path: '/admin/audit-logs', hint: 'Audit' },
        { label: t('nav.campaignOversight'), path: '/advertiser', hint: t('common.analytics') },
        { label: t('nav.accountSettings'), path: '/settings', hint: t('profile.title') },
        { label: t('nav.publicLandingPage'), path: '/', hint: 'Gursha' },
      ];
    }
    if (isAdvertiser) {
      return [
        { label: t('nav.overviewAndCampaigns'), path: '/advertiser', hint: 'CPV' },
        { label: t('nav.audienceAndRetention'), path: '/advertiser/analytics', hint: t('common.analytics') },
        { label: t('nav.sessionReports'), path: '/advertiser/reports', hint: 'CSV' },
        { label: t('nav.accountSettings'), path: '/settings', hint: t('profile.title') },
        { label: t('nav.publicLandingPage'), path: '/', hint: 'Gursha' },
      ];
    }
    return [
      { label: t('nav.questsAndEarn'), path: '/feed', hint: t('common.etb') },
      { label: t('nav.cashoutShop'), path: '/wallet', hint: 'Telebirr / CBE' },
      { label: t('nav.profileAndDemo'), path: '/settings', hint: t('profile.title') },
      { label: t('nav.publicLandingPage'), path: '/', hint: 'Gursha' },
    ];
  }, [isAdmin, isAdvertiser, t]);

  const filteredJumps = useMemo(() => {
    const q = jumpQuery.trim().toLowerCase();
    if (!q) return jumpDestinations;
    return jumpDestinations.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)
    );
  }, [jumpQuery, jumpDestinations]);

  const openMenu = useCallback(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setUserMenuRendered(true);
    requestAnimationFrame(() => setUserMenuPhase('is-open'));
  }, []);

  const closeMenu = useCallback(() => {
    setUserMenuPhase('is-closing');
    const closeMs =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--dropdown-close-dur')
      ) || 150;
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setUserMenuPhase('');
      setUserMenuRendered(false);
    }, closeMs);
  }, []);

  const toggleMenu = () => {
    if (userMenuPhase === 'is-open') closeMenu();
    else openMenu();
  };

  useEffect(() => {
    setTickerIndex(0);
    const timer = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % tickerItems.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [tickerItems.length]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        closeMenu();
      }
      if (jumpRef.current && !jumpRef.current.contains(e.target)) {
        setJumpOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [closeMenu]);

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const currentActivity = tickerItems[tickerIndex % tickerItems.length];

  const desktopLinkClass = (activeTone = 'emerald') => ({ isActive }) => {
    const activeStyles = {
      emerald: 'bg-white/[0.06] text-white border-white/[0.12] border-l-2 border-l-emerald-400',
      amber: 'bg-white/[0.06] text-white border-white/[0.12] border-l-2 border-l-emerald-400',
      purple: 'bg-white/[0.06] text-white border-white/[0.12] border-l-2 border-l-emerald-400',
      cyan: 'bg-white/[0.06] text-white border-white/[0.12] border-l-2 border-l-emerald-400',
      neutral: 'bg-white/[0.06] text-white border-white/[0.12]',
    };
    return `flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors border text-xs font-medium ${
      isActive
        ? activeStyles[activeTone] || activeStyles.neutral
        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03] border-transparent'
    }`;
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950 relative">
      {/* ========================================================
          1. COMPACT MATTE TOP HEADER
          ======================================================== */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.08] bg-[#09090b]/95 backdrop-blur-xl px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-5 flex-1 min-w-0">
          {/* Mobile Brand Logo routed to Actor Home */}
          <Link
            to={homeRoute}
            aria-label="Gursha"
            className="flex items-center gap-2 lg:hidden shrink-0 group"
          >
            <GurshaLogo size="sm" showWordmark={false} className="sm:hidden" />
            <GurshaLogo size="sm" className="hidden sm:inline-flex" />
          </Link>

          {/* Quick Jump / Workspace Search (Desktop) */}
          <div ref={jumpRef} className="relative hidden lg:block w-60 xl:w-72">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
              <IconSearch className="w-3.5 h-3.5" />
            </span>
            <input
              type="text"
              value={jumpQuery}
              onFocus={() => setJumpOpen(true)}
              onChange={(e) => {
                setJumpQuery(e.target.value);
                setJumpOpen(true);
              }}
              placeholder={t('nav.jumpPlaceholder')}
              aria-label={t('nav.jumpPlaceholder')}
              className="w-full pl-8 pr-10 py-1.5 text-xs rounded-lg bg-[#111113] border border-white/[0.08] focus:border-emerald-500/50 focus:outline-none text-zinc-200 placeholder-zinc-500 transition-colors"
            />
            <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none">
              <kbd className="text-[10px] font-mono text-zinc-500 px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">
                /
              </kbd>
            </span>

            {jumpOpen && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-[#111113] border border-white/[0.1] shadow-2xl py-1.5 z-50">
                {filteredJumps.length === 0 ? (
                  <p className="px-3 py-2 text-[11px] text-zinc-500">{t('nav.noMatchingViews')}</p>
                ) : (
                  filteredJumps.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        setJumpOpen(false);
                        setJumpQuery('');
                        navigate(item.path);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-white/[0.05] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="text-xs font-medium text-zinc-200">{item.label}</span>
                      <span className="text-[10px] font-mono text-zinc-500">{item.hint}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Role-Specific Live Activity Line */}
          <div className="hidden xl:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#111113] border border-white/[0.07] text-xs max-w-md min-w-0">
            <span className="block min-w-0 truncate text-zinc-300 font-medium">
              <TextSwap text={currentActivity.text} className="truncate max-w-full align-bottom" />
            </span>
            <span className="text-[10px] text-zinc-500 font-mono shrink-0 ml-auto pl-2.5 border-l border-white/[0.07]">
              {currentActivity.time}
            </span>
          </div>
        </div>

        {/* Right Section: Language Toggle + Actor Quick Action + Account Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <LanguageToggle />

          {isViewer && <LiveBalanceBadge />}

          {isAdvertiser && (
            <Link
              to="/advertiser"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors"
            >
              <IconBuilding className="w-3.5 h-3.5" />
              <span>{t('nav.campaignPortal')}</span>
            </Link>
          )}

          {isAdmin && (
            <Link
              to="/admin/payouts"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors"
            >
              <IconZap className="w-3.5 h-3.5" />
              <span>{t('nav.disbursementQueue')}</span>
            </Link>
          )}

          {user && (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={toggleMenu}
                aria-expanded={userMenuPhase === 'is-open'}
                className="flex items-center gap-1 sm:gap-2 p-1 sm:pl-1.5 sm:pr-2.5 rounded-lg border border-white/[0.08] hover:border-white/[0.16] bg-[#111113] hover:bg-[#16161a] transition-colors focus:outline-none"
              >
                <div className="w-7 h-7 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center text-xs font-bold font-mono">
                  {userInitials}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-white max-w-[96px] truncate leading-tight">
                    {user.name}
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono leading-tight">
                    {roleLabel}
                  </span>
                </div>
                <IconChevronDown className="w-3.5 h-3.5 text-zinc-400 ml-0.5" />
              </button>

              {userMenuRendered && (
                <div
                  data-origin="top-right"
                  className={`t-dropdown ${userMenuPhase} absolute right-0 mt-2 w-60 bg-[#111113] rounded-xl shadow-2xl border border-white/[0.1] py-2 z-50`}
                >
                  <div className="px-4 py-2.5 border-b border-white/[0.07]">
                    <p className="text-xs font-bold text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-zinc-400 font-mono truncate">{user.phone}</p>
                    <div className="mt-1.5 flex items-center gap-2 text-[10px] font-mono">
                      <span className="uppercase tracking-wider text-emerald-400 font-semibold">
                        {roleLabel}
                      </span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-500">ID #{user.id}</span>
                    </div>
                  </div>

                  <div className="py-1 text-xs text-zinc-300">
                    {isViewer && (
                      <>
                        <Link
                          to="/feed"
                          onClick={closeMenu}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                        >
                          <IconPlay className="w-4 h-4 text-emerald-400" />
                          <span>{t('nav.questsAndEarn')}</span>
                        </Link>
                        <Link
                          to="/wallet"
                          onClick={closeMenu}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                        >
                          <IconWallet className="w-4 h-4 text-zinc-400" />
                          <span>{t('nav.cashoutShop')}</span>
                        </Link>
                      </>
                    )}

                    {(isAdvertiser || isAdmin) && (
                      <Link
                        to="/advertiser"
                        onClick={closeMenu}
                        className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                      >
                        <IconBuilding className="w-4 h-4 text-emerald-400" />
                        <span>{isAdmin ? t('nav.campaignOversight') : t('nav.campaignPortal')}</span>
                      </Link>
                    )}

                    {isAdmin && (
                      <>
                        <Link
                          to="/admin"
                          onClick={closeMenu}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                        >
                          <IconShieldCheck className="w-4 h-4 text-emerald-400" />
                          <span>{t('nav.controlRoom')}</span>
                        </Link>
                        <Link
                          to="/admin/payouts"
                          onClick={closeMenu}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                        >
                          <IconZap className="w-4 h-4 text-zinc-400" />
                          <span>{t('nav.disbursementQueue')}</span>
                        </Link>
                        <Link
                          to="/admin/deposits"
                          onClick={closeMenu}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                        >
                          <IconCoins className="w-4 h-4 text-zinc-400" />
                          <span>{t('nav.bankDeposits')}</span>
                        </Link>
                        <Link
                          to="/admin/campaigns"
                          onClick={closeMenu}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                        >
                          <IconBuilding className="w-4 h-4 text-zinc-400" />
                          <span>{t('nav.campaignModeration')}</span>
                        </Link>
                        <Link
                          to="/admin/users"
                          onClick={closeMenu}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                        >
                          <IconUser className="w-4 h-4 text-zinc-400" />
                          <span>{t('nav.userDirectory')}</span>
                        </Link>
                        <Link
                          to="/admin/tickets"
                          onClick={closeMenu}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                        >
                          <IconShieldCheck className="w-4 h-4 text-zinc-400" />
                          <span>{t('nav.supportTickets')}</span>
                        </Link>
                        <Link
                          to="/admin/audit-logs"
                          onClick={closeMenu}
                          className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                        >
                          <IconShieldCheck className="w-4 h-4 text-zinc-400" />
                          <span>{t('nav.auditLogs')}</span>
                        </Link>
                      </>
                    )}

                    <Link
                      to="/settings"
                      onClick={closeMenu}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-white/[0.05] hover:text-white transition"
                    >
                      <IconUser className="w-4 h-4 text-zinc-400" />
                      <span>{t('nav.accountSettings')}</span>
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => {
                        closeMenu();
                        onLogout?.();
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition"
                    >
                      <IconLogOut className="w-4 h-4 text-rose-400" />
                      <span>{t('common.signOut')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* ========================================================
          2. MAIN BODY (Actor Sidebar Rail + Content Canvas)
          ======================================================== */}
      <div className="flex flex-1 min-h-[calc(100vh-4rem)] relative">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:flex w-60 flex-col justify-between border-r border-white/[0.08] bg-[#09090b] p-4 shrink-0">
          <div className="space-y-6">
            <Link to={homeRoute} className="flex items-center px-1.5 group">
              <GurshaLogo size="md" showTagline />
            </Link>

            <nav className="space-y-1.5">
              {isViewer && (
                <>
                  <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-500 px-3 block mb-1">
                    {t('nav.viewerWorkspace')}
                  </span>
                  <NavLink to="/feed" className={desktopLinkClass('emerald')}>
                    <div className="flex items-center gap-2.5">
                      <IconTarget className="w-4 h-4 shrink-0" />
                      <span>{t('nav.questsAndEarn')}</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400">{t('common.etb')}</span>
                  </NavLink>

                  <NavLink to="/wallet" className={desktopLinkClass('amber')}>
                    <div className="flex items-center gap-2.5">
                      <IconZap className="w-4 h-4 shrink-0" />
                      <span>{t('nav.cashoutShop')}</span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-400">T+0</span>
                  </NavLink>
                </>
              )}

              {isAdvertiser && (
                <>
                  <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-500 px-3 block mb-1">
                    {t('nav.advertiserSuite')}
                  </span>
                  <NavLink to="/advertiser" end className={desktopLinkClass('emerald')}>
                    <div className="flex items-center gap-2.5">
                      <IconBuilding className="w-4 h-4 shrink-0" />
                      <span>{t('nav.overviewAndCampaigns')}</span>
                    </div>
                  </NavLink>
                  <NavLink to="/advertiser/analytics" className={desktopLinkClass('cyan')}>
                    <div className="flex items-center gap-2.5">
                      <IconTarget className="w-4 h-4 shrink-0" />
                      <span>{t('nav.audienceAndRetention')}</span>
                    </div>
                  </NavLink>
                  <NavLink to="/advertiser/reports" className={desktopLinkClass('amber')}>
                    <div className="flex items-center gap-2.5">
                      <IconShieldCheck className="w-4 h-4 shrink-0" />
                      <span>{t('nav.sessionReports')}</span>
                    </div>
                  </NavLink>
                </>
              )}

              {isAdmin && (
                <>
                  <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-500 px-3 block mb-1">
                    {t('nav.operations')}
                  </span>
                  <NavLink to="/admin" end className={desktopLinkClass('emerald')}>
                    <div className="flex items-center gap-2.5">
                      <IconShieldCheck className="w-4 h-4 shrink-0" />
                      <span>{t('nav.controlRoom')}</span>
                    </div>
                  </NavLink>
                  <NavLink to="/admin/payouts" className={desktopLinkClass('amber')}>
                    <div className="flex items-center gap-2.5">
                      <IconZap className="w-4 h-4 shrink-0" />
                      <span>{t('nav.disbursementQueue')}</span>
                    </div>
                  </NavLink>
                  <NavLink to="/admin/deposits" className={desktopLinkClass('emerald')}>
                    <div className="flex items-center gap-2.5">
                      <IconCoins className="w-4 h-4 shrink-0" />
                      <span>{t('nav.bankDeposits')}</span>
                    </div>
                  </NavLink>
                  <NavLink to="/admin/campaigns" className={desktopLinkClass('emerald')}>
                    <div className="flex items-center gap-2.5">
                      <IconPlay className="w-4 h-4 shrink-0" />
                      <span>{t('nav.campaignModeration')}</span>
                    </div>
                  </NavLink>
                  <NavLink to="/admin/users" className={desktopLinkClass('cyan')}>
                    <div className="flex items-center gap-2.5">
                      <IconUser className="w-4 h-4 shrink-0" />
                      <span>{t('nav.userDirectory')}</span>
                    </div>
                  </NavLink>
                  <NavLink to="/admin/tickets" className={desktopLinkClass('amber')}>
                    <div className="flex items-center gap-2.5">
                      <IconShieldCheck className="w-4 h-4 shrink-0" />
                      <span>{t('nav.supportTickets')}</span>
                    </div>
                  </NavLink>
                  <NavLink to="/admin/audit-logs" className={desktopLinkClass('purple')}>
                    <div className="flex items-center gap-2.5">
                      <IconTarget className="w-4 h-4 shrink-0" />
                      <span>{t('nav.auditLogs')}</span>
                    </div>
                  </NavLink>

                  <div className="pt-3 mt-2 border-t border-white/[0.06]">
                    <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-500 px-3 block mb-1.5">
                      {t('nav.oversight')}
                    </span>
                    <NavLink to="/advertiser" className={desktopLinkClass('purple')}>
                      <div className="flex items-center gap-2.5">
                        <IconBuilding className="w-4 h-4 shrink-0" />
                        <span>{t('nav.campaignOversight')}</span>
                      </div>
                    </NavLink>
                  </div>
                </>
              )}

              <div className="pt-2 border-t border-white/[0.06] mt-2">
                <NavLink to="/settings" className={desktopLinkClass('neutral')}>
                  <div className="flex items-center gap-2.5">
                    <IconSettings className="w-4 h-4 shrink-0" />
                    <span>{isViewer ? t('nav.profileAndDemo') : t('nav.accountSettings')}</span>
                  </div>
                </NavLink>
              </div>
            </nav>
          </div>

          {/* Bottom Role Rail & Actor Dock */}
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[#111113] border border-white/[0.07] space-y-1.5">
              {isViewer && (
                <>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-zinc-400">{t('nav.dock.cashoutGate')}</span>
                    <span className="font-semibold text-emerald-400 font-mono">100 {t('common.etb')}</span>
                  </div>
                  <p className="text-[10px] font-mono text-zinc-500">
                    {t('nav.dock.railsSummary')}
                  </p>
                </>
              )}

              {isAdvertiser && (
                <>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-zinc-400">{t('nav.dock.escrowEngine')}</span>
                    <span className="font-semibold text-emerald-400 font-mono">{t('nav.dock.verifiedCpv')}</span>
                  </div>
                  <p className="text-[10px] font-mono text-zinc-500">
                    {t('nav.dock.chapaProof')}
                  </p>
                </>
              )}

              {isAdmin && (
                <>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-zinc-400">{t('nav.dock.platformLedger')}</span>
                    <span className="font-semibold text-emerald-400 font-mono">{t('nav.dock.balanced')}</span>
                  </div>
                  <p className="text-[10px] font-mono text-zinc-500">
                    {t('nav.dock.doubleEntryGate')}
                  </p>
                </>
              )}
            </div>

            {user && (
              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 flex items-center justify-center text-xs font-bold font-mono shrink-0">
                    {userInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                    <p className="text-[10px] font-mono text-zinc-500 truncate">{roleLabel}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onLogout?.()}
                  title={t('common.signOut')}
                  aria-label={t('common.signOut')}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-white/[0.04] transition-colors shrink-0"
                >
                  <IconLogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content View */}
        <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto p-4 pb-24 sm:p-6 sm:pb-28 lg:p-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* ========================================================
          3. ROLE-SCOPED MOBILE BOTTOM BAR + ADMIN OPERATIONS DRAWER
          ======================================================== */}
      {isAdmin && mobileAdminDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-black/70 backdrop-blur-xs"
          onClick={() => setMobileAdminDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {isAdmin && mobileAdminDrawerOpen && (
        <div
          role="dialog"
          aria-label={t('nav.operations')}
          className="lg:hidden fixed bottom-16 inset-x-0 z-40 bg-[#09090b] border-t border-white/[0.1] px-4 py-4 shadow-2xl space-y-2.5"
        >
          <div className="flex items-center justify-between px-1 pb-1 border-b border-white/[0.06]">
            <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-400">
              {t('nav.operations')}
            </span>
            <button
              type="button"
              onClick={() => setMobileAdminDrawerOpen(false)}
              aria-label={t('common.close', 'Close')}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { to: '/admin/deposits', label: t('nav.bankDeposits'), icon: IconCoins },
              { to: '/admin/campaigns', label: t('nav.campaignModeration'), icon: IconPlay },
              { to: '/admin/users', label: t('nav.userDirectory'), icon: IconUser },
              { to: '/admin/tickets', label: t('nav.supportTickets'), icon: IconShieldCheck },
              { to: '/admin/audit-logs', label: t('nav.auditLogs'), icon: IconTarget },
              { to: '/advertiser', label: t('nav.campaignOversight'), icon: IconBuilding },
            ].map(({ to, label, icon: DrawerIcon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileAdminDrawerOpen(false)}
                className={({ isActive }) =>
                  `min-h-[44px] px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
                    isActive
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/[0.08] bg-white/[0.03] text-zinc-200 hover:bg-white/[0.06]'
                  }`
                }
              >
                <DrawerIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      )}

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#09090b] border-t border-white/[0.08] h-16 px-2 flex items-center justify-around text-center select-none">
        {isViewer && (
          <>
            <NavLink
              to="/feed"
              className={({ isActive }) =>
                `min-h-[44px] px-3 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  isActive ? 'text-emerald-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
                }`
              }
            >
              <IconTarget className="w-5 h-5" />
              <span>{t('nav.questsMobile')}</span>
            </NavLink>

            <NavLink
              to="/wallet"
              className={({ isActive }) =>
                `min-h-[44px] px-3 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  isActive ? 'text-emerald-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
                }`
              }
            >
              <IconZap className="w-5 h-5" />
              <span>{t('nav.cashoutMobile')}</span>
            </NavLink>
          </>
        )}

        {isAdvertiser && (
          <>
            <NavLink
              to="/advertiser"
              end
              className={({ isActive }) =>
                `min-h-[44px] px-2 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  isActive ? 'text-emerald-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
                }`
              }
            >
              <IconBuilding className="w-5 h-5" />
              <span>{t('nav.campaignsMobile')}</span>
            </NavLink>
            <NavLink
              to="/advertiser/analytics"
              className={({ isActive }) =>
                `min-h-[44px] px-2 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  isActive ? 'text-emerald-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
                }`
              }
            >
              <IconTarget className="w-5 h-5" />
              <span>{t('nav.analyticsMobile')}</span>
            </NavLink>
            <NavLink
              to="/advertiser/reports"
              className={({ isActive }) =>
                `min-h-[44px] px-2 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  isActive ? 'text-emerald-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
                }`
              }
            >
              <IconShieldCheck className="w-5 h-5" />
              <span>{t('nav.reportsMobile')}</span>
            </NavLink>
          </>
        )}

        {isAdmin && (
          <>
            <NavLink
              to="/admin"
              end
              onClick={() => setMobileAdminDrawerOpen(false)}
              className={({ isActive }) =>
                `min-h-[44px] px-2 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  isActive ? 'text-emerald-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
                }`
              }
            >
              <IconShieldCheck className="w-5 h-5" />
              <span>{t('nav.controlMobile')}</span>
            </NavLink>

            <NavLink
              to="/admin/payouts"
              onClick={() => setMobileAdminDrawerOpen(false)}
              className={({ isActive }) =>
                `min-h-[44px] px-2 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  isActive ? 'text-emerald-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
                }`
              }
            >
              <IconZap className="w-5 h-5" />
              <span>{t('nav.payoutsMobile')}</span>
            </NavLink>

            <NavLink
              to="/admin/deposits"
              onClick={() => setMobileAdminDrawerOpen(false)}
              className={({ isActive }) =>
                `min-h-[44px] px-2 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  isActive ? 'text-emerald-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
                }`
              }
            >
              <IconCoins className="w-5 h-5" />
              <span>{t('nav.depositsMobile')}</span>
            </NavLink>

            <button
              type="button"
              onClick={() => setMobileAdminDrawerOpen((prev) => !prev)}
              aria-expanded={mobileAdminDrawerOpen}
              className={`min-h-[44px] px-2 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                mobileAdminDrawerOpen ? 'text-emerald-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <IconFilter className="w-5 h-5" />
              <span>{t('nav.moreMobile')}</span>
            </button>
          </>
        )}

        <NavLink
          to="/settings"
          onClick={() => setMobileAdminDrawerOpen(false)}
          className={({ isActive }) =>
            `min-h-[44px] px-2 flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
              isActive ? 'text-white scale-105' : 'text-zinc-400 hover:text-zinc-200'
            }`
          }
        >
          <IconSettings className="w-5 h-5" />
          <span>{isViewer ? t('nav.profileMobile') : t('nav.settingsMobile')}</span>
        </NavLink>
      </nav>
    </div>
  );
}
