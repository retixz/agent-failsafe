# 0001: Work is tracked in the repository's issues

Status: accepted · Date: {{TODAY}}

## Context

The team works with different coding agents and wants one workflow whatever the agent. Work notes (findings, plans, changes, tests, handoffs) kept per developer, on their machine or in a chat, cannot be seen or continued by anyone else.

## Decision

Every task, bug, refactor and incident is an issue in {{GIT_HOST}}, created from `.github/ISSUE_TEMPLATE/` before implementing. The body holds the current truth, comments hold progress and handoffs, and the assignee owns it. Status: open and unassigned = proposed, assigned = in progress, label `blocked`, closed = done (a merged PR with `Fixes #<n>`). Side findings go in the issue labelled `backlog`. Branches carry the issue number. The checkpoint skill turns a session into the issue's state.

## Alternatives rejected

- A separate tracker: one more place to keep in sync with the code, which agents and PRs link to less directly, and one more login for every agent.
- Task files committed in the repo: no assignee, no status, no notifications, and numbering conflicts between branches.
- Private notes per developer: invisible to the team and lost when the developer is away.

## Consequences

- Anyone can create issues, so agents filter on their developer's issues and leave other people's alone.
- Issues are visible to every collaborator: no secrets, no personal data, no notes or paths from a personal machine.
- Durable knowledge still goes to `docs/`, decisions to ADRs, release steps to `releases/`, operations to `support/`; the issue links to them.
