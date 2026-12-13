# 4. Agents read; people change environments

**The rule.** Agents gather evidence and propose. Deploys, writes to databases, configuration or queues, pipeline runs and changes in shared tools need the developer's OK, one action at a time. An OK is not reused for the next one.

## Why

Environments carry other people's work, and an agent's change is hard to attribute and undo. A person on every change keeps accountability with someone who knows the context. A standing OK turns into an agent doing things nobody remembers approving. And an agent that read something untrusted (a log, an issue, a web page) may be acting on someone else's instructions.

**Evidence.** Meta's *Agents Rule of Two*: until prompt injection can be reliably stopped, an agent should have at most two of untrusted input, access to sensitive systems or data, and the power to change state ([Meta](https://ai.meta.com/blog/practical-ai-agent-security/)), building on Simon Willison's "lethal trifecta" ([Willison](https://simonwillison.net/2025/Nov/2/new-prompt-injection-papers/)). OWASP LLM06 *Excessive Agency*: least privilege and minimal tools ([OWASP](https://genai.owasp.org/llmrisk/llm06:2025-excessive-agency/)). Industry guidance, not measured outcomes.

## Check your repo

- Which CI workflows deploy or write, and what triggers them (push, PR, manual)?
- Who deploys to each environment today?
- Which commands that write (migrations, seeding, cloud CLIs) could the agent run from its shell, with which credentials?
- Are dangerous pipelines disabled, and is the reason written down?

## Options

| Option | Keeps | Costs | When |
|---|---|---|---|
| **Switch: every write needs the developer's OK, one at a time** | Accountability; no unattended changes | A slower loop; tests and a local run harness give most of the speed back | The default |
| **Hybrid: agents deploy only to throwaway environments** | The same, if the throwaway environment holds nothing others use | Per-branch or preview environments to run | The team already has them |
| Keep agents deploying freely | Speed | Unattributed, possibly injected changes | Not recommended outside an isolated environment with nothing sensitive |

This principle is a rule; principle 7 makes it hold. The agent's token can't trigger workflows it shouldn't, and the ask rules in `.claude/settings.json` bring a pipeline run back to the developer.

## How it works in practice

- **Pipelines run only with an OK; dangerous ones are disabled, and why is written down.** Template pipelines can redeploy everything or replace branch protection on a push. Disabled without a reason, someone "fixes" them by enabling them again.
- **Tools that grant permissions** (privileged-access activation, logins) are run by the developer, never the agent.

## Reference files

- [`reference/AGENTS.md`](../reference/AGENTS.md), "Rules": "Agents don't change environments".
- [`reference/.claude/settings.json`](../reference/.claude/settings.json): `ask` for `gh workflow run`, `gh run rerun` and `gh api`; `deny` for `gh pr merge`.
