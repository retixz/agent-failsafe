// Claude Code Stop hook: before the agent hands work back, runs the project's checks if files changed or the agent
// committed since the session started (`--session-start`, a SessionStart hook, records HEAD). When they fail,
// the agent gets the failure and keeps working; after two failed fixes in a row it stops and the developer is told
// (guide, principle 4: a check that runs, not a request in AGENTS.md). Spotify gates its agent's PRs the same way;
// Stripe hands a branch back to a person after two CI rounds. Nothing runs until COMMAND is filled in.
// Self-test: `node .claude/hooks/verify.js --self-test`.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const COMMAND = "{{VERIFY_COMMAND: the project's lint and test command, e.g. npm run lint && npm test}}";
const MAX_FIXES = 2;

/**
 * What to do after the checks ran.
 * @param {number} failedBefore failed runs earlier in this stop sequence
 * @param {boolean} passed whether the checks passed now
 * @returns {'pass'|'retry'|'handback'}
 */
const decide = (failedBefore, passed) => (passed ? 'pass' : failedBefore < MAX_FIXES ? 'retry' : 'handback');

/**
 * Whether there is work to check: uncommitted changes, or commits since the checks last passed in this session. With
 * no recorded HEAD (the SessionStart hook is missing), it checks: skipping would let committed work through unchecked.
 * @param {boolean} dirty whether `git status --porcelain` lists anything
 * @param {string} head the current HEAD
 * @param {string|null} baseline HEAD at session start or at the last pass, null when none was recorded
 * @returns {boolean}
 */
const hasWork = (dirty, head, baseline) => dirty || baseline === null || head !== baseline;

/**
 * The last lines of a command's output, enough to see the failure without filling the agent's context.
 * @param {string} text the output
 * @param {number} lines how many lines to keep
 * @returns {string}
 */
const tail = (text, lines = 60) => text.trimEnd().split('\n').slice(-lines).join('\n');

if (process.argv[2] === '--self-test') {
  const assert = require('assert');
  assert.strictEqual(decide(0, true), 'pass');
  assert.strictEqual(decide(2, true), 'pass');
  assert.strictEqual(decide(0, false), 'retry');
  assert.strictEqual(decide(1, false), 'retry');
  assert.strictEqual(decide(2, false), 'handback');
  assert.strictEqual(tail('a\nb\nc\n', 2), 'b\nc');
  assert.strictEqual(hasWork(true, 'a', 'a'), true, 'uncommitted changes');
  assert.strictEqual(hasWork(false, 'b', 'a'), true, 'committed since the session started');
  assert.strictEqual(hasWork(false, 'a', null), true, 'no recorded HEAD');
  assert.strictEqual(hasWork(false, 'a', 'a'), false, 'nothing new');
  console.log('self-test OK');
} else {
  let input = '';
  process.stdin.on('data', d => (input += d)).on('end', () => {
    const { session_id: session = 'default', stop_hook_active: continuing } = JSON.parse(input || '{}');
    const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const counter = path.join(os.tmpdir(), `claude-verify-${String(session).replace(/[^\w-]/g, '')}`);
    const headFile = `${counter}.head`;
    const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).stdout.trim();
    if (process.argv[2] === '--session-start') return fs.writeFileSync(headFile, head);
    if (COMMAND.startsWith('{{')) return;
    const dirty = !!spawnSync('git', ['status', '--porcelain'], { cwd: dir, encoding: 'utf8' }).stdout.trim();
    if (!hasWork(dirty, head, fs.existsSync(headFile) ? fs.readFileSync(headFile, 'utf8') : null)) return;

    const failedBefore = continuing && fs.existsSync(counter) ? Number(fs.readFileSync(counter, 'utf8')) || 0 : 0;
    const run = spawnSync(COMMAND, { cwd: dir, shell: true, encoding: 'utf8', timeout: 14 * 60 * 1000 });
    const passed = run.status === 0;
    const action = decide(failedBefore, passed);

    if (action === 'retry') {
      fs.writeFileSync(counter, String(failedBefore + 1));
      process.stderr.write(`The project's checks fail (\`${COMMAND}\`). Fix the cause, not the test, then finish:\n${tail(`${run.stdout || ''}${run.stderr || ''}`) || run.error?.message || ''}\n`);
      process.exit(2);
    }
    fs.rmSync(counter, { force: true });
    if (action === 'pass') fs.writeFileSync(headFile, head);
    if (action === 'handback') {
      console.log(JSON.stringify({ systemMessage: `The project's checks still fail after ${MAX_FIXES} fixes: the agent stopped. Read its last message, then decide how to go on.` }));
    }
  });
}
