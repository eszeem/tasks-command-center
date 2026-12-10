# Tasks Command Center

**Turn the [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) plugin into a command center for your projects and meetings.**

Every meeting leaves action items behind, spread over dozens of notes. Who owns what? What changed since last week? What is overdue in which project? Tasks Command Center answers these questions without a new task format. Your tasks stay plain checkbox lines in your notes. Tasks keeps doing the querying, and this plugin adds what is missing for real project work:

- 🧭 **A dashboard that maintains itself.** One code block, every project, mine and others’, new projects appear automatically.
- 👥 **Owners.** Assign and remove people with one click. The people of the project are suggested first.
- 🕓 **An automatic change history.** Every change you make by click or in the Tasks dialog is written under the task: when, and what changed from what to what.
- 💬 **Comments and results.** Add a timestamped comment in one click, and record the result when you complete a task.
- ⚡ **One-click priority** and a **project picker** in the Tasks edit dialog.
- 🎨 **A calm card layout.** Each detail on its own line, in one text size, with clear labels, red overdue dates and task counts as badges.
- 📱 **Desktop and mobile**, interface in **English and German**.

Nothing leaves your vault: no account, no network, no telemetry.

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

The settings tab also shows whether the connection to Tasks works.

## Commands

| Command | What it does |
| --- | --- |
| Insert dashboard | Inserts the dashboard code block |
| Change project of task | Sets the project tag of the task lines at the cursor or in the selection |
| Add comment to task | Adds a timestamped comment below the task at the cursor |

## Requirements and compatibility

- Obsidian 1.13.1 or later, desktop and mobile.
- Tasks 8.7 or later, with the emoji format.

Tasks offers no public way to add controls to rendered tasks, so Tasks Command Center hooks into the rendering of Tasks at runtime. It never changes the files of Tasks. A future version of Tasks may change the parts it hooks into; the settings tab then shows that the connection failed. The dashboard keeps working in that case, only the controls in rendered tasks are missing. Tested with Tasks 8.7.0. The edit dialog falls back to the public API of Tasks.

## Planned

- Two-way sync of your own tasks with Microsoft To Do.
- Export of open tasks to Excel with fixed columns, and import of the changes made there, with a preview before anything is written.

## Installation

- **Community plugins:** search for *Tasks Command Center* in Settings → Community plugins.
- **BRAT:** add `eszeem/tasks-command-center` in [BRAT](https://github.com/TfTHacker/obsidian42-brat).
- **Manually:** copy `main.js`, `manifest.json` and `styles.css` of the latest release to `<vault>/.obsidian/plugins/tasks-command-center/` and enable the plugin.

## Credits

[Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) is developed by Clare Macrae, Ilyas Landikov and Martin Schenck. Tasks Command Center is an independent companion and not affiliated with the Tasks project.

## License

[MIT](LICENSE)
