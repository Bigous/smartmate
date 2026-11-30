# Compact pixel-art workspace — 2026-11-29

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
