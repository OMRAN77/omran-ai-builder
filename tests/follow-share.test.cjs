// v-follow-share (المالك ٢٥ ديسمبر ٢٠٢٦: «تزيد المتابعين في التواصل الاجتماعي»): حسابات التطبيق كانت في «عن البرنامج» وحده.
// الآن صفّ «تابعنا» في نافذة المشاركة التي يمرّ بها كلّ من يشارك نتيجته. بلا شبكة.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SRC = read('js/share-sheet.js');
const follow = new Function('return ' + /var FOLLOW = (\[[\s\S]*?\n  \]);/.exec(SRC)[1])();

test('١) الحسابات الخمسة هي نفسها التي في «عن البرنامج»: الرابط والأيقونة، فلا ينفصل موضع عن موضع', () => {
  const about = read('js/partials-settings.js');
  assert.deepEqual(follow.map((f) => f.n), ['TikTok', 'Instagram', 'YouTube', 'Facebook', 'X']);
  for (const f of follow) { assert.ok(about.includes('href="' + f.u + '"'), f.u); assert.ok(about.includes('d="' + f.d + '"'), f.n); }
});

test('٢) الصفّ آخر النافذة بعد المشاركة والرابط، وكلّ حساب رابط في تبويب جديد باسمه', () => {
  assert.ok(SRC.indexOf('sh.appendChild(fw)') > SRC.indexOf('sh.appendChild(note)'));
  assert.match(SRC, /a\.target = '_blank'; a\.rel = 'noopener noreferrer'[^\n]*aria-label', f\.n/);
});

test('٣) العنوان بالـ١٤ لغة في التطبيق واستوديو الإعلانات', () => {
  const app = read('js/app-03-i18n-data.js');
  assert.equal((app.match(/socialTitle:/g) || []).length, 2);
  for (const l of 'bn es fil fr hi id ml ne ru tr ur zh'.split(' ')) assert.match(read('i18n/' + l + '.js'), /socialTitle"?:/, l);
  const w = {}; new Function('window', read('i18n/ad-studio.js'))(w);
  const D = w.ADI18N, ls = Object.keys(D);
  assert.equal(ls.length, 14);
  for (const l of ls) assert.ok(D[l].socialTitle, l);
  assert.equal(new Set(ls.map((l) => D[l].socialTitle)).size, 14);
});

test('٤) وسم الملفّ مرفوع في الصفحتين', () => {
  for (const f of ['index.html', 'ad-studio.html']) assert.ok(Number(/share-sheet\.js\?v=(\d+)/.exec(read(f))[1]) >= 5, f);
});
