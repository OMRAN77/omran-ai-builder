// tests/socpub-three.test.cjs — v-socpub-three (المالك ٥ ديسمبر ٢٠٢٦: «الفيديو يوصل جوالي» بتيليجرام، ثمّ «ضيف الثلاثة»):
// لوحة «انشر في حساباتي» تضيف Threads (نشر مباشر بتطبيق Meta للمالك) وتيليجرام وواتساب «إلى جوّالي» (الفيديو نفسه إلى محادثة المالك).
// الشبكة وRedis محاكيان — لا ربط ولا إرسال حقيقيّ: ساكت بلا مفاتيح، ربط برمز عشر دقائق من الويب هوك للمالك وحده، الإرسال بحدود كلّ منصّة،
// نافذة واتساب ٢٤ ساعة بلا رسالة مدفوعة، Threads بتوكن ٦٠ يومًا وحاوية تُنشر حين تجهز؛ ولا توكن في ردّ.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');

for (const k of ['OWNER_USERNAMES', 'OWNER_USERNAME', 'SITE_URL', 'META_APP_ID', 'META_APP_SECRET', 'UPLOAD_POST_API_KEY', 'LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET',
  'YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET', 'X_CLIENT_ID', 'X_CLIENT_SECRET',
  'THREADS_APP_ID', 'THREADS_APP_SECRET', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_BOT_USERNAME', 'TG_WEBHOOK_SECRET',
  'WHATSAPP_TOKEN', 'WHATSAPP_PHONE_ID', 'WHATSAPP_NUMBER', 'WHATSAPP_APP_SECRET']) delete process.env[k];
process.env.AUTH_SECRET = 'socpub-three-test-secret';
const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const J = (x) => JSON.parse(JSON.stringify(x));
const con = [];
for (const m of ['log', 'warn', 'error']) console[m] = (...a) => { con.push(a.map(String).join(' ')); };

const kv = new Map(), ttl = new Map();
require.cache[rp('api/_lib/kv.js')] = { id: rp('api/_lib/kv.js'), filename: rp('api/_lib/kv.js'), loaded: true, exports: {
  kvGetRaw: async (k) => (kv.has(k) ? kv.get(k) : null),
  kvSetRaw: async (k, v, t) => { kv.set(k, String(v)); ttl.set(k, t); },
  kvSetIfAbsent: async (k, v, t) => { if (kv.has(k)) return false; kv.set(k, String(v)); ttl.set(k, t); return true; },
  kvDel: async (k) => { kv.delete(k); ttl.delete(k); },
  kvGetJSON: async (k) => { try { return kv.has(k) ? JSON.parse(kv.get(k)) : null; } catch (e) { return null; } },
  kvPutJSON: async (k, v) => { kv.set(k, JSON.stringify(v)); },
  kvIncr: async (k) => { const n = Number(kv.get(k) || 0) + 1; kv.set(k, String(n)); return n; },
  kvExpire: async () => {},
} };

const calls = [];
let routes = {};
global.fetch = async (url, opts) => {
  const o = opts || {};
  calls.push({ url: String(url), method: o.method || 'GET', headers: o.headers || {}, body: o.body });
  const hit = Object.keys(routes).filter((p) => String(url).includes(p)).sort((a, b) => b.length - a.length)[0];
  if (!hit) throw new Error('unexpected fetch ' + url);
  const r = typeof routes[hit] === 'function' ? routes[hit](String(url), o) : routes[hit];
  const h = r.headers || {};
  return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body, text: async () => JSON.stringify(r.body === undefined ? null : r.body), headers: { get: (k) => h[String(k).toLowerCase()] || null },
    arrayBuffer: async () => { const b = r.bytes || Buffer.alloc(0); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } };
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
const SECRETS = /tg-bot-token-x|wa-token-x|wa-secret-x|th-secret-x|TH-SHORT|TH-LONG|TH-NEW|graph\.threads|api\.telegram|graph\.facebook/;
const leaks = (o) => assert.doesNotMatch(JSON.stringify(o), SECRETS, 'تسريب: ' + JSON.stringify(o));
const tgOn = () => Object.assign(process.env, { TELEGRAM_BOT_TOKEN: 'tg-bot-token-x', TG_WEBHOOK_SECRET: 'tg-hook-secret' });
const waOn = () => Object.assign(process.env, { WHATSAPP_TOKEN: 'wa-token-x', WHATSAPP_PHONE_ID: '1122334455', WHATSAPP_NUMBER: '+971 50 000 0000', WHATSAPP_APP_SECRET: 'wa-secret-x' });
const thOn = () => Object.assign(process.env, { THREADS_APP_ID: 'th-id', THREADS_APP_SECRET: 'th-secret-x' });
const codeOf = (url) => /SP([A-HJ-NP-Z2-9]{10})/.exec(decodeURIComponent(url))[1];

/* الويب هوكان الحقيقيّان */
const tgHook = require(rp('api/telegram.js'));
async function tgSend(text, from) {
  const out = { status: 0 };
  const res = { setHeader() { return this; }, status(c) { out.status = c; return this; }, json() { return this; }, end() { return this; } };
  await tgHook({ method: 'POST', headers: { 'x-telegram-bot-api-secret-token': 'tg-hook-secret' }, body: { message: { chat: { id: 555 }, from: Object.assign({ id: 555 }, from || {}), text } } }, res);
  return out;
}
const waHook = require(rp('api/webhook.js'));
async function waSend(from, msg, name) {
  const raw = Buffer.from(JSON.stringify({ entry: [{ changes: [{ value: { contacts: [{ profile: { name: name || '' } }], messages: [Object.assign({ from }, msg)] } }] }] }));
  const req = Readable.from([raw]);
  req.method = 'POST'; req.query = { src: 'wa' };
  req.headers = { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', 'wa-secret-x').update(raw).digest('hex') };
  const out = { status: 0 };
  const res = { setHeader() { return this; }, status(c) { out.status = c; return this; }, json() { return this; }, end() { return this; } };
  await waHook(req, res);
  return out;
}

test('١. ساكتة بلا مفاتيحها: لا Threads ولا تيليجرام ولا واتساب في اللوحة، ولا ربط لها', async () => {
  tgOn(); // المباشر نشط بتيليجرام وحده — والاثنان الباقيان ساكتان
  const a = await call('accounts', owner());
  assert.equal(a.status, 200);
  assert.ok(!a.body.on.includes('threads') && !a.body.reauth.includes('threads') && !a.body.reauth.includes('whatsapp'));
  for (const p of ['threads', 'whatsapp']) assert.equal((await call('net-connect', owner({ platform: p }))).body.error, 'bad_platform', p);
  assert.ok(a.body.reauth.includes('telegram') && a.body.connect.includes('telegram'), 'تيليجرام مضبوط ولم يُربط: «يحتاج ربط» قابل للضغط');
});

test('٢. تيليجرام: رابط t.me برمز عشر دقائق للمالك وحده، والويب هوك يربط محادثته من الرمز مرّة واحدة — لا من رمز غيره', async () => {
  tgOn();
  assert.equal((await call('net-connect', { token: token('ali'), platform: 'telegram' })).status, 403);
  const r = await call('net-connect', owner({ platform: 'telegram' }));
  assert.equal(r.status, 200); leaks(r.body);
  assert.equal(r.body.host, 't.me');
  assert.match(r.body.url, /^https:\/\/t\.me\/OmranAIBuilder_bot\?start=SP[A-HJ-NP-Z2-9]{10}$/);
  const code = codeOf(r.body.url);
  assert.deepEqual([JSON.parse(kv.get('socnet:self:' + code)), ttl.get('socnet:self:' + code)], [{ u: 'omran', p: 'telegram' }, 600]);
  routes = { 'api.telegram.org/bottg-bot-token-x/sendMessage': { status: 200, body: { ok: true } } };
  calls.length = 0;
  await tgSend('/start SP' + code, { username: 'omran_uae' });
  assert.match(String(JSON.parse(calls.find((c) => c.url.endsWith('/sendMessage')).body).text), /✅ تمّ الربط/);
  const raw = kv.get('socnet:cred:telegram');
  assert.ok(raw && !raw.includes('555'), 'المحادثة مشفَّرة');
  assert.equal(kv.has('socnet:self:' + code), false, 'الرمز يُستهلك');
  const a = await call('accounts', owner());
  assert.ok(a.body.on.includes('telegram'));
  // رمز مستعمل، ورمز بدأه غير المالك، ورمز منصّة أخرى: لا ربط
  kv.delete('socnet:cred:telegram');
  calls.length = 0;
  await tgSend('/start SP' + code);
  assert.match(String(JSON.parse(calls.find((c) => c.url.endsWith('/sendMessage')).body).text), /الرابط انتهى/);
  kv.set('socnet:self:AAAAAAAAAA', JSON.stringify({ u: 'ali', p: 'telegram' }));
  await tgSend('/start SPAAAAAAAAAA');
  kv.set('socnet:self:BBBBBBBBBB', JSON.stringify({ u: 'omran', p: 'whatsapp' }));
  await tgSend('/start SPBBBBBBBBBB');
  assert.equal(kv.has('socnet:cred:telegram'), false);
  await tgSend('/start SP' + codeOf((await call('net-connect', owner({ platform: 'telegram' }))).body.url), { username: 'omran_uae' });
  assert.ok(kv.has('socnet:cred:telegram'));
});

test('٣. تيليجرام: الفيديو نفسه إلى محادثة المالك بنصّه حتّى ٥٠ م.ب، وفوقه رابطه المؤقّت برسالة — «نزل» بلا رابط منشور', async () => {
  tgOn();
  const V = 'c'.repeat(24), V2 = 'd'.repeat(24);
  kv.set('socpub:file:' + V, 'https://v3.fal.media/files/a.mp4'); kv.set('socpub:file:' + V2, 'https://v3.fal.media/files/big.mp4');
  routes = {
    'v3.fal.media/files/a.mp4': { status: 200, bytes: Buffer.alloc(3000, 1) },
    'v3.fal.media/files/big.mp4': { status: 200, bytes: Buffer.alloc(51 * 1024 * 1024, 1) },
    'api.telegram.org/bottg-bot-token-x/sendVideo': { status: 200, body: { ok: true, result: { message_id: 9 } } },
    'api.telegram.org/bottg-bot-token-x/sendMessage': { status: 200, body: { ok: true } },
  };
  calls.length = 0;
  const pub = await call('publish', owner({ id: V, caption: 'إعلان العقال 🎬', platforms: ['telegram'] }));
  assert.equal(pub.status, 200, JSON.stringify(pub.body)); leaks(pub.body);
  const st = await call('status', owner({ request: pub.body.request }));
  leaks(st.body);
  assert.deepEqual(st.body.results.map((x) => [x.platform, x.state, x.url, x.error]), [['telegram', 'ok', '', '']]);
  const sv = calls.find((c) => c.url.endsWith('/sendVideo'));
  assert.equal(sv.body.get('chat_id'), '555'); assert.equal(sv.body.get('caption'), 'إعلان العقال 🎬');
  assert.equal(sv.body.get('video').size, 3000);
  calls.length = 0;
  const p2 = await call('publish', owner({ id: V2, caption: 'كبير', platforms: ['telegram'] }));
  const s2 = await call('status', owner({ request: p2.body.request }));
  assert.deepEqual(s2.body.results.map((x) => [x.state, x.error]), [['ok', 'link']]);
  assert.ok(!calls.some((c) => c.url.endsWith('/sendVideo')));
  assert.match(JSON.parse(calls.find((c) => c.url.endsWith('/sendMessage')).body).text, /https:\/\/v3\.fal\.media\/files\/big\.mp4[\s\S]*٦ ساعات/);
});

test('٤. واتساب: ربط برمز من رقم المالك (الويب هوك الموقَّع)، والإرسال داخل نافذة ٢٤ ساعة وحدها — فيديو ≤١٦ م.ب، ملفّ ≤١٠٠، وبلا نافذة لا رسالة', async () => {
  waOn();
  const r = await call('net-connect', owner({ platform: 'whatsapp' }));
  assert.equal(r.body.host, 'wa.me');
  assert.match(r.body.url, /^https:\/\/wa\.me\/971500000000\?text=om%20ai%20SP[A-HJ-NP-Z2-9]{10}$/);
  const code = codeOf(r.body.url);
  // توقيع خاطئ: لا شيء
  const bad = Readable.from([Buffer.from('{}')]); bad.method = 'POST'; bad.query = { src: 'wa' }; bad.headers = { 'x-hub-signature-256': 'sha256=00' };
  const bo = { status: 0 }; await waHook(bad, { setHeader() { return this; }, status(c) { bo.status = c; return this; }, json() { return this; }, end() { return this; } });
  assert.equal(bo.status, 401);
  await waSend('971501234567', { type: 'text', text: { body: 'om ai SP' + code } }, 'Omran');
  assert.ok(kv.has('socnet:cred:whatsapp') && !kv.get('socnet:cred:whatsapp').includes('971501234567'), 'الرقم مشفَّر');
  assert.equal(ttl.get('socnet:wa:in'), 86400, 'رسالة الربط تفتح النافذة');
  let a = await call('accounts', owner());
  assert.ok(a.body.on.includes('whatsapp'));
  const V = 'e'.repeat(24), V2 = 'f'.repeat(24);
  kv.set('socpub:file:' + V, 'https://v3.fal.media/files/w.mp4'); kv.set('socpub:file:' + V2, 'https://v3.fal.media/files/w20.mp4');
  routes = {
    'v3.fal.media/files/w.mp4': { status: 200, bytes: Buffer.alloc(5000, 1) },
    'v3.fal.media/files/w20.mp4': { status: 200, bytes: Buffer.alloc(20 * 1024 * 1024, 1) },
    'graph.facebook.com/v21.0/1122334455/messages': { status: 200, body: { messages: [{ id: 'wamid.1' }] } },
  };
  calls.length = 0;
  const pub = await call('publish', owner({ id: V, caption: 'فيديو المنتج', platforms: ['whatsapp'] }));
  const st = await call('status', owner({ request: pub.body.request }));
  assert.deepEqual(st.body.results.map((x) => [x.state, x.error]), [['ok', '']]); leaks(st.body);
  const m1 = calls.find((c) => c.url.includes('/messages'));
  assert.equal(m1.headers.Authorization, 'Bearer wa-token-x');
  assert.deepEqual(JSON.parse(m1.body), { messaging_product: 'whatsapp', to: '971501234567', type: 'video', video: { link: 'https://v3.fal.media/files/w.mp4', caption: 'فيديو المنتج' } });
  calls.length = 0;
  const p2 = await call('publish', owner({ id: V2, caption: 'كبير', platforms: ['whatsapp'] }));
  const s2 = await call('status', owner({ request: p2.body.request }));
  assert.deepEqual(s2.body.results.map((x) => [x.state, x.error]), [['ok', 'file']]);
  assert.equal(JSON.parse(calls.find((c) => c.url.includes('/messages')).body).type, 'document');
  // النافذة تُغلق بعد دخول الطابور وقبل الإرسال: لا رسالة، والسبب wa-24h
  const V3 = 'b9'.repeat(12); kv.set('socpub:file:' + V3, 'https://v3.fal.media/files/w.mp4');
  const p3 = await call('publish', owner({ id: V3, caption: 'ثالث', platforms: ['whatsapp'] }));
  kv.delete('socnet:wa:in'); calls.length = 0;
  const s3 = await call('status', owner({ request: p3.body.request }));
  assert.deepEqual(s3.body.results.map((x) => [x.state, x.error]), [['fail', 'wa-24h']]);
  assert.ok(!calls.some((c) => c.url.includes('/messages')), 'لا رسالة خارج النافذة');
  // النافذة أُغلقت: «يحتاج ربط» بسببه، ولا رسالة (لا قالب مدفوع)
  kv.delete('socnet:wa:in');
  a = await call('accounts', owner());
  assert.ok(!a.body.on.includes('whatsapp') && a.body.reauth.includes('whatsapp') && a.body.connect.includes('whatsapp'));
  assert.equal(a.body.whyBy.whatsapp, 'wa-24h');
  // رسالة عاديّة من رقم آخر لا تفتحها، ومن رقم المالك تفتحها
  await waSend('971509999999', { type: 'image', image: {} });
  assert.equal(kv.has('socnet:wa:in'), false);
  await waSend('971501234567', { type: 'sticker', sticker: {} });
  assert.equal(kv.has('socnet:wa:in'), true);
  assert.ok((await call('accounts', owner())).body.on.includes('whatsapp'));
});

test('٥. Threads: ربط بتطبيق Meta (رمز ← توكن قصير ← ٦٠ يومًا) باسم الحساب، ثمّ حاوية من الرابط العامّ تُنشر مرّة واحدة حين FINISHED برابطها', async () => {
  thOn();
  const r = await call('net-connect', owner({ platform: 'threads' }));
  const u = new URL(r.body.url);
  assert.equal(u.origin + u.pathname, 'https://threads.net/oauth/authorize');
  assert.deepEqual([u.searchParams.get('client_id'), u.searchParams.get('scope'), u.searchParams.get('redirect_uri'), u.searchParams.get('response_type')], ['th-id', 'threads_basic,threads_content_publish', SITE + '/api/social-cb', 'code']);
  routes = {
    'graph.threads.net/oauth/access_token': { status: 200, body: { access_token: 'TH-SHORT', user_id: 'th1' } },
    'graph.threads.net/access_token': { status: 200, body: { access_token: 'TH-LONG', token_type: 'bearer', expires_in: 5184000 } },
    'graph.threads.net/v1.0/me': { status: 200, body: { id: 'th1', username: 'om.ai' } },
  };
  calls.length = 0;
  const back = await call('net-cb', {}, 'GET', { state: u.searchParams.get('state'), code: 'CODE-TH' });
  assert.equal(back.headers.Location, SITE + '/?socpub=threads-ok');
  const tok = calls.find((c) => c.url.includes('/oauth/access_token'));
  const tp = new URLSearchParams(String(tok.body));
  assert.deepEqual([tp.get('client_id'), tp.get('client_secret'), tp.get('code'), tp.get('grant_type'), tp.get('redirect_uri')], ['th-id', 'th-secret-x', 'CODE-TH', 'authorization_code', SITE + '/api/social-cb']);
  const ex = new URL(calls.find((c) => /graph\.threads\.net\/access_token\?/.test(c.url)).url);
  assert.deepEqual([ex.searchParams.get('grant_type'), ex.searchParams.get('access_token')], ['th_exchange_token', 'TH-SHORT']);
  assert.ok(!/TH-LONG|TH-SHORT/.test(kv.get('socnet:cred:threads')), 'مشفَّر');
  const a = await call('accounts', owner());
  assert.ok(a.body.on.includes('threads'));
  const V = 'a1'.repeat(12);
  kv.set('socpub:file:' + V, 'https://v3.fal.media/files/t.mp4');
  let polls = 0;
  routes = {
    'graph.threads.net/v1.0/th1/threads_publish': { status: 200, body: { id: 'post77' } },
    'graph.threads.net/v1.0/th1/threads': { status: 200, body: { id: 'box9' } },
    'graph.threads.net/v1.0/box9': () => ({ status: 200, body: { status: ++polls < 2 ? 'IN_PROGRESS' : 'FINISHED' } }),
    'graph.threads.net/v1.0/post77': { status: 200, body: { permalink: 'https://www.threads.com/@om.ai/post/ABC' } },
  };
  calls.length = 0;
  const pub = await call('publish', owner({ id: V, caption: 'نصّ الفيسبوك الطويل', capBy: { threads: 'نصّ ثريدز' }, platforms: ['threads'] }));
  const s1 = await call('status', owner({ request: pub.body.request }));
  assert.equal(s1.body.results[0].state, 'wait');
  assert.ok(!calls.some((c) => c.url.includes('v3.fal.media')), 'Threads يجلب الفيديو بنفسه — لا تحميل');
  const bx = new URLSearchParams(String(calls.find((c) => c.url.endsWith('/th1/threads')).body));
  assert.deepEqual([bx.get('media_type'), bx.get('video_url'), bx.get('text'), bx.get('access_token')], ['VIDEO', 'https://v3.fal.media/files/t.mp4', 'نصّ ثريدز', 'TH-LONG']);
  const s1b = await call('status', owner({ request: pub.body.request })); // السؤال الأوّل للحاوية: IN_PROGRESS
  assert.equal(s1b.body.results[0].state, 'wait');
  assert.ok(!calls.some((c) => c.url.includes('threads_publish')), 'لا نشر قبل FINISHED');
  const [sa, sb] = await Promise.all([call('status', owner({ request: pub.body.request })), call('status', owner({ request: pub.body.request }))]); // سؤالان معًا عند FINISHED
  let s2 = [sa, sb].find((x) => x.body.results[0].state === 'ok') || sa;
  if (s2.body.results[0].state === 'wait') s2 = await call('status', owner({ request: pub.body.request }));
  assert.deepEqual(s2.body.results.map((x) => [x.state, x.url]), [['ok', 'https://www.threads.com/@om.ai/post/ABC']]);
  leaks(s2.body);
  assert.equal(calls.filter((c) => c.url.includes('threads_publish')).length, 1, 'نشر واحد');
  await call('status', owner({ request: pub.body.request }));
  assert.equal(calls.filter((c) => c.url.includes('threads_publish')).length, 1, 'ولا نشر ثانٍ بسؤال بعده');
  // نصّ طويل بلا capBy: قصّ Threads (٥٠٠ بايت) لا أوّل ٥٠٠ حرف
  const long = '🎬 '.repeat(150) + 'نصّ طويل '.repeat(30), want = sp.captions(long).threads;
  assert.notEqual(want, long.slice(0, 500));
  const V2 = 'a2'.repeat(12); kv.set('socpub:file:' + V2, 'https://v3.fal.media/files/t2.mp4');
  routes['graph.threads.net/v1.0/th1/threads'] = { status: 200, body: { id: 'box10' } };
  calls.length = 0;
  const p2 = await call('publish', owner({ id: V2, caption: long, platforms: ['threads'] }));
  await call('status', owner({ request: p2.body.request }));
  assert.equal(new URLSearchParams(String(calls.find((c) => c.url.endsWith('/th1/threads')).body)).get('text'), want);
});

test('٦. Threads: التوكن يُجدَّد قبل انتهائه بأسبوع (والفشل يبقي الصالح)، والمنتهي «يحتاج ربط» بسبب expired', async () => {
  thOn();
  const enc = require(rp('api/_lib/_emailCrypto.js'));
  const net = require(rp('api/_lib/social-net.js'));
  kv.set('socnet:cred:threads', enc.encrypt(JSON.stringify({ access: 'TH-LONG', exp: Date.now() + 3 * 86400000, sub: 'th1', at: 1 })));
  routes = { 'graph.threads.net/refresh_access_token': { status: 200, body: { access_token: 'TH-NEW', expires_in: 5184000 } } };
  calls.length = 0;
  const c = await net.token('threads');
  assert.equal(c.access, 'TH-NEW');
  assert.equal(new URL(calls[0].url).searchParams.get('grant_type'), 'th_refresh_token');
  kv.set('socnet:cred:threads', enc.encrypt(JSON.stringify({ access: 'TH-LONG', exp: Date.now() + 3 * 86400000, sub: 'th1', at: 1 })));
  routes = { 'graph.threads.net/refresh_access_token': { status: 400, body: { error: { message: 'x', code: 190 } } } };
  assert.equal((await net.token('threads')).access, 'TH-LONG', 'فشل التجديد لا يُسقط الصالح');
  calls.length = 0;
  kv.set('socnet:cred:threads', enc.encrypt(JSON.stringify({ access: 'TH-LONG', exp: Date.now() + 30 * 86400000, sub: 'th1', at: 1 })));
  assert.equal((await net.token('threads')).access, 'TH-LONG'); assert.equal(calls.length, 0, 'بعيد عن الانتهاء: لا تجديد');
  kv.set('socnet:cred:threads', enc.encrypt(JSON.stringify({ access: 'TH-LONG', exp: Date.now() - 1000, sub: 'th1', at: 1 })));
  assert.equal(await net.token('threads'), null);
  const a = await call('accounts', owner());
  assert.ok(a.body.reauth.includes('threads')); assert.equal(a.body.whyBy.threads, 'expired');
});

test('٦-ب. v-socnet-dead: Threads يرفض التوكن (١٩٠) ← «يحتاج ربط»؛ وتيليجرام يرفض مفتاح البوت (٤٠١) ← فشل بلا فكّ ربط المالك', async () => {
  thOn(); tgOn();
  const enc = require(rp('api/_lib/_emailCrypto.js'));
  kv.set('socnet:cred:threads', enc.encrypt(JSON.stringify({ access: 'TH-LONG', exp: Date.now() + 30 * 86400000, sub: 'th1', at: 1 })));
  kv.set('socnet:cred:telegram', enc.encrypt(JSON.stringify({ chat: '555', at: 1 })));
  kv.delete('socnet:bad:threads'); kv.delete('socnet:bad:telegram');
  const V = 'c7'.repeat(12);
  kv.set('socpub:file:' + V, 'https://v3.fal.media/files/a.mp4');
  routes = {
    'v3.fal.media/files/a.mp4': { status: 200, bytes: Buffer.alloc(3000, 1) },
    'graph.threads.net/v1.0/th1/threads': { status: 400, body: { error: { message: 'Error validating access token', type: 'OAuthException', code: 190 } } },
    'api.telegram.org/bottg-bot-token-x/sendVideo': { status: 401, body: { ok: false, error_code: 401, description: 'Unauthorized' } },
  };
  const pub = await call('publish', owner({ id: V, caption: 'x', platforms: ['threads', 'telegram'] }));
  const st = await call('status', owner({ request: pub.body.request }));
  const by = Object.fromEntries(st.body.results.map((x) => [x.platform, [x.state, x.error]]));
  assert.deepEqual(by.threads, ['fail', 'box-e400-190']);
  assert.equal(by.telegram[0], 'fail'); assert.match(by.telegram[1], /^send-e401/);
  const a = await call('accounts', owner());
  assert.ok(a.body.reauth.includes('threads') && a.body.connect.includes('threads') && !a.body.on.includes('threads'), 'Threads يحتاج ربط');
  assert.equal(a.body.whyBy.threads, 'expired');
  assert.ok(a.body.on.includes('telegram'), 'مفتاح البوت شأن الخادم — ربط المالك باقٍ');
  kv.delete('socnet:bad:threads');
});

test('٧. اللوحة والبوت: الأسماء والشعاران ورجوع Threads في اللوحة، والوسم مرفوع؛ والبوت لا يرسل لجوّال المالك تلقائيًّا', () => {
  const v = read('js/video.js');
  assert.match(v, /telegram:'Telegram',whatsapp:'WhatsApp'/);
  assert.match(v, /,telegram:\["#fff","M[^"]+","#26A5E4"\],whatsapp:\["#25D366","M[^"]+","#fff"\]\};\n/);
  assert.match(v, /var bp=\/\^\(linkedin\|youtube\|tiktok\|x\|threads\)-\/\.exec\(bk\);/);
  const tag = /src="\/js\/video\.js\?v=(\d+)"/.exec(read('index.html'));
  assert.ok(tag && Number(tag[1]) >= 479, 'وسم video.js: ' + (tag && tag[1]));
  assert.match(read('scripts/social-bot.mjs'), /export const DIRECT_AUTO = \['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin'\];/);
  assert.ok(!SECRETS.test(con.join('\n').replace(/<url>/g, '')), 'لا توكن ولا سرّ في السجلّ');
});
