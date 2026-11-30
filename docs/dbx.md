# DBX in the development workflow

## Requirement and discovery

The initial planning baseline below is supplemented by the
[execution report](execution-report.md): Windows DBX Desktop was observed and a
new fictional local SQLite connection passed schema/read/controlled-update/
verification calls through MCP. This does not select production topology or
validate remote DBX deployment, other engines, tenants or global policy.

The user already uses [DBX](https://github.com/t8y2/dbx) for database analysis and script execution. The location of DBX, connections, and credentials has not been confirmed: client, Firstmate server, or Web instance. No databases were accessed while preparing this documentation.

Upstream offers Desktop, CLI, MCP, and Web/Docker. These components have separate installation steps and requirements. Installing DBX Desktop does not automatically install the MCP executable.

## Proposed topology

Prefer an agent execution path that remains available on the server independently of the connected client. Two options should be evaluated:

| Option | Agents | Human review | Prerequisite |
| --- | --- | --- | --- |
| CLI/MCP on the executor | Uses authorized connections from that host's storage. | Client DBX Desktop or reports/previews. | Confirm native-driver or bridge requirements per engine. |
| DBX Web in the remote environment | CLI/MCP points to the documented Web backend. | Client browser accesses Web over VPN/tunnel. | Validate authentication, users, policies, and actual behavior before sharing. |

Local DBX Desktop remains a useful specialized tool. Its connection IDs must not be assumed to match another installation merely because their display names match.

Do not assume DBX Web is a fully isolated multiuser service just because it has a login. Determine how users, connections, and permissions will be separated. Web deployment is a proposal, not a selected architecture.

## Data panel contract

Show the execution machine, logical profile/connection, engine, database, environment, and tenant scope when applicable to the actual target. Also show the effective policy, query file/commit, and execution timestamp.

Proposed actions:

- Inspect the schema and generate task context.
- Open versioned SQL in the editor or VS Code.
- Run analysis within the authorized scope and show bounded results.
- Prepare script application with an explicit target and effect.
- Open DBX Web or Desktop through a documented, available mechanism.
- Attach an appropriate summary and evidence to the task without copying sensitive records into the public repository.

Do not invent a URI to open a connection/file in DBX. The `dbx_open_table` and `dbx_execute_and_show` tools require a running Desktop instance; MCP documentation states that UI tools are hidden in Web mode. Calling them on the server does not automatically open a window on the laptop.

## CLI and MCP

Documented discovery and analysis commands, to be run later only in the selected environment:

```text
dbx doctor
dbx capabilities
dbx connections list --json
dbx schema describe CONNECTION TABLE --json
dbx query CONNECTION --file ./query.sql --limit 50 --timeout 10s --json
dbx dbml CONNECTION --out schema.dbml
dbx docs CONNECTION --out schema.html
```

Names are placeholders. Diagnostics, connection listings, and schemas may reveal private metadata; review their output before publishing. In the CLI documentation consulted, queries are read-only by default; write flags cannot expand saved policies. The installed engine and version determine direct support or a Desktop/Agent/JDBC dependency. [Official CLI](https://github.com/t8y2/dbx/blob/main/packages/cli/README.md).

For MCP, inspect the actual tools and scopes exposed. Upstream modes are `read_only`, `safe_write`, and `high_risk_write`, with allowlists and other protections managed by DBX. Do not reproduce this policy solely as a visual Herdr toggle. [Official MCP](https://github.com/t8y2/dbx/blob/main/packages/mcp-server/README.md).

CLI/MCP can access DBX Web using `DBX_WEB_URL` and, when necessary, `DBX_WEB_PASSWORD`, configured outside Git. Prefer these interfaces. The [HTTP API](https://github.com/t8y2/dbx/blob/main/docs/content/docs/web-api.mdx) is described as internal and subject to change; do not build the adapter around routes copied from the UI.

## Applying scripts

The product should support authorized work with traceability:

1. Identify the exact file and revision, host, connection, database, and scope.
2. Display expected effects, preconditions, and follow-up checks.
3. Prepare an operation compatible with the engine and effective permissions.
4. Execute within the task's authorization without expanding to another environment.
5. Record success, failure, or an uncertain outcome; verify the database effect where appropriate.

Do not assume all DDL is transactional or that every engine will roll back an entire batch. Do not automatically retry a write after a timeout/reconnection without determining whether it already happened. Scripts need a resumption/idempotency strategy when the use case requires it.

An apply button must show the concrete target and script. Approval requirements depend on the request and actual environment rules; this documentation neither grants blanket production authorization nor requires reconfirming every already-authorized read.

## Evidence and storage

Shareable scripts belong in the appropriate SmartComex repository. This repository contains integration code and fictional examples, not the product's actual migrations. Exports, real schemas, plans, and results may contain private information and need restricted storage and defined retention.

Record the task reference, SQL hash/revision, logical target, timestamps, outcome, and verification. Do not save passwords, real rows, or tokens as default evidence. Apply row, duration, and volume limits; larger results should be available through a controlled file rather than dumped into prompts.
