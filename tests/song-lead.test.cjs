// tests/song-lead.test.cjs — v-song-strong / v-song-gpt: ما يربط أجزاء «الأغنية القويّة» ببعضها.
// (١) وسوم الراب: الاستهلال والخاتمة والجسر تصل خريطة الأغنية بأسمائها. (٢) كاتب الكلمات: الأقوى أوّلًا والاحتياط بعده.
// (٣) التشكيل لا يُحسب من سقف الطول. (٤) مهلة الكتابة في الجهاز تسع الكاتب المفكّر. (٥) v-song-match: صور الفيديو متناسقة مع الأغنية ومع بعضها.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const S = require('../api/_lib/song.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const L = (n, k, w) => Array.from({ length: n }, (_, i) => Array.from({ length: k }, () => w + (i % 2 ? 'ا' : '')).join(' '));

test('١ راب كتبه الكاتب: [Intro] و[Bridge] و[Outro] بأسمائها في الخريطة والكلمات، واللازمة تُؤدّى مرّتين، والطول ١٣٥–١٥٥ث', () => {
  for (const [type, mood] of [['rap', 'happy'], ['rap', 'strong'], ['trap', 'happy'], ['drill', 'strong']]) {
    const sh = S.rapShape(type, mood, true);
    const txt = S.assemble({ intro: ['(ياه اسمع)'], hook: L(4, sh.hw, 'فوق'), verse1: L(sh.v1, sh.w[1], 'كلمه'), verse2: L(sh.v2, sh.w[1], 'درب'), break: L(4, 5, 'هدوء'), outro: L(2, 4, 'ختام') }, type);
    const sec = S.arrange(S.splitSections(txt), type);
    assert.deepEqual(sec.map((s) => s.tag), ['Intro', 'Verse', 'Chorus', 'Verse', 'Chorus', 'Bridge', 'Chorus', 'Outro'], type);
    assert.equal(sec.map((s) => s.lines.join('\n')).join('\n\n'), txt, 'الكلمات كما هي');
    const p = S.buildPrompt({ sections: sec, type, voice: 'male', mood, dial: '' });
    for (const tag of ['[Intro]', '[Verse 1]', '[Chorus]', '[Verse 2]', '[Bridge]', '[Outro]']) assert.ok(p.includes('\n' + tag + '\n'), type + ' ' + tag);
    assert.doesNotMatch(p, /\[Verse [3-9]\]/, type + ': لا مقطع ثالث مزعوم');
    const map = p.split('\n').filter((l) => /^\[\d+:\d\d - \d+:\d\d\] /.test(l));
    assert.deepEqual(map.map((l) => /\] ([A-Za-z]+(?: \d)?):/.exec(l)[1]), ['Intro', 'Verse 1', 'Chorus', 'Verse 2', 'Chorus', 'Bridge', 'Chorus', 'Outro'], type);
    assert.equal(map.filter((l) => /performed twice|both passes/.test(l)).length, 3, type + ': اللازمات الثلاث مرّتين');
    const secs = Number(/^Create a (\d+)-second/.exec(p)[1]); assert.ok(secs >= 135 && secs <= 155, type + ' ' + secs);
    const m = /^\[0:00 - 0:(\d\d)\] Intro/.exec(map[0]); assert.ok(m && Number(m[1]) <= 10, type + ': الغناء يبدأ خلال عشر ثوانٍ');
  }
});

test('٢ الوسوم لا تُخترع: قصيدة صاحبها بلا سطر بين قوسين تبقى كما قسّمها، وغير الراب لا يُلمس', () => {
  const own = [{ tag: 'Verse', lines: L(6, 6, 'بيت') }, { tag: 'Chorus', lines: L(4, 5, 'لازمه') }, { tag: 'Verse', lines: L(6, 6, 'ثاني') }, { tag: 'Chorus', lines: L(4, 5, 'لازمه') }];
  assert.deepEqual(S.arrange(own, 'rap').map((s) => s.tag), ['Verse', 'Chorus', 'Verse', 'Chorus']);
  const gulf = [{ tag: 'Verse', lines: ['(يا هلا)'] }].concat(own, [{ tag: 'Verse', lines: L(2, 3, 'ختام') }]);
  assert.deepEqual(S.arrange(gulf, 'gulf').map((s) => s.tag), ['Verse', 'Verse', 'Chorus', 'Verse', 'Chorus', 'Verse'], 'أغنية خليجيّة: لا وسوم راب');
  assert.deepEqual(S.arrange(gulf, 'drill').map((s) => s.tag), ['Intro', 'Verse', 'Chorus', 'Verse', 'Chorus', 'Outro']);
});

test('٣ كاتب الكلمات: الأقوى أوّلًا بمفتاحه، وتعثّره أو ردّه الفارغ يكتبه الاحتياط، وoff يطفئه — والفاحص لا يمرّ به', async () => {
  const env = process.env, keep = { o: env.OPENAI_API_KEY, g: env.GEMINI_API_KEY, m: env.SONG_WRITER_MODELS }, real = global.fetch;
  const lyr = { refuse: '', title: 'فوق', to: '', intro: ['(ياه)'], hook: L(4, 5, 'فوق'), verse1: L(8, 8, 'كلمه'), verse2: L(8, 8, 'درب'), break: L(4, 5, 'هدوء'), outro: L(2, 3, 'ختام'), brief: {} };
  const gem = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(lyr) }] }, finishReason: 'STOP' }] }), { status: 200 });
  const oa = (content, status) => new Response(JSON.stringify(status ? { error: { message: 'down' } } : { choices: [{ message: { content } }] }), { status: status || 200 });
  const run = async (answer) => { const calls = []; global.fetch = async (u, init) => { const b = JSON.parse(init.body); calls.push({ u: String(u), b }); return /openai\.com/.test(u) ? answer(b) : gem(); }; const r = await S.writeLyrics({ topic: 'راب عن الطموح', type: 'rap', mood: 'strong', voice: 'male', dial: '', room: answer.room || (async () => true) }); return { r, calls }; };
  try {
    env.GEMINI_API_KEY = 'g'; env.OPENAI_API_KEY = 'o'; delete env.SONG_WRITER_MODELS;
    let x = await run(() => oa(JSON.stringify(lyr)));
    assert.equal(x.calls.length, 1); assert.match(x.calls[0].u, /api\.openai\.com\/v1\/chat\/completions/); assert.equal(x.calls[0].b.model, 'gpt-6.2-sol');
    assert.equal(x.calls[0].b.reasoning_effort, 'medium'); assert.deepEqual(x.calls[0].b.response_format, { type: 'json_object' }); assert.ok(x.r && x.r.lyrics.startsWith('(ياه)\n\n'), 'كلماته تُجمَّع كالعادة');
    x = await run(() => oa('', 500));
    assert.equal(x.calls.length, 2); assert.match(x.calls[1].u, /generativelanguage/); assert.ok(x.r && x.r.lyrics, 'الاحتياط كتب');
    x = await run(() => oa('عذرًا لا أستطيع'));
    assert.equal(x.calls.length, 2, 'ردّ بلا كلمات = الاحتياط'); assert.ok(x.r && x.r.lyrics);
    x = await run(() => oa(JSON.stringify({ refuse: 'unsafe' })));
    assert.equal(x.calls.length, 1); assert.deepEqual(x.r, { refuse: 'unsafe' }, 'المنع يحكم به الكاتب نفسه');
    env.SONG_WRITER_MODELS = 'off'; x = await run(() => oa(JSON.stringify(lyr)));
    assert.equal(x.calls.length, 1); assert.match(x.calls[0].u, /generativelanguage/);
    env.SONG_WRITER_MODELS = 'gpt-x-test, bad model!'; x = await run(() => oa(JSON.stringify(lyr)));
    assert.equal(x.calls[0].b.model, 'gpt-x-test');
    /* السقف اليوميّ العامّ: امتلأ أو تعذّر عدّه = الاحتياط يكتب بلا نداء مدفوع */
    delete env.SONG_WRITER_MODELS; const full = () => oa(JSON.stringify(lyr)); full.room = async () => false; x = await run(full);
    assert.equal(x.calls.length, 1); assert.match(x.calls[0].u, /generativelanguage/, 'السقف ممتلئ'); assert.ok(x.r && x.r.lyrics);
    const urls = []; global.fetch = async (u) => { urls.push(String(u)); return gem(); };
    assert.ok((await S.writeLyrics({ topic: 'راب عن الطموح', type: 'rap', mood: 'strong', voice: 'male', dial: '' })).lyrics); assert.ok(urls.length && urls.every((u) => !/openai/.test(u)), 'بلا تخزين يعدّ: لا صرف على عمًى');
    delete env.OPENAI_API_KEY; delete env.SONG_WRITER_MODELS; x = await run(() => oa(JSON.stringify(lyr)));
    assert.equal(x.calls.length, 1); assert.match(x.calls[0].u, /generativelanguage/, 'بلا مفتاحه: الاحتياط وحده');
  } finally { global.fetch = real; for (const [k, v] of [['OPENAI_API_KEY', keep.o], ['GEMINI_API_KEY', keep.g], ['SONG_WRITER_MODELS', keep.m]]) { if (v == null) delete env[k]; else env[k] = v; } }
  const src = read('api/_lib/song.js'), rv = src.slice(src.indexOf('async function review'), src.indexOf('async function review') + 2500);
  assert.doesNotMatch(rv, /askWriter/, 'الفاحص على نموذجه'); assert.match(read('api/_lib/env.js'), /SONG_WRITER_MODELS:/); assert.match(read('api/_lib/env.js'), /SONG_THINK:/); assert.match(read('api/_lib/env.js'), /SONG_WRITER_DAILY:/); assert.match(src, /writerCap\(\)[^\n]*: 300; \}/);
});

test('٤ التشكيل لا يُحسب من سقف الطول (خادمًا وجهازًا)، ومهلة الكتابة في الجهاز فوق مهلة الخادم', () => {
  const src = read('api/_lib/song.js'), app = read('js/app-45-song.js');
  assert.match(src, /lyrics\.replace\(VOWELS, ''\)\.length > maxOf\(type\) \|\|/);
  assert.match(app, /function sizeOf\(s\)/); assert.equal(app.split('sizeOf(').length - 1, 3); assert.doesNotMatch(app, /lyrics\.length > maxOf|lyr\.length > maxOf/);
  const ms = Number(/post\('write', \{[^}]+\}, (\d+)\)/.exec(app)[1]), server = Number(/const WRITE_MS = (\d+);/.exec(src)[1]);
  assert.ok(ms >= server + 15000, ms + ' > ' + server);
});

test('٥ v-song-match: صورة الفيديو من نوع الأغنية ومزاجها، والمشهد المضاف يكمّل الأوّل بناسه وألوانه — ووصف المستخدم أوّلًا، ولا يعدّه الخادم حوارًا', () => {
  const V = require('./_song-app.cjs').app({ video: true }).win.__omranSong.video, src = read('js/app-46-song-video.js'), T = require('../api/_lib/video-trends.js');
  const types = ['gulf', 'shela', 'nasheed', 'rap', 'trap', 'drill', 'dj', 'kids', 'pop', 'ad'], moods = ['happy', 'calm', 'love', 'sad', 'strong', undefined], seen = new Set();
  const first = 'شاب بكندورة بيضاء:\nيمشي على "الكورنيش" «وقت» الغروب \'هنا\' ' + 'و'.repeat(400);
  for (const t of types) for (const m of moods) {
    const x = V.match(t, m, ''), y = V.match(t, m, first); seen.add(V.match(t, 'happy', ''));
    assert.match(x, /^\nThe picture fits the song(?:, which is [a-z, ]+)?, with [a-z, ]+\. The description above always comes first\.$/, t + ' ' + m);
    assert.doesNotMatch(x, /another shot|undefined|[\u0600-\u06FF]/i, 'المشهد الأوّل بلا تكملة');
    for (const z of [x, y]) { assert.doesNotMatch(z, /["'«»“”:：]/, 'لا تنصيص ولا نقطتان'); assert.equal(T.hasSpeech('خيل تركض في الصحراء' + z), false, 'ليس حوارًا عند الخادم: ' + t + ' ' + m); assert.equal(T.fitDialogue('خيل تركض' + z, 10).dropped, 0); }
  }
  assert.equal(seen.size, types.length, 'لكلّ نوع جوّه'); assert.notEqual(V.match('rap', 'sad', ''), V.match('rap', 'happy', ''));
  assert.equal(V.match('unknown', '', ''), '', 'نوع مجهول بلا مزاج: لا إضافة');
  const next = V.match('trap', 'strong', first);
  assert.match(next, /^\nAnother shot of the same music video\. The earlier shot showed شاب بكندورة بيضاء يمشي على الكورنيش وقت الغروب هنا /);
  assert.match(next, /keep the same people, the same clothes, the same colour grading, light and time of day/); assert.match(next, /Unless the description above differs/);
  assert.ok(next.length < 800, 'وصف الأوّل يُقصّ: ' + next.length); assert.ok(next.indexOf('Another shot') < next.indexOf('The picture fits'));
  /* التوصيل: وصفه ثمّ الثابت ثمّ التناسق (لو قُصّ الطويل بقيت القواعد)؛ ووصف الأوّل يُحفظ حين ينجح مشهده لا حين يُطلب */
  assert.match(src, /promptText: desc\.slice\(0, MAX_DESC\) \+ LOOK \+ \(c\.type === 'gulf' \|\| c\.type === 'shela' \? GULF : ''\) \+ match\(c\.type, \(find\(c\.from\) \|\| \{\}\)\.mood, \(c\.clips \|\| 0\) >= 1 \? c\.first : ''\)/);
  assert.match(src, /set\(id, \{ task: String\(d\.task_id\), said: desc\.slice\(0, MAX_DESC\) \}\)/); assert.match(src, /first: c\.first \|\| c\.said \|\| ''/);
  const LOOK = /var LOOK = '([^']+)'/.exec(src)[1].replace(/\\n/g, '\n'); assert.equal(T.hasSpeech('خيل تركض' + LOOK), false, 'والثابت نفسه ليس حوارًا');
});

test('٦ ممّا كشفته المراجعة: «كلوب» لغير الخليجيّ عالميّ، قصيدة صاحبها لا يُعاد وسمها ولا تُكرَّر أبياتها، العزف بلا هتاف، والعود وحده بوسومه، وسقف خامّ للطول', async () => {
  const B = require('../api/_lib/song-styles.js'), en = [{ tag: 'Verse', lines: ['my sunny day in the city', 'we dance until the morning'] }, { tag: 'Chorus', lines: ['hands up', 'all night'] }];
  const gulfS = [{ tag: 'Verse', lines: ['الليلة ليلتنا يا ربع', 'والفرحة تملا الدار'] }, { tag: 'Chorus', lines: ['يا هلا', 'يا مرحبا'] }];
  assert.match(S.buildPrompt({ sections: en, type: 'dj', style: 'club', voice: 'male', mood: 'happy' }), /^Create a \d+-second (?!Khaleeji)[^\n]*house/); assert.doesNotMatch(S.buildPrompt({ sections: en, type: 'dj', style: 'club', voice: 'male', mood: 'happy' }).split('\nLyrics:')[0], /Khaleeji|mirwas|\boud\b|Gulf/);
  assert.match(S.buildPrompt({ sections: gulfS, type: 'dj', style: 'club', voice: 'male', mood: 'happy', dial: 'ae' }), /^Create a \d+-second Khaleeji house/);
  assert.equal(B.plan({ type: 'dj', style: 'club', sections: [], voice: 'none' }, 155).id, 'club', 'بلا كلام يبقى كما اختير');
  /* قصيدة صاحبها: خمسة أبيات (فوق ٧٠ كلمة فلا تُعاد لها لازمة) بلا لازمة مكرّرة — لا Outro ولا Bridge ولا «مرّتين» */
  const poem = Array.from({ length: 5 }, (_, i) => ['بيت رقم ' + i + ' من قصيدتي أنا كتبتها بيدي الليلة', 'وشطره الثاني رقم ' + i + ' على القافية نفسها يا ربع']).map((l) => l.join('\n')).join('\n\n');
  for (const type of ['rap', 'trap', 'drill']) {
    const sec = S.arrange(S.splitSections(poem), type), p = S.buildPrompt({ sections: sec, type, voice: 'male', mood: 'strong', dial: 'ae' });
    assert.ok(sec.every((s) => s.tag === 'Verse' || s.tag === 'Chorus'), type + ': ' + sec.map((s) => s.tag)); assert.doesNotMatch(p.split('\n').filter((l) => /^\[/.test(l)).join('\n'), /performed twice|ad-libs|\[Outro\]|\[Bridge\]|\[Intro\]/, type);
  }
  /* مقطع ثانٍ قصير بين لازمتين ليس جسرًا: المقاطع الكبيرة تُعدّ قبله */
  const H = { tag: 'Chorus', lines: L(4, 5, 'لازمه') }, mid = S.arrange([{ tag: 'Verse', lines: L(6, 7, 'اول') }, H, { tag: 'Verse', lines: L(4, 6, 'ثاني') }, H, { tag: 'Verse', lines: L(6, 7, 'ثالث') }, H], 'trap');
  assert.deepEqual(mid.map((s) => s.tag), ['Verse', 'Chorus', 'Verse', 'Chorus', 'Verse', 'Chorus']);
  /* راب كتبه الكاتب ثمّ «موسيقى فقط»: لا هتاف في الخريطة؛ و«عود وحده»: الوسوم كما كانت */
  const sh = S.rapShape('trap', 'happy', true), txt = S.assemble({ intro: ['(ياه اسمع)'], hook: L(4, sh.hw, 'فوق'), verse1: L(sh.v1, sh.w[1], 'كلمه'), verse2: L(sh.v2, sh.w[1], 'درب'), break: L(4, 5, 'هدوء'), outro: L(2, 4, 'ختام') }, 'trap'), sec = S.arrange(S.splitSections(txt), 'trap');
  const mute = S.buildPrompt({ sections: sec, type: 'trap', voice: 'none', mood: 'happy', dial: 'ae' }); assert.match(mute, /Instrumental only, no vocals/); assert.doesNotMatch(mute, /ad-lib|under the voice/);
  const oud = S.buildPrompt({ sections: sec, type: 'trap', voice: 'male', mood: 'happy', dial: 'ae', oud: 2 }); assert.doesNotMatch(oud, /\[Intro\]|\[Outro\]/); assert.match(oud, /\[Verse\]\n\(ياه اسمع\)/);
  /* عزف بلا كلمات: اللهجة المختارة تعطيه لونه الخليجيّ، وبلا لهجة يبقى العالميّ */
  assert.match(S.buildPrompt({ sections: [], type: 'drill', voice: 'none', mood: 'happy', dial: 'ae' }), /^Create a \d+-second Khaleeji drill/); assert.match(S.buildPrompt({ sections: [], type: 'drill', voice: 'none', mood: 'happy' }), /^Create a \d+-second UK drill/);
  /* الكاتب الأوّل: منع لا نعرفه أو مقاطع ناقصة = الاحتياط */
  const env = process.env, keep = { o: env.OPENAI_API_KEY, g: env.GEMINI_API_KEY }, real = global.fetch, lyr = { refuse: '', title: 'فوق', to: '', intro: ['(ياه)'], hook: L(4, 5, 'فوق'), verse1: L(8, 8, 'كلمه'), verse2: L(8, 8, 'درب'), break: L(4, 5, 'هدوء'), outro: L(2, 3, 'ختام'), brief: {} };
  try {
    env.OPENAI_API_KEY = 'o'; env.GEMINI_API_KEY = 'g';
    for (const bad of [{ refuse: 'copy' }, { refuse: 'violence' }, { hook: ['a', 'b'] }, { hook: ['a'], verse1: 'نصّ', verse2: [] }]) {
      const urls = []; global.fetch = async (u) => { urls.push(String(u)); return /openai/.test(u) ? new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(bad) } }] }), { status: 200 }) : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(lyr) }] }, finishReason: 'STOP' }] }), { status: 200 }); };
      const r = await S.writeLyrics({ topic: 'راب عن الطموح', type: 'rap', mood: 'strong', voice: 'male', dial: '', room: async () => true });
      assert.equal(urls.length, 2, JSON.stringify(bad)); assert.ok(r && r.lyrics, 'الاحتياط كتب: ' + JSON.stringify(bad));
    }
  } finally { global.fetch = real; for (const [k, v] of [['OPENAI_API_KEY', keep.o], ['GEMINI_API_KEY', keep.g]]) { if (v == null) delete env[k]; else env[k] = v; } }
  /* التشكيل مجّانيّ لكن ليس بلا حدّ */
  const src = read('api/_lib/song.js'), app = read('js/app-45-song.js');
  assert.match(src, /lyrics\.replace\(VOWELS, ''\)\.length > maxOf\(type\) \|\| lyrics\.length > 3 \* maxOf\(type\)/); assert.equal(app.split('.length > 3 * maxOf(').length - 1, 2);
});
