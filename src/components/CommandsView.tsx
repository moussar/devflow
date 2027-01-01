import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  Check,
  Command,
  Copy,
  Play,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CommandFamily,
  CommandFieldKey,
  CommandRunStatus,
  CommandSource,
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
  onAddCommand?: (data: Omit<DevCommandItem, 'id'>) => void;
  onDeleteCommand?: (id: string) => void;
  onNotify?: (kind: 'success' | 'error', message: string) => void;
}

const FAMILIES: CommandFamily[] = ['build', 'test', 'run', 'git', 'clean', 'release'];
const KNOWN_FIELDS: CommandFieldKey[] = ['library', 'testFile', 'version', 'branch'];
const LIBRARIES = ['payments-api', 'checkout-ui', 'auth-core', 'billing-worker', 'shared-utils'];

const RUN_STATUS_DOT: Record<CommandRunStatus, string> = {
  passed: 'bg-emerald-500',
  failed: 'bg-red-500',
  running: 'bg-blue-500 animate-pulse',
};

const RUN_STATUS_TEXT: Record<CommandRunStatus, string> = {
  passed: 'text-emerald-700 dark:text-emerald-400',
  failed: 'text-red-700 dark:text-red-400',
  running: 'text-blue-700 dark:text-blue-400',
};

const SOURCE_TEXT: Record<CommandSource, string> = {
  preset: 'text-slate-400 dark:text-slate-500',
  user: 'text-slate-600 dark:text-slate-300',
  claude: 'text-amber-700 dark:text-amber-400',
  opencode: 'text-indigo-700 dark:text-indigo-400',
};

type ListPreviewState = 'normal' | 'loading' | 'empty' | 'error';

interface AgentSuggestion {
  name: Record<Language, string>;
  description: Record<Language, string>;
  family: CommandFamily;
  commandTemplate: string;
  defaultValues?: Partial<Record<CommandFieldKey, string>>;
  pinned: boolean;
}

const AGENT_SUGGESTIONS: Record<'claude' | 'opencode', AgentSuggestion[]> = {
  claude: [
    {
      name: {
        fr: 'Typecheck libs affectées',
        en: 'Typecheck affected libs',
      },
      description: {
        fr: 'Vérifie les types TypeScript uniquement sur les projets touchés depuis la branche cible.',
        en: 'Checks TypeScript types only on projects affected relative to the target branch.',
      },
      family: 'build',
      commandTemplate: 'npx nx affected -t typecheck --base=origin/{{branch}}',
      defaultValues: { branch: 'develop' },
      pinned: true,
    },
    {
      name: {
        fr: 'Jest fichier ciblé (watch)',
        en: 'Jest focused spec (watch)',
      },
      description: {
        fr: 'Relance un seul fichier de test Jest en mode watch sans rebuild du monorepo.',
        en: 'Re-runs a single Jest spec in watch mode without rebuilding the monorepo.',
      },
      family: 'test',
      commandTemplate: 'npx nx test {{library}} --testFile={{testFile}} --watch',
      defaultValues: { library: 'payments-api', testFile: 'src/index.spec.ts' },
      pinned: false,
    },
    {
      name: {
        fr: 'Nettoyer branches mergées',
        en: 'Prune merged local branches',
      },
      description: {
        fr: 'Supprime les branches locales déjà fusionnées dans la branche de référence.',
        en: 'Deletes local git branches that are already merged into the base branch.',
      },
      family: 'git',
      commandTemplate: 'git branch --merged {{branch}} | grep -v "\\*\\|{{branch}}" | xargs -r git branch -d',
      defaultValues: { branch: 'develop' },
      pinned: false,
    },
  ],
  opencode: [
    {
      name: {
        fr: 'Couverture Jest ciblée',
        en: 'Focused Jest coverage',
      },
      description: {
        fr: 'Génère le rapport de couverture Jest uniquement sur la lib en cours.',
        en: 'Generates the Jest coverage report scoped to the active library.',
      },
      family: 'test',
      commandTemplate: 'npx nx test {{library}} --coverage --skip-nx-cache',
      defaultValues: { library: 'checkout-ui' },
      pinned: true,
    },
    {
      name: {
        fr: 'Reset cache Nx & RoboHydra',
        en: 'Reset Nx cache & RoboHydra',
      },
      description: {
        fr: 'Vide le cache Nx local et réinitialise les stubs RoboHydra avant un run E2E.',
        en: 'Clears local Nx cache and resets RoboHydra stubs before an E2E run.',
      },
      family: 'clean',
      commandTemplate: 'npx nx reset && rm -rf tmp/robohydra-state',
      pinned: false,
    },
    {
      name: {
        fr: 'Release dry-run version',
        en: 'Dry-run version release',
      },
      description: {
        fr: 'Simule le bump de version et le changelog sans pousser de tag Git.',
        en: 'Simulates a version bump and changelog without pushing any Git tag.',
      },
      family: 'release',
      commandTemplate: 'npx nx release version {{version}} --dry-run',
      defaultValues: { version: '2.19.0' },
      pinned: false,
    },
  ],
};

function detectFields(template: string): CommandFieldKey[] {
  const found: CommandFieldKey[] = [];
  const regex = /\{\{(\w+)\}\}/g;
  let match: RegExpExecArray | null = regex.exec(template);
  while (match) {
    const key = match[1] as CommandFieldKey;
    if (KNOWN_FIELDS.includes(key) && !found.includes(key)) {
      found.push(key);
    }
    match = regex.exec(template);
  }
  return found;
}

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
  onAddCommand,
  onDeleteCommand,
  onNotify,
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
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add Command Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSource, setModalSource] = useState<'user' | 'claude' | 'opencode'>('user');
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formFamily, setFormFamily] = useState<CommandFamily>('test');
  const [formTemplate, setFormTemplate] = useState('');
  const [formDefaults, setFormDefaults] = useState<Partial<Record<CommandFieldKey, string>>>({
    library: 'payments-api',
    testFile: 'src/index.spec.ts',
    version: '2.19.0',
    branch: 'develop',
  });
  const [formPinned, setFormPinned] = useState(false);
  const [formError, setFormError] = useState('');
  const suggestionIdxRef = useRef({ claude: 0, opencode: 0 });

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const detectedFields = useMemo(() => detectFields(formTemplate), [formTemplate]);

  const previewCommand = useMemo(() => {
    if (!formTemplate.trim()) return '';
    return formTemplate
      .replace(/\{\{(\w+)\}\}/g, (_match, key: CommandFieldKey) => (formDefaults[key] || '').trim())
      .replace(/\s+/g, ' ')
      .trim();
  }, [formTemplate, formDefaults]);

  const openCreateModal = (source: 'user' | 'claude' | 'opencode') => {
    setFormError('');
    setModalSource(source);
    if (source === 'user') {
      setFormName('');
      setFormDesc('');
      setFormFamily('test');
      setFormTemplate('');
      setFormDefaults({
        library: 'payments-api',
        testFile: 'src/index.spec.ts',
        version: '2.19.0',
        branch: 'develop',
      });
      setFormPinned(false);
    } else {
      const pool = AGENT_SUGGESTIONS[source];
      const idx = suggestionIdxRef.current[source] % pool.length;
      suggestionIdxRef.current[source] = idx + 1;
      const pick = pool[idx];
      setFormName(pick.name[lang]);
      setFormDesc(pick.description[lang]);
      setFormFamily(pick.family);
      setFormTemplate(pick.commandTemplate);
      setFormDefaults({
        library: 'payments-api',
        testFile: 'src/index.spec.ts',
        version: '2.19.0',
        branch: 'develop',
        ...pick.defaultValues,
      });
      setFormPinned(pick.pinned);
    }
    setModalOpen(true);
  };

  const handleSaveCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formTemplate.trim()) {
      setFormError(c.validationRequired);
      return;
    }
    const fields = detectFields(formTemplate);
    const defaultValues: Partial<Record<CommandFieldKey, string>> = {};
    for (const f of fields) {
      if (formDefaults[f]?.trim()) {
        defaultValues[f] = formDefaults[f]!.trim();
      }
    }
    onAddCommand?.({
      name: formName.trim(),
      description: formDesc.trim(),
      family: formFamily,
      commandTemplate: formTemplate.trim(),
      fields,
      defaultValues: Object.keys(defaultValues).length > 0 ? defaultValues : undefined,
      pinned: formPinned,
      addedBy: modalSource,
    });
    setModalOpen(false);
  };

  const insertToken = (field: CommandFieldKey) => {
    const token = `{{${field}}}`;
    setFormTemplate((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed} ${token}` : token;
    });
  };

  const updateField = (cmdId: string, field: CommandFieldKey, value: string) => {
    setFieldOverrides((prev) => ({
      ...prev,
      [cmdId]: {
        ...prev[cmdId],
        [field]: value,
      },
    }));
  };

  const handleCopyCommand = (cmdId: string, resolved: string) => {
    void navigator.clipboard?.writeText(resolved);
    setCopiedId(cmdId);
    onNotify?.('success', c.copiedToast);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === cmdId ? null : cur));
    }, 1500);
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
        (cmd.addedBy ? c.sourceLabels[cmd.addedBy].toLowerCase().includes(q) : false) ||
        resolved.includes(q)
      );
    });
  }, [commands, activeFamily, search, listState, fieldOverrides, c.sourceLabels]);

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

  const branchOptions = useMemo(
    () => Array.from(new Set(['release/2.19', 'release/2.18', 'develop', 'main', ...availableBranches])),
    [availableBranches]
  );

  const renderCommandCard = (cmd: DevCommandItem) => {
    const overrides = fieldOverrides[cmd.id] || {};
    const resolvedCmd = resolveCommandTemplate(cmd, overrides);
    const source: CommandSource = cmd.addedBy || 'preset';
    const isCopied = copiedId === cmd.id;

    return (
      <article
        key={cmd.id}
        className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3.5"
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                {cmd.name}
              </h3>
              <div className="flex items-center gap-1.5 text-[11px] mt-0.5 flex-wrap">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  {t.commandFamilies[cmd.family]}
                </span>
                {source !== 'preset' && (
                  <>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className={`font-medium ${SOURCE_TEXT[source]}`}>
                      {c.sourceLabels[source]}
                    </span>
                  </>
                )}
              </div>
              {cmd.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {cmd.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onTogglePin(cmd.id)}
                aria-label={cmd.pinned ? c.unpinAria : c.pinAria}
                aria-pressed={cmd.pinned}
                title={cmd.pinned ? c.unpinAria : c.pinAria}
                className={`p-1.5 rounded-md transition-colors ${
                  cmd.pinned
                    ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Star className={`w-4 h-4 ${cmd.pinned ? 'fill-current' : ''}`} />
              </button>
              {onDeleteCommand && (
                <button
                  type="button"
                  onClick={() => onDeleteCommand(cmd.id)}
                  aria-label={c.deleteCmdAria}
                  title={c.deleteCmdAria}
                  className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Command line with quick copy */}
          <div className="flex items-center gap-2 px-2.5 py-2 rounded-md bg-slate-950 border border-slate-800">
            <code className="flex-1 min-w-0 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-nowrap">
              $ {resolvedCmd}
            </code>
            <button
              type="button"
              onClick={() => handleCopyCommand(cmd.id, resolvedCmd)}
              aria-label={c.copyCmdBtn}
              title={c.copyCmdBtn}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
            >
              {isCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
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

        {/* Footer: Unboxed status dot + time + Run button */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 text-[11px]">
            {cmd.lastRunStatus ? (
              <>
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${RUN_STATUS_DOT[cmd.lastRunStatus]}`} />
                <span className={`font-medium whitespace-nowrap ${RUN_STATUS_TEXT[cmd.lastRunStatus]}`}>
                  {t.commandRunStatuses[cmd.lastRunStatus]}
                </span>
                {cmd.lastRunAt && (
                  <>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums truncate">
                      {formatRelativeDate(cmd.lastRunAt, lang)}
                    </span>
                  </>
                )}
              </>
            ) : (
              <span className="text-slate-400 dark:text-slate-500">{c.neverRun}</span>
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
      {/* Command Wiki header with User / Claude / OpenCode actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 tracking-tight">
              {c.wikiTitle}
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {commands.length}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
            {c.wikiSubtitle}
          </p>
        </div>

        {onAddCommand && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openCreateModal('claude')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/70 hover:bg-amber-100 dark:hover:bg-amber-950/70 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {c.proposeClaudeBtn}
            </button>
            <button
              type="button"
              onClick={() => openCreateModal('opencode')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-800 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/70 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5" />
              {c.proposeOpenCodeBtn}
            </button>
            <button
              type="button"
              onClick={() => openCreateModal('user')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {c.addCommandBtn}
            </button>
          </div>
        )}
      </div>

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

      {/* Add / Agent-Suggest Command Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveCommand}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {modalSource === 'user' ? c.modalTitle : c.modalTitleAgent(modalSource)}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{c.modalDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={c.cancelBtn}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Source switcher */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {c.fieldFamily}
                  </span>
                  <select
                    value={formFamily}
                    onChange={(e) => setFormFamily(e.target.value as CommandFamily)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {FAMILIES.map((f) => (
                      <option key={f} value={f}>
                        {t.commandFamilies[f]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {c.fieldSource}
                  </span>
                  <select
                    value={modalSource}
                    onChange={(e) => setModalSource(e.target.value as 'user' | 'claude' | 'opencode')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="user">{c.sourceLabels.user}</option>
                    <option value="claude">{c.sourceLabels.claude}</option>
                    <option value="opencode">{c.sourceLabels.opencode}</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {c.fieldName}
                </span>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder={c.fieldNamePlaceholder}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {c.fieldDesc}
                </span>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder={c.fieldDescPlaceholder}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                />
              </label>

              <div className="space-y-1.5">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {c.fieldTemplate}
                  </span>
                  <input
                    type="text"
                    value={formTemplate}
                    onChange={(e) => {
                      setFormTemplate(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder={c.fieldTemplatePlaceholder}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {c.fieldTemplateHint}
                  </span>
                  {KNOWN_FIELDS.map((field) => (
                    <button
                      key={field}
                      type="button"
                      onClick={() => insertToken(field)}
                      className="px-1.5 py-0.5 text-[11px] font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-950 dark:hover:text-blue-300 transition-colors"
                    >
                      {`{{${field}}}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Detected variable default values */}
              <div className="space-y-2">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {c.fieldDetectedVars}
                </span>
                {detectedFields.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500">{c.fieldNoVars}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {detectedFields.map((field) => (
                      <label key={field} className="block space-y-1">
                        <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                          {t.commandFieldLabels[field]} ({`{{${field}}}`})
                        </span>
                        <input
                          type="text"
                          value={formDefaults[field] || ''}
                          onChange={(e) =>
                            setFormDefaults((prev) => ({ ...prev, [field]: e.target.value }))
                          }
                          placeholder={c.fieldDefaultVal}
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Live resolved preview */}
              {previewCommand && (
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {c.previewLabel}
                  </span>
                  <div className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-300 overflow-x-auto whitespace-nowrap">
                    $ {previewCommand}
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={formPinned}
                  onChange={(e) => setFormPinned(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
                />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {c.fieldPinOnCreate}
                </span>
              </label>

              {formError && (
                <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {formError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
              >
                {c.cancelBtn}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {c.saveBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
