import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck2,
  Command,
  Copy,
  FileText,
  GitBranch,
  GitPullRequest,
  KanbanSquare,
  Languages,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Settings2,
  Sun,
  Terminal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeLaunchTarget,
  ClaudePromptRecipe,
  ClaudeSessionLog,
  DailyTask,
  DevCommandItem,
  IntegrationStatus,
  JiraSprint,
  JiraTicket,
  NavSection,
  NoteFile,
  OpenPRDraft,
  PendingConfirmation,
  StandupNotes,
  ToastItem,
  WorkJob,
  WorkState,
} from './types';
import { getTodayKey, storage } from './lib/storage';
import {
  INITIAL_COMMANDS,
  INITIAL_NOTES,
  INITIAL_PRS,
  INITIAL_SPRINTS,
  INITIAL_STANDUP,
  INITIAL_TASKS,
  INITIAL_TICKETS,
  INITIAL_WORK_STATE,
} from './lib/seedData';
import { getDefaultRecipes, TRANSLATIONS, type Language } from './lib/i18n';
import { DailyView } from './components/DailyView';
import { JiraView } from './components/JiraView';
import { BitbucketView } from './components/BitbucketView';
import { WorkView } from './components/WorkView';
import { CommandsView } from './components/CommandsView';
import { NotesView } from './components/NotesView';
import { ClaudeCodeView } from './components/ClaudeCodeView';
import { SettingsView } from './components/SettingsView';
import { ConfirmSendModal, OpenPRModal, ToastStack } from './components/ConfirmAndModals';
import { CommandPaletteModal } from './components/CommandPaletteModal';

const DEFAULT_RECIPE_IDS = new Set([
  'recipe-plan-ticket',
  'recipe-pr-review',
  'recipe-debug-trace',
  'recipe-pr-desc',
]);

export default function App() {
  const [lang, setLang] = useState<Language>(() => storage.getLanguage());
  const [section, setSection] = useState<NavSection>('daily');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => storage.getTheme());
  const [zoom, setZoom] = useState<number>(() => storage.getZoom());

  const [tasks, setTasks] = useState<DailyTask[]>(() => storage.getTasks());
  const [standup, setStandup] = useState<StandupNotes>(() => storage.getStandup());
  const [sprints, setSprints] = useState<JiraSprint[]>(() => storage.getSprints());
  const [tickets, setTickets] = useState<JiraTicket[]>(() => storage.getTickets());
  const [prs, setPRs] = useState<BitbucketPR[]>(() => storage.getPRs());
  const [workState, setWorkState] = useState<WorkState>(() => storage.getWorkState());
  const [commands, setCommands] = useState<DevCommandItem[]>(() => storage.getCommands());
  const [notes, setNotes] = useState<NoteFile[]>(() => storage.getNotes());
  const [recipes, setRecipes] = useState<ClaudePromptRecipe[]>(() =>
    storage.getRecipes(storage.getLanguage())
  );
  const [sessions, setSessions] = useState<ClaudeSessionLog[]>(() => storage.getSessions());

  const [focusTaskSignal, setFocusTaskSignal] = useState(0);
  const [showAddTicketForm, setShowAddTicketForm] = useState(false);
  const [fetchSignal, setFetchSignal] = useState(0);
  const [newNoteSignal, setNewNoteSignal] = useState(0);
  const [claudeCopySignal, setClaudeCopySignal] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [claudeLaunchTarget, setClaudeLaunchTarget] = useState<ClaudeLaunchTarget | null>(null);
  const [workStartTicket, setWorkStartTicket] = useState<JiraTicket | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string>(() => storage.getNotes()[0]?.id || '');

  // Global confirmation popup, Open PR modal, and Toast notifications
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation | null>(null);
  const [openPRModalOpen, setOpenPRModalOpen] = useState(false);
  const [openPRDraft, setOpenPRDraft] = useState<OpenPRDraft | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus>({
    jira: { configured: false, host: null },
    bitbucket: { configured: false, workspace: null, reposCount: 0 },
  });
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [syncingJira, setSyncingJira] = useState(false);
  const [jiraSyncError, setJiraSyncError] = useState<string | null>(null);
  const [syncingBitbucket, setSyncingBitbucket] = useState(false);
  const [bitbucketSyncError, setBitbucketSyncError] = useState<string | null>(null);

  const t = TRANSLATIONS[lang];

  const notify = useCallback((kind: 'success' | 'error', message: string) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, kind, message }].slice(-4));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleChangeLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    const localizedDefaults = new Map(getDefaultRecipes(nextLang).map((r) => [r.id, r]));
    setRecipes((prev) =>
      prev.map((item) =>
        DEFAULT_RECIPE_IDS.has(item.id) ? localizedDefaults.get(item.id) || item : item
      )
    );
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = TRANSLATIONS[lang].docTitle;
    storage.saveLanguage(lang);
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    storage.saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${zoom}%`;
    storage.saveZoom(zoom);
  }, [zoom]);

  const handleZoomOut = () => setZoom((z) => Math.max(80, z - 10));
  const handleZoomIn = () => setZoom((z) => Math.min(130, z + 10));
  const handleZoomReset = () => setZoom(100);

  useEffect(() => storage.saveTasks(tasks), [tasks]);
  useEffect(() => storage.saveStandup(standup), [standup]);
  useEffect(() => storage.saveSprints(sprints), [sprints]);
  useEffect(() => storage.saveTickets(tickets), [tickets]);
  useEffect(() => storage.savePRs(prs), [prs]);
  useEffect(() => storage.saveWorkState(workState), [workState]);
  useEffect(() => storage.saveCommands(commands), [commands]);
  useEffect(() => storage.saveNotes(notes), [notes]);
  useEffect(() => storage.saveRecipes(recipes), [recipes]);
  useEffect(() => storage.saveSessions(sessions), [sessions]);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  const fetchIntegrationStatus = useCallback(async () => {
    setCheckingStatus(true);
    try {
      const res = await fetch('/api/integrations/status');
      if (res.ok) {
        const data = (await res.json()) as IntegrationStatus;
        setIntegrationStatus(data);
      }
    } catch {
      // Offline fallback
    } finally {
      setCheckingStatus(false);
    }
  }, []);

  const handleSyncJira = useCallback(async () => {
    setSyncingJira(true);
    setJiraSyncError(null);
    try {
      const res = await fetch('/api/jira/issues?scope=mine');
      const data = (await res.json()) as {
        configured?: boolean;
        issues?: JiraTicket[];
        error?: string;
      };
      if (data.error) {
        setJiraSyncError(data.error);
        notify('error', data.error);
      } else if (Array.isArray(data.issues) && data.issues.length > 0) {
        setTickets((prev) => {
          const localNotesByKey = new Map(prev.map((item) => [item.key, item.notes]));
          const localOnly = prev.filter((item) => item.source === 'local');
          const synced = data.issues!.map((issue) => ({
            ...issue,
            component: issue.component || 'core',
            sprint: issue.sprint || '',
            notes: localNotesByKey.get(issue.key) || issue.notes || '',
          }));
          const syncedKeys = new Set(synced.map((item) => item.key));
          return [...synced, ...localOnly.filter((item) => !syncedKeys.has(item.key))];
        });
      }
    } catch {
      const msg = TRANSLATIONS[lang].jira.syncNetworkError;
      setJiraSyncError(msg);
      notify('error', msg);
    } finally {
      setSyncingJira(false);
    }
  }, [lang, notify]);

  const handleSyncBitbucket = useCallback(async () => {
    setSyncingBitbucket(true);
    setBitbucketSyncError(null);
    try {
      const res = await fetch('/api/bitbucket/pullrequests?state=OPEN');
      const data = (await res.json()) as {
        configured?: boolean;
        pullRequests?: BitbucketPR[];
        error?: string;
      };
      if (data.error) {
        setBitbucketSyncError(data.error);
        notify('error', data.error);
      } else if (Array.isArray(data.pullRequests) && data.pullRequests.length > 0) {
        setPRs((prev) => {
          const checklistById = new Map(prev.map((p) => [p.id, p.checklist]));
          const localOnly = prev.filter((p) => p.source === 'local');
          const synced = data.pullRequests!.map((pr) => ({
            ...pr,
            tasksCount: pr.tasksCount ?? 0,
            tasksDone: pr.tasksDone ?? 0,
            approvalsRequired: pr.approvalsRequired ?? 10,
            checklist: checklistById.get(pr.id) || pr.checklist,
          }));
          const syncedIds = new Set(synced.map((p) => p.id));
          return [...synced, ...localOnly.filter((p) => !syncedIds.has(p.id))];
        });
      }
    } catch {
      const msg = TRANSLATIONS[lang].bitbucket.syncNetworkError;
      setBitbucketSyncError(msg);
      notify('error', msg);
    } finally {
      setSyncingBitbucket(false);
    }
  }, [lang, notify]);

  useEffect(() => {
    void fetchIntegrationStatus();
  }, [fetchIntegrationStatus]);

  useEffect(() => {
    if (integrationStatus.jira.configured) {
      void handleSyncJira();
    }
  }, [integrationStatus.jira.configured, handleSyncJira]);

  useEffect(() => {
    if (integrationStatus.bitbucket.configured) {
      void handleSyncBitbucket();
    }
  }, [integrationStatus.bitbucket.configured, handleSyncBitbucket]);

  const handleAddTask = (
    title: string,
    category: DailyTask['category'],
    linkedKey?: string
  ) => {
    const newTask: DailyTask = {
      id: crypto.randomUUID(),
      title,
      done: false,
      category,
      linkedKey: linkedKey ? linkedKey.toUpperCase() : undefined,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [newTask, ...prev]);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveDailyNote = (fullText: string) => {
    const today = getTodayKey();
    setStandup((prev) => ({ ...prev, date: today, fullText }));
    setNotes((prev) => {
      const existing = prev.find((n) => n.kind === 'daily' && n.date === today);
      if (existing) {
        return prev.map((n) => (n.id === existing.id ? { ...n, content: fullText } : n));
      }
      const nextNote: NoteFile = {
        id: `daily-${today}`,
        kind: 'daily',
        filename: `daily-${today}.md`,
        title: `Daily note — ${today}`,
        date: today,
        content: fullText,
      };
      return [nextNote, ...prev];
    });
  };

  const handleAddTicket = (data: Omit<JiraTicket, 'id' | 'updatedAt' | 'source'>) => {
    const next: JiraTicket = {
      ...data,
      id: `local-${crypto.randomUUID()}`,
      updatedAt: new Date().toISOString(),
      source: 'local',
    };
    setTickets((prev) => [next, ...prev]);
  };

  const handleUpdateTicket = (id: string, patch: Partial<JiraTicket>) => {
    setTickets((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleStartTicketWork = (ticket: JiraTicket) => {
    setWorkStartTicket(ticket);
    setSection('work');
  };

  const handleOpenTicketNotes = (ticket: JiraTicket) => {
    const existing = notes.find(
      (n) => n.kind === 'handoff' && n.ticketKey?.toUpperCase() === ticket.key.toUpperCase()
    );
    if (existing) {
      setSelectedNoteId(existing.id);
      setSection('notes');
      return;
    }

    const today = getTodayKey();
    const newNote: NoteFile = {
      id: `handoff-${ticket.key}-${crypto.randomUUID().slice(0, 6)}`,
      kind: 'handoff',
      filename: `handoff-${ticket.key}.md`,
      title: `${ticket.key} — ${ticket.title}`,
      date: today,
      ticketKey: ticket.key,
      branch: ticket.branch,
      targetBranch: 'release/2.19',
      commitCommands: `git add -p\ngit commit -m "feat(${ticket.key}): ${ticket.title}"\ngit push -u origin ${ticket.branch}`,
      prTitle: `feat(${ticket.key}): ${ticket.title}`,
      prDescription: `## Context\nJira: ${ticket.key}\n\n## Summary\n- ${ticket.notes || ticket.title}\n\n## Verification\n- [ ] Unit tests pass\n- [ ] Typecheck & lint pass`,
      content: `# ${ticket.key} — ${ticket.title}\n\n## Notes\n${ticket.notes || '- Context and implementation notes'}\n\n## Commit commands\n\`\`\`bash\ngit add -p\ngit commit -m "feat(${ticket.key}): ${ticket.title}"\ngit push -u origin ${ticket.branch}\n\`\`\`\n`,
    };
    setNotes((prev) => [newNote, ...prev]);
    setSelectedNoteId(newNote.id);
    setSection('notes');
  };

  const handleOpenPRModal = (draft?: OpenPRDraft) => {
    setOpenPRDraft(draft || null);
    setOpenPRModalOpen(true);
  };

  const handleSubmitNewPR = (draft: OpenPRDraft) => {
    const nextNumber =
      prs.reduce((max, p) => (p.number > max ? p.number : max), 400) + 1;
    const ticketMatch = draft.title.match(/\b([A-Z]{2,10}-\d+)\b/);
    const nextPR: BitbucketPR = {
      id: `local-pr-${crypto.randomUUID()}`,
      number: nextNumber,
      repo: draft.repo || 'payments-api',
      title: draft.title,
      description: draft.description,
      author: t.bitbucket.me,
      role: 'author',
      sourceBranch: draft.sourceBranch,
      targetBranch: draft.targetBranch,
      reviewStatus: 'pending',
      buildStatus: 'running',
      commentsCount: 0,
      tasksCount: 0,
      tasksDone: 0,
      approvalsCount: 0,
      approvalsRequired: 10,
      ticketKey: draft.ticketKey || (ticketMatch ? ticketMatch[1] : undefined),
      url: '',
      updatedAt: new Date().toISOString(),
      checklist: {
        testsChecked: false,
        edgeCases: false,
        security: false,
        readability: false,
      },
      source: 'local',
    };
    setPRs((prev) => [nextPR, ...prev]);
    notify('success', t.bitbucket.prCreatedToast(nextNumber));
  };

  const handleUpdatePR = (id: string, patch: Partial<BitbucketPR>) => {
    setPRs((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleSaveNote = (id: string, patch: Partial<NoteFile>) => {
    setNotes((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleCreateNote = useCallback(() => {
    const today = getTodayKey();
    const id = `handoff-${crypto.randomUUID().slice(0, 6)}`;
    const newNote: NoteFile = {
      id,
      kind: 'handoff',
      filename: `handoff-${today}.md`,
      title: TRANSLATIONS[lang].notes.newHandoffTitle,
      date: today,
      branch: workState.currentBranch,
      targetBranch: 'release/2.19',
      content: `# ${TRANSLATIONS[lang].notes.newHandoffTitle}\n\n## Summary\n- \n\n## Verification\n- [ ] Tests\n`,
    };
    setNotes((prev) => [newNote, ...prev]);
    setSelectedNoteId(id);
  }, [lang, workState.currentBranch]);

  const handleLaunchClaude = (target: ClaudeLaunchTarget) => {
    setClaudeLaunchTarget(target);
    setSection('claude');
  };

  const handleAddRecipe = (data: Omit<ClaudePromptRecipe, 'id' | 'createdAt'>) => {
    const next: ClaudePromptRecipe = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    setRecipes((prev) => [next, ...prev]);
  };

  const handleDeleteRecipe = (id: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== id));
  };

  const handleLogSession = (entry: Omit<ClaudeSessionLog, 'id' | 'createdAt'>) => {
    const next: ClaudeSessionLog = {
      ...entry,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    setSessions((prev) => [next, ...prev].slice(0, 30));
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleTogglePinCommand = (id: string) => {
    setCommands((prev) =>
      prev.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item))
    );
  };

  const handleRunCommand = useCallback(
    (cmd: DevCommandItem, resolvedCommand: string) => {
      const startedAt = new Date().toISOString();
      const jobId = `job-cmd-${crypto.randomUUID()}`;
      const newJob: WorkJob = {
        id: jobId,
        title: cmd.name,
        command: resolvedCommand,
        status: 'running',
        startedAt,
        durationLabel: '0.1s',
        output: [`$ ${resolvedCommand}`, `Running ${cmd.name}...`],
      };

      setCommands((prev) =>
        prev.map((item) =>
          item.id === cmd.id
            ? { ...item, lastRunStatus: 'running', lastRunAt: startedAt }
            : item
        )
      );
      setWorkState((prev) => ({
        ...prev,
        jobs: [newJob, ...prev.jobs].slice(0, 20),
      }));
      notify('success', TRANSLATIONS[lang].commands.commandStartedToast(cmd.name));

      window.setTimeout(() => {
        const finishedAt = new Date().toISOString();
        setCommands((prev) =>
          prev.map((item) =>
            item.id === cmd.id
              ? { ...item, lastRunStatus: 'passed', lastRunAt: finishedAt }
              : item
          )
        );
        setWorkState((prev) => ({
          ...prev,
          jobs: prev.jobs.map((j) =>
            j.id === jobId && j.status === 'running'
              ? {
                  ...j,
                  status: 'passed',
                  durationLabel: '1.6s',
                  output: [...j.output, `${cmd.name} completed cleanly (exit code 0).`],
                }
              : j
          ),
        }));
      }, 1600);
    },
    [lang, notify]
  );

  const handleExportWorkspace = () => {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      tasks,
      standup,
      sprints,
      tickets,
      prs,
      workState,
      commands,
      notes,
      recipes,
      sessions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `devflow-backup-${getTodayKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportWorkspace = (rawJson: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, message: t.settings.importInvalid };
      }
      if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks as DailyTask[]);
      if (parsed.standup && typeof parsed.standup === 'object') {
        setStandup(parsed.standup as StandupNotes);
      }
      if (Array.isArray(parsed.sprints)) setSprints(parsed.sprints as JiraSprint[]);
      if (Array.isArray(parsed.tickets)) setTickets(parsed.tickets as JiraTicket[]);
      if (Array.isArray(parsed.prs)) setPRs(parsed.prs as BitbucketPR[]);
      if (parsed.workState && typeof parsed.workState === 'object') {
        setWorkState(parsed.workState as WorkState);
      }
      if (Array.isArray(parsed.commands)) setCommands(parsed.commands as DevCommandItem[]);
      if (Array.isArray(parsed.notes)) setNotes(parsed.notes as NoteFile[]);
      if (Array.isArray(parsed.recipes)) setRecipes(parsed.recipes as ClaudePromptRecipe[]);
      if (Array.isArray(parsed.sessions)) setSessions(parsed.sessions as ClaudeSessionLog[]);
      return { ok: true, message: t.settings.importSuccess };
    } catch {
      return { ok: false, message: t.settings.importReadError };
    }
  };

  const handleResetWorkspace = () => {
    setTasks(INITIAL_TASKS);
    setStandup(INITIAL_STANDUP);
    setSprints(INITIAL_SPRINTS);
    setTickets(INITIAL_TICKETS);
    setPRs(INITIAL_PRS);
    setWorkState(INITIAL_WORK_STATE);
    setCommands(INITIAL_COMMANDS);
    setNotes(INITIAL_NOTES);
    setSelectedNoteId(INITIAL_NOTES[0]?.id || '');
    setRecipes(getDefaultRecipes(lang));
    setSessions([]);
  };

  const navItems: Array<{
    id: NavSection;
    label: string;
    breadcrumb: string;
    icon: typeof CalendarCheck2;
  }> = [
    { id: 'daily', label: t.nav.daily, breadcrumb: t.nav.dailyBreadcrumb, icon: CalendarCheck2 },
    { id: 'jira', label: t.nav.jira, breadcrumb: t.nav.jiraBreadcrumb, icon: KanbanSquare },
    {
      id: 'bitbucket',
      label: t.nav.bitbucket,
      breadcrumb: t.nav.bitbucketBreadcrumb,
      icon: GitPullRequest,
    },
    { id: 'work', label: t.nav.work, breadcrumb: t.nav.workBreadcrumb, icon: GitBranch },
    {
      id: 'commands',
      label: t.nav.commands,
      breadcrumb: t.nav.commandsBreadcrumb,
      icon: Command,
    },
    { id: 'notes', label: t.nav.notes, breadcrumb: t.nav.notesBreadcrumb, icon: FileText },
    { id: 'claude', label: t.nav.claude, breadcrumb: t.nav.claudeBreadcrumb, icon: Terminal },
    {
      id: 'settings',
      label: t.nav.settings,
      breadcrumb: t.nav.settingsBreadcrumb,
      icon: Settings2,
    },
  ];

  const currentNav = navItems.find((n) => n.id === section) || navItems[0];

  const pendingReviewsCount = prs.filter(
    (p) => p.role === 'reviewer' && p.reviewStatus !== 'merged'
  ).length;
  const activeTicketsCount = tickets.filter((item) => item.status !== 'done').length;
  const notPushedCount = workState.branches.filter(
    (b) => b.state === 'not_pushed' || b.state === 'to_push'
  ).length;

  const renderPrimaryHeaderAction = () => {
    switch (section) {
      case 'daily':
        return (
          <button
            type="button"
            onClick={() => setFocusTaskSignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.newTask}
          </button>
        );
      case 'jira':
        return (
          <button
            type="button"
            onClick={() => setShowAddTicketForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.trackTicket}
          </button>
        );
      case 'bitbucket':
        return (
          <button
            type="button"
            onClick={() => handleOpenPRModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.openPR}
          </button>
        );
      case 'work':
        return (
          <button
            type="button"
            onClick={() => setFetchSignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t.headerActions.fetchGit}
          </button>
        );
      case 'commands':
        return (
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Command className="w-3.5 h-3.5" />
            {t.headerActions.openPalette}
          </button>
        );
      case 'notes':
        return (
          <button
            type="button"
            onClick={() => setNewNoteSignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.newNote}
          </button>
        );
      case 'claude':
        return (
          <button
            type="button"
            onClick={() => setClaudeCopySignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            {t.headerActions.copyCommand}
          </button>
        );
      case 'settings':
        return (
          <button
            type="button"
            onClick={handleExportWorkspace}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {t.headerActions.exportJson}
          </button>
        );
    }
  };

  const navListContent = (
    <div className="flex flex-col h-full">
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
          DevFlow
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label={t.nav.closeNav}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label={t.nav.mainNavLabel} className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          const count =
            item.id === 'jira'
              ? activeTicketsCount
              : item.id === 'bitbucket'
              ? pendingReviewsCount
              : item.id === 'work'
              ? notPushedCount
              : item.id === 'commands'
              ? commands.filter((c) => c.pinned).length
              : item.id === 'notes'
              ? notes.length
              : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                active
                  ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && count > 0 && (
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sidebar footer: Zoom, Language & Theme toggles */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2 px-3 py-1">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
            <ZoomIn className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
            {t.nav.zoomLabel}
          </span>
          <div
            role="group"
            aria-label={t.nav.zoomLabel}
            className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md"
          >
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 80}
              aria-label={t.nav.zoomOutAria}
              className="p-1 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900 rounded transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleZoomReset}
              title={t.nav.zoomResetAria}
              aria-label={t.nav.zoomResetAria}
              className="px-1.5 py-0.5 font-mono text-xs tabular-nums font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900 rounded transition-colors whitespace-nowrap shrink-0"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 130}
              aria-label={t.nav.zoomInAria}
              className="p-1 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900 rounded transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-3 py-1">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
            <Languages className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
            {t.nav.languageLabel}
          </span>
          <div
            role="group"
            aria-label={t.nav.languageLabel}
            className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md"
          >
            <button
              type="button"
              onClick={() => handleChangeLang('fr')}
              aria-pressed={lang === 'fr'}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                lang === 'fr'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => handleChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                lang === 'en'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
        >
          <span className="inline-flex items-center gap-2">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {theme === 'dark' ? t.nav.lightMode : t.nav.darkMode}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        {navListContent}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full">
            {navListContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.nav.openNav}
              className="lg:hidden p-1.5 -ml-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label={t.nav.breadcrumbLabel} className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap shrink-0">
                DevFlow
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-50 truncate">
                {currentNav.breadcrumb}
              </h1>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {section !== 'commands' && (
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Command className="w-3.5 h-3.5 text-slate-400" />
                <span>{t.nav.commandPaletteBtn}</span>
                <kbd className="font-mono text-[10px] px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500">
                  Ctrl+K
                </kbd>
              </button>
            )}
            {renderPrimaryHeaderAction()}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto">
          {section === 'daily' && (
            <DailyView
              lang={lang}
              tasks={tasks}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              standup={standup}
              onSaveDailyNote={handleSaveDailyNote}
              tickets={tickets}
              prs={prs}
              workState={workState}
              onNavigate={setSection}
              onLaunchClaude={handleLaunchClaude}
              onNotify={notify}
              focusInputSignal={focusTaskSignal}
            />
          )}

          {section === 'jira' && (
            <JiraView
              lang={lang}
              sprints={sprints}
              tickets={tickets}
              onAddTicket={handleAddTicket}
              onUpdateTicket={handleUpdateTicket}
              onStartTicketWork={handleStartTicketWork}
              onOpenTicketNotes={handleOpenTicketNotes}
              onRequestConfirm={setPendingConfirmation}
              onNotify={notify}
              integration={integrationStatus.jira}
              syncing={syncingJira}
              syncError={jiraSyncError}
              onSyncJira={handleSyncJira}
              showAddForm={showAddTicketForm}
              setShowAddForm={setShowAddTicketForm}
            />
          )}

          {section === 'bitbucket' && (
            <BitbucketView
              lang={lang}
              prs={prs}
              onUpdatePR={handleUpdatePR}
              onOpenPRModal={handleOpenPRModal}
              onLaunchClaude={handleLaunchClaude}
              onRequestConfirm={setPendingConfirmation}
              onNotify={notify}
              integration={integrationStatus.bitbucket}
              syncing={syncingBitbucket}
              syncError={bitbucketSyncError}
              onSyncBitbucket={handleSyncBitbucket}
            />
          )}

          {section === 'work' && (
            <WorkView
              lang={lang}
              workState={workState}
              tickets={tickets}
              onUpdateWorkState={setWorkState}
              onNotify={notify}
              initialTicket={workStartTicket}
              onClearInitialTicket={() => setWorkStartTicket(null)}
              fetchSignal={fetchSignal}
            />
          )}

          {section === 'commands' && (
            <CommandsView
              lang={lang}
              commands={commands}
              availableBranches={workState.branches.map((b) => b.name)}
              onTogglePin={handleTogglePinCommand}
              onRunCommand={handleRunCommand}
              onOpenPalette={() => setPaletteOpen(true)}
            />
          )}

          {section === 'notes' && (
            <NotesView
              lang={lang}
              notes={notes}
              selectedNoteId={selectedNoteId}
              onSelectNote={setSelectedNoteId}
              onSaveNote={handleSaveNote}
              onCreateNote={handleCreateNote}
              onOpenPRModal={handleOpenPRModal}
              onNotify={notify}
              newNoteSignal={newNoteSignal}
            />
          )}

          {section === 'claude' && (
            <ClaudeCodeView
              lang={lang}
              tickets={tickets}
              prs={prs}
              recipes={recipes}
              onAddRecipe={handleAddRecipe}
              onDeleteRecipe={handleDeleteRecipe}
              sessions={sessions}
              onLogSession={handleLogSession}
              onDeleteSession={handleDeleteSession}
              launchTarget={claudeLaunchTarget}
              onClearLaunchTarget={() => setClaudeLaunchTarget(null)}
              copySignal={claudeCopySignal}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              lang={lang}
              onChangeLang={handleChangeLang}
              integrationStatus={integrationStatus}
              checkingStatus={checkingStatus}
              onRefreshStatus={fetchIntegrationStatus}
              onExportWorkspace={handleExportWorkspace}
              onImportWorkspace={handleImportWorkspace}
              onResetWorkspace={handleResetWorkspace}
            />
          )}
        </main>
      </div>

      {/* Global Confirmation Popup for Jira / Bitbucket changes */}
      <ConfirmSendModal
        lang={lang}
        pending={pendingConfirmation}
        onCancel={() => setPendingConfirmation(null)}
      />

      {/* Global Open Pull Request Modal with Confirmation Step */}
      <OpenPRModal
        lang={lang}
        open={openPRModalOpen}
        initialDraft={openPRDraft}
        availableBranches={workState.branches.map((b) => b.name)}
        onClose={() => setOpenPRModalOpen(false)}
        onSubmitPR={handleSubmitNewPR}
      />

      {/* Global Ctrl+K Command Palette */}
      <CommandPaletteModal
        lang={lang}
        open={paletteOpen}
        commands={commands}
        onClose={() => setPaletteOpen(false)}
        onRunCommand={handleRunCommand}
      />

      {/* Toast Notifications */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
