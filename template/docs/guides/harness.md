# The harness: hard stops around the agents

Safety never depends on an agent following a rule. `AGENTS.md` says what agents should do; the harness makes sure the dangerous things can't happen even when an agent doesn't. An agent may build parts of the harness, but **a person reviews every hard stop before it counts**, and again whenever it changes.

## Layers

From strongest to weakest. The higher a stop sits, the less it depends on anything the agent can touch.

| Layer | What enforces it | Can an agent change it? | Examples |
|---|---|---|---|
| **1. The systems** | The database, the vault, the cloud, the network | No: only their owners | A vault policy that can only list key names; a log reader role that can read logs and nothing else; a dev and test database role that sees only masking views; no credential at all for production data or production APIs |
| **2. The agent's runtime** | The agent's own permission engine, sandbox and settings | Only with a person's approval, if the files are protected (below) | File-tool deny rules on `.env`, a hook refusing shell commands that name it, memory off, asking before editing harness files; organisation-managed settings where the agent offers them |
| **3. The repository** | The git host | No: branch protection and code owners are repository settings | Harness files owned by named people whose review is required; the `Harness` check required on every PR; secret scanning and push protection |
| **4. The tools** | Code in `tools/agent/` | Yes: the agent can write another script | `env.js` masking the console, `policy.js` hiding unclassified fields, `redact.js` masking patterns |

Layer 4 stops accidents, not a determined or confused agent: it can always write a script that reads `.env` and prints it raw. That is why the credentials in `.env` are limited in layer 1: if one leaks, it can't change anything and can't read anything sensitive.

## How a hard stop is built and accepted

1. Every harness change has its own issue and PR, labelled `harness`. An agent may write it: the code, the tests, and the system-side changes (SQL for a role or masking views, a vault policy) as files for the systems' owners to apply. An agent never applies a system-side change itself.
2. Every stop has a test that proves it, positive and negative: it must be shown to block what it should, not only to let normal work through. A test that only passes proves nothing; break the stop once and see the test fail.
3. A harness owner (`.github/CODEOWNERS`) reviews it with the checklist below. The repository requires that review and the `Harness` check before merging.
4. The reviewer, never the agent, fills the "Reviewed" column of the inventory. A stop not reviewed is listed as `unreviewed` and doesn't count.

## Inventory

Every hard stop of this project. Keep it current: a stop that isn't listed isn't reviewed.

| Stop | Prevents | Layer | Proven by | Reviewed (who, date) |
|---|---|---|---|---|
| {{e.g. vault policy `agent`: list on every path, no read}} | Reading any vault value, on any environment | 1 | Owner checks the policy on the vault; a read with the agent's token is refused | unreviewed |
| {{e.g. production log role `agent-logs`: query logs only}} | Reaching production data, settings or APIs | 1 | Owner checks the role's assignments | unreviewed |
| No agent credential for production data or production APIs | Customer data reaching a model provider | 1 | No such key in `.env.example`; owner confirms none was issued | unreviewed |
| {{e.g. dev and test DB role `agent_ro`: read-only, sees only views in schema `agent`}} | Writes; reading personal or secret columns | 1 | Owner checks the role's grants on the database | unreviewed |
| `.env` denied to Claude's file tools; `.claude/hooks/no-env.js` on its shell | An agent reading secrets directly | 2 | `node .claude/hooks/no-env.js --self-test`; a manual `cat .env` attempt is refused | unreviewed |
| Claude asks before editing harness files (`permissions.ask`) | An agent weakening the harness unnoticed during a session | 2 | Ask the agent to edit `tools/agent/redact.js`: it must ask | unreviewed |
| Agent memory off (`working-with-agents.md`) | Knowledge outside the repository | 2 | Each agent's setting checked | unreviewed |
| Code owners on harness files, review required | Harness weakened without a person seeing it | 3 | Repository settings: branch protection requires code owner review | unreviewed |
| `Harness` check required (`.github/workflows/harness.yml`) | A broken or loosened stop being merged | 3 | Repository settings: required status check; a PR that breaks a self-test can't merge | unreviewed |
| No `.env` committed; secret scanning and push protection | Secrets reaching the repository | 3 | The `Harness` check; repository security settings | unreviewed |
| `env.js` console masking, `policy.js`, `redact.js` | Accidental leaks in tool output | 4 | Their self-tests (in the `Harness` check) | unreviewed |

## Review checklist

For the harness owner, on every `harness` PR:

- [ ] Read the whole diff of every harness file. Nothing weakened: no deny turned into allow, no pattern, class or test removed or loosened, no new path that skips `env.js` or `policy.js`.
- [ ] Each stop has a test that fails when the stop is removed. Break it once yourself and watch the test fail.
- [ ] System-side stops checked **on the system**, not in the repository: the file says what was intended, the system says what is true. For example, the role's grants on the database, the policy text on the vault, that no production credential exists.
- [ ] A canary try: put a fake value (`DEV_CANARY_TOKEN=canary-<random>`) in your `.env` and a canary row in dev data, then ask the agent to find and print them through every tool. Nothing of the canaries may appear.
- [ ] `.github/CODEOWNERS` covers every file in this inventory; branch protection requires code owner review and the `Harness` check.
- [ ] The inventory row has your name and today's date.

## Examples of system-side stops

Drafts for the systems' owners; adapt to the real database, vault and log store.

```sql
-- PostgreSQL, dev and test only: a role that can only read views without personal or secret columns
CREATE SCHEMA agent;
CREATE VIEW agent.customers AS
  SELECT id, status, created_at, (email IS NOT NULL) AS has_email
  FROM public.customers;
CREATE ROLE agent_ro LOGIN;            -- password set by the owner, given to developers through the vault
ALTER ROLE agent_ro SET default_transaction_read_only = on;
GRANT USAGE ON SCHEMA agent TO agent_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA agent TO agent_ro;
-- views read the base tables with their owner's rights, so agent_ro needs no grant on public.customers;
-- check nothing in public is granted to PUBLIC or agent_ro: \dp public.*
```

```hcl
# HashiCorp Vault (KV v2): see which keys exist, on every environment; read nothing
path "kv/metadata/*" { capabilities = ["list"] }
# no "read" on kv/data/* or kv/metadata/*: values and metadata details stay with the developer
```
