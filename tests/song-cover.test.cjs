// tests/song-cover.test.cjs — v-song-cover: «غلاف باسم الأغنية» (js/app-49-song-cover.js): الجمل، الدفع مرّة، الفشل والاستئناف، فيديو بالغلاف، و١٤ لغة
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const { app, J, until, AR, read } = require('./_song-app.cjs');
const LANGS = ['bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh'];
const LINES = [{ t: 'سطر أوّل', s: 4 }, { t: 'سطر ثاني', s: 9 }];
const bytes = (n) => new Blob([Buffer.alloc(n, 7)]);
const song = (o) => ({ role: 'assistant', content: '🎵', cards: { kind: 'song', song: Object.assign({ id: 'sdA', state: 'done', from: 'sgA', title: 'ليالي العين', type: 'drill', mood: 'strong', art: 'A palm grove under a full moon', lines: LINES }, o) } });
const good = (c) => (/maha-image/.test(c.url) ? J({ imageBase64: Buffer.alloc(900, 1).toString('base64'), mimeType: 'image/png', hold: c.body.hold }) : J({ ok: true }));
function boot(o) {
  o = o || {};
  const a = app(Object.assign({ video: true, cover: true, projects: [{ id: 'p', messages: [{ role: 'user', content: 'سوّ راب' }, song(o.song)].concat(o.extra || []) }], server: good }, o)), S = a.win.__omranSong;
  a.S = S; a.names = []; a.mixes = []; a.acks = []; a.idb['song-sdA'] = bytes(5000);
  a.ctx.mahaAckImage = async (h) => { a.acks.push(h); return true; };
  S.cover.square = async (b) => { assert.equal(b.size, 900); return bytes(2000); };
  S.cover.compose = async (b, title) => { a.names.push(title); return bytes(3000); };
  S.video.engine = async () => ({ terminate() {} });
  S.video.assemble = async (c, parts, sg, pct) => { a.mixes.push({ n: parts.length, still: c.still, shape: c.shape, size: parts[0].size, song: sg.size }); pct(50); if (o.mixFail && a.mixes.length <= o.mixFail) throw new Error('mix'); return bytes(40000); };
  a.kind = (f) => { const all = []; a.state.projects.forEach((p) => p.messages.forEach((m) => { const c = m.cards && m.cards.song; if (c && f(c)) all.push(c); })); return all.pop(); };
  a.pic = () => a.kind((c) => c.pic); a.vid = () => a.kind((c) => c.still);
  a.n = () => a.calls.filter((c) => /maha-image/.test(c.url)).length;
  return a;
}
const press = (a, c, label) => a.card(c).btn(label).fire('click');

test('١ الجمل: «سوّ غلاف للأغنية» و«… مع غلاف»، وغلاف شيء آخر يبقى لغيرها', () => {
  const { S } = boot(), q = S.cover.asks;
  for (const s of ['سوّ غلاف للأغنية', 'سولي غلاف لهالأغنية', 'صمم لي غلاف للشيلة', 'ابي غلاف للأغنية عليه اسمها', 'ممكن تسوي غلاف لأغنيتي؟', 'سو للأغنية غلاف', 'make a cover for this song', 'create an album cover for the song']) assert.equal(q(s), 2, s);
  for (const s of ['سو لها غلاف', 'سوي غلاف', 'ابي غلاف باسمها', 'make a cover for it', 'make an album cover']) assert.equal(q(s), 1, s);
  for (const s of ['سو غلاف كتاب عن الصقور', 'ابي غلاف لكتابي', 'غلاف الكتاب ممزق', 'سو غلاف يوتيوب', 'كيف أسوي غلاف للأغنية بالفوتوشوب', 'سو أغنية عن غلاف الكتاب', 'make a book cover for my novel', 'cover the song', 'الغلاف حلو']) assert.equal(q(s), 0, s);
  const sp = S.cover.split; assert.equal(sp('سوي راب عن مها مع غلاف'), 'سوي راب عن مها'); assert.equal(sp('سوّ أغنية لأمي وغلاف'), 'سوّ أغنية لأمي'); assert.equal(sp('لحّن هذي الكلمات مع غلاف:\nسطر\nسطر'), 'لحّن هذي الكلمات:\nسطر\nسطر');
  for (const [s, want] of [['سوي اغنية مع غلاف عن دبي', 'سوي اغنية عن دبي'], ['سوي أغنية لأمي مع غلاف لو سمحت', 'سوي أغنية لأمي لو سمحت'], ['سوي أغنية لأمي مع غلاف تكفى', 'سوي أغنية لأمي تكفى'], ['سوي اغنية عن مها مع غلاف حلو', 'سوي اغنية عن مها'], ['سوي اغنية عن دبي مع غلاف لها', 'سوي اغنية عن دبي'], ['سوي اغنية عن دبي مع غلاف للأغنية', 'سوي اغنية عن دبي'], ['make a rap about cars with album cover please', 'make a rap about cars please'], ['سطر\nسطر\nسوي اغنية مع غلاف', 'سطر\nسطر\nسوي اغنية'], ['سوي راب عن دبي مع غلاف وفيديو', 'سوي راب عن دبي وفيديو']]) assert.equal(sp(s), want, s);
  for (const s of ['قلبي معاك\nوروحي مع غلاف', 'سوي أغنية عن غلاف كتاب', 'سوي راب عن مها', 'لحّن:\nقلبي مع غلاف']) assert.equal(sp(s), '', s);
});

test('٢ في المحادثة: بطاقة واحدة بلا نداء ولا خصم؛ وبعد شيء آخر الضمير له؛ وأغنية لم تُلحَّن بعد يأتيها غلافها بعدها', () => {
  const a = boot(); assert.equal(a.win.omranSongSend('سوّ لها غلاف'), true); assert.equal(a.pic().state, 'cform'); assert.equal(a.pic().title, 'ليالي العين'); assert.equal(a.pic().from, 'sdA');
  a.S.cover.open('sdA'); assert.equal(a.state.projects[0].messages.length, 4, 'لا تتكرّر'); assert.deepEqual(a.calls, []);
  const other = [{ role: 'user', content: 'ارسم صقر' }, { role: 'assistant', content: 'صورة' }], b = boot({ extra: other });
  assert.equal(b.win.omranSongSend('سوّ غلاف'), false); assert.equal(b.pic(), undefined); assert.equal(b.win.omranSongSend('سوّ غلاف للأغنية'), true);
  for (const mode of ['cc', 'image', 'agent']) { const x = boot(); if (mode === 'agent') x.win.__agentModeOn = true; else x.win.__omMode = mode; assert.equal(x.win.omranSongSend('سو غلاف للأغنية'), false, mode); }
  assert.equal(boot({ atts: [{ isImage: true }] }).win.omranSongSend('سوّ غلاف للأغنية'), false);
  const w = boot({ extra: [{ role: 'user', content: 'x' }, song({ id: 'sgB', state: 'form', from: '', lyrics: 'سطر جميل جدًّا' })] }); assert.equal(w.win.omranSongSend('سو لها غلاف'), true); assert.equal(w.pic(), undefined);
  assert.equal(w.kind((c) => c.id === 'sgB').cover, 1); assert.ok(w.card(w.kind((c) => c.id === 'sgB')).textContent.includes(AR.songCoverAfter));
  const none = app({ video: true, cover: true }); assert.equal(none.win.omranSongSend('سوّ غلاف للأغنية'), false);
});

test('٣ ضغطة = طلب واحد بسعر الصورة: وصف بلا كتابة ولا أشخاص، الاسم يُكتب هنا، والاستلام يُؤكَّد بعد الحفظ', async () => {
  const a = boot(); a.win.__omranCosts.image = 20; a.S.cover.open('sdA'); const b = a.card(a.pic()).btn(AR.songCoverMake); assert.match(b.textContent, /20/); b.fire('click'); b.fire('click');
  await until(() => a.pic().state === 'cdone', 'جاهز'); assert.equal(a.n(), 1);
  const q = a.calls.find((c) => /maha-image/.test(c.url)).body; assert.match(q.prompt, /^Square 1:1.*A palm grove under a full moon/); assert.match(q.prompt, /No people, no faces.*no writing/); assert.doesNotMatch(q.prompt, /[\u0600-\u06ff]/, 'الاسم لا يصل محرّك الصور');
  assert.doesNotMatch(q.prompt, /\btext\b|label|icon|\bui\b|screen|\bapp\b|menu|lettering|caption|4k|high[- ]?res|landscape|banner|story|wallpaper/i, 'كلمة تغيّر المحرّك أو المقاس أو السعر'); assert.ok(q.hold); assert.deepEqual(a.acks, [q.hold]);
  assert.ok(await a.idb['song-' + a.pic().id + '-bg']); const m = a.state.projects[0].messages[2]; assert.equal(m.content, '🎨 ' + AR.songCover, 'بلا الاسم: يُغيَّر بعدها'); assert.equal(m._sys, undefined, 'وسم المحتوى المولَّد'); assert.ok(!/base64|blob:/.test(JSON.stringify(m)));
  a.card(a.pic()); await until(() => a.names.includes('ليالي العين'), 'الاسم فوق الصورة');
  for (const t of ['gulf', 'shela', 'nasheed', 'rap', 'trap', 'drill', 'dj', 'kids', 'pop', 'ad', '']) assert.match(a.S.cover.promptOf({ type: t }), /artwork: (?!undefined)\w[^]*\. (?!undefined)\w/);
  for (const t of ['gulf', 'shela', 'nasheed', 'rap', 'trap', 'drill', 'dj', 'kids', 'pop', 'ad']) assert.doesNotMatch(a.S.cover.promptOf({ type: t }), /lantern|monument|lightning|crack|\bboy\b|\bchild\b/i, 'المالك: «لا تحط الغلافات الي ارسلتها»');
  assert.doesNotMatch(boot({ owner: true }).S && (() => { const o = boot({ owner: true }); o.win.__omranCosts.image = 20; o.S.cover.open('sdA'); return o.card(o.pic()).btn(AR.songCoverMake).textContent; })(), /20/);
});

test('٤ الفشل: نصّ من عندنا، ولا محاولة ثانية من نفسها، ولا «ما راحت» حين لا نعرف؛ وغلافه السابق يبقى', async () => {
  for (const [body, st, key] of [[{ error: 'points_insufficient' }, 402, 'plansWhyPoints'], [{ error: 'image_generation_failed' }, 502, AR.songCoverFail], [{ error: 'image_unchanged' }, 422, AR.songCoverFail], [{ error: 'image_generation_failed' }, 422, AR.songCoverNo], [{ error: 'auth_required' }, 401, AR.songELogin]]) {
    const a = boot({ server: () => J(body, st) }); a.S.cover.open('sdA'); press(a, a.pic(), AR.songCoverMake); await until(() => a.pic().err, 'خطأ'); assert.deepEqual([a.pic().state, a.pic().err], ['cform', key]); assert.equal(a.n(), 1); assert.deepEqual(a.acks, []);
  }
  for (const server of [() => new Response('Bad gateway', { status: 504 }), () => new Error('net')]) { const a = boot({ server }); a.S.cover.open('sdA'); press(a, a.pic(), AR.songCoverMake); await until(() => a.pic().err, 'انقطع'); assert.equal(a.pic().err, AR.songCoverLost); assert.deepEqual(a.acks, [], 'لا تأكيد: الحجز يردّ النقاط'); }
  let k = 0; const c = boot({ server: (x) => (++k > 1 ? J({ error: 'image_generation_failed' }, 502) : good(x)) }); c.S.cover.open('sdA'); press(c, c.pic(), AR.songCoverMake); await until(() => c.pic().state === 'cdone', 'أوّل'); press(c, c.pic(), AR.songCoverAgain); await until(() => c.pic().err, 'ثانٍ'); assert.equal(c.pic().state, 'cform'); const all = c.state.projects[0].messages.map((m) => m.cards && m.cards.song).filter((x) => x && x.pic); assert.deepEqual(all.map((x) => x.state), ['cdone', 'cform'], 'الأوّل المدفوع يبقى');
  press(c, all[0], AR.songCoverVid); await until(() => c.vid() && c.vid().state === 'vdone', 'فيديو الأوّل'); assert.equal(c.vid().still, all[0].id);
  const d = boot({ token: '' }); d.S.cover.open('sdA'); press(d, d.pic(), AR.songCoverMake); assert.equal(d.log.login, 1); assert.deepEqual(d.calls, []);
  /* أُغلقت الصفحة أثناء الرسم. وعلى جهازه الآخر: ما زال يُرسم، فلا زرّ مدفوع ولا «انقطع» */
  const wait = (at) => ({ role: 'assistant', _sys: 'song', content: 'x', cards: { kind: 'song', song: { v: 1, pic: 1, id: 'scY', at, state: 'cwork', from: 'sdA', title: 'مها' } } });
  const other = boot({ extra: [wait(Date.now() - 5000)] }); assert.ok(other.card(other.pic()).textContent.includes(AR.songCoverWait)); assert.equal(other.pic().state, 'cwork');
  const mine = boot({ extra: [wait(Date.now() - 5000)] }); mine.ls.aiapp_song_scY = '1'; mine.card(mine.pic()); assert.deepEqual([mine.pic().state, mine.pic().err, mine.ls.aiapp_song_scY], ['cform', AR.songCoverLost, undefined]);
  const r = boot({ extra: [{ role: 'assistant', _sys: 'song', content: 'x', cards: { kind: 'song', song: { v: 1, pic: 1, id: 'scX', state: 'cwork', was: 'cform', from: 'sdA', title: 'مها' } } }] }); r.card(r.pic()); assert.deepEqual([r.pic().state, r.pic().err], ['cform', AR.songCoverLost]);
});

test('١٠ «غلاف ثاني»: ضغطتان سريعتان = طلب واحد. وبطاقة تنتظر جهازه الآخر لا تعلق بعد مهلتها، وما انقطع هنا يُحفظ', async () => {
  const a = boot(); a.S.cover.open('sdA'); press(a, a.pic(), AR.songCoverMake); await until(() => a.pic().state === 'cdone', 'أوّل'); const b = a.card(a.pic()).btn(AR.songCoverAgain); b.fire('click'); b.fire('click'); b.fire('click');
  await until(() => a.n() === 2 && a.pic().state === 'cdone', 'ثانٍ'); await new Promise((r) => setTimeout(r, 20)); assert.equal(a.n(), 2); assert.equal(a.state.projects[0].messages.filter((m) => m.cards && m.cards.song.pic).length, 2);
  b.fire('click'); await until(() => a.n() === 3, 'وبعد أن انتهى يعمل من جديد');
  const w = boot({ extra: [{ role: 'assistant', _sys: 'song', content: 'x', cards: { kind: 'song', song: { v: 1, pic: 1, id: 'scZ', at: Date.now() - 360000 + 60, state: 'cwork', from: 'sdA', title: 'مها' } } }] }); w.card(w.pic()); assert.equal(w.pic().state, 'cwork'); await new Promise((r) => setTimeout(r, 90)); w.S.cover.resume(w.pic());
  assert.equal(w.pic().state, 'cform'); assert.ok(w.log.saves > 0, 'محفوظة');
});

test('٥ «فيديو بالغلاف»: بلا أيّ خصم، بالغلاف كما هو، بطاقة واحدة، وإعادة مجّانيّة بعد تعثّر', async () => {
  const a = boot({ mixFail: 1 }); a.S.cover.open('sdA'); press(a, a.pic(), AR.songCoverMake); await until(() => a.pic().state === 'cdone', 'جاهز'); const n = a.calls.length;
  press(a, a.pic(), AR.songCoverVid); await until(() => a.vid() && a.vid().err, 'تعثّر'); assert.equal(a.vid().err, AR.svidEMix); assert.ok(!a.card(a.vid()).textContent.includes(AR.svidClip), 'لا مشاهد تُنزَّل: هو الغلاف');
  press(a, a.vid(), AR.svidRemix); await until(() => a.vid().state === 'vdone', 'فيديو'); assert.equal(a.calls.length, n, 'لا نداء مدفوع ولا غيره');
  assert.deepEqual(a.mixes[1], { n: 1, still: a.pic().id, shape: 'square', size: 3000, song: 5000 }); assert.equal(a.state.projects[0].messages.filter((m) => m.cards && m.cards.song.still).length, 1);
  const c = a.card(a.vid()); assert.ok(!c.textContent.includes(AR.svidMore), 'لا «زيد مشهد» على غلاف ثابت'); press(a, a.pic(), AR.songCoverVid); await until(() => a.mixes.length === 3 && a.vid().state === 'vdone', 'مرّة ثانية'); assert.equal(a.state.projects[0].messages.filter((m) => m.cards && m.cards.song.still).length, 1);
  const args = a.S.video.stillArgs({ w: 1080, h: 1080 }, true).join(' '); assert.match(args, /-loop 1 -framerate 12 -i cover\.jpg.*1080:1080.*loop\.mp4$/);
});

test('٦ «سوّ راب … مع غلاف»: الأغنية أوّلًا ثمّ بطاقة غلافها بلا خصم', async () => {
  const a = app({ video: true, cover: true, server: () => new Promise(() => {}) }); assert.equal(a.win.omranSongSend('سوي راب حماسي عن مها مع غلاف'), true); const c = a.song('writing'); assert.deepEqual([c.type, c.mood, c.topic, c.cover], ['rap', 'strong', 'سوي راب حماسي عن مها', 1]);
  assert.equal(a.state.projects[0].messages[0].content, 'سوي راب حماسي عن مها مع غلاف', 'كلامه يبقى كما كتبه');
});

test('٧ كلّ نصوصها بالـ١٤ لغة، والجزء مسجّل في الحزمة المؤجّلة', () => {
  const keys = [...new Set((read('js/app-49-song-cover.js') + read('js/app-45-song.js')).match(/songCover[A-Z]?\w*/g))].concat('songTTrap', 'songTDrill'), base = read('js/app-03-i18n-data.js'); assert.ok(keys.length >= 13);
  for (const k of keys) { assert.equal(base.split(k + ': "').length, 3, k); for (const l of LANGS) assert.equal(read('i18n/' + l + '.js').split('"' + k + '": "').length, 2, l + ' ' + k); }
  assert.ok(require('../api/_lib/bundle-core.js').LATE_PARTS.includes('app-49-song-cover.js')); assert.ok(read('js/app.late.js').includes('v-song-cover'));
});

test('٨ وصف المشهد لا يغيّر سعر الصورة ولا مقاسها ولا محرّكها: قواعد التوجيه من الخادم نفسه', () => {
  const srv = read('api/_lib/maha-image.js'), q = boot().S.cover.promptOf, body = /const pickAspect = (function[^]*?\n    \};)/.exec(srv)[1], aspect = new Function('return (' + body.replace(/;$/, '') + ')')();
  const cue = new Function('return ' + /const __textCueRe = (\/.*\/i);/.exec(srv)[1])(), k4 = /\b(?:4k|high[-\s]?res(?:olution)?|print[-\s]?(?:ready|quality))\b/i;
  assert.ok(srv.includes(k4.source), 'قاعدة 4K كما في الخادم');
  const arts = ['A high-resolution macro view of rain on a brass bowl', 'A lone falcon gliding over a vast desert landscape at golden hour', 'An iconic lighthouse beam cutting through storm clouds', 'A bowl on stone steps, no text or people', 'A 4K wide banner of dunes', 'A wall of old letters and labels', 'A 16:9 widescreen night story', 'A neon menu on an app screen', ''];
  for (const type of ['gulf', 'shela', 'nasheed', 'rap', 'trap', 'drill', 'dj', 'kids', 'pop', 'ad']) for (const art of arts) { const p = q({ type, art, mood: 'strong' }); assert.equal(aspect(p), '1:1', p); assert.doesNotMatch(p, cue); assert.doesNotMatch(p, k4); }
  for (const art of ['A line of footprints crossing pale desert sand', 'A weathered wooden door with rich texture in warm evening light']) assert.ok(q({ type: 'gulf', art }).includes(art), art);
  assert.match(q({ type: 'gulf', art: arts[1] }), /falcon gliding over a vast desert scenery/, 'المشهد يبقى ما أمكن');
});

test('٩ المزامنة: بطاقة الغلاف تتبع آخر تغيير، فلا يبقى زرّ مدفوع على جهازه الآخر بعد أن رُسم', () => {
  const src = read('js/app-04-i18n-state.js'), at = src.indexOf('var __vidCard = function'), fn = new Function(src.slice(at, src.indexOf('// v381c', at)) + '; return __newerVidCard;')(), m = (c) => ({ cards: { song: Object.assign({ v: 1, pic: 1, id: 'x' }, c) } });
  assert.equal(fn(m({ state: 'cform' }), m({ state: 'cdone', at: 5 })), true); assert.equal(fn(m({ state: 'cdone', at: 5 }), m({ state: 'cform' })), false); assert.equal(fn(m({ at: 5 }), m({ at: 5 })), false);
  assert.equal(fn(m({ pic: 0, clips: 1 }), m({ pic: 0, clips: 2 })), true, 'الفيديو كما كان');
});
