# The ideas, compared with what a team already has

One section per idea. The `setup` skill asks about the gaps first, by priority, and confirms the ideas already in place in one question. Each has what to look for, what the idea gives and the evidence for it, and three options: **switch** to the workflow's way, a **hybrid** with what the team has, or **keep** theirs. Recommend the option that keeps the benefit for the least change; when a hybrid keeps the same benefits, it wins.

The evidence is in the README ("Evidence"), with its links. Say how strong each piece is. Where there is no study, say the case rests on reasoning.

## 1. Work is tracked where the agent can read and write it

README idea 1; ADR 0001.

**Look for**: issues on the git host (how many, how recent, with bodies, labels, templates, assignees, linked from PRs); another tracker (Jira, Linear, Azure Boards, YouTrack: ticket keys such as `ABC-123` in branches and commits, links in the README or PR template); work kept in a chat, a spreadsheet or nowhere.

**What it gives**: each piece of work has one place that both people and agents can read and update. Findings, the plan and handoffs go there, linked to the branch and the PR, so the next session or teammate starts from what is known.

**Evidence**: DORA 2025 lists *AI-accessible internal data* and *working in small batches* among the capabilities that magnify AI's benefits (survey of nearly 5,000 professionals). No study compares one tracker with another: what matters is that the agent can reach the work, not which product holds it.

**Options**:

- **Switch to the git host's issues**: one CLI the agent already has, issues linked to PRs and commits, no extra login. Best when issues are already used, or there is no real tracker. Costs a migration if another tracker is in use, and planning features (sprints, roadmaps) are weaker.
- **Hybrid: keep the tracker, give the agent a way in**: the tracker stays the plan of record; the agent reads tickets and writes findings and `Handoff` comments through the tracker's CLI or MCP server, with a token limited to the project; ticket keys go in branch names and PR titles. Keeps every benefit if the agent can read and comment. Costs one more credential in the agent's reach, and an MCP server to review (`working-with-agents.md`, "Approved outside skills, prompts and MCP servers").
- **Hybrid: tracker for planning, PR for the engineering notes**: when the agent can't be given tracker access (policy, customer data in tickets). Findings, plan and handoff go in the PR description and comments, with the ticket key. Keeps the handoff; loses the record before a PR exists.
- **Keep work in chats or nowhere**: not recommended: nothing can be continued.

**In the files**: a hybrid tracker drops `.github/ISSUE_TEMPLATE/` (or keeps only what the tracker lacks) and the `backlog` issue (a backlog ticket or label in the tracker instead), puts the tracker's CLI, its key format and how to comment into `AGENTS.md` ("Work tracking"), points the `checkpoint` skill's issue steps at the tracker, and rewrites ADR 0001 with the choice.

## 2. Knowledge lives in the repository; agent memory is off

README idea 1; ADR 0003.

**Look for**: `autoMemoryEnabled` in `.claude/settings.json` (missing means on); `docs/`, ADRs, a wiki or Confluence linked from the README; how fresh the docs are (last commit dates); whether teammates' agents would need knowledge only one person has.

**What it gives**: every teammate's agent reads the same reviewed knowledge, changed through PRs; nothing an agent read in a log or an issue can quietly become a standing instruction.

**Evidence**: memory poisoning is shown, not hypothetical: Cisco's persistent Claude Code memory compromise; MemoryGraft planting fake experiences through documentation; a benchmark with an average attack success rate of 50.46%. DORA 2025: AI-accessible internal data and strong version control practices magnify AI's benefits.

**Options**:

- **Switch: memory off, knowledge in `docs/`**: the default.
- **Hybrid: keep the wiki for people, the repository for what agents need**: a wiki or Confluence stays for audiences outside engineering; what an agent needs to change the code safely (behaviour, platform quirks, decisions) moves to `docs/`, with a link back. If agents also read the wiki through an MCP server, treat it as unreviewed input, like an issue.
- **Keep memory on**: not recommended. No setting makes memory reviewed: anything the agent reads can write to it, and teammates don't share it. Personal preferences belong in the developer's own `~/.claude/CLAUDE.md`, not in project memory.

**In the files**: a hybrid keeps the wiki link in `docs/README.md` and says which kinds of knowledge go where.

## 3. One set of rules for the team, reviewed like code

README idea 2; ADR 0002.

**Look for**: every agent's instruction files (`APPLY.md`, step 1) and who uses which agent; their size; overviews of the codebase versus specific rules; rules that contradict each other.

**What it gives**: the same specific rules for every teammate's agent, changed through review.

**Evidence**: with an `AGENTS.md`, a 28.64% lower median runtime and 16.58% fewer output tokens, with comparable task completion (Lulla et al., 2026: 10 repositories, 124 PRs). Context files don't improve task success and overviews don't help, while specific instructions are followed (Gloaguen et al., 2026). So: short, specific rules.

**Options**:

- **Switch: rules in `AGENTS.md`, `CLAUDE.md` imports it**: the default; a second agent later needs no move.
- **Hybrid: keep the rules in `CLAUDE.md`**: the same benefit when everyone uses Claude Code; only the file name differs. Move to `AGENTS.md` when another agent arrives.
- **Keep per-agent files with different rules**: not recommended: teammates' agents follow different rules.

Whichever is chosen, trim overviews into `docs/system/` and keep specific rules: that is where the evidence is.

## 4. Agents read; people change environments

README idea 3.

**Look for**: CI workflows and their triggers, deploy scripts, who deploys to each environment, commands that write (migrations, seeding, cloud CLIs), what the agent can already run.

**What it gives**: an agent that is wrong, or was misled by what it read, can't change a shared environment by itself.

**Evidence**: Meta's *Agents Rule of Two* and Willison's "lethal trifecta": an agent that reads untrusted input should not also have the power to change state. OWASP LLM06 *Excessive Agency*: least privilege. Industry guidance, not measured outcomes.

**Options**:

- **Switch: every deploy, write and pipeline run needs the developer's OK, one at a time**: the default.
- **Hybrid: agents may deploy to throwaway environments**: preview or per-branch environments with no shared data may be deployed by the agent; shared and production environments still need a person. Keeps the benefit if the throwaway environment holds nothing others use.
- **Keep agents deploying freely**: not recommended outside an isolated environment with nothing sensitive.

## 5. No sensitive data in agents' hands by default

README idea 4; ADR 0005.

**Look for**: where personal data and secrets live, whether dev and test data are real or synthetic, whether the code logs personal data, who may send which data to which model provider.

**What it gives**: a leak or an injected instruction has little to work with, and the organisation's data rules hold whatever the agent does.

**Evidence**: OWASP LLM02 *Sensitive Information Disclosure*; GitGuardian: 6.4% of public repositories with Copilot active leaked a secret, against 4.6% overall (observational vendor data: it shows the risk, not the cause).

**Options**:

- **Switch: logs only for production, key names only for vaults, a hide-by-default policy for dev and test data**: the default.
- **Hybrid: synthetic data is readable in full**: when dev and test data are generated, not copied from production, the field policy can allow them; production stays logs-only.
- **Keep agents reading real data**: only with the organisation's written OK for that data and provider, recorded as an ADR and a reviewed stop.

A project with no data and no environments (a library, a CLI) drops `tools/agent/`, `.env.example` and ADR 0005: say so.

## 6. Current truth and history live apart

README idea 5.

**Look for**: where the team writes down how the system behaves now, decisions (ADRs, or none), release notes and manual steps, runbooks and incident notes, and where handoffs happen today (PRs, chat, nowhere).

**What it gives**: a session or a teammate starts from what is true now, not from a transcript; decisions keep their rejected alternatives, so agents stop proposing them again.

**Evidence**: AWS, Microsoft and the UK government recommend short, append-only ADRs. Google SRE: a playbook prepared ahead gives roughly 3x better mean time to repair; Lowe's went from two hours to 17 minutes after adopting SRE practices.

**Options**:

- **Switch: `docs/` for now, issues for the journey, ADRs, `releases/`, `support/`, and the `checkpoint` skill**: the default.
- **Hybrid: keep the team's places**: existing ADRs, changelogs or runbook tool stay where they are, in their format; the `checkpoint` skill is pointed at them. Same benefit, as long as the agent can read and update them.
- **Keep it as is**: fine for a part that already works; add only what's missing (often the handoff).

Continuous delivery drops `releases/` to a "manual steps" line in the PR template; a library drops `support/`.

## 7. A harness, not trust

README idea 6; ADR 0004; `harness.md`.

**Look for**: CODEOWNERS, rulesets on the protected branches (`gh ruleset list`, `gh ruleset check <branch>`), required checks, the developer's role (`viewerPermission`), whether `gh` uses a fine-grained token, an existing devcontainer or remote machines.

**What it gives**: the stops hold even when the agent is wrong or misled, because the agent can't change their enforced copy; settings and hooks are guards on top.

**Evidence**: Stripe's agents merge over 1,300 PRs a week, all reviewed, running in isolated devboxes that let them work without per-action prompts. Anthropic's sandboxing cut permission prompts by 84% internally. Meta's Rule of Two; OWASP LLM06.

**Options**:

- **Switch: limited agent token, rulesets with code owner review and the `Harness` check, the devcontainer**: the default; most important when the developer is an admin.
- **Hybrid: keep the team's protection, add what's missing**: existing rulesets and CODEOWNERS stay; add the harness files to code owners, the `Harness` check, and the limited token. Without a devcontainer, the agent runs in the developer's session: say that layer 2 is then empty.
- **Keep it as is**: not recommended for admins: their agent holds their rights.
