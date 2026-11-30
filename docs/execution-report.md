# Autonomous implementation and validation — 2026-11-29

This records the initial autonomous run. The subsequent [UX review](ux-review.md)
supersedes its visual baseline and records the compact pixel-art interface,
eleven current test groups and five native modules.

## Outcome

SmartMate has a populated Windows laboratory connected to persistent remote Core
sessions, owned fleet/board components, remote folder/file actions, an editor,
Git/review tools, task evidence, artifact transfer and a local installer.
The daily layout and existing workers were preserved.

**The entire roadmap is not finished.** Other client machines, actual team
ownership policy, a selected PR publication fixture and real database scope are
not available from this session. The fictional pilots are not production proof.

## Environment and evidence

Windows 11 Pro x64; Desktop 0.1.18; Core 0.1.22; VS Code 1.148.0; Node 18.20.8.
Executor: Debian 13 x86_64, Core 0.1.22. Remote VectorCraft MCP: 0.24.1.
DBX Desktop was observed as 0.6.76-beta.20261128.1; fixture operations used the
connected MCP, not an internal HTTP integration.

Raw paths, terminal/process IDs, home identities, screenshots, receipts and
connection IDs remain in ignored .local or the private remote fixture.
Only this sanitized summary belongs in Git. Fixture data is fictional.

## Executed checks

| Area | Observed result | Scope / limitation |
| --- | --- | --- |
| Unit tests | Nine groups passed on Windows and Debian: context/file locations, home/session/freshness isolation, installer repeatability/conflicts/removal. | Linux server tests do not validate an Ubuntu desktop client. |
| Native modules | All four modules passed herdr-app check; populated frames were inspected without reported errors. | Does not prove every mouse/keyboard behavior. |
| Worker visibility | An owned progress worker and later demo shell appeared in the remote fleet/worktree. Fictional metadata was verified through actual Core task/home labels. | No real Firstmate coordinator spawn; source labeled Validation fixture. |
| Client recovery | Client A closed and removed its fixture connection; independent client B read progress increasing from 116 to 118 and found exactly one matching live terminal. | Both sessions used one Windows computer. |
| Reconnection | Removing/re-adding the fixture machine hid the remote action; the same demo space, pane and live terminal address returned. | The shared VPN and daily connections were not interrupted. |
| VS Code folder | Native handler launched the editor; its title identified worktree on SSH bigous-dev; the persisted workspace URI matched the exact fixture folder. | Physical button clicking was not automated. |
| VS Code file | The title showed ação sample.txt on that SSH workspace; separate line/column arguments were tested. | Cursor position was not visually inspected. |
| File editing | Native README content loaded and was inspected. Remote save/read/backup passed; stale hashes/escape paths were refused and newer content survived. A 96,234-byte Unicode edit passed the same chunked Linux argument path. | Full typing/AltGr and an actually simultaneous uncooperative writer remain untested. |
| Git/review | Native revision/diff displayed. A local draft bound to the inspected revision was saved; after a real fixture commit advanced HEAD, the old revision was refused. | No feedback delivery or GitHub publication. |
| DBX | Expected SQLite schema and two rows were read; a bounded transactional update changed the specified fixture row; SELECT verified done. | New fictional connection only; no other engine, existing target or global policy validation. |
| Craft | Windows MCP created/saved/exported/reopened the original vector pilot. Root-confined remote MCP opened its copied source, inspected five objects and exported PNG. | One application/format; each process owned its document session. |
| Craft portability | r1 warned about missing Arial on Debian. r2 used bundled Source Sans 3, with no warnings; Windows/Debian PNG bytes were identical. | macOS/Ubuntu native GUI review pending. |
| Artifact continuity | Native and preview copied to the executor and retrieved through independent client B with matching SHA-256. | Both client sessions ran on Windows. |
| Artifact conflicts | Identical publication repeated safely; different remote bytes and a different local copy were refused/preserved. | Transfer limit 4 MiB. |
| Installer | Repeat install/removal passed on Windows and Debian; unrelated files survived and local edits blocked update/removal. | Full GUI lifecycle on all client platforms remains incomplete. |

## Acceptance boundaries

V01–V06 and V09–V10 have fixture/command/backend coverage with the limits above.
V07 has revision-bound draft preparation, not delivery. V11–V12 passed for the
fictional SQLite MCP pilot. V14 passed for the VectorCraft source/export pilot;
V15–V16 have hash/transfer/conflict coverage, not a full multiuser GUI exercise.
V18 has filesystem installer coverage. V19 preserved the daily layout beside a lab.

V08 (published review), V13 (uncertain database write), V17 (full keyboard/theme/
small-window acceptance), V20 (two real users), three physical client platforms
and complete end-to-end versions of partial scenarios remain **not run**.

## Runtime left for review

The laboratory can show the remote demo shell and fictional task. Task tools
include a file-path input/editor, Git/PR refresh, Data/Artifacts evidence,
preview action, health and a configured Git-status runbook. Existing real
Firstmate metadata can be read through the separate configured machine.

The finite progress process ended naturally. The owned demo shell remains in a
separate validation Core. Per-call Craft MCP processes were stopped after their
own calls. No Firstmate/Core restart, existing-worker input, query against an
existing database, GitHub review/comment, push or release occurred.

## Failures and fixes

- Herdr View init takes props and cx; null props in check mode required guards.
- Sibling-module imports are refused. The owned resolver now has one canonical
  source and deterministic per-module copies.
- GUI CLI calls needed waited subprocess capture on Windows; lab.mjs supplies it.
- VS Code uses a detached, argument-preserving helper so its interactive window
  does not become a timed Core exec child. The helper passed Windows/Debian tests.
- A minimized/unrendered lab briefly returned a blank frame and lacked a module
  command. Showing/maximizing the owned window restored the populated frame.
- Remote Craft initially resolved relative files from the wrong cwd. Its own
  confined process now starts in the declared fixture root.
- Windows Computer Use's native pipe was unavailable with OS error 2, including
  retry/reset recovery. No fallback pointer automation was used.

## Remaining work

1. Exercise manual button/keyboard/edit/conflict flows in the populated lab.
2. Exercise real Firstmate spawning in a defined harmless test home, without
   unsupported secondmate spawns or changes to active coordination.
3. Run Felipe's macOS and Jacó/Klumpp's Ubuntu client acceptance and define real
   account/home/task ownership.
4. Select a test PR/repository for publication and task-specific DBX environment,
   tenant and permissions. No targets were guessed.
5. Validate other Craft applications and native GUI review independently.
6. Supply actual preview/build/test runbooks and a private notification
   destination if desired. No notifications were sent.
7. Choose licensing/final artwork and finish distribution acceptance before a
   release. No public repository or license was created.

The working tree remains uncommitted after initial commit 8871a77. Existing
SmartMate branding edits were preserved.
