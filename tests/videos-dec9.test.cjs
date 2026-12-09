// tests/videos-dec9.test.cjs — المالك ٩ ديسمبر: «شوفلي موضوع الفيديوات ماتشتغل … والشعار الي حاطنه بعد عند التوليد».
// كلّ اختبار على الكود الحقيقيّ (الخادم بـrequire وجلب مزيّف، والواجهة بـvm أو Chromium) لما ثبت بإعادة الإنتاج:
//   ١-٣ v-genw-order: بطاقة انتظار التوليد اختفت منذ v-late-2 (مراقب app-36 يقصّ الإيموجي قبل أن يراه مراقب app-34 المؤجّل).
//   ٤   v-genw-order: مشهد انتظار فيه شعارات علامات حقيقيّة (brief-clean) خرج من القائمة — الملفّ باقٍ.
//   ٥-٦ v-cinema-backup-play: «سينمائيّ» من المحرّك الاحتياطيّ = «تم الانتهاء!» فوق مشغّل فارغ (٤٠١ من البروكسي).
//   ٧   v-open-late: /?open=video (صفحات /tools/video) لا يفتح الأداة قبل جاهزيّة الحزمة المؤجّلة.
//   ٨-٩ v-sig-rtl: التوقيع و«صُنع بواسطة om ai» مقلوبان على لوحة الرسم، وعنوان المقدّمة الطويل يخرج من الإطار.
//   ١٠-١١ v-sig-place + v-wrap-safe: العلامة تُلصق بعد التحجيم (لا وسط الأسفل ولا مخفيّة)، وفشل القوالب لا يضيّع الفيديو.
//   ١٢  v-video-range: veo-download يمرّر Range ويعيد ٢٠٦ (Safari/iOS لا يشغّل بدونه).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

process.env.AUTH_SECRET = 'videos-dec9-secret-' + 'x'.repeat(32);
process.env.GEMINI_API_KEY = 'gm-test';
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const rp = (f) => require.resolve(path.join(root, f));
const mock = (f, exports) => { require.cache[rp(f)] = { id: rp(f), filename: rp(f), loaded: true, exports }; };

const store = new Map();
const kvImpl = {
  kvGetRaw: async (k) => (store.has(k) ? String(store.get(k)) : null),
  kvSetRaw: async (k, v) => { store.set(k, String(v)); },
  kvIncrBy: async (k, n) => { const v = Number(store.get(k) || 0) + Math.trunc(Number(n)); store.set(k, String(v)); return v; },
  kvExpire: async () => {},
  kvDel: async (k) => { store.delete(k); },
};
mock('api/_lib/kv.js', new Proxy(kvImpl, { get: (t, p) => t[p] || (async () => null) }));
mock('api/_lib/log-error.js', { logError: () => {}, logErrorAndFlush: async () => {} });

const A36 = read('js/app-36-clean-ui.js');
const A34 = read('js/app-34-gen-wait.js');
const A11 = read('js/app-11-video.js');
const PUSH = '(window.__omPreClean = window.__omPreClean || []).push(sample);';

/* Chromium كبقيّة اختبارات المتصفّح (no-eval-check، csp-watch): غير مثبّت في عدّاء GitHub — والاختبار ٣ (vm بترتيب التسليم نفسه) يحرس هناك */
async function chromium() {
  for (const m of ['playwright', 'playwright-core']) {
    try { const c = require(m).chromium; for (const exe of [undefined, '/opt/pw-browsers/chromium']) { try { return await c.launch(exe ? { executablePath: exe } : {}); } catch (e) { /* التالي */ } } } catch (e) { /* غير مثبّت */ }
  }
  return null;
}

/* صفحة Chromium: app-36 يبدأ عند DOMContentLoaded (كالحزمة الأساسيّة)، ثمّ app-34 يُحقن بعده (كـapp.late.js) — الترتيب نفسه في الإنتاج */
async function genWaitOrder(a34) {
  const b = await chromium();
  if (!b) return null;
  try {
    const page = await b.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e.message)));
    await page.setContent('<!doctype html><html><head><script>window.__swallow=function(){};</script></head><body>'
      + '<div id="videoMakerStatus"></div><div id="portraitStyleStatus"></div><div id="fashionAiStatus"></div><div id="studioAiStatus"></div><div id="designAiStatus"></div></body></html>');
    await page.addScriptTag({ content: A36 });
    await page.waitForFunction(() => document.readyState === 'complete');
    await page.addScriptTag({ content: a34 });
    const out = await page.evaluate(async () => {
      const W = window.omranGenWait, res = {};
      const LINES = { videoMakerStatus: '🚀 جاري إرسال الطلب لمحرك الفيديو...', portraitStyleStatus: '⏳ جارٍ التحويل...', fashionAiStatus: '🎨 جاري تصميم الزي...', studioAiStatus: '🎨 جاري التوليد...', designAiStatus: '🎨 جاري تصميم الغرفة...' };
      for (const id of Object.keys(LINES)) {
        const el = document.getElementById(id);
        el.textContent = LINES[id]; // = setStatus(text)
        await new Promise((r) => setTimeout(r, 30));
        const txt = el.textContent.trim();
        const p = W.PANELS.find((x) => x.sel === '#' + id);
        res[id] = { cleaned: !/\p{Extended_Pictographic}/u.test(txt), panel: !!p, busy: !!(p && W._panelBusy(p, txt)) };
      }
      return res;
    });
    return { out, errs };
  } finally { await b.close(); }
}

test('١ v-genw-order: Chromium — الأساسيّ ينظّف أوّلًا والمؤجّل يُحمَّل بعده، واللوحات الخمس تُعرف مشغولة (البطاقة تظهر)', async (t) => {
  const r = await genWaitOrder(A34);
  if (!r) { t.skip('Chromium غير متاح هنا — الاختبار ٢-ب يحرس الترتيب بلا متصفّح'); return; }
  const { out, errs } = r;
  assert.deepEqual(errs, []);
  for (const [id, r] of Object.entries(out)) {
    assert.ok(r.panel, id + ': لوحة معروفة');
    assert.ok(r.cleaned, id + ': الإيموجي قُصّ من السطر كما كان (لا يُرى)');
    assert.ok(r.busy, id + ': مشغولة رغم القصّ ← البطاقة تظهر');
  }
});

test('٢ v-genw-order: الضبط السلبيّ — بلا تسجيل القارئ قبل القصّ تعود العلّة (لا لوحة مشغولة)، فالاختبار ١ يمسكها', async (t) => {
  assert.ok(A34.includes(PUSH), 'app-34 يسجّل sample قبل القصّ');
  const r = await genWaitOrder(A34.replace(PUSH, ''));
  if (!r) { t.skip('Chromium غير متاح هنا'); return; }
  for (const [id, x] of Object.entries(r.out)) assert.equal(x.busy, false, id + ': هذه حال main قبل الإصلاح');
});

/* بلا متصفّح (يعمل في عدّاء GitHub): الملفّان الحقيقيّان في سياق واحد، ومراقب مزيّف يسلّم السجلّات لكلّ المراقبين بترتيب إنشائهم
   كما تفعل المتصفّحات (DOM: «notify mutation observers» بترتيب الإنشاء) — app-36 أوّلًا (DOMContentLoaded) ثمّ app-34 (المؤجّل) */
function orderedEnv(a34) {
  const observers = [];
  function MO(cb) { this.cb = cb; this.observe = () => {}; observers.push(this); }
  const mk = () => {
    const el = { nodeType: 1, closest: () => null, getAttribute: () => null };
    el.text = { nodeType: 3, nodeValue: '', parentElement: el, nextSibling: null, previousSibling: null };
    Object.defineProperty(el, 'textContent', { get: () => el.text.nodeValue });
    return el;
  };
  const status = {};
  for (const id of ['videoMakerStatus', 'portraitStyleStatus', 'fashionAiStatus', 'studioAiStatus', 'designAiStatus']) status['#' + id] = mk();
  const body = { nodeType: 1, closest: () => null, getAttribute: () => null };
  const sb = {
    window: {}, NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4 }, MutationObserver: MO, setTimeout: () => 0, __swallow() {},
    document: { readyState: 'complete', body, documentElement: {}, createTreeWalker: () => ({ nextNode: () => null }),
      querySelectorAll: () => [], getElementById: () => null, querySelector: (q) => status[q] || null },
  };
  vm.createContext(sb);
  vm.runInContext(A36, sb);
  vm.runInContext(a34, sb);
  const write = (q, txt) => { const n = status[q].text; n.nodeValue = txt; const rec = [{ type: 'characterData', target: n }]; for (const o of observers) o.cb(rec, o); };
  return { W: sb.window.omranGenWait, status, write, observers };
}
const LINES = [['#videoMakerStatus', '🚀 جاري إرسال الطلب لمحرك الفيديو...'], ['#portraitStyleStatus', '⏳ جارٍ التحويل...'], ['#fashionAiStatus', '🎨 جاري تصميم الزي...'], ['#studioAiStatus', '🎨 جاري التوليد...'], ['#designAiStatus', '🎨 جاري تصميم الغرفة...']];

test('٢-ب v-genw-order: بلا متصفّح — بترتيب التسليم الحقيقيّ (المنظِّف قبل الرصد) اللوحات الخمس مشغولة، وبلا القارئ لا شيء', () => {
  const e = orderedEnv(A34);
  assert.equal(e.observers.length, 2, 'مراقب المنظِّف ثمّ مراقب الرصد');
  for (const [q, txt] of LINES) {
    e.write(q, txt);
    const now = e.status[q].textContent;
    assert.ok(!/\p{Extended_Pictographic}/u.test(now) && now.length > 4, q + ': قُصّ الإيموجي كما كان: ' + now);
    const p = e.W.PANELS.find((x) => x.sel === q);
    assert.ok(p, q);
    assert.equal(e.W._panelBusy(p, now.trim()), true, q + ': مشغولة رغم القصّ ← البطاقة تظهر');
  }
  const bad = orderedEnv(A34.replace(PUSH, ''));
  for (const [q, txt] of LINES) {
    bad.write(q, txt);
    assert.equal(bad.W._panelBusy(bad.W.PANELS.find((x) => x.sel === q), bad.status[q].textContent.trim()), false, q + ': حال main قبل الإصلاح');
  }
});

test('٣ v-genw-order: الحزمتان المبنيّتان تحملان الإصلاح، وapp-34 باقٍ مؤجّلًا (سرعة الإقلاع) وapp-36 أساسيّ', () => {
  const core = require(rp('api/_lib/bundle-core.js'));
  assert.ok(core.LATE_PARTS.includes('app-34-gen-wait.js'));
  assert.ok(!core.LATE_PARTS.includes('app-36-clean-ui.js'));
  const bundle = read('js/app.bundle.js'), late = read('js/app.late.js');
  assert.ok(/readRaw\(\); \/\* v-genw-order[^\n]*\n\s*flush\(\); \/\* قبل الرسم \*\//.test(bundle), 'القارئ قبل flush في مراقب التنظيف');
  assert.ok(late.includes(PUSH) && !bundle.includes(PUSH));
});

test('٤ v-genw-order: مشهد انتظار الفيديو بشعارات العلامات (brief-clean) خارج القائمة، والملفّ باقٍ', () => {
  const block = A34.slice(A34.indexOf('var VIDEO_SCENES = ['), A34.indexOf('var TREND_SCENES = ['));
  assert.ok(block.length > 1000);
  assert.ok(!block.includes('brief-clean') && !block.includes("'vdBrief'"));
  assert.ok(!/src: '[^']*brief-clean/.test(A34), 'ولا في أيّ قائمة مشاهد أخرى');
  assert.ok(fs.existsSync(path.join(root, 'assets/videos/scenes/brief-clean.webp')), 'قرار المالك: الوسائط تبقى');
});

test('٥ v-cinema-backup-play: بروكسي التحميل يقبل كوكي الجلسة وحده (<video src> ونقرة الرابط لا يحملان ترويسة)', async () => {
  const dl = require(rp('api/video-download.js'));
  const TOKEN = require(rp('api/_lib/auth.js')).makeToken('omran');
  async function get(headers) {
    const r = { code: 200, headers: {}, chunks: [], headersSent: false, body: null,
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, status(c) { this.code = c; return this; },
      json(v) { this.body = v; return this; }, write(b) { this.headersSent = true; this.chunks.push(Buffer.from(b)); return true; }, once() {}, end() { return this; } };
    dl.__deps.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
    dl.__deps.fetchFn = async () => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'content-type': 'video/mp4' } });
    try { await dl({ method: 'GET', query: { url: 'https://v3.fal.media/files/x/out.mp4' }, headers }, r); } finally { dl.__deps.lookup = undefined; dl.__deps.fetchFn = undefined; }
    return r;
  }
  assert.equal((await get({})).code, 401, 'بلا جلسة: مرفوض كما كان');
  const ok = await get({ cookie: 'theme=dark; __Host-om_s=' + encodeURIComponent(TOKEN) });
  assert.equal(ok.code, 200, 'الكوكي وحده يكفي — كان ٤٠١ فيبقى المشغّل فارغًا');
  assert.equal(Buffer.concat(ok.chunks).length, 3);
  assert.equal((await get({ cookie: '__Host-om_s=forged' })).code, 401, 'كوكي مزوّر مرفوض');
});

test('٦ v-cinema-backup-play: «سينمائيّ» يجلب بالجلسة، والمشغّل الاحتياطيّ على الرابط الخامّ لا على البروكسي بلا جلسة', () => {
  assert.equal(A11.split('fetch(proxyVideoUrl(').length - 1, 1, 'لا جلب للبروكسي بلا ترويسة في صانع الفيديو إلّا داخل proxyFetch نفسه');
  assert.match(A11, /function proxyFetch\(url\)\{\n[^\n]*\n\s*return fetch\(proxyVideoUrl\(url\), tk \? \{ headers: \{ Authorization:/);
  const veo = A11.slice(A11.indexOf("setStatus(bT('⬇️ جاري تحميل الفيديو...','⬇️ Downloading the video...'));\n        /* v-cinema-omni"));
  assert.ok(veo.length > 500, 'فرع السينمائيّ');
  const head = veo.slice(0, veo.indexOf('const vblob = await vres.blob();'));
  assert.match(head, /vres = await proxyFetch\(videoUrl\);/);
  assert.match(head, /resultEl\.src = videoUrl;/);
  assert.ok(!/resultEl\.src = proxyVideoUrl/.test(A11));
  // proxyFetch نفسه يرسل الجلسة في الترويسة (العلامة om-cookie يبدّلها الخادم بالكوكي)
  const pf = A11.slice(A11.indexOf('  function proxyVideoUrl('), A11.indexOf('  async function proxyBlob('));
  const calls = [];
  const ctx = { authGet: () => 'om-cookie', fetch: (u, init) => { calls.push({ u, init }); return Promise.resolve({ ok: true }); }, encodeURIComponent };
  vm.runInNewContext(pf + '\nthis.pf = proxyFetch;', ctx);
  ctx.pf('https://v3.fal.media/files/x/out.mp4');
  assert.equal(calls[0].u, '/api/video-download?url=' + encodeURIComponent('https://v3.fal.media/files/x/out.mp4'));
  assert.equal(calls[0].init.headers.Authorization, 'Bearer om-cookie');
});

test('٧ v-open-late: /?open=video ينتظر om:late-ready قبل النقر (الزرّ بلا معالج قبلها)، ويفتح مرّة واحدة', async () => {
  const src = read('js/app-10-features.js');
  const m = /\/\* v-tool-pages[\s\S]*?\n\(function\(\)\{[\s\S]*?\n\}\)\(\);/.exec(src);
  const block = m[0].slice(m[0].indexOf('(function(){'));
  const settle = () => new Promise((r) => setImmediate(r));
  const clicks = [], timers = [], listeners = {};
  const win = { __omLateReady: false, addEventListener: (ev, fn, o) => { (listeners[ev] = listeners[ev] || []).push({ fn, once: !!(o && o.once) }); } };
  const ctx = {
    URL, Promise, location: { href: 'https://omran.example/?open=video&hl=en' }, OMRAN_PAUSED_TOOLS: [], lang: 'ar',
    loadLangFile: () => Promise.resolve(), history: { state: null, replaceState: () => {} },
    getComputedStyle: () => ({ display: 'flex' }), __swallow: (e) => { throw e; },
    setTimeout: (fn) => timers.push(fn),
    document: { readyState: 'complete', getElementById: (id) => (id === 'btnVideoMaker' ? { id, click: () => clicks.push(id) } : null), addEventListener: () => {} },
    window: win,
  };
  vm.runInNewContext(block, ctx);
  while (timers.length) timers.shift()();
  await settle();
  assert.equal(clicks.length, 0, 'قبل الجاهزيّة: لا نقرة تضيع على زرّ بلا معالج');
  const w = listeners['om:late-ready'] || [];
  assert.equal(w.length, 1); assert.ok(w[0].once);
  win.__omLateReady = true; w[0].fn(); await settle();
  assert.deepEqual(clicks, ['btnVideoMaker'], 'بعدها تُفتح الأداة');
});

/* لوحة رسم مزيّفة تسجّل الاتّجاه لحظة كلّ fillText */
function fakeCanvasDoc(log) {
  return { createElement: () => {
    const ctx = { direction: 'inherit', font: '', textAlign: 'start', textBaseline: 'alphabetic', fillStyle: '',
      clearRect() {}, fillRect() {}, measureText: (t) => ({ width: String(t).length * 10 }),
      fillText(t) { log.push({ t, dir: ctx.direction, align: ctx.textAlign }); } };
    return { width: 0, height: 0, getContext: () => ctx, toBlob: (cb) => cb({ png: true }) };
  } };
}
function pick(src, startMark, endMark) { const a = src.indexOf(startMark), b = src.indexOf(endMark, a + 1); assert.ok(a >= 0 && b > a, startMark); return src.slice(a, b); }

test('٨ v-sig-rtl: علامة التوقيع تُرسم باتّجاه نصّها (عربيّ/مختلط ← rtl، لاتينيّ ← ltr) — كانت ltr دائمًا فتنقلب «عمران AI»', async () => {
  const code = pick(A11, '  function ratioDims(', '  /* v-canvas-font') + pick(A11, '  const CANVAS_FONT', '  function canvasFontsReady') + pick(A11, '  function makeWatermarkPng(', '  async function muxNarrationAny(');
  /* الاتّجاه من أوّل حرف (dir=auto): «Made by: عمران» في الواجهات غير العربيّة يبقى ltr — قاعدة «أيّ حرف عربيّ» كانت تقلبه (المراجعة) */
  for (const [sig, dir] of [['عمران AI', 'rtl'], ['صُنع بواسطة: om ai', 'rtl'], ['Omran Studio', 'ltr'], ['Made by: عمران', 'ltr'], ['Créé par : عمران', 'ltr'], ['  «عمران» 2026', 'rtl']]) {
    const log = [];
    const ctx = { document: fakeCanvasDoc(log), Promise };
    vm.runInNewContext(code + '\nthis.wm = makeWatermarkPng; this.dir = canvasDir;', ctx);
    await ctx.wm(sig, '1280:720');
    assert.equal(log.length, 1); assert.equal(log[0].dir, dir, sig); assert.equal(log[0].align, 'right', 'الزاوية اليمنى كما كانت');
  }
  // المقدّمة والخاتمة: الاتّجاه يُضبط قبل رسم العنوان والتوقيع في recordCanvasClip
  const rec = pick(A11, '  function recordCanvasClip(', '  function makeWatermarkPng(');
  assert.match(rec, /ctx\.direction = canvasDir\(title\);\n\s*wrapCanvasText\(ctx, title, [^\n]*, 3\);/);
  assert.match(rec, /ctx\.direction = canvasDir\(signature\);\n\s*ctx\.fillText\(signature,/);
});

test('٩ v-sig-rtl: عنوان المقدّمة ثلاثة أسطر على الأكثر وآخرها بـ«…» داخل العرض — وصف طويل كان يخرج من الإطار', () => {
  const code = pick(A11, '  function canvasDir(', '  /* v-canvas-font');
  const log = [];
  const ctx = {};
  vm.runInNewContext(code + '\nthis.wrap = wrapCanvasText;', ctx);
  const c = { measureText: (t) => ({ width: String(t).length * 10 }), fillText: (t, x, y) => log.push({ t, y }) };
  const long = Array.from({ length: 60 }, (_, i) => 'كلمة' + i).join(' ');
  ctx.wrap(c, long, 640, 360, 400, 70, 3);
  assert.equal(log.length, 3);
  assert.ok(log[2].t.endsWith('…'));
  for (const l of log) assert.ok(l.t.length * 10 <= 400, l.t);
  log.length = 0; ctx.wrap(c, 'قطة تلعب', 640, 360, 400, 70, 3);
  assert.deepEqual(log.map((l) => l.t), ['قطة تلعب'], 'القصير كما هو');
});

/* wrapWithCanvas الحقيقيّة بمحرّك دمج مزيّف يسجّل الأوامر */
function runWrap({ signature, execRc = () => 0, writeFail = false }) {
  const code = pick(A11, '  async function wrapWithCanvas(', '  /* v-ai-video-speed (المالك ١٦ أكتوبر').replace("import('/ffmpeg/util/index.js')", '__ffutil()');
  const execs = [], ui = { status: [], src: null, href: null, saved: null };
  const ff = {
    writeFile: async (n) => { if (writeFail && n === 'main.mp4') throw new TypeError('Failed to fetch'); },
    exec: async (args) => { execs.push(args); return execRc(args); },
    readFile: async () => new Uint8Array([0, 0, 0, 1]),
  };
  const ctx = {
    Promise, Blob, Error, TypeError,
    URL: { createObjectURL: (b) => 'blob:' + (b && b.type ? b.type : 'x') },
    __ffutil: async () => ({ fetchFile: async (x) => { if (writeFail) throw new TypeError('Failed to fetch'); return x; } }),
    __swallow: () => {}, bT: (a) => a, setStatus: (s) => ui.status.push(s), getFFmpeg: async () => ff,
    recordCanvasClip: async () => new Blob(['w'], { type: 'video/webm' }), makeWatermarkPng: async () => new Blob(['p'], { type: 'image/png' }),
    ratioDims: (r) => (r === '720:1280' ? { w: 720, h: 1280 } : { w: 1280, h: 720 }),
    resultEl: { style: {}, set src(v) { ui.src = v; } }, downloadEl: { style: {}, set href(v) { ui.href = v; } },
    autoSaveVideo: (u) => { ui.saved = u; }, dlName: (b) => b + '.mp4', muxNarrationAny: async (b) => b,
  };
  vm.runInNewContext(code + '\nthis.wrap = wrapWithCanvas;', ctx);
  return { run: (main) => ctx.wrap(main, 'قطة', '1280:720', signature, false, ''), execs, ui };
}

test('١٠ v-sig-place: العلامة تُلصق بعد التحجيم داخل رسم الدمج (عرضها = الإطار، أسفل اليمين) — لا تمريرة على المقاس الأصليّ', async () => {
  const s = runWrap({ signature: 'عمران AI' });
  await s.run('blob:main');
  const cat = s.execs.find((a) => a.includes('final.mp4') && a.includes('-filter_complex') && a.indexOf('final.mp4') === a.length - 1);
  assert.ok(cat, 'أمر الدمج');
  assert.deepEqual(Array.from(cat.filter((x, i) => cat[i - 1] === '-i')), ['intro.webm', 'main.mp4', 'outro.webm', 'wm.png']);
  const fc = cat[cat.indexOf('-filter_complex') + 1];
  assert.match(fc, /\[1:v\]scale=1280:720:force_original_aspect_ratio=decrease[^;]*pad=1280:720[^;]*\[v1s\];\[v1s\]\[3:v\]overlay=0:H-h,format=yuv420p\[v1\];/);
  assert.ok(!s.execs.some((a) => a.includes('main_wm.mp4')), 'التمريرة القديمة قبل التحجيم ألغيت');
  assert.ok(!s.execs.some((a) => a.includes('shortest=1') || a.includes('-shortest')), 'v-video-first-frame: لا shortest مع الصورة');
  assert.equal(s.ui.src, 'blob:video/mp4');
  const n = runWrap({ signature: '' });
  await n.run('blob:main');
  const cat2 = n.execs.find((a) => a.includes('-filter_complex') && a[a.length - 1] === 'final.mp4');
  assert.ok(!cat2.includes('wm.png'));
  assert.match(cat2[cat2.indexOf('-filter_complex') + 1], /\[1:v\]scale=[^;]*\[v1\];\[2:v\]/);
});

test('١١ v-wrap-safe: فشل القوالب (دمج غير صفريّ أو جلب اللقطة) يُظهر اللقطة نفسها بدل «❌ خطأ» — الفيديو المدفوع لا يضيع', async () => {
  const bad = runWrap({ signature: 'عمران', execRc: (a) => (a[a.length - 1] === 'final.mp4' ? 1 : 0) });
  const main = new Blob(['m'], { type: 'video/mp4' });
  await bad.run(main);
  assert.equal(bad.ui.src, 'blob:video/mp4', 'اللقطة الأصليّة');
  assert.equal(bad.ui.status[bad.ui.status.length - 1], '✅ تم الانتهاء!');
  assert.equal(bad.ui.saved, bad.ui.src);
  const cors = runWrap({ signature: '', writeFail: true });
  await cors.run('https://v3.fal.media/files/x/out.mp4');
  assert.equal(cors.ui.src, 'https://v3.fal.media/files/x/out.mp4', 'رابط بلا CORS: المشغّل على الرابط نفسه');
  assert.equal(cors.ui.href, 'https://v3.fal.media/files/x/out.mp4');
});

test('١٢ v-video-range: veo-download يمرّر Range للمصدر ويعيد ٢٠٦ وContent-Range؛ بلا Range ٢٠٠ كما كان', async () => {
  const veo = require(rp('api/_lib/veo-download.js'));
  const FILE = 'https://generativelanguage.googleapis.com/v1beta/files/rng9:download?alt=media';
  const link = new URL(veo.downloadUrl(FILE), 'https://app.example');
  const q = { uri: link.searchParams.get('uri'), sig: link.searchParams.get('sig') };
  async function hit(headers, upstream) {
    const seen = [];
    const r = { code: 200, headers: {}, chunks: [], headersSent: false, body: null,
      setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; }, status(c) { this.code = c; return this; },
      json(v) { this.body = v; return this; }, write(b) { this.headersSent = true; this.chunks.push(Buffer.from(b)); return true; }, once() {}, end() { return this; } };
    veo.__deps.lookup = async () => [{ address: '142.250.1.1', family: 4 }];
    veo.__deps.fetchFn = async (u, init) => { seen.push(Object.assign({}, init.headers)); return upstream(); };
    try { await veo({ method: 'GET', query: q, headers }, r); } finally { veo.__deps.lookup = undefined; veo.__deps.fetchFn = undefined; }
    return { r, seen };
  }
  const part = () => new Response(new Uint8Array([7, 8]), { status: 206, headers: { 'content-type': 'video/mp4', 'content-length': '2', 'content-range': 'bytes 0-1/5000', 'accept-ranges': 'bytes' } });
  const a = await hit({ range: 'bytes=0-1' }, part);
  assert.equal(a.seen[0].Range, 'bytes=0-1', 'الطلب الجزئيّ وصل المصدر');
  assert.equal(a.seen[0]['x-goog-api-key'], 'gm-test');
  assert.equal(a.r.code, 206);
  assert.equal(a.r.headers['content-range'], 'bytes 0-1/5000');
  assert.equal(a.r.headers['accept-ranges'], 'bytes');
  assert.equal(Buffer.concat(a.r.chunks).length, 2);
  const full = () => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'content-type': 'video/mp4', 'content-length': '3' } });
  const b = await hit({}, full);
  assert.equal(b.seen[0].Range, undefined); assert.equal(b.r.code, 200); assert.equal(b.r.headers['content-range'], undefined);
  const c = await hit({ range: 'bytes=0-1, 5-9' }, full);
  assert.equal(c.seen[0].Range, undefined, 'مدى متعدّد أو مشوّه لا يُمرَّر'); assert.equal(c.r.code, 200);
  const d = await hit({ range: 'bytes=0-' }, full);
  assert.equal(d.seen[0].Range, 'bytes=0-'); assert.equal(d.r.code, 200, 'مصدر تجاهل Range: ٢٠٠ كما جاء');
});
