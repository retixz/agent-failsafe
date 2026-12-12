# 0003: Agent knowledge lives in the repository; agent memory is off

Status: accepted · Date: {{TODAY}}

## Context

Agents can keep a private memory: per machine or per account, written by the agent, read in later sessions. Rules and facts learned there reach nobody else on the team, are never reviewed, and can be wrong or out of date without anyone seeing it.

## Decision

Agent memory is off for this repository: Claude Code (`autoMemoryEnabled: false` in `.claude/settings.json`), Gemini CLI (`save_memory` excluded in `.gemini/settings.json`), GitHub Copilot (Copilot Memory off in the repository settings and in `.vscode/settings.json`), Codex and Antigravity (per developer, `docs/guides/working-with-agents.md`). What an agent should know goes into `AGENTS.md` or `docs/`, in a reviewed change.

## Alternatives rejected

- Memory on, exported from time to time: drifts between exports, and the export is never reviewed.
- Memory on for personal preferences only: agents don't keep that line, and team facts end up there.

## Consequences

- An agent relearns each session what is not written down, which is the push to write it down.
- Personal preferences (style, own accounts) stay in personal config outside the repository (`~/.claude/CLAUDE.md`, `.claude/settings.local.json`, the agent's user settings).
- Every teammate's agent starts from the same knowledge.
