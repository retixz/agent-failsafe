# Why we work this way

Every rule in `AGENTS.md` answers a problem that comes up when several developers, each with their own coding agent, work on one codebase. Per rule: the problem, what was rejected, what it costs. Keep a rule only if your project has its problem.

## The six ideas behind everything

1. **The repository is the only memory.** What lives only in a chat, an agent's private memory or a developer's head is lost to the team and to the next agent session.
2. **One set of rules for the team.** Everyone's Claude Code reads the same `AGENTS.md`, reviewed like code.
3. **Agents read, people change environments.** Agents gather evidence and propose; deploys and writes go through a person, one action at a time.
4. **No sensitive data by default.** Production is debugged from its logs; vaults are known by key name only; dev and test data is shown only as far as a reviewed policy allows.
5. **Current truth and history live apart.** `docs/` says what is true now; the issue holds the journey; an ADR holds why; `releases/` holds what another environment needs; `support/` holds how to run it.
6. **Never trust the AI for safety.** Rules ask; the harness enforces. Every danger has a hard stop the agent can't change on its own, an agent may build it, and a person reviews it before it counts.

---

## Agents

### One agent, its rules in `AGENTS.md`

**Rule.** The team uses Claude Code. All rules in `AGENTS.md`, imported by `CLAUDE.md` (`@AGENTS.md`); shared skills in `.claude/skills/`. ADR 0002.

**Problem.** Rules kept in each developer's head or personal config reach nobody else. Configuring several agents means several sets of secret and memory settings to keep right, for agents nobody uses.

**Rejected.** Adapters for every agent now (settings to maintain for no one). Rules straight in `CLAUDE.md` (`AGENTS.md` is what most other agents read, so a second agent later needs no move).

**Cost.** Teammates who want another agent need its adapter and settings first, and an ADR.

### Agent memory off; knowledge in the repository

**Rule.** Claude Code's auto memory is off for the repository. A fact worth remembering goes into `AGENTS.md` or `docs/` in a reviewed change.

**Problem.** Team rules end up in one developer's agent memory ("release notes list every step", "use the platform's defaults first"). Colleagues' agents don't know them, nobody reviews them, and a wrong one is never corrected.

**Rejected.** Memory on with periodic exports (drifts, never reviewed). Memory for personal preferences only (agents don't keep that line).

**Cost.** An agent relearns each session what isn't written down. That is the push to write it down.

### Use what exists first

**Rule.** The framework's standard features, the project's helpers and installed dependencies before custom code; custom only when the issue or an ADR says so.

**Problem.** Agents reach for code. Custom code is what breaks on upgrades and what the next person has to learn.

### Never assume a version; check the docs before assuming an API

**Problem.** Training data mixes versions, and agents invent plausible APIs, most of all for niche platforms and docs behind a login. Reading the version and the docs first turns a confident guess into a checked fact.

### Comments: a docblock per function, few others

**Problem.** Agents write narrating comments that go stale. A docblock gives the next reader the function's contract without reading its body.

### Outside skills, prompts and MCP servers are reviewed first

**Problem.** An agent picks a skill by its description, not its risks. Templates ship skills that point at other projects' environments, hold passwords in plain text, change production settings or print access tokens.

---

## Work

### Every piece of work is an issue in the git host

**Rule.** Tasks, bugs, refactors and incidents are issues, created from a template before implementing. The body is the current truth, comments are progress and handoffs, the assignee owns it.

**Problem.** Notes kept per developer, or in a chat, can't be seen or continued. The git host's issues are reachable by every agent through one CLI, link to PRs and commits, and notify people.

**Rejected.** A separate tracker (one more place to sync and to log in to). Task files in the repo (no assignee, status or notifications; numbering conflicts between branches). Private notes.

### Templates: Goal, Findings, Plan, Changes, Test, Done when

**Problem.** Without them the agent writes code first. With them it writes what it found and plans, so the developer reviews a plan, which is cheap, instead of a diff. "Done when" names the docs, releases and ADR, so they aren't forgotten.

### Search before creating; touch only your developer's issues

**Problem.** Every teammate's agent can create and edit issues. Without a search they open the same work twice; without the assignee filter they close or relabel a colleague's issue because it looks done.

### Checkpoint and handoff

**Rule.** At the end of a task or when leaving, the checkpoint skill writes the state into the issue, `docs/`, ADRs, `releases/` and `support/`, and mid-task adds a Handoff: State, Next steps with commands, Open questions, Gotchas, Resume with. It commits and pushes only to the issue's branch; it never merges or deploys.

**Problem.** Context windows fill, sessions compact, people go on leave. Without a handoff the reasons and the dead ends stay in the chat and the next session repeats them. The test: someone without the conversation continues from the issue alone.

### A backlog issue for side findings

**Problem.** Agents notice a lot. Acting on it is scope creep; dropping it loses it. One line (file:line, evidence) in one issue costs nothing.

### No time estimates in issues

**Problem.** An agent's estimate is invented, and once written it is quoted as a commitment.

### Branches carry the issue number, deleted after merge

**Problem.** The number tells a person and an agent which issue a branch is for. Stale branches confuse whoever lists them; the merge keeps the history.

---

## Knowledge

### `docs/` holds the current truth only

**Rule.** Edited in place in the same change; no status, plans, test logs or dates of work; unverified facts marked. The system's behaviour (`docs/system/`) apart from platforms' and vendors' (`docs/platform/`, with the version verified on).

**Problem.** Agents read docs as fact: a plan or a status line left there becomes false and gets acted on. Kept current, it is the first thing an agent reads instead of rediscovering the flow from code. Platform behaviour, verified once with its version, is reused everywhere and survives into the next project.

### ADRs for choices between real alternatives

**Problem.** Without the rejected alternatives on record, every new teammate and every new agent session proposes them again. The ADR ends that conversation with one link. Only for real choices, not every change.

### Release notes list every step a new environment needs

**Problem.** Test environments receive manual steps by hand over months; production starts empty. Notes that only say what is new for the test environment leave production missing steps nobody remembers.

### Support: runbooks, queries, per-issue scripts; incidents as issues

**Rule.** `support/runbooks/` (symptom → checks → fix → escalation), `support/queries/` (diagnostic queries with an index), `support/issues/<n>-<short>/` (scripts and data for one issue). Incidents are issues from their own template; the lesson goes into the runbook of the symptom.

**Problem.** The second time an incident happens, the knowledge of the first is in someone's chat history. An agent with a runbook and a query library diagnoses in minutes; without them it starts from zero. Keeping the postmortem in the issue and the lesson in the runbook keeps history and current truth apart.

### All of it in the same change, checked by the PR template

**Problem.** Docs updated "later" never are. The checklist puts it in front of the reviewer.

---

## Environments and safety

### A harness, not trust

**Rule.** Nothing dangerous depends on an agent following a rule. Each danger has a hard stop whose enforced copy the agent can't change: in the systems (credentials, roles, policies, and an agent token for the git host limited to the daily work), in where the agent runs (an isolated environment, if the team uses one) or in the repository (rulesets, code owners, a required `Harness` check). The agent's own settings, hooks and tools are guards on top, for accidents. Agents may build stops; each has a test that proves it blocks, and a harness owner reviews it before it counts. `harness.md` lists every stop and who reviewed it. ADR 0004.

**Problem.** A rule is a request: an agent can misread it, lose it in a long session, or be steered by text it reads in a log, an issue or a web page. Masking in a tool can be bypassed by a script the agent writes itself, and a permission rule by a command written another way. An agent working with its developer's admin login could change the very rulesets review depends on, outside any PR. And an agent building its own safety measure can put the same blind spot into the measure and into its test, so the review has to be a person's.

**Rejected.** Rules only (requests, not guarantees). Tool-side masking only (bypassable). Agent settings as hard stops (the agent can edit them). The developer's own login for the agent (accountability stays with the developer anyway; the admin rights are what it mustn't have). Keeping agents away from safety code altogether (slower, and the review is what makes it safe, not who typed it).

**Cost.** Harness changes wait for a named reviewer. System-side stops need the systems' owners. Each developer keeps a second, limited token and renews it.

### Agents don't change environments

**Rule.** No deploys, no writes to databases, configuration or queues. A write call, a pipeline run, a change in a shared tool: only with the developer's OK for that one action.

**Problem.** Environments carry other people's work, and an agent's change is hard to attribute and undo. A person on every change keeps accountability with someone who knows the context. A standing OK turns into an agent doing things nobody remembers approving.

**Cost.** A slower loop; tests and a local run harness give most of the speed back.

### Read-only tools built for agents, decided per project

**Rule.** Agents reach environments through `tools/agent/`: read-only by construction, secrets masked, the environment explicit with no fallback. Which tools: `docs/guides/agent-tools.md`.

**Problem.** Without evidence an agent gives a plausible wrong answer. A raw client (a SQL shell, curl with a token) puts secrets in the context and gives write access. Silently reading the wrong environment is the worst possible bug, hence no fallback.

### Secrets never reach the agent

**Rule.** Secrets outside the repository (`.env` gitignored, or a password manager), denied to agents' file tools and, for Claude Code, to its shell, read only by the tools, masked in everything they print. Never work around the mask.

**Problem.** Anything in an agent's context can end up in an issue, a commit, a log or a model provider's request. A file deny rule doesn't cover the shell, and terminal commands can read anything, so several layers matter more than any single setting.

### Customer data and secret values: read-only is not enough

**Rule.** By default agents have no access to sensitive data. Production is debugged from its logs only. Vaults show key names, never values, on every environment: enough to tell the developer which key to check. Dev and test hold synthetic data, read through tools that show only fields classified as public in `data-policy.json`, pseudonymise personal ones and hide everything else. A secret or personal data in a log is a bug in the code, reported and fixed there; a shallow mask on all output catches the common shapes until it is. Details: `agent-tools.md`.

**Problem.** Read-only access stops an agent from changing anything, but not from printing a vault secret or a customer's record, and what is printed has already left: it is in the model provider's request and maybe in an issue. Masking by pattern can't fix this alone: it only knows what someone thought of, and a column named `notes` holds whatever people typed into it. Hiding by default turns "a new column leaks until someone notices" into "a new column is hidden until someone classifies it".

**Rejected.** Read access to vault values "to debug configuration" (the agent only needs to know which key is involved; the developer looks at the value). Production database access "for hard bugs" (better logs fix the next bug too; access only widens the leak). Treating a log leak as the workflow's problem and masking harder (the code that logs it is the bug; the mask is a net). Masking by pattern alone (a denylist always lags). Giving agents a production copy in dev "because it is only dev" (it is still customer data, now in more places). Trusting the agent not to print it (it can't know what it hasn't seen).

**Cost.** A policy file to keep current, and an agent that sometimes has to ask for a field to be classified. Pseudonyms make some debugging slower: equal values still compare equal, but you can't read them.

### Pipelines: run only with OK; dangerous ones disabled, and why written down

**Problem.** Template pipelines can redeploy everything or replace branch protection on a push. Disabled without a reason, someone "fixes" them by enabling them again.
