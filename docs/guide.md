# Tasks Command Center: the guide

Everything the plugin does, how to use it, and every setting. The screenshots show a demo vault with made-up projects.

**Contents**

1. [Your tasks](#1-your-tasks)
2. [First steps](#2-first-steps)
3. [The view](#3-the-view)
4. [Working with a task](#4-working-with-a-task)
5. [The history](#5-the-history)
6. [Quick capture](#6-quick-capture)
7. [Pomodoro and time tracking](#7-pomodoro-and-time-tracking)
8. [Links to other tools](#8-links-to-other-tools)
9. [Dashboards in your notes](#9-dashboards-in-your-notes)
10. [Excel for your team and your customer](#10-excel-for-your-team-and-your-customer)
11. [Microsoft To Do](#11-microsoft-to-do)
12. [Outlook events](#12-outlook-events)
13. [Settings](#13-settings)
14. [Commands](#14-commands)
15. [Questions and answers](#15-questions-and-answers)

---

## 1. Your tasks

Tasks Command Center works with the checkbox lines of the [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) plugin in its emoji format. Nothing new to learn: a task stays one line in a note. The plugin understands a few optional parts of that line:

```markdown
- [ ] **A12 Send the offer for the interface** *(by end of week 50)* 🔗 [ERP-482](https://acme.atlassian.net/browse/ERP-482) 👤 [[Jane Doe]], [[John Roe]] (assumed) #project/acme ⏫ ➕ 2026-12-04 📅 2026-12-11 ^a12
    - 2026-12-05 09:00: Jane asked for a second quote
    - 2026-12-06 14:00 ✏️ Vault: 📅 2026-12-10 → 2026-12-11
```

| Part | Meaning |
| --- | --- |
| `**A12 …**` | Number and title in bold. The number is optional; new tasks get the next one automatically (see [numbers](#numbers)). |
| `*(by end of week 50)*` | An informal deadline, kept as text. The word *by* is a setting. |
| `🔗 [ERP-482](…)` | A link to another tool, see [links](#8-links-to-other-tools). |
| `👤 [[Jane Doe]], [[John Roe]] (assumed)` | The owners: links to person notes after the owner marker. *(assumed)* marks an owner who is not confirmed yet. A task without owner marker is yours. |
| `#project/acme` | The project tag. One project tag per task. |
| `⏫ ➕ 📅 …` | Priority and dates, exactly as Tasks writes them. |
| `^a12` | The block ID, used to find the task again. |
| indented lines | The [history](#5-the-history) of the task: comments, results, changes, time. |

All markers and words can be changed in the [settings](#13-settings).

## 2. First steps

1. Install [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) (8.7 or later) and Tasks Command Center.
2. Open **Settings → Tasks Command Center**. The page starts with an overview of all features, a button to open the view and links to this guide.
3. Fill in the few settings that depend on your vault:
   - **Your person note**: the name of your own person note. Tasks without owner, with you as owner or with a word for everyone are *yours*.
   - **People folder**: where your person notes live (offered by ＋).
   - **Project tag prefix**: for example `#project/`.
   - **How project notes are found**: a property (default `type: project`), optionally only in a **projects folder**. Its subfolders become the groups of the dashboard.
   - **How a project note names its tag**: a property (default `tasks_tag: project/acme`) or a line in the note, for example ``Tag for tasks: `#project/acme` ``, if you set the *Tag line marker* to `Tag for tasks`.
4. Open the view with its ribbon icon or the command **Open Tasks Command Center**.

![The start page in the settings](images/settings.jpg)

## 3. The view

**Open Tasks Command Center** opens one tab with seven views: **List, Timeline, Calendar, Agenda, Kanban, Heatmap, Time**. The ⊕ button at the top captures a new task, the gear opens the settings. The view remembers the last tab.

### The filter row

All filters stand in one row above every view:

| Filter | What it does |
| --- | --- |
| **Project** | One project or all projects. |
| **Only mine** | Only your tasks. |
| **Show done** | Done and cancelled tasks too (the list always shows open tasks). |
| **People** | Tasks owned by one of the chosen people. *me* means your tasks. |
| **Number** | Tasks with one of the chosen numbers, for example A7 and B12. Type to search; *Select all … shown* picks every match, for example all numbers starting with A. |
| **Priority** | One or more priorities. |
| **Date** | Due, scheduled, created or done date; **on** one day or **from–to** a range. A range may stay open at either end. |

People, numbers and priorities are checklists with a search field; the choice applies at once. A filter that is set is highlighted and gets its own **✕** to clear just that filter. **Reset filters** appears as soon as any filter is set and clears all of them.

![The filter row with the people picker](images/filters.jpg)

In the list, the filters become lines of the Tasks queries, so counts, sorting and the Tasks edit dialog keep working; projects without a matching task are left out.

### List

Your project dashboard. Every project note becomes a block, grouped by folder, split into **My tasks** and **Others’ tasks**, sorted by number. A new project note appears by itself; a project with a closed status disappears. At the end: tasks without project, and tasks with a project tag that has no project note.

![The list](images/list.jpg)

### Timeline

A bar per task from start, scheduled or created date to the due date, a diamond at the due date, and a red line from an overdue due date to today.

- **‹ Today ›** moves the window; **Weeks / Months / Half year** changes the zoom.
- **Projects / People** groups the rows; **Without date** adds tasks without any date.
- Click a bar to edit the task; drag it to move its dates; drag its right edge to change only the due date. Cmd/Ctrl-click or a click on the name opens the note.

![Timeline](images/timeline.jpg)

### Calendar

A month with your due and scheduled tasks, overdue ones in red. Drag a task to another day to reschedule it; click it to edit it.

![Calendar](images/calendar.jpg)

### Agenda

What is overdue, today, tomorrow and on each of the next 7, 14 or 30 days.

![Agenda](images/agenda.jpg)

### Kanban

Columns by status (Todo, In progress, Done, Cancelled) or by priority, optionally in lanes per project or person. Drag a card to another column to change its status or priority.

![Kanban](images/kanban.jpg)

### Heatmap

When is it busy? Due dates, completions or new tasks per day, like a contribution graph. Click a day to see its tasks.

![Heatmap](images/heatmap.jpg)

### Time

The time you tracked: this week, this month, the last 30 days or all; per day, per project and per task, with the number of Pomodoros. See [time tracking](#7-pomodoro-and-time-tracking).

![Time](images/time.jpg)

## 4. Working with a task

Every task shown by a query, a dashboard or the view is a card:

![A task card](images/card.jpg)

| On the card | Click it to … |
| --- | --- |
| Checkbox | change the status (as set up in Tasks). When you complete a task yourself, a window asks for an optional result: *Save result*, *Without result* or *Cancel* (which undoes the completion). |
| **✕** after a person | remove the person. The last one becomes the placeholder for an unknown owner. |
| **＋** | add a person; the people of the project come first (person notes that link the project, owners of its tasks). |
| Priority | cycle normal ➖ → medium 🔼 → high ⏫ → low 🔽 → normal. |
| 💬 | write a comment into the history. |
| ⏩ and ✏️ (Tasks) | postpone the task; open the Tasks edit dialog. |
| **Source** | open the note at the task, in reading view, where tasks look the same and have the same buttons. |

### Quick menu

Right-click any task in a query, a dashboard or the view: status, priority, due date (today, tomorrow, next Monday, in one week, remove), Pomodoro and time tracking, comment, person, project, link, Outlook event and *Open note*.

![The quick menu](images/menu.jpg)

### In the editor

Right-click a task line in the editor for *Change project …*, *Add comment …*, *Set link …* and *Create Outlook event …*. The same actions are [commands](#14-commands), so you can give them hotkeys.

### The Tasks edit dialog

The ✏️ button opens the edit dialog of Tasks. Tasks Command Center adds two fields: **Project** (a drop-down of your project notes) and **Link**.

![The Tasks edit dialog with Project and Link](images/edit.jpg)

## 5. The history

The history is the list of indented lines under a task, shown under the heading **History** on the card. Every line starts with a timestamp.

| Line | Written by |
| --- | --- |
| `2026-12-11 09:30: Called Jane, she agrees` | you, with 💬, the quick menu or the command *Add comment to task* |
| `2026-12-11 09:45 Result: Offer sent` | the result window when you complete a task |
| `2026-12-11 10:02 ✏️ Vault: Status Todo → In progress · Priority normal → high` | the plugin, for every change by click, in the quick menu or in the Tasks dialog |
| `2026-12-11 10:05 📊 Excel: Status Todo → Done` | the plugin, for changes taken over from the Excel file |
| `2026-12-11 ☑️ To Do: done` | the plugin, for changes taken over from Microsoft To Do |
| `2026-12-11 10:10 📆 Outlook: event on 2026-12-15 10:00 (30 min) created` | the plugin, when it creates or moves an Outlook event |
| `2026-12-11 08:00 ⏱ 25 min 🍅` | the timer, see [time tracking](#7-pomodoro-and-time-tracking) |

Several changes to the same task within the *merge window* (2 minutes) update one line; changes that cancel each other out remove it again. A change reads *old → new*: `Status Todo → Done`, `Priority normal → high`, `📅 2026-12-10 → 2026-12-11`, `👤 + Jane Doe`, `👤 − John Roe`, `Project Acme Rollout → Beta Migration`, `🔗 ERP-482`. History lines are never changed afterwards.

## 6. Quick capture

Command **Quick capture** or the ⊕ button in the view. Type one line; the preview shows what will be saved.

![Quick capture](images/capture.jpg)

| Type | For |
| --- | --- |
| `#acme` | the project (name or tag) |
| `@Jane`, `@"Jane Doe"` | an owner; without `@` the task is yours |
| `today`, `tomorrow`, `friday`, `15.12.`, `2026-12-15`, `week 51`, `in 3 days`, `next week`, `end of month` | the due date |
| `!` or *urgent*, *important* | high priority |
| a URL | the [link](#8-links-to-other-tools) |

The task gets the next number of the project and goes into the project note under the heading for new tasks (default `## Tasks`). Without a project it goes into today’s daily note, with an optional number prefix.

## 7. Pomodoro and time tracking

Start a **Pomodoro** or the **stopwatch** for a task from the quick menu or with the commands *Start Pomodoro for task* and *Start time tracking for task*. The timer runs in the status bar:

![The timer in the status bar](images/timer.png)

Click it to stop and save the time, to discard it or to open the task. A finished Pomodoro (25 minutes) writes `⏱ 25 min 🍅` into the history and starts a break (5 minutes, 15 after four Pomodoros), with a short chime. The stopwatch writes `⏱ … min` when you stop it. A running timer survives a restart of Obsidian. The [Time](#time) tab sums everything up.

## 8. Links to other tools

A task can carry one link to another tool, for example a Jira issue or an Azure DevOps work item: `🔗 [ERP-482](https://…)`. Paste only the address into the field **Link** of the Tasks dialog, use the command *Set link of task* or the quick menu: the label is filled in by itself for Jira (`ERP-482`), Azure DevOps (`DevOps 4711`) and GitHub (`GitHub #123`). The card shows the link on its own line.

## 9. Dashboards in your notes

The view is a tab of its own and not stored in a note. If you want the same in a note, use code blocks (commands *Insert dashboard*, *Insert timeline*, *Insert planner*):

````markdown
```tasks-command-center
```
````

The dashboard of the list: one block per project. Every line inside the code block is added to each query, for example `sort by due` or `hide backlink`.

````markdown
```tasks-command-center-timeline
zoom: month
group: person
mine: true
```
````

Options: `zoom` (week, month, quarter), `group` (project, person), `mine`, `done`, `undated` (true or false) and `project` (one or more tags, comma-separated).

````markdown
```tasks-command-center-planner
view: kanban
columns: priority
lanes: project
```
````

Options: `view` (list, timeline, calendar, agenda, kanban, heatmap, time), `mine`, `done`, `project`, `days` (7, 14, 30 for the agenda), `columns` (status, priority) and `lanes` (none, project, person) for the kanban board.

## 10. Excel for your team and your customer

One `.xlsx` per project, for people who do not use Obsidian. Put it into a folder that OneDrive or SharePoint shares with your team, and everyone works in the same file. Desktop only.

**Set up**: *Settings → Excel*, the row of the project: enter the path of the file, optionally choose a logo with the image button. The upload button writes the file now; your first export is always started by you.

![Excel settings](images/settings-excel.jpg)

**The workbook**

| Sheet | Content |
| --- | --- |
| Overview | Logo, six key figures (open, overdue, due in 7 days, in progress, done in 30 days, average age) and six charts: status, open per person, new and done per week, open over time, priority, age |
| Tasks | An Excel table of all tasks of the project with drop-down lists for status and priority, overdue dates in red, filters and a frozen header |
| Metrics | The formulas behind the charts, live in Excel |
| Info | How to work with the file |

**What your team may do on the sheet Tasks**: change status, owner, priority, due date, deadline, link and feedback; add new rows (without number); and with the columns *Meeting* and *Outlook* ask for an Outlook event.

**How changes come back**: the plugin checks the file every two minutes and when Obsidian starts.

- With **Take over changes from Excel automatically** every change goes straight into your notes, each with a history line `📊 Excel: …` and the time the file was saved. If a task was changed in your notes as well, Excel wins.
- Without it, a notice asks you to review: a dialog lists every change, conflicts are marked ⚠, and only what you tick is taken over.
- Feedback becomes a history line `📊 Excel: Feedback “…”`. A new row becomes a numbered task in the project note, under the heading for new tasks. Names are matched to person notes by file name, alias or a unique first name in the project; unknown names are written as `[Name]`, a row without owner gets the placeholder for an unknown owner.
- After that the file is written again. Only the columns above are read; layout changes and other sheets are not kept.

**Outlook events from Excel** (columns *Meeting* and *Outlook*, needs the [Microsoft sign-in](#11-microsoft-to-do)): “Yes” in *Outlook* creates an event in your calendar at the time in *Meeting*, for example `15.12.2026 10:00` or `15.12.2026 10:00-11:00`. Without a time the event is all day and shown as free; an empty *Meeting* takes the due date. The column then says “created”, and a new time in *Meeting* moves the event. Owners are only invited with the setting *Invite the owners to these events*.

**Safety**

- The plugin never overwrites a file it did not create.
- While Excel on the same computer has the file open (Excel keeps a hidden file `~$name.xlsx` next to it), the plugin does not write: Excel would later save its older copy over it. Changes are taken over anyway, remembered, and the file is written as soon as Excel closes it. Readers who work in Excel online or on other computers do not block anything.
- Files are written atomically: first a temporary file, then a rename.
- With **Update the file automatically** the file is written again whenever tasks of the project change, but only if nobody changed it since the last export.

## 11. Microsoft To Do

Your own open tasks appear in Microsoft To Do, one list per project. Completed, due date and star come back into your notes (`☑️ To Do: done`); the title stays yours. Text you write in To Do below the line *Open in Obsidian* is kept.

**Setup (once, about five minutes)**: Microsoft requires an app registration in your organization. The settings tab walks you through it:

1. [Entra admin center](https://entra.microsoft.com) → *App registrations* → *New registration*. Name: Tasks Command Center; account type: your organization only (work account) or personal Microsoft accounts; no redirect URI.
2. *Authentication* → turn on **Allow public client flows** and save.
3. *API permissions* → *Add a permission* → *Microsoft Graph* → *Delegated*: **Tasks.ReadWrite** (User.Read is already there); for Outlook events also **Calendars.ReadWrite**. Grant admin consent if your organization requires it.
4. Copy the **Application (client) ID** and the **Directory (tenant) ID** into the two fields in the settings.
5. Click **Sign in**, enter the code on the Microsoft page, then choose a To Do list for each project.

![To Do settings with the setup guide](images/settings-todo.jpg)

**Before the first real sync** keep **Dry run** on: *To Do: sync now* shows the plan without changing anything. Existing To Do entries whose title starts with the task number are linked instead of created twice. **Tasks created from** limits the first sync to newer tasks; send older ones with *Send task to To Do*. The sync runs every few minutes (setting) and after changes in your notes.

The sign-in is stored in Obsidian’s secret storage on your device, not in your vault, and the sync only runs on devices where you signed in.

## 12. Outlook events

Right-click a task → **Create Outlook event …**: subject, date, all day or time and duration, reminder, Teams meeting, attendees (the owners with the e-mail address from their person note, plus more addresses) and a text with the task and its history. With attendees, Outlook sends the invitations at once. The history gets a line `📆 Outlook: event on … created, invited …`. Needs the Microsoft sign-in and the permission *Calendars.ReadWrite*.

![The Outlook event dialog](images/outlook.jpg)

Readers of the Excel file can ask for events too, see [Excel](#10-excel-for-your-team-and-your-customer).

## 13. Settings

<a id="numbers"></a>
**Numbers**: tasks created by quick capture or from Excel get the next number of their project. The prefix comes from a line of the project note such as ``Prefix for numbers: `A` `` (setting *Number prefix marker*). The plugin looks at all numbers in the vault and, if you set one, at a counter note with lines like `A 12`.

| Group | Setting | What it does |
| --- | --- | --- |
| — | Language | Language of the interface and of the history lines. |
| People and owners | Owner marker | Marker before the owners, default 👤. Empty turns owners off. |
| | Your person note | Your own person note; such tasks count as yours. |
| | Words for everyone | Words that mean the whole team, for example *all*; such tasks count as yours too. |
| | Placeholder for an unknown owner | Written when the last person is removed. Default `[unclear]`. |
| | Suffix for assumed owners | For example *(assumed)* after a name. |
| | Link marker | Marker before a link to another tool, default 🔗. Empty turns links off. |
| | People folder | Person notes offered by ＋. Empty: all notes with `type: person`. |
| Projects | Project tag prefix | For example `#project/`. |
| | Projects folder | Only notes in this folder are projects; subfolders become the groups. |
| | Project property / value | How a project note is recognized, default `type: project`. |
| | Status property / closed values | Projects with one of these values are left out. |
| | Tag property / tag line marker | Where a project note names its tag. |
| Dashboard | Split into mine and others | Two blocks per project. |
| | Group order / project order | Comma-separated; the rest follows alphabetically. |
| History | Log changes | Write `✏️ Vault` lines for changes by click or in the dialog. |
| | Ask for a result | The result window when you complete a task. |
| | Label of logged changes | Default `✏️ Vault`. |
| | Merge window in minutes | Default 2. |
| | Date format, short date format, time format | Moment.js formats for the history. |
| | Word for informal deadlines | For example *by* in `*(by end of May)*`. |
| Appearance | Card layout | Every part of a task on its own line, buttons at the top right. |
| | Uniform text size | Details in the size of the task text. |
| | Status styles | In progress as a half-filled box, cancelled grey and struck through. |
| | Hide project tags | In rendered tasks. |
| | Task count as badge | The number of tasks at the top right of a block. |
| Time tracking and quick capture | Pomodoro, short break, long break, rounds | 25, 5, 15 minutes, long break after 4. |
| | Sound | A chime at the end of a phase. |
| | Number prefix without project | For tasks captured into the daily note. |
| Excel | Logo | Default logo of the overview sheet. |
| | Column “Latest update” | The newest history entry per task. Check that the readers may see your comments. |
| | Update the file automatically | Write the file again after tasks changed. |
| | Take over changes from Excel automatically | Without review. |
| | Columns “Meeting” and “Outlook” | Events from Excel. |
| | Invite the owners to these events | Outlook sends invitations at once. |
| | Label of changes from Excel | Default `📊 Excel`. |
| | Heading for new tasks | Where new rows go in the project note, default `## Tasks`. |
| | Number prefix marker, number counter file | See *Numbers* above. |
| | One row per project | Path, logo, write now, take over now. |
| Microsoft To Do | Setup | The steps above. |
| | Application (client) ID, tenant | From your app registration. |
| | Account | Sign in or out on this device. |
| | Dry run | Show the plan only. |
| | Tasks created from | Start date for the first sync. |
| | Check To Do every … minutes | Default 5. |
| | Label of changes from To Do | Default `☑️ To Do`. |
| | One row per project | The To Do list of the project. |

## 14. Commands

| Command | |
| --- | --- |
| Open Tasks Command Center | the view |
| Quick capture | a new task in one line |
| Insert dashboard / timeline / planner | a code block at the cursor |
| Change project of task | in the editor, on a task line |
| Add comment to task | in the editor |
| Set link of task | in the editor |
| Create Outlook event for task | in the editor |
| Start Pomodoro for task / Start time tracking for task | in the editor |
| Stop timer and save time | while a timer runs |
| Send task to To Do / To Do: sync now | Microsoft To Do |
| Excel: write project file / take over changes from the project file / check all project files | Excel |

## 15. Questions and answers

**The settings say the connection to Tasks failed.** Tasks offers no public way to add controls to rendered tasks, so Tasks Command Center hooks into its rendering. After a Tasks update this can break; the views keep working. Please [open an issue](https://github.com/eszeem/tasks-command-center/issues).

**A notice says the Excel file is open in Excel.** Excel on this computer has the file open. Close it there, and the plugin writes it. Changes in it are taken over anyway.

**The Microsoft sign-in fails.** Check the app registration: *Allow public client flows* on, the permissions delegated (not application), the tenant ID correct, admin consent given if required.

**A notice says the settings file could not be read.** Restart Obsidian. Until then nothing is saved, so that your settings are not overwritten.

**Does it work on my phone?** The view, the filters, the cards, the history, quick capture and time tracking do. Excel needs the desktop. To Do syncs only on devices where you signed in.

**Where is the view stored?** Nowhere: it is computed from your tasks when you open it. The last tab is remembered.
