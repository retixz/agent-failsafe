# 6. Current truth and history live apart

> **TL;DR**
> - **What:** `docs/` says what is true now. The issue holds the journey, ADRs hold the why, and `/checkpoint` turns a session into a handoff.
> - **Why:** A new session should start from the current truth, not from a transcript, and shouldn't propose rejected ideas again.
> - **Start with:** The [`docs/`](../reference/docs/README.md) skeleton and the [`checkpoint`](../reference/.claude/skills/checkpoint/SKILL.md) skill.

**The rule.** `docs/` and `support/` say what is true now. The issue holds the journey. An ADR holds why. `releases/` holds what another environment needs. At the end of a task, or when leaving, the `checkpoint` skill turns the session into a handoff anyone can continue from.

## Why

A session or a teammate should start from what is true now, not from a transcript. Without rejected alternatives on record, every new session proposes them again. And the second time an incident happens, the knowledge of the first shouldn't be in someone's chat history.

**Evidence.**

- AWS ([Prescriptive Guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/welcome.html)), Microsoft ([Azure Well-Architected](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record)) and the UK government ([GOV.UK ADR framework](https://www.gov.uk/government/publications/architectural-decision-record-framework/architectural-decision-record-framework)) recommend short decision records with context, rationale and consequences, append-only and superseded rather than edited.
- Google SRE: a playbook prepared ahead gives roughly a 3x improvement in mean time to repair compared with "winging it" ([Tenets of SRE](https://www.oreilly.com/ideas/tenets-of-sre)). Lowe's brought its MTTR from two hours to 17 minutes after adopting SRE practices ([Google Cloud](https://cloud.google.com/blog/products/devops-sre/how-lowes-improved-incident-response-processes-with-sre)).

## Check your repo

- Where is "how the system behaves now" written, and is it current?
- Are decisions recorded (ADRs, or nowhere)? With the rejected alternatives?
- Release notes: do they list every step a new environment needs, or only what is new for the test environment?
- Runbooks and incident notes: where, and are they updated after incidents?
- Where do handoffs happen today: PRs, chat, nowhere?

## Options

| Option | Keeps | Costs | When |
|---|---|---|---|
| **Switch: `docs/`, ADRs, `releases/`, `support/`, the `checkpoint` skill** | Everything | Keeping them current in the same change | The default |
| **Hybrid: keep the team's places** | The same, if the agent can read and update them | Pointing the `checkpoint` skill at them | Existing ADRs, a changelog or a runbook tool already work |
| Keep as is | What works already | Often the handoff is missing: add just that | A part that already works |

Continuous delivery with no manual steps needs no `releases/`: a "manual steps" line in the PR template is enough. A library needs no `support/`.

## How it works in practice

- **ADRs only for choices between real alternatives**, not every change. The ADR ends a repeated conversation with one link.
- **Release notes list every step a new environment needs.** Test environments receive manual steps by hand over months; production starts empty. A release page earns its keep through the steps no file shows: in the field test, a fresh agent asked for every step a new environment needs missed the one that existed only in chat in 3 of 3 runs, and found it in 2 of 3 once it was on the release page ([field test](field-test.md)). Pair it with a smoke test that fails when a step was skipped.
- **Support**: `support/runbooks/` (symptom → checks → fix → escalation), `support/queries/` (diagnostic queries with an index), `support/issues/<n>-<short>/` (scripts and data for one issue). Incidents are issues from their own template; the lesson goes into the runbook of the symptom.
- **Checkpoint and handoff**: the skill writes the state into the issue, `docs/`, ADRs, `releases/` and `support/`, and mid-task adds a `Handoff`: state, next steps with commands, open questions, gotchas, how to resume. It commits and pushes only to the issue's branch. The test: someone without the conversation continues from the issue alone. In the field test, a fresh agent did that from a `Handoff` comment, with every fact right in 3 of 3 runs, and the checkpoint itself found a missing release page and a runbook line the fix had made wrong.

## Reference files

- [`reference/.claude/skills/checkpoint/`](../reference/.claude/skills/checkpoint/SKILL.md).
- [`reference/docs/decisions/template.md`](../reference/docs/decisions/template.md), [`reference/releases/_template.md`](../reference/releases/_template.md), [`reference/support/`](../reference/support/README.md).
