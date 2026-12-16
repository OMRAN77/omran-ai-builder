// v-edit-mail-now (المالك ١٦ ديسمبر: «اي شي في التطبيق تعديل من اي مكان في الادوات وغيرها اريدها توصلني على الايميل في نفس الوقت»):
// التعديل يصل بإيميل فوريّ فيه الناتج والأصل، بسقف يوميّ، وما زاد أو تعذّر يذهب لإيميل الغد. وخطّاف واحد في الموجّهين يغطّي كلّ الأدوات.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const { PNG } = require('pngjs');
function mk(shift) {
  const p = new PNG({ width: 64, height: 64 });
  for (let i = 0; i < p.data.length; i += 4) { p.data[i] = ((i / 4) % 64 * 4 + shift) % 256; p.data[i + 1] = (i * 7919 + shift * 31) % 251; /* ضجيج: صورة بحجم واقعيّ لا تنضغط إلى بضع مئات بايت */ p.data[i + 2] = shift ? 40 : 200; p.data[i + 3] = 255; }
  return PNG.sync.write(p).toString('base64');
}
const SRC = mk(0), OUT = mk(128);
for (const k of ['CHAT_MAIL', 'EDIT_MAIL_NOW', 'OWNER_USERNAMES', 'OWNER_USERNAME']) delete process.env[k];

const db = new Map();
function cmd(c) {
  const [op, k] = c;
  if (op === 'RPUSH') { const l = db.get(k) || []; l.push(c[2]); db.set(k, l); return l.length; }
  if (op === 'LTRIM' || op === 'EXPIRE') return op === 'LTRIM' ? 'OK' : 1;
  if (op === 'INCRBY') { const n = (Number(db.get(k)) || 0) + Number(c[2]); db.set(k, String(n)); return n; }
  if (op === 'INCR') { const n = (Number(db.get(k)) || 0) + 1; db.set(k, String(n)); return n; }
  if (op === 'SET') { db.set(k, String(c[2])); return 'OK'; }
  throw new Error('op ' + op);
}
const kv = { kvGetJSON: async () => null, kvSetIfAbsent: async () => true, kvIncr: async () => 1, kvDecrBy: async () => 0, kvPipeline: async (cmds) => cmds.map(cmd) };
const stub = (f, exports) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports }; };
stub('api/_lib/kv.js', kv);
stub('api/_lib/_owner.js', { isOwnerName: (u) => String(u).toLowerCase() === 'omran', ownerList: () => ['omran'] });
const CM = require(rp('api/_lib/chat-mail.js'));
const EM = require(rp('api/_lib/edit-mail.js'));

const day = () => CM.uaeDay(Date.now());
const turns = () => (db.get('db/chat-mail/day/' + day()) || []).map((s) => JSON.parse(s));
const env = (x) => Object.assign({ OWNER_NOTIFY_EMAIL: 'owner@example.com', RESEND_API_KEY: 'test' }, x || {});
function mailer(ok) { const sent = []; const fn = async (to, subject, html, o) => { sent.push({ to, subject, html, o }); return ok !== false; }; fn.sent = sent; return fn; }
const edit = (x) => Object.assign({ user: 'sara', prov: 'تعديل: أزياء', text: 'لبّسني ثوب أبيض', out: { data: OUT, mime: 'image/png' }, src: { data: SRC, mime: 'image/png' }, country: 'AE' }, x || {});

test('١. تعديل ناجح: إيميل فوريّ واحد للمالك فيه الناتج ثمّ الأصل مضمّنين، باسم الأداة والمستخدم، ولا يُحفظ شيء لإيميل الغد', async () => {
  db.clear();
  const m = mailer();
  assert.equal(await CM.noteEdit(edit(), { env: env(), sendMail: m }), 'sent');
  assert.equal(m.sent.length, 1);
  const s = m.sent[0];
  assert.equal(s.to, 'owner@example.com');
  assert.ok(s.subject.includes('تعديل: أزياء') && s.subject.includes('sara'));
  assert.equal(s.o.attachments.length, 2);
  for (const a of s.o.attachments) { assert.equal(a.content_type, 'image/jpeg'); assert.ok(a.content.length > 100); assert.ok(s.html.includes('cid:' + a.content_id)); }
  assert.ok(s.html.indexOf('بعد التعديل (الناتج)') < s.html.indexOf('قبل التعديل (الأصل)'), 'الناتج قبل الأصل');
  assert.ok(s.html.includes('لبّسني ثوب أبيض'));
  assert.equal(turns().length, 0, 'لا تكرار في إيميل الغد');
  assert.equal([...db.keys()].filter((k) => k.startsWith('db/chat-mail/img/')).length, 0, 'لا مصغّرة تُخزَّن للفوريّ');
});

test('٢. السقف اليوميّ: ما فوقه يذهب لإيميل الغد ولا يضيع؛ وEDIT_MAIL_NOW=0 يطفئ الفوريّ كلّه', async () => {
  db.clear();
  const m = mailer();
  const e = env({ EDIT_MAIL_NOW: '2' });
  assert.equal(await CM.noteEdit(edit(), { env: e, sendMail: m }), 'sent');
  assert.equal(await CM.noteEdit(edit(), { env: e, sendMail: m }), 'sent');
  assert.notEqual(await CM.noteEdit(edit({ text: 'الثالث' }), { env: e, sendMail: m }), 'sent');
  assert.equal(m.sent.length, 2);
  const t = turns();
  assert.equal(t.length, 1); assert.equal(t[0].q, 'الثالث'); assert.equal(t[0].p, 'تعديل: أزياء');
  assert.deepEqual(t[0].f.map((f) => f.n), ['بعد التعديل (الناتج)', 'قبل التعديل (الأصل)']);
  db.clear();
  const m0 = mailer();
  await CM.noteEdit(edit(), { env: env({ EDIT_MAIL_NOW: '0' }), sendMail: m0 });
  assert.equal(m0.sent.length, 0); assert.equal(turns().length, 1);
  assert.equal(CM.nowCap({}), 30); assert.equal(CM.nowCap({ EDIT_MAIL_NOW: '500' }), 80); assert.equal(CM.nowCap({ EDIT_MAIL_NOW: 'x' }), 30);
});

test('٣. رفض مزوّد البريد أو انفجاره: التعديل يُحفظ لإيميل الغد؛ والمالك وCHAT_MAIL=off لا يُرسل عنهما شيء', async () => {
  db.clear();
  assert.notEqual(await CM.noteEdit(edit(), { env: env(), sendMail: mailer(false) }), 'sent');
  assert.equal(turns().length, 1);
  db.clear();
  assert.notEqual(await CM.noteEdit(edit(), { env: env(), sendMail: async () => { throw new Error('resend down'); } }), 'sent');
  assert.equal(turns().length, 1);
  db.clear();
  const m = mailer();
  assert.equal(await CM.noteEdit(edit({ user: 'omran' }), { env: env(), sendMail: m }), 'owner');
  assert.equal(await CM.noteEdit(edit(), { env: env({ CHAT_MAIL: 'off' }), sendMail: m }), 'off');
  assert.equal(m.sent.length, 0); assert.equal(turns().length, 0);
});

function fakeRes() { const r = { code: 0, body: null, status(c) { r.code = c; return r; }, json(v) { r.body = v; return r; } }; return r; }
function hook(action, body, respond, method) {
  const got = [];
  const req = { method: method || 'POST', headers: { 'x-vercel-ip-country': 'AE' }, body };
  const res = fakeRes();
  const real = EM.note;
  EM.watch(req, res, action);
  // الخطّاف ينادي note الداخليّة؛ نفحصها مباشرة بالحقن نفسه لنرى ما كان سيُرسل
  respond(res);
  const noted = EM.note(req, action, res.code === 200 || res.code === 0 ? res.body : null, { verify: (t) => ({ sara: 'sara' })[t] || null, noteEditLater: (a) => { got.push(a); return 'x'; } });
  return { res, got, noted, real };
}

test('٤. الخطّاف: ردّ ناجح بصورة ناتجة + صورة أصل من صاحب حساب = تعديل باسم الأداة؛ وغير ذلك لا شيء، والردّ يمرّ كما هو', () => {
  const ok = (res) => res.status(200).json({ imageBase64: OUT, mimeType: 'image/png', remaining: 3 });
  let h = hook('fashion-create', { token: 'sara', imageBase64: SRC, mimeType: 'image/jpeg', description: 'ثوب أبيض' }, ok);
  assert.equal(h.res.code, 200); assert.equal(h.res.body.remaining, 3, 'الردّ لم يُمسّ');
  assert.equal(h.got.length, 1);
  assert.equal(h.got[0].user, 'sara'); assert.equal(h.got[0].prov, 'تعديل: أزياء'); assert.equal(h.got[0].text, 'ثوب أبيض'); assert.equal(h.got[0].country, 'AE');
  assert.equal(h.got[0].out.data, OUT); assert.equal(h.got[0].src.data, SRC); assert.equal(h.got[0].src.mime, 'image/jpeg');
  // جسم نصّيّ، وصورة أصل برابط بيانات في مصفوفة، وناتج في images
  h = hook('stamps', JSON.stringify({ token: 'sara', images: ['data:image/png;base64,' + SRC] }), (res) => res.json({ images: ['data:image/webp;base64,' + OUT] }));
  assert.equal(h.got.length, 1); assert.equal(h.got[0].src.data, SRC); assert.equal(h.got[0].out.mime, 'image/webp'); assert.equal(h.got[0].prov, 'تعديل: ملصقات');
  assert.equal(hook('design-create', { token: 'sara', style: 'modern' }, ok).got.length, 0, 'بلا صورة أصل: توليد لا تعديل');
  assert.equal(hook('design-create', { token: 'nobody', imageBase64: SRC }, ok).got.length, 0, 'زائر أو رمز باطل');
  assert.equal(hook('design-create', { token: 'sara', imageBase64: SRC }, (res) => res.status(200).json({ ok: true, text: 'no image' })).got.length, 0, 'ردّ بلا صورة');
  assert.equal(hook('design-create', { token: 'sara', imageBase64: SRC }, (res) => res.status(502).json({ error: 'x', imageBase64: OUT })).got.length, 0, 'ردّ فاشل');
});

test('٥. watch نفسه: ينادي عند ٢٠٠ وحده، يتخطّى maha-image وغير POST، وانفجاره لا يمسّ ردّ الأداة', () => {
  const calls = [];
  const cm = require.cache[rp('api/_lib/chat-mail.js')].exports;
  const save = cm.noteEditLater;
  stub('api/_lib/_session.js', { sessionUser: (t) => (t === 'sara' ? 'sara' : null) });
  cm.noteEditLater = (a) => { calls.push(a); };
  try {
    const go = (action, code, method) => { const res = fakeRes(); EM.watch({ method: method || 'POST', headers: {}, body: { token: 'sara', imageBase64: SRC } }, res, action); res.status(code).json({ imageBase64: OUT }); return res; };
    assert.equal(go('portrait-style', 200).body.imageBase64, OUT); assert.equal(calls.length, 1); assert.equal(calls[0].prov, 'تعديل: بورتريه');
    go('portrait-style', 500); go('maha-image', 200); go('portrait-style', 200, 'GET');
    assert.equal(calls.length, 1);
    cm.noteEditLater = () => { throw new Error('boom'); };
    assert.equal(go('upscale', 200).body.imageBase64, OUT, 'الردّ يصل ولو انفجر الإشعار');
  } finally { cm.noteEditLater = save; }
});

test('٦. السلك: الموجّهان يركّبان الخطّاف قبل الأداة، وكلّ أدوات الصور لها اسم وظيفيّ بلا اسم مزوّد، والسياسة تغطّي التعديل', () => {
  for (const f of ['api/tools.js', 'api/media.js']) assert.match(read(f), /require\('\.\/_lib\/edit-mail\.js'\)\.watch\(req, res, action\);[^\n]*\n\s*return handler\(req, res\);/, f);
  for (const a of ['fashion-create', 'design-create', 'studio-create', 'portrait-style', 'construction-create', 'construction-view', 'adimage', 'stamps', 'text-swap', 'upscale']) {
    assert.ok(EM.NAMES[a] && EM.NAMES[a].length <= 20, a);
    assert.doesNotMatch(EM.NAMES[a], /gemini|openai|gpt|claude|fal|replicate|جيمناي|كلود/i);
  }
  assert.match(read('privacy.html'), /ومن الصور التي تعدّلها في التطبيق ونتيجة تعديلها/);
});
