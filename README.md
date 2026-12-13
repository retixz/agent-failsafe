# AI Workflow Guide

**How a team works with Claude Code on one codebase, so every developer's agent follows the same rules, knowledge stays in the repository, and safety doesn't depend on the AI behaving.** Seven principles, each with the problem it solves, the evidence, what to check in your repository, and the options: switch, a hybrid with what you have, or keep yours. Tested files to copy come with it.

## The principles

1. [**Work is tracked where the agent can read and write it.**](guide/01-work-tracking.md) One place per piece of work, linked to its branch and PR: the git host's issues, or your tracker with a way in for the agent.
2. [**Knowledge lives in the repository; agent memory is off.**](guide/02-knowledge-and-memory.md) Rules in `AGENTS.md`, knowledge in `docs/`, changed through reviewed PRs.
3. [**One set of rules for the team, reviewed like code.**](guide/03-shared-rules.md) Short, specific rules in `AGENTS.md`, imported by `CLAUDE.md`; no codebase overview.
4. [**Agents read; people change environments.**](guide/04-people-change-environments.md) Deploys, writes and pipeline runs need the developer's OK, one at a time.
5. [**Agents debug with evidence, never with sensitive data.**](guide/05-evidence-without-sensitive-data.md) A baseline for every project: no secrets in reach, training off, leaked secrets rotated. When the agent can reach customer data, also: production through its logs only, vaults by key name only, test data through a hide-by-default policy.
6. [**Current truth and history live apart.**](guide/06-current-truth-and-history.md) `docs/` says what is true now; issues hold the journey; ADRs hold why; a checkpoint turns a session into a handoff.
7. [**A harness, not trust.**](guide/07-harness.md) Every danger has a hard stop the agent can't change: a limited agent token, an isolated place to run, rulesets with code owner review. A person reviews every stop.

If you take only two, take 7 and principle 5's baseline: they hold when an agent misreads a rule or is steered by text it read, and they cost almost nothing. Principle 5's second tier costs more, and is worth it only when customer data is within reach.

## How to use it

1. **Find your gaps.** Install the plugin and run the read-only audit from your project's root. It checks your repository against each principle and reports the gaps, biggest first, with a recommendation each. It changes nothing.

   ```bash
   claude plugin marketplace add retixz/ai-workflow-boilerplate
   claude plugin install ai-workflow@ai-workflow-boilerplate
   ```

   ```text
   /ai-workflow:audit
   ```

   `/ai-workflow:audit 7` audits one principle. Without the plugin, read each page's "Check your repo" list yourself.
2. **Read the page for your biggest gap** and pick an option.
3. **Adopt one piece at a time** from [`reference/`](reference/README.md), following [adopting a piece](guide/adopting.md): copy, merge into what you have, run its checks, open a PR.

## What's here

| Path | What |
|---|---|
| [`guide/`](guide/) | The seven principles, and [adopting a piece](guide/adopting.md) |
| [`reference/`](reference/README.md) | Tested files to copy: `AGENTS.md`, `.claude/` settings, hook and checkpoint skill, `.devcontainer/`, GitHub templates, `CODEOWNERS` and the `Harness` workflow, `docs/`, `releases/`, `support/`, `tools/agent/`, and the two team pages (developer setup, harness inventory) |
| [`skills/audit/`](skills/audit/SKILL.md), `.claude-plugin/` | The read-only audit, packaged as a Claude Code plugin |

Claude Code only, for now. The rules stay in `AGENTS.md`, the file most other agents read, so adding another agent later takes its own settings. Claude Code changes fast: the settings were checked in December 2026.

## FAQ

**Do I need all of it?** No. Each page says when a part doesn't apply: a library has no environments for agents to read, continuous delivery needs no release notes. The harness and the no-sensitive-data defaults are the parts to drop last.

**Why no skill that sets everything up?** A whole-project setup in one go produces a large diff nobody reviews properly, and copies parts a project has no problem for. Adopting one piece at a time keeps every change small enough to review, which is the point of principle 7.

**We don't use GitHub.** The principles stay the same; rewrite the commands and template paths for GitLab, Gitea or Bitbucket.

**Our project isn't JavaScript.** The `tools/agent/` building blocks are small and dependency-free; port them with the same self-tests.

**Is a harness an AI built safe?** Not until a person reviews it. Every stop has a test, and its inventory row stays `unreviewed` until a named harness owner reviews it with the checklist in [`reference/docs/guides/harness.md`](reference/docs/guides/harness.md).

**Can I contribute?** Yes: see [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

[MIT](LICENSE).
