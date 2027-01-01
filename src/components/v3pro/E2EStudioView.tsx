import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Code2,
  Loader2,
  Play,
  Plus,
  Save,
  Search,
  Terminal,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ClaudeLaunchTarget,
  E2EBrowser,
  E2EEnvironment,
  E2ETestSpec,
  JiraTicket,
  RoboHydraScenarioId,
} from '../../types';
import { TRANSLATIONS, type Language } from '../../lib/i18n';

interface E2EStudioViewProps {
  lang: Language;
  specs: E2ETestSpec[];
  tickets: JiraTicket[];
  onUpdateSpecs: (updater: (prev: E2ETestSpec[]) => E2ETestSpec[]) => void;
  onLaunchAgent: (target: ClaudeLaunchTarget) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
}

const E2E_PROJECTS = ['checkout-e2e', 'payments-e2e', 'portal-e2e'];

function slugifySpec(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'new-scenario'
  );
}

function buildStarterCode(name: string, scenario: RoboHydraScenarioId): string {
  const safeName = (name || 'user completes flow cleanly').replace(/'/g, "\\'");
  return `import { test, expect } from '@playwright/test';

test('${safeName}', async ({ page, request }) => {
  await request.post('http://localhost:3001/robohydra-admin/scenario', {
    data: { scenario: '${scenario}' },
  });

  await page.goto('/checkout');
  await expect(page.getByRole('main')).toBeVisible();
});`;
}

export function E2EStudioView({
  lang,
  specs,
  tickets,
  onUpdateSpecs,
  onLaunchAgent,
  onNotify,
}: E2EStudioViewProps) {
  const t = TRANSLATIONS[lang];
  const pro = t.pro;
  const v3 = t.v3;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'failed' | 'idle'>('all');
  const [env, setEnv] = useState<E2EEnvironment>('local_robohydra');
  const [browser, setBrowser] = useState<E2EBrowser>('chromium');
  const [headed, setHeaded] = useState(false);

  const [selectedId, setSelectedId] = useState<string>(specs[0]?.id || '');
  const [inspectorTab, setInspectorTab] = useState<'steps' | 'code' | 'console'>('steps');
  const [draftCode, setDraftCode] = useState<string>(specs[0]?.code || '');

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newProject, setNewProject] = useState(E2E_PROJECTS[0]);
  const [newTicketKey, setNewTicketKey] = useState(tickets[0]?.key || '');
  const [newScenario, setNewScenario] = useState<RoboHydraScenarioId>('happy_path');
  const [newTags, setNewTags] = useState('smoke, checkout');
  const [newCode, setNewCode] = useState(() => buildStarterCode('', 'happy_path'));

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const selectedSpec = useMemo(
    () => specs.find((s) => s.id === selectedId) || specs[0] || null,
    [specs, selectedId]
  );

  useEffect(() => {
    if (selectedSpec) {
      setDraftCode(selectedSpec.code);
    }
  }, [selectedSpec?.id]);

  const filteredSpecs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return specs.filter((spec) => {
      if (statusFilter !== 'all' && spec.status !== statusFilter) return false;
      if (!q) return true;
      return (
        spec.name.toLowerCase().includes(q) ||
        spec.filePath.toLowerCase().includes(q) ||
        spec.project.toLowerCase().includes(q) ||
        (spec.ticketKey || '').toLowerCase().includes(q) ||
        spec.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [specs, search, statusFilter]);

  const counts = useMemo(
    () => ({
      all: specs.length,
      passed: specs.filter((s) => s.status === 'passed').length,
      failed: specs.filter((s) => s.status === 'failed').length,
      idle: specs.filter((s) => s.status === 'idle').length,
    }),
    [specs]
  );

  const anyRunning = specs.some((s) => s.status === 'running');

  const playSpec = (spec: E2ETestSpec) => {
    setSelectedId(spec.id);
    setInspectorTab('steps');
    onNotify('success', pro.e2eRunStartedToast(spec.name));

    const headedFlag = headed ? ' --headed' : '';
    const cli = `npx nx e2e ${spec.project} --spec=${spec.filePath.replace(/^apps\/[^/]+\//, '')} --project=${browser}${headedFlag}`;

    // Reset steps to pending and mark running
    onUpdateSpecs((prev) =>
      prev.map((item) =>
        item.id === spec.id
          ? {
              ...item,
              status: 'running',
              errorSnippet: undefined,
              steps: item.steps.map((st, idx) => ({
                ...st,
                status: idx === 0 ? 'running' : 'pending',
                durationMs: 0,
              })),
              lastLog: [
                `$ ${cli}`,
                `  … [${env}] booting ${browser} & scenario "${spec.roboHydraScenario}"`,
              ],
            }
          : item
      )
    );

    const stepCount = spec.steps.length || 3;
    spec.steps.forEach((step, idx) => {
      const timerId = window.setTimeout(() => {
        const isLast = idx === stepCount - 1;
        const stepDuration = 180 + Math.round(Math.random() * 680);

        onUpdateSpecs((prev) =>
          prev.map((item) => {
            if (item.id !== spec.id) return item;
            const nextSteps = item.steps.map((st, sIdx) => {
              if (sIdx < idx) return st;
              if (sIdx === idx) {
                return { ...st, status: 'passed' as const, durationMs: stepDuration };
              }
              if (sIdx === idx + 1) {
                return { ...st, status: 'running' as const };
              }
              return st;
            });

            const totalDuration = nextSteps.reduce((acc, s) => acc + s.durationMs, 0);
            const nextLog = [
              ...item.lastLog,
              `  ✓ [${browser}] ${step.label} (${stepDuration}ms)`,
              ...(isLast ? [`  ✓ 1 passed (${(totalDuration / 1000).toFixed(2)}s)`] : []),
            ];

            return {
              ...item,
              status: isLast ? 'passed' : 'running',
              durationMs: isLast ? totalDuration : item.durationMs,
              lastRunAt: isLast ? new Date().toISOString() : item.lastRunAt,
              steps: nextSteps,
              lastLog: nextLog,
            };
          })
        );

        if (isLast) {
          onNotify('success', pro.e2eRunPassedToast(spec.name));
        }
      }, (idx + 1) * 520);

      timersRef.current.push(timerId);
    });
  };

  const handleRunAll = () => {
    filteredSpecs.forEach((spec, idx) => {
      const tid = window.setTimeout(() => playSpec(spec), idx * 350);
      timersRef.current.push(tid);
    });
  };

  const handleSaveCode = () => {
    if (!selectedSpec) return;
    onUpdateSpecs((prev) =>
      prev.map((item) => (item.id === selectedSpec.id ? { ...item, code: draftCode } : item))
    );
    onNotify('success', pro.e2eCodeSavedToast);
  };

  const handleDeleteSpec = (spec: E2ETestSpec) => {
    onUpdateSpecs((prev) => prev.filter((item) => item.id !== spec.id));
    if (selectedId === spec.id) {
      const next = specs.find((s) => s.id !== spec.id);
      setSelectedId(next?.id || '');
    }
    onNotify('success', pro.e2eSpecDeletedToast(spec.name));
  };

  const computedNewFilePath = `apps/${newProject}/src/e2e/${slugifySpec(newName)}.spec.ts`;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) return;

    const tags = newTags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    const created: E2ETestSpec = {
      id: `e2e-${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      project: newProject,
      filePath: computedNewFilePath,
      ticketKey: newTicketKey || undefined,
      roboHydraScenario: newScenario,
      tags: tags.length > 0 ? tags : ['e2e'],
      status: 'idle',
      durationMs: 0,
      steps: [
        {
          id: 's1',
          label: `Load RoboHydra scenario: ${newScenario}`,
          status: 'pending',
          durationMs: 0,
        },
        {
          id: 's2',
          label: `Execute user journey: ${cleanName}`,
          status: 'pending',
          durationMs: 0,
        },
        {
          id: 's3',
          label: 'Verify UI assertions & zero console errors',
          status: 'pending',
          durationMs: 0,
        },
      ],
      code: newCode.trim() || buildStarterCode(cleanName, newScenario),
      lastLog: [`$ npx nx e2e ${newProject} --spec=src/e2e/${slugifySpec(cleanName)}.spec.ts`],
    };

    onUpdateSpecs((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setCreateOpen(false);
    setNewName('');
    setNewCode(buildStarterCode('', 'happy_path'));
    onNotify('success', pro.e2eSpecCreatedToast(created.name));
  };

  const statusMeta = (status: E2ETestSpec['status']) => {
    switch (status) {
      case 'passed':
        return {
          label: pro.e2eStatusPassed,
          color: 'text-emerald-700 dark:text-emerald-400',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
        };
      case 'failed':
        return {
          label: pro.e2eStatusFailed,
          color: 'text-red-600 dark:text-red-400',
          icon: <XCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />,
        };
      case 'running':
        return {
          label: pro.e2eStatusRunning,
          color: 'text-blue-600 dark:text-blue-400',
          icon: <Loader2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />,
        };
      default:
        return {
          label: pro.e2eStatusIdle,
          color: 'text-slate-500 dark:text-slate-400',
          icon: <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />,
        };
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Header & Runtime Matrix Bar */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {pro.e2eTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{pro.e2eSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={env}
            onChange={(e) => setEnv(e.target.value as E2EEnvironment)}
            aria-label={pro.e2eEnvLabel}
            className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="local_robohydra">{pro.e2eEnvLocalRobo}</option>
            <option value="dev">{pro.e2eEnvDev}</option>
            <option value="staging">{pro.e2eEnvStaging}</option>
          </select>

          <select
            value={browser}
            onChange={(e) => setBrowser(e.target.value as E2EBrowser)}
            aria-label={pro.e2eBrowserLabel}
            className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="chromium">chromium</option>
            <option value="firefox">firefox</option>
            <option value="webkit">webkit</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer px-2 py-1">
            <input
              type="checkbox"
              checked={headed}
              onChange={(e) => setHeaded(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
            />
            <span className="whitespace-nowrap">{pro.e2eHeadedToggle}</span>
          </label>

          <button
            type="button"
            onClick={handleRunAll}
            disabled={anyRunning || filteredSpecs.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
          >
            {anyRunning ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
            ) : (
              <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            )}
            {anyRunning ? pro.e2eRunningBtn : pro.e2eRunAllBtn}
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {pro.e2eNewTestBtn}
          </button>
        </div>
      </section>

      {/* Main 2-Column Split: Specs List Left + Live Replay / Code / Trace Inspector Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT (6 cols): Managed E2E Specs */}
        <section className="xl:col-span-6 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={pro.e2eSearchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
              {(
                [
                  { id: 'all', label: pro.e2eFilterAll, count: counts.all },
                  { id: 'passed', label: pro.e2eFilterPassed, count: counts.passed },
                  { id: 'failed', label: pro.e2eFilterFailed, count: counts.failed },
                  { id: 'idle', label: pro.e2eFilterIdle, count: counts.idle },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                  <span className="ml-1 font-mono text-[11px] tabular-nums text-slate-400">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredSpecs.map((spec) => {
              const selected = selectedSpec?.id === spec.id;
              const meta = statusMeta(spec.status);
              return (
                <div
                  key={spec.id}
                  onClick={() => setSelectedId(spec.id)}
                  className={`px-4 py-3.5 cursor-pointer transition-colors space-y-2 ${
                    selected
                      ? 'bg-blue-50/50 dark:bg-blue-950/25'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        {meta.icon}
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {spec.name}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{spec.project}</span>
                        <span aria-hidden="true">·</span>
                        <span>RoboHydra: {v3.roboHydraScenarios[spec.roboHydraScenario]}</span>
                        {spec.ticketKey && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-blue-700 dark:text-blue-400">
                              {spec.ticketKey}
                            </span>
                          </>
                        )}
                        {spec.durationMs > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {(spec.durationMs / 1000).toFixed(1)}s
                            </span>
                          </>
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500 truncate">
                        {spec.filePath}
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => playSpec(spec)}
                        disabled={spec.status === 'running'}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
                      >
                        {spec.status === 'running' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        {pro.e2ePlayBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSpec(spec)}
                        title={pro.e2eDeleteConfirm}
                        aria-label={pro.e2eDeleteConfirm}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredSpecs.length === 0 && (
              <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                {pro.e2eEmptyList}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT (6 cols): Live Step-by-Step Replay, Editable Spec Code & Trace Console */}
        <section className="xl:col-span-6 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
          {selectedSpec ? (
            <>
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {statusMeta(selectedSpec.status).icon}
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                      {selectedSpec.name}
                    </h3>
                  </div>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {selectedSpec.filePath}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => playSpec(selectedSpec)}
                    disabled={selectedSpec.status === 'running'}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {pro.e2ePlayBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchAgent({
                        type: 'e2e_test',
                        provider: 'claude',
                        targetFile: selectedSpec.filePath,
                        roboHydraScenario: selectedSpec.roboHydraScenario,
                        failureSnippet: selectedSpec.errorSnippet || selectedSpec.code,
                        customPrompt:
                          selectedSpec.status === 'failed'
                            ? `Fix failing E2E Playwright spec ${selectedSpec.filePath} (RoboHydra scenario: ${selectedSpec.roboHydraScenario}).\nError: ${selectedSpec.errorSnippet || 'Assertion failed'}`
                            : `Improve and harden E2E Playwright spec ${selectedSpec.filePath} (RoboHydra scenario: ${selectedSpec.roboHydraScenario}).`,
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap"
                  >
                    Claude
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchAgent({
                        type: 'e2e_test',
                        provider: 'opencode',
                        targetFile: selectedSpec.filePath,
                        roboHydraScenario: selectedSpec.roboHydraScenario,
                        failureSnippet: selectedSpec.errorSnippet || selectedSpec.code,
                        customPrompt:
                          selectedSpec.status === 'failed'
                            ? `Fix failing E2E Playwright spec ${selectedSpec.filePath} (RoboHydra scenario: ${selectedSpec.roboHydraScenario}).\nError: ${selectedSpec.errorSnippet || 'Assertion failed'}`
                            : `Improve and harden E2E Playwright spec ${selectedSpec.filePath} (RoboHydra scenario: ${selectedSpec.roboHydraScenario}).`,
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
                  >
                    OpenCode
                  </button>
                </div>
              </div>

              {/* Inspector Tabs */}
              <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-md">
                  {(
                    [
                      { id: 'steps', label: pro.e2eTabSteps },
                      { id: 'code', label: pro.e2eTabCode },
                      { id: 'console', label: pro.e2eTabConsole },
                    ] as const
                  ).map((tb) => (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => setInspectorTab(tb.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        inspectorTab === tb.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {tb.label}
                    </button>
                  ))}
                </div>

                {inspectorTab === 'code' && (
                  <button
                    type="button"
                    onClick={handleSaveCode}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {pro.e2eSaveCodeBtn}
                  </button>
                )}
              </div>

              {/* Tab 1: Step-by-Step Replay Timeline */}
              {inspectorTab === 'steps' && (
                <div className="p-5 space-y-4">
                  {selectedSpec.errorSnippet && (
                    <div className="p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 space-y-2">
                      <p className="font-mono text-xs text-red-700 dark:text-red-300 leading-relaxed">
                        {selectedSpec.errorSnippet}
                      </p>
                    </div>
                  )}

                  <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 border border-slate-200 dark:border-slate-800 rounded-lg">
                    {selectedSpec.steps.map((step, idx) => (
                      <li
                        key={step.id}
                        className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] text-slate-400 w-5 shrink-0">
                            0{idx + 1}.
                          </span>
                          {step.status === 'passed' && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                          {step.status === 'failed' && (
                            <XCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
                          )}
                          {step.status === 'running' && (
                            <Loader2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
                          )}
                          {step.status === 'pending' && (
                            <Circle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                          )}
                          <span className="text-slate-800 dark:text-slate-100">{step.label}</span>
                        </div>
                        <span className="font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
                          {step.durationMs > 0 ? `${step.durationMs}ms` : '—'}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Tab 2: Editable Spec Code */}
              {inspectorTab === 'code' && (
                <div className="p-4">
                  <textarea
                    value={draftCode}
                    onChange={(e) => setDraftCode(e.target.value)}
                    rows={14}
                    spellCheck={false}
                    className="w-full p-3.5 font-mono text-xs leading-relaxed bg-slate-950 text-slate-100 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}

              {/* Tab 3: Console & Trace */}
              {inspectorTab === 'console' && (
                <div className="p-4">
                  <pre className="p-4 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] leading-relaxed text-slate-200 overflow-x-auto max-h-80 overflow-y-auto space-y-1">
                    {selectedSpec.lastLog.map((line, i) => (
                      <div
                        key={i}
                        className={
                          line.includes('✕')
                            ? 'text-red-400'
                            : line.includes('✓')
                            ? 'text-emerald-400'
                            : line.startsWith('$')
                            ? 'text-blue-400'
                            : 'text-slate-300'
                        }
                      >
                        {line}
                      </div>
                    ))}
                  </pre>
                </div>
              )}
            </>
          ) : (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {pro.e2eEmptyList}
            </div>
          )}
        </section>
      </div>

      {/* Create New E2E Test Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px]"
            onClick={() => setCreateOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={pro.e2eCreateTitle}
            className="relative z-10 w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {pro.e2eCreateTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label={t.common.close}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {pro.e2eNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewName(val);
                      setNewCode(buildStarterCode(val, newScenario));
                    }}
                    placeholder={pro.e2eNamePlaceholder}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {pro.e2eProjectLabel}
                  </label>
                  <select
                    value={newProject}
                    onChange={(e) => setNewProject(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {E2E_PROJECTS.map((proj) => (
                      <option key={proj} value={proj}>
                        {proj}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {pro.e2eScenarioLabel}
                  </label>
                  <select
                    value={newScenario}
                    onChange={(e) => {
                      const sc = e.target.value as RoboHydraScenarioId;
                      setNewScenario(sc);
                      setNewCode(buildStarterCode(newName, sc));
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {(Object.keys(v3.roboHydraScenarios) as RoboHydraScenarioId[]).map((key) => (
                      <option key={key} value={key}>
                        {v3.roboHydraScenarios[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {pro.e2eTicketLabel}
                  </label>
                  <select
                    value={newTicketKey}
                    onChange={(e) => setNewTicketKey(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="">{pro.e2eNoTicket}</option>
                    {tickets.map((tk) => (
                      <option key={tk.id} value={tk.key}>
                        {tk.key} — {tk.title.slice(0, 40)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {pro.e2eTagsLabel}
                  </label>
                  <input
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {pro.e2eFilePathLabel}:{' '}
                <span className="text-slate-800 dark:text-slate-200">{computedNewFilePath}</span>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {pro.e2eCodeLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCreateOpen(false);
                        onLaunchAgent({
                          type: 'e2e_test',
                          provider: 'claude',
                          targetFile: computedNewFilePath,
                          roboHydraScenario: newScenario,
                          customPrompt: `Write a complete Playwright E2E spec in ${computedNewFilePath} for "${
                            newName || 'checkout flow'
                          }" (${newTicketKey || 'current branch'}) using RoboHydra scenario "${newScenario}".`,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950 rounded transition-colors whitespace-nowrap"
                    >
                      <Terminal className="w-3 h-3" />
                      {pro.e2eGenerateClaudeBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateOpen(false);
                        onLaunchAgent({
                          type: 'e2e_test',
                          provider: 'opencode',
                          targetFile: computedNewFilePath,
                          roboHydraScenario: newScenario,
                          customPrompt: `Write a complete Playwright E2E spec in ${computedNewFilePath} for "${
                            newName || 'checkout flow'
                          }" (${newTicketKey || 'current branch'}) using RoboHydra scenario "${newScenario}".`,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                    >
                      <Terminal className="w-3 h-3" />
                      {pro.e2eGenerateOpenCodeBtn}
                    </button>
                  </div>
                </div>
                <textarea
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  rows={8}
                  spellCheck={false}
                  className="w-full p-3 font-mono text-xs leading-relaxed bg-slate-950 text-slate-100 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {pro.e2eCreateSubmitBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
