# Reference files

Tested pieces to copy into a project, one principle at a time ([adopting a piece](../guide/adopting.md)). Merge them into what the project has, fill or delete every `{{…}}`, and drop what refers to parts you leave out. Paths here are the paths they take in your repository.

| File | Principle | What it is |
|---|---|---|
| `AGENTS.md`, `CLAUDE.md` | [3](../guide/03-shared-rules.md) | The shared rules, and the one-line import that makes Claude Code read them |
| `.claude/settings.json` | [2](../guide/02-knowledge-and-memory.md), [4](../guide/04-people-change-environments.md), [7](../guide/07-harness.md) | Memory off; allow, ask and deny rules; the `.env` hook wired in |
| `.claude/hooks/no-env.js` | [5](../guide/05-evidence-without-sensitive-data.md), [7](../guide/07-harness.md) | Refuses shell commands that name `.env`, and recursive searches that read ignored files (a guard; `--self-test`) |
| `.claude/skills/checkpoint/` | [6](../guide/06-current-truth-and-history.md) | Writes the state into the issue, docs, ADRs, releases and support; handoffs |
| `.devcontainer/` | [7](../guide/07-harness.md) | A container for the agent (any engine), and `check-credentials.js`, which fails when the developer's own logins or an API key reach it (`--self-test`) |
| `.github/ISSUE_TEMPLATE/`, `PULL_REQUEST_TEMPLATE.md` | [1](../guide/01-work-tracking.md), [6](../guide/06-current-truth-and-history.md) | Task, bug and incident templates; the PR checklist |
| `.github/CODEOWNERS`, `.github/workflows/harness.yml` | [7](../guide/07-harness.md) | Harness owners; the `Harness` check to require on every PR |
| `docs/` | [2](../guide/02-knowledge-and-memory.md), [6](../guide/06-current-truth-and-history.md) | Knowledge index, `system/`, `platform/versions.md`, ADR template |
| `docs/guides/working-with-agents.md` | all | The team's page for developers: setup once, the agent's token, the devcontainer, a piece of work, incidents |
| `docs/guides/harness.md` | [7](../guide/07-harness.md) | The team's inventory of stops, how one is accepted, the review checklist |
| `releases/`, `support/` | [6](../guide/06-current-truth-and-history.md) | Release page template; runbooks, queries, per-issue files |
| `tools/agent/` | [5](../guide/05-evidence-without-sensitive-data.md) | Building blocks for agents' tools: `env.js` (no setting reaches the console), `policy.js` and `data-policy.json` (hide by default, pseudonyms), `redact.js` (a shallow mask) |
| `.env.example`, `gitignore.append` | [5](../guide/05-evidence-without-sensitive-data.md) | Settings layout; lines to append to `.gitignore` (not copied itself) |

## Parts you can leave out

A part left out takes its mentions with it.

| Part | Leave out when | Also edit |
|---|---|---|
| `tools/agent/`, `.env.example` | No environments or data for agents to read (a library, a CLI) | `AGENTS.md`, `.claude/settings.json` (the `tools/agent` ask rule), `.claude/hooks/no-env.js` (its message), the checkpoint skill, `CODEOWNERS`, `bug.md` and `incident.md`, `harness.yml` (the self-tests step and the `tools/agent` check), `docs/README.md`, both `docs/guides/` pages, `gitignore.append`, `support/` |
| `support/` | No operation to support | `AGENTS.md`, the checkpoint skill, `bug.md` and `incident.md`, the PR template, `docs/README.md`, `working-with-agents.md` |
| `releases/` | Continuous delivery with no manual steps | the same as `support/`, plus `task.md` |
| Issue templates and the `backlog` issue | A hybrid tracker ([principle 1](../guide/01-work-tracking.md)) | `AGENTS.md` ("Work tracking"), the checkpoint skill, `docs/README.md`, `working-with-agents.md`, `support/README.md` |
| `.devcontainer/` | Agents run in the developer's session or on remote machines | `.claude/settings.json`, `CODEOWNERS`, `harness.yml`, `docs/guides/harness.md` (inventory: layer 2 empty), `working-with-agents.md` |

## Self-tests

From this folder, Node 18 or later, no dependencies:

```bash
node tools/agent/env.js && node tools/agent/redact.js && node tools/agent/policy.js && node .claude/hooks/no-env.js --self-test && node .devcontainer/check-credentials.js --self-test
```
