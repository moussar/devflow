import type {
  AffectedLibrary,
  AgentWorktreeSession,
  BitbucketPR,
  DailyTask,
  DevCommandItem,
  E2ETestSpec,
  FailingJestSpec,
  JiraSprint,
  JiraTicket,
  KnowledgeEntry,
  LibraryCoverage,
  NoteFile,
  RoboHydraRouteOverride,
  RoboHydraScenarioId,
  RoboHydraState,
  StandupNotes,
  WorkState,
} from '../types';

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
const daysAgo = (d: number) => new Date(now - d * 86400 * 1000).toISOString();

export const INITIAL_SPRINTS: JiraSprint[] = [
  {
    id: 'sprint-41',
    name: 'Sprint 41',
    state: 'active',
    endDate: '2026-12-28',
    pastEndDate: true,
  },
  {
    id: 'sprint-42',
    name: 'Sprint 42',
    state: 'active',
    endDate: '2027-01-08',
    pastEndDate: false,
  },
  {
    id: 'sprint-43',
    name: 'Sprint 43',
    state: 'future',
    endDate: '2027-01-22',
    pastEndDate: false,
  },
];

export const INITIAL_TICKETS: JiraTicket[] = [
  {
    id: 'seed-eng-241',
    key: 'ENG-241',
    title: 'Implement exponential backoff on Stripe billing webhooks',
    status: 'in_progress',
    priority: 'high',
    type: 'story',
    component: 'payments-api',
    sprint: 'Sprint 42',
    branch: 'feat/ENG-241-webhook-retry',
    url: 'https://team.atlassian.net/browse/ENG-241',
    assignee: 'Moi',
    updatedAt: hoursAgo(2),
    loggedSecondsToday: 5400,
    notes: 'Verify idempotency key persistence before retrying 5xx responses.',
    source: 'local',
  },
  {
    id: 'seed-eng-238',
    key: 'ENG-238',
    title: 'Fix OAuth token refresh race condition on concurrent requests',
    status: 'in_review',
    priority: 'critical',
    type: 'bug',
    component: 'auth-core',
    sprint: 'Sprint 41',
    branch: 'fix/ENG-238-oauth-refresh-lock',
    url: 'https://team.atlassian.net/browse/ENG-238',
    assignee: 'Moi',
    updatedAt: hoursAgo(5),
    loggedSecondsToday: 2700,
    notes: 'Single-flight promise mutex added in TokenManager.',
    source: 'local',
  },
  {
    id: 'seed-eng-246',
    key: 'ENG-246',
    title: 'Add keyboard shortcuts and filter persistence to invoice table',
    status: 'in_review',
    priority: 'medium',
    type: 'task',
    component: 'checkout-ui',
    sprint: 'Sprint 42',
    branch: 'feat/ENG-246-invoice-filters',
    url: 'https://team.atlassian.net/browse/ENG-246',
    assignee: 'Moi',
    updatedAt: hoursAgo(9),
    loggedSecondsToday: 1200,
    notes: 'Waiting for UX sign-off on empty filter reset state.',
    source: 'local',
  },
  {
    id: 'seed-eng-251',
    key: 'ENG-251',
    title: 'Upgrade shared ESLint flat config across monorepo packages',
    status: 'todo',
    priority: 'low',
    type: 'chore',
    component: 'shared-utils',
    sprint: 'Sprint 43',
    branch: 'chore/ENG-251-eslint-flat-config',
    url: 'https://team.atlassian.net/browse/ENG-251',
    assignee: 'Moi',
    updatedAt: daysAgo(1),
    loggedSecondsToday: 0,
    notes: 'Check compatibility with Node 22 and TypeScript 5.8.',
    source: 'local',
  },
  {
    id: 'seed-eng-229',
    key: 'ENG-229',
    title: 'Expose CSV export endpoint for monthly reconciliation report',
    status: 'done',
    priority: 'medium',
    type: 'story',
    component: 'billing-worker',
    sprint: 'Sprint 41',
    branch: 'feat/ENG-229-csv-reconciliation',
    url: 'https://team.atlassian.net/browse/ENG-229',
    assignee: 'Moi',
    updatedAt: daysAgo(3),
    doneAt: daysAgo(3),
    notes: 'Merged to release/2.18 and verified in staging.',
    source: 'local',
  },
  {
    id: 'seed-eng-224',
    key: 'ENG-224',
    title: 'Prevent duplicate SEPA debit retries when gateway times out',
    status: 'done',
    priority: 'high',
    type: 'bug',
    component: 'payments-api',
    sprint: 'Sprint 41',
    branch: 'fix/ENG-224-sepa-timeout-guard',
    url: 'https://team.atlassian.net/browse/ENG-224',
    assignee: 'Moi',
    updatedAt: daysAgo(8),
    doneAt: daysAgo(8),
    notes: 'Covered by regression test suite.',
    source: 'local',
  },
];

export const INITIAL_PRS: BitbucketPR[] = [
  {
    id: 'seed-pr-412',
    number: 412,
    repo: 'auth-core',
    title: 'fix(ENG-238): serialize OAuth refresh calls with single-flight lock',
    description:
      'Prevents parallel 401 responses from triggering simultaneous refresh token rotations.',
    author: 'Moi',
    role: 'author',
    sourceBranch: 'fix/ENG-238-oauth-refresh-lock',
    targetBranch: 'release/2.19',
    reviewStatus: 'pending',
    buildStatus: 'passing',
    commentsCount: 4,
    tasksCount: 2,
    tasksDone: 2,
    approvalsCount: 2,
    approvalsRequired: 10,
    waitingTooLong: false,
    newCommentsCount: 2,
    newApprovalsCount: 1,
    ticketKey: 'ENG-238',
    url: 'https://bitbucket.org/workspace/auth-core/pull-requests/412',
    updatedAt: hoursAgo(4),
    checklist: {
      testsChecked: true,
      edgeCases: true,
      security: true,
      readability: true,
    },
    reviewComments: [
      {
        id: 'rc-412-1',
        author: 'Camille D.',
        filePath: 'libs/auth-core/src/token/refreshLock.ts',
        line: 58,
        body: 'If the refresh request throws a network timeout, the in-flight promise stays cached. Please clear `pendingRefresh` inside a `finally` block.',
        resolved: false,
        createdAt: hoursAgo(2),
      },
      {
        id: 'rc-412-2',
        author: 'Nicolas B.',
        filePath: 'libs/auth-core/src/token/refreshLock.spec.ts',
        line: 94,
        body: 'Could we add a Jest spec firing 3 concurrent 401s where the first refresh rejects, ensuring the next call retries cleanly?',
        resolved: false,
        createdAt: hoursAgo(3),
      },
    ],
    source: 'local',
  },
  {
    id: 'seed-pr-409',
    number: 409,
    repo: 'checkout-ui',
    title: 'feat(ENG-246): persist invoice table filters and keyboard navigation',
    description: 'Stores active column filters in URL query state and adds J/K row focus.',
    author: 'Moi',
    role: 'author',
    sourceBranch: 'feat/ENG-246-invoice-filters',
    targetBranch: 'develop',
    reviewStatus: 'pending',
    buildStatus: 'running',
    commentsCount: 6,
    tasksCount: 3,
    tasksDone: 1,
    approvalsCount: 1,
    approvalsRequired: 10,
    waitingTooLong: true,
    newCommentsCount: 3,
    newApprovalsCount: 0,
    ticketKey: 'ENG-246',
    url: 'https://bitbucket.org/workspace/checkout-ui/pull-requests/409',
    updatedAt: daysAgo(4),
    checklist: {
      testsChecked: true,
      edgeCases: false,
      security: true,
      readability: true,
    },
    reviewComments: [
      {
        id: 'rc-409-1',
        author: 'Sarah L.',
        filePath: 'libs/checkout-ui/src/hooks/useInvoiceFilters.ts',
        line: 37,
        body: 'Updating URLSearchParams on every keystroke triggers extra history entries. Prefer `replace: true` + 200ms debounce.',
        resolved: false,
        createdAt: hoursAgo(6),
      },
      {
        id: 'rc-409-2',
        author: 'Thomas M.',
        filePath: 'libs/checkout-ui/src/components/InvoiceTable.tsx',
        line: 142,
        body: 'J/K keyboard navigation also fires while typing inside the search input — please ignore keydown when target is an input/textarea.',
        resolved: false,
        createdAt: daysAgo(1),
      },
      {
        id: 'rc-409-3',
        author: 'Camille D.',
        filePath: 'libs/checkout-ui/src/components/InvoiceTable.spec.tsx',
        line: 61,
        body: 'Nice RTL query usage, resolved after adding aria-selected assertion.',
        resolved: true,
        createdAt: daysAgo(2),
      },
    ],
    source: 'local',
  },
  {
    id: 'seed-pr-415',
    number: 415,
    repo: 'payments-api',
    title: 'feat(ENG-249): add idempotency audit header on refund endpoint',
    description: 'Propagates X-Idempotency-Key through payment gateway adapter logs.',
    author: 'Camille D.',
    role: 'reviewer',
    sourceBranch: 'feat/ENG-249-refund-audit-header',
    targetBranch: 'release/2.19',
    reviewStatus: 'pending',
    myReviewState: 'to_review',
    buildStatus: 'passing',
    commentsCount: 3,
    tasksCount: 2,
    tasksDone: 1,
    approvalsCount: 1,
    approvalsRequired: 10,
    waitingTooLong: true,
    newCommentsCount: 1,
    newApprovalsCount: 1,
    ticketKey: 'ENG-249',
    url: 'https://bitbucket.org/workspace/payments-api/pull-requests/415',
    updatedAt: daysAgo(3),
    checklist: {
      testsChecked: false,
      edgeCases: false,
      security: false,
      readability: false,
    },
    source: 'local',
  },
  {
    id: 'seed-pr-416',
    number: 416,
    repo: 'billing-worker',
    title: 'fix(ENG-252): guard null VAT rate on legacy enterprise invoices',
    description: 'Adds defensive fallback to 0% when tax exemption code is set.',
    author: 'Thomas L.',
    role: 'reviewer',
    sourceBranch: 'fix/ENG-252-null-vat-guard',
    targetBranch: 'release/2.19',
    reviewStatus: 'approved',
    myReviewState: 'approved_by_me',
    buildStatus: 'passing',
    commentsCount: 2,
    tasksCount: 1,
    tasksDone: 1,
    approvalsCount: 3,
    approvalsRequired: 10,
    waitingTooLong: false,
    newCommentsCount: 0,
    newApprovalsCount: 1,
    ticketKey: 'ENG-252',
    url: 'https://bitbucket.org/workspace/billing-worker/pull-requests/416',
    updatedAt: hoursAgo(6),
    checklist: {
      testsChecked: true,
      edgeCases: true,
      security: true,
      readability: true,
    },
    source: 'local',
  },
  {
    id: 'seed-pr-411',
    number: 411,
    repo: 'checkout-ui',
    title: 'refactor(ENG-244): split card validation hooks out of checkout form',
    description: 'Extracts validation rules into standalone testable hooks.',
    author: 'Nadia B.',
    role: 'reviewer',
    sourceBranch: 'refactor/ENG-244-card-hooks',
    targetBranch: 'develop',
    reviewStatus: 'changes_requested',
    myReviewState: 'needs_work',
    buildStatus: 'failing',
    commentsCount: 9,
    tasksCount: 4,
    tasksDone: 2,
    approvalsCount: 0,
    approvalsRequired: 10,
    waitingTooLong: false,
    newCommentsCount: 2,
    newApprovalsCount: 0,
    ticketKey: 'ENG-244',
    url: 'https://bitbucket.org/workspace/checkout-ui/pull-requests/411',
    updatedAt: hoursAgo(18),
    checklist: {
      testsChecked: false,
      edgeCases: false,
      security: true,
      readability: true,
    },
    source: 'local',
  },
  {
    id: 'seed-pr-402',
    number: 402,
    repo: 'billing-worker',
    title: 'feat(ENG-229): stream monthly reconciliation CSV exports',
    description: 'Replaces in-memory buffer with chunked CSV stream.',
    author: 'Moi',
    role: 'author',
    sourceBranch: 'feat/ENG-229-csv-reconciliation',
    targetBranch: 'release/2.18',
    reviewStatus: 'merged',
    buildStatus: 'passing',
    commentsCount: 5,
    tasksCount: 2,
    tasksDone: 2,
    approvalsCount: 4,
    approvalsRequired: 10,
    ticketKey: 'ENG-229',
    url: 'https://bitbucket.org/workspace/billing-worker/pull-requests/402',
    updatedAt: daysAgo(3),
    checklist: {
      testsChecked: true,
      edgeCases: true,
      security: true,
      readability: true,
    },
    source: 'local',
  },
  {
    id: 'seed-pr-398',
    number: 398,
    repo: 'payments-api',
    title: 'fix(ENG-224): idempotent lock around SEPA debit retries',
    description: 'Ensures timed-out SEPA calls do not trigger double capture.',
    author: 'Moi',
    role: 'author',
    sourceBranch: 'fix/ENG-224-sepa-timeout-guard',
    targetBranch: 'release/2.18',
    reviewStatus: 'merged',
    buildStatus: 'passing',
    commentsCount: 3,
    tasksCount: 1,
    tasksDone: 1,
    approvalsCount: 3,
    approvalsRequired: 10,
    ticketKey: 'ENG-224',
    url: 'https://bitbucket.org/workspace/payments-api/pull-requests/398',
    updatedAt: daysAgo(7),
    checklist: {
      testsChecked: true,
      edgeCases: true,
      security: true,
      readability: true,
    },
    source: 'local',
  },
];

export const INITIAL_TASKS: DailyTask[] = [
  {
    id: 'seed-task-1',
    title: 'Add retry jitter unit tests for webhook worker',
    done: false,
    linkedKey: 'ENG-241',
    category: 'code',
    createdAt: hoursAgo(2),
  },
  {
    id: 'seed-task-2',
    title: 'Review PR #415 (idempotency audit header)',
    done: false,
    linkedKey: 'ENG-249',
    category: 'review',
    createdAt: hoursAgo(3),
  },
  {
    id: 'seed-task-3',
    title: 'Address final review comment on PR #412',
    done: true,
    linkedKey: 'ENG-238',
    category: 'code',
    createdAt: hoursAgo(5),
  },
];

export const INITIAL_STANDUP: StandupNotes = {
  date: '2026-12-31',
  yesterday: '- Merged ENG-229 CSV reconciliation export\n- Opened PR #412 for ENG-238 OAuth lock',
  today: '- Finish ENG-241 webhook retry backoff + unit tests\n- Review Camille’s PR #415 on payments-api',
  blockers: '- Waiting on staging Stripe sandbox credentials from Infra',
  fullText: `Yesterday:
- Merged ENG-229 CSV reconciliation export
- Opened PR #412 for ENG-238 OAuth refresh lock

Today:
- Finish ENG-241 Stripe webhook exponential backoff + unit tests
- Review PR #415 (idempotency audit header)

Blockers:
- Waiting on staging webhook secret rotation from Infra`,
};

export const INITIAL_WORK_STATE: WorkState = {
  currentBranch: 'feat/ENG-241-webhook-retry',
  lastUpdatedAt: hoursAgo(0.25),
  changedFiles: [
    {
      path: 'libs/payments-api/src/webhooks/retryPolicy.ts',
      status: 'M',
      additions: 14,
      deletions: 4,
      diffHunk: `@@ -18,10 +18,20 @@ export interface RetryOptions {
   baseDelayMs: number;
   maxDelayMs: number;
+  jitterFactor?: number;
 }
 
 export function computeBackoffDelay(attempt: number, opts: RetryOptions): number {
-  const raw = opts.baseDelayMs * Math.pow(2, attempt);
-  return Math.min(raw, opts.maxDelayMs);
+  const exp = Math.min(opts.baseDelayMs * Math.pow(2, attempt), opts.maxDelayMs);
+  const jitter = opts.jitterFactor ?? 0.2;
+  const spread = exp * jitter;
+  const randomized = exp - spread / 2 + Math.random() * spread;
+  return Math.min(Math.round(randomized), opts.maxDelayMs);
 }`,
    },
    {
      path: 'libs/payments-api/src/webhooks/retryPolicy.spec.ts',
      status: 'A',
      additions: 18,
      deletions: 0,
      diffHunk: `@@ -0,0 +1,18 @@
+import { computeBackoffDelay } from './retryPolicy';
+
+describe('computeBackoffDelay', () => {
+  it('caps jittered delay strictly at maxDelayMs', () => {
+    for (let i = 0; i < 50; i++) {
+      const ms = computeBackoffDelay(8, {
+        baseDelayMs: 500,
+        maxDelayMs: 30_000,
+        jitterFactor: 0.25,
+      });
+      expect(ms).toBeLessThanOrEqual(30_000);
+    }
+  });
+});`,
    },
    {
      path: 'libs/payments-api/src/webhooks/handler.ts',
      status: 'M',
      additions: 7,
      deletions: 2,
      diffHunk: `@@ -64,8 +64,13 @@ export async function handleWebhookEvent(req: WebhookRequest) {
   const signatureOk = verifySignature(req.rawBody, req.headers['x-sig']);
   if (!signatureOk) {
-    return { status: 401, retryable: false };
+    logger.warn({ eventId: req.eventId }, 'Invalid webhook signature');
+    return { status: 401, retryable: false };
   }
-  return dispatchWithRetry(req.payload);
+  return dispatchWithRetry(req.payload, {
+    baseDelayMs: 500,
+    maxDelayMs: 30_000,
+    jitterFactor: 0.2,
+  });
 }`,
    },
    {
      path: '.env.local',
      status: '??',
      localKeepOut: true,
      additions: 4,
      deletions: 0,
      diffHunk: `@@ -0,0 +1,4 @@
+ROBOHYDRA_PORT=3001
+LOCAL_APP_VERSION=2.19.0-local
+JIRA_MOCK_MODE=true
+DEBUG_NX_CACHE=1`,
    },
    {
      path: 'scripts/local-sandbox.override.json',
      status: 'M',
      localKeepOut: true,
      additions: 2,
      deletions: 1,
      diffHunk: `@@ -2,4 +2,5 @@
 {
-  "scenario": "happy_path"
+  "scenario": "3ds_challenge",
+  "latencyMs": 180
 }`,
    },
  ],
  branches: [
    {
      name: 'feat/ENG-241-webhook-retry',
      state: 'not_pushed',
      updatedAt: hoursAgo(0.5),
      ticketKey: 'ENG-241',
    },
    {
      name: 'fix/ENG-238-oauth-refresh-lock',
      state: 'to_push',
      updatedAt: hoursAgo(3),
      ticketKey: 'ENG-238',
    },
    {
      name: 'feat/ENG-246-invoice-filters',
      state: 'pushed',
      updatedAt: daysAgo(1),
      ticketKey: 'ENG-246',
    },
    {
      name: 'feat/ENG-229-csv-reconciliation',
      state: 'merged',
      updatedAt: daysAgo(3),
      ticketKey: 'ENG-229',
    },
  ],
  localAppVersion: '2.19.0-local',
  localAppRunning: false,
  jobs: [
    {
      id: 'job-seed-1',
      title: 'jest · payments-api',
      command: 'npx jest libs/payments-api/src/webhooks/retryPolicy.spec.ts',
      status: 'passed',
      startedAt: hoursAgo(0.4),
      durationLabel: '4.2s',
      output: [
        '$ npx jest libs/payments-api/src/webhooks/retryPolicy.spec.ts',
        'PASS libs/payments-api/src/webhooks/retryPolicy.spec.ts',
        '  WebhookRetryPolicy',
        '    ✓ computes capped exponential delay with jitter (3 ms)',
        '    ✓ skips retry on 4xx permanent client errors (1 ms)',
        '    ✓ stops after maxAttempts = 5 (2 ms)',
        '',
        'Test Suites: 1 passed, 1 total',
        'Tests:       3 passed, 3 total',
        'Time:        4.21 s',
      ],
    },
    {
      id: 'job-seed-2',
      title: 'typecheck · payments-api',
      command: 'npm run typecheck --workspace=payments-api',
      status: 'passed',
      startedAt: hoursAgo(1.2),
      durationLabel: '6.8s',
      output: [
        '$ npm run typecheck --workspace=payments-api',
        '> tsc --noEmit -p libs/payments-api/tsconfig.json',
        'Found 0 errors.',
      ],
    },
  ],
  affectedLibraries: [
    {
      name: 'payments-api',
      filesChanged: 5,
      baseBranch: 'release/2.19',
      nxCacheHit: false,
      targets: { typecheck: 'passed', lint: 'passed', jest: 'failed', build: 'passed' },
    },
    {
      name: 'checkout-ui',
      filesChanged: 3,
      baseBranch: 'release/2.19',
      nxCacheHit: false,
      targets: { typecheck: 'passed', lint: 'passed', jest: 'failed', build: 'passed' },
    },
    {
      name: 'shared-utils',
      filesChanged: 2,
      baseBranch: 'release/2.19',
      nxCacheHit: true,
      targets: { typecheck: 'passed', lint: 'passed', jest: 'passed', build: 'passed' },
    },
  ],
  roboHydra: {
    running: true,
    port: 3001,
    scenario: '3ds_challenge',
    routes: [
      {
        id: 'rh-1',
        method: 'POST',
        path: '/api/payments/authorize',
        statusCode: 202,
        delayMs: 280,
        enabled: true,
      },
      {
        id: 'rh-2',
        method: 'POST',
        path: '/api/payments/3ds/verify',
        statusCode: 200,
        delayMs: 420,
        enabled: true,
      },
      {
        id: 'rh-3',
        method: 'GET',
        path: '/api/checkout/session',
        statusCode: 200,
        delayMs: 120,
        enabled: true,
      },
      {
        id: 'rh-4',
        method: 'GET',
        path: '/api/invoices',
        statusCode: 200,
        delayMs: 180,
        enabled: true,
      },
      {
        id: 'rh-5',
        method: 'POST',
        path: '/api/refunds',
        statusCode: 403,
        delayMs: 150,
        enabled: false,
      },
    ],
  },
  failingJestSpecs: [
    {
      id: 'jest-fail-1',
      library: 'payments-api',
      filePath: 'libs/payments-api/src/webhooks/retryPolicy.spec.ts',
      testName: 'caps backoff delay at 30s when jitter exceeds max cap',
      line: 48,
      errorSnippet:
        'Expected: <= 30000\nReceived: 31420\n  at Object.<anonymous> (libs/payments-api/src/webhooks/retryPolicy.spec.ts:48:24)',
    },
    {
      id: 'jest-fail-2',
      library: 'checkout-ui',
      filePath: 'libs/checkout-ui/src/tables/InvoiceTable.spec.tsx',
      testName: 'restores URL filter query params after clicking Reset filters',
      line: 92,
      errorSnippet:
        'TestingLibraryElementError: Unable to find role="status" with text /All filters cleared/\n  at libs/checkout-ui/src/tables/InvoiceTable.spec.tsx:92:18',
    },
  ],
  coverageByLibrary: {
    'payments-api': {
      library: 'payments-api',
      coveragePct: 81.4,
      updatedAt: hoursAgo(0.6),
      topUncovered: [
        { path: 'libs/payments-api/src/webhooks/handler.ts', uncoveredLines: 38, coveragePct: 62 },
        { path: 'libs/payments-api/src/sepa/debitReconciler.ts', uncoveredLines: 29, coveragePct: 71 },
        { path: 'libs/payments-api/src/refunds/auditLogger.ts', uncoveredLines: 21, coveragePct: 74 },
        { path: 'libs/payments-api/src/webhooks/retryPolicy.ts', uncoveredLines: 14, coveragePct: 85 },
        { path: 'libs/payments-api/src/clients/stripeClient.ts', uncoveredLines: 11, coveragePct: 88 },
      ],
    },
    'checkout-ui': {
      library: 'checkout-ui',
      coveragePct: 74.8,
      updatedAt: hoursAgo(2.1),
      topUncovered: [
        { path: 'libs/checkout-ui/src/tables/InvoiceTable.tsx', uncoveredLines: 44, coveragePct: 58 },
        { path: 'libs/checkout-ui/src/forms/CardElementWrapper.tsx', uncoveredLines: 31, coveragePct: 66 },
        { path: 'libs/checkout-ui/src/hooks/useKeyboardNav.ts', uncoveredLines: 19, coveragePct: 72 },
        { path: 'libs/checkout-ui/src/modals/RefundModal.tsx', uncoveredLines: 15, coveragePct: 79 },
        { path: 'libs/checkout-ui/src/utils/currencyFormat.ts', uncoveredLines: 8, coveragePct: 91 },
      ],
    },
    'auth-core': {
      library: 'auth-core',
      coveragePct: 91.2,
      updatedAt: hoursAgo(1.5),
      topUncovered: [
        { path: 'libs/auth-core/src/oauth/tokenManager.ts', uncoveredLines: 16, coveragePct: 84 },
        { path: 'libs/auth-core/src/session/cookieStore.ts', uncoveredLines: 12, coveragePct: 87 },
        { path: 'libs/auth-core/src/rbac/policyEvaluator.ts', uncoveredLines: 9, coveragePct: 90 },
        { path: 'libs/auth-core/src/crypto/jwksCache.ts', uncoveredLines: 6, coveragePct: 93 },
        { path: 'libs/auth-core/src/middleware/requireAuth.ts', uncoveredLines: 4, coveragePct: 96 },
      ],
    },
    'billing-worker': {
      library: 'billing-worker',
      coveragePct: 78.6,
      updatedAt: hoursAgo(4),
      topUncovered: [
        { path: 'libs/billing-worker/src/export/csvStreamer.ts', uncoveredLines: 34, coveragePct: 64 },
        { path: 'libs/billing-worker/src/tax/vatCalculator.ts', uncoveredLines: 22, coveragePct: 73 },
        { path: 'libs/billing-worker/src/jobs/nightlySync.ts', uncoveredLines: 18, coveragePct: 77 },
        { path: 'libs/billing-worker/src/queue/deadLetter.ts', uncoveredLines: 13, coveragePct: 82 },
        { path: 'libs/billing-worker/src/pdf/invoiceRenderer.ts', uncoveredLines: 10, coveragePct: 86 },
      ],
    },
    'shared-utils': {
      library: 'shared-utils',
      coveragePct: 94.5,
      updatedAt: hoursAgo(3),
      topUncovered: [
        { path: 'libs/shared-utils/src/date/businessDays.ts', uncoveredLines: 9, coveragePct: 89 },
        { path: 'libs/shared-utils/src/http/retryFetch.ts', uncoveredLines: 7, coveragePct: 92 },
        { path: 'libs/shared-utils/src/format/ibanMask.ts', uncoveredLines: 5, coveragePct: 94 },
        { path: 'libs/shared-utils/src/env/parseFlags.ts', uncoveredLines: 4, coveragePct: 95 },
        { path: 'libs/shared-utils/src/text/slugify.ts', uncoveredLines: 2, coveragePct: 98 },
      ],
    },
  },
};

export const INITIAL_AFFECTED_LIBRARIES: AffectedLibrary[] = INITIAL_WORK_STATE.affectedLibraries!;
export const INITIAL_COVERAGE_BY_LIBRARY: Record<string, LibraryCoverage> =
  INITIAL_WORK_STATE.coverageByLibrary!;
export const INITIAL_ROBOHYDRA_STATE: RoboHydraState = INITIAL_WORK_STATE.roboHydra!;
export const INITIAL_FAILING_JEST_SPECS: FailingJestSpec[] = INITIAL_WORK_STATE.failingJestSpecs!;

export const ROBOHYDRA_SCENARIO_ROUTES: Record<RoboHydraScenarioId, RoboHydraRouteOverride[]> = {
  happy_path: [
    { id: 'rh-1', method: 'POST', path: '/api/payments/authorize', statusCode: 200, delayMs: 120, enabled: true },
    { id: 'rh-2', method: 'POST', path: '/api/payments/3ds/verify', statusCode: 200, delayMs: 90, enabled: true },
    { id: 'rh-3', method: 'GET', path: '/api/checkout/session', statusCode: 200, delayMs: 80, enabled: true },
    { id: 'rh-4', method: 'GET', path: '/api/invoices', statusCode: 200, delayMs: 110, enabled: true },
    { id: 'rh-5', method: 'POST', path: '/api/refunds', statusCode: 200, delayMs: 140, enabled: true },
  ],
  '3ds_challenge': INITIAL_ROBOHYDRA_STATE.routes,
  gateway_500: [
    { id: 'rh-1', method: 'POST', path: '/api/payments/authorize', statusCode: 500, delayMs: 350, enabled: true },
    { id: 'rh-2', method: 'POST', path: '/api/payments/3ds/verify', statusCode: 504, delayMs: 1800, enabled: true },
    { id: 'rh-3', method: 'GET', path: '/api/checkout/session', statusCode: 200, delayMs: 120, enabled: true },
    { id: 'rh-4', method: 'GET', path: '/api/invoices', statusCode: 503, delayMs: 400, enabled: true },
    { id: 'rh-5', method: 'POST', path: '/api/refunds', statusCode: 500, delayMs: 300, enabled: true },
  ],
  empty_state: [
    { id: 'rh-1', method: 'POST', path: '/api/payments/authorize', statusCode: 200, delayMs: 100, enabled: true },
    { id: 'rh-2', method: 'POST', path: '/api/payments/3ds/verify', statusCode: 200, delayMs: 100, enabled: false },
    { id: 'rh-3', method: 'GET', path: '/api/checkout/session', statusCode: 204, delayMs: 80, enabled: true },
    { id: 'rh-4', method: 'GET', path: '/api/invoices', statusCode: 204, delayMs: 90, enabled: true },
    { id: 'rh-5', method: 'POST', path: '/api/refunds', statusCode: 204, delayMs: 90, enabled: false },
  ],
  slow_network: [
    { id: 'rh-1', method: 'POST', path: '/api/payments/authorize', statusCode: 200, delayMs: 2400, enabled: true },
    { id: 'rh-2', method: 'POST', path: '/api/payments/3ds/verify', statusCode: 200, delayMs: 2200, enabled: true },
    { id: 'rh-3', method: 'GET', path: '/api/checkout/session', statusCode: 200, delayMs: 1900, enabled: true },
    { id: 'rh-4', method: 'GET', path: '/api/invoices', statusCode: 200, delayMs: 2600, enabled: true },
    { id: 'rh-5', method: 'POST', path: '/api/refunds', statusCode: 200, delayMs: 2100, enabled: true },
  ],
};

export const INITIAL_AGENT_SESSIONS: AgentWorktreeSession[] = [
  {
    id: 'ws-1',
    provider: 'claude',
    model: 'Claude Sonnet 4.6',
    title: 'ENG-241 · Exponential backoff + jitter cap',
    ticketKey: 'ENG-241',
    branch: 'feat/ENG-241-webhook-retry',
    nxScope: ['payments-api', 'shared-utils'],
    status: 'editing',
    updatedAt: hoursAgo(0.15),
  },
  {
    id: 'ws-2',
    provider: 'opencode',
    model: 'GPT-5 Codex',
    title: 'PR #415 · Audit idempotency header review',
    prNumber: 415,
    branch: 'feat/ENG-249-refund-audit-header',
    nxScope: ['payments-api'],
    status: 'reviewing',
    updatedAt: hoursAgo(0.5),
  },
  {
    id: 'ws-3',
    provider: 'opencode',
    model: 'Claude Sonnet (OpenCode)',
    title: 'ENG-246 · Jest tests for InvoiceTable filters',
    ticketKey: 'ENG-246',
    branch: 'feat/ENG-246-invoice-filters',
    nxScope: ['checkout-ui'],
    status: 'waiting',
    updatedAt: hoursAgo(1.4),
  },
];

export const INITIAL_COMMANDS: DevCommandItem[] = [
  {
    id: 'cmd-build-lib',
    name: 'Build library',
    description: 'Compile TypeScript ESM bundle and declarations for a target library.',
    family: 'build',
    commandTemplate: 'pnpm --filter {{library}} build',
    fields: ['library'],
    defaultValues: { library: 'payments-api' },
    pinned: true,
    lastRunStatus: 'passed',
    lastRunAt: hoursAgo(0.8),
  },
  {
    id: 'cmd-typecheck-lib',
    name: 'Typecheck workspace',
    description: 'Run strict tsc --noEmit verification on the selected library.',
    family: 'build',
    commandTemplate: 'pnpm --filter {{library}} typecheck',
    fields: ['library'],
    defaultValues: { library: 'payments-api' },
    pinned: false,
    lastRunStatus: 'passed',
    lastRunAt: hoursAgo(1.2),
  },
  {
    id: 'cmd-jest-file',
    name: 'Run Jest unit tests',
    description: 'Execute Jest suite on a library or a specific test file.',
    family: 'test',
    commandTemplate: 'pnpm --filter {{library}} test {{testFile}}',
    fields: ['library', 'testFile'],
    defaultValues: {
      library: 'payments-api',
      testFile: 'src/webhooks/retryPolicy.spec.ts',
    },
    pinned: true,
    lastRunStatus: 'passed',
    lastRunAt: hoursAgo(0.4),
  },
  {
    id: 'cmd-local-e2e',
    name: 'Local integration test',
    description: 'Run local integration test harness against local fixtures.',
    family: 'test',
    commandTemplate: 'pnpm --filter {{library}} test:local {{testFile}}',
    fields: ['library', 'testFile'],
    defaultValues: { library: 'checkout-ui', testFile: '' },
    pinned: false,
    lastRunStatus: 'failed',
    lastRunAt: hoursAgo(3.5),
  },
  {
    id: 'cmd-run-local',
    name: 'Run app locally',
    description: 'Boot local dev server with a specific build version tag.',
    family: 'run',
    commandTemplate: 'pnpm dev:local --version={{version}}',
    fields: ['version'],
    defaultValues: { version: '2.19.0-local' },
    pinned: true,
    lastRunStatus: 'running',
    lastRunAt: hoursAgo(0.1),
  },
  {
    id: 'cmd-run-storybook',
    name: 'Start UI sandbox',
    description: 'Launch component preview server for a frontend library.',
    family: 'run',
    commandTemplate: 'pnpm --filter {{library}} storybook',
    fields: ['library'],
    defaultValues: { library: 'checkout-ui' },
    pinned: false,
    lastRunStatus: 'passed',
    lastRunAt: daysAgo(1),
  },
  {
    id: 'cmd-git-rebase',
    name: 'Rebase onto release branch',
    description: 'Fetch origin and rebase the current branch onto the chosen base branch.',
    family: 'git',
    commandTemplate: 'git fetch origin && git rebase origin/{{branch}}',
    fields: ['branch'],
    defaultValues: { branch: 'release/2.19' },
    pinned: true,
    lastRunStatus: 'passed',
    lastRunAt: hoursAgo(2),
  },
  {
    id: 'cmd-git-push',
    name: 'Push current branch',
    description: 'Push local commits and set upstream tracking on origin.',
    family: 'git',
    commandTemplate: 'git push -u origin {{branch}}',
    fields: ['branch'],
    defaultValues: { branch: 'feat/ENG-241-webhook-retry' },
    pinned: false,
    lastRunStatus: 'passed',
    lastRunAt: hoursAgo(5),
  },
  {
    id: 'cmd-clean-cache',
    name: 'Clean build & test caches',
    description: 'Remove dist, .turbo, and Jest cache folders for a library.',
    family: 'clean',
    commandTemplate: 'pnpm --filter {{library}} clean && rm -rf .turbo',
    fields: ['library'],
    defaultValues: { library: 'payments-api' },
    pinned: false,
    lastRunStatus: 'passed',
    lastRunAt: daysAgo(2),
  },
  {
    id: 'cmd-clean-deps',
    name: 'Reset node_modules',
    description: 'Reinstall locked workspace dependencies cleanly.',
    family: 'clean',
    commandTemplate: 'rm -rf node_modules && pnpm install --frozen-lockfile',
    fields: [],
    pinned: false,
  },
  {
    id: 'cmd-release-dry',
    name: 'Dry-run release candidate',
    description: 'Validate changelog, package versions, and release notes without publishing.',
    family: 'release',
    commandTemplate: 'pnpm release:dry --version={{version}} --branch={{branch}}',
    fields: ['version', 'branch'],
    defaultValues: { version: '2.19.1-rc1', branch: 'release/2.19' },
    pinned: false,
    lastRunStatus: 'passed',
    lastRunAt: daysAgo(1),
  },
  {
    id: 'cmd-release-tag',
    name: 'Tag & verify release bundle',
    description: 'Verify build artifacts and prepare annotated Git tag for deployment.',
    family: 'release',
    commandTemplate: 'pnpm release:verify --version={{version}}',
    fields: ['version'],
    defaultValues: { version: '2.19.1' },
    pinned: false,
  },
];

export const INITIAL_NOTES: NoteFile[] = [
  {
    id: 'note-handoff-241',
    kind: 'handoff',
    filename: 'handoff-ENG-241.md',
    title: 'ENG-241 · Stripe webhook exponential backoff',
    date: '2026-12-31',
    ticketKey: 'ENG-241',
    branch: 'feat/ENG-241-webhook-retry',
    targetBranch: 'release/2.19',
    commitCommands: `git add libs/payments-api/src/webhooks/retryPolicy.ts libs/payments-api/src/webhooks/retryPolicy.spec.ts libs/payments-api/src/webhooks/handler.ts
git commit -m "feat(ENG-241): add capped exponential backoff for Stripe webhooks"
git push -u origin feat/ENG-241-webhook-retry`,
    prTitle: 'feat(ENG-241): add exponential backoff retry policy on Stripe webhooks',
    prDescription: `## Context
Resolves ENG-241. Transient 5xx responses from the billing webhook consumer previously failed immediately.

## Changes
- Added \`WebhookRetryPolicy\` with capped exponential backoff + jitter (max 5 attempts)
- Skipped retries for permanent 4xx errors
- Added unit tests in \`retryPolicy.spec.ts\`

## Verification
- Ran \`jest\` and \`typecheck\` on \`payments-api\``,
    content: `# Hand-off · ENG-241

## Current state
- Retry policy implemented in \`libs/payments-api/src/webhooks/retryPolicy.ts\`
- Unit tests passing locally (3/3)
- Local \`.env.local\` kept out of commit

## Remaining before PR
- Double-check idempotency table index under high concurrency
- Push branch \`feat/ENG-241-webhook-retry\` and open PR against \`release/2.19\``,
  },
  {
    id: 'note-handoff-238',
    kind: 'handoff',
    filename: 'handoff-ENG-238.md',
    title: 'ENG-238 · OAuth refresh single-flight lock',
    date: '2026-12-30',
    ticketKey: 'ENG-238',
    branch: 'fix/ENG-238-oauth-refresh-lock',
    targetBranch: 'release/2.19',
    commitCommands: `git add libs/auth-core/src/tokenManager.ts
git commit -m "fix(ENG-238): serialize concurrent OAuth token refresh calls"
git push origin fix/ENG-238-oauth-refresh-lock`,
    prTitle: 'fix(ENG-238): serialize OAuth refresh calls with single-flight lock',
    prDescription: `## Context
Fixes ENG-238 where parallel expired API calls invalidated each other's refresh token.

## Changes
- Added in-flight promise deduplication in \`TokenManager.refresh()\`
- Added concurrent 401 replay test`,
    content: `# Hand-off · ENG-238

- PR #412 is open against \`release/2.19\`
- 2 approvals received; minor commit ready to push for lint tweak`,
  },
  {
    id: 'note-daily-2026-12-31',
    kind: 'daily',
    filename: 'daily-2026-12-31.md',
    title: 'Daily note · 2026-12-31',
    date: '2026-12-31',
    content: `Yesterday:
- Merged ENG-229 CSV reconciliation export
- Opened PR #412 for ENG-238 OAuth refresh lock

Today:
- Finish ENG-241 Stripe webhook exponential backoff + unit tests
- Review PR #415 (idempotency audit header)

Blockers:
- Waiting on staging webhook secret rotation from Infra`,
  },
  {
    id: 'note-daily-2026-12-30',
    kind: 'daily',
    filename: 'daily-2026-12-30.md',
    title: 'Daily note · 2026-12-30',
    date: '2026-12-30',
    content: `Yesterday:
- Finished ENG-229 staging validation

Today:
- Finalize ENG-238 OAuth refresh lock and open PR #412
- Kick off ENG-241 webhook retry spike

Blockers:
- None`,
  },
];

export const INITIAL_AGENT_RULES_KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: 'kb-agent-claude-md',
    kind: 'agent_rules',
    category: 'agent_rules',
    title: 'CLAUDE.md — React + Nx Boundaries & Hooks Rules',
    space: 'Repo root · CLAUDE.md',
    tags: ['claude-code', 'nx', 'react', 'checkout-ui', 'payments-api'],
    pinned: true,
    updatedAt: hoursAgo(1.5),
    content: `# CLAUDE.md — Monorepo Engineering Rules

## Nx Module Boundaries
- Never import directly across \`libs/*\` internal paths — always use the barrel \`index.ts\` alias (\`@org/shared-utils\`, \`@org/checkout-ui\`).
- Run \`nx affected -t typecheck,lint,test --base=origin/release/2.19\` before proposing final diff.

## React & State Conventions
- Prefer derived values over syncing state inside \`useEffect\`.
- Always provide accessible \`aria-label\` on icon-only controls and keep query filters synchronized with URL search params.`,
  },
  {
    id: 'kb-agent-agents-md',
    kind: 'agent_rules',
    category: 'agent_rules',
    title: 'AGENTS.md — Jest Testing & RoboHydra Mock Rules',
    space: 'Repo root · AGENTS.md',
    tags: ['opencode', 'claude-code', 'jest', 'robohydra'],
    pinned: true,
    updatedAt: hoursAgo(4),
    content: `# AGENTS.md — Verification & Mocking Playbook

## Jest Standards
- Use React Testing Library queries by accessible role (\`getByRole\`, \`findByRole\`) rather than test IDs.
- Keep unit tests deterministic: mock timers with \`jest.useFakeTimers()\` and restore them in \`afterEach\`.

## RoboHydra Scenarios
- Every new API error state (403, 500, 504, 3DS challenge) must include a matching RoboHydra head under \`mocks/robohydra/plugins/payments/\`.
- Keep realistic latency delays (\`100–350ms\`) in default scenarios and separate slow-network presets.`,
  },
];

export const INITIAL_KNOWLEDGE: KnowledgeEntry[] = [
  ...INITIAL_AGENT_RULES_KNOWLEDGE,
  {
    id: 'kb-confluence-webhooks',
    kind: 'confluence',
    category: 'architecture',
    title: 'Architecture des Webhooks & Politique de Retry',
    url: 'https://team.atlassian.net/wiki/spaces/ENG/pages/482910/Webhooks-Retry',
    space: 'ENG · Confluence',
    tags: ['payments-api', 'stripe', 'idempotency'],
    pinned: true,
    updatedAt: hoursAgo(3),
    content: `# Architecture Webhooks & Retry

## Principes clés
- Tout événement entrant Stripe est enregistré dans \`webhook_events\` avec sa clé d'idempotence avant traitement.
- Les erreurs HTTP 5xx déclenchent un retry exponentiel plafonné (max 5 tentatives avec jitter).
- Les erreurs 4xx permanentes passent directement en Dead Letter Queue pour analyse.

## Points d'attention en production
- Ne jamais bloquer le handler HTTP : pousser le payload vérifié vers le worker asynchrone.
- Vérifier la rotation du \`STRIPE_WEBHOOK_SECRET\` avant chaque mise en prod release.`,
  },
  {
    id: 'kb-runbook-oauth',
    kind: 'wiki',
    category: 'runbook',
    title: 'Runbook · Rotation tokens OAuth & lock multi-requêtes',
    url: 'https://team.atlassian.net/wiki/spaces/OPS/pages/512044/OAuth-Runbook',
    space: 'OPS · Wiki',
    tags: ['auth-core', 'oauth', 'incident'],
    pinned: true,
    updatedAt: daysAgo(1),
    content: `# Runbook OAuth Token Refresh

## Symptôme connu
Plusieurs appels API simultanés expirent en même temps et renvoient 401, invalidant le refresh token en cascade.

## Vérifications rapides
- Contrôler les logs \`TokenManager.refresh\` dans Kibana/Grafana.
- S'assurer que le mutex single-flight est actif sur \`auth-core >= 2.19\`.

## Commande de diagnostic
\`\`\`bash
pnpm --filter auth-core test src/oauth/tokenManager.spec.ts
\`\`\``,
  },
  {
    id: 'kb-confluence-release',
    kind: 'confluence',
    category: 'confluence',
    title: 'Checklist de Release & Branches release/2.x',
    url: 'https://team.atlassian.net/wiki/spaces/ENG/pages/390112/Release-Process',
    space: 'ENG · Confluence',
    tags: ['release', 'git', 'ci'],
    pinned: false,
    updatedAt: daysAgo(2),
    content: `# Processus de Release 2.x

## Étapes obligatoires
- Couper les branches de feature depuis la branche \`release/2.19\` active.
- Vérifier que \`jest\`, \`typecheck\`, \`lint\` et \`build\` passent sur toutes les librairies affectées.
- Obtenir au moins 2 approbations sur Bitbucket avant merge.
- Mettre à jour les notes de release dans Confluence avant le tag final.`,
  },
  {
    id: 'kb-link-swagger',
    kind: 'link',
    category: 'api',
    title: 'Swagger / OpenAPI — Payments & Billing (DEV)',
    url: 'https://api-dev.internal.example/docs/openapi',
    space: 'API Docs',
    tags: ['openapi', 'payments-api', 'dev'],
    pinned: true,
    updatedAt: hoursAgo(6),
    content:
      'Documentation interactive des endpoints Payments, Refunds et Invoices sur l’environnement DEV. Utile pour tester les headers X-Idempotency-Key.',
  },
  {
    id: 'kb-link-confluence-onboarding',
    kind: 'link',
    category: 'onboarding',
    title: 'Guide d’installation locale & variables d’environnement',
    url: 'https://team.atlassian.net/wiki/spaces/ENG/pages/102400/Local-Setup',
    space: 'ENG · Confluence',
    tags: ['onboarding', 'setup', 'docker'],
    pinned: false,
    updatedAt: daysAgo(5),
    content:
      'Étapes complètes pour démarrer le monorepo localement (Node 22, pnpm, Postgres Docker et certificats locaux).',
  },
  {
    id: 'kb-link-grafana',
    kind: 'link',
    category: 'links',
    title: 'Dashboard Grafana — Latence & Erreurs 5xx Payments',
    url: 'https://grafana.internal.example/d/payments-overview',
    space: 'Observabilité',
    tags: ['monitoring', 'grafana', 'prod'],
    pinned: false,
    updatedAt: daysAgo(4),
    content:
      'Tableau de bord temps réel pour suivre le taux de retry webhook, les délais de file SQS et la latence P95.',
  },
];

export const INITIAL_E2E_SPECS: E2ETestSpec[] = [
  {
    id: 'e2e-checkout-3ds-retry',
    name: '3DS Challenge & Webhook Retry Banner',
    project: 'checkout-e2e',
    filePath: 'apps/checkout-e2e/src/e2e/3ds-retry.spec.ts',
    ticketKey: 'ENG-241',
    roboHydraScenario: '3ds_challenge',
    tags: ['critical', 'checkout', '3ds'],
    status: 'failed',
    durationMs: 4820,
    lastRunAt: hoursAgo(0.4),
    errorSnippet:
      'Error: expect(locator).toBeVisible() — Timed out 3000ms waiting for [data-testid="retry-banner"] after 3DS challenge timeout',
    steps: [
      { id: 's1', label: 'Load RoboHydra scenario: 3ds_challenge', status: 'passed', durationMs: 140 },
      { id: 's2', label: 'Navigate to /checkout and fill test card', status: 'passed', durationMs: 890 },
      { id: 's3', label: 'Complete 3DS iframe challenge modal', status: 'passed', durationMs: 1620 },
      { id: 's4', label: 'Assert retry banner & idempotency badge visible', status: 'failed', durationMs: 2170 },
    ],
    code: `import { test, expect } from '@playwright/test';

test('3DS challenge displays retry banner on transient timeout', async ({ page, request }) => {
  await request.post('http://localhost:3001/robohydra-admin/scenario', {
    data: { scenario: '3ds_challenge' },
  });

  await page.goto('/checkout?order=ORD-9021');
  await page.getByTestId('pay-submit').click();
  await page.frameLocator('#three-ds-frame').getByRole('button', { name: 'Authorize' }).click();

  await expect(page.getByTestId('retry-banner')).toBeVisible();
  await expect(page.getByTestId('payment-status')).toHaveText('Retrying securely');
});`,
    lastLog: [
      '$ npx nx e2e checkout-e2e --spec=src/e2e/3ds-retry.spec.ts --project=chromium',
      '  ✓ [robohydra] active scenario switched to 3ds_challenge (140ms)',
      '  ✓ [chromium] navigate /checkout & submit card (890ms)',
      '  ✓ [chromium] 3DS challenge iframe authorized (1620ms)',
      '  ✕ [chromium] expect(getByTestId("retry-banner")).toBeVisible() failed after 3000ms',
    ],
  },
  {
    id: 'e2e-checkout-happy-path',
    name: 'Checkout Happy Path & Receipt Download',
    project: 'checkout-e2e',
    filePath: 'apps/checkout-e2e/src/e2e/checkout-happy-path.spec.ts',
    ticketKey: 'ENG-241',
    roboHydraScenario: 'happy_path',
    tags: ['smoke', 'checkout'],
    status: 'passed',
    durationMs: 3140,
    lastRunAt: hoursAgo(0.8),
    steps: [
      { id: 's1', label: 'Load RoboHydra scenario: happy_path', status: 'passed', durationMs: 110 },
      { id: 's2', label: 'Submit payment with SEPA / Visa card', status: 'passed', durationMs: 1250 },
      { id: 's3', label: 'Verify confirmation receipt & invoice number', status: 'passed', durationMs: 1780 },
    ],
    code: `import { test, expect } from '@playwright/test';

test('completes checkout and renders confirmation receipt', async ({ page }) => {
  await page.goto('/checkout?order=ORD-9022');
  await page.getByTestId('pay-submit').click();

  await expect(page.getByTestId('receipt-card')).toBeVisible();
  await expect(page.getByTestId('receipt-total')).toContainText('149,00 €');
});`,
    lastLog: [
      '$ npx nx e2e checkout-e2e --spec=src/e2e/checkout-happy-path.spec.ts --project=chromium',
      '  ✓ [robohydra] active scenario: happy_path',
      '  ✓ 1 passed (3.1s)',
    ],
  },
  {
    id: 'e2e-gateway-500-fallback',
    name: 'Gateway 500 Graceful Error & Recovery CTA',
    project: 'payments-e2e',
    filePath: 'apps/payments-e2e/src/e2e/gateway-500.spec.ts',
    ticketKey: 'ENG-238',
    roboHydraScenario: 'gateway_500',
    tags: ['resilience', 'payments'],
    status: 'passed',
    durationMs: 2680,
    lastRunAt: hoursAgo(2.2),
    steps: [
      { id: 's1', label: 'Load RoboHydra scenario: gateway_500', status: 'passed', durationMs: 125 },
      { id: 's2', label: 'Trigger payment authorization POST /v2/payments', status: 'passed', durationMs: 920 },
      { id: 's3', label: 'Verify non-blocking error banner and safe retry button', status: 'passed', durationMs: 1635 },
    ],
    code: `import { test, expect } from '@playwright/test';

test('shows recoverable alert when gateway returns 500', async ({ page, request }) => {
  await request.post('http://localhost:3001/robohydra-admin/scenario', {
    data: { scenario: 'gateway_500' },
  });

  await page.goto('/checkout?order=ORD-9023');
  await page.getByTestId('pay-submit').click();

  await expect(page.getByRole('alert')).toContainText('temporarily unavailable');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeEnabled();
});`,
    lastLog: [
      '$ npx nx e2e payments-e2e --spec=src/e2e/gateway-500.spec.ts --project=chromium',
      '  ✓ [robohydra] active scenario: gateway_500',
      '  ✓ 1 passed (2.7s)',
    ],
  },
  {
    id: 'e2e-invoices-empty-state',
    name: 'Invoice Filters & Empty State UX',
    project: 'portal-e2e',
    filePath: 'apps/portal-e2e/src/e2e/invoice-filters.spec.ts',
    ticketKey: 'ENG-246',
    roboHydraScenario: 'empty_state',
    tags: ['regression', 'portal'],
    status: 'idle',
    durationMs: 0,
    steps: [
      { id: 's1', label: 'Load RoboHydra scenario: empty_state', status: 'pending', durationMs: 0 },
      { id: 's2', label: 'Apply date & status filter on /invoices', status: 'pending', durationMs: 0 },
      { id: 's3', label: 'Verify empty state message & reset filters button', status: 'pending', durationMs: 0 },
    ],
    code: `import { test, expect } from '@playwright/test';

test('renders empty state when no invoices match filters', async ({ page, request }) => {
  await request.post('http://localhost:3001/robohydra-admin/scenario', {
    data: { scenario: 'empty_state' },
  });

  await page.goto('/invoices');
  await page.getByLabel('Status').selectOption('overdue');
  await expect(page.getByTestId('invoices-empty')).toBeVisible();
});`,
    lastLog: ['$ npx nx e2e portal-e2e --spec=src/e2e/invoice-filters.spec.ts'],
  },
];
