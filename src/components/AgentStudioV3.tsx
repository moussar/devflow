import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCode2,
  FileDiff,
  GitBranch,
  GitPullRequest,
  History,
  Layers,
  Play,
  Plus,
  RotateCcw,
  Server,
  Terminal,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import type {
  AgentProvider,
  AgentWorktreeSession,
  BitbucketPR,
  ClaudeLaunchTarget,
  ClaudeMode,
  ClaudePermissionMode,
  ClaudePromptRecipe,
  ClaudeSessionLog,
  JiraTicket,
  KnowledgeEntry,
  OpenPRDraft,
  WorkState,
} from '../types';
import { formatRelativeDate } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface AgentStudioV3Props {
  lang: Language;
  tickets: JiraTicket[];
  prs: BitbucketPR[];
  workState: WorkState;
  knowledge: KnowledgeEntry[];
  recipes: ClaudePromptRecipe[];
  sessions: ClaudeSessionLog[];
  worktreeSessions: AgentWorktreeSession[];
  activeMissionTicket: JiraTicket | null;
  onUpdateWorktreeSessions: (
    updater: (prev: AgentWorktreeSession[]) => AgentWorktreeSession[]
  ) => void;
  onLogSession: (entry: Omit<ClaudeSessionLog, 'id' | 'createdAt'>) => void;
  onDeleteSession: (id: string) => void;
  onOpenKnowledgeEntry: (entryId: string) => void;
  onOpenPRModal?: (draft?: OpenPRDraft) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  launchTarget: ClaudeLaunchTarget | null;
  onClearLaunchTarget: () => void;
  copySignal: number;
}

interface AgentDiffFile {
  id: string;
  library: string;
  path: string;
  additions: number;
  deletions: number;
  reverted: boolean;
  diffLines: string[];
}

const INITIAL_AGENT_DIFF_FILES: AgentDiffFile[] = [
  {
    id: 'diff-1',
    library: 'payments-api',
    path: 'libs/payments-api/src/webhooks/retryPolicy.ts',
    additions: 9,
    deletions: 3,
    reverted: false,
    diffLines: [
      '@@ -28,9 +28,15 @@ export function computeRetryDelayMs(attempt: number, rng = Math.random): number {',
      '   const base = Math.min(INITIAL_DELAY_MS * 2 ** attempt, MAX_BACKOFF_MS);',
      '-  const jitter = Math.floor(rng() * 1500);',
      '-  return base + jitter;',
      '+  const maxJitter = Math.max(0, MAX_BACKOFF_MS - base);',
      '+  const jitter = Math.floor(rng() * Math.min(1500, maxJitter));',
      '+  return Math.min(base + jitter, MAX_BACKOFF_MS);',
      ' }',
    ],
  },
  {
    id: 'diff-2',
    library: 'payments-api',
    path: 'libs/payments-api/src/webhooks/retryPolicy.spec.ts',
    additions: 16,
    deletions: 1,
    reverted: false,
    diffLines: [
      '@@ -41,4 +41,19 @@ describe("computeRetryDelayMs", () => {',
      '-  it("adds jitter to backoff", () => {',
      '+  it("clamps exponential backoff with jitter to MAX_BACKOFF_MS", () => {',
      '+    const delay = computeRetryDelayMs(8, () => 0.99);',
      '+    expect(delay).toBeLessThanOrEqual(30_000);',
      '+  });',
      '+',
      '+  it("stays deterministic when injected rng returns 0", () => {',
      '+    expect(computeRetryDelayMs(2, () => 0)).toBe(4_000);',
      '+  });',
    ],
  },
  {
    id: 'diff-3',
    library: 'checkout-ui',
    path: 'libs/checkout-ui/src/hooks/use3dsChallenge.ts',
    additions: 7,
    deletions: 2,
    reverted: false,
    diffLines: [
      '@@ -63,6 +63,11 @@ export function use3dsChallenge(paymentIntentId: string) {',
      '   useEffect(() => {',
      '+    const controller = new AbortController();',
      '     if (!paymentIntentId) return;',
      '-    void fetchChallenge(paymentIntentId).then(setChallenge);',
      '+    void fetchChallenge(paymentIntentId, { signal: controller.signal })',
      '+      .then(setChallenge)',
      '+      .catch((err) => { if (err.name !== "AbortError") setError(err); });',
      '+    return () => controller.abort();',
      '   }, [paymentIntentId]);',
    ],
  },
];

interface StudioTurn {
  id: string;
  role: 'user' | 'assistant';
  provider: AgentProvider;
  model: string;
  contextRef: string;
  tools?: string[];
  text: string;
  durationSec?: string;
}

const CLAUDE_MODELS = ['Claude Sonnet 4.6', 'Claude Opus 4.6', 'Claude Haiku 4.5'];
const OPENCODE_MODELS = [
  'GPT-5 Codex',
  'Claude Sonnet (OpenCode)',
  'Gemini 2.5 Pro',
  'Qwen3 Coder (Local)',
];

type StackPreset = 'plan' | 'implement' | 'fix_jest' | 'review_pr' | 'robohydra';

function escapeSingleQuotes(str: string): string {
  return `'${str.replace(/'/g, `'\\''`)}'`;
}

export function AgentStudioV3({
  lang,
  tickets,
  prs,
  workState,
  knowledge,
  recipes,
  sessions,
  worktreeSessions,
  activeMissionTicket,
  onUpdateWorktreeSessions,
  onLogSession,
  onDeleteSession,
  onOpenKnowledgeEntry,
  onOpenPRModal,
  onNotify,
  launchTarget,
  onClearLaunchTarget,
  copySignal,
}: AgentStudioV3Props) {
  const t = TRANSLATIONS[lang];
  const c = t.claude;
  const v3 = t.v3;

  const [studioTab, setStudioTab] = useState<'console' | 'changes'>('console');
  const [diffFiles, setDiffFiles] = useState<AgentDiffFile[]>(INITIAL_AGENT_DIFF_FILES);
  const [selectedDiffId, setSelectedDiffId] = useState<string>(INITIAL_AGENT_DIFF_FILES[0].id);

  const [activeWorktreeId, setActiveWorktreeId] = useState<string>(worktreeSessions[0]?.id || '');
  const [provider, setProvider] = useState<AgentProvider>(worktreeSessions[0]?.provider || 'claude');
  const [model, setModel] = useState<string>(worktreeSessions[0]?.model || CLAUDE_MODELS[0]);
  const [permissionMode, setPermissionMode] = useState<ClaudePermissionMode>('plan');
  const [preset, setPreset] = useState<StackPreset>('implement');

  // Context Pack state
  const [contextSource, setContextSource] = useState<'none' | 'ticket' | 'pr'>(
    activeMissionTicket ? 'ticket' : 'none'
  );
  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    activeMissionTicket?.id || tickets[0]?.id || ''
  );
  const [selectedPrId, setSelectedPrId] = useState<string>(prs[0]?.id || '');
  const [includeJira, setIncludeJira] = useState(true);
  const [includeNx, setIncludeNx] = useState(true);
  const [selectedNxLibs, setSelectedNxLibs] = useState<string[]>(
    (workState.affectedLibraries || []).slice(0, 2).map((l) => l.name)
  );
  const [includeRoboHydra, setIncludeRoboHydra] = useState(true);
  const [includeRules, setIncludeRules] = useState(true);
  const [attachedFailure, setAttachedFailure] = useState<{
    file: string;
    snippet: string;
  } | null>(null);

  const [instructions, setInstructions] = useState<string>(
    lang === 'fr'
      ? 'Analyse les librairies Nx affectées, respecte CLAUDE.md/AGENTS.md, implémente la modification avec des tests Jest déterministes et vérifie le scénario RoboHydra.'
      : 'Analyze the affected Nx libraries, follow CLAUDE.md/AGENTS.md, implement the change with deterministic Jest tests, and verify against the active RoboHydra scenario.'
  );
  const [showCliPreview, setShowCliPreview] = useState(true);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedSessionId, setCopiedSessionId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const [turns, setTurns] = useState<StudioTurn[]>([
    {
      id: 'seed-turn-1',
      role: 'assistant',
      provider: 'claude',
      model: 'Claude Sonnet 4.6',
      contextRef: 'ENG-241 · payments-api',
      tools: [
        'Read CLAUDE.md, AGENTS.md',
        'Inspect nx affected graph (payments-api, shared-utils)',
        'Read libs/payments-api/src/webhooks/retryPolicy.ts',
      ],
      text:
        lang === 'fr'
          ? 'Contexte chargé pour ENG-241 (feat/ENG-241-webhook-retry).\n\n1. Cause identifiée dans retryPolicy.ts : le jitter est ajouté après le plafonnement à 30000ms.\n2. Plan proposé : appliquer Math.min(delay + jitter, MAX_BACKOFF_MS) et vérifier le scénario RoboHydra 3ds_challenge.\n3. Prêt à éditer ou basculer la suite sur OpenCode.'
          : 'Loaded context for ENG-241 (feat/ENG-241-webhook-retry).\n\n1. Root cause in retryPolicy.ts: random jitter is applied after clamping to 30000ms.\n2. Proposed plan: apply Math.min(delay + jitter, MAX_BACKOFF_MS) and verify against RoboHydra 3ds_challenge.\n3. Ready to apply edits or hand off this exact Context Pack to OpenCode.',
      durationSec: '2.4s',
    },
  ]);

  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const lastCopySignalRef = useRef(copySignal);

  const pinnedRuleDocs = useMemo(
    () => knowledge.filter((k) => k.kind === 'agent_rules' && k.pinned),
    [knowledge]
  );

  const activeTicket = useMemo(
    () => tickets.find((item) => item.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  const activePR = useMemo(
    () => prs.find((p) => p.id === selectedPrId) || null,
    [prs, selectedPrId]
  );

  const roboHydra = workState.roboHydra;
  const affectedLibs = workState.affectedLibraries || [];

  // Handle cross-view launch targets (from Jira, Bitbucket, Jest failures, Coverage, RoboHydra)
  useEffect(() => {
    if (!launchTarget) return;
    const nextProvider = launchTarget.provider || provider;
    setProvider(nextProvider);
    setModel(nextProvider === 'claude' ? CLAUDE_MODELS[0] : OPENCODE_MODELS[0]);

    if (launchTarget.nxLibs && launchTarget.nxLibs.length > 0) {
      setSelectedNxLibs(launchTarget.nxLibs);
      setIncludeNx(true);
    }

    if (launchTarget.type === 'ticket' && launchTarget.ticket) {
      setContextSource('ticket');
      setSelectedTicketId(launchTarget.ticket.id);
      setIncludeJira(true);
      setAttachedFailure(null);
      setPreset(launchTarget.mode === 'tests' ? 'fix_jest' : 'implement');
      setInstructions(
        launchTarget.customPrompt ||
          (lang === 'fr'
            ? `Implémente ${launchTarget.ticket.key} (${launchTarget.ticket.title}) dans le respect des frontières Nx et écris les tests Jest associés.`
            : `Implement ${launchTarget.ticket.key} (${launchTarget.ticket.title}) respecting Nx module boundaries and add matching Jest unit tests.`)
      );
    } else if (launchTarget.type === 'pr' && launchTarget.pr) {
      setContextSource('pr');
      setSelectedPrId(launchTarget.pr.id);
      setIncludeJira(true);
      setAttachedFailure(null);
      setPreset('review_pr');
      setInstructions(
        launchTarget.customPrompt ||
          (lang === 'fr'
            ? `Revue de la PR #${launchTarget.pr.number} (${launchTarget.pr.repo}) : signale les bugs réels, hooks React fragiles, lacunes Jest et violations Nx.`
            : `Review PR #${launchTarget.pr.number} (${launchTarget.pr.repo}): report real bugs, React hooks issues, Jest coverage gaps, and Nx boundary violations.`)
      );
    } else if (launchTarget.type === 'jest_failure') {
      setPreset('fix_jest');
      setAttachedFailure({
        file: launchTarget.targetFile || 'retryPolicy.spec.ts',
        snippet: launchTarget.failureSnippet || '',
      });
      setInstructions(
        launchTarget.customPrompt ||
          (lang === 'fr'
            ? `Corrige le test Jest en échec dans ${launchTarget.targetFile || 'le fichier joint'} sans casser les autres specs Nx affectées.`
            : `Fix the failing Jest spec in ${launchTarget.targetFile || 'the attached file'} and keep all affected Nx specs green.`)
      );
    } else if (launchTarget.type === 'coverage') {
      setPreset('fix_jest');
      setAttachedFailure({
        file: launchTarget.targetFile || '',
        snippet:
          lang === 'fr'
            ? `Objectif : couvrir les branches manquantes de ${launchTarget.targetFile} avec Jest + React Testing Library.`
            : `Goal: cover uncovered branches in ${launchTarget.targetFile} using Jest + React Testing Library.`,
      });
      setInstructions(
        launchTarget.customPrompt ||
          (lang === 'fr'
            ? `Écris des tests Jest ciblés pour ${launchTarget.targetFile} (cas limites, erreurs API, accessibilité).`
            : `Write focused Jest unit tests for ${launchTarget.targetFile} covering edge cases, API errors, and accessibility.`)
      );
    } else if (launchTarget.type === 'robohydra') {
      setPreset('robohydra');
      setIncludeRoboHydra(true);
      setAttachedFailure(null);
      setStudioTab('console');
      setInstructions(
        launchTarget.customPrompt ||
          (lang === 'fr'
            ? `Génère ou mets à jour le plugin de mock RoboHydra pour le scénario "${launchTarget.roboHydraScenario || roboHydra?.scenario || '3ds_challenge'}" avec des réponses JSON réalistes et latence configurable.`
            : `Scaffold or update the RoboHydra mock plugin for the "${launchTarget.roboHydraScenario || roboHydra?.scenario || '3ds_challenge'}" scenario with realistic JSON payloads and configurable latency.`)
      );
    } else if (launchTarget.type === 'pr_comment' && launchTarget.pr) {
      setContextSource('pr');
      setSelectedPrId(launchTarget.pr.id);
      setIncludeJira(true);
      setPreset('implement');
      setStudioTab('console');
      setAttachedFailure({
        file: launchTarget.targetFile || launchTarget.pr.repo,
        snippet: launchTarget.failureSnippet || '',
      });
      setInstructions(
        launchTarget.customPrompt ||
          (lang === 'fr'
            ? `Traite ce retour de revue sur la PR #${launchTarget.pr.number} (${launchTarget.targetFile || launchTarget.pr.repo}), mets à jour les tests Jest si nécessaire et prépare une réponse courte pour le reviewer.`
            : `Address this reviewer comment on PR #${launchTarget.pr.number} (${launchTarget.targetFile || launchTarget.pr.repo}), update Jest tests if needed, and draft a concise reply for the reviewer.`)
      );
    } else if (launchTarget.type === 'git_conflict') {
      setPreset('implement');
      setStudioTab('console');
      setAttachedFailure({
        file: launchTarget.targetFile || workState.currentBranch,
        snippet: launchTarget.failureSnippet || '',
      });
      setInstructions(
        launchTarget.customPrompt ||
          (lang === 'fr'
            ? `Résous proprement les conflits Git dans ${launchTarget.targetFile || 'les fichiers en conflit'} tout en préservant les changements de la branche courante et de la release cible, puis vérifie nx affected -t test.`
            : `Cleanly resolve the Git merge conflicts in ${launchTarget.targetFile || 'the conflicted files'} preserving both current feature behavior and release updates, then verify nx affected -t test.`)
      );
    }

    onClearLaunchTarget();
  }, [launchTarget, onClearLaunchTarget, lang, provider, roboHydra?.scenario, workState.currentBranch]);

  const handleSwitchProvider = (next: AgentProvider) => {
    setProvider(next);
    setModel(next === 'claude' ? CLAUDE_MODELS[0] : OPENCODE_MODELS[0]);
  };

  const handleSelectWorktreeSession = (ws: AgentWorktreeSession) => {
    setActiveWorktreeId(ws.id);
    setProvider(ws.provider);
    setModel(ws.model);
    if (ws.nxScope.length > 0) {
      setSelectedNxLibs(ws.nxScope);
      setIncludeNx(true);
    }
    if (ws.ticketKey) {
      const foundTicket = tickets.find((tk) => tk.key === ws.ticketKey);
      if (foundTicket) {
        setContextSource('ticket');
        setSelectedTicketId(foundTicket.id);
      }
    } else if (ws.prNumber) {
      const foundPR = prs.find((p) => p.number === ws.prNumber);
      if (foundPR) {
        setContextSource('pr');
        setSelectedPrId(foundPR.id);
      }
    }
  };

  const handleCreateWorktreeSession = () => {
    const refTitle =
      contextSource === 'ticket' && activeTicket
        ? `${activeTicket.key} · ${activeTicket.title.slice(0, 32)}`
        : contextSource === 'pr' && activePR
        ? `PR #${activePR.number} · ${activePR.title.slice(0, 32)}`
        : `${provider === 'claude' ? 'Claude Code' : 'OpenCode'} · ${workState.currentBranch}`;
    const nextWs: AgentWorktreeSession = {
      id: `ws-${crypto.randomUUID().slice(0, 6)}`,
      provider,
      model,
      title: refTitle,
      ticketKey: contextSource === 'ticket' ? activeTicket?.key : undefined,
      prNumber: contextSource === 'pr' ? activePR?.number : undefined,
      branch:
        contextSource === 'ticket' && activeTicket
          ? activeTicket.branch
          : contextSource === 'pr' && activePR
          ? activePR.sourceBranch
          : workState.currentBranch,
      nxScope: selectedNxLibs.length > 0 ? selectedNxLibs : ['payments-api'],
      status: 'planning',
      updatedAt: new Date().toISOString(),
    };
    onUpdateWorktreeSessions((prev) => [nextWs, ...prev].slice(0, 6));
    setActiveWorktreeId(nextWs.id);
  };

  const handleApplyPreset = (nextPreset: StackPreset) => {
    setPreset(nextPreset);
    const presetPrompts: Record<StackPreset, string> =
      lang === 'fr'
        ? {
            plan: 'Propose un plan fichier par fichier respectant les frontières Nx et CLAUDE.md avant toute modification.',
            implement:
              'Implémente la fonctionnalité React/Nx avec typage strict, puis écris les tests Jest correspondants.',
            fix_jest:
              'Identifie la cause racine de l’échec Jest, applique le correctif minimal et vérifie nx affected -t test.',
            review_pr:
              'Analyse le diff Bitbucket et signale bugs, risques de race condition, hooks React fragiles et couverture Jest manquante.',
            robohydra:
              'Crée un head RoboHydra couvrant ce scénario HTTP (statuts, payload JSON, latence) pour tester le front React en local.',
          }
        : {
            plan: 'Propose a concise file-by-file plan respecting Nx boundaries and CLAUDE.md before editing code.',
            implement:
              'Implement the React/Nx feature with strict types and add matching deterministic Jest unit tests.',
            fix_jest:
              'Trace the failing Jest assertion, apply the minimal fix, and verify nx affected -t test passes.',
            review_pr:
              'Review the Bitbucket PR diff for real bugs, race conditions, React hooks pitfalls, and Jest coverage gaps.',
            robohydra:
              'Scaffold a RoboHydra mock head for this HTTP scenario (status codes, JSON payload, latency) for local React testing.',
          };
    setInstructions(presetPrompts[nextPreset]);
  };

  const toggleNxLib = (libName: string) => {
    setSelectedNxLibs((prev) =>
      prev.includes(libName) ? prev.filter((item) => item !== libName) : [...prev, libName]
    );
  };

  const contextRef = useMemo(() => {
    if (contextSource === 'ticket' && activeTicket) return activeTicket.key;
    if (contextSource === 'pr' && activePR) return `PR #${activePR.number}`;
    return workState.currentBranch;
  }, [contextSource, activeTicket, activePR, workState.currentBranch]);

  const assembledPrompt = useMemo(() => {
    const blocks: string[] = [];

    if (includeJira) {
      if (contextSource === 'ticket' && activeTicket) {
        blocks.push(
          `[Jira ${activeTicket.key}] ${activeTicket.title}\nBranch: ${activeTicket.branch}\nNotes/AC: ${activeTicket.notes || '—'}`
        );
      } else if (contextSource === 'pr' && activePR) {
        blocks.push(
          `[Bitbucket PR #${activePR.number}] ${activePR.repo}: ${activePR.title}\nDiff: origin/${activePR.targetBranch}...origin/${activePR.sourceBranch}`
        );
      }
    }

    if (includeNx && selectedNxLibs.length > 0) {
      blocks.push(`[Nx Scope] ${selectedNxLibs.join(', ')}`);
    }

    if (includeRoboHydra && roboHydra) {
      const enabledRoutes = roboHydra.routes
        .filter((r) => r.enabled)
        .map((r) => `${r.method} ${r.path} -> ${r.statusCode} (${r.delayMs}ms)`)
        .join('; ');
      blocks.push(`[RoboHydra:${roboHydra.scenario}] ${enabledRoutes}`);
    }

    if (includeRules && pinnedRuleDocs.length > 0) {
      blocks.push(`[Rules] Follow ${pinnedRuleDocs.map((d) => d.title.split('—')[0].trim()).join(', ')}`);
    }

    if (attachedFailure) {
      blocks.push(
        `[Target/Failure] ${attachedFailure.file}${attachedFailure.snippet ? `\n${attachedFailure.snippet}` : ''}`
      );
    }

    if (instructions.trim()) {
      blocks.push(instructions.trim());
    }

    return blocks.join('\n\n');
  }, [
    includeJira,
    contextSource,
    activeTicket,
    activePR,
    includeNx,
    selectedNxLibs,
    includeRoboHydra,
    roboHydra,
    includeRules,
    pinnedRuleDocs,
    attachedFailure,
    instructions,
  ]);

  const cliCommand = useMemo(() => {
    if (provider === 'claude') {
      const permFlag = permissionMode !== 'default' ? ` --permission-mode ${permissionMode}` : '';
      return `claude${permFlag} ${escapeSingleQuotes(assembledPrompt)}`;
    }
    const modelSlug = model.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return `opencode run --model ${modelSlug} ${escapeSingleQuotes(assembledPrompt)}`;
  }, [provider, permissionMode, model, assembledPrompt]);

  const mapPresetToMode = (p: StackPreset): ClaudeMode => {
    if (p === 'fix_jest') return 'tests';
    if (p === 'review_pr') return 'review';
    if (p === 'robohydra') return 'debug';
    return 'implement';
  };

  const handleRunSimulatedTurn = () => {
    if (!assembledPrompt.trim() || running) return;
    setRunning(true);

    const userTurn: StudioTurn = {
      id: `turn-u-${crypto.randomUUID().slice(0, 6)}`,
      role: 'user',
      provider,
      model,
      contextRef,
      text: instructions.trim() || assembledPrompt,
    };
    setTurns((prev) => [...prev, userTurn]);

    onLogSession({
      provider,
      contextRef,
      mode: mapPresetToMode(preset),
      summary: instructions.trim().slice(0, 74) || contextRef,
      command: cliCommand,
    });

    window.setTimeout(() => {
      const replyTools = [
        includeRules ? `Read ${pinnedRuleDocs.map((d) => d.space || d.title).join(', ')}` : '',
        includeNx && selectedNxLibs.length > 0 ? `nx affected --projects=${selectedNxLibs.join(',')}` : '',
        includeRoboHydra && roboHydra ? `Inspect RoboHydra scenario (${roboHydra.scenario})` : '',
        attachedFailure ? `Inspect ${attachedFailure.file}` : '',
      ].filter(Boolean);

      const agentLabel = provider === 'claude' ? 'Claude Code' : 'OpenCode';
      const replyText =
        lang === 'fr'
          ? `[${agentLabel} · ${model}] Pack de contexte analysé (${contextRef}).\n\n• Frontières Nx vérifiées sur : ${selectedNxLibs.join(', ') || 'workspace'}\n• ${
              preset === 'robohydra'
                ? 'Plugin RoboHydra généré dans mocks/robohydra/plugins/payments/index.js.'
                : preset === 'fix_jest'
                ? 'Correctif Jest préparé + assertion déterministe ajoutée. Prêt à relancer nx affected -t test.'
                : preset === 'review_pr'
                ? '2 points détectés (1 race condition sur hook React, 1 cas limite sans test Jest).'
                : 'Plan prêt et patch minimal préparé conformément à CLAUDE.md et AGENTS.md.'
            }`
          : `[${agentLabel} · ${model}] Analyzed Context Pack (${contextRef}).\n\n• Verified Nx boundaries for: ${selectedNxLibs.join(', ') || 'workspace'}\n• ${
              preset === 'robohydra'
                ? 'Scaffolded RoboHydra plugin head under mocks/robohydra/plugins/payments/index.js.'
                : preset === 'fix_jest'
                ? 'Prepared minimal Jest fix + deterministic assertion. Ready to re-run nx affected -t test.'
                : preset === 'review_pr'
                ? 'Found 2 actionable items (1 React hook race condition, 1 missing Jest edge-case test).'
                : 'Plan ready and minimal patch prepared following CLAUDE.md and AGENTS.md.'
            }`;

      const assistantTurn: StudioTurn = {
        id: `turn-a-${crypto.randomUUID().slice(0, 6)}`,
        role: 'assistant',
        provider,
        model,
        contextRef,
        tools: replyTools,
        text: replyText,
        durationSec: provider === 'claude' ? '2.1s' : '1.4s',
      };
      setTurns((prev) => [...prev, assistantTurn]);
      setRunning(false);
      transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 650);
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(cliCommand);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1600);
      onNotify('success', c.copied);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (copySignal > lastCopySignalRef.current) {
      lastCopySignalRef.current = copySignal;
      void handleCopyCommand();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [copySignal]);

  const handleCopyHistorical = async (item: ClaudeSessionLog) => {
    try {
      await navigator.clipboard.writeText(item.command);
      setCopiedSessionId(item.id);
      window.setTimeout(() => setCopiedSessionId(null), 1600);
    } catch {
      // ignore
    }
  };

  const modelChoices = provider === 'claude' ? CLAUDE_MODELS : OPENCODE_MODELS;

  return (
    <div className="space-y-6">
      {/* Parallel Agent Sessions / Worktree Strip */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-50">
              {v3.sessionsStripTitle}
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
              {worktreeSessions.length}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCreateWorktreeSession}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {v3.newWorktreeSessionBtn}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {worktreeSessions.slice(0, 3).map((ws) => {
            const isActive = ws.id === activeWorktreeId;
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => handleSelectWorktreeSession(ws)}
                className={`p-3.5 text-left transition-colors space-y-1.5 ${
                  isActive
                    ? 'bg-blue-50/50 dark:bg-blue-950/25'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`font-semibold ${
                      ws.provider === 'claude'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {ws.provider === 'claude' ? v3.claudeCodeName : v3.openCodeName}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {v3.sessionStatusLabels[ws.status]} · {formatRelativeDate(ws.updatedAt, lang)}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {ws.title}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                  {ws.branch} · {ws.nxScope.join(', ')}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 12-col split: Studio Left (8) + Context Pack & Recipes Right (4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
            {/* Dual Agent Header */}
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {v3.agentsTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {v3.agentsSubtitle}
                </p>
              </div>

              {/* Claude Code | OpenCode segmented switcher */}
              <div className="flex items-center gap-2 shrink-0">
                <div
                  role="group"
                  aria-label={v3.providerLabel}
                  className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-md"
                >
                  <button
                    type="button"
                    onClick={() => handleSwitchProvider('claude')}
                    aria-pressed={provider === 'claude'}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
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
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      provider === 'opencode'
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {v3.openCodeName}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setTurns([])}
                  aria-label={c.newSessionBtn}
                  className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Model + Permission + Stack Presets */}
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {v3.modelLabel}
                  </label>
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {modelChoices.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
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

                <div className="sm:col-span-3 flex flex-col justify-end">
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate pb-1.5">
                    {contextRef}
                  </p>
                </div>
              </div>

              {/* Stack Task Presets + Console / Review Changes Tab Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-md overflow-x-auto">
                  {(
                    [
                      ['plan', v3.presetPlan],
                      ['implement', v3.presetImplement],
                      ['fix_jest', v3.presetFixJest],
                      ['review_pr', v3.presetReviewPR],
                      ['robohydra', v3.presetRoboHydra],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        handleApplyPreset(key);
                        setStudioTab('console');
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        preset === key && studioTab === 'console'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-md shrink-0">
                  <button
                    type="button"
                    onClick={() => setStudioTab('console')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      studioTab === 'console'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Terminal className="w-3 h-3" />
                    {v3.tabConsole}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudioTab('changes')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      studioTab === 'changes'
                        ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <FileDiff className="w-3 h-3" />
                    {v3.tabReviewChanges}
                    <span className="font-mono text-[10px] tabular-nums opacity-80">
                      ({diffFiles.filter((f) => !f.reverted).length}/{diffFiles.length})
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {studioTab === 'changes' ? (
              (() => {
                const keptFiles = diffFiles.filter((f) => !f.reverted);
                const activeDiff =
                  diffFiles.find((f) => f.id === selectedDiffId) || diffFiles[0];

                const handleToggleRevert = (file: AgentDiffFile) => {
                  const nextReverted = !file.reverted;
                  setDiffFiles((prev) =>
                    prev.map((item) =>
                      item.id === file.id ? { ...item, reverted: nextReverted } : item
                    )
                  );
                  onNotify(
                    'success',
                    nextReverted
                      ? v3.changesRevertedToast(file.path.split('/').pop() || file.path)
                      : v3.changesKeptToast(file.path.split('/').pop() || file.path)
                  );
                };

                const handleCopyCommit = async () => {
                  const filesArg = keptFiles.map((f) => f.path).join(' ');
                  const key = activeTicket?.key || activePR?.ticketKey || 'ENG-241';
                  const title =
                    activeTicket?.title || activePR?.title || 'apply agent session updates';
                  const cmd = `git add ${filesArg || '.'} && git commit -m "feat(${key}): ${title}"`;
                  try {
                    await navigator.clipboard.writeText(cmd);
                    onNotify('success', v3.commitCopiedToast);
                  } catch {
                    // ignore
                  }
                };

                const handleOpenPRFromDiff = () => {
                  if (!onOpenPRModal) return;
                  const key = activeTicket?.key || activePR?.ticketKey || 'ENG-241';
                  const branch = activeTicket?.branch || workState.currentBranch;
                  const filesMd = keptFiles
                    .map((f) => `- \`${f.path}\` (+${f.additions} / -${f.deletions})`)
                    .join('\n');
                  onOpenPRModal({
                    sourceBranch: branch,
                    targetBranch: 'release/2.19',
                    title: activeTicket
                      ? `feat(${activeTicket.key}): ${activeTicket.title}`
                      : `feat(${key}): ${contextRef}`,
                    ticketKey: key,
                    repo: keptFiles[0]?.library || 'payments-api',
                    description: `## Summary\nReviewed and kept ${keptFiles.length} file(s) from ${
                      provider === 'claude' ? v3.claudeCodeName : v3.openCodeName
                    } session.\n\n## Modified files\n${filesMd || '- none'}`,
                  });
                };

                return (
                  <div className="p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {v3.changesSubtitle}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleCopyCommit()}
                          disabled={keptFiles.length === 0}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap disabled:opacity-40"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {v3.copyCommitBtn}
                        </button>
                        {onOpenPRModal && (
                          <button
                            type="button"
                            onClick={handleOpenPRFromDiff}
                            disabled={keptFiles.length === 0}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-40"
                          >
                            <GitPullRequest className="w-3.5 h-3.5" />
                            {v3.openPRWithChangesBtn}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Modified files list */}
                    <ul className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
                      {diffFiles.map((file) => {
                        const selected = activeDiff?.id === file.id;
                        return (
                          <li
                            key={file.id}
                            className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 transition-colors ${
                              selected
                                ? 'bg-blue-50/60 dark:bg-blue-950/30'
                                : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/30'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedDiffId(file.id)}
                              className="flex items-center gap-2 min-w-0 flex-1 text-left"
                            >
                              <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span
                                className={`font-mono text-xs truncate ${
                                  file.reverted
                                    ? 'line-through text-slate-400 dark:text-slate-500'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {file.path}
                              </span>
                            </button>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="font-mono text-[11px] tabular-nums">
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  +{file.additions}
                                </span>{' '}
                                <span className="text-red-600 dark:text-red-400">
                                  -{file.deletions}
                                </span>
                              </span>
                              <span
                                className={`text-[11px] font-medium ${
                                  file.reverted
                                    ? 'text-slate-400 dark:text-slate-500'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {file.reverted ? v3.revertedBadge : v3.keptBadge}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleRevert(file)}
                                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                                  file.reverted
                                    ? 'border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/40'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                <Undo2 className="w-3 h-3" />
                                {file.reverted ? v3.keepFileBtn : v3.revertFileBtn}
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Inline unified diff preview */}
                    {activeDiff && (
                      <div className="rounded-md bg-slate-950 border border-slate-800 overflow-hidden">
                        <div className="px-3.5 py-2 border-b border-slate-800 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                          <span className="truncate">{activeDiff.path}</span>
                          <span className="shrink-0">{activeDiff.library}</span>
                        </div>
                        <pre className="p-3.5 font-mono text-xs overflow-x-auto leading-relaxed space-y-0.5">
                          {activeDiff.diffLines.map((line, idx) => (
                            <div
                              key={idx}
                              className={
                                line.startsWith('+')
                                  ? 'text-emerald-400 bg-emerald-950/40 px-1.5 -mx-1.5 rounded-xs'
                                  : line.startsWith('-')
                                  ? 'text-red-400 bg-red-950/40 px-1.5 -mx-1.5 rounded-xs'
                                  : line.startsWith('@@')
                                  ? 'text-sky-400'
                                  : 'text-slate-300'
                              }
                            >
                              {line}
                            </div>
                          ))}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
            <>
            {/* Interactive Session Console */}
            <div className="bg-slate-950 text-slate-100 font-mono text-xs min-h-[260px] max-h-[380px] overflow-y-auto p-5 space-y-4">
              {turns.length === 0 ? (
                <div className="py-10 text-slate-400 space-y-1.5">
                  <p className="text-slate-200 font-medium">
                    {provider === 'claude' ? v3.claudeCodeName : v3.openCodeName} · {model}
                  </p>
                  <p>{v3.switchProviderHint}</p>
                </div>
              ) : (
                turns.map((turn) => (
                  <div key={turn.id} className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span
                        className={
                          turn.role === 'user'
                            ? 'text-blue-400 font-semibold'
                            : turn.provider === 'claude'
                            ? 'text-sky-400 font-semibold'
                            : 'text-emerald-400 font-semibold'
                        }
                      >
                        {turn.role === 'user'
                          ? c.youLabel
                          : turn.provider === 'claude'
                          ? v3.claudeCodeName
                          : v3.openCodeName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-400">{turn.contextRef}</span>
                      {turn.durationSec && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{turn.durationSec}</span>
                        </>
                      )}
                    </div>

                    {turn.tools && turn.tools.length > 0 && (
                      <div className="space-y-0.5 pl-3 text-[11px] text-slate-400">
                        {turn.tools.map((tool, i) => (
                          <div key={`${turn.id}-t-${i}`} className="truncate">
                            → {tool}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="whitespace-pre-wrap break-words leading-relaxed text-slate-100">
                      {turn.text}
                    </div>
                  </div>
                ))
              )}
              <div ref={transcriptEndRef} />
            </div>

            {/* Prompt Composer & CLI Preview */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <textarea
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleRunSimulatedTurn();
                  }
                }}
                aria-label={c.instructionsLabel}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => setShowCliPreview((v) => !v)}
                    className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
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
                  <span className="hidden sm:inline text-[11px]">{v3.simulatedReplyNotice}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyCommand()}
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

                  <button
                    type="button"
                    onClick={handleRunSimulatedTurn}
                    disabled={running || !assembledPrompt.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {provider === 'claude' ? v3.claudeCodeName : v3.openCodeName}
                  </button>
                </div>
              </div>

              {showCliPreview && (
                <div className="rounded-md bg-slate-900 dark:bg-slate-950 border border-slate-800 p-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400 mb-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5" />
                      {provider === 'claude' ? 'claude CLI' : 'opencode CLI'} ({contextRef})
                    </span>
                    <span>{model}</span>
                  </div>
                  <pre className="text-xs font-mono text-slate-100 whitespace-pre-wrap break-all leading-relaxed max-h-32 overflow-y-auto">
                    {cliCommand}
                  </pre>
                </div>
              )}
            </div>
            </>
            )}
          </section>

          {/* Session History */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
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
              <p className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400 text-center">
                {c.historyEmpty}
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {sessions.slice(0, 6).map((s) => (
                  <li
                    key={s.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {s.summary}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span
                          className={
                            s.provider === 'opencode'
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-blue-600 dark:text-blue-400 font-medium'
                          }
                        >
                          {s.provider === 'opencode' ? v3.openCodeName : v3.claudeCodeName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{s.contextRef}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeDate(s.createdAt, lang)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopyHistorical(s)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                      >
                        {copiedSessionId === s.id ? c.copied : c.recopy}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(s.id)}
                        aria-label={c.deleteHistoryAria}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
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

        {/* Right (4 cols): Visual Context Pack Builder + Recipes */}
        <div className="lg:col-span-4 space-y-6">
          <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {v3.contextPackTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {v3.contextPackDesc}
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {/* 1. Jira / PR Context */}
              <div className="p-4 space-y-2.5">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {v3.ctxJiraChip}
                  </span>
                  <input
                    type="checkbox"
                    checked={includeJira}
                    onChange={(e) => setIncludeJira(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600"
                  />
                </label>

                {includeJira && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded">
                      {(
                        [
                          ['ticket', c.contextTicket],
                          ['pr', c.contextPR],
                          ['none', c.contextNone],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setContextSource(val)}
                          className={`flex-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                            contextSource === val
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {contextSource === 'ticket' && (
                      <select
                        value={selectedTicketId}
                        onChange={(e) => setSelectedTicketId(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200"
                      >
                        {tickets.map((tk) => (
                          <option key={tk.id} value={tk.id}>
                            {tk.key} — {tk.title}
                          </option>
                        ))}
                      </select>
                    )}

                    {contextSource === 'pr' && (
                      <select
                        value={selectedPrId}
                        onChange={(e) => setSelectedPrId(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200"
                      >
                        {prs.map((p) => (
                          <option key={p.id} value={p.id}>
                            #{p.number} ({p.repo}) — {p.title}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>

              {/* 2. Nx Affected Libraries */}
              <div className="p-4 space-y-2.5">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                    <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    {v3.ctxNxChip}
                  </span>
                  <input
                    type="checkbox"
                    checked={includeNx}
                    onChange={(e) => setIncludeNx(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600"
                  />
                </label>

                {includeNx && (
                  <div className="flex flex-wrap gap-1.5">
                    {affectedLibs.map((lib) => {
                      const active = selectedNxLibs.includes(lib.name);
                      return (
                        <button
                          key={lib.name}
                          type="button"
                          onClick={() => toggleNxLib(lib.name)}
                          className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors whitespace-nowrap ${
                            active
                              ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {lib.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. RoboHydra Scenario */}
              <div className="p-4 space-y-1.5">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                    <Server className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    {v3.ctxRoboHydraChip}
                  </span>
                  <input
                    type="checkbox"
                    checked={includeRoboHydra}
                    onChange={(e) => setIncludeRoboHydra(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600"
                  />
                </label>
                {includeRoboHydra && roboHydra && (
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {v3.roboHydraScenarios[roboHydra.scenario]} ·{' '}
                    {roboHydra.routes.filter((r) => r.enabled).length} routes
                  </p>
                )}
              </div>

              {/* 4. CLAUDE.md / AGENTS.md Rules */}
              <div className="p-4 space-y-2">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                    <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                    {v3.ctxRulesChip}
                  </span>
                  <input
                    type="checkbox"
                    checked={includeRules}
                    onChange={(e) => setIncludeRules(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600"
                  />
                </label>
                {includeRules && pinnedRuleDocs.length > 0 && (
                  <ul className="space-y-1">
                    {pinnedRuleDocs.map((doc) => (
                      <li key={doc.id} className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
                          {doc.title.split('—')[0].trim()}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenKnowledgeEntry(doc.id)}
                          className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          {t.v2.drawerOpenDoc}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* 5. Attached Jest Failure / Target File (conditional) */}
              {attachedFailure && (
                <div className="p-4 space-y-1.5 bg-red-50/40 dark:bg-red-950/20">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-red-700 dark:text-red-300">
                      <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                      {v3.ctxFailureChip}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedFailure(null)}
                      aria-label={t.common.close}
                      className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">
                    {attachedFailure.file}
                  </p>
                </div>
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {v3.switchProviderHint}
              </p>
            </div>
          </section>

          {/* Reusable Recipes */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {c.recipesTitle}
              </h2>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {recipes.slice(0, 4).map((recipe) => (
                <div key={recipe.id} className="p-3.5 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {recipe.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                      {recipe.prompt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInstructions(recipe.prompt)}
                    className="px-2 py-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded whitespace-nowrap shrink-0"
                  >
                    {c.useRecipeBtn}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
