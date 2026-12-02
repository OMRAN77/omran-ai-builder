'use strict';
/* v-csp-watch — الخطوة قبل إزالة 'unsafe-eval' من سياسة التطبيق: سياسة مراقَبة (Report-Only) بلا eval، وكلّ مخالفة (مراقَبة أو
   منع فعليّ) تصل سجلّ أخطاء العميل مرّة واحدة. يحرس: الترويسة في vercel.json، والمستمع في app-00 (تكرار وسقف)، وChromium حقيقيّ. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const V = JSON.parse(read('vercel.json'));
const appRule = V.headers.find((r) => r.source === '/((?!sandbox\\.html$).*)');
const H = (k) => (appRule.headers.find((h) => h.key === k) || {}).value || '';
const dir = (csp, name) => ((csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(name + ' ')) || '').split(/\s+/).slice(1));

test('١. السياسة المراقَبة = سياسة التطبيق نفسها بلا unsafe-eval (ومعها wasm-unsafe-eval لـffmpeg وpyodide)', () => {
  const enf = H('Content-Security-Policy'), ro = H('Content-Security-Policy-Report-Only');
  assert.ok(ro, 'لا سياسة مراقَبة');
  assert.ok(dir(enf, 'script-src').includes("'unsafe-eval'"), 'المنفَّذة لم تتغيّر بعد');
  assert.ok(!dir(ro, 'script-src').includes("'unsafe-eval'") && dir(ro, 'script-src').includes("'wasm-unsafe-eval'"));
  assert.equal(ro.replace("'wasm-unsafe-eval'", "'unsafe-eval'"), enf, 'لا فرق آخر بينهما');
  const sb = V.headers.find((r) => r.source === '/sandbox.html');
  assert.ok(!sb.headers.some((h) => h.key === 'Content-Security-Policy-Report-Only'), 'المعاينات خارج المراقبة');
});

function listener() {
  const src = read('js/app-00-swallow.js');
  const s = src.indexOf('/* v-csp-watch');
  const sent = []; let L = null;
  const ctx = { document: { addEventListener: (t, f) => { if (t === 'securitypolicyviolation') L = f; } }, location: { origin: 'https://x.app', pathname: '/' },
    navigator: { userAgent: 'ua' }, window: {}, JSON, String, Object,
    fetch: (u, o) => { sent.push([u, JSON.parse(o.body)]); return Promise.resolve(); } };
  vm.createContext(ctx); vm.runInContext(src.slice(s), ctx);
  return { fire: (e) => L(Object.assign({ disposition: 'report', effectiveDirective: 'script-src', blockedURI: 'eval', sourceFile: 'https://x.app/js/vendor/a.js', lineNumber: 3, columnNumber: 9, sample: '' }, e)), sent };
}

test('٢. المستمع: بلاغ واحد لكلّ (نوع، توجيه، مصدر، ملفّ:سطر)، وخمسة في الجلسة، وبلا أصل الموقع في المسار', () => {
  const w = listener();
  w.fire(); w.fire();
  assert.equal(w.sent.length, 1);
  const [u, b] = w.sent[0];
  assert.equal(u, '/api/system?action=client-errors');
  assert.equal(b.source, 'csp');
  assert.equal(b.message, 'CSP [مراقبة] script-src ← eval');
  assert.match(b.stack, /^في \/js\/vendor\/a\.js:3/);
  w.fire({ disposition: 'enforce', blockedURI: 'https://evil.example/x.js', sourceFile: '' });
  assert.equal(w.sent[1][1].message, 'CSP [منع] script-src ← https://evil.example/x.js');
  for (let i = 0; i < 10; i++) w.fire({ lineNumber: 100 + i });
  assert.equal(w.sent.length, 5, 'سقف الجلسة');
});

async function chromium() {
  for (const m of ['playwright', 'playwright-core']) {
    try { const c = require(m).chromium; for (const exe of [undefined, '/opt/pw-browsers/chromium']) { try { return await c.launch(exe ? { executablePath: exe } : {}); } catch (e) { /* التالي */ } } } catch (e) { /* غير مثبّت */ }
  }
  return null;
}

test('٣. Chromium بترويستي vercel.json: new Function يعمل (المنفَّذة) ويصل بلاغه [مراقبة] مرّة واحدة', async (t) => {
  const browser = await chromium();
  if (!browser) { t.skip('Chromium غير متاح هنا'); return; }
  const posts = [];
  const page0 = '<!doctype html><script src="/js/app-00-swallow.js"></script><script>window.R=[];for(var i=0;i<3;i++)R.push(new Function("return 7")());</script>';
  const srv = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    if (p === '/api/system') { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { posts.push(JSON.parse(b)); res.end('{}'); }); return; }
    if (p === '/js/app-00-swallow.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' }); res.end(read('js/app-00-swallow.js')); return; }
    const strip = (v) => v.replace(/;?\s*upgrade-insecure-requests/, '');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': strip(H('Content-Security-Policy')), 'Content-Security-Policy-Report-Only': strip(H('Content-Security-Policy-Report-Only')) });
    res.end(page0);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:' + srv.address().port + '/');
    assert.deepEqual(await page.evaluate(() => window.R), [7, 7, 7], 'eval ما زال مسموحًا');
    for (let i = 0; i < 40 && !posts.length; i++) await new Promise((r) => setTimeout(r, 50));
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(posts.length, 1, JSON.stringify(posts));
    assert.equal(posts[0].message, 'CSP [مراقبة] script-src ← eval');
  } finally { await browser.close(); srv.close(); }
});
