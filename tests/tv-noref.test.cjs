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
    window: { __tvStreamsStatus: null },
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
