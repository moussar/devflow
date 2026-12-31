export type NavSection =
  | 'daily'
  | 'jira'
  | 'bitbucket'
  | 'work'
  | 'notes'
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
  ticketKey?: string;
  url: string;
  updatedAt: string;
  checklist: PRChecklist;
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

export interface WorkState {
  currentBranch: string;
  lastUpdatedAt: string;
  changedFiles: GitChangedFile[];
  branches: GitBranchItem[];
  localAppVersion: string;
  localAppRunning: boolean;
  jobs: WorkJob[];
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
  type: 'ticket' | 'pr';
  ticket?: JiraTicket;
  pr?: BitbucketPR;
  mode?: ClaudeMode;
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
