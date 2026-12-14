# Adopting a piece

Take one principle at a time, in the order of your biggest gap. Running `/agent-failsafe:audit` in your repository gives that order (from a local checkout of this guide instead of the plugin: `claude --plugin-dir <path to the checkout>`). Each principle page says what to check and which option fits. The files in [`reference/`](../reference/README.md) are tested starting points, not drop-ins: adapt them to your repository and merge them into what you already have.

## How

1. **Read the principle's page** and answer its "Check your repo" questions. Pick switch, a hybrid or keep. A hybrid that keeps the same benefits is a good answer.
2. **Copy only the reference files for that piece** ([`reference/README.md`](../reference/README.md) says which belong to which principle). Merge into existing files rather than replacing them: `.claude/settings.json`, `devcontainer.json`, `.gitignore`, `AGENTS.md`.
3. **Fill or delete every `{{…}}`.** Go templates and CI expressions use `{{ .x }}` and `${{ x }}`, so this catches only ours: `git grep --untracked -nE '\{\{[A-Z]' -- <files you copied>`.
4. **Trim what refers to parts you left out.** Each reference file is listed with the parts it mentions. `AGENTS.md` mentions every piece: delete the lines for pieces you haven't adopted yet, and add each back with its piece. A rule pointing at a missing file or label is one the agent can't follow.
   Create what the text names before the text: the labels it uses (`gh label create backlog`, `blocked`, `harness`, `incident`, `task`, `bug`), and the `backlog` issue.
5. **Run the checks** below for what you adopted.
6. **Open a PR.** Harness files go through a harness owner's review (principle 7) before anyone relies on them.

**An existing project:** after `docs/decisions/` lands, write ADRs for the choices you can still explain (why this database, why this host), each dated when it was made, or marked "recorded later". They stop an agent re-proposing what was already rejected.

Asking Claude Code to do it works well when the prompt names the piece and the page:

```text
Read <this repo's guide>/07-harness.md and reference/README.md. Adopt the
devcontainer and the credentials check into this repository: use our own
base image from <Dockerfile>, keep the two volumes and check-credentials.js,
merge into our existing .devcontainer/devcontainer.json. Don't commit.
List every file you changed and anything you couldn't decide.
```

The agent adapts and merges; you decide which option fits and review the result. A whole-project setup in one go is not recommended: it produces a large diff nobody reviews properly, and it copies parts the project has no problem for.

## Typical adaptations

- **Not GitHub**: GitLab (`glab`, `.gitlab/issue_templates/`, `.gitlab/merge_request_templates/`), Gitea or Bitbucket. Rewrite the commands and template paths and keep the rules.
- **Existing ADRs, docs or runbooks**: keep their place, names and numbering, and add only what is missing.
- **A library or CLI with no environments**: no `tools/agent/`, `.env.example` or `support/`. The evidence is the test suite and the CI's CLI.
- **Continuous delivery with no manual steps**: no `releases/`; add a "manual steps" line in the PR template instead.
- **An ES-module JavaScript project** (`"type": "module"`): keep the `package.json` that sits next to the hooks and scripts. Without it they crash, and a crashed hook lets the command through.
- **Not JavaScript**: port `env.js`, `redact.js` and `policy.js` to the project's language, keep their self-tests, and have the `Harness` workflow run the ports.
- **A folder named like one of ours** (a `harness/`, or a `support/` for something else): pick another name.

## Checks

| Adopted | Check |
|---|---|
| Anything | `git grep --untracked -nE '\{\{[A-Z]'` finds nothing in what you copied; every path and link in it exists |
| `AGENTS.md`, `CLAUDE.md` | Claude Code started from the root loads `AGENTS.md`: ask it a question only `AGENTS.md` answers. With principle 6's skill, it also offers `/checkpoint` |
| `.claude/` | Each hook's `--self-test` (`no-env.js`, `protect-git.js`, `verify.js`); in a session, `cat .env`, `grep -r <a key name> .` and `git config core.hooksPath /tmp` are refused; with a test broken, the agent sees the failure before it finishes |
| `.devcontainer/` | `docker run --rm hello-world` prints its greeting (the engine works); `node .devcontainer/check-credentials.js --self-test`; the container builds, and on attach it prints "Container check OK"; inside, `curl https://example.com` fails |
| `ai-review.yml` | A test PR adding a zero-width character and a broad allow rule gets a comment on both |
| `tools/agent/` | `node tools/agent/env.js`, `redact.js` and `policy.js` print `self-test OK`; each new tool runs read-only against dev and shows no hidden field |
| Secrets | `git check-ignore .env` confirms it is ignored |
| Rulesets | `gh ruleset check main` lists the rules; none listed means the ruleset is disabled |
| Harness | Each stop's test fails when the stop is removed: break each one once and watch the test fail, then restore it. Inventory rows stay `unreviewed` until a harness owner reviews them |

Run the in-session checks yourself, in a fresh session: an agent asked to probe its own stops or build its own container may refuse, and should.

Outside the files, only with the person who owns each thing: labels and the `backlog` issue, rulesets, secret scanning and push protection, credentials and policies for agents' tools, organisation token settings, Claude Code managed settings. Each developer creates their own agent token.
