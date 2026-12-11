/* مسبار مؤقّت (فرع مسبار فقط — لا يُدمج): تشغيل روابط MBC في Chrome حقيقيّ بالمشغّل المدمج وبـhls.js. */
import { writeFile, readFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
const out = { probeAt: new Date().toISOString(), node: process.version, manifests: {}, play: [], errors: [] };
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const ORIGIN = 'https://omran-ai-builder.vercel.app';
const tvs = JSON.parse(await readFile('tv-streams.json', 'utf8'));
const bh = tvs.byHandle || {};
const targets = [];
for (const [h, v] of Object.entries(bh)) if (/mbc/i.test(h)) targets.push({ h, u: (Array.isArray(v) ? v : [v])[0] });
for (const [h, i] of [['AlArabiya', 0], ['AlArabiya', 2], ['skynewsarabia', 0], ['sharjahtv', 0], ['cnbcarabia', 0], ['asharqnews', 0], ['aljazeera', 0], ['spacetoon', 0]]) {
  const v = bh[h]; if (v && v[i]) targets.push({ h: h + '#' + i, u: v[i], ctl: true });
}
const get = async (u, text) => {
  const r = await fetch(u, { headers: { 'User-Agent': UA, Origin: ORIGIN, Referer: ORIGIN + '/' }, redirect: 'follow', signal: AbortSignal.timeout(12000) });
  const hd = {}; for (const k of ['access-control-allow-origin', 'content-type', 'server', 'via', 'x-cache', 'cache-control', 'content-length']) { const x = r.headers.get(k); if (x) hd[k] = x; }
  const o = { code: r.status, url: r.url, hd };
  if (text) o.text = await r.text(); else { const b = Buffer.from(await r.arrayBuffer()); o.bytes = b.length; o.head = b.subarray(0, 16).toString('hex'); }
  return o;
};
for (const t of []) {
  const m = { h: t.h };
  try {
    const a = await get(t.u, true);
    m.code = a.code; m.hd = a.hd; m.master = a.text.slice(0, 2500);
    const lines = a.text.split(/\r?\n/);
    const vars = [];
    for (let i = 0; i < lines.length; i++) if (lines[i].startsWith('#EXT-X-STREAM-INF')) { let j = i + 1; while (j < lines.length && (!lines[j].trim() || lines[j].startsWith('#'))) j++; if (lines[j]) vars.push(new URL(lines[j].trim(), a.url).href); }
    m.variants = vars.length;
    const mu = vars[0] || a.url;
    const b = vars[0] ? await get(mu, true) : a;
    m.vcode = b.code; m.vhd = b.hd; m.media = b.text.slice(0, 1200); m.mediaTail = b.text.slice(-500);
    const ml = b.text.split(/\r?\n/);
    const map = (b.text.match(/#EXT-X-MAP:URI="([^"]+)"/) || [])[1];
    if (map) { const x = await get(new URL(map, b.url).href, false); m.map = { code: x.code, hd: x.hd, bytes: x.bytes, head: x.head }; }
    let seg = null; for (let i = 0; i < ml.length; i++) if (ml[i].startsWith('#EXTINF')) { let j = i + 1; while (j < ml.length && (!ml[j].trim() || ml[j].startsWith('#'))) j++; seg = ml[j] && ml[j].trim(); }
    if (seg) { const x = await get(new URL(seg, b.url).href, false); m.seg = { name: seg.slice(0, 120), code: x.code, hd: x.hd, bytes: x.bytes, head: x.head }; }
  } catch (e) { m.err = String((e && e.cause && e.cause.code) || (e && e.message) || e).slice(0, 200); }
  out.manifests[t.u] = m;
}
out.matrix = [];
const combos = { none: {}, ua: { 'User-Agent': UA }, uaOrigin: { 'User-Agent': UA, Origin: ORIGIN }, uaReferer: { 'User-Agent': UA, Referer: ORIGIN + '/' }, uaOriginReferer: { 'User-Agent': UA, Origin: ORIGIN, Referer: ORIGIN + '/' },
  browserLike: { 'User-Agent': UA, Origin: ORIGIN, Referer: ORIGIN + '/', 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'cors', 'Sec-Fetch-Dest': 'empty', Accept: '*/*', 'Accept-Language': 'en-US,en;q=0.9' },
  browserNoRef: { 'User-Agent': UA, Origin: ORIGIN, 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'cors', 'Sec-Fetch-Dest': 'empty', Accept: '*/*', 'Accept-Language': 'en-US,en;q=0.9' } };
for (const t of []) for (const round of [1, 2]) for (const [name, headers] of Object.entries(combos)) {
  try { const r = await fetch(t.u, { headers, redirect: 'follow', signal: AbortSignal.timeout(12000) }); const body = await r.text(); out.matrix.push([t.h, round, name, r.status, body.includes('#EXTM3U'), r.headers.get('access-control-allow-origin'), body.slice(0, 60).replace(/\s+/g, ' ')]); }
  catch (e) { out.matrix.push([t.h, round, name, 'err', String((e && e.cause && e.cause.code) || e).slice(0, 80)]); }
}
await writeFile('tv-status.json', JSON.stringify(out) + '\n');
try {
  execSync('npm i --no-save --no-audit --no-fund --prefix /tmp/pw playwright-core', { stdio: 'inherit' });
  const { chromium } = await import('/tmp/pw/node_modules/playwright-core/index.mjs');
  const hlsLib = await readFile('js/vendor/hls.min.js', 'utf8');
  const browser = await chromium.launch({ ...(process.env.PROBE_EXE ? { executablePath: process.env.PROBE_EXE } : { channel: 'chrome' }), headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  out.chrome = browser.version();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const cons = [];
  page.on('console', (m) => { if (cons.length < 400) cons.push(m.type() + ': ' + m.text().slice(0, 300)); });
  page.on('pageerror', (e) => cons.push('pageerror: ' + String(e).slice(0, 300)));
  await page.route(ORIGIN + '/__probe.html', (r) => r.fulfill({ status: 200, contentType: 'text/html', headers: { 'Referrer-Policy': 'strict-origin-when-cross-origin' }, body: '<!doctype html><meta charset=utf-8><body><script src="/js/vendor/hls.min.js"></script></body>' }));
  await page.route(ORIGIN + '/__probe2.html', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><meta name="referrer" content="no-referrer"><body><script src="/js/vendor/hls.min.js"></script></body>' }));
  await page.route(ORIGIN + '/js/vendor/hls.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: hlsLib }));
  await page.goto(ORIGIN + '/__probe.html');
  out.env = await page.evaluate(() => { const v = document.createElement('video'); return { ua: navigator.userAgent, vendor: navigator.vendor, m3u: v.canPlayType('application/vnd.apple.mpegurl'), h264: v.canPlayType('video/mp4; codecs="avc1.42E01E,mp4a.40.2"'), hevc: v.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"'), ac3: v.canPlayType('audio/mp4; codecs="ac-3"'), mse: !!window.MediaSource, hls: window.Hls && window.Hls.version, hlsOk: !!(window.Hls && window.Hls.isSupported()) }; });
  const run = (url, mode) => page.evaluate(({ url, mode }) => new Promise((done) => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.style.width = '320px'; document.body.appendChild(v);
    const r = { mode, ev: [], hlsErr: [], t0: Date.now() };
    let hls = null, fin = false;
    const end = (why) => { if (fin) return; fin = true; r.why = why; r.ms = Date.now() - r.t0; r.ct = v.currentTime; r.w = v.videoWidth; r.hgt = v.videoHeight; r.rs = v.readyState; r.ns = v.networkState;
      r.verr = v.error ? { code: v.error.code, msg: String(v.error.message || '').slice(0, 200) } : null;
      try { if (hls) hls.destroy(); } catch (e) { r.ev.push('destroy-throw'); }
      try { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } catch (e) { r.ev.push('cleanup-throw'); }
      done(r); };
    for (const n of ['loadedmetadata', 'canplay', 'playing', 'waiting', 'stalled', 'error', 'ended', 'emptied']) v.addEventListener(n, () => { if (r.ev.length < 30) r.ev.push(n + '@' + (Date.now() - r.t0)); if (n === 'error' && mode === 'native') setTimeout(() => end('video-error'), 200); });
    const tick = setInterval(() => { if (v.currentTime > 2.5) { clearInterval(tick); end('played'); } }, 250);
    setTimeout(() => { clearInterval(tick); end('timeout'); }, 25000);
    if (mode === 'native') { v.preload = 'auto'; v.src = url; v.play().catch((e) => { r.playRej = String(e && e.name) + ': ' + String(e && e.message).slice(0, 160); }); return; }
    hls = new window.Hls({ enableWorker: true, lowLatencyMode: false, maxBufferLength: 30, maxMaxBufferLength: 60, backBufferLength: 30, liveSyncDurationCount: 4, liveMaxLatencyDurationCount: 15, manifestLoadingTimeOut: 12000, manifestLoadingMaxRetry: 4, levelLoadingTimeOut: 12000, levelLoadingMaxRetry: 4, fragLoadingTimeOut: 20000, fragLoadingMaxRetry: 6 });
    let rec = 0;
    hls.on(window.Hls.Events.ERROR, (e, d) => { if (r.hlsErr.length < 12) r.hlsErr.push([d.type, d.details, !!d.fatal, d.response && d.response.code, String((d.error && d.error.message) || d.reason || '').slice(0, 140)]);
      if (!d.fatal) return; if (d.type === window.Hls.ErrorTypes.NETWORK_ERROR && rec < 4) { rec++; hls.startLoad(); return; } if (d.type === window.Hls.ErrorTypes.MEDIA_ERROR && rec < 4) { rec++; hls.recoverMediaError(); return; } end('hls-fatal'); });
    hls.on(window.Hls.Events.MEDIA_ATTACHED, () => hls.loadSource(url));
    hls.on(window.Hls.Events.MANIFEST_PARSED, (e, d) => { r.levels = (d.levels || []).slice(0, 8).map((l) => [l.width, l.height, l.videoCodec, l.audioCodec, l.bitrate]); r.audioTracks = (d.audioTracks || []).length; v.play().catch((x) => { r.playRej = String(x && x.name) + ': ' + String(x && x.message).slice(0, 160); }); });
    hls.attachMedia(v);
  }), { url, mode });
  const U = (h) => targets.find((x) => x.h === h).u;
  const setRef = (pol, how) => page.evaluate(({ pol, how }) => {
    let m = document.getElementById('tvRefMeta');
    if (how === 'attr' && m) { m.setAttribute('content', pol); return 'attr'; }
    if (m) m.remove();
    m = document.createElement('meta'); m.id = 'tvRefMeta'; m.name = 'referrer'; m.content = pol; document.head.appendChild(m); return 'new';
  }, { pol, how });
  const step = async (label, h, mode) => { const c0 = cons.length; let r; try { r = await run(U(h), mode); } catch (e) { r = { mode, why: 'eval-throw', msg: String(e).slice(0, 200) }; }
    r.h = h; r.label = label; r.cons = cons.slice(c0, c0 + 4); out.play.push(r); console.log(label, h, mode, r.why, r.ct); await writeFile('tv-status.json', JSON.stringify(out) + '\n'); };
  await page.goto(ORIGIN + '/__probe.html');
  await step('1-default', 'mbc1', 'hls'); await step('1-default', 'mbc1', 'native');
  await setRef('no-referrer', 'new');
  await step('2-meta-noref', 'mbc1', 'hls'); await step('2-meta-noref', 'mbc1', 'native'); await step('2-meta-noref', 'mbc5', 'hls'); await step('2-meta-noref', 'AlArabiya#0', 'hls'); await step('2-meta-noref', 'asharqnews#0', 'hls'); await step('2-meta-noref', 'aljazeera#0', 'hls');
  await setRef('strict-origin-when-cross-origin', 'new');
  await step('3-restored-new', 'mbc1', 'hls'); await step('3-restored-new', 'AlArabiya#0', 'hls');
  await setRef('no-referrer', 'attr');
  await step('4-attr-noref', 'mbc1', 'hls'); await step('4-attr-noref', 'mbc1', 'native');
  await setRef('strict-origin-when-cross-origin', 'attr');
  await step('5-attr-restored', 'mbc1', 'hls');
  await page.evaluate(() => { const m = document.getElementById('tvRefMeta'); if (m) m.remove(); });
  await step('6-removed', 'mbc1', 'hls');
  await browser.close();
} catch (e) { out.errors.push(String((e && e.stack) || e).slice(0, 1500)); }
await writeFile('tv-status.json', JSON.stringify(out) + '\n');
console.log('done', out.play.length, out.errors);
