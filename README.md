# SmartMate

A compact Herdr workspace for Firstmate tasks, remote code and delivery evidence.
One title row combines terminal tabs and tools; native machine/workspace and
agent navigation stays on the left, with focused panels on the right.

**Beta · Windows UI validated with Herdr Desktop 0.1.18 / Core 0.1.22.**
macOS and Ubuntu client acceptance is pending. The project is used daily for
SmartComex.io development; hosts, projects and commands are personally configured.

![SmartMate fictional native demonstration](preview.png)

This is an actual Herdr capture with fictional projects, tasks and status reports.
It demonstrates the interface, not production work or AI execution.

## What you get

| Area | Available behavior |
| --- | --- |
| Tasks | Official Firstmate groups, scoped search/projects, dependencies, Inbox, guarded captain-hold replies, catch-up and history. |
| Attention | Current decisions and recently inspected failed checks/jobs; stale observations stay explicit. |
| Code | File-type icons and Git status in Files, separate staged and working tree diffs, explicit staging, Git-aware filename search and a conflict-aware small-file editor. |
| Updates | A toolbar button appears for newer published releases and opens a commit log and an explicit install action. |
| Review and delivery | Local revision-bound drafts, recorded PR/current checks, and new commits, check outcomes, and artifact changes since the last marked delivery review. |
| Data and artifacts | Task-bound DBX receipts, reports, native file paths and verified PNG/text previews. |
| Operations | Explicitly configured Core-owned runbooks and verified routes to existing application previews. |
| Daily navigation | Favorites/recent items, connection diagnostics, workspace view preferences, compact cards and task-list keyboard paths. |

Native Settings, Add machine and machine-grouped agent status remain available.
The layout has one owned controller. Grand Fleet is visual inspiration; it is
not a dependency and its code/assets are not bundled. Full VS Code opens against
the same remote worktree through Remote SSH; it is a separate application.

## Try it without connecting a server

Install Herdr Desktop/Core and Node 18+ first; Git is needed to clone the source.
There are no npm dependencies. Start in a new folder and leave personal config
out of Git. On Windows PowerShell:

```powershell
git clone https://github.com/Bigous/smartmate.git
cd smartmate
Copy-Item config.minimal.json config.local.json
node scripts/install.mjs install .local/herdr-preview config.local.json
$env:HERDR_APP_HOME = (Resolve-Path .local/herdr-preview).Path
$env:HC_SESSION = "smartmate-preview"
herdr-app
```

Dismiss Herdr's normal first-run welcome, then select SmartMate in the layout
picker, or run this in a shell with the same environment:

```text
herdr-app do layout.switch --name smart-mate
```

The minimal profile has no SSH mapping, Firstmate home, runbook or application
route. Empty task/tool states are expected. The installer does not download
external programs, add machines, start remote workers or alter the daily app.
Use a different app home/session if these preview names are already in use.

Follow [installation and remote setup](docs/installation.md) to connect your
existing environment, update/remove the layout and use macOS/Linux launch syntax.
[config.example.json](config.example.json) describes remote configuration; its
host/home values are placeholders and must be replaced with observed values.

## Main entry points

- **File preview** opens from a file click in **Files** or Ctrl-click on a
  recognized terminal reference (Cmd-click on macOS). Preview PNG, JPEG and
  WebP with zoom, CSV and TSV as searchable tables, Markdown with rendered
  tables and code blocks, and JSON as a collapsible tree or formatted source.
  Source and logs support cited lines. Select **Pin** and open another file to
  compare them side by side. **Open in VS Code** uses the existing Remote SSH
  configuration and keeps the cited line and column.
  Terminal references and Files open one native preview pane beside the
  terminal. Opening another file in the same tab keeps the split size. A
  recognized directory reference opens that folder in **Files**.
- **Compare with pinned** gives screenshots a draggable before/after divider
  with shared zoom and pan. CSV and TSV comparison matches rows by an explicit
  unique column and highlights added, removed, and changed rows.
- **PDF reports** open as paged previews with zoom. HTML reports open as
  sandboxed local copies in the browser. The **Artifacts** panel can load a
  contact sheet of verified task screenshots and open each at full size.
- **Tasks** and **Artifacts** appear when the active Git checkout is Firstmate.
  Use `firstmateRepositoryNames` in personal configuration for alternate
  repository names. General development tools stay available across projects.
- **Open in Windows** opens DOCX and XLSX in their associated apps. A local
  document opens directly. A remote document opens a local copy, and edits
  to that copy stay on the client.
- **Editor → Copy file reference** copies the loaded file's worktree-relative
  path and the line field for pasting into the Firstmate thread.
- **Delivery summary** opens individual file diffs against the reviewed
  baseline, or the observed HEAD when no baseline is available. It offers to
  resume the last reviewed file for that task after refreshing evidence.
  Task reports and attachments open in the existing Artifacts view.

- **Tasks** opens details beside the terminal, with worker, VS Code, PR, and
  artifact actions for the selected task. Collapse the panel to return space
  to the terminal. Split panes use the active theme's focus and border colors.
- **VS Code** opens the focused terminal's current folder in a local space,
  falling back to the space's configured folder when no terminal folder is
  available. For remote spaces it opens the verified worktree over SSH.
- **Tasks → Attention center / Favorites / Recent** for pending work and saved
  tasks/applications. **More…** contains history, connection diagnostics, view
  preferences and keyboard help.
- **Task details → Delivery summary** reads Git, PR/checks, validation,
  attachments and job evidence on demand. Missing or mismatched evidence never
  becomes a delivery verdict. Refreshing does not run tests or merge a PR.
- **Editor → Find files** searches tracked/nonignored worktree paths and opens
  results here or in VS Code. Existing unsaved drafts are preserved.
- **Files → right-click** offers Open, New File, New Folder and Delete before
  the existing path and VS Code commands. Right-click the Files header to
  create an entry in the displayed folder. Delete is permanent and asks for
  confirmation, with an additional warning when the folder contains entries.
- **Files → drop files or folders** from the system file manager onto a
  folder row to copy them without overwriting existing entries. Drop onto the
  Files header or empty space to copy into the displayed root. Folder copies
  include files and subfolders.
  Dropping onto a file copies into its containing folder. The highlight
  marks the destination. Remote Linux folders use OpenSSH SCP with the
  configured SSH alias or machine name. **Download…** copies an entry from
  a remote Files menu to a folder chosen on the client.
- **Artifacts** shares the task-resource viewer and supports held/completed
  tasks without a live worker. Native Craft sessions remain external.

See [productivity details](docs/productivity.md) and
[task workspace evidence](docs/task-workspace.md) for limits and tested scenarios.

## Validation and limits

The current baseline passed 42 Windows Node tests and targeted Debian WSL
Python tests. Native checks and fictional task/window scenarios were exercised;
physical keyboard coverage, Windows Snap, full accessibility and macOS/Ubuntu
clients remain pending. Builds are not proof of every end-to-end interaction.

Small-file editing supports UTF-8 files up to 256 KiB inside the verified Linux
worktree. Database queries, published reviews, merges and deployments remain
external workflows. New requests, hold answers and runbooks require explicit
actions and correctly configured targets. Server continuity across physical
client machines still needs acceptance testing.

## Source, attribution and contributions

Run `npm test` for dependency-free Node checks; `npm run build` regenerates
module-local copies from canonical inputs. Start with [AGENTS.md](AGENTS.md)
and [the handoff](docs/handoff.md) before changing the project. Repository content
and interface text are English.

**No project-wide license has been selected for SmartMate's own contributions.**
Included Herdr-derived Files code retains Apache-2.0 terms; native glyphs retain
the upstream Lucide/Feather ISC/MIT notices. See [third-party notices](THIRD_PARTY_NOTICES.md) and the
[license review](docs/license-review.md); public source availability is not a
claim that every file is under an open-source license.

The public repository includes the [gallery recipe](RECIPE.md), preview and
modules, and carries the `herdr-layout` discovery topic. Discovery was activated
on 2026-11-30; indexing and picture screening are handled by Herdr. Actual gallery
listing was not yet observed at activation. Documentation and publication
checks are in [the index](docs/README.md) and [gallery publication](docs/gallery.md).
