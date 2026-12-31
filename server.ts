import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SLUG_REGEX = /^[a-zA-Z0-9._-]+$/;

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

function getValidatedJiraBaseUrl(): URL | null {
  const raw = process.env.JIRA_BASE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (isBlockedHostname(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getJiraConfig() {
  const baseUrl = getValidatedJiraBaseUrl();
  const email = process.env.JIRA_EMAIL?.trim() || '';
  const apiToken = process.env.JIRA_API_TOKEN?.trim() || '';
  const configured = Boolean(baseUrl && email && apiToken);
  return { configured, baseUrl, email, apiToken };
}

function getBitbucketConfig() {
  const workspace = process.env.BITBUCKET_WORKSPACE?.trim() || '';
  const username = process.env.BITBUCKET_USERNAME?.trim() || '';
  const appPassword = process.env.BITBUCKET_APP_PASSWORD?.trim() || '';
  const rawRepos = process.env.BITBUCKET_REPOS?.trim() || '';
  const repos = rawRepos
    ? rawRepos
        .split(',')
        .map((r) => r.trim())
        .filter((r) => SLUG_REGEX.test(r))
    : [];

  const validWorkspace = SLUG_REGEX.test(workspace);
  const configured = Boolean(validWorkspace && username && appPassword);
  return { configured, workspace, username, appPassword, repos };
}

function mapJiraStatus(statusName: string, categoryKey?: string): 'todo' | 'in_progress' | 'in_review' | 'done' {
  const lower = statusName.toLowerCase();
  if (categoryKey === 'done' || lower.includes('done') || lower.includes('termin') || lower.includes('closed')) {
    return 'done';
  }
  if (lower.includes('review') || lower.includes('revue') || lower.includes('qa') || lower.includes('test')) {
    return 'in_review';
  }
  if (categoryKey === 'indeterminate' || lower.includes('progress') || lower.includes('cours') || lower.includes('dev')) {
    return 'in_progress';
  }
  return 'todo';
}

function mapJiraPriority(name?: string): 'critical' | 'high' | 'medium' | 'low' {
  const lower = (name || '').toLowerCase();
  if (lower.includes('highest') || lower.includes('critical') || lower.includes('blocker') || lower.includes('critique')) {
    return 'critical';
  }
  if (lower.includes('high') || lower.includes('haut')) {
    return 'high';
  }
  if (lower.includes('low') || lower.includes('bas')) {
    return 'low';
  }
  return 'medium';
}

function mapJiraType(name?: string): 'story' | 'bug' | 'task' | 'chore' {
  const lower = (name || '').toLowerCase();
  if (lower.includes('bug') || lower.includes('incident')) return 'bug';
  if (lower.includes('story') || lower.includes('feature') || lower.includes('récit')) return 'story';
  if (lower.includes('chore') || lower.includes('tech') || lower.includes('sub')) return 'chore';
  return 'task';
}

function slugifyBranch(key: string, summary: string, type: string): string {
  const prefix = type === 'bug' ? 'fix' : 'feat';
  const cleanSummary = summary
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${prefix}/${key}-${cleanSummary || 'work'}`;
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/integrations/status', (_req: Request, res: Response) => {
    const jira = getJiraConfig();
    const bb = getBitbucketConfig();

    res.json({
      jira: {
        configured: jira.configured,
        host: jira.baseUrl ? jira.baseUrl.hostname : null,
      },
      bitbucket: {
        configured: bb.configured,
        workspace: bb.configured ? bb.workspace : null,
        reposCount: bb.repos.length,
      },
    });
  });

  app.get('/api/jira/issues', async (req: Request, res: Response) => {
    const jira = getJiraConfig();
    if (!jira.configured || !jira.baseUrl) {
      res.status(200).json({ configured: false, issues: [] });
      return;
    }

    const scopeParam = typeof req.query.scope === 'string' ? req.query.scope : 'mine';
    const jqlMap: Record<string, string> = {
      mine: 'assignee = currentUser() AND statusCategory != Done ORDER BY updated DESC',
      active: 'assignee = currentUser() ORDER BY updated DESC',
      all: 'ORDER BY updated DESC',
    };
    const jql = jqlMap[scopeParam] || jqlMap.mine;

    try {
      const endpoint = new URL('/rest/api/3/search/jql', jira.baseUrl);
      const authHeader = Buffer.from(`${jira.email}:${jira.apiToken}`).toString('base64');

      const upstream = await fetch(endpoint.toString(), {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jql,
          maxResults: 30,
          fields: [
            'summary',
            'status',
            'priority',
            'issuetype',
            'assignee',
            'updated',
            'labels',
          ],
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!upstream.ok) {
        res.status(502).json({
          configured: true,
          error: `Jira API a répondu avec le statut ${upstream.status}. Vérifiez vos variables .env.`,
          issues: [],
        });
        return;
      }

      const data = (await upstream.json()) as {
        issues?: Array<{
          key?: string;
          fields?: {
            summary?: string;
            status?: { name?: string; statusCategory?: { key?: string } };
            priority?: { name?: string };
            issuetype?: { name?: string };
            assignee?: { displayName?: string };
            updated?: string;
          };
        }>;
      };

      const issues = (data.issues || []).map((item) => {
        const key = String(item.key || 'JIRA-0');
        const fields = item.fields || {};
        const summary = String(fields.summary || 'Sans titre');
        const type = mapJiraType(fields.issuetype?.name);
        const status = mapJiraStatus(
          fields.status?.name || '',
          fields.status?.statusCategory?.key
        );
        const priority = mapJiraPriority(fields.priority?.name);
        const browseUrl = new URL(`/browse/${encodeURIComponent(key)}`, jira.baseUrl!).toString();

        return {
          id: `jira-${key}`,
          key,
          title: summary,
          status,
          rawStatus: fields.status?.name || '',
          priority,
          type,
          branch: slugifyBranch(key, summary, type),
          url: browseUrl,
          assignee: fields.assignee?.displayName || 'Moi',
          updatedAt: fields.updated || new Date().toISOString(),
          notes: '',
          source: 'jira' as const,
        };
      });

      res.json({ configured: true, issues });
    } catch {
      res.status(502).json({
        configured: true,
        error: 'Impossible de joindre Jira. Vérifiez JIRA_BASE_URL et votre connexion réseau.',
        issues: [],
      });
    }
  });

  app.get('/api/bitbucket/pullrequests', async (req: Request, res: Response) => {
    const bb = getBitbucketConfig();
    if (!bb.configured) {
      res.status(200).json({ configured: false, pullRequests: [] });
      return;
    }

    const stateParam = typeof req.query.state === 'string' ? req.query.state.toUpperCase() : 'OPEN';
    const allowedStates = new Set(['OPEN', 'MERGED', 'DECLINED']);
    const state = allowedStates.has(stateParam) ? stateParam : 'OPEN';
    const authHeader = Buffer.from(`${bb.username}:${bb.appPassword}`).toString('base64');

    try {
      let repoSlugs = bb.repos;

      if (repoSlugs.length === 0) {
        const reposUrl = `https://api.bitbucket.org/2.0/repositories/${encodeURIComponent(bb.workspace)}?sort=-updated_on&pagelen=6`;
        const reposRes = await fetch(reposUrl, {
          headers: {
            Authorization: `Basic ${authHeader}`,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(10000),
        });

        if (!reposRes.ok) {
          res.status(502).json({
            configured: true,
            error: `Bitbucket API a répondu avec le statut ${reposRes.status}. Vérifiez votre App Password.`,
            pullRequests: [],
          });
          return;
        }

        const reposJson = (await reposRes.json()) as {
          values?: Array<{ slug?: string }>;
        };
        repoSlugs = (reposJson.values || [])
          .map((r) => r.slug || '')
          .filter((slug) => SLUG_REGEX.test(slug));
      }

      const prResults = await Promise.all(
        repoSlugs.slice(0, 8).map(async (repoSlug) => {
          const prUrl = `https://api.bitbucket.org/2.0/repositories/${encodeURIComponent(
            bb.workspace
          )}/${encodeURIComponent(repoSlug)}/pullrequests?state=${encodeURIComponent(state)}&pagelen=15`;

          const prRes = await fetch(prUrl, {
            headers: {
              Authorization: `Basic ${authHeader}`,
              Accept: 'application/json',
            },
            signal: AbortSignal.timeout(10000),
          });
          if (!prRes.ok) return [];

          const prJson = (await prRes.json()) as {
            values?: Array<{
              id?: number;
              title?: string;
              state?: string;
              comment_count?: number;
              updated_on?: string;
              author?: { display_name?: string; nickname?: string };
              source?: { branch?: { name?: string } };
              destination?: { branch?: { name?: string } };
              links?: { html?: { href?: string } };
              participants?: Array<{
                role?: string;
                approved?: boolean;
                state?: string | null;
                user?: { nickname?: string; display_name?: string };
              }>;
            }>;
          };

          return (prJson.values || []).map((pr) => {
            const authorName = pr.author?.display_name || pr.author?.nickname || 'Développeur';
            const isMine =
              (pr.author?.nickname || '').toLowerCase() === bb.username.toLowerCase();
            const participants = pr.participants || [];
            const approvedCount = participants.filter((p) => p.approved).length;
            const changesRequested = participants.some((p) => p.state === 'changes_requested');

            let reviewStatus: 'pending' | 'approved' | 'changes_requested' | 'merged' = 'pending';
            if (pr.state === 'MERGED') {
              reviewStatus = 'merged';
            } else if (changesRequested) {
              reviewStatus = 'changes_requested';
            } else if (approvedCount > 0) {
              reviewStatus = 'approved';
            }

            const title = String(pr.title || `PR #${pr.id ?? 0}`);
            const ticketMatch = title.match(/\b([A-Z]{2,10}-\d+)\b/);

            return {
              id: `bb-${repoSlug}-${pr.id}`,
              number: Number(pr.id || 0),
              repo: repoSlug,
              title,
              author: authorName,
              role: isMine ? ('author' as const) : ('reviewer' as const),
              sourceBranch: pr.source?.branch?.name || 'feature',
              targetBranch: pr.destination?.branch?.name || 'main',
              reviewStatus,
              buildStatus: 'unknown' as const,
              commentsCount: Number(pr.comment_count || 0),
              approvalsCount: approvedCount,
              ticketKey: ticketMatch ? ticketMatch[1] : undefined,
              url: pr.links?.html?.href || '',
              updatedAt: pr.updated_on || new Date().toISOString(),
              checklist: {
                testsChecked: false,
                edgeCases: false,
                security: false,
                readability: false,
              },
              source: 'bitbucket' as const,
            };
          });
        })
      );

      const pullRequests = prResults
        .flat()
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

      res.json({ configured: true, pullRequests });
    } catch {
      res.status(502).json({
        configured: true,
        error: 'Impossible de joindre Bitbucket Cloud API. Vérifiez votre configuration .env.',
        pullRequests: [],
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DevFlow server listening on http://localhost:${PORT}`);
  });
}

createApp();
