import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ListChecks, Send, X } from 'lucide-react';
import type { DesignVersion, OpenPRDraft, PendingConfirmation, ToastItem } from '../types';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.kind === 'error' ? 'alert' : 'status'}
          className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-lg border text-xs shadow-sm ${
            toast.kind === 'error'
              ? 'bg-red-50 dark:bg-red-950/90 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {toast.kind === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            )}
            <span className="leading-snug break-words">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
            aria-label="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

interface ConfirmSendModalProps {
  lang: Language;
  pending: PendingConfirmation | null;
  onCancel: () => void;
}

export function ConfirmSendModal({ lang, pending, onCancel }: ConfirmSendModalProps) {
  if (!pending) return null;
  const cm = TRANSLATIONS[lang].common;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-send-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <h2
            id="confirm-send-title"
            className="text-sm font-semibold text-slate-900 dark:text-slate-50"
          >
            {pending.title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label={cm.close}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-md px-3 py-2">
            {cm.confirmSubtitle}
          </p>

          <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
            {pending.summaryLines.map((row, idx) => (
              <div
                key={`${row.label}-${idx}`}
                className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 text-xs"
              >
                <dt className="text-slate-500 dark:text-slate-400 shrink-0">{row.label}</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100 whitespace-pre-wrap break-words sm:text-right">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5 bg-slate-50/70 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {cm.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              pending.onConfirm();
              onCancel();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            {cm.send}
          </button>
        </div>
      </div>
    </div>
  );
}

interface OpenPRModalProps {
  lang: Language;
  designVersion?: DesignVersion;
  open: boolean;
  initialDraft: OpenPRDraft | null;
  availableBranches: string[];
  onClose: () => void;
  onSubmitPR: (draft: OpenPRDraft) => void;
}

export function OpenPRModal({
  lang,
  designVersion = 'v1',
  open,
  initialDraft,
  availableBranches,
  onClose,
  onSubmitPR,
}: OpenPRModalProps) {
  const b = TRANSLATIONS[lang].bitbucket;
  const cm = TRANSLATIONS[lang].common;
  const v3 = TRANSLATIONS[lang].v3;
  const isV3 = designVersion !== 'v1';

  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [sourceBranch, setSourceBranch] = useState('');
  const [targetBranch, setTargetBranch] = useState('release/2.19');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [readiness, setReadiness] = useState({
    nx: true,
    jest: true,
    robohydra: true,
    jira: true,
  });

  useEffect(() => {
    if (!open) return;
    setStep('form');
    setSourceBranch(initialDraft?.sourceBranch || availableBranches[0] || 'feat/ENG-241-webhook-retry');
    setTargetBranch(initialDraft?.targetBranch || 'release/2.19');
    setTitle(initialDraft?.title || '');
    setDescription(initialDraft?.description || '');
    setReadiness({ nx: true, jest: true, robohydra: true, jira: true });
  }, [open, initialDraft, availableBranches]);

  const readinessItems: Array<{ key: keyof typeof readiness; label: string }> = [
    { key: 'nx', label: v3.readinessNx },
    { key: 'jest', label: v3.readinessJest },
    { key: 'robohydra', label: v3.readinessRoboHydra },
    { key: 'jira', label: v3.readinessJira },
  ];
  const readinessCheckedCount = Object.values(readiness).filter(Boolean).length;

  const handleAppendReadinessChecklist = () => {
    const lines = [
      `## ${v3.readinessTitle}`,
      ...readinessItems.map((item) => `- [${readiness[item.key] ? 'x' : ' '}] ${item.label}`),
    ].join('\n');
    setDescription((prev) => (prev.trim() ? `${prev.trim()}\n\n${lines}` : lines));
  };

  if (!open) return null;

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceBranch.trim() || !targetBranch.trim() || !title.trim()) return;
    setStep('confirm');
  };

  const handleConfirmSend = () => {
    onSubmitPR({
      sourceBranch: sourceBranch.trim(),
      targetBranch: targetBranch.trim(),
      title: title.trim(),
      description: description.trim(),
      repo: initialDraft?.repo || 'payments-api',
      ticketKey: initialDraft?.ticketKey,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="open-pr-modal-title"
    >
      <div className="w-full max-w-2xl rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <h2
            id="open-pr-modal-title"
            className="text-sm font-semibold text-slate-900 dark:text-slate-50"
          >
            {step === 'form' ? b.openPRModalTitle : b.confirmPRTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={cm.close}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 'form' ? (
          <form onSubmit={handleContinue} className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {b.fromBranchLabel} *
                </label>
                <input
                  type="text"
                  required
                  list="open-pr-source-branches"
                  value={sourceBranch}
                  onChange={(e) => setSourceBranch(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <datalist id="open-pr-source-branches">
                  {availableBranches.map((br) => (
                    <option key={br} value={br} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {b.intoBranchLabel} *
                </label>
                <input
                  type="text"
                  required
                  list="open-pr-target-branches"
                  value={targetBranch}
                  onChange={(e) => setTargetBranch(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <datalist id="open-pr-target-branches">
                  <option value="release/2.19" />
                  <option value="release/2.18" />
                  <option value="develop" />
                  <option value="main" />
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.prTitleLabel} *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={b.prTitlePlaceholder}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {isV3 && (
              <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {v3.readinessTitle}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {readinessCheckedCount}/4
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAppendReadinessChecklist}
                    className="px-2.5 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded transition-colors whitespace-nowrap"
                  >
                    {v3.readinessAppendBtn}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {readinessItems.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={readiness[item.key]}
                        onChange={() =>
                          setReadiness((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                        }
                        className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
                      />
                      <span className="truncate">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {b.prDescriptionLabel}
              </label>
              <textarea
                rows={isV3 ? 6 : 7}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={b.prDescriptionPlaceholder}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {cm.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {b.reviewBeforeSend}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-5 space-y-4">
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-md px-3 py-2">
              {cm.confirmSubtitle}
            </p>

            <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md text-xs">
              <div className="px-3.5 py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400 shrink-0">{b.fromBranchLabel}</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">{sourceBranch}</dd>
              </div>
              <div className="px-3.5 py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400 shrink-0">{b.intoBranchLabel}</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">{targetBranch}</dd>
              </div>
              <div className="px-3.5 py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400 shrink-0">{b.prTitleLabel}</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                  {title}
                </dd>
              </div>
              <div className="px-3.5 py-2.5 space-y-1">
                <dt className="text-slate-500 dark:text-slate-400">{b.prDescriptionLabel}</dt>
                <dd className="font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap bg-slate-50 dark:bg-slate-950 p-2.5 rounded border border-slate-200 dark:border-slate-800 max-h-40 overflow-y-auto">
                  {description || '—'}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
              >
                ← {cm.cancel}
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {cm.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSend}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  {cm.send}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
