# Contributing

Improvements are welcome: a principle or practice that solves a problem teams have, a fix for a Claude Code setting that moved, a port of `tools/agent/` to another language, a better hard stop.

## What a change needs

- **A problem it solves.** A new practice goes on its principle's page in [`guide/`](guide/): the problem, the evidence, what was rejected, what it costs. A new principle gets its own page, a line in the README, and the checks the audit should run.
- **Sources for evidence.** A claim or number links to its primary source and says how strong it is; vendor or self-reported figures say so.
- **Generic reference files.** Nothing from one company, product or environment in [`reference/`](reference/README.md): names, URLs and stacks are `{{PLACEHOLDERS}}`. A new reference file gets a row in `reference/README.md`, and an optional part a row in "Parts you can leave out".
- **The audit follows the guide.** [`skills/audit/SKILL.md`](skills/audit/SKILL.md) reads the pages' "Check your repo" and "Options" sections; keep those headings. Bump `version` in `.claude-plugin/plugin.json` on each release, and run `claude plugin validate .`.
- **Claude Code settings checked.** When one changes, fix `reference/.claude/` and `reference/docs/guides/working-with-agents.md`, and the month in the README.
- **Tests that still pass**, and that fail when the stop they test is removed: the self-tests in [`reference/README.md`](reference/README.md).
- **A person's review for harness changes** (`reference/tools/agent/`, `reference/.claude/`, `reference/.devcontainer/`, the workflows), even when an agent wrote them. That is the rule this guide teaches.

## Style

Plain, short sentences. One rule, one reason. No time estimates.
