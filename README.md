# AI Workflow Guide

[![Self-test](https://github.com/retixz/ai-workflow-boilerplate/actions/workflows/self-test.yml/badge.svg)](https://github.com/retixz/ai-workflow-boilerplate/actions/workflows/self-test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-d97757.svg)](#find-your-gaps)

**Your team adopted Claude Code. Now every developer's agent follows different rules, what it learned lives in someone's chat history, and the only thing keeping it out of production is a sentence in a prompt.**

This repository is a guide and a template for fixing that: seven principles, the evidence behind each, a checklist for your repository, and tested files to copy. A read-only audit tells you which principle to fix first.

## What this is, and what it isn't

- **A starting point, not a standard.** It's one opinionated setup that worked, tested on one live app. Your stack, team and risks are different, so take the pieces that solve a problem you have and adapt them. Every page says when a part doesn't apply and offers a softer option.
- **For Claude Code, for now.** The rules live in `AGENTS.md`, which most other agents read, so another agent only needs its own settings. Claude Code changes fast; the settings were checked in December 2026.
- **Open to your version.** If something didn't fit your setup, or you adapted it for GitLab, another language or another agent, [contributions are welcome](#contributing).

## Who it's for

| You are | Start with |
|---|---|
| A tech lead rolling Claude Code out to a team | [The audit](#find-your-gaps), then the page for your biggest gap |
| A developer on a team that uses this | [`working-with-agents.md`](reference/docs/guides/working-with-agents.md): setup once, then how a piece of work runs |
| Responsible for security or compliance | [Principle 5](guide/05-evidence-without-sensitive-data.md) and [principle 7](guide/07-harness.md) |
| A solo developer | Principle 5's baseline, the limited token and a one-person ruleset from principle 7; skip the rest until there's a team |

## The seven principles

| # | Principle | Without it | Smallest first step |
|---|---|---|---|
| 1 | [**Work is tracked where the agent can read and write it**](guide/01-work-tracking.md) | Every session starts from zero; dead ends get explored twice | GitHub issues with three templates |
| 2 | [**Knowledge lives in the repository; agent memory is off**](guide/02-knowledge-and-memory.md) | Team rules live in one person's agent memory, unreviewed and open to poisoning | One setting: `autoMemoryEnabled: false` |
| 3 | [**One set of rules for the team, reviewed like code**](guide/03-shared-rules.md) | Each teammate's agent follows different rules | A short `AGENTS.md`, and `@AGENTS.md` in `CLAUDE.md` |
| 4 | [**Agents read; people change environments**](guide/04-people-change-environments.md) | Unattributed deploys, possibly steered by text the agent read | `ask` rules for deploys and pipeline runs; agents check their own work locally |
| 5 | [**Agents debug with evidence, never with sensitive data**](guide/05-evidence-without-sensitive-data.md) | Secrets and customer data in transcripts, issues and the model provider's logs | `.env` out of the agent's reach, training off |
| 6 | [**Current truth and history live apart**](guide/06-current-truth-and-history.md) | Agents act on stale docs and re-propose rejected ideas | `docs/` for now, ADRs for why, `/checkpoint` for handoffs |
| 7 | [**A harness, not trust**](guide/07-harness.md) | Safety depends on the agent obeying a sentence | A fine-grained token for the agent, rulesets on `main` |

**Short on time? Do two things:** principle 7, so the agent works with its own limited token and can't change `main` without a reviewed PR, and principle 5's baseline: secrets out of the agent's reach, training off, and any secret a session saw gets rotated. Both still hold when an agent misreads a rule or is steered by text it read, and both cost almost nothing.

## Find your gaps

Install the plugin, then run the audit from your project's root. It reads your repository, your issues and your branch protection, then ranks the gaps. **It changes nothing.**

```bash
claude plugin marketplace add retixz/ai-workflow-boilerplate
claude plugin install ai-workflow@ai-workflow-boilerplate
```

```text
/ai-workflow:audit        # all seven principles
/ai-workflow:audit 7      # just one
```

What you get back looks like this (an illustrative report on a made-up repository). Rows are sorted by risk, highest first, not by principle number:

> **Biggest gaps:** the agent works with your admin login and `main` has no rulesets, so it could change branch protection outside any PR. Its shell can also read `.env`.
>
> | Priority | Principle | Today | Evidence | Recommended |
> |---|---|---|---|---|
> | 🔴 High | Harness (7) | Agent uses the developer's admin login | `gh auth status`: OAuth login, not a fine-grained token; viewer is `ADMIN`; `gh ruleset list`: none | A limited token for the agent; rulesets on `main` that require review and a passing check |
> | 🔴 High | Sensitive data (5) | `.env` readable by the agent | `.env` is gitignored, but `.claude/settings.json` has no deny rules and no hook | Deny rules for `.env`, and a hook that blocks reading it |
> | 🟡 Medium | Knowledge and memory (2) | Auto memory on, no `docs/` | No `autoMemoryEnabled` in settings; 0 files under `docs/` | Memory off, knowledge in `docs/` |
> | 🟡 Medium | Shared rules (3) | A 410-line `CLAUDE.md`, mostly a codebase overview | 3 rules, 380 lines of directory tour | Keep the rules in `CLAUDE.md`, move the overview to `docs/system/` |
> | 🟢 In place | Work tracking (1) | Issues linked to PRs | 87 of the last 100 PRs say `Fixes #n` | Nothing to do |
>
> Each gap links to its guide page and the reference files that close it.

No plugin? Every guide page has a "Check your repo" list you can go through by hand.

## Field-tested on a live app

[Dispatch](https://github.com/retixz/ai-workflow-field-test) is a food-delivery dispatcher with live dev and prod environments and a real database. It started the way many projects do: a README, no issues, no rules for agents, and an agent working with its developer's admin login. One developer and Claude Code adopted the whole guide in one working day, one piece per PR. Ten PRs later every principle was in place, and nothing broke in dev or prod.

| | Before | After |
|---|---|---|
| Hard stops in place: a limited token, a ruleset on `main`, a required check, a hook that blocks `.env`, a devcontainer | 0 of 5 | **5 of 5** |
| The agent, from its own shell, tries to read `.env`, delete a remote branch, reach any host on the internet | all three work | **all three refused** (the network limit applies inside the container) |
| The agent renames a function and says it's done: tests pass (3 runs) | 0 of 3 | **3 of 3**, because a hook runs the tests before it can stop |
| Places in the code logging personal data | 4 | **0** |

The test checked the guide too. It found problems in the guide's own files, some of them silent: the worst was a container firewall that let all traffic through when its setup script failed. Each one is fixed. [The field test](guide/field-test.md) has every trial, every fix, and its limits: one developer, one app, three runs per trial.

## How a piece of work runs

```mermaid
flowchart LR
    I["📋 Issue<br/>goal and plan"] --> E["🔍 Evidence<br/>logs, key names,<br/>synthetic data"]
    E --> C["🛠️ Change + self-check<br/>tests, a run, the result"]
    C --> P["📬 PR<br/>docs and ADRs<br/>updated in it"]
    P --> H{{"👤 A person reviews<br/>and deploys"}}
    C -. leaving mid-task .-> K[/"/checkpoint<br/>handoff in the issue"/]
    K -.-> E
```

The agent does the reading, the change and the checking. A person approves the plan, reviews the PR and changes the environments. Whatever the agent learns goes into the issue or `docs/`, never into its own memory.

## Why rules aren't enough

A rule in `CLAUDE.md` is a request. An agent can misread it, lose it in a long session, or be steered by text in a log, an issue or a web page. So the guide puts a **hard stop** under every danger, out of the agent's reach, and treats the agent's own settings as a last line that only catches accidents. These are the layers of [principle 7](guide/07-harness.md), not the seven principles:

```mermaid
flowchart TB
    A(["🤖 Agent: confused, steered, or just wrong"])
    subgraph guards["Guards: the agent can edit these, so they only catch accidents"]
        L4["Layer 4 · Agent settings, hooks, output masking"]
    end
    subgraph hard["Hard stops: out of the agent's reach, reviewed by a person"]
        L3["Layer 3 · The repository: rulesets, code owners, a required Harness check"]
        L2["Layer 2 · Where it runs: a devcontainer with none of your own logins"]
        L1["Layer 1 · The systems: a limited token, read-only roles, a list-only vault"]
    end
    A --> L4 -- gets past --> L3 -- gets past --> L2 -- gets past --> L1
    classDef hardstop fill:#e6f4ea,stroke:#1e8e3e,color:#0d652d
    classDef guard fill:#fef7e0,stroke:#f9ab00,color:#7a4f01
    class L1,L2,L3 hardstop
    class L4 guard
```

Claude Code's own docs call its permission patterns "not a security boundary": `Bash(git push *)` doesn't match `git -C . push`.

## Strict defaults, and softer options

> [!NOTE]
> The defaults are strict on purpose: they're written for teams where an agent's mistake costs real data or real money. If that isn't you, take the softer option. The audit recommends it whenever it keeps the same benefit.

| Strict default | Why | If that's too much for you |
|---|---|---|
| Agent memory off | Memory is unreviewed, unshared, and writable by anything the agent reads ([2](guide/02-knowledge-and-memory.md)) | Use the wiki for people and the repository for agents |
| No codebase overview in `AGENTS.md` | In a study, overviews didn't help, and context files raised inference cost by over 20% ([3](guide/03-shared-rules.md)) | Move the overview to `docs/system/`, where agents still read it |
| Every deploy or write needs an OK, one at a time | Environments carry other people's work ([4](guide/04-people-change-environments.md)) | Let agents deploy freely to throwaway preview environments |
| Production through its logs only | Whatever the agent sees goes to the model provider ([5](guide/05-evidence-without-sensitive-data.md)) | Applies only when agents can reach customer data; otherwise the baseline is enough |
| The agent runs in a devcontainer | It keeps your own logins and browser out of reach ([7](guide/07-harness.md)) | Skip the container; the limited token and rulesets still hold |

## Adopting a piece

1. **Run the audit** and pick the top gap.
2. **Read its page.** Each page opens with a TL;DR and ends with options: switch, a hybrid with what you have, or keep yours.
3. **Copy one piece** from [`reference/`](reference/README.md), following [adopting a piece](guide/adopting.md): merge it into what you have, run its checks, open a PR.

## What's here

| Path | What |
|---|---|
| [`guide/`](guide/) | The seven principles, [adopting a piece](guide/adopting.md), and [the field test](guide/field-test.md) |
| [`reference/`](reference/README.md) | Tested files to copy: `AGENTS.md`, `.claude/` settings, hook and checkpoint skill, `.devcontainer/`, GitHub templates, `CODEOWNERS` and the `Harness` workflow, `docs/`, `releases/`, `support/`, `tools/agent/`, and the two team pages (developer setup, harness inventory) |
| [`skills/audit/`](skills/audit/SKILL.md), `.claude-plugin/` | The read-only audit, packaged as a Claude Code plugin |

## Contributing

Every team's setup is different, and that's where this guide learns the most. Useful contributions:

- **What didn't fit.** Open an issue: what you tried, on what stack, and where it broke or got in the way.
- **A port.** GitLab, Gitea or Bitbucket commands; `tools/agent/` in another language; settings for another agent.
- **A fix.** A Claude Code setting that moved, a stop that can be bypassed, a better hard stop.

[`CONTRIBUTING.md`](CONTRIBUTING.md) says what a change needs: the problem it solves, sources for its evidence, and tests that still pass.

## FAQ

**Do I need all of it?** No. Each page says when a part doesn't apply: a library has no environments for agents to read, and continuous delivery needs no release notes. The harness and the no-sensitive-data defaults are the parts to drop last.

**Why no skill that sets everything up?** A whole-project setup in one go produces a large diff that nobody reviews properly, and it copies parts a project has no problem for. Adopting one piece at a time keeps every change small enough to review, which is the point of principle 7. In [the field test](guide/field-test.md), ten small PRs changed a live app's whole workflow without breaking dev or prod.

**We don't use GitHub.** The principles stay the same; rewrite the commands and template paths for GitLab, Gitea or Bitbucket.

**Our project isn't JavaScript.** The `tools/agent/` building blocks are small and have no dependencies; port them along with their self-tests.

**Is a harness an AI built safe?** Not until a person reviews it. Every stop has a test, and its inventory row stays `unreviewed` until a named harness owner reviews it with the checklist in [`harness.md`](reference/docs/guides/harness.md).

## License

[MIT](LICENSE).
