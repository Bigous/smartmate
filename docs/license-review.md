# License and attribution review

Reviewed on 2026-11-30 against the distributed files, not just research links.

## Result

Third-party provenance and missing distribution notices were corrected.
The remaining publication decision is the license for SmartMate's original
code, documentation, modifications and artwork. No root LICENSE was invented
or selected by this review. Until the owner chooses terms, do not describe the
whole repository as MIT, Apache-2.0 or generally open-source licensed.

## Material actually included

| Material | Observed source | Action |
| --- | --- | --- |
| Modified Files implementation | Herdr v0.1.18 defaults/mods/files/main.js; Apache-2.0 | Preserve cloned_from metadata, identify modifications prominently in the source and include exact upstream license. |
| Four Files SVGs, Chrome search.svg and four win-*.svg files | Nine byte-identical files against Herdr tag v0.1.18 | Record exact paths/source revision and retain the native glyph notices. |
| Native glyph licensing | Upstream defaults/icons/LICENSES.md identifies Lucide ISC and Feather-derived MIT | Include the exact combined ISC/MIT notice, with upstream copyright text, in both affected installed modules. |
| Original pixel artwork | Source generator scripts/build-pixel-art.mjs and retained generated fleet assets | Keep separate from upstream glyphs; original artwork license remains undecided. |
| Runtime bindings / external applications | Imports and documented CLI/MCP interfaces | No app binaries, Rust dependencies, fonts, Firstmate bin scripts or DBX/Craft packages are redistributed here. |

Pinned Herdr source revision: 9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c.
The exact Apache license and glyph notice were copied from that revision,
including their original text. The Apache appendix's example copyright fields
were not replaced with an invented rights holder.

The matching SVG inventory and source hashes were recorded privately. Files'
main.js was compared with the pinned native source: the added clicked-entry
menu/path integration and rewritten owned asset paths are project changes.
This review does not infer copyright ownership from a filename or from a
research reference. The upstream repository's broad binary dependency notices
are not presented as dependencies bundled by SmartMate.

## Packaged notices

- [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) is the repository inventory.
- [Apache-2.0.txt](../licenses/Apache-2.0.txt) is the unchanged Herdr code license.
- [Lucide-Feather.txt](../licenses/Lucide-Feather.txt) retains icon notices.
- The build writes NOTICE.md, LICENSE-APACHE-2.0.txt and
  LICENSE-LUCIDE-FEATHER.txt into smart-mate-files and smart-mate-chrome.
- The installer includes those exact filenames in the hash-recorded package.
  Installation tests compare the installed texts byte-for-byte; uninstall also
  treats them as owned files. Copying only JS/SVG files is incomplete.

## References, not bundled implementations

Grand Fleet, Kanso and the other layouts listed in references.md are research
or design references. No Grand Fleet/One Piece assets are included. Firstmate's
current upstream LICENSE was checked as MIT (copyright 2026 Kun Chen); this
project calls Firstmate's installed commands instead of bundling its bin tree.
There is no need to imply a license over a separately installed VS Code, DBX,
Craft or Herdr binary. Those products and marks retain their own terms.

## Sources checked

- [Herdr code license, pinned](https://github.com/herdrdev/herdr-app/blob/9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c/LICENSE).
- [Native glyph attribution, pinned](https://github.com/herdrdev/herdr-app/blob/9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c/defaults/icons/LICENSES.md).
- [Complete glyph notices, pinned](https://github.com/herdrdev/herdr-app/blob/9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c/defaults/icons/LICENSE-Lucide.txt).
- [Apache redistribution conditions](https://www.apache.org/licenses/LICENSE-2.0), section 4: supply license, identify changed files and retain applicable notices.
- [Firstmate LICENSE](https://github.com/kunchenguid/firstmate/blob/main/LICENSE), observed on the review date; this moving reference is not a bundled-code pin.

The review establishes recorded provenance and packaging checks. It does not
establish ownership of every independent contribution or choose a license on
the owner's behalf. Recheck notices when replacing upstream code or assets.
