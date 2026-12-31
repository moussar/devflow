import type {
  ClaudeMode,
  ClaudePromptRecipe,
  CommandFamily,
  CommandFieldKey,
  CommandRunStatus,
  DailyTask,
  GitBranchState,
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
