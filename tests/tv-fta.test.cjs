// tests/tv-fta.test.cjs — v-tv-fta
// (المالك ١٠ ديسمبر: «قنوات mbc والقنوات الرياضيه الي في الإمارات وقنوات الإمارات كامله يعني فقط القنوات المفتوحه»،
// ثمّ لقطات تطبيق فيه Sky Sport وM+ LaLiga وOSN: «سوها نفس تطبيق درما لايف»).
// ثمّ ١١ ديسمبر: «سولي اياهم كل القنوات الرياضية كل قنوات دبي كل قنوات الامارات».
// يثبت: (١) القنوات المفتوحة الجديدة في الدليل بمعرّف له رابط https رسميّ ردّ ٢٠٠ عند الفاحص؛ (٢) لا مدفوع ولا مُزال
// ببلاغ حقوق ولا رابط IP خام؛ (٣) ما بلا مصدر في تبويب الإمارات مسمًّى واحدًا واحدًا، والمضيف المحذوف أو المقفول
// برمز جلسة (دبي، أبوظبي، الكأس، السعودية الرياضية) لا يدخل؛ (٤) زرّ MBC يجمع قنوات MBC الشغّالة بلا تكرار؛
// (٥) الفاحص يخفي الميت ويسجّل نوع الفشل؛ (٦) زرّا منصّتي دبي وأبوظبي يفتحان المنصّة الحاليّة لا المغلقة؛
// (٧) القنوات الرياضيّة المجّانيّة الـ١٦ المضافة لـ«رياضة العالم» باسمها وروابطها.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const src = read('js/app-25-tv.js');
const byHandle = JSON.parse(read('tv-streams.json')).byHandle;

function literal(name, open, close) {
  const start = src.indexOf('var ' + name + ' = ' + open);
  assert.ok(start > 0, name);
  let depth = 0, end = -1;
  for (let i = src.indexOf(open, start); i < src.length; i++) {
    if (src[i] === open) depth++;
    else if (src[i] === close && --depth === 0) { end = i + 1; break; }
  }
  /* JSON: مصفوفات سياق vm ليست من نوع مصفوفات هذا السياق فتفشل deepEqual */
  return JSON.parse(JSON.stringify(vm.runInNewContext('(' + src.slice(src.indexOf(open, start), end) + ')')));
}
const TV_CH = literal('TV_CH', '[', ']');
const TV_EN = literal('TV_EN', '{', '}');
const urlsOf = (ch) => [].concat(ch.m || (ch.h && byHandle[ch.h]) || []);
const playable = (ch) => urlsOf(ch).length > 0;

const NEW = [
  ['الشلال', 'alShallal', 'ae', 'general'], ['الشارقة للقرآن الكريم', 'sharjahQuran', 'ae', 'religion'],
  ['الشرق الوثائقية', 'asharqDocumentary', 'ae', 'general'], ['الشرق ديسكفري', 'asharqDiscovery', 'ae', 'general'],
  ['المشهد', 'alMashhad', 'ae', 'news'],
  ['MBC 5', 'mbc5', 'sa', 'general'], ['MBC فارسي', 'mbcPersia', 'sa', 'general'], ['MBC العراق', 'mbcIraq', 'iq', 'general'],
];

test('١. القنوات المفتوحة الجديدة: في الدليل بمعرّفها وبلدها وقسمها، ولكلٍّ رابط https، واسم لاتينيّ لعربيّ الاسم', () => {
  assert.equal(NEW.length, 8);
  NEW.forEach(([n, h, c, g]) => {
    const rows = TV_CH.filter((ch) => ch.h === h);
    assert.equal(rows.length, 1, h + ' صفّ واحد');
    assert.deepEqual([rows[0].n, rows[0].c, rows[0].g], [n, c, g], n);
    const us = byHandle[h];
    assert.ok(Array.isArray(us) && us.length, h + ' له روابط');
    us.forEach((u) => assert.match(u, /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//, u));
    if (/[ء-ي]/.test(n) && !/^MBC \d/.test(n)) assert.ok(TV_EN[n], 'اسم لاتينيّ: ' + n);
  });
});

test('٢. لا مدفوع ولا مُزال ببلاغ حقوق ولا IP خام — في الدليل كلّه وروابطه كلّها', async () => {
  const { PAID_RE } = await import(path.join(root, 'scripts/tv-lib.mjs'));
  const NOPE = /MBC ?(أكشن|action|2|3|ماكس|max)$|MBC\+ ?(باور|power|فارايتي|variety)|بريميوم|premium|osn|\bart\b|netflix|نتفلكس|sky ?sport|laliga|ligue ?1|bundesliga|bein|بي ?إن/i;
  NEW.forEach(([n]) => {
    assert.ok(!NOPE.test(n) && !NOPE.test(TV_EN[n] || ''), n);
    assert.ok(!PAID_RE.test(TV_EN[n] || n), n);
  });
  TV_CH.filter(playable).forEach((ch) => assert.ok(!NOPE.test(ch.n) && !NOPE.test(TV_EN[ch.n] || ''), 'قناة مدفوعة لها بثّ: ' + ch.n));
  Object.keys(byHandle).forEach((h) => {
    assert.ok(!/mbc.?action|mbc2$|mbc3$|mbcmax|premium/i.test(h), h);
    [].concat(byHandle[h]).forEach((u) => {
      assert.ok(u.startsWith('https://'), h + ' https');
      assert.ok(!/^https:\/\/\d{1,3}(\.\d{1,3}){3}/.test(u), h + ' IP خام');
    });
  });
});

test('٣. تبويب الإمارات: ما بلا مصدر مسمًّى واحدًا واحدًا — والمضيف المحذوف أو المقفول برمز جلسة لا يدخل', () => {
  const ae = TV_CH.filter((ch) => ch.c === 'ae');
  const none = ae.filter((ch) => !playable(ch)).map((ch) => ch.n + '|' + (ch.h || '')).sort();
  /* فحوص ١٠–١١ ديسمبر الحقيقيّة: مضيفات دبي القديمة كلّها ENOTFOUND وبثّها الجديد (Dubai+) ٤٠٣ بلا رمز؛ أبوظبي على
     ستارزبلاي ٤٠٣ «Access denied» (النسخ العامّة تحمل md5/expires)؛ الظفرة ٤٠٤ أو مقطع ميت. */
  assert.deepEqual(none, ['تلفزيون دبي|dubai_tv', 'دبي الرياضية|DubaiSportsTV', 'دبي الرياضية 2|', 'دبي ريسينغ 2|', 'سما دبي|samadubaitv', 'دبي ريسينغ|dubairacing', 'نور دبي|noordubaitv',
    'دبي ون (المنصة)|', 'دبي زمان (المنصة)|', 'أبوظبي الرياضية|ADSportsTV', 'قناة أبوظبي|AbuDhabiTV', 'الإمارات (المنصة)|', 'ماجد للأطفال (المنصة)|',
    'الظفرة|AlDhafraTV', 'عجمان|AjmanTV', 'الشرق بلومبرغ|AsharqBusiness',
    /* v-tv-region-lock (١٢ ديسمبر): ٤٠٣ من جهاز المالك داخل الإمارات — قفل لا حجب جغرافيّ. */
    'الشارقة الرياضية|sharjahSports', 'الفجيرة|fujairahTV'].sort());
  /* مسار bloomberarlive هو بثّ «الشرق للأخبار» نفسه (احتياطها الثالث في الدليل) لا «الشرق بلومبرغ» — لا يُنسب لها. */
  assert.ok(!byHandle.AsharqBusiness, 'الشرق بلومبرغ بلا رابط مؤكَّد الهويّة');
  const LOCKED = /\/\/dmi[a-z]*\.(cdn\.)?(mgmlcdn|mangomolo)\.com\/|dmi-live-a\.akamaized\.net|starzplayarabia\.com|cdb\.cdn\.orange\.com|alkassdigital\.net|\/ksasports\d|weyyak-live\.akamaized\.net|dacast-com\.akamaized\.net/;
  Object.keys(byHandle).forEach((h) => [].concat(byHandle[h]).forEach((u) => {
    assert.ok(!LOCKED.test(u), 'مضيف محذوف أو مقفول برمز: ' + h + ' ' + u);
    assert.ok(!/[?&](hdnt[sl]|md5|expires?)=/i.test(u), 'رمز جلسة منتهي الصلاحيّة في الرابط: ' + h);
  }));
  assert.equal(ae.filter(playable).length, 18, 'قنوات الإمارات ذات المصدر (كانت ١٥ ثمّ ٢٠؛ v-tv-region-lock أخرجت الشارقة الرياضية والفجيرة)');
  /* playlist_dvr يتعثّر أحيانًا بمقطع قديم ٤٠٤ (فحصا ٠١:٤١ و٠٢:٢٣) — لكلٍّ من قناتَي الشرق احتياطيّ playlist.m3u8 مؤكَّد. */
  ['asharqDocumentary', 'asharqDiscovery'].forEach((h) => assert.ok(byHandle[h].length === 2 && /\/playlist\.m3u8$/.test(byHandle[h][1]), h + ' له احتياطيّ'));
});

test('٤. زرّ MBC: قنوات MBC ذات البثّ من كلّ الدول، مرّة لكلّ اسم، وبلا صفّ المنصّة', () => {
  const m = src.match(/function tvIsMbc\(ch\)\{ return (\/[^/]+\/)\.test\(ch\.n\); \}/);
  assert.ok(m, 'tvIsMbc');
  const isMbc = (ch) => vm.runInNewContext(m[1]).test(ch.n);
  const seen = {};
  const list = TV_CH.filter((ch) => {
    if (!isMbc(ch) || !playable(ch) || seen[ch.n]) return false;
    seen[ch.n] = 1;
    return true;
  }).map((ch) => ch.n);
  assert.deepEqual(list, ['MBC 1', 'MBC 4', 'MBC 5', 'MBC دراما', 'MBC+ دراما', 'MBC بوليوود', 'MBC مود', 'MBC مصر', 'MBC مصر 2', 'MBC مصر دراما', 'MBC فارسي', 'MBC العراق']);
  assert.ok(src.includes("if(TV_CH.some(function(ch){ return tvIsMbc(ch) && chVisible(ch); })){"), 'الزرّ لا يظهر إن لم تبقَ قناة شغّالة');
  assert.ok(src.includes("mcb.onclick = function(){ S.country = '__mbc'; S.cat = 'all'; renderChips(); renderGrid(); };"));
  assert.ok(src.includes("} else if(!q && S.country === '__mbc'){"));
  assert.ok(src.includes("if(!tvIsMbc(ch) || !chVisible(ch) || seenM[ch.n]) return false;"), 'المخفيّ والمكرّر لا يدخلان');
  assert.ok(src.includes("S.country !== '__matches' && S.country !== '__mbc') renderPlatforms(grid);"), 'بلا صفّ المنصّات');
  assert.ok(src.includes("mcb.textContent = '📺 MBC';"), 'اسم علامة — لا مفتاح ترجمة');
});

test('٥. الروابط غير المؤكَّدة يحسمها الفاحص اليوميّ: الميت يُخفى والمحجوب خارج المنطقة يبقى', () => {
  const chk = read('scripts/tv-check.mjs');
  assert.ok(chk.includes("Object.values(tvs.byHandle || {}).forEach((v) => (Array.isArray(v) ? v : [v]).forEach((u) => urls.add(u)));"), 'كلّ روابط byHandle تُفحص');
  /* v-tv-region-lock: ٤٠٣/٤٥١ حجب إلّا على مضيف ثبت قفله من داخل الإمارات (tests/tv-region-lock.test.cjs) */
  assert.ok(chk.includes('if (!st.ok && isGeoBlock(u, r.status)) st.geo = true;'));
  assert.ok(chk.includes("st.err = String((e && e.cause && e.cause.code) || (e && e.name) || 'err').slice(0, 40);"), 'نوع الفشل يُسجَّل للتشخيص (مضيف أُزيل أم لا ردّ)');
  assert.ok(!/\.err\b/.test(src.slice(src.indexOf('function streamUsable('), src.indexOf('function mOf('))), 'العميل لا يقرأ err');
  assert.ok(src.includes('if(ss[u].geo) return !strict || !!TV_ARAB_CC[cc];') && src.includes('if(ss[u].ok === false) return false;'));
  /* v-tv-dubaiplus-frame: أو مشغّل دبي+ داخل القسم (tests/tv-dubaiplus-frame.test.cjs) */
  assert.ok(src.includes('function chVisible(ch){ return !TV_M3U || !!mOf(ch) || !!tvFrameOf(ch); }'));
});

test('٦. زرّا منصّتي دبي وأبوظبي: Dubai+ بدل عوان، وستارزبلاي بدل تطبيق ADtv المغلق', () => {
  assert.ok(src.includes("{ n: 'دبي+', d: 'كل قنوات دبي مباشر', u: 'https://www.dubaiplus.net/', f: 'https://www.dubaiplus.net/web/epg', i: '🏙️' }"));
  assert.ok(src.includes("{ n: 'ADtv', d: 'قنوات أبوظبي وماجد', u: 'https://www.starzplay.com', i: '🦅' }"));
  assert.ok(!/u: 'https:\/\/(www\.)?adtv\.ae\/live', i:/.test(src) && !src.includes("u: 'https://awaan.ae/live', i:"), 'لا زرّ منصّة على موقع مغلق');
  assert.equal(TV_EN['دبي+'], 'Dubai+');
});

test('٧. رياضة العالم: القنوات الرياضيّة المجّانيّة (FAST) التي لم يكن الفهرس يراها — باسمها وروابطها، لا مدفوع ولا رمز', async () => {
  const sports = JSON.parse(read('tv-streams.json')).sports;
  const { PAID_RE } = await import('../scripts/tv-lib.mjs');
  /* فحص ١١ ديسمبر الحقيقيّ (فرع المسبار): كلّ رابط هنا ردّ ٢٠٠ مع CORS ومقطع فيديو. قنوات بثّ مجّانيّ بإعلانات من منصّات
     التوزيع الرسميّة — غابت عن القائمة الطازجة لأنّ الفهرس لا يصنّفها «sports» أو لا يعطيها معرّفًا. */
  const FAST = ['TOP Barça', 'UFC', 'MotoGP', 'NASCAR', "Women's Sports Network", 'FOX Sports FAST', 'GolfPass', 'Roku Sports Channel',
    'Yahoo Sports Network', 'MSG SportsZone', 'Speed Sport 1', 'Motorvision TV', 'Horse & Country', 'World Billiards TV', 'TNA Wrestling', 'INTER 24/7'];
  /* Motorvision: بثّ المنصّة المجّانيّ وحده — رابط de.m3u لا يُميَّز عن القناة الألمانيّة المدفوعة. */
  assert.deepEqual(sports.find((s) => s.n === 'Motorvision TV').m, ['https://mvg-mv-xumo.otteravision.com/mvg/mv/mv.m3u8']);
  FAST.forEach((n) => {
    const rows = sports.filter((s) => s.n === n);
    assert.equal(rows.length, 1, n + ' مرّة واحدة');
    assert.ok(!PAID_RE.test(n), n + ' ليس اسمًا مدفوعًا');
    assert.ok(rows[0].m.length >= 1 && rows[0].c, n);
    rows[0].m.forEach((u) => {
      assert.ok(u.startsWith('https://') && !/^https:\/\/\d{1,3}(\.\d{1,3}){3}/.test(u), n + ' https بلا IP خام');
      assert.ok(!/[?&](hdnt[sl]|md5|expires?|token)=/i.test(u), n + ' بلا رمز جلسة');
    });
  });
  assert.equal(sports.length, 167, 'الثابتة ١٥١ + ١٦');
});
