// tests/socnet-hint.test.cjs — v-socnet-hint (المالك ١٣ ديسمبر ٢٠٢٦: «مب راضي يسجّل، جرّبت ٣ مرّات» — Threads يرجع «fail-token-e400-101»):
// الرمز وحده لا يقول أيّ إعداد مرفوض (السرّ؟ رابط الرجوع؟ الرمز انتهى؟) فكلّ محاولة تخمين. نصّ المنصّة المنظَّف يُحفظ مع آخر نتيجة ويظهر
// للمالك وحده جنب الرمز في اللوحة؛ رابط الرجوع يبقى بالرمز القصير. الشبكة وRedis محاكيان — لا ربط حقيقيّ.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');

for (const k of ['OWNER_USERNAMES', 'OWNER_USERNAME', 'SITE_URL', 'META_APP_ID', 'META_APP_SECRET', 'UPLOAD_POST_API_KEY', 'LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET',
  'YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET', 'X_CLIENT_ID', 'X_CLIENT_SECRET',
  'THREADS_APP_ID', 'THREADS_APP_SECRET', 'TELEGRAM_BOT_TOKEN', 'WHATSAPP_TOKEN', 'WHATSAPP_PHONE_ID', 'WHATSAPP_NUMBER', 'WHATSAPP_APP_SECRET']) delete process.env[k];
process.env.AUTH_SECRET = 'socnet-hint-test-secret';
Object.assign(process.env, { THREADS_APP_ID: 'th-id', THREADS_APP_SECRET: 'th-secret-x', LINKEDIN_CLIENT_ID: 'li-id', LINKEDIN_CLIENT_SECRET: 'li-secret-x' });
const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const J = (x) => JSON.parse(JSON.stringify(x));
const con = [];
for (const m of ['log', 'warn', 'error']) console[m] = (...a) => { con.push(a.map(String).join(' ')); };

const kv = new Map();
require.cache[rp('api/_lib/kv.js')] = { id: rp('api/_lib/kv.js'), filename: rp('api/_lib/kv.js'), loaded: true, exports: {
  kvGetRaw: async (k) => (kv.has(k) ? kv.get(k) : null),
  kvSetRaw: async (k, v) => { kv.set(k, String(v)); },
  kvSetIfAbsent: async (k, v) => { if (kv.has(k)) return false; kv.set(k, String(v)); return true; },
  kvDel: async (k) => { kv.delete(k); },
  kvGetJSON: async (k) => { try { return kv.has(k) ? JSON.parse(kv.get(k)) : null; } catch (e) { return null; } },
  kvPutJSON: async (k, v) => { kv.set(k, JSON.stringify(v)); },
  kvIncr: async (k) => { const n = Number(kv.get(k) || 0) + 1; kv.set(k, String(n)); return n; },
  kvExpire: async () => {},
} };

let routes = {};
global.fetch = async (url) => {
  const hit = Object.keys(routes).filter((p) => String(url).includes(p)).sort((a, b) => b.length - a.length)[0];
  if (!hit) throw new Error('unexpected fetch ' + url);
  const r = routes[hit];
  return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body, text: async () => JSON.stringify(r.body), headers: { get: () => null } };
};

const sp = require(rp('api/_lib/social-publish.js'));
const token = (u) => {
  const p = Buffer.from(JSON.stringify({ u, exp: Date.now() + 60000 })).toString('base64url');
  return p + '.' + crypto.createHmac('sha256', process.env.AUTH_SECRET).update(p).digest('base64url');
};
async function call(op, body, method, query) {
  const out = { status: 0, body: null, headers: {} };
  const res = { setHeader: (k, v) => { out.headers[k] = v; }, status(c) { out.status = c; return this; }, json(b) { out.body = J(b); return this; }, end() { return this; } };
  await sp({ method: method || 'POST', query: Object.assign({ action: 'social-publish', op }, query || {}), headers: {}, body: body || {} }, res);
  return out;
}
const owner = (x) => Object.assign({ token: token('omran') }, x || {});
const SITE = 'https://omran-ai-builder.vercel.app';
/** دورة ربط كاملة حتّى الرجوع: يرجّع رابط الرجوع */
async function link(p, code) {
  const r = await call('net-connect', owner({ platform: p }));
  const st = new URL(r.body.url).searchParams.get('state');
  return (await call('net-cb', {}, 'GET', { state: st, code: code || 'CODE' })).headers.Location;
}
const why = async (p) => (await call('accounts', owner())).body.whyBy[p];
const graphErr = (message, code, extra) => ({ status: 400, body: { error: Object.assign({ message, type: 'OAuthException', code, fbtrace_id: 'AbCdEfGhIjKlMnOpQrStUvWx' }, extra || {}) } });

test('١. رفض تبديل الرمز: رابط الرجوع بالرمز القصير كما كان، واللوحة تكتب نصّ المنصّة جنبه', async () => {
  routes = { 'graph.threads.net/oauth/access_token': graphErr('Error validating client secret.', 101) };
  const loc = await link('threads');
  assert.equal(loc, SITE + '/?socpub=threads-fail-token-e400-101', 'الرابط لا يحمل النصّ — صيغة العميل [a-z0-9_.-]{1,40} تبقى');
  assert.deepEqual(Object.keys(JSON.parse(kv.get('socnet:last:threads'))).sort(), ['at', 'hint', 'why']);
  assert.equal(await why('threads'), 'fail-token-e400-101 error validating client secret');
  assert.ok(con.some((l) => /\[social-net\] token threads: e400-101 Error validating client secret\./.test(l)), 'والسجلّ يحمل النصّ كاملًا');
});

test('٢. النصّ يُنظَّف: لا رابط، ولا سلسلة طويلة (رمز أو توكن تردّده المنصّة)، ولا علامات، و٦٠ حرفًا على الأكثر', async () => {
  const tokenish = 'AQB' + 'x9Z_-'.repeat(12); // ٦٣ حرفًا بصيغة base64url
  routes = { 'graph.threads.net/oauth/access_token': graphErr('Invalid code ' + tokenish + ' — see https://developers.facebook.com/docs?x=1 <b>"now"</b>\nplease re-authorize the application and try the whole flow again later', 1, { error_subcode: 36006 }) };
  await link('threads');
  const w = await why('threads');
  assert.match(w, /^fail-token-e400-1 [a-z0-9 ]{1,60}$/);
  assert.equal(w, 'fail-token-e400-1 invalid code see b now b please re authorize the application', 'القصّ بعد التنظيف: الرمز والرابط لا يأكلان الستّين');
  assert.doesNotMatch(w, /x9z|aqb|facebook|https|developers/);
});

test('٣. بلا نصّ من المنصّة: الرمز وحده كما كان، ولا حقل hint', async () => {
  routes = { 'graph.threads.net/oauth/access_token': { status: 400, body: { error: 'invalid_grant' } } };
  assert.equal(await link('threads'), SITE + '/?socpub=threads-fail-token-e400-invalid_grant');
  assert.deepEqual(Object.keys(JSON.parse(kv.get('socnet:last:threads'))).sort(), ['at', 'why']);
  assert.equal(await why('threads'), 'fail-token-e400-invalid_grant');
});

test('٤. الخطوتان التاليتان في Threads (توكن ٦٠ يومًا، ثمّ الحساب) تحملان نصّهما أيضًا — ولا سرّ ولا توكن في ردّ اللوحة', async () => {
  routes = {
    'graph.threads.net/oauth/access_token': { status: 200, body: { access_token: 'TH-SHORT', user_id: 'th1' } },
    'graph.threads.net/access_token': graphErr('Error validating client secret.', 101),
  };
  assert.equal(await link('threads'), SITE + '/?socpub=threads-fail-exchange-e400-101');
  assert.equal(await why('threads'), 'fail-exchange-e400-101 error validating client secret');
  routes['graph.threads.net/access_token'] = { status: 200, body: { access_token: 'TH-LONG', expires_in: 5184000 } };
  routes['graph.threads.net/v1.0/me'] = graphErr('Application does not have permission for this action', 10);
  assert.equal(await link('threads'), SITE + '/?socpub=threads-fail-me-e400-10');
  const a = await call('accounts', owner());
  assert.equal(a.body.whyBy.threads, 'fail-me-e400-10 application does not have permission for this action');
  assert.doesNotMatch(JSON.stringify(a.body), /th-secret-x|TH-SHORT|TH-LONG|graph\.threads/);
});

test('٥. منصّة أخرى بنصّ في error_description (LinkedIn)، والربط الناجح بعد الفشل يمحو السبب', async () => {
  routes = { 'linkedin.com/oauth/v2/accessToken': { status: 400, body: { error: 'invalid_request', error_description: 'Unable to retrieve access token: appid/redirect uri/code verifier does not match authorization code.' } } };
  assert.equal(await link('linkedin'), SITE + '/?socpub=linkedin-fail-token-e400-invalid_request');
  assert.equal(await why('linkedin'), 'fail-token-e400-invalid_request unable to retrieve access token appid redirect uri code veri');
  routes = {
    'graph.threads.net/oauth/access_token': { status: 200, body: { access_token: 'TH-SHORT', user_id: 'th1' } },
    'graph.threads.net/access_token': { status: 200, body: { access_token: 'TH-LONG', expires_in: 5184000 } },
    'graph.threads.net/v1.0/me': { status: 200, body: { id: 'th1', username: 'om.ai' } },
  };
  assert.equal(await link('threads'), SITE + '/?socpub=threads-ok');
  const a = await call('accounts', owner());
  assert.ok(a.body.on.includes('threads') && !('threads' in a.body.whyBy), 'مربوط: لا سبب قديم جنبه');
  assert.deepEqual(Object.keys(JSON.parse(kv.get('socnet:last:threads'))).sort(), ['at', 'why']);
});
