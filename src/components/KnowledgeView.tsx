import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Plus,
  Save,
  Search,
  Star,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DesignVersion,
  KnowledgeCategory,
  KnowledgeEntry,
  KnowledgeEntryKind,
} from '../types';
import { formatRelativeDate, isSafeExternalUrl } from '../lib/storage';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface KnowledgeViewProps {
  lang: Language;
  designVersion?: DesignVersion;
  showStatePreviewBar?: boolean;
  entries: KnowledgeEntry[];
  onAddEntry: (entry: Omit<KnowledgeEntry, 'id' | 'updatedAt'>) => string;
  onUpdateEntry: (id: string, patch: Partial<KnowledgeEntry>) => void;
  onDeleteEntry: (id: string) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  addSignal: number;
  initialSelectedId?: string | null;
  onClearInitialSelected?: () => void;
}

type ListPreviewState = 'normal' | 'loading' | 'empty' | 'error';
type KindFilter = 'all' | 'docs' | 'links';

const CATEGORIES: KnowledgeCategory[] = [
  'agent_rules',
  'architecture',
  'confluence',
  'runbook',
  'api',
  'onboarding',
  'links',
];

const KINDS: KnowledgeEntryKind[] = ['confluence', 'wiki', 'link', 'agent_rules'];

const KIND_BADGE_STYLE: Record<KnowledgeEntryKind, string> = {
  confluence: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  wiki: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  link: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  agent_rules: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
};

function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function renderInlineCode(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[0.85em] text-slate-900 dark:text-slate-100"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function SafeWikiPreview({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: Array<
    | { type: 'h1' | 'h2' | 'p'; text: string }
    | { type: 'ul'; items: string[] }
    | { type: 'code'; code: string }
  > = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      blocks.push({ type: 'code', code: codeLines.join('\n') });
      i += 1;
      continue;
    }

    if (line.startsWith('# ')) {
      blocks.push({ type: 'h1', text: line.slice(2).trim() });
      i += 1;
      continue;
    }

    if (line.startsWith('## ')) {
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
      i += 1;
      continue;
    }

    if (line.trim().startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        items.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (line.trim()) {
      blocks.push({ type: 'p', text: line.trim() });
    }
    i += 1;
  }

  if (blocks.length === 0) {
    return <p className="text-xs text-slate-400 dark:text-slate-500">—</p>;
  }

  return (
    <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === 'h1') {
          return (
            <h3
              key={idx}
              className="text-base font-bold text-slate-900 dark:text-slate-50 pt-1"
            >
              {block.text}
            </h3>
          );
        }
        if (block.type === 'h2') {
          return (
            <h4
              key={idx}
              className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 pt-2"
            >
              {block.text}
            </h4>
          );
        }
        if (block.type === 'code') {
          return (
            <pre
              key={idx}
              className="p-3.5 rounded-md bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed"
            >
              {block.code}
            </pre>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1.5 text-sm">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineCode(item)}</li>
              ))}
            </ul>
          );
        }
        return <p key={idx}>{renderInlineCode(block.text)}</p>;
      })}
    </div>
  );
}

export function KnowledgeView({
  lang,
  designVersion = 'v1',
  showStatePreviewBar = true,
  entries,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onNotify,
  addSignal,
  initialSelectedId,
  onClearInitialSelected,
}: KnowledgeViewProps) {
  const t = TRANSLATIONS[lang];
  const k = t.knowledge;
  const cm = t.common;
  const v3 = t.v3;
  const isV3 = designVersion === 'v2';

  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<KnowledgeCategory | 'all'>('all');
  const [rawListState, setListState] = useState<ListPreviewState>('normal');
  const listState: ListPreviewState = showStatePreviewBar ? rawListState : 'normal';
  const [selectedId, setSelectedId] = useState<string>(initialSelectedId || entries[0]?.id || '');
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      setViewMode('preview');
      onClearInitialSelected?.();
    }
  }, [initialSelectedId, onClearInitialSelected]);

  // Selected entry editor state
  const [draftTitle, setDraftTitle] = useState('');
  const [draftKind, setDraftKind] = useState<KnowledgeEntryKind>('confluence');
  const [draftCategory, setDraftCategory] = useState<KnowledgeCategory>('architecture');
  const [draftSpace, setDraftSpace] = useState('');
  const [draftUrl, setDraftUrl] = useState('');
  const [draftTags, setDraftTags] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [editUrlError, setEditUrlError] = useState<string | null>(null);

  // Add entry modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newKind, setNewKind] = useState<KnowledgeEntryKind>('confluence');
  const [newCategory, setNewCategory] = useState<KnowledgeCategory>('confluence');
  const [newTitle, setNewTitle] = useState('');
  const [newSpace, setNewSpace] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newTags, setNewTags] = useState('');
  const [newContent, setNewContent] = useState('');
  const [addUrlError, setAddUrlError] = useState<string | null>(null);

  const lastAddSignalRef = useRef(addSignal);

  useEffect(() => {
    if (addSignal > lastAddSignalRef.current) {
      lastAddSignalRef.current = addSignal;
      setAddUrlError(null);
      setShowAddModal(true);
    }
  }, [addSignal]);

  const filteredEntries = useMemo(() => {
    if (listState === 'empty') return [];
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      if (kindFilter === 'docs' && item.kind === 'link') return false;
      if (kindFilter === 'links' && item.kind !== 'link') return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        (item.url || '').toLowerCase().includes(q) ||
        (item.space || '').toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [entries, kindFilter, categoryFilter, search, listState]);

  const pinnedEntries = useMemo(
    () => filteredEntries.filter((e) => e.pinned),
    [filteredEntries]
  );

  const otherEntries = useMemo(
    () => filteredEntries.filter((e) => !e.pinned),
    [filteredEntries]
  );

  const activeEntry = useMemo(
    () =>
      filteredEntries.find((item) => item.id === selectedId) ||
      pinnedEntries[0] ||
      otherEntries[0] ||
      null,
    [filteredEntries, selectedId, pinnedEntries, otherEntries]
  );

  useEffect(() => {
    setConfirmDeleteId(null);
    setEditUrlError(null);
    if (activeEntry) {
      setDraftTitle(activeEntry.title);
      setDraftKind(activeEntry.kind);
      setDraftCategory(activeEntry.category);
      setDraftSpace(activeEntry.space || '');
      setDraftUrl(activeEntry.url || '');
      setDraftTags(activeEntry.tags.join(', '));
      setDraftContent(activeEntry.content);
    }
  }, [activeEntry]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    const cleanUrl = newUrl.trim();
    if (!cleanTitle) return;

    if (newKind === 'link' && !isSafeExternalUrl(cleanUrl)) {
      setAddUrlError(k.invalidUrlError);
      return;
    }
    if (cleanUrl && !isSafeExternalUrl(cleanUrl)) {
      setAddUrlError(k.invalidUrlError);
      return;
    }

    const createdId = onAddEntry({
      kind: newKind,
      category: newCategory,
      title: cleanTitle,
      space: newSpace.trim() || undefined,
      url: cleanUrl || undefined,
      tags: parseTags(newTags),
      content: newContent.trim(),
      pinned: false,
    });

    setSelectedId(createdId);
    setViewMode('preview');
    setShowAddModal(false);
    setNewTitle('');
    setNewSpace('');
    setNewUrl('');
    setNewTags('');
    setNewContent('');
    setAddUrlError(null);
    onNotify('success', k.createdToast(cleanTitle));
  };

  const handleSaveActive = () => {
    if (!activeEntry) return;
    const cleanTitle = draftTitle.trim() || activeEntry.title;
    const cleanUrl = draftUrl.trim();

    if (draftKind === 'link' && !isSafeExternalUrl(cleanUrl)) {
      setEditUrlError(k.invalidUrlError);
      return;
    }
    if (cleanUrl && !isSafeExternalUrl(cleanUrl)) {
      setEditUrlError(k.invalidUrlError);
      return;
    }

    setEditUrlError(null);
    onUpdateEntry(activeEntry.id, {
      title: cleanTitle,
      kind: draftKind,
      category: draftCategory,
      space: draftSpace.trim() || undefined,
      url: cleanUrl || undefined,
      tags: parseTags(draftTags),
      content: draftContent,
      updatedAt: new Date().toISOString(),
    });
    setViewMode('preview');
    onNotify('success', k.savedToast(cleanTitle));
  };

  const handleCopyText = async (value: string, toastMsg: string) => {
    if (!value.trim()) return;
    try {
      await navigator.clipboard.writeText(value);
      onNotify('success', toastMsg);
    } catch {
      // ignore
    }
  };

  const renderEntryIcon = (kind: KnowledgeEntryKind, active: boolean) => {
    const colorClass = active
      ? 'text-blue-600 dark:text-blue-400'
      : 'text-slate-400 dark:text-slate-500';
    if (kind === 'link') return <Link2 className={`w-4 h-4 shrink-0 mt-0.5 ${colorClass}`} />;
    if (kind === 'confluence') {
      return <BookOpen className={`w-4 h-4 shrink-0 mt-0.5 ${colorClass}`} />;
    }
    if (kind === 'agent_rules') {
      return <Terminal className={`w-4 h-4 shrink-0 mt-0.5 ${colorClass}`} />;
    }
    return <FileText className={`w-4 h-4 shrink-0 mt-0.5 ${colorClass}`} />;
  };

  const renderSidebarRow = (item: KnowledgeEntry) => {
    const selected = activeEntry?.id === item.id;
    return (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => {
            setSelectedId(item.id);
            setViewMode('preview');
          }}
          className={`w-full text-left px-4 py-3 flex items-start justify-between gap-2.5 transition-colors ${
            selected
              ? 'bg-blue-50/70 dark:bg-blue-950/30'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {renderEntryIcon(item.kind, selected)}
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                {item.title}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${KIND_BADGE_STYLE[item.kind]}`}
                >
                  {t.knowledgeKinds[item.kind]}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {t.knowledgeCategories[item.category]}
                </span>
              </div>
            </div>
          </div>

          <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500 shrink-0 mt-0.5">
            {formatRelativeDate(item.updatedAt, lang)}
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top toolbar: Search + Kind filter + Add + State switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 min-w-[240px] max-w-2xl flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={k.searchPlaceholder}
              aria-label={k.searchAria}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            {(
              [
                ['all', k.filterAll],
                ['docs', k.filterDocs],
                ['links', k.filterLinks],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setKindFilter(val)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  kindFilter === val
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setAddUrlError(null);
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {k.addBtn}
          </button>
        </div>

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

      {/* Category strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            categoryFilter === 'all'
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          {k.allCategories}
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              categoryFilter === cat
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {t.knowledgeCategories[cat]}
          </button>
        ))}
      </div>

      {/* V3 Agent Rules auto-injection callout */}
      {isV3 && (
        <div className="px-4 py-2.5 rounded-lg border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 flex items-center gap-2.5 text-xs text-indigo-800 dark:text-indigo-200">
          <Terminal className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>{v3.agentRulesBanner}</span>
        </div>
      )}

      {/* Main split workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Knowledge directory */}
        <aside className="lg:col-span-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
          {listState === 'error' ? (
            <div className="p-5 space-y-3 bg-red-50/70 dark:bg-red-950/30">
              <div className="flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{k.errorLoadMsg}</span>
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
              <div className="h-14 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-14 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              <div className="h-14 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="p-8 text-center space-y-2.5">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {k.emptyTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{k.emptyDesc}</p>
              <button
                type="button"
                onClick={() => {
                  setListState('normal');
                  setShowAddModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                {k.addBtn}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {pinnedEntries.length > 0 && (
                <div>
                  <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                      {k.pinnedGroup}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">
                      {pinnedEntries.length}
                    </span>
                  </div>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {pinnedEntries.map(renderSidebarRow)}
                  </ul>
                </div>
              )}

              {otherEntries.length > 0 && (
                <div>
                  <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {k.allEntriesGroup}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">
                      {otherEntries.length}
                    </span>
                  </div>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {otherEntries.map(renderSidebarRow)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Right: Viewer & Editor */}
        <section className="lg:col-span-8 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
          {!activeEntry || listState === 'empty' ? (
            <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {k.selectEntryHint}
            </div>
          ) : (
            <>
              {/* Header action bar */}
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-2.5">
                <div className="inline-flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-md">
                  <button
                    type="button"
                    onClick={() => setViewMode('preview')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      viewMode === 'preview'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {k.modePreview}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('edit')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      viewMode === 'edit'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {k.modeEdit}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateEntry(activeEntry.id, { pinned: !activeEntry.pinned })
                    }
                    aria-label={activeEntry.pinned ? k.unpinAria : k.pinAria}
                    className={`p-1.5 rounded-md border transition-colors ${
                      activeEntry.pinned
                        ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-500'
                        : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${activeEntry.pinned ? 'fill-current' : ''}`} />
                  </button>

                  {activeEntry.content && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(activeEntry.content, k.copiedContentToast)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {k.copyContentBtn}
                    </button>
                  )}

                  {confirmDeleteId === activeEntry.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteEntry(activeEntry.id);
                          setConfirmDeleteId(null);
                          onNotify('success', k.deletedToast);
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap"
                      >
                        {k.confirmDeleteBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                      >
                        {cm.cancel}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeEntry.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {k.deleteBtn}
                    </button>
                  )}
                </div>
              </div>

              {viewMode === 'preview' ? (
                <div className="p-6 space-y-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${KIND_BADGE_STYLE[activeEntry.kind]}`}
                      >
                        {t.knowledgeKinds[activeEntry.kind]}
                      </span>
                      {isV3 && activeEntry.kind === 'agent_rules' && activeEntry.pinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-900/60">
                          <Terminal className="w-3 h-3" />
                          {v3.agentRulesInjectedBadge}
                        </span>
                      )}
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {t.knowledgeCategories[activeEntry.category]}
                      </span>
                      {activeEntry.space && (
                        <>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {activeEntry.space}
                          </span>
                        </>
                      )}
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatRelativeDate(activeEntry.updatedAt, lang)}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
                      {activeEntry.title}
                    </h2>

                    {activeEntry.tags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {activeEntry.tags.map((tag) => (
                          <span
                            key={tag}
                            className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Link / Confluence URL banner */}
                  {activeEntry.url && isSafeExternalUrl(activeEntry.url) && (
                    <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <Link2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span className="font-mono text-xs text-slate-700 dark:text-slate-300 truncate">
                          {activeEntry.url}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyText(activeEntry.url!, k.copiedUrlToast)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                        >
                          <Copy className="w-3 h-3" />
                          {k.copyUrlBtn}
                        </button>
                        <a
                          href={activeEntry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors whitespace-nowrap"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {k.openLinkBtn}
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Wiki / Confluence body */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <SafeWikiPreview content={activeEntry.content} />
                  </div>
                </div>
              ) : (
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        {k.kindLabel}
                      </label>
                      <select
                        value={draftKind}
                        onChange={(e) => setDraftKind(e.target.value as KnowledgeEntryKind)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {KINDS.map((kind) => (
                          <option key={kind} value={kind}>
                            {t.knowledgeKinds[kind]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        {k.categoryLabel}
                      </label>
                      <select
                        value={draftCategory}
                        onChange={(e) => setDraftCategory(e.target.value as KnowledgeCategory)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {t.knowledgeCategories[cat]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        {k.spaceLabel}
                      </label>
                      <input
                        type="text"
                        value={draftSpace}
                        onChange={(e) => setDraftSpace(e.target.value)}
                        placeholder={k.spacePlaceholder}
                        className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      {k.titleLabel}
                    </label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        {draftKind === 'link' ? k.urlLabel : k.urlOptionalLabel}
                      </label>
                      <input
                        type="url"
                        value={draftUrl}
                        onChange={(e) => {
                          setDraftUrl(e.target.value);
                          setEditUrlError(null);
                        }}
                        placeholder={k.urlPlaceholder}
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      {editUrlError && (
                        <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                          {editUrlError}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        {k.tagsLabel}
                      </label>
                      <input
                        type="text"
                        value={draftTags}
                        onChange={(e) => setDraftTags(e.target.value)}
                        placeholder={k.tagsPlaceholder}
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      {k.contentLabel}
                    </label>
                    <textarea
                      rows={14}
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      placeholder={k.contentPlaceholder}
                      className="w-full p-3.5 font-mono text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                    >
                      {cm.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveActive}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {cm.save}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Add Entry Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-knowledge-title"
        >
          <div className="w-full max-w-2xl rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <h2
                id="add-knowledge-title"
                className="text-sm font-semibold text-slate-900 dark:text-slate-50"
              >
                {k.modalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label={cm.close}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              {/* Entry kind selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {KINDS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      setNewKind(kind);
                      setAddUrlError(null);
                      if (kind === 'link') setNewCategory('links');
                      else if (kind === 'confluence') setNewCategory('confluence');
                      else if (kind === 'agent_rules') setNewCategory('agent_rules');
                    }}
                    className={`px-3 py-2 rounded-md border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      newKind === kind
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    {kind === 'confluence' && <BookOpen className="w-3.5 h-3.5 shrink-0" />}
                    {kind === 'wiki' && <FileText className="w-3.5 h-3.5 shrink-0" />}
                    {kind === 'link' && <Link2 className="w-3.5 h-3.5 shrink-0" />}
                    {kind === 'agent_rules' && <Terminal className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{t.knowledgeKinds[kind]}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {k.titleLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={k.titlePlaceholder}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {k.categoryLabel}
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as KnowledgeCategory)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.knowledgeCategories[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {newKind === 'link' ? k.urlLabel : k.urlOptionalLabel}
                  </label>
                  <input
                    type="url"
                    required={newKind === 'link'}
                    value={newUrl}
                    onChange={(e) => {
                      setNewUrl(e.target.value);
                      setAddUrlError(null);
                    }}
                    placeholder={k.urlPlaceholder}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  {addUrlError && (
                    <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                      {addUrlError}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {k.spaceLabel}
                  </label>
                  <input
                    type="text"
                    value={newSpace}
                    onChange={(e) => setNewSpace(e.target.value)}
                    placeholder={k.spacePlaceholder}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {k.tagsLabel}
                </label>
                <input
                  type="text"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder={k.tagsPlaceholder}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {k.contentLabel}
                </label>
                <textarea
                  rows={7}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder={k.contentPlaceholder}
                  className="w-full p-3 font-mono text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                >
                  {cm.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                >
                  {k.createBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
