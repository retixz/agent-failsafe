# 3. One set of rules for the team, reviewed like code

> **TL;DR**
> - **What:** One short `AGENTS.md` of specific rules the code doesn't show, imported by `CLAUDE.md`. No codebase overview.
> - **Why:** In one study, an `AGENTS.md` cut agent runtime by 29% and output tokens by 17%. Overviews didn't help and cost tokens.
> - **Start with:** Copy [`reference/AGENTS.md`](../reference/AGENTS.md) and fill in its `{{…}}`.

**The rule.** Every teammate's agent follows the same short, specific rules, kept in the repository and changed through review: `AGENTS.md`, imported by `CLAUDE.md` (`@AGENTS.md`). Shared skills live in `.claude/skills/`.

## Why

Rules kept in each developer's head or personal config reach nobody else, and teammates' agents end up following different rules.

**Evidence.**

- **Faster and cheaper**: across 10 repositories and 124 pull requests, an agent with an `AGENTS.md` had a 28.64% lower median runtime and used 16.58% fewer output tokens, with comparable task completion ([Lulla et al., 2026](https://arxiv.org/abs/2601.20404)).
- **Measured here**: the same question to a fresh agent, three runs each way: with `AGENTS.md`, 52% fewer turns and 25% lower cost, and 3 of 3 answers right instead of 2 of 3 ([field test](field-test.md)). A tiny sample, in the same direction as the study.
- **Not a correctness boost, and overviews don't help**: context files didn't improve task success and raised inference cost by over 20%. Agents did follow the specific instructions in them, but repository overviews weren't helpful ([Gloaguen et al., 2026](https://arxiv.org/abs/2602.11988)).
- **Adoption**: `AGENTS.md` is used by more than 60,000 open-source projects and is now stewarded by the Linux Foundation's Agentic AI Foundation ([OpenAI](https://openai.com/index/agentic-ai-foundation/)). Self-reported.

So: short, specific rules beyond what the code already shows, and no overview.

## Check your repo

- Which instruction files exist, for which agents (`AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `GEMINI.md`, `.cursor/rules/`)? Which agents does the team actually use?
- How long are they? Do they hold an overview of the codebase, or specific rules?
- Do they contradict each other?

## Options

| Option | Keeps | Costs | When |
|---|---|---|---|
| **Switch: rules in `AGENTS.md`, `CLAUDE.md` imports it** | Everything; a second agent later reads the same file | One line in `CLAUDE.md` | The default |
| **Hybrid: rules in `CLAUDE.md`** | The same, while everyone uses Claude Code | A move when another agent arrives | Claude Code only, and the team prefers it |
| Keep per-agent files with different rules | Nothing shared | Agents follow different rules | Not recommended |

Whichever you pick, move overviews into `docs/system/` and keep specific rules.

## Rules worth having

- **Use what exists first**: the framework's standard features, the project's helpers and installed dependencies before custom code. Agents reach for code; custom code is what breaks on upgrades.
- **A docblock per function, few other comments.** Agents write narrating comments that go stale; a docblock gives the contract without reading the body.
- **Outside skills, prompts and MCP servers are reviewed first.** An agent picks a skill by its description, not its risks; templates ship skills that point at other projects' environments, hold passwords in plain text or print access tokens.

**Rejected.** Adapters for every agent now: files and settings to maintain for agents nobody uses.

## Reference files

- [`reference/AGENTS.md`](../reference/AGENTS.md) and [`reference/CLAUDE.md`](../reference/CLAUDE.md).
- [`reference/.claude/skills/checkpoint/`](../reference/.claude/skills/checkpoint/SKILL.md): a shared skill in the open `SKILL.md` format.
