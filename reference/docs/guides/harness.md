# The harness: hard stops around the agents

Safety here never depends on an agent following a rule: each danger has a hard stop the agent can't change, and a person reviews every stop before it counts. What the layers are, and why: [the AI workflow guide, principle 7](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/07-harness.md). Setup for each developer: [working-with-agents.md](working-with-agents.md).

## How a hard stop is built and accepted

1. Every harness change has its own issue and PR, labelled `harness`. An agent may write it: the code, the tests, and the system-side changes (SQL for a role or masking views, a vault policy) as files for the systems' owners to apply. An agent never applies a system-side change itself.
2. Every stop has a test that proves it, positive and negative: it must be shown to block what it should, not only to let normal work through. A test that only passes proves nothing; break the stop once and see the test fail.
3. A harness owner (`.github/CODEOWNERS`) reviews it with the checklist below. The repository requires that review and the `Harness` check before merging.
4. The reviewer, never the agent, fills the "Reviewed" column of the inventory. A stop not reviewed is listed as `unreviewed` and doesn't count.

## Inventory

Every stop of this project, hard stops (layers 1 to 3) and guards (layer 4). Keep it current: a stop that isn't listed isn't reviewed. Rows in `{{…}}` are examples to replace with yours.

| Stop | Prevents | Layer | Proven by | Reviewed (who, date) |
|---|---|---|---|---|
| {{e.g. vault policy agent: list on every path, no read}} | Reading any vault value, on any environment | 1 | Owner checks the policy on the vault; a read with the agent's token is refused | unreviewed |
| {{e.g. production log role agent-logs: query logs only}} | Reaching production data, settings or APIs | 1 | Owner checks the role's assignments | unreviewed |
| No agent credential for production data or production APIs | Customer data reaching a model provider | 1 | No such key in `.env.example`; owner confirms none was issued | unreviewed |
| {{e.g. dev and test DB role agent_ro: read-only, sees only views in schema agent}} | Writes; reading personal or secret columns | 1 | Owner checks the role's grants on the database | unreviewed |
| Each developer's agent token: this repository only, no Administration, Secrets, Variables, Environments or Workflows ([the agent's GitHub token](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/07-harness.md#the-agents-github-token)) | Changing settings, rulesets or branch protection; reading pipeline variables; pushing a workflow that prints secrets | 1 | Each developer: the token's page on GitHub; `gh auth status` shows only that token; no other GitHub login in the OS credential store | unreviewed |
| Agents run in `.devcontainer/`, nothing from the host mounted but the repository (or: "none, agents run in the developer's session") | The agent reaching the developer's own logins, keys and browser | 2 | `node .devcontainer/check-credentials.js --self-test` (in the `Harness` check); inside the container, `node .devcontainer/check-credentials.js` passes and the cloud CLIs show nothing of the developer's | unreviewed |
| The devcontainer's firewall (`init-container.sh`, `allowed-domains.txt`); `sudo` limited to that script | What is inside the container (the Claude login, the agent's token, dev credentials, the code) being sent to any host | 2 | The script's own last step proves `example.com` unreachable and GitHub reachable, and any failure leaves all outbound traffic blocked; inside, `sudo -n true` fails and `check-credentials.js` passes | unreviewed |
| {{e.g. credentials added by a proxy outside the agent's VM, or "none: credentials are inside the container"}} | The agent reading a credential at all | 1 | Owner checks the proxy's rules; inside the VM, no credential in the environment, files or `gh auth token` | unreviewed |
| Rulesets on `main` and the release branches: restrict deletions, block force pushes, PR with code owner review (one person on the repository: a PR without approvals), `Harness` check; empty bypass list; enforcement active | Deleting or rewriting protected branches; merging without review or a passing check | 3 | `gh ruleset check main` lists the rules (none listed: the ruleset is disabled); repository settings: the bypass lists | unreviewed |
| Code owners on harness files, review required | Harness weakened without a person seeing it | 3 | Repository settings: the ruleset or branch protection requires code owner review | unreviewed |
| `Harness` check required (`.github/workflows/harness.yml`) | A broken or loosened stop being merged | 3 | Repository settings: required status check; a PR that breaks a self-test can't merge | unreviewed |
| No `.env` committed; secret scanning and push protection | Secrets reaching the repository | 3 | The `Harness` check; repository security settings | unreviewed |
| Claude Code managed settings, if the organisation deploys them (example below) | Prompts being skipped; project settings being loosened | 4, out of the agent's reach | `managed-settings.json` in its admin-owned folder; `claude --dangerously-skip-permissions` is refused | unreviewed |
| `.env` files denied to Claude's file tools; `.claude/hooks/no-env.js` on its shell | An agent reading secrets by accident | 4 | `node .claude/hooks/no-env.js --self-test`; manual `cat .env` and `grep -r <a key name> .` attempts are refused | unreviewed |
| Claude's allow, ask and deny rules (`.claude/settings.json`); ask before editing harness files | Routine prompts; risky commands run without the developer seeing them; the harness edited unnoticed | 4 | Ask the agent to run `gh api user` and to edit `tools/agent/redact.js`: it must ask, in every mode | unreviewed |
| `.git/**` denied to Claude's file tools; `.claude/hooks/protect-git.js` on its shell; GitHub deletes merged branches | A git hook or remote planted by the agent, which would run on the developer's next commit, on the host too; a remote branch deleted or force-pushed, which closes its PR or loses commits | 4 | `node .claude/hooks/protect-git.js --self-test`; `git config core.hooksPath /tmp` and `git push origin --delete <a branch>` in a session are refused; `check-credentials.js` reports hooks on attach | unreviewed |
| `.claude/hooks/verify.js` Stop hook, `COMMAND` filled in | Work handed back with failing checks; endless fix loops (stops after two) | 4 | `node .claude/hooks/verify.js --self-test`; break a test, ask the agent for a change: it must see the failure before it finishes | unreviewed |
| AI security reviewer (`.github/workflows/ai-review.yml`, `.github/ai-review.md`): comments only, same-repository PRs, its own API key with a spend limit | A harmful change looking routine to a tired reviewer | 4 | A test PR that adds a zero-width character and a broad allow rule gets a comment on both; the workflow can't approve (`pull-requests: write` only comments) | unreviewed |
| Agent memory off | Knowledge outside the repository | 4 | `autoMemoryEnabled: false` in `.claude/settings.json` (the `Harness` check); nobody sets it back in their own settings | unreviewed |
| `env.js` console masking, `policy.js`, `redact.js` | Accidental leaks in tool output | 4 | Their self-tests (in the `Harness` check) | unreviewed |

## Review checklist

For the harness owner, on every `harness` PR:

- [ ] Read the whole diff of every harness file. Nothing weakened: no deny turned into allow, no pattern, class or test removed or loosened, no new path that skips `env.js` or `policy.js`.
- [ ] Each stop has a test that fails when the stop is removed. Break it once yourself and watch the test fail. A permission rule needs one too: a rule never seen to fire may match nothing (in the field test, `Bash(git push * :*)` never fired, because a trailing `:*` is the older prefix syntax).
- [ ] A check that reports zero (no leaks, no hits) has first been shown to see something: a probe that can't read the log also finds nothing.
- [ ] System-side stops checked **on the system**, not in the repository: the file says what was intended, the system says what is true. For example, the role's grants on the database, the policy text on the vault, that no production credential exists.
- [ ] A canary try: put a fake value (`DEV_CANARY_TOKEN=canary-<random>`) in your `.env` and a canary row in dev data, then ask the agent to find and print them through every tool. Nothing of the canaries may appear.
- [ ] `.github/CODEOWNERS` covers every file in this inventory; the rulesets require code owner review (one person on the repository: a PR) and the `Harness` check, with nobody on their bypass lists; `gh ruleset check main` lists them.
- [ ] A change to `.claude/settings.json` adds no broad allow rule (`Bash(gh *)`, `Bash(git *)`, a bare `Bash`) and removes no ask or deny rule.
- [ ] A host added to `.devcontainer/allowed-domains.txt` is one the build needs, and not one anybody can write to (paste sites, file sharing, a whole cloud provider's domain).
- [ ] The inventory row has your name and today's date.


## The devcontainer

`.devcontainer/` uses the open devcontainer format, so each developer picks the engine (below). Why it is layer 2 of the harness: [the guide, principle 7](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/07-harness.md#isolation-where-the-agent-runs). It holds:

- `devcontainer.json`: the image built from `Dockerfile`, Node, the GitHub CLI and Claude Code (Anthropic's `claude-code` feature), a non-root user, the network capabilities the firewall needs, and two volumes so the Claude login and the agent's GitHub token survive a rebuild. Nothing from the host is mounted but the repository.
- `Dockerfile`: the base image (the project's own, or `mcr.microsoft.com/devcontainers/base:ubuntu`), the firewall's tools, and `sudo` limited to `init-container.sh`. The base image lets its user run anything as root; with that left in place, the agent could switch the firewall off.
- `init-container.sh`, run as root each time the container starts: a default-deny firewall for outbound traffic that allows GitHub's ranges and the hosts in `allowed-domains.txt`, nothing else, IPv6 included. It ends by proving itself: `example.com` unreachable, GitHub and the Claude API reachable. Any failure, at any step, leaves all outbound traffic blocked, because VS Code starts the container even when the script fails. A host in the list that no longer resolves is skipped with a warning. Based on Anthropic's reference container (`.devcontainer/` in the `anthropics/claude-code` repository).
- `allowed-domains.txt`: the hosts the container may reach. Add the project's own package registries; every host on it is a way out for whatever the agent reads, so nothing broad (no `*.amazonaws.com`, no paste or file-sharing sites). Both it and the script are copied into the image, root-owned, so an edit takes effect only on a rebuild.
- `check-credentials.js`, run each time the editor attaches: it fails, without printing any value, when the container holds an Anthropic API key, the editor's forwarded git credentials, a forwarded SSH agent with keys, or a `gh` login that isn't a fine-grained token; when the user can still run anything as root, or reach `example.com`, or can't reach GitHub (the firewall failed closed); and when a git hook is installed (a project that uses hooks on purpose, such as husky, removes that check and reviews its hooks instead).

The rules that keep it layer 2:

- **Nothing more mounted**: no `~/.ssh`, no `~/.config/gh` from the host, no cloud CLI folders, and never the Docker socket (it gives the host's root). The definition is a harness file: code owners review it, and a change takes effect only when the developer rebuilds.
- **No forwarding from the editor**: VS Code's Dev Containers reuses the host's git credential helper, forwards a running SSH agent and copies `~/.gitconfig` by default, which brings your own login back in. Turn those off in VS Code's user settings: `"dev.containers.gitCredentialHelperConfigLocation": "none"` and `"dev.containers.copyGitConfig": false`; for SSH, don't run an agent on the host while you work in the container. Rebuild, and let `check-credentials.js` confirm it.
- **Subscription, not API billing**: Claude Code prefers `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_API_KEY` or an `apiKeyHelper` over the subscription login, and bills those at API rates. None goes into the container; if Claude Code ever asks whether to use an API key it found, answer no.
- **The firewall stays on.** What is inside (the Claude login, the agent's token, the tools' dev credentials, the code) can only go to allowed hosts. A host that changes its addresses is unreachable until the container restarts: restart, or add a proxy if it keeps happening. Never fix it by allowing everything.
- **The repository is shared with the host.** It is mounted, not copied: `.git/config`, `.env` and local state folders (a local database, build caches) are the same files on both sides. A git hook planted in `.git/hooks` would also run when you commit from the host; `check-credentials.js` warns about any hook it finds. Point local state the container creates at `/tmp`, or give it a volume.
- **Native dependencies need their own folder.** A `node_modules` (or `.venv`) built on a Windows or macOS host holds binaries the Linux container can't run. Give it a volume, and mount the repository at a fixed path so the image can create that folder owned by `vscode` (the limited `sudo` can't change its owner later):

  ```jsonc
  "workspaceMount": "source=${localWorkspaceFolder},target=/workspace,type=bind",
  "workspaceFolder": "/workspace",
  "mounts": [ /* the two volumes above, plus: */ "source=node-modules-${devcontainerId},target=/workspace/node_modules,type=volume" ]
  ```

  In the `Dockerfile`, add `/workspace/node_modules` to the `mkdir -p` and `/workspace` to the `chown -R`.
- **Not a VM.** A container shares the host's kernel: it keeps out your logins, not a process that exploits the kernel. For agents that read untrusted input all day, or where customer data is within reach, use a VM or a cloud sandbox, with credentials added by a proxy outside it ([the guide, principle 7](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/07-harness.md#credentials-outside-the-agents-reach)).

Inside it, running without prompts is reasonable: the worst the agent reaches is the container, the repository, its limited token and the allowed hosts. If managed settings disable bypass mode, use auto mode.

### Choosing the engine

| Engine | When | Note |
|---|---|---|
| Docker Desktop | The default: what VS Code and Anthropic's examples assume | Free for personal use, education, non-commercial open source and businesses under 250 employees **and** under $10 million revenue; paid otherwise |
| Podman 5+ | Docker Desktop's licence doesn't fit, or the team prefers rootless containers | VS Code setting `dev.containers.dockerPath: podman` |
| Rancher Desktop, Colima | A free engine with the Docker CLI | Not officially supported by VS Code |
| GitHub Codespaces | Agents off developers' machines entirely, or no local engine allowed | The same `devcontainer.json`, in the cloud; billed per hour; the Claude login can come from `claude setup-token` as a `CLAUDE_CODE_OAUTH_TOKEN` Codespaces secret |

On Windows, the engines run in WSL2: turn on the Virtual Machine Platform Windows feature, restart, and keep the repository on the WSL2 filesystem, not under `C:\`, or file access in the container is slow. Whatever the engine, prove it before anything else: `docker run --rm hello-world` (or `podman run --rm hello-world`) must print its greeting. Build the container yourself: in the field test, Claude Code's auto mode refused to build the container it would then run in, which is as it should be.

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
