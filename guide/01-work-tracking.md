# 1. Work is tracked where the agent can read and write it

> **TL;DR**
> - **What:** One issue per piece of work, which people and agents both read and update, linked to its branch and PR.
> - **Why:** Context windows fill and people go on leave. The reasons and dead ends must live where the next session can read them.
> - **Start with:** The git host's issues, with the templates in [`reference/.github/ISSUE_TEMPLATE/`](../reference/.github/ISSUE_TEMPLATE/task.md).

**The rule.** Every piece of work (task, bug, refactor, incident) has one place that people and agents both read and update: the goal, the findings, the plan, the changes, the handoffs. It is linked to its branch and its PR.

## Why

Notes kept per developer, or in a chat, can't be seen or continued. Context windows fill, sessions compact, people go on leave: without one place for the work, the reasons and the dead ends stay in a chat and the next session repeats them.

**Evidence.** Google's DORA 2025 report (survey of nearly 5,000 professionals) lists *AI-accessible internal data* and *working in small batches* among the capabilities that magnify AI's benefits ([DORA 2025](https://services.google.com/fh/files/misc/2025_dora_ai_capabilities_model.pdf)). A correlational survey. No study compares one tracker with another: what matters is that the agent can reach the work, not which product holds it.

## Check your repo

- Where does the work live today: the git host's issues, Jira, Linear, Azure Boards, a spreadsheet, nowhere? Look for ticket keys (`ABC-123`) in branch names and commit messages, and tracker links in the README and PR template.
- Is it kept up: how many issues are open and how old, how many have a body, which labels and templates are used, how many PRs link an issue?
- Can the agent read a ticket and write a comment on it today, with what credential?
- Do branches carry the issue number?

## Options

| Option | Keeps | Costs | When |
|---|---|---|---|
| **Switch to the git host's issues** | Everything: one CLI the agent already has, issues linked to PRs and commits, no extra login | A migration if another tracker is in use; weaker planning (sprints, roadmaps) | Issues are already used, or there is no real tracker |
| **Hybrid: keep the tracker, give the agent a way in** | Everything, if the agent can read tickets and comment | One more credential in the agent's reach, limited to the project; an MCP server or CLI to review | Jira, Linear or similar works for the team |
| **Hybrid: tracker for planning, PR for the engineering notes** | The handoff; loses the record before a PR exists | Two places to look | The agent can't be given tracker access (policy, customer data in tickets) |
| Keep work in chats or nowhere | Nothing | Work can't be continued | Not recommended |

For a hybrid tracker: ticket keys go in branch names and PR titles, and `AGENTS.md` says which CLI or MCP server to use and how to comment.

## How it works in practice

- **Templates with Goal, Findings, Plan, Changes, Test, Done when.** Without them the agent writes code first; with them it writes what it found and plans, so the developer reviews a plan, which is cheap, instead of a diff. "Done when" names the docs, release notes and ADR, so they aren't forgotten.
- **The body is the truth now; comments are progress and handoffs.** The body is edited in place; the newest `Handoff` comment says where the work stands.
- **Search before creating; touch only your developer's issues.** Every teammate's agent can create and edit issues. Without a search they open the same work twice; without the assignee filter they close or relabel a colleague's issue because it looks done.
- **A backlog issue for side findings.** Agents notice a lot. Acting on it is scope creep; dropping it loses it. One line (file:line, evidence) in one issue costs nothing.
- **No time estimates.** An agent's estimate is invented, and once written it is quoted as a commitment.
- **One issue, one branch**: `feature/<n>-<short>`, `bugfix/<n>-<short>`, `hotfix/<n>-<short>`; a PR per branch with `Fixes #<n>`; the branch deleted once merged. The number tells people and agents which issue a branch is for.

**Rejected.** Task files in the repository: no assignee, status or notifications, and numbering conflicts between branches. Private notes.

## Reference files

- [`reference/.github/ISSUE_TEMPLATE/`](../reference/.github/ISSUE_TEMPLATE/): task, bug and incident templates.
- [`reference/.github/PULL_REQUEST_TEMPLATE.md`](../reference/.github/PULL_REQUEST_TEMPLATE.md): the PR checklist.
- [`reference/AGENTS.md`](../reference/AGENTS.md), "Work tracking": the rules agents follow.
- [`reference/.claude/skills/checkpoint/`](../reference/.claude/skills/checkpoint/SKILL.md): writes the state into the issue (principle 6).
