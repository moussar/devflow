import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  GitBranch,
  Layers,
  Play,
  RefreshCw,
  Square,
  Terminal,
} from 'lucide-react';
import type {
  GitBranchState,
  JiraTicket,
  WorkJob,
  WorkJobStatus,
  WorkState,
} from '../types';
import { formatRelativeDate } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface WorkViewProps {
  lang: Language;
  workState: WorkState;
  tickets: JiraTicket[];
  onUpdateWorkState: (updater: (prev: WorkState) => WorkState) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  initialTicket: JiraTicket | null;
  onClearInitialTicket: () => void;
  fetchSignal: number;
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
  workState,
  tickets,
  onUpdateWorkState,
  onNotify,
  initialTicket,
  onClearInitialTicket,
  fetchSignal,
}: WorkViewProps) {
  const w = TRANSLATIONS[lang].work;
  const cm = TRANSLATIONS[lang].common;
  const branchStateLabels = TRANSLATIONS[lang].branchStates;
  const jobStatusLabels = TRANSLATIONS[lang].jobStatuses;

  const [listState, setListState] = useState<ListPreviewState>('normal');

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
    onClearInitialTicket();
  }, [initialTicket, onClearInitialTicket]);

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

  const renderStatePreviewBar = () => (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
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
    </div>
  );

  const visibleFiles = listState === 'empty' ? [] : workState.changedFiles;
  const visibleBranches = listState === 'empty' ? [] : workState.branches;
  const visibleJobs = listState === 'empty' ? [] : workState.jobs;

  return (
    <div className="space-y-6">
      {renderStatePreviewBar()}

      {/* Top Grid: Git card + Start work / Switch branch */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Git Card */}
        <section className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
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
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 border border-slate-200 dark:border-slate-800 rounded-md">
                    {visibleFiles.map((file) => (
                      <li
                        key={file.path}
                        className={`px-3.5 py-2 flex items-center justify-between gap-3 text-xs ${
                          file.localKeepOut
                            ? 'bg-slate-50/80 dark:bg-slate-950/60 text-slate-400 dark:text-slate-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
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
                              file.localKeepOut ? 'line-through decoration-slate-300 dark:decoration-slate-700' : ''
                            }`}
                          >
                            {file.path}
                          </span>
                        </div>
                        {file.localKeepOut && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                            {w.localKeepOut}
                          </span>
                        )}
                      </li>
                    ))}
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

        {/* Right Column: Start work on a ticket + Switch branch */}
        <div className="lg:col-span-5 space-y-6">
          {/* Start work on a ticket */}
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

          {/* Switch branch */}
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
        </div>
      </div>

      {/* Second Row: Checks card + Run the app locally */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Checks Card */}
        <section className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-4">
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

        {/* Run the app locally */}
        <section className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-4">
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
      </div>

      {/* Third Row: Affected card + Coverage card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Affected Card */}
        <section className="lg:col-span-6 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  {w.affectedTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {w.affectedSubtitle(affectedLibraries[0]?.baseBranch || 'release/2.19')}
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
              {w.runAllAffectedBtn}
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
                    <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {lib.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {w.affectedFilesLabel(lib.filesChanged)} · vs{' '}
                      <span className="font-mono">{lib.baseBranch}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {(['test', 'typecheck', 'build'] as const).map((action) => (
                      <button
                        key={action}
                        type="button"
                        onClick={() => handleRunAffectedAction(lib.name, action)}
                        className="px-2.5 py-1 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 dark:hover:bg-blue-950/50 dark:hover:border-blue-800 dark:hover:text-blue-300 rounded transition-colors whitespace-nowrap shrink-0"
                      >
                        {action}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Coverage Card */}
        <section className="lg:col-span-6 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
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
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {/* Jobs Panel */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {w.jobsTitle}
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              ({visibleJobs.length})
            </span>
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
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
            {/* Jobs list */}
            <ul className="lg:col-span-5 divide-y divide-slate-100 dark:divide-slate-800/70 max-h-80 overflow-y-auto">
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
            <div className="lg:col-span-7 bg-slate-950 text-slate-100 p-4 flex flex-col min-h-[16rem] max-h-80">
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
    </div>
  );
}
