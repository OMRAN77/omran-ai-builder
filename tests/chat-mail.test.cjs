// tests/chat-mail.test.cjs — v-chat-mail (المالك ٤ نوفمبر «اريد الدردشه الي في التطبيق تتحول كله على الايميل لكي اطور التطبيق من المستخدمين»):
// كلّ دور لغير المالك في المحادثة الرئيسيّة (كلامه + ردّ التطبيق + الخطأ) يُحفظ في قائمة يومه، ويصل المالك إيميل يوميّ بمحادثات الأمس كاملة
// مجمّعة بالمستخدم من جرد البريد. بلا صور ولا مفاتيح ولا أرقام بطاقات. المالك لا يُحفظ كلامه. بلا إيميل مالك أو مفتاح Resend لا يُحفظ شيء.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');

process.env.AUTH_SECRET = 'chat-mail-secret';
process.env.OPENROUTER_API_KEY = 'test-or-key';
process.env.ANTHROPIC_API_KEY = 'test-anth-key';
process.env.OWNER_NOTIFY_EMAIL = 'owner@example.com';
process.env.RESEND_API_KEY = 'test-resend';
for (const k of ['GROQ_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'KIMI_API_KEY', 'MOONSHOT_API_KEY', 'OWNER_USERNAMES', 'OWNER_USERNAME', 'MONITOR_KEY', 'CRON_SECRET', 'CHAT_MAIL']) delete process.env[k];

const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const stub = (f, e) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports: e }; };

// KV مزيّف بالقوائم (RPUSH/LTRIM/LRANGE) كما يفعل Upstash
const db = new Map();
function cmd(c) {
  const [op, k] = c;
  if (op === 'RPUSH') { const l = db.get(k) || []; l.push(c[2]); db.set(k, l); return l.length; }
  if (op === 'LTRIM') { const l = db.get(k) || []; db.set(k, l.slice(Number(c[2]), Number(c[3]) + 1)); return 'OK'; }
  if (op === 'LRANGE') { const l = db.get(k); return Array.isArray(l) ? l.slice() : []; }
  if (op === 'EXPIRE') return 1;
  if (op === 'INCR') { const n = (Number(db.get(k)) || 0) + 1; db.set(k, String(n)); return n; }
  if (op === 'GET') { const v = db.get(k); return v == null || Array.isArray(v) ? null : v; }
  if (op === 'DEL') return db.delete(k) ? 1 : 0;
  throw new Error('op ' + op);
}
const kvStub = {
  kvGetJSON: async () => null, kvPutJSON: async () => {}, kvDel: async (k) => { db.delete(k); }, kvExpire: async () => {}, kvGetRaw: async () => null, kvSetRaw: async () => {},
  kvIncr: async () => 1, kvIncrBy: async () => 1, kvDecrBy: async () => 0, kvSetIfAbsent: async () => true, kvList: async () => [],
  kvPipeline: async (cmds) => cmds.map(cmd),
};
stub('api/_lib/kv.js', kvStub);
stub('api/_lib/_owner-alert.js', { pushToOwners: async () => ({ sent: 1 }), alertOwnerError: async () => ({}), alertOwnerCredit: async () => ({}), isCreditFailure: () => false });
let usageUser = 'vipuser';
stub('api/_lib/_usage.js', { DAILY_LIMIT: 20, clientIp: () => '127.0.0.1', todayCount: async () => 0, bumpCount: async () => {}, checkAndConsume: async () => ({ allowed: true, username: usageUser, tier: usageUser === 'omran' ? 'owner' : 'vip', subscriber: true }) });
stub('api/_lib/_vip.js', { isVip: async (u) => u === 'vipuser' });
stub('api/_lib/search.js', { fetchPlaces: async () => [] });
stub('api/_lib/owner-inbox.js', { scanTurn: async () => ({ kind: null }), noteFailure: async () => ({ kind: 'error' }) });
const le = require(rp('api/_lib/log-error.js'));
le.logErrorAndFlush = async () => {}; le.logError = () => {};
const CM = require(rp('api/_lib/chat-mail.js'));
const chat = require(rp('api/_lib/chat.js'));
const pending = [];
CM._seam.waitUntil = (p) => { pending.push(p); };

function token(u) {
  const p = Buffer.from(JSON.stringify({ u, exp: Date.now() + 600000 })).toString('base64url');
  return p + '.' + crypto.createHmac('sha256', process.env.AUTH_SECRET).update(p).digest('base64url');
}
const sse = (evs) => new Response(evs.map((e) => 'data: ' + JSON.stringify(e)).join('\n\n') + '\n\n', { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
const start = () => ({ type: 'message_start', message: { model: 'm', usage: { input_tokens: 1, output_tokens: 0 } } });
const textTurn = (t) => sse([start(), { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } }, { type: 'content_block_stop', index: 0 }, { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 3 } }, { type: 'message_stop' }]);
const fail500 = () => new Response(JSON.stringify({ error: { message: 'boom' } }), { status: 500 });

async function turn(user, text, script, extra) {
  usageUser = user;
  const save = global.fetch; let i = 0;
  global.fetch = async (url) => {
    if (!/openrouter\.ai\/api\/v1\/messages|api\.anthropic\.com\/v1\/messages/.test(String(url))) return new Response('{}', { status: 404 });
    return (script[Math.min(i++, script.length - 1)])();
  };
  const req = { method: 'POST', headers: { 'x-vercel-ip-country': 'ae' }, body: Object.assign({ token: user ? token(user) : undefined, provider: 'gemini', messages: [{ role: 'user', content: text }] }, extra || {}) };
  let ends = 0;
  const res = { setHeader() {}, status() { return this; }, json() { return this; }, write() { return true; }, end() { ends++; }, flushHeaders() {} };
  try { await chat(req, res); } finally { global.fetch = save; }
  await Promise.all(pending.splice(0));
  return { ends };
}
const dayItems = (ms) => (db.get(CM.DAY_PREFIX + CM.uaeDay(ms == null ? Date.now() : ms)) || []).map((s) => JSON.parse(s));

test('١ — التعقيم: المفاتيح وأرقام البطاقات تُحذف، والأرقام العاديّة تبقى، والنصّ مقصوص', () => {
  const s = CM.scrub('مفتاحي sk-ant-api03-' + 'a'.repeat(40) + ' وتوكن ghp_' + 'b'.repeat(36) + ' وsk-or-v1-' + 'c'.repeat(64) + ' وبطاقتي 4111 1111 1111 1111 ورقمي 0501234567 والطلب 12345678901234', 5000);
  assert.ok(!/sk-ant-api03-a|ghp_b|sk-or-v1-c|4111 1111/.test(s), s);
  assert.ok(s.includes('[رقم بطاقة محذوف]'), 'بطاقة صالحة (لُون) تُحذف');
  assert.ok(s.includes('0501234567') && s.includes('12345678901234'), 'الأرقام التي ليست بطاقات تبقى');
  assert.equal(CM.scrub('أ'.repeat(3000), 1500).length, 1501, 'مقصوص + علامة القصّ');
  assert.equal(CM.scrub('سطر\n\n\n\nثانٍ\u0007', 100), 'سطر\n\nثانٍ');
});

test('٢ — الحفظ: دور المستخدم يُحفظ بحقوله؛ المالك لا؛ الزائر باسم مستعار؛ بلا إيميل مالك أو CHAT_MAIL=off لا شيء؛ وسقف اليوم يُعدّ', async () => {
  db.clear();
  const env = { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' };
  const now = Date.UTC(2026, 10, 3, 10, 0);
  assert.equal(await CM.noteTurn({ user: 'zayed', prov: 'gemini', text: 'كيف أسوي فيديو؟', reply: 'اضغط على…', image: true, country: 'ae' }, { env, kv: kvStub, now }), 'saved');
  assert.equal(await CM.noteTurn({ user: 'Omran', text: 'تجربة' }, { env, kv: kvStub, now }), 'owner');
  assert.equal(await CM.noteTurn({ guestId: 'g-123456', text: 'هلا' }, { env, kv: kvStub, now }), 'saved');
  assert.equal(await CM.noteTurn({ user: 'zayed', text: 'x' }, { env: {}, kv: kvStub, now }), 'off');
  assert.equal(await CM.noteTurn({ user: 'zayed', text: 'x' }, { env: Object.assign({ CHAT_MAIL: 'off' }, env), kv: kvStub, now }), 'off');
  assert.equal(await CM.noteTurn({ text: 'بلا هويّة' }, { env, kv: kvStub, now }), 'skip');
  const l = dayItems(now);
  assert.equal(l.length, 2);
  assert.deepEqual([l[0].u, l[0].p, l[0].q, l[0].a, l[0].i, l[0].c], ['zayed', 'gemini', 'كيف أسوي فيديو؟', 'اضغط على…', 1, 'AE']);
  assert.ok(/^زائر-[0-9a-f]{6}$/.test(l[1].u) && l[1].g === 1 && !JSON.stringify(l[1]).includes('g-123456'), 'الزائر بلا معرّفه');
  db.set(CM.DAY_PREFIX + CM.uaeDay(now), new Array(CM.DAY_MAX).fill('{"u":"a","q":"b","t":1}'));
  assert.equal(await CM.noteTurn({ user: 'zayed', text: 'بعد السقف' }, { env, kv: kvStub, now }), 'capped');
  assert.equal(dayItems(now).length, CM.DAY_MAX, 'لا يتجاوز السقف');
  assert.equal(db.get(CM.DROP_PREFIX + CM.uaeDay(now)), '1', 'الزائد يُعدّ');
});

test('٣ — المحادثة الحقيقيّة (chat.js): كلام المستخدم وردّ التطبيق يُحفظان عند نهاية الردّ؛ المالك لا؛ والفشل يُحفظ بخطئه', async () => {
  db.clear();
  const r = await turn('vipuser', 'وش أفضل مطعم في العين؟', [() => textTurn('أنصحك بمطعم الريف.')]);
  assert.ok(r.ends >= 1, 'الردّ انتهى');
  let l = dayItems();
  assert.equal(l.length, 1, 'دور واحد: ' + JSON.stringify(l));
  assert.equal(l[0].u, 'vipuser'); assert.equal(l[0].q, 'وش أفضل مطعم في العين؟'); assert.equal(l[0].p, 'gemini'); assert.equal(l[0].c, 'AE');
  assert.ok(l[0].a && l[0].a.includes('أنصحك بمطعم الريف'), 'ردّ التطبيق محفوظ: ' + l[0].a);
  await turn('omran', 'تجربة المالك', [() => textTurn('تمام')]);
  assert.equal(dayItems().length, 1, 'المالك لا يُحفظ');
  await turn('vipuser', 'اشرح لي الضريبة', [fail500, fail500, fail500, fail500]);
  l = dayItems();
  assert.equal(l.length, 2);
  assert.equal(l[1].q, 'اشرح لي الضريبة'); assert.ok(l[1].e && l[1].e.length > 0, 'الخطأ الذي رآه محفوظ');
  await turn('vipuser', 'توكني ghp_' + 'z'.repeat(36), [() => textTurn('لا تشارك التوكن')]);
  assert.ok(!JSON.stringify(dayItems()).includes('ghp_zzz'), 'السرّ لا يُحفظ');
});

test('٤ — الإيميل اليوميّ: محادثات الأمس كاملة مجمّعة بالمستخدم ومهرَّبة، تُحذف بعد الإرسال، اليوم الجاري ينتظر، والفشل يبقيها', async () => {
  db.clear();
  const env = { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' };
  const now = Date.UTC(2026, 10, 4, 3, 23); // ٧:٢٣ الإمارات — موعد الجرد
  const y = now - 86400000;
  await CM.noteTurn({ user: 'zayed', prov: 'gemini', text: 'سوّ لي صورة <script>alert(1)</script>', reply: 'تفضّل' }, { env, kv: kvStub, now: y });
  await CM.noteTurn({ user: 'noor', prov: 'openai', text: 'ما يفتح الفيديو', error: 'HTTP 500' }, { env, kv: kvStub, now: y + 60000 });
  await CM.noteTurn({ user: 'zayed', prov: 'gemini', text: 'شكرًا', reply: 'العفو' }, { env, kv: kvStub, now: y + 120000 });
  await CM.noteTurn({ user: 'today', text: 'اليوم' }, { env, kv: kvStub, now });
  const mails = [];
  let ok = false;
  const sendMail = async (to, subject, html) => { mails.push({ to, subject, html }); return ok; };
  const fail = await CM.dailyDigest({ env, kv: kvStub, now, sendMail });
  assert.equal(fail.sent, 0); assert.equal(dayItems(y).length, 3, 'فشل الإرسال يبقي القائمة');
  ok = true; mails.length = 0;
  const d = await CM.dailyDigest({ env, kv: kvStub, now, sendMail });
  assert.equal(d.sent, 1); assert.equal(mails.length, 1);
  const m = mails[0];
  assert.equal(m.to, 'o@x.com');
  assert.ok(m.subject.includes(CM.uaeDay(y)) && m.subject.includes('الرسائل: 3') && m.subject.includes('المستخدمون: 2'), m.subject);
  assert.ok(m.html.includes('zayed') && m.html.includes('noor') && m.html.includes('تفضّل') && m.html.includes('HTTP 500') && m.html.includes('شكرًا'), 'كلّ المحادثة');
  assert.ok(!m.html.includes('<script>') && m.html.includes('&lt;script&gt;'), 'مهرَّب');
  assert.ok(m.html.indexOf('شكرًا') < m.html.indexOf('noor', m.html.indexOf('<h3')), 'مجمّعة بالمستخدم: دورا zayed معًا قبل noor');
  assert.ok(!m.html.includes('اليوم</div>') && dayItems(now).length === 1, 'اليوم الجاري ينتظر الغد');
  assert.equal(dayItems(y).length, 0, 'حُذفت بعد الإرسال');
  assert.equal((await CM.dailyDigest({ env, kv: kvStub, now, sendMail })).reason, 'empty', 'لا تكرار');
  assert.equal((await CM.dailyDigest({ env: {}, kv: kvStub, now, sendMail })).reason, 'off');
});

test('٥ — الربط: chat.js يجمع الردّ ويحفظ عند res.end، وجرد البريد يرسل، وسياسة الخصوصيّة تذكرها بالعربيّة والإنجليزيّة', () => {
  const chatSrc = read('api/_lib/chat.js');
  assert.ok(chatSrc.includes("if (!__ownerReq && usage) require('./chat-mail.js').noteTurnLater({ user: usage.username, guestId,"), 'الحفظ عند نهاية الردّ');
  assert.ok(chatSrc.includes("if (typeof obj.patch === 'string') __mailReply = obj.patch.slice(0, 4000); else if (typeof obj.delta === 'string'"), 'جمع الردّ');
  assert.ok(read('api/_lib/email-sweep.js').includes("require('./chat-mail.js').dailyDigest()"), 'جرد البريد');
  const pv = read('privacy.html');
  assert.ok(pv.includes('نراجع نصوص المحادثات') && pv.includes('we review chat transcripts'), 'الإفصاح للمستخدم');
});

test('٦ — مواصفات ملصوقة ٤ ك.ب (luki، ٤ نوفمبر) تُحفظ كاملة لا مقطع ٢٠٠ حرف (v-inbox-own-words)', async () => {
  db.clear();
  const env = { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' };
  const now = Date.UTC(2026, 10, 4, 18, 56);
  const spec = 'Build a complete app called GameTracker. ' + 'Feature line for the tracker screen. '.repeat(110) + 'END-OF-SPEC';
  assert.ok(spec.length > 4000);
  await CM.noteTurn({ user: 'luki', prov: 'openai', text: '📄 Pasted code · 4 KB:\n```\n' + spec + '\n```' }, { env, kv: kvStub, now });
  assert.ok(dayItems(now)[0].q.includes('END-OF-SPEC'), 'آخر المواصفات وصل');
  assert.ok(CM.USER_MAX >= 6000);
});

/* v-chat-mail-files (المالك ٥ ديسمبر بعد مراجعة محادثات يوم: «الي اريده تظيف موضوع الملفات الي يضيفها المستخدم»): الإيميل كان يقول
   «صورة مرفقة» وحدها. الآن سطر لكلّ دور باسم كلّ ملفّ ونوعه وحجمه — والصورة نفسها لا تُحفظ ولا تُرسل (وعد سياسة الخصوصيّة). */
const IMG_B64 = Buffer.alloc(3000, 7).toString('base64'); // ٣٠٠٠ بايت
const imgBlock = (mime) => ({ type: 'image', source: { type: 'base64', media_type: mime || 'image/png', data: IMG_B64 } });
test('٧ — ملفّات الدور: الصور بنوعها وحجمها واسمها من سطر العميل، والملفّات النصّيّة باسمها وحجم نصّها، والزائد يُعدّ', () => {
  /* صورتان + PDF + نصّ ملصوق (اسمه يحمل حجمه) + فيديو سمّاه العميل بلا كتلة */
  const pdfText = 'بند أوّل من العقد. '.repeat(80);
  const msg = { role: 'user', content: [imgBlock('image/jpeg'), imgBlock('image/png'),
    { type: 'text', text: 'شوف العقد والصور\n\n📄 عقد الإيجار.pdf:\n```\n' + pdfText + '\n```\n\n📄 كود ملصوق · 4 KB:\n```\nconst a = 1;\n```\n\n[مرفقات: بيت.jpg, مطبخ.png, جولة.mp4]' }] };
  const f = CM.filesOf(msg);
  assert.deepEqual(f.map((x) => x.k), ['img', 'img', 'doc', 'doc', 'file']);
  assert.deepEqual(f.map((x) => x.n), ['بيت.jpg', 'مطبخ.png', 'عقد الإيجار.pdf', 'كود ملصوق · 4 KB', 'جولة.mp4']);
  assert.deepEqual([f[0].m, f[0].b, f[1].m], ['jpeg', 3000, 'png'], 'نوع الصورة وحجمها كما أُرسلت');
  assert.equal(f[2].b, Buffer.byteLength(pdfText, 'utf8'), 'حجم نصّ الملفّ');
  assert.ok(!('b' in f[3]), 'الاسم يحمل حجمه — لا حجم ثانٍ');
  assert.ok(!JSON.stringify(f).includes(IMG_B64.slice(0, 40)) && !JSON.stringify(f).includes('بند أوّل'), 'لا محتوى صورة ولا نصّ ملفّ في القائمة');
  /* الصيغة الإنجليزيّة، وصورة بلا سطر أسماء، ونصّ وحده، ودور بلا ملفّات، وشكل غريب لا يرمي */
  assert.deepEqual(CM.filesOf({ content: [imgBlock(), { type: 'text', text: 'look\n\n[attachments: Screenshot 2026.png]' }] }).map((x) => x.n), ['Screenshot 2026.png']);
  assert.deepEqual(CM.filesOf({ content: [imgBlock()] }), [{ k: 'img', n: '', b: 3000, m: 'png' }]);
  assert.deepEqual(CM.filesOf({ content: '📄 data.csv:\n```\na,b\n1,2\n```' }), [{ k: 'doc', n: 'data.csv', b: 7 }]);
  assert.deepEqual(CM.filesOf({ content: 'كيف أسوي فيديو؟' }), []);
  for (const odd of [null, undefined, {}, { content: 5 }, { content: [null, 7, { type: 'image' }] }]) assert.ok(Array.isArray(CM.filesOf(odd)));
  /* اسم ملفّ يحمل مفتاحًا يُعقَّم، والاسم الطويل يُقصّ */
  const secret = CM.filesOf({ content: [imgBlock(), { type: 'text', text: '[مرفقات: sk-ant-api03-' + 'a'.repeat(40) + '.png]' }] });
  assert.ok(!secret[0].n.includes('sk-ant-api03-a'), secret[0].n);
  assert.ok(CM.filesOf({ content: '📄 ' + 'ط'.repeat(150) + '.txt:\n```\nx\n```' })[0].n.length <= 61);
  /* أكثر من السقف: المعروض FILES_MAX والباقي يُعدّ */
  const many = CM.filesOf({ content: new Array(11).fill(0).map(() => imgBlock()) });
  assert.equal(many.length, CM.FILES_MAX); assert.equal(many.more, 11 - CM.FILES_MAX);
});

test('٨ — الحفظ والإيميل: سطر «الملفّات المرفقة» لكلّ دور وعدّها في الجدول، مهرَّبًا؛ ودور قديم بعلامة الصورة يبقى «صورة مرفقة»؛ ودور بملفّ بلا كلام يُحفظ', async () => {
  db.clear();
  const env = { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' };
  const now = Date.UTC(2026, 11, 5, 3, 23);
  const y = now - 86400000;
  const files = CM.filesOf({ content: [imgBlock('image/jpeg'), { type: 'text', text: 'اقرأ <b>العقد</b>\n\n📄 عقد<x>.pdf:\n```\n' + 'نصّ '.repeat(600) + '\n```\n\n[مرفقات: بيت.jpg]' }] });
  assert.equal(await CM.noteTurn({ user: 'zayed', prov: 'gemini', text: 'اقرأ العقد', reply: 'تمام', image: true, files }, { env, kv: kvStub, now: y }), 'saved');
  assert.equal(await CM.noteTurn({ user: 'noor', text: '', files: CM.filesOf({ content: [imgBlock()] }) }, { env, kv: kvStub, now: y + 1000 }), 'saved', 'صورة بلا كلام تُحفظ');
  assert.equal(await CM.noteTurn({ user: 'old', text: 'صورة قديمة', image: true }, { env, kv: kvStub, now: y + 2000 }), 'saved');
  assert.equal(await CM.noteTurn({ user: 'plain', text: 'بلا ملفّات', files: [] }, { env, kv: kvStub, now: y + 3000 }), 'saved');
  /* ما يصل بشكل غريب لا يُحفظ كما هو: حقول معروفة وحدها */
  assert.equal(await CM.noteTurn({ user: 'odd', text: 'غريب', files: [{ k: 'x', n: 'a.bin', b: 'NaN', data: 'SECRET-BYTES', m: '<svg>' }] }, { env, kv: kvStub, now: y + 4000 }), 'saved');
  const l = dayItems(y);
  assert.deepEqual(l[0].f, [{ k: 'img', n: 'بيت.jpg', b: 3000, m: 'jpeg' }, { k: 'doc', n: 'عقد<x>.pdf', b: Buffer.byteLength('نصّ '.repeat(600), 'utf8') }]);
  assert.ok(!('f' in l[2]) && l[2].i === 1 && !('f' in l[3]), 'بلا قائمة حين لا ملفّات');
  assert.deepEqual(l[4].f, [{ k: 'file', n: 'a.bin' }]); assert.ok(!JSON.stringify(l[4]).includes('SECRET-BYTES'));
  assert.ok(!JSON.stringify(l).includes(IMG_B64.slice(0, 40)), 'لا بايت صورة في المحفوظ');
  const mails = [];
  const d = await CM.dailyDigest({ env, kv: kvStub, now, sendMail: async (to, subject, html) => { mails.push(html); return true; } });
  assert.equal(d.sent, 1);
  const h = mails[0];
  assert.ok(h.includes('📎 الملفّات المرفقة (2):</b><div>🖼 صورة (JPEG · 3 KB): <span dir="auto">بيت.jpg</span></div><div>📄 ملفّ نصّيّ (نصّه '), h.slice(h.indexOf('الملفّات المرفقة (2)'), h.indexOf('الملفّات المرفقة (2)') + 300));
  assert.ok(h.includes('<span dir="auto">عقد&lt;x&gt;.pdf</span></div>'), 'الاسم آخر السطر في عنصره — اسم لاتينيّ وسط سطر عربيّ يقلب ترتيبه');
  assert.ok(!h.includes('عقد<x>'), 'اسم الملفّ مهرَّب');
  assert.ok(h.includes('📎 الملفّات المرفقة (1):</b><div>🖼 صورة (PNG · 3 KB)</div>'), 'صورة بلا اسم');
  assert.ok(h.includes('<div>📎 ملفّ: <span dir="auto">a.bin</span></div>'), 'نوع غير معروف باسمه وحده');
  assert.ok(h.includes('الملفّات المرفقة: 5'), 'مجموع اليوم في رأس الإيميل: ٢ + ١ + ١ قديم + ١');
  assert.match(h, /<b dir="auto">zayed<\/b><\/td><td[^>]*>الرسائل: 1 · 📎 الملفّات: 2</);
  assert.match(h, /<b dir="auto">plain<\/b><\/td><td[^>]*>الرسائل: 1</, 'بلا ملفّات: بلا عدّاد');
  assert.equal((h.match(/ · صورة مرفقة</g) || []).length, 1, 'العلامة القديمة للدور القديم وحده');
});

test('٩ — المحادثة الحقيقيّة (chat.js): صورة وملفّ نصّيّ في دور المستخدم يصلان الإيميل باسميهما، والمالك لا يُحفظ', async () => {
  db.clear();
  const content = [imgBlock('image/webp'), { type: 'text', text: 'وش في الصورة والملفّ؟\n\n📄 ملاحظات.txt:\n```\nسطر أوّل\n```\n\n[مرفقات: فاتورة.webp]' }];
  await turn('vipuser', content, [() => textTurn('فيها فاتورة.')]);
  const l = dayItems();
  assert.equal(l.length, 1, JSON.stringify(l));
  assert.deepEqual(l[0].f, [{ k: 'img', n: 'فاتورة.webp', b: 3000, m: 'webp' }, { k: 'doc', n: 'ملاحظات.txt', b: Buffer.byteLength('سطر أوّل', 'utf8') }]);
  assert.equal(l[0].i, 1);
  await turn('omran', content, [() => textTurn('تمام')]);
  assert.equal(dayItems().length, 1, 'المالك لا يُحفظ');
  assert.ok(read('api/_lib/chat.js').includes("files: require('./chat-mail.js').filesOf(lastUserAny)"), 'الربط');
  const pv = read('privacy.html');
  assert.ok(pv.includes('لا تُرسل الصور') && pv.includes('Images are not sent'), 'وعد الصور باقٍ');
  assert.ok(pv.includes('أسماء الملفّات المرفقة') && pv.includes('names of attached files'), 'الإفصاح عن أسماء الملفّات');
});
