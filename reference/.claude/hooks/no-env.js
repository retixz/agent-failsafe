// Claude Code PreToolUse hook for Bash: refuses shell commands that name a secrets file (`cat .env`, `grep x .env.local`).
// `Read(./.env)` in settings.json only covers Claude's file tools, not the shell. .env.example stays allowed.
// shortcut: catches commands that name the file, not ones that reach it indirectly (`grep -r x .`); the masking in
// tools/agent and the rule in AGENTS.md cover the rest. Self-test: `node .claude/hooks/no-env.js --self-test`.

/**
 * Whether a shell command names a secrets file other than .env.example.
 * @param {string} cmd the command
 * @returns {boolean}
 */
const namesEnv = cmd => /(^|[\s'"=/<>|;&(])\.env(?![\w-])(?!\.example\b)/.test(cmd || '');

if (process.argv[2] === '--self-test') {
  const assert = require('assert');
  for (const c of ['cat .env', 'grep KEY ./.env.local', 'source .env && x', 'less "$PWD/.env"', 'cp .env /tmp/x']) assert(namesEnv(c), c);
  for (const c of ['cat .env.example', 'node tools/agent/env.js', 'ls .envrc-docs', 'echo my.environment']) assert(!namesEnv(c), c);
  console.log('self-test OK');
} else {
  let input = '';
  process.stdin.on('data', d => (input += d)).on('end', () => {
    const cmd = (JSON.parse(input || '{}').tool_input || {}).command;
    if (!namesEnv(cmd)) return;
    process.stderr.write('Blocked: this command names a secrets file. Agents never read .env; the tools in tools/agent read it and mask their output.\n');
    process.exit(2);
  });
}
