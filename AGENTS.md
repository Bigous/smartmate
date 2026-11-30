# Agent context and instructions

## Project identity and session handoff

The project is **SmartMate**, with repository/folder name `smart-mate`. The resumed session confirmed the folder rename. Discover the current workspace root instead of hardcoding its previous path. `FlitCatz/herdr-firstmate` in research links is a separate external project and must not be renamed.

Read `docs/handoff.md` first when resuming. It records the last session's state, confirmed decisions, remaining work, and verification boundaries.

## Objective

Build an independently implemented visual Herdr workspace for SmartComex.io development, combining Firstmate, original fleet visuals inspired by Grand Fleet, VS Code, DBX, and Craft applications/MCPs. The user wants practical tools available in task context: view and edit files, open PRs, perform reviews, analyze databases, and produce artifacts.

## Repository language

Maintain all repository content in **English**, including README files, documentation, agent instructions, comments, filenames, and future user-facing interface text unless explicitly requested otherwise. Keep proper names and external identifiers unchanged. Conversation with the user may remain in Portuguese.

## Initial reading

1. Read `docs/handoff.md`, `README.md`, `docs/README.md`, `docs/architecture.md`, and `docs/decisions.md`.
2. Consult `docs/roadmap.md` for the next increment and `docs/validation.md` for expected evidence.
3. Read the documentation for the integration you will change.
4. Check `git status` and preserve existing changes. Do not assume the repository still contains documentation only.

## Context confirmed by the user on 2026-11-29

- Firstmate and the development environment run on `bigous-dev`, accessed through Herdr over VPN and SSH.
- This topology supports continued work when switching computers or disconnecting a client.
- The user uses DBX for database analysis and script execution.
- Craft applications and their MCPs are used on this workstation and in the Firstmate environments.
- Required clients: Windows for the user, macOS for Felipe, and Ubuntu for Jacó and Klumpp.
- The user explicitly chose an independent layout inspired by Grand Fleet instead of a fork or dependency on that project's code. Own the visual implementation here; do not make delivery depend on its releases or acceptance of upstream PRs.
- The user chose the name `smart-mate` and will rename the folder outside this session.
- The user authorized creating README files, documentation, and this file, and requested English throughout the repository. Installing the layout, changing the server, publishing the repository, and executing SQL were not requested for this documentation phase.

## Initial state

During the resumed session on 2026-11-29, the user confirmed that Core/`hc` and
Herdr Desktop are the target architecture. The user currently has a secondmate
and knows hc cannot spawn secondmates yet; this temporary limit must not block
SmartMate implementation. Design new integrations for hc/Desktop, retain the
compatibility caveat, and do not migrate or restart existing workers. Repository
implementation and an isolated local prototype have now begun; consult the
handoff and inventory instead of treating the historical baseline as current.

The user subsequently requested autonomous execution while away. Implementation
now includes a populated Windows lab, isolated remote worker/recovery tests,
editing/review backends, fixture DBX/Craft pilots and a hash-recorded installer.
Read docs/execution-report.md for actual acceptance boundaries. This broad
request does not identify a production SQL target/tenant, a PR publication
fixture, a notification destination, or a license; do not guess those values.
The canonical context resolver is src/context.js; scripts/build.mjs creates
self-contained owned copies because Herdr refuses sibling-module imports.
The earlier pixel-art iteration requested compact actions and screenshot-driven
review. On 2026-11-30 the user prioritized the default sidebar's operational
information and controls over decorative pixel art (D015). The current layout
composes native spaces/agents and the workspace-chrome footer individually,
with one owned title-row toolbar/controller. Read docs/ux-review.md. Keep machine
grouping, status groups, Settings/Add machine and source-scoped Pending/All
tasks; avoid restoring the harbor or tall context header. src/sprites.js and
src/firstmate_snapshot.py remain canonical build inputs. Task polling must not
depend on task-panel visibility. Windows header drag/Snap and other clients
still require manual acceptance.

The latest D016 task increment supersedes Pending/All with official snapshot
groups and view-only details. Read docs/firstmate.md before changing the board.
src/firstmate_fleet.py is another canonical build input. Keep fleet polling
independent of hc identity polling; preserve schema/home/generation checks and
observation budgets. Do not infer decisions from status-log prose or equate
backlog completion with delivery. The later six-increment workflow adds explicit
Inbox submission and formal captain-hold responses through src/firstmate_actions.py.
Read docs/firstmate.md before changing actions. src/tasks.js is canonical and
built into module-local copies. Never auto-submit a response, release a hold by
default, retry an uncertain decision, or conflate PR checks with a saved task
revision. Manual action-form and other-client acceptance remain open.

The subsequent task-workspace increment supports explicitly configured homes
on the same executor, durable ledger history, task reports/artifacts/data,
Core-owned runbook jobs and verified preview mappings. Read docs/task-workspace.md.
Canonical inputs additionally include src/firstmate_history.py,
src/firstmate_resources.py, src/firstmate_runbooks.py and src/firstmate_previews.py.
The latter two are build fragments combined with the resource guards. Never
use local process detachment as proof of Core job continuity; the real test
required hc run --no-parent --outlive-parent --no-notify. Runbook argv and preview
routes come only from personal configuration, never remote artifact manifests.

At the original documentation baseline on 2026-11-29, only documentation and Git housekeeping files existed, with no implemented integration. That baseline is superseded by the resumed-session handoff. The original analysis observed Windows Herdr 0.1.18, Core 0.1.22, and VS Code extensions for PRs, Remote SSH, and WSL; consult the inventory for current observations and their limits.

## Architecture rules

- Herdr Desktop uses Herdr Core/`hc`. Herdr TUI/`herdr` is a separate runtime. Do not promise automatic session imports between them.
- Confirm the backend, active `FM_HOME`, `HC_SESSION`, host, and Firstmate version before any remote change. A Firstmate checkout is not necessarily its active home.
- The upstream `hc` backend is documented as experimental and refuses `--secondmate` spawns in the source consulted. Recheck this limit before depending on it.
- Do not restart Firstmate/Core or migrate active workers as a side effect of installing visuals.
- FlitCatz's Firstmate board has not been validated by this project for reading a remote home from a Windows client. Design and test the remote transport.
- Implement and maintain this project's layout and visual behavior in this repository. Grand Fleet is a design reference only; do not install it as a prerequisite or create a parallel fork as part of this plan.
- Use one tab/panel controller per layout. Evaluate selected external integration modules separately; do not combine complete layouts or import Grand Fleet's generated modules as the project's base.
- Do not edit Herdr's shipped modules directly. Create owned copies and read the destination installation's `AGENTS.md` before changing it.
- Do not present an internal editor as embedded VS Code. Open the same worktree through Remote SSH when full editor capabilities are needed.

## DBX and Craft

- DBX Desktop, CLI, MCP, and Web are distinct surfaces. Confirm where connections, drivers, policies, and processes live before choosing an integration path.
- Prefer documented CLI/MCP interfaces over coupling to DBX's internal HTTP API.
- Do not execute database queries or scripts to validate this documentation. For future operational tasks, honor the authorization and scope already provided; clarify only material gaps concerning targets or effects.
- Never put passwords, tokens, real dumps, private connections, or sensitive results in Git, examples, connection notes, or public logs.
- Discover each Craft application's commands through its own MCP. Tool availability does not establish an open application, headless support, or success on another machine.
- Distinguish document sessions, execution hosts, native files, and exported previews. Document IDs are valid only in the server/process that issued them.
- Precise changes to existing artwork should preserve the original and use the appropriate editor. Do not replace a targeted edit with generative recreation without a reason.
- Do not let two workers edit the same shared Craft document simultaneously; assign ownership or use working copies.

## Working approach

- Proceed autonomously with reversible actions within the request. Do not turn these documents into repeated confirmation gates.
- Do not install every reference module at once. Deliver small increments in an isolated configuration.
- Document tested platforms and functions, versions, limitations, failures, and actual results.
- `herdr-app check`, builds, and MCP discovery are partial checks; they do not prove reconnection, editing, persistence, or functional review.
- In documentation, distinguish `user-confirmed`, `upstream-documented`, `proposed`, and `validated in this project`.
- Update the README when available behavior changes; update decisions and the roadmap when direction changes.
- Do not invent URLs, commands, deep links, native formats, or capabilities. Consult documentation and tool discovery.
- Keep examples portable, pass arguments separately, and make remote paths explicit; avoid constructing shell commands by concatenating untrusted text.
- Match checks to the change. For documentation, verify local links and whitespace; for runtime changes, execute the relevant scenarios in `docs/validation.md`.

## Publication and continuity

Do not create a commit, push, release, or license based on assumptions. Record completed work and remaining items in the roadmap; do not describe planned features as delivered. Versioned documentation is the shared context across sessions and must not depend on an agent's personal memory.
