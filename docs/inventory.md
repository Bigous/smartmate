# P0 inventory — 2026-11-29

This is the initial metadata snapshot, before the autonomous implementation run.
See the [execution report](execution-report.md) for later runtime/fixture checks
and the [handoff](handoff.md) for the current starting point.

**Status: partial, validated metadata only.** This inventory does not complete P0
or demonstrate a working remote integration. The separate
[prototype guide](prototype.md) records subsequent implementation. Personal paths, addresses, terminal
IDs, process IDs, and raw task data are intentionally omitted here.

## Observed environment

| Surface | Observation | Evidence and boundary |
| --- | --- | --- |
| Workspace at initial discovery | Renamed `smart-mate`; no commits or Git remote; existing files untracked. | Historical local Git snapshot before the user authorized the first commit; consult current Git state. No publication performed. |
| Windows client | Windows 11 Pro, build 26300, x64, Intel Core i9-14900HX. | CIM and runtime OS metadata. |
| Daily Herdr Desktop | 0.1.18, `main` layout, no reported app errors. | `herdr-app --version` and `status`; daily layout unchanged. |
| Local Core | 0.1.22. | `hc --version`. |
| Remote connection | Existing `bigous-dev` machine connected, Core 0.1.22, session field null. | `hc machine ls`; null does not establish a named session. |
| SSH executor | Debian 13 (trixie), x86_64; batch SSH works. | Independent SSH metadata probe. Noninteractive SSH PATH did not resolve the runtime commands; explicit installed paths did. |
| Remote runtimes | Core 0.1.22 and TUI 0.9.5 installed; both have live processes. | Explicit binaries' version output and same-user `/proc` inspection; these remain separate runtimes. |
| Firstmate home | A home was found in multiple live process environments, including a Claude process with a Core terminal marker. | `FM_HOME` and Core socket metadata, not a checkout-location assumption. Other homes/users may exist. |
| Firstmate revision | `977f813e86417613f8183f949e9742c452e3ddb9`; no tracked changes reported at inspection. | Git revision and tracked-file status in that observed home; untracked files were not audited. |
| Backend | Observed home's `config/backend` contains `hc`; sampled processes did not export `FM_BACKEND` or `HC_SESSION`. | Configuration and a restricted environment allowlist. This does not establish every task's backend. |
| Existing task records | Two top-level task metadata records use different backends: one `herdr`, one `hc`. | Restricted metadata field extraction, with identifiers kept private. The configured backend does not migrate older tasks. |
| Core endpoint | Sampled Core terminals identify the `default` runtime socket. | Process environment; client-session and task-record reconciliation still pending. |
| Supervision | User has `Linger=yes`; Core serve/hold systemd user units are active. | `loginctl show-user` and filtered user unit metadata; no logout/disconnect/reboot test. |
| DBX Desktop | Windows executable running, product version `0.6.76-beta.20261128.1`. | Process paths and executable version resource; no connection or database inspection. |
| Remote DBX | Not established. | No executable found in the initial noninteractive PATH or checked standard location; this does not exclude another installation, MCP wrapper, or Web service. |
| Remote Craft | CLI processes for AniCraft, CADCraft, Craft Anything, DeckCraft, DesignCraft, EffectCraft, FigCraft, FilmCraft, GridCraft, LightCraft, MaterialCraft, PdfCraft, PhotoCraft, SoundCraft, TextureCraft, VectorCraft, and WordCraft. | Executable metadata only. Versions, commands, GUI/headless operation, documents, and export behavior remain untested. |
| VS Code | 1.148.0 x64; Remote SSH 0.128.0, GitHub Pull Requests 0.182.0, Remote WSL 1.104.7. | Local version and extension listing; exact worktree opening not tested. |
| macOS / Ubuntu clients | Not inspected. | All functional acceptance remains pending. |

## Compatibility finding

The observed home has both secondmate markers and an explicit `hc` backend.
Its installed `docs/hc-backend.md` still calls the backend experimental and
explicitly refuses `--secondmate` spawns (line 116). This is a compatibility
question, not evidence that the current coordinator is broken. Determine which
home owns future secondmate spawns before depending on them. No backend change
or new spawn was attempted.

The user subsequently confirmed the current secondmate and chose hc/Desktop as
the exclusive target for new implementation, accepting this temporary upstream
limit. D012 records that decision. Continue isolated development without a TUI
adapter or a secondmate compatibility gate; recheck support before actually
spawning secondmates.

The installed guide also documents terminal-level auto-detection using a verified
`herdr.space` label and isolation through `firstmate.home` and `firstmate.task`
labels. These are **installed-source findings**, not project validation of those
behaviors. Any adapter must use the actual installed contract, rather than the
earlier research snapshot alone.

Some sampled DeckCraft/WordCraft executables were marked `(deleted)` by Linux.
This can occur when an executable is replaced while an older process remains
alive. Version alignment is unknown; do not restart shared processes as an
inventory side effect.

## Existing hc task reconciliation

One recorded `hc` task was checked against the already-live Core socket, after
a Unix socket connection confirmed that endpoint existed. A bounded `hc get`
returned a live terminal in `default`, with the expected terminal address and
`firstmate.task` value, a nonempty home label, and space/tab labels. The exact
home-label derivation has not yet been independently checked.

The Core terminal's top-level `cwd` differs from the task's recorded worktree.
However, a live Claude process with the same terminal/socket markers and the
observed `FM_HOME` has its actual `/proc` cwd equal to that recorded worktree.
The worktree exists and contains a Git marker. Consequently, a future launcher
must distinguish the terminal launch directory from the worker's current
directory; the top-level terminal `cwd` alone is insufficient in this sample.

This was observation of an existing task, with no input sent. It did not test
VS Code opening, changes to a task directory, disconnection, progress recovery,
or the presentation of that particular task in the Desktop window. Private
identity evidence remains under `.local/`, outside Git.

## Repeatable read-only probe

[executor_inventory.py](../scripts/executor_inventory.py) reads same-user Linux
process metadata, a small environment allowlist, backend identifiers, secondmate
marker presence, Git revision, and runtime versions at standard locations. It
does not source Firstmate scripts, invoke Core discovery that could start a
missing server, read task bodies, or access databases. Its JSON contains personal
paths and must stay in ignored/private storage.

From PowerShell in the repository root, with Python 3.9+ on the executor:

```powershell
New-Item -ItemType Directory -Force .local | Out-Null
Get-Content -Raw scripts/executor_inventory.py |
    ssh -o BatchMode=yes -o ConnectTimeout=8 bigous-dev python3 - > .local/executor-inventory.json
if ($LASTEXITCODE -ne 0) { throw 'Executor inventory failed; inspect stderr.' }
```

Replace the SSH alias with the configured executor; keep the remote program and
arguments separate. Run from a POSIX client with input redirection instead:

```sh
mkdir -p .local
ssh -o BatchMode=yes -o ConnectTimeout=8 bigous-dev python3 - \
  < scripts/executor_inventory.py > .local/executor-inventory.json
```

The probe is a snapshot, not a monitor. It tolerates process exits and reports
inaccessible metadata. It intentionally does not read complete environments,
command lines, DBX connection stores, task text, or document content. Review raw
output before sharing it. Missing tools/processes do not prove absence.

## Next evidence required

1. Complete home-label verification and Desktop selection for the sampled
   task, then define how context is refreshed before actions. Keep private
   identifiers outside Git.
2. Define ownership across the team's accounts and homes. Future secondmate
   spawns still require installed upstream capability; D012 settles the
   hc/Desktop implementation direction now.
3. Create an isolated, harmless test worker only after that reconciliation;
   record its identity and progress across client A disconnect and client B
   reconnect (V01–V03). Do not close its terminal or interrupt production work.
4. Inventory DBX deployment/policy and Craft versions/capabilities on their
   actual hosts; record the remaining client platforms.
5. Validate the implemented VS Code folder prototype against that identity,
   then bind it to the task/worktree contract.

No V01–V20 functional scenario has passed on the basis of this inventory.
