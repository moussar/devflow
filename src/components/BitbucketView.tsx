import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  GitBranch,
  GitMerge,
  RefreshCw,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeLaunchTarget,
  IntegrationStatus,
  NavSection,
  PRChecklist,
  PRReviewStatus,
} from '../types';
import { formatRelativeDate, isSafeExternalUrl } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface BitbucketViewProps {
  lang: Language;
  prs: BitbucketPR[];
  onAddPR: (pr: Omit<BitbucketPR, 'id' | 'updatedAt' | 'checklist' | 'source'>) => void;
  onUpdatePR: (id: string, patch: Partial<BitbucketPR>) => void;
  onDeletePR: (id: string) => void;
  onLaunchClaude: (target: ClaudeLaunchTarget) => void;
  integration: IntegrationStatus['bitbucket'];
  syncing: boolean;
  syncError: string | null;
  onSyncBitbucket: () => void;
  onNavigate: (section: NavSection) => void;
  showAddForm: boolean;
  setShowAddForm: (v: boolean) => void;
}

const REVIEW_STATUS_CLASS: Record<PRReviewStatus, string> = {
  pending: 'text-amber-700 dark:text-amber-400',
  approved: 'text-emerald-700 dark:text-emerald-400',
  changes_requested: 'text-red-700 dark:text-red-400',
  merged: 'text-slate-500 dark:text-slate-400',
};

const CHECKLIST_KEYS: Array<keyof PRChecklist> = [
  'testsChecked',
  'edgeCases',
  'security',
  'readability',
];

export function BitbucketView({
  lang,
  prs,
  onAddPR,
  onUpdatePR,
  onDeletePR,
  onLaunchClaude,
  integration,
  syncing,
  syncError,
  onSyncBitbucket,
  onNavigate,
  showAddForm,
  setShowAddForm,
}: BitbucketViewProps) {
  const t = TRANSLATIONS[lang];
  const b = t.bitbucket;

  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'to_review' | 'mine' | 'all' | 'merged'>('to_review');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [repo, setRepo] = useState('');
  const [prNumber, setPrNumber] = useState('');
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<'reviewer' | 'author'>('reviewer');
  const [author, setAuthor] = useState('');
  const [sourceBranch, setSourceBranch] = useState('');
  const [targetBranch, setTargetBranch] = useState('main');
  const [ticketKey, setTicketKey] = useState('');
  const [url, setUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repo.trim() || !title.trim()) return;

    onAddPR({
      repo: repo.trim(),
      number: Number(prNumber) || Math.floor(Math.random() * 900 + 100),
      title: title.trim(),
      role,
      author: author.trim() || (role === 'author' ? b.me : b.teamFallback),
      sourceBranch: sourceBranch.trim() || 'feat/update',
      targetBranch: targetBranch.trim() || 'main',
      reviewStatus: 'pending',
      buildStatus: 'passing',
      commentsCount: 0,
      approvalsCount: 0,
      ticketKey: ticketKey.trim().toUpperCase() || undefined,
      url: url.trim(),
    });

    setRepo('');
    setPrNumber('');
    setTitle('');
    setAuthor('');
    setSourceBranch('');
    setTargetBranch('main');
    setTicketKey('');
    setUrl('');
    setShowAddForm(false);
  };

  const handleCopyCheckout = async (pr: BitbucketPR) => {
    const cmd = `git fetch origin && git checkout ${pr.sourceBranch}`;
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(pr.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleToggleChecklist = (pr: BitbucketPR, field: keyof PRChecklist) => {
    onUpdatePR(pr.id, {
      checklist: {
        ...pr.checklist,
        [field]: !pr.checklist[field],
      },
    });
  };

  const filteredPRs = prs.filter((pr) => {
    if (tab === 'to_review' && (pr.role !== 'reviewer' || pr.reviewStatus === 'merged')) {
      return false;
    }
    if (tab === 'mine' && (pr.role !== 'author' || pr.reviewStatus === 'merged')) {
      return false;
    }
    if (tab === 'merged' && pr.reviewStatus !== 'merged') {
      return false;
    }
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      pr.repo.toLowerCase().includes(q) ||
      pr.title.toLowerCase().includes(q) ||
      pr.author.toLowerCase().includes(q) ||
      pr.sourceBranch.toLowerCase().includes(q) ||
      (pr.ticketKey || '').toLowerCase().includes(q)
    );
  });

  const renderStatusIcon = (status: PRReviewStatus) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />;
      case 'changes_requested':
        return <AlertCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />;
      case 'merged':
        return <GitMerge className="w-3.5 h-3.5 text-slate-500 shrink-0" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          {integration.configured ? (
            <span>
              {b.connectedPrefix}{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-100">
                {integration.workspace}
              </strong>{' '}
              · {b.serverSyncActive}
            </span>
          ) : (
            <span>
              {b.localModePrefix} <span className="font-mono">BITBUCKET_*</span> {b.localModeMiddle}{' '}
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                {b.localModeLink}
              </button>
              .
            </span>
          )}
        </div>

        {integration.configured && (
          <button
            type="button"
            onClick={onSyncBitbucket}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? b.syncing : b.syncBtn}
          </button>
        )}
      </div>

      {syncError && (
        <div
          role="alert"
          className="px-4 py-3 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg"
        >
          {syncError}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {b.formTitle}
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            >
              {b.cancel}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.repoLabel}
              </label>
              <input
                type="text"
                required
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                placeholder="api-payments"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.prNumLabel}
              </label>
              <input
                type="number"
                min={1}
                value={prNumber}
                onChange={(e) => setPrNumber(e.target.value)}
                placeholder="148"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-7">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.titleLabel}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={b.titlePlaceholder}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.roleLabel}
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'reviewer' | 'author')}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="reviewer">{b.roleReviewer}</option>
                <option value="author">{b.roleAuthor}</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.authorLabel}
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder={role === 'author' ? b.me : 'Camille D.'}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.sourceBranchLabel}
              </label>
              <input
                type="text"
                value={sourceBranch}
                onChange={(e) => setSourceBranch(e.target.value)}
                placeholder="feat/ENG-241-webhook-retry"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.targetBranchLabel}
              </label>
              <input
                type="text"
                value={targetBranch}
                onChange={(e) => setTargetBranch(e.target.value)}
                placeholder="main"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.linkedTicketLabel}
              </label>
              <input
                type="text"
                value={ticketKey}
                onChange={(e) => setTicketKey(e.target.value)}
                placeholder="ENG-241"
                className="w-full px-3 py-2 text-sm font-mono uppercase bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-8">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.urlLabel}
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://bitbucket.org/workspace/api-payments/pull-requests/148"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {b.savePR}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={b.searchPlaceholder}
            aria-label={b.searchAria}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-md overflow-x-auto">
          {(
            [
              {
                id: 'to_review',
                label: b.tabToReview,
                count: prs.filter((p) => p.role === 'reviewer' && p.reviewStatus !== 'merged')
                  .length,
              },
              {
                id: 'mine',
                label: b.tabMine,
                count: prs.filter((p) => p.role === 'author' && p.reviewStatus !== 'merged')
                  .length,
              },
              { id: 'all', label: b.tabAll, count: prs.length },
              {
                id: 'merged',
                label: b.tabMerged,
                count: prs.filter((p) => p.reviewStatus === 'merged').length,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label} <span className="opacity-60 ml-1">{item.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        {syncing && prs.length === 0 ? (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-3/5 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-2/5 bg-slate-100 dark:bg-slate-800/60 rounded" />
                </div>
                <div className="h-8 w-32 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : filteredPRs.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {prs.length === 0 ? b.emptyTitle : b.emptyTabTitle}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {b.emptyDesc}
            </p>
            {prs.length === 0 && (
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {b.addFirstBtn}
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredPRs.map((pr) => {
              const isExpanded = expandedId === pr.id;
              const checkedCount = Object.values(pr.checklist).filter(Boolean).length;
              const safeUrl = isSafeExternalUrl(pr.url);

              return (
                <div
                  key={pr.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/25 transition-colors"
                >
                  <div className="px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                          {pr.repo} #{pr.number}
                        </span>
                        <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {pr.title}
                        </h3>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${REVIEW_STATUS_CLASS[pr.reviewStatus]}`}
                        >
                          {renderStatusIcon(pr.reviewStatus)}
                          {t.prStatus[pr.reviewStatus]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{pr.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-600 dark:text-slate-300">
                          {pr.sourceBranch} → {pr.targetBranch}
                        </span>
                        {pr.ticketKey && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-blue-600 dark:text-blue-400">
                              {pr.ticketKey}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{b.checklistCount(checkedCount)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeDate(pr.updatedAt, lang)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={pr.reviewStatus}
                        onChange={(e) =>
                          onUpdatePR(pr.id, {
                            reviewStatus: e.target.value as PRReviewStatus,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        aria-label={b.statusAria(pr.number)}
                        className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="pending">{b.statusOptionPending}</option>
                        <option value="approved">{b.statusOptionApproved}</option>
                        <option value="changes_requested">{b.statusOptionChanges}</option>
                        <option value="merged">{b.statusOptionMerged}</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleCopyCheckout(pr)}
                        title={b.copyCheckoutTitle}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        {copiedId === pr.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            {b.copied}
                          </>
                        ) : (
                          <>
                            <GitBranch className="w-3.5 h-3.5" />
                            {b.checkoutBtn}
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onLaunchClaude({
                            type: 'pr',
                            pr,
                            mode: pr.role === 'reviewer' ? 'review' : 'pr_summary',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <Terminal className="w-3.5 h-3.5" />
                        Claude Code
                      </button>

                      {safeUrl && (
                        <a
                          href={pr.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={b.openInBitbucketAria(pr.number)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : pr.id)}
                        aria-label={b.toggleChecklistAria}
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800/70 bg-slate-50/50 dark:bg-slate-950/40 space-y-3">
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {b.checklistHeading}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {CHECKLIST_KEYS.map((key) => (
                          <label
                            key={key}
                            className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              checked={pr.checklist[key]}
                              onChange={() => handleToggleChecklist(pr, key)}
                              className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
                            />
                            <span>{b.checklistItems[key]}</span>
                          </label>
                        ))}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800">
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          git diff origin/{pr.targetBranch}...origin/{pr.sourceBranch}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeletePR(pr.id)}
                          className="inline-flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {b.removeBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
