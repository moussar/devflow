import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Command,
  Play,
  Search,
  Star,
} from 'lucide-react';
import type {
  CommandFamily,
  CommandFieldKey,
  CommandRunStatus,
  DevCommandItem,
} from '../types';
import { formatRelativeDate } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface CommandsViewProps {
  lang: Language;
  showStatePreviewBar?: boolean;
  commands: DevCommandItem[];
  availableBranches: string[];
  onTogglePin: (id: string) => void;
  onRunCommand: (cmd: DevCommandItem, resolvedCommand: string) => void;
  onOpenPalette: () => void;
}

const FAMILIES: CommandFamily[] = ['build', 'test', 'run', 'git', 'clean', 'release'];
const LIBRARIES = ['payments-api', 'checkout-ui', 'auth-core', 'billing-worker', 'shared-utils'];

const RUN_STATUS_PILL: Record<CommandRunStatus, string> = {
  passed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  failed: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
  running: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
};

type ListPreviewState = 'normal' | 'loading' | 'empty' | 'error';

export function resolveCommandTemplate(
  cmd: DevCommandItem,
  overrides?: Partial<Record<CommandFieldKey, string>>
): string {
  const merged = { ...cmd.defaultValues, ...overrides };
  return cmd.commandTemplate
    .replace(/\{\{(\w+)\}\}/g, (_match, key: CommandFieldKey) => (merged[key] || '').trim())
    .replace(/\s+/g, ' ')
    .trim();
}

export function CommandsView({
  lang,
  showStatePreviewBar = true,
  commands,
  availableBranches,
  onTogglePin,
  onRunCommand,
  onOpenPalette,
}: CommandsViewProps) {
  const t = TRANSLATIONS[lang];
  const c = t.commands;
  const cm = t.common;

  const [search, setSearch] = useState('');
  const [activeFamily, setActiveFamily] = useState<CommandFamily | 'all'>('all');
  const [rawListState, setListState] = useState<ListPreviewState>('normal');
  const listState: ListPreviewState = showStatePreviewBar ? rawListState : 'normal';
  const [fieldOverrides, setFieldOverrides] = useState<
    Record<string, Partial<Record<CommandFieldKey, string>>>
  >({});

  const updateField = (cmdId: string, field: CommandFieldKey, value: string) => {
    setFieldOverrides((prev) => ({
      ...prev,
      [cmdId]: {
        ...prev[cmdId],
        [field]: value,
      },
    }));
  };

  const filteredCommands = useMemo(() => {
    if (listState === 'empty') return [];
    const q = search.trim().toLowerCase();
    return commands.filter((cmd) => {
      if (activeFamily !== 'all' && cmd.family !== activeFamily) return false;
      if (!q) return true;
      const resolved = resolveCommandTemplate(cmd, fieldOverrides[cmd.id]).toLowerCase();
      return (
        cmd.name.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        cmd.family.toLowerCase().includes(q) ||
        resolved.includes(q)
      );
    });
  }, [commands, activeFamily, search, listState, fieldOverrides]);

  const pinnedCommands = useMemo(
    () => filteredCommands.filter((cmd) => cmd.pinned),
    [filteredCommands]
  );

  const groupedByFamily = useMemo(() => {
    const groups: Array<{ family: CommandFamily; items: DevCommandItem[] }> = [];
    for (const family of FAMILIES) {
      const items = filteredCommands.filter((cmd) => cmd.family === family && !cmd.pinned);
      if (items.length > 0) {
        groups.push({ family, items });
      }
    }
    return groups;
  }, [filteredCommands]);

  const renderCommandCard = (cmd: DevCommandItem) => {
    const overrides = fieldOverrides[cmd.id] || {};
    const resolvedCmd = resolveCommandTemplate(cmd, overrides);
    const branchOptions = Array.from(
      new Set(['release/2.19', 'release/2.18', 'develop', 'main', ...availableBranches])
    );

    return (
      <article
        key={cmd.id}
        className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3.5"
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                  {cmd.name}
                </h3>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {t.commandFamilies[cmd.family]}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {cmd.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onTogglePin(cmd.id)}
              aria-label={cmd.pinned ? c.unpinAria : c.pinAria}
              aria-pressed={cmd.pinned}
              className={`p-1.5 rounded-md transition-colors shrink-0 ${
                cmd.pinned
                  ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Star className={`w-4 h-4 ${cmd.pinned ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Command line in small mono text */}
          <div className="px-2.5 py-2 rounded-md bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-nowrap">
            $ {resolvedCmd}
          </div>

          {/* Optional fields (library, test file, version, branch) */}
          {cmd.fields.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
              {cmd.fields.map((field) => {
                const val = overrides[field] ?? cmd.defaultValues?.[field] ?? '';
                if (field === 'library') {
                  return (
                    <label key={field} className="block space-y-1">
                      <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {t.commandFieldLabels.library}
                      </span>
                      <select
                        value={val}
                        onChange={(e) => updateField(cmd.id, field, e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {LIBRARIES.map((lib) => (
                          <option key={lib} value={lib}>
                            {lib}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                }

                if (field === 'branch') {
                  return (
                    <label key={field} className="block space-y-1">
                      <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {t.commandFieldLabels.branch}
                      </span>
                      <select
                        value={val}
                        onChange={(e) => updateField(cmd.id, field, e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {branchOptions.map((br) => (
                          <option key={br} value={br}>
                            {br}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                }

                return (
                  <label key={field} className="block space-y-1">
                    <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {t.commandFieldLabels[field]}
                    </span>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => updateField(cmd.id, field, e.target.value)}
                      placeholder={field === 'testFile' ? 'src/index.spec.ts' : '2.19.0'}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer: Last run status pill with time + Run button */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {cmd.lastRunStatus ? (
              <>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${RUN_STATUS_PILL[cmd.lastRunStatus]}`}
                >
                  {t.commandRunStatuses[cmd.lastRunStatus]}
                </span>
                {cmd.lastRunAt && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    {formatRelativeDate(cmd.lastRunAt, lang)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-[11px] text-slate-400 dark:text-slate-500">{c.neverRun}</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onRunCommand(cmd, resolvedCmd)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3 h-3" />
            {c.runBtn}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top bar: Search + Ctrl+K button + state preview */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 min-w-[240px] max-w-xl items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={c.searchPlaceholder}
              aria-label={c.searchAria}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="button"
            onClick={onOpenPalette}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Command className="w-3.5 h-3.5 text-slate-500" />
            <span>{c.paletteShortcut}</span>
          </button>
        </div>

        {showStatePreviewBar && (
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-md">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1.5">
              {cm.previewStateLabel}:
            </span>
            {(
              [
                ['normal', cm.stateNormal],
                ['loading', cm.stateLoading],
                ['empty', cm.stateEmpty],
                ['error', cm.stateError],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setListState(val)}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  listState === val
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Family filter strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setActiveFamily('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            activeFamily === 'all'
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          {c.allFamilies}
        </button>
        {FAMILIES.map((family) => (
          <button
            key={family}
            type="button"
            onClick={() => setActiveFamily(family)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              activeFamily === family
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {t.commandFamilies[family]}
          </button>
        ))}
      </div>

      {/* Content states */}
      {listState === 'error' ? (
        <div
          role="alert"
          className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 px-6 py-10 text-center space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 mx-auto" />
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{c.errorLoadMsg}</p>
          <button
            type="button"
            onClick={() => setListState('normal')}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md"
          >
            {cm.retry}
          </button>
        </div>
      ) : listState === 'loading' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-busy="true">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-4 space-y-3 animate-pulse"
            >
              <div className="h-4 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-4/5 bg-slate-100 dark:bg-slate-800/70 rounded" />
              <div className="h-8 bg-slate-900/70 rounded" />
              <div className="h-7 w-24 ml-auto bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      ) : filteredCommands.length === 0 ? (
        <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 px-6 py-12 text-center space-y-1.5">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{c.emptyTitle}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{c.emptyDesc}</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Pinned favourites at the top */}
          {pinnedCommands.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-current" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {c.pinnedSectionTitle}
                </h2>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  ({pinnedCommands.length})
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {pinnedCommands.map(renderCommandCard)}
              </div>
            </section>
          )}

          {/* Grouped by family: Build, Test, Run, Git, Clean, Release */}
          {groupedByFamily.map(({ family, items }) => (
            <section key={family} className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {t.commandFamilies[family]}
                </h2>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  ({items.length})
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {items.map(renderCommandCard)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
