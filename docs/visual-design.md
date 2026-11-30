# Visual design direction

## Confirmed direction

The 2026-11-30 D015 revision prioritizes operational context over decoration.
Use machine-grouped native workspaces with Git context, global agents grouped
by status, persistent Settings/Add machine and an owned integrated title row.
The harbor and large pixel-art rows below are historical, with sources retained
for optional future use. Current evidence and pending Windows interaction checks
are in [UX review](ux-review.md).

Build an original visual layout in this repository, inspired by Grand Fleet's way of representing workspaces as fleets and agents as characters. The implementation belongs here and must not require a Grand Fleet fork, installation, generated module, release, or upstream contribution.

Use Herdr's supported APIs for actual sessions, focus, navigation, and agent status. Preserve native terminal behavior and the persistent remote workflow. The visual layer presents work; Firstmate continues to coordinate it.

## Proposed presentation

| Element | Visual role | Operational role |
| --- | --- | --- |
| Workspace/fleet | Ship or fleet scene with a readable name. | Select the correct remote workspace. |
| Agent/character | Original character or avatar with visible status. | Focus the associated agent or worker terminal. |
| Coordinator | Distinct appearance when Firstmate identity is verified. | Open the coordinator or its task board. |
| Task panel | Clear task, branch, worktree, and pending decisions. | Maintain context across code, PRs, DBX, and Craft. |
| Artifact entry | Preview and native-file identification. | Open the result in the appropriate viewer or editor. |

The exact characters, art style, palette, and SmartComex branding are still design choices. Do not treat a particular franchise or character roster as an approved requirement.

## Status and interaction

- Animate only from observed agent status; show a textual label as well.
- Distinguish unavailable/stale status from idle, working, done, blocked, or error states actually reported by the source.
- Keep task outcome separate from agent activity: a completed turn does not prove tests passed, SQL was applied, or a PR was approved.
- Preserve direct terminal input, keyboard navigation, and obvious focus indicators.
- Support reduced motion, legible contrast, and compact windows across Windows, macOS, and Ubuntu.
- Keep the code/review area usable when decorative regions are collapsed.

## Implementation boundaries

Own the layout, tab/panel controller, visual components, and theme assets here. Avoid another layout's generated source as the foundation. External interfaces such as Firstmate, DBX, and Craft remain integrations with their own versions and capabilities.

Keep presentation separate from task identity and remote transport so visual changes do not require rewriting workflow integrations. Prefer a simple static visual first, then add animation after status mapping and navigation work reliably.

## First visual prototype

1. Use an isolated Herdr app home and the supported native layout structure.
2. Render one workspace and a small set of agents with original placeholder artwork.
3. Connect navigation and status to a controlled real test session.
4. Check focus, terminal input, disconnected state, and reduced motion on all three client systems.
5. Refine the artwork after the remote MVP and basic interaction pass validation.

The requested animated pixel-art style now uses original maritime ships/crew.
One compact owned toolbar and focused panels preserve terminal space. Native
loops animate scenery and observed activity; unknown activity stays static.
The local Motion setting stops the loops. Independent review approved large
and 1280×800 captures within screenshot scope; see [UX review](ux-review.md).
Full keyboard/accessibility/platform acceptance and final art direction remain
open. No Grand Fleet code/sprites or One Piece assets were copied.
