/* مسبار مؤقّت (فرع مسبار فقط — لا يُدمج): التطبيق نفسه في Chrome حقيقيّ — ضغطة على بطاقة MBC وقياس التشغيل. */
import { writeFile, readFile } from 'node:fs/promises';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execSync } from 'node:child_process';
const ROOT = process.cwd();
const out = { e2eAt: new Date().toISOString(), runs: [], errors: [] };
const statusText = await readFile('tv-status.json', 'utf8');
const status = JSON.parse(statusText);
out.statusCheckedAt = status.checkedAt; out.counts = status.counts;
out.norefHosts = {}; for (const [u, v] of Object.entries(status.streams || {})) if (v && v.noref) { const h = u.split('/')[2]; out.norefHosts[h] = (out.norefHosts[h] || 0) + 1; }
const save = () => writeFile('tv-status.json', JSON.stringify(out) + '\n');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let stripFlags = false;
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  if (p.startsWith('/api/')) { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{}'); return; }
  if (p === '/tv-status.json') {
    const d = JSON.parse(statusText);
    if (stripFlags) for (const v of Object.values(d.streams || {})) if (v) delete v.noref;
    res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)); return;
  }
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
try {
  execSync('npm i --no-save --no-audit --no-fund --prefix /tmp/pw playwright-core', { stdio: 'inherit' });
  const { chromium } = await import('/tmp/pw/node_modules/playwright-core/index.mjs');
  const browser = await chromium.launch({ ...(process.env.PROBE_EXE ? { executablePath: process.env.PROBE_EXE } : { channel: 'chrome' }), headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  out.chrome = browser.version();
  const scenario = async (label, strip, names) => {
    stripFlags = strip;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ar' });
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('omran_sess_v1', '1'); localStorage.setItem('aiapp_intro', '0'); localStorage.setItem('aiapp_privacy_ack', '1'); localStorage.setItem('aiapp_lang', 'ar'); localStorage.setItem('aiapp_username', 'omran'); localStorage.setItem('aiapp_auth_token', 'local'); } catch (e) { console.log('init-throw ' + e); }
    });
    const page = await ctx.newPage();
    const cons = [];
    page.on('console', (m) => { const t = m.text(); if (cons.length < 60 && /tv:|403|Failed to load|hls/i.test(t)) cons.push(m.type() + ': ' + t.slice(0, 220)); });
    page.on('pageerror', (e) => cons.push('pageerror: ' + String(e).slice(0, 220)));
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    await page.evaluate(() => { ['omranIntro', 'privacyConsent'].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); }); });
    await page.evaluate(() => window.omranTv.open());
    await page.waitForTimeout(3500);
    for (const name of names) {
      const r = { label, name };
      try {
        r.click = await page.evaluate((nm) => {
          const sh = document.getElementById('omranTvShell');
          const chip = [...sh.querySelectorAll('button')].find((b) => /^\S*\s*MBC$/.test(b.textContent.trim()) && !b.closest('#tvGrid'));
          if (nm.startsWith('MBC') && chip) chip.click();
          if (!nm.startsWith('MBC')) { const ae = [...sh.querySelectorAll('button')].find((b) => b.textContent.includes('الإمارات') && !b.closest('#tvGrid')); if (ae) ae.click(); }
          const cards = [...sh.querySelectorAll('#tvGrid > button')];
          const names = cards.map((c) => c.children[1] ? c.children[1].textContent.trim() : c.textContent.trim());
          const i = names.indexOf(nm);
          if (i < 0) return { found: false, chip: !!chip, n: names.length, names: names.slice(0, 40) };
          cards[i].click();
          return { found: true, chip: !!chip, n: names.length, meta: (sh.querySelector('#tvMeta') || {}).textContent };
        }, name);
        if (r.click.found) {
          const t0 = Date.now(); let last = null;
          while (Date.now() - t0 < 32000) {
            last = await page.evaluate(() => { const sh = document.getElementById('omranTvShell'); const v = sh.querySelector('#tvVideo'); const m = document.getElementById('tvRefMeta'); const wrap = sh.querySelector('#tvPlayerWrap');
              return { ct: v.currentTime, w: v.videoWidth, h: v.videoHeight, paused: v.paused, src: (v.currentSrc || '').slice(0, 60), playerShown: wrap && wrap.style.display !== 'none', meta: m ? m.getAttribute('content') : null, metas: document.querySelectorAll('meta[name="referrer"]').length, err: v.error ? v.error.code + ' ' + v.error.message : null }; });
            if (last.ct > 3) break;
            if (!last.playerShown && Date.now() - t0 > 4000) break;
            await page.waitForTimeout(500);
          }
          r.ms = Date.now() - t0; r.playing = last;
          await page.evaluate(() => { const b = document.getElementById('omranTvShell').querySelector('#tvBack'); if (b) b.click(); });
          await page.waitForTimeout(700);
          r.after = await page.evaluate(() => { const m = document.getElementById('tvRefMeta'); const sh = document.getElementById('omranTvShell'); return { meta: m ? m.getAttribute('content') : null, metas: document.querySelectorAll('meta[name="referrer"]').length, shell: sh.style.display, browse: sh.querySelector('#tvBrowse').style.display }; });
          if (r.after.shell !== 'flex') { await page.evaluate(() => window.omranTv.open()); await page.waitForTimeout(1200); }
        }
      } catch (e) { r.throw = String(e).slice(0, 300); }
      r.cons = cons.splice(0, 6);
      out.runs.push(r); console.log(JSON.stringify(r).slice(0, 600)); await save();
    }
    await ctx.close();
  };
  await scenario('A-flags', false, (process.env.PROBE_NAMES || 'MBC 1|MBC 5|MBC دراما|MBC مصر|العربية|MBC 4').split('|'));
  await scenario('B-no-flags', true, ['MBC 1', 'العربية']);
  await browser.close();
} catch (e) { out.errors.push(String((e && e.stack) || e).slice(0, 1500)); }
srv.close();
await save();
console.log('done', out.runs.length, out.errors);
