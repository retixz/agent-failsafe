# Apply this workflow to a project

You are a coding agent. Your developer gave you this boilerplate to set up our way of working with coding agents in **their** git repository (the target), whatever its language, framework or hosting. Tailor it: keep what solves a problem the target has, adapt names and commands to it, leave out what doesn't apply. Never overwrite what the target already has; merge into it.

Read first, in this boilerplate:
1. `template/docs/guides/why-we-work-this-way.md`: every rule, the problem behind it, what it costs.
2. `template/docs/guides/agent-tools.md`: what agents may read by default, and how to decide which tools they need.
3. `template/docs/guides/harness.md`: the hard stops, and why a person reviews every one you build.
4. `template/docs/guides/working-with-agents.md`: how each agent is wired to the shared files.
5. The rest of `template/`.

## 1. Look at the target before asking anything

Find out yourself, from its files and history:

- **What it is**: purpose, language, framework, build/test/run commands, code layout, and where the versions in use can be read (lock files, manifests, a CLI, a table).
- **Existing agent files**: `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.github/instructions/`, `.github/prompts/`, `.cursor/rules/`, `.windsurfrules`, `.claude/`, `.gemini/`, `.agents/`, `.codex/`. Their rules are kept and merged into `AGENTS.md`, not lost.
- **Existing knowledge**: docs folders, ADRs, changelogs or release notes, runbooks, wiki links in the README. Their structure and names win over ours.
- **Git host and tracker**: the remote (`git remote -v`), labels (`gh label list` or `glab label list`), issue and PR templates, branch names in use (`git branch -a`), the default branch, merge style.
- **Environments and delivery**: CI pipelines and their triggers, environments, how code reaches each one, who deploys.
- **Secrets**: where they live (`.env`, a vault, CI secrets), whether `.gitignore` covers them. Never open a secrets file.
- **Evidence sources**: where logs, errors, data and configuration live for each environment, and any scripts or CLIs the team already uses to read them.
- **Sensitive data**: which stores hold personal data or secret values (schemas, migrations, models, vault paths), whether dev and test environments hold real or synthetic data, and whether the code logs personal data or secrets (each one found is a bug issue, not a reason to mask harder).

## 2. Ask the developer only what you couldn't find

One message, a short list, each question with your best guess. Usually:

- **Which agents does the team use?** Default, if they don't say: all five adapters (Claude Code, Gemini CLI, Antigravity, OpenAI Codex, GitHub Copilot).
- Environments, and who deploys to each.
- The release flow (continuous delivery, or release branches through test environments).
- Where logs and data live, and what read access developers have.
- Which model providers the organisation allows for this project's logs and test data, and whether production logs may be read by agents (the default).
- Any rule in `why-we-work-this-way.md` they don't want.

## 3. Analyse which tools the agent needs

Using `agent-tools.md`, go through its table of questions an agent asks. For each, from what you found in step 1:

- where the evidence is in this project, per environment;
- whether an existing CLI already reads it safely (read-only, no secrets printed): then it is only documented;
- otherwise the tool to build, its command, what access it needs, and its risks (writes, personal data, cost).

Keep to the defaults in `agent-tools.md` ("What agents may read"): production through its logs only, vaults by key name only, dev and test data through `policy.js`. Propose more only if the developer asks, and then as an ADR and a reviewed hard stop. For each tool, also decide its disclosure layers ("Two risks"): which environments it may read, the credential it needs so it can't do more (a list-only vault policy, a log reader role, a dev and test role on masking views), and who must create it. Then draft `tools/agent/data-policy.json` from the target's real dev and test schemas: classify every field you can see, leave unsure ones out (hidden), and list them for the developer to decide.

Rank them: logs first, then settings (key names), dev and test data, deployed versions, the rest. Propose building at most the first one or two now; the others become backlog lines. If the target isn't JavaScript, the tools and `env.js`, `redact.js` and `policy.js` are ported to its language, keeping their self-tests, and the `Harness` workflow runs the ports.

## 4. Propose the plan, then wait

Present to the developer, and wait for their OK before writing anything:

1. **Rules**: one row per rule in `why-we-work-this-way.md`: adopt, adapt (how), or skip (why).
2. **Agents**: the adapter files per agent chosen, and the user or admin settings each developer must set (memory off, secret protection) from the table in `working-with-agents.md`.
3. **Structure**: where `docs/system/`, `docs/platform/`, `docs/decisions/`, `docs/guides/`, `releases/`, `support/` and `tools/agent/` go in the target (or the target's existing equivalents), and what moves or merges.
4. **Tools and data**: the ranked list from step 3, the disclosure layers per tool, and the draft `data-policy.json` with the fields left for the developer to classify.
5. **Harness**: the hard stops from `harness.md` that apply, who the harness owners are, and the system-side stops to ask the systems' owners for.
6. **Files**: every file created, and every existing file changed with what is merged into it.

Typical adaptations:

- **Continuous delivery** → `releases/` holds only what a deploy can't do by itself, per tag; or, if that is always nothing, drop it and keep a "manual steps" line in the PR template.
- **Not GitHub** → GitLab (`glab`, `.gitlab/issue_templates/`, `.gitlab/merge_request_templates/`), Gitea or Bitbucket: rewrite the commands and template paths, keep the rules.
- **The target has ADRs, docs or runbooks already** → keep their place, names and numbering; add only what is missing.
- **A library or CLI with no environments** → `tools/agent/` and `support/` may be just the CI and tracker rows; say so instead of building tools.

## 5. Write the files

- Copy from `template/`, path for path, only what was agreed, into the agreed places.
- Fill every `{{PLACEHOLDER}}` with the target's real value, or delete the sentence when it doesn't apply. `{{args}}` in `.gemini/commands/checkpoint.toml` is Gemini's own syntax: keep it. `{{TODAY}}` and `{{CHECKED_MONTH}}`: today's date.
- `AGENTS.md`: specific instructions only, no overview of the codebase: studies found overviews don't help agents and add cost, while specific instructions are followed (README, "Evidence"). Merge in the target's existing agent rules, in the same voice (short rules), and move any overview or architecture text into `docs/system/`. Then the old per-agent files point to it (`CLAUDE.md` = `@AGENTS.md`); an existing `.github/copilot-instructions.md` or `GEMINI.md` is reduced to a pointer, or removed, with the developer's OK.
- Adapters only for the agents chosen. `.claude/skills/<name>/SKILL.md` is a pointer to `.agents/skills/<name>/SKILL.md`; add one per shared skill.
- Merge JSON settings into existing files (`.claude/settings.json`, `.gemini/settings.json`, `.vscode/settings.json`) instead of replacing them.
- `.gitignore`: append the missing lines from `template/gitignore.append` (that file is not copied).
- `docs/guides/why-we-work-this-way.md`: trimmed to the rules adopted, so the target team has the reasons too.
- ADRs: in the target's numbering and template if it has them; 0002 names the agents in use.
- Tools agreed in step 3: built following `agent-tools.md`, each with a row in `tools/agent/README.md`.
- Harness (`docs/guides/harness.md`): you build the stops, their tests, `.github/CODEOWNERS` with the harness owners, and the `Harness` workflow. System-side stops (database roles and masking views, vault policies) are drafted as files for their owners: never apply them. Fill the inventory with every stop and `unreviewed` in its Reviewed column: only a person marks a stop reviewed, never you, including for what you build here.
- Before relying on an agent's setting from `working-with-agents.md`, check that agent's current docs: they change often. Fix the table if something moved.
- Plain, short sentences, in the target's language. No secrets, no personal data, no paths from your own machine.

## 6. Outside the files: only with the developer's OK for each

- Labels `task`, `bug`, `refactor`, `incident`, `blocked`, `backlog`, and the `backlog` issue (with the tools backlog lines from step 3).
- An issue for this setup itself, from the task template, assigned to the developer.
- Repository settings: secret scanning and push protection, Copilot Memory off, Copilot content exclusion, branch protection, disabling pipelines that must never run.
- Credentials and policies for agents' tools (a list-only vault policy, a log reader role for production, a dev and test database role on masking views): they are made by whoever owns those systems; write down what to ask for.
- The `harness` label; branch protection requiring code owner review and the `Harness` check.

## 7. Check

- No placeholders left: `grep -rn '{{' <files you wrote> | grep -v '{{args}}'` finds nothing.
- Every path and link in the files you wrote exists in the target.
- `node tools/agent/env.js`, `node tools/agent/redact.js`, `node tools/agent/policy.js` and `node .claude/hooks/no-env.js --self-test` print `self-test OK` (or the ports' self-tests pass), and each new tool runs read-only against dev and shows no hidden field.
- Each chosen agent, started from the root, loads `AGENTS.md` and offers the checkpoint skill.
- `git check-ignore .env` confirms the secrets file is ignored.
- Each stop's test fails when the stop is removed: break each once and watch it fail, then restore it.

## 8. Hand over

Don't commit and don't push: leave the change for the developer's review. Reply with the plan as it ended up, one line per file created or changed and why, the per-developer settings each teammate must still set, the questions still open, and the backlog lines.

Say plainly that the harness you built is **unreviewed**: list every stop from the inventory, and ask that a harness owner reviews it with the checklist in `docs/guides/harness.md` before the team relies on it, and that the systems' owners apply and check the system-side stops.
