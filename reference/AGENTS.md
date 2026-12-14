# {{PROJECT_NAME}}

Rules for the coding agent working in this repository (Claude Code, through `CLAUDE.md`). The reasons behind them: [the AI workflow guide](https://github.com/retixz/ai-workflow-boilerplate/tree/main/guide). Setup: `docs/guides/working-with-agents.md`.

## The project

Only what the code doesn't already tell you. No overview of the codebase: agents read the code and `docs/` for that.

- Versions change with upgrades: read them from {{VERSION_SOURCE}}, never assume them. Check the official docs for that version ({{DOCS_LINKS}}) before assuming an API, option or flag exists.
- Build, test, run: {{BUILD_TEST_RUN_COMMANDS}}.
- See a change working: {{VERIFY: how you see the result yourself, e.g. the local URL and a headless browser for a web app, the output for a CLI, which logs to read for a service; the seed data a local run uses}}.
- {{NON_OBVIOUS: conventions, generated files not to edit, commands that look right but aren't; delete this line if there are none}}

## Where knowledge lives

The repository is the team's only memory. Read the relevant part before working on an area; update it in the same change.

| What | Where |
|---|---|
| How the system behaves now | `docs/system/<area>.md` |
| How frameworks, platforms, vendors and infrastructure behave (verified, with the version) | `docs/platform/<topic>.md` |
| Why it is built this way | `docs/decisions/` (ADRs) |
| A piece of work: goal, findings, plan, changes, tests, handoffs | its issue in {{GIT_HOST}} |
| Side findings not acted on | the issue labelled `backlog` |
| What an environment needs to receive a release | `releases/<version>.md` |
| Diagnosing and fixing in operation | `support/runbooks/`, `support/queries/` |
| Incidents | issues labelled `incident`; lessons into the runbooks |
| Scripts and data for one issue | `support/issues/<n>-<short>/` |
| Tools for agents | `tools/agent/README.md` |
| The harness: hard stops around agents, and who reviewed them | `docs/guides/harness.md` |

Index: `docs/README.md`.

## Work tracking: issues in {{GIT_HOST}}

All work is tracked in this repository's issues, with `{{TRACKER_CLI}}`. Every teammate creates issues there, so tell yours from theirs:

- **Your developer's work**: `gh issue list --assignee @me`. Read the issue and its comments (`gh issue view <n> --comments`) before starting; the newest `Handoff` comment says where it stands.
- **Other people's issues**: read only. Never edit, comment on, close, label or reassign an issue that is not assigned to your developer without their OK for that issue.
- **New work**: before implementing, check that no issue covers it (`gh issue list --search "<words>" --state all`), then write the body from the template (`.github/ISSUE_TEMPLATE/task.md`, `bug.md` or `incident.md`, without its front matter) and create it assigned to your developer: `gh issue create --title "<what>" --body-file <file> --label task --assignee @me`. Tell the developer the link.
- **Status**: open and unassigned = proposed; assigned = in progress; label `blocked` = waiting on someone (say who in a comment); closed = done, by a merged PR with `Fixes #<n>` or by the developer.
- **Keep the issue current while working**: the body holds the truth now (findings, plan with ticks, changes, tests), edited in place; read it first and keep what others wrote. Progress and handoffs go in comments.
- **Branches**: `feature/<n>-<short>`, `bugfix/<n>-<short>`, `hotfix/<n>-<short>`. GitHub deletes them when their PR is merged; never delete a remote branch yourself (deleting an open PR's branch closes the PR). The developer merges.
- **Backlog**: findings not acted on go as a checklist line (file:line, evidence) in the issue labelled `backlog`. When one is picked, it becomes its own issue and its line is removed.
- **No time estimates** in issues.
- **Checkpoint** (end of a task, or leaving mid-task): the `checkpoint` skill (`.claude/skills/checkpoint/SKILL.md`).
- Issues are seen by the whole team: no secrets, no personal data, no private notes or paths from your own machine.

## Keep the shared knowledge current, in the same change

- **`docs/`**: a flow discovered, changed or removed → edit `docs/system/<area>.md` or `docs/platform/<topic>.md` in place. Only current truth: no status, plans, dates of work or test logs (those belong in the issue). Mark what is not verified.
- **Decisions**: a choice between real alternatives → a new ADR in `docs/decisions/` from its template, plus a row in its `README.md`, linked from the issue.
- **Releases**: anything that must reach another environment (code, configuration, data, manual steps) → `releases/<version>.md`, listing every step a new environment needs, even when existing ones already have it.
- **Support**: a new way to diagnose or fix something in operation → a runbook or a query in `support/`.
- The PR template's checklist covers these: tick or answer each item.

## Rules

- **The harness is not yours to weaken.** Safety here is enforced by the harness (`docs/guides/harness.md`), not by these rules. Never edit, disable or work around a harness file or a stop without the developer's OK for that change. Harness changes go in their own PR labelled `harness`, for a harness owner to review; you may write them, never mark them reviewed, and never apply a change on a database, vault or other system yourself.
- **The repository is the only memory.** Don't rely on, or write to, your agent's own memory. Something worth remembering → propose a change to this file or `docs/`.
- **Use what exists first**: the framework's standard features, the project's own helpers and dependencies. Custom code or a new dependency only when the issue or an ADR says so.
- **Evidence before conclusions**: read the logs, the settings' key names and the test data through `tools/agent/` instead of guessing from code.
- **Check your own work before handing it over.** Run the tests and the app, and look at the result yourself (the page, the output, the logs) instead of asking the developer to try it. Fix what you find and run it again. Then say what ran and what you couldn't check. The `verify.js` Stop hook runs the checks again when you finish; when it reports a failure, fix the cause, never the test. **CI fails twice on the same PR**: stop, and tell the developer what failed and what you tried, instead of pushing a third fix. A local run needs no OK while it changes nothing others use; run it against seed or fixture data, never a shared dev or test database, and open only the local app or a throwaway environment in a browser.
- **Agents don't change environments.** No deploys, no writes to databases, configuration stores or queues. A call that writes, a pipeline run, a change in a shared tool: only with the developer's OK for that one action. An OK is not reused for the next one.
- **Credentials**: never read, print or commit them. `.env` (gitignored) is read only by the tools; never open it, not even from the shell.
- **No sensitive data** ([guide, principle 5](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/05-evidence-without-sensitive-data.md)): production is debugged from its logs only; vaults show you key names, never values, so when an issue may come from a vault key, name the key and ask the developer to check it; dev and test data only through `tools/agent/`, which shows what `tools/agent/data-policy.json` allows and hides the rest. Never work around any of it (renaming a column, selecting into another name, decoding a pseudonym, reading the source another way). Need a hidden field? Ask the developer to classify it in a reviewed change.
- **A secret or a person's data in a log, or anywhere in tool output**: stop, don't repeat it anywhere, tell the developer, and open a bug issue that names the code that logs it and where it showed up, without the value: one issue per cause, however many places log it. It is a bug in the code: the fix is to stop logging it.
- **Skills, prompts and MCP servers from outside the repository**: only those listed in `docs/guides/working-with-agents.md`, after review.
- **Comments**: a docblock on each function (what it does, its parameters, what it returns). Other comments only when the code can't explain itself; one short line.
