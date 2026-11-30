# Firstmate task board integration

## Available behavior

The next five task-workspace extensions and Files menu action are described in
[Task workspace extensions](task-workspace.md). They supersede the earlier
local-home-only, history-unavailable and unconfigured-runbook limitations below.

All homes / secondmates combines explicitly configured homes on the selected
machine using separate cached snapshots and staggered polling. Same-machine
entries in firstmateHomes are supported. Labels, freshness and counts remain
per home; equal task IDs use namespaced view keys. Opening a home/task updates
the active-home selection before any action or worker identity read. Additional
remote homes require explicit executor mappings; unreadable sources are never
silently replaced. The daily primary and PHX homes were discovered live and
configured without changing their processes or previous default selection.

All six workflow follow-ups are implemented: task search/projects, attention
badges, durable Inbox, catch-up baselines, captain-hold answers and on-demand
PR/validation evidence. Each increment has tests, a README update and its own
local commit. Source identity remains machine plus home.

Tasks combines the configured home's official backlog with its current task
observations and the existing independently verified hc terminal identities.
Four filters replace the earlier Pending/All approximation:

| Group | Meaning |
| --- | --- |
| Needs attention | Actionable captain holds, open decisions, blocked/failed work, unavailable worker evidence, or a completion/current-state contradiction. |
| In progress | Current working/parked/paused observations, or a verified Core worker when the official task state is unknown. |
| Queued | Queued work and holds classified by Firstmate as dependency-blocked, dated or aged. |
| Completed | Backlog records marked done or a worker's reported done state. Delivery, merge and deployment remain separate evidence. |

Click a card for title/ID, current state and provenance, separate Core activity,
recorded context, hold reason/date, open decision keys/questions, dependencies,
project, branch, worktree, PR revision and report path when present. Dependency
links navigate within the included inventory. Missing dependencies stay visible
but disabled. Copy ID/report path and open a recorded HTTPS PR are user-invoked
client actions. Focus worker requires a fresh verified matching
home/session/worktree/generation.

Formal captain holds can now be answered through the official command after a
fresh question preview. Choose explicitly whether to close the question or
release the hold to resume work. Changed lifecycle/question tokens are refused,
and no uncertain outcome is retried automatically. Other worker decision events
remain view-only. This preflight check precedes the upstream command's own lock;
it is not a new atomic compare-and-swap contract with all external writers.

The response opens its own panel page. Close question / Resume work are visibly
marked outcome selectors, not submit buttons. A fixed footer shows the selected
effect and the separate Send action; sending requires both nonblank text and an
explicit outcome. Drafts persist per machine/home/task and survive a question
re-read; each re-read clears the outcome choice. A confirmed answer clears its
draft. Callback regression tests use a fake coordinator, while native lab frames
verify both selector states with an empty answer and no real submission.
Inbox captures requests with stable idempotency IDs and durable receipts.
Catch-up compares observations to an explicitly reviewed local baseline.
Ledger history and configured-home consolidation are now in the task workspace
extensions. Automatic expansion to unmapped remote homes remains future work. Worker spawning,
closing and restart are not performed by these controls.
The upstream snapshot may collect secondmate summaries; this UI renders only
the selected home's own backlog/tasks and discloses registered-home counts.

## Sources and transport

src/tasks.js is the canonical pure model, built into module-local copies.
src/firstmate_actions.py is built into board/actions.py. Explicit actions are
independent of polling. Inbox drafts and attempt IDs persist locally per source;
official --request-id provides replay safety. Saved-but-unannounced remains
distinct from acknowledgement/replies. No model-backed ask/say path is used.
An uncertain note retry preserves the request ID and exact text.

Attention counts cover the whole fresh source, independent of search. Opening
Tasks acknowledges its attention versions; stale data shows ?. Catch-up starts
on first observation and advances only with Mark reviewed. It is an observation
comparison, not a complete event log; limited inventories suppress removal claims.

Answers require a fresh live preview token over task ID, lifecycle identity,
title and exact question. Choose close or release explicitly. The adapter
rechecks the token before invoking the official guarded command and verifies
the hold is no longer open. This check is not atomic with every external writer.
Uncertain outcomes are not retried automatically. Legacy lifecycle identities
with only an answer count are supported and bound to the displayed question.
Official away-posture restrictions remain authoritative.

PR reads re-read the task/generation/recorded URL/head before gh pr view. GitHub
is accepted by default; enterprise hosts require config/github-hosts. Live and
saved task revisions stay separate. Checks distinguish passed, failed, pending
and unknown, disclosing limits above 100. No checks means unknown; no saved head
means checks cannot be attributed to a task revision. Only read commands run;
no review publication or merge is implemented here.

The active home must match the selected machine. Local/unconfigured machines
show an empty state. The always-present footer owns two independent loops:

- `src/firstmate_snapshot.py`: lightweight hc identity/activity reads every
  10 seconds, with the existing 20-second freshness gate.
- `src/firstmate_fleet.py`: runs the installed home's
  `bin/fm-fleet-snapshot.sh --json` every 60 seconds or on manual refresh.
  Schema `fm-fleet-snapshot.v1` and returned home must match. Data becomes stale
  after 90 seconds or a failed refresh. Only same-home cached results remain
  visible, with a warning. Older/fixture homes without the official command
  retain a labeled metadata-only fallback.

Full reads do not block hc identity reads or editor launching. In-flight results
stay in source-keyed caches and never replace a different selected home.
The full command has an 18-second process-group budget and 4 MiB raw-output
limit on the executor. Only this reader's process group is terminated on budget
exhaustion. Main rows/tasks are capped at 500 each with truncation disclosure.
Hold/decision text is capped at 8,000 characters and context at 4,000. The
projection drops action commands, terminal captures and unrelated fields before
transfer. Unsupported shapes fail closed.

The upstream snapshot may refresh its parent-side remote-summary cache. It does
not mutate the backlog or coordinate workers. `FM_HOME` and root/data/state/
config/projects paths are pinned to the configured home. Forge fallback is
disabled with `FM_CREW_STATE_NO_FORGE=1`. Current state comes from the official
reader, never the last log line or prose interpretation. Core activity remains
a separate observation and does not rewrite an unknown official task state.

## Evidence — 2026-11-30

The six follow-ups passed 18 Windows Node tests and nine Python tests on Debian
WSL with SMARTMATE_FIRSTMATE_SOURCE pointing to the research checkout. Tests
cover project/Unicode search, scoped badges, baseline comparisons, literal Inbox
stdin, actual upstream idempotent replay, stale decision tokens, exact answer
text, explicit modes, PR identity and unknown/changed check evidence. The actual
installed Firstmate scripts/tasks-axi also passed close/release/stale-token
exercises in a disposable remote home. Active-home ready/receipts, hold preview
and PR/check reads passed without sending test notes or answers to live tasks.
Native frames showed Inbox, catch-up, a live hold preview and a real PR/check
result. Physical form input/submission and other-client acceptance remain open.
Original shipped navigation/layout/settings/keys were preserved on updates.

A Windows hot-reload lock interrupted the first Inbox install. The installer
rolled back with matching manifest hashes; repeating the install succeeded.

To repeat the isolated captain-hold contract with an explicitly selected remote
installation, run `node scripts/validate-firstmate-actions.mjs PERSONAL_CONFIG_JSON`.
The existing installation supplies the scripts/toolchain; the fixture creates
its own temporary home/backlog and never answers an existing task.

The active home was confirmed in process environments, with hc selected and an
installed Firstmate checkout at `977f813e86417613f8183f949e9742c452e3ddb9`.
Its actual snapshot command was inspected before execution. Live reads returned
30 backlog records and three task records in about six seconds. Counts change
as work advances; raw records/private paths stay under ignored .local.

Fifteen Node groups passed on Windows, including source/generation isolation,
stale navigation, hold/dependency classification, historical-log separation,
inventory contradictions and fallback. Three Python tests passed on Debian WSL
for schema/home binding, projection boundaries, missing/failed commands, timeout
and output bounds. Changed modules passed native checks. Lab native frames
showed real groups and hold/task details. The daily app loaded the official
schema and 30 records, preserving original shipped files and workspace/tab/pane
selection without reported errors.

Native commands exercised filter/inspect/back rendering. Physical card clicks,
scrolling, dependency navigation and PR opening remain manual acceptance items.
The user approved the installed result and authorized a local commit; this
general approval does not establish every individual acceptance scenario.
No production SQL, active-coordinator test input, worker restart, Firstmate
update or GitHub write was performed. Mutation tests use isolated temporary
homes; real upstream Inbox replay and captain-hold close/release were exercised.

## Upstream contracts consulted

- [Fleet snapshot, research commit d03dcbc](https://github.com/kunchenguid/firstmate/blob/d03dcbc150dd7d68194e542953747d211ec0e51d/bin/fm-fleet-snapshot.sh)
- [Current-state reader](https://github.com/kunchenguid/firstmate/blob/d03dcbc150dd7d68194e542953747d211ec0e51d/bin/fm-crew-state.sh)
- [hc backend limits](https://github.com/kunchenguid/firstmate/blob/d03dcbc150dd7d68194e542953747d211ec0e51d/docs/hc-backend.md)

Research and the active installation were different commits; schema validation
and execution established the scoped compatibility above. No upstream code was
installed/updated. Build generates owned fleet.py/snapshot.py copies from src.
