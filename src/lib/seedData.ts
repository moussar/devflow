import type {
  BitbucketPR,
  DailyTask,
  JiraSprint,
  JiraTicket,
  NoteFile,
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
    ticketKey: 'ENG-238',
    url: 'https://bitbucket.org/workspace/auth-core/pull-requests/412',
    updatedAt: hoursAgo(4),
    checklist: {
      testsChecked: true,
      edgeCases: true,
      security: true,
      readability: true,
    },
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
    buildStatus: 'passing',
    commentsCount: 6,
    tasksCount: 3,
    tasksDone: 1,
    approvalsCount: 1,
    approvalsRequired: 10,
    waitingTooLong: true,
    ticketKey: 'ENG-246',
    url: 'https://bitbucket.org/workspace/checkout-ui/pull-requests/409',
    updatedAt: daysAgo(4),
    checklist: {
      testsChecked: true,
      edgeCases: false,
      security: true,
      readability: true,
    },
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
    { path: 'libs/payments-api/src/webhooks/retryPolicy.ts', status: 'M' },
    { path: 'libs/payments-api/src/webhooks/retryPolicy.spec.ts', status: 'A' },
    { path: 'libs/payments-api/src/webhooks/handler.ts', status: 'M' },
    { path: '.env.local', status: '??', localKeepOut: true },
    { path: 'scripts/local-sandbox.override.json', status: 'M', localKeepOut: true },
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
};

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
