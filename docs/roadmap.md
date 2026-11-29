# Roadmap

## Documentation milestone — completed on 2026-11-29

- [x] Project identity and actual status in the README.
- [x] Continuation context in AGENTS.md.
- [x] Remote architecture and Windows/macOS/Ubuntu requirements.
- [x] Initial research on layouts, DBX, and Craft tools exposed in this session.
- [x] Decisions, open questions, and acceptance scenarios.
- [x] English repository content and filenames, with language guidance for future sessions.
- [x] Confirm an independent layout and visual implementation, with Grand Fleet as inspiration only.
- [x] Record the `smart-mate` project name and save a portable session handoff.

An owned layout and context panel have been staged in a private laboratory app
home, with no daily installation. P0 has partial metadata evidence and P1 has
component/empty-state checks; the exit criteria below remain open. The user
confirmed Core/`hc` and Desktop as the target (D012), accepting the temporary
secondmate spawn limit so isolated implementation can proceed.

## P0 — Inventory and continuity proof

- [x] Confirm the renamed workspace and perform initial read-only local/SSH metadata discovery; add and run a repeatable executor probe. See [inventory](inventory.md).
- [x] Reconcile an existing hc task's recorded terminal/session/worktree with a live Core record and worker process; retain private evidence outside Git. Home-label derivation and Desktop selection are still pending.
- [ ] Identify versions, backend, active home, Core session, secondmates, and supervision on the executor.
- [ ] Define accounts/homes per person and ownership rules for shared tasks.
- [ ] Inventory DBX per host, engines, and policy; inventory Craft per app/version/mode.
- [ ] Record versions/CPUs for all three clients.
- [ ] Validate a test worker and its progress after disconnecting one client and opening another.

**Exit criterion:** observed topology and a recoverable real worker without restarting existing tasks. If the current runtime cannot project workers into Desktop, record the limitation and choose an isolated transition before adding visuals.

## P1 — Remote MVP with VS Code

- [x] Create a laboratory app home and a minimal custom layout; inspect its empty-state frame on Windows.
- [x] Implement a native folder action with explicit SSH mapping, separate launcher arguments, unavailable-state guards, and selection revalidation. Resolver tests and native module check passed; populated UI and editor launch remain untested.
- [ ] Resolve task, machine, and remote worktree context.
- [ ] Add actions to open worktrees/files in VS Code Remote SSH.
- [ ] Expose access to the PR and worker terminal.
- [ ] Display disconnected/stale status correctly.

**Exit criterion:** the same task and checkout are accessible in Herdr and VS Code on all three operating systems. A complete internal editor is not required to finish this phase.

## P2 — Visuals and board

- [ ] Define the project's own fleet/character design and create original prototype assets.
- [ ] Implement visual components against the selected Herdr version's supported APIs, without Grand Fleet modules or its installer.
- [ ] Select a tab/panel controller and integrate commands without duplication.
- [ ] Adapt Firstmate board reads and actions to the remote executor.
- [ ] Implement agent/worker selection and decisions with stable identity.
- [ ] Validate contrast, reduced motion, keyboard behavior, and small windows.

**Exit criterion:** independently implemented visuals reflect real status without changing coordination or losing sessions. Installation and operation require no Grand Fleet checkout, fork, or release.

## P3 — Files, Git, and review

- [ ] Choose file/editor/search/diff modules and record dependencies.
- [ ] Validate reading and editing in the remote worktree, including concurrent changes.
- [ ] Read PRs, checks, and threads with the appropriate identity.
- [ ] Prepare feedback bound to the commit and correct agent.
- [ ] Validate review publication through VS Code; decide later whether to extend the internal workflow.

**Exit criterion:** functional reading, editing, and review with a distinction between local notes and published comments.

## P4 — DBX and Craft

- [ ] Choose DBX topology based on observed capabilities and connectivity.
- [ ] Run a read-only pilot against an authorized fixture; then test a controlled script against the defined test target.
- [ ] Associate SQL, target, result, and verification with the task.
- [ ] Select one working Craft application for a create/save/export/review pilot.
- [ ] Define an artifact manifest and transfers with conflict detection.
- [ ] Retrieve DBX/Craft results from another client without the original client remaining open.

**Exit criterion:** a task with traceable code, analysis, and artifacts. Expand validation per engine and application without generalizing from the pilot.

## P5 — Operational convenience

- [ ] Application preview per worktree with a configured tunnel/route.
- [ ] Build/test/diagnostic runbooks based on the actual repositories.
- [ ] Private notifications, request queue, and decision center.
- [ ] Executor health and CI/runner metrics where needed.
- [ ] Select a package, pinning, and conflict-aware update mechanism.

**Exit criterion:** reduce manual context switching through actions the team actually uses.

## P6 — Distribution

- [ ] Idempotent installation, separate personal configuration, and verifiable removal.
- [ ] Acceptance matrix completed on Windows, macOS, and Ubuntu.
- [ ] Update recovery and return to the previous layout.
- [x] Project name selected: Smart Mate (`smart-mate`).
- [ ] Artwork/licenses/attributions selected.
- [ ] README updated with available features, requirements, and actual limitations.

**Exit criterion:** a reproducible release. Committing, pushing, and publishing remain separate actions as requested by the user.

## Recommended next step

Continue the [prototype](prototype.md) with laboratory remote terminal context and a real VS Code folder-opening check. Complete home-label verification and controlled continuity from the [inventory findings](inventory.md). The current secondmate limit does not block this hc/Desktop implementation. DBX and Craft will use the same task and executor identity.
