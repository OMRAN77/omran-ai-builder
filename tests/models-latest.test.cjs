'use strict';
/* v-models-latest (أمر المالك ٢٥ سبتمبر ٢٠٢٦ «رقّهم كلّهم لآخر الإصدارات»):
   ١) مهامّ OpenAI الخفيفة على الأحدث بقائمة مرشّحين وجسم يناسب الموديل المفكّر (_oa-light).
   ٢) لا موديل موقوف/يُوقف قريبًا مثبّتًا في نداء: gpt-image-1 (٢٣ أكتوبر)، gemini-2.5-flash-image (٢ أكتوبر)،
      llama-3.1-8b-instant وMaverick على Groq (موقوفان)، gpt-4o-mini/gpt-4.1-mini في المهامّ الخفيفة.
   ٣) كلود: Opus 5 ← Opus 5.5 (الوكيل، تحليل الكود، المنتقي، والاختيار المحفوظ القديم يُرقّى). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'test-secret-for-models-latest';
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const L = require('../api/_lib/_oa-light.js');

test('١. shapeBody: الموديل المفكّر بلا temperature وبهامش تفكير وجهد منخفض؛ gpt-4* بجسمه كما هو', () => {
  const p = { messages: [{ role: 'user', content: 'x' }], temperature: 0.8, max_tokens: 100, response_format: { type: 'json_object' } };
  const b = L.shapeBody('gpt-6-luna', p);
  assert.equal(b.model, 'gpt-6-luna');
  assert.equal(b.temperature, undefined);
  assert.equal(b.max_tokens, undefined);
  assert.ok(b.max_completion_tokens > 100, 'التفكير يُحسب من السقف — ١٠٠ وحدها ترجع نصًّا فارغًا');
  assert.equal(b.reasoning_effort, 'low');
  assert.deepEqual(b.response_format, { type: 'json_object' });
  assert.deepEqual(L.shapeBody('gpt-4.1-mini', p), Object.assign({}, p, { model: 'gpt-4.1-mini' }));
  assert.equal(p.temperature, 0.8, 'الأصل لا يتغيّر');
  assert.equal(L.OA_LIGHT_MODELS[0], 'gpt-6-luna');
});

function fakeFetch(script) {
  const calls = [];
  const f = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    const step = script[calls.length - 1];
    return step(body);
  };
  return { f, calls };
}
const ok = (t) => new Response(JSON.stringify({ choices: [{ message: { content: t } }] }), { status: 200 });

test('٢. oaLightFetch: موديل لا يملكه المفتاح = التالي؛ حقل مرفوض = يُحذف ويُعاد؛ الرصيد/المفتاح يظهران كما هما', async () => {
  let { f, calls } = fakeFetch([
    () => new Response('{"error":{"message":"The model `gpt-6-luna` does not exist or you do not have access to it."}}', { status: 404 }),
    () => ok('من gpt-4.1-mini'),
  ]);
  let r = await L.oaLightFetch('k', { messages: [], max_tokens: 50, temperature: 0.3 }, { fetchImpl: f });
  assert.equal(r.status, 200);
  assert.deepEqual(calls.map((c) => c.model), ['gpt-6-luna', 'gpt-4.1-mini']); // v-claude-56: gpt-5-mini ميّت في فحص ٢٧ ديسمبر فخرج من السلسلة
  assert.equal((await r.json()).choices[0].message.content, 'من gpt-4.1-mini');

  ({ f, calls } = fakeFetch([
    () => new Response('{"error":{"message":"Unsupported value: \'reasoning_effort\' does not support \'low\' with this model."}}', { status: 400 }),
    (b) => { assert.equal(b.reasoning_effort, undefined); return ok('تمام'); },
  ]));
  r = await L.oaLightFetch('k', { messages: [] }, { fetchImpl: f });
  assert.equal(r.status, 200);
  assert.deepEqual(calls.map((c) => c.model), ['gpt-6-luna', 'gpt-6-luna'], 'الموديل نفسه بعد حذف الحقل');

  ({ f, calls } = fakeFetch([() => new Response('{"error":{"message":"You exceeded your current quota"}}', { status: 429 })]));
  r = await L.oaLightFetch('k', { messages: [] }, { fetchImpl: f });
  assert.equal(r.status, 429, 'نفاد الرصيد لا يُخفى بموديل آخر');
  assert.equal(calls.length, 1);

  ({ f, calls } = fakeFetch([
    () => new Response('{"error":{"message":"model not found"}}', { status: 404 }),
    () => new Response('{"error":{"message":"model not found"}}', { status: 404 }),
    () => new Response('{"error":{"message":"model not found"}}', { status: 404 }),
  ]));
  r = await L.oaLightFetch('k', { messages: [] }, { fetchImpl: f });
  assert.equal(r.status, 404);
  assert.match(await r.text(), /model not found/, 'آخر خطأ يصل كما هو');
});

test('٣. المهامّ الخفيفة تمرّ بـ_oa-light، ولا gpt-4o-mini/gpt-4.1-mini مثبّتًا في نداء', () => {
  const files = ['api/_lib/memory.js', 'api/_lib/construction-create.js', 'api/_lib/email-list.js', 'api/_lib/video-script.js',
    'api/_lib/fashion-suggest.js', 'api/_lib/prayer-plan.js', 'api/video-prompt.js', 'api/edu.js', 'api/_lib/openai.js'];
  for (const f of files) {
    const s = read(f);
    assert.ok(s.includes('oaLightFetch('), f + ' يستعمل oaLightFetch');
    assert.ok(!/model:\s*'gpt-4o-mini'|model:\s*'gpt-4\.1-mini'/.test(s), f + ' ما زال يثبّت موديلًا قديمًا');
  }
  assert.ok(read('api/_lib/openrouter.js').includes("useModel || 'openai/gpt-6-luna'")); // v-model-lock: الاسم بعد الحارس (المالك وحده يصل الافتراضيّ المدفوع)
});

test('٤. لا موديل موقوف أو يُوقف قريبًا في نداء صور أو بحث', () => {
  const dir = path.join(root, 'api/_lib');
  for (const f of fs.readdirSync(dir)) {
    if (!/\.js$/.test(f)) continue;
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!/append\('model', 'gpt-image-1'\)|model: 'gpt-image-1'/.test(s), f + ': gpt-image-1 يُوقف ٢٣ أكتوبر ٢٠٢٦');
    assert.ok(!/model: 'llama-3\.1-8b-instant'|, 'llama-3\.1-8b-instant'\)/.test(s), f + ': llama-3.1-8b-instant موقوف على Groq');
  }
  for (const f of ['design-create', 'studio-create', 'portrait-style', 'fashion-create', 'face-lock']) {
    const s = read('api/_lib/' + f + '.js');
    assert.ok(s.includes("append('model', 'gpt-image-2.5-sunburst')"), f);
    assert.ok(!s.includes("append('input_fidelity'"), f + ': Sunburst يرفض input_fidelity بـ400');
  }
  assert.ok(read('api/_lib/studio-create.js').includes("images.length > 1 ? 'image[]' : 'image'"), 'عدّة صور على Sunburst = image[]');
  assert.ok(read('api/_lib/image-merge.js').includes("process.env.IMAGE_EDIT_MODEL || 'gemini-3.1-flash-image'"), 'نانو ٢٫٥ يُوقف ٢ أكتوبر');
  const mi = read('api/_lib/maha-image.js');
  assert.ok(mi.includes("(__optForceEngine === 'nano') ? 'gemini-3.1-flash-image'"));
  assert.ok(mi.includes('const nanoPrimary = /flash-image/.test(primaryModel);'), 'نانو ٢ بالصيغة النظيفة نفسها (بلا imageConfig)');
  assert.ok(mi.includes(".filter(function (m) { return m !== primaryModel; });"), 'إنقاذ نانو لا يعيد الموديل الذي فشل عليه «نانو خام»');
  const sr = read('api/_lib/search.js');
  assert.ok(sr.includes("'openai/gpt-oss-20b'"), 'بديل Groq الرسميّ');
  assert.ok(sr.includes("max_tokens: reasoning ? 400 : 3"), 'gpt-oss يفكّر — ٣ رموز كانت سترجع فارغًا');
});

test('٥. Groq: افتراضيّ السهم يُترجم لـgpt-oss-120b، والسلسلة تبدأ بالحيّ', () => {
  const od = require('../api/_lib/oa-direct.js');
  assert.equal(od.GROQ_ALIAS['meta-llama/llama-4-maverick'], 'openai/gpt-oss-120b');
  const tier = require('../api/_lib/tier.js');
  const groq = tier.freeChain({ GROQ_API_KEY: 'k', FREE_CHAIN: 'groq' }).find((s) => s.id === 'groq');
  assert.deepEqual(groq.models.slice(0, 2), ['openai/gpt-oss-20b', 'openai/gpt-oss-120b'], 'v-plan-models: المجّانيّ على 20b ثمّ 120b — الحيّان أوّلًا');
  assert.ok(!groq.models.includes('meta-llama/llama-4-maverick-17b-128e-instruct') && !groq.models.includes('llama-3.1-8b-instant'), 'لا موقوف في السلسلة');
});

test('٦. Cohere: الافتراضيّ Command A+ مع رجوع إلى Command A إن لم يصله المفتاح', () => {
  const s = read('api/_lib/cohere.js');
  assert.ok(s.includes("const COHERE_DEFAULT = 'command-a-plus-05-2026';"));
  assert.ok(s.includes("if ((upstream.status === 404 || upstream.status === 400) && model === COHERE_DEFAULT) { model = COHERE_PREV; upstream = await doFetch(messages); }"));
});

test('٧. كلود: Opus 5.5 في الوكيل وتحليل الكود والمنتقي، والاختيار القديم يُرقّى', () => {
  const agent = read('api/_lib/agent.js');
  assert.ok(agent.includes("const AGENT_DEFAULT = 'claude-opus-5-5';"));
  assert.ok(agent.includes("output_config: { effort: 'high' }"), 'افتراضيّ 5.5 medium — نُبقي عمق Opus 5');
  assert.equal(require('../api/_lib/code-analyze.js').__test.DEFAULT_MODEL, 'claude-opus-5-5');
  const chat = require('../api/_lib/chat.js');
  const { pickClaudeModel } = chat.__vmodels;
  // v-owner-claude-all (أمر المالك ١٠ أكتوبر): Opus 5 صار اختيارًا مستقلًّا في منتقي المالك — لا يُرقّى على الخادم؛ ترقية العميل لغير المالك وحده (طلبه كما كان)
  assert.equal(pickClaudeModel('claude-opus-5', false, 'x').model, 'claude-opus-5');
  const m = read('js/app-29-claude-model.js');
  assert.ok(m.includes("var UPGRADES = { 'claude-opus-5': 'claude-opus-5-5' };"));
  assert.ok(read('js/app.bundle.js').includes("var UPGRADES = { 'claude-opus-5': 'claude-opus-5-5' };"), 'الحزمة أُعيد بناؤها');
  assert.ok(read('js/modes.js').includes("['claude-opus-5-5','Opus 5.5']"));
  assert.ok(read('index.html').includes('js/modes.js?v=m010127') && read('index.html').includes('js/partials-settings.js?v=718'), 'وسوم الكاش رُفعت');
  assert.ok(read('js/app-10-features.js').includes("'anthropic/claude-opus-5': 'anthropic/claude-opus-5.5',"), 'اختيار الوسيط المحفوظ يهاجر');
});

test('٨. OpenAI: المالك يختار من موديلاته الحيّة، وSol افتراضيّ وAstra احترافيّ بلا تغيير أسلوب المحادثة', () => {
  const od = require('../api/_lib/oa-direct.js');
  assert.deepEqual(od.directModel('openai', '', {}), { model: 'gpt-6.2-sol', picked: false, def: 'gpt-6.2-sol' });
  assert.equal(od.directModel('openai', 'openai/gpt-6-astra', {}).model, 'gpt-6-astra', 'اختيار المالك يصل OpenAI بلا بادئة الوسيط');

  const pm = require('../api/_lib/provider-models.js');
  const live = pm.parseOpenAIModels({ data: [
    { id: 'gpt-6-luna', created: 1 },
    { id: 'gpt-6-astra', created: 2 },
    { id: 'gpt-6-sol', created: 3 },
    ...Array.from({ length: 10 }, (_, i) => ({ id: 'gpt-other-' + i, created: 100 + i })),
  ] });
  assert.deepEqual(live.slice(0, 3).map((x) => x[0]), ['openai/gpt-6-astra', 'openai/gpt-6-sol', 'openai/gpt-6-luna'], 'الأقوى الثلاثة لا تسقط من أحدث ٨');

  const points = read('api/_lib/points.js');
  assert.match(points, /openai:\s*'gpt-6-astra'/, 'الردّ الاحترافيّ على أقوى موديل');
  const openai = read('api/_lib/openai.js');
  assert.ok(openai.includes("require('./points.js')"), 'مسار Premium يستورد دوال النقاط بدل ReferenceError');
  assert.ok(read('api/_lib/chat.js').includes("openai: 'openai/gpt-6-sol'"), 'OpenAI فقط يتوحّد على Sol');
  assert.ok(read('js/modes.js').includes("def:'openai/gpt-6-sol'"), 'افتراضيّ منتقي المالك هو Sol');

  const checkout = read('js/app-06-checkout.js');
  assert.ok(checkout.includes("replace(/^openai\\//i, '')"), 'المفتاح الشخصي لا يرسل بادئة OpenRouter إلى OpenAI');
  assert.ok(checkout.includes("!/^gpt-[56]/i.test(model)"), 'الموديل الحديث لا يستقبل temperature غير المناسب');
});

test('٩. OpenAI الصوتيّ: Realtime 2.1 والتفريغ الحي وTTS الموثوق بدل الأسماء القديمة', () => {
  const rt = read('api/_lib/realtime-session.js');
  assert.ok(rt.includes("model: 'gpt-realtime-2.1'"), 'المكالمة على إصدار Realtime الحاليّ');
  assert.ok(!/transcription: \{ model:/.test(rt), 'v-maha-firstreply: لا تفريغ غير مستعمل في جلسة المكالمة (لا مستقبل له في العميل)');
  assert.ok(rt.includes("model: 'gpt-realtime-2.1', mahaBudget"), 'العميل يستلم اسم الموديل الفعليّ');

  const tts = read('api/_lib/tts.js');
  assert.ok(tts.includes("model: 'gpt-4o-mini-tts'"), 'احتياط مها على أحدث TTS');
  assert.ok(tts.includes("gender === 'male' ? 'cedar' : 'marin'"), 'أفضل صوتين موصى بهما');
  // v-tts-gemini: المحرّك العامّ لم يعد OpenAI (نماذجه تُحذف ٦ يناير ٢٠٢٧) — Gemini واحتياطه Azure، ولا tts-1 ولا مفتاح من العميل
  assert.ok(tts.includes('gem.speakVoice({'), 'المحرّك العامّ على Gemini');
  assert.ok(!tts.includes("'tts-1'") && !tts.includes('body.apiKey'), 'لا tts-1 ولا مفتاح من العميل');
  assert.equal(tts.split('api.openai.com/v1/audio/speech').length - 1, 1, 'الباقي احتياط مها المدفوع وحده (v-allah-tafkhim)');
});

test('١٠. OpenAI مع صورة يبقى في مسار Responses والأدوات بدل الهبوط للمسار القديم', () => {
  const attach = read('js/app-09-attach.js');
  assert.ok(attach.includes("(__effProv === 'claude' || __effProv === 'openai')"), 'كلود وOpenAI وحدهما يمران بصور الأدوات');
  assert.ok(read('api/_lib/oa-direct.js').includes("type: 'input_image'"), 'الجسر يرسل الصورة إلى Responses');
});
