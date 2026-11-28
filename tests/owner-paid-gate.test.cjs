// tests/owner-paid-gate.test.cjs — v-owner-paid-gate (المالك ١٤ أكتوبر، لقطة: Claude بدأ generate_image وتفكيره «The owner explicitly asked
// for decor and lighting photos, so I'll generate the first image, confirm it saves properly» — «ليش يسوي صوره… خسرة الرصيد على تفاهات»):
// الأداة المدفوعة (رسم/تعديل صورة/فيديو) لا تُنفَّذ للمالك إلّا بطلب في رسالته الأخيرة نفسها — يفحصه الخادم، في المحادثة (كلّ المزوّدين)
// والوكيل. chat.js الحقيقيّ بمزوّد وهميّ: النموذج يستدعي generate_image بعد «كمّل» ← رفض بلا أيّ نداء للمتصفّح.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

process.env.AUTH_SECRET = 'owner-paid-gate-secret';
process.env.ANTHROPIC_API_KEY = 'test-anthropic-direct';
process.env.OPENROUTER_API_KEY = 'test-openrouter-key';
for (const k of ['GROQ_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'DEEPSEEK_API_KEY', 'MISTRAL_API_KEY', 'KIMI_API_KEY', 'MOONSHOT_API_KEY', 'COHERE_API_KEY', 'CHAT_IMAGE_MODEL', 'CHAT_CLAUDE_MODEL', 'CHAT_MAX_STEPS', 'CHAT_MAX_MS', 'OWNER_USERNAMES', 'OWNER_USERNAME']) delete process.env[k];
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const rp = (f) => require.resolve(path.join(root, f));
const stub = (f, e) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports: e }; };
const db = new Map();
stub('api/_lib/kv.js', {
  kvGetJSON: async (k) => (/^agent\/tool\//.test(k) ? { output: '✅ رُسمت الصورة (engine: test). ضع هذا الرمز حرفيًّا في src: __IMG_1__' } : (db.has(k) ? structuredClone(db.get(k)) : null)),
  kvPutJSON: async (k, v) => { db.set(k, structuredClone(v)); }, kvDel: async (k) => { db.delete(k); }, kvExpire: async () => {}, kvGetRaw: async () => null,
  kvSetRaw: async () => {}, kvIncr: async () => 1, kvIncrBy: async () => 1, kvDecrBy: async () => 0, kvSetIfAbsent: async () => true, kvList: async () => [],
});
stub('api/_lib/_usage.js', { DAILY_LIMIT: 20, clientIp: () => '127.0.0.1', todayCount: async () => 0, bumpCount: async () => {}, checkAndConsume: async () => ({ allowed: true, username: 'omran', tier: 'owner', subscriber: true }) });
stub('api/_lib/_vip.js', { isVip: async () => false });
stub('api/_lib/_knowledge.js', { ownerKnowledge: () => '' });
stub('api/_lib/_owner-alert.js', { alertOwnerCredit: async () => {}, alertOwnerError: async () => {}, isCreditFailure: () => false });
stub('api/_lib/search.js', { fetchPlaces: async () => [] });
const le = require(rp('api/_lib/log-error.js'));
le.logErrorAndFlush = async () => {}; le.logError = () => {};
const chat = require(rp('api/_lib/chat.js'));
const OM = require(rp('api/_lib/owner-media.js'));

function token(u) {
  const p = Buffer.from(JSON.stringify({ u, exp: Date.now() + 600000 })).toString('base64url');
  return p + '.' + crypto.createHmac('sha256', process.env.AUTH_SECRET).update(p).digest('base64url');
}
const resp = (evs) => new Response(evs.map((e) => 'event: ' + e.type + '\ndata: ' + JSON.stringify(e) + '\n\n').join(''), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
const done = { type: 'response.completed', response: { status: 'completed', usage: { input_tokens: 10, output_tokens: 2 } } };
const R = {
  text: (t) => resp([{ type: 'response.created', response: { model: 'gpt-6-astra' } }, { type: 'response.output_text.delta', output_index: 0, delta: t }, done]),
  call: (name, input) => { const id = 'call_' + Math.random().toString(36).slice(2, 8), args = JSON.stringify(input);
    return resp([{ type: 'response.created', response: { model: 'gpt-6-astra' } }, { type: 'response.output_item.added', output_index: 0, item: { type: 'function_call', call_id: id, name, arguments: '' } },
      { type: 'response.function_call_arguments.delta', output_index: 0, delta: args }, { type: 'response.output_item.done', output_index: 0, item: { type: 'function_call', call_id: id, name, arguments: args, status: 'completed' } }, done]); },
};
async function run(ask, script, history) {
  const calls = [], out = [];
  const save = global.fetch; let n = 0;
  global.fetch = async (url, init) => {
    if (!/api\.openai\.com\/v1\/responses/.test(String(url))) return new Response('{}', { status: 404 });
    calls.push(JSON.parse(init.body)); return script[Math.min(n++, script.length - 1)]();
  };
  const req = { method: 'POST', headers: {}, body: { token: token('omran'), provider: 'openai', model: 'openai/gpt-6-astra', messages: (history || [{ role: 'user', content: 'ارسم صور الإضاءة' }, { role: 'assistant', content: 'تمام.' }]).concat([{ role: 'user', content: ask }]) } };
  const res = { setHeader() {}, status() { return this; }, json(v) { out.push(JSON.stringify(v)); return this; }, write(c) { out.push(String(c)); return true; }, end() {}, flushHeaders() {} };
  process.env.OPENAI_API_KEY = 'sk-openai-test';
  try { await chat(req, res); } finally { global.fetch = save; delete process.env.OPENAI_API_KEY; }
  const events = out.join('').split('\n').filter((l) => l.startsWith('data: ')).map((l) => { try { return JSON.parse(l.slice(6)); } catch (e) { return {}; } });
  return { calls, events };
}
const outputs = (body) => (body.input || []).filter((x) => x && x.type === 'function_call_output').map((x) => String(x.output));

test('١. askedMedia: طلب الرسم/التعديل/الفيديو في الرسالة الأخيرة نفسها — وعبارات المالك الحقيقيّة', () => {
  const yes = [['ارسم صورة عماني بكمة وارفعها مكان assets/x.webp'], ['احذف الخلفية', true], ['make a logo for my shop'], ['تسوي لي صورة للمطبخ'], ['ارسم صور الإضاءة وارفعها'], ['أبي صورة لعماني بكمة'], ['غيّر الصورة هذي'], ['سوّها 3D', true], ['ارسم الأربع صور'], ['صمّم لي شعار'], ['draw a cat'], ['سولي فيديو للمنتج'], ['الحينه شوف هذي الصور اريدك ان تغيرها على نفس الاسامي', true]];
  const no = ['كمّل', 'جرّب', 'ليش يسوي صوره', 'ارفع صور الإضاءة', 'upload the photos', 'صلّح الزر في الإعدادات', 'عدّل الكود في chat.js', 'خل المزودين يشتغلون', 'تأكد من النشر', 'شو المشكلة',
    'خلاص لا ترسم', 'لا ترسم صور، بس ارفع اللي عندك', 'ما ابي صور', 'سويها كلها في طلب سحب واحد', 'اعمل طلب سحب للتعديل', 'make the save work', 'create a new branch and push', 'غيّر الكود عشان الصور تنحفظ', 'احذف الصور المكررة من الصفحة', 'الصورة ما انرفعت، عدّل الكود', 'ليش ما انرفعت الصور', 'وش صار بالحفظ؟', 'address the issue', 'ليش يسوي صوره؟ صلّح الحفظ'];
  for (const [t, img] of yes) assert.equal(OM.askedMedia(t, !!img), true, 'يُسمح: ' + t);
  for (const t of no) assert.equal(OM.askedMedia(t, false), false, 'يُمنع: ' + t);
  assert.equal(OM.askedMedia('كمّل\n\n[مرفقات: a.png]', false), false, 'ملحق المرفقات لا يُحسب طلبًا');
  /* v-shot-not-draw: لقطة + «تعدّل التطبيق» كانت تُفتح رسمًا لأن CODE_RE بلا «التطبيق» */
  assert.equal(OM.askedMedia('الستائر في الديكور تقدر تعدل التطبيق', true), false, 'لقطة + عدّل التطبيق = كود لا رسم');
  assert.equal(OM.askedMedia('عدّل التطبيق', true), false);
  assert.equal(OM.askedMedia('احذف الخلفية', true), true, 'تعديل المرفق بلا كلمة تطبيق يبقى رسمًا');
  // v-bare-draw (لقطة المالك ١٥ أكتوبر «رسم صور الستائر وارفعها»): «رسم» بلا ألف مع اسم وسيط = طلب؛ شكوى الكود والنفي و«ليش» لا
  for (const t of ['رسم صور الستائر وارفعها', 'رسم صورة الستائر', 'رسم صور الستائر وارفعها للمستودع']) assert.equal(OM.askedMedia(t, false), true, 'يُسمح: ' + t);
  for (const t of ['لا رسم صور', 'ليش رسم صور', 'رسم الصور في الصفحة ما يطلع', 'رسم', 'الرسم ينخصم من رصيدك']) assert.equal(OM.askedMedia(t, false), false, 'يُمنع: ' + t);
  assert.deepEqual(OM.PAID_MEDIA_TOOLS, ['generate_image', 'edit_image', 'generate_video']);
});

test('٢. المحادثة: «كمّل» بعد طلب رسم قديم ← generate_image مرفوضة بسببها بلا نداء للمتصفّح، و«ارسم…» تُنفَّذ', async () => {
  let r = await run('كمّل', [() => R.call('generate_image', { prompt: 'warm lighting decor' }), () => R.text('ما رسمت.')]);
  assert.ok(!r.events.some((e) => e.clientTool), 'لا رسم في المتصفّح');
  assert.ok(outputs(r.calls[1]).some((o) => o.startsWith('✗ لم يُنفَّذ: المالك لم يطلب رسمًا') && o.includes('لا تكمل طلبًا قديمًا')), JSON.stringify(outputs(r.calls[1])));
  r = await run('ارسم صورة إضاءة دافئة', [() => R.call('generate_image', { prompt: 'warm lighting decor' }), () => R.text('رسمت.')]);
  assert.ok(r.events.some((e) => e.clientTool && e.clientTool.name === 'generate_image'), 'الطلب الصريح يُنفَّذ');
});

test('٣. الحارس في الخادم للمحادثة والوكيل، والتعليمة المشتركة تمنع إكمال القديم والرسم للتشخيص', () => {
  assert.ok(read('api/_lib/chat.js').includes("if (__ownerReq && require('./owner-media.js').PAID_MEDIA_TOOLS.indexOf(cb.name) !== -1 && !__mediaAsked) result = require('./owner-media.js').REFUSAL;")); // v-draw-go: __mediaAsked = allowedMedia (الاختبار ٨)
  assert.ok(read('api/_lib/agent.js').includes("else if (!require('./owner-media.js').allowedMedia(living.lastUserText(messages), false, messages)) __draws[cb.id] = { result: require('./owner-media.js').REFUSAL };"));
  assert.ok(read('api/_lib/agent.js').includes('__draws[cb.id] = { p: runInClient(send, cb.name, di) };'), 'رسمات الخطوة متوازية في الوكيل');
  const w = require(rp('api/_lib/github-edit.js')).WORK_NOTE;
  assert.ok(w.includes('لا تكمل طلبًا قديمًا من السجلّ، ولا ترسم لتجرّب أو تشخّص') && !w.includes('ارسم كلّ المطلوب أوّلًا'));
  // v-interleave-fix: لا سطر «🎨 يرسم صورة…» لرسمة يرفضها الحارس (كان يظهر ثمّ يأتي الرفض)
  const C = read('api/_lib/chat.js');
  for (const n of ['generate_image', 'edit_image', 'generate_video']) assert.ok(new RegExp("cb\\.name === '" + n + "' &&[^\\n]*\\(!__ownerReq \\|\\| __mediaAsked\\)\\) send\\(\\{ status").test(C), n);
  assert.ok(JSON.parse(read('package.json')).scripts.test.includes('node tests/owner-paid-gate.test.cjs'));
});

test('٤. الحمل والإكمال: شكوى/سؤال/نفي لا يُحمَل تنفيذًا، وخطّة رسم لا تُحمَل بلا طلب رسم — وخطّة تعديل الكود تُحمَل كما كانت', () => {
  const C = require(rp('api/_lib/owner-carry.js')), L = require(rp('api/_lib/owner-loop.js'));
  const PLAN = 'سأرسم الصورة الأولى وأتأكد أنها تُحفظ قبل ما أكمل.';
  assert.equal(C.stalledPlan(PLAN, { usedTools: true, ownerText: 'خلاص لا ترسم، قلي ليش ما انحفظت', prevOwnerText: 'ارسم صور الديكور والإضاءة وارفعها' }), false, 'لقطة المالك');
  assert.equal(C.stalledPlan(PLAN, { usedTools: true, ownerText: 'كمّل', prevOwnerText: 'ارسم صور الديكور' }), false, 'خطّة رسم بلا طلب رسم في الأخيرة');
  assert.equal(C.stalledPlan(PLAN, { usedTools: true, ownerText: 'ارسم صور الديكور وارفعها' }), true, 'بطلب الرسم تُحمَل');
  assert.equal(C.stalledPlan('سأعدّل الزر الآن في app-09.', { usedTools: true, ownerText: 'عدّل الزر' }), true, 'تعديل الكود كما كان');
  assert.ok(!C.ACTION_RE.test('ليش يسوي صوره'), '«سوي» داخل «يسوي» ليست أمرًا');
  const convo = [{ role: 'user', content: 'ارسم صور الإضاءة' }, { role: 'assistant', content: 'رسمت ' + L.resumeMark() }, { role: 'user', content: 'ليش يسوي صوره؟ صلّح الحفظ' }];
  assert.equal(L.resume(convo, 'ليش يسوي صوره؟ صلّح الحفظ'), false, 'الشكوى لا تصير «كمّل المهمّة نفسها»');
});

test('٥. الخادم: حدّ أربع رسمات في الردّ، ومهلة الرسم لا تُفهم «لم يُنفَّذ» فيُعاد الرسم، ورسائل الفشل لا تطلب رسمًا جديدًا', () => {
  const ch = read('api/_lib/chat.js'), ag = read('api/_lib/agent.js'), c17 = read('js/app-17-agent-tools.js');
  assert.ok(ch.includes("(__ownerOps.draws = (__ownerOps.draws || 0) + 1) > 4) result = require('./owner-media.js').CAP_REFUSAL;") && ag.includes("else if ((run.draws = (run.draws || 0) + 1) > 4) __draws[cb.id] = { result: require('./owner-media.js').CAP_REFUSAL };"));
  assert.ok(ch.includes("(lastUserHasImage || __ownerReq) ? 150000 : 75000); if (__ownerReq) result = require('./owner-media.js').waitNote(result);") && ag.includes('generate_image: 150000'));
  assert.match(OM.waitNote('لم يستجب متصفح المستخدم — لم يُنفَّذ الكود.'), /لا تُعِد الرسم/);
  assert.equal(OM.waitNote('✅ رُسمت'), '✅ رُسمت');
  for (const src of [c17, read('api/_lib/github-write.js')]) assert.ok(!src.includes('لا تُرفع بهذا الرمز؛ أعد رسمها') && !src.includes('— ارسمها من جديد') && !src.includes('ارسمها أوّلًا بـgenerate_image'), 'لا «ارسمها من جديد»');
  assert.ok(ch.includes("require('./owner-media.js').picsReplace(lastUserText)") && OM.picsReplace('غيّر هذي الصور') && !OM.picsReplace('احذف الصور المكررة هنا'));
  assert.ok(require(rp('api/_lib/prov-self.js')).GEN_HEAD.includes('سجلّ سابق للاطّلاع لا طلبات قائمة'), 'ذاكرة المزوّدين المشتركة ليست طلبًا قائمًا');
});

test('٦. الرفع: content فارغ مع image لا يُرفع ملفًّا فارغًا فوق الصورة، ومعرّف انتهى عمره يُحفظ من المتصفّح بلا رسم', async () => {
  const GW = require(rp('api/_lib/github-write.js')), AI = require(rp('api/_lib/agent-img.js'));
  assert.deepEqual(GW.validateInput({ files: [{ path: 'a/b.webp', content: '', image: '/i/abcdef123456.png' }] }), { files: [], deletes: [], images: [{ path: 'a/b.webp', id: 'abcdef123456' }] });
  assert.match(GW.validateInput({ files: [{ path: 'a/b.webp', content: 'x', image: '/i/abcdef123456.png' }] }).error, /لا الاثنين/);
  const map = { __IMG_2__: 'aaaaaaaaaaaa' }, asked = [];
  await AI.ensureSaved({ files: [{ path: 'x.webp', image: '__IMG_2__' }] }, map, async (t) => { asked.push(t); return '✅ حُفظت ' + t + ': /i/bbbbbbbbbbbb.png'; }, async () => null);
  assert.deepEqual(asked, ['__IMG_2__'], 'المنتهي يُطلب من المتصفّح');
  assert.equal(map.__IMG_2__, 'bbbbbbbbbbbb');
  const map2 = { __IMG_3__: 'cccccccccccc' }, asked2 = [];
  await AI.ensureSaved({ files: [{ path: 'x.webp', image: '__IMG_3__' }] }, map2, async (t) => { asked2.push(t); return ''; }, async () => ({ b64: 'x' }));
  assert.deepEqual(asked2, [], 'الموجود لا يُطلب');
});

/* v-draw-go (لقطة المالك ٢٨ نوفمبر: اتّفق مع التطبيق على فكرة صورة وكتب «ابدأ» ← «لم يُنفَّذ: المالك لم يطلب رسمًا… في رسالته الأخيرة»، وردّ
   التطبيق «ما فهمت "ابدأ" كإذن. اكتب "ارسم الآن…"» — «صلح»): كلمة موافقة على عرض رسم في ردّ التطبيق السابق مباشرةً إذنٌ بالرسم. */
const CONCEPT = 'الفكرة المتّفق عليها: «الخيال يصير واقع» — جوال واقف في الوسط على طاولة، وتطلع من شاشته عوالم مصغّرة 3D (مدينة، غابة، بحر). أعدّل الصورة على هذي الفكرة؟';
const SHOT = 'ما تولّدت الصورة؛ أداة التعديل رفضت التشغيل وما فهمت «ابدأ» كإذن. اكتب «ارسم الآن فكرة الجوال والعوالم المصغّرة 3D» عشان يمرّ الطلب.';
const H = (a, u) => [{ role: 'user', content: u || 'ابي فكرة الجوال والعوالم المصغرة' }, { role: 'assistant', content: a }];

test('٧. «ابدأ» بعد عرض رسم في ردّ التطبيق السابق إذنٌ — كلمات البدء، وكلمات القبول حين يسأل العرض، وما لا يُعدّ', () => {
  // كلمات المالك الحقيقيّة من سجلّ القرارات: «ابدأ»، «ابدا»، «ايه، ابدأ»، «ابدأ وحطهم في التطبيق»
  for (const t of ['ابدأ', 'ابدا', 'إبدأ', 'ابدء', 'ايه، ابدأ', 'يلا ابدأ', 'تمام ابدأ', 'ابدأ وحطها في التطبيق', 'يلا', 'نفّذ', 'نفذ', 'كمّل', 'سوّها', 'سوها', 'اعتمد', 'توكل', 'go', 'Go ahead', 'start', 'do it', 'yes go ahead', 'ابدأ\n\n[مرفقات: a.png]'])
    assert.equal(OM.goAhead(t), 'start', 'بدء: ' + t);
  for (const t of ['نعم', 'ايه', 'اي', 'أكيد', 'موافق', 'تمام', 'اوكي', 'ok', 'Yes', 'okay', 'تمام 👍'])
    assert.equal(OM.goAhead(t), 'yes', 'قبول: ' + t);
  for (const t of ['', 'ابدأ؟', 'ليش ما بدأت', 'لا تبدأ', 'ابدأ بس لا ترسم', 'ابدأ بدون صور', 'شو المشكلة', 'جرّب', 'ارفع الصور', 'صلّح الزر', 'ابدأ ' + 'و'.repeat(80), 'البداية غلط', 'بدأت تتعبني', 'okra', 'goal', 'نعمان', 'تمامًا مثل ما قلت لك قبل شوي عن موضوع ثاني بعيد كلّ البعد عن هذا'])
    assert.equal(OM.goAhead(t), '', 'ليست موافقة: ' + t);

  // عرض رسم في ردّ التطبيق: بصيغه المختلفة — ومنه ردّ اللقطة نفسه وسؤال الرفض الجديد حرفيًّا
  const offers = [CONCEPT, SHOT, 'أرسم الصورة الآن؟', 'أعدّل الصورة الآن؟', 'أسوّي الفيديو الآن؟', 'سأرسم صورة الغلاف بهذا الوصف. أبدأ؟', 'تبيني أرسمها لك؟', 'جاهز أولّد الصورة متى ما قلت.', 'بسوّي لك صورة جديدة بنفس الأسلوب، أبدأ؟',
    'أقترح إعادة تصميم الصورة: جوال في الوسط. موافق؟', 'خلّني أرسم نسخة ثانية؟', 'أبدأ الرسم؟', 'نبدأ بالتوليد؟', 'Shall I generate the image now?', "I'll redesign the image with the phone in the center. Go?", 'Want me to draw it?', 'I can create a new poster for you — start?',
    'أحوّل الصورة لأسلوب 3D؟', 'أغيّر الصورة للفكرة الجديدة؟', 'تصميم الشعار جاهز كفكرة، أرسمه؟', 'أنشئ الفيديو من هذا النصّ؟'];
  for (const a of offers) assert.equal(OM.offeredMedia(a), true, 'عرض رسم: ' + a);
  // ليس عرض رسم: شغل كود يذكر الصور، أو تسليم انتهى، أو كلام بلا رسم
  const notOffers = ['تمام.', 'أصلّح حفظ الصور في المستودع. أبدأ؟', 'سأعدّل الكود عشان الصور تنحفظ. أبدأ؟', 'أغيّر مسار الصور في المستودع وأرفع طلب سحب. أبدأ؟', 'رسم الصور في الصفحة ما يطلع بسبب CSS — أصلّحه؟', 'رسمتُ الصورة ورفعتها ✅', 'أعدّل الزرّ في الإعدادات، أبدأ؟',
    'أحذف الصور المكرّرة من الصفحة؟', 'I will fix the image upload code. Start?', "I'll make the image upload work, ok?", 'أعدّل ملف الصور في المستودع؟', 'أرفع الصور للمستودع الآن؟', '', 'أعدّل تصميم الواجهة والأزرار، أبدأ؟'];
  for (const a of notOffers) assert.equal(OM.offeredMedia(a), false, 'ليس عرض رسم: ' + a);

  const ok = (go, a, u) => OM.allowedMedia(go, false, H(a, u).concat([{ role: 'user', content: go }]));
  assert.equal(ok('ابدأ', CONCEPT), true, 'لقطة المالك: الاتّفاق ثمّ «ابدأ»');
  assert.equal(ok('ابدأ', SHOT), true, 'وبعد ردّ اللقطة نفسه «ابدأ» ثانية تمرّ');
  assert.equal(ok('نعم', CONCEPT), true, 'قبول على عرض ينتهي بسؤال');
  assert.equal(ok('تمام', 'رسمتُ الصورة ✅ وإذا تبي أرسم نسخة ثانية قل لي.'), false, '«تمام» على ردّ بلا سؤال شكرٌ لا إذن');
  assert.equal(ok('يلا', 'رسمتُ الصورة ✅ وإذا تبي أرسم نسخة ثانية قل لي.'), true, 'وكلمة البدء عليه إذن');
  assert.equal(ok('ابدأ', 'أصلّح حفظ الصور في المستودع. أبدأ؟'), false, 'موافقة على شغل كود ليست إذن رسم');
  assert.equal(ok('ابدأ', 'تمام.', 'ارسم صور الإضاءة'), false, 'طلب رسم قديم لا يفتحه «ابدأ» وحده');
  assert.equal(ok('كمّل', 'تمام.', 'ارسم صور الإضاءة'), false, 'و«كمّل» كما كانت');
  assert.equal(ok('ابدأ بس لا ترسم', CONCEPT), false, 'النفي يغلب');
  assert.equal(ok('ليش ما بدأت؟', CONCEPT), false);
  // العرض هو ردّ التطبيق السابق **مباشرةً**: عرض أقدم لا يُحسب، ولا رسالة المالك نفسها، ولا محتوى ليس نصًّا
  assert.equal(OM.allowedMedia('ابدأ', false, [{ role: 'assistant', content: CONCEPT }, { role: 'user', content: 'لا، خلّنا في الكود' }, { role: 'assistant', content: 'تمام، أعدّل الزرّ. أبدأ؟' }, { role: 'user', content: 'ابدأ' }]), false, 'عرض أقدم');
  assert.equal(OM.allowedMedia('ابدأ', false, [{ role: 'user', content: 'أرسم الصورة الآن؟' }, { role: 'user', content: 'ابدأ' }]), false, 'كلام المالك ليس عرضًا من التطبيق');
  assert.equal(OM.allowedMedia('ابدأ', false, [{ role: 'user', content: 'x' }, { role: 'assistant', content: [{ type: 'text', text: 'الفكرة جاهزة.' }, { type: 'text', text: 'أرسم الصورة الآن؟' }] }, { role: 'user', content: [{ type: 'text', text: 'ابدأ' }] }]), true, 'محتوى على شكل كتل');
  for (const bad of [undefined, null, [], 'x', [{ role: 'user', content: 'ابدأ' }], [null, { role: 'user', content: 'ابدأ' }], [{ role: 'assistant' }, { role: 'user', content: 'ابدأ' }]]) assert.equal(OM.allowedMedia('ابدأ', false, bad), false);
  // وطلب الرسم الصريح كما كان، بلا حاجة لسياق
  assert.equal(OM.allowedMedia('ارسم صورة قطّة', false, undefined), true);
  assert.equal(OM.allowedMedia('سوّها 3D', true, []), true);
  // نصّ طويل جدًّا لا يعلّق الفحص (تعبير خطّيّ على آخر النصّ)
  const t0 = Date.now(); OM.offeredMedia('أعدّل '.repeat(60000) + 'الكود'); OM.offeredMedia('generate '.repeat(60000)); assert.ok(Date.now() - t0 < 400, 'خطّيّ: ' + (Date.now() - t0) + 'ms');
  // الرفض يدلّ النموذج على السؤال الذي يفتح: يذكر الرسم وينتهي بسؤال، وجوابه «ابدأ/نعم»
  assert.ok(OM.REFUSAL.includes('«أرسم الصورة الآن؟»') && OM.offeredMedia('أرسم الصورة الآن؟') && /«ابدأ» أو «نعم»/.test(OM.REFUSAL));
});

test('٨. المحادثة والوكيل: «ابدأ» بعد الاتّفاق تُنفَّذ في المتصفّح، وعلى شغل كود تُرفض كما كانت — والحارس واحد في كلّ المواضع', async () => {
  let r = await run('ابدأ', [() => R.call('generate_image', { prompt: 'Completely redesign the attached image into the new agreed concept' }), () => R.text('رسمت.')], H(CONCEPT));
  assert.ok(r.events.some((e) => e.clientTool && e.clientTool.name === 'generate_image'), 'لقطة المالك: تُرسم');
  assert.ok(!outputs(r.calls[1]).some((o) => o.startsWith('✗ لم يُنفَّذ')), JSON.stringify(outputs(r.calls[1])));
  assert.ok(r.events.some((e) => e.k === 'stGenImage'), 'ومربّع «يرسم صورة…» يظهر');
  r = await run('ابدأ', [() => R.call('edit_image', { prompt: 'redesign' }), () => R.text('عدّلت.')], H(SHOT));
  assert.ok(r.events.some((e) => e.clientTool && e.clientTool.name === 'edit_image'), 'وبعد ردّ اللقطة: التعديل يُنفَّذ');
  r = await run('نعم', [() => R.call('generate_image', { prompt: 'x' }), () => R.text('رسمت.')], H('أرسم الصورة الآن؟'));
  assert.ok(r.events.some((e) => e.clientTool && e.clientTool.name === 'generate_image'), 'جواب سؤال الرفض');
  r = await run('ابدأ', [() => R.call('generate_image', { prompt: 'test save' }), () => R.text('ما رسمت.')], H('أصلّح حفظ الصور في المستودع. أبدأ؟', 'ليش ما انحفظت الصور'));
  assert.ok(!r.events.some((e) => e.clientTool), 'موافقة على كود: لا رسم للتشخيص');
  assert.ok(outputs(r.calls[1]).some((o) => o.startsWith('✗ لم يُنفَّذ: المالك لم يطلب رسمًا')));
  assert.ok(!r.events.some((e) => e.k === 'stGenImage'), 'ولا مربّع رسم لما سيُرفض');
  const C = read('api/_lib/chat.js'), A = read('api/_lib/agent.js');
  assert.ok(C.includes("const __mediaAsked = require('./owner-media.js').allowedMedia(lastUserText, lastUserHasImage, messages);"));
  assert.equal(C.split('__mediaAsked').length - 1, 6, 'تعريف + ثلاثة أسطر حالة + الحارس + الحمل');
  assert.ok(!/askedMedia\(/.test(C) && !/askedMedia\(/.test(A), 'لا موضع يفحص الرسالة الأخيرة وحدها');
  assert.ok(A.includes("allowedMedia(living.lastUserText(messages), false, messages)"));
});

test('٩. عنوان الأداة: رسمة مرفوضة لا تُعنون «رسمتُ صورة ✅» (نصّ الرفض نفسه يذكر الرمز __IMG_N__ مثالًا)، والحمل يحمل خطّة رسم وافق عليها', () => {
  const TL = chat.__vread.trailLine;
  for (const [n, bad] of [['generate_image', OM.REFUSAL], ['edit_image', OM.REFUSAL], ['generate_image', OM.CAP_REFUSAL], ['generate_image', '✗ فشل الرسم — جرّب __IMG_1__']]) {
    const l = TL(n, { prompt: 'x' }, bad);
    assert.ok(l.k === 'trImgFail' && !l.text.includes('✅'), n + ': ' + l.text);
  }
  assert.deepEqual([TL('generate_image', {}, '✅ رُسمت الصورة (engine: test). ضع هذا الرمز حرفيًّا في src: __IMG_1__').k, TL('edit_image', {}, '✅ عُدّلت: __IMG_2__').k], ['trImgOk', 'trImgOk']);
  const Cy = require(rp('api/_lib/owner-carry.js'));
  const PLAN = 'سأرسم الصورة الآن بالفكرة المتّفق عليها.';
  assert.equal(Cy.stalledPlan(PLAN, { usedTools: true, ownerText: 'ابدأ', prevOwnerText: 'عدّل الصورة', mediaOk: true }), true, 'خطّة رسم موافَق عليها تُحمَل');
  assert.equal(Cy.stalledPlan(PLAN, { usedTools: true, ownerText: 'ابدأ', prevOwnerText: 'عدّل الصورة' }), false, 'وبلا موافقة لا');
  assert.equal(Cy.stalledPlan(PLAN, { usedTools: true, ownerText: 'ليش؟', prevOwnerText: 'عدّل الصورة', mediaOk: true }), false, 'والسؤال لا يُحمَل ولو وافق');
  assert.ok(read('api/_lib/chat.js').includes('ownerText: lastUserText, prevOwnerText: __prevOwner, mediaOk: __mediaAsked })'));
});
