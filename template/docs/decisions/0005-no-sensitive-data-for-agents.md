# 0005: Agents have no access to sensitive data by default

Status: accepted · Date: {{TODAY}}

## Context

What an agent reads goes into its context and on to the model provider, so read-only access still discloses. Debugging needs evidence, but rarely the sensitive values themselves: which vault key is involved, not its value; what failed in production, not the customer's record.

## Decision

- **Production**: agents read its logs only. No credential for production data, production APIs or vault values exists for them.
- **Vaults and secret stores**: key names only, on every environment, so the agent can point the developer to the key to check. The developer reads and changes values.
- **Dev and test**: synthetic or anonymised data only, read through `tools/agent/` and `data-policy.json`, which hides every field not classified as safe.
- **A secret or personal data in a log is a bug in the code**: the agent reports it in a bug issue without the value, and the code is fixed to stop logging it. A shallow mask on all tool output catches the common shapes meanwhile.

Each of these is enforced by a hard stop in `docs/guides/harness.md`. More access needs a new ADR and a reviewed stop.

## Alternatives rejected

- Read access to vault values to debug configuration: the agent only needs to know which key; the value stays with the developer.
- Production database access for hard bugs: better logs fix the next bug too; access only widens what can leak.
- Masking harder instead of fixing code that logs sensitive data: the mask is a net, the code is the bug.

## Consequences

- Some bugs take a round trip: the agent names the key or the missing log line, the developer checks.
- Logging quality matters more: what production logs don't say, nobody can debug from there.
- Production log access is itself a decision for the organisation (`docs/guides/working-with-agents.md`, "Data and the model provider").
