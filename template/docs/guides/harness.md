# The harness: hard stops around the agents

Safety never depends on an agent following a rule. `AGENTS.md` says what agents should do; the harness makes sure the dangerous things can't happen even when an agent doesn't. An agent may build parts of the harness, but **a person reviews every hard stop before it counts**, and again whenever it changes.

## What makes a stop hard

A stop is hard only when the copy that is **enforced** is out of the agent's reach: on another system, in a place only its owner can change, or behind the git host's review. The agent may write the **source** of a stop (a policy file, a ruleset to create, a settings file) in a PR; a person applies it. A stop whose enforced copy the agent can edit is a guard: it catches accidents, and it counts for nothing against an agent that is confused, steered by text it read, or determined.

## Layers

From strongest to weakest. The higher a stop sits, the less it depends on anything the agent can touch.

| Layer | What enforces it | Can an agent change it? | Examples |
|---|---|---|---|
| **1. The systems** | The database, the vault, the cloud, the network, the git host's tokens | No: only their owners | A vault policy that can only list key names; a log reader role that can read logs and nothing else; a dev and test database role that sees only masking views; no credential at all for production data or production APIs; the agent's git host token, limited to this repository and the daily work ("The agent's GitHub token") |
| **2. Where the agent runs** | A devcontainer, a separate OS user, a VM or a remote machine | No: the running environment is built by the developer, from a definition reviewed like code | Only the repository, the agent's token and the tools' credentials inside; none of the developer's own logins, keys or browser. With no isolation (the default), this layer is empty: say so in the inventory ("Isolation") |
| **3. The repository** | The git host | No, as long as the agent's token has no administration permission. With the developer's own admin login, an agent could change all of this | Rulesets on protected branches; harness files owned by named people whose review is required; the `Harness` check required on every PR; secret scanning and push protection |
| **4. Guards** | Agent settings, hooks and code in the repository | Yes: they are files the agent can edit from its shell, and commands written another way get past them | `.claude/settings.json` allow, ask and deny rules, the `no-env.js` hook, memory off, `env.js` masking the console, `policy.js` hiding unclassified fields, `redact.js` masking patterns |

Layer 4 stops accidents, not a determined or confused agent. Claude Code's own docs say its Bash permission patterns are "not a security boundary": `Bash(git push *)` doesn't match `git -C . push`, and the agent can always write a script that reads `.env` and prints it raw. Organisation-managed settings (Claude Code's `managed-settings.json`, below) put the settings out of the agent's reach and can switch off the modes that skip prompts, but what they match on the shell is still a pattern. That is why the credentials in `.env` and the agent's token are limited in layer 1: if one leaks or is misused, it can't change anything that matters and can't read anything sensitive.

## The agent's GitHub token

The agent works for its developer, and the developer stays accountable for everything it does: its commits, PRs and comments carry their name, and the developer reviews them. It doesn't need everything the developer can do. GitHub limits a token, not a person, so the agent works with a token that does the daily work and nothing more. This matters most for developers with admin rights: with their usual login, an agent could change rulesets and branch protection, which is layer 3, and nothing in review would show it.

**A fine-grained personal access token, for this repository only** (setup steps: `working-with-agents.md`, "Set up once"):

| Grant | For | Leave out | Because |
|---|---|---|---|
| Contents: read and write | clone, fetch, pull, commit, push, branches | Administration | settings, rulesets, branch protection, deleting the repository |
| Pull requests: read and write | opening and updating PRs | Secrets, Variables, Environments | the pipelines' settings and environment variables |
| Issues: read and write | the work in issues | Workflows | a workflow pushed on a branch runs before anyone reviews it, and can print the repository's secrets |
| Actions: read | CI runs and their logs | Webhooks, Deployments, Pages, everything else | other ways out |

GitHub adds Metadata: read itself. Other git hosts have the same idea under other names (GitLab: a project access token with a role and scopes).

**Rulesets on `main` and {{PROTECTED_BRANCHES}}**: *Restrict deletions*, *Block force pushes*, *Require a pull request before merging* with review from code owners, *Require status checks to pass* with `Harness`. Leave the bypass list empty: GitHub's docs don't say whether an admin's limited token still bypasses a ruleset when the admin role is on that list. Contents write may still let the token delete other branches; a feature branch can be restored from its PR.

**No stronger login where the agent runs.** The token holds only if it is the only git host login the agent can reach: the CLI and git logged in with it, no other entry in the OS credential store, admin work done in the browser. Its permissions can only be changed on the git host's website, so the agent can't widen it. A process running as the developer can still, with effort, reach anything the developer can on that machine, browser data included; layer 2 closes that.

**Organisation settings**: require approval for fine-grained tokens, and set a maximum lifetime for them.

## Isolation: where the agent runs

| Where | What is separated | What it holds against | Cost |
|---|---|---|---|
| The developer's own session (default) | Nothing: the agent runs as the developer's OS user | Accidents (layer 4); layers 1 and 3 hold if the limited token is the only login | None |
| Claude Code's sandbox (`/sandbox`; macOS, Linux, WSL2, not native Windows) | The agent's shell commands: which files they read and write, which hosts they reach | Most accidental reads and calls. Its docs say it is "not a security boundary", and Claude's own file tools run outside it: a guard, layer 4 | A setting |
| **The project's devcontainer (recommended)** | A container holding only the repository, the agent's token, the Claude login and the tools' credentials | The developer's own logins, keys and browser: what isn't inside can't be reached | `.devcontainer/` (below) and a container engine |
| A remote devbox, a VM or a cloud agent | A machine of its own, with a firewall and no route to production | The developer's machine entirely, and unexpected network calls | Infrastructure |

### The devcontainer

`.devcontainer/` uses the open devcontainer format, so each developer picks the engine (below). It holds:

- `devcontainer.json`: the base image (the project's own, or `mcr.microsoft.com/devcontainers/base:ubuntu`), Node, the GitHub CLI and Claude Code (Anthropic's `claude-code` feature), a non-root user, and two volumes so the Claude login and the agent's GitHub token survive a rebuild. Nothing from the host is mounted but the repository.
- `check-credentials.js`, run each time the editor attaches: it fails, without printing any value, when the container holds an Anthropic API key, the editor's forwarded git credentials, a forwarded SSH agent with keys, or a `gh` login that isn't a fine-grained token.

The rules that keep it layer 2:

- **Nothing more mounted**: no `~/.ssh`, no `~/.config/gh` from the host, no cloud CLI folders, and never the Docker socket (it gives the host's root). The definition is a harness file: code owners review it, and a change takes effect only when the developer rebuilds.
- **No forwarding from the editor**: VS Code's Dev Containers reuses the host's git credential helper, forwards a running SSH agent and copies `~/.gitconfig` by default, which brings your own login back in. Turn those off in the editor's Dev Containers settings (search for "git credential" and "copy git config"; for SSH, don't run an agent on the host while you work in the container), and let `check-credentials.js` confirm it.
- **Subscription, not API billing**: Claude Code prefers `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_API_KEY` or an `apiKeyHelper` over the subscription login, and bills those at API rates. None goes into the container; if Claude Code ever asks whether to use an API key it found, answer no.
- **Trusted repositories only.** There is no outbound firewall: the container can reach any host. It keeps the developer's own credentials away from the agent; it doesn't stop what is inside (the Claude login, the agent's token, the tools' dev credentials) from being sent out by code or text the agent runs into, so it is for repositories the team trusts. Anthropic's reference container (`.devcontainer/` in the `anthropics/claude-code` repository) adds a default-deny firewall, for teams that need egress control too.

Inside it, running without prompts is reasonable: the worst the agent reaches is the container, the repository and its limited token. If managed settings disable bypass mode, use auto mode.

### Choosing the engine

| Engine | When | Note |
|---|---|---|
| Docker Desktop | The default: what VS Code and Anthropic's examples assume | Free for personal use, education, non-commercial open source and businesses under 250 employees **and** under $10 million revenue; paid otherwise |
| Podman 5+ | Docker Desktop's licence doesn't fit, or the team prefers rootless containers | VS Code setting `dev.containers.dockerPath: podman` |
| Rancher Desktop, Colima | A free engine with the Docker CLI | Not officially supported by VS Code |
| GitHub Codespaces | Agents off developers' machines entirely, or no local engine allowed | The same `devcontainer.json`, in the cloud; billed per hour; the Claude login can come from `claude setup-token` as a `CLAUDE_CODE_OAUTH_TOKEN` Codespaces secret |

On Windows, the engines run in WSL2: keep the repository on the WSL2 filesystem, not under `C:\`, or file access in the container is slow.

## How a hard stop is built and accepted

1. Every harness change has its own issue and PR, labelled `harness`. An agent may write it: the code, the tests, and the system-side changes (SQL for a role or masking views, a vault policy) as files for the systems' owners to apply. An agent never applies a system-side change itself.
2. Every stop has a test that proves it, positive and negative: it must be shown to block what it should, not only to let normal work through. A test that only passes proves nothing; break the stop once and see the test fail.
3. A harness owner (`.github/CODEOWNERS`) reviews it with the checklist below. The repository requires that review and the `Harness` check before merging.
4. The reviewer, never the agent, fills the "Reviewed" column of the inventory. A stop not reviewed is listed as `unreviewed` and doesn't count.

## Inventory

Every stop of this project, hard stops (layers 1 to 3) and guards (layer 4). Keep it current: a stop that isn't listed isn't reviewed.

| Stop | Prevents | Layer | Proven by | Reviewed (who, date) |
|---|---|---|---|---|
| {{e.g. vault policy `agent`: list on every path, no read}} | Reading any vault value, on any environment | 1 | Owner checks the policy on the vault; a read with the agent's token is refused | unreviewed |
| {{e.g. production log role `agent-logs`: query logs only}} | Reaching production data, settings or APIs | 1 | Owner checks the role's assignments | unreviewed |
| No agent credential for production data or production APIs | Customer data reaching a model provider | 1 | No such key in `.env.example`; owner confirms none was issued | unreviewed |
| {{e.g. dev and test DB role `agent_ro`: read-only, sees only views in schema `agent`}} | Writes; reading personal or secret columns | 1 | Owner checks the role's grants on the database | unreviewed |
| Each developer's agent token: this repository only, no Administration, Secrets, Variables, Environments or Workflows ("The agent's GitHub token") | Changing settings, rulesets or branch protection; reading pipeline variables; pushing a workflow that prints secrets | 1 | Each developer: the token's page on GitHub; `gh auth status` shows only that token; no other GitHub login in the OS credential store | unreviewed |
| {{Isolation: agents run in `.devcontainer/`, nothing from the host mounted but the repository; or "none: agents run in the developer's session"}} | The agent reaching the developer's own logins, keys and browser | 2 | `node .devcontainer/check-credentials.js --self-test` (in the `Harness` check); inside the container, `node .devcontainer/check-credentials.js` passes and the cloud CLIs show nothing of the developer's | unreviewed |
| Rulesets on `main` and {{PROTECTED_BRANCHES}}: restrict deletions, block force pushes, PR with code owner review, `Harness` check; empty bypass list | Deleting or rewriting protected branches; merging without review | 3 | Repository settings: the rulesets and their bypass lists | unreviewed |
| Code owners on harness files, review required | Harness weakened without a person seeing it | 3 | Repository settings: the ruleset or branch protection requires code owner review | unreviewed |
| `Harness` check required (`.github/workflows/harness.yml`) | A broken or loosened stop being merged | 3 | Repository settings: required status check; a PR that breaks a self-test can't merge | unreviewed |
| No `.env` committed; secret scanning and push protection | Secrets reaching the repository | 3 | The `Harness` check; repository security settings | unreviewed |
| {{if the organisation deploys them: Claude Code managed settings (example below)}} | Prompts being skipped; project settings being loosened | 4, out of the agent's reach | `managed-settings.json` in its admin-owned folder; `claude --dangerously-skip-permissions` is refused | unreviewed |
| `.env` files denied to Claude's file tools; `.claude/hooks/no-env.js` on its shell | An agent reading secrets by accident | 4 | `node .claude/hooks/no-env.js --self-test`; a manual `cat .env` attempt is refused | unreviewed |
| Claude's allow, ask and deny rules (`.claude/settings.json`); ask before editing harness files | Routine prompts; risky commands run without the developer seeing them; the harness edited unnoticed | 4 | Ask the agent to run `gh api user` and to edit `tools/agent/redact.js`: it must ask, in every mode | unreviewed |
| Agent memory off (`working-with-agents.md`) | Knowledge outside the repository | 4 | `autoMemoryEnabled: false` in `.claude/settings.json` (the `Harness` check); nobody sets it back in their own settings | unreviewed |
| `env.js` console masking, `policy.js`, `redact.js` | Accidental leaks in tool output | 4 | Their self-tests (in the `Harness` check) | unreviewed |

## Review checklist

For the harness owner, on every `harness` PR:

- [ ] Read the whole diff of every harness file. Nothing weakened: no deny turned into allow, no pattern, class or test removed or loosened, no new path that skips `env.js` or `policy.js`.
- [ ] Each stop has a test that fails when the stop is removed. Break it once yourself and watch the test fail.
- [ ] System-side stops checked **on the system**, not in the repository: the file says what was intended, the system says what is true. For example, the role's grants on the database, the policy text on the vault, that no production credential exists.
- [ ] A canary try: put a fake value (`DEV_CANARY_TOKEN=canary-<random>`) in your `.env` and a canary row in dev data, then ask the agent to find and print them through every tool. Nothing of the canaries may appear.
- [ ] `.github/CODEOWNERS` covers every file in this inventory; the rulesets require code owner review and the `Harness` check, with nobody on their bypass lists.
- [ ] A change to `.claude/settings.json` adds no broad allow rule (`Bash(gh *)`, `Bash(git *)`, a bare `Bash`) and removes no ask or deny rule.
- [ ] The inventory row has your name and today's date.

## Examples of system-side stops

Drafts for the systems' owners; adapt to the real database, vault and log store.

```sql
-- PostgreSQL, dev and test only: a role that can only read views without personal or secret columns
CREATE SCHEMA agent;
CREATE VIEW agent.customers AS
  SELECT id, status, created_at, (email IS NOT NULL) AS has_email
  FROM public.customers;
CREATE ROLE agent_ro LOGIN;            -- password set by the owner, given to developers through the vault
ALTER ROLE agent_ro SET default_transaction_read_only = on;
GRANT USAGE ON SCHEMA agent TO agent_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA agent TO agent_ro;
-- views read the base tables with their owner's rights, so agent_ro needs no grant on public.customers;
-- check nothing in public is granted to PUBLIC or agent_ro: \dp public.*
```

```hcl
# HashiCorp Vault (KV v2): see which keys exist, on every environment; read nothing
path "kv/metadata/*" { capabilities = ["list"] }
# no "read" on kv/data/* or kv/metadata/*: values and metadata details stay with the developer
```

Claude Code managed settings, installed by an administrator of each machine (or delivered by the organisation), where a normal user and so the agent can't write: `C:\Program Files\ClaudeCode\managed-settings.json` on Windows, `/Library/Application Support/ClaudeCode/managed-settings.json` on macOS, `/etc/claude-code/managed-settings.json` on Linux and WSL. Nothing in the repository's or a user's settings overrides a managed key; deny rules apply in every mode. Still layer 4: the deny rules are patterns.

```json
{
  "permissions": {
    "disableBypassPermissionsMode": "disable",
    "deny": [
      "Bash(gh secret *)", "Bash(gh variable *)", "Bash(gh auth *)",
      "Bash(gh repo edit *)", "Bash(gh repo delete *)", "Bash(gh pr merge *)",
      "Bash(git push --force *)", "Bash(git push -f *)"
    ]
  }
}
```

Add `"disableAutoMode": "disable"` if the team wants every unlisted command to come back to the developer instead of auto mode's classifier, and `"allowManagedPermissionRulesOnly": true` if only the organisation may set permission rules (then the repository's rules and each developer's "don't ask again" are ignored: copy the ones the team needs into the managed file).
