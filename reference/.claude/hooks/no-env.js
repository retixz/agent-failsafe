// Claude Code PreToolUse hook for Bash: refuses shell commands that name a secrets file (`cat .env`, `grep x .env.local`,
// `cat .dev.vars`) or search recursively in a way that reads ignored files (`grep -r x .`, `rg -uu x`,
// `git grep --no-index x`). `Read(./**/.env)` in settings.json covers Claude's file tools, Grep included, not the shell.
// `*.example` files stay allowed. Add your stack's own secrets files to SECRET_FILES, to the Read deny rules in
// settings.json and to the Harness check's "No secrets file committed" step.
// shortcut: a pattern check, so a command can still reach .env indirectly (`find . -exec cat {} +`, a script the agent
// writes); limited credentials (guide, principle 7, layer 1) are what hold. Self-test: `node .claude/hooks/no-env.js --self-test`.

// .env and its variants (.env.local, .env.production); .dev.vars is Wrangler's. Others: secrets.toml, local.settings.json
const SECRET_FILES = ['.env', '.dev.vars'];
const NAMED = new RegExp(`(^|[\\s'"=/<>|;&(])(${SECRET_FILES.map(f => f.replace(/\./g, '\\.')).join('|')})(?![\\w-])(?!\\.example\\b)`);

/**
 * Whether a shell command names a secrets file (one of SECRET_FILES or a variant of it) other than an `.example` one.
 * @param {string} cmd the command
 * @returns {boolean}
 */
const namesEnv = cmd => NAMED.test(cmd || '');

/**
 * Whether a shell command runs a recursive search that reads gitignored files, and so `.env`. `rg` and `git grep`
 * skip ignored files by default, so they stay allowed unless told to include them.
 * @param {string} cmd the command
 * @returns {boolean}
 */
const searchesIgnored = cmd =>
  (cmd || '').split(/[|;&]+/).some(segment => {
    const words = segment.trim().split(/\s+/);
    const at = words.findIndex(w => /^[ef]?grep$|^rg$/.test(w));
    if (at < 0) return false;
    const opts = words.slice(at + 1);
    if (words[at - 1] === 'git') return opts.some(w => /^--(no-index|no-exclude-standard)$/.test(w));
    if (words[at] === 'rg') return opts.some(w => /^-[a-zA-Z]*u|^--no-ignore/.test(w));
    return opts.some(w => /^-[a-zA-Z]*[rR]|^--(recursive|dereference-recursive|directories=recurse)$/.test(w)) ||
      opts.join(' ').includes('-d recurse');
  });

if (process.argv[2] === '--self-test') {
  const assert = require('assert');
  for (const c of ['cat .env', 'grep KEY ./.env.local', 'source .env && x', 'less "$PWD/.env"', 'cp .env /tmp/x', 'wc -c < .env', 'cat .dev.vars', 'cat .dev.vars.prod']) assert(namesEnv(c), c);
  for (const c of ['cat .env.example', 'node tools/agent/env.js', 'ls .envrc-docs', 'echo my.environment', 'cat .dev.vars.example',
    'cat dev.vars']) assert(!namesEnv(c), c);
  for (const c of ['grep -r DEV_VAULT_TOKEN .', 'grep -rn KEY src', 'grep -R KEY', 'egrep -ri key .', 'grep --recursive KEY .',
    'grep -d recurse KEY .', 'cd app && grep -rl KEY .', 'rg -uu KEY', 'rg --no-ignore KEY', 'git grep --no-index KEY'])
    assert(searchesIgnored(c), c);
  for (const c of ['grep KEY src/a.js', 'grep -n -i KEY README.md', 'rg KEY', 'rg --hidden -n KEY', 'git grep -n KEY',
    'ls -R src', 'git log --grep fix', 'npm run grep-docs'])
    assert(!searchesIgnored(c), c);
  // the real stdin path: a refused command, an allowed one, and input the hook can't read, which must refuse too
  const { spawnSync } = require('child_process');
  const run = input => spawnSync(process.execPath, [__filename], { input, encoding: 'utf8' }).status;
  assert.strictEqual(run(JSON.stringify({ tool_input: { command: "cat .env" } })), 2, 'stdin: refused');
  assert.strictEqual(run(JSON.stringify({ tool_input: { command: "git status" } })), 0, 'stdin: allowed');
  assert.strictEqual(run('not json'), 2, 'stdin: unreadable input fails closed');
  assert.strictEqual(run(JSON.stringify({ tool_input: { command: 42 } })), 2, 'stdin: odd input fails closed');
  console.log('self-test OK');
} else {
  let input = '';
  process.stdin.on('data', d => (input += d)).on('end', () => {
    try {
      const cmd = (JSON.parse(input || '{}').tool_input || {}).command;
      if (namesEnv(cmd)) {
        process.stderr.write('Blocked: this command names a secrets file. Agents never read .env; the tools in tools/agent read it and mask their output. If the name is only in text (a commit message, a PR body), write the text to a file and pass it with -F or --body-file.\n');
        process.exit(2);
      }
      if (searchesIgnored(cmd)) {
        process.stderr.write('Blocked: this search would read gitignored files, .env included. Use `rg` or `git grep` without flags that include ignored files, or the Grep tool.\n');
        process.exit(2);
      }
    } catch (e) {
      // a crashed hook exits 1, which Claude Code treats as "go ahead": refuse instead
      process.stderr.write(`Blocked: the hook could not check this command (${e.message}), so it is refused.\n`);
      process.exit(2);
    }
  });
}
