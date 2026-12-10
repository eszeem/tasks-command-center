'use strict';
/*
 * Tasks Command Center
 * Companion for the Tasks plugin (obsidian-tasks-plugin), tested with Tasks 8.7.
 *
 *  - Dashboard: the code block `tasks-command-center` shows the open tasks of every project note,
 *    grouped by folder and split into "my tasks" and "others' tasks". New project notes appear by themselves.
 *  - Priority by click: normal ➖ → medium 🔼 → high ⏫ → low 🔽 → normal.
 *  - Owners: ✕ removes a person from a task, ＋ assigns one (people of the project first).
 *  - History: 💬 adds a timestamped comment under the task. Completing a task asks for an optional result.
 *    Changes made by click or in the Tasks dialog are logged as "<date> <time> ✏️ Vault: old → new".
 *  - Project picker in the Tasks edit dialog and in the editor (command or context menu).
 *  - Card layout, status styles for [/] and [-], task counts as badges.
 *
 * A task line or its history is only changed after an action of the user.
 * The plugin hooks into the rendering of Tasks at runtime; the files of Tasks are never modified.
 */
const obsidian = require('obsidian');

const {
  Component, Keymap, MarkdownRenderChild, MarkdownRenderer, Modal, Notice,
  PluginSettingTab, SuggestModal, debounce, getLanguage, moment,
} = obsidian;

const TASKS_ID = 'obsidian-tasks-plugin';
const TESTED_TASKS_MAJOR = 8;
const BLOCK = 'tasks-command-center';
const FIELD = / (?=(?:🆔|⛔|🔺|⏫|🔼|🔽|⏬|🔁|🏁|➕|🛫|⏳|📅|❌|✅)|\^[\w-]+\s*$)/u;
const TASK_LINE = /^\s*(?:[-*+]|\d+[.)]) \[.\] /;
const TAG_TAIL = '[\\p{L}\\p{N}_\\-\\/]+';
// Priorities in Tasks: '0' highest, '1' high, '2' medium, '3' normal, '4' low, '5' lowest
const PRIO_NEXT = { '3': '2', '2': '1', '1': '4', '4': '3', '0': '3', '5': '3' };
const PRIO = {
  '0': ['highest', '🔺'], '1': ['high', '⏫'], '2': ['medium', '🔼'],
  '3': ['normal', '➖'], '4': ['low', '🔽'], '5': ['lowest', '⏬'],
};
const BODY_CLASSES = ['tcc-card-layout', 'tcc-small-details', 'tcc-status-styles', 'tcc-hide-project-tags', 'tcc-lang-de', 'tcc-lang-en'];

const DEFAULT_SETTINGS = {
  language: 'auto',
  ownerMarker: '👤',
  myName: '',
  everyoneWords: '',
  unknownOwner: '',
  uncertainSuffix: '',
  peopleFolder: '',
  projectTagPrefix: '#project/',
  projectsFolder: '',
  projectProperty: 'type',
  projectValue: 'project',
  statusProperty: 'status',
  closedValues: 'closed, done, archived',
  tagProperty: 'tasks_tag',
  tagMarker: '',
  splitByOwner: true,
  groupOrder: '',
  projectOrder: '',
  writeHistory: true,
  askResultOnDone: true,
  sourceLabel: '✏️ Vault',
  mergeMinutes: 2,
  dateFormat: 'YYYY-MM-DD',
  shortDateFormat: 'MM-DD',
  timeFormat: 'HH:mm',
  deadlineWord: '',
  cardLayout: true,
  uniformFontSize: true,
  statusStyles: true,
  hideProjectTags: true,
  localizedCounts: true,
};

/* ---------- Texts ---------- */

const I18N = {
  en: {
    'cmd.changeProject': 'Change project of task',
    'cmd.addComment': 'Add comment to task',
    'cmd.insertDashboard': 'Insert dashboard',
    'menu.changeProject': 'Change project…',
    'menu.addComment': 'Add comment…',
    'modal.chooseProject': 'Choose a project',
    'modal.noPerson': 'No matching person',
    'modal.personInProject': 'Assign a person: people of {project} first, type a name to search everyone',
    'modal.person': 'Assign a person: type a name',
    'modal.inProject': 'in project',
    'modal.cancel': 'Cancel',
    'modal.save': 'Save',
    'comment.title': 'Comment',
    'comment.label': 'New timestamped entry in the history of the task',
    'comment.placeholder': 'What is new?',
    'result.title': 'Done',
    'result.label': 'Result (optional), added to the history with a timestamp. “Cancel” takes the completion back.',
    'result.placeholder': 'What came out of it?',
    'result.save': 'Save result',
    'result.skip': 'No result',
    'aria.priority': 'Change priority: normal → medium → high → low',
    'aria.comment': 'Add a timestamped comment to the history',
    'aria.edit': 'Edit task',
    'aria.addPerson': 'Assign a person',
    'aria.removePerson': 'Remove {name} from the task',
    'count.of': '{n} of {m}',
    'count.one': '{n} task',
    'count.many': '{n} tasks',
    'label.project': 'Project',
    'label.noProject': 'No project',
    'notice.connectFailed': 'Tasks Command Center could not connect to Tasks. Priority, people, comments and history are unavailable in rendered tasks. Details are in the developer console.',
    'notice.untested': 'Tasks Command Center was tested with Tasks {tested}.x. You are running Tasks {version}, so some features may not work.',
    'notice.noDialog': 'The Tasks edit dialog is not available.',
    'notice.notFound': 'Task not found, not saved: {content}',
    'notice.fileNotFound': 'File not found: {path}',
    'notice.changed': 'The task has changed in the meantime. Please wait a moment and click again.',
    'notice.undone': 'Not done, status back to “{status}”.',
    'status.todo': 'Todo',
    'dash.mine': 'My tasks',
    'dash.others': 'Others’ tasks',
    'dash.all': 'Open tasks',
    'dash.umbrella': 'general',
    'dash.unassigned': 'Unassigned',
    'dash.noProject': 'No project',
    'dash.otherProjects': 'Other projects (no active project note)',
    'dash.ungrouped': 'Other',
    'dash.noTasks': 'The Tasks plugin is not enabled, so the dashboard cannot show tasks.',
    'dash.error': 'The dashboard could not be built: {message}',
    'prio.highest': 'highest',
    'prio.high': 'high',
    'prio.medium': 'medium',
    'prio.normal': 'normal',
    'prio.low': 'low',
    'prio.lowest': 'lowest',
    'w.status': 'Status {from} → {to}',
    'w.priority': 'Priority {from} → {to}',
    'w.project': 'Project {from} → {to}',
    'w.new': 'new',
    'w.removed': 'removed',
    'w.text': 'Text',
    'w.confirmed': 'confirmed',
    'w.result': 'Result',
    'w.quoteOpen': '“',
    'w.quoteClose': '”',
    'default.unknownOwner': '[unclear]',
    'set.status.name': 'Connection to Tasks',
    'set.status.missing': 'Tasks is not installed or not enabled.',
    'set.status.ok': 'Connected to Tasks {version}.',
    'set.status.waiting': 'Tasks {version} found, waiting for its task cache.',
    'set.status.failed': 'Tasks {version}: connection failed ({error}). The dashboard still works; priority, people, comments and history in rendered tasks are unavailable.',
    'set.language.name': 'Language',
    'set.language.desc': 'Language of the interface and of the history lines written into your notes. Command names change after a restart.',
    'set.language.auto': 'Same as Obsidian',
    'set.h.people': 'People and owners',
    'set.owner.name': 'Owner marker',
    'set.owner.desc': 'Owners follow this marker in the task text, for example 👤 [[Jane Doe]], [[John Roe]]. Leave empty to turn owners off.',
    'set.me.name': 'Your person note',
    'set.me.desc': 'Name of your own person note. Tasks without owner marker or with you as owner count as yours.',
    'set.everyone.name': 'Words for everyone',
    'set.everyone.desc': 'Comma-separated words after the marker that mean the whole team, for example all. Such tasks count as yours too.',
    'set.unknown.name': 'Placeholder for an unknown owner',
    'set.unknown.desc': 'Written when the last person is removed from a task. Empty: [unclear].',
    'set.uncertain.name': 'Suffix for assumed owners',
    'set.uncertain.desc': 'Optional, for example (assumed) after a name. Changes to it are logged as assumed or confirmed.',
    'set.people.name': 'People folder',
    'set.people.desc': 'Person notes offered by ＋. Empty: all notes with type: person.',
    'set.h.projects': 'Projects',
    'set.prefix.name': 'Project tag prefix',
    'set.prefix.desc': 'A task belongs to a project through a tag with this prefix, for example #project/acme.',
    'set.projectsFolder.name': 'Projects folder',
    'set.projectsFolder.desc': 'Optional. Only notes in this folder are projects, and its subfolders become the groups of the dashboard.',
    'set.projectProperty.name': 'Project property',
    'set.projectProperty.desc': 'Notes whose property has the value below are project notes. Empty: every note in the projects folder.',
    'set.projectValue.name': 'Project property value',
    'set.projectValue.desc': 'Value that marks a project note.',
    'set.statusProperty.name': 'Status property',
    'set.statusProperty.desc': 'Property with the status of a project note.',
    'set.closedValues.name': 'Closed status values',
    'set.closedValues.desc': 'Comma-separated. Projects with one of these values are left out.',
    'set.tagProperty.name': 'Tag property',
    'set.tagProperty.desc': 'Property of the project note that holds its tag, for example tasks_tag: project/acme.',
    'set.tagMarker.name': 'Tag line marker',
    'set.tagMarker.desc': 'Alternative to the tag property: a line of the project note that contains this text and the tag in backticks.',
    'set.h.dashboard': 'Dashboard',
    'set.dashboard.name': 'Usage',
    'set.dashboard.desc': 'Use the command “Insert dashboard” or a code block tasks-command-center. Every line in the block is added to each query, for example sort by description.',
    'set.split.name': 'Split into mine and others',
    'set.split.desc': 'Two blocks per project: your tasks and the tasks of others.',
    'set.groupOrder.name': 'Group order',
    'set.groupOrder.desc': 'Comma-separated group names. Other groups follow alphabetically.',
    'set.projectOrder.name': 'Project order',
    'set.projectOrder.desc': 'Comma-separated names of project notes. Others follow alphabetically; a project named like its group comes last.',
    'set.h.history': 'History',
    'set.writeHistory.name': 'Log changes',
    'set.writeHistory.desc': 'Changes made by click or in the Tasks dialog get a history line under the task.',
    'set.askResult.name': 'Ask for a result',
    'set.askResult.desc': 'When you complete a task, a window asks for an optional result.',
    'set.sourceLabel.name': 'Label of logged changes',
    'set.sourceLabel.desc': 'Written after the timestamp of every logged change.',
    'set.merge.name': 'Merge window in minutes',
    'set.merge.desc': 'Further changes to the same task within this time update the same history line.',
    'set.dateFormat.name': 'Date format',
    'set.dateFormat.desc': 'Moment.js format for timestamps and dates in the history.',
    'set.shortDateFormat.name': 'Short date format',
    'set.shortDateFormat.desc': 'Used for dates of the current year.',
    'set.timeFormat.name': 'Time format',
    'set.timeFormat.desc': 'Moment.js format of the time in timestamps.',
    'set.deadline.name': 'Word for informal deadlines',
    'set.deadline.desc': 'Optional, for example by for *(by end of May)* in the task text. Changes to it are logged.',
    'set.h.appearance': 'Appearance',
    'set.card.name': 'Card layout',
    'set.card.desc': 'Each part of a rendered task on its own line, buttons at the top right, labels for dates and priority.',
    'set.uniform.name': 'Uniform text size',
    'set.uniform.desc': 'Owners, priority, dates, source and history in the size of the task text. Off: these details are smaller.',
    'set.statusStyles.name': 'Status styles',
    'set.statusStyles.desc': '[/] in progress as a half-filled orange box, [-] cancelled grey and struck through.',
    'set.hideTags.name': 'Hide project tags',
    'set.hideTags.desc': 'Hides the project tag in rendered tasks.',
    'set.counts.name': 'Task count as badge',
    'set.counts.desc': 'Shows the number of tasks of a query as a small badge.',
  },
  de: {
    'cmd.changeProject': 'Projekt der Aufgabe wechseln',
    'cmd.addComment': 'Kommentar zur Aufgabe hinzufügen',
    'cmd.insertDashboard': 'Dashboard einfügen',
    'menu.changeProject': 'Projekt wechseln …',
    'menu.addComment': 'Kommentar hinzufügen …',
    'modal.chooseProject': 'Projekt wählen',
    'modal.noPerson': 'Keine passende Person',
    'modal.personInProject': 'Person zuordnen: oben die Personen von {project}, Name tippen für alle',
    'modal.person': 'Person zuordnen: Name tippen',
    'modal.inProject': 'im Projekt',
    'modal.cancel': 'Abbrechen',
    'modal.save': 'Speichern',
    'comment.title': 'Kommentar',
    'comment.label': 'Neuer Eintrag im Verlauf der Aufgabe, mit Zeitstempel',
    'comment.placeholder': 'Was ist neu?',
    'result.title': 'Erledigt',
    'result.label': 'Ergebnis (optional), kommt mit Zeitstempel in den Verlauf. „Abbrechen“ nimmt das Erledigen zurück.',
    'result.placeholder': 'Was ist herausgekommen?',
    'result.save': 'Ergebnis speichern',
    'result.skip': 'Ohne Ergebnis',
    'aria.priority': 'Priorität ändern: normal → mittel → hoch → niedrig',
    'aria.comment': 'Kommentar mit Zeitstempel in den Verlauf schreiben',
    'aria.edit': 'Aufgabe bearbeiten',
    'aria.addPerson': 'Person zuordnen',
    'aria.removePerson': '{name} aus der Aufgabe entfernen',
    'count.of': '{n} von {m}',
    'count.one': '{n} Aufgabe',
    'count.many': '{n} Aufgaben',
    'label.project': 'Projekt',
    'label.noProject': 'Ohne Projekt',
    'notice.connectFailed': 'Tasks Command Center: Anbindung an Tasks fehlgeschlagen. Priorität, Personen, Kommentare und Verlauf funktionieren in angezeigten Aufgaben nicht. Details stehen in der Entwicklerkonsole.',
    'notice.untested': 'Tasks Command Center ist mit Tasks {tested}.x getestet. Installiert ist Tasks {version}, manches funktioniert eventuell nicht.',
    'notice.noDialog': 'Tasks-Dialog nicht verfügbar.',
    'notice.notFound': 'Aufgabe nicht gefunden, nicht gespeichert: {content}',
    'notice.fileNotFound': 'Datei nicht gefunden: {path}',
    'notice.changed': 'Die Aufgabe hat sich inzwischen geändert. Bitte einen Moment warten und nochmal klicken.',
    'notice.undone': 'Nicht erledigt, Status wieder „{status}“.',
    'status.todo': 'Offen',
    'dash.mine': 'Meine Aufgaben',
    'dash.others': 'Aufgaben anderer',
    'dash.all': 'Offene Aufgaben',
    'dash.umbrella': 'übergreifend',
    'dash.unassigned': 'Ohne Zuordnung',
    'dash.noProject': 'Ohne Projekt',
    'dash.otherProjects': 'Weitere Projekte (ohne aktive Projektnotiz)',
    'dash.ungrouped': 'Weitere',
    'dash.noTasks': 'Das Plugin Tasks ist nicht aktiv, deshalb kann das Dashboard keine Aufgaben zeigen.',
    'dash.error': 'Das Dashboard konnte nicht aufgebaut werden: {message}',
    'prio.highest': 'höchste',
    'prio.high': 'hoch',
    'prio.medium': 'mittel',
    'prio.normal': 'normal',
    'prio.low': 'niedrig',
    'prio.lowest': 'niedrigste',
    'w.status': 'Status {from} → {to}',
    'w.priority': 'Priorität {from} → {to}',
    'w.project': 'Projekt {from} → {to}',
    'w.new': 'neu',
    'w.removed': 'entfernt',
    'w.text': 'Text',
    'w.confirmed': 'bestätigt',
    'w.result': 'Ergebnis',
    'w.quoteOpen': '„',
    'w.quoteClose': '“',
    'default.unknownOwner': '[unklar]',
    'set.status.name': 'Verbindung zu Tasks',
    'set.status.missing': 'Tasks ist nicht installiert oder nicht aktiviert.',
    'set.status.ok': 'Mit Tasks {version} verbunden.',
    'set.status.waiting': 'Tasks {version} gefunden, warte auf den Aufgabenbestand.',
    'set.status.failed': 'Tasks {version}: Anbindung fehlgeschlagen ({error}). Das Dashboard funktioniert, Priorität, Personen, Kommentare und Verlauf in angezeigten Aufgaben nicht.',
    'set.language.name': 'Sprache',
    'set.language.desc': 'Sprache der Oberfläche und der Verlaufszeilen, die in Notizen geschrieben werden. Befehlsnamen ändern sich nach einem Neustart.',
    'set.language.auto': 'Wie Obsidian',
    'set.h.people': 'Personen und Verantwortliche',
    'set.owner.name': 'Zeichen für Verantwortliche',
    'set.owner.desc': 'Verantwortliche stehen in der Aufgabe hinter diesem Zeichen, z. B. 👤 [[Erika Muster]], [[Max Muster]]. Leer lassen schaltet die Verantwortlichen ab.',
    'set.me.name': 'Deine Personennotiz',
    'set.me.desc': 'Name deiner eigenen Personennotiz. Aufgaben ohne Zeichen oder mit dir als Verantwortlichem zählen als deine.',
    'set.everyone.name': 'Wörter für alle',
    'set.everyone.desc': 'Durch Komma getrennte Wörter hinter dem Zeichen, die das ganze Team meinen, z. B. alle. Solche Aufgaben zählen auch als deine.',
    'set.unknown.name': 'Platzhalter für unbekannte Verantwortliche',
    'set.unknown.desc': 'Wird eingesetzt, wenn die letzte Person aus einer Aufgabe entfernt wird. Leer: [unklar].',
    'set.uncertain.name': 'Zusatz für vermutete Verantwortliche',
    'set.uncertain.desc': 'Optional, z. B. (vermutet) hinter einem Namen. Änderungen daran kommen als vermutet oder bestätigt in den Verlauf.',
    'set.people.name': 'Ordner für Personen',
    'set.people.desc': 'Personennotizen, die ＋ anbietet. Leer: alle Notizen mit type: person.',
    'set.h.projects': 'Projekte',
    'set.prefix.name': 'Präfix der Projekt-Tags',
    'set.prefix.desc': 'Eine Aufgabe gehört über ein Tag mit diesem Präfix zu einem Projekt, z. B. #p/acme.',
    'set.projectsFolder.name': 'Ordner für Projekte',
    'set.projectsFolder.desc': 'Optional. Nur Notizen in diesem Ordner sind Projekte, seine Unterordner werden zu den Bereichen des Dashboards.',
    'set.projectProperty.name': 'Eigenschaft für Projekte',
    'set.projectProperty.desc': 'Notizen, deren Eigenschaft den Wert unten hat, sind Projektnotizen. Leer: jede Notiz im Projektordner.',
    'set.projectValue.name': 'Wert für Projekte',
    'set.projectValue.desc': 'Wert, der eine Projektnotiz kennzeichnet.',
    'set.statusProperty.name': 'Eigenschaft für den Status',
    'set.statusProperty.desc': 'Eigenschaft mit dem Status einer Projektnotiz.',
    'set.closedValues.name': 'Status für abgeschlossen',
    'set.closedValues.desc': 'Durch Komma getrennt. Projekte mit einem dieser Werte fallen weg.',
    'set.tagProperty.name': 'Eigenschaft mit dem Tag',
    'set.tagProperty.desc': 'Eigenschaft der Projektnotiz, die ihr Tag enthält, z. B. tasks_tag: p/acme.',
    'set.tagMarker.name': 'Kennzeichen der Tag-Zeile',
    'set.tagMarker.desc': 'Alternative zur Eigenschaft: eine Zeile der Projektnotiz, die diesen Text und das Tag in Backticks enthält.',
    'set.h.dashboard': 'Dashboard',
    'set.dashboard.name': 'Verwendung',
    'set.dashboard.desc': 'Über den Befehl „Dashboard einfügen“ oder einen Codeblock tasks-command-center. Jede Zeile im Block wird an jede Abfrage angehängt, z. B. sort by description.',
    'set.split.name': 'Nach meinen und fremden Aufgaben trennen',
    'set.split.desc': 'Zwei Blöcke je Projekt: deine Aufgaben und die Aufgaben anderer.',
    'set.groupOrder.name': 'Reihenfolge der Bereiche',
    'set.groupOrder.desc': 'Bereichsnamen, durch Komma getrennt. Weitere Bereiche folgen alphabetisch.',
    'set.projectOrder.name': 'Reihenfolge der Projekte',
    'set.projectOrder.desc': 'Namen der Projektnotizen, durch Komma getrennt. Weitere folgen alphabetisch, ein Projekt mit dem Namen seines Bereichs steht zuletzt.',
    'set.h.history': 'Verlauf',
    'set.writeHistory.name': 'Änderungen protokollieren',
    'set.writeHistory.desc': 'Änderungen per Klick oder im Tasks-Dialog bekommen eine Verlaufszeile unter der Aufgabe.',
    'set.askResult.name': 'Nach dem Ergebnis fragen',
    'set.askResult.desc': 'Beim Erledigen fragt ein Fenster nach einem optionalen Ergebnis.',
    'set.sourceLabel.name': 'Kennung protokollierter Änderungen',
    'set.sourceLabel.desc': 'Steht hinter dem Zeitstempel jeder protokollierten Änderung.',
    'set.merge.name': 'Zusammenfassen in Minuten',
    'set.merge.desc': 'Weitere Änderungen derselben Aufgabe in dieser Zeit ändern dieselbe Verlaufszeile.',
    'set.dateFormat.name': 'Datumsformat',
    'set.dateFormat.desc': 'Moment.js-Format für Zeitstempel und Daten im Verlauf.',
    'set.shortDateFormat.name': 'Kurzes Datumsformat',
    'set.shortDateFormat.desc': 'Für Daten im laufenden Jahr.',
    'set.timeFormat.name': 'Uhrzeitformat',
    'set.timeFormat.desc': 'Moment.js-Format der Uhrzeit im Zeitstempel.',
    'set.deadline.name': 'Wort für ungefähre Fristen',
    'set.deadline.desc': 'Optional, z. B. bis für *(bis Ende KW 50)* in der Aufgabe. Änderungen daran kommen in den Verlauf.',
    'set.h.appearance': 'Darstellung',
    'set.card.name': 'Kartenansicht',
    'set.card.desc': 'Jeder Teil einer angezeigten Aufgabe auf eigener Zeile, Knöpfe oben rechts, Beschriftung für Termine und Priorität.',
    'set.uniform.name': 'Einheitliche Schriftgröße',
    'set.uniform.desc': 'Personen, Priorität, Termine, Quelle und Verlauf in der Größe des Aufgabentexts. Aus: Diese Angaben stehen kleiner.',
    'set.statusStyles.name': 'Status-Darstellung',
    'set.statusStyles.desc': '[/] in Bearbeitung als halb gefülltes oranges Kästchen, [-] verworfen grau und durchgestrichen.',
    'set.hideTags.name': 'Projekt-Tags ausblenden',
    'set.hideTags.desc': 'Blendet das Projekt-Tag in angezeigten Aufgaben aus.',
    'set.counts.name': 'Anzahl als Plakette',
    'set.counts.desc': 'Zeigt die Anzahl der Aufgaben einer Abfrage als kleine Plakette.',
  },
};

/* ---------- Compiled configuration ---------- */

// Current configuration, compiled from the settings. The pure text functions below read it.
const C = {};

const escapeRegExp = (s) => {
  return String(s).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
};

const splitList = (s) => {
  return String(s || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
};

const folderPrefix = (s) => {
  const f = String(s || '').trim().replace(/^\/+|\/+$/g, '');
  return f ? f + '/' : '';
};

const resolveLanguage = (setting) => {
  if (setting === 'de' || setting === 'en') return setting;
  let lang;
  try {
    lang = typeof getLanguage === 'function' ? getLanguage() : moment.locale();
  } catch {
    lang = '';
  }
  return String(lang || '').toLowerCase().startsWith('de') ? 'de' : 'en';
};

const t = (key, vars) => {
  const table = I18N[C.lang] || I18N.en;
  let s = key in table ? table[key] : I18N.en[key];
  if (s === undefined) return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? String(vars[k]) : all));
  return s;
};

const quote = (s) => {
  return t('w.quoteOpen') + s + t('w.quoteClose');
};

const compile = (s) => {
  C.lang = resolveLanguage(s.language);
  C.me = String(s.myName || '').trim();
  C.marker = String(s.ownerMarker || '').trim();
  C.everyone = splitList(s.everyoneWords);
  C.unknown = String(s.unknownOwner || '').trim() || t('default.unknownOwner');
  C.uncertain = String(s.uncertainSuffix || '').trim();
  C.deadline = String(s.deadlineWord || '').trim();
  C.prefix = String(s.projectTagPrefix || '').trim() || DEFAULT_SETTINGS.projectTagPrefix;
  if (!C.prefix.startsWith('#')) C.prefix = '#' + C.prefix;
  const p = escapeRegExp(C.prefix);
  C.tag = new RegExp(p + TAG_TAIL, 'u');
  C.tagsG = new RegExp('[ \\t]?' + p + TAG_TAIL, 'gu');
  if (C.marker) {
    const m = escapeRegExp(C.marker);
    C.owners = new RegExp(m + '\\s*(.*?)(?=\\s+#[^\\s#]|\\s*$)', 'u');
    C.ownerSegment = new RegExp('\\s*' + m + '.*?(?=\\s+#[^\\s#]|\\s*$)', 'u');
    C.ownerTail = new RegExp(m + '.*$', 'u');
  } else {
    C.owners = null;
    C.ownerSegment = null;
    C.ownerTail = null;
  }
  C.uncertainRe = C.uncertain ? new RegExp('\\s*' + escapeRegExp(C.uncertain) + '$', 'u') : null;
  C.deadlineRe = C.deadline ? new RegExp('\\*\\(' + escapeRegExp(C.deadline) + ' (.*?)\\)\\*', 'u') : null;
  const marker = String(s.tagMarker || '').trim();
  C.markerRe = marker ? new RegExp(escapeRegExp(marker) + '[^`\\n]*`(' + p + '[^`\\s]+)`') : null;
  C.dateFmt = String(s.dateFormat || '').trim() || DEFAULT_SETTINGS.dateFormat;
  C.shortFmt = String(s.shortDateFormat || '').trim() || C.dateFmt;
  C.timeFmt = String(s.timeFormat || '').trim() || DEFAULT_SETTINGS.timeFormat;
  C.source = String(s.sourceLabel || '').trim();
  C.mergeMs = Math.max(0, Number(s.mergeMinutes) || 0) * 60000;
};

/* ---------- Pure text functions ---------- */

const setTagInLine = (line, tag) => {
  const s = line.replace(C.tagsG, '');
  if (!tag) return s;
  const m = FIELD.exec(s);
  if (m) return s.slice(0, m.index) + ' ' + tag + s.slice(m.index);
  return s.replace(/\s+$/, '') + ' ' + tag;
};

const setTagInDescription = (desc, tag) => {
  const base = desc.replace(C.tagsG, '').replace(/\s+$/, '');
  return tag ? (base ? base + ' ' + tag : tag) : base;
};

const splitOwners = (seg) => {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of seg) {
    if (ch === '[') depth++;
    else if (ch === ']') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};

const ownerTarget = (part) => {
  const m = /^\[\[([^\]|#]+)/.exec(part);
  return m ? m[1].trim() : null;
};

const ownersOf = (desc) => {
  if (!C.owners) return [];
  const m = C.owners.exec(desc || '');
  return m ? splitOwners(m[1]).map(ownerTarget).filter(Boolean) : [];
};

const removeOwner = (desc, name) => {
  if (!C.owners) return null;
  const m = C.owners.exec(desc);
  if (!m) return null;
  const parts = splitOwners(m[1]);
  const keep = parts.filter((p) => ownerTarget(p) !== name);
  if (keep.length === parts.length) return null;
  return desc.slice(0, m.index) + C.marker + ' ' + (keep.length ? keep.join(', ') : C.unknown)
    + desc.slice(m.index + m[0].length);
};

const addOwner = (desc, name) => {
  if (!C.owners) return null;
  const link = '[[' + name + ']]';
  const m = C.owners.exec(desc);
  if (m) {
    const parts = splitOwners(m[1]);
    if (parts.some((p) => ownerTarget(p) === name)) return null;
    const keep = parts.filter((p) => p !== C.unknown);
    keep.push(link);
    return desc.slice(0, m.index) + C.marker + ' ' + keep.join(', ') + desc.slice(m.index + m[0].length);
  }
  // Without owner marker the task is yours: you stay owner and the new person is added.
  const owners = !C.me || name === C.me ? link : '[[' + C.me + ']], ' + link;
  const tail = /(?:\s+#[^\s#]+)+\s*$/u.exec(desc);
  const head = (tail ? desc.slice(0, tail.index) : desc).replace(/\s+$/, '');
  return (head ? head + ' ' : '') + C.marker + ' ' + owners + (tail ? desc.slice(tail.index) : '');
};

const linkTarget = (v) => {
  if (typeof v !== 'string') return null;
  const m = /\[\[([^\]|#]+)/.exec(v);
  return (m ? m[1] : v).trim();
};

const asList = (v) => {
  return v == null ? [] : Array.isArray(v) ? v : [v];
};

const leadOf = (s) => {
  return /^\s*/.exec(s)[0];
};

const widthOf = (ws) => {
  return ws.replace(/\t/g, '    ').length;
};

// Place for a new history entry: after all indented lines below the task (newest last).
const notePosition = (lines, i) => {
  const base = leadOf(lines[i]);
  let j = i + 1;
  let child = null;
  while (j < lines.length && lines[j].trim() !== '' && widthOf(leadOf(lines[j])) > widthOf(base)) {
    if (child === null) child = leadOf(lines[j]);
    j++;
  }
  return { index: j, indent: child !== null ? child : base + (base.includes('\t') ? '\t' : '    ') };
};

// Line of the task in its file: first at the known position, otherwise unique by description or block ID.
const findTaskLine = (lines, task) => {
  const desc = task.description || '';
  const isTask = (k) => k >= 0 && k < lines.length && TASK_LINE.test(lines[k]);
  const ln = task.taskLocation ? task.taskLocation.lineNumber : -1;
  if (desc && isTask(ln) && lines[ln].includes(desc)) return ln;
  const all = lines.map((l, k) => k);
  let hits = desc ? all.filter((k) => isTask(k) && lines[k].includes(desc)) : [];
  if (hits.length === 1) return hits[0];
  const bl = (task.blockLink || '').trim();
  if (bl) {
    hits = all.filter((k) => isTask(k) && lines[k].trimEnd().endsWith(bl));
    if (hits.length === 1) return hits[0];
  }
  return -1;
};

const noteText = (text, label, stamp) => {
  // "<" followed by "%" would start a Templater command; keep the two characters apart.
  const clean = String(text || '').replace(/\s*\n\s*/g, ' ').replace(/<\x25/g, '< %').trim();
  if (!clean) return null;
  return stamp + (label ? ' ' + label : '') + ': ' + clean;
};

const plainTitle = (desc) => {
  let s = String(desc || '')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\*+/g, '');
  if (C.ownerTail) s = s.replace(C.ownerTail, '');
  return s.replace(C.tagsG, '').trim();
};

const shorten = (s, n) => {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
};

const fmtDate = (m) => {
  if (!m || typeof m.isValid !== 'function' || !m.isValid()) return '';
  return m.format(m.year() === moment().year() ? C.shortFmt : C.dateFmt);
};

const deadlineOf = (desc) => {
  if (!C.deadlineRe) return '';
  const m = C.deadlineRe.exec(desc || '');
  return m ? m[1].trim() : '';
};

// Task text without owners, informal deadline and project tag.
const coreText = (desc) => {
  let s = String(desc || '');
  if (C.ownerSegment) s = s.replace(C.ownerSegment, '');
  if (C.deadlineRe) s = s.replace(C.deadlineRe, '');
  return s.replace(C.tagsG, '').replace(/\s+/g, ' ').trim();
};

// Owners as display names; without owner marker the task is yours.
const ownerTokens = (desc) => {
  if (!C.owners) return [];
  const m = C.owners.exec(desc || '');
  if (!m) return C.me ? [C.me] : [];
  return splitOwners(m[1])
    .map((p) => p.replace(/\[\[([^\]|#]+)[^\]]*\]\]/g, '$1').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
};

const ownerChanges = (descA, descB) => {
  const re = C.uncertainRe;
  const base = (s) => (re ? s.replace(re, '') : s);
  const guess = (s) => (re ? re.test(s) : false);
  const assumed = C.uncertain.replace(/^[([{]\s*|\s*[)\]}]$/g, '');
  const ma = new Map(ownerTokens(descA).map((s) => [base(s), guess(s)]));
  const mb = new Map(ownerTokens(descB).map((s) => [base(s), guess(s)]));
  const out = [];
  for (const [n, g] of mb) {
    if (!ma.has(n)) out.push(C.marker + ' + ' + n + (g ? ' ' + C.uncertain : ''));
    else if (ma.get(n) !== g) out.push(C.marker + ' ' + n + ' ' + (g ? assumed : t('w.confirmed')));
  }
  for (const n of ma.keys()) if (!mb.has(n)) out.push(C.marker + ' − ' + n);
  return out;
};

/* ---------- Dashboard queries ---------- */

const ownerAlternatives = () => {
  const alts = [];
  if (C.me) alts.push('\\[\\[' + escapeRegExp(C.me) + '\\]\\]');
  for (const w of C.everyone) alts.push('\\b' + escapeRegExp(w) + '\\b');
  return alts;
};

const mineFilter = () => {
  const m = escapeRegExp(C.marker);
  const alts = ownerAlternatives();
  if (!alts.length) return 'description regex does not match /' + m + '/';
  return '(description regex does not match /' + m + '/) OR (description regex matches /' + m + '[^#]*(' + alts.join('|') + ')/)';
};

const othersFilter = () => {
  const m = escapeRegExp(C.marker);
  const alts = ownerAlternatives();
  if (!alts.length) return 'description regex matches /' + m + '/';
  return '(description regex matches /' + m + '/) AND (description regex does not match /' + m + '[^#]*(' + alts.join('|') + ')/)';
};

const otherTagsFilter = (tags) => {
  if (!tags.length) return 'tags include ' + C.prefix;
  return '(tags include ' + C.prefix + ') AND ' + tags.map((x) => 'NOT (tags include ' + x + ')').join(' AND ');
};

/* ---------- Pickers and dialogs ---------- */

class ProjectModal extends SuggestModal {
  constructor(app, items, current, onChoose) {
    super(app);
    this.items = items;
    this.current = current;
    this.onChoose = onChoose;
    this.setPlaceholder(t('modal.chooseProject'));
  }
  getSuggestions(q) {
    const s = q.trim().toLowerCase();
    return this.items.filter((p) => !s || (p.name + ' ' + p.tag).toLowerCase().includes(s));
  }
  renderSuggestion(p, el) {
    el.createDiv({ text: p.name + (p.tag === this.current ? '  ✓' : '') });
    if (p.tag) el.createEl('small', { text: p.tag, cls: 'tcc-suggest-note' });
  }
  onChooseSuggestion(p) {
    this.onChoose(p);
  }
}

class PersonModal extends SuggestModal {
  constructor(app, people, project, onChoose) {
    super(app);
    this.people = people;
    this.project = project;
    this.onChoose = onChoose;
    this.emptyStateText = t('modal.noPerson');
    this.setPlaceholder(project ? t('modal.personInProject', { project }) : t('modal.person'));
  }
  getSuggestions(q) {
    const s = q.trim().toLowerCase();
    let list = s
      ? this.people.filter((p) => (p.name + ' ' + p.org).toLowerCase().includes(s))
      : this.people.filter((p) => p.inProject);
    if (!s && !list.length) list = this.people;
    return list
      .slice()
      .sort((a, b) => (Number(b.inProject) - Number(a.inProject)) || a.name.localeCompare(b.name, C.lang))
      .slice(0, 60);
  }
  renderSuggestion(p, el) {
    el.createDiv({ text: p.name });
    const note = [p.org, p.inProject && this.project ? t('modal.inProject') : ''].filter(Boolean).join(' · ');
    if (note) el.createEl('small', { text: note, cls: 'tcc-suggest-note' });
  }
  onChooseSuggestion(p) {
    this.onChoose(p.name);
  }
}

// Input window for comment and result. Resolves to { action: 'ok' | 'skip' | 'cancel', text }.
// Enter saves (without text like "skip", otherwise "ok"); closing without a choice (Esc, ✕, click outside) is "cancel".
class NoteModal extends Modal {
  constructor(app, opts, done) {
    super(app);
    this.opts = opts;
    this.done = done;
    this.choice = { action: 'cancel', text: '' };
  }
  onOpen() {
    const { contentEl, opts } = this;
    this.titleEl.setText(opts.title);
    this.modalEl.addClass('tcc-note-modal');
    if (opts.task) contentEl.createDiv({ cls: 'tcc-note-task', text: opts.task });
    if (opts.label) contentEl.createDiv({ cls: 'tcc-note-label', text: opts.label });
    const ta = contentEl.createEl('textarea', { cls: 'tcc-note-input', attr: { rows: '3', placeholder: opts.placeholder || '' } });
    const finish = (action) => {
      this.choice = { action, text: ta.value.trim() };
      this.close();
    };
    ta.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        if (ta.value.trim()) finish('ok');
        else if (opts.skip) finish('skip');
      }
    });
    const bar = contentEl.createDiv({ cls: 'modal-button-container' });
    bar.createEl('button', { cls: 'mod-cta', text: opts.ok }).addEventListener('click', () => {
      if (ta.value.trim()) finish('ok');
      else if (opts.skip) finish('skip');
      else ta.focus();
    });
    if (opts.skip) bar.createEl('button', { text: opts.skip }).addEventListener('click', () => finish('skip'));
    bar.createEl('button', { text: opts.cancel || t('modal.cancel') }).addEventListener('click', () => finish('cancel'));
    window.setTimeout(() => ta.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
    this.done(this.choice);
  }
}

/* ---------- Dashboard ---------- */

class DashboardChild extends MarkdownRenderChild {
  constructor(plugin, source, containerEl, sourcePath) {
    super(containerEl);
    this.plugin = plugin;
    this.extra = String(source || '').split('\n').map((s) => s.trim()).filter(Boolean);
    this.sourcePath = sourcePath;
    this.sig = null;
    this.inner = null;
    this.busy = false;
    this.again = false;
  }

  onload() {
    this.plugin.dashboards.add(this);
    void this.refresh();
  }

  onunload() {
    this.plugin.dashboards.delete(this);
  }

  async refresh() {
    if (this.busy) {
      this.again = true;
      return;
    }
    this.busy = true;
    try {
      const model = await this.plugin.dashboardModel();
      const sig = JSON.stringify(model) + '|' + this.plugin.settingsVersion;
      if (sig !== this.sig) {
        this.sig = sig;
        await this.draw(model);
      }
    } catch (e) {
      console.error('[Tasks Command Center] dashboard', e);
      this.containerEl.empty();
      this.containerEl.createDiv({ cls: 'tcc-dashboard-note', text: t('dash.error', { message: String((e && e.message) || e) }) });
    } finally {
      this.busy = false;
      if (this.again) {
        this.again = false;
        void this.refresh();
      }
    }
  }

  async draw(model) {
    if (this.inner) this.removeChild(this.inner);
    this.inner = this.addChild(new Component());
    const root = this.containerEl;
    root.empty();
    root.addClass('tcc-dashboard');
    if (!this.plugin.tasksPlugin()) root.createDiv({ cls: 'tcc-dashboard-note', text: t('dash.noTasks') });
    for (const g of model.groups) {
      if (g.name) root.createEl('h2', { cls: 'tcc-group', text: g.name });
      for (const p of g.projects) {
        const h3 = root.createEl('h3', { cls: 'tcc-project' });
        this.link(h3, p);
        if (p.umbrella) h3.appendText(' (' + t('dash.umbrella') + ')');
        await this.blocks(root, 'tags include ' + p.tag);
      }
    }
    root.createEl('h2', { cls: 'tcc-group', text: t('dash.unassigned') });
    root.createEl('h3', { cls: 'tcc-project', text: t('dash.noProject') });
    await this.blocks(root, 'tags do not include ' + C.prefix);
    root.createEl('h3', { cls: 'tcc-project', text: t('dash.otherProjects') });
    await this.blocks(root, otherTagsFilter(model.tags));
  }

  async blocks(root, filter) {
    const split = this.plugin.settings.splitByOwner && !!C.marker;
    const variants = split ? [['mine', mineFilter()], ['others', othersFilter()]] : [['all', null]];
    for (const [key, ownerFilter] of variants) {
      const block = root.createDiv({ cls: 'tcc-block' });
      block.createEl('h4', { cls: 'tcc-block-title', text: t('dash.' + key) });
      const target = block.createDiv({ cls: 'tcc-query' });
      const lines = ['not done'].concat(ownerFilter ? [ownerFilter] : [], [filter], this.extra);
      await MarkdownRenderer.render(this.plugin.app, '```tasks\n' + lines.join('\n') + '\n```', target, this.sourcePath, this.inner);
    }
  }

  link(h3, p) {
    const a = h3.createEl('a', { cls: 'internal-link', text: p.name, attr: { href: p.path, 'data-href': p.path } });
    const ws = this.plugin.app.workspace;
    this.inner.registerDomEvent(a, 'click', (ev) => {
      ev.preventDefault();
      void ws.openLinkText(p.path, this.sourcePath, Keymap.isModEvent(ev));
    });
    this.inner.registerDomEvent(a, 'mouseover', (ev) => {
      ws.trigger('hover-link', { event: ev, source: 'preview', hoverParent: this, targetEl: a, linktext: p.path, sourcePath: this.sourcePath });
    });
  }
}

/* ---------- Settings ---------- */

class CommandCenterSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  getSettingDefinitions() {
    const row = (id, control) => ({ name: t('set.' + id + '.name'), desc: t('set.' + id + '.desc'), control });
    const text = (key, id) => row(id, { type: 'text', key, placeholder: String(DEFAULT_SETTINGS[key]) });
    const folder = (key, id) => row(id, { type: 'folder', key, placeholder: '' });
    const toggle = (key, id) => row(id, { type: 'toggle', key });
    return [
      {
        // Rendered on every opening, so that it shows the current state of the connection.
        name: t('set.status.name'),
        searchable: false,
        render: (setting) => {
          setting.setName(t('set.status.name')).setDesc(this.plugin.statusText());
        },
      },
      row('language', {
        type: 'dropdown', key: 'language',
        options: { auto: t('set.language.auto'), en: 'English', de: 'Deutsch' },
      }),
      {
        type: 'group', heading: t('set.h.people'), items: [
          text('ownerMarker', 'owner'),
          text('myName', 'me'),
          text('everyoneWords', 'everyone'),
          text('unknownOwner', 'unknown'),
          text('uncertainSuffix', 'uncertain'),
          folder('peopleFolder', 'people'),
        ],
      },
      {
        type: 'group', heading: t('set.h.projects'), items: [
          text('projectTagPrefix', 'prefix'),
          folder('projectsFolder', 'projectsFolder'),
          text('projectProperty', 'projectProperty'),
          text('projectValue', 'projectValue'),
          text('statusProperty', 'statusProperty'),
          text('closedValues', 'closedValues'),
          text('tagProperty', 'tagProperty'),
          text('tagMarker', 'tagMarker'),
        ],
      },
      {
        type: 'group', heading: t('set.h.dashboard'), items: [
          { name: t('set.dashboard.name'), desc: t('set.dashboard.desc') },
          toggle('splitByOwner', 'split'),
          text('groupOrder', 'groupOrder'),
          text('projectOrder', 'projectOrder'),
        ],
      },
      {
        type: 'group', heading: t('set.h.history'), items: [
          toggle('writeHistory', 'writeHistory'),
          toggle('askResultOnDone', 'askResult'),
          text('sourceLabel', 'sourceLabel'),
          row('merge', { type: 'number', key: 'mergeMinutes', min: 0 }),
          text('dateFormat', 'dateFormat'),
          text('shortDateFormat', 'shortDateFormat'),
          text('timeFormat', 'timeFormat'),
          text('deadlineWord', 'deadline'),
        ],
      },
      {
        type: 'group', heading: t('set.h.appearance'), items: [
          toggle('cardLayout', 'card'),
          toggle('uniformFontSize', 'uniform'),
          toggle('statusStyles', 'statusStyles'),
          toggle('hideProjectTags', 'hideTags'),
          toggle('localizedCounts', 'counts'),
        ],
      },
    ];
  }

  getControlValue(key) {
    return this.plugin.settings[key];
  }

  async setControlValue(key, value) {
    this.plugin.settings[key] = value;
    if (key === 'language') {
      await this.plugin.saveSettings();
      this.update();
    } else if (typeof value === 'boolean') {
      await this.plugin.saveSettings();
    } else {
      this.plugin.saveSettingsSoon();
    }
  }
}

/* ---------- Plugin ---------- */

module.exports = class TasksCommandCenter extends obsidian.Plugin {
  async onload() {
    this.taskOf = new WeakMap();
    this.lastLine = new WeakMap();
    this.patchedFor = null;
    this.patchError = null;
    this.pending = [];
    this.recent = new Map();
    this.logQueue = Promise.resolve();
    this.dashboards = new Set();
    this.settingsVersion = 0;
    await this.loadSettings();
    this.helpers = {
      setTagInLine, setTagInDescription, splitOwners, ownersOf, removeOwner, addOwner, notePosition,
      findTaskLine, noteText, plainTitle, deadlineOf, coreText, ownerTokens, ownerChanges, mineFilter, othersFilter,
    };
    this.saveSettingsSoon = debounce(() => void this.saveSettings(), 800, true);
    this.addSettingTab(new CommandCenterSettingTab(this.app, this));

    this.registerMarkdownCodeBlockProcessor(BLOCK, (source, el, ctx) => {
      ctx.addChild(new DashboardChild(this, source, el, ctx.sourcePath));
    });
    const refreshDashboards = debounce(() => {
      this.projectCache = null;
      for (const d of this.dashboards) void d.refresh();
    }, 1500, true);
    this.registerEvent(this.app.metadataCache.on('changed', (file) => {
      if (this.dashboards.size && this.mayAffectProjects(file)) refreshDashboards();
    }));
    this.registerEvent(this.app.vault.on('rename', () => { if (this.dashboards.size) refreshDashboards(); }));
    this.registerEvent(this.app.vault.on('delete', () => { if (this.dashboards.size) refreshDashboards(); }));

    this.addCommand({
      id: 'change-project',
      name: t('cmd.changeProject'),
      editorCheckCallback: (checking, editor, ctx) => {
        const lines = this.taskLines(editor);
        if (checking) return lines.length > 0;
        void this.chooseProjectInEditor(editor, lines, ctx && ctx.file);
        return true;
      },
    });
    this.addCommand({
      id: 'add-comment',
      name: t('cmd.addComment'),
      editorCheckCallback: (checking, editor) => {
        const line = editor.getCursor().line;
        if (checking) return TASK_LINE.test(editor.getLine(line));
        void this.commentInEditor(editor, line);
        return true;
      },
    });
    this.addCommand({
      id: 'insert-dashboard',
      name: t('cmd.insertDashboard'),
      editorCallback: (editor) => {
        editor.replaceSelection('```' + BLOCK + '\nsort by description\nshow tree\nhide tags\n```\n');
      },
    });

    // Result on completion: Tasks reports every change of its task cache; a window only appears
    // if the user clicked shortly before (checkbox, status menu, Tasks dialog).
    this.registerEvent(this.app.workspace.on('obsidian-tasks-plugin:cache-update', () => this.onTasksUpdated()));
    this.registerDomEvent(activeDocument, 'click', (ev) => this.trackAction(ev), true);
    this.registerDomEvent(activeDocument, 'keydown', (ev) => {
      if (ev.key === 'Enter' && ev.target instanceof Element && ev.target.closest('form.tasks-modal')) this.actionAt = Date.now();
    }, true);
    this.registerDomEvent(activeDocument, 'contextmenu', (ev) => {
      this.lastMenu = { x: ev.clientX, y: ev.clientY, t: Date.now() };
      this.trackChangeTarget(ev.target, true);
    }, true);
    this.registerEvent(this.app.workspace.on('editor-menu', (menu, editor, info) => {
      const lines = this.linesForMenu(editor);
      if (!lines.length) return;
      menu.addItem((item) => item
        .setTitle(t('menu.changeProject'))
        .setIcon('tag')
        .onClick(() => void this.chooseProjectInEditor(editor, lines, info && info.file)));
      if (lines.length === 1) {
        menu.addItem((item) => item
          .setTitle(t('menu.addComment'))
          .setIcon('message-square')
          .onClick(() => void this.commentInEditor(editor, lines[0])));
      }
    }));
    this.registerDomEvent(activeDocument, 'mousedown', (ev) => this.onPointer(ev, false), true);
    this.registerDomEvent(activeDocument, 'click', (ev) => this.onPointer(ev, true), true);

    const modalObserver = new MutationObserver((muts) => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n instanceof HTMLElement && n.classList.contains('modal-container')) this.onModal(n, 0);
        }
        for (const n of m.removedNodes) {
          if (n instanceof HTMLElement && n.classList.contains('modal-container') && n.querySelector('form.tasks-modal')) this.onModalClosed();
        }
      }
    });
    modalObserver.observe(activeDocument.body, { childList: true });
    this.register(() => modalObserver.disconnect());

    this.applyBodyClasses(activeDocument);
    this.registerEvent(this.app.workspace.on('window-open', (win) => this.applyBodyClasses(win.doc)));
    this.register(() => activeDocument.body.removeClasses(BODY_CLASSES));

    this.app.workspace.onLayoutReady(() => {
      void this.ensurePatched();
      refreshDashboards();
    });
    this.registerInterval(window.setInterval(() => void this.ensurePatched(), 5000));
  }

  /* --- Settings --- */

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    compile(this.settings);
  }

  async saveSettings() {
    await this.saveData(this.settings);
    compile(this.settings);
    this.projectCache = null;
    this.settingsVersion++;
    this.applyBodyClasses(activeDocument);
    for (const d of this.dashboards) void d.refresh();
  }

  applyBodyClasses(doc) {
    const body = doc && doc.body;
    if (!body) return;
    const s = this.settings;
    body.toggleClass('tcc-card-layout', !!s.cardLayout);
    body.toggleClass('tcc-small-details', !s.uniformFontSize);
    body.toggleClass('tcc-status-styles', !!s.statusStyles);
    body.toggleClass('tcc-hide-project-tags', !!s.hideProjectTags);
    body.toggleClass('tcc-lang-de', C.lang === 'de');
    body.toggleClass('tcc-lang-en', C.lang !== 'de');
  }

  statusText() {
    const tp = this.tasksPlugin();
    if (!tp) return t('set.status.missing');
    const version = (tp.manifest && tp.manifest.version) || '?';
    if (this.patchedFor === tp) {
      return this.patchError ? t('set.status.failed', { version, error: this.patchError }) : t('set.status.ok', { version });
    }
    return t('set.status.waiting', { version });
  }

  /* --- Connection to Tasks --- */

  tasksPlugin() {
    // Tasks offers no public way to hook into its rendering; app.plugins is the usual access path.
    const plugins = this.app.plugins && this.app.plugins.plugins;
    return (plugins && plugins[TASKS_ID]) || null;
  }

  tasksOf(tp) {
    return tp && tp.cache ? tp.cache.getTasks() : [];
  }

  async ensurePatched() {
    const tp = this.tasksPlugin();
    if (!tp || tp === this.patchedFor || this.patching) return;
    if (!tp.cache || !tp.queryRenderer || tp.cache.getTasks().length === 0) return;
    this.patching = true;
    const enhance = (li, task) => this.enhance(li, task);
    const afterQuery = (content) => {
      this.localizeCounts(content);
      if (content instanceof HTMLElement) content.querySelectorAll('li.plugin-tasks-list-item').forEach((li) => this.placeHistory(li));
    };
    const version = (tp.manifest && tp.manifest.version) || '';
    if (version && parseInt(version, 10) !== TESTED_TASKS_MAJOR && this.warnedVersion !== version) {
      this.warnedVersion = version;
      new Notice(t('notice.untested', { tested: TESTED_TASKS_MAJOR, version }), 10000);
    }
    try {
      const { qrrProto, loProto } = await this.probe(tp);
      if (!loProto || typeof loProto.renderTaskLine !== 'function') throw new Error('renderTaskLine not found');
      this.wrap(loProto, 'renderTaskLine', (orig) => function (args) {
        const p = orig.apply(this, arguments);
        Promise.resolve(p)
          .then(() => enhance(args && args.li, args && args.task))
          .catch((e) => console.warn('[Tasks Command Center]', e));
        return p;
      });
      if (qrrProto && typeof qrrProto.renderQueryResult === 'function') {
        this.wrap(qrrProto, 'renderQueryResult', (orig) => function (state, result, content) {
          const p = orig.apply(this, arguments);
          Promise.resolve(p).then(() => afterQuery(content)).catch(() => {});
          return p;
        });
      }
      this.patchedFor = tp;
      this.patchError = null;
      this.statusSnap = this.snapshot();
      if (typeof tp.cache.notifySubscribers === 'function') tp.cache.notifySubscribers();
    } catch (e) {
      this.patchedFor = tp;
      this.patchError = String((e && e.message) || e);
      console.warn('[Tasks Command Center] connection to Tasks failed', e);
      new Notice(t('notice.connectFailed'), 10000);
    } finally {
      this.patching = false;
    }
  }

  // Gets the prototypes of the Tasks renderers through an invisible probe query.
  async probe(tp) {
    let child = null;
    const ctx = {
      sourcePath: '', frontmatter: {}, docId: 'tasks-command-center',
      addChild: (c) => { child = c; }, getSectionInfo: () => null,
    };
    const r = tp.queryRenderer.addQueryRenderChild('limit 1', createDiv(), ctx);
    if (!child && r && typeof r.then === 'function') await r;
    if (!child) throw new Error('no probe query');
    try {
      const qrr = child.queryResultsRenderer;
      let lo = null;
      const keep = (renderer) => { lo = renderer; };
      qrr.textRenderer = function () {
        keep(this);
        return Promise.resolve();
      };
      const params = qrr.htmlQueryRendererParameters || {};
      if (typeof params.editTaskPencilClickHandler === 'function') this.editHandler = params.editTaskPencilClickHandler;
      const result = qrr.query.applyQueryToTasks(tp.cache.getTasks());
      await qrr.renderQueryResult('Warm', result, createDiv());
      return { qrrProto: Object.getPrototypeOf(qrr), loProto: lo ? Object.getPrototypeOf(lo) : null };
    } finally {
      child.unload();
    }
  }

  wrap(obj, name, make) {
    const key = '__tasksCommandCenter_' + name;
    if (obj[key]) return;
    const orig = obj[name];
    obj[name] = make(orig);
    obj[key] = orig;
    this.register(() => {
      if (obj[key] === orig) {
        obj[name] = orig;
        delete obj[key];
      }
    });
  }

  /* --- Rendered tasks --- */

  enhance(li, task) {
    if (!(li instanceof HTMLElement) || !task) return;
    this.taskOf.set(li, task);
    li.dataset.tcc = '1';
    const text = li.querySelector(':scope > .tasks-list-text');
    if (!text) return;
    text.querySelectorAll('a.tag').forEach((a) => {
      if ((a.getAttribute('href') || a.textContent || '').startsWith(C.prefix)) a.addClass('tcc-project-tag');
    });
    if (!li.closest('.tasks-layout-hide-priority')) {
      let prio = text.querySelector(':scope > .task-priority');
      if (!prio) {
        prio = createSpan({ cls: 'task-priority', attr: { 'data-task-priority': 'normal' } });
        prio.createSpan({ text: '➖' });
        const desc = text.querySelector(':scope > .task-description');
        if (desc) desc.after(prio);
        else text.prepend(prio);
      }
      prio.classList.add('tcc-prio');
      prio.setAttribute('aria-label', t('aria.priority'));
    }
    if (C.marker) this.decorateOwners(task, text);
    if (!li.querySelector(':scope > .tcc-comment')) {
      li.append(createSpan({ cls: 'tcc-comment', text: '💬', attr: { 'aria-label': t('aria.comment') } }));
    }
    // In the note itself (reading view) Tasks shows no pencil: add one, as in queries.
    if (!li.closest('.plugin-tasks-query-result') && !li.querySelector(':scope > .task-extras')) {
      const extras = li.createSpan({ cls: 'task-extras tcc-extras' });
      extras.createEl('a', { cls: 'tasks-edit tcc-edit', attr: { href: '#', 'aria-label': t('aria.edit') } });
    }
    // History (sub-items) directly below the owners; Tasks appends it after the task.
    window.setTimeout(() => this.placeHistory(li), 0);
  }

  placeHistory(li) {
    this.tidyBacklink(li);
    const ul = li.querySelector(':scope > ul');
    const desc = li.querySelector(':scope > .tasks-list-text > .task-description');
    if (!ul || !desc) return;
    ul.classList.add('tcc-history');
    if (desc.nextElementSibling !== ul) desc.after(ul);
  }

  // Card layout: "Source: note" instead of "(note)". Tasks adds the link after the task line, so this runs later.
  tidyBacklink(li) {
    if (!this.settings.cardLayout) return;
    const back = li.querySelector(':scope > .task-extras .tasks-backlink');
    if (!back || back.dataset.tcc) return;
    back.dataset.tcc = '1';
    for (const n of Array.from(back.childNodes)) {
      if (n.nodeType === Node.TEXT_NODE) n.nodeValue = n.nodeValue.replace(/[()]/g, '').trim();
    }
  }

  decorateOwners(task, text) {
    const descEl = text.querySelector(':scope > .task-description');
    if (!descEl || descEl.querySelector('.tcc-owner-add')) return;
    const holder = descEl.querySelector(':scope > span') || descEl;
    const owners = ownersOf(task.description);
    const add = createSpan({ cls: 'tcc-owner-add', text: '＋', attr: { 'aria-label': t('aria.addPerson') } });
    let marker = null;
    for (const n of Array.from(holder.childNodes)) {
      if (n.nodeType === Node.TEXT_NODE && n.nodeValue.includes(C.marker)) {
        marker = n;
        break;
      }
    }
    if (!marker) {
      const line = createSpan({ cls: 'tcc-owner-line', text: C.marker + ' ' });
      line.append(add);
      const tag = holder.querySelector(':scope > a.tag');
      if (tag) tag.before(line);
      else holder.append(line);
      return;
    }
    let last = marker;
    for (let n = marker.nextSibling; n; n = n.nextSibling) {
      if (n instanceof HTMLElement && n.matches('a.tag')) break;
      last = n;
      if (n instanceof HTMLElement && n.matches('a.internal-link')) {
        const target = (n.getAttribute('data-href') || n.textContent || '').split('#')[0].split('|')[0].trim();
        if (owners.includes(target)) {
          const x = createSpan({
            cls: 'tcc-owner-x', text: '✕',
            attr: { 'data-owner': target, 'aria-label': t('aria.removePerson', { name: target }) },
          });
          n.after(x);
          n = x;
          last = x;
        }
      }
    }
    last.after(add);
  }

  localizeCounts(root) {
    if (!(root instanceof HTMLElement) || !this.settings.localizedCounts) return;
    root.querySelectorAll('.task-count').forEach((el) => {
      if (el.dataset.tccCount != null) return;
      const m = /^(\d+)(?:\D+?(\d+))?\D*$/.exec((el.textContent || '').trim());
      if (!m) return;
      const label = m[2] ? t('count.of', { n: m[1], m: m[2] }) : m[1];
      el.dataset.tccCount = m[1];
      el.empty();
      el.createSpan({ cls: 'tcc-count', text: label });
      el.setAttribute('aria-label', m[1] === '1' && !m[2] ? t('count.one', { n: label }) : t('count.many', { n: label }));
    });
  }

  /* --- Clicks on priority, people, comment and pencil --- */

  onPointer(ev, isClick) {
    const el = ev.target instanceof Element ? ev.target : null;
    // "Source:" opens the note in reading view at the task, so that it looks like in the query.
    if (el && isClick && ev.button === 0) {
      const back = el.closest('.tasks-backlink a');
      const bli = back && back.closest('.plugin-tasks-list-item');
      const btask = bli && this.taskOf.get(bli);
      if (btask) {
        ev.preventDefault();
        ev.stopPropagation();
        void this.openSource(btask, ev);
        return;
      }
    }
    const hit = el && el.closest('.tcc-prio, .tcc-owner-x, .tcc-owner-add, .tcc-comment, .tcc-edit');
    if (!hit) return;
    const li = hit.closest('.plugin-tasks-list-item');
    const task = li && this.taskOf.get(li);
    if (!task) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (!isClick) return;
    if (hit.classList.contains('tcc-prio')) void this.cyclePriority(li, task, hit);
    else if (hit.classList.contains('tcc-owner-x')) void this.removePerson(li, task, hit.dataset.owner);
    else if (hit.classList.contains('tcc-comment')) void this.commentOnTask(task);
    else if (hit.classList.contains('tcc-edit')) void this.editInline(ev, task);
    else void this.choosePerson(li, task);
  }

  async openSource(task, ev) {
    const file = this.app.vault.getFileByPath(task.path);
    if (!file) return;
    const lines = (await this.app.vault.cachedRead(file)).split(/\r?\n/);
    const i = findTaskLine(lines, task);
    const line = i >= 0 ? i : (task.taskLocation ? task.taskLocation.lineNumber : 0);
    const leaf = this.app.workspace.getLeaf(Keymap.isModEvent(ev));
    await leaf.openFile(file, { state: { mode: 'preview' }, eState: { line } });
  }

  async editInline(ev, task) {
    const tp = this.tasksPlugin();
    if (this.editHandler && tp) {
      this.editHandler(ev, task, typeof tp.getTasks === 'function' ? tp.getTasks() : this.tasksOf(tp));
      return;
    }
    // Fallback: the public API of Tasks.
    const api = tp && tp.apiV1;
    if (!api || typeof api.editTaskLineModal !== 'function') {
      new Notice(t('notice.noDialog'));
      return;
    }
    this.expect(task, 'modal');
    const next = await api.editTaskLineModal(task.originalMarkdown);
    this.onModalClosed();
    if (next && next !== task.originalMarkdown) await this.change(null, task, () => next);
  }

  /* --- History: comment and result --- */

  stamp() {
    return moment().format(C.dateFmt + ' ' + C.timeFmt);
  }

  ask(opts) {
    return new Promise((resolve) => new NoteModal(this.app, opts, resolve).open());
  }

  commentOptions(desc) {
    return {
      title: t('comment.title'), task: plainTitle(desc), label: t('comment.label'),
      placeholder: t('comment.placeholder'), ok: t('modal.save'), cancel: t('modal.cancel'),
    };
  }

  async commentOnTask(task) {
    const r = await this.ask(this.commentOptions(task.description));
    if (r.action === 'ok') await this.addNoteToFile(task, r.text, '');
  }

  async commentInEditor(editor, lineNo) {
    const original = editor.getLine(lineNo);
    const desc = original.replace(TASK_LINE, '');
    const r = await this.ask(this.commentOptions(desc));
    if (r.action !== 'ok') return;
    const content = noteText(r.text, '', this.stamp());
    const lines = editor.getValue().split('\n');
    const i = lines[lineNo] === original ? lineNo : lines.indexOf(original);
    if (i < 0) {
      new Notice(t('notice.notFound', { content }), 15000);
      return;
    }
    const at = notePosition(lines, i);
    const ins = at.indent + '- ' + content;
    if (at.index < editor.lineCount()) editor.replaceRange(ins + '\n', { line: at.index, ch: 0 });
    else {
      const last = editor.lineCount() - 1;
      editor.replaceRange('\n' + ins, { line: last, ch: editor.getLine(last).length });
    }
  }

  // Writes an entry as the last sub-item below the task in its file.
  async addNoteToFile(task, text, label) {
    const content = noteText(text, label, this.stamp());
    if (!content) return false;
    return this.insertNote(task, content);
  }

  // Replaces a history entry below the task; an empty newContent deletes it.
  async replaceNote(task, oldContent, newContent) {
    const file = this.app.vault.getFileByPath(task.path);
    if (!file || !oldContent) return false;
    let ok = false;
    await this.app.vault.process(file, (data) => {
      const eol = data.includes('\r\n') ? '\r\n' : '\n';
      const lines = data.split(eol);
      const i = findTaskLine(lines, task);
      if (i < 0) return data;
      const end = notePosition(lines, i).index;
      for (let k = i + 1; k < end; k++) {
        if (lines[k].trim() !== '- ' + oldContent) continue;
        if (newContent) lines[k] = leadOf(lines[k]) + '- ' + newContent;
        else lines.splice(k, 1);
        ok = true;
        break;
      }
      return ok ? lines.join(eol) : data;
    });
    return ok;
  }

  async insertNote(task, content) {
    const file = this.app.vault.getFileByPath(task.path);
    let ok = false;
    if (file) {
      await this.app.vault.process(file, (data) => {
        const eol = data.includes('\r\n') ? '\r\n' : '\n';
        const lines = data.split(eol);
        const i = findTaskLine(lines, task);
        if (i < 0) return data;
        const at = notePosition(lines, i);
        lines.splice(at.index, 0, at.indent + '- ' + content);
        ok = true;
        return lines.join(eol);
      });
    }
    if (!ok) new Notice(t('notice.notFound', { content }), 15000);
    return ok;
  }

  trackAction(ev) {
    const el = ev.target instanceof Element ? ev.target : null;
    if (el && el.closest('input.task-list-item-checkbox, .menu-item, form.tasks-modal button[type=submit]')) {
      this.actionAt = Date.now();
    }
    this.trackChangeTarget(el, false);
  }

  /* --- Logged changes: changes by click or in the Tasks dialog go into the history --- */

  // Remembers the task the user is changing through the interface of Tasks.
  trackChangeTarget(target, isContext) {
    const el = target instanceof Element ? target : null;
    if (!el) return;
    const li = el.closest('.plugin-tasks-list-item');
    const task = li && this.taskOf.get(li);
    if (task) {
      if (el.closest('.tasks-edit')) this.expect(task, 'modal');
      else if (el.closest(isContext
        ? 'input.task-list-item-checkbox, .tasks-postpone'
        : 'input.task-list-item-checkbox, .tasks-postpone, .task-due, .task-scheduled, .task-start, .task-created, .task-done, .task-cancelled')) {
        this.expect(task);
      }
      return;
    }
    if (el.matches('input.task-list-item-checkbox')) {
      const et = this.editorTaskAt(el);
      if (et) this.expect(et);
    }
  }

  // Task of a checkbox in the editor (Live Preview).
  editorTaskAt(el) {
    try {
      const leaf = this.app.workspace.getLeavesOfType('markdown').find((l) => l.view && l.view.containerEl.contains(el));
      const view = leaf && leaf.view;
      const cm = view && view.editor && view.editor.cm;
      if (!cm || !view.file || typeof cm.posAtDOM !== 'function') return null;
      const line = cm.state.doc.lineAt(cm.posAtDOM(el)).number - 1;
      return this.tasksOf(this.tasksPlugin()).find((x) => x.path === view.file.path && x.taskLocation.lineNumber === line) || null;
    } catch {
      return null;
    }
  }

  // Expect a change: if this task changes within 60 seconds (Tasks dialog: until 15 seconds after closing it),
  // the change goes into its history.
  expect(task, mode, lineNumber) {
    if (!task || !task.taskLocation || !this.settings.writeHistory) return;
    const entry = {
      path: task.path,
      blockLink: (task.blockLink || '').trim(),
      lineNumber: typeof lineNumber === 'number' ? lineNumber : task.taskLocation.lineNumber,
      before: task,
      until: mode === 'modal' ? Infinity : Date.now() + 60000,
      modal: mode === 'modal',
      forceMerge: mode === 'undo',
    };
    const p = this.pending.find((x) => x.path === entry.path
      && (entry.blockLink ? x.blockLink === entry.blockLink : x.lineNumber === entry.lineNumber));
    if (p) {
      p.until = Math.max(p.until, entry.until);
      p.modal = p.modal || entry.modal;
      p.forceMerge = p.forceMerge || entry.forceMerge;
      return;
    }
    this.pending.push(entry);
  }

  onModalClosed() {
    const until = Date.now() + 15000;
    for (const p of this.pending) {
      if (p.modal) {
        p.modal = false;
        p.until = until;
      }
    }
  }

  checkPending() {
    if (!this.pending.length) return;
    const tp = this.tasksPlugin();
    if (!tp || !tp.cache) return;
    const tasks = tp.cache.getTasks();
    const now = Date.now();
    const keep = [];
    for (const p of this.pending) {
      const cur = this.findCurrent(tasks, p);
      if (cur && cur.originalMarkdown !== p.before.originalMarkdown) {
        void this.logChange(p.before, cur, p.forceMerge);
        continue;
      }
      if (p.until > now) keep.push(p);
    }
    this.pending = keep;
  }

  findCurrent(tasks, p) {
    if (p.blockLink) return tasks.find((x) => x.path === p.path && (x.blockLink || '').trim() === p.blockLink) || null;
    const cur = tasks.find((x) => x.path === p.path && x.taskLocation.lineNumber === p.lineNumber);
    if (!cur) return null;
    const a = p.before.createdDate;
    const same = (a && cur.createdDate && cur.createdDate.isSame(a, 'day'))
      || plainTitle(coreText(cur.description)) === plainTitle(coreText(p.before.description));
    return same ? cur : null;
  }

  logChange(before, after, forceMerge) {
    this.logQueue = this.logQueue
      .then(() => this.doLogChange(before, after, forceMerge))
      .catch((e) => console.warn('[Tasks Command Center] history', e));
    return this.logQueue;
  }

  async doLogChange(before, after, forceMerge) {
    const key = after.path + '|' + ((after.blockLink || '').trim() || 'L' + after.taskLocation.lineNumber);
    const now = Date.now();
    for (const [k, v] of this.recent) if (now - v.at > C.mergeMs * 5) this.recent.delete(k);
    const r = this.recent.get(key);
    if (r && (forceMerge || now - r.at < C.mergeMs)) {
      const text = await this.describe(r.baseline, after);
      const content = text ? noteText(text, C.source, r.stamp) : null;
      if (await this.replaceNote(after, r.content, content)) {
        if (content) this.recent.set(key, { baseline: r.baseline, content, stamp: r.stamp, at: now });
        else this.recent.delete(key);
        return;
      }
    }
    const text = await this.describe(before, after);
    if (!text) return;
    const stamp = this.stamp();
    const content = noteText(text, C.source, stamp);
    if (await this.insertNote(after, content)) this.recent.set(key, { baseline: before, content, stamp, at: now });
  }

  // Change from a to b as a short text, several parts joined by " · "; empty if nothing relevant changed.
  async describe(a, b) {
    const parts = [];
    const prio = (p) => (PRIO[p] ? t('prio.' + PRIO[p][0]) : p);
    if (a.status.symbol !== b.status.symbol) parts.push(t('w.status', { from: a.status.name, to: b.status.name }));
    if (a.priority !== b.priority) parts.push(t('w.priority', { from: prio(a.priority), to: prio(b.priority) }));
    for (const [field, sym] of [['dueDate', '📅'], ['scheduledDate', '⏳'], ['startDate', '🛫']]) {
      const x = fmtDate(a[field]);
      const y = fmtDate(b[field]);
      if (x === y) continue;
      if (!x) parts.push(sym + ' ' + t('w.new') + ' ' + y);
      else if (!y) parts.push(sym + ' ' + t('w.removed') + ' (' + x + ')');
      else parts.push(sym + ' ' + x + ' → ' + y);
    }
    parts.push(...ownerChanges(a.description, b.description));
    const ta = (C.tag.exec(a.description || '') || [])[0] || '';
    const tb = (C.tag.exec(b.description || '') || [])[0] || '';
    if (ta !== tb) {
      const names = {};
      for (const p of await this.projects()) names[p.tag] = p.name;
      parts.push(t('w.project', { from: names[ta] || ta, to: names[tb] || tb }));
    }
    const da = deadlineOf(a.description);
    const db = deadlineOf(b.description);
    if (da !== db) parts.push(C.deadline + ' ' + (db ? quote(db) : t('w.removed')));
    const ca = coreText(a.description);
    const cb = coreText(b.description);
    if (ca !== cb) parts.push(t('w.text') + ' ' + quote(shorten(plainTitle(cb), 80)));
    return parts.join(' · ');
  }

  snapshot() {
    const m = new Map();
    for (const x of this.tasksOf(this.tasksPlugin())) {
      m.set(x.path + '\u0000' + x.description, { type: x.status.type, symbol: x.status.symbol, name: x.status.name });
    }
    return m;
  }

  onTasksUpdated() {
    this.checkPending();
    const prev = this.statusSnap;
    this.statusSnap = this.snapshot();
    if (!this.settings.askResultOnDone) return;
    if (!prev || !this.actionAt || Date.now() - this.actionAt > 10000) return;
    const done = [];
    for (const x of this.tasksOf(this.tasksPlugin())) {
      const before = prev.get(x.path + '\u0000' + x.description);
      if (x.status.type === 'DONE' && before && before.type !== 'DONE') done.push({ task: x, before });
    }
    if (!done.length || done.length > 3) return;
    this.actionAt = 0;
    void this.askResults(done);
  }

  async askResults(items) {
    for (const { task, before } of items) {
      const r = await this.ask({
        title: t('result.title'), task: plainTitle(task.description), label: t('result.label'),
        placeholder: t('result.placeholder'), ok: t('result.save'), skip: t('result.skip'), cancel: t('modal.cancel'),
      });
      if (r.action === 'ok') await this.addNoteToFile(task, r.text, t('w.result'));
      else if (r.action === 'cancel') await this.undoDone(task, before);
    }
  }

  // Takes the completion back: old status, no ✅ date. Everything else in the line stays.
  async undoDone(task, before) {
    const symbol = before && typeof before.symbol === 'string' ? before.symbol : ' ';
    const res = await this.change(null, task, (cur) => cur.originalMarkdown
      .replace(/^(\s*(?:[-*+]|\d+[.)]) \[)[^\]](\] )/, '$1' + symbol + '$2')
      .replace(/ ✅ \d{4}-\d{2}-\d{2}/u, ''), { mode: 'undo' });
    if (res) new Notice(t('notice.undone', { status: (before && before.name) || t('status.todo') }));
  }

  async cyclePriority(li, task, el) {
    const res = await this.change(li, task, (cur) =>
      this.withChanges(cur, { priority: PRIO_NEXT[cur.priority] || '3' }).toFileLineString());
    if (!res) return;
    const next = res.task ? PRIO_NEXT[res.task.priority] || '3' : null;
    if (next && PRIO[next]) {
      el.setAttribute('data-task-priority', PRIO[next][0]);
      li.setAttribute('data-task-priority', PRIO[next][0]);
      const inner = el.querySelector('span') || el;
      inner.textContent = PRIO[next][1];
    }
  }

  async removePerson(li, task, name) {
    await this.change(li, task, (cur) => {
      const d = removeOwner(cur.description, name);
      return d == null ? null : this.withChanges(cur, { description: d }).toFileLineString();
    });
  }

  async choosePerson(li, task) {
    const tag = (task.tags || []).find((x) => x.startsWith(C.prefix)) || (C.tag.exec(task.description || '') || [])[0] || '';
    const projects = await this.projects();
    const project = tag ? (projects.find((p) => p.tag === tag) || {}).name : null;
    const current = new Set(ownersOf(task.description));
    const people = (await this.people(tag, project)).filter((p) => !current.has(p.name));
    new PersonModal(this.app, people, project, (name) => void this.change(li, task, (cur) => {
      const d = addOwner(cur.description, name);
      return d == null ? null : this.withChanges(cur, { description: d }).toFileLineString();
    })).open();
  }

  withChanges(task, changes) {
    return new task.constructor(Object.assign({}, task, changes));
  }

  // Changes exactly the line of the task in its file. If the line no longer matches, nothing is written.
  async change(li, task, makeLine, opts) {
    const path = task.taskLocation ? task.taskLocation.path : task.path;
    const file = this.app.vault.getFileByPath(path);
    if (!file) {
      new Notice(t('notice.fileNotFound', { path }));
      return null;
    }
    const known = [this.lastLine.get(li), task.originalMarkdown].filter(Boolean);
    const T = task.constructor;
    let found = false;
    let result = null;
    await this.app.vault.process(file, (data) => {
      const eol = data.includes('\r\n') ? '\r\n' : '\n';
      const lines = data.split(eol);
      let i = task.taskLocation ? task.taskLocation.lineNumber : -1;
      if (!(i >= 0 && known.includes(lines[i]))) {
        const hits = [];
        lines.forEach((l, k) => { if (known.includes(l)) hits.push(k); });
        if (hits.length !== 1) return data;
        i = hits[0];
      }
      found = true;
      const cur = (typeof T.fromLine === 'function'
        && T.fromLine({ line: lines[i], taskLocation: task.taskLocation, fallbackDate: null })) || task;
      const next = makeLine(cur);
      if (!next || next === lines[i]) return data;
      this.expect(cur, (opts && opts.mode) || null, i);
      lines[i] = next;
      result = { line: next, task: cur };
      return lines.join(eol);
    });
    if (!found) new Notice(t('notice.changed'));
    if (result && li) this.lastLine.set(li, result.line);
    return result;
  }

  /* --- Data from the vault --- */

  // Project notes: [{ name, tag, path, group }]. Cached for 15 seconds.
  async projectEntries() {
    if (this.projectCache && Date.now() - this.projectCache.at < 15000) return this.projectCache.list;
    const s = this.settings;
    const folder = folderPrefix(s.projectsFolder);
    const closed = splitList(s.closedValues).map((x) => x.toLowerCase());
    const prop = String(s.projectProperty || '').trim();
    const value = String(s.projectValue || '').trim();
    const statusProp = String(s.statusProperty || '').trim();
    const tagProp = String(s.tagProperty || '').trim();
    const list = [];
    for (const f of this.app.vault.getMarkdownFiles()) {
      if (folder && !f.path.startsWith(folder)) continue;
      const fm = (this.app.metadataCache.getFileCache(f) || {}).frontmatter;
      if (prop) {
        if (!fm || !asList(fm[prop]).some((v) => String(v) === value)) continue;
      } else if (!folder) continue;
      if (fm && statusProp && closed.includes(String(fm[statusProp] ?? '').toLowerCase())) continue;
      let tag = '';
      if (tagProp && fm && fm[tagProp] != null && String(fm[tagProp]).trim()) {
        tag = String(fm[tagProp]).trim();
        if (!tag.startsWith('#')) tag = '#' + tag;
      }
      if (!tag && C.markerRe) {
        const m = C.markerRe.exec(await this.app.vault.cachedRead(f));
        if (m) tag = m[1];
      }
      if (!tag) continue;
      let group = '';
      if (folder) {
        const rest = f.path.slice(folder.length);
        const cut = rest.indexOf('/');
        group = cut < 0 ? '' : rest.slice(0, cut);
      }
      list.push({ name: f.basename, tag, path: f.path, group });
    }
    this.projectCache = { at: Date.now(), list };
    return list;
  }

  // Projects for the pickers, sorted by name, plus "no project".
  async projects() {
    const list = (await this.projectEntries()).map((p) => ({ name: p.name, tag: p.tag }));
    list.sort((a, b) => a.name.localeCompare(b.name, C.lang));
    list.push({ name: t('label.noProject'), tag: '' });
    return list;
  }

  mayAffectProjects(file) {
    const folder = folderPrefix(this.settings.projectsFolder);
    if (folder) return file.path.startsWith(folder);
    const prop = String(this.settings.projectProperty || '').trim();
    const fm = (this.app.metadataCache.getFileCache(file) || {}).frontmatter;
    if (prop && fm && fm[prop] != null) return true;
    return !!(this.projectCache && this.projectCache.list.some((p) => p.path === file.path));
  }

  // Groups and projects of the dashboard in display order.
  async dashboardModel() {
    const s = this.settings;
    const grouped = !!folderPrefix(s.projectsFolder);
    const groupOrder = splitList(s.groupOrder);
    const projectOrder = splitList(s.projectOrder);
    const rank = (order, name) => {
      const i = order.indexOf(name);
      return i < 0 ? Number.MAX_SAFE_INTEGER : i;
    };
    const byGroup = new Map();
    for (const p of await this.projectEntries()) {
      const key = grouped ? p.group : '';
      if (!byGroup.has(key)) byGroup.set(key, []);
      byGroup.get(key).push(p);
    }
    const keys = Array.from(byGroup.keys()).sort((a, b) => (Number(a === '') - Number(b === ''))
      || (rank(groupOrder, a) - rank(groupOrder, b)) || a.localeCompare(b, C.lang));
    const groups = [];
    const tags = [];
    for (const key of keys) {
      const projects = byGroup.get(key).map((p) => ({ name: p.name, path: p.path, tag: p.tag, umbrella: !!key && p.name === key }));
      projects.sort((a, b) => (Number(a.umbrella) - Number(b.umbrella))
        || (rank(projectOrder, a.name) - rank(projectOrder, b.name)) || a.name.localeCompare(b.name, C.lang));
      for (const p of projects) if (!tags.includes(p.tag)) tags.push(p.tag);
      groups.push({ name: grouped ? key || t('dash.ungrouped') : '', projects });
    }
    return { groups, tags };
  }

  async people(tag, project) {
    const md = this.app.metadataCache;
    const files = this.app.vault.getMarkdownFiles();
    const folder = folderPrefix(this.settings.peopleFolder);
    const map = new Map();
    for (const f of files) {
      const fm = (md.getFileCache(f) || {}).frontmatter || {};
      if (folder) {
        if (!f.path.startsWith(folder) || (fm.type && fm.type !== 'person')) continue;
      } else if (fm.type !== 'person') continue;
      map.set(f.basename, {
        name: f.basename,
        org: linkTarget(fm.org) || '',
        inProject: !!project && asList(fm.projects).some((v) => linkTarget(v) === project),
      });
    }
    if (project) {
      const mark = (n) => {
        const p = map.get(n);
        if (p) p.inProject = true;
      };
      for (const f of files) {
        const fm = (md.getFileCache(f) || {}).frontmatter;
        if (!fm || !fm.attendees || !asList(fm.projects).some((v) => linkTarget(v) === project)) continue;
        asList(fm.attendees).forEach((a) => mark(linkTarget(a)));
      }
      for (const x of this.tasksOf(this.tasksPlugin())) {
        if ((x.tags || []).includes(tag)) ownersOf(x.description).forEach(mark);
      }
    }
    return Array.from(map.values());
  }

  /* --- Editor --- */

  taskLines(editor) {
    const a = editor.getCursor('from').line;
    const b = editor.getCursor('to').line;
    const out = [];
    for (let i = a; i <= b; i++) if (TASK_LINE.test(editor.getLine(i))) out.push(i);
    return out;
  }

  linesForMenu(editor) {
    if (editor.getCursor('from').line !== editor.getCursor('to').line) return this.taskLines(editor);
    const xy = this.lastMenu;
    const cm = editor.cm;
    if (xy && Date.now() - xy.t < 1500 && cm && typeof cm.posAtCoords === 'function') {
      const pos = cm.posAtCoords({ x: xy.x, y: xy.y });
      if (pos != null) {
        const line = editor.offsetToPos(pos).line;
        return TASK_LINE.test(editor.getLine(line)) ? [line] : [];
      }
    }
    return this.taskLines(editor);
  }

  async chooseProjectInEditor(editor, lines, file) {
    const items = await this.projects();
    const current = (C.tag.exec(editor.getLine(lines[0])) || [])[0] || '';
    const path = file ? file.path : (this.app.workspace.getActiveFile() || {}).path;
    new ProjectModal(this.app, items, current, (p) => {
      const changes = [];
      for (const i of lines) {
        const old = editor.getLine(i);
        const next = setTagInLine(old, p.tag);
        if (next !== old) changes.push({ from: { line: i, ch: 0 }, to: { line: i, ch: old.length }, text: next });
      }
      if (!changes.length) return;
      const all = this.tasksOf(this.tasksPlugin());
      for (const c of changes) {
        const x = all.find((y) => y.path === path && y.taskLocation.lineNumber === c.from.line);
        if (x) this.expect(x, null, c.from.line);
      }
      editor.transaction({ changes });
    }).open();
  }

  /* --- Tasks edit dialog --- */

  onModal(container, attempt) {
    const form = container.querySelector('form.tasks-modal');
    if (!form) {
      if (attempt < 10) window.setTimeout(() => this.onModal(container, attempt + 1), 50);
      return;
    }
    if (form.dataset.tcc) return;
    form.dataset.tcc = '1';
    const ta = form.querySelector('textarea#description');
    const descSection = form.querySelector('.tasks-modal-description-section');
    if (!ta || !descSection) return;
    const section = createEl('section', { cls: 'tasks-modal-tcc-project' });
    section.createEl('label', { text: t('label.project'), attr: { for: 'tcc-project' } });
    const sel = section.createEl('select', { cls: 'dropdown', attr: { id: 'tcc-project' } });
    descSection.after(section);
    void this.projects().then((items) => {
      for (const p of items) sel.createEl('option', { text: p.name, value: p.tag });
      const sync = () => {
        const tag = (C.tag.exec(ta.value) || [])[0] || '';
        if (tag && !Array.from(sel.options).some((o) => o.value === tag)) sel.createEl('option', { text: tag, value: tag });
        sel.value = tag;
      };
      sync();
      ta.addEventListener('input', sync);
      sel.addEventListener('change', () => {
        ta.value = setTagInDescription(ta.value, sel.value);
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
  }
};
