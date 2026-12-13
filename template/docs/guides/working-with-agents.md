# Working with coding agents

How the team works with Claude Code on this repository: one set of rules, one set of skills, one set of tools, one place for the work. The agent's instructions are in [`AGENTS.md`](../../AGENTS.md); this page is for the developer. The reasons: [why-we-work-this-way.md](why-we-work-this-way.md).

## What the team shares

| What | Where |
|---|---|
| Rules | `AGENTS.md`, imported by `CLAUDE.md` |
| Skills (`checkpoint`, and any the team adds) | `.claude/skills/<name>/SKILL.md` |
| Permission rules, hooks, memory off | `.claude/settings.json`, `.claude/hooks/` |
| Tools to read the environments | `tools/agent/` ([README](../../tools/agent/README.md)) |
| Work | issues in {{GIT_HOST}}, templates in `.github/ISSUE_TEMPLATE/` |
| PR checklist | `.github/PULL_REQUEST_TEMPLATE.md` |
| Hard stops around the agent, and who reviewed them | `docs/guides/harness.md` |

## Claude Code settings

- **Rules**: `CLAUDE.md` holds only `@AGENTS.md`.
- **Skills**: `.claude/skills/checkpoint/` (`/checkpoint`).
- **Memory off**: `autoMemoryEnabled: false` in `.claude/settings.json`.
- **Secrets**: `permissions.deny` on `.env` files for Claude's file tools; the `.claude/hooks/no-env.js` hook refuses shell commands that name `.env`.
- **Commands**: `allow` for routine git and issue work; `ask` before `gh api`, a pipeline run or editing a harness file; `deny` for force pushes, secrets, variables, `gh auth`, repository settings and merges. Deny and ask rules hold in every mode, auto and bypass included; allow rules only spare prompts. All of them are guards (`harness.md`, layer 4).

These settings were checked in {{CHECKED_MONTH}}; Claude Code changes fast, so when one stops working, check its docs and fix this list in a PR.

Personal preferences go in your own config, never in the repository: `~/.claude/CLAUDE.md`, `.claude/settings.local.json` (gitignored), your user settings.

## When the agent is blocked

The agent asks before what isn't allowed yet. In Claude Code's auto mode it doesn't ask for unlisted commands: a classifier decides, but ask and deny rules still apply. When a rule, the hook or the token stops it, the agent says what was blocked and which rule would allow it. "Don't ask again" (Claude Code) saves the rule for you only, in `.claude/settings.local.json`. A rule the whole team needs goes into `.claude/settings.json` in a PR, reviewed as a harness change: never a broad one like `Bash(gh *)`. Something the token itself refuses is not a setting to change: do it yourself, or ask a harness owner whether the token should allow it.

## Data and the model provider

What agents read is sent to the model provider. {{DATA_DECISION: which providers and plans the organisation allows for this project's data (contract, retention, region), and whether production logs may be read by agents}}. By default agents read production through its logs only, vaults by key name only, and dev and test data through `tools/agent/`, as `tools/agent/data-policy.json` allows (`agent-tools.md`).

## Approved outside skills, prompts and MCP servers

| Name | What for | Reviewed by, when |
|---|---|---|
| | | |

Anything not listed here is reviewed before use: what it can read, what it can change, where it sends data. Skills that come with a template are not trusted by default.

## Set up once

1. {{RUNTIME_SETUP: what to install for the project and for tools/agent}}.
2. **A token for your agent**: it works for you, under your name, but with a token that can do the daily work and nothing more (what it may and may not do, and why: `harness.md`, "The agent's GitHub token"). Even more so if you are an admin of the repository.
   1. On GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Repository access: only this repository. Permissions: exactly those in that table, nothing else. Pick an expiry and renew it when it ends.
   2. Install `{{TRACKER_CLI}}`, then log it and git in with that token only:

      ```bash
      gh auth logout            # your own login, if there is one
      gh auth login             # choose "Paste an authentication token"
      gh auth setup-git         # git push uses the same token
      gh auth status            # only the new token is listed
      ```

   3. Remove every other GitHub entry from your OS credential store (Windows Credential Manager, macOS Keychain), so the agent can't fall back to your own login. Do admin work in the browser.
   4. If the team runs agents in the devcontainer (`harness.md`, "Isolation"), do steps 2 and 3 inside it instead: the token goes there, and only there, and your own login stays on your machine.

   Other git hosts: the same, with their own limited tokens (GitLab: a project access token).
3. **The devcontainer** (if the team uses it; `harness.md`, "The devcontainer" and "Choosing the engine"):
   1. Install a container engine ({{CONTAINER_ENGINE: the team's pick, e.g. Docker Desktop, or Podman with `dev.containers.dockerPath: podman`}}) and VS Code's Dev Containers extension. On Windows, clone the repository inside WSL2.
   2. In VS Code's settings, turn off sharing git credentials with containers and copying `~/.gitconfig`, and stop any SSH agent on your machine while you work in the container.
   3. Run **Dev Containers: Reopen in Container**. `check-credentials.js` runs on each attach and must print "Credentials check OK".
   4. Inside, log `gh` in with the agent's token (step 2), then run `claude` and sign in with your Claude subscription: if no browser opens, copy the login URL to your browser and paste the code back. Both logins are kept in volumes across rebuilds. Never set `ANTHROPIC_API_KEY` there: it would bill at API rates.
4. **Access** to the environments the tools read: {{ACCESS: who grants it, how to request it}}.
5. **Secrets**: copy `.env.example` to `.env` and fill in what you have access to, or export the values from your password manager. Never paste them anywhere.
6. **Your agent**: start it from the repository root, and set the **you** items above.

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
8. **Leaving mid-task**: ask for a checkpoint (`/checkpoint`, or in words). The issue then holds a `Handoff` comment anyone can continue from.

## Incidents

1. Open an issue from the `incident` template, or ask your agent to. Mitigate first; the agent gathers evidence read-only and proposes, you act.
2. Follow the runbook of the symptom in `support/runbooks/` if there is one.
3. When it is over: root cause, follow-up issues, and the runbook created or updated so the next one is faster.
