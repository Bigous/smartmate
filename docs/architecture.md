# Architecture

## Context and boundaries

The user confirmed that development and Firstmate run on `bigous-dev`, accessed over SSH within the VPN. Windows, macOS, and Ubuntu are clients of a remote execution environment that must remain available without the original computer.

The [initial P0 inventory](inventory.md) observed Debian 13, a process-referenced
Firstmate home configured for `hc`, and systemd user supervision with lingering.
Task/session/worktree reconciliation, database topology, Craft capability tests,
and team ownership policy remain pending. Metadata discovery does not establish
continuity across client disconnects.

## Proposed responsibilities

The custom layout, visual presentation, and integration composition are owned by this repository. Use Herdr's supported APIs and destination-version documentation as the implementation foundation. Grand Fleet supplies visual inspiration only; its installer, generated modules, and releases are not part of the dependency chain.

Existing Herdr, Firstmate, VS Code, DBX, and Craft interfaces remain external dependencies. Independence from Grand Fleet does not mean reimplementing those applications. Any reusable integration module is evaluated separately for portability, maintainability, and licensing.

| Layer | Responsibility | Durable state |
| --- | --- | --- |
| Herdr client | Fleet, terminals, panels, actions, and local preferences. | Client layout and preferences. |
| Remote Herdr Core | Sessions and terminals exposed to Desktop over SSH. | Session state according to the installed version. |
| Remote Firstmate | Planning, tasks, workers, and coordination. | Active Firstmate home. |
| Remote worktrees | Task code and files. | Git and checkout files. |
| VS Code client | Full editor connected to the same remote worktree. | Personal preferences; code remains remote. |
| DBX | Connections, analysis, and script execution on the selected host. | DBX's own storage and policy. |
| Craft | Document editing and artifact export. | Native files and exports, beyond the MCP session. |
| GitHub | PRs, published reviews, and checks. | Repository and platform state. |

## Terminal runtime

Herdr Desktop/`herdr-app` uses Herdr Core/`hc`; Herdr TUI/`herdr` uses another runtime. Connecting a machine over SSH does not convert TUI workers into Core sessions. This separation is documented in the [Firstmate hc backend guide](https://github.com/kunchenguid/firstmate/blob/main/docs/hc-backend.md) and discussed in the [Herdr issue](https://github.com/herdrdev/herdr-app/issues/63).

The user has selected Core/`hc` and Desktop as the implementation target (D012).
The installed adapter remains experimental and refuses `--secondmate`; the user
accepts this temporary limit for prototype development and expects future
upstream support. Build the new integration for hc; preserve existing workers
and recheck capability before actually spawning secondmates.

For `hc` workers, align the Core session and task/home/workspace labels; confirm the installed version's contracts. Do not assume `HC_SESSION=default` is the active session.

## Context identity

Each panel/action should carry these conceptual fields when available:

| Field | Purpose |
| --- | --- |
| Machine identity and remote user | Distinguish identical paths on different servers/accounts. |
| Firstmate home/namespace and task ID | Avoid collisions between installations and coordinators. |
| Terminal/agent | Route focus and feedback. |
| Repository, worktree, and branch | Open and edit the correct checkout. |
| Reviewed commit and PR | Bind review feedback to the revision actually examined. |
| DBX profile, database, and scope/tenant when applicable | Identify query targets and boundaries. |
| Craft app, host, document session, and path | Open the correct document on the correct executor. |
| Source and last-read timestamp | Show freshness and connection loss honestly. |

The initial schema-version-1 metadata and attachment adapters implement part of
this contract. See the [laboratory guide](prototype.md) for supported fields,
explicit machine/home selection, worktree binding and validation limits. Multiple
configured homes on one executor have separate caches and action identity; the
[consolidated view](task-workspace.md) does not merge equal task IDs.
Database execution policy and complete collaboration semantics are not supplied
by the visual adapter. Environment fields must not contain credentials.

## State and transport

- Read tasks from the Firstmate source through a remote adapter; do not copy the entire home to clients.
- Run remote operations through Herdr/Core's supported transport with an explicit machine. Do not use local `exec` to read a remote `/home/...` path.
- Width, animation, and shortcut preferences may be local; task status must not exist only in one client's browser/panel.
- Keep the last snapshot with a stale indicator; after reconnection, reconcile identities before enabling actions.
- Craft sessions and SQL results must not be the only copy of the work. Save appropriate files and evidence on the server.
- Installing an MCP on a client does not make it available to remote Firstmate. Configuration and discovery happen per executor/harness.

## Continuity and collaboration

The acceptance criterion is to shut down client A and resume on client B with the same worker and its progress. Closing a terminal is a different action from disconnecting a client and may terminate processes.

Investigate existing server supervision before proposing persistent services or logout settings. Persistence across server reboot is a separate, unconfirmed requirement; it needs a recovery plan and does not imply an in-flight SQL query survives reboot.

Do not assume the team shares one Unix account. Define accounts, repository permissions, Firstmate homes, and task ownership. If two people access the same coordinator, avoid duplicate commands or simultaneous responses to the same decision.

## Public and personal configuration

The future distribution will contain the layout, adapters, examples without secrets, and version references. Host, SSH user, paths, ports, DBX connections, and Craft binaries will be personal parameters. `bigous-dev` is the current environment's alias; another user must be able to replace it.

Do not synchronize sockets, passwords, SSH keys, state databases, query history, or real documents through layout installation. Git suits shareable code and documentation; large/private artifacts need their own storage and retention policy.
