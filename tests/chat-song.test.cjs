// tests/chat-song.test.cjs — v-song: «لحّن» في المحادثة (js/app-45-song.js): من يُفهم طلب أغنية ومن لا، البطاقة، الدفع بضغطة، الاسترجاع، و١٤ لغة
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const SRC = read('js/app-45-song.js');
const LANGS = ['bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh'];

function dict(lang) {
  if (lang === 'ar' || lang === 'en') {
    const row = read('js/app-03-i18n-data.js').split('\n').filter((l) => l.includes('/* v-song: '))[lang === 'ar' ? 0 : 1];
    return new Function('return {' + row + '}')();
  }
  const ctx = vm.createContext({ I18N: { [lang]: {} } });
  vm.runInContext(read('i18n/' + lang + '.js').split('\n').filter((l) => l.startsWith('/* v-song ')).join('\n'), ctx);
  return ctx.I18N[lang];
}
const AR = dict('ar');

class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.on = {}; this.className = ''; this._t = ''; this.value = ''; this.disabled = false; const s = this; this.classList = { add: (c) => { if (!s.className.split(' ').includes(c)) s.className += ' ' + c; }, remove: (c) => { s.className = s.className.split(' ').filter((x) => x !== c).join(' '); } }; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children = []; }
  get isConnected() { return true; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k]; }
  addEventListener(k, f) { (this.on[k] = this.on[k] || []).push(f); }
  fire(k, e) { (this.on[k] || []).forEach((f) => f(Object.assign({ stopPropagation() {}, preventDefault() {} }, e))); }
  contains(x) { return x === this || this.children.some((c) => c.contains(x)); }
  all(fn, out) { out = out || []; if (fn(this)) out.push(this); this.children.forEach((c) => c.all(fn, out)); return out; }
  btn(part) { return this.all((e) => e.tagName === 'BUTTON' && e.textContent.includes(part))[0]; }
  scrollIntoView() {} dispatchEvent() {} focus() {}
}
function app(o) {
  o = Object.assign({ token: 'T' }, o);
  const calls = [], idb = {}, ls = {}, prompt = new El('textarea'), head = new El('head'), body = new El('body');
  const state = { projects: o.projects || [], currentId: o.projects ? o.projects[0].id : null };
  const log = { login: 0, renders: 0, saves: 0, share: [], saved: [] };
  const win = { __omranCosts: { song: 20 }, requireLogin: () => { log.login++; }, omranLoadCosts: async () => ({ song: 20 }), refreshPointsWallet() {}, omranShareSheet: (x) => log.share.push(x), omranShareMedia: (x) => log.share.push(x), crypto: globalThis.crypto };
  const ctx = {
    window: win, state, pendingAttachments: o.atts || [], calls, console, URL: Object.assign(function (u) { return new URL(u); }, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }), Blob, TextDecoder, Uint8Array, AbortSignal,
    location: { href: 'https://x/' }, history: { state: null, replaceState() {} }, setTimeout: (f, ms) => setTimeout(f, ms > 50 ? 1 : ms), clearTimeout, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    document: { createElement: (t) => new El(t), getElementById: () => null, head, body, activeElement: null },
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; }, removeItem: (k) => { delete ls[k]; } },
    t: (k) => AR[k] || k, authGet: () => o.token, omranOwnerUi: () => !!o.owner, $: () => prompt,
    getCurrent: () => state.projects.find((p) => p.id === state.currentId) || null, renderAttachStrip() {}, renderAll: () => { log.renders++; }, saveState: () => { log.saves++; }, setChatEditNotice() {},
    idbSet: async (k, v) => { if (o.idbDown) throw new Error('idb'); idb[k] = v; }, idbGet: async (k) => idb[k], msgSaveExport: (b, n) => log.saved.push(n), stopAllSpeaking() {}, __projJsonCache: new Map(),
    __swallow: () => {}, Audio: class { constructor() { this.paused = true; this.currentTime = 0; this.duration = 60; } addEventListener() {} async play() { this.paused = false; } pause() { this.paused = true; } },
    fetch: async (url, init) => { const op = /op=(\w+)/.exec(url)[1]; const c = { op, url, body: init && typeof init.body === 'string' ? JSON.parse(init.body) : (init && init.body) }; calls.push(c); const r = await (o.server || (() => null))(c, calls); if (r instanceof Error) throw r; return r || new Response('{}', { status: 500 }); },
  };
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  const song = (st) => { const all = []; state.projects.forEach((p) => p.messages.forEach((m) => { if (m.cards && m.cards.kind === 'song') all.push(m.cards.song); })); return all.filter((s) => !st || s.state === st).pop(); };
  return { win, ctx, state, calls, idb, ls, prompt, log, song, ask: win.omranSongAsk, card: (s) => win.omranSongCard(s) };
}
const J = (o, status) => new Response(JSON.stringify(o), { status: status || 200 });
const framed = (meta) => new Response(Buffer.concat([Buffer.from(JSON.stringify(meta) + '\n'), Buffer.alloc(4000, 9)]), { status: 200, headers: { 'X-Song': '1' } });
const until = async (f, m) => { for (let i = 0; i < 400; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 3)); } assert.fail('لم يحدث: ' + m); };

const YES = [
  ['لحّن هذي الكلمات:\nاحبها وتعلم\nان القلب لها', 'lyrics'], ['لحن لي هالقصيدة\nسطر واحد\nسطر ثاني', 'lyrics'], ['سوّ أغنية بهالكلمات:\nيا هلا\nيا مرحبا', 'lyrics'], ['اريد تلحن لي هذي الكلمات: يا دار زايد', 'lyrics'],
  ['احبها وتعلم أنها في القلب ساكنة وما ترحل اريد تلحين هذا الشعر', 'lyrics'], ['احبّها وتعلم\nأنها في القلب\nلحنها لي', 'lyrics'],
  ['سوّ أغنية لأمّي موزة بمناسبة سلامتها', 'topic'], ['سوي نشيد عن الوطن', 'topic'], ['سوّ شيلة لأخوي سالم', 'topic'], ['اعمل اغنية عيد ميلاد', 'topic'], ['ابي أغنية لبنتي', 'topic'], ['ممكن تسوي لي أغنية؟', 'topic'],
  ['غنيلي عن دبي', 'topic'], ['سوي مقطع أغنية لأمي', 'topic'], ['اكتب ولحن اغنية لأبوي', 'topic'], ['make a song for my mom', 'topic'], ['compose a nasheed about Ramadan', 'topic'],
  ['لحّنها', 'ref'], ['اريد تلحين هذا الشعر', 'ref'], ['تقدر تلحن هذي الكلمات؟', 'ref'], ['عندي كلمات، لحنها لي', 'ref'],
  ['ابيك تسويلي أغنية', 'topic'], ['هل تقدر تسوي أغنية لأمي', 'topic'], ['السلام عليكم ورحمة الله وبركاته ابي أغنية لبنتي', 'topic'], ['ابي أغنية عن رمضان', 'topic'], ['لحنها بصوت بنت', 'ref'],
  ['sing these lyrics:\nyou are my light\nforever', 'lyrics'], ['turn my poem into a song:\nyou are my light', 'lyrics'], ['turn this poem into a song', 'ref'], ['make a song with these lyrics:\nyou are my light\nforever', 'lyrics'],
];
const NO = ['ابي شيله', 'شيله من الصورة', 'سوي فيديو أغنية لأمي', 'سوي أغنية فيديو كليب', 'اكتب لي قصيدة عن الوطن', 'اكتب كلمات أغنية', 'ابي تطبيق اغاني', 'وش احسن اغنية؟', 'غني عن التعريف', 'هذا الرجل غني', 'لحن الأغنية جميل',
  'كيف اسوي اغنية؟', 'سوّ صورة لمغني', 'ابي رابط اغنية', 'make a song playlist app', 'write a song about rain', 'من غنى هذي الأغنية؟', 'ابي أعرف لحن الأغنية', 'ترجم هذه الأغنية', 'ابي شيل الخلفية',
  'لحنها جميل', 'لحنه حلو مرة', 'ابي اغنية اسمها يا طير', 'ابي أغنية قديمة لعبدالحليم', 'حط لي اغنية', 'ابي نشيد مكتوب', 'i want to find a song', 'make sense of this song', 'compose an email with this text', 'i want to listen to a song', 'put these words in a table', 'şarkıyı kim yaptı', '这首歌怎么做', 'यह गाना किसने बनाया', 'النشيد الوطني الإماراتي', ''];

test('١ الكاشف: ما يُفهم طلب أغنية وماذا يحمل، وما لا يُفهم — وصفر على مدوّنة التوجيه', () => {
  const { ask } = app();
  for (const [s, kind] of YES) { const r = ask(s); assert.ok(r, s); assert.equal(r.lyrics ? 'lyrics' : r.topic ? 'topic' : r.ref ? 'ref' : '', kind, s); }
  for (const s of NO) assert.equal(ask(s), null, s);
  const all = []; (function walk(x) { if (typeof x === 'string') all.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk); })(JSON.parse(read('tests/fixtures/route-corpus.json')));
  assert.ok(all.length > 250); assert.deepEqual(all.filter((s) => ask(s)), []);
});

test('٢ الكلمات تُؤخذ كما كتبها (بتشكيلها)، والنوع والصوت والجوّ من كلامه', () => {
  const { ask } = app();
  assert.equal(ask('لحّن هذي الكلمات:\nأُحِبُّها وَتَعْلَم\nصورة ودعوة؟').lyrics, 'أُحِبُّها وَتَعْلَم\nصورة ودعوة؟');
  assert.equal(ask('أُحِبُّها وَتَعْلَمُ أَنَّها في القَلْبِ ساكِنَة لحّنها لي').lyrics, 'أُحِبُّها وَتَعْلَمُ أَنَّها في القَلْبِ ساكِنَة');
  assert.equal(ask('سوّ شيلة لأخوي').type, 'shela'); assert.equal(ask('سوي نشيد ديني').type, 'nasheed'); assert.equal(ask('سوي أغنية أطفال').type, 'kids'); assert.equal(ask('سوي أغنية إعلان لمحلي').type, 'ad');
  assert.equal(ask('سوي أغنية حزينة بصوت بنت').voice, 'female'); assert.equal(ask('سوي أغنية حزينة بصوت بنت').mood, 'sad'); assert.equal(ask('make a song for my mom').type, 'pop');
});

test('١٣ لا يضيع بيت: بيت على سطر الطلب، والقصيدة في سطر واحد طويل، والوصف ليس بيتًا', () => {
  const { ask } = app(), L = (s) => ask(s).lyrics;
  assert.equal(L('لحّن هذي الكلمات احبّها وتعلم انها غاليه\nوما ترحل\nابد'), 'احبّها وتعلم انها غاليه\nوما ترحل\nابد');
  assert.equal(L('سوّ أغنية بهالكلمات يا دار زايد يا فخرنا\nيا موطن الأجداد\nيا عز'), 'يا دار زايد يا فخرنا\nيا موطن الأجداد\nيا عز');
  assert.equal(L('لحّن هذي الكلمات باللهجة الإماراتية:\nيا هلا\nيا مرحبا'), 'يا هلا\nيا مرحبا'); assert.equal(L('لحن هذي الكلمات لأمي موزة الغالية\nيا هلا\nيا مرحبا'), 'يا هلا\nيا مرحبا');
  const long = 'أُحِبُّها وَتَعْلَم أنها في القلب ساكنة وما ترحل '.repeat(7).trim(); assert.equal(L('ممكن تلحن لي هذي القصيدة ' + long), long);
  assert.equal(ask('هذا كلام طويل عن فيديو وأغنية وغيرها '.repeat(9)), null);
  assert.equal(ask('سوي أغنية لصاحبي خالد').mood, 'happy'); assert.equal(ask('سوي أغنية حب').mood, 'love');
});

test('١٤ «لحّنها» بعد قصيدة ألصقها هو: قصيدته لا تعليق المساعد؛ وملفّ نصّ مرفق: كلماته؛ وغيره من المرفقات للمسار العاديّ', () => {
  const poem = 'احبها وتعلم انها غاليه\nوما ترحل عن البال\nابد';
  const a = app({ projects: [{ id: 'p', messages: [{ role: 'user', content: poem }, { role: 'assistant', content: 'قصيدة جميلة وفيها إحساس عالٍ ومعانٍ صادقة، تحب أعدّل عليها شيئًا أو أكمّلها لك؟' }] }] });
  a.win.omranSongSend('لحّنها'); assert.equal(a.song().lyrics, poem);
  const f = app({ atts: [{ name: 'p.txt', isImage: false, text: poem }] }); assert.equal(f.win.omranSongSend('لحّن هذي القصيدة'), true); assert.equal(f.song().lyrics, poem); assert.equal(f.state.projects[0].messages[0].attachments.length, 1);
  assert.equal(app({ atts: [{ name: 'p.pdf', isImage: false, error: true, text: '⚠️ ما انقرأ' }] }).win.omranSongSend('لحّن هذي القصيدة'), false);
  assert.equal(app({ atts: [{ name: 'p.txt', isImage: false, text: poem }] }).win.omranSongSend('سوّ أغنية لأمي'), false);
});

test('١٥ كلمات أطول من الحدّ: تنبيه ولا قصّ ولا إرسال؛ وبطاقة حُذفت أثناء التلحين: أغنيتها تنزل، ومحادثة حُذفت: لا ack', async () => {
  const long = 'سطر من الكلام الجميل\n'.repeat(60).trim(), a = app(); a.win.omranSongSend('لحّن هذي الكلمات:\n' + long);
  assert.equal(a.song().lyrics, long); assert.equal(a.song().err, 'songELong'); a.card(a.song()).btn(AR.songMake).fire('click'); await new Promise((r) => setTimeout(r, 10)); assert.deepEqual(a.calls, []); assert.equal(a.song().err, 'songELong');
  for (const whole of [false, true]) {
    const b = app({ server: (c) => { if (c.op === 'create') { if (whole) b.state.projects.length = 0; else b.state.projects[0].messages.length = 0; return framed({ title: 'نور', lines: [{ t: 'سطر' }], ack: 1 }); } return J({ ok: true }); } });
    b.win.omranSongSend('لحّن هذي الكلمات:\nسطر أوّل جميل'); b.card(b.song()).btn(AR.songMake).fire('click'); await until(() => Object.keys(b.idb).length, 'حُفظت'); await new Promise((r) => setTimeout(r, 15));
    assert.equal(!!b.song('done'), !whole); assert.equal(b.calls.some((c) => c.op === 'ack'), !whole);
  }
  assert.match(read('js/app-04-i18n-state.js'), /tx\.onabort = \(\) => \{ db\.close\(\); rej\(tx\.error\); \};/);
});

test('١٦ كلام الناس كما يُكتب: نوع الطلب ونصّه الصحيح', () => {
  const { ask } = app(), P = 'يا دار زايد يا فخرنا\nيا موطن الأجداد\nيا عز';
  const REF = ['لحنها شيلة', 'لحنها نشيد', 'لحنها نشيد وطني', 'لحن هذي القصيدة شيلة حماسية', 'لحن هالكلمات أغنية حزينة', 'لحن هذي الكلمات لأمي', 'لحنها بصوت بنت وبأسلوب خليجي هادي', 'لحن لي هذي الكلمات بصوت بنت وبأسلوب خليجي هادي', 'لحن هالقصيدة على طريقة الشيلات القديمة',
    'لحن الكلمات اللي كتبتها لي قبل شوي بصوت حزين', 'لحن القصيدة السابقة وخلها حماسية بصوت رجال', 'لحنها لأمي', 'لحنها حق أمي', 'لحنها تكفى', 'لحنها يا عمران', 'لحنها الآن', 'لحنها مرة ثانية', 'لحنها هادي', 'لحنها بلحن حزين', 'لحنها بالخليجي', 'لحنها باللهجة الإماراتية', 'لحنها على طريقة الشيلات', 'لحنها وغنها', 'سوي منها شيلة',
    'سوي أغنية من هالكلمات', 'سوي أغنية بهالقصيدة', 'سوي شيلة من هالأبيات', 'ابي أغنية من هالكلمات', 'لحن لي أغنية من هالقصيدة', 'سوي أغنية من القصيدة اللي فوق', 'سوي أغنية بالكلمات اللي كتبتها', 'سوي أغنية منها'];
  for (const s of REF) { const r = ask(s); assert.ok(r && r.ref && !r.topic && !r.lyrics, s + ' ' + JSON.stringify(r)); }
  assert.equal(ask('لحنها شيلة').type, 'shela');
  const TOPIC = ['ابي أغنية حق أمي', 'ابي نشيد حق المدرسة', 'أبي أغنية لبنتي اسمها نورة', 'أبي أغنية جديدة لبنتي', 'أبي أغنية عن بيتنا القديم', 'أبي أغنية هدية لزوجتي', 'أبي أغنية فيها اسم موزة', 'أبي أغنية بلهجة إماراتية عن البحر', 'ابي اغنية أهديها لأمي', 'لحن لي أغنية عن البحر',
    'make a song about learning to play football', 'make a song my kids will remember', 'make a song to help my son learn the alphabet', 'i want a song to play at my wedding', 'make my wife a birthday song', 'i want to make a song for my dad', 'Annem için bir şarkı yap', 'Fais une chanson pour ma mère', 'Haz una canción para mi madre', 'Сделай песню для мамы', '给妈妈做一首歌', 'سوي أغنية لبنتي\nاسمها نورة\nعمرها ٥ سنين\nتحب القطط', 'سوي أغنية إعلان لمطعمي:\nالاسم: شاورما الدار\nالموقع: دبي\nالعرض: خصم', 'make a song for my daughter\nher name is Noora\nshe is 5\nshe loves cats', 'माँ के लिए गाना बनाओ', 'Buatkan lagu untuk ibu'];
  for (const s of TOPIC) { const r = ask(s); assert.ok(r && r.topic, s + ' ' + JSON.stringify(r)); }
  const NONE = ['من كتب كلمات أغنية الأماكن ومن لحنها؟', 'مين اللي غنى أغنية يا طيور الطايرة ومين لحنها', 'أحب أغنية الأماكن لمحمد عبده وخاصة لحنها', 'هذي الأغنية كلماتها حلوة بس ما عجبني لحنها', 'وش الفرق بين كتابة الشعر وبين تلحين الشعر؟', 'عندي سؤال عن حكم الموسيقى وحكم تلحين القصيدة', 'لحنها غلط', 'سمعت أغنية جديدة لحسين الجسمي\nمرة حلوة\nمين كاتبها ومين لحنها؟', 'صباح الخير\nعندي سؤال عن أغنية الأماكن\nمنو لحنها؟', 'أحب الأغاني القديمة\nوخاصة لحنها', 'make a song player', 'create a song request page for my wedding', 'create a song class in python', 'i need a song recommendation', 'make a song logo', 'لحنها يذكرني بأغنية قديمة',
    'make a translation of this song', 'make a summary of this song', 'make this song shorter', 'create a title for my song', 'i want to translate this song', 'i want to write a song', 'i need a synonym for melody', 'Bu şarkının çevirisini yap', 'Bu şarkı ne zaman yapıldı', 'Şarkı söylemeyi seviyorum', 'Сделай перевод этой песни', 'Buat lagu ini lebih pendek', 'यह गाना कब बना था', 'یہ گانا کب بنا تھا', 'এই গানের অনুবাদ করো', 'ആരാണ് ഈ പാട്ട് പാടിയത്', '写歌词', '我想唱歌', '帮我做一个歌单', '做这首歌的翻译', '写一篇关于这首歌的作文', '用Excel做曲线图', '唱歌好听的明星有哪些', 'sing along with these words of wisdom'];
  for (const s of NONE) assert.equal(ask(s), null, s);
  for (const v of ['ليت الزمان يرجع بنا يوم', 'ليلي طويل والقلب مشتاق لك', 'على البال يا أغلى من الروح', 'عن هواك ما أقدر أصبر يوم', 'لأمي اللي سهرت الليالي', 'لي خليل ما نسيته من سنين']) assert.equal(ask('لحن هذي الكلمات ' + v + '\n' + P).lyrics, v + '\n' + P, v);
  for (const d of ['أبيها حزينة وهادية بصوت بنت', 'اللي كتبتها لأمي', 'وخلها حماسية مثل الشيلات', 'بإيقاع خليجي سريع وحماسي', 'لحن حزين وهادي جدا', 'مع موسيقى عود هادية', 'كأغنية هادئة رومانسية', 'حزينة وهادية ومؤثرة', 'وشكرا لك مقدما']) assert.equal(ask('لحن هذي الكلمات ' + d + '\n' + P).lyrics, P, d);
  assert.equal(ask('لحن هذي الكلمات يا دار زايد قالوا عنك: أحلى دار\nيا موطن الأجداد').lyrics, 'يا دار زايد قالوا عنك: أحلى دار\nيا موطن الأجداد');
  for (const s of ['ابي أغنية من هذي الكلمات\n' + P, 'ابي اغنية كلماتها:\n' + P, 'لحنها\n' + P, P + '\nلحن هذي الكلمات بصوت بنت', P + '\nلحنها شيلة', P + '\nلحن لي هالقصيدة تكفى', P + '\nسوي منها شيلة', P + '\nسوي أغنية من هالكلمات', 'سوي أغنية لأمي\n' + P, 'هذي كلمات كتبتها لأمي، لحنها لي\n' + P]) assert.equal((ask(s) || {}).lyrics, P, s);
  assert.equal(ask('make a song with these lyrics you are my light\nforever and ever\nmy love').lyrics, 'you are my light\nforever and ever\nmy love');
  assert.equal(ask('make a song with these lyrics you are my light forever and ever my love').lyrics, 'you are my light forever and ever my love');
  assert.equal(ask('roses are red\nviolets are blue\nsugar is sweet\nmake a song from these lyrics').lyrics, 'roses are red\nviolets are blue\nsugar is sweet');
  for (const s of ['Haz una canción con esta letra:', 'Fais une chanson avec ces paroles :', 'Bu sözlerle bir şarkı yap:', 'Сделай песню на эти слова:', '用这些歌词做一首歌：', 'इन शब्दों से गाना बनाओ:', 'Buatkan lagu dengan lirik ini:', 'make a song from this:']) assert.equal(ask(s + '\nla la\nlu lu').lyrics, 'la la\nlu lu', s);
});

test('١٧ «لحّنها» بعد ردّ المساعد: القصيدة وحدها بلا تقديمه ولا سؤاله، وقصيدة المستخدم حين يكتفي بالتعليق', () => {
  const run = (u, w) => { const a = app({ projects: [{ id: 'p', messages: [{ role: 'user', content: u }, { role: 'assistant', content: w }] }] }); a.win.omranSongSend('لحّنها'); return a.song().lyrics; };
  const poem = 'يا دار زايد يا فخرنا\nيا موطن الأجداد والعز';
  assert.equal(run('اكتب لي قصيدة عن الدار\nوخلها قصيرة وجميلة جدًا', 'تفضّل قصيدتك:\n\n' + poem + '\n\nتحب أعدّل عليها؟'), poem);
  assert.equal(run('احبها وتعلم انها غاليه\nوما ترحل عن البال', 'قصيدتك جميلة!\nفيها إحساس صادق.\nتحب أعدّل عليها؟'), 'احبها وتعلم انها غاليه\nوما ترحل عن البال');
  const seq = (...c) => { const a = app({ projects: [{ id: 'p', messages: c.map((x, i) => ({ role: i % 2 ? 'assistant' : 'user', content: x })) }] }); a.win.omranSongSend('لحّنها'); return a.song().lyrics; };
  assert.equal(seq('اكتب لي قصيدة', poem, 'حلوة تسلم', 'الله يسلمك! سعيد إنها عجبتك، تحب أعدّل عليها شيء ثاني؟'), poem); assert.equal(seq('اكتب لي قصيدة', poem, 'شكرا', 'العفو!'), poem);
  assert.equal(seq(poem, 'قصيدة جميلة! أعجبني فيها:\n\n- **الصورة:** دار زايد\n- **الإحساس:** صادق\n- **الختام:** قويّ\n\nتحب أعدّل الوزن؟'), poem);
  const bayt = 'أُمِّي الَّتِي سَهِرَتْ لَيَالِيهَا لِأَجْلِي وَارْتَضَتْ بِالْقَلِيلِ مِنَ الْحَيَاةِ لِأَنْعَمَا'; assert.equal(run('اكتب لي قصيدة لأمي\nاسمها موزة وتحب الورد', bayt + '\n' + bayt), bayt + '\n' + bayt);
});

test('١٨ محادثة المالك (٢٦ ديسمبر): «سوها اغنيه» تفتح البطاقة بالقصيدة لا بالنوتة ولا بعناوين المقاطع', () => {
  const { ask } = app();
  for (const s of ['سوها اغنيه', 'سوها أغنية', 'سويها نشيد', 'خلها أغنية', 'خليها شيلة', 'حولها أغنية', 'حوّلها إلى أغنية', 'اعملها أغنية', 'ابيها اغنية', 'طلعها اغنيه', 'ابي اسمعها أغنية', 'ممكن تسويها أغنية؟', 'سوها أغنية بصوت بنت', 'سو القصيدة أغنية', 'حول القصيدة إلى أغنية', 'حول هذي الكلمات لأغنية', 'سوي هذي الكلمات أغنية', 'turn it into a song', 'make it a song', 'make this a song', 'sing it']) { const r = ask(s); assert.ok(r && r.ref && !r.topic, s + ' ' + JSON.stringify(r)); }
  assert.equal(ask('سوها شيلة').type, 'shela'); assert.equal(ask('سوها أغنية بصوت بنت').voice, 'female');
  for (const s of ['سوها فيديو', 'سوها أقصر', 'خلها أغنية الأماكن', 'حول الصورة إلى فيديو', 'ابيها تطبيق أغاني', 'خلها موقع أغاني', 'make it shorter', 'sing it like you mean it is an idiom?', 'حولها انجليزي', 'خلها قصيدة']) assert.equal(ask(s), null, s);
  const poem = 'يا حمرية الشارقة، يا درّةً تزهو على شطّ البحار\nفيكِ للغوص حكاياتٌ، وفي لؤلؤكِ مكنونُ الأسرار';
  const tune = 'أقترح لها لحن خليجي هادي.\n\n**١ · البداية هادية**\n\n♪ يا حَمريّة الشارقة\nدو ـ ري ـ مي ـ صول | صول ـ فا ـ مي ـ ري ـ دو\nمدّ «البحااار»\n\nالنغمات مسار مبدئي.';
  const song = 'ما عندي هنا أداة تطلعها بصوت، فجهّزتها لك:\n\n## 🎵 يا حمرية\n\n**[المذهب — يتكرّر]**\n\nيا حمرية يا حمرية\nيا دُرّة شطّ البحار\n\n**[المقطع الأول]**\n\nفيك للغوّاص حكاية\nواللآلي لك أسرار';
  const run = (last, ...c) => { const a = app({ projects: [{ id: 'p', messages: c.map((x, i) => (typeof x === 'string' ? { role: i % 2 ? 'assistant' : 'user', content: x } : x)) }] }); a.win.omranSongSend(last); return a.song().lyrics; };
  assert.equal(run('سوها اغنيه', 'عدل', poem, 'لحن هذي الكلمات', tune), poem);
  assert.equal(run('لحن هذي  الكلمات', 'عدل', poem, 'لحن هذي الكلمات', tune, 'سوها اغنيه', song), 'يا حمرية يا حمرية\nيا دُرّة شطّ البحار\n\nفيك للغوّاص حكاية\nواللآلي لك أسرار');
  assert.equal(run('سوها شيلة', 'لحن لي قصيدة', { role: 'assistant', _sys: 'song', content: 'x', cards: { kind: 'song', song: { id: 'sg1', state: 'done', lyrics: poem } } }), poem, 'بعد أغنية: كلماتها نفسها');
  const ai = fs.readFileSync(path.join(__dirname, '../api/ai.js'), 'utf8'), re = eval(/const SONG_ASK_RE = (\/.+?\/i);/.exec(ai)[1]);
  for (const s of ['سوها اغنيه', 'لحن هذي  الكلمات', 'ابي أغنية', 'غنها', 'sing it']) assert.ok(re.test(s), s);
  for (const s of ['كم سعر الذهب', 'ابي شغل', 'using python', 'لحنين الوطن', 'الأغنياء والفقراء']) assert.ok(!re.test(s), s);
  assert.equal(ai.split('+ SONG_NOTE').length - 1 + ai.split('+= SONG_NOTE').length - 1, 2, 'تصل كلّ المزوّدين في الوضعين');
});

test('٣ الإرسال: بطاقة بلا خصم، والضيف لا يفقد نصّه، والصورة المرفقة ووضع الوكيل ليسا أغنية', async () => {
  const a = app(); assert.equal(a.win.omranSongSend('وش أخبارك'), false); assert.equal(a.state.projects.length, 0);
  assert.equal(a.win.omranSongSend('لحّن هذي الكلمات:\nسطر أوّل\nسطر ثاني'), true);
  const [u, m] = a.state.projects[0].messages;
  assert.equal(u.role, 'user'); assert.equal(m._sys, 'song'); assert.ok(m.content); assert.equal(m.cards.song.state, 'form'); assert.equal(m.cards.song.lyrics, 'سطر أوّل\nسطر ثاني');
  assert.deepEqual(a.calls, [], 'لا نداء ولا خصم قبل ضغطته');
  const g = app({ token: '' }); g.prompt.value = 'سوّ أغنية لأمي'; assert.equal(g.win.omranSongSend('سوّ أغنية لأمي'), true); assert.equal(g.log.login, 1); assert.equal(g.prompt.value, 'سوّ أغنية لأمي'); assert.equal(g.state.projects.length, 0);
  assert.equal(app({ atts: [{ isImage: true }] }).win.omranSongSend('سوّ أغنية لأمي'), false);
  const ag = app(); ag.win.__agentModeOn = true; assert.equal(ag.win.omranSongSend('سوّ أغنية لأمي'), false);
});

test('٤ تعديل رسالة سابقة يستبدل ما بعدها، و«لحّنها» تأخذ آخر كلمات في المحادثة', () => {
  const mk = () => [{ id: 'p', messages: [{ role: 'user', content: 'اكتب قصيدة' }, { role: 'assistant', content: '**يا دار زايد يا فخر**\nيا موطن الأجداد' }] }];
  const a = app({ projects: mk() }); a.win.omranSongSend('لحّنها');
  assert.equal(a.song().lyrics, 'يا دار زايد يا فخر\nيا موطن الأجداد');
  const b = app({ projects: mk() }); b.win.__chatEditRequest = { projectId: 'p', index: 0 }; b.win.omranSongSend('سوّ أغنية لأمي');
  assert.equal(b.state.projects[0].messages.length, 2); assert.equal(b.win.__chatEditRequest, null);
});

test('٥ فكرة ← كلمات مجّانًا في البطاقة، والسعر على الزرّ من الخادم (والمالك بلا سعر)', async () => {
  const a = app({ server: (c) => (c.op === 'write' ? J({ title: 'سلامتك', to: 'أمي موزة', lyrics: 'سطر أوّل\nسطر ثاني' }) : null) });
  a.win.omranSongSend('سوّ أغنية لأمي موزة'); assert.equal(a.song().state, 'writing');
  await until(() => a.song().state === 'form', 'كُتبت'); assert.equal(a.song().lyrics, 'سطر أوّل\nسطر ثاني'); assert.equal(a.song().to, 'أمي موزة');
  assert.match(a.card(a.song()).btn(AR.songMake).textContent, /20/);
  const o = app({ owner: true }); o.win.omranSongSend('لحّن هذي الكلمات:\nسطر أوّل'); assert.equal(o.card(o.song()).btn(AR.songMake).textContent, AR.songMake);
});

test('٦ التلحين: المعرّف يُحفظ قبل الإرسال، والنتيجة رسالة جديدة بلا بايتات، والصوت على الجهاز ثمّ ack', async () => {
  let seen = null;
  const a = app({ server: (c) => { if (c.op === 'create') { seen = Object.assign({}, a.song()); return framed({ title: 'نور', lines: [{ t: 'سطر', s: 1 }], id: 'f'.repeat(20), ack: 1, type: 'gulf' }); } return J({ ok: true }); } });
  a.win.omranSongSend('لحّن هذي الكلمات:\nسطر أوّل جميل\nسطر ثاني'); a.card(a.song()).btn(AR.songMake).fire('click');
  await until(() => a.song('done'), 'النتيجة'); await until(() => a.calls.some((c) => c.op === 'ack'), 'ack');
  assert.equal(seen.state, 'working'); const cr = a.calls.find((c) => c.op === 'create').body; assert.equal(seen.job, cr.job); assert.equal(cr.confirmed, true);
  const d = a.song('done'), msgs = a.state.projects[0].messages; assert.equal(msgs.length, 3); assert.equal(msgs[2]._sys, undefined, 'وسم المحتوى المولَّد يبقى');
  assert.equal((await a.idb['song-' + d.id]).size, 4000); assert.ok(!/data:|base64/.test(JSON.stringify(msgs)) && JSON.stringify(d).length < 600);
  assert.equal(a.song('form').made, 1); assert.deepEqual(Object.keys(a.ls), []);
  assert.match(a.card(a.song('form')).btn(AR.songAgain).textContent, /20/);
});

test('٧ لا تأكيد استلام إن لم يُحفظ الصوت (نقاطه ترجع)، والخطأ يعيد البطاقة بكلماته ونصّ من عندنا', async () => {
  const a = app({ idbDown: true, server: (c) => (c.op === 'create' ? framed({ title: 'x', lines: [], ack: 1 }) : J({})) });
  a.win.omranSongSend('لحّن هذي الكلمات:\nسطر أوّل جميل'); a.card(a.song()).btn(AR.songMake).fire('click'); await until(() => a.song('done'), 'وصلت'); assert.ok(!a.calls.some((c) => c.op === 'ack'));
  for (const [code, err, key] of [[422, 'song_blocked', 'songEBlocked'], [402, 'points_insufficient', 'songEPoints'], [503, 'unavailable', 'songEFail'], [429, 'song_busy', 'songEBusy'], [422, 'song_quran', 'songEQuran']]) {
    const b = app({ server: () => J({ error: err, message: 'Gemini says no' }, code) });
    b.win.omranSongSend('لحّن هذي الكلمات:\nسطر أوّل جميل'); const c = b.card(b.song()); c.btn(AR.songMake).fire('click');
    await until(() => b.song().err, err); assert.equal(b.song().state, 'form'); assert.equal(b.song().lyrics, 'سطر أوّل جميل'); assert.equal(b.song().err, key);
    const txt = b.card(b.song()).textContent; assert.ok(txt.includes(AR[key].split('{')[0]) && !txt.includes('Gemini')); assert.equal(b.calls.filter((x) => x.op === 'create').length, 1);
  }
});

test('٨ انقطع الردّ: يُسأل عن المعرّف نفسه ويُسترجع الصوت — ولا توليد ثانٍ', async () => {
  let n = 0;
  const a = app({ server: (c) => {
    if (c.op === 'create') return new Error('network');
    if (c.op === 'status') return ++n < 3 ? J({ state: 'running' }) : J({ state: 'done', id: 'e'.repeat(20), title: 'نور', lines: [{ t: 'سطر' }], ack: 1 });
    return c.op === 'audio' ? new Response(Buffer.alloc(3000, 1)) : J({ ok: true });
  } });
  a.win.omranSongSend('لحّن هذي الكلمات:\nسطر أوّل جميل'); a.card(a.song()).btn(AR.songMake).fire('click'); await until(() => a.song('done'), 'استُرجعت');
  assert.equal(a.calls.filter((c) => c.op === 'create').length, 1); const job = a.calls[0].body.job; assert.ok(a.calls.filter((c) => c.op === 'status').every((c) => c.body.job === job));
});

test('٩ إعادة الفتح: الجهاز الذي طلب يكمل، وجهاز آخر لا يسأل ولا يكرّر، والمجهول يعود للبطاقة', async () => {
  const p = () => [{ id: 'p', messages: [{ role: 'assistant', content: 'x', cards: { kind: 'song', song: { id: 'sgA', state: 'working', job: 'a'.repeat(24), t0: Date.now(), lyrics: 'سطر أوّل جميل', type: 'gulf', voice: 'male', mood: 'happy' } } }] }];
  const a = app({ projects: p(), server: () => J({ state: 'unknown' }) }); a.ls['aiapp_song_' + 'a'.repeat(24)] = '1'; a.card(a.song());
  await until(() => a.song().state === 'form', 'حُسمت'); assert.equal(a.song().err, 'songELost'); assert.ok(!a.calls.some((c) => c.op === 'create'));
  const b = app({ projects: p() }); b.card(b.song()); await new Promise((r) => setTimeout(r, 20)); assert.deepEqual(b.calls, []); assert.equal(b.song().state, 'working');
  const old = p(); old[0].messages[0].cards.song.t0 = Date.now() - 3600e3; const c = app({ projects: old }); c.card(c.song()); assert.equal(c.song().state, 'form');
});

test('١٠ البطاقة المرسومة ثانية هي العقدة نفسها (الصوت والكتابة لا ينقطعان)، وتوزيع الأسطر داخل المدّة', () => {
  const a = app(); a.win.omranSongSend('لحّن هذي الكلمات:\nسطر أوّل'); assert.equal(a.card(a.song()), a.card(a.song()));
  const S = a.win.__omranSong.starts, l = [{ t: 'قصير' }, { t: 'سطر أطول بكثير من الأوّل' }, { t: 'ختام' }], s = S({ lines: l }, 60);
  assert.ok(s[0] > 0 && s[0] < s[1] && s[1] < s[2] && s[2] < 60); assert.deepEqual([...S({ lines: [{ t: 'a', s: 2 }, { t: 'b', s: 5 }] }, 60)], [2, 5]);
});

test('١١ الربط: قبل مصنّف الوسائط، وبحجز مكان البطاقة، وإيقاف الأغنية مع كلام التطبيق، وبلا «إعادة» تمسح أغنية مدفوعة', () => {
  const s = read('js/app-09-attach.js'), i = s.indexOf("window.omranSongSend(text)) return;"); assert.ok(i > 0 && i < s.indexOf('let __mediaLane = null;')); assert.equal(s.split('omranSongSend(text)').length, 2);
  const c = read('js/app-37-cards.js'); assert.match(c, /cards\.kind === 'office' \|\| cards\.kind === 'song'\) && window\.__omLateReady === false/); assert.match(c, /return window\.omranSongCard\(cards\.song\)/);
  assert.match(read('js/app-02-tts.js'), /typeof window\.omranSongPause === 'function'\) window\.omranSongPause\(\)/); assert.match(read('js/app-04-i18n-state.js'), /!\(m\.cards && m\.cards\.kind === 'song'\)\)\{/);
  assert.ok(require('../api/_lib/bundle-core.js').LATE_PARTS.includes('app-45-song.js'));
});

test('١٢ ١٤ لغة: كلّ مفتاح تستعمله البطاقة موجود، بمتغيّراته، بلا اسم مزوّد، و«سوّ مثلها» تُفهم بكلّ لغة', () => {
  const used = [...new Set((SRC.match(/'song[A-Z][A-Za-z]+'/g) || []).map((x) => x.slice(1, -1)))]; const dyn = ['Gulf', 'Shela', 'Nasheed', 'Kids', 'Pop', 'Ad'].map((x) => 'songT' + x).concat(['Male', 'Female', 'Group'].map((x) => 'songV' + x), ['Happy', 'Calm', 'Love', 'Sad', 'Strong'].map((x) => 'songM' + x));
  const EN = dict('en'), { ask } = app(); assert.ok(used.length > 40);
  for (const l of ['ar', 'en'].concat(LANGS)) {
    const d = dict(l); assert.deepEqual(Object.keys(d).sort(), Object.keys(EN).sort(), l);
    for (const k of used.concat(dyn)) if (!['songT', 'songV', 'songM'].includes(k)) assert.ok(d[k], l + ':' + k);
    for (const k in EN) assert.deepEqual((d[k].match(/\{\w\}/g) || []).sort(), (EN[k].match(/\{\w\}/g) || []).sort(), l + ':' + k);
    assert.ok(!/gemini|google|lyria|openai|claude|groq/i.test(JSON.stringify(d))); const r = ask(d.songSeed + ' موزة'); assert.ok(r && r.topic, l + ': ' + d.songSeed);
  }
  assert.ok(!/gemini|google|lyria|innerHTML/i.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')));
});
