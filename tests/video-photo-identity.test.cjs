// tests/video-photo-identity.test.cjs — v-video-photo-identity (المالك: «الفيديوات عامّة تغيّر الأشكال… مش
// ترندات، في الفيديوات العاديّة — المستخدم غير مستفيد»). فحص شامل مُتحقَّق منه (قراءة كلّ مسار + مدقّق يحاول
// الدحض) وجد أسبابًا في الكود قبل أيّ حدّ للمحرّك: صورة الجوّال الطوليّة تُقصّ من وسطها إلى فيديو عرضيّ
// فيضيع الرأس؛ وضع الدمج لا يرسل الصورة أصلًا؛ تبديل الوضع يمسحها؛ ٧٦٨ بكسل؛ أمر Runway يطلب إعادة تأطير
// ويقصّ لاحقته؛ الاقتصاديّ بلا قفل؛ السينمائيّ لا يسمّي دور الصورة؛ قفل ترندات الأشخاص يُقصّ دائمًا؛
// والمحادثة ترمي كلام المستخدم. هنا تُنفَّذ الدوالّ والمعالجات الحقيقيّة ويُفحص الطلب المُرسَل فعلًا.
process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'synthetic-test-secret-' + 'x'.repeat(40);
const test = require('node:test');
/* v-trend-omni: هذا الاختبار يفحص بناء أمر الترند وإطاره الأوّل وخصمه — المشترك بين المحرّكين — على طلب Veo المصطنع؛
   مسار Omni نفسه (الأمر والصور ذاتهما حرفيًّا، والتذكرة والاسترجاع) في trend-omni.test.cjs */
process.env.TREND_ENGINE = 'veo'; process.env.CINEMA_ENGINE = 'veo';
/* v-photo-as-is: الوصف الحرّ صار يحرّك الصورة نفسها افتراضيًّا (video-photo-as-is.test.cjs) — هنا مسار الإطار المرسوم خلف مفتاحه */
process.env.VIDEO_FREE_FRAME = 'on';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const VIDEO = read('js/app-11-video.js');
const ATTACH = read('js/app-09-attach.js');
const AGENT = read('js/app-17-agent-tools.js');

function extractBlock(source, startNeedle) {
  const a = source.indexOf(startNeedle);
  assert.ok(a >= 0, 'بداية الكتلة: ' + startNeedle);
  const braceStart = source.indexOf('{', a);
  let depth = 0, i = braceStart;
  for (; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') { depth--; if (depth === 0) break; }
  }
  assert.equal(depth, 0, 'قوس المطابقة لم يُغلق: ' + startNeedle);
  return source.slice(a, i + 1);
}

/* يركّب بدائل في require.cache لوحدات الاعتماد، يشغّل المعالج الحقيقيّ، ويعيد كلّ شيء كما كان. */
async function runHandler(modRel, stubs, body, fetchImpl) {
  const saved = {};
  for (const [rel, exp] of Object.entries(stubs)) {
    const p = require.resolve(path.join(root, rel));
    saved[p] = require.cache[p];
    require.cache[p] = { id: p, filename: p, loaded: true, exports: exp };
  }
  const hp = require.resolve(path.join(root, modRel));
  delete require.cache[hp];
  const handler = require(hp);
  const realFetch = global.fetch;
  global.fetch = fetchImpl;
  const res = { code: 0, body: null, setHeader() {}, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; }, end() { return this; } };
  try { await handler({ method: 'POST', body }, res); }
  finally {
    global.fetch = realFetch;
    delete require.cache[hp];
    for (const [p, v] of Object.entries(saved)) { if (v) require.cache[p] = v; else delete require.cache[p]; }
  }
  return res;
}
const PHOTO = Buffer.from('fake-jpeg-bytes-'.repeat(8)).toString('base64');
const ownerUsage = { checkOwnerBypass: async () => ({ allowed: true }), checkVideoQuota: async () => ({ allowed: true, username: 'omran' }), consumeVideo: async () => 3 };
const noJob = { rememberVideoJob: async () => true, settleVideoJob: async () => null };

test('١. Runway مع صورة: مرساة هويّة أوّلًا وقفل أخيرًا ولاحقة الأسلوب كاملة داخل ١٠٠٠ — بلا أمر إعادة تأطير', () => {
  const V = require('../api/_lib/video-create.js');
  const long = 'يمشي في دبي بين الأبراج '.repeat(120);
  const p = V.buildRunwayPrompt(long, 'realistic', true);
  assert.ok(p.length <= 1000, 'تجاوز حدّ Runway: ' + p.length);
  assert.match(p, /^The opening frame is a real photo of a real person\. Keep this exact person/);
  assert.match(p, /no CGI characters\. IDENTITY \(mandatory\): it is this same person from the photo throughout, never a different or generic face\.$/, 'اللاحقة كاملة ثمّ القفل آخر ما يُقرأ');
  assert.doesNotMatch(p, /medium shot|CENTER of the frame|same framing/i, 'أمر إعادة تأطير يعاكس الإطار الأوّل');
  // الأنمي مع صورة: هويّة قابلة للتعرّف مع الأسلوب — لا «EXACT… UNCHANGED» مع «NOT photographic»
  const a = V.buildRunwayPrompt('يرقص في حفلة', 'anime', true);
  assert.match(a, /Keep them clearly recognizable/);
  assert.doesNotMatch(a, /EXACT|UNCHANGED/);
  assert.match(a, /NOT photographic\. IDENTITY \(mandatory\)/);
  // بلا صورة: السلوك القديم حرفيًّا (الوصف ثمّ اللاحقة، ١٠٠٠)
  const t = V.buildRunwayPrompt(long, 'realistic', false);
  assert.ok(t.length <= 1000);
  assert.doesNotMatch(t, /IDENTITY|opening frame/);
  assert.match(t, /^يمشي في دبي/);
  assert.match(t, /no CGI characters$/);
});

test('٢. Runway: المعالج الحقيقيّ يرسل الصورة إطارًا أوّل بأمر الباني نفسه', async () => {
  let sent = null, url = '';
  const res = await runHandler('api/_lib/video-create.js', {
    'api/_lib/_videoUsage.js': ownerUsage,
    'api/_lib/runway-keys.js': { pickKey: () => ({ key: 'k', index: 0 }), encodeTaskId: (i, id) => i + ':' + id, clearStuckTask: async () => {}, saveLastTask: async () => {}, RUNWAY_API_BASE: 'https://runway.test' },
    'api/_lib/points.js': { isOwnerUsername: () => true, COSTS: { runway_video: 55 } },
    'api/_lib/video-job.js': noJob,
  }, { promptText: 'يلوّح للكاميرا', ratio: '720:1280', style: 'realistic', token: 't', imageBase64: PHOTO, imageMime: 'image/jpeg' },
  async (u, o) => { url = String(u); sent = JSON.parse(o.body); return { ok: true, json: async () => ({ id: 'task1' }) }; });
  assert.equal(res.code, 200, JSON.stringify(res.body));
  assert.match(url, /\/v1\/image_to_video$/);
  assert.equal(sent.ratio, '720:1280');
  assert.equal(sent.promptImage, 'data:image/jpeg;base64,' + PHOTO);
  assert.equal(sent.promptText, require('../api/_lib/video-create.js').buildRunwayPrompt('يلوّح للكاميرا', 'realistic', true));
});

test('٣. الاقتصاديّ مع صورة: قفل الهويّة يصل في الطلب الفعليّ (كان الوصف الخام وحده)', async () => {
  process.env.MINIMAX_API_KEY = process.env.MINIMAX_API_KEY || 'test-key';
  let sent = null;
  const res = await runHandler('api/_lib/minimax-create.js', {
    'api/_lib/_videoUsage.js': ownerUsage, 'api/_lib/video-job.js': noJob,
  }, { promptText: 'يركض على الشاطئ', token: 't', imageBase64: PHOTO, imageMime: 'image/jpeg' },
  async (u, o) => { sent = JSON.parse(o.body); return { ok: true, json: async () => ({ task_id: 'm1' }) }; });
  assert.equal(res.code, 200, JSON.stringify(res.body));
  /* v-minimax-h3: جسم v2 — content[0] النصّ وcontent[1] صورة أوّل الإطار */
  assert.equal(sent.content[1].image_url.url, 'data:image/jpeg;base64,' + PHOTO);
  assert.equal(sent.content[1].role, 'first_frame');
  assert.match(sent.content[0].text, /^MAIN CHARACTER: the real person in the attached reference photo/);
  assert.match(sent.content[0].text, /يركض على الشاطئ/);
  assert.match(sent.content[0].text, /IDENTITY \(mandatory\)[^]*recognize them instantly\.$/);
  // بلا صورة: الوصف كما هو
  let plain = null;
  await runHandler('api/_lib/minimax-create.js', { 'api/_lib/_videoUsage.js': ownerUsage, 'api/_lib/video-job.js': noJob },
    { promptText: 'غروب فوق البحر', token: 't' },
    async (u, o) => { plain = JSON.parse(o.body); return { ok: true, json: async () => ({ task_id: 'm2' }) }; });
  assert.equal(plain.content[0].text, 'غروب فوق البحر');
  assert.equal(plain.content.length, 1, 'بلا صورة لا عنصر صورة');
});

/* v-omni-first-frame: هذا صار المسار الاحتياطيّ (إطفاء أوّل الإطار أو عطبه) — المسار الأساسيّ بأوّل إطار بوجهه
   مفحوص في tests/omni-first-frame.test.cjs، ومساواة الاحتياطيّ للطلب السابق حرفيًّا هناك أيضًا. */
test('٤. السينمائيّ مع صورة (المسار الاحتياطيّ): الصورة مسمّاة بوسمها <IMAGE_REF_0> داخل النصّ', async () => {
  const saved = process.env.GEMINI_API_KEY; process.env.GEMINI_API_KEY = 'test-key';
  const savedFF = process.env.OMNI_FIRST_FRAME; process.env.OMNI_FIRST_FRAME = 'off';
  let sent = null;
  await runHandler('api/_lib/omni-create.js', { 'api/_lib/_videoUsage.js': ownerUsage, 'api/_lib/video-job.js': noJob },
    { promptText: 'على سفينة حربيّة ثمّ في غرفة القيادة', token: 't', imageBase64: PHOTO, imageMime: 'image/jpeg' },
    async (u, o) => { sent = JSON.parse(o.body); throw new Error('stop-after-capture'); });
  if (saved === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = saved;
  if (savedFF === undefined) delete process.env.OMNI_FIRST_FRAME; else process.env.OMNI_FIRST_FRAME = savedFF;
  assert.ok(sent && Array.isArray(sent.input), 'لم يُلتقط الطلب');
  assert.equal(sent.input[0].type, 'image', 'الصورة أوّل عنصر = IMAGE_REF_0');
  const txt = sent.input.find((x) => x.type === 'text').text;
  assert.match(txt, /^MAIN CHARACTER: the real person in the reference image <IMAGE_REF_0> — keep their exact face/);
  assert.match(txt, /IDENTITY \(mandatory\)/);
  // الافتراضيّ للآخرين بلا تغيير
  const { withIdentityLock } = require('../api/_lib/video-trends.js');
  assert.match(withIdentityLock('x', 1500), /^MAIN CHARACTER: the real person in the attached reference photo/);
});

/* معالج Veo الحقيقيّ بتبعيّات مستبدَلة — يُلتقط الأمر المُرسَل فعلًا للمحرّك */
async function veoSent(body) {
  const saved = process.env.GEMINI_API_KEY; process.env.GEMINI_API_KEY = 'test-key';
  let sent = null;
  try {
    await runHandler('api/_lib/veo-create.js', {
      'api/_lib/_videoUsage.js': ownerUsage, 'api/_lib/video-job.js': noJob,
      /* v-video-first-frame: الوحدة المشتركة حقيقيّة (القفل والأسلوب وقائمة الترندات)، وإطار الشخص الواحد غير متاح هنا —
         فتبقى هذه الحالات على المسار الاحتياطيّ الذي تقيس حدوده؛ المسار بالإطار في tests/video-first-frame.test.cjs. */
      'api/_lib/trend-people.js': Object.assign({}, require('../api/_lib/trend-people.js'), {
        groupFirstFrame: async () => ({ b64: PHOTO, mime: 'image/jpeg' }),
        soloFirstFrame: async () => ({ error: 'unavailable in this test' }),
      }),
    }, body, async (u, o) => { sent = JSON.parse(o.body); return { ok: true, json: async () => ({ name: 'op/1' }) }; });
  } finally { if (saved === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = saved; }
  return sent && sent.instances && sent.instances[0];
}

test('٥. ترندات الأشخاص: قفل «الإطار الأوّل يُظهر كلّ شخص… لا تحوّل مرّة ثانية» يصل كاملًا في كلّ ترند — بأطول مدخل', async () => {
  const T = require('../api/_lib/video-trends.js');
  const { VEO_PROMPT_MAX, FRAME_LOCK } = require('../api/_lib/veo-create.js');
  assert.ok(VEO_PROMPT_MAX <= 2600, 'يبقى بعيدًا عن حدّ المحرّك (١٠٢٤ رمزًا)');
  const long = 'ا'.repeat(400); // حدّ خانة الترند وclean() الفعليّ
  let n = 0;
  const SINGLE = require('../api/_lib/trend-people.js').SINGLE_SUBJECT_TRENDS; // v-trends-oct-12: تُهمل الصور الزائدة فلا إطار جماعيّ (trend-omni ٢٠)
  for (const k of Object.keys(T.TRENDS)) for (const people of [2, 3]) {
    if (SINGLE.has(k) || !T.buildTrendPrompt(k, { hasImage: true, people, name: long, text: long })) continue;
    const inst = await veoSent({ trend: k, params: { name: long, text: long, people }, token: 't', imageBase64: PHOTO, imageMime: 'image/jpeg', imagesBase64: Array(people).fill(PHOTO), imagesMime: Array(people).fill('image/jpeg') });
    assert.ok(inst, k + ': لم يُلتقط الطلب');
    assert.ok(inst.prompt.length <= VEO_PROMPT_MAX, k + '/' + people + ': ' + inst.prompt.length);
    assert.ok(inst.prompt.endsWith(FRAME_LOCK.trim()), k + '/' + people + ': قفل الإطار الأوّل قُصّ');
    assert.match(inst.prompt, /IDENTITY \(mandatory\)/, k + '/' + people + ': قفل الهويّة ضاع بإعادة البناء');
    n++;
  }
  assert.ok(n > 100, 'عدد الترندات المفحوصة ' + n);
});

test('٥ب. المحترف/الممثّل مع صورة: كلام الممثّل وتزامن الشفاه و«بلا ترجمة» لا تُقصّ بقفل الهويّة', async () => {
  const { VEO_FREE_IMAGE_MAX } = require('../api/_lib/veo-create.js');
  const speech = 'مرحبا '.repeat(50).trim(); // ٣٠٠ حرف = حدّ خانة الكلام
  const desc = 'رجل إماراتي بكندورة بيضاء يقف في مجلس تراثي '.repeat(16); // ~٧٠٠ حرف
  const p = desc + '. The person looks directly at the camera and speaks in Emirati Gulf Arabic dialect (لهجة إماراتية خليجية), saying exactly these Arabic words: "' + speech + '". '
    + 'Perfect accurate lip-sync matching the Arabic words, natural authentic Emirati voice and accent, natural hand gestures, cinematic lighting, realistic. No subtitles, no captions, no text on screen.';
  const inst = await veoSent({ promptText: p, token: 't', imageBase64: PHOTO, imageMime: 'image/jpeg' });
  assert.ok(inst.image, 'الصورة إطار أوّل');
  assert.ok(inst.prompt.length <= VEO_FREE_IMAGE_MAX);
  assert.ok(inst.prompt.includes('"' + speech + '"'), 'كلام الممثّل قُصّ');
  assert.ok(inst.prompt.includes('No subtitles, no captions, no text on screen.'), '«بلا ترجمة» قُصّت');
  assert.match(inst.prompt, /^MAIN CHARACTER:/);
  // بلا صورة: كما كان حرفيًّا (١٥٠٠)
  const plain = await veoSent({ promptText: 'س'.repeat(3000), token: 't' });
  assert.equal(plain.prompt.length, 1500);
  assert.equal(plain.image, undefined);
});

/* ── الواجهة: تُنفَّذ الدوالّ الحقيقيّة من app-11-video.js ── */
function heroSandbox() {
  const events = [];
  const ctx = {
    ratioEl: { value: '1280:720', dispatchEvent(e) { events.push(e.type); } },
    Event: function (type) { this.type = type; },
    Image: function () {},
  };
  vm.runInNewContext([
    extractBlock(VIDEO, 'function heroRatioFor(w, h){'),
    extractBlock(VIDEO, 'function applyHeroRatio(w, h){'),
    'this.heroRatioFor = heroRatioFor; this.applyHeroRatio = applyHeroRatio;',
  ].join('\n'), ctx);
  return { ctx, events };
}

test('٦. نسبة الفيديو تتبع اتّجاه الصورة: الطوليّة والمربّعة ⇒ ٩:١٦، والعرضيّة ⇒ ١٦:٩ (لا قصّ للرأس)', () => {
  const { ctx, events } = heroSandbox();
  assert.equal(ctx.heroRatioFor(1050, 1400), '720:1280', 'صورة جوّال ٣:٤');
  assert.equal(ctx.heroRatioFor(1000, 1000), '720:1280', 'مربّعة — القصّ من الجانبين لا من الرأس');
  assert.equal(ctx.heroRatioFor(1400, 788), '1280:720', 'عرضيّة');
  ctx.applyHeroRatio(1050, 1400);
  assert.equal(ctx.ratioEl.value, '720:1280');
  assert.deepEqual(events, ['change'], 'حبّات العرض تتزامن');
  ctx.applyHeroRatio(900, 1600);
  assert.deepEqual(events, ['change'], 'لا حدث بلا تغيير');
  ctx.applyHeroRatio(0, 0);
  assert.equal(ctx.ratioEl.value, '720:1280', 'بلا أبعاد لا شيء');
  // التوصيل: عند الاختيار، والاستعادة من التخزين، والفتح من المحادثة
  assert.match(VIDEO, /const max = 1400;\n\s+let w = img\.width, h = img\.height;\n\s+applyHeroRatio\(w, h\);/);
  assert.match(VIDEO, /applyHeroRatioFromDataUrl\('data:' \+ savedMime \+ ';base64,' \+ savedB64\);/);
  assert.match(VIDEO, /applyHeroRatioFromDataUrl\(heroDataUrl\);/);
});

test('٧. تبديل الوضع لا يمسح الصورة المحفوظة، والخانة تُخفى في كانفا وحده', () => {
  const rows = { videoMakerHeroRow: { style: {} }, videoMakerHeroVeoNote: { style: {} } };
  let cleared = 0;
  const ctx = { document: { getElementById: (id) => rows[id] || null }, modeEl: { value: 'runway' }, window: { __clearFilmHero: () => { cleared++; } } };
  vm.runInNewContext(extractBlock(VIDEO, 'function syncFilmHeroRow(){') + '\nthis.sync = syncFilmHeroRow;', ctx);
  for (const [mode, shown] of [['canvas', 'none'], ['veo', 'block'], ['actor', 'block'], ['runway', 'block'], ['hybrid', 'block'], ['minimax', 'block'], ['omni', 'block']]) {
    ctx.modeEl.value = mode; ctx.sync();
    assert.equal(rows.videoMakerHeroRow.style.display, shown, mode);
    assert.equal(rows.videoMakerHeroVeoNote.style.display, 'none', mode + ': ملاحظة «لا يقبل صورًا» خاطئة');
  }
  assert.equal(cleared, 0, 'تبديل الوضع مسح صورة البطل');
});

test('٨. الصورة تصل كلّ محرّك في صانع الفيديو: الدمج والمحترف والممثّل والفيلم — وبلا أمر إعادة تأطير', () => {
  const hybrid = extractBlock(VIDEO, 'async function runHybrid(');
  assert.match(hybrid, /const mainUrl = await createSceneWithRetry\(text, style, seconds, ratio, token, false, \(attempt, max\) => \{[^]*?\}, filmHeroBase64, filmHeroMime\);/, 'وضع الدمج لا يرسل الصورة');
  assert.match(VIDEO, /async function createVeoScene\(prompt, sceneRatio, sceneToken, hq, heroB64, heroMime\)\{/);
  assert.match(VIDEO, /if\(heroB64\)\{ payload\.imageBase64 = heroB64;/);
  assert.match(VIDEO, /createVeoScene\(scenePromptWithHero, ratio, token, wantQuality, filmHeroBase64, filmHeroMime\)/, 'فيلم المحترف بلا صورة');
  assert.match(VIDEO, /if\(filmHeroBase64\)\{ veoPayload\.imageBase64 = filmHeroBase64;/, 'وضع المحترف/الممثّل بلا صورة');
  assert.match(VIDEO, /\(text \|\| \(filmHeroBase64 \? 'The person in the opening image' :/, 'الممثّل يخترع رجلًا رغم الصورة'); // v-photo-as-is: بلا «الشخص الحقيقيّ»
  assert.doesNotMatch(VIDEO, /Hero centered in frame/, 'أمر إعادة التأطير باقٍ');
  assert.doesNotMatch(VIDEO, /مدعومة مع Runway فقط/);
  // فشل حفظ صورة جديدة يمحو القديمة (وإلّا عاد شخص سابق بعد إعادة التحميل)
  assert.match(VIDEO, /v-video-photo-identity: ويُمحى المحفوظ القديم[^]*?localStorage\.removeItem\('omran_hero_b64'\)/);
});

test('٩. المحادثة: كلام المستخدم يبقى أمر الفيديو، والوصف الآليّ لـ«سوّ فيديو من الصورة» وحده', () => {
  // الدالّة الحقيقيّة من المصدر (لا نسخة منها)
  const a = ATTACH.indexOf('    const __VID_FILLER = ');
  const b = ATTACH.indexOf('    const __vidOwnWords = __vidOwnWordsOf(text);');
  assert.ok(a > 0 && b > a, 'مرشِّح كلام المستخدم في المصدر');
  const ctx = {}; vm.runInNewContext(ATTACH.slice(a, b) + '\nthis.own = __vidOwnWordsOf;', ctx);
  for (const t of ['سوي فيديو', 'سوي فيديو من هذي الصورة', 'ابغى فيديو من صورتي لو سمحت', 'make a video from this photo',
    'سوي لي فيديو من هالصورة', 'سويلي فيديو بهالصوره تكفى', 'ابي فيديو للصوره حقتي 🎬🔥', 'ودي فيديو من الصور', 'make a video of this pic please']) {
    assert.equal(ctx.own(t).length, 0, 'طلب بلا مضمون يجب أن يأخذ الوصف الآليّ: ' + t);
  }
  for (const t of ['سوي فيديو لي وأنا أمشي في دبي', 'سوي فيديو وهو يرقص', 'فيديو لي في الفضاء', 'make a video of me surfing',
    'سوي فيديو رقص', 'فيديو مطر', 'سوي فيديو في البحر']) {
    assert.ok(ctx.own(t).length > 0, 'كلام المستخدم ضاع: ' + t);
  }
  assert.match(ATTACH, /if\(__heroAtt && __heroAtt\.dataUrl && __vidOwnWords\.length > 0\)\{\n\s+window\.omranOpenVideoMaker\(text, __heroAtt\.dataUrl/);
  // المسار المباشر «حرّكها»: النسبة من اتّجاه الصورة لا عرضيّة ثابتة
  assert.match(ATTACH, /__vp\.ratio = \(__im\.height >= __im\.width\) \? '720:1280' : '1280:720';/);
  // أداة الوكيل: بلا نسبة صريحة ⇒ من الصورة المرجعيّة
  assert.match(AGENT, /if \(!trendMeta && !vr && ref && ref\.dataUrl\) \{/);
  assert.match(AGENT, /ratio = dims\.h >= dims\.w \? '720:1280' : '1280:720';/);
});

test('١٠. الحزمة مبنيّة من الأجزاء', () => {
  const b = (read('js/app.bundle.js') + read('js/app.late.js'));
  assert.ok(b.includes('function heroRatioFor(w, h){'), 'app-11-video');
  assert.ok(b.includes('const __VID_FILLER = '), 'app-09-attach');
  assert.ok(b.includes('if (!trendMeta && !vr && ref && ref.dataUrl) {'), 'app-17-agent-tools');
});

console.log('✓ video-photo-identity: الصورة تصل كلّ محرّك دون قصّ للرأس، وأقفال الهويّة تصل الطلب الفعليّ كاملة');
