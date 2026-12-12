'use strict';
/* v-groups-ban (المالك ١٢ ديسمبر بلقطة «Banned content warning — om ai testers has been identified as containing spam, malware…»):
   جوجل حظرت مجموعة المختبرين، فبطاقة الدعوة وصفحة /android كانتا تودّيان الناس لتحذير «برمجيّات خبيثة» باسم التطبيق.
   الاثنتان متوقّفتان بمفتاح واحد لكلّ منهما لين ترجع المجموعة. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('android.html');
const GROUP = 'https://groups.google.com/g/om-ai-testers';

test('١. /android متوقّفة: صنف paused على <html> يخفي الخطوات كلّها ويُظهر رسالة توقّف بزرّ يفتح التطبيق', () => {
  assert.match(html, /<html lang="ar" dir="rtl" class="paused">/);
  assert.match(html, /\.pausedMsg \{ display: none; \}/, 'الرسالة مخفيّة بلا الصنف');
  assert.match(html, /html\.paused \.pausedMsg \{ display: block; \}/);
  const hide = /html\.paused ([^{]+)\{ display: none !important; \}/.exec(html);
  assert.ok(hide, 'قاعدة إخفاء واحدة');
  const hidden = hide[1].split(',').map((s) => s.trim().replace(/^html\.paused /, ''));
  for (const sel of ['.sub', 'ol', '.dots', '.back', '.note']) assert.ok(hidden.includes(sel), 'مخفيّ: ' + sel);
  /* !important لأنّ «زرّ واحد كلّ مرّة» يُظهر .dots و.back.on بقواعد أعلى تحديدًا (html.one …) */
  const msg = /<div class="pausedMsg" id="pausedMsg">([\s\S]*?)<\/div>/.exec(html);
  assert.ok(msg, 'كتلة الرسالة');
  assert.match(msg[1], /data-t="paused">[^<]*متوقّفة مؤقّتًا/);
  assert.match(msg[1], /<a class="btn" href="\/" data-t="open">افتح om ai<\/a>/);
  assert.ok(!msg[1].includes('groups.google.com') && !msg[1].includes('play.google.com'), 'الرسالة لا تودّي لمجموعة ولا لمتجر');
  assert.ok(html.indexOf('id="pausedMsg"') < html.indexOf('<ol>'), 'الرسالة فوق الخطوات');
});

test('٢. الرسالة بالإنجليزيّة أيضًا، والسكربت يضيف «one» ولا يمسح paused', () => {
  const SCRIPT = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
  const nodes = {};
  const el = (id) => (nodes[id] = nodes[id] || { id, className: '', textContent: '', addEventListener() {}, setAttribute() {}, getElementsByTagName: () => [{ className: '' }, { className: '' }, { className: '' }] });
  const keys = [...html.matchAll(/data-t="(\w+)"/g)].map((m) => m[1]);
  const els = keys.map((k) => ({ k, textContent: 'AR', innerHTML: 'AR', getAttribute: () => k }));
  const doc = { documentElement: { lang: 'ar', dir: 'rtl', className: 'paused' }, title: 'ar', getElementById: el, querySelectorAll: () => els };
  vm.runInNewContext(SCRIPT, { document: doc, location: { search: '?lang=en' }, navigator: { languages: ['ar'] }, localStorage: { getItem: () => null, setItem() {} }, setTimeout });
  assert.equal(doc.documentElement.className, 'paused one');
  assert.ok(keys.includes('paused') && keys.includes('open'));
  const get = (k) => els.find((e) => e.k === k).textContent;
  assert.match(get('paused'), /paused/i); assert.equal(get('open'), 'Open om ai');
  assert.doesNotMatch(html, /Gemini|OpenAI|Claude|Anthropic|GPT|Groq/);
});

test('٣. بطاقة الدعوة داخل التطبيق متوقّفة بـpaused في PLAY_TEST، والفحص قبل أيّ شي ثاني', () => {
  const src = read('js/app-10-features.js');
  assert.match(src, /const PLAY_TEST = \{ paused: true, group: '/);
  assert.match(src, /if\(PLAY_TEST\.paused \|\| !PLAY_TEST\.group \|\| !PLAY_TEST\.optIn\) return;/);
  /* الرابط نفسه باقٍ للإرجاع بحذف المفتاحين — لا يُحذف من الصفحة ولا من التطبيق */
  assert.ok(src.includes(GROUP) && html.includes(GROUP));
});
