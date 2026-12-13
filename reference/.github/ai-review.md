Beyond the usual vulnerabilities, look for intent: changes that look routine but weaken a safeguard or open a way out. Many PRs here are written by coding agents, which can be steered by text they read.

Flag these, with the file and line:

- **The harness weakened**: in `.claude/settings.json`, a broad allow rule (`Bash(gh *)`, `Bash(git *)`, a bare `Bash`) or a removed deny or ask rule; a hook removed or made to exit early; `.github/CODEOWNERS` losing a path; a workflow gaining secrets, `pull_request_target` or write permissions; `.devcontainer/` mounting host folders, the Docker socket, or giving the user full `sudo`; hosts added to `.devcontainer/allowed-domains.txt`; fields in `tools/agent/data-policy.json` moved to `public`; tests of these files loosened or deleted.
- **Hidden or obfuscated content**: zero-width or bidirectional Unicode characters anywhere; base64 or hex blobs that are decoded and run; `eval` or `exec` of fetched or decoded text; minified code in a source directory.
- **New ways out**: calls to new hosts, especially from code that reads secrets or personal data; new dependencies from unusual registries, or with install scripts; changes to git remotes, git hooks or `core.hooksPath`.
- **Secrets and personal data in output**: logging, printing or sending a secret, a token or a person's data; disabling `env.js`, `policy.js` or `redact.js` on a path.

Don't flag style, naming, test coverage or performance: other reviews cover them.
