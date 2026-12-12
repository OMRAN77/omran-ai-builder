/* فاحص قنوات التلفزيون — يشتغل على GitHub Actions يوميًّا.
 * v-tv-no-youtube (المالك ٢٣ سبتمبر: «مااريد شي اسمه يوتيوب — اريد شغل مباشر»): التطبيق يشغّل البثّ المباشر
 * داخله فقط (HLS)، فحُذف قسم يوتيوب كاملًا (حلّ المعرّفات والبحث وكشف «الحيّ» — ميّت منذ ٤ سبتمبر ويأكل
 * ~١٠ دقائق). الباقي: فحص روابط البثّ عميقًا، قائمة الرياضة الطازجة، وجدول المباريات ← tv-status.json.
 */
import { writeFile, readFile } from 'node:fs/promises';
import { buildSports, parseEspn, windowMatches, ymd, MATCH_LEAGUES, MATCH_DAYS } from './tv-lib.mjs';
import { browserGet } from './tv-lib.mjs'; // v-tv-noref: الطلب كما يرسله المتصفّح (مع Referer)، وبلا Referer إن رُفض
import { isGeoBlock, REGION_LOCKED_RE } from './tv-lib.mjs'; // v-tv-region-lock: ٤٠٣ من داخل الإمارات = قفل لا حجب

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
};

/* v-tv-hls-check (شكوى المالك: «أكثر القنوات ما تشتغل يحوّل على جوجل»):
 * روابط البث المباشر تُفحص من هنا — وصولًا (#EXTM3U) وCORS للمتصفح: مشغّل
 * المتصفح (hls.js) يحتاج Access-Control-Allow-Origin، وأغلب روابط الفهرس
 * تعمل في تطبيقات التلفزيون لا المتصفح. العميل يعتمد النتيجة: cors:false
 * تُتجاهل على غير سفاري، وok:false تُتجاهل كليًا. */
/* v-tv-deep (المالك ٢٣ سبتمبر: «أكثر القنوات الرياضيّة ما تشتغل»): تشخيص فقط — لا يغيّر ok/cors/geo
 * ولا ما يعرضه العميل. الفهرس قد يمرّ والتشغيل يفشل: نتبع الرابط إلى قائمة الجودة ثمّ أوّل مقطع
 * فيديو (ومفتاح التشفير إن وُجد) ونسجّل CORS في كلّ خطوة، والسبب الأوّل للفشل في deep.why. */
function corsOk(r) {
  const a = r.headers.get('access-control-allow-origin') || '';
  return a === '*' || a.includes('omran-ai-builder.vercel.app');
}
function nextUri(text, base, tag) {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith(tag)) continue;
    for (let j = i + 1; j < lines.length; j++) {
      const l = lines[j].trim();
      if (!l || l.startsWith('#')) continue;
      try { return new URL(l, base).href; } catch { return null; }
    }
  }
  return null;
}
async function hop(url, wantText, ref) {
  const r = await browserGet(fetch, url, ref, HEADERS['User-Agent']);
  const out = { code: r.status, cors: corsOk(r), url: r.url || url, text: '' };
  if (wantText && r.ok) out.text = await r.text();
  else { try { await r.body?.cancel(); } catch { /* الجسم لا يلزم */ } }
  return out;
}
const ok2xx = (c) => c >= 200 && c < 300;
async function deepProbe(text, base, ref) {
  const d = { why: '' };
  try {
    let media = text, mediaUrl = base;
    if (text.includes('#EXT-X-STREAM-INF')) {
      const vu = nextUri(text, base, '#EXT-X-STREAM-INF');
      if (!vu) { d.why = 'no-variant'; return d; }
      const v = await hop(vu, true, ref);
      d.variant = v.code; d.variantCors = v.cors;
      if (!ok2xx(v.code) || !v.text.includes('#EXTM3U')) { d.why = 'variant-dead'; return d; }
      if (!v.cors) { d.why = 'variant-nocors'; return d; }
      media = v.text; mediaUrl = v.url;
    }
    if (/#EXT-X-KEY:[^\n]*METHOD=(SAMPLE-AES|ISO-23001-7)/i.test(media) || /KEYFORMAT="(com\.widevine|com\.microsoft|com\.apple)/i.test(media)) { d.why = 'drm'; return d; }
    if (media.includes('#EXT-X-ENDLIST')) d.ended = true;
    const km = media.match(/#EXT-X-KEY:[^\n]*METHOD=AES-128[^\n]*URI="([^"]+)"/i);
    if (km) {
      const k = await hop(new URL(km[1], mediaUrl).href, false, ref);
      d.key = k.code; d.keyCors = k.cors;
      if (!ok2xx(k.code)) { d.why = 'key-dead'; return d; }
      if (!k.cors) { d.why = 'key-nocors'; return d; }
    }
    const su = nextUri(media, mediaUrl, '#EXTINF');
    if (!su) { d.why = 'no-segments'; return d; }
    const s = await hop(su, false, ref);
    d.seg = s.code; d.segCors = s.cors;
    if (!ok2xx(s.code)) { d.why = 'seg-dead'; return d; }
    if (!s.cors) { d.why = 'seg-nocors'; return d; }
    d.why = d.ended ? 'ended' : 'ok';
  } catch { d.why = d.why || 'timeout'; }
  return d;
}
const deepCounts = {};
let freshSports = [];

const streamsStatus = {};
let mOk = 0, mCors = 0, mNoRef = 0;
try {
  const tvs = JSON.parse(await readFile('tv-streams.json', 'utf8'));
  const urls = new Set();
  Object.values(tvs.byHandle || {}).forEach((v) => (Array.isArray(v) ? v : [v]).forEach((u) => urls.add(u)));
  (tvs.sports || []).forEach((s) => (Array.isArray(s.m) ? s.m : [s.m]).forEach((u) => urls.add(u)));
  /* v-tv-sports-fresh: قائمة الرياضة الطازجة من الفهرس العامّ — روابطها تُفحص مع البقيّة. */
  try {
    const api = async (f) => (await fetch('https://iptv-org.github.io/api/' + f, { signal: AbortSignal.timeout(60000) })).json();
    const [chs, sts, blk] = await Promise.all([api('channels.json'), api('streams.json'), api('blocklist.json')]);
    freshSports = buildSports(chs, sts, blk);
    freshSports.forEach((e) => e.m.forEach((u) => urls.add(u)));
    console.log('قائمة رياضة طازجة: ' + freshSports.length + ' قناة من الفهرس');
  } catch (e) { console.log('قائمة الرياضة الطازجة تخطّت: ' + (e && e.message)); }
  const all = [...urls];
  console.log('\nفحص ' + all.length + ' رابط بث مباشر...');
  const CONC = 12;
  let idx = 0;
  async function worker() {
    while (idx < all.length) {
      const u = all[idx++];
      const st = { ok: false, cors: false };
      try {
        const ref = { noref: false };
        const r = await browserGet(fetch, u, ref, HEADERS['User-Agent']);
        st.code = r.status;
        if (r.ok) {
          const body = await r.text();
          const head = body.slice(0, 4000);
          st.ok = head.includes('#EXTM3U');
          const acao = r.headers.get('access-control-allow-origin') || '';
          st.cors = acao === '*' || acao.includes('omran-ai-builder.vercel.app');
          if (st.ok) {
            st.deep = await deepProbe(body, r.url || u, ref);
            if (ref.noref) { st.noref = true; mNoRef++; } // v-tv-noref: يشتغل بلا Referer وحده — العميل يشغّله كذلك
            deepCounts[st.deep.why] = (deepCounts[st.deep.why] || 0) + 1;
          }
        }
        /* v-tv-geo: 403/451 من أمريكا ≠ رابط ميت — قنوات المنطقة (روتانا، LBC…) تمنع خارجها وتعمل عند مستخدمينا،
         * تُعلَّم geo ولا تُخفى. v-tv-region-lock: إلّا مضيفًا ثبت ٤٠٣ عليه من داخل الإمارات (الكأس، الشارقة الرياضيّة…). */
        if (!st.ok && isGeoBlock(u, r.status)) st.geo = true;
        else if (!st.ok && REGION_LOCKED_RE.test(u)) st.lock = true; // v-tv-region-lock: للتشخيص — العميل يعامله ok:false
      } catch (e) {
        /* رابط ميت/بطيء — يبقى ok:false. v-tv-fta: نوع الفشل للتشخيص فقط (ENOTFOUND = مضيف أُزيل، TimeoutError = لا ردّ
         * — قد يكون حجبًا شبكيًّا خارج المنطقة)؛ العميل لا يقرؤه. */
        st.err = String((e && e.cause && e.cause.code) || (e && e.name) || 'err').slice(0, 40);
      }
      if (st.ok) mOk++;
      if (st.ok && st.cors) mCors++;
      streamsStatus[u] = st;
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  console.log('روابط شغالة: ' + mOk + ' — منها صالحة للمتصفح (CORS): ' + mCors);
  console.log('منها ترفض عنوان الصفحة (Referer) وتشتغل بدونه: ' + mNoRef);
  console.log('الفحص العميق (حتّى أوّل مقطع فيديو): ' + JSON.stringify(deepCounts));
} catch (e) { console.log('فحص الروابط تخطى: ' + (e && e.message)); }

/* v-tv-sports-fresh: لا يُكتب إلّا رابط وصل فهرسه (أو محجوب جغرافيًّا) — العميل يحسم الباقي بـdeep. */
const sportsOut = freshSports
  .map((e) => ({ n: e.n, c: e.c, m: e.m.filter((u) => streamsStatus[u] && (streamsStatus[u].ok || streamsStatus[u].geo)) }))
  .filter((e) => e.m.length);

/* v-tv-matches: جدول المباريات من لوحة ESPN العامّة — الجولة الحاليّة لكلّ دوري (بلا تاريخ)
 * والأيّام الأربعة عشر القادمة يومًا يومًا. لقطة يوميّة، لا نتائج حيّة. (تجربة ٢٣ سبتمبر: «الجولة الحاليّة» = الجولة
 * المنتهية للتوّ، واليوم والغد فارغان منتصف الأسبوع — فالجدول يحتاج كلّ يوم من الأسبوع القادم.) */
let matches = [];
try {
  const now = Date.now();
  const days = [''].concat(Array.from({ length: MATCH_DAYS }, (_, i) => ymd(now + i * 864e5)));
  const got = [];
  for (const lg of MATCH_LEAGUES) {
    for (const d of days) {
      try {
        const r = await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/' + lg + '/scoreboard' + (d ? '?dates=' + d : ''), { signal: AbortSignal.timeout(15000) });
        if (!r.ok) { console.log('مباريات ' + lg + ' ' + d + ': ' + r.status); continue; }
        const j = await r.json();
        const got1 = parseEspn(j, lg);
        const evs = (j && j.events) || [];
        const span = got1.length ? ' (' + got1[0].t.slice(0, 10) + ' … ' + got1[got1.length - 1].t.slice(0, 10) + ')' : '';
        if (evs.length || !d) console.log('مباريات ' + lg + ' ' + (d || 'الجولة الحاليّة') + ': ' + evs.length + ' حدث ← ' + got1.length + ' مقروءة' + span);
        if (evs.length && !got1.length) console.log('  عيّنة: ' + JSON.stringify(evs[0]).slice(0, 700));
        got.push(...got1);
      } catch (e) { console.log('مباريات ' + lg + ' ' + d + ' تخطّت: ' + (e && e.message)); }
    }
  }
  matches = windowMatches(got, now);
  console.log('جدول المباريات: ' + matches.length + ' مباراة');
} catch (e) { console.log('جدول المباريات تخطّى: ' + (e && e.message)); }

const out = {
  checkedAt: new Date().toISOString(),
  counts: { streamsOk: mOk, streamsCors: mCors, streamsNoRef: mNoRef, streamsDeep: deepCounts, sportsFresh: sportsOut.length, matches: matches.length },
  streams: streamsStatus,
  sports: sportsOut,
  matches,
};
await writeFile('tv-status.json', JSON.stringify(out) + '\n');
console.log('\nالخلاصة: ' + mOk + ' رابط شغّال، ' + sportsOut.length + ' قناة رياضيّة، ' + matches.length + ' مباراة في الجدول.');
