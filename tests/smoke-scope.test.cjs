'use strict';
// v-smoke-scope: «Smoke after deploy» يفحص نشرة التطبيق (Vercel) لا نشرة الجسر (Railway).
// الشرط يُقرأ من smoke.yml نفسه ويُنفَّذ على حمولات بالشكل الذي وصل فعلًا (١ يناير ٢٠٢٧).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const yml = fs.readFileSync(path.join(__dirname, '..', '.github/workflows/smoke.yml'), 'utf8');

function runs(github) {
  const m = yml.match(/\n    if: >-\n((?: {6}.*\n)+)/);
  assert.ok(m, 'شرط مهمّة smoke موجود');
  const js = m[1].replace(/github(?:\.\w+)+/g, (p) => p.replace(/\./g, '?.'));
  const contains = (s, x) => String(s || '').toLowerCase().includes(String(x).toLowerCase());
  return !!new Function('github', 'contains', 'return (' + js + ');')(github, contains);
}
const dep = (login, environment, state) => ({
  event_name: 'deployment_status',
  event: { deployment: { creator: { login } }, deployment_status: { state, environment } },
});

test('نشرة إنتاج التطبيق على Vercel تُفحص', () => {
  assert.equal(runs(dep('vercel[bot]', 'Production', 'success')), true);
  // Vercel يضيف اسم المشروع إلى البيئة حين يتعدّد — لا يجوز أن يسكت الفحص يومها.
  assert.equal(runs(dep('vercel[bot]', 'Production – omran-ai-builder', 'success')), true);
});

test('نشرة جسر Railway لا تُفحص كأنّها التطبيق', () => {
  assert.equal(runs(dep('railway-app[bot]', 'miraculous-passion / production', 'success')), false);
});

test('المعاينة والنشرة غير المكتملة لا تُفحصان، والتشغيل اليدويّ يعمل', () => {
  assert.equal(runs(dep('vercel[bot]', 'Preview', 'success')), false);
  assert.equal(runs(dep('vercel[bot]', 'Production', 'in_progress')), false);
  assert.equal(runs({ event_name: 'workflow_dispatch', event: {} }), true);
});

test('الفحصان باقيان (النشرة ثمّ النطاق) ولا شيء يبلع فشلهما', () => {
  assert.match(yml, /run: node scripts\/smoke\.mjs "\$\{\{ github\.event\.deployment_status\.environment_url \}\}"/);
  assert.match(yml, /run: node scripts\/smoke\.mjs "\$\{\{ inputs\.url \|\| 'https:\/\/omran-ai-builder\.vercel\.app' \}\}"/);
  assert.doesNotMatch(yml, /continue-on-error|\|\| true/);
});
