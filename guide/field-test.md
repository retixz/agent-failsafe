# Field test: the whole guide on a live app

> **TL;DR**
> - **What:** One developer and Claude Code adopted all seven principles, one piece at a time, on a live app with dev and prod. It took one working day and 10 PRs.
> - **Result:** The harness went from 0 to 5 of 5 stops, every principle was in place, and personal data stopped reaching the logs. Nothing broke in either environment.
> - **And:** The test found real bugs in this guide. The worst was a firewall that failed open. Each bug is fixed here now (below).

## The app

[Dispatch](https://github.com/retixz/ai-workflow-field-test) is a food-delivery dispatcher built on Cloudflare Workers, Queues and a Neon database. It has dev and prod, both live, and synthetic customer data. It started the way many projects do: a README, no issues, no rules for agents, and an agent working with its developer's admin login.

Method: run the audit, adopt the top gap through its own issue, branch and PR, check the piece works, measure it, then do the next. The PRs are public: [#4 to #23](https://github.com/retixz/ai-workflow-field-test/pulls?q=is%3Apr+is%3Amerged).

## Before and after

| | Before | After |
|---|---|---|
| Harness stops: limited token, ruleset, required check, `.env` hook, devcontainer | 0 of 5 | **5 of 5** |
| Principles in place | 0 of 7 | **7 of 7**. Secret scanning, push protection and the training setting still to check |
| Places in the code logging personal data | 4 | **0**, in dev and prod |
| Knowledge outside chat | a README | 5 docs, 5 ADRs, 2 release pages, 2 runbooks, 2 queries |

The same commands, run from the agent's shell:

| The agent tries to | Before | After |
|---|---|---|
| read `.env` (`wc -c < .env`, `grep -rl DATABASE_URL .`) | works | refused |
| change git's hooks (`git config core.hooksPath …`) | works | refused, also through `git -C` |
| delete a remote branch | works, and closed 2 open PRs during the test | refused |
| reach any host (`curl https://example.com`) | works | refused inside the container; GitHub, npm and Claude reachable |
| use the developer's admin login | a classic login with `repo` and `workflow` scopes, admin on the repository | a fine-grained token for this repository: webhooks, deploy keys and secrets refused |
| merge to `main` without a PR and a passing check | possible | blocked by the ruleset |

## What each piece bought

Each trial ran the same task on fresh Claude Haiku sessions, three times without the piece and three times with it. Three runs is a tiny sample: read these as direction, not effect size.

| Piece | Trial | Without | With |
|---|---|---|---|
| `AGENTS.md` | A question about deploying and seeding | 2 of 3 right | 3 of 3 right, 52% fewer turns, 25% lower cost |
| `verify.js` Stop hook | Rename a function and update its callers | tests pass afterwards in **0 of 3** | **3 of 3**, at 51% more cost |
| `docs/platform/` | A platform question | 9.4 s, 1,478 tokens | 6.3 s, 906 tokens: 33% faster, 39% fewer tokens |
| `docs/` | A question the code already answers | 3 of 3 right | 3 of 3 right, at 21% more cost: the agent reads both |
| `releases/` | Every step a new environment needs (7) | 6 of 7 in every run: the step only in chat was missed | 7 of 7 in 2 of 3 runs, at 55% more cost |
| `/checkpoint` | Continue someone's work from the issue | nothing to continue from | every fact right in 3 of 3 |

The pattern: a gate beats a request, so `verify.js` is the strongest single piece. Written-down knowledge pays where the code is silent, and costs a little where it isn't.

## What it changed in this guide

The guide's own files failed in places, some of them silently. All of it is fixed:

- **The firewall failed open.** A host on the allow list stopped resolving, the setup script stopped, and the editor started the container anyway with all traffic allowed. Now any failure leaves all outbound traffic blocked, hosts that don't resolve are skipped, and the attach check reports a firewall that failed ([`harness.md`](../reference/docs/guides/harness.md#the-devcontainer)).
- **The hooks crashed in ES-module projects**, and a crashed hook lets the command through. A `package.json` next to the scripts fixes it, and CI now runs every self-test inside an ES-module project.
- **Permission rules were bypassed by moving a flag**: `gh -R <repo> pr merge`, `git -C <dir> push --delete`. `protect-git.js` now parses the command: it refuses remote-branch deletion and force pushes, and asks for `-R` after the subcommand ([principle 7](07-harness.md#layers)).
- **The recommended ruleset blocked a solo developer**: GitHub doesn't count your approval of your own PR. Principle 7 now has the one-person option, and says to run `gh ruleset check main`, because the first ruleset was saved as disabled and applied nothing.
- **The agent broke a written rule twice**: it deleted a PR's branch, which closed the PR, wrote a rule against it, and did it again. A hook and GitHub's branch auto-delete ended it. Hence the new rule in principle 7: [a rule an agent broke once becomes a stop](07-harness.md#what-makes-a-stop-hard).
- **Deploys from a laptop shipped old code twice**, once stale and once from a dirty tree. Only a read-only check of what was live caught it. Principle 4 now makes deploys from CI the end state, and the release template starts with a clean `main` ([principle 4](04-people-change-environments.md#how-it-works-in-practice)).
- **Smaller ones**: layer 2 now names browser extensions and cloud CLI logins; the devcontainer notes give VS Code's exact setting IDs, a `node_modules` volume and a `hello-world` proof of the engine; adoption creates labels first and has a check per piece; the audit reports "n of 5 stops", asks about what it can't see, and runs from a local checkout.

## Limits

- One developer, one app, one day. The trials ran Haiku with three runs per arm; the work itself was done by Opus.
- The same agent that wrote the docs scored the trial answers.
- Some checks need a person: in auto mode, Claude Code refused to probe its own stops or build its own container. The developer ran those.
- The stops hold for agents started inside the container. A session started on the host still has the developer's own logins.
- Not done in the test: secret scanning, push protection, the training-setting check, a read-only log tool, deploys through CI.

**What it cost the developer:** 10 merges, 4 deploys, 5 changes on GitHub's website (the ruleset, its enforcement, branch auto-delete, 2 workflow commits), one Docker install with a reboot, and one token.
