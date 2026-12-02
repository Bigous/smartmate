# Next improvements

SmartMate features based on our layout discussion and the [Herdr Gallery](https://herdr.dev/gallery/).

The high-priority items are implemented in the layout source. The remaining
items are proposals.

## Priority by perceived benefit

The ranking reflects how often each improvement would help and how much friction it would remove in daily work. Items are ordered within each tier.

| Priority | Improvements in order | Expected benefit |
| --- | --- | --- |
| High | 1. Visible pane focus → 5. Task details beside the terminal → 2. File icons and Git status → 3. Changes and staging → 7. Delivery delta since the last review | Make it easier to see where input goes, keep task context in view, and review what changed before committing. |
| Medium | 11. Branch review with progress → 6. Contextual toolbar actions → 4. Editor syntax and save controls → 8. Project notification inbox → 10. Task-aware tab names | Save steps during branch reviews, small edits, and navigation across tasks. |
| Situational | 9. Project folders under each machine → 12. GitHub issues in task context → 13. Screenshot and artifact contact sheet | Help most when a machine has many spaces, a project tracks work in GitHub, or a task produces many visual artifacts. |

## Panel focus and development tools

1. **Visible pane focus.** When multiple panes are open, give each a thin border that follows actual mouse and keyboard focus. Use the Herdr theme's focus and neutral border colors, with light blue and gray as fallbacks. Round the corners where supported and keep content in place as focus changes.
2. **File icons and Git status.** Add file-type icons and distinguish modified, new, deleted, and conflicted files in the tree with both color and a status letter. [herdr-mIDE](https://github.com/SOUMITRO-SAHA/herdr-mIDE#whats-inside)
3. **Changes and staging.** Group tracked and untracked files, show partial staging, and support explicit staging by file or group. Give additions and deletions distinct backgrounds and line numbers. Commit only explicitly staged changes. [herdr-mIDE](https://github.com/SOUMITRO-SAHA/herdr-mIDE#whats-inside)
4. **Editor syntax and save controls.** Highlight syntax, show unsaved changes, and provide a visible Save button and a focused-editor shortcut on each platform. Use the Herdr theme for controls and semantic colors for Git, diffs, and syntax. [herdr-mIDE](https://github.com/SOUMITRO-SAHA/herdr-mIDE#whats-inside)

## Task workflow

5. **Task details beside the terminal.** Open a collapsible panel with task status and links to the worker, worktree, PR, and artifacts while keeping the terminal visible.
6. **Contextual toolbar actions.** Show up to two actions for the selected task, such as Respond for a blocked task, Focus worker during execution, or Open PR when a PR is recorded.
7. **Delivery delta since the last review.** Extend Catch-up with changes inside a task, including new commits, changed check results, and updated artifacts.
8. **Project notification inbox.** Filter decision requests, failed checks, and review-ready deliveries by project and event type. Keep task history and open the relevant event directly.

## More ideas from the Herdr Gallery

9. **Project folders under each machine.** Add collapsible groups for spaces with optional rules based on project paths on that machine. [Herdr Space Folders](https://herdr.dev/layouts/jankeesvw/herdr-space-folders/)
10. **Task-aware tab names.** Suggest a short title from the linked task and show the branch when it helps distinguish tabs. Respect manually named tabs. [Tab Autoname](https://herdr.dev/mods/OliverRC/herdr-tab-autoname/)
11. **Branch review with progress.** Open a split diff with a changed-file tree, word-level highlights, and per-revision viewed markers. Allow copying line-anchored review notes for the worker. [snappy-diff](https://herdr.dev/mods/duartecaldascardoso/caldas-stack--snappy-diff/)
12. **GitHub issues in task context.** Show issues from the verified worktree's repository and surface the issue linked to the selected task first. [Herdr Issues](https://herdr.dev/layouts/jankeesvw/herdr-issues/)
13. **Screenshot and artifact contact sheet.** Extend Artifacts with thumbnails of task-linked screenshots, quick enlargement, and a shortcut to open the source artifact. [Shot preview](https://herdr.dev/mods/jorma16/herdr-shot-preview/)
