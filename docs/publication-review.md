# Publication preparation review

Date: 2026-11-30. Tested baseline: local commit
008416239e4bbc250453a7851b136e7a02c3d9b5 plus the public candidate working-tree
changes described here. The public GitHub branch was not updated by this review.
The user subsequently authorized publication; see the activation record below.

| Area | Result | Evidence and limits |
| --- | --- | --- |
| Clean source and app home | Passed | A unique isolated clone received only nonignored public candidate files. No personal config, old app state, remote profile or workspaces were imported. |
| First native startup | Passed with explicit automation boundary | Native Herdr welcome was observed/captured. The disposable app was closed, its private onboarding flag prepared and reopened for an unobscured frame. Physical welcome Escape/click was not tested. |
| Minimal SmartMate | Passed on Windows | SmartMate rendered its native sidebar, title-row tools, no-source task state and footer. Final status had no module errors or overlays. |
| Package checks | Passed | 42 Node tests and native checks for all eight owned modules. The final package had 84 owned files, including notices. |
| Repeat installation | Passed | Same config/package installed again without removing unrelated state. |
| Modified installed file | Passed | A deliberately edited owned file caused update refusal and retained its bytes. |
| Removal | Passed | Owned package was removed after closing only the disposable app. An unrelated file and native settings retained their bytes. |
| Public presentation | Revised | README identifies beta/Windows scope, presents actual available features, offers a no-server first run and links a complete install/update/remove guide. Stale prototype descriptions were corrected. |
| Preview | Refreshed and inspected | Actual 2304x1296 Herdr frame with fictional tasks/Git files, current Attention/Favorites/More controls, native sidebar and Settings/Add machine. No generated mockup, modal, credentials, private conversations or production host address. |
| Third-party attribution | Corrected | Herdr Files provenance and nine exact native icon matches were checked against v0.1.18. Full Apache-2.0 and Lucide/Feather ISC/MIT notices are now packaged. License bytes match pinned Git blobs. |
| Original project license | Owner decision pending | No project-wide license was selected for SmartMate's independent code, modifications, docs or original art. Do not label the entire project MIT/Apache/open-source licensed yet. |

## Reproduction

Run `node scripts/validate-clean-install.mjs --gui` from the source checkout.
The report stores the base commit, candidate-file hashes, installed-file count,
native state and lifecycle outcomes. Private reports/screenshots remain under
.local/clean-install-*. The validator closes its own window, preserves native
state for inspection, and never adds a remote connection or launches a worker.

For the rich public preview, only the previously attested fictional gallery
namespace was refreshed. Its finite Python status producers are not AI agents
or a production Firstmate coordinator. Those terminals were stopped after
capture. The gallery fixture now emits a Bash wrapper around its Python snapshot
producer, matching action adapters that explicitly invoke Bash.

## Remaining publication steps

- Choose the terms for original SmartMate contributions and artwork.
- Publication push and the discovery topic are complete; verify actual gallery
  listing after Herdr's asynchronous indexing/picture screening.
- Keep Windows-only acceptance visible; macOS/Ubuntu, physical keyboard/Snap
  and full accessibility coverage remain future acceptance work.

No production worker was restarted or messaged, no SQL was run and no review,
merge, release or gallery activation was performed during this review.

## Subsequent publication activation — 2026-11-30

With explicit user authorization, review commit ec15202 and the preceding seven
feature commits were pushed to Bigous/smartmate master. GitHub visibility was
verified PUBLIC, the remote commit matched the local source commit and the
`herdr-layout` topic was read back. Public gallery-asset reads were verified.
The gallery page did not yet contain Bigous immediately after activation.
No production runtime change or project-wide license selection accompanied
publication. Later documentation commits record this status.
