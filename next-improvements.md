# Next improvements

SmartMate backlog based on the layout discussion, the
[Herdr Gallery](https://herdr.dev/gallery/), and published Orca workflows.
Firstmate owns task and worker lifecycle on the executor. Orca entries propose
independent SmartMate implementations.

## Priority table

Order within each tier reflects expected benefit in daily use and dependence
on existing features. The delivered row records the earlier backlog items.

| Priority | Order | Improvement | Expected benefit |
| --- | ---: | --- | --- |
| High · delivered in v0.3.0 | 1 | [Compare screenshots and data revisions](#compare-screenshots-and-data-revisions) | See image and data changes in the existing docked preview. |
| High · delivered in v0.3.0 | 2 | [Open PDFs and HTML reports next to the terminal](#open-pdfs-and-html-reports-next-to-the-terminal) | Inspect generated reports from the same CLI or task. |
| High · delivered in v0.3.0 | 3 | Screenshot and artifact contact sheet (Gallery 13) | Find the right output quickly when a task produces many screenshots. |
| Medium | 4 | [Preview GitHub links from agent output](#preview-github-links-from-agent-output) | Read PR status and checks in context. |
| Medium | 5 | [Add a keyboard-first jump palette](#add-a-keyboard-first-jump-palette) | Jump across tasks, tabs, previews, and files. |
| Medium | 6 | Branch review with progress (Gallery 11) | Keep track of which changes you have already reviewed. |
| Medium | 7 | Contextual toolbar actions (Gallery 6) | Put the current task's most useful actions within reach. |
| Medium | 8 | Editor syntax and save controls (Gallery 4) | Finish platform shortcut and save-state polish around the existing editor. |
| Medium | 9 | Project notification inbox (Gallery 8) | Triage task events across projects. |
| Medium | 10 | Task-aware tab names (Gallery 10) | Recognize a worker's task and branch from its tab. |
| Later | 11 | [Capture visual feedback from a running application](#capture-visual-feedback-from-a-running-application) | Attach precise UI feedback to a task. Prototype after the preview improvements. |
| Later | 12 | [Browse task history and verified handoffs](#browse-task-history-and-verified-handoffs) | Locate previous work and reconnect it to the correct report or worker. |
| Situational | 13 | Project folders under each machine (Gallery 9) | Organize executors that host many spaces. |
| Situational | 14 | GitHub issues in task context (Gallery 12) | Surface linked issue context for repositories using GitHub Issues. |
| Delivered | — | Visible pane focus, task details beside the terminal, file icons and Git status, Changes and staging, delivery delta (Gallery 1, 5, 2, 3, 7) | Available in the layout source. |

## Existing Herdr Gallery and layout proposals

The original item numbers below are retained for reference.

### Panel focus and development tools

1. **Visible pane focus.** When multiple panes are open, give each a thin border that follows actual mouse and keyboard focus. Use the Herdr theme's focus and neutral border colors, with light blue and gray as fallbacks. Round the corners where supported and keep content in place as focus changes.
2. **File icons and Git status.** Add file-type icons and distinguish modified, new, deleted, and conflicted files in the tree with both color and a status letter. [herdr-mIDE](https://github.com/SOUMITRO-SAHA/herdr-mIDE#whats-inside)
3. **Changes and staging.** Group tracked and untracked files, show partial staging, and support explicit staging by file or group. Give additions and deletions distinct backgrounds and line numbers. Commit only explicitly staged changes. [herdr-mIDE](https://github.com/SOUMITRO-SAHA/herdr-mIDE#whats-inside)
4. **Editor syntax and save controls.** Highlight syntax, show unsaved changes, and provide a visible Save button and a focused-editor shortcut on each platform. Use the Herdr theme for controls and semantic colors for Git, diffs, and syntax. [herdr-mIDE](https://github.com/SOUMITRO-SAHA/herdr-mIDE#whats-inside)

### Task workflow

5. **Task details beside the terminal.** Open a collapsible panel with task status and links to the worker, worktree, PR, and artifacts while keeping the terminal visible.
6. **Contextual toolbar actions.** Show up to two actions for the selected task, such as Respond for a blocked task, Focus worker during execution, or Open PR when a PR is recorded.
7. **Delivery delta since the last review.** Extend Catch-up with changes inside a task, including new commits, changed check results, and updated artifacts.
8. **Project notification inbox.** Filter decision requests, failed checks, and review-ready deliveries by project and event type. Keep task history and open the relevant event directly.

### More ideas from the Herdr Gallery

9. **Project folders under each machine.** Add collapsible groups for spaces with optional rules based on project paths on that machine. [Herdr Space Folders](https://herdr.dev/layouts/jankeesvw/herdr-space-folders/)
10. **Task-aware tab names.** Suggest a short title from the linked task and show the branch when it helps distinguish tabs. Respect manually named tabs. [Tab Autoname](https://herdr.dev/mods/OliverRC/herdr-tab-autoname/)
11. **Branch review with progress.** Open a split diff with a changed-file tree, word-level highlights, and per-revision viewed markers. Allow copying line-anchored review notes for the worker. [snappy-diff](https://herdr.dev/mods/duartecaldascardoso/caldas-stack--snappy-diff/)
12. **GitHub issues in task context.** Show issues from the verified worktree's repository and surface the issue linked to the selected task first. [Herdr Issues](https://herdr.dev/layouts/jankeesvw/herdr-issues/)
13. **Screenshot and artifact contact sheet.** Extend Artifacts with thumbnails of task-linked screenshots, quick enlargement, and a shortcut to open the source artifact. [Shot preview](https://herdr.dev/mods/jorma16/herdr-shot-preview/)

## Orca-inspired proposals

### Compare screenshots and data revisions

Add **Compare with pinned** to the existing
docked preview. For images, start with synchronized zoom and pan, then add a
draggable before/after divider. For CSV and TSV, offer an explicit key column
and show added, removed, and changed rows. Keep both snapshots visible with
their source labels. Orca's diff viewer offers side-by-side, swipe, and overlay
comparisons for images. [Orca diff viewer](https://orca.dev/docs/review/diff-viewer)

**Acceptance.** Compare screenshots of the same page from two task runs and
align them at the same zoom. Compare CSV rows after reordering by a unique key.
Show duplicate keys and require a different key before matching. Reuse the
existing preview pane without changing the terminal split.

### Open PDFs and HTML reports next to the terminal

Extend Files, terminal references, and verified
Artifacts with a paged PDF preview that supports zoom and `#page=N`. Give HTML
reports an external-browser action for verified local copies or configured
application routes. Feasibility work for an embedded viewer belongs in Herdr
Desktop if the mod API lacks a suitable rendering surface. Orca displays
documents alongside the agent and previews worktree HTML in a browser split.
[Orca workspace features](https://orca.dev/) · [Orca browser](https://orca.dev/docs/browser/overview)

**Acceptance.** From two workers with identically named reports, open the
correct PDF to page 3. Open a generated HTML report using its approved route
and show which task produced it. Treat report scripts, links, and referenced
assets as untrusted content.

### Preview GitHub links from agent output

A terminal PR or issue link can open a compact detail panel
with title, state, current checks, and an explicit **Open on GitHub** action.
Reuse the task board's existing hosted review evidence and host allowlist.
Start with the terminal link handler. A hover preview would need separate
confirmation that Herdr exposes the hovered target to mods. Orca shows
terminal-link previews with review and check status.
[Orca v1.4.316 release notes](https://orca.dev/changelog/1-4-316)

**Acceptance.** Open a PR link in the CLI and see its checks. If the live head
differs from the task's recorded head, show both revisions. An unlinked PR
can be inspected without changing the task's recorded PR.

### Add a keyboard-first jump palette

Search open tabs, Firstmate tasks, recent previews, and
files from one keyboard entry point. Rank blocked tasks and recent items
when the query is empty. Show executor and worktree context for duplicate
paths and task names. Build on Herdr commands and SmartMate's existing
Git-aware file search, Attention center, and Favorites / Recent.
[Orca Quick Open and Jump Palette](https://orca.dev/docs/model/quick-open)

**Acceptance.** With matching file names in two worktrees, select the intended
result and update that tab's existing preview. Jump to a blocked task without
changing its state or sending a response.

### Capture visual feedback from a running application

Begin with a
screenshot, a drawn region, and an editable note attached to the selected
task using an existing verified preview route. Add selector or computed
style capture only when a supported browser integration can supply it.
Orca's Design Mode pairs page observations with screenshot and element
context. [Orca Design Mode](https://orca.dev/docs/browser/design-mode)

**Acceptance.** Annotate a checkout screenshot, preview the attachment and
its task destination, and submit only after an explicit action. Confirm that
cancel leaves the Firstmate task and the application untouched.

### Browse task history and verified handoffs

Add an on-demand **History** search for official Firstmate
events, verified reports, and associated worker terminals. A result should
offer **Jump to worker** when its terminal is still attached or show the saved
report when the worker has ended. Orca offers searchable agent history with
host-dependent resume actions.
[Orca agent session history](https://orca.dev/docs/agents/session-history)

**Acceptance.** Find a task from a previous week, open the correct report,
and reveal the original terminal only if identity still matches. Starting
or resuming a worker requires an explicit action and an official backend
capability.

Keep the first releases focused on local workspace review. Public artifact
sharing, a hosted browser, mobile clients, and a second orchestration engine
would each need a separate product decision. Prefer existing task artifacts,
the native Herdr terminal, and explicit Firstmate actions for the first six
increments.
