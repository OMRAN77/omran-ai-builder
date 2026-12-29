// tests/studio-heic.test.cjs — v-studio-heic (المالك ٥ ديسمبر: «في الاستايل… اختيار الصور من الخارج ما يفتحون»):
// صورة HEIC (آيفون/هواوي) في «ستايل AI» كانت تُقرأ خامًا فتظهر مربّعًا أسود بأيقونة مكسورة (أُعيد إنتاجه بمسبار Playwright:
// naturalWidth 0 وsrc data:image/heif). الآن تمرّ بالمحوّل المشترك omranNormalizeImageFile قبل القصّ، وفشله لا يرسم معاينة مكسورة.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app-13-stocks-init.js'), 'utf8');

function slice() {
  const i = src.indexOf('  const studioIsHeic = ');
  const j = src.indexOf('\n  function studioClearPhoto(');
  assert.ok(i > 0 && j > i, 'studioIsHeic وstudioSetPhoto في مكانهما');
  return src.slice(i, j);
}
function run(convert) {
  const seen = [], status = [];
  const ctx = {
    window: { __omranHeicErr: '' }, t: (k) => k, setStatus: (x) => status.push(x), __swallow() {},
    normalizeStudioPhoto: (f) => { seen.push(f); return Promise.resolve(null); },
    omranNormalizeImageFile: convert,
  };
  vm.createContext(ctx);
  vm.runInContext(slice() + '\nthis.go = studioSetPhoto;', ctx);
  return { ctx, seen, status };
}
const flush = () => new Promise((r) => setImmediate(r));

test('١. HEIC يُحوَّل JPEG قبل القصّ — بالنوع أو بالامتداد وحده (ملفّ ويندوز بلا نوع)', async () => {
  const jpg = { name: 'IMG_1.jpg', type: 'image/jpeg' };
  for (const f of [{ name: 'IMG_1.HEIC', type: 'image/heic' }, { name: 'IMG_2.heif', type: '' }]) {
    const calls = [];
    const r = run((x) => { calls.push(x); return Promise.resolve(Object.assign({}, jpg)); });
    r.ctx.go('A', f);
    await flush(); await flush();
    assert.equal(calls.length, 1, f.name + ': المحوّل نودي');
    assert.equal(r.seen.length, 1);
    assert.equal(r.seen[0].type, 'image/jpeg', 'القصّ يأخذ JPEG المحوَّل لا الخام');
    assert.equal(r.seen[0].__omranNorm, true, 'لا تحويل مرّتين');
  }
});

test('٢. JPEG وPNG وWEBP لا تمرّ بالمحوّل', async () => {
  for (const f of [{ name: 'a.jpg', type: 'image/jpeg' }, { name: 'b.png', type: 'image/png' }, { name: 'c.webp', type: 'image/webp' }]) {
    let called = 0;
    const r = run(() => { called++; return Promise.resolve(f); });
    r.ctx.go('A', f);
    await flush();
    assert.deepEqual([called, r.seen.length], [0, 1], f.name);
  }
});

test('٣. فشل التحويل: لا معاينة مكسورة — «ارفع صورة» بسببه', async () => {
  const heic = { name: 'x.heic', type: 'image/heic' };
  let r = run(() => Promise.resolve(heic)); // المحوّل يعيد الأصل عند فشله
  r.ctx.window.__omranHeicErr = 'ERR_LIBHEIF format not supported';
  r.ctx.go('B', heic);
  await flush(); await flush();
  assert.deepEqual([r.seen.length, r.status], [0, ['studioAiNeedImage (ERR_LIBHEIF format not supported)']]);
  r = run(() => Promise.reject(new Error('load-failed')));
  r.ctx.go('A', heic);
  await flush(); await flush();
  assert.deepEqual([r.seen.length, r.status], [0, ['studioAiNeedImage']]);
});
