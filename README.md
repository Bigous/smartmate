# SmartMate (`smart-mate`)

[Public GitHub repository](https://github.com/Bigous/smartmate)

A visual workspace for developing and improving **SmartComex.io**, bringing Herdr, Firstmate, VS Code, DBX, and the Craft applications into a workflow accessible from Windows, macOS, and Ubuntu.

The project provides an independently composed workspace with direct access to each task's code, database work, pull requests, and artifacts. This repository owns the layout and its toolbar/controller, while reusing selected native Herdr navigation modules. Grand Fleet is a design reference, not a fork or runtime dependency.

**Current status: working Windows laboratory and daily installation, with partial roadmap acceptance.** A single custom title row combines SmartMate, tabs, task actions and window controls. Native machine/workspace navigation, agent status groups, Settings and Add machine restore operational context; the decorative harbor and large sprites are absent from the current layout. Tasks reads the official Firstmate snapshot with Needs attention, In progress, Queued and Completed groups, plus task details, dependencies and view-only decisions. Verified context, VS Code actions, editing, Git/review drafts and Data/Artifacts records are available. Thirty-three Node groups pass on Windows and 20 Python tests pass on Debian WSL with the upstream fixture configured; earlier Windows/Debian and visual evidence has the limits recorded in [UX evidence](docs/ux-review.md) and the [execution report](docs/execution-report.md). This is not a production or three-platform release.

## How the workspace should work

Development and Firstmate remain on a persistent server, currently accessed through the `bigous-dev` alias over the VPN. Each person connects through Herdr over SSH and can open the same remote checkout in VS Code. Disconnecting or switching client computers must not interrupt server-side work; this will be an acceptance criterion.

```mermaid
flowchart LR
    H[Herdr on Windows, macOS, or Ubuntu] -->|SSH over VPN| C[Server-side Herdr Core]
    V[VS Code Remote SSH] -->|Same worktree| W[Repositories and worktrees]
    C --> F[Persistent Firstmate and agents]
    F --> W
    F --> D[DBX CLI or MCP]
    F --> A[Craft applications through MCP]
    W --> G[GitHub: PRs and checks]
    D --> B[Authorized databases]
    A --> R[Editable files and previews]
    H -->|Open or retrieve results| R
```

## Planned experience

| Area | Intended outcome |
| --- | --- |
| Fleet | Original fleet and character visuals tied to actual agent status, with reduced-motion options. |
| Tasks | Firstmate board, pending decisions, dependencies, and access to workers. |
| Code | Files, small edits, search, and diffs in Herdr; open the correct worktree in VS Code. |
| Review | PRs, checks, changed files, and feedback associated with the revision reviewed. |
| Database | Analysis, schema context, and DBX script execution against the selected environment and scope. |
| Craft | Create and review interfaces, images, PDFs, spreadsheets, documents, and other artifacts through MCP. |
| Continuity | Resume tasks and retrieve results from another client without relying on the original laptop. |

## Principles

- The server runs persistent work; clients present and review it.
- Every action identifies its machine, task, worktree, and target resource.
- The layout combines selected modules; installing several layouts does not merge their features.
- The layout and visual implementation evolve here without depending on Grand Fleet releases or pull-request acceptance.
- VS Code and specialized applications remain accessible from Herdr.
- Functional parity across all three operating systems, with native shortcuts and application launchers.
- Personal configuration, credentials, and real data are excluded from the public distribution.

## Documentation

Start with the [documentation index](docs/README.md), covering architecture, integrations, DBX, Craft, compatibility, decisions, the roadmap, and validation criteria.

To continue the project in another agent session, read [AGENTS.md](AGENTS.md) and the [session handoff](docs/handoff.md). Repository content is maintained in English, with relative links that remain valid when the project folder is renamed.

## Installation and contribution

The [laboratory guide](docs/prototype.md) covers personal configuration, startup, installation and removal. The installer targets a separate app home and refuses owned-file conflicts; it does not change the executor or existing workers. Start from [config.example.json](config.example.json). Run `npm test` for the dependency-free checks. Consult the [roadmap](docs/roadmap.md) and evidence before treating a capability as validated on another platform.

Files uses an owned copy of Herdr's file browser with a right-click menu for
Copy Relative Path and Copy Full Path, available on files and folders. Relative
paths start at the displayed folder; full paths refer to the file's execution host.

Changes must preserve the working environment and record what was actually validated. The visual implementation and artwork will be created for this project. Reference projects retain their own licenses; visual inspiration does not imply copying their code or assets. This repository has not yet chosen a license for its own content.

Primary references: [Herdr](https://herdr.dev/), [Firstmate](https://github.com/kunchenguid/firstmate), [Grand Fleet](https://github.com/tiago-peixoto/grand-fleet-herdr), [DBX](https://github.com/t8y2/dbx), and [VS Code Remote SSH](https://code.visualstudio.com/docs/remote/ssh). See [Integrations](docs/integrations.md) for the detailed comparison.

## Task workflow improvements

- Search tasks by title, ID, branch or project with accent-insensitive matching; combine search with a source-scoped project dropdown. Group counts reflect the filters.
- Tasks shows a fresh attention count and a new-item dot, scoped by machine/home. Opening Tasks acknowledges the displayed decision versions; stale data shows a question mark.
- Inbox / New request saves drafts per Firstmate source and submits through the official idempotent Inbox. Saved, announced and acknowledged outcomes stay distinct; refresh receipts to read replies. New requests are sent only by the explicit Send button.
- Since last review compares the current source with a persisted baseline: new tasks, changed attention, group transitions and records no longer present. Mark reviewed advances the baseline explicitly; missing rows never imply completion.
- Respond to formal captain holds after a fresh question preview. Explicitly choose Close question or Resume work; answers retain your exact words, changed holds are refused, and uncertain outcomes are never automatically retried. Other worker decision events remain view-only.
- Task details can refresh the recorded GitHub PR, review state, checks and Firstmate validation evidence on demand. Live and recorded revisions are shown separately; unknown checks and missing task revisions are explicit. Reads never publish reviews or merge PRs.

- Files right-click now includes Open in VSCode for the clicked file or folder, preserving its local/SSH execution host and rejecting workspace changes.
- All homes / secondmates consolidates the explicitly configured homes on the selected machine. Each task retains its origin; opening it switches to that home before any action. Freshness and unavailable homes are shown independently.
- Task history reads the durable Firstmate event ledger, including tasks whose worker no longer exists. Historical events remain separate from current state; duplicate delivery, partial files and bounded history are handled explicitly. History lookup also accepts archived task IDs.
- Task details now collect associated reports, native Craft files, verified PNG/text previews and whitelisted DBX result receipts. Hash changes, path escapes and mismatched manifests are refused; native sources stay distinct from previews.
- Worktree runbooks use explicitly configured argv, module directories and verified recipe hashes. Core owns detached jobs; durable exit status and output can be retrieved after leaving the client. The current SmartComex worktrees have Git diagnostics, documented model unit tests and API compilation profiles. Only diagnostics were executed during installation.
- Application previews are explicitly mapped to a task/worktree and an observed service directory. Check preview verifies the server listener identity and the client HTTP route before enabling Open application. Existing task-lab web previews were mapped; no server was started or restarted.

The [task workspace evidence](docs/task-workspace.md) records actual host/client checks and remaining platform acceptance.

- Captain-hold replies use a dedicated response page: write an answer, select a clearly marked outcome, then use the always-visible Send button. Unsent drafts persist per home/task; selecting an outcome never submits it.

- The toolbar Artifacts tab and task details share one task-resource viewer: reports, native files, inline verified PNG/text previews and DBX receipts. Choose a task when no verified worker is focused; held/completed tasks remain available.
- Application preview cards keep independent verification state and show loading, success or errors beside their own buttons. Open application checks or rechecks when needed before requesting the browser.
