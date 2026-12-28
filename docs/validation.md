# Validation and evidence

## Screenshot comparison, reports, and repository scope

- Image comparison draws both snapshots on one scrollable canvas with a
  draggable divider and shared zoom. CSV and TSV comparison checks a unique
  key on each side and follows that key through row and column reordering.
- The Windows PDF helper rendered page 3 of a three-page fixture at 600 px.
  The PDF viewer limits the size of its local copy and page raster. Poppler
  is the documented macOS/Linux prerequisite for this increment.
- HTML reports open from a UTF-8 copy placed in a sandboxed browser frame.
  The existing verified application route remains available for live pages.
- Gallery batches use the task's official identity and attachment hashes.
  Each batch holds up to eight images and 5 MiB of source bytes. Late reads
  cannot populate a different selected task.
- Toolbar repository tests exercise remotes whose checkout directory has
  been renamed, a different repository with a folder called `firstmate`,
  and an offline Git checkout with no registered origin. The existing
  Firstmate polling cadence is independent of toolbar visibility.

## File preview

The Windows 0.1.21 disposable app rendered CSV cells, Markdown tables and
highlighted fenced code, a JSON tree, a PNG with zoom controls, and colored logs from local
fixtures. Node fixtures cover quoted CSV/TSV, JSON search and lossless source
indentation, image dimensions, cache writes and rejection of a mismatched
transfer hash. A remote file is read with Python 3 on the clicked executor.
Node 18+ on the client loads local files, verifies binary transfers and
launches associated Windows apps. The terminal click, pinned comparison
gesture and associated Office app launch require interactive acceptance.

Text reads are bounded to 384 KiB and binary images and remote Office copies
to 5 MiB. The viewer rejects paths outside the resolved preview folder. The
pinned snapshot stays in memory for the app session. Cached images and remote
Office copies live under `data/smartmate/file-previews` in the client app home.
Remote Office copies have no write-back path. The dedicated preview renders
Markdown without raw HTML or embedded image fetching.

## Terminal references and delivery diffs

The link handler requires a Herdr Desktop build with the terminal link API
(checked against 0.1.21), the existing client Node/VS Code launcher, and
Python 3 on a remote executor. Plain slash paths and line suffixes are limited
to references Herdr recognizes. Bare file names can be located in **Editor →
Find files**. The handler resolves relative paths from the clicked terminal's
cwd and verifies remote files against the resolved worktree before previewing.

Node tests cover reference parsing and clicked-pane scoping. The Python Git
fixture verifies path inventory, per-file comparison with HEAD and a reviewed
baseline, and rejection after HEAD changes. Native module checks validate
loadability. The physical click and VS Code Remote SSH handoff remain to be
checked with two worktrees containing the same reference: click from each pane
while the other has focus and verify the preview's source, then verify the host,
file, line and column through its **Open in VS Code** button.
Repeat after reconnecting for OSC 8 links. Also verify that an outside-worktree
symlink produces no launch.

## Release update workflow — 2026-12-02

- A disposable Windows app displayed the toolbar update button and comparison
  dialog using a fixture release response. The real release endpoint returned
  no available stable release when checked.
- A detached installer fetched an actual tagged fixture checkout, verified its
  commit, preserved the personal layout configuration and recorded the new
  revision. Checking again returned no offer. The fixture used a local Git
  transport and mocked GitHub responses.
- Installer tests cover a conflicting layout, an out-of-date apply request and
  the commit log across multiple comparison pages.

## High-priority layout increment — 2026-12-02

- A disposable Windows app rendered two split panes. The accent border moved
  between them through the native directional focus command. The same app
  rendered Files status and icons and the Changes groups and partial staging
  indicator with a real fixture Git worktree.
- The Git regression test commits an indexed revision while preserving a
  later unstaged edit and an untracked file. Task panel callbacks exercise
  collapse and selected-task artifact routing.
- A Debian WSL fixture checks delivery commit ancestry. Node tests compare
  new commits, changed check results, and attachment hashes, including
  unavailable evidence. Delivery baselines advance only with **Mark delivery reviewed**.
- This increment was exercised in a disposable app and fixture worktree.
  Physical pointer interaction and a live remote delivery review were not
  part of this run.

## Current status

Gallery assets were prepared from real source and an isolated fictional native
session. The 2304x1296 preview was visually inspected without editing its pixels.
Thirty-five Node tests and two gallery safety tests passed. This validates
packaging/fixture boundaries, not production workflows or another client OS.
The `herdr-layout` discovery topic remains a separate publication step.

The latest task-workspace increment passed 22 Windows Node tests and 20 Linux
Python tests, with the upstream Inbox fixture configured. Real transport checks
covered two home snapshots, ledger read-back, a task report, a Core-owned Git
diagnostic completing after the originating RPC, and a matching service plus
Windows HTTP 200 preview route. No claim of physical multi-client continuity
or full manual form/keyboard acceptance is made. See [task workspace evidence](task-workspace.md).

The six workflow follow-ups passed 18 Node tests and nine Python tests with the
upstream Inbox fixture configured. Isolated remote tests exercised real captain
hold close/release and stale-token refusal. Active-home readiness/receipt reads,
hold preview and PR/check reads passed. Native frames covered action/catch-up
views. Physical form submission and other client platforms remain unverified.
See [Firstmate](firstmate.md) for evidence and action boundaries.

The latest [Firstmate integration](firstmate.md) passed 15 Node groups on
Windows and three Python adapter tests on Debian WSL. It was exercised against
the actual installed official snapshot and rendered in the lab/daily app with
30 backlog records. Source/generation isolation, explicit hold buckets, stale
navigation, history/current-state separation, process time/output bounds and
metadata-only fallback were checked. Filter/inspect native commands rendered
real task/hold details; physical clicks, scrolling, dependency navigation,
recorded PR opening and other-client acceptance remain pending. The user has
confirmed the earlier file-tree path-copy actions and general layout behavior.

The 2026-11-30 D015 revision passed 11 Windows Node groups and changed-module
native checks, with inspected maximized/restored lab and daily captures. It
restores machine/workspace context, global agent status and footer controls,
and integrates actions into a custom title row. Source matching and Pending/All
task behavior are covered by model/layout checks. Daily shipped files and
workspace/tab/pane selection were preserved. See [current UX evidence](ux-review.md).
Header pointer behavior, Windows Snap, small-viewport and other-client acceptance
remain pending; historical pixel-art review does not validate this new revision.

The [execution report](execution-report.md) and [UX review](ux-review.md) record
current coverage. Eleven test groups passed on Windows/Debian; all five native
modules passed checks. Physical 1280×800 and reduced-motion captures were also
checked; full manual keyboard and other-platform acceptance remain open.
The populated lab, isolated worker recovery, folder/file opening, edit/review
backends, SQLite DBX and cross-host VectorCraft pilots have scoped evidence.
Many V01–V20 scenarios remain partial or not run, especially real coordination,
published reviews, physical client switching and complete GUI/platform checks.
The daily layout was preserved; raw evidence stays private. MCP discovery or
unit tests alone must never be substituted for functional acceptance.

For documentation, check relative links, file integrity, status consistency, and `git diff --check` (including an equivalent whitespace check for new files that are still untracked).

## Functional criteria

### User session — 2026-11-30

The user reported real Firstmate tasks visible in Tasks, working VS Code
opening, and successful interface checks in the daily SmartMate layout. This
is user-reported manual evidence, without a new independent screen-by-screen
record. It does not establish exact cursor positioning, full keyboard/theme
coverage, editing conflicts, or cross-platform acceptance. Tasks also showed
held tasks without active agents; the user found active-task duplication with
Crew less useful.

The subsequent owned Files context menu passed native checks in both the
checkout and installed daily home, path checks for Linux/Windows/UNC and
Unicode/spaces, and the existing 11 Node tests. The daily app reported no
errors after installation. Manual right-click, keyboard popup navigation and
clipboard paste verification remain pending. Verify both copy actions on a
nested file and folder, including a non-previewed entry; the copied value must
refer to that clicked entry. Repeat on another workspace and a filename with
spaces/accents. Relative means the displayed tree root; full means its host path.

| ID | Scenario | Required observed result |
| --- | --- | --- |
| V01 | Client connects to the server | Real worker and task visible in the correct runtime. |
| V02 | Disconnect/close client A | Worker continues on the server and progress can be recovered. Do not close the worker's terminal during this test. |
| V03 | Open client B | Same task, terminal, and worktree identity; no duplicate spawn. |
| V04 | Select a worker and open VS Code | Host and folder match the selected worker's worktree. |
| V05 | Open a file at a line | Correct remote file, including paths with spaces/accented characters. |
| V06 | Edit while an agent changes the file | Concurrent changes detected; no silent overwrite. |
| V07 | Read a diff and prepare feedback | Feedback records the revision and reaches the correct recipient. |
| V08 | Publish a review on a test PR | Comment/review appears on GitHub; a local note does not count. |
| V09 | Interrupt the VPN | Status becomes disconnected/stale; actions are not sent to a substitute target. |
| V10 | Reconnect after the task advances | Fresh reads reconcile state and revision before acting. |
| V11 | DBX: schema and query against a fixture | Visible target/policy, respected limits, and verifiable results. |
| V12 | DBX: authorized controlled script | Effect checked and report linked to the exact file/revision. |
| V13 | DBX: write with an uncertain outcome | No automatic retry; outcome reconciled at the destination. |
| V14 | Craft: create, save, and export | Native file opens, preview is checked, and both identify the same revision. |
| V15 | Craft: review from another client | Correct file retrieved; compatible app/format; local session not confused with a remote one. |
| V16 | Craft: two concurrent edits | Conflict or ownership detected; versions preserved. |
| V17 | Keyboard and themes | Text entry, AltGr/composition, shortcuts, focus, contrast, and reduced motion work. |
| V18 | Install/update/remove in the laboratory | Rerunning does not duplicate modules; existing configuration and sessions preserved. |
| V19 | Install alongside the daily layout | Returning to the previous layout does not disrupt operations. |
| V20 | Two users/Firstmates | Explicit isolation or sharing; actions do not cross homes/tasks with similar IDs. |

## Matrix and fixtures

Run applicable scenarios on all three operating systems in the [matrix](cross-platform.md). Fixtures must be small, fictional, and isolated: a test repository/PR, a test database defined for the operation, and a Craft file without private content.

Disconnection tests differ from process-termination tests. Recovery after server reboot can only be claimed if it was separately included and exercised.

## Execution records

Each run records the date, client OS/CPU, logical execution host, versions/commits, scenario, fixture, expected result, observed result, evidence, and limitations. Outcomes are `passed`, `failed`, `blocked`, or `not run`.

Keep private evidence outside public Git. When updating this repository's status, publish sanitized summaries only. Screenshots must demonstrate enough of the result without exposing tokens, real records, or customer content.

## Partial checks

- `herdr-app check`: module/initial-render validation, without proof of continuity or complete interaction.
- `initialize` and `tools/list`: MCP connectivity/discovery, without proof of reading, editing, export, or UI behavior.
- Builds/unit tests: behavior of the tested code, without proof of application launch at the destination.
- Authenticated `gh`: GitHub access, without proof of the correct checkout or review.
- SQL without an error: an accepted command, without sufficient proof of the intended effect or correct target.

Choose checks proportional to the increment. Repeat testing when a change, failure, or relevant uncertainty justifies it; do not restart an entire test battery without a reason.

## Daily productivity scenarios

Validate failure expiry independently for checks/jobs, exact favorite mapping
revalidation, Git ignore/symlink confinement, dirty-draft preservation and late
search/delivery results after a source/worker change. Exercise partial GitHub
failure without hiding successful Git sections, disconnected vs stale sources,
width clamping and workspace restoration without worker selection. Task-list
arrows/Enter/Escape must not consume editor keys or send a decision. Inspect
small native frames with restored widths and sidebar auto-collapse. Current
evidence and unverified physical/platform cases are in [productivity](productivity.md).

## Publication preparation acceptance

The clean candidate clone/minimal app-home lifecycle, notice packaging and
presentation review are recorded in [publication review](publication-review.md).
Run scripts/validate-clean-install.mjs --gui to reproduce the isolated Windows
check. First-run welcome observation and automated onboarding preparation are
separate from physical welcome interaction. No remote connection is configured.
## Files menu and external drops

Windows local file and folder drops were confirmed in daily use. The SCP
round trip between Windows and a disposable fixture on `bigous-dev` preserved
file bytes and empty directories, accepted spaces and brackets in paths,
preserved an existing destination, and removed staging data. The round-trip
fixture exercised the transfer helpers independently of the graphical drag
and folder picker.

- In a disposable worktree, right-click a file and a folder. Verify that
  filesystem commands appear before the separator and the existing path
  and VS Code commands appear below it.
- Create entries from a file row, a folder row and the Files header. Cancel
  deletion, then confirm deletion of an empty folder and a nonempty folder.
  Check the additional warning and the refreshed tree.
- On Windows, drag files from Explorer onto a local folder row and the Files
  header or empty area. Verify the copied bytes, that the tree refreshes
  without switching spaces, and that a same-name file is preserved.
  Drop onto a nested file and a root file. Verify each copy lands alongside
  the file and highlights the parent folder or the Files header respectively.
  Verify the highlight clears after the drop.
  Drop a folder containing nested and empty subfolders. Verify the directory
  structure and bytes, then repeat the drop and verify the existing copy
  remains intact.
  Hold the pointer still on a collapsed folder for one second. Verify it
  expands and a child folder can receive the same drag. Move or drop before
  the delay and verify the previous folder does not expand.
  Repeat on a remote Linux folder over an existing SSH connection. Verify
  both the upload and a same-name collision. Then use **Download…** to
  retrieve the folder locally and compare its contents.

An absolute terminal reference can open outside the displayed folder on the
clicked terminal's machine. The regression fixture covers a remote file outside
the worktree without a VS Code SSH alias and retains stale-pane rejection.
