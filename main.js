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
  Component, ItemView, Keymap, MarkdownRenderChild, MarkdownRenderer, Menu, Modal, Notice, Platform,
  PluginSettingTab, SuggestModal, debounce, getLanguage, moment, requestUrl, setIcon, setTooltip,
} = obsidian;

const TASKS_ID = 'obsidian-tasks-plugin';
const TESTED_TASKS_MAJOR = 8;
// The newest Tasks version this release was checked with (read by the daily maintenance check as well).
const TESTED_TASKS_VERSION = '8.7.0';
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
  linkMarker: '🔗',
  excel: {},
  excelLogo: '',
  excelLatest: false,
  excelAuto: true,
  excelAutoApply: false,
  excelOutlook: true,
  excelInvite: false,
  excelSourceLabel: '📊 Excel',
  newTaskHeading: '## Tasks',
  numberMarker: '',
  counterFile: '',
  todoClientId: '',
  todoTenant: 'organizations',
  todoLists: {},
  todoSince: '',
  todoDryRun: true,
  todoInterval: 5,
  todoSourceLabel: '☑️ To Do',
  todoLegacyState: '',
  calendarSourceLabel: '📆 Outlook',
  pomodoroMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  pomodoroRounds: 4,
  timerSound: true,
  noProjectPrefix: '',
  lastCaptureProject: '',
  lastView: 'list',
  savedViews: [],
  exportFolder: '',
  reportFolder: '',
  lastReportOutput: '',
  excelProtect: true,
  googleClientId: '',
  googleClientSecret: '',
  googleCalendar: 'primary',
  googleSourceLabel: '📆 Google',
  lists: {},
  listsInterval: 5,
  listsSourceLabel: '📋 Lists',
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
    'set.intro.name': "Tasks Command Center",
    'set.intro.desc': "Turns Tasks into a command center for your projects and meetings: dashboard, owners, history, comments, Microsoft To Do and Excel.",
    'set.intro.thanks': "Built on the wonderful Tasks plugin by Clare Macrae, Ilyas Landikov and Martin Schenck. Without their work this would not exist. Thank you!",
    'set.intro.f.view': "One view",
    'set.intro.f.view.desc': "List, timeline, calendar, agenda, kanban, heatmap and time",
    'set.intro.f.filters': "Filters",
    'set.intro.f.filters.desc': "Project, people, number, priority and date",
    'set.intro.f.owners': "Owners",
    'set.intro.f.owners.desc': "Add and remove people with one click",
    'set.intro.f.history': "History",
    'set.intro.f.history.desc': "Every change and comment under the task",
    'set.intro.f.time': "Pomodoro and time",
    'set.intro.f.time.desc': "A timer per task, with statistics",
    'set.intro.f.quick': "Quick menu and capture",
    'set.intro.f.quick.desc': "Right-click any task; capture one in a single line",
    'set.intro.f.links': "Links to your tools",
    'set.intro.f.links.desc': "Jira, Azure DevOps or GitHub right in the task",
    'set.intro.f.excel': "Excel per project",
    'set.intro.f.excel.desc': "For team and customer; their changes come back",
    'set.intro.f.todo': "Microsoft To Do",
    'set.intro.f.todo.desc': "Your own tasks in To Do, in both directions",
    'set.intro.f.outlook': "Outlook events",
    'set.intro.f.outlook.desc': "From a task or asked for in Excel",
    'set.intro.guide': "Guide with pictures",
    'set.intro.news': "What’s new in {version}",
    'set.intro.tasks': "Tasks on GitHub",
    'set.intro.docs': "Tasks documentation",
    'set.intro.sponsor': "Support Tasks",
    'set.intro.repo': "Tasks Command Center: help, ideas and bugs",
    'set.link.name': "Link marker",
    'set.link.desc': "Marks a link to an outside tool such as Jira or Azure DevOps in the task text, for example 🔗 [DevOps 4711](https://…). Empty turns the field off.",
    'label.link': "Link",
    'label.linkPlaceholder': "https://… (Jira, Azure DevOps, GitHub …)",
    'cmd.setLink': "Set link of task",
    'menu.setLink': "Set link…",
    'link.title': "Link to another tool",
    'link.label': "Paste the address. The label is filled in for Jira, Azure DevOps and GitHub; empty address removes the link.",
    'link.caption': "Label (optional)",
    'w.link': "Link",
    'set.h.excel': "Excel",
    'set.excel.desc': "One Excel file per project, for your team and your customer: all tasks of the project with a dashboard and charts. Changes made in Excel come back into your notes, after your confirmation or automatically (see below). Desktop only.",
    'set.excel.path.desc': "Path of the Excel file (.xlsx), for example in a folder synced with OneDrive or SharePoint. Empty: no Excel for this project.",
    'set.excel.logo.name': "Logo",
    'set.excel.logo.desc': "Image in your vault (PNG or JPG) shown at the top of the dashboard sheet, for example your company logo.",
    'set.excel.logoProject': "Logo for this project (optional, otherwise the logo above)",
    'set.excel.latest.name': "Column “Latest update”",
    'set.excel.latest.desc': "Adds the newest history entry of each task. Field changes (✏️, ☑️) are skipped. Check that your comments may be seen by the readers of the file.",
    'set.excel.auto.name': "Update the file automatically",
    'set.excel.auto.desc': "Writes the file again after tasks of the project changed, but only if nobody changed it since the last export. The first export is always started by you.",
    'set.excel.autoApply.name': "Take over changes from Excel and Lists automatically",
    'set.excel.autoApply.desc': "Without preview: changes, feedback and new rows go into your tasks as soon as the file was saved, each with a history line. If a task was changed in your notes as well, Excel wins. Off: a notice asks you to review the changes.",
    'set.excel.outlook.name': "Columns “Meeting” and “Outlook”",
    'set.excel.outlook.desc': "Readers of the file can ask for an Outlook event: “Yes” in the column Outlook creates it in your calendar at the time in the column Meeting (without time: all day; empty: on the due date). A new time moves the event. Needs the sign-in to Microsoft (section Microsoft To Do) and the permission Calendars.ReadWrite.",
    'set.excel.invite.name': "Invite the owners to these events",
    'set.excel.invite.desc': "Events asked for in Excel also invite the owners of the task (email from their person note); Outlook sends the invitations at once. The text of the event then leaves out your history. Off: the event is only in your calendar.",
    'excel.autoApplied': "{project}: {n} changes taken over from Excel.",
    'excel.modal.event': "Outlook: create event {when}",
    'excel.modal.eventMove': "Outlook: move event to {when}",
    'excel.noEventDate': "{task}: no date for the Outlook event. Enter it in the column Meeting or set a due date.",
    'excel.badEventDate': "{task}: “{text}” in the column Meeting is not a date, for example 15.12.2026 10:00.",
    'cal.fromExcel': "(asked for in Excel)",
    'cal.moved': "event moved to {when}",
    'cal.movedNotice': "Outlook event moved to {when}.",
    'x.col.meeting': "Meeting",
    'x.col.outlook': "Outlook",
    'x.outlook.yes': "Yes",
    'x.outlook.done': "created",
    'x.legendAuto': "Please change only Status, Owner, Priority, Due, Deadline, Link and Feedback. Add new items in the first empty row of the table, without a number. Changes are taken over into the task list automatically.",
    'x.legendOutlook': "Outlook “Yes” creates an event at the time in the column Meeting.",
    'x.info.review': "Every change is reviewed before it is taken over.",
    'x.info.auto': "Changes are taken over automatically as soon as the file is saved.",
    'x.info.outlook': "Outlook events: choose “Yes” in the column Outlook and write date and time into the column Meeting, for example 15.12.2026 10:00 or 15.12.2026 10:00-11:00 (without time: all day; empty: on the due date). The column then shows “created”; a new time in the column Meeting moves the event.",
    'set.excel.source.name': "Label of changes from Excel",
    'set.excel.source.desc': "Written after the timestamp of history lines for changes taken over from Excel.",
    'set.excel.heading.name': "Heading for new tasks",
    'set.excel.heading.desc': "New rows from Excel become tasks in the project note, under this heading.",
    'set.excel.number.name': "Number prefix marker",
    'set.excel.number.desc': "Optional: a line of the project note with this text and the prefix in backticks, for example Prefix for numbers: `K`. New tasks then get the next number (K139).",
    'set.excel.counter.name': "Number counter file",
    'set.excel.counter.desc': "Optional: note with lines “PREFIX NUMBER” that holds the last number per prefix. It is read and updated.",
    'set.excel.desktopOnly': "Excel files can only be written on the desktop.",
    'cmd.excelExport': "Excel: write project file",
    'cmd.excelImport': "Excel: take over changes from the project file",
    'cmd.excelAll': "Excel: check all project files",
    'excel.pick': "Choose a project with an Excel file",
    'excel.none': "No project has an Excel file yet. Set the path in the settings of Tasks Command Center.",
    'excel.written': "Excel written: {file} ({n} tasks).",
    'excel.notOurs': "{file} was not created by Tasks Command Center and is not overwritten. Choose another file name.",
    'excel.locked': "{file} is open in Excel on this computer. It is written as soon as you close it.",
    'excel.changed': "{project}: the Excel file has changes. Click to review them.",
    'excel.noChanges': "No changes in {file}.",
    'excel.missingFile': "File not found: {file}",
    'excel.failed': "Excel: {message}",
    'excel.applied': "{n} changes taken over from Excel.",
    'excel.modal.title': "Changes from Excel · {project}",
    'excel.modal.file': "{file}, saved {time}",
    'excel.modal.conflict': "also changed in your notes since the last export: {value}",
    'excel.modal.new': "New task",
    'excel.modal.newInfo': "Goes into {note}",
    'excel.modal.missing': "{n} rows are missing in Excel. They come back with the next export.",
    'excel.modal.notFound': "Not found in your notes: {ids}",
    'excel.modal.apply': "Take over ({n})",
    'excel.modal.empty': "Excel has no changes compared to the last export.",
    'excel.modal.feedback': "Feedback",
    'excel.modal.unmapped': "“{name}” has no person note and is written as [{name}].",
    'w.fromFile': "new from “{file}”",
    'w.feedback': "Feedback {text}",
    'x.sheet.overview': "Overview",
    'x.sheet.tasks': "Tasks",
    'x.sheet.metrics': "Metrics",
    'x.sheet.info': "Info",
    'x.title': "{project} · Open items",
    'x.tasksTitle': "{project} · Tasks",
    'x.subtitle': "As of {date} · {n} tasks, {open} open · created with Tasks Command Center",
    'x.legend': "Please change only Status, Owner, Priority, Due, Deadline, Link and Feedback. Add new items in the first empty row of the table, without a number. Every change is reviewed and taken over into the task list.",
    'x.col.nr': "No.",
    'x.col.task': "Task",
    'x.col.owner': "Owner",
    'x.col.status': "Status",
    'x.col.prio': "Priority",
    'x.col.due': "Due",
    'x.col.deadline': "Deadline (text)",
    'x.col.link': "Link",
    'x.col.created': "Created",
    'x.col.closed': "Closed on",
    'x.col.source': "Source",
    'x.col.latest': "Latest update",
    'x.col.feedback': "Feedback",
    'x.col.id': "ID",
    'x.kpi.open': "Open",
    'x.kpi.overdue': "Overdue",
    'x.kpi.due7': "Due in 7 days",
    'x.kpi.done30': "Done (30 days)",
    'x.kpi.age': "Avg. age open (days)",
    'x.ch.status': "Status of all tasks",
    'x.ch.owner': "Open tasks per person",
    'x.ch.flow': "New and done per week",
    'x.ch.backlog': "Open tasks at the end of each week",
    'x.ch.prio': "Open tasks by priority",
    'x.ch.age': "Age of open tasks",
    'x.s.overdue': "overdue",
    'x.s.ontrack': "on track",
    'x.s.new': "new",
    'x.s.done': "done",
    'x.s.open': "open",
    'x.age.1': "up to 7 days",
    'x.age.2': "8 to 30 days",
    'x.age.3': "31 to 90 days",
    'x.age.4': "over 90 days",
    'x.m.overview': "Overview",
    'x.m.status': "Status",
    'x.m.prio': "Priority (open)",
    'x.m.age': "Age of open tasks",
    'x.m.owner': "Open per person (top 12)",
    'x.m.person': "Person",
    'x.m.weeks': "Per week (last 12 weeks)",
    'x.m.week': "Week from",
    'x.metricsNote': "Calculated from the sheet Tasks; Excel updates the numbers and charts with every change.",
    'x.footer': "Created with Tasks Command Center for Obsidian · github.com/eszeem/tasks-command-center",
    'x.infoText': "This file is created from Obsidian with the plugin Tasks Command Center. The notes in Obsidian are the source; this file is a shared view of them.\nWhat you can change on the sheet Tasks: Status, Owner, Priority, Due, Deadline (text), Link and Feedback. Feedback is collected as a comment.\nNew items: write them into the first empty row of the table, without a number. They get a number when they are taken over.\n{review} After that the file is written again; changes to layout, other columns or other sheets are not kept.\nOwners: separate several names with commas. Status and priority have drop-down lists.\nPlugin and help: https://github.com/eszeem/tasks-command-center",
    'cmd.insertTimeline': "Insert timeline",
    'tl.prev': "Earlier",
    'tl.next': "Later",
    'tl.today': "Today",
    'tl.zoom.week': "Weeks",
    'tl.zoom.month': "Months",
    'tl.zoom.quarter': "Half year",
    'tl.byProject': "Projects",
    'tl.byPerson': "People",
    'tl.mine': "Only mine",
    'tl.done': "Show done",
    'tl.week': "W{n}",
    'tl.undatedBtn': "Without date",
    'tl.undatedTip': "Also show open tasks without a date, from their creation until today",
    'tl.start': "Start",
    'tl.scheduled': "Scheduled",
    'tl.empty': "No tasks with a date in this period.",
    'tl.undated': "{n} open tasks without a date are not shown.",
    'tl.hint': "Click a bar to edit · drag it to move the dates · drag its right edge to change the due date · Cmd/Ctrl-click or click the name to open the note.",
    'tl.hintMobile': "Tap a bar to edit, tap the name to open the note.",
    'set.excel.logoPick': "Choose a logo image (PNG or JPG)",
    'set.excel.logoNone': "– no own logo, use the general one –",
    'cmd.insertPlanner': "Insert planner",
    'pl.view.timeline': "Timeline",
    'pl.view.calendar': "Calendar",
    'pl.view.agenda': "Agenda",
    'pl.view.kanban': "Kanban",
    'pl.view.heatmap': "Heatmap",
    'pl.allProjects': "All projects",
    'pl.more': "+{n} more",
    'pl.days': "{n} days",
    'pl.since': "since {date}",
    'pl.tomorrow': "Tomorrow",
    'pl.agendaFoot': "{later} later, {none} without date.",
    'pl.byStatus': "Status",
    'pl.byPrio': "Priority",
    'pl.lanesNone': "No lanes",
    'pl.calHint': "Click a task to edit it · drag it to another day to change its date · Cmd/Ctrl-click opens the note.",
    'pl.calHintMobile': "Tap a task to edit it.",
    'pl.kanbanHint': "Drag a card into another column to change its status or priority · click to edit · Cmd/Ctrl-click opens the note.",
    'pl.heat.due': "Due",
    'pl.heat.done': "Done",
    'pl.heat.created': "Created",
    'pl.heatCount': "{n} tasks",
    'pl.less': "less",
    'pl.more2': "more",
    'set.todo.setup.name': "Setup",
    'set.todo.setup.summary': "How to connect Microsoft To Do (once, about 5 minutes)",
    'set.todo.setup.1': "Open the Entra admin center → App registrations → New registration. Name: Tasks Command Center; account type: your organization only (work account) or personal Microsoft accounts; no redirect URI.",
    'set.todo.setup.2': "Authentication → Settings: turn on “Allow public client flows” and save.",
    'set.todo.setup.3': "API permissions → Add a permission → Microsoft Graph → Delegated: Tasks.ReadWrite (User.Read is already there). Optional: Calendars.ReadWrite for Outlook events, Mail.ReadWrite for report drafts, Sites.ReadWrite.All and Sites.Manage.All for Microsoft Lists.",
    'set.todo.setup.4': "If your organization requires it: grant admin consent.",
    'set.todo.setup.5': "Copy the Application (client) ID and the Directory (tenant) ID into the two fields below.",
    'set.todo.setup.6': "Click Sign in, enter the code on the Microsoft page, then choose a To Do list for each project and run a dry run.",
    'set.todo.setup.link': "Open the Entra admin center",
    'cmd.outlook': "Create Outlook event for task",
    'menu.outlook': "Create Outlook event…",
    'cal.title': "Outlook event for this task",
    'cal.subject': "Subject",
    'cal.date': "Date",
    'cal.allDay': "All day",
    'cal.time': "Start",
    'cal.duration': "Duration",
    'cal.minutes': "{n} min",
    'cal.reminder': "Reminder",
    'cal.noReminder': "none",
    'cal.minutesBefore': "{n} min before",
    'cal.oneDay': "1 day before",
    'cal.teams': "Teams meeting",
    'cal.attendees': "Attendees",
    'cal.noEmail': "no e-mail in the person note",
    'cal.moreEmails': "More e-mail addresses, separated by commas",
    'cal.text': "Text",
    'cal.create': "Create event",
    'cal.createInvite': "Create event and invite {n}",
    'cal.inviteWarn': "Outlook sends the invitation to the attendees right away.",
    'cal.signIn': "Sign in to Microsoft first (settings of Tasks Command Center, Microsoft To Do).",
    'cal.failed': "Outlook: {message}. Does the app registration have the permission Calendars.ReadWrite?",
    'cal.history': "event on {when} created",
    'cal.invited': "invitation to {who}",
    'cal.done': "Outlook event on {when} created.",
    'cmd.openView': "Open Tasks Command Center",
    'view.settings': "Settings",
    'pl.view.list': "List",
    'pl.view.time': "Time",
    'cmd.pomodoro-start': "Start Pomodoro for task",
    'cmd.stopwatch-start': "Start time tracking for task",
    'cmd.timer-stop': "Stop timer and save time",
    'time.started': "Time tracking started: {task}",
    'time.startedPomodoro': "Pomodoro started: {task}",
    'time.recorded': "{n} saved for {task}.",
    'time.lost': "Task not found: {task}. {n} min were not saved.",
    'time.pomodoroDone': "Pomodoro done: {task}. Take a {n} minute break.",
    'time.breakDone': "Break is over. Ready for the next Pomodoro?",
    'time.break': "break",
    'time.stopSave': "Stop timer and save time",
    'time.cancel': "Discard timer",
    'time.openTask': "Open note",
    'time.r.week': "This week",
    'time.r.month': "This month",
    'time.r.d30': "Last 30 days",
    'time.r.all': "All",
    'time.total': "Time tracked",
    'time.pomodoros': "Pomodoros",
    'time.tasks': "Tasks",
    'time.perDay': "Per working day",
    'time.empty': "No time tracked in this period. Right-click a task to start a Pomodoro or time tracking.",
    'time.byProject': "Per project",
    'time.byTask': "Per task",
    'set.h.time': "Time tracking and quick capture",
    'set.time.pomodoro.name': "Pomodoro length (minutes)",
    'set.time.pomodoro.desc': "A finished Pomodoro adds “⏱ 25 min 🍅” to the history of the task.",
    'set.time.short.name': "Short break (minutes)",
    'set.time.short.desc': "After each Pomodoro.",
    'set.time.long.name': "Long break (minutes)",
    'set.time.long.desc': "After the number of Pomodoros below.",
    'set.time.rounds.name': "Pomodoros until the long break",
    'set.time.rounds.desc': "Usually 4.",
    'set.time.sound.name': "Sound",
    'set.time.sound.desc': "A short chime when a Pomodoro or a break ends.",
    'set.cap.prefix.name': "Number prefix without project",
    'set.cap.prefix.desc': "Optional: prefix for tasks captured without a project (they go into today’s daily note), for example P.",
    'qm.status': "Status",
    'qm.s.TODO': "Todo",
    'qm.s.IN_PROGRESS': "In progress",
    'qm.s.DONE': "Done",
    'qm.s.CANCELLED': "Cancelled",
    'qm.priority': "Priority",
    'qm.due': "Due",
    'qm.nextMonday': "Next Monday",
    'qm.inWeek': "In one week",
    'qm.noDue': "Remove due date",
    'qm.pomodoro': "Start Pomodoro",
    'qm.stopwatch': "Start time tracking",
    'qm.comment': "Comment…",
    'qm.person': "Assign person…",
    'qm.project': "Change project…",
    'cap.title': "Quick capture",
    'cap.placeholder': "e.g. @Anna check the master data tomorrow #acme !",
    'cap.help': "#project · @person = owner · date (today, tomorrow, friday, 15.12., week 51, in 3 days, next week) · ! for high priority · a link. Enter saves.",
    'cap.noProject': "No project (daily note)",
    'cap.me': "me",
    'cap.save': "Save task",
    'cap.done': "Task {nr} created.",
    'cap.failed': "The task could not be created.",
    'set.h.todo': "Microsoft To Do",
    'set.todo.desc': "Your own open tasks appear in Microsoft To Do, one list per project. Done, due date and star from To Do come back into your notes. Runs only on devices where you sign in.",
    'set.todo.client.name': "Application (client) ID",
    'set.todo.client.desc': "ID of your app registration in Microsoft Entra with the delegated permission Tasks.ReadWrite and public client flows allowed. See the README.",
    'set.todo.tenant.name': "Tenant",
    'set.todo.tenant.desc': "Tenant ID or domain of a work account, or “consumers” for a personal Microsoft account.",
    'set.todo.account': "Account",
    'set.todo.signedIn': "Signed in as {name} on this device.",
    'set.todo.signedOut': "Not signed in on this device.",
    'set.todo.signIn': "Sign in",
    'set.todo.signOut': "Sign out",
    'set.todo.dry.name': "Dry run",
    'set.todo.dry.desc': "Shows what a sync would change, without changing anything. Turn it off when the preview looks right.",
    'set.todo.since.name': "Tasks created from",
    'set.todo.since.desc': "Only your tasks created on or after this date (YYYY-MM-DD) go to To Do, plus tasks already linked. Use the command “Send task to To Do” for older ones.",
    'set.todo.interval.name': "Check To Do every … minutes",
    'set.todo.interval.desc': "Changes in your notes are sent within about half a minute.",
    'set.todo.lists': "List in To Do",
    'set.todo.noList': "not synced",
    'set.todo.listsHint': "Sign in to choose the lists.",
    'set.todo.source.name': "Label of changes from To Do",
    'set.todo.source.desc': "Written after the date of history lines for changes taken over from To Do.",
    'set.todo.syncNow': "Sync now",
    'set.todo.last': "Last sync {time}: {summary}",
    'cmd.todoSync': "To Do: sync now",
    'cmd.todoSend': "Send task to To Do",
    'todo.device.title': "Sign in to Microsoft",
    'todo.device.text': "Open the page below, enter the code and sign in. This window closes by itself.",
    'todo.device.copy': "Copy code and open page",
    'todo.device.done': "Signed in to Microsoft To Do as {name}.",
    'todo.device.failed': "Sign-in failed: {message}",
    'todo.noClient': "Enter the client ID of your app registration first.",
    'todo.failed': "To Do: {message}",
    'todo.summary': "{created} created, {updated} updated, {closed} completed in To Do, {pulled} taken over into notes, {conflicts} conflicts",
    'todo.dry.title': "To Do dry run",
    'todo.dry.text': "Nothing has been changed. This is what a sync would do:",
    'todo.dry.none': "Nothing to do: To Do and your notes agree.",
    'todo.act.create': "Create in “{list}”",
    'todo.act.update': "Update in To Do",
    'todo.act.adopt': "Link existing To Do entry",
    'todo.act.complete': "Complete in To Do",
    'todo.act.move': "Move to “{list}”",
    'todo.act.pull': "Take over into the note",
    'todo.act.conflict': "Conflict, nothing changed",
    'todo.act.forget': "Deleted in To Do, link removed",
    'todo.sent': "Task is now synced with To Do.",
    'todo.notMapped': "The project of this task has no To Do list.",
    'todo.noBlock': "The task needs a block ID (^abc) to be synced.",
    'todo.c.done': "done",
    'todo.c.reopened': "open again",
    'todo.c.title': "Title {text}",
    'todo.note.from': "from {source}",
    'todo.note.with': "With",
    'todo.note.until': "Until",
    'todo.note.status': "Status",
    'todo.note.link': "Link",
    'todo.note.history': "History",
    'todo.note.open': "Open in Obsidian",
    'pl.f.persons': "People",
    'pl.f.me': "me",
    'pl.f.keys': "Number",
    'pl.f.prio': "Priority",
    'pl.f.date.due': "Due",
    'pl.f.date.scheduled': "Scheduled",
    'pl.f.date.created': "Created",
    'pl.f.date.done': "Done",
    'pl.f.day': "on",
    'pl.f.range': "from–to",
    'pl.f.from': "from",
    'pl.f.to': "to",
    'pl.f.reset': "Reset filters",
    'pl.f.none': "Clear",
    'pl.f.search': "Search …",
    'pl.f.nothing': "Nothing found",
    'pl.f.allShown': "Select all {n} shown",
    'pl.noMatch': "No tasks match the filters.",
    'notice.settingsUnreadable': "Tasks Command Center: the settings file could not be read. Changed settings are not saved until you restart Obsidian, so that your file is not overwritten.",
    'pl.f.remove': "Remove this filter",
    'compat.render': "buttons in rendered tasks",
    'compat.cache': "task cache",
    'compat.line': "reading and writing task lines",
    'compat.api': "Tasks edit dialog (API)",
    'compat.dialog': "fields Project and Link in the edit dialog",
    'notice.compatOk': "Tasks was updated from {from} to {version}. Tasks Command Center checked the connection: everything works.",
    'notice.compatOkNow': "Connection to Tasks {version} checked: everything works.",
    'notice.compatFail': "Tasks {version}: these parts of Tasks Command Center do not work: {list}. Please look for an update of Tasks Command Center or report it on GitHub.",
    'set.status.selftest': "Self-test {time}: everything works.",
    'set.status.selftestFail': "Self-test {time}: not working: {list}.",
    'set.status.tested': "This version was checked with Tasks {tested}.",
    'set.status.check': "Check now",
    'cmd.checkTasks': "Check connection to Tasks",
    'pl.f.mode.day': "on",
    'pl.f.mode.range': "from–to",
    'pl.f.mode.overdue': "overdue",
    'pl.f.mode.today': "today",
    'pl.f.mode.thisweek': "this week",
    'pl.f.mode.next7': "next 7 days",
    'pl.f.mode.nextweek': "next week",
    'pl.f.mode.thismonth': "this month",
    'pl.f.queryShort': "Query",
    'pl.f.queryTitle': "Tasks query",
    'pl.f.queryLabel': "Extra lines in the Tasks query language, for example path includes Meetings or preset my_preset. They apply to every view.",
    'pl.f.queryClear': "No query",
    'pl.f.queryError': "The Tasks query is not valid: {message}",
    'pl.v.title': "Views",
    'pl.v.none': "No saved views yet.",
    'pl.v.save': "Save current view …",
    'pl.v.saveTitle': "Save view",
    'pl.v.saveLabel': "Name of the view (tab, project and all filters are saved)",
    'pl.v.useSuggestion': "Use the suggestion",
    'pl.v.saved': "View “{name}” saved.",
    'pl.v.delete': "Delete view",
    'pl.v.presets': "Tasks presets",
    'pl.v.all': "All tasks",
    'bulk.select': "Select",
    'bulk.count': "{n} selected",
    'bulk.all': "All shown",
    'bulk.none': "None",
    'bulk.done': "{n} tasks changed.",
    'bulk.pickDate': "Pick a date …",
    'bulk.addPerson': "Add person",
    'bulk.removePerson': "Remove person",
    'bulk.commentTitle': "Comment on {n} tasks",
    'jump.placeholder': "Number or text, for example K139",
    'cmd.openNumber': "Open task by number",
    'cmd.report': "Status report",
    'cmd.timeExport': "Export tracked time of a month",
    'cmd.listsSync': "Microsoft Lists: sync now",
    'cmd.google': "Create Google Calendar event for task",
    'menu.google': "Create Google Calendar event …",
    'rep.dialog': "Status report",
    'rep.title': "Status report {project} · week {week}/{year}",
    'rep.sub': "{from} – {to} · as of {today}",
    'rep.done': "Done",
    'rep.new': "New",
    'rep.overdue': "Overdue",
    'rep.progress': "In progress",
    'rep.next': "Due next week",
    'rep.cancelled': "Cancelled",
    'rep.nothing': "nothing",
    'rep.week': "Week",
    'rep.thisWeek': "This week",
    'rep.lastWeek': "Last week",
    'rep.weekN': "Week {week}",
    'rep.output': "Output",
    'rep.out.clipboard': "Copy (for mail, Teams or Word)",
    'rep.out.note': "As a note",
    'rep.out.mail': "As an Outlook draft",
    'rep.create': "Create",
    'rep.copied': "Status report copied. Paste it into a mail, a chat or a document.",
    'rep.failed': "Could not copy: {message}",
    'rep.drafted': "Draft created in Outlook; nothing was sent.",
    'rep.mailFailed': "Outlook draft: {message}. Does the app registration have the permission Mail.ReadWrite?",
    'te.button': "Export month",
    'te.dialog': "Export tracked time",
    'te.month': "Month",
    'te.where': "The Excel file is saved in {folder}.",
    'te.export': "Export",
    'te.empty': "No tracked time in this month.",
    'te.file': "Time {month}",
    'te.done': "Saved: {path} ({hours} h)",
    'te.title': "Tracked time · {month}",
    'te.sub': "{hours} hours in {n} entries · from the history of the tasks (⏱)",
    'te.date': "Date",
    'te.day': "Day",
    'te.sum': "Total",
    'te.entries': "All entries",
    'te.perTask': "Hours per task",
    'te.project': "Project",
    'te.nr': "No.",
    'te.task': "Task",
    'te.minutes': "Minutes",
    'te.hours': "Hours",
    'te.sheet.hours': "Hours",
    'te.sheet.entries': "Entries",
    'te.sheet.tasks': "Per task",
    'x.info.protect': "Protected: No., ID, Created, Closed on and Source, and the sheets Overview, Metrics and Info (sheet protection without password). Everything you may change stays open, also the empty rows for new items.",
    'set.excel.protect.name': "Protect what the team should not change",
    'set.excel.protect.desc': "Locks No., ID, Created, Closed on and Source and the sheets Overview, Metrics and Info (sheet protection without password). Status, owner, priority, dates, deadline, link, meeting, feedback and new rows stay open.",
    'set.h.google': "Google Calendar",
    'set.g.desc': "Create events for tasks in your Google Calendar: right-click a task → Create Google Calendar event. Optional.",
    'set.g.setup.name': "Setup",
    'set.g.setup.summary': "How to connect Google Calendar (once, about 5 minutes)",
    'set.g.setup.1': "Google Cloud console → create or pick a project → APIs & Services → Library → enable “Google Calendar API”.",
    'set.g.setup.2': "OAuth consent screen: user type Internal (Google Workspace) or External; for External add yourself as test user.",
    'set.g.setup.3': "Credentials → Create credentials → OAuth client ID → application type “Desktop app”.",
    'set.g.setup.4': "Copy the client ID and the client secret into the two fields below.",
    'set.g.setup.5': "Click Sign in: your browser opens, confirm the access; then choose the calendar.",
    'set.g.setup.link': "Open the Google Cloud console",
    'set.g.client.name': "Client ID",
    'set.g.client.desc': "Of your OAuth client of the type “Desktop app”.",
    'set.g.secret.name': "Client secret",
    'set.g.secret.desc': "Of the same OAuth client. For desktop apps Google does not treat it as confidential.",
    'set.g.account': "Account",
    'set.g.signedIn': "Signed in on this device.",
    'set.g.signedOut': "Not signed in on this device.",
    'set.g.calendar': "Calendar",
    'set.g.calendarHint': "Sign in to choose the calendar.",
    'set.g.loading': "Loading calendars …",
    'set.g.source.name': "Label of Google events",
    'set.g.source.desc': "Written after the timestamp of the history line when an event was created.",
    'g.title': "Google Calendar event for this task",
    'g.meet': "Google Meet",
    'g.inviteWarn': "Google sends the invitation to the attendees right away.",
    'g.desktopOnly': "The Google sign-in works on the desktop only.",
    'g.noClient': "Enter the client ID of your Google OAuth client first.",
    'g.browser': "Confirm the access in your browser.",
    'g.browserOk': "Done. You can close this window and go back to Obsidian.",
    'g.browserFail': "The sign-in did not work. Please try again in Obsidian.",
    'g.signedIn': "Signed in to Google Calendar.",
    'g.signIn': "Sign in to Google first (settings of Tasks Command Center, Google Calendar).",
    'g.failed': "Google Calendar: {message}",
    'g.done': "Google Calendar event on {when} created.",
    'set.h.lists': "Microsoft Lists",
    'set.li.desc': "One shared list per project in SharePoint or Teams, as an alternative to Excel: every task is an item, changes go both ways item by item, new items of the team become tasks. Needs the Microsoft sign-in (section Microsoft To Do) with the permissions Sites.ReadWrite.All and, to create lists, Sites.Manage.All.",
    'set.li.interval.name': "Check the lists every … minutes",
    'set.li.interval.desc': "Changes made in the lists come back after at most this time.",
    'set.li.source.name': "Label of changes from Lists",
    'set.li.source.desc': "Written after the timestamp of history lines for changes taken over from a list.",
    'set.li.path.desc': "Address of the SharePoint site and name of the list. Empty: no list for this project.",
    'set.li.create': "Create the list with its columns in this site",
    'li.created': "List “{list}” created.",
    'li.failed': "Microsoft Lists: {message}. Does the app registration have the permissions Sites.ReadWrite.All and Sites.Manage.All?",
    'li.synced': "{list}: {taken} changes taken over, {sent} items updated.",
    'li.last': "Last sync {time}: {taken} taken over, {sent} updated.",
    'set.h.exports': "Exports and reports",
    'set.exp.folder.name': "Folder for exports",
    'set.exp.folder.desc': "Where the time export is saved. Desktop: a folder on your computer (default Downloads); mobile: a folder in the vault.",
    'set.exp.reports.name': "Folder for status reports",
    'set.exp.reports.desc': "Folder in the vault for status reports saved as notes.",
    'li.stateUnreadable': "Microsoft Lists: the state file could not be read; nothing was synced, so that nothing is created twice. Restart Obsidian.",
    'li.notOurs': "the list “{list}” was not created by Tasks Command Center (no column TccId). Create a new list with the button in the settings",
    'li.noPrefix': "{list}: new items become tasks only in projects with a number prefix (line like “Prefix for numbers: `A`” in the project note).",
    'li.heldBack': "{list}: {n} items of tasks that left the project were not deleted, because that would be more than a third of the list. Please check the list.",
    'li.review': "{project}: the list has changes. Click to review them.",
    'li.errors': "{n} items could not be synced; details in the developer console.",
    'g.expired': "The Google sign-in has expired. Please sign in again in the settings.",
    'te.failed': "Time export: {message}",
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
    'set.intro.name': "Tasks Command Center",
    'set.intro.desc': "Macht aus Tasks eine Kommandozentrale für Projekte und Besprechungen: Dashboard, Verantwortliche, Verlauf, Kommentare, Microsoft To Do und Excel.",
    'set.intro.thanks': "Gebaut auf dem großartigen Plugin Tasks von Clare Macrae, Ilyas Landikov und Martin Schenck. Ohne ihre Arbeit gäbe es das hier nicht. Danke!",
    'set.intro.f.view': "Eine Ansicht",
    'set.intro.f.view.desc': "Liste, Zeitachse, Kalender, Agenda, Kanban, Heatmap und Zeit",
    'set.intro.f.filters': "Filter",
    'set.intro.f.filters.desc': "Projekt, Personen, Nummer, Priorität und Datum",
    'set.intro.f.owners': "Verantwortliche",
    'set.intro.f.owners.desc': "Personen mit einem Klick zuweisen und entfernen",
    'set.intro.f.history': "Verlauf",
    'set.intro.f.history.desc': "Jede Änderung und jeder Kommentar unter der Aufgabe",
    'set.intro.f.time': "Pomodoro und Zeit",
    'set.intro.f.time.desc': "Ein Timer je Aufgabe, mit Statistik",
    'set.intro.f.quick': "Schnellmenü und Schnellerfassung",
    'set.intro.f.quick.desc': "Rechtsklick auf jede Aufgabe; neue Aufgabe in einer Zeile",
    'set.intro.f.links': "Links zu deinen Tools",
    'set.intro.f.links.desc': "Jira, Azure DevOps oder GitHub direkt in der Aufgabe",
    'set.intro.f.excel': "Excel je Projekt",
    'set.intro.f.excel.desc': "Für Team und Kunde; ihre Änderungen kommen zurück",
    'set.intro.f.todo': "Microsoft To Do",
    'set.intro.f.todo.desc': "Deine eigenen Aufgaben in To Do, in beide Richtungen",
    'set.intro.f.outlook': "Outlook-Termine",
    'set.intro.f.outlook.desc': "Aus einer Aufgabe oder per Wunsch in Excel",
    'set.intro.guide': "Anleitung mit Bildern",
    'set.intro.news': "Neu in {version}",
    'set.intro.tasks': "Tasks auf GitHub",
    'set.intro.docs': "Tasks-Dokumentation",
    'set.intro.sponsor': "Tasks unterstützen",
    'set.intro.repo': "Tasks Command Center: Hilfe, Ideen und Fehler",
    'set.link.name': "Zeichen für externe Links",
    'set.link.desc': "Kennzeichnet in der Aufgabe einen Link zu einem anderen Werkzeug wie Jira oder Azure DevOps, z. B. 🔗 [DevOps 4711](https://…). Leer schaltet das Feld ab.",
    'label.link': "Link",
    'label.linkPlaceholder': "https://… (Jira, Azure DevOps, GitHub …)",
    'cmd.setLink': "Link der Aufgabe setzen",
    'menu.setLink': "Link setzen …",
    'link.title': "Link zu einem anderen Werkzeug",
    'link.label': "Adresse einfügen. Für Jira, Azure DevOps und GitHub wird die Beschriftung selbst ergänzt; leere Adresse entfernt den Link.",
    'link.caption': "Beschriftung (optional)",
    'w.link': "Link",
    'set.h.excel': "Excel",
    'set.excel.desc': "Eine Excel-Datei je Projekt, für Team und Kunde: alle Aufgaben des Projekts mit Dashboard und Diagrammen. Änderungen in Excel kommen zurück in die Notizen, nach deiner Bestätigung oder automatisch (siehe unten). Nur am Desktop.",
    'set.excel.path.desc': "Pfad der Excel-Datei (.xlsx), z. B. in einem Ordner, den OneDrive oder SharePoint abgleicht. Leer: kein Excel für dieses Projekt.",
    'set.excel.logo.name': "Logo",
    'set.excel.logo.desc': "Bild im Vault (PNG oder JPG), das oben im Dashboard erscheint, z. B. dein Firmenlogo.",
    'set.excel.logoProject': "Logo für dieses Projekt (optional, sonst das Logo oben)",
    'set.excel.latest.name': "Spalte „Letzter Stand“",
    'set.excel.latest.desc': "Zeigt den neuesten Verlaufseintrag jeder Aufgabe. Feldänderungen (✏️, ☑️) werden übersprungen. Prüfe, ob die Leser der Datei deine Kommentare sehen dürfen.",
    'set.excel.auto.name': "Datei automatisch aktualisieren",
    'set.excel.auto.desc': "Schreibt die Datei neu, wenn sich Aufgaben des Projekts geändert haben, aber nur, wenn seit dem letzten Export niemand die Datei geändert hat. Den ersten Export startest immer du.",
    'set.excel.autoApply.name': "Änderungen aus Excel und Lists automatisch übernehmen",
    'set.excel.autoApply.desc': "Ohne Vorschau: Änderungen, Rückmeldungen und neue Zeilen kommen in die Aufgaben, sobald die Datei gespeichert ist, jeweils mit Verlaufszeile. Wurde eine Aufgabe auch in den Notizen geändert, gilt Excel. Aus: ein Hinweis bittet dich, die Änderungen zu prüfen.",
    'set.excel.outlook.name': "Spalten „Termin“ und „Outlook“",
    'set.excel.outlook.desc': "Leser der Datei können einen Outlook-Termin anfordern: „Ja“ in der Spalte Outlook legt ihn in deinem Kalender zur Zeit in der Spalte Termin an (ohne Uhrzeit: ganztägig; leer: am Fälligkeitsdatum). Eine neue Zeit verschiebt den Termin. Braucht die Anmeldung bei Microsoft (Abschnitt Microsoft To Do) und die Berechtigung Calendars.ReadWrite.",
    'set.excel.invite.name': "Verantwortliche zu diesen Terminen einladen",
    'set.excel.invite.desc': "Termine aus Excel laden auch die Verantwortlichen der Aufgabe ein (E-Mail aus ihrer Personennotiz); Outlook verschickt die Einladungen sofort. Der Termintext lässt dann deinen Verlauf weg. Aus: der Termin steht nur in deinem Kalender.",
    'excel.autoApplied': "{project}: {n} Änderungen aus Excel übernommen.",
    'excel.modal.event': "Outlook: Termin {when} anlegen",
    'excel.modal.eventMove': "Outlook: Termin auf {when} verschieben",
    'excel.noEventDate': "{task}: Kein Datum für den Outlook-Termin. Bitte in der Spalte Termin eintragen oder ein Fälligkeitsdatum setzen.",
    'excel.badEventDate': "{task}: „{text}“ in der Spalte Termin ist kein Datum, z. B. 15.12.2026 10:00.",
    'cal.fromExcel': "(Wunsch aus Excel)",
    'cal.moved': "Termin auf {when} verschoben",
    'cal.movedNotice': "Outlook-Termin auf {when} verschoben.",
    'x.col.meeting': "Termin",
    'x.col.outlook': "Outlook",
    'x.outlook.yes': "Ja",
    'x.outlook.done': "angelegt",
    'x.legendAuto': "Bitte nur Status, Verantwortlich, Priorität, Fällig, Bis, Link und Rückmeldung ändern. Neue Punkte in die erste freie Zeile der Tabelle schreiben, ohne Nr. Änderungen werden automatisch in die Aufgabenliste übernommen.",
    'x.legendOutlook': "„Ja“ in der Spalte Outlook legt einen Termin zur Zeit in der Spalte Termin an.",
    'x.info.review': "Jede Änderung wird vor dem Übernehmen geprüft.",
    'x.info.auto': "Änderungen werden automatisch übernommen, sobald die Datei gespeichert ist.",
    'x.info.outlook': "Outlook-Termine: in der Spalte Outlook „Ja“ wählen und Datum und Uhrzeit in die Spalte Termin schreiben, z. B. 15.12.2026 10:00 oder 15.12.2026 10:00-11:00 (ohne Uhrzeit: ganztägig; leer: am Fälligkeitsdatum). Danach steht dort „angelegt“; eine neue Zeit in der Spalte Termin verschiebt den Termin.",
    'set.excel.source.name': "Kennung von Änderungen aus Excel",
    'set.excel.source.desc': "Steht hinter dem Zeitstempel der Verlaufszeilen für Änderungen aus Excel.",
    'set.excel.heading.name': "Überschrift für neue Aufgaben",
    'set.excel.heading.desc': "Neue Zeilen aus Excel werden Aufgaben in der Projektnotiz, unter dieser Überschrift.",
    'set.excel.number.name': "Kennzeichen des Nummernkürzels",
    'set.excel.number.desc': "Optional: eine Zeile der Projektnotiz mit diesem Text und dem Kürzel in Backticks, z. B. Kürzel für Nummern: `K`. Neue Aufgaben bekommen dann die nächste Nummer (K139).",
    'set.excel.counter.name': "Datei mit dem Nummernzähler",
    'set.excel.counter.desc': "Optional: Notiz mit Zeilen „KÜRZEL NUMMER“, die die zuletzt vergebene Nummer je Kürzel hält. Sie wird gelesen und fortgeschrieben.",
    'set.excel.desktopOnly': "Excel-Dateien lassen sich nur am Desktop schreiben.",
    'cmd.excelExport': "Excel: Projektdatei schreiben",
    'cmd.excelImport': "Excel: Änderungen aus der Projektdatei übernehmen",
    'cmd.excelAll': "Excel: alle Projektdateien prüfen",
    'excel.pick': "Projekt mit Excel-Datei wählen",
    'excel.none': "Noch kein Projekt hat eine Excel-Datei. Den Pfad in den Einstellungen von Tasks Command Center eintragen.",
    'excel.written': "Excel geschrieben: {file} ({n} Aufgaben).",
    'excel.notOurs': "{file} stammt nicht von Tasks Command Center und wird nicht überschrieben. Bitte einen anderen Dateinamen wählen.",
    'excel.locked': "{file} ist auf diesem Rechner in Excel geöffnet. Sie wird geschrieben, sobald du sie schließt.",
    'excel.changed': "{project}: In der Excel-Datei gibt es Änderungen. Zum Prüfen klicken.",
    'excel.noChanges': "Keine Änderungen in {file}.",
    'excel.missingFile': "Datei nicht gefunden: {file}",
    'excel.failed': "Excel: {message}",
    'excel.applied': "{n} Änderungen aus Excel übernommen.",
    'excel.modal.title': "Änderungen aus Excel · {project}",
    'excel.modal.file': "{file}, gespeichert {time}",
    'excel.modal.conflict': "seit dem letzten Export auch in den Notizen geändert: {value}",
    'excel.modal.new': "Neue Aufgabe",
    'excel.modal.newInfo': "Kommt nach {note}",
    'excel.modal.missing': "{n} Zeilen fehlen in Excel. Sie kommen mit dem nächsten Export zurück.",
    'excel.modal.notFound': "In den Notizen nicht gefunden: {ids}",
    'excel.modal.apply': "Übernehmen ({n})",
    'excel.modal.empty': "Excel hat gegenüber dem letzten Export keine Änderungen.",
    'excel.modal.feedback': "Rückmeldung",
    'excel.modal.unmapped': "„{name}“ hat keine Personennotiz und wird als [{name}] eingetragen.",
    'w.fromFile': "neu aus „{file}“",
    'w.feedback': "Rückmeldung {text}",
    'x.sheet.overview': "Übersicht",
    'x.sheet.tasks': "Aufgaben",
    'x.sheet.metrics': "Kennzahlen",
    'x.sheet.info': "Info",
    'x.title': "{project} · Offene Punkte",
    'x.tasksTitle': "{project} · Aufgaben",
    'x.subtitle': "Stand {date} · {n} Aufgaben, davon {open} offen · erstellt mit Tasks Command Center",
    'x.legend': "Bitte nur Status, Verantwortlich, Priorität, Fällig, Bis, Link und Rückmeldung ändern. Neue Punkte in die erste freie Zeile der Tabelle schreiben, ohne Nr. Jede Änderung wird geprüft und in die Aufgabenliste übernommen.",
    'x.col.nr': "Nr.",
    'x.col.task': "Aufgabe",
    'x.col.owner': "Verantwortlich",
    'x.col.status': "Status",
    'x.col.prio': "Priorität",
    'x.col.due': "Fällig",
    'x.col.deadline': "Bis (Freitext)",
    'x.col.link': "Link",
    'x.col.created': "Angelegt",
    'x.col.closed': "Erledigt am",
    'x.col.source': "Quelle",
    'x.col.latest': "Letzter Stand",
    'x.col.feedback': "Rückmeldung",
    'x.col.id': "ID",
    'x.kpi.open': "Offen",
    'x.kpi.overdue': "Überfällig",
    'x.kpi.due7': "Fällig in 7 Tagen",
    'x.kpi.done30': "Erledigt (30 Tage)",
    'x.kpi.age': "Ø Alter offen (Tage)",
    'x.ch.status': "Status aller Aufgaben",
    'x.ch.owner': "Offene Aufgaben je Person",
    'x.ch.flow': "Neu und erledigt je Woche",
    'x.ch.backlog': "Offener Bestand am Wochenende",
    'x.ch.prio': "Offene Aufgaben nach Priorität",
    'x.ch.age': "Alter offener Aufgaben",
    'x.s.overdue': "überfällig",
    'x.s.ontrack': "im Plan",
    'x.s.new': "neu",
    'x.s.done': "erledigt",
    'x.s.open': "offen",
    'x.age.1': "bis 7 Tage",
    'x.age.2': "8 bis 30 Tage",
    'x.age.3': "31 bis 90 Tage",
    'x.age.4': "über 90 Tage",
    'x.m.overview': "Überblick",
    'x.m.status': "Status",
    'x.m.prio': "Priorität (offen)",
    'x.m.age': "Alter offener Aufgaben",
    'x.m.owner': "Offen je Person (Top 12)",
    'x.m.person': "Person",
    'x.m.weeks': "Je Woche (letzte 12 Wochen)",
    'x.m.week': "Woche ab",
    'x.metricsNote': "Berechnet aus dem Blatt Aufgaben; Excel aktualisiert Zahlen und Diagramme bei jeder Änderung.",
    'x.footer': "Erstellt mit Tasks Command Center für Obsidian · github.com/eszeem/tasks-command-center",
    'x.infoText': "Diese Datei wird mit dem Plugin Tasks Command Center aus Obsidian erstellt. Maßgeblich sind die Notizen in Obsidian; die Datei ist eine gemeinsame Sicht darauf.\nWas du im Blatt Aufgaben ändern kannst: Status, Verantwortlich, Priorität, Fällig, Bis (Freitext), Link und Rückmeldung. Rückmeldungen werden als Kommentar übernommen.\nNeue Punkte: in die erste freie Zeile der Tabelle schreiben, ohne Nr. Sie bekommen beim Übernehmen eine Nummer.\n{review} Danach wird die Datei neu geschrieben; Änderungen an Layout, anderen Spalten oder anderen Blättern bleiben nicht erhalten.\nVerantwortlich: mehrere Namen mit Komma trennen. Status und Priorität haben Auswahllisten.\nPlugin und Hilfe: https://github.com/eszeem/tasks-command-center",
    'cmd.insertTimeline': "Zeitachse einfügen",
    'tl.prev': "Früher",
    'tl.next': "Später",
    'tl.today': "Heute",
    'tl.zoom.week': "Wochen",
    'tl.zoom.month': "Monate",
    'tl.zoom.quarter': "Halbjahr",
    'tl.byProject': "Projekte",
    'tl.byPerson': "Personen",
    'tl.mine': "Nur meine",
    'tl.done': "Erledigte zeigen",
    'tl.week': "KW {n}",
    'tl.undatedBtn': "Ohne Termin",
    'tl.undatedTip': "Auch offene Aufgaben ohne Termin zeigen, vom Anlegen bis heute",
    'tl.start': "Beginn",
    'tl.scheduled': "Geplant",
    'tl.empty': "Keine Aufgaben mit Termin in diesem Zeitraum.",
    'tl.undated': "{n} offene Aufgaben ohne Termin sind nicht abgebildet.",
    'tl.hint': "Balken anklicken: bearbeiten · ziehen: Termine verschieben · rechten Rand ziehen: Fälligkeit ändern · Cmd/Strg-Klick oder Klick auf den Namen: Notiz öffnen.",
    'tl.hintMobile': "Balken antippen: bearbeiten, Namen antippen: Notiz öffnen.",
    'set.excel.logoPick': "Logo wählen (PNG oder JPG)",
    'set.excel.logoNone': "– kein eigenes Logo, das allgemeine verwenden –",
    'cmd.insertPlanner': "Planer einfügen",
    'pl.view.timeline': "Zeitachse",
    'pl.view.calendar': "Kalender",
    'pl.view.agenda': "Agenda",
    'pl.view.kanban': "Kanban",
    'pl.view.heatmap': "Heatmap",
    'pl.allProjects': "Alle Projekte",
    'pl.more': "+{n} weitere",
    'pl.days': "{n} Tage",
    'pl.since': "seit {date}",
    'pl.tomorrow': "Morgen",
    'pl.agendaFoot': "{later} später, {none} ohne Termin.",
    'pl.byStatus': "Status",
    'pl.byPrio': "Priorität",
    'pl.lanesNone': "Ohne Bahnen",
    'pl.calHint': "Aufgabe anklicken: bearbeiten · auf einen anderen Tag ziehen: Termin ändern · Cmd/Strg-Klick: Notiz öffnen.",
    'pl.calHintMobile': "Aufgabe antippen: bearbeiten.",
    'pl.kanbanHint': "Karte in eine andere Spalte ziehen: Status oder Priorität ändern · anklicken: bearbeiten · Cmd/Strg-Klick: Notiz öffnen.",
    'pl.heat.due': "Fällig",
    'pl.heat.done': "Erledigt",
    'pl.heat.created': "Angelegt",
    'pl.heatCount': "{n} Aufgaben",
    'pl.less': "weniger",
    'pl.more2': "mehr",
    'set.todo.setup.name': "Einrichtung",
    'set.todo.setup.summary': "So verbindest du Microsoft To Do (einmalig, etwa 5 Minuten)",
    'set.todo.setup.1': "Entra Admin Center öffnen → App-Registrierungen → Neue Registrierung. Name: Tasks Command Center; Kontotyp: nur deine Organisation (Geschäftskonto) oder private Microsoft-Konten; keine Umleitungs-URI.",
    'set.todo.setup.2': "Authentifizierung → Einstellungen: „Öffentliche Clientflows zulassen“ einschalten und speichern.",
    'set.todo.setup.3': "API-Berechtigungen → Berechtigung hinzufügen → Microsoft Graph → Delegiert: Tasks.ReadWrite (User.Read ist schon da). Optional: Calendars.ReadWrite für Outlook-Termine, Mail.ReadWrite für Berichtsentwürfe, Sites.ReadWrite.All und Sites.Manage.All für Microsoft Lists.",
    'set.todo.setup.4': "Falls deine Organisation es verlangt: Administratorzustimmung erteilen.",
    'set.todo.setup.5': "Anwendungs-ID (Client) und Verzeichnis-ID (Mandant) in die beiden Felder unten kopieren.",
    'set.todo.setup.6': "Auf Anmelden klicken, den Code auf der Microsoft-Seite eingeben, dann je Projekt eine To-Do-Liste wählen und einen Trockenlauf starten.",
    'set.todo.setup.link': "Entra Admin Center öffnen",
    'cmd.outlook': "Aufgabe als Outlook-Termin anlegen",
    'menu.outlook': "Als Outlook-Termin anlegen …",
    'cal.title': "Outlook-Termin zur Aufgabe",
    'cal.subject': "Betreff",
    'cal.date': "Datum",
    'cal.allDay': "Ganztägig",
    'cal.time': "Beginn",
    'cal.duration': "Dauer",
    'cal.minutes': "{n} Min.",
    'cal.reminder': "Erinnerung",
    'cal.noReminder': "keine",
    'cal.minutesBefore': "{n} Min. vorher",
    'cal.oneDay': "1 Tag vorher",
    'cal.teams': "Teams-Besprechung",
    'cal.attendees': "Teilnehmer",
    'cal.noEmail': "keine E-Mail in der Personennotiz",
    'cal.moreEmails': "Weitere E-Mail-Adressen, durch Komma getrennt",
    'cal.text': "Text",
    'cal.create': "Termin anlegen",
    'cal.createInvite': "Termin anlegen und {n} einladen",
    'cal.inviteWarn': "Outlook verschickt die Einladung sofort an die Teilnehmer.",
    'cal.signIn': "Zuerst bei Microsoft anmelden (Einstellungen von Tasks Command Center, Microsoft To Do).",
    'cal.failed': "Outlook: {message}. Hat die App-Registrierung die Berechtigung Calendars.ReadWrite?",
    'cal.history': "Termin am {when} angelegt",
    'cal.invited': "Einladung an {who}",
    'cal.done': "Outlook-Termin am {when} angelegt.",
    'cmd.openView': "Tasks Command Center öffnen",
    'view.settings': "Einstellungen",
    'pl.view.list': "Liste",
    'pl.view.time': "Zeit",
    'cmd.pomodoro-start': "Pomodoro für Aufgabe starten",
    'cmd.stopwatch-start': "Zeiterfassung für Aufgabe starten",
    'cmd.timer-stop': "Timer stoppen und Zeit speichern",
    'time.started': "Zeiterfassung läuft: {task}",
    'time.startedPomodoro': "Pomodoro läuft: {task}",
    'time.recorded': "{n} gespeichert für {task}.",
    'time.lost': "Aufgabe nicht gefunden: {task}. {n} Min. wurden nicht gespeichert.",
    'time.pomodoroDone': "Pomodoro geschafft: {task}. Jetzt {n} Minuten Pause.",
    'time.breakDone': "Pause vorbei. Bereit für den nächsten Pomodoro?",
    'time.break': "Pause",
    'time.stopSave': "Timer stoppen und Zeit speichern",
    'time.cancel': "Timer verwerfen",
    'time.openTask': "Notiz öffnen",
    'time.r.week': "Diese Woche",
    'time.r.month': "Dieser Monat",
    'time.r.d30': "Letzte 30 Tage",
    'time.r.all': "Alles",
    'time.total': "Erfasste Zeit",
    'time.pomodoros': "Pomodoros",
    'time.tasks': "Aufgaben",
    'time.perDay': "Je Arbeitstag",
    'time.empty': "In diesem Zeitraum ist keine Zeit erfasst. Rechtsklick auf eine Aufgabe startet Pomodoro oder Zeiterfassung.",
    'time.byProject': "Je Projekt",
    'time.byTask': "Je Aufgabe",
    'set.h.time': "Zeiterfassung und Schnellerfassung",
    'set.time.pomodoro.name': "Pomodoro-Länge (Minuten)",
    'set.time.pomodoro.desc': "Ein fertiger Pomodoro schreibt „⏱ 25 min 🍅“ in den Verlauf der Aufgabe.",
    'set.time.short.name': "Kurze Pause (Minuten)",
    'set.time.short.desc': "Nach jedem Pomodoro.",
    'set.time.long.name': "Lange Pause (Minuten)",
    'set.time.long.desc': "Nach der unten eingestellten Zahl von Pomodoros.",
    'set.time.rounds.name': "Pomodoros bis zur langen Pause",
    'set.time.rounds.desc': "Üblich sind 4.",
    'set.time.sound.name': "Ton",
    'set.time.sound.desc': "Ein kurzer Ton am Ende eines Pomodoros oder einer Pause.",
    'set.cap.prefix.name': "Nummernkürzel ohne Projekt",
    'set.cap.prefix.desc': "Optional: Kürzel für Aufgaben ohne Projekt (sie kommen in die heutige Tagesnotiz), z. B. P.",
    'qm.status': "Status",
    'qm.s.TODO': "Offen",
    'qm.s.IN_PROGRESS': "In Bearbeitung",
    'qm.s.DONE': "Erledigt",
    'qm.s.CANCELLED': "Verworfen",
    'qm.priority': "Priorität",
    'qm.due': "Fällig",
    'qm.nextMonday': "Nächsten Montag",
    'qm.inWeek': "In einer Woche",
    'qm.noDue': "Fälligkeit entfernen",
    'qm.pomodoro': "Pomodoro starten",
    'qm.stopwatch': "Zeiterfassung starten",
    'qm.comment': "Kommentar …",
    'qm.person': "Person zuordnen …",
    'qm.project': "Projekt wechseln …",
    'cap.title': "Aufgabe schnell erfassen",
    'cap.placeholder': "z. B. @Anna Stammdaten prüfen morgen #acme !",
    'cap.help': "#projekt · @person = verantwortlich · Datum (heute, morgen, Freitag, 15.12., KW 51, in 3 Tagen, nächste Woche) · ! für hohe Priorität · ein Link. Enter speichert.",
    'cap.noProject': "Ohne Projekt (Tagesnotiz)",
    'cap.me': "ich",
    'cap.save': "Aufgabe speichern",
    'cap.done': "Aufgabe {nr} angelegt.",
    'cap.failed': "Die Aufgabe konnte nicht angelegt werden.",
    'set.h.todo': "Microsoft To Do",
    'set.todo.desc': "Deine eigenen offenen Aufgaben erscheinen in Microsoft To Do, eine Liste je Projekt. Erledigt, Fälligkeit und Stern aus To Do kommen zurück in die Notizen. Läuft nur auf Geräten, an denen du angemeldet bist.",
    'set.todo.client.name': "Anwendungs-ID (Client-ID)",
    'set.todo.client.desc': "ID deiner App-Registrierung in Microsoft Entra mit der delegierten Berechtigung Tasks.ReadWrite und erlaubten öffentlichen Clientflows. Siehe README.",
    'set.todo.tenant.name': "Mandant",
    'set.todo.tenant.desc': "Mandanten-ID oder Domäne eines Geschäftskontos, oder „consumers“ für ein privates Microsoft-Konto.",
    'set.todo.account': "Konto",
    'set.todo.signedIn': "Auf diesem Gerät angemeldet als {name}.",
    'set.todo.signedOut': "Auf diesem Gerät nicht angemeldet.",
    'set.todo.signIn': "Anmelden",
    'set.todo.signOut': "Abmelden",
    'set.todo.dry.name': "Trockenlauf",
    'set.todo.dry.desc': "Zeigt, was ein Abgleich ändern würde, ohne etwas zu ändern. Ausschalten, wenn die Vorschau stimmt.",
    'set.todo.since.name': "Aufgaben angelegt ab",
    'set.todo.since.desc': "Nur deine Aufgaben, die an oder nach diesem Datum (JJJJ-MM-TT) angelegt wurden, kommen nach To Do, dazu bereits verknüpfte. Ältere einzeln mit dem Befehl „Aufgabe nach To Do schicken“.",
    'set.todo.interval.name': "To Do prüfen alle … Minuten",
    'set.todo.interval.desc': "Änderungen in den Notizen gehen nach etwa einer halben Minute raus.",
    'set.todo.lists': "Liste in To Do",
    'set.todo.noList': "nicht abgleichen",
    'set.todo.listsHint': "Zum Auswählen der Listen anmelden.",
    'set.todo.source.name': "Kennung von Änderungen aus To Do",
    'set.todo.source.desc': "Steht hinter dem Datum der Verlaufszeilen für Änderungen aus To Do.",
    'set.todo.syncNow': "Jetzt abgleichen",
    'set.todo.last': "Letzter Abgleich {time}: {summary}",
    'cmd.todoSync': "To Do: jetzt abgleichen",
    'cmd.todoSend': "Aufgabe nach To Do schicken",
    'todo.device.title': "Bei Microsoft anmelden",
    'todo.device.text': "Öffne die Seite unten, gib den Code ein und melde dich an. Dieses Fenster schließt sich von selbst.",
    'todo.device.copy': "Code kopieren und Seite öffnen",
    'todo.device.done': "Bei Microsoft To Do angemeldet als {name}.",
    'todo.device.failed': "Anmeldung fehlgeschlagen: {message}",
    'todo.noClient': "Zuerst die Client-ID deiner App-Registrierung eintragen.",
    'todo.failed': "To Do: {message}",
    'todo.summary': "{created} angelegt, {updated} geändert, {closed} abgehakt in To Do, {pulled} in die Notizen übernommen, {conflicts} Konflikte",
    'todo.dry.title': "To Do: Trockenlauf",
    'todo.dry.text': "Es wurde nichts geändert. Das würde ein Abgleich tun:",
    'todo.dry.none': "Nichts zu tun: To Do und die Notizen stimmen überein.",
    'todo.act.create': "In „{list}“ anlegen",
    'todo.act.update': "In To Do ändern",
    'todo.act.adopt': "Vorhandenen To-Do-Eintrag verknüpfen",
    'todo.act.complete': "In To Do abhaken",
    'todo.act.move': "Nach „{list}“ verschieben",
    'todo.act.pull': "In die Notiz übernehmen",
    'todo.act.conflict': "Konflikt, nichts geändert",
    'todo.act.forget': "In To Do gelöscht, Verknüpfung entfernt",
    'todo.sent': "Die Aufgabe wird jetzt mit To Do abgeglichen.",
    'todo.notMapped': "Das Projekt dieser Aufgabe hat keine To-Do-Liste.",
    'todo.noBlock': "Die Aufgabe braucht eine Block-ID (^abc), um abgeglichen zu werden.",
    'todo.c.done': "erledigt",
    'todo.c.reopened': "wieder offen",
    'todo.c.title': "Titel {text}",
    'todo.note.from': "aus {source}",
    'todo.note.with': "Mit",
    'todo.note.until': "Bis",
    'todo.note.status': "Status",
    'todo.note.link': "Link",
    'todo.note.history': "Verlauf",
    'todo.note.open': "In Obsidian öffnen",
    'pl.f.persons': "Personen",
    'pl.f.me': "ich",
    'pl.f.keys': "Nummer",
    'pl.f.prio': "Priorität",
    'pl.f.date.due': "Fällig",
    'pl.f.date.scheduled': "Geplant",
    'pl.f.date.created': "Angelegt",
    'pl.f.date.done': "Erledigt",
    'pl.f.day': "am",
    'pl.f.range': "von–bis",
    'pl.f.from': "von",
    'pl.f.to': "bis",
    'pl.f.reset': "Filter zurücksetzen",
    'pl.f.none': "Keine",
    'pl.f.search': "Suchen …",
    'pl.f.nothing': "Nichts gefunden",
    'pl.f.allShown': "Alle {n} Treffer auswählen",
    'pl.noMatch': "Keine Aufgaben passen zu den Filtern.",
    'notice.settingsUnreadable': "Tasks Command Center: Die Einstellungsdatei ließ sich nicht lesen. Geänderte Einstellungen werden bis zum nächsten Start von Obsidian nicht gespeichert, damit deine Datei nicht überschrieben wird.",
    'pl.f.remove': "Diesen Filter entfernen",
    'compat.render': "Knöpfe in angezeigten Aufgaben",
    'compat.cache': "Aufgabenbestand",
    'compat.line': "Lesen und Schreiben von Aufgabenzeilen",
    'compat.api': "Bearbeiten-Dialog von Tasks (API)",
    'compat.dialog': "Felder Projekt und Link im Bearbeiten-Dialog",
    'notice.compatOk': "Tasks wurde von {from} auf {version} aktualisiert. Tasks Command Center hat die Anbindung geprüft: alles funktioniert.",
    'notice.compatOkNow': "Anbindung an Tasks {version} geprüft: alles funktioniert.",
    'notice.compatFail': "Tasks {version}: Diese Teile von Tasks Command Center funktionieren nicht: {list}. Bitte nach einem Update von Tasks Command Center schauen oder es auf GitHub melden.",
    'set.status.selftest': "Selbsttest {time}: alles funktioniert.",
    'set.status.selftestFail': "Selbsttest {time}: nicht funktionsfähig: {list}.",
    'set.status.tested': "Diese Version ist mit Tasks {tested} geprüft.",
    'set.status.check': "Jetzt prüfen",
    'cmd.checkTasks': "Anbindung an Tasks prüfen",
    'pl.f.mode.day': "am",
    'pl.f.mode.range': "von–bis",
    'pl.f.mode.overdue': "überfällig",
    'pl.f.mode.today': "heute",
    'pl.f.mode.thisweek': "diese Woche",
    'pl.f.mode.next7': "nächste 7 Tage",
    'pl.f.mode.nextweek': "nächste Woche",
    'pl.f.mode.thismonth': "dieser Monat",
    'pl.f.queryShort': "Abfrage",
    'pl.f.queryTitle': "Tasks-Abfrage",
    'pl.f.queryLabel': "Zusätzliche Zeilen in der Abfragesprache von Tasks, z. B. path includes Meetings oder preset meine_liste. Sie gelten in jeder Ansicht.",
    'pl.f.queryClear': "Keine Abfrage",
    'pl.f.queryError': "Die Tasks-Abfrage ist ungültig: {message}",
    'pl.v.title': "Ansichten",
    'pl.v.none': "Noch keine gespeicherten Ansichten.",
    'pl.v.save': "Aktuelle Ansicht speichern …",
    'pl.v.saveTitle': "Ansicht speichern",
    'pl.v.saveLabel': "Name der Ansicht (Reiter, Projekt und alle Filter werden gespeichert)",
    'pl.v.useSuggestion': "Vorschlag übernehmen",
    'pl.v.saved': "Ansicht „{name}“ gespeichert.",
    'pl.v.delete': "Ansicht löschen",
    'pl.v.presets': "Presets von Tasks",
    'pl.v.all': "Alle Aufgaben",
    'bulk.select': "Auswählen",
    'bulk.count': "{n} ausgewählt",
    'bulk.all': "Alle angezeigten",
    'bulk.none': "Keine",
    'bulk.done': "{n} Aufgaben geändert.",
    'bulk.pickDate': "Datum wählen …",
    'bulk.addPerson': "Person zuweisen",
    'bulk.removePerson': "Person entfernen",
    'bulk.commentTitle': "Kommentar zu {n} Aufgaben",
    'jump.placeholder': "Nummer oder Text, z. B. K139",
    'cmd.openNumber': "Aufgabe per Nummer öffnen",
    'cmd.report': "Statusbericht",
    'cmd.timeExport': "Erfasste Zeit eines Monats exportieren",
    'cmd.listsSync': "Microsoft Lists: jetzt abgleichen",
    'cmd.google': "Aufgabe als Google-Termin anlegen",
    'menu.google': "Als Google-Termin anlegen …",
    'rep.dialog': "Statusbericht",
    'rep.title': "Statusbericht {project} · KW {week}/{year}",
    'rep.sub': "{from} – {to} · Stand {today}",
    'rep.done': "Erledigt",
    'rep.new': "Neu",
    'rep.overdue': "Überfällig",
    'rep.progress': "In Bearbeitung",
    'rep.next': "Nächste Woche fällig",
    'rep.cancelled': "Verworfen",
    'rep.nothing': "nichts",
    'rep.week': "Woche",
    'rep.thisWeek': "Diese Woche",
    'rep.lastWeek': "Letzte Woche",
    'rep.weekN': "KW {week}",
    'rep.output': "Ausgabe",
    'rep.out.clipboard': "Kopieren (für Mail, Teams oder Word)",
    'rep.out.note': "Als Notiz",
    'rep.out.mail': "Als Outlook-Entwurf",
    'rep.create': "Erstellen",
    'rep.copied': "Statusbericht kopiert. In eine Mail, einen Chat oder ein Dokument einfügen.",
    'rep.failed': "Kopieren fehlgeschlagen: {message}",
    'rep.drafted': "Entwurf in Outlook angelegt; verschickt wurde nichts.",
    'rep.mailFailed': "Outlook-Entwurf: {message}. Hat die App-Registrierung die Berechtigung Mail.ReadWrite?",
    'te.button': "Monat exportieren",
    'te.dialog': "Erfasste Zeit exportieren",
    'te.month': "Monat",
    'te.where': "Die Excel-Datei wird in {folder} gespeichert.",
    'te.export': "Exportieren",
    'te.empty': "In diesem Monat ist keine Zeit erfasst.",
    'te.file': "Zeiterfassung {month}",
    'te.done': "Gespeichert: {path} ({hours} Std.)",
    'te.title': "Zeiterfassung · {month}",
    'te.sub': "{hours} Stunden in {n} Einträgen · aus dem Verlauf der Aufgaben (⏱)",
    'te.date': "Datum",
    'te.day': "Tag",
    'te.sum': "Summe",
    'te.entries': "Alle Einträge",
    'te.perTask': "Stunden je Aufgabe",
    'te.project': "Projekt",
    'te.nr': "Nr.",
    'te.task': "Aufgabe",
    'te.minutes': "Minuten",
    'te.hours': "Stunden",
    'te.sheet.hours': "Stunden",
    'te.sheet.entries': "Einträge",
    'te.sheet.tasks': "Je Aufgabe",
    'x.info.protect': "Geschützt: Nr., ID, Angelegt, Erledigt am und Quelle sowie die Blätter Übersicht, Kennzahlen und Info (Blattschutz ohne Passwort). Alles, was du ändern darfst, bleibt offen, auch die leeren Zeilen für neue Punkte.",
    'set.excel.protect.name': "Schützen, was das Team nicht ändern soll",
    'set.excel.protect.desc': "Sperrt Nr., ID, Angelegt, Erledigt am und Quelle sowie die Blätter Übersicht, Kennzahlen und Info (Blattschutz ohne Passwort). Status, Verantwortlich, Priorität, Daten, Bis, Link, Termin, Rückmeldung und neue Zeilen bleiben offen.",
    'set.h.google': "Google Kalender",
    'set.g.desc': "Termine für Aufgaben in deinem Google Kalender anlegen: Rechtsklick auf eine Aufgabe → Als Google-Termin anlegen. Optional.",
    'set.g.setup.name': "Einrichtung",
    'set.g.setup.summary': "So verbindest du Google Kalender (einmalig, etwa 5 Minuten)",
    'set.g.setup.1': "Google Cloud Console → Projekt anlegen oder wählen → APIs und Dienste → Bibliothek → „Google Calendar API“ aktivieren.",
    'set.g.setup.2': "OAuth-Zustimmungsbildschirm: Nutzertyp Intern (Google Workspace) oder Extern; bei Extern dich selbst als Testnutzer eintragen.",
    'set.g.setup.3': "Anmeldedaten → Anmeldedaten erstellen → OAuth-Client-ID → Anwendungstyp „Desktop-App“.",
    'set.g.setup.4': "Client-ID und Clientschlüssel in die beiden Felder unten kopieren.",
    'set.g.setup.5': "Auf Anmelden klicken: Der Browser öffnet sich, Zugriff bestätigen; dann den Kalender wählen.",
    'set.g.setup.link': "Google Cloud Console öffnen",
    'set.g.client.name': "Client-ID",
    'set.g.client.desc': "Deines OAuth-Clients vom Typ „Desktop-App“.",
    'set.g.secret.name': "Clientschlüssel",
    'set.g.secret.desc': "Desselben OAuth-Clients. Bei Desktop-Apps behandelt Google ihn nicht als vertraulich.",
    'set.g.account': "Konto",
    'set.g.signedIn': "Auf diesem Gerät angemeldet.",
    'set.g.signedOut': "Auf diesem Gerät nicht angemeldet.",
    'set.g.calendar': "Kalender",
    'set.g.calendarHint': "Anmelden, um den Kalender zu wählen.",
    'set.g.loading': "Kalender werden geladen …",
    'set.g.source.name': "Kennung von Google-Terminen",
    'set.g.source.desc': "Steht hinter dem Zeitstempel der Verlaufszeile, wenn ein Termin angelegt wurde.",
    'g.title': "Google-Termin zur Aufgabe",
    'g.meet': "Google Meet",
    'g.inviteWarn': "Google verschickt die Einladung sofort an die Teilnehmer.",
    'g.desktopOnly': "Die Google-Anmeldung funktioniert nur am Desktop.",
    'g.noClient': "Zuerst die Client-ID deines Google-OAuth-Clients eintragen.",
    'g.browser': "Bitte den Zugriff im Browser bestätigen.",
    'g.browserOk': "Fertig. Du kannst dieses Fenster schließen und zu Obsidian zurückkehren.",
    'g.browserFail': "Die Anmeldung hat nicht geklappt. Bitte in Obsidian noch einmal versuchen.",
    'g.signedIn': "Bei Google Kalender angemeldet.",
    'g.signIn': "Zuerst bei Google anmelden (Einstellungen von Tasks Command Center, Google Kalender).",
    'g.failed': "Google Kalender: {message}",
    'g.done': "Google-Termin am {when} angelegt.",
    'set.h.lists': "Microsoft Lists",
    'set.li.desc': "Eine geteilte Liste je Projekt in SharePoint oder Teams, als Alternative zu Excel: Jede Aufgabe ist ein Eintrag, Änderungen gehen Eintrag für Eintrag in beide Richtungen, neue Einträge des Teams werden Aufgaben. Braucht die Microsoft-Anmeldung (Abschnitt Microsoft To Do) mit den Berechtigungen Sites.ReadWrite.All und, zum Anlegen von Listen, Sites.Manage.All.",
    'set.li.interval.name': "Listen alle … Minuten abgleichen",
    'set.li.interval.desc': "Änderungen in den Listen kommen spätestens nach dieser Zeit zurück.",
    'set.li.source.name': "Kennung von Änderungen aus Lists",
    'set.li.source.desc': "Steht hinter dem Zeitstempel der Verlaufszeilen für Änderungen aus einer Liste.",
    'set.li.path.desc': "Adresse der SharePoint-Site und Name der Liste. Leer: keine Liste für dieses Projekt.",
    'set.li.create': "Liste mit ihren Spalten in dieser Site anlegen",
    'li.created': "Liste „{list}“ angelegt.",
    'li.failed': "Microsoft Lists: {message}. Hat die App-Registrierung die Berechtigungen Sites.ReadWrite.All und Sites.Manage.All?",
    'li.synced': "{list}: {taken} Änderungen übernommen, {sent} Einträge aktualisiert.",
    'li.last': "Letzter Abgleich {time}: {taken} übernommen, {sent} aktualisiert.",
    'set.h.exports': "Exporte und Berichte",
    'set.exp.folder.name': "Ordner für Exporte",
    'set.exp.folder.desc': "Wo der Zeitexport gespeichert wird. Desktop: ein Ordner auf dem Rechner (Standard Downloads); mobil: ein Ordner im Vault.",
    'set.exp.reports.name': "Ordner für Statusberichte",
    'set.exp.reports.desc': "Ordner im Vault für Statusberichte, die als Notiz gespeichert werden.",
    'li.stateUnreadable': "Microsoft Lists: Die Zustandsdatei ließ sich nicht lesen; abgeglichen wurde nichts, damit nichts doppelt entsteht. Bitte Obsidian neu starten.",
    'li.notOurs': "die Liste „{list}“ stammt nicht von Tasks Command Center (keine Spalte TccId). Bitte mit dem Knopf in den Einstellungen eine neue Liste anlegen",
    'li.noPrefix': "{list}: Neue Einträge werden nur in Projekten mit Nummernkürzel zu Aufgaben (Zeile wie „Kürzel für Nummern: `A`“ in der Projektnotiz).",
    'li.heldBack': "{list}: {n} Einträge von Aufgaben, die das Projekt verlassen haben, wurden nicht gelöscht, weil das mehr als ein Drittel der Liste wäre. Bitte die Liste prüfen.",
    'li.review': "{project}: In der Liste gibt es Änderungen. Zum Prüfen klicken.",
    'li.errors': "{n} Einträge ließen sich nicht abgleichen; Details in der Entwicklerkonsole.",
    'g.expired': "Die Google-Anmeldung ist abgelaufen. Bitte in den Einstellungen neu anmelden.",
    'te.failed': "Zeitexport: {message}",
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
  C.link = String(s.linkMarker ?? '').trim();
  if (C.marker) {
    const m = escapeRegExp(C.marker);
    const stop = '(?=\\s+#[^\\s#]' + (C.link ? '|\\s+' + escapeRegExp(C.link) : '') + '|\\s*$)';
    C.owners = new RegExp(m + '\\s*(.*?)' + stop, 'u');
    C.ownerSegment = new RegExp('\\s*' + m + '.*?' + stop, 'u');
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
  const lre = linkSegmentRe();
  if (lre) s = s.replace(lre, '');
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
  const lre = linkSegmentRe();
  if (lre) s = s.replace(lre, '');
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
    if (opts.value) ta.value = opts.value;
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
  constructor(plugin, source, containerEl, sourcePath, filter) {
    super(containerEl);
    this.plugin = plugin;
    this.filter = filter || {};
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
    const only = this.filter.project || '';
    for (const g of model.groups) {
      const has = this.filter.has;
      const projects = g.projects.filter((p) => (!only || p.tag === only) && (!has || has(p.tag)));
      if (!projects.length) continue;
      if (g.name && !only) root.createEl('h2', { cls: 'tcc-group', text: g.name });
      for (const p of projects) {
        const h3 = root.createEl('h3', { cls: 'tcc-project' });
        this.link(h3, p);
        if (p.umbrella) h3.appendText(' (' + t('dash.umbrella') + ')');
        await this.blocks(root, 'tags include ' + p.tag, p.tag);
      }
    }
    if (only) return;
    const has = this.filter.has;
    if (has && !has('') && !has('*')) return;
    root.createEl('h2', { cls: 'tcc-group', text: t('dash.unassigned') });
    if (!has || has('')) {
      root.createEl('h3', { cls: 'tcc-project', text: t('dash.noProject') });
      await this.blocks(root, 'tags do not include ' + C.prefix, '');
    }
    if (!has || has('*')) {
      root.createEl('h3', { cls: 'tcc-project', text: t('dash.otherProjects') });
      await this.blocks(root, otherTagsFilter(model.tags), '*');
    }
  }

  async blocks(root, filter, tagKey) {
    const split = this.plugin.settings.splitByOwner && !!C.marker;
    const variants = split ? (this.filter.mine ? [['mine', mineFilter()]] : [['mine', mineFilter()], ['others', othersFilter()]]) : [['all', null]];
    for (const [key, ownerFilter] of variants) {
      // With filters of the view: only the blocks that have matching tasks.
      if (this.filter.has && tagKey !== undefined && !this.filter.has(tagKey, key)) continue;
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
    const file = (key, id) => row(id, { type: 'file', key, placeholder: '' });
    const plugin = this.plugin;
    plugin.refreshSettingData(() => this.update());
    const projects = plugin.settingProjects || [];
    const saveSoon = () => plugin.saveSettingsSoon();
    return [
      {
        name: t('set.intro.name'),
        searchable: false,
        render: (setting) => {
          setting.settingEl.addClass('tcc-intro');
          setting.setName(t('set.intro.name')).setDesc(createFragment((f) => {
            f.createDiv({ text: t('set.intro.desc') });
            const grid = f.createDiv({ cls: 'tcc-intro-grid' });
            const features = [['layout-dashboard', 'view'], ['filter', 'filters'], ['users', 'owners'], ['history', 'history'], ['timer', 'time'],
              ['zap', 'quick'], ['link', 'links'], ['sheet', 'excel'], ['list-checks', 'todo'], ['calendar-plus', 'outlook']];
            for (const [icon, key] of features) {
              const tile = grid.createDiv({ cls: 'tcc-intro-tile' });
              setIcon(tile.createSpan({ cls: 'tcc-intro-icon' }), icon);
              const box = tile.createDiv();
              box.createDiv({ cls: 'tcc-intro-title', text: t('set.intro.f.' + key) });
              box.createDiv({ cls: 'tcc-intro-text', text: t('set.intro.f.' + key + '.desc') });
            }
            const actions = f.createDiv({ cls: 'tcc-intro-actions' });
            actions.createEl('button', { cls: 'mod-cta', text: t('cmd.openView') }).addEventListener('click', () => void plugin.openView());
            actions.createEl('a', { href: 'https://github.com/eszeem/tasks-command-center/blob/main/docs/guide.md', text: t('set.intro.guide') });
            actions.createEl('a', { href: 'https://github.com/eszeem/tasks-command-center/releases', text: t('set.intro.news', { version: plugin.manifest.version }) });
            f.createDiv({ cls: 'tcc-intro-thanks', text: t('set.intro.thanks') });
            const links = f.createDiv({ cls: 'tcc-intro-links' });
            const add = (href, text) => {
              if (links.childElementCount) links.appendText(' · ');
              links.createEl('a', { href, text });
            };
            add('https://github.com/obsidian-tasks-group/obsidian-tasks', t('set.intro.tasks'));
            add('https://publish.obsidian.md/tasks/', t('set.intro.docs'));
            add('https://github.com/sponsors/claremacrae', t('set.intro.sponsor'));
            add('https://github.com/eszeem/tasks-command-center', t('set.intro.repo'));
          }));
        },
      },
      {
        // Rendered on every opening, so that it shows the current state of the connection.
        name: t('set.status.name'),
        searchable: false,
        render: (setting) => {
          setting.setName(t('set.status.name')).setDesc(this.plugin.statusText());
          setting.addButton((b) => b.setButtonText(t('set.status.check')).onClick(async () => {
            await this.plugin.compatCheck(this.plugin.tasksPlugin(), { show: true });
            this.update();
          }));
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
          text('linkMarker', 'link'),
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
      {
        type: 'group', heading: t('set.h.time'), items: [
          row('time.pomodoro', { type: 'number', key: 'pomodoroMinutes', min: 1 }),
          row('time.short', { type: 'number', key: 'shortBreakMinutes', min: 1 }),
          row('time.long', { type: 'number', key: 'longBreakMinutes', min: 1 }),
          row('time.rounds', { type: 'number', key: 'pomodoroRounds', min: 1 }),
          toggle('timerSound', 'time.sound'),
          text('noProjectPrefix', 'cap.prefix'),
        ],
      },
      {
        type: 'group', heading: t('set.h.excel'), items: [
          { name: t('set.h.excel'), desc: t('set.excel.desc') + (Platform.isDesktop ? '' : ' ' + t('set.excel.desktopOnly')) },
          file('excelLogo', 'excel.logo'),
          toggle('excelLatest', 'excel.latest'),
          toggle('excelAuto', 'excel.auto'),
          toggle('excelAutoApply', 'excel.autoApply'),
          toggle('excelOutlook', 'excel.outlook'),
          toggle('excelInvite', 'excel.invite'),
          toggle('excelProtect', 'excel.protect'),
          text('excelSourceLabel', 'excel.source'),
          text('newTaskHeading', 'excel.heading'),
          text('numberMarker', 'excel.number'),
          file('counterFile', 'excel.counter'),
          ...projects.map((p) => ({
            name: p.name, id: 'excel:' + p.tag, searchable: false,
            render: (setting) => {
              const cfg = plugin.settings.excel[p.tag] || {};
              setting.setName(p.name).setDesc(t('set.excel.path.desc'));
              setting.addText((c) => {
                c.inputEl.addClass('tcc-path-input');
                c.setPlaceholder('~/…/' + p.name + '.xlsx').setValue(cfg.path || '').onChange((v) => {
                  plugin.settings.excel[p.tag] = { ...(plugin.settings.excel[p.tag] || {}), path: v.trim() };
                  saveSoon();
                });
              });
              setting.addExtraButton((b) => b.setIcon('image').setTooltip(t('set.excel.logoProject') + (cfg.logo ? ': ' + cfg.logo : ''))
                .onClick(() => new ImagePickModal(this.app, (path) => {
                  plugin.settings.excel[p.tag] = { ...(plugin.settings.excel[p.tag] || {}), logo: path };
                  void plugin.saveSettings().then(() => this.update());
                }).open()));
              setting.addExtraButton((b) => b.setIcon('upload').setTooltip(t('cmd.excelExport'))
                .onClick(() => void plugin.excel.exportProject(p.tag)));
              setting.addExtraButton((b) => b.setIcon('download').setTooltip(t('cmd.excelImport'))
                .onClick(() => void plugin.excel.importProject(p.tag)));
            },
          })),
        ],
      },
      {
        type: 'group', heading: t('set.h.todo'), items: [
          { name: t('set.h.todo'), desc: t('set.todo.desc') },
          {
            name: t('set.todo.setup.name'), searchable: false,
            render: (setting) => {
              setting.setName(t('set.todo.setup.name')).setDesc(createFragment((f) => {
                const d = f.createEl('details', { cls: 'tcc-setup' });
                d.createEl('summary', { text: t('set.todo.setup.summary') });
                const ol = d.createEl('ol');
                for (const k of ['1', '2', '3', '4', '5', '6']) ol.createEl('li', { text: t('set.todo.setup.' + k) });
                const links = d.createDiv();
                links.createEl('a', { href: 'https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade', text: t('set.todo.setup.link') });
              }));
            },
          },
          text('todoClientId', 'todo.client'),
          text('todoTenant', 'todo.tenant'),
          {
            name: t('set.todo.account'), searchable: false,
            render: (setting) => {
              const signed = plugin.todo.signedIn();
              setting.setName(t('set.todo.account'))
                .setDesc(signed ? t('set.todo.signedIn', { name: (plugin.todo.secret() || {}).name || '' }) : t('set.todo.signedOut'));
              setting.addButton((b) => b.setButtonText(signed ? t('set.todo.signOut') : t('set.todo.signIn')).onClick(async () => {
                if (signed) plugin.todo.signOut();
                else await plugin.todo.signIn();
                plugin.settingLoadedAt = 0;
                this.update();
              }));
            },
          },
          toggle('todoDryRun', 'todo.dry'),
          text('todoSince', 'todo.since'),
          row('todo.interval', { type: 'number', key: 'todoInterval', min: 1 }),
          text('todoSourceLabel', 'todo.source'),
          ...projects.map((p) => ({
            name: p.name, id: 'todo:' + p.tag, searchable: false,
            render: (setting) => {
              setting.setName(p.name);
              const lists = plugin.settingLists;
              if (!lists) {
                setting.setDesc(t('set.todo.listsHint'));
                return;
              }
              setting.setDesc(t('set.todo.lists'));
              setting.addDropdown((d) => {
                d.addOption('', t('set.todo.noList'));
                for (const l of lists) d.addOption(l.id, l.name);
                const cur = plugin.settings.todoLists[p.tag];
                d.setValue((cur && cur.id) || '');
                d.onChange(async (v) => {
                  const l = lists.find((x) => x.id === v);
                  plugin.settings.todoLists[p.tag] = l ? { id: l.id, name: l.name } : null;
                  await plugin.saveSettings();
                });
              });
            },
          })),
          {
            name: t('set.todo.syncNow'), searchable: false,
            render: (setting) => {
              setting.setName(t('set.todo.syncNow')).setDesc(plugin.todo.last || '');
              setting.addButton((b) => b.setButtonText(t('set.todo.syncNow')).setCta().onClick(async () => {
                await plugin.todo.sync({ show: true });
                this.update();
              }));
            },
          },
        ],
      },
      {
        type: 'group', heading: t('set.h.google'), items: [
          { name: t('set.h.google'), desc: t('set.g.desc') + (Platform.isDesktop ? '' : ' ' + t('g.desktopOnly')) },
          {
            name: t('set.g.setup.name'), searchable: false,
            render: (setting) => {
              setting.setName(t('set.g.setup.name')).setDesc(createFragment((f) => {
                const d = f.createEl('details', { cls: 'tcc-setup' });
                d.createEl('summary', { text: t('set.g.setup.summary') });
                const ol = d.createEl('ol');
                for (const k of ['1', '2', '3', '4', '5']) ol.createEl('li', { text: t('set.g.setup.' + k) });
                d.createDiv().createEl('a', { href: 'https://console.cloud.google.com/apis/credentials', text: t('set.g.setup.link') });
              }));
            },
          },
          text('googleClientId', 'g.client'),
          text('googleClientSecret', 'g.secret'),
          {
            name: t('set.g.account'), searchable: false,
            render: (setting) => {
              const signed = plugin.google.signedIn();
              setting.setName(t('set.g.account')).setDesc(signed ? t('set.g.signedIn') : t('set.g.signedOut'));
              setting.addButton((b) => b.setButtonText(signed ? t('set.todo.signOut') : t('set.todo.signIn')).onClick(async () => {
                if (signed) plugin.google.signOut();
                else await plugin.google.signIn();
                this.update();
              }));
            },
          },
          {
            name: t('set.g.calendar'), searchable: false,
            render: (setting) => {
              setting.setName(t('set.g.calendar'));
              const g = plugin.google;
              if (!g.signedIn()) {
                setting.setDesc(t('set.g.calendarHint'));
                return;
              }
              if (!g.calendars) {
                setting.setDesc(t('set.g.loading'));
                if (!g.loading) {
                  g.loading = true;
                  void g.listCalendars().then(() => this.update()).catch((e) => setting.setDesc(String((e && e.message) || e))).finally(() => { g.loading = false; });
                }
                return;
              }
              setting.addDropdown((d) => {
                for (const c of g.calendars) d.addOption(c.primary ? 'primary' : c.id, c.name);
                d.setValue(plugin.settings.googleCalendar || 'primary');
                d.onChange(async (v) => {
                  plugin.settings.googleCalendar = v;
                  await plugin.saveSettings();
                });
              });
            },
          },
          text('googleSourceLabel', 'g.source'),
        ],
      },
      {
        type: 'group', heading: t('set.h.lists'), items: [
          { name: t('set.h.lists'), desc: t('set.li.desc') },
          row('li.interval', { type: 'number', key: 'listsInterval', min: 1 }),
          text('listsSourceLabel', 'li.source'),
          ...projects.map((p) => ({
            name: p.name, id: 'lists:' + p.tag, searchable: false,
            render: (setting) => {
              const cfg = plugin.settings.lists[p.tag] || {};
              setting.setName(p.name).setDesc(t('set.li.path.desc'));
              const put = (patch) => {
                plugin.settings.lists[p.tag] = { ...(plugin.settings.lists[p.tag] || {}), ...patch };
                saveSoon();
              };
              setting.addText((c) => {
                c.inputEl.addClass('tcc-path-input');
                c.setPlaceholder('https://…sharepoint.com/sites/…').setValue(cfg.site || '').onChange((v) => put({ site: v.trim() }));
              });
              setting.addText((c) => c.setPlaceholder(p.name).setValue(cfg.list || '').onChange((v) => put({ list: v.trim() })));
              setting.addExtraButton((b) => b.setIcon('list-plus').setTooltip(t('set.li.create')).onClick(() => void plugin.lists.createList(p.tag)));
              setting.addExtraButton((b) => b.setIcon('refresh-cw').setTooltip(t('cmd.listsSync')).onClick(() => void plugin.lists.sync(p.tag, { show: true })));
            },
          })),
          {
            name: t('cmd.listsSync'), searchable: false,
            render: (setting) => {
              setting.setName(t('cmd.listsSync')).setDesc(plugin.lists.last || '');
              setting.addButton((b) => b.setButtonText(t('cmd.listsSync')).onClick(async () => {
                await plugin.lists.syncAll({ show: true });
                this.update();
              }));
            },
          },
        ],
      },
      {
        type: 'group', heading: t('set.h.exports'), items: [
          row('exp.folder', { type: 'text', key: 'exportFolder', placeholder: '~/Downloads' }),
          row('exp.reports', { type: 'text', key: 'reportFolder', placeholder: 'Reports' }),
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

/* ---------- Excel: ZIP and XML ---------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const utf8 = (s) => new TextEncoder().encode(s);
const fromUtf8 = (b) => new TextDecoder('utf-8').decode(b);

const concatBytes = (parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

const pipeBytes = async (bytes, stream) => {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
};

const deflateRaw = async (bytes) => {
  if (typeof CompressionStream !== 'function') return null;
  try {
    return await pipeBytes(bytes, new CompressionStream('deflate-raw'));
  } catch {
    return null;
  }
};

const inflateRaw = (bytes) => pipeBytes(bytes, new DecompressionStream('deflate-raw'));

// files: [{ name, data: string | Uint8Array }] → bytes of a ZIP archive (deflate if available, otherwise stored).
const zipFiles = async (files) => {
  const parts = [];
  const central = [];
  let offset = 0;
  const now = new Date();
  const time = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xffff;
  const date = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;
  for (const f of files) {
    const name = utf8(f.name);
    const data = typeof f.data === 'string' ? utf8(f.data) : f.data;
    const crc = crc32(data);
    let packed = await deflateRaw(data);
    let method = 8;
    if (!packed || packed.length >= data.length) {
      packed = data;
      method = 0;
    }
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, method, true);
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, packed.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, packed);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, method, true);
    cen.setUint16(12, time, true);
    cen.setUint16(14, date, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, packed.length, true);
    cen.setUint32(24, data.length, true);
    cen.setUint16(28, name.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), name);
    offset += 30 + name.length + packed.length;
  }
  const size = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return concatBytes([...parts, ...central, new Uint8Array(end.buffer)]);
};

// bytes of a ZIP archive → Map(name → Uint8Array)
const unzipFiles = async (bytes) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('not a ZIP file');
  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const out = new Map();
  for (let k = 0; k < count; k++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error('broken ZIP directory');
    const method = view.getUint16(p + 10, true);
    const csize = view.getUint32(p + 20, true);
    const nlen = view.getUint16(p + 28, true);
    const xlen = view.getUint16(p + 30, true);
    const clen = view.getUint16(p + 32, true);
    const loff = view.getUint32(p + 42, true);
    const name = fromUtf8(bytes.subarray(p + 46, p + 46 + nlen));
    const start = loff + 30 + view.getUint16(loff + 26, true) + view.getUint16(loff + 28, true);
    const raw = bytes.subarray(start, start + csize);
    if (method === 0) out.set(name, raw.slice());
    else if (method === 8) out.set(name, await inflateRaw(raw));
    p += 46 + nlen + xlen + clen;
  }
  return out;
};

const xmlChars = (s) => Array.from(String(s ?? '')).filter((ch) => {
  const c = ch.codePointAt(0);
  return c >= 32 || c === 9 || c === 10 || c === 13;
}).join('');

const xesc = (s) => xmlChars(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

const xunesc = (s) => String(s).replace(/&(#x[0-9a-f]+|#\d+|lt|gt|quot|apos|amp);/gi, (all, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return { lt: '<', gt: '>', quot: '"', apos: '\'', amp: '&' }[e.toLowerCase()];
});

// 0-based column index → letters
const colName = (n) => {
  let s = '';
  for (let x = n + 1; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s;
  return s;
};

const colIndex = (letters) => {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

const XL_EPOCH = Date.UTC(1899, 11, 30);
const toSerial = (iso) => (Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - XL_EPOCH) / 86400000;
const fromSerial = (n, d1904) => new Date(XL_EPOCH + (Math.floor(n) + (d1904 ? 1462 : 0)) * 86400000).toISOString().slice(0, 10);
// Date and time from an Excel serial: 'YYYY-MM-DD' or 'YYYY-MM-DD HH:mm'.
const fromSerialTime = (n, d1904) => {
  const mins = Math.round((n - Math.floor(n)) * 1440);
  const day = fromSerial(n, d1904);
  return mins ? day + ' ' + String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0') : day;
};
const isoDay = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (iso, n) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n)).toISOString().slice(0, 10);
const xq = (s) => '"' + String(s).replace(/"/g, '""') + '"';

/* ---------- Excel: workbook writer ---------- */

// Cell styles (index into cellXfs of XL_STYLES).
const XS = {
  def: 0, title: 1, subtitle: 2, band: 3, kpiLabel: 4, kpiValue: 5, kpiRed: 6, head: 7, wrap: 8, text: 9, date: 10,
  link: 11, input: 12, nr: 13, sheetTitle: 14, legend: 15, section: 16, mLabel: 17, mNum: 18, mDate: 19, info: 20,
  id: 21, kpiAmber: 22, kpiGreen: 23, mHead: 24,
  uWrap: 25, uText: 26, uDate: 27, uLink: 28, uInput: 29, hours: 30, hoursSum: 31, wkText: 32, wkHours: 33, wkDate: 34,
};
// Unlocked twin of a style, for the cells the readers may change.
const XS_OPEN = { 8: 25, 9: 26, 10: 27, 11: 28, 12: 29 };
const EXCEL_EDITABLE = ['task', 'owner', 'status', 'prio', 'due', 'deadline', 'link', 'meeting', 'outlook', 'feedback'];
const XL_PROTECT = 'sheet="1" objects="1" scenarios="1"';
const XL_PROTECT_TABLE = XL_PROTECT + ' formatColumns="0" formatRows="0" autoFilter="0" sort="0"';
// Differential styles for conditional formatting (index into dxfs).
const XD = { closed: 0, overdue: 1, soon: 2, sTodo: 3, sProgress: 4, sDone: 5, sCancelled: 6, pHigh: 7, pMedium: 8 };

const XL_COLORS = {
  navy: '1F2A44', ink: '1F2937', grey: '6B7280', faint: '9CA3AF', line: 'E5E7EB', tile: 'F3F4F6',
  todo: '3B82F6', progress: 'F59E0B', done: '10B981', cancelled: '9CA3AF', red: 'EF4444', amber: 'F59E0B', blue: '3B82F6',
};

const XL_STYLES = (() => {
  const font = (sz, color, extra) => '<font>' + (extra || '') + '<sz val="' + sz + '"/><color rgb="FF' + color + '"/><name val="Arial"/><family val="2"/></font>';
  const fonts = [
    font(10, XL_COLORS.ink), font(10, XL_COLORS.ink, '<b/>'), font(20, XL_COLORS.navy, '<b/>'), font(10, XL_COLORS.grey),
    font(9, XL_COLORS.grey, '<b/>'), font(24, XL_COLORS.navy, '<b/>'), font(24, 'DC2626', '<b/>'), font(10, 'FFFFFF', '<b/>'),
    font(10, '2563EB', '<u/>'), font(9, XL_COLORS.grey, '<i/>'), font(16, XL_COLORS.navy, '<b/>'), font(11, XL_COLORS.navy, '<b/>'),
    font(8, XL_COLORS.faint), font(24, 'D97706', '<b/>'), font(24, '059669', '<b/>'),
  ];
  const fill = (rgb) => '<fill><patternFill patternType="solid"><fgColor rgb="FF' + rgb + '"/><bgColor indexed="64"/></patternFill></fill>';
  const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>',
    fill(XL_COLORS.navy), fill(XL_COLORS.tile), fill('FFF9DB')];
  const side = (n) => '<' + n + ' style="thin"><color rgb="FF' + XL_COLORS.line + '"/></' + n + '>';
  const borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>',
    '<border><left/><right/><top/>' + side('bottom') + '<diagonal/></border>',
    '<border>' + side('left') + side('right') + side('top') + side('bottom') + '<diagonal/></border>'];
  // o.u: an unlocked cell, which the readers may change while the sheet is protected.
  const xf = (o) => {
    const head = '<xf numFmtId="' + (o.n || 0) + '" fontId="' + (o.f || 0) + '" fillId="' + (o.fi || 0) + '" borderId="' + (o.b || 0)
      + '" xfId="0"' + (o.n ? ' applyNumberFormat="1"' : '') + (o.f ? ' applyFont="1"' : '') + (o.fi ? ' applyFill="1"' : '')
      + (o.b ? ' applyBorder="1"' : '') + (o.a ? ' applyAlignment="1"' : '') + (o.u ? ' applyProtection="1"' : '');
    const kids = (o.a ? '<alignment ' + o.a + '/>' : '') + (o.u ? '<protection locked="0"/>' : '');
    return head + (kids ? '>' + kids + '</xf>' : '/>');
  };
  const top = 'vertical="top"';
  const xfs = [
    xf({}),
    xf({ f: 2, a: 'vertical="center"' }),
    xf({ f: 3, a: 'vertical="center"' }),
    xf({ fi: 2 }),
    xf({ f: 4, fi: 3, b: 2, a: 'horizontal="center" vertical="center" wrapText="1"' }),
    xf({ f: 5, fi: 3, b: 2, a: 'horizontal="center" vertical="center"' }),
    xf({ f: 6, fi: 3, b: 2, a: 'horizontal="center" vertical="center"' }),
    xf({ f: 7, fi: 2, a: 'vertical="center" wrapText="1"' }),
    xf({ b: 1, a: top + ' wrapText="1"' }),
    xf({ b: 1, a: top }),
    xf({ n: 14, b: 1, a: 'horizontal="center" ' + top }),
    xf({ f: 8, b: 1, a: top + ' wrapText="1"' }),
    xf({ fi: 4, b: 1, a: top + ' wrapText="1"' }),
    xf({ f: 1, b: 1, a: top }),
    xf({ f: 10, a: 'vertical="center"' }),
    xf({ f: 9, a: 'vertical="top" wrapText="1"' }),
    xf({ f: 11, b: 1 }),
    xf({ b: 1 }),
    xf({ n: 1, b: 1, a: 'horizontal="right"' }),
    xf({ n: 165, b: 1, a: 'horizontal="left"' }),
    xf({ a: 'vertical="top" wrapText="1"' }),
    xf({ f: 12, a: top }),
    xf({ f: 13, fi: 3, b: 2, a: 'horizontal="center" vertical="center"' }),
    xf({ f: 14, fi: 3, b: 2, a: 'horizontal="center" vertical="center"' }),
    xf({ f: 4, b: 1 }),
    // 25–29: unlocked twins of wrap, text, date, link and input
    xf({ b: 1, a: top + ' wrapText="1"', u: 1 }),
    xf({ b: 1, a: top, u: 1 }),
    xf({ n: 14, b: 1, a: 'horizontal="center" ' + top, u: 1 }),
    xf({ f: 8, b: 1, a: top + ' wrapText="1"', u: 1 }),
    xf({ fi: 4, b: 1, a: top + ' wrapText="1"', u: 1 }),
    // 30–34: hours (0.00), their sum, and weekend rows of the time export
    xf({ n: 2, b: 1, a: 'horizontal="right"' }),
    xf({ n: 2, f: 1, b: 1, a: 'horizontal="right"' }),
    xf({ fi: 3, b: 1 }),
    xf({ n: 2, fi: 3, b: 1, a: 'horizontal="right"' }),
    xf({ n: 14, fi: 3, b: 1, a: 'horizontal="center"' }),
  ];
  const dxf = (fontPart, fillRgb) => '<dxf>' + (fontPart ? '<font>' + fontPart + '</font>' : '')
    + (fillRgb ? '<fill><patternFill patternType="solid"><fgColor rgb="FF' + fillRgb + '"/><bgColor rgb="FF' + fillRgb + '"/></patternFill></fill>' : '') + '</dxf>';
  const dxfs = [
    dxf('<strike/><color rgb="FF9CA3AF"/>'), dxf('<b/><color rgb="FFB91C1C"/>', 'FEE2E2'), dxf('<b/><color rgb="FFB45309"/>', 'FEF3C7'),
    dxf('<color rgb="FF1E40AF"/>', 'DBEAFE'), dxf('<color rgb="FF92400E"/>', 'FEF3C7'), dxf('<color rgb="FF065F46"/>', 'D1FAE5'),
    dxf('<color rgb="FF6B7280"/>', 'F3F4F6'), dxf('<b/><color rgb="FFB91C1C"/>'), dxf('<b/><color rgb="FFB45309"/>'),
  ];
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<numFmts count="1"><numFmt numFmtId="165" formatCode="d mmm"/></numFmts>'
    + '<fonts count="' + fonts.length + '">' + fonts.join('') + '</fonts>'
    + '<fills count="' + fills.length + '">' + fills.join('') + '</fills>'
    + '<borders count="' + borders.length + '">' + borders.join('') + '</borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="' + xfs.length + '">' + xfs.join('') + '</cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + '<dxfs count="' + dxfs.length + '">' + dxfs.join('') + '</dxfs>'
    + '<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>'
    + '</styleSheet>';
})();

const XL_THEME = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  + '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Tasks Command Center"><a:themeElements>'
  + '<a:clrScheme name="TCC"><a:dk1><a:srgbClr val="1F2937"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>'
  + '<a:dk2><a:srgbClr val="1F2A44"/></a:dk2><a:lt2><a:srgbClr val="F3F4F6"/></a:lt2>'
  + '<a:accent1><a:srgbClr val="3B82F6"/></a:accent1><a:accent2><a:srgbClr val="10B981"/></a:accent2>'
  + '<a:accent3><a:srgbClr val="F59E0B"/></a:accent3><a:accent4><a:srgbClr val="EF4444"/></a:accent4>'
  + '<a:accent5><a:srgbClr val="8B5CF6"/></a:accent5><a:accent6><a:srgbClr val="14B8A6"/></a:accent6>'
  + '<a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink></a:clrScheme>'
  + '<a:fontScheme name="TCC"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>'
  + '<a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>'
  + '<a:fmtScheme name="TCC"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>'
  + '<a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>'
  + '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>'
  + '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>'
  + '</a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';

class XSheet {
  constructor() {
    this.rows = new Map();
    this.heights = new Map();
    this.merges = [];
  }
  put(col, row, xml) {
    if (!this.rows.has(row)) this.rows.set(row, new Map());
    this.rows.get(row).set(col, xml);
  }
  ref(col, row) {
    return colName(col) + row;
  }
  str(col, row, text, s) {
    if (text === null || text === undefined || text === '') return this.blank(col, row, s);
    this.put(col, row, '<c r="' + this.ref(col, row) + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + xesc(text) + '</t></is></c>');
  }
  num(col, row, n, s) {
    this.put(col, row, '<c r="' + this.ref(col, row) + '" s="' + s + '"><v>' + n + '</v></c>');
  }
  fx(col, row, formula, cached, s) {
    const isText = typeof cached === 'string';
    this.put(col, row, '<c r="' + this.ref(col, row) + '" s="' + s + '"' + (isText ? ' t="str"' : '') + '><f>' + xesc(formula) + '</f>'
      + (cached === null || cached === undefined ? '' : '<v>' + xesc(cached) + '</v>') + '</c>');
  }
  blank(col, row, s) {
    this.put(col, row, '<c r="' + this.ref(col, row) + '" s="' + s + '"/>');
  }
  merge(c1, r1, c2, r2, s) {
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) if (!(r === r1 && c === c1)) this.blank(c, r, s);
    }
    this.merges.push(this.ref(c1, r1) + ':' + this.ref(c2, r2));
  }
  height(row, pt) {
    this.heights.set(row, pt);
  }
  xml(o) {
    const rows = Array.from(new Set([...this.rows.keys(), ...this.heights.keys()])).sort((a, b) => a - b);
    const data = rows.map((r) => {
      const cells = this.rows.get(r) || new Map();
      const h = this.heights.get(r);
      return '<row r="' + r + '"' + (h ? ' ht="' + h + '" customHeight="1"' : '') + '>'
        + Array.from(cells.keys()).sort((a, b) => a - b).map((c) => cells.get(c)).join('') + '</row>';
    }).join('');
    const pane = o.freeze
      ? '<pane' + (o.freeze.col ? ' xSplit="' + o.freeze.col + '"' : '') + ' ySplit="' + o.freeze.row + '" topLeftCell="' + colName(o.freeze.col || 0) + (o.freeze.row + 1)
        + '" activePane="' + (o.freeze.col ? 'bottomRight' : 'bottomLeft') + '" state="frozen"/>'
      : '';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
      + '<sheetPr>' + (o.tab ? '<tabColor rgb="FF' + o.tab + '"/>' : '') + '<pageSetUpPr fitToPage="1"/></sheetPr>'
      + '<sheetViews><sheetView workbookViewId="0"' + (o.grid === false ? ' showGridLines="0"' : '') + (o.selected ? ' tabSelected="1"' : '') + (o.zoom ? ' zoomScale="' + o.zoom + '" zoomScaleNormal="' + o.zoom + '"' : '') + '>' + pane + '</sheetView></sheetViews>'
      + '<sheetFormatPr defaultRowHeight="15"/>'
      + (o.cols && o.cols.length ? '<cols>' + o.cols.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (w < 0 ? 9 : w) + '"'
        + (o.colStyles && o.colStyles[i] !== undefined ? ' style="' + o.colStyles[i] + '"' : '')
        + (w < 0 ? ' hidden="1"' : '') + ' customWidth="1"/>').join('') + '</cols>' : '')
      + '<sheetData>' + data + '</sheetData>'
      + (o.protect ? '<sheetProtection ' + o.protect + '/>' : '')
      + (this.merges.length ? '<mergeCells count="' + this.merges.length + '">' + this.merges.map((m) => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells>' : '')
      + (o.cf || '') + (o.dv || '')
      + '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>'
      + '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>'
      + (o.drawing ? '<drawing r:id="' + o.drawing + '"/>' : '')
      + (o.table ? '<tableParts count="1"><tablePart r:id="' + o.table + '"/></tableParts>' : '')
      + '</worksheet>';
  }
}

const xlRels = (rels) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
  + rels.map((r, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + r[0] + '" Target="' + xesc(r[1]) + '"/>').join('') + '</Relationships>';

const XR = {
  doc: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument',
  core: 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties',
  app: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties',
  sheet: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet',
  styles: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles',
  theme: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme',
  drawing: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing',
  chart: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart',
  image: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
  table: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/table',
};

/* ---------- Excel: charts ---------- */

const chartText = (sz, color, bold) => '<a:defRPr sz="' + sz + '"' + (bold ? ' b="1"' : ' b="0"') + '><a:solidFill><a:srgbClr val="' + color + '"/></a:solidFill>'
  + '<a:latin typeface="Arial"/></a:defRPr>';

const chartTitle = (text) => '<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr>' + chartText(1200, XL_COLORS.navy, true) + '</a:pPr>'
  + '<a:r><a:rPr lang="de-DE" sz="1200" b="1"><a:solidFill><a:srgbClr val="' + XL_COLORS.navy + '"/></a:solidFill><a:latin typeface="Arial"/></a:rPr><a:t>'
  + xesc(text) + '</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>';

const chartRef = (kind, ref, values, fmt) => {
  const tag = kind === 'str' ? 'strRef' : 'numRef';
  const cache = kind === 'str' ? 'strCache' : 'numCache';
  return '<c:' + tag + '><c:f>' + xesc(ref) + '</c:f><c:' + cache + '>' + (kind === 'num' ? '<c:formatCode>' + xesc(fmt || 'General') + '</c:formatCode>' : '')
    + '<c:ptCount val="' + values.length + '"/>' + values.map((v, i) => '<c:pt idx="' + i + '"><c:v>' + xesc(v) + '</c:v></c:pt>').join('')
    + '</c:' + cache + '></c:' + tag + '>';
};

const solid = (rgb) => '<c:spPr><a:solidFill><a:srgbClr val="' + rgb + '"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr>';

const dataLabels = (pos) => '<c:dLbls><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>'
  + chartText(900, XL_COLORS.ink, true) + '</a:pPr><a:endParaRPr lang="de-DE"/></a:p></c:txPr>' + (pos ? '<c:dLblPos val="' + pos + '"/>' : '')
  + '<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>';

const axisText = () => '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>' + chartText(900, XL_COLORS.grey, false) + '</a:pPr><a:endParaRPr lang="de-DE"/></a:p></c:txPr>';

const chartAxes = (dateFormat, horizontal) => '<c:catAx><c:axId val="111"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="' + (horizontal ? 'l' : 'b') + '"/>'
  + (dateFormat ? '<c:numFmt formatCode="' + dateFormat + '" sourceLinked="0"/>' : '')
  + '<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>'
  + '<c:spPr><a:ln w="9525"><a:solidFill><a:srgbClr val="' + XL_COLORS.line + '"/></a:solidFill></a:ln></c:spPr>' + axisText()
  + '<c:crossAx val="222"/><c:crosses val="autoZero"/><c:auto val="0"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>'
  + '<c:valAx><c:axId val="222"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="' + (horizontal ? 'b' : 'l') + '"/>'
  + '<c:majorGridlines><c:spPr><a:ln w="9525"><a:solidFill><a:srgbClr val="' + XL_COLORS.line + '"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>'
  + '<c:numFmt formatCode="0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>'
  + '<c:spPr><a:ln><a:noFill/></a:ln></c:spPr>' + axisText() + '<c:crossAx val="111"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>';

const chartLegend = (pos) => '<c:legend><c:legendPos val="' + pos + '"/><c:overlay val="0"/>' + axisText() + '</c:legend>';

const chartSpace = (title, plot, legend) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  + '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
  + '<c:date1904 val="0"/><c:roundedCorners val="0"/><c:chart>' + chartTitle(title) + '<c:plotArea><c:layout/>' + plot + '</c:plotArea>'
  + (legend ? chartLegend(legend) : '') + '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>'
  + '<c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln w="9525"><a:solidFill><a:srgbClr val="' + XL_COLORS.line + '"/></a:solidFill></a:ln></c:spPr>'
  + '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>' + chartText(900, XL_COLORS.ink, false) + '</a:pPr><a:endParaRPr lang="de-DE"/></a:p></c:txPr></c:chartSpace>';

// o: { title, cat: { ref, values }, val: { ref, values }, colors: [] }
const doughnutChart = (o) => chartSpace(o.title, '<c:doughnutChart><c:varyColors val="1"/><c:ser><c:idx val="0"/><c:order val="0"/>'
  + o.colors.map((rgb, i) => '<c:dPt><c:idx val="' + i + '"/><c:bubble3D val="0"/><c:spPr><a:solidFill><a:srgbClr val="' + rgb
    + '"/></a:solidFill><a:ln w="19050"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr></c:dPt>').join('')
  + dataLabels('') + '<c:cat>' + chartRef('str', o.cat.ref, o.cat.values) + '</c:cat><c:val>' + chartRef('num', o.val.ref, o.val.values) + '</c:val></c:ser>'
  + '<c:firstSliceAng val="0"/><c:holeSize val="58"/></c:doughnutChart>', 'r');

// o: { title, dir: 'bar' | 'col', stacked, cat: { ref, values, kind }, series: [{ name, ref, values, color }], pointColors, dateFormat }
const barChart = (o) => {
  const sers = o.series.map((s, i) => '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/><c:tx><c:v>' + xesc(s.name) + '</c:v></c:tx>'
    + solid(s.color) + '<c:invertIfNegative val="0"/>'
    + (o.pointColors ? o.pointColors.map((rgb, k) => '<c:dPt><c:idx val="' + k + '"/><c:invertIfNegative val="0"/><c:bubble3D val="0"/>' + solid(rgb) + '</c:dPt>').join('') : '')
    + dataLabels(o.stacked ? 'ctr' : 'outEnd') + '<c:cat>' + chartRef(o.cat.kind || 'str', o.cat.ref, o.cat.values, o.dateFormat) + '</c:cat><c:val>'
    + chartRef('num', s.ref, s.values) + '</c:val></c:ser>').join('');
  return chartSpace(o.title, '<c:barChart><c:barDir val="' + o.dir + '"/><c:grouping val="' + (o.stacked ? 'stacked' : 'clustered') + '"/><c:varyColors val="0"/>'
    + sers + '<c:gapWidth val="' + (o.gap || 60) + '"/>' + (o.stacked ? '<c:overlap val="100"/>' : '<c:overlap val="-10"/>')
    + '<c:axId val="111"/><c:axId val="222"/></c:barChart>' + chartAxes(o.dateFormat, o.dir === 'bar'), o.series.length > 1 ? 'b' : null);
};

// o: { title, cat: { ref, values, kind }, series: [{ name, ref, values, color }], dateFormat }
const lineChart = (o) => chartSpace(o.title, '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>'
  + o.series.map((s, i) => '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/><c:tx><c:v>' + xesc(s.name) + '</c:v></c:tx>'
    + '<c:spPr><a:ln w="28575" cap="rnd"><a:solidFill><a:srgbClr val="' + s.color + '"/></a:solidFill><a:round/></a:ln></c:spPr>'
    + '<c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln w="19050"><a:solidFill><a:srgbClr val="'
    + s.color + '"/></a:solidFill></a:ln></c:spPr></c:marker>' + dataLabels('t')
    + '<c:cat>' + chartRef(o.cat.kind || 'str', o.cat.ref, o.cat.values, o.dateFormat) + '</c:cat><c:val>' + chartRef('num', s.ref, s.values) + '</c:val><c:smooth val="0"/></c:ser>').join('')
  + '<c:marker val="1"/><c:axId val="111"/><c:axId val="222"/></c:lineChart>' + chartAxes(o.dateFormat), null);

/* ---------- Excel: the workbook ---------- */

const pngSize = (b) => (b.length > 24 && b[0] === 0x89 && b[1] === 0x50
  ? { w: (b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, h: (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0 } : null);

const jpegSize = (b) => {
  if (!(b[0] === 0xff && b[1] === 0xd8)) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    const len = (b[i + 2] << 8) | b[i + 3];
    if (marker >= 0xc0 && marker <= 0xc3) return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8] };
    i += 2 + len;
  }
  return null;
};

// Column definitions of the task table, in order. `latest`, `meeting` and `outlook` are optional.
const excelColumns = (includeLatest, includeOutlook) => [
  ['nr', 9], ['task', 58], ['owner', 26], ['status', 15], ['prio', 11], ['due', 12], ['deadline', 18], ['link', 18],
  ...(includeOutlook ? [['meeting', 20], ['outlook', 12]] : []),
  ['created', 12], ['closed', 12], ['source', 30], ...(includeLatest ? [['latest', 48]] : []), ['feedback', 40], ['id', -1],
].map(([key, width]) => ({ key, width }));

const BASELINE_KEYS = ['id', 'status', 'owner', 'prio', 'due', 'deadline', 'link', 'task', 'feedback', 'meeting', 'outlook'];
const EXCEL_MAX_ROW = 5000;

/*
 * model: {
 *   project, tag, exportedAt (Date), today ('YYYY-MM-DD'), includeLatest, includeOutlook, autoApply, protect, version,
 *   status: { todo, progress, done, cancelled } (display names), prios: [names, highest first], prioNormal,
 *   rows: [{ id, nr, task, owner, owners: [], status, statusType, prio, due, deadline, link: { url, label }, created, closed, source, latest, feedback }],
 *   extraRows: [rows typed in Excel that were not taken over, same shape, without id],
 *   logo: { bytes, ext, w, h } | null,
 * }
 * Returns [{ name, data }] for zipFiles.
 */
const buildWorkbook = (model) => {
  const L = (k, v) => t('x.' + k, v);
  const cols = excelColumns(model.includeLatest, model.includeOutlook);
  const colOf = (key) => cols.findIndex((c) => c.key === key);
  const letter = (key) => colName(colOf(key));
  const sh = { overview: L('sheet.overview'), tasks: L('sheet.tasks'), metrics: L('sheet.metrics'), info: L('sheet.info'), meta: '_tcc' };
  const q = (name) => '\'' + name.replace(/'/g, '\'\'') + '\'';
  const rng = (key) => q(sh.tasks) + '!$' + letter(key) + '$5:$' + letter(key) + '$' + EXCEL_MAX_ROW;
  const S = model.status;
  const rows = model.rows.concat(model.extraRows || []);
  const today = model.today;
  const isOpen = (r) => r.statusType === 'TODO' || r.statusType === 'IN_PROGRESS';
  const files = [];

  /* --- Task sheet --- */
  const ts = new XSheet();
  ts.str(0, 1, L('tasksTitle', { project: model.project }), XS.sheetTitle);
  ts.height(1, 28);
  ts.str(0, 2, L(model.autoApply ? 'legendAuto' : 'legend') + (model.includeOutlook ? ' ' + L('legendOutlook') : ''), XS.legend);
  ts.merge(0, 2, cols.length - 2, 2, XS.legend);
  ts.height(2, 42);
  cols.forEach((c, i) => ts.str(i, 4, L('col.' + c.key), XS.head));
  ts.height(4, 30);
  const openStyle = (key, style) => (model.protect && EXCEL_EDITABLE.includes(key) ? XS_OPEN[style] ?? style : style);
  rows.forEach((r, k) => {
    const y = 5 + k;
    for (const [i, c] of cols.entries()) {
      const v = r[c.key];
      const u = (style) => openStyle(c.key, style);
      if (c.key === 'nr') ts.str(i, y, v, XS.nr);
      else if (c.key === 'due' || c.key === 'created' || c.key === 'closed') {
        if (v) ts.num(i, y, toSerial(v), u(XS.date));
        else ts.blank(i, y, u(XS.date));
      } else if (c.key === 'link') {
        if (r.link && r.link.url) ts.fx(i, y, 'HYPERLINK(' + xq(r.link.url) + ',' + xq(r.link.label || r.link.url) + ')', r.link.label || r.link.url, u(XS.link));
        else ts.blank(i, y, u(XS.link));
      } else if (c.key === 'feedback' || c.key === 'meeting' || c.key === 'outlook') ts.str(i, y, v, u(XS.input));
      else if (c.key === 'id') ts.str(i, y, v, XS.id);
      else if (c.key === 'task' || c.key === 'owner' || c.key === 'deadline' || c.key === 'source' || c.key === 'latest') ts.str(i, y, v, u(XS.wrap));
      else ts.str(i, y, v, u(XS.text));
    }
  });
  const lastRow = Math.max(5, 4 + rows.length);
  const lastCol = colName(cols.length - 1);
  const st = '$' + letter('status') + '5';
  const due = '$' + letter('due') + '5';
  const closedSt = 'OR(' + st + '=' + xq(S.done) + ',' + st + '=' + xq(S.cancelled) + ')';
  let prio = 1;
  const rule = (sqref, dxf, formula) => '<conditionalFormatting sqref="' + sqref + '"><cfRule type="expression" dxfId="' + dxf + '" priority="' + (prio++)
    + '"><formula>' + xesc(formula) + '</formula></cfRule></conditionalFormatting>';
  const dueCol = letter('due') + '5:' + letter('due') + EXCEL_MAX_ROW;
  const stCol = letter('status') + '5:' + letter('status') + EXCEL_MAX_ROW;
  const prCol = letter('prio') + '5:' + letter('prio') + EXCEL_MAX_ROW;
  const pr = '$' + letter('prio') + '5';
  const cf = [
    rule(stCol, XD.sTodo, st + '=' + xq(S.todo)), rule(stCol, XD.sProgress, st + '=' + xq(S.progress)),
    rule(stCol, XD.sDone, st + '=' + xq(S.done)), rule(stCol, XD.sCancelled, st + '=' + xq(S.cancelled)),
    rule(dueCol, XD.overdue, 'AND(ISNUMBER(' + due + '),' + due + '<TODAY(),NOT(' + closedSt + '))'),
    rule(dueCol, XD.soon, 'AND(ISNUMBER(' + due + '),' + due + '>=TODAY(),' + due + '<=TODAY()+7,NOT(' + closedSt + '))'),
    rule(prCol, XD.pHigh, 'OR(' + pr + '=' + xq(model.prios[0]) + ',' + pr + '=' + xq(model.prios[1]) + ')'),
    rule(prCol, XD.pMedium, pr + '=' + xq(model.prios[2])),
  ].join('');
  const listRef = (c, n) => q(sh.info) + '!$' + c + '$5:$' + c + '$' + (4 + n);
  const olCol = colOf('outlook') >= 0 ? letter('outlook') + '5:' + letter('outlook') + EXCEL_MAX_ROW : '';
  const dv = '<dataValidations count="' + (olCol ? 3 : 2) + '">'
    + (olCol ? '<dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="' + olCol + '"><formula1>' + xesc(xq(L('outlook.yes'))) + '</formula1></dataValidation>' : '')
    + '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="' + stCol + '"><formula1>' + xesc(listRef('H', 4)) + '</formula1></dataValidation>'
    + '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="' + prCol + '"><formula1>' + xesc(listRef('I', model.prios.length)) + '</formula1></dataValidation>'
    + '</dataValidations>';
  // Empty rows below the table take the style of their column: open where new items may be written.
  const colOpen = { task: XS.uWrap, owner: XS.uWrap, deadline: XS.uWrap, status: XS.uText, prio: XS.uText, due: XS.uDate, link: XS.uLink, meeting: XS.uInput, outlook: XS.uInput, feedback: XS.uInput };
  const tasksXml = ts.xml({
    tab: XL_COLORS.blue, grid: false, freeze: { row: 4, col: 2 }, cols: cols.map((c) => c.width), cf, dv, table: 'rId1',
    colStyles: model.protect ? cols.map((c) => colOpen[c.key]) : null, protect: model.protect ? XL_PROTECT_TABLE : '',
  });
  const tableXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="TCC_Tasks" displayName="TCC_Tasks" ref="A4:' + lastCol + lastRow
    + '" totalsRowShown="0"><autoFilter ref="A4:' + lastCol + lastRow + '"/><tableColumns count="' + cols.length + '">'
    + cols.map((c, i) => '<tableColumn id="' + (i + 1) + '" name="' + xesc(L('col.' + c.key)) + '"/>').join('')
    + '</tableColumns><tableStyleInfo name="TableStyleLight1" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>';

  /* --- Metrics (formulas with cached values computed here) --- */
  const ms = new XSheet();
  const M = q(sh.metrics);
  const open = (r) => isOpen(r);
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  const R = { st: rng('status'), due: rng('due'), cr: rng('created'), cl: rng('closed'), own: rng('owner'), pr: rng('prio') };
  const both = (crit) => 'COUNTIFS(' + R.st + ',' + xq(S.todo) + crit + ')+COUNTIFS(' + R.st + ',' + xq(S.progress) + crit + ')';
  ms.str(0, 1, L('sheet.metrics'), XS.sheetTitle);
  ms.height(1, 28);
  ms.str(0, 2, L('metricsNote'), XS.legend);
  ms.merge(0, 2, 10, 2, XS.legend);
  // Overview block A4:B10
  ms.str(0, 4, L('m.overview'), XS.section);
  ms.blank(1, 4, XS.section);
  const openRows = rows.filter(open);
  const kpi = [
    ['kpi.open', both(''), openRows.length],
    ['kpi.overdue', both(',' + R.due + ',"<"&TODAY()'), openRows.filter((r) => r.due && r.due < today).length],
    ['kpi.due7', both(',' + R.due + ',">="&TODAY(),' + R.due + ',"<="&TODAY()+7'), openRows.filter((r) => r.due && r.due >= today && r.due <= addDays(today, 7)).length],
    ['kpi.progress', 'COUNTIF(' + R.st + ',' + xq(S.progress) + ')', rows.filter((r) => r.statusType === 'IN_PROGRESS').length],
    ['kpi.done30', 'COUNTIFS(' + R.st + ',' + xq(S.done) + ',' + R.cl + ',">="&TODAY()-30)', rows.filter((r) => r.statusType === 'DONE' && r.closed && r.closed >= addDays(today, -30)).length],
  ];
  const aged = openRows.filter((r) => r.created);
  const openArr = '((' + R.st + '=' + xq(S.todo) + ')+(' + R.st + '=' + xq(S.progress) + '))*(' + R.cr + '<>"")';
  kpi.push(['kpi.age', 'IFERROR(ROUND(SUMPRODUCT(' + openArr + '*(TODAY()-' + R.cr + '))/SUMPRODUCT(' + openArr + '),0),0)',
    aged.length ? Math.round(aged.reduce((n, r) => n + days(r.created, today), 0) / aged.length) : 0]);
  kpi.forEach(([key, f, v], i) => {
    ms.str(0, 5 + i, key === 'kpi.progress' ? S.progress : L(key), XS.mLabel);
    ms.fx(1, 5 + i, f, v, XS.mNum);
  });
  // Status A12:B16
  ms.str(0, 12, L('m.status'), XS.section);
  ms.blank(1, 12, XS.section);
  const statusNames = [S.todo, S.progress, S.done, S.cancelled];
  const statusTypes = ['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'];
  const statusVals = statusTypes.map((ty) => rows.filter((r) => r.statusType === ty).length);
  statusNames.forEach((n, i) => {
    ms.str(0, 13 + i, n, XS.mLabel);
    ms.fx(1, 13 + i, 'COUNTIF(' + R.st + ',A' + (13 + i) + ')', statusVals[i], XS.mNum);
  });
  // Priority (open) A18:B22
  ms.str(0, 18, L('m.prio'), XS.section);
  ms.blank(1, 18, XS.section);
  const prioMain = [model.prios[1], model.prios[2], model.prios[3], model.prios[4]];
  const prioVals = prioMain.map((p) => openRows.filter((r) => r.prio === p).length);
  prioMain.forEach((p, i) => {
    ms.str(0, 19 + i, p, XS.mLabel);
    ms.fx(1, 19 + i, both(',' + R.pr + ',A' + (19 + i)), prioVals[i], XS.mNum);
  });
  // Age of open tasks A24:B28
  ms.str(0, 24, L('m.age'), XS.section);
  ms.blank(1, 24, XS.section);
  const ageDefs = [
    ['age.1', ',' + R.cr + ',">="&TODAY()-7', (d) => d <= 7],
    ['age.2', ',' + R.cr + ',"<"&TODAY()-7,' + R.cr + ',">="&TODAY()-30', (d) => d > 7 && d <= 30],
    ['age.3', ',' + R.cr + ',"<"&TODAY()-30,' + R.cr + ',">="&TODAY()-90', (d) => d > 30 && d <= 90],
    ['age.4', ',' + R.cr + ',"<"&TODAY()-90', (d) => d > 90],
  ];
  const ageVals = ageDefs.map(([, , test]) => aged.filter((r) => test(days(r.created, today))).length);
  ageDefs.forEach(([key, crit], i) => {
    ms.str(0, 25 + i, L(key), XS.mLabel);
    ms.fx(1, 25 + i, both(crit), ageVals[i], XS.mNum);
  });
  // Open per person D4:F…: ascending, so that the largest bar is on top
  ms.str(3, 4, L('m.owner'), XS.section);
  ms.blank(4, 4, XS.section);
  ms.blank(5, 4, XS.section);
  ms.str(3, 5, L('m.person'), XS.mHead);
  ms.str(4, 5, L('s.overdue'), XS.mHead);
  ms.str(5, 5, L('s.ontrack'), XS.mHead);
  const per = new Map();
  for (const r of openRows) {
    for (const o of r.owners) {
      const e = per.get(o) || { name: o, all: 0, late: 0 };
      e.all++;
      if (r.due && r.due < today) e.late++;
      per.set(o, e);
    }
  }
  let people = Array.from(per.values()).sort((a, b) => b.all - a.all || a.name.localeCompare(b.name)).slice(0, 12).reverse();
  if (!people.length) people = [{ name: '–', all: 0, late: 0 }];
  people.forEach((p, i) => {
    const y = 6 + i;
    const who = ',' + R.own + ',"*"&D' + y + '&"*"';
    ms.str(3, y, p.name, XS.mLabel);
    ms.fx(4, y, both(who + ',' + R.due + ',"<"&TODAY()'), p.late, XS.mNum);
    ms.fx(5, y, both(who) + '-E' + y, p.all - p.late, XS.mNum);
  });
  const pEnd = 5 + people.length;
  // Weeks H4:K17
  ms.str(7, 4, L('m.weeks'), XS.section);
  for (const c of [8, 9, 10]) ms.blank(c, 4, XS.section);
  ms.str(7, 5, L('m.week'), XS.mHead);
  ms.str(8, 5, L('s.new'), XS.mHead);
  ms.str(9, 5, L('s.done'), XS.mHead);
  ms.str(10, 5, L('s.open'), XS.mHead);
  const dow = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const weeks = [];
  for (let k = 0; k < 12; k++) {
    const start = addDays(today, -dow - 7 * (11 - k));
    const end = addDays(start, 7);
    const y = 6 + k;
    const w = {
      start,
      created: rows.filter((r) => r.created && r.created >= start && r.created < end).length,
      done: rows.filter((r) => r.statusType === 'DONE' && r.closed && r.closed >= start && r.closed < end).length,
      open: rows.filter((r) => r.created && r.created < end).length - rows.filter((r) => r.created && r.created < end && r.closed && r.closed < end).length,
    };
    weeks.push(w);
    ms.fx(7, y, 'TODAY()-WEEKDAY(TODAY(),3)-' + (7 * (11 - k)), toSerial(start), XS.mDate);
    ms.fx(8, y, 'COUNTIFS(' + R.cr + ',">="&H' + y + ',' + R.cr + ',"<"&H' + y + '+7)', w.created, XS.mNum);
    ms.fx(9, y, 'COUNTIFS(' + R.cl + ',">="&H' + y + ',' + R.cl + ',"<"&H' + y + '+7,' + R.st + ',' + xq(S.done) + ')', w.done, XS.mNum);
    ms.fx(10, y, 'COUNTIFS(' + R.cr + ',"<"&H' + y + '+7)-COUNTIFS(' + R.cr + ',"<"&H' + y + '+7,' + R.cl + ',"<"&H' + y + '+7)', w.open, XS.mNum);
  }
  const metricsXml = ms.xml({ tab: XL_COLORS.faint, grid: false, cols: [30, 10, 3, 30, 12, 12, 3, 14, 10, 10, 10], protect: model.protect ? XL_PROTECT : '' });

  /* --- Overview --- */
  const ov = new XSheet();
  const ovCols = [2, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 2];
  for (let c = 1; c <= 12; c++) ov.blank(c, 4, XS.band);
  ov.str(1, 2, L('title', { project: model.project }), XS.title);
  ov.merge(1, 2, 8, 2, XS.title);
  const pad = (n) => String(n).padStart(2, '0');
  const at = model.exportedAt;
  const stamp = pad(at.getDate()) + '.' + pad(at.getMonth() + 1) + '.' + at.getFullYear() + ' ' + pad(at.getHours()) + ':' + pad(at.getMinutes());
  ov.str(1, 3, L('subtitle', { date: stamp, n: rows.length, open: openRows.length }), XS.subtitle);
  ov.merge(1, 3, 8, 3, XS.subtitle);
  ov.height(1, 8);
  ov.height(2, 38);
  ov.height(3, 22);
  ov.height(4, 4);
  const tiles = [
    ['kpi.open', XS.kpiValue], ['kpi.overdue', XS.kpiRed], ['kpi.due7', XS.kpiAmber], ['kpi.progress', XS.kpiValue], ['kpi.done30', XS.kpiGreen], ['kpi.age', XS.kpiValue],
  ];
  tiles.forEach(([key, style], i) => {
    const c = 1 + 2 * i;
    ov.str(c, 5, key === 'kpi.progress' ? S.progress : L(key), XS.kpiLabel);
    ov.merge(c, 5, c + 1, 5, XS.kpiLabel);
    ov.fx(c, 6, M + '!B' + (5 + i), kpi[i][2], style);
    ov.merge(c, 6, c + 1, 6, style);
  });
  ov.height(5, 22);
  ov.height(6, 44);
  ov.str(1, 60, L('footer'), XS.legend);
  ov.merge(1, 60, 12, 60, XS.legend);
  const overviewXml = ov.xml({ tab: XL_COLORS.navy, grid: false, selected: true, cols: ovCols, drawing: 'rId1', protect: model.protect ? XL_PROTECT : '' });

  /* --- Info --- */
  const info = new XSheet();
  info.str(0, 1, L('sheet.info'), XS.sheetTitle);
  info.height(1, 28);
  const lines = L('infoText', { review: L(model.autoApply ? 'info.auto' : 'info.review') }).split('\n');
  if (model.includeOutlook) lines.splice(lines.length - 1, 0, L('info.outlook'));
  if (model.protect) lines.splice(lines.length - 1, 0, L('info.protect'));
  lines.forEach((line, i) => {
    info.str(0, 3 + i, line, XS.info);
    info.merge(0, 3 + i, 5, 3 + i, XS.info);
    info.height(3 + i, line.length > 110 ? 30 : 16);
  });
  info.str(7, 4, L('col.status'), XS.section);
  statusNames.forEach((n, i) => info.str(7, 5 + i, n, XS.mLabel));
  info.str(8, 4, L('col.prio'), XS.section);
  model.prios.forEach((n, i) => info.str(8, 5 + i, n, XS.mLabel));
  const infoXml = info.xml({ tab: XL_COLORS.faint, grid: false, cols: [24, 24, 24, 24, 24, 24, 3, 18, 14], protect: model.protect ? XL_PROTECT : '' });

  /* --- Meta (very hidden): what was exported, to detect changes made in Excel --- */
  const meta = new XSheet();
  const metaPairs = [['tasks-command-center', model.version], ['project', model.tag], ['exported', model.exportedAt.toISOString()],
    ['sheet', sh.tasks], ['columns', cols.map((c) => c.key).join(',')], ['lang', C.lang]];
  metaPairs.forEach(([k, v], i) => {
    meta.str(0, 1 + i, k, XS.def);
    meta.str(1, 1 + i, v, XS.def);
  });
  BASELINE_KEYS.forEach((k, i) => meta.str(i, 9, k, XS.def));
  model.rows.forEach((r, n) => BASELINE_KEYS.forEach((k, i) => meta.str(i, 10 + n, k === 'link' ? (r.link && r.link.url) || '' : r[k] || '', XS.def)));
  const metaXml = meta.xml({ protect: model.protect ? XL_PROTECT : '' });

  /* --- Charts --- */
  const MR = (c, r1, r2) => M + '!$' + c + '$' + r1 + ':$' + c + '$' + r2;
  const weekLabels = weeks.map((w) => toSerial(w.start));
  const charts = [
    doughnutChart({
      title: L('ch.status'), cat: { ref: MR('A', 13, 16), values: statusNames }, val: { ref: MR('B', 13, 16), values: statusVals },
      colors: [XL_COLORS.todo, XL_COLORS.progress, XL_COLORS.done, XL_COLORS.cancelled],
    }),
    barChart({
      title: L('ch.owner'), dir: 'bar', stacked: true, gap: 40, cat: { ref: MR('D', 6, pEnd), values: people.map((p) => p.name) },
      series: [
        { name: L('s.overdue'), ref: MR('E', 6, pEnd), values: people.map((p) => p.late), color: XL_COLORS.red },
        { name: L('s.ontrack'), ref: MR('F', 6, pEnd), values: people.map((p) => p.all - p.late), color: XL_COLORS.blue },
      ],
    }),
    barChart({
      title: L('ch.flow'), dir: 'col', cat: { ref: MR('H', 6, 17), values: weekLabels, kind: 'num' }, dateFormat: 'd mmm', gap: 80,
      series: [
        { name: L('s.new'), ref: MR('I', 6, 17), values: weeks.map((w) => w.created), color: XL_COLORS.blue },
        { name: L('s.done'), ref: MR('J', 6, 17), values: weeks.map((w) => w.done), color: XL_COLORS.done },
      ],
    }),
    lineChart({
      title: L('ch.backlog'), cat: { ref: MR('H', 6, 17), values: weekLabels, kind: 'num' }, dateFormat: 'd mmm',
      series: [{ name: L('s.open'), ref: MR('K', 6, 17), values: weeks.map((w) => w.open), color: XL_COLORS.navy }],
    }),
    barChart({
      title: L('ch.prio'), dir: 'col', cat: { ref: MR('A', 19, 22), values: prioMain },
      series: [{ name: L('s.open'), ref: MR('B', 19, 22), values: prioVals, color: XL_COLORS.blue }],
      pointColors: [XL_COLORS.red, XL_COLORS.amber, XL_COLORS.blue, XL_COLORS.faint],
    }),
    barChart({
      title: L('ch.age'), dir: 'col', cat: { ref: MR('A', 25, 28), values: ageDefs.map(([key]) => L(key)) },
      series: [{ name: L('s.open'), ref: MR('B', 25, 28), values: ageVals, color: XL_COLORS.blue }],
      pointColors: ['10B981', '84CC16', 'F59E0B', 'EF4444'],
    }),
  ];
  const anchors = [[1, 8, 7, 25], [7, 8, 13, 25], [1, 26, 7, 42], [7, 26, 13, 42], [1, 43, 7, 59], [7, 43, 13, 59]];
  const frame = (i, a) => '<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>' + a[0] + '</xdr:col><xdr:colOff>' + (a[0] === 7 ? 76200 : 0)
    + '</xdr:colOff><xdr:row>' + a[1] + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>' + a[2] + '</xdr:col><xdr:colOff>' + 0
    + '</xdr:colOff><xdr:row>' + a[3] + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="'
    + (i + 2) + '" name="Chart ' + (i + 1) + '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>'
    + '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId'
    + (i + 1) + '"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>';
  let picture = '';
  const drawingRels = charts.map((c, i) => [XR.chart, '../charts/chart' + (i + 1) + '.xml']);
  if (model.logo) {
    const maxW = 1800000;
    const maxH = 440000;
    const scale = Math.min(maxW / model.logo.w, maxH / model.logo.h);
    const cx = Math.round(model.logo.w * scale);
    const cy = Math.round(model.logo.h * scale);
    drawingRels.push([XR.image, '../media/logo.' + model.logo.ext]);
    picture = '<xdr:absoluteAnchor><xdr:pos x="' + Math.max(0, 10250000 - cx) + '" y="' + Math.round(101600 + (482600 + 279400 - cy) / 2) + '"/><xdr:ext cx="' + cx + '" cy="' + cy + '"/>'
      + '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="20" name="Logo"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>'
      + '<xdr:blipFill><a:blip r:embed="rId' + drawingRels.length + '"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>'
      + '<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic>'
      + '<xdr:clientData/></xdr:absoluteAnchor>';
  }
  const drawingXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + charts.map((c, i) => frame(i, anchors[i])).join('') + picture + '</xdr:wsDr>';

  /* --- Package --- */
  const sheets = [[sh.overview, overviewXml], [sh.tasks, tasksXml], [sh.metrics, metricsXml], [sh.info, infoXml], [sh.meta, metaXml]];
  const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
    + '<Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>'
    + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')
    + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    + '<Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'
    + '<Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>'
    + '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>'
    + charts.map((c, i) => '<Override PartName="/xl/charts/chart' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>').join('')
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
    + '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';
  const workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<workbookPr defaultThemeVersion="164011"/><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="28800" windowHeight="16000" activeTab="0"/></bookViews><sheets>'
    + sheets.map((s, i) => '<sheet name="' + xesc(s[0]) + '" sheetId="' + (i + 1) + '"' + (s[0] === sh.meta ? ' state="veryHidden"' : '') + ' r:id="rId' + (i + 1) + '"/>').join('')
    + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
  const wbRels = xlRels([...sheets.map((s, i) => [XR.sheet, 'worksheets/sheet' + (i + 1) + '.xml']), [XR.styles, 'styles.xml'], [XR.theme, 'theme/theme1.xml']]);
  const iso = model.exportedAt.toISOString().replace(/\.\d+Z$/, 'Z');
  const core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
    + '<dc:title>' + xesc(L('title', { project: model.project })) + '</dc:title><dc:creator>Tasks Command Center</dc:creator>'
    + '<dcterms:created xsi:type="dcterms:W3CDTF">' + iso + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + iso + '</dcterms:modified></cp:coreProperties>';
  const app = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Tasks Command Center</Application></Properties>';
  files.push({ name: '[Content_Types].xml', data: ct });
  files.push({ name: '_rels/.rels', data: xlRels([[XR.doc, 'xl/workbook.xml'], [XR.core, 'docProps/core.xml'], [XR.app, 'docProps/app.xml']]) });
  files.push({ name: 'docProps/core.xml', data: core }, { name: 'docProps/app.xml', data: app });
  files.push({ name: 'xl/workbook.xml', data: workbook }, { name: 'xl/_rels/workbook.xml.rels', data: wbRels });
  files.push({ name: 'xl/styles.xml', data: XL_STYLES }, { name: 'xl/theme/theme1.xml', data: XL_THEME });
  sheets.forEach((s, i) => files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: s[1] }));
  files.push({ name: 'xl/worksheets/_rels/sheet1.xml.rels', data: xlRels([[XR.drawing, '../drawings/drawing1.xml']]) });
  files.push({ name: 'xl/worksheets/_rels/sheet2.xml.rels', data: xlRels([[XR.table, '../tables/table1.xml']]) });
  files.push({ name: 'xl/tables/table1.xml', data: tableXml });
  files.push({ name: 'xl/drawings/drawing1.xml', data: drawingXml }, { name: 'xl/drawings/_rels/drawing1.xml.rels', data: xlRels(drawingRels) });
  charts.forEach((c, i) => files.push({ name: 'xl/charts/chart' + (i + 1) + '.xml', data: c }));
  if (model.logo) files.push({ name: 'xl/media/logo.' + model.logo.ext, data: model.logo.bytes });
  return files;
};

/* ---------- Excel: reading a workbook back ---------- */

const xmlAttr = (tag, name) => {
  const m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag);
  return m ? xunesc(m[1]) : null;
};

const xmlTexts = (xml) => {
  const parts = [];
  const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g;
  let m;
  const clean = xml.replace(/<rPh[\s\S]*?<\/rPh>/g, '');
  while ((m = re.exec(clean))) parts.push(m[1] ? xunesc(m[1]) : '');
  return parts.join('');
};

// files: Map from unzipFiles. Returns { sheets: Map(name → { rows: Map(row → Map(col → { v, f, s })) }), date1904 }
const readWorkbook = (files) => {
  const text = (name) => (files.has(name) ? fromUtf8(files.get(name)) : '');
  const wb = text('xl/workbook.xml');
  if (!wb) throw new Error('no workbook');
  const date1904 = /date1904="(1|true)"/.test(wb);
  const rels = new Map();
  for (const m of text('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*>/g)) rels.set(xmlAttr(m[0], 'Id'), xmlAttr(m[0], 'Target'));
  const shared = [];
  const sst = text('xl/sharedStrings.xml');
  for (const m of sst.matchAll(/<si>([\s\S]*?)<\/si>/g)) shared.push(xmlTexts(m[1]));
  const sheets = new Map();
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = xmlAttr(m[0], 'name');
    const target = rels.get(xmlAttr(m[0], 'r:id')) || '';
    const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
    const xml = text(path);
    const rows = new Map();
    for (const c of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1];
      const ref = /\br="([A-Z]+)(\d+)"/.exec(attrs);
      if (!ref) continue;
      const type = xmlAttr(' ' + attrs, 't');
      const body = c[2] || '';
      const fm = /<f(?:\s[^>]*)?>([\s\S]*?)<\/f>/.exec(body);
      const vm = /<v>([\s\S]*?)<\/v>/.exec(body);
      let v = null;
      if (type === 's') v = vm ? shared[+vm[1]] ?? '' : '';
      else if (type === 'inlineStr') v = xmlTexts(body);
      else if (type === 'str' || type === 'e') v = vm ? xunesc(vm[1]) : '';
      else if (type === 'b') v = vm ? vm[1] === '1' : null;
      else if (vm) v = Number(vm[1]);
      const row = +ref[2];
      if (!rows.has(row)) rows.set(row, new Map());
      rows.get(row).set(colIndex(ref[1]), { v, f: fm ? xunesc(fm[1]) : null, s: xmlAttr(' ' + attrs, 's') });
    }
    sheets.set(name, { rows, hidden: xmlAttr(m[0], 'state') });
  }
  return { sheets, date1904 };
};

/* ---------- Task text: link, number, deadline, owners ---------- */

const linkSegmentRe = () => (C.link ? new RegExp('\\s*' + escapeRegExp(C.link) + '\\s*(\\[([^\\]]*)\\]\\(([^)\\s]+)\\)|(https?:\\/\\/[^\\s)]+))', 'u') : null);

const linkOf = (desc) => {
  const re = linkSegmentRe();
  const m = re && re.exec(desc || '');
  if (!m) return null;
  return m[3] ? { url: m[3], label: m[2] || m[3] } : { url: m[4], label: m[4] };
};

const autoLabel = (url) => {
  const u = String(url || '').trim();
  let m = /\/_workitems\/edit\/(\d+)/.exec(u);
  if (m) return 'DevOps ' + m[1];
  m = /\/browse\/([A-Z][A-Z0-9_]*-\d+)/.exec(u);
  if (m) return m[1];
  m = /github\.com\/[^/]+\/[^/]+\/(?:issues|pull)\/(\d+)/.exec(u);
  if (m) return 'GitHub #' + m[1];
  m = /^https?:\/\/([^/]+)/.exec(u);
  return m ? m[1].replace(/^www\./, '') : u;
};

const linkSegment = (url, label) => C.link + ' [' + String(label || autoLabel(url)).replace(/[[\]]/g, '') + '](' + String(url).trim().replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29') + ')';

// Inserts the link before the owners, or before trailing tags, or at the end. Empty url removes it.
const setLinkInDescription = (desc, url, label) => {
  const re = linkSegmentRe();
  if (!re) return desc;
  const base = desc.replace(re, '');
  if (!url) return base;
  const seg = linkSegment(url, label);
  if (C.marker) {
    const at = base.indexOf(C.marker);
    if (at >= 0) return base.slice(0, at).replace(/\s+$/, '') + ' ' + seg + ' ' + base.slice(at);
  }
  const tail = /(?:\s+#[^\s#]+)+\s*$/u.exec(base);
  if (tail) return base.slice(0, tail.index).replace(/\s+$/, '') + ' ' + seg + base.slice(tail.index);
  return base.replace(/\s+$/, '') + ' ' + seg;
};

const numberOf = (desc) => {
  const m = /^\s*\*\*([A-Z]{1,4}\d+)\b/.exec(desc || '');
  return m ? m[1] : '';
};

const numberSortKey = (nr) => {
  const m = /^([A-Z]+)(\d+)$/.exec(nr || '');
  return m ? m[1] + String(m[2]).padStart(8, '0') : '~' + (nr || '');
};

// Replaces the text of the task (inside the bold part, after the number).
const setTaskText = (desc, text) => {
  const m = /^(\s*\*\*)([A-Z]{1,4}\d+\s+)?([\s\S]*?)(\*\*)/.exec(desc);
  if (m) return m[1] + (m[2] || '') + text.replace(/\*/g, '') + m[4] + desc.slice(m[0].length);
  const cut = /\s(?:\*\(|👤|#|🔗)/u.exec(desc);
  return text + (cut ? desc.slice(cut.index) : '');
};

const setDeadline = (desc, text) => {
  if (!C.deadlineRe) return desc;
  const seg = text ? '*(' + C.deadline + ' ' + text + ')*' : '';
  if (C.deadlineRe.test(desc)) return desc.replace(C.deadlineRe, seg).replace(/\s{2,}/g, ' ').trim();
  if (!seg) return desc;
  const bold = /^\s*\*\*[\s\S]*?\*\*/.exec(desc);
  if (bold) return desc.slice(0, bold[0].length) + ' ' + seg + desc.slice(bold[0].length);
  return seg + ' ' + desc;
};

// Replaces the owners with the given owner segment parts (wikilinks or [placeholders]).
const setOwnersInDescription = (desc, parts) => {
  if (!C.owners) return desc;
  const seg = parts.length ? C.marker + ' ' + parts.join(', ') : '';
  const m = C.owners.exec(desc);
  if (m) {
    const before = desc.slice(0, m.index).replace(/\s+$/, '');
    const after = desc.slice(m.index + m[0].length);
    return (seg ? before + ' ' + seg : before) + after;
  }
  if (!seg) return desc;
  const tail = /(?:\s+#[^\s#]+)+\s*$/u.exec(desc);
  if (tail) return desc.slice(0, tail.index).replace(/\s+$/, '') + ' ' + seg + desc.slice(tail.index);
  return desc.replace(/\s+$/, '') + ' ' + seg;
};

const blockIdOf = (task) => String(task.blockLink || '').trim().replace(/^\^/, '');

const childLines = (lines, i) => lines.slice(i + 1, notePosition(lines, i).index);

const sourceTitle = (path) => {
  const base = String(path).split('/').pop().replace(/\.md$/, '');
  const m = /^(\d{4})-(\d{2})-(\d{2})_[^_]+_(.+)$/.exec(base);
  return m ? m[4] + ' (' + m[3] + '.' + m[2] + '.' + m[1] + ')' : base;
};

const plainLinks = (s) => String(s).replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]]+)\]\]/g, '$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');

const STATUS_WORDS = {
  TODO: ['offen', 'open', 'todo', 'to do', 'neu', 'new', 'on hold', 'wartet', 'waiting', 'geplant', 'planned'],
  IN_PROGRESS: ['in bearbeitung', 'in arbeit', 'in progress', 'läuft', 'laeuft', 'doing', 'wip', 'begonnen', 'started'],
  DONE: ['erledigt', 'done', 'fertig', 'abgeschlossen', 'closed', 'completed', 'complete', 'ok'],
  CANCELLED: ['verworfen', 'obsolet', 'obsolete', 'cancelled', 'canceled', 'gestrichen', 'abgebrochen', 'nicht mehr relevant', 'entfällt', 'entfaellt'],
};

const PRIO_WORDS = {
  0: ['höchste', 'hoechste', 'highest', 'kritisch', 'critical', 'prio 0'],
  1: ['hoch', 'high', 'wichtig', 'prio 1', 'dringend', 'urgent'],
  2: ['mittel', 'medium', 'prio 2'],
  3: ['normal', '', 'prio 3'],
  4: ['niedrig', 'low', 'prio 4'],
  5: ['niedrigste', 'lowest', 'prio 5'],
};

const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const normKey = (s) => norm(s).toLowerCase();
// "Yes" in the column Outlook.
const isYes = (s) => /^(ja|j|yes|y|x|✓|✔)$/i.test(norm(s)) || (!!norm(s) && normKey(s) === normKey(t('x.outlook.yes')));

const splitNames = (s) => norm(s).split(/\s*(?:[,;/&+]|\bund\b|\band\b)\s*/i).map((x) => x.trim()).filter(Boolean);

/* ---------- Excel: modals ---------- */

class ExcelImportModal extends Modal {
  constructor(app, data, done) {
    super(app);
    this.data = data;
    this.done = done;
    this.result = null;
  }
  onOpen() {
    const { contentEl, data } = this;
    this.modalEl.addClass('tcc-excel-modal');
    this.titleEl.setText(t('excel.modal.title', { project: data.project }));
    contentEl.createDiv({ cls: 'tcc-excel-file', text: t('excel.modal.file', { file: data.file, time: data.time }) });
    const checks = [];
    if (!data.items.length) contentEl.createDiv({ cls: 'tcc-excel-empty', text: t('excel.modal.empty') });
    const list = contentEl.createDiv({ cls: 'tcc-excel-list' });
    for (const item of data.items) {
      const box = list.createDiv({ cls: 'tcc-excel-item' + (item.conflict ? ' is-conflict' : '') });
      const head = box.createEl('label', { cls: 'tcc-excel-head' });
      const cb = head.createEl('input', { attr: { type: 'checkbox' } });
      cb.checked = !item.conflict;
      checks.push([cb, item]);
      head.createSpan({ cls: 'tcc-excel-title', text: item.type === 'new' ? t('excel.modal.new') + ': ' + item.title : item.title });
      const ul = box.createEl('ul');
      for (const line of item.lines) ul.createEl('li', { cls: line.warn ? 'is-warn' : '', text: line.text });
    }
    if (data.missing) contentEl.createDiv({ cls: 'tcc-excel-note', text: t('excel.modal.missing', { n: data.missing }) });
    if (data.notFound.length) contentEl.createDiv({ cls: 'tcc-excel-note', text: t('excel.modal.notFound', { ids: data.notFound.join(', ') }) });
    const bar = contentEl.createDiv({ cls: 'modal-button-container' });
    const ok = bar.createEl('button', { cls: 'mod-cta' });
    const count = () => ok.setText(t('excel.modal.apply', { n: checks.filter(([c]) => c.checked).length }));
    count();
    for (const [c] of checks) c.addEventListener('change', count);
    ok.addEventListener('click', () => {
      this.result = checks.filter(([c]) => c.checked).map(([, item]) => item);
      this.close();
    });
    bar.createEl('button', { text: t('modal.cancel') }).addEventListener('click', () => this.close());
  }
  onClose() {
    this.contentEl.empty();
    this.done(this.result);
  }
}

class LinkModal extends Modal {
  constructor(app, current, done) {
    super(app);
    this.current = current;
    this.done = done;
    this.result = null;
  }
  onOpen() {
    const { contentEl } = this;
    this.titleEl.setText(t('link.title'));
    contentEl.createDiv({ cls: 'tcc-note-label', text: t('link.label') });
    const url = contentEl.createEl('input', { cls: 'tcc-link-input', attr: { type: 'text', placeholder: t('label.linkPlaceholder') } });
    url.value = (this.current && this.current.url) || '';
    const cap = contentEl.createEl('input', { cls: 'tcc-link-input', attr: { type: 'text', placeholder: t('link.caption') } });
    cap.value = this.current && this.current.label !== this.current.url ? this.current.label : '';
    const finish = () => {
      this.result = { url: url.value.trim(), label: cap.value.trim() };
      this.close();
    };
    for (const el of [url, cap]) {
      el.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && !ev.isComposing) {
          ev.preventDefault();
          finish();
        }
      });
    }
    const bar = contentEl.createDiv({ cls: 'modal-button-container' });
    bar.createEl('button', { cls: 'mod-cta', text: t('modal.save') }).addEventListener('click', finish);
    bar.createEl('button', { text: t('modal.cancel') }).addEventListener('click', () => this.close());
    window.setTimeout(() => url.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
    this.done(this.result);
  }
}

/* ---------- Excel: sync with the project files ---------- */

const nodeModule = (name) => {
  if (!Platform.isDesktop) return null;
  return require(name);
};

class ExcelSync {
  constructor(plugin) {
    this.plugin = plugin;
    this.app = plugin.app;
    this.state = null;
    this.busy = new Set();
    this.notified = new Map();
    this.notices = new Map();
    plugin.register(() => {
      for (const n of this.notices.values()) n.hide();
    });
  }

  get fs() {
    return nodeModule('fs');
  }

  stateFile() {
    return this.plugin.manifest.dir + '/excel-state.json';
  }

  async loadState() {
    if (this.state) return this.state;
    try {
      this.state = JSON.parse(await this.app.vault.adapter.read(this.stateFile()));
    } catch {
      this.state = {};
    }
    return this.state;
  }

  async saveState() {
    await this.app.vault.adapter.write(this.stateFile(), JSON.stringify(this.state || {}, null, 1));
  }

  configured() {
    const map = this.plugin.settings.excel || {};
    return Object.keys(map).filter((tag) => map[tag] && String(map[tag].path || '').trim());
  }

  resolvePath(p) {
    const os = nodeModule('os');
    const s = String(p || '').trim();
    return os && (s === '~' || s.startsWith('~/')) ? os.homedir() + s.slice(1) : s;
  }

  fileName(p) {
    return String(p).split(/[\\/]/).pop();
  }

  async project(tag) {
    return (await this.plugin.projectEntries()).find((p) => p.tag === tag) || null;
  }

  /* --- rows from the vault --- */

  async rows(tag) {
    const tasks = this.plugin.tasksOf(this.plugin.tasksPlugin()).filter((x) => (x.tags || []).includes(tag));
    const byFile = new Map();
    for (const x of tasks) {
      if (!byFile.has(x.path)) byFile.set(x.path, []);
      byFile.get(x.path).push(x);
    }
    const rows = [];
    for (const [path, list] of byFile) {
      const file = this.app.vault.getFileByPath(path);
      const lines = file ? (await this.app.vault.cachedRead(file)).split(/\r?\n/) : [];
      for (const task of list) {
        const i = findTaskLine(lines, task);
        rows.push(this.rowOf(task, i >= 0 ? childLines(lines, i) : []));
      }
    }
    rows.sort((a, b) => numberSortKey(a.nr).localeCompare(numberSortKey(b.nr)) || a.task.localeCompare(b.task));
    return rows;
  }

  rowOf(task, history) {
    const desc = task.description || '';
    const nr = numberOf(desc);
    const day = (m) => (m && typeof m.isValid === 'function' && m.isValid() ? m.format('YYYY-MM-DD') : '');
    const owners = ownerTokens(desc).map((o) => o.replace(/^\[([^\]]*)\]$/, '$1'));
    const base = (o) => (C.uncertainRe ? o.replace(C.uncertainRe, '') : o);
    const skip = [C.source, this.plugin.settings.todoSourceLabel].filter(Boolean);
    const latest = history.map((l) => l.replace(/^\s*[-*+]\s+/, '').trim())
      .filter((l) => l && !/ ⏱ \d+ min/u.test(l) && !skip.some((s) => l.includes(' ' + s + ':'))).pop() || '';
    const id = blockIdOf(task) || 'h:' + crc32(utf8(task.path + '|' + (task.originalMarkdown || ''))).toString(36);
    const link = linkOf(desc);
    return {
      id, nr,
      task: plainLinks(plainTitle(coreText(desc)).replace(/^[A-Z]{1,4}\d+\s+/, '')).replace(/\s+/g, ' ').trim(),
      owner: owners.join(', '),
      owners: owners.map(base).filter(Boolean),
      status: task.status.name, statusType: task.status.type,
      prio: t('prio.' + (PRIO[task.priority] || PRIO['3'])[0]),
      due: day(task.dueDate), deadline: deadlineOf(desc), link: link || null,
      created: day(task.createdDate), closed: day(task.doneDate) || day(task.cancelledDate),
      source: sourceTitle(task.path),
      latest: plainLinks(latest).slice(0, 400), feedback: '',
      path: task.path,
    };
  }

  async statusNames() {
    const out = { todo: 'Todo', progress: 'In Progress', done: 'Done', cancelled: 'Cancelled', list: [] };
    try {
      const raw = await this.app.vault.adapter.read(this.app.vault.configDir + '/plugins/' + TASKS_ID + '/data.json');
      const s = JSON.parse(raw).statusSettings || {};
      out.list = [].concat(s.coreStatuses || [], s.customStatuses || []);
    } catch {
      out.list = [];
    }
    if (!out.list.length) {
      out.list = [{ symbol: ' ', name: 'Todo', type: 'TODO' }, { symbol: 'x', name: 'Done', type: 'DONE' },
        { symbol: '/', name: 'In Progress', type: 'IN_PROGRESS' }, { symbol: '-', name: 'Cancelled', type: 'CANCELLED' }];
    }
    const first = (type, def) => (out.list.find((x) => x.type === type) || { name: def }).name;
    out.todo = first('TODO', 'Todo');
    out.progress = first('IN_PROGRESS', 'In Progress');
    out.done = first('DONE', 'Done');
    out.cancelled = first('CANCELLED', 'Cancelled');
    return out;
  }

  async logo(tag) {
    const cfg = (this.plugin.settings.excel || {})[tag] || {};
    const path = String(cfg.logo || this.plugin.settings.excelLogo || '').trim();
    if (!path) return null;
    const file = this.app.vault.getFileByPath(path);
    if (!file) return null;
    const bytes = new Uint8Array(await this.app.vault.readBinary(file));
    const png = pngSize(bytes);
    const jpg = png ? null : jpegSize(bytes);
    const size = png || jpg;
    return size ? { bytes, ext: png ? 'png' : 'jpeg', w: size.w, h: size.h } : null;
  }

  /* --- reading the file --- */

  async readFile(path) {
    const fs = this.fs;
    if (!fs || !fs.existsSync(path)) return null;
    const stat = fs.statSync(path);
    const bytes = new Uint8Array(fs.readFileSync(path));
    let parsed;
    try {
      parsed = this.parse(readWorkbook(await unzipFiles(bytes)));
    } catch {
      parsed = null;
    }
    return { mtime: stat.mtimeMs, size: stat.size, parsed };
  }

  // Our workbook → { meta, rows: [{ row, values }], baseline: Map(id → values) }, or null if the file is not ours.
  parse(wb) {
    const meta = wb.sheets.get('_tcc');
    if (!meta) return null;
    const cell = (sheet, r, c) => {
      const row = sheet.rows.get(r);
      const x = row && row.get(c);
      return x ? x.v : null;
    };
    const info = {};
    for (let r = 1; r <= 8; r++) {
      const k = cell(meta, r, 0);
      if (k) info[k] = String(cell(meta, r, 1) ?? '');
    }
    if (!('tasks-command-center' in info)) return null;
    const labels = new Map();
    for (const lang of ['en', 'de']) {
      for (const key of ['nr', 'task', 'owner', 'status', 'prio', 'due', 'deadline', 'link', 'meeting', 'outlook', 'created', 'closed', 'source', 'latest', 'feedback', 'id']) {
        labels.set(normKey(I18N[lang]['x.col.' + key]), key);
      }
    }
    let sheet = wb.sheets.get(info.sheet);
    let headRow = 0;
    const findHead = (sh) => {
      for (let r = 1; r <= 12; r++) {
        const row = sh.rows.get(r);
        if (!row) continue;
        const hits = Array.from(row.values()).filter((c) => labels.has(normKey(c.v))).length;
        if (hits >= 5) return r;
      }
      return 0;
    };
    if (sheet) headRow = findHead(sheet);
    if (!headRow) {
      for (const sh of wb.sheets.values()) {
        headRow = findHead(sh);
        if (headRow) {
          sheet = sh;
          break;
        }
      }
    }
    if (!sheet || !headRow) return null;
    const head = new Map();
    for (const [c, x] of sheet.rows.get(headRow)) if (labels.has(normKey(x.v))) head.set(c, labels.get(normKey(x.v)));
    const value = (key, x) => {
      if (!x) return '';
      if (key === 'due' || key === 'created' || key === 'closed') {
        if (typeof x.v === 'number') return fromSerial(x.v, wb.date1904);
        const s = norm(x.v);
        let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
        if (m) return m[0];
        m = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/.exec(s);
        if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
        return s ? '?' + s : '';
      }
      if (key === 'meeting' && typeof x.v === 'number') return fromSerialTime(x.v, wb.date1904);
      if (key === 'link') {
        const f = x.f && /HYPERLINK\(\s*"((?:[^"]|"")*)"/i.exec(x.f);
        if (f) return f[1].replace(/""/g, '"');
        const s = norm(x.v);
        return /^https?:\/\//i.test(s) ? s : '';
      }
      return x.v === null || x.v === undefined ? '' : norm(typeof x.v === 'number' ? String(x.v) : x.v);
    };
    const rows = [];
    for (const r of Array.from(sheet.rows.keys()).filter((r) => r > headRow).sort((a, b) => a - b)) {
      const cells = sheet.rows.get(r);
      const values = {};
      for (const [c, key] of head) values[key] = value(key, cells.get(c));
      if (Object.entries(values).some(([k, v]) => v && k !== 'id')) rows.push({ row: r, values });
    }
    const baseline = new Map();
    for (let r = 10; r < 10 + 20000; r++) {
      if (!meta.rows.has(r)) break;
      const v = {};
      BASELINE_KEYS.forEach((k, i) => {
        v[k] = norm(cell(meta, r, i) ?? '');
      });
      if (v.id) baseline.set(v.id, v);
    }
    return { meta: info, rows, baseline };
  }

  /* --- changes in Excel compared to the last export --- */

  statusType(name, statuses) {
    const k = normKey(name);
    const own = statuses.list.find((x) => normKey(x.name) === k);
    if (own) return own.type;
    for (const [type, words] of Object.entries(STATUS_WORDS)) if (words.includes(k)) return type;
    return null;
  }

  prioCode(name) {
    const k = normKey(name);
    for (const [code, words] of Object.entries(PRIO_WORDS)) {
      if (words.includes(k) || normKey(t('prio.' + PRIO[code][0])) === k) return code;
    }
    return null;
  }

  ownerSet(s) {
    const base = (o) => (C.uncertainRe ? o.replace(C.uncertainRe, '') : o);
    return splitNames(s).map((x) => normKey(base(x.replace(/^\[([^\]]*)\]$/, '$1')))).sort().join('|');
  }

  same(key, a, b, statuses) {
    if (key === 'status') return (this.statusType(a, statuses) || normKey(a)) === (this.statusType(b, statuses) || normKey(b));
    if (key === 'prio') return (this.prioCode(a) || normKey(a)) === (this.prioCode(b) || normKey(b));
    if (key === 'owner') return this.ownerSet(a) === this.ownerSet(b);
    return norm(a) === norm(b);
  }

  async proposals(tag, file) {
    const statuses = await this.statusNames();
    const parsed = file.parsed;
    const st = (await this.loadState())[tag] || {};
    // What was taken over (or turned down) since the last export counts as baseline, so nothing is offered twice.
    const applied = st.applied || {};
    const events = st.events || {};
    const current = new Map((await this.rows(tag)).map((r) => [r.id, r]));
    const items = [];
    const notFound = [];
    const seen = new Set();
    const fields = ['status', 'owner', 'prio', 'due', 'deadline', 'link', 'task'];
    const label = { status: 'x.col.status', owner: 'x.col.owner', prio: 'x.col.prio', due: 'x.col.due', deadline: 'x.col.deadline', link: 'x.col.link', task: 'x.col.task', created: 'x.col.created' };
    const show = (key, v) => ((key === 'due' || key === 'created') && v && v[0] !== '?' ? moment(v).format(C.dateFmt) : v) || '–';
    const people = await this.plugin.people(tag, (await this.project(tag) || {}).name);
    for (const { values } of parsed.rows) {
      const id = values.id;
      if (id && parsed.baseline.has(id)) {
        seen.add(id);
        const base = { ...parsed.baseline.get(id), ...((applied.rows || {})[id] || {}) };
        const vault = current.get(id);
        if (!vault) {
          notFound.push(base.id);
          continue;
        }
        const vaultValues = { ...vault, link: vault.link ? vault.link.url : '' };
        const changes = [];
        for (const key of fields) {
          const to = values[key] ?? '';
          if (this.same(key, to, base[key], statuses)) continue;
          if (key === 'due' && to && to[0] === '?') continue;
          if (key === 'status' && !this.statusType(to, statuses)) continue;
          if (key === 'prio' && !this.prioCode(to)) continue;
          if (key === 'deadline' && !C.deadline) continue;
          if (key === 'link' && !C.link) continue;
          if (key === 'owner' && !C.marker) continue;
          const conflict = !this.same(key, vaultValues[key], base[key], statuses) && !this.same(key, vaultValues[key], to, statuses);
          changes.push({ key, from: base[key], to, conflict, vault: vaultValues[key] });
        }
        const fb = norm(values.feedback);
        if (fb && fb !== norm(base.feedback)) changes.push({ key: 'feedback', to: fb });
        const ol = norm(values.outlook);
        const when = norm(values.meeting);
        const ev = events[id];
        if (!ev && isYes(ol) && (ol !== norm(base.outlook) || when !== norm(base.meeting))) changes.push({ key: 'event', to: when });
        else if (ev && when && when !== norm(base.meeting) && when !== ev.when) changes.push({ key: 'event', to: when, move: true });
        if (!changes.length) continue;
        const lines = changes.map((c) => ({
          text: c.key === 'event' ? t(c.move ? 'excel.modal.eventMove' : 'excel.modal.event', { when: c.to || '–' })
            : c.key === 'feedback' ? t('excel.modal.feedback') + ': ' + c.to
            : t(label[c.key]) + ': ' + show(c.key, c.from) + ' → ' + show(c.key, c.to)
              + (c.conflict ? ' ⚠ ' + t('excel.modal.conflict', { value: show(c.key, c.vault) }) : ''),
          warn: !!c.conflict,
        }));
        for (const c of changes.filter((x) => x.key === 'owner')) {
          for (const n of this.mapOwners(c.to, people).unmapped) lines.push({ text: t('excel.modal.unmapped', { name: n }), warn: true });
        }
        items.push({ type: 'update', id, values, title: (vault.nr ? vault.nr + ' ' : '') + vault.task, changes, lines, conflict: changes.some((c) => c.conflict) });
      } else if (!id && values.task && !((applied.created || {})[normKey(values.task)] !== undefined || (applied.skipped || {})[normKey(values.task)])) {
        const lines = [];
        for (const key of ['owner', 'status', 'prio', 'due', 'deadline', 'link', 'created']) {
          if (values[key] && !(key === 'due' && values[key][0] === '?')) lines.push({ text: t(label[key]) + ': ' + show(key, values[key]) });
        }
        if (values.feedback) lines.push({ text: t('excel.modal.feedback') + ': ' + values.feedback });
        if (isYes(values.outlook)) lines.push({ text: t('excel.modal.event', { when: values.meeting || '–' }) });
        for (const n of this.mapOwners(values.owner, people).unmapped) lines.push({ text: t('excel.modal.unmapped', { name: n }), warn: true });
        items.push({ type: 'new', values, title: values.task, lines, conflict: false });
      }
    }
    const missing = Array.from(parsed.baseline.keys()).filter((id) => !seen.has(id) && current.has(id)).length;
    return { items, notFound, missing };
  }

  // Names typed in Excel → owner parts for the task line.
  mapOwners(text, people) {
    const parts = [];
    const unmapped = [];
    const placeholders = ['owner offen', 'offen', 'tbd', '?', 'unklar', 'unclear', 'n/a', '-', '–'];
    for (const raw of splitNames(text)) {
      const guess = C.uncertainRe && C.uncertainRe.test(raw);
      const name = (C.uncertainRe ? raw.replace(C.uncertainRe, '') : raw).replace(/^\[([^\]]*)\]$/, '$1').trim();
      if (!name) continue;
      if (placeholders.includes(name.toLowerCase())) {
        parts.push(C.unknown);
        continue;
      }
      const k = name.toLowerCase();
      let hit = people.find((p) => p.name.toLowerCase() === k)
        || people.find((p) => (p.aliases || []).some((a) => String(a).toLowerCase() === k));
      if (!hit) {
        const first = people.filter((p) => p.name.toLowerCase().split(' ')[0] === k);
        const inProject = first.filter((p) => p.inProject);
        hit = inProject.length === 1 ? inProject[0] : first.length === 1 ? first[0] : null;
      }
      if (hit) parts.push('[[' + hit.name + ']]' + (guess ? ' ' + C.uncertain : ''));
      else {
        parts.push('[' + name + ']');
        unmapped.push(name);
      }
    }
    return { parts: Array.from(new Set(parts)), unmapped };
  }

  /* --- export --- */

  lockFile(path) {
    const fs = this.fs;
    const i = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'));
    const lock = path.slice(0, i + 1) + '~$' + path.slice(i + 1);
    return fs && fs.existsSync(lock);
  }

  async exportProject(tag, opts) {
    const o = opts || {};
    const fs = this.fs;
    if (!fs) {
      new Notice(t('set.excel.desktopOnly'));
      return false;
    }
    if (this.busy.has(tag)) return false;
    this.busy.add(tag);
    try {
      const cfg = (this.plugin.settings.excel || {})[tag] || {};
      const path = this.resolvePath(cfg.path);
      if (!path) return false;
      const name = this.fileName(path);
      const state = await this.loadState();
      const st = state[tag] || {};
      const existing = await this.readFile(path);
      let carry = new Map();
      let extra = [];
      if (existing) {
        if (!existing.parsed) {
          new Notice(t('excel.notOurs', { file: name }), 12000);
          return false;
        }
        const changedOutside = !st.mtime || Math.abs(existing.mtime - st.mtime) > 1;
        if (changedOutside) {
          const prop = await this.proposals(tag, existing);
          if (prop.items.length) {
            if (this.plugin.settings.excelAutoApply) await this.autoApply(tag, existing, prop);
            else if (o.auto) this.notifyChanges(tag, existing.mtime);
            else await this.review(tag, existing, prop);
            return false;
          }
        }
        // Rows typed in Excel stay in the file until they became tasks.
        const created = (st.applied || {}).created || {};
        carry = new Map(existing.parsed.rows.filter((r) => r.values.id).map((r) => [r.values.id, r.values]));
        extra = existing.parsed.rows.filter((r) => !r.values.id && r.values.task && created[normKey(r.values.task)] === undefined).map((r) => r.values);
      } else if (o.auto) return false;
      if (this.lockFile(path)) {
        if (!o.auto) new Notice(t('excel.locked', { file: name }), 10000);
        return false;
      }
      const project = await this.project(tag);
      const rows = await this.rows(tag);
      const events = st.events || {};
      const pending = st.pendingEvents || {};
      for (const r of rows) {
        const c = carry.get(r.id) || {};
        const ev = events[r.id];
        const want = pending[r.id];
        r.feedback = c.feedback || '';
        r.meeting = ev ? ev.when : want ? want.when : c.meeting || '';
        r.outlook = ev ? t('x.outlook.done') : want ? t('x.outlook.yes') : c.outlook || '';
      }
      const statuses = await this.statusNames();
      const extraRows = extra.map((v) => ({
        id: '', nr: '', task: v.task, owner: v.owner || '', owners: splitNames(v.owner), status: v.status || statuses.todo,
        statusType: this.statusType(v.status, statuses) || 'TODO', prio: v.prio || '', due: v.due && v.due[0] !== '?' ? v.due : '',
        deadline: v.deadline || '', link: v.link ? { url: v.link, label: autoLabel(v.link) } : null, created: '', closed: '', source: '', latest: '', feedback: v.feedback || '',
        meeting: v.meeting || '', outlook: v.outlook || '',
      }));
      const now = new Date();
      const model = {
        project: project ? project.name : tag, tag, exportedAt: now, today: isoDay(now), includeLatest: !!this.plugin.settings.excelLatest,
        includeOutlook: !!this.plugin.settings.excelOutlook && this.plugin.todo.signedIn(), autoApply: !!this.plugin.settings.excelAutoApply,
        protect: this.plugin.settings.excelProtect !== false,
        version: this.plugin.manifest.version, status: statuses,
        prios: ['0', '1', '2', '3', '4', '5'].map((p) => t('prio.' + PRIO[p][0])), rows, extraRows, logo: await this.logo(tag),
      };
      const bytes = await zipFiles(buildWorkbook(model));
      const tmp = path + '.tcc-tmp';
      fs.writeFileSync(tmp, bytes);
      fs.renameSync(tmp, path);
      const stat = fs.statSync(path);
      state[tag] = { ...(state[tag] || {}), mtime: stat.mtimeMs, hash: this.hashRows(rows), exportedAt: now.toISOString() };
      delete state[tag].applied;
      await this.saveState();
      this.notified.delete(tag);
      if (!o.auto) new Notice(t('excel.written', { file: name, n: rows.length }));
      return true;
    } catch (e) {
      console.error('[Tasks Command Center] Excel', e);
      new Notice(t('excel.failed', { message: String((e && e.message) || e) }), 10000);
      return false;
    } finally {
      this.busy.delete(tag);
    }
  }

  hashRows(rows) {
    return crc32(utf8(JSON.stringify(rows.map((r) => [r.id, r.nr, r.task, r.owner, r.status, r.prio, r.due, r.deadline, r.link && r.link.url, r.closed, r.latest])))).toString(36);
  }

  /* --- import --- */

  async importProject(tag) {
    const cfg = (this.plugin.settings.excel || {})[tag] || {};
    const path = this.resolvePath(cfg.path);
    const name = this.fileName(path);
    const file = await this.readFile(path);
    if (!file) {
      new Notice(t('excel.missingFile', { file: path }));
      return;
    }
    if (!file.parsed) {
      new Notice(t('excel.notOurs', { file: name }), 12000);
      return;
    }
    const prop = await this.proposals(tag, file);
    if (!prop.items.length) {
      new Notice(t('excel.noChanges', { file: name }));
      const state = await this.loadState();
      if (state[tag]) {
        state[tag].mtime = file.mtime;
        await this.saveState();
      }
      return;
    }
    await this.review(tag, file, prop);
  }

  async review(tag, file, prop) {
    const cfg = (this.plugin.settings.excel || {})[tag] || {};
    const project = await this.project(tag);
    const chosen = await new Promise((resolve) => new ExcelImportModal(this.app, {
      project: project ? project.name : tag, file: this.fileName(this.resolvePath(cfg.path)),
      time: moment(file.mtime).format(C.dateFmt + ' ' + C.timeFmt), ...prop,
    }, resolve).open());
    if (!chosen) return;
    await this.applyItems(tag, file, chosen, prop.items, false);
  }

  // Takes over every change without asking (setting "Take over changes from Excel automatically"); Excel wins over edits in the notes.
  async autoApply(tag, file, prop) {
    const n = await this.applyItems(tag, file, prop.items, prop.items, true);
    if (!n) return;
    const project = await this.project(tag);
    new Notice(t('excel.autoApplied', { n, project: project ? project.name : tag }), 8000);
  }

  // Applies the chosen items. Every offered item is remembered until the next export, so that nothing is offered
  // or created twice while the file cannot be written (for example while it is open in Excel).
  async applyItems(tag, file, chosen, offered, quiet) {
    const cfg = (this.plugin.settings.excel || {})[tag] || {};
    const fileName = this.fileName(this.resolvePath(cfg.path));
    const state = await this.loadState();
    const st = (state[tag] = state[tag] || {});
    const applied = (st.applied = st.applied || {});
    applied.rows = applied.rows || {};
    applied.created = applied.created || {};
    applied.skipped = applied.skipped || {};
    for (const item of offered) {
      if (item.type === 'update') applied.rows[item.id] = Object.fromEntries(BASELINE_KEYS.map((k) => [k, norm(item.values[k])]));
      else applied.skipped[normKey(item.values.task)] = true;
    }
    await this.saveState();
    let n = 0;
    for (const item of chosen) {
      try {
        if (item.type === 'update') {
          if (await this.applyUpdate(tag, item, file.mtime)) {
            n++;
            await this.settle();
          }
          continue;
        }
        const nr = await this.createTask(tag, item.values, file.mtime, fileName);
        if (!nr) continue;
        n++;
        await this.settle();
        const key = normKey(item.values.task);
        delete applied.skipped[key];
        applied.created[key] = nr === true ? '' : nr;
        if (nr !== true && isYes(item.values.outlook)) {
          st.pendingEvents = st.pendingEvents || {};
          st.pendingEvents[nr.toLowerCase()] = { when: norm(item.values.meeting), since: Date.now() };
        }
      } catch (e) {
        console.error('[Tasks Command Center] Excel import', e);
        new Notice(t('excel.failed', { message: String((e && e.message) || e) }), 10000);
      }
    }
    await this.saveState();
    if (n && !quiet) new Notice(t('excel.applied', { n }));
    // Let Tasks pick up the changed lines, then create requested events and write the file again.
    window.setTimeout(() => void this.processPending(tag).then(() => this.exportProject(tag, { auto: quiet })), 2500);
    return n;
  }

  // Creates (or moves) the Outlook event requested in the column Outlook. Returns true when done.
  async outlookEvent(tag, task, change) {
    const p = this.plugin;
    const nr = numberOf(task.description) || blockIdOf(task);
    if (!p.todo.signedIn()) {
      new Notice(t('cal.signIn'));
      return false;
    }
    let when = parseWhen(change.to);
    if (!when && norm(change.to)) {
      new Notice(t('excel.badEventDate', { task: nr, text: norm(change.to) }), 12000);
      return false;
    }
    // Empty column Meeting: all day on the due date.
    if (!when && !change.move) {
      const day = isoOfMoment(task.dueDate) || isoOfMoment(task.scheduledDate);
      if (day) when = { date: day, time: '', end: '' };
    }
    if (!when) {
      new Notice(t('excel.noEventDate', { task: nr }), 12000);
      return false;
    }
    const id = blockIdOf(task);
    const state = await this.loadState();
    const st = (state[tag] = state[tag] || {});
    st.events = st.events || {};
    const invite = !!p.settings.excelInvite;
    if (change.move && st.events[id]) {
      const eventId = await moveEventFor(p, task, st.events[id].id, when, invite);
      if (!eventId) return false;
      st.events[id] = { id: eventId, when: formatWhen(when) };
    } else {
      const ev = await createEventFor(p, task, when, invite);
      if (!ev) return false;
      st.events[id] = { id: ev.id, when: formatWhen(when) };
    }
    await this.saveState();
    return true;
  }

  // Events requested for new rows: created as soon as Tasks knows the new task. Returns the number created.
  async processPending(tag) {
    const state = await this.loadState();
    const pending = state[tag] && state[tag].pendingEvents;
    if (!pending || !Object.keys(pending).length) return 0;
    const all = this.plugin.tasksOf(this.plugin.tasksPlugin());
    let n = 0;
    for (const [id, want] of Object.entries(pending)) {
      const task = all.find((x) => blockIdOf(x) === id);
      if (!task) {
        if (Date.now() - (want.since || 0) > 15 * 60000) delete pending[id];
        continue;
      }
      delete pending[id];
      await this.saveState();
      if (await this.outlookEvent(tag, task, { to: want.when })) n++;
    }
    await this.saveState();
    return n;
  }

  // Waits until Tasks has read the files changed just before (at most 2 seconds). Without this, several changes
  // in a row can see a half-updated task cache: tasks are not found and numbers are given twice.
  settle() {
    return new Promise((resolve) => {
      const ws = this.app.workspace;
      let timer = 0;
      const ref = ws.on('obsidian-tasks-plugin:cache-update', () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(done, 80);
      });
      const done = () => {
        ws.offref(ref);
        window.clearTimeout(timer);
        resolve();
      };
      timer = window.setTimeout(done, 2000);
    });
  }

  stampAt(ms) {
    return moment(ms).format(C.dateFmt + ' ' + C.timeFmt);
  }

  async applyUpdate(tag, item, mtime, opts) {
    const p = this.plugin;
    const find = () => p.tasksOf(p.tasksPlugin()).find((x) => blockIdOf(x) === item.id);
    let task = find();
    if (!task) {
      await this.settle();
      task = find();
    }
    if (!task) return false;
    const file = this.app.vault.getFileByPath(task.path);
    if (!file) return false;
    const T = task.constructor;
    const statuses = await this.statusNames();
    const people = await p.people(tag, (await this.project(tag) || {}).name);
    const data = await this.app.vault.read(file);
    const lines = data.split(/\r?\n/);
    const i = findTaskLine(lines, task);
    if (i < 0) return false;
    const original = lines[i];
    const parse = (line) => (typeof T.fromLine === 'function' && T.fromLine({ line, taskLocation: task.taskLocation, fallbackDate: null })) || task;
    const cur = parse(original);
    let next = cur;
    const today = moment().startOf('day');
    let feedback = '';
    let event = null;
    for (const c of item.changes) {
      if (c.key === 'feedback') {
        feedback = c.to;
        continue;
      }
      if (c.key === 'event') {
        event = c;
        continue;
      }
      if (c.key === 'status') {
        const type = this.statusType(c.to, statuses);
        const sym = (statuses.list.find((x) => normKey(x.name) === normKey(c.to)) || statuses.list.find((x) => x.type === type) || {}).symbol;
        const status = (p.tasksOf(p.tasksPlugin()).find((x) => x.status.symbol === sym) || {}).status;
        if (!status) continue;
        next = p.withChanges(next, {
          status,
          doneDate: type === 'DONE' ? (next.doneDate || today) : null,
          cancelledDate: type === 'CANCELLED' ? (next.cancelledDate || today) : null,
        });
      } else if (c.key === 'prio') {
        next = p.withChanges(next, { priority: this.prioCode(c.to) || '3' });
      } else if (c.key === 'due') {
        next = p.withChanges(next, { dueDate: c.to ? moment(c.to, 'YYYY-MM-DD') : null });
      } else {
        let d = next.description;
        if (c.key === 'owner') {
          // No name left: the placeholder for an unknown owner, so that the task does not become yours.
          const parts = this.mapOwners(c.to, people).parts;
          d = setOwnersInDescription(d, parts.length ? parts : [C.unknown]);
        }
        else if (c.key === 'deadline') d = setDeadline(d, c.to);
        else if (c.key === 'link') d = setLinkInDescription(d, c.to, c.to ? autoLabel(c.to) : '');
        else if (c.key === 'task') d = setTaskText(d, c.to);
        next = p.withChanges(next, { description: d });
      }
    }
    const newLine = next === cur ? original : next.toFileLineString();
    const text = newLine === original ? '' : await p.describe(cur, parse(newLine));
    const stamp = this.stampAt(mtime);
    const label = (opts && opts.label) || this.plugin.settings.excelSourceLabel || '📊 Excel';
    const notes = [];
    if (text) notes.push(noteText(text, label, stamp));
    if (feedback) notes.push(noteText(t('w.feedback', { text: quote(feedback) }), label, stamp));
    if (!notes.length) return event ? this.outlookEvent(tag, task, event) : false;
    p.forgetPending(task);
    let ok = false;
    await this.app.vault.process(file, (cur2) => {
      const eol = cur2.includes('\r\n') ? '\r\n' : '\n';
      const ls = cur2.split(eol);
      const k = ls[i] === original ? i : ls.indexOf(original);
      if (k < 0) return cur2;
      ls[k] = newLine;
      const at = notePosition(ls, k);
      ls.splice(at.index, 0, ...notes.map((n) => at.indent + '- ' + n));
      ok = true;
      return ls.join(eol);
    });
    if (event) await this.outlookEvent(tag, next === cur ? task : next, event);
    return ok;
  }

  async projectPrefix(project) {
    const marker = String(this.plugin.settings.numberMarker || '').trim();
    if (!marker || !project) return '';
    const file = this.app.vault.getFileByPath(project.path);
    if (!file) return '';
    const m = new RegExp(escapeRegExp(marker) + '[^`\\n]*`([A-Za-z]{1,4})`').exec(await this.app.vault.cachedRead(file));
    return m ? m[1].toUpperCase() : '';
  }

  async nextNumber(prefix, freshText) {
    let max = 0;
    const lower = prefix.toLowerCase();
    for (const m of String(freshText || '').matchAll(/\*\*([A-Z]{1,4})(\d+)\b|\^([a-z]{1,4})(\d+)\b/g)) {
      if ((m[1] || (m[3] || '').toUpperCase()) === prefix) max = Math.max(max, Number(m[2] || m[4]));
    }
    for (const f of this.app.vault.getMarkdownFiles()) {
      const blocks = (this.app.metadataCache.getFileCache(f) || {}).blocks || {};
      for (const id of Object.keys(blocks)) {
        const m = /^([a-z]+)(\d+)$/.exec(id);
        if (m && m[1] === lower) max = Math.max(max, +m[2]);
      }
    }
    for (const x of this.plugin.tasksOf(this.plugin.tasksPlugin())) {
      const m = /^\s*\*\*([A-Z]+)(\d+)\b/.exec(x.description || '');
      if (m && m[1] === prefix) max = Math.max(max, +m[2]);
    }
    const counter = String(this.plugin.settings.counterFile || '').trim();
    const cfile = counter ? this.app.vault.getFileByPath(counter) : null;
    if (cfile) {
      await this.app.vault.process(cfile, (data) => {
        const lines = data.split('\n');
        let found = false;
        for (const [k, l] of lines.entries()) {
          const m = /^(\S+)\s+(\d+)\s*$/.exec(l);
          if (m && m[1] === prefix) {
            max = Math.max(max, +m[2]);
            lines[k] = prefix + ' ' + (max + 1);
            found = true;
          }
        }
        if (!found) {
          const end = lines.length && lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
          lines.splice(end, 0, prefix + ' ' + (max + 1));
        }
        return lines.join('\n');
      });
    }
    return prefix + (max + 1);
  }

  // opts: { notes: [history lines], mine: a row without owner stays yours }. Without tag the task goes into today's daily note.
  async createTask(tag, v, mtime, fileName, opts) {
    const o = opts || {};
    const p = this.plugin;
    const project = tag ? await this.project(tag) : null;
    if (tag && !project) return false;
    const note = project ? this.app.vault.getFileByPath(project.path) : await p.dailyNote();
    if (!note) return false;
    const statuses = await this.statusNames();
    const people = await p.people(tag, project ? project.name : null);
    const prefix = project ? await this.projectPrefix(project) : String(p.settings.noProjectPrefix || '').trim().toUpperCase();
    const nr = prefix ? await this.nextNumber(prefix, await this.app.vault.read(note)) : '';
    const type = this.statusType(v.status, statuses) || 'TODO';
    const sym = (statuses.list.find((x) => normKey(x.name) === normKey(v.status)) || statuses.list.find((x) => x.type === type) || { symbol: ' ' }).symbol;
    const text = String(v.task).replace(/\*/g, '').trim();
    const today = isoDay(new Date());
    const parts = ['- [' + sym + '] ' + (nr ? '**' + nr + ' ' + text + '**' : text)];
    if (v.deadline && C.deadline) parts.push('*(' + C.deadline + ' ' + v.deadline + ')*');
    if (v.link && C.link) parts.push(linkSegment(v.link, autoLabel(v.link)));
    const owners = this.mapOwners(v.owner, people).parts;
    // A row without owner is not yours: it gets the placeholder for an unknown owner.
    if (C.marker && (owners.length || !o.mine)) parts.push(C.marker + ' ' + (owners.length ? owners : [C.unknown]).join(', '));
    if (tag) parts.push(tag);
    const code = this.prioCode(v.prio);
    if (code && code !== '3') parts.push({ 0: '🔺', 1: '⏫', 2: '🔼', 4: '🔽', 5: '⏬' }[code]);
    const day = (x) => (x && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : '');
    parts.push('➕ ' + (day(v.created) || today));
    if (day(v.due)) parts.push('📅 ' + v.due);
    if (type === 'CANCELLED') parts.push('❌ ' + (day(v.closed) || today));
    if (type === 'DONE') parts.push('✅ ' + (day(v.closed) || today));
    if (nr) parts.push('^' + nr.toLowerCase());
    const stamp = this.stampAt(mtime);
    const label = o.label || p.settings.excelSourceLabel || '📊 Excel';
    const notes = o.notes || [noteText(t('w.fromFile', { file: fileName }), label, stamp)];
    if (v.feedback && !o.notes) notes.push(noteText(t('w.feedback', { text: quote(v.feedback) }), label, stamp));
    const heading = String(p.settings.newTaskHeading || '').trim();
    const block = [parts.join(' ')].concat(notes.map((n) => '    - ' + n));
    await this.app.vault.process(note, (data) => {
      const eol = data.includes('\r\n') ? '\r\n' : '\n';
      const lines = data.split(eol);
      let at = -1;
      if (heading) {
        const h = lines.findIndex((l) => l.trim() === heading);
        if (h >= 0) {
          const level = (/^#+/.exec(heading) || ['#'])[0].length;
          let end = lines.length;
          for (let k = h + 1; k < lines.length; k++) {
            const m = /^(#+)\s/.exec(lines[k]);
            if (m && m[1].length <= level) {
              end = k;
              break;
            }
          }
          at = end;
          while (at > h + 1 && lines[at - 1].trim() === '') at--;
        }
      }
      if (at < 0) {
        while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
        lines.push('');
        if (heading) lines.push(heading, '');
        at = lines.length;
      }
      lines.splice(at, 0, ...block);
      return lines.join(eol);
    });
    return nr || true;
  }

  /* --- automatic checks --- */

  notifyChanges(tag, mtime) {
    if (this.notified.get(tag) === mtime) return;
    this.notified.set(tag, mtime);
    void this.project(tag).then((p) => {
      if (this.notices.has(tag)) this.notices.get(tag).hide();
      const n = new Notice(t('excel.changed', { project: p ? p.name : tag }), 0);
      this.notices.set(tag, n);
      n.noticeEl.addClass('tcc-clickable-notice');
      n.noticeEl.addEventListener('click', () => {
        n.hide();
        void this.importProject(tag);
      });
    });
  }

  async tick() {
    if (!this.fs) return;
    const state = await this.loadState();
    for (const tag of this.configured()) {
      const path = this.resolvePath(this.plugin.settings.excel[tag].path);
      const st = state[tag];
      if (!st || !this.fs.existsSync(path)) continue;
      const mtime = this.fs.statSync(path).mtimeMs;
      if (Math.abs(mtime - st.mtime) > 1) {
        if (this.notified.get(tag) === mtime) continue;
        const file = await this.readFile(path);
        if (file && file.parsed) {
          const prop = await this.proposals(tag, file);
          if (prop.items.length && this.plugin.settings.excelAutoApply) await this.autoApply(tag, file, prop);
          else if (prop.items.length) this.notifyChanges(tag, mtime);
          // Taken over already, but the file could not be written yet (open in Excel): try again.
          else if (st.applied) await this.exportProject(tag, { auto: true });
          else {
            st.mtime = mtime;
            await this.saveState();
          }
        }
        continue;
      }
      if (await this.processPending(tag)) await this.exportProject(tag, { auto: true });
      else if (this.plugin.settings.excelAuto && this.hashRows(await this.rows(tag)) !== st.hash) await this.exportProject(tag, { auto: true });
    }
  }
}

/* ---------- Microsoft Lists: one shared list per project, synced item by item in both directions ---------- */

const LISTS_SCOPE = 'Sites.ReadWrite.All offline_access';
const LISTS_MANAGE_SCOPE = 'Sites.Manage.All offline_access';
// Columns of the list besides Title (= the task): internal name, kind, key of the row.
const LIST_COLUMNS = [
  ['TccNr', 'text', 'nr'], ['TccOwner', 'text', 'owner'], ['TccStatus', 'choice', 'status'], ['TccPriority', 'choice', 'prio'],
  ['TccDue', 'date', 'due'], ['TccDeadline', 'text', 'deadline'], ['TccLink', 'text', 'link'], ['TccFeedback', 'note', 'feedback'],
  ['TccCreated', 'date', 'created'], ['TccSource', 'text', 'source'], ['TccId', 'text', 'id'],
];
// What the team may change in the list.
const LIST_EDITABLE = ['task', 'owner', 'status', 'prio', 'due', 'deadline', 'link'];

// Dates go to SharePoint as noon UTC, so that the date stays the same in the time zone of any site (UTC−12 to UTC+11).
// A date-only column comes back as local midnight of the site in UTC: a value from 13:00 UTC on belongs to the next day.
const listDate = (v) => {
  if (!v) return '';
  const m = moment.utc(v);
  if (!m.isValid()) return '';
  return (m.hours() >= 13 ? m.add(1, 'day') : m).format('YYYY-MM-DD');
};
const listDateValue = (iso) => (iso ? iso + 'T12:00:00Z' : null);
// Single lines of text hold at most 255 characters.
const cut = (s) => String(s == null ? '' : s).slice(0, 255);

// Values of a list item in the shape of an Excel row.
const listValues = (fields) => {
  const f = fields || {};
  const s = (k) => norm(f[k] == null ? '' : f[k]);
  return {
    id: s('TccId'), nr: s('TccNr'), task: s('Title'), owner: s('TccOwner'), status: s('TccStatus'), prio: s('TccPriority'),
    due: listDate(f.TccDue), deadline: s('TccDeadline'), link: s('TccLink'), feedback: s('TccFeedback'),
  };
};

// Fields for a list item from a vault row.
const listFields = (row) => ({
  Title: cut(row.task), TccNr: cut(row.nr), TccOwner: cut(row.owner), TccStatus: cut(row.status), TccPriority: cut(row.prio),
  TccDue: listDateValue(row.due), TccDeadline: cut(row.deadline), TccLink: cut(row.link ? row.link.url : ''),
  TccCreated: listDateValue(row.created), TccSource: cut(row.source), TccId: row.id,
});

class ListsSync {
  constructor(plugin) {
    this.plugin = plugin;
    this.app = plugin.app;
    this.state = null;
    this.busy = new Set();
    this.waiting = new Map();
    this.notices = new Map();
    this.last = '';
  }

  stateFile() {
    return this.plugin.manifest.dir + '/lists-state.json';
  }

  // A state file that exists but cannot be read (for example while a sync tool replaces it) is never overwritten.
  async loadState() {
    if (this.state) return this.state;
    const a = this.app.vault.adapter;
    if (!(await a.exists(this.stateFile()))) {
      this.state = {};
      return this.state;
    }
    for (let i = 0; i < 4; i++) {
      try {
        this.state = JSON.parse(await a.read(this.stateFile()));
        return this.state;
      } catch {
        await pause(400);
      }
    }
    throw new Error(t('li.stateUnreadable'));
  }

  async saveState() {
    if (this.state) await this.app.vault.adapter.write(this.stateFile(), JSON.stringify(this.state, null, 1));
  }

  cfg(tag) {
    return (this.plugin.settings.lists || {})[tag] || {};
  }

  configured() {
    const map = this.plugin.settings.lists || {};
    return Object.keys(map).filter((tag) => map[tag] && String(map[tag].site || '').trim() && String(map[tag].list || '').trim());
  }

  graph(method, path, body, scope) {
    return this.plugin.todo.graph(method, path, body, scope || LISTS_SCOPE);
  }

  async site(tag, scope) {
    const u = new URL(String(this.cfg(tag).site).trim());
    const path = u.pathname.replace(/\/+$/, '');
    return this.graph('GET', '/sites/' + u.host + ':' + path + '?$select=id,webUrl', null, scope);
  }

  // Site and list IDs, kept in the state. Another list (new name, list created again) starts with an empty state.
  async ids(tag) {
    const state = await this.loadState();
    const st = state[tag] || {};
    const key = this.cfg(tag).site + '|' + this.cfg(tag).list;
    if (st.siteId && st.listId && st.key === key) return st;
    const site = await this.site(tag);
    const list = await this.graph('GET', '/sites/' + site.id + '/lists/' + encodeURIComponent(this.cfg(tag).list) + '?$select=id,webUrl');
    const same = st.key === key && st.listId === list.id;
    state[tag] = { ...st, siteId: site.id, listId: list.id, webUrl: list.webUrl, key, items: same ? st.items || {} : {}, pending: same ? st.pending || {} : {}, checked: '' };
    await this.saveState();
    return state[tag];
  }

  // Only lists created by Tasks Command Center have the column TccId; never sync into another list.
  async isOurs(st) {
    if (st.checked === st.listId) return true;
    const r = await this.graph('GET', '/sites/' + st.siteId + '/lists/' + st.listId + '/columns?$select=name');
    const ok = (r.value || []).some((c) => c.name === 'TccId');
    if (ok) {
      st.checked = st.listId;
      await this.saveState();
    }
    return ok;
  }

  // Creates the list with its columns in the SharePoint site of the project.
  async createList(tag) {
    const p = this.plugin;
    const cfg = this.cfg(tag);
    if (!p.todo.signedIn()) {
      new Notice(t('cal.signIn'));
      return false;
    }
    try {
      const statuses = await p.excel.statusNames();
      const prios = ['0', '1', '2', '3', '4', '5'].map((c) => t('prio.' + PRIO[c][0]));
      const site = await this.site(tag, LISTS_MANAGE_SCOPE);
      const columns = LIST_COLUMNS.map(([name, kind, key]) => {
        const col = { name, displayName: t('x.col.' + key) };
        if (kind === 'choice') col.choice = { choices: key === 'status' ? [statuses.todo, statuses.progress, statuses.done, statuses.cancelled] : prios, displayAs: 'dropDownMenu' };
        else if (kind === 'date') col.dateTime = { format: 'dateOnly' };
        else if (kind === 'note') col.text = { allowMultipleLines: true, linesForEditing: 4 };
        else col.text = {};
        if (key === 'id') col.indexed = true;
        return col;
      });
      const list = await this.graph('POST', '/sites/' + site.id + '/lists', { displayName: cfg.list, columns, list: { template: 'genericList' } }, LISTS_MANAGE_SCOPE);
      new Notice(t('li.created', { list: cfg.list }));
      if (list && list.webUrl) window.open(list.webUrl);
      await this.sync(tag, { show: true });
      return true;
    } catch (e) {
      new Notice(t('li.failed', { message: String((e && e.message) || e) }), 12000);
      return false;
    }
  }

  async items(ids) {
    const out = [];
    let url = '/sites/' + ids.siteId + '/lists/' + ids.listId + '/items?expand=fields&$top=999';
    while (url) {
      const r = await this.graph('GET', url);
      out.push(...(r.value || []));
      url = r['@odata.nextLink'] || '';
    }
    return out;
  }

  // Items by task ID. A copied row carries the ID of another item: the item known from earlier syncs wins, copies are left alone.
  byId(items, st) {
    const map = new Map();
    for (const it of items) {
      const id = listValues(it.fields).id;
      if (!id) continue;
      const known = st.items[id];
      if (map.has(id) && !(known && known.itemId === it.id)) continue;
      map.set(id, it);
    }
    return map;
  }

  // Changes the team made in the list since the last sync.
  proposals(items, byId, st, statuses) {
    const ex = this.plugin.excel;
    const out = [];
    for (const [id, item] of byId) {
      const rec = st.items[id];
      if (!rec || rec.deleted) continue;
      const v = listValues(item.fields);
      const base = rec.base || {};
      const changes = [];
      for (const key of LIST_EDITABLE) {
        if (ex.same(key, v[key], base[key], statuses)) continue;
        if (key === 'status' && !ex.statusType(v[key], statuses)) continue;
        if (key === 'prio' && !ex.prioCode(v[key])) continue;
        if (key === 'deadline' && !C.deadline) continue;
        if (key === 'link' && !C.link) continue;
        if (key === 'owner' && !C.marker) continue;
        changes.push({ key, from: base[key], to: v[key] });
      }
      if (v.feedback && v.feedback !== norm(base.feedback)) changes.push({ key: 'feedback', to: v.feedback });
      if (changes.length) out.push({ kind: 'update', key: id, id, item, values: v, changes });
    }
    for (const item of items) {
      const v = listValues(item.fields);
      if (!v.id && v.task) out.push({ kind: 'new', key: 'n:' + item.id, item, values: v });
    }
    return out;
  }

  // One project: the changes in the list come into the notes (each with a history line), then the notes go to the list.
  async sync(tag, opts) {
    const o = opts || {};
    const p = this.plugin;
    const ex = p.excel;
    if (this.busy.has(tag) || !p.todo.signedIn()) return null;
    const tp = p.tasksPlugin();
    const cache = tp && tp.cache;
    // A cache that is still loading would look like tasks that left the project.
    if (!cache || (typeof cache.getState === 'function' && cache.getState() !== 'Warm') || !p.tasksOf(tp).length) return null;
    let state;
    try {
      state = await this.loadState();
    } catch (e) {
      this.last = String((e && e.message) || e);
      if (o.show) new Notice(this.last, 12000);
      return null;
    }
    if (!o.show && !o.chosen && state[tag] && state[tag].retryAt && Date.now() < state[tag].retryAt) return null;
    this.busy.add(tag);
    const label = p.settings.listsSourceLabel || '📋 Lists';
    const listName = this.cfg(tag).list;
    let taken = 0;
    let sent = 0;
    let failed = 0;
    try {
      const st = await this.ids(tag);
      st.items = st.items || {};
      st.pending = st.pending || {};
      if (!(await this.isOurs(st))) throw new Error(t('li.notOurs', { list: listName }));
      const project = await ex.project(tag);
      const prefix = project ? await ex.projectPrefix(project) : '';
      const statuses = await ex.statusNames();
      let items = await this.items(st);
      let byId = this.byId(items, st);
      const proposals = this.proposals(items, byId, st, statuses);
      const auto = !!p.settings.excelAutoApply;
      // Items whose list values stay as the team left them in this run (not taken over yet).
      const held = new Set();
      let chosen = proposals;
      if (o.chosen) chosen = proposals.filter((x) => o.chosen.has(x.key));
      else if (!auto && proposals.length) {
        chosen = [];
        this.waiting.set(tag, proposals);
        this.notify(tag, project ? project.name : tag);
      }
      for (const x of proposals) if (!chosen.includes(x) && !o.chosen) held.add(x.item.id);
      const now = Date.now();
      let noPrefix = false;
      // 1) From the list into the notes.
      for (const x of chosen) {
        try {
          if (x.kind === 'update') {
            const ok = await ex.applyUpdate(tag, { type: 'update', id: x.id, values: x.values, changes: x.changes }, now, { label });
            if (!ok) {
              held.add(x.item.id);
              continue;
            }
            taken++;
            st.items[x.id].base = { ...st.items[x.id].base, ...x.values };
            await this.saveState();
            await ex.settle();
            continue;
          }
          // A new item becomes a numbered task; the number is saved before anything else, so it is never created twice.
          if (!prefix) {
            noPrefix = true;
            held.add(x.item.id);
            continue;
          }
          const pend = st.pending[x.item.id];
          let nr = pend ? pend.nr : '';
          if (!pend) {
            st.pending[x.item.id] = { since: now };
            await this.saveState();
            nr = await ex.createTask(tag, x.values, now, listName, { label });
            if (!nr || nr === true) {
              held.add(x.item.id);
              continue;
            }
            st.pending[x.item.id] = { nr };
            await this.saveState();
            taken++;
            await ex.settle();
          } else if (!nr) {
            held.add(x.item.id);
            continue;
          }
          const id = nr.toLowerCase();
          await this.graph('PATCH', '/sites/' + st.siteId + '/lists/' + st.listId + '/items/' + x.item.id + '/fields', { TccId: id, TccNr: nr });
          delete st.pending[x.item.id];
          st.items[id] = { itemId: x.item.id, base: { ...x.values, id, nr } };
          await this.saveState();
        } catch (e) {
          failed++;
          held.add(x.item.id);
          console.error('[Tasks Command Center] Lists item', e);
        }
      }
      if (noPrefix) new Notice(t('li.noPrefix', { list: listName }), 12000);
      if (taken) {
        items = await this.items(st);
        byId = this.byId(items, st);
      }
      // 2) From the notes into the list: numbered tasks only, their block ID is the stable key.
      const rows = (await ex.rows(tag)).filter((r) => r.id && !r.id.startsWith('h:'));
      const seen = new Set();
      for (const row of rows) {
        seen.add(row.id);
        const rec = st.items[row.id];
        if (rec && rec.deleted) continue;
        const item = byId.get(row.id);
        try {
          const want = listFields(row);
          const values = listValues(want);
          if (!item) {
            // Known before and gone now: the team deleted it. It is not created again.
            if (rec && rec.itemId) {
              rec.deleted = true;
              continue;
            }
            const created = await this.graph('POST', '/sites/' + st.siteId + '/lists/' + st.listId + '/items', { fields: want });
            st.items[row.id] = { itemId: created.id, base: { ...values, feedback: '' } };
            sent++;
            continue;
          }
          if (held.has(item.id)) continue;
          const have = item.fields || {};
          const patch = {};
          for (const [k, val] of Object.entries(want)) {
            const a = k === 'TccDue' || k === 'TccCreated' ? listDate(have[k]) : norm(have[k] == null ? '' : have[k]);
            const b = k === 'TccDue' || k === 'TccCreated' ? listDate(val) : norm(val == null ? '' : val);
            if (a !== b) patch[k] = val;
          }
          if (Object.keys(patch).length) {
            await this.graph('PATCH', '/sites/' + st.siteId + '/lists/' + st.listId + '/items/' + item.id + '/fields', patch);
            sent++;
          }
          st.items[row.id] = { itemId: item.id, base: { ...values, feedback: listValues(have).feedback } };
        } catch (e) {
          failed++;
          console.error('[Tasks Command Center] Lists item', e);
        }
      }
      // 3) Items of tasks that left the project. At most a third of the list at once (safety), otherwise ask to check.
      const gone = Array.from(byId).filter(([id]) => !seen.has(id) && st.items[id] && !st.items[id].deleted).map(([, x]) => x);
      if (gone.length && (gone.length === 1 || gone.length <= Math.floor(byId.size / 3))) {
        for (const x of gone) {
          try {
            await this.graph('DELETE', '/sites/' + st.siteId + '/lists/' + st.listId + '/items/' + x.id);
            delete st.items[listValues(x.fields).id];
          } catch (e) {
            failed++;
            console.error('[Tasks Command Center] Lists item', e);
          }
        }
      } else if (gone.length) new Notice(t('li.heldBack', { list: listName, n: gone.length }), 15000);
      st.lastSync = new Date().toISOString();
      st.fails = 0;
      st.retryAt = 0;
      await this.saveState();
      this.last = t('li.last', { time: moment().format(C.timeFmt), taken, sent }) + (failed ? ' ' + t('li.errors', { n: failed }) : '');
      if (o.show || taken || failed) new Notice(t('li.synced', { list: listName, taken, sent }) + (failed ? ' ' + t('li.errors', { n: failed }) : ''), 8000);
      return { taken, sent, failed };
    } catch (e) {
      console.error('[Tasks Command Center] Lists', e);
      const st = state[tag] || (state[tag] = {});
      // A list that is gone is looked up again next time; failures wait longer and longer (5 minutes up to 2 hours).
      if (e && e.status === 404) st.key = '';
      st.fails = (st.fails || 0) + 1;
      st.retryAt = Date.now() + Math.min(120, 5 * 2 ** (st.fails - 1)) * 60000;
      await this.saveState();
      this.last = t('li.failed', { message: String((e && e.message) || e) });
      if (o.show) new Notice(this.last, 12000);
      return null;
    } finally {
      this.busy.delete(tag);
    }
  }

  // Without automatic takeover: a notice; a click shows the changes, the ticked ones are taken over.
  notify(tag, project) {
    if (this.notices.has(tag)) return;
    const n = new Notice(t('li.review', { project }), 0);
    this.notices.set(tag, n);
    n.noticeEl.addClass('tcc-clickable-notice');
    n.noticeEl.addEventListener('click', () => {
      n.hide();
      this.notices.delete(tag);
      void this.review(tag, project);
    });
  }

  async review(tag, project) {
    const proposals = this.waiting.get(tag) || [];
    if (!proposals.length) return;
    const label = (k) => t(k === 'prio' ? 'x.col.prio' : 'x.col.' + k);
    const items = proposals.map((x) => ({
      type: x.kind === 'new' ? 'new' : 'update', key: x.key, title: x.kind === 'new' ? x.values.task : (x.values.nr ? x.values.nr + ' ' : '') + x.values.task,
      lines: x.kind === 'new' ? [] : x.changes.map((c) => ({ text: c.key === 'feedback' ? t('excel.modal.feedback') + ': ' + c.to : label(c.key) + ': ' + (c.from || '–') + ' → ' + (c.to || '–') })),
      conflict: false,
    }));
    const chosen = await new Promise((resolve) => new ExcelImportModal(this.app, {
      project, file: this.cfg(tag).list, time: moment().format(C.dateFmt + ' ' + C.timeFmt), items, notFound: [], missing: 0,
    }, resolve).open());
    if (!chosen) return;
    this.waiting.delete(tag);
    await this.sync(tag, { chosen: new Set(chosen.map((x) => x.key)), show: true });
  }

  async syncAll(opts) {
    for (const tag of this.configured()) await this.sync(tag, opts);
  }

  // Every minute: projects whose last sync is older than the interval.
  async tick() {
    if (!this.plugin.todo.signedIn() || !this.configured().length) return;
    let state;
    try {
      state = await this.loadState();
    } catch {
      return;
    }
    const every = Math.max(1, Number(this.plugin.settings.listsInterval) || 5) * 60000;
    for (const tag of this.configured()) {
      const last = state[tag] && state[tag].lastSync ? Date.parse(state[tag].lastSync) : 0;
      if (Date.now() - last >= every) await this.sync(tag);
    }
  }

  dispose() {
    for (const n of this.notices.values()) n.hide();
    this.notices.clear();
  }
}

/* ---------- Microsoft To Do ---------- */

const GRAPH = 'https://graph.microsoft.com/v1.0';
const TODO_SECRET = 'tasks-command-center-todo';
const TODO_SCOPE = 'Tasks.ReadWrite User.Read offline_access';

const pause = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

// Whether a task belongs to you: no owners, you as owner, or one of the words for everyone.
const isMine = (desc) => {
  if (!C.owners) return true;
  const m = C.owners.exec(desc || '');
  if (!m) return true;
  if (C.me && m[1].includes('[[' + C.me + ']]')) return true;
  return C.everyone.some((w) => new RegExp('(^|[^\\p{L}])' + escapeRegExp(w) + '([^\\p{L}]|$)', 'u').test(m[1]));
};

// Due date of a To Do task as YYYY-MM-DD. To Do stores midnight in some time zone; round to the nearest day.
const todoDue = (x) => {
  const d = x && x.dueDateTime;
  if (!d || !d.dateTime) return '';
  const tz = String(d.timeZone || 'UTC');
  const ms = Date.parse(d.dateTime.replace(/(\.\d+)?$/, '') + (tz.toUpperCase() === 'UTC' ? 'Z' : ''));
  return Number.isNaN(ms) ? d.dateTime.slice(0, 10) : new Date(ms + 12 * 3600000).toISOString().slice(0, 10);
};

const todoDone = (x) => (x && x.completedDateTime && x.completedDateTime.dateTime ? todoDue({ dueDateTime: x.completedDateTime }) : '');

class DeviceCodeModal extends Modal {
  constructor(app, info, onCancel) {
    super(app);
    this.info = info;
    this.onCancel = onCancel;
    this.finished = false;
  }
  onOpen() {
    const { contentEl, info } = this;
    this.titleEl.setText(t('todo.device.title'));
    contentEl.createDiv({ cls: 'tcc-note-label', text: t('todo.device.text') });
    contentEl.createDiv({ cls: 'tcc-device-code', text: info.user_code });
    contentEl.createDiv({ cls: 'tcc-device-url', text: info.verification_uri });
    const bar = contentEl.createDiv({ cls: 'modal-button-container' });
    bar.createEl('button', { cls: 'mod-cta', text: t('todo.device.copy') }).addEventListener('click', () => {
      void navigator.clipboard.writeText(info.user_code);
      window.open(info.verification_uri);
    });
    bar.createEl('button', { text: t('modal.cancel') }).addEventListener('click', () => this.close());
  }
  finish() {
    this.finished = true;
    this.close();
  }
  onClose() {
    this.contentEl.empty();
    if (!this.finished) this.onCancel();
  }
}

class TodoPlanModal extends Modal {
  constructor(app, plan) {
    super(app);
    this.plan = plan;
  }
  onOpen() {
    const { contentEl, plan } = this;
    this.modalEl.addClass('tcc-excel-modal');
    this.titleEl.setText(t('todo.dry.title'));
    contentEl.createDiv({ cls: 'tcc-excel-file', text: plan.length ? t('todo.dry.text') : t('todo.dry.none') });
    const list = contentEl.createDiv({ cls: 'tcc-excel-list' });
    for (const a of plan) {
      const box = list.createDiv({ cls: 'tcc-excel-item' + (a.kind === 'conflict' ? ' is-conflict' : '') });
      box.createDiv({ cls: 'tcc-excel-title', text: a.label + ': ' + a.title });
      if (a.details && a.details.length) {
        const ul = box.createEl('ul');
        for (const d of a.details) ul.createEl('li', { text: d });
      }
    }
    const bar = contentEl.createDiv({ cls: 'modal-button-container' });
    bar.createEl('button', { cls: 'mod-cta', text: 'OK' }).addEventListener('click', () => this.close());
  }
  onClose() {
    this.contentEl.empty();
  }
}

class TodoSync {
  constructor(plugin) {
    this.plugin = plugin;
    this.app = plugin.app;
    this.token = null;
    this.lists = null;
    this.state = null;
    this.busy = false;
    this.again = false;
    this.last = '';
  }

  get s() {
    return this.plugin.settings;
  }

  tenant() {
    return String(this.s.todoTenant || '').trim() || 'organizations';
  }

  secret() {
    try {
      const raw = this.app.secretStorage.getSecret(TODO_SECRET);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setSecret(v) {
    this.app.secretStorage.setSecret(TODO_SECRET, v ? JSON.stringify(v) : '');
  }

  signedIn() {
    const s = this.secret();
    return !!(s && s.refresh);
  }

  async form(url, body) {
    const res = await requestUrl({
      url, method: 'POST', contentType: 'application/x-www-form-urlencoded', body: new URLSearchParams(body).toString(), throw: false,
    });
    let json;
    try {
      json = res.json || {};
    } catch {
      json = {};
    }
    return { status: res.status, json };
  }

  async signIn() {
    const client = String(this.s.todoClientId || '').trim();
    if (!client) {
      new Notice(t('todo.noClient'));
      return false;
    }
    const base = 'https://login.microsoftonline.com/' + encodeURIComponent(this.tenant()) + '/oauth2/v2.0/';
    try {
      const start = await this.form(base + 'devicecode', { client_id: client, scope: TODO_SCOPE });
      if (start.status !== 200) throw new Error(start.json.error_description || start.json.error || 'devicecode ' + start.status);
      const info = start.json;
      let cancelled = false;
      const modal = new DeviceCodeModal(this.app, info, () => {
        cancelled = true;
      });
      modal.open();
      const until = Date.now() + (info.expires_in || 900) * 1000;
      let wait = (info.interval || 5) * 1000;
      while (!cancelled && Date.now() < until) {
        await pause(wait);
        if (cancelled) break;
        const r = await this.form(base + 'token', { grant_type: 'urn:ietf:params:oauth:grant-type:device_code', client_id: client, device_code: info.device_code });
        if (r.status === 200) {
          this.tokens = new Map([[TODO_SCOPE, { access: r.json.access_token, until: Date.now() + ((r.json.expires_in || 3600) - 120) * 1000 }]]);
          this.setSecret({ refresh: r.json.refresh_token, client, tenant: this.tenant() });
          const me = await this.graph('GET', '/me?$select=displayName,userPrincipalName');
          this.setSecret({ refresh: (this.secret() || {}).refresh || r.json.refresh_token, client, tenant: this.tenant(), name: me.displayName || me.userPrincipalName || '' });
          modal.finish();
          this.lists = null;
          new Notice(t('todo.device.done', { name: me.displayName || me.userPrincipalName || '' }));
          return true;
        }
        if (r.json.error === 'authorization_pending') continue;
        if (r.json.error === 'slow_down') {
          wait += 5000;
          continue;
        }
        modal.finish();
        throw new Error(r.json.error_description || r.json.error || String(r.status));
      }
      modal.finish();
      return false;
    } catch (e) {
      new Notice(t('todo.device.failed', { message: String((e && e.message) || e) }), 12000);
      return false;
    }
  }

  signOut() {
    this.setSecret(null);
    this.tokens = new Map();
    this.lists = null;
  }

  // Access token for a scope; the refresh token of the sign-in serves every scope the app registration allows.
  async accessToken(scope) {
    const sc = scope || TODO_SCOPE;
    this.tokens = this.tokens || new Map();
    const cached = this.tokens.get(sc);
    if (cached && Date.now() < cached.until) return cached.access;
    const s = this.secret();
    if (!s || !s.refresh) throw new Error('not signed in');
    const url = 'https://login.microsoftonline.com/' + encodeURIComponent(s.tenant || this.tenant()) + '/oauth2/v2.0/token';
    const r = await this.form(url, { grant_type: 'refresh_token', client_id: s.client || this.s.todoClientId, refresh_token: s.refresh, scope: sc });
    if (r.status !== 200) throw new Error(r.json.error_description || r.json.error || 'token ' + r.status);
    this.tokens.set(sc, { access: r.json.access_token, until: Date.now() + ((r.json.expires_in || 3600) - 120) * 1000 });
    if (r.json.refresh_token && r.json.refresh_token !== s.refresh) this.setSecret({ ...s, refresh: r.json.refresh_token });
    return this.tokens.get(sc).access;
  }

  async graph(method, path, body, scope) {
    const token = await this.accessToken(scope);
    const res = await requestUrl({
      url: path.startsWith('http') ? path : GRAPH + path, method, throw: false,
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 204) return {};
    let json;
    try {
      json = res.json || {};
    } catch {
      json = {};
    }
    if (res.status >= 400) {
      const e = new Error(((json.error && json.error.message) || 'Microsoft Graph') + ' (' + res.status + ')');
      e.status = res.status;
      throw e;
    }
    return json;
  }

  async pages(path) {
    const out = [];
    let url = path;
    while (url) {
      const r = await this.graph('GET', url);
      out.push(...(r.value || []));
      url = r['@odata.nextLink'] || null;
    }
    return out;
  }

  async loadLists(force) {
    if (this.lists && !force) return this.lists;
    this.lists = (await this.pages('/me/todo/lists')).map((l) => ({ id: l.id, name: l.displayName }));
    return this.lists;
  }

  /* --- state --- */

  stateFile() {
    return this.plugin.manifest.dir + '/todo-state.json';
  }

  async loadState() {
    if (this.state) return this.state;
    try {
      this.state = JSON.parse(await this.app.vault.adapter.read(this.stateFile()));
    } catch {
      this.state = {};
    }
    this.state.links = this.state.links || {};
    this.state.tombstones = this.state.tombstones || [];
    this.state.forced = this.state.forced || [];
    return this.state;
  }

  async saveState() {
    await this.app.vault.adapter.write(this.stateFile(), JSON.stringify(this.state, null, 1));
  }

  // Baseline from an older sync of the same lists: "<path>#^<id> | <list> | <title> | <due or -> | <star ja/nein> | <offen/erledigt>".
  async legacy() {
    const path = String(this.s.todoLegacyState || '').trim();
    const file = path ? this.app.vault.getFileByPath(path) : null;
    const out = new Map();
    if (!file) return out;
    for (const line of (await this.app.vault.cachedRead(file)).split('\n')) {
      const p = line.split(' | ');
      const m = p.length >= 6 && /#\^([\w-]+)$/.exec(p[0].trim());
      if (!m) continue;
      out.set(m[1].toLowerCase(), {
        title: p[2].trim(), due: p[3].trim() === '-' ? '' : p[3].trim(),
        star: /^(ja|yes)$/i.test(p[4].trim()), done: /^(erledigt|done)$/i.test(p[5].trim()),
      });
    }
    return out;
  }

  /* --- what the vault wants To Do to look like --- */

  listFor(tag) {
    const m = (this.s.todoLists || {})[tag];
    return m && m.id ? m : null;
  }

  async desired(task, history, project) {
    const desc = task.description || '';
    const nr = numberOf(desc);
    const text = plainLinks(plainTitle(coreText(desc)).replace(/^[A-Z]{1,4}\d+\s+/, '')).replace(/\s+/g, ' ').trim();
    const others = ownerTokens(desc).filter((o) => !C.me || !o.startsWith(C.me)).map((o) => o.replace(/^\[([^\]]*)\]$/, '$1'));
    const link = linkOf(desc);
    const skip = [C.source, this.s.todoSourceLabel].filter(Boolean);
    const hist = history.map((l) => plainLinks(l.replace(/^\s*[-*+]\s+/, '').trim())).filter((l) => l && !/ ⏱ \d+ min/u.test(l) && !skip.some((s) => l.includes(' ' + s + ':')));
    const vault = this.app.vault.getName();
    const lines = [(project ? project + ' · ' : '') + t('todo.note.from', { source: sourceTitle(task.path) })];
    if (others.length) lines.push(t('todo.note.with') + ': ' + others.join(', '));
    const dl = deadlineOf(desc);
    if (dl) lines.push(t('todo.note.until') + ': ' + dl);
    if (task.status.type === 'IN_PROGRESS') lines.push(t('todo.note.status') + ': ' + task.status.name);
    if (link) lines.push(t('todo.note.link') + ': ' + (link.label !== link.url ? link.label + ' ' : '') + link.url);
    if (hist.length) {
      lines.push(t('todo.note.history') + ':');
      for (const h of hist) lines.push('- ' + h);
    }
    lines.push(t('todo.note.open') + ': obsidian://open?vault=' + encodeURIComponent(vault) + '&file=' + encodeURIComponent(task.path));
    const day = (m) => (m && typeof m.isValid === 'function' && m.isValid() ? m.format('YYYY-MM-DD') : '');
    return {
      title: ((nr ? nr + ' ' : '') + text).slice(0, 250),
      due: day(task.dueDate),
      star: task.priority === '0' || task.priority === '1',
      done: task.status.type === 'DONE' || task.status.type === 'CANCELLED',
      body: lines.join('\n'),
    };
  }

  // Keeps the text you wrote yourself below the line "Open in Obsidian".
  mergeBody(managed, remoteBody) {
    const raw = String(remoteBody || '').replace(/\r\n/g, '\n');
    const markers = [I18N.de['todo.note.open'], I18N.en['todo.note.open']].map((m) => m + ':');
    const lines = raw.split('\n');
    const i = lines.findIndex((l) => markers.some((m) => l.trim().startsWith(m)));
    const own = i >= 0 ? lines.slice(i + 1).join('\n').replace(/^\n+/, '') : '';
    return own.trim() ? managed + '\n' + own : managed;
  }

  remoteOf(x) {
    return { title: x.title || '', due: todoDue(x), star: x.importance === 'high', done: x.status === 'completed' };
  }

  body(x) {
    const b = x && x.body;
    if (!b) return '';
    return b.contentType === 'html' ? String(b.content || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ') : String(b.content || '');
  }

  patchFor(want, remote, remoteBody, fields) {
    const patch = {};
    if (fields.includes('title') && want.title !== remote.title) patch.title = want.title;
    if (fields.includes('due') && want.due !== remote.due) patch.dueDateTime = want.due ? { dateTime: want.due + 'T00:00:00', timeZone: 'UTC' } : null;
    if (fields.includes('star') && want.star !== remote.star) patch.importance = want.star ? 'high' : 'normal';
    if (fields.includes('done') && want.done !== remote.done) patch.status = want.done ? 'completed' : 'notStarted';
    if (fields.includes('body')) {
      const merged = this.mergeBody(want.body, remoteBody);
      if (merged.trim() !== String(remoteBody || '').replace(/\r\n/g, '\n').trim()) patch.body = { content: merged, contentType: 'text' };
    }
    return patch;
  }

  /* --- sync --- */

  candidates() {
    const out = new Map();
    for (const x of this.plugin.tasksOf(this.plugin.tasksPlugin())) {
      const id = blockIdOf(x).toLowerCase();
      if (!id) continue;
      const tag = (x.tags || []).find((g) => g.startsWith(C.prefix)) || '';
      out.set(id, { task: x, tag, mine: isMine(x.description), list: this.listFor(tag) });
    }
    return out;
  }

  async history(task) {
    const file = this.app.vault.getFileByPath(task.path);
    if (!file) return [];
    const lines = (await this.app.vault.cachedRead(file)).split(/\r?\n/);
    const i = findTaskLine(lines, task);
    return i >= 0 ? childLines(lines, i) : [];
  }

  async sync(opts) {
    const o = opts || {};
    if (!this.signedIn() || !String(this.s.todoClientId || '').trim()) return null;
    if (this.busy) {
      this.again = true;
      return null;
    }
    this.busy = true;
    const dry = !!this.s.todoDryRun;
    if (dry && !o.show) {
      this.busy = false;
      return null;
    }
    try {
      const state = await this.loadState();
      const lists = Array.from(new Set(Object.values(this.s.todoLists || {}).filter((m) => m && m.id).map((m) => m.id)));
      if (!lists.length) return null;
      const remote = new Map();
      for (const id of lists) {
        for (const x of await this.pages('/me/todo/lists/' + encodeURIComponent(id) + '/tasks?$top=100')) remote.set(x.id, { x, list: id });
      }
      const cand = this.candidates();
      const projects = new Map((await this.plugin.projectEntries()).map((p) => [p.tag, p.name]));
      const since = String(this.s.todoSince || '').trim();
      const plan = [];
      const counts = { created: 0, updated: 0, closed: 0, pulled: 0, conflicts: 0 };
      const now = Date.now();
      const legacy = await this.legacy();

      // Adopt entries that already exist in To Do (same number at the start of the title).
      const byNumber = new Map();
      for (const [id, r] of remote) {
        const m = /^([A-Z]{1,4}\d+)\b/.exec(r.x.title || '');
        if (m && !Object.values(state.links).some((l) => l.todo === id)) byNumber.set(m[1].toLowerCase(), r);
      }

      const ids = new Set([...Object.keys(state.links)]);
      for (const [id, c] of cand) {
        if (!c.mine || !c.list || state.tombstones.includes(id)) continue;
        const open = c.task.status.type === 'TODO' || c.task.status.type === 'IN_PROGRESS';
        const created = c.task.createdDate && c.task.createdDate.isValid() ? c.task.createdDate.format('YYYY-MM-DD') : '';
        if (state.links[id] || (open && (byNumber.has(id) || state.forced.includes(id) || !since || (created && created >= since)))) ids.add(id);
      }

      for (const id of ids) {
        const c = cand.get(id);
        const link = state.links[id];
        const title = c ? (numberOf(c.task.description) || id) + ' ' + plainTitle(coreText(c.task.description)).replace(/^[A-Z]{1,4}\d+\s+/, '').slice(0, 70) : (link && link.vault && link.vault.title) || id;
        // The task vanished from the vault: complete it in To Do after ten minutes.
        if (!c) {
          if (!link) continue;
          link.missingSince = link.missingSince || now;
          if (now - link.missingSince < 600000) continue;
          const r = remote.get(link.todo);
          plan.push({ kind: 'complete', label: t('todo.act.complete'), title, run: async () => {
            if (r && r.x.status !== 'completed') await this.graph('PATCH', '/me/todo/lists/' + encodeURIComponent(r.list) + '/tasks/' + encodeURIComponent(r.x.id), { status: 'completed' });
            state.tombstones.push(id);
            delete state.links[id];
            counts.closed++;
          } });
          continue;
        }
        if (link) link.missingSince = 0;
        const history = await this.history(c.task);
        const want = await this.desired(c.task, history, projects.get(c.tag) || '');
        const inScope = c.mine && c.list;
        if (!link) {
          if (!inScope) continue;
          const found = byNumber.get(id);
          if (found && found.list === c.list.id) {
            // Adopt: baseline from the older sync state if there is one, otherwise from To Do as it is now.
            const remoteNow = this.remoteOf(found.x);
            const base = legacy.get(id) || remoteNow;
            plan.push({ kind: 'adopt', label: t('todo.act.adopt'), title: found.x.title, run: async () => {
              state.links[id] = { list: found.list, todo: found.x.id, remote: base, vault: { ...want, body: '' } };
            } });
            continue;
          }
          plan.push({ kind: 'create', label: t('todo.act.create', { list: c.list.name }), title: want.title, run: async () => {
            const body = { title: want.title, importance: want.star ? 'high' : 'normal', status: want.done ? 'completed' : 'notStarted', body: { content: want.body, contentType: 'text' } };
            if (want.due) body.dueDateTime = { dateTime: want.due + 'T00:00:00', timeZone: 'UTC' };
            const x = await this.graph('POST', '/me/todo/lists/' + encodeURIComponent(c.list.id) + '/tasks', body);
            state.links[id] = { list: c.list.id, todo: x.id, remote: this.remoteOf(x), vault: want };
            state.forced = state.forced.filter((f) => f !== id);
            counts.created++;
          } });
          continue;
        }
        const r = remote.get(link.todo);
        if (!r) {
          plan.push({ kind: 'forget', label: t('todo.act.forget'), title, run: async () => {
            state.tombstones.push(id);
            delete state.links[id];
          } });
          continue;
        }
        if (!inScope || r.list !== c.list.id) {
          if (inScope) {
            // Project changed: create in the new list, delete in the old one, keep your own notes.
            plan.push({ kind: 'move', label: t('todo.act.move', { list: c.list.name }), title, run: async () => {
              const body = { title: r.x.title, importance: want.star ? 'high' : 'normal', status: want.done ? 'completed' : 'notStarted', body: { content: this.mergeBody(want.body, this.body(r.x)), contentType: 'text' } };
              if (want.due) body.dueDateTime = { dateTime: want.due + 'T00:00:00', timeZone: 'UTC' };
              const x = await this.graph('POST', '/me/todo/lists/' + encodeURIComponent(c.list.id) + '/tasks', body);
              await this.graph('DELETE', '/me/todo/lists/' + encodeURIComponent(r.list) + '/tasks/' + encodeURIComponent(r.x.id));
              state.links[id] = { list: c.list.id, todo: x.id, remote: this.remoteOf(x), vault: want };
              counts.updated++;
            } });
          } else {
            plan.push({ kind: 'complete', label: t('todo.act.complete'), title, run: async () => {
              if (r.x.status !== 'completed') await this.graph('PATCH', '/me/todo/lists/' + encodeURIComponent(r.list) + '/tasks/' + encodeURIComponent(r.x.id), { status: 'completed' });
              delete state.links[id];
              counts.closed++;
            } });
          }
          continue;
        }
        // Linked and in scope: first take over what you changed in To Do, then align To Do with the vault.
        const remoteNow = this.remoteOf(r.x);
        const rb = link.remote || remoteNow;
        const vb = link.vault || want;
        const pulls = [];
        const conflicts = [];
        for (const f of ['done', 'due', 'star', 'title']) {
          if (remoteNow[f] === rb[f]) continue;
          if (f !== 'title' && want[f] !== vb[f] && want[f] !== remoteNow[f]) {
            conflicts.push(f);
            continue;
          }
          if (f === 'title' || want[f] !== remoteNow[f]) pulls.push(f);
        }
        const fields = ['due', 'star', 'done', 'body'].filter((f) => !conflicts.includes(f) && !pulls.includes(f));
        if (want.title !== vb.title && !pulls.includes('title')) fields.push('title');
        const after = { ...want };
        for (const f of pulls) if (f !== 'title') after[f] = remoteNow[f];
        const patch = this.patchFor(after, remoteNow, this.body(r.x), fields);
        if (conflicts.length) {
          counts.conflicts++;
          plan.push({ kind: 'conflict', label: t('todo.act.conflict'), title, details: conflicts.map((f) => f + ': To Do ' + JSON.stringify(remoteNow[f]) + ' / Obsidian ' + JSON.stringify(want[f])) });
        }
        if (pulls.length) {
          const details = pulls.map((f) => this.pullText(f, remoteNow, want, r.x));
          plan.push({ kind: 'pull', label: t('todo.act.pull'), title, details, run: async () => {
            await this.pull(c.task, pulls, remoteNow, r.x);
            counts.pulled++;
          } });
        }
        if (Object.keys(patch).length) {
          plan.push({ kind: 'update', label: patch.status === 'completed' ? t('todo.act.complete') : t('todo.act.update'), title,
            details: Object.keys(patch).map((k) => (k === 'body' ? t('todo.note.history') + ' / ' + t('todo.note.open') : k)), run: async () => {
              const x = await this.graph('PATCH', '/me/todo/lists/' + encodeURIComponent(r.list) + '/tasks/' + encodeURIComponent(r.x.id), patch);
              link.remote = this.remoteOf(x.id ? x : { ...r.x, ...patch });
              if (patch.status === 'completed') counts.closed++;
              else counts.updated++;
            } });
        }
        plan.push({ kind: 'baseline', run: async () => {
          const keep = link.remote && Object.keys(patch).length ? link.remote : remoteNow;
          link.remote = { ...keep };
          for (const f of conflicts) link.remote[f] = rb[f];
          link.vault = { ...after, body: want.body };
          for (const f of conflicts) link.vault[f] = vb[f];
        } });
      }

      const visible = plan.filter((a) => a.kind !== 'baseline');
      if (dry) {
        if (o.show) new TodoPlanModal(this.app, plan.filter((a) => a.kind !== 'baseline')).open();
        this.last = moment().format(C.timeFmt) + ' · ' + t('todo.dry.title') + ': ' + visible.length;
        return plan;
      }
      for (const a of plan) {
        if (!a.run) continue;
        try {
          await a.run();
        } catch (e) {
          console.warn('[Tasks Command Center] To Do', a.kind, a.title, e);
        }
      }
      await this.saveState();
      this.last = moment().format(C.dateFmt + ' ' + C.timeFmt) + ': ' + t('todo.summary', counts);
      if (o.show || counts.pulled || counts.conflicts) new Notice('To Do: ' + t('todo.summary', counts));
      return plan;
    } catch (e) {
      console.error('[Tasks Command Center] To Do', e);
      this.last = moment().format(C.timeFmt) + ': ' + String((e && e.message) || e);
      if (o.show) new Notice(t('todo.failed', { message: String((e && e.message) || e) }), 12000);
      return null;
    } finally {
      this.busy = false;
      if (this.again) {
        this.again = false;
        window.setTimeout(() => void this.sync(), 1000);
      }
    }
  }

  pullText(f, remoteNow, want, x) {
    const label = this.s.todoSourceLabel || '☑️ To Do';
    const prio = (code) => t('prio.' + PRIO[code][0]);
    if (f === 'done') return label + ': ' + (remoteNow.done ? t('todo.c.done') + (todoDone(x) ? ' (' + moment(todoDone(x)).format(C.dateFmt) + ')' : '') : t('todo.c.reopened'));
    if (f === 'due') return label + ': 📅 ' + (want.due ? moment(want.due).format(C.shortFmt) : '–') + ' → ' + (remoteNow.due ? moment(remoteNow.due).format(C.shortFmt) : '–');
    if (f === 'star') return label + ': ' + t('w.priority', { from: prio(remoteNow.star ? '3' : '1'), to: prio(remoteNow.star ? '1' : '3') });
    return label + ': ' + t('todo.c.title', { text: quote(remoteNow.title) });
  }

  // Takes changes made in To Do over into the task line, with one history line each.
  async pull(task, fields, remoteNow, x) {
    const p = this.plugin;
    const label = this.s.todoSourceLabel || '☑️ To Do';
    const today = moment().format(C.dateFmt);
    const doneDay = todoDone(x);
    const statuses = await p.excel.statusNames();
    await p.editTask(task, (cur) => {
      let next = cur;
      for (const f of fields) {
        if (f === 'done') {
          const type = remoteNow.done ? 'DONE' : 'TODO';
          const sym = (statuses.list.find((s) => s.type === type) || {}).symbol;
          const status = (p.tasksOf(p.tasksPlugin()).find((y) => y.status.symbol === sym) || {}).status;
          if (status) next = p.withChanges(next, { status, doneDate: remoteNow.done ? moment(doneDay || undefined) : null, cancelledDate: null });
        } else if (f === 'due') next = p.withChanges(next, { dueDate: remoteNow.due ? moment(remoteNow.due, 'YYYY-MM-DD') : null });
        else if (f === 'star') {
          if (remoteNow.star) next = p.withChanges(next, { priority: '1' });
          else if (next.priority === '1' || next.priority === '0') next = p.withChanges(next, { priority: '3' });
        }
      }
      return next;
    }, (cur, next) => fields.map((f) => {
      const day = f === 'done' && remoteNow.done && doneDay ? moment(doneDay).format(C.dateFmt) : today;
      const prio = (code) => t('prio.' + (PRIO[code] || PRIO['3'])[0]);
      let text;
      if (f === 'done') text = remoteNow.done ? t('todo.c.done') : t('todo.c.reopened');
      else if (f === 'due') text = '📅 ' + (fmtDate(cur.dueDate) || '–') + ' → ' + (fmtDate(next.dueDate) || '–');
      else if (f === 'star') text = cur.priority === next.priority ? '' : t('w.priority', { from: prio(cur.priority), to: prio(next.priority) });
      else text = t('todo.c.title', { text: quote(remoteNow.title) });
      return text ? day + ' ' + label + ': ' + text : null;
    }));
  }
}

/* ---------- Timeline ---------- */

const TL_BLOCK = 'tasks-command-center-timeline';
const TL_DAY = { week: 34, month: 14, quarter: 5 };
const TL_SPAN = { week: 42, month: 91, quarter: 182 };
const DAY_MS = 86400000;

const dayNum = (iso) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY_MS);
const isoOfDay = (n) => new Date(n * DAY_MS).toISOString().slice(0, 10);
const isoOfMoment = (m) => (m && typeof m.isValid === 'function' && m.isValid() ? m.format('YYYY-MM-DD') : '');
const truthy = (v) => /^(true|yes|ja|1|on)$/i.test(String(v || '').trim());

class ImagePickModal extends SuggestModal {
  constructor(app, onChoose) {
    super(app);
    this.onChoose = onChoose;
    this.setPlaceholder(t('set.excel.logoPick'));
  }
  getSuggestions(q) {
    const s = q.trim().toLowerCase();
    const files = this.app.vault.getFiles().filter((f) => /^(png|jpe?g)$/i.test(f.extension) && f.path.toLowerCase().includes(s));
    return [{ path: '' }].concat(files.slice(0, 80));
  }
  renderSuggestion(f, el) {
    el.createDiv({ text: f.path || t('set.excel.logoNone') });
  }
  onChooseSuggestion(f) {
    this.onChoose(f.path || '');
  }
}

class TimelineChild extends MarkdownRenderChild {
  constructor(plugin, source, containerEl, sourcePath) {
    super(containerEl);
    this.plugin = plugin;
    this.sourcePath = sourcePath;
    const o = {};
    for (const line of String(source || '').split('\n')) {
      const m = /^\s*([a-z]+)\s*:\s*(.*?)\s*$/i.exec(line);
      if (m) o[m[1].toLowerCase()] = m[2];
    }
    this.zoom = TL_DAY[o.zoom] ? o.zoom : 'month';
    this.group = o.group === 'person' ? 'person' : 'project';
    this.mine = truthy(o.mine);
    this.done = truthy(o.done);
    this.undated = truthy(o.undated);
    this.embedded = truthy(o.embedded);
    this.projects = splitList(o.project || o.projects || '').map((x) => (x.startsWith('#') ? x : '#' + x));
    this.offset = 0;
    this.dragging = false;
    this.busy = false;
    // Optional extra filter (task → boolean), set by the view.
    this.match = null;
  }

  onload() {
    this.plugin.timelines.add(this);
    void this.render();
  }

  onunload() {
    this.plugin.timelines.delete(this);
  }

  refresh() {
    if (!this.dragging) void this.render();
  }

  range() {
    const span = TL_SPAN[this.zoom];
    const today = dayNum(isoDay(new Date()));
    const from = today - Math.round(span / 6) + this.offset;
    return { from, to: from + span, today };
  }

  async items(from, to, today) {
    const p = this.plugin;
    const model = await p.dashboardModel();
    const names = new Map();
    const order = new Map();
    let k = 0;
    for (const g of model.groups) {
      for (const pr of g.projects) {
        names.set(pr.tag, pr.name);
        order.set(pr.tag, k++);
      }
    }
    const out = [];
    let undated = 0;
    for (const x of p.tasksOf(p.tasksPlugin())) {
      const type = x.status.type;
      const open = type === 'TODO' || type === 'IN_PROGRESS';
      if (!open && !(this.done && (type === 'DONE' || type === 'CANCELLED'))) continue;
      const tag = (x.tags || []).find((g) => g.startsWith(C.prefix)) || '';
      if (this.projects.length && !this.projects.includes(tag)) continue;
      if (this.mine && !isMine(x.description)) continue;
      if (this.match && !this.match(x)) continue;
      const due = isoOfMoment(x.dueDate);
      const sch = isoOfMoment(x.scheduledDate);
      const st = isoOfMoment(x.startDate);
      const cr = isoOfMoment(x.createdDate);
      const closed = isoOfMoment(x.doneDate) || isoOfMoment(x.cancelledDate);
      const end = due || sch || st || (open ? '' : closed);
      if (!end && !(open && this.undated)) {
        if (open) undated++;
        continue;
      }
      let a = dayNum(st || sch || cr || end || isoOfDay(today));
      let b = end ? dayNum(end) : today;
      if (b < a) [a, b] = [b, a];
      const overdue = open && !!due && dayNum(due) < today;
      if ((b < from && !overdue) || a >= to) continue;
      out.push({
        task: x, tag, a, b, open, type, overdue,
        planned: !!(st || sch), due: due ? dayNum(due) : null, noDate: !end,
        project: names.get(tag) || tag || t('dash.noProject'), order: order.has(tag) ? order.get(tag) : 99999,
        nr: numberOf(x.description), text: plainLinks(plainTitle(coreText(x.description)).replace(/^[A-Z]{1,4}\d+\s+/, '')),
        owners: ownerTokens(x.description).map((o) => o.replace(/^\[([^\]]*)\]$/, '$1')),
        dates: { due, sch, st, cr, closed },
      });
    }
    return { out, undated };
  }

  async render() {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.draw();
    } catch (e) {
      console.error('[Tasks Command Center] timeline', e);
    } finally {
      this.busy = false;
    }
  }

  async draw() {
    const { from, to, today } = this.range();
    const dayW = TL_DAY[this.zoom];
    const { out, undated } = await this.items(from, to, today);
    const root = this.containerEl;
    root.empty();
    root.addClass('tcc-timeline');

    const bar = root.createDiv({ cls: 'tcc-tl-toolbar' });
    const button = (text, tip, run, active) => {
      const b = bar.createEl('button', { text, cls: active ? 'is-active' : '' });
      setTooltip(b, tip);
      b.addEventListener('click', () => {
        run();
        this.refresh();
      });
    };
    const gap = () => bar.createSpan({ cls: 'tcc-tl-gap' });
    const span = to - from;
    button('‹', t('tl.prev'), () => { this.offset -= Math.round(span / 2); });
    button(t('tl.today'), t('tl.today'), () => { this.offset = 0; });
    button('›', t('tl.next'), () => { this.offset += Math.round(span / 2); });
    gap();
    for (const z of ['week', 'month', 'quarter']) button(t('tl.zoom.' + z), t('tl.zoom.' + z), () => { this.zoom = z; this.offset = 0; }, this.zoom === z);
    gap();
    button(t('tl.byProject'), t('tl.byProject'), () => { this.group = 'project'; }, this.group === 'project');
    button(t('tl.byPerson'), t('tl.byPerson'), () => { this.group = 'person'; }, this.group === 'person');
    gap();
    if (!this.embedded) {
      button(t('tl.mine'), t('tl.mine'), () => { this.mine = !this.mine; }, this.mine);
      button(t('tl.done'), t('tl.done'), () => { this.done = !this.done; }, this.done);
    }
    button(t('tl.undatedBtn'), t('tl.undatedTip'), () => { this.undated = !this.undated; }, this.undated);

    const groups = new Map();
    for (const it of out) {
      const keys = this.group === 'person'
        ? (it.owners.length ? it.owners.map((o) => (C.uncertainRe ? o.replace(C.uncertainRe, '') : o)) : [C.me || '–'])
        : [it.project];
      for (const key of keys) {
        if (!groups.has(key)) groups.set(key, { name: key, order: this.group === 'project' ? it.order : 0, items: [] });
        groups.get(key).items.push(it);
      }
    }
    const list = Array.from(groups.values()).sort((x, y) => x.order - y.order || x.name.localeCompare(y.name, C.lang));
    for (const g of list) g.items.sort((x, y) => (x.due ?? x.b) - (y.due ?? y.b) || numberSortKey(x.nr).localeCompare(numberSortKey(y.nr)));

    const scroll = root.createDiv({ cls: 'tcc-tl-scroll' });
    const grid = scroll.createDiv({ cls: 'tcc-tl-grid' });
    grid.setCssProps({ '--tcc-day': dayW + 'px', '--tcc-lane': span * dayW + 'px' });

    // Scale: months, weeks, days
    const head = grid.createDiv({ cls: 'tcc-tl-head' });
    head.createDiv({ cls: 'tcc-tl-corner', text: this.group === 'project' ? t('tl.byProject') : t('tl.byPerson') });
    const scale = head.createDiv({ cls: 'tcc-tl-scale' });
    const seg = (row, x0, x1, text, cls) => {
      const el = row.createDiv({ cls: 'tcc-tl-seg' + (cls ? ' ' + cls : ''), text });
      el.setCssProps({ '--x': (x0 - from) * dayW + 'px', '--w': (x1 - x0) * dayW + 'px' });
    };
    const months = scale.createDiv({ cls: 'tcc-tl-months' });
    for (let d = from; d < to;) {
      const m = moment(isoOfDay(d));
      const next = Math.min(to, dayNum(m.clone().add(1, 'month').startOf('month').format('YYYY-MM-DD')));
      seg(months, d, next, (next - d) * dayW > 60 ? m.format('MMMM YYYY') : m.format('MMM'));
      d = next;
    }
    const weeks = scale.createDiv({ cls: 'tcc-tl-weeks' });
    for (let d = from; d < to;) {
      const m = moment(isoOfDay(d));
      const next = Math.min(to, d + (7 - ((m.isoWeekday() + 6) % 7)));
      seg(weeks, d, next, (next - d) * dayW >= 26 ? t('tl.week', { n: m.isoWeek() }) : '');
      d = next;
    }
    if (dayW >= 20) {
      const days = scale.createDiv({ cls: 'tcc-tl-days' });
      for (let d = from; d < to; d++) {
        const wd = moment(isoOfDay(d)).isoWeekday();
        seg(days, d, d + 1, String(moment(isoOfDay(d)).date()), (wd > 5 ? 'is-weekend' : '') + (d === today ? ' is-today' : ''));
      }
    }

    // Body with weekend shading and the today line
    const body = grid.createDiv({ cls: 'tcc-tl-body' });
    const bg = body.createDiv({ cls: 'tcc-tl-bg' });
    if (dayW >= 10) {
      for (let d = from; d < to; d++) {
        if (moment(isoOfDay(d)).isoWeekday() > 5) bg.createDiv({ cls: 'tcc-tl-weekend' }).setCssProps({ '--x': (d - from) * dayW + 'px' });
      }
    }
    if (today >= from && today < to) bg.createDiv({ cls: 'tcc-tl-today' }).setCssProps({ '--x': (today - from) * dayW + dayW / 2 + 'px' });

    for (const g of list) {
      const gh = body.createDiv({ cls: 'tcc-tl-group' });
      const gl = gh.createDiv({ cls: 'tcc-tl-label' });
      gl.createSpan({ text: g.name });
      gl.createSpan({ cls: 'tcc-tl-count', text: String(g.items.length) });
      for (const it of g.items) this.row(body, it, from, to, today, dayW);
    }
    if (!out.length) body.createDiv({ cls: 'tcc-tl-empty', text: t('tl.empty') });
    const foot = root.createDiv({ cls: 'tcc-tl-foot' });
    if (undated) foot.createSpan({ text: t('tl.undated', { n: undated }) + ' ' });
    foot.createSpan({ text: Platform.isMobile ? t('tl.hintMobile') : t('tl.hint') });

    // Keep "today" in view when the window is first drawn.
    if (this.offset === 0 && today >= from && today < to) {
      window.setTimeout(() => {
        scroll.scrollLeft = Math.max(0, (today - from) * dayW - scroll.clientWidth / 3);
      }, 0);
    }
  }

  row(body, it, from, to, today, dayW) {
    const row = body.createDiv({ cls: 'tcc-tl-row' + (it.open ? '' : ' is-closed') });
    const label = row.createDiv({ cls: 'tcc-tl-label' });
    if (it.nr) label.createSpan({ cls: 'tcc-tl-nr', text: it.nr });
    label.createSpan({ cls: 'tcc-tl-text', text: it.text });
    const extra = this.group === 'project' ? it.owners.join(', ') : it.project;
    if (extra) label.createSpan({ cls: 'tcc-tl-sub', text: extra });
    label.addEventListener('click', (ev) => void this.plugin.openSource(it.task, ev));
    label.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      showTaskMenu(this.plugin, ev, it.task);
    });
    setTooltip(label, (it.nr ? it.nr + ' ' : '') + it.text);
    const lane = row.createDiv({ cls: 'tcc-tl-lane' });
    const a = Math.max(it.a, from);
    const b = Math.min(it.b, to - 1);
    const status = { TODO: 'todo', IN_PROGRESS: 'progress', DONE: 'done', CANCELLED: 'cancelled' }[it.type] || 'todo';
    const el = lane.createDiv({
      cls: 'tcc-tl-bar is-' + status + (it.overdue ? ' is-overdue' : '') + (it.planned ? ' is-planned' : '') + (it.noDate ? ' is-undated' : '')
        + (it.a < from ? ' is-cut-left' : '') + (it.b >= to ? ' is-cut-right' : '')
        + (it.task.priority === '0' || it.task.priority === '1' ? ' is-high' : ''),
    });
    el.setCssProps({ '--x': (a - from) * dayW + 'px', '--w': Math.max(1, b - a + 1) * dayW + 'px' });
    if ((b - a + 1) * dayW >= 46 && it.nr) el.createSpan({ cls: 'tcc-tl-bar-text', text: it.nr });
    if (it.overdue && today > from) {
      const s0 = Math.max(it.due, from);
      lane.createDiv({ cls: 'tcc-tl-late' }).setCssProps({ '--x': (s0 - from) * dayW + dayW / 2 + 'px', '--w': (Math.min(today, to) - s0) * dayW + 'px' });
    }
    if (it.due !== null && it.due >= from && it.due < to) {
      lane.createDiv({ cls: 'tcc-tl-due' + (it.overdue ? ' is-overdue' : '') }).setCssProps({ '--x': (it.due - from) * dayW + dayW / 2 + 'px' });
    }
    const fmt = (iso) => (iso ? moment(iso).format(C.dateFmt) : '');
    const lines = [(it.nr ? it.nr + ' ' : '') + it.text];
    if (it.owners.length) lines.push(C.marker + ' ' + it.owners.join(', '));
    const d = it.dates;
    const when = [];
    if (d.cr) when.push(t('x.col.created') + ' ' + fmt(d.cr));
    if (d.st) when.push(t('tl.start') + ' ' + fmt(d.st));
    if (d.sch) when.push(t('tl.scheduled') + ' ' + fmt(d.sch));
    if (d.due) when.push(t('x.col.due') + ' ' + fmt(d.due) + (it.overdue ? ' (' + t('x.kpi.overdue').toLowerCase() + ')' : ''));
    if (d.closed) when.push(t('x.col.closed') + ' ' + fmt(d.closed));
    lines.push(when.join(' · '));
    setTooltip(el, lines.join('\n'));
    this.interact(el, it, dayW);
  }

  interact(el, it, dayW) {
    el.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      showTaskMenu(this.plugin, ev, it.task);
    });
    const canDrag = !Platform.isMobile && it.open && (it.due !== null || it.planned);
    if (canDrag) el.createDiv({ cls: 'tcc-tl-handle' });
    el.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      ev.preventDefault();
      const resize = !it.planned || (ev.target instanceof Element && ev.target.closest('.tcc-tl-handle'));
      const x0 = ev.clientX;
      let delta = 0;
      let moved = false;
      const move = (e) => {
        if (!canDrag) return;
        if (Math.abs(e.clientX - x0) > 4) moved = true;
        if (!moved) return;
        this.dragging = true;
        el.addClass('is-dragging');
        delta = Math.round((e.clientX - x0) / dayW);
        el.setCssProps(resize ? { '--dw': delta * dayW + 'px', '--dx': '0px' } : { '--dx': delta * dayW + 'px', '--dw': '0px' });
      };
      const up = (e) => {
        activeDocument.removeEventListener('pointermove', move);
        activeDocument.removeEventListener('pointerup', up);
        el.removeClass('is-dragging');
        this.dragging = false;
        if (moved && delta) void this.plugin.shiftTaskDates(it.task, delta, resize ? 'end' : 'all').then(() => this.refresh());
        else if (moved) this.refresh();
        else if (Keymap.isModEvent(e)) void this.plugin.openSource(it.task, e);
        else {
          this.plugin.expect(it.task, 'modal');
          void this.plugin.editInline(e, it.task);
        }
      };
      activeDocument.addEventListener('pointermove', move);
      activeDocument.addEventListener('pointerup', up);
    });
  }
}

/* ---------- Filters of the view: pure functions, shared by the views and the tests ---------- */

const PL_NO_FILTER = { persons: [], keys: [], prios: [], field: 'due', mode: 'day', from: '', to: '', query: '' };
const TASKS_PRIO = { 0: 'highest', 1: 'high', 2: 'medium', 3: 'none', 4: 'low', 5: 'lowest' };
// Date modes: one day, a range, or a period relative to today (computed anew every time).
const DATE_MODES = ['day', 'range', 'overdue', 'today', 'thisweek', 'next7', 'nextweek', 'thismonth'];

// Owners of a task as plain names, without brackets and without the mark for assumed owners.
// The mark comes off first: "[Maria Lopez] (assumed)" is a bracketed name followed by the mark.
const ownerNames = (desc) => ownerTokens(desc).map((o) => (C.uncertainRe ? o.replace(C.uncertainRe, '') : o).trim())
  .map((o) => o.replace(/^\[([^\]]*)\]$/, '$1')).filter(Boolean);

const taskDate = (x, field) => {
  if (field === 'scheduled') return isoOfMoment(x.scheduledDate);
  if (field === 'created') return isoOfMoment(x.createdDate);
  if (field === 'done') return isoOfMoment(x.doneDate) || isoOfMoment(x.cancelledDate);
  return isoOfMoment(x.dueDate);
};

// The dates a filter covers: { from, to } as YYYY-MM-DD, '' for an open end.
const filterWindow = (f, today) => {
  const d = moment(today || isoDay(new Date()), 'YYYY-MM-DD');
  const iso = (m) => m.format('YYYY-MM-DD');
  switch (f.mode) {
    case 'overdue': return { from: '', to: iso(d.clone().subtract(1, 'day')) };
    case 'today': return { from: iso(d), to: iso(d) };
    case 'thisweek': return { from: iso(d.clone().isoWeekday(1)), to: iso(d.clone().isoWeekday(7)) };
    case 'next7': return { from: iso(d), to: iso(d.clone().add(7, 'days')) };
    case 'nextweek': return { from: iso(d.clone().add(1, 'week').isoWeekday(1)), to: iso(d.clone().add(1, 'week').isoWeekday(7)) };
    case 'thismonth': return { from: iso(d.clone().startOf('month')), to: iso(d.clone().endOf('month')) };
    case 'range': return { from: f.from || '', to: f.to || '' };
    default: return { from: f.from || '', to: f.from || '' };
  }
};

const filterActive = (f) => !!(f.persons.length || f.keys.length || f.prios.length || f.from || f.to || String(f.query || '').trim()
  || (f.mode && f.mode !== 'day' && f.mode !== 'range'));

// Whether a task passes the filters people, priority, number and date. The extra Tasks query is applied by Tasks itself.
const filterMatches = (f, x, today) => {
  const desc = x.description || '';
  if (f.persons.length && !f.persons.some((n) => (C.me && n === C.me ? isMine(desc) : ownerNames(desc).includes(n)))) return false;
  if (f.prios.length && !f.prios.includes(String(x.priority))) return false;
  if (f.keys.length && !f.keys.includes(numberOf(desc))) return false;
  const w = filterWindow(f, today);
  if (w.from || w.to) {
    const d = taskDate(x, f.field);
    if (!d || (w.from && d < w.from) || (w.to && d > w.to)) return false;
    if (f.mode === 'overdue' && !(x.status.type === 'TODO' || x.status.type === 'IN_PROGRESS')) return false;
  }
  return true;
};

// The same filters as lines of a Tasks query (for the list), including the extra query.
const filterQueryLines = (f, today) => {
  const lines = [];
  const any = (parts) => (parts.length === 1 ? parts[0] : parts.map((x) => '(' + x + ')').join(' OR '));
  if (f.persons.length && C.marker) {
    const m = escapeRegExp(C.marker);
    lines.push(any(f.persons.map((n) => {
      if (C.me && n === C.me) return mineFilter();
      if (C.everyone.includes(n)) return 'description regex matches /' + m + '[^#]*\\b' + escapeRegExp(n) + '\\b/';
      // [[Name]], [[Name|…]] or [Name]; Tasks refuses nested quantifiers, so the pattern stays flat.
      return 'description regex matches /' + m + '[^#]*\\[\\[?' + escapeRegExp(n) + '[\\]|]/';
    })));
  }
  if (f.prios.length) lines.push(any(f.prios.map((p) => 'priority is ' + TASKS_PRIO[p])));
  if (f.keys.length) lines.push('description regex matches /^\\s*\\*\\*(' + f.keys.map(escapeRegExp).join('|') + ')\\b/');
  const w = filterWindow(f, today);
  if (w.from || w.to) {
    const k = ['scheduled', 'created', 'done'].includes(f.field) ? f.field : 'due';
    if (w.from && w.to) lines.push(w.from === w.to ? k + ' on ' + w.from : k + ' in ' + w.from + ' ' + w.to);
    else if (w.from) lines.push(k + ' on or after ' + w.from);
    else lines.push(k + ' on or before ' + w.to);
  }
  for (const l of String(f.query || '').split('\n').map((s) => s.trim()).filter(Boolean)) lines.push(l);
  return lines;
};

// A short name for a filter set, used when saving a view: "Acme · Jane · overdue".
const filterLabel = (f, view, projectName) => {
  const parts = [];
  if (projectName) parts.push(projectName);
  if (view.mine) parts.push(t('tl.mine'));
  for (const n of f.persons) parts.push(C.me && n === C.me ? t('pl.f.me') : n.split(' ')[0]);
  if (f.keys.length) parts.push(f.keys.slice(0, 3).join(', ') + (f.keys.length > 3 ? ' …' : ''));
  if (f.prios.length) parts.push(f.prios.map((p) => PRIO[p][1]).join(''));
  if (f.mode && !['day', 'range'].includes(f.mode)) parts.push(t('pl.f.mode.' + f.mode));
  else if (f.from || f.to) parts.push([f.from, f.to].filter(Boolean).join('–'));
  if (String(f.query || '').trim()) parts.push(t('pl.f.queryShort'));
  return parts.join(' · ') || t('pl.v.all');
};

/* ---------- Planner: calendar, agenda, kanban, heatmap (and the timeline) ---------- */

const PL_BLOCK = 'tasks-command-center-planner';
const PL_VIEWS = ['list', 'timeline', 'calendar', 'agenda', 'kanban', 'heatmap', 'time'];

const newFilter = () => ({ ...PL_NO_FILTER, persons: [], keys: [], prios: [] });

const plOptions = (source) => {
  const o = {};
  for (const line of String(source || '').split('\n')) {
    const m = /^\s*([a-z]+)\s*:\s*(.*?)\s*$/i.exec(line);
    if (m) o[m[1].toLowerCase()] = m[2];
  }
  return o;
};

class PlannerChild extends MarkdownRenderChild {
  constructor(plugin, source, containerEl, sourcePath) {
    super(containerEl);
    this.plugin = plugin;
    this.sourcePath = sourcePath;
    const o = plOptions(source);
    this.view = PL_VIEWS.includes(o.view) ? o.view : 'calendar';
    this.mine = truthy(o.mine);
    this.done = truthy(o.done);
    this.project = o.project ? (o.project.startsWith('#') ? o.project : '#' + o.project) : '';
    this.month = 0;
    this.days = [7, 14, 30].includes(Number(o.days)) ? Number(o.days) : 14;
    this.columns = o.columns === 'priority' ? 'priority' : 'status';
    this.lanes = ['project', 'person'].includes(o.lanes) ? o.lanes : 'none';
    this.heat = 'due';
    this.heatDay = null;
    this.sub = null;
    this.busy = false;
    this.again = false;
    this.dragging = false;
    this.f = newFilter();
    this.options = { persons: [], keys: [] };
    this.selecting = false;
    this.selected = new Map();
    this.queryError = '';
    this.baseKeys = null;
    this.lastItems = [];
    this.listHits = new Set();
    this.pop = null;
    this.soon = null;
  }

  onload() {
    this.plugin.timelines.add(this);
    const doc = this.containerEl.ownerDocument;
    // A click outside the open filter list closes it; so does Escape.
    this.registerDomEvent(doc, 'mousedown', (ev) => {
      if (!this.pop) return;
      const el = ev.target;
      if (el && this.pop.el.contains(el)) return;
      if (el && typeof el.closest === 'function' && el.closest('[data-tcc-pop="' + this.pop.key + '"]')) return;
      this.closePop();
    });
    this.registerDomEvent(doc, 'keydown', (ev) => {
      if (ev.key === 'Escape' && this.pop) this.closePop();
    });
    void this.render();
  }

  onunload() {
    this.plugin.timelines.delete(this);
    this.closePop();
    if (this.soon) window.clearTimeout(this.soon);
  }

  refresh() {
    if (!this.dragging) void this.render();
  }

  async render() {
    if (this.busy) {
      this.again = true;
      return;
    }
    this.busy = true;
    try {
      await this.draw();
    } catch (e) {
      console.error('[Tasks Command Center] planner', e);
    } finally {
      this.busy = false;
      if (this.again) {
        this.again = false;
        void this.render();
      }
    }
  }

  /* --- data --- */

  async collect() {
    const p = this.plugin;
    const model = await p.dashboardModel();
    const names = new Map();
    for (const g of model.groups) for (const pr of g.projects) names.set(pr.tag, pr.name);
    this.projectList = model.groups.flatMap((g) => g.projects);
    const today = isoDay(new Date());
    const out = [];
    const people = new Map();
    const keys = new Map();
    let mine = 0;
    this.listHits = new Set();
    let base = p.tasksOf(p.tasksPlugin());
    this.queryError = '';
    this.baseKeys = null;
    try {
      const hits = p.queryTasks(this.f.query || '');
      if (hits) {
        base = hits;
        this.baseKeys = new Set(hits.map((x) => x.path + '|' + x.taskLocation.lineNumber));
      }
    } catch (e) {
      this.queryError = String((e && e.message) || e);
      const hits = p.queryTasks('');
      if (hits) {
        base = hits;
        this.baseKeys = new Set(hits.map((x) => x.path + '|' + x.taskLocation.lineNumber));
      }
    }
    for (const x of base) {
      const type = x.status.type;
      const open = type === 'TODO' || type === 'IN_PROGRESS';
      if (!open && !this.done && this.view !== 'kanban' && !(this.view === 'heatmap' && this.heat === 'done')) continue;
      const tag = (x.tags || []).find((g) => g.startsWith(C.prefix)) || '';
      if (this.project && tag !== this.project) continue;
      if (this.mine && !isMine(x.description)) continue;
      // Choices for the filters come from the tasks before these filters apply.
      const me = isMine(x.description);
      if (me) mine++;
      for (const n of ownerNames(x.description)) if (n !== C.me) people.set(n, (people.get(n) || 0) + 1);
      const number = numberOf(x.description);
      if (number && !keys.has(number)) keys.set(number, plainLinks(plainTitle(coreText(x.description)).replace(/^[A-Z]{1,4}\d+\s+/, '')));
      if (!this.matches(x)) continue;
      if (open) this.listHits.add((!tag ? '' : names.has(tag) ? tag : '*') + '|' + (me ? 'mine' : 'others'));
      const due = isoOfMoment(x.dueDate);
      out.push({
        task: x, tag, open, type, key: x.path + '|' + x.taskLocation.lineNumber,
        project: names.get(tag) || '', nr: numberOf(x.description),
        text: plainLinks(plainTitle(coreText(x.description)).replace(/^[A-Z]{1,4}\d+\s+/, '')),
        owners: ownerTokens(x.description).map((o) => o.replace(/^\[([^\]]*)\]$/, '$1')),
        prio: x.priority, due, sch: isoOfMoment(x.scheduledDate), created: isoOfMoment(x.createdDate),
        closed: isoOfMoment(x.doneDate) || isoOfMoment(x.cancelledDate), overdue: open && !!due && due < today,
      });
    }
    out.sort((a, b) => numberSortKey(a.nr).localeCompare(numberSortKey(b.nr)) || a.text.localeCompare(b.text));
    const persons = Array.from(people, ([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
    if (C.me) persons.unshift({ name: C.me, count: mine });
    this.options = {
      persons,
      keys: Array.from(keys, ([nr, text]) => ({ nr, text })).sort((a, b) => numberSortKey(a.nr).localeCompare(numberSortKey(b.nr))),
    };
    this.lastItems = out;
    return out;
  }

  /* --- filters: persons, date, priority, number --- */

  filtersActive() {
    return filterActive(this.f);
  }

  // Filters of the row, plus the set of the Tasks API (global query of Tasks, extra query).
  matches(x) {
    if (this.baseKeys && !this.baseKeys.has(x.path + '|' + x.taskLocation.lineNumber)) return false;
    return filterMatches(this.f, x);
  }

  queryLines() {
    return filterQueryLines(this.queryError ? { ...this.f, query: '' } : this.f);
  }

  hasHits(tag, variant) {
    if (variant === undefined || variant === 'all') return this.listHits.has(tag + '|mine') || this.listHits.has(tag + '|others');
    return this.listHits.has(tag + '|' + variant);
  }

  // Whether any filter of the toolbar is set (project, only mine, show done and the filters above).
  anyFilter() {
    return !!(this.project || this.mine || this.done || this.filtersActive());
  }

  // All filters in one row. A set filter gets its own ✕; "Reset filters" clears all of them.
  filterBar(bar) {
    const f = this.f;
    const o = this.options;
    const chip = (set) => bar.createSpan({ cls: 'tcc-fchip' + (set ? ' is-set' : '') });
    const clearX = (wrap, clear) => {
      const x = wrap.createEl('button', { cls: 'clickable-icon tcc-fchip-x', attr: { 'aria-label': t('pl.f.remove') } });
      setIcon(x, 'x');
      x.addEventListener('click', (ev) => {
        ev.stopPropagation();
        clear();
        this.closePop();
        this.refresh();
      });
    };
    const vw = bar.createEl('button', { cls: 'tcc-pl-views', attr: { 'data-tcc-pop': 'views', 'aria-label': t('pl.v.title') } });
    setIcon(vw.createSpan({ cls: 'tcc-pl-reset-icon' }), 'bookmark');
    vw.appendText(t('pl.v.title') + ' ▾');
    vw.addEventListener('click', () => {
      if (this.pop && this.pop.key === 'views') this.closePop();
      else this.openViewsPop(vw);
    });
    const pw = chip(!!this.project);
    const sel = pw.createEl('select', { cls: 'dropdown' });
    sel.createEl('option', { text: t('pl.allProjects'), value: '' });
    for (const pr of this.projectList || []) sel.createEl('option', { text: pr.name, value: pr.tag });
    sel.value = this.project;
    sel.addEventListener('change', () => {
      this.project = sel.value;
      this.refresh();
    });
    if (this.project) clearX(pw, () => { this.project = ''; });
    if (this.view !== 'time') {
      const mw = chip(this.mine);
      this.toggle(mw, t('tl.mine'), this.mine, () => { this.mine = !this.mine; });
      if (this.mine) clearX(mw, () => { this.mine = false; });
      // The list always shows open tasks; "show done" applies to the other views.
      if (this.view !== 'list') {
        const dw = chip(this.done);
        this.toggle(dw, t('tl.done'), this.done, () => { this.done = !this.done; });
        if (this.done) clearX(dw, () => { this.done = false; });
      }
      const label = (name, list) => name + (list.length ? ': ' + (list.length <= 2 ? list.join(', ') : list.length) : '') + ' ▾';
      const meName = (n) => (C.me && n === C.me ? t('pl.f.me') : n);
      const ppl = chip(f.persons.length > 0);
      this.popButton(ppl, 'persons', label(t('pl.f.persons'), f.persons.map(meName)), f.persons.length > 0, () => ({
        title: t('pl.f.persons'), search: true, selected: f.persons, set: (v) => { f.persons = v; },
        options: o.persons.map((x) => ({ value: x.name, label: C.me && x.name === C.me ? x.name + ' (' + t('pl.f.me') + ')' : x.name, hint: String(x.count) })),
      }));
      if (f.persons.length) clearX(ppl, () => { f.persons = []; });
      const kw = chip(f.keys.length > 0);
      this.popButton(kw, 'keys', label(t('pl.f.keys'), f.keys), f.keys.length > 0, () => ({
        title: t('pl.f.keys'), search: true, all: true, selected: f.keys, set: (v) => { f.keys = v; },
        options: o.keys.map((x) => ({ value: x.nr, label: x.nr, hint: x.text })),
      }));
      if (f.keys.length) clearX(kw, () => { f.keys = []; });
      const prw = chip(f.prios.length > 0);
      this.popButton(prw, 'prios', label(t('pl.f.prio'), f.prios.map((p) => PRIO[p][1])), f.prios.length > 0, () => ({
        title: t('pl.f.prio'), search: false, selected: f.prios, set: (v) => { f.prios = v; },
        options: ['0', '1', '2', '3', '4', '5'].map((p) => ({ value: p, label: PRIO[p][1] + ' ' + t('prio.' + PRIO[p][0]) })),
      }));
      if (f.prios.length) clearX(prw, () => { f.prios = []; });
      if (this.view === 'list' && f.field === 'done') f.field = 'due';
      const dateSet = !!(f.from || f.to || !['day', 'range'].includes(f.mode));
      const dt = chip(dateSet);
      const field = dt.createEl('select', { cls: 'dropdown' });
      for (const k of ['due', 'scheduled', 'created'].concat(this.view === 'list' ? [] : ['done'])) field.createEl('option', { value: k, text: t('pl.f.date.' + k) });
      field.value = f.field;
      field.addEventListener('change', () => {
        f.field = field.value;
        if (dateSet) this.refresh();
      });
      const mode = dt.createEl('select', { cls: 'dropdown' });
      for (const m of DATE_MODES) mode.createEl('option', { value: m, text: t('pl.f.mode.' + m) });
      mode.value = DATE_MODES.includes(f.mode) ? f.mode : 'day';
      mode.addEventListener('change', () => {
        f.mode = mode.value;
        if (f.mode === 'day') f.to = f.from;
        if (!['day', 'range'].includes(f.mode)) {
          f.from = '';
          f.to = '';
        }
        this.refresh();
      });
      if (['day', 'range'].includes(f.mode)) {
        const from = dt.createEl('input', { cls: 'tcc-pl-date', attr: { type: 'date', 'aria-label': f.mode === 'range' ? t('pl.f.from') : t('pl.f.mode.day') } });
        from.value = f.from;
        from.addEventListener('change', () => {
          f.from = from.value;
          if (f.mode === 'day') f.to = from.value;
          this.refresh();
        });
        if (f.mode === 'range') {
          dt.createSpan({ cls: 'tcc-pl-dash', text: '–' });
          const to = dt.createEl('input', { cls: 'tcc-pl-date', attr: { type: 'date', 'aria-label': t('pl.f.to') } });
          to.value = f.to;
          to.addEventListener('change', () => {
            f.to = to.value;
            this.refresh();
          });
        }
      }
      if (dateSet) clearX(dt, () => {
        f.from = '';
        f.to = '';
        f.mode = 'day';
      });
      if (String(f.query || '').trim()) {
        const qw = chip(true);
        const qb = qw.createEl('button', { cls: 'is-active' + (this.queryError ? ' tcc-pl-query-error' : ''), text: t('pl.f.queryShort') + ' ▾' });
        setTooltip(qb, this.queryError || f.query);
        qb.addEventListener('click', () => void this.editQuery());
        clearX(qw, () => { f.query = ''; });
      }
      if (['list', 'calendar', 'agenda', 'kanban'].includes(this.view)) {
        const sw = chip(this.selecting);
        this.toggle(sw, t('bulk.select'), this.selecting, () => {
          this.selecting = !this.selecting;
          if (!this.selecting) this.selected.clear();
        });
      }
    }
    if (this.anyFilter()) {
      const reset = bar.createEl('button', { cls: 'tcc-pl-reset' });
      setIcon(reset.createSpan({ cls: 'tcc-pl-reset-icon' }), 'filter-x');
      reset.appendText(t('pl.f.reset'));
      reset.addEventListener('click', () => {
        this.f = newFilter();
        this.project = '';
        this.mine = false;
        this.done = false;
        this.closePop();
        this.refresh();
      });
    }
  }

  /* --- saved views, Tasks presets and the extra Tasks query --- */

  currentView() {
    const f = this.f;
    return {
      view: this.view, project: this.project, mine: this.mine, done: this.done,
      f: { persons: f.persons.slice(), keys: f.keys.slice(), prios: f.prios.slice(), field: f.field, mode: f.mode, from: f.from, to: f.to, query: f.query || '' },
    };
  }

  applyView(v) {
    this.view = PL_VIEWS.includes(v.view) ? v.view : this.view;
    this.project = v.project || '';
    this.mine = !!v.mine;
    this.done = !!v.done;
    this.f = { ...newFilter(), ...(v.f || {}), persons: ((v.f || {}).persons || []).slice(), keys: ((v.f || {}).keys || []).slice(), prios: ((v.f || {}).prios || []).slice() };
    this.closePop();
    this.refresh();
  }

  async saveView() {
    const p = this.plugin;
    const projectName = ((this.projectList || []).find((x) => x.tag === this.project) || {}).name || '';
    const suggestion = filterLabel(this.f, this, projectName);
    const r = await p.ask({ title: t('pl.v.saveTitle'), label: t('pl.v.saveLabel'), placeholder: suggestion, ok: t('modal.save'), skip: t('pl.v.useSuggestion'), cancel: t('modal.cancel') });
    if (r.action === 'cancel') return;
    const name = (r.action === 'skip' ? suggestion : r.text || suggestion).trim();
    const list = (p.settings.savedViews || []).filter((x) => x.name !== name);
    list.push({ name, ...this.currentView() });
    p.settings.savedViews = list;
    await p.saveSettings();
    new Notice(t('pl.v.saved', { name }));
    this.refresh();
  }

  async editQuery() {
    this.closePop();
    const r = await this.plugin.ask({
      title: t('pl.f.queryTitle'), label: t('pl.f.queryLabel'), placeholder: 'path includes Meetings', ok: t('modal.save'), skip: t('pl.f.queryClear'), cancel: t('modal.cancel'),
      value: this.f.query || '',
    });
    if (r.action === 'cancel') return;
    this.f.query = r.action === 'skip' ? '' : r.text;
    this.refresh();
  }

  openViewsPop(anchor) {
    this.closePop();
    const p = this.plugin;
    const doc = anchor.ownerDocument;
    const el = doc.body.createDiv({ cls: 'tcc-pop tcc-views-pop' });
    const r = anchor.getBoundingClientRect();
    el.setCssProps({ '--tcc-pop-x': Math.round(Math.max(8, Math.min(r.left, doc.body.clientWidth - 360))) + 'px', '--tcc-pop-y': Math.round(r.bottom + 4) + 'px' });
    this.pop = { key: 'views', el };
    const head = el.createDiv({ cls: 'tcc-pop-head' });
    head.createSpan({ text: t('pl.v.title') });
    const list = el.createDiv({ cls: 'tcc-pop-list' });
    const views = p.settings.savedViews || [];
    if (!views.length) list.createDiv({ cls: 'tcc-pop-empty', text: t('pl.v.none') });
    for (const v of views) {
      const row = list.createDiv({ cls: 'tcc-pop-item tcc-view-item' });
      row.createSpan({ cls: 'tcc-pop-label', text: v.name });
      row.createSpan({ cls: 'tcc-pop-hint', text: t('pl.view.' + (v.view || 'list')) });
      row.addEventListener('click', () => this.applyView(v));
      const del = row.createEl('button', { cls: 'clickable-icon tcc-fchip-x', attr: { 'aria-label': t('pl.v.delete') } });
      setIcon(del, 'trash-2');
      del.addEventListener('click', (ev) => {
        ev.stopPropagation();
        p.settings.savedViews = (p.settings.savedViews || []).filter((x) => x !== v);
        void p.saveSettings().then(() => this.openViewsPop(anchor));
      });
    }
    const tp = p.tasksPlugin();
    const presets = Object.keys((tp && tp.settings && tp.settings.presets) || {}).sort();
    if (presets.length) {
      el.createDiv({ cls: 'tcc-pop-head tcc-pop-sub', text: t('pl.v.presets') });
      const pl = el.createDiv({ cls: 'tcc-pop-list' });
      for (const name of presets) {
        const row = pl.createDiv({ cls: 'tcc-pop-item' });
        row.createSpan({ cls: 'tcc-pop-label', text: name });
        row.createSpan({ cls: 'tcc-pop-hint', text: 'Tasks' });
        row.addEventListener('click', () => {
          this.f.query = 'preset ' + name;
          this.closePop();
          this.refresh();
        });
      }
    }
    const tools = el.createDiv({ cls: 'tcc-pop-tools tcc-views-tools' });
    tools.createEl('button', { cls: 'tcc-pop-link', text: t('pl.v.save') }).addEventListener('click', () => {
      this.closePop();
      void this.saveView();
    });
    tools.createEl('button', { cls: 'tcc-pop-link', text: t('pl.f.queryTitle') + ' …' }).addEventListener('click', () => void this.editQuery());
  }

  /* --- selection --- */

  // The tasks currently shown: the list asks the rendered cards, the other views their items.
  visibleTasks() {
    if (this.view === 'list') {
      const out = [];
      for (const li of Array.from(this.containerEl.querySelectorAll('li.plugin-tasks-list-item'))) {
        const task = this.plugin.taskOf.get(li);
        if (task) out.push(task);
      }
      return out;
    }
    return this.lastItems.map((it) => it.task);
  }

  toggleSelected(task, el) {
    const key = selKey(task);
    if (this.selected.has(key)) this.selected.delete(key);
    else this.selected.set(key, task.description);
    if (el) el.toggleClass('tcc-selected', this.selected.has(key));
    this.updateBulkCount();
  }

  updateBulkCount() {
    const old = this.containerEl.querySelector('.tcc-bulk-bar');
    if (!old) return;
    const holder = old.parentElement;
    const next = this.plugin.bulk.bar(createDiv(), this);
    holder.replaceChild(next, old);
  }

  // Marks the selected cards of the list (they are rendered later by Tasks) and lets a click select them.
  watchList(holder) {
    const mark = () => {
      for (const li of Array.from(holder.querySelectorAll('li.plugin-tasks-list-item'))) {
        const task = this.plugin.taskOf.get(li);
        if (task) li.toggleClass('tcc-selected', this.selected.has(selKey(task)));
      }
    };
    // Registered on the list component, so that they end with it (the list is drawn again after every change).
    const owner = this.sub || this;
    const obs = new MutationObserver(() => mark());
    obs.observe(holder, { childList: true, subtree: true });
    owner.register(() => obs.disconnect());
    owner.registerDomEvent(holder, 'click', (ev) => {
      if (!this.selecting) return;
      const el = ev.target;
      if (!el || typeof el.closest !== 'function') return;
      if (el.closest('a, button, input, .tcc-owner-add, .tcc-prio, .tcc-comment, .task-extras')) return;
      const li = el.closest('li.plugin-tasks-list-item');
      const task = li && this.plugin.taskOf.get(li);
      if (!task) return;
      ev.preventDefault();
      ev.stopPropagation();
      this.toggleSelected(task, li);
    }, true);
  }

  popButton(bar, key, text, active, spec) {
    const b = bar.createEl('button', { text, cls: active ? 'is-active' : '', attr: { 'data-tcc-pop': key } });
    b.addEventListener('click', () => {
      if (this.pop && this.pop.key === key) this.closePop();
      else this.openPop(b, key, spec());
    });
    return b;
  }

  // A checklist with search below a button. Changes apply at once; it stays open until a click outside.
  openPop(anchor, key, spec) {
    this.closePop();
    const doc = anchor.ownerDocument;
    const el = doc.body.createDiv({ cls: 'tcc-pop' });
    const r = anchor.getBoundingClientRect();
    el.setCssProps({ '--tcc-pop-x': Math.round(Math.max(8, Math.min(r.left, doc.body.clientWidth - 360))) + 'px', '--tcc-pop-y': Math.round(r.bottom + 4) + 'px' });
    this.pop = { key, el };
    let selected = new Set(spec.selected);
    const head = el.createDiv({ cls: 'tcc-pop-head' });
    head.createSpan({ text: spec.title });
    const clear = head.createEl('button', { cls: 'tcc-pop-link', text: t('pl.f.none') });
    const search = spec.search ? el.createEl('input', { cls: 'tcc-pop-search', attr: { type: 'search', placeholder: t('pl.f.search') } }) : null;
    const tools = spec.all ? el.createDiv({ cls: 'tcc-pop-tools' }) : null;
    const list = el.createDiv({ cls: 'tcc-pop-list' });
    const apply = () => {
      spec.set(Array.from(selected));
      this.refreshSoon();
    };
    const draw = () => {
      const q = search ? search.value.trim().toLowerCase() : '';
      const shown = spec.options.filter((x) => !q || x.label.toLowerCase().includes(q) || String(x.hint || '').toLowerCase().includes(q));
      list.empty();
      for (const x of shown.slice(0, 500)) {
        const row = list.createEl('label', { cls: 'tcc-pop-item' });
        const cb = row.createEl('input', { attr: { type: 'checkbox' } });
        cb.checked = selected.has(x.value);
        row.createSpan({ cls: 'tcc-pop-label', text: x.label });
        if (x.hint) row.createSpan({ cls: 'tcc-pop-hint', text: x.hint });
        cb.addEventListener('change', () => {
          if (cb.checked) selected.add(x.value);
          else selected.delete(x.value);
          apply();
        });
      }
      if (!shown.length) list.createDiv({ cls: 'tcc-pop-empty', text: t('pl.f.nothing') });
      if (tools) {
        tools.empty();
        if (q && shown.length) {
          tools.createEl('button', { cls: 'tcc-pop-link', text: t('pl.f.allShown', { n: shown.length }) }).addEventListener('click', () => {
            for (const x of shown) selected.add(x.value);
            apply();
            draw();
          });
        }
      }
    };
    clear.addEventListener('click', () => {
      selected = new Set();
      apply();
      draw();
    });
    if (search) {
      search.addEventListener('input', draw);
      window.setTimeout(() => search.focus(), 0);
    }
    draw();
  }

  closePop() {
    if (!this.pop) return;
    this.pop.el.remove();
    this.pop = null;
  }

  refreshSoon() {
    if (this.soon) window.clearTimeout(this.soon);
    this.soon = window.setTimeout(() => {
      this.soon = null;
      this.refresh();
    }, 350);
  }

  /* --- frame --- */

  async draw() {
    const items = ['timeline', 'list', 'time'].includes(this.view) ? [] : await this.collect();
    if (['timeline', 'list', 'time'].includes(this.view)) await this.collect();
    // The selection keeps only tasks the view still shows.
    if (this.selected.size) {
      const keep = new Set(this.lastItems.filter((it) => this.view !== 'list' || it.open).map((it) => selKey(it.task)));
      for (const k of Array.from(this.selected.keys())) if (!keep.has(k)) this.selected.delete(k);
    }
    const root = this.containerEl;
    root.empty();
    root.addClass('tcc-planner');
    root.toggleClass('tcc-selecting', this.selecting);
    if (this.sub) {
      this.removeChild(this.sub);
      this.sub = null;
    }
    const tabs = root.createDiv({ cls: 'tcc-pl-tabs' });
    for (const v of PL_VIEWS) {
      const b = tabs.createEl('button', { cls: 'tcc-pl-tab' + (this.view === v ? ' is-active' : ''), text: t('pl.view.' + v) });
      b.addEventListener('click', () => {
        this.view = v;
        if (!this.sourcePath) {
          this.plugin.settings.lastView = v;
          if (!this.plugin.settingsUnreadable) void this.plugin.saveData(this.plugin.settings);
        }
        this.refresh();
      });
    }
    this.filterBar(root.createDiv({ cls: 'tcc-tl-toolbar tcc-pl-filters' }));
    if (this.queryError) root.createDiv({ cls: 'tcc-dashboard-note tcc-pl-query-error', text: t('pl.f.queryError', { message: this.queryError }) });
    if (this.selecting && ['list', 'calendar', 'agenda', 'kanban'].includes(this.view)) this.plugin.bulk.bar(root, this);
    const body = root.createDiv({ cls: 'tcc-pl-body' });
    const active = this.filtersActive() && this.view !== 'time';
    if (active && ['list', 'calendar', 'agenda', 'kanban', 'heatmap'].includes(this.view) && !this.listHits.size && !items.length) {
      body.createDiv({ cls: 'tcc-dashboard-note', text: t('pl.noMatch') });
    }
    if (this.view === 'list') {
      const holder = body.createDiv();
      const src = ['sort by description', 'show tree', 'hide tags', 'hide created date'].concat(active ? this.queryLines() : []).join('\n');
      this.sub = this.addChild(new DashboardChild(this.plugin, src, holder, this.sourcePath, {
        project: this.project, mine: this.mine, has: active ? (tag, variant) => this.hasHits(tag, variant) : null,
      }));
      this.watchList(holder);
    } else if (this.view === 'time') await renderTimeStats(this, body);
    else if (this.view === 'timeline') {
      const holder = body.createDiv();
      const src = ['zoom: month', 'group: project', 'embedded: true', 'mine: ' + this.mine, 'done: ' + this.done, this.project ? 'project: ' + this.project : ''].join('\n');
      const tl = new TimelineChild(this.plugin, src, holder, this.sourcePath);
      tl.match = active || this.baseKeys ? (x) => this.matches(x) : null;
      this.sub = this.addChild(tl);
    } else if (this.view === 'calendar') this.calendar(body, items);
    else if (this.view === 'agenda') this.agenda(body, items);
    else if (this.view === 'kanban') await this.kanban(body, items);
    else this.heatmap(body, items);
  }

  toggle(bar, text, active, run) {
    const b = bar.createEl('button', { text, cls: active ? 'is-active' : '' });
    b.addEventListener('click', () => {
      run();
      this.refresh();
    });
    return b;
  }

  button(bar, text, run, active) {
    return this.toggle(bar, text, !!active, run);
  }

  /* --- shared pieces --- */

  statusClass(it) {
    if (it.overdue) return 'is-overdue';
    return 'is-' + ({ TODO: 'todo', IN_PROGRESS: 'progress', DONE: 'done', CANCELLED: 'cancelled' }[it.type] || 'todo');
  }

  tip(it) {
    const fmt = (iso) => (iso ? moment(iso).format(C.dateFmt) : '');
    const lines = [(it.nr ? it.nr + ' ' : '') + it.text];
    if (it.project) lines.push(it.project);
    if (it.owners.length) lines.push(C.marker + ' ' + it.owners.join(', '));
    const when = [];
    if (it.sch) when.push(t('tl.scheduled') + ' ' + fmt(it.sch));
    if (it.due) when.push(t('x.col.due') + ' ' + fmt(it.due));
    if (it.closed) when.push(t('x.col.closed') + ' ' + fmt(it.closed));
    if (when.length) lines.push(when.join(' · '));
    return lines.join('\n');
  }

  clickable(el, it) {
    el.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      showTaskMenu(this.plugin, ev, it.task);
    });
    if (this.selecting && this.selected.has(selKey(it.task))) el.addClass('tcc-selected');
    el.addEventListener('click', (ev) => {
      if (this.dragging) return;
      if (this.selecting) {
        ev.preventDefault();
        ev.stopPropagation();
        this.toggleSelected(it.task, el);
        return;
      }
      if (Keymap.isModEvent(ev)) {
        void this.plugin.openSource(it.task, ev);
        return;
      }
      this.plugin.expect(it.task, 'modal');
      void this.plugin.editInline(ev, it.task);
    });
  }

  draggable(el, it, payload) {
    if (Platform.isMobile || !it.open) return;
    el.setAttr('draggable', 'true');
    el.addEventListener('dragstart', (ev) => {
      this.dragging = true;
      this.dragItem = { it, payload };
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = 'move';
        ev.dataTransfer.setData('text/plain', it.key);
      }
      el.addClass('is-dragging');
    });
    el.addEventListener('dragend', () => {
      el.removeClass('is-dragging');
      window.setTimeout(() => {
        this.dragging = false;
      }, 50);
    });
  }

  dropTarget(el, onDrop) {
    if (Platform.isMobile) return;
    el.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      el.addClass('is-drop');
    });
    el.addEventListener('dragleave', () => el.removeClass('is-drop'));
    el.addEventListener('drop', (ev) => {
      ev.preventDefault();
      el.removeClass('is-drop');
      const d = this.dragItem;
      this.dragItem = null;
      this.dragging = false;
      if (d) void Promise.resolve(onDrop(d.it, d.payload)).then(() => this.refresh());
    });
  }

  chip(parent, it, kind) {
    const el = parent.createDiv({ cls: 'tcc-pl-chip ' + this.statusClass(it) + (kind === 'sch' ? ' is-scheduled' : '') + (it.prio === '0' || it.prio === '1' ? ' is-high' : '') });
    if (it.nr) el.createSpan({ cls: 'tcc-pl-nr', text: it.nr });
    el.createSpan({ text: it.text });
    setTooltip(el, this.tip(it));
    this.clickable(el, it);
    this.draggable(el, it, kind);
    return el;
  }

  entry(parent, it, dateText) {
    const row = parent.createDiv({ cls: 'tcc-pl-entry' });
    row.createSpan({ cls: 'tcc-pl-dot ' + this.statusClass(it) });
    const main = row.createDiv({ cls: 'tcc-pl-main' });
    const title = main.createDiv({ cls: 'tcc-pl-title' });
    if (it.nr) title.createSpan({ cls: 'tcc-pl-nr', text: it.nr });
    title.createSpan({ text: it.text });
    const meta = main.createDiv({ cls: 'tcc-pl-meta' });
    if (it.project) meta.createSpan({ cls: 'tcc-pl-project', text: it.project });
    if (it.owners.length) meta.createSpan({ text: C.marker + ' ' + it.owners.join(', ') });
    if (it.prio === '0' || it.prio === '1') meta.createSpan({ cls: 'tcc-pl-high', text: '⏫' });
    if (dateText) row.createSpan({ cls: 'tcc-pl-when' + (it.overdue ? ' is-overdue' : ''), text: dateText });
    setTooltip(row, this.tip(it));
    this.clickable(row, it);
    return row;
  }

  /* --- calendar (month) --- */

  calendar(body, items) {
    const base = moment().startOf('month').add(this.month, 'month');
    const bar = body.createDiv({ cls: 'tcc-tl-toolbar' });
    this.button(bar, '‹', () => { this.month--; });
    this.button(bar, t('tl.today'), () => { this.month = 0; });
    this.button(bar, '›', () => { this.month++; });
    bar.createSpan({ cls: 'tcc-pl-heading', text: base.format('MMMM YYYY') });
    const byDay = new Map();
    const add = (iso, it, kind) => {
      if (!iso) return;
      if (!byDay.has(iso)) byDay.set(iso, []);
      byDay.get(iso).push({ it, kind });
    };
    for (const it of items) {
      if (it.open) {
        add(it.due, it, 'due');
        if (it.sch && it.sch !== it.due) add(it.sch, it, 'sch');
      } else if (this.done) add(it.closed, it, 'done');
    }
    const grid = body.createDiv({ cls: 'tcc-pl-month' });
    for (let i = 0; i < 7; i++) grid.createDiv({ cls: 'tcc-pl-wd', text: moment().isoWeekday(i + 1).format('dd') });
    const start = base.clone().startOf('isoWeek');
    const end = base.clone().endOf('month').endOf('isoWeek');
    const today = isoDay(new Date());
    for (const d = start.clone(); d.isSameOrBefore(end, 'day'); d.add(1, 'day')) {
      const iso = d.format('YYYY-MM-DD');
      const cell = grid.createDiv({
        cls: 'tcc-pl-day' + (d.month() !== base.month() ? ' is-other' : '') + (d.isoWeekday() > 5 ? ' is-weekend' : '') + (iso === today ? ' is-today' : ''),
      });
      cell.createDiv({ cls: 'tcc-pl-daynum', text: String(d.date()) });
      const list = (byDay.get(iso) || []).sort((a, b) => Number(b.it.overdue) - Number(a.it.overdue));
      const shown = list.slice(0, 4);
      for (const { it, kind } of shown) this.chip(cell, it, kind);
      if (list.length > shown.length) {
        const more = cell.createDiv({ cls: 'tcc-pl-more', text: t('pl.more', { n: list.length - shown.length }) });
        setTooltip(more, list.slice(4).map(({ it }) => (it.nr ? it.nr + ' ' : '') + it.text).join('\n'));
      }
      this.dropTarget(cell, (it, kind) => this.plugin.setTaskDate(it.task, kind === 'sch' ? 'scheduledDate' : 'dueDate', iso));
    }
    body.createDiv({ cls: 'tcc-tl-foot', text: Platform.isMobile ? t('pl.calHintMobile') : t('pl.calHint') });
  }

  /* --- agenda --- */

  agenda(body, items) {
    const bar = body.createDiv({ cls: 'tcc-tl-toolbar' });
    for (const n of [7, 14, 30]) this.button(bar, t('pl.days', { n }), () => { this.days = n; }, this.days === n);
    const today = isoDay(new Date());
    const fmt = (iso) => moment(iso).format(C.dateFmt);
    const open = items.filter((it) => it.open);
    const overdue = open.filter((it) => it.overdue).sort((a, b) => a.due.localeCompare(b.due));
    const section = (title, list, dateOf, cls) => {
      if (!list.length) return;
      const sec = body.createDiv({ cls: 'tcc-pl-section' + (cls ? ' ' + cls : '') });
      const h = sec.createDiv({ cls: 'tcc-pl-section-head' });
      h.createSpan({ text: title });
      h.createSpan({ cls: 'tcc-tl-count', text: String(list.length) });
      for (const it of list) this.entry(sec, it, dateOf ? dateOf(it) : '');
    };
    section(t('x.kpi.overdue'), overdue, (it) => t('pl.since', { date: fmt(it.due) }), 'is-overdue');
    for (let k = 0; k < this.days; k++) {
      const iso = addDays(today, k);
      const list = open.filter((it) => it.due === iso || (it.sch === iso && it.due !== iso));
      const label = k === 0 ? t('tl.today') : k === 1 ? t('pl.tomorrow') : moment(iso).format('dddd, ' + C.dateFmt);
      section(label + (k < 2 ? ' · ' + moment(iso).format('dd, ' + C.dateFmt) : ''), list, (it) => (it.sch === iso && it.due !== iso ? t('tl.scheduled') : ''));
      if (this.done) section(label + ' · ' + t('x.col.closed'), items.filter((it) => !it.open && it.closed === iso), null, 'is-done');
    }
    const later = open.filter((it) => it.due && it.due > addDays(today, this.days - 1)).length;
    const none = open.filter((it) => !it.due && !it.sch).length;
    body.createDiv({ cls: 'tcc-tl-foot', text: t('pl.agendaFoot', { later, none }) });
  }

  /* --- kanban --- */

  async kanban(body, items) {
    const bar = body.createDiv({ cls: 'tcc-tl-toolbar' });
    this.button(bar, t('pl.byStatus'), () => { this.columns = 'status'; }, this.columns === 'status');
    this.button(bar, t('pl.byPrio'), () => { this.columns = 'priority'; }, this.columns === 'priority');
    bar.createSpan({ cls: 'tcc-tl-gap' });
    this.button(bar, t('pl.lanesNone'), () => { this.lanes = 'none'; }, this.lanes === 'none');
    this.button(bar, t('tl.byProject'), () => { this.lanes = 'project'; }, this.lanes === 'project');
    this.button(bar, t('tl.byPerson'), () => { this.lanes = 'person'; }, this.lanes === 'person');
    const statuses = await this.plugin.excel.statusNames();
    const recent = addDays(isoDay(new Date()), -14);
    let cols;
    if (this.columns === 'status') {
      cols = [
        { key: 'TODO', name: statuses.todo, test: (it) => it.type === 'TODO' },
        { key: 'IN_PROGRESS', name: statuses.progress, test: (it) => it.type === 'IN_PROGRESS' },
        { key: 'DONE', name: statuses.done + ' (' + t('pl.days', { n: 14 }) + ')', test: (it) => it.type === 'DONE' && (this.done || it.closed >= recent) },
      ];
    } else {
      const pn = (c) => t('prio.' + PRIO[c][0]);
      cols = [
        { key: '1', name: pn('1'), test: (it) => it.open && (it.prio === '0' || it.prio === '1') },
        { key: '2', name: pn('2'), test: (it) => it.open && it.prio === '2' },
        { key: '3', name: pn('3'), test: (it) => it.open && it.prio === '3' },
        { key: '4', name: pn('4'), test: (it) => it.open && (it.prio === '4' || it.prio === '5') },
      ];
    }
    const laneOf = (it) => (this.lanes === 'project' ? [it.project || t('dash.noProject')]
      : this.lanes === 'person' ? (it.owners.length ? it.owners.map((o) => (C.uncertainRe ? o.replace(C.uncertainRe, '') : o)) : [C.me || '–']) : ['']);
    const lanes = new Map();
    for (const it of items) {
      if (!cols.some((c) => c.test(it))) continue;
      for (const l of laneOf(it)) {
        if (!lanes.has(l)) lanes.set(l, []);
        lanes.get(l).push(it);
      }
    }
    const order = new Map((this.projectList || []).map((p, i) => [p.name, i]));
    const laneNames = Array.from(lanes.keys()).sort((a, b) => (order.get(a) ?? 999) - (order.get(b) ?? 999) || a.localeCompare(b, C.lang));
    const board = body.createDiv({ cls: 'tcc-pl-board' });
    board.setCssProps({ '--tcc-cols': String(cols.length) });
    for (const c of cols) {
      const head = board.createDiv({ cls: 'tcc-pl-colhead' });
      head.createSpan({ text: c.name });
      head.createSpan({ cls: 'tcc-tl-count', text: String(items.filter(c.test).length) });
    }
    for (const lane of laneNames) {
      if (this.lanes !== 'none') board.createDiv({ cls: 'tcc-pl-lane', text: lane });
      const list = lanes.get(lane);
      for (const c of cols) {
        const col = board.createDiv({ cls: 'tcc-pl-col' });
        const cards = list.filter(c.test);
        for (const it of cards.slice(0, 80)) this.card(col, it);
        if (cards.length > 80) col.createDiv({ cls: 'tcc-pl-more', text: t('pl.more', { n: cards.length - 80 }) });
        this.dropTarget(col, (it) => (this.columns === 'status' ? this.plugin.setTaskStatus(it.task, c.key) : this.plugin.setTaskPriority(it.task, c.key)));
      }
    }
    if (!laneNames.length) body.createDiv({ cls: 'tcc-tl-empty', text: t('tl.empty') });
    body.createDiv({ cls: 'tcc-tl-foot', text: Platform.isMobile ? t('pl.calHintMobile') : t('pl.kanbanHint') });
  }

  card(col, it) {
    const el = col.createDiv({ cls: 'tcc-pl-card ' + this.statusClass(it) });
    const title = el.createDiv({ cls: 'tcc-pl-title' });
    if (it.nr) title.createSpan({ cls: 'tcc-pl-nr', text: it.nr });
    title.createSpan({ text: it.text });
    const meta = el.createDiv({ cls: 'tcc-pl-meta' });
    if (it.project && this.lanes !== 'project') meta.createSpan({ cls: 'tcc-pl-project', text: it.project });
    if (it.owners.length && this.lanes !== 'person') meta.createSpan({ text: C.marker + ' ' + it.owners.join(', ') });
    if (it.due) meta.createSpan({ cls: it.overdue ? 'is-overdue' : '', text: '📅 ' + moment(it.due).format(C.shortFmt) });
    if (it.prio === '0' || it.prio === '1') meta.createSpan({ text: '⏫' });
    setTooltip(el, this.tip(it));
    this.clickable(el, it);
    this.draggable(el, it, null);
  }

  /* --- heatmap --- */

  heatmap(body, items) {
    const bar = body.createDiv({ cls: 'tcc-tl-toolbar' });
    for (const m of ['due', 'done', 'created']) this.button(bar, t('pl.heat.' + m), () => { this.heat = m; this.heatDay = null; }, this.heat === m);
    const today = isoDay(new Date());
    const counts = new Map();
    const byDay = new Map();
    for (const it of items) {
      const iso = this.heat === 'due' ? (it.open ? it.due : '') : this.heat === 'done' ? (it.type === 'DONE' ? it.closed : '') : it.created;
      if (!iso) continue;
      counts.set(iso, (counts.get(iso) || 0) + 1);
      if (!byDay.has(iso)) byDay.set(iso, []);
      byDay.get(iso).push(it);
    }
    const max = Math.max(1, ...counts.values());
    const level = (n) => (n ? Math.min(4, Math.ceil((n / max) * 4)) : 0);
    const first = moment(today).subtract(this.heat === 'due' ? 13 : 25, 'weeks').startOf('isoWeek');
    const weeks = 27;
    const wrap = body.createDiv({ cls: 'tcc-pl-heat' });
    const months = wrap.createDiv({ cls: 'tcc-pl-heat-months' });
    months.setCssProps({ '--tcc-weeks': String(weeks) });
    let last = -1;
    for (let w = 0; w < weeks; w++) {
      const d = first.clone().add(w, 'weeks');
      months.createSpan({ text: d.month() !== last ? d.format('MMM') : '' });
      last = d.month();
    }
    const grid = wrap.createDiv({ cls: 'tcc-pl-heat-grid' });
    grid.setCssProps({ '--tcc-weeks': String(weeks) });
    for (let r = 0; r < 7; r++) {
      grid.createSpan({ cls: 'tcc-pl-heat-wd', text: r % 2 === 0 ? moment().isoWeekday(r + 1).format('dd') : '' });
      for (let w = 0; w < weeks; w++) {
        const d = first.clone().add(w, 'weeks').add(r, 'days');
        const iso = d.format('YYYY-MM-DD');
        const n = counts.get(iso) || 0;
        const cell = grid.createSpan({ cls: 'tcc-pl-heat-cell is-l' + level(n) + (iso === today ? ' is-today' : '') + (iso === this.heatDay ? ' is-selected' : '') });
        setTooltip(cell, d.format('dd, ' + C.dateFmt) + ': ' + t('pl.heatCount', { n }));
        cell.addEventListener('click', () => {
          this.heatDay = iso;
          this.refresh();
        });
      }
    }
    const legend = body.createDiv({ cls: 'tcc-pl-heat-legend' });
    legend.createSpan({ text: t('pl.less') });
    for (let l = 0; l <= 4; l++) legend.createSpan({ cls: 'tcc-pl-heat-cell is-l' + l });
    legend.createSpan({ text: t('pl.more2') });
    if (this.heatDay) {
      const list = byDay.get(this.heatDay) || [];
      const sec = body.createDiv({ cls: 'tcc-pl-section' });
      const h = sec.createDiv({ cls: 'tcc-pl-section-head' });
      h.createSpan({ text: moment(this.heatDay).format('dddd, ' + C.dateFmt) });
      h.createSpan({ cls: 'tcc-tl-count', text: String(list.length) });
      for (const it of list) this.entry(sec, it, '');
    }
  }
}

/* ---------- Outlook calendar entries for tasks ---------- */

const CAL_SCOPE = 'Calendars.ReadWrite offline_access';
const WIN_ZONES = {
  'Europe/Berlin': 'W. Europe Standard Time', 'Europe/Vienna': 'W. Europe Standard Time', 'Europe/Zurich': 'W. Europe Standard Time',
  'Europe/Amsterdam': 'W. Europe Standard Time', 'Europe/Rome': 'W. Europe Standard Time', 'Europe/Paris': 'Romance Standard Time',
  'Europe/Brussels': 'Romance Standard Time', 'Europe/Madrid': 'Romance Standard Time', 'Europe/London': 'GMT Standard Time',
  'Europe/Budapest': 'Central Europe Standard Time', 'Europe/Prague': 'Central Europe Standard Time', 'Europe/Warsaw': 'Central European Standard Time',
  'America/New_York': 'Eastern Standard Time', 'America/Chicago': 'Central Standard Time', 'America/Los_Angeles': 'Pacific Standard Time',
};

class EventModal extends Modal {
  constructor(app, data, done) {
    super(app);
    this.data = data;
    this.done = done;
    this.result = null;
  }
  onOpen() {
    const { contentEl, data } = this;
    this.modalEl.addClass('tcc-event-modal');
    this.titleEl.setText(data.provider === 'google' ? t('g.title') : t('cal.title'));
    const field = (label, el) => {
      const row = contentEl.createDiv({ cls: 'tcc-event-row' });
      row.createEl('label', { text: label });
      row.append(el);
      return el;
    };
    const subject = field(t('cal.subject'), createEl('input', { attr: { type: 'text' } }));
    subject.value = data.subject;
    const date = field(t('cal.date'), createEl('input', { attr: { type: 'date' } }));
    date.value = data.date;
    const allDay = field(t('cal.allDay'), createEl('input', { attr: { type: 'checkbox' } }));
    const time = field(t('cal.time'), createEl('input', { attr: { type: 'time' } }));
    time.value = '09:00';
    const dur = field(t('cal.duration'), createEl('select', { cls: 'dropdown' }));
    for (const m of [15, 30, 45, 60, 90, 120, 180, 240]) dur.createEl('option', { text: t('cal.minutes', { n: m }), value: String(m) });
    dur.value = '30';
    const rem = field(t('cal.reminder'), createEl('select', { cls: 'dropdown' }));
    rem.createEl('option', { text: t('cal.noReminder'), value: '' });
    for (const m of [0, 5, 15, 30, 60, 120, 1440]) rem.createEl('option', { text: m === 1440 ? t('cal.oneDay') : t('cal.minutesBefore', { n: m }), value: String(m) });
    rem.value = '15';
    const teams = field(data.provider === 'google' ? t('g.meet') : t('cal.teams'), createEl('input', { attr: { type: 'checkbox' } }));
    allDay.addEventListener('change', () => {
      time.disabled = allDay.checked;
      dur.disabled = allDay.checked;
    });
    const people = contentEl.createDiv({ cls: 'tcc-event-row tcc-event-people' });
    people.createEl('label', { text: t('cal.attendees') });
    const plist = people.createDiv();
    const checks = [];
    for (const p of data.people) {
      const l = plist.createEl('label', { cls: 'tcc-event-person' });
      const cb = l.createEl('input', { attr: { type: 'checkbox' } });
      cb.checked = !!p.email && p.checked;
      cb.disabled = !p.email;
      l.appendText(' ' + p.name + (p.email ? ' <' + p.email + '>' : ' – ' + t('cal.noEmail')));
      checks.push([cb, p]);
    }
    const extra = plist.createEl('input', { attr: { type: 'text', placeholder: t('cal.moreEmails') } });
    const body = field(t('cal.text'), createEl('textarea', { attr: { rows: '7' } }));
    body.value = data.body;
    const warn = contentEl.createDiv({ cls: 'tcc-event-warn' });
    const bar = contentEl.createDiv({ cls: 'modal-button-container' });
    const ok = bar.createEl('button', { cls: 'mod-cta' });
    const attendees = () => checks.filter(([cb]) => cb.checked).map(([, p]) => ({ name: p.name, email: p.email }))
      .concat(splitList(extra.value).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)).map((e) => ({ name: e, email: e })));
    const update = () => {
      const n = attendees().length;
      ok.setText(n ? t('cal.createInvite', { n }) : t('cal.create'));
      warn.setText(n ? t(data.provider === 'google' ? 'g.inviteWarn' : 'cal.inviteWarn') : '');
    };
    for (const [cb] of checks) cb.addEventListener('change', update);
    extra.addEventListener('input', update);
    update();
    ok.addEventListener('click', () => {
      if (!date.value) return;
      this.result = {
        subject: subject.value.trim() || data.subject, date: date.value, allDay: allDay.checked, time: time.value || '09:00',
        duration: Number(dur.value) || 30, reminder: rem.value === '' ? null : Number(rem.value), teams: teams.checked,
        attendees: attendees(), body: body.value,
      };
      this.close();
    });
    bar.createEl('button', { text: t('modal.cancel') }).addEventListener('click', () => this.close());
  }
  onClose() {
    this.contentEl.empty();
    this.done(this.result);
  }
}

// Owners of a task with the email from their person note (you are left out).
const eventPeople = (plugin, task) => {
  const md = plugin.app.metadataCache;
  const people = [];
  for (const name of ownersOf(task.description || '')) {
    if (C.me && name === C.me) continue;
    const file = md.getFirstLinkpathDest(name, task.path);
    const fm = file ? (md.getFileCache(file) || {}).frontmatter || {} : {};
    const email = asList(fm.email).map(String).find((e) => e.includes('@')) || '';
    people.push({ name, email, checked: true });
  }
  return people;
};

const eventSubject = (task) => {
  const desc = task.description || '';
  const nr = numberOf(desc);
  const text = plainLinks(plainTitle(coreText(desc)).replace(/^[A-Z]{1,4}\d+\s+/, ''));
  return ((nr ? nr + ' ' : '') + text).slice(0, 250);
};

// Start and end for Graph: all-day events in the Windows time zone, others in UTC.
const eventTimes = (date, allDay, time, duration) => {
  if (allDay) {
    const winZone = WIN_ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone] || 'UTC';
    return { start: { dateTime: date + 'T00:00:00', timeZone: winZone }, end: { dateTime: addDays(date, 1) + 'T00:00:00', timeZone: winZone } };
  }
  const s = new Date(date + 'T' + time + ':00');
  const e = new Date(s.getTime() + duration * 60000);
  return {
    start: { dateTime: s.toISOString().replace(/\.\d+Z$/, ''), timeZone: 'UTC' },
    end: { dateTime: e.toISOString().replace(/\.\d+Z$/, ''), timeZone: 'UTC' },
  };
};

const eventWhen = (r) => moment(r.date).format(C.dateFmt) + (r.allDay ? '' : ' ' + r.time + ' (' + t('cal.minutes', { n: r.duration }) + ')');

// Creates the event in Outlook and writes a history line under the task. Returns the event or null.
const postEvent = async (plugin, task, r, suffix) => {
  const event = {
    subject: r.subject, body: { contentType: 'text', content: r.body }, ...eventTimes(r.date, r.allDay, r.time, r.duration), isAllDay: r.allDay,
    isReminderOn: r.reminder !== null, attendees: r.attendees.map((a) => ({ emailAddress: { address: a.email, name: a.name }, type: 'required' })),
  };
  if (r.allDay) event.showAs = 'free';
  if (r.reminder !== null) event.reminderMinutesBeforeStart = r.reminder;
  if (r.teams) {
    event.isOnlineMeeting = true;
    event.onlineMeetingProvider = 'teamsForBusiness';
  }
  let created;
  try {
    created = await plugin.todo.graph('POST', '/me/events', event, CAL_SCOPE);
  } catch (e) {
    new Notice(t('cal.failed', { message: String((e && e.message) || e) }), 12000);
    return null;
  }
  const when = eventWhen(r);
  const who = r.attendees.map((a) => a.name).join(', ');
  const line = t('cal.history', { when }) + (who ? ', ' + t('cal.invited', { who }) : '') + (suffix ? ' ' + suffix : '');
  await plugin.addNoteToFile(task, line, plugin.settings.calendarSourceLabel || '📆 Outlook');
  new Notice(t('cal.done', { when }));
  return created;
};

// Text like "15.12.2026 10:00-11:00", "2026-12-15", "Freitag 9:30" → { date, time, end }, or null.
const parseWhen = (text) => {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  const d = parseDate(s, isoDay(new Date()));
  if (!d) return null;
  const rest = s.slice(0, d.from) + ' ' + s.slice(d.to);
  const tm = /(\d{1,2}):(\d{2})(?:\s*(?:-|–|bis|to)\s*(\d{1,2}):(\d{2}))?/.exec(rest);
  const hm = (h, m) => String(Math.min(23, Number(h))).padStart(2, '0') + ':' + m;
  return { date: d.iso, time: tm ? hm(tm[1], tm[2]) : '', end: tm && tm[3] ? hm(tm[3], tm[4]) : '' };
};

// The same back as text for the Excel column, in a form parseWhen reads again.
const formatWhen = (w) => {
  const f = /^(DD\.MM\.YYYY|YYYY-MM-DD)$/.test(C.dateFmt) ? C.dateFmt : 'YYYY-MM-DD';
  return moment(w.date).format(f) + (w.time ? ' ' + w.time + (w.end ? '-' + w.end : '') : '');
};

const whenMinutes = (w) => {
  if (!w.time || !w.end) return 30;
  const m = (x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5));
  return Math.max(15, m(w.end) - m(w.time));
};

// Creates an event without dialog (requested in Excel). invite: the owners are invited, the text leaves out the history.
const createEventFor = async (plugin, task, when, invite) => {
  const project = ((await plugin.projectEntries()).find((p) => (task.tags || []).includes(p.tag)) || {}).name || '';
  const history = invite ? [] : await plugin.todo.history(task);
  const want = await plugin.todo.desired(task, history, project);
  const attendees = invite ? eventPeople(plugin, task).filter((x) => x.email).map((x) => ({ name: x.name, email: x.email })) : [];
  return postEvent(plugin, task, {
    subject: eventSubject(task), date: when.date, allDay: !when.time, time: when.time || '09:00', duration: whenMinutes(when),
    reminder: when.time ? 15 : 1080, teams: false, attendees, body: want.body,
  }, t('cal.fromExcel'));
};

// Moves an event created before; if it was deleted in Outlook, a new one is created. Returns the event id or ''.
const moveEventFor = async (plugin, task, id, when, invite) => {
  const allDay = !when.time;
  try {
    await plugin.todo.graph('PATCH', '/me/events/' + encodeURIComponent(id), {
      ...eventTimes(when.date, allDay, when.time || '09:00', whenMinutes(when)), isAllDay: allDay, showAs: allDay ? 'free' : 'busy',
    }, CAL_SCOPE);
  } catch (e) {
    if (e && e.status === 404) {
      const ev = await createEventFor(plugin, task, when, invite);
      return ev ? ev.id : '';
    }
    new Notice(t('cal.failed', { message: String((e && e.message) || e) }), 12000);
    return '';
  }
  const label = eventWhen({ date: when.date, allDay, time: when.time, duration: whenMinutes(when) });
  await plugin.addNoteToFile(task, t('cal.moved', { when: label }) + ' ' + t('cal.fromExcel'), plugin.settings.calendarSourceLabel || '📆 Outlook');
  new Notice(t('cal.movedNotice', { when: label }));
  return id;
};

// Opens the dialog for a task and creates the event in Outlook; writes a history line under the task.
const createOutlookEvent = async (plugin, task) => {
  if (!plugin.todo.signedIn()) {
    new Notice(t('cal.signIn'));
    return;
  }
  const history = await plugin.todo.history(task);
  const project = ((await plugin.projectEntries()).find((p) => (task.tags || []).includes(p.tag)) || {}).name || '';
  const want = await plugin.todo.desired(task, history, project);
  const due = isoOfMoment(task.dueDate) || isoOfMoment(task.scheduledDate) || isoDay(new Date());
  const r = await new Promise((resolve) => new EventModal(plugin.app, {
    subject: eventSubject(task), date: due, people: eventPeople(plugin, task), body: want.body,
  }, resolve).open());
  if (r) await postEvent(plugin, task, r);
};

/* ---------- Google Calendar: events for tasks ---------- */

const GOOGLE_SECRET = 'tasks-command-center-google';
const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly';
const GCAL = 'https://www.googleapis.com/calendar/v3';

const b64url = (bytes) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return window.btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

class GoogleCalendar {
  constructor(plugin) {
    this.plugin = plugin;
    this.app = plugin.app;
    this.token = null;
    this.calendars = null;
    this.server = null;
  }

  get s() {
    return this.plugin.settings;
  }

  secret() {
    try {
      const raw = this.app.secretStorage.getSecret(GOOGLE_SECRET);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setSecret(v) {
    this.app.secretStorage.setSecret(GOOGLE_SECRET, v ? JSON.stringify(v) : '');
  }

  signedIn() {
    const s = this.secret();
    return !!(s && s.refresh);
  }

  signOut() {
    this.setSecret(null);
    this.token = null;
    this.calendars = null;
  }

  async form(body) {
    const res = await requestUrl({
      url: 'https://oauth2.googleapis.com/token', method: 'POST', contentType: 'application/x-www-form-urlencoded',
      body: new URLSearchParams(body).toString(), throw: false,
    });
    let json;
    try {
      json = res.json || {};
    } catch {
      json = {};
    }
    return { status: res.status, json };
  }

  // Google sends the code of the sign-in to a short-lived server on this computer (loopback address, desktop only).
  async signIn() {
    if (!Platform.isDesktop) {
      new Notice(t('g.desktopOnly'));
      return false;
    }
    const clientId = String(this.s.googleClientId || '').trim();
    const clientSecret = String(this.s.googleClientSecret || '').trim();
    if (!clientId) {
      new Notice(t('g.noClient'));
      return false;
    }
    const http = nodeModule('http');
    const verifier = b64url(window.crypto.getRandomValues(new Uint8Array(32)));
    const challenge = b64url(new Uint8Array(await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
    const state = b64url(window.crypto.getRandomValues(new Uint8Array(16)));
    let redirect = '';
    const got = await new Promise((resolve) => {
      let timer = 0;
      const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://127.0.0.1');
        if (url.pathname !== '/') {
          res.writeHead(404);
          res.end();
          return;
        }
        const code = url.searchParams.get('state') === state ? url.searchParams.get('code') : null;
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!doctype html><meta charset="utf-8"><title>Tasks Command Center</title><p style="font:16px system-ui;margin:40px">'
          + (code ? t('g.browserOk') : t('g.browserFail')) + '</p>');
        window.clearTimeout(timer);
        server.close();
        this.server = null;
        resolve(code ? { code } : { error: url.searchParams.get('error') || 'state' });
      });
      server.on('error', (e) => {
        window.clearTimeout(timer);
        this.server = null;
        resolve({ error: String((e && e.message) || e) });
      });
      this.server = server;
      server.listen(0, '127.0.0.1', () => {
        redirect = 'http://127.0.0.1:' + server.address().port;
        window.open('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
          client_id: clientId, redirect_uri: redirect, response_type: 'code', scope: GOOGLE_SCOPE,
          code_challenge: challenge, code_challenge_method: 'S256', state, access_type: 'offline', prompt: 'consent',
        }).toString());
        new Notice(t('g.browser'), 15000);
      });
      timer = window.setTimeout(() => {
        server.close();
        this.server = null;
        resolve({ error: 'timeout' });
      }, 300000);
    });
    if (!got.code) {
      new Notice(t('g.failed', { message: got.error }), 10000);
      return false;
    }
    const r = await this.form({
      code: got.code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirect,
      grant_type: 'authorization_code', code_verifier: verifier,
    });
    if (r.status !== 200 || !r.json.refresh_token) {
      new Notice(t('g.failed', { message: r.json.error_description || r.json.error || String(r.status) }), 12000);
      return false;
    }
    this.setSecret({ refresh: r.json.refresh_token, client: clientId });
    this.token = { access: r.json.access_token, until: Date.now() + ((r.json.expires_in || 3600) - 120) * 1000 };
    new Notice(t('g.signedIn'));
    return true;
  }

  async accessToken() {
    if (this.token && Date.now() < this.token.until) return this.token.access;
    const sec = this.secret();
    if (!sec || !sec.refresh) throw new Error(t('g.signIn'));
    const r = await this.form({
      client_id: sec.client || this.s.googleClientId, client_secret: String(this.s.googleClientSecret || '').trim(),
      refresh_token: sec.refresh, grant_type: 'refresh_token',
    });
    if (r.status !== 200) {
      // Revoked or expired (Google ends sign-ins of apps in testing mode after 7 days): sign in again.
      if (r.json.error === 'invalid_grant') this.signOut();
      throw new Error(r.json.error === 'invalid_grant' ? t('g.expired') : r.json.error_description || r.json.error || 'token ' + r.status);
    }
    this.token = { access: r.json.access_token, until: Date.now() + ((r.json.expires_in || 3600) - 120) * 1000 };
    return this.token.access;
  }

  async api(method, path, body) {
    const token = await this.accessToken();
    const res = await requestUrl({
      url: path.startsWith('http') ? path : GCAL + path, method, throw: false,
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 204) return {};
    let json;
    try {
      json = res.json || {};
    } catch {
      json = {};
    }
    if (res.status >= 400) {
      const e = new Error(((json.error && json.error.message) || 'Google Calendar') + ' (' + res.status + ')');
      e.status = res.status;
      throw e;
    }
    return json;
  }

  dispose() {
    if (this.server) this.server.close();
    this.server = null;
  }

  async listCalendars() {
    const r = await this.api('GET', '/users/me/calendarList?minAccessRole=writer');
    this.calendars = (r.items || []).map((x) => ({ id: x.id, name: x.summaryOverride || x.summary || x.id, primary: !!x.primary }));
    return this.calendars;
  }

  // The event for a dialog result (same fields as for Outlook; "teams" means a Google Meet link here).
  async createEvent(task, r) {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const body = { summary: r.subject, description: r.body };
    if (r.allDay) {
      body.start = { date: r.date };
      body.end = { date: addDays(r.date, 1) };
      body.transparency = 'transparent';
    } else {
      const start = moment(r.date + ' ' + r.time, 'YYYY-MM-DD HH:mm');
      body.start = { dateTime: start.format('YYYY-MM-DDTHH:mm:ss'), timeZone: zone };
      body.end = { dateTime: start.clone().add(r.duration, 'minutes').format('YYYY-MM-DDTHH:mm:ss'), timeZone: zone };
    }
    body.reminders = r.reminder === null ? { useDefault: false, overrides: [] } : { useDefault: false, overrides: [{ method: 'popup', minutes: r.reminder }] };
    if (r.attendees.length) body.attendees = r.attendees.map((a) => ({ email: a.email, displayName: a.name }));
    if (r.teams) body.conferenceData = { createRequest: { requestId: b64url(window.crypto.getRandomValues(new Uint8Array(12))), conferenceSolutionKey: { type: 'hangoutsMeet' } } };
    const cal = encodeURIComponent(String(this.s.googleCalendar || 'primary'));
    const query = '?sendUpdates=' + (r.attendees.length ? 'all' : 'none') + (r.teams ? '&conferenceDataVersion=1' : '');
    let created;
    try {
      created = await this.api('POST', '/calendars/' + cal + '/events' + query, body);
    } catch (e) {
      new Notice(t('g.failed', { message: String((e && e.message) || e) }), 12000);
      return null;
    }
    const when = eventWhen(r);
    const who = r.attendees.map((a) => a.name).join(', ');
    await this.plugin.addNoteToFile(task, t('cal.history', { when }) + (who ? ', ' + t('cal.invited', { who }) : ''), this.s.googleSourceLabel || '📆 Google');
    new Notice(t('g.done', { when }));
    return created;
  }
}

// Opens the event dialog for a task and creates the event in Google Calendar.
const createGoogleEvent = async (plugin, task) => {
  if (!plugin.google.signedIn()) {
    new Notice(t('g.signIn'));
    return;
  }
  const history = await plugin.todo.history(task);
  const project = ((await plugin.projectEntries()).find((p) => (task.tags || []).includes(p.tag)) || {}).name || '';
  const want = await plugin.todo.desired(task, history, project);
  const due = isoOfMoment(task.dueDate) || isoOfMoment(task.scheduledDate) || isoDay(new Date());
  const r = await new Promise((resolve) => new EventModal(plugin.app, {
    subject: eventSubject(task), date: due, people: eventPeople(plugin, task), body: want.body, provider: 'google',
  }, resolve).open());
  if (r) await plugin.google.createEvent(task, r);
};

/* ---------- Time tracking and Pomodoro ---------- */

const TIMER_KEY = 'tasks-command-center-timer';
const TIME_LINE = /^\s*[-*+]\s+(.+?)\s+⏱\s*(\d+)\s*min(\s*🍅)?/u;

const fmtClock = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s % 60).padStart(2, '0');
};

const fmtMinutes = (n) => (n >= 60 ? Math.floor(n / 60) + ' h ' + String(n % 60).padStart(2, '0') + ' min' : n + ' min');

class TimeTracker {
  constructor(plugin) {
    this.plugin = plugin;
    this.app = plugin.app;
    this.state = null;
    this.el = null;
  }

  load() {
    try {
      this.state = JSON.parse(this.app.loadLocalStorage(TIMER_KEY) || 'null');
    } catch {
      this.state = null;
    }
    if (!Platform.isMobile) {
      this.el = this.plugin.addStatusBarItem();
      this.el.addClass('tcc-timer');
      this.el.addEventListener('click', (ev) => this.menu(ev));
    }
    this.plugin.registerInterval(window.setInterval(() => this.update(), 1000));
    this.update();
  }

  save() {
    this.app.saveLocalStorage(TIMER_KEY, this.state ? JSON.stringify(this.state) : null);
  }

  ref(task) {
    const nr = numberOf(task.description);
    return {
      path: task.path, block: blockIdOf(task), desc: task.description,
      title: (nr ? nr + ' ' : '') + plainTitle(coreText(task.description)).replace(/^[A-Z]{1,4}\d+\s+/, ''),
    };
  }

  findTask(ref) {
    const all = this.plugin.tasksOf(this.plugin.tasksPlugin());
    return all.find((x) => ref.block && blockIdOf(x) === ref.block)
      || all.find((x) => x.path === ref.path && x.description === ref.desc) || null;
  }

  runningFor(task) {
    const st = this.state;
    return !!(st && st.mode !== 'break' && ((st.block && st.block === blockIdOf(task)) || (st.path === task.path && st.desc === task.description)));
  }

  async start(task, mode) {
    if (this.state && this.state.mode !== 'break') await this.stop(true);
    const s = this.plugin.settings;
    const now = Date.now();
    const round = this.state ? this.state.round || 0 : 0;
    this.state = { mode, ...this.ref(task), start: now, end: mode === 'pomodoro' ? now + (Number(s.pomodoroMinutes) || 25) * 60000 : 0, round };
    this.save();
    this.update();
    new Notice(t(mode === 'pomodoro' ? 'time.startedPomodoro' : 'time.started', { task: this.state.title }));
  }

  // Stops the running timer and writes the time into the history of the task.
  async stop(silent) {
    const st = this.state;
    if (!st) return;
    this.state = null;
    this.save();
    this.update();
    if (st.mode === 'break') return;
    const minutes = Math.max(1, Math.round((Math.min(Date.now(), st.end || Date.now()) - st.start) / 60000));
    await this.record(st, minutes, false);
    if (!silent) new Notice(t('time.recorded', { n: fmtMinutes(minutes), task: st.title }));
  }

  cancel() {
    this.state = null;
    this.save();
    this.update();
  }

  async record(st, minutes, pomodoro) {
    const task = this.findTask(st);
    if (!task) {
      new Notice(t('time.lost', { task: st.title, n: minutes }), 12000);
      return;
    }
    const stamp = moment(st.start).format(C.dateFmt + ' ' + C.timeFmt);
    await this.plugin.insertNote(task, stamp + ' ⏱ ' + minutes + ' min' + (pomodoro ? ' 🍅' : ''));
  }

  update() {
    const st = this.state;
    if (st && (st.mode === 'pomodoro' || st.mode === 'break') && Date.now() >= st.end) {
      void this.finishPhase();
      return;
    }
    if (!this.el) return;
    this.el.toggleClass('is-idle', !st);
    if (!st) {
      this.el.setText('');
      return;
    }
    const ms = st.mode === 'stopwatch' ? Date.now() - st.start : st.end - Date.now();
    const icon = { pomodoro: '🍅', stopwatch: '⏱', break: '☕' }[st.mode];
    this.el.setText(icon + ' ' + fmtClock(ms) + (st.mode === 'break' ? ' ' + t('time.break') : ' · ' + st.title.slice(0, 28)));
  }

  async finishPhase() {
    const st = this.state;
    if (!st || this.finishing) return;
    this.finishing = true;
    try {
      const s = this.plugin.settings;
      if (st.mode === 'pomodoro') {
        this.state = null;
        await this.record(st, Number(s.pomodoroMinutes) || 25, true);
        const round = (st.round || 0) + 1;
        const long = round % (Number(s.pomodoroRounds) || 4) === 0;
        const minutes = long ? Number(s.longBreakMinutes) || 15 : Number(s.shortBreakMinutes) || 5;
        this.state = { mode: 'break', title: st.title, path: st.path, block: st.block, desc: st.desc, start: Date.now(), end: Date.now() + minutes * 60000, round };
        this.chime();
        new Notice(t('time.pomodoroDone', { task: st.title, n: minutes }), 15000);
      } else {
        this.state = null;
        this.chime();
        new Notice(t('time.breakDone'), 15000);
      }
      this.save();
      this.update();
    } finally {
      this.finishing = false;
    }
  }

  chime() {
    if (!this.plugin.settings.timerSound) return;
    try {
      const ctx = new AudioContext();
      for (const [i, f] of [880, 1320].entries()) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = f;
        o.connect(g);
        g.connect(ctx.destination);
        const at = ctx.currentTime + i * 0.25;
        g.gain.setValueAtTime(0.12, at);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.6);
        o.start(at);
        o.stop(at + 0.6);
      }
    } catch {
      // no sound available
    }
  }

  menu(ev) {
    const st = this.state;
    if (!st) return;
    const m = new Menu();
    if (st.mode !== 'break') m.addItem((i) => i.setTitle(t('time.stopSave')).setIcon('square').onClick(() => void this.stop()));
    m.addItem((i) => i.setTitle(t('time.cancel')).setIcon('x').onClick(() => this.cancel()));
    const task = this.findTask(st);
    if (task) m.addItem((i) => i.setTitle(t('time.openTask')).setIcon('file-text').onClick(() => void this.plugin.openSource(task, ev)));
    m.showAtMouseEvent(ev);
  }

  // All time entries in the history of the tasks: [{ day, minutes, pomodoro, task, tag, project, nr, text }].
  async entries() {
    const p = this.plugin;
    const names = new Map((await p.projectEntries()).map((x) => [x.tag, x.name]));
    const byFile = new Map();
    for (const x of p.tasksOf(p.tasksPlugin())) {
      if (!byFile.has(x.path)) byFile.set(x.path, []);
      byFile.get(x.path).push(x);
    }
    const out = [];
    for (const [path, list] of byFile) {
      const file = this.app.vault.getFileByPath(path);
      if (!file) continue;
      const text = await this.app.vault.cachedRead(file);
      if (!text.includes('⏱')) continue;
      const lines = text.split(/\r?\n/);
      for (const task of list) {
        const i = findTaskLine(lines, task);
        if (i < 0) continue;
        for (const l of childLines(lines, i)) {
          // From a subtask on, the lines belong to it and are counted there.
          if (TASK_LINE.test(l)) break;
          const m = TIME_LINE.exec(l);
          if (!m) continue;
          const when = moment(m[1], C.dateFmt + ' ' + C.timeFmt, true);
          if (!when.isValid()) continue;
          const tag = (task.tags || []).find((g) => g.startsWith(C.prefix)) || '';
          out.push({
            day: when.format('YYYY-MM-DD'), minutes: Number(m[2]), pomodoro: !!m[3], task, tag, project: names.get(tag) || t('dash.noProject'),
            nr: numberOf(task.description), text: plainTitle(coreText(task.description)).replace(/^[A-Z]{1,4}\d+\s+/, ''),
          });
        }
      }
    }
    return out;
  }
}

// Statistics tab: sums per day, project and task for a period.
const renderTimeStats = async (planner, body) => {
  const plugin = planner.plugin;
  const bar = body.createDiv({ cls: 'tcc-tl-toolbar' });
  const ranges = { week: t('time.r.week'), month: t('time.r.month'), d30: t('time.r.d30'), all: t('time.r.all') };
  planner.timeRange = planner.timeRange || 'week';
  for (const [k, label] of Object.entries(ranges)) planner.button(bar, label, () => { planner.timeRange = k; }, planner.timeRange === k);
  const exp = bar.createEl('button', { cls: 'tcc-pl-reset' });
  setIcon(exp.createSpan({ cls: 'tcc-pl-reset-icon' }), 'sheet');
  exp.appendText(t('te.button'));
  exp.addEventListener('click', () => new TimeExportModal(plugin, planner.project).open());
  const today = moment().startOf('day');
  const from = { week: today.clone().startOf('isoWeek'), month: today.clone().startOf('month'), d30: today.clone().subtract(29, 'days'), all: moment('2000-01-01') }[planner.timeRange];
  const fromIso = from.format('YYYY-MM-DD');
  let entries = (await plugin.time.entries()).filter((e) => e.day >= fromIso);
  if (planner.project) entries = entries.filter((e) => e.tag === planner.project);
  if (planner.mine) entries = entries.filter((e) => isMine(e.task.description));
  const st = plugin.time.state;
  if (st) {
    const run = body.createDiv({ cls: 'tcc-time-running' });
    run.createSpan({ text: ({ pomodoro: '🍅 ', stopwatch: '⏱ ', break: '☕ ' }[st.mode]) + st.title });
    if (st.mode !== 'break') run.createEl('button', { text: t('time.stopSave') }).addEventListener('click', () => void plugin.time.stop().then(() => planner.refresh()));
  }
  const total = entries.reduce((n, e) => n + e.minutes, 0);
  const days = new Set(entries.map((e) => e.day)).size;
  const tiles = body.createDiv({ cls: 'tcc-time-tiles' });
  const tile = (label, value) => {
    const el = tiles.createDiv({ cls: 'tcc-time-tile' });
    el.createDiv({ cls: 'tcc-time-value', text: value });
    el.createDiv({ cls: 'tcc-time-label', text: label });
  };
  tile(t('time.total'), fmtMinutes(total));
  tile(t('time.pomodoros'), String(entries.filter((e) => e.pomodoro).length));
  tile(t('time.tasks'), String(new Set(entries.map((e) => e.task.path + '|' + e.task.description)).size));
  tile(t('time.perDay'), fmtMinutes(days ? Math.round(total / days) : 0));
  if (!entries.length) {
    body.createDiv({ cls: 'tcc-tl-empty', text: t('time.empty') });
    return;
  }
  // Bars for the last 14 days of the period
  const chart = body.createDiv({ cls: 'tcc-time-chart' });
  const span = Math.min(14, today.diff(from, 'days') + 1);
  const perDay = new Map();
  for (const e of entries) perDay.set(e.day, (perDay.get(e.day) || 0) + e.minutes);
  const max = Math.max(1, ...perDay.values());
  for (let k = span - 1; k >= 0; k--) {
    const d = today.clone().subtract(k, 'days');
    const n = perDay.get(d.format('YYYY-MM-DD')) || 0;
    const col = chart.createDiv({ cls: 'tcc-time-col' });
    const b = col.createDiv({ cls: 'tcc-time-bar' });
    b.setCssProps({ '--h': Math.round((n / max) * 100) + '%' });
    setTooltip(b, d.format('dd, ' + C.dateFmt) + ': ' + fmtMinutes(n));
    col.createDiv({ cls: 'tcc-time-day', text: d.format('dd') });
  }
  const table = (title, rows) => {
    const sec = body.createDiv({ cls: 'tcc-pl-section' });
    sec.createDiv({ cls: 'tcc-pl-section-head', text: title });
    for (const [label, minutes, onClick] of rows) {
      const r = sec.createDiv({ cls: 'tcc-time-row' });
      r.createSpan({ cls: 'tcc-time-name', text: label });
      const meter = r.createSpan({ cls: 'tcc-time-meter' });
      meter.createSpan().setCssProps({ '--w': Math.round((minutes / total) * 100) + '%' });
      r.createSpan({ cls: 'tcc-time-sum', text: fmtMinutes(minutes) });
      if (onClick) r.addEventListener('click', onClick);
    }
  };
  const sum = (key) => {
    const m = new Map();
    for (const e of entries) {
      const k = key(e);
      if (!m.has(k)) m.set(k, { minutes: 0, e });
      m.get(k).minutes += e.minutes;
    }
    return Array.from(m.entries()).sort((a, b) => b[1].minutes - a[1].minutes);
  };
  table(t('time.byProject'), sum((e) => e.project).map(([k, v]) => [k, v.minutes]));
  table(t('time.byTask'), sum((e) => e.task.path + '|' + e.task.description).slice(0, 15)
    .map(([, v]) => [(v.e.nr ? v.e.nr + ' ' : '') + v.e.text, v.minutes, (ev) => void plugin.openSource(v.e.task, ev)]));
};

/* ---------- Time export: hours per day and project of a month, as Excel ---------- */

// A plain workbook from sheets [[name, xml]] (no charts), for exports.
const packWorkbook = (sheets, title, when) => {
  const iso = when.toISOString().replace(/\.\d+Z$/, 'Z');
  const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')
    + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    + '<Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
    + '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';
  const workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<workbookPr defaultThemeVersion="164011"/><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="28800" windowHeight="16000" activeTab="0"/></bookViews><sheets>'
    + sheets.map((s, i) => '<sheet name="' + xesc(s[0]) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('')
    + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
  const core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
    + '<dc:title>' + xesc(title) + '</dc:title><dc:creator>Tasks Command Center</dc:creator>'
    + '<dcterms:created xsi:type="dcterms:W3CDTF">' + iso + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + iso + '</dcterms:modified></cp:coreProperties>';
  const app = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Tasks Command Center</Application></Properties>';
  const files = [
    { name: '[Content_Types].xml', data: ct },
    { name: '_rels/.rels', data: xlRels([[XR.doc, 'xl/workbook.xml'], [XR.core, 'docProps/core.xml'], [XR.app, 'docProps/app.xml']]) },
    { name: 'docProps/core.xml', data: core }, { name: 'docProps/app.xml', data: app },
    { name: 'xl/workbook.xml', data: workbook },
    { name: 'xl/_rels/workbook.xml.rels', data: xlRels([...sheets.map((s, i) => [XR.sheet, 'worksheets/sheet' + (i + 1) + '.xml']), [XR.styles, 'styles.xml'], [XR.theme, 'theme/theme1.xml']]) },
    { name: 'xl/styles.xml', data: XL_STYLES }, { name: 'xl/theme/theme1.xml', data: XL_THEME },
  ];
  sheets.forEach((s, i) => files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: s[1] }));
  return files;
};

// entries: [{ day: 'YYYY-MM-DD', minutes, pomodoro, project, nr, text }] of one month (opts.month 'YYYY-MM').
const buildTimeWorkbook = (entries, opts) => {
  const L = (k, v) => t('te.' + k, v);
  const month = moment(opts.month + '-01', 'YYYY-MM-DD');
  const days = month.daysInMonth();
  const h = (min) => Math.round((min / 60) * 100) / 100;
  const projects = Array.from(new Set(entries.map((e) => e.project))).sort((a, b) => a.localeCompare(b));
  const total = entries.reduce((n, e) => n + e.minutes, 0);
  // Sheet 1: one row per day, one column per project.
  const s1 = new XSheet();
  s1.str(0, 1, L('title', { month: month.format('MMMM YYYY') + (opts.project ? ' · ' + opts.project : '') }), XS.sheetTitle);
  s1.height(1, 28);
  s1.str(0, 2, L('sub', { hours: h(total).toFixed(2), n: entries.length }), XS.legend);
  const heads = [L('date'), L('day')].concat(projects, [L('sum')]);
  heads.forEach((x, i) => s1.str(i, 4, x, XS.head));
  s1.height(4, 30);
  const last = 4 + days;
  for (let d = 0; d < days; d++) {
    const m = month.clone().add(d, 'days');
    const iso = m.format('YYYY-MM-DD');
    const y = 5 + d;
    const weekend = m.isoWeekday() > 5;
    s1.num(0, y, toSerial(iso), weekend ? XS.wkDate : XS.date);
    s1.str(1, y, m.format('dd'), weekend ? XS.wkText : XS.text);
    let sum = 0;
    projects.forEach((pr, i) => {
      const min = entries.filter((e) => e.day === iso && e.project === pr).reduce((n, e) => n + e.minutes, 0);
      sum += min;
      if (min) s1.num(2 + i, y, h(min), weekend ? XS.wkHours : XS.hours);
      else s1.blank(2 + i, y, weekend ? XS.wkHours : XS.hours);
    });
    const c = 2 + projects.length;
    s1.fx(c, y, 'SUM(' + colName(2) + y + ':' + colName(c - 1) + y + ')', h(sum), XS.hoursSum);
  }
  const sumRow = last + 1;
  s1.str(0, sumRow, L('sum'), XS.hoursSum);
  s1.blank(1, sumRow, XS.hoursSum);
  for (let i = 0; i <= projects.length; i++) {
    const c = 2 + i;
    const min = i < projects.length ? entries.filter((e) => e.project === projects[i]).reduce((n, e) => n + e.minutes, 0) : total;
    s1.fx(c, sumRow, 'SUM(' + colName(c) + '5:' + colName(c) + last + ')', h(min), XS.hoursSum);
  }
  const sheet1 = s1.xml({ tab: XL_COLORS.blue, grid: false, freeze: { row: 4, col: 2 }, cols: [12, 6].concat(projects.map(() => 16), [12]) });
  // Sheet 2: every time entry.
  const s2 = new XSheet();
  s2.str(0, 1, L('entries'), XS.sheetTitle);
  s2.height(1, 28);
  [L('date'), L('project'), L('nr'), L('task'), L('minutes'), L('hours'), 'Pomodoro'].forEach((x, i) => s2.str(i, 3, x, XS.head));
  entries.slice().sort((a, b) => a.day.localeCompare(b.day) || a.project.localeCompare(b.project)).forEach((e, k) => {
    const y = 4 + k;
    s2.num(0, y, toSerial(e.day), XS.date);
    s2.str(1, y, e.project, XS.text);
    s2.str(2, y, e.nr || '', XS.nr);
    s2.str(3, y, e.text, XS.wrap);
    s2.num(4, y, e.minutes, XS.text);
    s2.num(5, y, h(e.minutes), XS.hours);
    s2.str(6, y, e.pomodoro ? '🍅' : '', XS.text);
  });
  const sheet2 = s2.xml({ tab: XL_COLORS.faint, grid: false, freeze: { row: 3 }, cols: [12, 24, 9, 60, 10, 10, 10] });
  // Sheet 3: per task.
  const s3 = new XSheet();
  s3.str(0, 1, L('perTask'), XS.sheetTitle);
  s3.height(1, 28);
  [L('project'), L('nr'), L('task'), L('hours')].forEach((x, i) => s3.str(i, 3, x, XS.head));
  const per = new Map();
  for (const e of entries) {
    const k = e.project + '\u0000' + (e.nr || '') + '\u0000' + e.text;
    per.set(k, (per.get(k) || 0) + e.minutes);
  }
  Array.from(per).sort((a, b) => b[1] - a[1]).forEach(([k, min], i) => {
    const [pr, nr, text] = k.split('\u0000');
    const y = 4 + i;
    s3.str(0, y, pr, XS.text);
    s3.str(1, y, nr, XS.nr);
    s3.str(2, y, text, XS.wrap);
    s3.num(3, y, h(min), XS.hours);
  });
  const sheet3 = s3.xml({ tab: XL_COLORS.faint, grid: false, freeze: { row: 3 }, cols: [24, 9, 60, 10] });
  return packWorkbook([[L('sheet.hours'), sheet1], [L('sheet.entries'), sheet2], [L('sheet.tasks'), sheet3]], L('title', { month: month.format('MMMM YYYY') }), opts.now || new Date());
};

class TimeExportModal extends Modal {
  constructor(plugin, tag) {
    super(plugin.app);
    this.plugin = plugin;
    this.tag = tag || '';
  }

  onOpen() {
    const { contentEl } = this;
    const p = this.plugin;
    this.titleEl.setText(t('te.dialog'));
    const row = (label, el) => {
      const r = contentEl.createDiv({ cls: 'tcc-event-row' });
      r.createEl('label', { text: label });
      r.append(el);
      return el;
    };
    const month = row(t('te.month'), createEl('select', { cls: 'dropdown' }));
    const m0 = moment().startOf('month');
    for (let i = 0; i < 13; i++) {
      const m = m0.clone().subtract(i, 'months');
      month.createEl('option', { text: m.format('MMMM YYYY'), value: m.format('YYYY-MM') });
    }
    const project = row(t('label.project'), createEl('select', { cls: 'dropdown' }));
    project.createEl('option', { text: t('pl.allProjects'), value: '' });
    void p.projectEntries().then((list) => {
      for (const pr of list) project.createEl('option', { text: pr.name, value: pr.tag });
      project.value = this.tag;
    });
    contentEl.createDiv({ cls: 'tcc-event-warn', text: t('te.where', { folder: this.target() }) });
    const bar = contentEl.createDiv({ cls: 'modal-button-container' });
    bar.createEl('button', { cls: 'mod-cta', text: t('te.export') }).addEventListener('click', () => {
      void this.run(month.value, project.value).then((ok) => {
        if (ok) this.close();
      });
    });
    bar.createEl('button', { text: t('modal.cancel') }).addEventListener('click', () => this.close());
  }

  // Desktop: a folder on the computer (default Downloads); mobile: a folder in the vault.
  target() {
    const s = String(this.plugin.settings.exportFolder || '').trim();
    if (Platform.isDesktop) {
      const os = nodeModule('os');
      if (!s) return os.homedir() + '/Downloads';
      const abs = s.replace(/^~(?=[\\/]|$)/, os.homedir());
      // A relative folder lies in the home folder.
      return /^([\\/]|[A-Za-z]:)/.test(abs) ? abs : os.homedir() + '/' + abs;
    }
    return s && !s.startsWith('/') && !s.startsWith('~') ? s : 'Tasks Command Center';
  }

  async run(month, tag) {
    try {
      return await this.write(month, tag);
    } catch (e) {
      new Notice(t('te.failed', { message: String((e && e.message) || e) }), 10000);
      return false;
    }
  }

  async write(month, tag) {
    const p = this.plugin;
    const all = await p.time.entries();
    const names = new Map((await p.projectEntries()).map((x) => [x.tag, x.name]));
    const entries = all.filter((e) => e.day.startsWith(month) && (!tag || e.tag === tag));
    if (!entries.length) {
      new Notice(t('te.empty'));
      return false;
    }
    const bytes = await zipFiles(buildTimeWorkbook(entries, { month, project: names.get(tag) || '' }));
    const stem = t('te.file', { month }) + (tag ? ' ' + (names.get(tag) || '').replace(/[\\/:*?"<>|]/g, '-') : '');
    const dir = this.target();
    let path;
    if (Platform.isDesktop) {
      const fs = nodeModule('fs');
      fs.mkdirSync(dir, { recursive: true });
      path = dir.replace(/\/+$/, '') + '/' + stem + '.xlsx';
      // An earlier export stays: the new one gets a number.
      for (let i = 2; fs.existsSync(path); i++) path = dir.replace(/\/+$/, '') + '/' + stem + ' (' + i + ').xlsx';
      fs.writeFileSync(path, bytes);
    } else {
      if (!this.app.vault.getAbstractFileByPath(dir)) await this.app.vault.createFolder(dir);
      path = dir + '/' + stem + '.xlsx';
      for (let i = 2; this.app.vault.getAbstractFileByPath(path); i++) path = dir + '/' + stem + ' (' + i + ').xlsx';
      await this.app.vault.createBinary(path, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    }
    const hours = (entries.reduce((n, e) => n + e.minutes, 0) / 60).toFixed(2);
    new Notice(t('te.done', { path, hours }), 10000);
    return true;
  }

  onClose() {
    this.contentEl.empty();
  }
}

/* ---------- Quick menu and quick capture ---------- */

const WEEKDAYS = {
  montag: 1, mo: 1, monday: 1, mon: 1, dienstag: 2, di: 2, tuesday: 2, tue: 2, mittwoch: 3, mi: 3, wednesday: 3, wed: 3,
  donnerstag: 4, do: 4, thursday: 4, thu: 4, freitag: 5, fr: 5, friday: 5, fri: 5, samstag: 6, sa: 6, saturday: 6, sat: 6,
  sonntag: 7, so: 7, sunday: 7, sun: 7,
};

// Finds a date in free text. Returns { iso, from, to } (positions of the phrase) or null.
const parseDate = (text, today) => {
  const base = moment(today, 'YYYY-MM-DD');
  const lead = '(?:(?:bis|am|zum|until|by|due|on)\\s+)?';
  const tries = [
    [new RegExp('\\b' + lead + '(heute|today)\\b', 'i'), () => base.clone()],
    [new RegExp('\\b' + lead + '(übermorgen)\\b', 'i'), () => base.clone().add(2, 'days')],
    [new RegExp('\\b' + lead + '(morgen|tomorrow)\\b', 'i'), () => base.clone().add(1, 'days')],
    [new RegExp('\\b' + lead + '(?:in\\s+)(\\d+)\\s+(tagen|tage|tag|days?|wochen|woche|weeks?)\\b', 'i'),
      (m) => base.clone().add(Number(m[1]), /^(w)/i.test(m[2]) ? 'weeks' : 'days')],
    [new RegExp('\\b' + lead + '(?:ende\\s+|end of\\s+)?(?:kw|cw|week)\\s*(\\d{1,2})\\b', 'i'),
      (m) => base.clone().isoWeek(Number(m[1])).isoWeekday(/^anfang/i.test(m[0]) ? 1 : 5)],
    [new RegExp('\\b' + lead + '(nächste woche|naechste woche|next week)\\b', 'i'), () => base.clone().add(1, 'week').isoWeekday(1)],
    [new RegExp('\\b' + lead + '(ende des monats|monatsende|end of month)\\b', 'i'), () => base.clone().endOf('month')],
    [new RegExp('\\b' + lead + '(\\d{4}-\\d{2}-\\d{2})\\b'), (m) => moment(m[1], 'YYYY-MM-DD', true)],
    [new RegExp('\\b' + lead + '(\\d{1,2})\\.(\\d{1,2})\\.(\\d{2,4})?(?=\\s|$|[,;])'), (m) => {
      const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : base.year();
      let d = moment({ year: y, month: Number(m[2]) - 1, date: Number(m[1]) });
      if (!m[3] && d.isBefore(base, 'day')) d = d.add(1, 'year');
      return d;
    }],
    [new RegExp('\\b' + lead + '(' + Object.keys(WEEKDAYS).join('|') + ')\\b', 'i'), (m) => {
      const wd = WEEKDAYS[m[1].toLowerCase()];
      const d = base.clone().isoWeekday(wd);
      return d.isAfter(base, 'day') ? d : d.add(1, 'week');
    }],
  ];
  for (const [re, make] of tries) {
    const m = re.exec(text);
    if (!m) continue;
    const d = make(m);
    if (d && d.isValid()) return { iso: d.format('YYYY-MM-DD'), from: m.index, to: m.index + m[0].length };
  }
  return null;
};

// Parses a quick capture line: text, #project, @person, date, !priority, link.
const parseCapture = (input, ctx) => {
  let s = ' ' + String(input || '') + ' ';
  const out = { project: null, people: [], due: '', prio: '', link: '', text: '' };
  s = s.replace(/\s(https?:\/\/\S+)/, (m, u) => {
    out.link = u;
    return ' ';
  });
  s = s.replace(/\s#([\p{L}\p{N}_\-/]+)/u, (m, w) => {
    const p = ctx.findProject(w);
    if (!p) return m;
    out.project = p;
    return ' ';
  });
  s = s.replace(/\s@"([^"]+)"|\s@([\p{L}\p{N}_\-.]+)/gu, (m, a, b) => {
    const p = ctx.findPerson(a || b, out.project);
    if (!p) return m;
    if (!out.people.includes(p)) out.people.push(p);
    return ' ';
  });
  s = s.replace(/\s(!!?|dringend|wichtig|urgent|important)(?=\s)/i, () => {
    out.prio = '1';
    return ' ';
  });
  const d = parseDate(s, ctx.today);
  if (d) {
    out.due = d.iso;
    s = s.slice(0, d.from) + ' ' + s.slice(d.to);
  }
  out.text = s.replace(/\s+/g, ' ').trim();
  return out;
};

class CaptureModal extends Modal {
  constructor(plugin, initial) {
    super(plugin.app);
    this.plugin = plugin;
    this.initial = initial || '';
  }
  async onOpen() {
    const { contentEl } = this;
    const p = this.plugin;
    this.modalEl.addClass('tcc-capture-modal');
    this.titleEl.setText(t('cap.title'));
    const projects = await p.projects();
    const people = await p.people('', null);
    const members = new Map();
    for (const x of projects) if (x.tag) members.set(x.tag, new Set((await p.people(x.tag, x.name)).filter((y) => y.inProject).map((y) => y.name)));
    const norm = (x) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    const ctx = {
      today: isoDay(new Date()),
      findProject: (w) => {
        const k = norm(w);
        return projects.find((x) => x.tag && norm(x.tag.replace(C.prefix, '')) === k)
          || projects.find((x) => x.tag && norm(x.name).startsWith(k)) || projects.find((x) => x.tag && norm(x.name).includes(k)) || null;
      },
      findPerson: (w, project) => {
        const k = w.toLowerCase();
        const hit = people.find((x) => x.name.toLowerCase() === k) || people.find((x) => (x.aliases || []).some((a) => a.toLowerCase() === k));
        if (hit) return hit.name;
        const first = people.filter((x) => x.name.toLowerCase().split(' ')[0] === k);
        if (first.length === 1) return first[0].name;
        const tag = project ? project.tag : sel.value;
        const inProject = first.filter((x) => members.has(tag) && members.get(tag).has(x.name));
        return inProject.length === 1 ? inProject[0].name : null;
      },
    };
    const input = contentEl.createEl('input', { cls: 'tcc-capture-input', attr: { type: 'text', placeholder: t('cap.placeholder') } });
    input.value = this.initial;
    const sel = contentEl.createEl('select', { cls: 'dropdown tcc-capture-project' });
    for (const x of projects) sel.createEl('option', { text: x.tag ? x.name : t('cap.noProject'), value: x.tag });
    const last = p.settings.lastCaptureProject || '';
    sel.value = projects.some((x) => x.tag === last) ? last : '';
    let manual = false;
    sel.addEventListener('change', () => {
      manual = true;
      render();
    });
    const preview = contentEl.createDiv({ cls: 'tcc-capture-preview' });
    contentEl.createDiv({ cls: 'tcc-note-label', text: t('cap.help') });
    const bar = contentEl.createDiv({ cls: 'modal-button-container' });
    const ok = bar.createEl('button', { cls: 'mod-cta', text: t('cap.save') });
    bar.createEl('button', { text: t('modal.cancel') }).addEventListener('click', () => this.close());
    let parsed = null;
    const render = () => {
      parsed = parseCapture(input.value, ctx);
      if (parsed.project && !manual) sel.value = parsed.project.tag;
      preview.empty();
      const tag = sel.value;
      const pr = projects.find((x) => x.tag === tag);
      const parts = [];
      if (parsed.text) parts.push(parsed.text);
      parts.push(pr && pr.tag ? pr.name : t('cap.noProject'));
      parts.push(C.marker + ' ' + (parsed.people.length ? parsed.people.join(', ') : C.me || t('cap.me')));
      if (parsed.due) parts.push('📅 ' + moment(parsed.due).format('dd, ' + C.dateFmt));
      if (parsed.prio) parts.push('⏫');
      if (parsed.link) parts.push(C.link + ' ' + autoLabel(parsed.link));
      for (const part of parts) preview.createSpan({ cls: 'tcc-capture-part', text: part });
      ok.disabled = !parsed.text;
    };
    input.addEventListener('input', () => {
      manual = false;
      render();
    });
    const save = async () => {
      if (!parsed || !parsed.text) return;
      const tag = sel.value;
      p.settings.lastCaptureProject = tag;
      await p.saveSettings();
      this.close();
      await p.captureTask(tag, parsed);
    };
    ok.addEventListener('click', () => void save());
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && !ev.isComposing) {
        ev.preventDefault();
        void save();
      }
    });
    render();
    window.setTimeout(() => input.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
  }
}

// Context menu for a task anywhere it is rendered (queries, dashboard, planner).
const showTaskMenu = (plugin, ev, task) => {
  const m = new Menu();
  const today = moment().startOf('day');
  const item = (title, icon, run, checked) => m.addItem((i) => {
    i.setTitle(title).setIcon(icon).onClick(() => void Promise.resolve(run()));
    if (checked) i.setChecked(true);
  });
  m.addItem((i) => i.setTitle(t('qm.status')).setIsLabel(true));
  for (const [type, icon] of [['TODO', 'circle'], ['IN_PROGRESS', 'circle-dot'], ['DONE', 'check-circle'], ['CANCELLED', 'x-circle']]) {
    item(t('qm.s.' + type), icon, () => plugin.setTaskStatus(task, type), task.status.type === type);
  }
  m.addSeparator();
  m.addItem((i) => i.setTitle(t('qm.priority')).setIsLabel(true));
  for (const code of ['1', '2', '3', '4']) item(t('prio.' + PRIO[code][0]) + ' ' + (code === '3' ? '' : PRIO[code][1]), 'flag', () => plugin.setTaskPriority(task, code), task.priority === code);
  m.addSeparator();
  m.addItem((i) => i.setTitle(t('qm.due')).setIsLabel(true));
  const dueAt = (d) => () => plugin.setTaskDate(task, 'dueDate', d.format('YYYY-MM-DD'));
  item(t('tl.today'), 'calendar', dueAt(today));
  item(t('pl.tomorrow'), 'calendar', dueAt(today.clone().add(1, 'day')));
  item(t('qm.nextMonday'), 'calendar', dueAt(today.clone().add(1, 'week').isoWeekday(1)));
  item(t('qm.inWeek'), 'calendar', dueAt(today.clone().add(7, 'days')));
  if (task.dueDate && task.dueDate.isValid && task.dueDate.isValid()) {
    item(t('qm.noDue'), 'calendar-x', () => plugin.change(null, task, (cur) => plugin.withChanges(cur, { dueDate: null }).toFileLineString()));
  }
  m.addSeparator();
  const running = plugin.time.runningFor(task);
  if (running) item(t('time.stopSave'), 'square', () => plugin.time.stop());
  else {
    item(t('qm.pomodoro'), 'timer', () => plugin.time.start(task, 'pomodoro'));
    item(t('qm.stopwatch'), 'clock', () => plugin.time.start(task, 'stopwatch'));
  }
  m.addSeparator();
  item(t('qm.comment'), 'message-square', () => plugin.commentOnTask(task));
  item(t('qm.person'), 'user-plus', () => plugin.choosePerson(null, task));
  item(t('qm.project'), 'tag', async () => {
    const items = await plugin.projects();
    const current = (C.tag.exec(task.description || '') || [])[0] || '';
    new ProjectModal(plugin.app, items, current, (p) => void plugin.change(null, task, (cur) => {
      const d = setTagInDescription(cur.description, p.tag);
      return d === cur.description ? null : plugin.withChanges(cur, { description: d }).toFileLineString();
    })).open();
  });
  if (C.link) {
    item(t('menu.setLink'), 'link', () => new LinkModal(plugin.app, linkOf(task.description), (res) => {
      if (!res) return;
      void plugin.change(null, task, (cur) => {
        const d = setLinkInDescription(cur.description, res.url, res.url ? res.label || autoLabel(res.url) : '');
        return d === cur.description ? null : plugin.withChanges(cur, { description: d }).toFileLineString();
      });
    }).open());
  }
  if (plugin.todo.signedIn()) {
    item(t('menu.outlook'), 'calendar-plus', () => createOutlookEvent(plugin, task));
  }
  if (plugin.google.signedIn()) item(t('menu.google'), 'calendar-plus', () => createGoogleEvent(plugin, task));
  m.addSeparator();
  item(t('time.openTask'), 'file-text', () => plugin.openSource(task, ev));
  m.showAtMouseEvent(ev);
};

/* ---------- Multiple selection: change many tasks at once ---------- */

// A key that survives history lines being added above the task: the block ID, otherwise the line.
const selKey = (task) => task.path + '|' + ((task.blockLink || '').trim() || (task.taskLocation ? task.taskLocation.lineNumber : ''));

class DateModal extends Modal {
  constructor(app, title, done) {
    super(app);
    this.title = title;
    this.done = done;
    this.value = null;
  }
  onOpen() {
    this.titleEl.setText(this.title);
    const input = this.contentEl.createEl('input', { attr: { type: 'date' } });
    input.value = isoDay(new Date());
    const bar = this.contentEl.createDiv({ cls: 'modal-button-container' });
    bar.createEl('button', { cls: 'mod-cta', text: t('modal.save') }).addEventListener('click', () => {
      this.value = input.value || null;
      this.close();
    });
    bar.createEl('button', { text: t('modal.cancel') }).addEventListener('click', () => this.close());
    window.setTimeout(() => input.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
    this.done(this.value);
  }
}

class Bulk {
  constructor(plugin) {
    this.plugin = plugin;
  }

  // The current task objects for the selected keys. A key made of a line number must still show the same task text,
  // otherwise the line now holds another task and the key is skipped.
  tasks(keys) {
    const p = this.plugin;
    const map = new Map(p.tasksOf(p.tasksPlugin()).map((x) => [selKey(x), x]));
    const expect = this.expect || new Map();
    return keys.map((k) => {
      const x = map.get(k);
      if (!x) return null;
      const d = expect.get(k);
      if (!/\|\^/.test(k) && typeof d === 'string' && d !== x.description) return null;
      return x;
    }).filter(Boolean);
  }

  async run(keys, fn) {
    const p = this.plugin;
    let n = 0;
    // All tasks are taken before the first change: a line number would point to another line once history lines are added.
    // change() and addNoteToFile() find each task again by its text.
    const tasks = this.tasks(keys);
    p.actionAt = 0;
    p.bulkRunning = true;
    for (const task of tasks) {
      try {
        if (await fn(task)) {
          n++;
          await p.excel.settle();
        }
      } catch (e) {
        console.error('[Tasks Command Center] bulk', e);
      }
    }
    // No result window for changes made in bulk.
    p.actionAt = 0;
    window.setTimeout(() => { p.bulkRunning = false; }, 3000);
    new Notice(t('bulk.done', { n }));
    return n;
  }

  line(task, makeDescription, changes) {
    const p = this.plugin;
    return p.change(null, task, (cur) => {
      const ch = { ...(changes ? changes(cur) : {}) };
      if (makeDescription) {
        const d = makeDescription(cur.description);
        if (d == null || d === cur.description) {
          if (!changes) return null;
        } else ch.description = d;
      }
      const next = p.withChanges(cur, ch).toFileLineString();
      return next === cur.originalMarkdown ? null : next;
    });
  }

  async status(keys, type) {
    const p = this.plugin;
    const statuses = await p.excel.statusNames();
    const sym = (statuses.list.find((s) => s.type === type) || {}).symbol;
    const status = (p.tasksOf(p.tasksPlugin()).find((x) => x.status.symbol === sym) || {}).status;
    if (!status) return 0;
    const today = moment().startOf('day');
    return this.run(keys, (task) => (task.status.type === type ? null : this.line(task, null, (cur) => ({
      status, doneDate: type === 'DONE' ? (cur.doneDate || today) : null, cancelledDate: type === 'CANCELLED' ? (cur.cancelledDate || today) : null,
    }))));
  }

  due(keys, iso) {
    return this.run(keys, (task) => this.line(task, null, () => ({ dueDate: iso ? moment(iso, 'YYYY-MM-DD') : null })));
  }

  priority(keys, code) {
    return this.run(keys, (task) => (task.priority === code ? null : this.line(task, null, () => ({ priority: code }))));
  }

  addPerson(keys, name) {
    return this.run(keys, (task) => this.line(task, (d) => addOwner(d, name)));
  }

  removePerson(keys, name) {
    return this.run(keys, (task) => this.line(task, (d) => removeOwner(d, name)));
  }

  project(keys, tag) {
    return this.run(keys, (task) => this.line(task, (d) => setTagInDescription(d, tag)));
  }

  comment(keys, text) {
    return this.run(keys, (task) => this.plugin.addNoteToFile(task, text, ''));
  }

  // The bar above the view while tasks are selected.
  bar(container, planner) {
    const p = this.plugin;
    const keys = Array.from(planner.selected.keys());
    this.expect = planner.selected;
    const bar = container.createDiv({ cls: 'tcc-bulk-bar' });
    bar.createSpan({ cls: 'tcc-bulk-count', text: t('bulk.count', { n: keys.length }) });
    const btn = (text, icon, run, enabled) => {
      const b = bar.createEl('button', { cls: 'tcc-bulk-btn' });
      if (icon) setIcon(b.createSpan({ cls: 'tcc-bulk-icon' }), icon);
      b.appendText(text);
      if (enabled === false || (!keys.length && enabled !== true)) b.disabled = true;
      b.addEventListener('click', (ev) => void run(ev));
      return b;
    };
    // Keys made of a line number may point to another task after the change: they are dropped.
    const after = () => {
      for (const k of Array.from(planner.selected.keys())) if (!/\|\^/.test(k)) planner.selected.delete(k);
      planner.refresh();
    };
    const menu = (ev, items) => {
      const m = new Menu();
      for (const [title, icon, run] of items) m.addItem((i) => i.setTitle(title).setIcon(icon).onClick(() => void Promise.resolve(run()).then(after)));
      m.showAtMouseEvent(ev);
    };
    btn(t('bulk.all'), 'check-check', () => {
      for (const task of planner.visibleTasks()) planner.selected.set(selKey(task), task.description);
      after();
    }, true);
    btn(t('bulk.none'), 'x', () => {
      planner.selected.clear();
      after();
    });
    btn(t('qm.status'), 'circle-dot', (ev) => menu(ev, [['TODO', 'circle'], ['IN_PROGRESS', 'circle-dot'], ['DONE', 'check-circle'], ['CANCELLED', 'x-circle']]
      .map(([type, icon]) => [t('qm.s.' + type), icon, () => this.status(keys, type)])));
    const today = moment().startOf('day');
    const day = (m) => m.format('YYYY-MM-DD');
    btn(t('qm.due'), 'calendar', (ev) => menu(ev, [
      [t('tl.today'), 'calendar', () => this.due(keys, day(today))],
      [t('pl.tomorrow'), 'calendar', () => this.due(keys, day(today.clone().add(1, 'day')))],
      [t('qm.nextMonday'), 'calendar', () => this.due(keys, day(today.clone().add(1, 'week').isoWeekday(1)))],
      [t('qm.inWeek'), 'calendar', () => this.due(keys, day(today.clone().add(7, 'days')))],
      [t('bulk.pickDate'), 'calendar-search', () => new Promise((resolve) => new DateModal(p.app, t('qm.due'), (iso) => {
        resolve(iso ? this.due(keys, iso) : 0);
      }).open())],
      [t('qm.noDue'), 'calendar-x', () => this.due(keys, null)],
    ]));
    btn(t('qm.priority'), 'flag', (ev) => menu(ev, ['0', '1', '2', '3', '4', '5']
      .map((code) => [PRIO[code][1] + ' ' + t('prio.' + PRIO[code][0]), 'flag', () => this.priority(keys, code)])));
    if (C.marker) {
      btn(t('bulk.addPerson'), 'user-plus', async () => {
        const tasks = this.tasks(keys);
        const tags = new Set(tasks.map((x) => (x.tags || []).find((g) => g.startsWith(C.prefix)) || ''));
        const tag = tags.size === 1 ? Array.from(tags)[0] : '';
        const project = tag ? ((await p.projects()).find((x) => x.tag === tag) || {}).name : null;
        const people = await p.people(tag, project);
        new PersonModal(p.app, people, project, (name) => void this.addPerson(keys, name).then(after)).open();
      });
      btn(t('bulk.removePerson'), 'user-minus', (ev) => {
        const names = new Set();
        for (const x of this.tasks(keys)) for (const n of ownersOf(x.description)) names.add(n);
        menu(ev, Array.from(names).sort().map((n) => [n, 'user-minus', () => this.removePerson(keys, n)]));
      });
    }
    btn(t('qm.project'), 'tag', async () => {
      const items = await p.projects();
      new ProjectModal(p.app, items, '', (pr) => void this.project(keys, pr.tag).then(after)).open();
    });
    btn(t('qm.comment'), 'message-square', async () => {
      const r = await p.ask({ title: t('bulk.commentTitle', { n: keys.length }), label: t('comment.label'), placeholder: t('comment.placeholder'), ok: t('modal.save'), cancel: t('modal.cancel') });
      if (r.action === 'ok') {
        await this.comment(keys, r.text);
        after();
      }
    });
    return bar;
  }
}

/* ---------- Open a task by its number ---------- */

class NumberModal extends SuggestModal {
  constructor(plugin, items) {
    super(plugin.app);
    this.plugin = plugin;
    this.items = items;
    this.setPlaceholder(t('jump.placeholder'));
  }

  static async open(plugin) {
    const names = new Map((await plugin.projectEntries()).map((x) => [x.tag, x.name]));
    const items = [];
    for (const task of plugin.queryTasks('') || plugin.tasksOf(plugin.tasksPlugin())) {
      const nr = numberOf(task.description);
      if (!nr) continue;
      const tag = (task.tags || []).find((g) => g.startsWith(C.prefix)) || '';
      items.push({
        nr, task, project: names.get(tag) || '', type: task.status.type,
        text: plainLinks(plainTitle(coreText(task.description)).replace(/^[A-Z]{1,4}\d+\s+/, '')),
      });
    }
    items.sort((a, b) => numberSortKey(a.nr).localeCompare(numberSortKey(b.nr)));
    new NumberModal(plugin, items).open();
  }

  getSuggestions(query) {
    const q = query.trim().toLowerCase();
    if (!q) return this.items.filter((x) => x.type === 'TODO' || x.type === 'IN_PROGRESS').slice(0, 50);
    const exact = [];
    const starts = [];
    const text = [];
    for (const x of this.items) {
      const nr = x.nr.toLowerCase();
      if (nr === q) exact.push(x);
      else if (nr.startsWith(q)) starts.push(x);
      else if (x.text.toLowerCase().includes(q) || x.project.toLowerCase().includes(q)) text.push(x);
    }
    return exact.concat(starts, text).slice(0, 50);
  }

  renderSuggestion(x, el) {
    el.addClass('tcc-jump-item');
    const head = el.createDiv({ cls: 'tcc-jump-title' });
    head.createSpan({ cls: 'tcc-jump-nr', text: x.nr });
    head.appendText(' ' + x.text);
    const done = x.type === 'DONE' || x.type === 'CANCELLED';
    el.createDiv({ cls: 'tcc-jump-sub', text: [x.project, done ? t('qm.s.' + x.type) : ''].filter(Boolean).join(' · ') });
  }

  onChooseSuggestion(x, ev) {
    void this.plugin.openSource(x.task, ev);
  }
}

/* ---------- Status report per project and week ---------- */

const MAIL_SCOPE = 'Mail.ReadWrite offline_access';

// The report for one project (or all) and one week. tasks: Tasks objects; week: the Monday as YYYY-MM-DD.
const buildReport = (tasks, opts) => {
  const mon = moment(opts.week, 'YYYY-MM-DD');
  const iso = (m) => m.format('YYYY-MM-DD');
  const from = iso(mon);
  const to = iso(mon.clone().add(6, 'days'));
  const nextFrom = iso(mon.clone().add(7, 'days'));
  const nextTo = iso(mon.clone().add(13, 'days'));
  const today = opts.today || isoDay(new Date());
  const fmt = (d) => (d ? moment(d, 'YYYY-MM-DD').format(C.dateFmt) : '');
  const inWeek = (d) => !!d && d >= from && d <= to;
  const rows = tasks.map((x) => ({
    x, nr: numberOf(x.description), type: x.status.type,
    text: plainLinks(plainTitle(coreText(x.description)).replace(/^[A-Z]{1,4}\d+\s+/, '')),
    owners: ownerNames(x.description), due: isoOfMoment(x.dueDate), created: isoOfMoment(x.createdDate),
    done: isoOfMoment(x.doneDate), cancelled: isoOfMoment(x.cancelledDate),
  }));
  const open = (r) => r.type === 'TODO' || r.type === 'IN_PROGRESS';
  const sort = (list) => list.sort((a, b) => numberSortKey(a.nr).localeCompare(numberSortKey(b.nr)) || a.text.localeCompare(b.text));
  const sections = [
    { key: 'done', items: sort(rows.filter((r) => r.type === 'DONE' && inWeek(r.done))), date: (r) => '✅ ' + fmt(r.done) },
    { key: 'new', items: sort(rows.filter((r) => inWeek(r.created))), date: (r) => '➕ ' + fmt(r.created) },
    { key: 'overdue', items: sort(rows.filter((r) => open(r) && r.due && r.due < today)), date: (r) => '📅 ' + fmt(r.due) },
    { key: 'progress', items: sort(rows.filter((r) => r.type === 'IN_PROGRESS')), date: (r) => (r.due ? '📅 ' + fmt(r.due) : '') },
    { key: 'next', items: sort(rows.filter((r) => open(r) && r.due && r.due >= nextFrom && r.due <= nextTo)), date: (r) => '📅 ' + fmt(r.due) },
    { key: 'cancelled', items: sort(rows.filter((r) => r.type === 'CANCELLED' && inWeek(r.cancelled))), date: (r) => '❌ ' + fmt(r.cancelled) },
  ];
  const week = mon.isoWeek();
  const title = t('rep.title', { project: opts.project || t('pl.allProjects'), week, year: mon.isoWeekYear() });
  const sub = t('rep.sub', { from: fmt(from), to: fmt(to), today: fmt(today) });
  const summary = sections.filter((s) => s.items.length || s.key !== 'cancelled').map((s) => t('rep.' + s.key) + ' ' + s.items.length).join(' · ');
  const line = (s, r) => [(r.nr ? '**' + r.nr + '** ' : '') + r.text, [r.owners.join(', '), s.date(r)].filter(Boolean).join(' · ')].filter(Boolean).join(' — ');
  const md = ['# ' + title, '', '*' + sub + '*', '', '**' + summary + '**', ''];
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = ['<h2>' + esc(title) + '</h2>', '<p><i>' + esc(sub) + '</i></p>', '<p><b>' + esc(summary) + '</b></p>'];
  for (const s of sections) {
    if (!s.items.length && s.key === 'cancelled') continue;
    md.push('## ' + t('rep.' + s.key) + ' (' + s.items.length + ')', '');
    html.push('<h3>' + esc(t('rep.' + s.key)) + ' (' + s.items.length + ')</h3>');
    if (!s.items.length) {
      md.push('- ' + t('rep.nothing'), '');
      html.push('<p>' + esc(t('rep.nothing')) + '</p>');
      continue;
    }
    for (const r of s.items) md.push('- ' + line(s, r));
    md.push('');
    html.push('<ul>' + s.items.map((r) => '<li>' + (r.nr ? '<b>' + esc(r.nr) + '</b> ' : '') + esc(r.text)
      + esc([' — ' + r.owners.join(', '), s.date(r)].filter((v) => v && v !== ' — ').join(' · ')) + '</li>').join('') + '</ul>');
  }
  // "<" followed by "%" would start a Templater command in the note; keep the two characters apart.
  return { title, markdown: md.join('\n').trim().replace(/<\x25/g, '< %') + '\n', html: html.join(''), sections };
};

class ReportModal extends Modal {
  constructor(plugin, projects, tag) {
    super(plugin.app);
    this.plugin = plugin;
    this.projects = projects;
    this.tag = tag || '';
  }

  onOpen() {
    const { contentEl } = this;
    const p = this.plugin;
    this.modalEl.addClass('tcc-report-modal');
    this.titleEl.setText(t('rep.dialog'));
    const row = (label, el) => {
      const r = contentEl.createDiv({ cls: 'tcc-event-row' });
      r.createEl('label', { text: label });
      r.append(el);
      return el;
    };
    const project = row(t('label.project'), createEl('select', { cls: 'dropdown' }));
    project.createEl('option', { text: t('pl.allProjects'), value: '' });
    for (const pr of this.projects) project.createEl('option', { text: pr.name, value: pr.tag });
    project.value = this.tag;
    const week = row(t('rep.week'), createEl('select', { cls: 'dropdown' }));
    const mon = moment().startOf('isoWeek');
    for (let i = 0; i < 8; i++) {
      const m = mon.clone().subtract(i, 'weeks');
      const label = (i === 0 ? t('rep.thisWeek') : i === 1 ? t('rep.lastWeek') : t('rep.weekN', { week: m.isoWeek() }))
        + ' (' + m.format(C.dateFmt) + ' – ' + m.clone().add(6, 'days').format(C.dateFmt) + ')';
      week.createEl('option', { text: label, value: m.format('YYYY-MM-DD') });
    }
    const out = row(t('rep.output'), createEl('select', { cls: 'dropdown' }));
    out.createEl('option', { text: t('rep.out.clipboard'), value: 'clipboard' });
    out.createEl('option', { text: t('rep.out.note'), value: 'note' });
    if (p.todo.signedIn()) out.createEl('option', { text: t('rep.out.mail'), value: 'mail' });
    out.value = p.settings.lastReportOutput && Array.from(out.options).some((o) => o.value === p.settings.lastReportOutput) ? p.settings.lastReportOutput : 'clipboard';
    const preview = contentEl.createDiv({ cls: 'tcc-report-preview markdown-rendered' });
    const comp = new Component();
    comp.load();
    this.comp = comp;
    let report = null;
    const update = async () => {
      const tag = project.value;
      const names = new Map(this.projects.map((x) => [x.tag, x.name]));
      const all = p.queryTasks('') || p.tasksOf(p.tasksPlugin());
      const tasks = all.filter((x) => !tag || (x.tags || []).includes(tag));
      report = buildReport(tasks, { project: names.get(tag) || '', week: week.value });
      preview.empty();
      await MarkdownRenderer.render(p.app, report.markdown, preview, '', comp);
    };
    project.addEventListener('change', () => void update());
    week.addEventListener('change', () => void update());
    void update();
    const bar = contentEl.createDiv({ cls: 'modal-button-container' });
    bar.createEl('button', { cls: 'mod-cta', text: t('rep.create') }).addEventListener('click', () => {
      if (!report) return;
      p.settings.lastReportOutput = out.value;
      void p.saveSettings();
      void this.deliver(report, out.value, project.value).then((ok) => {
        if (ok) this.close();
      });
    });
    bar.createEl('button', { text: t('modal.cancel') }).addEventListener('click', () => this.close());
  }

  async deliver(report, how, tag) {
    const p = this.plugin;
    if (how === 'clipboard') {
      try {
        const Item = window.ClipboardItem;
        if (Item) {
          await navigator.clipboard.write([new Item({
            'text/html': new Blob([report.html], { type: 'text/html' }), 'text/plain': new Blob([report.markdown], { type: 'text/plain' }),
          })]);
        } else await navigator.clipboard.writeText(report.markdown);
        new Notice(t('rep.copied'));
        return true;
      } catch (e) {
        new Notice(t('rep.failed', { message: String((e && e.message) || e) }));
        return false;
      }
    }
    if (how === 'mail') {
      try {
        const msg = await p.todo.graph('POST', '/me/messages', { subject: report.title, body: { contentType: 'HTML', content: report.html } }, MAIL_SCOPE);
        new Notice(t('rep.drafted'), 8000);
        if (msg && msg.webLink) window.open(msg.webLink);
        return true;
      } catch (e) {
        new Notice(t('rep.mailFailed', { message: String((e && e.message) || e) }), 12000);
        return false;
      }
    }
    // A note in the folder for reports; without one next to the project note.
    const projectPath = ((this.projects.find((x) => x.tag === tag) || {}).path || '');
    const folder = (String(p.settings.reportFolder || '').trim() || projectPath.split('/').slice(0, -1).join('/')).replace(/\/+$/, '');
    const base = report.title.replace(/[\\/:*?"<>|#^[\]]/g, '-');
    let path = (folder ? folder + '/' : '') + base + '.md';
    for (let i = 2; this.app.vault.getAbstractFileByPath(path); i++) path = (folder ? folder + '/' : '') + base + ' ' + i + '.md';
    if (folder && !this.app.vault.getAbstractFileByPath(folder)) await this.app.vault.createFolder(folder);
    const file = await this.app.vault.create(path, report.markdown);
    await this.app.workspace.getLeaf(true).openFile(file);
    return true;
  }

  onClose() {
    if (this.comp) this.comp.unload();
    this.contentEl.empty();
  }
}

/* ---------- The view "Tasks Command Center": list, planner views and time in one place ---------- */

const VIEW_TYPE = 'tasks-command-center-view';

class CommandCenterView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
  }
  getViewType() {
    return VIEW_TYPE;
  }
  getDisplayText() {
    return 'Tasks Command Center';
  }
  getIcon() {
    return 'layout-dashboard';
  }
  async onOpen() {
    const root = this.contentEl;
    root.empty();
    root.addClass('tcc-view');
    const head = root.createDiv({ cls: 'tcc-view-head' });
    head.createDiv({ cls: 'tcc-view-title', text: 'Tasks Command Center' });
    const actions = head.createDiv({ cls: 'tcc-view-actions' });
    const action = (icon, tip, run) => {
      const b = actions.createEl('button', { cls: 'clickable-icon' });
      setIcon(b, icon);
      setTooltip(b, tip);
      b.addEventListener('click', run);
    };
    action('plus-circle', t('cap.title'), () => new CaptureModal(this.plugin).open());
    action('hash', t('cmd.openNumber'), () => void NumberModal.open(this.plugin));
    action('file-bar-chart', t('cmd.report'), () => void this.plugin.openReport());
    if (this.plugin.todo.signedIn()) action('refresh-cw', t('cmd.todoSync'), () => void this.plugin.todo.sync({ show: true }));
    action('settings', t('view.settings'), () => {
      this.app.setting.open();
      this.app.setting.openTabById(this.plugin.manifest.id);
    });
    const holder = root.createDiv();
    this.addChild(new PlannerChild(this.plugin, 'view: ' + (this.plugin.settings.lastView || 'list'), holder, ''));
  }
  async onClose() {
    this.contentEl.empty();
  }
}

/* ---------- Plugin ---------- */

class TasksCommandCenter extends obsidian.Plugin {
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
    this.windowDocs = new Set();
    await this.loadSettings();
    this.excel = new ExcelSync(this);
    this.todo = new TodoSync(this);
    this.time = new TimeTracker(this);
    this.bulk = new Bulk(this);
    this.google = new GoogleCalendar(this);
    this.lists = new ListsSync(this);
    this.register(() => {
      this.google.dispose();
      this.lists.dispose();
    });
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
      id: 'set-link',
      name: t('cmd.setLink'),
      editorCheckCallback: (checking, editor, ctx) => {
        const line = editor.getCursor().line;
        if (checking) return !!C.link && TASK_LINE.test(editor.getLine(line));
        this.setLinkInEditor(editor, line, ctx && ctx.file);
        return true;
      },
    });
    this.addCommand({
      id: 'excel-export',
      name: t('cmd.excelExport'),
      checkCallback: (checking) => {
        if (checking) return Platform.isDesktop && this.excel.configured().length > 0;
        void this.pickExcelProject((tag) => this.excel.exportProject(tag));
        return true;
      },
    });
    this.addCommand({
      id: 'excel-import',
      name: t('cmd.excelImport'),
      checkCallback: (checking) => {
        if (checking) return Platform.isDesktop && this.excel.configured().length > 0;
        void this.pickExcelProject((tag) => this.excel.importProject(tag));
        return true;
      },
    });
    this.addCommand({
      id: 'excel-check',
      name: t('cmd.excelAll'),
      checkCallback: (checking) => {
        if (checking) return Platform.isDesktop && this.excel.configured().length > 0;
        void this.excel.tick();
        return true;
      },
    });
    this.addCommand({
      id: 'todo-sync',
      name: t('cmd.todoSync'),
      checkCallback: (checking) => {
        if (checking) return this.todo.signedIn();
        void this.todo.sync({ show: true });
        return true;
      },
    });
    this.addCommand({
      id: 'todo-send',
      name: t('cmd.todoSend'),
      editorCheckCallback: (checking, editor, ctx) => {
        const line = editor.getCursor().line;
        if (checking) return this.todo.signedIn() && TASK_LINE.test(editor.getLine(line));
        void this.sendToTodo(editor, line, ctx && ctx.file);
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
    this.forEachWindow((doc) => {
      this.registerDomEvent(doc, 'click', (ev) => this.trackAction(ev), true);
      this.registerDomEvent(doc, 'keydown', (ev) => {
        if (ev.key === 'Enter' && ev.target instanceof Element && ev.target.closest('form.tasks-modal')) this.actionAt = Date.now();
      }, true);
      this.registerDomEvent(doc, 'contextmenu', (ev) => {
        this.lastMenu = { x: ev.clientX, y: ev.clientY, t: Date.now() };
        this.trackChangeTarget(ev.target, true);
      }, true);
    });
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
        if (this.todo.signedIn()) {
          menu.addItem((item) => item
            .setTitle(t('menu.outlook'))
            .setIcon('calendar-plus')
            .onClick(() => {
              const path = info && info.file ? info.file.path : (this.app.workspace.getActiveFile() || {}).path;
              const task = this.taskAt(path, lines[0]);
              if (task) void createOutlookEvent(this, task);
            }));
        }
        if (this.google.signedIn()) {
          menu.addItem((item) => item
            .setTitle(t('menu.google'))
            .setIcon('calendar-plus')
            .onClick(() => {
              const path = info && info.file ? info.file.path : (this.app.workspace.getActiveFile() || {}).path;
              const task = this.taskAt(path, lines[0]);
              if (task) void createGoogleEvent(this, task);
            }));
        }
        if (C.link) {
          menu.addItem((item) => item
            .setTitle(t('menu.setLink'))
            .setIcon('link')
            .onClick(() => this.setLinkInEditor(editor, lines[0], info && info.file)));
        }
      }
    }));
    this.forEachWindow((doc) => {
      this.registerDomEvent(doc, 'mousedown', (ev) => this.onPointer(ev, false), true);
      this.registerDomEvent(doc, 'click', (ev) => this.onPointer(ev, true), true);
    });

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
    this.forEachWindow((doc) => modalObserver.observe(doc.body, { childList: true }));
    this.register(() => modalObserver.disconnect());

    this.forEachWindow((doc) => this.applyBodyClasses(doc));
    this.register(() => {
      for (const doc of this.windowDocs) doc.body.removeClasses(BODY_CLASSES);
    });

    this.app.workspace.onLayoutReady(() => {
      void this.ensurePatched();
      refreshDashboards();
    });
    this.registerInterval(window.setInterval(() => void this.ensurePatched(), 5000));

    // Time tracking, quick menu, quick capture and the view.
    this.time.load();
    this.registerView(VIEW_TYPE, (leaf) => new CommandCenterView(leaf, this));
    this.addRibbonIcon('layout-dashboard', t('cmd.openView'), () => void this.openView());
    this.addCommand({ id: 'open-view', name: t('cmd.openView'), callback: () => void this.openView() });
    this.addCommand({ id: 'quick-capture', name: t('cap.title'), callback: () => new CaptureModal(this).open() });
    const taskCommand = (id, mode) => this.addCommand({
      id, name: t('cmd.' + id),
      editorCheckCallback: (checking, editor, ctx) => {
        const line = editor.getCursor().line;
        if (checking) return TASK_LINE.test(editor.getLine(line));
        const path = ctx && ctx.file ? ctx.file.path : (this.app.workspace.getActiveFile() || {}).path;
        const task = this.taskAt(path, line);
        if (task) void this.time.start(task, mode);
        return true;
      },
    });
    taskCommand('pomodoro-start', 'pomodoro');
    taskCommand('stopwatch-start', 'stopwatch');
    this.addCommand({
      id: 'timer-stop', name: t('cmd.timer-stop'),
      checkCallback: (checking) => {
        if (checking) return !!this.time.state;
        void this.time.stop();
        return true;
      },
    });
    this.forEachWindow((doc) => this.registerDomEvent(doc, 'contextmenu', (ev) => {
      const el = ev.target instanceof Element ? ev.target : null;
      if (!el || el.closest('input.task-list-item-checkbox, .tcc-pl-chip, .tcc-pl-card, .tcc-pl-entry, .tcc-tl-row, a')) return;
      const li = el.closest('li.plugin-tasks-list-item');
      const task = li && this.taskOf.get(li);
      if (!task) return;
      ev.preventDefault();
      showTaskMenu(this, ev, task);
    }));

    // Timeline: code block, live refresh when tasks change.
    this.timelines = new Set();
    this.registerMarkdownCodeBlockProcessor(TL_BLOCK, (source, el, ctx) => {
      ctx.addChild(new TimelineChild(this, source, el, ctx.sourcePath));
    });
    const refreshTimelines = debounce(() => {
      for (const tl of this.timelines) tl.refresh();
    }, 1500, true);
    this.registerEvent(this.app.workspace.on('obsidian-tasks-plugin:cache-update', () => {
      if (this.timelines.size) refreshTimelines();
    }));
    this.registerMarkdownCodeBlockProcessor(PL_BLOCK, (source, el, ctx) => {
      ctx.addChild(new PlannerChild(this, source, el, ctx.sourcePath));
    });
    this.addCommand({
      id: 'insert-planner',
      name: t('cmd.insertPlanner'),
      editorCallback: (editor) => {
        editor.replaceSelection('```' + PL_BLOCK + '\nview: calendar\nmine: true\n```\n');
      },
    });
    this.addCommand({
      id: 'outlook-event',
      name: t('cmd.outlook'),
      editorCheckCallback: (checking, editor, ctx) => {
        const line = editor.getCursor().line;
        if (checking) return this.todo.signedIn() && TASK_LINE.test(editor.getLine(line));
        const path = ctx && ctx.file ? ctx.file.path : (this.app.workspace.getActiveFile() || {}).path;
        const task = this.taskAt(path, line);
        if (task) void createOutlookEvent(this, task);
        return true;
      },
    });
    this.addCommand({
      id: 'check-tasks',
      name: t('cmd.checkTasks'),
      callback: () => void this.compatCheck(this.tasksPlugin(), { show: true }),
    });
    this.addCommand({ id: 'open-number', name: t('cmd.openNumber'), callback: () => void NumberModal.open(this) });
    this.addCommand({ id: 'status-report', name: t('cmd.report'), callback: () => void this.openReport() });
    this.addCommand({ id: 'time-export', name: t('cmd.timeExport'), callback: () => new TimeExportModal(this, '').open() });
    this.addCommand({
      id: 'lists-sync',
      name: t('cmd.listsSync'),
      checkCallback: (checking) => {
        if (checking) return this.todo.signedIn() && this.lists.configured().length > 0;
        void this.lists.syncAll({ show: true });
        return true;
      },
    });
    this.addCommand({
      id: 'google-event',
      name: t('cmd.google'),
      editorCheckCallback: (checking, editor, ctx) => {
        const line = editor.getCursor().line;
        if (checking) return this.google.signedIn() && TASK_LINE.test(editor.getLine(line));
        const path = ctx && ctx.file ? ctx.file.path : (this.app.workspace.getActiveFile() || {}).path;
        const task = this.taskAt(path, line);
        if (task) void createGoogleEvent(this, task);
        return true;
      },
    });
    this.registerInterval(window.setInterval(() => void this.lists.tick(), 60000));
    this.addCommand({
      id: 'insert-timeline',
      name: t('cmd.insertTimeline'),
      editorCallback: (editor) => {
        editor.replaceSelection('```' + TL_BLOCK + '\nzoom: month\ngroup: project\n```\n');
      },
    });

    // Excel: check the project files every two minutes (desktop only).
    if (Platform.isDesktop) this.registerInterval(window.setInterval(() => void this.excel.tick(), 120000));
    // To Do: after changes in the vault (30 seconds of quiet) and every few minutes.
    const todoSoon = debounce(() => void this.todo.sync(), 30000, true);
    this.registerEvent(this.app.workspace.on('obsidian-tasks-plugin:cache-update', () => {
      if (this.todo.signedIn()) todoSoon();
    }));
    this.registerInterval(window.setInterval(() => {
      if (!this.todo.signedIn()) return;
      const every = Math.max(1, Number(this.settings.todoInterval) || 5) * 60000;
      if (!this.todoRun || Date.now() - this.todoRun >= every) {
        this.todoRun = Date.now();
        void this.todo.sync();
      }
    }, 60000));
  }

  /* --- Settings --- */

  async loadSettings() {
    let data = await this.loadData();
    // A settings file that exists but cannot be read (for example while OneDrive or iCloud replaces it) must not be
    // overwritten with the defaults: read it again a few times; if that fails, nothing is saved until the next start.
    this.settingsUnreadable = false;
    const path = this.manifest.dir + '/data.json';
    const adapter = this.app.vault.adapter;
    for (let i = 0; !data && i < 6 && (await adapter.exists(path)); i++) {
      if (i) await pause(500);
      try {
        const raw = await adapter.read(path);
        data = raw.trim() ? JSON.parse(raw) : {};
      } catch {
        data = null;
      }
    }
    if (!data && (await adapter.exists(path))) {
      this.settingsUnreadable = true;
      console.error('[Tasks Command Center] settings file could not be read: ' + path);
      new Notice(t('notice.settingsUnreadable'), 0);
    }
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data);
    this.settings.excel = { ...(this.settings.excel || {}) };
    this.settings.todoLists = { ...(this.settings.todoLists || {}) };
    this.settings.lists = { ...(this.settings.lists || {}) };
    this.settings.savedViews = Array.isArray(this.settings.savedViews) ? this.settings.savedViews.slice() : [];
    compile(this.settings);
  }

  async saveSettings() {
    if (this.settingsUnreadable) return;
    await this.saveData(this.settings);
    compile(this.settings);
    this.projectCache = null;
    this.settingsVersion++;
    for (const doc of this.windowDocs) this.applyBodyClasses(doc);
    for (const d of this.dashboards) void d.refresh();
  }

  // Runs a setup for the main window now and for every window with notes that opens later.
  forEachWindow(setup) {
    const done = new Set();
    const add = (doc) => {
      if (!doc || !doc.body || done.has(doc)) return;
      done.add(doc);
      this.windowDocs.add(doc);
      setup(doc);
    };
    // The workspace lives in the main window, also while the settings window is the active one.
    add(this.app.workspace.containerEl.ownerDocument);
    this.app.workspace.iterateAllLeaves((leaf) => add(leaf.view && leaf.view.containerEl ? leaf.view.containerEl.ownerDocument : null));
    this.registerEvent(this.app.workspace.on('window-open', (win) => add(win.doc)));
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
      const base = this.patchError ? t('set.status.failed', { version, error: this.patchError }) : t('set.status.ok', { version });
      const c = this.compat;
      if (!c || c.version !== version) return base;
      const time = moment(c.checkedAt).format(C.dateFmt + ' ' + C.timeFmt);
      const tested = t('set.status.tested', { tested: TESTED_TASKS_VERSION });
      return base + ' ' + (c.problems.length ? t('set.status.selftestFail', { time, list: c.problems.join(', ') }) : t('set.status.selftest', { time })) + ' ' + tested;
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

  // Tasks of a query through the public API of Tasks (8.7 and later); the global query of Tasks applies as well.
  // Returns the task objects of the cache, null without the API; a wrong query throws the message of Tasks.
  queryTasks(source) {
    const tp = this.tasksPlugin();
    const api = tp && tp.apiV1;
    if (!api || typeof api.queryTasks !== 'function') return null;
    const hits = api.queryTasks(String(source || ''));
    const keys = new Set(hits.map((x) => x.path + '|' + x.lineNumber));
    return this.tasksOf(tp).filter((x) => x.taskLocation && keys.has(x.path + '|' + x.taskLocation.lineNumber));
  }

  async openReport(tag) {
    new ReportModal(this, await this.projects(), tag || '').open();
  }

  compatFile() {
    return this.manifest.dir + '/compat.json';
  }

  // Tests the parts of Tasks this plugin relies on. Says so when Tasks was updated or when something stopped working.
  async compatCheck(tp, opts) {
    const o = opts || {};
    if (!tp) return null;
    const version = (tp.manifest && tp.manifest.version) || '';
    const problems = [];
    if (this.patchError) problems.push(t('compat.render'));
    const tasks = this.tasksOf(tp);
    const sample = tasks.find((x) => x && typeof x.toFileLineString === 'function');
    const T = sample && sample.constructor;
    if (!sample || !sample.status || typeof sample.status.type !== 'string') problems.push(t('compat.cache'));
    if (!T || typeof T.fromLine !== 'function') problems.push(t('compat.line'));
    else {
      try {
        const owners = C.marker ? C.marker + ' [[Tcc Test]] ' : '';
        const line = '- [ ] **TCC1 Test** ' + owners + '#tcc/test ⏫ ➕ 2026-01-02 📅 2026-01-09 ^tcc1';
        const parsed = T.fromLine({ line, taskLocation: sample.taskLocation, fallbackDate: null });
        if (parsed) {
          const next = this.withChanges(parsed, { priority: '2' });
          if (parsed.priority !== '1' || !parsed.dueDate || parsed.toFileLineString() !== line || !next || !/🔼/.test(next.toFileLineString())) problems.push(t('compat.line'));
        }
      } catch (e) {
        problems.push(t('compat.line') + ' (' + String((e && e.message) || e) + ')');
      }
    }
    if (!tp.apiV1 || typeof tp.apiV1.editTaskLineModal !== 'function') problems.push(t('compat.api'));
    if (this.dialogBroken) problems.push(t('compat.dialog'));
    let before;
    try {
      before = JSON.parse(await this.app.vault.adapter.read(this.compatFile()));
    } catch {
      before = {};
    }
    this.compat = { version, problems, checkedAt: new Date().toISOString() };
    await this.app.vault.adapter.write(this.compatFile(), JSON.stringify(this.compat, null, 1));
    const changed = !!before.version && before.version !== version;
    const newProblems = problems.length && JSON.stringify(problems) !== JSON.stringify(before.problems || []);
    if (o.show || changed || newProblems) {
      if (problems.length) new Notice(t('notice.compatFail', { version, list: problems.join(', ') }), 0);
      else if (changed) new Notice(t('notice.compatOk', { from: before.version, version }), 15000);
      else new Notice(t('notice.compatOkNow', { version }), 6000);
    }
    return this.compat;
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
      void this.compatCheck(tp);
    } catch (e) {
      this.patchedFor = tp;
      this.patchError = String((e && e.message) || e);
      console.warn('[Tasks Command Center] connection to Tasks failed', e);
      new Notice(t('notice.connectFailed'), 10000);
      void this.compatCheck(tp);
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
    if (C.link) this.decorateLink(text);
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

  decorateLink(text) {
    const descEl = text.querySelector(':scope > .task-description');
    if (!descEl || descEl.querySelector('.tcc-link-line')) return;
    const holder = descEl.querySelector(':scope > span') || descEl;
    for (const n of Array.from(holder.childNodes)) {
      if (n.nodeType !== Node.TEXT_NODE || !n.nodeValue.includes(C.link)) continue;
      const a = n.nextSibling;
      if (!(a instanceof HTMLElement) || a.tagName !== 'A') continue;
      n.nodeValue = n.nodeValue.slice(0, n.nodeValue.indexOf(C.link));
      const line = createSpan({ cls: 'tcc-link-line', text: C.link + ' ' });
      a.before(line);
      line.append(a);
      break;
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
    const la = linkOf(a.description);
    const lb = linkOf(b.description);
    if ((la && la.url) !== (lb && lb.url)) {
      parts.push(C.link + ' ' + (lb ? (la ? la.label + ' → ' : t('w.new') + ' ') + lb.label : t('w.removed') + (la ? ' (' + la.label + ')' : '')));
    }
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
    if (!this.settings.askResultOnDone || this.bulkRunning) return;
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

  // Pending ✏️ entries of a task are dropped before a sync writes it, so that the change is not logged as yours.
  forgetPending(task) {
    const bl = (task.blockLink || '').trim();
    this.pending = this.pending.filter((p) => !(p.path === task.path && (bl ? p.blockLink === bl : p.lineNumber === task.taskLocation.lineNumber)));
  }

  // Changes a task line with mutate(cur) → Task, and appends the history lines notes(cur, next, changed) returns.
  async editTask(task, mutate, notes) {
    const file = this.app.vault.getFileByPath(task.path);
    if (!file) return false;
    const T = task.constructor;
    const lines = (await this.app.vault.read(file)).split(/\r?\n/);
    const i = findTaskLine(lines, task);
    if (i < 0) return false;
    const original = lines[i];
    const parse = (line) => (typeof T.fromLine === 'function' && T.fromLine({ line, taskLocation: task.taskLocation, fallbackDate: null })) || task;
    const cur = parse(original);
    const next = mutate(cur);
    const newLine = next && next !== cur ? next.toFileLineString() : original;
    const add = (notes ? notes(cur, parse(newLine), newLine !== original) : []).filter(Boolean);
    if (newLine === original && !add.length) return false;
    this.forgetPending(task);
    let ok = false;
    await this.app.vault.process(file, (data) => {
      const eol = data.includes('\r\n') ? '\r\n' : '\n';
      const ls = data.split(eol);
      const k = ls[i] === original ? i : ls.indexOf(original);
      if (k < 0) return data;
      ls[k] = newLine;
      const at = notePosition(ls, k);
      ls.splice(at.index, 0, ...add.map((n) => at.indent + '- ' + n));
      ok = true;
      return ls.join(eol);
    });
    return ok;
  }

  async openView() {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
    if (leaves.length) {
      void this.app.workspace.revealLeaf(leaves[0]);
      return;
    }
    const leaf = this.app.workspace.getLeaf('tab');
    await leaf.setViewState({ type: VIEW_TYPE, active: true });
    void this.app.workspace.revealLeaf(leaf);
  }

  // Today's daily note (folder and format of the core plugin Daily notes); created with a short frontmatter if missing.
  async dailyNote() {
    let folder = '';
    let format = 'YYYY-MM-DD';
    try {
      const dn = this.app.internalPlugins.getPluginById('daily-notes');
      const o = dn && dn.instance && dn.instance.options;
      if (o) {
        folder = String(o.folder || '').replace(/^\/+|\/+$/g, '');
        format = o.format || format;
      }
    } catch {
      // core plugin not available
    }
    const path = (folder ? folder + '/' : '') + moment().format(format) + '.md';
    let file = this.app.vault.getFileByPath(path);
    if (!file) {
      const dir = path.split('/').slice(0, -1).join('/');
      if (dir && !this.app.vault.getAbstractFileByPath(dir)) await this.app.vault.createFolder(dir);
      file = await this.app.vault.create(path, '---\ntype: daily\ndate: ' + moment().format('YYYY-MM-DD') + '\n---\n');
    }
    return file;
  }

  // Quick capture: a numbered task in the project note (or today's daily note without project).
  async captureTask(tag, parsed) {
    const v = {
      task: parsed.text, owner: parsed.people.join(', '), status: '', prio: parsed.prio ? t('prio.high') : '', due: parsed.due,
      deadline: '', link: parsed.link, created: '', closed: '', feedback: '',
    };
    const res = await this.excel.createTask(tag, v, Date.now(), '', { notes: [], mine: true });
    if (res) new Notice(t('cap.done', { nr: typeof res === 'string' ? res : '' }));
    else new Notice(t('cap.failed'));
  }

  // Sets one date field of a task (dueDate, scheduledDate) to the given day.
  async setTaskDate(task, field, iso) {
    return this.change(null, task, (cur) => this.withChanges(cur, { [field]: moment(iso, 'YYYY-MM-DD') }).toFileLineString());
  }

  // Sets the status type (TODO, IN_PROGRESS, DONE, CANCELLED) with done or cancelled date, like a click on the checkbox.
  async setTaskStatus(task, type) {
    const statuses = await this.excel.statusNames();
    const sym = (statuses.list.find((s) => s.type === type) || {}).symbol;
    const status = (this.tasksOf(this.tasksPlugin()).find((x) => x.status.symbol === sym) || {}).status;
    if (!status || task.status.type === type) return null;
    this.actionAt = Date.now();
    const today = moment().startOf('day');
    return this.change(null, task, (cur) => this.withChanges(cur, {
      status, doneDate: type === 'DONE' ? today : null, cancelledDate: type === 'CANCELLED' ? today : null,
    }).toFileLineString());
  }

  async setTaskPriority(task, code) {
    if (task.priority === code) return null;
    return this.change(null, task, (cur) => this.withChanges(cur, { priority: code }).toFileLineString());
  }

  // Moves the dates of a task by delta days: 'end' changes the due date (or the scheduled date), 'all' moves start, scheduled and due.
  async shiftTaskDates(task, delta, mode) {
    return this.change(null, task, (cur) => {
      const ok = (m) => m && typeof m.isValid === 'function' && m.isValid();
      const ch = {};
      if (mode === 'end') {
        if (ok(cur.dueDate)) ch.dueDate = cur.dueDate.clone().add(delta, 'days');
        else if (ok(cur.scheduledDate)) ch.scheduledDate = cur.scheduledDate.clone().add(delta, 'days');
      } else {
        for (const f of ['startDate', 'scheduledDate', 'dueDate']) if (ok(cur[f])) ch[f] = cur[f].clone().add(delta, 'days');
      }
      return Object.keys(ch).length ? this.withChanges(cur, ch).toFileLineString() : null;
    });
  }

  taskAt(path, line) {
    return this.tasksOf(this.tasksPlugin()).find((x) => x.path === path && x.taskLocation.lineNumber === line) || null;
  }

  setLinkInEditor(editor, lineNo, file) {
    const path = file ? file.path : (this.app.workspace.getActiveFile() || {}).path;
    const original = editor.getLine(lineNo);
    new LinkModal(this.app, linkOf(original), (res) => {
      if (!res) return;
      const task = this.taskAt(path, lineNo);
      if (!task || editor.getLine(lineNo) !== original) return;
      const desc = setLinkInDescription(task.description, res.url, res.url ? res.label || autoLabel(res.url) : '');
      if (desc === task.description) return;
      this.expect(task, null, lineNo);
      editor.setLine(lineNo, this.withChanges(task, { description: desc }).toFileLineString());
    }).open();
  }

  async sendToTodo(editor, lineNo, file) {
    const path = file ? file.path : (this.app.workspace.getActiveFile() || {}).path;
    const task = this.taskAt(path, lineNo);
    const id = task ? blockIdOf(task).toLowerCase() : '';
    if (!id) {
      new Notice(t('todo.noBlock'));
      return;
    }
    const tag = (task.tags || []).find((g) => g.startsWith(C.prefix)) || '';
    if (!this.todo.listFor(tag)) {
      new Notice(t('todo.notMapped'));
      return;
    }
    const state = await this.todo.loadState();
    if (!state.forced.includes(id)) state.forced.push(id);
    state.tombstones = state.tombstones.filter((x) => x !== id);
    await this.todo.saveState();
    new Notice(t('todo.sent'));
    void this.todo.sync({ show: !!this.settings.todoDryRun });
  }

  async pickExcelProject(run) {
    const tags = this.excel.configured();
    if (!tags.length) {
      new Notice(t('excel.none'));
      return;
    }
    const all = await this.projectEntries();
    const items = tags.map((tag) => ({ name: (all.find((p) => p.tag === tag) || {}).name || tag, tag }));
    if (items.length === 1) {
      await run(items[0].tag);
      return;
    }
    new ProjectModal(this.app, items, '', (p) => void run(p.tag)).open();
  }

  // Projects and To Do lists for the settings tab; loaded in the background, then the tab is redrawn.
  refreshSettingData(update) {
    if (this.settingLoading || (this.settingLoadedAt && Date.now() - this.settingLoadedAt < 10000)) return;
    this.settingLoading = true;
    void (async () => {
      try {
        const projects = (await this.dashboardModel()).groups.flatMap((g) => g.projects.map((p) => ({ name: p.name, tag: p.tag })));
        let lists = this.settingLists || null;
        if (this.todo.signedIn()) {
          try {
            lists = await this.todo.loadLists(true);
          } catch {
            lists = null;
          }
        } else lists = null;
        const changed = JSON.stringify([projects, lists]) !== JSON.stringify([this.settingProjects || [], this.settingLists || null]);
        this.settingProjects = projects;
        this.settingLists = lists;
        this.settingLoadedAt = Date.now();
        if (changed) update();
      } finally {
        this.settingLoading = false;
      }
    })();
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
        aliases: asList(fm.aliases).map((a) => String(a)),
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
      if (attempt < 40 && container.isConnected) window.setTimeout(() => this.onModal(container, attempt + 1), 50);
      return;
    }
    if (form.dataset.tcc) return;
    form.dataset.tcc = '1';
    const ta = form.querySelector('textarea#description');
    const descSection = form.querySelector('.tasks-modal-description-section');
    if (!ta || !descSection) {
      // Tasks changed its dialog: the fields Project and Link cannot be added.
      if (!this.dialogBroken) {
        this.dialogBroken = true;
        void this.compatCheck(this.tasksPlugin());
      }
      return;
    }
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
    if (!C.link) return;
    const ls = createEl('section', { cls: 'tasks-modal-tcc-link' });
    ls.createEl('label', { text: t('label.link'), attr: { for: 'tcc-link' } });
    const inp = ls.createEl('input', { cls: 'tcc-link-field', attr: { id: 'tcc-link', type: 'text', placeholder: t('label.linkPlaceholder') } });
    section.after(ls);
    const syncLink = () => {
      if (activeDocument.activeElement === inp) return;
      const l = linkOf(ta.value);
      inp.value = l ? l.url : '';
    };
    syncLink();
    ta.addEventListener('input', syncLink);
    inp.addEventListener('change', () => {
      const cur = linkOf(ta.value);
      const url = inp.value.trim();
      ta.value = setLinkInDescription(ta.value, url, url && cur && cur.url === url ? cur.label : autoLabel(url));
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
}

// Pure functions, for tests outside Obsidian.
TasksCommandCenter.internals = {
  compile, buildWorkbook, zipFiles, unzipFiles, readWorkbook, linkOf, autoLabel, setLinkInDescription, setOwnersInDescription,
  setDeadline, setTaskText, numberOf, isMine, todoDue, coreText, plainTitle, ownersOf, C, showTaskMenu, parseCapture,
  parseWhen, formatWhen, filterWindow, filterMatches, filterQueryLines, filterActive, filterLabel, buildReport, buildTimeWorkbook,
  listValues, listFields, selKey, XS, EXCEL_EDITABLE, PL_NO_FILTER, DEFAULT_SETTINGS,
};

module.exports = TasksCommandCenter;
