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

const { app, J, framed, until } = require('./_song-app.cjs');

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
  const ai = fs.readFileSync(path.join(__dirname, '../api/ai.js'), 'utf8'), N = require('../api/_lib/song-note.js'), re = N.SONG_ASK_RE;
  for (const s of ['سوها اغنيه', 'لحن هذي  الكلمات', 'ابي أغنية', 'غنها', 'sing it']) assert.ok(re.test(s), s);
  for (const s of ['كم سعر الذهب', 'ابي شغل', 'using python', 'لحنين الوطن', 'الأغنياء والفقراء']) assert.ok(!re.test(s), s);
  assert.equal(ai.split('+ SONG_NOTE').length - 1 + ai.split('+= SONG_NOTE').length - 1, 2, 'تصل كلّ المزوّدين في الوضعين');
});

test('١٩ محادثة المالك (٢٧ ديسمبر): قصيدة كاملة ثمّ «سولي اغنيه بالعود  والصوت إماراتي» في آخرها تفتح البطاقة، و«ابدا» بعدها كذلك', () => {
  const { ask } = app(), P = 'ياني جواب لريحها خن\nمن دهن عود ومن رياحين\n\nخليتني يازين ف اطعن\nحتى كراي فارق العين\n\nقمت انشد العراف بعلن\nقالوا طبيبك في أم القيوين';
  const HEAD = 'هذي الكلمات اللي في الفيديو كاملة:\n\n*العنوان اللي فوق:*\nطبيبك في أم القيوين\n\n*القصيدة:*\n\n', TAIL = 'سولي اغنيه بالعود  والصوت إماراتي', his = HEAD + P + ' ' + TAIL;
  for (const s of [his, HEAD + P + '\n' + TAIL, HEAD + P + '\n\n' + TAIL, P + ' ' + TAIL, P + '\nسوي اغنية', P + '\nابي اغنية بصوت رجال', P + ' سويلي منها شيلة', P + '\nلحن هذي الكلمات بالعود', HEAD + P + '\nلحنها']) { const r = ask(s); assert.ok(r, s.slice(-40)); assert.equal(r.lyrics, P, s.slice(-40)); assert.ok(!r.topic && !r.ref); }
  const r = ask(his); assert.deepEqual([r.type, r.voice, r.mood, r.oud], ['gulf', 'male', 'happy', true]); assert.equal(ask(P + ' سولي اغنيه حزينه بصوت بنت').voice, 'female'); assert.equal(ask(P + '\nسولي اغنيه حزينه').mood, 'sad'); assert.equal(ask('أحب دبي وأهلها الطيبين\nوحب الدار يسري في الشرايين\nوأهلها للضيف سباقين\nوقلوبهم بيض وصافين\nسوي اغنية').mood, 'love', 'لم يصف الجوّ: من قصيدته');
  for (const s of ['اكتب لي ايميل\nللشركة عن التأخير\nوخله رسمي وقصير\nوبعدها\nسوي أغنية', P + '\nسوي فيديو', P + '\nسوي لها صورة بالعود', P, P + '\nشو رايك فيها؟', P + '\nعلى ألف لحن وألف عود', 'ترجم هالقصيدة\n' + P]) assert.equal(ask(s), null, s.slice(-50));
  assert.equal(ask('سوي أغنية عن العود والبخور').oud, false); assert.equal(ask('سوي أغنية لأمي مع عود').oud, true);
  const no1 = '«طبيبك في أم القيوين»؛ بالعود وصوت رجالي إماراتي دافي. ما أقدر أطلع تسجيل الأغنية هنا؛ أداة توليد الغناء مو متاحة لي.\nهذا وصف التلحين:\n> غنِّ النص المرفق كاملًا\n> قمت انشد العراف بعلن\n> قالوا طبيبك في أم القيوين', no2 = 'ما أقدر أبدأ توليد الصوت فعليًا؛ أداة الأغاني مو متاحة لي هنا. افتح ميزة الأغاني:\nصوت رجالي إماراتي دافي، عود شرقي\nجلسة طرب خليجية هادية';
  const run = (last, ...c) => { const a = app({ projects: [{ id: 'p', messages: c.map((x, i) => (typeof x === 'string' ? { role: i % 2 ? 'assistant' : 'user', content: x } : x)) }] }); return a.win.omranSongSend(last) ? a.song() : null; };
  const g = run('ابدا', his, no1); assert.equal(g.lyrics, P); assert.equal(g.oud, 2, 'v-song-oud-first'); for (const s of ['لحن هذي الكلمات', 'سوها اغنيه']) assert.equal(run(s, his, no1, 'ابدا', no2).lyrics, P, s);
  assert.equal(run('ابدا', his, { role: 'assistant', _sys: 'song', content: 'أغنيتك', cards: { kind: 'song', song: { id: 'sg1', state: 'form', lyrics: P } } }).lyrics, P, 'v-song-here: البطاقة تنفتح ثانية، لا يجيب المساعد «ما أنشأت بطاقة»'); assert.equal(run('ابدا', 'كم سعر الذهب', 'السعر اليوم ٣٠٠'), null); assert.equal(run('نعم', P + ' ' + TAIL, 'السعر اليوم ٣٠٠'), null);
});

test('٢٠ المحادثة الرئيسيّة تعرف أنّ التطبيق يغنّي، و«بالعود» تصل صانع الأغنية', async () => {
  const N = require('../api/_lib/song-note.js'), chat = read('api/_lib/chat.js'), u = (c) => ({ role: 'user', content: c }), as = { role: 'assistant', content: 'x' };
  assert.ok(N.turnNote('قالوا طبيبك في أم القيوين سولي اغنيه بالعود', []).includes('لا تقل إنّه لا توجد أداة')); assert.ok(N.turnNote('ابدا', [u('سولي اغنيه'), as, u('ابدا')])); assert.equal(N.turnNote('ابدا', [u('كم سعر الذهب'), as, u('ابدا')]), ''); assert.equal(N.turnNote('كم سعر الذهب', []), '');
  assert.equal(chat.split("require('./song-note.js').turnNote(lastUserText, messages)").length, 2); assert.ok(chat.includes('.concat(__songNote ? [__songNote] : [])'), 'ذيل الدور'); assert.ok(chat.includes("/* v-gulf-lexicon */ + __songNote"), 'السلسلة المجّانيّة');
  for (const x of ['لا تبحث عنها في الويب ولا بأيّ أداة', 'ولا تسأل من كتبها', 'ولا تقترح بدلها', 'وإن كان يسأل هو عن أغنية أو شاعر']) assert.ok(N.turnNote('ونتي ونات معتلي\nسولي اياها اغنيه', []).includes(x), x); assert.ok(chat.includes('ولا لقصيدة أو كلمات أغنية ألصقها'), 'قاعدة البحث');
  const a = app({ server: () => J({ error: 'x' }, 500) }); a.win.omranSongSend('سوّ أغنية بالعود بهالكلمات:\nيا دار زايد يا فخرنا\nيا موطن الأجداد'); a.card(a.song()).btn(AR.songMake).fire('click'); await until(() => a.calls.some((c) => c.op === 'create'), 'أُرسلت'); assert.equal(a.calls.find((c) => c.op === 'create').body.oud, 2);
});

test('٢١ القصيدة تُميَّز عن الكلام قبلها، ولا يضيع منها بيت ولا يبقى فيها من الطلب شيء', () => {
  const { ask } = app(), L = (s) => (ask(s) || {}).lyrics, P = 'الفجر لاح وبان نوره\nيا دار زايد يا فخرنا\nيا موطن الأجداد والعز\nفيك الكرم والطيب عندنا';
  for (const s of ['السلام عليكم ورحمة الله\nكيف حالك اليوم يا مها\nسوي أغنية عن دبي', 'أمي عمرها ستين سنة\nتحب الورد والقهوة\nسوي أغنية لأمي', 'زوجتي سارة\nتزوجنا قبل عشر سنين\nوعندنا ولدين\nسوي أغنية بمناسبة زواجنا', 'صمم لي لعبة سيارات\nفيها ثلاث مراحل\nوسوي أغنية حماسية للخلفية', 'Build a snake game\nwith three levels\nmake a song for the intro', 'السادة الشركة المحترمين\nتحية طيبة وبعد\nنود اعلامكم بتاخر الشحنة\nوشكرا لتعاونكم\nسوي أغنية بالعود', 'ابي أغنية بلادي', 'أبي شيلة بدونك', 'يا نجمة تلمع في سماها\nالقلب متعلق بهواها\nأحبك موت يا مها سولي أغنية', 'تعبت انطر على بابك\nوقلبي ذاب من غيابك\nتعال ابيك الحين سولي أغنية']) assert.equal(ask(s), null, s);
  for (const q of ['على قدر أهل العزم تأتي العزائم\nوتأتي على قدر الكرام المكارم\nوتعظم في عين الصغير صغارها\nوتصغر في عين العظيم العظائم', 'أراك عصي الدمع شيمتك الصبر\nأما للهوى نهي عليك ولا أمر\nبلى أنا مشتاق وعندي لوعة\nولكن مثلي لا يذاع له سر']) assert.equal(L(q + '\nسوي أغنية لأبوي'), q);
  for (const q of ['كلماتي تقول: احبك\nيا ساكن وسط عيني\nوالله انا احبك\nلا تبعد وتخليني', 'هذي نصيبي من الدنيا وأقول:\nيا ليت الأيام ترجع لي\nواشوف وجهك مع الفجر']) assert.equal(L(q + '\nلحنها'), q);
  assert.equal(L('لحن هذي الكلمات بالناي ناديتك يا حبيبي وما سمعت ندائي\nيا دار زايد يا فخرنا'), 'بالناي ناديتك يا حبيبي وما سمعت ندائي\nيا دار زايد يا فخرنا');
  for (const s of ['const a = 1;\nconst b = 2;\nconsole.log(a + b);\nreturn a;\nسوي أغنية', 'خبز\nحليب\nبيض\nجبن\nسوي أغنية', 'شكرا على المساعدة امس\nالكود اشتغل تمام الحمدلله\nسوي أغنية بصوت بنت', 'ذهب ٢٤ بسعر ٣٠٠\nذهب ٢٢ بسعر ٢٨٠\nذهب ٢١ بسعر ٢٦٠\nذهب ١٨ بسعر ٢٢٠\nسوي أغنية', 'يا ليل طول على الساهر\nويا نجم خفف من نورك\nالقلب من هجرهم حاير\nيا عازف العود سوي لحن حزين']) assert.equal(ask(s), null, s);
  for (const f of ['الفرح زار البيوت وغنى', 'سود العيون اللي سبنا', 'أبيات شعري لك هدايا', 'أبي أشوفك كل ليله', 'سوالف الليل والسهر', 'ممكن انسى كل شي']) { const q = f + P.slice(P.indexOf('\n')); assert.equal(L(q + ' سولي اغنيه بالعود'), q, f); }
  assert.equal(L('الشاعر: راشد الخضر\n' + P + '\nسوي أغنية'), P); assert.equal(L('قال القلب: يا عيني لا تنامين\n' + P + '\nسوي أغنية'), 'قال القلب: يا عيني لا تنامين\n' + P);
  for (const q of ['هذي دموعي تنادي وتقول:\nيا ليت الايام ترجع لي\nواشوف وجهك مع الفجر\nيا نور عمري ويا ظلي', 'المذهب:\nيا دار زايد يا فخرنا\nيا موطن الأجداد والعز\n\nالأبيات:\nفيك الكرم والطيب يسكن\nوفيك المجد ما يهتز']) assert.equal(L(q + '\nلحنها'), q);
  for (const x of ['الحين سولي أغنية', 'يا مها سولي أغنية', 'بالعود سولي أغنية', 'وسوي أغنية']) assert.equal(L(P + '\n' + x), P, x);
  for (const x of ['تقدر تسوي لي أغنية؟', 'هل تقدر تسوي أغنية', 'هذي الكلمات سولي منها أغنية', 'هذي قصيدتي سولي أغنية', 'فضلا سولي أغنية', 'سولي اغنية بدون موسيقى', 'سولي أغنية بالربابة', 'سولي أغنية من هالقصيدة', 'سجل اغنيه بالعود', 'سوها اغنية', 'سولي أغنية بهالكلمات', 'سولي اغنيه فيها عود', 'لحن هذي الكلمات بالعود']) for (const j of [' ', '\n', '، ']) assert.equal(L(P + j + x), P, JSON.stringify(j + x));
  for (const x of ['سوها أغنية بالعود', 'لحنها بالعود', 'حوّل القصيدة إلى أغنية بالعود', 'ابي اغنية بالعود', 'سولي اغنيه بالعود ؟']) { assert.equal(L(P + '\n' + x), P, x); assert.equal(ask(P + '\n' + x).oud, true, x); }
  const v = 'قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ\nبِسِقْطِ اللِّوَى بَيْنَ الدَّخُولِ فَحَوْمَلِ\nفَتُوضِحَ فَالْمِقْرَاةِ لَمْ يَعْفُ رَسْمُهَا\nلِمَا نَسَجَتْهَا مِنْ جَنُوبٍ وَشَمْأَلِ'; assert.equal(L(v + ' سولي اغنيه بالعود'), v);
});

test('٢٢ «لحّن هذي الكلمات» و«ابدا» بعد ردّ المساعد: الكلمات وحدها، بلا إرشاده ولا وصفه، ووصف الأغنية يبقى', () => {
  const P = 'يا أمي يا نور البيت\nيا ريحة العود والهيل\nقلبي بحبك ما دريت\nإنك صباحي والليل', HIS = 'ياني جواب لريحها خن\nمن دهن عود ومن رياحين\nخليتني يازين ف اطعن\nحتى كراي فارق العين';
  const run = (last, ...c) => { const a = app({ projects: [{ id: 'p', messages: c.map((x, i) => ({ role: i % 2 ? 'assistant' : 'user', content: x })) }] }); return a.win.omranSongSend(last) ? a.song() : null; };
  const G = 'اكتب «لحّن هذي الكلمات» فتفتح بطاقة الأغنية.', no = 'أداة الأغاني مو متاحة لي هنا.';
  for (const as of ['تفضّل كلماتك:\n\n' + P + '\n\n' + G, 'ما أقدر أطلع تسجيل صوتي هنا، لكن هذي كلمات الأغنية:\n\n' + P, P + '\n\n' + no]) assert.equal(run('لحّن هذي الكلمات', 'اكتب لي كلمات أغنية لأمي', as).lyrics, P, as);
  const love = 'يا ساكن القلب من سنين\nما أقدر أنسى صوتك الحنون\nلو تغيب الشمس والعين\nيبقى خيالك في العيون'; assert.equal(run('لحن هذي الكلمات', 'اكتب لي قصيدة حب', love).lyrics, love);
  for (const as of ['كلماتك جاهزة للتلحين بالعود 🎵\n' + G, 'كلماتك جاهزة، وبتطلع بالعود وصوت إماراتي 🎵\n\n' + G, 'اكتب:\n\n**لحّن هذي الكلمات**\n\nوتفتح لك بطاقة الأغنية، وإن ما ظهرت حدّث الصفحة.', no]) { const r = run('لحّن هذي الكلمات', HIS + '\nسولي اغنيه بالعود بصوت بنت', as); assert.deepEqual([r.lyrics, r.oud, r.voice], [HIS, 2, 'female'], as); }
  assert.equal(run('ابدا', HIS + ' سولي اغنيه بالعود', no, 'ابدا', 'ما أقدر أبدأ؛ ' + no).lyrics, HIS);
  for (const [last, as] of [['ابدا', 'ما أقدر ألحن أغنية هنا، لكن أقدر أسوي لك بطاقة تهنئة. تبيني أسويها؟'], ['نعم', 'هذي نسخة معدّلة من الأغنية، أعتمدها؟']]) assert.equal(run(last, HIS + ' سولي اغنيه', as), null, as);
  const sea = 'البحر يهمس للشواطئ\nوالموج يحكي عن غيابك\nأنا هنا وحدي أنادي\nوالليل يسمع كل شيء'; assert.equal(run('لحن هذي الكلمات', HIS + '\nلحنها', 'تم', 'اكتب لي قصيدة عن البحر', sea).lyrics, sea, 'الأحدث لا قصيدته القديمة');
  const wife = 'يا نور عيني يا حياتي\nإنتي مميزة وصوتك أغنية\nلحّن هذي الكلمات لي\nيا أجمل هدايا هالدنية'; assert.equal(run('لحن هذي الكلمات', 'اكتب لي قصيدة لزوجتي', 'تفضّل:\n\n' + wife + '\n\nتبي أعدّل عليها؟').lyrics, wife);
  const N = require('../api/_lib/song-note.js'), u = (c) => ({ role: 'user', content: c }), S = require('../api/_lib/song.js'), b = (type, oud) => S.buildPrompt({ sections: [{ tag: 'Verse', lines: ['ا ب'] }], type, voice: 'male', mood: 'calm', oud });
  assert.ok(N.turnNote('ابدا', [u('سولي اغنيه'), u('ابدا'), u('ابدا')])); assert.ok(N.turnNote('ابدا', [{ role: 'user', parts: [{ text: 'سولي اغنيه' }] }, { role: 'user', parts: [{ text: 'ابدا' }] }]));
  for (const s of ['سوي شيلة لأبوي', 'سولي شيله', 'غني لي', 'غني بصوتك', 'شيله بصوت حزين']) assert.ok(N.turnNote(s, []), s);
  assert.match(b('gulf', true), /العود يقود/); assert.match(b('shela', true), /العود بارز/); assert.doesNotMatch(b('nasheed', true), /oud|عود/); assert.doesNotMatch(b('pop', false), /عود/);
});

test('٢٣ الأحدث يُغنّى لا القديم: أغنية جديدة أو مكمَّلة من المساعد بعد أغنية سابقة، وصوت صريح يغلب، وطلب أغنية أخرى للمساعد', () => {
  const R = 'يا نور عيني يا سماها\nيا نجمة الليل وضياها\nروحي تهيم في هواها', MORE = 'يا زين طلتها وحلاها\nوالقلب ما يعشق سواها\nوالعين تسهر في رضاها', G = 'اكتب «لحّن هذي الكلمات» وتفتح لك بطاقة الأغنية.';
  const card = { role: 'assistant', _sys: 'song', content: 'أغنيتك', cards: { kind: 'song', song: { id: 'sg1', state: 'done', lyrics: R } } };
  const last = (say, ...c) => { const a = app({ projects: [{ id: 'p', messages: c.map((x, i) => typeof x === 'string' ? { role: i % 2 ? 'assistant' : 'user', content: x } : x) }] }); assert.ok(a.win.omranSongSend(say)); const m = a.state.projects[0].messages; return m[m.length - 1].cards.song; };
  const V1 = 'يا بحر يا صاحب الأسرار\nخذني معاك وين ما تروح\nقلبي من الشوق مثل النار\nوالموج يداوي كل الجروح', V2 = 'يا موج هات الأماني لي\nوخذ من عيوني كل دمعة\nطيف الحبايب على بالي\nنوّر حياتي مثل الشمعة';
  const free = 'البحر يهمس للشواطئ والسما\nوالموج يحكي عن غيابك من زمان\nأنا هنا وحدي أنادي من هواك\nوالليل يسمع كل شيء ويبتسم';
  assert.equal(last('لحن هذي الكلمات', 'لحن هذي الكلمات:\n' + R, card, 'اكتب لي كلمات أغنية عن البحر', 'تفضل:\n\n[المقطع الأول]\n' + V1 + '\n\n[اللازمة]\n' + V2 + '\n\n' + G).lyrics.replace(/\n+/g, '\n'), V1 + '\n' + V2);
  assert.equal(last('لحن هذي الكلمات', 'لحن هذي الكلمات:\n' + R, card, 'اكتب لي قصيدة عن البحر', 'هذي قصيدة عن البحر، واكتب «لحّن هذي الكلمات» لتلحينها:\n\n' + free).lyrics, free);
  assert.equal(last('لحن هذي الكلمات', R + '\nلحنها', card, 'زيد على الأغنية أبيات', 'تفضل:\n\n' + R + '\n' + MORE + '\n\n' + G).lyrics, R + '\n' + MORE);
  const no = 'ما أقدر أسوي تسجيل صوتي، بس رتبت لك القصيدة وكملتها:\n\n' + R + '\n' + MORE, s = last('لحنها بصوت رجال', R + '\nلحنها بصوت بنت حزينه', no);
  assert.deepEqual([s.lyrics, s.voice], [R + '\n' + MORE, 'male']); assert.equal(last('لحن هذي الكلمات', R + '\nلحنها', no).lyrics, R + '\n' + MORE);
  const { ask } = app(), L = (x) => (ask(x) || {}).lyrics, P = 'أراك عصي الدمع شيمتك الصبر\nأما للهوى نهي عليك ولا أمر\nبلى أنا مشتاق وعندي لوعة\nولكن مثلي لا يذاع له سر';
  for (const x of ['مثلها عن الوطن', 'بكلمات ثانية', 'بكلمات جديدة', 'ثانية بنفس القافية', 'على نفس الوزن عن أمي', 'بس غير الكلمات', 'وكمل القصيدة', 'وزيد عليها بيتين', 'بعد ما تصحح الاخطاء', 'وترجمها للانجليزي', 'بالانجليزي']) assert.equal(ask(P + '\nسوي أغنية ' + x), null, x);
  for (const x of ['', ' بالعود', ' لأبوي', ' عن الحب', ' بصوت بنت', ' حزينة', ' من هالكلمات', ' لو سمحت', ' بالعود والصوت إماراتي']) assert.equal(L(P + '\nسوي أغنية' + x), P, x);
  for (const x of ['ابي تصحح لي الاملاء في هالقصيدة:', 'شو رأيك في قصيدتي', 'ممكن تترجم هالشعر']) assert.equal(ask(x + '\n' + P + '\nسوي أغنية'), null, x); assert.equal(L(P + '\nوبعدين سوي أغنية'), P);
  for (const x of ['بالعود والناي نبتدي الليله\nيا دار زايد يا فخرنا\nيا موطن الأجداد', 'بالعود اشدي يا غناتي\n' + R, 'بالعود والطيب والبخور نستقبل ضيوفنا']) assert.equal(L('لحن هذي الكلمات ' + x), x);
  for (const x of ['لحنها بالعود جميل', 'لحنها على العود حلو', 'لحنها بدون موسيقى أحلى', 'ابي أغنية بالعود لمحمد عبده', 'ابي أغنية بالعود قديمة', 'عندي محل حلويات\nنسوي كيك وبقلاوات\nوعندنا عروض وتخفيضات\nسوي أغنية']) assert.equal(ask(x), null, x);
  assert.ok(ask('لحنها بالعود').ref); assert.equal(ask('ابي أغنية بالعود'), null, 'وحدها للمساعد كما كانت'); assert.ok(ask(P + '\nابي أغنية بالعود').oud);
  const Z = 'يا نور عيني يا سماها\nيا نجمة الليل وضياها\nروحي تهيم في هواها\nوالقلب ما ينسى رضاها';
  for (const x of ['مين غنى هذي الكلمات؟', 'كيف تسوي أغنية بالعود', 'ليش ما تسوي أغنية', 'لا تسوي أغنية', 'محمد عبده غنى هذي الكلمات', 'منو سوى شيلة من هالكلمات؟', 'هل احد سوى أغنية من هالقصيدة؟', 'صححها وسوي أغنية', 'ترجمها للانجليزي ثم سوي أغنية', 'احذف آخر بيت وسوي أغنية', 'وغني هالكلمات', 'وسجل نشيد', 'الطير غنى هالقصيدة بصوت حزين', 'make a song like this', 'make a similar song', 'سوي أغنية على هالوزن', 'سوي أغنية غيرها']) assert.equal(ask(Z + '\n' + x), null, x);
  const E = 'يا بلادي يا منار العالمين\nفيك عزي من سنين ومن سنين\nانتي داري وانتي حضن الطيبين\nدوم راياتك تعانق كل عين';
  for (const [q, x] of [[E, 'زيد عليها بيتين وسوي أغنية'], [E, 'كمل عليها بيتين وسوي منها أغنية'], [Z, 'صحح الاخطاء اللي فيها وسوي أغنية'], [Z, 'وش رايك فيها؟ سوي أغنية'], [Z, 'ابي رايك فيها وسوي أغنية'], [E, 'خذ اول بيتين وسوي أغنية'], [E, 'هذي كلمات كتبتها قبل سنين سوي أغنية'], [Z, 'شوف الاخطاء اللي فيها وسوي أغنية'], [E, 'سوي أغنية بكلمات بسيطة'], [E, 'سوي أغنية بدون البيت الاخير'], [E, 'سوي أغنية وغير الكلام'], [E, 'سوي أغنية بكلمات احلى'], [E, 'سوي أغنية بصوت بنت واحذف البيت الاخير'], [E, 'سوي أغنية وخلها بالفصحى'], [E, 'سوي أغنية حلوة وحط اسم خالد'], [E, 'سوي أغنية ولا شيلة وش الاحسن'], [E, 'make a song but change the words']]) for (const j of ['\n', '\n\n', ' ']) assert.equal(ask(q + j + x), null, x);
  for (const x of ['سولي أغنية بالعود', 'سويلي منها شيلة', 'حولها شيلة', 'خلها أغنية']) for (const j of [' ', '\n']) assert.equal(L(E + j + x), E, x);
  assert.equal(ask('ابي تطبيق للأغاني\nيكتب الكلمات للأغاني\nيعرض قائمة الأغاني\nوزر تسوي أغنية'), null); assert.equal(ask('اشرح لي خطوات\nكيف تكتب الكلمات\nكيف تختار النغمات\nكيف تسوي أغنية'), null);
  const J = 'يا ساكن القلب لا ترحل وخلني معاك\nطول الليالي وانا أسهر على ذكراك\nالعمر كله فدا لعيونك وممشاك\nقلبي تعب من جفاك وما نسى هواك ارجوك'; assert.equal(L(J + ' لحن هذي الكلمات'), J);
  const two = 'والعين ما تعشق سواها\nوالروح تفدي مستواها'; assert.equal(last('لحن هذي الكلمات', Z + '\nلحنها', card, 'كمل', 'تفضل التكملة:\n\n' + two + '\n\n' + G).lyrics, two);
  for (const x of ['أداة الغناء مو متاحة لي. أقدر أسوي لك فيديو قصير بالقصيدة، قل «ابدا».', 'أداة الغناء مو متاحة لي، لكن أقدر أسوي لك صورة غلاف.']) { const a = app({ projects: [{ id: 'p', messages: [{ role: 'user', content: Z + '\nلحنها' }, { role: 'assistant', content: x }] }] }); assert.equal(a.win.omranSongSend('ابدا'), false, x); }
  assert.equal(last('لحن هذي الكلمات بصوت رجولي', Z + '\nلحنها بصوت بنت', 'أداة الأغاني مو متاحة لي.').voice, 'male');
  for (const x of ['إذا عجبتك قول «لحّن هذي الكلمات».', G + '\nوإن ما ظهرت، حدّث الصفحة.', 'اكتب «لحّن الكلمات» وتطلع لك البطاقة.', 'To hear it sung, type «لحّن هذي الكلمات» and the song card opens.']) assert.equal(last('لحن هذي الكلمات', 'اكتب لي كلمات أغنية', 'تفضل:\n\n' + Z + '\n\n' + x).lyrics, Z, x);
});

test('٢٤ «الي اريده فقط عود سوها» بعد البطاقة: بطاقة بالكلمات نفسها وعود وحده، والمساعد لا ينفي البطاقة', async () => {
  const P = 'يا نور عيني يا سماها\nيا نجمة الليل وضياها\nروحي تهيم في هواها\nوالقلب ما ينسى رضاها', U = (c) => ({ role: 'user', content: c }), A = (c) => ({ role: 'assistant', content: c });
  const card = (o) => ({ role: 'assistant', _sys: 'song', content: 'جهّزت لك بطاقة الأغنية', cards: { kind: 'song', song: Object.assign({ id: 'sg1', state: 'form', lyrics: P, type: 'gulf', voice: 'female', mood: 'love', oud: 1 }, o) } });
  const said = A('تبيها **بصوت إماراتي مع العود فقط؛ بدون إيقاع أو أي آلة ثانية**، وبنفس كلماتك كاملة.'), talk = [U(P + '\nسولي اغنيه بالعود'), card(), U('ابي عود فقط'), said];
  const run = (say, ms) => { const a = app({ projects: [{ id: 'p', messages: ms.slice() }] }); if (!a.win.omranSongSend(say)) return null; const m = a.state.projects[0].messages; return m[m.length - 1].cards.song; };
  for (const x of ['الي اريده فقط عود سوها', 'فقط عود', 'ابيها عود بس', 'بدون ايقاع', 'سوها', 'لحنها بالعود فقط', 'عود بدون أي آلة ثانية']) { const s = run(x, talk); assert.deepEqual(s && [s.lyrics, s.oud, s.voice, s.mood, s.state], [P, 2, 'female', 'love', 'form'], x); }
  assert.equal(run('فقط عود', [U(P + '\nلحنها'), card({ oud: undefined })]).oud, 2, 'بعد البطاقة مباشرة'); assert.equal(run('ابيها بصوت رجال', talk.slice(0, 2)).voice, 'male'); assert.equal(run('ابيها بصوت رجال', talk), null, 'بعد كلام آخر: للمساعد');
  assert.equal(run('الي اريده فقط عود سوها', [U(P + '\nسولي اغنيه بالعود'), A('أداة الغناء مو متاحة لي.')]).oud, 2, 'محادثة قبل البطاقة'); assert.equal(run('فقط عود', [U(P + '\nلحنها'), card({ type: 'nasheed' })]).type, 'gulf');
  for (const x of ['كم سعر العود', 'ما ابي عود', 'بدون عود', 'العود آلة قديمة', 'وش رايك في العود', 'ابي عود بخور', 'فقط صورة', 'شكرا', 'بس كذا']) assert.equal(run(x, talk), null, x);
  assert.equal(run('فقط عود', []), null); assert.equal(run('فقط عود', talk.concat(U('وش أحسن بخور للبيت؟'), A('العود الكمبودي من أشهرها.'))), null, 'العود بخورًا بعد موضوع آخر'); assert.equal(run('سوها', talk.slice(0, 3).concat(A('أقدر أسوي لك صورة غلاف للأغنية، تبيها؟'))), null, 'وافق على صورة');
  assert.equal(run('سوها', [U(P + '\nلحنها'), card()]).lyrics, P, 'v-song-here: كانت تذهب للمساعد فينفي البطاقة');
  const at = (o) => [U(P + '\nلحنها'), card(Object.assign({ oud: 2 }, o))], got = (x, o) => { const s = run(x, at(o)); return s && [s.type, s.oud || 0]; };
  for (const [x, w] of [['لحنها مع ايقاع', 0], ['لحنها بالعود مع ايقاع', 1], ['لحن هذي الكلمات بدون عود', 0], ['لحنها بالبيانو', 0], ['ابيها مع ايقاع', 0], ['ابيها عود مع ايقاع', 1], ['لحنها بالعود', 2], ['ابيها بصوت رجال', 2], ['لحنها مع موسيقى', 0], ['لحنها بالعود والربابة', 1], ['لحنها بالعود بس بصوت بنت', 2], ['لحنها عود بس', 2]]) assert.deepEqual(got(x), ['gulf', w], x);
  assert.deepEqual(got('لحنها بالعود فقط', { type: 'nasheed', oud: undefined }), ['gulf', 2]); assert.deepEqual(got('ابيها بصوت رجال', { type: 'nasheed' }), ['nasheed', 0], 'علم مخفيّ لا يحوّل النشيد'); assert.equal(run('لحنها بصوت راجل', at()).voice, 'male');
  for (const x of ['لحنها مع ايقاع', 'ابيها مع ايقاع', 'لحن هذي الكلمات بالدف', 'لحنها نشيد وطني']) assert.deepEqual(got(x, { type: 'nasheed', oud: undefined }), ['gulf', 0], x + ' بعد نشيد');
  /* v-song-oud-first (المالك: «العود طلع ايقاعات معاه»): «بالعود» وحدها عود وحده، والإيقاع لمن سمّاه أو للراب والدي جي */
  for (const [x, w] of [['سولي اغنيه بالعود  والصوت إماراتي', 2], ['سوها اغنية مع عود', 2], ['سوها شيلة بالعود', 2], ['make it a song with oud', 2], ['سوها اغنية بالعود والايقاع', 1], ['سوها اغنية بالعود والكمان', 1], ['سوها راب بالعود', 1], ['سوها دي جي مع عود', 1], ['سوها اغنية', 0], ['سوي أغنية عن العود والبخور', 0]]) assert.equal((run(P + '\n' + x, []) || {}).oud || 0, w, x);
  for (const [x, w] of [['سوي اغنية لامي بالعود بدون آلات الكترونية', false], ['سوي اغنية لامي بالعود بس خلها سريعة', true], ['سوي اغنية لامي بالعود والربابة بدون طبل', false], ['سوي اغنية لامي بالعود فقط', true], ['سوي اغنية لامي بالعود بدون ايقاع', true]]) { const s = run(x, []); assert.deepEqual([s.topic !== '', s.oud === 2], [true, w], x); }
  assert.deepEqual(got('ابيها خليجيه بالعود', { type: 'shela', oud: undefined }), ['gulf', 2]);
  for (const x of ['بصوت من؟', 'صوت بنت؟', 'مع ايقاع؟', 'الأغنية حزينة', 'الصوت حزين', 'انا حزين', 'انا بنت', 'ابي الكلمات حزينه', 'ابي اغنية ثانية بصوت بنت', 'صوت رجالي بدون نسائي', 'بدون موسيقى', 'عود']) assert.equal(run(x, at()), null, x);
  for (const [q, r, go] of [['ابيها حزينه اكثر', 'الأغنية تحتاج كلمات أحزن. تبيني أكتب لك كلمات جديدة حزينة؟', 'يلا'], ['خليها بصوت بنت لو تقدر', 'أقدر أغيّرها لأغنية بصوت بنت. أبدأ؟', 'سوها'], ['ما ابي عود', 'تمام، نشيل العود من الأغنية ونخليها إيقاع فقط. أبدأ؟', 'ابدا'], ['ابيها عود فقط', 'العود فقط أهدأ، وأنصحك بالإيقاع. أسويها مع إيقاع؟', 'يلا'],
    ['وش احسن عود للبيت', 'أفضل أنواع العود للبيت: الكمبودي والهندي.', 'ابي عود خليجي'], ['ابي عود فقط', 'الأغنية بالعود فقط بتكون هادية زيادة. أضيف لها آلات ثانية؟', 'يلا'], ['ابي عود فقط', 'خلها عود فقط، أو أغيرها لشيلة؟', 'سوها'], ['ابي عود فقط', 'بالعود فقط بتطلع هادية، تبيها مع موسيقى أكثر؟', 'يلا'], ['رشح لي اغاني للسيارة', 'تفضل: أغاني راشد الماجد وحسين الجسمي.', 'ابي اماراتي'], ['كيف اغير صوت مها؟', 'من الإعدادات، اختر الصوت الذي يعجبك.', 'ابي صوت بنت'],
    ['متى العودة للمدارس', 'العودة للمدارس 25 أغسطس.', 'يلا'], ['اكتب لي كلمات اغنية ثانية حزينه عن الفراق', 'تفضل كلمات الأغنية:\nفي الليل أمشي وحدي بلا رفيق\nوأنظر إلى النجوم البعيدة\nأتذكر وجهك حين رحلت\nوأبكي على باب الدار', 'بصوت بنت']]) assert.equal(run(go, at().concat(U(q), A(r))), null, r);
  const a = app({ projects: [{ id: 'p', messages: talk.slice() }], server: () => J({ error: 'x' }, 500) }); a.win.omranSongSend('فقط عود'); const m = a.state.projects[0].messages, c = m[m.length - 1].cards.song, box = a.card(c);
  for (const k of ['songOud', 'songOFull', 'songOLead', 'songOSolo']) assert.ok(box.textContent.includes(AR[k]), k);
  const N = require('../api/_lib/song-note.js'), S = require('../api/_lib/song.js'), pr = (type, oud) => S.buildPrompt({ sections: [{ tag: 'Verse', lines: ['ا ب'] }], type, voice: 'male', mood: 'calm', oud });
  for (const x of ['الي اريده فقط عود سوها', 'بدون ايقاع', 'ابدا', 'ابي عود بس']) assert.ok(N.turnNote(x, talk.concat(U(x))), x); for (const x of ['بس', 'العدس فقط؟', 'ابيها حمرا', 'متى العودة للمدارس', 'صوت الجار مزعج']) assert.equal(N.turnNote(x, [U('ابي اكل غني بالبروتين'), A('العدس والبيض'), U(x)]), '', x); assert.equal(N.turnNote('فقط اثنين', [U('كم كتاب عندي'), A('ثلاثة'), U('فقط اثنين')]), ''); assert.match(N.turnNote('سوها', talk.concat(U('سوها'))), /لا تنفِها/);
  assert.match(pr('gulf', 2), /الصوت وأوتار العود وحدهما/); for (const k of ['gulf', 'shela']) assert.doesNotMatch(pr(k, 2), /إيقاع|طبل|دفوف/); assert.match(pr('nasheed', 2), /a cappella/); assert.match(pr('gulf', 1), /العود يقود/); assert.match(pr('ad', 2), /وحدهما.*إعلان/);
  assert.match(read('api/_lib/song.js'), /oud: body\.oud === 2 \? 2 : body\.oud === 1 \? 1 : 0/);
});

test('٢٥ «الي اريده أصوات خليجيه»: مغنٍّ خليجيّ بلهجة يختارها، في البطاقة وبالكلام', () => {
  const P = 'يا نور عيني يا سماها\nيا نجمة الليل وضياها\nروحي تهيم في هواها\nوالقلب ما ينسى رضاها', U = (c) => ({ role: 'user', content: c }), A = (c) => ({ role: 'assistant', content: c });
  const card = (o) => ({ role: 'assistant', _sys: 'song', content: 'جهّزت لك بطاقة الأغنية', cards: { kind: 'song', song: Object.assign({ id: 'sg1', state: 'form', lyrics: P, type: 'gulf', voice: 'female', mood: 'love', oud: 2 }, o) } });
  const done = { role: 'assistant', content: '🎵 نور', cards: { kind: 'song', song: { id: 'sd1', state: 'done', from: 'sg1', type: 'gulf', voice: 'female', mood: 'love', lines: [] } } };
  const run = (say, ms) => { const a = app({ projects: [{ id: 'p', messages: ms.slice() }] }); if (!a.win.omranSongSend(say)) return null; const m = a.state.projects[0].messages; return m[m.length - 1].cards.song; };
  const talk = [U(P + '\nلحنها'), card()], heard = talk.concat(done);
  for (const [x, d] of [['الي اريده أصوات خليجيه', undefined], ['ابيها بصوت سعودي', 'sa'], ['ابي صوت كويتي', 'kw'], ['اريد لهجة عمانية', 'om'], ['ابيها بصوت اماراتي', 'ae']]) for (const ms of [talk, heard]) { const s = run(x, ms); assert.deepEqual(s && [s.lyrics, s.dial, s.oud, s.voice, s.type], [P, d, 2, 'female', 'gulf'], x); }
  assert.equal(run('ابي صوت قطري رجال', talk).voice, 'male'); assert.equal(run('ابيها بصوت اماراتي', [U(P + '\nلحنها'), card({ dial: 'sa' })]).dial, 'ae', 'رجع للإماراتيّ'); assert.equal(run('ابيها عود فقط', [U(P + '\nلحنها'), card({ dial: 'sa' })]).dial, 'sa');
  assert.equal(run('لحنها بصوت سعودي', talk).dial, 'sa'); assert.equal(run(P + '\nسولي اغنيه بالعود باللهجة البحرينية', []).dial, 'bh'); assert.equal(run('سوي أغنية عن المنتخب السعودي', []).dial, undefined, 'موضوع لا صوت');
  for (const x of ['الصوت سعودي؟', 'المغني كويتي', 'الصوت خليجي', 'حلو الصوت', 'صوته مب خليجي']) assert.equal(run(x, heard), null, x);
  const S = require('../api/_lib/song.js'), N = require('../api/_lib/song-note.js'), pr = (o, l) => S.buildPrompt(Object.assign({ sections: [{ tag: 'Verse', lines: [l || 'يا نور عيني'] }], type: 'gulf', voice: 'male', mood: 'calm' }, o));
  assert.match(pr({}), /مغنٍّ إماراتي من أهل الإمارات.*باللهجة الإماراتية/); assert.match(pr({ dial: 'kw', voice: 'female', oud: 1 }), /جلسة عود كويتية[\s\S]*مغنية كويتية.*باللهجة الكويتية/); assert.doesNotMatch(pr({ dial: 'kw', oud: 1 }), /إمارات/);
  assert.match(pr({ type: 'nasheed', dial: 'sa' }), /a male lead vocalist singing in Arabic with clear classical/); assert.doesNotMatch(pr({ dial: 'sa' }, 'my sunny day in the city'), /Saudi|سعودي/); assert.doesNotMatch(pr({ type: 'kids' }), /عُرَب/); assert.match(pr({ dial: '__proto__' }), /إماراتي/); assert.doesNotMatch(pr({}, 'أنا عايز أقولك بحبك'), /إماراتي|Emirati|Gulf\)/, 'كلمات مصريّة'); assert.match(pr({ dial: 'sa' }, 'أنا عايز أقولك'), /مغنٍّ سعودي/);
  assert.match(read('api/_lib/song.js'), /dial: pick\(DIALECTS, body\.dial, ''\), oud:/); assert.ok(N.turnNote('الي اريده أصوات خليجيه', talk.concat(U('الي اريده أصوات خليجيه'))));
  const D = /voiceDialectSA/; for (const l of LANGS) assert.match(read('i18n/' + l + '.js'), D, l);
  const a = app({ projects: [{ id: 'p', messages: talk.slice() }] }); a.win.omranSongSend('ابيها بصوت سعودي'); const m = a.state.projects[0].messages, b = a.card(m[m.length - 1].cards.song).all((e) => /omSgBand/.test(e.className))[1];
  assert.equal(b.style.display, ''); assert.deepEqual(b.all((e) => /omSgChip/.test(e.className)).map((e) => e.getAttribute('aria-pressed')), ['false', 'true', 'false', 'false', 'false', 'false']);
  for (const o of [{ type: 'nasheed' }, { lyrics: 'my sunny day\nin the city' }]) { const c = app({ projects: [{ id: 'p', messages: [card(o)] }] }), x = c.card(c.state.projects[0].messages[0].cards.song).all((e) => /omSgBand/.test(e.className))[1]; assert.equal(x.style.display, 'none'); }
});

test('٢٦ «سولي اياها اغنيه» ملصوقة بآخر بيت، و«ايدا» و«نعم» بعدها، وما فات الكاشف تفتح بطاقته تحت ردّ المساعد', () => {
  const P = 'ونتي ونات معتلي\n\nونتن واجفت منياته\n\nكيف نرضي والسما ضلي\n\nمثل طيرن في سماواته\n\n\nما توقف جاريه ماياته\n\nيوم خالي البال مذهلي\n\nما يعرف الحب دقاته\nأغاني حب\n\nانا في الحرات مذهلي\n\nولا تفيد القلب وناته\n\nحايرن والفكر مختلي\n\nمثل لي ولت بضاعاته'; // قافيتان وشطر ساقط وعنوان الموقع
  const U = (c) => ({ role: 'user', content: c }), A = (c) => ({ role: 'assistant', content: c }), G = 'اكتب «لحّن هذي الكلمات بالعود وبصوت إماراتي» عشان تفتح بطاقة الأغنية. إذا ما ظهرت البطاقة، حدّث الصفحة.', NO = 'طلبك واضح؛ كلماتك بصوت إماراتي ومع العود فقط. لكن ما عندي أداة توليد أغاني صوتية هنا، أعتذر.';
  const run = (say, ms) => { const a = app({ projects: [{ id: 'p', messages: (ms || []).slice() }] }); if (!a.win.omranSongSend(say)) return null; const m = a.state.projects[0].messages; return m[m.length - 1].cards.song; };
  const whole = (s, x) => { assert.ok(s, x); const l = s.lyrics.split('\n').filter(Boolean); assert.deepEqual([l.length, l[0], l[l.length - 1]], [11, 'ونتي ونات معتلي', 'مثل لي ولت بضاعاته'], x); return s; };
  for (const t of [' سولي اياها اغنيه', '\nسولي اياها اغنيه', ' سولي اغنيه', ' ابيها اغنيه', '\nسوها لي اغنيه']) whole(run(P + t), t);
  const M = P + ' سولي اياها اغنيه'; whole(run('سولي اياها اغنيه', [U(P), A('قصيدة جميلة!')]), 'رسالة وحدها');
  for (const x of ['ايدا', 'ابدا', 'نعم', 'ايوه']) whole(run(x, [U(M), A(G)]), x); assert.equal(whole(run('نعم', [U(M), A(G), U('ايدا'), A(NO)]), 'نعم').oud, 2, 'وافق على «العود فقط»');
  for (const ms of [[U('وش عاصمة عمان'), A('مسقط.')], [U(M), A('تبيني أصحّح الوزن؟')]]) assert.equal(run('نعم', ms), null);
  assert.equal(run('سولي اياها جدول'), null);
  // شبكة الأمان: بعد ردّ المساعد
  const net = (say, reply, o) => { const a = app(Object.assign({ projects: [{ id: 'p', messages: [] }] }, o)), m = a.state.projects[0].messages; if (a.win.omranSongSend(say)) return a.song() || null; m.push(U(say), Object.assign(A(reply), (o || {}).m)); const r = a.win.omranSongAfter('p'); assert.equal(a.win.omranSongAfter('p'), false, 'مرّة واحدة'); assert.deepEqual(a.calls, [], 'بلا خصم'); return r ? m[m.length - 1].cards.song : null; };
  const odd = P + '\nوابغاك تطلعها لي كاغنيه حلوه بصوت كويتي'; { const s = whole(run(odd), 'صياغة لا يعرفها القاموس'); assert.deepEqual([s.state, s.dial], ['form', 'kw']); }
  for (const [x, g, o] of [[P + '\nشو رايك فيها كاغنيه؟', G], ['ما عاصمة عمان', G], [P, G], [odd, G, { token: '' }]]) assert.equal(net(x, g, o), null, g + JSON.stringify(o || ''));
  for (const x of ['ما ابيها اغنيه ابي القاء بصوت رجال', 'ابي عنوان حلو لهذي الاغنيه', 'اريد اعرف من غنى هالاغنيه', 'ابي تقراها لي بصوتك بدون تلحين']) assert.equal(net(P + '\n' + x, G), null, x); // سؤال أو نفي
  whole(net(P + '\nهذي قصيدتي وابيك تطلعها لي اغنيه', G), 'كلام قبل الطلب لا يُغنّى');
  const E4 = 'يا نور عيني يا سماها\nيا نجمة الليل وضياها\nروحي تهيم في هواها\nوالقلب ما ينسى رضاها'; for (const x of ['زيدها بيتين وسوي أغنية', 'صحح الاخطاء وسوي أغنية', 'خذ اول بيتين وسوي أغنية']) assert.equal(run(E4 + '\n' + x), null, x); // تعديل قبل الغناء: للمساعد
  const RH = 'يا دار زايد يا هواي\nفيك الفرح وفيك مناي\nيا نور عيني يا ضياي\nقلبي يحبك يا غلاي\nانت السعد وانت دواي', ASKED = RH + '\nابيك تطلعها لي اغنيه';
  assert.equal(run(ASKED).lyrics, RH);
  assert.match(net(RH + '\nيا مناي ابيك تطلعها لي اغنيه', G).lyrics, /يا مناي$/); assert.equal(net(RH + '\nابيك تغنيها لي', G).lyrics, RH); assert.equal(net(RH + '\nابي قصة الاغنيه', G), null);
  const free = 'يا دار الخير يا بلادي\nفيك الأمان وفيك الهنا\nالبحر يشهد على حبنا\nوالنخل عالي فوق الرمال\nنمشي سوا والدرب طويل'; for (const x of ['لحنها على شكل شيلة', 'لحن هذي الكلمات على شكل شيلة', 'ابيك تلحنها على شكل اغنية', 'سوي منها شيلة على شكل جلسة']) assert.equal(run(free + '\n' + x).lyrics, free, x);
  const E5 = 'حكم الزمان وطال ليل الغربه\nوالقلب ذايب في هوى محبوبه\nيا ليت من يرجع لدار الصحبه\nويعيش عمره في رضا مكتوبه', ODD2 = E5 + '\nابي منها طرب'; { const a = app({ projects: [{ id: 'p', messages: [] }] }), m = a.state.projects[0].messages; assert.equal(a.win.omranSongSend(ODD2), false); m.push(U(ODD2), Object.assign(A(NO), { id: 'x1' })); assert.equal(a.win.omranSongAfter('p'), true); assert.deepEqual([m.length, m[1].id, m[1]._sys, m[1].cards.song.lyrics, /أداة/.test(m[1].content)], [2, 'x1', 'song', E5, false], 'الاعتذار نفسه يصير البطاقة'); }
  const old = app({ projects: [{ id: 'p', messages: [U(ODD2), A(G)] }] }); assert.equal(old.win.omranSongAfter('p'), false, 'محادثة قديمة لم يُرسل فيها شيء الآن');
  // أوامر لا أبيات، وتكرار في القصيدة لا يُحذف، و«نعم» على عرض آخر
  for (const x of ['سوي لي تهنئة لعيد ميلاد بنتي نورة\nابيها على شكل اغنيه', 'اكتب لي قصيدة عن ولدي راشد\nسولي اياها اغنيه', 'صحح لي القصيدة:\nيا نور عيني يا سماها\nيا نجمة الليل وضياها\nروحي تهيم في هواها\nوالقلب ما ينسى رضاها\nسولي اياها اغنيه']) assert.equal(run(x), null, x);
  assert.equal(run('ابيها على شكل اغنيه', [U('اكتب لي تهنئة'), A('وكم عمرها؟')]), null); assert.equal(run('كلمات حب\nفي عيونك\nكلمات شوق\nفي جفونك\nكلمات حب\nفي سكوتك\nكلمات شوق\nفي حنينك\nلحنها').lyrics.split('\n').length, 8);
  assert.equal(run('نعم', [U(M), A('ما عندي أداة توليد أغاني هنا. تبي أكتب لك نوتة العود؟ 🎵')]), null);
  const core = read('js/app-09-attach.js'); assert.match(core, /await __sendPromptCore\.apply\(this, arguments\); try\{ if\(typeof window\.omranSongAfter === 'function'\) window\.omranSongAfter\(__spk\)/);
  // أغنيتان: طلب بعد سماع الأولى يأخذ كلماتها هي، لا أقرب بطاقة
  const card = (id, l) => ({ role: 'assistant', _sys: 'song', content: 'x', cards: { kind: 'song', song: { id, state: 'form', lyrics: l, type: 'gulf', voice: 'male', mood: 'love' } } }), done = { role: 'assistant', content: '🎵', cards: { kind: 'song', song: { id: 'd', state: 'done', from: 'c1', lines: [] } } };
  const L1 = 'يا نور عيني يا سماها\nيا نجمة الليل وضياها', two = [U(L1 + '\nلحنها'), card('c1', L1), U('يا دار زايد يا بلادي\nيا عز شعبي واعتمادي\nلحنها'), card('c2', 'يا دار زايد يا بلادي\nيا عز شعبي واعتمادي'), done];
  for (const x of ['ابيها بصوت سعودي', 'لحنها بصوت سعودي']) assert.deepEqual([run(x, two).lyrics, run(x, two).dial], [L1, 'sa'], x); for (const x of ['ابي الأغنية', 'الاغنية لحنها كويتي', 'اللي سوى الأغنية سعودي']) assert.equal(run(x, two), null, x);
  const P2 = 'يا دار زايد يا بلادي\nيا عز شعبي واعتمادي\nيا موطن المجد الريادي\nفيك الفخر والحب بادي'; assert.equal(run('لحن هذي الكلمات', [U(L1 + '\nلحنها'), card('c1', L1), U('اكتب لي قصيدة عن الوطن'), A(P2), done]).lyrics, P2, 'قصيدة أحدث من الأغنية التي اكتملت بعدها');
  // اللهجة: صوت أو نوع أغنية، لا موضوع ولا نفي
  for (const [x, d] of [['سوي اغنية سعودية عن امي', 'sa'], ['سوي أغنية بصوت خليجي سعودي', 'sa'], ['سوي أغنية باللهجة الخليجية الكويتية', 'kw'], ['سوي اغنية عن الفنان السعودي محمد عبده', undefined], ['سوي أغنية مو بصوت سعودي', undefined], ['سوي أغنية لا بصوت سعودي ولا كويتي بصوت اماراتي', 'ae']]) assert.equal(run(x).dial, d, x);
  const S = require('../api/_lib/song.js'), pr = (l, dial) => S.buildPrompt({ sections: [{ tag: 'Verse', lines: [l] }], type: 'gulf', voice: 'male', mood: 'calm', dial });
  for (const l of ['يا هلا ومرحبا بضيوفنا الليلة', 'شو سويتي بقلبي يا الغالية', 'شلونچ يا بعد قلبي']) assert.match(pr(l), /مغنٍّ إماراتي/, l); assert.match(pr('شلونچ يا بعد قلبي', 'kw'), /مغنٍّ كويتي/); assert.doesNotMatch(pr('دل من برای تو می تپد'), /إماراتي/);
});

test('٢٧ محادثة المالك الثانية: «سوها اغنيه»، انقطاع، إرشاد، اعتذار، «مافيها شي الكلمات سوها هذي كلمات الشيخ» — كلّها تفتح البطاقة بكلماته', () => {
  const P = 'ونتي ونات معتلي\nونتن واجفت منياته\nكيف نرضي والسما ضلي\nمثل طيرن في سماواته\nيوم خالي البال مذهلي\nما يعرف الحب دقاته\nحايرن والفكر مختلي\nفوق في الجوزا محلاته', M = P + ' سولي اياها اغنيه سوها اغنيه', S = 'مافيها شي الكلمات سوها هذي كلمات الشيخ';
  const U = (c) => ({ role: 'user', content: c }), A = (c) => ({ role: 'assistant', content: c }), E = A('⚠️ ما قدرت أردّ الحين — انقطع الاتّصال'), G = A('اكتب «لحّن هذي الكلمات بصوت إماراتي وعود فقط» لفتح بطاقة الأغنية.'), N = A('ما أقدر أطلع التسجيل الصوتي بالأدوات المتاحة.\nهذا ترتيب مقترح للمطلع:\nونتي ونات معتلي\nونتن واجفت منياته'), L = A('ما اعترضت على الكلمات. المشكلة إني ما أقدر أنشئ تسجيلًا غنائيًا من الأدوات المتاحة هنا، وأعتذر.');
  const full = [U(M), E, U('ابدا'), G, U(M), N, U(S), L];
  for (const [ms, x] of [[[], M], [full.slice(0, 2), 'ابدا'], [full.slice(0, 4), 'نعم'], [full.slice(0, 4), M], [full.slice(0, 6), S], ...['سوها', 'سوها اغنيه', 'ابدا', 'نعم', 'لحنها', 'يلا سوها', 'وين الاغنيه'].map((x) => [full, x])]) {
    const a = app({ projects: [{ id: 'p', messages: ms.map((m) => ({ ...m })) }] }); assert.equal(a.win.omranSongSend(x), true, x); assert.equal(a.song().lyrics.replace(/\n+/g, '\n'), P, x + ms.length); assert.deepEqual(a.calls, [], 'بلا خصم');
  }
});

test('٢٨ الفهم بالمعنى: ٣٧٠ طلبًا و٢٧٠ «سوها» بصياغات كتبها غيرنا، و٤٨٠ رسالة ليست طلب أغنية', () => {
  const D = JSON.parse(read('tests/fixtures/song-asks.json')), NO = 'ما أقدر أنشئ تسجيلًا غنائيًا من الأدوات المتاحة هنا.', U = (c) => ({ role: 'user', content: c }), A = (c) => ({ role: 'assistant', content: c });
  const opens = (ms, x, reply) => { const a = app({ projects: [{ id: 'p', messages: ms.map((m) => ({ ...m })) }] }); if (a.win.omranSongSend(x)) return a.song() || true; if (!reply) return null; a.state.projects[0].messages.push(U(x), A(reply)); return a.win.omranSongAfter('p') ? a.song() : null; };
  const miss = [], lost = [], dead = []; for (const [p, g, h, t] of D.ask) { const P = D.poems[p], s = opens([], h ? h + g + P : P + g + t); if (!s && !opens([], h ? h + g + P : P + g + t, NO)) dead.push(h || t); if (!s) miss.push(h || t); else { const sq = (x) => x.replace(/\*{3}/g, ' ').replace(/\s+/g, ' '), L = sq(s.lyrics || ''); if (P.split('\n').filter((x) => x.trim()).some((x) => L.indexOf(sq(x.trim())) < 0)) lost.push(h || t); } }
  assert.ok(miss.length <= 28, 'لم تُفتح فورًا: ' + miss.join(' | ')); assert.ok(dead.length <= 4, 'ولا بعد ردّ المساعد: ' + dead.join(' | ')); assert.deepEqual(lost, [], 'ضاع بيت');
  const HIS = [U(Object.values(D.poems)[0] + '\nسولي اياها اغنيه'), A(NO)], late = D.go.filter((x) => !opens(HIS, x)); assert.ok(late.length <= 14, 'متابعات فاتت: ' + late.join(' | '));
  const wrong = D.no.filter(([p, g, t]) => opens([], D.poems[p] + g + t)).map((x) => x[2]).concat(D.stop.filter((x) => opens(HIS, x))); assert.ok(wrong.length <= 1, 'فُتحت بلا طلب: ' + wrong.join(' | '));
  // قصائد ملصوقة بلا طلب وفي بيتها الأخير غناء
  for (const x of ['يا دار زايد يا بلاد الكرام\nفيك المحبه والعهد والسلام\nنرفع لك الرايه بكل احترام\nواغني لاجلك كل يوم وعام', 'غنيت لك يا دار لحن الوفا\nوالقلب من شوقه اليكم هفا\nيا نور عيني يا ضيا من صفا\nما بيننا الا الموده وفا', 'لحن الهوى في خاطري ينعزف\nوالقلب من نار الهوى يرتجف\nيا صاحبي قل للحبيب يعترف\nوخل المغني عالوتر ما يقف']) assert.equal(opens([], x), null, x);
});

test('٢٩ الرسائل اليوميّة ليست أغاني: ٢١٤ قائمة وفاتورة وعقدًا وبرنامج حفل وفيها «موسيقى» و«أغاني»، ولا قرآن، ولا فيديو بموسيقى، ولا بطء', () => {
  const D = JSON.parse(read('tests/fixtures/song-asks.json')), U = (c) => ({ role: 'user', content: c }), A = (c) => ({ role: 'assistant', content: c }), NO = 'ما أقدر أنشئ تسجيلًا غنائيًا من الأدوات المتاحة هنا.';
  const opens = (x, ms = []) => { const a = app({ projects: [{ id: 'p', messages: ms.map((m) => ({ ...m })) }] }); return a.win.omranSongSend(x) ? a.song() || true : null; };
  const D1 = D.daily.filter((x) => { const s = opens(x); return s && s.lyrics; }); assert.ok(D1.length <= 1, D1.join('\n—\n'));
  const Q = 'قل هو الله احد\nالله الصمد\nلم يلد ولم يولد\nولم يكن له كفوا احد'; for (const t of ['هل يجوز تلحين القران', 'رتلها لي', 'بدون موسيقى']) assert.equal(opens(Q + '\n' + t), null, t);
  for (const x of ['سوي فيديو لمشروعي\nفيه مناظر من دبي\nوصوت رجال يشرح\nمع موسيقى', 'خل الخلفيه سودا\nوالزر فوق\nوالخط كبير\nوحط موسيقى']) assert.equal(opens(x), null, x);
  const long = 'السلام عليكم\nمرحبا اخ سالم\nبخصوص طلبكم\n' + 'نفيدكم بان المشروع قائم حسب الخطه المتفق عليها '.repeat(110), t0 = Date.now(); opens(long); assert.ok(Date.now() - t0 < 400);
  // «سوها» تصف الصوت والعزف، ولا تفتح قصيدة قديمة بعد طلب آخر، وتأخذ القصيدة التي عدّلها بعدها
  const P = 'يا طير سلم على اللي غاب عن عيني\nوقل له الشوق في صدري يحنيني\nمن يوم راح والليالي ما تواسيني\nصورته في خيالي دوم تاتيني', H = [U(P + '\nسولي اياها اغنيه'), A(NO)];
  assert.equal(opens('سوها بصوت بنت', H).voice, 'female'); assert.deepEqual([opens('سوها عود فقط', H).oud, opens('سوها بصوت كويتي', H).dial], [2, 'kw']);
  assert.equal(opens('كمل', H.concat(U('سولي موقع لمطعم'), A('⚠️ ما قدرت أردّ الحين — انقطع الاتّصال'))), null);
  const P2 = P.replace('صدري', 'قلبي'); assert.equal(opens('سوها', H.concat(U(P2), A('جميلة! الكلمات أحلى الحين.'))).lyrics, P2);
  // الطلب في أوّل السطر أو آخره ملصوقًا بالبيت: لا بيت يضيع ولا كلام الطلب يُغنّى
  for (const r of ['ممكن تخليها شيله حماسيه', 'ودي اسمعها اغنيه بصوت رجال', 'غنها بصوت طفل', 'please sing this']) { assert.equal(opens(r + ' ' + P).lyrics, P, r); assert.equal(opens(r + '\n' + P).lyrics, P, r); }
  const V = P.split('\n').slice(0, 3).join('\n') + '\n'; assert.equal(opens(V + 'وخلها ذكرى جميله في خيالي ممكن تغنيها').lyrics, V + 'وخلها ذكرى جميله في خيالي'); assert.equal(opens(V + 'والقمر فوق البحر نوره جميل سولي اياها اغنيه').lyrics, V + 'والقمر فوق البحر نوره جميل');
  assert.equal(opens(P + '\nابغى مطربه تغنيها').voice, 'female');
  // اعتذار فيه ما ينفع يبقى، والبطاقة تحته؛ والاعتذار الفارغ يصير هو البطاقة
  for (const [r, n] of [[NO, 2], ['ما أقدر أغنّي، لكن ملاحظة: البيت الثالث مكسور الوزن.', 3], [NO + '\n```js\nplay()\n```', 3]]) { const x = P + '\nابي منها طرب', a = app({ projects: [{ id: 'p', messages: [] }] }); assert.equal(a.win.omranSongSend(x), false); const m = a.state.projects[0].messages; m.push(U(x), A(r)); assert.equal(a.win.omranSongAfter('p'), true, r); assert.equal(m.length, n, r); }
});

test('٣٠ لا بيت يُقصّ ولا كلام يُسرق: طلب ملصوق بـ«ابالي»، وقصيدة بلا طلب فيها «غنوة»، ونفي وحكاية وماضٍ، و١٦٥ رسالة كتبها مراجع مستقلّ', () => {
  const U = (c) => ({ role: 'user', content: c }), A = (c) => ({ role: 'assistant', content: c }), NO = 'ما أقدر أنشئ تسجيلًا غنائيًا من الأدوات المتاحة هنا.', D = JSON.parse(read('tests/fixtures/song-asks.json'));
  const opens = (x, ms = []) => { const a = app({ projects: [{ id: 'p', messages: ms.map((m) => ({ ...m })) }] }); return a.win.omranSongSend(x) ? a.song() || true : null; };
  const P = 'يا بلادي يا منار العالمين\nفيك عزي من سنين ومن سنين\nانتي داري وانتي حضن الطيبين\nدوم راياتك تعانق كل عين', V = P.split('\n').slice(0, 3).join('\n') + '\n';
  // آخر البيت يشبه أوّل الطلب: البيت كامل
  for (const v of ['والهوى ما عاد يسوى اني ابالي', 'وانت كل اللي ابي', 'وفي هواك اليوم واباهي بك الناس', 'واسمك اجمل اغنيه في الوجود', 'يا سليل المجد يا ابن الاجواد']) assert.equal(opens(V + v + ' سولي اياها اغنيه').lyrics, V + v, v);
  // قصيدة بلا طلب، ولو كان في بيتها كلمة غناء
  const R = 'طاح المطر والارض خضرا نديه\nوالبر فاح بريحة النفل والشيح\nوالقلب يذكر ذيك الايام هيه\n'; for (const v of ['يوم الوصل ما بيننا غنوة الريح', 'وسوالف الجدات في الليل غنوة', 'ودي اشوفك والسهر بيننا غنوة']) assert.equal(opens(R + v), null, v);
  // نفي، وماضٍ، وحكاية عن مغنٍّ، وتعديل قبل الغناء: للمساعد
  for (const x of ['مو لازم تسوي أغنية', 'بلاش تسوي أغنية', 'لا تسوي منها أغنية', 'ما طلبت تغنيها', 'سويتها اغنية امس', 'هل احد غنى هالقصيدة', 'سمعت اغنيه فيها هالكلمات', 'ترجمها للغة الاسبانية وسوي أغنية', 'خليها أطول وسوي أغنية']) for (const g of [' ', '\n']) assert.equal(opens(P + g + x), null, g + x);
  // «ما» و«لا» قبل طلب صريح: كلامه لا يُغنّى
  for (const x of ['ما ابي شرح سوها اغنيه', 'ما عندي مانع سوها اغنيه', 'ليش ما تسويها اغنيه', 'لا تغير شي ولحنها', 'سولي اياها اغنيه سوها اغنيه']) for (const g of [' ', '\n']) assert.equal(opens(P + g + x).lyrics, P, g + x);
  const talk = D.talk.filter((x) => { const s = opens(x); return s && s.lyrics; }); assert.ok(talk.length <= 1, talk.join('\n—\n'));
  // «سوها» بكلّ لهجة، وما ليس موافقة
  const H = [U(P + '\nسولي اياها اغنيه'), A(NO)]; for (const [x, k, v] of [['خلها بصوت بنت', 'voice', 'female'], ['بصوت بنت', 'voice', 'female'], ['خلها بصوت اماراتي', 'dial', 'ae'], ['ابي بصوت حزين مع عود', 'oud', 2], ['with oud please', 'oud', 2], ['بدي ياها هلق', 'state', 'form'], ['دسويها', 'state', 'form'], ['where is my song', 'state', 'form'], ['ليش ما تقدر، لحنها', 'state', 'form']]) assert.equal((opens(x, H) || {})[k], v, x);
  for (const x of ['ok thanks', 'never mind', 'لا ابيها مكتوبه بس', 'سوها بوستر', 'طيب ليش ما تقدر؟']) assert.equal(opens(x, H), null, x);
  // ردّ قصير نافع لا يُمسح
  for (const [x, r] of [['شو تقدر تسوي؟\nتسوي صور؟\nتسوي فيديو؟\nتسوي اغاني؟', 'أسوي صور وفيديو وتطبيقات. الأغاني ما أقدر أغنيها بصوتي هنا.'], ['ابي اتعلم اغنية بالعود\nانا مبتدئ\nوعندي عود قديم\nشو ابدأ فيه', 'ابدأ بلحن سهل. ما أقدر أعزف لك هنا، شوف فيديو تعليمي.']]) { const a = app({ projects: [{ id: 'p', messages: [] }] }); assert.equal(a.win.omranSongSend(x), false, x); const m = a.state.projects[0].messages; m.push(U(x), A(r)); a.win.omranSongAfter('p'); assert.equal(m[1].content, r); assert.equal(m.length, 2, x); }
  // اسمان متشابهان داخل الجزء يلغي أحدهما الآخر بصمت (STYLE ثمّ LEAD ثمّ WANT)
  const names = (SRC.match(/^  (?:var|function) [A-Za-z_0-9]+/gm) || []).map((x) => x.trim().split(' ')[1]); assert.deepEqual(names.filter((x, i) => names.indexOf(x) !== i), []);
});

test('٣١ مراجعة ثالثة: الطلب ملصوق بأوّل بيت أو آخره لا يأكل كلمة منه، والقصيدة ذات الأسئلة والبيتان، و«سو لي خطة تمرين» و«ابوي كان يغنيها» ليست طلب أغنية', () => {
  const U = (c) => ({ role: 'user', content: c }), A = (c) => ({ role: 'assistant', content: c }), NO = 'ما أقدر أنشئ تسجيلًا غنائيًا من الأدوات المتاحة هنا.';
  const opens = (x, ms = []) => { const a = app({ projects: [{ id: 'p', messages: ms.map((m) => ({ ...m })) }] }); return a.win.omranSongSend(x) ? a.song() || true : null; };
  const P = 'يا دار زايد فيك طاب المقام\nوالليل من نورك تجلى الظلام\nمشيت دربي والهوى لي امام\nوالقلب يهوى فيك كل السلام';
  for (const q of ['لحن لي هالقصيدة: ', 'ابغاها اغنية بصوت بنت ', 'خلها شيلة حماسية ', 'can you sing it: ']) assert.equal(opens(q + P).lyrics, P, q);
  const T = P.split('\n').slice(1).join('\n'); for (const v of ['يا بنت بلدي يا قمر في الظلام', 'لي في هواكم قصة ما تنام']) assert.equal(opens('لحن لي هالقصيدة: ' + v + '\n' + T).lyrics, v + '\n' + T, v);
  const H = P.split('\n').slice(0, 3).join('\n') + '\n'; for (const v of ['انا على عهدك مدى هالدوام', 'ودي اشوفك كل يوم وعام', 'جيبي مليان بذكرى الغرام']) for (const q of [' كتبت هالقصيدة وابي احد يغنيها', ' ودي تصير اغنية']) assert.equal(opens(H + v + q).lyrics, H + v, v + q);
  assert.equal(opens(P + '\nسجلها لي بصوت حرمة').lyrics, P);
  const Q = 'هل تذكر الدرب القديم\nكم مرة ضاعت خطانا\nليش الليالي ما ترد\nوكيف نرجع من جديد'; assert.equal(opens(Q + '\nابي اغنية من هالكلمات').lyrics, Q);
  const D2 = 'كل ما هب النسيم وجاب ريحك\nرفرف القلب وتذكر ليالينا'; assert.equal(opens(D2 + '\nسوها اغنية').lyrics, D2);
  // حكاية عن القصيدة، أو بحث عن ملحّن، أو لحنها اسمًا: للمساعد
  for (const x of ['ابوي كان يغنيها لي', 'غناها لي ابوي', 'لحنها ملحن مشهور', 'ليت محمد عبده يغنيها', 'ابي ملحن يلحنها، تعرف احد؟', 'وش لحنها؟', 'لحنها جميل', 'اخوي بيلحنها لي', 'ابي كلمات اغنية مثل هذي']) assert.equal(opens(P + '\n' + x), null, x);
  // بعد أغنية لم تُفتح: طلب آخر أو كلام عابر لا يفتحها
  const R = [U(P + '\nسولي اياها اغنيه'), A(NO)]; assert.ok(opens('سوها', R)); assert.ok(opens('ابدا', R));
  for (const x of ['سو لي خطة تمرين', 'سوي لي سيرة ذاتية', 'سو لي نكتة', 'يلا ترجمها', 'يلا عطني وصفة عشا', 'نعم فاهم', 'اي فهمت', 'يلا باي', 'ابدا ما عجبني', 'نفذ صبري', 'go to sleep', 'كمل كلامك']) assert.equal(opens(x, R), null, x);
});

test('٣٢ رُفضت الأغنية: كلماته كما كتبها وزرّ واحد يعيدها هي، بلا اقتراح ولا تبديل ولو أرسله الخادم أو بقي في بطاقة قديمة', async () => {
  const L = 'يا أمي يا نور البيت\nيا رِيحة العود، والطيب\nسلامتك يا الغالية', fix = [{ from: 'يا رِيحة العود، والطيب', to: 'يا ريحة الورد والطيب' }]; let n = 0;
  const a = app({ server: (c) => (c.op === 'create' ? (++n === 1 ? J({ error: 'song_blocked', fix, idea: 'فكرة' }, 422) : framed({ title: 'نور', lines: [], ack: 1 })) : J({ ok: true })) });
  a.win.omranSongSend('لحّن هذي الكلمات:\n' + L); a.card(a.song()).btn(AR.songMake).fire('click'); await until(() => a.song().err, 'رفض');
  const c = a.card(a.song()); assert.ok(c.textContent.includes(AR.songEBlocked)); assert.ok(!c.textContent.includes(fix[0].to)); assert.deepEqual([a.song().lyrics, a.song().topic || '', a.song().fix], [L, '', undefined]);
  c.btn(AR.songMake).fire('click'); await until(() => a.song('done'), 'غُنّيت'); const sent = a.calls.filter((x) => x.op === 'create'); assert.deepEqual(sent.map((x) => x.body.lyrics), [L, L]); assert.notEqual(sent[0].body.job, sent[1].body.job);
  const g = app({ projects: [{ id: 'p', messages: [{ role: 'assistant', content: 'x', cards: { kind: 'song', song: { id: 'sgG', state: 'form', lyrics: L, err: 'songEBlocked', fix } } }] }] }); assert.ok(!g.card(g.song()).textContent.includes(fix[0].to));
  assert.doesNotMatch(AR.songEBlocked, /غيّر/); for (const l of LANGS) assert.doesNotMatch(read('i18n/' + l + '.js'), /songFixAsk|songFixGo/, l);
});

test('٣٥ مراجعة قبل النشر: النفي بأيّ صيغة ليس طلب إيقاع، والآلة المسمّاة تبقى، والبطاقة لا تنسى عودها، و«كلمات غيرها» لا تمسّ قصيدة كتبها', async () => {
  const P = 'يا نور عيني يا سماها\nيا نجمة الليل وضياها\nروحي تهيم في هواها\nوالقلب ما ينسى رضاها';
  const run = (ms, q) => { const a = app({ projects: [{ id: 'p', messages: ms }] }); assert.ok(a.win.omranSongSend(q), q); const m = a.state.projects[0].messages; return m[m.length - 1].cards.song; };
  const want = { 2: ['سوها اغنية بالعود وما ابي ايقاع', 'سوها اغنية بالعود لا ايقاع ولا طبل', 'سوها اغنية بالعود ولا تحط ايقاع', 'سوها اغنية بالعود بليا ايقاع', 'سوها اغنية بالعود بدون دف', 'سوها اغنية بالعود بدون بيانو', 'سوها اغنية بالعود بدون أي ايقاع أو طبول أو دفوف', 'make it a song with the oud, no drums', 'سوها اغنية فيها عود', 'سولي اغنية ومعاها عود', 'سولي اغنية جلسة عود', 'سوها اغنية عود هادي', 'سوها اغنية بآلة العود', 'make it a song with Arabic oud'],
    1: ['سوها اغنية بالعود والطبلة', 'سوها اغنية بالعود والمرواس', 'سوها اغنية بالعود مع تصفيق', 'سوها اغنية بالعود والموسيقى', 'سوها اغنية بالعود مع آلات ثانية', 'make it a song with oud and rhythm', 'سوها اغنية بالعود والكمان بدون طبل', 'سوها راب بالعود'], 0: ['سوها اغنية بدون عود', 'سوها اغنية بدون ايقاع'] };
  for (const k in want) for (const q of want[k]) { const s = run([], P + '\n' + q); assert.equal(s.oud || 0, +k, q); assert.equal(s.lyrics, P, q); }
  assert.equal(run([], 'سوي أغنية حب وعود').oud || 0, 0, 'وعود لا آلة');
  const card = (o) => [{ role: 'user', content: P + '\nلحنها' }, { role: 'assistant', _sys: 'song', content: 'جهّزت لك بطاقة الأغنية', cards: { kind: 'song', song: Object.assign({ id: 'sg1', state: 'form', lyrics: P, type: 'gulf', voice: 'female', mood: 'love', oud: 2 }, o) } }];
  for (const [o, q, k] of [[{}, 'لحنها بدون ايقاع', 2], [{ oud: 1 }, 'لحنها بدون ايقاع', 2], [{}, 'لحنها بصوت اماراتي', 2], [{}, 'سوها اغنية بصوت رجال', 2], [{}, 'ابيها بدون عود', 0], [{}, 'ابيها عود مع ايقاع', 1], [{ type: 'rap', oud: 0 }, 'ابيها بالعود', 1], [{ type: 'rap', oud: 0 }, 'ابيها عود فقط', 2], [{ type: 'rap' }, 'ابيها بصوت بنت', 2], [{}, 'سوها راب', 1]]) assert.equal(run(card(o), q).oud || 0, k, q + JSON.stringify(o));
  let n = 0; const a = app({ server: (c) => (c.op === 'write' ? J({ lyrics: 'كلمات من عندنا\nرقم ' + ++n, title: 'ت' }) : J({ ok: true })) });
  a.win.omranSongSend('سوي اغنية عن الأم'); await until(() => a.song().lyrics, 'كُتبت'); let c = a.card(a.song()); c.btn(AR.songRewrite).fire('click'); await until(() => /رقم 2/.test(a.song().lyrics || ''), 'غيرها');
  c = a.card(a.song()); const ta = c.all((x) => x.tagName === 'TEXTAREA')[0]; ta.value = P; ta.fire('input'); c.btn(AR.songRewrite).fire('click'); await new Promise((r) => setTimeout(r, 20)); assert.equal(n, 2); assert.equal(a.song().lyrics, P);
});

test('٣٦ المالك أرسل بطاقته ثلاث مرّات بلا سبب: الرمز فيها نفسها، ويختفي مع المحاولة التالية، ولا يظهر بلا رمز', async () => {
  const L = 'يا أمي يا نور البيت\nيا ريحة العود والطيب\nسلامتك يا الغالية'; let n = 0;
  const a = app({ owner: true, server: (c) => (c.op === 'create' ? (++n === 1 ? J({ error: 'song_copy', why: '400 recitation known' }, 422) : n === 2 ? J({ error: 'unavailable' }, 503) : framed({ title: 'نور', lines: [], ack: 1 })) : J({ ok: true })) });
  a.win.omranSongSend('لحّن هذي الكلمات:\n' + L); const go = () => a.card(a.song()).btn(AR.songMake).fire('click'), txt = () => a.card(a.song()).textContent;
  go(); await until(() => a.song().err, 'رفض'); assert.ok(txt().includes(AR.songECopy) && txt().includes('🩺 400 recitation known'));
  go(); await until(() => a.song().err === 'songEFail', 'عطل'); assert.ok(txt().includes('🩺 503 unavailable') && !txt().includes('recitation')); go(); await until(() => a.song('done'), 'غُنّيت');
  const b = app({ server: (c) => (c.op === 'create' ? J({ error: 'unavailable' }, 503) : J({ ok: true })) }); b.win.omranSongSend('لحّن هذي الكلمات:\n' + L); b.card(b.song()).btn(AR.songMake).fire('click'); await until(() => b.song().err, 'عطل'); assert.ok(!b.card(b.song()).textContent.includes('🩺'));
});

test('٣٧ «بدون غناء»: من الزرّ ومن الكتابة، بلا كلمات أيضًا، بلا زرّ إهداء، ولا يُلتقط من كلام آخر', async () => {
  const L = 'يا أمي يا نور البيت\nيا ريحة العود والطيب\nسلامتك يا الغالية', sent = [];
  const srv = (c) => { if (c.op === 'create') { sent.push(c.body); return framed({ title: 'نور', lines: [], voice: c.body.voice, type: c.body.type, ack: 1 }); } return J({ ok: true }); };
  const a = app({ server: srv }); a.win.omranSongSend('لحّن هذي الكلمات:\n' + L);
  a.card(a.song()).btn('🎼 ' + AR.songVNone).fire('click'); assert.equal(a.song().voice, 'none');
  a.card(a.song()).btn(AR.songMake).fire('click'); await until(() => a.song('done'), 'عزف'); assert.equal(sent[0].voice, 'none');
  assert.ok(!a.card(a.song('done')).textContent.includes(AR.songGift), 'لا كلمات فلا صفحة إهداء');
  /* كتابةً بعد البطاقة: كلماتها هي، وعود وحده */
  const b = app({ server: srv }); b.win.omranSongSend('لحّن هذي الكلمات:\n' + L); assert.equal(b.win.omranSongSend('سوها عزف عود بدون غناء'), true);
  let s = b.song(); assert.deepEqual([s.voice, s.oud, s.lyrics], ['none', 2, L]);
  /* وبلا بطاقة: بطاقة عزف بلا كلمات تُرسَل */
  const c = app({ server: srv }); assert.equal(c.win.omranSongSend('ابي عزف عود بدون غناء'), true); s = c.song(); assert.deepEqual([s.voice, s.oud, s.lyrics, s.state], ['none', 2, '', 'form']);
  c.card(s).btn(AR.songMake).fire('click'); await until(() => c.song('done'), 'عزف بلا كلمات'); assert.equal(sent[1].voice, 'none');
  for (const t of ['بدون كلام', 'ليش بدون غناء؟', 'ابي حفلة في دبي بدون غناء']) assert.equal(app({ server: srv }).win.omranSongSend(t), false, t);
  /* النشيد بلا آلات: لا عزف له */
  const d = app({ server: srv }); d.win.omranSongSend('لحّن هذي الكلمات:\n' + L); d.card(d.song()).btn('🎼 ' + AR.songVNone).fire('click'); d.card(d.song()).btn('🌙 ' + AR.songTNasheed).fire('click');
  d.card(d.song()).btn(AR.songMake).fire('click'); await until(() => d.song('done'), 'نشيد'); assert.equal(sent[2].voice, 'male');
});

test('٣٨ «بدون غناء» بكلامه الطبيعيّ: مع القصيدة وبعدها وبعد كلام، والتعديل بعدها يبقى عزفًا أو يعود غناءً كما قال', async () => {
  const P = 'يا دار زايد فيك طاب المقام\nوالليل من نورك تجلى الظلام\nسيفك على هام العدا ما ينام\nوالقلب يهوى فيك كل السلام', srv = () => J({ ok: true });
  const A = (t) => ({ role: 'assistant', content: t }), U = (t) => ({ role: 'user', content: t }), C = (o) => ({ role: 'assistant', _sys: 'song', content: 'جهّزت', cards: { kind: 'song', song: Object.assign({ id: 'sgx', state: 'form', lyrics: P, type: 'gulf', voice: 'male', mood: 'love' }, o) } });
  const go = (t, msgs) => { const a = app({ server: srv, projects: [{ id: 'p', messages: (msgs || []).slice() }] }), n = (msgs || []).length, ok = a.win.omranSongSend(t), m = a.state.projects[0].messages, l = m[m.length - 1]; return ok && m.length > n && l.cards ? Object.assign({ said: m[m.length - 2].content }, l.cards.song) : null; };
  for (const t of ['لحن هذي الكلمات بدون غناء:\n' + P, 'لحّن هذي الكلمات عود بدون غناء:\n' + P, P + '\nابي لحن بدون غناء لهذي الكلمات']) { const s = go(t); assert.ok(s, t); assert.deepEqual([s.voice, s.lyrics, s.state, s.said], ['none', P, 'form', t], t); }
  for (const t of ['سوي اغنية بدون غناء', 'سوي شيلة بدون غناء', 'ابي لحن خليجي بدون غناء', 'ممكن عزف عود بدون غناء؟', 'تكفى سولي عزف عود بدون غناء', 'ابي عزف عود هادي بدون غناء', 'أبي عزف عود بدون غنا', 'سوي عزف عود من دون غناء', 'ابي عزف عود بدون غناء عشان اغني عليه']) { const s = go(t); assert.ok(s, t); assert.deepEqual([s.voice, s.lyrics, s.state], ['none', '', 'form'], t); }
  assert.equal(go('ابي عزف عود حزين بدون غناء').mood, 'sad');
  for (const t of ['ابي عود بدون كلام', 'عطني عود بدون كلام', 'خلصنا بدون كلام', 'ابي رحلة بدون موسيقى']) assert.equal(go(t), null, t);
  assert.equal(go('لحّن هذي الكلمات:\nوالعود يعزف لي بدون كلام\n' + P).voice, 'male', 'داخل القصيدة لا في طلبها');
  /* كلماته لا تضيع: بعد الأغنية وفيديوها، وبعد كلام، وبعد حذف بطاقتها */
  const done = C({ id: 'sd1', state: 'done', from: 'sgx', lyrics: undefined, lines: P.split('\n').map((t) => ({ t })) }), vid = { role: 'assistant', content: 'v', cards: { kind: 'song', song: { v: 1, id: 'sv1', state: 'vform', from: 'sd1' } } };
  for (const h of [[C()], [C(), done], [done], [C(), done, vid], [C(), U('كم السعر'), A('عشرين نقطة')], [U(P), A('حلوة')]]) { const s = go('سوها عزف عود بدون غناء', h); assert.ok(s); assert.deepEqual([s.voice, s.oud, s.lyrics], ['none', 2, P]); }
  for (const t of ['لحنها بدون غناء', 'لحنها بدون صوت', 'نفس الاغنية بدون غناء']) assert.equal(go(t, [C()]).voice, 'none', t);
  assert.equal(go('بدون كلمات', [C(), done, vid]), null, 'زرّ بطاقة الفيديو');
  const own = C({ id: 'sdo', state: 'done', own: 1, lyrics: undefined }), ownV = { role: 'assistant', content: 'v', cards: { kind: 'song', song: { v: 1, id: 'sv2', state: 'vform', from: 'sdo' } } };
  for (const h of [[own], [own, ownV], [own, U('وش يقول'), Object.assign(A('يقول…'), { _clip: 'sdo' })]]) assert.equal(go('سوها موسيقى بدون غناء', h), null, 'مقطعه هو');
  /* بعد بطاقة العزف */
  const none = C({ voice: 'none', oud: 2 }), blank = C({ voice: 'none', oud: 2, lyrics: '' });
  for (const h of [[none], [blank]]) for (const [t, v] of [['ابدا', 'none'], ['سوها شيلة', 'none'], ['ابيها حزينة', 'none'], ['سوها بصوت بنت', 'female']]) { const s = go(t, h); assert.ok(s, t); assert.equal(s.voice, v, t); }
  for (const t of ['ابي غناء', 'سوها مع غناء', 'سوها اغنية']) assert.equal(go(t, [none]).voice, 'male', t);
  assert.equal(go('ابيها بالعود', [C({ voice: 'none', type: 'nasheed' })]).voice, 'male', 'النشيد كان مغنّى');
  /* تعديل الرسالة وإعادة إرسالها */
  const e = app({ server: srv, projects: [{ id: 'p', messages: [U('ابي عزف عود بدون غناء'), blank] }] }); e.win.__chatEditRequest = { projectId: 'p', index: 0 }; assert.equal(e.win.omranSongSend('سوي لي لحن عود بدون غناء'), true); const em = e.state.projects[0].messages; assert.equal(em.length, 2); assert.equal(em[1].cards.song.voice, 'none');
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
  for (const [code, err, key] of [[422, 'song_blocked', 'songEBlocked'], [422, 'song_copy', 'songECopy'], [402, 'points_insufficient', 'songEPoints'], [503, 'unavailable', 'songEFail'], [429, 'song_busy', 'songEBusy'], [422, 'song_quran', 'songEQuran']]) {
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
  const c = read('js/app-37-cards.js'); assert.match(c, /cards\.kind === 'office' \|\| cards\.kind === 'song'\) && \(window\.__omLateReady === false/); assert.match(c, /return window\.omranSongCard\(cards\.song\)/);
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

test('١٩ زرّ التشغيل لا يسكت (المالك: «الزر التشغيل في الهاتف لا يعمل»): ⏳ أثناء التنزيل، وكلّ توقّف له سطر، ونسخة تالفة تُستبدل', async () => {
  const mk = (over) => { const o = Object.assign({ plays: 0, projects: [{ id: 'p1', messages: [{ role: 'assistant', content: '🎵', cards: { kind: 'song', song: { id: 's1', state: 'done', title: 'أ', lines: [], sid: 'srv1' } } }, { role: 'assistant', content: '🎵', cards: { kind: 'song', song: { id: 's2', state: 'done', title: 'ب', lines: [] } } }] }] }, over);
    o.Audio = class { constructor() { this.paused = true; this.currentTime = 0; this.duration = 60; this.on = {}; o.player = this; } addEventListener(k, f) { this.on[k] = f; } async play() { o.plays++; this.paused = false; const e = o.fail && o.fail(o.plays); if (e) { const x = new Error(e); x.name = e; throw x; } } pause() { this.paused = true; } };
    const a = app(o); a.o = o; a.c = [0, 1].map((i) => a.card(o.projects[0].messages[i].cards.song)); a.play = (i) => a.c[i || 0].all((e) => /omSgPlay/.test(e.className))[0]; a.tap = (i) => a.play(i).fire('click'); a.has = (k, i) => a.c[i || 0].textContent.includes(AR[k]); return a; };
  const mp3 = () => new Response(Buffer.alloc(4000, 7), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
  // أغنية من جهاز آخر على خطّ بطيء: علامة تحميل، وضغطات زائدة لا تنزّل مرّتين
  let go; const a = mk({ server: () => new Promise((r) => { go = () => r(mp3()); }) }); a.tap(); await until(() => a.has('songLoading'), '⏳'); assert.equal(a.play().textContent, '⏳'); a.tap(); a.tap(); assert.equal(a.calls.length, 1);
  go(); await until(() => a.o.plays === 1, 'بدأ'); await until(() => a.play().textContent === '❚❚', 'أيقونة'); assert.ok(!a.has('songLoading')); a.tap(); assert.equal(a.o.player.paused, true);
  // الشبكة غير «الأغنية ليست هنا»
  const b = mk({ server: async () => J({ error: 'unavailable' }, 503) }); b.tap(); await until(() => b.has('songNoNet'), 'شبكة'); assert.equal(b.play().textContent, '▶'); b.tap(1); await until(() => b.has('songGone', 1), 'ليست هنا');
  const n = mk({ server: async () => J({ error: 'not_found' }, 404) }); n.tap(); await until(() => n.has('songGone'), '٤٠٤');
  // مكالمة مفتوحة
  const c = mk({ server: async () => mp3() }); c.ctx.mahaCallActive = true; c.tap(); assert.ok(c.has('songCallOn')); assert.equal(c.o.plays, 0); c.ctx.mahaCallActive = false; c.tap(); await until(() => c.o.plays === 1, 'بعد المكالمة'); await until(() => !c.has('songCallOn'), 'يُمسح');
  // المتصفّح يطلب ضغطة جديدة
  const d = mk({ server: async () => mp3(), fail: (k) => k === 1 && 'NotAllowedError' }); d.tap(); await until(() => d.has('songTap'), 'ضغطة'); d.tap(); await until(() => d.play().textContent === '❚❚', 'ثانية'); assert.ok(!d.has('songTap')); assert.equal(d.calls.length, 1);
  // نسخة الجهاز تالفة: تُستبدل من الخادم وحدها؛ وإن بقي الرفض فسطر يقول ما العمل
  const e = mk({ server: async () => mp3(), fail: (k) => k === 1 && 'NotSupportedError' }); e.idb['song-s1'] = new Blob(['x']); e.tap(); await until(() => e.play().textContent === '❚❚', 'بُدّلت'); assert.equal(e.calls.length, 1); assert.equal(e.idb['song-s1'].size, 4000);
  const f = mk({ server: async () => mp3(), fail: () => 'NotSupportedError' }); f.idb['song-s2'] = new Blob(['x']); f.tap(1); await until(() => f.has('songNoPlay', 1), 'رفض'); assert.equal(f.o.plays, 2); await until(() => f.play(1).textContent === '▶', 'أيقونة'); f.tap(1); await until(() => f.o.plays === 4, 'الضغطة التالية محاولة لا إيقاف');
  // ضغط أغنية ثانية والأولى تُنزَّل: الثانية وحدها تشتغل
  let late; const g = mk({ server: () => new Promise((r) => { late = () => r(mp3()); }) }); g.idb['song-s2'] = new Blob(['x']); g.tap(); await until(() => late, 'طلب'); g.tap(1); await until(() => g.play(1).textContent === '❚❚', 'الثانية'); late(); await new Promise((r) => setTimeout(r, 30)); assert.equal(g.o.plays, 1); assert.equal(g.play(1).textContent, '❚❚'); assert.equal(g.play(0).textContent, '▶');
  // السطر تحت زرّ التشغيل، لا آخر البطاقة وراء صندوق الكتابة
  const kids = f.c[1].all((x) => /omSgHint/.test(x.className))[0].parentNode.children; assert.match(kids[kids.findIndex((x) => /omSgHint/.test(x.className)) - 1].className, /omSgRow/);
  // أغنية لم تُحفظ على الجهاز تقولها، ومكالمة فشل مايكها تُنهى كاملة فلا يبقى شريطها فوق الزرّ
  const full = { id: 'u1', state: 'done', title: 'أ', lines: [], unsaved: 1 }, h = app({ projects: [{ id: 'p1', messages: [{ role: 'assistant', content: '🎵', cards: { kind: 'song', song: full } }] }] }); assert.ok(h.card(full).textContent.includes(AR.songUnsaved)); assert.match(SRC, /unsaved: kept \? 0 : 1/);
  assert.match(read('js/app-08-maha.js'), /mahaSetState\('error', __m\);\s+mahaEndCall\(\);[^\n]*\n\s+alert\(__m\);/);
  // أغنيتان: فشل الأولى المتأخّر لا يوقف الثانية، وإيقاف الثانية لا يلغي الأولى وهي تُنزَّل، ومكالمة فُتحت أثناء الاستبدال لا يعلوها صوت
  let c1; const slow = () => new Promise((r) => { c1 = () => r(mp3()); });
  const x = mk({ server: slow, fail: (k) => k === 1 && 'NotSupportedError' }); x.idb['song-s1'] = new Blob(['x']); x.idb['song-s2'] = new Blob(['x']); x.tap(); await until(() => c1, 'استبدال'); x.tap(1); await until(() => x.play(1).textContent === '❚❚', 'الثانية'); c1(); await new Promise((r) => setTimeout(r, 30)); assert.equal(x.o.player.paused, false); assert.equal(x.play(1).textContent, '❚❚');
  c1 = null; const y = mk({ server: slow }); y.idb['song-s2'] = new Blob(['x']); y.tap(1); await until(() => y.o.plays === 1, 'الثانية'); y.tap(); await until(() => c1, 'تنزيل'); y.tap(1); assert.equal(y.o.player.paused, true); c1(); await until(() => y.play().textContent === '❚❚', 'الأولى بعد تنزيلها');
  c1 = null; const z = mk({ server: slow, fail: (k) => k === 1 && 'NotSupportedError' }); z.idb['song-s1'] = new Blob(['x']); z.tap(); await until(() => c1, 'استبدال'); z.ctx.mahaCallActive = true; c1(); await until(() => z.has('songCallOn'), 'مكالمة'); assert.equal(z.o.plays, 1);
});

test('٣٣ راب ودي جي: بأيّ صياغة، على القصيدة وبعد البطاقة، والدي جي المستأجَر ليس أغنية', () => {
  const P = 'يا دار زايد فيك طاب المقام\nوالليل من نورك تجلى الظلام\nمشيت دربي والهوى لي امام\nوالقلب يهوى فيك كل السلام';
  const go = (x, m) => { const a = app({ projects: [{ id: 'p', messages: m || [] }] }); return a.win.omranSongSend(x) ? a : null; };
  for (const [q, type] of [['سوها راب', 'rap'], ['سوها دي جي', 'dj'], ['ابيها دي جي', 'dj'], ['سوها اغنية راب', 'rap'], ['سوها ريمكس', 'dj'], ['make it a rap', 'rap'], ['لحن هذي الكلمات دي جي', 'dj']])
    for (const x of [P + '\n' + q, q + '\n' + P]) { const s = go(x).song(); assert.deepEqual([s.type, s.lyrics], [type, P], x); }
  const f = () => [{ role: 'user', content: 'x' }, { role: 'assistant', content: 'c', cards: { kind: 'song', song: { id: 's0', state: 'form', lyrics: P, type: 'gulf', voice: 'male', mood: 'happy' } } }];
  for (const [q, type] of [['سوها راب', 'rap'], ['ابيها دي جي', 'dj']]) { const s = go(q, f()).song(); assert.deepEqual([s.type, s.lyrics], [type, P], q); }
  assert.equal(go('سوي اغنية راب عن دبي').song().type, 'rap'); assert.equal(go(P + '\nسوها اغنية بدون دي جي').song().type, 'gulf');
  for (const q of ['ابي دي جي لحفلة عرس', 'كم سعر الدي جي', 'شو يعني راب', 'سوي بوستر دي جي', 'سوي لي برنامج حفل فيه دي جي', 'اكتب لي راب']) assert.equal(go(q), null, q);
  /* «عود فقط» ثمّ «دي جي»: الاختيار يصير «العود يقود» */
  const a = go(P + '\nسوها اغنية عود فقط'), c = a.card(a.song()); assert.equal(a.song().oud, 2); c.btn('🎧 ' + AR.songTDj).fire('click'); assert.deepEqual([a.song().type, a.song().oud], ['dj', 2]); assert.deepEqual([AR.songOLead, AR.songOSolo].map((x) => c.all((n) => n.tagName === 'BUTTON' && n.textContent.includes(x))[0].attrs['aria-pressed']), ['true', 'false']);
  /* ما وجدته المراجعة: النفي والموضوع والشخص ليست أسلوبًا، والرموز لا تحجبه، ولا بيت يضيع، ولا مهمّة أخرى تُخطف */
  for (const [q, type] of [['سوها شيلة ما ابي راب', 'shela'], ['سوها شيلة ما فيها دي جي', 'shela'], ['make it a song without any rap', 'gulf'], ['سوها شيلة لصديقي الدي جي', 'shela'], ['سوها شيلة ريمكس', 'dj'], ['سوها راب🔥', 'rap'], ['سوها «دي-جي»', 'dj'], ['سوها هيب هوب', 'rap'], ['make it rap', 'rap']]) { const s = go(P + '\n' + q).song(); assert.deepEqual([s.type, s.lyrics], [type, P], q); }
  const V = P + '\nوخلي الدي جي يعلي غنانا بسلام'; assert.deepEqual([go(V + ' سوها راب').song().type, go(V + ' سوها راب').song().lyrics], ['rap', V]);
  for (const [q, type] of [['ابي راب', 'rap'], ['ابي دي جي', 'dj'], ['سوها DJ', 'dj'], ['make it rap', 'rap']]) { const s = go(q, f()).song(); assert.deepEqual([s.type, s.lyrics], [type, P], q); }
  for (const q of ['سوي شيلة عن مزارع يحب الراب', 'سوي شيلة مدح لدي جي خالد']) assert.equal(go(q).song().type, 'shela', q);
  for (const q of ['سوي راب دجاج', 'ابي دي جي عن طريق النت', 'make a remix button', 'make a rap album cover', 'remix it', 'عندي حفلة تخرج\nابي قاعة في دبي\nوابي دي جي']) assert.equal(go(q), null, q);
});

test('٣٤ البطاقة مفتوحة والمساعد «ما أنشأت بطاقة»: «ابدا» و«وينها» تفتحانها ثانية، ونفيه يصير البطاقة', () => {
  const P = 'يا دار زايد فيك طاب المقام\nوالليل من نورك تجلى الظلام\nمشيت دربي والهوى لي امام\nوالقلب يهوى فيك كل السلام', N = require('../api/_lib/song-note.js');
  const no = 'ما عندي أداة تولّد الأغنية الصوتية هنا، لذلك ما أقدر أنفّذ التسجيل. **وقولي «جهّزت لك بطاقة الأغنية» كان خطأ؛ ما أنشأت بطاقة ولا تسجيلًا.** أعتذر عن تضييع وقتك وتكرار الطلب عليك.\n\nينقصني أداة لتوليد الغناء الصوتي؛ الأدوات المتاحة هنا ما تتيح تسجيل كلماتك بصوت إماراتي مع العود.';
  const U = (content) => ({ role: 'user', content }), A = (content) => ({ role: 'assistant', content }), base = () => [U(P + '\nسولي اغنيه بالعود'), Object.assign(A('جهّزت لك بطاقة الأغنية — راجع الكلمات واختر اللحن 👇'), { _sys: 'song', cards: { kind: 'song', song: { id: 's0', state: 'form', lyrics: P, type: 'gulf', voice: 'female', mood: 'love', oud: 1, dial: 'sa' } } })];
  const run = (q, ms) => { const a = app({ projects: [{ id: 'p', messages: ms }] }); return a.win.omranSongSend(q) ? a.song() : null; };
  for (const q of ['ابدا', 'نفذ', 'وينها', 'وين الاغنية؟', 'ليش ما سويتها', 'ما اشوف البطاقة', 'ابي اسمعها', 'شو اسوي الحين']) for (const ms of [base(), base().concat(U('ابدا'), A(no))]) { const s = run(q, ms); assert.deepEqual(s && [s.lyrics, s.state, s.oud, s.voice, s.mood, s.dial], [P, 'form', 1, 'female', 'love', 'sa'], q); }
  for (const q of ['شكرا', 'تمام', 'سوي لي صورة', 'وين الفيديو', 'مافي مشكلة', 'لا تسويها', 'سوها عرض بوربوينت', 'كم السعر', 'ابي الاغنية الاصلية']) assert.equal(run(q, base()), null, q);
  assert.equal(run('وينها', base().concat(U('وش رايك في القصيده'), A('جميلة وموزونة.'))), null, 'كلام آخر بعدها');
  /* ما فات الواجهة فنفاه المساعد: ردّه نفسه يصير البطاقة، بلا إنشاء ولا خصم */
  const a = app({ projects: [{ id: 'p', messages: base() }] }), ms = a.state.projects[0].messages; assert.ok(!a.win.omranSongSend('تمام')); ms.push(U('تمام'), A(no)); assert.equal(a.win.omranSongAfter('p'), true);
  assert.equal(ms.length, 4); assert.deepEqual([ms[3].cards.song.lyrics, ms[3].cards.song.voice, /ما أنشأت/.test(ms[3].content)], [P, 'female', false]); assert.equal(a.calls.length, 0);
  const b = app({ projects: [{ id: 'p', messages: base() }] }), mb = b.state.projects[0].messages; b.win.omranSongSend('شكرا'); mb.push(U('شكرا'), A('العفو.')); assert.equal(b.win.omranSongAfter('p'), false);
  assert.match(N.turnNote('ليش ما سويتها', base().concat(U('ليش ما سويتها'))), /ردّ سابق لك فذاك الردّ هو الخطأ/); assert.equal(N.turnNote('شو الطقس', [U('شو الطقس')]), '');
});

test('٣٩ v-song-full: تراب ودريل وراب بكلام الناس — ولا يضيع ما كتبه، ولا تُخطف «تراب الوطن» ولا دريل الجدار ولا دي جي العرس', () => {
  const POEM = 'يا دار زايد يا هوى البال\nفيك الوفا والعز والجود\nمن شافك يحبك بلا سؤال\nوانتي بقلوب الناس موعود';
  const run = (s, before) => { const a = app({ video: true, cover: true, server: () => new Promise(() => {}), projects: [{ id: 'p', messages: before || [] }] }), n = (before || []).length; a.win.omranSongSend(s); const ms = a.state.projects[0].messages.slice(n).map((m) => m.cards && m.cards.song).filter(Boolean); return ms.pop() || null; };
  const poem = [{ role: 'user', content: 'اكتب شعر عن الدار' }, { role: 'assistant', content: POEM }], done = [{ role: 'user', content: 'x' }, { role: 'assistant', content: '🎵', cards: { kind: 'song', song: { id: 'sgO', state: 'form', type: 'gulf', voice: 'male', mood: 'happy', lyrics: POEM } } }];
  for (const [t, ls] of [
    ['trap', ['سوي اغنية تراب حزينة عن الفراق', 'سوي اغنية تراب حماسية عن دبي', 'ابي اغنية تراب حماسية عن دبي', 'سوي اغنية تراب باسم خالد', 'سوي اغنية تراب لصديقي خالد', 'سوي اغنية بأسلوب التراب عن الليل', 'سوي لي تراب خليجي عن علياء ومريم', 'سوي تراب عن مها', 'راب تراب عن مها', 'سوي اغنية تراب عن الصداقة', 'make a trap song about my friends', 'سوي أغنية عن السيارات ستايل تراب', 'make a song about cars in trap style', 'ابي أغنية تراب', 'أبغى أغنية تراب بصوت رجل', POEM + '\nسويها بستايل تراب']],
    ['drill', ['سوي دريل عن مها', 'ابي دريل خليجي عن مها', 'سوي اغنية دريل قوية عن الشغل', 'make a drill track about Maha', 'سوي أغنية عن دبي بأسلوب الدريل', 'سوي أغنية عن الليل وخلها دريل', POEM + '\nسويها ستايل دريل']],
    ['rap', ['راب حماسي عن علياء ومريم', 'سوي راب خليجي قوي عن علياء ومريم', 'سوي راب باسم خالد', 'make a rap about cars']],
    ['gulf', ['سوي اغنية عن تراب الوطن', 'سوي اغنية وطنية تراب اماراتي غالي', 'سوي اغنية تراب عماني طاهر']], ['shela', ['سوي شيلة تراب عماني']],
  ]) for (const s of ls) { const c = run(s); assert.ok(c, s); assert.equal(c.type, t, s); }
  assert.notEqual((run('سوي أغنية عن الدريل') || {}).type, 'drill'); assert.notEqual((run('ابي أغنية تراب الوطن') || {}).type, 'trap'); assert.equal(run(POEM + '\nسويها بستايل تراب').lyrics, POEM);
  for (const s of ['سوي أغنية راب مضحكة عن القطط', 'make a funny rap about my cat', 'سوي راب عن عيد ميلاد خالد']) assert.equal(run(s).mood, 'happy', s); assert.equal(run('سوي راب عن مها').mood, 'strong');
  /* كلماته هو */
  for (const s of ['سوي راب عن هالكلمات', 'سوي راب عن هذي القصيدة', 'ابي راب عن هالقصيدة', 'سوي راب عن دبي من الكلمات اللي فوق', 'سوي اغنية راب عن هذي الكلمات', 'سوي ديجي عن هالكلمات']) { const c = run(s, poem); assert.ok(c && c.lyrics.includes('فيك الوفا والعز والجود'), s); }
  for (const s of ['سوها تراب حماسية', 'حولها الى تراب', 'سوها تراب']) { const c = run(s, done); assert.ok(c, s); assert.equal(c.type, 'trap', s); }
  const one = run('لحن هذي القصيدة يا وطني يا غالي الاثمان تراب اماراتي يفوح عنبر نفديك بالروح والوجدان وانت في القلب دوم اكبر'); assert.ok(one); assert.equal(one.type, 'gulf', 'التراب داخل بيته هو الأرض');
  for (const s of ['create a fire drill', 'make a drill about fire safety', 'make a drill for my football team', 'create a vocabulary drill', 'create a mouse trap', 'make a trap for my cat', 'ابي دي جي حق العرس', 'اريد دي جي حق عرس في دبي', 'جهز دي جي حق الحفلة', 'ابي دريل حق الجدار', 'عطني دريل حق النجارة', 'ابي ريمكس حق اغنية محمد عبده', 'ابي تراب زراعي', 'وين احصل تراب ناعم', 'عندي دريل خربان']) assert.equal(run(s), null, s);
  const both = run('سوي راب عن دبي مع غلاف وفيديو'); assert.ok(both.cover && both.video); assert.doesNotMatch(both.topic, /غلاف|فيديو/);
  const low = run(POEM + '\nسوي اغنية مع غلاف'); assert.equal(low.cover, 1); assert.equal(low.lyrics, POEM);
  const N = require('../api/_lib/song-note.js'), U = (s) => [{ role: 'user', content: s }];
  for (const s of ['سوي دريل', 'ابي دريل', 'سوي تراب', 'make me a trap beat']) assert.ok(N.turnNote(s, U(s)), s); for (const s of ['ابي تراب زراعي', 'كيف احضر تراب للنباتات', 'fire drill checklist']) assert.equal(N.turnNote(s, U(s)), '', s);
});
