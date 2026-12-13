---
name: Bug
about: Something does not work as it should.
labels: bug
---

## Symptom

Where it shows (environment, screen, endpoint), since when, as reported.

## Evidence

Log lines, record ids, queries (through `tools/agent/`). Never paste secrets or personal data.

## Root cause

## Fix

- [ ] Step

## Changes

| Item | File | Committed | Deployed to |
|---|---|---|---|

## Test

Reproduced (a failing test, a local run or an environment) before the fix, passing after it.

## Done when

- [ ] Fixed on {{FIRST_ENV}}, with a test that would have caught it where one fits
- [ ] `docs/` updated (or: no flow change)
- [ ] `releases/<version>.md` lists the fix and its manual steps (or: nothing to release by hand)
- [ ] A runbook in `support/runbooks/` if this can happen again in operation
