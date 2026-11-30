# Craft applications and artifacts

## Role in the workspace

The [execution report](execution-report.md) adds one validated pilot: original
VectorCraft source creation/save/export/reopen on Windows, followed by native
file open/inspection/export in a separate root-confined Debian MCP process.
Revision r2 used bundled fonts and produced identical PNG bytes on both hosts.
Do not generalize this result to the other applications or client GUIs below.

The user confirmed that Craft applications and their MCPs are used on this workstation and in the Firstmate environments. They are part of the workspace's core scope alongside code and database work.

The namespaces below were identified in this session's tool list. This establishes interface exposure in this session, not each application's functionality, version, presence on other hosts, or headless support across three operating systems. No editing/rendering operation was performed to prepare this document.

## Capability catalog

| Application/MCP | Potential SmartComex use |
| --- | --- |
| FigCraft | Interface references, prototypes, and screen reviews. |
| VectorCraft | Icons, diagrams, and vector illustrations. |
| PhotoCraft | Precise image adjustments, compositing, and assets. |
| LightCraft | Photo collection organization and processing. |
| GridCraft | Analysis spreadsheets, scenarios, and export validation. |
| PdfCraft | PDF inspection, editing, and review. |
| WordCraft | Specifications, manuals, and editable documents. |
| DeckCraft | Presentations and delivery demonstrations. |
| DesignCraft | Publication and report layout. |
| FilmCraft | Demonstration videos and tutorials. |
| EffectCraft | Compositing and motion graphics. |
| SoundCraft | Audio for demonstrations and other materials. |
| CADCraft | CAD drawings when a task requires them. |
| SolidCraft | Parametric 3D models when applicable. |
| MaterialCraft | Procedural materials for 3D work. |
| TextureCraft | 3D texture painting and preparation. |
| Craft Anything | Evidence-based software investigation within available tools and limits. |

The catalog describes possibilities; it does not mean enabling every application for every task. Discover commands, formats, and parameters through each MCP before implementing layout actions.

## Separate execution from review

Each application may operate in one of these modes, subject to individual validation:

| Mode | Use | Limitation |
| --- | --- | --- |
| Server-side engine/CLI | Firstmate creates or modifies files without relying on the laptop. | Use only operations proven to work headlessly in that version. |
| Application in a server graphical session | MCP controls a persistent GUI instance. | Requires an appropriate session/display and a known lifecycle. |
| Reviewer's local application | A person opens the native file and makes interactive adjustments. | Requires file retrieval and controlled submission of changes. |

Do not route a remote agent's commands to an arbitrary local instance merely because it is open. Map the host, application, session, and document; validate access to the required folders. Document identifiers are not global across processes.

Do not assume stdio MCPs are shared HTTP services. Prefer instances and transports supported by the application. Any future remote bridge must be an explicit component with its own identity, permissions, and tests.

## Proposed Artifacts panel

For each task, show the native file, preview, source application, version/revision, host, and review status. Actions include viewing, opening in an available application, retrieving a working copy, recording feedback, and associating a new revision.

The artifact contract should contain:

- Task identity and originating agent.
- Execution host and path relative to the authorized root.
- Actual type/format and compatible application.
- References to the editable file and review exports.
- Hash/revision and generation timestamps.
- Verification status and export limitations.

The manifest is a proposal; its file format has not been defined. A preview does not replace an editable file. The internal viewer must only claim formats it actually supports; others open in external applications or are made available for download.

## Concurrency and synchronization

Assign one editor to each active document. Separate workers use separate copies or versions. Before replacing a remote file with a local edit, compare source and destination revisions; preserve both when they conflict.

Distinguish three states: file saved, export generated, and visual result checked. A successful MCP command or `tools/list` does not prove artifact integrity. Application batches have different semantics; do not assume atomic rollback throughout the suite.

Previews and sources may contain real customer data. Publish only synthetic/sanitized examples and use private storage for actual deliverables. Do not copy application databases, caches, or credentials into Git.

## Useful workflows

1. **Screen change:** Firstmate task → FigCraft reference → worktree implementation → actual screenshot → comparison and feedback linked to the PR.
2. **Data analysis:** DBX produces an authorized/sanitized result → GridCraft organizes the analysis → a checked export accompanies the task summary. Do not require this step for a simple query.
3. **Product document:** editable template → WordCraft/DesignCraft → PDF review in PdfCraft → source and export identified together.
4. **Demonstration delivery:** branch and test environment → verified screenshots → DeckCraft or FilmCraft as needed.
5. **Layout assets:** VectorCraft/PhotoCraft produce original artwork → small exports → validation in Herdr on Windows, macOS, and Ubuntu.

## First pilot

Choose an application already working on the remote executor and a small fictional file. Create, save, export, disconnect the client, reconnect from another client, and retrieve the same result. Inspect it visually and open the editable file in a compatible installation. Expand per application afterward; do not declare all 17 validated based on a single test.
