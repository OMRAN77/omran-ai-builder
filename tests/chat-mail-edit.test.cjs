// v-chat-mail-edit (المالك ١٦ ديسمبر: «بعد التعديل يوصلني مش فقط رفع الصور»): إيميل المحادثات اليوميّ كان يحمل صور المستخدم المرفوعة
// وحدها. الآن كلّ تعديل ناجح لصاحب حساب دورٌ فيه: كلامه، والناتج أوّلًا، ثمّ الأصل إن لم يحمله دور المحادثة. المعالج الحقيقيّ بمخزن وشبكة محاكاة.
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
  for (let i = 0; i < p.data.length; i += 4) { p.data[i] = ((i / 4) % 64 * 4 + shift) % 256; p.data[i + 1] = shift ? 20 : 120; p.data[i + 2] = shift ? 40 : 200; p.data[i + 3] = 255; }
  return PNG.sync.write(p).toString('base64');
}
const SRC = mk(0), EDITED = mk(128);

process.env.GEMINI_API_KEY = 'test-gemini'; process.env.OPENAI_API_KEY = 'test-openai';
process.env.IMAGE_UPSCALE = 'off'; process.env.IMAGE_CARDS = 'off';
process.env.OWNER_NOTIFY_EMAIL = 'owner@example.com'; process.env.RESEND_API_KEY = 'test-resend';
process.env.EDIT_MAIL_NOW = '0'; // هذا الملفّ يثبّت مسار إيميل اليوم؛ الفوريّ (v-edit-mail-now) في tests/edit-mail-now.test.cjs
for (const k of ['IMAGE_VERIFY', 'IMAGE_CAPTION', 'CHAT_MAIL', 'OWNER_USERNAMES', 'OWNER_USERNAME']) delete process.env[k];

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
const kv = {
  kvGetJSON: async () => null, kvSetIfAbsent: async () => true, kvIncr: async () => 1, kvDecrBy: async () => 0,
  kvPipeline: async (cmds) => cmds.map(cmd),
};
const stub = (f, exports) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports }; };
stub('api/_lib/kv.js', kv);
stub('api/_lib/_usage.js', { DAILY_LIMIT: 20, clientIp: () => null, checkAndConsume: async () => ({ allowed: true }) });
stub('api/_lib/points.js', {
  COSTS: { image: 20, image_creative: 35, image_4k: 30 },
  verifyPointsToken: (t) => ({ owner: 'omran', sara: 'sara' })[t] || null,
  isOwnerUsername: (u) => u === 'omran',
  spendPoints: async () => ({ ok: true, points: 100 }), refundPoints: async () => {},
});
stub('api/_lib/_mediaPlans.js', { imageQuality: async () => null });
stub('api/_lib/abuse-guard.js', { imageHourlyGuard: async () => ({ ok: true }), imageHourlyGiveBack: async () => {} });
stub('api/_lib/image-hold.js', { openTicket: async () => 't', closeTicket: async () => true, holdFromRequest: async () => null });
stub('api/_lib/tier.js', { resolveTier: async () => ({ tier: 'sub', plan: 'basic' }) });
stub('api/_lib/log-error.js', { logErrorAndFlush: async () => {}, logError: () => {} });
stub('api/_lib/_owner.js', { isOwnerName: (u) => String(u).toLowerCase() === 'omran', ownerList: () => ['omran'] });
const CM = require(rp('api/_lib/chat-mail.js'));
const jobs = [];
CM._seam.waitUntil = (p) => { jobs.push(p); };
const handler = require(rp('api/_lib/maha-image.js'));

let mode = 'ok';
async function run(body) {
  const save = global.fetch;
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes('gemini-flash-latest')) return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ verdicts: ['done', 'done'], pick: 0, scope: 'small', report: 'ok', text: 'none' }) }] } }] });
    assert.match(u, /generativelanguage\.googleapis\.com|api\.openai\.com\/v1\/images/, 'لا نداء يفلت من المحاكاة');
    if (mode === 'fail') return Response.json({ error: { message: 'boom' } }, { status: 500 });
    return u.includes('openai') ? Response.json({ data: [{ b64_json: EDITED }] }) : Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: EDITED } }] } }] });
  };
  let status = 0, json = null;
  const res = { setHeader() {}, status(s) { status = s; return this; }, json(v) { json = v; return this; }, end() { return this; } };
  try {
    await handler({ method: 'POST', headers: { 'x-vercel-ip-country': 'AE' }, body: Object.assign({ prompt: 'Put the bronze rims on the white car', userText: 'ضع الرنقات على السياره', editImageBase64: SRC, editMimeType: 'image/png' }, body) }, res);
    await Promise.all(jobs.splice(0));
  } finally { global.fetch = save; }
  return { status, json };
}
const reset = () => { db.clear(); jobs.length = 0; mode = 'ok'; };
const day = () => CM.uaeDay(Date.now());
const turns = () => (db.get('db/chat-mail/day/' + day()) || []).map((s) => JSON.parse(s));
const thumbs = () => [...db.keys()].filter((k) => k.startsWith('db/chat-mail/img/'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

test('١. تعديل ناجح من مسار العميل: دور في إيميل اليوم بكلام المستخدم، والناتج أوّلًا ثمّ الأصل، ومصغّرتاهما محفوظتان', async () => {
  reset();
  const r = await run({ token: 'sara' });
  assert.equal(r.status, 200);
  const t = turns();
  assert.equal(t.length, 1);
  assert.equal(t[0].u, 'sara'); assert.equal(t[0].q, 'ضع الرنقات على السياره'); assert.equal(t[0].p, 'تعديل صورة'); assert.equal(t[0].c, 'AE');
  assert.deepEqual(t[0].f.map((f) => f.n), ['بعد التعديل (الناتج)', 'قبل التعديل (الأصل)']);
  assert.ok(t[0].f.every((f) => f.k === 'img' && /^[a-f0-9]{16}$/.test(f.t) && f.m === 'png' && f.b > 0));
  assert.equal(thumbs().length, 2);
  for (const k of thumbs()) assert.ok(db.get(k).length > 100 && db.get(k) !== '!', 'مصغّرة حقيقيّة');
  const html = CM.buildMail(day(), t, 0, esc, { cid: new Map([[t[0].f[0].t, 'out1'], [t[0].f[1].t, 'src1']]) });
  assert.ok(html.indexOf('بعد التعديل (الناتج)') < html.indexOf('قبل التعديل (الأصل)'), 'الناتج قبل الأصل');
  assert.ok(html.includes('cid:out1') && html.includes('cid:src1'), 'الصورتان في الإيميل');
  assert.ok(html.includes('ضع الرنقات على السياره') && html.includes('تعديل صورة'));
});

test('٢. من أداة المحادثة (viaChat): الناتج وحده — الأصل حمله دور المحادثة فلا يأكل الحصّة مرّتين', async () => {
  reset();
  await run({ token: 'sara', viaChat: true });
  const t = turns();
  assert.equal(t.length, 1);
  assert.deepEqual(t[0].f.map((f) => f.n), ['بعد التعديل (الناتج)']);
  assert.equal(thumbs().length, 1);
});

test('٣. لا دور للمالك ولا للزائر ولا لتوليد بلا أصل ولا لتعديل فشل', async () => {
  reset();
  assert.equal((await run({ token: 'owner' })).status, 200);
  await run({ guestId: 'guest_abc123' });
  assert.equal((await run({ token: 'sara', editImageBase64: undefined, editMimeType: undefined, prompt: 'A white car', userText: 'ارسم سيارة' })).status, 200);
  mode = 'fail';
  assert.notEqual((await run({ token: 'sara' })).status, 200);
  assert.deepEqual(turns(), []);
  assert.equal(thumbs().length, 0);
});

test('٤. الحصّة: الناتج يُحجز قبل الأصل، وما زاد عن ٦ للمستخدم يُعدّ ولا يُحفظ؛ وCHAT_MAIL=off لا يحفظ شيئًا', async () => {
  reset();
  const o = { kv, env: process.env };
  for (let i = 0; i < 4; i++) assert.equal(await CM.noteEdit({ user: 'sara', text: 'عدّل', out: { data: EDITED, mime: 'image/png' }, src: { data: SRC, mime: 'image/jpeg' } }, o), 'saved');
  const t = turns();
  assert.deepEqual(t.map((x) => x.f.filter((f) => f.t).map((f) => f.n).join('+')), ['بعد التعديل (الناتج)+قبل التعديل (الأصل)', 'بعد التعديل (الناتج)+قبل التعديل (الأصل)', 'بعد التعديل (الناتج)+قبل التعديل (الأصل)', '']);
  assert.equal(t[3].iq, 2, 'الزائد معدود');
  assert.equal(t[0].f[1].m, 'jpeg');
  reset();
  assert.equal(await CM.noteEdit({ user: 'sara', text: 'عدّل', out: { data: EDITED } }, { kv, env: { CHAT_MAIL: 'off', OWNER_NOTIFY_EMAIL: 'a@b.c', RESEND_API_KEY: 'k' } }), 'off');
  assert.equal(await CM.noteEdit({ user: '', out: { data: EDITED } }, o), 'skip');
  assert.equal(await CM.noteEdit({ user: 'sara', out: {} }, o), 'skip');
  assert.equal(await CM.noteEdit(null, o), 'skip');
  assert.deepEqual(turns(), []);
});

test('٥. السلك والإفصاح: maha-image بعد النجاح وحده، أداة المحادثة تعلّم viaChat، والسياسة تذكر نتيجة التعديل باللغتين', () => {
  const mi = read('api/_lib/maha-image.js');
  const line = mi.split('\n').find((l) => l.includes("require('./chat-mail.js').noteEditLater("));
  assert.ok(line && line.includes('if (mahaImgUser && !__isOwnerReq && editImageBase64)'), 'لصاحب حساب غير المالك وتعديل فقط');
  assert.ok(line.includes("viaChat: body.viaChat === true"));
  assert.ok(mi.indexOf("noteEditLater(") < mi.indexOf('imageBase64: b64,'), 'عند ردّ النجاح');
  assert.ok(read('js/app-17-agent-tools.js').includes('forceEngine: provEngine(), viaChat: true,'));
  assert.ok((read('js/app.bundle.js') + read('js/app.late.js')).includes('viaChat: true'), 'الحزمة مبنيّة');
  const pv = read('privacy.html');
  assert.ok(pv.includes('ومن الصور التي تعدّلها في التطبيق ونتيجة تعديلها'), 'الإفصاح بالعربيّة');
  assert.ok(pv.includes('and of the images you edit in the app and their edited results'), 'الإفصاح بالإنجليزيّة');
});
