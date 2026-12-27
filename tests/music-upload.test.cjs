// tests/music-upload.test.cjs — v-music-upload (المالك ٢٦ ديسمبر ٢٠٢٦: «إذا أرسلت مقطع موسيقي يتحول إلى طريقة أخرى… لا أستطيع تحميل المقطع الموسيقي»)
// كان الملفّ الصوتيّ يُرفض بـ«أرسله PDF أو DOCX». الآن بطاقة يسمعها منها، ويسوّي لها فيديو، ويسأل عن كلماتها. لا شبكة ولا توليد.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, J, until, AR, read } = require('./_song-app.cjs');
const server = (over) => (c) => {
  if (c.op !== 'video-watch') return J({});
  const s = /step=(\w+)/.exec(c.url)[1], r = over && over(s, c); if (r) return r;
  return J(s === 'start' ? { ok: true, id: 'j1', chunk: 2621440 } : s === 'chunk' ? { ok: true, offset: 5000, done: true } : { ok: true, result: 'يا خيلنا يا عزّنا', cost: 9, sec: 181 });
};
const clip = (o) => Object.assign({ name: 'خيل زايد.mp3', isImage: false, isAudioClip: true, blob: new Blob([Buffer.alloc(5000, 1)], { type: 'audio/mpeg' }), mime: 'audio/mpeg', size: 5000, durationSec: 181, label: 'خيل زايد.mp3 · 3:01' }, o);
const boot = (o) => { const a = app(Object.assign({ video: true, clip: true, server: server(o && o.over), atts: [clip(o && o.clip)] }, o)); a.win.__omranCosts.video_watch_base = 1; a.win.__omranCosts.video_watch_min = 2; a.ms = () => a.state.projects[0].messages; a.own = () => { const m = [].concat(...a.state.projects.map((p) => p.messages)).filter((x) => x.cards && x.cards.song.own); return m.length && m[m.length - 1].cards.song; }; a.steps = () => a.calls.filter((c) => c.op === 'video-watch').map((c) => /step=(\w+)/.exec(c.url)[1]).join(); return a; };

test('١ الملفّ الصوتيّ شريحة 🎵 لا «أرسله PDF»: بالنوع أو بالامتداد، والفيديو وقوائم التشغيل وMIDI كما كانت', async () => {
  const w = boot().win, f = (name, type) => ({ name, type, size: 5000, arrayBuffer: async () => new ArrayBuffer(5000) });
  for (const x of [['a.mp3', 'audio/mpeg'], ['a.MP3', ''], ['a.m4a', 'audio/x-m4a'], ['PTT-1.opus', ''], ['rec', 'audio/webm'], ['a.webm', 'audio/webm;codecs=opus'], ['a.wav', 'audio/wav']]) {
    assert.equal(w.omranIsAudioFile(f(...x)), true, x[0]); assert.equal(w.omranIsVideoFile(f(...x)), false, x[0]);
    const a = await w.omranVideoAttachment(f(...x)); assert.equal(a.isAudioClip, true); assert.equal(a.isVideoWatch, undefined); assert.ok(a.blob);
  }
  for (const x of [['a.mp4', 'video/mp4'], ['a.webm', 'video/webm'], ['a.webm', '']]) { assert.equal(w.omranIsAudioFile(f(...x)), false); assert.equal((await w.omranVideoAttachment(f(...x))).isVideoWatch, true); }
  for (const x of [['a.m3u', 'audio/x-mpegurl'], ['a.mid', 'audio/midi'], ['a.txt', 'text/plain'], ['a.pdf', 'application/pdf']]) assert.equal(w.omranIsAudioFile(f(...x)) || w.omranIsVideoFile(f(...x)), false, x[0]);
  const bad = await w.omranVideoAttachment(f('a.wma', 'audio/x-ms-wma')); assert.ok(bad.error && bad.text.includes(AR.auFormat));
  assert.ok((await w.omranVideoAttachment(Object.assign(f('a.mp3', ''), { size: 101 * 1048576 }))).text.includes(AR.auTooBig));
  const A9 = read('js/app-09-attach.js'); assert.ok(A9.indexOf('window.omranIsAudioFile(file)') < A9.indexOf('file.size > MAX_ATTACH_FILE_BYTES')); assert.ok(A9.includes('window.omranClipSend(text)'));
});

test('٢ بلا كلام: بطاقة يسمعها وينزّلها باسمه وصيغته ويسوّي لها فيديو — بلا أيّ نداء ولا خصم ولا رابط إهداء', async () => {
  const a = boot({ clip: { name: 'خيل زايد.m4a' }, token: '' }); assert.equal(a.win.omranClipSend(''), true);
  assert.equal(a.ms().length, 2); assert.equal(a.ms()[0].content, 'خيل زايد'); assert.equal(a.ms()[1]._sys, 'song'); assert.equal(a.ms()[1].content, AR.auReady); assert.equal(a.ctx.pendingAttachments.length, 0);
  assert.ok(!JSON.stringify(a.state).includes('blob'), 'البايتات خارج الحالة المحفوظة'); await until(() => a.idb['song-' + a.own().id], 'حُفظ على الجهاز');
  const c = a.card(a.own()); assert.ok(c.textContent.includes('خيل زايد')); assert.equal(c.btn(AR.songGift), undefined); assert.ok(c.btn(AR.auListen).textContent.includes('9'), 'السعر على الزرّ قبل الضغط');
  c.btn('⬇️').fire('click'); await until(() => a.log.saved.length, 'تنزيل'); assert.equal(a.log.saved[0], 'خيل زايد.m4a');
  c.btn(AR.svidBtn).fire('click'); const v = a.song('vform'); assert.equal(v.from, a.own().id); const form = a.card(v); assert.ok(!form.textContent.includes(AR.svidWords), 'بلا كلمات لا سؤال عنها');
  assert.equal(a.calls.length, 0);
  const full = boot({ idbDown: true }); full.win.omranClipSend(''); await until(() => full.own().unsaved, 'مساحة ممتلئة'); assert.ok(full.card(full.own()).textContent.includes(AR.auUnsaved));
});

test('٣ «سوّ فيديو …» مع المقطع = فيديو له بوصفه بلا سماع مدفوع؛ وغيره سؤال', () => {
  for (const [s, d] of [['سوّ فيديو خيل تركض', 'خيل تركض'], ['سو لها فيديو بحر', 'بحر'], ['حوّله لفيديو', ''], ['حول المقطع إلى فيديو فيه صقور', 'صقور'], ['ابي فيديو لهذا المقطع عن دبي', 'دبي'], ['فيديو', ''], ['حطها في فيديو', ''], ['make a video of horses running', 'horses running'], ['turn it into a video', ''], ['حوّل الملف الصوتي إلى فيديو', ''], ['ممكن تحولها لفيديو؟', ''], ['سويلها فيديو خيل', 'خيل'], ['سوي لي فيديو من هالمقطع؟', ''], ['can you make a music video?', ''], ['turn this audio into a video', ''], ['يا عمران سو فيديو', ''], ['سو فديو', ''], ['لو سمحت سو فيديو من المقطع هذا', ''], ['make a video for this song with the sea', 'the sea']]) {
    const a = boot(); a.win.omranClipSend(s); const v = a.song('vform'); assert.ok(v, s); assert.equal(v.desc, d, s); assert.equal(a.calls.length, 0, s);
  }
  for (const s of ['وش يقول؟', 'اكتب الكلمات', 'هذي أغنيتي', 'كيف أسوي فيديو؟', 'what is this song?', 'وش رايك في الفيديو كليب حقها', 'الفيديو حلو بس ابي كلمات الاغنية', 'video quality is bad, what does he say']) { const a = boot(); a.win.omranClipSend(s); assert.equal(a.song('vform'), undefined, s); }
});

test('٤ سؤال عن المقطع: يُرفع ويُسمع، والجواب رسالة تحت البطاقة، و«سوّ لها فيديو» بعده للمقطع نفسه', async () => {
  const a = boot(); a.win.omranClipSend('وش يقول؟'); assert.ok(a.card(a.own()).textContent.includes(AR.auUploading), 'الحالة على البطاقة'); await until(() => a.ms().length === 3, 'جواب');
  assert.equal(a.steps(), 'start,chunk,run'); const run = a.calls.filter((c) => /run/.test(c.url))[0]; assert.equal(run.body.prompt, 'وش يقول؟');
  assert.ok(a.ms()[2].content.startsWith('يا خيلنا') && a.ms()[2].content.includes('9')); assert.equal(a.ms()[2]._sys, undefined); assert.ok(a.card(a.own()).btn(AR.auListen), 'سمع ما يقول، والكلمات كاملة زرّ بسعره');
  assert.equal(a.win.omranSongSend('سوّ لها فيديو خيل'), true); assert.equal(a.song('vform').from, a.own().id);
});

test('٥ بعد البطاقة: ما يخصّ المقطع يذهب إليه، والكلام العاديّ لا يُسمع له المقطع ولا يُخصم عليه شيء', async () => {
  const a = boot(); a.win.omranClipSend('');
  for (const s of ['شكرا', 'كيف الجو اليوم؟', 'سوّ أغنية لأمي', 'اكتب لي كلمات تهنئة بالعيد لأخوي', 'شو يقول الطقس اليوم', 'وش يقول القانون في الإجازات؟', 'وش تقول؟', 'ترجم هذا الكلام للإنجليزي: صباح الخير', 'عطني كلام حلو لأمي', 'اسمع أنا زعلان منك', 'write lyrics about dubai', 'write a poem with sad lyrics', 'give me the audio', 'أسمعها الحين', 'اسمع الأغنية الحين']) assert.equal(a.win.omranClipSend(s), false, s);
  assert.equal(a.calls.length, 0);
  a.win.__omMode = 'cc'; assert.equal(a.win.omranClipSend('اكتب كلماتها'), false); a.win.__omMode = '';
  assert.equal(a.win.omranClipSend('اكتب لي كلماتها'), true); await until(() => a.ms().length === 4, 'جواب'); assert.equal(a.ms()[2].content, 'اكتب لي كلماتها'); assert.equal(a.ms()[3]._clip, a.own().id);
  assert.equal(a.card(a.own()).btn(AR.auListen), undefined, 'كلماته مكتوبة: لا زرّ');
  assert.equal(a.win.omranClipSend('ترجمها للإنجليزي'), false, 'الكلمات في المحادثة: يترجمها المزوّد بلا خصم ثانٍ'); assert.equal(a.win.omranClipSend('من المغني؟'), true, 'هذا يحتاج السمع');
  for (const s of ['وش كلماته؟', 'ابي كلمات الأغنية', 'كلماتها', 'ممكن تكتب لي كلمات الأغنية؟', 'هات الكلمات', 'ترجمها', 'من المغني؟', 'اسمعها وقولي رايك', 'what does he say?', 'what are the words']) { const x = boot(); x.win.omranClipSend(''); assert.equal(x.win.omranClipSend(s), true, s); }
  for (const s of ['سو فيديو للمقطع خيل', 'حوله لفيديو', 'سولها فيديو']) { const x = boot(); x.win.omranClipSend(''); assert.equal(x.win.omranClipSend(s), false); assert.equal(x.win.omranSongSend(s), true, s); assert.equal(x.song('vform').from, x.own().id); }
  for (const s of ['سو فيديو عن دبي', 'سو مقطع فيديو عن دبي', 'ابي مقطع فيديو لسيارة', 'make a video clip about dubai', 'ابي فيديو فيه صوت البحر', 'سو فيديو له علاقة برمضان', 'make a video about how it works', 'download this video', 'عندي ملف فيديو كبير كيف اضغطه', 'سو فيديو للأغنية الوطنية']) { const y = boot(); y.win.omranClipSend(''); assert.equal(y.win.omranSongSend(s), false, 'ليس للمقطع: ' + s); }
  const b = boot({ atts: [] }); assert.equal(b.win.omranClipSend('وش يقول؟'), false, 'بلا مقطع: لا يتدخّل');
});

test('٦ تعثّر: رسالة الصوت لا الفيديو، وسؤاله يبقى على زرّ الإعادة، ومقطعان يُسمعان بالدور', async () => {
  let bad = true; const a = boot({ over: (s) => (bad && s === 'start' ? J({ ok: false, error: 'points_insufficient', points: 2, needed: 9 }, 402) : null) }); a.win.omranClipSend('ترجم الكلمات'); await until(() => a.ms().length === 3, 'ردّ');
  assert.equal(a.ms()[2].content, '⚠️ ' + AR.auNoPoints.replace('{p}', 2).replace('{n}', 9)); assert.equal(a.ms()[2]._sys, 'song'); bad = false;
  a.card(a.own()).btn('ترجم الكلمات').fire('click'); await until(() => a.ms().length === 4, 'أعيد'); assert.equal(a.calls.filter((c) => /run/.test(c.url))[0].body.prompt, 'ترجم الكلمات');
  const b = boot(); b.win.omranClipSend('وش يقول؟'); b.ctx.pendingAttachments = [clip({ name: 'ب.mp3' })]; b.win.omranClipSend('وش يقول؟'); await until(() => b.steps().split('run').length === 3, 'اثنان'); assert.equal(b.steps(), 'start,chunk,run,start,chunk,run');
});

test('٧ m4a وogg يُحوَّلان إلى WAV قبل السماع، وmp3 كما هو، وما لا يُفكّ يُرسل كما هو', async () => {
  const AC = class { constructor(c, l, r) { this.r = r; } async decodeAudioData() { const f = Float32Array.from([0, 0.5, -0.5, 1]); return { length: 4, numberOfChannels: 2, sampleRate: this.r, duration: 61, getChannelData: () => f }; } };
  const go = async (name, mime, ac) => { const a = boot({ clip: { name, mime, durationSec: 0 } }); if (ac) a.win.OfflineAudioContext = ac; a.win.omranClipSend('وش يقول؟'); await until(() => a.ms().length === 3, name); return a.calls.filter((c) => /start|chunk/.test(c.url)).map((c) => c.body); };
  const [s, ch] = await go('تسجيل.m4a', 'audio/x-m4a', AC); assert.deepEqual([s.mime, s.name, s.size, s.durationSec], ['audio/wav', 'audio.wav', 52, 61]);
  const w = Buffer.from(ch.data, 'base64'); assert.equal(w.toString('latin1', 0, 4) + w.toString('latin1', 8, 12), 'RIFFWAVE'); assert.deepEqual([w.readUInt32LE(24), w.readUInt32LE(40), w.readInt16LE(46), w.readInt16LE(50)], [16000, 8, 16383, 32767]);
  assert.equal((await go('a.mp3', 'audio/mpeg', AC))[0].mime, 'audio/mpeg'); assert.equal((await go('a.ogg', 'audio/ogg', class { constructor() {} async decodeAudioData() { throw new Error('x'); } }))[0].mime, 'audio/ogg');
});

test('٨ «إعادة الرد» وتحرير السؤال: البطاقة تبقى ويُعاد السماع، ولا يصل المزوّد مرفق بلا محتوى', async () => {
  const a = boot(); a.win.omranClipSend('وش يقول؟'); await until(() => a.ms().length === 3, 'جواب'); const id = a.own().id, pid = a.state.projects[0].id;
  a.win.__chatEditRequest = { projectId: pid, index: 0 }; const old = a.ms()[2]; assert.equal(a.win.omranClipSend('وش يقول؟'), true); assert.equal(a.win.__chatEditRequest, null); assert.equal(a.own().id, id); await until(() => a.ms()[2] !== old, 'جواب ثانٍ'); assert.equal(a.ms().length, 3); assert.equal(a.ms()[2]._clip, id);
  a.win.__chatEditRequest = { projectId: pid, index: 0 }; assert.equal(a.win.omranClipSend('سوّ فيديو بحر'), true); assert.equal(a.song('vform').from, id); assert.equal(a.ms()[0].content, 'سوّ فيديو بحر');
  const b = boot(); b.win.omranClipSend(''); const n = b.ms().length; b.win.__chatEditRequest = { projectId: b.state.projects[0].id, index: 0 }; assert.equal(b.win.omranClipSend('خيل زايد'), true); assert.equal(b.ms().length, n); assert.equal(b.calls.length, 0, 'اسم الملفّ ليس سؤالًا');
  assert.match(read('js/app-09-attach.js'), /__editedOriginal\.attachments\.filter\(a => !\(a && a\.isAudioClip\)\)/);
});

test('٩ مقطع مع صورة أو في وضع آخر: المقطع بطاقة والكلام يكمل طريقه؛ ومقطعان = بطاقتان', () => {
  const img = { name: 'a.png', isImage: true, dataUrl: 'x' };
  const a = boot({ atts: [clip(), img] }); a.prompt.value = 'وش مكتوب في الصورة؟'; assert.equal(a.win.omranClipSend('وش مكتوب في الصورة؟'), false); assert.ok(a.own()); assert.equal(a.calls.length, 0); assert.deepEqual(a.ctx.pendingAttachments.map((x) => x.name), ['a.png']); assert.equal(a.prompt.value, 'وش مكتوب في الصورة؟');
  for (const mode of ['image', 'cc']) { const b = boot(); b.win.__omMode = mode; assert.equal(b.win.omranClipSend('ارسم خيل يركض في الصحراء'), false, mode); assert.ok(b.own()); assert.equal(b.calls.length, 0); }
  const c = boot({ atts: [clip(), clip({ name: 'ب.mp3' })] }); assert.equal(c.win.omranClipSend(''), true); assert.equal(c.ms().filter((m) => m.cards).length, 2); assert.equal(c.ctx.pendingAttachments.length, 0);
});

test('١٠ لا يضيع سؤال ولا جواب مدفوع: زائر، صفحة أُغلقت، ردّ آخر يُكتب، وملفّ ليس على الجهاز', async () => {
  const g = boot({ token: '' }); g.win.omranClipSend('ترجم الكلام للإنجليزي'); assert.equal(g.log.login, 1); assert.ok(g.card(g.own()).btn('ترجم الكلام للإنجليزي'), 'السؤال على الزرّ بعد الدخول');
  const a = boot({ over: (s) => (s === 'run' ? new Promise(() => {}) : null) }); a.win.omranClipSend('ترجم الكلام للإنجليزي'); await until(() => /run/.test(a.steps()), 'بدأ'); const saved = JSON.parse(JSON.stringify(a.state.projects)); assert.equal(saved[0].messages[1].cards.song.job, 'j1');
  const b = boot({ projects: JSON.parse(JSON.stringify(saved)), atts: [] }); b.idb['song-' + b.own().id] = clip().blob; b.card(b.own()).btn('ترجم الكلام للإنجليزي').fire('click'); await until(() => b.ms().length === 3, 'استُعيد'); assert.equal(b.steps(), 'run', 'النتيجة المحفوظة بلا رفع ولا خصم ثانٍ');
  const c = boot(); c.win.omranClipSend('وش يقول؟'); c.ms().push({ role: 'user', content: 'اشرح لي تاريخ دبي' }); c.ctx.__omranRuns = { [c.state.projects[0].id]: {} }; await until(() => c.ms().length === 4, 'جواب'); assert.equal(c.ms()[2]._clip, c.own().id); assert.equal(c.ms()[3].role, 'user', 'السؤال الجاري يبقى آخر رسالة');
  const e = boot({ projects: JSON.parse(JSON.stringify(saved)), atts: [], token: 'T' }); e.card(e.own()).btn('ترجم الكلام للإنجليزي').fire('click'); await until(() => e.ms().length === 3, 'بلا ملفّ'); assert.equal(e.steps(), 'run'); assert.ok(e.ms()[2].content.startsWith('يا خيلنا'), 'المدفوع يُستعاد ولو غاب الملفّ عن الجهاز');
  const d = boot({ projects: JSON.parse(JSON.stringify(saved)), atts: [] }); d.ms()[1].cards.song.job = ''; assert.equal(d.win.omranClipSend('وش يقول؟'), true); await until(() => d.ms().length === 4, 'ردّ'); assert.ok(d.ms()[3].content.includes(AR.songGone)); assert.equal(d.win.omranClipSend('وش يقول؟'), false, 'لا طريق مسدود');
});

test('١١ حذف المحادثة يحذف ملفّ المقطع من الجهاز، إلّا إن بقي في محادثة أخرى', async () => {
  const gone = [], a = boot(); a.ctx.idbDel = async (k) => { gone.push(k); }; a.win.omranClipSend(''); const k = 'song-' + a.own().id, p = a.state.projects[0];
  a.state.projects.push({ id: 'copy', messages: JSON.parse(JSON.stringify(p.messages)) }); a.win.omranClipForget(p.id); assert.deepEqual(gone, []);
  a.state.projects.pop(); a.win.omranClipForget(p.id); assert.deepEqual(gone, [k]);
  for (const f of ['js/app-04-i18n-state.js', 'js/app-05-ui.js']) assert.match(read(f), /window\.omranClipForget\(__delId\);/);
});

test('١٢ ملفّ بلا امتداد أو بلا مدّة: الصيغة من نوعه، والسعر «من»', () => {
  const a = boot({ clip: { name: 'recording', mime: 'audio/webm;codecs=opus', durationSec: 0 } }); a.win.omranClipSend(''); assert.equal(a.own().ext, 'webm'); assert.ok(a.card(a.own()).btn(AR.auListen).textContent.includes('3+'));
  const f = (name, type) => ({ name, type }); assert.equal(a.win.omranIsAudioFile(f('song.ogg', 'video/ogg')), true); assert.equal(a.win.omranIsVideoFile(f('voice.3gp', 'audio/3gpp')), true, 'كما كان');
});

test('١٣ جواب انقطع بعد الخصم: رقم المهمّة يبقى، والإعادة تسأل عنه بلا رفع ولا مهمّة ثانية، والرسالة لا تقول «لم يُخصم»', async () => {
  let cut = true; const a = boot({ over: (s) => (cut && s === 'run' ? new Response('<html>504</html>', { status: 504 }) : null) }); a.win.omranClipSend('وش يقول؟'); await until(() => a.ms().length === 3, 'ردّ');
  assert.equal(a.ms()[2].content, '⚠️ ' + AR.auLost); assert.equal(a.own().job, 'j1'); cut = false; a.card(a.own()).btn('وش يقول؟').fire('click'); await until(() => a.ms().length === 4, 'أعيد'); assert.equal(a.steps(), 'start,chunk,run,run'); assert.equal(a.own().job, '');
  const g = boot({ over: (s, c) => (s === 'run' && c.body.id === 'old' ? J({ ok: false, error: 'not_found' }, 404) : null) }); g.win.omranClipSend(''); Object.assign(g.own(), { job: 'old', jobQ: 'وش يقول؟' }); g.win.omranClipSend('وش يقول؟'); await until(() => g.ms().length === 4, 'رفع جديد'); assert.equal(g.steps(), 'run,start,chunk,run');
});

test('١٤ «كلماته مكتوبة» تُعرف من الجواب نفسه: سؤال فيه «كلمات» ليس كتابة لها، وسؤال فشل بعدها له زرّ، والمتابعة على نصّ الجواب بلا خصم', async () => {
  for (const q of ['وش معنى كلماتها؟', 'لخص كلامه', 'كم عدد الكلمات؟', 'هل كلمات الأغنية حزينة؟', 'عطني نصيحة عن صوتي', 'are the lyrics clean?']) { const a = boot(); a.win.omranClipSend(q); await until(() => a.ms().length === 3, q); assert.ok(a.card(a.own()).btn(AR.auListen), q); assert.equal(a.win.omranClipSend('اكتب كلماته'), true, q); }
  for (const [q, f] of [['what is this song about?', 'translate it to arabic'], ['عن شو يتكلم المقطع؟', 'لخصه'], ['ترجم الكلمات للعربي', 'ترجمها للفرنسي'], ['من المغني؟', 'وش هالكلام']]) { const a = boot(); a.win.omranClipSend(q); await until(() => a.ms().length === 3, q); assert.equal(a.win.omranClipSend(f), false, f); }
  let bad = false; const b = boot({ over: (s) => (bad && s === 'start' ? J({ ok: false, error: 'failed' }, 502) : null) }); b.win.omranClipSend('اكتب كلماته'); await until(() => b.ms().length === 3, 'كلمات'); assert.equal(b.card(b.own()).btn(AR.auListen), undefined);
  bad = true; b.win.omranClipSend('من المغني؟'); await until(() => b.ms().length === 5, 'فشل'); assert.ok(b.card(b.own()).btn('من المغني؟'));
});

test('١٥ «إعادة الرد» لا تمحو الجواب المدفوع قبل أن يصل بديله', async () => {
  let bad = false; const a = boot({ over: (s) => (bad && s === 'start' ? J({ ok: false, error: 'points_insufficient', points: 0, needed: 9 }, 402) : null) }); a.win.omranClipSend('اكتب كلماته'); await until(() => a.ms().length === 3, 'كلمات');
  const pid = a.state.projects[0].id, old = a.ms()[2]; bad = true; a.win.__chatEditRequest = { projectId: pid, index: 0 }; a.win.omranClipSend('ترجمها للإنجليزي'); await until(() => a.ms().length === 4, 'فشل'); assert.equal(a.ms()[2], old); assert.equal(a.ms()[0].content, 'اكتب كلماته');
  bad = false; a.win.__chatEditRequest = { projectId: pid, index: 0 }; a.win.omranClipSend('ترجمها للإنجليزي'); await until(() => a.ms().length === 3, 'بديل'); assert.equal(a.ms()[0].content, 'ترجمها للإنجليزي'); assert.notEqual(a.ms()[2], old); assert.ok(a.card(a.own()).btn(AR.auListen), 'الكلمات لم تعد في المحادثة');
});

test('١٦ النصوص بـ١٤ لغة، وبلا اسم مزوّد', () => {
  const keys = Object.keys(AR).filter((k) => /^au[A-Z]/.test(k)); assert.equal(keys.length, 15);
  for (const l of 'fr es hi ur bn ne fil id ml ru tr zh'.split(' ')) { const line = read('i18n/' + l + '.js').split('\n').filter((x) => x.startsWith('/* v-music-upload'))[0]; for (const k of keys) assert.ok(line.includes('"' + k + '": "'), l + ':' + k); assert.doesNotMatch(line, /gemini|google|openai|gpt|claude/i); }
  const en = read('js/app-03-i18n-data.js').split('\n').filter((x) => x.includes('/* v-music-upload: ')); assert.equal(en.length, 2);
});
