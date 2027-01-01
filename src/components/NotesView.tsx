import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Copy,
  FileText,
  GitPullRequest,
  Plus,
  Save,
} from 'lucide-react';
import type { NoteFile, OpenPRDraft } from '../types';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface NotesViewProps {
  lang: Language;
  showStatePreviewBar?: boolean;
  notes: NoteFile[];
  selectedNoteId: string;
  onSelectNote: (id: string) => void;
  onSaveNote: (id: string, patch: Partial<NoteFile>) => void;
  onCreateNote: () => void;
  onOpenPRModal: (draft: OpenPRDraft) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  newNoteSignal: number;
}

type ListPreviewState = 'normal' | 'loading' | 'empty' | 'error';

function extractSection(content: string, headingRegex: RegExp): string {
  const match = content.match(headingRegex);
  if (!match || match.index === undefined) return '';
  const start = match.index + match[0].length;
  const rest = content.slice(start);
  const nextHeading = rest.search(/\n##\s+/);
  return (nextHeading === -1 ? rest : rest.slice(0, nextHeading)).trim();
}

export function NotesView({
  lang,
  showStatePreviewBar = true,
  notes,
  selectedNoteId,
  onSelectNote,
  onSaveNote,
  onCreateNote,
  onOpenPRModal,
  onNotify,
  newNoteSignal,
}: NotesViewProps) {
  const n = TRANSLATIONS[lang].notes;
  const cm = TRANSLATIONS[lang].common;

  const [rawListState, setListState] = useState<ListPreviewState>('normal');
  const listState: ListPreviewState = showStatePreviewBar ? rawListState : 'normal';
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const lastSignalRef = useRef(newNoteSignal);

  useEffect(() => {
    if (newNoteSignal > lastSignalRef.current) {
      lastSignalRef.current = newNoteSignal;
      onCreateNote();
    }
  }, [newNoteSignal, onCreateNote]);

  const handoffNotes = useMemo(
    () =>
      notes
        .filter((item) => item.kind === 'handoff')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [notes]
  );

  const dailyNotes = useMemo(
    () =>
      notes
        .filter((item) => item.kind === 'daily')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [notes]
  );

  const activeNote = useMemo(
    () =>
      notes.find((item) => item.id === selectedNoteId) ||
      handoffNotes[0] ||
      dailyNotes[0] ||
      null,
    [notes, selectedNoteId, handoffNotes, dailyNotes]
  );

  useEffect(() => {
    if (activeNote) {
      setDraftTitle(activeNote.title);
      setDraftContent(activeNote.content);
    } else {
      setDraftTitle('');
      setDraftContent('');
    }
  }, [activeNote]);

  const getCommitCommands = (note: NoteFile): string => {
    if (note.commitCommands?.trim()) return note.commitCommands.trim();
    const extracted = extractSection(draftContent, /##\s*Commit[^\n]*\n/i);
    if (extracted) return extracted.replace(/^```[a-z]*\n?|```$/gim, '').trim();
    return note.ticketKey
      ? `git add -p\ngit commit -m "feat(${note.ticketKey}): ${draftTitle.trim() || note.title}"\ngit push -u origin ${note.branch || 'HEAD'}`
      : '';
  };

  const getPRTitle = (note: NoteFile): string => {
    if (note.prTitle?.trim()) return note.prTitle.trim();
    const extracted = extractSection(draftContent, /##\s*PR\s*Title[^\n]*\n/i);
    if (extracted) return extracted.split('\n')[0].trim();
    return note.ticketKey ? `feat(${note.ticketKey}): ${draftTitle.trim() || note.title}` : draftTitle.trim();
  };

  const getPRDescription = (note: NoteFile): string => {
    if (note.prDescription?.trim()) return note.prDescription.trim();
    const extracted = extractSection(draftContent, /##\s*PR\s*Description[^\n]*\n/i);
    return extracted || draftContent.trim();
  };

  const copyText = async (value: string, successMessage: string) => {
    if (!value) {
      onNotify('error', n.nothingToCopyToast);
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      onNotify('success', successMessage);
    } catch {
      onNotify('error', n.nothingToCopyToast);
    }
  };

  const handleSave = () => {
    if (!activeNote) return;
    onSaveNote(activeNote.id, {
      title: draftTitle.trim() || activeNote.title,
      content: draftContent,
    });
    onNotify('success', n.savedToast(activeNote.filename));
  };

  const handleOpenPRWithNote = () => {
    if (!activeNote) return;
    onOpenPRModal({
      sourceBranch: activeNote.branch || 'feat/ENG-241-webhook-retry',
      targetBranch: activeNote.targetBranch || 'release/2.19',
      title: getPRTitle(activeNote),
      description: getPRDescription(activeNote),
      ticketKey: activeNote.ticketKey,
    });
  };

  const visibleHandoff = listState === 'empty' ? [] : handoffNotes;
  const visibleDaily = listState === 'empty' ? [] : dailyNotes;

  return (
    <div className="space-y-4">
      {/* Toolbar with state switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCreateNote}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          {n.newNoteBtn}
        </button>

        {showStatePreviewBar && (
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-md">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1.5">
              {cm.previewStateLabel}:
            </span>
            {(
              [
                ['normal', cm.stateNormal],
                ['loading', cm.stateLoading],
                ['empty', cm.stateEmpty],
                ['error', cm.stateError],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setListState(val)}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  listState === val
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main split layout: Left file list, Right editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Note files list */}
        <aside className="lg:col-span-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
          {listState === 'error' ? (
            <div className="p-5 space-y-3 bg-red-50/70 dark:bg-red-950/30">
              <div className="flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{n.errorLoadMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setListState('normal')}
                className="px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800 rounded-md hover:bg-red-100 dark:hover:bg-red-900/40"
              >
                {cm.retry}
              </button>
            </div>
          ) : listState === 'loading' ? (
            <div className="p-4 space-y-3" aria-busy="true">
              <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="h-12 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-12 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-12 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
            </div>
          ) : visibleHandoff.length === 0 && visibleDaily.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">{n.emptyNotes}</p>
              <button
                type="button"
                onClick={() => {
                  setListState('normal');
                  onCreateNote();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                {n.newNoteBtn}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {/* Hand-off notes */}
              <div>
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {n.handoffGroup}
                  </h2>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400">
                    {visibleHandoff.length}
                  </span>
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {visibleHandoff.map((item) => {
                    const selected = activeNote?.id === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onSelectNote(item.id)}
                          className={`w-full text-left px-4 py-3 flex items-start justify-between gap-3 transition-colors ${
                            selected
                              ? 'bg-blue-50/70 dark:bg-blue-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <FileText
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                selected
                                  ? 'text-blue-600 dark:text-blue-400'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                                {item.filename}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {item.title}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                            {item.date}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Daily notes */}
              <div>
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {n.dailyGroup}
                  </h2>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400">
                    {visibleDaily.length}
                  </span>
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {visibleDaily.map((item) => {
                    const selected = activeNote?.id === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onSelectNote(item.id)}
                          className={`w-full text-left px-4 py-3 flex items-start justify-between gap-3 transition-colors ${
                            selected
                              ? 'bg-blue-50/70 dark:bg-blue-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <FileText
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                selected
                                  ? 'text-blue-600 dark:text-blue-400'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                                {item.filename}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {item.title}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                            {item.date}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </aside>

        {/* Right: Editor & Quick PR/Commit Actions */}
        <section className="lg:col-span-8 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
          {!activeNote || listState === 'empty' ? (
            <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {n.selectNoteHint}
            </div>
          ) : (
            <>
              {/* Action buttons above the editor */}
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText(getCommitCommands(activeNote), n.copiedCommitToast)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {n.copyCommitBtn}
                </button>

                <button
                  type="button"
                  onClick={() => copyText(getPRTitle(activeNote), n.copiedPRTitleToast)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {n.copyPRTitleBtn}
                </button>

                <button
                  type="button"
                  onClick={() => copyText(getPRDescription(activeNote), n.copiedPRDescToast)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {n.copyPRDescBtn}
                </button>

                <button
                  type="button"
                  onClick={handleOpenPRWithNote}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 ml-auto"
                >
                  <GitPullRequest className="w-3.5 h-3.5" />
                  {n.openPRWithItBtn}
                </button>
              </div>

              {/* Editor body */}
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder={n.titlePlaceholder}
                      className="w-full px-3 py-2 text-sm font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {activeNote.filename} · {activeNote.date}
                    </span>
                    <button
                      type="button"
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {n.saveBtn}
                    </button>
                  </div>
                </div>

                <textarea
                  rows={18}
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  placeholder={n.editorPlaceholder}
                  className="w-full p-4 font-mono text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                />
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
