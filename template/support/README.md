# Support

How we diagnose and fix things in operation. Current truth, like `docs/`: edit in place.

| Folder | Holds |
|---|---|
| [`runbooks/`](runbooks/) | One page per symptom: how to recognise it, checks with exact commands, the fix, when and to whom to escalate. Template: [`runbooks/_template.md`](runbooks/_template.md) |
| [`queries/`](queries/) | Diagnostic queries and scripts, read-only, with an index in its README |
| [`issues/`](issues/) | `<n>-<short>/`: scripts, patches and data files for one issue, named by its number. No secrets, no personal data |

## Incidents

1. An issue from `.github/ISSUE_TEMPLATE/incident.md` (label `incident`): impact, timeline, evidence, mitigation, root cause, follow-ups.
2. The runbook of the symptom, if there is one. Agents gather evidence read-only through `tools/agent/` and propose; a person mitigates.
3. When it is over: each follow-up is its own issue, and the runbook is created or updated with what would have made it faster. The incident issue stays the record; the runbook holds the lesson.
