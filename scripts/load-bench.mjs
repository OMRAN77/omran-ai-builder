#!/usr/bin/env node
// scripts/load-bench.mjs — قياس سرعة فتح التطبيق محلّيًّا كجوّال متوسّط (v-fast-boot).
//
//   node scripts/load-bench.mjs [--runs 3] [--cpu 4] [--net 4g|none] [--user omran]
//
// يخدم المستودع بضغط brotli (كما يفعل Vercel)، ويخنق المعالج ×4 والشبكة «4G سريع»، ويقيس لكلّ تشغيل:
// DOMContentLoaded، load، زمن تنفيذ السكربتات (ScriptDuration)، وبايتات JS المنقولة قبل load وبعدها.
// يطبع الوسيط JSON. لا مفاتيح ولا شبكة خارجيّة: /api/* يردّ {}.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const RUNS = Number(opt('runs', 3)) || 3;
const CPU = Number(opt('cpu', 4)) || 1;
const NET = String(opt('net', '4g'));
const USER = String(opt('user', 'omran'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const brCache = new Map();
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  if (p.startsWith('/api/')) { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{}'); return; }
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const type = TYPES[path.extname(f)] || 'application/octet-stream';
  if (/text|javascript|json|svg/.test(type)) {
    let body = brCache.get(f);
    if (!body) { body = zlib.brotliCompressSync(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }); brCache.set(f, body); }
    res.writeHead(200, { 'Content-Type': type, 'Content-Encoding': 'br' }); res.end(body); return;
  }
  res.writeHead(200, { 'Content-Type': type });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;

const req = createRequire(import.meta.url);
const { chromium } = req('playwright');
const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
const runs = [];
const errors = [];
try {
  for (let i = 0; i < RUNS; i++) {
    const ctx = await browser.newContext({ viewport: { width: 400, height: 860 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'ar' });
    await ctx.addInitScript((u) => {
      try { sessionStorage.setItem('omran_sess_v1', '1'); } catch (e) { /* بيئة القياس */ }
      try { localStorage.setItem('aiapp_intro', '0'); localStorage.setItem('aiapp_privacy_ack', '1'); localStorage.setItem('aiapp_lang', 'ar');
        if (u) { localStorage.setItem('aiapp_username', u); localStorage.setItem('aiapp_auth_token', 'local'); } } catch (e) { /* بيئة القياس */ }
    }, USER);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e && e.message || e).slice(0, 160)));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Performance.enable');
    if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await cdp.send('Network.enable');
    if (NET === '4g') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
    let loaded = false; const js = { before: 0, after: 0, files: {} };
    cdp.on('Network.loadingFinished', (e) => { const u = urls.get(e.requestId); if (u && /\.js(\?|$)/.test(u)) { js[loaded ? 'after' : 'before'] += e.encodedDataLength; js.files[u.replace(base, '').replace(/\?.*/, '')] = e.encodedDataLength; } });
    const urls = new Map();
    cdp.on('Network.requestWillBeSent', (e) => urls.set(e.requestId, e.request.url));
    await page.goto(base + '/', { waitUntil: 'load', timeout: 120000 });
    loaded = true;
    const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: fcp ? Math.round(fcp.startTime) : null }; });
    const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    await page.waitForTimeout(6000); // ما يُحمَّل بعد load (الحزمة المؤجّلة)
    const m2 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    runs.push({ ...nav, scriptMsAtLoad: Math.round(m1.ScriptDuration * 1000), scriptMsTotal: Math.round(m2.ScriptDuration * 1000), jsKbBeforeLoad: Math.round(js.before / 1024), jsKbAfterLoad: Math.round(js.after / 1024), files: js.files });
    await ctx.close();
  }
} finally { await browser.close(); srv.close(); }
const med = (k) => { const v = runs.map((r) => r[k]).filter((x) => x != null).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
const keys = ['fcp', 'dcl', 'load', 'scriptMsAtLoad', 'scriptMsTotal', 'jsKbBeforeLoad', 'jsKbAfterLoad'];
const out = { cpu: CPU, net: NET, runs: RUNS, median: Object.fromEntries(keys.map((k) => [k, med(k)])), topJs: Object.entries(runs[0].files).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([f, b]) => f + ' ' + Math.round(b / 1024) + 'KB'), pageErrors: [...new Set(errors)] };
console.log(JSON.stringify(out, null, 1));
