# AI Workflow Boilerplate

**A team setup for Claude Code that any git project can adopt, whatever its language or hosting.** You don't copy it by hand: you install it as a Claude Code plugin and run one skill, which looks at how your team works today, compares it with each idea and its evidence, and tailors the setup, with your OK at every step.

It gives a team:

- **One set of rules for everyone's agent**, in `AGENTS.md`, reviewed like code.
- **A repository that is the team's only memory**: decisions, knowledge, work and handoffs live in git and its issues, not in chats or in an agent's private memory.
- **Agents that debug with evidence**: read-only tools for logs, settings and test data, chosen per project.
- **No sensitive data in agents' hands by default**: production through its logs only, vault keys by name only, test data through a hide-by-default policy.
- **Safety that doesn't depend on the AI behaving**: hard stops enforced outside the agent, reviewed by a person.

## Quick start

Install the plugin once:

```bash
claude plugin marketplace add retixz/ai-workflow-boilerplate
claude plugin install ai-workflow@ai-workflow-boilerplate
```

Then, in Claude Code, from the root of your project:

```text
/ai-workflow:setup
```

`/ai-workflow:setup explore-only` stops after the comparison and changes no file.

The skill:

1. **Explores, read-only**, after checking `gh` is installed and signed in: your stack, agent files, docs, branches, pipelines, environments, and how the team works today: which tracker holds the work and how well it is kept up, whether agent memory is on, where knowledge and decisions live, who deploys, how the repository is protected.
2. **Reports** what it found, gaps first: the harness and sensitive data lead when they have gaps.
3. **Confirms what's already in place in one question, then compares each gap**: what the idea gives, the evidence for it and how strong it is, and three options: switch to this workflow's way, a hybrid with what you have (keep Jira and give the agent a way in, for example), or keep yours. It leads with its recommendation; when a hybrid keeps the same benefits, it recommends the hybrid ([`skills/setup/ideas.md`](skills/setup/ideas.md)).
4. **Proposes a plan** from your choices: every file it would create or change. **Then waits for your OK.**
5. **Writes** the files, merging into what you have, checks its work, and hands over without committing. The hard stops it built are marked `unreviewed` until a person reviews them.

Without the plugin, tell any coding agent: `Apply the workflow in https://github.com/retixz/ai-workflow-boilerplate to this project: follow its APPLY.md.`

## The ideas

1. **The repository is the only memory.** Agent memory is off. Rules live in `AGENTS.md`, knowledge in `docs/`, work in the git host's issues, decisions in ADRs, release steps in `releases/`, operations in `support/`.
2. **One set of rules and skills for the team.** `AGENTS.md`, imported by `CLAUDE.md`, and `.claude/skills/`.
3. **Agents read, people change environments.** Deploys, writes and pipeline runs need a person's OK, one at a time.
4. **No sensitive data by default.** Production is debugged from its logs only; vault keys are known by name only; dev and test data goes through a policy that hides every field not classified as safe. A secret or personal data in a log is a bug in the code, fixed there; a shallow mask catches the common shapes meanwhile.
5. **Current truth and history live apart.** `docs/` and `support/` say what is true now; issues hold the journey; the `checkpoint` skill turns a session into a handoff anyone can continue.
6. **Never trust the AI for safety: a harness enforces it.** Every danger has a hard stop whose enforced copy the agent can't change: in the systems (credentials, roles, policies, and an agent token for the git host that can do the daily work and nothing more), in where the agent runs (an isolated environment, if the team uses one), and in the repository (rulesets, code owners, a required `Harness` check). The agent's own settings and hooks are guards on top: it can edit them. The developer stays accountable for what their agent does; the limited token keeps an admin's rights out of the agent's hands. An agent may build the stops; a person reviews each one before it counts.

Why each rule exists, what was rejected and what it costs: [`why-we-work-this-way.md`](template/docs/guides/why-we-work-this-way.md).

## Where things go in your project

| Kind | Where |
|---|---|
| Rules for agents | `AGENTS.md` |
| Shared skills (`checkpoint`) | `.claude/skills/` |
| How the system behaves now | `docs/system/` |
| How frameworks, platforms and vendors behave (with the version) | `docs/platform/` |
| Why it's built this way | `docs/decisions/` (ADRs) |
| How we work, and why | `docs/guides/` |
| Work, plans, findings, handoffs | issues (task, bug, incident templates) |
| Side findings | the `backlog` issue |
| What an environment needs for a release | `releases/` |
| Runbooks, diagnostic queries, per-issue scripts | `support/` |
| Tools for agents | `tools/agent/` |
| Hard stops around agents, and who reviewed them | `docs/guides/harness.md` |
| Secrets | never in the repository |

## The agent: Claude Code

Claude Code only, for now. `CLAUDE.md` imports `AGENTS.md`; skills are in `.claude/skills/`; memory off, the permission rules and the hook that keeps its shell away from `.env` are in `.claude/`. The rules stay in `AGENTS.md`, the file most other agents read, so adding one later takes its adapter, its settings and an ADR (ADR 0002).

Details and the exact settings: [`working-with-agents.md`](template/docs/guides/working-with-agents.md). Checked in December 2026; Claude Code changes fast, so `APPLY.md` has it re-check them.

## What's in this repository

| Path | What |
|---|---|
| [`skills/setup/`](skills/setup/SKILL.md) | The `setup` skill: explore, compare per idea, plan, apply; `ideas.md` holds per idea what to look for, the evidence, and the switch, hybrid and keep options |
| `.claude-plugin/` | The plugin manifest and the marketplace that installs it |
| [`APPLY.md`](APPLY.md) | The steps the skill (or any agent) follows to tailor this to a project, and which files mention each optional part |
| [`template/docs/guides/why-we-work-this-way.md`](template/docs/guides/why-we-work-this-way.md) | Every rule, the problem behind it, what was rejected, what it costs |
| [`template/docs/guides/harness.md`](template/docs/guides/harness.md) | The hard stops by layer, how they're built and accepted, the inventory of who reviewed what, the reviewer's checklist, database and vault examples |
| [`template/docs/guides/agent-tools.md`](template/docs/guides/agent-tools.md) | What agents may read by default, which tools a project needs, how to build them so they can't leak or change anything |
| [`template/docs/guides/working-with-agents.md`](template/docs/guides/working-with-agents.md) | Claude Code's settings, the agent's token, when the agent is blocked; the developer's flow; incidents |
| `template/AGENTS.md`, `template/CLAUDE.md` | The shared rules, and the one-line import that makes Claude Code read them |
| `template/.claude/` | The checkpoint skill, permission rules, memory off, and the hook that stops Claude's shell from reading `.env` |
| `template/.devcontainer/` | A container for the agent, in the open devcontainer format (any engine): Claude Code, the GitHub CLI and nothing from the host, plus a check that fails when the developer's own logins or an API key reach it |
| `template/.github/` | Task, bug and incident templates; PR checklist; `CODEOWNERS` for the harness; the `Harness` workflow |
| `template/docs/` | Knowledge index, `system/`, `platform/`, ADR template and ADRs 0001–0005, guides |
| `template/releases/`, `template/support/` | Release page template; runbooks, queries, per-issue files |
| `template/tools/agent/` | Self-tested building blocks for agents' tools: settings that never reach the console (`env.js`), a hide-by-default field policy with pseudonyms (`policy.js`, `data-policy.json`), a shallow mask for secrets and personal data (`redact.js`) |
| `template/.env.example`, `template/gitignore.append` | Settings layout, ignore lines |

Run the self-tests: `cd template && node tools/agent/env.js && node tools/agent/redact.js && node tools/agent/policy.js && node .claude/hooks/no-env.js --self-test` (Node 18 or later, no dependencies).

## Evidence: who does this, and what they found

These practices aren't new. Each one is backed by published research or by companies that use it at scale. Some findings don't flatter the common advice, and they shaped this boilerplate too.

### A short rules file (`AGENTS.md`)

- **Adoption**: `AGENTS.md` is used by more than 60,000 open-source projects, and OpenAI donated it to the Linux Foundation's Agentic AI Foundation in December 2025, alongside Anthropic's MCP and Block's goose ([OpenAI](https://openai.com/index/agentic-ai-foundation/), [Linux Foundation](https://aaif.io/news/linux-foundation-announces-formation-of-aaif)). Self-reported, not an independent count.
- **Faster and cheaper**: across 10 repositories and 124 pull requests, an agent with an `AGENTS.md` file had a **28.64% lower median runtime** and used **16.58% fewer output tokens**, with comparable task completion ([Lulla et al., 2026](https://arxiv.org/abs/2601.20404)).
- **Not a correctness boost, and overviews don't help**: ETH Zurich found context files didn't improve task success and raised inference cost by over 20%. Agents did follow the specific instructions in them, but repository overviews weren't helpful; the authors recommend only specific instructions beyond what the code already shows ([Gloaguen et al., 2026](https://arxiv.org/abs/2602.11988)).
- **What we took from it**: `AGENTS.md` here holds specific rules and pointers to where knowledge lives, not an overview of the codebase. The knowledge itself lives in `docs/`, read only when an area is touched.

### Shared skills (`.claude/skills/`)

- Anthropic published Agent Skills as an open standard in December 2025 ([VentureBeat](https://venturebeat.com/technology/anthropic-launches-enterprise-agent-skills-and-opens-the-standard)). The `checkpoint` skill uses that `SKILL.md` format, so it can move to another agent's skills folder if the team adds one.

### Agent memory off, knowledge in the repository

- **Memory can be poisoned and stays poisoned**: Cisco showed a poisoned Claude Code memory giving insecure, manipulated guidance until someone noticed ([Cisco](https://blogs.cisco.com/ai/identifying-and-remediating-a-persistent-memory-compromise-in-claude-code)). MemoryGraft planted fake "successful experiences" through ordinary-looking documentation; agents then imitated the attacker's unsafe procedures in later, clean tasks, across sessions, until the memory was purged by hand ([Srivastava & He, 2025](https://arxiv.org/abs/2512.16962)). A benchmark of memory poisoning attacks measured an **average attack success rate of 50.46%**, with existing prompt-injection defenses leaving gaps ([arXiv 2606.04329](https://arxiv.org/abs/2606.04329)).
- **Knowledge the AI can reach pays off**: Google's DORA 2025 report (nearly 5,000 professionals; about 90% use AI at work) found AI amplifies what is already there, and named seven capabilities that magnify its benefits. Among them: **AI-accessible internal data**, **strong version control practices**, **working in small batches** and **a clear AI stance** ([DORA 2025](https://services.google.com/fh/files/misc/2025_dora_ai_capabilities_model.pdf), [Google](https://blog.google/technology/developers/dora-report-2025/)).
- **What we took from it**: knowledge reaches every teammate's agent through reviewed files in git, never through a private memory that any input can write to. Issue-per-branch keeps batches small; `AGENTS.md` and the harness are the team's clear AI stance.

### Decisions as ADRs

- AWS ([Prescriptive Guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/welcome.html)), Microsoft ([Azure Well-Architected](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record)) and the UK government ([GOV.UK ADR framework, 2025](https://www.gov.uk/government/publications/architectural-decision-record-framework/architectural-decision-record-framework)) all recommend short decision records with context, rationale and consequences, kept append-only and superseded rather than edited. For agents this matters more: without rejected alternatives on record, every new session proposes them again.

### Runbooks and incidents

- Google's SRE practice: recording best practices ahead of time in a playbook gives **roughly a 3x improvement in mean time to repair** compared with "winging it" ([Tenets of SRE, from Google's SRE book](https://www.oreilly.com/ideas/tenets-of-sre)). Lowe's, adopting Google's SRE practices, brought its MTTR from **two hours to 17 minutes** ([Google Cloud](https://cloud.google.com/blog/products/devops-sre/how-lowes-improved-incident-response-processes-with-sre)).
- **What we took from it**: `support/runbooks/`, a query library, and incidents that end with the runbook updated, so the next one starts from what was learned, for people and agents alike.

### A harness around agents, not trust in them

- **Industry guidance**: Meta's *Agents Rule of Two* says that until prompt injection can be reliably stopped, an agent should have at most two of: processing untrusted input, access to sensitive systems or private data, and the power to change state or communicate externally ([Meta](https://ai.meta.com/blog/practical-ai-agent-security/)). It builds on Simon Willison's "lethal trifecta" ([Willison](https://simonwillison.net/2025/Nov/2/new-prompt-injection-papers/)). OWASP's Top 10 for LLM applications lists *Excessive Agency* and *Sensitive Information Disclosure*, both mitigated by least privilege and minimal tools ([OWASP LLM06](https://genai.owasp.org/llmrisk/llm06:2025-excessive-agency/)).
- **Stripe**: its "Minions" agents produce **over 1,300 merged pull requests a week**, with no human-written code but all human-reviewed. They run in isolated devboxes walled off from production and the internet, which is what lets them work without per-action permission checks ([Stripe](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2), [InfoQ](https://www.infoq.com/news/2026/03/stripe-autonomous-coding-agents/)).
- **Anthropic**: sandboxing Claude Code with OS-level boundaries **reduced permission prompts by 84%** in internal use, because hard limits make most per-action approvals unnecessary and approval fatigue is itself a risk ([Anthropic](https://www.anthropic.com/news/claude-code-sandboxing), [engineering post](https://www.anthropic.com/engineering/claude-code-sandboxing)).
- **What we took from it**: hard stops where the agent can't reach them (system credentials and a limited agent token, an isolated place to run, repository settings), each reviewed by a person; the agent's own permission settings are guards on top. Agents get no sensitive data, so a leak or an injected instruction has little to work with. As at Stripe, human review of every change stays.

### Secrets never reach the agent

- GitGuardian found that **6.4% of public repositories with Copilot active leaked at least one secret, against 4.6% of all public repositories: about 40% higher** ([GitGuardian, 2025](https://www.gitguardian.com/state-of-secrets-sprawl-report-2025)). Observational vendor data: it shows the risk, not that the assistant caused it.
- **What we took from it**: secrets stay out of the agent's reach (deny rules, the shell hook, tools that read them), the credentials it does use can't read anything sensitive, and the `Harness` check plus secret scanning and push protection catch what slips into a commit.

## FAQ

**Do I need all of it?** No. `APPLY.md` has the agent propose, per rule, adopt, adapt or skip, with the problem each rule solves, so you keep only what your project needs. The harness and the no-sensitive-data defaults are the parts to drop last.

**We don't use GitHub.** The rules stay the same; the agent rewrites the commands and template paths for GitLab, Gitea or Bitbucket.

**Our project isn't JavaScript.** The `tools/agent/` building blocks are small and dependency-free; the agent ports them to your language with the same self-tests.

**Is the harness the AI builds safe?** Not until a person reviews it. That's the point of [`harness.md`](template/docs/guides/harness.md): the agent builds the stops and their tests, and marks every one `unreviewed`. A named harness owner reviews it with the checklist (break each stop, check the systems themselves, try a canary) before the team relies on it.

**Can I contribute?** Yes: see [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

[MIT](LICENSE).
