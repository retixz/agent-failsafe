# 7. A harness, not trust

**The rule.** Safety never depends on an agent following a rule. Every danger has a hard stop whose enforced copy the agent can't change: in the systems (credentials, roles, policies, and a git host token limited to the daily work), in where the agent runs (an isolated environment), and in the repository (rulesets, code owners, a required `Harness` check). The agent's own settings and hooks are guards on top. An agent may build a stop; **a person reviews every hard stop before it counts**, and again whenever it changes.

## Why

A rule is a request: an agent can misread it, lose it in a long session, or be steered by text it reads in a log, an issue or a web page. Masking in a tool can be bypassed by a script the agent writes itself, and a permission rule by a command written another way. An agent working with its developer's admin login could change the very rulesets review depends on, outside any PR. And an agent building its own safety measure can put the same blind spot into the measure and into its test, so the review has to be a person's.

The developer stays accountable for what their agent does; the limited token keeps an admin's rights out of the agent's hands.

**Evidence.**

- **Stripe**: its agents produce over 1,300 merged pull requests a week, all human-reviewed, running in isolated devboxes walled off from production and the internet, which is what lets them work without per-action permission checks ([Stripe](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2), [InfoQ](https://www.infoq.com/news/2026/03/stripe-autonomous-coding-agents/)).
- **Anthropic**: sandboxing Claude Code with OS-level boundaries reduced permission prompts by 84% internally: hard limits make most per-action approvals unnecessary, and approval fatigue is itself a risk ([Anthropic](https://www.anthropic.com/engineering/claude-code-sandboxing)).
- **Industry guidance**: Meta's *Agents Rule of Two* ([Meta](https://ai.meta.com/blog/practical-ai-agent-security/)); OWASP LLM06 *Excessive Agency* ([OWASP](https://genai.owasp.org/llmrisk/llm06:2025-excessive-agency/)).

## Check your repo

- Who is an admin of the repository (`gh repo view --json viewerPermission`)? Does the agent use that login, or a fine-grained token (`gh auth status`)?
- Rulesets or branch protection on the default and release branches (`gh ruleset list`, `gh ruleset check <branch>`): deletions restricted, force pushes blocked, code owner review, required checks, and who is on the bypass list?
- Does `CODEOWNERS` cover the agent settings, hooks, tools, workflows and the devcontainer?
- Can the agent's shell read `.env`? Try `cat .env` and `grep -r <a key name> .` in a session: both should be refused.
- Where does the agent run: the developer's session, a devcontainer, a remote machine? What can it reach there?

## Options

| Option | Keeps | Costs | When |
|---|---|---|---|
| **Switch: limited agent token, rulesets with code owner review and the `Harness` check, the devcontainer** | Stops that hold whatever the agent does | A second token per developer; harness changes wait for a named reviewer; a container engine | The default; most important when the developer is an admin |
| **Hybrid: keep the team's protection, add what's missing** | The same, if every missing stop below is added | Less to change | Rulesets and code owners already exist |
| **Hybrid: no devcontainer** | Layers 1 and 3 | Layer 2 is empty: the agent can reach the developer's own logins, keys and browser | No container engine is allowed |
| Keep rules and settings only | Nothing that holds against a confused or steered agent | Admins' agents hold admin rights | Not recommended |

**Rejected.** Rules only (requests, not guarantees). Tool-side masking only (bypassable). Agent settings as hard stops (the agent can edit them). The developer's own login for the agent (the admin rights are what it mustn't have). Keeping agents away from safety code altogether (the review is what makes it safe, not who typed it).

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

**A fine-grained personal access token, for this repository only** (setup steps: [`working-with-agents.md`](../reference/docs/guides/working-with-agents.md), "Set up once"):

| Grant | For | Leave out | Because |
|---|---|---|---|
| Contents: read and write | clone, fetch, pull, commit, push, branches | Administration | settings, rulesets, branch protection, deleting the repository |
| Pull requests: read and write | opening and updating PRs | Secrets, Variables, Environments | the pipelines' settings and environment variables |
| Issues: read and write | the work in issues | Workflows | a workflow pushed on a branch runs before anyone reviews it, and can print the repository's secrets |
| Actions: read | CI runs and their logs | Webhooks, Deployments, Pages, everything else | other ways out |

GitHub adds Metadata: read itself. Other git hosts have the same idea under other names (GitLab: a project access token with a role and scopes).

**Rulesets on `main` and the release branches**: *Restrict deletions*, *Block force pushes*, *Require a pull request before merging* with review from code owners, *Require status checks to pass* with `Harness`. Leave the bypass list empty: GitHub's docs don't say whether an admin's limited token still bypasses a ruleset when the admin role is on that list. Contents write may still let the token delete other branches; a feature branch can be restored from its PR.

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

## The inventory and the review

Every team keeps an inventory of its stops, and a harness owner reviews each one before it counts. [`reference/docs/guides/harness.md`](../reference/docs/guides/harness.md) is that page, ready to copy: how a stop is built and accepted, the inventory with a row for every stop this page describes, and the review checklist.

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

## Reference files

- [`reference/.claude/settings.json`](../reference/.claude/settings.json) and [`reference/.claude/hooks/no-env.js`](../reference/.claude/hooks/no-env.js): the guards (layer 4).
- [`reference/.devcontainer/`](../reference/.devcontainer/devcontainer.json): the container and `check-credentials.js` (layer 2).
- [`reference/docs/guides/harness.md`](../reference/docs/guides/harness.md): the team's inventory and review checklist.
- [`reference/.github/workflows/harness.yml`](../reference/.github/workflows/harness.yml) and [`reference/.github/CODEOWNERS`](../reference/.github/CODEOWNERS) (layer 3).
