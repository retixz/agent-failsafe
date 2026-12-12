// What a tool may show from a dev or test record. Fields are classified in data-policy.json; anything not classified is
// hidden (fail closed). Vault values never reach a tool at all: the agent's vault credential can only list key names. Personal data becomes a pseudonym that stays the same within one run, so rows can still be
// compared and joined without the value reaching the agent. Self-test: `node tools/agent/policy.js`.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { redactText } = require('./redact');

// new every run: a pseudonym can't be reversed, looked up, or matched with one from another run
const KEY = crypto.randomBytes(32);
const FILE = path.join(__dirname, 'data-policy.json');
// most restrictive first: a field matching several classes gets the strictest
const CLASSES = ['secret', 'personal', 'public'];

/**
 * Reads the policy file.
 * @param {string} [file] path of a data-policy.json
 * @returns {{secret?: string[], personal?: string[], public?: string[]}} glob patterns per class
 */
function load(file = FILE) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/**
 * Turns a `*` glob into a case-insensitive regular expression for the whole name.
 * @param {string} p pattern such as `*.email` or `orders.*_id`
 * @returns {RegExp}
 */
const glob = p => new RegExp(`^${p.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`, 'i');

/**
 * Classifies one field.
 * @param {object} policy the loaded policy
 * @param {string} name `<source>.<field>`, e.g. `customers.email`
 * @returns {'secret'|'personal'|'public'|'hidden'} its class; `hidden` when no pattern matches
 */
function classOf(policy, name) {
  return CLASSES.find(c => (policy[c] || []).some(p => glob(p).test(name))) || 'hidden';
}

/**
 * Keyed hash of a value, short enough to read and compare.
 * @param {unknown} v the value
 * @returns {string} 8 hex characters
 */
const tag = v => crypto.createHmac('sha256', KEY).update(String(v)).digest('hex').slice(0, 8);

/**
 * Filters a record for printing: public fields shown (still through the mask), personal fields as pseudonyms, secret and
 * unclassified fields hidden. Nulls stay null: whether a value is missing is safe and often what is being debugged.
 * @param {object} policy the loaded policy
 * @param {string} source table, collection or API resource, e.g. `customers`
 * @param {object} row the record
 * @returns {object} the record as it may be shown
 */
function filterRow(policy, source, row) {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => {
    if (v === null || v === undefined) return [k, v];
    const cls = classOf(policy, `${source}.${k}`);
    if (cls === 'public') return [k, typeof v === 'string' ? redactText(v) : v];
    if (cls === 'personal') return [k, `<personal ${tag(v)}>`];
    return [k, `<${cls}>`];
  }));
}

module.exports = { load, classOf, filterRow };

if (require.main === module) {
  const assert = require('assert');
  const p = {
    secret: ['*.password*', '*.token*'],
    personal: ['customers.email', 'customers.name', '*.national_id'],
    public: ['*.id', '*.*_id', '*.status'],
  };
  assert.strictEqual(classOf(p, 'customers.national_id'), 'personal', 'stricter class wins over *.*_id');
  assert.strictEqual(classOf(p, 'customers.notes'), 'hidden', 'unclassified is hidden');
  const a = filterRow(p, 'customers', { id: 7, status: 'active', email: 'ana@example.com', name: 'Ana', notes: 'VIP', password_hash: 'x', phone: null });
  const b = filterRow(p, 'orders', { customer_id: 7, email: 'ana@example.com' });
  assert.deepStrictEqual([a.id, a.status, a.notes, a.password_hash, a.phone], [7, 'active', '<hidden>', '<secret>', null]);
  assert.match(a.email, /^<personal [0-9a-f]{8}>$/);
  assert(!JSON.stringify(a).includes('ana@') && !JSON.stringify(a).includes('Ana'), 'personal values never shown');
  assert.strictEqual(b.email, '<hidden>', 'orders.email is not classified, so hidden');
  assert.strictEqual(filterRow(p, 'customers', { email: 'ana@example.com' }).email, a.email, 'pseudonym stable in a run');
  console.log('self-test OK');
}
