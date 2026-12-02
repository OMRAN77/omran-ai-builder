'use strict';
/* v-sandbox-origin — تقييم الأمان ٦٫٥: «سياسة CSP تسمح بأيّ سكربت من أيّ موقع (script-src https:)». السبب كان معاينات كود
   المستخدم: srcdoc يرث سياسة الصفحة الأمّ وهي تحتاج أيّ CDN. صارت تُكتب في /sandbox.html بسياستها الخاصّة (ومعها ترويسة sandbox)،
   فللتطبيق الآن قائمة مصادر سكربت محدّدة. يحرس: السياستين في vercel.json، وثيقة المعاينة، مساعد omranSandboxWrite، مواضع
   التشغيل كلّها، وصفحة p.html الحقيقيّة في Chromium بترويسات vercel.json. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const V = JSON.parse(read('vercel.json'));
const rules = V.headers.map((r) => ({ re: new RegExp('^' + r.source + '$'), csp: (r.headers.find((h) => h.key === 'Content-Security-Policy') || {}).value })).filter((r) => r.csp);
const cspFor = (p) => rules.filter((r) => r.re.test(p)).map((r) => r.csp);
const dir = (csp, name) => ((csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(name + ' ')) || '').split(/\s+/).slice(1));

test('١. التطبيق: سياسة واحدة بقائمة مصادر سكربت محدّدة؛ المعاينة: سياستها وحدها ومعزولة بترويسة sandbox', () => {
  for (const p of ['/', '/index.html', '/p.html', '/android.html', '/js/app.bundle.js']) {
    const c = cspFor(p);
    assert.equal(c.length, 1, p + ': سياسة واحدة');
    const s = dir(c[0], 'script-src');
    assert.ok(s.length > 3 && !s.includes('https:') && !s.includes('*') && !s.includes('http:') && !s.includes('data:'), p + ': ' + s.join(' '));
    for (const h of s.filter((x) => /^https:\/\//.test(x))) assert.match(h, /^https:\/\/(\*\.)?[a-z0-9.-]+\.[a-z]+$/, 'مصدر محدّد: ' + h);
  }
  const sb = cspFor('/sandbox.html');
  assert.equal(sb.length, 1, 'سياسة التطبيق لا تُطبَّق على المعاينة (كانت ستتقاطع معها)');
  const box = dir(sb[0], 'sandbox');
  assert.ok(box.includes('allow-scripts') && !box.includes('allow-same-origin') && !box.includes('allow-top-navigation'), box.join(' '));
  assert.ok(dir(sb[0], 'script-src').includes('https:'), 'المعاينة تبقى تحمّل مكتبات أيّ CDN كما كانت');
  assert.deepEqual(dir(sb[0], 'frame-ancestors'), ["'self'"], 'لا يضمّنها موقع آخر');
});

function runSandboxDoc({ framed = true } = {}) {
  const src = read('sandbox.html');
  const js = src.slice(src.indexOf('<script>') + 8, src.indexOf('</script>'));
  const L = [], posted = [], written = [];
  const parent = { postMessage: (m, o) => posted.push([m, o]) };
  const ctx = { addEventListener: (t, f) => { if (t === 'message') L.push(f); }, document: { open() { written.push('open'); }, write(h) { written.push(h); }, close() { written.push('close'); } } };
  ctx.window = ctx; ctx.parent = framed ? parent : ctx;
  vm.createContext(ctx); vm.runInContext(js, ctx);
  return { send: (source, data) => L.forEach((f) => f({ source, data })), posted, written, parent };
}

test('٢. sandbox.html: تقول «جاهز» لأمّها، تكتب ما ترسله أمّها وحدها مرّة واحدة، ووحدها خارج إطار لا تقبل شيئًا', () => {
  const d = runSandboxDoc();
  assert.equal(JSON.stringify(d.posted), JSON.stringify([[{ omSbReady: 1 }, '*']]));
  d.send({}, { omSbHtml: '<b>evil</b>' });
  assert.deepEqual(d.written, [], 'رسالة من نافذة غير الأمّ');
  d.send(d.parent, { omSbHtml: 42 });
  assert.deepEqual(d.written, []);
  d.send(d.parent, { omSbHtml: '<h1>app</h1>' });
  d.send(d.parent, { omSbHtml: '<h1>again</h1>' });
  assert.deepEqual(d.written, ['open', '<h1>app</h1>', 'close']);
  const top = runSandboxDoc({ framed: false });
  assert.deepEqual(top.posted, []);
  top.send(top.parent, { omSbHtml: '<b>x</b>' });
  assert.deepEqual(top.written, []);
});

function loadHelper() {
  const a5 = read('js/app-05-ui.js');
  const s = a5.indexOf('const OMRAN_SANDBOX_URL');
  const e = a5.indexOf('\n});', a5.indexOf("window.addEventListener('message'", s)) + 4;
  const L = [];
  const ctx = { Set, window: { addEventListener: (t, f) => { if (t === 'message') L.push(f); } }, __swallow: (err) => { throw err; } };
  vm.createContext(ctx); vm.runInContext(a5.slice(s, e), ctx);
  const frame = (sandbox) => {
    const attrs = new Map(); if (sandbox != null) attrs.set('sandbox', sandbox);
    const toks = () => String(attrs.get('sandbox') || '').split(/\s+/).filter(Boolean);
    const f = { isConnected: true, got: [], hasAttribute: (k) => attrs.has(k), setAttribute: (k, v) => attrs.set(k, String(v)), removeAttribute: (k) => attrs.delete(k), attrs,
      sandbox: { contains: (t) => toks().includes(t), remove: (t) => attrs.set('sandbox', toks().filter((x) => x !== t).join(' ')) } };
    f.contentWindow = { postMessage: (m) => f.got.push(m.omSbHtml) };
    Object.defineProperty(f, 'srcdoc', { set(v) { attrs.set('srcdoc', v); } });
    return f;
  };
  return { ctx, frame, ready: (source) => L.forEach((fn) => fn({ source, data: { omSbReady: 1 } })) };
}

test('٣. omranSandboxWrite: يحمّل /sandbox.html معزولًا ويرسل الكود لإطاره وحده، وsrcdoc لاحق (صورة/تفريغ) يغلبه', () => {
  const h = loadHelper();
  const f = h.frame('allow-scripts allow-same-origin allow-forms');
  f.srcdoc = '<img>';
  h.ctx.omranSandboxWrite(f, '<h1>app</h1>');
  assert.equal(f.src, '/sandbox.html');
  assert.ok(!f.attrs.has('srcdoc'), 'srcdoc كان سيغلب src');
  assert.equal(f.attrs.get('sandbox'), 'allow-scripts allow-forms', 'allow-same-origin يُنزع دائمًا');
  const bare = h.frame(null); h.ctx.omranSandboxWrite(bare, 'x');
  assert.equal(bare.attrs.get('sandbox'), 'allow-scripts', 'إطار بلا sandbox يُعزل');
  h.ready({ postMessage() { throw new Error('لا يُرسل لغريب'); } });
  h.ready(f.contentWindow);
  assert.deepEqual(f.got, ['<h1>app</h1>']);
  h.ready(f.contentWindow); // التطبيق أعاد تحميل نفسه داخل المعاينة
  assert.deepEqual(f.got, ['<h1>app</h1>', '<h1>app</h1>']);
  f.srcdoc = '';
  h.ready(f.contentWindow);
  assert.equal(f.got.length, 2, 'بعد تفريغ الإطار لا يُرسل الكود القديم');
});

test('٤. كلّ مسار يشغّل كود المستخدم يمرّ بوثيقة المعاينة (لا srcdoc يرث سياسة التطبيق)', () => {
  const a5 = read('js/app-05-ui.js');
  assert.match(a5, /function omranSetPreview\(frame, code\)\{ omranSandboxWrite\(frame, omranPreviewInject\(code\)\); \}/);
  assert.match(a5, /omranSandboxWrite\(previewFrame, tpl\.code\);/, 'معاينة القوالب');
  assert.match(read('js/app-06-checkout.js'), /omranSandboxWrite\(frame, html\);/, 'الإصلاح الذاتيّ');
  assert.match(read('js/app-14-tester.js'), /omranSandboxWrite\(f, html\);/, '«جرّبه لي»');
  assert.match(read('js/app-17-agent-tools.js'), /omranSandboxWrite\(frame, full\);/, 'تشغيل الوكيل');
  assert.match(read('js/edu.js'), /omranSandboxWrite\(fr,html\)/, 'مختبر التعليم');
  /* ما بقي srcdoc لا يحمل سكربت مستخدم: صورة، نصّ مهرَّب، تفريغ، مصغّرات بلا سكربتات، طباعة PDF */
  const left = [];
  for (const f of fs.readdirSync(path.join(root, 'js')).filter((n) => /^app-\d\d-.+\.js$|^edu\.js$/.test(n))) {
    for (const m of read('js/' + f).matchAll(/\b([\w.]+)\.srcdoc\s*=\s*([^;\n]+)/g)) left.push(f + ': ' + m[1] + ' = ' + m[2].slice(0, 40));
  }
  const ok = /^''$|^'<html><body style="margin:0|^String\(p\.code \|\| ''\)\.replace\(\/<script|^doc$|^html$/;
  for (const l of left) assert.ok(ok.test(l.split(' = ').slice(1).join(' = ')), 'srcdoc جديد بكود مستخدم؟ ' + l);
  assert.ok(left.length <= 9, 'مواضع srcdoc الباقية: ' + left.join(' / '));
  assert.ok(!/frame\.srcdoc = pInject/.test(read('p.html')), 'p.html');
});

async function chromium() {
  for (const m of ['playwright', 'playwright-core']) {
    try {
      const mod = require(m); const c = mod.chromium;
      for (const exe of [undefined, '/opt/pw-browsers/chromium']) { try { return await c.launch(exe ? { executablePath: exe } : {}); } catch (e) { /* التالي */ } }
    } catch (e) { /* غير مثبّت */ }
  }
  return null;
}

test('٥. Chromium بترويسات vercel.json: مشروع مشترك في p.html يعمل (سكربت، eval، تخزين بديل) وهو معزول، وsrcdoc تحت سياسة التطبيق يُمنع من CDN خارج القائمة', async (t) => {
  const browser = await chromium();
  if (!browser) { t.skip('Chromium غير متاح هنا'); return; }
  const CODE = '<!doctype html><html><head><title>x</title></head><body><p id="r">…</p><script>localStorage.setItem("k","v");'
    + 'var r=[eval("6*7"),localStorage.getItem("k"),self.origin];try{parent.document.title;r.push("open")}catch(e){r.push("blocked")}'
    + 'window.onload=function(){document.getElementById("r").textContent=r.join("|")}</script></body></html>';
  const srv = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    if (p === '/api/share') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ title: 't', username: 'u', createdAt: 0, code: CODE })); return; }
    const f = path.join(root, p);
    if (!/\.(html|js|css)$/.test(p) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    const hd = { 'Content-Type': p.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript' };
    const c = cspFor(p).map((v) => v.replace(/;?\s*upgrade-insecure-requests/, ''));
    if (c.length) hd['Content-Security-Policy'] = c;
    res.writeHead(200, hd); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  try {
    const page = await browser.newPage();
    await page.goto(base + '/p.html?id=abc');
    const fr = await (await page.waitForSelector('#frame[src="/sandbox.html"]')).contentFrame();
    await fr.waitForFunction(() => document.getElementById('r') && document.getElementById('r').textContent.includes('|'));
    assert.equal(await fr.evaluate(() => document.getElementById('r').textContent), '42|v|null|blocked');
    // وثيقة المعاينة وحدها خارج إطار: أصلها null بترويسة sandbox
    const lone = await browser.newPage();
    await lone.goto(base + '/sandbox.html');
    assert.equal(await lone.evaluate(() => self.origin), 'null');
    // المقارنة: srcdoc (الطريق القديم) يرث سياسة التطبيق — سكربت من CDN خارج القائمة يُمنع؛ وفي وثيقة المعاينة لا يُمنع
    const probe = '<script>addEventListener("securitypolicyviolation",function(e){parent.postMessage({v:e.violatedDirective},"*")});<\/script><script src="https://cdn.example.org/x.js"><\/script>';
    const r = await page.evaluate((html) => new Promise((ok) => {
      const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts');
      addEventListener('message', (e) => { if (e.data && e.data.v) ok(e.data.v); });
      setTimeout(() => ok('none'), 3000);
      f.srcdoc = html; document.body.appendChild(f);
    }), probe);
    assert.match(r, /^script-src/, 'srcdoc يرث سياسة التطبيق — لهذا انتقلت المعاينات');
  } finally { await browser.close(); srv.close(); }
});
