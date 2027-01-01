import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookmarkPlus,
  Check,
  Copy,
  GitPullRequest,
  Play,
  Terminal,
  X,
} from 'lucide-react';
import type {
  AgentProvider,
  ClaudeLaunchTarget,
  ClaudeSessionLog,
  CommandFamily,
  DevCommandItem,
  JiraTicket,
  KnowledgeEntry,
  OpenPRDraft,
  WorkState,
} from '../../types';
import { TRANSLATIONS, type Language } from '../../lib/i18n';

interface CompanionMessage {
  id: string;
  role: 'user' | 'assistant';
  provider: AgentProvider;
  model: string;
  text: string;
  command?: string;
  createdAt: string;
}

interface AgentCompanionDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  activeMissionTicket: JiraTicket | null;
  workState: WorkState;
  knowledge: KnowledgeEntry[];
  launchTarget: ClaudeLaunchTarget | null;
  onClearLaunchTarget: () => void;
  onLogSession: (entry: Omit<ClaudeSessionLog, 'id' | 'createdAt'>) => void;
  onExpandToStudio: (target?: ClaudeLaunchTarget) => void;
  onOpenPRModal: (draft?: OpenPRDraft) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  onAddCommand?: (data: Omit<DevCommandItem, 'id'>) => void;
}

const MODELS_BY_PROVIDER: Record<AgentProvider, string[]> = {
  claude: ['claude-sonnet-4-6', 'claude-opus-4-6'],
  opencode: ['opencode/claude-sonnet', 'opencode/gpt-4.1', 'opencode/deepseek-r1'],
};

function buildPromptFromTarget(
  target: ClaudeLaunchTarget,
  lang: Language,
  fallbackBranch: string
): string {
  if (target.customPrompt) return target.customPrompt;

  if (target.type === 'pr_comment' && target.pr) {
    return lang === 'fr'
      ? `Corrige ce commentaire de revue sur la PR #${target.pr.number} (${target.targetFile || target.pr.sourceBranch}) : "${target.failureSnippet || ''}". Garde le diff minimal et vérifie les tests Jest impactés.`
      : `Address this reviewer comment on PR #${target.pr.number} (${target.targetFile || target.pr.sourceBranch}): "${target.failureSnippet || ''}". Keep the diff minimal and verify affected Jest specs.`;
  }

  if (target.type === 'jest_failure') {
    return lang === 'fr'
      ? `Corrige le test Jest en échec dans ${target.targetFile || 'la lib affectée'} :\n${target.failureSnippet || ''}\nExplique la cause racine puis applique le correctif.`
      : `Fix the failing Jest spec in ${target.targetFile || 'affected library'}:\n${target.failureSnippet || ''}\nExplain root cause and apply a minimal fix.`;
  }

  if (target.type === 'git_conflict') {
    return lang === 'fr'
      ? `Résous les conflits de rebase sur ${fallbackBranch} (${target.targetFile || 'fichiers en conflit'}) en préservant nos changements métier et les tests Jest.`
      : `Resolve rebase merge conflicts on ${fallbackBranch} (${target.targetFile || 'conflicted files'}) preserving our business logic and Jest assertions.`;
  }

  if (target.type === 'pr' && target.pr) {
    return lang === 'fr'
      ? `Audite la PR #${target.pr.number} "${target.pr.title}" (${target.pr.sourceBranch} → ${target.pr.targetBranch}). Signale uniquement les bugs réels, cas limites et risques de régression.`
      : `Audit PR #${target.pr.number} "${target.pr.title}" (${target.pr.sourceBranch} → ${target.pr.targetBranch}). Flag only real bugs, edge cases, and regression risks.`;
  }

  if (target.type === 'ticket' && target.ticket) {
    return lang === 'fr'
      ? `Pour le ticket ${target.ticket.key} (${target.ticket.title}), propose un plan fichier par fichier dans le monorepo Nx puis implémente avec tests Jest et scénario RoboHydra.`
      : `For ticket ${target.ticket.key} (${target.ticket.title}), propose a file-by-file plan across the Nx monorepo, then implement with Jest coverage and RoboHydra mocks.`;
  }

  return lang === 'fr'
    ? `Analyse le contexte courant sur ${fallbackBranch} et propose la prochaine étape optimale.`
    : `Inspect the current context on ${fallbackBranch} and propose the cleanest next step.`;
}

function buildSimulatedReply(
  provider: AgentProvider,
  prompt: string,
  ticketKey: string | undefined,
  nxLibs: string[],
  scenario: string,
  lang: Language
): string {
  const agentName = provider === 'claude' ? 'Claude Code' : 'OpenCode';
  const scopeStr = nxLibs.length > 0 ? nxLibs.join(', ') : 'libs/payments-ui';
  const shortPrompt = prompt.length > 84 ? `${prompt.slice(0, 84)}…` : prompt;

  if (lang === 'fr') {
    return [
      `${agentName} — Analyse terminée (${ticketKey || 'branche courante'})`,
      `Demande : ${shortPrompt}`,
      ``,
      `Plan proposé :`,
      `1. Isoler le changement dans ${scopeStr} en respectant CLAUDE.md et AGENTS.md.`,
      `2. Vérifier le comportement avec le scénario RoboHydra "${scenario}".`,
      `3. Lancer nx affected -t typecheck,lint,test pour confirmer zéro régression.`,
      ``,
      `Astuce : ouvrez le Studio complet pour inspecter le diff ligne par ligne ou préparer la PR.`,
    ].join('\n');
  }

  return [
    `${agentName} — Analysis ready (${ticketKey || 'current branch'})`,
    `Request: ${shortPrompt}`,
    ``,
    `Proposed plan:`,
    `1. Scope the edit cleanly inside ${scopeStr} following CLAUDE.md and AGENTS.md.`,
    `2. Verify runtime behavior against RoboHydra scenario "${scenario}".`,
    `3. Run nx affected -t typecheck,lint,test to confirm zero regressions.`,
    ``,
    `Tip: expand to Full Studio to inspect file-by-file diffs or open a Bitbucket PR.`,
  ].join('\n');
}

export function AgentCompanionDrawer({
  open,
  onClose,
  lang,
  activeMissionTicket,
  workState,
  knowledge,
  launchTarget,
  onClearLaunchTarget,
  onLogSession,
  onExpandToStudio,
  onOpenPRModal,
  onNotify,
  onAddCommand,
}: AgentCompanionDrawerProps) {
  const t = TRANSLATIONS[lang];
  const pro = t.pro;
  const v3 = t.v3;
  const cmdT = t.commands;

  const [provider, setProvider] = useState<AgentProvider>('claude');
  const [model, setModel] = useState<string>(MODELS_BY_PROVIDER.claude[0]);
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<CompanionMessage[]>([]);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [savedCmdIds, setSavedCmdIds] = useState<Record<string, boolean>>({});

  const handleSaveMsgCommandToWiki = (msg: CompanionMessage) => {
    if (!msg.command || !onAddCommand) return;
    const raw = msg.command.trim();
    const lower = raw.toLowerCase();
    const family: CommandFamily =
      lower.includes('test') || lower.includes('jest') || lower.includes('e2e')
        ? 'test'
        : lower.includes('git ')
        ? 'git'
        : lower.includes('clean') || lower.includes('reset')
        ? 'clean'
        : lower.includes('release')
        ? 'release'
        : lower.includes('serve') || lower.includes('robohydra') || lower.includes('start')
        ? 'run'
        : 'build';
    const shortTitle =
      raw.length > 42 ? `${raw.slice(0, 39)}...` : raw;
    onAddCommand({
      name:
        msg.provider === 'claude'
          ? `Claude · ${shortTitle}`
          : `OpenCode · ${shortTitle}`,
      description: msg.text.split('\n')[0].slice(0, 140),
      family,
      commandTemplate: raw,
      fields: [],
      pinned: false,
      addedBy: msg.provider,
    });
    setSavedCmdIds((prev) => ({ ...prev, [msg.id]: true }));
  };

  const affectedLibs = useMemo(
    () => (workState.affectedLibraries || []).map((l) => l.name),
    [workState.affectedLibraries]
  );
  const scenarioId = workState.roboHydra?.scenario ?? 'happy_path';
  const scenarioLabel = v3.roboHydraScenarios[scenarioId];
  const rulesCount = useMemo(
    () => knowledge.filter((k) => k.kind === 'agent_rules').length,
    [knowledge]
  );

  useEffect(() => {
    if (!launchTarget) return;
    const nextProvider = launchTarget.provider || provider;
    setProvider(nextProvider);
    setModel(MODELS_BY_PROVIDER[nextProvider][0]);
    const builtPrompt = buildPromptFromTarget(launchTarget, lang, workState.currentBranch);
    setPrompt(builtPrompt);

    const now = new Date().toISOString();
    const replyText = buildSimulatedReply(
      nextProvider,
      builtPrompt,
      launchTarget.ticket?.key || activeMissionTicket?.key,
      launchTarget.nxLibs || affectedLibs,
      scenarioLabel,
      lang
    );
    const cliCommand =
      nextProvider === 'claude'
        ? `claude --model ${MODELS_BY_PROVIDER.claude[0]} --permission-mode plan "${builtPrompt.replace(/"/g, '\\"').slice(0, 110)}"`
        : `opencode run --model ${MODELS_BY_PROVIDER.opencode[0]} "${builtPrompt.replace(/"/g, '\\"').slice(0, 110)}"`;

    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: 'user',
        provider: nextProvider,
        model: MODELS_BY_PROVIDER[nextProvider][0],
        text: builtPrompt,
        createdAt: now,
      },
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        provider: nextProvider,
        model: MODELS_BY_PROVIDER[nextProvider][0],
        text: replyText,
        command: cliCommand,
        createdAt: now,
      },
    ]);

    onClearLaunchTarget();
  }, [
    launchTarget,
    lang,
    workState.currentBranch,
    activeMissionTicket?.key,
    affectedLibs,
    scenarioLabel,
    provider,
    onClearLaunchTarget,
  ]);

  const handleSwitchProvider = (next: AgentProvider) => {
    setProvider(next);
    setModel(MODELS_BY_PROVIDER[next][0]);
  };

  const buildCliCommand = (text: string) => {
    const clean = (text.trim() || pro.companionQuickPrompts.plan).replace(/"/g, '\\"');
    return provider === 'claude'
      ? `claude --model ${model} --permission-mode plan "${clean}"`
      : `opencode run --model ${model} "${clean}"`;
  };

  const handleRunPrompt = (customText?: string) => {
    const textToRun = (customText ?? prompt).trim();
    if (!textToRun) return;
    const now = new Date().toISOString();
    const cliCommand = buildCliCommand(textToRun);
    const replyText = buildSimulatedReply(
      provider,
      textToRun,
      activeMissionTicket?.key,
      affectedLibs,
      scenarioLabel,
      lang
    );

    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: 'user',
        provider,
        model,
        text: textToRun,
        createdAt: now,
      },
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        provider,
        model,
        text: replyText,
        command: cliCommand,
        createdAt: now,
      },
    ]);

    onLogSession({
      provider,
      contextRef: activeMissionTicket?.key || workState.currentBranch,
      mode: 'implement',
      summary: textToRun.slice(0, 72),
      command: cliCommand,
    });
    if (!customText) setPrompt('');
  };

  const handleCopyCli = () => {
    const cmd = buildCliCommand(prompt);
    void navigator.clipboard?.writeText(cmd);
    setCopiedCmd(true);
    onNotify('success', pro.companionCopiedToast);
    window.setTimeout(() => setCopiedCmd(false), 1800);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={pro.companionTitle}
        className="relative z-10 w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                {pro.companionTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {pro.companionSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onExpandToStudio();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
            >
              {pro.companionExpandBtn}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Provider & Model control bar */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div
            role="group"
            aria-label={v3.providerLabel}
            className="inline-flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-md"
          >
            <button
              type="button"
              onClick={() => handleSwitchProvider('claude')}
              aria-pressed={provider === 'claude'}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                provider === 'claude'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {v3.claudeCodeName}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchProvider('opencode')}
              aria-pressed={provider === 'opencode'}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                provider === 'opencode'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {v3.openCodeName}
            </button>
          </div>

          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            aria-label={v3.modelLabel}
            className="px-2.5 py-1 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {MODELS_BY_PROVIDER[provider].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Auto-injected context metadata (clean unboxed text) */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 shrink-0">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {pro.companionContextLabel}:
          </span>
          <span className="font-mono text-blue-700 dark:text-blue-400">
            {activeMissionTicket?.key || workState.currentBranch}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{affectedLibs.length} Nx libs</span>
          <span aria-hidden="true">·</span>
          <span>RoboHydra: {scenarioLabel}</span>
          {rulesCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono">CLAUDE.md / AGENTS.md</span>
            </>
          )}
        </div>

        {/* Conversation / Output stream */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.length === 0 ? (
            <div className="py-8 space-y-4">
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                {pro.companionEmptyHint}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  pro.companionQuickPrompts.plan,
                  pro.companionQuickPrompts.fixTests,
                  pro.companionQuickPrompts.reviewDiff,
                  pro.companionQuickPrompts.writePR,
                ].map((quickLabel) => (
                  <button
                    key={quickLabel}
                    type="button"
                    onClick={() => handleRunPrompt(quickLabel)}
                    className="text-left px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-md transition-colors"
                  >
                    {quickLabel}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`space-y-1.5 ${
                  msg.role === 'user' ? 'pl-8' : 'pr-4'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {msg.role === 'user'
                      ? t.bitbucket.me
                      : msg.provider === 'claude'
                      ? v3.claudeCodeName
                      : v3.openCodeName}
                  </span>
                  <span className="font-mono">{msg.model}</span>
                </div>
                <div
                  className={`p-3 rounded-lg text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.command && (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-900 dark:bg-slate-950 border border-slate-800 rounded text-[11px] font-mono text-slate-300">
                    <span className="truncate flex-1 min-w-0">$ {msg.command}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {onAddCommand && (
                        <button
                          type="button"
                          onClick={() => handleSaveMsgCommandToWiki(msg)}
                          disabled={Boolean(savedCmdIds[msg.id])}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-sans text-[10px] font-medium transition-colors whitespace-nowrap ${
                            savedCmdIds[msg.id]
                              ? 'text-emerald-400 bg-emerald-950/60'
                              : 'text-slate-300 hover:text-white hover:bg-slate-800'
                          }`}
                          title={cmdT.saveToWikiBtn}
                        >
                          {savedCmdIds[msg.id] ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>{cmdT.savedToWikiLabel}</span>
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="w-3 h-3" />
                              <span>{cmdT.saveToWikiBtn}</span>
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(msg.command || '');
                          onNotify('success', pro.companionCopiedToast);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
                        title={pro.companionCopyCmdBtn}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Composer footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5 shrink-0">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                handleRunPrompt();
              }
            }}
            rows={3}
            placeholder={pro.companionPromptPlaceholder}
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyCli}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
              >
                {copiedCmd ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {pro.companionCopyCmdBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPRModal({
                    sourceBranch: workState.currentBranch,
                    targetBranch: 'release/2.19',
                    title: activeMissionTicket
                      ? `feat(${activeMissionTicket.key}): ${activeMissionTicket.title}`
                      : `feat: ${workState.currentBranch}`,
                    description: `## Summary\n- Prepared with ${
                      provider === 'claude' ? v3.claudeCodeName : v3.openCodeName
                    }\n\n## Affected Nx Libraries\n${affectedLibs.map((l) => `- \`${l}\``).join('\n') || '- none'}`,
                    ticketKey: activeMissionTicket?.key,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
              >
                <GitPullRequest className="w-3.5 h-3.5" />
                {t.headerActions.openPR}
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleRunPrompt()}
              disabled={!prompt.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              {pro.companionRunBtn}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
