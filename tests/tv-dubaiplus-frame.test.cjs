'use strict';
/* v-tv-dubaiplus-frame (المالك ١٢ ديسمبر: «لكن قنواتي المفضله لي بلادي غير متوفرة» ثمّ «حط القنوات داخل التطبيق وليس خارجي»):
 * قنوات دبي مقفولة برمز (٤٠٣ من جهاز المالك داخل الإمارات) فلا تدخل مشغّلنا. منصّتها الرسميّة دبي+ لا ترسل X-Frame-Options ولا
 * frame-ancestors (curl من جهاز المالك + Chrome حقيقيّ على عدّاء GitHub: الإطار يُحمَّل)، فالبطاقة تفتح مشغّل دبي+ نفسه داخل القسم.
 * ستارزبلاي (أبوظبي) ترسل X-Frame-Options: DENY وموقع ADMN ‏frame-ancestors 'self' — فتبقى خارجيّة. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const src = read('js/app-25-tv.js');

function literal(name, open, close) {
  const start = src.indexOf('var ' + name + ' = ' + open);
  assert.ok(start > 0, name);
  let depth = 0, end = -1;
  for (let i = src.indexOf(open, start); i < src.length; i++) {
    if (src[i] === open) depth++;
    else if (src[i] === close && --depth === 0) { end = i + 1; break; }
  }
  return JSON.parse(JSON.stringify(vm.runInNewContext('(' + src.slice(src.indexOf(open, start), end) + ')')));
}
const cut = (a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i); assert.ok(i > 0 && j > i, a); return src.slice(i, j); };

/* ساعة وهميّة: المهلات (١٨ ث للبثّ، خطوات رجوع الإطار) تُدار باليد. */
function clock() {
  let now = 0, seq = 0; const q = [];
  const setTimeout = (fn, ms) => { const id = ++seq; q.push({ id, at: now + (ms || 0), fn }); return id; };
  const clearTimeout = (id) => { const i = q.findIndex((t) => t.id === id); if (i >= 0) q.splice(i, 1); };
  const tick = (ms) => {
    const until = now + ms;
    for (;;) {
      q.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!q.length || q[0].at > until) break;
      const t = q.shift(); now = t.at; t.fn();
    }
    now = until;
  };
  return { setTimeout, clearTimeout, tick };
}
/* تاريخ مشترك كالمتصفّح: مدخلات الإطار تشارك حالة الصفحة الرئيسيّة (main) فالانتقال بينها لا يطلق popstate؛
 * الرجوع غير متزامن، وpopstate يصل حين يتغيّر مدخل الصفحة الرئيسيّة. */
function jointHistory(clk, win) {
  const H = { entries: [{ main: 0, state: null }], i: 0, mainSeq: 0 };
  H.api = {
    get state() { return H.entries[H.i].state; },
    get length() { return H.entries.length; },
    pushState(st) { H.entries.splice(H.i + 1); H.entries.push({ main: ++H.mainSeq, state: st == null ? null : JSON.parse(JSON.stringify(st)) }); H.i++; },
    back() { clk.setTimeout(() => { if (H.i <= 0) return; const from = H.entries[H.i]; H.i--; if (H.entries[H.i].main !== from.main) win.fire('popstate'); }, 1); },
  };
  H.frameNav = () => { const cur = H.entries[H.i]; H.entries.splice(H.i + 1); H.entries.push({ main: cur.main, state: cur.state, frame: true }); H.i++; };
  return H;
}

/* عالم وهميّ صغير: عناصر بمعرّف، وإطار يُنشأ ويُزال، والكود الحقيقيّ من playHls حتّى openTv (المشغّل، الرموز، الإطار، التاريخ). */
function world(opts) {
  opts = opts || {};
  const log = [];
  const byId = {};
  const mk = (id) => ({ id, style: {}, attrs: {}, children: [], parentNode: null, textContent: '',
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; }, removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { c.parentNode = this; this.children.push(c); byId[c.id] = c; return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; if (byId[c.id] === c) delete byId[c.id]; return c; },
    querySelector(sel) { return byId[sel.replace(/^#/, '')] || null; } });
  const box = mk('box');
  const video = mk('tvVideo'); box.appendChild(video);
  Object.assign(video, { canPlayType: () => 'maybe', play: () => { log.push('play:' + video.src); return new Promise(() => {}); },
    pause() {}, load() {} });
  const shellEl = mk('omranTvShell');
  shellEl.style.display = 'flex';
  byId.omranTvShell = shellEl;
  ['tvPlayerWrap', 'tvBrowse', 'tvNowName', 'tvSiteBtn'].forEach((id) => { byId[id] = mk(id); });
  shellEl.querySelector = (sel) => byId[sel.replace(/^#/, '')] || null;
  const clk = clock();
  const listeners = {};
  const win = { addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); },
    removeEventListener: (t, f) => { listeners[t] = (listeners[t] || []).filter((x) => x !== f); },
    fire: (t) => (listeners[t] || []).slice().forEach((f) => f()) };
  const H = jointHistory(clk, win);
  const ctx = {
    document: { getElementById: (id) => byId[id] || null, createElement: () => { const e = mk(''); Object.defineProperty(e, 'src', { set(v) { log.push('src:' + v); this._src = v; }, get() { return this._src; } }); return e; } },
    window: win, history: H.api, location: { href: 'https://app.test/' }, setTimeout: clk.setTimeout, clearTimeout: clk.clearTimeout, Date, Promise, Object, Math,
    shell: () => shellEl, __swallow: () => {}, S: { q: '' }, tvChName: (n) => n, tvT: (k, a) => a,
    TV_M3U: opts.m3u || { byHandle: {} }, TV_M3U_BAD: {}, TV_STATUS: {}, TV_STATUS_T0: 0, statusP: () => Promise.resolve(),
    mOf: (ch) => (ch.m ? ch.m : null), clearChannelFailures: () => {}, renderGrid: () => {}, renderChips: () => {},
    tvRefPolicy: () => {}, tvNoRef: () => false, loadHlsLib: () => Promise.resolve(), curHls: null, tvDir: () => 'rtl',
    openExternal: (u) => log.push('ext:' + u),
  };
  vm.createContext(ctx);
  vm.runInContext(cut('var TV_FRAME_OK', '/* حل معرّف القناة') + cut('function playHls(ch, url, card, onFail){', '/* v660: تبديل اللغة') +
    ';this.api = { tvFrameOf, chVisible, playChannel, playChannelNow, playFrame, stopFrame, stopPlayer, stopByUser, closeTv, get tok(){ return tvPlayTok; } };', ctx);
  return { api: ctx.api, byId, box, log, video, clk, H, shellEl, ctx };
}

const TV_CH = literal('TV_CH', '[', ']');
const TV_PLATFORMS = literal('TV_PLATFORMS', '[', ']');
const DUBAI = { 'تلفزيون دبي': '61', 'سما دبي': '63', 'دبي ريسينغ': '65', 'دبي الرياضية': '67', 'دبي ون (المنصة)': '69',
  'دبي زمان (المنصة)': '71', 'نور دبي': '73', 'دبي الرياضية 2': '79', 'دبي ريسينغ 2': '83' };

test('١. قنوات دبي التسع تفتح صفحة البثّ في دبي+ بمعرّف قناتها — ولا قناة أخرى ولا مضيف آخر في الإطار', () => {
  const withF = TV_CH.filter((ch) => ch.f);
  assert.deepEqual(withF.map((ch) => ch.n).sort(), Object.keys(DUBAI).sort());
  withF.forEach((ch) => {
    assert.equal(ch.f, 'https://www.dubaiplus.net/web/epg?channel=7020969360' + DUBAI[ch.n], ch.n);
    assert.equal(ch.c, 'ae');
    assert.ok(!ch.u, 'لا رابط عوان المغلق: ' + ch.n);
  });
  assert.ok(!/awaan\.ae/.test(src), 'عوان أُغلقت (تحوّل إلى دبي+)');
  const pf = TV_PLATFORMS.filter((p) => p.f);
  assert.deepEqual(pf.map((p) => p.n), ['دبي+']);
  assert.equal(pf[0].f, 'https://www.dubaiplus.net/web/epg');
  /* أبوظبي/ستارزبلاي: X-Frame-Options: DENY — خارجيّة كما هي */
  TV_PLATFORMS.filter((p) => /starzplay|adtv|admn/.test(p.u)).forEach((p) => assert.ok(!p.f, p.n));
});

test('٢. الإطار مقصور على https://www.dubaiplus.net/ — لا مضيف شبيه ولا http ولا منصّة أخرى', () => {
  const { api } = world({ m3u: { byHandle: {} } });
  assert.equal(api.tvFrameOf({ f: 'https://www.dubaiplus.net/epg?channel=702096936061' }), 'https://www.dubaiplus.net/epg?channel=702096936061');
  ['https://www.dubaiplus.net.evil.example/', 'http://www.dubaiplus.net/epg', 'https://starzplay.com/en/admn', 'https://dubaiplus.net/epg', 'javascript:alert(1)', 42, null]
    .forEach((f) => assert.equal(api.tvFrameOf({ f }), null, String(f)));
  assert.equal(api.tvFrameOf(null), null);
});

test('٣. البطاقة ظاهرة بعد تحميل الروابط وإن لم يكن لها بثّ عندنا، وضغطتها تفتح الإطار مكان الفيديو', () => {
  const w = world({ m3u: { byHandle: {} } });
  const ch = TV_CH.find((c) => c.n === 'دبي الرياضية');
  assert.equal(w.api.chVisible(ch), true);
  assert.equal(w.api.chVisible({ n: 'x', c: 'ae' }), false, 'بلا بثّ ولا إطار = مخفيّة كما كانت');
  w.api.playChannelNow(ch, {});
  const f = w.byId.tvFrame;
  assert.ok(f && f.parentNode === w.box, 'الإطار داخل صندوق الفيديو');
  assert.equal(f.src, ch.f);
  assert.match(f.getAttribute('allow'), /autoplay/);
  assert.match(f.getAttribute('allow'), /encrypted-media/);
  assert.match(f.getAttribute('allow'), /fullscreen/);
  const sb = f.getAttribute('sandbox').split(' ');
  ['allow-scripts', 'allow-same-origin', 'allow-forms', 'allow-popups'].forEach((k) => assert.ok(sb.includes(k), k));
  assert.ok(!sb.some((k) => /top-navigation/.test(k)), 'الإطار لا يبحر بصفحتنا');
  assert.equal(w.byId.tvPlayerWrap.style.display, 'flex');
  assert.equal(w.byId.tvBrowse.style.display, 'none');
  assert.equal(w.byId.tvNowName.textContent, 'دبي الرياضية');
  assert.ok(!w.log.some((x) => /^play:/.test(x)), 'لا مشغّل HLS');
  assert.equal(w.byId.tvSiteBtn.style.display, '', 'مخرج المنصّة الرسميّة ظاهر مع الإطار');
});

test('٤. الرجوع يزيل الإطار (يُفرَّغ أوّلًا فيقف الصوت)، وقناة بثّ عاديّة بعده لا تترك إطارًا خلفها', () => {
  const w = world({ m3u: { byHandle: {} } });
  const dub = TV_CH.find((c) => c.n === 'تلفزيون دبي');
  w.api.playChannelNow(dub, {});
  assert.ok(w.byId.tvFrame);
  w.api.stopByUser();
  assert.equal(w.byId.tvFrame, undefined);
  assert.deepEqual(w.log.filter((x) => x.startsWith('src:')), ['src:' + dub.f, 'src:about:blank']);
  assert.equal(w.byId.tvPlayerWrap.style.display, 'none');
  assert.equal(w.byId.tvBrowse.style.display, 'flex');
  w.api.playChannelNow(dub, {});
  w.api.playChannelNow({ n: 'قناة', m: ['https://example.test/a.m3u8'] }, {});
  assert.equal(w.byId.tvFrame, undefined, 'الإطار يُزال قبل تشغيل بثّ عاديّ');
  assert.equal(w.video.src, 'https://example.test/a.m3u8', 'المشغّل الحقيقيّ أخذ البثّ');
  /* ضغطتان متتاليتان على قناتي دبي: إطار واحد لا اثنان */
  w.api.playChannelNow(dub, {});
  w.api.playChannelNow(TV_CH.find((c) => c.n === 'سما دبي'), {});
  assert.equal(w.box.children.filter((c) => c.id === 'tvFrame').length, 1);
});

test('٥. زرّ منصّة دبي+ يفتح الإطار داخل القسم بلا ↗، والمنصّات الأخرى خارجيّة؛ وسياسة موقعنا تسمح بالإطار', () => {
  assert.ok(src.includes('var pfIn = !!tvFrameOf(pf);'));
  assert.ok(src.includes("(pfIn ? '' : ' ↗')"));
  assert.ok(src.includes('b.onclick = function(){ if(pfIn){ tvPlayTok++; stopFrame(); playFrame(pf); } else openExternal(pf.u); };'));
  assert.ok(src.includes('stopFrame();                           /* v-tv-dubaiplus-frame */'), 'stopPlayer يزيل الإطار');
  const vj = JSON.parse(read('vercel.json'));
  const all = vj.headers.flatMap((h) => h.headers.map((x) => Object.assign({ src: h.source }, x)));
  const csp = all.find((x) => x.key === 'Content-Security-Policy' && x.src !== '/sandbox.html').value;
  assert.match(csp, /frame-src [^;]*https:/, 'frame-src يسمح بـhttps');
  const pp = (all.find((x) => x.key === 'Permissions-Policy') || {}).value || '';
  assert.ok(!/encrypted-media|autoplay|fullscreen/.test(pp), 'سياسة الأذونات لا تمنع التشغيل في الإطار');
});

/* ── مراجعة مستقلّة (٥ عيوب مؤكَّدة) ── */
const DUB = () => TV_CH.find((c) => c.n === 'تلفزيون دبي');
const TV_ENTRY = { omranTool: 'omranTvShell', omranSeq: 1, omranSid: 's' };

test('٦. محاولة بثّ بائتة (مهلة ١٨ ث أو hls.js المتأخّر) لا تغلق إطار دبي+ ولا تشغّل صوت القناة القديمة تحته', async () => {
  /* أ) مهلة القناة القديمة بعد الرجوع وفتح الإطار */
  let w = world();
  w.api.playChannel({ n: 'A', m: ['https://a.test/1.m3u8', 'https://a.test/2.m3u8'] }, {});
  assert.equal(w.video.src, 'https://a.test/1.m3u8');
  w.api.stopByUser();
  w.api.playChannel(DUB(), {});
  w.clk.tick(18001);
  assert.ok(w.byId.tvFrame, 'الإطار باقٍ');
  assert.equal(w.byId.tvNowName.textContent, 'تلفزيون دبي');
  assert.equal(w.byId.tvPlayerWrap.style.display, 'flex');
  assert.ok(!w.log.includes('play:https://a.test/2.m3u8'), 'لا رابط تالٍ للقناة المتروكة');
  assert.deepEqual(Object.keys(w.ctx.TV_M3U_BAD), [], 'لا وسم «معطوب» لرابط تركه المستخدم');
  /* ب) قناة بثّ بعد قناة بثّ: مهلة الأولى لا توقف الثانية */
  w = world();
  w.api.playChannel({ n: 'A', m: ['https://a.test/1.m3u8', 'https://a.test/2.m3u8'] }, {});
  w.clk.tick(5000);
  w.api.playChannel({ n: 'B', m: ['https://b.test/1.m3u8'] }, {});
  w.clk.tick(13001);
  assert.equal(w.video.src, 'https://b.test/1.m3u8', 'القناة الحاليّة لم تُوقَف');
  assert.equal(w.byId.tvNowName.textContent, 'B');
  /* ج) مكتبة hls.js تصل بعد ترك القناة وفتح الإطار */
  w = world();
  let resolveLib;
  w.video.canPlayType = () => '';
  w.ctx.loadHlsLib = () => new Promise((r) => { resolveLib = r; });
  const Hls = function(){ return { on() {}, attachMedia() { w.log.push('hls:attach'); }, loadSource() {}, destroy() {} }; };
  Hls.isSupported = () => true; Hls.Events = { ERROR: 'e', MEDIA_ATTACHED: 'm', MANIFEST_PARSED: 'p' };
  w.ctx.window.Hls = Hls;
  w.api.playChannel({ n: 'A', m: ['https://a.test/1.m3u8'] }, {});
  w.api.stopByUser();
  w.api.playChannel(DUB(), {});
  resolveLib();
  await new Promise((r) => setImmediate(r));
  assert.ok(w.byId.tvFrame, 'الإطار باقٍ بعد وصول المكتبة');
  assert.equal(w.byId.tvNowName.textContent, 'تلفزيون دبي');
  assert.ok(!w.log.includes('hls:attach'), 'hls.js لا يُربط بالفيديو لقناة متروكة');
});

test('٧. تاريخ الرجوع: تنقّلات داخل الإطار لا تترك مدخلات ميّتة — والرجوع لا يتجاوز مدخل القسم', () => {
  /* أ) تنقّلان داخل الإطار (دخول + تبديل قناة) ثمّ «رجوع»: نقف على مدخل القسم، والمدخلات الميّتة أماميّة */
  let w = world();
  w.H.api.pushState(TV_ENTRY);
  w.api.playChannel(DUB(), {});
  assert.equal(w.H.api.state.omranTvFrame, 1, 'نسخة مدخل القسم فوقه');
  assert.equal(w.H.api.state.omranSeq, 1, 'النسخة تحمل رقم مدخل القسم (v-back-layers يراها مدخله)');
  w.H.frameNav(); w.H.frameNav();
  w.api.stopByUser();
  w.clk.tick(5000);
  assert.deepEqual(w.H.api.state, TV_ENTRY, 'على مدخل القسم بالضبط');
  assert.equal(w.H.i, 1);
  /* ب) رجع المستخدم داخل الإطار مرّة ثمّ ✕: لا تجاوز، والقسم يُخفى بعد انتهاء الرجوع لا قبله */
  w = world();
  w.H.api.pushState(TV_ENTRY);
  w.api.playChannel(DUB(), {});
  w.H.frameNav(); w.H.frameNav();
  w.H.api.back(); w.clk.tick(5);
  w.ctx.window.omranSwipeBack = { sync: () => w.log.push('sync') };
  w.api.closeTv();
  assert.equal(w.shellEl.style.display, 'none', 'القسم يُخفى فورًا — لا وميض للشبكة ولا ضغطة على قسم مغلق');
  assert.equal(w.ctx.window.__omranBackHold, true, 'v-back-layers ممسوك أثناء رجوعنا');
  assert.ok(!w.log.includes('sync'));
  w.clk.tick(5000);
  assert.equal(w.H.i, 1, 'وقفنا على مدخل القسم لا تحته');
  assert.equal(w.ctx.window.__omranBackHold, false, 'أُفلت بعد الرجوع');
  assert.ok(w.log.includes('sync'), 'وطُلبت مزامنته (يسحب مدخل القسم بنفسه)');
  /* ج) رجوع الجهاز من الإطار بلا تنقّل: يعود للشبكة والقسم مفتوح */
  w = world();
  w.H.api.pushState(TV_ENTRY);
  w.api.playChannel(DUB(), {});
  w.H.api.back(); w.clk.tick(5);
  assert.equal(w.byId.tvFrame, undefined);
  assert.equal(w.byId.tvBrowse.style.display, 'flex');
  assert.equal(w.shellEl.style.display, 'flex');
  assert.equal(w.H.i, 1);
  w.clk.tick(5000);
  assert.equal(w.H.i, 1, 'لا رجوع إضافيّ بعده');
  /* د) بلا مدخل قسم (التاريخ ليس لنا): لا نسخة ولا رجوع */
  w = world();
  w.api.playChannel(DUB(), {});
  assert.equal(w.H.api.length, 1);
  w.api.closeTv();
  w.clk.tick(5000);
  assert.equal(w.H.i, 0);
  assert.equal(w.shellEl.style.display, 'none', 'إغلاق فوريّ حين لا رجوع');
  /* هـ) ضغطة دبي ثانية أثناء الرجوع: النسخة تُوضع بعده فوق مدخل القسم */
  w = world();
  w.H.api.pushState(TV_ENTRY);
  w.api.playChannel(DUB(), {});
  w.H.frameNav();
  w.api.stopByUser();
  w.api.playChannel(TV_CH.find((c) => c.n === 'سما دبي'), {});
  w.clk.tick(5000);
  assert.equal(w.H.i, 2);
  assert.equal(w.H.api.state.omranTvFrame, 1);
  assert.equal(w.H.entries[1].state.omranTvFrame, undefined);
});

test('٨. مخرج «المنصة الرسمية» في رأس المشغّل: يظهر مع الإطار ويفتح صفحة القناة نفسها خارجيًّا، ويختفي بعده', () => {
  const w = world();
  w.api.playChannel(DUB(), {});
  assert.equal(w.ctx.S.frameSrc, DUB().f);
  assert.equal(w.byId.tvSiteBtn.textContent, '↗ المنصة الرسمية');
  assert.equal(w.byId.tvSiteBtn.style.display, '');
  w.api.stopByUser();
  assert.equal(w.byId.tvSiteBtn.style.display, 'none');
  assert.equal(w.ctx.S.frameSrc, '');
  assert.ok(src.includes("el.querySelector('#tvSiteBtn').onclick = function(){ if(S.frameSrc) openExternal(S.frameSrc); };"));
  assert.ok(src.includes('<button type="button" id="tvSiteBtn" style="display:none;'), 'مخفيّ افتراضيًّا (قنوات البثّ لا تراه)');
  assert.ok(src.includes("q = el.querySelector('#tvSiteBtn'); if(q) q.textContent = '↗ ' + tvT('tvOfficial'"), 'يتبع لغة الواجهة');
});

/* الشبكة الحقيقيّة: renderGrid من الكود مع عناصر وهميّة */
function gridWorld(S, m3u) {
  const cards = []; const meta = { textContent: '' };
  const grid = { innerHTML: '', appendChild: (c) => { cards.push(c); return c; } };
  const el = { querySelector: (s) => (s === '#tvGrid' ? grid : s === '#tvMeta' ? meta : null) };
  const ctx = {
    shell: () => el, S, TV_CH, TV_CATS: literal('TV_CATS', '{', '}'), TV_CAT_RANK: literal('TV_CAT_RANK', '{', '}'), TV_GLOBAL_CAT: { drama: 1, movies: 1, music: 1 },
    TV_SPORTS_FRESH: [], TV_M3U: m3u, TV_NATIVE_HLS: false, streamUsable: () => true, renderPlatforms: () => {}, renderMatches: () => {},
    tvT: (k, a) => a, tvChName: (n) => n, playChannel: () => {},
    document: { createElement: () => ({ style: {}, innerHTML: '' }) },
  };
  vm.createContext(ctx);
  vm.runInContext(cut('var TV_FRAME_OK', '/* حل معرّف القناة') + cut('function mOf(ch, strict){', 'function clearChannelFailures') +
    'function tvCatRank(ch){ var r = TV_CAT_RANK[ch.g]; return r === undefined ? 9 : r; } function tvIsMbc(ch){ return /^MBC/.test(ch.n); }' +
    cut('function renderGrid(){', '/* v-tv-live: الفحص اللحظي') + ';renderGrid();', ctx);
  return { cards, meta };
}
const nameOf = (c) => (c.innerHTML.match(/line-height:1\.5;">([^<]+)</) || [])[1];
const LIVE = '▶ بث مباشر داخل التطبيق';

test('٩. الشبكة: بطاقات دبي «بث مباشر داخل التطبيق»، تتقدّم غير الحيّة، يعدّها العدّاد — وشاشة «رياضة العالم» تضمّ رياضة دبي', () => {
  /* تبويب الإمارات قبل وصول الروابط (كلّ القنوات ظاهرة): الحيّة (إطار دبي) أوّلًا */
  const ae = gridWorld({ country: 'ae', cat: 'all', q: '' }, null);
  const names = ae.cards.map(nameOf);
  Object.keys(DUBAI).forEach((n) => {
    const c = ae.cards[names.indexOf(n)];
    assert.ok(c && c.innerHTML.includes(LIVE), 'شارة البثّ المباشر: ' + n);
  });
  const firstDead = ae.cards.findIndex((c) => !c.innerHTML.includes(LIVE));
  assert.ok(firstDead >= 9, 'قنوات دبي التسع قبل أيّ بطاقة غير حيّة');
  assert.ok(ae.cards.slice(firstDead).every((c) => !c.innerHTML.includes(LIVE)));
  assert.match(ae.meta.textContent, / 9 قناة مباشرة$/, 'العدّاد يعدّ الإطار');
  /* شاشة الرياضة بعد وصول الروابط */
  const sp = gridWorld({ country: '__sports', cat: 'all', q: '' }, { byHandle: {}, sports: [] });
  const spNames = sp.cards.map(nameOf);
  ['دبي الرياضية', 'دبي الرياضية 2', 'دبي ريسينغ', 'دبي ريسينغ 2'].forEach((n) => assert.ok(spNames.includes(n), 'رياضة العالم: ' + n));
  assert.ok(!spNames.includes('تلفزيون دبي'), 'غير الرياضيّة لا تدخل');
  /* اسم محجوز: نسخة فهرس بالاسم نفسه (رابط مقفول) لا تُضاف فوقها */
  const dup = gridWorld({ country: '__sports', cat: 'all', q: '' }, { byHandle: {}, sports: [{ n: 'دبي الرياضية', c: 'ae', m: ['https://x.test/l.m3u8'] }] });
  assert.equal(dup.cards.map(nameOf).filter((n) => n === 'دبي الرياضية').length, 1);
});

test('١٠. v-back-layers يحترم الإمساك ويعرض sync — فرجوع الإطار ورجوع الطبقات لا يتسابقان', () => {
  const sb = read('js/app-05-swipe-back.js');
  const i = sb.indexOf('function backSync(){');
  assert.ok(i > 0);
  const head = sb.slice(i, sb.indexOf('var open = openLayers()', i));
  assert.ok(head.includes('if(window.__omranBackHold) return;'), 'backSync ينتظر');
  assert.ok(sb.includes('sync: backSchedule,'), 'التلفزيون يطلب المزامنة بعد رجوعه');
  assert.ok(!src.includes('tvAfterHist'), 'لا إخفاء مؤجّل لـ✕');
});
