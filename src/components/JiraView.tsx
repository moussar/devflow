import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  GitBranch,
  GitPullRequest,
  Play,
  RefreshCw,
  Search,
  Square,
  Terminal,
  X,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeLaunchTarget,
  DesignVersion,
  IntegrationStatus,
  JiraSprint,
  JiraTicket,
  KnowledgeEntry,
  PendingConfirmation,
  TicketPriority,
  TicketStatus,
  TicketType,
} from '../types';
import { formatRelativeDate, generateBranchName } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface JiraViewProps {
  lang: Language;
  designVersion: DesignVersion;
  showPreviewStates: boolean;
  sprints: JiraSprint[];
  tickets: JiraTicket[];
  prs: BitbucketPR[];
  knowledge: KnowledgeEntry[];
  onAddTicket: (ticket: Omit<JiraTicket, 'id' | 'updatedAt' | 'source'>) => void;
  onUpdateTicket: (id: string, patch: Partial<JiraTicket>) => void;
  onStartTicketWork: (ticket: JiraTicket) => void;
  onOpenTicketNotes: (ticket: JiraTicket) => void;
  onOpenPRSection?: () => void;
  onOpenKnowledgeEntry?: (entryId: string) => void;
  onLaunchClaude?: (target: ClaudeLaunchTarget) => void;
  onRequestConfirm: (confirmation: PendingConfirmation) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  integration: IntegrationStatus['jira'];
  syncing: boolean;
  syncError: string | null;
  onSyncJira: () => void;
  showAddForm: boolean;
  setShowAddForm: (v: boolean) => void;
  initialOpenTicketId?: string | null;
  onClearInitialOpenTicket?: () => void;
  activeMissionTicketId?: string;
  onStartMission?: (ticket: JiraTicket) => void;
  onHandoffToPR?: (ticket: JiraTicket) => void;
}

const STATUS_PILL_STYLE: Record<TicketStatus, string> = {
  todo: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  in_progress: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  in_review: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  done: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
};

const ALL_STATUSES: TicketStatus[] = ['todo', 'in_progress', 'in_review', 'done'];

function formatWorkLogSeconds(totalSeconds: number, showSeconds = false): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (showSeconds) {
    if (hours > 0) return `${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function JiraView({
  lang,
  designVersion,
  showPreviewStates,
  sprints,
  tickets,
  prs,
  knowledge,
  onAddTicket,
  onUpdateTicket,
  onStartTicketWork,
  onOpenTicketNotes,
  onOpenPRSection,
  onOpenKnowledgeEntry,
  onLaunchClaude,
  onRequestConfirm,
  onNotify,
  integration,
  syncing,
  syncError,
  onSyncJira,
  showAddForm,
  setShowAddForm,
  initialOpenTicketId,
  onClearInitialOpenTicket,
  activeMissionTicketId,
  onStartMission,
  onHandoffToPR,
}: JiraViewProps) {
  const t = TRANSLATIONS[lang];
  const j = t.jira;
  const cm = t.common;
  const v2 = t.v2;
  const v3 = t.v3;
  const isV2 = designVersion === 'v2';
  const isV3 = designVersion === 'v2';

  const [selectedSprint, setSelectedSprint] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [doneExpanded, setDoneExpanded] = useState(false);
  const [rawViewState, setViewState] = useState<'normal' | 'loading' | 'empty' | 'error'>('normal');
  const viewState = isV2 && !showPreviewStates ? 'normal' : rawViewState;

  // V2 slide-over detail drawer
  const [drawerTicketId, setDrawerTicketId] = useState<string | null>(null);
  const [copiedBranchKey, setCopiedBranchKey] = useState<string | null>(null);

  useEffect(() => {
    if (initialOpenTicketId && isV2) {
      setDrawerTicketId(initialOpenTicketId);
      onClearInitialOpenTicket?.();
    }
  }, [initialOpenTicketId, isV2, onClearInitialOpenTicket]);

  // Popups: Move ticket, Add to sprint, and Work log
  const [moveTarget, setMoveTarget] = useState<JiraTicket | null>(null);
  const [moveStatus, setMoveStatus] = useState<TicketStatus>('in_progress');
  const [sprintTarget, setSprintTarget] = useState<JiraTicket | null>(null);
  const [chosenSprint, setChosenSprint] = useState<string>(sprints[0]?.name || '');
  const [workLogTarget, setWorkLogTarget] = useState<JiraTicket | null>(null);
  const [workLogDuration, setWorkLogDuration] = useState('30m');
  const [workLogComment, setWorkLogComment] = useState('');

  // Live per-ticket work log timer
  const [runningTimerTicketId, setRunningTimerTicketId] = useState<string | null>(null);

  const drawerTicket = isV2 && drawerTicketId
    ? tickets.find((item) => item.id === drawerTicketId) || null
    : null;

  const handleCopyBranch = async (branch: string, key: string) => {
    try {
      await navigator.clipboard.writeText(branch);
      setCopiedBranchKey(key);
      onNotify('success', v2.drawerBranchCopied);
      window.setTimeout(() => setCopiedBranchKey(null), 1600);
    } catch {
      onNotify('error', cm.errorBannerTitle);
    }
  };

  useEffect(() => {
    if (!runningTimerTicketId) return;
    const interval = window.setInterval(() => {
      const target = tickets.find((item) => item.id === runningTimerTicketId);
      if (!target) return;
      onUpdateTicket(runningTimerTicketId, {
        loggedSecondsToday: (target.loggedSecondsToday || 0) + 1,
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [runningTimerTicketId, tickets, onUpdateTicket]);

  const handleToggleTicketTimer = (ticketId: string) => {
    setRunningTimerTicketId((prev) => (prev === ticketId ? null : ticketId));
  };

  const openWorkLogModal = (ticket: JiraTicket) => {
    if (runningTimerTicketId === ticket.id) {
      setRunningTimerTicketId(null);
    }
    const secs = ticket.loggedSecondsToday || 0;
    setWorkLogDuration(secs >= 60 ? formatWorkLogSeconds(secs) : '15m');
    setWorkLogComment('');
    setWorkLogTarget(ticket);
  };

  const handleProceedWorkLogConfirm = () => {
    if (!workLogTarget || !workLogDuration.trim()) return;
    const target = workLogTarget;
    const duration = workLogDuration.trim();
    const comment = workLogComment.trim();
    setWorkLogTarget(null);

    onRequestConfirm({
      title: j.confirmWorkLogTitle,
      summaryLines: [
        { label: j.colKey, value: `${target.key} — ${target.title}` },
        { label: j.colWorkLog, value: duration },
        ...(comment ? [{ label: j.workLogCommentLabel, value: comment }] : []),
      ],
      onConfirm: () => {
        onUpdateTicket(target.id, { updatedAt: new Date().toISOString() });
        onNotify('success', j.workLogSentToast(target.key, duration));
      },
    });
  };

  // Add ticket inline form
  const [key, setKey] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TicketType>('story');
  const [component, setComponent] = useState('payments-api');
  const [sprintName, setSprintName] = useState(sprints[1]?.name || sprints[0]?.name || '');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [status, setStatus] = useState<TicketStatus>('todo');
  const [notes, setNotes] = useState('');

  const handleSubmitNewTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = key.trim().toUpperCase();
    const cleanTitle = title.trim();
    if (!cleanKey || !cleanTitle) return;

    onAddTicket({
      key: cleanKey,
      title: cleanTitle,
      type,
      component: component.trim() || 'core',
      sprint: sprintName,
      priority,
      status,
      branch: generateBranchName(cleanKey, cleanTitle, type),
      url: '',
      assignee: j.me,
      notes: notes.trim(),
    });
    onNotify('success', j.ticketAddedToast(cleanKey));
    setKey('');
    setTitle('');
    setNotes('');
    setShowAddForm(false);
  };

  const openMoveModal = (ticket: JiraTicket) => {
    setMoveTarget(ticket);
    setMoveStatus(ticket.status);
  };

  const openSprintModal = (ticket: JiraTicket) => {
    setSprintTarget(ticket);
    setChosenSprint(ticket.sprint || sprints[0]?.name || '');
  };

  const handleProceedMoveConfirm = () => {
    if (!moveTarget) return;
    const target = moveTarget;
    const nextStatus = moveStatus;
    setMoveTarget(null);

    onRequestConfirm({
      title: j.confirmMoveTitle,
      summaryLines: [
        { label: j.colKey, value: `${target.key} — ${target.title}` },
        { label: j.colStatus, value: `${t.ticketStatus[target.status]} → ${t.ticketStatus[nextStatus]}` },
      ],
      onConfirm: () => {
        onUpdateTicket(target.id, {
          status: nextStatus,
          updatedAt: new Date().toISOString(),
          doneAt: nextStatus === 'done' ? new Date().toISOString() : undefined,
        });
        onNotify('success', j.movedToast(target.key, t.ticketStatus[nextStatus]));
      },
    });
  };

  const handleProceedSprintConfirm = () => {
    if (!sprintTarget) return;
    const target = sprintTarget;
    const nextSprint = chosenSprint;
    setSprintTarget(null);

    onRequestConfirm({
      title: j.confirmSprintTitle,
      summaryLines: [
        { label: j.colKey, value: `${target.key} — ${target.title}` },
        { label: j.colSprint, value: `${target.sprint || j.noSprint} → ${nextSprint || j.noSprint}` },
      ],
      onConfirm: () => {
        onUpdateTicket(target.id, {
          sprint: nextSprint,
          updatedAt: new Date().toISOString(),
        });
        onNotify('success', j.sprintUpdatedToast(target.key, nextSprint || j.noSprint));
      },
    });
  };

  const fourteenDaysMs = 14 * 86400 * 1000;
  const nowMs = Date.now();

  const matchesSearchAndSprint = (item: JiraTicket) => {
    if (selectedSprint !== 'all' && item.sprint !== selectedSprint) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.key.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.component.toLowerCase().includes(q) ||
      item.sprint.toLowerCase().includes(q)
    );
  };

  const activeTickets = tickets.filter((item) => item.status !== 'done' && matchesSearchAndSprint(item));
  const doneRecentTickets = tickets.filter((item) => {
    if (item.status !== 'done') return false;
    const refTs = new Date(item.doneAt || item.updatedAt).getTime();
    return nowMs - refTs <= fourteenDaysMs && matchesSearchAndSprint(item);
  });

  const isLoading = syncing || viewState === 'loading';
  const isError = Boolean(syncError) || viewState === 'error';
  const shownActiveTickets = viewState === 'empty' ? [] : activeTickets;
  const shownDoneTickets = viewState === 'empty' ? [] : doneRecentTickets;

  return (
    <div className="space-y-6">
      {/* Sprint chips strip */}
      <section aria-label={j.sprintsLabel} className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedSprint('all')}
          className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            selectedSprint === 'all'
              ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
          }`}
        >
          {j.allSprints}
        </button>

        {sprints.map((sprint) => {
          const active = selectedSprint === sprint.name;
          return (
            <button
              key={sprint.id}
              type="button"
              onClick={() => setSelectedSprint(active ? 'all' : sprint.name)}
              className={`px-3 py-2 text-left rounded-lg border transition-colors flex items-center gap-2.5 whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-500 text-slate-900 dark:text-slate-50'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <span className="text-xs font-semibold">{sprint.name}</span>
              <span
                className={`text-[11px] font-medium px-1.5 py-0.5 rounded-full ${
                  sprint.state === 'active'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {sprint.state === 'active' ? j.sprintActive : j.sprintFuture}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {j.sprintEnds} {sprint.endDate}
              </span>
              {sprint.pastEndDate && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-700 dark:text-red-400">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {j.pastEndDate}
                </span>
              )}
            </button>
          );
        })}
      </section>

      {/* Inline Add Ticket Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmitNewTicket}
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
                placeholder="ENG-260"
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
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="story">{t.ticketType.story}</option>
                <option value="bug">{t.ticketType.bug}</option>
                <option value="task">{t.ticketType.task}</option>
                <option value="chore">{t.ticketType.chore}</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.componentLabel}
              </label>
              <input
                type="text"
                value={component}
                onChange={(e) => setComponent(e.target.value)}
                placeholder="payments-api"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.sprintLabel}
              </label>
              <select
                value={sprintName}
                onChange={(e) => setSprintName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="">{j.noSprint}</option>
                {sprints.map((sp) => (
                  <option key={sp.id} value={sp.name}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {j.statusLabel}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TicketStatus)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t.ticketStatus[st]}
                  </option>
                ))}
              </select>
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
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                aria-label={j.priorityLabel}
                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-700 dark:text-slate-200"
              >
                <option value="critical">{t.ticketPriority.critical}</option>
                <option value="high">{t.ticketPriority.high}</option>
                <option value="medium">{t.ticketPriority.medium}</option>
                <option value="low">{t.ticketPriority.low}</option>
              </select>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                {j.suggestedBranch} {generateBranchName(key || 'ENG-1', title || 'feature', type)}
              </p>
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {j.saveTicket}
            </button>
          </div>
        </form>
      )}

      {/* Search + State preview + Sync toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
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

        <div className="flex flex-wrap items-center gap-2">
          {isV2 && !showPreviewStates && (
            <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline">
              {v2.jiraClickHint}
            </span>
          )}

          {(!isV2 || showPreviewStates) && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
              {(
                [
                  { id: 'normal', label: cm.stateNormal },
                  { id: 'loading', label: cm.stateLoading },
                  { id: 'empty', label: cm.stateEmpty },
                  { id: 'error', label: cm.stateError },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setViewState(st.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    viewState === st.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}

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
      </div>

      {/* Main Jira ticket list */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        {isError ? (
          <div role="alert" className="px-6 py-10 text-center space-y-3">
            <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 mx-auto" />
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {syncError || j.errorLoadMsg}
            </p>
            <button
              type="button"
              onClick={() => {
                setViewState('normal');
                if (integration.configured) onSyncJira();
              }}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md"
            >
              {cm.retry}
            </button>
          </div>
        ) : isLoading ? (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-3/5 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-2/5 bg-slate-100 dark:bg-slate-800/60 rounded" />
                </div>
                <div className="h-7 w-44 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : shownActiveTickets.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {search ? j.emptySearchTitle : j.emptyTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{j.emptyDesc}</p>
            <button
              type="button"
              onClick={() => {
                setViewState('normal');
                setShowAddForm(true);
              }}
              className="mt-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
            >
              {j.addFirstBtn}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-950/40">
                  <th className="py-2.5 px-4 whitespace-nowrap">{j.colKey}</th>
                  <th className="py-2.5 px-4">{j.colTitle}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{j.colType}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{j.colComponent}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{j.colStatus}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{j.colSprint}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{j.colUpdated}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{j.colWorkLog}</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">{j.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {shownActiveTickets.map((ticket) => {
                  const isTimerActive = runningTimerTicketId === ticket.id;
                  const loggedSecs = ticket.loggedSecondsToday || 0;
                  return (
                  <tr
                    key={ticket.id}
                    onClick={isV2 ? () => setDrawerTicketId(ticket.id) : undefined}
                    className={`transition-colors ${
                      isV2
                        ? drawerTicketId === ticket.id
                          ? 'bg-blue-50/60 dark:bg-blue-950/30 cursor-pointer'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      {ticket.key}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 min-w-[220px] max-w-md">
                      <span className="line-clamp-1">{ticket.title}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {t.ticketType[ticket.type]}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {ticket.component}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_PILL_STYLE[ticket.status]}`}
                      >
                        {t.ticketStatus[ticket.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {ticket.sprint || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {formatRelativeDate(ticket.updatedAt, lang)}
                    </td>
                    <td
                      className="py-3 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleTicketTimer(ticket.id)}
                          aria-label={isTimerActive ? j.stopTimerAria : j.startTimerAria}
                          className={`p-1 rounded border transition-colors ${
                            isTimerActive
                              ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isTimerActive ? (
                            <Square className="w-3 h-3 fill-current" />
                          ) : (
                            <Play className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openWorkLogModal(ticket)}
                          title={j.workLogModalTitle}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-xs tabular-nums transition-colors ${
                            isTimerActive
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatWorkLogSeconds(loggedSecs, isTimerActive)}
                        </button>
                      </div>
                    </td>
                    <td
                      className="py-3 px-4 whitespace-nowrap text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onStartTicketWork(ticket)}
                          className="px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap shrink-0"
                        >
                          {j.actionStart}
                        </button>
                        <button
                          type="button"
                          onClick={() => openMoveModal(ticket)}
                          className="px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap shrink-0"
                        >
                          {j.actionMove}
                        </button>
                        <button
                          type="button"
                          onClick={() => openSprintModal(ticket)}
                          className="px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap shrink-0"
                        >
                          {j.actionSprint}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenTicketNotes(ticket)}
                          className="px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap shrink-0"
                        >
                          {j.actionNotes}
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Folding section: Done in the last 14 days */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => setDoneExpanded((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
            {doneExpanded ? (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-500" />
            )}
            {j.doneLast14Days}
          </span>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {shownDoneTickets.length}
          </span>
        </button>

        {doneExpanded && (
          <div className="border-t border-slate-200 dark:border-slate-800">
            {shownDoneTickets.length === 0 ? (
              <p className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400 text-center">
                {j.doneEmpty}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {shownDoneTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {ticket.key}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 truncate">
                        {ticket.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 shrink-0">
                      <span className="font-mono">{ticket.component}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_PILL_STYLE.done}`}
                      >
                        {t.ticketStatus.done}
                      </span>
                      <span>{ticket.sprint}</span>
                      <span className="tabular-nums">
                        {formatRelativeDate(ticket.doneAt || ticket.updatedAt, lang)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenTicketNotes(ticket)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                      >
                        {j.actionNotes}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Move Ticket Popup */}
      {moveTarget && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="move-ticket-title"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2
                  id="move-ticket-title"
                  className="text-sm font-semibold text-slate-900 dark:text-slate-50"
                >
                  {j.moveModalTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {j.moveModalSubtitle(moveTarget.key)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoveTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                {j.chooseNewStatus}
              </p>
              {ALL_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMoveStatus(st)}
                  className={`w-full px-3.5 py-2.5 text-left rounded-md border flex items-center justify-between transition-colors ${
                    moveStatus === st
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_PILL_STYLE[st]}`}
                  >
                    {t.ticketStatus[st]}
                  </span>
                  {moveStatus === st && (
                    <span className="text-xs font-medium text-blue-600 dark:text-blue-400">✓</span>
                  )}
                </button>
              ))}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 bg-slate-50/70 dark:bg-slate-950/40">
              <button
                type="button"
                onClick={() => setMoveTarget(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md"
              >
                {cm.cancel}
              </button>
              <button
                type="button"
                onClick={handleProceedMoveConfirm}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                {j.continueToConfirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add to Sprint Popup */}
      {sprintTarget && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sprint-ticket-title"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2
                  id="sprint-ticket-title"
                  className="text-sm font-semibold text-slate-900 dark:text-slate-50"
                >
                  {j.sprintModalTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {j.sprintModalSubtitle(sprintTarget.key)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSprintTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                {j.chooseSprint}
              </p>
              {sprints.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setChosenSprint(sp.name)}
                  className={`w-full px-3.5 py-2.5 text-left rounded-md border flex items-center justify-between gap-2 transition-colors ${
                    chosenSprint === sp.name
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {sp.name}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {sp.endDate}
                    </span>
                  </div>
                  {sp.pastEndDate && (
                    <span className="text-[11px] font-medium text-red-600 dark:text-red-400">
                      {j.pastEndDate}
                    </span>
                  )}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setChosenSprint('')}
                className={`w-full px-3.5 py-2.5 text-left rounded-md border text-xs transition-colors ${
                  chosenSprint === ''
                    ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 font-medium text-slate-900 dark:text-slate-50'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                {j.noSprint}
              </button>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 bg-slate-50/70 dark:bg-slate-950/40">
              <button
                type="button"
                onClick={() => setSprintTarget(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md"
              >
                {cm.cancel}
              </button>
              <button
                type="button"
                onClick={handleProceedSprintConfirm}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                {j.continueToConfirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Work Log to Jira Popup */}
      {workLogTarget && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="worklog-ticket-title"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2
                  id="worklog-ticket-title"
                  className="text-sm font-semibold text-slate-900 dark:text-slate-50"
                >
                  {j.workLogModalTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {j.workLogModalSubtitle(workLogTarget.key)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWorkLogTarget(null)}
                aria-label={cm.close}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {j.workLogDurationLabel}
                </label>
                <input
                  type="text"
                  value={workLogDuration}
                  onChange={(e) => setWorkLogDuration(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {j.workLogCommentLabel}
                </label>
                <textarea
                  rows={3}
                  value={workLogComment}
                  onChange={(e) => setWorkLogComment(e.target.value)}
                  placeholder={j.workLogCommentPlaceholder}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 bg-slate-50/70 dark:bg-slate-950/40">
              <button
                type="button"
                onClick={() => setWorkLogTarget(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md"
              >
                {cm.cancel}
              </button>
              <button
                type="button"
                onClick={handleProceedWorkLogConfirm}
                disabled={!workLogDuration.trim()}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
              >
                {j.continueToConfirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* V2 Slide-Over Ticket Detail Drawer */}
      {isV2 && drawerTicket && (() => {
        const linkedPRs = prs.filter(
          (p) =>
            p.ticketKey?.toLowerCase() === drawerTicket.key.toLowerCase() ||
            p.title.toLowerCase().includes(drawerTicket.key.toLowerCase()) ||
            p.sourceBranch.toLowerCase().includes(drawerTicket.key.toLowerCase())
        );
        const compLower = drawerTicket.component.toLowerCase();
        const keyLower = drawerTicket.key.toLowerCase();
        const relatedDocs = knowledge.filter(
          (doc) =>
            doc.tags.some((tag) => tag.toLowerCase().includes(compLower)) ||
            doc.title.toLowerCase().includes(compLower) ||
            doc.content.toLowerCase().includes(compLower) ||
            doc.content.toLowerCase().includes(keyLower)
        );
        const isTimerActive = runningTimerTicketId === drawerTicket.id;
        const loggedSecs = drawerTicket.loggedSecondsToday || 0;

        return (
          <div
            className="fixed inset-0 z-40 flex justify-end bg-slate-950/40"
            role="dialog"
            aria-modal="true"
            aria-labelledby="jira-drawer-title"
            onClick={() => setDrawerTicketId(null)}
          >
            <div
              className="w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drawer header */}
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                      {drawerTicket.key}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.ticketType[drawerTicket.type]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{drawerTicket.component}</span>
                  </div>
                  <h2
                    id="jira-drawer-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-50 leading-snug"
                  >
                    {drawerTicket.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerTicketId(null)}
                  aria-label={cm.close}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer scrollable body */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                {/* V3 Ticket-to-PR 5-stage Mission Flow inside drawer */}
                {isV3 && (
                  <div className="space-y-2.5 pb-5 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {activeMissionTicketId === drawerTicket.id
                          ? v3.activeMissionBadge
                          : v3.missionLabel}
                      </span>
                      <div className="flex items-center gap-2">
                        {onStartMission && activeMissionTicketId !== drawerTicket.id && (
                          <button
                            type="button"
                            onClick={() => onStartMission(drawerTicket)}
                            className="px-2.5 py-1 text-[11px] font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors whitespace-nowrap"
                          >
                            {v3.startMissionBtn}
                          </button>
                        )}
                        {onHandoffToPR && (
                          <button
                            type="button"
                            onClick={() => {
                              setDrawerTicketId(null);
                              onHandoffToPR(drawerTicket);
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                          >
                            {v3.handoffToPRBtn}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-1 text-[10px] font-medium">
                      {(
                        [
                          { label: v3.missionStepJira, done: true },
                          { label: v3.missionStepBranch, done: Boolean(drawerTicket.branch) },
                          {
                            label: v3.missionStepAgent,
                            done:
                              drawerTicket.status === 'in_progress' ||
                              drawerTicket.status === 'in_review' ||
                              drawerTicket.status === 'done',
                          },
                          {
                            label: v3.missionStepVerify,
                            done: drawerTicket.status === 'in_review' || drawerTicket.status === 'done',
                          },
                          { label: v3.missionStepPR, done: linkedPRs.length > 0 },
                        ] as const
                      ).map((step) => (
                        <div
                          key={step.label}
                          className={`px-2 py-1.5 rounded border text-center truncate ${
                            step.done
                              ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400'
                          }`}
                          title={step.label}
                        >
                          {step.label}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Metadata grid */}
                <div className="grid grid-cols-2 gap-4 text-xs pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">{j.colStatus}</p>
                    <span
                      className={`mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_PILL_STYLE[drawerTicket.status]}`}
                    >
                      {t.ticketStatus[drawerTicket.status]}
                    </span>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">{j.colSprint}</p>
                    <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                      {drawerTicket.sprint || j.noSprint}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">{j.priorityLabel}</p>
                    <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                      {t.ticketPriority[drawerTicket.priority]}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">{j.colUpdated}</p>
                    <p className="mt-1 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatRelativeDate(drawerTicket.updatedAt, lang)}
                    </p>
                  </div>
                </div>

                {/* Work log strip */}
                <div className="flex items-center justify-between gap-3 pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {j.colWorkLog}
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                      {formatWorkLogSeconds(loggedSecs, isTimerActive)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleTicketTimer(drawerTicket.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                        isTimerActive
                          ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isTimerActive ? (
                        <>
                          <Square className="w-3 h-3 fill-current" />
                          {j.stopTimerAria}
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3" />
                          {j.startTimerAria}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openWorkLogModal(drawerTicket)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {j.logTimeBtn}
                    </button>
                  </div>
                </div>

                {/* Linked Branch */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {v2.drawerBranch}
                  </p>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <GitBranch className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate">
                        {drawerTicket.branch}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyBranch(drawerTicket.branch, drawerTicket.key)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedBranchKey === drawerTicket.key ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {v2.drawerCopyBranch}
                    </button>
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {v2.drawerNotes}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md p-3">
                    {drawerTicket.notes || v2.drawerNoNotes}
                  </p>
                </div>

                {/* Linked PRs */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {v2.drawerLinkedPRs}
                  </p>
                  {linkedPRs.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {v2.drawerNoLinkedPRs}
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                      {linkedPRs.map((pr) => (
                        <li
                          key={pr.id}
                          className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <GitPullRequest className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                              #{pr.number}
                            </span>
                            <span className="text-slate-800 dark:text-slate-200 truncate">
                              {pr.title}
                            </span>
                          </div>
                          {onOpenPRSection && (
                            <button
                              type="button"
                              onClick={() => {
                                setDrawerTicketId(null);
                                onOpenPRSection();
                              }}
                              className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                            >
                              {v2.drawerOpenPR}
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Related Knowledge & Confluence */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {v2.drawerRelatedDocs}
                  </p>
                  {relatedDocs.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {v2.drawerNoRelatedDocs}
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
                      {relatedDocs.slice(0, 4).map((doc) => (
                        <li
                          key={doc.id}
                          className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <div className="min-w-0">
                              <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                {doc.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {t.knowledgeKinds[doc.kind]}
                                {doc.space ? ` · ${doc.space}` : ''}
                              </p>
                            </div>
                          </div>
                          {onOpenKnowledgeEntry && (
                            <button
                              type="button"
                              onClick={() => {
                                setDrawerTicketId(null);
                                onOpenKnowledgeEntry(doc.id);
                              }}
                              className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                            >
                              {v2.drawerOpenDoc}
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Drawer footer quick actions */}
              <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-2.5 shrink-0">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {v2.drawerQuickActions}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTicketId(null);
                      onStartTicketWork(drawerTicket);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    {j.actionStart}
                  </button>
                  <button
                    type="button"
                    onClick={() => openMoveModal(drawerTicket)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                  >
                    {j.actionMove}
                  </button>
                  <button
                    type="button"
                    onClick={() => openSprintModal(drawerTicket)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                  >
                    {j.actionSprint}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTicketId(null);
                      onOpenTicketNotes(drawerTicket);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                  >
                    {j.actionNotes}
                  </button>
                  {onLaunchClaude && (
                    isV3 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerTicketId(null);
                            onLaunchClaude({
                              type: 'ticket',
                              provider: 'claude',
                              ticket: drawerTicket,
                              mode: 'implement',
                              nxLibs: [drawerTicket.component],
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap"
                        >
                          <Terminal className="w-3.5 h-3.5" />
                          {v3.openInClaudeBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerTicketId(null);
                            onLaunchClaude({
                              type: 'ticket',
                              provider: 'opencode',
                              ticket: drawerTicket,
                              mode: 'implement',
                              nxLibs: [drawerTicket.component],
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-950 rounded-md transition-colors whitespace-nowrap"
                        >
                          <Terminal className="w-3.5 h-3.5" />
                          {v3.openInOpenCodeBtn}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerTicketId(null);
                          onLaunchClaude({ type: 'ticket', ticket: drawerTicket, mode: 'implement' });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                      >
                        <Terminal className="w-3.5 h-3.5" />
                        {v2.drawerOpenClaude}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
