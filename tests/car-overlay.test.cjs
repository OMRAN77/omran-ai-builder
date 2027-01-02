'use strict';
// v-car-overlay: «مترجم الشاشة» لشاشة السيارة — منطق منع الوميض والقاموس بجافا الخالصة، وحدود الأذونات التي وعدنا بها المالك.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const DIR = path.join(__dirname, '..', 'car-overlay');
const MAIN = path.join(DIR, 'app', 'src', 'main');
const read = (...p) => fs.readFileSync(path.join(MAIN, ...p), 'utf8');

test('منطق منع الوميض والتموضع والألوان والقاموس (CoreTest.java)', (t) => {
  if (spawnSync('javac', ['-version']).status !== 0) return t.skip('لا javac هنا — يعمل في car-overlay.yml');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'car-overlay-'));
  try {
    const core = path.join(MAIN, 'java', 'com', 'omran', 'screenar', 'core');
    const src = fs.readdirSync(core).map((f) => path.join(core, f));
    const c = spawnSync('javac', ['-encoding', 'UTF-8', '-d', out, ...src, path.join(DIR, 'coretest', 'CoreTest.java')], { encoding: 'utf8' });
    assert.strictEqual(c.status, 0, c.stderr);
    const r = spawnSync('java', ['-Dfile.encoding=UTF-8', '-cp', out, 'CoreTest', path.join(MAIN, 'assets', 'glossary.tsv')], { encoding: 'utf8' });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.match(r.stdout, /core ok/);
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test('القاموس: كلّ سطر زوج، عربيّته عربيّة، بلا تكرار، وعدد الأرقام محفوظ', () => {
  const seen = new Set();
  for (const line of ['glossary.tsv', 'byd-settings.tsv', 'chinese.tsv'].flatMap((f) => read('assets', f).trim().split('\n'))) {
    if (line.startsWith('##')) continue;
    const [en, ar, extra] = line.split('\t');
    assert.ok(en && ar && extra === undefined, line);
    assert.match(ar, /[\u0600-\u06FF]/, line);
    for (const mark of [/#/g, /\*/g]) assert.strictEqual((en.match(mark) || []).length, (ar.match(mark) || []).length, line);
    assert.ok(!seen.has(en.toLowerCase()), 'مكرّر: ' + en);
    seen.add(en.toLowerCase());
  }
});

test('التعابير النمطيّة يقبلها أندرويد: «[:» عنده بداية اسم صنف، فيسقط التطبيق عند التشغيل وجافا الحاسوب تقبلها', () => {
  for (const f of fs.readdirSync(path.join(MAIN, 'java', 'com', 'omran', 'screenar', 'core'))) {
    assert.doesNotMatch(read('java', 'com', 'omran', 'screenar', 'core', f), /\[:/, f);
  }
});

test('تطبيق عاديّ: الإنترنت وحده، ولا ضغط نيابة عن السائق، ولا صلاحيّة نظام، ولا سرّ في الورك فلو', () => {
  const perms = [...read('AndroidManifest.xml').matchAll(/uses-permission[^>]*permission\.([A-Z_]+)/g)].map((m) => m[1]).sort();
  assert.deepStrictEqual(perms, ['ACCESS_NETWORK_STATE', 'INTERNET']);
  assert.doesNotMatch(read('AndroidManifest.xml'), /sharedUserId/);
  assert.doesNotMatch(read('res', 'xml', 'screen_service.xml'), /canPerformGestures|canRequestFilterKeyEvents/);
  const java = ['ScreenService', 'Book', 'OverlayView', 'MainActivity'].map((f) => read('java', 'com', 'omran', 'screenar', f + '.java')).join('\n');
  assert.match(java, /intent\.action\.BYD_ACCESSIBILITY/, 'سيارة المالك لا تعرف الاسم القياسيّ لصفحة إمكانيّة الوصول');
  assert.doesNotMatch(java, /performAction|performGlobalAction|dispatchGesture|Runtime\.getRuntime|ProcessBuilder/);
  assert.doesNotMatch(fs.readFileSync(path.join(DIR, '..', '.github', 'workflows', 'car-overlay.yml'), 'utf8'), /secrets\./);
});
