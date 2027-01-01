import { useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  GitBranch,
  Layers,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Terminal,
  CheckSquare,
  X,
} from 'lucide-react';
import type {
  AgentProvider,
  BitbucketPR,
  ClaudeLaunchTarget,
  DesignVersion,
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
  designVersion?: DesignVersion;
  showStatePreviewBar?: boolean;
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
  designVersion = 'v1',
  showStatePreviewBar = true,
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
  const v3 = t.v3;
  const isV2 = designVersion !== 'v1';

  const [search, setSearch] = useState('');
  const [mergedExpanded, setMergedExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rawViewState, setViewState] = useState<'normal' | 'loading' | 'empty' | 'error'>('normal');
  const viewState = showStatePreviewBar ? rawViewState : 'normal';

  // V2 AI PR Review Cockpit & My PR Feedback Loop drawer states
  const [reviewPRId, setReviewPRId] = useState<string | null>(null);
  const [feedbackPRId, setFeedbackPRId] = useState<string | null>(null);
  const [reviewProvider, setReviewProvider] = useState<AgentProvider>('opencode');
  const [copiedFindingId, setCopiedFindingId] = useState<string | null>(null);
  const [analyzingPR, setAnalyzingPR] = useState(false);

  const reviewPR = isV2 && reviewPRId ? prs.find((p) => p.id === reviewPRId) || null : null;
  const feedbackPR = isV2 && feedbackPRId ? prs.find((p) => p.id === feedbackPRId) || null : null;

  const handleToggleCommentResolved = (pr: BitbucketPR, commentId: string) => {
    const existing = pr.reviewComments || [];
    const target = existing.find((item) => item.id === commentId);
    if (!target) return;
    const nextResolved = !target.resolved;
    const updated = existing.map((item) =>
      item.id === commentId ? { ...item, resolved: nextResolved } : item
    );
    const openCount = updated.filter((item) => !item.resolved).length;
    onUpdatePR(pr.id, {
      reviewComments: updated,
      newCommentsCount: openCount,
      updatedAt: new Date().toISOString(),
    });
    onNotify('success', nextResolved ? v3.prFeedbackResolvedToast : v3.prFeedbackReopenedToast);
  };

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

          {isV2 ? (
            <>
              {pr.role === 'author' && pr.reviewStatus !== 'merged' && (() => {
                const openComments = (pr.reviewComments || []).filter((c) => !c.resolved).length;
                return (
                  <button
                    type="button"
                    onClick={() => setFeedbackPRId(pr.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      openComments > 0
                        ? 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-950'
                        : 'text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {v3.prFeedbackBtn(openComments)}
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() => setReviewPRId(pr.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Terminal className="w-3.5 h-3.5" />
                {v3.reviewCockpitBtn}
              </button>
            </>
          ) : (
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
          )}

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
          {showStatePreviewBar && (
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
          )}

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

      {/* V2 AI PR Review Cockpit Drawer */}
      {isV2 && reviewPR && (() => {
        const reviewFindings =
          lang === 'fr'
            ? [
                {
                  id: 'f-1',
                  category: 'React / Hooks & Race Condition',
                  severity: 'high' as const,
                  location: `libs/${reviewPR.repo}/src/hooks/useRequestGuard.ts:44`,
                  summary:
                    'Nettoyage AbortController absent lors d’un changement rapide de filtre : une réponse obsolète peut écraser l’état courant.',
                  comment:
                    'Suggestion : annuler la requête précédente via `AbortController` dans le cleanup du `useEffect` afin d’éviter une race condition si l’utilisateur change de filtre rapidement.',
                },
                {
                  id: 'f-2',
                  category: 'Couverture Jest & RoboHydra',
                  severity: 'medium' as const,
                  location: `libs/${reviewPR.repo}/src/index.spec.ts:112`,
                  summary:
                    'Le cas HTTP 504 / timeout (scénario RoboHydra gateway_500) n’est pas couvert par un test unitaire Jest.',
                  comment:
                    'Pourrait-on ajouter un test Jest vérifiant le fallback UI lorsque l’endpoint renvoie HTTP 504 (aligné avec le scénario RoboHydra `gateway_500`) ?',
                },
                {
                  id: 'f-3',
                  category: 'Frontières Nx (CLAUDE.md)',
                  severity: 'low' as const,
                  location: `libs/${reviewPR.repo}/src/adapter.ts:8`,
                  summary:
                    'Import relatif profond détecté ; préférer le barrel alias `@org/shared-utils` selon CLAUDE.md.',
                  comment:
                    'Nit (règle Nx) : remplacer l’import relatif par `@org/shared-utils` pour respecter les frontières de librairies Nx.',
                },
              ]
            : [
                {
                  id: 'f-1',
                  category: 'React / Hooks & Race Condition',
                  severity: 'high' as const,
                  location: `libs/${reviewPR.repo}/src/hooks/useRequestGuard.ts:44`,
                  summary:
                    'Missing AbortController cleanup when filter state updates quickly: a stale response can overwrite the latest render.',
                  comment:
                    'Suggestion: cancel the in-flight request with `AbortController` in the `useEffect` cleanup to prevent stale responses from overwriting newer filter state.',
                },
                {
                  id: 'f-2',
                  category: 'Jest Coverage & RoboHydra',
                  severity: 'medium' as const,
                  location: `libs/${reviewPR.repo}/src/index.spec.ts:112`,
                  summary:
                    'HTTP 504 / timeout path (RoboHydra gateway_500 scenario) is not asserted in the Jest suite.',
                  comment:
                    'Could we add a Jest spec asserting the error fallback when the endpoint returns HTTP 504 (matching our RoboHydra `gateway_500` scenario)?',
                },
                {
                  id: 'f-3',
                  category: 'Nx Boundaries (CLAUDE.md)',
                  severity: 'low' as const,
                  location: `libs/${reviewPR.repo}/src/adapter.ts:8`,
                  summary:
                    'Deep relative cross-lib import detected; prefer barrel alias `@org/shared-utils` per CLAUDE.md.',
                  comment:
                    'Nit (Nx boundary rule): import from `@org/shared-utils` instead of a deep relative path so Nx lint boundaries stay green.',
                },
              ];

        const handleCopyComment = async (findingId: string, text: string) => {
          try {
            await navigator.clipboard.writeText(text);
            setCopiedFindingId(findingId);
            onNotify('success', v3.reviewCommentCopied);
            window.setTimeout(() => setCopiedFindingId(null), 1600);
          } catch {
            // ignore
          }
        };

        return (
          <div
            className="fixed inset-0 z-40 flex justify-end bg-slate-950/40"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pr-cockpit-title"
            onClick={() => setReviewPRId(null)}
          >
            <div
              className="w-full max-w-xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                      #{reviewPR.number}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{reviewPR.repo}</span>
                    <span aria-hidden="true">·</span>
                    <span>{v3.reviewCockpitTitle}</span>
                  </div>
                  <h2
                    id="pr-cockpit-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-50 leading-snug"
                  >
                    {reviewPR.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewPRId(null)}
                  aria-label={cm.close}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                {/* Provider selector + re-run */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {v3.reviewRunWithLabel}:
                    </span>
                    <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
                      <button
                        type="button"
                        onClick={() => setReviewProvider('claude')}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                          reviewProvider === 'claude'
                            ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {v3.claudeCodeName}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewProvider('opencode')}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                          reviewProvider === 'opencode'
                            ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {v3.openCodeName}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAnalyzingPR(true);
                      window.setTimeout(() => setAnalyzingPR(false), 550);
                    }}
                    disabled={analyzingPR}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${analyzingPR ? 'animate-spin' : ''}`} />
                    {v3.reviewRefreshBtn}
                  </button>
                </div>

                {/* Affected Nx libs metadata */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="font-medium">{v3.reviewAffectedLibs}:</span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">
                    {reviewPR.repo}, shared-utils
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {reviewPR.sourceBranch} → {reviewPR.targetBranch}
                  </span>
                </div>

                {/* Structured Findings */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {v3.reviewFindingsTitle}
                  </h3>

                  {analyzingPR ? (
                    <div className="space-y-3" aria-busy="true">
                      <div className="h-24 rounded-md bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
                      <div className="h-24 rounded-md bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {reviewFindings.map((item) => (
                        <li
                          key={item.id}
                          className="p-4 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {item.category}
                            </span>
                            <span
                              className={`font-mono text-[11px] font-medium ${
                                item.severity === 'high'
                                  ? 'text-red-600 dark:text-red-400'
                                  : item.severity === 'medium'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {item.severity}
                            </span>
                          </div>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {item.location}
                          </p>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {item.summary}
                          </p>
                          <div className="pt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => void handleCopyComment(item.id, item.comment)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                            >
                              {copiedFindingId === item.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  {v3.reviewCommentCopied}
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  {v3.reviewCopyComment}
                                </>
                              )}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const target = reviewPR;
                    setReviewPRId(null);
                    onLaunchClaude({
                      type: 'pr',
                      pr: target,
                      provider: reviewProvider,
                      mode: 'review',
                      nxLibs: [target.repo, 'shared-utils'],
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  {v3.reviewOpenInHub} ({reviewProvider === 'claude' ? v3.claudeCodeName : v3.openCodeName})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewPRId(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md"
                >
                  {cm.close}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* V2 My PR Feedback Loop Drawer (Unresolved reviewer comments on authored PRs) */}
      {isV2 && feedbackPR && (() => {
        const comments = feedbackPR.reviewComments || [];
        const openCount = comments.filter((c) => !c.resolved).length;

        return (
          <div
            className="fixed inset-0 z-40 flex justify-end bg-slate-950/40"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pr-feedback-title"
            onClick={() => setFeedbackPRId(null)}
          >
            <div
              className="w-full max-w-xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                      #{feedbackPR.number}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{feedbackPR.repo}</span>
                    <span aria-hidden="true">·</span>
                    <span>{v3.prFeedbackTitle}</span>
                    <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
                      ({openCount})
                    </span>
                  </div>
                  <h2
                    id="pr-feedback-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-50 leading-snug"
                  >
                    {feedbackPR.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedbackPRId(null)}
                  aria-label={cm.close}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
                {comments.length === 0 ? (
                  <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    {v3.prFeedbackEmpty}
                  </p>
                ) : (
                  comments.map((comment) => (
                    <article
                      key={comment.id}
                      className={`p-4 rounded-md border space-y-2.5 transition-colors ${
                        comment.resolved
                          ? 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 opacity-75'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {comment.author}
                          </span>
                          <span className="text-slate-400 tabular-nums">
                            {formatRelativeDate(comment.createdAt, lang)}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-medium ${
                            comment.resolved
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {comment.resolved ? v3.prFeedbackResolvedBadge : v3.prFeedbackOpenBadge}
                        </span>
                      </div>

                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all">
                        {comment.filePath}:{comment.line}
                      </p>

                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        {comment.body}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackPRId(null);
                              onLaunchClaude({
                                type: 'pr_comment',
                                pr: feedbackPR,
                                provider: 'claude',
                                mode: 'implement',
                                nxLibs: [feedbackPR.repo],
                                targetFile: `${comment.filePath}:${comment.line}`,
                                failureSnippet: `${comment.author}: ${comment.body}`,
                              });
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors whitespace-nowrap"
                          >
                            {v3.fixWithClaudeBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackPRId(null);
                              onLaunchClaude({
                                type: 'pr_comment',
                                pr: feedbackPR,
                                provider: 'opencode',
                                mode: 'implement',
                                nxLibs: [feedbackPR.repo],
                                targetFile: `${comment.filePath}:${comment.line}`,
                                failureSnippet: `${comment.author}: ${comment.body}`,
                              });
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950 rounded transition-colors whitespace-nowrap"
                          >
                            {v3.fixWithOpenCodeBtn}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleCommentResolved(feedbackPR, comment.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                        >
                          <Check className="w-3 h-3" />
                          {comment.resolved ? v3.prFeedbackReopenBtn : v3.prFeedbackResolveBtn}
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>

              <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setFeedbackPRId(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md"
                >
                  {cm.close}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
