// tests/social-comments.test.cjs — v-auto-reply (طلب المالك ٢ ديسمبر ٢٠٢٦: ردّ تلقائي بالذكاء على تعليقات فيسبوك وإنستغرام).
// كلّ شيء مزيّف: KV في الذاكرة، وfetch يرد على Graph وكلود، وبلا نداء حقيقيّ ولا رصيد.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));

const SECRET = 'app-secret-test';
const VERIFY = 'verify-test';
const PT = 'PAGE-TOKEN-SECRET-123';

let store = new Map();
const kv = {
  kvGetRaw: async (k) => (store.has(k) ? store.get(k) : null),
  kvSetRaw: async (k, v) => { store.set(k, String(v)); },
  kvSetIfAbsent: async (k, v) => { if (store.has(k)) return false; store.set(k, String(v)); return true; },
  kvIncr: async (k) => { const n = Number(store.get(k) || 0) + 1; store.set(k, String(n)); return n; },
  kvExpire: async () => {},
  kvGetJSON: async (k) => (store.has(k) ? JSON.parse(store.get(k)) : null),
  kvPutJSON: async (k, o) => { store.set(k, JSON.stringify(o)); },
  kvDel: async (k) => { store.delete(k); },
};
const stub = (f, exports) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports }; };
stub('api/_lib/kv.js', kv);
stub('api/_lib/social-direct.js', { creds: async () => ({ page: 'PAGE1', ig: 'IG1', token: PT }) });

let calls = [];
let claudeText = 'شكرًا لك!';
let graphFail = null;
const realFetch = global.fetch;
global.fetch = async (url, init) => {
  const u = String(url);
  if (u.includes('api.anthropic.com')) {
    calls.push({ kind: 'draft', body: JSON.parse(init.body), headers: init.headers });
    return Response.json({ content: [{ type: 'text', text: claudeText }] });
  }
  if (u.includes('graph.facebook.com')) {
    const m = u.match(/graph\.facebook\.com\/[^/]+\/([^/?]+)\/?([a-z_]*)/);
    if (u.includes('subscribed_apps')) { calls.push({ kind: 'subscribe', url: u, body: String(init.body) }); return Response.json({ success: true }); }
    calls.push({ kind: 'post', url: u, body: String(init.body), target: m && m[1], path: m && m[2] });
    if (graphFail) return Response.json({ error: { code: graphFail } }, { status: 400 });
    return Response.json({ id: 'REPLY' + calls.length });
  }
  return realFetch(url, init);
};

process.env.META_APP_SECRET = SECRET;
process.env.META_COMMENTS_VERIFY_TOKEN = VERIFY;
process.env.ANTHROPIC_API_KEY = 'a-test';
delete process.env.OPENROUTER_API_KEY;
delete process.env.COMMENT_REPLY_DAILY_CAP;

const hook = require(rp('api/_lib/social-comments.js'));
const sign = (buf) => 'sha256=' + crypto.createHmac('sha256', SECRET).update(buf).digest('hex');

function resMock() {
  const r = { code: 200, body: null, text: null, headers: {} };
  r.status = (c) => { r.code = c; return r; };
  r.json = (o) => { r.body = o; return r; };
  r.end = (s) => { r.text = s; return r; };
  r.setHeader = () => {};
  return r;
}
async function deliver(payload, opts) {
  const buf = Buffer.from(JSON.stringify(payload));
  const req = { method: 'POST', headers: { 'x-hub-signature-256': (opts && opts.sig) || sign(buf) }, query: {} };
  const res = resMock();
  await hook.hook(req, res, async () => buf);
  return res;
}
const fb = (id, text, extra) => ({ object: 'page', entry: [{ id: 'PAGE1', time: 1, changes: [{ field: 'feed', value: Object.assign({ item: 'comment', verb: 'add', comment_id: id, message: text, from: { id: 'U9', name: 'x' }, post_id: 'PAGE1_P1' }, extra || {}) }] }] });
const ig = (id, text, extra) => ({ object: 'instagram', entry: [{ id: 'IG1', time: 1, changes: [{ field: 'comments', value: Object.assign({ id, text, from: { id: 'U8', username: 'u' }, media: { id: 'M1' } }, extra || {}) }] }] });
const logOf = async () => (await kv.kvGetJSON('socc:log')) || [];
const posts = () => calls.filter((c) => c.kind === 'post');
const drafts = () => calls.filter((c) => c.kind === 'draft');

function reset() {
  store = new Map(); calls = []; claudeText = 'شكرًا لك!'; graphFail = null;
  delete process.env.COMMENT_REPLY_DAILY_CAP;
}

test('١. التحقّق من الويب هوك: الرمز الصحيح يعيد التحدّي، والخطأ 403، وبلا رمز في البيئة = رفض', async () => {
  reset();
  const ok = resMock(); await hook.hook({ method: 'GET', headers: {}, query: { 'hub.mode': 'subscribe', 'hub.verify_token': VERIFY, 'hub.challenge': '12345' } }, ok, null);
  assert.deepEqual([ok.code, ok.text], [200, '12345']);
  const bad = resMock(); await hook.hook({ method: 'GET', headers: {}, query: { 'hub.mode': 'subscribe', 'hub.verify_token': 'x', 'hub.challenge': '1' } }, bad, null);
  assert.equal(bad.code, 403);
  process.env.META_COMMENTS_VERIFY_TOKEN = '';
  const none = resMock(); await hook.hook({ method: 'GET', headers: {}, query: { 'hub.mode': 'subscribe', 'hub.verify_token': '', 'hub.challenge': '1' } }, none, null);
  assert.equal(none.code, 403, 'بلا رمز مضبوط لا يُقبل تحقّق');
  process.env.META_COMMENTS_VERIFY_TOKEN = VERIFY;
});

test('٢. التوقيع: بلا توقيع صحيح = 401 ولا مسودّة ولا نشر، والتسليم الصحيح يعيد 200', async () => {
  reset();
  const r = await deliver(fb('PAGE1_C1', 'حلو'), { sig: 'sha256=deadbeef' });
  assert.equal(r.code, 401);
  assert.equal(drafts().length + posts().length, 0);
  const r2 = await deliver(fb('PAGE1_C2', 'حلو'));
  assert.equal(r2.code, 200);
  assert.equal(posts().length, 1, 'الموقّع يُنشر');
  process.env.META_APP_SECRET = '';
  const r3 = resMock(); await hook.hook({ method: 'POST', headers: {}, query: {} }, r3, async () => Buffer.from('{}'));
  assert.equal(r3.code, 503, 'بلا سرّ التطبيق = رفض');
  process.env.META_APP_SECRET = SECRET;
});

test('٣. تعليق فيسبوك: مسودّة بكلود ثمّ ردّ على /comments بتوكن الصفحة، والسجلّ بلا توكن', async () => {
  reset();
  await deliver(fb('PAGE1_C10', 'ما شاء الله، تصميم رهيب'));
  assert.equal(drafts().length, 1);
  assert.equal(drafts()[0].body.messages[0].content, 'ما شاء الله، تصميم رهيب', 'نصّ التعليق يصل المسودّة');
  assert.equal(drafts()[0].headers['x-api-key'], 'a-test');
  assert.equal(posts().length, 1);
  assert.equal(posts()[0].target, 'PAGE1_C10');
  assert.equal(posts()[0].path, 'comments');
  assert.match(posts()[0].body, /access_token=PAGE-TOKEN-SECRET-123/, 'النشر بتوكن الصفحة');
  const log = await logOf();
  assert.deepEqual([log.length, log[0].s, log[0].p], [1, 'ok', 'facebook']);
  assert.ok(!JSON.stringify(log).includes(PT), 'لا توكن في السجلّ');
});

test('٤. تعليق إنستغرام: الردّ على /replies', async () => {
  reset();
  await deliver(ig('IGC1', 'حلو تحليلك'));
  assert.equal(posts().length, 1);
  assert.equal(posts()[0].target, 'IGC1');
  assert.equal(posts()[0].path, 'replies');
  assert.equal((await logOf())[0].p, 'instagram');
});

test('٥. تعليقنا نحن لا نردّ عليه، وحساب غير المربوط يُتجاهل بسجلّ', async () => {
  reset();
  await deliver(fb('PAGE1_C20', 'ردّ', { from: { id: 'PAGE1' } }));
  assert.equal(drafts().length + posts().length, 0, 'من الصفحة نفسها = لا مسودّة');
  await deliver({ object: 'page', entry: [{ id: 'OTHER', changes: [{ field: 'feed', value: { item: 'comment', verb: 'add', comment_id: 'OTHER_C1', message: 'مرحبا', from: { id: 'U1' } } }] }] });
  assert.equal(drafts().length + posts().length, 0, 'صفحة غير مربوطة لا ترد');
  assert.equal((await logOf()).at(-1).s, 'acct');
});

test('٦. تسليم مكرّر (Meta تعيد الإرسال): ردّ واحد فقط', async () => {
  reset();
  await deliver(fb('PAGE1_C30', 'سؤال'));
  await deliver(fb('PAGE1_C30', 'سؤال'));
  assert.equal(posts().length, 1);
  assert.equal(drafts().length, 1, 'المكرّر لا يكلّف مسودّة ثانية');
});

test('٧. مفتاح الإيقاف off: لا مسودّة ولا نشر، والسجلّ يقول ذلك؛ on يعيد التشغيل', async () => {
  reset();
  await kv.kvSetRaw('socc:state', 'off');
  await deliver(fb('PAGE1_C40', 'حلو'));
  assert.equal(drafts().length + posts().length, 0);
  assert.equal((await logOf())[0].s, 'off');
  await kv.kvSetRaw('socc:state', 'on');
  await deliver(fb('PAGE1_C41', 'حلو'));
  assert.equal(posts().length, 1);
});

test('٨. السقف اليومي: بعد الحدّ لا مسودّة، وتعليقات اليوم التالي تعود', async () => {
  reset();
  process.env.COMMENT_REPLY_DAILY_CAP = '2';
  for (const id of ['A1', 'A2', 'A3']) await deliver(fb('PAGE1_' + id, 'حلو ' + id));
  assert.equal(posts().length, 2, 'اثنان فقط');
  assert.equal(drafts().length, 2, 'الثالث لا يكلّف مسودّة');
  assert.equal((await logOf()).at(-1).s, 'cap');
  delete process.env.COMMENT_REPLY_DAILY_CAP;
});

test('٩. حلقة: تعليق على ردّنا (parent هو ردّ كتبناه) لا يُردّ عليه', async () => {
  reset();
  await kv.kvSetRaw('socc:ours:REPLY_OURS', '1');
  await deliver(fb('PAGE1_C50', 'شكرًا', { parent_id: 'REPLY_OURS' }));
  assert.equal(drafts().length + posts().length, 0);
  assert.equal((await logOf()).at(-1).s, 'loop');
});

test('١٠. الذكاء يقول SKIP: لا نشر، والسجلّ skip', async () => {
  reset();
  claudeText = 'SKIP';
  await deliver(fb('PAGE1_C60', 'تافه تافه'));
  assert.equal(drafts().length, 1);
  assert.equal(posts().length, 0);
  assert.equal((await logOf())[0].s, 'skip');
});

test('١١. بلا أيّ مفتاح ذكاء: لا نشر ولا رمي، والسجلّ nokey', async () => {
  reset();
  delete process.env.ANTHROPIC_API_KEY;
  try {
    const r = await deliver(fb('PAGE1_C70', 'حلو'));
    assert.equal(r.code, 200);
    assert.equal(posts().length, 0);
    assert.equal((await logOf())[0].s, 'nokey');
  } finally { process.env.ANTHROPIC_API_KEY = 'a-test'; }
});

test('١٢. فشل Graph عند النشر: يُسجَّل err، والردّ لـMeta يبقى 200 (لا إعادة إرسال)', async () => {
  reset();
  graphFail = 10;
  const r = await deliver(fb('PAGE1_C80', 'حلو'));
  assert.equal(r.code, 200);
  assert.deepEqual([(await logOf())[0].s, (await logOf())[0].e], ['err', 'post']);
});

test('١٣. أكثر من ٥ تعليقات في تسليم واحد: ٥ تُعالَج والباقي يُسجَّل late', async () => {
  reset();
  const many = { object: 'page', entry: [{ id: 'PAGE1', changes: Array.from({ length: 7 }, (_, i) => ({ field: 'feed', value: { item: 'comment', verb: 'add', comment_id: 'PAGE1_M' + i, message: 'حلو', from: { id: 'U' + i } } })) }] };
  await deliver(many);
  assert.equal(posts().length, 5);
  const late = (await logOf()).find((e) => e.s === 'late');
  assert.deepEqual([late && late.n], [2]);
});

test('١٤. الأحداث التي ليست تعليقات جديدة تُتجاهل: الإعجابات والمنشورات والتعديلات والتفاعلات', () => {
  const ev = hook.events({ object: 'page', entry: [{ id: 'PAGE1', changes: [
    { field: 'feed', value: { item: 'reaction', verb: 'add', comment_id: 'X1', message: 'a' } },
    { field: 'feed', value: { item: 'post', verb: 'add', post_id: 'P1', message: 'b' } },
    { field: 'feed', value: { item: 'comment', verb: 'edited', comment_id: 'X2', message: 'c' } },
    { field: 'feed', value: { item: 'comment', verb: 'add', comment_id: 'X3', message: 'd' } },
  ] }] });
  assert.deepEqual(ev.map((e) => e.id), ['X3']);
  assert.deepEqual(hook.events({ object: 'instagram', entry: [{ id: 'IG1', changes: [{ field: 'mentions', value: { id: 'Z', text: 'q' } }] }] }), []);
  // النوع والحقل لا يتبادلان: حقل feed داخل جسم إنستغرام، أو حقل comments داخل جسم صفحة = لا شيء
  const cross = (object) => hook.events({ object, entry: [{ id: 'X', changes: [{ field: object === 'page' ? 'comments' : 'feed', value: { item: 'comment', verb: 'add', comment_id: 'C', id: 'C', text: 't', message: 't', from: { id: 'U' } } }] }] });
  assert.deepEqual([cross('page'), cross('instagram')], [[], []]);
});

test('١٥. المسودّة: التعليمات تحوي قاعدة SKIP ولغة التعليق، والشخصيّة تُضاف حين يضبطها المالك', async () => {
  reset();
  await hook.owner({ status: (c) => ({ json: (o) => ({ c, o }) }) }, { action: 'persona', text: 'حساب قصص الأنبياء للأطفال' });
  await deliver(fb('PAGE1_C90', 'جزاك الله خير'));
  const sys = drafts()[0].body.system;
  assert.match(sys, /SKIP/);
  assert.match(sys, /بلغة التعليق/);
  assert.match(sys, /عن الحساب: حساب قصص الأنبياء للأطفال/);
});

test('١٦. أوامر المالك: حالة، إيقاف، تشغيل، اشتراك الصفحة، والسجلّ بلا توكن', async () => {
  reset();
  const out = {};
  const res = () => ({ status: (c) => ({ json: (o) => { out.code = c; out.body = o; return o; } }) });
  await hook.owner(res(), { action: 'status' });
  assert.deepEqual([out.body.on, out.body.cap], [true, 200]);
  await hook.owner(res(), { action: 'off' });
  assert.equal(out.body.on, false);
  await hook.owner(res(), { action: 'on' });
  assert.equal(out.body.on, true);
  await hook.owner(res(), { action: 'subscribe' });
  assert.equal(out.code, 200);
  assert.ok(calls.some((c) => c.kind === 'subscribe' && /subscribed_fields=feed/.test(c.body) && /PAGE-TOKEN/.test(c.body)), 'الاشتراك بحقل feed وتوكن الصفحة');
  await deliver(fb('PAGE1_C95', 'حلو'));
  await hook.owner(res(), { action: 'log' });
  assert.ok(Array.isArray(out.body.log) && out.body.log.length === 1);
  assert.ok(!JSON.stringify(out.body).includes(PT));
});

test('١٧. تعليق بلا معرّف أو بلا نصّ لا يدخل', () => {
  assert.deepEqual(hook.events(fb('', 'نص')), []);
  assert.deepEqual(hook.events(fb('PAGE1_X', '')), []);
});

test('١٨. التوقيع: مقارنة بثابت الزمن وترفض الطول الخاطئ دون رمي', () => {
  const b = Buffer.from('{"a":1}');
  assert.equal(hook.verifySig(b, sign(b), SECRET), true);
  assert.equal(hook.verifySig(b, 'sha256=00', SECRET), false);
  assert.equal(hook.verifySig(b, undefined, SECRET), false);
  assert.equal(hook.verifySig(b, sign(Buffer.from('{"a":2}')), SECRET), false);
});

test('١٩. الحزمة والبوّابات: الويب هوك يوجّه meta-comments، والأوامر خلف مالك فقط، والصلاحيّات الجديدة في SCOPES', () => {
  const fs = require('node:fs');
  const wh = fs.readFileSync(path.join(root, 'api/webhook.js'), 'utf8');
  assert.ok(wh.includes("req.query.src === 'meta-comments'"), 'التوجيه موجود');
  const sp = fs.readFileSync(path.join(root, 'api/_lib/social-publish.js'), 'utf8');
  assert.ok(sp.includes("if (op === 'comments') return await require('./social-comments.js').owner(res, body)"));
  assert.ok(sp.indexOf("if (op === 'comments')") > sp.indexOf('if (!isOwnerName(user)) return fail(res, 403'), 'بعد بوّابة المالك');
  const sd = fs.readFileSync(path.join(root, 'api/_lib/social-direct.js'), 'utf8');
  for (const s of ['pages_manage_engagement', 'pages_read_user_content', 'pages_manage_metadata', 'instagram_manage_comments']) assert.ok(sd.includes(s), s);
});
