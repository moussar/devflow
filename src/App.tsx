import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  ChevronRight,
  Command,
  Compass,
  Copy,
  FileText,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  KanbanSquare,
  Languages,
  Layers,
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
  AgentWorktreeSession,
  BitbucketPR,
  ClaudeLaunchTarget,
  ClaudePromptRecipe,
  ClaudeSessionLog,
  DailyTask,
  DesignVersion,
  DevCommandItem,
  E2ETestSpec,
  IntegrationStatus,
  JiraSprint,
  JiraTicket,
  KnowledgeEntry,
  NavSection,
  NoteFile,
  OpenPRDraft,
  PendingConfirmation,
  ProjectProfile,
  ProPillar,
  StandupNotes,
  ToastItem,
  WorkJob,
  WorkState,
} from './types';
import { getTodayKey, storage } from './lib/storage';
import {
  INITIAL_AGENT_SESSIONS,
  INITIAL_COMMANDS,
  INITIAL_E2E_SPECS,
  INITIAL_KNOWLEDGE,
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
import { KnowledgeView } from './components/KnowledgeView';
import { ClaudeCodeView } from './components/ClaudeCodeView';
import { AgentStudioV3 } from './components/AgentStudioV3';
import { SettingsView } from './components/SettingsView';
import { ConfirmSendModal, OpenPRModal, ToastStack } from './components/ConfirmAndModals';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { ProShellV3 } from './components/v3pro/ProShellV3';
import { AgentCompanionDrawer } from './components/v3pro/AgentCompanionDrawer';
import { ProFocusView } from './components/v3pro/ProFocusView';
import { ProDeliveryView, type DeliverySubTab } from './components/v3pro/ProDeliveryView';
import { ProWorkbenchView, type WorkbenchSubTab } from './components/v3pro/ProWorkbenchView';
import { ProLibraryView, type LibrarySubTab } from './components/v3pro/ProLibraryView';
import { ScrollScrubber } from './components/ScrollScrubber';

const DEFAULT_RECIPE_IDS = new Set([
  'recipe-plan-ticket',
  'recipe-pr-review',
  'recipe-debug-trace',
  'recipe-pr-desc',
]);

const PROJECT_PROFILES: ProjectProfile[] = [
  {
    id: 'payments-monorepo',
    name: 'payments-monorepo',
    repo: 'devflow/payments-monorepo',
    defaultRelease: 'release/2.19',
  },
  {
    id: 'checkout-web',
    name: 'checkout-web',
    repo: 'devflow/checkout-web',
    defaultRelease: 'release/4.8',
  },
  {
    id: 'platform-infra',
    name: 'platform-infra',
    repo: 'devflow/platform-infra',
    defaultRelease: 'main',
  },
];

export default function App() {
  const [lang, setLang] = useState<Language>(() => storage.getLanguage());
  const [section, setSection] = useState<NavSection>('daily');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => storage.getTheme());
  const [zoom, setZoom] = useState<number>(() => storage.getZoom());
  const [designVersion, setDesignVersion] = useState<DesignVersion>(() =>
    storage.getDesignVersion()
  );
  const [showPreviewStates, setShowPreviewStates] = useState<boolean>(() =>
    storage.getShowPreviewStates()
  );
  const [activeProjectId, setActiveProjectId] = useState<string>(() =>
    storage.getActiveProject()
  );

  const [tasks, setTasks] = useState<DailyTask[]>(() => storage.getTasks());
  const [standup, setStandup] = useState<StandupNotes>(() => storage.getStandup());
  const [sprints, setSprints] = useState<JiraSprint[]>(() => storage.getSprints());
  const [tickets, setTickets] = useState<JiraTicket[]>(() => storage.getTickets());
  const [prs, setPRs] = useState<BitbucketPR[]>(() => storage.getPRs());
  const [workState, setWorkState] = useState<WorkState>(() => storage.getWorkState());
  const [commands, setCommands] = useState<DevCommandItem[]>(() => storage.getCommands());
  const [notes, setNotes] = useState<NoteFile[]>(() => storage.getNotes());
  const [knowledge, setKnowledge] = useState<KnowledgeEntry[]>(() => storage.getKnowledge());
  const [recipes, setRecipes] = useState<ClaudePromptRecipe[]>(() =>
    storage.getRecipes(storage.getLanguage())
  );
  const [sessions, setSessions] = useState<ClaudeSessionLog[]>(() => storage.getSessions());
  const [activeMissionTicketId, setActiveMissionTicketId] = useState<string>(() =>
    storage.getActiveMissionTicket()
  );
  const [worktreeSessions, setWorktreeSessions] = useState<AgentWorktreeSession[]>(() =>
    storage.getAgentSessions()
  );
  const [e2eSpecs, setE2ESpecs] = useState<E2ETestSpec[]>(() => storage.getE2ESpecs());

  const [focusTaskSignal, setFocusTaskSignal] = useState(0);
  const [showAddTicketForm, setShowAddTicketForm] = useState(false);
  const [fetchSignal, setFetchSignal] = useState(0);
  const [newNoteSignal, setNewNoteSignal] = useState(0);
  const [addKnowledgeSignal, setAddKnowledgeSignal] = useState(0);
  const [claudeCopySignal, setClaudeCopySignal] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [claudeLaunchTarget, setClaudeLaunchTarget] = useState<ClaudeLaunchTarget | null>(null);
  const [workStartTicket, setWorkStartTicket] = useState<JiraTicket | null>(null);
  const [workInitialTab, setWorkInitialTab] = useState<'git' | 'checks' | 'run' | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string>(() => storage.getNotes()[0]?.id || '');
  const [initialOpenTicketId, setInitialOpenTicketId] = useState<string | null>(null);
  const [initialKnowledgeId, setInitialKnowledgeId] = useState<string | null>(null);

  // V3 Pro 5-pillar navigation & slide-over AI Companion state
  const [proPillar, setProPillar] = useState<ProPillar>('focus');
  const [deliveryTab, setDeliveryTab] = useState<DeliverySubTab>('split');
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchSubTab>('git');
  const [libraryTab, setLibraryTab] = useState<LibrarySubTab>('notes');
  const [companionOpen, setCompanionOpen] = useState(false);
  const [companionTarget, setCompanionTarget] = useState<ClaudeLaunchTarget | null>(null);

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

  useEffect(() => {
    storage.saveDesignVersion(designVersion);
  }, [designVersion]);

  useEffect(() => {
    storage.saveShowPreviewStates(showPreviewStates);
  }, [showPreviewStates]);

  useEffect(() => {
    storage.saveActiveProject(activeProjectId);
  }, [activeProjectId]);

  const activeProject =
    PROJECT_PROFILES.find((p) => p.id === activeProjectId) || PROJECT_PROFILES[0];
  const isV2 = designVersion === 'v2';
  const isV3Pro = designVersion === 'v3';
  const isV3 = designVersion !== 'v1';
  const showStatePreviewBar = designVersion === 'v1' || showPreviewStates;
  const activeMissionTicket =
    tickets.find((tk) => tk.id === activeMissionTicketId) ||
    tickets.find((tk) => tk.status === 'in_progress') ||
    tickets[0] ||
    null;

  const handleNavigatePillar = useCallback(
    (
      pillar: ProPillar,
      subTab?: {
        delivery?: DeliverySubTab;
        workbench?: WorkbenchSubTab;
        library?: LibrarySubTab;
      }
    ) => {
      setProPillar(pillar);
      if (subTab?.delivery) setDeliveryTab(subTab.delivery);
      if (subTab?.workbench) setWorkbenchTab(subTab.workbench);
      if (subTab?.library) setLibraryTab(subTab.library);
    },
    []
  );

  const handlePaletteNavigate = useCallback(
    (navSection: NavSection) => {
      setSection(navSection);
      if (designVersion === 'v3') {
        switch (navSection) {
          case 'daily':
            setProPillar('focus');
            break;
          case 'jira':
            setProPillar('delivery');
            setDeliveryTab('jira');
            break;
          case 'bitbucket':
            setProPillar('delivery');
            setDeliveryTab('bitbucket');
            break;
          case 'work':
            setProPillar('workbench');
            setWorkbenchTab('git');
            break;
          case 'commands':
            setProPillar('workbench');
            setWorkbenchTab('commands');
            break;
          case 'notes':
            setProPillar('library');
            setLibraryTab('notes');
            break;
          case 'knowledge':
            setProPillar('library');
            setLibraryTab('knowledge');
            break;
          case 'claude':
            setProPillar('agents');
            break;
          case 'settings':
            setProPillar('settings');
            break;
        }
      }
    },
    [designVersion]
  );

  const handleOpenKnowledgeEntry = useCallback(
    (entryId: string) => {
      setInitialKnowledgeId(entryId);
      setSection('knowledge');
      if (designVersion === 'v3') {
        setProPillar('library');
        setLibraryTab('knowledge');
      }
    },
    [designVersion]
  );

  const handleOpenTicketFromPalette = useCallback(
    (ticketId: string) => {
      setInitialOpenTicketId(ticketId);
      setSection('jira');
      if (designVersion === 'v3') {
        setProPillar('delivery');
        setDeliveryTab('jira');
      }
    },
    [designVersion]
  );

  const handleOpenNoteFromPalette = useCallback(
    (noteId: string) => {
      setSelectedNoteId(noteId);
      setSection('notes');
      if (designVersion === 'v3') {
        setProPillar('library');
        setLibraryTab('notes');
      }
    },
    [designVersion]
  );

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
  useEffect(() => storage.saveKnowledge(knowledge), [knowledge]);
  useEffect(() => storage.saveRecipes(recipes), [recipes]);
  useEffect(() => storage.saveSessions(sessions), [sessions]);
  useEffect(() => {
    if (activeMissionTicketId) storage.saveActiveMissionTicket(activeMissionTicketId);
  }, [activeMissionTicketId]);
  useEffect(() => storage.saveAgentSessions(worktreeSessions), [worktreeSessions]);
  useEffect(() => storage.saveE2ESpecs(e2eSpecs), [e2eSpecs]);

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
    if (designVersion === 'v3') {
      setProPillar('workbench');
      setWorkbenchTab('git');
    }
  };

  const handleOpenTicketNotes = (ticket: JiraTicket) => {
    const existing = notes.find(
      (n) => n.kind === 'handoff' && n.ticketKey?.toUpperCase() === ticket.key.toUpperCase()
    );
    if (existing) {
      setSelectedNoteId(existing.id);
      setSection('notes');
      if (designVersion === 'v3') {
        setProPillar('library');
        setLibraryTab('notes');
      }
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
    if (designVersion === 'v3') {
      setProPillar('library');
      setLibraryTab('notes');
    }
  };

  const handleOpenPRModal = (draft?: OpenPRDraft) => {
    setOpenPRDraft(draft || null);
    setOpenPRModalOpen(true);
  };

  const handleStartMission = (ticket: JiraTicket) => {
    setActiveMissionTicketId(ticket.id);
    notify('success', t.v3.missionStartedToast(ticket.key));
  };

  const handleHandoffTicketToPR = (ticket: JiraTicket) => {
    const affectedList = (workState.affectedLibraries || [])
      .map((lib) => `- \`${lib.name}\``)
      .join('\n');
    const scenarioId = workState.roboHydra?.scenario ?? 'happy_path';
    const scenarioLabel = t.v3.roboHydraScenarios[scenarioId];
    const roboPort = workState.roboHydra?.port ?? 3001;
    handleOpenPRModal({
      sourceBranch: ticket.branch || workState.currentBranch,
      targetBranch: activeProject.defaultRelease,
      title: `feat(${ticket.key}): ${ticket.title}`,
      repo: activeProject.name,
      ticketKey: ticket.key,
      description: [
        `## Jira Context`,
        `Ticket: **${ticket.key}** — ${ticket.title}`,
        ticket.notes ? `\n${ticket.notes}` : '',
        `\n## Affected Nx Libraries`,
        affectedList || '- none',
        `\n## Local Verification`,
        `- RoboHydra scenario: \`${scenarioLabel}\` (port ${roboPort})`,
      ]
        .filter(Boolean)
        .join('\n'),
    });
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
    if (designVersion === 'v3' && proPillar !== 'agents') {
      setCompanionTarget(target);
      setCompanionOpen(true);
      return;
    }
    setClaudeLaunchTarget(target);
    setSection('claude');
    if (designVersion === 'v3') {
      setProPillar('agents');
    }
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

  const handleAddCommand = useCallback(
    (data: Omit<DevCommandItem, 'id'>) => {
      const next: DevCommandItem = {
        ...data,
        id: `cmd-${crypto.randomUUID()}`,
      };
      setCommands((prev) => [next, ...prev]);
      notify('success', TRANSLATIONS[lang].commands.addedToast(next.name));
    },
    [lang, notify]
  );

  const handleDeleteCommand = useCallback(
    (id: string) => {
      setCommands((prev) => {
        const target = prev.find((item) => item.id === id);
        if (target) {
          notify('success', TRANSLATIONS[lang].commands.deletedToast(target.name));
        }
        return prev.filter((item) => item.id !== id);
      });
    },
    [lang, notify]
  );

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

  const handleAddKnowledge = (data: Omit<KnowledgeEntry, 'id' | 'updatedAt'>): string => {
    const id = `kb-${crypto.randomUUID().slice(0, 8)}`;
    const next: KnowledgeEntry = {
      ...data,
      id,
      updatedAt: new Date().toISOString(),
    };
    setKnowledge((prev) => [next, ...prev]);
    return id;
  };

  const handleUpdateKnowledge = (id: string, patch: Partial<KnowledgeEntry>) => {
    setKnowledge((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleDeleteKnowledge = (id: string) => {
    setKnowledge((prev) => prev.filter((item) => item.id !== id));
  };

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
      knowledge,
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
      if (Array.isArray(parsed.knowledge)) setKnowledge(parsed.knowledge as KnowledgeEntry[]);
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
    setKnowledge(INITIAL_KNOWLEDGE);
    setSelectedNoteId(INITIAL_NOTES[0]?.id || '');
    setRecipes(getDefaultRecipes(lang));
    setSessions([]);
    setWorktreeSessions(INITIAL_AGENT_SESSIONS);
    setE2ESpecs(INITIAL_E2E_SPECS);
    setActiveMissionTicketId(INITIAL_TICKETS[0]?.id || '');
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
    {
      id: 'knowledge',
      label: t.nav.knowledge,
      breadcrumb: t.nav.knowledgeBreadcrumb,
      icon: BookOpen,
    },
    {
      id: 'claude',
      label: isV3 ? t.v3.agentsNavLabel : t.nav.claude,
      breadcrumb: isV3 ? t.v3.agentsBreadcrumb : t.nav.claudeBreadcrumb,
      icon: Terminal,
    },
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
      case 'knowledge':
        return (
          <button
            type="button"
            onClick={() => setAddKnowledgeSignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.newKnowledge}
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

  const getNavCount = (id: NavSection): number | null =>
    id === 'jira'
      ? activeTicketsCount
      : id === 'bitbucket'
      ? pendingReviewsCount
      : id === 'work'
      ? notPushedCount
      : id === 'commands'
      ? commands.filter((c) => c.pinned).length
      : id === 'notes'
      ? notes.length
      : id === 'knowledge'
      ? knowledge.length
      : null;

  const renderNavButton = (item: (typeof navItems)[number]) => {
    const Icon = item.icon;
    const active = section === item.id;
    const count = getNavCount(item.id);

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          setSection(item.id);
          setMobileMenuOpen(false);
        }}
        className={`w-full flex items-center justify-between gap-3 px-3 ${
          isV2 ? 'py-2' : 'py-2.5'
        } text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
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
  };

  const navGroups: Array<{ label: string; ids: NavSection[] }> = [
    { label: t.v2.groupDaily, ids: ['daily'] },
    { label: t.v2.groupDelivery, ids: ['jira', 'bitbucket', 'work', 'commands'] },
    { label: t.v2.groupDocsAi, ids: ['notes', 'knowledge', 'claude'] },
    { label: t.v2.groupSystem, ids: ['settings'] },
  ];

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

      {/* V2 Active Project & Current Branch context block */}
      {isV2 && (
        <div className="px-3 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
          <div className="flex items-center gap-2">
            <FolderGit2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <select
              value={activeProjectId}
              onChange={(e) => {
                const nextId = e.target.value;
                setActiveProjectId(nextId);
                const found = PROJECT_PROFILES.find((p) => p.id === nextId);
                if (found) notify('success', t.v2.switchedProjectToast(found.name));
              }}
              aria-label={t.v2.projectLabel}
              className="w-full min-w-0 px-2 py-1 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 truncate"
            >
              {PROJECT_PROFILES.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              setSection('work');
              setMobileMenuOpen(false);
            }}
            title={workState.currentBranch}
            className="w-full flex items-center gap-2 px-2 py-1 text-left rounded-md text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
          >
            <GitBranch className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="truncate">{workState.currentBranch}</span>
          </button>
        </div>
      )}

      <nav aria-label={t.nav.mainNavLabel} className="flex-1 p-3 overflow-y-auto">
        {isV2 ? (
          <div className="space-y-4">
            {navGroups.map((group) => (
              <div key={group.label} className="space-y-0.5">
                <p className="px-3 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  {group.label}
                </p>
                {group.ids.map((id) => {
                  const found = navItems.find((item) => item.id === id);
                  return found ? renderNavButton(found) : null;
                })}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1">{navItems.map((item) => renderNavButton(item))}</div>
        )}
      </nav>

      {/* Sidebar footer: V1/V2 Design Switcher, Zoom, Language & Theme toggles */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2 px-3 py-1">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
            <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            {t.v2.designLabel}
          </span>
          <div
            role="group"
            aria-label={t.v2.designCardTitle}
            className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md"
          >
            <button
              type="button"
              onClick={() => setDesignVersion('v1')}
              aria-pressed={designVersion === 'v1'}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                designVersion === 'v1'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.v2.v1Short}
            </button>
            <button
              type="button"
              onClick={() => setDesignVersion('v2')}
              aria-pressed={designVersion === 'v2'}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                designVersion === 'v2'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.v2.v2Short}
            </button>
            <button
              type="button"
              onClick={() => setDesignVersion('v3')}
              aria-pressed={designVersion === 'v3'}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                designVersion === 'v3'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              V3
            </button>
          </div>
        </div>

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

  const unresolvedFeedbackCount = prs
    .filter((p) => p.role === 'author' && p.reviewStatus !== 'merged')
    .reduce(
      (sum, pr) => sum + (pr.reviewComments || []).filter((c) => !c.resolved).length,
      0
    );
  const failingJestCount = (workState.failingJestSpecs || []).length;
  const focusAlertsCount =
    unresolvedFeedbackCount + pendingReviewsCount + failingJestCount + notPushedCount;

  const renderProPrimaryAction = () => {
    switch (proPillar) {
      case 'focus':
        return (
          <button
            type="button"
            onClick={() =>
              activeMissionTicket ? handleHandoffTicketToPR(activeMissionTicket) : handleOpenPRModal()
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.openPR}
          </button>
        );
      case 'delivery':
        return deliveryTab === 'jira' ? (
          <button
            type="button"
            onClick={() => setShowAddTicketForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.trackTicket}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleOpenPRModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.openPR}
          </button>
        );
      case 'workbench':
        return workbenchTab === 'commands' ? (
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Command className="w-3.5 h-3.5" />
            {t.headerActions.openPalette}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setFetchSignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t.headerActions.fetchGit}
          </button>
        );
      case 'library':
        return libraryTab === 'notes' ? (
          <button
            type="button"
            onClick={() => setNewNoteSignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.newNote}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setAddKnowledgeSignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.headerActions.newKnowledge}
          </button>
        );
      case 'agents':
        return (
          <button
            type="button"
            onClick={() => setClaudeCopySignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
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
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {t.headerActions.exportJson}
          </button>
        );
    }
  };

  return (
    <>
      {isV3Pro ? (
        <ProShellV3
          lang={lang}
          onChangeLang={handleChangeLang}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          zoom={zoom}
          onZoomOut={handleZoomOut}
          onZoomIn={handleZoomIn}
          onZoomReset={handleZoomReset}
          designVersion={designVersion}
          onChangeDesignVersion={setDesignVersion}
          activePillar={proPillar}
          onSelectPillar={setProPillar}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          projects={PROJECT_PROFILES}
          activeProject={activeProject}
          onChangeProject={(nextId) => {
            setActiveProjectId(nextId);
            const found = PROJECT_PROFILES.find((p) => p.id === nextId);
            if (found) notify('success', t.v2.switchedProjectToast(found.name));
          }}
          currentBranch={workState.currentBranch}
          onJumpToGit={() => handleNavigatePillar('workbench', { workbench: 'git' })}
          onOpenPalette={() => setPaletteOpen(true)}
          onToggleCompanion={() => setCompanionOpen((o) => !o)}
          companionOpen={companionOpen}
          primaryAction={renderProPrimaryAction()}
          counts={{
            focusAlerts: focusAlertsCount,
            delivery: activeTicketsCount + pendingReviewsCount,
            workbench: notPushedCount + failingJestCount,
            library: notes.length + knowledge.length,
          }}
        >
          {proPillar === 'focus' && (
            <ProFocusView
              lang={lang}
              tasks={tasks}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              standup={standup}
              onSaveDailyNote={handleSaveDailyNote}
              tickets={tickets}
              activeMissionTicket={activeMissionTicket}
              onSelectMissionTicket={handleStartMission}
              onUpdateTicket={handleUpdateTicket}
              prs={prs}
              workState={workState}
              onUpdateWorkState={setWorkState}
              knowledge={knowledge}
              onNavigatePillar={handleNavigatePillar}
              onOpenKnowledgeEntry={handleOpenKnowledgeEntry}
              onLaunchAgent={handleLaunchClaude}
              onHandoffToPR={handleHandoffTicketToPR}
              onRequestConfirm={setPendingConfirmation}
              onNotify={notify}
              focusInputSignal={focusTaskSignal}
            />
          )}

          {proPillar === 'delivery' && (
            <ProDeliveryView
              lang={lang}
              designVersion={designVersion}
              subTab={deliveryTab}
              onChangeSubTab={setDeliveryTab}
              showPreviewStates={showPreviewStates}
              showStatePreviewBar={showStatePreviewBar}
              sprints={sprints}
              tickets={tickets}
              prs={prs}
              knowledge={knowledge}
              activeMissionTicketId={activeMissionTicket?.id}
              onAddTicket={handleAddTicket}
              onUpdateTicket={handleUpdateTicket}
              onStartTicketWork={handleStartTicketWork}
              onOpenTicketNotes={handleOpenTicketNotes}
              onOpenKnowledgeEntry={handleOpenKnowledgeEntry}
              onLaunchAgent={handleLaunchClaude}
              onRequestConfirm={setPendingConfirmation}
              onNotify={notify}
              onStartMission={handleStartMission}
              onHandoffToPR={handleHandoffTicketToPR}
              onUpdatePR={handleUpdatePR}
              onOpenPRModal={handleOpenPRModal}
              integrationStatus={integrationStatus}
              syncingJira={syncingJira}
              jiraSyncError={jiraSyncError}
              onSyncJira={handleSyncJira}
              syncingBitbucket={syncingBitbucket}
              bitbucketSyncError={bitbucketSyncError}
              onSyncBitbucket={handleSyncBitbucket}
              showAddTicketForm={showAddTicketForm}
              setShowAddTicketForm={setShowAddTicketForm}
              initialOpenTicketId={initialOpenTicketId}
              onClearInitialOpenTicket={() => setInitialOpenTicketId(null)}
            />
          )}

          {proPillar === 'workbench' && (
            <ProWorkbenchView
              lang={lang}
              designVersion={designVersion}
              subTab={workbenchTab}
              onChangeSubTab={setWorkbenchTab}
              showPreviewStates={showPreviewStates}
              showStatePreviewBar={showStatePreviewBar}
              workState={workState}
              tickets={tickets}
              commands={commands}
              e2eSpecs={e2eSpecs}
              onUpdateE2ESpecs={setE2ESpecs}
              onUpdateWorkState={setWorkState}
              onLaunchAgent={handleLaunchClaude}
              onNotify={notify}
              initialTicket={workStartTicket}
              onClearInitialTicket={() => setWorkStartTicket(null)}
              fetchSignal={fetchSignal}
              onTogglePinCommand={handleTogglePinCommand}
              onRunCommand={handleRunCommand}
              onAddCommand={handleAddCommand}
              onDeleteCommand={handleDeleteCommand}
              onOpenPalette={() => setPaletteOpen(true)}
            />
          )}

          {proPillar === 'library' && (
            <ProLibraryView
              lang={lang}
              designVersion={designVersion}
              subTab={libraryTab}
              onChangeSubTab={setLibraryTab}
              showStatePreviewBar={showStatePreviewBar}
              notes={notes}
              selectedNoteId={selectedNoteId}
              onSelectNote={setSelectedNoteId}
              onSaveNote={handleSaveNote}
              onCreateNote={handleCreateNote}
              onOpenPRModal={handleOpenPRModal}
              newNoteSignal={newNoteSignal}
              knowledge={knowledge}
              onAddKnowledge={handleAddKnowledge}
              onUpdateKnowledge={handleUpdateKnowledge}
              onDeleteKnowledge={handleDeleteKnowledge}
              addKnowledgeSignal={addKnowledgeSignal}
              initialKnowledgeId={initialKnowledgeId}
              onClearInitialKnowledge={() => setInitialKnowledgeId(null)}
              onNotify={notify}
            />
          )}

          {proPillar === 'agents' && (
            <AgentStudioV3
              lang={lang}
              tickets={tickets}
              prs={prs}
              workState={workState}
              knowledge={knowledge}
              recipes={recipes}
              sessions={sessions}
              worktreeSessions={worktreeSessions}
              activeMissionTicket={activeMissionTicket}
              onUpdateWorktreeSessions={setWorktreeSessions}
              onLogSession={handleLogSession}
              onDeleteSession={handleDeleteSession}
              onOpenKnowledgeEntry={handleOpenKnowledgeEntry}
              onOpenPRModal={handleOpenPRModal}
              onNotify={notify}
              launchTarget={claudeLaunchTarget}
              onClearLaunchTarget={() => setClaudeLaunchTarget(null)}
              copySignal={claudeCopySignal}
            />
          )}

          {proPillar === 'settings' && (
            <SettingsView
              lang={lang}
              onChangeLang={handleChangeLang}
              designVersion={designVersion}
              onChangeDesignVersion={setDesignVersion}
              showPreviewStates={showPreviewStates}
              onChangeShowPreviewStates={setShowPreviewStates}
              integrationStatus={integrationStatus}
              checkingStatus={checkingStatus}
              onRefreshStatus={fetchIntegrationStatus}
              onExportWorkspace={handleExportWorkspace}
              onImportWorkspace={handleImportWorkspace}
              onResetWorkspace={handleResetWorkspace}
            />
          )}
        </ProShellV3>
      ) : (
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
                {isV2 ? activeProject.name : 'DevFlow'}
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
          {/* V3 Slim Active Mission Strip (Ticket-to-PR end-to-end rail) */}
          {isV3 && activeMissionTicket && (
            <section
              aria-label={t.v3.missionLabel}
              className="mb-5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap hidden sm:inline">
                  {t.v3.missionLabel}
                </span>
                <button
                  type="button"
                  onClick={() => handleOpenTicketFromPalette(activeMissionTicket.id)}
                  className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  {activeMissionTicket.key}
                </button>
                <span className="text-xs text-slate-700 dark:text-slate-200 truncate max-w-[220px] xl:max-w-[300px]">
                  {activeMissionTicket.title}
                </span>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                {(
                  [
                    {
                      id: 'jira',
                      label: t.v3.missionStepJira,
                      active: section === 'jira',
                      onClick: () => handleOpenTicketFromPalette(activeMissionTicket.id),
                    },
                    {
                      id: 'branch',
                      label: t.v3.missionStepBranch,
                      active: section === 'work' && workInitialTab !== 'checks',
                      onClick: () => {
                        setWorkInitialTab('git');
                        setSection('work');
                      },
                    },
                    {
                      id: 'agent',
                      label: t.v3.missionStepAgent,
                      active: section === 'claude',
                      onClick: () =>
                        handleLaunchClaude({
                          type: 'ticket',
                          ticket: activeMissionTicket,
                          mode: 'implement',
                          provider: 'claude',
                          nxLibs: (workState.affectedLibraries || []).map((l) => l.name),
                          roboHydraScenario: workState.roboHydra?.scenario ?? 'happy_path',
                        }),
                    },
                    {
                      id: 'verify',
                      label: t.v3.missionStepVerify,
                      active: section === 'work' && workInitialTab === 'checks',
                      onClick: () => {
                        setWorkInitialTab('checks');
                        setSection('work');
                      },
                    },
                    {
                      id: 'pr',
                      label: t.v3.missionStepPR,
                      active: section === 'bitbucket',
                      onClick: () => handleHandoffTicketToPR(activeMissionTicket),
                    },
                  ] as const
                ).map((stepItem, idx) => (
                  <div key={stepItem.id} className="inline-flex items-center gap-1 shrink-0">
                    {idx > 0 && (
                      <ChevronRight className="w-3 h-3 text-slate-300 dark:text-slate-700 shrink-0" />
                    )}
                    <button
                      type="button"
                      onClick={stepItem.onClick}
                      className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        stepItem.active
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {stepItem.label}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {section === 'daily' && (
            <DailyView
              lang={lang}
              designVersion={designVersion}
              tasks={tasks}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              standup={standup}
              onSaveDailyNote={handleSaveDailyNote}
              tickets={tickets}
              prs={prs}
              workState={workState}
              knowledge={knowledge}
              onNavigate={setSection}
              onOpenKnowledgeEntry={handleOpenKnowledgeEntry}
              onLaunchClaude={handleLaunchClaude}
              onNotify={notify}
              focusInputSignal={focusTaskSignal}
            />
          )}

          {section === 'jira' && (
            <JiraView
              lang={lang}
              designVersion={designVersion}
              showPreviewStates={showPreviewStates}
              sprints={sprints}
              tickets={tickets}
              prs={prs}
              knowledge={knowledge}
              onAddTicket={handleAddTicket}
              onUpdateTicket={handleUpdateTicket}
              onStartTicketWork={handleStartTicketWork}
              onOpenTicketNotes={handleOpenTicketNotes}
              onOpenPRSection={() => setSection('bitbucket')}
              onOpenKnowledgeEntry={handleOpenKnowledgeEntry}
              onLaunchClaude={handleLaunchClaude}
              onRequestConfirm={setPendingConfirmation}
              onNotify={notify}
              integration={integrationStatus.jira}
              syncing={syncingJira}
              syncError={jiraSyncError}
              onSyncJira={handleSyncJira}
              showAddForm={showAddTicketForm}
              setShowAddForm={setShowAddTicketForm}
              initialOpenTicketId={initialOpenTicketId}
              onClearInitialOpenTicket={() => setInitialOpenTicketId(null)}
              activeMissionTicketId={activeMissionTicket?.id}
              onStartMission={handleStartMission}
              onHandoffToPR={handleHandoffTicketToPR}
            />
          )}

          {section === 'bitbucket' && (
            <BitbucketView
              lang={lang}
              designVersion={designVersion}
              showStatePreviewBar={showStatePreviewBar}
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
              designVersion={designVersion}
              showPreviewStates={showPreviewStates}
              workState={workState}
              tickets={tickets}
              onUpdateWorkState={setWorkState}
              onLaunchAgent={handleLaunchClaude}
              onNotify={notify}
              initialTicket={workStartTicket}
              onClearInitialTicket={() => setWorkStartTicket(null)}
              initialTab={workInitialTab}
              onClearInitialTab={() => setWorkInitialTab(null)}
              fetchSignal={fetchSignal}
              e2eSpecs={e2eSpecs}
              onUpdateE2ESpecs={setE2ESpecs}
            />
          )}

          {section === 'commands' && (
            <CommandsView
              lang={lang}
              showStatePreviewBar={showStatePreviewBar}
              commands={commands}
              availableBranches={workState.branches.map((b) => b.name)}
              onTogglePin={handleTogglePinCommand}
              onRunCommand={handleRunCommand}
              onAddCommand={handleAddCommand}
              onDeleteCommand={handleDeleteCommand}
              onNotify={notify}
              onOpenPalette={() => setPaletteOpen(true)}
            />
          )}

          {section === 'notes' && (
            <NotesView
              lang={lang}
              showStatePreviewBar={showStatePreviewBar}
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

          {section === 'knowledge' && (
            <KnowledgeView
              lang={lang}
              designVersion={designVersion}
              showStatePreviewBar={showStatePreviewBar}
              entries={knowledge}
              onAddEntry={handleAddKnowledge}
              onUpdateEntry={handleUpdateKnowledge}
              onDeleteEntry={handleDeleteKnowledge}
              onNotify={notify}
              addSignal={addKnowledgeSignal}
              initialSelectedId={initialKnowledgeId}
              onClearInitialSelected={() => setInitialKnowledgeId(null)}
            />
          )}

          {section === 'claude' &&
            (isV3 ? (
              <AgentStudioV3
                lang={lang}
                tickets={tickets}
                prs={prs}
                workState={workState}
                knowledge={knowledge}
                recipes={recipes}
                sessions={sessions}
                worktreeSessions={worktreeSessions}
                activeMissionTicket={activeMissionTicket}
                onUpdateWorktreeSessions={setWorktreeSessions}
                onLogSession={handleLogSession}
                onDeleteSession={handleDeleteSession}
                onOpenKnowledgeEntry={handleOpenKnowledgeEntry}
                onOpenPRModal={handleOpenPRModal}
                onNotify={notify}
                launchTarget={claudeLaunchTarget}
                onClearLaunchTarget={() => setClaudeLaunchTarget(null)}
                copySignal={claudeCopySignal}
              />
            ) : (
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
            ))}

          {section === 'settings' && (
            <SettingsView
              lang={lang}
              onChangeLang={handleChangeLang}
              designVersion={designVersion}
              onChangeDesignVersion={setDesignVersion}
              showPreviewStates={showPreviewStates}
              onChangeShowPreviewStates={setShowPreviewStates}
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
      )}

      {/* V3 Pro Always-On Slide-Over AI Agent Companion */}
      {isV3Pro && (
        <AgentCompanionDrawer
          open={companionOpen}
          onClose={() => setCompanionOpen(false)}
          lang={lang}
          activeMissionTicket={activeMissionTicket}
          workState={workState}
          knowledge={knowledge}
          launchTarget={companionTarget}
          onClearLaunchTarget={() => setCompanionTarget(null)}
          onLogSession={handleLogSession}
          onExpandToStudio={(target) => {
            if (target) setClaudeLaunchTarget(target);
            setProPillar('agents');
          }}
          onOpenPRModal={handleOpenPRModal}
          onNotify={notify}
          onAddCommand={handleAddCommand}
        />
      )}

      {/* Global Confirmation Popup for Jira / Bitbucket changes */}
      <ConfirmSendModal
        lang={lang}
        pending={pendingConfirmation}
        onCancel={() => setPendingConfirmation(null)}
      />

      {/* Global Open Pull Request Modal with Confirmation Step & Pre-Flight Gate */}
      <OpenPRModal
        lang={lang}
        designVersion={designVersion}
        open={openPRModalOpen}
        initialDraft={openPRDraft}
        availableBranches={workState.branches.map((b) => b.name)}
        onClose={() => setOpenPRModalOpen(false)}
        onSubmitPR={handleSubmitNewPR}
      />

      {/* Global Ctrl+K Command Palette (V1 commands-only / V2 & V3 Pro universal search) */}
      <CommandPaletteModal
        lang={lang}
        designVersion={designVersion}
        open={paletteOpen}
        commands={commands}
        tickets={tickets}
        prs={prs}
        knowledge={knowledge}
        notes={notes}
        onClose={() => setPaletteOpen(false)}
        onRunCommand={handleRunCommand}
        onNavigate={handlePaletteNavigate}
        onSelectTicket={handleOpenTicketFromPalette}
        onSelectKnowledge={handleOpenKnowledgeEntry}
        onSelectNote={handleOpenNoteFromPalette}
      />

      {/* Creative Custom Edge Scrubber & Progress Beam (everywhere) */}
      <ScrollScrubber
        lang={lang}
        routeKey={`${designVersion}:${section}:${proPillar}:${deliveryTab}:${workbenchTab}:${libraryTab}`}
      />

      {/* Toast Notifications */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
