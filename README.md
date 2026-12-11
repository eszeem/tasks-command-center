# Tasks Command Center

**Turn the [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) plugin into a command center for your projects and meetings.**

![Timeline of all open tasks with due dates](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/timeline.jpg)

Every meeting leaves action items behind, spread over dozens of notes. Who owns what? What is overdue in which project? What did I work on this week? Tasks Command Center answers these questions without a new task format. Your tasks stay plain checkbox lines in your notes, Tasks keeps doing the querying, and this plugin adds what project work needs:

| | |
| --- | --- |
| 🧭 **One view for everything** | List, timeline, calendar, agenda, kanban, heatmap and time statistics in one tab |
| 🔎 **Filters and saved views** | Project, people, number, priority, date (also *overdue*, *this week*) and any Tasks query; save a view and get it back with one click |
| ☑️ **Many tasks at once** | Select tasks and change status, due date, priority, people or project in one go |
| 👥 **Owners** | Assign and remove people with one click, the people of the project first |
| 🕓 **Automatic history** | Every change you make is written under the task: when, and what changed |
| ⏱ **Pomodoro, time tracking, time export** | A timer per task, statistics, and the hours of a month as Excel for timesheets |
| 📄 **Status report** | Done, new, overdue and next per project and week: copy it, save it, or as an Outlook draft |
| ⚡ **Quick menu and quick capture** | Right-click any task; capture a new one in a single line |
| 🔗 **Links to your tools** | A Jira issue or an Azure DevOps work item right in the task |
| 📊 **Excel per project** | A shared file for your team and customer, with charts and protected columns; their changes come back by themselves |
| 📋 **Microsoft Lists** | Or a shared list in SharePoint or Teams, synced item by item |
| ☑️ **Microsoft To Do** | Your own tasks in To Do; done, due date and star come back |
| 📆 **Outlook and Google Calendar** | Turn a task into a calendar entry, with attendees, text and reminder |

Desktop and mobile, English and German. No telemetry; the network is only used for the optional Microsoft features, and only with Microsoft.

📖 **[The guide](https://github.com/eszeem/tasks-command-center/blob/main/docs/guide.md)** explains every feature and setting, with screenshots.

---

## 🧭 The view

Open **Tasks Command Center** from the ribbon or the command palette. One tab, seven views, shared filters for project, people, number, priority and date, *Only mine* and *Show done*.

### List

Your project dashboard: every project note becomes a block, split into *My tasks* and *Others’ tasks*, grouped by folder. New project notes appear by themselves. Each task is a calm card with owners, its history, priority, dates and its source.

![List with cards, owners and history](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/list.jpg)

### Filters

All filters stand in one row: project, *Only mine*, *Show done*, people, number, priority, date (one day, a range, or *overdue*, *today*, *this week* …) and an optional Tasks query. People, numbers and priorities are checklists with a search field; pick as many as you like. The date filter works on the due, scheduled, created or done date, for one day or a range that may be open at either end. Every filter that is set gets its own ✕, and *Reset filters* clears them all. In the list the filters become lines of the Tasks queries, so counts, the edit dialog and everything else keep working; projects without matching tasks are left out.

![Filters for people, number, priority and date](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/filters.jpg)

**Views ▾** saves the tab, the project and all filters under a name, for example *Acme · John · overdue*, and brings them back with one click; presets you defined in Tasks are offered too. **Select** turns clicks into a selection: change status, due date, priority, people or project of many tasks at once, each with its own history line. **#** opens a task by its number.

![Several tasks selected](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/bulk.jpg)

### Timeline

Bars from start (or creation) to due date, a diamond on the due date, a red line for everything overdue, today in red. Zoom from weeks to half a year, group by project or person. **Drag a bar** to move its dates, drag its right edge to change the due date. *Without date* shows the rest as grey bars since creation.

### Calendar and agenda

A month calendar with your due and scheduled tasks; drag a task to another day to reschedule it. The agenda lists what is overdue, today, tomorrow and on each of the next 7, 14 or 30 days.

![Month calendar](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/calendar.jpg)

![Agenda](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/agenda.jpg)

### Kanban

Columns by status or by priority, lanes by project or person. Drag a card into another column to change its status or priority. Completing a task asks for an optional result.

![Kanban board](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/kanban.jpg)

### Heatmap

When is it busy? Due dates, completions or new tasks per day, like a contribution graph. Click a day to see its tasks.

![Heatmap of due dates](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/heatmap.jpg)

### Time

What did the week go into? Time tracked, Pomodoros, a bar per day, and the sums per project and per task.

![Time statistics](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/time.jpg)

Every view is also a code block for your notes: `tasks-command-center` (the list), `tasks-command-center-planner` with `view: calendar` and friends, and `tasks-command-center-timeline`.

## ⏱ Pomodoro and time tracking

Right-click a task → *Start Pomodoro* or *Start time tracking*. The timer runs in the status bar and survives a restart. When a Pomodoro ends you get a chime and a break (5 minutes, 15 after every fourth). The time goes into the history of the task:

```markdown
- [/] **A2 Draft the cut-over plan for the go-live weekend** #project/acme ⏫ 📅 2026-12-15
    - 2026-12-08 14:00 ⏱ 90 min
    - 2026-12-10 14:00 ⏱ 25 min 🍅
```

## ⚡ Quick menu and quick capture

**Quick menu.** Right-click any rendered task, in queries, the dashboard or the views: status, priority, *due today / tomorrow / next Monday / in a week*, Pomodoro, time tracking, comment, person, project, link, Outlook event, open note.

**Quick capture.** One line, everything in it:

```text
@John review the alert profiles on Friday #acme !
```

becomes a task for John in the project Acme, due next Friday, high priority, with the next number of the project (`A11`). Understood: `#project`, `@person` (owner), dates such as *today, tomorrow, Friday, 15.12., week 51, in 3 days, next week*, `!` for high priority, and a link. Without a project the task goes into today’s daily note.

## 👥 Owners and 🕓 history

Owners follow a marker in the task text: `👤 [[Jane Doe]], [[John Roe]]`. In rendered tasks `✕` removes a person and `＋` assigns one. A task without owners is yours. Every change you make in the interface becomes a history line:

```markdown
    - 2026-12-10 14:02 ✏️ Vault: Priority normal → high · 📅 12-04 → 12-11 · 👤 + Jane Doe
    - 2026-12-10 14:05: Jane sends the draft on Monday
    - 2026-12-11 09:30 Result: Offer sent
```

`💬` adds a comment; completing a task asks for an optional result. A click on the priority cycles normal → medium → high → low.

## 🔗 Links to other tools

```markdown
- [ ] **A4 Fix the mapping of plant codes** 🔗 [ERP-482](https://acme.atlassian.net/browse/ERP-482) 👤 [[John Roe]] #project/acme
```

Paste only the address into the field *Link* of the Tasks edit dialog: the label is filled in for Jira, Azure DevOps and GitHub.

## 📊 Excel for your team and your customer

One `.xlsx` per project, for example in a folder that OneDrive or SharePoint shares with your team:

- **Overview** with your logo, six key figures and six charts (status, open per person, new and done per week, open over time, priority, age).
- **Tasks** as an Excel table with drop-down lists, red overdue dates, filters and frozen headers.
- **Metrics** with the formulas behind the charts, live in Excel, and **Info** on how to work with the file.

Your team may change status, owner, priority, due date, deadline, link and feedback, and add new rows. The plugin notices the change as soon as the file is saved and takes it over, each change with a history line `📊 Excel: …`: automatically, or after you reviewed every difference in a preview (setting *Take over changes from Excel automatically*). New rows become numbered tasks; feedback becomes a comment. Done rows stay readable. It never overwrites a file it did not create, never writes while Excel on the same computer has the file open, and writes atomically. Desktop only.

**Outlook events from Excel.** With the columns *Meeting* and *Outlook*, readers of the file can ask for an event: “Yes” in *Outlook* creates it in your calendar at the time in *Meeting*, for example `15.12.2026 10:00` or `15.12.2026 10:00-11:00` (without a time: all day; empty: on the due date). The column then says “created”, and a new time moves the event. Optionally the owners are invited.

## 📋 Microsoft Lists

Prefer Microsoft Teams or SharePoint to a file? Give a project a list instead: every task is an item, changes go both ways item by item (`📋 Lists: …` in the history), new items of the team become numbered tasks. One click creates the list with all columns. Needs the permissions *Sites.ReadWrite.All* and *Sites.Manage.All*.

## 📄 Status report and ⏱ time export

Per project and week: what was done, what is new, what is overdue, what is in progress and what is due next week, as formatted text for a mail or a chat, as a note, or as a draft in Outlook. The time export writes the tracked hours of a month as Excel, per day and project, for timesheets and invoices.

![Status report](https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/report.jpg)

## ☑️ Microsoft To Do and 📆 Outlook and Google Calendar

Your own open tasks appear in Microsoft To Do, one list per project. Completed, due date and star come back into your notes (`☑️ To Do: done`), the title stays yours. Whatever you write in To Do below the line *Open in Obsidian* is kept. A dry run shows the plan before anything changes; existing entries whose title starts with the task number are linked instead of created twice.

Right-click a task → *Create Outlook event*: subject, date, time, duration, reminder, Teams meeting, attendees from the e-mail addresses in your person notes, and the task with its history as text. Events can also be asked for in the Excel file (see above). **Google Calendar** works the same way, with Google Meet; it needs a Google OAuth client of the type *Desktop app* (see the guide).

**Setup (once).** Microsoft requires an app registration; the settings tab walks you through it:

1. [Entra admin center](https://entra.microsoft.com) → *App registrations* → *New registration*, no redirect URI.
2. *Authentication*: turn on **Allow public client flows**.
3. *API permissions*: delegated Microsoft Graph **Tasks.ReadWrite** and **User.Read**; optional **Calendars.ReadWrite** (Outlook events), **Mail.ReadWrite** (report drafts), **Sites.ReadWrite.All** and **Sites.Manage.All** (Microsoft Lists).
4. Copy client ID and tenant ID into the settings, click **Sign in**, enter the code.

The token stays in Obsidian’s secret storage on your device, not in your vault.

## ⚙️ Settings

Everything that depends on your conventions is a setting: owner marker, your person note, words for everyone, placeholders, people folder, project tag prefix, projects folder and how project notes are found, order of groups and projects, history labels and date formats, the word for informal deadlines, card layout and status styles, Excel (path and logo per project, numbering, heading for new tasks, automatic takeover, the columns *Meeting* and *Outlook*, invitations, protection), Microsoft Lists (site and list per project, interval), Google Calendar (client, calendar), exports and reports (folders), To Do (lists per project, dry run, start date, interval), and Pomodoro (lengths, rounds, sound).

## Development

`npm run lint` checks the code with the official rules of Obsidian, `npm test` runs the tests of the pure functions (filters, dates, quick capture, Excel round trip, time export, status report, Lists fields). Both pass before every release.

## Requirements

- Obsidian 1.13.1 or later.
- [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) 8.7 or later, with the emoji format.

Tasks offers no public way to add controls to rendered tasks, so Tasks Command Center hooks into the rendering of Tasks at runtime. It never changes the files of Tasks. If a future version of Tasks changes the parts it hooks into, the settings tab shows that the connection failed; the views keep working.

## Installation

- **Community plugins:** search for *Tasks Command Center*.
- **BRAT:** add `eszeem/tasks-command-center` in [BRAT](https://github.com/TfTHacker/obsidian42-brat).
- **Manually:** copy `main.js`, `manifest.json` and `styles.css` of the latest release to `<vault>/.obsidian/plugins/tasks-command-center/`.

## ☕ Support

Tasks Command Center is free and will stay free. If it saves you time or simply makes your day a little easier, a small thank-you makes mine. Thank you for using it! ❤️

[![Buy me a coffee with PayPal](https://img.shields.io/badge/PayPal-Buy%20me%20a%20coffee-00457C?logo=paypal&logoColor=white)](https://paypal.me/dome84)

<img src="https://raw.githubusercontent.com/eszeem/tasks-command-center/main/docs/images/paypal-qr.png" alt="QR code for paypal.me/dome84" width="160">

## Credits

Huge thanks to **Clare Macrae, Ilyas Landikov and Martin Schenck** and all contributors of [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks). Tasks Command Center stands on their shoulders: the query language, the edit dialog, the date handling and the rendering are all theirs. If Tasks makes your work easier, please consider [supporting its development](https://github.com/sponsors/claremacrae) and read its excellent [documentation](https://publish.obsidian.md/tasks/). Some views were inspired by [TaskNotes](https://github.com/callumalpass/tasknotes).

Tasks Command Center is an independent companion and not affiliated with the Tasks project. The screenshots show a demo vault with made-up projects.

## License

[MIT](LICENSE)
