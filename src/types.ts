export type DesignVersion = 'v1' | 'v2' | 'v3';

export type ProPillar = 'focus' | 'delivery' | 'workbench' | 'library' | 'agents' | 'settings';

export type AgentProvider = 'claude' | 'opencode';

export interface AgentWorktreeSession {
  id: string;
  provider: AgentProvider;
  model: string;
  title: string;
  ticketKey?: string;
  prNumber?: number;
  branch: string;
  nxScope: string[];
  status: 'planning' | 'editing' | 'reviewing' | 'waiting' | 'done';
  updatedAt: string;
}

export interface ProjectProfile {
  id: string;
  name: string;
  repo: string;
  defaultRelease: string;
}

export type NavSection =
  | 'daily'
  | 'jira'
  | 'bitbucket'
  | 'work'
  | 'commands'
  | 'notes'
  | 'knowledge'
  | 'claude'
  | 'settings';

export type TicketStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type TicketPriority = 'critical' | 'high' | 'medium' | 'low';
export type TicketType = 'story' | 'bug' | 'task' | 'chore';

export interface JiraSprint {
  id: string;
  name: string;
  state: 'active' | 'future';
  endDate: string; // YYYY-MM-DD
  pastEndDate?: boolean;
}

export interface JiraTicket {
  id: string;
  key: string;
  title: string;
  status: TicketStatus;
  rawStatus?: string;
  priority: TicketPriority;
  type: TicketType;
  component: string;
  sprint: string;
  branch: string;
  url: string;
  assignee: string;
  updatedAt: string;
  doneAt?: string;
  loggedSecondsToday?: number;
  notes: string;
  source: 'local' | 'jira';
}

export type PRReviewStatus = 'pending' | 'approved' | 'changes_requested' | 'merged';
export type MyPRReviewState = 'to_review' | 'approved_by_me' | 'needs_work';
export type PRBuildStatus = 'passing' | 'failing' | 'running' | 'unknown';

export interface PRChecklist {
  testsChecked: boolean;
  edgeCases: boolean;
  security: boolean;
  readability: boolean;
}

export interface PRReviewComment {
  id: string;
  author: string;
  filePath: string;
  line: number;
  body: string;
  resolved: boolean;
  createdAt: string;
}

export interface BitbucketPR {
  id: string;
  number: number;
  repo: string;
  title: string;
  description?: string;
  author: string;
  role: 'reviewer' | 'author';
  sourceBranch: string;
  targetBranch: string;
  reviewStatus: PRReviewStatus;
  myReviewState?: MyPRReviewState;
  buildStatus: PRBuildStatus;
  commentsCount: number;
  tasksCount: number;
  tasksDone: number;
  approvalsCount: number;
  approvalsRequired: number;
  waitingTooLong?: boolean;
  newCommentsCount?: number;
  newApprovalsCount?: number;
  ticketKey?: string;
  url: string;
  updatedAt: string;
  checklist: PRChecklist;
  reviewComments?: PRReviewComment[];
  source: 'local' | 'bitbucket';
}

export interface DailyTask {
  id: string;
  title: string;
  done: boolean;
  linkedKey?: string;
  category: 'code' | 'review' | 'meeting' | 'ops';
  createdAt: string;
}

export interface StandupNotes {
  date: string;
  yesterday: string;
  today: string;
  blockers: string;
  fullText?: string;
}

export type GitBranchState = 'not_pushed' | 'to_push' | 'pushed' | 'merged';

export interface GitChangedFile {
  path: string;
  status: 'M' | 'A' | 'D' | '??';
  localKeepOut?: boolean;
  additions?: number;
  deletions?: number;
  diffHunk?: string;
}

export type E2ETestStatus = 'passed' | 'failed' | 'running' | 'idle';
export type E2EBrowser = 'chromium' | 'firefox' | 'webkit';
export type E2EEnvironment = 'local_robohydra' | 'dev' | 'staging';

export interface E2ETestStep {
  id: string;
  label: string;
  status: 'passed' | 'failed' | 'pending' | 'running';
  durationMs: number;
}

export interface E2ETestSpec {
  id: string;
  name: string;
  project: string;
  filePath: string;
  ticketKey?: string;
  roboHydraScenario: RoboHydraScenarioId;
  tags: string[];
  status: E2ETestStatus;
  durationMs: number;
  lastRunAt?: string;
  steps: E2ETestStep[];
  code: string;
  lastLog: string[];
  errorSnippet?: string;
}

export interface GitBranchItem {
  name: string;
  state: GitBranchState;
  updatedAt: string;
  ticketKey?: string;
}

export type WorkJobStatus = 'running' | 'passed' | 'failed' | 'stopped';

export interface WorkJob {
  id: string;
  title: string;
  command: string;
  status: WorkJobStatus;
  startedAt: string;
  durationLabel: string;
  output: string[];
}

export type NxTargetStatus = 'passed' | 'failed' | 'running';

export interface AffectedLibrary {
  name: string;
  filesChanged: number;
  baseBranch: string;
  nxCacheHit?: boolean;
  targets?: {
    typecheck: NxTargetStatus;
    lint: NxTargetStatus;
    jest: NxTargetStatus;
    build: NxTargetStatus;
  };
}

export type RoboHydraScenarioId =
  | 'happy_path'
  | '3ds_challenge'
  | 'gateway_500'
  | 'empty_state'
  | 'slow_network';

export interface RoboHydraRouteOverride {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  statusCode: number;
  delayMs: number;
  enabled: boolean;
}

export interface RoboHydraState {
  running: boolean;
  port: number;
  scenario: RoboHydraScenarioId;
  routes: RoboHydraRouteOverride[];
}

export interface FailingJestSpec {
  id: string;
  library: string;
  filePath: string;
  testName: string;
  line: number;
  errorSnippet: string;
}

export interface CoverageFileRow {
  path: string;
  uncoveredLines: number;
  coveragePct: number;
}

export interface LibraryCoverage {
  library: string;
  coveragePct: number;
  updatedAt: string;
  topUncovered: CoverageFileRow[];
}

export interface WorkState {
  currentBranch: string;
  lastUpdatedAt: string;
  changedFiles: GitChangedFile[];
  branches: GitBranchItem[];
  localAppVersion: string;
  localAppRunning: boolean;
  jobs: WorkJob[];
  affectedLibraries?: AffectedLibrary[];
  coverageByLibrary?: Record<string, LibraryCoverage>;
  roboHydra?: RoboHydraState;
  failingJestSpecs?: FailingJestSpec[];
}

export type CommandFamily = 'build' | 'test' | 'run' | 'git' | 'clean' | 'release';
export type CommandFieldKey = 'library' | 'testFile' | 'version' | 'branch';
export type CommandRunStatus = 'passed' | 'failed' | 'running';
export type CommandSource = 'preset' | 'user' | 'claude' | 'opencode';

export interface DevCommandItem {
  id: string;
  name: string;
  description: string;
  family: CommandFamily;
  commandTemplate: string;
  fields: CommandFieldKey[];
  defaultValues?: Partial<Record<CommandFieldKey, string>>;
  pinned: boolean;
  addedBy?: CommandSource;
  lastRunStatus?: CommandRunStatus;
  lastRunAt?: string;
}

export interface NoteFile {
  id: string;
  kind: 'handoff' | 'daily';
  filename: string;
  title: string;
  date: string;
  ticketKey?: string;
  branch?: string;
  targetBranch?: string;
  commitCommands?: string;
  prTitle?: string;
  prDescription?: string;
  content: string;
}

export type KnowledgeEntryKind = 'confluence' | 'wiki' | 'link' | 'agent_rules';
export type KnowledgeCategory =
  | 'architecture'
  | 'confluence'
  | 'runbook'
  | 'api'
  | 'onboarding'
  | 'links'
  | 'agent_rules';

export interface KnowledgeEntry {
  id: string;
  kind: KnowledgeEntryKind;
  category: KnowledgeCategory;
  title: string;
  url?: string;
  space?: string;
  tags: string[];
  content: string;
  pinned: boolean;
  updatedAt: string;
}

export type ClaudeMode = 'implement' | 'review' | 'debug' | 'tests' | 'pr_summary';

export interface ClaudePromptRecipe {
  id: string;
  title: string;
  mode: ClaudeMode;
  flags: string;
  prompt: string;
  createdAt: string;
}

export interface ClaudeSessionLog {
  id: string;
  provider?: AgentProvider;
  contextRef: string;
  mode: ClaudeMode;
  summary: string;
  command: string;
  createdAt: string;
}

export interface IntegrationStatus {
  jira: {
    configured: boolean;
    host: string | null;
  };
  bitbucket: {
    configured: boolean;
    workspace: string | null;
    reposCount: number;
  };
}

export interface ClaudeLaunchTarget {
  type:
    | 'ticket'
    | 'pr'
    | 'jest_failure'
    | 'coverage'
    | 'robohydra'
    | 'pr_comment'
    | 'git_conflict'
    | 'e2e_test';
  provider?: AgentProvider;
  ticket?: JiraTicket;
  pr?: BitbucketPR;
  mode?: ClaudeMode;
  nxLibs?: string[];
  roboHydraScenario?: string;
  failureSnippet?: string;
  targetFile?: string;
  customPrompt?: string;
}

export type ClaudePermissionMode = 'plan' | 'default' | 'acceptEdits';

export interface ClaudeCliStatus {
  available: boolean;
  version: string | null;
  workspaceDir: string;
  repos: string[];
}

export interface ClaudeConsoleEntry {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  tools?: string[];
  stderr?: string;
  contextRef?: string;
  durationMs?: number | null;
  costUsd?: number | null;
  createdAt: string;
}

export interface ToastItem {
  id: string;
  kind: 'success' | 'error';
  message: string;
}

export interface OpenPRDraft {
  sourceBranch: string;
  targetBranch: string;
  title: string;
  description: string;
  repo?: string;
  ticketKey?: string;
}

export interface PendingConfirmation {
  title: string;
  summaryLines: Array<{ label: string; value: string }>;
  onConfirm: () => void;
}
