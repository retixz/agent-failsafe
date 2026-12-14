# 5. Agents debug with evidence, never with sensitive data

> **TL;DR**
> - **What:** Every project: no secrets in the agent's reach, training off, and any secret a session saw gets rotated. When agents can reach customer data: production through its logs only, vaults by key name only, test data through a hide-by-default policy.
> - **Why:** Whatever enters the agent's context goes to the model provider, to a plain-text transcript on disk, and into whatever the agent writes next.
> - **Start with:** The `.env` deny rules and the [`no-env.js`](../reference/.claude/hooks/no-env.js) hook, and training off in your Claude privacy settings.

**The rule.** Two tiers.

- **Baseline, every project**: secrets never reach the agent, nobody's sessions are used for training, and a secret that ever reached a session is rotated. It costs almost nothing and slows nobody down.
- **When the agent can reach customer data**: agents read the evidence debugging needs (logs, key names, synthetic test data) through read-only tools, and nothing sensitive. Production through its logs only, vaults by key name only, dev and test data through a policy that hides every field not classified as safe. This one has a cost, so it applies only where the signals below say so.

In both, a secret or a person's data in a log is a bug in the code, fixed there.

## Why

An agent with the real log line finds the cause; one that can only read code guesses. But read-only access doesn't stop it printing a vault secret or a customer's record, and what is printed has already left. Whatever enters an agent's context goes to:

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

- **Vaults: existence only.** "`PAYMENT_API_URL` exists in staging but not in production" is enough to tell the developer where to look; the developer reads or changes the value.
- **Production: logs only.** If the logs aren't enough, the fix is better logging, not access for the agent.
- **Proving a leak is fixed: count, never print.** Reproducing a leak puts the data in tool output on purpose. A probe that counts the matching values in the log and prints only the count proves the fix without repeating the data.

A team can grant more, for example a masked view of production data, but only as an ADR and a reviewed hard stop (principle 7).

## Tools for agents

Agents read the evidence through small read-only tools in `tools/agent/`. Build **logs first**, write a tool only when the agent has needed the same evidence twice, and document an existing read-only CLI (`gh`, `kubectl logs`) before wrapping one. Every tool is read-only by construction, loads `env.js` first so no setting reaches the console, and passes records through `policy.js`.

Read-only stops a tool from changing an environment, not from disclosing what is in it: anything printed has already left. So disclosure gets its own layers, strongest first: no access beyond the defaults and credentials that can't read the sensitive parts (hard stops, [principle 7](07-harness.md)), then hide-by-default records and a shallow mask on output (guards).

Which tools to build, the disclosure layers in full, and the rules for building and recording a tool: [`reference/tools/agent/README.md`](../reference/tools/agent/README.md).

## Reference files

- [`reference/tools/agent/`](../reference/tools/agent/README.md): `env.js` (no setting reaches the console), `policy.js` and `data-policy.json` (hide by default, pseudonyms), `redact.js` (a shallow mask). Each runs its own self-test: `node <file>`.
- [`reference/.env.example`](../reference/.env.example): settings layout, `<ENV>_<NAME>` keys.
- [`reference/.claude/hooks/no-env.js`](../reference/.claude/hooks/no-env.js) and the `.env` deny rules in [`reference/.claude/settings.json`](../reference/.claude/settings.json).
