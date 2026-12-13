# Decisions (ADRs)

One per choice between real alternatives, from [the template](template.md). Superseded ones stay, with their status changed.

| ADR | Decision |
|:----------|:----------|
| [0001](./0001-work-tracked-in-issues.md) | Work is tracked in the repository's issues |
| [0002](./0002-claude-code-reads-agents-md.md) | Claude Code is the team's agent; its rules live in `AGENTS.md` |
| [0003](./0003-knowledge-in-the-repo-memory-off.md) | Agent knowledge lives in the repository; agent memory is off |
| [0004](./0004-safety-enforced-by-a-reviewed-harness.md) | Safety is enforced by a harness outside the agents, reviewed by a person |
| [0005](./0005-no-sensitive-data-for-agents.md) | Agents have no access to sensitive data by default: production logs only, vault key names only |
