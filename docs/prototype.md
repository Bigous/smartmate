# SmartMate laboratory

**Status: working Windows laboratory; no production or three-client release.**
Core/hc and Herdr Desktop are the target. The temporary secondmate spawn limit
does not block implementation (D012). See the [execution report](execution-report.md).

For a new user, start with [the current installation guide](installation.md).
The commands below also record the earlier laboratory; private workstation
paths and historical observations are not prerequisites for your installation.

## Available behavior

The latest [Firstmate integration](firstmate.md) supplies official backlog and
task-state groups (Needs attention, In progress, Queued, Completed), with
guarded captain-hold replies and task details. This supersedes the earlier
Pending/All behavior described in the professional-layout baseline below.
Fleet polling is separate from hc identity polling and keeps unavailable/stale
source data explicit. Replies and new requests use explicit official Firstmate
actions; nothing is sent by opening a view.

- Native machine/workspace navigation and agent status groups. Original pixel
  artwork remains in source but is not shown by the current layout.
- Remote Firstmate metadata board with home/task/session verification, bounded
  polling, manual refresh, and stale-state guards.
- Open the selected remote folder or a loaded file/line in local VS Code.
- Small UTF-8 file editing with expected hashes, cooperating-writer locks,
  source backups, and rejection of observed concurrent changes.
- Git revision/status/diff summary and PR/check metadata through gh. Review
  drafts bind to the inspected commit; an advanced branch is refused.
- Task-bound Data/Artifacts records, a configured local DBX Desktop launcher,
  hash-checked artifact previews, configured runbooks and executor health.
- Explicit binary artifact publication/retrieval with SHA-256 and conflict
  preservation; native files remain separate from previews.
- Hash-recorded installation/update/removal that preserves unrelated files.

Actions share a compact custom title row with SmartMate, search, tabs and
platform window controls. The system titlebar is hidden, and empty header
regions support native dragging. Interactive controls stop drag propagation.
The sidebar uses native machine/workspace grouping, Git context and agents
grouped by status across workspaces; Settings and Add machine stay at the bottom.
The decorative harbor/large pixel sprites are no longer in the current layout.
Tasks groups are Needs attention, In progress, Queued and Completed. Sources
are scoped to the selected machine and explicitly configured Firstmate homes.

Tasks, Files, Editor, Changes, Review, Data and
Artifacts toggle focused right panels; VS Code is beside them. A small footer
replaces the old context header. See [UX review](ux-review.md) for viewport and
motion evidence. Drafts are cached privately across view reloads; clean Save/
Discard controls are disabled. Original motion/assets remain in the repository
but are not used by the current operational sidebar.

Files now uses smart-mate-files, an owned clone of Herdr 0.1.18's files module.
Right-click a file or folder for Copy Relative Path, Copy Full Path or Open in
VSCode. Relative
paths start at the displayed tree root, which can be a subfolder of a repository.
Full paths remain on the source host, without an SSH alias prefix. The popup
captures the clicked entry instead of using the focused terminal or preview;
Up/Down and Enter choose an action, and Escape dismisses it. Clipboard writes
use the client-native API without executing shell commands.

The board reads metadata and provides explicit Inbox/guarded hold actions.
It does not automatically spawn, approve or migrate Firstmate workers.
A process with no agent report is unknown, not idle.
The demonstration home is labeled **Validation fixture** and is fictional;
it is not a running Firstmate coordinator.

## Start the existing laboratory

From the repository root on this Windows workstation:

    .\scripts\Start-SmartMate.ps1

Or with an already prepared personal configuration:

    node scripts/lab.mjs open

The ignored config.local.json contains actual mappings and launchers. Staged
files are under .local/herdr-app-lab. The development-only sync command refreshes
owned laboratory copies from the checkout; use the conflict-aware installer
instead when preserving manual changes to installed copies.

The laboratory has its own connection to the observed bigous-dev default Core
and to a separate smartmate-validation remote session. The daily app's layout
and connections were not reconfigured. The fictional demo shell remains
available for manual testing.

## New installation

Start from [config.example.json](../config.example.json). Create an ignored
personal configuration without overwriting an existing one. Set the app home,
local session, SSH alias mapping, active Firstmate home and remote Core session.
Herdr machine names and SSH aliases can differ. Use an executable local VS Code
launcher; this Windows setup was exercised with the native Code.exe path.
Do not put credentials in configuration or layout props.

The configured client also needs Node 18+ for the detached launcher helper.
It starts the editor outside the timed Core exec call, so a first editor launch
is not terminated merely because its window remains open. A launch request
still requires host/folder verification; it is not an assertion of editor success.

The optional firstmateHomes array supplies additional explicitly configured
homes, including homes on the same machine alias. All homes / secondmates
shows their separate inventories; choosing a home updates source identity before
actions. Unmapped remote hosts still require explicit executor/SSH configuration.
See [task workspace extensions](task-workspace.md).

Install against a separate app home:

    node scripts/install.mjs install .local/team-lab config.local.json

The installer records owned-file hashes, permits repeat installation, refuses
local changes/name clashes, rolls back copy failures and preserves unrelated
files. The default daily Herdr home is refused. It does not install Herdr,
launch a window, add machines, change keys, or start remote workers. Read the
destination Herdr AGENTS.md before further customization.

An explicitly requested daily installation can use the --allow-daily option.
The default remains protected; the option does not bypass owned-file conflict
checks. Use a separate personal configuration without laboratory fixtures.
This workstation now has the owned package available in its daily app home;
the existing main layout, settings, keys and terminal selection were preserved.
Its private installation configuration is .local/daily-config.json.

To select it in that window, cycle layouts with its configured shortcut or run:

    herdr-app do layout.switch --name smart-mate

To return to the original layout:

    herdr-app do layout.switch --name main

Ensure HERDR_APP_HOME addresses the intended window when using CLI commands;
the laboratory and daily app are distinct instances.

Set HERDR_APP_HOME to the installed directory and HC_SESSION to an unused local
session before opening Herdr. With that same environment, select the layout
and connect the explicitly chosen executor/session:

    herdr-app do layout.switch --name smart-mate
    hc machine add YOUR_SSH_ALIAS --name YOUR_MACHINE_NAME --session YOUR_REMOTE_SESSION

An already running Core connection is distinct from a new isolated session.
Do not pass installation/update flags to change the executor as a side effect.

Switch away from the layout or close its lab window before removal:

    node scripts/install.mjs remove .local/team-lab

Removal first checks all owned hashes; modified copies are preserved. Generated
declarations and other unowned app state may remain.

## Editing and review

The editor supports existing UTF-8 files up to 256 KiB inside the selected Linux
worktree. Git internals, escape paths, binary data, stale hashes and saving after
worker selection changes are refused. Backups and local review drafts live in
the executor's .smartmate directory; keep it ignored in the product repository.

The lock serializes SmartMate writers. External editors do not share that lock:
hash/inode checks detect observed changes, but this is not a universal filesystem
compare-and-swap or collaborative merge engine. Compare conflicting drafts
explicitly; do not clear the expected hash to force a save.

Filename opening with Unicode and spaces was observed. Line arguments were
tested, but exact cursor position was not visually inspected because Windows
Computer Use's helper was unavailable. Review publication is not implemented.

## Data, artifacts and runbooks

A remote .smartmate/context.json can record schema_version 1, machine, worktree,
optional taskId, data and artifacts. Identity must match the selected task.
The pilot also has a personal-configuration record. Database evidence identifies
its execution host; a remote task does not imply DBX ran remotely.

The Data section displays context and can open a configured local DBX Desktop.
It does not execute SQL or alter MCP policy. Pilot queries/writes used DBX MCP
against a new fictional SQLite file. Real targets/tenants/policies remain
task-specific.

Artifact records distinguish native/preview paths and SHA-256 values.
Publication never replaces different existing bytes. Fetch refuses a mismatched
hash or a different local working copy. The transfer limit is 4 MiB per file:

    node scripts/artifacts.mjs publish MACHINE REMOTE_ROOT LOCAL_FILE RELATIVE_REMOTE_PATH
    node scripts/artifacts.mjs fetch MACHINE REMOTE_ROOT RELATIVE_REMOTE_PATH LOCAL_FILE SHA256

Only personal configuration defines runbook argv arrays under the bound
taskContext. Remote manifests cannot supply executable commands. Arguments are
passed separately, with the selected remote worktree as cwd. The demo command
is Git status; no SmartComex build/test commands were invented.

## Development checks

    npm test
    npm run build
    herdr-app check mods/smart-mate-context
    herdr-app check mods/smart-mate-chrome
    herdr-app check mods/smart-mate-board
    herdr-app check mods/smart-mate-fleet
    herdr-app check mods/smart-mate-tools

Node 18+ is required; there are no npm dependencies. Herdr confines imports to
each module directory. The build copies the owned canonical resolver in
src/context.js into the modules that need it. The sprite helpers and task
adapter likewise have canonical sources in src/sprites.js and
src/firstmate_snapshot.py. Edit canonical inputs and rebuild rather than
maintaining divergent copies.

The validate-* scripts require the private fictional fixture. Some intentionally
advance its Git history; they are not general commands for a product checkout.
Native module commands require a loaded/drawn panel. A minimized/unrendered
copy may not register its commands until shown again.
