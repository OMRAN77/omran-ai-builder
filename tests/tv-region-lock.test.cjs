'use strict';
/* v-tv-region-lock (المالك ١٢ ديسمبر: «قنوات الإمارات ودبي الرياضيه أبوظبي الرياضيه الي اريدها»): الفاحص على GitHub (أمريكا/أوروبا)
 * يحسب كلّ ٤٠٣ حجبًا جغرافيًّا (v-tv-geo) فتبقى البطاقة لمستخدمي المنطقة. فحص curl من جهاز المالك داخل الإمارات فصل الحالتين:
 * MBC 1 للمقارنة ٢٠٠، وروتانا (٨ قنوات) وLBC — وكلّها «محجوبة» عند الفاحص — ٢٠٠: حجب حقيقيّ يشتغل عندنا. أمّا أبوظبي الرياضيّة
 * ١ و٢ وياس، ودبي+ (دبي زمان، سما دبي)، والشارقة الرياضيّة ١ و٢، والكأس ١، والسعوديّة الرياضيّة ١، والفجيرة فـ٤٠٣ من الإمارات
 * أيضًا: قفل لا حجب، وبطاقتا الشارقة الرياضيّة والفجيرة كانتا ظاهرتين ولا تشتغلان. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const lib = () => import(path.join(root, 'scripts/tv-lib.mjs'));

/* ٤٠٣ من داخل الإمارات (فحص المالك ١٢ ديسمبر) */
const LOCKED_IN_UAE = [
  'https://admn-live-cdn-lb.starzplayarabia.com/out/v1/admn_tv_enc/abudhabi_sports_1/abudhabi_sports_1_hls_nd/index.m3u8',
  'https://admn-live-cdn-lb.starzplayarabia.com/out/v1/admn_tv_enc/abudhabi_sports_2/abudhabi_sports_2_hls_nd/index.m3u8',
  'https://admn-live-cdn-lb.starzplayarabia.com/out/v1/admn_tv_enc/yas_1/yas_1_hls_nd/index.m3u8',
  'https://dmi-live-a.akamaized.net/Content/Channel/dubaizaman/HLS/index.m3u8',
  'https://dmi-live-a.akamaized.net/Content/Channel/samadubai/HLS/master.m3u8',
  'https://svs.itworkscdn.net/smc4sportslive/smc4tv.smil/playlist.m3u8',
  'https://svs.itworkscdn.net/smc4sports2live/sports2.smil/playlist.m3u8',
  'https://liveeu-gcp.alkassdigital.net/alkass1-p/main.m3u8',
  'https://live.kwikmotion.com/ksasports1live/ksasports1.smil/playlist.m3u8',
  'https://live.kwikmotion.com/fujairahlive/fujairah.smil/playlist.m3u8',
];
/* ٤٠٣ عند الفاحص و٢٠٠ من داخل الإمارات — حجب جغرافيّ حقيقيّ يبقى معروضًا */
const OPEN_IN_UAE = ['khaleejiya', 'drama', 'cinema', 'classical', 'comedy', 'music', 'clip', 'cinemamasr', 'lbc']
  .map((n) => 'https://rotana.hibridcdn.net/rotananet/' + n + '_net-7Y83PP5adWixDF93/playlist.m3u8');

test('١. ٤٠٣ على مضيف ثبت قفله من داخل الإمارات ليس حجبًا جغرافيًّا — وروتانا (٢٠٠ من الإمارات) تبقى حجبًا', async () => {
  const { isGeoBlock } = await lib();
  LOCKED_IN_UAE.forEach((u) => {
    assert.equal(isGeoBlock(u, 403), false, 'مقفول: ' + u);
    assert.equal(isGeoBlock(u, 451), false, 'مقفول: ' + u);
  });
  OPEN_IN_UAE.forEach((u) => {
    assert.equal(isGeoBlock(u, 403), true, 'حجب جغرافيّ: ' + u);
    assert.equal(isGeoBlock(u, 451), true);
    assert.equal(isGeoBlock(u, 404), false, '٤٠٤ ميت لا حجب');
    assert.equal(isGeoBlock(u, 200), false);
  });
  /* مضيفات أخرى على الخادمين نفسيهما تشتغل اليوم (تلفزيون الشارقة، الشارقة ٢، الوسطى، كلباء…) — القاعدة لا تمسّها */
  ['https://svs.itworkscdn.net/smc1live/smc1tv.smil/playlist.m3u8', 'https://live.kwikmotion.com/sharjahtvlive/shtv.smil/playlist.m3u8']
    .forEach((u) => assert.equal(isGeoBlock(u, 403), true, u));
});

test('٢. الفاحص يقرّر الحجب بـisGeoBlock ويعلّم المقفول lock للتشخيص — لا قاعدة ٤٠٣ الخامّ', () => {
  const s = read('scripts/tv-check.mjs');
  assert.ok(s.includes("import { isGeoBlock, REGION_LOCKED_RE } from './tv-lib.mjs';"));
  assert.ok(s.includes('if (!st.ok && isGeoBlock(u, r.status)) st.geo = true;'));
  assert.ok(s.includes('else if (!st.ok && REGION_LOCKED_RE.test(u)) st.lock = true;'));
  assert.ok(!/st\.geo = true/.test(s.replace('if (!st.ok && isGeoBlock(u, r.status)) st.geo = true;', '')), 'لا طريق آخر لـgeo');
  /* قائمة الرياضة لا تكتب إلّا ok أو geo — المقفول (ok:false بلا geo) يسقط منها */
  assert.ok(s.includes('e.m.filter((u) => streamsStatus[u] && (streamsStatus[u].ok || streamsStatus[u].geo))'));
  /* والعميل: ok:false بلا geo = رابط ميت مؤكَّد */
  assert.ok(read('js/app-25-tv.js').includes("if(ss[u].ok === false) return false;   // رابط ميت مؤكد"));
});

test('٣. الدليل بلا رابط مقفول: الشارقة الرياضيّة والفجيرة خرجتا — والمقفول في قائمة الرياضة الطازجة يسقط منها', async () => {
  const { REGION_LOCKED_RE, isGeoBlock } = await lib();
  const tvs = JSON.parse(read('tv-streams.json'));
  assert.ok(!tvs.byHandle.sharjahSports && !tvs.byHandle.fujairahTV);
  const all = [];
  Object.values(tvs.byHandle).forEach((v) => all.push(...[].concat(v)));
  (tvs.sports || []).forEach((e) => all.push(...[].concat(e.m)));
  all.forEach((u) => assert.ok(!REGION_LOCKED_RE.test(u), 'رابط مقفول في الدليل: ' + u));
  /* tv-status.json يكتبه الفاحص اليوميّ على main — لا يُختبر هنا (بيانات لا كود). نحاكي ما يكتبه الفاحص لرابط ٤٠٣:
     نفس سطرَي الحكم وفلتر قائمة الرياضة من tv-check.mjs، على «الشارقة الرياضيّة» من الفهرس العامّ وروتانا. */
  const chk = read('scripts/tv-check.mjs');
  const filt = chk.match(/e\.m\.filter\(\(u\) => (streamsStatus\[u\] && \(streamsStatus\[u\]\.ok \|\| streamsStatus\[u\]\.geo\))\)/);
  assert.ok(filt, 'فلتر قائمة الرياضة');
  const streamsStatus = {};
  const judge = (u) => {
    const st = { ok: false, cors: false };
    if (!st.ok && isGeoBlock(u, 403)) st.geo = true;
    else if (!st.ok && REGION_LOCKED_RE.test(u)) st.lock = true;
    streamsStatus[u] = st;
  };
  const shj = LOCKED_IN_UAE[5], rot = OPEN_IN_UAE[0];
  [shj, rot].forEach(judge);
  const keep = new Function('streamsStatus', 'u', 'return ' + filt[1] + ';');
  assert.deepEqual(streamsStatus[shj], { ok: false, cors: false, lock: true });
  assert.equal(!!keep(streamsStatus, shj), false, 'الشارقة الرياضيّة لا تُكتب في قائمة الرياضة');
  assert.equal(!!keep(streamsStatus, rot), true, 'روتانا المحجوبة جغرافيًّا تبقى');
});
