import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  Command,
  FileText,
  GitBranch,
  GitPullRequest,
  KanbanSquare,
  Play,
  Search,
  Settings2,
  Star,
  Terminal,
  X,
} from 'lucide-react';
import type {
  BitbucketPR,
  CommandRunStatus,
  DesignVersion,
  DevCommandItem,
  JiraTicket,
  KnowledgeEntry,
  NavSection,
  NoteFile,
} from '../types';
import { TRANSLATIONS, type Language } from '../lib/i18n';
import { resolveCommandTemplate } from './CommandsView';

interface CommandPaletteModalProps {
  lang: Language;
  designVersion: DesignVersion;
  open: boolean;
  commands: DevCommandItem[];
  tickets: JiraTicket[];
  prs: BitbucketPR[];
  knowledge: KnowledgeEntry[];
  notes: NoteFile[];
  onClose: () => void;
  onRunCommand: (cmd: DevCommandItem, resolvedCommand: string) => void;
  onNavigate: (section: NavSection) => void;
  onSelectTicket: (ticketId: string) => void;
  onSelectKnowledge: (entryId: string) => void;
  onSelectNote: (noteId: string) => void;
}

type PaletteScope = 'all' | 'commands' | 'tickets' | 'prs' | 'knowledge' | 'notes' | 'nav';

interface PaletteEntry {
  id: string;
  scope: Exclude<PaletteScope, 'all'>;
  title: string;
  subtitle: string;
  meta?: string;
  pinned?: boolean;
  statusPill?: CommandRunStatus;
  onSelect: () => void;
}

const RUN_STATUS_PILL: Record<CommandRunStatus, string> = {
  passed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  failed: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
  running: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
};

export function CommandPaletteModal({
  lang,
  designVersion,
  open,
  commands,
  tickets,
  prs,
  knowledge,
  notes,
  onClose,
  onRunCommand,
  onNavigate,
  onSelectTicket,
  onSelectKnowledge,
  onSelectNote,
}: CommandPaletteModalProps) {
  const t = TRANSLATIONS[lang];
  const c = t.commands;
  const cm = t.common;
  const v2 = t.v2;
  const isV2 = designVersion === 'v2';

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<PaletteScope>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setScope('all');
    setActiveIndex(0);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  // V1 commands-only matches
  const v1Matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...commands].sort((a, b) => Number(b.pinned) - Number(a.pinned));
    if (!q) return sorted;
    return sorted.filter((cmd) => {
      const resolved = resolveCommandTemplate(cmd).toLowerCase();
      return (
        cmd.name.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        cmd.family.toLowerCase().includes(q) ||
        resolved.includes(q)
      );
    });
  }, [commands, query]);

  // V2 global universal matches across Commands, Jira, PRs, Knowledge, Notes, Navigation
  const v2Entries = useMemo<PaletteEntry[]>(() => {
    if (!isV2) return [];
    const q = query.trim().toLowerCase();
    const out: PaletteEntry[] = [];

    if (scope === 'all' || scope === 'commands') {
      const sortedCmds = [...commands].sort((a, b) => Number(b.pinned) - Number(a.pinned));
      for (const cmd of sortedCmds) {
        const resolved = resolveCommandTemplate(cmd);
        if (
          !q ||
          cmd.name.toLowerCase().includes(q) ||
          cmd.description.toLowerCase().includes(q) ||
          resolved.toLowerCase().includes(q)
        ) {
          out.push({
            id: `cmd-${cmd.id}`,
            scope: 'commands',
            title: cmd.name,
            subtitle: resolved,
            meta: t.commandFamilies[cmd.family],
            pinned: cmd.pinned,
            statusPill: cmd.lastRunStatus,
            onSelect: () => {
              onRunCommand(cmd, resolved);
              onClose();
            },
          });
        }
      }
    }

    if (scope === 'all' || scope === 'tickets') {
      for (const ticket of tickets) {
        if (
          !q ||
          ticket.key.toLowerCase().includes(q) ||
          ticket.title.toLowerCase().includes(q) ||
          ticket.component.toLowerCase().includes(q) ||
          ticket.sprint.toLowerCase().includes(q)
        ) {
          out.push({
            id: `jira-${ticket.id}`,
            scope: 'tickets',
            title: `${ticket.key} — ${ticket.title}`,
            subtitle: `${ticket.component} · ${t.ticketStatus[ticket.status]}${
              ticket.sprint ? ` · ${ticket.sprint}` : ''
            }`,
            onSelect: () => {
              onSelectTicket(ticket.id);
              onClose();
            },
          });
        }
      }
    }

    if (scope === 'all' || scope === 'prs') {
      for (const pr of prs) {
        if (
          !q ||
          pr.title.toLowerCase().includes(q) ||
          String(pr.number).includes(q) ||
          pr.author.toLowerCase().includes(q) ||
          pr.sourceBranch.toLowerCase().includes(q)
        ) {
          out.push({
            id: `pr-${pr.id}`,
            scope: 'prs',
            title: `#${pr.number} ${pr.title}`,
            subtitle: `${pr.author} · ${pr.sourceBranch} → ${pr.targetBranch}`,
            onSelect: () => {
              onNavigate('bitbucket');
              onClose();
            },
          });
        }
      }
    }

    if (scope === 'all' || scope === 'knowledge') {
      for (const entry of knowledge) {
        if (
          !q ||
          entry.title.toLowerCase().includes(q) ||
          (entry.space || '').toLowerCase().includes(q) ||
          entry.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          entry.content.toLowerCase().includes(q)
        ) {
          out.push({
            id: `kb-${entry.id}`,
            scope: 'knowledge',
            title: entry.title,
            subtitle: `${t.knowledgeKinds[entry.kind]}${entry.space ? ` · ${entry.space}` : ''}`,
            pinned: entry.pinned,
            onSelect: () => {
              onSelectKnowledge(entry.id);
              onClose();
            },
          });
        }
      }
    }

    if (scope === 'all' || scope === 'notes') {
      for (const note of notes) {
        if (
          !q ||
          note.title.toLowerCase().includes(q) ||
          note.filename.toLowerCase().includes(q) ||
          note.content.toLowerCase().includes(q)
        ) {
          out.push({
            id: `note-${note.id}`,
            scope: 'notes',
            title: note.title,
            subtitle: `${note.filename} · ${note.date}`,
            onSelect: () => {
              onSelectNote(note.id);
              onClose();
            },
          });
        }
      }
    }

    if (scope === 'all' || scope === 'nav') {
      const pages: Array<{ id: NavSection; label: string }> = [
        { id: 'daily', label: t.nav.daily },
        { id: 'jira', label: t.nav.jira },
        { id: 'bitbucket', label: t.nav.bitbucket },
        { id: 'work', label: t.nav.work },
        { id: 'commands', label: t.nav.commands },
        { id: 'notes', label: t.nav.notes },
        { id: 'knowledge', label: t.nav.knowledge },
        { id: 'claude', label: designVersion === 'v2' ? t.v3.agentsNavLabel : t.nav.claude },
        { id: 'settings', label: t.nav.settings },
      ];
      for (const page of pages) {
        if (!q || page.label.toLowerCase().includes(q) || page.id.includes(q)) {
          out.push({
            id: `nav-${page.id}`,
            scope: 'nav',
            title: page.label,
            subtitle: v2.paletteGroupNav,
            onSelect: () => {
              onNavigate(page.id);
              onClose();
            },
          });
        }
      }
    }

    return scope === 'all' && !q ? out.slice(0, 18) : out.slice(0, 30);
  }, [
    isV2,
    query,
    scope,
    commands,
    tickets,
    prs,
    knowledge,
    notes,
    t,
    v2.paletteGroupNav,
    onRunCommand,
    onClose,
    onSelectTicket,
    onNavigate,
    onSelectKnowledge,
    onSelectNote,
  ]);

  const totalLength = isV2 ? v2Entries.length : v1Matches.length;

  useEffect(() => {
    if (activeIndex >= totalLength) {
      setActiveIndex(0);
    }
  }, [totalLength, activeIndex]);

  if (!open) return null;

  const handleRunV1Item = (cmd: DevCommandItem) => {
    onRunCommand(cmd, resolveCommandTemplate(cmd));
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (totalLength ? (idx + 1) % totalLength : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) => (totalLength ? (idx - 1 + totalLength) % totalLength : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isV2 && v2Entries[activeIndex]) {
        v2Entries[activeIndex].onSelect();
      } else if (!isV2 && v1Matches[activeIndex]) {
        handleRunV1Item(v1Matches[activeIndex]);
      }
    }
  };

  const scopeIcon = (s: Exclude<PaletteScope, 'all'>) => {
    switch (s) {
      case 'commands':
        return <Command className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
      case 'tickets':
        return <KanbanSquare className="w-3.5 h-3.5 text-blue-500 shrink-0" />;
      case 'prs':
        return <GitPullRequest className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />;
      case 'knowledge':
        return <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
      case 'notes':
        return <FileText className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
      case 'nav':
        return <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    }
  };

  const scopeGroupLabel: Record<Exclude<PaletteScope, 'all'>, string> = {
    commands: v2.paletteGroupCommands,
    tickets: v2.paletteGroupTickets,
    prs: v2.paletteGroupPRs,
    knowledge: v2.paletteGroupKnowledge,
    notes: v2.paletteGroupNotes,
    nav: v2.paletteGroupNav,
  };

  const navScopeIconFallback = (id: string) => {
    if (id === 'nav-daily') return <CalendarCheck2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    if (id === 'nav-work') return <GitBranch className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    if (id === 'nav-claude') return <Terminal className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    if (id === 'nav-settings') return <Settings2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    return <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
  };

  // V2 Global Universal Search & Jump Palette
  if (isV2) {
    const tabs: Array<{ id: PaletteScope; label: string }> = [
      { id: 'all', label: v2.paletteTabAll },
      { id: 'commands', label: v2.paletteTabCommands },
      { id: 'tickets', label: v2.paletteTabTickets },
      { id: 'prs', label: v2.paletteTabPRs },
      { id: 'knowledge', label: v2.paletteTabKnowledge },
      { id: 'notes', label: v2.paletteTabNotes },
      { id: 'nav', label: v2.paletteTabNav },
    ];

    let lastRenderedScope: Exclude<PaletteScope, 'all'> | null = null;

    return (
      <div
        className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-20 px-4 bg-slate-950/50"
        role="dialog"
        aria-modal="true"
        aria-label={c.paletteTitle}
        onClick={onClose}
      >
        <div
          className="w-full max-w-2xl rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xl"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={handleKeyDown}
        >
          {/* Search input */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              placeholder={v2.palettePlaceholder}
              className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label={cm.close}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scope tabs */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setScope(tab.id);
                  setActiveIndex(0);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  scope === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Grouped results */}
          <div className="max-h-96 overflow-y-auto">
            {v2Entries.length === 0 ? (
              <p className="px-4 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                {v2.paletteEmpty}
              </p>
            ) : (
              <div>
                {v2Entries.map((entry, idx) => {
                  const showGroupHeader = entry.scope !== lastRenderedScope;
                  lastRenderedScope = entry.scope;
                  const active = idx === activeIndex;

                  return (
                    <div key={entry.id}>
                      {showGroupHeader && (
                        <div className="px-4 py-1.5 bg-slate-50/80 dark:bg-slate-950/50 border-y first:border-t-0 border-slate-100 dark:border-slate-800/70 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {scopeGroupLabel[entry.scope]}
                        </div>
                      )}
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={entry.onSelect}
                        className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                          active
                            ? 'bg-blue-50/80 dark:bg-blue-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {entry.scope === 'nav'
                            ? navScopeIconFallback(entry.id)
                            : scopeIcon(entry.scope)}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              {entry.pinned && (
                                <Star className="w-3 h-3 text-amber-500 fill-current shrink-0" />
                              )}
                              <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                                {entry.title}
                              </span>
                            </div>
                            <p
                              className={`text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 ${
                                entry.scope === 'commands' ? 'font-mono' : ''
                              }`}
                            >
                              {entry.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {entry.statusPill && (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${RUN_STATUS_PILL[entry.statusPill]}`}
                            >
                              {t.commandRunStatuses[entry.statusPill]}
                            </span>
                          )}
                          {entry.scope === 'commands' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 rounded">
                              <Play className="w-2.5 h-2.5" />
                              {c.runBtn}
                            </span>
                          ) : (
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer hint */}
          <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{v2.paletteHint}</span>
            <span className="font-mono">{c.paletteShortcut}</span>
          </div>
        </div>
      </div>
    );
  }

  // V1 Original Commands-Only Palette
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/50"
      role="dialog"
      aria-modal="true"
      aria-label={c.paletteTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-lg"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={c.palettePlaceholder}
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={cm.close}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results list */}
        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          {v1Matches.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {c.paletteEmpty}
            </p>
          ) : (
            v1Matches.map((cmd, idx) => {
              const active = idx === activeIndex;
              const resolved = resolveCommandTemplate(cmd);
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleRunV1Item(cmd)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    active
                      ? 'bg-blue-50/80 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2">
                      {cmd.pinned && (
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-current shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {cmd.name}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                        {t.commandFamilies[cmd.family]}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {resolved}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {cmd.lastRunStatus && (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${RUN_STATUS_PILL[cmd.lastRunStatus]}`}
                      >
                        {t.commandRunStatuses[cmd.lastRunStatus]}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 rounded">
                      <Play className="w-3 h-3" />
                      {c.runBtn}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer hint */}
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>{c.paletteHint}</span>
          <span className="font-mono">{c.paletteShortcut}</span>
        </div>
      </div>
    </div>
  );
}
