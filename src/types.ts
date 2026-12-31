export type NavSection = 'daily' | 'jira' | 'bitbucket' | 'claude' | 'settings';

export type TicketStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type TicketPriority = 'critical' | 'high' | 'medium' | 'low';
export type TicketType = 'story' | 'bug' | 'task' | 'chore';

export interface JiraTicket {
  id: string;
  key: string;
  title: string;
  status: TicketStatus;
  rawStatus?: string;
  priority: TicketPriority;
  type: TicketType;
  branch: string;
  url: string;
  assignee: string;
  updatedAt: string;
  notes: string;
  source: 'local' | 'jira';
}

export type PRReviewStatus = 'pending' | 'approved' | 'changes_requested' | 'merged';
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
  author: string;
  role: 'reviewer' | 'author';
  sourceBranch: string;
  targetBranch: string;
  reviewStatus: PRReviewStatus;
  buildStatus: PRBuildStatus;
  commentsCount: number;
  approvalsCount: number;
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
}

export type ClaudeMode = 'implement' | 'review' | 'debug' | 'tests' | 'pr_summary';

export interface ClaudePromptRecipe {
  id: string;
  title: string;
  mode: ClaudeMode;
  prompt: string;
  flags: string;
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
