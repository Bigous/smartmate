# SmartMate

A compact, task-centered Herdr workspace for persistent remote development.
Machine-grouped projects and agents stay on the left, terminals keep the center,
and task decisions, files, reviews, data receipts and artifacts share a focused
right panel. One title row contains tabs, tools and window controls.

![SmartMate](preview.png)

The screenshot is an unedited native Herdr frame from an isolated fictional
demonstration. Project names, Git files, tasks and status reports are synthetic;
no model, database or production service was called. The demo is not a running
Firstmate coordinator and is not evidence that every integration was exercised.

## What you see

- A 40-logical-pixel title row spans the window: sidebar toggle, SmartMate,
  workspace/agent search, terminal tabs, new terminal, Tasks, Files, Editor,
  Changes, Review, Data, Artifacts and VS Code. Minimize, maximize/restore and
  close are on the right where the platform needs them. There is no separate
  system title bar. Empty header regions drag the window.
- A left sidebar is 268 px by default, resizable from 200 to 480 px. Native
  Spaces groups workspaces by machine and retains Git/branch context. Native
  Agents groups activity across workspaces. A 69 px footer keeps Settings and
  Add machine accessible. The two lists share the remaining height.
- The center contains the active tab's actual terminal panes. It is not a
  transcript reconstruction or embedded VS Code.
- One optional right panel defaults to 344 px, with a 280–600 px resize range.
  Only the selected task/file/editor/review/data/artifact section is shown.
  The screenshot has Tasks open, with source, search/project filter, four task
  groups and decision cards. Inbox, catch-up, homes and history are secondary views.
- A 22 px context footer shows the selected remote target/worktree or explains
  why it cannot be used. Task freshness and empty states are explicit.
- Follow Herdr's semantic theme tokens: chrome for the header/sidebar, surface
  for task panels, background for inputs/terminals, foreground/muted/dim for
  text, and accent/working/blocked/done/idle for selection/status. Do not hardcode
  the screenshot's dark palette. UI labels are mostly 10–14 px; terminal font,
  size and zoom follow settings. The capture is 2304×1296 at zoom 1.05, with a
  285 px sidebar and 380 px inspector. Those are demo preferences, not requirements.

## How it behaves

- Selecting a workspace or agent uses Herdr's actual machine/tab/pane identity.
  The shipped navigation supplies working, blocked/needs-you, done and idle
  groups with native indicators. Unknown activity is not relabeled idle. An
  agent's activity does not prove its task passed tests or reached production.
  Native status indicators may animate; the former decorative harbor and large
  pixel sprites are not part of the current layout.
- Toolbar actions toggle the focused right panel; clicking its active action
  or close control hides it. On narrower windows labels become icons with
  tooltips, and opening a panel can collapse the sidebar. Explicit sidebar
  toggling overrides that behavior. The terminal retains the released space.
- Tasks reads the selected configured Firstmate home. Its Needs attention,
  In progress, Queued and Completed groups distinguish actionable holds from
  deferred/dependency/aged holds and recorded completions. Search matches title,
  ID, branch and project, including accents; the project dropdown filters exactly.
- An attention count/new-item dot stays in the toolbar. Opening Tasks marks
  current attention versions seen. Catch-up compares with an explicitly reviewed
  baseline, not a complete event history. History reads the optional durable ledger.
- All homes / secondmates keeps configured homes separate, even on one executor.
  Equal task IDs never merge. Opening a home's task switches source first.
- Task cards open details with current observation/provenance, dependencies,
  decisions, recorded PR and reports. Captain-hold responses open a dedicated
  answer page: write text, select Close question or Resume work, then use the
  fixed Send footer. Selection alone never sends. Re-reading keeps an unsent
  home/task-scoped draft but clears its outcome choice. Other decision events
  stay view-only. Replies use the official guarded Firstmate command.
- Inbox saves home-scoped drafts and sends only through its explicit button.
  Stable request IDs allow safe replay. Saved, announced, acknowledged and
  replied are distinct outcomes; uncertain decisions are never retried automatically.
- Files supports bounded folder expansion/read-only preview. Right-click a file
  or folder to copy its relative/full host path or Open in VSCode. These actions
  target the clicked entry, not whichever file was previously previewed.
- Editor supports small UTF-8 edits with draft retention, expected hashes,
  backups and conflict refusal. Changes uses an owned native Git view with
  separate index and working tree diffs, explicit staging, and index-only commits. Review
  prepares revision-bound local notes; it does not publish a GitHub review.
- Artifacts and task details use the same report/native/preview/data component.
  Artifacts preserves the inspected task, associates a fresh focused worker or
  offers a task chooser, including held/completed tasks. PNG/text previews are
  inline and hash-verified; native files remain separate. DBX receipts are
  recorded evidence, not automatic query execution. Data can launch a configured
  local DBX Desktop; it does not select a database or grant permissions.
- Explicitly configured worktree runbooks run as owned Core jobs with durable
  output/status. A vanished or uncertain helper is unknown, never successful.
  Application previews verify the configured task service and client route.
  Each card shows progress/errors independently. Open application checks or
  rechecks when needed, then requests the system browser. There is no embedded browser.
- VS Code opens on the client through the configured Remote SSH alias, against
  the same recorded worktree. Stale/disconnected/cross-home targets are refused.
  Use the existing layout switch shortcut (normally Ctrl+Shift+L); installation
  does not replace user keybindings. Native menu arrows/Enter/Escape retain
  their normal roles. Custom title controls stop drag propagation.

The board also offers Attention center and Favorites / Recent. More contains
connection diagnostics, view preferences, historical lookup and keyboard help.
Use native pane focus or the board's palette commands for task-list navigation.
Editor > Find files searches bounded Git inventory and revalidates a selected
result before reading it or requesting VS Code. Task > Delivery summary reads
Git, PR/checks, validation, attachments and job evidence explicitly; partial
failures remain visible. View restoration is client-local and never submits a
draft or selects a terminal automatically. See [productivity details](docs/productivity.md).

## Built from

Use the real files as one reference build. Rebuild owned module copies with
Node 18+ (`npm run build`); this repository has no npm dependencies.

- `layouts/smart-mate.json`: root column with title row, body row and two body
  columns. The sidebar composes shipped `spaces`, `agents` and only the footer
  role of `workspace-chrome`. The work column contains active terminals, the
  optional `panel` / `panel-body` stack and the context footer. `titlebar: none`,
  `traffic_lights: [12, 14]` and the title block's `window_drag: true` supply chrome.
- `smart-mate-chrome`: the only owned toolbar/panel controller. Files and Changes
  select their views; Editor/Review/Data select one tools instance. Tasks and
  Artifacts select the same board instance, distinguished by shared task-view
  state. Keep those logical tabs separate without adding a second controller.
- `smart-mate-context`: always-present verified context, detached local editor
  launch and independent light/full task polling. Closing Tasks must not stop it.
- `smart-mate-board`: task groups/details, source selection, Inbox, decisions,
  catch-up, history, unified resources and runbook/preview controls. Uses native
  Input/Editor states, retained outside render; bounded client preview helpers
  supply an owned local cache and HTTP route checks.
- `smart-mate-tools`: the complementary small-file editor, Git/review drafts,
  Data/DBX launcher and host health. The old artifact renderer is retired.
- Keep NOTICE.md, LICENSE-APACHE-2.0.txt and LICENSE-LUCIDE-FEATHER.txt with the
  Files/Chrome modules. [Third-party notices](THIRD_PARTY_NOTICES.md) distinguish
  upstream code/glyph terms from the undecided original-code license.
- `smart-mate-files`: an owned clone of Herdr 0.1.18 Files with clicked-entry
  context data. Preserve `cloned_from` attribution and never edit shipped Files.
- `smart-mate-file-menu`: relative/full path copy and argument-preserving local
  VS Code launch. `smart-mate-project-menu`: source-scoped project dropdown.
- `smart-mate-terminal-links`: handles Herdr-detected terminal file links,
  verifies the clicked remote worktree, and opens the shared file preview.
  Register it in the layout root's `link_handlers` list.
- `smart-mate-preview`: native window for formatted files and side-by-side
  pinned snapshots, opened by Files, terminal links and verified attachment
  previews. Its helper reads bounded files and caches verified binary copies
  under the client app home. Opening DOCX/XLSX invokes Windows Explorer only
  after the explicit button click.
- `smart-mate-fleet`: retained original asset/earlier-view source, unused in the
  current layout. Do not restore it or depend on Grand Fleet code/assets.
- Canonical inputs are `src/context.js`, `src/tasks.js`, `src/launch-code.mjs`,
  `src/sprites.js`, `src/firstmate_snapshot.py`, `src/firstmate_fleet.py`,
  `src/firstmate_actions.py`, `src/firstmate_history.py`, `src/firstmate_resources.py`,
  `src/firstmate_runbooks.py`, `src/firstmate_delivery.py` and `src/firstmate_previews.py`. Build creates
  self-contained module-local copies; Herdr refuses sibling-module imports.
- Native data uses `spaces`, `panes`, `terminals`, `machines`, `focused`, theme,
  window and shared state. Actions use supported `run`, overlays, `nextCommand`,
  `exec`, file reads and client clipboard/browser calls. Existing built-in search,
  terminal menus, Settings and Add machine remain individual Herdr integrations.
- Client programs: Node for detached Code launch/cache/probe helpers, configured
  VS Code/Remote SSH, optionally DBX Desktop. Executor programs: Python 3, Git,
  hc and the configured home's Firstmate scripts; optional gh for on-demand
  GitHub reads and only personally configured argv for runbooks. SSH/Core
  connections, Firstmate homes and application ports are explicit personal data.

For a minimal no-server first run, follow [installation](docs/installation.md)
and config.minimal.json.

For a safe remote installation, read the destination's AGENTS.md and any local
notes, copy `config.example.json` to a private file, and choose an unused app
home/session. Supply actual mappings only after inspecting the executor.

```text
node scripts/install.mjs install APP_HOME PERSONAL_CONFIG_JSON
```

The hash-recorded installer refuses local conflicts and preserves unrelated
files. It does not launch the app, install external programs, connect machines,
change keys or coordinate workers. Launch Herdr using the selected app home and
local HC_SESSION, then select `smart-mate`. Connecting the intended remote Core
session is a separate operator action. See [the laboratory guide](docs/prototype.md).

## Watch out

- These are trusted mods: they can execute client/remote programs, read task
  files beyond the mod folder, make configured network requests and write local
  drafts/caches or remote task evidence. Explicit Send/Run/answer actions can
  affect a coordinator or project. Read every file before installing; do not
  mistake the layout for a sandbox or grant database permissions through it.
- Herdr Desktop uses Core/hc; the classic Herdr TUI is a separate runtime. Do not
  migrate/restart existing workers while installing visuals. Do not assume a
  checkout is active FM_HOME, or depend on hc secondmate spawning being available.
- An unconfigured install still provides native navigation and empty task/tool
  states. It does not invent a host, home, worktree, tenant, port or launch command.
  The screenshot's demo-server alias is intentionally fictional; do not copy its
  private fixture configuration as a real SSH setup.
- Light identity reads run every 10 s with a 20 s freshness gate. Official
  fm-fleet-snapshot.v1 reads are separately bounded/staggered every 60 s; data
  becomes stale after 90 s or a failure. Snapshot reads may refresh upstream's
  observational remote-summary cache, but do not mutate the backlog. Missing
  capabilities show a fallback/error rather than reimplementing lifecycle policy.
- File edits are UTF-8, inside the selected Linux worktree, up to 256 KiB. Hash
  checks detect observed conflicts; external editors do not share a universal
  lock. Resources are bounded/hash-checked; inline text/PNG previews are at most
  512 KiB, with a 16 MP PNG limit. Other native formats are explicit host paths.
- Runbook recipes come only from personal configuration and have source-hash
  anchors. Core owns their helpers; local process detachment did not establish
  continuity in the real test. Never auto-retry an uncertain decision or replace
  an unavailable remote route with a local worker.
- PR checks describe the live PR revision. Missing/mismatched saved task heads
  must stay visible. No published review, merge, deployment or SQL result should
  be inferred from idle/done activity or the screenshot's fictional tasks.
- Tested GUI: Windows with Herdr Desktop 0.1.18 and Core 0.1.22. Server/helper
  tests also used Debian/WSL. macOS/Ubuntu client acceptance, all manual keyboard
  cases and Windows Snap behavior remain unverified; reserve macOS traffic lights
  and validate platform chrome instead of claiming parity from unit checks.
- Preserve the user's original layout/settings/keys, secrets and live documents.
  Keep private configuration, raw receipts, IDs and screenshots out of Git.
  Do not choose a license or install all reference layouts as a side effect.

## Done when

- `npm test` passes and the installer can repeat/install/remove an isolated home
  while refusing changed owned files and preserving unrelated files.
- Each active owned module passes `herdr-app check`; the selected real window
  renders without errors. Those checks alone do not prove all interaction.
- Machines, Git context, agent status groups, Settings/Add machine and terminal
  input remain available. Header clicks do not drag, empty header space does,
  and the original layout is still selectable without ending workers.
- Task search, counts, source/home selection and artifact selection remain
  scoped. Same IDs in different homes and late responses cannot cross targets.
- Fixtures exercise editor conflicts, decision mode vs Send, exact Inbox replay,
  closed/released holds, stale tokens and unknown outcomes without touching live tasks.
- The unified artifact viewer displays a task-bound report and verifies a text/
  PNG preview. A changed hash/path/manifest is refused, and choosing a held task
  works without an active worker.
- An owned Core runbook job survives its starting RPC and exposes its real exit
  status/output. Preview cards show independent feedback and check the client
  route before browser handoff. Physical browser/form acceptance is recorded
  separately rather than inferred from fake-opener tests.
- A public screenshot contains only intentionally fictional data, no overlays,
  personal paths, host addresses, real conversations or credentials. The current
  preview is a native captured frame, not generated artwork or a redesigned mockup.
