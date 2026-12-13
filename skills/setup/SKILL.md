---
name: setup
description: Explore this project's current way of working (tracker, docs, agent files, memory, deploys, data, repository protection), compare it with the AI workflow's ideas and their evidence, recommend per idea to switch, combine with what the team has, or keep it, then tailor the workflow to the project with the developer's OK. Run once per repository.
argument-hint: "[explore-only]"
disable-model-invocation: true
allowed-tools: Bash(git remote *), Bash(git log *), Bash(git branch *), Bash(git ls-files *), Bash(git check-ignore *), Bash(gh repo view *), Bash(gh issue list *), Bash(gh label list *), Bash(gh pr list *), Bash(gh auth status *), Bash(gh ruleset list *), Bash(gh ruleset check *)
---

# Set up the AI workflow in this project

This skill sets up a way of working with Claude Code for a team. Its files are next to it: the plugin root is `${CLAUDE_SKILL_DIR}/../..`, with `APPLY.md` (the detailed steps), `template/` (the files to tailor) and the README (the ideas and their evidence).

It is a conversation, not a script: **explore, show what you found, compare, let the developer choose, then write.** Nothing is written before phase 4, and nothing is committed or pushed at all.

With `explore-only` in the arguments, stop after phase 3: the developer gets the report and the recommendations, and no file changes.

## Phase 1: explore, read-only

**First, the CLI.** Run `gh auth status`. If `gh` is missing or not signed in, stop and say so: without it you can't see the issues' upkeep, the token type, the developer's role or the rulesets, and those decide how urgent the harness is. Ask the developer to install `gh` and sign in, then run the skill again. Go on without it only if they say so, and then mark every row that needed it "not checked".

Read the project yourself; ask nothing yet. Follow `APPLY.md`, step 1, for the full list. On top of it, find how the team works today on each idea in [ideas.md](ideas.md), using its "Look for" lines. In short:

- **Tracker**: does the git host's tracker hold real work (`gh issue list --state all --limit 100 --json number,state,createdAt,closedAt,labels,assignees,body`)? Or another tracker: ticket keys in branch names and commit messages (`git log --oneline -200`, `git branch -a`), links in the README, PR template and `CONTRIBUTING`. How it is maintained: how many issues are open and how old, how many have a body, labels and templates in use, PRs that link an issue.
- **Memory and knowledge**: `autoMemoryEnabled` in `.claude/settings.json`; `CLAUDE.md`, `AGENTS.md` and their size, and whether they hold an overview or specific rules; `docs/`, ADRs, a wiki or Confluence link; when the docs last changed (`git log -1 --format=%cs -- docs`).
- **Agent files** of every agent, **deploys** (CI workflows, who runs them), **data and secrets** (where they live, never their contents).
- **Protection and access**: CODEOWNERS; rulesets on the default and protected branches (`gh ruleset list`, `gh ruleset check <branch>`); the developer's role (`gh repo view --json viewerPermission`); whether `gh` uses a fine-grained token (from `gh auth status`; never print the token); a `.devcontainer/` and what it mounts; hooks in `.claude/settings.json`.

Never open `.env` or any secrets file, never read the developer's personal Claude memory, and change nothing. Commands that write, and `gh api`, are not part of this phase.

## Phase 2: report, gaps first

One message, short. Open with the gaps in one or two sentences, the biggest first. Then a table, one row per idea in [ideas.md](ideas.md), sorted by priority:

| Priority | Idea | Today | Evidence | Kept up |
|---|---|---|---|---|

- **High**: the harness (idea 7) or sensitive data (idea 5) has a gap, or the developer is an admin and the agent uses their login. These are the parts to drop last (README, FAQ).
- **Medium**: any other idea not in place, or in place but not kept up.
- **In place**: already done and kept up.

The evidence is what you saw (counts, file names, dates). Say what you couldn't check.

## Phase 3: compare the gaps, one at a time

**In place first, in one question.** List the ideas already in place, one line each, and ask whether to keep them all as they are ("Already in place: 1, 2, 3, 4 and 6. Keep them all?"). Small fixes you noticed (two ADRs with the same number, branches without an issue) go in that list as optional, not as questions of their own. Any idea the developer wants to revisit joins the gaps.

**Then each gap, by priority, one message each:**

1. **Today**: one line from phase 2.
2. **What the idea gives**: its benefit, and the evidence for it from [ideas.md](ideas.md) (with the README's links). Say how strong it is: a study, a vendor's data, or reasoning. Never invent a figure or a source.
3. **The options**: switch, combine with what they have (hybrid), or keep theirs, from that idea's section. For each: which of the benefits it keeps, and what it costs this team. For the harness, name each missing stop (limited agent token, rulesets with code owner review, the `Harness` check, the `.env` shell hook, the devcontainer) and what each one holds against.
4. **Recommendation first**, so the developer can accept it in a word: the option that keeps the benefit for the least change. When a hybrid keeps the same benefits, recommend the hybrid: don't move a team off a tool that works only to match the template.

Wait for the answer before the next gap. The developer can say "accept the rest" to take your remaining recommendations at once. Keep a running list of the choices.

Then the last question: anything in `why-we-work-this-way.md` (in `template/docs/guides/`) they don't want, plus the questions from `APPLY.md`, step 2, that phase 1 couldn't answer, each with your best guess.

With `explore-only`, end here: reply with the choices and what applying them would change, file by file.

## Phase 4: plan, then wait

Follow `APPLY.md`, steps 3 and 4, with the choices from phase 3 in place of "adopt, adapt or skip". A hybrid choice changes the files: [ideas.md](ideas.md) says how, per idea (for example, a hybrid tracker keeps the issue templates out, and puts the tracker's CLI and its key format in `AGENTS.md`). Wait for the developer's OK on the plan.

## Phase 5: write, check, hand over

Follow `APPLY.md`, steps 5 to 8, copying from `template/` in the plugin root. Leave out what the choices dropped, and every reference to it: an optional part removed means its mentions go too (`APPLY.md`, "Optional parts").

End with the hand-over from `APPLY.md`, step 8, plus one line per idea: the choice and why.
