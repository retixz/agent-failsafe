# 4. Agents read; people change environments

> **TL;DR**
> - **What:** Agents read and propose. Deploys, writes and pipeline runs need the developer's OK, one action at a time. Agents check their own work locally before handing it over.
> - **Why:** Environments carry other people's work, and an agent that read untrusted text may be acting on someone else's instructions.
> - **Start with:** The `ask` rules in [`reference/.claude/settings.json`](../reference/.claude/settings.json) and the [`verify.js`](../reference/.claude/hooks/verify.js) Stop hook, which runs your checks before the agent hands work back.

**The rule.** Agents gather evidence and propose. Deploys, writes to databases, configuration or queues, pipeline runs and changes in shared tools need the developer's OK, one action at a time. An OK is not reused for the next one. Their own work they check themselves: they run the tests and the app on their own machine and read the result before handing it over, so the developer's time goes on the plan and the review.

## Why

Environments carry other people's work, and an agent's change is hard to attribute and undo. A person on every change keeps accountability with someone who knows the context. A standing OK turns into an agent doing things nobody remembers approving. And an agent that read something untrusted (a log, an issue, a web page) may be acting on someone else's instructions.

**Evidence.** Meta's *Agents Rule of Two*: until prompt injection can be reliably stopped, an agent should have at most two of untrusted input, access to sensitive systems or data, and the power to change state ([Meta](https://ai.meta.com/blog/practical-ai-agent-security/)), building on Simon Willison's "lethal trifecta" ([Willison](https://simonwillison.net/2025/Nov/2/new-prompt-injection-papers/)). OWASP LLM06 *Excessive Agency*: least privilege and minimal tools ([OWASP](https://genai.owasp.org/llmrisk/llm06:2025-excessive-agency/)). Industry guidance, not measured outcomes.

Checking its own work: Anthropic's Claude Code best practices recommend giving the agent a check it can run (tests, a build, a screenshot to compare against): with one it iterates on its own; without one, the developer becomes the only check ([Claude Code docs](https://code.claude.com/docs/en/best-practices)). Vendor guidance, not a measured outcome.

## Check your repo

- Which CI workflows deploy or write, and what triggers them (push, PR, manual)?
- Who deploys to each environment today?
- Which commands that write (migrations, seeding, cloud CLIs) could the agent run from its shell, with which credentials?
- Are dangerous pipelines disabled, and is the reason written down?
- Can the agent build, test and run the app itself, with the commands written in `AGENTS.md`? Can it see the result (the page, the CLI's output, the logs), or only an exit code?
- What data does a local run show: seed or fixture data, or a shared dev or test database?

## Options

| Option | Keeps | Costs | When |
|---|---|---|---|
| **Switch: every write needs the developer's OK, one at a time** | Accountability; no unattended changes | A slower loop; the agent checking its own work locally gives most of the speed back | The default |
| **Hybrid: agents deploy only to throwaway environments** | The same, if the throwaway environment holds nothing others use | Per-branch or preview environments to run | The team already has them |
| Keep agents deploying freely | Speed | Unattributed, possibly injected changes | Not recommended outside an isolated environment with nothing sensitive |

This principle is a rule; principle 7 makes it hold. The agent's token can't trigger workflows it shouldn't, and the ask rules in `.claude/settings.json` bring a pipeline run back to the developer.

## How it works in practice

- **Pipelines run only with an OK; dangerous ones are disabled, and why is written down.** Template pipelines can redeploy everything or replace branch protection on a push. Disabled without a reason, someone "fixes" them by enabling them again.
- **Tools that grant permissions** (privileged-access activation, logins) are run by the developer, never the agent.
- **The agent checks its own work locally, without asking.** It runs the tests, starts the app in the background (Claude Code reads a background command's output as it runs) and looks at the result: the page through a headless browser for a web app, the output for a CLI, the logs for a service. It fixes what it finds and runs it again, then says what ran and what it couldn't check. A local run is reading, not changing an environment; it holds as long as it changes nothing others use.
- **A gate, not a request.** A rule in `AGENTS.md` asks the agent to check its work; a Stop hook makes it happen. `verify.js` runs the project's checks whenever the agent finishes with changed files or new commits; on a failure the agent gets the output and keeps working, and after two failed fixes it stops and the developer is told. Spotify gates every agent PR on such checks, called through a Claude Code stop hook, and adds a model that compares the diff with the request: it vetoes about a quarter of sessions, mostly for doing more than asked ([Spotify](https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3)). In this guide's field test, `verify.js` was the strongest single piece: asked to rename a function and update its callers, a fresh agent left the tests failing in 3 of 3 runs without it and in 0 of 3 with it, at about 50% more cost ([field test](field-test.md)).
- **Two CI rounds, then a person.** Stripe's agents get at most two CI runs per branch; after that the branch goes back to its engineer, because each further round costs time and tokens for less and less ([Stripe](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2)). `AGENTS.md` asks the same.
- **A check that finds nothing proves nothing until it has found something.** Before trusting "0 leaks" or "no errors", show the check can see the log at all. In the field test, a wrapper buffered a dev server's output, and the first probe saw 0 lines, which looked like a passing fix.
- **Deploys from CI, on merge, are the end state.** In the field test, two deploys from a developer's checkout shipped old code after the fix was merged: one stale, one dirty. Only a read-only check of what was live caught it. Until CI deploys, deploy from a clean, up-to-date `main` and check that the change itself is live.
- **The local run uses seed or fixture data.** An app connected to a shared dev or test database shows the agent every field `tools/agent/` would hide ([principle 5](05-evidence-without-sensitive-data.md)), and prints whatever the app logs. When the agent can reach customer data, the local run uses seed data only.
- **The headless browser opens only the local app or a throwaway environment.** Other pages are untrusted input, the first of the Rule of Two's three.

## Reference files

- [`reference/AGENTS.md`](../reference/AGENTS.md), "Rules": "Agents don't change environments" and "Check your own work"; "The project": the commands to build, test, run and see the result.
- [`reference/.claude/settings.json`](../reference/.claude/settings.json): `ask` for `gh workflow run`, `gh run rerun` and `gh api`; `deny` for `gh pr merge`; the `verify.js` Stop hook.
- [`reference/.claude/hooks/verify.js`](../reference/.claude/hooks/verify.js): runs the project's checks when the agent finishes; fill in its `COMMAND` (`--self-test`).
