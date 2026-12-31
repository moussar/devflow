import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Terminal,
  Trash2,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeLaunchTarget,
  DailyTask,
  JiraTicket,
  NavSection,
  StandupNotes,
} from '../types';
import { formatRelativeDate } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface DailyViewProps {
  lang: Language;
  tasks: DailyTask[];
  onAddTask: (title: string, category: DailyTask['category'], linkedKey?: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  standup: StandupNotes;
  onUpdateStandup: (next: StandupNotes) => void;
  tickets: JiraTicket[];
  prs: BitbucketPR[];
  onNavigate: (section: NavSection) => void;
  onLaunchClaude: (target: ClaudeLaunchTarget) => void;
  focusInputSignal: number;
}

export function DailyView({
  lang,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  standup,
  onUpdateStandup,
  tickets,
  prs,
  onNavigate,
  onLaunchClaude,
  focusInputSignal,
}: DailyViewProps) {
  const t = TRANSLATIONS[lang];
  const d = t.daily;

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<DailyTask['category']>('code');
  const [newTaskKey, setNewTaskKey] = useState('');
  const [taskFilter, setTaskFilter] = useState<'all' | 'open' | 'done'>('all');

  const [presetMinutes, setPresetMinutes] = useState<25 | 45 | 60>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusTicketId, setFocusTicketId] = useState<string>('');
  const [copiedStandup, setCopiedStandup] = useState(false);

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

  const handleCopyStandup = async () => {
    const lines = [
      `Standup (${standup.date})`,
      '',
      `${d.yesterday}:`,
      standup.yesterday.trim() || d.standupNothing,
      '',
      `${d.today}:`,
      standup.today.trim() || d.standupPlanning,
      '',
      `${d.blockers}:`,
      standup.blockers.trim() || d.standupNoBlockers,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedStandup(true);
      window.setTimeout(() => setCopiedStandup(false), 2000);
    } catch {
      // ignore
    }
  };

  const completedTasks = tasks.filter((item) => item.done).length;
  const activeTickets = tickets.filter((item) => item.status !== 'done');
  const prsToReview = prs.filter((p) => p.role === 'reviewer' && p.reviewStatus !== 'merged');
  const myOpenPRs = prs.filter((p) => p.role === 'author' && p.reviewStatus !== 'merged');

  const visibleTasks = tasks.filter((item) => {
    if (taskFilter === 'open') return !item.done;
    if (taskFilter === 'done') return item.done;
    return true;
  });

  const formattedMinutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const formattedSeconds = String(secondsLeft % 60).padStart(2, '0');
  const progressRatio = 1 - secondsLeft / (presetMinutes * 60);

  return (
    <div className="space-y-8">
      <section aria-label={d.kpiLabel}>
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {d.tasksToday}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
              {completedTasks}
              <span className="text-base font-normal text-slate-400 dark:text-slate-500">
                /{tasks.length}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {tasks.length === 0 ? d.noPriorities : d.remaining(tasks.length - completedTasks)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('jira')}
            className="p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {d.activeJiraTickets}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
              {activeTickets.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {d.inProgressCount(tickets.filter((item) => item.status === 'in_progress').length)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('bitbucket')}
            className="p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {d.prsToReview}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
              {prsToReview.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {d.pendingCount(prsToReview.filter((p) => p.reviewStatus === 'pending').length)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('bitbucket')}
            className="p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {d.myOpenPRs}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
              {myOpenPRs.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {d.approvedCount(myOpenPRs.filter((p) => p.reviewStatus === 'approved').length)}
            </p>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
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
              <div className="flex items-center gap-4 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => onNavigate('jira')}
                  className="text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  {t.nav.jira}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('bitbucket')}
                  className="text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  {t.nav.bitbucket}
                </button>
              </div>
            </div>

            {activeTickets.length === 0 && prsToReview.length === 0 ? (
              <div className="px-5 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {d.radarEmptyTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {d.radarEmptyDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('jira')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {d.manageTickets}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {activeTickets.slice(0, 3).map((ticket) => (
                  <div
                    key={ticket.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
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
                        <span>Jira</span>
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
                      Claude Code
                    </button>
                  </div>
                ))}

                {prsToReview.slice(0, 3).map((pr) => (
                  <div
                    key={pr.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {pr.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {pr.repo} #{pr.number}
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
        </div>

        <div className="lg:col-span-5 space-y-8">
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

          <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {d.standupTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                  {standup.date}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyStandup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {copiedStandup ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    {d.copied}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    {d.copySummary}
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="standup-yesterday"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {d.yesterday}
                </label>
                <textarea
                  id="standup-yesterday"
                  rows={2}
                  value={standup.yesterday}
                  onChange={(e) =>
                    onUpdateStandup({ ...standup, yesterday: e.target.value })
                  }
                  placeholder={d.yesterdayPlaceholder}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                />
              </div>

              <div>
                <label
                  htmlFor="standup-today"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {d.today}
                </label>
                <textarea
                  id="standup-today"
                  rows={2}
                  value={standup.today}
                  onChange={(e) =>
                    onUpdateStandup({ ...standup, today: e.target.value })
                  }
                  placeholder={d.todayPlaceholder}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                />
              </div>

              <div>
                <label
                  htmlFor="standup-blockers"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {d.blockers}
                </label>
                <textarea
                  id="standup-blockers"
                  rows={2}
                  value={standup.blockers}
                  onChange={(e) =>
                    onUpdateStandup({ ...standup, blockers: e.target.value })
                  }
                  placeholder={d.blockersPlaceholder}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
