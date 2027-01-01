import { useMemo, useState } from 'react';
import {
  Compass,
  FileText,
  GitBranch,
  GitPullRequest,
  MessageSquare,
  Plus,
  Terminal,
} from 'lucide-react';
import type {
  BitbucketPR,
  ClaudeLaunchTarget,
  DesignVersion,
  IntegrationStatus,
  JiraSprint,
  JiraTicket,
  KnowledgeEntry,
  OpenPRDraft,
  PendingConfirmation,
} from '../../types';
import { TRANSLATIONS, type Language } from '../../lib/i18n';
import { JiraView } from '../JiraView';
import { BitbucketView } from '../BitbucketView';

export type DeliverySubTab = 'split' | 'jira' | 'bitbucket';

interface ProDeliveryViewProps {
  lang: Language;
  designVersion: DesignVersion;
  subTab: DeliverySubTab;
  onChangeSubTab: (tab: DeliverySubTab) => void;
  showPreviewStates: boolean;
  showStatePreviewBar: boolean;
  sprints: JiraSprint[];
  tickets: JiraTicket[];
  prs: BitbucketPR[];
  knowledge: KnowledgeEntry[];
  activeMissionTicketId?: string;
  onAddTicket: (data: Omit<JiraTicket, 'id' | 'updatedAt' | 'source'>) => void;
  onUpdateTicket: (id: string, patch: Partial<JiraTicket>) => void;
  onStartTicketWork: (ticket: JiraTicket) => void;
  onOpenTicketNotes: (ticket: JiraTicket) => void;
  onOpenKnowledgeEntry: (entryId: string) => void;
  onLaunchAgent: (target: ClaudeLaunchTarget) => void;
  onRequestConfirm: (pending: PendingConfirmation) => void;
  onNotify: (kind: 'success' | 'error', message: string) => void;
  onStartMission: (ticket: JiraTicket) => void;
  onHandoffToPR: (ticket: JiraTicket) => void;
  onUpdatePR: (id: string, patch: Partial<BitbucketPR>) => void;
  onOpenPRModal: (draft?: OpenPRDraft) => void;
  integrationStatus: IntegrationStatus;
  syncingJira: boolean;
  jiraSyncError: string | null;
  onSyncJira: () => void;
  syncingBitbucket: boolean;
  bitbucketSyncError: string | null;
  onSyncBitbucket: () => void;
  showAddTicketForm: boolean;
  setShowAddTicketForm: (show: boolean) => void;
  initialOpenTicketId: string | null;
  onClearInitialOpenTicket: () => void;
}

export function ProDeliveryView({
  lang,
  designVersion,
  subTab,
  onChangeSubTab,
  showPreviewStates,
  showStatePreviewBar,
  sprints,
  tickets,
  prs,
  knowledge,
  activeMissionTicketId,
  onAddTicket,
  onUpdateTicket,
  onStartTicketWork,
  onOpenTicketNotes,
  onOpenKnowledgeEntry,
  onLaunchAgent,
  onRequestConfirm,
  onNotify,
  onStartMission,
  onHandoffToPR,
  onUpdatePR,
  onOpenPRModal,
  integrationStatus,
  syncingJira,
  jiraSyncError,
  onSyncJira,
  syncingBitbucket,
  bitbucketSyncError,
  onSyncBitbucket,
  showAddTicketForm,
  setShowAddTicketForm,
  initialOpenTicketId,
  onClearInitialOpenTicket,
}: ProDeliveryViewProps) {
  const t = TRANSLATIONS[lang];
  const pro = t.pro;
  const v3 = t.v3;

  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    activeMissionTicketId || tickets[0]?.id || ''
  );
  const [filterLinkedOnly, setFilterLinkedOnly] = useState<boolean>(false);

  const openTickets = useMemo(() => tickets.filter((tk) => tk.status !== 'done'), [tickets]);
  const selectedTicket = useMemo(
    () => tickets.find((tk) => tk.id === selectedTicketId) || openTickets[0] || null,
    [tickets, selectedTicketId, openTickets]
  );

  const openPRs = useMemo(() => prs.filter((p) => p.reviewStatus !== 'merged'), [prs]);
  const displayedPRs = useMemo(() => {
    if (!filterLinkedOnly || !selectedTicket) return openPRs;
    return openPRs.filter(
      (pr) =>
        pr.ticketKey?.toUpperCase() === selectedTicket.key.toUpperCase() ||
        pr.sourceBranch.toLowerCase().includes(selectedTicket.key.toLowerCase()) ||
        pr.title.toUpperCase().includes(selectedTicket.key.toUpperCase())
    );
  }, [filterLinkedOnly, openPRs, selectedTicket]);

  return (
    <div className="space-y-5">
      {/* Unified Delivery Segmented Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={pro.pillarDelivery}
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg"
        >
          {(
            [
              { id: 'split', label: pro.deliverySplitTab },
              { id: 'jira', label: `${pro.deliveryJiraTab} (${openTickets.length})` },
              { id: 'bitbucket', label: `${pro.deliveryBitbucketTab} (${openPRs.length})` },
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

        {subTab === 'split' && (
          <p className="text-xs text-slate-500 dark:text-slate-400">{pro.splitSelectHint}</p>
        )}
      </div>

      {/* SPLIT FLOW: Linked Jira Tickets ↔ Bitbucket PRs */}
      {subTab === 'split' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Pane: Active Sprint Tickets */}
          <section className="xl:col-span-6 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {pro.splitTicketsHeader}
                <span className="ml-2 font-mono text-xs tabular-nums text-slate-400">
                  {openTickets.length}
                </span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowAddTicketForm(true);
                  onChangeSubTab('jira');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.headerActions.trackTicket}
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {openTickets.map((ticket) => {
                const isSelected = selectedTicket?.id === ticket.id;
                const isActiveMission = activeMissionTicketId === ticket.id;
                const linkedCount = openPRs.filter(
                  (p) =>
                    p.ticketKey?.toUpperCase() === ticket.key.toUpperCase() ||
                    p.sourceBranch.toLowerCase().includes(ticket.key.toLowerCase())
                ).length;

                return (
                  <div
                    key={ticket.id}
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={`px-5 py-3.5 cursor-pointer transition-colors space-y-2 ${
                      isSelected
                        ? 'bg-blue-50/50 dark:bg-blue-950/25'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                            {ticket.key}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{t.ticketStatus[ticket.status]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ticket.component}</span>
                          {isActiveMission && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-blue-600 dark:text-blue-400">
                                {v3.activeMissionBadge}
                              </span>
                            </>
                          )}
                          {linkedCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-emerald-700 dark:text-emerald-400">
                                {linkedCount} PR
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-1">
                          {ticket.title}
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-1.5 pt-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!isActiveMission && (
                        <button
                          type="button"
                          onClick={() => onStartMission(ticket)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950 rounded transition-colors whitespace-nowrap"
                        >
                          <Compass className="w-3 h-3" />
                          {v3.startMissionBtn}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchAgent({
                            type: 'ticket',
                            provider: 'claude',
                            ticket,
                            mode: 'implement',
                          })
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                      >
                        <Terminal className="w-3 h-3" />
                        Claude
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchAgent({
                            type: 'ticket',
                            provider: 'opencode',
                            ticket,
                            mode: 'implement',
                          })
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                      >
                        OpenCode
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartTicketWork(ticket)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                      >
                        <GitBranch className="w-3 h-3" />
                        {t.jira.actionStart}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenTicketNotes(ticket)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                      >
                        <FileText className="w-3 h-3" />
                        {t.jira.actionNotes}
                      </button>
                      <button
                        type="button"
                        onClick={() => onHandoffToPR(ticket)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                      >
                        <GitPullRequest className="w-3 h-3" />
                        PR
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Pane: Linked & Active Pull Requests */}
          <section className="xl:col-span-6 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {pro.splitPRsHeader}
                <span className="ml-2 font-mono text-xs tabular-nums text-slate-400">
                  {displayedPRs.length}
                </span>
              </h2>

              <div className="flex items-center gap-2">
                {selectedTicket && (
                  <button
                    type="button"
                    onClick={() => setFilterLinkedOnly((v) => !v)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      filterLinkedOnly
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {filterLinkedOnly
                      ? `${pro.splitFilterLinkedOnly}: ${selectedTicket.key}`
                      : pro.splitShowAllPRs}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    selectedTicket ? onHandoffToPR(selectedTicket) : onOpenPRModal()
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.headerActions.openPR}
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {displayedPRs.map((pr) => {
                const isLinkedToSelected =
                  selectedTicket &&
                  (pr.ticketKey?.toUpperCase() === selectedTicket.key.toUpperCase() ||
                    pr.sourceBranch.toLowerCase().includes(selectedTicket.key.toLowerCase()));
                const openComments = (pr.reviewComments || []).filter((c) => !c.resolved);

                return (
                  <div
                    key={pr.id}
                    className={`px-5 py-4 space-y-2.5 transition-colors ${
                      isLinkedToSelected
                        ? 'bg-blue-50/40 dark:bg-blue-950/20'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          #{pr.number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{pr.role === 'author' ? t.bitbucket.me : pr.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">→ {pr.targetBranch}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono tabular-nums font-medium ${
                            pr.approvalsCount >= pr.approvalsRequired
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : pr.waitingTooLong
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {pr.approvalsCount}/{pr.approvalsRequired}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            pr.buildStatus === 'failing'
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : pr.buildStatus === 'passing'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : ''
                          }
                        >
                          {t.prBuildStatus[pr.buildStatus]}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {pr.title}
                    </p>

                    {/* Inline preview of first unresolved reviewer comment if authored */}
                    {pr.role === 'author' && openComments.length > 0 && (
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                            <MessageSquare className="w-3 h-3" />
                            {openComments.length} · {openComments[0].author}
                          </span>
                          <span className="font-mono truncate">
                            {openComments[0].filePath}:{openComments[0].line}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-200">
                          {openComments[0].body}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {pr.role === 'author' && openComments.length > 0 ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onLaunchAgent({
                                type: 'pr_comment',
                                provider: 'claude',
                                pr,
                                targetFile: `${openComments[0].filePath}:${openComments[0].line}`,
                                failureSnippet: openComments[0].body,
                              })
                            }
                            className="px-2.5 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-950 rounded transition-colors whitespace-nowrap"
                          >
                            {v3.fixWithClaudeBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onLaunchAgent({
                                type: 'pr_comment',
                                provider: 'opencode',
                                pr,
                                targetFile: `${openComments[0].filePath}:${openComments[0].line}`,
                                failureSnippet: openComments[0].body,
                              })
                            }
                            className="px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                          >
                            OpenCode
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onLaunchAgent({
                              type: 'pr',
                              provider: 'claude',
                              pr,
                              mode: 'review',
                            })
                          }
                          className="px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                        >
                          {v3.reviewCockpitBtn}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onChangeSubTab('bitbucket')}
                        className="px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
                      >
                        {pro.deliveryBitbucketTab}
                      </button>
                    </div>
                  </div>
                );
              })}

              {displayedPRs.length === 0 && (
                <div className="px-5 py-10 text-center space-y-2">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {pro.splitNoMatchingPRs}
                  </p>
                  {selectedTicket && (
                    <button
                      type="button"
                      onClick={() => onHandoffToPR(selectedTicket)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
                    >
                      <GitPullRequest className="w-3.5 h-3.5" />
                      {v3.handoffToPRBtn} ({selectedTicket.key})
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* FULL JIRA BOARD VIEW */}
      {subTab === 'jira' && (
        <JiraView
          lang={lang}
          designVersion={designVersion}
          showPreviewStates={showPreviewStates}
          sprints={sprints}
          tickets={tickets}
          prs={prs}
          knowledge={knowledge}
          onAddTicket={onAddTicket}
          onUpdateTicket={onUpdateTicket}
          onStartTicketWork={onStartTicketWork}
          onOpenTicketNotes={onOpenTicketNotes}
          onOpenPRSection={() => onChangeSubTab('bitbucket')}
          onOpenKnowledgeEntry={onOpenKnowledgeEntry}
          onLaunchClaude={onLaunchAgent}
          onRequestConfirm={onRequestConfirm}
          onNotify={onNotify}
          integration={integrationStatus.jira}
          syncing={syncingJira}
          syncError={jiraSyncError}
          onSyncJira={onSyncJira}
          showAddForm={showAddTicketForm}
          setShowAddForm={setShowAddTicketForm}
          initialOpenTicketId={initialOpenTicketId}
          onClearInitialOpenTicket={onClearInitialOpenTicket}
          activeMissionTicketId={activeMissionTicketId}
          onStartMission={onStartMission}
          onHandoffToPR={onHandoffToPR}
        />
      )}

      {/* FULL BITBUCKET PR VIEW */}
      {subTab === 'bitbucket' && (
        <BitbucketView
          lang={lang}
          designVersion={designVersion}
          showStatePreviewBar={showStatePreviewBar}
          prs={prs}
          onUpdatePR={onUpdatePR}
          onOpenPRModal={onOpenPRModal}
          onLaunchClaude={onLaunchAgent}
          onRequestConfirm={onRequestConfirm}
          onNotify={onNotify}
          integration={integrationStatus.bitbucket}
          syncing={syncingBitbucket}
          syncError={bitbucketSyncError}
          onSyncBitbucket={onSyncBitbucket}
        />
      )}
    </div>
  );
}
