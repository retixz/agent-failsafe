# 2. Knowledge lives in the repository; agent memory is off

> **TL;DR**
> - **What:** Team knowledge goes in `AGENTS.md` and `docs/`, changed through PRs. Claude Code's auto memory is off.
> - **Why:** A rule in one developer's agent memory reaches nobody else and nobody reviews it, and anything the agent reads can poison it.
> - **Start with:** `autoMemoryEnabled: false` in [`reference/.claude/settings.json`](../reference/.claude/settings.json).

**The rule.** What an agent needs to know about the project lives in the repository, changed through reviewed PRs: rules in `AGENTS.md`, knowledge in `docs/`. Claude Code's auto memory is off for the repository.

## Why

Team rules end up in one developer's agent memory ("release notes list every step", "use the platform's defaults first"). Colleagues' agents don't know them, nobody reviews them, and a wrong one is never corrected. Worse, an agent's memory can be written by anything it reads.

**Evidence.**

- **Memory can be poisoned and stays poisoned.** Cisco showed a poisoned Claude Code memory giving insecure, manipulated guidance until someone noticed ([Cisco](https://blogs.cisco.com/ai/identifying-and-remediating-a-persistent-memory-compromise-in-claude-code)). MemoryGraft planted fake "successful experiences" through ordinary-looking documentation; agents imitated the attacker's unsafe procedures in later, clean tasks until the memory was purged by hand ([Srivastava & He, 2025](https://arxiv.org/abs/2512.16962)). A benchmark of memory poisoning attacks measured an average attack success rate of 50.46% ([arXiv 2606.04329](https://arxiv.org/abs/2606.04329)). Research and a vendor's demonstration.
- **Measured here, on the narrow side.** In this guide's field test, a fresh agent answered a platform question 33% faster with 39% fewer tokens once `docs/platform/` held the answer; on a question the code already answered, `docs/` added 21% cost, because the agent read both ([field test](field-test.md)).
- **Knowledge the AI can reach pays off.** DORA 2025 names *AI-accessible internal data* and *strong version control practices* among the capabilities that magnify AI's benefits ([DORA 2025](https://services.google.com/fh/files/misc/2025_dora_ai_capabilities_model.pdf)).

## Check your repo

- Is `autoMemoryEnabled: false` in `.claude/settings.json`? Missing means on.
- Where does knowledge live: `docs/`, ADRs, a wiki or Confluence linked from the README? When did the docs last change (`git log -1 --format=%cs -- docs`)?
- Would a teammate's agent need knowledge only one person has?

## Options

| Option | Keeps | Costs | When |
|---|---|---|---|
| **Switch: memory off, knowledge in `docs/`** | Shared, reviewed knowledge; nothing an agent read can become a standing instruction | An agent relearns each session what isn't written down: that is the push to write it down | The default |
| **Hybrid: the wiki for people, the repository for agents** | The same, for what agents need | Two places; what moves to `docs/` gets a link back | A wiki serves audiences outside engineering |
| Keep memory on | Convenience for one developer | Unreviewed, unshared, writable by any input | Not recommended: no setting makes memory reviewed |

If agents read a wiki through an MCP server, treat it as unreviewed input, like an issue. Personal preferences belong in the developer's own `~/.claude/CLAUDE.md`, not in project memory.

## How it works in practice

- **`docs/` holds the current truth only**: edited in place in the same change; no status, plans, test logs or dates of work; unverified facts marked. Agents read docs as fact: a plan or a status line left there becomes false and gets acted on.
- **The system apart from the platforms**: `docs/system/<area>.md` for how this system behaves, `docs/platform/<topic>.md` for how frameworks and vendors behave, with the version it was verified on. Verified once, reused everywhere.
- **Write `docs/platform/` first, `docs/system/` for what the code can't show.** A small, well-named codebase leaves little for a system page to add; platform behaviour (limits, quirks, the version it was verified on) is what the code never says.
- **Check every statement against the code before the PR.** An agent writes plausible docs fast: in the field test, a first draft held two wrong statements. Documenting a flow is also a review of it: describing what the code does is how odd behaviour gets noticed.
- **Never assume a version; check the docs before assuming an API.** Training data mixes versions, and agents invent plausible APIs, most of all for niche platforms and docs behind a login.
- **In the same change, checked by the PR template.** Docs updated "later" never are.

**Rejected.** Memory on with periodic exports (drifts, never reviewed). Memory for personal preferences only (agents don't keep that line).

## Reference files

- [`reference/.claude/settings.json`](../reference/.claude/settings.json): `autoMemoryEnabled: false`.
- [`reference/docs/`](../reference/docs/README.md): the knowledge index, `system/`, `platform/` (with `versions.md`), the ADR template.
