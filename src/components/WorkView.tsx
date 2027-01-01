import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  GitBranch,
  GitMerge,
  Layers,
  Play,
  RefreshCw,
  Server,
  Square,
  Terminal,
  Wrench,
} from 'lucide-react';
import type {
  ClaudeLaunchTarget,
  DesignVersion,
  FailingJestSpec,
  GitBranchState,
  JiraTicket,
  RoboHydraScenarioId,
  WorkJob,
  E2ETestSpec,
  WorkJobStatus,
  WorkState,
} from '../types';
import { formatRelativeDate } from '../lib/storage';
import { ROBOHYDRA_SCENARIO_ROUTES } from '../lib/seedData';
import { TRANSLATIONS, type Language } from '../lib/i18n';
import { E2EStudioView } from './v3pro/E2EStudioView';

interface WorkViewProps {
  lang: Language;
  designVersion: DesignVersion;
  showPreviewStates: boolean;
  workState: WorkState;
  tickets: JiraTicket[];
  onUpdateWorkState: (updater: (prev: WorkState) => WorkState) => void;
  onLaunchAgent?: (target: ClaudeLaunchTarget) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  initialTicket: JiraTicket | null;
  onClearInitialTicket: () => void;
  initialTab?: 'git' | 'checks' | 'run' | 'e2e' | null;
  onClearInitialTab?: () => void;
  fetchSignal: number;
  e2eSpecs?: E2ETestSpec[];
  onUpdateE2ESpecs?: (updater: (prev: E2ETestSpec[]) => E2ETestSpec[]) => void;
}

const BRANCH_STATE_PILL: Record<GitBranchState, string> = {
  not_pushed: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  to_push: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  pushed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  merged: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const JOB_STATUS_PILL: Record<WorkJobStatus, string> = {
  running: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  passed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  failed: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
  stopped: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const FILE_STATUS_STYLE: Record<string, string> = {
  M: 'text-amber-600 dark:text-amber-400',
  A: 'text-emerald-600 dark:text-emerald-400',
  D: 'text-red-600 dark:text-red-400',
  '??': 'text-slate-500 dark:text-slate-400',
};

const RELEASE_OPTIONS = ['release/2.19', 'release/2.18', 'develop', 'main'];
const LIBRARY_OPTIONS = [
  'payments-api',
  'checkout-ui',
  'auth-core',
  'billing-worker',
  'shared-utils',
];
const CHECK_COMMANDS = ['jest', 'local-test', 'typecheck', 'build', 'lint'] as const;

type CheckTool = (typeof CHECK_COMMANDS)[number];
type ListPreviewState = 'normal' | 'loading' | 'empty' | 'error';

function sanitizeShortName(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

export function WorkView({
  lang,
  designVersion,
  showPreviewStates,
  workState,
  tickets,
  onUpdateWorkState,
  onLaunchAgent,
  onNotify,
  initialTicket,
  onClearInitialTicket,
  initialTab,
  onClearInitialTab,
  fetchSignal,
  e2eSpecs,
  onUpdateE2ESpecs,
}: WorkViewProps) {
  const w = TRANSLATIONS[lang].work;
  const cm = TRANSLATIONS[lang].common;
  const v2 = TRANSLATIONS[lang].v2;
  const v3 = TRANSLATIONS[lang].v3;
  const pro = TRANSLATIONS[lang].pro;
  const branchStateLabels = TRANSLATIONS[lang].branchStates;
  const jobStatusLabels = TRANSLATIONS[lang].jobStatuses;
  const isV2OrV3 = designVersion !== 'v1';
  const isV3 = designVersion !== 'v1';

  const [rawListState, setListState] = useState<ListPreviewState>('normal');
  const [workTab, setWorkTab] = useState<'git' | 'checks' | 'run' | 'e2e'>(initialTab || 'git');
  const listState: ListPreviewState =
    isV2OrV3 && !showPreviewStates ? 'normal' : rawListState;

  // Start work on a ticket form
  const [selectedTicketKey, setSelectedTicketKey] = useState<string>(
    tickets.find((t) => t.status !== 'done')?.key || tickets[0]?.key || ''
  );
  const [shortName, setShortName] = useState('webhook-retry');
  const [fromRelease, setFromRelease] = useState(RELEASE_OPTIONS[0]);

  // Switch branch
  const [targetSwitchBranch, setTargetSwitchBranch] = useState<string>(
    workState.branches[0]?.name || workState.currentBranch
  );

  // V2/V3 Release Sync & Conflict Assist + Inline Git Diff
  const [rebaseTarget, setRebaseTarget] = useState<string>(RELEASE_OPTIONS[0]);
  const [cherryPickTarget, setCherryPickTarget] = useState<string>(RELEASE_OPTIONS[1]);
  const [simulatedConflicts, setSimulatedConflicts] = useState<string[]>([]);
  const [expandedDiffPath, setExpandedDiffPath] = useState<string | null>(
    workState.changedFiles[0]?.path || null
  );

  // Checks card
  const [library, setLibrary] = useState(LIBRARY_OPTIONS[0]);
  const [testFile, setTestFile] = useState('');

  // Coverage card
  const [coverageLibrary, setCoverageLibrary] = useState(LIBRARY_OPTIONS[0]);
  const [refreshingCoverage, setRefreshingCoverage] = useState(false);

  // Run app locally
  const [appVersion, setAppVersion] = useState(workState.localAppVersion || '2.19.0-local');

  // Jobs selection & timers
  const [selectedJobId, setSelectedJobId] = useState<string>(workState.jobs[0]?.id || '');
  const timersRef = useRef<Map<string, number>>(new Map());
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const lastFetchSignalRef = useRef(fetchSignal);

  useEffect(() => {
    if (!initialTicket) return;
    setSelectedTicketKey(initialTicket.key);
    const derived = sanitizeShortName(initialTicket.title.split(' ').slice(0, 3).join('-'));
    setShortName(derived || 'task');
    setWorkTab('git');
    onClearInitialTicket();
  }, [initialTicket, onClearInitialTicket]);

  useEffect(() => {
    if (!initialTab) return;
    setWorkTab(initialTab);
    onClearInitialTab?.();
  }, [initialTab, onClearInitialTab]);

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((timerId) => window.clearInterval(timerId));
      map.clear();
    };
  }, []);

  useEffect(() => {
    if (!selectedJobId && workState.jobs.length > 0) {
      setSelectedJobId(workState.jobs[0].id);
    }
  }, [selectedJobId, workState.jobs]);

  const selectedJob = useMemo(
    () => workState.jobs.find((j) => j.id === selectedJobId) || workState.jobs[0] || null,
    [workState.jobs, selectedJobId]
  );

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selectedJob?.output.length]);

  const clearJobTimer = (jobId: string) => {
    const existing = timersRef.current.get(jobId);
    if (existing !== undefined) {
      window.clearInterval(existing);
      timersRef.current.delete(jobId);
    }
  };

  const launchSimulatedJob = (
    title: string,
    command: string,
    steps: string[],
    stayRunning = false
  ): string => {
    const jobId = `job-${crypto.randomUUID()}`;
    const newJob: WorkJob = {
      id: jobId,
      title,
      command,
      status: 'running',
      startedAt: new Date().toISOString(),
      durationLabel: '0.1s',
      output: [`$ ${command}`],
    };

    onUpdateWorkState((prev) => ({
      ...prev,
      jobs: [newJob, ...prev.jobs].slice(0, 20),
    }));
    setSelectedJobId(jobId);

    let stepIdx = 0;
    const startMs = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = ((Date.now() - startMs) / 1000).toFixed(1) + 's';
      if (stepIdx < steps.length) {
        const line = steps[stepIdx];
        stepIdx += 1;
        onUpdateWorkState((prev) => ({
          ...prev,
          jobs: prev.jobs.map((j) =>
            j.id === jobId && j.status === 'running'
              ? { ...j, durationLabel: elapsed, output: [...j.output, line] }
              : j
          ),
        }));
      } else if (!stayRunning) {
        clearJobTimer(jobId);
        onUpdateWorkState((prev) => ({
          ...prev,
          jobs: prev.jobs.map((j) =>
            j.id === jobId && j.status === 'running'
              ? { ...j, status: 'passed', durationLabel: elapsed }
              : j
          ),
        }));
      } else {
        clearJobTimer(jobId);
      }
    }, 550);

    timersRef.current.set(jobId, timer);
    return jobId;
  };

  const handleFetch = () => {
    const nowIso = new Date().toISOString();
    onUpdateWorkState((prev) => ({
      ...prev,
      lastUpdatedAt: nowIso,
    }));
    launchSimulatedJob(
      'git fetch',
      'git fetch origin --prune',
      [
        'From bitbucket.org:devflow/monorepo',
        ' * [new tag]         v2.19.1-rc1 -> v2.19.1-rc1',
        '   84f19a2..c31de08  release/2.19 -> origin/release/2.19',
        'Fetch completed cleanly.',
      ],
      false
    );
    onNotify('success', w.fetchingToast);
  };

  useEffect(() => {
    if (fetchSignal > lastFetchSignalRef.current) {
      lastFetchSignalRef.current = fetchSignal;
      handleFetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchSignal]);

  const selectedTicket = tickets.find((t) => t.key === selectedTicketKey);
  const branchPrefix = selectedTicket?.type === 'bug' ? 'fix' : 'feat';
  const cleanShort = sanitizeShortName(shortName) || 'work';
  const computedBranchName = selectedTicketKey
    ? `${branchPrefix}/${selectedTicketKey}-${cleanShort}`
    : `${branchPrefix}/${cleanShort}`;
  const commandPreview = `git fetch origin && git checkout -b ${computedBranchName} origin/${fromRelease}`;

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().slice(0, 10);
    onUpdateWorkState((prev) => {
      const exists = prev.branches.some((b) => b.name === computedBranchName);
      const nextBranches = exists
        ? prev.branches
        : [
            {
              name: computedBranchName,
              state: 'not_pushed' as const,
              updatedAt: today,
              ticketKey: selectedTicketKey || undefined,
            },
            ...prev.branches,
          ];
      return {
        ...prev,
        currentBranch: computedBranchName,
        lastUpdatedAt: new Date().toISOString(),
        branches: nextBranches,
      };
    });
    setTargetSwitchBranch(computedBranchName);
    launchSimulatedJob(
      `checkout ${computedBranchName}`,
      commandPreview,
      [
        `Fetching origin/${fromRelease}...`,
        `Switched to a new branch '${computedBranchName}'`,
        `Branch '${computedBranchName}' set up to track 'origin/${fromRelease}'.`,
      ],
      false
    );
    onNotify('success', w.branchCreatedToast(computedBranchName));
  };

  const handleSwitchBranch = () => {
    if (!targetSwitchBranch) return;
    onUpdateWorkState((prev) => ({
      ...prev,
      currentBranch: targetSwitchBranch,
      lastUpdatedAt: new Date().toISOString(),
    }));
    launchSimulatedJob(
      `switch ${targetSwitchBranch}`,
      `git checkout ${targetSwitchBranch}`,
      [`Switched to branch '${targetSwitchBranch}'`],
      false
    );
    onNotify('success', w.switchedBranchToast(targetSwitchBranch));
  };

  const handleRunCheck = (tool: CheckTool) => {
    const cleanFile = testFile.trim();
    const fileSuffix = cleanFile ? ` ${cleanFile}` : '';
    const cmdMap: Record<CheckTool, string> = {
      jest: `pnpm --filter ${library} test${fileSuffix}`,
      'local-test': `pnpm --filter ${library} test:local${fileSuffix}`,
      typecheck: `pnpm --filter ${library} typecheck`,
      build: `pnpm --filter ${library} build`,
      lint: `pnpm --filter ${library} lint`,
    };
    const stepsMap: Record<CheckTool, string[]> = {
      jest: [
        `Running Jest in packages/${library}...`,
        cleanFile ? `PASS ${cleanFile} (0.84s)` : `PASS src/index.spec.ts (1.12s)`,
        'Test Suites: 3 passed, 3 total',
        'Tests:       19 passed, 19 total',
      ],
      'local-test': [
        `Bootstrapping local test fixtures for ${library}...`,
        'PASS integration/local-flow.spec.ts (1.94s)',
        'All local checks passed.',
      ],
      typecheck: [
        `tsc --noEmit -p packages/${library}/tsconfig.json`,
        'Checked 64 TypeScript files.',
        'Found 0 errors.',
      ],
      build: [
        `Building ${library} (ESM + d.ts)...`,
        `dist/index.js   42.8 kB`,
        `dist/index.d.ts  4.1 kB`,
        'Build succeeded in 1.7s.',
      ],
      lint: [
        `eslint packages/${library}/src --max-warnings=0`,
        '0 errors, 0 warnings.',
      ],
    };

    const title = `${tool} (${library})`;
    launchSimulatedJob(title, cmdMap[tool], stepsMap[tool], false);
    onNotify('success', w.jobStartedToast(title));
  };

  const handleStartLocalApp = () => {
    const version = appVersion.trim() || '2.19.0-local';
    onUpdateWorkState((prev) => ({
      ...prev,
      localAppVersion: version,
      localAppRunning: true,
    }));
    launchSimulatedJob(
      `local-app (${version})`,
      `pnpm dev:local --version=${version}`,
      [
        `Starting local app v${version}...`,
        'Loading local environment overrides (.env.local)',
        'API gateway listening on http://localhost:4100',
        'Web UI ready on http://localhost:4200 — watching for file changes...',
      ],
      true
    );
    onNotify('success', w.appStartedToast(version));
  };

  const handleStopLocalApp = () => {
    onUpdateWorkState((prev) => ({
      ...prev,
      localAppRunning: false,
      jobs: prev.jobs.map((j) => {
        if (j.title.startsWith('local-app') && j.status === 'running') {
          clearJobTimer(j.id);
          return {
            ...j,
            status: 'stopped',
            output: [...j.output, 'SIGINT received — local app stopped.'],
          };
        }
        return j;
      }),
    }));
    onNotify('success', w.appStoppedToast);
  };

  const handleStopJob = (job: WorkJob) => {
    clearJobTimer(job.id);
    onUpdateWorkState((prev) => ({
      ...prev,
      localAppRunning: job.title.startsWith('local-app') ? false : prev.localAppRunning,
      jobs: prev.jobs.map((j) =>
        j.id === job.id
          ? {
              ...j,
              status: 'stopped',
              output: [...j.output, '^C Process stopped by user.'],
            }
          : j
      ),
    }));
    onNotify('success', w.jobStoppedToast(job.title));
  };

  const affectedLibraries = workState.affectedLibraries || [];
  const visibleAffected = listState === 'empty' ? [] : affectedLibraries;
  const coverageMap = workState.coverageByLibrary || {};
  const activeCoverage = coverageMap[coverageLibrary];

  const handleRunAffectedAction = (libName: string, action: 'test' | 'typecheck' | 'build') => {
    const cmd = `pnpm --filter ${libName} ${action}`;
    const stepsMap: Record<'test' | 'typecheck' | 'build', string[]> = {
      test: [
        `Running affected tests for ${libName}...`,
        `PASS libs/${libName}/src/index.spec.ts`,
        'Tests: 14 passed, 14 total',
      ],
      typecheck: [`tsc --noEmit -p libs/${libName}/tsconfig.json`, 'Found 0 errors.'],
      build: [`Building ${libName}...`, `dist/index.js 38.4 kB`, 'Build succeeded.'],
    };
    const title = `${action} (${libName})`;
    launchSimulatedJob(title, cmd, stepsMap[action], false);
    onNotify('success', w.jobStartedToast(title));
  };

  const handleRunAllAffected = () => {
    if (affectedLibraries.length === 0) return;
    const names = affectedLibraries.map((a) => a.name).join(', ');
    launchSimulatedJob(
      `affected:all (${affectedLibraries.length} libs)`,
      `pnpm affected --base=${affectedLibraries[0].baseBranch} --targets=test,typecheck,build`,
      [
        `Detected ${affectedLibraries.length} affected libraries: ${names}`,
        ...affectedLibraries.map((a) => `✓ ${a.name}: test + typecheck + build passed`),
        'All affected checks succeeded.',
      ],
      false
    );
    onNotify('success', w.affectedAllStartedToast(affectedLibraries.length));
  };

  const handleRefreshCoverage = () => {
    setRefreshingCoverage(true);
    window.setTimeout(() => {
      onUpdateWorkState((prev) => {
        const currentMap = prev.coverageByLibrary || {};
        const entry = currentMap[coverageLibrary];
        if (!entry) return prev;
        const delta = Math.round((Math.random() * 1.4 - 0.4) * 10) / 10;
        const nextPct = Math.min(99.5, Math.max(45, Math.round((entry.coveragePct + delta) * 10) / 10));
        return {
          ...prev,
          coverageByLibrary: {
            ...currentMap,
            [coverageLibrary]: {
              ...entry,
              coveragePct: nextPct,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
      setRefreshingCoverage(false);
      onNotify('success', w.coverageRefreshedToast(coverageLibrary));
    }, 450);
  };

  const roboHydra = workState.roboHydra;
  const failingSpecs = workState.failingJestSpecs || [];

  const handleSelectRoboHydraScenario = (scenario: RoboHydraScenarioId) => {
    const nextRoutes = ROBOHYDRA_SCENARIO_ROUTES[scenario];
    onUpdateWorkState((prev) => ({
      ...prev,
      roboHydra: {
        running: prev.roboHydra?.running ?? true,
        port: prev.roboHydra?.port ?? 3001,
        scenario,
        routes: nextRoutes,
      },
    }));
    launchSimulatedJob(
      `robohydra:${scenario}`,
      `npx robohydra --scenario=${scenario} --port=${roboHydra?.port || 3001}`,
      [
        `Loaded RoboHydra scenario "${v3.roboHydraScenarios[scenario]}"`,
        ...nextRoutes
          .filter((r) => r.enabled)
          .slice(0, 3)
          .map((r) => `  ${r.method} ${r.path} -> HTTP ${r.statusCode} (${r.delayMs}ms)`),
        `RoboHydra mock proxy listening on http://localhost:${roboHydra?.port || 3001}`,
      ],
      false
    );
    onNotify('success', v3.roboHydraSwitchedToast(v3.roboHydraScenarios[scenario]));
  };

  const handleToggleRoboHydraServer = () => {
    if (!roboHydra) return;
    const nextRunning = !roboHydra.running;
    onUpdateWorkState((prev) => ({
      ...prev,
      roboHydra: prev.roboHydra ? { ...prev.roboHydra, running: nextRunning } : prev.roboHydra,
    }));
    launchSimulatedJob(
      nextRunning ? 'robohydra:start' : 'robohydra:stop',
      nextRunning
        ? `npx robohydra --scenario=${roboHydra.scenario} --port=${roboHydra.port}`
        : 'kill $(lsof -t -i:3001)',
      nextRunning
        ? [`RoboHydra started on http://localhost:${roboHydra.port} (${roboHydra.scenario})`]
        : ['RoboHydra mock server stopped cleanly.'],
      false
    );
  };

  const handleUpdateRoboHydraRoute = (
    routeId: string,
    patch: { statusCode?: number; delayMs?: number; enabled?: boolean }
  ) => {
    onUpdateWorkState((prev) => {
      if (!prev.roboHydra) return prev;
      return {
        ...prev,
        roboHydra: {
          ...prev.roboHydra,
          routes: prev.roboHydra.routes.map((r) => (r.id === routeId ? { ...r, ...patch } : r)),
        },
      };
    });
  };

  const handleRerunFailingSpec = (spec: FailingJestSpec) => {
    launchSimulatedJob(
      `jest · ${spec.library}`,
      `npx nx test ${spec.library} --testFile=${spec.filePath}`,
      [
        `> nx run ${spec.library}:test --testFile=${spec.filePath}`,
        `FAIL ${spec.filePath}`,
        `  ✕ ${spec.testName} (line ${spec.line})`,
        ...spec.errorSnippet.split('\n'),
      ],
      false
    );
    onNotify('success', v3.specRerunToast(spec.filePath.split('/').pop() || spec.filePath));
  };

  const renderStatePreviewBar = () => (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 flex-wrap">
        <button
          type="button"
          onClick={handleFetch}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {w.fetchBtn}
        </button>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {w.lastUpdateLabel}:{' '}
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {formatRelativeDate(workState.lastUpdatedAt, lang)}
          </span>
        </span>
      </div>

      {(!isV2OrV3 || showPreviewStates) && (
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
  );

  const visibleFiles = listState === 'empty' ? [] : workState.changedFiles;
  const visibleBranches = listState === 'empty' ? [] : workState.branches;
  const visibleJobs = listState === 'empty' ? [] : workState.jobs;

  const renderGitCard = () => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <GitBranch className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {w.gitCardTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {w.currentBranchLabel}:{' '}
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                    {workState.currentBranch}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFetch}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {w.fetchBtn}
            </button>
          </div>

          {listState === 'error' ? (
            <div className="p-6 flex items-center justify-between gap-4 bg-red-50/70 dark:bg-red-950/30">
              <div className="flex items-center gap-2.5 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{w.errorLoadMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setListState('normal')}
                className="px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800 rounded-md hover:bg-red-100 dark:hover:bg-red-900/40 whitespace-nowrap shrink-0"
              >
                {cm.retry}
              </button>
            </div>
          ) : listState === 'loading' ? (
            <div className="p-5 space-y-3" aria-busy="true">
              <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="h-9 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-9 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-9 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {/* Changed files */}
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {w.changedFilesTitle}
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {visibleFiles.length}
                  </span>
                </div>

                {visibleFiles.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                    {w.noChangedFiles}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
                    {visibleFiles.map((file) => {
                      const isExpanded = expandedDiffPath === file.path;
                      const diffText =
                        file.diffHunk ||
                        `@@ -1,3 +1,5 @@\n // ${file.path}\n+ // Updated on ${workState.currentBranch}`;
                      const diffLines = diffText.split('\n');

                      return (
                        <li
                          key={file.path}
                          className={`${
                            file.localKeepOut
                              ? 'bg-slate-50/80 dark:bg-slate-950/60 text-slate-400 dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedDiffPath((cur) =>
                                  cur === file.path ? null : file.path
                                )
                              }
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-left hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                            >
                              <span
                                className={`font-mono font-semibold w-5 shrink-0 ${
                                  file.localKeepOut
                                    ? 'text-slate-400 dark:text-slate-600'
                                    : FILE_STATUS_STYLE[file.status] || 'text-slate-500'
                                }`}
                              >
                                {file.status}
                              </span>
                              <span
                                className={`font-mono truncate ${
                                  file.localKeepOut
                                    ? 'line-through decoration-slate-300 dark:decoration-slate-700'
                                    : ''
                                }`}
                              >
                                {file.path}
                              </span>
                            </button>

                            <div className="flex items-center gap-2 shrink-0">
                              {(typeof file.additions === 'number' ||
                                typeof file.deletions === 'number') && (
                                <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
                                  <span className="text-emerald-600 dark:text-emerald-400">
                                    +{file.additions ?? 0}
                                  </span>
                                  <span className="text-red-600 dark:text-red-400">
                                    -{file.deletions ?? 0}
                                  </span>
                                </span>
                              )}
                              {file.localKeepOut && (
                                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                  {w.localKeepOut}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedDiffPath((cur) =>
                                    cur === file.path ? null : file.path
                                  )
                                }
                                className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                                  isExpanded
                                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                {isExpanded ? pro.hideDiffBtn : pro.viewDiffBtn}
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-200">
                              <div className="px-3.5 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <span className="font-mono text-slate-400 truncate">
                                  {file.path}
                                </span>
                                {onLaunchAgent && !file.localKeepOut && (
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onLaunchAgent({
                                          type: 'ticket',
                                          provider: 'claude',
                                          targetFile: file.path,
                                          mode: 'review',
                                          customPrompt: `Review this git diff in ${file.path} for bugs, edge cases, and missing Jest tests:\n\n${diffText}`,
                                        })
                                      }
                                      className="px-2 py-0.5 rounded bg-blue-600/20 text-blue-300 hover:bg-blue-600/35 transition-colors whitespace-nowrap"
                                    >
                                      {pro.auditDiffClaudeBtn}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onLaunchAgent({
                                          type: 'ticket',
                                          provider: 'opencode',
                                          targetFile: file.path,
                                          mode: 'review',
                                          customPrompt: `Review this git diff in ${file.path} for bugs, edge cases, and missing Jest tests:\n\n${diffText}`,
                                        })
                                      }
                                      className="px-2 py-0.5 rounded border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap"
                                    >
                                      {pro.auditDiffOpenCodeBtn}
                                    </button>
                                  </div>
                                )}
                              </div>
                              <pre className="p-3 overflow-x-auto text-[11px] font-mono leading-relaxed max-h-64 overflow-y-auto">
                                {diffLines.map((line, idx) => {
                                  const lineClass = line.startsWith('@@')
                                    ? 'text-blue-400 bg-blue-950/30'
                                    : line.startsWith('+')
                                    ? 'text-emerald-300 bg-emerald-950/40'
                                    : line.startsWith('-')
                                    ? 'text-red-300 bg-red-950/40'
                                    : 'text-slate-300';
                                  return (
                                    <div key={idx} className={`px-2 -mx-2 ${lineClass}`}>
                                      {line || ' '}
                                    </div>
                                  );
                                })}
                              </pre>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* My branches */}
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {w.myBranchesTitle}
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {visibleBranches.length}
                  </span>
                </div>

                {visibleBranches.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-3">{w.noBranches}</p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 border border-slate-200 dark:border-slate-800 rounded-md">
                    {visibleBranches.map((branch) => {
                      const isCurrent = branch.name === workState.currentBranch;
                      return (
                        <li
                          key={branch.name}
                          className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isCurrent
                                  ? 'bg-blue-600 dark:bg-blue-400'
                                  : 'bg-slate-300 dark:bg-slate-700'
                              }`}
                            />
                            <span
                              className={`font-mono truncate ${
                                isCurrent
                                  ? 'font-semibold text-slate-900 dark:text-slate-50'
                                  : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {branch.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${BRANCH_STATE_PILL[branch.state]}`}
                            >
                              {branchStateLabels[branch.state]}
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                              {branch.updatedAt}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
  );

  const renderStartWorkCard = () => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {w.startWorkTitle}
            </h2>

            <form onSubmit={handleCreateBranch} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {w.ticketField}
                </label>
                <select
                  value={selectedTicketKey}
                  onChange={(e) => {
                    const key = e.target.value;
                    setSelectedTicketKey(key);
                    const found = tickets.find((t) => t.key === key);
                    if (found) {
                      setShortName(
                        sanitizeShortName(found.title.split(' ').slice(0, 3).join('-')) || 'work'
                      );
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">{w.selectTicketPlaceholder}</option>
                  {tickets.map((t) => (
                    <option key={t.id} value={t.key}>
                      {t.key} — {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {w.shortNameField}
                  </label>
                  <input
                    type="text"
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    placeholder={w.shortNamePlaceholder}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {w.fromReleaseField}
                  </label>
                  <select
                    value={fromRelease}
                    onChange={(e) => setFromRelease(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {RELEASE_OPTIONS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {w.commandPreviewLabel}
                </p>
                <div className="px-3 py-2 rounded-md bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto whitespace-nowrap">
                  $ {commandPreview}
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
              >
                <GitBranch className="w-3.5 h-3.5" />
                {w.createBranchBtn}
              </button>
            </form>
          </section>
  );

  const renderSwitchBranchCard = () => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {w.switchBranchTitle}
            </h2>
            <div className="flex items-center gap-2.5">
              <select
                value={targetSwitchBranch}
                onChange={(e) => setTargetSwitchBranch(e.target.value)}
                aria-label={w.switchBranchTitle}
                className="flex-1 min-w-0 px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {workState.branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleSwitchBranch}
                disabled={!targetSwitchBranch}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                {w.switchBranchBtn}
              </button>
            </div>
          </section>
  );

  const handleRebaseOnRelease = () => {
    launchSimulatedJob(
      `git rebase origin/${rebaseTarget}`,
      `git fetch origin ${rebaseTarget} && git rebase origin/${rebaseTarget}`,
      [
        `Fetching origin/${rebaseTarget}...`,
        `Rewinding ${workState.currentBranch} on top of origin/${rebaseTarget}...`,
        `Successfully rebased and updated refs/heads/${workState.currentBranch}.`,
      ],
      false
    );
    onNotify('success', v3.rebaseStartedToast(rebaseTarget));
  };

  const handleCherryPickToRelease = () => {
    launchSimulatedJob(
      `git cherry-pick → ${cherryPickTarget}`,
      `git checkout ${cherryPickTarget} && git cherry-pick -x HEAD`,
      [
        `Switched to branch '${cherryPickTarget}'`,
        `Applying latest commit from ${workState.currentBranch}...`,
        `Cherry-pick succeeded cleanly on ${cherryPickTarget}.`,
      ],
      false
    );
    onNotify('success', v3.cherryPickStartedToast(cherryPickTarget));
  };

  const renderReleaseSyncCard = () => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <GitMerge className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {v3.releaseSyncTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {v3.releaseSyncDesc}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            setSimulatedConflicts((prev) =>
              prev.length > 0
                ? []
                : [
                    'libs/payments-api/src/webhooks/retryPolicy.ts',
                    'libs/checkout-ui/src/config/endpoints.ts',
                  ]
            )
          }
          className="px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          {v3.simulateConflictBtn}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            {v3.targetReleaseLabel}
          </label>
          <div className="flex items-center gap-2">
            <select
              value={rebaseTarget}
              onChange={(e) => setRebaseTarget(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {RELEASE_OPTIONS.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleRebaseOnRelease}
              className="px-3 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {v3.rebaseBtn(rebaseTarget)}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            {v3.cherryPickTargetLabel}
          </label>
          <div className="flex items-center gap-2">
            <select
              value={cherryPickTarget}
              onChange={(e) => setCherryPickTarget(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {RELEASE_OPTIONS.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleCherryPickToRelease}
              className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {v3.cherryPickBtn(cherryPickTarget)}
            </button>
          </div>
        </div>
      </div>

      {simulatedConflicts.length > 0 && (
        <div className="p-3.5 rounded-md border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/25 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-300">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {v3.conflictsDetectedTitle} ({simulatedConflicts.length})
            </span>
            <button
              type="button"
              onClick={() => setSimulatedConflicts([])}
              className="text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:underline"
            >
              {v3.markConflictsResolvedBtn}
            </button>
          </div>

          <ul className="space-y-1 font-mono text-[11px] text-red-800 dark:text-red-200">
            {simulatedConflicts.map((file) => (
              <li key={file} className="truncate">
                UU {file}
              </li>
            ))}
          </ul>

          {onLaunchAgent && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  onLaunchAgent({
                    type: 'git_conflict',
                    provider: 'claude',
                    mode: 'implement',
                    nxLibs: ['payments-api', 'checkout-ui'],
                    targetFile: simulatedConflicts.join(', '),
                    failureSnippet: `Rebase conflict on origin/${rebaseTarget}:\n${simulatedConflicts
                      .map((f) => `CONFLICT (content): Merge conflict in ${f}`)
                      .join('\n')}`,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
              >
                <Terminal className="w-3.5 h-3.5" />
                {v3.resolveWithClaudeBtn}
              </button>
              <button
                type="button"
                onClick={() =>
                  onLaunchAgent({
                    type: 'git_conflict',
                    provider: 'opencode',
                    mode: 'implement',
                    nxLibs: ['payments-api', 'checkout-ui'],
                    targetFile: simulatedConflicts.join(', '),
                    failureSnippet: `Rebase conflict on origin/${rebaseTarget}:\n${simulatedConflicts
                      .map((f) => `CONFLICT (content): Merge conflict in ${f}`)
                      .join('\n')}`,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950 rounded-md transition-colors whitespace-nowrap"
              >
                <Terminal className="w-3.5 h-3.5" />
                {v3.resolveWithOpenCodeBtn}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );

  const renderChecksCard = () => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {w.checksTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {w.libraryField}
              </label>
              <select
                value={library}
                onChange={(e) => setLibrary(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {LIBRARY_OPTIONS.map((lib) => (
                  <option key={lib} value={lib}>
                    {lib}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {w.optionalTestFileField}
              </label>
              <input
                type="text"
                value={testFile}
                onChange={(e) => setTestFile(e.target.value)}
                placeholder={w.optionalTestFilePlaceholder}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {CHECK_COMMANDS.map((tool) => (
              <button
                key={tool}
                type="button"
                onClick={() => handleRunCheck(tool)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-medium text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 dark:hover:bg-blue-950/50 dark:hover:border-blue-800 dark:hover:text-blue-300 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3 h-3" />
                {tool}
              </button>
            ))}
          </div>
        </section>
  );

  const renderRunLocalCard = () => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {w.runLocalTitle}
          </h2>

          <div className="flex flex-wrap items-end gap-2.5">
            <div className="flex-1 min-w-[140px]">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {w.versionField}
              </label>
              <input
                type="text"
                value={appVersion}
                onChange={(e) => setAppVersion(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="button"
              onClick={handleStartLocalApp}
              disabled={workState.localAppRunning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              {w.startAppBtn}
            </button>

            <button
              type="button"
              onClick={handleStopLocalApp}
              disabled={!workState.localAppRunning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/70 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
            >
              <Square className="w-3.5 h-3.5" />
              {w.stopAppBtn}
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {w.runLocalHelp}
          </p>
        </section>
  );

  const renderAffectedCard = () => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {isV3 ? v3.nxMatrixTitle : w.affectedTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {isV3
                    ? v3.nxMatrixSubtitle(affectedLibraries[0]?.baseBranch || 'release/2.19')
                    : w.affectedSubtitle(affectedLibraries[0]?.baseBranch || 'release/2.19')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRunAllAffected}
              disabled={visibleAffected.length === 0 || listState === 'loading' || listState === 'error'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Play className="w-3 h-3" />
              {isV3 ? v3.nxRunAffectedBtn : w.runAllAffectedBtn}
            </button>
          </div>

          {listState === 'error' ? (
            <div className="p-5 flex items-center justify-between gap-3 bg-red-50/70 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {w.errorLoadMsg}
              </span>
              <button
                type="button"
                onClick={() => setListState('normal')}
                className="px-2.5 py-1 border border-red-200 dark:border-red-800 rounded text-xs font-medium whitespace-nowrap"
              >
                {cm.retry}
              </button>
            </div>
          ) : listState === 'loading' ? (
            <div className="p-5 space-y-2.5" aria-busy="true">
              <div className="h-10 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-10 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-10 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
            </div>
          ) : visibleAffected.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 dark:text-slate-400 text-center">
              {w.affectedEmpty}
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {visibleAffected.map((lib) => (
                <li
                  key={lib.name}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {lib.name}
                      </p>
                      {isV3 && (
                        <span
                          className={`text-[11px] font-mono ${
                            lib.nxCacheHit
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          · {lib.nxCacheHit ? v3.nxCacheHit : v3.nxFreshRun}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {w.affectedFilesLabel(lib.filesChanged)} · vs{' '}
                      <span className="font-mono">{lib.baseBranch}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isV3 && lib.targets ? (
                      (['typecheck', 'lint', 'jest', 'build'] as const).map((target) => {
                        const st = lib.targets![target];
                        const mappedAction = target === 'jest' ? 'test' : target === 'lint' ? 'typecheck' : target;
                        return (
                          <button
                            key={target}
                            type="button"
                            onClick={() => handleRunAffectedAction(lib.name, mappedAction)}
                            className={`px-2 py-1 text-[11px] font-mono font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                              st === 'failed'
                                ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-emerald-700 dark:text-emerald-400 hover:border-blue-300 dark:hover:border-blue-700'
                            }`}
                          >
                            {st === 'failed' ? '✕ ' : '✓ '}
                            {target}
                          </button>
                        );
                      })
                    ) : (
                      (['test', 'typecheck', 'build'] as const).map((action) => (
                        <button
                          key={action}
                          type="button"
                          onClick={() => handleRunAffectedAction(lib.name, action)}
                          className="px-2.5 py-1 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 dark:hover:bg-blue-950/50 dark:hover:border-blue-800 dark:hover:text-blue-300 rounded transition-colors whitespace-nowrap shrink-0"
                        >
                          {action}
                        </button>
                      ))
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
  );

  const renderFailingJestCard = () => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Wrench className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
            {v3.failingJestTitle}
          </h2>
        </div>
        <span className="font-mono text-xs tabular-nums text-red-600 dark:text-red-400 font-semibold">
          {failingSpecs.length}
        </span>
      </div>

      {failingSpecs.length === 0 ? (
        <p className="p-5 text-xs text-slate-500 dark:text-slate-400 text-center">
          {v3.failingJestEmpty}
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {failingSpecs.map((spec) => (
            <li key={spec.id} className="p-4 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {spec.testName}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {spec.library} · {spec.filePath}:{spec.line}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRerunFailingSpec(spec)}
                    className="px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                  >
                    {v3.rerunSpecBtn}
                  </button>
                  {onLaunchAgent && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchAgent({
                            type: 'jest_failure',
                            provider: 'claude',
                            mode: 'tests',
                            nxLibs: [spec.library],
                            targetFile: `${spec.filePath}:${spec.line}`,
                            failureSnippet: `${spec.testName}\n${spec.errorSnippet}`,
                          })
                        }
                        className="px-2.5 py-1 text-[11px] font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors whitespace-nowrap"
                      >
                        {v3.fixWithClaudeBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchAgent({
                            type: 'jest_failure',
                            provider: 'opencode',
                            mode: 'tests',
                            nxLibs: [spec.library],
                            targetFile: `${spec.filePath}:${spec.line}`,
                            failureSnippet: `${spec.testName}\n${spec.errorSnippet}`,
                          })
                        }
                        className="px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950 rounded transition-colors whitespace-nowrap"
                      >
                        {v3.fixWithOpenCodeBtn}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <pre className="p-2.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-red-300 whitespace-pre-wrap overflow-x-auto leading-relaxed">
                {spec.errorSnippet}
              </pre>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const renderRoboHydraStudioCard = () => {
    if (!roboHydra) return null;
    return (
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Server className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {v3.roboHydraTitle}
                </h2>
                <span
                  className={`text-xs font-mono font-medium ${
                    roboHydra.running
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  · {roboHydra.running ? `${v3.roboHydraRunning} :${roboHydra.port}` : v3.roboHydraStopped}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {v3.roboHydraDesc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleRoboHydraServer}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                roboHydra.running
                  ? 'text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/70 hover:bg-red-50 dark:hover:bg-red-950/30'
                  : 'text-white bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {roboHydra.running ? (
                <>
                  <Square className="w-3 h-3" />
                  {v3.roboHydraStopBtn}
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  {v3.roboHydraStartBtn}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Scenario selector */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {v3.roboHydraScenarioLabel}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  'happy_path',
                  '3ds_challenge',
                  'gateway_500',
                  'empty_state',
                  'slow_network',
                ] as RoboHydraScenarioId[]
              ).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => handleSelectRoboHydraScenario(sc)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    roboHydra.scenario === sc
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {v3.roboHydraScenarios[sc]}
                </button>
              ))}
            </div>
          </div>

          {/* Active endpoint overrides table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {v3.roboHydraRoutesTitle}
              </h3>
              {onLaunchAgent && (
                <button
                  type="button"
                  onClick={() =>
                    onLaunchAgent({
                      type: 'robohydra',
                      provider: 'claude',
                      roboHydraScenario: roboHydra.scenario,
                      nxLibs: ['checkout-ui', 'payments-api'],
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  {v3.roboHydraAskAgentBtn}
                </button>
              )}
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2 px-3">{v3.roboHydraColMethod}</th>
                    <th className="py-2 px-3">{v3.roboHydraColRoute}</th>
                    <th className="py-2 px-3">{v3.roboHydraColStatus}</th>
                    <th className="py-2 px-3">{v3.roboHydraColDelay}</th>
                    <th className="py-2 px-3 text-right">{v3.roboHydraColActive}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {roboHydra.routes.map((route) => (
                    <tr
                      key={route.id}
                      className={route.enabled ? '' : 'opacity-50'}
                    >
                      <td className="py-2 px-3 font-mono font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {route.method}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-800 dark:text-slate-200">
                        {route.path}
                      </td>
                      <td className="py-2 px-3">
                        <select
                          value={route.statusCode}
                          onChange={(e) =>
                            handleUpdateRoboHydraRoute(route.id, {
                              statusCode: Number(e.target.value),
                            })
                          }
                          aria-label={`Status ${route.path}`}
                          className={`px-1.5 py-0.5 text-[11px] font-mono font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 ${
                            route.statusCode >= 500
                              ? 'text-red-600 dark:text-red-400'
                              : route.statusCode >= 400
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {[200, 202, 204, 400, 403, 500, 503, 504].map((code) => (
                            <option key={code} value={code}>
                              {code}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <select
                          value={route.delayMs}
                          onChange={(e) =>
                            handleUpdateRoboHydraRoute(route.id, {
                              delayMs: Number(e.target.value),
                            })
                          }
                          aria-label={`Delay ${route.path}`}
                          className="px-1.5 py-0.5 text-[11px] font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300"
                        >
                          {[0, 80, 120, 180, 280, 420, 1200, 2400].map((ms) => (
                            <option key={ms} value={ms}>
                              {ms}ms
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="checkbox"
                          checked={route.enabled}
                          onChange={(e) =>
                            handleUpdateRoboHydraRoute(route.id, { enabled: e.target.checked })
                          }
                          aria-label={`Toggle ${route.path}`}
                          className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-700 text-blue-600"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    );
  };

  const renderCoverageCard = () => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {w.coverageTitle}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={coverageLibrary}
                onChange={(e) => setCoverageLibrary(e.target.value)}
                aria-label={w.libraryField}
                className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {LIBRARY_OPTIONS.map((lib) => (
                  <option key={lib} value={lib}>
                    {lib}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleRefreshCoverage}
                disabled={refreshingCoverage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingCoverage ? 'animate-spin' : ''}`} />
                {w.coverageRefreshBtn}
              </button>
            </div>
          </div>

          {listState === 'loading' || refreshingCoverage ? (
            <div className="p-5 space-y-3" aria-busy="true">
              <div className="h-6 w-28 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="h-2 w-full rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
              <div className="h-8 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-8 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
            </div>
          ) : activeCoverage ? (
            <div className="p-5 space-y-4">
              {/* Percentage + small bar */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {activeCoverage.coveragePct.toFixed(1)}%
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatRelativeDate(activeCoverage.updatedAt, lang)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      activeCoverage.coveragePct >= 85
                        ? 'bg-emerald-500'
                        : activeCoverage.coveragePct >= 75
                        ? 'bg-blue-600'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, activeCoverage.coveragePct))}%` }}
                  />
                </div>
              </div>

              {/* Top 5 files with the most uncovered lines */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {w.coverageTopFilesTitle}
                </h3>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 border border-slate-200 dark:border-slate-800 rounded-md">
                  {activeCoverage.topUncovered.slice(0, 5).map((row) => (
                    <li
                      key={row.path}
                      className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
                        {row.path}
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-[11px] tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                          {w.uncoveredLinesLabel(row.uncoveredLines)}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 w-9 text-right">
                          {row.coveragePct}%
                        </span>
                        {isV3 && onLaunchAgent && (
                          <button
                            type="button"
                            onClick={() =>
                              onLaunchAgent({
                                type: 'coverage',
                                provider: 'opencode',
                                mode: 'tests',
                                nxLibs: [coverageLibrary],
                                targetFile: row.path,
                              })
                            }
                            className="px-2 py-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded transition-colors whitespace-nowrap shrink-0"
                          >
                            {v3.writeJestTestsBtn}
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </section>
  );

  const renderJobsPanel = (stacked: boolean) => (
    <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
                {w.jobsTitle}
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                ({visibleJobs.length})
              </span>
            </div>
            {stacked && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {v2.stickyConsoleHint}
              </p>
            )}
          </div>
        </div>

          {selectedJob && selectedJob.status === 'running' && (
            <button
              type="button"
              onClick={() => handleStopJob(selectedJob)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/70 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Square className="w-3 h-3" />
              {w.stopJobBtn}
            </button>
          )}
        </div>

        {listState === 'error' ? (
          <div className="p-6 flex items-center justify-between gap-4 bg-red-50/70 dark:bg-red-950/30">
            <div className="flex items-center gap-2.5 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{w.errorLoadMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setListState('normal')}
              className="px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800 rounded-md hover:bg-red-100 dark:hover:bg-red-900/40 whitespace-nowrap shrink-0"
            >
              {cm.retry}
            </button>
          </div>
        ) : listState === 'loading' ? (
          <div className="p-5 space-y-2.5" aria-busy="true">
            <div className="h-10 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
            <div className="h-32 rounded bg-slate-900/80 animate-pulse" />
          </div>
        ) : visibleJobs.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 dark:text-slate-400 text-center">{w.noJobs}</p>
        ) : (
          <div
            className={
              stacked
                ? 'flex flex-col divide-y divide-slate-200 dark:divide-slate-800'
                : 'grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800'
            }
          >
            {/* Jobs list */}
            <ul
              className={`${
                stacked ? 'max-h-56' : 'lg:col-span-5 max-h-80'
              } divide-y divide-slate-100 dark:divide-slate-800/70 overflow-y-auto`}
            >
              {visibleJobs.map((job) => {
                const active = selectedJob?.id === job.id;
                return (
                  <li key={job.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedJobId(job.id)}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                        active
                          ? 'bg-blue-50/70 dark:bg-blue-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                          {job.title}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {job.command}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${JOB_STATUS_PILL[job.status]}`}
                        >
                          {jobStatusLabels[job.status]}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                          {formatRelativeDate(job.startedAt, lang)} · {job.durationLabel}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Dark console */}
            <div
              className={`${
                stacked ? 'min-h-[18rem] max-h-[24rem]' : 'lg:col-span-7 min-h-[16rem] max-h-80'
              } bg-slate-950 text-slate-100 p-4 flex flex-col`}
            >
              {selectedJob ? (
                <>
                  <div className="flex items-center justify-between gap-3 pb-2.5 mb-2.5 border-b border-slate-800 text-xs">
                    <span className="font-mono text-slate-300 truncate">{selectedJob.command}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${JOB_STATUS_PILL[selectedJob.status]}`}
                      >
                        {jobStatusLabels[selectedJob.status]}
                      </span>
                      {selectedJob.status === 'running' && (
                        <button
                          type="button"
                          onClick={() => handleStopJob(selectedJob)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-red-300 border border-red-800 hover:bg-red-950 rounded transition-colors whitespace-nowrap"
                        >
                          <Square className="w-2.5 h-2.5" />
                          {w.stopJobBtn}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto font-mono text-xs leading-relaxed space-y-1 text-slate-200">
                    {selectedJob.output.map((line, idx) => (
                      <div
                        key={idx}
                        className={
                          line.startsWith('$')
                            ? 'text-blue-400'
                            : line.includes('PASS') || line.includes('0 errors') || line.includes('succeeded')
                            ? 'text-emerald-400'
                            : line.includes('SIGINT') || line.includes('^C')
                            ? 'text-amber-400'
                            : 'text-slate-200'
                        }
                      >
                        {line}
                      </div>
                    ))}
                    <div ref={consoleEndRef} />
                  </div>
                </>
              ) : (
                <p className="text-xs font-mono text-slate-500 m-auto">{w.selectJobHint}</p>
              )}
            </div>
          </div>
        )}
      </section>
  );

  if (isV2OrV3) {
    return (
      <div className="space-y-5">
        {/* V2 Top row: Sub-tabs + Fetch / optional state preview (hidden in V3 Pro because ProWorkbenchView provides unified tabs) */}
        {designVersion !== 'v3' ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md"
            >
              {(
                [
                  ['git', v2.workTabGit],
                  ['checks', v2.workTabChecks],
                  ['run', isV3 ? `${v2.workTabRun} & RoboHydra` : v2.workTabRun],
                  ...(e2eSpecs && onUpdateE2ESpecs ? ([['e2e', pro.workbenchE2ETab]] as const) : []),
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  role="tab"
                  aria-selected={workTab === tabId}
                  onClick={() => setWorkTab(tabId)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    workTab === tabId
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {renderStatePreviewBar()}
          </div>
        ) : (
          showPreviewStates && <div className="flex justify-end">{renderStatePreviewBar()}</div>
        )}

        {workTab === 'e2e' && e2eSpecs && onUpdateE2ESpecs ? (
          <E2EStudioView
            lang={lang}
            specs={e2eSpecs}
            tickets={tickets}
            onUpdateSpecs={onUpdateE2ESpecs}
            onLaunchAgent={(target) => onLaunchAgent?.(target)}
            onNotify={onNotify}
          />
        ) : (
        /* V2/V3 2-column split: Tabbed workspace left + Sticky live Jobs console right */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7 space-y-6">
            {workTab === 'git' && (
              <>
                {renderGitCard()}
                {renderReleaseSyncCard()}
                {renderStartWorkCard()}
                {renderSwitchBranchCard()}
              </>
            )}

            {workTab === 'checks' && (
              <>
                {renderAffectedCard()}
                {isV3 && renderFailingJestCard()}
                {renderChecksCard()}
                {renderCoverageCard()}
              </>
            )}

            {workTab === 'run' && (
              <>
                {isV3 && renderRoboHydraStudioCard()}
                {renderRunLocalCard()}
                <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                      {v2.localEnvTitle}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {v2.localEnvDesc}
                    </p>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/70 border border-slate-200 dark:border-slate-800 rounded-md text-xs">
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400">API Gateway</span>
                      <span className="font-mono text-slate-800 dark:text-slate-200">
                        http://localhost:4100
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400">Web UI</span>
                      <span className="font-mono text-slate-800 dark:text-slate-200">
                        http://localhost:4200
                      </span>
                    </div>
                    {isV3 && roboHydra && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-500 dark:text-slate-400">RoboHydra Proxy</span>
                        <span className="font-mono text-emerald-700 dark:text-emerald-400">
                          http://localhost:{roboHydra.port} ({roboHydra.scenario})
                        </span>
                      </div>
                    )}
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400">
                        {w.currentBranchLabel}
                      </span>
                      <span className="font-mono text-slate-800 dark:text-slate-200 truncate">
                        {workState.currentBranch}
                      </span>
                    </div>
                  </div>
                </section>
              </>
            )}
          </div>

          <div className="xl:col-span-5 xl:sticky xl:top-20">{renderJobsPanel(true)}</div>
        </div>
        )}
      </div>
    );
  }

  // V1 Original 4-row stacked layout (preserved intact for side-by-side comparison)
  return (
    <div className="space-y-6">
      {renderStatePreviewBar()}

      {/* Top Grid: Git card + Start work / Switch branch */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">{renderGitCard()}</div>
        <div className="lg:col-span-5 space-y-6">
          {renderStartWorkCard()}
          {renderSwitchBranchCard()}
        </div>
      </div>

      {/* Second Row: Checks card + Run the app locally */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">{renderChecksCard()}</div>
        <div className="lg:col-span-5">{renderRunLocalCard()}</div>
      </div>

      {/* Third Row: Affected card + Coverage card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">{renderAffectedCard()}</div>
        <div className="lg:col-span-6">{renderCoverageCard()}</div>
      </div>

      {/* Jobs Panel */}
      {renderJobsPanel(false)}
    </div>
  );
}
