// tests/cookie-session.test.cjs — v-cookie-session (تقييم ١ ديسمبر ٢٠٢٦: «رمز دخول المستخدم محفوظ في مكان يقدر أيّ كود خبيث يوصل له»):
// الرمز الحقيقيّ صار في كوكي HttpOnly (__Host-om_s) لا تقرؤه الصفحة، والواجهة تحفظ وتُرسل العلامة 'om-cookie'، وwithErrorCapture
// يبدّلها بالرمز من الكوكي قبل أيّ معالج. رمز حقيقيّ يُرسل صراحة (الجسر، السكربتات، الحزمة القديمة المخبّأة) يعمل كما كان.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

process.env.OMRAN_TEST_FAST_SLEEP = '1';
process.env.AUTH_SECRET = 'cookie-session-secret';
process.env.UPSTASH_REDIS_REST_URL = 'https://redis.invalid';
process.env.UPSTASH_REDIS_REST_TOKEN = 'x';
const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const mock = (f, exports) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports }; };

const store = new Map();
const hashes = new Map();
const kvImpl = {
  kvGetJSON: async (k) => { if (!store.has(k)) return null; try { return JSON.parse(store.get(k)); } catch (e) { return null; } },
  kvPutJSON: async (k, v) => { store.set(k, JSON.stringify(v)); },
  kvGetRaw: async (k) => (store.has(k) ? String(store.get(k)) : null),
  kvSetRaw: async (k, v) => { store.set(k, String(v)); },
  kvSetIfAbsent: async (k, v) => { if (store.has(k)) return false; store.set(k, String(v)); return true; },
  kvIncrBy: async (k, n) => { const v = Number(store.get(k) || 0) + Number(n); store.set(k, String(v)); return v; },
  kvDecrBy: async (k, n) => { const v = Number(store.get(k) || 0) - Number(n); store.set(k, String(v)); return v; },
  kvIncr: async (k) => { const v = Number(store.get(k) || 0) + 1; store.set(k, String(v)); return v; },
  kvDel: async (k) => { store.delete(k); },
  kvExpire: async () => {},
  kvList: async (p) => [...store.keys()].filter((k) => k.startsWith(p)),
  kvPipeline: async (cmds) => cmds.map(([op, key, f, v]) => {
    const h = hashes.get(key) || new Map();
    if (op === 'HSET') { h.set(f, v); hashes.set(key, h); return 1; }
    if (op === 'HGETALL') return [...h.entries()].flat();
    return null;
  }),
};
mock('api/_lib/kv.js', new Proxy(kvImpl, { get: (t, p) => t[p] || (async () => null) }));
mock('api/_lib/log-error.js', { logError: () => {}, logErrorAndFlush: async () => {} });
mock('api/_lib/_vip.js', { isVip: async () => false });
global.fetch = async () => new Response('{}', { status: 404 });

const auth = require(rp('api/_lib/auth.js'));
const session = require(rp('api/_lib/_session.js'));
const { withErrorCapture } = require(rp('api/_lib/_errors.js'));

let ipSeq = 0;
const freshIp = () => '10.8.' + (++ipSeq % 250) + '.9';
const resOf = (resolve) => ({ _s: 200, headers: {}, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, getHeader(k) { return this.headers[k.toLowerCase()]; }, status(c) { this._s = c; return this; }, json(b) { resolve({ status: this._s, body: b, cookies: [].concat(this.headers['set-cookie'] || []) }); }, end() { resolve({ status: this._s, cookies: [].concat(this.headers['set-cookie'] || []) }); } });
// مسار الإنتاج نفسه: موجّه account (withErrorCapture) ← auth.js
const authVia = (body, cookie) => new Promise((resolve) => {
  withErrorCapture('account', auth)({ method: 'POST', headers: Object.assign({ 'x-forwarded-for': freshIp() }, cookie ? { cookie } : {}), query: { action: 'auth' }, body }, resOf(resolve));
});
const jar = (r) => { const c = r.cookies.find((x) => x.startsWith('__Host-om_s=')); return c ? decodeURIComponent(c.split(';')[0].slice('__Host-om_s='.length)) : null; };
let seen = null;
const routed = (req) => new Promise((resolve) => {
  withErrorCapture('ai', async (rq, rs) => { seen = { body: rq.body, query: rq.query, auth: rq.headers.authorization, user: session.sessionUser(session.tokenOf(rq)) }; rs.status(200).json({ ok: true }); })(
    Object.assign({ method: 'POST', headers: {}, query: { action: 'chat' } }, req), resOf(resolve));
});

test('١. الدخول بـcs: الرمز في كوكي HttpOnly Secure SameSite=Strict بعمر الرمز، والجسم يحمل العلامة فقط', async () => {
  store.clear(); hashes.clear(); session.__resetSessionVersionsForTest();
  assert.equal((await authVia({ action: 'signup', username: 'hala1', password: 'hala1-pass-1' })).status, 200);
  const r = await authVia({ action: 'login', username: 'hala1', password: 'hala1-pass-1', cs: 1, remember: true });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.token, 'om-cookie', 'لا رمز حقيقيّ في الجسم تقرؤه الصفحة');
  const c = r.cookies.find((x) => x.startsWith('__Host-om_s='));
  assert.ok(c, 'كوكي الجلسة');
  for (const a of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/', 'Max-Age=2592000']) assert.ok(c.includes(a), a + ' في ' + c);
  assert.doesNotMatch(c, /Domain=/i);
  assert.equal(session.sessionUser(jar(r)), 'hala1');
});

test('٢. «تذكّرني» غير مؤشَّرة ← كوكي جلسة بلا Max-Age؛ وبلا cs الرمز كما كان بلا كوكي (الجسر والحزمة القديمة)', async () => {
  const r = await authVia({ action: 'login', username: 'hala1', password: 'hala1-pass-1', cs: 1, remember: false });
  assert.equal(r.body.token, 'om-cookie');
  assert.doesNotMatch(r.cookies.join('\n'), /Max-Age/);
  assert.equal(session.sessionUser(jar(r)), 'hala1');
  const old = await authVia({ action: 'login', username: 'hala1', password: 'hala1-pass-1' });
  assert.equal(session.sessionUser(old.body.token), 'hala1');
  assert.equal(old.cookies.length, 0);
});

test('٣. ترحيل المستخدم الحاليّ: verify برمزه القديم المحفوظ + cs ← كوكي وعلامة؛ ثمّ verify بالعلامة والكوكي يجدّد الكوكي', async () => {
  const legacy = (await authVia({ action: 'login', username: 'hala1', password: 'hala1-pass-1' })).body.token;
  const v1 = await authVia({ action: 'verify', token: legacy, cs: 1, remember: true });
  assert.equal(v1.status, 200, JSON.stringify(v1.body));
  assert.equal(v1.body.token, 'om-cookie');
  assert.equal(v1.body.username, 'hala1');
  const cookieTok = jar(v1);
  assert.equal(session.sessionUser(cookieTok), 'hala1');
  const v2 = await authVia({ action: 'verify', token: 'om-cookie', cs: 1, remember: true }, 'x=1; __Host-om_s=' + encodeURIComponent(cookieTok));
  assert.equal(v2.status, 200, JSON.stringify(v2.body));
  assert.equal(v2.body.token, 'om-cookie');
  assert.equal(session.sessionUser(jar(v2)), 'hala1', 'الجلسة المنزلقة تتجدّد في الكوكي');
});

test('٤. العلامة بلا كوكي ← لا جلسة (401) ويُمسح الكوكي؛ والخروج يمسحه بـMax-Age=0', async () => {
  const v = await authVia({ action: 'verify', token: 'om-cookie', cs: 1 });
  assert.equal(v.status, 401);
  assert.ok(v.cookies.some((c) => /^__Host-om_s=;.*Max-Age=0/.test(c)), v.cookies.join(' | '));
  const out = await authVia({ action: 'logout' });
  assert.equal(out.status, 200);
  assert.ok(out.cookies.some((c) => /^__Host-om_s=;.*HttpOnly.*Max-Age=0/.test(c)), out.cookies.join(' | '));
});

test('٥. كلّ الموجّهات: العلامة في الجسم و?token= وBearer والجسم النصّيّ تصير رمز الكوكي، والمعالج يرى المستخدم', async () => {
  const tok = jar(await authVia({ action: 'login', username: 'hala1', password: 'hala1-pass-1', cs: 1 }));
  const cookie = '__Host-om_s=' + encodeURIComponent(tok);
  await routed({ headers: { cookie }, body: { token: 'om-cookie', msg: 'hi' } });
  assert.equal(seen.body.token, tok); assert.equal(seen.user, 'hala1'); assert.equal(seen.body.msg, 'hi');
  await routed({ headers: { cookie }, query: { action: 'chat', token: 'om-cookie' }, body: {} });
  assert.equal(seen.query.token, tok); assert.equal(seen.user, 'hala1');
  await routed({ headers: { cookie, authorization: 'Bearer om-cookie' }, body: {} });
  assert.equal(seen.auth, 'Bearer ' + tok); assert.equal(seen.user, 'hala1');
  await routed({ headers: { cookie }, body: JSON.stringify({ token: 'om-cookie' }) });
  assert.equal(JSON.parse(seen.body).token, tok);
  // بلا كوكي: العلامة لا تمرّ كما هي ولا تصير جلسة
  await routed({ body: { token: 'om-cookie' } });
  assert.equal(seen.body.token, ''); assert.equal(seen.user, null);
  // رمز حقيقيّ صريح يبقى كما هو حتّى مع كوكي آخر
  const other = (await authVia({ action: 'login', username: 'hala1', password: 'hala1-pass-1' })).body.token;
  await routed({ headers: { cookie: '__Host-om_s=junk' }, body: { token: other } });
  assert.equal(seen.body.token, other); assert.equal(seen.user, 'hala1');
});

test('٥-ب. جسم ثنائيّ مؤطَّر (رفع الأغنية ونشرها): العلامة في سطر JSON الأوّل تصير رمز الكوكي والبايتات لا تُمسّ — كان كلّ رفع يُرفض 401', async () => {
  const tok = jar(await authVia({ action: 'login', username: 'hala1', password: 'hala1-pass-1', cs: 1 })), cookie = '__Host-om_s=' + encodeURIComponent(tok), S = require('../api/_lib/_session.js');
  const bytes = Buffer.concat([Buffer.from([0, 10, 255, 123]), Buffer.from('om-cookie\n{"token":"om-cookie"}\n'), require('crypto').randomBytes(5000)]), frame = (o) => Buffer.concat([Buffer.from(JSON.stringify(o) + '\n'), bytes]);
  await routed({ headers: { cookie }, body: frame({ token: 'om-cookie', id: 'x', i: 0 }) });
  const at = seen.body.indexOf(10); assert.deepEqual(JSON.parse(seen.body.subarray(0, at)), { token: tok, id: 'x', i: 0 }); assert.ok(seen.body.subarray(at + 1).equals(bytes)); assert.equal(S.tokenOf({ body: seen.body }), tok, 'حاجز الجلسات الملغاة يراه');
  for (const raw of [bytes, Buffer.from('{ليس JSON\nom-cookie'), Buffer.from('["om-cookie"]\n'), Buffer.alloc(0)]) { await routed({ headers: { cookie }, body: raw }); assert.ok(seen.body.equals(raw), 'ملفّ خام يبقى كما هو'); }
  await routed({ headers: { cookie }, body: frame({ token: 'om-cookie', photo: 'x'.repeat(420 * 1024) }) }); assert.equal(seen.user, 'hala1', 'إهداء بصورة'); assert.equal(S.tokenOf({ body: Buffer.concat([Buffer.from(' '), frame({ token: 'old.one' })]) }), 'old.one');
  assert.match(require('fs').readFileSync(require.resolve('../api/_lib/song.js'), 'utf8'), /require\('\.\/_session\.js'\)\.frameHead\(raw\)/);
  await routed({ body: frame({ token: 'om-cookie' }) }); assert.equal(JSON.parse(seen.body.subarray(0, seen.body.indexOf(10))).token, '', 'بلا كوكي لا جلسة');
  await routed({ headers: { cookie }, body: frame({ token: 'real.token' }) }); assert.ok(seen.body.equals(frame({ token: 'real.token' })), 'رمز صريح كما هو');
});

test('٦. تغيير كلمة المرور بالعلامة: الكوكي يأخذ الرمز الجديد، والكوكي القديم يُرفض في كلّ الموجّهات', async () => {
  const old = jar(await authVia({ action: 'login', username: 'hala1', password: 'hala1-pass-1', cs: 1 }));
  const cp = await authVia({ action: 'changePassword', token: 'om-cookie', currentPassword: 'hala1-pass-1', newPassword: 'hala1-pass-2', cs: 1 }, '__Host-om_s=' + encodeURIComponent(old));
  assert.equal(cp.status, 200, JSON.stringify(cp.body));
  assert.equal(cp.body.token, 'om-cookie');
  const fresh = jar(cp);
  assert.notEqual(fresh, old);
  session.__resetSessionVersionsForTest();
  assert.equal((await routed({ headers: { cookie: '__Host-om_s=' + encodeURIComponent(old) }, body: { token: 'om-cookie' } })).status, 401);
  assert.equal((await routed({ headers: { cookie: '__Host-om_s=' + encodeURIComponent(fresh) }, body: { token: 'om-cookie' } })).status, 200);
});

test('٧. استلام دخول جوجل (oauth-claim) بـcs: كوكي وعلامة، لا رمز في الجسم', async () => {
  const claim = require(rp('api/_lib/oauth-claim.js'));
  const st = 'ab'.repeat(16);
  const realTok = auth.makeToken('hala1');
  const net = claim.netOf({ headers: { 'x-forwarded-for': '10.7.7.7' } });
  store.set('db/oauth-claim/' + st, JSON.stringify({ token: realTok, user: 'hala1', ts: Date.now(), net }));
  const r = await new Promise((resolve) => claim({ method: 'POST', headers: { 'x-forwarded-for': '10.7.7.7' }, body: { state: st, cs: 1 } }, resOf(resolve)));
  assert.equal(r.body.user, 'hala1', JSON.stringify(r.body));
  assert.equal(r.body.token, 'om-cookie');
  assert.equal(jar(r), realTok);
});

test('٨. الواجهة: كلّ نداء يعيد رمزًا يطلب الكوكي، والخروج يمسحه من الخادم بعد حذف اشتراك الجهاز', () => {
  const src = fs.readFileSync(path.join(root, 'js/app-01-boot-auth.js'), 'utf8');
  for (const a of ["action: 'verify'", "action: 'resetWithToken'", 'action: mode, username, password', "action: 'changeUsername'", "action: 'changePassword'", 'state: st, claim:', "action: 'email-otp-verify', email"]) {
    const i = src.indexOf(a);
    assert.ok(i > 0, a);
    const line = src.slice(src.lastIndexOf('\n', i), src.indexOf('\n', i));
    assert.match(line, /authCs(Login)?\(/, a + ' بلا cs: ' + line.trim());
  }
  assert.match(src, /authServerLogout\(__pushDrop\)/);
  assert.match(src, /action: 'logout'/);
  const bundle = fs.readFileSync(path.join(root, 'js/app.bundle.js'), 'utf8');
  assert.ok(bundle.includes('function authServerLogout('), 'الحزمة مبنيّة');
});
