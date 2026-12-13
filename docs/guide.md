English · [Deutsch](guide.de.md)

# Tasks Command Center: the guide

Everything the plugin does, how to use it, and every setting, for version 1.4. The screenshots show a demo vault with made-up projects and people; *Sam Taylor* is the owner of the vault.

**Contents**

1. [Your tasks](#1-your-tasks)
2. [First steps](#2-first-steps)
3. [The view](#3-the-view): header, filter row, saved views, selecting many tasks
4. [The tabs](#4-the-tabs): list, my day, timeline, kanban, matrix, projects, people, heatmap, hours
5. [Working with a task](#5-working-with-a-task): card, quick menu, edit dialog
6. [Owner and contributors](#6-owner-and-contributors)
7. [The history](#7-the-history)
8. [Quick capture](#8-quick-capture)
9. [Reminders](#9-reminders)
10. [Dependencies](#10-dependencies)
11. [Templates and checklists](#11-templates-and-checklists)
12. [Mail to task](#12-mail-to-task)
13. [Weekly review](#13-weekly-review)
14. [Morning briefing](#14-morning-briefing)
15. [Pomodoro, time tracking and the time export](#15-pomodoro-time-tracking-and-the-time-export)
16. [Links to other tools](#16-links-to-other-tools)
17. [Dashboards in your notes](#17-dashboards-in-your-notes)
18. [Excel for your team and your customer](#18-excel-for-your-team-and-your-customer)
19. [Microsoft Lists](#19-microsoft-lists)
20. [Microsoft To Do](#20-microsoft-to-do)
21. [Outlook and Google Calendar](#21-outlook-and-google-calendar)
22. [Status report](#22-status-report)
23. [Settings](#23-settings)
24. [Commands](#24-commands)
25. [Privacy and network](#25-privacy-and-network)
26. [Questions and answers](#26-questions-and-answers)
27. [Feedback and support](#27-feedback-and-support)

---

## 1. Your tasks

Tasks Command Center works with the checkbox lines of the [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) plugin in its emoji format. Nothing new to learn: a task stays one line in a note. The plugin understands a few optional parts of that line:

```markdown
- [ ] **A12 Send the offer for the interface** *(by end of week 50)* 🔗 [ERP-482](https://acme.atlassian.net/browse/ERP-482) 🔔 2026-12-10 09:00 👤 [[Jane Doe]] 👥 [[John Roe]] (assumed) #project/acme 🆔 a12 ⏫ ➕ 2026-12-04 📅 2026-12-11 ^a12
    - [x] Collect the prices
    - [ ] Ask legal for the terms
    - 2026-12-05 09:00 Sam: Jane asked for a second quote
    - 2026-12-06 14:00 ✏️ Vault (Sam): 📅 2026-12-10 → 2026-12-11
```

| Part | Meaning |
| --- | --- |
| `**A12 …**` | Number and title in bold. The number is optional; new tasks get the next one automatically (see [numbers](#numbers)). |
| `*(by end of week 50)*` | An informal deadline, kept as text. The word *by* is a setting. |
| `🔗 [ERP-482](…)` | A link to another tool, see [links](#16-links-to-other-tools). |
| `🔔 2026-12-10 09:00` | A [reminder](#9-reminders). |
| `👤 [[Jane Doe]]` | The owner: a link to a person note after the owner marker. A task without owner marker is yours. |
| `👥 [[John Roe]] (assumed)` | The contributors, if you work with [one owner](#6-owner-and-contributors). *(assumed)* marks a person who is not confirmed yet. |
| `#project/acme` | The project tag. One project tag per task. |
| `🆔 a12`, `⛔ a3` | [Dependencies](#10-dependencies), fields of Tasks: other tasks can wait for A12; a task with `⛔ a3` waits for A3. |
| `⏫ ➕ 📅 …` | Priority and dates, exactly as Tasks writes them. |
| `^a12` | The block ID, used to find the task again. |
| indented checkboxes | Sub-tasks: a [checklist](#11-templates-and-checklists); the card shows *☑ 1 of 2 done*. |
| indented lines | The [history](#7-the-history) of the task: comments, results, changes, time. |

All markers and words can be changed in the [settings](#23-settings). The parts stand in the order Tasks writes them itself, so a line stays unchanged when you edit it in the dialog of Tasks.

## 2. First steps

1. Install [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) (8.7 or later) and Tasks Command Center, and enable both.
2. Open **Settings → Tasks Command Center** and fill in the few settings that depend on your vault:
   - **Your person note**: the name of your own person note. Tasks without owner, with you as owner or with a word for everyone are *yours*.
   - **People folder**: where your person notes live (offered by ＋).
   - **Project tag prefix**: for example `#project/`.
   - **How project notes are found**: a property (default `type: project`), optionally only in a **projects folder**. Its subfolders become the groups of the list.
   - **How a project note names its tag**: a property (default `tasks_tag: project/acme`) or a line in the note, for example ``Tag for tasks: `#project/acme` ``, if you set the *Tag line marker* to `Tag for tasks`.
3. Decide whether a task has **one owner and contributors** or **several owners** (setting *Owners*, see [owner and contributors](#6-owner-and-contributors)).
4. Open the view with its ribbon icon or the command **Open Tasks Command Center**.
5. Connect your tools when you need them, in the order shown under **Settings → Integrations → Set up in this order**: Microsoft (To Do, Outlook calendar, mails) first, then Excel, Microsoft Lists and Google Calendar. Each page has a step-by-step assistant whose buttons open the right page and copy what you need (see [Microsoft To Do](#20-microsoft-to-do) and [Google Calendar](#google-calendar)). Jira, Azure DevOps and GitHub need no setup: put a [link](#16-links-to-other-tools) into a task.

### The start page of the settings

![The start page in the settings](images/settings.jpg)

The settings tab starts with an overview: the logo and the version, a button that opens the view, and links to this guide, to the release notes and to GitHub. Then come the highlights, each with an icon and a picture (click one to enlarge it), and all further features as tiles. Next are the integrations, each with its state here (*connected* or *not set up*). Three centered boxes close it: *Buy me a coffee*, *Ideas and problems* and *Thanks to Tasks*. Thin lines with a dot on each side separate all parts. The plugin shows its logo in the sidebar of the settings, and every setting area and heading has an icon. Below follow the connection to Tasks, the language and the settings, grouped into pages (see [Settings](#23-settings)).

#### Coffee, ideas and thanks

![The three boxes at the end of the start page](images/settings-support.jpg)

A coffee via PayPal (with a QR code), a bug report or an idea on GitHub, and links to Tasks, its documentation and its sponsoring: each in a box of its own.

## 3. The view

![The whole view with the list](images/view.jpg)

**Open Tasks Command Center** opens one tab with nine tabs of its own: **List, My day, Timeline, Kanban, Matrix, Projects, People, Heatmap, Hours**. The view remembers the last tab and the last zoom of *My day*. Under **Settings → View and cards → Tabs of the view** you put the tabs in your order (↑ ↓), hide the ones you do not need and give each tab a color: the open tab is filled with it, the others show it in a lighter shade.

![Tabs of the view: order, show and color](images/settings-tabs.jpg)

### The header

The buttons at the top right carry an icon and a word (on a narrow screen only the icon). **Settings → View and cards → Buttons in the header** sets their order and which ones you see:

![Buttons in the header: order and show](images/settings-head.jpg)

| Button | What it does |
| --- | --- |
| **New** | [Quick capture](#8-quick-capture): a new task in one line. |
| **Number** | Opens a task by its number, see [open by number](#open-a-task-by-its-number). |
| **Report** | The [status report](#22-status-report) of a project and week. |
| **Mails** | Flagged Outlook mails become tasks, see [mail to task](#12-mail-to-task). |
| **Template** | Tasks from a template, see [templates](#11-templates-and-checklists). |
| **Review** | The [weekly review](#13-weekly-review). |
| **Briefing** | The [morning briefing](#14-morning-briefing). |
| **To Do** | Syncs [Microsoft To Do](#20-microsoft-to-do) now. |
| **Settings** | Opens the settings of the plugin. |

### The filter row

![The filter row with the text search](images/filters.jpg)

All filters stand in one row above every tab, and all controls have the same size:

| Filter | What it does |
| --- | --- |
| **Views ▾** | [Saved views](#saved-views) and the presets of Tasks. |
| **Project** | One project or all projects. |
| **Search text …** | Tasks whose text contains what you type: a number, words, names. Case does not matter. It works in every tab; Enter applies at once, Esc clears the field. |
| **Only mine** | Only your tasks. |
| **Show done** | Done and cancelled tasks too (not in the list, which always shows open tasks). |
| **People** | Tasks of one of the chosen people, as owner or contributor. *me* means your tasks. |
| **Number** | Tasks with one of the chosen numbers, for example A7 and B12. Type to search; *Select all … shown* picks every match, for example all numbers starting with A. |
| **Priority** | One or more priorities. |
| **Date** | Due, scheduled, created or done date: **on** one day, **from–to** a range (open at either end), or a period that moves with the calendar: **overdue**, **today**, **this week**, **next 7 days**, **next week**, **this month**. |
| **Dependency** | **Blocked** (waits for an open task), **Blocks others**, **Not blocked**. |
| **Query** | Extra lines in the query language of Tasks, for example `path includes Meetings` or `preset my_preset`. They apply to every tab. |
| **Sort** | *By number* (default), due date, priority, created, scheduled or status, ascending or descending. The number is always the second criterion. The default is a setting. |
| **Select** | Selects tasks with a click, to change many at once (see below). |

People, numbers and priorities are checklists with a search field; the choice applies at once. A filter that is set is highlighted and gets its own **✕** to clear just that filter. **Reset filters** appears as soon as any filter is set and clears all of them.

In the list, the filters become lines of the Tasks queries (the text search becomes `description includes …`), so counts, sorting and the edit dialog of Tasks keep working; projects without a matching task are left out. Inside the view, the small search box *Filter by description* that Tasks puts on every query result is hidden: the text search of the filter row does the same for all blocks and all tabs at once. All tabs read the tasks through the search of Tasks itself (`queryTasks`, Tasks 8.7), so your global query of Tasks (for example excluded folders) applies everywhere.

### Saved views

![Saved views](images/views.jpg)

**Views ▾** at the start of the row saves the current state under a name: the tab, the zoom of My day, the project, *Only mine*, *Show done*, the sort order and all filters including the text search. The name is suggested from the filters, for example “Acme · John · overdue”. A click applies a saved view, the bin deletes it. Views with a period such as *overdue* or *this week* stay current. If you defined presets in the Tasks settings, they are listed too: a click applies `preset <name>` as the query. *Tasks query …* edits the extra query.

### Selecting many tasks

![Several tasks selected](images/bulk.jpg)

**Select** in the filter row (list, calendar, kanban and matrix): a click on a task selects it instead of opening it. The bar above shows how many are selected and changes all of them at once: status, due date (today, tomorrow, next Monday, in one week, a date of your choice, none), priority, add or remove a person, project, comment. *All shown* selects every task the tab shows. Each task gets its own history line; no result window opens for tasks completed this way.

## 4. The tabs

### List

![The list with cards](images/hl-list.png)

Your project dashboard. Every project note becomes a block, grouped by folder, split into **My tasks** and **Others’ tasks** and sorted by number (or the sort of the filter row). The number of tasks stands as a badge at the top right of each block. A new project note appears by itself; a project with a closed status disappears. At the end: tasks without project, and tasks with a project tag that has no project note.

With one owner, *My tasks* are the tasks you are responsible for; tasks you contribute to stand under *Others’ tasks*. The filter *People → me* finds both.

### My day

The calendar of your day, with four zoom levels: **Day, Week, Month** and **Agenda**. Next to your tasks it shows your events from Outlook or Google Calendar, once you signed in (see [Outlook and Google Calendar](#21-outlook-and-google-calendar)). **Events** shows or hides them, the reload button fetches them again. The command *Open my day* opens it at today. The tab draws at once; events that are not loaded yet follow a moment later (*Loading events …*), and the plugin loads today's and this week's events soon after Obsidian starts.

Your own events without attendees, for example time blocks, can be **dragged** to another time, made longer or shorter at their **lower edge** and **deleted** with a right click (after a question). Events with attendees only open in Outlook or Google, so that nobody gets an unexpected update.

#### Day

![The day with tasks and events](images/cal-day.jpg)

On the left, what the day holds: **Planned for the day** (tasks with a scheduled date ⏳ on that day), **Due on the day**, and for today also **Overdue** and **In progress**, followed by **Suggestions** (your tasks due within three days or with high priority). ☀ plans a task for the day, ✕ takes it off again, ✓ completes it.

On the right, the hours of the day (setting *Day starts at* / *Day ends at*) with your events. **Drag a task onto a time** to block it: the plugin creates an event of the length of a time block (setting, default 30 minutes) in Outlook, otherwise in Google Calendar, and plans the task for that day. Without a calendar the task is only planned for the day. Taking a task off the day asks whether its time block should be deleted as well. The history of the task gets a line `📆 Outlook: …`.

#### Week

![The week with time blocks](images/cal-week.jpg)

Seven days side by side with their hours and events. Drag a task onto a time for a time block, or onto the top row of a day to plan it for that day. Own events can be moved and resized here too, also from one day to another.

#### Month

![The month](images/calendar.jpg)

A month with your due and scheduled tasks, overdue ones in red, and your events. Drag a task to another day to reschedule it; click it to edit it.

#### Agenda

![The agenda](images/agenda.jpg)

What is overdue, today, tomorrow and on each of the next 7, 14 or 30 days, with your events of each day.

### Timeline

![The timeline with dependency arrows](images/timeline.jpg)

A bar per task from start, scheduled or created date to the due date, a diamond at the due date, and a red line from an overdue due date to today. **Arrows** connect a task with the tasks that wait for it ([dependencies](#10-dependencies)); an arrow turns red when the waiting task is planned to start before the other one is due.

- **‹ Today ›** moves the window; **Weeks / Months / Half year** changes the zoom.
- **Projects / People** groups the rows; **Without date** adds open tasks without any date, from their creation until today.
- Click a bar to edit the task; drag it to move its dates; drag its right edge to change only the due date. Cmd/Ctrl-click or a click on the name opens the note.

### Kanban

![The kanban board](images/kanban.jpg)

Columns by status (Todo, In progress, Done of the last 14 days, Cancelled) or by priority, optionally in lanes per project or person. Drag a card to another column to change its status or priority. Completing a task asks for an optional result.

### Matrix

![The Eisenhower matrix](images/matrix.jpg)

The Eisenhower matrix of your open tasks, in four quadrants: **Do now** (important and urgent), **Plan** (important, not urgent), **Delegate** (urgent, not important) and **Later or drop** (neither).

- **Important** means high or highest priority (setting *Medium priority counts as important* adds medium).
- **Urgent** means due within two days (setting *Urgent within days*) or planned for today.
- **Dragging** a task into another quadrant changes its priority or due date accordingly.

### Projects

![A tile per project](images/projects.jpg)

A tile per project, grouped like the list: open, overdue, in progress and done this week, the share done (*68 % done, 34 of 50*), a small chart of the open tasks over eight weeks with the change since last week, and the next due tasks. The **traffic light** turns red with three or more overdue tasks, or (from four open tasks) when more than a quarter is overdue; yellow when some are overdue; green otherwise. *Show list* opens the list with this project.

### People

![Workload per person and week](images/people.jpg)

The open tasks per person and week (4, 6, 8 or 12 weeks ahead; setting *Weeks in the tab People*), by due date or else scheduled date, plus *Later*, *No date* and the total. A click on a number shows these tasks; a click on a name opens the **follow-up** for that person:

- all open tasks of the person with their age, *overdue since* and *no news for n days*,
- **Copy as text** or **Copy as list with links**, ready for a mail or a chat,
- **Outlook draft**: a friendly mail with all open points lands in your Outlook drafts, addressed to the e-mail of the person note. Nothing is sent. Needs the permission *Mail.ReadWrite*.

### Heatmap

![The heatmap against the daily capacity](images/heatmap.jpg)

When is it busy? The due tasks per day for the coming weeks, measured against your **capacity** (setting *Capacity per day*, default 5 tasks): free, calm blue up to half the capacity, normal up to the capacity, then warmer, and **red when a day is overloaded**. Days with overdue tasks are dark red. The switch above shows **Due**, **Done** (green) or **Created** (purple) instead.

- **Today is selected** when you open the tab; if nothing is due today, the next day with tasks. The selected day lists its tasks below the map.
- **Drag a task** from that list onto another day of the map to move its due date.
- Above the map: overloaded days of the next four weeks, the free days of this week and the sum per week.

### Hours

![The hours tab](images/time.jpg)

The time you tracked: this week, this month, the last 30 days or all; per day, per project and per task, with the number of Pomodoros and the hours per working day. **Export month** writes an Excel file, see [time export](#time-export). (Until 1.3 this tab was called *Time*.)

## 5. Working with a task

### The card

![A task card with owner, contributors and history](images/card.jpg)

Every task shown by a query, a dashboard or the view is a card: the checkbox and the bold title in the first line, then one line each for the deadline text, the link, the reminder, the owner, the contributors, the checklist, the dependencies, priority, dates, the source and the history. Left of each part stands an icon or a word; overdue dates are red. Under **Settings → View and cards → Parts of a card** you decide per part whether the card shows it, whether an icon or a word stands before it, and which color it has (✕ goes back to the color of your theme).

![Parts of a card: show, icon or word, color](images/settings-parts.jpg)

| On the card | Click it to … |
| --- | --- |
| Checkbox | change the status (as set up in Tasks). When you complete a task yourself, a window asks for an optional result: *Save result*, *No result* or *Cancel* (which undoes the completion). |
| Title | rename the task: the cursor goes where you click. Enter saves, Esc cancels. Number, people and project stay as they are; the change gets a history line. |
| **✕** after a person | remove the person. The last owner becomes the placeholder for an unknown owner. |
| **＋** | add a person; the people of the project come first (person notes that link the project, attendees of its meetings, owners of its tasks). With one owner, ＋ asks whether the person becomes the owner or contributes. |
| Priority | cycle normal ➖ → medium 🔼 → high ⏫ → low 🔽 → normal. |
| 💬 | write a comment into the history. |
| ⏩ and ✏️ (Tasks) | postpone the task; open the [edit dialog](#the-edit-dialog). |
| **Source** | open the note at the task, in reading view, where tasks look the same and have the same buttons. |

### Quick menu

![The quick menu](images/menu.jpg)

**Right-click any task**: in the view, on dashboards, in query results, and on task lines in your notes, in Live Preview as well as in reading view. The menu offers:

- **Status** (Todo, In progress, Done, Cancelled) and **Priority**.
- **Due**: today, tomorrow, next Monday, in one week, remove.
- **Plan for today** (☀, sets the scheduled date to today).
- **Reminder …**: in an hour, today 15:00, tomorrow 9:00, on the due date 9:00, or remove (see [reminders](#9-reminders)).
- **Waits for …** and *No longer wait for …* (see [dependencies](#10-dependencies)).
- **Start Pomodoro** and **Start time tracking**.
- **Comment …**, **Assign person …** (with one owner also *Make owner …* and *Add contributor …*), **Change project …**, **Set link …**.
- **Create Outlook event …** and **Create Google Calendar event …** (with Google Meet; a hint while Google is not connected).
- **Send to To Do**: sends the task to Microsoft To Do, also a task of others you want to keep an eye on.
- **Open note**.

### The edit dialog

![The extended edit dialog of Tasks](images/edit.jpg)

The ✏️ button opens the edit dialog of Tasks. Tasks Command Center extends it so that everything is in one place:

- **Title**: only the title, next to the number of the task. Number, people, project, link, deadline and reminder have fields of their own, so the line keeps its format. The button `<>` (*Edit the whole line*) shows the full text of Tasks for anything else; Enter in the title applies the dialog.
- **Owner** (with one owner) or **Owners**: the people as chips with ✕, and *＋ Person …* to add one; without a person it says *you*.
- **Contributors** (with one owner): the same for the people after 👥.
- **“by …” (text)**: the informal deadline, for example *end of week 50*.
- **Reminder**: date and time, ✕ removes it.
- **Project** (a drop-down of your project notes) and **Link**.
- Below the dates: the **latest history** (the last five entries) and the actions of the quick menu as buttons: *Plan for today*, *Comment …*, *Create Outlook event …*, *Create Google Calendar event …*, *Send to To Do* (when you are signed in), *Start Pomodoro*, *Start time tracking*, *Open note*.

The fields change the text of the task; Tasks saves it with *Apply* as usual, and the change gets a history line. Dependencies are set in the dialog of Tasks itself (*Before this* / *After this*) or with the quick menu.

### Open a task by its number

![Open by number](images/jump.jpg)

The **Number** button in the view or the command *Open task by number*: type `K139`, a part of the number or words of the title, and press Enter to open the note at the task.

### In the editor

Right-click a task line in the editor: the quick menu above, plus *Change project …*, *Add comment …*, *Set link …* and *Create Outlook event …*. The same actions are [commands](#24-commands), so you can give them hotkeys.

## 6. Owner and contributors

The setting **Owners** decides how people stand in a task:

- **Several owners** (default, as before 1.4): all names after 👤 are owners, separated by commas: `👤 [[Jane Doe]], [[John Roe]]`.
- **One owner, others contribute**: exactly one person after 👤 is responsible, the people who contribute follow after 👥: `👤 [[Jane Doe]] 👥 [[John Roe]], [[Maria Lopez]]`.

With one owner, the card shows the owner in one line and, below it, the contributors with their own person icon 👥. Lines written before you switched may still carry several names after 👤: the first one counts as owner, the others as contributors, and when you change such a line by click, it is rewritten as `👤 first 👥 others`. ＋ asks whether a person becomes the owner or contributes; the former owner then contributes. Contributors count for the people filter, the workload, invitations and To Do (tasks you contribute to are synced as well), but not as owners: *My tasks* are the tasks you are responsible for.

Further rules for both modes:

- `(assumed)` after a name marks a person who is not confirmed yet.
- A word for everyone (setting, for example *all*) means the whole team; such tasks count as yours too.
- People without a person note stand in brackets: `[unclear]` for an unknown owner, `[Project lead]` for a role.
- A task without 👤 is yours.

## 7. The history

The history is the list of indented lines under a task, shown under the heading **History** on the card. Every line starts with a timestamp, and since 1.4 it also says **who** made the change (setting *Name in history lines*, on by default; your own name is the first name of your person note or the setting *Your name in the history*).

| Line | Written by |
| --- | --- |
| `2026-12-11 09:30 Sam: Called Jane, she agrees` | you, with 💬, the quick menu or the command *Add comment to task* |
| `2026-12-11 09:45 Result (Sam): Offer sent` | the result window when you complete a task |
| `2026-12-11 10:02 ✏️ Vault (Sam): Status Todo → In progress · Priority normal → high` | the plugin, for every change by click, in the quick menu or in the dialog of Tasks |
| `2026-12-11 10:05 📊 Excel (Jane Doe): Status Todo → Done` | the plugin, for changes taken over from the Excel file; the name is the person who saved the file last |
| `2026-12-11 10:06 📋 Lists (John Roe): 📅 12-15 → 12-18` | the plugin, for changes taken over from Microsoft Lists; the name is the editor of the item |
| `2026-12-11 ☑️ To Do (Sam): done` | the plugin, for changes taken over from Microsoft To Do |
| `2026-12-11 10:10 📆 Outlook: event on 2026-12-15 10:00 (30 min) created` | the plugin, when it creates, moves or deletes an Outlook event (`📆 Google` likewise) |
| `2026-12-11 10:12 📥 Mail: new from mail “Offer” by Jane Doe of 2026-12-10` | the plugin, for a task created from a flagged mail |
| `2026-12-11 08:00 ⏱ 25 min 🍅` | the timer, see [time tracking](#15-pomodoro-time-tracking-and-the-time-export) |

Names from Excel and Lists are matched to your person notes (file name, alias, “Last, First”, e-mail address); a name that matches you becomes your own name. Older lines without a name stay as they are.

Several changes to the same task within the *merge window* (2 minutes) update one line; changes that cancel each other out remove it again. A change reads *old → new*: `Status Todo → Done`, `Priority normal → high`, `📅 2026-12-10 → 2026-12-11`, `👤 + Jane Doe`, `👤 − John Roe`, `👥 + Maria Lopez`, `🔔 2026-12-12 09:00`, `⛔ waits for A3`, `Project Acme Rollout → Beta Migration`, `🔗 ERP-482`. History lines are never changed afterwards.

## 8. Quick capture

![Quick capture](images/capture.jpg)

The **New** button in the view or the command **Quick capture**. Type one line; the preview shows what will be saved.

| Type | For |
| --- | --- |
| `#acme` | the project (name or tag) |
| `@Jane`, `@"Jane Doe"` | the owner; without `@` the task is yours |
| `today`, `tomorrow`, `friday`, `15.12.`, `2026-12-15`, `week 51`, `in 3 days`, `next week`, `end of month` | the due date |
| `!` or *urgent*, *important* | high priority |
| a URL | the [link](#16-links-to-other-tools) |

Instead of `#…` you can choose the project in the list below the line; the list remembers your choice for next time. A `#project` you type counts for this task only: it takes over the list as soon as you type it, and when you delete it, your choice is back.

The task gets the next number of the project and goes into the project note under the heading for new tasks (default `## Tasks`). Without a project it goes into today’s daily note, with an optional number prefix.

## 9. Reminders

A reminder is a time in the task text: `🔔 2026-12-12 09:00`. Set it with the quick menu (*Reminder …*: in an hour, today 15:00, tomorrow 9:00, on the due date 9:00), in the [edit dialog](#the-edit-dialog) or with the command *Set a reminder for the task*.

- At that time Obsidian shows a notice with *Open* and *+1 hour*, and your computer shows a notification (setting *Notify in Obsidian*).
- For tasks synced to [Microsoft To Do](#20-microsoft-to-do), the reminder is set there too, so it reaches your phone. A reminder you set or change in To Do comes back into the task.
- Optional: *To Do reminder on the due date* gives your tasks without a reminder of their own a To Do reminder at that time of the due date.
- The card shows the reminder in its own line; a past reminder is dimmed. The [morning briefing](#14-morning-briefing) lists the reminders of the day.

An empty *Reminder marker* in the settings turns reminders off.

## 10. Dependencies

A task can wait for another one. Tasks keeps this in two fields: `🆔 a12` on the task others wait for, and `⛔ a12` on the waiting task.

- **Set**: quick menu → **Waits for …**, then type the number or a part of the title of the other task. The plugin gives the other task an ID if it has none (its number in lower case). *No longer wait for …* removes it again. The command *Task waits for another task* does the same in the editor. The history gets `⛔ waits for A12`.
- **See**: the card shows *waits for A12* or *blocks A14* with links to the other tasks; done ones are marked. The [timeline](#timeline) draws arrows.
- **Filter**: *Dependency* in the filter row shows tasks that are blocked, that block others, or that are not blocked.
- **Weekly review**: tasks you wait for come up under *Waiting for others*.

## 11. Templates and checklists

![Creating tasks from a template](images/templates.jpg)

Recurring work, for example a month-end closing or an onboarding, as a template: a note in the folder of task templates (setting *Folder of task templates*; keep it out of your task queries, for example with the global query of Tasks). Write the tasks as usual, with **relative dates** and **sub-tasks**:

```markdown
- [ ] Prepare the invoice run 📅 +3d
    - [ ] Check the hours
    - [ ] Export the time sheet ⏳ +1d
- [ ] Send the invoices 📅 +1w
```

**Template** in the view or the command *Create tasks from a template*: choose the template, the project (preselected when a project note is open) and the start date. Relative dates (`+3d` days, `+1w` weeks, `+1m` months) count from the start date. The tasks go into the project note under the heading for new tasks (without project: into today’s daily note), the top tasks get the next numbers of the project, and every task gets the history line *new from template “…”*.

**Sub-tasks** are a checklist: the card of the parent task shows *☑ 2 of 5 done* with a small progress bar. Setting *Number sub-tasks too* gives them numbers as well, so they become tasks of their own in all views.

## 12. Mail to task

Flag a mail in Outlook, and it can become a task: **Mails** in the view or the command *Turn flagged mails into tasks*.

- A dialog lists your flagged mails that are not tasks yet. Text, project and due date can be changed per mail; **Hide** never offers a mail again.
- **Create n tasks** creates numbered tasks with a link to the mail (`🔗 [Mail](…)`) and the history line `📥 Mail: new from mail “subject” by sender of date`.
- Optional: *Mark the mails as completed in Outlook* (also a setting) turns the flag into “completed”.

Needs the Microsoft sign-in with the permission **Mail.ReadWrite**. The [morning briefing](#14-morning-briefing) tells you when flagged mails are waiting.

## 13. Weekly review

![The weekly review](images/review.jpg)

Once a week, ten minutes, and nothing slips: **Review** in the view or the command *Start the weekly review*. The first time you choose the groups to go through:

| Group | What it contains |
| --- | --- |
| **Overdue** | your tasks past their due date |
| **Without owner** | tasks whose owner is unknown: who does it? |
| **Waiting for others** | tasks of others that are overdue or without news for 14 days |
| **Gone quiet** | your tasks without a history entry for 14 days (setting *Gone quiet after days*) |
| **Without date** | your tasks without due or scheduled date, older than a week |

Then one task after the other, with its latest history: complete it, drop it, move it (*+1 week* or *Due date …*), comment, change the person, or mark it **Fine as it is**, which keeps it out of the review for 14 days (unless it becomes overdue). *Skip* and *Back* move through the list. At the end a summary shows what you did. The [morning briefing](#14-morning-briefing) reminds you when the last review is more than a week ago.

## 14. Morning briefing

![The morning briefing](images/briefing.jpg)

Start the day with what matters: **Briefing** in the view or the command *Show the morning briefing*. With the setting *Morning briefing* it opens by itself at the first start of the day.

- a greeting and the numbers: overdue, due today, others’ tasks overdue,
- your **events today** (with a calendar connected),
- the **reminders** of the day,
- **worth a look**: the weekly review is due, flagged mails are waiting,
- **Open my day** opens the [calendar at today](#day).

## 15. Pomodoro, time tracking and the time export

### Pomodoro and stopwatch

![The timer in the status bar](images/timer.png)

Start a **Pomodoro** or the **stopwatch** for a task from the quick menu, the edit dialog or with the commands *Start Pomodoro for task* and *Start time tracking for task*. The timer runs in the status bar; click it to stop and save the time, to discard it or to open the task. A finished Pomodoro (25 minutes) writes `⏱ 25 min 🍅` into the history and starts a break (5 minutes, 15 after four Pomodoros), with a short chime. The stopwatch writes `⏱ … min` when you stop it. A running timer survives a restart of Obsidian. The [Hours](#hours) tab sums everything up.

### Time export

![Time export](images/timeexport.jpg)

**Export month** in the Hours tab or the command *Export tracked time of a month* writes an Excel file for timesheets and invoices: one row per day and one column per project with daily and monthly totals, every entry, and the hours per task. Choose the month and, if you like, one project. The file goes to your Downloads folder (setting *Folder for exports*; on mobile a folder in the vault).

## 16. Links to other tools

A task can carry one link to another tool, for example a Jira issue or an Azure DevOps work item: `🔗 [ERP-482](https://…)`. Paste only the address into the field **Link** of the edit dialog, use the command *Set link of task* or the quick menu: the label is filled in by itself for Jira (`ERP-482`), Azure DevOps (`DevOps 4711`) and GitHub (`GitHub #123`). The card shows the link on its own line.

## 17. Dashboards in your notes

The view is a tab of its own and not stored in a note. If you want the same in a note, use code blocks (commands *Insert dashboard*, *Insert timeline*, *Insert planner*):

````markdown
```tasks-command-center
```
````

The dashboard of the list: one block per project. Every line inside the code block is added to each query, for example `sort by due` or `hide backlink`.

````markdown
```tasks-command-center-planner
view: calendar
zoom: week
header: true
```
````

Options: `view` (list, calendar, timeline, kanban, matrix, projects, people, heatmap, time), `zoom` for the calendar (day, week, month, agenda; without zoom the month), `header` (true shows the header with its buttons and the tabs, for a full dashboard note), `mine`, `done`, `project`, `days` (7, 14, 30 for the agenda), `columns` (status, priority) and `lanes` (none, project, person) for the kanban board, `weeks` (4, 6, 8, 12) for the people tab. The former values `view: today` and `view: agenda` still work.

````markdown
```tasks-command-center-timeline
zoom: month
group: person
mine: true
```
````

Options: `zoom` (week, month, quarter), `group` (project, person), `mine`, `done`, `undated` (true or false) and `project` (one or more tags, comma-separated).

## 18. Excel for your team and your customer

One `.xlsx` per project, for people who do not use Obsidian. Put it into a folder that OneDrive or SharePoint shares with your team, and everyone works in the same file. Desktop only.

### Set up

![Excel settings](images/settings-excel.jpg)

*Settings → Excel*, the row of the project: enter the path of the file, optionally choose a logo with the image button. The upload button writes the file now; your first export is always started by you.

**Template**: *Settings → Excel → Excel template → Save template* (or the command *Excel: save an empty template*) saves an empty file in the format of the plugin to your folder for exports. Show it to your team, or let them fill it in: set it as the file of a project, and their rows become tasks. You can also download it: [English](https://github.com/eszeem/tasks-command-center/raw/main/docs/excel/tasks-command-center-template.xlsx), [German](https://github.com/eszeem/tasks-command-center/raw/main/docs/excel/tasks-command-center-vorlage.xlsx).

### The workbook

![The sheet Tasks of the workbook](images/excel.jpg)

| Sheet | Content |
| --- | --- |
| Overview | Logo, six key figures (open, overdue, due in 7 days, in progress, done in 30 days, average age) and six charts: status, open per person, new and done per week, open over time, priority, age |
| Tasks | An Excel table of all tasks of the project: dark blue headings for the columns your team may change, grey ones for the columns filled in automatically; the status as a coloured field, high priority in red, overdue dates in red, closed rows in grey; drop-down lists for status and priority, filters, a frozen header and empty rows for new items |
| Metrics | The formulas behind the charts, live in Excel |
| Info | How to work with the file |

A task that stands twice in your vault, for example in a copy of a note made by a sync conflict, goes into the file only once, and a notice names it. A column that is missing from an older copy of the file is not read as emptied, so nothing is removed from your tasks.

### The columns

| Column | Team may change | Content |
| --- | --- | --- |
| No. | – | the number of the task |
| Task | ✓ | the title |
| Owner | ✓ | the owner (with one owner exactly one person) |
| Contributors | ✓ | the people after 👥, separated by commas |
| Status | ✓ | Todo, In progress, Done, Cancelled |
| Priority | ✓ | drop-down |
| Due | ✓ | the due date |
| Deadline (text) | ✓ | the informal deadline |
| Checklist | – | progress of the sub-tasks, for example 2/5 |
| Link | ✓ | the link to another tool |
| Waits for | – | the tasks this one waits for |
| Blocks | – | the tasks that wait for this one |
| Meeting, Outlook | ✓ | optional, see below |
| Created | – | the created date |
| Last changed | – | the date of the latest change or history entry, without its content |
| Closed on | – | done or cancelled date |
| Source | – | the note the task lives in |
| Latest update | – | optional (setting, off by default): the newest history entry; readers would see your comments |
| Feedback | ✓ | a remark of the team, taken over as a history line |
| ID | – | the key of the row (hidden) |

New rows (without number) become tasks.

### How changes come back

The plugin checks the file every two minutes and when Obsidian starts.

- With **Take over changes from Excel and Lists automatically** every change goes straight into your notes, each with a history line `📊 Excel (Name): …` and the time the file was saved. The name is the person who saved the file last (from the file properties). If a task was changed in your notes as well, Excel wins.
- Without it, a notice asks you to review: a dialog lists every change, conflicts are marked ⚠, and only what you tick is taken over.
- Feedback becomes a history line `📊 Excel (Name): Feedback “…”`. A new row becomes a numbered task in the project note, under the heading for new tasks. Names are matched to person notes by file name, alias or a unique first name in the project; unknown names are written as `[Name]`, a row without owner gets the placeholder for an unknown owner.
- After that the file is written again. Only the columns above are read; layout changes and other sheets are not kept.

### Outlook events from Excel

With the columns *Meeting* and *Outlook* (setting; needs the [Microsoft sign-in](#20-microsoft-to-do)), readers of the file can ask for an event: “Yes” in *Outlook* creates an event in your calendar at the time in *Meeting*, for example `15.12.2026 10:00` or `15.12.2026 10:00-11:00`. Without a time the event is all day and shown as free; an empty *Meeting* takes the due date. The column then says “created”, and a new time in *Meeting* moves the event. Owners are only invited with the setting *Invite the owners to these events*.

### Protection

Setting *Protect what the team should not change* (on by default): the columns marked “–” above and the sheets Overview, Metrics and Info are locked with sheet protection without password. Everything the team may change stays open, also the empty rows below the table for new items; the filters of the table keep working.

### Safety

- The plugin never overwrites a file it did not create.
- While Excel on the same computer has the file open (Excel keeps a hidden file `~$name.xlsx` next to it), the plugin does not write: Excel would later save its older copy over it. Changes are taken over anyway, remembered, and the file is written as soon as Excel closes it. Readers who work in Excel online or on other computers do not block anything.
- Files are written atomically: first a temporary file, then a rename.
- With **Update the file automatically** the file is written again whenever tasks of the project change, but only if nobody changed it since the last export.

## 19. Microsoft Lists

An alternative to Excel for teams that work in Microsoft Teams or SharePoint: one list per project, synced **item by item** in both directions. There is no file to rewrite, so nothing waits for a file that is open somewhere, and SharePoint keeps a version history per item.

**Set up**: *Settings → Microsoft Lists*, the row of the project: the address of the SharePoint site (for example `https://contoso.sharepoint.com/sites/Projects`) and the name of the list. The list button creates the list with its columns (task, No., owner, contributors, status, priority, due, deadline, link, waits for, feedback, created, source, ID). Needs the Microsoft sign-in (see [To Do](#20-microsoft-to-do)) with the permissions **Sites.ReadWrite.All** and, for creating lists, **Sites.Manage.All**.

**How it syncs** (every few minutes, setting; command *Microsoft Lists: sync now*):

- Changes in the list (status, owner, contributors, priority, due date, deadline, link, title, feedback) come into your notes with a history line `📋 Lists (Name): …`, where the name is the person who changed the item; automatically or after your review (the same switch as for Excel). If a task was changed in both places, the list wins.
- New items of the team become numbered tasks in the project note; the item gets its number back. This needs a number prefix for the project; the number is saved before anything else, so an item never becomes two tasks.
- Changes in your notes go to the list. *Waits for* is filled by the plugin only. Only numbered tasks are synced, their block ID is the key. An item the team deletes is not created again; tasks that leave the project are removed from the list, never more than a third of it at once.
- The list must have been created by Tasks Command Center (column TccId); other lists are left alone. Lists works in the Microsoft 365 of your own sign-in; a list in the tenant of another company needs a sign-in there.

## 20. Microsoft To Do

Your own open tasks appear in Microsoft To Do, one list per project. Completed, due date, star and reminder come back into your notes (`☑️ To Do (Sam): done`); the title stays yours. Text you write in To Do below the line *Open in Obsidian* is kept.

### Set up the Microsoft sign-in

![The setup assistant for Microsoft](images/settings-todo.jpg)

Microsoft requires an app registration in your organization, once, about five minutes. The page **Settings → Microsoft To Do and Outlook** starts with an assistant; its buttons open the right page in Microsoft Entra and copy what you need:

1. **New registration** opens the registration in the [Entra admin center](https://entra.microsoft.com); **Copy the name** copies *Tasks Command Center*. Account type: your organization only (work account) or personal Microsoft accounts; no redirect URI.
2. Copy the **Application (client) ID** and the **Directory (tenant) ID** of the overview into the two fields below the assistant. From then on **Open the app** and the other buttons open your app directly.
3. **Open authentication** → turn on **Allow public client flows** and save.
4. **Open API permissions** → *Add a permission* → *Microsoft Graph* → *Delegated*. **Copy the permissions** copies all of them: **Tasks.ReadWrite** (To Do), **Calendars.ReadWrite** (calendar and Outlook events), **Mail.ReadWrite** (mail to task, follow-up and report drafts), **Sites.ReadWrite.All** and **Sites.Manage.All** (Microsoft Lists). Add the ones you need, then *Grant admin consent* if your organization requires it.
5. **Sign in**: the plugin copies the code and opens the Microsoft page; paste the code and confirm. With admin consent, permissions you add later work without a new sign-in; if **Check permissions** still shows ✗, use **Sign in again**.
6. **Check permissions** shows per feature whether it is ready (✓) or which permission is missing (✗).

Then choose a To Do list for each project.

### How the sync works

- **Before the first real sync** keep **Dry run** on: *To Do: sync now* shows the plan without changing anything. Existing To Do entries whose title starts with the task number are linked instead of created twice. **Tasks created from** limits the first sync to newer tasks; send older ones with *Send task to To Do*.
- **What is synced**: your own tasks; with one owner also the tasks you contribute to (their To Do note names the contributors). **Send to To Do** in the quick menu adds any numbered task, also one of others you want to follow; it stays synced.
- The sync runs every few minutes (setting) and after changes in your notes, both ways: the vault leads, and what you change in To Do (done, due date, star, reminder) comes back with a `☑️ To Do` history line.
- **Safety**: if a task is no longer yours or disappears from the vault, its To Do entry is completed. If **more than three** entries would be completed at once, for example after a changed setting, the plugin asks first. *Cancel* leaves them open in To Do and stops syncing them; as soon as the tasks belong to you again, they are linked again and To Do follows the vault.

The sign-in is stored in Obsidian’s secret storage on your device, not in your vault, and the sync only runs on devices where you signed in.

## 21. Outlook and Google Calendar

### Outlook

![The Outlook event dialog](images/outlook.jpg)

Right-click a task → **Create Outlook event …**: subject, date, all day or time and duration, reminder, Teams meeting, attendees (the owner and contributors with the e-mail address from their person note, plus more addresses; nobody is ticked, because Outlook sends the invitations at once) and a text with the task and its history. With attendees the text leaves out your history and the link into your vault (you can still edit it), and Outlook sends the invitations at once. Time blocks in your own calendar carry the link back to the task, but not your history. The history gets a line `📆 Outlook: event on … created, invited …`. Needs the Microsoft sign-in and the permission *Calendars.ReadWrite*, which also brings your events into [My day](#my-day). Readers of the Excel file can ask for events too, see [Excel](#outlook-events-from-excel).

### Google Calendar

Right-click a task → **Create Google Calendar event …**: the same dialog, with Google Meet instead of a Teams meeting. History line `📆 Google: …`. Once signed in, your Google events appear in the calendar too, and time blocks go to Google when Outlook is not connected.

**Setup (once, about five minutes, desktop)**: the page **Settings → Google Calendar** starts with an assistant whose buttons open each page of the Google Cloud console.

![The setup assistant for Google](images/settings-google.jpg)

1. **Create project**, for example *Tasks Command Center* (**Copy the name**).
2. **Open Calendar API** and enable the **Google Calendar API** in this project.
3. **Open Branding** (Google Auth Platform): app name, support mail and developer contact.
4. **Open Audience**: user type *Internal* (Google Workspace) or *External*. While the app is in *Testing*, add yourself as test user; Google then ends the sign-in after seven days. To publish it (*In production*), Google first wants a homepage and a privacy policy on the Branding page; at the sign-in Google then warns about an unverified app: continue via *Advanced*.
5. **Create client** of the type **Desktop app** and copy client ID and client secret right away: Google shows the secret only once (or download the JSON file).
6. Paste both into the fields below the assistant and click **Sign in**: your browser opens, you confirm, and Google sends the answer to a short-lived address on your own computer. While the plugin waits, a notice says so and offers *Cancel*. Then choose the calendar. Google Meet works without more setup.

The sign-in and the client secret are kept in Obsidian’s secret storage on your device, not in your vault.

## 22. Status report

![Status report](images/report.jpg)

The **Report** button in the view or the command *Status report*: choose a project (or all) and a week. The report lists what was **done**, what is **new**, what is **overdue**, what is **in progress** and what is **due next week**, each task with number, owner and date. A preview shows it before you create it:

- **Copy** puts it on the clipboard as formatted text, ready for a mail, a Teams chat or a document.
- **As a note** saves it in the folder for status reports.
- **As an Outlook draft** creates a draft in your Outlook (permission *Mail.ReadWrite*); nothing is sent.

## 23. Settings

![The settings as pages](images/settings-pages.jpg)

Below the start page the settings are grouped into pages. **People and projects** holds the groups People and owners and Projects. **View and cards** holds Dashboard and Appearance. **History** and **Planning, reminders and review** are pages of their own. **Time, capture and exports** holds Time tracking and quick capture and Exports and reports. Under **Integrations** the list **Set up in this order** says what to connect first and what each step opens; then each tool has a page with its state: **Microsoft To Do and Outlook**, **Excel**, **Microsoft Lists** and **Google Calendar**. Microsoft and Google start with a step-by-step assistant with buttons. The search of the Obsidian settings still finds every setting inside the pages.

Your settings live in `data.json` in the folder of the plugin. The plugin writes them through a temporary file that replaces `data.json` in one step, never as an empty file, and keeps a copy, `data.backup.json`. If something outside the plugin empties or breaks `data.json` while Obsidian runs, for example a cloud sync, the plugin writes its settings back at once and tells you so; at the next start it would take the copy.

<a id="numbers"></a>
**Numbers**: tasks created by quick capture, templates, mails or from Excel get the next number of their project. The prefix comes from a line of the project note such as ``Prefix for numbers: `A` `` (setting *Number prefix marker*). The plugin looks at all numbers in the vault and, if you set one, at a counter note with lines like `A 12`.

| Group | Setting | What it does |
| --- | --- | --- |
| — | Language | Language of the interface and of the history lines. |
| — | Connection to Tasks | Shows whether the connection works, with the result of the self-test; *Check now* tests again. |
| People and owners | Owners | *Several owners* or *One owner, others contribute*, see [owner and contributors](#6-owner-and-contributors). |
| | Owner marker | Marker before the owner, default 👤. Empty turns owners off. |
| | Marker for contributors | Default 👥. |
| | Your person note | Your own person note; such tasks count as yours. |
| | Words for everyone | Words that mean the whole team, for example *all*; such tasks count as yours too. |
| | Placeholder for an unknown owner | Written when the last person is removed. Default `[unclear]`. |
| | Suffix for assumed owners | For example *(assumed)* after a name. |
| | Link marker | Marker before a link to another tool, default 🔗. Empty turns links off. |
| | Reminder marker | Default 🔔. Empty turns reminders off. |
| | People folder | Person notes offered by ＋. Empty: all notes with `type: person`. |
| Projects | Project tag prefix | For example `#project/`. |
| | Projects folder | Only notes in this folder are projects; subfolders become the groups. |
| | Project property / value | How a project note is recognized, default `type: project`. |
| | Status property / closed values | Projects with one of these values are left out. |
| | Tag property / tag line marker | Where a project note names its tag. |
| Dashboard | Usage | How to insert a dashboard. |
| | Split into mine and others | Two blocks per project. |
| | Group order / project order | Comma-separated; the rest follows alphabetically. |
| | Sort order, descending | Default sort of the view and of dashboard blocks without a sort line of their own. |
| History | Log changes | Write `✏️ Vault` lines for changes by click or in the dialog. |
| | Ask for a result | The result window when you complete a task. |
| | Label of logged changes | Default `✏️ Vault`. |
| | Merge window in minutes | Default 2. |
| | Name in history lines | Who made a change, in every history line (on by default). |
| | Your name in the history | Empty: the first name of your person note. |
| | Date format, short date format, time format | Moment.js formats for the history. |
| | Word for informal deadlines | For example *by* in `*(by end of May)*`. |
| Appearance | Card layout | Every part of a task on its own line, buttons at the top right. |
| | Tabs of the view | Order of the tabs (↑ ↓), show or hide each tab, a color of its own. |
| | Buttons in the header | Order of the buttons at the top of the view (↑ ↓) and which ones you see. |
| | Parts of a card | Per part of the card: show or hide it, an icon or a word on the left, and a color of its own (✕: the color of the theme). |
| | Status styles | In progress as a half-filled box, cancelled grey and struck through. |
| | Hide project tags | In rendered tasks. |
| | Task count as badge | The number of tasks at the top right of a block. |
| Planning, reminders and review | Day starts at / Day ends at | Hours of the calendar in day and week; default 7 to 19. |
| | Length of a time block | Minutes of the event when you drag a task onto a time; default 30. |
| | Urgent within days | Matrix; default 2. |
| | Medium priority counts as important | Matrix; off by default. |
| | Capacity per day | Heatmap: from this many due tasks a day is overloaded; default 5. |
| | Weeks in the tab People | Default 6. |
| | Gone quiet after days | Weekly review; default 14. |
| | Morning briefing | Show it at the first start of the day. |
| | Notify in Obsidian | Notice and system notification for reminders. |
| | To Do reminder on the due date | A time (HH:mm) for To Do reminders of tasks without a reminder of their own. |
| | Folder of task templates | Where your templates live. |
| | Number sub-tasks too | Off: sub-tasks of a template are a checklist. |
| | Mark taken mails as completed | The flag in Outlook becomes “completed”. |
| | History label for mails | Default `📥 Mail`. |
| Time tracking and quick capture | Pomodoro, short break, long break, rounds | 25, 5, 15 minutes, long break after 4. |
| | Sound | A chime at the end of a phase. |
| | Number prefix without project | For tasks captured into the daily note. |
| Excel | Logo | Default logo of the overview sheet. |
| | Excel template | Saves an empty file in the format of the plugin to the folder for exports. |
| | Column “Latest update” | The newest history entry per task. Check that the readers may see your comments. |
| | Update the file automatically | Write the file again after tasks changed. |
| | Take over changes from Excel and Lists automatically | Without review. |
| | Columns “Meeting” and “Outlook” | Events from Excel. |
| | Invite the owners to these events | Outlook sends invitations at once. |
| | Label of changes from Excel | Default `📊 Excel`. |
| | Heading for new tasks | Where new rows go in the project note, default `## Tasks`. |
| | Number prefix marker, number counter file | See *Numbers* above. |
| | Protect what the team should not change | Sheet protection without password; on by default. |
| | One row per project | Path, logo, write now, take over now. |
| Integrations | Set up in this order | Which tool to connect first and what each one brings. |
| Microsoft To Do | Set up step by step | The assistant above: buttons to Entra, permissions to copy, sign-in, check of the permissions. |
| | Application (client) ID, tenant | From your app registration. |
| | Account | Sign in or out on this device. |
| | Dry run | Show the plan only. |
| | Tasks created from | Start date for the first sync. |
| | Check To Do every … minutes | Default 5. |
| | Label of changes from To Do | Default `☑️ To Do`. |
| | One row per project | The To Do list of the project. |
| Google Calendar | Set up step by step, client ID, client secret | The assistant with buttons to the Google Cloud console; client ID and secret of your OAuth client (Desktop app). |
| | Account, calendar | Sign in or out; the calendar for new events. |
| | Label of Google events | Default `📆 Google`. |
| Microsoft Lists | Check the lists every … minutes | Default 5. |
| | Label of changes from Lists | Default `📋 Lists`. |
| | One row per project | Site, list name, create the list, sync now. |
| Exports and reports | Folder for exports | Default: Downloads. |
| | Folder for status reports | A folder in the vault for reports saved as notes. |

## 24. Commands

| Command | |
| --- | --- |
| Open Tasks Command Center | the view |
| Open my day | the calendar at today |
| Open task by number | jump to K139 |
| Quick capture | a new task in one line |
| Status report | report of a project and week |
| Turn flagged mails into tasks | mail to task |
| Create tasks from a template | templates |
| Start the weekly review | the review |
| Show the morning briefing | the briefing |
| Export tracked time of a month | Excel file of the hours |
| Check connection to Tasks | the self-test |
| Insert dashboard / timeline / planner | a code block at the cursor |
| Change project of task | in the editor, on a task line |
| Add comment to task | in the editor |
| Set link of task | in the editor |
| Set a reminder for the task | in the editor |
| Task waits for another task | in the editor |
| Create Outlook event for task / Create Google Calendar event for task | in the editor |
| Start Pomodoro for task / Start time tracking for task | in the editor |
| Stop timer and save time | while a timer runs |
| Send task to To Do / To Do: sync now | Microsoft To Do |
| Excel: write project file / take over changes from the project file / check all project files / save an empty template | Excel |
| Microsoft Lists: sync now | Lists |

## 25. Privacy and network

No telemetry, no account, no server of the author. The network is only used for what you set up yourself:

- **Microsoft Graph** (graph.microsoft.com), once you sign in to Microsoft: To Do, your calendar and Outlook events, flagged mails, drafts, Microsoft Lists.
- **Google Calendar** (googleapis.com), once you sign in to Google.
- **GitHub** (raw.githubusercontent.com): the start page of the settings loads its highlight images from the repository of the plugin when you open it.

Sign-ins and the Google client secret are kept in Obsidian’s secret storage on your device, never in your vault. The tokens are sent only to Microsoft Graph and the Google Calendar API. Excel files and exports are written only where you choose. Everything else stays in your vault.

**Text from other people** (cells of the Excel file, items of Microsoft Lists, subjects and senders of mails, titles changed in To Do, the name of whoever saved a file) is written into your notes as plain text: Markdown signs are escaped, line breaks become spaces, so nothing in it can become inline code (for example Dataview’s `$=`), an embed, a link, a tag, HTML or a Templater command. Links from Excel and Lists are taken only as `http` or `https`; a link elsewhere cannot pose as a DevOps or Jira item. A file from outside is read only within limits (size, number of parts, closed tags), at most 50 new rows become tasks per round, and a row changes only a task of its own project. Invitations never contain your history or the link into your vault.

## 26. Questions and answers

**The settings say the connection to Tasks failed.** Tasks offers no public way to add controls to rendered tasks, so Tasks Command Center hooks into its rendering. After every start of Tasks the plugin tests this itself and tells you after an update whether everything still works (*Settings → Connection to Tasks → Check now*). The views keep working in any case. Please [report it](https://github.com/eszeem/tasks-command-center/issues/new?template=bug.yml).

**One owner or several owners?** One owner makes clear who is responsible and keeps *My tasks* short; contributors still see the task in their filter and in To Do. Several owners suit teams that share responsibility. You can switch at any time; existing lines are only rewritten when you change them.

**Excel or Microsoft Lists?** Excel suits customers and teams outside your organization: the file travels with OneDrive or SharePoint, no app registration is needed on their side, and it has the charts. Lists suits teams in your own Microsoft 365: item by item, version history, the Lists and Teams apps, no waiting for open files.

**Why does a history line from Excel show only one name, although several people changed the file?** Excel stores only the person who saved the file last. Microsoft Lists knows the editor of every item.

**Why can my team not type into some Excel columns?** They are calculated or managed by the plugin (No., Checklist, Waits for, Blocks, Created, Last changed, Closed on, Source, ID). Turn off *Protect what the team should not change* if you want them open.

**A notice says the Excel file is open in Excel.** Excel on this computer has the file open. Close it there, and the plugin writes it. Changes in it are taken over anyway.

**To Do asks whether it should complete several entries.** More than three of your tasks left the sync at once, usually after a changed setting (for example the owner mode or your person note). Check the names in the question: *Complete* if that is right, *Cancel* if not; nothing is lost either way.

**The Microsoft sign-in fails.** Check the app registration: *Allow public client flows* on, the permissions delegated (not application), the tenant ID correct, admin consent given if required.

**A notice says the settings file could not be read.** Restart Obsidian. Until then nothing is saved, so that your settings are not overwritten.

**Does it work on my phone?** The view, the filters, saved views, selecting, the cards, the history, quick capture, reminders in Obsidian, time tracking and the status report do. Excel and the Google sign-in need the desktop. To Do, Outlook and Lists sync only on devices where you signed in to Microsoft.

**Where is the view stored?** Nowhere: it is computed from your tasks when you open it. The last tab and zoom are remembered.

## 27. Feedback and support

Something not working, or an idea what is missing? Tell me on GitHub; every report and every wish helps to make Tasks Command Center better:

- **[Report a problem](https://github.com/eszeem/tasks-command-center/issues/new?template=bug.yml)**
- **[Suggest an idea](https://github.com/eszeem/tasks-command-center/issues/new?template=idea.yml)**

Tasks Command Center is free and will stay free. If it saves you time, a small thank-you via [PayPal](https://paypal.me/dome84) makes my day. And please consider [supporting Tasks](https://github.com/sponsors/claremacrae), the plugin this one is built on, by Clare Macrae, Ilyas Landikov and Martin Schenck.
