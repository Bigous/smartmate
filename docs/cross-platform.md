# Windows, macOS, and Ubuntu compatibility

## Team requirements

| Person | Required client |
| --- | --- |
| User/Bigou | Windows |
| Felipe | macOS |
| Jacó | Ubuntu |
| Klumpp | Ubuntu |

The Windows client was inventoried as Windows 11 Pro build 26300, x64, with an
Intel Core i9-14900HX; see [inventory](inventory.md). The other clients' CPU
architectures and OS versions remain unknown. One shared plan must support all three, with explicit
local adaptations. The Windows laboratory now has scoped runtime evidence;
full client acceptance has not completed on any platform. Debian server tests
and Craft export validation do not substitute for Ubuntu client acceptance.

## Common foundation

The initial functional baseline is a Herdr client, a VS Code client, and SSH access to the executor. Database and Craft operations run wherever their connections, drivers, and applications are inventoried. Do not require WSL on Windows simply because the server is Linux.

| Area | Portability rule |
| --- | --- |
| Paths | Remote paths remain remote; resolve the platform from the executor. Do not convert `/home/...` into a Windows path. |
| VS Code | Discover the launcher; open the same worktree through Remote SSH. Do not depend on remote `code` installation. |
| Shortcuts | Per-OS mappings; respect Windows AltGr, character composition, and Ubuntu shortcuts. |
| External applications | Platform-specific launchers with separate arguments and support for paths containing spaces. |
| Clipboard | Do not depend on `pbcopy`, `pbpaste`, or `osascript` on Windows/Ubuntu. |
| URLs/previews | Use native opening and available VPN/tunnel routes. A remote port is not the client's `localhost`. |
| Remote files | Explicit transfers with revision/hash checks; do not treat a remote file as local. |
| Craft | Record support per application, format, operation, and GUI/headless mode. |
| DBX | Check `capabilities`, drivers, and policy in the executor's installation. |
| Installation | A future installer detects the OS, preserves configuration, and rejects identified incompatibilities. |

## Future dependencies

- Herdr Desktop on every client; remote Core compatible with the backend actually selected.
- VS Code and Remote SSH; GitHub Pull Requests for the proposed review workflow.
- The team's existing VPN/SSH access; do not replace the VPN based on assumptions.
- Git/`gh` where GitHub operations execute, with appropriate individual identity.
- DBX CLI/MCP/Web/Desktop according to the selected topology.
- Craft applications and their MCPs on the corresponding executors, with access to required file roots.
- Python, Node, ripgrep, and preview tools only when a selected module requires them.

Do not combine every reference layout's dependencies into one mandatory list. Spotify, mobile simulators, and macOS-only functions are not project requirements.

## Initial matrix

`Pending` means there is no functional evidence from this project, even when the function exists upstream.

| Workflow | Windows | macOS | Ubuntu |
| --- | --- | --- | --- |
| Load layout without errors | Laboratory checked | Pending | Pending |
| View and control remote workers | Read/focus fixture checked | Pending | Pending |
| Resume after switching clients | Two sessions on one Windows machine | Pending | Pending |
| Open the same worktree in VS Code | Command path and exact workspace checked | Pending | Pending |
| Navigate remote files and diffs | Native read/diff; edit backend checked | Pending | Pending |
| Review PR and publish feedback | Pending | Pending | Pending |
| Access DBX at the selected destination | Fictional local SQLite MCP pilot | Pending | Pending |
| View and retrieve Craft artifacts | Windows/Debian VectorCraft fixture pilot | Pending | Pending |
| Shortcuts, text entry, and clipboard | Pending | Pending | Pending |
| Update and remove while preserving configuration | Installer filesystem checks | Pending | Pending |

Test the server separately for persistence, concurrency, processes, disk, and recovery. Testing an Ubuntu client does not validate an Ubuntu server runtime, or vice versa.
