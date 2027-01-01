import type {
  ClaudeMode,
  ClaudePromptRecipe,
  CommandFamily,
  CommandFieldKey,
  CommandRunStatus,
  DailyTask,
  GitBranchState,
  KnowledgeCategory,
  KnowledgeEntryKind,
  MyPRReviewState,
  PRBuildStatus,
  PRChecklist,
  PRReviewStatus,
  TicketPriority,
  TicketStatus,
  TicketType,
  WorkJobStatus,
} from '../types';

export type Language = 'fr' | 'en';

export interface Translations {
  docTitle: string;
  nav: {
    daily: string;
    dailyBreadcrumb: string;
    jira: string;
    jiraBreadcrumb: string;
    bitbucket: string;
    bitbucketBreadcrumb: string;
    work: string;
    workBreadcrumb: string;
    commands: string;
    commandsBreadcrumb: string;
    notes: string;
    notesBreadcrumb: string;
    knowledge: string;
    knowledgeBreadcrumb: string;
    claude: string;
    claudeBreadcrumb: string;
    settings: string;
    settingsBreadcrumb: string;
    openNav: string;
    closeNav: string;
    mainNavLabel: string;
    breadcrumbLabel: string;
    lightMode: string;
    darkMode: string;
    languageLabel: string;
    zoomLabel: string;
    zoomOutAria: string;
    zoomInAria: string;
    zoomResetAria: string;
    commandPaletteBtn: string;
  };
  headerActions: {
    newTask: string;
    trackTicket: string;
    openPR: string;
    fetchGit: string;
    openPalette: string;
    newNote: string;
    newKnowledge: string;
    copyCommand: string;
    exportJson: string;
  };
  common: {
    cancel: string;
    send: string;
    save: string;
    copy: string;
    copied: string;
    close: string;
    retry: string;
    confirmSubtitle: string;
    loadingList: string;
    errorBannerTitle: string;
    previewStateLabel: string;
    stateNormal: string;
    stateLoading: string;
    stateEmpty: string;
    stateError: string;
  };
  relativeDate: {
    recent: string;
    justNow: string;
    minutesAgo: (n: number) => string;
    hoursAgo: (n: number) => string;
    yesterday: string;
    daysAgo: (n: number) => string;
  };
  categories: Record<DailyTask['category'], string>;
  ticketStatus: Record<TicketStatus, string>;
  ticketPriority: Record<TicketPriority, string>;
  ticketType: Record<TicketType, string>;
  prStatus: Record<PRReviewStatus, string>;
  prBuildStatus: Record<PRBuildStatus, string>;
  myReviewStates: Record<MyPRReviewState, string>;
  branchStates: Record<GitBranchState, string>;
  jobStatuses: Record<WorkJobStatus, string>;
  commandFamilies: Record<CommandFamily, string>;
  commandFieldLabels: Record<CommandFieldKey, string>;
  commandRunStatuses: Record<CommandRunStatus, string>;
  knowledgeKinds: Record<KnowledgeEntryKind, string>;
  knowledgeCategories: Record<KnowledgeCategory, string>;
  claudeModes: Record<ClaudeMode, string>;
  claudeModeDefaults: Record<ClaudeMode, string>;
  daily: {
    kpiLabel: string;
    tileOpenTickets: string;
    tileInCodeReview: string;
    tileMyOpenPRs: string;
    tilePRsToReview: string;
    tileBranchesNotPushed: string;
    tileFilesToCommit: string;
    quickLinksLabel: string;
    quickLinkJiraBoard: string;
    quickLinkBitbucketRepo: string;
    quickLinkJenkins: string;
    quickLinkDevEnv: string;
    quickLinkOpenFolder: string;
    quickLinkOpenIde: string;
    quickLinkToast: (label: string) => string;
    dailyNoteTitle: string;
    dailyNoteDesc: string;
    dailyNoteSavedToast: string;
    dailyNoteCopiedToast: string;
    prioritiesTitle: string;
    prioritiesDesc: string;
    filterAll: string;
    filterOpen: string;
    filterDone: string;
    taskPlaceholder: string;
    taskAria: string;
    jiraKeyPlaceholder: string;
    jiraKeyAria: string;
    categoryAria: string;
    addBtn: string;
    emptyTasks: string;
    emptyFilteredTasks: string;
    emptyTasksHint: string;
    markTodo: string;
    markDone: string;
    deleteTask: string;
    radarTitle: string;
    radarDesc: string;
    radarEmptyTitle: string;
    radarEmptyDesc: string;
    manageTickets: string;
    prToReviewTag: string;
    reviewBtn: string;
    focusTitle: string;
    pause: string;
    start: string;
    resetTimer: string;
    sessionContext: string;
    freeWork: string;
  };
  jira: {
    sprintsLabel: string;
    allSprints: string;
    sprintActive: string;
    sprintFuture: string;
    sprintEnds: string;
    pastEndDate: string;
    syncing: string;
    syncBtn: string;
    syncNetworkError: string;
    formTitle: string;
    cancel: string;
    keyLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    typeLabel: string;
    componentLabel: string;
    sprintLabel: string;
    priorityLabel: string;
    statusLabel: string;
    urlLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    suggestedBranch: string;
    saveTicket: string;
    searchPlaceholder: string;
    searchAria: string;
    filterAll: string;
    emptyTitle: string;
    emptySearchTitle: string;
    emptyDesc: string;
    addFirstBtn: string;
    errorLoadMsg: string;
    colKey: string;
    colTitle: string;
    colType: string;
    colComponent: string;
    colStatus: string;
    colSprint: string;
    colUpdated: string;
    colActions: string;
    actionStart: string;
    actionMove: string;
    actionSprint: string;
    actionNotes: string;
    moveModalTitle: string;
    moveModalSubtitle: (key: string) => string;
    chooseNewStatus: string;
    continueToConfirm: string;
    confirmMoveTitle: string;
    sprintModalTitle: string;
    sprintModalSubtitle: (key: string) => string;
    chooseSprint: string;
    confirmSprintTitle: string;
    doneLast14Days: string;
    doneEmpty: string;
    noSprint: string;
    movedToast: (key: string, status: string) => string;
    sprintUpdatedToast: (key: string, sprint: string) => string;
    ticketAddedToast: (key: string) => string;
    colWorkLog: string;
    startTimerAria: string;
    stopTimerAria: string;
    logTimeBtn: string;
    workLogModalTitle: string;
    workLogModalSubtitle: (key: string) => string;
    workLogDurationLabel: string;
    workLogCommentLabel: string;
    workLogCommentPlaceholder: string;
    confirmWorkLogTitle: string;
    workLogSentToast: (key: string, duration: string) => string;
    me: string;
  };
  bitbucket: {
    sectionMine: string;
    sectionToReview: string;
    sectionRecentlyMerged: string;
    emptyMine: string;
    emptyToReview: string;
    emptyMerged: string;
    errorLoadMsg: string;
    searchPlaceholder: string;
    searchAria: string;
    syncBtn: string;
    syncing: string;
    syncNetworkError: string;
    openPRBtn: string;
    commentsLabel: (n: number) => string;
    tasksLabel: (done: number, total: number) => string;
    targetLabel: string;
    approvalsTitle: string;
    waitingTooLongHint: string;
    openPRModalTitle: string;
    fromBranchLabel: string;
    intoBranchLabel: string;
    prTitleLabel: string;
    prTitlePlaceholder: string;
    prDescriptionLabel: string;
    prDescriptionPlaceholder: string;
    reviewBeforeSend: string;
    confirmPRTitle: string;
    prCreatedToast: (num: number) => string;
    reviewUpdatedToast: (num: number, state: string) => string;
    confirmReviewTitle: string;
    checkoutBtn: string;
    copied: string;
    checklistHeading: string;
    checklistItems: Record<keyof PRChecklist, string>;
    openInBitbucketAria: (num: number) => string;
    sinceLastVisitLabel: string;
    newCommentsBadge: (n: number) => string;
    newApprovalsBadge: (n: number) => string;
    me: string;
  };
  work: {
    gitCardTitle: string;
    currentBranchLabel: string;
    lastUpdateLabel: string;
    fetchBtn: string;
    fetchingToast: string;
    changedFilesTitle: string;
    noChangedFiles: string;
    localKeepOut: string;
    myBranchesTitle: string;
    noBranches: string;
    startWorkTitle: string;
    ticketField: string;
    selectTicketPlaceholder: string;
    shortNameField: string;
    shortNamePlaceholder: string;
    fromReleaseField: string;
    commandPreviewLabel: string;
    createBranchBtn: string;
    branchCreatedToast: (branch: string) => string;
    switchBranchTitle: string;
    switchBranchBtn: string;
    switchedBranchToast: (branch: string) => string;
    checksTitle: string;
    libraryField: string;
    optionalTestFileField: string;
    optionalTestFilePlaceholder: string;
    runLocalTitle: string;
    versionField: string;
    startAppBtn: string;
    stopAppBtn: string;
    runLocalHelp: string;
    appStartedToast: (version: string) => string;
    appStoppedToast: string;
    jobsTitle: string;
    noJobs: string;
    stopJobBtn: string;
    jobStartedToast: (title: string) => string;
    jobStoppedToast: (title: string) => string;
    errorLoadMsg: string;
    selectJobHint: string;
    affectedTitle: string;
    affectedSubtitle: (base: string) => string;
    runAllAffectedBtn: string;
    affectedFilesLabel: (n: number) => string;
    affectedEmpty: string;
    affectedAllStartedToast: (count: number) => string;
    coverageTitle: string;
    coverageRefreshBtn: string;
    coverageRefreshedToast: (lib: string) => string;
    coverageTopFilesTitle: string;
    uncoveredLinesLabel: (n: number) => string;
  };
  commands: {
    searchPlaceholder: string;
    searchAria: string;
    allFamilies: string;
    pinnedSectionTitle: string;
    runBtn: string;
    lastRunLabel: string;
    neverRun: string;
    pinAria: string;
    unpinAria: string;
    emptyTitle: string;
    emptyDesc: string;
    errorLoadMsg: string;
    commandStartedToast: (name: string) => string;
    paletteTitle: string;
    palettePlaceholder: string;
    paletteEmpty: string;
    paletteHint: string;
    paletteShortcut: string;
  };
  notes: {
    handoffGroup: string;
    dailyGroup: string;
    emptyNotes: string;
    errorLoadMsg: string;
    newNoteBtn: string;
    copyCommitBtn: string;
    copyPRTitleBtn: string;
    copyPRDescBtn: string;
    openPRWithItBtn: string;
    saveBtn: string;
    titlePlaceholder: string;
    editorPlaceholder: string;
    savedToast: (name: string) => string;
    copiedCommitToast: string;
    copiedPRTitleToast: string;
    copiedPRDescToast: string;
    nothingToCopyToast: string;
    selectNoteHint: string;
    newHandoffTitle: string;
  };
  knowledge: {
    searchPlaceholder: string;
    searchAria: string;
    filterAll: string;
    filterDocs: string;
    filterLinks: string;
    allCategories: string;
    addBtn: string;
    pinnedGroup: string;
    allEntriesGroup: string;
    emptyTitle: string;
    emptyDesc: string;
    errorLoadMsg: string;
    selectEntryHint: string;
    modePreview: string;
    modeEdit: string;
    modalTitle: string;
    kindLabel: string;
    categoryLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    spaceLabel: string;
    spacePlaceholder: string;
    urlLabel: string;
    urlOptionalLabel: string;
    urlPlaceholder: string;
    invalidUrlError: string;
    tagsLabel: string;
    tagsPlaceholder: string;
    contentLabel: string;
    contentPlaceholder: string;
    createBtn: string;
    openLinkBtn: string;
    copyUrlBtn: string;
    copyContentBtn: string;
    deleteBtn: string;
    confirmDeleteBtn: string;
    pinAria: string;
    unpinAria: string;
    savedToast: (title: string) => string;
    createdToast: (title: string) => string;
    deletedToast: string;
    copiedUrlToast: string;
    copiedContentToast: string;
  };
  claude: {
    builderTitle: string;
    builderDesc: string;
    contextSourceLabel: string;
    contextNone: string;
    contextTicket: string;
    contextPR: string;
    selectTicketLabel: string;
    selectTicketPlaceholder: string;
    selectPRLabel: string;
    selectPRPlaceholder: string;
    modeLabel: string;
    instructionsLabel: string;
    planModeLabel: string;
    continueLabel: string;
    gitPrefixLabel: string;
    terminalHeader: string;
    freeSession: string;
    promptCopied: string;
    copyPrompt: string;
    copied: string;
    copyCommand: string;
    historyTitle: string;
    historyEmpty: string;
    defaultSessionSummary: string;
    recopy: string;
    deleteHistoryAria: string;
    recipesTitle: string;
    recipesDesc: string;
    closeBtn: string;
    newRecipeBtn: string;
    recipeNamePlaceholder: string;
    recipeFlagsPlaceholder: string;
    recipePromptPlaceholder: string;
    saveRecipeBtn: string;
    useRecipeBtn: string;
    deleteRecipeAria: (title: string) => string;
    promptJiraLine: string;
    promptBranchLine: string;
    promptNotesLine: string;
    promptPRLine: string;
    promptDiffLine: string;
    promptLinkedJiraLine: string;
    consoleTitle: string;
    consoleDesc: string;
    cliReady: string;
    cliUnavailable: string;
    cliChecking: string;
    cliRefreshAria: string;
    workspaceRootOption: string;
    repoLabel: string;
    permissionLabel: string;
    permPlan: string;
    permDefault: string;
    permAcceptEdits: string;
    newSessionBtn: string;
    sessionActiveLabel: string;
    runBtn: string;
    runningBtn: string;
    stopBtn: string;
    shortcutHint: string;
    emptyReadyTitle: string;
    emptyReadyDesc: string;
    emptyUnavailableTitle: string;
    emptyUnavailableDesc: string;
    showCliPreview: string;
    hideCliPreview: string;
    loadIntoComposer: string;
    youLabel: string;
    claudeLabel: string;
    errorLabel: string;
    stoppedNotice: string;
    cliNotInstalledHint: string;
  };
  settings: {
    connectionsTitle: string;
    connectionsDesc: string;
    checkBtn: string;
    jiraTitle: string;
    bitbucketTitle: string;
    connected: string;
    notConnected: string;
    languageTitle: string;
    languageDesc: string;
    frenchLabel: string;
    englishLabel: string;
    localDataTitle: string;
    localDataDesc: string;
    exportBtn: string;
    importBtn: string;
    resetBtn: string;
    confirmResetBtn: string;
    cancelBtn: string;
    importInvalid: string;
    importSuccess: string;
    importReadError: string;
  };
  v2: {
    designLabel: string;
    v1Short: string;
    v2Short: string;
    designCardTitle: string;
    designCardDesc: string;
    v1Label: string;
    v2Label: string;
    groupDaily: string;
    groupDelivery: string;
    groupDocsAi: string;
    groupSystem: string;
    projectLabel: string;
    branchLabel: string;
    switchedProjectToast: (name: string) => string;
    previewStatesTitle: string;
    previewStatesDesc: string;
    previewStatesOn: string;
    previewStatesOff: string;
    workTabGit: string;
    workTabChecks: string;
    workTabRun: string;
    stickyConsoleHint: string;
    localEnvTitle: string;
    localEnvDesc: string;
    jiraClickHint: string;
    drawerTitle: string;
    drawerBranch: string;
    drawerLinkedPRs: string;
    drawerNoLinkedPRs: string;
    drawerRelatedDocs: string;
    drawerNoRelatedDocs: string;
    drawerNotes: string;
    drawerNoNotes: string;
    drawerQuickActions: string;
    drawerOpenClaude: string;
    drawerCopyBranch: string;
    drawerBranchCopied: string;
    drawerOpenPR: string;
    drawerOpenDoc: string;
    palettePlaceholder: string;
    paletteTabAll: string;
    paletteTabCommands: string;
    paletteTabTickets: string;
    paletteTabPRs: string;
    paletteTabKnowledge: string;
    paletteTabNotes: string;
    paletteTabNav: string;
    paletteGroupCommands: string;
    paletteGroupTickets: string;
    paletteGroupPRs: string;
    paletteGroupKnowledge: string;
    paletteGroupNotes: string;
    paletteGroupNav: string;
    paletteEmpty: string;
    paletteHint: string;
    homePinnedDocsTitle: string;
    homeViewAllDocs: string;
    homeFocusCompactLabel: string;
  };
  v3: {
    v3Short: string;
    v3Label: string;
    designCardDesc: string;
    agentsNavLabel: string;
    agentsBreadcrumb: string;
    // Mission flow strip
    missionLabel: string;
    missionStepJira: string;
    missionStepBranch: string;
    missionStepAgent: string;
    missionStepVerify: string;
    missionStepPR: string;
    startMissionBtn: string;
    activeMissionBadge: string;
    handoffToPRBtn: string;
    missionStartedToast: (key: string) => string;
    // AI Agents Hub (Claude Code + OpenCode)
    agentsTitle: string;
    agentsSubtitle: string;
    providerLabel: string;
    claudeCodeName: string;
    openCodeName: string;
    modelLabel: string;
    sessionsStripTitle: string;
    newWorktreeSessionBtn: string;
    sessionStatusLabels: Record<'planning' | 'editing' | 'reviewing' | 'waiting' | 'done', string>;
    contextPackTitle: string;
    contextPackDesc: string;
    ctxJiraChip: string;
    ctxNxChip: string;
    ctxRoboHydraChip: string;
    ctxRulesChip: string;
    ctxFailureChip: string;
    presetPlan: string;
    presetImplement: string;
    presetFixJest: string;
    presetReviewPR: string;
    presetRoboHydra: string;
    switchProviderHint: string;
    simulatedReplyNotice: string;
    openInClaudeBtn: string;
    openInOpenCodeBtn: string;
    // RoboHydra Mock Studio
    roboHydraTitle: string;
    roboHydraDesc: string;
    roboHydraRunning: string;
    roboHydraStopped: string;
    roboHydraStartBtn: string;
    roboHydraStopBtn: string;
    roboHydraScenarioLabel: string;
    roboHydraScenarios: Record<'happy_path' | '3ds_challenge' | 'gateway_500' | 'empty_state' | 'slow_network', string>;
    roboHydraRoutesTitle: string;
    roboHydraColMethod: string;
    roboHydraColRoute: string;
    roboHydraColStatus: string;
    roboHydraColDelay: string;
    roboHydraColActive: string;
    roboHydraAskAgentBtn: string;
    roboHydraSwitchedToast: (scenario: string) => string;
    // Nx + Jest Verify & Auto-Fix loop
    nxMatrixTitle: string;
    nxMatrixSubtitle: (base: string) => string;
    nxCacheHit: string;
    nxFreshRun: string;
    nxRunAffectedBtn: string;
    failingJestTitle: string;
    failingJestEmpty: string;
    rerunSpecBtn: string;
    fixWithClaudeBtn: string;
    fixWithOpenCodeBtn: string;
    writeJestTestsBtn: string;
    specRerunToast: (file: string) => string;
    // Bitbucket PR Review Cockpit & Readiness Gate
    reviewCockpitBtn: string;
    reviewCockpitTitle: string;
    reviewRunWithLabel: string;
    reviewRefreshBtn: string;
    reviewCopyComment: string;
    reviewCommentCopied: string;
    reviewOpenInHub: string;
    reviewAffectedLibs: string;
    reviewFindingsTitle: string;
    readinessTitle: string;
    readinessNx: string;
    readinessJest: string;
    readinessRoboHydra: string;
    readinessJira: string;
    readinessAppendBtn: string;
    // Knowledge Agent Rules
    agentRulesBanner: string;
    agentRulesInjectedBadge: string;
    // My PR Feedback Loop (Bitbucket)
    prFeedbackBtn: (openCount: number) => string;
    prFeedbackTitle: string;
    prFeedbackEmpty: string;
    prFeedbackResolvedBadge: string;
    prFeedbackOpenBadge: string;
    prFeedbackResolveBtn: string;
    prFeedbackReopenBtn: string;
    prFeedbackResolvedToast: string;
    prFeedbackReopenedToast: string;
    // Agent Diff & Handoff Review
    tabConsole: string;
    tabReviewChanges: string;
    changesSubtitle: string;
    keepFileBtn: string;
    revertFileBtn: string;
    keptBadge: string;
    revertedBadge: string;
    copyCommitBtn: string;
    commitCopiedToast: string;
    openPRWithChangesBtn: string;
    changesRevertedToast: (file: string) => string;
    changesKeptToast: (file: string) => string;
    // Release Sync & Conflict Assist
    releaseSyncTitle: string;
    releaseSyncDesc: string;
    targetReleaseLabel: string;
    rebaseBtn: (branch: string) => string;
    cherryPickTargetLabel: string;
    cherryPickBtn: (branch: string) => string;
    simulateConflictBtn: string;
    conflictsDetectedTitle: string;
    resolveWithClaudeBtn: string;
    resolveWithOpenCodeBtn: string;
    markConflictsResolvedBtn: string;
    rebaseStartedToast: (branch: string) => string;
    cherryPickStartedToast: (branch: string) => string;
    // Auto-Standup Draft
    autoDraftStandupBtn: string;
    autoDraftStandupToast: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  fr: {
    docTitle: 'DevFlow — Quotidien Développeur',
    nav: {
      daily: 'Accueil',
      dailyBreadcrumb: 'Accueil',
      jira: 'Jira',
      jiraBreadcrumb: 'Jira',
      bitbucket: 'Pull requests',
      bitbucketBreadcrumb: 'Pull requests',
      work: 'Travail',
      workBreadcrumb: 'Travail',
      commands: 'Commandes',
      commandsBreadcrumb: 'Commandes',
      notes: 'Notes',
      notesBreadcrumb: 'Notes',
      knowledge: 'Connaissances',
      knowledgeBreadcrumb: 'Connaissances',
      claude: 'Claude Code',
      claudeBreadcrumb: 'Claude Code',
      settings: 'Paramètres',
      settingsBreadcrumb: 'Paramètres',
      openNav: 'Ouvrir la navigation',
      closeNav: 'Fermer la navigation',
      mainNavLabel: 'Navigation principale',
      breadcrumbLabel: "Fil d'Ariane",
      lightMode: 'Mode clair',
      darkMode: 'Mode sombre',
      languageLabel: 'Langue',
      zoomLabel: 'Zoom',
      zoomOutAria: 'Réduire le zoom',
      zoomInAria: 'Augmenter le zoom',
      zoomResetAria: 'Réinitialiser le zoom à 100 %',
      commandPaletteBtn: 'Palette',
    },
    headerActions: {
      newTask: 'Nouvelle tâche',
      trackTicket: 'Suivre un ticket',
      openPR: 'Ouvrir une pull request',
      fetchGit: 'Fetch',
      openPalette: 'Palette Ctrl+K',
      newNote: 'Nouvelle note',
      newKnowledge: 'Ajouter une ressource',
      copyCommand: 'Copier la commande',
      exportJson: 'Exporter JSON',
    },
    common: {
      cancel: 'Annuler',
      send: 'Envoyer',
      save: 'Enregistrer',
      copy: 'Copier',
      copied: 'Copié',
      close: 'Fermer',
      retry: 'Réessayer',
      confirmSubtitle: "Rien n'est envoyé tant que vous n'appuyez pas sur Envoyer.",
      loadingList: 'Chargement des données...',
      errorBannerTitle: 'Impossible de charger cette liste.',
      previewStateLabel: 'État',
      stateNormal: 'Données',
      stateLoading: 'Chargement',
      stateEmpty: 'Vide',
      stateError: 'Erreur',
    },
    relativeDate: {
      recent: 'Récent',
      justNow: "À l'instant",
      minutesAgo: (n) => `Il y a ${n} min`,
      hoursAgo: (n) => `Il y a ${n} h`,
      yesterday: 'Hier',
      daysAgo: (n) => `Il y a ${n} j`,
    },
    categories: {
      code: 'Code',
      review: 'Review',
      meeting: 'Réunion',
      ops: 'Ops',
    },
    ticketStatus: {
      todo: 'À faire',
      in_progress: 'En cours',
      in_review: 'En revue',
      done: 'Terminé',
    },
    ticketPriority: {
      critical: 'Critique',
      high: 'Haute',
      medium: 'Moyenne',
      low: 'Basse',
    },
    ticketType: {
      story: 'Story',
      bug: 'Bug',
      task: 'Tâche',
      chore: 'Tech',
    },
    prStatus: {
      pending: 'En attente',
      approved: 'Approuvée',
      changes_requested: 'À corriger',
      merged: 'Fusionnée',
    },
    prBuildStatus: {
      passing: 'Build OK',
      failing: 'Build échoué',
      running: 'Build en cours',
      unknown: 'Build inconnu',
    },
    myReviewStates: {
      to_review: 'À reviewer',
      approved_by_me: 'Approuvée par moi',
      needs_work: 'À corriger',
    },
    branchStates: {
      not_pushed: 'Non poussée',
      to_push: 'À pousser',
      pushed: 'Poussée',
      merged: 'Fusionnée',
    },
    jobStatuses: {
      running: 'En cours',
      passed: 'Réussi',
      failed: 'Échec',
      stopped: 'Arrêté',
    },
    commandFamilies: {
      build: 'Build',
      test: 'Test',
      run: 'Run',
      git: 'Git',
      clean: 'Clean',
      release: 'Release',
    },
    commandFieldLabels: {
      library: 'Librairie',
      testFile: 'Fichier de test',
      version: 'Version',
      branch: 'Branche',
    },
    commandRunStatuses: {
      passed: 'Réussi',
      failed: 'Échec',
      running: 'En cours',
    },
    knowledgeKinds: {
      confluence: 'Confluence',
      wiki: 'Note Wiki',
      link: 'Lien',
      agent_rules: 'Règles Agents',
    },
    knowledgeCategories: {
      architecture: 'Architecture',
      confluence: 'Confluence',
      runbook: 'Runbook',
      api: 'API & Contrats',
      onboarding: 'Onboarding',
      links: 'Outils & Liens',
      agent_rules: 'CLAUDE.md / AGENTS.md',
    },
    claudeModes: {
      implement: 'Implémenter',
      review: 'Reviewer PR',
      debug: 'Débugger',
      tests: 'Tests',
      pr_summary: 'Description PR',
    },
    claudeModeDefaults: {
      implement:
        'Analyse les fichiers concernés, propose un plan concis avant de coder, puis implémente les modifications propres avec les tests correspondants.',
      review:
        'Compare cette branche avec la branche cible via git diff. Signale uniquement les bugs réels, cas limites, risques de sécurité et régressions potentielles.',
      debug:
        'Identifie la cause racine exacte avant de modifier le code. Propose un test reproduisant le bug puis applique le correctif minimal.',
      tests:
        'Écris des tests unitaires et cas limites ciblés pour les changements de cette branche en suivant les conventions du dépôt.',
      pr_summary:
        'Génère une description claire de Pull Request Bitbucket en français : contexte Jira, résumé des changements, risques éventuels et checklist de test.',
    },
    daily: {
      kpiLabel: 'Indicateurs clés',
      tileOpenTickets: 'Mes tickets ouverts',
      tileInCodeReview: 'En revue de code',
      tileMyOpenPRs: 'Mes PRs ouvertes',
      tilePRsToReview: 'PRs à reviewer',
      tileBranchesNotPushed: 'Branches non poussées',
      tileFilesToCommit: 'Fichiers à commiter',
      quickLinksLabel: 'Liens rapides',
      quickLinkJiraBoard: 'Board Jira',
      quickLinkBitbucketRepo: 'Dépôt Bitbucket',
      quickLinkJenkins: 'Jenkins',
      quickLinkDevEnv: 'Environnement DEV',
      quickLinkOpenFolder: 'Ouvrir le dossier projet',
      quickLinkOpenIde: "Ouvrir dans l'IDE",
      quickLinkToast: (label) => `Ouverture : ${label}`,
      dailyNoteTitle: 'Note du jour',
      dailyNoteDesc: 'Texte prêt pour votre standup (Hier / Aujourd’hui / Bloqueurs), modifiable et sauvegardable.',
      dailyNoteSavedToast: 'Note du jour enregistrée.',
      dailyNoteCopiedToast: 'Note du jour copiée dans le presse-papiers.',
      prioritiesTitle: 'Priorités du jour',
      prioritiesDesc: 'Organisez vos tâches de développement, revues et suivi quotidien.',
      filterAll: 'Toutes',
      filterOpen: 'À faire',
      filterDone: 'Faites',
      taskPlaceholder: "Ajouter une tâche (ex. Finaliser les tests d'authentification)",
      taskAria: 'Titre de la tâche',
      jiraKeyPlaceholder: 'Clé Jira',
      jiraKeyAria: 'Clé Jira optionnelle',
      categoryAria: 'Catégorie',
      addBtn: 'Ajouter',
      emptyTasks: 'Votre liste du jour est vide.',
      emptyFilteredTasks: 'Aucune tâche ne correspond à ce filtre.',
      emptyTasksHint: 'Ajoutez votre première priorité ci-dessus.',
      markTodo: 'Marquer comme à faire',
      markDone: 'Marquer comme terminée',
      deleteTask: 'Supprimer la tâche',
      radarTitle: 'Accès rapide Jira & PRs',
      radarDesc: 'Vos tickets actifs et revues prioritaires.',
      radarEmptyTitle: 'Aucun ticket actif ni PR en attente.',
      radarEmptyDesc: 'Tout est à jour pour le moment.',
      manageTickets: 'Voir Jira',
      prToReviewTag: 'À reviewer',
      reviewBtn: 'Claude Code',
      focusTitle: 'Session Focus',
      pause: 'Pause',
      start: 'Démarrer',
      resetTimer: 'Réinitialiser le minuteur',
      sessionContext: 'Contexte de la session',
      freeWork: 'Travail libre / Exploration',
    },
    jira: {
      sprintsLabel: 'Sprints',
      allSprints: 'Tous les sprints',
      sprintActive: 'Actif',
      sprintFuture: 'Futur',
      sprintEnds: 'Fin le',
      pastEndDate: 'Date de fin dépassée',
      syncing: 'Synchronisation...',
      syncBtn: 'Synchroniser',
      syncNetworkError: 'Erreur réseau lors de la synchronisation avec Jira.',
      formTitle: 'Suivre un nouveau ticket Jira',
      cancel: 'Annuler',
      keyLabel: 'Clé Jira *',
      titleLabel: 'Titre du ticket *',
      titlePlaceholder: 'Corriger le rafraîchissement du token OAuth',
      typeLabel: 'Type',
      componentLabel: 'Composant',
      sprintLabel: 'Sprint',
      priorityLabel: 'Priorité',
      statusLabel: 'Statut',
      urlLabel: 'Lien Jira (optionnel)',
      notesLabel: 'Notes techniques',
      notesPlaceholder: "Fichiers concernés, critères d'acceptation...",
      suggestedBranch: 'Branche suggérée :',
      saveTicket: 'Enregistrer',
      searchPlaceholder: 'Filtrer par clé, titre, composant ou sprint...',
      searchAria: 'Rechercher des tickets Jira',
      filterAll: 'Tous',
      emptyTitle: 'Aucun ticket dans cette vue.',
      emptySearchTitle: 'Aucun ticket ne correspond à votre recherche.',
      emptyDesc: 'Ajoutez un ticket ou modifiez vos filtres pour afficher des éléments.',
      addFirstBtn: 'Ajouter un ticket',
      errorLoadMsg: 'Impossible de récupérer les tickets Jira pour le moment.',
      colKey: 'Clé',
      colTitle: 'Ticket',
      colType: 'Type',
      colComponent: 'Composant',
      colStatus: 'Statut',
      colSprint: 'Sprint',
      colUpdated: 'Mis à jour',
      colActions: 'Actions',
      actionStart: 'Démarrer',
      actionMove: 'Déplacer',
      actionSprint: 'Sprint',
      actionNotes: 'Notes',
      moveModalTitle: 'Déplacer le ticket',
      moveModalSubtitle: (key) => `Choisissez le nouveau statut pour ${key}.`,
      chooseNewStatus: 'Nouveau statut',
      continueToConfirm: 'Continuer',
      confirmMoveTitle: 'Confirmer le changement de statut Jira',
      sprintModalTitle: 'Ajouter au sprint',
      sprintModalSubtitle: (key) => `Choisissez le sprint cible pour ${key}.`,
      chooseSprint: 'Sprint cible',
      confirmSprintTitle: 'Confirmer le changement de sprint Jira',
      doneLast14Days: 'Terminés ces 14 derniers jours',
      doneEmpty: 'Aucun ticket terminé sur les 14 derniers jours.',
      noSprint: 'Backlog (sans sprint)',
      movedToast: (key, status) => `Ticket ${key} déplacé vers « ${status} ».`,
      sprintUpdatedToast: (key, sprint) => `Ticket ${key} assigné à ${sprint}.`,
      ticketAddedToast: (key) => `Ticket ${key} ajouté.`,
      colWorkLog: 'Temps du jour',
      startTimerAria: 'Démarrer le chrono',
      stopTimerAria: 'Arrêter le chrono',
      logTimeBtn: 'Logger',
      workLogModalTitle: 'Envoyer le temps sur Jira',
      workLogModalSubtitle: (key) => `Temps enregistré aujourd’hui sur ${key}.`,
      workLogDurationLabel: 'Durée (ex. 1h 30m ou 45m)',
      workLogCommentLabel: 'Commentaire (optionnel)',
      workLogCommentPlaceholder: 'Implémentation, revue de code, tests unitaires...',
      confirmWorkLogTitle: 'Confirmer le work log Jira',
      workLogSentToast: (key, duration) => `Temps (${duration}) envoyé sur ${key}.`,
      me: 'Moi',
    },
    bitbucket: {
      sectionMine: 'Les miennes (ouvertes)',
      sectionToReview: 'À reviewer',
      sectionRecentlyMerged: 'Récemment fusionnées',
      emptyMine: 'Aucune pull request ouverte dont vous êtes l’auteur.',
      emptyToReview: 'Aucune pull request en attente de votre revue.',
      emptyMerged: 'Aucune pull request fusionnée récemment.',
      errorLoadMsg: 'Impossible de récupérer les pull requests Bitbucket.',
      searchPlaceholder: 'Filtrer par n°, titre, branche cible ou dépôt...',
      searchAria: 'Rechercher des pull requests',
      syncBtn: 'Synchroniser',
      syncing: 'Synchronisation...',
      syncNetworkError: 'Erreur réseau lors de la synchronisation avec Bitbucket.',
      openPRBtn: 'Ouvrir une pull request',
      commentsLabel: (n) => `${n} comm.`,
      tasksLabel: (done, total) => `${done}/${total} tâches`,
      targetLabel: 'vers',
      approvalsTitle: 'Approbations',
      waitingTooLongHint: 'En attente depuis longtemps',
      openPRModalTitle: 'Ouvrir une pull request',
      fromBranchLabel: 'Depuis la branche',
      intoBranchLabel: 'Vers la branche',
      prTitleLabel: 'Titre',
      prTitlePlaceholder: 'feat(ENG-241): retry exponentiel sur les webhooks',
      prDescriptionLabel: 'Description',
      prDescriptionPlaceholder: 'Contexte, résumé technique des changements et vérifications...',
      reviewBeforeSend: 'Vérifier avant envoi',
      confirmPRTitle: 'Confirmer la création de la pull request Bitbucket',
      prCreatedToast: (num) => `Pull request #${num} envoyée sur Bitbucket.`,
      reviewUpdatedToast: (num, state) => `PR #${num} marquée « ${state} ».`,
      confirmReviewTitle: 'Confirmer la mise à jour de revue Bitbucket',
      checkoutBtn: 'Checkout',
      copied: 'Copié',
      checklistHeading: 'Checklist de revue',
      checklistItems: {
        testsChecked: 'Tests unitaires et cas nominaux vérifiés',
        edgeCases: 'Cas limites et gestion des erreurs couverts',
        security: 'Validation des entrées et absence de fuite de secrets',
        readability: 'Lisibilité, nommage et découpage propres',
      },
      openInBitbucketAria: (num) => `Ouvrir PR #${num} sur Bitbucket`,
      sinceLastVisitLabel: 'Depuis votre dernière visite',
      newCommentsBadge: (n) => `+${n} comm.`,
      newApprovalsBadge: (n) => `+${n} approb.`,
      me: 'Moi',
    },
    work: {
      gitCardTitle: 'Git',
      currentBranchLabel: 'Branche courante',
      lastUpdateLabel: 'Dernière mise à jour',
      fetchBtn: 'Fetch',
      fetchingToast: 'git fetch origin exécuté.',
      changedFilesTitle: 'Fichiers modifiés',
      noChangedFiles: 'Copie de travail propre.',
      localKeepOut: 'local, ne pas commiter',
      myBranchesTitle: 'Mes branches',
      noBranches: 'Aucune branche locale suivie.',
      startWorkTitle: 'Démarrer un ticket',
      ticketField: 'Ticket',
      selectTicketPlaceholder: 'Choisir un ticket Jira...',
      shortNameField: 'Nom court',
      shortNamePlaceholder: 'webhook-retry',
      fromReleaseField: 'Depuis la release',
      commandPreviewLabel: 'Aperçu de la commande',
      createBranchBtn: 'Créer la branche',
      branchCreatedToast: (branch) => `Branche ${branch} créée et activée.`,
      switchBranchTitle: 'Changer de branche',
      switchBranchBtn: 'Basculer',
      switchedBranchToast: (branch) => `Basculé sur ${branch}.`,
      checksTitle: 'Vérifications',
      libraryField: 'Librairie',
      optionalTestFileField: 'Fichier de test (optionnel)',
      optionalTestFilePlaceholder: 'src/webhooks/retryPolicy.spec.ts',
      runLocalTitle: "Lancer l'app en local",
      versionField: 'Version',
      startAppBtn: 'Démarrer',
      stopAppBtn: 'Arrêter',
      runLocalHelp:
        "Démarre l'instance locale avec la version indiquée et diffuse les logs dans le panneau Jobs.",
      appStartedToast: (version) => `Application locale démarrée (${version}).`,
      appStoppedToast: 'Application locale arrêtée.',
      jobsTitle: 'Jobs',
      noJobs: 'Aucun job exécuté pour le moment.',
      stopJobBtn: 'Arrêter',
      jobStartedToast: (title) => `Job lancé : ${title}`,
      jobStoppedToast: (title) => `Job arrêté : ${title}`,
      errorLoadMsg: 'Impossible de charger l’état Git local.',
      selectJobHint: 'Sélectionnez un job pour afficher sa console.',
      affectedTitle: 'Librairies affectées',
      affectedSubtitle: (base) => `Modifiées sur votre branche par rapport à ${base}.`,
      runAllAffectedBtn: 'Tout lancer pour les affectées',
      affectedFilesLabel: (n) => `${n} fichiers`,
      affectedEmpty: 'Aucune librairie modifiée par rapport à la branche release.',
      affectedAllStartedToast: (count) => `Vérifications lancées pour ${count} librairies affectées.`,
      coverageTitle: 'Couverture de tests',
      coverageRefreshBtn: 'Actualiser',
      coverageRefreshedToast: (lib) => `Couverture actualisée pour ${lib}.`,
      coverageTopFilesTitle: 'Top 5 des fichiers avec le plus de lignes non couvertes',
      uncoveredLinesLabel: (n) => `${n} lignes non couvertes`,
    },
    commands: {
      searchPlaceholder: 'Rechercher une commande, famille ou mot-clé...',
      searchAria: 'Rechercher des commandes',
      allFamilies: 'Toutes',
      pinnedSectionTitle: 'Commandes épinglées',
      runBtn: 'Lancer',
      lastRunLabel: 'Dernier run',
      neverRun: 'Jamais lancé',
      pinAria: 'Épingler en favori',
      unpinAria: 'Retirer des favoris',
      emptyTitle: 'Aucune commande trouvée.',
      emptyDesc: 'Essayez un autre mot-clé ou changez de famille.',
      errorLoadMsg: 'Impossible de charger le catalogue de commandes.',
      commandStartedToast: (name) => `Commande lancée : ${name}`,
      paletteTitle: 'Palette de commandes',
      palettePlaceholder: 'Tapez pour trouver et lancer une commande...',
      paletteEmpty: 'Aucune commande correspondante.',
      paletteHint: 'Entrée pour lancer · Échap pour fermer',
      paletteShortcut: 'Ctrl+K',
    },
    notes: {
      handoffGroup: 'Notes de passation',
      dailyGroup: 'Notes quotidiennes',
      emptyNotes: 'Aucun fichier de note.',
      errorLoadMsg: 'Impossible de charger les fichiers de notes.',
      newNoteBtn: 'Nouvelle note',
      copyCommitBtn: 'Copier commandes commit',
      copyPRTitleBtn: 'Copier titre PR',
      copyPRDescBtn: 'Copier description PR',
      openPRWithItBtn: 'Ouvrir une PR avec',
      saveBtn: 'Enregistrer',
      titlePlaceholder: 'Titre de la note',
      editorPlaceholder: 'Écrivez vos notes techniques, commandes commit ou contexte PR...',
      savedToast: (name) => `${name} enregistré.`,
      copiedCommitToast: 'Commandes commit copiées.',
      copiedPRTitleToast: 'Titre de PR copié.',
      copiedPRDescToast: 'Description de PR copiée.',
      nothingToCopyToast: 'Aucun contenu défini pour cette action dans cette note.',
      selectNoteHint: 'Sélectionnez une note à gauche pour commencer.',
      newHandoffTitle: 'Nouvelle note de passation',
    },
    knowledge: {
      searchPlaceholder: 'Rechercher une page Confluence, note wiki, lien ou tag...',
      searchAria: 'Rechercher dans la base de connaissances',
      filterAll: 'Tout',
      filterDocs: 'Wiki & Confluence',
      filterLinks: 'Liens',
      allCategories: 'Toutes les catégories',
      addBtn: 'Ajouter',
      pinnedGroup: 'Épinglés',
      allEntriesGroup: 'Base du projet',
      emptyTitle: 'Aucune ressource trouvée.',
      emptyDesc: 'Sauvegardez un lien, une page Confluence ou une note wiki autour du projet.',
      errorLoadMsg: 'Impossible de charger la base de connaissances.',
      selectEntryHint: 'Sélectionnez une page ou un lien à gauche pour le consulter ou le modifier.',
      modePreview: 'Lecture',
      modeEdit: 'Éditer',
      modalTitle: 'Ajouter à la base de connaissances',
      kindLabel: 'Type de ressource',
      categoryLabel: 'Catégorie',
      titleLabel: 'Titre *',
      titlePlaceholder: 'Ex. Architecture Webhooks ou Dashboard Grafana',
      spaceLabel: 'Espace / Source (optionnel)',
      spacePlaceholder: 'ENG · Confluence, Wiki interne, API Docs...',
      urlLabel: 'URL du lien *',
      urlOptionalLabel: 'Lien source Confluence / Wiki (optionnel)',
      urlPlaceholder: 'https://votre-equipe.atlassian.net/wiki/...',
      invalidUrlError: 'Veuillez saisir une URL valide commençant par http:// ou https://',
      tagsLabel: 'Tags (séparés par des virgules)',
      tagsPlaceholder: 'payments-api, confluence, runbook',
      contentLabel: 'Contenu wiki / résumé',
      contentPlaceholder: 'Collez le contenu de votre page Confluence, un runbook Markdown ou vos notes...',
      createBtn: 'Enregistrer',
      openLinkBtn: 'Ouvrir le lien',
      copyUrlBtn: "Copier l'URL",
      copyContentBtn: 'Copier le contenu',
      deleteBtn: 'Supprimer',
      confirmDeleteBtn: 'Confirmer',
      pinAria: 'Épingler cette ressource',
      unpinAria: 'Retirer des épinglés',
      savedToast: (title) => `« ${title} » enregistré.`,
      createdToast: (title) => `« ${title} » ajouté à la base de connaissances.`,
      deletedToast: 'Ressource supprimée.',
      copiedUrlToast: 'Lien copié dans le presse-papiers.',
      copiedContentToast: 'Contenu copié dans le presse-papiers.',
    },
    claude: {
      builderTitle: 'Préparer une session Claude Code',
      builderDesc:
        'Injectez le contexte d’un ticket Jira ou d’une PR Bitbucket pour copier une commande prête pour votre terminal local.',
      contextSourceLabel: 'Source de contexte',
      contextNone: 'Prompt libre',
      contextTicket: 'Ticket Jira',
      contextPR: 'PR Bitbucket',
      selectTicketLabel: 'Sélectionner un ticket',
      selectTicketPlaceholder: 'Choisir un ticket Jira...',
      selectPRLabel: 'Sélectionner une PR Bitbucket',
      selectPRPlaceholder: 'Choisir une Pull Request...',
      modeLabel: 'Objectif de la session',
      instructionsLabel: 'Consignes transmises à Claude Code',
      planModeLabel: 'Mode Plan',
      continueLabel: 'Reprendre',
      gitPrefixLabel: 'Préfixer avec',
      terminalHeader: 'Commande terminal',
      freeSession: 'Session libre',
      promptCopied: 'Prompt copié',
      copyPrompt: 'Copier le prompt',
      copied: 'Copié',
      copyCommand: 'Copier la commande',
      historyTitle: 'Historique des commandes lancées',
      historyEmpty:
        'Chaque commande copiée s’enregistre ici pour retrouver rapidement vos sessions récentes.',
      defaultSessionSummary: 'Session Claude Code',
      recopy: 'Recopier',
      deleteHistoryAria: "Supprimer de l'historique",
      recipesTitle: 'Bibliothèque de recettes',
      recipesDesc: 'Prompts réutilisables pour votre stack.',
      closeBtn: 'Fermer',
      newRecipeBtn: 'Nouvelle',
      recipeNamePlaceholder: 'Nom de la recette (ex. Refactor composant React)',
      recipeFlagsPlaceholder: 'Flags CLI (optionnel)',
      recipePromptPlaceholder: 'Instructions Claude Code réutilisables...',
      saveRecipeBtn: 'Enregistrer',
      useRecipeBtn: 'Utiliser',
      deleteRecipeAria: (title) => `Supprimer ${title}`,
      promptJiraLine: 'Ticket Jira',
      promptBranchLine: 'Branche',
      promptNotesLine: 'Notes techniques',
      promptPRLine: 'Pull Request Bitbucket',
      promptDiffLine: 'Diff à inspecter',
      promptLinkedJiraLine: 'Ticket Jira associé',
      consoleTitle: 'Console interactive Claude Code CLI',
      consoleDesc:
        'Exécutez votre CLI local claude directement depuis le navigateur avec contexte Jira/Bitbucket et suivi multi-tours.',
      cliReady: 'CLI connecté',
      cliUnavailable: 'CLI non détecté sur cet hôte',
      cliChecking: 'Vérification du CLI...',
      cliRefreshAria: 'Vérifier la disponibilité de Claude CLI',
      workspaceRootOption: 'Racine du workspace',
      repoLabel: 'Dépôt local',
      permissionLabel: 'Permissions',
      permPlan: 'Plan (lecture)',
      permDefault: 'Standard',
      permAcceptEdits: 'Auto-éditions',
      newSessionBtn: 'Nouvelle session',
      sessionActiveLabel: 'Session active',
      runBtn: 'Exécuter',
      runningBtn: 'Exécution...',
      stopBtn: 'Arrêter',
      shortcutHint: 'Ctrl/Cmd + Entrée pour envoyer',
      emptyReadyTitle: 'Claude Code CLI prêt dans ce workspace.',
      emptyReadyDesc:
        'Sélectionnez un ticket Jira ou une PR Bitbucket ci-dessus, ou saisissez directement votre prompt ci-dessous.',
      emptyUnavailableTitle: 'Binaire « claude » introuvable sur cet hôte.',
      emptyUnavailableDesc:
        'Pour interagir en direct depuis le navigateur, lancez DevFlow localement sur votre poste après avoir installé Claude Code CLI :',
      showCliPreview: 'Voir la commande CLI',
      hideCliPreview: 'Masquer la commande CLI',
      loadIntoComposer: 'Recharger',
      youLabel: 'vous',
      claudeLabel: 'claude',
      errorLabel: 'erreur',
      stoppedNotice: 'Exécution interrompue.',
      cliNotInstalledHint:
        'Installez Claude Code localement puis exécutez DevFlow sur votre machine (npm run dev).',
    },
    settings: {
      connectionsTitle: 'Connexions',
      connectionsDesc: 'État des connexions locales configurées sur votre environnement.',
      checkBtn: 'Vérifier',
      jiraTitle: 'Jira',
      bitbucketTitle: 'Bitbucket',
      connected: 'Connecté',
      notConnected: 'Non connecté',
      languageTitle: "Langue de l'interface",
      languageDesc: 'Basculez à tout moment entre le français et l’anglais.',
      frenchLabel: 'Français',
      englishLabel: 'English',
      localDataTitle: 'Données locales du poste',
      localDataDesc:
        'Vos tâches, notes, tickets suivis, checklists de PR et recettes sont stockés localement dans votre navigateur.',
      exportBtn: 'Exporter en JSON',
      importBtn: 'Importer une sauvegarde',
      resetBtn: 'Réinitialiser les données',
      confirmResetBtn: 'Confirmer',
      cancelBtn: 'Annuler',
      importInvalid: 'Fichier JSON invalide.',
      importSuccess: 'Sauvegarde importée avec succès.',
      importReadError: 'Impossible de lire ce fichier JSON.',
    },
    v2: {
      designLabel: 'Design',
      v1Short: 'V1',
      v2Short: 'V2',
      designCardTitle: "Version du design d'interface",
      designCardDesc:
        'Comparez instantanément le design initial (V1) et la version V2 (workflow complet React / Nx / Jest / RoboHydra + Claude Code & OpenCode).',
      v1Label: 'V1 — Initial',
      v2Label: 'V2 — Recommandé (Stack Agents)',
      groupDaily: 'Quotidien',
      groupDelivery: 'Livraison',
      groupDocsAi: 'Docs & IA',
      groupSystem: 'Système',
      projectLabel: 'Projet actif',
      branchLabel: 'Branche courante',
      switchedProjectToast: (name) => `Projet actif : ${name}`,
      previewStatesTitle: "Barre d'aperçu des états UI",
      previewStatesDesc:
        'Affiche les sélecteurs Données / Chargement / Vide / Erreur sur chaque écran pour les revues de design.',
      previewStatesOn: 'Affichée',
      previewStatesOff: 'Masquée',
      workTabGit: 'Git & Branches',
      workTabChecks: 'Vérifs & Couverture',
      workTabRun: 'Lancer en local',
      stickyConsoleHint: 'Sortie en direct toujours visible à droite',
      localEnvTitle: 'Résumé environnement local',
      localEnvDesc: 'Ports locaux et raccourcis actifs pour ce dépôt.',
      jiraClickHint: 'Cliquez sur un ticket pour ouvrir le tiroir de détails.',
      drawerTitle: 'Détail du ticket',
      drawerBranch: 'Branche Git associée',
      drawerLinkedPRs: 'Pull requests liées',
      drawerNoLinkedPRs: 'Aucune pull request liée à ce ticket.',
      drawerRelatedDocs: 'Connaissances & Confluence associées',
      drawerNoRelatedDocs: 'Aucune page wiki ou lien associé à ce composant.',
      drawerNotes: 'Notes techniques',
      drawerNoNotes: 'Aucune note technique enregistrée sur ce ticket.',
      drawerQuickActions: 'Actions rapides',
      drawerOpenClaude: 'Ouvrir dans Claude Code',
      drawerCopyBranch: 'Copier la branche',
      drawerBranchCopied: 'Nom de branche copié.',
      drawerOpenPR: 'Voir PR',
      drawerOpenDoc: 'Ouvrir',
      palettePlaceholder: 'Rechercher une commande, ticket Jira, PR, doc Confluence, note ou page...',
      paletteTabAll: 'Tout',
      paletteTabCommands: 'Commandes',
      paletteTabTickets: 'Jira',
      paletteTabPRs: 'PRs',
      paletteTabKnowledge: 'Connaissances',
      paletteTabNotes: 'Notes',
      paletteTabNav: 'Navigation',
      paletteGroupCommands: 'Commandes',
      paletteGroupTickets: 'Tickets Jira',
      paletteGroupPRs: 'Pull requests',
      paletteGroupKnowledge: 'Connaissances & Confluence',
      paletteGroupNotes: 'Notes',
      paletteGroupNav: 'Aller vers',
      paletteEmpty: 'Aucun résultat correspondant dans le workspace.',
      paletteHint: '↑↓ naviguer · Entrée ouvrir/lancer · Échap fermer',
      homePinnedDocsTitle: 'Connaissances épinglées',
      homeViewAllDocs: 'Tout voir',
      homeFocusCompactLabel: 'Focus',
    },
    v3: {
      v3Short: 'V3',
      v3Label: 'V3 — Stack Agents (Nx / RoboHydra)',
      designCardDesc:
        'Comparez instantanément V1 (initial), V2 (ergonomie générale) et V3 (workflow réel React/Nx/Jest/RoboHydra + Claude Code & OpenCode).',
      agentsNavLabel: 'Agents IA',
      agentsBreadcrumb: 'Agents IA (Claude & OpenCode)',
      missionLabel: 'Mission active',
      missionStepJira: '1. Jira AC',
      missionStepBranch: '2. Branche / Worktree',
      missionStepAgent: '3. Agent IA',
      missionStepVerify: '4. Nx / Jest / RoboHydra',
      missionStepPR: '5. Bitbucket PR',
      startMissionBtn: 'Lancer la mission',
      activeMissionBadge: 'Mission active',
      handoffToPRBtn: 'Préparer la PR',
      missionStartedToast: (key) => `Mission active définie sur ${key}`,
      agentsTitle: 'Studio Agents IA',
      agentsSubtitle:
        'Pilotez Claude Code et OpenCode sur le même pack de contexte (Jira, Nx, RoboHydra, règles équipe).',
      providerLabel: 'Agent actif',
      claudeCodeName: 'Claude Code',
      openCodeName: 'OpenCode',
      modelLabel: 'Modèle',
      sessionsStripTitle: 'Sessions parallèles / Worktrees',
      newWorktreeSessionBtn: 'Nouvelle session',
      sessionStatusLabels: {
        planning: 'Plan',
        editing: 'Édition',
        reviewing: 'Revue',
        waiting: 'En attente',
        done: 'Terminé',
      },
      contextPackTitle: 'Pack de contexte injecté',
      contextPackDesc: 'Activez les briques à transmettre automatiquement au prompt.',
      ctxJiraChip: 'Ticket Jira & AC',
      ctxNxChip: 'Libs Nx affectées',
      ctxRoboHydraChip: 'Scénario RoboHydra',
      ctxRulesChip: 'CLAUDE.md / AGENTS.md',
      ctxFailureChip: 'Erreur Jest / Fichier',
      presetPlan: 'Planifier Ticket',
      presetImplement: 'Implémenter (React/Nx)',
      presetFixJest: 'Corriger Jest',
      presetReviewPR: 'Reviewer PR Bitbucket',
      presetRoboHydra: 'Générer Mock RoboHydra',
      switchProviderHint: 'Changer entre Claude Code et OpenCode conserve exactement ce contexte.',
      simulatedReplyNotice: 'Aperçu design interactif (sortie simulée de la session agent)',
      openInClaudeBtn: 'Claude Code',
      openInOpenCodeBtn: 'OpenCode',
      roboHydraTitle: 'Studio Mocks RoboHydra',
      roboHydraDesc:
        'Basculez les scénarios d’API et surcharges HTTP pour tester votre app React en local.',
      roboHydraRunning: 'Actif',
      roboHydraStopped: 'Arrêté',
      roboHydraStartBtn: 'Démarrer RoboHydra',
      roboHydraStopBtn: 'Arrêter',
      roboHydraScenarioLabel: 'Scénario actif',
      roboHydraScenarios: {
        happy_path: 'Happy Path (200)',
        '3ds_challenge': 'Challenge 3DS (202)',
        gateway_500: 'Erreur Gateway 500/504',
        empty_state: 'État vide (204)',
        slow_network: 'Réseau lent (2s+)',
      },
      roboHydraRoutesTitle: 'Surcharges d’endpoints actives',
      roboHydraColMethod: 'Méthode',
      roboHydraColRoute: 'Route',
      roboHydraColStatus: 'Statut',
      roboHydraColDelay: 'Latence',
      roboHydraColActive: 'Actif',
      roboHydraAskAgentBtn: 'Générer un mock avec un agent',
      roboHydraSwitchedToast: (scenario) => `Scénario RoboHydra activé : ${scenario}`,
      nxMatrixTitle: 'Matrice Nx Affected',
      nxMatrixSubtitle: (base) => `Projets impactés sur la branche courante vs origin/${base}`,
      nxCacheHit: 'Nx cache',
      nxFreshRun: 'Exécution locale',
      nxRunAffectedBtn: 'nx affected (tout)',
      failingJestTitle: 'Tests Jest en échec — boucle Auto-Fix',
      failingJestEmpty: 'Aucun test Jest en échec sur les librairies affectées.',
      rerunSpecBtn: 'Relancer',
      fixWithClaudeBtn: 'Corriger (Claude)',
      fixWithOpenCodeBtn: 'Corriger (OpenCode)',
      writeJestTestsBtn: 'Écrire tests Jest',
      specRerunToast: (file) => `Relance Jest lancée sur ${file}`,
      reviewCockpitBtn: 'Cockpit Revue',
      reviewCockpitTitle: 'Cockpit de Revue PR (IA)',
      reviewRunWithLabel: 'Analyser avec',
      reviewRefreshBtn: 'Relancer l’analyse',
      reviewCopyComment: 'Copier commentaire',
      reviewCommentCopied: 'Copié',
      reviewOpenInHub: 'Ouvrir dans Studio Agents',
      reviewAffectedLibs: 'Librairies Nx affectées',
      reviewFindingsTitle: 'Points détectés (conventions équipe + diff)',
      readinessTitle: 'Contrôle avant ouverture PR',
      readinessNx: 'Nx affected vert (typecheck / lint / build)',
      readinessJest: 'Tests Jest & couverture vérifiés',
      readinessRoboHydra: 'Scénario RoboHydra testé en local',
      readinessJira: 'Ticket Jira & critères d’acceptation liés',
      readinessAppendBtn: 'Insérer la checklist dans la description',
      agentRulesBanner:
        'Les documents "Règles Agents" épinglés sont injectés automatiquement dans le pack de contexte Claude Code & OpenCode.',
      agentRulesInjectedBadge: 'Auto-injecté dans Agents IA',
      prFeedbackBtn: (openCount) =>
        openCount > 0 ? `Retours (${openCount})` : 'Retours PR',
      prFeedbackTitle: 'Commentaires non résolus sur ma PR',
      prFeedbackEmpty: 'Tous les commentaires de revue sont résolus sur cette PR.',
      prFeedbackResolvedBadge: 'Résolu',
      prFeedbackOpenBadge: 'À traiter',
      prFeedbackResolveBtn: 'Marquer résolu',
      prFeedbackReopenBtn: 'Rouvrir',
      prFeedbackResolvedToast: 'Commentaire marqué comme résolu.',
      prFeedbackReopenedToast: 'Commentaire rouvert.',
      tabConsole: 'Console Agent',
      tabReviewChanges: 'Revoir les changements',
      changesSubtitle:
        'Vérifiez chaque fichier modifié par l’agent avant de commiter ou d’ouvrir la PR.',
      keepFileBtn: 'Garder',
      revertFileBtn: 'Annuler',
      keptBadge: 'Conservé',
      revertedBadge: 'Annulé',
      copyCommitBtn: 'Copier commande commit',
      commitCopiedToast: 'Commande git commit copiée.',
      openPRWithChangesBtn: 'Ouvrir PR avec ces changements',
      changesRevertedToast: (file) => `Modifications annulées sur ${file}.`,
      changesKeptToast: (file) => `Modifications conservées sur ${file}.`,
      releaseSyncTitle: 'Sync Release & Aide aux conflits',
      releaseSyncDesc:
        'Rebasez rapidement sur la release cible, cherry-pickez un correctif ou déléguez un conflit à un agent.',
      targetReleaseLabel: 'Branche release cible',
      rebaseBtn: (branch) => `Rebaser sur ${branch}`,
      cherryPickTargetLabel: 'Cherry-pick vers',
      cherryPickBtn: (branch) => `Cherry-pick → ${branch}`,
      simulateConflictBtn: 'Aperçu conflit',
      conflictsDetectedTitle: 'Conflits détectés lors du rebase',
      resolveWithClaudeBtn: 'Résoudre (Claude)',
      resolveWithOpenCodeBtn: 'Résoudre (OpenCode)',
      markConflictsResolvedBtn: 'Marquer résolu',
      rebaseStartedToast: (branch) => `Rebase lancé sur origin/${branch}.`,
      cherryPickStartedToast: (branch) => `Cherry-pick lancé vers ${branch}.`,
      autoDraftStandupBtn: "Rédiger depuis l'activité du jour",
      autoDraftStandupToast: 'Brouillon de daily généré depuis vos tickets, PRs et branche.',
    },
  },
  en: {
    docTitle: 'DevFlow — Developer Daily Workspace',
    nav: {
      daily: 'Home',
      dailyBreadcrumb: 'Home',
      jira: 'Jira',
      jiraBreadcrumb: 'Jira',
      bitbucket: 'Pull requests',
      bitbucketBreadcrumb: 'Pull requests',
      work: 'Work',
      workBreadcrumb: 'Work',
      commands: 'Commands',
      commandsBreadcrumb: 'Commands',
      notes: 'Notes',
      notesBreadcrumb: 'Notes',
      knowledge: 'Knowledge',
      knowledgeBreadcrumb: 'Knowledge',
      claude: 'Claude Code',
      claudeBreadcrumb: 'Claude Code',
      settings: 'Settings',
      settingsBreadcrumb: 'Settings',
      openNav: 'Open navigation',
      closeNav: 'Close navigation',
      mainNavLabel: 'Primary navigation',
      breadcrumbLabel: 'Breadcrumb',
      lightMode: 'Light mode',
      darkMode: 'Dark mode',
      languageLabel: 'Language',
      zoomLabel: 'Zoom',
      zoomOutAria: 'Zoom out',
      zoomInAria: 'Zoom in',
      zoomResetAria: 'Reset zoom to 100%',
      commandPaletteBtn: 'Palette',
    },
    headerActions: {
      newTask: 'New task',
      trackTicket: 'Track ticket',
      openPR: 'Open a pull request',
      fetchGit: 'Fetch',
      openPalette: 'Command palette',
      newNote: 'New note',
      newKnowledge: 'Add entry',
      copyCommand: 'Copy command',
      exportJson: 'Export JSON',
    },
    common: {
      cancel: 'Cancel',
      send: 'Send',
      save: 'Save',
      copy: 'Copy',
      copied: 'Copied',
      close: 'Close',
      retry: 'Retry',
      confirmSubtitle: 'Nothing is sent until you press Send.',
      loadingList: 'Loading items...',
      errorBannerTitle: 'Unable to load this list.',
      previewStateLabel: 'State',
      stateNormal: 'Data',
      stateLoading: 'Loading',
      stateEmpty: 'Empty',
      stateError: 'Error',
    },
    relativeDate: {
      recent: 'Recent',
      justNow: 'Just now',
      minutesAgo: (n) => `${n}m ago`,
      hoursAgo: (n) => `${n}h ago`,
      yesterday: 'Yesterday',
      daysAgo: (n) => `${n}d ago`,
    },
    categories: {
      code: 'Code',
      review: 'Review',
      meeting: 'Meeting',
      ops: 'Ops',
    },
    ticketStatus: {
      todo: 'To do',
      in_progress: 'In progress',
      in_review: 'In review',
      done: 'Done',
    },
    ticketPriority: {
      critical: 'Critical',
      high: 'High',
      medium: 'Medium',
      low: 'Low',
    },
    ticketType: {
      story: 'Story',
      bug: 'Bug',
      task: 'Task',
      chore: 'Chore',
    },
    prStatus: {
      pending: 'Pending',
      approved: 'Approved',
      changes_requested: 'Needs work',
      merged: 'Merged',
    },
    prBuildStatus: {
      passing: 'Passing',
      failing: 'Failing',
      running: 'Running',
      unknown: 'Unknown',
    },
    myReviewStates: {
      to_review: 'To review',
      approved_by_me: 'Approved by me',
      needs_work: 'Needs work',
    },
    branchStates: {
      not_pushed: 'Not pushed',
      to_push: 'To push',
      pushed: 'Pushed',
      merged: 'Merged',
    },
    jobStatuses: {
      running: 'Running',
      passed: 'Passed',
      failed: 'Failed',
      stopped: 'Stopped',
    },
    commandFamilies: {
      build: 'Build',
      test: 'Test',
      run: 'Run',
      git: 'Git',
      clean: 'Clean',
      release: 'Release',
    },
    commandFieldLabels: {
      library: 'Library',
      testFile: 'Test file',
      version: 'Version',
      branch: 'Branch',
    },
    commandRunStatuses: {
      passed: 'Passed',
      failed: 'Failed',
      running: 'Running',
    },
    knowledgeKinds: {
      confluence: 'Confluence',
      wiki: 'Wiki note',
      link: 'Link',
      agent_rules: 'Agent Rules',
    },
    knowledgeCategories: {
      architecture: 'Architecture',
      confluence: 'Confluence',
      runbook: 'Runbook',
      api: 'API & Contracts',
      onboarding: 'Onboarding',
      links: 'Tools & Links',
      agent_rules: 'CLAUDE.md / AGENTS.md',
    },
    claudeModes: {
      implement: 'Implement',
      review: 'Review PR',
      debug: 'Debug',
      tests: 'Tests',
      pr_summary: 'PR Description',
    },
    claudeModeDefaults: {
      implement:
        'Analyze the relevant files, propose a concise plan before editing code, then implement clean changes along with matching unit tests.',
      review:
        'Compare this branch against the target branch using git diff. Report only real bugs, unhandled edge cases, security risks, and regressions.',
      debug:
        'Trace the exact root cause before modifying code. Write a failing test reproducing the issue, then apply the minimal fix.',
      tests:
        'Write focused unit and edge-case tests for the changes on this branch following existing repository conventions.',
      pr_summary:
        'Draft a clear Bitbucket Pull Request description in English: Jira context, technical summary of changes, potential risks, and test checklist.',
    },
    daily: {
      kpiLabel: 'Overview metrics',
      tileOpenTickets: 'My open tickets',
      tileInCodeReview: 'In code review',
      tileMyOpenPRs: 'My open pull requests',
      tilePRsToReview: 'Pull requests to review',
      tileBranchesNotPushed: 'Branches not pushed',
      tileFilesToCommit: 'Files to commit',
      quickLinksLabel: 'Quick links',
      quickLinkJiraBoard: 'Jira board',
      quickLinkBitbucketRepo: 'Bitbucket repo',
      quickLinkJenkins: 'Jenkins',
      quickLinkDevEnv: 'DEV environment',
      quickLinkOpenFolder: 'Open project folder',
      quickLinkOpenIde: 'Open in IDE',
      quickLinkToast: (label) => `Opening ${label}...`,
      dailyNoteTitle: 'Daily note',
      dailyNoteDesc: 'Ready-made Yesterday / Today / Blockers note you can edit, copy, and save.',
      dailyNoteSavedToast: 'Daily note saved.',
      dailyNoteCopiedToast: 'Daily note copied to clipboard.',
      prioritiesTitle: 'Today’s priorities',
      prioritiesDesc: 'Organize your engineering tasks, code reviews, and daily follow-ups.',
      filterAll: 'All',
      filterOpen: 'Open',
      filterDone: 'Done',
      taskPlaceholder: 'Add a task (e.g. Finish OAuth token refresh tests)',
      taskAria: 'Task title',
      jiraKeyPlaceholder: 'Jira key',
      jiraKeyAria: 'Optional Jira key',
      categoryAria: 'Category',
      addBtn: 'Add',
      emptyTasks: 'Your daily list is empty.',
      emptyFilteredTasks: 'No tasks match this filter.',
      emptyTasksHint: 'Add your first priority above.',
      markTodo: 'Mark as open',
      markDone: 'Mark as done',
      deleteTask: 'Delete task',
      radarTitle: 'Jira & PRs quick access',
      radarDesc: 'Your active tickets and pending code reviews.',
      radarEmptyTitle: 'No active tickets or pending reviews.',
      radarEmptyDesc: 'Everything is caught up right now.',
      manageTickets: 'Open Jira',
      prToReviewTag: 'To review',
      reviewBtn: 'Claude Code',
      focusTitle: 'Focus Session',
      pause: 'Pause',
      start: 'Start',
      resetTimer: 'Reset timer',
      sessionContext: 'Session context',
      freeWork: 'Free work / Exploration',
    },
    jira: {
      sprintsLabel: 'Sprints',
      allSprints: 'All sprints',
      sprintActive: 'Active',
      sprintFuture: 'Future',
      sprintEnds: 'Ends',
      pastEndDate: 'Past end date',
      syncing: 'Syncing...',
      syncBtn: 'Sync',
      syncNetworkError: 'Network error while syncing with Jira.',
      formTitle: 'Track a new Jira ticket',
      cancel: 'Cancel',
      keyLabel: 'Jira key *',
      titleLabel: 'Ticket summary *',
      titlePlaceholder: 'Fix OAuth token refresh race condition',
      typeLabel: 'Type',
      componentLabel: 'Component',
      sprintLabel: 'Sprint',
      priorityLabel: 'Priority',
      statusLabel: 'Status',
      urlLabel: 'Jira URL (optional)',
      notesLabel: 'Technical notes',
      notesPlaceholder: 'Affected files, acceptance criteria...',
      suggestedBranch: 'Suggested branch:',
      saveTicket: 'Save',
      searchPlaceholder: 'Filter by key, title, component, or sprint...',
      searchAria: 'Search Jira tickets',
      filterAll: 'All',
      emptyTitle: 'No tickets in this view.',
      emptySearchTitle: 'No tickets match your search.',
      emptyDesc: 'Add a ticket or adjust your active filters.',
      addFirstBtn: 'Add ticket',
      errorLoadMsg: 'Unable to fetch Jira tickets right now.',
      colKey: 'Key',
      colTitle: 'Ticket',
      colType: 'Type',
      colComponent: 'Component',
      colStatus: 'Status',
      colSprint: 'Sprint',
      colUpdated: 'Last update',
      colActions: 'Actions',
      actionStart: 'Start',
      actionMove: 'Move',
      actionSprint: 'Sprint',
      actionNotes: 'Notes',
      moveModalTitle: 'Move ticket',
      moveModalSubtitle: (key) => `Choose the new status for ${key}.`,
      chooseNewStatus: 'New status',
      continueToConfirm: 'Continue',
      confirmMoveTitle: 'Confirm Jira status update',
      sprintModalTitle: 'Add to sprint',
      sprintModalSubtitle: (key) => `Choose the target sprint for ${key}.`,
      chooseSprint: 'Target sprint',
      confirmSprintTitle: 'Confirm Jira sprint update',
      doneLast14Days: 'Done in the last 14 days',
      doneEmpty: 'No tickets completed in the last 14 days.',
      noSprint: 'Backlog (no sprint)',
      movedToast: (key, status) => `Ticket ${key} moved to "${status}".`,
      sprintUpdatedToast: (key, sprint) => `Ticket ${key} added to ${sprint}.`,
      ticketAddedToast: (key) => `Ticket ${key} added.`,
      colWorkLog: 'Time today',
      startTimerAria: 'Start timer',
      stopTimerAria: 'Stop timer',
      logTimeBtn: 'Log',
      workLogModalTitle: 'Send work log to Jira',
      workLogModalSubtitle: (key) => `Log today’s tracked time for ${key}.`,
      workLogDurationLabel: 'Duration (e.g. 1h 30m or 45m)',
      workLogCommentLabel: 'Work log comment (optional)',
      workLogCommentPlaceholder: 'Implementation, code review, unit tests...',
      confirmWorkLogTitle: 'Confirm Jira work log',
      workLogSentToast: (key, duration) => `Logged ${duration} to ${key} in Jira.`,
      me: 'Me',
    },
    bitbucket: {
      sectionMine: 'Mine (open)',
      sectionToReview: 'To review',
      sectionRecentlyMerged: 'Recently merged',
      emptyMine: 'No open pull requests authored by you.',
      emptyToReview: 'No pull requests waiting for your review.',
      emptyMerged: 'No pull requests merged recently.',
      errorLoadMsg: 'Unable to fetch Bitbucket pull requests.',
      searchPlaceholder: 'Filter by number, title, target branch, or repo...',
      searchAria: 'Search pull requests',
      syncBtn: 'Sync',
      syncing: 'Syncing...',
      syncNetworkError: 'Network error while syncing with Bitbucket.',
      openPRBtn: 'Open a pull request',
      commentsLabel: (n) => `${n} comments`,
      tasksLabel: (done, total) => `${done}/${total} tasks`,
      targetLabel: 'into',
      approvalsTitle: 'Approvals',
      waitingTooLongHint: 'Waiting too long',
      openPRModalTitle: 'Open a pull request',
      fromBranchLabel: 'From branch',
      intoBranchLabel: 'Into branch',
      prTitleLabel: 'Title',
      prTitlePlaceholder: 'feat(ENG-241): exponential backoff on Stripe webhooks',
      prDescriptionLabel: 'Description',
      prDescriptionPlaceholder: 'Context, technical summary of changes, and verification steps...',
      reviewBeforeSend: 'Review before sending',
      confirmPRTitle: 'Confirm Bitbucket pull request',
      prCreatedToast: (num) => `Pull request #${num} sent to Bitbucket.`,
      reviewUpdatedToast: (num, state) => `PR #${num} marked as "${state}".`,
      confirmReviewTitle: 'Confirm Bitbucket review update',
      checkoutBtn: 'Checkout',
      copied: 'Copied',
      checklistHeading: 'Review checklist',
      checklistItems: {
        testsChecked: 'Unit tests and happy paths verified',
        edgeCases: 'Edge cases and error handling covered',
        security: 'Input validation and no leaked secrets',
        readability: 'Clean naming, structure, and readability',
      },
      openInBitbucketAria: (num) => `Open PR #${num} in Bitbucket`,
      sinceLastVisitLabel: 'Changed since last visit',
      newCommentsBadge: (n) => `+${n} new comments`,
      newApprovalsBadge: (n) => `+${n} new approvals`,
      me: 'Me',
    },
    work: {
      gitCardTitle: 'Git',
      currentBranchLabel: 'Current branch',
      lastUpdateLabel: 'Last update',
      fetchBtn: 'Fetch',
      fetchingToast: 'git fetch origin completed.',
      changedFilesTitle: 'Changed files',
      noChangedFiles: 'Working tree clean.',
      localKeepOut: 'local, keep out',
      myBranchesTitle: 'My branches',
      noBranches: 'No local branches tracked.',
      startWorkTitle: 'Start work on a ticket',
      ticketField: 'Ticket',
      selectTicketPlaceholder: 'Choose a Jira ticket...',
      shortNameField: 'Short name',
      shortNamePlaceholder: 'webhook-retry',
      fromReleaseField: 'From release',
      commandPreviewLabel: 'Command preview',
      createBranchBtn: 'Create branch',
      branchCreatedToast: (branch) => `Created and switched to ${branch}.`,
      switchBranchTitle: 'Switch branch',
      switchBranchBtn: 'Switch',
      switchedBranchToast: (branch) => `Switched to ${branch}.`,
      checksTitle: 'Checks',
      libraryField: 'Library',
      optionalTestFileField: 'Optional test file',
      optionalTestFilePlaceholder: 'src/webhooks/retryPolicy.spec.ts',
      runLocalTitle: 'Run the app locally',
      versionField: 'Version',
      startAppBtn: 'Start',
      stopAppBtn: 'Stop',
      runLocalHelp:
        'Launches the local build with the specified version and streams logs to the Jobs panel.',
      appStartedToast: (version) => `Local app started (${version}).`,
      appStoppedToast: 'Local app stopped.',
      jobsTitle: 'Jobs',
      noJobs: 'No jobs run yet.',
      stopJobBtn: 'Stop',
      jobStartedToast: (title) => `Started job: ${title}`,
      jobStoppedToast: (title) => `Stopped job: ${title}`,
      errorLoadMsg: 'Unable to load local Git status.',
      selectJobHint: 'Select a job to view its console output.',
      affectedTitle: 'Affected',
      affectedSubtitle: (base) => `Libraries changed on your branch compared with ${base}.`,
      runAllAffectedBtn: 'Run all for affected',
      affectedFilesLabel: (n) => `${n} files`,
      affectedEmpty: 'No libraries changed compared with the release branch.',
      affectedAllStartedToast: (count) => `Started checks for ${count} affected libraries.`,
      coverageTitle: 'Coverage',
      coverageRefreshBtn: 'Refresh',
      coverageRefreshedToast: (lib) => `Coverage refreshed for ${lib}.`,
      coverageTopFilesTitle: 'Top 5 files with the most uncovered lines',
      uncoveredLinesLabel: (n) => `${n} uncovered lines`,
    },
    commands: {
      searchPlaceholder: 'Search commands by name, family, or CLI text...',
      searchAria: 'Search commands',
      allFamilies: 'All',
      pinnedSectionTitle: 'Pinned favourites',
      runBtn: 'Run',
      lastRunLabel: 'Last run',
      neverRun: 'Never run',
      pinAria: 'Pin favourite command',
      unpinAria: 'Unpin favourite command',
      emptyTitle: 'No commands found.',
      emptyDesc: 'Try a different search term or switch family.',
      errorLoadMsg: 'Unable to load commands list.',
      commandStartedToast: (name) => `Started command: ${name}`,
      paletteTitle: 'Command palette',
      palettePlaceholder: 'Type to find and run a command...',
      paletteEmpty: 'No matching commands.',
      paletteHint: 'Enter to run · Esc to close',
      paletteShortcut: 'Ctrl+K',
    },
    notes: {
      handoffGroup: 'Hand-off notes',
      dailyGroup: 'Daily notes',
      emptyNotes: 'No note files yet.',
      errorLoadMsg: 'Unable to load note files.',
      newNoteBtn: 'New note',
      copyCommitBtn: 'Copy commit commands',
      copyPRTitleBtn: 'Copy PR title',
      copyPRDescBtn: 'Copy PR description',
      openPRWithItBtn: 'Open PR with it',
      saveBtn: 'Save',
      titlePlaceholder: 'Note title',
      editorPlaceholder: 'Write technical notes, commit commands, or PR context...',
      savedToast: (name) => `${name} saved.`,
      copiedCommitToast: 'Commit commands copied.',
      copiedPRTitleToast: 'PR title copied.',
      copiedPRDescToast: 'PR description copied.',
      nothingToCopyToast: 'Nothing defined for this action in the selected note.',
      selectNoteHint: 'Select a note on the left to start editing.',
      newHandoffTitle: 'New hand-off note',
    },
    knowledge: {
      searchPlaceholder: 'Search Confluence pages, wiki notes, links, or tags...',
      searchAria: 'Search project knowledge base',
      filterAll: 'All',
      filterDocs: 'Wiki & Confluence',
      filterLinks: 'Links',
      allCategories: 'All categories',
      addBtn: 'Add entry',
      pinnedGroup: 'Pinned',
      allEntriesGroup: 'Project knowledge',
      emptyTitle: 'No knowledge entries found.',
      emptyDesc: 'Save a project link, Confluence page excerpt, or wiki note to keep everything handy.',
      errorLoadMsg: 'Unable to load the project knowledge base.',
      selectEntryHint: 'Select a page or link on the left to view or edit it.',
      modePreview: 'Read',
      modeEdit: 'Edit',
      modalTitle: 'Add to project knowledge',
      kindLabel: 'Entry type',
      categoryLabel: 'Category',
      titleLabel: 'Title *',
      titlePlaceholder: 'e.g. Webhook Architecture or Grafana Dashboard',
      spaceLabel: 'Space / Source (optional)',
      spacePlaceholder: 'ENG · Confluence, Internal Wiki, API Docs...',
      urlLabel: 'Link URL *',
      urlOptionalLabel: 'Confluence / Wiki source URL (optional)',
      urlPlaceholder: 'https://your-team.atlassian.net/wiki/...',
      invalidUrlError: 'Please enter a valid URL starting with http:// or https://',
      tagsLabel: 'Tags (comma separated)',
      tagsPlaceholder: 'payments-api, confluence, runbook',
      contentLabel: 'Wiki content / summary',
      contentPlaceholder: 'Paste Confluence content, write a Markdown runbook, or add link notes...',
      createBtn: 'Save entry',
      openLinkBtn: 'Open link',
      copyUrlBtn: 'Copy URL',
      copyContentBtn: 'Copy content',
      deleteBtn: 'Delete',
      confirmDeleteBtn: 'Confirm',
      pinAria: 'Pin entry',
      unpinAria: 'Unpin entry',
      savedToast: (title) => `"${title}" saved.`,
      createdToast: (title) => `"${title}" added to Knowledge.`,
      deletedToast: 'Entry deleted.',
      copiedUrlToast: 'Link copied to clipboard.',
      copiedContentToast: 'Content copied to clipboard.',
    },
    claude: {
      builderTitle: 'Build a Claude Code session',
      builderDesc:
        'Inject context from a Jira ticket or Bitbucket PR to copy a ready-to-run command for your local terminal.',
      contextSourceLabel: 'Context source',
      contextNone: 'Free prompt',
      contextTicket: 'Jira ticket',
      contextPR: 'Bitbucket PR',
      selectTicketLabel: 'Select ticket',
      selectTicketPlaceholder: 'Choose a Jira ticket...',
      selectPRLabel: 'Select Bitbucket PR',
      selectPRPlaceholder: 'Choose a Pull Request...',
      modeLabel: 'Session goal',
      instructionsLabel: 'Instructions passed to Claude Code',
      planModeLabel: 'Plan Mode',
      continueLabel: 'Continue',
      gitPrefixLabel: 'Prefix with',
      terminalHeader: 'Terminal command',
      freeSession: 'Free session',
      promptCopied: 'Prompt copied',
      copyPrompt: 'Copy prompt',
      copied: 'Copied',
      copyCommand: 'Copy command',
      historyTitle: 'Recent command history',
      historyEmpty:
        'Every command you copy is saved here so you can quickly relaunch recent sessions.',
      defaultSessionSummary: 'Claude Code session',
      recopy: 'Copy again',
      deleteHistoryAria: 'Delete from history',
      recipesTitle: 'Prompt recipes',
      recipesDesc: 'Reusable prompts tailored to your stack.',
      closeBtn: 'Close',
      newRecipeBtn: 'New',
      recipeNamePlaceholder: 'Recipe name (e.g. React component refactor)',
      recipeFlagsPlaceholder: 'CLI flags (optional)',
      recipePromptPlaceholder: 'Reusable Claude Code instructions...',
      saveRecipeBtn: 'Save',
      useRecipeBtn: 'Apply',
      deleteRecipeAria: (title) => `Delete ${title}`,
      promptJiraLine: 'Jira Ticket',
      promptBranchLine: 'Branch',
      promptNotesLine: 'Technical notes',
      promptPRLine: 'Bitbucket Pull Request',
      promptDiffLine: 'Diff to inspect',
      promptLinkedJiraLine: 'Linked Jira ticket',
      consoleTitle: 'Interactive Claude Code CLI Console',
      consoleDesc:
        'Run your local claude CLI directly from the web with Jira/Bitbucket context and multi-turn session resume.',
      cliReady: 'CLI ready',
      cliUnavailable: 'CLI not detected on this host',
      cliChecking: 'Checking CLI...',
      cliRefreshAria: 'Check Claude CLI availability',
      workspaceRootOption: 'Workspace root',
      repoLabel: 'Local repo',
      permissionLabel: 'Permissions',
      permPlan: 'Plan (read-only)',
      permDefault: 'Standard',
      permAcceptEdits: 'Auto-edits',
      newSessionBtn: 'New session',
      sessionActiveLabel: 'Active session',
      runBtn: 'Run',
      runningBtn: 'Running...',
      stopBtn: 'Stop',
      shortcutHint: 'Ctrl/Cmd + Enter to run',
      emptyReadyTitle: 'Claude Code CLI is ready in this workspace.',
      emptyReadyDesc:
        'Attach a Jira ticket or Bitbucket PR above, or type your prompt directly below to stream responses live.',
      emptyUnavailableTitle: 'Local "claude" binary not found on this host.',
      emptyUnavailableDesc:
        'To interact live from the browser, run DevFlow locally on your dev machine with Claude Code CLI installed:',
      showCliPreview: 'Show CLI command',
      hideCliPreview: 'Hide CLI command',
      loadIntoComposer: 'Load',
      youLabel: 'you',
      claudeLabel: 'claude',
      errorLabel: 'error',
      stoppedNotice: 'Run stopped.',
      cliNotInstalledHint:
        'Install Claude Code locally and run DevFlow on your machine (npm run dev).',
    },
    settings: {
      connectionsTitle: 'Connections',
      connectionsDesc: 'Status of your local Jira and Bitbucket connections.',
      checkBtn: 'Check',
      jiraTitle: 'Jira',
      bitbucketTitle: 'Bitbucket',
      connected: 'Connected',
      notConnected: 'Not connected',
      languageTitle: 'Interface language',
      languageDesc: 'Switch between French and English at any time.',
      frenchLabel: 'Français',
      englishLabel: 'English',
      localDataTitle: 'Local workspace data',
      localDataDesc:
        'Your tasks, notes, tracked tickets, PR checklists, and recipes are stored locally in your browser.',
      exportBtn: 'Export JSON',
      importBtn: 'Import backup',
      resetBtn: 'Reset local data',
      confirmResetBtn: 'Confirm',
      cancelBtn: 'Cancel',
      importInvalid: 'Invalid JSON file.',
      importSuccess: 'Backup imported successfully.',
      importReadError: 'Unable to read this JSON file.',
    },
    v2: {
      designLabel: 'Design',
      v1Short: 'V1',
      v2Short: 'V2',
      designCardTitle: 'Interface design version',
      designCardDesc:
        'Instantly compare the original layout (V1) with V2 (full React / Nx / Jest / RoboHydra workflow with Claude Code & OpenCode).',
      v1Label: 'V1 — Original',
      v2Label: 'V2 — Recommended (Agentic Stack)',
      groupDaily: 'Daily',
      groupDelivery: 'Delivery',
      groupDocsAi: 'Docs & AI',
      groupSystem: 'System',
      projectLabel: 'Active project',
      branchLabel: 'Current branch',
      switchedProjectToast: (name) => `Active project: ${name}`,
      previewStatesTitle: 'UI state preview bars',
      previewStatesDesc:
        'Show Data / Loading / Empty / Error state switches on every list for design review.',
      previewStatesOn: 'Visible',
      previewStatesOff: 'Hidden',
      workTabGit: 'Git & Branches',
      workTabChecks: 'Checks & Coverage',
      workTabRun: 'Run locally',
      stickyConsoleHint: 'Live output stays visible on the right',
      localEnvTitle: 'Local environment summary',
      localEnvDesc: 'Active local endpoints for this repository.',
      jiraClickHint: 'Click any ticket row to open the detail drawer.',
      drawerTitle: 'Ticket details',
      drawerBranch: 'Linked Git branch',
      drawerLinkedPRs: 'Linked pull requests',
      drawerNoLinkedPRs: 'No pull request linked to this ticket yet.',
      drawerRelatedDocs: 'Related Knowledge & Confluence',
      drawerNoRelatedDocs: 'No wiki doc or link matched this component.',
      drawerNotes: 'Technical notes',
      drawerNoNotes: 'No technical notes saved for this ticket yet.',
      drawerQuickActions: 'Quick actions',
      drawerOpenClaude: 'Launch in Claude Code',
      drawerCopyBranch: 'Copy branch',
      drawerBranchCopied: 'Branch name copied.',
      drawerOpenPR: 'Open PR',
      drawerOpenDoc: 'Open',
      palettePlaceholder: 'Search commands, Jira tickets, PRs, Confluence docs, notes, or screens...',
      paletteTabAll: 'All',
      paletteTabCommands: 'Commands',
      paletteTabTickets: 'Jira',
      paletteTabPRs: 'PRs',
      paletteTabKnowledge: 'Knowledge',
      paletteTabNotes: 'Notes',
      paletteTabNav: 'Navigate',
      paletteGroupCommands: 'Commands',
      paletteGroupTickets: 'Jira tickets',
      paletteGroupPRs: 'Pull requests',
      paletteGroupKnowledge: 'Knowledge & Confluence',
      paletteGroupNotes: 'Notes',
      paletteGroupNav: 'Jump to screen',
      paletteEmpty: 'No matching items in your workspace.',
      paletteHint: '↑↓ navigate · Enter open/run · Esc close',
      homePinnedDocsTitle: 'Pinned knowledge',
      homeViewAllDocs: 'View all',
      homeFocusCompactLabel: 'Focus',
    },
    v3: {
      v3Short: 'V3',
      v3Label: 'V3 — Agentic Stack (Nx / RoboHydra)',
      designCardDesc:
        'Instantly compare V1 (original), V2 (refined layout), and V3 (real React/Nx/Jest/RoboHydra workflow with Claude Code & OpenCode).',
      agentsNavLabel: 'AI Agents',
      agentsBreadcrumb: 'AI Agents (Claude & OpenCode)',
      missionLabel: 'Active mission',
      missionStepJira: '1. Jira AC',
      missionStepBranch: '2. Branch / Worktree',
      missionStepAgent: '3. AI Agent',
      missionStepVerify: '4. Nx / Jest / RoboHydra',
      missionStepPR: '5. Bitbucket PR',
      startMissionBtn: 'Start mission',
      activeMissionBadge: 'Active mission',
      handoffToPRBtn: 'Handoff to PR',
      missionStartedToast: (key) => `Active mission set to ${key}`,
      agentsTitle: 'AI Agents Studio',
      agentsSubtitle:
        'Run Claude Code and OpenCode on the exact same Context Pack (Jira, Nx, RoboHydra, team rules).',
      providerLabel: 'Active agent',
      claudeCodeName: 'Claude Code',
      openCodeName: 'OpenCode',
      modelLabel: 'Model',
      sessionsStripTitle: 'Parallel sessions / Worktrees',
      newWorktreeSessionBtn: 'New session',
      sessionStatusLabels: {
        planning: 'Planning',
        editing: 'Editing',
        reviewing: 'Reviewing',
        waiting: 'Waiting',
        done: 'Done',
      },
      contextPackTitle: 'Injected Context Pack',
      contextPackDesc: 'Toggle stack blocks to assemble into the agent prompt automatically.',
      ctxJiraChip: 'Jira Ticket & AC',
      ctxNxChip: 'Nx Affected Libs',
      ctxRoboHydraChip: 'RoboHydra Scenario',
      ctxRulesChip: 'CLAUDE.md / AGENTS.md',
      ctxFailureChip: 'Jest Failure / File',
      presetPlan: 'Plan Ticket',
      presetImplement: 'Implement (React/Nx)',
      presetFixJest: 'Fix Failing Jest',
      presetReviewPR: 'Review Bitbucket PR',
      presetRoboHydra: 'Scaffold RoboHydra Mock',
      switchProviderHint: 'Switching between Claude Code and OpenCode keeps this exact Context Pack.',
      simulatedReplyNotice: 'Interactive design preview (simulated agent session output)',
      openInClaudeBtn: 'Claude Code',
      openInOpenCodeBtn: 'OpenCode',
      roboHydraTitle: 'RoboHydra Mock Studio',
      roboHydraDesc:
        'Switch API mock scenarios and HTTP overrides to verify edge cases in your local React app.',
      roboHydraRunning: 'Running',
      roboHydraStopped: 'Stopped',
      roboHydraStartBtn: 'Start RoboHydra',
      roboHydraStopBtn: 'Stop',
      roboHydraScenarioLabel: 'Active scenario',
      roboHydraScenarios: {
        happy_path: 'Happy Path (200)',
        '3ds_challenge': '3DS Challenge (202)',
        gateway_500: '500/504 Gateway Error',
        empty_state: 'Empty State (204)',
        slow_network: 'Slow Network (2s+)',
      },
      roboHydraRoutesTitle: 'Active endpoint overrides',
      roboHydraColMethod: 'Method',
      roboHydraColRoute: 'Route',
      roboHydraColStatus: 'Status',
      roboHydraColDelay: 'Delay',
      roboHydraColActive: 'On',
      roboHydraAskAgentBtn: 'Generate mock with agent',
      roboHydraSwitchedToast: (scenario) => `RoboHydra scenario active: ${scenario}`,
      nxMatrixTitle: 'Nx Affected Matrix',
      nxMatrixSubtitle: (base) => `Impacted projects on current branch vs origin/${base}`,
      nxCacheHit: 'Nx cache',
      nxFreshRun: 'Local run',
      nxRunAffectedBtn: 'nx affected (all)',
      failingJestTitle: 'Failing Jest Specs — Auto-Fix Loop',
      failingJestEmpty: 'No failing Jest specs across affected libraries.',
      rerunSpecBtn: 'Re-run',
      fixWithClaudeBtn: 'Fix with Claude',
      fixWithOpenCodeBtn: 'Fix with OpenCode',
      writeJestTestsBtn: 'Write Jest tests',
      specRerunToast: (file) => `Re-running Jest spec ${file}`,
      reviewCockpitBtn: 'Review Cockpit',
      reviewCockpitTitle: 'AI PR Review Cockpit',
      reviewRunWithLabel: 'Analyze with',
      reviewRefreshBtn: 'Re-run review',
      reviewCopyComment: 'Copy comment',
      reviewCommentCopied: 'Copied',
      reviewOpenInHub: 'Open in AI Agents Studio',
      reviewAffectedLibs: 'Affected Nx libraries',
      reviewFindingsTitle: 'Findings (team rules + diff)',
      readinessTitle: 'PR readiness pre-flight',
      readinessNx: 'Nx affected green (typecheck / lint / build)',
      readinessJest: 'Jest tests & coverage verified',
      readinessRoboHydra: 'RoboHydra mock scenario verified locally',
      readinessJira: 'Jira ticket & acceptance criteria linked',
      readinessAppendBtn: 'Insert checklist into description',
      agentRulesBanner:
        'Pinned "Agent Rules" docs are automatically attached to your Claude Code & OpenCode Context Pack.',
      agentRulesInjectedBadge: 'Auto-attached to AI Agents',
      prFeedbackBtn: (openCount) =>
        openCount > 0 ? `Feedback (${openCount})` : 'PR Feedback',
      prFeedbackTitle: 'Unresolved comments on my PR',
      prFeedbackEmpty: 'All reviewer comments are resolved on this PR.',
      prFeedbackResolvedBadge: 'Resolved',
      prFeedbackOpenBadge: 'Open',
      prFeedbackResolveBtn: 'Mark resolved',
      prFeedbackReopenBtn: 'Reopen',
      prFeedbackResolvedToast: 'Comment marked as resolved.',
      prFeedbackReopenedToast: 'Comment reopened.',
      tabConsole: 'Agent Console',
      tabReviewChanges: 'Review Changes',
      changesSubtitle:
        'Inspect every file edited by the agent across Nx libraries before committing or opening a PR.',
      keepFileBtn: 'Keep',
      revertFileBtn: 'Revert',
      keptBadge: 'Kept',
      revertedBadge: 'Reverted',
      copyCommitBtn: 'Copy commit command',
      commitCopiedToast: 'Git commit command copied.',
      openPRWithChangesBtn: 'Open PR with changes',
      changesRevertedToast: (file) => `Reverted changes in ${file}.`,
      changesKeptToast: (file) => `Kept changes in ${file}.`,
      releaseSyncTitle: 'Release Sync & Conflict Assist',
      releaseSyncDesc:
        'Rebase onto the active release branch, cherry-pick fixes across releases, or hand merge conflicts to an agent.',
      targetReleaseLabel: 'Target release branch',
      rebaseBtn: (branch) => `Rebase on ${branch}`,
      cherryPickTargetLabel: 'Cherry-pick to',
      cherryPickBtn: (branch) => `Cherry-pick → ${branch}`,
      simulateConflictBtn: 'Preview conflict',
      conflictsDetectedTitle: 'Merge conflicts detected during rebase',
      resolveWithClaudeBtn: 'Resolve (Claude)',
      resolveWithOpenCodeBtn: 'Resolve (OpenCode)',
      markConflictsResolvedBtn: 'Mark resolved',
      rebaseStartedToast: (branch) => `Rebasing current branch onto origin/${branch}.`,
      cherryPickStartedToast: (branch) => `Cherry-picking commit onto ${branch}.`,
      autoDraftStandupBtn: "Draft from today's activity",
      autoDraftStandupToast: 'Daily note drafted from your tickets, PRs, and active branch.',
    },
  },
};

export function getDefaultRecipes(lang: Language): ClaudePromptRecipe[] {
  if (lang === 'en') {
    return [
      {
        id: 'recipe-plan-ticket',
        title: 'Plan & implement a Jira ticket',
        mode: 'implement',
        flags: '--permission-mode plan',
        prompt:
          'Analyze the codebase for this ticket, propose a concise file-by-file plan before modifying code, then implement the changes with matching unit tests.',
        createdAt: '2026-01-01T09:00:00.000Z',
      },
      {
        id: 'recipe-pr-review',
        title: 'Fast Bitbucket PR audit',
        mode: 'review',
        flags: '--permission-mode plan',
        prompt:
          'Inspect the git diff of this branch against the target branch. Flag only real bugs, unhandled edge cases, regression risks, and security issues sorted by severity.',
        createdAt: '2026-01-01T09:00:00.000Z',
      },
      {
        id: 'recipe-debug-trace',
        title: 'Bug investigation & root cause',
        mode: 'debug',
        flags: '',
        prompt:
          'Trace down to the root cause before proposing a fix. Check whether other call sites share the same issue and write a failing test first.',
        createdAt: '2026-01-01T09:00:00.000Z',
      },
      {
        id: 'recipe-pr-desc',
        title: 'Draft Bitbucket PR description',
        mode: 'pr_summary',
        flags: '',
        prompt:
          'From the current git diff, write a clear Pull Request description: Jira context, technical summary of changes, watchouts, and verification steps.',
        createdAt: '2026-01-01T09:00:00.000Z',
      },
    ];
  }

  return [
    {
      id: 'recipe-plan-ticket',
      title: 'Planifier et implémenter un ticket Jira',
      mode: 'implement',
      flags: '--permission-mode plan',
      prompt:
        'Analyse le codebase pour ce ticket, propose un plan concis fichier par fichier avant de modifier le code, puis implémente les changements avec les tests unitaires associés.',
      createdAt: '2026-01-01T09:00:00.000Z',
    },
    {
      id: 'recipe-pr-review',
      title: 'Audit rapide de PR Bitbucket',
      mode: 'review',
      flags: '--permission-mode plan',
      prompt:
        'Inspecte le diff git de cette branche contre la branche cible. Identifie uniquement les bugs réels, cas limites non gérés, risques de régression et problèmes de sécurité. Classe par sévérité.',
      createdAt: '2026-01-01T09:00:00.000Z',
    },
    {
      id: 'recipe-debug-trace',
      title: 'Investigation bug & cause racine',
      mode: 'debug',
      flags: '',
      prompt:
        "Remonte jusqu'à la cause racine du bug avant de proposer un correctif. Vérifie si d'autres appels partagent la même faille et écris un test qui échoue avant le fix.",
      createdAt: '2026-01-01T09:00:00.000Z',
    },
    {
      id: 'recipe-pr-desc',
      title: 'Rédiger description PR Bitbucket',
      mode: 'pr_summary',
      flags: '',
      prompt:
        'À partir du git diff courant, rédige une description de Pull Request claire en français : contexte Jira, résumé technique des changements, points de vigilance et étapes de test.',
      createdAt: '2026-01-01T09:00:00.000Z',
    },
  ];
}
