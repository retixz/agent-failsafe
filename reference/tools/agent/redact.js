// Masks secrets and common personal data in text the tools print, so they do not reach an agent's context.
// The last layer, not the main one: tools first show only what data-policy.json allows (policy.js). Patterns only catch
// what someone thought of, and a query can rename a column to get past the column rule.
const SECRET_COLUMN = /pass(word)?|pwd|secret|token|api_?key|private_?key|salt|signature|connection_?string|credential/i;

/**
 * Luhn checksum, so only numbers that can be card numbers are masked.
 * @param {string} digits digits only
 * @returns {boolean} whether the checksum holds
 */
function luhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = +digits[digits.length - 1 - i];
    if (i % 2) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return sum % 10 === 0;
}

/**
 * IBAN check (ISO 13616 mod 97), so only real account numbers are masked.
 * @param {string} s candidate, spaces allowed
 * @returns {boolean} whether it is a valid IBAN
 */
function iban(s) {
  const c = s.replace(/ /g, '').toUpperCase();
  const n = (c.slice(4) + c.slice(0, 4)).replace(/[A-Z]/g, ch => ch.charCodeAt(0) - 55);
  let r = 0;
  for (const d of n) r = (r * 10 + +d) % 97;
  return r === 1;
}

const PATTERNS = [
  [/-----BEGIN[^-]*-----[\s\S]*?(-----END[^-]*-----|$)/g, '<masked pem>'],
  [/\beyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]*/g, '<masked jwt>'],
  [/\b(Bearer|Basic)\s+[\w\-.~+/=]{8,}/gi, '$1 <masked>'],
  // tokens with a provider's prefix: GitHub, GitLab, AWS key ids, Slack, Stripe, Google, npm, sk- API keys
  [/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{20,}|glpat-[\w-]{20,}|A[KS]IA[A-Z0-9]{16}|xox[abposr]-[\w-]{10,}|[rs]k_(?:live|test)_[A-Za-z0-9]{16,}|AIza[\w-]{35}|npm_[A-Za-z0-9]{36}|sk-[\w-]{20,})\b/g, '<masked token>'],
  // user:password@ in URLs
  [/(\b[a-z][\w+.-]*:\/\/[^\s:/@]+:)[^\s@/]+@/gi, '$1<masked>@'],
  [/((?:pass(?:word)?|pwd|secret|token|api[_-]?key|access[_-]?key|account[_-]?key|shared[_-]?access[_-]?key)["']?\s*[=:]\s*["']?)(?!<masked)[^\s"';,&<]+/gi, '$1<masked>'],
  // short words only as name=value (query strings, connection strings): "code: x" is prose
  [/((?<![a-z])(?:sig|code|key)\s*=\s*)(?!<masked)[^\s"';,&<]+/gi, '$1<masked>'],
  // personal data that has a recognisable shape
  [/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi, '<masked email>'],
  [/\b(?:\d[ -]?){12,18}\d\b/g, m => {
    const d = m.replace(/\D/g, '');
    return /^(4|5[1-5]|2[2-7]|3[47]|6011|65)/.test(d) && luhn(d) ? '<masked card>' : m;
  }],
  [/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g, m => (iban(m) ? '<masked iban>' : m)],
];

// exact values handed out by .env and the vault
const known = new Set();

/**
 * Remembers an exact value so redactText masks it wherever it shows up. Shorter values are skipped: masking
 * "true" or "443" everywhere would garble all output, and a secret is never that short.
 * @param {string} v the value
 * @param {number} [min=8] shortest value to remember (env.js passes 4 for keys named like a secret)
 */
function register(v, min = 8) {
  if (typeof v !== 'string' || v.trim().length < min) return;
  known.add(v.trim());
  for (const m of v.matchAll(/(?:password|pwd)\s*=\s*([^;]+)/gi)) if (m[1].trim().length >= min) known.add(m[1].trim());
}

/**
 * Masks registered values first, then every pattern.
 * @param {string} s text about to be printed
 * @returns {string} the text with secrets and recognisable personal data masked
 */
function redactText(s) {
  if (typeof s !== 'string') return s;
  for (const v of [...known].sort((a, b) => b.length - a.length)) s = s.split(v).join(`<masked ${v.length} chars>`);
  for (const [re, to] of PATTERNS) s = s.replace(re, to);
  return s;
}

/**
 * Masks one record by column name and content. For records, prefer policy.js filterRow, which hides by default.
 * @param {object} row the record
 * @returns {object} secret-named text columns fully masked, other text through redactText
 */
function redactRow(row) {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => {
    const text = typeof v === 'string' || Buffer.isBuffer(v);
    if (text && v.length && SECRET_COLUMN.test(k)) return [k, `<masked ${v.length} chars>`];
    return [k, typeof v === 'string' ? redactText(v) : v];
  }));
}

module.exports = { register, redactText, redactRow };

if (require.main === module) {
  const assert = require('assert');
  register('Server=tcp:x,1433;User ID=u;Password=hunter2hunter2;');
  const t = redactText;
  assert.strictEqual(t('conn failed: Server=tcp:x,1433;User ID=u;Password=hunter2hunter2;'), 'conn failed: <masked 52 chars>');
  assert.strictEqual(t('pw is hunter2hunter2'), 'pw is <masked 14 chars>');
  assert.strictEqual(t('{"Password": "abc123", "Name": "x"}'), '{"Password": "<masked>", "Name": "x"}');
  assert.strictEqual(t('GET /api?code=AbCd1234&x=1'), 'GET /api?code=<masked>&x=1');
  assert.strictEqual(t('ErrorCode: 400'), 'ErrorCode: 400');
  assert.strictEqual(t('code: MY_SCRIPT sets it'), 'code: MY_SCRIPT sets it');
  assert.strictEqual(t('Authorization: Bearer abcdefghijkl'), 'Authorization: Bearer <masked>');
  assert.strictEqual(t('token eyJhbGciOi.eyJzdWIiOi.sig'), 'token <masked jwt>');
  assert.strictEqual(t('AccountKey=abc/def==;EndpointSuffix=core'), 'AccountKey=<masked>;EndpointSuffix=core');
  assert.strictEqual(t('daysAfterInactive=30, Keyword=loan'), 'daysAfterInactive=30, Keyword=loan');
  assert.strictEqual(t('push with ghp_' + 'a'.repeat(36) + ' now'), 'push with <masked token> now');
  assert.strictEqual(t('key AKIAIOSFODNN7EXAMPLE used'), 'key <masked token> used');
  assert.strictEqual(t('postgres://app:s3cr3t@db:5432/x'), 'postgres://app:<masked>@db:5432/x');
  assert.strictEqual(t('sent to ana.pop+x@example.co.uk today'), 'sent to <masked email> today');
  assert.strictEqual(t('card 4111 1111 1111 1111 declined'), 'card <masked card> declined');
  assert.strictEqual(t('ts 1765600000000 and order 4111111111111112'), 'ts 1765600000000 and order 4111111111111112');
  assert.strictEqual(t('pay to GB82 WEST 1234 5698 7654 32.'), 'pay to <masked iban>.');
  assert.strictEqual(t('id RO12ABCD1234567890123456'), 'id RO12ABCD1234567890123456');
  assert.strictEqual(t('record 3f2b8c1e-9d4a-4e7b-b1c2-123456789abc ok'), 'record 3f2b8c1e-9d4a-4e7b-b1c2-123456789abc ok');
  assert.deepStrictEqual(redactRow({ Token: 'abc', HasAuthorizationToken: true, Name: 'x', ApiKey: null }),
    { Token: '<masked 3 chars>', HasAuthorizationToken: true, Name: 'x', ApiKey: null });
  console.log('self-test OK');
}
