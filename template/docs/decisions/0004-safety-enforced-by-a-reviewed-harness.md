# 0004: Safety is enforced by a harness outside the agents, reviewed by a person

Status: accepted · Date: {{TODAY}}

## Context

Agents read code, logs, data and configuration, and run shell commands. Rules in `AGENTS.md` tell them what not to do, but a rule is a request: an agent can misread it, forget it after a long session, or be steered by text it reads (a log line, an issue, a web page). Masking inside the tools helps, but the agent can write another script around it. And when an agent builds a safety measure, the same blind spots can end up in the measure and in its test.

## Decision

Nothing dangerous depends on an agent following a rule. Each danger has a hard stop whose enforced copy the agent can't change on its own: the systems themselves (credentials, roles, policies, and an agent token for the git host that can do the daily work and nothing more), where the agent runs (an isolated environment, where the team uses one), and the repository (rulesets, code owners and a required `Harness` check). The agent's own settings, hooks and the tools in `tools/agent/` are the last layer, guards for accidents: the agent can edit them or write a command they don't match. Agents may build stops, but each one has a test that proves it blocks, and a harness owner reviews it with the checklist in `docs/guides/harness.md` before it counts. The inventory there lists every stop and who reviewed it.

## Alternatives rejected

- Rules in `AGENTS.md` only: requests, not guarantees.
- Masking in the tools only: the agent can bypass it with a script of its own, and patterns only catch what someone thought of.
- Agents not allowed to touch safety code at all: slower, and the review is what makes it safe, not who typed it.
- Agents working with their developer's own git host login: the developer stays accountable either way, but an admin's login lets an agent change the rulesets and branch protection that review depends on, outside any PR.
- Agent permission settings as hard stops: they sit in files the agent can edit, and their command patterns miss commands written another way.

## Consequences

- Harness changes take a review by a named person, and a PR of their own.
- System-side stops need the systems' owners; the repository holds the drafts and the inventory, the systems hold the truth.
- A stop that nobody reviewed is listed as `unreviewed` and doesn't count.
- Each developer creates a limited token for their agent and keeps their own admin login out of its reach.
