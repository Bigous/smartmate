# SmartMate (`smart-mate`)

[Public GitHub repository](https://github.com/Bigous/smartmate)

A visual workspace for developing and improving **SmartComex.io**, bringing Herdr, Firstmate, VS Code, DBX, and the Craft applications into a workflow accessible from Windows, macOS, and Ubuntu.

The project provides an independently composed workspace with direct access to each task's code, database work, pull requests, and artifacts. This repository owns the layout and its toolbar/controller, while reusing selected native Herdr navigation modules. Grand Fleet is a design reference, not a fork or runtime dependency.

**Current status: working Windows laboratory and daily installation, with partial roadmap acceptance.** A single custom title row combines SmartMate, tabs, task actions and window controls. Native machine/workspace navigation, agent status groups, Settings and Add machine restore operational context; the decorative harbor and large sprites are absent from the current layout. Tasks reads the official Firstmate snapshot with Needs attention, In progress, Queued and Completed groups, plus task details, dependencies and guarded captain-hold responses. Verified context, VS Code actions, editing, Git/review drafts and Data/Artifacts records are available. Forty-two Node groups pass on Windows and 20 Python tests pass on Debian WSL with the upstream fixture configured; earlier Windows/Debian and visual evidence has the limits recorded in [UX evidence](docs/ux-review.md) and the [execution report](docs/execution-report.md). This is not a production or three-platform release.

![SmartMate fictional native demonstration](preview.png)

The capture uses only fictional task/file/status data. See the [reconstruction recipe](RECIPE.md) and [gallery preparation notes](docs/gallery.md).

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

## Workspace areas

| Area | Available behavior |
| --- | --- |
| Navigation | Machine-grouped workspaces, Git context, native agent status groups, Settings and Add machine. |
| Tasks | Scoped Firstmate snapshots, decisions/dependencies, Inbox, catch-up, history and configured-home selection. |
| Code | Files, small edits, search, diffs and Remote SSH opening of the same worktree in VS Code. |
| Review | Revision-bound local drafts and on-demand recorded PR/check evidence; no review publication or merge. |
| Data | Task-bound DBX receipts and an optional local DBX launcher; SQL execution remains an external authorized workflow. |
| Artifacts | Native/preview records, reports and verified inline PNG/text previews shared with task details. Craft document sessions remain external. |
| Operations | Reviewed worktree recipes as durable Core jobs, plus verified routes to existing application previews. |
| Continuity | Persistent server work and retrievable job/artifact evidence, with the physical multi-client/platform limits recorded in the validation docs. |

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
Copy Relative Path, Copy Full Path and Open in VSCode, available on files and folders. Relative
paths start at the displayed folder; full paths refer to the file's execution host.

Changes must preserve the working environment and record what was actually validated. The layout/controller and original retained artwork are maintained in this project. Reference projects retain their own licenses; visual inspiration does not imply copying their code or assets. This repository has not yet chosen a license for its own content.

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

## Herdr Gallery

The layout, owned modules, [RECIPE.md](RECIPE.md) and native [preview.png](preview.png) are prepared for gallery discovery. The `herdr-layout` topic has not been activated as part of this preparation. [Capture and publication steps](docs/gallery.md) keep the indexing trigger separate from reviewing the assets.

## Daily productivity

- Attention center combines current task decisions with recently inspected failed PR/validation checks and runbook jobs. Failure observations expire after 90 seconds and remain source/generation scoped; checks and job reads are on demand.

- Favorites / Recent keeps pinned tasks and configured applications per machine/home/session. Editor keeps file favorites/recent paths per worktree/task. Lists are client-persistent and bounded; opening revalidates current targets, and application mappings still require preview verification.

- Editor > Find files searches Git-tracked and nonignored untracked paths in the current worktree, with accent-insensitive terms and up to 100 results. Open here preserves unsaved drafts; VS Code uses the verified host/worktree. External symlinks and changed-worker results are refused.

- Task > Delivery summary reads Git branch/revision/changed paths, PR/checks, validation, verified attachments and worktree job results in one view. Each unavailable section stays explicit, revision mismatches remain visible, and observations become stale after 90 seconds. Refresh is read-only and never declares a task delivered.

- The footer connection indicator and Tasks > More > Connection separate Core disconnection, identity-read errors, official Firstmate-read errors and stale observations. Diagnostics shows last successful read times and offers read-only retry; it does not restart workers or guess whether VPN/SSH caused a disconnect.

- Tasks > More > View preferences offers compact task cards and panel/sidebar width controls. Widths, visible panel and task/artifact view persist per workspace; task filters, search and inspected task additionally retain home/session scope. Restoring a view never submits a draft or opens a worker automatically.

- Tasks supports native pane focus, Up/Down/Enter list navigation, Escape to return, task-search focus and command-palette navigation. Keyboard help lists the supported paths. Answer editors keep their own keys and never submit through navigation. Narrow headers provide a scrollable tool strip and editor controls wrap. Full platform accessibility acceptance remains open.

See [productivity behavior and acceptance](docs/productivity.md) for entry points, persistence and validation limits.
