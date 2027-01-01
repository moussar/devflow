import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckSquare,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  FolderOpen,
  GitBranch,
  GitPullRequest,
  Pause,
  Play,
  Plus,
  Save,
  Sparkles,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeLaunchTarget,
  DailyTask,
  JiraTicket,
  KnowledgeEntry,
  PendingConfirmation,
  ProPillar,
  RoboHydraScenarioId,
  StandupNotes,
  WorkState,
} from '../../types';
import { TRANSLATIONS, type Language } from '../../lib/i18n';

interface ProFocusViewProps {
  lang: Language;
  tasks: DailyTask[];
  onAddTask: (title: string, category: DailyTask['category'], linkedKey?: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  standup: StandupNotes;
  onSaveDailyNote: (fullText: string) => void;
  tickets: JiraTicket[];
  activeMissionTicket: JiraTicket | null;
  onSelectMissionTicket: (ticket: JiraTicket) => void;
  onUpdateTicket: (id: string, patch: Partial<JiraTicket>) => void;
  prs: BitbucketPR[];
  workState: WorkState;
  onUpdateWorkState: (updater: (prev: WorkState) => WorkState) => void;
  knowledge: KnowledgeEntry[];
  onNavigatePillar: (
    pillar: ProPillar,
    subTab?: {
      delivery?: 'split' | 'jira' | 'bitbucket';
      workbench?: 'git' | 'checks' | 'run' | 'e2e' | 'commands';
      library?: 'notes' | 'knowledge';
    }
  ) => void;
  onOpenKnowledgeEntry: (entryId: string) => void;
  onLaunchAgent: (target: ClaudeLaunchTarget) => void;
  onHandoffToPR: (ticket: JiraTicket) => void;
  onRequestConfirm: (pending: PendingConfirmation) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  focusInputSignal: number;
}

type QueueFilter = 'all' | 'feedback' | 'reviews' | 'jest' | 'git';

function formatTimer(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ProFocusView({
  lang,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  standup,
  onSaveDailyNote,
  tickets,
  activeMissionTicket,
  onSelectMissionTicket,
  onUpdateTicket,
  prs,
  workState,
  onUpdateWorkState,
  knowledge,
  onNavigatePillar,
  onOpenKnowledgeEntry,
  onLaunchAgent,
  onHandoffToPR,
  onRequestConfirm,
  onNotify,
  focusInputSignal,
}: ProFocusViewProps) {
  const t = TRANSLATIONS[lang];
  const pro = t.pro;
  const v3 = t.v3;
  const d = t.daily;

  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
  const [rightTab, setRightTab] = useState<'tasks' | 'standup'>('tasks');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [noteText, setNoteText] = useState(
    standup.fullText ||
      `${lang === 'fr' ? 'Hier' : 'Yesterday'}:\n${standup.yesterday}\n\n${
        lang === 'fr' ? "Aujourd'hui" : 'Today'
      }:\n${standup.today}\n\n${lang === 'fr' ? 'Blocages' : 'Blockers'}:\n${standup.blockers}`
  );
  const [copiedNote, setCopiedNote] = useState(false);

  // Mission live timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const taskInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSessionSeconds(0);
    setTimerRunning(false);
  }, [activeMissionTicket?.id]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (focusInputSignal > 0) {
      setRightTab('tasks');
      window.setTimeout(() => taskInputRef.current?.focus(), 40);
    }
  }, [focusInputSignal]);

  const openTickets = useMemo(() => tickets.filter((tk) => tk.status !== 'done'), [tickets]);
  const inReviewTicketsCount = useMemo(
    () => tickets.filter((tk) => tk.status === 'in_review').length,
    [tickets]
  );
  const myOpenPRs = useMemo(
    () => prs.filter((p) => p.role === 'author' && p.reviewStatus !== 'merged'),
    [prs]
  );
  const toReviewPRs = useMemo(
    () => prs.filter((p) => p.role === 'reviewer' && p.reviewStatus !== 'merged'),
    [prs]
  );
  const unpushedBranches = useMemo(
    () => workState.branches.filter((b) => b.state === 'not_pushed' || b.state === 'to_push'),
    [workState.branches]
  );
  const commitFilesCount = useMemo(
    () => workState.changedFiles.filter((f) => !f.localKeepOut).length,
    [workState.changedFiles]
  );
  const affectedLibs = workState.affectedLibraries || [];
  const failingSpecs = workState.failingJestSpecs || [];
  const roboHydraScenario: RoboHydraScenarioId = workState.roboHydra?.scenario ?? 'happy_path';

  const unresolvedFeedbackItems = useMemo(() => {
    const items: Array<{
      id: string;
      pr: BitbucketPR;
      commentId: string;
      author: string;
      filePath: string;
      line: number;
      body: string;
    }> = [];
    myOpenPRs.forEach((pr) => {
      (pr.reviewComments || [])
        .filter((c) => !c.resolved)
        .forEach((c) => {
          items.push({
            id: `fb-${pr.id}-${c.id}`,
            pr,
            commentId: c.id,
            author: c.author,
            filePath: c.filePath,
            line: c.line,
            body: c.body,
          });
        });
    });
    return items;
  }, [myOpenPRs]);

  const queueCounts = {
    all:
      unresolvedFeedbackItems.length +
      toReviewPRs.length +
      failingSpecs.length +
      unpushedBranches.length,
    feedback: unresolvedFeedbackItems.length,
    reviews: toReviewPRs.length,
    jest: failingSpecs.length,
    git: unpushedBranches.length,
  };

  const pinnedKnowledge = useMemo(
    () => knowledge.filter((k) => k.pinned || k.kind === 'agent_rules').slice(0, 4),
    [knowledge]
  );

  const handleLogMissionTime = () => {
    if (!activeMissionTicket) return;
    const totalAddedMinutes = Math.max(15, Math.round(sessionSeconds / 60));
    onRequestConfirm({
      title: t.jira.confirmWorkLogTitle,
      summaryLines: [
        { label: t.jira.colKey, value: activeMissionTicket.key },
        { label: t.jira.workLogDurationLabel, value: `${totalAddedMinutes} min` },
      ],
      onConfirm: () => {
        onUpdateTicket(activeMissionTicket.id, {
          loggedSecondsToday:
            (activeMissionTicket.loggedSecondsToday || 0) + totalAddedMinutes * 60,
        });
        setSessionSeconds(0);
        setTimerRunning(false);
        onNotify('success', pro.timerLoggedToast(totalAddedMinutes, activeMissionTicket.key));
      },
    });
  };

  const handleRoboHydraChange = (nextScenario: RoboHydraScenarioId) => {
    onUpdateWorkState((prev) => ({
      ...prev,
      roboHydra: {
        running: prev.roboHydra?.running ?? true,
        port: prev.roboHydra?.port ?? 3001,
        scenario: nextScenario,
        routes: prev.roboHydra?.routes ?? [],
      },
    }));
    onNotify('success', v3.roboHydraSwitchedToast(v3.roboHydraScenarios[nextScenario]));
  };

  const handleDraftStandup = () => {
    const activeList = openTickets
      .slice(0, 3)
      .map((tk) => `- ${tk.key}: ${tk.title}`)
      .join('\n');
    const prList = myOpenPRs
      .slice(0, 2)
      .map((pr) => `- PR #${pr.number} (${pr.approvalsCount}/${pr.approvalsRequired}): ${pr.title}`)
      .join('\n');
    const blockersList =
      failingSpecs.length > 0
        ? failingSpecs.map((s) => `- Jest: ${s.library} — ${s.testName}`).join('\n')
        : lang === 'fr'
        ? '- Aucun blocage majeur'
        : '- No major blockers';

    const draft =
      lang === 'fr'
        ? `Hier :\n${prList || '- Avancement sur la branche courante'}\n\nAujourd'hui (${workState.currentBranch}) :\n${activeList || '- Finaliser le sprint'}\n\nBlocages :\n${blockersList}`
        : `Yesterday:\n${prList || '- Progressed on active feature branch'}\n\nToday (${workState.currentBranch}):\n${activeList || '- Continue sprint work'}\n\nBlockers:\n${blockersList}`;

    setNoteText(draft);
    onSaveDailyNote(draft);
    onNotify('success', v3.autoDraftStandupToast);
  };

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTaskTitle.trim();
    if (!clean) return;
    onAddTask(clean, 'code', activeMissionTicket?.key);
    setNewTaskTitle('');
  };

  const quickExternalLinks = [
    { label: d.quickLinkJiraBoard, icon: ExternalLink },
    { label: d.quickLinkBitbucketRepo, icon: GitPullRequest },
    { label: d.quickLinkJenkins, icon: ExternalLink },
    { label: d.quickLinkDevEnv, icon: ExternalLink },
    { label: d.quickLinkOpenFolder, icon: FolderOpen },
    { label: d.quickLinkOpenIde, icon: Code2 },
  ];

  const totalDisplayedSeconds =
    (activeMissionTicket?.loggedSecondsToday || 0) + sessionSeconds;

  return (
    <div className="space-y-6">
      {/* Quiet Quick-Links Strip (unboxed inline links) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
          {quickExternalLinks.map((lnk) => {
            const Icon = lnk.icon;
            return (
              <button
                key={lnk.label}
                type="button"
                onClick={() => onNotify('success', d.quickLinkToast(lnk.label))}
                className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
              >
                <Icon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>{lnk.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* FOCAL ANCHOR: Active Mission Control Surface */}
      {activeMissionTicket && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {/* Mission Top Row */}
          <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="space-y-2.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-blue-600 dark:text-blue-400">
                  {pro.activeMissionTitle}
                </span>
                <span aria-hidden="true">·</span>
                <select
                  value={activeMissionTicket.id}
                  onChange={(e) => {
                    const found = openTickets.find((tk) => tk.id === e.target.value);
                    if (found) onSelectMissionTicket(found);
                  }}
                  aria-label={pro.missionSelectorLabel}
                  className="font-mono text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
                >
                  {openTickets.map((tk) => (
                    <option key={tk.id} value={tk.id}>
                      {tk.key} — {tk.title.slice(0, 42)}
                    </option>
                  ))}
                </select>
                <span aria-hidden="true">·</span>
                <span>{activeMissionTicket.component}</span>
                <span aria-hidden="true">·</span>
                <span>{activeMissionTicket.sprint}</span>
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 leading-snug">
                {activeMissionTicket.title}
              </h2>

              {activeMissionTicket.notes && (
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                  {activeMissionTicket.notes}
                </p>
              )}
            </div>

            {/* Right: Live Timer + Primary Mission CTAs */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <span className="font-mono text-xs tabular-nums font-semibold text-slate-800 dark:text-slate-100">
                  {formatTimer(totalDisplayedSeconds)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="p-1 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  title={timerRunning ? pro.timerPause : pro.timerStart}
                  aria-label={timerRunning ? pro.timerPause : pro.timerStart}
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleLogMissionTime}
                  className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline pl-1 border-l border-slate-200 dark:border-slate-800 whitespace-nowrap"
                >
                  {pro.timerLogBtn}
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  onLaunchAgent({
                    type: 'ticket',
                    provider: 'claude',
                    ticket: activeMissionTicket,
                    mode: 'implement',
                    nxLibs: affectedLibs.map((l) => l.name),
                    roboHydraScenario,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Terminal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                {v3.claudeCodeName}
              </button>

              <button
                type="button"
                onClick={() =>
                  onLaunchAgent({
                    type: 'ticket',
                    provider: 'opencode',
                    ticket: activeMissionTicket,
                    mode: 'implement',
                    nxLibs: affectedLibs.map((l) => l.name),
                    roboHydraScenario,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Terminal className="w-3.5 h-3.5 text-slate-500" />
                {v3.openCodeName}
              </button>

              <button
                type="button"
                onClick={() => onHandoffToPR(activeMissionTicket)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <GitPullRequest className="w-3.5 h-3.5" />
                {v3.handoffToPRBtn}
              </button>
            </div>
          </div>

          {/* 5-Stage Interactive Ticket-to-PR Pipeline */}
          <div className="px-5 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
              {[
                {
                  id: 'jira',
                  label: v3.missionStepJira,
                  done: true,
                  onClick: () => onNavigatePillar('delivery', { delivery: 'split' }),
                },
                {
                  id: 'branch',
                  label: v3.missionStepBranch,
                  done: Boolean(activeMissionTicket.branch),
                  onClick: () => onNavigatePillar('workbench', { workbench: 'git' }),
                },
                {
                  id: 'agent',
                  label: v3.missionStepAgent,
                  done: false,
                  current: true,
                  onClick: () =>
                    onLaunchAgent({
                      type: 'ticket',
                      provider: 'claude',
                      ticket: activeMissionTicket,
                      mode: 'implement',
                      nxLibs: affectedLibs.map((l) => l.name),
                      roboHydraScenario,
                    }),
                },
                {
                  id: 'verify',
                  label: v3.missionStepVerify,
                  done: failingSpecs.length === 0,
                  onClick: () => onNavigatePillar('workbench', { workbench: 'checks' }),
                },
                {
                  id: 'pr',
                  label: v3.missionStepPR,
                  done: myOpenPRs.some((p) => p.ticketKey === activeMissionTicket.key),
                  onClick: () => onHandoffToPR(activeMissionTicket),
                },
              ].map((step, index) => (
                <div key={step.id} className="inline-flex items-center gap-1.5 shrink-0">
                  {index > 0 && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-700 shrink-0" />
                  )}
                  <button
                    type="button"
                    onClick={step.onClick}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      step.current
                        ? 'bg-blue-600 text-white'
                        : step.done
                        ? 'text-emerald-700 dark:text-emerald-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                    }`}
                  >
                    {step.done && !step.current && <Check className="w-3 h-3 shrink-0" />}
                    <span>{step.label}</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Live Monorepo Stack Inline Controls */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigatePillar('workbench', { workbench: 'checks' })}
                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap"
              >
                <span className="text-slate-400 dark:text-slate-500">{pro.affectedLibsLabel}:</span>
                <span className="font-mono font-medium tabular-nums">
                  {affectedLibs.length}
                </span>
                {failingSpecs.length > 0 && (
                  <span className="text-red-600 dark:text-red-400 font-medium tabular-nums">
                    ({failingSpecs.length} Jest fail)
                  </span>
                )}
              </button>

              <div className="inline-flex items-center gap-1.5">
                <span className="text-slate-400 dark:text-slate-500 whitespace-nowrap">
                  {pro.roboHydraLabel}:
                </span>
                <select
                  value={roboHydraScenario}
                  onChange={(e) => handleRoboHydraChange(e.target.value as RoboHydraScenarioId)}
                  aria-label={pro.roboHydraLabel}
                  className="text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-0.5 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
                >
                  {(Object.keys(v3.roboHydraScenarios) as RoboHydraScenarioId[]).map((key) => (
                    <option key={key} value={key}>
                      {v3.roboHydraScenarios[key]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Single-Row Hairline Workspace Pulse (6 tabular numbers, zero nested boxes) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
        {[
          {
            label: pro.pulseTickets,
            value: openTickets.length,
            onClick: () => onNavigatePillar('delivery', { delivery: 'jira' }),
          },
          {
            label: pro.pulseInReview,
            value: inReviewTicketsCount,
            onClick: () => onNavigatePillar('delivery', { delivery: 'jira' }),
          },
          {
            label: pro.pulseMyPRs,
            value: myOpenPRs.length,
            onClick: () => onNavigatePillar('delivery', { delivery: 'bitbucket' }),
          },
          {
            label: pro.pulseToReview,
            value: toReviewPRs.length,
            highlight: toReviewPRs.length > 0,
            onClick: () => onNavigatePillar('delivery', { delivery: 'bitbucket' }),
          },
          {
            label: pro.pulseUnpushed,
            value: unpushedBranches.length,
            onClick: () => onNavigatePillar('workbench', { workbench: 'git' }),
          },
          {
            label: pro.pulseChangedFiles,
            value: commitFilesCount,
            onClick: () => onNavigatePillar('workbench', { workbench: 'git' }),
          },
        ].map((metric) => (
          <button
            key={metric.label}
            type="button"
            onClick={metric.onClick}
            className="px-4 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{metric.label}</p>
            <p
              className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                metric.highlight
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-900 dark:text-slate-50'
              }`}
            >
              {metric.value}
            </p>
          </button>
        ))}
      </section>

      {/* Main 2-Column Asymmetric Cockpit (7/5 split) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT (7 cols): Needs Your Attention Unified Action Queue */}
        <section className="xl:col-span-7 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {pro.actionQueueTitle}
            </h3>

            <div className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'all', label: pro.queueFilterAll, count: queueCounts.all },
                  { id: 'feedback', label: pro.queueFilterFeedback, count: queueCounts.feedback },
                  { id: 'reviews', label: pro.queueFilterReviews, count: queueCounts.reviews },
                  { id: 'jest', label: pro.queueFilterJest, count: queueCounts.jest },
                  { id: 'git', label: pro.queueFilterGit, count: queueCounts.git },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQueueFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    queueFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                  {tab.count > 0 && (
                    <span className="ml-1 font-mono text-[11px] tabular-nums text-slate-400">
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {/* 1. Unresolved PR Feedback Comments */}
            {(queueFilter === 'all' || queueFilter === 'feedback') &&
              unresolvedFeedbackItems.map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-amber-700 dark:text-amber-400">
                        {pro.queueKindFeedback}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">PR #{item.pr.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono truncate max-w-[220px]">
                        {item.filePath}:{item.line}
                      </span>
                    </div>
                    <p className="text-sm text-slate-900 dark:text-slate-100 leading-snug">
                      {item.body}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchAgent({
                          type: 'pr_comment',
                          provider: 'claude',
                          pr: item.pr,
                          targetFile: `${item.filePath}:${item.line}`,
                          failureSnippet: item.body,
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap"
                    >
                      {v3.fixWithClaudeBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchAgent({
                          type: 'pr_comment',
                          provider: 'opencode',
                          pr: item.pr,
                          targetFile: `${item.filePath}:${item.line}`,
                          failureSnippet: item.body,
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                    >
                      OpenCode
                    </button>
                  </div>
                </div>
              ))}

            {/* 2. Failing Jest Specs */}
            {(queueFilter === 'all' || queueFilter === 'jest') &&
              failingSpecs.map((spec) => (
                <div
                  key={spec.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-red-600 dark:text-red-400">
                        {pro.queueKindJest}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{spec.library}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono truncate max-w-[240px]">
                        {spec.filePath}:{spec.line}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {spec.testName}
                    </p>
                    <p className="text-xs font-mono text-red-600 dark:text-red-400 truncate">
                      {spec.errorSnippet}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchAgent({
                          type: 'jest_failure',
                          provider: 'claude',
                          nxLibs: [spec.library],
                          targetFile: `${spec.filePath}:${spec.line}`,
                          failureSnippet: `${spec.testName}\n${spec.errorSnippet}`,
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap"
                    >
                      {v3.fixWithClaudeBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchAgent({
                          type: 'jest_failure',
                          provider: 'opencode',
                          nxLibs: [spec.library],
                          targetFile: `${spec.filePath}:${spec.line}`,
                          failureSnippet: `${spec.testName}\n${spec.errorSnippet}`,
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                    >
                      OpenCode
                    </button>
                  </div>
                </div>
              ))}

            {/* 3. PRs Waiting for Your Review */}
            {(queueFilter === 'all' || queueFilter === 'reviews') &&
              toReviewPRs.map((pr) => (
                <div
                  key={pr.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-blue-600 dark:text-blue-400">
                        {pro.queueKindReview}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">PR #{pr.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pr.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {pr.approvalsCount}/{pr.approvalsRequired}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          pr.buildStatus === 'failing'
                            ? 'text-red-600 dark:text-red-400 font-medium'
                            : pr.buildStatus === 'passing'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : ''
                        }
                      >
                        {t.prBuildStatus[pr.buildStatus]}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {pr.title}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchAgent({
                          type: 'pr',
                          provider: 'claude',
                          pr,
                          mode: 'review',
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                    >
                      {v3.claudeCodeName}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigatePillar('delivery', { delivery: 'bitbucket' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                    >
                      {pro.openInDelivery}
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}

            {/* 4. Unpushed Branches */}
            {(queueFilter === 'all' || queueFilter === 'git') &&
              unpushedBranches.map((branch) => (
                <div
                  key={branch.name}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {pro.queueKindGit}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t.branchStates[branch.state]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{branch.updatedAt}</span>
                    </div>
                    <p className="text-sm font-mono text-slate-900 dark:text-slate-100 truncate flex items-center gap-1.5">
                      <GitBranch className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {branch.name}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigatePillar('workbench', { workbench: 'git' })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    {pro.openInWorkbench}
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}

            {queueCounts[queueFilter] === 0 && (
              <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {pro.actionQueueEmpty}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT (5 cols): Today's Execution (Tasks / Standup) + Pinned Docs */}
        <div className="xl:col-span-5 space-y-6">
          <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setRightTab('tasks')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    rightTab === 'tasks'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {pro.todayTasksTab}
                  <span className="ml-1.5 font-mono tabular-nums text-[11px] text-slate-400">
                    {tasks.filter((item) => !item.done).length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('standup')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    rightTab === 'standup'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {pro.todayStandupTab}
                </button>
              </div>

              {rightTab === 'standup' && (
                <button
                  type="button"
                  onClick={handleDraftStandup}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {v3.autoDraftStandupBtn}
                </button>
              )}
            </div>

            {rightTab === 'tasks' ? (
              <div className="p-5 space-y-4">
                <form onSubmit={handleAddTaskSubmit} className="flex items-center gap-2">
                  <input
                    ref={taskInputRef}
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder={d.taskPlaceholder}
                    className="flex-1 min-w-0 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    disabled={!newTaskTitle.trim()}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {d.addBtn}
                  </button>
                </form>

                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {tasks.map((task) => (
                    <li
                      key={task.id}
                      className="py-2.5 flex items-center justify-between gap-2.5 group"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                      >
                        {task.done ? (
                          <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        )}
                        <span
                          className={`text-sm leading-snug ${
                            task.done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        {task.linkedKey && (
                          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                            {task.linkedKey}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={d.deleteTask}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                  {tasks.length === 0 && (
                    <li className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      {d.emptyTasks}
                    </li>
                  )}
                </ul>
              </div>
            ) : (
              <div className="p-5 space-y-3">
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={8}
                  className="w-full px-3 py-2.5 text-xs font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(noteText);
                      setCopiedNote(true);
                      onNotify('success', d.dailyNoteCopiedToast);
                      window.setTimeout(() => setCopiedNote(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                  >
                    {copiedNote ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedNote ? t.common.copied : t.common.copy}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveDailyNote(noteText);
                      onNotify('success', d.dailyNoteSavedToast);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {t.common.save}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Pinned Knowledge & Agent Rules */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-slate-400" />
                {pro.pinnedDocsTitle}
              </h3>
              <button
                type="button"
                onClick={() => onNavigatePillar('library', { library: 'knowledge' })}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                {t.v2.homeViewAllDocs}
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {pinnedKnowledge.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpenKnowledgeEntry(entry.id)}
                  className="w-full px-5 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {entry.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {entry.kind === 'agent_rules'
                        ? 'CLAUDE.md / AGENTS.md'
                        : entry.space || entry.category}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
