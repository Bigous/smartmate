# Validation and evidence

## Current status

The repository contains documentation, a read-only executor inventory probe,
and an initial native layout/context panel.
The probe was executed through batch SSH and its JSON parsed successfully; the
raw output is in ignored private storage. See [inventory](inventory.md) for the
metadata evidence and limits. Four resolver test groups and the native module
check passed; an isolated app loaded the owned layout and its empty state was
visually inspected. See [prototype evidence](prototype.md). No V01–V20 scenario
has completed, no SQL/Craft operation was performed, and the daily layout was
not changed. MCP discovery does not constitute functional testing of every tool.

For documentation, check relative links, file integrity, status consistency, and `git diff --check` (including an equivalent whitespace check for new files that are still untracked).

## Functional criteria

| ID | Scenario | Required observed result |
| --- | --- | --- |
| V01 | Client connects to the server | Real worker and task visible in the correct runtime. |
| V02 | Disconnect/close client A | Worker continues on the server and progress can be recovered. Do not close the worker's terminal during this test. |
| V03 | Open client B | Same task, terminal, and worktree identity; no duplicate spawn. |
| V04 | Select a worker and open VS Code | Host and folder match the selected worker's worktree. |
| V05 | Open a file at a line | Correct remote file, including paths with spaces/accented characters. |
| V06 | Edit while an agent changes the file | Concurrent changes detected; no silent overwrite. |
| V07 | Read a diff and prepare feedback | Feedback records the revision and reaches the correct recipient. |
| V08 | Publish a review on a test PR | Comment/review appears on GitHub; a local note does not count. |
| V09 | Interrupt the VPN | Status becomes disconnected/stale; actions are not sent to a substitute target. |
| V10 | Reconnect after the task advances | Fresh reads reconcile state and revision before acting. |
| V11 | DBX: schema and query against a fixture | Visible target/policy, respected limits, and verifiable results. |
| V12 | DBX: authorized controlled script | Effect checked and report linked to the exact file/revision. |
| V13 | DBX: write with an uncertain outcome | No automatic retry; outcome reconciled at the destination. |
| V14 | Craft: create, save, and export | Native file opens, preview is checked, and both identify the same revision. |
| V15 | Craft: review from another client | Correct file retrieved; compatible app/format; local session not confused with a remote one. |
| V16 | Craft: two concurrent edits | Conflict or ownership detected; versions preserved. |
| V17 | Keyboard and themes | Text entry, AltGr/composition, shortcuts, focus, contrast, and reduced motion work. |
| V18 | Install/update/remove in the laboratory | Rerunning does not duplicate modules; existing configuration and sessions preserved. |
| V19 | Install alongside the daily layout | Returning to the previous layout does not disrupt operations. |
| V20 | Two users/Firstmates | Explicit isolation or sharing; actions do not cross homes/tasks with similar IDs. |

## Matrix and fixtures

Run applicable scenarios on all three operating systems in the [matrix](cross-platform.md). Fixtures must be small, fictional, and isolated: a test repository/PR, a test database defined for the operation, and a Craft file without private content.

Disconnection tests differ from process-termination tests. Recovery after server reboot can only be claimed if it was separately included and exercised.

## Execution records

Each run records the date, client OS/CPU, logical execution host, versions/commits, scenario, fixture, expected result, observed result, evidence, and limitations. Outcomes are `passed`, `failed`, `blocked`, or `not run`.

Keep private evidence outside public Git. When updating this repository's status, publish sanitized summaries only. Screenshots must demonstrate enough of the result without exposing tokens, real records, or customer content.

## Partial checks

- `herdr-app check`: module/initial-render validation, without proof of continuity or complete interaction.
- `initialize` and `tools/list`: MCP connectivity/discovery, without proof of reading, editing, export, or UI behavior.
- Builds/unit tests: behavior of the tested code, without proof of application launch at the destination.
- Authenticated `gh`: GitHub access, without proof of the correct checkout or review.
- SQL without an error: an accepted command, without sufficient proof of the intended effect or correct target.

Choose checks proportional to the increment. Repeat testing when a change, failure, or relevant uncertainty justifies it; do not restart an entire test battery without a reason.
