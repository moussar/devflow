import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Search, Star, X } from 'lucide-react';
import type { CommandRunStatus, DevCommandItem } from '../types';
import { TRANSLATIONS, type Language } from '../lib/i18n';
import { resolveCommandTemplate } from './CommandsView';

interface CommandPaletteModalProps {
  lang: Language;
  open: boolean;
  commands: DevCommandItem[];
  onClose: () => void;
  onRunCommand: (cmd: DevCommandItem, resolvedCommand: string) => void;
}

const RUN_STATUS_PILL: Record<CommandRunStatus, string> = {
  passed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  failed: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
  running: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
};

export function CommandPaletteModal({
  lang,
  open,
  commands,
  onClose,
  onRunCommand,
}: CommandPaletteModalProps) {
  const t = TRANSLATIONS[lang];
  const c = t.commands;
  const cm = t.common;

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...commands].sort((a, b) => Number(b.pinned) - Number(a.pinned));
    if (!q) return sorted;
    return sorted.filter((cmd) => {
      const resolved = resolveCommandTemplate(cmd).toLowerCase();
      return (
        cmd.name.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        cmd.family.toLowerCase().includes(q) ||
        resolved.includes(q)
      );
    });
  }, [commands, query]);

  useEffect(() => {
    if (activeIndex >= matches.length) {
      setActiveIndex(0);
    }
  }, [matches.length, activeIndex]);

  if (!open) return null;

  const handleRunItem = (cmd: DevCommandItem) => {
    onRunCommand(cmd, resolveCommandTemplate(cmd));
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (matches.length ? (idx + 1) % matches.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) => (matches.length ? (idx - 1 + matches.length) % matches.length : 0));
    } else if (e.key === 'Enter' && matches[activeIndex]) {
      e.preventDefault();
      handleRunItem(matches[activeIndex]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/50"
      role="dialog"
      aria-modal="true"
      aria-label={c.paletteTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-lg"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={c.palettePlaceholder}
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={cm.close}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results list */}
        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          {matches.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {c.paletteEmpty}
            </p>
          ) : (
            matches.map((cmd, idx) => {
              const active = idx === activeIndex;
              const resolved = resolveCommandTemplate(cmd);
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleRunItem(cmd)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    active
                      ? 'bg-blue-50/80 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2">
                      {cmd.pinned && (
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-current shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {cmd.name}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                        {t.commandFamilies[cmd.family]}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {resolved}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {cmd.lastRunStatus && (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${RUN_STATUS_PILL[cmd.lastRunStatus]}`}
                      >
                        {t.commandRunStatuses[cmd.lastRunStatus]}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 rounded">
                      <Play className="w-3 h-3" />
                      {c.runBtn}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer hint */}
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>{c.paletteHint}</span>
          <span className="font-mono">{c.paletteShortcut}</span>
        </div>
      </div>
    </div>
  );
}
