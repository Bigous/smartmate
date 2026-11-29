# References and research basis

Initial consultation: **2026-11-29**. Sources on `main` can change; record a tag/commit in the future dependency manifest before installation. The findings below describe consulted documentation, not operational acceptance by this project.

## Herdr and Firstmate

| Source | Use in the analysis |
| --- | --- |
| [Herdr Gallery](https://herdr.dev/gallery/) | Layout and module discovery. |
| [Herdr Guide](https://herdr.dev/guide/) | Guidance to consult documentation bundled with the destination installation. |
| [Firstmate hc backend](https://github.com/kunchenguid/firstmate/blob/main/docs/hc-backend.md) | Core/TUI separation, backend selection, session, labels, worker persistence, and limits. |
| [Herdr issue 63](https://github.com/herdrdev/herdr-app/issues/63) | Runtime separation history; recheck current-version capabilities. |
| [Firstmate for Herdr](https://github.com/FlitCatz/herdr-firstmate) and [recipe](https://github.com/FlitCatz/herdr-firstmate/blob/main/RECIPE.md) | Board, read-only viewer, Unix/macOS dependencies, and separate PR viewer. |

The `FlitCatz/herdr-pr-viewer` path returned 404 in the public consultation. This does not establish whether it was removed, renamed, or made private.

## Visuals and development tools

- [Grand Fleet](https://github.com/tiago-peixoto/grand-fleet-herdr), [layout](https://github.com/tiago-peixoto/grand-fleet-herdr/blob/main/layouts/one-piece.json), [installer](https://github.com/tiago-peixoto/grand-fleet-herdr/blob/main/tools/install.py), and [adapter](https://github.com/tiago-peixoto/grand-fleet-herdr/blob/main/tools/compat.py): researched for visual inspiration and to understand the maintenance implications of reuse. The user subsequently chose an independent implementation; this project will not depend on those modules or the installer.
- [Power Tools](https://github.com/stefanoginella/herdr-powertools), [editor](https://github.com/stefanoginella/herdr-powertools/blob/main/docs/file-editor.md), [diff/review](https://github.com/stefanoginella/herdr-powertools/blob/main/docs/git-diff.md), and [external apps](https://github.com/stefanoginella/herdr-powertools/blob/main/docs/external-apps.md): local/remote tools and local review notes.
- [Kanso](https://github.com/jlopezlira/herdr-kanso), [PR recipe](https://github.com/jlopezlira/herdr-kanso/blob/main/kanso/RECIPE-pr.md), and [Open with](https://github.com/jlopezlira/herdr-kanso/tree/main/open-with): operational panel and editor launching.
- [Lakris Fleet](https://github.com/Lakris2407/herdr-mods/tree/main/layout): queue, runners, and telemetry; dependencies outside the layout.
- [herdr-ide](https://github.com/codexceed/herdr-ide): file tabs/splits and previews; does not embed full VS Code.
- [Cockpit](https://github.com/quaresc/cockpit): operational context per agent; macOS/Linux setup.
- [herdr-pkg](https://github.com/manastalukdar/herdr-pkg): dependency inventory, pins, updates, and per-platform validation limits.
- [VS Code Remote SSH](https://code.visualstudio.com/docs/remote/ssh): editing the same remote checkout and forwarding ports.
- [VS Code GitHub](https://code.visualstudio.com/docs/sourcecontrol/github): PR checkout and comment/review publication.
- [ntfy](https://docs.ntfy.sh/): script-driven notifications; optional candidate with no configured destination.

## DBX

| Source | Finding used |
| --- | --- |
| [DBX README](https://github.com/t8y2/dbx) | Desktop, CLI, MCP, Web, and database features. |
| [CLI](https://github.com/t8y2/dbx/blob/main/packages/cli/README.md) | Commands, file-based queries, read-only defaults, flags, and engine capabilities. |
| [MCP](https://github.com/t8y2/dbx/blob/main/packages/mcp-server/README.md) | Policies/scopes, separate distribution, and UI/Web operation limits. |
| [Web API](https://github.com/t8y2/dbx/blob/main/docs/content/docs/web-api.mdx) | Internal API; preference for CLI/MCP and Web backend variables. |

No DBX tests, data queries, or Web deployment were performed during this phase.

## Craft

Basis: the user's statement and metadata from MCP tools exposed in the session on 2026-11-29, under CADCraft, Craft Anything, DeckCraft, DesignCraft, EffectCraft, FigCraft, FilmCraft, GridCraft, LightCraft, MaterialCraft, PdfCraft, PhotoCraft, SolidCraft, SoundCraft, TextureCraft, VectorCraft, and WordCraft namespaces.

No single public documentation URL for the suite was assumed. Tool descriptions indicate capabilities and, in several cases, distinguish engine commands from graphical-application-only operations. Full discovery, versions, and execution on each host remain part of the P0 inventory.

## Local observations from the conversation

The initial analysis observed `herdr-app 0.1.18`, `hc 0.1.22`, and VS Code extensions `github.vscode-pull-request-github`, `ms-vscode-remote.remote-ssh`, and `ms-vscode-remote.remote-wsl` on the Windows client. These observations do not describe other clients' or the server's versions, and do not prove working connections.

The user confirmed the remote topology and applications used. The currently active version, backend, and home on `bigous-dev` were not verified during this phase. Historical backend-change instructions must not be treated as applied changes.
