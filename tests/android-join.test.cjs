// tests/android-join.test.cjs — v-android-join (المالك ٢٢ نوفمبر: «اريد رابط واحد فقط عشان يدخل»): /android صفحة واحدة لمختبري أندرويد
// بدل ثلاثة روابط — المجموعة ثمّ الموافقة ثمّ المتجر بالترتيب، عربيّ وإنجليزيّ، والروابط نفسها في بطاقة الدعوة داخل التطبيق.
// v-android-one (٣٠ نوفمبر: «الناس تتعقّد»): زرّ واحد يظهر كلّ مرّة ويتقدّم بعد الضغط.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('android.html');
const GROUP = 'https://groups.google.com/g/om-ai-testers';
const OPTIN = 'https://play.google.com/apps/testing/com.omran.aibuilder';
const STORE = 'https://play.google.com/store/apps/details?id=com.omran.aibuilder';
const SCRIPT = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));

// يشغّل سكربت الصفحة الحقيقيّ على DOM وهميّ صغير؛ المؤقّتات تُنفَّذ يدويًّا بـflush
function page(search, langs, els, store) {
  const ls = store || {};
  const nodes = {};
  const el = (id) => (nodes[id] = nodes[id] || {
    id, className: '', textContent: '', handlers: {},
    setAttribute() {}, addEventListener(ev, fn) { this.handlers[ev] = fn; },
    getElementsByTagName: () => (nodes.__dots = nodes.__dots || [{ className: '' }, { className: '' }, { className: '' }]),
  });
  const timers = [];
  const doc = {
    documentElement: { lang: 'ar', dir: 'rtl', className: '' }, title: 'ar',
    querySelectorAll: () => els || [],
    getElementById: el,
  };
  vm.runInNewContext(SCRIPT, {
    document: doc, location: { search }, navigator: { languages: langs, language: langs[0] },
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } },
    setTimeout: (fn) => timers.push(fn),
  });
  const flush = () => timers.splice(0).forEach((fn) => fn());
  const cur = () => [1, 2, 3].filter((n) => el('s' + n).className === 'cur');
  const click = (id) => { el(id).handlers.click(); flush(); };
  return { doc, el, ls, cur, click, dots: () => nodes.__dots.map((d) => d.className) };
}

test('١. /android يذهب إلى الصفحة', () => {
  const v = JSON.parse(read('vercel.json'));
  const all = [].concat(v.rewrites || [], v.routes || []);
  assert.ok(all.some((r) => r.source === '/android' && r.destination === '/android.html'));
});

test('٢. الخطوات الثلاث بالترتيب: المجموعة ← الموافقة ← المتجر، وكلّ زرّ في تبويب جديد بأمان', () => {
  const hrefs = [...html.matchAll(/<a class="btn" id="b(\d)" href="([^"]+)" target="_blank" rel="noopener"/g)];
  assert.deepEqual(hrefs.map((m) => m[1]), ['1', '2', '3']);
  assert.deepEqual(hrefs.map((m) => m[2]), [GROUP, OPTIN, STORE]);
  // الروابط نفسها في بطاقة الدعوة داخل التطبيق
  const app = read('js/app-10-features.js');
  assert.ok(app.includes(GROUP) && app.includes(OPTIN), 'PLAY_TEST في التطبيق');
});

test('٣. كلّ نصّ له ترجمة إنجليزيّة، والإنجليزيّة تُختار بـ?lang=en أو بلغة الجهاز، والعربيّة افتراضيّة', () => {
  const keys = [...html.matchAll(/data-t="(\w+)"/g)].map((m) => m[1]);
  const run = (search, langs) => {
    const els = keys.map((k) => ({ k, textContent: 'AR', innerHTML: 'AR', getAttribute: () => k }));
    const doc = page(search, langs, els).doc;
    return { doc, els };
  };
  const ar = run('', ['ar-AE']);
  assert.equal(ar.doc.documentElement.dir, 'rtl');
  assert.ok(ar.els.every((e) => e.textContent === 'AR'), 'العربيّة كما هي');
  for (const r of [run('?lang=en', ['ar']), run('', ['en-US'])]) {
    assert.equal(r.doc.documentElement.dir, 'ltr');
    assert.ok(r.els.every((e) => e.textContent !== 'AR' || e.innerHTML !== 'AR'), 'كلّ مفتاح مترجم: ' + r.els.filter((e) => e.textContent === 'AR' && e.innerHTML === 'AR').map((e) => e.k));
  }
});

test('٤. تنبيه الحساب الواحد و١٤ يومًا وأندرويد فقط موجود بالعربيّة، وبلا أسماء مزوّدين', () => {
  assert.match(html, /نفس حساب Gmail/);
  assert.match(html, /١٤ يومًا/);
  assert.match(html, /لأندرويد فقط/);
  assert.doesNotMatch(html, /Gemini|OpenAI|Claude|Anthropic|GPT|Groq/);
});

test('٥. زرّ واحد كلّ مرّة (v-android-one): الخطوة الحاليّة وحدها، الضغط يقدّم، «ابدأ من الأوّل» يرجع للمجموعة، والخطوة محفوظة', () => {
  // الأنماط: صنف one يخفي غير الحاليّة، وزرّ الرجوع ونقاط التقدّم في الصفحة
  assert.match(html, /html\.one li \{ display: none; \}/);
  assert.match(html, /html\.one li\.cur \{ display: flex; \}/);
  assert.match(html, /<button class="back" id="back" type="button" data-t="back">ابدأ من الأوّل<\/button>/);
  assert.match(html, /<div class="dots" id="dots"[^>]*><i><\/i><i><\/i><i><\/i><\/div>/);

  const p = page('', ['ar']);
  assert.match(p.doc.documentElement.className, /\bone\b/, 'الصفحة في وضع الزرّ الواحد');
  assert.deepEqual(p.cur(), [1], 'أوّل زيارة: المجموعة وحدها');
  assert.deepEqual(p.dots(), ['on', '', '']);
  assert.equal(p.el('back').className, 'back', 'لا رجوع في الخطوة الأولى');

  p.click('b1');
  assert.deepEqual(p.cur(), [2], 'بعد الانضمام: الموافقة');
  assert.equal(p.el('back').className, 'back on');
  p.click('b2');
  assert.deepEqual(p.cur(), [3], 'بعد الموافقة: المتجر');
  assert.deepEqual(p.dots(), ['', '', 'on']);
  assert.equal(p.el('b3').handlers.click, undefined, 'زرّ المتجر لا يقدّم شيئًا');

  p.el('back').handlers.click();
  assert.deepEqual(p.cur(), [1], '«ابدأ من الأوّل» من المتجر يرجع للمجموعة لا للموافقة (v-android-start)');
  assert.deepEqual(p.dots(), ['on', '', '']);
  assert.equal(p.el('back').className, 'back');
  assert.equal(p.ls.omAndroidAt, '0', 'والبداية محفوظة');

  // العودة للصفحة لاحقًا تفتح على الخطوة المحفوظة، والقيمة التالفة تبدأ من الأولى
  assert.deepEqual(page('', ['ar'], [], { omAndroidAt: '2' }).cur(), [3]);
  assert.deepEqual(page('', ['ar'], [], { omAndroidAt: '9' }).cur(), [1]);
  assert.deepEqual(page('', ['ar'], [], { omAndroidAt: 'x' }).cur(), [1]);
});

test('٦. لقطات المالك ٣٠ نوفمبر (v-android-start): الإرشاد يقول إنّ «ليس لديك إذن» عادي، ويربط «غير موجود» بالمجموعة — بالعربيّة والإنجليزيّة', () => {
  const hint = (k) => (html.match(new RegExp('data-t="' + k + '">([^<]+)<')) || [])[1] || '';
  assert.match(hint('s1h'), /«ليس لديك إذن» — عادي/);
  assert.match(hint('s1h'), /«الانضمام إلى المجموعة»/, 'اسم الزرّ كما في صفحة المجموعة العربيّة');
  assert.match(hint('s2h'), /ما انضمّيت للمجموعة — «ابدأ من الأوّل»/);
  assert.match(hint('s3h'), /Item not found/, 'نصّ المتجر كما يظهر');
  assert.match(hint('s3h'), /ما انضمّيت للمجموعة — «ابدأ من الأوّل»/);
  assert.match(SCRIPT, /s1h: '[^']*You don’t have permission[^']*Join group/);
  assert.match(SCRIPT, /s3h: 'Says “Item not found”\? You have not joined the group — “Start over”/);
  assert.match(SCRIPT, /back: 'Start over'/);
});
