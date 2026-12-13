# {{PROJECT_NAME}} knowledge base

Living knowledge: only what is true now. Update the file of the area you touched in the same change. Work in progress, plans and history belong in the issues.

## Where each kind of knowledge lives

| Kind | Where | Lives |
|---|---|---|
| Rules for agents | `AGENTS.md` | Current; changed by PR |
| How the system behaves | `docs/system/` | Current truth, edited in place |
| How frameworks, platforms, vendors, infrastructure behave | `docs/platform/` | Current truth, with the version verified on |
| Why it is built this way | `docs/decisions/` | Append-only; status changes when superseded |
| How we work, and why | `docs/guides/` | Current |
| A piece of work and its history | issues in {{GIT_HOST}} | Until closed, then the record |
| Side findings | the `backlog` issue | Until picked |
| What an environment needs for a release | `releases/` | Kept until the release reaches every environment, including production |
| Diagnosing and fixing in operation | `support/` | Current |
| Incidents | `incident` issues | The record; lessons go into `support/runbooks/` |
| Tools for agents | `tools/agent/` | Current |
| What tools may show from data and configuration | `tools/agent/data-policy.json` | Current; reviewed like code |
| Hard stops around agents, and who reviewed them | `docs/guides/harness.md` | Current; changed only in reviewed `harness` PRs |
| Secrets | never in the repository: `.env` (gitignored) or a password manager | |

## System (`docs/system/`)

- `<area>.md`: {{one line per area: what the flow does, entry points, code map, configuration per environment, how to check it works}}.

## Platform (`docs/platform/`)

- `versions.md`: versions in use, how to read them, docs links for them, upgrade checklist.

## Guides (`docs/guides/`)

- `working-with-agents.md`: Claude Code's setup, and a piece of work from start to end.
- `agent-tools.md`: which tools an agent needs, and how to build them safely.
- `harness.md`: the hard stops around agents, how a person reviews them, and the inventory of who reviewed what.
- `branching.md`: branches, releases, hotfixes.
- `why-we-work-this-way.md`: the reasons behind every rule.
