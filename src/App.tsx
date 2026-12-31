import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck2,
  Copy,
  GitPullRequest,
  KanbanSquare,
  Languages,
  Menu,
  Moon,
  Plus,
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
  IntegrationStatus,
  JiraTicket,
  NavSection,
  StandupNotes,
} from './types';
import { getTodayKey, storage } from './lib/storage';
import { getDefaultRecipes, TRANSLATIONS, type Language } from './lib/i18n';
import { DailyView } from './components/DailyView';
import { JiraView } from './components/JiraView';
import { BitbucketView } from './components/BitbucketView';
import { ClaudeCodeView } from './components/ClaudeCodeView';
import { SettingsView } from './components/SettingsView';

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
  const [tickets, setTickets] = useState<JiraTicket[]>(() => storage.getTickets());
  const [prs, setPRs] = useState<BitbucketPR[]>(() => storage.getPRs());
  const [recipes, setRecipes] = useState<ClaudePromptRecipe[]>(() =>
    storage.getRecipes(storage.getLanguage())
  );
  const [sessions, setSessions] = useState<ClaudeSessionLog[]>(() => storage.getSessions());

  const [focusTaskSignal, setFocusTaskSignal] = useState(0);
  const [showAddTicketForm, setShowAddTicketForm] = useState(false);
  const [showAddPRForm, setShowAddPRForm] = useState(false);
  const [claudeCopySignal, setClaudeCopySignal] = useState(0);
  const [claudeLaunchTarget, setClaudeLaunchTarget] = useState<ClaudeLaunchTarget | null>(null);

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

  const handleChangeLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    // Translate built-in starter recipes while leaving any user-created recipes untouched
    const localizedDefaults = new Map(
      getDefaultRecipes(nextLang).map((r) => [r.id, r])
    );
    setRecipes((prev) =>
      prev.map((item) =>
        DEFAULT_RECIPE_IDS.has(item.id)
          ? localizedDefaults.get(item.id) || item
          : item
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
  useEffect(() => storage.saveTickets(tickets), [tickets]);
  useEffect(() => storage.savePRs(prs), [prs]);
  useEffect(() => storage.saveRecipes(recipes), [recipes]);
  useEffect(() => storage.saveSessions(sessions), [sessions]);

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
      } else if (Array.isArray(data.issues)) {
        setTickets((prev) => {
          const localNotesByKey = new Map(prev.map((item) => [item.key, item.notes]));
          const localOnly = prev.filter((item) => item.source === 'local');
          const synced = data.issues!.map((issue) => ({
            ...issue,
            notes: localNotesByKey.get(issue.key) || issue.notes || '',
          }));
          const syncedKeys = new Set(synced.map((item) => item.key));
          return [...synced, ...localOnly.filter((item) => !syncedKeys.has(item.key))];
        });
      }
    } catch {
      setJiraSyncError(TRANSLATIONS[lang].jira.syncNetworkError);
    } finally {
      setSyncingJira(false);
    }
  }, [lang]);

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
      } else if (Array.isArray(data.pullRequests)) {
        setPRs((prev) => {
          const checklistById = new Map(prev.map((p) => [p.id, p.checklist]));
          const localOnly = prev.filter((p) => p.source === 'local');
          const synced = data.pullRequests!.map((pr) => ({
            ...pr,
            checklist: checklistById.get(pr.id) || pr.checklist,
          }));
          const syncedIds = new Set(synced.map((p) => p.id));
          return [...synced, ...localOnly.filter((p) => !syncedIds.has(p.id))];
        });
      }
    } catch {
      setBitbucketSyncError(TRANSLATIONS[lang].bitbucket.syncNetworkError);
    } finally {
      setSyncingBitbucket(false);
    }
  }, [lang]);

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

  const handleDeleteTicket = (id: string) => {
    setTickets((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSendTicketToDaily = (ticket: JiraTicket) => {
    handleAddTask(ticket.title, 'code', ticket.key);
  };

  const handleAddPR = (
    data: Omit<BitbucketPR, 'id' | 'updatedAt' | 'checklist' | 'source'>
  ) => {
    const next: BitbucketPR = {
      ...data,
      id: `local-pr-${crypto.randomUUID()}`,
      updatedAt: new Date().toISOString(),
      checklist: {
        testsChecked: false,
        edgeCases: false,
        security: false,
        readability: false,
      },
      source: 'local',
    };
    setPRs((prev) => [next, ...prev]);
  };

  const handleUpdatePR = (id: string, patch: Partial<BitbucketPR>) => {
    setPRs((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleDeletePR = (id: string) => {
    setPRs((prev) => prev.filter((p) => p.id !== id));
  };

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

  const handleExportWorkspace = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      tasks,
      standup,
      tickets,
      prs,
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
      if (Array.isArray(parsed.tickets)) setTickets(parsed.tickets as JiraTicket[]);
      if (Array.isArray(parsed.prs)) setPRs(parsed.prs as BitbucketPR[]);
      if (Array.isArray(parsed.recipes)) setRecipes(parsed.recipes as ClaudePromptRecipe[]);
      if (Array.isArray(parsed.sessions)) setSessions(parsed.sessions as ClaudeSessionLog[]);
      return { ok: true, message: t.settings.importSuccess };
    } catch {
      return { ok: false, message: t.settings.importReadError };
    }
  };

  const handleResetWorkspace = () => {
    setTasks([]);
    setStandup({ date: getTodayKey(), yesterday: '', today: '', blockers: '' });
    setTickets([]);
    setPRs([]);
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
            onClick={() => setShowAddPRForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.trackPR}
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

          <div className="flex items-center gap-3 shrink-0">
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
              onUpdateStandup={setStandup}
              tickets={tickets}
              prs={prs}
              onNavigate={setSection}
              onLaunchClaude={handleLaunchClaude}
              focusInputSignal={focusTaskSignal}
            />
          )}

          {section === 'jira' && (
            <JiraView
              lang={lang}
              tickets={tickets}
              onAddTicket={handleAddTicket}
              onUpdateTicket={handleUpdateTicket}
              onDeleteTicket={handleDeleteTicket}
              onSendToDaily={handleSendTicketToDaily}
              onLaunchClaude={handleLaunchClaude}
              integration={integrationStatus.jira}
              syncing={syncingJira}
              syncError={jiraSyncError}
              onSyncJira={handleSyncJira}
              onNavigate={setSection}
              showAddForm={showAddTicketForm}
              setShowAddForm={setShowAddTicketForm}
            />
          )}

          {section === 'bitbucket' && (
            <BitbucketView
              lang={lang}
              prs={prs}
              onAddPR={handleAddPR}
              onUpdatePR={handleUpdatePR}
              onDeletePR={handleDeletePR}
              onLaunchClaude={handleLaunchClaude}
              integration={integrationStatus.bitbucket}
              syncing={syncingBitbucket}
              syncError={bitbucketSyncError}
              onSyncBitbucket={handleSyncBitbucket}
              onNavigate={setSection}
              showAddForm={showAddPRForm}
              setShowAddForm={setShowAddPRForm}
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
    </div>
  );
}
