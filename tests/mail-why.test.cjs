// tests/mail-why.test.cjs — v-mail-why (المالك ١٠ ديسمبر: «شوفلي المحادثات ماوصلت على الايميل ولا اي شي»).
// الكود يرسل (أُعيد إنتاج المسار كاملًا محلّيًّا)، والعطل في ما لا يُرى من المستودع. فصار التطبيق يقول السبب بدل السكوت:
// (١) رفض مزوّد البريد يُسجَّل باسمه ونصّه (لا «resend_403» وحده)، والعناوين مخفيّة؛ (٢) زرّ «جرّب البريد والإشعار» في لوحة المالك
// يرسل إيميل تجربة وإشعار تجربة ويعرض الردّ نفسه ومعناه ونتيجة آخر جرد يوميّ؛ (٣) اشتراك إشعار المالك المنتهي (404/410) يُحذف ويُسمّى
// «gone» لا «no-subscription»؛ (٤) الجرد اليوميّ يحفظ نتيجته؛ (٥) عطب الحذف بعد إرسال ناجح لا يوقف بقيّة الأيّام.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');

process.env.AUTH_SECRET = 'mail-why-secret';
process.env.MONITOR_KEY = 'mail-why-monitor-key-0123456789';
process.env.RESEND_API_KEY = 'test-resend-key';
process.env.OWNER_NOTIFY_EMAIL = 'owner@example.com';
for (const k of ['MAIL_FROM', 'CRON_SECRET', 'CHAT_MAIL', 'OWNER_LIVE', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'OWNER_USERNAMES', 'OWNER_USERNAME', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']) delete process.env[k];

const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
/* استبدال مؤقّت لوحدة في الكاش ثمّ إرجاعها (كلّ اختبار يرى الوحدات الحقيقيّة إلّا ما يستبدله) */
const swap = (f, exports) => {
  const k = rp(f); const old = require.cache[k];
  require.cache[k] = { id: k, filename: k, loaded: true, exports };
  return () => { if (old) require.cache[k] = old; else delete require.cache[k]; };
};

/* سجلّ الأخطاء مزيّف قبل تحميل auth.js (يأخذ logError عند التحميل) */
const logged = [];
swap('api/_lib/log-error.js', { logError: (where, e) => { logged.push(where + ' | ' + String((e && e.message) || e)); } });
const auth = require(rp('api/_lib/auth.js'));

test('١ — sendMail: رفض المزوّد يُسجَّل باسم الخطأ ونصّه من جسم الردّ، والعنوان مخفيّ، والنتيجة تحمل السبب', async () => {
  const save = global.fetch;
  try {
    logged.length = 0;
    global.fetch = async () => new Response(JSON.stringify({ statusCode: 403, name: 'validation_error', message: 'You can only send testing emails to your own email address (omran.real@gmail.com). To send emails to other recipients, please verify a domain' }), { status: 403 });
    const res = {};
    assert.equal(await auth.sendMail('owner@example.com', 's', '<p>x</p>', { result: res }), false);
    assert.equal(res.status, 403);
    assert.match(res.why, /^validation_error: You can only send testing emails to your own email address \(o\*\*\*@gmail\.com\)/);
    assert.equal(logged.length, 1);
    assert.match(logged[0], /^auth:mail \| resend_403 validation_error: You can only send testing emails/);
    assert.ok(!logged[0].includes('omran.real') && !res.why.includes('omran.real'), 'العنوان لا يُكتب في السجلّ');
    assert.ok(res.why.length <= 160);

    /* جسم ليس JSON: النصّ نفسه سطرًا واحدًا */
    logged.length = 0;
    global.fetch = async () => new Response('Unauthorized\n  bad key', { status: 401 });
    const r2 = {};
    assert.equal(await auth.sendMail('owner@example.com', 's', 'x', { result: r2 }), false);
    assert.equal(r2.why, 'Unauthorized bad key');
    assert.equal(logged[0], 'auth:mail | resend_401 Unauthorized bad key');

    /* جسم لا يُقرأ: الرمز وحده كما كان */
    logged.length = 0;
    global.fetch = async () => ({ ok: false, status: 500, text: async () => { throw new Error('stream'); } });
    const r3 = {};
    assert.equal(await auth.sendMail('owner@example.com', 's', 'x', { result: r3 }), false);
    assert.equal(r3.status, 500); assert.ok(!('why' in r3));
    assert.equal(logged[0], 'auth:mail | resend_500');

    /* نجاح: الجسم لا يُقرأ ولا سجلّ */
    logged.length = 0;
    let readBody = false;
    global.fetch = async () => ({ ok: true, status: 200, text: async () => { readBody = true; return '{}'; } });
    assert.equal(await auth.sendMail('owner@example.com', 's', 'x'), true);
    assert.equal(readBody, false); assert.equal(logged.length, 0);
  } finally { global.fetch = save; }
});

test('٢ — maskEmails يخفي اسم العنوان ويبقي النطاق', () => {
  assert.equal(auth.maskEmails('to a.b+c@mail.example.co and x@y.io'), 'to a***@mail.example.co and x***@y.io');
  assert.equal(auth.maskEmails('لا عنوان'), 'لا عنوان');
  assert.equal(auth.maskEmails(null), '');
});

function fakeKv(init) {
  const store = new Map(Object.entries(init || {}));
  const ops = [];
  return {
    store, ops,
    kvGetJSON: async (k) => (store.has(k) ? store.get(k) : null),
    kvPutJSON: async (k, v) => { ops.push('PUT ' + k); store.set(k, v); },
    kvDel: async (k) => { ops.push('DEL ' + k); store.delete(k); },
    kvIncr: async (k) => { const n = (Number(store.get(k)) || 0) + 1; store.set(k, n); return n; },
    kvExpire: async () => 1,
    kvSetIfAbsent: async (k, v) => { if (store.has(k)) return false; store.set(k, v); return true; },
  };
}

test('٣ — pushToOwners: 410/404 يُحذف ويُسمّى gone، وغيره push-failed برمزه، والنداء بمهلة ١٠ ث', async () => {
  const alert = require(rp('api/_lib/_owner-alert.js'));
  const env = { VAPID_PUBLIC_KEY: 'pub', VAPID_PRIVATE_KEY: 'priv' };
  const SUB = 'db/push-subs/omran.json';
  const opts = [];
  const wp = (code) => ({ setVapidDetails() {}, async sendNotification(sub, payload, o) { opts.push(o); if (code) { const e = new Error('push ' + code); e.statusCode = code; throw e; } } });

  let kv = fakeKv({ [SUB]: { endpoint: 'https://push.example/1' } });
  assert.deepEqual(await alert.pushToOwners({ title: 't' }, { env, kv, webpush: wp(410), owners: ['omran'] }), { sent: 0, reason: 'gone' });
  assert.ok(kv.ops.includes('DEL ' + SUB) && !kv.store.has(SUB), 'المنتهي يُحذف');
  assert.deepEqual(await alert.pushToOwners({ title: 't' }, { env, kv, webpush: wp(0), owners: ['omran'] }), { sent: 0, reason: 'no-subscription' }, 'بعد الحذف: لا اشتراك');

  kv = fakeKv({ [SUB]: { endpoint: 'https://push.example/1' } });
  assert.deepEqual(await alert.pushToOwners({ title: 't' }, { env, kv, webpush: wp(404), owners: ['omran'] }), { sent: 0, reason: 'gone' });

  kv = fakeKv({ [SUB]: { endpoint: 'https://push.example/1' } });
  assert.deepEqual(await alert.pushToOwners({ title: 't' }, { env, kv, webpush: wp(500), owners: ['omran'] }), { sent: 0, reason: 'push-failed', status: 500 });
  assert.ok(kv.store.has(SUB), 'عطب عابر لا يحذف الاشتراك');

  kv = fakeKv({ [SUB]: { endpoint: 'https://push.example/1' } });
  assert.deepEqual(await alert.pushToOwners({ title: 't' }, { env, kv, webpush: wp(0), owners: ['omran', 'nobody'] }), { sent: 1, reason: 'ok' });
  assert.ok(opts.every((o) => o && o.timeout === 10000), 'مهلة ١٠ ث في كلّ نداء');

  /* KV بلا kvDel (مزيّفات قديمة) لا يرمي */
  const bare = fakeKv({ [SUB]: { endpoint: 'https://push.example/1' } }); delete bare.kvDel;
  assert.equal((await alert.pushToOwners({ title: 't' }, { env, kv: bare, webpush: wp(410), owners: ['omran'] })).reason, 'gone');
});

function fakeAuth(behave) {
  const calls = [];
  return {
    calls,
    escapeHtml: auth.escapeHtml,
    maskEmails: auth.maskEmails,
    sendMail: async (to, subject, html, o) => { calls.push({ to, subject, html }); return behave(o && o.result); },
  };
}

test('٤ — mail-check: إيميل تجربة وإشعار تجربة وردّ المزوّد نفسه، والمتغيّرات حضورًا لا قيمًا', async () => {
  const MC = require(rp('api/_lib/mail-check.js'));
  const LAST = require(rp('api/_lib/email-sweep.js')).LAST_KEY;
  const env = { RESEND_API_KEY: 'secret-key-value', OWNER_NOTIFY_EMAIL: 'owner.box@hotmail.com', VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'q' };
  const push = async () => ({ sent: 1, reason: 'ok' });
  const lastRun = { at: '2026-12-10T03:24:00.000Z', chats: { sent: 1, days: [{ day: '2026-12-09', count: 5, ok: true }] }, inbox: { sent: 0, reason: 'empty' } };

  /* نجاح */
  let a = fakeAuth((r) => { r.status = 200; return true; });
  let out = await MC.run({ env, kv: fakeKv({ [LAST]: lastRun }), auth: a, push, now: Date.UTC(2026, 11, 10, 9) });
  assert.equal(out.ok, true);
  assert.deepEqual(out.mail, { ok: true, status: 200, why: '', error: '', to: 'o***@hotmail.com' });
  assert.equal(a.calls.length, 1); assert.equal(a.calls[0].to, 'owner.box@hotmail.com', 'إلى OWNER_NOTIFY_EMAIL نفسه');
  assert.match(a.calls[0].subject, /تجربة بريد om ai/);
  assert.deepEqual(out.push, { sent: 1, reason: 'ok', status: 0 });
  assert.deepEqual(out.last, lastRun);
  assert.equal(out.sender, 'resend.dev', 'المرسل الافتراضيّ');
  assert.deepEqual(out.keys, { resend: true, ownerEmail: true, mailFrom: false, chatMail: true, ownerLive: true, vapid: true, cronSecret: false });
  const json = JSON.stringify(out);
  assert.ok(!json.includes('secret-key-value') && !json.includes('owner.box'), 'لا مفتاح ولا عنوان كامل في الردّ');

  /* رفض: الرمز والسبب كما قالهما المزوّد */
  a = fakeAuth((r) => { r.status = 403; r.why = 'validation_error: You can only send testing emails to your own email address'; return false; });
  out = await MC.run({ env, kv: fakeKv(), auth: a, push });
  assert.equal(out.mail.ok, false); assert.equal(out.mail.status, 403);
  assert.match(out.mail.why, /testing emails/);
  assert.equal(out.last, null);

  /* مهلة أو شبكة: لا رمز، والخطأ باسمه */
  a = fakeAuth((r) => { r.error = 'TimeoutError'; return false; });
  out = await MC.run({ env, kv: fakeKv(), auth: a, push });
  assert.equal(out.mail.status, 0); assert.equal(out.mail.error, 'TimeoutError');

  /* متغيّر ناقص: لا إرسال، والسبب باسمه؛ والإشعار يُجرَّب مع ذلك */
  let pushed = 0;
  const countPush = async () => { pushed++; return { sent: 0, reason: 'gone' }; };
  a = fakeAuth(() => true);
  out = await MC.run({ env: { OWNER_NOTIFY_EMAIL: 'o@x.com' }, kv: fakeKv(), auth: a, push: countPush });
  assert.deepEqual(out.mail, { ok: false, reason: 'no-key' }); assert.equal(a.calls.length, 0);
  assert.equal(out.push.reason, 'gone'); assert.equal(pushed, 1);
  out = await MC.run({ env: { RESEND_API_KEY: 'k' }, kv: fakeKv(), auth: a, push: countPush });
  assert.deepEqual(out.mail, { ok: false, reason: 'no-owner-email' }); assert.equal(a.calls.length, 0);

  /* الإطفاء والمرسل الموثَّق */
  out = await MC.run({ env: Object.assign({}, env, { CHAT_MAIL: 'off', OWNER_LIVE: ' OFF ', MAIL_FROM: 'om ai <hi@Omai.App>' }), kv: fakeKv(), auth: fakeAuth(() => true), push });
  assert.equal(out.keys.chatMail, false); assert.equal(out.keys.ownerLive, false); assert.equal(out.keys.mailFrom, true);
  assert.equal(out.sender, 'omai.app');

  /* الإشعار يرمي: لا يسقط الفحص */
  out = await MC.run({ env, kv: fakeKv(), auth: fakeAuth(() => true), push: async () => { throw new Error('x'); } });
  assert.equal(out.ok, true); assert.equal(out.push.reason, 'error');
});

test('٥ — mail-check: سقف ٦ تجارب في الساعة (حصّة البريد نفسها ترسل رموز الدخول)، وعطب العدّاد لا يُسكت الفحص', async () => {
  const MC = require(rp('api/_lib/mail-check.js'));
  const env = { RESEND_API_KEY: 'k', OWNER_NOTIFY_EMAIL: 'o@x.com' };
  const kv = fakeKv();
  const a = fakeAuth(() => true);
  const now = Date.UTC(2026, 11, 10, 9, 5);
  for (let i = 0; i < MC.HOUR_CAP; i++) assert.equal((await MC.run({ env, kv, auth: a, push: async () => ({ sent: 0 }), now })).ok, true);
  const over = await MC.run({ env, kv, auth: a, push: async () => ({ sent: 0 }), now });
  assert.equal(over.ok, false); assert.equal(over.error, 'too_many');
  assert.equal(a.calls.length, MC.HOUR_CAP, 'السابع لا يرسل');
  assert.equal((await MC.run({ env, kv, auth: a, push: async () => ({ sent: 0 }), now: now + 3600e3 })).ok, true, 'ساعة جديدة');
  const broken = fakeKv(); broken.kvIncr = async () => { throw new Error('down'); };
  assert.equal((await MC.run({ env, kv: broken, auth: fakeAuth(() => true), push: async () => ({ sent: 0 }) })).ok, true);
  const nul = fakeKv(); nul.kvIncr = async () => null; // Upstash: أمر رُفض = null بلا رمي
  assert.equal((await MC.run({ env, kv: nul, auth: fakeAuth(() => true), push: async () => ({ sent: 0 }) })).ok, true);
});

test('٦ — health ?mailtest=1: لجلسة المالك وحدها (MONITOR_KEY في ورك فلوهات مستودع علنيّ لا يرسل بريدًا)', async () => {
  const ran = [];
  const restore = [
    swap('api/_lib/mail-check.js', { run: async () => { ran.push(1); return { ok: true, mail: { ok: true } }; } }),
    swap('api/_lib/kv.js', { kvGetJSON: async () => null, kvPutJSON: async () => {}, kvPipeline: async () => [] }),
  ];
  const hk = rp('api/_lib/health.js'); const oldH = require.cache[hk]; delete require.cache[hk];
  try {
    const health = require(hk);
    const call = (query) => new Promise((resolve) => {
      const res = { code: 200, setHeader() {}, status(c) { this.code = c; return this; }, json(j) { resolve({ code: this.code, j }); }, end() { resolve({ code: this.code }); } };
      health({ method: 'GET', query, headers: {} }, res);
    });
    const p = Buffer.from(JSON.stringify({ u: 'omran', exp: Date.now() + 3600e3 })).toString('base64url');
    const token = p + '.' + crypto.createHmac('sha256', process.env.AUTH_SECRET).update(p).digest('base64url');
    const byKey = await call({ key: process.env.MONITOR_KEY, mailtest: '1' });
    assert.equal(byKey.code, 403); assert.equal(byKey.j.error, 'owner_session_required'); assert.equal(ran.length, 0);
    assert.equal((await call({ mailtest: '1' })).code, 401);
    const own = await call({ token, mailtest: '1' });
    assert.equal(own.code, 200); assert.deepEqual(own.j, { ok: true, mail: { ok: true } }); assert.equal(ran.length, 1);
  } finally { restore.forEach((f) => f()); if (oldH) require.cache[hk] = oldH; else delete require.cache[hk]; }
});

test('٧ — email-sweep يحفظ نتيجة آخر جرد فعليّ: الأعداد والأسباب وحدها، والخطأ نصًّا', async () => {
  const sweepPath = 'api/_lib/email-sweep.js';
  const kv = fakeKv();
  let chatsImpl = async () => ({ sent: 1, days: [{ day: '2026-12-09', count: 12, users: 4, ok: true, images: 2 }, { day: '2026-12-08', count: 3, users: 1, ok: false, reason: 'thumb-read' }] });
  const restore = [
    swap('api/_lib/kv.js', kv),
    swap('api/_lib/chat-mail.js', { dailyDigest: (o) => chatsImpl(o) }),
    swap('api/_lib/owner-inbox.js', { dailyDigest: async () => ({ sent: false, reason: 'empty' }) }),
    swap('api/_lib/auth.js', { sweepUnverifiedEmails: async () => ({ scanned: 0 }) }),
  ];
  const sk = rp(sweepPath); const oldS = require.cache[sk]; delete require.cache[sk];
  try {
    const sweep = require(sk);
    const call = () => new Promise((resolve) => {
      const res = { code: 200, setHeader() {}, status(c) { this.code = c; return this; }, json(j) { resolve({ code: this.code, j }); } };
      sweep({ method: 'GET', headers: {} }, res);
    });
    assert.deepEqual((await call()).j, { ok: true, ran: true });
    const last = kv.store.get(sweep.LAST_KEY);
    assert.ok(last && /^\d{4}-\d\d-\d\dT/.test(last.at));
    assert.deepEqual(last.chats, { sent: 1, reason: undefined, days: [{ day: '2026-12-09', count: 12, ok: true, reason: undefined, status: undefined, why: undefined }, { day: '2026-12-08', count: 3, ok: false, reason: 'thumb-read', status: undefined, why: undefined }] });
    assert.deepEqual(last.inbox, { sent: 0, reason: 'empty', days: undefined });
    /* الجرد المكرّر خلال القفل لا يكتب فوق النتيجة */
    kv.store.set(sweep.LAST_KEY, 'kept');
    assert.deepEqual((await call()).j, { ok: true, ran: false });
    assert.equal(kv.store.get(sweep.LAST_KEY), 'kept');
    /* الخطأ نصًّا */
    kv.store.delete('db/email-sweep/lock');
    chatsImpl = async () => { throw new Error('Upstash pipeline error: HTTP 503'); };
    assert.deepEqual((await call()).j, { ok: true, ran: true });
    assert.deepEqual(kv.store.get(sweep.LAST_KEY).chats, { error: 'Upstash pipeline error: HTTP 503' });
  } finally { restore.forEach((f) => f()); if (oldS) require.cache[sk] = oldS; else delete require.cache[sk]; }
  /* compactRun لا يحمل اسم مستخدم ولا نصّ محادثة ولو وصلاه */
  const c = require(rp(sweepPath)).compactRun({ at: 'x', chats: { sent: 1, days: [{ day: '2026-12-09', count: 1, ok: true, users: 1, u: 'sara', q: 'سرّ' }] }, inbox: null });
  assert.ok(!JSON.stringify(c).includes('sara') && !JSON.stringify(c).includes('سرّ'));
});

test('٨ — chat-mail: عطب الحذف بعد إرسال ناجح لا يوقف بقيّة الأيّام (كان يرمي من dailyDigest فلا يُرسل الأمس)', async () => {
  const CM = require(rp('api/_lib/chat-mail.js'));
  const now = Date.UTC(2026, 11, 10, 3, 23);
  const days = [3, 2, 1].map((d) => CM.uaeDay(now - d * 86400000));
  const lists = { [days[0]]: [JSON.stringify({ t: now - 3 * 86400000, u: 'sara', q: 'أوّل' })], [days[2]]: [JSON.stringify({ t: now - 86400000, u: 'ali', q: 'الأمس' })] };
  const kv = {
    kvPipeline: async (cmds) => {
      if (cmds.some((c) => c[0] === 'DEL')) throw new Error('Upstash pipeline error: HTTP 503');
      return cmds.map((c) => (c[0] === 'LRANGE' ? (lists[String(c[1]).slice(CM.DAY_PREFIX.length)] || []) : null));
    },
  };
  const mails = [];
  const out = await CM.dailyDigest({ env: { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' }, kv, now, sendMail: async (to, subject) => { mails.push(subject); return true; }, getUser: async () => null });
  assert.equal(out.sent, 2, JSON.stringify(out));
  assert.equal(mails.length, 2);
  assert.ok(mails[1].includes(days[2]), 'الأمس أُرسل بعد عطب حذف أقدم يوم');
  assert.ok(logged.some((l) => l.startsWith('chat-mail:day-del')), 'العطب مسجَّل');
});

test('٩ — زرّ «جرّب البريد والإشعار»: الزرّ والنداء والنصوص الـ٢٢ بالـ١٤ لغة ووسما التحميل', () => {
  const ps = read('js/partials-settings.js');
  assert.match(ps, /id="adminMailCheckBtn" onclick="mailPushCheck\(\)"[^>]*data-i18n="ownerMailCheck"/);
  /* الوسمان ارتفعا عن آخر قيمة قبل هذا الزرّ (الرقم يُقرأ من الملفّ لا يُثبَّت — سقّاطة البنية) */
  assert.ok(Number((read('index.html').match(/partials-settings\.js\?v=(\d+)/) || [])[1]) > 715, 'وسم partials-settings');
  assert.ok(Number((read('js/app-04-i18n-state.js').match(/'i18n\/' \+ lg \+ '\.js\?v=(\d+)'/) || [])[1]) > 814, 'وسم ملفّات اللغات');
  const v = read('js/app-11-video.js');
  assert.ok(v.includes("fetch('/api/system?action=health&mailtest=1&token='"));
  assert.ok(read('js/app.late.js').includes('window.mailPushCheck = async function'), 'في الحزمة المؤجّلة مع بقيّة أدوات المالك');
  const KEYS = ['ownerMailCheck', 'ownerMailRunning', 'ownerMailFail', 'ownerMailTooMany', 'ownerMailSent', 'ownerMailRefused', 'ownerMailNoAnswer', 'ownerMailMissing', 'ownerMailHintSender', 'ownerMailHintKey', 'ownerMailHintQuota', 'ownerMailHintDomain', 'ownerMailOff', 'ownerPushSent', 'ownerPushNone', 'ownerPushGone', 'ownerPushFailed', 'ownerDigestNever', 'ownerDigestLast', 'ownerDigestEmpty', 'ownerDigestOff', 'ownerMailTemp'];
  for (const k of KEYS.slice(1)) assert.ok(v.includes("'" + k + "'"), 'مستعمل: ' + k); // ownerMailCheck نصّ الزرّ نفسه (data-i18n أعلاه)
  /* القاموس الحقيقيّ: ar وen من app-03، والاثنتا عشرة من i18n/*.js */
  /* app-03 فيه كود غير القاموس: التعريف وإضافات Object.assign(I18N وحدها (نمط auth-a11y) */
  const DATA = read('js/app-03-i18n-data.js');
  const ast = require('acorn').parse(DATA, { ecmaVersion: 'latest', sourceType: 'script' });
  const parts = ast.body.filter((n) => (n.type === 'VariableDeclaration' && n.declarations.some((d) => d.id && d.id.name === 'I18N'))
    || (n.type === 'ExpressionStatement' && DATA.slice(n.start, n.start + 18).startsWith('Object.assign(I18N'))).map((n) => DATA.slice(n.start, n.end));
  const core = {}; vm.createContext(core); vm.runInContext(parts.join('\n') + '\nthis.I18N = I18N;', core);
  const I18N = core.I18N;
  for (const lg of ['bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh']) {
    const sb = { I18N: {} }; sb.window = sb; sb.self = sb; vm.createContext(sb);
    vm.runInContext(read('i18n/' + lg + '.js'), sb);
    I18N[lg] = Object.assign({}, I18N[lg] || {}, sb.I18N[lg]);
  }
  const langs = ['ar', 'en', 'bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh'];
  const ph = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join(',');
  for (const lg of langs) for (const k of KEYS) {
    const s = I18N[lg] && I18N[lg][k];
    assert.ok(typeof s === 'string' && s.trim(), lg + '.' + k);
    assert.equal(ph(s), ph(I18N.ar[k]), 'المتغيّرات نفسها: ' + lg + '.' + k);
    assert.doesNotMatch(s, /resend|claude|gemini|openai|gpt/i, 'لا اسم مزوّد: ' + lg + '.' + k);
  }
});

/* واجهة النتيجة: الدالّة الحقيقيّة من app-11-video.js في سياق مصغّر (oT يعيد المفتاح ومتغيّراته) */
function loadCheck(resp) {
  const src = read('js/app-11-video.js');
  const a = src.indexOf('  window.mailPushCheck = async function(){');
  const b = src.indexOf('  /* v-media-purge:', a);
  assert.ok(a > 0 && b > a);
  const box = { textContent: '' };
  const ctx = {
    window: {}, document: { getElementById: (id) => (id === 'adminHealthBox' ? box : null) },
    ownerToken: () => 'om-cookie', fetch: async (u) => { ctx.url = u; return { ok: resp.status ? resp.status < 400 : true, status: resp.status || 200, json: async () => resp.body }; },
    oT: (k, p) => k + (p ? JSON.stringify(p) : ''), oLtr: (s) => String(s), oShow() {}, oErr: (e) => String(e && e.message || e),
    Date,
  };
  vm.runInNewContext(src.slice(a, b), ctx);
  return { run: async () => { await ctx.window.mailPushCheck(); return box.textContent; }, ctx };
}

test('١٠ — نتيجة الزرّ: لكلّ ردّ معناه (مرسل الاختبار، المفتاح، الحصّة، متغيّر ناقص، اشتراك منتهٍ، آخر جرد)', async () => {
  const base = (mail, push, last, keys, sender) => ({ body: { ok: true, keys: Object.assign({ chatMail: true, ownerLive: true }, keys || {}), sender: sender || 'resend.dev', mail, push: push || { sent: 1, reason: 'ok' }, last: last === undefined ? null : last } });
  let t = await loadCheck(base({ ok: false, status: 403, why: 'validation_error: You can only send testing emails to your own email address (o***@gmail.com)' })).run();
  assert.match(t, /ownerMailRefused\{"status":403\}/); assert.match(t, /testing emails/); assert.match(t, /ownerMailHintSender/);
  assert.match(t, /ownerPushSent/); assert.match(t, /ownerDigestNever/);
  t = await loadCheck(base({ ok: false, status: 401, why: 'validation_error: API key is invalid' })).run();
  assert.match(t, /ownerMailHintKey/); assert.doesNotMatch(t, /ownerMailHintSender/);
  t = await loadCheck(base({ ok: false, status: 403, why: 'restricted_api_key: This API key is restricted to only send emails' }, null, null, null, 'omai.app')).run();
  assert.match(t, /ownerMailHintKey/, 'مفتاح مقيّد على نطاق موثَّق = المفتاح');
  t = await loadCheck(base({ ok: false, status: 429, why: 'daily_quota_exceeded: You have reached your daily email sending quota' })).run();
  assert.match(t, /ownerMailHintQuota/);
  t = await loadCheck(base({ ok: false, status: 403, why: 'validation_error: The omai.app domain is not verified' }, null, null, null, 'omai.app')).run();
  assert.match(t, /ownerMailHintDomain/);
  t = await loadCheck(base({ ok: false, reason: 'no-owner-email' }, { sent: 0, reason: 'gone' }, null, { chatMail: false, ownerLive: false })).run();
  assert.match(t, /ownerMailMissing\{"name":"OWNER_NOTIFY_EMAIL"\}/); assert.match(t, /ownerPushGone/);
  assert.match(t, /ownerMailOff\{"name":"CHAT_MAIL=off"\}/); assert.match(t, /ownerMailOff\{"name":"OWNER_LIVE=off"\}/);
  t = await loadCheck(base({ ok: false, status: 0, error: 'TimeoutError' }, { sent: 0, reason: 'no-subscription' })).run();
  assert.match(t, /ownerMailNoAnswer/); assert.match(t, /TimeoutError/); assert.match(t, /ownerPushNone/);
  t = await loadCheck(base({ ok: true, status: 200, to: 'o***@hotmail.com' }, { sent: 0, reason: 'no-vapid' }, { at: '2026-12-10T03:24:00.000Z', chats: { sent: 1, days: [{ day: '2026-12-08', count: 4, ok: false, reason: 'thumb-read' }, { day: '2026-12-09', count: 9, ok: true }] } })).run();
  assert.match(t, /ownerMailSent\{"to":"o\*\*\*@hotmail\.com"\}/); assert.match(t, /ownerPushFailed\{"why":"VAPID_PUBLIC_KEY \/ VAPID_PRIVATE_KEY"\}/);
  assert.match(t, /ownerDigestLast\{"at":"[^"]+","n":1\}/); assert.match(t, /2026-12-08: 4 ✗ \(thumb-read\)/); assert.match(t, /2026-12-09: 9 ✓/);
  t = await loadCheck(base({ ok: true, status: 200, to: 'x' }, null, { at: '2026-12-10T03:24:00.000Z', chats: { sent: 0, reason: 'empty' } })).run();
  assert.match(t, /ownerDigestEmpty/);
  t = await loadCheck(base({ ok: true, status: 200, to: 'x' }, null, { at: '2026-12-10T03:24:00.000Z', chats: { sent: 0, reason: 'off' } })).run();
  assert.match(t, /ownerDigestOff/);
  t = await loadCheck(base({ ok: true, status: 200, to: 'x' }, null, { at: '2026-12-10T03:24:00.000Z', chats: { error: 'Upstash pipeline error: HTTP 503' } })).run();
  assert.match(t, /ownerDigestLast[\s\S]*Upstash pipeline error/);
  t = await loadCheck({ status: 200, body: { ok: false, error: 'too_many' } }).run();
  assert.match(t, /ownerMailTooMany/);
  const l = loadCheck({ status: 403, body: { error: 'owner_session_required' } });
  t = await l.run();
  assert.match(t, /ownerMailFail \(403\)/);
  assert.match(l.ctx.url, /mailtest=1&token=om-cookie$/);
});

test('١١ — المراجعة العدائيّة: لا يُحذف اشتراك تجدّد أثناء الطلب، ويوم الجرد المرفوض يحمل سببه، و٤٢٩ العابر ليس «حصّة»، ولا ضغطة ثانية أثناء الأولى', async () => {
  /* (أ) 410 للاشتراك القديم بعد أن سجّل التطبيق جهازًا جديدًا في السجلّ نفسه: الجديد يبقى */
  const alert = require(rp('api/_lib/_owner-alert.js'));
  const SUB = 'db/push-subs/omran.json';
  const kv = fakeKv({ [SUB]: { endpoint: 'https://push.example/old' } });
  const wp = { setVapidDetails() {}, async sendNotification() { kv.store.set(SUB, { endpoint: 'https://push.example/new' }); const e = new Error('gone'); e.statusCode = 410; throw e; } };
  assert.equal((await alert.pushToOwners({ title: 't' }, { env: { VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'q' }, kv, webpush: wp, owners: ['omran'] })).reason, 'gone');
  assert.deepEqual(kv.store.get(SUB), { endpoint: 'https://push.example/new' }, 'الاشتراك الجديد باقٍ');
  assert.ok(!kv.ops.includes('DEL ' + SUB));

  /* (ب) يوم بلا صور رفضه المزوّد: الرمز والسبب في نتيجة الجرد، وcompactRun يحفظهما (السبب ≤١٦٠) */
  const CM = require(rp('api/_lib/chat-mail.js'));
  const now = Date.UTC(2026, 11, 10, 3, 23);
  const y = CM.uaeDay(now - 86400000), y2 = CM.uaeDay(now - 2 * 86400000);
  const lists = { [y2]: [JSON.stringify({ t: now - 2 * 86400000, u: 'sara', q: 'أوّل' })], [y]: [JSON.stringify({ t: now - 86400000, u: 'zayed77', q: 'الأمس' })] };
  const kv2 = { kvPipeline: async (cmds) => cmds.map((c) => (c[0] === 'LRANGE' ? (lists[String(c[1]).slice(CM.DAY_PREFIX.length)] || []) : null)) };
  const WHY = 'validation_error: You can only send testing emails to your own email address (o***@gmail.com). ' + 'x'.repeat(200);
  let n = 0;
  const out = await CM.dailyDigest({ env: { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' }, kv: kv2, now, getUser: async () => null,
    sendMail: async (to, subject, html, o) => { n++; if (n === 1) { o.result.status = 403; o.result.why = WHY; } else o.result.error = 'TimeoutError'; return false; } });
  assert.equal(out.sent, 0);
  const d1 = out.days.find((x) => x.day === y2), d2 = out.days.find((x) => x.day === y);
  assert.equal(d1.status, 403); assert.equal(d1.why, WHY.slice(0, 160));
  assert.equal(d2.status, undefined); assert.equal(d2.why, 'TimeoutError', 'مهلة: لا رمز، والسبب اسم الخطأ');
  const c = require(rp('api/_lib/email-sweep.js')).compactRun({ at: 'x', chats: out, inbox: null });
  assert.equal(c.chats.days.find((x) => x.day === y2).status, 403);
  assert.ok(c.chats.days.find((x) => x.day === y2).why.startsWith('validation_error: You can only send testing emails'));
  assert.ok(!JSON.stringify(c).includes('zayed77') && !JSON.stringify(c).includes('الأمس'), 'لا اسم ولا نصّ');

  /* (ج) ٤٢٩ حدّ الطلبات و٥xx: «عابر — جرّب بعد دقيقة»، لا «لا يصل أيّ إيميل» ولا نصيحة الباقة؛ و٤٢٩ «quota» يبقى حصّة */
  const base = (mail, last) => ({ body: { ok: true, keys: { chatMail: true, ownerLive: true }, sender: 'resend.dev', mail, push: { sent: 1, reason: 'ok' }, last: last || null } });
  let t = await loadCheck(base({ ok: false, status: 429, why: 'rate_limit_exceeded: Too many requests. You can only make 2 requests per second.' })).run();
  assert.match(t, /ownerMailTemp\{"status":429\}/); assert.match(t, /rate_limit_exceeded/);
  assert.doesNotMatch(t, /ownerMailRefused|ownerMailHintQuota|ownerMailHintSender/);
  t = await loadCheck(base({ ok: false, status: 503, why: 'application_error: Something went wrong' })).run();
  assert.match(t, /ownerMailTemp\{"status":503\}/); assert.doesNotMatch(t, /ownerMailRefused/);
  t = await loadCheck(base({ ok: false, status: 429, why: 'monthly_quota_exceeded: You have reached your monthly email sending quota' })).run();
  assert.match(t, /ownerMailRefused\{"status":429\}/); assert.match(t, /ownerMailHintQuota/); assert.doesNotMatch(t, /ownerMailTemp/);
  /* سبب يوم الجرد المرفوض يظهر بجانب ✗ */
  t = await loadCheck(base({ ok: true, status: 200, to: 'x' }, { at: '2026-12-10T03:24:00.000Z', chats: { sent: 0, days: [{ day: '2026-12-09', count: 9, ok: false, status: 403, why: 'validation_error: testing emails' }] } })).run();
  assert.match(t, /2026-12-09: 9 ✗ \(403 validation_error: testing emails\)/);

  /* (د) ضغطتان متتاليتان: نداء واحد، والزرّ معطّل حتّى يعود الردّ ثمّ يعود */
  const src = read('js/app-11-video.js');
  const a = src.indexOf('  window.mailPushCheck = async function(){'), b = src.indexOf('  /* v-media-purge:', a);
  const box = { textContent: '' }, btn = { disabled: false };
  let release, fetches = 0;
  const ctx = {
    window: {}, document: { getElementById: (id) => (id === 'adminHealthBox' ? box : id === 'adminMailCheckBtn' ? btn : null) },
    ownerToken: () => 'om', fetch: () => { fetches++; return new Promise((r) => { release = () => r({ ok: true, status: 200, json: async () => base({ ok: true, status: 200, to: 'x' }).body }); }); },
    oT: (k, p) => k + (p ? JSON.stringify(p) : ''), oLtr: (s) => String(s), oShow() {}, oErr: (e) => String(e && e.message || e), Date,
  };
  vm.runInNewContext(src.slice(a, b), ctx);
  const first = ctx.window.mailPushCheck();
  await ctx.window.mailPushCheck();
  assert.equal(fetches, 1, 'الضغطة الثانية لا ترسل'); assert.equal(btn.disabled, true, 'الزرّ معطّل أثناء الفحص');
  release(); await first;
  assert.equal(btn.disabled, false, 'ويعود بعده'); assert.match(box.textContent, /ownerMailSent/);
  const third = ctx.window.mailPushCheck(); release(); await third;
  assert.equal(fetches, 2, 'ضغطة بعد انتهاء الأولى تعمل');
});
