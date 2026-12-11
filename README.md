# Tasks Command Center

**Turn the [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) plugin into a command center for your projects and meetings.**

Every meeting leaves action items behind, spread over dozens of notes. Who owns what? What changed since last week? What is overdue in which project? Tasks Command Center answers these questions without a new task format. Your tasks stay plain checkbox lines in your notes. Tasks keeps doing the querying, and this plugin adds what is missing for real project work:

- 🧭 **A dashboard that maintains itself.** One code block, every project, mine and others’, new projects appear automatically.
- 👥 **Owners.** Assign and remove people with one click. The people of the project are suggested first.
- 🕓 **An automatic change history.** Every change you make by click or in the Tasks dialog is written under the task: when, and what changed from what to what.
- 💬 **Comments and results.** Add a timestamped comment in one click, and record the result when you complete a task.
- ⚡ **One-click priority** and a **project picker** in the Tasks edit dialog.
- 🔗 **Links to your other tools**: a Jira issue or an Azure DevOps work item right in the task.
- 📊 **An Excel file per project** for your team and your customer: dashboard, six charts, drop-down lists. Changes made in Excel come back after you review them.
- ☑️ **Microsoft To Do sync** for your own tasks: done, due date and star travel both ways.
- 🎨 **A calm card layout.** Each detail on its own line, in one text size, with clear labels, red overdue dates and task counts as badges.
- 📱 **Desktop and mobile**, interface in **English and German**.

No telemetry. The plugin talks to the network only for the optional Microsoft To Do sync, and only to Microsoft.

---

## 🧭 The dashboard

Add one code block to any note, for example with the command **Insert dashboard**:

````markdown
```tasks-command-center
sort by description
show tree
hide tags
```
````

The plugin reads your project notes and builds a block of real Tasks queries for each project:

```
Consulting                       ← group: a subfolder of your projects folder
  Acme Rollout                   ← project note, as a link
    My tasks             12      ← tasks without owner, with you or with everyone as owner
    Others’ tasks         7      ← everything you are waiting for
  Beta Migration
    My tasks              3
    Others’ tasks         0
Unassigned
  No project              1      ← tasks without a project tag
  Other projects          0      ← tags without an active project note: nothing gets lost
```

- **Maintains itself.** A new project note appears by itself; a project marked as closed disappears. No more copying query blocks.
- **Your query, everywhere.** Every line inside the code block (`sort by`, `show tree`, `hide …`, filters) is added to each generated query.
- **Counts at a glance.** The number of tasks stands right next to the heading of each block.
- **Your order.** Groups and projects follow the order you set, the rest alphabetically. A project note named like its group (`Consulting/Consulting.md`) comes last as the project for topics that span the group.
- **Everything Tasks can do still works:** checkboxes, the edit dialog, postpone, the filter box of Tasks.

## 👥 Owners

Owners follow a marker in the task text:

```markdown
- [ ] **A12 Send the offer for the interface** 👤 [[Jane Doe]], [[John Roe]] #project/acme 📅 2026-12-11
```

In rendered tasks, `✕` after a name removes that person and `＋` assigns one. The picker lists the people of the project first: people whose note lists the project, attendees of the project’s meetings and owners of its other tasks. Type a name to search everyone. A task without owners counts as yours. Optional: a suffix for assumed owners such as `(assumed)`, and a placeholder for an unknown owner when the last person is removed.

## 🕓 The change history

Every change you make in the interface goes into the history of the task, as indented lines below it, newest last:

```markdown
- [x] **A12 Send the offer for the interface** 👤 [[Jane Doe]] #project/acme 🔼 ➕ 2026-12-04 📅 2026-12-11 ✅ 2026-12-11
    - 2026-12-10 14:02 ✏️ Vault: Priority normal → medium · 📅 12-04 → 12-11
    - 2026-12-10 14:05: Jane sends the draft on Monday
    - 2026-12-11 09:30 ✏️ Vault: Status Todo → Done
    - 2026-12-11 09:30 Result: Offer sent, decision expected in January
```

- **What is logged:** status, priority, due, scheduled and start date, owners added, removed, assumed or confirmed, project, an informal deadline such as `*(by end of May)*`, and the wording.
- **Where from:** clicks on checkbox, status menu, priority, owners and dates, the postpone button, the project picker and the Tasks edit dialog.
- **No clutter:** further changes to the same task within a short time update the same line, and changes that cancel each other out remove it.
- **Comments:** `💬` adds a timestamped comment. In the editor, use the context menu of a task line or the command **Add comment to task**.
- **Results:** when you complete a task, a small window asks for an optional result. *Cancel* takes the completion back.
- **Back to the source:** a click on the source of a task opens its note in reading view, right at the task.

The plugin only changes a line after an action of yours. It writes with `Vault.process`, so parallel edits are not lost; if the line has changed in the meantime, it writes nothing and tells you.

## ⚡ Priority and projects

- **Priority by click:** normal ➖ → medium 🔼 → high ⏫ → low 🔽 → normal.
- **Project picker:** a dropdown in the Tasks edit dialog sets the project tag. In the editor, use the command **Change project of task** or the context menu, also for several selected lines at once.

## 🎨 The card layout

Optional and on by default:

- The bold title on the first line, then one line each for informal deadline, owners, history, priority, dates and source.
- One text size for all details, or smaller details if you prefer.
- Labels such as *Priority*, *Due* and *Source*; priority *normal* is shown as well.
- Overdue dates in red, dates due today in orange.
- In progress `[/]` as a half-filled orange box, cancelled `[-]` grey and struck through.
- Project tags hidden in rendered tasks, the project is in the heading anyway.
- The task count of each query as a small badge.

## 🔗 Links to other tools

Many tasks have a twin in another tool: an issue in Jira, a work item in Azure DevOps, a ticket in GitHub. Put the link into the task, after an optional deadline and before the owners:

```markdown
- [ ] **A12 Fix the interface mapping** 🔗 [DevOps 4711](https://dev.azure.com/acme/_workitems/edit/4711) 👤 [[Jane Doe]] #project/acme
```

- Paste only the address into the field **Link** of the Tasks edit dialog, or use the command **Set link of task**. The label is filled in for you: `DevOps 4711`, `APS-42` for Jira, `GitHub #123` for GitHub.
- Rendered tasks show the link on its own line. Changes are logged in the history, and the link goes along into Excel and To Do.

## 📊 Excel for your team and your customer

Give every project its own Excel file, for example in a folder that OneDrive or SharePoint shares with your team. Set its path in the settings; the first export is always started by you (the upload button next to the project, or the command **Excel: write project file**).

The workbook has four sheets:

| Sheet | What is in it |
| --- | --- |
| **Overview** | Title, your logo, six key figures (open, overdue, due in 7 days, in progress, done in 30 days, average age) and six charts: status, open tasks per person, new and done per week, open tasks over time, priority, age of open tasks |
| **Tasks** | Every task of the project as an Excel table: No., Task, Owner, Status, Priority, Due, Deadline (text), Link, Created, Closed on, Source, optional Latest update, Feedback. Drop-down lists for status and priority, overdue dates in red, done rows struck through, filters and frozen headers |
| **Metrics** | The numbers behind the charts, as formulas: Excel keeps them up to date with every change |
| **Info** | How to work with the file |

**Back into your notes.** Your team may change status, owner, priority, due date, deadline, link and feedback, and add new rows. Tasks Command Center notices the change, shows every difference in a preview, and takes over only what you tick:

- Changed fields go into the task line, with a history line `📊 Excel: Status Todo → Done · 📅 new 24.12.` stamped with the time the file was saved.
- Feedback becomes a comment in the history.
- New rows become new tasks in the project note, under a heading you choose, with the next number (`K139`) if your project note names a number prefix.
- Names are matched to your person notes by name, alias or a unique first name; the preview tells you which names it could not match.
- If a field was also changed in your notes since the last export, the preview marks the conflict and leaves it unticked.

Then the file is written again. Your notes stay the source: layout changes, extra columns or extra sheets in the file are not kept. The plugin never overwrites a file it did not create, never writes while the file is open in Excel on the same computer, and writes atomically. Excel files are written on the desktop only.

## ☑️ Microsoft To Do

Your own open tasks appear in Microsoft To Do, one list per project. What you change in To Do comes back:

| In To Do | In your note |
| --- | --- |
| Completed | `[x]` with the completion date, history `☑️ To Do: done` |
| Due date set, changed or removed | `📅` follows, history `☑️ To Do: 📅 11.12. → 18.12.` |
| Star set or removed | ⏫ set or removed, history `☑️ To Do: Priority normal → high` |
| Title changed | only a history line, the wording of your note stays |

Your notes in the other direction: text, due date, priority (⏫ = star), done, and a note block with owners, deadline, link, history and an `obsidian://` link back to the task. Whatever you write in To Do below the line „Open in Obsidian“ stays untouched. If the same field changed on both sides, nothing is overwritten: the sync reports a conflict.

- Only your tasks: no owners, you as owner, or one of your words for everyone. Only tasks with a block ID (`^a12`) are synced.
- Start with the **dry run**: it shows what a sync would do, without changing anything.
- Existing To Do entries whose title starts with the task number are linked instead of created twice.
- A task you delete in To Do is not created again. A task that leaves your scope is completed in To Do.
- The sign-in token lives in Obsidian’s secret storage on this device, not in your vault. The sync runs only on devices where you signed in.

**Setup (once).** To Do needs an app registration in Microsoft Entra, because Microsoft does not allow access without one:

1. In the [Entra admin center](https://entra.microsoft.com), go to *App registrations* → *New registration*. Name it, for example, „Tasks Command Center“. Supported account types: your organization only (work account) or personal Microsoft accounts. No redirect URI.
2. Under *Authentication*, turn on **Allow public client flows**.
3. Under *API permissions*, add the delegated Microsoft Graph permissions **Tasks.ReadWrite** and **User.Read** (offline_access is added automatically).
4. Copy the *Application (client) ID* and your *Directory (tenant) ID* into the settings, then click **Sign in** and enter the code shown.
5. Choose a To Do list for each project.

## How projects are found

A note is a project note when

1. its property `type` is `project` (property and value are configurable),
2. its status property is not one of the closed values, and
3. it names its tag, either in a property such as `tasks_tag: project/acme`, or in a line with a marker text and the tag in backticks, for example ``Tag for tasks: `#project/acme` ``.

With a projects folder, only notes in it count, and its subfolders become the groups of the dashboard. A task belongs to a project through its project tag, for example `#project/acme`; the prefix is configurable.

## ⚙️ Settings

Everything that depends on your conventions is a setting.

| Setting | Default | What it does |
| --- | --- | --- |
| **Language** | Same as Obsidian | Language of the interface and of the history lines written into your notes (English or German) |
| ***People and owners*** | | |
| Owner marker | `👤` | Marker before the owners in the task text. Empty: owners off |
| Your person note | – | Tasks with you as owner count as yours |
| Words for everyone | – | Words after the marker that mean the whole team, for example `all`; such tasks count as yours |
| Placeholder for an unknown owner | `[unclear]` | Written when the last person is removed |
| Suffix for assumed owners | – | For example `(assumed)`; changes are logged as assumed or confirmed |
| People folder | – | Person notes offered by ＋. Empty: all notes with `type: person` |
| ***Projects*** | | |
| Project tag prefix | `#project/` | Prefix of the project tags |
| Projects folder | – | Only notes in it are projects; its subfolders become groups |
| Project property and value | `type` = `project` | Marks a project note |
| Status property and closed values | `status`: `closed, done, archived` | Closed projects are left out |
| Tag property | `tasks_tag` | Property of the project note that holds its tag |
| Tag line marker | – | Alternative: a line with this text and the tag in backticks |
| ***Dashboard*** | | |
| Split into mine and others | on | Two blocks per project |
| Group order | – | Comma-separated; other groups follow alphabetically |
| Project order | – | Comma-separated; other projects follow alphabetically |
| ***History*** | | |
| Log changes | on | Write a history line for changes made in the interface |
| Ask for a result | on | Window for an optional result when you complete a task |
| Label of logged changes | `✏️ Vault` | Written after the timestamp |
| Merge window in minutes | `2` | Changes within this time update the same line |
| Date format, short date format, time format | `YYYY-MM-DD`, `MM-DD`, `HH:mm` | Moment.js formats for timestamps and dates |
| Word for informal deadlines | – | For example `by` in `*(by end of May)*`; changes are logged |
| ***Appearance*** | | |
| Card layout | on | Each detail on its own line, buttons at the top right |
| Uniform text size | on | All details in the size of the task text. Off: smaller details |
| Status styles | on | Styles for in progress `[/]` and cancelled `[-]` |
| Hide project tags | on | Hides the project tag in rendered tasks |
| Task count as badge | on | Shows the count of a query as a badge |
| Link marker | `🔗` | Marks the link to another tool. Empty: field off |
| ***Excel*** | | |
| Logo | – | Image in your vault shown on the overview sheet |
| Column “Latest update” | off | Newest history entry per task; check who may read your comments |
| Update the file automatically | on | Writes the file again after changes, only if nobody changed it since the last export |
| Label of changes from Excel | `📊 Excel` | Written after the timestamp of history lines |
| Heading for new tasks | `## Tasks` | Where new rows from Excel go in the project note |
| Number prefix marker | – | Line of the project note with the prefix in backticks, for example ``Prefix for numbers: `K` `` |
| Number counter file | – | Note with lines `PREFIX NUMBER`; read and updated |
| Path per project | – | Where the Excel file of the project lives |
| ***Microsoft To Do*** | | |
| Application (client) ID, Tenant | –, `organizations` | Your app registration; tenant ID, domain, or `consumers` |
| Dry run | on | Show what would change, change nothing |
| Tasks created from | – | Only tasks created on or after this date go to To Do (plus linked ones) |
| Check To Do every … minutes | `5` | Changes in your notes go out after about 30 seconds |
| Label of changes from To Do | `☑️ To Do` | Written after the date of history lines |
| List per project | – | The To Do list of each project |

The settings tab also shows whether the connection to Tasks works.

## Commands

| Command | What it does |
| --- | --- |
| Insert dashboard | Inserts the dashboard code block |
| Change project of task | Sets the project tag of the task lines at the cursor or in the selection |
| Add comment to task | Adds a timestamped comment below the task at the cursor |
| Set link of task | Sets, changes or removes the link to another tool |
| Excel: write project file | Writes the Excel file of a project |
| Excel: take over changes from the project file | Opens the preview of the changes made in Excel |
| Excel: check all project files | Looks for changes in all project files now |
| To Do: sync now | Syncs now; in dry-run mode it shows the plan |
| Send task to To Do | Adds the task at the cursor to To Do, also if it is older than your start date |

## Requirements and compatibility

- Obsidian 1.13.1 or later, desktop and mobile.
- Tasks 8.7 or later, with the emoji format.

Tasks offers no public way to add controls to rendered tasks, so Tasks Command Center hooks into the rendering of Tasks at runtime. It never changes the files of Tasks. A future version of Tasks may change the parts it hooks into; the settings tab then shows that the connection failed. The dashboard keeps working in that case, only the controls in rendered tasks are missing. Tested with Tasks 8.7.0. The edit dialog falls back to the public API of Tasks.

## Planned

- A sample workbook to download, to see the Excel layout before you install the plugin.

## Installation

- **Community plugins:** search for *Tasks Command Center* in Settings → Community plugins.
- **BRAT:** add `eszeem/tasks-command-center` in [BRAT](https://github.com/TfTHacker/obsidian42-brat).
- **Manually:** copy `main.js`, `manifest.json` and `styles.css` of the latest release to `<vault>/.obsidian/plugins/tasks-command-center/` and enable the plugin.

## Credits

Huge thanks to **Clare Macrae, Ilyas Landikov and Martin Schenck** and all contributors of [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks). Tasks Command Center stands on their shoulders: the query language, the edit dialog, the date handling and the rendering are all theirs. If Tasks makes your work easier, please consider [supporting its development](https://github.com/sponsors/claremacrae) and read its excellent [documentation](https://publish.obsidian.md/tasks/).

Tasks Command Center is an independent companion and not affiliated with the Tasks project.

## License

[MIT](LICENSE)
