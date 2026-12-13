# tools/agent: read the environments

For developers and coding agents. What tools may read, and why: [guide, principle 5](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/05-evidence-without-sensitive-data.md). Which tools to build and how: [below](#which-tools-to-build). Settings: `.env.example` at the repository root.

| Answers | Command | Needs |
|---|---|---|
| What we are working on | `gh issue list --assignee @me` | `gh auth login` with the agent's token (`docs/guides/working-with-agents.md`) |
| What failed in CI | `gh run list`, `gh run view <id> --log-failed` | the same token, Actions: read |
| {{one row per tool: logs, data, configuration, deployed versions, …}} | `{{command}}` | {{network, access, token}} |

Add `--env staging|prod` to read another environment. Keys are `DEV_NAME`, `STAGING_NAME`, `PROD_NAME`; a missing one is an error, never a fallback to dev.

## Rules for agents

- Every tool here is read-only unless its row says it writes: those only with the developer's OK for each call.
- Tools that grant permissions are run by the developer.
- What tools may read, by default: production logs; vault key names, never values; dev and test data ([guide, principle 5](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/05-evidence-without-sensitive-data.md)).
- Dev and test records are shown as `data-policy.json` allows (`policy.js`): public fields as they are, personal ones as pseudonyms, secret and unclassified ones hidden. Need a hidden field? The developer classifies it in a reviewed change.
- Secrets and recognisable personal data are masked in everything a tool prints (`env.js`, `redact.js`). Never add an option to print them, and never rename a field in a query to get past the policy or the mask.
- `.env` is never read or printed by an agent; the tools read it (`env.js`), after the shell environment.

## Building blocks

- `env.js` (self-test: `node tools/agent/env.js`): `env('NAME')` reads `<ENV>_NAME` from the shell environment, then `.env`, for the environment chosen with `--env`. Every tool requires it first: on load it registers every value in `.env` and every `<ENV>_` value in the shell with the mask, and redacts everything written to stdout and stderr, including uncaught errors and rejections.
- `policy.js` (self-test: `node tools/agent/policy.js`): `filterRow(policy, source, row)`, with `load()` reading `data-policy.json`. Every record goes through it before printing.
- `data-policy.json`: field classes (`secret`, `personal`, `public`) as `<source>.<field>` patterns. Unlisted means hidden. Reviewed like code.
- `redact.js` (self-test: `node tools/agent/redact.js`): `redactText(s)`, for output that leaves the tool another way (a file, an issue body); `env.js` already applies it to the console.

What the console redaction doesn't cover, so tools don't do it:

- A child process with inherited output (`stdio: 'inherit'`) writes past the mask: pipe its output and print it with `console.log`.
- A value split across two `write()` calls: print whole values with `console.log` or `console.error`.
- Values shorter than 8 characters (4 for keys named like a secret, such as `PASSWORD` or `TOKEN`): masking `true` or `443` everywhere would garble all output.

## Which tools to build

Go through the questions an agent asks while working on this project, and for each one answer: where is the evidence, and how can an agent read it within the defaults ([guide, principle 5](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/05-evidence-without-sensitive-data.md), "What agents may read, by default")?

| Question the agent asks | Evidence | Typical tool |
|---|---|---|
| What actually failed? | Logs, traces, error trackers | `logs`: by error, text, time window, request or operation id; newest first; limited output; masked |
| What does the data look like? (dev and test) | Databases, queues, storage | `db`: one read-only query per call, through `policy.js` |
| Which settings exist? | Vaults, parameter stores, feature flags | `settings`: key names per environment, and which keys one environment has and another lacks; never values |
| What is deployed where? | CI runs, release tags, image tags, deploy history | the CI's own CLI (`gh run list`, `gh run view --log-failed`), or `deployed`: version per environment |
| Does my change work before it is deployed? | Running the code | the project's own test command; for code that only runs on a platform, a local `run` harness with writes recorded, not executed |
| What does this endpoint answer? (dev and test) | The running API | `api`: calls with a per-developer client; reads freely, writes only with the developer's OK for each call |
| What are we working on? | Issues | the tracker's CLI (`gh`, `glab`) |

Order of building: **logs first** (they turn "an error occurred" into the real exception), then settings, then data, then the rest as the work needs it. Write a tool when the agent has needed the same evidence twice, not before.

**Use what exists first.** If a standard CLI already does it read-only and doesn't print secrets (`gh`, `kubectl get`/`logs`, a cloud provider's read-only role), add a row for it in the table at the top instead of wrapping it. Wrap it only to add what it lacks: masking, read-only enforcement, the environment switch.

## Two risks, two sets of controls

A tool can **change** an environment, and it can **disclose** what is in it. Read-only access only solves the first. Everything a tool prints enters the agent's context and is sent to the model provider, so a read-only tool that prints a vault secret or a customer's record has already leaked it.

**Against changes**: read-only by construction (below).

**Against disclosure**, strongest first. Use every layer the project can; each one catches what the one above misses. Layers 1 and 2 are hard stops of the harness ([`harness.md`](../../docs/guides/harness.md)): they hold even when an agent doesn't cooperate, and a person reviews them. Layers 3 and 4 live in code the agent can bypass: they stop accidents, not a determined or confused agent. Layer 5 is both: secret scanning and push protection are hard stops on the git host; deny rules and the hook are guards.

1. **No access the defaults don't allow.** No agent credential for production data, production APIs, or any vault value. Dev and test hold synthetic or anonymised data, never a production copy.
2. **Credentials that can't read the sensitive parts.** A vault policy that can only list (no read on any path). A log reader role that can query logs and nothing else. In dev and test, a database role that reads masking views, or has column grants without the personal and secret columns. What the credential can't read, no tool bug can print.
3. **Show by allowlist, hide by default** (`policy.js`, `data-policy.json`), for dev and test records. Each field is classified: `public` is shown, `personal` becomes a pseudonym (the same value gives the same tag within one run, so rows can be compared and joined, but it can't be reversed or matched across runs), `secret` and anything unclassified are hidden. A new column is hidden until someone classifies it in a reviewed change.
4. **A shallow mask on everything printed** (`env.js`, `redact.js`), logs above all: every `.env` value, provider token formats, keys, JWTs, credentials in URLs, emails, card numbers (Luhn-checked), IBANs (checksum-checked), crashes included. It catches the common shapes of the code bugs above, not every leak.
5. **Guards outside the tools**: agents can't read `.env` (file-tool deny rules, the Claude hook on shell commands); secret scanning and push protection on the repository catch what slips into a commit, issue or PR.

Is the model provider allowed to process even logs and synthetic data (contract, retention, region)? That is the organisation's decision, not the agent's: [`working-with-agents.md`](../../docs/guides/working-with-agents.md), "Data and the model provider".

## Building a tool

- **Read-only by construction**, not by promise: one statement per call; for SQL only `SELECT` or `WITH … SELECT`, on a read-only connection or replica; for vaults LIST only; for APIs reads by default and writes behind a flag the developer approves per call. Prefer credentials that can't do more than the tool needs.
- **Requires `env.js` first**: it masks every `.env` value in everything the tool prints, crashes included. A child process's output is piped and printed, never inherited.
- **Records go through `policy.js`** (`filterRow`) before printing; output written elsewhere (a file, an issue) through `redact.js`. A query tool refuses `SELECT *`, so every column shown is one someone asked for and the policy classifies.
- **The environment is explicit**: `--env staging`; the default is the safest one (dev). A missing setting is an error, never a fallback to another environment. A tool refuses environments the defaults don't allow it.
- **Bounded output**: a default limit, newest first, a way to narrow (time window, id, text). An agent's context is small.
- **Errors that say what to do**: "LOGS_TOKEN expired: paste a fresh one in .env", not a stack trace.
- **Self-test** for anything non-trivial (`env.js`, `redact.js` and `policy.js` each have one: `node tools/agent/<file>`).
- Tools that grant permissions (privileged-access activation, logins) are run by the developer, not the agent.
- **Record it**: one row in the table at the top: what it answers, the command, which environments, what it needs (network, access, a token). Any tool that writes is marked as such.
