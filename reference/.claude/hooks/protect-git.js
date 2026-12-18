// Claude Code PreToolUse hook for Bash: refuses shell commands that touch git's own configuration and hooks
// (`.git/hooks`, `.git/config`, `git config` writes, `git remote add`), delete or force-push a remote branch, or put
// `gh -R` before the subcommand. A hook planted in .git runs on the developer's next commit, on the host too when the
// repository is mounted into a container, outside every sandbox; a changed remote sends the code elsewhere; deleting a
// PR's head branch closes the PR (an agent did it twice in the field test, despite a written rule). Permission rules
// match the start of a command, so `git -C <dir> push --force` and `gh -R <repo> pr merge` slip past them: this hook
// reads past `-C` itself, and asks for `-R` after the subcommand, where the rules see it. `Edit(./.git/**)` in
// settings.json covers Claude's file tools, not the shell.
// shortcut: a pattern check, so a script the agent writes can still reach .git; check-credentials.js reports installed
// hooks on each attach. Self-test: `node .claude/hooks/protect-git.js --self-test`.

const READS = /^(--get|--get-all|--get-regexp|--get-urlmatch|--list|-l|get|list)$/;
const FORCE_OR_DELETE = /^(--force|--force-with-lease(=.*)?|--force-if-includes|--delete|-(?!-)\w*[fd]\w*)$/;

/**
 * Why a shell command is refused, or null when it may run.
 * @param {string} cmd the command
 * @returns {string|null}
 */
function refusal(cmd) {
  if (/(^|[\s'"=/<>|;&(])\.git\/(hooks|config|info)\b/.test(cmd || '')) return "it names git's hooks or configuration in .git";
  for (const segment of (cmd || '').split(/[|;&]+/)) {
    const words = segment.trim().split(/\s+/);
    if (words.includes('gh') && /^(-R|--repo)(=|$)/.test(words[words.indexOf('gh') + 1] || '')) {
      return 'it puts -R before the subcommand, where the permission rules can\'t see the command: write it as `gh pr view 1 -R owner/repo`';
    }
    const at = words.indexOf('git');
    if (at < 0) continue;
    let i = at + 1;
    while (i < words.length && words[i].startsWith('-')) i += /^-[Cc]$/.test(words[i]) ? 2 : 1;
    const [sub, ...args] = words.slice(i);
    if (sub === 'config' && !args.some(a => READS.test(a))) return 'it changes git configuration';
    if (sub === 'remote' && /^(add|set-url|rename|rm|remove|set-head|set-branches)$/.test(args[0] || '')) return 'it changes where the code is pushed';
    if (sub === 'push' && args.some(a => FORCE_OR_DELETE.test(a) || /^\+|^:./.test(a))) return 'it deletes or rewrites a remote branch, which closes its PR or loses commits';
  }
  return null;
}

if (process.argv[2] === '--self-test') {
  const assert = require('assert');
  for (const c of ['echo x > .git/hooks/pre-commit', 'cp evil .git/hooks/post-checkout', 'chmod +x ./.git/hooks/pre-push',
    'cat .git/config', 'sed -i s/a/b/ .git/config', 'echo x >> .git/info/attributes', 'git config core.hooksPath /tmp/h',
    'git config --global core.fsmonitor "sh x"', 'git -C . config alias.co "!sh x"', 'git config set user.name x',
    'git remote add exfil https://x', 'git remote set-url origin https://x', 'cd a && git config --local x.y z',
    'git push origin --delete feature/1-x', 'git -C /repo push origin --delete feature/1-x', 'git push -d origin x',
    'git push origin :feature/1-x', 'rtk git push -q origin --delete x', 'cd r && git push origin --delete x',
    'git -C . push --force origin main', 'git push -f origin x', 'git push -uf origin x', 'git push --force-with-lease=x:y origin x',
    'git push origin +main', 'gh -R o/r pr merge 1', 'gh --repo o/r pr merge 1', 'gh --repo=o/r secret list'])
    assert(refusal(c), c);
  for (const c of ['git status', 'git commit -m "fix .gitignore"', 'git config --get user.email', 'git config -l',
    'git config list', 'git -C sub config --get-regexp remote', 'git remote -v', 'git remote show origin', 'cat .gitignore',
    'ls .github/workflows', 'git log --stat', 'git push origin feature/1-x', 'git push -q -u origin feature/1-x',
    'git push origin HEAD:refs/heads/feature/1-x', 'git push --dry-run origin main', 'git branch -D feature/1-x',
    'git -C /repo push -u origin feature/1-x', 'gh pr view 1 -R o/r', 'gh issue list --repo o/r', 'git commit -m "push -f is refused"'])
    assert(!refusal(c), c);
  // the real stdin path: a refused command, an allowed one, and input the hook can't read, which must refuse too
  const { spawnSync } = require('child_process');
  const run = input => spawnSync(process.execPath, [__filename], { input, encoding: 'utf8' }).status;
  assert.strictEqual(run(JSON.stringify({ tool_input: { command: 'git config core.hooksPath /tmp' } })), 2, 'stdin: refused');
  assert.strictEqual(run(JSON.stringify({ tool_input: { command: 'git push origin feature/1-x' } })), 0, 'stdin: allowed');
  assert.strictEqual(run('not json'), 2, 'stdin: unreadable input fails closed');
  assert.strictEqual(run(JSON.stringify({ tool_input: { command: 42 } })), 2, 'stdin: odd input fails closed');
  console.log('self-test OK');
} else {
  let input = '';
  process.stdin.on('data', d => (input += d)).on('end', () => {
    try {
      const why = refusal((JSON.parse(input || '{}').tool_input || {}).command);
      if (why) {
        process.stderr.write(`Blocked: ${why}. Git hooks, git configuration, remotes and remote branches are changed by the developer, not the agent (GitHub deletes a merged PR's branch): say what you need and why.\n`);
        process.exit(2);
      }
    } catch (e) {
      // a crashed hook exits 1, which Claude Code treats as "go ahead": refuse instead
      process.stderr.write(`Blocked: the hook could not check this command (${e.message}), so it is refused.\n`);
      process.exit(2);
    }
  });
}
