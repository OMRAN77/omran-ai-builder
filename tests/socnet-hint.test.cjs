// tests/socnet-hint.test.cjs — v-socnet-hint (المالك ١٣ ديسمبر ٢٠٢٦: «مب راضي يسجّل، جرّبت ٣ مرّات» — Threads يرجع «fail-token-e400-101»):
// الرمز وحده لا يقول أيّ إعداد مرفوض (السرّ؟ رابط الرجوع؟ الرمز انتهى؟) فكلّ محاولة تخمين. نصّ المنصّة المنظَّف يُحفظ مع آخر نتيجة ويظهر
// للمالك وحده جنب الرمز في اللوحة؛ رابط الرجوع يبقى بالرمز القصير، والبوت وسطر السجلّ يأخذان الرمز فقط. الشبكة وRedis محاكيان — لا ربط حقيقيّ.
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
const vip = new Set(['omaisocial']); // البوت: اسمه + قائمة VIP (كما في social-bot-direct)
require.cache[rp('api/_lib/_vip.js')] = { id: rp('api/_lib/_vip.js'), filename: rp('api/_lib/_vip.js'), loaded: true, exports: { isVip: async (u) => vip.has(String(u).toLowerCase()) } };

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
const TOK = 'graph.threads.net/oauth/access_token';
/** دورة ربط كاملة حتّى الرجوع: يرجّع رابط الرجوع */
async function link(p, code) {
  const r = await call('net-connect', owner({ platform: p }));
  const st = new URL(r.body.url).searchParams.get('state');
  return (await call('net-cb', {}, 'GET', { state: st, code: code || 'CODE' })).headers.Location;
}
const why = async (p) => (await call('accounts', owner())).body.whyBy[p];
const graphErr = (message, code, extra) => ({ status: 400, body: { error: Object.assign({ message, type: 'OAuthException', code, fbtrace_id: 'AbCdEfGhIjKlMnOpQrStUvWx' }, extra || {}) } });
/** نصّ اللوحة لرفض تبديل الرمز في Threads بهذا النصّ (بعد الرمز) */
async function hint(message) {
  routes = { [TOK]: graphErr(message, 1) };
  await link('threads');
  const w = await why('threads');
  assert.ok(w === 'fail-token-e400-1' || w.startsWith('fail-token-e400-1 '), w);
  return w.slice('fail-token-e400-1'.length).trim();
}

test('١. رفض تبديل الرمز: رابط الرجوع بالرمز القصير كما كان، واللوحة تكتب نصّ المنصّة جنبه', async () => {
  routes = { [TOK]: graphErr('Error validating client secret.', 101) };
  const loc = await link('threads');
  assert.equal(loc, SITE + '/?socpub=threads-fail-token-e400-101', 'الرابط لا يحمل النصّ — صيغة العميل [a-z0-9_.-]{1,40} تبقى');
  assert.deepEqual(Object.keys(JSON.parse(kv.get('socnet:last:threads'))).sort(), ['at', 'hint', 'why']);
  assert.equal(await why('threads'), 'fail-token-e400-101 error validating client secret');
  assert.ok(con.some((l) => /\[social-net\] token threads: e400-101 Error validating client secret\./.test(l)), 'والسجلّ يحمل النصّ كاملًا');
});

test('٢. النصّ يُنظَّف والقصّ بعد التنظيف: لا رابط ولا رمز طويل ولا علامات، و١٠٠ حرف على الأكثر — ونصّ Meta الطويل يحتفظ بدليله', async () => {
  const tokenish = 'AQB' + 'x9Z_-'.repeat(12); // ٦٣ حرفًا بصيغة base64url
  const w = await hint('Invalid code ' + tokenish + ' — see https://developers.facebook.com/docs?x=1 <b>"now"</b>\nplease re-authorize the application and try the whole flow again later, then contact support if this keeps happening to you');
  assert.match(w, /^[a-z0-9 ]{1,100}$/);
  assert.equal(w, 'invalid code see b now b please re authorize the application and try the whole flow again later then', 'الرمز والرابط لا يأكلان المئة');
  assert.doesNotMatch(w, /x9z|aqb|facebook|https|developers/);
  // نصّ Meta الحقيقيّ لاختلاف رابط الرجوع: الدليل («redirect uri is identical») في نصفه الثاني — ستّون حرفًا كانت تقصّه عند «red»
  assert.equal(await hint('Error validating verification code. Please make sure your redirect_uri is identical to the one you used in the OAuth dialog request'),
    'error validating verification code please make sure your redirect uri is identical to the one you us');
});

test('٣. بلا نصّ صالح من المنصّة: الرمز وحده كما كان، ولا حقل hint ولا فراغ زائد', async () => {
  routes = { [TOK]: { status: 400, body: { error: 'invalid_grant' } } };
  assert.equal(await link('threads'), SITE + '/?socpub=threads-fail-token-e400-invalid_grant');
  assert.deepEqual(Object.keys(JSON.parse(kv.get('socnet:last:threads'))).sort(), ['at', 'why']);
  assert.equal(await why('threads'), 'fail-token-e400-invalid_grant');
  for (const message of ['الرمز غير صالح، حاول مرّة أخرى', '!!! — …', { nested: 'x' }, 12345, ['a']]) { // عربيّ خالص، علامات، غير نصّيّ
    routes = { [TOK]: { status: 400, body: { error: { message, code: 1 } } } };
    await link('threads');
    assert.deepEqual(Object.keys(JSON.parse(kv.get('socnet:last:threads'))).sort(), ['at', 'why'], JSON.stringify(message));
    assert.equal(await why('threads'), 'fail-token-e400-1', JSON.stringify(message));
  }
});

test('٤. ما قد يكون سرًّا تردّده المنصّة لا يصل اللوحة: ٢٤ فأكثر بصيغة رمز، و١٢ فأكثر تخلط حروفًا وأرقامًا — والمعرّف الرقميّ والكلمات تبقى', async () => {
  // العتبة ٢٤ (حروف فقط): ٢٣ تبقى و٢٤ تُحذف
  assert.equal(await hint('bad ' + 'a'.repeat(23) + ' end'), 'bad ' + 'a'.repeat(23) + ' end');
  assert.equal(await hint('bad ' + 'a'.repeat(24) + ' end'), 'bad end');
  // العتبة ١٢ للمخلوط: ١١ تبقى و١٢ تُحذف — سرّ قديم بستّة عشر حرفًا
  assert.equal(await hint('key ab3de5gh7jk end'), 'key ab3de5gh7jk end');
  assert.equal(await hint('key ab3de5gh7jk9 end'), 'key end');
  assert.equal(await hint('Client secret aB3dE5gH7jK9mN1p does not match'), 'client secret does not match');
  // أعضاء الصنف: . ~ + / = % تبقي السلسلة قطعة واحدة فتُحذف كلّها (JWT بنقاط، base64 بـ+/=، رمز مرمَّز بـ%)
  assert.equal(await hint('jwt abcdefgh.ijklmnop.qrstuvwx end'), 'jwt end');
  assert.equal(await hint('b64 abcdefgh+ijklmnop/qrst== end'), 'b64 end'); // ٢٤ بالضبط مع ==: بلا = في الصنف تبقى ٢٢ حرفًا
  assert.equal(await hint('tilde abcdefgh~ijklmnop~qrstuvwx end'), 'tilde end');
  assert.equal(await hint('Invalid code 4%2F0AeaYSHDx9Zk3%2Bq7LmN0pQrS%2FtUvWxYz12345%2B end'), 'invalid code end');
  // سرّ تطبيق Meta (٣٢ ست-عشريًّا) وتوكن طويل
  assert.equal(await hint('secret 0123456789abcdef0123456789abcdef and token THAAB' + 'q1W2e3R4'.repeat(14) + ' rejected'), 'secret and token rejected');
  // يبقى: معرّف تطبيق رقميّ خالص (علنيّ ومفيد)، وكلمات عاديّة بشرطة أو شرطة سفليّة
  assert.equal(await hint('Invalid client_id: 4532128713696570'), 'invalid client id 4532128713696570');
  assert.equal(await hint('Please re-authorize: redirect_uri mismatch (oauth2)'), 'please re authorize redirect uri mismatch oauth2');
});

test('٥. الخطوتان التاليتان في Threads (توكن ٦٠ يومًا، ثمّ الحساب) تحملان نصّهما في اللوحة وفي السجلّ', async () => {
  routes = { [TOK]: { status: 200, body: { access_token: 'TH-SHORT', user_id: 'th1' } }, 'graph.threads.net/access_token': graphErr('Error validating client secret.', 101) };
  con.length = 0;
  assert.equal(await link('threads'), SITE + '/?socpub=threads-fail-exchange-e400-101');
  assert.equal(await why('threads'), 'fail-exchange-e400-101 error validating client secret');
  assert.ok(con.some((l) => l.includes('[social-net] exchange threads: e400-101 Error validating client secret.')), con.join(' | '));
  routes['graph.threads.net/access_token'] = { status: 200, body: { access_token: 'TH-LONG', expires_in: 5184000 } };
  routes['graph.threads.net/v1.0/me'] = graphErr('Application does not have permission for this action', 10);
  con.length = 0;
  assert.equal(await link('threads'), SITE + '/?socpub=threads-fail-me-e400-10');
  assert.equal(await why('threads'), 'fail-me-e400-10 application does not have permission for this action');
  assert.ok(con.some((l) => l.includes('[social-net] me threads: e400-10 Application does not have permission for this action')), con.join(' | '));
});

test('٦. مصادر النصّ كلّها: error_description و message و detail و errors[0].message — وLinkedIn في خطوتيه', async () => {
  routes = { 'linkedin.com/oauth/v2/accessToken': { status: 400, body: { error: 'invalid_request', error_description: 'Unable to retrieve access token: appid/redirect uri/code verifier does not match authorization code.' } } };
  assert.equal(await link('linkedin'), SITE + '/?socpub=linkedin-fail-token-e400-invalid_request');
  assert.equal(await why('linkedin'), 'fail-token-e400-invalid_request unable to retrieve access token appid redirect uri code verifier does not match authorization code');
  routes = { 'linkedin.com/oauth/v2/accessToken': { status: 200, body: { access_token: 'LI-TOKEN', expires_in: 5184000 } },
    'api.linkedin.com/v2/userinfo': { status: 401, body: { serviceErrorCode: 65600, message: 'Invalid access token', status: 401 } } };
  con.length = 0;
  assert.equal(await link('linkedin'), SITE + '/?socpub=linkedin-fail-me-e401-65600');
  assert.equal(await why('linkedin'), 'fail-me-e401-65600 invalid access token');
  assert.ok(con.some((l) => l.includes('[social-net] me linkedin: e401-65600 Invalid access token')), con.join(' | '));
  routes = { [TOK]: { status: 400, body: { title: 'Unauthorized', detail: 'Missing valid authorization header' } } };
  await link('threads');
  assert.equal(await why('threads'), 'fail-token-e400-unauthorized missing valid authorization header');
  routes = { [TOK]: { status: 400, body: { errors: [{ message: 'Could not authenticate you' }] } } };
  await link('threads');
  assert.equal(await why('threads'), 'fail-token-e400 could not authenticate you');
});

test('٧. النصّ للمالك وحده: البوت يأخذ الرمز فقط، وسطر السجلّ يحمل رمز كلّ منصّة (النصّ لا يأكل رموز المنصّات التالية)', async () => {
  routes = { 'linkedin.com/oauth/v2/accessToken': { status: 400, body: { error: 'invalid_request', error_description: 'Unable to retrieve access token: appid/redirect uri/code verifier does not match authorization code.' } },
    [TOK]: graphErr('Error validating client secret.', 101) };
  await link('linkedin'); await link('threads');
  con.length = 0;
  const a = await call('accounts', owner());
  assert.deepEqual(a.body.whyBy, { linkedin: 'fail-token-e400-invalid_request unable to retrieve access token appid redirect uri code verifier does not match authorization code', threads: 'fail-token-e400-101 error validating client secret' });
  const line = con.find((l) => l.includes('[socpub]') && l.includes('op=accounts'));
  assert.ok(line && line.includes('why={"linkedin":"fail-token-e400-invalid_request","threads":"fail-token-e400-101"}'), String(line));
  const b = await call('accounts', { token: token('omaisocial') });
  assert.equal(b.status, 200);
  assert.deepEqual(b.body.whyBy, { linkedin: 'fail-token-e400-invalid_request', threads: 'fail-token-e400-101' }, 'البوت: الرمز كما كان قبل v-socnet-hint');
});

test('٨. فشل لاحق بلا نصّ يمحو النصّ القديم، والربط الناجح يمحو السبب كلّه', async () => {
  routes = { [TOK]: graphErr('Error validating client secret.', 101) };
  await link('threads');
  assert.equal(await why('threads'), 'fail-token-e400-101 error validating client secret');
  routes = { [TOK]: { status: 400, body: { error: 'invalid_grant' } } };
  await link('threads');
  assert.equal(await why('threads'), 'fail-token-e400-invalid_grant', 'لا نصّ قديم يلتصق برمز جديد');
  routes = {
    [TOK]: { status: 200, body: { access_token: 'TH-SHORT', user_id: 'th1' } },
    'graph.threads.net/access_token': { status: 200, body: { access_token: 'TH-LONG', expires_in: 5184000 } },
    'graph.threads.net/v1.0/me': { status: 200, body: { id: 'th1', username: 'om.ai' } },
  };
  assert.equal(await link('threads'), SITE + '/?socpub=threads-ok');
  const a = await call('accounts', owner());
  assert.ok(a.body.on.includes('threads') && !('threads' in a.body.whyBy), 'مربوط: لا سبب قديم جنبه');
  assert.deepEqual(Object.keys(JSON.parse(kv.get('socnet:last:threads'))).sort(), ['at', 'why']);
  assert.doesNotMatch(JSON.stringify(a.body), /th-secret-x|li-secret-x|TH-SHORT|TH-LONG|LI-TOKEN/);
});
