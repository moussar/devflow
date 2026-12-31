import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FolderGit2,
  History,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeCliStatus,
  ClaudeConsoleEntry,
  ClaudeLaunchTarget,
  ClaudeMode,
  ClaudePermissionMode,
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

  // CLI backend status
  const [cliStatus, setCliStatus] = useState<ClaudeCliStatus | null>(null);
  const [checkingCli, setCheckingCli] = useState(true);
  const [selectedRepo, setSelectedRepo] = useState('');
  const [permissionMode, setPermissionMode] = useState<ClaudePermissionMode>('plan');
  const [activeSessionId, setActiveSessionId] = useState<string>('');

  // Context + prompt state
  const [contextType, setContextType] = useState<'none' | 'ticket' | 'pr'>('none');
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [selectedPrId, setSelectedPrId] = useState<string>('');
  const [mode, setMode] = useState<ClaudeMode>('implement');
  const [continueSession, setContinueSession] = useState(false);
  const [includeGitPrefix, setIncludeGitPrefix] = useState(true);
  const [instructions, setInstructions] = useState(t.claudeModeDefaults.implement);
  const [showCliPreview, setShowCliPreview] = useState(false);
  const prevLangRef = useRef<Language>(lang);

  // Live streaming console state
  const [entries, setEntries] = useState<ClaudeConsoleEntry[]>([]);
  const [running, setRunning] = useState(false);
  const activeRunIdRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  // Copy states
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedSessionId, setCopiedSessionId] = useState<string | null>(null);

  // Add recipe form
  const [showRecipeForm, setShowRecipeForm] = useState(false);
  const [recipeTitle, setRecipeTitle] = useState('');
  const [recipeMode, setRecipeMode] = useState<ClaudeMode>('implement');
  const [recipeFlags, setRecipeFlags] = useState('--permission-mode plan');
  const [recipePrompt, setRecipePrompt] = useState('');

  const checkCliStatus = useCallback(async () => {
    setCheckingCli(true);
    try {
      const res = await fetch('/api/claude/status');
      if (res.ok) {
        const data = (await res.json()) as ClaudeCliStatus;
        setCliStatus(data);
      }
    } catch {
      setCliStatus({ available: false, version: null, workspaceDir: '', repos: [] });
    } finally {
      setCheckingCli(false);
    }
  }, []);

  useEffect(() => {
    void checkCliStatus();
  }, [checkCliStatus]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries]);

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
    if (permissionMode !== 'default') flags.push(`--permission-mode ${permissionMode}`);
    if (activeSessionId) {
      flags.push(`--resume ${activeSessionId}`);
    } else if (continueSession) {
      flags.push('--continue');
    }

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
    permissionMode,
    activeSessionId,
    continueSession,
    fullPrompt,
  ]);

  const contextRef = useMemo(() => {
    if (contextType === 'ticket' && activeTicket) return activeTicket.key;
    if (contextType === 'pr' && activePR) return `${activePR.repo} #${activePR.number}`;
    return c.freeSession;
  }, [contextType, activeTicket, activePR, c.freeSession]);

  const handleStopRun = useCallback(async () => {
    const runId = activeRunIdRef.current;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (runId) {
      activeRunIdRef.current = null;
      try {
        await fetch('/api/claude/stop', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'DevFlow',
          },
          body: JSON.stringify({ runId }),
        });
      } catch {
        // ignore
      }
    }
    setRunning(false);
  }, []);

  const handleRunInWeb = async () => {
    const promptToSend = fullPrompt.trim();
    if (!promptToSend || running) return;

    const userEntry: ClaudeConsoleEntry = {
      id: crypto.randomUUID(),
      role: 'user',
      text: promptToSend,
      contextRef,
      createdAt: new Date().toISOString(),
    };
    const assistantEntryId = crypto.randomUUID();
    const assistantEntry: ClaudeConsoleEntry = {
      id: assistantEntryId,
      role: 'assistant',
      text: '',
      tools: [],
      createdAt: new Date().toISOString(),
    };

    setEntries((prev) => [...prev, userEntry, assistantEntry]);
    setRunning(true);

    // Log session in local history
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

    // After first turn with context attached, clear textarea so follow-ups feel like a real chat/CLI
    if (entries.length > 0) {
      setInstructions('');
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/claude/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'DevFlow',
        },
        body: JSON.stringify({
          prompt: promptToSend,
          repo: selectedRepo,
          permissionMode,
          sessionId: activeSessionId || undefined,
          continueSession: !activeSessionId && continueSession,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        let errorMsg = `HTTP ${response.status}`;
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) errorMsg = errJson.error;
        } catch {
          // ignore
        }
        setEntries((prev) =>
          prev.map((e) =>
            e.id === assistantEntryId ? { ...e, role: 'error', text: errorMsg } : e
          )
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processEventBlock = (block: string) => {
        const lines = block.split('\n');
        let eventName = 'message';
        let dataLine = '';
        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLine += line.slice(5).trim();
          }
        }
        if (!dataLine) return;

        try {
          const payload = JSON.parse(dataLine) as Record<string, unknown>;
          if (eventName === 'meta' && typeof payload.runId === 'string') {
            activeRunIdRef.current = payload.runId;
          } else if (eventName === 'session' && typeof payload.sessionId === 'string') {
            setActiveSessionId(payload.sessionId);
          } else if (eventName === 'delta' && typeof payload.text === 'string') {
            const chunkText = payload.text;
            setEntries((prev) =>
              prev.map((e) =>
                e.id === assistantEntryId ? { ...e, text: e.text + chunkText } : e
              )
            );
          } else if (eventName === 'tool' && typeof payload.summary === 'string') {
            const toolLine = payload.summary;
            setEntries((prev) =>
              prev.map((e) =>
                e.id === assistantEntryId
                  ? { ...e, tools: [...(e.tools || []), toolLine] }
                  : e
              )
            );
          } else if (eventName === 'stderr' && typeof payload.text === 'string') {
            const stderrText = payload.text;
            setEntries((prev) =>
              prev.map((e) =>
                e.id === assistantEntryId
                  ? { ...e, stderr: (e.stderr || '') + stderrText }
                  : e
              )
            );
          } else if (eventName === 'result') {
            setEntries((prev) =>
              prev.map((e) =>
                e.id === assistantEntryId
                  ? {
                      ...e,
                      durationMs:
                        typeof payload.durationMs === 'number' ? payload.durationMs : null,
                      costUsd: typeof payload.costUsd === 'number' ? payload.costUsd : null,
                    }
                  : e
              )
            );
          } else if (eventName === 'error') {
            const message =
              typeof payload.message === 'string' ? payload.message : c.cliNotInstalledHint;
            setEntries((prev) =>
              prev.map((e) =>
                e.id === assistantEntryId ? { ...e, role: 'error', text: message } : e
              )
            );
          }
        } catch {
          // Ignore malformed SSE chunk
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() ?? '';
        for (const block of blocks) {
          if (block.trim()) processEventBlock(block);
        }
      }
      if (buffer.trim()) {
        processEventBlock(buffer);
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setEntries((prev) =>
          prev.map((e) =>
            e.id === assistantEntryId
              ? { ...e, text: e.text ? `${e.text}\n[${c.stoppedNotice}]` : `[${c.stoppedNotice}]` }
              : e
          )
        );
      } else {
        setEntries((prev) =>
          prev.map((e) =>
            e.id === assistantEntryId
              ? { ...e, role: 'error', text: c.cliNotInstalledHint }
              : e
          )
        );
      }
    } finally {
      activeRunIdRef.current = null;
      abortControllerRef.current = null;
      setRunning(false);
    }
  };

  const handleResetSession = () => {
    if (running) {
      void handleStopRun();
    }
    setActiveSessionId('');
    setEntries([]);
  };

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
    if (recipe.flags.includes('--permission-mode plan')) {
      setPermissionMode('plan');
    }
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleRunInWeb();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Embedded Interactive Claude Code CLI Web Console */}
      <div className="lg:col-span-8 space-y-6">
        <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
          {/* Console Header + Real CLI Status */}
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {c.consoleTitle}
                </h2>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  ·
                </span>
                {checkingCli ? (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {c.cliChecking}
                  </span>
                ) : cliStatus?.available ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {c.cliReady}
                    {cliStatus.version ? (
                      <span className="font-mono text-slate-500 dark:text-slate-400 font-normal">
                        ({cliStatus.version})
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {c.cliUnavailable}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{c.consoleDesc}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void checkCliStatus()}
                disabled={checkingCli}
                aria-label={c.cliRefreshAria}
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingCli ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={handleResetSession}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {c.newSessionBtn}
              </button>
            </div>
          </div>

          {/* Workspace Repo, Permissions & Jira/Bitbucket Context Bar */}
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {c.repoLabel}
                </label>
                <div className="relative">
                  <FolderGit2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={selectedRepo}
                    onChange={(e) => setSelectedRepo(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="">{c.workspaceRootOption}</option>
                    {(cliStatus?.repos || []).map((repo) => (
                      <option key={repo} value={repo}>
                        {repo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {c.permissionLabel}
                </label>
                <select
                  value={permissionMode}
                  onChange={(e) => setPermissionMode(e.target.value as ClaudePermissionMode)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="plan">{c.permPlan}</option>
                  <option value="default">{c.permDefault}</option>
                  <option value="acceptEdits">{c.permAcceptEdits}</option>
                </select>
              </div>

              <div className="sm:col-span-5">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {c.contextSourceLabel}
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={contextType}
                    onChange={(e) => setContextType(e.target.value as 'none' | 'ticket' | 'pr')}
                    className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="none">{c.contextNone}</option>
                    <option value="ticket">{c.contextTicket}</option>
                    <option value="pr">{c.contextPR}</option>
                  </select>

                  {contextType === 'ticket' && (
                    <select
                      value={selectedTicketId}
                      onChange={(e) => setSelectedTicketId(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="">{c.selectTicketPlaceholder}</option>
                      {tickets.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.key} — {item.title}
                        </option>
                      ))}
                    </select>
                  )}

                  {contextType === 'pr' && (
                    <select
                      value={selectedPrId}
                      onChange={(e) => setSelectedPrId(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="">{c.selectPRPlaceholder}</option>
                      {prs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.repo} #{p.number} — {p.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>

            {/* Session goal presets */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-md overflow-x-auto">
                {MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleModeChange(m)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      mode === m
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {t.claudeModes[m]}
                  </button>
                ))}
              </div>

              {activeSessionId && (
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                  {c.sessionActiveLabel}: {activeSessionId.slice(0, 12)}
                </span>
              )}
            </div>
          </div>

          {/* Embedded Live Terminal Viewport */}
          <div className="bg-slate-950 text-slate-100 font-mono text-xs min-h-[290px] max-h-[460px] overflow-y-auto p-5 space-y-4">
            {entries.length === 0 ? (
              cliStatus?.available ? (
                <div className="py-10 space-y-2 text-slate-400">
                  <p className="text-slate-200 font-medium">{c.emptyReadyTitle}</p>
                  <p className="leading-relaxed max-w-xl">{c.emptyReadyDesc}</p>
                  {cliStatus.workspaceDir && (
                    <p className="text-slate-500 pt-2">
                      cwd: {cliStatus.workspaceDir}
                      {selectedRepo ? `/${selectedRepo}` : ''}
                    </p>
                  )}
                </div>
              ) : (
                <div className="py-6 space-y-3 text-slate-300">
                  <p className="text-amber-300 font-medium">{c.emptyUnavailableTitle}</p>
                  <p className="text-slate-400 leading-relaxed max-w-xl">
                    {c.emptyUnavailableDesc}
                  </p>
                  <pre className="p-3.5 rounded bg-slate-900 border border-slate-800 text-slate-200 overflow-x-auto leading-relaxed">
{`npm install -g @anthropic-ai/claude-code
claude login
# Optionnel dans .env : CLAUDE_WORKSPACE_DIR=/chemin/vers/vos/repos
npm run dev`}
                  </pre>
                  <p className="text-slate-500">
                    {cliStatus?.workspaceDir ? `cwd: ${cliStatus.workspaceDir}` : ''}
                  </p>
                </div>
              )
            ) : (
              entries.map((entry) => (
                <div key={entry.id} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span
                      className={
                        entry.role === 'user'
                          ? 'text-blue-400 font-semibold'
                          : entry.role === 'error'
                          ? 'text-red-400 font-semibold'
                          : 'text-emerald-400 font-semibold'
                      }
                    >
                      {entry.role === 'user'
                        ? c.youLabel
                        : entry.role === 'error'
                        ? c.errorLabel
                        : c.claudeLabel}
                    </span>
                    {entry.contextRef && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400">{entry.contextRef}</span>
                      </>
                    )}
                    {typeof entry.durationMs === 'number' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {(entry.durationMs / 1000).toFixed(1)}s
                        </span>
                      </>
                    )}
                    {typeof entry.costUsd === 'number' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">${entry.costUsd.toFixed(4)}</span>
                      </>
                    )}
                  </div>

                  {entry.tools && entry.tools.length > 0 && (
                    <div className="space-y-1 pl-3 text-[11px] text-slate-400">
                      {entry.tools.map((tool, idx) => (
                        <div key={`${entry.id}-tool-${idx}`} className="truncate">
                          → {tool}
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    className={`whitespace-pre-wrap break-words leading-relaxed ${
                      entry.role === 'error'
                        ? 'text-red-300'
                        : entry.role === 'user'
                        ? 'text-slate-200'
                        : 'text-slate-100'
                    }`}
                  >
                    {entry.text ||
                      (running && entry.role === 'assistant' ? c.runningBtn : '')}
                  </div>

                  {entry.stderr && (
                    <div className="text-[11px] text-amber-300/90 whitespace-pre-wrap break-words pt-1">
                      {entry.stderr}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={transcriptEndRef} />
          </div>

          {/* Interactive Prompt Composer */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <textarea
              id="claude-instructions"
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={c.instructionsLabel}
              aria-label={c.instructionsLabel}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span>{c.shortcutHint}</span>
                <button
                  type="button"
                  onClick={() => setShowCliPreview((v) => !v)}
                  className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 font-medium whitespace-nowrap shrink-0"
                >
                  {showCliPreview ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      {c.hideCliPreview}
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      {c.showCliPreview}
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCommand}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedCmd ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      {c.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      {c.copyCommand}
                    </>
                  )}
                </button>

                {running ? (
                  <button
                    type="button"
                    onClick={() => void handleStopRun()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Square className="w-3.5 h-3.5" />
                    {c.stopBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleRunInWeb()}
                    disabled={!fullPrompt.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {c.runBtn}
                  </button>
                )}
              </div>
            </div>

            {showCliPreview && (
              <div className="pt-2 space-y-2.5 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex flex-wrap items-center gap-4">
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

                  <button
                    type="button"
                    onClick={handleCopyPromptOnly}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    {copiedPrompt ? c.promptCopied : c.copyPrompt}
                  </button>
                </div>

                <div className="rounded-md bg-slate-900 dark:bg-slate-950 border border-slate-800 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1.5">
                    <Terminal className="w-3.5 h-3.5" />
                    {c.terminalHeader} ({contextRef})
                  </div>
                  <pre className="text-xs font-mono text-slate-100 whitespace-pre-wrap break-all leading-relaxed max-h-40 overflow-y-auto">
                    {shellCommand}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Session Log */}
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

      {/* Right: Prompt Recipes */}
      <div className="lg:col-span-4">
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
