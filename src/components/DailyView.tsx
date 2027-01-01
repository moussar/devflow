import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Code2,
  Copy,
  FolderOpen,
  GitBranch,
  Globe,
  KanbanSquare,
  Link2,
  Pause,
  Pin,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Server,
  Terminal,
  Trash2,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeLaunchTarget,
  DailyTask,
  DesignVersion,
  JiraTicket,
  KnowledgeEntry,
  NavSection,
  StandupNotes,
  WorkState,
} from '../types';
import { formatRelativeDate } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface DailyViewProps {
  lang: Language;
  designVersion: DesignVersion;
  tasks: DailyTask[];
  onAddTask: (title: string, category: DailyTask['category'], linkedKey?: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  standup: StandupNotes;
  onSaveDailyNote: (text: string) => void;
  tickets: JiraTicket[];
  prs: BitbucketPR[];
  workState: WorkState;
  knowledge: KnowledgeEntry[];
  onNavigate: (section: NavSection) => void;
  onOpenKnowledgeEntry?: (entryId: string) => void;
  onLaunchClaude: (target: ClaudeLaunchTarget) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  focusInputSignal: number;
}

export function DailyView({
  lang,
  designVersion,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  standup,
  onSaveDailyNote,
  tickets,
  prs,
  workState,
  knowledge,
  onNavigate,
  onOpenKnowledgeEntry,
  onLaunchClaude,
  onNotify,
  focusInputSignal,
}: DailyViewProps) {
  const t = TRANSLATIONS[lang];
  const d = t.daily;
  const cm = t.common;
  const v2 = t.v2;
  const v3 = t.v3;
  const isV2 = designVersion === 'v2';
  const pinnedDocs = knowledge.filter((item) => item.pinned).slice(0, 4);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<DailyTask['category']>('code');
  const [newTaskKey, setNewTaskKey] = useState('');
  const [taskFilter, setTaskFilter] = useState<'all' | 'open' | 'done'>('all');

  // Ready-made editable Daily Note text
  const defaultNoteText =
    standup.fullText ??
    `${lang === 'fr' ? 'Hier' : 'Yesterday'}:\n${standup.yesterday || '-'}\n\n${
      lang === 'fr' ? "Aujourd'hui" : 'Today'
    }:\n${standup.today || '-'}\n\n${lang === 'fr' ? 'Bloqueurs' : 'Blockers'}:\n${
      standup.blockers || '-'
    }`;
  const [dailyNoteText, setDailyNoteText] = useState(defaultNoteText);
  const [copiedNote, setCopiedNote] = useState(false);

  useEffect(() => {
    if (standup.fullText !== undefined) {
      setDailyNoteText(standup.fullText);
    }
  }, [standup.fullText]);

  // Focus timer
  const [presetMinutes, setPresetMinutes] = useState<25 | 45 | 60>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusTicketId, setFocusTicketId] = useState<string>('');

  const taskInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusInputSignal > 0) {
      taskInputRef.current?.focus();
    }
  }, [focusInputSignal]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const handleSelectPreset = (minutes: 25 | 45 | 60) => {
    setTimerRunning(false);
    setPresetMinutes(minutes);
    setSecondsLeft(minutes * 60);
  };

  const handleResetTimer = () => {
    setTimerRunning(false);
    setSecondsLeft(presetMinutes * 60);
  };

  const handleSubmitTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(trimmed, newTaskCategory, newTaskKey.trim() || undefined);
    setNewTaskTitle('');
    setNewTaskKey('');
  };

  const handleCopyDailyNote = async () => {
    try {
      await navigator.clipboard.writeText(dailyNoteText);
      setCopiedNote(true);
      onNotify('success', d.dailyNoteCopiedToast);
      window.setTimeout(() => setCopiedNote(false), 1800);
    } catch {
      onNotify('error', cm.errorBannerTitle);
    }
  };

  const handleSaveNote = () => {
    onSaveDailyNote(dailyNoteText);
    onNotify('success', d.dailyNoteSavedToast);
  };

  const handleDraftFromActivity = () => {
    const doneTickets = tickets.filter((tk) => tk.status === 'done').slice(0, 2);
    const inProgressTickets = tickets
      .filter((tk) => tk.status === 'in_progress' || tk.status === 'in_review')
      .slice(0, 3);
    const openAuthorPRs = prs.filter((p) => p.role === 'author' && p.reviewStatus !== 'merged');
    const reviewPRs = prs.filter((p) => p.role === 'reviewer' && p.reviewStatus !== 'merged');
    const failingSpecs = workState.failingJestSpecs || [];
    const waitingPRs = prs.filter((p) => p.waitingTooLong && p.reviewStatus !== 'merged');

    const yesterdayLines =
      doneTickets.length > 0
        ? doneTickets.map((tk) => `- ${tk.key}: ${tk.title}`)
        : [lang === 'fr' ? '- Avancement sur la branche active' : '- Progressed on active branch'];

    const todayLines = [
      ...inProgressTickets.map(
        (tk) => `- ${tk.key}: ${tk.title} (${t.ticketStatus[tk.status]})`
      ),
      ...openAuthorPRs.slice(0, 2).map((p) => `- PR #${p.number} (${p.repo}) -> ${p.targetBranch}`),
      ...(reviewPRs.length > 0
        ? [
            lang === 'fr'
              ? `- Revues PR Bitbucket (${reviewPRs.length} à reviewer)`
              : `- Bitbucket PR reviews (${reviewPRs.length} to review)`,
          ]
        : []),
      `- Branch: ${workState.currentBranch}`,
    ];

    const blockerLines = [
      ...failingSpecs.map((sp) => `- Jest failing: ${sp.library} (${sp.filePath}:${sp.line})`),
      ...waitingPRs.slice(0, 1).map((p) =>
        lang === 'fr'
          ? `- PR #${p.number} en attente de revue (${p.approvalsCount}/${p.approvalsRequired})`
          : `- PR #${p.number} waiting on review (${p.approvalsCount}/${p.approvalsRequired})`
      ),
    ];

    const draft =
      lang === 'fr'
        ? `Hier:\n${yesterdayLines.join('\n')}\n\nAujourd'hui:\n${todayLines.join(
            '\n'
          )}\n\nBloqueurs:\n${blockerLines.length > 0 ? blockerLines.join('\n') : '- Aucun'}`
        : `Yesterday:\n${yesterdayLines.join('\n')}\n\nToday:\n${todayLines.join(
            '\n'
          )}\n\nBlockers:\n${blockerLines.length > 0 ? blockerLines.join('\n') : '- None'}`;

    setDailyNoteText(draft);
    onNotify('success', v3.autoDraftStandupToast);
  };

  // 6 Home number tiles metrics
  const openTicketsCount = tickets.filter((item) => item.status !== 'done').length;
  const inCodeReviewCount = tickets.filter((item) => item.status === 'in_review').length;
  const myOpenPRsCount = prs.filter(
    (p) => p.role === 'author' && p.reviewStatus !== 'merged'
  ).length;
  const prsToReviewCount = prs.filter(
    (p) => p.role === 'reviewer' && p.reviewStatus !== 'merged'
  ).length;
  const branchesNotPushedCount = workState.branches.filter(
    (b) => b.state === 'not_pushed' || b.state === 'to_push'
  ).length;
  const filesToCommitCount = workState.changedFiles.filter((f) => !f.localKeepOut).length;

  const tiles: Array<{ label: string; value: number; target: NavSection }> = [
    { label: d.tileOpenTickets, value: openTicketsCount, target: 'jira' },
    { label: d.tileInCodeReview, value: inCodeReviewCount, target: 'jira' },
    { label: d.tileMyOpenPRs, value: myOpenPRsCount, target: 'bitbucket' },
    { label: d.tilePRsToReview, value: prsToReviewCount, target: 'bitbucket' },
    { label: d.tileBranchesNotPushed, value: branchesNotPushedCount, target: 'work' },
    { label: d.tileFilesToCommit, value: filesToCommitCount, target: 'work' },
  ];

  const activeTickets = tickets.filter((item) => item.status !== 'done');
  const prsToReview = prs.filter((p) => p.role === 'reviewer' && p.reviewStatus !== 'merged');

  const visibleTasks = tasks.filter((item) => {
    if (taskFilter === 'open') return !item.done;
    if (taskFilter === 'done') return item.done;
    return true;
  });

  const formattedMinutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const formattedSeconds = String(secondsLeft % 60).padStart(2, '0');
  const progressRatio = 1 - secondsLeft / (presetMinutes * 60);

  const quickLinks = [
    { label: d.quickLinkJiraBoard, icon: KanbanSquare },
    { label: d.quickLinkBitbucketRepo, icon: GitBranch },
    { label: d.quickLinkJenkins, icon: Server },
    { label: d.quickLinkDevEnv, icon: Globe },
    { label: d.quickLinkOpenFolder, icon: FolderOpen },
    { label: d.quickLinkOpenIde, icon: Code2 },
  ];

  return (
    <div className={isV2 ? 'space-y-5' : 'space-y-6'}>
      {/* Quick links bar (top of Home) */}
      <section aria-label={d.quickLinksLabel} className="flex flex-wrap items-center gap-2">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNotify('success', d.quickLinkToast(item.label))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Icon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
              {item.label}
            </button>
          );
        })}
      </section>

      {/* Row of 6 small number tiles */}
      <section aria-label={d.kpiLabel}>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {tiles.map((tile) => (
            <button
              key={tile.label}
              type="button"
              onClick={() => onNavigate(tile.target)}
              className={`${
                isV2 ? 'px-4 py-3' : 'p-4'
              } text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600`}
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {tile.label}
              </p>
              <p
                className={`${
                  isV2 ? 'mt-1 text-xl' : 'mt-2 text-2xl'
                } font-mono font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums`}
              >
                {tile.value}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* V2 Compact Inline Focus Bar — reclaims vertical space above the fold */}
      {isV2 && (
        <section
          aria-label={d.focusTitle}
          className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden"
        >
          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                {v2.homeFocusCompactLabel}
              </span>
              <span className="font-mono text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                {formattedMinutes}:{formattedSeconds}
              </span>
              <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
                {([25, 45, 60] as const).map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => handleSelectPreset(min)}
                    className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded transition-colors whitespace-nowrap shrink-0 ${
                      presetMinutes === min
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-3 h-3" />
                      {d.pause}
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      {d.start}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleResetTimer}
                  aria-label={d.resetTimer}
                  className="p-1.5 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 min-w-[200px] flex-1 max-w-xs">
              <select
                id="focus-ticket-v2"
                value={focusTicketId}
                onChange={(e) => setFocusTicketId(e.target.value)}
                aria-label={d.sessionContext}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">{d.freeWork}</option>
                {activeTickets.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.key} — {item.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-transform duration-300 origin-left"
              style={{ transform: `scaleX(${Math.max(0, Math.min(1, progressRatio))})` }}
            />
          </div>
        </section>
      )}

      <div className={`grid grid-cols-1 lg:grid-cols-12 ${isV2 ? 'gap-6' : 'gap-8'} items-start`}>
        {/* Left: Daily Note card + Priorities */}
        <div className={`lg:col-span-7 ${isV2 ? 'space-y-6' : 'space-y-8'}`}>
          {/* Daily Note Card */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {d.dailyNoteTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {d.dailyNoteDesc}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isV2 && (
                  <button
                    type="button"
                    onClick={handleDraftFromActivity}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {v3.autoDraftStandupBtn}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyDailyNote}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedNote ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      {cm.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      {cm.copy}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  {cm.save}
                </button>
              </div>
            </div>

            <textarea
              rows={isV2 ? 6 : 9}
              value={dailyNoteText}
              onChange={(e) => setDailyNoteText(e.target.value)}
              aria-label={d.dailyNoteTitle}
              className="w-full px-3.5 py-3 text-sm font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
            />
          </section>

          {/* Daily Priorities */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {d.prioritiesTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {d.prioritiesDesc}
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
                {(['all', 'open', 'done'] as const).map((tab) => {
                  const labels = {
                    all: d.filterAll,
                    open: d.filterOpen,
                    done: d.filterDone,
                  };
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setTaskFilter(tab)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        taskFilter === tab
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {labels[tab]}
                    </button>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleSubmitTask}
              className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-2.5"
            >
              <input
                ref={taskInputRef}
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder={d.taskPlaceholder}
                aria-label={d.taskAria}
                className="flex-1 min-w-0 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTaskKey}
                  onChange={(e) => setNewTaskKey(e.target.value)}
                  placeholder={d.jiraKeyPlaceholder}
                  aria-label={d.jiraKeyAria}
                  className="w-24 px-2.5 py-2 text-xs font-mono uppercase bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <select
                  value={newTaskCategory}
                  onChange={(e) => setNewTaskCategory(e.target.value as DailyTask['category'])}
                  aria-label={d.categoryAria}
                  className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="code">{t.categories.code}</option>
                  <option value="review">{t.categories.review}</option>
                  <option value="meeting">{t.categories.meeting}</option>
                  <option value="ops">{t.categories.ops}</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {d.addBtn}
                </button>
              </div>
            </form>

            {visibleTasks.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {tasks.length === 0 ? d.emptyTasks : d.emptyFilteredTasks}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {d.emptyTasksHint}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {visibleTasks.map((task) => (
                  <li
                    key={task.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-label={task.done ? d.markTodo : d.markDone}
                        className="mt-0.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
                      >
                        {task.done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-500" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm leading-snug break-words ${
                            task.done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{t.categories[task.category]}</span>
                          {task.linkedKey && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-slate-700 dark:text-slate-300">
                                {task.linkedKey}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeDate(task.createdAt, lang)}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={d.deleteTask}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right: Focus timer (V1 only) + Radar + Pinned Knowledge (V2) */}
        <div className={`lg:col-span-5 ${isV2 ? 'space-y-6' : 'space-y-8'}`}>
          {!isV2 && (
          <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {d.focusTitle}
              </h2>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
                {([25, 45, 60] as const).map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => handleSelectPreset(min)}
                    className={`px-2 py-1 text-xs font-mono tabular-nums rounded transition-colors whitespace-nowrap shrink-0 ${
                      presetMinutes === min
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-baseline justify-between gap-4">
              <span className="font-mono text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                {formattedMinutes}:{formattedSeconds}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      {d.pause}
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      {d.start}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleResetTimer}
                  aria-label={d.resetTimer}
                  className="p-2 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-4 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, progressRatio))})` }}
              />
            </div>

            <div className="mt-4">
              <label
                htmlFor="focus-ticket"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
              >
                {d.sessionContext}
              </label>
              <select
                id="focus-ticket"
                value={focusTicketId}
                onChange={(e) => setFocusTicketId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">{d.freeWork}</option>
                {activeTickets.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.key} — {item.title}
                  </option>
                ))}
              </select>
            </div>
          </section>
          )}

          <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {d.radarTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {d.radarDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('jira')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                {d.manageTickets}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {activeTickets.length === 0 && prsToReview.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {d.radarEmptyTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {d.radarEmptyDesc}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {activeTickets.slice(0, 3).map((ticket) => (
                  <div
                    key={ticket.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {ticket.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                          {ticket.key}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ticket.component}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t.ticketStatus[ticket.status]}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchClaude({ type: 'ticket', ticket, mode: 'implement' })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      {d.reviewBtn}
                    </button>
                  </div>
                ))}

                {prsToReview.slice(0, 2).map((pr) => (
                  <div
                    key={pr.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {pr.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          #{pr.number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{d.prToReviewTag}</span>
                        <span aria-hidden="true">·</span>
                        <span>{pr.author}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLaunchClaude({ type: 'pr', pr, mode: 'review' })}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      {d.reviewBtn}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* V2 Pinned Knowledge quick-access card */}
          {isV2 && pinnedDocs.length > 0 && (
            <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Pin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {v2.homePinnedDocsTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('knowledge')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  {v2.homeViewAllDocs}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {pinnedDocs.map((doc) => (
                  <li key={doc.id}>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenKnowledgeEntry
                          ? onOpenKnowledgeEntry(doc.id)
                          : onNavigate('knowledge')
                      }
                      className="w-full text-left px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        {doc.kind === 'link' ? (
                          <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <BookOpen className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {doc.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {t.knowledgeKinds[doc.kind]}
                            {doc.space ? ` · ${doc.space}` : ''}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
