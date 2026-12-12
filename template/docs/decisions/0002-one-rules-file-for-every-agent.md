# 0002: One rules file and one set of skills for every agent

Status: accepted · Date: {{TODAY}}

## Context

Teammates use different coding agents ({{AGENTS_IN_USE}}). Each has its own instruction file and its own place for skills and commands. Rules written in one agent's file reach only the people using that agent.

## Decision

`AGENTS.md` holds every rule; `.agents/skills/` holds every shared skill. Codex, GitHub Copilot and Antigravity read both themselves; Gemini CLI reads `.agents/skills/` and gets `AGENTS.md` through `.gemini/settings.json`. Claude Code gets `AGENTS.md` through `CLAUDE.md` (`@AGENTS.md`) and each skill through a pointer in `.claude/skills/`. An agent-specific file holds only what that agent can't read from the shared ones.

## Alternatives rejected

- One instruction file per agent: they drift, and nobody notices which rule is missing where.
- Generating the per-agent files from one source: a build step for Markdown that nobody runs.
- Symlinks: break on Windows checkouts and in some agents' file tools.

## Consequences

- Rules and skills are written agent-neutral.
- Agent-specific settings (permissions, ignore files, memory switches) stay in each agent's config; `docs/guides/working-with-agents.md` lists them.
- A new agent is added with its adapter only; the rules don't change.
