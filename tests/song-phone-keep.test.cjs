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
  const s = read('js/app-37-cards.js'), i = s.lastIndexOf("  if(typeof window.addEventListener", s.indexOf('window.__omCardsMissed')), src = s.slice(i, s.indexOf('{ once: true });', i) + 16), n = [], on = [];
  const win = { addEventListener: (k, f) => on.push(f), __omCardsMissed: 1, __renderMsgSig: 'x' }, ctx = { window: win, renderAll: () => n.push(win.__renderMsgSig), __swallow() {} };
  vm.createContext(ctx); vm.runInContext(src, ctx); on[0](); assert.deepEqual(n, ['']); on[0](); assert.equal(n.length, 1);
  assert.ok(JSON.parse(read('package.json')).scripts.test.includes('node tests/song-phone-keep.test.cjs'));
});
