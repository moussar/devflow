import { useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  GitBranch,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Terminal,
  CheckSquare,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeLaunchTarget,
  IntegrationStatus,
  MyPRReviewState,
  OpenPRDraft,
  PendingConfirmation,
  PRBuildStatus,
} from '../types';
import { formatRelativeDate, isSafeExternalUrl } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface BitbucketViewProps {
  lang: Language;
  prs: BitbucketPR[];
  onUpdatePR: (id: string, patch: Partial<BitbucketPR>) => void;
  onOpenPRModal: (draft?: OpenPRDraft) => void;
  onLaunchClaude: (target: ClaudeLaunchTarget) => void;
  onRequestConfirm: (confirmation: PendingConfirmation) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  integration: IntegrationStatus['bitbucket'];
  syncing: boolean;
  syncError: string | null;
  onSyncBitbucket: () => void;
}

const MY_REVIEW_PILL_STYLE: Record<MyPRReviewState, string> = {
  to_review: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  approved_by_me: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  needs_work: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
};

const BUILD_STATUS_PILL_STYLE: Record<PRBuildStatus, string> = {
  passing: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  failing: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
  running: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  unknown: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

const BUILD_STATUS_DOT_STYLE: Record<PRBuildStatus, string> = {
  passing: 'bg-emerald-500',
  failing: 'bg-red-500',
  running: 'bg-blue-500 animate-pulse',
  unknown: 'bg-slate-400',
};

function getApprovalPillStyle(pr: BitbucketPR): string {
  if (pr.reviewStatus === 'changes_requested' || pr.myReviewState === 'needs_work') {
    return 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300';
  }
  if (pr.waitingTooLong) {
    return 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300';
  }
  return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300';
}

export function BitbucketView({
  lang,
  prs,
  onUpdatePR,
  onOpenPRModal,
  onLaunchClaude,
  onRequestConfirm,
  onNotify,
  integration,
  syncing,
  syncError,
  onSyncBitbucket,
}: BitbucketViewProps) {
  const t = TRANSLATIONS[lang];
  const b = t.bitbucket;
  const cm = t.common;

  const [search, setSearch] = useState('');
  const [mergedExpanded, setMergedExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [viewState, setViewState] = useState<'normal' | 'loading' | 'empty' | 'error'>('normal');

  const matchesSearch = (pr: BitbucketPR) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      String(pr.number).includes(q) ||
      pr.title.toLowerCase().includes(q) ||
      pr.targetBranch.toLowerCase().includes(q) ||
      pr.repo.toLowerCase().includes(q) ||
      pr.author.toLowerCase().includes(q)
    );
  };

  const mineOpen =
    viewState === 'empty'
      ? []
      : prs.filter(
          (p) => p.role === 'author' && p.reviewStatus !== 'merged' && matchesSearch(p)
        );
  const toReview =
    viewState === 'empty'
      ? []
      : prs.filter(
          (p) => p.role === 'reviewer' && p.reviewStatus !== 'merged' && matchesSearch(p)
        );
  const recentlyMerged =
    viewState === 'empty'
      ? []
      : prs.filter((p) => p.reviewStatus === 'merged' && matchesSearch(p));

  const isLoading = syncing || viewState === 'loading';
  const isError = Boolean(syncError) || viewState === 'error';

  const handleCopyCheckout = async (pr: BitbucketPR) => {
    try {
      await navigator.clipboard.writeText(`git fetch origin && git checkout ${pr.sourceBranch}`);
      setCopiedId(pr.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleChangeMyReviewState = (pr: BitbucketPR, nextState: MyPRReviewState) => {
    const current = pr.myReviewState || 'to_review';
    if (current === nextState) return;

    onRequestConfirm({
      title: b.confirmReviewTitle,
      summaryLines: [
        { label: 'PR', value: `#${pr.number} — ${pr.title}` },
        {
          label: b.sectionToReview,
          value: `${t.myReviewStates[current]} → ${t.myReviewStates[nextState]}`,
        },
      ],
      onConfirm: () => {
        const nextReviewStatus =
          nextState === 'approved_by_me'
            ? 'approved'
            : nextState === 'needs_work'
            ? 'changes_requested'
            : 'pending';
        const approvalDelta =
          nextState === 'approved_by_me' && current !== 'approved_by_me'
            ? 1
            : nextState !== 'approved_by_me' && current === 'approved_by_me'
            ? -1
            : 0;
        onUpdatePR(pr.id, {
          myReviewState: nextState,
          reviewStatus: nextReviewStatus,
          approvalsCount: Math.max(0, pr.approvalsCount + approvalDelta),
          updatedAt: new Date().toISOString(),
        });
        onNotify('success', b.reviewUpdatedToast(pr.number, t.myReviewStates[nextState]));
      },
    });
  };

  const renderSkeletonRows = () => (
    <div className="divide-y divide-slate-200 dark:divide-slate-800">
      {[1, 2].map((i) => (
        <div key={i} className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-3/5 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-2/5 bg-slate-100 dark:bg-slate-800/60 rounded" />
          </div>
          <div className="h-7 w-28 bg-slate-100 dark:bg-slate-800 rounded" />
        </div>
      ))}
    </div>
  );

  const renderErrorBox = () => (
    <div role="alert" className="px-6 py-8 text-center space-y-2.5">
      <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mx-auto" />
      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
        {syncError || b.errorLoadMsg}
      </p>
      <button
        type="button"
        onClick={() => {
          setViewState('normal');
          if (integration.configured) onSyncBitbucket();
        }}
        className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
      >
        {cm.retry}
      </button>
    </div>
  );

  const renderPRRow = (pr: BitbucketPR, showReviewerPill: boolean) => {
    const safeUrl = isSafeExternalUrl(pr.url);
    const myState: MyPRReviewState =
      pr.myReviewState ||
      (pr.reviewStatus === 'approved'
        ? 'approved_by_me'
        : pr.reviewStatus === 'changes_requested'
        ? 'needs_work'
        : 'to_review');

    return (
      <div
        key={pr.id}
        className="px-5 py-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/25 transition-colors"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
              #{pr.number}
            </span>
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
              {pr.title}
            </h3>
            {/* Build status pill (passing / failing / running) */}
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 ${BUILD_STATUS_PILL_STYLE[pr.buildStatus]}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${BUILD_STATUS_DOT_STYLE[pr.buildStatus]}`} />
              {t.prBuildStatus[pr.buildStatus]}
            </span>
            {showReviewerPill && (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 ${MY_REVIEW_PILL_STYLE[myState]}`}
              >
                {t.myReviewStates[myState]}
              </span>
            )}
            {/* What changed since last visit badge */}
            {((pr.newCommentsCount ?? 0) > 0 || (pr.newApprovalsCount ?? 0) > 0) && (
              <span
                title={b.sinceLastVisitLabel}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 whitespace-nowrap shrink-0"
              >
                {(pr.newCommentsCount ?? 0) > 0 && (
                  <span>{b.newCommentsBadge(pr.newCommentsCount!)}</span>
                )}
                {(pr.newCommentsCount ?? 0) > 0 && (pr.newApprovalsCount ?? 0) > 0 && (
                  <span aria-hidden="true">·</span>
                )}
                {(pr.newApprovalsCount ?? 0) > 0 && (
                  <span>{b.newApprovalsBadge(pr.newApprovalsCount!)}</span>
                )}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono text-slate-700 dark:text-slate-300">
              {b.targetLabel} {pr.targetBranch}
            </span>
            <span aria-hidden="true">·</span>
            <span
              title={pr.waitingTooLong ? b.waitingTooLongHint : b.approvalsTitle}
              className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[11px] font-medium tabular-nums ${getApprovalPillStyle(
                pr
              )}`}
            >
              {pr.approvalsCount}/{pr.approvalsRequired || 10}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <MessageSquare className="w-3.5 h-3.5" />
              {b.commentsLabel(pr.commentsCount)}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <CheckSquare className="w-3.5 h-3.5" />
              {b.tasksLabel(pr.tasksDone ?? 0, pr.tasksCount ?? 0)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatRelativeDate(pr.updatedAt, lang)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {showReviewerPill && (
            <select
              value={myState}
              onChange={(e) =>
                handleChangeMyReviewState(pr, e.target.value as MyPRReviewState)
              }
              aria-label={`Review state PR #${pr.number}`}
              className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="to_review">{t.myReviewStates.to_review}</option>
              <option value="approved_by_me">{t.myReviewStates.approved_by_me}</option>
              <option value="needs_work">{t.myReviewStates.needs_work}</option>
            </select>
          )}

          <button
            type="button"
            onClick={() => handleCopyCheckout(pr)}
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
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
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            {(
              [
                { id: 'normal', label: cm.stateNormal },
                { id: 'loading', label: cm.stateLoading },
                { id: 'empty', label: cm.stateEmpty },
                { id: 'error', label: cm.stateError },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setViewState(st.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  viewState === st.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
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
      </div>

      {/* Section 1: Mine (open) */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {b.sectionMine}
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {mineOpen.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenPRModal()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {b.openPRBtn}
          </button>
        </div>

        {isError ? (
          renderErrorBox()
        ) : isLoading ? (
          renderSkeletonRows()
        ) : mineOpen.length === 0 ? (
          <p className="px-5 py-8 text-xs text-slate-500 dark:text-slate-400 text-center">
            {b.emptyMine}
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {mineOpen.map((pr) => renderPRRow(pr, false))}
          </div>
        )}
      </section>

      {/* Section 2: To review */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {b.sectionToReview}
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {toReview.length}
            </span>
          </div>
        </div>

        {isError ? (
          renderErrorBox()
        ) : isLoading ? (
          renderSkeletonRows()
        ) : toReview.length === 0 ? (
          <p className="px-5 py-8 text-xs text-slate-500 dark:text-slate-400 text-center">
            {b.emptyToReview}
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {toReview.map((pr) => renderPRRow(pr, true))}
          </div>
        )}
      </section>

      {/* Section 3: Recently merged (folding) */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => setMergedExpanded((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
            {mergedExpanded ? (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-500" />
            )}
            {b.sectionRecentlyMerged}
          </span>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {recentlyMerged.length}
          </span>
        </button>

        {mergedExpanded && (
          <div className="border-t border-slate-200 dark:border-slate-800">
            {isError ? (
              renderErrorBox()
            ) : isLoading ? (
              renderSkeletonRows()
            ) : recentlyMerged.length === 0 ? (
              <p className="px-5 py-8 text-xs text-slate-500 dark:text-slate-400 text-center">
                {b.emptyMerged}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {recentlyMerged.map((pr) => renderPRRow(pr, false))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
