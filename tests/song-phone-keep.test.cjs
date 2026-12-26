// tests/song-phone-keep.test.cjs — v-song-phone-keep: المالك «اول شي اشتغل في الهاتف وبند الحينه يعني مايشتغل نفس الي فيالكمبيوتر»
// مشغّل البطاقة الحقيقيّ (app-45) بصوت بديل يطلق أحداثه كالمتصفّح، ومقاطع الكود الحقيقيّة من app-07 وapp-02 وselfdiag وapp-37.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const { app, until, AR, read } = require('./_song-app.cjs');
const A = 'sd' + 'a1'.repeat(12);
const chat = () => [{ id: 'p1', messages: [{ role: 'assistant', cards: { kind: 'song', song: { id: A, state: 'done', title: 'أغنية', lines: [{ t: 'سطر' }] } } }] }];
class Sound {
  constructor() { this.paused = true; this.ended = false; this.currentTime = 0; this.duration = 200; this.on = {}; Sound.last = this; }
  addEventListener(k, f) { (this.on[k] = this.on[k] || []).push(f); }
  fire(k) { (this.on[k] || []).forEach((f) => f()); }
  async play() { this.paused = false; this.fire('play'); }
  pause() { if (!this.paused) { this.paused = true; this.fire('pause'); } }
}
const phone = (ls) => { const d = app({ token: 'T', projects: chat(), Audio: Sound }); Object.assign(d.ls, ls); d.idb['song-' + A] = new Blob([Buffer.alloc(5000, 1)]); const c = d.card(d.song()), play = c.all((e) => /omSgPlay/.test(e.className))[0]; return { d, c, play }; };

test('١ أوقفها الهاتف (قفل، تطبيق آخر): سطر تحت الزرّ يقول ما العمل، وضغطته هو لا تكتبه', async () => {
  const { c, play } = phone(); play.fire('click'); await until(() => play.textContent === '❚❚', 'اشتغلت');
  play.fire('click'); assert.equal(play.textContent, '▶'); assert.ok(!c.textContent.includes(AR.songStopped));
  play.fire('click'); await until(() => play.textContent === '❚❚', 'ثانية'); Sound.last.currentTime = 40; Sound.last.pause(); assert.equal(play.textContent, '▶'); assert.ok(c.textContent.includes(AR.songStopped));
  play.fire('click'); await until(() => play.textContent === '❚❚', 'كملت'); assert.ok(!c.textContent.includes(AR.songStopped)); assert.equal(Sound.last.currentTime, 40);
  Sound.last.ended = true; Sound.last.pause(); Sound.last.fire('ended'); assert.ok(!c.textContent.includes(AR.songStopped), 'انتهت وحدها');
});

test('٢ الهاتف أغلق الصفحة: أوّل ▶ يكمل من مكانها، وأغنية انتهت تبدأ من أوّلها', async () => {
  const a = phone(); a.play.fire('click'); await until(() => a.play.textContent === '❚❚', 'اشتغلت'); Sound.last.currentTime = 95.4; Sound.last.pause(); assert.deepEqual(JSON.parse(a.d.ls.aiapp_song_spot), { id: A, at: 95 });
  const b = phone(a.d.ls); b.play.fire('click'); await until(() => b.play.textContent === '❚❚', 'فُتحت ثانية'); assert.equal(Sound.last.currentTime, 95);
  Sound.last.ended = true; Sound.last.pause(); Sound.last.fire('ended'); assert.ok(!('aiapp_song_spot' in b.d.ls));
});

test('٣ مخزن الهاتف لا يردّ: الزرّ لا يعلق على ⏳ بل يسأل الخادم', async () => {
  const d = app({ token: 'T', projects: chat(), Audio: Sound }); d.ctx.idbGet = () => new Promise(() => {}); d.song().sid = 'x'.repeat(20);
  const c = d.card(d.song()), play = c.all((e) => /omSgPlay/.test(e.className))[0]; play.fire('click'); await until(() => d.calls.some((x) => x.op === 'audio'), 'سُئل الخادم');
});

test('٤ إيقاف ردّ مكتوب لا يوقف الأغنية، وصوت الردّ يوقفها', () => {
  assert.match(read('js/app-07-voice.js'), /btnStop\.onclick = \(\) => \{\s*stopAllSpeaking\(true\);/);
  const s = read('js/app-02-tts.js'), i = s.indexOf('function stopAllSpeaking('), n = { v: 0 }, ctx = { window: { omranSongPause: () => { n.v++; } }, currentCloudToken: 1, currentCloudAudio: null, ttsHighlightRaf: null, clearWordHighlight() {}, ttsHighlightWordEls: null, __swallow() {} };
  vm.createContext(ctx); vm.runInContext(s.slice(i, s.indexOf('\n}', i) + 2), ctx); ctx.stopAllSpeaking(true); assert.equal(n.v, 0); ctx.stopAllSpeaking(); assert.equal(n.v, 1);
});

test('٥ تحديث التطبيق لا يعيد تحميل الصفحة تحت أغنية تشتغل', async () => {
  const s = read('js/selfdiag.js'), i = s.indexOf('var __v653Busy = function(){'), src = s.slice(i, s.indexOf('return false;\n      };', i) + 23), w = {};
  const busy = () => { const ctx = { window: w, getCurrent: () => null, document: { getElementById: () => null } }; vm.createContext(ctx); return vm.runInContext('(function(){' + src + ' return __v653Busy();})()', ctx); };
  assert.equal(busy(), false); const a = phone(); w.omranSongPlaying = a.d.win.omranSongPlaying; assert.equal(busy(), false); a.play.fire('click'); await until(() => a.play.textContent === '❚❚', 'اشتغلت'); assert.equal(busy(), true);
});

test('٦ بطاقة ضاعت لأنّ المحادثة رُسمت قبل app-37 تعود حين يكتمل التحميل، مرّة واحدة', () => {
  assert.match(read('js/app-04-i18n-state.js'), /else if\(m\.cards\) window\.__omCardsMissed = 1;/);
  const s = read('js/app-37-cards.js'), i = s.indexOf('  if(window.__omCardsMissed && '), src = s.slice(i, s.indexOf('{ once: true });', i) + 16), n = [], on = [];
  const win = { addEventListener: (k, f) => on.push(f), __omCardsMissed: 1, __renderMsgSig: 'x' }, ctx = { window: win, renderAll: () => n.push(win.__renderMsgSig), __swallow() {} };
  vm.createContext(ctx); vm.runInContext(src, ctx); on[0](); assert.deepEqual(n, ['']); assert.equal(win.__omCardsMissed, 0);
  vm.runInContext(src, ctx); assert.equal(on.length, 1, 'لا بطاقة ضائعة = لا انتظار ولا رسم');
  assert.ok(JSON.parse(read('package.json')).scripts.test.includes('node tests/song-phone-keep.test.cjs'));
});

test('٧ تبديل الأغنية لا يُسكت سطر التوقّف التالي، والسطر يبقى بعد إعادة رسم البطاقة، وتحريكها وهي واقفة يغيّر المكان المحفوظ', async () => {
  const B = 'sd' + 'b2'.repeat(12), ps = chat(); ps[0].messages.push({ role: 'assistant', cards: { kind: 'song', song: { id: B, state: 'done', title: 'ثانية', lines: [] } } });
  class Lazy extends Sound { pause() { if (this.paused) return; this.paused = true; const s = this.src; setTimeout(() => { if (this.src === s) this.fire('pause'); }, 0); } set src(v) { this._s = {}; } get src() { return this._s; } }
  const d = app({ token: 'T', projects: ps, Audio: Lazy }), K = d.win.__omranSong.kit; [A, B].forEach((x) => { d.idb['song-' + x] = new Blob([Buffer.alloc(5000, 1)]); });
  const cards = [A, B].map((x) => d.card(K.find(x))), btns = cards.map((c) => c.all((e) => /omSgPlay/.test(e.className))[0]);
  btns[0].fire('click'); await until(() => btns[0].textContent === '❚❚', 'الأولى'); btns[1].fire('click'); await until(() => btns[1].textContent === '❚❚', 'الثانية');
  Sound.last.currentTime = 50; Sound.last.pause(); await until(() => cards[1].textContent.includes(AR.songStopped), 'السطر'); K.refresh(B); assert.ok(cards[1].textContent.includes(AR.songStopped));
  assert.equal(JSON.parse(d.ls.aiapp_song_spot).at, 50); Sound.last.currentTime = 80; Sound.last.fire('seeked'); assert.equal(JSON.parse(d.ls.aiapp_song_spot).at, 80); Sound.last.currentTime = 0; Sound.last.fire('seeked'); assert.ok(!('aiapp_song_spot' in d.ls));
});

test('٨ نسخة رفضها الهاتف تُستبدل وتكمل من المكان نفسه', async () => {
  const { d, play } = phone(); play.fire('click'); await until(() => play.textContent === '❚❚', 'اشتغلت'); const p = Sound.last; p.currentTime = 91; p.pause(); let n = 0; const ok = p.play;
  Object.defineProperty(p, 'src', { set() { p.currentTime = 0; } }); p.play = async () => { if (!n++) throw Object.assign(new Error('x'), { name: 'NotSupportedError' }); return ok.call(p); };
  play.fire('click'); await until(() => play.textContent === '❚❚', 'كملت'); assert.equal(n, 2); assert.equal(p.currentTime, 91); assert.ok(d);
});

test('٩ شاشة القفل: أزرارها للأغنية ما دامت هي الصوت، وتُترك لفيديو أو قراءة أو نهاية', async () => {
  const { d, play } = phone(), on = {}, ms = { metadata: null, setActionHandler: (k, f) => { on[k] = f; } }; d.ctx.navigator = { mediaSession: ms }; d.ctx.MediaMetadata = function (o) { Object.assign(this, o); };
  play.fire('click'); await until(() => ms.metadata, 'اسم الأغنية'); assert.equal(ms.metadata.title, 'أغنية'); on.pause(); assert.equal(play.textContent, '▶'); assert.ok(on.play, 'يكملها من القفل'); on.play(); await until(() => play.textContent === '❚❚', 'كملت');
  d.win.omranSongPause(); assert.equal(on.play, null); assert.equal(on.pause, null); assert.equal(ms.metadata, null);
});
