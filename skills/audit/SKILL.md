---
name: audit
description: Read-only audit of this repository against the Agent Failsafe guide's seven principles (work tracking, knowledge and memory, shared rules, people change environments, no sensitive data, current truth and history, the harness). Reports the gaps first, biggest first, with the evidence seen and a recommended option per gap, and points to the guide page and reference files for each. Changes nothing.
argument-hint: "[principle number, e.g. 7]"
disable-model-invocation: true
allowed-tools: Bash(git remote *), Bash(git log *), Bash(git branch *), Bash(git ls-files *), Bash(git check-ignore *), Bash(gh repo view *), Bash(gh issue list *), Bash(gh label list *), Bash(gh pr list *), Bash(gh auth status *), Bash(gh ruleset list *), Bash(gh ruleset check *), Bash(ls -A .git/hooks)
---

# Audit this repository against the Agent Failsafe guide

The guide is next to this skill: `${CLAUDE_SKILL_DIR}/../../guide/`, one page per principle (`01-…` to `07-…`), each with a "Check your repo" list and an "Options" table. Tested files to copy are in `${CLAUDE_SKILL_DIR}/../../reference/`, indexed by `reference/README.md`.

This skill only reads and reports. It writes no file, commits nothing, changes no setting. With a principle number in the arguments, audit only that one. (Without the plugin installed, it runs from a local checkout of the guide: `claude --plugin-dir <path to the checkout>`.)

## 1. Check `gh` first

Run `gh auth status`. If `gh` is missing or not signed in, say so and stop: without it you can't see the issues' upkeep, the token type, the developer's role or the rulesets, and those decide how urgent the harness is. Go on without it only if the developer says so, and then mark every check that needed it "not checked".

## 2. Explore, read-only

Read each principle's page, then answer its "Check your repo" questions from the repository's own files and history. Ask nothing yet. Useful commands:

- Issues and their upkeep: `gh issue list --state all --limit 100 --json number,state,createdAt,closedAt,labels,assignees,body`; ticket keys of other trackers in `git log --oneline -200` and `git branch -a`.
- Protection: `gh ruleset list`, `gh ruleset check <default branch>`, `gh repo view --json viewerPermission,defaultBranchRef`; whether `gh` uses a fine-grained token (from `gh auth status`; never print the token). With several accounts listed, check the active one; the masked token's prefix tells the type: `github_pat_` fine-grained, `gho_` an OAuth login, `ghp_` a classic token. Whether `gh ruleset check` lists rules, or none because the ruleset is disabled. Secret scanning and push protection can't be seen with these commands: mark them "not checked" and ask the developer.
- Data: signals that customer data is within reach: personal or financial fields in schemas, migrations and models; seed or fixture data copied from production; agent credentials in `.env.example` for databases, vaults or production APIs. Training settings and plan type can't be seen from the repository: list them under what you couldn't check, with the question to ask.
- Files: agent instruction files of every agent and their size, `.claude/settings.json` (memory, deny and ask rules, hooks), `CODEOWNERS`, `.devcontainer/` and what it mounts, CI workflows and their triggers, `docs/`, ADRs, release notes, runbooks, whether `.gitignore` covers `.env` (`git check-ignore .env`), installed git hooks (`ls -A .git/hooks`: anything but `*.sample`).

Never open `.env` or any secrets file, not even to test whether it is refused: tell that from the deny rules and hooks in `.claude/settings.json`. Never read the developer's personal Claude memory, and don't run `gh api` or anything that writes.

## 3. Report, gaps first

One message. Open with the biggest gaps in one or two sentences, then one line: "Harness: n of 5 stops in place" (limited agent token, rulesets, the `Harness` check, the `.env` shell hook, the devcontainer). Then one row per principle, sorted by priority:

| Priority | Principle | Today | Evidence | Recommended |
|---|---|---|---|---|

- **High**: a gap in the harness (7) or in principle 5's baseline, or the developer is an admin and the agent uses their login. Principle 5's second tier is High only when one of its signals ("When you hold customer data") is present; with none, say the baseline is enough.
- **Medium**: any other principle not in place, or in place but not kept up.
- **In place**: done and kept up.

Evidence is what you saw: counts, file names, dates. "Recommended" is one option from that page's "Options" table: the one that keeps the benefit for the least change. When a hybrid keeps the same benefits, recommend the hybrid. For the harness, name each missing stop (limited agent token, rulesets with code owner review, the `Harness` check, the `.env` shell hook, the devcontainer). When one person is the repository's only collaborator, recommend rulesets with a required PR and no approvals: GitHub doesn't count an author's own approval.

Priority is the only score: don't grade or add numbers. Under the table, for each gap, one line: the guide page to read and the reference files that would close it. Small findings you noticed in passing (two ADRs with the same number, a broad auto-approve rule in an editor's settings) go in a short "Also noticed" list. Say what you couldn't check.

End by offering to adopt one piece, the highest-priority gap, following `guide/adopting.md`. Do it only if the developer asks, and then outside this skill.
