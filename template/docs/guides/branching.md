# Branching

## Always

- One issue, one branch: `feature/<issue>-<short>`, `bugfix/<issue>-<short>`, `hotfix/<issue>-<short>`. The number links the branch to its issue for people and agents (the checkpoint finds the issue from it).
- A PR per branch, with `Fixes #<issue>` and the checklist filled. {{APPROVALS: e.g. 1 approval}}; {{MERGE_STYLE: e.g. merge commit, squash}}.
- Delete the branch, locally and on the remote, once it is merged.
- Agents don't merge, push to protected branches, or force-push.

## Release flow

{{RELEASE_FLOW: describe the one the team uses. Two common shapes:}}

**Continuous delivery**: `main` is always deployable; a merge to `main` deploys to {{FIRST_ENV}}, and promotion to the next environments is {{a pipeline approval / a tag}}. `releases/<version>.md` holds only what a deploy can't do by itself (manual steps, configuration, data), per tag.

**Release branches**: issues merge into `dev`; `release/<version>` is cut from `dev`, deployed to the test environments, then merged into `main` for production; `main` is merged back into `dev`. Fixes found during a release go to the release branch. Hotfixes branch from `main`. Tags record what is where (`<env>-v<version>-<yyyymmdd>`).

## Things to watch

- Long-lived branches conflict. Keep issues small.
- An environment that holds several unreleased issues is not what production will get: check what you are testing against.
