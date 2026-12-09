/**
 * Factory strings, French and English, following Canvas' language setting (i18next's
 * current language; anything other than French falls back to English). Kept out of
 * the upstream translation.json, which requires all 16 Canvas languages per key.
 *
 * One table: every key has both languages, so a missing translation is a type error.
 */
import React from "react";
import { useTranslation } from "react-i18next";
import { WORKFLOW_STRINGS } from "./workflows/strings";

const BASE = {
  // common
  loading: ["Chargement…", "Loading…"],
  apiUnreachable: [
    "API de la factory injoignable : {msg}",
    "Factory API unreachable: {msg}",
  ],
  cancel: ["Annuler", "Cancel"],
  save: ["Enregistrer", "Save"],
  confirm: ["Confirmer", "Confirm"],
  none: ["Rien", "Nothing"],
  allProjects: ["Tous les projets", "All projects"],
  project: ["Projet", "Project"],
  chooseProject: [
    "Choisis un projet dans la barre latérale.",
    "Pick a project in the sidebar.",
  ],
  inactive: ["inactif", "inactive"],
  inError: ["en erreur", "error"],
  paused: ["en pause", "paused"],
  // navigation
  navTickets: ["Tickets", "Tickets"],
  navWorkflows: ["Workflows", "Workflows"],
  navProject: ["Projet", "Project"],
  navMemory: ["Mémoire", "Memory"],
  navInbox: ["À traiter", "Inbox"],
  ticketsFilters: ["Filtres", "Filters"],
  // inbox
  inboxHint: [
    "Ce qui attend ta réponse : questions des agents, décisions, runs en échec.",
    "What waits on you: agents' questions, decisions, failed runs.",
  ],
  inboxEmpty: ["Rien à traiter.", "Nothing waiting."],
  inboxQuestions: ["Questions des agents", "Agents' questions"],
  inboxDecisions: ["Décisions attendues", "Decisions waiting"],
  inboxFailed: ["En échec", "Failed"],
  inboxDecide: ["Décider", "Decide"],
  inboxResume: ["Reprendre", "Resume"],
  inboxOpenConversation: ["Ouvrir la conversation", "Open the conversation"],
  // questions (factory_ask)
  questionTitle: [
    "Question de l'agent (Q{id})",
    "Question from the agent (Q{id})",
  ],
  questionMulti: ["plusieurs choix possibles", "several choices allowed"],
  questionRecommended: ["Recommandé", "Recommended"],
  questionOther: ["Autre réponse…", "Other answer…"],
  questionSend: ["Répondre", "Answer"],
  questionSent: [
    "Réponse envoyée (Q{id}). L'agent la reçoit dans la conversation.",
    "Answer sent (Q{id}). The agent gets it in the conversation.",
  ],
  // memory (Claude-Mem of the project's agent)
  memHint: [
    "Ce que l'agent de {p} retient d'une session à l'autre (Claude-Mem) : observations, réglages, consommation.",
    "What {p}'s agent remembers across sessions (Claude-Mem): observations, settings, usage.",
  ],
  memHintNoProject: [
    "La mémoire de l'agent (Claude-Mem) d'un projet.",
    "A project's agent memory (Claude-Mem).",
  ],
  memUnavailable: [
    "Claude-Mem ne répond pas dans le pod de l'agent ({reason}). Le plugin est peut-être désactivé ou pas encore démarré : une session de l'agent le relance.",
    "Claude-Mem is not answering in the agent pod ({reason}). The plugin may be disabled or not started yet: an agent session starts it.",
  ],
  memTileObservations: ["Observations", "Observations"],
  memTileSessions: ["Sessions", "Sessions"],
  memTileDb: ["Base", "Database"],
  memTileQueue: ["En attente", "Queued"],
  memSince: ["depuis le {when}", "since {when}"],
  memSummaries: ["{n} résumé(s)", "{n} summary(ies)"],
  memProcessing: ["observation en cours", "observing"],
  memIdle: ["au repos", "idle"],
  memCompliant: [
    "L'observateur utilise l'abonnement Claude ({provider}, {auth}) : aucune API payante.",
    "The observer runs on the Claude subscription ({provider}, {auth}): no paid API.",
  ],
  memNotCompliant: [
    "Attention : l'observateur n'est pas configuré sur l'abonnement Claude (fournisseur {provider}, authentification {auth}, repli {fallback}). Corrige ~/.claude-mem/settings.json dans le pod ou désactive l'observateur.",
    "Warning: the observer is not set to the Claude subscription (provider {provider}, auth {auth}, fallback {fallback}). Fix ~/.claude-mem/settings.json in the pod or turn the observer off.",
  ],
  memSettings: ["Réglages", "Settings"],
  memPlugin: [
    "Claude-Mem actif pour l'agent",
    "Claude-Mem enabled for the agent",
  ],
  memPluginHint: [
    "Désactivé, les nouvelles sessions ne lisent ni n'enregistrent plus rien ; la mémoire existante est conservée.",
    "When off, new sessions neither read nor record anything; the existing memory is kept.",
  ],
  memPluginMissing: [
    "Le plugin n'est pas installé dans le pod (setup-agent-home.sh --with-claude-mem).",
    "The plugin is not installed in the pod (setup-agent-home.sh --with-claude-mem).",
  ],
  memPluginOff: ["Désactiver", "Turn off"],
  memPluginOffConfirm: [
    "Désactiver Claude-Mem pour l'agent ? Les sessions suivantes démarreront sans mémoire.",
    "Turn Claude-Mem off for the agent? Next sessions will start without memory.",
  ],
  memPluginChanged: [
    "Plugin mis à jour (effet aux prochaines sessions)",
    "Plugin updated (applies to next sessions)",
  ],
  memObserver: ["Observer les sessions", "Observe sessions"],
  memObserverHint: [
    "Chaque observation consomme le quota de l'abonnement Claude (modèle ci-dessous). Désactivé, la mémoire existante reste lue au démarrage des sessions.",
    "Each observation uses the Claude subscription quota (model below). When off, the existing memory is still read when sessions start.",
  ],
  memModel: ["Modèle de l'observateur", "Observer model"],
  memModelHint: [
    "haiku consomme le moins de quota.",
    "haiku uses the least quota.",
  ],
  memContext: [
    "Observations injectées au démarrage",
    "Observations injected at start",
  ],
  memContextHint: [
    "Contexte donné à chaque nouvelle session (0 à 500).",
    "Context given to each new session (0 to 500).",
  ],
  memSkipSubagents: ["Ignorer les sous-agents", "Skip sub-agents"],
  memRedact: [
    "Masquer les secrets détectés dans les observations",
    "Redact secrets found in observations",
  ],
  memSaved: ["Réglage enregistré", "Setting saved"],
  memObservations: ["Observations", "Observations"],
  memObservationsHint: [
    "Les plus récentes d'abord. Supprime ce qui est faux ou obsolète : l'agent ne le relira plus.",
    "Newest first. Delete what is wrong or stale: the agent will not read it again.",
  ],
  memSearch: ["Rechercher dans la mémoire…", "Search the memory…"],
  memSearchGo: ["Rechercher", "Search"],
  memProjectFilter: ["Projet Claude-Mem", "Claude-Mem project"],
  memAllProjects: ["Tous les dossiers", "All folders"],
  memEmpty: ["Aucune observation.", "No observation."],
  memNoResult: ["Aucun résultat.", "No result."],
  memUntitled: ["(sans titre)", "(untitled)"],
  memFiles: ["Fichiers", "Files"],
  memDelete: ["Supprimer", "Delete"],
  memDeleteConfirm: [
    "Supprimer définitivement l'observation « {title} » ?",
    'Permanently delete the observation "{title}"?',
  ],
  memDeleted: ["Observation supprimée", "Observation deleted"],
  memPrev: ["← Plus récentes", "← Newer"],
  memNext: ["Plus anciennes →", "Older →"],
  memPage: ["{from}–{to}", "{from}–{to}"],
  navGroup: ["Factory", "Factory"],
  // run states
  stateQUEUED: ["en file", "queued"],
  stateBLOCKED: ["bloqué", "blocked"],
  stateACTIVE: ["en cours", "running"],
  stateHUMAN: ["à valider", "to review"],
  stateWAITING: ["en attente", "waiting"],
  stateCOMPLETED: ["terminé", "done"],
  stateFAILED: ["échec", "failed"],
  stateCANCELLED: ["annulé", "cancelled"],
  // durations
  justNow: ["à l'instant", "just now"],
  minutes: ["{n} min", "{n} min"],
  hours: ["{n} h", "{n} h"],
  hoursMinutes: ["{h} h {m}", "{h} h {m}"],
  days: ["{n} j", "{n} d"],
  daysHours: ["{d} j {h} h", "{d} d {h} h"],
  seconds: ["{n} s", "{n} s"],
  // tickets page
  ticketsTitle: ["Tickets", "Tickets"],
  decisionsWaiting: ["{n} décision(s) attendue(s)", "{n} decision(s) waiting"],
  projectColumns: ["colonnes du projet", "project columns"],
  search: ["Rechercher (#, titre, étape)", "Search (#, title, step)"],
  allWorkflows: ["Tous les workflows", "All workflows"],
  configure: ["Configurer", "Configure"],
  newTicket: ["Nouveau ticket", "New ticket"],
  startOnIssue: ["Lancer sur une issue", "Start on an issue"],
  colHuman: ["À valider", "To review"],
  colHumanHint: ["une décision t'attend", "a decision is waiting for you"],
  colActive: ["En cours", "In progress"],
  colActiveHint: [
    "l'agent travaille ou attend un évènement",
    "the agent works or waits for an event",
  ],
  colQueued: ["En file", "Queued"],
  colQueuedHint: ["pas encore pris en charge", "not picked up yet"],
  colFailed: ["Échec", "Failed"],
  colFailedHint: ["à relancer ou abandonner", "retry or give up"],
  colDone: ["Terminés", "Done"],
  colDoneHint: ["terminés ou annulés", "completed or cancelled"],
  colOther: ["Autres", "Other"],
  colOtherHint: ["aucune colonne ne correspond", "no column matches"],
  showMore: ["Voir les {n} autres", "Show {n} more"],
  showLess: ["Réduire", "Show less"],
  decide: ["Décider", "Decide"],
  conversation: ["Conversation", "Conversation"],
  workflow: ["Workflow", "Workflow"],
  retry: ["Relancer", "Retry"],
  retryConfirm: [
    "Relancer #{issue} avec le workflow {wf} ?",
    "Retry #{issue} with workflow {wf}?",
  ],
  retried: ["#{issue} relancé", "#{issue} restarted"],
  resumeRun: ["Reprendre…", "Resume…"],
  resumeTitle: [
    "Reprendre le run {id} à une étape",
    "Resume run {id} at a step",
  ],
  resumeHint: [
    "Même branche, même espace de travail, même conversation : rien n'est refait avant l'étape choisie, et chaque boucle repart avec son nombre de passages.",
    "Same branch, workspace and conversation: nothing before the chosen step is redone, and every loop gets its full number of passes again.",
  ],
  resumeNode: ["Étape de reprise", "Resume at"],
  resumeComment: [
    "Consigne pour l'agent (facultatif)",
    "Note for the agent (optional)",
  ],
  resumeConfirm: ["Reprendre", "Resume"],
  resumed: ["Run {id} repris à « {node} »", "Run {id} resumed at “{node}”"],
  closeRun: ["Clôturer…", "Close…"],
  closeTitle: ["Clôturer {subject} ?", "Close {subject}?"],
  closeHint: [
    "L'agent s'arrête, le run est annulé et le label déclencheur retiré : la factory ne le relance pas. Sa stack est arrêtée ; sa sandbox est gardée jusqu'à l'archivage de la conversation. « Reprendre » reste possible.",
    "The agent stops, the run is cancelled and its trigger label removed: the factory does not start it again. Its stack is stopped; its sandbox is kept until the conversation is archived. “Resume” stays possible.",
  ],
  closeIssue: ["Fermer aussi l'issue GitHub", "Also close the GitHub issue"],
  closeComment: ["Raison (facultatif)", "Reason (optional)"],
  closeConfirm: ["Clôturer", "Close"],
  closed: ["{subject} clôturé", "{subject} closed"],
  opensWhenPicked: [
    "La conversation s'ouvrira à la prise en charge.",
    "The conversation opens when the factory picks it up.",
  ],
  otherProject: ["projet {p}", "project {p}"],
  // new ticket
  taskType: ["Type de tâche", "Task type"],
  description: [
    "Description (1re ligne = titre de l'issue GitHub)",
    "Description (first line = GitHub issue title)",
  ],
  createAndStart: ["Créer l'issue et lancer", "Create the issue and start"],
  ticketCreated: [
    "Ticket #{issue} créé. La conversation s'ouvre dès que la factory le prend en charge.",
    "Ticket #{issue} created. Its conversation opens when the factory picks it up.",
  ],
  titleTooShort: [
    "La première ligne (titre de l'issue) est trop courte.",
    "The first line (issue title) is too short.",
  ],
  notProjectBackend: [
    "Le backend actif n'est pas un projet factory : tous les projets sont affichés. Choisis un projet dans le sélecteur de backend, en bas de la barre latérale.",
    "The active backend is not a factory project: every project is shown. Pick a project in the backend selector at the bottom of the sidebar.",
  ],
  noActiveProject: [
    "Aucun projet actif : impossible de créer un ticket.",
    "No running project: cannot create a ticket.",
  ],
  issueNumber: ["n° d'issue", "issue #"],
  start: ["Démarrer", "Start"],
  runCreated: [
    "Run {run} créé pour #{issue}.",
    "Run {run} created for #{issue}.",
  ],
  // task type picker
  freeChat: ["Chat libre", "Plain chat"],
  freeChatHint: [
    "Une conversation normale, sans ticket ni workflow.",
    "A normal conversation, no ticket nor workflow.",
  ],
  factoryTicketOf: ["Ticket factory · {repo}", "Factory ticket · {repo}"],
  byDefault: ["{name} (par défaut)", "{name} (default)"],
  factoryTicketHint: [
    "Ticket factory : le message devient une issue GitHub (1re ligne = titre) et le workflow démarre dessus.",
    "Factory ticket: the message becomes a GitHub issue (first line = title) and the workflow starts on it.",
  ],
  composerPlaceholder: [
    "Décris la tâche : la 1re ligne devient le titre de l'issue",
    "Describe the task: the first line becomes the issue title",
  ],
  noAttachments: [
    "Les pièces jointes ne passent pas par la factory : mets un lien dans le texte.",
    "Attachments do not go through the factory: put a link in the text.",
  ],
  // status bar
  factoryActive: [
    "Factory active · {n} agent(s) en cours",
    "Factory running · {n} agent(s) working",
  ],
  factoryPaused: ["Factory en pause (par {by})", "Factory paused (by {by})"],
  pauseAll: ["Tout mettre en pause", "Pause everything"],
  pauseAllConfirm: [
    "Mettre toute la factory en pause ? Aucune nouvelle étape ne sera envoyée, pour aucun projet (les tours d'agent en cours se terminent).",
    "Pause the whole factory? No new step is sent for any project (running agent turns finish).",
  ],
  resume: ["Reprendre", "Resume"],
  pausedToast: ["Factory en pause", "Factory paused"],
  resumedToast: ["Factory relancée", "Factory resumed"],
  quotaOk: ["{label} : quota OK", "{label}: quota OK"],
  quotaHit: [
    "{label} : quota atteint, l'agent reprend vers {time} ({projects}) ; tes décisions sont prises en compte",
    "{label}: quota reached, the agent resumes around {time} ({projects}); your decisions still go through",
  ],
  pushOn: ["Push ntfy actif", "ntfy push on"],
  pushOff: ["Push non configuré", "Push not configured"],
  browserNotifyOn: [
    "Notifications du navigateur : oui",
    "Browser notifications: on",
  ],
  browserNotifyOff: ["Activer les notifications", "Turn notifications on"],
  notifyDenied: [
    "Notifications refusées par le navigateur (réglage du site).",
    "Notifications blocked by the browser (site setting).",
  ],
  // decision
  decisionTitle: ["Décision", "Decision"],
  openConversation: ["Ouvrir la conversation", "Open the conversation"],
  noReviewFiles: [
    "Cette étape ne liste aucun fichier : voir la conversation.",
    "This step lists no file: see the conversation.",
  ],
  fileMissing: [
    "Fichier absent du workspace du ticket.",
    "File missing from the ticket workspace.",
  ],
  truncated: [
    "(tronqué : la suite est dans la conversation)",
    "(truncated: the rest is in the conversation)",
  ],
  mockup: ["maquette", "mockup"],
  mockupFrame: ["Maquette {path}", "Mockup {path}"],
  fileTooLarge: [
    "Trop volumineux pour être affiché ici (plus de 2 Mo) : voir le workspace du ticket.",
    "Too large to show here (over 2 MB): see the ticket workspace.",
  ],
  comment: [
    "Commentaire (transmis à l'agent avec la décision)",
    "Comment (sent to the agent with the decision)",
  ],
  commentRequired: [
    "« {label} » demande un commentaire.",
    "“{label}” needs a comment.",
  ],
  decideConfirm: ["{label} : {what} ?", "{label}: {what}?"],
  decisionSent: [
    "{label} envoyé. La factory l'applique au prochain passage.",
    "{label} sent. The factory applies it on its next pass.",
  ],
  wfReviewModel: ["Modèle du relecteur", "Reviewer model"],
  wfReviewTriage: [
    "Tri par le propriétaire : chaque constat est soumis au tri (nœud humain « constats de » ce nœud) au lieu de repartir directement vers l'agent",
    "Owner triage: every finding goes to the triage (human node taking its findings from this node) instead of straight back to the agent",
  ],
  triageApply: ["Appliquer", "Apply"],
  triageIgnore: ["Ignorer", "Ignore"],
  triageEdit: ["Modifier", "Rewrite"],
  triageEditPlaceholder: [
    "Ce que l'agent doit faire à la place",
    "What the agent should do instead",
  ],
  triageEditMissing: [
    "Écris la consigne des constats à modifier",
    "Write the instruction of the findings to rewrite",
  ],
  triageImportant: ["important", "important"],
  triageNit: ["détail", "nit"],
  triageProposal: ["Proposition :", "Proposal:"],
  triageNote: [
    "Remarque pour l'agent (facultatif)",
    "Note for the agent (optional)",
  ],
  triageSend: [
    "Envoyer {n} constat(s) à l'agent",
    "Send {n} finding(s) to the agent",
  ],
  triageSkip: ["Tout ignorer et continuer", "Ignore all and go on"],
  decisionWaiting: [
    "Décision attendue sur {what}",
    "Decision waiting on {what}",
  ],
  approvedFiles: ["Fichiers à relire", "Files to review"],
  // banner
  showGraph: ["Voir le graphe", "Show graph"],
  hideGraph: ["Masquer le graphe", "Hide graph"],
  outcomeHintApprove: [
    "Valide et passe à l'étape suivante.",
    "Approves and moves on to the next step.",
  ],
  outcomeHintChanges: [
    "Renvoie à l'agent avec ton commentaire.",
    "Sends it back to the agent with your comment.",
  ],
  outcomeHintReject: ["Arrête le run.", "Stops the run."],
  decisionComment: [
    "Ton commentaire (facultatif, transmis à l'agent)",
    "Your comment (optional, passed on to the agent)",
  ],
  decisionNeedsComment: ["commentaire requis", "comment required"],
  decisionFiles: ["Relire les fichiers ({n})", "Review the files ({n})"],
  decisionMore: ["Voir tout", "Show all"],
  decisionSentInline: [
    "Décision envoyée : {label}. La factory reprend au prochain cycle.",
    "Decision sent: {label}. The factory resumes on its next cycle.",
  ],
  demoTitle: ["Démo ({n})", "Demo ({n})"],
  demoNone: [
    "Pas de capture : voir les notes de la démo.",
    "No screenshot: see the demo notes.",
  ],
  demoShowNotes: ["Notes de la démo", "Demo notes"],
  demoHideNotes: ["Masquer les notes", "Hide notes"],
  decisionDemo: ["Voir la démo", "See the demo"],
  decisionPreview: ["Tester dans l'aperçu", "Test in the preview"],
  previewStacks: ["Toutes les stacks", "All stacks"],
  previewTab: ["Aperçu", "Preview"],
  previewTitle: ["Aperçu de la stack du ticket", "Ticket stack preview"],
  previewReload: ["Recharger", "Reload"],
  previewPath: ["Chemin dans l'application", "Path in the app"],
  previewOpen: ["Ouvrir dans un onglet", "Open in a tab"],
  previewService: ["Service de la stack", "Stack service"],
  previewApp: ["Application", "Application"],
  stackLabel: ["Stack", "Stack"],
  stackrunning: ["Démarrée", "Running"],
  stackstarting: ["Démarrage…", "Starting…"],
  stackstopped: ["Arrêtée", "Stopped"],
  stackabsent: ["Pas encore créée", "Not created yet"],
  stackunavailable: ["Indisponible", "Unavailable"],
  stackStart: ["Démarrer", "Start"],
  stackStop: ["Arrêter", "Stop"],
  stackRestart: ["Redémarrer", "Restart"],
  stackIdleStop: [
    "Arrêt automatique vers {time}",
    "Automatic stop around {time}",
  ],
  stackLog: ["Journal de démarrage", "Start log"],
  stackStartedBy: ["Démarrée par : {who}", "Started by: {who}"],
  stackByuser: ["toi", "you"],
  stackByorchestrator: ["l'orchestrateur", "the orchestrator"],
  stackByagent: ["l'agent", "the agent"],
  stackEmptyStopped: [
    "La stack du ticket est arrêtée : démarre-la pour tester l'application.",
    "The ticket's stack is stopped: start it to test the app.",
  ],
  stackEmptyAbsent: [
    "La stack du ticket n'a pas encore été créée : démarre-la pour tester l'application.",
    "The ticket's stack has not been created yet: start it to test the app.",
  ],
  stackEmptyStarting: [
    "Démarrage de la stack… l'aperçu s'affiche dès qu'elle tourne.",
    "Starting the stack… the preview shows as soon as it runs.",
  ],
  stackEmptyUnavailable: [
    "La stack ne peut pas être démarrée pour l'instant.",
    "The stack cannot be started right now.",
  ],
  speckitTasks: ["Tâches Spec Kit", "Spec Kit tasks"],
  speckitProgress: ["{done}/{total} faites", "{done}/{total} done"],
  speckitDone: ["faite", "done"],
  speckitTodo: ["à faire", "to do"],
  bannerMore: ["Afficher les détails", "Show details"],
  bannerLess: ["Masquer les détails", "Hide details"],
  bannerClose: ["Fermer la carte", "Close the card"],
  bannerOpen: ["Rouvrir la carte du ticket", "Reopen the ticket card"],
  editWorkflow: ["Modifier le workflow", "Edit the workflow"],
  draft: ["(brouillon)", "(draft)"],
  graphUnavailable: [
    "Graphe indisponible (API de la factory injoignable).",
    "Graph unavailable (factory API unreachable).",
  ],
  // project page
  projectTitle: ["Projet", "Project"],
  projectError: [
    "Ce projet est désactivé : {error}",
    "This project is disabled: {error}",
  ],
  projectInactive: [
    "Projet inactif (active: false dans son fichier) : aucun run n'est lancé.",
    "Inactive project (active: false in its file): no run starts.",
  ],
  projectPausedBy: [
    "En pause depuis {at} par {by}",
    "Paused since {at} by {by}",
  ],
  pauseProject: ["Mettre le projet en pause", "Pause the project"],
  pauseProjectConfirm: [
    "Mettre {p} en pause ? Plus aucune étape n'est envoyée pour ce projet jusqu'à la reprise.",
    "Pause {p}? No step is sent for this project until resumed.",
  ],
  resumeProject: ["Reprendre le projet", "Resume the project"],
  workflowsSection: ["Workflows du projet", "Project workflows"],
  workflowsSectionHint: [
    "Ceux proposés comme type de tâche et dont les déclencheurs s'appliquent. Le workflow par défaut démarre sur le label « prêt ».",
    "Offered as task types, with their triggers applied. The default one starts on the ready label.",
  ],
  enabled: ["Activé", "Enabled"],
  defaultCol: ["Par défaut", "Default"],
  workflowsSaved: [
    "Workflows du projet enregistrés",
    "Project workflows saved",
  ],
  columnsSection: ["Colonnes du tableau Tickets", "Tickets board columns"],
  columnsHint: [
    "Un ticket va dans la première colonne dont tous les filtres correspondent (états et étapes ; vide = tout). Les autres vont dans « Autres ».",
    "A ticket goes to the first column whose filters all match (states and steps; empty = any). The rest go to “Other”.",
  ],
  columnTitle: ["Titre", "Title"],
  columnHint: ["Aide (sous le titre)", "Hint (under the title)"],
  states: ["États", "States"],
  steps: ["Étapes", "Steps"],
  any: ["(tous)", "(any)"],
  anyStep: ["(toutes)", "(any)"],
  addStep: ["+ étape…", "+ step…"],
  anyStepNamed: ["toute étape « {id} »", "any step “{id}”"],
  addColumn: ["+ Colonne", "+ Column"],
  newColumn: ["Nouvelle colonne", "New column"],
  defaultColumns: ["Colonnes par défaut", "Default columns"],
  saveColumns: ["Enregistrer les colonnes", "Save columns"],
  columnsSaved: ["Colonnes enregistrées", "Columns saved"],
  moveUp: ["Monter", "Move up"],
  moveDown: ["Descendre", "Move down"],
  remove: ["Supprimer {name}", "Remove {name}"],
  notificationsSection: ["Notifications", "Notifications"],
  notificationsHint: [
    "Push sur cet appareil : même Canvas fermé (Web Push, envoyé par l'orchestrateur). Navigateur : tant qu'un onglet Canvas est ouvert. Les évènements cochés ci-dessous s'appliquent au push (Web Push et ntfy).",
    "Push on this device: even with Canvas closed (Web Push, sent by the orchestrator). Browser: while a Canvas tab is open. The events checked below apply to push (Web Push and ntfy).",
  ],
  browserThisDevice: [
    "Notifications du navigateur (cet appareil)",
    "Browser notifications (this device)",
  ],
  webPushThisDevice: [
    "Push sur cet appareil (même Canvas fermé)",
    "Push on this device (even with Canvas closed)",
  ],
  webPushTest: ["Tester", "Test"],
  webPushTestSent: ["Notification de test envoyée.", "Test notification sent."],
  webPushTestFailed: [
    "La notification de test n'est pas partie.",
    "The test notification was not sent.",
  ],
  webPushInstall: [
    "Sur iPhone/iPad : ajoute Canvas à l'écran d'accueil (Partager › Sur l'écran d'accueil), puis active le push depuis l'app.",
    "On iPhone/iPad: add Canvas to the home screen (Share › Add to Home Screen), then turn push on from the app.",
  ],
  webPushOff: [
    "Web Push non configuré sur l'orchestrateur (clés VAPID absentes).",
    "Web Push not configured on the orchestrator (no VAPID keys).",
  ],
  pushEvents: ["Évènements envoyés en push", "Events pushed"],
  pushTopic: ["Topic du projet : {env}", "Project topic: {env}"],
  pushGlobalTopic: [
    "Topic global (FACTORY_NTFY_URL)",
    "Global topic (FACTORY_NTFY_URL)",
  ],
  notifyhuman: ["Décision attendue", "Decision waiting"],
  notifyfailed: ["Échec", "Failure"],
  notifyquota: ["Quota atteint", "Quota reached"],
  notifycompleted: ["Terminé", "Completed"],
  phaseStarted: ["en cours", "in progress"],
  wfAgentPhases: ["Phases spec-kit", "Spec-kit phases"],
  wfAgentPhasesHint: [
    "Phases /speckit.* que fait cette étape. Faites dans le chat pendant une validation, elles prennent la décision qui mène à cette étape et la marquent faite.",
    "/speckit.* phases this step performs. Done in the chat during a review, they take the decision leading to this step and mark it done.",
  ],
  phaseDone: ["terminée", "done"],
  phaseStopped: ["interrompue", "stopped"],
  phaseHint: [
    "Phase spec-kit du ticket (commandes /speckit.* dans le chat ou étape du workflow). Pendant une validation, une phase faite dans le chat fait avancer le run.",
    "The ticket's spec-kit phase (/speckit.* commands in the chat or a workflow step). During a review, a phase done in the chat moves the run.",
  ],
  dockerSection: ["Ressources Docker", "Docker resources"],
  dockerHint: [
    "Mémoire de l'ensemble des conteneurs Docker du pod agent, plafonnée par le sidecar lui-même : appliquée en quelques secondes, sans redémarrage, le démon garde toujours une marge. Baisser sous l'usage actuel tue des conteneurs. La limite par conteneur s'applique aux conteneurs créés ensuite (relance la stack).",
    "Memory of all the agent pod's Docker containers, capped by the sidecar itself: applied within seconds, no restart, the daemon always keeps a margin. Going below the current usage kills containers. The per-container limit applies to containers created afterwards (restart the stack).",
  ],
  sidecarMemory: ["Mémoire des conteneurs Docker", "Docker containers' memory"],
  containerMemory: ["Limite par conteneur", "Per-container limit"],
  stackSlots: ["Places de stack", "Stack places"],
  stackIdleMinutes: [
    "Arrêt automatique de la stack inactive (minutes)",
    "Automatic stop of an idle stack (minutes)",
  ],
  stackIdleMinutesHint: ["0 = jamais", "0 = never"],
  stackSlotsHint: [
    "Tickets dont la stack peut tourner en même temps. Les étapes marquées « Utilise la stack » (démo, aperçu, test manuel) en prennent une ou attendent ; hors de ces étapes, l'agent ne démarre sa stack que si une place est libre.",
    'Tickets whose stack may run at once. Steps marked "Uses the stack" (demo, preview, manual test) take one or wait; outside them, the agent starts its stack only when a place is free.',
  ],
  memDefault: ["Par défaut ({value})", "Default ({value})"],
  memNone: ["Aucune limite", "No limit"],
  memMaxHint: [
    "Au plus {max} : la limite du pod ({pod}, Terraform) moins la marge du démon.",
    "At most {max}: the pod limit ({pod}, Terraform) minus the daemon's margin.",
  ],
  memApplied: ["Appliqué : {value}", "Applied: {value}"],
  memUsed: ["utilisé : {value}", "used: {value}"],
  memOomKills: [
    "{n} conteneur(s) tué(s) pour mémoire",
    "{n} container(s) OOM-killed",
  ],
  memOomHint: [
    "Depuis le démarrage du sidecar : un conteneur a atteint la limite de l'ensemble.",
    "Since the sidecar started: a container hit the overall limit.",
  ],
  memNotResizable: [
    "Le sidecar Docker ne publie pas son état (pod injoignable ou image trop ancienne) : réglage indisponible.",
    "The Docker sidecar publishes no status (pod unreachable or image too old): setting unavailable.",
  ],
  dockerSaved: ["Ressources Docker enregistrées", "Docker resources saved"],
  configSection: ["Configuration versionnée", "Versioned configuration"],
  configHint: [
    "Lecture seule : projects/{id}.yaml dans le dépôt infra (PR pour la modifier).",
    "Read-only: projects/{id}.yaml in the infra repo (open a PR to change it).",
  ],
  repo: ["Dépôt", "Repository"],
  branch: ["Branche", "Branch"],
  parallel: ["Agents en parallèle", "Parallel agents"],
  githubProject: ["GitHub Project", "GitHub Project"],
  tracked: ["suivi", "tracked"],
  no: ["non", "no"],
  yes: ["oui", "yes"],
  commands: ["Commandes", "Commands"],
  commandsSection: ["Commandes du projet", "Project commands"],
  commandsHint: [
    "Comment installer, tester et lancer le projet. L'agent les lit dans .factory/COMMANDS.md à chaque ticket et l'orchestrateur exécute celles des nœuds « Commande ». À modifier dans projects/{id}.yaml (dépôt infra).",
    "How to install, test and run the project. The agent reads them in .factory/COMMANDS.md for each ticket and the orchestrator runs those of “Command” nodes. Edit them in projects/{id}.yaml (infra repo).",
  ],
  dockerOn: [
    "Docker disponible dans le pod de l'agent (docker, compose, build ; images conservées entre tickets)",
    "Docker available in the agent pod (docker, compose, build; images kept between tickets)",
  ],
  dockerOff: [
    "Pas de Docker dans le pod de l'agent",
    "No Docker in the agent pod",
  ],
  noCommands: [
    "Aucune commande : l'agent devra deviner à partir du README. Ajoute-les dans la configuration du projet.",
    "No commands: the agent will have to guess from the README. Add them to the project configuration.",
  ],
  cmdKindSetup: ["Installer / préparer", "Install / prepare"],
  cmdKindCheck: ["Vérifier (lint, tests)", "Check (lint, tests)"],
  cmdKindRun: ["Lancer", "Run"],
  cmdKindOther: ["Autres", "Other"],
  cmdUnavailable: ["Indisponible dans le pod", "Not available in the pod"],
  cmdTimeout: ["max {m} min", "max {m} min"],
  copy: ["Copier", "Copy"],
  copied: ["Copié", "Copied"],
  subscription: ["Abonnement Claude", "Claude subscription"],
  // workflows page
  templates: ["Modèles", "Templates"],
  projectWorkflows: ["Workflows de {p}", "{p} workflows"],
  createFromTemplate: ["Créer depuis un modèle", "Create from a template"],
  publishAsTemplate: ["Publier comme modèle", "Publish as a template"],
  templateUpdate: [
    "Nouvelle version du modèle {t} (v{from} → v{to})",
    "New version of template {t} (v{from} → v{to})",
  ],
  applyTemplateUpdate: [
    "Mettre à jour depuis le modèle",
    "Update from the template",
  ],
  resetTemplate: [
    "Revenir au modèle d'origine",
    "Back to the original template",
  ],
  builtinTemplate: ["modèle intégré", "built-in template"],
  modified: ["modifié", "modified"],
  fromTemplate: ["depuis {t}", "from {t}"],
  statistics: ["Statistiques", "Statistics"],
  // ticket tab
  notATicket: [
    "Cette conversation n'est pas un ticket de la factory.",
    "This conversation is not a factory ticket.",
  ],
  ticketState: ["État : {state}", "State: {state}"],
  updatedAt: ["Mis à jour {at}", "Updated {at}"],
  prNumber: ["PR #{n}", "PR #{n}"],
  workflowVersion: ["{name} · v{version}", "{name} · v{version}"],
  decideInChat: [
    "API de la factory injoignable : décide dans la conversation avec /decide <choix> [commentaire].",
    "Factory API unreachable: decide in the conversation with /decide <outcome> [comment].",
  ],
  // --- Factory area in the Automate look (dashboard, cards, detail pages)
  factory: ["Factory", "Factory"],
  navDashboard: ["Tableau de bord", "Dashboard"],
  activity: ["Activité", "Activity"],
  alreadyUsed: ["déjà utilisé", "already used"],
  cancelOnClosed: ["issue fermée", "issue closed"],
  cancelOnLabel: ["label retiré", "label removed"],
  cancelRules: ["Annulation automatique", "Automatic cancellation"],
  disabled: ["Désactivé", "Disabled"],
  edit: ["Modifier", "Edit"],
  issueTemplate: ["Sur une issue", "On an issue"],
  scheduledTemplate: ["Planifié, sans issue", "Scheduled, no issue"],
  lastRun: ["Dernier run {when} · {d}", "Last run {when} ago · {d}"],
  nextRun: ["Prochain : {when}", "Next: {when}"],
  nextRunLabel: ["Prochaine exécution", "Next run"],
  notWhileDisabled: [
    "aucune tant que le workflow est désactivé",
    "none while the workflow is disabled",
  ],
  noIssue: ["sans issue GitHub", "no GitHub issue"],
  onIssue: ["sur une issue GitHub", "on a GitHub issue"],
  noRunsYet: ["Aucun run pour l'instant", "No runs yet"],
  noTrigger: ["Aucun déclencheur.", "No trigger."],
  onExistingLabel: ["Si un run est déjà en cours", "If a run is already open"],
  onExistingIgnore: ["ne rien faire", "do nothing"],
  onExistingRestart: ["l'annuler et relancer", "cancel it and restart"],
  runNow: ["Lancer maintenant", "Run now"],
  runStarted: ["Run {id} lancé ({name})", "Run {id} started ({name})"],
  scheduled: ["Planifié", "Scheduled"],
  settings: ["Réglages", "Settings"],
  startFromTemplate: ["Partir d'un modèle", "Start from a template"],
  stepsCount: ["{n} étapes · v{v}", "{n} steps · v{v}"],
  templateUpdateNotice: [
    "Le modèle {t} a une version plus récente (v{v}) : ouvre l'éditeur pour l'appliquer.",
    "Template {t} has a newer version (v{v}): open the editor to apply it.",
  ],
  trigger: ["Déclencheur", "Trigger"],
  trgKind_label: ["Label", "Label"],
  trgKind_project_status: ["Statut du projet", "Project status"],
  trgKind_comment_command: ["Commande", "Command"],
  trgKind_manual: ["Manuel", "Manual"],
  trgKind_cron: ["Planning (crée une issue)", "Schedule (creates an issue)"],
  trgKind_schedule: ["Planning", "Schedule"],
  trgKind_chain: ["Chaînage", "Chain"],
  trgLabel: ["Label {label}", "Label {label}"],
  trgProjectStatus: ["Carte en « {status} »", "Card in “{status}”"],
  trgCommand: ["/factory run {command}", "/factory run {command}"],
  trgManual: ["Lancement manuel", "Manual start"],
  trgCronIssue: ["{when} (crée une issue)", "{when} (creates an issue)"],
  trgSchedule: ["{when} ({tz})", "{when} ({tz})"],
  trgChain: ["Après {wf}", "After {wf}"],
  versions: ["Versions", "Versions"],
  wfDisabledNotice: [
    "Ce workflow n'est pas activé pour le projet : il ne démarre pas. Active-le dans",
    "This workflow is not enabled for the project: it never starts. Enable it in",
  ],
  wfEmptyHint: [
    "Crée un workflow, ou pars d'un modèle ci-dessous.",
    "Create a workflow, or start from a template below.",
  ],
  wfLauncherHint: [
    "Une copie pour ce projet, modifiable sans toucher aux autres",
    "A copy for this project, editable without touching the others",
  ],
  wfListHintProject: [
    "Les workflows de {p} : ce qui démarre un run, ses étapes, ses validations.",
    "{p}'s workflows: what starts a run, its steps, its validations.",
  ],
  wfListHintTemplates: [
    "La bibliothèque de modèles partagée entre les projets.",
    "The template library shared by all projects.",
  ],
  dashHint: [
    "Santé et activité de {p} : ce qui tourne, ce qui t'attend, ce qui arrive.",
    "{p} at a glance: what runs, what waits for you, what comes next.",
  ],
  dashHintAll: ["Tous les projets.", "Every project."],
  tileActive: ["Runs en cours", "Running"],
  tileQueued: ["{n} en file d'attente", "{n} queued"],
  tileHuman: ["À valider", "To review"],
  tileHumanOldest: ["la plus ancienne : {when}", "oldest: {when}"],
  tileNothing: ["rien en attente", "nothing waiting"],
  tileFailed: ["Échecs", "Failures"],
  tile7days: ["sur 7 jours", "last 7 days"],
  tileDuration: ["Durée moyenne", "Average duration"],
  tileDurationDetail: [
    "{n} runs terminés sur 30 j",
    "{n} runs completed in 30 d",
  ],
  toHandle: ["À traiter", "To handle"],
  toHandleHint: [
    "décisions attendues et échecs récents",
    "decisions waiting and recent failures",
  ],
  toHandleEmpty: ["Rien à traiter.", "Nothing to handle."],
  nextScheduled: ["Prochaines exécutions", "Next scheduled runs"],
  recentActivity: ["Activité récente", "Recent activity"],
  ticketsHint: [
    "Chaque run du projet, de la file d'attente à la fin.",
    "Every run of the project, from the queue to the end.",
  ],
  retryScheduledConfirm: [
    "Relancer le workflow planifié « {wf} » maintenant ?",
    "Run the scheduled workflow “{wf}” again now?",
  ],
  projectHint: [
    "Pause, workflows activés, colonnes, notifications et configuration du projet.",
    "Pause, enabled workflows, columns, notifications and the project's configuration.",
  ],
  wfTrigScheduleKind: ["Planning (sans issue)", "Schedule (no issue)"],
  wfTrigScheduleHint: [
    "Chaque échéance démarre un run sans issue GitHub (revue, veille, digest). Jamais deux runs en même temps.",
    "Each due time starts a run without a GitHub issue (review, watch, digest). Never two runs at once.",
  ],
  wfSumSchedule: ["⏱ {cron} ({tz}), sans issue", "⏱ {cron} ({tz}), no issue"],
  versionLine: [
    "v{v} · {when} · {by}{comment}",
    "v{v} · {when} ago · {by}{comment}",
  ],
  activityRuns: ["{n} runs sur 30 j", "{n} runs in 30 d"],
  activityRuns1: ["1 run sur 30 j", "1 run in 30 d"],
  activityLine: [
    "{runs} · {ok} % réussis · moy. {avg}",
    "{runs} · {ok}% succeeded · avg {avg}",
  ],
  // --- Workflows written with the agent (conversation + draft)
  agentCreate: ["Créer avec l'agent", "Create with the agent"],
  agentEdit: ["Modifier avec l'agent", "Change with the agent"],
  agentCreateTitle: [
    "Créer un workflow avec l'agent",
    "Create a workflow with the agent",
  ],
  agentEditTitle: [
    "Modifier « {name} » avec l'agent",
    "Change “{name}” with the agent",
  ],
  agentDialogHint: [
    "Une conversation s'ouvre : l'agent écrit le brouillon, tu le vois en graphe dans l'onglet Workflow et c'est toi qui l'enregistres.",
    "A conversation opens: the agent writes the draft, you see it as a graph in the Workflow tab, and you save it.",
  ],
  agentStartFrom: ["Partir de", "Start from"],
  agentBlank: ["Un workflow vide", "An empty workflow"],
  agentPrompt: ["Ce que doit faire le workflow", "What the workflow should do"],
  agentPromptPlaceholder: [
    "Ex. : chaque lundi à 8 h, faire le point sur les dépendances du dépôt et me demander de valider la liste des mises à jour.",
    "E.g. every Monday at 8:00, review the repository's dependencies and ask me to approve the list of updates.",
  ],
  agentStart: ["Démarrer la conversation", "Start the conversation"],
  agentNewWorkflow: ["Nouveau workflow", "New workflow"],
  agentTabHint: [
    "Brouillon écrit par l'agent, revalidé toutes les 3 s. Demande-lui des changements dans la conversation, ou clique sur un nœud pour le modifier toi-même ; enregistre quand il est valide.",
    "Draft written by the agent, re-validated every 3 s. Ask for changes in the conversation, or click a node to edit it yourself; save once it is valid.",
  ],
  agentOwned: ["Modifié par toi", "Edited by you"],
  agentOwnedHint: [
    "Tu as modifié cette partie : l'agent ne peut plus la changer (ses modifications sont annulées) tant que tu ne la lui rends pas.",
    "You edited this part: the agent can no longer change it (its changes are reverted) until you hand it back.",
  ],
  agentRelease: ["Rendre à l'agent", "Hand back to the agent"],
  agentReleased: ["Rendu à l'agent", "Handed back to the agent"],
  agentWorkflowSettings: ["Nom et réglages", "Name and settings"],
  agentEditNode: ["Nœud {id}", "Node {id}"],
  agentRestored: [
    "L'agent a modifié {parts}, que tu avais changé à la main : ta version a été rétablie.",
    "The agent changed {parts}, which you had edited by hand: your version was put back.",
  ],
  agentRestoredWorkflow: ["le nom et les réglages", "the name and settings"],
  agentNodeGone: [
    "Ce nœud n'est plus dans le brouillon (l'agent l'a supprimé ou renommé).",
    "This node is no longer in the draft (the agent removed or renamed it).",
  ],
  agentDraftSaving: ["Brouillon mis à jour…", "Updating the draft…"],
  close: ["Fermer", "Close"],
  automateNoticeTitle: [
    "Tâches récurrentes : utilise les workflows planifiés de la Factory",
    "Recurring tasks: use the Factory's scheduled workflows",
  ],
  automateNoticeBody: [
    "Avec Claude Code (ton abonnement), l'agent ne peut pas remplir le formulaire d'Automate. Les tâches récurrentes (revue, veille, triage) se créent comme workflows planifiés : l'agent écrit le workflow avec toi dans une conversation, tu peux modifier chaque étape et c'est toi qui l'enregistres. Ils respectent le quota et la pause de l'abonnement et peuvent te demander une validation.",
    "With Claude Code (your subscription), the agent cannot fill Automate's form. Recurring tasks (reviews, watch, triage) are scheduled workflows: the agent writes the workflow with you in a conversation, you can edit each step, and you save it. They respect the subscription's quota and pause and can ask for your approval.",
  ],
  automateNoticeWorkflows: ["Voir les workflows", "See the workflows"],
  agentSaveVersion: ["Enregistrer une nouvelle version", "Save a new version"],
  agentSaveNew: ["Créer le workflow", "Create the workflow"],
  agentSaved: ["Workflow {id} enregistré (v{v})", "Workflow {id} saved (v{v})"],
  wfIdLabel: ["Identifiant", "Identifier"],
  open: ["Ouvrir", "Open"],
  // sandboxes (runtime "sandbox")
  tokenSection: ["Abonnement Claude", "Claude subscription"],
  tokenHint: [
    "Les sandboxes de ce projet utilisent ton abonnement Claude, jamais une clé API. Génère le token toi-même avec `claude setup-token` (sur ta machine, connecté à ton abonnement), puis colle-le ici : il est envoyé une fois au service de sandboxes et n'est plus jamais affiché.",
    "This project's sandboxes use your Claude subscription, never an API key. Generate the token yourself with `claude setup-token` (on your machine, signed in to your subscription), then paste it here: it is sent once to the sandbox service and never shown again.",
  ],
  tokenNone: [
    "Aucun token enregistré : les runs en sandbox attendent qu'il soit collé.",
    "No token saved: sandbox runs wait until one is pasted.",
  ],
  tokenSetBy: ["Enregistré le {at} par {by}.", "Saved on {at} by {by}."],
  tokenExpiry: [
    "Expiration estimée vers le {at} (estimation : un token dure environ un an).",
    "Estimated expiry around {at} (an estimate: a token lasts about a year).",
  ],
  tokenExpirySoon: [
    "Le token expire bientôt (estimation, vers le {at}) : génère-en un nouveau avec `claude setup-token` et colle-le ici.",
    "The token expires soon (estimate, around {at}): generate a new one with `claude setup-token` and paste it here.",
  ],
  tokenServiceMissing: [
    "Le service de sandboxes n'a pas de token : colle-le à nouveau.",
    "The sandbox service has no token: paste it again.",
  ],
  tokenServiceError: [
    "Service de sandboxes injoignable : {msg}",
    "Sandbox service unreachable: {msg}",
  ],
  tokenLabel: ["Nouveau token", "New token"],
  tokenPlaceholder: ["sk-ant-oat01-…", "sk-ant-oat01-…"],
  tokenSave: ["Enregistrer le token", "Save the token"],
  tokenSaved: [
    "Token enregistré ({n} run(s) relancé(s))",
    "Token saved ({n} run(s) resumed)",
  ],
  sbxSection: ["Sandboxes", "Sandboxes"],
  sbxHint: [
    "Une sandbox par run, créée au démarrage et libérée à la fin (archive gardée).",
    "One sandbox per run, created at its start and released at its end (archive kept).",
  ],
  sbxActive: ["Actives", "Active"],
  sbxPaused: ["En pause", "Paused"],
  sbxPool: ["Pool prêt", "Pool ready"],
  sbxNone: ["Aucune sandbox en cours.", "No sandbox running."],
  sbxRun: ["run {id}", "run {id}"],
  sbxUnavailable: [
    "Service de sandboxes injoignable.",
    "Sandbox service unreachable.",
  ],
  sbxFailedConversation: [
    "La sandbox de ce run est en échec : sa conversation n'est pas joignable.",
    "This run's sandbox failed: its conversation cannot be reached.",
  ],
  archiveTitle: ["Conversation archivée", "Archived conversation"],
  archiveHint: [
    "La sandbox de ce run est libérée : voici la conversation archivée, en lecture seule.",
    "This run's sandbox is released: here is the archived conversation, read-only.",
  ],
  archiveNone: [
    "Pas d'archive pour ce run (sandbox supprimée sans archive).",
    "No archive for this run (sandbox removed without archive).",
  ],
  archiveEmpty: ["Conversation vide.", "Empty conversation."],
  archiveFrom: ["Archivée le {at}", "Archived on {at}"],
  // git settings (identity and SSH key of the agent)
  gitSection: ["Git", "Git"],
  gitHint: [
    "L'agent pousse lui-même avec git, en SSH, avec la clé et l'identité de ce projet. Il ne pousse que quand tu le lui demandes (les étapes git des workflows poussent comme avant).",
    "The agent pushes by itself with git, over SSH, with this project's key and identity. It pushes only when you ask (workflow git steps push as before).",
  ],
  gitUnavailable: [
    "Indisponible pour ce projet : son runtime ne peut pas garder de secret (pas de service de sandboxes), donc pas de clé SSH ni d'identité git à configurer ici.",
    "Unavailable for this project: its runtime cannot hold secrets (no sandbox service), so there is no SSH key or git identity to set up here.",
  ],
  gitIdentity: ["Identité des commits", "Commit identity"],
  gitUserName: ["user.name", "user.name"],
  gitUserEmail: ["user.email", "user.email"],
  gitIdentityDefault: [
    "Vide : identité par défaut ({name} <{email}>).",
    "Empty: default identity ({name} <{email}>).",
  ],
  gitIdentityReset: ["Réinitialiser", "Reset"],
  gitIdentitySaved: ["Identité git enregistrée", "Git identity saved"],
  gitIdentityResetDone: ["Identité git réinitialisée", "Git identity reset"],
  gitKey: ["Clé SSH", "SSH key"],
  gitKeyNone: [
    "Aucune clé SSH : sans clé, l'agent ne peut pas pousser ses branches (ni ouvrir de PR sur une branche qu'il a poussée).",
    "No SSH key: without one, the agent cannot push its branches (nor open a PR from a branch it pushed).",
  ],
  gitKeyGenerated: ["générée", "generated"],
  gitKeyImported: ["importée", "imported"],
  gitKeyMeta: ["{source} le {at} par {by}", "{source} on {at} by {by}"],
  gitKeyFingerprint: ["Empreinte", "Fingerprint"],
  gitPublicKey: ["Clé publique", "Public key"],
  gitCopyPublicKey: ["Copier la clé publique", "Copy the public key"],
  gitDeployKeyLink: [
    "Ajouter comme deploy key sur GitHub",
    "Add as a deploy key on GitHub",
  ],
  gitDeployKeyHint: [
    "Colle la clé publique dans « Add deploy key » et coche « Allow write access », sinon l'agent ne pourra pas pousser.",
    "Paste the public key in “Add deploy key” and tick “Allow write access”, otherwise the agent cannot push.",
  ],
  gitRemote: ["Remote", "Remote"],
  gitGenerate: ["Générer une clé", "Generate a key"],
  gitRegenerate: ["Régénérer", "Regenerate"],
  gitImport: ["Importer une clé", "Import a key"],
  gitImportPrivate: ["Importer une clé privée", "Import a private key"],
  gitDelete: ["Supprimer", "Delete"],
  gitImportLabel: ["Clé privée", "Private key"],
  gitImportHint: [
    "Clé OpenSSH ou PEM sans phrase de passe. Envoyée une fois au service de sandboxes, jamais réaffichée.",
    "OpenSSH or PEM key without a passphrase. Sent once to the sandbox service, never shown again.",
  ],
  gitImportReplaces: [
    "La clé importée remplace la clé actuelle.",
    "The imported key replaces the current one.",
  ],
  gitImportPlaceholder: [
    "-----BEGIN OPENSSH PRIVATE KEY-----",
    "-----BEGIN OPENSSH PRIVATE KEY-----",
  ],
  gitImportSubmit: ["Importer", "Import"],
  gitConfirmRegenerate: [
    "Régénérer remplace la clé actuelle : l'ancienne deploy key ne fonctionnera plus, il faudra ajouter la nouvelle sur GitHub.",
    "Regenerating replaces the current key: the old deploy key stops working, the new one must be added on GitHub.",
  ],
  gitConfirmDelete: [
    "Supprimer la clé : l'agent ne pourra plus pousser. Pense aussi à retirer la deploy key sur GitHub.",
    "Delete the key: the agent can no longer push. Also remove the deploy key on GitHub.",
  ],
  gitKeyGeneratedToast: [
    "Clé générée : ajoute-la comme deploy key sur GitHub",
    "Key generated: add it as a deploy key on GitHub",
  ],
  gitKeyImportedToast: ["Clé importée", "Key imported"],
  gitKeyDeletedToast: ["Clé supprimée", "Key deleted"],
  gitSecurityNote: [
    "Sécurité : le dépôt n'a pas de protection de branche, une deploy key en écriture peut techniquement pousser sur la branche par défaut. La factory refuse les push hors des branches factory/* et les force-push, mais ce n'est qu'une défense en profondeur.",
    "Security: the repository has no branch protection, a write deploy key can technically push to the default branch. The factory refuses pushes outside factory/* branches and force pushes, but that is defence in depth only.",
  ],
} as const;

const S = { ...BASE, ...WORKFLOW_STRINGS } as const;

export type FactoryKey = keyof typeof S;

function isFrench(lang: string | undefined): boolean {
  return !!lang && lang.toLowerCase().startsWith("fr");
}

/** Translates a factory key with `{name}` placeholders. */
export function factoryT(
  lang: string | undefined,
  key: FactoryKey,
  vars: Record<string, string | number> = {},
): string {
  const [fr, en] = S[key];
  return (isFrench(lang) ? fr : en).replace(/\{(\w+)\}/g, (_, k: string) =>
    k in vars ? String(vars[k]) : `{${k}}`,
  );
}

/** `t` for factory screens; re-renders when the Canvas language changes. */
export function useFactoryT() {
  const { i18n } = useTranslation();
  const lang = i18n?.language;
  return React.useCallback(
    (key: FactoryKey, vars?: Record<string, string | number>) =>
      factoryT(lang, key, vars),
    [lang],
  );
}

/** Locale for dates and times, aligned with the strings. */
export function useFactoryLocale(): string {
  const { i18n } = useTranslation();
  return isFrench(i18n?.language) ? "fr-FR" : "en-GB";
}
