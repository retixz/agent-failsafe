# Contributing

Improvements are welcome: a rule that solves a problem teams have, a fix for a Claude Code setting that moved, a port of `tools/agent/` to another language, a better hard stop.

## What a change needs

- **A problem it solves.** A new rule comes with its entry in [`why-we-work-this-way.md`](template/docs/guides/why-we-work-this-way.md): the problem, what was rejected, what it costs.
- **Generic.** Nothing from one company, product or environment in `template/`: names, URLs and stacks are `{{PLACEHOLDERS}}` that `APPLY.md` tells the agent how to fill.
- **Sources for evidence.** A claim or number in the README's "Evidence" section links to its primary source; vendor or self-reported figures say so.
- **The setup skill follows the ideas.** A new or changed idea updates [`skills/setup/ideas.md`](skills/setup/ideas.md) too: what to look for, its evidence (only what the README cites), and the switch, hybrid and keep options. A new optional part gets a row in `APPLY.md`, "Optional parts". Bump `version` in `.claude-plugin/plugin.json` on each release, and run `claude plugin validate .`.
- **Agent settings with the date checked.** When a Claude Code setting changes, update [`working-with-agents.md`](template/docs/guides/working-with-agents.md) and the month it was checked.
- **Tests that still pass**, and that fail when the stop they test is removed. From `template/`:

  ```bash
  node tools/agent/env.js && node tools/agent/redact.js && node tools/agent/policy.js && node .claude/hooks/no-env.js --self-test
  ```

- **A person's review for harness changes** (`tools/agent/`, `.claude/`, the workflows, `harness.md`), even when an agent wrote them. That is the rule this boilerplate teaches.

## Style

Plain, short sentences. One rule, one reason. No time estimates.
