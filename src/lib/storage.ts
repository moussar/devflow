import type {
  AgentWorktreeSession,
  BitbucketPR,
  ClaudePromptRecipe,
  ClaudeSessionLog,
  DailyTask,
  DesignVersion,
  DevCommandItem,
  E2ETestSpec,
  JiraSprint,
  JiraTicket,
  KnowledgeEntry,
  NoteFile,
  StandupNotes,
  WorkState,
} from '../types';
import { getDefaultRecipes, TRANSLATIONS, type Language } from './i18n';
import {
  INITIAL_AFFECTED_LIBRARIES,
  INITIAL_AGENT_RULES_KNOWLEDGE,
  INITIAL_AGENT_SESSIONS,
  INITIAL_COMMANDS,
  INITIAL_COVERAGE_BY_LIBRARY,
  INITIAL_E2E_SPECS,
  INITIAL_FAILING_JEST_SPECS,
  INITIAL_KNOWLEDGE,
  INITIAL_NOTES,
  INITIAL_PRS,
  INITIAL_ROBOHYDRA_STATE,
  INITIAL_SPRINTS,
  INITIAL_STANDUP,
  INITIAL_TASKS,
  INITIAL_TICKETS,
  INITIAL_WORK_STATE,
} from './seedData';

const KEYS = {
  tasks: 'devflow_daily_tasks_v2',
  standup: 'devflow_standup_v2',
  sprints: 'devflow_jira_sprints_v2',
  tickets: 'devflow_jira_tickets_v2',
  prs: 'devflow_bitbucket_prs_v2',
  work: 'devflow_work_state_v2',
  commands: 'devflow_commands_v1',
  notes: 'devflow_notes_files_v2',
  knowledge: 'devflow_knowledge_v1',
  recipes: 'devflow_claude_recipes_v1',
  sessions: 'devflow_claude_sessions_v1',
  theme: 'devflow_theme_v1',
  language: 'devflow_lang_v1',
  zoom: 'devflow_zoom_v1',
  designVersion: 'devflow_design_version_v3',
  showPreviewStates: 'devflow_show_preview_states_v1',
  activeProject: 'devflow_active_project_v1',
  activeMissionTicket: 'devflow_active_mission_ticket_v1',
  agentSessions: 'devflow_agent_sessions_v1',
  e2eSpecs: 'devflow_e2e_specs_v1',
} as const;

export function isSafeExternalUrl(raw: string): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function generateBranchName(key: string, title: string, type: JiraTicket['type']): string {
  const prefix = type === 'bug' ? 'fix' : type === 'chore' ? 'chore' : 'feat';
  const slug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 38);
  const cleanKey = key.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'TASK';
  return `${prefix}/${cleanKey}-${slug || 'dev'}`;
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatRelativeDate(iso: string, lang: Language = 'fr'): string {
  const tr = TRANSLATIONS[lang].relativeDate;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return tr.recent;
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return tr.justNow;
  if (diffMin < 60) return tr.minutesAgo(diffMin);
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return tr.hoursAgo(diffHours);
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return tr.yesterday;
  return tr.daysAgo(diffDays);
}

export const DEFAULT_CLAUDE_RECIPES: ClaudePromptRecipe[] = getDefaultRecipes('fr');

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export const storage = {
  getTasks: (): DailyTask[] => loadJSON<DailyTask[]>(KEYS.tasks, INITIAL_TASKS),
  saveTasks: (tasks: DailyTask[]) => saveJSON(KEYS.tasks, tasks),

  getStandup: (): StandupNotes => loadJSON<StandupNotes>(KEYS.standup, INITIAL_STANDUP),
  saveStandup: (notes: StandupNotes) => saveJSON(KEYS.standup, notes),

  getSprints: (): JiraSprint[] => loadJSON<JiraSprint[]>(KEYS.sprints, INITIAL_SPRINTS),
  saveSprints: (sprints: JiraSprint[]) => saveJSON(KEYS.sprints, sprints),

  getTickets: (): JiraTicket[] => loadJSON<JiraTicket[]>(KEYS.tickets, INITIAL_TICKETS),
  saveTickets: (tickets: JiraTicket[]) => saveJSON(KEYS.tickets, tickets),

  getPRs: (): BitbucketPR[] => {
    const loaded = loadJSON<BitbucketPR[]>(KEYS.prs, INITIAL_PRS);
    return loaded.map((pr) => {
      if (pr.reviewComments) return pr;
      const seedMatch = INITIAL_PRS.find((s) => s.id === pr.id);
      return seedMatch?.reviewComments ? { ...pr, reviewComments: seedMatch.reviewComments } : pr;
    });
  },
  savePRs: (prs: BitbucketPR[]) => saveJSON(KEYS.prs, prs),

  getWorkState: (): WorkState => {
    const loaded = loadJSON<WorkState>(KEYS.work, INITIAL_WORK_STATE);
    const hydratedAffected =
      loaded.affectedLibraries && loaded.affectedLibraries.length > 0
        ? loaded.affectedLibraries.map((lib) => {
            const seedMatch = INITIAL_AFFECTED_LIBRARIES.find((s) => s.name === lib.name);
            return {
              ...lib,
              nxCacheHit: lib.nxCacheHit ?? seedMatch?.nxCacheHit ?? false,
              targets:
                lib.targets ??
                seedMatch?.targets ?? {
                  typecheck: 'passed',
                  lint: 'passed',
                  jest: 'passed',
                  build: 'passed',
                },
            };
          })
        : INITIAL_AFFECTED_LIBRARIES;

    const hydratedFiles = (loaded.changedFiles || INITIAL_WORK_STATE.changedFiles).map((file) => {
      if (file.diffHunk) return file;
      const seedMatch = INITIAL_WORK_STATE.changedFiles.find((s) => s.path === file.path);
      return seedMatch
        ? {
            ...file,
            additions: file.additions ?? seedMatch.additions,
            deletions: file.deletions ?? seedMatch.deletions,
            diffHunk: seedMatch.diffHunk,
          }
        : file;
    });

    return {
      ...INITIAL_WORK_STATE,
      ...loaded,
      changedFiles: hydratedFiles,
      affectedLibraries: hydratedAffected,
      coverageByLibrary:
        loaded.coverageByLibrary && Object.keys(loaded.coverageByLibrary).length > 0
          ? loaded.coverageByLibrary
          : INITIAL_COVERAGE_BY_LIBRARY,
      roboHydra: loaded.roboHydra ?? INITIAL_ROBOHYDRA_STATE,
      failingJestSpecs: loaded.failingJestSpecs ?? INITIAL_FAILING_JEST_SPECS,
    };
  },
  saveWorkState: (work: WorkState) => saveJSON(KEYS.work, work),

  getCommands: (): DevCommandItem[] => loadJSON<DevCommandItem[]>(KEYS.commands, INITIAL_COMMANDS),
  saveCommands: (commands: DevCommandItem[]) => saveJSON(KEYS.commands, commands),

  getNotes: (): NoteFile[] => loadJSON<NoteFile[]>(KEYS.notes, INITIAL_NOTES),
  saveNotes: (notes: NoteFile[]) => saveJSON(KEYS.notes, notes),

  getKnowledge: (): KnowledgeEntry[] => {
    const loaded = loadJSON<KnowledgeEntry[]>(KEYS.knowledge, INITIAL_KNOWLEDGE);
    const hasAgentRules = loaded.some((item) => item.kind === 'agent_rules');
    if (!hasAgentRules) {
      return [...INITIAL_AGENT_RULES_KNOWLEDGE, ...loaded];
    }
    return loaded;
  },
  saveKnowledge: (entries: KnowledgeEntry[]) => saveJSON(KEYS.knowledge, entries),

  getRecipes: (lang: Language = 'fr'): ClaudePromptRecipe[] =>
    loadJSON<ClaudePromptRecipe[]>(KEYS.recipes, getDefaultRecipes(lang)),
  saveRecipes: (recipes: ClaudePromptRecipe[]) => saveJSON(KEYS.recipes, recipes),

  getSessions: (): ClaudeSessionLog[] => loadJSON<ClaudeSessionLog[]>(KEYS.sessions, []),
  saveSessions: (sessions: ClaudeSessionLog[]) => saveJSON(KEYS.sessions, sessions),

  getTheme: (): 'light' | 'dark' => {
    try {
      const saved = window.localStorage.getItem(KEYS.theme);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  },
  saveTheme: (theme: 'light' | 'dark') => {
    try {
      window.localStorage.setItem(KEYS.theme, theme);
    } catch {
      // ignore
    }
  },

  getLanguage: (): Language => {
    try {
      const saved = window.localStorage.getItem(KEYS.language);
      if (saved === 'fr' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'fr';
  },
  saveLanguage: (lang: Language) => {
    try {
      window.localStorage.setItem(KEYS.language, lang);
    } catch {
      // ignore
    }
  },

  getZoom: (): number => {
    try {
      const raw = Number(window.localStorage.getItem(KEYS.zoom));
      if (!Number.isNaN(raw) && raw >= 80 && raw <= 130) return raw;
    } catch {
      // ignore
    }
    return 100;
  },
  saveZoom: (zoom: number) => {
    try {
      window.localStorage.setItem(KEYS.zoom, String(zoom));
    } catch {
      // ignore
    }
  },

  getDesignVersion: (): DesignVersion => {
    try {
      const saved = window.localStorage.getItem(KEYS.designVersion);
      if (saved === 'v1' || saved === 'v2' || saved === 'v3') return saved;
    } catch {
      // ignore
    }
    return 'v3';
  },
  saveDesignVersion: (version: DesignVersion) => {
    try {
      window.localStorage.setItem(KEYS.designVersion, version);
    } catch {
      // ignore
    }
  },

  getShowPreviewStates: (): boolean => {
    try {
      return window.localStorage.getItem(KEYS.showPreviewStates) === 'true';
    } catch {
      return false;
    }
  },
  saveShowPreviewStates: (show: boolean) => {
    try {
      window.localStorage.setItem(KEYS.showPreviewStates, show ? 'true' : 'false');
    } catch {
      // ignore
    }
  },

  getActiveProject: (): string => {
    try {
      const saved = window.localStorage.getItem(KEYS.activeProject);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return 'payments-monorepo';
  },
  saveActiveProject: (projectId: string) => {
    try {
      window.localStorage.setItem(KEYS.activeProject, projectId);
    } catch {
      // ignore
    }
  },

  getActiveMissionTicket: (): string => {
    try {
      const saved = window.localStorage.getItem(KEYS.activeMissionTicket);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return 'seed-eng-241';
  },
  saveActiveMissionTicket: (ticketId: string) => {
    try {
      window.localStorage.setItem(KEYS.activeMissionTicket, ticketId);
    } catch {
      // ignore
    }
  },

  getAgentSessions: (): AgentWorktreeSession[] =>
    loadJSON<AgentWorktreeSession[]>(KEYS.agentSessions, INITIAL_AGENT_SESSIONS),
  saveAgentSessions: (sessions: AgentWorktreeSession[]) => saveJSON(KEYS.agentSessions, sessions),

  getE2ESpecs: (): E2ETestSpec[] => loadJSON<E2ETestSpec[]>(KEYS.e2eSpecs, INITIAL_E2E_SPECS),
  saveE2ESpecs: (specs: E2ETestSpec[]) => saveJSON(KEYS.e2eSpecs, specs),
};
