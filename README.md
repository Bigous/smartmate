# Smart Mate (`smart-mate`)

A visual workspace for developing and improving **SmartComex.io**, bringing Herdr, Firstmate, VS Code, DBX, and the Craft applications into a workflow accessible from Windows, macOS, and Ubuntu.

The project aims to provide an independently implemented, Grand Fleet-inspired interface: workspaces represented as fleets and agents as characters, with direct access to each task's code, database work, pull requests, and artifacts. This repository owns the layout and its visual behavior; Grand Fleet is a design reference, not a fork or runtime dependency.

**Current status: partial P0 inventory and an initial Core/Desktop prototype.** A read-only executor probe has been run over SSH; see the [observed environment](docs/inventory.md). An owned layout and a context panel with a VS Code folder action are implemented; resolver tests and an isolated Windows empty-state rendering passed. The populated action and remote editor opening remain untested. See [prototype setup and evidence](docs/prototype.md). There is no installer or validated release for any operating system; the broader features below remain planned.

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

There is no automated installer. The [prototype guide](docs/prototype.md) describes manual isolated staging and configuration. Opening the same real remote worktree in Herdr and VS Code remains an unvalidated milestone. Consult the [roadmap](docs/roadmap.md) before installing components.

Changes must preserve the working environment and record what was actually validated. The visual implementation and artwork will be created for this project. Reference projects retain their own licenses; visual inspiration does not imply copying their code or assets. This repository has not yet chosen a license for its own content.

Primary references: [Herdr](https://herdr.dev/), [Firstmate](https://github.com/kunchenguid/firstmate), [Grand Fleet](https://github.com/tiago-peixoto/grand-fleet-herdr), [DBX](https://github.com/t8y2/dbx), and [VS Code Remote SSH](https://code.visualstudio.com/docs/remote/ssh). See [Integrations](docs/integrations.md) for the detailed comparison.
