# Herdr Gallery preparation

## Current publication status — 2026-11-30

The user authorized publication and discovery activation. The reviewed package
and all seven productivity feature commits were pushed to the PUBLIC repository
at https://github.com/Bigous/smartmate (source publication commit ec15202).
The repository's `herdr-layout` topic was read back and confirmed. Unauthenticated
public reads of RECIPE.md, preview.png, layouts/smart-mate.json and the Files
module notice matched the local files. Required layouts/mods/recipe/preview
assets are present at the repository root.

Actual listing was not yet found on the gallery page immediately after
activation. Herdr documents discovery within the hour and picture screening;
this is a discovery trigger, not a promise of immediate listing or endorsement.
The original-code/artwork license decision remains pending and is explicitly
stated in the public README. Earlier preparation/review boundaries below are
historical records, superseded by this publication authorization.

## Prepared assets

- [RECIPE.md](../RECIPE.md): a source-based reconstruction brief in the order
  required by the installed Herdr AGENTS.md.
- [preview.png](../preview.png): an unedited native 2304×1296 capture with
  intentionally fictional projects/files/tasks/status reports.
- Existing layouts/, mods/, portable configuration example, owned build and
  conflict-aware installer. External programs/mappings are explicit in the recipe.

The screenshot is a demonstration, not a live Firstmate coordinator or proof
that AI work ran. Four finite Python processes emitted synthetic OSC 7501
reports inside their own remote Core session. The native interface, actual
terminal transport, fictional Git repositories and task projection rendered in
a dedicated local Core/app home. No production model, database or service was
called. Demo-created temporary paths are intentional fixture data, not private
project paths. No private working-app screenshot was redacted/reused.

## Capture workflow

The helper requires an explicitly selected existing executor/SSH mapping in an
ignored personal configuration. It does not install Core or change existing
workers. It creates its own namespace, temporary fixture root, app home and
connection alias; private receipts remain under .local. Never use its fictional
demo-server SSH alias as real configuration.

```text
node scripts/gallery-demo.mjs prepare PERSONAL_CONFIG_JSON
node scripts/gallery-demo.mjs open
node scripts/gallery-demo.mjs app status
node scripts/gallery-demo.mjs capture preview.png
node scripts/gallery-demo.mjs close
node scripts/gallery-demo.mjs cleanup
```

Fresh demo setup seeds only that isolated app's onboarding as skipped. Read its
generated AGENTS.md. Finite demo workers eventually
expire; `refresh` replaces only label-attested gallery terminals in the recorded
isolated session. Keep the private receipt before retrying an interrupted setup.
Cleanup checks the ownership marker and terminal labels; it never enumerates or
kills unrelated processes. Fixture files are retained for inspection.

This capture used native layout/space/tab commands to name Portal/API/Docs,
select Implementation, show Tasks and resize the sidebar/inspector. Only this
gallery app's onboarding and window state were prepared. The daily app's
layout, settings, keys, machines and original workers were not changed.

Validation: 35 Node tests passed, including recipe/preview/package structure and
refusal to prepare without an explicit source. Two Linux guard tests refused a
default Core namespace and an unattested refresh root. The fictional native
window rendered with no reported errors. The final image was visually inspected
for overlays and unintended real data before publication preparation.
All eight owned modules passed the native Herdr checker; local Markdown links,
whitespace and new gallery-source private-data pattern checks also passed.
The demonstration terminals were stopped after capture; fixture files remain
available through the ignored receipt for inspection.

## Publication boundary

The official [Share yours instructions](https://herdr.dev/gallery/) say a public
repository with layouts/, mods/, RECIPE.md and preview.png is discovered through
the `herdr-layout` topic, normally within the hour. Community pictures are
screened. This preparation does not activate the topic or claim gallery listing.

After reviewing the prepared assets, the indexing trigger is:

```text
gh repo edit Bigous/smartmate --add-topic herdr-layout
```

Keep the license decision separate; the gallery instructions do not require
this preparation to invent a license or declare a production release.

## Subsequent publication review — 2026-11-30

The preview was refreshed with the current Attention/Favorites/More controls
and visually inspected without overlays. The underlying rich demonstration is
still fictional. The first-run package now has a minimal no-server profile and
an [installation guide](installation.md). A clean candidate installation passed
42 Node tests, all eight installed-module native checks and lifecycle/conflict
checks. Its 84 owned files include the full upstream code/glyph notices.
See [publication review](publication-review.md) and [license review](license-review.md).
The owner's original-code/artwork license decision and discovery activation
remain separate. This review performed neither a push nor a topic change.
