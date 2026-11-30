# Task workspace extensions

## Current increment

The user authorized five extensions, each with tests, a README update and a
separate local commit. Files > Open in VSCode was added as a sixth independent
increment while work was in progress. Existing workers were neither migrated
nor restarted. No production SQL or shared Craft document mutation was used.

## Homes and identity

All homes / secondmates shows the explicitly configured homes on the selected
executor. Multiple entries on one machine are supported. Each home keeps its
own snapshot cache, freshness and errors; polling is staggered. Selecting a task
switches home first. Task IDs are never global IDs: display keys include
machine/home/id and all actions retain that source binding. Additional hosts
require explicit Core/SSH mappings, not inferred routes.

The daily configuration retains its original PHX default and adds the observed
primary home. Both use hc; the primary Claude process uses its cwd/default home
without an explicit FM_HOME, while PHX has one. Actual snapshots returned 29
and 32 records during the test. Those numbers are observations, not invariants.

## History

History reads the official state/fleet-ledger.jsonl, including records for tasks
without a worker. The documented config/fleet-ledger presence flag was enabled
in both verified homes. This starts/extends recording; it does not recreate a
complete history from before activation. History lookup accepts an archived
task ID. Reads tolerate exact duplicate delivery and incomplete last lines,
ignore unknown event versions/types and disclose bounds/malformed data.
The last 2 MiB and at most 200 matching events are considered. Historical status
is never substituted for current worker state.

A transient lost-line result during flag setup was reconciled by read-back
before another write. Both flags were then verified; a live reader returned
three ledger events. No process restart or coordinator message was required.

## Reports, artifacts and data

The toolbar Artifacts tab and task details now use the same owned resource
renderer, reader, preview cache and revision checks. Artifacts keeps the
explicitly inspected task when opened from task details, otherwise associates
a freshly verified focused worker or presents a source-scoped task chooser.
Held/completed tasks remain selectable without a live worker. A terminal,
home, worktree or task-generation change cannot apply a late result elsewhere.
Task details and Artifacts use the same board instance and toolbar controller;
the former VS Code-only artifact renderer is retired. Saved legacy views are
routed to the unified viewer.

The task's own data directory supplies report.md/visual-review.md when present.
An identity-checked worktree .smartmate/context.json supplies native/preview
artifact pairs and whitelisted DBX receipt fields. Arbitrary commands from that
manifest are never executable. Files are confined, bounded and hash-verified;
changed revisions are refused. Native source and preview remain separate.
UTF-8 text and PNG previews are displayed inline. Other binary native formats
remain explicit host paths. PNG previews are limited to 512 KiB and 16 MP.

Verified PNG bytes are transferred in small chunks to an owned client cache,
with a second hash check and preservation of conflicting local bytes. Inline
preview cache helpers never modify the native file. No document ID is treated
as a portable saved artifact. Database receipts do not execute queries.

The live task read returned an associated report. Fixtures exercised a native
Craft source/PNG pair, DBX receipt filtering, path/symlink escapes, manifest
identity, changed hashes, a chunked Windows transfer and local-cache conflicts.

## Worktree runbooks

Only personal configuration supplies runbook argv arrays, exact machine/home/
worktree, optional task ID, cwd, timeout and recipe hash anchors. The task and
generation are freshly re-read; changed anchors require configuration review.
Commands do not come from remote attachment records. The real SmartComex repo
is a Go monorepo with no root go.mod: the configured test recipe runs in model,
compilation runs in app, and dependencies use -mod=readonly. AGENTS/README and
module anchors were inspected before configuring these profiles.

Core owns jobs through hc run --no-parent --outlive-parent --no-notify --rm in
the explicit existing session. No Herdr workspace labels are attached. Receipts
and bounded output live under home/state/smartmate-runs/task/job. Stable attempt
IDs prevent automatic duplicate launches; uncertain startup stays unknown.
Results can be listed/read after the originating RPC ends. The worker imposes
time/output limits and only stops its own child process group on exhaustion.

A local-detach prototype was terminated by Core and correctly reported unknown.
The final Core-owned Git diagnostic completed with exit 0 and was retrieved by
an independent RPC. Heavy Go tests/builds were configured but not executed while
the user's existing long validation was in progress. Fixtures exercised durable
replay, exact cwd, stale anchors, nonzero exit, missing executable and timeout.

## Application previews

Each preview now has its own checking/ready/error state and inline feedback.
Checking one does not erase another preview's proof. Open application uses a
fresh proof or automatically checks/rechecks before requesting the browser;
an expired check no longer produces a silent no-op. HTTP failures and browser
handoff errors remain visible on the affected card. Checking alone does not
open a browser. These callbacks are exercised with a fake opener/transport.

The unification/preview-button correction passed 33 Windows Node tests and
changed-module native checks. A lab frame showed the unified tab loading a
real associated report; the existing service identity and client HTTP 200 route
were re-read successfully. Browser handoff was verified through callback tests
with a fake opener, not by claiming an observed browser window. No coordinator
input or service restart was used.

Personal previewProfiles bind a task/worktree to an observed serviceRoot, port,
URL and accepted status codes. Check preview freshly verifies task identity,
the server's listening PID/cwd/start identity, then checks the client's HTTP
route. Only a matching short-lived proof enables Open application. Source/
generation changes or an expired proof require another check. URLs may not
contain credentials, queries or fragments. No arbitrary embedded browser is
claimed; the system opens the configured URL in the user's browser.

The daily task lab has two observed web listeners. One actual service identity
and the Windows VPN route returned HTTP 200 in live verification. The service
directory is the task-owned lab directory associated with its recorded worktree,
and is labeled as such; it is not another worker's checkout. No server was
started/stopped, no port/tunnel was guessed and no login was automated.

## Sources and acceptance

- src/tasks.js: canonical source/cache/board identity model.
- src/firstmate_history.py: bounded historical ledger reader.
- src/firstmate_resources.py: shared task guards and resource inventory/preview.
- src/firstmate_runbooks.py and src/firstmate_previews.py: build fragments combined
  with the shared guards into self-contained owned remote scripts.
- mods/smart-mate-board/cache-preview.mjs and probe-preview.mjs: client helpers.

Twenty-two Windows Node tests and 20 Debian WSL Python tests passed when the
upstream Inbox fixture was configured. Native module checks and live transport
reads ran too. Raw evidence is ignored under .local. Physical mouse/keyboard
acceptance of every new control, macOS/Ubuntu clients, two physical computers
and team account/home ownership remain open. Builds and native checks alone
do not establish those outcomes.
