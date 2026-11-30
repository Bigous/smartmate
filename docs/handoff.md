# SmartMate — session handoff

Last updated: **2026-11-30**. Discover the workspace root, read AGENTS.md and
check Git. Repository content is English; conversation may be Portuguese.

## Direction and authorization

The display name is SmartMate; repository/folder and technical IDs remain
smart-mate. The folder rename is complete. Implement independent native Herdr
visuals and original assets; Grand Fleet is a reference, never a dependency.

Core/hc plus Desktop is the target. The user knows the current secondmate spawn
restriction and chose to proceed toward hc-only operation. Do not migrate or
restart existing workers (D012).

The user opened the lab, requested the SmartMate spelling, observed hot reload,
then requested autonomous execution of the remaining work while away. Work
advanced through isolated fixtures and validation. No production DB target/
tenant or test-PR publication destination was selected; do not infer those targets.

## Current implementation

The user requested a substantial UX revision and an independent reviewing agent.
Read [UX review](ux-review.md) first. The old tall header/static outline icons
are superseded by one compact action/tab row, a 22-pixel footer, original
animated pixel art and focused right panels. The reviewer approved large and
physical 1280×800 captures within visual scope. Full manual keyboard/other-client
acceptance remains open. Eleven Node groups and all five native modules passed.

See the [laboratory guide](prototype.md) and [execution report](execution-report.md).

- Owned layout, original pixel-art ships/crew with native motion, selection
  and remote metadata board.
- Bounded adapter with task/home/session checks and stale-state guards.
- VS Code Remote SSH folder and file/line actions.
- Small-file editor with expected hashes, backups and conflict handling.
- Git/PR metadata and revision-bound local review drafts.
- Task Data/Artifacts records, verified previews, explicit transfer, configured
  runbooks and executor health.
- Hash-recorded installer/removal and a Windows start script.
- Eleven Node test groups passed on Windows and Debian; all five native modules
  passed checks and relevant real transport/backend scenarios were exercised.

This is a working laboratory, **not a completed P0–P6 release**. Other client
platforms, team account policy, production DBX topology, published reviews and
complete GUI acceptance remain pending. No real Firstmate coordinator spawn
was performed by this implementation.

## Runtime and private evidence

- Daily app: main layout; existing workers were not messaged or restarted.
- Lab A: .local/herdr-app-lab, local session smart-mate-lab.
- Lab B: .local/herdr-app-client-b, an independent local session used for recovery
  and retrieval tests; its window was closed afterward.
- Remote fixture path: .local/fixture.json. Its remote Core session is
  smart-mate-validation; lab machine alias smartmate-validation. It is separate
  from the existing remote default Core.
- The finite progress worker ended naturally. An owned demo shell remains in
  the fictional worktree. Its metadata home is explicitly labeled Validation
  fixture, not a real coordinator.
- config.local.json and .local contain actual mappings, paths, IDs, raw
  snapshots, receipts and screenshots. They are ignored; never publish them.
- The new local DBX profile SmartMate validation fixture points to a fictional
  SQLite file under .local/pilots. No existing connection was queried/altered.
- VectorCraft sources/previews are in .local/pilots and the remote fixture's
  .smartmate/artifacts. Per-call remote MCP processes were root-confined and
  terminated by their owning test; no shared Craft session was stopped.

Reopen with scripts/Start-SmartMate.ps1 or node scripts/lab.mjs open. The
development sync command refreshes owned lab copies. Distribution uses the
conflict-aware scripts/install.mjs.

Canonical sources are src/context.js, src/launch-code.mjs, src/sprites.js and
src/firstmate_snapshot.py. Rebuild self-contained copies before staging.
Snapshot polling belongs to the always-present footer, not the optional Tasks
view. Draft and automatic-sidebar state survive reloads. The explicitly labeled
animation-test process was removed after capture; the demo shell remains.

## Findings to retain

The observed active Firstmate home came from live process environments, not a
checkout assumption. Core was 0.1.22; Desktop 0.1.18; remote TUI 0.9.5. TUI and
Core remain separate. Initially both backend types appeared in task metadata;
selecting hc does not migrate old task records.

A terminal's top-level launch cwd differed from an observed worker's actual
worktree. The worker process matched the recorded worktree. Actions must use
verified task identity and the live-pane/recorded-worktree contract.

Remote VectorCraft MCP reported 0.24.1. Arial was unavailable on Debian for r1.
Revision r2 uses bundled Source Sans 3: exports had no warnings and Windows/
Debian PNG bytes were identical. This validates one application/operation only.

Windows Computer Use failed to connect its native pipe, including recovery.
Herdr frames were inspected through its native screenshot API. VS Code title
and exact persisted remote workspace were verified; cursor placement was not
visually confirmed.

## Git and next work

The user asked how to use SmartMate in the current daily Herdr. The package was
made available there using the new explicit --allow-daily opt-in. Its private
configuration contains the actual connected executor and original Firstmate
home, without validation-machine aliases/homes or fictional task receipts.
All five installed modules passed checks. Hashes of the original main layout,
settings and keys were unchanged. The daily window remained on main for the
user to switch; Ctrl+Shift+L is bound to layout.switch with no terminal override.
The current instance's CLI can select smart-mate or return to main. No Core or
Firstmate restart, machine change, or terminal closure was performed.

The initial local commit is 8871a77. The 2026-11-30 checkpoint records branding,
subsequent implementation, generated module copies, original assets and
validation documentation. `npm test` rebuilt the owned copies and passed all
11 tests on Windows on that date. Earlier remote/native/GUI observations above
were not rerun for this checkpoint. Private configuration and .local evidence
remain ignored. No remote, push, release or license was created. Recheck actual
Git status and the latest commit when resuming.

Next: manual interaction in the populated lab; macOS/Ubuntu client acceptance;
a selected test PR/review fixture; real account/home ownership; task-specific
DBX/Craft deployment. Do not infer release readiness from unit tests/installers.
