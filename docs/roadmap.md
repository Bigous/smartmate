# Roadmap

## Files operations and transfers

- [x] Open, create, and delete entries from the Files menu with explicit
  confirmation for deletion.
- [x] Copy local files and folders by dropping onto a folder, a file's parent,
  or the displayed root. Highlight the destination, expand hovered folders,
  and refresh the tree after copying.
- [x] Upload to remote Linux workspaces over SCP and download remote entries
  through a local folder picker.
- [ ] Verify external drag and drop with additional clients. Dragging from
  Files directly into a system file manager requires a native Herdr API.

## File preview

- [x] Open a common viewer from Files, terminal references, and verified
  attachment snapshots.
- [x] Format images, delimited tables, Markdown, JSON, source and logs. Pin a
  snapshot and compare a second file. Offer VS Code at the original location.
- [x] Offer Windows-associated opening for local DOCX/XLSX and bounded copies
  of remote documents.
- [ ] Verify physical click, pin and associated-app launch in daily use,
  including terminal references after reconnect.

## Terminal references and delivery navigation

- [x] Enable the owned JavaScript terminal link handler in the SmartMate layout.
- [x] Copy the active Editor file reference for use in a Firstmate thread.
- [x] Open revision-checked delivery diffs per path and remember the last file
  by source, task generation and worktree.
- [x] Link delivery evidence to its existing task Artifacts view.
- [ ] Confirm physical terminal clicks against two live worktrees and after
  reconnecting, including OSC 8 links and client-specific modifiers.

## Documentation milestone — completed on 2026-11-29

- [x] Project identity and actual status in the README.
- [x] Continuation context in AGENTS.md.
- [x] Remote architecture and Windows/macOS/Ubuntu requirements.
- [x] Initial research on layouts, DBX, and Craft tools exposed in this session.
- [x] Decisions, open questions, and acceptance scenarios.
- [x] English repository content and filenames, with language guidance for future sessions.
- [x] Confirm an independent layout and visual implementation, with Grand Fleet as inspiration only.
- [x] Record the `smart-mate` project name and save a portable session handoff.

The populated Windows laboratory and isolated pilots now span parts of P0–P6.
See the [execution report](execution-report.md) for scoped evidence; none of the
complete three-client exit criteria is implied by component checkmarks. The
daily main layout, settings and keys were preserved when SmartMate was later
installed beside it with explicit opt-in. Core/hc and Desktop are the target
(D012); the current secondmate limit does not block implementation.

## P0 — Inventory and continuity proof

- [x] Confirm the renamed workspace and perform initial read-only local/SSH metadata discovery; add and run a repeatable executor probe. See [inventory](inventory.md).
- [x] Reconcile an initially observed hc task's terminal/session/worktree with its process; later verify home labels and Desktop selection in the isolated fixture. Real coordinator spawning remains pending.
- [x] Observe versions, backend, process-referenced home, Core session and supervision for the current account; retain the user-confirmed secondmate limitation. Recheck before future operational changes.
- [ ] Define accounts/homes per person and ownership rules for shared tasks.
- [ ] Inventory DBX per host, engines, and policy; inventory Craft per app/version/mode.
- [ ] Record versions/CPUs for all three clients.
- [x] Recover an advancing fixture worker through two independent local Core clients after closing/removing client A's fixture connection. Both clients were on Windows; physical machine switching remains pending.

**Exit criterion:** observed topology and a recoverable real worker without restarting existing tasks. If the current runtime cannot project workers into Desktop, record the limitation and choose an isolated transition before adding visuals.

## P1 — Remote MVP with VS Code

- [x] Create a laboratory app home and a minimal custom layout; inspect its empty-state frame on Windows.
- [x] Implement a native folder action with explicit SSH mapping, separate arguments, unavailable-state guards and revalidation. Populated context and the editor command path were exercised on Windows.
- [x] Resolve hc task/home/session/worktree identity against real Core labels in an explicit fixture; preserve distinct source homes per machine alias.
- [x] Implement and exercise Remote SSH folder opening and Unicode/spaced filename opening. Exact cursor positioning and other clients remain unverified.
- [ ] Expose access to the PR and worker terminal.
- [x] Hide remote actions on fixture-machine removal and recover the same identity after reconnect; unit-check stale/cross-home dispatch refusal. Actual VPN interruption remains untested.

**Exit criterion:** the same task and checkout are accessible in Herdr and VS Code on all three operating systems. A complete internal editor is not required to finish this phase.

## P2 — Visuals and board

The subsequent D016 increment adds the installed official snapshot, four task
groups, decision/hold details, dependency navigation and recorded PR/report
links. Windows model/adapter/native/real-transport evidence is recorded in
[Firstmate integration](firstmate.md); physical card interactions and other
clients remain open. Coordination-changing actions are not implemented.

The 2026-11-30 D015 revision replaces the decorative sidebar with individually
composed native machine/workspace and agent modules plus Settings/Add machine.
The owned controller now occupies the custom title row, keeping one row above
the terminal. Tasks has Pending/All filters and selected-machine scope. Assets
below describe historical implementation, not the current navigation design.

- [x] Create original pixel-art ships/crew, native activity/ambient animation and a local motion toggle. Final art direction remains open.
- [x] Implement owned native fleet/board components against the installed APIs, with no Grand Fleet code or assets.
- [x] Implement one compact owned tab/panel controller, combining task/code/review/data/artifact actions beside Files/Changes and VS Code.
- [x] Read bounded remote metadata and focus verified hc workers; no coordination-changing actions are implemented.
- [ ] Implement agent/worker selection and decisions with stable identity.
- [ ] Validate contrast, reduced motion, keyboard behavior, and small windows.
- [x] Independently review large and physical 1280×800 captures, native motion/reduced-motion frame differences and responsive sidebar behavior. Full keyboard/theme/platform acceptance remains above.

**Exit criterion:** independently implemented visuals reflect real status without changing coordination or losing sessions. Installation and operation require no Grand Fleet checkout, fork, or release.

## P3 — Files, Git, and review

- [x] Combine shipped Files/Changes views with an owned small-file editor and dependency-free adapters. Complete search/navigation expansion remains open.
- [x] Inspect native remote file loading; exercise save/read/backups, stale-content rejection and path confinement through the backend. Full manual typing and simultaneous external-writer testing remain pending.
- [ ] Read PRs, checks, and threads with the appropriate identity.
- [ ] Prepare feedback bound to the commit and correct agent.
- [ ] Validate review publication through VS Code; decide later whether to extend the internal workflow.

**Exit criterion:** functional reading, editing, and review with a distinction between local notes and published comments.

## P4 — DBX and Craft

- [ ] Choose DBX topology based on observed capabilities and connectivity.
- [x] Run schema/read/transactional-update/verification calls through DBX MCP against a new fictional local SQLite fixture.
- [x] Attach the fixture engine/profile/executor, executed SQL hash, outcome and verification summary to the task's private remote receipt.
- [x] Exercise VectorCraft native save/open/export locally and in a separate confined Debian MCP session; inspect the preview and resolve the pilot's font mismatch.
- [x] Define task-bound attachment records and revisioned binary transfers with SHA-256, idempotence and local/remote conflict preservation.
- [x] Retrieve native source and preview through independent client B with matching hashes. Real cross-computer DBX/Craft deployment remains below.
- [ ] Retrieve DBX/Craft results from another client without the original client remaining open.

**Exit criterion:** a task with traceable code, analysis, and artifacts. Expand validation per engine and application without generalizing from the pilot.

## P5 — Operational convenience

- [ ] Application preview per worktree with a configured tunnel/route.
- [ ] Build/test/diagnostic runbooks based on the actual repositories.
- [ ] Private notifications, request queue, and decision center.
- [x] Add on-demand executor load/disk metadata. CI/runner metrics remain unimplemented.
- [x] Implement content-hash-recorded local packaging/update/removal with conflict refusal and file-copy rollback; test on Windows and Debian.
- [x] Add personally configured argv runbooks scoped to the selected machine/worktree. Actual SmartComex build/test commands remain to be supplied.

**Exit criterion:** reduce manual context switching through actions the team actually uses.

## P6 — Distribution

- [x] Prepare the source-based gallery recipe and fictional native screenshot;
  see [gallery preparation](gallery.md). Discovery-topic activation/listing is
  separate and has not been claimed.

- [x] Publish the existing implementation and history as the user-requested public
  [Bigous/smartmate repository](https://github.com/Bigous/smartmate) on 2026-11-30.
  Publication does not establish production or three-client release acceptance.

- [x] Exercise repeat install/removal and preservation/refusal behavior on Windows/Debian at the filesystem level. GUI lifecycle remains pending.
- [ ] Acceptance matrix completed on Windows, macOS, and Ubuntu.
- [ ] Update recovery and return to the previous layout.
- [x] Project name selected: SmartMate (`smart-mate`).
- [x] Record pinned Herdr Files/native-glyph provenance and distribute applicable license/attribution texts.
- [ ] Choose the license for original code, modifications, documentation and artwork.
- [x] README and handoff updated with available behavior and actual validation limits.

**Exit criterion:** a reproducible release. Committing, pushing, and publishing remain separate actions as requested by the user.

## Recommended next step

See [Next improvements](../next-improvements.md) for the layout backlog and
implementation status of the highest-benefit items.

The user-requested task-workspace extensions are now implemented in separate
tested commits: consolidated homes, historical ledger, task resources,
Core-owned runbooks and verified application previews. Files also gained
Open in VSCode in its own commit. See [evidence](task-workspace.md). Physical
multi-computer and macOS/Ubuntu acceptance remains pending; Go build/unit
profiles are configured but were not run during the active long validation.

All six requested workflow improvements are delivered in separate tested local
commits: search/projects, attention badge, Inbox capture/receipts, catch-up,
captain answers and PR/validation evidence. Next acceptance includes manual
form input/submission against fixtures and macOS/Ubuntu clients. These
deliveries do not complete all P0-P6 exit criteria.

Use the [populated laboratory](prototype.md) for manual interaction checks, then
complete the other client platforms, real coordination/multiuser policy, selected
PR publication and task-specific database/Craft deployment. The
[execution report](execution-report.md) lists concrete remaining scenarios and
records why the entire roadmap is not yet complete.

## Daily productivity increment — implemented on 2026-11-30

- [x] Attention center with expiring, source/revision-bound failure observations.
- [x] Bounded favorites/recent tasks, files and configured applications.
- [x] Git-aware filename/path search with editor/VS Code opening.
- [x] Task delivery summary with explicit partial/unavailable evidence.
- [x] Connection/observation diagnostics and read-only retry.
- [x] Workspace-local view preferences and compact task cards.
- [x] Task-list keyboard paths, navigation help and narrow-window refinements.

See [productivity validation](productivity.md). These increments do not close
the physical multi-client, accessibility, team ownership or production evidence
items above.

## Publication preparation review — 2026-11-30

- [x] Clean candidate source/app-home installation, native no-server startup,
  repeat install, local-conflict refusal and uninstall preservation on Windows.
- [x] Beta/Windows presentation, minimal profile, current first-run guide and
  refreshed fictional native preview.
- [x] Third-party file/notice review against pinned Herdr v0.1.18 source.
- [x] Push the reviewed package and productivity commits; verify the PUBLIC
  repository and `herdr-layout` discovery topic.
- [ ] Verify actual gallery listing after asynchronous indexing/screening.
- [ ] Choose the original-contribution/artwork license.

See [the review record](publication-review.md). Physical welcome dismissal,
full keyboard/accessibility and macOS/Ubuntu client acceptance remain open.
