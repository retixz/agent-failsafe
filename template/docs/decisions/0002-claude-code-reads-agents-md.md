# 0002: Claude Code is the team's agent; its rules live in `AGENTS.md`

Status: accepted · Date: {{TODAY}}

## Context

The team works with Claude Code. It reads its instructions from `CLAUDE.md`, its skills from `.claude/skills/` and its settings from `.claude/settings.json`. Another agent may come later, and each agent reads its own instruction file.

## Decision

Every rule lives in `AGENTS.md`; `CLAUDE.md` holds only `@AGENTS.md`. Skills live in `.claude/skills/<name>/SKILL.md`; permission rules, hooks and the memory switch in `.claude/`. No other agent is configured.

## Alternatives rejected

- Rules written straight into `CLAUDE.md`: `AGENTS.md` is the file most other agents read, so adding one later needs no move. It costs one import line.
- Adapters for every agent now: files and settings to keep current for agents nobody uses, and each one's secret and memory settings to check.
- Symlinks: break on Windows checkouts.

## Consequences

- One agent's settings to keep current and check (`docs/guides/working-with-agents.md`).
- The guards on the agent's side (`docs/guides/harness.md`, layer 4) are Claude Code's; the hard stops (layers 1 to 3) don't depend on the agent.
- Adding an agent takes its adapter, its secret and memory settings, a section in `working-with-agents.md`, and a new ADR that supersedes this one.
