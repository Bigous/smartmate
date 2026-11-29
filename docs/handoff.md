# Smart Mate — session handoff

Last updated: **2026-11-29**. This file is the starting point for the next session. Recheck Git and runtime state before acting; this is a session snapshot, not a claim that external environments remain unchanged.

## Immediate context

The resumed session confirmed that the workspace is now `smart-mate`. The chosen
project name is **Smart Mate** (`smart-mate`). The agent did not perform the rename.

All repository content is in English. Conversation with the user may remain in Portuguese. All internal documentation links are relative. Occurrences of `herdr-firstmate` in external GitHub links refer to FlitCatz's separate reference project, not this repository.

## Confirmed requirements and decisions

- Build our own Herdr layout and visual implementation, inspired by Grand Fleet's fleet/character presentation.
- Do not fork Grand Fleet or make operation depend on its code, installer, generated modules, releases, or PR acceptance. The user explicitly rejected that maintenance arrangement.
- Use original visual assets; the final character style and palette remain open.
- Preserve the remote development model: Firstmate and development run on `bigous-dev`, accessed through VPN/SSH, so work continues when clients disconnect or change computers.
- Support Windows for the user, macOS for Felipe, and Ubuntu for Jacó and Klumpp.
- Integrate task context with files/editing, Git diffs, PRs/reviews/checks, and the same remote worktree in VS Code.
- Include DBX for database analysis and script application. Its deployment location, engines, and effective policies still need discovery.
- Include Craft applications/MCPs available locally and in Firstmate environments. Associate native files, exports, revisions, and execution hosts with tasks.
- Keep the repository suitable for eventual publication without personal configuration, credentials, real database output, or customer artifacts.

## Files already prepared

| File | Purpose |
| --- | --- |
| [README](../README.md) | Public-facing identity, planned behavior, and honest implementation status. |
| [Agent instructions](../AGENTS.md) | Persistent context, language policy, and implementation constraints. |
| [Documentation index](README.md) | Entry point to all technical planning documents. |
| [Architecture](architecture.md) | Persistent execution, identities, transports, and configuration boundaries. |
| [Integrations](integrations.md) | Compared projects and additional workflow ideas. |
| [Visual design](visual-design.md) | Independent implementation direction and first prototype outline. |
| [DBX](dbx.md) | Topology options, script workflow, and traceable results. |
| [Craft](craft.md) | Application catalog, execution/review separation, and artifact workflow. |
| [Cross-platform support](cross-platform.md) | Three-client requirements and pending acceptance matrix. |
| [Decisions](decisions.md) | Confirmed decisions, proposals, and open questions. |
| [Roadmap](roadmap.md) | P0–P6 milestones and exit criteria. |
| [Validation](validation.md) | Functional scenarios and evidence requirements. |
| [References](references.md) | Research sources and limits of observations. |
| [P0 inventory](inventory.md) | Current local/SSH metadata evidence and remaining continuity checks. |
| [Executor probe](../scripts/executor_inventory.py) | Read-only Linux process/home/runtime metadata probe; raw output is private. |
| [Core/Desktop prototype](prototype.md) | Initial native layout/action, laboratory configuration, and verification limits. |

The root also contains `.gitignore` and `.gitattributes` for private/runtime exclusions and line-ending handling.

## Actual implementation and Git state

- Documentation, a read-only Python executor inventory probe, an owned native layout, and a VS Code folder-action panel have been implemented. No installer or end-to-end remote integration is available.
- No server configuration, Firstmate backend, database, or Craft document was changed. Only a private local app home was staged for the prototype; the daily app configuration was preserved.
- Initial local and remote metadata inventory was performed. P0 remains partial; no continuity test or cross-platform functional acceptance has been completed.
- Before the initial commit, Git reported **no commits yet on `master`**, all project files **untracked**, and **no remote configured**. The user subsequently authorized the first commit containing the documentation, inventory probe, and initial Core/Desktop prototype. Consult Git for the current commit/status; publication was not requested.
- No upstream fork was created. No subagents were used.

## Research findings to retain

- Herdr Desktop uses Core/`hc`; Herdr TUI/`herdr` uses a separate runtime. Do not assume existing TUI workers appear automatically in Desktop.
- The consulted upstream Firstmate `hc` backend was experimental and refused `--secondmate` spawns. Verify the installed backend, active `FM_HOME`, `HC_SESSION`, versions, and secondmate needs before changes.
- The Windows client was observed earlier in this conversation with Herdr App 0.1.18, Core 0.1.22, and VS Code extensions for GitHub PRs, Remote SSH, and WSL. This says nothing about current remote versions or working connections.
- FlitCatz's Firstmate board recipe contains Unix/macOS assumptions and has not been validated here for a remote home with a Windows client. Its separate `FlitCatz/herdr-pr-viewer` dependency returned 404 during research.
- Power Tools and Kanso remain integration references. Reuse of individual non-Grand-Fleet modules is still a case-by-case decision, not a requirement to install complete layouts.
- DBX Desktop/CLI/MCP/Web are distinct. Prefer documented CLI/MCP interfaces; its HTTP API is documented as internal. Remote UI calls do not automatically open a local client window.
- Craft tool namespaces were exposed in this session, but applications, versions, headless support, formats, and operation on each host remain unverified. Discover again in the next session.

## Recommended next session

1. Confirm the current workspace is the renamed `smart-mate` repository and inspect Git status without discarding files.
2. Read this handoff, AGENTS.md, architecture, decisions, and roadmap.
3. Read [P0 inventory](inventory.md) and [prototype](prototype.md). The user confirmed Core/`hc` + Desktop as the target despite currently having a secondmate; D012 says this temporary upstream limit must not block new implementation. Do not migrate or restart workers.
4. The initial layout and VS Code folder action exist. Populate laboratory remote context and validate actual editor opening, then finish task/home/worktree binding and controlled continuity. The current empty-state preview is not functional proof.
5. Add original fleet visuals and the remote board incrementally; associate DBX and Craft with the same task/executor identity.

Future operational work must follow the user's actual request. Saving this context does not itself request deployment, remote restarts, SQL execution, commits, or publication.

## Checks completed during documentation work

Relative Markdown links, balanced code fences, and whitespace were checked. Documentation was scanned for superseded Grand Fleet reuse plans and old Portuguese filenames. Runtime checks, remote persistence tests, SQL fixtures, and Craft rendering have not been run.

## Resumed P0 work

The SSH metadata probe ran successfully against the existing executor. Its raw
JSON is stored at `.local/executor-inventory.json` and was confirmed ignored by
Git; it contains personal runtime identifiers and must not be published. The
sanitized inventory records local/remote versions, configured backend, observed
Core socket context, supervision, and DBX/Craft limits. The probe does not start
Core, spawn workers, read task bodies, or inspect database connections. At that
discovery point, Git had no commits or remote. No existing daily app settings or remote files were changed.

Separate read-only task checks found both `herdr` and `hc` records. The sampled hc
task is live in `default`; its worker process's current directory matches the
recorded worktree, although the terminal's top-level `cwd` does not. Use the
inventory's reconciliation notes before implementing a launcher. No input was
sent to any existing worker, and no continuity test has been run.

## P1 component and user steering

The user explicitly chose to proceed as an hc/Desktop system, anticipating
future upstream secondmate support. This is now a confirmed architecture
decision, not a reason to invent existing support or migrate current tasks.

The owned layout and `smart-mate-context` module are in this repository. Four
Node resolver test groups and `herdr-app check` passed. A separate local app home
using Core session `smart-mate-lab` loaded the layout without reported errors;
the empty-state screenshot at `.local/smart-mate-lab.png` was visually inspected.
No executor was added to this lab and the VS Code action has not been clicked
against a real worker. Private configuration/evidence remains ignored. See the
prototype guide for available behavior and pending V04 validation.

The laboratory window was closed after verification; its private staged files
remain. A final daily-app status check still reported the `main` layout with no
errors. The user subsequently authorized the initial local commit. No push,
remote creation, release, or publication was requested.
