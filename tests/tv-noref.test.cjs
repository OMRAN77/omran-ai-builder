'use strict';
/* v-tv-noref (المالك ١١ ديسمبر: «ولا قناه mbc تشتغل كلهم انحذفو»): خادم MBC يردّ ٤٠٣ على الطلب الذي يحمل عنوان صفحتنا (Referer)
 * و٢٠٠ على الطلب نفسه بلا عنوان. الفاحص كان بلا Referer فحسبها شغّالة، والمتصفّح يرسله فلا تشتغل واحدة.
 * مُعاد إنتاجه بمسبار Chrome حقيقيّ على عدّاء GitHub (١٢/١٢ قناة ٤٠٣ بسياسة الموقع، وتشتغل بلا Referer). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const lib = () => import(path.join(root, 'scripts/tv-lib.mjs'));
const SITE = 'https://omran-ai-builder.vercel.app';

/** خادم وهميّ: `rule(url, headers)` يعيد رمز الحالة؛ يسجّل كلّ طلب بترويساته. */
function fakeFetch(rule) {
  const calls = [];
  const f = async (url, o) => {
    const h = (o && o.headers) || {};
    calls.push({ url, h });
    const code = rule(url, h);
    return { status: code, ok: code >= 200 && code < 300, url, body: { cancel: async () => {} }, headers: { get: () => null }, text: async () => '#EXTM3U' };
  };
  return { f, calls };
}

test('١. الفاحص يطلب كما يطلب المتصفّح: Referer أصل الموقع مع Origin — والرابط السليم طلب واحد بلا علامة', async () => {
  const { browserGet, TV_ORIGIN } = await lib();
  assert.equal(TV_ORIGIN, SITE);
  const { f, calls } = fakeFetch(() => 200);
  const st = { noref: false };
  const r = await browserGet(f, 'https://ok.example/a.m3u8', st, 'UA');
  assert.deepEqual([r.status, st.noref, calls.length], [200, false, 1]);
  assert.deepEqual([calls[0].h.Referer, calls[0].h.Origin, calls[0].h['User-Agent']], [SITE + '/', SITE, 'UA'], 'سياسة الموقع ترسل الأصل وحده مع الشرطة');
});

test('٢. خادم يرفض عنوان الصفحة (MBC): إعادة واحدة بلا Referer تنجح فيُعلَّم الرابط — وبقيّة خطواته بلا Referer من أوّل طلب', async () => {
  const { browserGet } = await lib();
  const { f, calls } = fakeFetch((u, h) => ('Referer' in h ? 403 : 200));
  const st = { noref: false };
  const r = await browserGet(f, 'https://shd.example/mbc-1/index.m3u8', st, 'UA');
  assert.deepEqual([r.status, st.noref, calls.map((c) => 'Referer' in c.h)], [200, true, [true, false]]);
  assert.equal(calls[1].h.Origin, SITE, 'Origin يبقى: به يُحسب CORS');
  calls.length = 0;
  const seg = await browserGet(f, 'https://shd.example/mbc-1/seg-1.ts', st, 'UA');
  assert.deepEqual([seg.status, calls.length, 'Referer' in calls[0].h], [200, 1, false], 'القائمة والمقطع على منوال الفهرس — لا طلب مرفوض زائد');
});

test('٣. مرفوض في الحالين يبقى مرفوضًا بلا علامة (قفل أو حجب)، والميت لا يُعاد طلبه', async () => {
  const { browserGet } = await lib();
  let x = fakeFetch(() => 403);
  let st = { noref: false };
  let r = await browserGet(x.f, 'https://locked.example/a.m3u8', st, 'UA');
  assert.deepEqual([r.status, st.noref, x.calls.length], [403, false, 2]);
  x = fakeFetch(() => 401); st = { noref: false };
  r = await browserGet(x.f, 'https://locked.example/b.m3u8', st, 'UA');
  assert.deepEqual([r.status, st.noref, x.calls.length], [401, false, 2]);
  // الإعادة نفسها تنقطع (مهلة/قطع): الردّ الأوّل يبقى — رمزه وعلامة الحجب الجغرافيّ لا يضيعان
  let n = 0; const calls = [];
  const flaky = async (url, o) => { calls.push(o.headers); if (n++) throw Object.assign(new Error('socket'), { name: 'TimeoutError' }); return { status: 403, ok: false, url, body: { cancel: async () => {} }, headers: { get: () => null } }; };
  st = { noref: false };
  r = await browserGet(flaky, 'https://geo.example/a.m3u8', st, 'UA');
  assert.deepEqual([r.status, st.noref, calls.length], [403, false, 2], 'انقطاع الإعادة لا يصير «لا ردّ»');
  for (const code of [404, 500, 451]) {
    x = fakeFetch(() => code); st = { noref: false };
    r = await browserGet(x.f, 'https://dead.example/a.m3u8', st, 'UA');
    assert.deepEqual([r.status, st.noref, x.calls.length], [code, false, 1], String(code));
  }
});

test('٤. الفاحص: كلّ طلب بثّ يمرّ من browserGet (الفهرس والقائمة والمفتاح والمقطع)، والعلامة تُكتب للشغّال وحده وتُعدّ', () => {
  const s = read('scripts/tv-check.mjs');
  assert.ok(s.includes("import { browserGet } from './tv-lib.mjs';"));
  assert.match(s, /const ref = \{ noref: false \};\s+const r = await browserGet\(fetch, u, ref, HEADERS\['User-Agent'\]\);/);
  assert.match(s, /async function hop\(url, wantText, ref\) \{\s+const r = await browserGet\(fetch, url, ref, HEADERS\['User-Agent'\]\);/);
  const hops = s.split('\n').filter((l) => l.includes('await hop('));
  assert.deepEqual([hops.length, hops.filter((l) => !/, ref\);$/.test(l.trim())).length], [3, 0], 'القائمة والمفتاح والمقطع: كلّ خطوة عميقة تحمل حالة الرابط');
  assert.ok(!/Origin:/.test(s), 'لا ترويسات يدويّة لطلب بثّ — ما كان بلا Referer يكذب');
  const ok = s.indexOf('if (st.ok) {');
  const flag = s.indexOf('if (ref.noref) { st.noref = true; mNoRef++; }');
  const geo = s.indexOf('st.geo = true');
  assert.ok(ok > 0 && flag > ok && flag < geo, 'العلامة داخل فرع الرابط الشغّال');
  const deep = s.indexOf('st.deep = await deepProbe(body, r.url || u, ref);');
  assert.ok(deep > 0 && flag > deep, 'العلامة تُكتب بعد الفحص العميق — رفض Referer عند القائمة أو المقطع يعلّم الرابط أيضًا');
  assert.ok(s.includes('streamsNoRef: mNoRef'));
});

function client() {
  const src = read('js/app-25-tv.js');
  const a = src.indexOf("var TV_REF_SITE = '");
  const b = src.indexOf('function mOf(ch, strict){');
  assert.ok(a > 0 && b > a);
  const head = { children: [], appendChild(n) { n.parentNode = head; head.children.push(n); }, removeChild(n) { head.children.splice(head.children.indexOf(n), 1); n.parentNode = null; } };
  const swallowed = [];
  const ctx = {
    window: { __tvStreamsStatus: null, addEventListener() {}, removeEventListener() {} },
    __swallow: (e, w) => swallowed.push(w + ': ' + e),
    document: {
      head,
      getElementById: (id) => head.children.find((n) => n.id === id) || null,
      createElement: (tag) => ({ tag, id: '', attrs: {}, parentNode: null, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } }),
    },
  };
  vm.runInNewContext(src.slice(a, b) + '\nthis.tvNoRef = tvNoRef; this.tvRefPolicy = tvRefPolicy; this.TV_REF_SITE = TV_REF_SITE;', ctx);
  return { ctx, head, swallowed, src };
}

test('٥. المشغّل: رابط معلَّم noref يبدّل سياسة الصفحة بوسم meta مدّة تشغيله، والإيقاف يعيد سياسة الموقع نفسها', () => {
  const { ctx, head, swallowed } = client();
  const site = JSON.parse(read('vercel.json')).headers.flatMap((h) => h.headers).find((h) => h.key === 'Referrer-Policy').value;
  assert.equal(ctx.TV_REF_SITE, site, 'القيمة المُعادة = ترويسة الموقع في vercel.json');
  // بلا بيانات فحص، ورابط غير معلَّم، ورابط معلَّم
  assert.equal(ctx.tvNoRef('u1'), false);
  ctx.window.__tvStreamsStatus = { u1: { ok: true, cors: true }, mbc: { ok: true, cors: true, noref: true } };
  assert.deepEqual([ctx.tvNoRef('u1'), ctx.tvNoRef('mbc'), ctx.tvNoRef('missing')], [false, true, false]);
  const metas = () => head.children.map((n) => [n.tag, n.id, n.attrs.name, n.attrs.content]);
  // قناة عاديّة وإيقافها: الصفحة لا تُمسّ إطلاقًا
  ctx.tvRefPolicy(false); ctx.tvRefPolicy(ctx.tvNoRef('u1'));
  assert.deepEqual(metas(), [], 'لا وسم ما لم تُشغَّل قناة تحتاجه');
  // قناة MBC: وسم واحد no-referrer
  ctx.tvRefPolicy(ctx.tvNoRef('mbc'));
  assert.deepEqual(metas(), [['meta', 'tvRefMeta', 'referrer', 'no-referrer']]);
  const first = head.children[0];
  ctx.tvRefPolicy(true);
  assert.equal(head.children[0], first, 'السياسة نفسها: لا إعادة إدراج');
  // الإيقاف: وسم جديد بسياسة الموقع (الحذف وحده لا يُرجع السياسة في المتصفّح — مُثبت بالمسبار)
  ctx.tvRefPolicy(false);
  assert.deepEqual(metas(), [['meta', 'tvRefMeta', 'referrer', site]]);
  assert.notEqual(head.children[0], first, 'وسم جديد يُدرَج — الإدراج هو ما يطبّق السياسة');
  // قناة MBC ثانية بعد الإيقاف ثمّ قناة عاديّة مباشرة
  ctx.tvRefPolicy(true);
  assert.deepEqual(metas(), [['meta', 'tvRefMeta', 'referrer', 'no-referrer']]);
  ctx.tvRefPolicy(ctx.tvNoRef('u1'));
  assert.deepEqual(metas(), [['meta', 'tvRefMeta', 'referrer', site]], 'القناة العاديّة بعدها بسياسة الموقع');
  assert.deepEqual(swallowed, []);
});

test('٦. السياسة تُضبط قبل أوّل طلب للرابط (الأصيل وhls.js) وتُعاد بعد إيقاف المشغّل — والحزمة تحملها', () => {
  const { src } = client();
  const p0 = src.indexOf('function playHls(ch, url, card, onFail){');
  const p1 = src.indexOf('function stopHls(){', p0);
  const play = src.slice(p0, p1);
  const set = play.indexOf('tvRefPolicy(tvNoRef(url));');
  assert.ok(set > 0);
  for (const first of ['v.src = url', 'loadHlsLib()', 'loadSource(url)']) assert.ok(play.indexOf(first) > set, first + ' بعد ضبط السياسة');
  assert.equal(play.split('tvRefPolicy(').length - 1, 1, 'ضبط واحد عند بدء الرابط — والفشل يمرّ من stopHls');
  const stop = src.slice(p1, src.indexOf('function cardOff(card){', p1));
  assert.ok(stop.indexOf('tvRefPolicy(false);') > stop.indexOf("v.removeAttribute('src')"), 'الإعادة بعد تفريغ الفيديو');
  assert.ok(play.includes('stopHls();'), 'فشل الرابط يوقف المشغّل فتعود السياسة قبل البديل');
  const late = read('js/app.late.js');
  assert.ok(late.includes('tvRefPolicy(tvNoRef(url));') && late.includes("var TV_REF_SITE = 'strict-origin-when-cross-origin';"), 'npm run bundle');
});

/** المشغّل الحقيقيّ (التحميل والتشغيل والإيقاف) في عالم وهميّ: fetch يُحسم يدويًّا، والفيديو يسجّل سياسة الصفحة لحظة ضبط src. */
function world() {
  const src = read('js/app-25-tv.js');
  const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, 'cut ' + a); return src.slice(i, j); };
  const code = cut('var TV_STATUS = null;', '/* v659: رقم البثّ') + cut('var hlsLibP = null;', 'function closeTv(){');
  const log = []; const timers = []; let now = 0; let policy = 'site';
  const head = { children: [], appendChild(n) { n.parentNode = head; head.children.push(n); if (n.attrs.name === 'referrer') policy = n.attrs.content; }, removeChild(n) { head.children.splice(head.children.indexOf(n), 1); n.parentNode = null; } };
  const mk = (tag) => ({ tag, id: '', attrs: {}, style: {}, parentNode: null, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, removeAttribute(k) { delete this.attrs[k]; }, canPlayType() { return 'maybe'; } });
  const video = mk('video');
  Object.defineProperty(video, 'src', { set(u) { log.push(u + ' @' + policy); }, get() { return ''; } });
  video.play = () => new Promise(() => {}); video.pause = () => {}; video.load = () => {};
  const parts = { '#tvVideo': video, '#tvNowName': mk('span'), '#tvBrowse': mk('div'), '#tvPlayerWrap': mk('div') };
  const shellEl = { style: { display: 'none' }, querySelector: (q) => parts[q] };
  const pending = {}; const fetches = [];
  const ctx = {
    window: { __tvStreamsStatus: null, addEventListener() {}, removeEventListener() {} }, console: { warn() {}, log() {} }, Date: { now: () => now + 1e12 }, Promise, Object, Array, Error,
    __swallow: (e, k) => log.push('swallow ' + k + ' ' + e),
    setTimeout: (fn, ms) => { const t = { fn, at: now + (ms || 0), done: false }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.done = true; },
    fetch: (u) => { fetches.push(u); return new Promise((res, rej) => { pending[u] = { res: (d) => res({ ok: true, json: async () => d }), rej }; }); },
    document: { head, getElementById: (id) => (id === 'omranTvShell' ? shellEl : (head.children.find((n) => n.id === id) || null)), createElement: mk },
    shell: () => shellEl, tvChName: (n) => n, tvT: (k, a) => a, tvDir: () => 'rtl', applyTvLang() {}, renderChips() {}, renderGrid() {}, S: {},
  };
  vm.runInNewContext(code + '\nthis.api = { playChannel, stopPlayer, stopByUser, openTv, mOf };', ctx);
  return { api: ctx.api, log, pending, fetches,
    tick(ms) { now += ms; timers.filter((x) => !x.done && x.at <= now).sort((a, b) => a.at - b.at).forEach((x) => { x.done = true; x.fn(); }); },
    flush: async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); } };
}
const MBC_U = 'https://shd.example/live/mbc-1/index.m3u8', ARB_U = 'https://ok.example/alarabiya.m3u8';
const STREAMS = { byHandle: { mbc1: [MBC_U], arb: [ARB_U] } };
const STATUS = { streams: { [MBC_U]: { ok: true, cors: true, noref: true, deep: { why: 'ok' } }, [ARB_U]: { ok: true, cors: true, deep: { why: 'ok' } } } };
const MBC = { n: 'MBC 1', c: 'sa', g: 'general', h: 'mbc1' }, ARB = { n: 'العربية', c: 'ae', g: 'news', h: 'arb' };
const card = { innerHTML: '' };
const srcs = (w) => w.log.filter((l) => l.startsWith('https://'));

test('٧. الروابط تصل قبل العلامات: ضغطة MBC تنتظر الحالة فيخرج أوّل طلب بلا Referer — ولا تعلق إن تأخّرت أو فشلت', async () => {
  // أ) الروابط وصلت والحالة ما زالت تُحمَّل: لا طلب حتّى تصل، ثمّ بلا Referer
  let w = world(); w.api.openTv(); await w.flush();
  w.pending['/tv-streams.json'].res(STREAMS); await w.flush();
  assert.ok(w.api.mOf(MBC), 'البطاقة قابلة للضغط قبل وصول الحالة');
  w.api.playChannel(MBC, card); await w.flush();
  assert.deepEqual(srcs(w), [], 'لا طلب بسياسة الموقع والعلامات لم تصل');
  w.pending['/tv-status.json'].res(STATUS); await w.flush();
  assert.deepEqual(srcs(w), [MBC_U + ' @no-referrer']);
  assert.equal(w.fetches.filter((u) => u === '/tv-status.json').length, 1, 'تحميل واحد يشاركه الفتح والضغطة');
  // بعد وصولها: القناة العاديّة فورًا وبسياسة الموقع
  w.api.stopPlayer(); w.log.length = 0;
  w.api.playChannel(ARB, card); await w.flush();
  assert.deepEqual(srcs(w), [ARB_U + ' @strict-origin-when-cross-origin']);
  // ب) الحالة لا تردّ: بعد ٣ ثوانٍ يُشغَّل على أيّ حال (لا شاشة معلّقة)
  w = world(); w.api.openTv(); await w.flush();
  w.pending['/tv-streams.json'].res(STREAMS); await w.flush();
  w.api.playChannel(ARB, card); await w.flush();
  assert.deepEqual(srcs(w), []);
  w.tick(2999); await w.flush(); assert.deepEqual(srcs(w), []);
  w.tick(2); await w.flush(); assert.deepEqual(srcs(w), [ARB_U + ' @site']);
  // ج) فشل تحميل الحالة: الضغطة تُشغَّل، والضغطة التالية تعيد التحميل فتصل العلامات
  w = world(); w.api.openTv(); await w.flush();
  w.pending['/tv-streams.json'].res(STREAMS); w.pending['/tv-status.json'].rej(new TypeError('Failed to fetch')); await w.flush();
  w.api.playChannel(MBC, card); await w.flush();
  assert.equal(w.fetches.filter((u) => u === '/tv-status.json').length, 2, 'الضغطة تعيد محاولة التحميل الفاشل');
  w.pending['/tv-status.json'].res(STATUS); await w.flush();
  assert.deepEqual(srcs(w), [MBC_U + ' @no-referrer']);
  // د) ضغطتان أثناء الانتظار: الأخيرة وحدها تُشغَّل؛ وضغطة ثمّ رجوع: لا شيء يُشغَّل
  w = world(); w.api.openTv(); await w.flush();
  w.pending['/tv-streams.json'].res(STREAMS); await w.flush();
  w.api.playChannel(ARB, card); w.api.playChannel(MBC, card); await w.flush();
  w.pending['/tv-status.json'].res(STATUS); await w.flush();
  assert.deepEqual(srcs(w), [MBC_U + ' @no-referrer']);
  w = world(); w.api.openTv(); await w.flush();
  w.pending['/tv-streams.json'].res(STREAMS); await w.flush();
  w.api.playChannel(MBC, card); w.api.stopByUser(); await w.flush();
  w.pending['/tv-status.json'].res(STATUS); await w.flush(); w.tick(4000); await w.flush();
  assert.deepEqual(srcs(w), [], 'الرجوع أثناء الانتظار يلغي التشغيل');
  const all = read('js/app-25-tv.js');
  assert.ok(all.includes("el.querySelector('#tvBack').onclick = stopByUser;") && /function closeTv\(\)\{\s+stopByUser\(\);/.test(all), 'زرّ الرجوع والإغلاق يلغيان المنتظِرة');
});

test('٨. تحميل الحالة معلّق على شبكة ضعيفة: المهلة من بدء التحميل لا من كلّ ضغطة — وفشل قناة أقدم لا يلغي ضغطة أحدث تنتظر', async () => {
  // أ) الحالة معلّقة منذ ١٠ ثوانٍ: الضغطة تُشغَّل فورًا، والضغطات المتتابعة لا تعيد العدّ
  let w = world(); w.api.openTv(); await w.flush();
  w.pending['/tv-streams.json'].res(STREAMS); await w.flush();
  w.tick(10000);
  w.api.playChannel(ARB, card); w.tick(0); await w.flush();
  assert.deepEqual(srcs(w), [ARB_U + ' @site'], 'لا ٣ ثوانٍ ميتة لكلّ ضغطة');
  assert.equal(w.fetches.filter((u) => u === '/tv-status.json').length, 1);
  // ب) ضغطة كلّ ثانيتين من بدء التحميل: التشغيل عند الثانية الثالثة من التحميل لا بعد توقّف الضغط
  w = world(); w.api.openTv(); await w.flush();
  w.pending['/tv-streams.json'].res(STREAMS); await w.flush();
  w.api.playChannel(ARB, card); w.tick(2000); await w.flush();
  w.api.playChannel(ARB, card); w.tick(999); await w.flush();
  assert.deepEqual(srcs(w), []);
  w.tick(2); await w.flush();
  assert.deepEqual(srcs(w), [ARB_U + ' @site'], 'الضغطة الثانية تُشغَّل عند ٣ ثوانٍ من بدء التحميل');
  // ج) قناة أقدم تفشل (بلا رابط صالح → stopPlayer) وضغطة أحدث تنتظر الحالة: الأحدث تُشغَّل
  w = world(); w.api.openTv(); await w.flush();
  w.pending['/tv-streams.json'].res(STREAMS); await w.flush();
  w.api.playChannel(MBC, card); await w.flush();
  w.api.stopPlayer();                       // كما تفعل مسارات الفشل (tryNext/بلا رابط) — ليس رجوعًا من المستخدم
  w.pending['/tv-status.json'].res(STATUS); await w.flush();
  assert.deepEqual(srcs(w), [MBC_U + ' @no-referrer'], 'إيقاف داخليّ لا يلغي ضغطة تنتظر');
});
