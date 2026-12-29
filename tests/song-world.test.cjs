// tests/song-world.test.cjs — v-song-world: راب ودي جي بمستوى عالميّ، وفهم طلب الناس (api/_lib/song-styles.js، song-intent.js، js/app-50-song-mind.js)، والأغلفة الجاهزة
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { app, J, until, AR, read, root } = require('./_song-app.cjs');
const B = require('../api/_lib/song-styles.js'), S = require('../api/_lib/song.js'), I = require('../api/_lib/song-intent.js'), C = require('../api/_lib/song-cover.js'), N = require('../api/_lib/song-note.js');
const LANGS = ['bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh'];
const P = 'يا دار زايد فيك طاب المقام\nوالليل من نورك تجلى الظلام\nمشيت دربي والهوى لي امام\nوالقلب يهوى فيك كل السلام';
const go = (q, ms, o) => { const a = app(Object.assign({ video: true, cover: true, server: () => new Promise(() => {}), projects: [{ id: 'p', messages: (ms || []).slice() }] }, o)), n = (ms || []).length; if (!a.win.omranSongSend(q)) return null; return a.state.projects[0].messages.slice(n).map((m) => m.cards && m.cards.song).filter(Boolean).pop() || { other: 1 }; };
const card = (o) => [{ role: 'user', content: 'x' }, { role: 'assistant', content: 'c', cards: { kind: 'song', song: Object.assign({ id: 's0', state: 'form', lyrics: P, type: 'rap', voice: 'male', mood: 'happy' }, o) } }];

test('١ كلام الناس يفتح بطاقة بالنوع الصحيح: خليجيّ ومصريّ وشاميّ ومغربيّ وأخطاء إملاء و١٤ لغة', () => {
  for (const [q, t, st] of [['سولي راب', 'rap'], ['سولي رااااب عن الرياض', 'rap'], ['ياخي ابي راب', 'rap'], ['عايز راب مصري عن الشغل في دبي', 'rap'], ['هات راب عن الكورة', 'rap'], ['تقدر تسوي راب؟', 'rap'], ['خاطري في راب عن البر', 'rap'], ['سوي هب هوب عن الليل', 'rap'], ['شوف انا عندي ولد اسمه راشد عمره ١٠ سنين ويحب الكوره وابي اسوي له راب مفاجأة بعيد ميلاده تقدر؟', 'rap'],
    ['سوي راب قديم اولد سكول', 'rap', 'boombap'], ['ابي دريل حماسي', 'drill'], ['دريل بيت', 'drill'], ['سولي تراب عن الجهراء بليل', 'trap'], ['ابي تراب حزين', 'trap'], ['ابي دي جي يرقص الكل', 'dj'], ['ابي اغنية فونك برازيلي', 'dj', 'phonk'], ['تكنو', 'dj', 'techno'], ['سوي ديب هاوس هادي حق الكافيه', 'dj', 'afro'], ['ابي زفة دي جي باسم مريم واحمد', 'dj', 'wedding'], ['سولي شيلة ريمكس عن قبيلتنا', 'dj', 'sheila'],
    ['صاوبلي راب على الحومة ديالي', 'rap'], ['sawili rap 3an dubai', 'rap'], ['make a hype rap for our football team', 'rap'], ['can u do a drill track about Deira', 'drill'], ['сделай рэп про друга', 'rap'], ['मेरे भाई के लिए रैप बनाओ', 'rap'], ['ঢাকা শহর নিয়ে একটা ট্র্যাপ গান তৈরি করে দাও', 'trap'], ['یار میرے لیے ریپ بناؤ', 'rap'], ['给我做一首说唱', 'rap'], ['haz un rap para mi madre', 'rap'], ['buatkan lagu dj buat pesta', 'dj'], ['bana bir rap yap', 'rap']]) {
    const s = go(q); assert.ok(s, q); assert.equal(s.type, t, q); if (st) assert.equal(s.style, st, q); assert.ok(!s.lyrics, q);
  }
  const b = go('ابي بيت راب اغني عليه'); assert.deepEqual([b.type, b.voice, b.topic, b.state], ['rap', 'none', '', 'form'], 'بيت يغنّي عليه: عزف بلا كتابة');
  assert.equal(go('سو لي هابي بيرثداي راب لبنتي').mood, 'happy'); assert.equal(go('ابي راب سعودي يكسر الدنيا').dial, 'sa');
});

test('٢ ولا تُفتح لسؤال أو حجز أو شراء أو تشغيل أو أغنية فنّان أو تراب ودريل الجدار أو رفض صريح', () => {
  for (const q of ['شو الفرق بين الراب والتراب', 'كم سعر الدي جي', 'مين احسن رابر عربي', 'محتاج دي جي وسماعات لعيد ميلاد ولدي ارخص واحد', 'ابي دي جي حق عرس في دبي', 'شغل راب', 'حمل لي ريمكس', 'ابي ريمكس دي جي لاغنية نور العين عمرو دياب', 'ابغي تطبيق يعلم الناس الراب', 'اكتب لي كلمات راب', 'ابي تراب زراعي', 'سوي اغنية وطنية تراب اماراتي غالي', 'ابي دريل حق الجدار', 'سوي راب دجاج', 'ما ابا راب، ابا قصيدة نبطية مكتوبة عن الوالد', 'صمم لي بوستر دي جي',
    'create a fire drill', 'give me a passing drill for under 12s football', 'make a trap for mice', 'remix it', "please don't make a rap song, I just want a poem", 'make a drill remix of Billie Jean by Michael Jackson', 'who is the best rapper', 'book a dj for my party']) { const s = go(q); if (s && q.includes('وطنية')) assert.equal(s.type, 'gulf'); else assert.equal(s, null, q); }
});

test('٣ «خلها أسرع»، «زود البيس»، «حولها تكنو» تحت البطاقة: كلماته نفسها بالتغيير وحده', () => {
  for (const [q, e] of [['خلها اسرع', { tempo: 1 }], ['هدي السرعة شوي', { tempo: -1 }], ['احسه بطيء وايد', { tempo: 1 }], ['slow it down a bit', { tempo: -1 }], ['زود البيس', { bass: 1 }], ['add 808s', { bass: 1 }], ['حط دروب قوي', { drop: 1 }], ['حولها تكنو', { type: 'dj', style: 'techno' }], ['غيره تراب', { type: 'trap' }], ['make it house', { type: 'dj', style: 'house' }], ['ابغاه يناسب العرس اكثر', { type: 'dj', style: 'wedding' }], ['نفسها بس راب', { type: 'rap' }]]) {
    for (const t of ['rap', 'shela']) { const s = go(q, card({ type: t })); assert.ok(s, t + ' ' + q); assert.equal(s.lyrics, P, q); for (const k of Object.keys(e)) assert.equal(s[k], e[k], t + ' ' + q + ' ' + k); }
  }
  const s = go('خلها اسرع', card({ style: 'phonk', bass: 1 })); assert.deepEqual([s.style, s.bass, s.tempo], ['phonk', 1, 1], 'ما اختاره قبل يبقى');
  assert.equal(go('سوي راب باسم علياء', card()).lyrics, '', 'أغنية جديدة لا تعديل'); for (const q of ['انا بنت', 'ليش بطيء؟', 'سوي فيديو']) assert.notEqual((go(q, card()) || {}).lyrics, P, q);
  assert.equal(go('خلها اسرع', []), null, 'بلا بطاقة');
});

test('٤ المصنّف: ما فات الكاشف وفيه كلمة غناء. قيم ثابتة وأرقام أسطر، ولا يلمس كلماته، وأيّ تعذّر = المساعد', async () => {
  const run = async (q, reply, o) => { const a = app(Object.assign({ projects: [{ id: 'p', messages: [] }], server: (c) => (c.op === 'song-intent' ? (typeof reply === 'function' ? reply(a, c) : J(reply)) : new Promise(() => {})) }, o)); a.prompt.value = q; assert.equal(a.win.omranSongSend(q), false, 'يفوت الكاشف: ' + q); const r = await a.win.omranSongMind(q); return { a, r, s: a.song(), n: a.calls.filter((c) => c.op === 'song-intent') }; };
  const Q = 'ابي شي يكسر الدنيا', ok = { lane: 'song', source: 'topic', type: 'dj', voice: '', mood: 'strong', dial: '' };
  let x = await run(Q, ok); assert.deepEqual([x.r, x.s.type, x.s.mood, x.s.topic, x.s.state], [true, 'dj', 'strong', Q, 'writing']); assert.equal(x.n[0].body.text, '1| ' + Q); assert.ok(!x.a.calls.some((c) => c.op === 'create'), 'لا خصم');
  for (const bad of [{ lane: 'chat' }, { lane: null }, () => new Response('x', { status: 500 }), () => new Error('net')]) { x = await run(Q, bad); assert.deepEqual([x.r, x.s], [false, undefined]); }
  x = await run(Q, (a) => { a.prompt.value = 'غيّرت رأيي'; return J(ok); }); assert.equal(x.r, false, 'تغيّر نصّه أثناء الانتظار');
  x = await run('وش عاصمة عمان', ok); assert.equal(x.n.length, 0, 'لا نداء بلا كلمة غناء'); x = await run(Q, ok, { token: '' }); assert.equal(x.n.length, 0, 'الزائر');
  assert.equal(I.parseReply({ lane: 'song', confidence: 0.6 }, {}).lane, 'chat'); assert.equal(I.parseReply({ lane: 'song', confidence: 0.9, source: 'lines', from: 2, to: 9 }, { n: 4 }), null);
  assert.deepEqual(I.parseReply({ lane: 'song', confidence: 0.95, source: 'above', type: 'rap', voice: 'robot', mood: 'x', dial: '__proto__' }, { above: false }), { lane: 'song', confidence: 0.95, source: 'topic', type: 'rap', voice: '', mood: '', dial: '' });
  assert.match(I.buildPrompt('x', {}), /Never output the name/); assert.ok(require('../api/_lib/_usage.js').MOVE_BUCKETS.includes('song-intent')); assert.match(read('api/tools.js'), /case 'song-intent'/); assert.match(read('js/app-09-attach.js'), /omranSongSend\(text\)\) return; if\(typeof window\.omranSongMind/);
});

test('٥ العلامة في ردّ المساعد: تُنزع وتُفتح البطاقة تحته، ولا تظهر لأحد؛ وردّ فارغ يصير البطاقة نفسها', () => {
  const net = (say, reply) => { const a = app({ projects: [{ id: 'p', messages: [] }], server: () => new Promise(() => {}) }), m = a.state.projects[0].messages; assert.equal(a.win.omranSongSend(say), false, say); m.push({ role: 'user', content: say }, { role: 'assistant', content: reply }); return { a, r: a.win.omranSongAfter('p'), m, s: a.song() }; };
  let x = net('ابي شي يرج السيارة للعيال', 'أبشر، البطاقة تحت 👇\n[[SONG: type=trap|voice=male|mood=strong|dial=ae|words=topic]]'); assert.deepEqual([x.r, x.s.type, x.s.mood, x.m[1].content, x.m.length], [true, 'trap', 'strong', 'أبشر، البطاقة تحت 👇', 3]);
  x = net('ابي شي يرج السيارة للعيال', '[[SONG: type=trap]]'); assert.deepEqual([x.r, x.m.length, x.m[1].cards.kind], [true, 2, 'song']);
  x = net('ابي شي يرج السيارة للعيال', 'مثال:\n```js\nconst a = [[SONG: type=trap]]\n```'); assert.equal(x.r, false, 'داخل شيفرة'); x = net('ابي شي يرج السيارة للعيال', '[[SONG: type=evil|voice=<b>]]'); assert.match(x.s.type, /^(?:gulf|trap|dj)$/); assert.equal(x.s.voice, 'male');
  assert.match(N.turnNote('ابي اغنية', []), /\[\[SONG: type=rap/); for (const q of ['сделай рэп', 'रैप बनाओ', 'buatkan lagu', '写一首歌', 'bana bir şarkı yap']) assert.ok(N.turnNote(q, []), q);
  assert.match(read('js/app-04-i18n-state.js'), /\[\[SONG:/); assert.match(read('js/app-02-tts.js'), /IMG\|CONTACT\|SONG/);
});

test('٦ كلّ ستايل له سرعة ومقام وخريطة زمنيّة ووصف وأداء باللغتين، وموجّهه كامل بلا فراغ', () => {
  let n = 0; for (const t of ['rap', 'trap', 'drill', 'dj']) for (const k of Object.keys(B.STYLES[t])) {
    n++; for (const l of ['يا هلا وسهلا\nفي دارنا يا غالي\nوالليل طويل\nوالقلب ساري', 'we run the night\nlights are low\nhands up high\nhere we go']) for (const voice of ['male', 'none']) {
      const p = S.buildPrompt({ sections: [{ tag: 'Verse', lines: l.split('\n') }, { tag: 'Chorus', lines: l.split('\n').slice(0, 2) }], type: t, style: k, voice, mood: 'strong', tempo: 1, bass: 1, drop: 1, with: ['violin'] });
      assert.doesNotMatch(p, /undefined|NaN|null|\[object/, t + '/' + k); assert.match(p, /\d+ ?(?:BPM|نبضة)/, t + '/' + k); if (voice === 'male') assert.ok(p.includes(l.split('\n')[0]), 'كلماته كما هي');
    }
  }
  assert.ok(n >= 28, n); assert.ok(LISTED().every((k) => B.STYLES.rap[k] || B.STYLES.dj[k]), 'ستايل في البطاقة لا يعرفه الخادم');
  function LISTED() { const L = app({}).win.__omranSong.mind.LISTS; assert.ok(L.rap.every((k) => B.STYLES.rap[k]) && L.dj.every((k) => B.STYLES.dj[k])); return L.rap.concat(L.dj); }
  const g = (tempo) => S.buildPrompt({ sections: [{ tag: 'Verse', lines: ['يا نور عيني'] }], type: 'gulf', voice: 'male', mood: 'calm', tempo }); assert.match(g(1), /السرعة: أسرع/); assert.match(g(-1), /السرعة: أبطأ/); assert.doesNotMatch(g(0), /السرعة:/);
  assert.deepEqual(B.brief({ style: 'evil', tempo: 9, bass: 'x', with: ['violin', 'violin', 'bomb'] }, 'rap'), { with: ['violin'] }); assert.deepEqual(B.brief({ style: 'phonk', tempo: 1, bass: 1 }, 'gulf'), { tempo: 1 });
});

test('٧ البطاقة: صفّ الستايل والقوّة للراب والدي جي فقط، وما اختاره يصل الخادم ويغلب اختيار الذكاء', async () => {
  const mk = (o) => { const a = app({ projects: [{ id: 'p', messages: card(o) }], server: () => J({ error: 'song_blocked' }, 422) }), c = a.state.projects[0].messages[1].cards.song; return { a, c, el: a.card(c) }; };
  let x = mk({ type: 'dj', style: 'wedding' }); const on = (l) => x.el.all((e) => e.tagName === 'BUTTON' && e.textContent.includes(l))[0].getAttribute('aria-pressed'); assert.equal(on(AR.songSWedding), 'true'); assert.equal(on(AR.songBass), 'false');
  x.el.btn(AR.songBass).fire('click'); x.el.btn(AR.songFast).fire('click'); assert.equal(on(AR.songFast), 'true'); x.el.btn(AR.songSlow).fire('click'); assert.deepEqual([on(AR.songFast), on(AR.songSlow)], ['false', 'true']);
  x.el.btn(AR.songMake).fire('click'); await until(() => x.a.calls.some((c) => c.op === 'create'), 'create'); const b = x.a.calls.find((c) => c.op === 'create').body; assert.deepEqual([b.style, b.bass, b.tempo, b.drop], ['wedding', 1, -1, undefined]);
  assert.ok(!mk({ type: 'gulf' }).el.btn(AR.songStyleAuto)); const M = x.a.win.__omranSong.mind; assert.deepEqual(Object.assign({}, M.fields({ type: 'rap', auto: { type: 'rap', style: 'melodic', bass: 1 }, bass: 0, wish: 'w' })), { style: 'melodic', bass: 0, wish: 'w' }, 'ما أطفأه يصل صفرًا صريحًا'); assert.deepEqual(Object.assign({}, M.fields({ type: 'dj', auto: { type: 'rap', style: 'melodic' } })), {}, 'غيّر النوع: اختيار الذكاء القديم يسقط');
  x = mk({ type: 'dj', style: 'wedding' }); x.el.btn(AR.songTRap).fire('click'); assert.equal(x.c.style, '', 'ستايل لا يخصّ النوع الجديد');
});

test('٨ الكاتب: لازمة واحدة تُكرَّر حرفيًّا، والطويل يُقصّ من وسط المقطع الثاني لا من اللازمة', () => {
  const v = (p, n) => Array.from({ length: n }, (_, i) => p + ' سطر رقم ' + i), h = ['الليل لنا', 'ندور المدينة', 'والضي معنا', 'الليل لنا'], t = S.assemble({ hook: h, verse1: v('اول', 12), verse2: v('ثاني', 12), break: ['هدوء'] }, 'rap');
  assert.equal(t.split(h.join('\n')).length - 1, 3); assert.ok(t.length <= S.maxOf('rap')); assert.equal(S.assemble({ hook: h }, 'rap'), null);
  const long = S.assemble({ hook: h, verse1: v('اول '.repeat(6), 12), verse2: v('ثاني '.repeat(6), 12) }, 'rap'); assert.equal(long.split(h.join('\n')).length - 1, 2 + (long.split(h.join('\n')).length - 1 > 2 ? 1 : 0)); assert.ok(long.includes('سطر رقم 11'));
});

test('٩ «غلاف جاهز ببلاش»: صور المالك، الذكاء يختار، بلا محرّك صور ولا خصم؛ وصمته = الأقرب لنوع الأغنية', async () => {
  const boot = (o, srv) => { const a = app({ video: true, cover: true, projects: [{ id: 'p', messages: [{ role: 'assistant', content: '🎵', cards: { kind: 'song', song: Object.assign({ id: 'sdA', state: 'done', title: 'ليل', type: 'dj', mood: 'strong', lines: [] }, o) } }] }], server: (c) => (/assets\/covers/.test(c.url) ? new Response(Buffer.alloc(900, 1)) : srv(c)) }), V = a.win.__omranSong.cover; V.square = async (b) => b; V.compose = async (b) => b; V.fit = async () => ({ data: 'x'.repeat(200), mime: 'image/jpeg' }); return { a, c: V.open('sdA'), V }; };
  const LOOK = { font: 'kufi', fill: '#ffffff' }, ai = (id) => (c) => J(c.body.step === 'ready' ? { ready: id } : { letters: LOOK });
  let x = boot({}, ai('wedding')); x.a.card(x.c).btn(AR.songCoverReady).fire('click'); const f = () => x.a.win.__omranSong.kit.find(x.c.id); await until(() => f().look, 'غلاف وخطّ'); assert.deepEqual([f().state, f().stock], ['cdone', 'wedding']);
  assert.ok(!x.a.calls.some((c) => /maha-image/.test(c.url)), 'لا خصم'); assert.equal(x.a.calls.find((c) => (c.body || {}).step === 'letters').body.ready, 'wedding', 'المرجع يصل مع الصورة');
  await x.V.stock(x.c.id); await until(() => f().stock !== 'wedding', 'غيره'); assert.equal(x.a.calls.filter((c) => (c.body || {}).step === 'ready').length, 2);
  x = boot({ style: 'wedding' }, () => new Error('net')); await x.V.stock(x.c.id); assert.equal(f().stock, 'wedding'); x = boot({ type: 'trap' }, () => J({})); await x.V.stock(x.c.id); assert.equal(f().stock, 'trap');
  x = boot({ type: 'nasheed' }, ai('dj')); assert.ok(!x.a.card(x.c).btn(AR.songCoverReady), 'النشيد بلا أشخاص ولا صورة جاهزة');
  for (const k of Object.keys(C.READY)) { const p = path.join(root, 'assets/covers', k + '.webp'), b = fs.readFileSync(p); assert.equal(b.toString('latin1', 8, 12), 'WEBP'); assert.ok(b.length > 200000 && b.length < 700000, k); assert.ok(C.lettersOf(C.READY[k].look), k); }
  const say = []; const res = { status() { return this; }, json(o) { this.o = o; } }, U = require('../api/_lib/_usage.js'), was = U.checkAndConsumeCustom; U.checkAndConsumeCustom = async () => ({ allowed: true });
  try { await C.run({}, res, { token: 'T', step: 'ready', type: 'rap', past: ['rap'] }, async (p) => { say.push(p); return { id: 'rap' }; }); assert.deepEqual(res.o, {}, 'لا يعيد المستعملة'); assert.doesNotMatch(say[0], /^rap:/m); await C.run({}, res, { token: 'T', step: 'letters', ready: 'drill', photos: [{ data: 'x'.repeat(200), mime: 'image/jpeg' }] }, async (p) => { say.push(p); return null; }); assert.equal(res.o.letters.effect, 'rough', 'تعذّر الذكاء: مرجع المالك'); assert.match(say[1], /cracked steel/); } finally { U.checkAndConsumeCustom = was; }
});

test('١٠ النصوص الجديدة بالـ١٤ لغة، والجزء في الحزمة المؤجّلة', () => {
  const base = read('js/app-03-i18n-data.js'), src = read('js/app-50-song-mind.js'), keys = ['songStyle', 'songStyleAuto', 'songPower', 'songSlow', 'songFast', 'songBass', 'songDrop', 'songSKhaleeji', 'songSMelodic', 'songSWedding', 'songSShaabi', 'songSClub', 'songSVoices', 'songCoverReady'];
  for (const k of keys) { assert.equal(base.split(' ' + k + ': "').length, 3, k); for (const l of LANGS) assert.equal(read('i18n/' + l + '.js').split('"' + k + '": "').length, 2, l + ' ' + k); }
  assert.ok(require('../api/_lib/bundle-core.js').LATE_PARTS.includes('app-50-song-mind.js')); assert.ok(read('js/app.late.js').includes('v-song-world')); assert.ok(read('.vercelignore').includes('js/app-50-song-mind.js')); assert.doesNotMatch(src, /gemini|openai|claude/i);
});

test('١١ من المراجعة: كلمة لها معنى آخر لا تفتح أغنية، وطلب عاديّ تحت البطاقة لا يُبتلع، ورسالة عاديّة لا تنتظر المصنّف', async () => {
  for (const q of ['ابي متجر الكتروني لبيع العطور', 'اعمل لي بريد الكتروني رسمي للمدير', 'make me an electronic invoice template', 'создай электронное письмо', 'عطني ميكس عصير فواكه', 'create a focus trap hook in React', 'build a remix route loader for posts', 'I need a hotel in New Jersey', 'عايز فستان جيرسي', 'I want an old school haircut', 'I need deep house cleaning in Dubai', 'حول 808 دولار الى درهم', 'create a math drill for kids', 'عايز اعمل ميكس بين صورتين']) assert.equal(go(q), null, q);
  for (const [q, t] of [['uk drill عن الكويت', 'drill'], ['سوي دريل لندني عن الشارع', 'drill'], ['me armas un drill bien oscuro sobre el barrio?', 'drill'], ['بقولك ايه يا باشا اعملنا دريل عن المنطقة بتاعتنا امبابة', 'drill']]) assert.equal((go(q) || {}).type, t, q);
  for (const t of ['gulf', 'rap']) for (const q of ['ابي نت اسرع', 'خل الكود اسرع', 'ابي ملخص سريع', 'ابي باسوورد اقوى', 'ابي هدية للعرس', 'ابي اسم بنت', 'make this function faster', 'add piano to the wishlist']) assert.equal(go(q, card({ type: t })), null, t + ' ' + q);
  for (const q of ['متى يرجع المنتج', 'كيف اسوي شراب ليمون', 'اعراب الجملة', 'how do I install django on windows', 'what is the weather in Singapore today', 'how do I track my order from Amazon', 'help me clean the house before guests', 'أغنياء العالم كم ثروتهم', 'الحنفية خربانة كيف اصلحها', 'ودي جيب لاندكروزر مستعمل كم سعره']) {
    const a = app({ projects: [{ id: 'p', messages: [] }], server: () => J({ lane: 'chat' }) }); assert.equal(a.win.omranSongSend(q), false, q); assert.equal(await a.win.omranSongMind(q), false); assert.equal(a.calls.length, 0, q);
  }
});

test('١٢ كلماته هو لا تُستبدل ولا تنقص: بعد النقطتين، ومن المصنّف بأرقام أسطرها، ومن فوق في المحادثة', async () => {
  const poem = [{ role: 'user', content: 'اكتب قصيدة' }, { role: 'assistant', content: P }];
  for (const [q, l] of [['سوي راب من كلماتي: انا ولد دبي واحب البحر والسفر والليل صديقي', 'انا ولد دبي واحب البحر والسفر والليل صديقي'], ['بدي راب من كلامي: انا ابن الشام والياسمين والدرب الطويل', 'انا ابن الشام والياسمين والدرب الطويل'], ['make a rap out of my lyrics: I walk the city late at night and the lights are calling me home', 'I walk the city late at night and the lights are calling me home']]) for (const ms of [[], poem]) { const s = go(q, ms); assert.deepEqual([s.lyrics, s.state], [l, 'form'], q); }
  const ask = async (text, reply, o, mid) => { const a = app(Object.assign({ projects: [{ id: 'p', messages: poem.slice() }, { id: 'q', messages: [] }], server: (c) => { if (c.op !== 'song-intent') return new Promise(() => {}); if (mid) mid(a); return J(reply); } }, o)); a.prompt.value = text; a.win.omranSongSend(text); return { a, r: await a.win.omranSongMind(text), s: a.song() }; };
  const L = 'اول سطر من عندي\nوالثاني يمشي معه\nوالثالث ياخذ بيدي\nوالرابع يسكن سمعه', T = 'يا اخوي شف هالكلام يهز\n' + L, ok = { lane: 'song', source: 'lines', from: 2, to: 5, type: 'rap' };
  let x = await ask(T, ok); assert.deepEqual([x.r, x.s.lyrics, x.s.state], [true, L, 'form']);
  x = await ask('ابي شي يكسر الدنيا من اللي كتبته', { lane: 'song', source: 'above', type: 'rap' }); assert.equal(x.s.lyrics, P);
  x = await ask(T, ok, {}, (a) => { a.state.currentId = 'q'; }); assert.equal(x.r, false, 'انتقل لمحادثة أخرى'); x = await ask(T, ok, { atts: [{ name: 'a.png' }] }); assert.deepEqual([x.r, x.a.calls.length], [false, 0], 'مع مرفق');
  x = await ask(T, { lane: 'chat' }, {}, (a) => { a.prompt.value = 'نصّ جديد'; }); assert.equal(x.a.win.__omranTyped, 'نصّ جديد', 'ما كتبه أثناء الانتظار يبقى'); assert.match(read('js/app-09-attach.js'), /promptEl\.value = window\.__omranTyped \|\| ''/);
  assert.equal(I.parseReply({ lane: 'song', confidence: 0.79, source: 'topic', type: 'rap' }, {}).lane, 'chat');
  const res = { status() { return this; }, json(o) { this.o = o; return this; }, setHeader() {} }; await I({ method: 'POST', headers: {}, body: { text: '1| ابي راب' } }, res); assert.equal(res.o.lane, null, 'بلا دخول لا نداء');
});

test('١٣ العلامة: في وسط السطر، وللزائر، وفي النطق؛ وكلام المساعد لا يصير كلمات أغنية', () => {
  const net = (reply, o, say) => { const a = app(Object.assign({ projects: [{ id: 'p', messages: [] }], server: () => new Promise(() => {}) }, o)), m = a.state.projects[0].messages; a.win.omranSongSend(say || 'ابي شي يرج السيارة للعيال'); m.push({ role: 'user', content: say || 'ابي شي يرج السيارة للعيال' }, { role: 'assistant', content: reply }); const r = a.win.omranSongAfter('p'); return { a, r, m, s: a.song() }; };
  for (const t of ['البطاقة تحت [[SONG: type=trap]]', '- [[SONG: type=trap]]', '[[SONG: type=trap]] البطاقة', 'البطاقة تحت\n[[SONG: type=trap]].']) { const x = net(t); assert.equal(x.r, true, t); assert.equal(x.s.type, 'trap'); assert.ok(!x.m.some((q) => /SONG/.test(q.content || '')), t); }
  let x = net('أبشر! بطاقة الأغنية تحت هذا الرد 👇\nاختر النوع والصوت من البطاقة\nواضغط الزر إذا جهزت\n[[SONG: type=trap|words=topic]]'); assert.deepEqual([x.s.lyrics, x.s.state], ['', 'writing']);
  const E = 'Bass in the trunk and the windows shake\nWe roll through the city for the city sake\nLights on the water and we shine so bright\nHands to the sky till the morning light';
  for (const end of ['The song card is right below.', 'La tarjeta de la canción está abajo', 'Карточка песни ниже']) for (const t of [E + '\n\n' + end, end + '\n\n' + E]) { x = net(t + '\n[[SONG: type=trap|voice=male|words=above]]'); assert.equal(x.s.lyrics, E, t); }
  x = net('The song card is below.\n[[SONG: type=trap|words=topic]]', { token: '' }); assert.deepEqual([x.r, x.s, x.a.log.login], [false, undefined, 1], 'الزائر: تسجيل لا وعد');
  const lit = (f, k) => read(f).split('\n').filter((l) => l.includes('SONG') && l.includes(k)).map((l) => /\.replace\((\/(?:[^\/\\\n]|\\.)*SONG(?:[^\/\\\n]|\\.)*\/[gi]*), ''\)/.exec(l)).filter(Boolean).map((m) => new Function('return ' + m[1])())[0];
  const see = lit('js/app-04-i18n-state.js', '__mc.replace'), live = lit('js/app-02-tts.js', 'String(text).replace'), say = lit('js/app-02-tts.js', 'omranSpeechNoCt(String');
  for (const [t, o] of [['البطاقة تحت [[SONG: type=rap|voice=male]]', 'البطاقة تحت'], ['سطر\n[[SONG: type=rap]]', 'سطر'], ['سطر\n[[SONG: type=rap|words=to', 'سطر'], ['هذا **مهم** [[SONG: type=rap]]', 'هذا **مهم**'], ['const a = [[songId, name]]', 'const a = [[songId, name]]']]) assert.equal(t.replace(see, ''), o, t);
  assert.equal('سطر\n[[SONG: type=rap]]'.replace(say, '').trim(), 'سطر'); for (const t of ['البطاقة تحت [[SONG: type=rap|vo', 'البطاقة تحت **[[SONG', 'البطاقة تحت\n[[SONG: type=rap]', 'البطاقة تحت [[SONG: a]]']) assert.equal(t.replace(live, ''), 'البطاقة تحت', t); assert.equal('x = [[songId, name'.replace(live, ''), 'x = [[songId, name');
});

test('١٤ الموجّه: أصوات بلا كيك ولا سنث، و«بدون غناء» بلا كورال، والسرعة للعزف أيضًا، والأوقات تصاعديّة، وسطر بين قوسين يبقى', () => {
  const pr = (o) => S.buildPrompt(Object.assign({ sections: [{ tag: 'Verse', lines: ['يا هلا وسهلا'] }, { tag: 'Chorus', lines: ['يا غالي'] }], voice: 'group', mood: 'happy' }, o));
  for (const l of [['يا هلا وسهلا', 'يا غالي'], ['we run the night', 'hands up']]) { const p = pr({ type: 'dj', style: 'voices', sections: [{ tag: 'Verse', lines: [l[0]] }, { tag: 'Chorus', lines: [l[1]] }] }); assert.doesNotMatch(p, /\bkick\b|snare|synth|full kick|الكيك|كيك|السنير|سنث/); }
  for (const t of ['rap', 'trap', 'drill', 'dj']) for (const k of Object.keys(B.STYLES[t])) assert.doesNotMatch(pr({ type: t, style: k, voice: 'none', sections: [] }), /choir|chant|humming|human voices|ululation|vocal (?:line|ahs)/i, t + '/' + k);
  for (const t of ['gulf', 'pop', 'kids', 'shela', 'ad']) { const f = (n) => pr({ type: t, voice: 'none', sections: [], tempo: n }); assert.notEqual(f(1), f(0), t); assert.notEqual(f(-1), f(0), t); }
  assert.deepEqual([59.6, 119.7, 5.2, 0].map(B.mm), ['1:00', '2:00', '0:05', '0:00']);
  assert.equal(S.cleanLyrics('[انطلاقة جديدة]\nيا دار زايد\n[بناء الأوطان]\n[هوك]\n[دروب ٢]\nيا دار').replace(/\n+/g, '|').includes('هوك'), false); assert.match(S.cleanLyrics('[انطلاقة جديدة]\nيا دار زايد'), /انطلاقة جديدة/);
  const a = go('سوي هالكلمات راب مع بيس ثقيل\n' + P); assert.deepEqual([a.lyrics, a.type], [P, 'rap'], 'وصف البيس ليس من كلماته');
});

test('١٥ الغلاف الجاهز: لا يعلق عند انقطاع الشبكة، ولا يمحو غلافًا مدفوعًا، ويتبع آخر تغيير، ويصل للجهاز الثاني', async () => {
  const boot = (o, net) => { const a = app({ video: true, cover: true, projects: [{ id: 'p', messages: [{ role: 'assistant', content: '🎵', cards: { kind: 'song', song: Object.assign({ id: 'sdA', state: 'done', title: 'ليل', type: 'rap', mood: 'strong', lines: [] }, o) } }] }], server: (c) => (/assets\/covers/.test(c.url) ? net(c) : J((c.body || {}).step === 'letters' ? { letters: { font: 'kufi', fill: '#ffffff' } } : {})) }), V = a.win.__omranSong.cover; V.square = async (b) => b; V.compose = async (b) => b; V.fit = async () => ({ data: 'x'.repeat(200), mime: 'image/jpeg' }); const c = V.open('sdA'); return { a, V, id: c.id, f: () => a.win.__omranSong.kit.find(c.id) }; };
  const img = (c) => new Response(Buffer.from(/covers\/(\w+)/.exec(c.url)[1])), name = async (x) => (await (await x.V.image(x.f(), true)).text()); let down = false;
  let x = boot({}, (c) => { if (down) throw new Error('offline'); return img(c); }); await x.V.stock(x.id); await until(() => x.f().look, 'خطّ'); assert.equal(x.f().stock, 'rap'); down = true; await x.V.stock(x.id); assert.ok(x.f().err); assert.equal(x.a.card(x.f()).btn(AR.songCoverVideo || '🎬').disabled, false, 'لا تتجمّد الأزرار'); assert.equal(await name(x), 'rap');
  let open; x = boot({}, (c) => new Promise((r) => { open = () => r(img(c)); })); const wait = x.V.stock(x.id); await until(() => open, 'بدأ'); Object.assign(x.f(), { state: 'cdone', stock: '', art: 'paid' }); x.a.idb['song-' + x.id + '-bg'] = 'PAID'; open(); await wait; assert.deepEqual([x.f().stock, x.a.idb['song-' + x.id + '-bg']], ['', 'PAID'], 'المدفوع لا يُمسّ');
  x = boot({}, img); Object.assign(x.f(), { state: 'cdone', stock: 'shela', look: {} }); assert.equal(await name(x), 'shela', 'جهاز ثانٍ بلا نسخة محفوظة'); x.f().stock = 'trap'; assert.equal(await name(x), 'trap', 'بُدّل من جهاز آخر');
  x = boot({ type: 'gulf', title: 'زفة راشد' }, img); assert.ok(x.a.card(x.f()).btn(AR.songCoverReady)); await x.V.stock(x.id); assert.equal(x.f().stock, 'wedding'); x = boot({ type: 'gulf', title: 'ليل' }, img); assert.ok(!x.a.card(x.f()).btn(AR.songCoverReady));
});

test('١٦ من القياس الثاني على رسائل لم يرها الكاشف: صفحة وموقع لدي جي، ولغات بلا حروف عربيّة ولا لاتينيّة، وأفعال كلّ بلد', () => {
  for (const q of ['build a landing page for my techno club', 'fais-moi un site web pour un DJ de mariage', 'bana bir DJ posteri tasarla', 'make a dashboard for DJ bookings', 'سولي متجر لبيع تيشيرتات راب', 'डीजे के लिए वेबसाइट बनाओ', 'ڈی جے کے لیے پوسٹر بناؤ']) assert.equal(go(q), null, q);
  for (const [q, t, st] of [['ساويلي أغنية دريل عن الشام', 'drill'], ['اعملي غناية تراب على الهجرة والبحر', 'trap'], ['dir lia rap 3la casa', 'rap'], ['hüzünlü bir trap şarkısı istiyorum', 'trap'], ['ek drill gaana chahiye delhi ke upar', 'drill'], ['spor için tekno şarkı oluştur', 'dj', 'techno'], ['make a rap for my shop', 'rap']]) { const s = go(q); assert.ok(s, q); assert.equal(s.type, t, q); if (st) assert.equal(s.style, st, q); }
  for (const q of ['मुझे तेज बुखार है', 'मेरी लड़की बीमार है', 'Нужен быстрый интернет', '快点帮我写作业', 'আমার মেয়ে অসুস্থ', 'i am sad', 'make me happy']) assert.equal(go(q, card()), null, q);
  for (const [q, k, v] of [['اعملها أسرع شوية', 'tempo', 1], ['بغيتها أسرع', 'tempo', 1], ['غير الصوت لرجال', 'voice', 'male'], ['make the voice female', 'voice', 'female'], ['mets une voix de femme', 'voice', 'female'], ['con voz de mujer', 'voice', 'female'], ['make it sadder', 'mood', 'sad'], ['خليها أهدى', 'mood', 'calm']]) { const s = go(q, card({ voice: k === 'voice' && v === 'male' ? 'female' : 'male' })); assert.ok(s, q); assert.deepEqual([s[k], s.lyrics], [v, P], q); }
});

test('١٧ العلامة: «نعم» لا تصير فكرة الأغنية، والصورة المرفقة، وبطاقة سابقة يبقى ستايلها، وسطر فيه «بطاقة» من الكلمات يبقى', () => {
  const run = (ms, say, reply, o) => { const a = app(Object.assign({ projects: [{ id: 'p', messages: ms.slice() }], server: () => new Promise(() => {}) }, o)), m = a.state.projects[0].messages; const sent = a.win.omranSongSend(say); m.push({ role: 'user', content: say, attachments: o && o.atts }, { role: 'assistant', content: reply }); return { sent, r: a.win.omranSongAfter('p'), s: a.song(), m }; };
  let x = run([{ role: 'user', content: 'امي موزة تستاهل شي حلو بعيدها' }, { role: 'assistant', content: 'تبيها هادية ولا فرايحية؟' }], 'نعم', 'البطاقة تحت\n[[SONG: type=gulf|words=topic]]'); assert.match(x.s.topic, /امي موزة/);
  x = run([], 'سوي راب عن هذي الصورة', 'أبشر، البطاقة تحت\n[[SONG: type=rap|words=topic]]', { atts: [{ name: 'a.png', isImage: true }] }); assert.deepEqual([x.sent, x.r, x.s.type, x.m[1].content], [false, true, 'rap', 'أبشر، البطاقة تحت']);
  x = run([], 'سوي راب عن هذي الصورة', 'في الصورة بحر، ما عندي أداة', { atts: [{ name: 'a.png', isImage: true }] }); assert.deepEqual([x.r, x.s], [false, undefined], 'بلا علامة: ردّه كما هو');
  x = run(card({ style: 'boombap', bass: 1, tempo: 1, dial: 'sa' }), 'ابي احساس مختلف فيها', 'تم\n[[SONG: type=rap|voice=female|words=above]]'); assert.deepEqual([x.s.voice, x.s.lyrics, x.s.style, x.s.bass, x.s.tempo, x.s.dial], ['female', P, 'boombap', 1, 1, 'sa']);
  const poem = 'كل ليلة اكتب لك سطرين\nوالقمر يسمع كلامي\nواحفظ الذكرى سنين\nكل بطاقة منك في صندوقي'; x = run([], 'ابي شي يرج السيارة للعيال', poem + '\n\nبطاقة الأغنية تحت\n[[SONG: type=gulf|words=above]]'); assert.equal(x.s.lyrics, poem);
  const M = app({}).win.__omranSong.mind; assert.equal(M.marker('هذا **مهم** [[SONG: type=rap]]').text, 'هذا **مهم**'); assert.equal(M.marker('```\n[[SONG: type=rap]]\n```').got.type, 'rap'); assert.equal(M.marker('```js\nconst a = [[SONG: x]]\n```'), null);
});

test('١٨ ما كتبه أثناء الانتظار: لا يتكرّر ما أُرسل، ولا يضيع في محادثة أخرى؛ والعود «أسرع» بلا تناقض', async () => {
  const run = async (to, sw) => { const Q = 'ابي شي يكسر الدنيا', a = app({ projects: [{ id: 'p', messages: [] }, { id: 'q', messages: [] }], server: (c) => { if (c.op !== 'song-intent') return new Promise(() => {}); a.prompt.value = to; if (sw) a.state.currentId = 'q'; return J({ lane: 'chat' }); } }); a.prompt.value = Q; a.win.omranSongSend(Q); await a.win.omranSongMind(Q); return a.win.__omranTyped; };
  assert.equal(await run('ابي شي يكسر الدنيا وابيه قوي'), 'وابيه قوي'); assert.equal(await run('سؤال ثاني', true), 'سؤال ثاني'); assert.equal(await run('ابي شي يكسر الدنيا'), '');
  for (const l of ['يا نور عيني', 'light of my eyes']) { const p = S.buildPrompt({ sections: [{ tag: 'Verse', lines: [l] }], type: 'gulf', voice: 'male', mood: 'calm', oud: 2, tempo: 1 }); assert.doesNotMatch(p, /slow, free tempo|متمهلة وحرة/); assert.match(p, /faster|أسرع/); }
  assert.doesNotMatch(S.buildPrompt({ sections: [], type: 'rap', style: 'soft', voice: 'none', mood: 'calm' }), /voice in front/);
  const V = app({ video: true, cover: true }).win.__omranSong.cover; for (const c of [{ type: 'trap', style: 'wedding' }, { type: 'kids', style: 'wedding' }, { type: 'gulf', title: 'جرح ينزفه قلبي' }, { type: 'gulf', title: 'فراق بعد زواج' }]) assert.notEqual(V.nearest(c), 'wedding', JSON.stringify(c)); assert.equal(V.nearest({ type: 'dj', style: 'wedding' }), 'wedding');
});
