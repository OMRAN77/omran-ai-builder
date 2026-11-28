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
   التطبيق «ما فهمت "ابدأ" كإذن. اكتب "ارسم الآن…"» — «صلح»). الإذن بغير طلب صريح طريقان يقرآن ردّ التطبيق السابق مباشرةً: (١) سؤال رسم في آخر
   الردّ، (٢) خيط طلب: المالك طلب الوسيط والتطبيق سأل عنه. المراجعة المستقلّة على الصيغة الأولى (فعل رسم في أيّ مكان من الردّ) أعادت فتح
   الثغرتين: موافقة على شغل كود يذكر الصور، و«ما راح أرسم»، وتلخيص يقتبس طلبًا قديمًا، وتسليم سابق — أمثلتها هنا في NOT_OFFER. */
const CONCEPT = 'الفكرة المتّفق عليها: «الخيال يصير واقع» — جوال واقف في الوسط على طاولة، وتطلع من شاشته عوالم مصغّرة 3D (مدينة، غابة، بحر).';
const SHOT = 'ما تولّدت الصورة؛ أداة التعديل رفضت التشغيل وما فهمت «ابدأ» كإذن. اكتب «ارسم الآن فكرة الجوال والعوالم المصغّرة 3D» عشان يمرّ الطلب.';
const ASKED = 'عدّل الصورة وخلها بفكرة جديدة', IDEA = 'ابي فكرة الجوال والعوالم المصغرة';
const conv = (...turns) => turns.map((t, i) => ({ role: i % 2 ? 'assistant' : 'user', content: t }));
const ok = (...turns) => OM.allowedMedia(turns[turns.length - 1], false, conv(...turns));

test('٧. goAhead: كلمة بدء / قبول / تسليم — كلمات المالك من هذا السجلّ، وما يلصقه العميل، وما ليس موافقة', () => {
  const kinds = {
    start: ['ابدأ', 'ابدا', 'إبدأ', 'أبدأ', 'ابدء', 'ابدئ', 'ابداا', 'ابدأ.', 'ايه، ابدأ', 'اي ابدأ', 'يلا ابدأ', 'تمام ابدأ', 'طيب ابدأ', 'خلاص ابدأ', 'حلو ابدأ', 'عجبتني ابدأ', 'الفكرة حلوة سوها', 'ابدأ وحطها في التطبيق', 'ابدأ لكلّ الكلام', 'ابدأ الحين', 'ابدا يا بطل',
      'يلا', 'يلاا', 'يللا', 'نفّذ', 'نفذ', 'نفّذ الآن', 'كمّل', 'كمل', 'سو', 'سوي', 'سوّها', 'سوها', 'سوّه', 'سوّيه', 'إيه سوّه', 'نعم سوها وضيفهم في الترندات', 'اعتمد', 'توكل', 'توكل على الله', 'امش', 'هيا', 'انطلق', 'هاتها', 'ابيها', 'طلّعها', 'اوكي يلا',
      'go', 'Go ahead', 'start', 'do it', 'do it now', 'yes go ahead', 'yes please go', "let's go", 'lets do it', '🔥 ابدأ',
      'ابدأ بس خل الجوال في النص والعوالم تطلع من الشاشة بشكل واضح', 'ابدأ بدون كتابة في الصورة', 'ابدأ بس بدون نص على الصورة', 'ابدأ ولا تحط كتابة', 'ابدأ، ما ابي كتابة', 'ابدأ يا خوي لا تتأخر', 'ابدأ وخلها بدون خلفية',
      'ابدأ\n\n[مرفقات: a.png]', 'ابدأ\n\n[مرفقات: a.png]\n\n[ملاحظة للنموذج: صورة الذاكرة مرفقة]', 'فكّر بعمق خطوة بخطوة، وحلّل الاحتمالات قبل أن تجيب.\n\nابدأ', 'Think deeply, step by step, before answering.\n\nstart',
      'اشرح لي كمعلّم صبور: خطوات مرقّمة، أمثلة بسيطة، ثمّ سؤال يختبر فهمي.\n\nابدأ', 'ابدأ‏', '﻿ابدأ', 'ابـدأ', 'ابْدَأ', '«ابدأ»'],
    yes: ['نعم', 'نَعَم', 'ايه', 'إيه', 'اي', 'اي نعم', 'اي والله', 'ايوه', 'ايوة', 'أكيد', 'موافق', 'معتمد', 'Yes', 'yep', 'sure', 'approved', 'الأولى', 'الثانية', 'الفكرة الثانية', 'رقم ٢', '2', 'كلهم', 'الثانية يلا', 'yes the first one', 'فكّر بعمق خطوة بخطوة، وحلّل الاحتمالات قبل أن تجيب.\n\nنعم'],
    ack: ['تمام', 'تماام', 'تمام 👍', 'اوكي', 'اوكيه', 'ماشي', 'زين', 'طيب', 'تم', 'ok', 'OK', 'okay', '👍', '👍🏻', '👌', 'sounds good'],
    '': ['', '   ', 'ابدأ؟', 'ممكن تبدأ؟', 'ليش ما بدأت', 'لا تبدأ', 'لا', 'وقف', 'أبدًا', 'البداية غلط', 'بدأت تتعبني', 'okra', 'goal', 'نعمان', 'تمامًا مثل ما قلت لك قبل شوي عن موضوع ثاني بعيد كلّ البعد عن هذا',
      'شو المشكلة', 'جرّب', 'ارفع الصور', 'صلّح الزر', 'سوق الأسهم', 'ابيض', 'ابدأ ' + 'و'.repeat(90),
      // نفي الرسم بعد كلمة البدء — ومنه «الرسم/الفيديو/التوليد» بأل التعريف (كانت تفوت)
      'ابدأ بس لا ترسم', 'ابدأ بدون صور', 'ابدأ بدون الرسم', 'ابدأ بدون الفيديو', 'ابدأ بس بلا توليد', 'ابدأ بس وقف الرسم', 'تمام بس وقف الرسم', 'تمام بس بدون رسم', 'ok but no images', 'ابدأ بس لا تغيّر الصورة الأساسية كثير',
      // تحويل إلى الكود، تأجيل، سؤال بلا علامة، شكر، «يكفي»
      'ابدأ بالكود مو بالصورة', 'ابدأ بالكود', 'ابدأ بالكود والرسم بعدين', 'كمّل الكود وخلّ الصور', 'سوّها بالكود', 'سوها في طلب سحب', 'ابدأ في التصليح', 'ابدأ بزر الحفظ', 'نفّذ التعديل على الزر', 'begin with the fix', 'proceed with the PR only',
      'ابدأ بس مو الحين', 'ابدأ بكرة', 'تمام بعدين', 'نعم بس مو الحين', 'زين وبعدين', 'do it later', 'yes but later', 'ok wait', 'ok stop', 'ok cancel', 'استنى', 'go back', 'start over', 'go away',
      'تمام لا', 'أكيد لا', 'ايه لا مو كذا', 'نعم بس كم يكلف', 'تمام وش تقصد', 'نعم شنو', 'يلا متى تبدأ', 'تمام شكرا', 'تمام يعطيك العافية', 'ok thanks', 'يلا باي', 'يلا مع السلامة', 'كمّل كلامك', 'كمّل الشرح',
      'تمام خلاص', 'زين خلاص', 'خلاص', 'حلو', 'ممتاز', 'عجبتني'],
  };
  for (const k of Object.keys(kinds)) for (const t of kinds[k]) assert.equal(OM.goAhead(t), k, JSON.stringify(t) + ' ← «' + k + '»');
  // جواب قصير على سؤال التطبيق، وملاحظة على الفكرة وسط النقاش
  for (const t of ['مربعة', 'ذهبي', '١٠ ثواني', 'خلها مثل ما هي', 'مربعة يلا', 'طولية 9:16', 'نفس الألوان']) assert.equal(OM.shortAnswer(t), true, 'جواب: ' + t);
  for (const t of ['', 'لا', 'لا شكراً', 'شكرا', 'خلاص', 'استنى', 'في الكود', 'في المستودع', 'ارفعها', 'ليش؟', 'كم يكلف', 'وقف', 'بدون صور', 'ج'.repeat(61)]) assert.equal(OM.shortAnswer(t), false, 'ليس جوابًا: ' + t);
  for (const t of [IDEA, 'خل الجوال واقف في النص والعوالم تطلع من الشاشة بألوان قوية وخلفية سوداء', 'لا، خلّ الجوال في النص']) assert.equal(OM.refines(t), true, 'ملاحظة: ' + t);
  for (const t of ['ليش ما انحفظت الصور', 'لا ترسم، صلّح الحفظ', 'عدّل الكود', 'ارفعها للمستودع', 'تمام بعدين', 'وش رايك؟', 'ملاحظة '.repeat(50)]) assert.equal(OM.refines(t), false, 'ليست ملاحظة: ' + t);
});

// ردود ليست عرض رسم: كانت كلّها (إلّا ما عُلّم) تفتح الحارس في الصيغة الأولى — من مجموعتَي المراجعين
const NOT_OFFER = [
  'تمام.', '', 'رسمتُ الصورة ورفعتها ✅', 'أصلّح حفظ الصور في المستودع. أبدأ؟', 'سأعدّل الكود عشان الصور تنحفظ. أبدأ؟', 'أغيّر مسار الصور في المستودع وأرفع طلب سحب. أبدأ؟', 'رسم الصور في الصفحة ما يطلع بسبب CSS — أصلّحه؟',
  'أعدّل الزرّ في الإعدادات، أبدأ؟', 'أحذف الصور المكرّرة من الصفحة؟', 'أعدّل ملف الصور في المستودع؟', 'أرفع الصور للمستودع الآن؟', 'أعدّل تصميم الواجهة والأزرار، أبدأ؟',
  // شغل كود/واجهة يذكر الوسائط
  'المشكلة في كود توليد الصور: المهلة ٣٠ ثانية والمحرّك يحتاج أكثر. أرفع المهلة لـ٩٠ وأضيف إعادة محاولة. أبدأ؟', 'تمام، بغيّر خلفية الصفحة للأسود وأخلّي النص أبيض. أبدأ؟', 'أعدّل الشعار في الهيدر: أصغّره ٢٠٪ وأحطّه يمين. أبدأ؟',
  'الصور في الصفحة ما تطلع لأنّ المسار غلط. أعدّل الصور في index.html وأخلّيها تقرأ من assets/. أبدأ؟', 'أضيف سكربت تحويل الصور إلى WebP قبل الرفع عشان الحجم يصغر. أبدأ؟', 'أصلّح دالة الرسم في الكانفس عشان الخط ما ينقطع مع اللمس. أبدأ؟',
  'أضيف الرسم البياني للمبيعات في لوحة التحكّم بمكتبة Chart.js. أبدأ؟', 'أرسم لك الجدول بـHTML وCSS وأحطّه في الصفحة. أبدأ؟', 'أضيف زر «تعديل الصورة» تحت كلّ نتيجة في الاستوديو ومعه ترجمته. أبدأ؟',
  'حدّ الأربع رسمات في الردّ موجود في chat.js — أرفعه لستّ وأعدّل الاختبار. أبدأ؟', 'أعدّل مقطع الكود اللي يحسب المجموع. أبدأ؟', 'أولّد لك ملفّ PDF للتقرير من البيانات. أبدأ؟', 'أبدأ بتوليد الحزمة (npm run bundle) ثمّ أشغّل الاختبارات؟',
  'سأقوم بتعديل الصورة الرئيسية في ملف index.html لتصبح متجاوبة. هل أبدأ؟', 'أصلّح توليد الصور في التطبيق. أبدأ؟', 'زرّ توليد الصورة ما يستجيب — أصلّحه؟', 'أغيّر الخلفية للون أغمق في الوضع الليلي؟',
  'أغيّر الصورة اللي في رأس الصفحة بصورة ثانية من المجلّد؟', 'أعدّل الصورة في الهيدر عشان ما تنقصّ على الجوال؟', 'أحوّل الصور القديمة كلها لـWebP بسكربت. أبدأ؟', 'أعدّل الصورة الرمزية للمستخدم عشان تطلع دائرية. أبدأ؟',
  'أربط زر «أنشئ فيديو» بالمخرج الجديد. أبدأ؟', 'ميزة إنشاء الفيديو ترجع 504 من الخادم؛ بعدّل المهلة في api/video.js وأضيف اختبار. أبدأ؟', 'أجرّب أرسم صورة عشان أتأكّد إن الحفظ يشتغل؟', 'أرتّب الصور في المعرض بالأحدث أول. أبدأ؟',
  // «لن أرسم»، ترديد الرفض، تلخيص يقتبس طلبًا قديمًا
  'ما راح أرسم شي جديد — بس أصلّح الحفظ وأرفع الرسمة السابقة برمزها. أبدأ؟', 'لا أحتاج أرسم من جديد؛ السبب واضح من نتيجة الأداة. أعدّل ensureSaved وأضيف اختبار. أبدأ؟', 'لن أرسم أيّ صورة في هذا الدور؛ سأكتفي بتعديل الكود ورفع الطلب. أبدأ؟',
  'الخادم رفض generate_image لأنّك ما طلبت رسم — وهذا صحيح. أكمل تعديل الكود وأرفع الطلب. أبدأ؟', 'الأداة رُفضت: «المالك لم يطلب رسمًا ولا تعديل صورة ولا فيديو في رسالته الأخيرة». ما عليه — أكمل إصلاح الحفظ بالكود. أبدأ؟',
  'ملخّص الوضع:\n\n١. أمس طلبت «ارسم صور الإضاءة» ورسمنا أربع.\n٢. اليوم المشكلة غير: الصفحة ما تعرضها.\n٣. السبب في CSS.\n\nأبدأ؟', 'تقصد بـ«ارسم» الزر اللي في الاستوديو ولا أمر الرسم في المحادثة؟ أصلّح الزر أوّل. أبدأ؟',
  'ما رسمت شي: الخادم يمنع الرسم إلّا بطلبك. أكمل الحين شغل الكود وبس.', 'ما أرسم الصورة الآن؟', 'لن أرسم الصورة.',
  // تسليم انتهى، وذكر عابر في ردّ طويل
  'عدّلتُ الصورة حسب الفكرة ✅\n\n__IMG_1__', 'سوّيت الصورة ✅ (engine: nano-pro)\n\n__IMG_1__', 'صمّمت الشعار بالأزرق والذهبي ✅\n\n__IMG_2__', 'عدّلت الصورة في الهيدر ورفعت الطلب #1310 ✅ الباقي: الفوتر والقائمة.',
  'تمّ تعديل الصورة ورفعها ✅ هل تريد شيئًا آخر في الكود؟', 'تمّ تحويل الصورة إلى أسلوب 3D ✅ شو رايك؟', 'الصورة جاهزة ومرفوعة. أنفّذ باقي التعديلات؟',
  'النتيجة: الاختبارات كلّها تمرّ (755/755).\n\nملاحظة جانبيّة: في الاستوديو زر «إنشاء فيديو» يتأخّر ثانيتين، ما لمسته لأنّه خارج المهمّة.\n\nأفتح طلب السحب الحين؟',
  'أرسم الصورة الآن؟ ' + 'ثمّ نكمل شغل الكود على الصفحة ونرفع الطلب. '.repeat(20) + 'أبدأ بالكود؟',
  // إنجليزيّ، وفقاعات التطبيق، ورسالة كود المشروع
  'I will fix the image upload code. Start?', "I'll make the image upload work, ok?", "I'll fix the CSS so the page can render the images correctly. Start?", "I'll make the logo smaller and move it to the right in the header. OK?", 'I can generate the report as a PDF from the data. Want me to generate it?',
  "I'll render it server-side instead of in the browser to fix the flicker. Proceed?", "I'll edit the image gallery component so thumbnails lazy-load. Start?", 'The canvas does not redraw on resize. I will make it redraw it on every resize event. Start?',
  '⚠️ تعذّر الاتصال بالخادم. حاول مرة أخرى.', '⏱️ انتهت مهلة الردّ.', 'تم إيقاف إنشاء الصورة.', 'تعذّر تصميم الإعلان، حاول مجدداً.', '```html\n<button id="d">ارسم</button><button>تعديل الصورة</button>\n```',
];
// عروض رسم: [الردّ، النوع] — q ينتهي بسؤال · i دعوة («قل لي وأرسمها») · s عرض بلا سؤال
const OFFER = [
  ['أرسم الصورة الآن؟', 'q'], ['أعدّل الصورة الآن؟', 'q'], ['أسوّي الفيديو الآن؟', 'q'], ['أرسم الصورة الحين؟', 'q'], ['أرسمها الحين؟', 'q'], [CONCEPT + ' أعدّل الصورة على هذي الفكرة؟', 'q'], [CONCEPT + ' أرسمها لك؟ 🎨', 'q'],
  ['سأرسم صورة الغلاف بهذا الوصف. أبدأ؟', 'q'], ['تبيني أرسمها لك؟', 'q'], ['بسوّي لك صورة جديدة بنفس الأسلوب، أبدأ؟', 'q'], ['خلّني أرسم نسخة ثانية؟', 'q'], ['أعتمد الوصف وأرسم؟', 'q'], ['إذا تمام عندك فأرسمها الحين؟', 'q'],
  ['أثبّت الوصف وبرسمها على طول؟', 'q'], ['أحوّل الصورة لأسلوب 3D؟', 'q'], ['أغيّر الصورة للفكرة الجديدة؟', 'q'], ['أنشئ الفيديو من هذا النصّ؟', 'q'], ['تصميم الشعار جاهز كفكرة، أرسمه؟', 'q'], ['**أرسم الصورة الآن؟**', 'q'],
  ['Shall I generate the image now?', 'q'], ["I'll redesign the image with the phone in the center. Go?", 'q'], ['Want me to draw it?', 'q'],
  ['قل لي وأرسمها لك.', 'i'], ['اكتب «ابدأ» وأرسم الصورة.', 'i'], ['اكتب «ابدأ» وأولّدها.', 'i'], ['جاهز أولّد الصورة متى ما قلت.', 'i'], ['إذا موافق على الوصف أرسمها الحين.', 'i'], ['رسمتُ الصورة ✅ وإذا تبي أرسم نسخة ثانية قل لي.', 'i'],
  ['أرسم الصورة الآن', 's'], [SHOT, 's'],
];

test('٨. ردّ التطبيق: سؤال الرسم في آخره وحده عرضٌ — والخيط: المالك طلب الوسيط والتطبيق سأل عنه', () => {
  for (const a of NOT_OFFER) assert.equal(OM.offerKind(a), '', 'ليس عرضًا: ' + JSON.stringify(a.slice(-90)));
  for (const [a, k] of OFFER) assert.equal(OM.offerKind(a), k, 'عرض «' + k + '»: ' + JSON.stringify(a.slice(-70)));
  assert.equal(OM.offeredMedia('أرسم الصورة الآن؟'), true);
  // (١) سؤال رسم + موافقة: البدء يكفي دائمًا، القبول يحتاج سؤالًا أو دعوة، التسليم («تمام») يحتاج سؤالًا
  const m = (go) => ['q', 'i', 's'].map((k) => ok('شف الموضوع', OFFER.find((o) => o[1] === k)[0], go));
  assert.deepEqual([m('ابدأ'), m('نعم'), m('تمام'), m('ابدأ بدون الرسم'), m('مربعة')], [[true, true, true], [true, true, false], [true, false, false], [false, false, false], [false, false, false]]);
  assert.equal(ok('شف الموضوع', SHOT, 'ابدأ'), true, 'بعد ردّ اللقطة نفسه «ابدأ» ثانية تمرّ');
  for (const a of NOT_OFFER) for (const go of ['ابدأ', 'يلا', 'كمّل', 'نعم', 'تمام', 'ok']) assert.equal(ok('شف الموضوع', a, go), false, go + ' بعد: ' + JSON.stringify(a.slice(-70)));
  // (٢) خيط الطلب — لقطة المالك كما يكتبها نموذج لا يذكر الرسم في سؤاله: «…أبدأ؟»، «أنفّذها؟»، «جاهز؟»
  for (const end of [' أبدأ؟', ' أنفّذها؟', ' أعدّلها على هذي الفكرة؟', ' أسوّيها لك؟', ' أمشي على هالفكرة؟', ' جاهز؟', ' موافق؟', ' هل أبدأ التنفيذ؟', ' Shall I proceed?', ' جاهز أبدأ متى ما قلت.', ' اكتب «ابدأ» وأعدّلها.']) {
    assert.equal(ok(ASKED, CONCEPT + end, 'ابدأ'), true, 'طلب ثمّ فكرة' + end);
    assert.equal(ok('شف الموضوع', CONCEPT + end, 'ابدأ'), false, 'بلا طلب من المالك ولا فعل رسم في السؤال: يبقى مغلقًا' + end);
  }
  assert.equal(ok(ASKED, 'عندي ثلاث أفكار: جوال واقف، باب مفتوح، يد تمسك الكون. أيّهم تبي؟', IDEA, CONCEPT + ' أبدأ؟', 'ابدأ'), true, 'نقاش من جولتين');
  assert.equal(ok(ASKED, 'أيّ أسلوب؟', '3D', 'أيّ مقاس؟', 'طولي', CONCEPT + ' أبدأ؟', 'ابدأ'), true, 'ثلاث جولات');
  assert.equal(ok(ASKED, 'أيّ أسلوب؟', '3D', 'أيّ مقاس؟', 'طولي', 'أيّ لون؟', 'ذهبي', CONCEPT + ' أبدأ؟', 'ابدأ'), false, 'أبعد من ثلاث جولات: الطلب قديم');
  for (const [u, a, ans] of [['ابي صورة للجوال والعوالم المصغرة', 'تبيها مربّعة ولا طولية؟', 'مربعة'], ['ارسم لي شعار للقناة', 'أيّ لون تفضّل: ذهبي ولا فضّي؟', 'ذهبي'], ['سو لي فيديو عن مطعمي', 'كم ثانية تبيه؟', '١٠ ثواني'],
    ['ارسم لي صورة للغلاف', 'عندي فكرتين: ١) جوال واقف ٢) جوال طاير. أيّهم تبي؟', 'الأولى'], ['عدّل الصورة وخلّ الجوال في النص', 'أخلّي الخلفية مثل ما هي ولا أغيّرها بعد؟', 'خلها مثل ما هي']]) assert.equal(ok(u, a, ans), true, 'جواب سؤال التطبيق: ' + ans);
  // الخيط ينقطع: لا سؤال، تسليم، شغل كود أو فعل آخر في الردّ، جواب يرفض أو يحوّل، طلب المالك ليس وسيطًا
  const cut = [['ارسم صور الإضاءة', 'تمام.', 'ابدأ'], ['ارسم صور الإضاءة', 'تمام.', 'كمّل'], ['ارسم صور الديكور وارفعها', 'رسمت الصور الأربع ✅ أرفعها للمستودع؟', 'نعم'], ['ارسم صور الديكور وارفعها', 'الصور ما انحفظت. أصلّح الحفظ؟', 'نعم'],
    [ASKED, 'عدّلتُ الصورة حسب الفكرة ✅\n\n__IMG_1__', 'كمّل'], [ASKED, 'تمّ تحويل الصورة إلى أسلوب 3D ✅ شو رايك؟', 'حلو'], [ASKED, 'هذي الصورة (صورة سابقة) شو رايك؟', 'تمام'], [ASKED, 'أغيّر مكان الشعار لليمين وأصغّره شوي. أنفّذ؟', 'ابدأ'],
    [ASKED, 'أضيف علامة مائية على الصور المنزّلة. أبدأ؟', 'ابدأ'], [ASKED, 'أكتب لك وصف وهاشتاقات؟', 'نعم'], [ASKED, 'تبي أغيّرها في الكود ولا أعدّل الصورة نفسها؟', 'في الكود'], [ASKED, 'الرسم يحتاج مفتاح، وين أحصّله؟', 'في الخزنة'],
    [ASKED, CONCEPT + ' أبدأ؟', 'لا'], [ASKED, CONCEPT + ' أبدأ؟', 'استنى'], [ASKED, CONCEPT + ' أبدأ؟', 'ابدأ بالكود'], [ASKED, CONCEPT + ' أبدأ؟', 'ليش؟'], ['ليش ما انحفظت الصور', 'ما راح أرسم شي جديد — بس أصلّح الحفظ. أبدأ؟', 'ابدأ'],
    [ASKED, 'أيّ أسلوب؟', 'لا خلاص، صلّح حفظ الصور في المستودع', 'تمام، أبدأ؟', 'ابدأ'], [ASKED, 'أيّ أسلوب؟', 'ليش ما انحفظت؟', 'ما أدري. أبدأ؟', 'ابدأ']];
  for (const c of cut) assert.equal(ok(...c), false, 'خيط مقطوع: ' + JSON.stringify(c.slice(-2)));
  // «ابدأ» أُعيدت بعد فقاعة فشل (مهلة/شبكة/إيقاف) تُقرأ كالأولى؛ وفقاعة بعد رفض لا تفتح
  for (const b of ['⚠️ تعذّر الاتصال بالخادم. حاول مرة أخرى.', '⏱️ انتهت مهلة الردّ.', 'تم إيقاف الرد']) assert.equal(ok(ASKED, CONCEPT + ' أبدأ؟', 'ابدأ', b, 'ابدأ'), true, 'إعادة بعد: ' + b);
  assert.equal(ok(ASKED, CONCEPT + ' أبدأ؟', 'لا، صلّح الزر', '⚠️ تعذّر الاتصال بالخادم.', 'ابدأ'), false);
  assert.equal(ok(ASKED, CONCEPT + ' أبدأ؟', 'ابدأ', '⚠️ تعذّر الاتصال بالخادم.', 'كمّل'), false, 'ليست الرسالة نفسها');
  // شكل المحادثة: كتل نصّ، بادئة وضع التفكير، رسالة كود المشروع، ونصّ ليس نصّ الرسالة الأخيرة (الوكيل)
  assert.equal(OM.allowedMedia('ابدأ', false, [{ role: 'user', content: 'x' }, { role: 'assistant', content: [{ type: 'text', text: 'الفكرة جاهزة.' }, { type: 'text', text: 'أرسم الصورة الآن؟' }] }, { role: 'user', content: [{ type: 'text', text: 'ابدأ' }] }]), true);
  assert.equal(OM.allowedMedia('ابدأ', false, [{ role: 'user', content: [{ type: 'image' }, { type: 'text', text: 'سوّها 3D' }] }, { role: 'assistant', content: CONCEPT + ' أبدأ؟' }, { role: 'user', content: 'ابدأ' }]), true, 'طلب تعديل المرفق ثمّ «ابدأ»');
  const TH = 'فكّر بعمق خطوة بخطوة، وحلّل الاحتمالات قبل أن تجيب.\n\nابدأ';
  assert.equal(OM.allowedMedia(TH, false, conv(ASKED, CONCEPT + ' أبدأ؟', TH)), true, 'وضع التفكير');
  assert.equal(OM.allowedMedia('ابدأ', false, [{ role: 'assistant', content: '```html\n<button>ارسم</button>\n```' }, { role: 'user', content: 'ابدأ' }]), false, 'كود المشروع ليس ردًّا');
  assert.equal(OM.allowedMedia('ابدأ', false, [{ role: 'user', content: 'ابدأ' }, { role: 'assistant', content: 'أرسم الصورة الآن؟' }, { role: 'user', content: [{ type: 'text', text: 'لا، وقف. صلّح الكود' }] }]), false, 'النصّ المفحوص ليس الرسالة الأخيرة');
  assert.equal(OM.allowedMedia('ابدأ', false, [{ role: 'user', content: 'أرسم الصورة الآن؟' }, { role: 'user', content: 'ابدأ' }]), false, 'كلام المالك ليس عرضًا من التطبيق');
  assert.equal(OM.allowedMedia('ابدأ', false, [{ role: 'assistant', content: 'أرسم الصورة الآن؟' }, { role: 'user', content: 'لا، خلّنا في الكود' }, { role: 'assistant', content: 'تمام، أعدّل الزرّ. أبدأ؟' }, { role: 'user', content: 'ابدأ' }]), false, 'عرض أقدم');
  for (const bad of [undefined, null, [], 'x', [{ role: 'user', content: 'ابدأ' }], [null, { role: 'user', content: 'ابدأ' }], [{ role: 'assistant' }, { role: 'user', content: 'ابدأ' }]]) assert.equal(OM.allowedMedia('ابدأ', false, bad), false);
  assert.equal(OM.allowedMedia('ارسم صورة قطّة', false, undefined), true, 'الطلب الصريح كما كان، بلا سياق');
  assert.equal(OM.allowedMedia('سوّها 3D', true, []), true);
  // خطّيّ على أيّ طول (يُقرأ آخر ٧٠٠ حرف)
  const t0 = Date.now(); for (const big of ['أعدّل '.repeat(60000) + 'الكود', 'generate '.repeat(60000), 'ما '.repeat(80000) + 'أرسم الصورة الآن؟', '؟'.repeat(200000)]) { OM.offerKind(big); OM.pendingAsk(big); OM.goAhead(big); } assert.ok(Date.now() - t0 < 600, 'خطّيّ: ' + (Date.now() - t0) + 'ms');
  // الرفض يملي السؤال الذي يمرّ جوابه، ولا يطلب إعادة كتابة الطلب
  for (const q of ['«أرسم الصورة الآن؟»', '«أعدّل الصورة الآن؟»', '«أسوّي الفيديو الآن؟»']) { assert.ok(OM.REFUSAL.includes(q), q); assert.equal(OM.offerKind(q.slice(1, -1)), 'q'); }
  assert.ok(/بهذا السطر حرفيًّا/.test(OM.REFUSAL) && /«ابدأ» أو «نعم»/.test(OM.REFUSAL) && OM.REFUSAL.includes('لا تطلب منه أن يعيد كتابة طلبه'));
  assert.ok(require(rp('api/_lib/github-edit.js')).WORK_NOTE.includes('اختم ردّك بسطر السؤال نفسه: «أرسم الصورة الآن؟» أو «أعدّل الصورة الآن؟» أو «أسوّي الفيديو الآن؟»'));
});

test('٩. المحادثة (chat.js الحقيقيّ): لقطة المالك تُرسم، وحالات الصرف بلا إذن تُرفض بلا نداء للمتصفّح', async () => {
  const ran = (r) => r.events.filter((e) => e.clientTool).map((e) => e.clientTool.name);
  const refused = (r) => outputs(r.calls[1]).filter((o) => o.startsWith('✗ لم يُنفَّذ: المالك لم يطلب رسمًا')).length;
  const draw = (n) => [() => R.call(n, { prompt: 'Completely redesign the attached image into the new agreed concept' }), () => R.text('تمّ.')];
  // لقطة المالك: طلب تعديل الصورة، اتّفاق على الفكرة، «ابدأ»
  let r = await run('ابدأ', draw('generate_image'), conv(ASKED, CONCEPT + ' أبدأ؟'));
  assert.deepEqual([ran(r), refused(r), r.events.some((e) => e.k === 'stGenImage')], [['generate_image'], 0, true], 'تُرسم ومربّع «يرسم صورة…» يظهر');
  assert.ok(JSON.stringify(r.calls[0]).includes('موافقة المالك — هذا الدور'), 'والنموذج يُخبَر أنّها موافقة (قاعدة الصور العامّة تقول «الرسالة الحاليّة فقط»)');
  r = await run('ابدأ', draw('edit_image'), conv(ASKED, 'عندي ثلاث أفكار. أيّهم تبي؟', IDEA, CONCEPT + ' أنفّذها؟'));
  assert.deepEqual([ran(r), refused(r), r.events.some((e) => e.k === 'stGenImage')], [['edit_image'], 0, true], 'نقاش من جولتين + تعديل');
  r = await run('نعم', draw('generate_video'), conv('شف الموضوع', 'أسوّي الفيديو الآن؟'));
  assert.deepEqual([ran(r), refused(r), r.events.some((e) => e.k === 'stGenVideo')], [['generate_video'], 0, true], 'سؤال الرفض وجوابه «نعم» — فيديو');
  r = await run('ابدأ', draw('edit_image'), conv('شف', SHOT));
  assert.deepEqual([ran(r), refused(r)], [['edit_image'], 0], 'بعد ردّ اللقطة نفسه');
  r = await run('فكّر بعمق خطوة بخطوة، وحلّل الاحتمالات قبل أن تجيب.\n\nابدأ', draw('generate_image'), conv(ASKED, CONCEPT + ' أبدأ؟'));
  assert.deepEqual([ran(r), refused(r)], [['generate_image'], 0], 'وضع التفكير مشغَّل');
  r = await run('ابدأ', draw('generate_image'), conv(ASKED, CONCEPT + ' أبدأ؟', 'ابدأ', '⏱️ انتهت مهلة الردّ.'));
  assert.deepEqual([ran(r), refused(r)], [['generate_image'], 0], 'إعادة «ابدأ» بعد مهلة');
  // بلا إذن: الحادثة الأصليّة (رسم لتشخيص الحفظ)، كود ميزة التوليد، تسليم ثمّ «كمّل»، كود الفيديو، تحويل إلى الكود، إيقاف الرسم
  const no = [['ابدأ', 'generate_image', conv('ليش ما انحفظت الصور', 'ما راح أرسم شي جديد — بس أصلّح الحفظ وأرفع الرسمة السابقة برمزها. أبدأ؟')],
    ['ابدأ', 'generate_image', conv('الصور تتأخر', 'المشكلة في كود توليد الصور: المهلة ٣٠ ثانية والمحرّك يحتاج أكثر. أرفع المهلة لـ٩٠ وأضيف إعادة محاولة. أبدأ؟')],
    ['كمّل', 'edit_image', conv('عدّل الصورة للفكرة', 'عدّلتُ الصورة حسب الفكرة ✅\n\n__IMG_1__')],
    ['كمّل', 'generate_image', conv('شف', 'ملخّص الوضع:\n\n١. أمس طلبت «ارسم صور الإضاءة» ورسمنا أربع.\n٢. اليوم المشكلة غير: الصفحة ما تعرضها.\n\nأبدأ؟')],
    ['ابدأ', 'generate_video', conv('الفيديو يعطي خطأ', 'ميزة إنشاء الفيديو ترجع 504 من الخادم؛ بعدّل المهلة في api/video.js وأضيف اختبار. أبدأ؟')],
    ['ابدأ بالكود مو بالصورة', 'generate_image', conv('شف', 'عندي اقتراحين: ١) أصلّح زر الحفظ في الكود ٢) أرسم صورة الغلاف الجديدة. بأيّهم أبدأ؟')],
    ['تمام بس وقف الرسم', 'generate_image', conv('شف', 'أرسم الصورة الآن؟')], ['كمّل', 'generate_image', conv('ارسم صور الإضاءة', 'تمام.')]];
  for (const [go, tool, hist] of no) {
    r = await run(go, draw(tool), hist);
    assert.deepEqual([ran(r), refused(r), r.events.some((e) => e.k === 'stGenImage' || e.k === 'stGenVideo')], [[], 1, false], go + ' بعد: ' + hist[1].content.slice(0, 50));
    assert.ok(!JSON.stringify(r.calls[0]).includes('موافقة المالك — هذا الدور'), 'ولا تنبيه موافقة');
  }
  r = await run('ارسم صورة إضاءة دافئة', draw('generate_image'));
  assert.ok(ran(r).length === 1 && !JSON.stringify(r.calls[0]).includes('موافقة المالك — هذا الدور'), 'الطلب الصريح بلا تنبيه موافقة');
  // الحارس واحد في كلّ المواضع
  const C = read('api/_lib/chat.js'), A = read('api/_lib/agent.js');
  assert.ok(C.includes("const __mediaAsked = require('./owner-media.js').allowedMedia(lastUserText, lastUserHasImage, messages);"));
  assert.equal(C.split('__mediaAsked').length - 1, 6, 'تعريف + ثلاثة أسطر حالة + الحارس + الحمل');
  assert.ok(!/askedMedia\(/.test(C) && !/askedMedia\(/.test(A), 'لا موضع يفحص الرسالة الأخيرة وحدها');
  assert.ok(A.includes("allowedMedia(living.lastUserText(messages), false, messages)"));
  assert.ok(C.includes(".concat(__ownerReq ? [require('./owner-media.js').goNote(lastUserText, lastUserHasImage, messages)] : [])"));
});

test('١٠. عنوان الأداة: رسمة مرفوضة لا تُعنون «رسمتُ صورة ✅» (نصّ الرفض نفسه يذكر الرمز __IMG_N__ مثالًا)، والحمل يحمل خطّة رسم وافق عليها', () => {
  const TL = chat.__vread.trailLine;
  for (const [n, bad] of [['generate_image', OM.REFUSAL], ['edit_image', OM.REFUSAL], ['generate_image', OM.CAP_REFUSAL], ['generate_image', '✗ فشل الرسم — جرّب __IMG_1__'], ['edit_image', '  ✗ فشل __IMG_2__']]) {
    const l = TL(n, { prompt: 'x' }, bad);
    assert.ok(l.k === 'trImgFail' && !l.text.includes('✅'), n + ': ' + l.text);
  }
  assert.deepEqual([TL('generate_image', {}, '✅ رُسمت الصورة (engine: test). ضع هذا الرمز حرفيًّا في src: __IMG_1__').k, TL('edit_image', {}, '✅ عُدّلت: __IMG_2__').k, TL('generate_image', {}, 'تعذّر').k], ['trImgOk', 'trImgOk', 'trImgFail']);
  const Cy = require(rp('api/_lib/owner-carry.js'));
  const PLAN = 'سأرسم الصورة الآن بالفكرة المتّفق عليها.';
  assert.equal(Cy.stalledPlan(PLAN, { usedTools: false, ownerText: 'ابدأ', prevOwnerText: 'ابي فكرة للصورة', mediaOk: true }), true, 'خطّة رسم موافَق عليها تُحمَل من أوّل خطوة ولو لم يكن في كلام المالك فعل');
  assert.equal(Cy.stalledPlan(PLAN, { usedTools: true, ownerText: 'ابدأ', prevOwnerText: 'عدّل الصورة' }), false, 'وبلا موافقة لا');
  assert.equal(Cy.stalledPlan(PLAN, { usedTools: true, ownerText: 'ابدأ', prevOwnerText: 'عدّل الصورة', mediaOk: 1 }), false, 'القيمة true نفسها');
  assert.equal(Cy.stalledPlan(PLAN, { usedTools: true, ownerText: 'ليش؟', prevOwnerText: 'عدّل الصورة', mediaOk: true }), false, 'والسؤال لا يُحمَل ولو وافق');
  assert.equal(Cy.stalledPlan('سأقرأ الملفّ ثمّ أخبرك.', { usedTools: false, ownerText: 'ابدأ', prevOwnerText: 'x', mediaOk: true }), false, 'خطّة ليست رسمًا لا تُحمَل بالموافقة على الرسم');
  assert.ok(read('api/_lib/chat.js').includes('ownerText: lastUserText, prevOwnerText: __prevOwner, mediaOk: __mediaAsked })'));
  assert.equal(OM.goNote('ابدأ', false, conv('شف', 'أرسم الصورة الآن؟', 'ابدأ')), OM.GO_NOTE);
  assert.equal(OM.goNote('ارسم صورة', false, conv('شف', 'أرسم الصورة الآن؟', 'ارسم صورة')), '');
  assert.equal(OM.goNote('ابدأ', false, conv('شف', 'تمام.', 'ابدأ')), '');
});
