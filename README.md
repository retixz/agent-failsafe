# AI Workflow Boilerplate

**A team setup for AI coding agents that any git project can adopt, whatever its language, hosting or agents: Claude Code, OpenAI Codex, GitHub Copilot, Gemini CLI, Antigravity or others.** You don't copy it by hand: you give it to your agent, which looks at your project and tailors it, with your OK at every step.

It gives a team:

- **One set of rules for every agent**, so teammates choose their agent freely and nobody's agent misses a rule.
- **A repository that is the team's only memory**: decisions, knowledge, work and handoffs live in git and its issues, not in chats or in an agent's private memory.
- **Agents that debug with evidence**: read-only tools for logs, settings and test data, chosen per project.
- **No sensitive data in agents' hands by default**: production through its logs only, vault keys by name only, test data through a hide-by-default policy.
- **Safety that doesn't depend on the AI behaving**: hard stops enforced outside the agent, reviewed by a person.

## Quick start

From the root of your project, tell your coding agent:

```text
Apply the workflow in https://github.com/retixz/ai-workflow-boilerplate to this project: follow its APPLY.md.
```

Your agent will:

1. Read your project: stack, existing agent files, docs, branches, pipelines, environments, where logs and data live.
2. Ask only what it couldn't find, with its best guess for each question.
3. Work out which tools it needs to read your logs, settings and test data safely.
4. Propose a plan: per rule, adopt, adapt or skip, and every file it would create or change. **Then wait for your OK.**
5. Write the files, merging into what you have instead of overwriting it.
6. Check its work, and hand over without committing. The hard stops it built are marked `unreviewed` until a person reviews them.

## The ideas

1. **The repository is the only memory.** Agent memory is off. Rules live in `AGENTS.md`, knowledge in `docs/`, work in the git host's issues, decisions in ADRs, release steps in `releases/`, operations in `support/`.
2. **One set of rules and skills for every agent.** `AGENTS.md` and `.agents/skills/`, with a thin adapter per agent.
3. **Agents read, people change environments.** Deploys, writes and pipeline runs need a person's OK, one at a time.
4. **No sensitive data by default.** Production is debugged from its logs only; vault keys are known by name only; dev and test data goes through a policy that hides every field not classified as safe. A secret or personal data in a log is a bug in the code, fixed there; a shallow mask catches the common shapes meanwhile.
5. **Current truth and history live apart.** `docs/` and `support/` say what is true now; issues hold the journey; the `checkpoint` skill turns a session into a handoff anyone can continue.
6. **Never trust the AI for safety: a harness enforces it.** Every danger has a hard stop the agent can't change on its own: in the systems (credentials, roles, policies), in the agent's runtime (deny rules, hooks), and in the repository (code owners, a required `Harness` check). An agent may build the stops; a person reviews each one before it counts.

Why each rule exists, what was rejected and what it costs: [`why-we-work-this-way.md`](template/docs/guides/why-we-work-this-way.md).

## Where things go in your project

| Kind | Where |
|---|---|
| Rules for agents | `AGENTS.md` |
| Shared skills (`checkpoint`) | `.agents/skills/` |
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

## Supported agents

| Agent | Reads the rules | Reads the skills | Memory off | Secrets kept away |
|---|---|---|---|---|
| Claude Code | `CLAUDE.md` → `AGENTS.md` | pointer in `.claude/skills/` | in the repository | file deny rules, shell hook, ask before editing the harness |
| Gemini CLI | via `.gemini/settings.json` | `.agents/skills/` | in the repository | `.geminiignore` |
| Antigravity | `AGENTS.md` | `.agents/skills/` | user setting | user setting, plus the shared stops |
| OpenAI Codex | `AGENTS.md` | `.agents/skills/` | user setting | sandbox, plus the shared stops |
| GitHub Copilot | `AGENTS.md` | `.agents/skills/` | repository and admin settings | admin setting, plus the shared stops |

Details and the exact settings: [`working-with-agents.md`](template/docs/guides/working-with-agents.md). Checked in December 2026; agents change fast, so `APPLY.md` has the agent re-check them.

## What's in this repository

| Path | What |
|---|---|
| [`APPLY.md`](APPLY.md) | The steps the agent follows to tailor this to a project |
| [`template/docs/guides/why-we-work-this-way.md`](template/docs/guides/why-we-work-this-way.md) | Every rule, the problem behind it, what was rejected, what it costs |
| [`template/docs/guides/harness.md`](template/docs/guides/harness.md) | The hard stops by layer, how they're built and accepted, the inventory of who reviewed what, the reviewer's checklist, database and vault examples |
| [`template/docs/guides/agent-tools.md`](template/docs/guides/agent-tools.md) | What agents may read by default, which tools a project needs, how to build them so they can't leak or change anything |
| [`template/docs/guides/working-with-agents.md`](template/docs/guides/working-with-agents.md) | Per agent: rules, skills, memory, secrets; the developer's flow; incidents |
| `template/AGENTS.md`, `template/.agents/skills/checkpoint/` | The shared rules and the checkpoint skill |
| `template/CLAUDE.md`, `.claude/`, `.gemini/`, `.geminiignore`, `.vscode/` | Thin adapters per agent, and the Claude Code hook that stops its shell from reading `.env` |
| `template/.github/` | Task, bug and incident templates; PR checklist; `CODEOWNERS` for the harness; the `Harness` workflow |
| `template/docs/` | Knowledge index, `system/`, `platform/`, ADR template and ADRs 0001–0005, guides |
| `template/releases/`, `template/support/` | Release page template; runbooks, queries, per-issue files |
| `template/tools/agent/` | Self-tested building blocks for agents' tools: settings that never reach the console (`env.js`), a hide-by-default field policy with pseudonyms (`policy.js`, `data-policy.json`), a shallow mask for secrets and personal data (`redact.js`) |
| `template/.env.example`, `template/gitignore.append` | Settings layout, ignore lines |

Run the self-tests: `cd template && node tools/agent/env.js && node tools/agent/redact.js && node tools/agent/policy.js && node .claude/hooks/no-env.js --self-test` (Node 18 or later, no dependencies).

## Evidence: who does this, and what they found

These practices aren't new. Each one is backed by published research or by companies that use it at scale. Some findings don't flatter the common advice, and they shaped this boilerplate too.

### One rules file for every agent (`AGENTS.md`)

- **Adoption**: `AGENTS.md` is used by more than 60,000 open-source projects, and OpenAI donated it to the Linux Foundation's Agentic AI Foundation in December 2025, alongside Anthropic's MCP and Block's goose ([OpenAI](https://openai.com/index/agentic-ai-foundation/), [Linux Foundation](https://aaif.io/news/linux-foundation-announces-formation-of-aaif)). Self-reported, not an independent count.
- **Faster and cheaper**: across 10 repositories and 124 pull requests, an agent with an `AGENTS.md` file had a **28.64% lower median runtime** and used **16.58% fewer output tokens**, with comparable task completion ([Lulla et al., 2026](https://arxiv.org/abs/2601.20404)).
- **Not a correctness boost, and overviews don't help**: ETH Zurich found context files didn't improve task success and raised inference cost by over 20%. Agents did follow the specific instructions in them, but repository overviews weren't helpful; the authors recommend only specific instructions beyond what the code already shows ([Gloaguen et al., 2026](https://arxiv.org/abs/2602.11988)).
- **What we took from it**: `AGENTS.md` here holds specific rules and pointers to where knowledge lives, not an overview of the codebase. The knowledge itself lives in `docs/`, read only when an area is touched.

### Shared skills (`.agents/skills/`)

- Anthropic published Agent Skills as an open standard in December 2025 ([VentureBeat](https://venturebeat.com/technology/anthropic-launches-enterprise-agent-skills-and-opens-the-standard)). GitHub Copilot ([GitHub Docs](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills)), Antigravity ([Google](https://antigravity.google/docs/skills/)), Codex and Gemini CLI read the same `SKILL.md` format from `.agents/skills/`, so one `checkpoint` skill serves every agent.

### Agent memory off, knowledge in the repository

- **Memory can be poisoned and stays poisoned**: Cisco showed a poisoned Claude Code memory giving insecure, manipulated guidance until someone noticed ([Cisco](https://blogs.cisco.com/ai/identifying-and-remediating-a-persistent-memory-compromise-in-claude-code)). MemoryGraft planted fake "successful experiences" through ordinary-looking documentation; agents then imitated the attacker's unsafe procedures in later, clean tasks, across sessions, until the memory was purged by hand ([Srivastava & He, 2025](https://arxiv.org/abs/2512.16962)). A benchmark of memory poisoning attacks measured an **average attack success rate of 50.46%**, with existing prompt-injection defenses leaving gaps ([arXiv 2606.04329](https://arxiv.org/abs/2606.04329)).
- **Knowledge the AI can reach pays off**: Google's DORA 2025 report (nearly 5,000 professionals; about 90% use AI at work) found AI amplifies what is already there, and named seven capabilities that magnify its benefits. Among them: **AI-accessible internal data**, **strong version control practices**, **working in small batches** and **a clear AI stance** ([DORA 2025](https://services.google.com/fh/files/misc/2025_dora_ai_capabilities_model.pdf), [Google](https://blog.google/technology/developers/dora-report-2025/)).
- **What we took from it**: knowledge reaches every agent through reviewed files in git, never through a private memory that any input can write to. Issue-per-branch keeps batches small; `AGENTS.md` and the harness are the team's clear AI stance.

### Decisions as ADRs

- AWS ([Prescriptive Guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/welcome.html)), Microsoft ([Azure Well-Architected](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record)) and the UK government ([GOV.UK ADR framework, 2025](https://www.gov.uk/government/publications/architectural-decision-record-framework/architectural-decision-record-framework)) all recommend short decision records with context, rationale and consequences, kept append-only and superseded rather than edited. For agents this matters more: without rejected alternatives on record, every new session proposes them again.

### Runbooks and incidents

- Google's SRE practice: recording best practices ahead of time in a playbook gives **roughly a 3x improvement in mean time to repair** compared with "winging it" ([Tenets of SRE, from Google's SRE book](https://www.oreilly.com/ideas/tenets-of-sre)). Lowe's, adopting Google's SRE practices, brought its MTTR from **two hours to 17 minutes** ([Google Cloud](https://cloud.google.com/blog/products/devops-sre/how-lowes-improved-incident-response-processes-with-sre)).
- **What we took from it**: `support/runbooks/`, a query library, and incidents that end with the runbook updated, so the next one starts from what was learned, for people and agents alike.

### A harness around agents, not trust in them

- **Industry guidance**: Meta's *Agents Rule of Two* says that until prompt injection can be reliably stopped, an agent should have at most two of: processing untrusted input, access to sensitive systems or private data, and the power to change state or communicate externally ([Meta](https://ai.meta.com/blog/practical-ai-agent-security/)). It builds on Simon Willison's "lethal trifecta" ([Willison](https://simonwillison.net/2025/Nov/2/new-prompt-injection-papers/)). OWASP's Top 10 for LLM applications lists *Excessive Agency* and *Sensitive Information Disclosure*, both mitigated by least privilege and minimal tools ([OWASP LLM06](https://genai.owasp.org/llmrisk/llm06:2025-excessive-agency/)).
- **Stripe**: its "Minions" agents produce **over 1,300 merged pull requests a week**, with no human-written code but all human-reviewed. They run in isolated devboxes walled off from production and the internet, which is what lets them work without per-action permission checks ([Stripe](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2), [InfoQ](https://www.infoq.com/news/2026/03/stripe-autonomous-coding-agents/)).
- **Anthropic**: sandboxing Claude Code with OS-level boundaries **reduced permission prompts by 84%** in internal use, because hard limits make most per-action approvals unnecessary and approval fatigue is itself a risk ([Anthropic](https://www.anthropic.com/news/claude-code-sandboxing), [engineering post](https://www.anthropic.com/engineering/claude-code-sandboxing)).
- **What we took from it**: hard stops where the agent can't reach them (system credentials, runtime rules, repository settings), each reviewed by a person. Agents get no sensitive data, so a leak or an injected instruction has little to work with. As at Stripe, human review of every change stays.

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
