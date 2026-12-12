# Working with coding agents

How the team works with coding agents on this repository: one set of rules, one set of skills, one set of tools, one place for the work. The agents' instructions are in [`AGENTS.md`](../../AGENTS.md); this page is for the developer. The reasons: [why-we-work-this-way.md](why-we-work-this-way.md).

## What every agent shares

| What | Where |
|---|---|
| Rules | `AGENTS.md` |
| Skills (`checkpoint`, and any the team adds) | `.agents/skills/<name>/SKILL.md` |
| Tools to read the environments | `tools/agent/` ([README](../../tools/agent/README.md)) |
| Work | issues in {{GIT_HOST}}, templates in `.github/ISSUE_TEMPLATE/` |
| PR checklist | `.github/PULL_REQUEST_TEMPLATE.md` |
| Hard stops around every agent, and who reviewed them | `docs/guides/harness.md` |

## Per agent

What makes each agent read the shared files, keeps it away from secrets, and turns its private memory off. Items marked **you** are user or admin settings that can't be committed: set them once.

| Agent | Rules | Skills | Memory off | Secrets |
|---|---|---|---|---|
| **Claude Code** | `CLAUDE.md` = `@AGENTS.md` | `.claude/skills/checkpoint/` points to `.agents/skills/` | `autoMemoryEnabled: false` in `.claude/settings.json` | `permissions.deny` `Read(./.env)` for file tools; the `.claude/hooks/no-env.js` hook refuses shell commands that name `.env`; `permissions.ask` before editing harness files. Modes that skip permission prompts also skip that ask: the code owners review still holds |
| **Gemini CLI** | `.gemini/settings.json` → `context.fileName: "AGENTS.md"` | reads `.agents/skills/`; `/checkpoint` from `.gemini/commands/` | `tools.exclude: ["save_memory"]` in `.gemini/settings.json` | `.geminiignore` |
| **Antigravity** | reads `AGENTS.md` | reads `.agents/skills/` | **you**: Settings, turn off Knowledge (and conversation history if your team wants) | **you**: keep *Agent Gitignore Access* off; `.env` is in `.gitignore`. Terminal commands can still read files, so keep command approval on |
| **OpenAI Codex** | reads `AGENTS.md` | reads `.agents/skills/` (`$checkpoint`) | **you**: `[features] memories = false` in `~/.codex/config.toml` | no file deny: rely on the rule in `AGENTS.md`, the sandbox, and secrets in the shell environment rather than a `.env` file |
| **GitHub Copilot** | reads `AGENTS.md` (VS Code agent mode, CLI, cloud agent, code review) | reads `.agents/skills/` | `chat.copilot.memory.enabled: false` in `.vscode/settings.json`; **admin**: Copilot Memory off in the repository or organization settings; CLI: `/memory off` | **admin**: content exclusion for `.env*`; rely on the rule in `AGENTS.md` |

Agents change fast. These settings were checked in {{CHECKED_MONTH}}; when one stops working, check the agent's docs and fix this table in a PR.

Personal preferences go in your own config, never in the repository: `~/.claude/CLAUDE.md`, `.claude/settings.local.json` (gitignored), your agent's user settings.

## Data and the model provider

What agents read is sent to the model provider. {{DATA_DECISION: which providers and plans the organisation allows for this project's data (contract, retention, region), and whether production logs may be read by agents}}. By default agents read production through its logs only, vaults by key name only, and dev and test data through `tools/agent/`, as `tools/agent/data-policy.json` allows (`agent-tools.md`).

## Approved outside skills, prompts and MCP servers

| Name | What for | Reviewed by, when |
|---|---|---|
| | | |

Anything not listed here is reviewed before use: what it can read, what it can change, where it sends data. Skills that come with a template are not trusted by default.

## Set up once

1. {{RUNTIME_SETUP: what to install for the project and for tools/agent}}.
2. **Tracker CLI**: install `{{TRACKER_CLI}}` and log in with the account that has access to this repository. Agents use it to read and update issues.
3. **Access** to the environments the tools read: {{ACCESS: who grants it, how to request it}}.
4. **Secrets**: copy `.env.example` to `.env` and fill in what you have access to, or export the values from your password manager. Never paste them anywhere.
5. **Your agent**: start it from the repository root, and set the **you** items above.

Check it works:

```bash
gh issue list --assignee @me
```

## A piece of work, start to end

1. **Issue**: pick an open one and assign yourself, or ask your agent to create one from the template. Agents only change issues assigned to you.
2. **Branch**: `feature/<issue>-<short>` ([branching](branching.md)).
3. **Evidence**: the agent reads the docs of the area, then the logs, data and configuration through `tools/agent/`, and writes its findings and plan into the issue. Review the plan before the code.
4. **Change and test**.
5. **Deploy yourself**, or approve each deploy. Agents never change environments on their own.
6. **Keep it current in the same change**: the issue, `docs/`, an ADR for a real choice, `releases/` for anything another environment needs, `support/` for a new way to diagnose or fix.
7. **PR** with `Fixes #<issue>`, checklist filled, then leave it for review.
8. **Leaving mid-task**: ask for a checkpoint (`/checkpoint`, `$checkpoint`, or in words). The issue then holds a `Handoff` comment anyone can continue from.

## Incidents

1. Open an issue from the `incident` template, or ask your agent to. Mitigate first; the agent gathers evidence read-only and proposes, you act.
2. Follow the runbook of the symptom in `support/runbooks/` if there is one.
3. When it is over: root cause, follow-up issues, and the runbook created or updated so the next one is faster.
