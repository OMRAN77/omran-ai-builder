// v-free-edit (قرار المالك ١٦ ديسمبر: «2 باليوم مجاني»): مستخدم مجّانيّ أرفق سيّارة وجنوطًا وكتب «ضع الرنقات على السياره» فردّ عليه
// المحرّك «تعديل الصور في النسخة الاحترافيّة». الآن: تعديلان في اليوم للمسجَّل بلا اشتراك بلا نقاط، وبعدهما الخصم كما كان؛
// «ضع/ركّب/لبّس» تعديل في العميل؛ وما فات العميل يُنفَّذ من المسار المجّانيّ في الخادم. المعالج الحقيقيّ بشبكة ومحاسبة محاكاة.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const { PNG } = require('pngjs');
function mk(shift) {
  const p = new PNG({ width: 64, height: 64 });
  for (let i = 0; i < p.data.length; i += 4) { p.data[i] = ((i / 4) % 64 * 4 + shift) % 256; p.data[i + 1] = shift ? 20 : 120; p.data[i + 2] = shift ? 40 : 200; p.data[i + 3] = 255; }
  return PNG.sync.write(p).toString('base64');
}
const SRC = mk(0), EDITED = mk(128);

process.env.GEMINI_API_KEY = 'test-gemini'; process.env.OPENAI_API_KEY = 'test-openai';
process.env.IMAGE_UPSCALE = 'off'; process.env.IMAGE_CARDS = 'off';
delete process.env.IMAGE_VERIFY; delete process.env.IMAGE_CAPTION; delete process.env.IMAGE_UNCHANGED_FREE; delete process.env.FREE_EDIT_DAILY;
const store = new Map();
const ledger = [];
const meters = new Map();
const kv = {
  kvGetJSON: async () => null,
  kvSetIfAbsent: async (k, v) => { if (store.has(k)) return false; store.set(k, Number(v)); return true; },
  kvIncr: async (k) => { const n = (store.get(k) || 0) + 1; store.set(k, n); return n; },
  kvDecrBy: async (k, by) => { const n = (store.get(k) || 0) - by; store.set(k, n); return n; },
};
const stub = (f, exports) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports }; };
stub('api/_lib/kv.js', kv);
stub('api/_lib/_usage.js', {
  DAILY_LIMIT: 20, clientIp: () => null, checkAndConsume: async () => ({ allowed: true }),
  takeMeter: async (u, b, cap) => { const k = u + '|' + b, n = meters.get(k) || 0; if (n >= cap) return false; meters.set(k, n + 1); return true; },
  giveMeter: async (u, b) => { const k = u + '|' + b; meters.set(k, Math.max(0, (meters.get(k) || 0) - 1)); },
});
const balance = new Map();
stub('api/_lib/points.js', {
  COSTS: { image: 20, image_creative: 35, image_4k: 30 },
  verifyPointsToken: (t) => ({ owner: 'omran', sara: 'sara', subby: 'subby' })[t] || null,
  isOwnerUsername: (u) => u === 'omran',
  spendPoints: async (u, amt) => { const b = balance.get(u) || 0; if (b < amt) return { ok: false, points: b }; balance.set(u, b - amt); ledger.push(['spend', u, amt]); return { ok: true, points: b - amt }; },
  refundPoints: async (u, amt) => { balance.set(u, (balance.get(u) || 0) + amt); ledger.push(['refund', u, amt]); },
});
stub('api/_lib/_mediaPlans.js', { imageQuality: async () => null });
stub('api/_lib/abuse-guard.js', { imageHourlyGuard: async () => ({ ok: true }), imageHourlyGiveBack: async () => {} });
stub('api/_lib/image-hold.js', { openTicket: async () => 't', closeTicket: async () => true, holdFromRequest: async () => null });
stub('api/_lib/tier.js', { resolveTier: async (u) => (u === 'subby' ? { tier: 'sub', plan: 'basic' } : { tier: 'free' }) });
stub('api/_lib/log-error.js', { logErrorAndFlush: async () => {} });
const handler = require(rp('api/_lib/maha-image.js'));
const fe = require(rp('api/_lib/free-edit.js'));

let mode = 'ok', paid = 0;
async function run(body) {
  const save = global.fetch;
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes('gemini-flash-latest')) return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ verdicts: ['done', 'done'], pick: 0, scope: 'small', report: 'ok', text: 'none' }) }] } }] });
    assert.match(u, /generativelanguage\.googleapis\.com|api\.openai\.com\/v1\/images/, 'لا نداء يفلت من المحاكاة');
    paid++;
    if (mode === 'fail') return Response.json({ error: { message: 'boom' } }, { status: 500 });
    const out = mode === 'same' ? SRC : EDITED;
    return u.includes('openai') ? Response.json({ data: [{ b64_json: out }] }) : Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: out } }] } }] });
  };
  let status = 0, json = null;
  const res = { setHeader() {}, status(s) { status = s; return this; }, json(v) { json = v; return this; }, end() { return this; } };
  try {
    await handler({ method: 'POST', headers: {}, body: Object.assign({ prompt: 'Put the bronze rims on the white car', userText: 'ضع الرنقات على السياره', editImageBase64: SRC, editMimeType: 'image/png' }, body) }, res);
  } finally { global.fetch = save; }
  return { status, json };
}
const reset = () => { store.clear(); meters.clear(); ledger.length = 0; paid = 0; mode = 'ok'; balance.set('sara', 100); balance.set('subby', 100); };
const used = (u) => meters.get(u + '|free-edit') || 0;

test('١. المجّانيّ: أوّل تعديلين في اليوم بلا نقاط، والثالث بالنقاط كما كان، وبلا رصيد ٤٠٢', async () => {
  reset();
  const a = await run({ token: 'sara' }), b = await run({ token: 'sara' });
  assert.equal(a.status, 200); assert.ok(a.json.imageBase64, 'خرجت صورة');
  assert.equal(b.status, 200);
  assert.equal(balance.get('sara'), 100, 'لا خصم في التعديلين المجّانيّين');
  assert.deepEqual(ledger, []);
  assert.equal(used('sara'), 2);
  const c = await run({ token: 'sara' });
  assert.equal(c.status, 200);
  assert.equal(balance.get('sara'), 80, 'الثالث بعشرين نقطة');
  assert.equal(used('sara'), 2, 'العدّاد لا يتجاوز السقف');
  balance.set('sara', 5);
  const d = await run({ token: 'sara' });
  assert.equal(d.status, 402); assert.equal(d.json.error, 'points_insufficient');
});

test('٢. تعذّر المحرّك يردّ الحصّة المجّانيّة — لا تُحرق بلا صورة', async () => {
  reset(); mode = 'fail';
  const a = await run({ token: 'sara' });
  assert.notEqual(a.status, 200);
  assert.equal(used('sara'), 0, 'رُدّ الحجز');
  assert.equal(balance.get('sara'), 100);
});

test('٣. «رجعت نفسها»: أوّل ردّين في اليوم تُردّ معهما الحصّة (سقف v-unchanged-cap نفسه)، وبعدهما تُحتسب', async () => {
  reset(); mode = 'same';
  const r = [];
  for (let i = 0; i < 4; i++) r.push(await run({ token: 'sara' }));
  assert.ok(r.every((x) => x.status === 422));
  assert.equal(used('sara'), 2, 'ردّان ثمّ حصّتان محسوبتان');
  assert.equal(balance.get('sara'), 100, 'ولا نقطة خُصمت');
});

test('٤. غير المجّانيّ وغير التعديل كما كانا: المشترك يُخصم من أوّل تعديل، والتوليد و4K بالنقاط، والمالك بلا عدّاد', async () => {
  reset();
  const s = await run({ token: 'subby' });
  assert.equal(s.status, 200); assert.equal(balance.get('subby'), 80); assert.equal(used('subby'), 0);
  const g = await run({ token: 'sara', editImageBase64: undefined, editMimeType: undefined, prompt: 'A white sports car', userText: 'ارسم سيارة بيضاء' });
  assert.equal(g.status, 200); assert.equal(balance.get('sara'), 80, 'التوليد بالنقاط'); assert.equal(used('sara'), 0);
  const k = await run({ token: 'sara', userText: 'ضع الرنقات على السياره 4k' });
  assert.equal(k.status, 200); assert.equal(balance.get('sara'), 50, '4K بثلاثين'); assert.equal(used('sara'), 0);
  const o = await run({ token: 'owner' });
  assert.equal(o.status, 200); assert.equal(used('omran'), 0);
});

test('٥. السقف من البيئة: FREE_EDIT_DAILY=0 يطفئه، وقيمة فاسدة = ٢، ولا يتجاوز ٢٠', async () => {
  assert.equal(fe.cap({}), 2);
  assert.equal(fe.cap({ FREE_EDIT_DAILY: '0' }), 0);
  assert.equal(fe.cap({ FREE_EDIT_DAILY: '5' }), 5);
  assert.equal(fe.cap({ FREE_EDIT_DAILY: 'x' }), 2);
  assert.equal(fe.cap({ FREE_EDIT_DAILY: '999' }), 20);
  const calls = [];
  const deps = (tier, env) => ({ env, resolveTier: async () => ({ tier }), takeMeter: async (u, b, c) => { calls.push([u, b, c]); return true; } });
  assert.equal(await fe.take('sara', deps('free', {})), true);
  assert.deepEqual(calls, [['sara', 'free-edit', 2]]);
  assert.equal(await fe.take('sara', deps('free', { FREE_EDIT_DAILY: '0' })), false);
  for (const t of ['sub', 'vip', 'owner', 'guest']) assert.equal(await fe.take('x', deps(t, {})), false, t);
  assert.equal(await fe.take('', deps('free', {})), false);
  assert.equal(await fe.take('sara', { env: {}, resolveTier: async () => { throw new Error('kv'); } }), false, 'عطب = الخصم العاديّ');
});

test('٦. نيّة التعديل في المسار المجّانيّ: أمر قصير بفعل تعديل — لا سؤال ولا نفي ولا كود ولا قراءة', () => {
  for (const t of ['ضع الرنقات على السياره', 'حط الجنوط على الموتر [attachments: a.png, b.jpeg]', 'ركّب الرنقات', 'خلها حمرا', 'غيّر الخلفية بحر', 'احذف الشخص اللي ورا', 'make the car red', 'ادمج الصورتين'])
    assert.equal(fe.wantsEdit(t), true, t);
  for (const t of ['', 'وش رايك في الرنقات؟', 'كيف اركب الرنقات', 'اقرأ لي الصورة', 'ترجم النص', 'لا تغير شي', 'غيّر لون الزر في التطبيق', 'what is this', 'ضعيف مرة', 'موضع الجنوط حلو', 'x'.repeat(301) + ' ضع'])
    assert.equal(fe.wantsEdit(t), false, t);
});

test('٧. العميل: «ضع/ركّب/لبّس» مع صورة تعديل (كانت تذهب للمحادثة)، و«ضعيف/وضع/ركبت/موضع» لا', () => {
  const R = require('./_route-src.cjs').load().R.imgEdit;
  for (const t of ['ضع الرنقات على السياره', 'ضعها على السيارة', 'ركّب الجنوط على السيارة', 'ركب لي الرنقات', 'لبّسها عباية', 'حط الرنقات']) assert.equal(R.test(t), true, t);
  for (const t of ['ضعيف الصورة', 'وضع الصورة', 'ركبت السيارة', 'موضع الجنوط']) assert.equal(R.test(t), false, t);
});

test('٨. السلك: المسار المجّانيّ ينفّذ بأداة العميل قبل السلسلة النصّيّة، وعدّاد اليوم ينتقل بتغيير الاسم، والحزمة مبنيّة', () => {
  const chat = fs.readFileSync(path.join(root, 'api/_lib/chat.js'), 'utf8');
  const line = chat.split('\n').find((l) => l.includes("require('./free-edit.js').wantsEdit(lastUserText)"));
  assert.ok(line, 'الفحص في chat.js');
  assert.ok(line.includes("__freeLane && lastUserHasImage && usage && usage.tier === 'free'"), 'للمجّانيّ بصورة مرفقة وحده');
  assert.ok(line.indexOf("runInClient(send, 'edit_image'") < line.indexOf('preRead('), 'قبل السلسلة النصّيّة');
  assert.ok(/if \(__feM\) \{ send\(\{ delta: __feM\[0\]/.test(line), 'رمز الصورة وحده يُعرض، والتعذّر يكمل نصًّا');
  const usage = fs.readFileSync(path.join(root, 'api/_lib/_usage.js'), 'utf8');
  assert.ok(/MOVE_BUCKETS = \[[^\]]*'free-edit'/.test(usage), 'free-edit في MOVE_BUCKETS');
  const bundle = fs.readFileSync(path.join(root, 'js/app.bundle.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/app.late.js'), 'utf8');
  assert.ok(bundle.includes('(?:ضع|ركّ?ب|لبّ?س)(?:ها|ه|ي|لي)?'), 'التعبير في الحزمة');
});

// v-free-compose (المالك ٢٩ ديسمبر، من إيميل المحادثات: «شوف المزود معطى المستخدم حقه في هذا»): مجّانيّ أرفق صورته وكتب بيتَي شعر ثمّ
// «ارسم صورة تعبر عن هذا الموضوع… وتشتمل على هذه الصورة» — فردّ التطبيق بوصف لوحة و«في النسخة الاحترافيّة». «ارسم» ليس فعل تعديل
// عند الخادم، و«ارسم صورة» عند العميل «صورة جديدة» تُخرجه من مسار التعديل — فلم يأخذ أحد التعديلين المجّانيّين.
test('٩. «ارسم/صمّم صورة… تشتمل على هذه الصورة» مع صورة مرفقة = تركيب عليها (التعديل المجّانيّ)، ولو سبقه نصّ طويل', () => {
  const fe = require(path.join(root, 'api/_lib/free-edit.js'));
  const POEM = 'سُؤَالٌ جَوَابُهُ صَدَاهُ. سَأَلْنا، فَاسْتَطَالَ الصَّمْتُ حَتَّى أَجَابَ الصَّدَى عَمَّا سألنا فَمَا كَانَ السُّكُوتُ سِوَى جَوَابٍ يُرَدِّدُهُ الصَّدَى لَمَّا انْتَظَرْنَا. ';
  for (const t of [
    POEM + 'ارسم صورة تعبر عن هذا الموضوع وتجسده بحرفية وابداع موقعة باسم افندينا افندينا وتشتمل على هذه الصورة',
    POEM + 'ارسم صورة تعبر عن هذا الموضوع وتشتمل على هذه الصورة\n[مرفقات: FB_IMG_1.jpg]',
    'لا تسألوا الصمت عن جوابه. ارسم لوحة تعبّر عن البيت وفيها صورتي',
    'صمّم بوستر للعيد يحتوي على الصورة المرفقة',
    'ارسملي غلاف كتاب من هذي الصورة',
    'draw a poster for the poem using this photo',
  ]) assert.equal(fe.wantsEdit(t), true, t);
  for (const t of [
    'ارسم صورة قطة', // بلا إشارة للمرفق: ليس تركيبًا عليه
    'كيف ارسم هذه الصورة', 'هل تقدر ترسم هذه الصورة؟', 'لا ترسم على هذه الصورة شي',
    'وش رايك في هذه الصورة', 'اشرح هذه الصورة', 'ارسم مخطّط الكود من هذه الصورة',
    POEM.repeat(4) + 'ارسم صورة تشتمل على هذه الصورة', // فوق ٦٠٠ حرف: مقالة لا أمر
  ]) assert.equal(fe.wantsEdit(t), false, t);
});
