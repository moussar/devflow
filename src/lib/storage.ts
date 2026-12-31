import type {
  BitbucketPR,
  ClaudePromptRecipe,
  ClaudeSessionLog,
  DailyTask,
  JiraTicket,
  StandupNotes,
} from '../types';
import { getDefaultRecipes, TRANSLATIONS, type Language } from './i18n';

const KEYS = {
  tasks: 'devflow_daily_tasks_v1',
  standup: 'devflow_standup_v1',
  tickets: 'devflow_jira_tickets_v1',
  prs: 'devflow_bitbucket_prs_v1',
  recipes: 'devflow_claude_recipes_v1',
  sessions: 'devflow_claude_sessions_v1',
  theme: 'devflow_theme_v1',
  language: 'devflow_lang_v1',
  zoom: 'devflow_zoom_v1',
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
  getTasks: (): DailyTask[] => loadJSON<DailyTask[]>(KEYS.tasks, []),
  saveTasks: (tasks: DailyTask[]) => saveJSON(KEYS.tasks, tasks),

  getStandup: (): StandupNotes =>
    loadJSON<StandupNotes>(KEYS.standup, {
      date: getTodayKey(),
      yesterday: '',
      today: '',
      blockers: '',
    }),
  saveStandup: (notes: StandupNotes) => saveJSON(KEYS.standup, notes),

  getTickets: (): JiraTicket[] => loadJSON<JiraTicket[]>(KEYS.tickets, []),
  saveTickets: (tickets: JiraTicket[]) => saveJSON(KEYS.tickets, tickets),

  getPRs: (): BitbucketPR[] => loadJSON<BitbucketPR[]>(KEYS.prs, []),
  savePRs: (prs: BitbucketPR[]) => saveJSON(KEYS.prs, prs),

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
};
