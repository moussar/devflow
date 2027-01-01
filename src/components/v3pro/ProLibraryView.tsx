import type { DesignVersion, KnowledgeEntry, NoteFile, OpenPRDraft } from '../../types';
import { TRANSLATIONS, type Language } from '../../lib/i18n';
import { NotesView } from '../NotesView';
import { KnowledgeView } from '../KnowledgeView';

export type LibrarySubTab = 'notes' | 'knowledge';

interface ProLibraryViewProps {
  lang: Language;
  designVersion: DesignVersion;
  subTab: LibrarySubTab;
  onChangeSubTab: (tab: LibrarySubTab) => void;
  showStatePreviewBar: boolean;
  notes: NoteFile[];
  selectedNoteId: string;
  onSelectNote: (id: string) => void;
  onSaveNote: (id: string, patch: Partial<NoteFile>) => void;
  onCreateNote: () => void;
  onOpenPRModal: (draft?: OpenPRDraft) => void;
  newNoteSignal: number;
  knowledge: KnowledgeEntry[];
  onAddKnowledge: (data: Omit<KnowledgeEntry, 'id' | 'updatedAt'>) => string;
  onUpdateKnowledge: (id: string, patch: Partial<KnowledgeEntry>) => void;
  onDeleteKnowledge: (id: string) => void;
  addKnowledgeSignal: number;
  initialKnowledgeId: string | null;
  onClearInitialKnowledge: () => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
}

export function ProLibraryView({
  lang,
  designVersion,
  subTab,
  onChangeSubTab,
  showStatePreviewBar,
  notes,
  selectedNoteId,
  onSelectNote,
  onSaveNote,
  onCreateNote,
  onOpenPRModal,
  newNoteSignal,
  knowledge,
  onAddKnowledge,
  onUpdateKnowledge,
  onDeleteKnowledge,
  addKnowledgeSignal,
  initialKnowledgeId,
  onClearInitialKnowledge,
  onNotify,
}: ProLibraryViewProps) {
  const pro = TRANSLATIONS[lang].pro;

  return (
    <div className="space-y-5">
      {/* Unified Library Segmented Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={pro.pillarLibrary}
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'notes'}
            onClick={() => onChangeSubTab('notes')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'notes'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {pro.libraryNotesTab}
            <span className="ml-1.5 font-mono text-[11px] tabular-nums text-slate-400">
              {notes.length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'knowledge'}
            onClick={() => onChangeSubTab('knowledge')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'knowledge'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {pro.libraryKnowledgeTab}
            <span className="ml-1.5 font-mono text-[11px] tabular-nums text-slate-400">
              {knowledge.length}
            </span>
          </button>
        </div>
      </div>

      {subTab === 'notes' ? (
        <NotesView
          lang={lang}
          showStatePreviewBar={showStatePreviewBar}
          notes={notes}
          selectedNoteId={selectedNoteId}
          onSelectNote={onSelectNote}
          onSaveNote={onSaveNote}
          onCreateNote={onCreateNote}
          onOpenPRModal={onOpenPRModal}
          onNotify={onNotify}
          newNoteSignal={newNoteSignal}
        />
      ) : (
        <KnowledgeView
          lang={lang}
          designVersion={designVersion}
          showStatePreviewBar={showStatePreviewBar}
          entries={knowledge}
          onAddEntry={onAddKnowledge}
          onUpdateEntry={onUpdateKnowledge}
          onDeleteEntry={onDeleteKnowledge}
          onNotify={onNotify}
          addSignal={addKnowledgeSignal}
          initialSelectedId={initialKnowledgeId}
          onClearInitialSelected={onClearInitialKnowledge}
        />
      )}
    </div>
  );
}
