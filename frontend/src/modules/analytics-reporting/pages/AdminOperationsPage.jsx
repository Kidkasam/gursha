import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchAuditLogsApi,
  fetchSupportTicketsApi,
  updateSupportTicketApi,
} from '@/shared/api/adminOperationsApi';
import { formatDate } from '@/shared/utils';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import {
  Button,
  Dropdown,
  IconRefresh,
  IconSearch,
  IconShieldCheck,
  KpiSparklineCard,
  Modal,
  SlidingTabs,
  StatusPill,
} from '@/shared/ui';

export default function AdminOperationsPage({ section = 'tickets' }) {
  const { showToast } = useToast();
  const { t } = useTranslation();
  const isTickets = section === 'tickets';

  // Support tickets state
  const [tickets, setTickets] = useState([]);
  const [ticketMeta, setTicketMeta] = useState(null);
  const [ticketSummary, setTicketSummary] = useState({
    total: 0,
    open: 0,
    in_progress: 0,
    resolved: 0,
    closed: 0,
  });
  const [ticketStatus, setTicketStatus] = useState('all');
  const [ticketTopic, setTicketTopic] = useState('all');
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketPage, setTicketPage] = useState(1);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [modalStatus, setModalStatus] = useState('in_progress');
  const [modalNotes, setModalNotes] = useState('');
  const [savingTicket, setSavingTicket] = useState(false);

  // Audit logs state
  const [logs, setLogs] = useState([]);
  const [logMeta, setLogMeta] = useState(null);
  const [logActions, setLogActions] = useState([]);
  const [logActionFilter, setLogActionFilter] = useState('all');
  const [logSearch, setLogSearch] = useState('');
  const [logPage, setLogPage] = useState(1);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [expandedLogId, setExpandedLogId] = useState(null);

  const loadTickets = useCallback(
    async (page = ticketPage) => {
      setLoadingTickets(true);
      try {
        const res = await fetchSupportTicketsApi({
          status: ticketStatus,
          topic: ticketTopic,
          q: ticketSearch.trim() || undefined,
          page,
          per_page: 25,
        });
        setTickets(Array.isArray(res?.data) ? res.data : []);
        setTicketMeta(res?.meta ?? null);
        if (res?.summary) {
          setTicketSummary(res.summary);
        }
      } catch (err) {
        showToast(err?.response?.data?.message || t('adminOps.loadTicketsErr'), 'error');
      } finally {
        setLoadingTickets(false);
      }
    },
    [ticketPage, ticketStatus, ticketTopic, ticketSearch, showToast, t]
  );

  const loadLogs = useCallback(
    async (page = logPage) => {
      setLoadingLogs(true);
      try {
        const res = await fetchAuditLogsApi({
          action: logActionFilter,
          q: logSearch.trim() || undefined,
          page,
          per_page: 30,
        });
        setLogs(Array.isArray(res?.data) ? res.data : []);
        setLogMeta(res?.meta ?? null);
        setLogActions(Array.isArray(res?.actions) ? res.actions : []);
      } catch (err) {
        showToast(err?.response?.data?.message || t('adminOps.loadAuditErr'), 'error');
      } finally {
        setLoadingLogs(false);
      }
    },
    [logPage, logActionFilter, logSearch, showToast, t]
  );

  useEffect(() => {
    if (isTickets) {
      loadTickets(ticketPage);
    } else {
      loadLogs(logPage);
    }
  }, [isTickets, loadTickets, loadLogs, ticketPage, logPage]);

  const handleOpenTicket = (ticket) => {
    setSelectedTicket(ticket);
    setModalStatus(ticket.status || 'open');
    setModalNotes(ticket.admin_notes || '');
  };

  const handleSaveTicket = async (e) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSavingTicket(true);
    try {
      await updateSupportTicketApi(selectedTicket.id, {
        status: modalStatus,
        admin_notes: modalNotes,
      });
      showToast(t('adminOps.ticketUpdatedToast'), 'success');
      setSelectedTicket(null);
      await loadTickets(ticketPage);
    } catch (err) {
      showToast(err?.response?.data?.message || t('adminOps.ticketUpdateErr'), 'error');
    } finally {
      setSavingTicket(false);
    }
  };

  const ticketTone = (status) => {
    if (status === 'resolved') return 'emerald';
    if (status === 'in_progress') return 'cyan';
    if (status === 'closed') return 'neutral';
    return 'amber';
  };

  const busy = isTickets ? loadingTickets : loadingLogs;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header + Route Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 mb-1">
            {isTickets ? t('adminOps.ticketsEyebrow') : t('adminOps.auditEyebrow')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {isTickets ? t('adminOps.ticketsTitle') : t('adminOps.auditTitle')}
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            {isTickets ? t('adminOps.ticketsSub') : t('adminOps.auditSub')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#111113] p-0.5 text-xs">
            <Link
              to="/admin/tickets"
              className={`px-3 py-1.5 rounded-md transition-colors ${
                isTickets ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t('nav.supportTickets')}
            </Link>
            <Link
              to="/admin/audit-logs"
              className={`px-3 py-1.5 rounded-md transition-colors ${
                !isTickets ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t('nav.auditLogs')}
            </Link>
          </div>

          <Button
            variant="secondary"
            size="sm"
            loading={busy}
            disabled={busy}
            onClick={() => (isTickets ? loadTickets(ticketPage) : loadLogs(logPage))}
            className="bg-[#111113] border-white/[0.08] text-zinc-200 hover:text-white rounded-lg"
          >
            <IconRefresh className="w-3.5 h-3.5" />
            <span>{t('common.refresh')}</span>
          </Button>
        </div>
      </div>

      {/* SECTION 1: SUPPORT TICKETS */}
      {isTickets && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiSparklineCard
              label={t('adminOps.totalTickets')}
              value={String(ticketSummary.total)}
              tone="cyan"
              icon={<IconShieldCheck className="w-4 h-4" />}
            />
            <KpiSparklineCard
              label={t('adminOps.openTickets')}
              value={String(ticketSummary.open)}
              tone="amber"
              icon={<IconShieldCheck className="w-4 h-4" />}
            />
            <KpiSparklineCard
              label={t('adminOps.inProgressTickets')}
              value={String(ticketSummary.in_progress)}
              tone="purple"
              icon={<IconShieldCheck className="w-4 h-4" />}
            />
            <KpiSparklineCard
              label={t('adminOps.resolvedTickets')}
              value={String(ticketSummary.resolved + ticketSummary.closed)}
              tone="emerald"
              icon={<IconShieldCheck className="w-4 h-4" />}
            />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <SlidingTabs
              tabs={[
                { id: 'all', label: `${t('common.all')} (${ticketSummary.total})` },
                { id: 'open', label: `${t('adminOps.statusOpen')} (${ticketSummary.open})` },
                { id: 'in_progress', label: `${t('adminOps.statusInProgress')} (${ticketSummary.in_progress})` },
                { id: 'resolved', label: `${t('adminOps.statusResolved')} (${ticketSummary.resolved})` },
                { id: 'closed', label: `${t('adminOps.statusClosed')} (${ticketSummary.closed})` },
              ]}
              activeId={ticketStatus}
              onChange={(next) => {
                setTicketStatus(next);
                setTicketPage(1);
              }}
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-36">
                <Dropdown
                  value={ticketTopic}
                  onChange={(e) => {
                    setTicketTopic(e.target.value);
                    setTicketPage(1);
                  }}
                  options={[
                    { value: 'all', label: t('adminOps.allTopics') },
                    { value: 'viewer', label: t('landing.contactSection.tabViewer') },
                    { value: 'payout', label: t('landing.contactSection.tabPayout') },
                    { value: 'advertiser', label: t('landing.contactSection.tabBrands') },
                  ]}
                />
              </div>

              <div className="relative w-full sm:w-64">
                <IconSearch className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={ticketSearch}
                  onChange={(e) => {
                    setTicketSearch(e.target.value);
                    setTicketPage(1);
                  }}
                  placeholder={t('adminOps.searchTicketsPlaceholder')}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#111113] pl-8 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-white/[0.06] text-xs">
                <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
                  <tr>
                    <th className="px-4 py-3">{t('adminOps.colCodeTopic')}</th>
                    <th className="px-4 py-3">{t('adminOps.colSender')}</th>
                    <th className="px-4 py-3">{t('adminOps.colMessage')}</th>
                    <th className="px-4 py-3">{t('admin.colStatus')}</th>
                    <th className="px-4 py-3 text-right">{t('admin.colActions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                  {loadingTickets && tickets.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-5 py-10 text-center text-zinc-500 font-mono">
                        {t('common.loading')}
                      </td>
                    </tr>
                  ) : tickets.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-5 py-10 text-center text-zinc-500">
                        {t('adminOps.noTicketsFound')}
                      </td>
                    </tr>
                  ) : (
                    tickets.map((ticket) => (
                      <tr key={ticket.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-emerald-400">
                            {ticket.ticket_code}
                          </div>
                          <div className="text-[11px] text-zinc-500 uppercase font-mono">
                            {ticket.topic}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">{ticket.name}</div>
                          <div className="text-[11px] font-mono text-zinc-400">{ticket.contact}</div>
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          <p className="text-zinc-200 line-clamp-2">{ticket.message}</p>
                          {ticket.admin_notes && (
                            <p className="text-[11px] text-amber-300/90 mt-1 line-clamp-1 font-mono">
                              {ticket.admin_notes}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill status={ticket.status} tone={ticketTone(ticket.status)} />
                          {ticket.created_at && (
                            <p className="text-[10px] text-zinc-500 font-mono mt-1">
                              {formatDate(ticket.created_at)}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleOpenTicket(ticket)}
                            className="bg-[#09090b] border-white/[0.1] text-zinc-200 hover:text-white text-[11px]"
                          >
                            {t('adminOps.reviewTicketBtn')}
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {ticketMeta && ticketMeta.last_page > 1 && (
              <div className="px-4 py-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400 font-mono">
                <span>
                  {t('common.showingRange', {
                    from: (ticketMeta.current_page - 1) * ticketMeta.per_page + 1,
                    to: Math.min(ticketMeta.total, ticketMeta.current_page * ticketMeta.per_page),
                    total: ticketMeta.total,
                    page: ticketMeta.current_page,
                    lastPage: ticketMeta.last_page,
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={ticketMeta.current_page <= 1}
                    onClick={() => setTicketPage((p) => Math.max(1, p - 1))}
                  >
                    {t('common.prev')}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={ticketMeta.current_page >= ticketMeta.last_page}
                    onClick={() => setTicketPage((p) => p + 1)}
                  >
                    {t('common.next')}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* SECTION 2: AUDIT LOGS */}
      {!isTickets && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="w-full sm:w-64">
              <Dropdown
                value={logActionFilter}
                onChange={(e) => {
                  setLogActionFilter(e.target.value);
                  setLogPage(1);
                }}
                options={[
                  { value: 'all', label: t('adminOps.allActions') },
                  ...logActions.map((act) => ({ value: act, label: act })),
                ]}
              />
            </div>

            <div className="relative w-full sm:w-72">
              <IconSearch className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => {
                  setLogSearch(e.target.value);
                  setLogPage(1);
                }}
                placeholder={t('adminOps.searchAuditPlaceholder')}
                className="w-full rounded-lg border border-white/[0.08] bg-[#111113] pl-8 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50"
              />
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-white/[0.06] text-xs">
                <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
                  <tr>
                    <th className="px-4 py-3">{t('adminOps.colTimestamp')}</th>
                    <th className="px-4 py-3">{t('adminOps.colEventAction')}</th>
                    <th className="px-4 py-3">{t('adminOps.colActor')}</th>
                    <th className="px-4 py-3">{t('adminOps.colTargetIp')}</th>
                    <th className="px-4 py-3 text-right">{t('adminOps.colPayload')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                  {loadingLogs && logs.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-5 py-10 text-center text-zinc-500 font-mono">
                        {t('common.loading')}
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-5 py-10 text-center text-zinc-500">
                        {t('adminOps.noAuditFound')}
                      </td>
                    </tr>
                  ) : (
                    logs.map((entry) => {
                      const expanded = expandedLogId === entry.id;
                      return (
                        <React.Fragment key={entry.id}>
                          <tr className="hover:bg-white/[0.02] transition-colors">
                            <td className="px-4 py-3 font-mono text-[11px] text-zinc-400">
                              {entry.created_at ? formatDate(entry.created_at) : `#${entry.id}`}
                            </td>
                            <td className="px-4 py-3">
                              <StatusPill status={entry.action} tone="cyan" />
                            </td>
                            <td className="px-4 py-3">
                              {entry.actor ? (
                                <div>
                                  <div className="font-semibold text-white">{entry.actor.name}</div>
                                  <div className="text-[11px] font-mono text-zinc-500">
                                    #{entry.actor.id} · {entry.actor.role}
                                  </div>
                                </div>
                              ) : (
                                <span className="font-mono text-zinc-500">{t('adminOps.systemActor')}</span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px]">
                              <div className="text-zinc-200">
                                {entry.target_type ? `${entry.target_type} #${entry.target_id}` : '—'}
                              </div>
                              <div className="text-zinc-500">{entry.ip_address || '—'}</div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => setExpandedLogId(expanded ? null : entry.id)}
                                className="bg-[#09090b] border-white/[0.1] text-zinc-200 hover:text-white text-[11px]"
                              >
                                {expanded ? t('adminOps.hideJsonBtn') : t('adminOps.inspectJsonBtn')}
                              </Button>
                            </td>
                          </tr>
                          {expanded && (
                            <tr className="bg-[#09090b]">
                              <td colSpan="5" className="px-4 py-3">
                                <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap">
                                  {JSON.stringify(entry.payload || {}, null, 2)}
                                </pre>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {logMeta && logMeta.last_page > 1 && (
              <div className="px-4 py-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400 font-mono">
                <span>
                  {t('common.showingRange', {
                    from: (logMeta.current_page - 1) * logMeta.per_page + 1,
                    to: Math.min(logMeta.total, logMeta.current_page * logMeta.per_page),
                    total: logMeta.total,
                    page: logMeta.current_page,
                    lastPage: logMeta.last_page,
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={logMeta.current_page <= 1}
                    onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                  >
                    {t('common.prev')}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={logMeta.current_page >= logMeta.last_page}
                    onClick={() => setLogPage((p) => p + 1)}
                  >
                    {t('common.next')}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Support Ticket Update Modal */}
      <Modal
        isOpen={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        title={selectedTicket ? `${selectedTicket.ticket_code} · ${selectedTicket.name}` : ''}
      >
        {selectedTicket && (
          <form onSubmit={handleSaveTicket} className="space-y-4">
            <div className="p-3 rounded-lg bg-[#09090b] border border-white/[0.08] space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
                <span>{selectedTicket.contact}</span>
                <span className="uppercase">{selectedTicket.topic}</span>
              </div>
              <p className="text-zinc-200 whitespace-pre-wrap leading-relaxed">
                {selectedTicket.message}
              </p>
            </div>

            <Dropdown
              label={t('admin.colStatus')}
              value={modalStatus}
              onChange={(e) => setModalStatus(e.target.value)}
              options={[
                { value: 'open', label: t('adminOps.statusOpen') },
                { value: 'in_progress', label: t('adminOps.statusInProgress') },
                { value: 'resolved', label: t('adminOps.statusResolved') },
                { value: 'closed', label: t('adminOps.statusClosed') },
              ]}
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                {t('adminOps.adminNotesLabel')}
              </label>
              <textarea
                rows={3}
                value={modalNotes}
                onChange={(e) => setModalNotes(e.target.value)}
                placeholder={t('adminOps.adminNotesPlaceholder')}
                className="w-full rounded-xl border border-white/[0.08] bg-[#09090b] p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setSelectedTicket(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                loading={savingTicket}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
              >
                {t('common.saveChanges')}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
