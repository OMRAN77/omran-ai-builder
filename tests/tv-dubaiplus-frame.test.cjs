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

/* عالم وهميّ صغير: عناصر بمعرّف، وإطار يُنشأ ويُزال، وتسجيل لما يستدعيه الكود الحقيقيّ. */
function world(opts) {
  const log = [];
  const mk = (id) => ({ id, style: {}, attrs: {}, children: [], parentNode: null, textContent: '',
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
    appendChild(c) { c.parentNode = this; this.children.push(c); byId[c.id] = c; return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; if (byId[c.id] === c) delete byId[c.id]; return c; },
    querySelector(sel) { return byId[sel.replace(/^#/, '')] || null; } });
  const byId = {};
  const box = mk('box');
  const video = mk('tvVideo'); box.appendChild(video);
  const shellEl = mk('omranTvShell');
  ['tvPlayerWrap', 'tvBrowse', 'tvNowName'].forEach((id) => { byId[id] = mk(id); });
  shellEl.querySelector = (sel) => byId[sel.replace(/^#/, '')] || null;
  const ctx = {
    document: { getElementById: (id) => byId[id] || null, createElement: () => { const e = mk(''); Object.defineProperty(e, 'src', { set(v) { log.push('src:' + v); this._src = v; }, get() { return this._src; } }); return e; } },
    shell: () => shellEl, stopHls: () => log.push('stopHls'), __swallow: () => {},
    S: {}, tvChName: (n) => n, TV_M3U: opts.m3u, mOf: (ch) => (ch.m ? ch.m : null),
    clearChannelFailures: () => {}, playHls: (ch, u) => log.push('playHls:' + u), cardOff: () => log.push('cardOff'), renderGrid: () => {},
    tvPlayTok: 0, setTimeout,
  };
  vm.createContext(ctx);
  vm.runInContext(cut('var TV_FRAME_OK', '/* حل معرّف القناة') + cut('function playChannelNow(ch, card){', 'function openTv(){') +
    ';this.api = { tvFrameOf, chVisible, playChannelNow, playFrame, stopFrame, stopPlayer, stopByUser };', ctx);
  return { api: ctx.api, byId, box, log };
}

const TV_CH = literal('TV_CH', '[', ']');
const TV_PLATFORMS = literal('TV_PLATFORMS', '[', ']');
const DUBAI = { 'تلفزيون دبي': '61', 'سما دبي': '63', 'دبي ريسينغ': '65', 'دبي الرياضية': '67', 'دبي ون (المنصة)': '69',
  'دبي زمان (المنصة)': '71', 'نور دبي': '73', 'دبي الرياضية 2': '79', 'دبي ريسينغ 2': '83' };

test('١. قنوات دبي التسع تفتح صفحة البثّ في دبي+ بمعرّف قناتها — ولا قناة أخرى ولا مضيف آخر في الإطار', () => {
  const withF = TV_CH.filter((ch) => ch.f);
  assert.deepEqual(withF.map((ch) => ch.n).sort(), Object.keys(DUBAI).sort());
  withF.forEach((ch) => {
    assert.equal(ch.f, 'https://www.dubaiplus.net/epg?channel=7020969360' + DUBAI[ch.n], ch.n);
    assert.equal(ch.c, 'ae');
    assert.ok(!ch.u, 'لا رابط عوان المغلق: ' + ch.n);
  });
  assert.ok(!/awaan\.ae/.test(src), 'عوان أُغلقت (تحوّل إلى دبي+)');
  const pf = TV_PLATFORMS.filter((p) => p.f);
  assert.deepEqual(pf.map((p) => p.n), ['دبي+']);
  assert.equal(pf[0].f, 'https://www.dubaiplus.net/epg');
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
  assert.ok(!w.log.some((x) => /^playHls|cardOff/.test(x)), 'لا مشغّل HLS ولا «موقفة البث»');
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
  assert.ok(w.log.includes('playHls:https://example.test/a.m3u8'));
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
