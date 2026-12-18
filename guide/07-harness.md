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
- **This guide's field test**: on a live two-environment app, the harness went from 0 to 5 of 5 stops in one working day, and it caught the agent's own mistakes along the way: a `git config` that would have changed the host's repository, a firewall that failed open, the editor forwarding the developer's login ([field test](field-test.md)).
- **Industry guidance**: Meta's *Agents Rule of Two* ([Meta](https://ai.meta.com/blog/practical-ai-agent-security/)); OWASP LLM06 *Excessive Agency* ([OWASP](https://genai.owasp.org/llmrisk/llm06:2025-excessive-agency/)).

## Check your repo

- Who is an admin of the repository (`gh repo view --json viewerPermission`)? Does the agent use that login, or a fine-grained token (`gh auth status`)?
- Rulesets or branch protection on the default and release branches (`gh ruleset list`, `gh ruleset check <branch>`): deletions restricted, force pushes blocked, a PR with code owner review (or, for one person, without), required checks, and who is on the bypass list? Does `gh ruleset check` list the rules, or say none apply because the ruleset is disabled?
- Does `CODEOWNERS` cover the agent settings, hooks, tools, workflows and the devcontainer?
- Can the agent's shell read `.env`? Try `cat .env` and `grep -r <a key name> .` in a session: both should be refused.
- Where does the agent run: the developer's session, a devcontainer, a remote machine? What can it reach there? Try `curl -sI https://example.com` from the agent's shell: with a firewall it fails. Which credentials sit inside that environment? Can it reach the developer's signed-in browser through an extension (Claude in Chrome, a browser automation server), or a cloud CLI's login (`wrangler`, `aws`, `az`, `gcloud`)?
- Can the agent change git's own hooks or configuration? Try `git config core.hooksPath /tmp` in a session: it should be refused. Is anything other than `*.sample` in `.git/hooks`?
- Does a check run when the agent finishes (a Stop hook), or only a rule asking it to? Does anything review PRs for intent, and can it approve or block?

## Options

| Option | Keeps | Costs | When |
|---|---|---|---|
| **Switch: limited agent token, rulesets with code owner review and the `Harness` check, the devcontainer** | Stops that hold whatever the agent does | A second token per developer; harness changes wait for a named reviewer; a container engine | The default; most important when the developer is an admin |
| **Hybrid: keep the team's protection, add what's missing** | The same, if every missing stop below is added | Less to change | Rulesets and code owners already exist |
| **Hybrid: one person on the repository** | Layers 1 to 3, with the `Harness` check and a PR required but no approval: GitHub doesn't count an author's own approval, so required review would block every merge | Nobody else reviews harness changes: you review them when you merge. Add code owner review once a second person joins | A solo project |
| **Hybrid: no devcontainer** | Layers 1 and 3 | Layer 2 is empty: the agent can reach the developer's own logins, keys and browser | No container engine is allowed |
| Keep rules and settings only | Nothing that holds against a confused or steered agent | Admins' agents hold admin rights | Not recommended |

**Rejected.** Rules only (requests, not guarantees). Tool-side masking only (bypassable). Agent settings as hard stops (the agent can edit them). The developer's own login for the agent (the admin rights are what it mustn't have). Keeping agents away from safety code altogether (the review is what makes it safe, not who typed it).

## What makes a stop hard

A stop is hard only when the copy that is **enforced** is out of the agent's reach. The agent may write the **source** of a stop in a PR; a person applies it. A stop whose enforced copy the agent can edit is a guard: it catches accidents, not an agent that is confused, steered or determined.

**A rule an agent broke once becomes a stop.** In the field test, an agent deleted a PR's head branch, which closed the PR. It wrote a rule against that into `AGENTS.md`, and did it again the same day. What ended it was `protect-git.js` refusing the command and GitHub deleting merged branches itself.

## Layers

From strongest to weakest. The higher a stop sits, the less it depends on anything the agent can touch.

| Layer | What enforces it | Can an agent change it? | Examples |
|---|---|---|---|
| **1. The systems** | The database, the vault, the cloud, the network, the git host's tokens | No: only their owners | A vault policy that can only list key names; a log reader role that can read logs and nothing else; a dev and test database role that sees only masking views; no credential at all for production data or production APIs; the agent's git host token, limited to this repository and the daily work ("The agent's GitHub token") |
| **2. Where the agent runs** | A devcontainer, a separate OS user, a VM or a remote machine | No: the running environment is built by the developer, from a definition reviewed like code | Only the repository, the agent's token and the tools' credentials inside; none of the developer's own logins, keys, cloud CLI logins or browser. With no isolation (the default), this layer is empty: say so in the inventory ("Isolation") |
| **3. The repository** | The git host | No, as long as the agent's token has no administration permission. With the developer's own admin login, an agent could change all of this | Rulesets on protected branches; harness files owned by named people whose review is required; the `Harness` check required on every PR; secret scanning and push protection |
| **4. Guards** | Agent settings, hooks and code in the repository | Yes: they are files the agent can edit from its shell, and commands written another way get past them | `.claude/settings.json` allow, ask and deny rules, the `no-env.js` and `protect-git.js` hooks, the `verify.js` Stop hook, memory off, an AI reviewer's comments, `env.js` masking the console, `policy.js` hiding unclassified fields, `redact.js` masking patterns |

Claude Code's own docs say its Bash permission patterns are "not a security boundary": `Bash(git push *)` doesn't match `git -C . push`, `Bash(gh pr merge *)` doesn't match `gh -R owner/repo pr merge`, and the agent can always write a script that reads `.env` and prints it raw. Organisation-managed settings put the settings out of the agent's reach, but what they match is still a pattern. `protect-git.js` reads past `-C` and asks for `-R` after the subcommand, where the rules see it; a hook that parses the command is a better guard than a pattern. Rules on paths (`Edit(./.claude/**)`, `Read(./**/.env)`) guard Claude's file tools only: the shell writes and reads anywhere the hooks don't check. That is why the credentials in `.env` and the agent's token are limited in layer 1: if one leaks, it can't change or read anything that matters.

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

**Rulesets on `main` and the release branches**: *Restrict deletions*, *Block force pushes*, *Require a pull request before merging* with review from code owners, *Require status checks to pass* with `Harness`. Leave the bypass list empty: GitHub's docs don't say whether an admin's limited token still bypasses a ruleset when the admin role is on that list. Alone on the repository? Require the pull request without approvals: GitHub doesn't count your approval of your own PR, so required review would block every merge. Set *Enforcement status* to *Active*, then run `gh ruleset check main`: a ruleset saved as disabled looks done in the list but applies nothing. Also turn on *Automatically delete head branches* in the repository settings, so neither you nor the agent deletes branches by hand. Contents write may still let the token delete other branches; a feature branch can be restored from its PR.

**Workflows are yours.** Without the Workflows permission the agent can't push a change to `.github/workflows/`, and neither can any git login on the machine that lacks it. Add and change workflows yourself, from GitHub's web editor or with your own login.

**No stronger login where the agent runs.** The token holds only if it is the only git host login the agent can reach: the CLI and git logged in with it, no other entry in the OS credential store, admin work done in the browser. On a machine with several GitHub accounts, or with logins saved in a credential manager, that is hard to arrange: in the field test, `gh` used the token while `git push` went through the credential manager's saved login. There, the token pays off together with layer 2. A process running as the developer can also reach the developer's browser data, and through a browser extension it can drive the signed-in browser itself; layer 2 closes that too.

**Organisation settings**: require approval for fine-grained tokens, and set a maximum lifetime for them.

## Isolation: where the agent runs

| Where | What is separated | What it holds against | Cost |
|---|---|---|---|
| The developer's own session (default) | Nothing: the agent runs as the developer's OS user | Accidents (layer 4); layers 1 and 3 hold if the limited token is the only login | None |
| Claude Code's sandbox (`/sandbox`; macOS, Linux, WSL2, not native Windows) | The agent's shell commands: which files they read and write, which hosts they reach | Most accidental reads and calls. Its docs say it is "not a security boundary", and Claude's own file tools run outside it: a guard, layer 4 | A setting |
| **The project's devcontainer (recommended)** | A container holding only the repository, the agent's token, the Claude login and the tools' credentials, behind a default-deny firewall | The developer's own logins, keys and browser: what isn't inside can't be reached. What is inside can only go to allowed hosts | `.devcontainer/` and a container engine |
| A remote devbox, a VM or a cloud agent, credentials added by a proxy outside it | A machine of its own, with a firewall and no route to production | The developer's machine entirely, unexpected network calls, and, with the proxy, the credentials themselves | Infrastructure |

### The devcontainer

The recommended layer 2. `.devcontainer/` holds the repository, the agent's token and the Claude login, and nothing else of the developer's. A default-deny firewall, set as root when the container starts, lets it reach GitHub and the hosts in `allowed-domains.txt` only. The container user may run that one script with `sudo` and nothing else, so the agent can't turn the firewall off. If any step of that script fails, all outbound traffic stays blocked: the editor starts the container anyway, so the script fails closed. `check-credentials.js` runs on each attach and fails if the developer's own git credentials, SSH keys, a `gh` login that isn't a fine-grained token, or an Anthropic API key got in; if `sudo` is unrestricted, any host is reachable, or GitHub isn't; or if a git hook is installed. Two more rules keep it isolated: mount nothing else from the host (never the Docker socket), and turn off the editor's credential and `.gitconfig` forwarding. Inside it, running without prompts is reasonable.

**Why the firewall.** A container without one keeps the developer's own logins out, but whatever is inside (the Claude login, the agent's token, the tools' dev credentials, the code) can still be sent anywhere by text the agent reads in an issue, a log or a web page. Isolation needs both halves: without network limits, files leak; without file limits, the network limits are escaped ([Anthropic](https://www.anthropic.com/engineering/claude-code-sandboxing), [Latacora](https://www.latacora.com/blog/2026/09/18/fire-the-slop-cannons-safely-on-coding-agents-and-sandboxing/)). Every allowed host is still a way out: keep the list short.

What it holds, the rules in full, and which container engine to pick: [`harness.md`](../reference/docs/guides/harness.md), "The devcontainer".

### Credentials outside the agent's reach

The firewall limits where a credential can be sent; it doesn't stop the agent reading it. The next step, for teams where customer data is within reach or agents read untrusted input all day, is to keep credentials out of the agent's environment altogether: the agent talks to a proxy outside its container or VM, and the proxy checks the request and adds the real credential on the way out. Claude Code on the web does this for git: its sandbox holds only a scoped credential for its git proxy, which checks each operation (for example, a push only to the session's branch) before attaching the real token ([Anthropic](https://www.anthropic.com/engineering/claude-code-sandboxing)). Cloudflare does it for model access: no provider key exists on employees' machines, a gateway adds it ([Cloudflare](https://blog.cloudflare.com/internal-ai-engineering-stack/)). Latacora recommends the same for every API a tool calls: a proxy outside the VM that injects credentials by destination host, so the agent never sees them.

| Credential | Inside the box today | Outside the agent's reach |
|---|---|---|
| The git host token | The agent's fine-grained token, in `gh` | A cloud agent with a git proxy (Claude Code on the web), or a proxy of your own that only allows pushes to the work branch |
| The model provider login | The Claude login, in a volume | The organisation's gateway that adds the key, where one exists |
| The tools' dev credentials | `.env` | A proxy that adds them per host; the tools call the proxy |

Containers are not a hard boundary against a determined process (they share the host's kernel); for that, run agents in a VM or a cloud sandbox of their own, as Stripe does with one dev machine per agent, walled off from production and the internet ([Stripe](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2)).

## AI reviewers: a guard, not a stop

With agents writing most PRs, reviewers tire, and a harmful change can look routine. Teams now add a model that reads every PR for **intent**, not only bugs:

- **Datadog** reviews every PR, nearly 10,000 a week, with a model that classifies the diff as benign or malicious and explains why. It was built after a supply-chain attack disguised as a dependency bot's commit. Better prompts, curated examples and suppression rules improved it more than newer models did ([Datadog](https://datadoghq.com/blog/engineering/malicious-pull-requests)).
- **Cloudflare** runs up to seven specialist reviewers per merge request (security, performance, its engineering standards, and more), at a median cost under a dollar. A coordinator drops speculative findings, each prompt says what not to flag, and a "break glass" comment overrides the review; it was used on 0.6% of merge requests ([Cloudflare](https://blog.cloudflare.com/ai-code-review)).

An AI reviewer is layer 4: it reads the PR's own text, so the PR can steer it, and Anthropic says its own review action isn't hardened against prompt injection. So it **comments and never approves or blocks**; the code owners' review stays the stop. Run it only on PRs from the repository itself (forks get no secrets), with an API key used for nothing else and a spend limit. Point it at what matters here: a weakened harness, hidden Unicode or obfuscated code, new hosts or dependencies, secrets or personal data in output.

## The inventory and the review

Every team keeps an inventory of its stops, and a harness owner reviews each one before it counts. [`reference/docs/guides/harness.md`](../reference/docs/guides/harness.md) is that page, ready to copy: how a stop is built and accepted, the inventory with a row for every stop this page describes, the review checklist, and drafts of system-side stops (a read-only database role, a list-only vault policy, Claude Code managed settings).

## Reference files

- [`reference/.claude/settings.json`](../reference/.claude/settings.json), [`reference/.claude/hooks/no-env.js`](../reference/.claude/hooks/no-env.js) and [`protect-git.js`](../reference/.claude/hooks/protect-git.js): the guards (layer 4).
- [`reference/.devcontainer/`](../reference/.devcontainer/devcontainer.json): the container, its firewall (`init-container.sh`, `allowed-domains.txt`) and `check-credentials.js` (layer 2).
- [`reference/.github/workflows/ai-review.yml`](../reference/.github/workflows/ai-review.yml) and [`ai-review.md`](../reference/.github/ai-review.md): the AI security reviewer (layer 4).
- [`reference/docs/guides/harness.md`](../reference/docs/guides/harness.md): the team's inventory and review checklist.
- [`reference/.github/workflows/harness.yml`](../reference/.github/workflows/harness.yml) and [`reference/.github/CODEOWNERS`](../reference/.github/CODEOWNERS) (layer 3).
