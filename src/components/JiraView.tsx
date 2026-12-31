import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  GitBranch,
  ListPlus,
  RefreshCw,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import type {
  ClaudeLaunchTarget,
  IntegrationStatus,
  JiraTicket,
  NavSection,
  TicketPriority,
  TicketStatus,
  TicketType,
} from '../types';
import { formatRelativeDate, generateBranchName, isSafeExternalUrl } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface JiraViewProps {
  lang: Language;
  tickets: JiraTicket[];
  onAddTicket: (ticket: Omit<JiraTicket, 'id' | 'updatedAt' | 'source'>) => void;
  onUpdateTicket: (id: string, patch: Partial<JiraTicket>) => void;
  onDeleteTicket: (id: string) => void;
  onSendToDaily: (ticket: JiraTicket) => void;
  onLaunchClaude: (target: ClaudeLaunchTarget) => void;
  integration: IntegrationStatus['jira'];
  syncing: boolean;
  syncError: string | null;
  onSyncJira: () => void;
  onNavigate: (section: NavSection) => void;
  showAddForm: boolean;
  setShowAddForm: (v: boolean) => void;
}

const PRIORITY_CLASS: Record<TicketPriority, string> = {
  critical: 'text-red-600 dark:text-red-400 font-medium',
  high: 'text-amber-600 dark:text-amber-400 font-medium',
  medium: 'text-slate-600 dark:text-slate-400',
  low: 'text-slate-500 dark:text-slate-500',
};

export function JiraView({
  lang,
  tickets,
  onAddTicket,
  onUpdateTicket,
  onDeleteTicket,
  onSendToDaily,
  onLaunchClaude,
  integration,
  syncing,
  syncError,
  onSyncJira,
  onNavigate,
  showAddForm,
  setShowAddForm,
}: JiraViewProps) {
  const t = TRANSLATIONS[lang];
  const j = t.jira;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [addedToDailyId, setAddedToDailyId] = useState<string | null>(null);

  const [key, setKey] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TicketType>('story');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [status, setStatus] = useState<TicketStatus>('in_progress');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = key.trim().toUpperCase();
    const cleanTitle = title.trim();
    if (!cleanKey || !cleanTitle) return;

    onAddTicket({
      key: cleanKey,
      title: cleanTitle,
      type,
      priority,
      status,
      branch: generateBranchName(cleanKey, cleanTitle, type),
      url: url.trim(),
      assignee: j.me,
      notes: notes.trim(),
    });

    setKey('');
    setTitle('');
    setUrl('');
    setNotes('');
    setShowAddForm(false);
  };

  const handleCopyBranchCmd = async (ticket: JiraTicket) => {
    try {
      await navigator.clipboard.writeText(`git checkout -b ${ticket.branch}`);
      setCopiedKey(ticket.id);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleQuickAddDaily = (ticket: JiraTicket) => {
    onSendToDaily(ticket);
    setAddedToDailyId(ticket.id);
    window.setTimeout(() => setAddedToDailyId(null), 1800);
  };

  const filteredTickets = tickets.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.key.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.branch.toLowerCase().includes(q) ||
      item.notes.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          {integration.configured ? (
            <span>
              {j.connectedPrefix}{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-100">
                {integration.host}
              </strong>{' '}
              · {j.serverSyncActive}
            </span>
          ) : (
            <span>
              {j.localModePrefix} <span className="font-mono">JIRA_*</span> {j.localModeMiddle}{' '}
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                {j.localModeLink}
              </button>
              .
            </span>
          )}
        </div>

        {integration.configured && (
          <button
            type="button"
            onClick={onSyncJira}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? j.syncing : j.syncBtn}
          </button>
        )}
      </div>

      {syncError && (
        <div
          role="alert"
          className="px-4 py-3 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg"
        >
          {syncError}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {j.formTitle}
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            >
              {j.cancel}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.keyLabel}
              </label>
              <input
                type="text"
                required
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="ENG-241"
                className="w-full px-3 py-2 text-sm font-mono uppercase bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-9">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.titleLabel}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={j.titlePlaceholder}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.typeLabel}
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TicketType)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="story">{t.ticketType.story}</option>
                <option value="bug">{t.ticketType.bug}</option>
                <option value="task">{t.ticketType.task}</option>
                <option value="chore">{t.ticketType.chore}</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.priorityLabel}
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="critical">{t.ticketPriority.critical}</option>
                <option value="high">{t.ticketPriority.high}</option>
                <option value="medium">{t.ticketPriority.medium}</option>
                <option value="low">{t.ticketPriority.low}</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.statusLabel}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TicketStatus)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="todo">{t.ticketStatus.todo}</option>
                <option value="in_progress">{t.ticketStatus.in_progress}</option>
                <option value="in_review">{t.ticketStatus.in_review}</option>
                <option value="done">{t.ticketStatus.done}</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.urlLabel}
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://team.atlassian.net/browse/ENG-241"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-12">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.notesLabel}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={j.notesPlaceholder}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 gap-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
              {j.suggestedBranch} {generateBranchName(key || 'KEY-1', title || 'feature', type)}
            </p>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {j.saveTicket}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={j.searchPlaceholder}
            aria-label={j.searchAria}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-md overflow-x-auto">
          {(['all', 'todo', 'in_progress', 'in_review', 'done'] as const).map((st) => {
            const label = st === 'all' ? j.filterAll : t.ticketStatus[st];
            const count =
              st === 'all' ? tickets.length : tickets.filter((item) => item.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  statusFilter === st
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label} <span className="opacity-60 ml-1">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        {syncing && tickets.length === 0 ? (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-2/3 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-1/3 bg-slate-100 dark:bg-slate-800/60 rounded" />
                </div>
                <div className="h-8 w-28 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {tickets.length === 0 ? j.emptyTitle : j.emptySearchTitle}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {j.emptyDesc}
            </p>
            {tickets.length === 0 && (
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {j.addFirstBtn}
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredTickets.map((ticket) => {
              const isExpanded = expandedId === ticket.id;
              const safeUrl = isSafeExternalUrl(ticket.url);

              return (
                <div
                  key={ticket.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/25 transition-colors"
                >
                  <div className="px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
                          {ticket.key}
                        </span>
                        <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {ticket.title}
                        </h3>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{t.ticketType[ticket.type]}</span>
                        <span aria-hidden="true">·</span>
                        <span className={PRIORITY_CLASS[ticket.priority]}>
                          {j.priorityWord(t.ticketPriority[ticket.priority])}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-600 dark:text-slate-300 truncate max-w-[260px]">
                          {ticket.branch}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeDate(ticket.updatedAt, lang)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={ticket.status}
                        onChange={(e) =>
                          onUpdateTicket(ticket.id, {
                            status: e.target.value as TicketStatus,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        aria-label={j.statusAria(ticket.key)}
                        className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="todo">{t.ticketStatus.todo}</option>
                        <option value="in_progress">{t.ticketStatus.in_progress}</option>
                        <option value="in_review">{t.ticketStatus.in_review}</option>
                        <option value="done">{t.ticketStatus.done}</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleCopyBranchCmd(ticket)}
                        title={j.copyBranchTitle}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        {copiedKey === ticket.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            {j.copied}
                          </>
                        ) : (
                          <>
                            <GitBranch className="w-3.5 h-3.5" />
                            {j.branchBtn}
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onLaunchClaude({ type: 'ticket', ticket, mode: 'implement' })
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <Terminal className="w-3.5 h-3.5" />
                        Claude Code
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickAddDaily(ticket)}
                        title={j.addToDailyTitle}
                        aria-label={j.addToDailyTitle}
                        className="p-1.5 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-700 rounded-md transition-colors"
                      >
                        {addedToDailyId === ticket.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <ListPlus className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {safeUrl && (
                        <a
                          href={ticket.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={j.openInJiraAria(ticket.key)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : ticket.id)}
                        aria-label={j.toggleNotesAria}
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800/70 bg-slate-50/50 dark:bg-slate-950/40 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                            {j.gitBranchLabel}
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={ticket.branch}
                              onChange={(e) =>
                                onUpdateTicket(ticket.id, { branch: e.target.value })
                              }
                              className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                            />
                            <button
                              type="button"
                              onClick={() => handleCopyBranchCmd(ticket)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-md"
                              aria-label={j.copyBranchAria}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                            {j.jiraLinkLabel}
                          </label>
                          <input
                            type="url"
                            value={ticket.url}
                            onChange={(e) =>
                              onUpdateTicket(ticket.id, { url: e.target.value })
                            }
                            placeholder="https://team.atlassian.net/browse/..."
                            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                          {j.devNotesLabel}
                        </label>
                        <textarea
                          rows={2}
                          value={ticket.notes}
                          onChange={(e) =>
                            onUpdateTicket(ticket.id, { notes: e.target.value })
                          }
                          placeholder={j.devNotesPlaceholder}
                          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {j.sourceLabel} {ticket.source === 'jira' ? j.sourceJira : j.sourceLocal}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteTicket(ticket.id)}
                          className="inline-flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {j.removeBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
