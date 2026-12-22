# Install, update and remove SmartMate

## Requirements and tested scope

- Herdr Desktop and Core already installed. Windows UI was tested with Desktop
  0.1.18 and Core 0.1.22; other versions require their own checks.
- Node 18+ on the client. There are no npm package dependencies.
- PDF rendering uses the Windows PDF API on Windows. On macOS and Linux,
  install Poppler's `pdfinfo` and `pdftoppm` on the client for inline PDF
  previews. Remote documents still use the existing bounded file transport.
- Git to obtain the repository. Full remote actions additionally need Python 3
  and Git on the selected Linux executor, an existing Core connection and the
  configured active Firstmate home/session.
- VS Code plus Remote SSH is optional for the separate full editor. DBX/Craft
  are optional external applications, not embedded installations.

macOS/Ubuntu launch examples below describe environment syntax. They are not
claims of native client acceptance.

## First run with no server

Use a new checkout or an existing clean one. If config.local.json already
exists, keep it and create another ignored *.local.json instead of replacing it.
Copy [config.minimal.json](../config.minimal.json) into that personal file.
Its empty mappings/home/runbook/preview lists are intentional.

From the repository root:

```text
node scripts/install.mjs install .local/herdr-preview config.local.json
```

The target is a separate app home. Read its generated AGENTS.md after the first
Herdr start; also read AGENTS.local.md if the person has supplied one. A normal
first-run welcome is expected. Dismiss it, then choose SmartMate in the layout
picker. Never use another running app's home/socket to select the preview.

Windows PowerShell, in the same shell:

```powershell
$env:HERDR_APP_HOME = (Resolve-Path .local/herdr-preview).Path
$env:HC_SESSION = "smartmate-preview"
herdr-app
```

macOS/Linux shell environment, not GUI-validated here:

```sh
HERDR_APP_HOME="$PWD/.local/herdr-preview" HC_SESSION=smartmate-preview herdr-app
```

Use a different app home and local session if those names are already in use.
Keep the app-home/session values in your personal configuration consistent with
what you launch. A direct CLI layout selection uses the same environment:

```text
herdr-app do layout.switch --name smart-mate
```

For macOS/Linux, prefix that command with the same two environment assignments
or export them in a shell dedicated to the preview. For Windows, the variables
above apply only to that shell and processes it starts. If inherited HC_SOCKET
or HC_TERMINAL_SOCKET overrides select another Core, use a clean shell or clear
those overrides in the preview shell before launching. Do not change the daily
app's environment/settings as a side effect.

Tasks should ask for a configured remote source. Editor/VS Code actions should
be unavailable without a verified remote worker. That is a successful minimal
installation, not a missing Firstmate installation. Native Settings/Add machine
remain available. No remote coordinator, model, SQL or worker is launched.

## Connect an existing remote environment

Use [config.example.json](../config.example.json) as the field reference; do not
use its placeholder host/home as real targets. Edit your existing personal
configuration and confirm the actual machine alias, SSH alias, active FM_HOME,
backend and remote HC_SESSION first. A source checkout is not proof of active
FM_HOME. Keep secrets outside layout/configuration props.

The client's local session and the remote Core session are distinct. With the
preview environment selected, add only the explicit existing connection:

```text
hc machine add YOUR_SSH_ALIAS --name YOUR_MACHINE_NAME --session YOUR_REMOTE_SESSION
```

Set sshHosts[YOUR_MACHINE_NAME] to YOUR_SSH_ALIAS. Set firstmate.machine/home/
session to the observed executor, active home and remote session. Additional
homes go in firstmateHomes. Re-run the installer with the same app home and
personal config to update the layout props. Select that machine's workspace
and inspect Tasks > More > Connection diagnostics.

This does not import classic Herdr TUI sessions or migrate existing workers.
Only observed task/worktree identities enable remote actions. Do not start a
new Firstmate, replace a secondmate or restart Core just to install visuals.
See [Firstmate](firstmate.md) and [task workspace configuration](task-workspace.md).

## Update and local conflicts

When an installer-managed copy has a known Git revision, SmartMate checks the
latest stable [GitHub release](https://github.com/Bigous/smartmate/releases) on
startup and every 30 minutes. An **Update** button beside VS Code appears when
the published release is ahead of the installed revision. It opens a dialog
with both versions and the incoming commits. **Apply latest version** fetches
and verifies the release commit before applying it to this Desktop client.
If a newer release supersedes the version in the open dialog, SmartMate
refreshes the comparison from the installed version and waits for another
click on **Apply latest version**.
Git and Node 18 or newer must be available locally.

The updater preserves the installed personal configuration and follows the
same file-conflict checks as the source installer. For an older installation
without recorded version information, install once from a Git checkout with
the source installer below. Detached local builds display their base commit.
An ordinary push does not create a stable release. To publish an update, create
a GitHub release with a version tag such as `v0.2.0` pointing to a reviewed
commit containing the generated modules.

After obtaining a reviewed source revision, run the same install command.
The manifest records hashes for owned files, including third-party notices.
An unchanged installation updates repeatably; unrelated files are retained.
If an owned installed file was edited locally, installation stops before
replacing it. Keep the edit, compare it with the source, and resolve the change
explicitly. Do not delete the manifest or force an overwrite to hide a conflict.

An existing daily home requires an explicitly requested installation and the
--allow-daily option. This guide's default is always the isolated preview.
Never use development-only lab sync as a substitute for conflict-aware update.

## Remove

Switch to another layout or close only the preview window first. Then run:

```text
node scripts/install.mjs remove .local/herdr-preview
```

Removal verifies the owned hashes before removing owned files. An edited file
causes refusal; unrelated files and native app state remain. An empty directory
is not required: generated AGENTS.md, settings and other unowned app state may
remain. The operation does not remove Herdr/Core or stop remote workers.

## Reproduce the clean-install check

```text
node scripts/validate-clean-install.mjs --gui
```

The validator creates a unique ignored .local directory, clones the current
checkout and overlays only nonignored public candidate files. It has no personal
config or old app home. It tests Node behavior, all owned native modules,
minimal native startup, repeated install, conflict preservation and uninstall.
It never configures remote profiles. Private evidence and the temporary source/
app state are retained under .local; the preview window is closed afterward.
Without --gui, the same package/lifecycle checks run without opening a window.
The first-run welcome is captured before the validator closes its own disposable
app, marks onboarding skipped in that app's private state and reopens it for an
unobscured frame. This is not a physical test of the welcome's Escape/click path.
