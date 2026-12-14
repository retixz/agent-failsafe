# Working with coding agents

How the team works with Claude Code on this repository: what each developer sets up once, and how a piece of work runs. The agent's own instructions are in [`AGENTS.md`](../../AGENTS.md); this page is for people. The reasons behind every rule: [the AI workflow guide](https://github.com/retixz/ai-workflow-boilerplate/tree/main/guide).

## What the team shares

| What | Where | Principle |
|---|---|---|
| Rules | `AGENTS.md`, imported by `CLAUDE.md` | [3](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/03-shared-rules.md) |
| Skills (`checkpoint`, and any the team adds) | `.claude/skills/<name>/SKILL.md` | [6](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/06-current-truth-and-history.md) |
| Permission rules, hooks, memory off | `.claude/settings.json`, `.claude/hooks/` | [2](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/02-knowledge-and-memory.md), [7](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/07-harness.md) |
| Tools to read the environments | [`tools/agent/`](../../tools/agent/README.md) | [5](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/05-evidence-without-sensitive-data.md) |
| Work | issues, from `.github/ISSUE_TEMPLATE/` | [1](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/01-work-tracking.md) |
| PR checklist | `.github/PULL_REQUEST_TEMPLATE.md` | [6](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/06-current-truth-and-history.md) |
| Hard stops around the agent, and who reviewed them | [`harness.md`](harness.md) | [7](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/07-harness.md) |

## Claude Code settings

- **Rules**: `CLAUDE.md` holds only `@AGENTS.md`.
- **Memory off**: `autoMemoryEnabled: false` in `.claude/settings.json`.
- **Secrets**: `permissions.deny` on `.env` files for Claude's file tools; the `.claude/hooks/no-env.js` hook refuses shell commands that name `.env`, and recursive searches that read ignored files (`grep -r`): use `rg` or `git grep`, which skip them.
- **Commands**: `allow` for routine git and issue work; `ask` before `gh api`, a pipeline run or editing a harness file; `deny` for force pushes, secrets, variables, `gh auth`, repository settings and merges. Deny and ask rules hold in every mode, auto and bypass included, but only for the tool they name: `Edit(./.claude/**)` doesn't stop a script that writes there from the shell. Allow rules only spare prompts. All of them are guards ([principle 7](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/07-harness.md), layer 4).

Claude Code changes fast: when a setting stops working, check its docs and fix it in a PR. Personal preferences go in your own config, never in the repository: `~/.claude/CLAUDE.md`, `.claude/settings.local.json` (gitignored), your user settings.

## When the agent is blocked

The agent asks before what isn't allowed yet. In auto mode it doesn't ask for unlisted commands: a classifier decides, but ask and deny rules still apply. When a rule, the hook or the token stops it, the agent says what was blocked and which rule would allow it. "Don't ask again" saves the rule for you only, in `.claude/settings.local.json`. A rule the whole team needs goes into `.claude/settings.json` in a PR, reviewed as a harness change: never a broad one like `Bash(gh *)`. Something the token itself refuses is not a setting to change: do it yourself, or ask a harness owner whether the token should allow it.

| The agent tries to… | What happens | Who does it instead |
|---|---|---|
| read `.env`, or search recursively through ignored files | refused (`no-env.js`, deny rules) | nobody: ask it for a key name, never a value |
| change git hooks, git configuration or remotes; delete or force-push a remote branch | refused (`protect-git.js`) | you; GitHub deletes a merged PR's branch |
| push to `main`, or merge without a PR and the `Harness` check | refused by the ruleset | a PR, merged by you |
| merge a PR, change secrets or variables, log `gh` in or out | refused (deny rules; the token has no secrets permission) | you, on GitHub |
| add or change a workflow | refused by the token (no Workflows permission) | you, on GitHub or with your own login |
| deploy, run a pipeline, write to an environment | `gh workflow run`, `gh run rerun` and `gh api` ask you first; {{DEPLOY_ASK: the `ask` rules added for this project's deploy and write commands, or "none yet"}} | you, one OK per action |
| edit a harness file (`.claude/`, `tools/agent/`, `.devcontainer/`, workflows) | asks you first, from Claude's file tools | a `harness` PR, reviewed by a harness owner |
| reach a host not in `.devcontainer/allowed-domains.txt` | refused by the container's firewall | add the host in a `harness` PR, then rebuild |
| finish with failing checks | `verify.js` sends it back to fix them; after two tries it stops and tells you | you, when it stops |

## Data and the model provider

What agents read is sent to the model provider. {{DATA_DECISION: which providers and plans the organisation allows for this project's data (contract, retention, region), and whether production logs may be read by agents}}. By default agents read production through its logs only, vaults by key name only, and dev and test data through `tools/agent/`, as `data-policy.json` allows ([principle 5](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/05-evidence-without-sensitive-data.md)).

## Approved outside skills, prompts and MCP servers

| Name | What for | Reviewed by, when |
|---|---|---|
| | | |

Anything not listed is reviewed before use: what it can read, what it can change, where it sends data. Skills that come with a template are not trusted by default.

## Set up once

1. **The project's runtime**: {{RUNTIME_SETUP: what to install for the project and for tools/agent}}.
2. **A token for your agent**: it works for you, under your name, but with a token that can do the daily work and nothing more (the grants, and why: [principle 7](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/07-harness.md), "The agent's GitHub token"). Even more so if you are an admin of the repository.
   1. On GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Repository access: only this repository. Permissions: exactly those in that table. Pick an expiry and renew it when it ends.
   2. Log `gh` and git in with that token only:

      ```bash
      gh auth logout            # your own login, if there is one
      gh auth login             # choose "Paste an authentication token"
      gh auth setup-git         # git push uses the same token
      gh auth status            # only the new token is listed
      ```

   3. Remove every other GitHub entry from your OS credential store (Windows Credential Manager, macOS Keychain), so the agent can't fall back to your own login. Do admin work in the browser.
   4. If the team uses the devcontainer (step 3), do steps 2 and 3 inside it instead: the token goes there, and only there.

   Other git hosts: the same, with their own limited tokens (GitLab: a project access token).
3. **The devcontainer**, if the team uses it ([`harness.md`](harness.md), "The devcontainer" and "Choosing the engine"):
   1. Install a container engine ({{CONTAINER_ENGINE: the team's pick, e.g. Docker Desktop, or Podman with `dev.containers.dockerPath: podman`}}) and VS Code's Dev Containers extension. On Windows, turn on the Virtual Machine Platform feature, restart, and clone the repository inside WSL2. Then prove the engine works: `docker run --rm hello-world` prints its greeting.
   2. In VS Code's user settings, set `"dev.containers.gitCredentialHelperConfigLocation": "none"` and `"dev.containers.copyGitConfig": false`, and stop any SSH agent on your machine while you work in the container.
   3. Run **Dev Containers: Reopen in Container**. The firewall starts first; if it fails, all outbound traffic stays blocked. Then `check-credentials.js` runs on each attach and must print "Container check OK" ("can't reach GitHub" means the firewall failed: read the start-up output). A host the build needs is unreachable? Propose it for `.devcontainer/allowed-domains.txt` in a `harness` PR, then rebuild (**Dev Containers: Rebuild Container**): an edit inside the container changes nothing.
   4. Inside, log `gh` in with the agent's token (step 2), then run `claude` and sign in with your Claude subscription: if no browser opens, copy the login URL to your browser and paste the code back. Both logins are kept in volumes across rebuilds. Never set `ANTHROPIC_API_KEY` there: it would bill at API rates.
4. **Access** to the environments the tools read: {{ACCESS: who grants it, how to request it}}.
5. **Secrets**: copy `.env.example` to `.env` and fill in what you have access to, or export the values from your password manager. Never paste them anywhere. If one ever shows up in a session, rotate it.
6. **Training off**: on a personal Claude plan, turn off model training in claude.ai's privacy settings, or use the organisation's commercial plan for this code.
7. **Check it works**: `gh issue list --assignee @me`.

## A piece of work, start to end

1. **Issue**: pick an open one and assign yourself, or ask your agent to create one from the template. Agents only change issues assigned to you.
2. **Branch**: `feature/<issue>-<short>`.
3. **Evidence**: the agent reads the docs of the area, then the logs, data and configuration through `tools/agent/`, and writes its findings and plan into the issue. Review the plan before the code.
4. **Change and check**: the agent runs the tests and the app and looks at the result itself (the page, the output, the logs), fixing until it works, and says what it couldn't check. Your time goes on the plan and the review. Allow rules for the build, test and run commands in `.claude/settings.json` keep the loop from stopping on prompts.
5. **Deploy yourself**, or approve each deploy, from a clean, up-to-date `main` or from CI. Agents never change environments on their own. Then check the change itself is live, not only that the deploy finished.
6. **Keep it current in the same change**: the issue, `docs/`, an ADR for a real choice, `releases/` for anything another environment needs, `support/` for a new way to diagnose or fix.
7. **PR** with `Fixes #<issue>`, checklist filled, then leave it for review. You merge it on GitHub: the agent can't (`gh pr merge` is denied), and GitHub deletes the branch.
8. **Leaving mid-task**: ask for a checkpoint (`/checkpoint`, or in words). The issue then holds a `Handoff` comment anyone can continue from.

## Incidents

1. Open an issue from the `incident` template, or ask your agent to. Mitigate first; the agent gathers evidence read-only and proposes, you act.
2. Follow the runbook of the symptom in `support/runbooks/` if there is one.
3. When it is over: root cause, follow-up issues, and the runbook created or updated so the next one is faster.
