import type {
  ClaudeMode,
  ClaudePromptRecipe,
  DailyTask,
  PRChecklist,
  PRReviewStatus,
  TicketPriority,
  TicketStatus,
  TicketType,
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
  };
  headerActions: {
    newTask: string;
    trackTicket: string;
    trackPR: string;
    copyCommand: string;
    exportJson: string;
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
  claudeModes: Record<ClaudeMode, string>;
  claudeModeDefaults: Record<ClaudeMode, string>;
  daily: {
    kpiLabel: string;
    tasksToday: string;
    noPriorities: string;
    remaining: (n: number) => string;
    activeJiraTickets: string;
    inProgressCount: (n: number) => string;
    prsToReview: string;
    pendingCount: (n: number) => string;
    myOpenPRs: string;
    approvedCount: (n: number) => string;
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
    standupTitle: string;
    copied: string;
    copySummary: string;
    yesterday: string;
    today: string;
    blockers: string;
    yesterdayPlaceholder: string;
    todayPlaceholder: string;
    blockersPlaceholder: string;
    standupNothing: string;
    standupPlanning: string;
    standupNoBlockers: string;
  };
  jira: {
    connectedPrefix: string;
    serverSyncActive: string;
    localModePrefix: string;
    localModeMiddle: string;
    localModeLink: string;
    syncing: string;
    syncBtn: string;
    syncNetworkError: string;
    formTitle: string;
    cancel: string;
    keyLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    typeLabel: string;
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
    priorityWord: (label: string) => string;
    statusAria: (key: string) => string;
    copyBranchTitle: string;
    copied: string;
    branchBtn: string;
    addToDailyTitle: string;
    openInJiraAria: (key: string) => string;
    toggleNotesAria: string;
    gitBranchLabel: string;
    copyBranchAria: string;
    jiraLinkLabel: string;
    devNotesLabel: string;
    devNotesPlaceholder: string;
    sourceLabel: string;
    sourceJira: string;
    sourceLocal: string;
    removeBtn: string;
    me: string;
  };
  bitbucket: {
    connectedPrefix: string;
    serverSyncActive: string;
    localModePrefix: string;
    localModeMiddle: string;
    localModeLink: string;
    syncing: string;
    syncBtn: string;
    syncNetworkError: string;
    formTitle: string;
    cancel: string;
    repoLabel: string;
    prNumLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    roleLabel: string;
    roleReviewer: string;
    roleAuthor: string;
    authorLabel: string;
    sourceBranchLabel: string;
    targetBranchLabel: string;
    linkedTicketLabel: string;
    urlLabel: string;
    savePR: string;
    searchPlaceholder: string;
    searchAria: string;
    tabToReview: string;
    tabMine: string;
    tabAll: string;
    tabMerged: string;
    emptyTitle: string;
    emptyTabTitle: string;
    emptyDesc: string;
    addFirstBtn: string;
    checklistCount: (n: number) => string;
    statusAria: (num: number) => string;
    statusOptionPending: string;
    statusOptionApproved: string;
    statusOptionChanges: string;
    statusOptionMerged: string;
    copyCheckoutTitle: string;
    copied: string;
    checkoutBtn: string;
    openInBitbucketAria: (num: number) => string;
    toggleChecklistAria: string;
    checklistHeading: string;
    checklistItems: Record<keyof PRChecklist, string>;
    removeBtn: string;
    teamFallback: string;
    me: string;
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
  };
  settings: {
    connectionsTitle: string;
    connectionsDesc: string;
    checkBtn: string;
    jiraTitle: string;
    jiraConfigured: (host: string | null) => string;
    jiraMissing: string;
    bitbucketTitle: string;
    bitbucketConfigured: (workspace: string | null, reposCount: number) => string;
    bitbucketMissing: string;
    configured: string;
    notConfigured: string;
    envTemplateIntro: string;
    envTemplateSuffix: string;
    copied: string;
    copyEnv: string;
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
      daily: 'Quotidien',
      dailyBreadcrumb: 'Quotidien',
      jira: 'Tickets Jira',
      jiraBreadcrumb: 'Tickets Jira',
      bitbucket: 'PRs Bitbucket',
      bitbucketBreadcrumb: 'PRs Bitbucket',
      claude: 'Claude Code',
      claudeBreadcrumb: 'Claude Code',
      settings: 'Connexions',
      settingsBreadcrumb: 'Connexions & Local',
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
    },
    headerActions: {
      newTask: 'Nouvelle tâche',
      trackTicket: 'Suivre un ticket',
      trackPR: 'Suivre une PR',
      copyCommand: 'Copier la commande',
      exportJson: 'Exporter JSON',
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
      pending: 'En attente de revue',
      approved: 'Approuvée',
      changes_requested: 'Modifications demandées',
      merged: 'Fusionnée',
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
      kpiLabel: 'Indicateurs du jour',
      tasksToday: 'Tâches du jour',
      noPriorities: 'Aucune priorité définie',
      remaining: (n) => `${n} restante${n > 1 ? 's' : ''}`,
      activeJiraTickets: 'Tickets Jira actifs',
      inProgressCount: (n) => `${n} en cours`,
      prsToReview: 'PRs à reviewer',
      pendingCount: (n) => `${n} en attente`,
      myOpenPRs: 'Mes PRs ouvertes',
      approvedCount: (n) => `${n} approuvée${n > 1 ? 's' : ''}`,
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
      emptyTasksHint:
        'Ajoutez votre première priorité ci-dessus ou importez un ticket depuis l’onglet Jira.',
      markTodo: 'Marquer comme à faire',
      markDone: 'Marquer comme terminée',
      deleteTask: 'Supprimer la tâche',
      radarTitle: 'Radar Jira & Bitbucket',
      radarDesc: 'Accès direct à vos tickets actifs et revues prioritaires.',
      radarEmptyTitle: 'Aucun ticket actif ni PR en attente pour le moment.',
      radarEmptyDesc:
        'Ajoutez vos tickets localement ou synchronisez votre instance Jira et Bitbucket via .env.',
      manageTickets: 'Gérer mes tickets',
      prToReviewTag: 'PR à reviewer',
      reviewBtn: 'Reviewer',
      focusTitle: 'Session Focus',
      pause: 'Pause',
      start: 'Démarrer',
      resetTimer: 'Réinitialiser le minuteur',
      sessionContext: 'Contexte de la session',
      freeWork: 'Travail libre / Exploration',
      standupTitle: 'Notes de Standup',
      copied: 'Copié',
      copySummary: 'Copier le résumé',
      yesterday: 'Hier',
      today: "Aujourd'hui",
      blockers: 'Bloqueurs',
      yesterdayPlaceholder: '- Terminé la PR sur le module facturation...',
      todayPlaceholder: '- Avancer sur le ticket Jira courant + reviewer 2 PRs...',
      blockersPlaceholder: '- En attente de validation API ou aucun bloqueur',
      standupNothing: '- Rien à signaler',
      standupPlanning: '- En cours de planification',
      standupNoBlockers: '- Aucun',
    },
    jira: {
      connectedPrefix: 'Connecté à',
      serverSyncActive: 'Synchronisation serveur active',
      localModePrefix:
        'Mode local actif · Pour synchroniser automatiquement vos tickets Jira Cloud, configurez les variables',
      localModeMiddle: 'dans',
      localModeLink: 'Connexions & Local',
      syncing: 'Synchronisation...',
      syncBtn: 'Synchroniser Jira',
      syncNetworkError: 'Erreur réseau lors de la synchronisation avec Jira.',
      formTitle: 'Suivre un nouveau ticket Jira',
      cancel: 'Annuler',
      keyLabel: 'Clé Jira *',
      titleLabel: 'Titre du ticket *',
      titlePlaceholder: 'Corriger le rafraîchissement du token OAuth sur le portail client',
      typeLabel: 'Type',
      priorityLabel: 'Priorité',
      statusLabel: 'Statut',
      urlLabel: 'Lien Jira (optionnel)',
      notesLabel: 'Notes techniques (contexte pour Claude Code)',
      notesPlaceholder: "Fichiers concernés, critères d'acceptation, contraintes d'API...",
      suggestedBranch: 'Branche suggérée :',
      saveTicket: 'Enregistrer le ticket',
      searchPlaceholder: 'Filtrer par clé, titre ou branche...',
      searchAria: 'Rechercher des tickets Jira',
      filterAll: 'Tous',
      emptyTitle: 'Aucun ticket Jira suivi pour le moment.',
      emptySearchTitle: 'Aucun ticket ne correspond à votre recherche.',
      emptyDesc:
        'Ajoutez un ticket manuellement pour préparer votre branche git et votre session Claude Code, ou connectez Jira Cloud via .env.',
      addFirstBtn: 'Ajouter un premier ticket',
      priorityWord: (label) => `Priorité ${label.toLowerCase()}`,
      statusAria: (key) => `Statut du ticket ${key}`,
      copyBranchTitle: 'Copier git checkout -b',
      copied: 'Copié',
      branchBtn: 'Branche',
      addToDailyTitle: 'Ajouter aux priorités du jour',
      openInJiraAria: (key) => `Ouvrir ${key} dans Jira`,
      toggleNotesAria: 'Afficher les notes techniques',
      gitBranchLabel: 'Branche git',
      copyBranchAria: 'Copier la commande de branche',
      jiraLinkLabel: 'Lien Jira',
      devNotesLabel: 'Notes de développement (injectées automatiquement dans Claude Code)',
      devNotesPlaceholder: "Critères d'acceptation, endpoints impactés, remarques...",
      sourceLabel: 'Source :',
      sourceJira: 'Jira Cloud',
      sourceLocal: 'Suivi local',
      removeBtn: 'Retirer de la liste',
      me: 'Moi',
    },
    bitbucket: {
      connectedPrefix: 'Workspace Bitbucket',
      serverSyncActive: 'Synchronisation serveur active',
      localModePrefix:
        'Mode local actif · Pour charger vos Pull Requests Bitbucket automatiquement, renseignez',
      localModeMiddle: 'dans',
      localModeLink: 'Connexions & Local',
      syncing: 'Synchronisation...',
      syncBtn: 'Synchroniser Bitbucket',
      syncNetworkError: 'Erreur réseau lors de la synchronisation avec Bitbucket.',
      formTitle: 'Suivre une Pull Request Bitbucket',
      cancel: 'Annuler',
      repoLabel: 'Dépôt (repo) *',
      prNumLabel: 'N° PR',
      titleLabel: 'Titre de la PR *',
      titlePlaceholder: 'feat(ENG-241): retry exponentiel sur les webhooks Stripe',
      roleLabel: 'Rôle',
      roleReviewer: 'À reviewer',
      roleAuthor: 'Ma PR (auteur)',
      authorLabel: 'Auteur',
      sourceBranchLabel: 'Branche source',
      targetBranchLabel: 'Branche cible',
      linkedTicketLabel: 'Ticket Jira lié (optionnel)',
      urlLabel: 'Lien Bitbucket (optionnel)',
      savePR: 'Enregistrer la PR',
      searchPlaceholder: 'Filtrer par repo, titre, auteur ou branche...',
      searchAria: 'Rechercher des Pull Requests',
      tabToReview: 'À reviewer',
      tabMine: 'Mes PRs',
      tabAll: 'Toutes',
      tabMerged: 'Fusionnées',
      emptyTitle: 'Aucune Pull Request Bitbucket suivie.',
      emptyTabTitle: 'Aucune PR dans cette vue.',
      emptyDesc:
        'Ajoutez une PR à surveiller localement avec sa checklist de revue, ou connectez votre workspace Bitbucket via .env.',
      addFirstBtn: 'Ajouter une Pull Request',
      checklistCount: (n) => `Checklist ${n}/4`,
      statusAria: (num) => `Statut de revue pour PR #${num}`,
      statusOptionPending: 'En attente',
      statusOptionApproved: 'Approuvée',
      statusOptionChanges: 'Modifs demandées',
      statusOptionMerged: 'Fusionnée',
      copyCheckoutTitle: 'Copier git fetch & checkout',
      copied: 'Copié',
      checkoutBtn: 'Checkout',
      openInBitbucketAria: (num) => `Ouvrir PR #${num} dans Bitbucket`,
      toggleChecklistAria: 'Afficher la checklist de review',
      checklistHeading: 'Checklist de revue locale',
      checklistItems: {
        testsChecked: 'Tests unitaires et cas nominaux vérifiés',
        edgeCases: 'Cas limites et gestion des erreurs couverts',
        security: 'Validation des entrées et absence de fuite de secrets',
        readability: 'Lisibilité, nommage et découpage propres',
      },
      removeBtn: 'Retirer',
      teamFallback: 'Équipe',
      me: 'Moi',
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
    },
    settings: {
      connectionsTitle: 'Connexions serveur Jira & Bitbucket',
      connectionsDesc:
        'Les identifiants restent exclusivement côté serveur dans vos variables d’environnement et ne transitent jamais par le navigateur.',
      checkBtn: 'Vérifier',
      jiraTitle: 'Jira Cloud (REST API v3)',
      jiraConfigured: (host) => `Hôte configuré : ${host}`,
      jiraMissing: 'Variables requises : JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN',
      bitbucketTitle: 'Bitbucket Cloud (API 2.0)',
      bitbucketConfigured: (workspace, count) =>
        `Workspace : ${workspace}${
          count > 0 ? ` · ${count} dépôt(s) filtré(s)` : ' · Dépôts récents automatiques'
        }`,
      bitbucketMissing:
        'Variables requises : BITBUCKET_WORKSPACE, BITBUCKET_USERNAME, BITBUCKET_APP_PASSWORD',
      configured: 'Configuré',
      notConfigured: 'Non configuré',
      envTemplateIntro: 'Modèle à ajouter dans votre fichier local',
      envTemplateSuffix: '(ou dans les Secrets)',
      copied: 'Copié',
      copyEnv: 'Copier .env',
      languageTitle: "Langue de l'interface",
      languageDesc: 'Basculez à tout moment entre le français et l’anglais.',
      frenchLabel: 'Français',
      englishLabel: 'English',
      localDataTitle: 'Données locales du poste',
      localDataDesc:
        'Vos tâches quotidiennes, notes de standup, tickets suivis, checklists de PR et recettes Claude Code sont stockés localement dans votre navigateur.',
      exportBtn: 'Exporter en JSON',
      importBtn: 'Importer une sauvegarde',
      resetBtn: 'Réinitialiser les données locales',
      confirmResetBtn: 'Confirmer la suppression',
      cancelBtn: 'Annuler',
      importInvalid: 'Fichier JSON invalide.',
      importSuccess: 'Sauvegarde importée avec succès.',
      importReadError: 'Impossible de lire ce fichier JSON.',
    },
  },
  en: {
    docTitle: 'DevFlow — Developer Daily Workspace',
    nav: {
      daily: 'Daily',
      dailyBreadcrumb: 'Daily Flow',
      jira: 'Jira Tickets',
      jiraBreadcrumb: 'Jira Tickets',
      bitbucket: 'Bitbucket PRs',
      bitbucketBreadcrumb: 'Bitbucket PRs',
      claude: 'Claude Code',
      claudeBreadcrumb: 'Claude Code',
      settings: 'Connections',
      settingsBreadcrumb: 'Connections & Local',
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
    },
    headerActions: {
      newTask: 'New task',
      trackTicket: 'Track ticket',
      trackPR: 'Track PR',
      copyCommand: 'Copy command',
      exportJson: 'Export JSON',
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
      pending: 'Awaiting review',
      approved: 'Approved',
      changes_requested: 'Changes requested',
      merged: 'Merged',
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
      kpiLabel: 'Daily summary metrics',
      tasksToday: 'Today’s tasks',
      noPriorities: 'No priorities set',
      remaining: (n) => `${n} remaining`,
      activeJiraTickets: 'Active Jira tickets',
      inProgressCount: (n) => `${n} in progress`,
      prsToReview: 'PRs to review',
      pendingCount: (n) => `${n} pending`,
      myOpenPRs: 'My open PRs',
      approvedCount: (n) => `${n} approved`,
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
      emptyTasksHint:
        'Add your first priority above or send a ticket directly from the Jira tab.',
      markTodo: 'Mark as open',
      markDone: 'Mark as done',
      deleteTask: 'Delete task',
      radarTitle: 'Jira & Bitbucket Radar',
      radarDesc: 'Quick access to active tickets and pending code reviews.',
      radarEmptyTitle: 'No active tickets or pending PR reviews right now.',
      radarEmptyDesc:
        'Track items locally or connect your Jira and Bitbucket workspaces via .env.',
      manageTickets: 'Manage tickets',
      prToReviewTag: 'PR to review',
      reviewBtn: 'Review',
      focusTitle: 'Focus Session',
      pause: 'Pause',
      start: 'Start',
      resetTimer: 'Reset timer',
      sessionContext: 'Session context',
      freeWork: 'Free work / Exploration',
      standupTitle: 'Standup Notes',
      copied: 'Copied',
      copySummary: 'Copy summary',
      yesterday: 'Yesterday',
      today: 'Today',
      blockers: 'Blockers',
      yesterdayPlaceholder: '- Wrapped up the billing webhook PR...',
      todayPlaceholder: '- Work on current Jira ticket + review 2 PRs...',
      blockersPlaceholder: '- Waiting on API sign-off or no blockers',
      standupNothing: '- Nothing to report',
      standupPlanning: '- Planning in progress',
      standupNoBlockers: '- None',
    },
    jira: {
      connectedPrefix: 'Connected to',
      serverSyncActive: 'Server sync active',
      localModePrefix:
        'Local mode active · To automatically sync your Jira Cloud tickets, configure',
      localModeMiddle: 'in',
      localModeLink: 'Connections & Local',
      syncing: 'Syncing...',
      syncBtn: 'Sync Jira',
      syncNetworkError: 'Network error while syncing with Jira.',
      formTitle: 'Track a new Jira ticket',
      cancel: 'Cancel',
      keyLabel: 'Jira key *',
      titleLabel: 'Ticket summary *',
      titlePlaceholder: 'Fix OAuth token refresh race condition on client portal',
      typeLabel: 'Type',
      priorityLabel: 'Priority',
      statusLabel: 'Status',
      urlLabel: 'Jira URL (optional)',
      notesLabel: 'Technical notes (injected into Claude Code)',
      notesPlaceholder: 'Affected files, acceptance criteria, API constraints...',
      suggestedBranch: 'Suggested branch:',
      saveTicket: 'Save ticket',
      searchPlaceholder: 'Filter by key, summary, or branch...',
      searchAria: 'Search Jira tickets',
      filterAll: 'All',
      emptyTitle: 'No Jira tickets tracked yet.',
      emptySearchTitle: 'No tickets match your search.',
      emptyDesc:
        'Add a ticket locally to prepare your git branch and Claude Code session, or connect Jira Cloud via .env.',
      addFirstBtn: 'Add first ticket',
      priorityWord: (label) => `${label} priority`,
      statusAria: (key) => `Status for ticket ${key}`,
      copyBranchTitle: 'Copy git checkout -b',
      copied: 'Copied',
      branchBtn: 'Branch',
      addToDailyTitle: 'Add to today’s priorities',
      openInJiraAria: (key) => `Open ${key} in Jira`,
      toggleNotesAria: 'Toggle technical notes',
      gitBranchLabel: 'Git branch',
      copyBranchAria: 'Copy branch command',
      jiraLinkLabel: 'Jira link',
      devNotesLabel: 'Engineering notes (automatically injected into Claude Code)',
      devNotesPlaceholder: 'Acceptance criteria, impacted endpoints, notes...',
      sourceLabel: 'Source:',
      sourceJira: 'Jira Cloud',
      sourceLocal: 'Local tracking',
      removeBtn: 'Remove from list',
      me: 'Me',
    },
    bitbucket: {
      connectedPrefix: 'Bitbucket workspace',
      serverSyncActive: 'Server sync active',
      localModePrefix:
        'Local mode active · To automatically fetch your Bitbucket Pull Requests, set',
      localModeMiddle: 'in',
      localModeLink: 'Connections & Local',
      syncing: 'Syncing...',
      syncBtn: 'Sync Bitbucket',
      syncNetworkError: 'Network error while syncing with Bitbucket.',
      formTitle: 'Track a Bitbucket Pull Request',
      cancel: 'Cancel',
      repoLabel: 'Repository *',
      prNumLabel: 'PR #',
      titleLabel: 'PR title *',
      titlePlaceholder: 'feat(ENG-241): exponential backoff on Stripe webhooks',
      roleLabel: 'Role',
      roleReviewer: 'To review',
      roleAuthor: 'My PR (author)',
      authorLabel: 'Author',
      sourceBranchLabel: 'Source branch',
      targetBranchLabel: 'Target branch',
      linkedTicketLabel: 'Linked Jira ticket (optional)',
      urlLabel: 'Bitbucket URL (optional)',
      savePR: 'Save PR',
      searchPlaceholder: 'Filter by repo, title, author, or branch...',
      searchAria: 'Search Pull Requests',
      tabToReview: 'To review',
      tabMine: 'My PRs',
      tabAll: 'All',
      tabMerged: 'Merged',
      emptyTitle: 'No Bitbucket Pull Requests tracked yet.',
      emptyTabTitle: 'No PRs in this view.',
      emptyDesc:
        'Track a PR locally with its review checklist, or connect your Bitbucket workspace via .env.',
      addFirstBtn: 'Add Pull Request',
      checklistCount: (n) => `Checklist ${n}/4`,
      statusAria: (num) => `Review status for PR #${num}`,
      statusOptionPending: 'Pending',
      statusOptionApproved: 'Approved',
      statusOptionChanges: 'Changes req.',
      statusOptionMerged: 'Merged',
      copyCheckoutTitle: 'Copy git fetch & checkout',
      copied: 'Copied',
      checkoutBtn: 'Checkout',
      openInBitbucketAria: (num) => `Open PR #${num} in Bitbucket`,
      toggleChecklistAria: 'Toggle review checklist',
      checklistHeading: 'Local review checklist',
      checklistItems: {
        testsChecked: 'Unit tests and happy paths verified',
        edgeCases: 'Edge cases and error handling covered',
        security: 'Input validation and no leaked secrets',
        readability: 'Clean naming, structure, and readability',
      },
      removeBtn: 'Remove',
      teamFallback: 'Team',
      me: 'Me',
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
    },
    settings: {
      connectionsTitle: 'Jira & Bitbucket server connections',
      connectionsDesc:
        'Credentials stay strictly on the server in your environment variables and are never sent to the browser.',
      checkBtn: 'Check',
      jiraTitle: 'Jira Cloud (REST API v3)',
      jiraConfigured: (host) => `Configured host: ${host}`,
      jiraMissing: 'Required variables: JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN',
      bitbucketTitle: 'Bitbucket Cloud (API 2.0)',
      bitbucketConfigured: (workspace, count) =>
        `Workspace: ${workspace}${
          count > 0 ? ` · ${count} filtered repo(s)` : ' · Automatic recent repos'
        }`,
      bitbucketMissing:
        'Required variables: BITBUCKET_WORKSPACE, BITBUCKET_USERNAME, BITBUCKET_APP_PASSWORD',
      configured: 'Configured',
      notConfigured: 'Not configured',
      envTemplateIntro: 'Template to add to your local',
      envTemplateSuffix: 'file (or Secrets)',
      copied: 'Copied',
      copyEnv: 'Copy .env',
      languageTitle: 'Interface language',
      languageDesc: 'Switch between French and English at any time.',
      frenchLabel: 'Français',
      englishLabel: 'English',
      localDataTitle: 'Local workspace data',
      localDataDesc:
        'Your daily tasks, standup notes, tracked tickets, PR checklists, and Claude Code recipes are stored locally in your browser.',
      exportBtn: 'Export JSON',
      importBtn: 'Import backup',
      resetBtn: 'Reset local data',
      confirmResetBtn: 'Confirm reset',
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
