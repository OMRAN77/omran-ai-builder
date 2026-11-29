// tests/image-mix-real.test.cjs — v-mix-real (المالك ٢٩ نوفمبر ٢٠٢٦: «الدمج بين نانو وGPT مش عاجبني، شوف كيف تقدر تسويهم»).
// وضع «+» كان مرشّحين مستقلّين بالتوازي وحكمًا يختار صورة محرّك واحد ويرمي الأخرى — «مافي دمج بين الاثنين» كما قال في ٢٤ سبتمبر.
// هنا: دمج متسلسل فعليّ للتوليد والتعديل الإبداعيّ — GPT يرسم المسودّة (الفكرة والتكوين) ثمّ برو يعيد رسمها نفسها بدقّته؛ صورة واحدة
// اشتغل عليها الاثنان، برسمتين لا ثلاث. وشريحة «+» تصل الخادم من أداة المحادثة أيضًا (كانت تفرض محرّكًا واحدًا خامًا).
// موجِّه maha-image الحقيقيّ والمحرّكات مزيّفة — لا نداء مدفوع.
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

for (const k of ['FAL_KEY', 'REPLICATE_API_TOKEN', 'IMAGE_PIPELINE', 'IMAGE_RAW_PROMPT', 'IMAGE_RAW_CREATIVE', 'IMAGE_VERIFY', 'IMAGE_CARDS']) delete process.env[k];
process.env.GEMINI_API_KEY = 'g-test';
process.env.OPENAI_API_KEY = 'o-test';
const ledger = [];
const stub = (f, exports) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports }; };
stub('api/_lib/_usage.js', { DAILY_LIMIT: 20, clientIp: () => '127.0.0.1', checkAndConsume: async () => ({ allowed: true }) });
stub('api/_lib/points.js', {
  COSTS: { image: 20, image_creative: 35, image_4k: 30 },
  verifyPointsToken: (t) => ({ owner: 'omran', user: 'sara' })[t] || null,
  isOwnerUsername: (u) => u === 'omran',
  spendPoints: async (u, amt, why) => { ledger.push(['spend', u, amt, why]); return u === 'omran' ? { ok: true, owner: true } : { ok: true, points: 100 }; },
  refundPoints: async (u, amt) => { ledger.push(['refund', u, amt]); },
});
stub('api/_lib/abuse-guard.js', { imageHourlyGuard: async () => ({ ok: true }) });
stub('api/_lib/tier.js', { resolveTier: async () => ({ tier: 'free' }) });
stub('api/_lib/log-error.js', { logErrorAndFlush: async () => {} });
const handler = require(rp('api/_lib/maha-image.js'));
const { buildMixFinalPrompt } = require(rp('api/_lib/image-prompt.js'));

/* engines: { pro(text, images, cfg), gptEdit(prompt, images), gptGen(prompt), nano } — صورة b64 أو null (فشل)؛ judge(n) → JSON الحاكم أو null (عطل) */
async function run(body, engines, judge) {
  const calls = [];
  const save = global.fetch;
  global.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('api.openai.com/v1/images/edits')) {
      const prompt = init.body.get('prompt'), images = init.body.getAll('image').length + init.body.getAll('image[]').length;
      calls.push({ kind: 'gpt-edit', prompt, images });
      const out = typeof engines.gptEdit === 'function' ? engines.gptEdit(prompt, images) : engines.gptEdit;
      return out ? Response.json({ data: [{ b64_json: out }] }) : Response.json({ error: { message: 'boom' } }, { status: 500 });
    }
    if (u.includes('api.openai.com/v1/images/generations')) {
      const jb = JSON.parse(init.body);
      calls.push({ kind: 'gpt-gen', prompt: jb.prompt, size: jb.size });
      const out = typeof engines.gptGen === 'function' ? engines.gptGen(jb.prompt) : engines.gptGen;
      return out ? Response.json({ data: [{ b64_json: out }] }) : Response.json({ error: { message: 'boom' } }, { status: 500 });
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
    const lp = b.contents[b.contents.length - 1].parts, text = (lp.find((p) => p.text) || {}).text || '', imgs = lp.filter((p) => p.inlineData).map((p) => p.inlineData.data);
    calls.push({ kind: isPro ? 'pro' : 'nano', text, images: imgs.length, imgs, cfg: b.generationConfig });
    const img = isPro ? (typeof engines.pro === 'function' ? engines.pro(text, imgs.length, b.generationConfig) : engines.pro) : (/flash-image/.test(model) ? engines.nano : null);
    if (!img) return Response.json({ error: { message: 'fail' } }, { status: 400 });
    return Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: img } }] } }] });
  };
  let status = 0, json = null;
  const res = { setHeader() {}, status(s) { status = s; return this; }, json(v) { json = v; return this; }, end() { return this; } };
  ledger.length = 0;
  try { await handler({ method: 'POST', headers: {}, body }, res); } finally { global.fetch = save; }
  return { status, json, calls, kinds: calls.map((c) => c.kind) };
}
const isFinal = (t) => /^You are finishing an image in two passes\./.test(t);
const pick = (i, extra) => (n) => Object.assign({ verdicts: Array.from({ length: n }, () => 'done'), pick: i, scope: 'big', text: 'none', report: 'تقرير' }, extra || {});
const GEN = 'غروب على جبال ظفار والضباب يغطّي الوادي';
const OWN = (o) => Object.assign({ prompt: GEN, userText: GEN, token: 'owner', engineMix: true }, o);

test('١. التوليد في «+»: GPT يرسم المسودّة ثمّ برو يعيد رسمها نفسها بدقّته — رسمتان وحكم واحد، وصورة واحدة اشتغل عليها الاثنان', async () => {
  const r = await run(OWN(), { gptGen: DRAFT, pro: (t) => (isFinal(t) ? FINAL : SOLO) }, pick(0));
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200));
  assert.deepEqual(r.kinds, ['gpt-gen', 'pro', 'judge'], 'متسلسل: GPT أوّلًا، ثمّ برو، ثمّ حكم — لا نداء ثالث');
  const [g, p, j] = r.calls;
  assert.match(g.prompt, /USER REQUEST/, 'GPT يستلم قالب التوليد بكلمات المالك');
  assert.ok(g.prompt.includes(GEN));
  assert.ok(isFinal(p.text) && p.text.includes(GEN), 'برو يستلم تعليمة الإنهاء ومعها كلمات المالك');
  assert.deepEqual([p.images, p.imgs[0] === DRAFT], [1, true], 'ومعه مسودّة GPT نفسها');
  assert.deepEqual(p.cfg.imageConfig, { imageSize: '2K', aspectRatio: '3:4' }, 'الناتج بدقّة برو وبالنسبة المطلوبة (GPT يرسم ٢:٣ ودون ٢K)');
  assert.equal(j.n, 2, 'الحكم يرى النهائيّ والمسودّة: برو لا يُفسد مسودّة جيّدة بلا رقيب');
  assert.equal(r.json.imageBase64, FINAL);
  assert.match(r.json.engine, /^mix:gpt>nano-pro\[mix:gpt>nano-pro:done,mix:openai:done\]$/, 'سطر المحرّك يقول من اشتغل');
  // نسبة مطلوبة صراحةً، و4K
  const s = await run(OWN({ prompt: GEN + ' ستوري 4K', userText: GEN + ' ستوري 4K' }), { gptGen: DRAFT, pro: FINAL }, pick(0));
  assert.deepEqual(s.calls[1].cfg.imageConfig, { imageSize: '4K', aspectRatio: '9:16' });
  assert.equal(s.calls[0].size, '1024x1536');
});

test('٢. التعديل الإبداعيّ (أسلوب/فكرة جديدة/أفخم): المسودّة من GPT على صورة المالك، وبرو ينهيها والمصدر مرجع الهويّة — المصدر آخرًا', async () => {
  for (const req of ['خلها كرتون 3D', 'فكرة ثانية مختلفة', 'خلها أفخم']) {
    const r = await run(OWN({ prompt: req, userText: req, editImageBase64: SRC, editMimeType: 'image/jpeg' }), { gptEdit: DRAFT, pro: (t) => (isFinal(t) ? SWAP : null) }, pick(0));
    assert.equal(r.status, 200, req + ' ' + JSON.stringify(r.json).slice(0, 200));
    assert.deepEqual(r.kinds, ['gpt-edit', 'pro', 'judge'], req);
    const [g, p] = r.calls;
    assert.equal(g.images, 1, 'GPT يعدّل صورة المالك');
    assert.ok(isFinal(p.text) && /SECOND attached image is the user's original SOURCE/.test(p.text) && p.text.includes(req), req);
    assert.deepEqual([p.images, p.imgs[0] === DRAFT, p.imgs[1] === SRC], [2, true, true], 'المسودّة ثمّ المصدر (الأخير يحدّد نسبة الناتج)');
    assert.equal(p.cfg.imageConfig.aspectRatio, undefined, 'التعديل بنسبة المصدر');
    assert.equal(r.json.imageBase64, SWAP);
  }
});

test('٣. الحكم بين النهائيّ والمسودّة: يختار المسودّة إن أفسدها الإنهاء؛ والتعادل أو عطل الحكم = النهائيّ؛ وطلب فيه كتابة = المسودّة أوّلًا', async () => {
  let r = await run(OWN(), { gptGen: DRAFT, pro: FINAL }, pick(1));
  assert.equal(r.json.imageBase64, DRAFT, 'الحكم اختار مسودّة GPT');
  assert.match(r.json.engine, /^mix:openai\[/);
  r = await run(OWN(), { gptGen: DRAFT, pro: FINAL }, null);
  assert.deepEqual([r.status, r.json.imageBase64], [200, FINAL], 'عطل الحكم لا يوقف الصورة: النهائيّ');
  // «شاشة/عنوان» في الطلب: برو قد يكسر الحروف عند إعادة الرسم — المسودّة (محرّك الكتابة) تكسب التعادل وعطل الحكم
  const T = 'شاشة فيها عنوان كبير';
  r = await run(OWN({ prompt: T, userText: T }), { gptGen: DRAFT, pro: FINAL }, null);
  assert.deepEqual([r.kinds, r.json.imageBase64], [['gpt-gen', 'pro', 'judge'], DRAFT]);
  r = await run(OWN({ prompt: T, userText: T }), { gptGen: DRAFT, pro: FINAL }, pick(1));
  assert.equal(r.json.imageBase64, FINAL, 'والحكم يقدر يختار النهائيّ');
});

test('٤. محرّك تعطّل: الآخر يكمل وحده بطلب المالك نفسه، وسطر المحرّك يقول أيّهما — ولا نداء مكرّر', async () => {
  // GPT فشل ← برو وحده بقالب الطلب الأصليّ (لا تعليمة الإنهاء) وبلا صورة مسودّة
  let r = await run(OWN(), { gptGen: null, pro: (t) => (isFinal(t) ? null : SOLO) }, pick(0));
  assert.deepEqual(r.kinds, ['gpt-gen', 'pro', 'judge'], 'GPT مرّة ثمّ برو وحده');
  assert.ok(!isFinal(r.calls[1].text) && r.calls[1].images === 0 && r.calls[1].text.includes(GEN));
  assert.deepEqual([r.json.imageBase64, r.json.engine], [SOLO, 'mix:nano-pro']);
  // برو فشل في الإنهاء ← مسودّة GPT وحدها، بلا محاولة ثانية لبرو
  r = await run(OWN(), { gptGen: DRAFT, pro: null }, pick(0));
  assert.deepEqual(r.kinds, ['gpt-gen', 'pro', 'judge']);
  assert.deepEqual([r.json.imageBase64, r.json.engine], [DRAFT, 'mix:openai']);
  // الاثنان فشلا ← لا يُعاد GPT في سلسلة الإنقاذ
  r = await run(OWN(), { gptGen: null, pro: null, nano: null }, pick(0));
  assert.notEqual(r.status, 200);
  assert.equal(r.kinds.filter((k) => k === 'gpt-gen').length, 1, 'GPT مرّة واحدة');
  assert.ok(!r.calls.some((c) => c.kind === 'pro' && isFinal(c.text)), 'ولا إنهاء بلا مسودّة');
});

test('٥. ما لم يتغيّر: غير المالك بلا دمج، وطلبات الدقّة (تعديل موضعيّ، تبديل أشخاص، دمج عدّة صور) على مسارها القائم', async () => {
  let r = await run(OWN({ token: 'user' }), { gptGen: DRAFT, pro: SOLO }, pick(0));
  assert.deepEqual(r.kinds, ['pro', 'judge'], 'غير المالك = المسار العاديّ');
  assert.doesNotMatch(String(r.json.engine), /mix/);
  r = await run(OWN({ engineMix: false }), { gptGen: DRAFT, pro: SOLO }, pick(0));
  assert.deepEqual(r.kinds, ['pro', 'judge'], 'الشريحة مطفأة');
  // تعديل موضعيّ (مسار أمين): لا مسودّة يُعاد رسمها — المرشّحان المستقلّان كما كانا
  const LOCAL = 'غيّر لون القميص للأحمر';
  r = await run(OWN({ prompt: LOCAL, userText: LOCAL, editImageBase64: SRC, editMimeType: 'image/jpeg' }), { gptEdit: SWAP, pro: SWAP }, pick(0));
  assert.ok(r.kinds.includes('pro') && r.kinds.includes('gpt-edit') && !r.calls.some((c) => c.kind === 'pro' && isFinal(c.text)), JSON.stringify(r.kinds));
  // الأهليّة: التوليد والتعديل الإبداعيّ فقط — الموضعيّ وتبديل الأشخاص والكتابة وعدّة صور والدعاء والخام لا
  const MX = require(rp('api/_lib/image-mix.js')), F = (o) => MX.sequential(Object.assign({ extras: 0, prayer: null, raw: false, edit: false }, o));
  assert.deepEqual([F({}), F({ edit: true, restyle: true }), F({ edit: true, reimagine: true }), F({ edit: true, elevate: true }), F({ edit: true, sceneUpgrade: true })], [true, true, true, true, true]);
  assert.deepEqual([F({ edit: true }), F({ extras: 2 }), F({ edit: true, restyle: true, extras: 1 }), F({ prayer: {} }), F({ raw: true })], [false, false, false, false, false]);
  const mi = read('api/_lib/maha-image.js');
  assert.match(mi, /require\('\.\/image-mix\.js'\)\.sequential\(\{ extras: extras\.length, prayer: prayerPlan, raw: __pureRaw, edit: !!editImageBase64, restyle: isRestyle, reimagine: isReimagine, elevate: isElevate, sceneUpgrade: isSceneUpgrade \}\)/);
  assert.ok(mi.includes("if (__seq) { await deliver(__seq, null, null); return; }") && mi.includes("await deliver(__mixCandidates, null, polish); return; } }"), 'المتسلسل بلا تلميع ثالث، والمرشّحان كما كانا لغيره');
});

test('٦. تعليمة الإنهاء: التكوين من المسودّة، الهويّة من المصدر، ولا كتابة تُضاف', () => {
  const g = buildMixFinalPrompt('غروب على الجبل', false), e = buildMixFinalPrompt('خلها أفخم', true);
  for (const p of [g, e]) {
    assert.match(p, /^You are finishing an image in two passes\. The FIRST attached image is a DRAFT/);
    assert.match(p, /Keep the draft's idea, subject, composition/);
    assert.match(p, /never add words, captions, watermarks or these instructions/);
    assert.match(p, /Return one finished image only\.$/);
  }
  assert.ok(g.includes('"غروب على الجبل"') && !/SOURCE/.test(g), 'بلا مصدر: لا ذكر له');
  assert.match(e, /must match the SOURCE exactly/);
  assert.ok(buildMixFinalPrompt('x'.repeat(5000), false).length < 2600, 'كلمات المالك مقصوصة');
});

test('٧. الشريحة تصل الخادم من أداة المحادثة: كانت تفرض محرّكًا واحدًا خامًا والشريحة تقول «دمج»', async () => {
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
    return c ? [c.body.engineMix, c.body.forceEngine] : null;
  }
  const G = { prompt: 'a phone with miniature worlds', userText: 'ابدأ' }, E = { instruction: 'make it 3D', userText: 'خلها 3D' }, CH = { lastEditedImage: { b64: 'QUJD', mime: 'image/png' }, messages: [] };
  for (const p of ['openai', 'gemini', 'claude', 'groq']) {
    assert.deepEqual(await once(p, 'generate_image', G, 'image_mix'), [true, undefined], p + ': الشريحة شغّالة = دمج بلا محرّك مفروض');
    assert.deepEqual(await once(p, 'edit_image', E, 'image_mix', CH), [true, undefined], p + ': التعديل كذلك');
  }
  // الشريحة مطفأة: كما كان — محرّك مزوّد المالك
  assert.deepEqual(await once('openai', 'generate_image', G, null), [undefined, 'gpt']);
  assert.deepEqual(await once('gemini', 'edit_image', E, 'think', CH), [undefined, 'nano']);
  assert.deepEqual(await once('claude', 'generate_image', G, null), [undefined, undefined]);
  // غير المالك: لا دمج ولو كانت القيمة في النافذة
  assert.deepEqual(await once('guest', 'generate_image', G, 'image_mix'), [undefined, undefined]);
  assert.ok(read('js/app.bundle.js').includes("window.__omMode === 'image_mix'") && read('js/app.bundle.js').includes("engineMix: (typeof omranOwnerUi === 'function' && omranOwnerUi() && window.__omMode === 'image_mix') || undefined,"), 'الحزمة مبنيّة');
  assert.ok(JSON.parse(read('package.json')).scripts.test.includes('node tests/image-mix-real.test.cjs'));
});
