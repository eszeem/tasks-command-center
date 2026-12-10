# Tasks Command Center

A companion for the [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) plugin. It turns your Tasks into a project dashboard and adds owners, comments, a change history, one-click priority and a project picker. Your tasks stay ordinary checkbox lines in your notes, in the Tasks emoji format.

Built for people who track action items from many meetings and projects, for example consultants and project leads.

## Features

**Dashboard.** One code block shows the open tasks of every project, grouped by folder and split into *My tasks* and *Others’ tasks*. The blocks are ordinary Tasks queries, generated from your project notes: a new project note appears by itself, a closed one drops out. Tasks without a project, and tasks whose project has no active project note, are listed at the end, so nothing gets lost.

````markdown
```tasks-command-center
sort by description
show tree
hide tags
```
````

Every line inside the block is added to each generated query. Use the command **Insert dashboard** to add the block.

**Owners.** Owners follow a marker in the task text, for example `👤 [[Jane Doe]], [[John Roe]]`. In rendered tasks, `✕` removes a person and `＋` assigns one; the people of the project are suggested first. A task without owners counts as yours.

**History.** Changes you make by click or in the Tasks edit dialog are logged under the task, with timestamp and what changed:

```markdown
- [ ] **A12 Send the offer for the interface** 👤 [[Jane Doe]] #project/acme 🔼 ➕ 2026-12-04 📅 2026-12-11
    - 2026-12-10 14:02 ✏️ Vault: Priority normal → medium · 📅 12-04 → 12-11
    - 2026-12-10 14:05: Jane sends the draft on Monday
    - 2026-12-11 09:30 Result: Offer sent
```

Further changes within a short time update the same history line. `💬` adds a comment. When you complete a task, a small window asks for an optional result; *Cancel* takes the completion back.

**Priority by click.** A click on the priority cycles normal ➖ → medium 🔼 → high ⏫ → low 🔽 → normal.

**Project picker.** A dropdown in the Tasks edit dialog sets the project tag. In the editor, use the command **Change project of task** or the context menu of a task line.

**Look.** Optional card layout (each part of a task on its own line, buttons at the top right, labels for dates and priority), styles for the statuses in progress `[/]` and cancelled `[-]`, hidden project tags and the task count as a badge.

The interface is available in English and German.

## Requirements

- Obsidian 1.13.1 or later, desktop or mobile
- Tasks 8.7 or later, in the emoji format

## How projects are found

A note is a project note when

1. its property `type` is `project` (property and value are configurable), and
2. its status property is not one of the closed values, and
3. it names its tag, either in a property such as `tasks_tag: project/acme`, or in a line that contains a marker text and the tag in backticks, for example ``Tag for tasks: `#project/acme` ``.

If you set a projects folder, only notes in it count, and its subfolders become the groups of the dashboard. A project note named like its group (for example `Consulting/Consulting.md`) is shown last in that group, as the project for topics that span the group.

A task belongs to a project through the project tag, for example `#project/acme`. The prefix is configurable.

## Settings

| Section | Settings |
| --- | --- |
| People and owners | owner marker, your person note, words for everyone (such tasks count as yours), placeholder for an unknown owner, suffix for assumed owners, people folder |
| Projects | tag prefix, projects folder, project property and value, status property and closed values, tag property, tag line marker |
| Dashboard | split into mine and others, order of groups, order of projects |
| History | log changes, ask for a result, label of logged changes, merge window, date and time formats, word for informal deadlines such as `*(by end of May)*` |
| Appearance | card layout, status styles, hide project tags, task count as badge |

## How it works, and what to keep in mind

Tasks has no public interface for adding controls to rendered tasks. Tasks Command Center therefore hooks into the rendering of Tasks at runtime. It never changes the files of Tasks, but a future version of Tasks may change the parts it hooks into. The settings tab shows whether the connection works. If it fails, the dashboard still works; only the controls in rendered tasks are missing. It was tested with Tasks 8.7.0. The edit dialog falls back to the public API of Tasks.

The plugin changes a task line or its history only after an action of yours: a click, the edit dialog, a command or the context menu. It writes with `Vault.process`, so concurrent edits are not lost. When a line has changed in the meantime, nothing is written and you get a notice.

## Privacy

No network requests, no telemetry. Everything stays in your vault.

## Installation

- **Community plugins:** search for *Tasks Command Center* in Settings → Community plugins.
- **BRAT:** add `eszeem/tasks-command-center` in [BRAT](https://github.com/TfTHacker/obsidian42-brat).
- **Manually:** copy `main.js`, `manifest.json` and `styles.css` of the latest release to `<vault>/.obsidian/plugins/tasks-command-center/` and enable the plugin.

## Credits

Tasks is developed by Clare Macrae, Ilyas Landikov and Martin Schenck. This plugin is not affiliated with the Tasks project.

## License

[MIT](LICENSE)
