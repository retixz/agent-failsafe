# 5. Agents debug with evidence, never with sensitive data

**The rule.** Two tiers.

- **Baseline, every project**: secrets never reach the agent, nobody's sessions are used for training, and a secret that ever reached a session is rotated. It costs almost nothing and slows nobody down.
- **When the agent can reach customer data**: agents read the evidence debugging needs (logs, key names, synthetic test data) through read-only tools, and nothing sensitive. Production through its logs only, vaults by key name only, dev and test data through a policy that hides every field not classified as safe. This one has a cost, so it applies only where the signals below say so.

In both, a secret or a person's data in a log is a bug in the code, fixed there.

## Why

An agent that can only read code guesses; with the real log line and the real error it finds the cause. But read-only access stops an agent from changing anything, not from printing a vault secret or a customer's record, and what is printed has already left. Whatever enters an agent's context goes to:

- **the model provider**, kept for its retention period, and used for training on some plans (below);
- **the session transcript** on the developer's disk, in plain text (`~/.claude/projects/`);
- **whatever the agent writes next**: an issue, a commit, a PR description, a log. In practice this is where most leaks end up, and it outlives any retention period;
- **whoever steers the agent** through text it reads (prompt injection, principle 7).

None of these needs a model trained on the data, so turning training off isn't enough on its own. What never enters the context can't leak by any of these routes.

Masking by pattern can't fix this alone: it only knows what someone thought of. Hiding by default turns "a new column leaks until someone notices" into "a new column is hidden until someone classifies it".

**Evidence.** OWASP's Top 10 for LLM applications lists *Sensitive Information Disclosure* and *Excessive Agency*, both mitigated by least privilege and minimal tools ([OWASP LLM06](https://genai.owasp.org/llmrisk/llm06:2025-excessive-agency/)). GitGuardian found 6.4% of public repositories with Copilot active leaked at least one secret, against 4.6% of all public repositories ([GitGuardian, 2025](https://www.gitguardian.com/state-of-secrets-sprawl-report-2025)): observational vendor data, it shows the risk, not that the assistant caused it. Meta's *Agents Rule of Two*: an agent that reads untrusted input shouldn't also hold sensitive data ([Meta](https://ai.meta.com/blog/practical-ai-agent-security/)).

**Training.** Since August 2025, Claude's Free, Pro and Max plans, Claude Code included, use chats and coding sessions for training unless the setting is off (claude.ai/settings/data-privacy-controls). With training on, sessions are kept for 5 years; with it off, for 30 days. Team, Enterprise and the API fall under the commercial terms, which don't train on them unless the customer opts in ([Anthropic](https://www.anthropic.com/news/updates-to-our-consumer-terms), [Claude Code data usage](https://code.claude.com/docs/en/data-usage)). Check the current terms: they change.

## Baseline: every project

| Rule | How | Cost |
|---|---|---|
| Training off, or a commercial plan for work code | The privacy setting on every personal account; Team, Enterprise or the API for work, or the organisation's written OK | A setting |
| The agent can't read `.env` | Deny rules for Claude's file tools, and the `no-env.js` hook on its shell: it refuses commands that name `.env` and recursive searches that read ignored files (`grep -r`). `rg` and `git grep` skip ignored files, so they stay allowed | None: the agent needs a key's name, not its value |
| `.env` gitignored; secret scanning and push protection | `git check-ignore .env`; the repository's security settings | Free on GitHub |
| A limited agent token | [Principle 7](07-harness.md), "The agent's GitHub token" | Ten minutes, once |
| A secret or personal data in a log is a bug | A bug issue that names the code and the log source, without repeating the value; the code stops logging it | One fix, which stops the leak everywhere |
| A secret that reached a session is rotated | Rotate first, then find how it got there | One rotation |
| No feedback from sessions that saw sensitive data | Don't send `/bug` or ratings from them: feedback is kept apart from sessions | None |

## When you hold customer data

Any of these means the second tier applies:

- Production holds personal, financial or health data, or other customers' secrets.
- Dev or test environments hold a copy of production data, or data nobody can prove is synthetic.
- An agent credential can read database records, vault values or a production API.
- The organisation is regulated (finance, health, public sector), or a contract limits where customer data may go.

None of them: the baseline is enough, and a library or CLI needs no tools beyond its test suite and the CI's CLI. A cheaper way out of the second and third signals is often to make the dev and test data synthetic and the credentials narrower; then the hide-by-default policy isn't needed.

## Check your repo

Baseline:

- Is training off on every personal account used for this code, or is the work under a commercial plan?
- Is `.env` gitignored, and does a session refuse both `cat .env` and `grep -r <a key name> .`?
- Are secret scanning and push protection on?
- Does the code log personal data or secrets? Each one is a bug to open, not a reason to mask harder.

When you hold customer data:

- Where do logs, data, settings and secrets live, per environment? Which scripts or CLIs does the team already use to read them?
- Are dev and test data real copies or synthetic?
- What can the agent's credentials read today: vault values, production data, personal columns?
- Which model providers and plans may the organisation's data go to?

## Options

| Option | Keeps | Costs | When |
|---|---|---|---|
| **Baseline only** | Secrets out of every session | Almost nothing | None of the signals above |
| **Baseline and the defaults below** | Evidence for debugging, nothing sensitive in the agent's context | A policy file to keep current; sometimes a field to classify | Any signal above |
| **Hybrid: baseline, synthetic data readable in full** | The same, when nothing in dev and test comes from production | Proving the data is synthetic | Dev and test data are generated |
| Keep agents reading real data | Convenience | Customer data in a model provider's requests, transcripts and issues | Only with the organisation's written OK, as an ADR and a reviewed stop (principle 7) |

**Rejected.** Read access to vault values "to debug configuration": the agent only needs to know which key is involved. Production database access "for hard bugs": better logs fix the next bug too. Masking harder when a log leaks: the code that logs it is the bug. A production copy in dev "because it is only dev": it is still customer data, now in more places. Trusting the agent not to print it: it can't know what it hasn't seen. Training off as the whole answer: the context still reaches the provider, the transcript and whatever the agent writes.

## What agents may read, by default

For the second tier. Agents have no access to sensitive data. They read what debugging needs and nothing more:

| Source | Dev and test | Production |
|---|---|---|
| Logs, traces, error trackers | Read, masked | Read, masked: the way production is debugged |
| Databases, queues, storage | Synthetic or anonymised data only, through `policy.js` | No access |
| Vaults, secret stores, parameter stores | Key names only: which keys exist, never a value | Key names only |
| Configuration files in the repository | Read: they are code | Read |
| APIs | Read calls; writes only with the developer's OK for each call | No access |
| CI runs, deploy history, issues | Read | Read |

- **Vaults: existence only.** Knowing that `PAYMENT_API_URL` exists in staging but not in production is enough to tell the developer where to look ("the error starts at the vault key `PAYMENT_API_URL`, missing in production: please check it"). The developer reads or changes the value; the agent never does.
- **Production: logs only.** If the logs aren't enough to debug something, the fix is better logging (a reviewed change to the code), not access for the agent.
- **A secret or a person's data in a log is a bug in the code, not in the workflow.** The agent opens a bug issue that names the code that logs it and the log source, without repeating the value, and the code is fixed to stop logging it. Until then the shallow mask (`redact.js`) on log output catches the common shapes.

A team can grant more, for example a masked view of production data, but only as a decision (an ADR) and as a reviewed hard stop (principle 7).

## Deciding which tools

Go through the questions an agent asks while working on this project, and for each one answer: where is the evidence, and how can an agent read it within the defaults above?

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

**Use what exists first.** If a standard CLI already does it read-only and doesn't print secrets (`gh`, `kubectl get`/`logs`, a cloud provider's read-only role), document it in `tools/agent/README.md` instead of wrapping it. Wrap it only to add what it lacks: masking, read-only enforcement, the environment switch.

## Two risks, two sets of controls

A tool can **change** an environment, and it can **disclose** what is in it. Read-only access only solves the first. Everything a tool prints enters the agent's context and is sent to the model provider, so a read-only tool that prints a vault secret or a customer's record has already leaked it.

**Against changes**: read-only by construction (below).

**Against disclosure**, strongest first. Use every layer the project can; each one catches what the one above misses. Layers 1 and 2 are hard stops of the harness ([principle 7](07-harness.md)): they hold even when an agent doesn't cooperate, and a person reviews them. Layers 3 and 4 live in code the agent can bypass: they stop accidents, not a determined or confused agent. Layer 5 is both: secret scanning and push protection are hard stops on the git host; deny rules and the hook are guards.

1. **No access the defaults don't allow.** No agent credential for production data, production APIs, or any vault value. Dev and test hold synthetic or anonymised data, never a production copy.
2. **Credentials that can't read the sensitive parts.** A vault policy that can only list (no read on any path). A log reader role that can query logs and nothing else. In dev and test, a database role that reads masking views, or has column grants without the personal and secret columns. What the credential can't read, no tool bug can print.
3. **Show by allowlist, hide by default** (`policy.js`, `data-policy.json`), for dev and test records. Each field is classified: `public` is shown, `personal` becomes a pseudonym (the same value gives the same tag within one run, so rows can be compared and joined, but it can't be reversed or matched across runs), `secret` and anything unclassified are hidden. A new column is hidden until someone classifies it in a reviewed change.
4. **A shallow mask on everything printed** (`env.js`, `redact.js`), logs above all: every `.env` value, provider token formats, keys, JWTs, credentials in URLs, emails, card numbers (Luhn-checked), IBANs (checksum-checked), crashes included. It catches the common shapes of the code bugs above, not every leak.
5. **Guards outside the tools**: agents can't read `.env` (file-tool deny rules, the Claude hook on shell commands); secret scanning and push protection on the repository catch what slips into a commit, issue or PR.

Is the model provider allowed to process even logs and synthetic data (contract, retention, region)? That is the organisation's decision, not the agent's; write it down in the team's [`working-with-agents.md`](../reference/docs/guides/working-with-agents.md), "Data and the model provider".

## Building a tool

- **Read-only by construction**, not by promise: one statement per call; for SQL only `SELECT` or `WITH … SELECT`, on a read-only connection or replica; for vaults LIST only; for APIs reads by default and writes behind a flag the developer approves per call. Prefer credentials that can't do more than the tool needs.
- **Requires `env.js` first**: it masks every `.env` value in everything the tool prints, crashes included. A child process's output is piped and printed, never inherited.
- **Records go through `policy.js`** (`filterRow`) before printing; output written elsewhere (a file, an issue) through `redact.js`. A query tool refuses `SELECT *`, so every column shown is one someone asked for and the policy classifies.
- **The environment is explicit**: `--env staging`; the default is the safest one (dev). A missing setting is an error, never a fallback to another environment. A tool refuses environments the defaults above don't allow it.
- **Bounded output**: a default limit, newest first, a way to narrow (time window, id, text). An agent's context is small.
- **Errors that say what to do**: "LOGS_TOKEN expired: paste a fresh one in .env", not a stack trace.
- **Self-test** for anything non-trivial (`env.js`, `redact.js` and `policy.js` each have one: `node tools/agent/<file>`).
- Tools that grant permissions (privileged-access activation, logins) are run by the developer, not the agent.

## Recording a tool

One row in `tools/agent/README.md`: what it answers, the command, which environments, what it needs (network, access, a token). Any tool that writes is marked as such.

## Reference files

- [`reference/tools/agent/`](../reference/tools/agent/README.md): `env.js` (no setting reaches the console), `policy.js` and `data-policy.json` (hide by default, pseudonyms), `redact.js` (a shallow mask). Each runs its own self-test: `node <file>`.
- [`reference/.env.example`](../reference/.env.example): settings layout, `<ENV>_<NAME>` keys.
- [`reference/.claude/hooks/no-env.js`](../reference/.claude/hooks/no-env.js) and the `.env` deny rules in [`reference/.claude/settings.json`](../reference/.claude/settings.json).
