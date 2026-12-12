// Settings from the shell environment or the repo's .env, for the environment chosen with `--env staging|prod` (default dev):
// DEV_NAME / STAGING_NAME / PROD_NAME. A missing key is an error in the tool, never a fallback to dev.
// Requiring this module also keeps .env out of the console: every value in .env (and every <ENV>_ value in the shell) is
// registered with the mask, and stdout, stderr and uncaught errors are redacted before they are written.
// Self-test: `node tools/agent/env.js`.
const fs = require('fs');
const path = require('path');
const { register, redactText } = require('./redact');

// the project's environments; dev first, the default
const ENVS = ['DEV', 'STAGING', 'PROD'];
const SECRET_KEY = /TOKEN|SECRET|CONNECTION|PASSWORD|PWD|KEY|CREDENTIAL/i;
const FILE = path.join(__dirname, '..', '..', '.env');

/**
 * Makes every write to a stream pass through the mask, so console.log, console.error and util.inspect output are covered.
 * shortcut: a value split across two write() calls is not caught; tools print whole values with console.log/error.
 * @param {NodeJS.WriteStream} stream process.stdout or process.stderr
 */
function redactStream(stream) {
  const write = stream.write.bind(stream);
  stream.write = (chunk, encoding, cb) => {
    if (typeof encoding === 'function') [cb, encoding] = [encoding, undefined];
    const text = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
    return write(redactText(text), 'utf8', cb);
  };
}

/**
 * Prints an uncaught error through the mask and exits 1. Node's own crash report writes to stderr natively, past the mask.
 * @param {unknown} e the error or rejection reason
 */
function crash(e) {
  process.stderr.write(`${(e && e.stack) || e}\n`, () => process.exit(1));
}

/**
 * Parses .env text: `KEY=value` lines, optional `export`, optional matching quotes; other lines are ignored.
 * @param {string} text the file's content
 * @returns {Map<string, string>} values by key
 */
function parse(text) {
  const out = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([\w.-]+)\s*=(.*)$/);
    if (m) out.set(m[1], m[2].trim().replace(/^(["'])(.*)\1$/, '$2'));
  }
  return out;
}

/**
 * Registers a setting's value with the mask; keys named like a secret are masked from 4 characters, others from 8.
 * @param {string} k the key
 * @param {string} v the value
 */
const mask = (k, v) => register(v, SECRET_KEY.test(k) ? 4 : 8);

/**
 * Reads one setting for an environment: the shell environment first (Keychain, `op run`), then `.env`.
 * @param {string} name key without its prefix, e.g. `DB_CONNECTION_STRING`
 * @param {string} e environment prefix, e.g. `STAGING`
 * @returns {string} the value, or '' when it is not set
 */
function envOf(name, e) {
  return process.env[`${e}_${name}`] || FROM_FILE.get(`${e}_${name}`) || '';
}

/**
 * Reads a setting for the environment chosen with `--env`.
 * @param {string} name key without its prefix
 * @returns {string} the value, or '' when it is not set
 */
const env = name => envOf(name, ENV);

redactStream(process.stdout);
redactStream(process.stderr);
process.on('uncaughtException', crash);
process.on('unhandledRejection', crash);

const FROM_FILE = fs.existsSync(FILE) ? parse(fs.readFileSync(FILE, 'utf8')) : new Map();
for (const [k, v] of FROM_FILE) mask(k, v);
for (const [k, v] of Object.entries(process.env)) if (ENVS.some(e => k.startsWith(`${e}_`))) mask(k, v);

// taken out of argv so each tool's positional arguments stay where it expects them
const i = process.argv.indexOf('--env');
const ENV = i >= 0 ? (process.argv.splice(i, 2)[1] || '').toUpperCase() : 'DEV';
if (!ENVS.includes(ENV)) throw new Error(`--env must be one of ${ENVS.join(', ').toLowerCase()} (got "${ENV.toLowerCase()}")`);

module.exports = { ENV, env, envOf };

if (require.main === module) {
  // Runs a throwaway tool that tries every usual way to print .env values, in a temp copy of this folder with its own .env.
  const assert = require('assert');
  const os = require('os');
  const { spawnSync } = require('child_process');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'env-selftest-'));
  const dir = path.join(root, 'tools', 'agent');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['env.js', 'redact.js']) fs.copyFileSync(path.join(__dirname, f), path.join(dir, f));
  const secrets = { DEV_DB_PASSWORD: 'pw42', DEV_URL: 'https://dev.internal.example', STAGING_API_TOKEN: 'tok-staging-123456' };
  fs.writeFileSync(path.join(root, '.env'), `DEV_DB_PASSWORD=pw42\nexport DEV_URL="https://dev.internal.example"\nSTAGING_API_TOKEN='tok-staging-123456'\nDEV_RETRIES=3\n`);
  const tool = `const { env, envOf } = require('./env');
    console.log(env('DB_PASSWORD'), env('URL'));
    console.log({ token: envOf('API_TOKEN', 'STAGING') });
    console.error('failed for ' + env('URL'));
    process.stdout.write(Buffer.from('raw ' + envOf('API_TOKEN', 'STAGING') + '\\n'));
    console.log('retries', env('RETRIES'));
    if (process.argv[2] === 'throw') throw new Error('bad password ' + env('DB_PASSWORD'));
    if (process.argv[2] === 'reject') Promise.reject(new Error('bad url ' + env('URL')));`;
  fs.writeFileSync(path.join(dir, 'tool.js'), tool);
  try {
    for (const mode of ['ok', 'throw', 'reject']) {
      const r = spawnSync(process.execPath, [path.join(dir, 'tool.js'), mode], { encoding: 'utf8', env: { PATH: process.env.PATH } });
      const out = r.stdout + r.stderr;
      for (const [k, v] of Object.entries(secrets)) assert(!out.includes(v), `${mode}: ${k} leaked`);
      assert(out.includes('<masked'), `${mode}: nothing was masked`);
      assert(out.includes('retries 3'), `${mode}: ordinary output lost`);
      assert.strictEqual(r.status, mode === 'ok' ? 0 : 1, `${mode}: exit code ${r.status}`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log('self-test OK');
}
