# Workspace UX evidence

## Official task-board increment — 2026-11-30

Four groups replace Pending/All: Needs attention, In progress, Queued and
Completed. Cards use durable task titles with separate hold/task-state labels.
Details retain state provenance, separate Core activity, decisions/hold reasons,
dependencies, context and recorded resource paths. Deferred, dependency-blocked
and aged holds follow upstream classification rather than prose inference.
No worker sprites or new top-level toolbar/controller were added.

Real official data rendered in the lab (30 records) and task/hold details were
inspected through native frames. Explicit native filter/inspect commands were
used, without typing into workers. The daily installation loaded the official
schema and inventory without errors. Changed modules passed native checks;
15 Windows Node groups and three Debian WSL Python tests passed. This is not
independent review or proof of physical card clicks/scrolling, dependency links,
PR opening or other-client acceptance. See [integration evidence](firstmate.md).

## Professional workspace revision — 2026-11-30

The user's comparison with the default layout identified lost machine grouping,
workspace Git context, global agent status, Settings and Add machine. D015
supersedes the decorative sidebar described in the historical review below.
The current owned layout composes shipped spaces and agents plus only the
workspace-chrome footer; it does not import another complete layout/controller.
The harbor and large sprites are absent, while their original sources remain.

One 40-logical-pixel custom title row now includes SmartMate, workspace/agent
search, terminal tabs, task/tool actions and minimize/maximize/restore/close.
The system titlebar is hidden. The title row is draggable and each interactive
control stops left-press propagation. macOS traffic-light space is reserved;
macOS and Linux clients have not been exercised. Sidebar auto-collapse now
accounts for its width under the full-window header.

Tasks defaults to Pending: blocked or no verified compatible Core worker.
All retains the complete source list. The filter does not claim an explicit
hold status. A configured home must match the selected machine; local or
unconfigured machines display an empty state instead of another host's tasks.
Task polling remains in the always-present context footer.

Eleven Node groups passed on Windows, including source isolation, attention
classification and the new layout composition. Changed modules passed native
checks in the checkout and installed daily home. Native frames were inspected
at 2560x1528 maximized and 1920x1230 restored in the lab, and at 2560x1392 in the
daily app. Sidebar grouping, status sections, persistent footer controls, the
integrated header and Editor/Tasks panels were observed. The maximize/restore
command path worked. These captures do not extend the earlier independent
reviewer's approval to this revision, nor establish current 1280x800 acceptance.

The conflict-aware daily update preserved the original main layout, settings,
keys and shipped Files/spaces/agents/workspace-chrome hashes. The daily app
reported no errors; workspace, tab and focused pane were unchanged. No terminal
input, worker restart or remote configuration change was performed. Private
captures and the preservation receipt are under .local/professional-*.

Computer Use initialization succeeded, but window discovery failed twice with
native-pipe OS error 2. No substitute pointer automation was used. Manual
clicks, header drag/double-click, Windows Snap, minimum viewport and full
keyboard/theme acceptance remain pending. Original file-menu copy/paste
acceptance also remains pending. The user subsequently reported that the new
layout worked well and authorized a local commit. This general manual approval
does not establish results for every outstanding scenario. The layout and
file-menu changes are recorded together in the follow-up commit after 8c4c877.

## Historical pixel-art review — 2026-11-29

## Request and independent review

The user rejected the oversized header, scattered actions, long inspector form
and static outline artwork. They requested controls beside Files/Changes,
animated pixel art, screenshot-driven iteration and another reviewing agent.

An independent read-only reviewer inspected the original capture, two visual
iterations, open Tasks/Editor panels, motion pairs and physical 1280×800 output.
Their feedback drove the icon-only sidebar control, relative editor paths,
Saved/Unsaved indicator, disabled clean-state actions, compact task button,
precise connection wording and resize/restore handling.

The reviewer approved the hierarchy, density and original pixel-art direction
within screenshot scope. Mouse/keyboard interaction, animation smoothness and
other operating systems were not independently verified.

## Delivered interface

- One owned 40-logical-pixel tab/action row contains Tasks, Files, Editor,
  Changes, Review, Data, Artifacts and VS Code.
- The 108-pixel full-width context block is gone; path/identity/messages use
  a 22-pixel footer with truncation and tooltips.
- The 224-pixel sidebar has an original pixel harbor, compact workspace rows
  and crew. Tasks moved to an optional right panel.
- A resizable inspector toggles closed from its active toolbar action or close
  control. Editor/Review/Data/Artifacts are focused sections of one tools view.
- The editor uses available height, shows relative paths and Saved/Unsaved
  state, and disables clean Save/Discard. Local drafts are cached privately
  across view reloads; discard restores the last loaded text.
- Sidebar auto-collapse handles narrow panel opening, resize and small-window
  restore. Explicit sidebar toggling overrides it. Automatic state is retained
  across source reloads.

At effectively equal large physical viewports, the reviewer measured the
terminal top moving from about y=269 to y=108. The new footer uses some bottom
space; the removed top obstruction is roughly 160 physical pixels at this DPI.

## Original artwork and animation

Artwork is original code-native pixel geometry: a maritime scene, three crew
palettes and ship thumbnails. No Grand Fleet code/sprites or One Piece assets
were copied. scripts/build-pixel-art.mjs owns the generated SVG assets.

Native GPUI loops animate ship/water and observed idle/working poses. There is
no animation redraw timer. Unknown activity remains No status with a static
sprite. Working and blocked were exercised with a separate, explicitly labeled
OSC 7501 fixture process; actual Core metadata confirmed those reports. The
synthetic process was removed afterward; the demo shell and real workers remain.

The local Motion control/reducedMotion setting disables the loops. Two harbor
frames differed at 6,735 pixels with motion enabled, and zero in the same region
with motion disabled. This verifies changing/stopped frames, not a measured
smoothness or frame-rate claim. Preference is per application home.

## Viewport and functional evidence

An exported native frame was verified as exactly 1280×800 physical pixels at
zoom 1 and DPI scale 1.5. The app restored into that size with Editor already
open: sidebar collapsed, icons/tooltips replaced long toolbar labels, and the
path, Saved state, editor and footer controls fit without overlap. Core reported
56 terminal columns and 22 rows in that optional compact split. The reviewer
accepted this for quick inspection/editing, with close and resizing available.
Closing the inspector recovered terminal/navigation space; manual sidebar
override was also exercised.

Native editor focus retained the correct remote alias. Displayed editor-launch
targets are carried to the dispatcher and revalidated, including home namespace.
Polling now belongs to the always-present context footer, so closing Tasks does
not stop identity updates or make VS Code depend on an open task panel.

Eleven Node groups passed on Windows/Debian, including layout and configuration/
asset packaging invariants. All five native modules passed checks. Raw captures
and frame-comparison data are private under .local/ux-*; this does not replace
manual keyboard, mouse, theme and other-platform acceptance.

## Maintenance

Canonical build inputs are src/context.js, src/launch-code.mjs, src/sprites.js
and src/firstmate_snapshot.py. scripts/build.mjs creates self-contained module
copies and assets. scripts/configure-layout.mjs binds personal configuration
recursively; staging/installation includes nested assets. The layout preview
now reflects the compact structure. No daily-app installation or remote backend
reconfiguration was performed during this UX iteration. A later daily-app
installation is recorded in the handoff; remote backends remained unchanged.
