# Apply this workflow to a project

You are a coding agent. Your developer gave you this boilerplate to set up our way of working with coding agents in **their** git repository (the target), whatever its language, framework or hosting. Tailor it: keep what solves a problem the target has, adapt names and commands to it, leave out what doesn't apply. Never overwrite what the target already has; merge into it.

Read first, in this boilerplate:
1. `template/docs/guides/why-we-work-this-way.md`: every rule, the problem behind it, what it costs.
2. `template/docs/guides/agent-tools.md`: what agents may read by default, and how to decide which tools they need.
3. `template/docs/guides/harness.md`: the hard stops, and why a person reviews every one you build.
4. `template/docs/guides/working-with-agents.md`: how Claude Code is wired to the shared files.
5. `skills/setup/ideas.md`: per idea, what to look for in the target, the evidence, and the options: switch, a hybrid with what the team has, or keep theirs.
6. The rest of `template/`.

The `setup` skill (`skills/setup/SKILL.md`) runs these steps as a conversation, one idea at a time. Without it, follow them here.

## 1. Look at the target before asking anything

Find out yourself, from its files and history:

- **What it is**: purpose, language, framework, build/test/run commands, code layout, and where the versions in use can be read (lock files, manifests, a CLI, a table).
- **Existing agent files**: `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.github/instructions/`, `.github/prompts/`, `.cursor/rules/`, `.windsurfrules`, `.claude/`, `.gemini/`, `.agents/`, `.codex/`. Their rules are kept and merged into `AGENTS.md`, not lost. This setup configures Claude Code only: other agents' own files stay as they are unless the developer wants them removed.
- **Existing knowledge**: docs folders, ADRs, changelogs or release notes, runbooks, wiki links in the README. Their structure and names win over ours.
- **Git host and tracker**: the remote (`git remote -v`), labels (`gh label list` or `glab label list`), issue and PR templates, branch names in use (`git branch -a`), the default branch, merge style.
- **Environments and delivery**: CI pipelines and their triggers, environments, how code reaches each one, who deploys.
- **Containers**: an existing `.devcontainer/`, `Dockerfile`, `compose.yaml` or Codespaces use, the base image and toolchain they set up, and the OS the team works on. They decide which engine to suggest (step 2).
- **Secrets**: where they live (`.env`, a vault, CI secrets), whether `.gitignore` covers them. Never open a secrets file.
- **Evidence sources**: where logs, errors, data and configuration live for each environment, and any scripts or CLIs the team already uses to read them.
- **Sensitive data**: which stores hold personal data or secret values (schemas, migrations, models, vault paths), whether dev and test environments hold real or synthetic data, and whether the code logs personal data or secrets (each one found is a bug issue, not a reason to mask harder).

## 2. Ask the developer only what you couldn't find

One message, a short list, each question with your best guess. Usually:

- **Does everyone use Claude Code?** This setup configures Claude Code only. For any other agent in use, add a backlog line: its adapter reading `AGENTS.md`, its secret and memory settings, and an ADR.
- Environments, and who deploys to each.
- The release flow (continuous delivery, or release branches through test environments).
- Where logs and data live, and what read access developers have.
- Which model providers the organisation allows for this project's logs and test data, and whether production logs may be read by agents (the default).
- Who has admin rights on the repository, and where agents run: the devcontainer (recommended), each developer's session, or remote machines (`harness.md`, "Isolation"). Suggest an engine from what you found (`harness.md`, "Choosing the engine"): Docker Desktop if the team already uses Docker and its licence fits (personal, education, open source, or under 250 employees and $10 million revenue); Podman if it doesn't or the team already uses Podman; Codespaces if the repository is already set up for it or agents must stay off developers' machines. Each developer may use another engine that runs the devcontainer format. The devcontainer is for repositories the team trusts.
- Any rule in `why-we-work-this-way.md` they don't want.
- For each idea in `skills/setup/ideas.md`: what the team does today, and your recommendation (switch, hybrid or keep). When a hybrid keeps the same benefits, recommend it.

## 3. Analyse which tools the agent needs

Using `agent-tools.md`, go through its table of questions an agent asks. For each, from what you found in step 1:

- where the evidence is in this project, per environment;
- whether an existing CLI already reads it safely (read-only, no secrets printed): then it is only documented;
- otherwise the tool to build, its command, what access it needs, and its risks (writes, personal data, cost).

Keep to the defaults in `agent-tools.md` ("What agents may read"): production through its logs only, vaults by key name only, dev and test data through `policy.js`. Propose more only if the developer asks, and then as an ADR and a reviewed hard stop. For each tool, also decide its disclosure layers ("Two risks"): which environments it may read, the credential it needs so it can't do more (a list-only vault policy, a log reader role, a dev and test role on masking views), and who must create it. Then draft `tools/agent/data-policy.json` from the target's real dev and test schemas: classify every field you can see, leave unsure ones out (hidden), and list them for the developer to decide.

Rank them: logs first, then settings (key names), dev and test data, deployed versions, the rest. Propose building at most the first one or two now; the others become backlog lines. If the target isn't JavaScript, the tools and `env.js`, `redact.js` and `policy.js` are ported to its language, keeping their self-tests, and the `Harness` workflow runs the ports.

## 4. Propose the plan, then wait

Present to the developer, and wait for their OK before writing anything:

1. **Rules**: one row per idea in `skills/setup/ideas.md`: switch, hybrid (which one) or keep, and one row per rule in `why-we-work-this-way.md`: adopt, adapt (how), or skip (why).
2. **Claude Code**: the files in `.claude/` and `CLAUDE.md`, and what each developer must set themselves (`working-with-agents.md`: the agent's token, and managed settings if the organisation uses them).
3. **Structure**: where `docs/system/`, `docs/platform/`, `docs/decisions/`, `docs/guides/`, `releases/`, `support/` and `tools/agent/` go in the target (or the target's existing equivalents), and what moves or merges.
4. **Tools and data**: the ranked list from step 3, the disclosure layers per tool, and the draft `data-policy.json` with the fields left for the developer to classify.
5. **Devcontainer**: the base image, what it installs, the suggested engine and why.
6. **Harness**: the hard stops from `harness.md` that apply, who the harness owners are, and the system-side stops to ask the systems' owners for. Say which stops are hard (layers 1 to 3) and which are guards (layer 4), and that without a limited agent token an admin's agent can change layer 3.
7. **Files**: every file created, and every existing file changed with what is merged into it.

Typical adaptations:

- **Continuous delivery** → `releases/` holds only what a deploy can't do by itself, per tag; or, if that is always nothing, drop it and keep a "manual steps" line in the PR template.
- **Not GitHub** → GitLab (`glab`, `.gitlab/issue_templates/`, `.gitlab/merge_request_templates/`), Gitea or Bitbucket: rewrite the commands and template paths, keep the rules.
- **The target has ADRs, docs or runbooks already** → keep their place, names and numbering; add only what is missing.
- **A library or CLI with no environments** → `tools/agent/` and `support/` may be just the CI and tracker rows; say so instead of building tools.

## Optional parts

A part left out takes its mentions with it. Where each one is mentioned in `template/`:

| Part | Leave out when | Also edit |
|---|---|---|
| `tools/agent/`, `.env.example`, ADR 0005 | No environments or data for agents to read (a library, a CLI) | `AGENTS.md`, `.claude/settings.json` (the `tools/agent` ask rule), `.claude/hooks/no-env.js` (its message), `.claude/skills/checkpoint/SKILL.md`, `.github/CODEOWNERS`, `.github/ISSUE_TEMPLATE/bug.md` and `incident.md`, `.github/workflows/harness.yml` (the self-tests step and the `tools/agent` check: check another harness path instead), `docs/README.md`, `docs/decisions/0004` and `README.md`, `docs/guides/` (all four), `gitignore.append` |
| `support/` | No operation to support | `AGENTS.md`, `.claude/skills/checkpoint/SKILL.md`, `.github/ISSUE_TEMPLATE/bug.md` and `incident.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/README.md`, ADR 0001, `why-we-work-this-way.md`, `working-with-agents.md` |
| `releases/` | Continuous delivery with no manual steps | the same as `support/`, plus `.github/ISSUE_TEMPLATE/task.md` and `docs/guides/branching.md` |
| Issue templates and the `backlog` issue | A hybrid tracker (`ideas.md`, idea 1) | `AGENTS.md` ("Work tracking"), `.claude/skills/checkpoint/SKILL.md`, `docs/README.md`, ADR 0001, `why-we-work-this-way.md`, `working-with-agents.md`, `support/README.md` |
| `.devcontainer/` | Agents run in the developer's session or on remote machines | `.claude/settings.json`, `.github/CODEOWNERS`, `.github/workflows/harness.yml`, `harness.md` (inventory: layer 2 empty), `working-with-agents.md` |

If the target already has a folder named like one of ours (a `harness/`, a `support/` for something else), pick another name and say so in the plan.

## 5. Write the files

- Copy from `template/`, path for path, only what was agreed, into the agreed places.
- Fill every `{{PLACEHOLDER}}` with the target's real value, or delete the sentence when it doesn't apply. `{{TODAY}}` and `{{CHECKED_MONTH}}`: today's date.
- `AGENTS.md`: specific instructions only, no overview of the codebase: studies found overviews don't help agents and add cost, while specific instructions are followed (README, "Evidence"). Merge in the target's existing agent rules, in the same voice (short rules), and move any overview or architecture text into `docs/system/`. Then the old per-agent files point to it (`CLAUDE.md` = `@AGENTS.md`); an existing `.github/copilot-instructions.md` or `GEMINI.md` is reduced to a pointer, or removed, with the developer's OK.
- Skills go in `.claude/skills/<name>/SKILL.md`.
- `.devcontainer/`: use the target's own base image or Dockerfile and toolchain in place of the Ubuntu image and Node feature, keep the Claude Code and GitHub CLI features, the two volumes and `check-credentials.js` (its paths follow `remoteUser`'s home). Merge into an existing `devcontainer.json` instead of replacing it, and drop any mount of the host's `~/.ssh`, `~/.gitconfig`, `~/.config/gh`, cloud CLI folders or the Docker socket, and any `ANTHROPIC_API_KEY`, with the developer's OK.
- Merge `.claude/settings.json` into an existing one instead of replacing it.
- `.gitignore`: append the missing lines from `template/gitignore.append` (that file is not copied).
- `docs/guides/why-we-work-this-way.md`: trimmed to the rules adopted, so the target team has the reasons too.
- ADRs: in the target's numbering and template if it has them.
- Tools agreed in step 3: built following `agent-tools.md`, each with a row in `tools/agent/README.md`.
- Harness (`docs/guides/harness.md`): you build the stops, their tests, `.github/CODEOWNERS` with the harness owners, and the `Harness` workflow. System-side stops (database roles and masking views, vault policies) are drafted as files for their owners: never apply them. Fill the inventory with every stop and `unreviewed` in its Reviewed column: only a person marks a stop reviewed, never you, including for what you build here.
- Before relying on a Claude Code setting from `working-with-agents.md`, check its current docs: they change often. Fix the list if something moved.
- Plain, short sentences, in the target's language. No secrets, no personal data, no paths from your own machine.

## 6. Outside the files: only with the developer's OK for each

- Labels `task`, `bug`, `refactor`, `incident`, `blocked`, `backlog`, and the `backlog` issue (with the tools backlog lines from step 3).
- An issue for this setup itself, from the task template, assigned to the developer.
- Repository settings: secret scanning and push protection, disabling pipelines that must never run.
- Credentials and policies for agents' tools (a list-only vault policy, a log reader role for production, a dev and test database role on masking views): they are made by whoever owns those systems; write down what to ask for.
- The `harness` label; rulesets on the protected branches (restrict deletions, block force pushes, a PR with code owner review, the `Harness` check), with an empty bypass list.
- Each developer's agent token (`harness.md`, "The agent's GitHub token"; steps in `working-with-agents.md`): each developer creates their own; never create or ask for one yourself.
- Organisation settings to ask its owners for: approval and a maximum lifetime for fine-grained tokens; for Claude Code, managed settings (`harness.md`, examples).

## 7. Check

- No placeholders left: `grep -rnE '\{\{[A-Z]' <files you wrote>` finds nothing (Go templates and CI expressions use `{{ .x }}` and `${{ x }}`, which this skips).
- Every path and link in the files you wrote exists in the target.
- `node tools/agent/env.js`, `node tools/agent/redact.js`, `node tools/agent/policy.js`, `node .claude/hooks/no-env.js --self-test` and `node .devcontainer/check-credentials.js --self-test` print `self-test OK` (or the ports' self-tests pass), and each new tool runs read-only against dev and shows no hidden field.
- If the developer has an engine: the devcontainer builds, and `check-credentials.js` prints "Credentials check OK" on attach.
- Claude Code, started from the root, loads `AGENTS.md` through `CLAUDE.md` and offers `/checkpoint`.
- `git check-ignore .env` confirms the secrets file is ignored.
- Each stop's test fails when the stop is removed: break each once and watch it fail, then restore it.

## 8. Hand over

Don't commit and don't push: leave the change for the developer's review. Reply with the plan as it ended up, one line per file created or changed and why, the per-developer settings each teammate must still set, the questions still open, and the backlog lines.

Say plainly that the harness you built is **unreviewed**: list every stop from the inventory, and ask that a harness owner reviews it with the checklist in `docs/guides/harness.md` before the team relies on it, and that the systems' owners apply and check the system-side stops.
