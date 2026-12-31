import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  History,
  Terminal,
  Trash2,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeLaunchTarget,
  ClaudeMode,
  ClaudePromptRecipe,
  ClaudeSessionLog,
  JiraTicket,
} from '../types';
import { formatRelativeDate } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface ClaudeCodeViewProps {
  lang: Language;
  tickets: JiraTicket[];
  prs: BitbucketPR[];
  recipes: ClaudePromptRecipe[];
  onAddRecipe: (recipe: Omit<ClaudePromptRecipe, 'id' | 'createdAt'>) => void;
  onDeleteRecipe: (id: string) => void;
  sessions: ClaudeSessionLog[];
  onLogSession: (entry: Omit<ClaudeSessionLog, 'id' | 'createdAt'>) => void;
  onDeleteSession: (id: string) => void;
  launchTarget: ClaudeLaunchTarget | null;
  onClearLaunchTarget: () => void;
  copySignal: number;
}

const MODES: ClaudeMode[] = ['implement', 'review', 'debug', 'tests', 'pr_summary'];

function escapeShellSingleQuotes(str: string): string {
  return `'${str.replace(/'/g, `'\\''`)}'`;
}

export function ClaudeCodeView({
  lang,
  tickets,
  prs,
  recipes,
  onAddRecipe,
  onDeleteRecipe,
  sessions,
  onLogSession,
  onDeleteSession,
  launchTarget,
  onClearLaunchTarget,
  copySignal,
}: ClaudeCodeViewProps) {
  const t = TRANSLATIONS[lang];
  const c = t.claude;

  const [contextType, setContextType] = useState<'none' | 'ticket' | 'pr'>('none');
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [selectedPrId, setSelectedPrId] = useState<string>('');
  const [mode, setMode] = useState<ClaudeMode>('implement');
  const [planMode, setPlanMode] = useState(true);
  const [continueSession, setContinueSession] = useState(false);
  const [includeGitPrefix, setIncludeGitPrefix] = useState(true);
  const [instructions, setInstructions] = useState(t.claudeModeDefaults.implement);
  const prevLangRef = useRef<Language>(lang);

  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedSessionId, setCopiedSessionId] = useState<string | null>(null);

  const [showRecipeForm, setShowRecipeForm] = useState(false);
  const [recipeTitle, setRecipeTitle] = useState('');
  const [recipeMode, setRecipeMode] = useState<ClaudeMode>('implement');
  const [recipeFlags, setRecipeFlags] = useState('--permission-mode plan');
  const [recipePrompt, setRecipePrompt] = useState('');

  // Keep default mode instruction in sync when switching language if user did not edit it
  useEffect(() => {
    if (prevLangRef.current !== lang) {
      const prevDefault = TRANSLATIONS[prevLangRef.current].claudeModeDefaults[mode];
      if (instructions === prevDefault) {
        setInstructions(TRANSLATIONS[lang].claudeModeDefaults[mode]);
      }
      prevLangRef.current = lang;
    }
  }, [lang, mode, instructions]);

  useEffect(() => {
    if (!launchTarget) return;
    if (launchTarget.type === 'ticket' && launchTarget.ticket) {
      setContextType('ticket');
      setSelectedTicketId(launchTarget.ticket.id);
      const nextMode = launchTarget.mode || 'implement';
      setMode(nextMode);
      setInstructions(TRANSLATIONS[lang].claudeModeDefaults[nextMode]);
    } else if (launchTarget.type === 'pr' && launchTarget.pr) {
      setContextType('pr');
      setSelectedPrId(launchTarget.pr.id);
      const nextMode = launchTarget.mode || 'review';
      setMode(nextMode);
      setInstructions(TRANSLATIONS[lang].claudeModeDefaults[nextMode]);
    }
    onClearLaunchTarget();
  }, [launchTarget, onClearLaunchTarget, lang]);

  const activeTicket = useMemo(
    () => tickets.find((item) => item.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  const activePR = useMemo(
    () => prs.find((p) => p.id === selectedPrId) || null,
    [prs, selectedPrId]
  );

  const handleModeChange = (nextMode: ClaudeMode) => {
    setMode(nextMode);
    setInstructions(t.claudeModeDefaults[nextMode]);
  };

  const fullPrompt = useMemo(() => {
    const parts: string[] = [];

    if (contextType === 'ticket' && activeTicket) {
      parts.push(`${c.promptJiraLine}: ${activeTicket.key} — ${activeTicket.title}`);
      parts.push(`${c.promptBranchLine}: ${activeTicket.branch}`);
      if (activeTicket.notes.trim()) {
        parts.push(`${c.promptNotesLine}: ${activeTicket.notes.trim()}`);
      }
    } else if (contextType === 'pr' && activePR) {
      parts.push(
        `${c.promptPRLine}: ${activePR.repo} #${activePR.number} — ${activePR.title}`
      );
      parts.push(
        `${c.promptDiffLine}: origin/${activePR.targetBranch}...origin/${activePR.sourceBranch}`
      );
      if (activePR.ticketKey) {
        parts.push(`${c.promptLinkedJiraLine}: ${activePR.ticketKey}`);
      }
    }

    if (instructions.trim()) {
      parts.push(instructions.trim());
    }

    return parts.join('\n');
  }, [contextType, activeTicket, activePR, instructions, c]);

  const shellCommand = useMemo(() => {
    const prefixCommands: string[] = [];
    if (includeGitPrefix) {
      if (contextType === 'ticket' && activeTicket) {
        prefixCommands.push(`git checkout -B ${escapeShellSingleQuotes(activeTicket.branch)}`);
      } else if (contextType === 'pr' && activePR) {
        prefixCommands.push(
          `git fetch origin && git checkout ${escapeShellSingleQuotes(activePR.sourceBranch)}`
        );
      }
    }

    const flags: string[] = [];
    if (planMode) flags.push('--permission-mode plan');
    if (continueSession) flags.push('--continue');

    const flagStr = flags.length > 0 ? ` ${flags.join(' ')}` : '';
    const claudeCmd = `claude${flagStr} ${escapeShellSingleQuotes(fullPrompt)}`;

    return prefixCommands.length > 0
      ? `${prefixCommands.join(' && ')} && \\\n${claudeCmd}`
      : claudeCmd;
  }, [
    includeGitPrefix,
    contextType,
    activeTicket,
    activePR,
    planMode,
    continueSession,
    fullPrompt,
  ]);

  const contextRef = useMemo(() => {
    if (contextType === 'ticket' && activeTicket) return activeTicket.key;
    if (contextType === 'pr' && activePR) return `${activePR.repo} #${activePR.number}`;
    return c.freeSession;
  }, [contextType, activeTicket, activePR, c.freeSession]);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(shellCommand);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
      onLogSession({
        contextRef,
        mode,
        summary:
          contextType === 'ticket' && activeTicket
            ? activeTicket.title
            : contextType === 'pr' && activePR
            ? activePR.title
            : instructions.slice(0, 72),
        command: shellCommand,
      });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (copySignal > 0) {
      void handleCopyCommand();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [copySignal]);

  const handleCopyPromptOnly = async () => {
    try {
      await navigator.clipboard.writeText(fullPrompt);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleApplyRecipe = (recipe: ClaudePromptRecipe) => {
    setMode(recipe.mode);
    setInstructions(recipe.prompt);
    setPlanMode(recipe.flags.includes('--permission-mode plan'));
    setContinueSession(recipe.flags.includes('--continue'));
  };

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeTitle.trim() || !recipePrompt.trim()) return;
    onAddRecipe({
      title: recipeTitle.trim(),
      mode: recipeMode,
      flags: recipeFlags.trim(),
      prompt: recipePrompt.trim(),
    });
    setRecipeTitle('');
    setRecipePrompt('');
    setShowRecipeForm(false);
  };

  const handleCopyHistorical = async (session: ClaudeSessionLog) => {
    try {
      await navigator.clipboard.writeText(session.command);
      setCopiedSessionId(session.id);
      window.setTimeout(() => setCopiedSessionId(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-8">
        <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {c.builderTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{c.builderDesc}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {c.contextSourceLabel}
              </label>
              <select
                value={contextType}
                onChange={(e) => setContextType(e.target.value as 'none' | 'ticket' | 'pr')}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="none">{c.contextNone}</option>
                <option value="ticket">{c.contextTicket}</option>
                <option value="pr">{c.contextPR}</option>
              </select>
            </div>

            {contextType === 'ticket' && (
              <div className="sm:col-span-8">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {c.selectTicketLabel}
                </label>
                <select
                  value={selectedTicketId}
                  onChange={(e) => setSelectedTicketId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">{c.selectTicketPlaceholder}</option>
                  {tickets.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.key} — {item.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {contextType === 'pr' && (
              <div className="sm:col-span-8">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {c.selectPRLabel}
                </label>
                <select
                  value={selectedPrId}
                  onChange={(e) => setSelectedPrId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">{c.selectPRPlaceholder}</option>
                  {prs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.repo} #{p.number} — {p.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              {c.modeLabel}
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md overflow-x-auto">
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleModeChange(m)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    mode === m
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {t.claudeModes[m]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="claude-instructions"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              {c.instructionsLabel}
            </label>
            <textarea
              id="claude-instructions"
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={planMode}
                onChange={(e) => setPlanMode(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
              />
              <span>
                {c.planModeLabel} (<span className="font-mono">--permission-mode plan</span>)
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={continueSession}
                onChange={(e) => setContinueSession(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
              />
              <span>
                {c.continueLabel} (<span className="font-mono">--continue</span>)
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeGitPrefix}
                onChange={(e) => setIncludeGitPrefix(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
              />
              <span>
                {c.gitPrefixLabel} <span className="font-mono">git checkout</span>
              </span>
            </label>
          </div>

          <div className="rounded-lg bg-slate-900 dark:bg-slate-950 border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Terminal className="w-3.5 h-3.5" />
                {c.terminalHeader} ({contextRef})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyPromptOnly}
                  className="px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 hover:border-slate-600 rounded transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedPrompt ? c.promptCopied : c.copyPrompt}
                </button>
                <button
                  type="button"
                  onClick={handleCopyCommand}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedCmd ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      {c.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      {c.copyCommand}
                    </>
                  )}
                </button>
              </div>
            </div>
            <pre className="text-xs font-mono text-slate-100 whitespace-pre-wrap break-all leading-relaxed max-h-56 overflow-y-auto">
              {shellCommand}
            </pre>
          </div>
        </section>

        <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {c.historyTitle}
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {sessions.length}
            </span>
          </div>

          {sessions.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">{c.historyEmpty}</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {sessions.slice(0, 10).map((s) => (
                <li
                  key={s.id}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-slate-900 dark:text-slate-100 truncate">
                      {s.summary || c.defaultSessionSummary}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono text-slate-700 dark:text-slate-300">
                        {s.contextRef}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t.claudeModes[s.mode]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeDate(s.createdAt, lang)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyHistorical(s)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedSessionId === s.id ? c.copied : c.recopy}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(s.id)}
                      aria-label={c.deleteHistoryAria}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="lg:col-span-5">
        <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {c.recipesTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{c.recipesDesc}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowRecipeForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              {showRecipeForm ? c.closeBtn : c.newRecipeBtn}
            </button>
          </div>

          {showRecipeForm && (
            <form
              onSubmit={handleSaveRecipe}
              className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-3"
            >
              <input
                type="text"
                required
                value={recipeTitle}
                onChange={(e) => setRecipeTitle(e.target.value)}
                placeholder={c.recipeNamePlaceholder}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={recipeMode}
                  onChange={(e) => setRecipeMode(e.target.value as ClaudeMode)}
                  className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200"
                >
                  {MODES.map((m) => (
                    <option key={m} value={m}>
                      {t.claudeModes[m]}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={recipeFlags}
                  onChange={(e) => setRecipeFlags(e.target.value)}
                  placeholder={c.recipeFlagsPlaceholder}
                  className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200"
                />
              </div>
              <textarea
                rows={3}
                required
                value={recipePrompt}
                onChange={(e) => setRecipePrompt(e.target.value)}
                placeholder={c.recipePromptPlaceholder}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {c.saveRecipeBtn}
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {recipes.map((recipe) => (
              <div key={recipe.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {recipe.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t.claudeModes[recipe.mode]}
                      {recipe.flags ? (
                        <>
                          {' '}
                          · <span className="font-mono">{recipe.flags}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleApplyRecipe(recipe)}
                      className="px-2.5 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      {c.useRecipeBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecipe(recipe.id)}
                      aria-label={c.deleteRecipeAria(recipe.title)}
                      className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {recipe.prompt}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
