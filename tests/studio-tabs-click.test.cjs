// tests/studio-tabs-click.test.cjs — v-studio-tabs-click (لقطة المالك ٥ ديسمبر: «هذا الي اضغط عليهم ولا واحد يدخل»):
// بطاقات «ستايل AI» الأربع عشرة الإضافيّة (صورة رسميّة … العمر) تُحقن عند om:late-ready (v-late-2)، بعد ربط الضغط لكلّ بطاقة موجودة —
// فبقيت بلا onclick (مسبار Playwright: ١٤ من ٢٤ لا تتفعّل). الآن مستمع واحد على الشريط يخدم أيّ بطاقة متى أُضيفت.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app-13-stocks-init.js'), 'utf8');

test('١. لا ربط لكلّ بطاقة ساعة التحميل — مستمع واحد على الشريط', () => {
  assert.ok(!/forEach\(\(b\) => \{\s*b\.onclick = \(\) => setFeature\(b\.dataset\.feature\);/.test(src), 'الربط القديم أُزيل');
  assert.match(src, /tabsWrap\.addEventListener\('click', \(e\) => \{\s*const b = e\.target && e\.target\.closest \? e\.target\.closest\('\.studioAiTabBtn'\) : null;\s*if\(b && tabsWrap\.contains\(b\) && b\.dataset\.feature\) setFeature\(b\.dataset\.feature\);/);
  const listen = src.indexOf("tabsWrap.addEventListener('click'"), adopt = src.indexOf("window.addEventListener('om:late-ready', adoptMore");
  assert.ok(listen > 0 && adopt > 0, 'المستمع وتبنّي البطاقات المتأخّرة موجودان');
});

test('٢. سلوكيًّا: بطاقة تُضاف بعد الربط (المتأخّرة) تُفعَّل بالضغط عليها وعلى ما بداخلها، وما خارج البطاقات لا يغيّر شيئًا', () => {
  const i = src.indexOf("  tabsWrap.addEventListener('click', (e) => {");
  const j = src.indexOf('\n  });\n', i) + 6;
  const block = src.slice(i, j);
  const kids = [];
  let handler = null;
  const tabsWrap = { addEventListener: (t, fn) => { if (t === 'click') handler = fn; }, contains: (n) => kids.includes(n) };
  const tile = (f) => { const b = { dataset: { feature: f } }; b.closest = (s) => (s === '.studioAiTabBtn' ? b : null); kids.push(b); return b; };
  const picked = [];
  const ctx = { tabsWrap, setFeature: (f) => picked.push(f) };
  vm.createContext(ctx);
  vm.runInContext(block, ctx);
  assert.equal(typeof handler, 'function');
  tile('hair');
  const late = tile('age'); // أُضيفت بعد الربط
  const inner = { closest: (s) => (s === '.studioAiTabBtn' ? late : null) }; // الصورة أو النصّ داخل البطاقة
  handler({ target: late }); handler({ target: inner });
  const stray = { dataset: { feature: 'x' }, closest: () => null };
  handler({ target: stray }); handler({ target: null });
  const outsider = { dataset: { feature: 'evil' } }; outsider.closest = () => outsider; // بطاقة ليست في الشريط
  handler({ target: outsider });
  assert.deepEqual(picked, ['age', 'age']);
});
