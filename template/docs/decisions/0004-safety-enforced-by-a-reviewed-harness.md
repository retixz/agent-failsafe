# 0004: Safety is enforced by a harness outside the agents, reviewed by a person

Status: accepted · Date: {{TODAY}}

## Context

Agents read code, logs, data and configuration, and run shell commands. Rules in `AGENTS.md` tell them what not to do, but a rule is a request: an agent can misread it, forget it after a long session, or be steered by text it reads (a log line, an issue, a web page). Masking inside the tools helps, but the agent can write another script around it. And when an agent builds a safety measure, the same blind spots can end up in the measure and in its test.

## Decision

Nothing dangerous depends on an agent following a rule. Each danger has a hard stop enforced where the agent can't change it on its own: the systems themselves (credentials, roles, policies), the agent's runtime (deny rules, hooks, asking before editing harness files), and the repository (code owners and a required `Harness` check). Tools in `tools/agent/` are the last layer, for accidents. Agents may build stops, but each one has a test that proves it blocks, and a harness owner reviews it with the checklist in `docs/guides/harness.md` before it counts. The inventory there lists every stop and who reviewed it.

## Alternatives rejected

- Rules in `AGENTS.md` only: requests, not guarantees.
- Masking in the tools only: the agent can bypass it with a script of its own, and patterns only catch what someone thought of.
- Agents not allowed to touch safety code at all: slower, and the review is what makes it safe, not who typed it.

## Consequences

- Harness changes take a review by a named person, and a PR of their own.
- System-side stops need the systems' owners; the repository holds the drafts and the inventory, the systems hold the truth.
- A stop that nobody reviewed is listed as `unreviewed` and doesn't count.
