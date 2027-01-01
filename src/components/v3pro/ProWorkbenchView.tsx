import { useState } from 'react';
import { Check, Copy, Play, Plus, Star, Zap } from 'lucide-react';
import type {
  ClaudeLaunchTarget,
  DesignVersion,
  DevCommandItem,
  E2ETestSpec,
  JiraTicket,
  WorkState,
} from '../../types';
import { TRANSLATIONS, type Language } from '../../lib/i18n';
import { WorkView } from '../WorkView';
import { CommandsView, resolveCommandTemplate } from '../CommandsView';
import { E2EStudioView } from './E2EStudioView';

export type WorkbenchSubTab = 'git' | 'checks' | 'run' | 'e2e' | 'commands';

interface ProWorkbenchViewProps {
  lang: Language;
  designVersion: DesignVersion;
  subTab: WorkbenchSubTab;
  onChangeSubTab: (tab: WorkbenchSubTab) => void;
  showPreviewStates: boolean;
  showStatePreviewBar: boolean;
  workState: WorkState;
  tickets: JiraTicket[];
  commands: DevCommandItem[];
  e2eSpecs: E2ETestSpec[];
  onUpdateE2ESpecs: (updater: (prev: E2ETestSpec[]) => E2ETestSpec[]) => void;
  onUpdateWorkState: (updater: (prev: WorkState) => WorkState) => void;
  onLaunchAgent: (target: ClaudeLaunchTarget) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  initialTicket: JiraTicket | null;
  onClearInitialTicket: () => void;
  fetchSignal: number;
  onTogglePinCommand: (id: string) => void;
  onRunCommand: (cmd: DevCommandItem, resolvedCommand: string) => void;
  onAddCommand?: (data: Omit<DevCommandItem, 'id'>) => void;
  onDeleteCommand?: (id: string) => void;
  onOpenPalette: () => void;
}

export function ProWorkbenchView({
  lang,
  designVersion,
  subTab,
  onChangeSubTab,
  showPreviewStates,
  showStatePreviewBar,
  workState,
  tickets,
  commands,
  e2eSpecs,
  onUpdateE2ESpecs,
  onUpdateWorkState,
  onLaunchAgent,
  onNotify,
  initialTicket,
  onClearInitialTicket,
  fetchSignal,
  onTogglePinCommand,
  onRunCommand,
  onAddCommand,
  onDeleteCommand,
  onOpenPalette,
}: ProWorkbenchViewProps) {
  const t = TRANSLATIONS[lang];
  const pro = t.pro;
  const c = t.commands;
  const failingCount = (workState.failingJestSpecs || []).length;
  const failingE2ECount = e2eSpecs.filter((s) => s.status === 'failed').length;
  const pinnedCommands = commands.filter((cmd) => cmd.pinned);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleQuickCopy = (cmdId: string, resolved: string) => {
    void navigator.clipboard?.writeText(resolved);
    setCopiedId(cmdId);
    onNotify('success', c.copiedToast);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === cmdId ? null : cur));
    }, 1400);
  };

  return (
    <div className="space-y-4">
      {/* Unified Workbench Segmented Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={pro.pillarWorkbench}
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg"
        >
          {(
            [
              { id: 'git', label: pro.workbenchGitTab },
              {
                id: 'checks',
                label:
                  failingCount > 0
                    ? `${pro.workbenchNxTab} (${failingCount})`
                    : pro.workbenchNxTab,
              },
              { id: 'run', label: pro.workbenchRoboTab },
              {
                id: 'e2e',
                label:
                  failingE2ECount > 0
                    ? `${pro.workbenchE2ETab} (${failingE2ECount})`
                    : pro.workbenchE2ETab,
              },
              {
                id: 'commands',
                label:
                  commands.length > 0
                    ? `${pro.workbenchCommandsTab} (${commands.length})`
                    : pro.workbenchCommandsTab,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={subTab === item.id}
              onClick={() => onChangeSubTab(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subTab === item.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick-Launch Pinned Commands Strip (visible inside working Atelier tabs) */}
      {subTab !== 'commands' && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 pr-2 border-r border-slate-200 dark:border-slate-800">
            <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{c.quickBarTitle}</span>
          </div>

          <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto">
            {pinnedCommands.length === 0 ? (
              <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
                {c.quickBarEmptyHint}
              </span>
            ) : (
              pinnedCommands.map((cmd) => {
                const resolved = resolveCommandTemplate(cmd);
                const isCopied = copiedId === cmd.id;
                return (
                  <div
                    key={cmd.id}
                    className="group inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-950 hover:border-blue-400 dark:hover:border-blue-700 transition-colors shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => onRunCommand(cmd, resolved)}
                      title={`$ ${resolved}`}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 whitespace-nowrap"
                    >
                      <Play className="w-2.5 h-2.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{cmd.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickCopy(cmd.id, resolved)}
                      title={c.copyCmdBtn}
                      aria-label={c.copyCmdBtn}
                      className="pr-2 pl-1 py-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                    >
                      {isCopied ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={() => onChangeSubTab('commands')}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {pinnedCommands.length === 0 ? (
              <Star className="w-3 h-3" />
            ) : (
              <Plus className="w-3 h-3" />
            )}
            <span>{c.quickBarManageBtn}</span>
          </button>
        </div>
      )}

      {subTab === 'commands' ? (
        <CommandsView
          lang={lang}
          showStatePreviewBar={showStatePreviewBar}
          commands={commands}
          availableBranches={workState.branches.map((b) => b.name)}
          onTogglePin={onTogglePinCommand}
          onRunCommand={onRunCommand}
          onOpenPalette={onOpenPalette}
          onAddCommand={onAddCommand}
          onDeleteCommand={onDeleteCommand}
          onNotify={onNotify}
        />
      ) : subTab === 'e2e' ? (
        <E2EStudioView
          lang={lang}
          specs={e2eSpecs}
          tickets={tickets}
          onUpdateSpecs={onUpdateE2ESpecs}
          onLaunchAgent={onLaunchAgent}
          onNotify={onNotify}
        />
      ) : (
        <WorkView
          lang={lang}
          designVersion={designVersion}
          showPreviewStates={showPreviewStates}
          workState={workState}
          tickets={tickets}
          onUpdateWorkState={onUpdateWorkState}
          onLaunchAgent={onLaunchAgent}
          onNotify={onNotify}
          initialTicket={initialTicket}
          onClearInitialTicket={onClearInitialTicket}
          initialTab={subTab}
          onClearInitialTab={() => {}}
          fetchSignal={fetchSignal}
        />
      )}
    </div>
  );
}
