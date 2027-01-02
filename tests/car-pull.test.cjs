'use strict';
// v-car-pull: «ملفات السيارة» — ينسخ ولا يغيّر: المنطق بجافا الخالصة، وحدود الأذونات، ولا مفتاح في المستودع.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const DIR = path.join(__dirname, '..', 'car-pull');
const read = (...p) => fs.readFileSync(path.join(DIR, ...p), 'utf8');
const all = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(path.join(d, e.name)) : [path.join(d, e.name)]));

test('القراءة والحزمة والأجزاء وصفحة الواي فاي (CoreTest.java)', (t) => {
  if (spawnSync('javac', ['-version']).status !== 0) return t.skip('لا javac هنا — يعمل في car-pull.yml');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'car-pull-'));
  try {
    const src = all(path.join(DIR, 'src')).filter((f) => f.includes(`${path.sep}core${path.sep}`));
    const c = spawnSync('javac', ['-encoding', 'UTF-8', '-d', out, ...src, path.join(DIR, 'test', 'CoreTest.java')], { encoding: 'utf8' });
    assert.strictEqual(c.status, 0, c.stderr);
    const r = spawnSync('java', ['-Dfile.encoding=UTF-8', '-cp', out, 'CoreTest'], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C.UTF-8' } });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.match(r.stdout, /core OK/);
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test('الأذونات ستّة لا غير، ولا حذف في السيارة، ولا عنوان خادم خارجيّ', () => {
  const perms = [...read('AndroidManifest.xml').matchAll(/uses-permission android:name="(?:com\.)?android\.permission\.(\w+)"/g)].map((m) => m[1]).sort();
  assert.deepStrictEqual(perms, ['FOREGROUND_SERVICE', 'GET_INSTALLED_APPS', 'INTERNET', 'READ_EXTERNAL_STORAGE', 'WAKE_LOCK', 'WRITE_EXTERNAL_STORAGE']);
  const code = all(path.join(DIR, 'src')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  assert.deepStrictEqual(code.match(/\S+\.delete\(\)/g), ['probe.delete()']);   // ملفّ التجربة الذي أنشأه هو على الفلاشة
  assert.doesNotMatch(code, /https?:\/\/[a-z]/i);
});

test('لا مفتاح توقيع ولا حزمة داخل المجلّد', () => {
  assert.deepStrictEqual(all(DIR).filter((f) => /\.(keystore|jks|p12|apk)$|\/pass$/.test(f)), []);
});
