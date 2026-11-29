# Integrations and ideas

## Recommended composition

Create and maintain an independent custom layout using Herdr's supported APIs, initially close to Herdr's native structure. Implement original fleet/character presentation inspired by Grand Fleet, then add Firstmate access and the VS Code bridge incrementally. Grand Fleet is not a required installation, code base, or fork. File/Git tools and other panels follow after validating the remote workflow.

| Reference | Role in this project | Project-specific limitation |
| --- | --- | --- |
| [Grand Fleet](https://github.com/tiago-peixoto/grand-fleet-herdr) | Visual inspiration for ships, characters, and status associated with real sessions. | Reference only; do not depend on its installer, modules, releases, or PR acceptance. |
| [Firstmate layout](https://github.com/FlitCatz/herdr-firstmate) | Board, decisions, dependencies, and worker access. | The recipe uses Unix tools and macOS operations; remote homes and heterogeneous clients require adaptation. |
| [Power Tools](https://github.com/stefanoginella/herdr-powertools) | Editor, search, explorer, Git/diff, actions, and external applications. | Module dependencies; media previews have platform requirements. |
| [Kanso](https://github.com/jlopezlira/herdr-kanso/tree/main/kanso) | PRs/checks/threads, agent feedback, worktrees, and services. | Comprehensive layout with coupled components; extracting modules requires checking dependencies. |
| [Lakris Fleet](https://github.com/Lakris2407/herdr-mods/tree/main/layout) | Queue, runners, quota, and operational status. | GitHub panel is a separate dependency; some functions are macOS-specific. |
| [herdr-ide](https://github.com/codexceed/herdr-ide) | File tabs, previews, and subagents. | Not embedded VS Code; local tool dependencies require per-OS assessment. |
| [Cockpit](https://github.com/quaresc/cockpit) | Associate agents, tickets, PRs, CI, deployments, and evidence. | Setup is documented for macOS/Linux; integrated browsing has platform restrictions. |
| [herdr-pkg](https://github.com/manastalukdar/herdr-pkg) | Record sources/commits, pins, and module updates. | Author-tested UI on Linux; CI on three operating systems does not prove visual acceptance. |

On 2026-11-29, `FlitCatz/herdr-pr-viewer`, an optional dependency referenced by the Firstmate layout, returned 404. Do not make the MVP depend on that address without checking its availability again.

## Layout regions

| Region | Proposal |
| --- | --- |
| Left | Fleets/workspaces and agents with real status and accessible text. |
| Center | Persistent terminals, splits, and files when needed. |
| Right | Contextual panel switching between Task, Files, Diff, PR, Data, and Artifacts. |
| Action bar | Open worktree in VS Code, open PR, open DBX, open artifact, and prepare feedback. |
| Footer | Branch, CI, connection, state freshness, and decisions awaiting intervention. |

Own one tab controller in the custom layout. Integrate selected components' commands/buttons instead of overlaying complete tab bars. Define link-handler priority: a `.md` file should not be captured by two different viewers without a clear rule. See the [visual design direction](visual-design.md) for the independently implemented presentation.

## VS Code and reviews

The button must open the selected agent's remote worktree through Remote SSH without creating a divergent local clone. Documentation example:

```text
code --remote ssh-remote+bigous-dev /PATH/TO/WORKTREE
```

The actual command depends on the SSH alias and available client launcher. Use the user's configured host without unsafe command concatenation. Compatible launchers can open files at a line/column; check options in the installed version.

Herdr can provide diff reading, checks, and feedback drafts. Publishing comments, submitting reviews, approving, and merging are separate operations. For the first review increment, use VS Code's GitHub Pull Requests extension for submission; do not label local notes as published reviews.

When returning feedback, include the file, line/context, and reviewed commit. If the agent has advanced the branch, indicate that feedback concerns an earlier revision. Power Tools documents local branch-review notes; Kanso documents reading threads/checks and sending issues to the agent.

## Additional prioritized ideas

| Idea | Value for SmartComex | Proposed initial implementation |
| --- | --- | --- |
| Evidence bundle per task | Review code, SQL, screens, and documents together. | Index with commit, checks, and file/preview links; no real data in the public repository. |
| Application preview per worktree | Inspect visual changes while the agent works. | Record the server port/URL and open a browser over VPN or an SSH tunnel. Do not assume an embedded browser. |
| Decision center | Surface tasks that need the team. | Prioritize Firstmate decisions and open the correct worker while preserving identity. |
| Runbooks and quick actions | Repeat builds, tests, and diagnostics without hunting for commands. | Per-repository catalog, explicit working directory, and observable results. Do not invent SmartComex commands. |
| Notifications while away | Learn about blockers, CI failures, or completed work. | Evaluate [ntfy](https://docs.ntfy.sh/) with a private/configured destination and messages without SQL or sensitive data. Do not enable sending during this phase. |
| Queue of next requests | Capture ideas without interrupting a worker. | Evaluate Fleet's Queue and Firstmate's inbox; choose one source of truth. |
| Schema map for review | Understand the impact of database changes. | DBX exports DBML/documentation; attach a sanitized analysis version to the task. |
| Craft artifact station | Review native files and exports together. | Artifact manifest, previews, and an action to open the editor on the appropriate host. |
| Server health | Distinguish busy agents from memory/disk/service constraints. | Summarized executor metrics; do not confuse them with laptop load. |
| Pinned packages | Reproduce and roll back the team's environment. | Evaluate herdr-pkg; record the commit and owner of each customization. |

Notifications, CI, browsing, and telemetry are candidates, not installed integrations. The MVP does not require Kubernetes, a new agent orchestrator, or recreating a complete editor.

## Visual design and distribution

Use readable names, visible shortcuts, and textual status alongside animations. Preferences must allow reduced motion and preserve contrast in light/dark themes.

Separate the functional shell from the theme and create original artwork for this project. Grand Fleet remains a design reference, not an optional installation requirement. The final character style and degree of SmartComex branding are still open. Do not copy Grand Fleet assets or treat its code license as permission to reuse characters and illustrations.
