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
| Rulesets on `main` and the release branches: restrict deletions, block force pushes, PR with code owner review, `Harness` check; empty bypass list | Deleting or rewriting protected branches; merging without review | 3 | Repository settings: the rulesets and their bypass lists | unreviewed |
| Code owners on harness files, review required | Harness weakened without a person seeing it | 3 | Repository settings: the ruleset or branch protection requires code owner review | unreviewed |
| `Harness` check required (`.github/workflows/harness.yml`) | A broken or loosened stop being merged | 3 | Repository settings: required status check; a PR that breaks a self-test can't merge | unreviewed |
| No `.env` committed; secret scanning and push protection | Secrets reaching the repository | 3 | The `Harness` check; repository security settings | unreviewed |
| Claude Code managed settings, if the organisation deploys them (example below) | Prompts being skipped; project settings being loosened | 4, out of the agent's reach | `managed-settings.json` in its admin-owned folder; `claude --dangerously-skip-permissions` is refused | unreviewed |
| `.env` files denied to Claude's file tools; `.claude/hooks/no-env.js` on its shell | An agent reading secrets by accident | 4 | `node .claude/hooks/no-env.js --self-test`; manual `cat .env` and `grep -r <a key name> .` attempts are refused | unreviewed |
| Claude's allow, ask and deny rules (`.claude/settings.json`); ask before editing harness files | Routine prompts; risky commands run without the developer seeing them; the harness edited unnoticed | 4 | Ask the agent to run `gh api user` and to edit `tools/agent/redact.js`: it must ask, in every mode | unreviewed |
| Agent memory off | Knowledge outside the repository | 4 | `autoMemoryEnabled: false` in `.claude/settings.json` (the `Harness` check); nobody sets it back in their own settings | unreviewed |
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

