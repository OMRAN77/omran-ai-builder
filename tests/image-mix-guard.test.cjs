// tests/image-mix-guard.test.cjs — v-mix-real (المراجعة المستقلّة للدمج المتسلسل «GPT يرسم المسودّة ثمّ برو ينهيها»):
// اختبار الطفرات وجد ميزانيّات الوقت كلّها بلا تثبيت، و«لا رسمة ثالثة مدفوعة» ممسوكة بنصّ المصدر وحده؛ ومراجعة المسار وجدت
// برو الوحيد بعد GPT بطيء بلا ميزانيّة (يتجاوز سقف ٣٠٠ث)، ومسودّة لم تتغيّر تُنهى مدفوعةً، وسطر «طابِق المصدر» يناقض تحويل الأسلوب،
// وأداة المحادثة تنتظر ١٥٠ث والدمج أطول، وتعليمة الإنهاء تحمل «ابدأ» بدل وصف الصورة. هنا تثبيت السلوك نفسه — موجِّه maha-image
// الحقيقيّ والمحرّكات مزيّفة وساعة افتراضيّة؛ لا نداء مدفوع.
'use strict';
process.env.OMRAN_TEST_FAST_SLEEP = '1';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { PNG } = require('pngjs');

const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const SRC = fs.readFileSync(path.join(root, 'tests/fixtures/styles-grid-source.jpg')).toString('base64');
const SWAP = fs.readFileSync(path.join(root, 'tests/fixtures/styles-grid-swapped.jpg')).toString('base64');
const png = (w, h, rgb) => { const p = new PNG({ width: w, height: h }); for (let i = 0; i < w * h; i++) { p.data[i * 4] = rgb[0] + (i % 7); p.data[i * 4 + 1] = rgb[1]; p.data[i * 4 + 2] = rgb[2]; p.data[i * 4 + 3] = 255; } return PNG.sync.write(p).toString('base64'); };
const DRAFT = png(96, 144, [200, 60, 60]), FINAL = png(192, 256, [60, 60, 200]), SOLO = png(192, 256, [60, 200, 60]);

for (const k of ['FAL_KEY', 'REPLICATE_API_TOKEN', 'IMAGE_PIPELINE', 'IMAGE_RAW_PROMPT', 'IMAGE_RAW_CREATIVE', 'IMAGE_VERIFY', 'IMAGE_CARDS', 'IMAGE_CREATIVE_MODEL']) delete process.env[k];
process.env.GEMINI_API_KEY = 'g-test';
process.env.OPENAI_API_KEY = 'o-test';
const stub = (f, exports) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports }; };
stub('api/_lib/_usage.js', { DAILY_LIMIT: 20, clientIp: () => '127.0.0.1', checkAndConsume: async () => ({ allowed: true }) });
stub('api/_lib/points.js', {
  COSTS: { image: 20, image_creative: 35, image_4k: 30 },
  verifyPointsToken: (t) => ({ owner: 'omran', user: 'sara' })[t] || null,
  isOwnerUsername: (u) => u === 'omran',
  spendPoints: async (u) => (u === 'omran' ? { ok: true, owner: true } : { ok: true, points: 100 }),
  refundPoints: async () => {},
});
stub('api/_lib/abuse-guard.js', { imageHourlyGuard: async () => ({ ok: true }) });
stub('api/_lib/tier.js', { resolveTier: async () => ({ tier: 'free' }) });
stub('api/_lib/log-error.js', { logErrorAndFlush: async () => {} });
const handler = require(rp('api/_lib/maha-image.js'));
const { buildMixFinalPrompt } = require(rp('api/_lib/image-prompt.js'));
const MX = require(rp('api/_lib/image-mix.js'));

/* run2 = the `run` of image-mix-real.test.cjs plus: an engine may answer { status: n } (HTTP failure with that status) or call
   clock(ms) to move Date.now forward; every call records the mime types it carried, whether the text part came first, and the
   AbortSignal.timeout the router armed for it. */
async function run2(body, engines, judge) {
  const calls = [];
  const saveFetch = global.fetch, saveNow = Date.now, saveTO = AbortSignal.timeout;
  let skew = 0, lastTO = 0;
  Date.now = () => saveNow.call(Date) + skew;
  AbortSignal.timeout = (ms) => { lastTO = ms; return saveTO.call(AbortSignal, Math.min(ms, 60000)); };
  const clock = (ms) => { skew += ms; };
  const ans = (out, okJson, failStatus) => (typeof out === 'string' ? Response.json(okJson(out)) : Response.json({ error: { message: 'boom' } }, { status: (out && out.status) || failStatus }));
  global.fetch = async (url, init) => {
    const u = String(url), timeout = lastTO;
    if (u.includes('api.openai.com/v1/images/edits')) {
      const prompt = init.body.get('prompt'), images = init.body.getAll('image').length + init.body.getAll('image[]').length;
      calls.push({ kind: 'gpt-edit', prompt, images, timeout });
      return ans(typeof engines.gptEdit === 'function' ? engines.gptEdit(prompt, images, clock) : engines.gptEdit, (b) => ({ data: [{ b64_json: b }] }), 500);
    }
    if (u.includes('api.openai.com/v1/images/generations')) {
      const jb = JSON.parse(init.body);
      calls.push({ kind: 'gpt-gen', prompt: jb.prompt, size: jb.size, timeout });
      return ans(typeof engines.gptGen === 'function' ? engines.gptGen(jb.prompt, clock) : engines.gptGen, (b) => ({ data: [{ b64_json: b }] }), 500);
    }
    const b = JSON.parse(init.body);
    if (u.includes('gemini-flash-latest')) {
      const parts = b.contents[0].parts;
      if (parts.some((p) => p.text && /made of several CARDS/.test(p.text))) return Response.json({ candidates: [{ content: { parts: [{ text: '{"cards":[]}' }] } }] });
      const n = parts.filter((p) => p.text && /^RESULT [ABC]:/.test(p.text)).length;
      calls.push({ kind: 'judge', n });
      const j = judge ? judge(n) : null;
      return j ? Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(j) }] } }] }) : new Response('x', { status: 500 });
    }
    const model = (u.match(/models\/([^:]+):/) || [])[1];
    const isPro = model === 'gemini-3-pro-image';
    const lp = b.contents[b.contents.length - 1].parts, text = (lp.find((p) => p.text) || {}).text || '', ip = lp.filter((p) => p.inlineData);
    const c = { kind: isPro ? 'pro' : 'nano', model, text, textFirst: !!(lp[0] && lp[0].text), images: ip.length, imgs: ip.map((p) => p.inlineData.data), mimes: ip.map((p) => p.inlineData.mimeType), cfg: b.generationConfig, timeout, headers: init.headers, method: init.method };
    calls.push(c);
    const eng = isPro ? engines.pro : engines.nano;
    return ans(typeof eng === 'function' ? eng(text, ip.length, clock, c) : eng, (img) => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: img } }] } }] }), 400);
  };
  let status = 0, json = null;
  const res = { setHeader() {}, status(s) { status = s; return this; }, json(v) { json = v; return this; }, end() { return this; } };
  try { await handler({ method: 'POST', headers: {}, body }, res); } finally { global.fetch = saveFetch; Date.now = saveNow; AbortSignal.timeout = saveTO; }
  return { status, json, calls, kinds: calls.map((c) => c.kind) };
}
const isFinal = (t) => /^You are finishing an image in two passes\./.test(t);
const pick = (i, extra) => (n) => Object.assign({ verdicts: Array.from({ length: n }, () => 'done'), pick: i, scope: 'big', text: 'none', report: 'تقرير' }, extra || {});
const GEN = 'غروب على جبال ظفار والضباب يغطّي الوادي';
const OWN = (o) => Object.assign({ prompt: GEN, userText: GEN, token: 'owner', engineMix: true }, o);

/* fake `o` for the pure functions of image-mix.js */
const okResp = (parts) => ({ response: { ok: true, status: 200 }, data: { candidates: [{ content: { parts } }] } });
const IMG = (d, m) => ({ inlineData: Object.assign({ data: d }, m ? { mimeType: m } : {}) });
function fake(opt) {
  const log = { gpt: [], pro: 0, proMs: [], fetch: [] }, budgets = (opt.budgets || [213000, 200000]).slice();
  const o = { budget: () => (budgets.length > 1 ? budgets.shift() : budgets[0]),
    gpt: async (ms) => { log.gpt.push(ms); if (opt.gptThrows) throw new Error('gpt down'); return 'draft' in opt ? opt.draft : { b64: 'D', mime: 'image/png', engine: 'openai' }; },
    pro: async (ms) => { log.pro++; log.proMs.push(ms); if (opt.proThrows) throw new Error('pro down'); return 'solo' in opt ? opt.solo : { b64: 'S', mime: 'image/png', engine: 'nano-pro' }; },
    fetchImage: async (q) => { log.fetch.push(q); if (opt.fetchThrows) throw new Error('net down'); return opt.resp || okResp([IMG('F', 'image/png')]); },
    textFirst: !!opt.textFirst, endpoint: 'https://example.invalid/final', generationConfig: { imageConfig: { imageSize: '2K' } }, request: 'طلب المالك', source: opt.source || null, identity: opt.identity, engine: 'nano-pro' };
  return { o, log };
}

test('K1. finalBody: التعليمة أوّلًا ثمّ المسودّة ثمّ المصدر، وكلّ صورة بنوعها الحقيقيّ، ولا ذكر لمصدر غير موجود', () => {
  const g = MX.finalBody(fake({}).o, { b64: 'D', mime: 'image/webp' }).contents[0].parts;
  assert.equal(g.length, 2);
  assert.ok(typeof g[0].text === 'string' && !g[0].inlineData, 'A24: النصّ هو الجزء الأوّل');
  assert.doesNotMatch(g[0].text, /SOURCE|SECOND attached image/, 'A20: توليد بلا مصدر = لا تُذكر صورة ثانية غير مرسلة');
  assert.deepEqual(g[1].inlineData, { mimeType: 'image/webp', data: 'D' }, 'A21: نوع المسودّة كما جاء');
  assert.equal(MX.finalBody(fake({}).o, { b64: 'D' }).contents[0].parts[1].inlineData.mimeType, 'image/png', 'A21: بلا نوع = png');
  const e = MX.finalBody(fake({ source: { data: 'S', mime: 'image/jpeg' } }).o, { b64: 'D', mime: 'image/png' }).contents[0].parts;
  assert.deepEqual(e.map((p) => (p.text ? 'text' : p.inlineData.data)), ['text', 'D', 'S'], 'A24: الترتيب الكامل');
  assert.deepEqual(e[2].inlineData, { mimeType: 'image/jpeg', data: 'S' }, 'A22: نوع صورة المالك كما أُرسل (JPEG لا يوسَم PNG)');
  assert.match(e[0].text, /SECOND attached image is the user's original SOURCE photo/);
  assert.match(e[0].text, /must match the SOURCE exactly/);
  const st = MX.finalBody(fake({ source: { data: 'S', mime: 'image/jpeg' }, identity: 'style' }).o, { b64: 'D' }).contents[0].parts[0].text;
  assert.ok(/stay recognizably the same ones/.test(st) && !/must match the SOURCE exactly/.test(st), 'وضع الهويّة يصل التعليمة');
});

test('K2. finalize: محاولة واحدة بمهلة ما بقي، أقلّ من ٢٠ث = لا نداء، وردّ بلا صورة أو بحالة فشل = null لا استثناء', async () => {
  const D = { b64: 'D', mime: 'image/png', engine: 'mix:openai' };
  let f = fake({});
  assert.equal(await MX.finalize(f.o, D, 19999), null);
  assert.equal(f.log.fetch.length, 0, 'A25/A26: دون ٢٠ث لا يُرسل نداء مدفوع لن يكتمل');
  f = fake({});
  const r = await MX.finalize(f.o, D, 20000);
  assert.equal(f.log.fetch.length, 1, 'A27: عند ٢٠ث بالضبط يُرسل');
  assert.deepEqual(r, { b64: 'F', mime: 'image/png', engine: 'mix:gpt>nano-pro' });
  const q = f.log.fetch[0];
  assert.equal(q.maxAttempts, 1, 'A28: محاولة واحدة — لا إعادة مدفوعة فوق رسمة GPT');
  assert.equal(q.timeoutMs, 20000);
  assert.deepEqual([q.url, q.init.method, q.init.headers['Content-Type']], ['https://example.invalid/final', 'POST', 'application/json'], 'A36');
  assert.deepEqual(JSON.parse(q.init.body).generationConfig, { imageConfig: { imageSize: '2K' } });
  f = fake({}); await MX.finalize(f.o, D, 40000);
  assert.equal(f.log.fetch[0].timeoutMs, 40000, 'A29: المهلة = ما بقي من الميزانيّة لا ٩٠ث ثابتة');
  // حالة فشل ومعها جزء صورة (لا يحدث عادةً) = فشل
  f = fake({ resp: { response: { ok: false, status: 500 }, data: { candidates: [{ content: { parts: [IMG('X', 'image/png')] } }] } } });
  assert.equal(await MX.finalize(f.o, D, 40000), null, 'A32: ردّ غير ناجح لا يُعامل كصورة');
  // ٢٠٠ بلا صورة (حجب أمان / نصّ فقط) = null بلا رمي
  f = fake({ resp: okResp([{ text: 'cannot' }]) });
  assert.equal(await MX.finalize(f.o, D, 40000), null, 'A33: null لا TypeError');
  f = fake({ resp: okResp([{ text: 'here' }, { inlineData: { mimeType: 'image/png' } }, IMG('J', 'image/jpeg')]) });
  assert.deepEqual(await MX.finalize(f.o, D, 40000), { b64: 'J', mime: 'image/jpeg', engine: 'mix:gpt>nano-pro' }, 'A34: نوع ناتج برو كما رجع · A35: جزء بلا بيانات يُتخطّى');
});

test('K3. runSequential: ميزانيّة المسودّة والإنهاء وبرو الوحيد من ساعة الطلب، والاستثناءات لا تُسقط الطلب', async () => {
  // بداية الطلب: ٢١٣ث باقية ← GPT بسقف ١١٠ث؛ بعده ٢٠٠ث ← الإنهاء بسقف ٩٠ث
  let f = fake({ budgets: [213000, 200000] });
  let r = await MX.runSequential(f.o);
  assert.deepEqual(f.log.gpt, [110000], 'سقف المسودّة ١١٠ث');
  assert.equal(f.log.fetch[0].timeoutMs, 90000, 'سقف الإنهاء ٩٠ث');
  assert.deepEqual(r.map((c) => c.engine), ['mix:gpt>nano-pro', 'mix:openai']);
  assert.equal(f.log.pro, 0, 'نجح الاثنان = لا نداء ثالث');
  // طلب محصور (أداة المحادثة ١٣٥ث): المسودّة = الباقي − ٦٥ث؛ ثمّ ١٠٠ث باقية: الإنهاء = الباقي − ٣٠ث للحكم
  f = fake({ budgets: [135000, 100000] });
  await MX.runSequential(f.o);
  assert.deepEqual(f.log.gpt, [70000], 'يُحجز ٦٥ث للإنهاء والحكم');
  assert.equal(f.log.fetch[0].timeoutMs, 70000, 'يُحجز ٣٠ث للحكم');
  // أقلّ من ٢٠ث للمسودّة: لا GPT — برو وحده بما بقي ناقص ٢٥ث، محاولة واحدة
  f = fake({ budgets: [84999] });
  r = await MX.runSequential(f.o);
  assert.deepEqual([f.log.gpt, f.log.proMs, f.log.fetch.length, r.engine], [[], [59999], 0, 'mix:nano-pro']);
  // ٢٠ث بالضبط تكفي للمسودّة؛ وبعدها ٤٩٫٩ث ← لا إنهاء (١٩٫٩ث) = المسودّة وحدها بلا نداء ثالث
  f = fake({ budgets: [85000, 49999] });
  r = await MX.runSequential(f.o);
  assert.deepEqual([f.log.gpt, f.log.fetch.length, f.log.pro, r.engine, Array.isArray(r)], [[20000], 0, 0, 'mix:openai', false]);
  f = fake({ budgets: [85000, 50000] });
  await MX.runSequential(f.o);
  assert.deepEqual([f.log.fetch.length, f.log.fetch[0].timeoutMs], [1, 20000]);
  // GPT فشل فورًا (بقي ≥ ١٩٠ث): برو بمحاولاته المعتادة (بلا ميزانيّة) كأيّ طلب
  f = fake({ gptThrows: true, budgets: [213000, 190000] });
  assert.equal((await MX.runSequential(f.o)).engine, 'mix:nano-pro');
  assert.deepEqual(f.log.proMs, [undefined], 'فشل سريع = محاولات برو المعتادة');
  // GPT فشل بعد ١١٠ث (بقي ١٠٣ث): برو محاولة واحدة بـ٧٨ث — كان بلا ميزانيّة فيتجاوز الطلب سقف ٣٠٠ث وتضيع الصورة المدفوعة
  f = fake({ draft: null, budgets: [213000, 103000] });
  assert.equal((await MX.runSequential(f.o)).engine, 'mix:nano-pro');
  assert.deepEqual(f.log.proMs, [78000], 'فشل بطيء = محاولة واحدة بما بقي ناقص ٢٥ث للحكم');
  f = fake({ draft: null, budgets: [213000, 189999] });
  await MX.runSequential(f.o);
  assert.deepEqual(f.log.proMs, [164999], 'الحدّ ١٩٠ث بالضبط');
  // لم يبقَ وقت لمحاولة برو (أقلّ من ٤٥ث): لا نداء مدفوع لن يكتمل
  f = fake({ draft: null, budgets: [213000, 44999] });
  assert.deepEqual([await MX.runSequential(f.o), f.log.pro], [null, 0]);
  f = fake({ draft: null, budgets: [213000, 45000] });
  await MX.runSequential(f.o);
  assert.deepEqual(f.log.proMs, [20000]);
  // استثناءات: الإنهاء يرمي ← المسودّة؛ الاثنان يرميان ← null (لا رفض يُسقط الطلب ويردّ النقاط بعد رسمة مدفوعة)
  f = fake({ fetchThrows: true });
  assert.equal((await MX.runSequential(f.o)).engine, 'mix:openai');
  f = fake({ draft: null, proThrows: true });
  assert.equal(await MX.runSequential(f.o), null);
});

test('K3b. مسودّة لم تتغيّر عن صورة المالك لا تُنهى: برو وحده بطلب المالك — لا رسمتان مدفوعتان لصورته نفسها', async () => {
  const src = { data: SRC, mime: 'image/jpeg' };
  assert.equal(MX.draftUnchanged({ source: src }, { b64: SRC }), true, 'الصورة نفسها = ثابتة');
  assert.equal(MX.draftUnchanged({ source: src }, { b64: SWAP }), false, 'تبديل حقيقيّ = تغيّرت');
  assert.equal(MX.draftUnchanged({ source: null }, { b64: SRC }), false, 'توليد بلا مصدر = لا قياس');
  assert.equal(MX.draftUnchanged({ source: src }, { b64: 'not-an-image' }), false, 'صورة لا تُفكّ = تُنهى كما هي');
  // القياس بمعيار «تغيير كبير متوقَّع»: الصورة نفسها بفرق لونيّ طفيف (إعادة ترميز) ثابتة — لا يكفيها اختلاف بكسلات لتُحسب مسودّة جديدة
  const base = png(96, 144, [200, 60, 60]), near = png(96, 144, [203, 60, 60]);
  assert.equal(MX.draftUnchanged({ source: { data: base, mime: 'image/png' } }, { b64: near }), true, 'فرق طفيف = ثابتة');
  assert.equal(MX.draftUnchanged({ source: { data: base, mime: 'image/png' } }, { b64: FINAL }), false);
  let f = fake({ source: src, draft: { b64: SRC, mime: 'image/jpeg', engine: 'openai' }, budgets: [213000, 170000] });
  let r = await MX.runSequential(f.o);
  assert.deepEqual([f.log.fetch.length, f.log.proMs, r.engine, Array.isArray(r)], [0, [145000], 'mix:nano-pro', false], 'لا إنهاء، وبرو وحده بما بقي');
  f = fake({ source: src, draft: { b64: SWAP, mime: 'image/jpeg', engine: 'openai' } });
  r = await MX.runSequential(f.o);
  assert.deepEqual([f.log.fetch.length, f.log.pro, r.map((c) => c.engine)], [1, 0, ['mix:gpt>nano-pro', 'mix:openai']], 'مسودّة متغيّرة تُنهى كالعادة');
});

test('K4. تعليمة الإنهاء سطرًا سطرًا: كلّ قاعدة في مكانها، وكلمات المالك مقصوصة عند ١٢٠٠ بالضبط', () => {
  const g = buildMixFinalPrompt('  غروب على الجبل  ', false).split('\n'), e = buildMixFinalPrompt('خلها أفخم', true).split('\n');
  assert.equal(g[1], 'USER REQUEST (their own words): "غروب على الجبل"', 'B04: بلا فراغات حول كلمات المالك');
  assert.deepEqual([g.length, e.length], [9, 10], 'B18/B19/B10/B12/B13/B16: عدد الأسطر (بلا سطر فارغ حين لا مصدر)');
  assert.equal(g[2], 'Produce the FINAL image:', 'B10');
  assert.match(g[3], /^- Keep the draft's idea, subject, composition.* do not drop or add main elements\.$/, 'B20');
  assert.match(g[4], /^- Re-render it at full quality in the draft's own style:.*correct anatomy, hands, eyes and faces/, 'B12: هذه القاعدة هي سبب المرحلة الثانية كلّها');
  assert.match(g[5], /^- Where the draft missed or got wrong something the request asks for, correct it inside the same composition\.$/, 'B13');
  assert.match(g[6], /^- Writing: if the draft contains words, copy them letter for letter in the same place; never add words/, 'B15');
  assert.match(e[6], /^- Every real person, product, logo or object that comes from the SOURCE must match the SOURCE exactly/);
  assert.match(e[8], /^- Fill the whole frame without stretching; if the frame is wider or taller than the draft, extend the scene naturally\.$/, 'B16');
  assert.equal((buildMixFinalPrompt('ض'.repeat(5000), false).match(/ض/g) || []).length, 1200, 'B02/B03: القصّ عند ١٢٠٠ حرف');
  // وضع الهويّة: تحويل أسلوب = نفس الأشخاص بأسلوب المسودّة (لا «طابِق المصدر بالضبط» فيرجع الكرتون صورة)؛ تبديل أشخاص = لا سطر هويّة
  const st = buildMixFinalPrompt('خلها كرتون', true, 'style').split('\n'), no = buildMixFinalPrompt('غيّر الأشخاص', true, 'none').split('\n');
  assert.equal(st.length, 10);
  assert.match(st[6], /^- People, products and logos that come from the SOURCE stay recognizably the same ones, but drawn in the draft's new style — do not pull the picture back toward the SOURCE's look\.$/);
  assert.ok(!st.join('\n').includes('must match the SOURCE exactly'));
  assert.equal(no.length, 9);
  assert.ok(!/must match the SOURCE|recognizably the same/.test(no.join('\n')) && /SECOND attached image is the user's original SOURCE photo/.test(no[0]), 'تبديل الأشخاص: المصدر مرفق مرجعًا بلا قيد هويّة');
  assert.deepEqual(buildMixFinalPrompt('خلها أفخم', true, 'exact').split('\n'), e, 'exact = الافتراضيّ');
  assert.deepEqual(buildMixFinalPrompt('غروب على الجبل', false, 'style').split('\n').length, 9, 'بلا مصدر لا سطر هويّة بأيّ وضع');
});

test('K5. الموجِّه: كلمات المالك لا إعادة صياغة النموذج، نوع المصدر، محاولة إنهاء واحدة، والاسم الحقيقيّ لمحرّك الإنهاء', async () => {
  // أداة المحادثة ترسل prompt = وصف الصورة الذي كتبه النموذج، وuserText = رسالة المالك («ابدأ» بعد اتّفاق) — تعليمة الإنهاء تحمل
  // الوصف الذي رُسمت منه المسودّة، لا «ابدأ» ولا رسالة محادثة كاملة
  const EN = 'A cinematic wide shot of misty mountains at golden hour';
  let r = await run2(OWN({ prompt: EN, userText: 'ابدأ' }), { gptGen: DRAFT, pro: (t) => (isFinal(t) ? FINAL : SOLO) }, pick(0));
  let p = r.calls[1];
  assert.deepEqual(r.kinds, ['gpt-gen', 'pro', 'judge']);
  assert.ok(isFinal(p.text) && p.text.includes('"' + EN + '"') && !p.text.includes('ابدأ'), 'الطلب في الإنهاء = وصف الصورة');
  assert.ok(p.textFirst, 'A24 (على الموجِّه)');
  assert.doesNotMatch(p.text, /SOURCE/, 'A20 (على الموجِّه)');
  // والمسار المباشر (المالك كتب الطلب بنفسه): كلماته هي الطلب
  r = await run2(OWN(), { gptGen: DRAFT, pro: (t) => (isFinal(t) ? FINAL : SOLO) }, pick(0));
  assert.ok(r.calls[1].text.includes('"' + GEN + '"'));
  // التعديل من الأداة: التعليمة التي كتبها النموذج (لا «ابدأ»)، ووضع الهويّة من نوع الطلب
  r = await run2(OWN({ prompt: 'Turn the photo into a Pixar-style 3D cartoon', userText: 'خلها كرتون 3D', editImageBase64: SRC, editMimeType: 'image/jpeg' }), { gptEdit: DRAFT, pro: (t) => (isFinal(t) ? SWAP : null) }, pick(0));
  p = r.calls[1];
  assert.ok(isFinal(p.text) && p.text.includes('"Turn the photo into a Pixar-style 3D cartoon"'), 'تعليمة التعديل تصل الإنهاء');
  assert.ok(/stay recognizably the same ones/.test(p.text) && !/must match the SOURCE exactly/.test(p.text), 'تحويل أسلوب: لا «طابِق المصدر بالضبط»');
  r = await run2(OWN({ prompt: 'خلها أفخم', userText: 'خلها أفخم', editImageBase64: SRC, editMimeType: 'image/jpeg' }), { gptEdit: DRAFT, pro: (t) => (isFinal(t) ? SWAP : null) }, pick(0));
  assert.match(r.calls[1].text, /must match the SOURCE exactly/, 'أفخم: الهويّة من المصدر');
  // «أفخم» ومعها تبديل الأشخاص: المصدر مرفق مرجعًا بلا قيد هويّة (وإلّا أمرنا برو بإرجاع الوجوه التي طلب المالك تغييرها)
  const SW = 'غير اشكال الاشخاص خلهم أفخم';
  r = await run2(OWN({ prompt: SW, userText: SW, editImageBase64: SRC, editMimeType: 'image/jpeg' }), { gptEdit: DRAFT, pro: (t) => (isFinal(t) ? SWAP : null) }, pick(0));
  assert.ok(isFinal(r.calls[1].text) && !/must match the SOURCE|recognizably the same/.test(r.calls[1].text), 'تبديل أشخاص: لا سطر هويّة');
  // C20/A22: صورة المالك JPEG تصل الإنهاء موسومة JPEG، والمسودّة PNG
  r = await run2(OWN({ prompt: 'خلها أفخم', userText: 'خلها أفخم', editImageBase64: SRC, editMimeType: 'image/jpeg' }), { gptEdit: DRAFT, pro: (t) => (isFinal(t) ? SWAP : null) }, pick(0));
  p = r.calls[1];
  assert.deepEqual([r.kinds, p.mimes], [['gpt-edit', 'pro', 'judge'], ['image/png', 'image/jpeg']], 'C20');
  // C32/A28: برو مشغول (٥٠٣) في الإنهاء ← لا إعادة: نداء إنهاء واحد ثمّ المسودّة وحدها
  r = await run2(OWN(), { gptGen: DRAFT, pro: { status: 503 } }, pick(0));
  assert.deepEqual([r.kinds, r.json.imageBase64, r.json.engine], [['gpt-gen', 'pro', 'judge'], DRAFT, 'mix:openai'], 'C32/A28');
  // C19: محرّك الإنهاء من الإعداد (فلاش) يظهر باسمه، وبصيغته النظيفة
  process.env.IMAGE_CREATIVE_MODEL = 'gemini-3.1-flash-image';
  try {
    r = await run2(OWN(), { gptGen: DRAFT, nano: FINAL }, pick(0));
    assert.deepEqual(r.kinds, ['gpt-gen', 'nano', 'judge']);
    assert.match(r.json.engine, /^mix:gpt>nano\[mix:gpt>nano:done,mix:openai:done\]$/, 'C19');
    assert.deepEqual(r.calls[1].cfg, { responseModalities: ['IMAGE'] });
  } finally { delete process.env.IMAGE_CREATIVE_MODEL; }
});

test('K6. الموجِّه والوقت: مهلة GPT من ميزانيّة المسودّة، ولا إنهاء حين يأكل GPT الوقت، وبرو وحده بمحاولاته المعتادة', async () => {
  // C15: GPT يُعطى سقف المسودّة (≤ ١١٠ث) لا كلّ ما بقي (٢١٣ث)
  let r = await run2(OWN(), { gptGen: DRAFT, pro: FINAL }, pick(0));
  assert.ok(r.calls[0].timeout > 100000 && r.calls[0].timeout <= 110000, 'C15: مهلة GPT = ' + r.calls[0].timeout);
  assert.ok(r.calls[1].timeout > 80000 && r.calls[1].timeout <= 90000, 'A47/A48 (على الموجِّه): مهلة الإنهاء = ' + r.calls[1].timeout);
  // C23: GPT أخذ ١٧٠ث ← الباقي ٤٣ث − ٣٠ث للحكم = ١٣ث < ٢٠ث ← لا إنهاء، المسودّة وحدها
  r = await run2(OWN(), { gptGen: (pr, clock) => { clock(170000); return DRAFT; }, pro: FINAL }, pick(0));
  assert.deepEqual([r.status, r.kinds, r.json.imageBase64, r.json.engine], [200, ['gpt-gen', 'judge'], DRAFT, 'mix:openai'], 'C23');
  // C17: GPT فشل ← برو وحده نداءً عاديًّا (يعيد عند ٥٠٣)؛ هذا ما يثبّته النصّ `pro: proCandidate` في image-lanes
  let n = 0;
  r = await run2(OWN(), { gptGen: null, pro: () => (++n === 1 ? { status: 503 } : SOLO) }, pick(0));
  assert.deepEqual([r.status, r.kinds, r.json.imageBase64, r.json.engine], [200, ['gpt-gen', 'pro', 'pro', 'judge'], SOLO, 'mix:nano-pro'], 'C17');
  // GPT فشل بعد ١٠٠ث: برو وحده محاولة واحدة بمهلة ما بقي (١١٣ − ٢٥ = ٨٨ث) — ٥٠٣ لا تُعاد، والطلب لا يتجاوز السقف
  n = 0;
  r = await run2(OWN(), { gptGen: (pr, clock) => { clock(100000); return null; }, pro: () => { n++; return SOLO; } }, pick(0));
  assert.deepEqual([r.status, r.kinds, r.json.engine], [200, ['gpt-gen', 'pro', 'judge'], 'mix:nano-pro']);
  assert.ok(r.calls[1].timeout > 80000 && r.calls[1].timeout <= 88000, 'مهلة برو الوحيد = ' + r.calls[1].timeout);
  n = 0;
  r = await run2(OWN(), { gptGen: (pr, clock) => { clock(100000); return null; }, pro: () => { n++; return { status: 503 }; }, nano: SOLO }, pick(0));
  assert.equal(n, 1, 'برو الوحيد بعد GPT بطيء لا يعيد المحاولة');
  // أداة المحادثة تنتظر ١٥٠ث: الطلب يحمل maxMs = ١٣٥ث فتُحصر المسودّة (٧٠ث) والإنهاء (ما بقي − ٣٠ث) دونها
  r = await run2(OWN({ maxMs: 135000 }), { gptGen: (pr, clock) => { clock(60000); return DRAFT; }, pro: FINAL }, pick(0));
  assert.deepEqual(r.kinds, ['gpt-gen', 'pro', 'judge']);
  assert.ok(r.calls[0].timeout > 60000 && r.calls[0].timeout <= 70000, 'مهلة المسودّة من الأداة = ' + r.calls[0].timeout);
  assert.ok(r.calls[1].timeout > 35000 && r.calls[1].timeout <= 45000, 'مهلة الإنهاء من الأداة = ' + r.calls[1].timeout);
  // maxMs أكبر من سقف الطلب أو تافه لا يوسّع ولا يخنق: السقف ٢١٣ث كما هو
  r = await run2(OWN({ maxMs: 900000 }), { gptGen: DRAFT, pro: FINAL }, pick(0));
  assert.ok(r.calls[0].timeout > 100000 && r.calls[0].timeout <= 110000, 'maxMs لا يوسّع السقف');
  r = await run2(OWN({ maxMs: 900000 }), { gptGen: (pr, clock) => { clock(100000); return null; }, pro: SOLO }, pick(0));
  assert.ok(r.calls[1].timeout > 80000 && r.calls[1].timeout <= 88000, 'maxMs الكبير لا يفكّ ميزانيّة برو الوحيد: ' + r.calls[1].timeout);
  r = await run2(OWN({ maxMs: 5 }), { gptGen: DRAFT, pro: FINAL }, pick(0));
  assert.ok(r.calls[0].timeout > 100000 && r.calls[0].timeout <= 110000, 'maxMs تافه يُهمل');
});

test('K7. سلوك لا نصّ: لا تلميع ثالث، لا GPT ثانٍ بعد «لم يُنفَّذ»، وسلسلة الإنقاذ تعمل حين يتعطّل الاثنان', async () => {
  // C13: الحكم اختار النهائيّ وقال «في الصورة كتابة» ← في المسار المتسلسل لا تلميع (كان رسمة ثالثة مدفوعة)
  let r = await run2(OWN(), { gptGen: DRAFT, pro: FINAL, gptEdit: SOLO }, pick(0, { text: 'broken' }));
  assert.deepEqual([r.kinds, r.json.imageBase64], [['gpt-gen', 'pro', 'judge'], FINAL], 'C13');
  // C14: الحكم رفض الاثنين ← ٤٢٢ صادقة بلا نداء GPT ثانٍ
  r = await run2(OWN(), { gptGen: DRAFT, pro: FINAL }, (k) => ({ verdicts: Array.from({ length: k }, () => 'not_done'), pick: 0, scope: 'big', text: 'none', report: '' }));
  assert.deepEqual([r.status, r.kinds.filter((x) => x === 'gpt-gen').length, r.kinds.filter((x) => x === 'pro').length], [422, 1, 1], 'C14');
  // C22: الاثنان تعطّلا ← سلسلة الإنقاذ القائمة (نانو) تسلّم صورة، وGPT لا يُعاد
  r = await run2(OWN(), { gptGen: null, pro: null, nano: SOLO }, pick(0));
  assert.deepEqual([r.status, r.json.imageBase64, r.kinds.filter((x) => x === 'gpt-gen').length], [200, SOLO, 1], 'C22');
  assert.match(r.json.engine, /^gemini-nano-banana/);
  // C26/C33: «نانو:» خام مع الشريحة ← ليس متسلسلًا (لا تعليمة إنهاء)
  r = await run2(OWN({ prompt: 'نانو: a red fox in snow', userText: 'نانو: a red fox in snow' }), { gptGen: DRAFT, pro: SOLO }, pick(0));
  assert.ok(r.kinds.includes('pro') && !r.calls.some((c) => isFinal(c.text || '')), 'C26: ' + JSON.stringify(r.kinds));
  // C24: دمج عدّة صور مع الشريحة — ولو كان الطلب «أسلوب» — يبقى على المرشّحَين (إعادة رسمه مرّتين تُضيع الوجوه)
  r = await run2(OWN({ prompt: 'خلها كرتون 3D', userText: 'خلها كرتون 3D', editImageBase64: SRC, editMimeType: 'image/jpeg', extraImages: [{ data: SWAP, mime: 'image/jpeg' }] }), { gptEdit: SWAP, pro: SWAP }, pick(0));
  assert.ok(r.kinds.includes('pro') && r.kinds.includes('gpt-edit') && !r.calls.some((c) => isFinal(c.text || '')), 'C24: ' + JSON.stringify(r.kinds));
  // C33: IMAGE_RAW_DEFAULT=on يجعل الأمر خامًا لكنّ التعديل الإبداعيّ على صورة ليس «خامًا صِرفًا» ← يبقى متسلسلًا
  process.env.IMAGE_RAW_DEFAULT = 'on';
  try {
    r = await run2(OWN({ prompt: 'خلها أفخم', userText: 'خلها أفخم', editImageBase64: SRC, editMimeType: 'image/jpeg' }), { gptEdit: DRAFT, pro: (t) => (isFinal(t) ? SWAP : null) }, pick(0));
    assert.deepEqual([r.kinds, isFinal(r.calls[1].text)], [['gpt-edit', 'pro', 'judge'], true], 'C33');
  } finally { delete process.env.IMAGE_RAW_DEFAULT; }
  // GPT رجّع صورة المالك نفسها («نفّذت» ولم ينفّذ): لا إنهاء لمسودّة ثابتة — برو وحده بأمر التعديل العاديّ
  r = await run2(OWN({ prompt: 'خلها أفخم', userText: 'خلها أفخم', editImageBase64: SRC, editMimeType: 'image/jpeg' }), { gptEdit: SRC, pro: (t) => (isFinal(t) ? null : SWAP) }, pick(0));
  assert.deepEqual([r.kinds, isFinal(r.calls[1].text), r.json.imageBase64, r.json.engine.split('[')[0]], [['gpt-edit', 'pro', 'judge'], false, SWAP, 'mix:nano-pro'], 'مسودّة ثابتة');
  // C31: ترقية مشهد مكان حقيقيّ (علم العميل + كلمة مكان) ← متسلسل
  const UP = 'خل الغرفة أفخم';
  r = await run2(OWN({ prompt: UP, userText: UP, editImageBase64: SRC, editMimeType: 'image/jpeg', sceneUpgrade: true }), { gptEdit: DRAFT, pro: (t) => (isFinal(t) ? SWAP : null) }, pick(0));
  assert.deepEqual([r.kinds, isFinal(r.calls[1].text)], [['gpt-edit', 'pro', 'judge'], true], 'C31');
});

test('K8. أداة المحادثة: الدمج ومهلته مع الشريحة للمالك وحده، والحزمة تحمل السطرين معًا', async () => {
  const src = read('js/app-17-agent-tools.js');
  async function once(provider, tool, args, mode, chat) {
    const calls = [];
    const ctx = { console, JSON, Object, Array, String, Number, Math, Date, Promise, RegExp, Error, encodeURIComponent, setTimeout: (f) => setTimeout(f, 0), clearTimeout,
      localStorage: { getItem: (k) => (k === 'aiapp_provider' ? provider : null), setItem() {} },
      document: { createElement: () => ({ style: {}, setAttribute() {}, remove() {} }), body: { appendChild() {} } },
      omranOwnerUi: () => provider !== 'guest', getCurrent: () => chat || null,
      fetch: async (url, init) => { calls.push({ url: String(url), body: JSON.parse(init.body) }); return { ok: true, status: 200, json: async () => ({ imageBase64: 'QUJD', mimeType: 'image/png', engine: 'x' }) }; } };
    ctx.window = ctx; ctx.addEventListener = () => {}; ctx.removeEventListener = () => {}; ctx.__omMode = mode;
    vm.runInNewContext(src, ctx);
    await ctx.window.omranAgentTools.run(tool, args, { imgs: {}, chat: chat || null, ref: null, userText: args.userText || '' });
    const c = calls.filter((x) => /maha-image/.test(x.url))[0];
    return c ? [c.body.engineMix, c.body.forceEngine, c.body.maxMs] : null;
  }
  const G = { prompt: 'a red fox in snow', userText: 'ارسم ثعلب' }, E = { instruction: 'make it 3D', userText: 'خلها 3D' }, CH = { lastEditedImage: { b64: 'QUJD', mime: 'image/png' }, messages: [] };
  assert.deepEqual(await once('claude', 'generate_image', G, 'image_mix'), [true, undefined, 135000], 'المالك + الشريحة: دمج محصور دون مهلة الأداة (١٥٠ث)');
  assert.deepEqual(await once('claude', 'edit_image', E, 'image_mix', CH), [true, undefined, 135000]);
  assert.equal((await once('claude', 'generate_image', G, 'chat'))[2], undefined, 'بلا الشريحة لا مهلة تُرسل (المسار كما كان)');
  assert.deepEqual(await once('guest', 'edit_image', E, 'image_mix', CH), [undefined, undefined, undefined], 'الزائر: بلا دمج ولا مهلة');
  assert.deepEqual(await once('guest', 'generate_image', G, 'image_mix'), [undefined, undefined, undefined]);
  const bundle = read('js/app.bundle.js');
  const EM = "engineMix: (typeof omranOwnerUi === 'function' && omranOwnerUi() && window.__omMode === 'image_mix') || undefined, maxMs: (typeof omranOwnerUi === 'function' && omranOwnerUi() && window.__omMode === 'image_mix') ? 135000 : undefined,";
  assert.equal(bundle.split(EM).length - 1, 2, 'الحزمة تحمل السطر في الأداتين (التوليد والتعديل)');
  assert.ok(bundle.includes("if (typeof window !== 'undefined' && window.__omMode === 'image_mix') return undefined;"), 'والحزمة لا تفرض محرّكًا والشريحة شغّالة');
  // ومهلة الأداة في الخادم أطول من حصر الدمج (وإلّا قيل «ما زالت جارية» والصورة مدفوعة ولا تظهر)
  assert.equal(require(rp('api/_lib/agent.js')).__test.CLIENT_WAIT_MS.generate_image, 150000);
  const chat = read('api/_lib/chat.js');
  assert.ok(chat.includes("runInClient(send, 'edit_image', input, 150000)") && /runInClient\(send, 'generate_image', input, \(lastUserHasImage \|\| __ownerReq\) \? 150000 :/.test(chat), 'مهلة الأداة للمالك ١٥٠ث');
});
