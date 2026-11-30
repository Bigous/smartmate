# Daily productivity tools

Implemented on 2026-11-30 in seven separate increments. Interface text is English.
The same single toolbar/panel controller is retained; no new coordinator or
background model is introduced.

| Entry point | Behavior and boundary |
| --- | --- |
| Tasks > Attention center | Current attention rows and worker failures, plus recently inspected failed checks/validation/jobs. Reads are on demand; this is not a complete background CI monitor. Independent observations expire after 90 seconds and keep source/session, generation, worktree and PR revision scope. |
| Tasks > Favorites / Recent | Pinned and recent tasks/applications in the current machine/home/session. Missing tasks and changed configured application URLs are disabled. Application opening reuses service/client-route verification. |
| Editor recent paths / Pin file | Current machine/worktree/home/task file shortcuts. Opening uses the normal conflict-aware reader. Unsaved drafts must be saved/discarded first. Up to 30 pinned and 30 unpinned entries are retained across all entry types on this client. |
| Editor > Find files | Accent-insensitive filename/path terms over Git-tracked and nonignored untracked files. Up to 100 matches from 2 MiB of decoded inventory, five-second Git timeout. Git enumeration runs on the executor. Outside-root symlinks and changed-worker results are excluded/refused. Read here is limited to supported UTF-8 files; VS Code can handle other file types. |
| Task details > Delivery summary | Explicit refresh reads guarded Git branch/head/status, recorded PR/current checks, pipeline evidence, verified attachments and durable jobs. Each failed section is shown separately. Old worktree jobs are excluded. Missing checks, mismatched heads and a stale summary never become a delivery verdict. |
| Footer connection label / Tasks > More > Connection diagnostics | Distinguishes machine/Core disconnection, identity-read failure, official Firstmate-read failure and stale data. Identity is recent for 20 seconds, official snapshot for 90. Shows last successful observation timestamps. Retry only requests observations. |
| Tasks > More > View preferences | Comfortable/compact task-card density and bounded panel/sidebar width controls. Workspace-local panel view/widths are remembered. Task filter, query, project and inspected task additionally keep Firstmate home/session scope. |
| Tasks > More > Keyboard help | Supported task-list focus, Up/Down/Enter, Escape and search-focus paths. Enter in search returns to results. Palette commands navigate a shown board. Draft editors retain native keys; navigation never sends decisions or starts jobs. |

## Persistence and execution

Herdr shared state persists client-local favorites and view preferences. This is
not cross-computer preference synchronization. Only IDs, labels, paths, mappings
and view state are saved; no task answer is sent by restoring a view. Existing
Inbox/decision/editor draft persistence remains separate. Reopening the app
restores the inspected task only when that task is present in its scoped board;
missing or stale rows do not produce automatic worker or application launches.

Delivery Git reads use canonical src/firstmate_delivery.py, built together with
resource identity guards into an owned adapter. The snapshot must still attest
the requested task/generation/worktree. Arguments remain separate; no remote
manifest becomes a command. No SQL, review publication, merge or deployment was
added. These tools do not restart Firstmate/Core or migrate workers.

## Validation

- 42 Windows Node tests passed, including actual view callbacks for attention
  navigation/expiry, saved mapping refusal, late search responses, dirty drafts,
  partial delivery failure, connection states, preference bounds and keyboard
  navigation that preserves editor input.
- Two Debian WSL file-search tests used real temporary Git repositories,
  ignored files and outside-root symlinks. Two delivery tests exercised actual
  read-only Git evidence and explicit missing-worktree refusal.
- Changed owned modules passed native Herdr checks. An isolated fictional
  Core/app home rendered attention, task details, recent items, diagnostics,
  preferences and delivery summaries without reported module errors. Delivery
  read actual fictional Git changes. Its demo shell producer was adapted within
  the attested fixture to support the action adapters' Bash invocation contract.
- Native frames were inspected at 1536x864 and 900x650 window bounds (Windows
  150% DPI, app zoom 1.05). Narrow layout testing exposed and corrected sidebar
  restoration overriding automatic collapse. Less common controls are behind
  More; action labels collapse and the tool strip scrolls on narrower widths.

The daily installation loaded without module errors. Checked original settings,
keys, main layout and shipped navigation/file modules retained their hashes.
The live workspace/tab/pane differed between before/after samples; this run does
not claim selection preservation and did not override the current selection.
Only owned fictional demonstration terminals were stopped after testing.

Physical keyboard/mouse coverage for every control, Windows Snap, full screen
reader/Tab-order acceptance and macOS/Ubuntu clients remain unverified. Callback
checks and native frames do not establish those results. Raw screenshots and
private fixture receipts stay ignored under .local.
