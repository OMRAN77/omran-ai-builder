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
/* v-chat-mail-img: kvSets أوامر SET المرسلة؛ kvOps كلّ الأوامر بترتيبها؛ kvExpires أوامر EXPIRE؛ kvFail: set يرمي، setNull يردّ null
   (شكل Upstash لأمر رُفض بلا رمي — المخزن ممتلئ)، imgGet يرمي على قراءة المصغّرات */
const kvSets = []; const kvOps = []; const kvExpires = []; const kvFail = { set: false, setNull: false, imgGet: false, imgGetNull: false, incrbyNull: false, rpushNull: false };
function cmd(c) {
  const [op, k] = c;
  kvOps.push(op + ' ' + k);
  if (op === 'RPUSH') { if (kvFail.rpushNull) return null; const l = db.get(k) || []; l.push(c[2]); db.set(k, l); return l.length; }
  if (op === 'EXISTS') return db.has(k) ? 1 : 0;
  if (op === 'LTRIM') { const l = db.get(k) || []; db.set(k, l.slice(Number(c[2]), Number(c[3]) + 1)); return 'OK'; }
  if (op === 'LRANGE') { const l = db.get(k); return Array.isArray(l) ? l.slice() : []; }
  if (op === 'LREM') { const l = db.get(k) || []; const keep = l.filter((s) => s !== c[3]); db.set(k, keep); return l.length - keep.length; }
  if (op === 'EXPIRE') { kvExpires.push(c.slice()); return 1; }
  if (op === 'INCR') { const n = (Number(db.get(k)) || 0) + 1; db.set(k, String(n)); return n; }
  if (op === 'INCRBY') { if (kvFail.incrbyNull) return null; if (typeof c[2] !== 'string') throw new Error('Upstash: arg not string'); const n = (Number(db.get(k)) || 0) + Number(c[2]); db.set(k, String(n)); return n; }
  if (op === 'GET') { if (kvFail.imgGet && String(k).startsWith('db/chat-mail/img/')) throw new Error('Upstash pipeline error: HTTP 503'); if (kvFail.imgGetNull && String(k).startsWith('db/chat-mail/img/')) return null; const v = db.get(k); return v == null || Array.isArray(v) ? null : v; }
  if (op === 'DEL') return db.delete(k) ? 1 : 0;
  if (op === 'SET') { if (kvFail.set) throw new Error('OOM command not allowed'); if (kvFail.setNull) return null; db.set(k, String(c[2])); kvSets.push(c.slice()); return 'OK'; } // v-chat-mail-img
  if (op === 'DECR') { const n = (Number(db.get(k)) || 0) - 1; db.set(k, String(n)); return n; }
  throw new Error('op ' + op);
}
const kvStub = {
  kvGetJSON: async () => null, kvPutJSON: async () => {}, kvDel: async (k) => { db.delete(k); }, kvExpire: async () => {}, kvGetRaw: async () => null, kvSetRaw: async () => {},
  kvIncr: async () => 1, kvIncrBy: async () => 1, kvDecrBy: async () => 0, kvSetIfAbsent: async () => true, kvList: async (p) => Array.from(db.keys()).filter((k) => k.startsWith(p)),
  kvPipeline: async (cmds) => cmds.map(cmd),
};
stub('api/_lib/kv.js', kvStub);
stub('api/_lib/_owner-alert.js', { pushToOwners: async () => ({ sent: 1 }), alertOwnerError: async () => ({}), alertOwnerCredit: async () => ({}), isCreditFailure: () => false });
let usageUser = 'vipuser'; let usageAllowed = true; // v-chat-mail-img: الطلب المرفوض (حصّة منتهية) لا تُحفظ صوره
stub('api/_lib/_usage.js', { DAILY_LIMIT: 20, clientIp: () => '127.0.0.1', todayCount: async () => 0, bumpCount: async () => {}, checkAndConsume: async () => (usageAllowed ? { allowed: true, username: usageUser, tier: usageUser === 'omran' ? 'owner' : 'vip', subscriber: true } : { allowed: false, reason: 'limit', username: usageUser }) });
stub('api/_lib/_vip.js', { isVip: async (u) => u === 'vipuser' });
stub('api/_lib/search.js', { fetchPlaces: async () => [] });
stub('api/_lib/owner-inbox.js', { scanTurn: async () => ({ kind: null }), noteFailure: async () => ({ kind: 'error' }) });
const le = require(rp('api/_lib/log-error.js'));
const logged = []; // v-chat-mail-img: أعطاب الصور تُسجَّل لا تُكتم
le.logErrorAndFlush = async () => {}; le.logError = (where, e) => { logged.push(where + ' ' + String(e && e.message)); };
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
  assert.ok(read('api/_lib/email-sweep.js').includes("require('./chat-mail.js').dailyDigest({ deadline: t0 + 150000 })"), 'جرد البريد');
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
  /* v-chat-mail-img: الوعد القديم «لا تُرسل الصور» استُبدل (الاختبار ١٤) — والمصغّرة لصورة أرفقها المستخدم وحدها (userImg، الاختبار ١١) */
  assert.ok(!('t' in l[0].f[0]), 'بلا علم «صورة أرفقها المستخدم» لا مصغّرة ولو وصلت الصورة');
  assert.ok(pv.includes('أسماء الملفّات المرفقة') && pv.includes('names of attached files'), 'الإفصاح عن أسماء الملفّات');
});

/* v-chat-mail-img (المالك ٥ ديسمبر: «حط الصور عشان افهم الاخطاء»): صورة الدور تصل الإيميل مصغّرةً — صورة أرفقها صاحب حساب (userImg=1،
   بلا تنبيه: المالك «خلها صوره عاديه نفس الارفاق»)، في مفتاح خاصّ ينتهي وحده، مضمّنةً في الإيميل (cid)، وتُحذف بعد الإرسال. بلا العلم: الاسم والنوع والحجم كما كانت. */
const { PNG: PNG_LIB } = require('pngjs');
const FCX = require(rp('api/_lib/face-composite.js'));
function realPng(w, h, alpha) {
  const pic = new PNG_LIB({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    pic.data[i] = (x * 255 / w) | 0; pic.data[i + 1] = (y * 255 / h) | 0; pic.data[i + 2] = (x + y) % 256; pic.data[i + 3] = alpha && x < w / 2 ? 0 : 255;
  }
  return PNG_LIB.sync.write(pic).toString('base64');
}
const BIG_PNG = realPng(1600, 1200);
const realBlock = (b64) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: b64 || BIG_PNG } });
const imgKeys = () => Array.from(db.keys()).filter((k) => k.startsWith(CM.IMG_PREFIX));
const decodeThumb = (b64) => FCX.decode(Buffer.from(b64, 'base64'));

/* WebP بلا فقد مصنوع باليد (من المراجعة العدائيّة): جداول هوفمان برمز واحد ⇒ صفر بت لكلّ بكسل، فالملفّ عشرات البايتات مهما كبرت أبعاده */
function craftWebp(w, h) {
  const bits = [];
  const put = (v, n) => { for (let i = 0; i < n; i++) bits.push((v >>> i) & 1); };
  put(w - 1, 14); put(h - 1, 14); put(0, 1); put(0, 3);
  put(0, 1); put(0, 1); put(0, 1);
  for (let k = 0; k < 3; k++) { put(1, 1); put(0, 1); put(1, 1); put(200, 8); }
  put(1, 1); put(0, 1); put(1, 1); put(255, 8);
  put(1, 1); put(0, 1); put(0, 1); put(0, 1);
  while (bits.length % 8) bits.push(0);
  const body = Buffer.alloc(1 + bits.length / 8 + 8);
  body[0] = 0x2f;
  for (let i = 0; i < bits.length; i++) if (bits[i]) body[1 + (i >> 3)] |= 1 << (i & 7);
  const chunk = Buffer.concat([Buffer.from('VP8L'), Buffer.alloc(4), body, Buffer.alloc(body.length % 2)]);
  chunk.writeUInt32LE(body.length, 4);
  const riff = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), chunk]);
  riff.writeUInt32LE(riff.length - 8, 4);
  return riff;
}
function vp8xHead(w, h) {
  const b = Buffer.alloc(40);
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(32, 4); b.write('WEBP', 8, 'latin1'); b.write('VP8X', 12, 'latin1'); b.writeUInt32LE(10, 16);
  b.writeUIntLE(w - 1, 24, 3); b.writeUIntLE(h - 1, 27, 3);
  return b;
}
function noisePng(w, h, shift) {
  const pic = new PNG_LIB({ width: w, height: h });
  let s = 12345;
  for (let i = 0; i < pic.data.length; i++) { s = (s * 1103515245 + 12345) >>> 0; pic.data[i] = (i & 3) === 3 ? 255 : (shift ? 96 + (s >>> shift) : s >>> 24); }
  return PNG_LIB.sync.write(pic).toString('base64');
}

test('١٠ — المصغّرة: PNG كبير يصير JPEG ≤٩٦٠، الشفّاف على أبيض بأيّ حجم، WebP يُفكّ وأبعاده من رأسه بسقف ٢٠ م.ب، والتالف = null بلا رمي', async () => {
  /* الأرقام نفسها مثبّتة لا الثوابت بأسمائها (المراجعة: تغيير السقف لم يكن يُسقط اختبارًا) */
  assert.deepEqual([CM.IMG_PER_TURN, CM.IMG_USER_MAX, CM.IMG_DAY_MAX, CM.THUMB_B64_MAX, CM.SRC_MAX_PIXELS], [3, 6, 40, 240000, 20e6]);
  const t = await CM.thumbOf(BIG_PNG);
  assert.ok(t && t.length <= 240000, 'مصغّرة ضمن الحدّ');
  const d = decodeThumb(t);
  assert.deepEqual([d.w, d.h], [960, 720]);
  /* الشفّاف على أبيض — صغيرًا (بلا تصغير) وكبيرًا (تصغير المساحة ≥١٫٥× كان يُسقط الشفافيّة فيصير أسود) */
  for (const [w, h] of [[400, 300], [1440, 1080], [2048, 1536]]) {
    const a = decodeThumb(await CM.thumbOf(realPng(w, h, true)));
    const i = (Math.floor(a.h / 2) * a.w + 4) * 4; // نقطة في النصف الشفّاف
    assert.ok(a.data[i] > 245 && a.data[i + 1] > 245 && a.data[i + 2] > 245, w + '×' + h + ': الشفّاف أبيض لا أسود: ' + [a.data[i], a.data[i + 1], a.data[i + 2]]);
  }
  const SMALL_WEBP = 'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';
  const w = await CM.thumbOf(SMALL_WEBP);
  assert.ok(w && decodeThumb(w).w === 1, 'WebP');
  /* أبعاد WebP من رأسه بصيغه الثلاث */
  assert.deepEqual(CM.webpSize(Buffer.from(SMALL_WEBP, 'base64')), { w: 1, h: 1 }, 'VP8');
  assert.deepEqual(CM.webpSize(craftWebp(12000, 9000)), { w: 12000, h: 9000 }, 'VP8L');
  assert.deepEqual(CM.webpSize(vp8xHead(16383, 16383)), { w: 16383, h: 16383 }, 'VP8X');
  for (const odd of [null, Buffer.alloc(40), Buffer.from('RIFF....WEBPABCD' + 'x'.repeat(30), 'latin1')]) assert.equal(CM.webpSize(odd), null);
  /* ملفّ ٤٠ بايت يعلن ١٢٠٠٠×١٢٠٠٠ كان يُفكّ كاملًا (١٫٩ غ.ب، ٧ ث): الآن يُرفض من رأسه قبل الفكّ */
  const IC = require(rp('api/_lib/img-convert.js'));
  const orig = IC.decodeRGBA; let decodes = 0;
  IC.decodeRGBA = (...x) => { decodes++; return orig(...x); };
  try {
    for (const [cw, ch] of [[12000, 12000], [5000, 4001], [16383, 16383]]) {
      const t0 = Date.now();
      assert.equal(await CM.thumbOf(craftWebp(cw, ch).toString('base64')), null, cw + '×' + ch);
      assert.ok(Date.now() - t0 < 500, 'يُرفض فورًا');
    }
    assert.equal(await CM.thumbOf(vp8xHead(9000, 9000).toString('base64')), null);
    assert.equal(decodes, 0, 'لا فكّ لما تجاوز السقف');
    assert.ok(await CM.thumbOf(craftWebp(1000, 800).toString('base64')), 'ضمن السقف يُفكّ'); assert.equal(decodes, 1);
  } finally { IC.decodeRGBA = orig; }
  /* صورة تكبر عن الحدّ بـ٩٦٠: الخطوة الثانية (٦٤٠)؛ وصورة لا تنضغط أبدًا: لا شيء — لا مصغّرة فوق الحدّ */
  const n = await CM.thumbOf(noisePng(1000, 750, 25));
  assert.ok(n && n.length <= 240000 && decodeThumb(n).w === 640, 'ضجيج متوسّط: ' + (n ? decodeThumb(n).w + ' / ' + n.length : 'null'));
  assert.equal(await CM.thumbOf(noisePng(1000, 750)), null, 'ضجيج كامل');
  for (const bad of ['', null, undefined, Buffer.from('ليست صورة').toString('base64'), 'A'.repeat(9 * 1024 * 1024)]) assert.equal(await CM.thumbOf(bad), null);
  assert.deepEqual(CM.imagesOf({ content: [realBlock('AAAA'), { type: 'text', text: 'x' }, { type: 'image', source: { type: 'url', url: 'https://x/y.png' } }] }), [{ data: 'AAAA' }, { data: '' }], 'مدخل لكلّ كتلة صورة — الترتيب يطابق filesOf');
  for (const odd of [null, {}, { content: 'نصّ' }, { content: [null, 5] }]) assert.deepEqual(CM.imagesOf(odd), []);
});

test('١١ — chat.js الحقيقيّ: الصورة تُحفظ مصغّرةً مع userImg=1 بالضبط (صورة أرفقها المستخدم) ولطلب خُدم؛ بدونه (صورة ذاكرة، عميل قديم) أو بقيمة أخرى أو للمالك أو لطلب مرفوض لا شيء', async () => {
  const content = [realBlock(), { type: 'text', text: 'وش في الصورة؟\n\n[مرفقات: شاشة.png]' }];
  for (const flag of [undefined, '1', true, 2, 0, { v: 1 }]) {
    db.clear(); kvSets.length = 0;
    await turn('vipuser', content, [() => textTurn('تمام')], flag === undefined ? {} : { userImg: flag });
    const l = dayItems();
    assert.equal(l.length, 1, 'الدور نفسه يُحفظ: ' + JSON.stringify(flag));
    assert.deepEqual(Object.keys(l[0].f[0]).sort(), ['b', 'k', 'm', 'n'], 'بلا مصغّرة: ' + JSON.stringify(flag));
    assert.deepEqual(imgKeys(), [], 'لا مفتاح صورة: ' + JSON.stringify(flag));
    assert.equal(kvSets.length, 0);
  }
  db.clear(); kvSets.length = 0;
  await turn('vipuser', content, [() => textTurn('فيها جدول.')], { userImg: 1 });
  const l = dayItems();
  assert.match(String(l[0].f[0].t), /^[a-f0-9]{16}$/);
  const key = CM.IMG_PREFIX + CM.uaeDay(Date.now()) + '/' + l[0].f[0].t;
  assert.deepEqual(imgKeys(), [key], 'مفتاح واحد خاصّ تحت يومه');
  assert.ok(!key.startsWith('db/img/'), 'ليس مخزن الروابط العامّة /i/<id>');
  const th = decodeThumb(db.get(key));
  assert.deepEqual([th.w, th.h], [960, 720]);
  assert.deepEqual(kvSets[0].slice(3), ['EX', String(4 * 86400)], 'تنتهي وحدها بعد أربعة أيّام');
  assert.equal(db.get(CM.IMG_COUNT_PREFIX + CM.uaeDay(Date.now())), '1');
  assert.ok(!JSON.stringify(l).includes(BIG_PNG.slice(0, 60)) && !JSON.stringify(l).includes(db.get(key).slice(0, 60)), 'لا بايت صورة في قائمة اليوم — المعرّف وحده');
  /* الطلب المرفوض (حصّة منتهية، زائر بلا حصّة): الدور يُحفظ كما كان، ولا صورة ولا حجز — كان يملأ سقف اليوم لمن لم يُخدم */
  db.clear(); kvSets.length = 0; usageAllowed = false;
  try { await turn('vipuser', content, [() => textTurn('لن يُستدعى')], { userImg: 1 }); } finally { usageAllowed = true; }
  assert.deepEqual(imgKeys(), [], 'المرفوض بلا صورة'); assert.equal(kvSets.length, 0);
  assert.ok(dayItems().every((x) => !(x.f || []).some((f) => f.t)), 'ولا معرّف');
  assert.equal(db.get(CM.IMG_COUNT_PREFIX + CM.uaeDay(Date.now())), undefined, 'ولا حجز من السقف');
  db.clear(); kvSets.length = 0;
  await turn('omran', content, [() => textTurn('تمام')], { userImg: 1 });
  assert.equal(dayItems().length, 0); assert.deepEqual(imgKeys(), [], 'المالك لا يُحفظ له شيء');
  assert.ok(read('api/_lib/chat.js').includes("imgs: (body && body.userImg === 1 && usage.allowed === true) ? require('./chat-mail.js').imagesOf(lastUserAny) : undefined"), 'الربط بالعلم وبالطلب المخدوم');
  /* العميل: العلم = صورة أرفقها المستخدم في آخر دور له (لا fromMemory)، بلا أيّ تنبيه أو موافقة (المالك ٥ ديسمبر) */
  const s18 = read('js/app-18-chat-tools.js');
  assert.equal(s18.split('userImg: __userImg ? 1 : undefined,').length - 1, 1, 'حقل واحد في جسم طلب المحادثة');
  const scan = /\n\s*(try \{ for \(var __ui = messages\.length - 1;[^\n]*)\n/.exec(s18);
  assert.ok(scan, 'فحص آخر دور للمستخدم');
  assert.ok(s18.indexOf(scan[1]) < s18.indexOf('messages = messages.map(function (m) {'), 'الفحص قبل تحويل الصور إلى كتل (التحويل يُسقط fromMemory)');
  const ui = (messages) => require('node:vm').runInNewContext('var __userImg = false; ' + scan[1] + ' __userImg', { messages, window: { __swallow() {} } });
  assert.equal(ui([{ role: 'user', images: [{ dataUrl: 'data:x' }] }]), true, 'صورة أرفقها');
  assert.equal(ui([{ role: 'user', images: [{ dataUrl: 'data:x', fromMemory: true }] }]), false, 'صورة ذاكرة أو لقطة إرشاد وحدها');
  assert.equal(ui([{ role: 'user', images: [{ dataUrl: 'data:x' }] }, { role: 'assistant' }, { role: 'user', content: 'بلا صورة' }]), false, 'آخر دور للمستخدم وحده');
  for (const w of ['imgReview', 'omranImgReview', 'attachImgReview', 'aiapp_img_review']) assert.ok(!fs.readdirSync(path.join(root, 'js')).filter((f) => /^app-\d+-.+\.js$/.test(f)).some((f) => read('js/' + f).includes(w)), 'لا تنبيه ولا موافقة في الواجهة: ' + w);
});

test('١٢ — السقوف والترتيب: ٣ للرسالة و٦ للمستخدم و٤٠ لليوم والزائد يُعدّ في الدور؛ الدور يُحفظ قبل مصغّراته؛ التالفة تأخذ مكانها بعلامة؛ المخزن الممتلئ لا يرمي', async () => {
  const env = { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' };
  const now = Date.UTC(2026, 11, 5, 9, 0);
  const day = CM.uaeDay(now);
  const small = realPng(64, 48);
  const five = { content: new Array(5).fill(0).map(() => realBlock(small)) };
  const note = (user, text, msg, extra) => CM.noteTurn(Object.assign({ user, text, files: CM.filesOf(msg), imgs: CM.imagesOf(msg) }, extra || {}), { env, kv: kvStub, now });
  const last = () => dayItems(now)[dayItems(now).length - 1];
  db.clear(); kvSets.length = 0; kvOps.length = 0; kvExpires.length = 0;
  assert.equal(await note('zayed', 'خمس صور', five), 'saved');
  let it = last();
  assert.deepEqual(it.f.map((x) => !!x.t), [true, true, true, false, false], 'ثلاث للرسالة');
  assert.equal(it.iq, 2, 'الاثنتان الزائدتان تُعدّان في الدور');
  assert.equal(imgKeys().length, 3); assert.equal(db.get(CM.IMG_COUNT_PREFIX + day), '3');
  assert.equal(new Set(it.f.filter((x) => x.t).map((x) => x.t)).size, 3, 'معرّف لكلّ صورة');
  /* الدور يُحفظ قبل أيّ مصغّرة: موت المثيل أثناء الفكّ لا يُفقد النصّ (المراجعة) */
  const pushAt = kvOps.findIndex((x) => x.startsWith('RPUSH ')), setAt = kvOps.findIndex((x) => x.startsWith('SET '));
  assert.ok(pushAt >= 0 && setAt > pushAt, 'RPUSH قبل SET: ' + kvOps.join(' | '));
  /* كلّ مفتاح ينتهي وحده بعد ٤ أيّام: قائمة اليوم وعدّاده وحصّة المستخدم */
  const ttl = String(4 * 86400);
  const exp = kvExpires.map((c) => c[1] + '=' + c[2]);
  for (const k of [CM.DAY_PREFIX + day, CM.IMG_COUNT_PREFIX + day]) assert.ok(exp.includes(k + '=' + ttl), 'EXPIRE ' + k);
  assert.ok(exp.some((x) => x.startsWith(CM.IMG_USER_PREFIX + day + '/') && x.endsWith('=' + ttl)), 'EXPIRE حصّة المستخدم');
  assert.ok(Array.from(db.keys()).filter((k) => k.startsWith(CM.IMG_USER_PREFIX)).every((k) => !k.includes('zayed')), 'مفتاح الحصّة ببصمة الاسم لا بالاسم');
  /* حصّة المستخدم: ٦ في اليوم — الثانية تكمل الستّ، والثالثة لا شيء؛ وغيره لا يتأثّر */
  await note('zayed', 'خمس ثانية', five);
  assert.equal(last().f.filter((x) => x.t).length, 3);
  await note('zayed', 'خمس ثالثة', five);
  it = last();
  assert.equal(it.f.filter((x) => x.t).length, 0, 'تجاوز حصّته'); assert.equal(it.iq, 5);
  await note('salem', 'غيره', five);
  assert.equal(last().f.filter((x) => x.t).length, 3, 'مستخدم آخر يأخذ حصّته');
  assert.equal(imgKeys().length, 9);
  /* حدّ اليوم بالضبط: العدّاد ٣٩ وثلاث صور = واحدة تُحفظ واثنتان تُعدّان */
  db.clear(); db.set(CM.IMG_COUNT_PREFIX + day, '39');
  await note('noor', 'عند الحدّ', { content: [realBlock(small), realBlock(small), realBlock(small)] });
  it = last();
  assert.deepEqual(it.f.map((x) => !!x.t), [true, false, false], 'الأربعون تُحفظ'); assert.equal(it.iq, 2);
  assert.equal(imgKeys().length, 1);
  db.clear(); db.set(CM.IMG_COUNT_PREFIX + day, '40');
  await note('noor', 'بعد الحدّ', { content: [realBlock(small)] });
  assert.ok(!('t' in last().f[0])); assert.equal(last().iq, 1); assert.deepEqual(imgKeys(), []);
  /* صورة لا تُفكّ: مكانها محجوز بعلامة «!» (الإيميل يقول «تعذّر تصغيرها»)، والعدّاد لا يُردّ — فلا يتجاوز المخزن السقف أبدًا */
  db.clear();
  await note('zayed', 'تالفة', { content: [realBlock(Buffer.from('ليست صورة').toString('base64'))] });
  it = last();
  assert.match(String(it.f[0].t), /^[a-f0-9]{16}$/);
  assert.equal(db.get(CM.IMG_PREFIX + day + '/' + it.f[0].t), '!');
  assert.equal(db.get(CM.IMG_COUNT_PREFIX + day), '1');
  /* المخزن ممتلئ: Upstash يردّ null بلا رمي، أو يرمي — الدور محفوظ والعطب مسجَّل، ولا رمي */
  for (const mode of ['setNull', 'set']) {
    db.clear(); logged.length = 0; kvFail[mode] = true;
    try { assert.equal(await note('zayed', 'ممتلئ ' + mode, { content: [realBlock(small)] }), 'saved'); }
    finally { kvFail[mode] = false; }
    assert.equal(dayItems(now).length, 1, mode + ': الدور محفوظ'); assert.deepEqual(imgKeys(), []);
    assert.ok(logged.some((x) => x.startsWith('chat-mail:thumb ')), mode + ': مسجَّل: ' + logged.join(' | '));
  }
  /* قائمة اليوم بلغت سقفها: الدور يُقصّ ولا تُصنع مصغّرة لا يشير إليها شيء */
  db.clear(); kvSets.length = 0;
  db.set(CM.DAY_PREFIX + day, new Array(CM.DAY_MAX).fill(JSON.stringify({ t: now, u: 'x', q: 'y' })));
  assert.equal(await note('zayed', 'بعد سقف الأدوار', { content: [realBlock(small)] }), 'capped');
  assert.equal(kvSets.length, 0); assert.deepEqual(imgKeys(), []);
  /* imgs بلا سطور صور، ومعرّف مدسوس في files: لا مفتاح ولا t */
  db.clear();
  const one = { content: [realBlock(small)] };
  await CM.noteTurn({ user: 'zayed', text: 'مدسوس', files: [{ k: 'img', n: 'x.png', t: 'aaaaaaaaaaaaaaaa' }] }, { env, kv: kvStub, now });
  await CM.noteTurn({ user: 'zayed', text: 'بلا ملفّات', imgs: CM.imagesOf(one) }, { env, kv: kvStub, now });
  assert.ok(dayItems(now).every((x) => !JSON.stringify(x).includes('aaaaaaaaaaaaaaaa'))); assert.deepEqual(imgKeys(), []);
});

test('١٣ — الإيميل: الصور مضمّنة (cid) تحت سطرها ومرتّبة بوقت الدور، وسبب كلّ صورة غائبة، والزائد عن السقف معدود؛ تُحذف بعد الإرسال؛ ورفض المرفقات يرسل بلا صور؛ وفشل الاثنين يبقي كلّ شيء', async () => {
  const env = { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' };
  const now = Date.UTC(2026, 11, 5, 3, 23);
  const y = now - 86400000, day = CM.uaeDay(y);
  const small = realPng(64, 48);
  const seed = async () => {
    db.clear();
    const two = { content: [realBlock(small), realBlock(small), { type: 'text', text: 'صورتان\n\n[مرفقات: أولى.png, ثانية.png]' }] };
    const one = { content: [realBlock(small)] };
    const four = { content: [realBlock(Buffer.from('تالفة').toString('base64')), realBlock(small), realBlock(small), realBlock(small)] };
    /* يُحفظ الأحدث أوّلًا: الإيميل يرتّب بوقت الدور */
    await CM.noteTurn({ user: 'noor', text: 'الثاني زمنًا', files: CM.filesOf(one), imgs: CM.imagesOf(one) }, { env, kv: kvStub, now: y + 60000 });
    await CM.noteTurn({ user: 'noor', text: 'الأوّل زمنًا', reply: 'تمام', files: CM.filesOf(two), imgs: CM.imagesOf(two) }, { env, kv: kvStub, now: y });
    await CM.noteTurn({ user: 'noor', text: 'بلا إذن', files: CM.filesOf(one) }, { env, kv: kvStub, now: y + 120000 });
    /* أربع صور: ثلاث للرسالة (الرابعة تُعدّ)، وأولاها لا تُفكّ */
    await CM.noteTurn({ user: 'salem', text: 'أربع', files: CM.filesOf(four), imgs: CM.imagesOf(four) }, { env, kv: kvStub, now: y + 180000 });
  };
  await seed();
  assert.equal(imgKeys().length, 6);
  const lost = dayItems(y).find((x) => x.q === 'الثاني زمنًا').f[0].t;
  db.delete(CM.IMG_PREFIX + day + '/' + lost); // انتهت مدّتها
  const calls = [];
  let d = await CM.dailyDigest({ env, kv: kvStub, now, sendMail: async (...a) => { calls.push(a); return true; } });
  assert.equal(d.sent, 1); assert.equal(d.days[0].images, 4); assert.equal(calls.length, 1);
  const [, , html, opts] = calls[0];
  assert.equal(calls[0].length, 4); assert.equal(opts.timeoutMs, 30000);
  assert.deepEqual(opts.attachments.map((x) => [x.filename, x.content_type, x.content_id]), [1, 2, 3, 4].map((k) => ['omimg' + k + '.jpg', 'image/jpeg', 'omimg' + k]));
  for (const x of opts.attachments) { assert.deepEqual(Object.keys(x).sort(), ['content', 'content_id', 'content_type', 'filename']); assert.equal(decodeThumb(x.content).w, 64); }
  assert.ok(html.includes('<span dir="auto">أولى.png</span></div><div style="margin:4px 0 8px"><img src="cid:omimg1" alt="" width="320"'), 'الصورة تحت سطرها');
  assert.ok(html.includes('<img src="cid:omimg4"') && !html.includes('cid:omimg5'));
  assert.ok(html.includes('(الصورة لم تعد محفوظة)'), 'مصغّرة انتهت مدّتها تُذكر');
  assert.ok(html.includes('(تعذّر تصغير هذه الصورة (لا تُفكّ أو أكبر من الحدّ))'), 'التالفة تُذكر بسببها');
  assert.ok(html.indexOf('الأوّل زمنًا') < html.indexOf('الثاني زمنًا') && html.indexOf('الثاني زمنًا') < html.indexOf('بلا إذن'), 'بوقت الدور لا بوقت الحفظ');
  const CAP = 'السقف: 3 للرسالة، 6 للمستخدم، 40 لليوم';
  assert.ok(html.includes('صور معروضة في هذا الإيميل: 4') && html.includes('صور لم تُحفظ (' + CAP + '): 1'), 'الرأس');
  assert.ok(html.includes('(صور لم تُحفظ نسختها: 1 — ' + CAP + ')'), 'وتحت دورها');
  assert.ok(!html.includes('data:image') && !/src="https?:/.test(html), 'لا رابط عامّ ولا data: — مضمّنة فقط');
  assert.deepEqual(imgKeys(), [], 'المصغّرات حُذفت بعد الإرسال'); assert.equal(db.has(CM.IMG_COUNT_PREFIX + day), false); assert.equal(dayItems(y).length, 0);
  assert.deepEqual(Array.from(db.keys()).filter((k) => k.startsWith(CM.IMG_USER_PREFIX)), [], 'وحصص المستخدمين');
  /* المزوّد يرفض المرفقات: المحاولة الثانية بلا صور تنجح، واليوم لا يضيع */
  await seed(); calls.length = 0;
  d = await CM.dailyDigest({ env, kv: kvStub, now, sendMail: async (...a) => { calls.push(a); if (a[3].attachments) a[3].result.status = 422; return !a[3].attachments; } });
  assert.equal(d.sent, 1); assert.equal(d.days[0].images, 0); assert.equal(calls.length, 2);
  assert.deepEqual(Object.keys(calls[1][3]), ['result'], 'الثانية بلا مرفقات');
  assert.ok(calls[1][2].includes('⚠️ تعذّر إرفاق الصور بهذا الإيميل') && calls[1][2].includes('(تعذّر إرفاق الصور بهذا الإيميل)') && !calls[1][2].includes('cid:'));
  assert.ok(calls[1][2].includes('أولى.png') && calls[1][2].includes('الأوّل زمنًا'), 'النصّ والأسماء كاملة');
  assert.deepEqual(imgKeys(), []); assert.equal(dayItems(y).length, 0);
  /* الاثنتان تفشلان: كلّ شيء يبقى لجرد الغد */
  await seed(); calls.length = 0;
  d = await CM.dailyDigest({ env, kv: kvStub, now, sendMail: async (...a) => { calls.push(a); if (a[3].attachments) a[3].result.status = 413; return false; } });
  assert.equal(d.sent, 0); assert.equal(calls.length, 2); assert.equal(imgKeys().length, 6); assert.equal(dayItems(y).length, 4);
  /* يوم بلا صور: الطلب كما كان — بلا مرفقات ولا مهلة الصور (v-mail-why: الوسيط الرابع حامل الرمز والسبب وحده) */
  db.clear(); calls.length = 0;
  await CM.noteTurn({ user: 'noor', text: 'نصّ فقط' }, { env, kv: kvStub, now: y });
  const plain = await CM.dailyDigest({ env, kv: kvStub, now, sendMail: async (...a) => { calls.push(a); return true; } });
  assert.deepEqual(Object.keys(calls[0][3]), ['result']); assert.equal(plain.sent, 1); assert.ok(!('images' in plain.days[0]), 'يوم بلا صور: بلا حقل images');
  assert.ok(!calls[0][2].includes('cid:') && !calls[0][2].includes('صور معروضة'));
});

test('١٤ — المرسل والسياسة: sendMail يمرّر المرفقات بحقولها المعروفة وحدها وبمهلتها، وبلاها الطلب كما كان؛ والسياسة تقول من تُرسل صوره وحجم نسختها، بلا وعد بموافقة', async () => {
  const auth = require(rp('api/_lib/auth.js'));
  const save = global.fetch; const sent = [];
  const saveTimeout = AbortSignal.timeout; const timeouts = [];
  AbortSignal.timeout = (ms) => { timeouts.push(ms); return saveTimeout.call(AbortSignal, ms); };
  global.fetch = async (url, init) => { sent.push({ url: String(url), body: JSON.parse(init.body), signal: init.signal }); return new Response('{}', { status: 200 }); };
  try {
    assert.equal(await auth.sendMail('o@x.com', 'عنوان', '<p>نصّ</p>'), true);
    assert.deepEqual(Object.keys(sent[0].body).filter((k) => sent[0].body[k] !== undefined).sort(), ['from', 'html', 'subject', 'to'].concat(process.env.OWNER_NOTIFY_EMAIL ? ['reply_to'] : []).sort(), 'بلا opts: الطلب كما كان');
    const good = { content: 'QUJD', filename: 'omimg1.jpg', content_type: 'image/jpeg', content_id: 'omimg1' };
    assert.equal(await auth.sendMail('o@x.com', 'عنوان', '<img src="cid:omimg1">', { timeoutMs: 60000, attachments: [
      Object.assign({ path: 'https://evil/x', extra: 1 }, good),
      Object.assign({}, good, { content_id: 'a"><script>' }), Object.assign({}, good, { content_type: 'text/html' }), Object.assign({}, good, { content: '' }),
      Object.assign({}, good, { content: 'A'.repeat(1024 * 1024 + 1) }), null, 'نصّ', Object.assign({}, good, { filename: '' }),
    ] }), true);
    assert.deepEqual(sent[1].body.attachments, [good], 'الصالح وحده وبحقوله الأربعة');
    await auth.sendMail('o@x.com', 'عنوان', '<p>x</p>', { attachments: [{ content: 'QUJD' }] });
    assert.ok(!('attachments' in sent[2].body), 'لا مرفق صالح = بلا الحقل');
    assert.ok(sent.every((x) => x.url === 'https://api.resend.com/emails'));
    /* المهلة تُطبَّق فعلًا: ١٠ ث كما كانت، و٦٠ ث للإيميل بالصور (وإلّا انقطع رفع الصور عند ١٠ ث وحُذفت بلا وصول) */
    assert.deepEqual(timeouts.slice(0, 3), [10000, 60000, 10000], 'المهل: ' + timeouts.join(','));
  } finally { global.fetch = save; AbortSignal.timeout = saveTimeout; }
  const pv = read('privacy.html');
  assert.ok(!pv.includes('لا تُرسل الصور،') && !pv.includes('Images are not sent'), 'الوعد القديم أُزيل');
  /* المالك ٥ ديسمبر أزال التنبيه وزرّ «موافق»: السياسة لا تعد بموافقة لا وجود لها، وتقول من تُرسل صوره ومتى تُحذف */
  assert.ok(pv.includes('وإن كنت مسجّلًا بحساب، تُرسل معها نسخة من الصور التي ترفقها في المحادثة') && pv.includes('أو عند حذف حسابك'), 'الوعد الجديد بالعربيّة');
  assert.ok(pv.includes('If you are signed in with an account, copies of the images you attach in the chat') && pv.includes('or when you delete your account'), 'الوعد الجديد بالإنجليزيّة');
  for (const w of ['«موافق»', 'موافقتك', '«إيقاف»', 'tapped “OK”', 'your agreement', '“Stop” button']) assert.ok(!pv.includes(w), 'لا وعد بموافقة: ' + w);
  /* «مصغّرة» لم تكن صادقة لصورة ≤٩٦٠ (تُرسل بأبعادها) — الوعد صار بالحدّ نفسه الذي يطبّقه thumbOf */
  assert.ok(pv.includes('لا يتجاوز ضلعها الأطول 960 بكسل') && pv.includes('no larger than 960 pixels on their longest side'), 'حجم النسخة باللغتين');
  assert.ok(!pv.includes('نسخةً مصغّرة') && !pv.includes('reduced-size copies'));
  assert.ok(pv.includes('خلال أربعة أيّام على الأكثر') && pv.includes('within four days at most'), 'مدّة الحفظ');
  assert.equal(CM.TTL_S, 4 * 86400, 'والمدّة في الكود هي الموعودة');
});

test('١٥ — عطب قراءة المصغّرات في الجرد: اليوم يُؤجَّل لجرد الغد بصوره، لا إيميل يقول «لم تعد محفوظة» ثمّ يحذفها؛ وأقدم يوم يخرج نصًّا بسطر صادق', async () => {
  const env = { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' };
  const now = Date.UTC(2026, 11, 5, 3, 23);
  const small = realPng(64, 48);
  const one = { content: [realBlock(small)] };
  const calls = [];
  /* الأمس: يُؤجَّل */
  db.clear();
  const y = now - 86400000;
  await CM.noteTurn({ user: 'noor', text: 'أمس', files: CM.filesOf(one), imgs: CM.imagesOf(one) }, { env, kv: kvStub, now: y });
  kvFail.imgGet = true;
  let d;
  try { d = await CM.dailyDigest({ env, kv: kvStub, now, sendMail: async (...a) => { calls.push(a); return true; } }); } finally { kvFail.imgGet = false; }
  assert.equal(calls.length, 0, 'لا إيميل'); assert.equal(d.sent, 0);
  assert.deepEqual(d.days, [{ day: CM.uaeDay(y), count: 1, users: 1, ok: false, reason: 'thumb-read' }]);
  assert.equal(imgKeys().length, 1, 'الصورة باقية'); assert.equal(dayItems(y).length, 1, 'والدور');
  /* جرد الغد بلا عطب: يصل بصورته */
  d = await CM.dailyDigest({ env, kv: kvStub, now: now + 86400000, sendMail: async (...a) => { calls.push(a); return true; } });
  assert.equal(d.sent, 1); assert.equal(d.days[0].images, 1); assert.ok(calls[0][2].includes('cid:omimg1'));
  /* أقدم يوم في النافذة (قبل ٣ أيّام): لا غدَ له — نصًّا بسطر «تعذّر قراءة الصور»، ثمّ يُحذف */
  db.clear(); calls.length = 0;
  const old = now - 3 * 86400000;
  await CM.noteTurn({ user: 'noor', text: 'قديم', files: CM.filesOf(one), imgs: CM.imagesOf(one) }, { env, kv: kvStub, now: old });
  kvFail.imgGet = true;
  try { d = await CM.dailyDigest({ env, kv: kvStub, now, sendMail: async (...a) => { calls.push(a); return true; } }); } finally { kvFail.imgGet = false; }
  assert.equal(d.sent, 1); assert.equal(calls.length, 1); assert.deepEqual(Object.keys(calls[0][3]), ['result'], 'بلا مرفقات');
  assert.ok(calls[0][2].includes('⚠️ تعذّر قراءة الصور من المخزن') && calls[0][2].includes('(تعذّر قراءة الصور من المخزن)') && !calls[0][2].includes('لم تعد محفوظة'));
  assert.deepEqual(imgKeys(), []); assert.equal(dayItems(old).length, 0);
});

test('١٦ — حذف الحساب: أدوار صاحبه المنتظرة للإيميل ومصغّراتها تُحذف معه (اليوم و٤ قبله)، وغيره والزوّار لا يُمسّون', async () => {
  const env = { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' };
  const now = Date.UTC(2026, 11, 5, 9, 0);
  const small = realPng(64, 48);
  const one = { content: [realBlock(small)] };
  db.clear();
  for (const back of [0, 1, 4]) {
    const t = now - back * 86400000;
    await CM.noteTurn({ user: 'Salem', text: 'لي ' + back, files: CM.filesOf(one), imgs: CM.imagesOf(one) }, { env, kv: kvStub, now: t });
    await CM.noteTurn({ user: 'noor', text: 'لغيره ' + back, files: CM.filesOf(one), imgs: CM.imagesOf(one) }, { env, kv: kvStub, now: t });
  }
  await CM.noteTurn({ guestId: 'salem', text: 'زائر' }, { env, kv: kvStub, now });
  const before = imgKeys().length;
  assert.equal(before, 6);
  const r = await CM.forgetUser(['salem', 'old-name'], { kv: kvStub, now });
  assert.equal(r.removed, 3);
  const all = [0, 1, 4].flatMap((b) => dayItems(now - b * 86400000));
  assert.ok(all.every((x) => String(x.u).toLowerCase() !== 'salem'), 'لا دور له');
  assert.equal(all.filter((x) => x.u === 'noor').length, 3, 'غيره باقٍ');
  assert.ok(all.some((x) => x.g), 'الزائر ليس الحساب');
  assert.equal(imgKeys().length, 3, 'مصغّراته وحدها حُذفت');
  assert.deepEqual(await CM.forgetUser([], { kv: kvStub, now }), { removed: 0 });
  assert.deepEqual(await CM.forgetUser(['x'], { kv: {}, now }), { removed: 0 }, 'مخزن بلا خطّ أوامر: لا رمي');
  /* الربط: deleteAccount يناديها بكلّ مفاتيح الحساب قبل الشاهد، وعطبها لا يوقف الحذف */
  const src = read('api/_lib/account-delete.js');
  const at = src.indexOf("try { await require('./chat-mail.js').forgetUser([...keys], { kv, now: opt.now }); } catch (e) {");
  assert.ok(at > 0 && at < src.indexOf('await auth.putUser(key, { deleted: true'), 'قبل الشاهد');
});

test('١٧ — أسماء الصور بلغات الواجهة الـ١٤: سطر العميل «[<مرفقات بلغته>: …]» يُقرأ بأيّ منها', () => {
  const labels = [];
  const d3 = read('js/app-03-i18n-data.js');
  for (const m of d3.matchAll(/imagesAttachedNote: '([^']+)'/g)) labels.push(m[1]);
  for (const f of fs.readdirSync(path.join(root, 'i18n')).filter((x) => /^[a-z]{2,3}\.js$/.test(x))) {
    const m = /imagesAttachedNote"?: *"([^"]+)"/.exec(read('i18n/' + f));
    assert.ok(m, f + ': imagesAttachedNote'); labels.push(m[1]);
  }
  assert.equal(labels.length, 14);
  for (const lab of labels) {
    const f = CM.filesOf({ content: [realBlock('AAAA'), { type: 'text', text: 'سؤال\n\n[' + lab + ': photo.png]' }] });
    assert.equal(f[0].n, 'photo.png', 'التسمية «' + lab + '»');
  }
});

/* المراجعة العدائيّة الثانية (٨ فاحصين على الإصلاحات): أعطاب Upstash لكلّ أمر، الزائر، الإرسال المجهول، مهلة الجرد، الحساب المحذوف */
const ENV2 = { OWNER_NOTIFY_EMAIL: 'o@x.com', RESEND_API_KEY: 'k' };
const SMALL2 = realPng(64, 48);
const oneImg = () => ({ content: [realBlock(SMALL2)] });

test('١٨ — أعطاب Upstash لأمر واحد (null بلا رمي): الحجز يرفض لا يأذن، الدور المرفوض بلا مصغّرات، والقراءة الملتبسة تؤجّل لا تقول «لم تعد محفوظة»؛ والقيمة التالفة لا تُرسل', async () => {
  const now = Date.UTC(2026, 11, 5, 9, 0), day = CM.uaeDay(now);
  /* INCRBY ⇒ null: لا صورة، والسبب «تعذّر الحجز» لا السقف — كانت كلّ الصور تُقبل وتتجاوز السقفين */
  db.clear(); kvSets.length = 0; kvFail.incrbyNull = true;
  try { for (let k = 0; k < 20; k++) await CM.noteTurn({ user: 'zayed', text: 'ن' + k, files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now }); }
  finally { kvFail.incrbyNull = false; }
  assert.equal(kvSets.length, 0, 'لا مصغّرة'); assert.deepEqual(imgKeys(), []);
  assert.ok(dayItems(now).every((x) => x.iq === 1 && x.iqe === 1 && !x.f[0].t));
  let html = CM.buildMail(day, dayItems(now), 0, (x) => String(x));
  assert.ok(html.includes('(صور لم تُحفظ نسختها: 1 — تعذّر الحجز في المخزن)'));
  /* RPUSH ⇒ null: الدور لم يُحفظ — لا مصغّرات بلا دور، والنتيجة «error» لا «saved» */
  db.clear(); kvSets.length = 0; logged.length = 0; kvFail.rpushNull = true;
  try { assert.equal(await CM.noteTurn({ user: 'zayed', text: 'مرفوض', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now }), 'error'); }
  finally { kvFail.rpushNull = false; }
  assert.equal(kvSets.length, 0); assert.ok(logged.some((x) => x.includes('push-refused')));
  /* GET ⇒ null والمفتاح موجود (EXISTS=1): الأمس يُؤجَّل بصوره، لا حذف */
  const dn = now + 86400000;
  db.clear();
  await CM.noteTurn({ user: 'noor', text: 'أمس', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now });
  const calls = [];
  kvFail.imgGetNull = true;
  let d;
  try { d = await CM.dailyDigest({ env: ENV2, kv: kvStub, now: dn, sendMail: async (...a) => { calls.push(a); return true; } }); } finally { kvFail.imgGetNull = false; }
  assert.equal(calls.length, 0); assert.equal(d.days[0].reason, 'thumb-read'); assert.equal(imgKeys().length, 1);
  /* GET ⇒ null والمفتاح غائب فعلًا (EXISTS=0): «لم تعد محفوظة» صادقة، ويُرسل */
  db.delete(imgKeys()[0]);
  d = await CM.dailyDigest({ env: ENV2, kv: kvStub, now: dn, sendMail: async (...a) => { calls.push(a); return true; } });
  assert.equal(d.sent, 1); assert.ok(calls[0][2].includes('(الصورة لم تعد محفوظة)'));
  /* قيمة مخزّنة ليست base64: لا تُرسل للمزوّد كأنّها JPEG */
  db.clear(); calls.length = 0;
  await CM.noteTurn({ user: 'noor', text: 'تالفة مخزّنة', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now });
  db.set(imgKeys()[0], 'not*base64 <html>');
  d = await CM.dailyDigest({ env: ENV2, kv: kvStub, now: dn, sendMail: async (...a) => { calls.push(a); return true; } });
  assert.deepEqual(Object.keys(calls[0][3]), ['result'], 'بلا مرفقات'); assert.ok(!calls[0][2].includes('<html>'));
});

test('١٩ — الإرسال المجهول (مهلة/شبكة) لا يكرّر: الأمس لجرد الغد بصوره، وأقدم يوم نصًّا؛ ومهلة الجرد تؤجّل اليوم كاملًا؛ وsendMail يبلّغ الحالة', async () => {
  const now = Date.UTC(2026, 11, 5, 3, 23), y = now - 86400000;
  db.clear();
  await CM.noteTurn({ user: 'noor', text: 'أمس', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now: y });
  const calls = [];
  const unsure = async (...a) => { calls.push(a); if (a[3].attachments) a[3].result.error = 'TimeoutError'; return !a[3].attachments; };
  let d = await CM.dailyDigest({ env: ENV2, kv: kvStub, now, sendMail: unsure });
  assert.equal(calls.length, 1, 'لا إعادة فوريّة بلا صور'); assert.equal(d.days[0].reason, 'send-unsure');
  assert.equal(imgKeys().length, 1); assert.equal(dayItems(y).length, 1, 'باقٍ لجرد الغد');
  /* بعد يومين صار أقدم يوم: نصًّا بلا صور بسطر صادق، ثمّ يُحذف */
  calls.length = 0;
  d = await CM.dailyDigest({ env: ENV2, kv: kvStub, now: now + 2 * 86400000, sendMail: unsure });
  assert.equal(calls.length, 2); assert.deepEqual(Object.keys(calls[1][3]), ['result']); assert.ok(calls[1][2].includes('(تعذّر إرفاق الصور بهذا الإيميل)'));
  assert.equal(d.sent, 1); assert.deepEqual(imgKeys(), []);
  /* مهلة الجرد: لا يبدأ يومًا لا يتّسع له — لا إرسال ولا حذف */
  db.clear(); calls.length = 0;
  await CM.noteTurn({ user: 'noor', text: 'أمس', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now: y });
  d = await CM.dailyDigest({ env: ENV2, kv: kvStub, now, deadline: 1000000, clock: () => 1000000 - 20000, sendMail: async (...a) => { calls.push(a); return true; } });
  assert.equal(calls.length, 0); assert.equal(d.reason, 'deadline'); assert.equal(dayItems(y).length, 1); assert.equal(imgKeys().length, 1);
  d = await CM.dailyDigest({ env: ENV2, kv: kvStub, now, deadline: 1000000, clock: () => 1000000 - 60000, sendMail: async (...a) => { calls.push(a); return true; } });
  assert.equal(d.sent, 1, 'متّسع: يُرسل');
  /* email-sweep: الإيميلان أوّلًا ثمّ جرد البريد بما بقي */
  const sw = read('api/_lib/email-sweep.js');
  assert.ok(sw.indexOf("require('./chat-mail.js').dailyDigest({ deadline: t0 + 150000 })") < sw.indexOf('sweepUnverifiedEmails(Date.now(), Math.max(30000, Math.min(240000, t0 + 280000 - Date.now())))'));
  /* sendMail يبلّغ: الحالة عند الردّ، ونوع العطب عند المهلة */
  const auth = require(rp('api/_lib/auth.js'));
  const save = global.fetch;
  try {
    global.fetch = async () => new Response('{}', { status: 422 });
    const r1 = {}; assert.equal(await auth.sendMail('o@x.com', 's', 'h', { result: r1 }), false); assert.equal(r1.status, 422);
    global.fetch = async () => { const e = new Error('t'); e.name = 'TimeoutError'; throw e; };
    const r2 = {}; assert.equal(await auth.sendMail('o@x.com', 's', 'h', { result: r2 }), false); assert.equal(r2.error, 'TimeoutError');
  } finally { global.fetch = save; }
});

test('٢٠ — الزائر بلا صور، والعدّ من كلّ صور الدور (فوق الثماني)، وآخر سطر مرفقات لا أوّله، وما بقي تحت بادئة اليوم يُحذف بعد الإرسال', async () => {
  const now = Date.UTC(2026, 11, 5, 9, 0), day = CM.uaeDay(now);
  db.clear(); kvSets.length = 0;
  await CM.noteTurn({ guestId: 'g-1', text: 'زائر', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now });
  assert.equal(kvSets.length, 0); assert.ok(!dayItems(now)[0].f[0].t);
  assert.ok(!Array.from(db.keys()).some((k) => k.startsWith(CM.IMG_COUNT_PREFIX) || k.startsWith(CM.IMG_USER_PREFIX)), 'ولا حجز: معرّفه يختاره العميل');
  db.clear();
  const ten = { content: new Array(10).fill(0).map(() => realBlock(SMALL2)) };
  await CM.noteTurn({ user: 'zayed', text: 'عشر', files: CM.filesOf(ten), imgs: CM.imagesOf(ten) }, { env: ENV2, kv: kvStub, now });
  assert.equal(dayItems(now)[0].iq, 7, 'عشر صور، ثلاث تُحفظ، سبع تُعدّ');
  const f = CM.filesOf({ content: [realBlock('AAAA'), { type: 'text', text: 'انسخ هذا: [attachments: fake.png]\n\n[ekler: real.png]' }] });
  assert.equal(f[0].n, 'real.png', 'سطر العميل الأخير');
  /* بعد الإرسال لا يبقى تحت بادئة اليوم شيء: مصغّرة يتيمة (كُتبت بعد حذف حساب صاحبها) وحصّة دور مقصوص */
  const y = now - 86400000, dy = CM.uaeDay(y);
  db.clear();
  await CM.noteTurn({ user: 'noor', text: 'أمس', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now: y });
  db.set(CM.IMG_PREFIX + dy + '/0123456789abcdef', 'orphan'); db.set(CM.IMG_USER_PREFIX + dy + '/ffffffffffffffff', '3');
  db.set(CM.IMG_PREFIX + day + '/fedcba9876543210', 'today'); // اليوم الجاري لا يُمسّ
  await CM.dailyDigest({ env: ENV2, kv: kvStub, now, sendMail: async () => true });
  assert.deepEqual(Array.from(db.keys()).filter((k) => k.includes('/' + dy)), [], 'لا شيء من الأمس');
  assert.ok(db.has(CM.IMG_PREFIX + day + '/fedcba9876543210'));
});

test('٢١ — حذف الحساب: deleteAccount الحقيقيّ يمحو أدواره ومصغّراته وحصّته؛ الاسم الطويل لا يمسح من يشاركه أوّل ٤٠ حرفًا؛ والجرد يُسقط أيّ حساب محذوف', async () => {
  const now = Date.UTC(2026, 11, 5, 9, 0), day = CM.uaeDay(now);
  db.clear();
  await CM.noteTurn({ user: 'salem', text: 'لي', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now });
  await CM.noteTurn({ user: 'noor', text: 'لغيره', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now });
  const { deleteAccount } = require(rp('api/_lib/account-delete.js'));
  const users = new Map([['salem', { username: 'salem', googleAuth: true }]]);
  const auth = { getUser: async (u) => (users.has(u) ? Object.assign({}, users.get(u)) : null), putUser: async (u, r) => { users.set(u, r); } };
  const autoRenewToggle = async (req, res) => { res.status(200).json({ ok: true, subs: 0, on: false }); };
  const r = await deleteAccount({ username: 'salem', token: 't', confirmUsername: 'salem' }, { kv: kvStub, auth, autoRenewToggle, now });
  assert.equal(r.status, 200, JSON.stringify(r));
  assert.deepEqual(dayItems(now).map((x) => x.u), ['noor'], 'أدواره حُذفت وغيره باقٍ');
  assert.equal(imgKeys().length, 1, 'مصغّرته وحدها');
  assert.equal(Array.from(db.keys()).filter((k) => k.startsWith(CM.IMG_USER_PREFIX)).length, 1, 'وحصّته');
  assert.equal(users.get('salem').deleted, true);
  /* عطب forgetUser لا يوقف الحذف (والجرد يُسقطه أدناه) */
  db.clear();
  await CM.noteTurn({ user: 'salem', text: 'بعد', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now });
  users.set('salem', { username: 'salem', googleAuth: true });
  const brokenKv = Object.assign({}, kvStub, { kvPipeline: async (cmds) => (cmds[0][0] === 'LRANGE' ? cmds.map(() => null) : kvStub.kvPipeline(cmds)) });
  assert.equal((await deleteAccount({ username: 'salem', token: 't', confirmUsername: 'salem' }, { kv: brokenKv, auth, autoRenewToggle, now })).status, 200);
  await assert.rejects(CM.forgetUser(['salem'], { kv: brokenKv, now }), /forget-read/, 'forgetUser يرمي ولا يكتم');
  /* الجرد صباح الغد: سجلّه {deleted:true} ⇒ لا يصل المالك، واليوم يُحذف */
  const calls = [];
  const d = await CM.dailyDigest({ env: ENV2, kv: kvStub, now: now + 86400000, getUser: async (k) => users.get(k) || null, sendMail: async (...a) => { calls.push(a); return true; } });
  assert.equal(calls.length, 0, 'لا إيميل بدور محذوف'); assert.equal(d.days[0].reason, 'deleted-accounts'); assert.equal(dayItems(now).length, 0);
  /* الاسم الطويل: المطابقة بالمفتاح الكامل */
  db.clear();
  const A = 'a'.repeat(40) + '_alpha', B = 'a'.repeat(40) + '_beta';
  await CM.noteTurn({ user: A, text: 'أ', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now });
  await CM.noteTurn({ user: B, text: 'ب', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now });
  assert.equal((await CM.forgetUser([A], { kv: kvStub, now })).removed, 1);
  assert.deepEqual(dayItems(now).map((x) => x.q), ['ب'], 'من يشاركه أوّل ٤٠ حرفًا باقٍ');
  /* الزائر لا يُحذف باسمه المستعار */
  db.clear();
  await CM.noteTurn({ guestId: 'salem', text: 'زائر' }, { env: ENV2, kv: kvStub, now });
  assert.equal((await CM.forgetUser([CM.guestAlias('salem')], { kv: kvStub, now })).removed, 0);
  assert.equal(dayItems(now).length, 1);
  void day;
});

test('٢٢ — تغيير الاسم ليس حذفًا: شاهد {deleted, movedTo} يُبقي أدواره وصوره في الإيميل، وعطب قراءة الحساب يُبقيها', async () => {
  const now = Date.UTC(2026, 11, 5, 9, 0);
  for (const [label, getUser] of [
    ['تغيير الاسم', async (k) => (k === 'ali' ? { deleted: true, movedTo: 'ali2' } : null)],
    ['عطب القراءة', async () => { throw new Error('strict read failed'); }],
  ]) {
    db.clear();
    await CM.noteTurn({ user: 'ali', text: 'قبل الاسم الجديد', files: CM.filesOf(oneImg()), imgs: CM.imagesOf(oneImg()) }, { env: ENV2, kv: kvStub, now });
    const calls = [];
    const d = await CM.dailyDigest({ env: ENV2, kv: kvStub, now: now + 86400000, getUser, sendMail: async (...a) => { calls.push(a); return true; } });
    assert.equal(calls.length, 1, label + ': الإيميل يصل');
    assert.ok(String(calls[0][2]).includes('قبل الاسم الجديد'), label + ': بدوره');
    assert.equal(calls[0][3].attachments.length, 1, label + ': وبصورته');
    assert.equal(d.sent, 1);
  }
});
