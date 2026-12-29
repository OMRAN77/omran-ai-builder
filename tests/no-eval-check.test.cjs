// tests/no-eval-check.test.cjs — v-no-eval-check: فحص صياغة JS بلا eval، تمهيدًا لإزالة 'unsafe-eval' من CSP (v-csp-watch).
// العرض: كود التطبيق نفسه كان يحتاج eval في موضعين (new Function لفحص الصياغة في تعديل المحادثة app-06 وأداة الإصلاح app-24)؛
// بإزالة 'unsafe-eval' يرمي EvalError: app-06 كان سيعدّه «لا خطأ» فيقبل رقعة تكسر الصفحة، وapp-24 «لم يُحفظ» لكلّ رقعة.
// يحرس: ١) acorn يحكم كما كان new Function (return علويّ مسموح، #!)؛ ٢) قبل وصوله وبلا eval: undefined «لم يُفحص» ويبدأ التحميل؛
// ٣) app-24 يعامل undefined كـcfxNoCheck؛ ٤) لا eval آخر في أجزاء التطبيق؛ ٥) Chromium بسياسة بلا unsafe-eval: الفحص يعمل.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const A06 = read('js/app-06-checkout.js');
const HELPER = A06.slice(A06.indexOf('let __omAcornP = null;'), A06.indexOf('window.omranJsSyntaxErr = omranJsSyntaxErr;') + 'window.omranJsSyntaxErr = omranJsSyntaxErr;'.length);

function load({ acorn, evalOk }) {
  const appended = [];
  const ctx = {
    window: { acorn, addEventListener: () => {} }, Promise, SyntaxError,
    document: { createElement: () => ({}), head: { appendChild: (s) => appended.push(s) } },
  };
  vm.createContext(ctx, evalOk ? undefined : { codeGeneration: { strings: false } });
  vm.runInContext(HELPER, ctx);
  return { f: ctx.window.omranJsSyntaxErr, appended };
}

test('١. بالمحلّل: السليم null، والمكسور SyntaxError، وreturn علويّ و#! مسموحان كما في new Function', () => {
  assert.ok(HELPER.length > 500);
  const { f, appended } = load({ acorn: require('acorn'), evalOk: false });
  assert.equal(f('var a = 1; function b(){ return a + 1; }'), null);
  assert.equal(f('return 5;'), null, 'جسم دالّة');
  assert.equal(f('#!/usr/bin/env node\nconsole.log(1)'), null);
  assert.equal(f('async function x(){ await 1 } class A { #p = 1 }'), null, 'صياغة حديثة');
  const e = f('function (){');
  assert.ok(e && e.name === 'SyntaxError', String(e));
  assert.ok(f('let x = ;') instanceof Error);
  assert.equal(appended.length, 0, 'لا تحميل وهو موجود');
});

test('٢. بلا محلّل وبلا eval (كسياسة بلا unsafe-eval): undefined «لم يُفحص» لا «سليم»، ويبدأ تحميل المحلّل مرّة واحدة', () => {
  const { f, appended } = load({ acorn: undefined, evalOk: false });
  assert.equal(f('var a = 1'), undefined);
  assert.equal(f('let x = ;'), undefined, 'ولا يُحكم بخطأ');
  assert.equal(appended.length, 1);
  assert.equal(appended[0].src, '/js/vendor/acorn.js' + '?v' + '=' + require('acorn/package.json').version, 'الوسم = نسخة المحلّل');
});

test('٣. بلا محلّل وeval مسموح (اليوم): الاحتياط new Function يحكم', () => {
  const { f } = load({ acorn: undefined, evalOk: true });
  assert.equal(f('var a = 1'), null);
  assert.equal(f('let x = ;').name, 'SyntaxError');
});

test('٤. المستعملان: app-06 يعدّ الخطأ وحده، وapp-24 يعامل undefined كـ«لم يُفحص» ويحمّل المحلّل عند فتح الأداة', () => {
  assert.match(A06, /if\(omranJsSyntaxErr\(m\[2\]\)\) n\+\+;/);
  const A24 = read('js/app-24-codefix.js');
  assert.match(A24, /return window\.omranJsSyntaxErr\(String\(code\)\.replace\(\/\^#!\[\^\\n\]\*\/, ''\)\);/);
  assert.match(A24, /var err = jsErr\(code\);\n\s*if \(err === undefined\) return \{ ok: true, msg: tx\('cfxNoCheck'\) \};/);
  assert.match(A24, /function open\(\) \{\n\s*close\(\);\n\s*if \(typeof window\.omranLoadAcorn === 'function'\) window\.omranLoadAcorn\(\);/);
  assert.ok(fs.existsSync(path.join(root, 'js/vendor/acorn.js')) && fs.existsSync(path.join(root, 'js/vendor/acorn.LICENSE.txt')));
  assert.equal(read('js/vendor/acorn.js'), read('node_modules/acorn/dist/acorn.js'), 'نسخة المستودع نفسها (8.15.0)');
});

test('٥. لا eval آخر في أجزاء التطبيق: new Function الوحيد هو احتياط المحلّل', () => {
  const hits = [];
  for (const f of fs.readdirSync(path.join(root, 'js')).filter((n) => /^app-\d\d-.*\.js$/.test(n))) {
    read('js/' + f).split('\n').forEach((l, i) => {
      const code = l.replace(/\/\*.*?\*\//g, '').replace(/\/\/.*$/, '');
      if (/new Function\(|(?:^|[^.\w$])eval\(|setTimeout\(\s*['"`]|setInterval\(\s*['"`]/.test(code)) hits.push(f + ':' + (i + 1));
    });
  }
  assert.equal(hits.length, 1, hits.join(' '));
  assert.match(hits[0], /^app-06-checkout\.js:/);
});

async function chromium() {
  for (const m of ['playwright', 'playwright-core']) {
    try { const c = require(m).chromium; for (const exe of [undefined, '/opt/pw-browsers/chromium']) { try { return await c.launch(exe ? { executablePath: exe } : {}); } catch (e) { /* التالي */ } } } catch (e) { /* غير مثبّت */ }
  }
  return null;
}

test('٦. Chromium بسياسة بلا unsafe-eval: new Function ممنوع فعلًا، والفحص بعد تحميل المحلّل يحكم صحيحًا', async (t) => {
  const browser = await chromium();
  if (!browser) { t.skip('Chromium غير متاح هنا'); return; }
  /* الفحص في سكربت الصفحة نفسها: page.evaluate يمرّ عبر CDP الذي يسمح بـeval رغم السياسة (allowUnsafeEvalBlockedByCSP) */
  const probe = 'window.R = (async function(){ let blocked = false; try { new Function("return 1"); } catch (e) { blocked = e.name === "EvalError"; }'
    + ' const beforeBad = window.omranJsSyntaxErr("let x = ;"); const beforeOk = window.omranJsSyntaxErr("var a = 1");'
    + ' const loaded = await window.omranLoadAcorn(); const ok = window.omranJsSyntaxErr("var a = 1; return a;"); const bad = window.omranJsSyntaxErr("let x = ;");'
    + ' return { blocked, beforeBad: beforeBad === undefined ? "undefined" : String(beforeBad && beforeBad.name), beforeOk: beforeOk === undefined ? "undefined" : String(beforeOk), loaded, ok, bad: bad && bad.name }; })();';
  const page0 = '<!doctype html><meta charset="utf-8"><script>window.__swallow=function(){};</script><script>' + HELPER + '</script><script>' + probe + '</script>';
  const srv = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    if (p === '/js/vendor/acorn.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' }); res.end(read('js/vendor/acorn.js')); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "script-src 'self' 'unsafe-inline'" });
    res.end(page0);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:' + srv.address().port + '/');
    const r = await page.evaluate(() => window.R);
    /* قبل المحلّل: السياسة تمنع new Function فيعود الفحص undefined «لم يُفحص» للسليم والمكسور معًا — لا «سليم» كاذب */
    assert.deepEqual(r, { blocked: true, beforeBad: 'undefined', beforeOk: 'undefined', loaded: true, ok: null, bad: 'SyntaxError' });
  } finally { await browser.close(); srv.close(); }
});
