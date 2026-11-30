# Decision log

Baseline: conversation and research on 2026-11-29. Proposals may change following prototypes and team preferences.

## D001 — Persistent server-side execution

**Status: confirmed requirement.** Firstmate and development run on `bigous-dev`; clients connect over VPN/SSH. The layout must preserve continuity when switching computers. Moving work to the laptop must not be a prerequisite.

## D002 — Three client operating systems

**Status: confirmed requirement.** Windows, macOS, and Ubuntu have equal functional importance. Shortcut and launcher adaptations are expected; a mandatory dependency on a macOS-only operation does not satisfy the requirement.

## D003 — Compose a custom layout

**Status: confirmed decision.** Build and maintain the layout and its visual implementation in this repository, inspired by Grand Fleet's fleet/character presentation. Grand Fleet is a design reference only: no fork, required installation, generated-module base, or dependency on its releases or PR acceptance. The user chose this approach to avoid maintaining two projects and waiting for upstream changes.

Use Herdr's supported APIs and create original visual behavior and artwork. Evaluate existing modules for other integrations individually; the decision does not require rebuilding Firstmate, VS Code, DBX, or Craft. Kanso and other layouts remain research references.

## D004 — VS Code through Remote SSH

**Status: implementation choice, Windows fixture checked.** Open the same remote worktree in a full editor. The native command handler opened the exact remote folder and a Unicode/spaced filename. Other clients and cursor position remain unverified. Internal Herdr editing is complementary. Opening a file/PR must preserve the selected worker's context.

## D005 — DBX as a core integration

**Status: inclusion confirmed; topology pending.** DBX supports analysis and script execution. Prioritize its documented CLI/MCP interfaces; evaluate Web for access from any client. Do not choose a deployment or expand permissions during this phase.

## D006 — Craft as a core integration

**Status: inclusion confirmed; implementation pending.** Craft applications and MCPs participate in tasks. Native files, previews, executors, and revisions must remain associated. Remote GUI and headless operations require validation per application.

## D007 — Honest status and evidence

**Status: planning principle.** Separate proposed, upstream-documented, and validated behavior. Expose disconnection, stale data, and failures; do not display success without an observed result. Agent status does not mean a PR was approved or a script was applied.

## D008 — Isolated, reproducible installation

**Status: implemented at laboratory/package level.** Use a separate app home and preserve the daily environment. The owned Node installer records content hashes, refuses modified files and supports removal; repeat/conflict checks passed on Windows and Debian. Full GUI/platform lifecycle remains pending. No herdr-pkg dependency was added.

## D009 — Publication and visual identity

**Status: direction confirmed; design details pending.** Create this project's own visual implementation and artwork, with Grand Fleet as inspiration. The README will publicly describe actual behavior. The project name is SmartMate (`smart-mate`); its license, character style, and final artwork have not been chosen. Separate code licensing from rights to characters and assets.

## D010 — English repository content

**Status: confirmed requirement.** README files, documentation, agent instructions, comments, and filenames are maintained in English. Proper names and external identifiers keep their original spelling. Conversation with the user can remain in Portuguese.

## D011 — Project name and portable session context

**Status: confirmed decision; folder rename completed.** The project is SmartMate, with repository/folder name `smart-mate`. Keep repository links relative, discover the actual workspace root, and retain a versioned handoff so the next session does not depend on this conversation. External `herdr-firstmate` reference URLs retain their original names.

## D012 — Core/Desktop as the implementation target

**Status: user-confirmed on 2026-11-29, resumed session.** Build SmartMate for
Core/`hc` and Herdr Desktop. The user currently has a secondmate and knows the
installed hc adapter cannot spawn secondmates yet, but expects upstream support
and intends to use hc/Desktop exclusively. This expectation is not a delivered
upstream capability. Do not block isolated SmartMate implementation on that
limit or implement a parallel TUI adapter. Existing TUI tasks remain untouched;
no migration or backend change is implied.

## D013 — SmartMate display name

**Status: user-confirmed on 2026-11-29.** Use **SmartMate**, without a space,
as the project and interface display name, consistent with SmartComex.
The repository/folder name and technical identifiers remain `smart-mate`.

## D014 — Compact pixel-art workspace

**Status: user-requested; independently reviewed prototype.** Put actions beside
Files/Changes in one compact owned controller, replace the tall context header
with a small footer, and use original animated pixel art. Keep unknown activity
static, provide reduced motion, and keep editing/review/data/artifact panels
focused. The [UX review](ux-review.md) records large/1280×800 evidence and the
read-only reviewer's approval scope. No Grand Fleet implementation or One Piece
assets are part of this implementation.

## D015 — Operational sidebar and integrated title row

**Status: user-confirmed on 2026-11-30; implemented on Windows.** Restore machine
grouping, workspace Git context, agents across workspaces grouped by status,
Settings, Add machine and workspace/agent search. Compose the shipped spaces,
agents and workspace-chrome footer modules individually; do not modify them or
combine whole layouts. Retain one owned toolbar/controller and task tools.

The decorative harbor and large ship/crew rows from D014 are superseded in the
current layout; the original asset sources remain available. Use a frameless
window with a 40-logical-pixel draggable title row, native window commands and
platform-aware controls. Pointer drag, double-click and Windows Snap behavior
still require manual acceptance; macOS/Linux client acceptance remains open.

That initial revision used Pending (blocked or no verified compatible Core worker), with
All available. This is a navigation filter, not an inferred Firstmate hold
status. Only show a configured task source matching the selected machine.

## D016 — Official Firstmate snapshot and read-only task details

**Status: user-authorized on 2026-11-30; implemented and exercised on Windows.**
Use the configured home's installed fm-fleet-snapshot.v1 contract instead of
reimplementing backlog/hold semantics. Pin home identity, bound observation
time/output and disclose observational cache refreshes. Keep 60-second fleet
reads independent of the 10-second hc identity loop so backlog latency cannot
block editor navigation. Preserve same-home cached data with stale warnings.

Render attention/in-progress/queued/completed groups, explicit holds/decisions,
dependencies and task details. Current task state, Core activity and historical
events are separate. Backlog completion does not prove merge or deployment.
Older homes retain metadata-only fallback. No inbox submission, hold answer,
worker lifecycle change or cross-home aggregation is delivered by this increment.
See [Firstmate integration](firstmate.md) for evidence and bounds.

## D017 — Explicit workflow actions and revision-bound evidence

**Status: user-authorized on 2026-11-30; implemented in six tested increments.**
Add search/project filters, source-scoped attention badges, durable Inbox
requests, reviewed catch-up baselines, formal captain-hold answers and on-demand
PR/validation evidence. Each increment updates README and has its own local
commit. Inbox IDs survive retries; decisions require current question/lifecycle
previews, an explicit close/release choice and the user's exact words. Unknown
outcomes are not retried automatically. Mutation tests use disposable homes.
The official Firstmate command remains responsible for hold lifecycle locking
and away-posture restrictions; this client does not provide universal atomicity
against external writers. PR reads bind task, generation, URL and recorded head,
and distinguish live checks from evidence at a saved revision. GitHub writes,
worker restarts and production SQL are outside these improvements.

## D018 — Explicit task workspace tools and persistent runbook ownership

**Status: user-authorized; implemented on 2026-11-30.** Consolidate configured
homes with explicit source selection, expose the official durable event ledger,
attach confined/hash-checked reports and artifact receipts, and provide reviewed
per-worktree recipes and observed application preview routes. Task IDs remain
home-scoped. Core, rather than a locally detached subprocess, owns asynchronous
runbook helpers; only their own commands are bounded/stopped by the helper.
Preview URLs are configured from observed listeners and checked from the client,
without starting or restarting shared services. Each of the five improvements
and the additional Files > Open in VSCode action has its own tested local commit.

## D019 — One task-resource viewer and actionable preview feedback

**Status: user-requested on 2026-11-30; implemented in the daily layout.** Route
toolbar Artifacts to the same owned board/resource component as task details,
preserving explicit inspected task identity or freshly verified focused-worker
association. Otherwise offer a source-scoped chooser, including held/completed
tasks. Retire the old VS Code-only renderer and migrate saved legacy views.
Preserve selection when reopening the same context; reject late cross-task
responses. Keep one toolbar/controller and board instance.

Application previews keep independent per-mapping state, show progress/errors
on their own cards and automatically check/recheck when Open application needs
a fresh proof. Check preview alone does not launch the browser. Browser handoff
is an observed request, not a claim that a window opened. No service is started
or restarted by this usability correction.

## Remaining release acceptance

The [execution report](execution-report.md) supplements the initial inventory
with isolated Core recovery, editing/review backends and DBX/Craft fixture
results. These do not settle real team ownership or production deployment.

The [P0 inventory](inventory.md) narrows several questions below: one observed
home explicitly selects `hc`, the remote Core is 0.1.22, and supervision metadata
is available. A sampled hc task was reconciled with its worker process; complete
home-label and continuity checks remain open. D012 resolves the target-runtime
choice despite the current secondmate spawn limitation.

| Question | Impact |
| --- | --- |
| Which Firstmate backend and home are active? Are secondmates used? | Feasibility of native Desktop workers without changing the existing workflow. |
| Which Core session and remote version are active? | Discovery, labels, and reconnection. |
| Does each person have their own account, Firstmate, and worktrees? | Ownership, permissions, and concurrency. |
| Where do DBX and its connections run? Which engines are used? | CLI/MCP/Web selection and support without Desktop. |
| Which environments/tenants and SQL permissions apply to each task? | Appropriate context and execution. |
| Which Craft applications/versions exist on each executor? Is a graphical session available? | Available operations and continuity without a client. |
| How are private artifacts stored and shared? | Access, retention, transfer, and review. |
| How are SmartComex builds, tests, and previews started? | Real runbooks and actions per repository. |
| Will reviews be published through VS Code or also within Herdr? | GitHub integration scope. |
| Should notifications reach phones? Which private channel? | Notification integration and content handling. |
| Which Windows, macOS, and Ubuntu versions/CPUs must be supported? | Release and test matrix. |

These gaps do not prevent documentation or isolated component development. Resolve them before dependent operations, using available discovery and without asking the user for information already accessible in the authorized environment.

## D020 — Client-local productivity and explicit evidence reads

**Status: implemented; client-wide acceptance remains partial.** Keep the single
controller and native operational sidebar. Add attention aggregation, bounded
favorites/recent items, scoped file search, an explicit delivery-evidence page,
connection diagnostics, workspace view preferences and task-list keyboard paths.
These are client views and read-only evidence tools; view restoration never
submits a draft or launches a worker/job. Failure evidence expires independently
and keeps source/revision identity. See [acceptance](productivity.md).
