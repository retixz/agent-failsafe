# 7. A harness, not trust

> **TL;DR**
> - **What:** Every danger gets a hard stop the agent can't change: a limited GitHub token, rulesets with code owner review, an isolated place to run. A person reviews every stop.
> - **Why:** Rules are requests. An agent can misread them, lose them in a long session, or be steered by text it reads, and Claude Code's own docs call its permission patterns "not a security boundary".
> - **Start with:** A fine-grained token for the agent (ten minutes, [steps here](../reference/docs/guides/working-with-agents.md#set-up-once)), then rulesets on `main`.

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

A stop is hard only when the copy that is **enforced** is out of the agent's reach. The agent may write the **source** of a stop in a PR; a person applies it. A stop whose enforced copy the agent can edit is a guard: it catches accidents, not an agent that is confused, steered or determined.

## Layers

From strongest to weakest. The higher a stop sits, the less it depends on anything the agent can touch.

| Layer | What enforces it | Can an agent change it? | Examples |
|---|---|---|---|
| **1. The systems** | The database, the vault, the cloud, the network, the git host's tokens | No: only their owners | A vault policy that can only list key names; a log reader role that can read logs and nothing else; a dev and test database role that sees only masking views; no credential at all for production data or production APIs; the agent's git host token, limited to this repository and the daily work ("The agent's GitHub token") |
| **2. Where the agent runs** | A devcontainer, a separate OS user, a VM or a remote machine | No: the running environment is built by the developer, from a definition reviewed like code | Only the repository, the agent's token and the tools' credentials inside; none of the developer's own logins, keys or browser. With no isolation (the default), this layer is empty: say so in the inventory ("Isolation") |
| **3. The repository** | The git host | No, as long as the agent's token has no administration permission. With the developer's own admin login, an agent could change all of this | Rulesets on protected branches; harness files owned by named people whose review is required; the `Harness` check required on every PR; secret scanning and push protection |
| **4. Guards** | Agent settings, hooks and code in the repository | Yes: they are files the agent can edit from its shell, and commands written another way get past them | `.claude/settings.json` allow, ask and deny rules, the `no-env.js` hook, memory off, `env.js` masking the console, `policy.js` hiding unclassified fields, `redact.js` masking patterns |

Claude Code's own docs say its Bash permission patterns are "not a security boundary": `Bash(git push *)` doesn't match `git -C . push`, and the agent can always write a script that reads `.env` and prints it raw. Organisation-managed settings put the settings out of the agent's reach, but what they match is still a pattern. That is why the credentials in `.env` and the agent's token are limited in layer 1: if one leaks, it can't change or read anything that matters.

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

**No stronger login where the agent runs.** The token holds only if it is the only git host login the agent can reach: the CLI and git logged in with it, no other entry in the OS credential store, admin work done in the browser. A process running as the developer can still, with effort, reach the developer's browser data; layer 2 closes that.

**Organisation settings**: require approval for fine-grained tokens, and set a maximum lifetime for them.

## Isolation: where the agent runs

| Where | What is separated | What it holds against | Cost |
|---|---|---|---|
| The developer's own session (default) | Nothing: the agent runs as the developer's OS user | Accidents (layer 4); layers 1 and 3 hold if the limited token is the only login | None |
| Claude Code's sandbox (`/sandbox`; macOS, Linux, WSL2, not native Windows) | The agent's shell commands: which files they read and write, which hosts they reach | Most accidental reads and calls. Its docs say it is "not a security boundary", and Claude's own file tools run outside it: a guard, layer 4 | A setting |
| **The project's devcontainer (recommended)** | A container holding only the repository, the agent's token, the Claude login and the tools' credentials | The developer's own logins, keys and browser: what isn't inside can't be reached | `.devcontainer/` and a container engine |
| A remote devbox, a VM or a cloud agent | A machine of its own, with a firewall and no route to production | The developer's machine entirely, and unexpected network calls | Infrastructure |

### The devcontainer

The recommended layer 2. `.devcontainer/` holds the repository, the agent's token and the Claude login, and nothing else of the developer's. `check-credentials.js` runs on each attach and fails if the developer's own git credentials, SSH keys, a `gh` login that isn't a fine-grained token, or an Anthropic API key got in. Three rules keep it isolated: mount nothing else from the host (never the Docker socket), turn off the editor's credential and `.gitconfig` forwarding, and use it only for repositories the team trusts, since it has no outbound firewall. Inside it, running without prompts is reasonable.

What it holds, the rules in full, and which container engine to pick: [`harness.md`](../reference/docs/guides/harness.md), "The devcontainer".

## The inventory and the review

Every team keeps an inventory of its stops, and a harness owner reviews each one before it counts. [`reference/docs/guides/harness.md`](../reference/docs/guides/harness.md) is that page, ready to copy: how a stop is built and accepted, the inventory with a row for every stop this page describes, the review checklist, and drafts of system-side stops (a read-only database role, a list-only vault policy, Claude Code managed settings).

## Reference files

- [`reference/.claude/settings.json`](../reference/.claude/settings.json) and [`reference/.claude/hooks/no-env.js`](../reference/.claude/hooks/no-env.js): the guards (layer 4).
- [`reference/.devcontainer/`](../reference/.devcontainer/devcontainer.json): the container and `check-credentials.js` (layer 2).
- [`reference/docs/guides/harness.md`](../reference/docs/guides/harness.md): the team's inventory and review checklist.
- [`reference/.github/workflows/harness.yml`](../reference/.github/workflows/harness.yml) and [`reference/.github/CODEOWNERS`](../reference/.github/CODEOWNERS) (layer 3).
