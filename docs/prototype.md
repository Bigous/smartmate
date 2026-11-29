# Core/Desktop prototype

**Status: initial P1 component, not a release.** The user selected Core/`hc` and
Herdr Desktop as the target despite the temporary secondmate spawn limit (D012).
P0 continuity remains open; that does not block isolated component development.

## Available code

- [Owned layout](../layouts/smart-mate.json): a context bar, Herdr's shipped
  Spaces/Agents navigation, one shipped tab controller, persistent terminal
  area, and its Files/Changes panel targets. No Grand Fleet code or assets.
- [Context panel](../mods/smart-mate-context/main.js): displays the selected
  remote terminal's machine and live pane folder. The action invokes a local
  VS Code executable with separate Remote SSH arguments.
- [Target resolver](../mods/smart-mate-context/target.js): requires a selected
  remote terminal, a ready machine, a matching pane/tab, an absolute Linux
  folder, and an explicit machine-to-SSH-alias mapping. It refuses missing or
  disconnected context and revalidates selection immediately before launch.

This opens a **folder**, not yet a verified Firstmate task/worktree action.
There is no Firstmate board adapter, file-at-line action, PR action, fleet
artwork, database integration, or Craft adapter. Task/home labels and freshness
need further integration; a pane's live folder can change independently of the
task's original worktree.

## Isolated configuration

Keep personal mappings in a separate app home, never in the public layout.
The committed layout has an empty mapping and cannot launch a remote editor
until configured. Its context block accepts these props (fictional example):

```json
{
  "sshHosts": { "executor-machine-name": "configured-ssh-alias" },
  "launcher": "code"
}
```

The mapping key is the actual Herdr machine name; the value is the client's
configured SSH alias. The executable runs locally through `herdr.exec`, without
an `on` target or a constructed shell command. Use a native VS Code executable
path if `code` is not directly executable on that client. Windows batch launcher
behavior and native executable argument handling still require functional
validation. The remote executor does not need a VS Code client installation.

For laboratory staging, copy `layouts/smart-mate.json`, its SVG preview, and
`mods/smart-mate-context/` into a new app home. Read that destination's generated
AGENTS.md before changing it. Start Herdr with an explicit, unused `HC_SESSION`
and `HERDR_APP_HOME`; this must not reuse or overwrite the daily configuration.
Select the owned layout with `herdr-app do layout.switch --name smart-mate`,
addressing that same app home. This is a manual lab procedure, not an installer.
Adding executor machines and exercising actual editor launches are subsequent
controlled checks; do not silently copy credentials or daily Core configuration.

The session's private lab is `.local/herdr-app-lab`; its Core session is
`smart-mate-lab`. No remote machine was added to that laboratory. The empty-state
screen was captured at `.local/smart-mate-lab.png` and visually inspected. It
contains no worker/task data. The running daily app was not switched. The owned
laboratory window was closed after validation; its staged files remain for
resumption.

## Evidence and remaining validation

On Windows, Herdr Desktop 0.1.18 / Core 0.1.22:

- Four Node test groups passed: separate arguments with Unicode and shell
  metacharacters, disconnected/loading state, invalid/missing context, and
  selection/folder changes before dispatch.
- `herdr-app check mods/smart-mate-context` passed.
- A separate app home loaded the layout with no reported errors; its empty
  state was inspected in an exported native frame, including after lab restart.

These checks do not validate the populated context bar, its button interaction,
VS Code opening, keyboard access, file editing, remote reconnection, panel
interaction, or macOS/Ubuntu behavior. V04 and V05 have **not run**. No
V01–V20 scenario is complete. A zero launcher exit code is explicitly displayed
as a launch request, not proof that the editor opened the correct host/folder.

Run local resolver tests with `npm test` (Node 18+; no package dependencies), and
recheck the native module after changes. Next, map a laboratory executor,
populate real hc terminal context, verify the selected folder in VS Code, and
exercise disconnection and context changes before adding fleet visuals.
