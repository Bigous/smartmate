# Firstmate task board integration

## Available behavior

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
Inbox captures requests with stable idempotency IDs and durable receipts.
Catch-up compares observations to an explicitly reviewed local baseline.
Timeline and cross-home aggregation remain future increments. Worker spawning,
closing and restart are not performed by these controls.
The upstream snapshot may collect secondmate summaries; this UI renders only
the selected home's own backlog/tasks and discloses registered-home counts.

## Sources and transport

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

Full reads do not block hc identity reads or editor launching. Source changes
discard old in-flight responses; failures never relabel another home's cache.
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
