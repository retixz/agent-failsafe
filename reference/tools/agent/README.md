# tools/agent: read the environments

For developers and coding agents. Which tools a project needs and how to build them: [guide, principle 5](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/05-evidence-without-sensitive-data.md). Settings: `.env.example` at the repository root.

| Answers | Command | Needs |
|---|---|---|
| What we are working on | `gh issue list --assignee @me` | `gh auth login` with the agent's token (`docs/guides/working-with-agents.md`) |
| What failed in CI | `gh run list`, `gh run view <id> --log-failed` | the same token, Actions: read |
| {{one row per tool: logs, data, configuration, deployed versions, …}} | `{{command}}` | {{network, access, token}} |

Add `--env staging|prod` to read another environment. Keys are `DEV_NAME`, `STAGING_NAME`, `PROD_NAME`; a missing one is an error, never a fallback to dev.

## Rules for agents

- Every tool here is read-only unless its row says it writes: those only with the developer's OK for each call.
- Tools that grant permissions are run by the developer.
- What tools may read, by default: production logs; vault key names, never values; dev and test data ([guide, principle 5](https://github.com/retixz/ai-workflow-boilerplate/blob/main/guide/05-evidence-without-sensitive-data.md)).
- Dev and test records are shown as `data-policy.json` allows (`policy.js`): public fields as they are, personal ones as pseudonyms, secret and unclassified ones hidden. Need a hidden field? The developer classifies it in a reviewed change.
- Secrets and recognisable personal data are masked in everything a tool prints (`env.js`, `redact.js`). Never add an option to print them, and never rename a field in a query to get past the policy or the mask.
- `.env` is never read or printed by an agent; the tools read it (`env.js`), after the shell environment.

## Building blocks

- `env.js` (self-test: `node tools/agent/env.js`): `env('NAME')` reads `<ENV>_NAME` from the shell environment, then `.env`, for the environment chosen with `--env`. Every tool requires it first: on load it registers every value in `.env` and every `<ENV>_` value in the shell with the mask, and redacts everything written to stdout and stderr, including uncaught errors and rejections.
- `policy.js` (self-test: `node tools/agent/policy.js`): `filterRow(policy, source, row)`, with `load()` reading `data-policy.json`. Every record goes through it before printing.
- `data-policy.json`: field classes (`secret`, `personal`, `public`) as `<source>.<field>` patterns. Unlisted means hidden. Reviewed like code.
- `redact.js` (self-test: `node tools/agent/redact.js`): `redactText(s)`, for output that leaves the tool another way (a file, an issue body); `env.js` already applies it to the console.

What the console redaction doesn't cover, so tools don't do it:

- A child process with inherited output (`stdio: 'inherit'`) writes past the mask: pipe its output and print it with `console.log`.
- A value split across two `write()` calls: print whole values with `console.log` or `console.error`.
- Values shorter than 8 characters (4 for keys named like a secret, such as `PASSWORD` or `TOKEN`): masking `true` or `443` everywhere would garble all output.
