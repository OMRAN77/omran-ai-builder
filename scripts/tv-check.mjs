/* مسبار مؤقّت ٨ (فرع مسبار فقط — لا يُدمج): هل تقبل منصّتا دبي+ وستارزبلاي العرض داخل إطار (iframe) في صفحة أخرى؟
 * ترويسات X-Frame-Options/CSP frame-ancestors، ثمّ Chrome حقيقيّ: الصفحة وحدها وداخل إطار. لا رموز تُستخرج. */
import { writeFile } from 'node:fs/promises';
import http from 'node:http';
import { execSync } from 'node:child_process';
const PAGES = [
  'https://www.dubaiplus.net/', 'https://www.dubaiplus.net/web/epg', 'https://www.dubaiplus.net/web/epg?channel=702096936067',
  'https://starzplay.com/en/live', 'https://starzplay.com/en/live?category=live-tv', 'https://starzplay.com/en/admn',
  'https://www.starzplay.com/ar/live', 'https://www.adtv.ae/live', 'https://awaan.ae/live', 'https://www.admn.ae/',
];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const out = { probe: 'embed-8', at: new Date().toISOString(), hdr: {}, chrome: {}, errors: [] };
const save = () => writeFile('tv-status.json', JSON.stringify(out) + '\n');
for (const u of PAGES) {
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
    const body = await r.text();
    const csp = r.headers.get('content-security-policy') || '';
    const fa = (csp.match(/frame-ancestors[^;]*/i) || [''])[0];
    out.hdr[u] = { s: r.status, final: r.url, xfo: r.headers.get('x-frame-options'), frameAncestors: fa.slice(0, 200), server: r.headers.get('server'),
      title: (body.match(/<title[^>]*>([^<]*)/i) || [, ''])[1].trim().slice(0, 120), len: body.length,
      hints: ['login', 'sign in', 'subscribe', 'embed', 'geo', 'not available', 'm3u8', 'mpd', 'drm', 'widevine'].filter((k) => body.toLowerCase().includes(k)) };
  } catch (e) { out.hdr[u] = { err: String((e && e.cause && e.cause.code) || (e && e.name) || e) }; }
}
await save();
const srv = http.createServer((req, res) => {
  const src = new URL(req.url, 'http://x').searchParams.get('src') || '';
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<!doctype html><body style="margin:0"><iframe id="f" src="' + src.replace(/"/g, '') + '" style="width:1200px;height:800px;border:0" allow="autoplay; encrypted-media; fullscreen"></iframe></body>');
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
try {
  execSync('npm i --no-save --no-audit --no-fund --prefix /tmp/pw playwright-core', { stdio: 'inherit' });
  const { chromium } = await import('/tmp/pw/node_modules/playwright-core/index.mjs');
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  out.chromeVersion = browser.version();
  for (const u of PAGES.filter((x) => out.hdr[x] && out.hdr[x].s && out.hdr[x].s < 400)) {
    const rec = { direct: {}, framed: {} };
    for (const mode of ['direct', 'framed']) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ar-AE', timezoneId: 'Asia/Dubai', userAgent: UA });
      const page = await ctx.newPage();
      const cons = []; const media = [];
      page.on('console', (m) => { const t = m.text(); if (cons.length < 25 && /frame|refused|ancestor|x-frame|geo|region|login|error/i.test(t)) cons.push(t.slice(0, 200)); });
      page.on('response', (r) => { const ru = r.url(); if (/\.(m3u8|mpd)(\?|$)/i.test(ru) && media.length < 15) media.push({ host: ru.split('/')[2], s: r.status(), kind: ru.includes('.mpd') ? 'dash' : 'hls', token: /[?&](hdnt[sl]|token|md5|expires|exp|sig)=/i.test(ru) }); });
      try {
        await page.goto(mode === 'direct' ? u : base + '/?src=' + encodeURIComponent(u), { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForTimeout(15000);
        const fr = page.frames().map((f) => f.url()).slice(0, 6);
        let text = '';
        const target = mode === 'direct' ? page.mainFrame() : page.frames().find((f) => f !== page.mainFrame() && /^https:/.test(f.url()));
        if (target) {
          try { text = (await target.evaluate(() => document.body ? document.body.innerText : '')).replace(/\s+/g, ' ').slice(0, 600); } catch (e) { text = 'eval-err ' + String(e).slice(0, 80); }
        }
        const vids = target ? await target.evaluate(() => [...document.querySelectorAll('video')].map((v) => ({ t: v.currentTime, p: !v.paused, w: v.videoWidth }))).catch(() => 'x') : 'no-target';
        Object.assign(rec[mode], { frames: fr, blocked: mode === 'framed' && !target, text, vids, media, cons });
        const shot = await page.screenshot({ type: 'jpeg', quality: 35, clip: { x: 0, y: 0, width: 1200, height: 800 } });
        rec[mode].shotB64 = shot.toString('base64');
      } catch (e) { rec[mode].err = String(e).slice(0, 200); }
      await ctx.close();
    }
    out.chrome[u] = rec;
    await save();
  }
  await browser.close();
} catch (e) { out.errors.push(String(e).slice(0, 300)); }
srv.close();
await save();
