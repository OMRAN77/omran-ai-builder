// tests/antar-link.test.cjs — v-antar-link (المالك ٢٥ ديسمبر: «الي اريده الي يدخل على الرابط على طول من يضغط على الصوره»).
// ‎/antar‎: معاينة الرابط صورة مسلسل «عنتر» والضغط يذهب مباشرة إلى ‎/app‎ بلا صفحة وسيطة.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'antar.html'), 'utf8');
const VJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));

function go(search) {
  let to = null;
  const m = /<script>\n([\s\S]*?)<\/script>/.exec(html);
  vm.runInNewContext(m[1], { location: { search, replace: (u) => { to = u; } } });
  return to;
}

test('١. ‎/antar‎ يفتح الصفحة، ووجهتها ‎/app‎ القائمة', () => {
  assert.ok(VJ.rewrites.some((r) => r.source === '/antar' && r.destination === '/antar.html'));
  assert.ok(VJ.rewrites.some((r) => r.source === '/app' && r.destination === '/download.html'));
});

test('٢. التحويل فوريّ: دعوة المالك افتراضًا، ودعوة غيره والمصدر يمرّان، والتالف يعود للمالك', () => {
  assert.equal(go(''), '/app?ref=omran');
  assert.equal(go('?src=tiktok'), '/app?ref=omran&src=tiktok');
  assert.equal(go('?ref=ali_1&src=ig'), '/app?ref=ali_1&src=ig');
  assert.equal(go('?src=ig&ref=ali_1'), '/app?ref=ali_1&src=ig');
  for (const bad of ['?ref=', '?ref=a', '?ref=//evil.com', '?ref=%2F%2Fevil']) assert.equal(go(bad), '/app?ref=omran', bad);
});

test('٣. بلا سكربت: تحويل وصورة هي الرابط نفسه', () => {
  assert.match(html, /<noscript><meta http-equiv="refresh" content="0;url=\/app\?ref=omran"><\/noscript>/);
  assert.match(html, /<a href="\/app\?ref=omran"><img src="\/icons\/antar-poster\.jpg"/);
});

test('٤. المعاينة: صورة عنتر JPEG دون ٣٠٠ ك.ب (واتساب) والمقاس المعلن = الملفّ', () => {
  const meta = (p) => ((new RegExp('<meta (?:property|name)="' + p + '" content="([^"]+)">').exec(html)) || [])[1];
  const img = 'https://omran-ai-builder.vercel.app/icons/antar-poster.jpg';
  assert.equal(meta('og:image'), img);
  assert.equal(meta('twitter:image'), img);
  assert.equal(meta('twitter:card'), 'summary_large_image');
  const b = fs.readFileSync(path.join(ROOT, 'icons/antar-poster.jpg'));
  assert.equal(b.readUInt16BE(0), 0xffd8);
  assert.ok(b.length > 100000 && b.length < 300 * 1024, 'الحجم ' + b.length);
  let i = 2; let d = null;
  while (i < b.length && !d) {
    const k = b.readUInt16BE(i);
    if (k >= 0xffc0 && k <= 0xffc3) d = { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  assert.deepEqual(d, { w: Number(meta('og:image:width')), h: Number(meta('og:image:height')) });
});
