// tests/tv-fta.test.cjs — v-tv-fta
// (المالك ١٠ ديسمبر: «قنوات mbc والقنوات الرياضيه الي في الإمارات وقنوات الإمارات كامله يعني فقط القنوات المفتوحه»،
// ثمّ لقطات تطبيق فيه Sky Sport وM+ LaLiga وOSN: «سوها نفس تطبيق درما لايف»).
// يثبت: (١) القنوات المفتوحة الجديدة في الدليل بمعرّف له رابط https رسميّ؛ (٢) لا مدفوع ولا مُزال ببلاغ حقوق
// ولا رابط IP خام؛ (٣) قنوات الإمارات كلّها لها مصدر تشغيل إلّا ما لا رابط رسميّ له؛ (٤) زرّ MBC يجمع قنوات
// MBC الشغّالة بلا تكرار وبلا منصّات؛ (٥) الفاحص اليوميّ يخفي الميت ويُبقي المحجوب جغرافيًّا (فالروابط غير
// المؤكَّدة لا تُفرض على أحد).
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
  ['تلفزيون دبي', 'dubai_tv', 'ae', 'general'], ['سما دبي', 'samadubaitv', 'ae', 'general'], ['دبي ون', 'dubaiOne', 'ae', 'general'],
  ['نور دبي', 'noordubaitv', 'ae', 'general'], ['دبي زمان', 'dubaiZaman', 'ae', 'general'],
  ['دبي الرياضية', 'DubaiSportsTV', 'ae', 'sports'], ['دبي الرياضية 2', 'dubaiSports2', 'ae', 'sports'], ['دبي الرياضية 3', 'dubaiSports3', 'ae', 'sports'],
  ['دبي ريسينغ', 'dubairacing', 'ae', 'sports'], ['دبي ريسينغ 2', 'dubaiRacing2', 'ae', 'sports'], ['دبي ريسينغ 3', 'dubaiRacing3', 'ae', 'sports'],
  ['قناة أبوظبي', 'AbuDhabiTV', 'ae', 'general'], ['قناة الإمارات', 'alEmaratTV', 'ae', 'general'],
  ['أبوظبي الرياضية', 'ADSportsTV', 'ae', 'sports'], ['أبوظبي الرياضية 2', 'adSports2', 'ae', 'sports'], ['ياس', 'yasTV', 'ae', 'sports'],
  ['بينونة', 'baynounahTV', 'ae', 'general'], ['ماجد للأطفال', 'majidTV', 'ae', 'kids'], ['ناشونال جيوغرافيك أبوظبي', 'NatGeoAD', 'ae', 'general'],
  ['الظفرة', 'AlDhafraTV', 'ae', 'general'], ['الشلال', 'alShallal', 'ae', 'general'],
  ['الشرق الوثائقية', 'asharqDocumentary', 'ae', 'general'], ['الشرق ديسكفري', 'asharqDiscovery', 'ae', 'general'],
  ['زي ألوان', 'zeeAlwan', 'ae', 'drama'], ['المشهد', 'alMashhad', 'ae', 'news'],
  ['MBC 5', 'mbc5', 'sa', 'general'], ['MBC فارسي', 'mbcPersia', 'sa', 'general'], ['MBC العراق', 'mbcIraq', 'iq', 'general'],
];

test('١. القنوات المفتوحة الجديدة: في الدليل بمعرّفها وبلدها وقسمها، ولكلٍّ رابط https، واسم لاتينيّ لعربيّ الاسم', () => {
  assert.equal(NEW.length, 28);
  NEW.forEach(([n, h, c, g]) => {
    const rows = TV_CH.filter((ch) => ch.h === h);
    assert.equal(rows.length, 1, h + ' صفّ واحد');
    assert.deepEqual([rows[0].n, rows[0].c, rows[0].g], [n, c, g], n);
    const us = byHandle[h];
    assert.ok(Array.isArray(us) && us.length, h + ' له روابط');
    us.forEach((u) => assert.match(u, /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//, u));
    if (/[ء-ي]/.test(n) && !/^MBC \d/.test(n)) assert.ok(TV_EN[n], 'اسم لاتينيّ: ' + n);
  });
  assert.ok(!TV_CH.some((ch) => /\(المنصة\)/.test(ch.n)), 'صفوف «(المنصة)» صارت قنوات تُشغَّل داخل التطبيق');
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

test('٣. تبويب الإمارات: كلّ قناة لها مصدر تشغيل إلّا ما لا رابط رسميّ عامّ له', () => {
  const ae = TV_CH.filter((ch) => ch.c === 'ae');
  const none = ae.filter((ch) => !playable(ch)).map((ch) => ch.n + '|' + (ch.h || '')).sort();
  assert.deepEqual(none, ['الشرق بلومبرغ|AsharqBusiness', 'عجمان|AjmanTV'], 'الباقيان: لا رابط رسميّ، وصفّ عجمان المكرّر');
  const sports = ae.filter((ch) => ch.g === 'sports' && playable(ch)).map((ch) => ch.n).sort();
  assert.deepEqual(sports, ['أبوظبي الرياضية', 'أبوظبي الرياضية 2', 'الشارقة الرياضية', 'دبي الرياضية', 'دبي الرياضية 2', 'دبي الرياضية 3', 'دبي ريسينغ', 'دبي ريسينغ 2', 'دبي ريسينغ 3', 'ياس'].sort());
  assert.ok(ae.filter(playable).length >= 40, 'قنوات الإمارات الشغّالة المصدر: ' + ae.filter(playable).length);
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
  assert.ok(chk.includes('if (!st.ok && (r.status === 403 || r.status === 451)) st.geo = true;'));
  assert.ok(chk.includes("st.err = String((e && e.cause && e.cause.code) || (e && e.name) || 'err').slice(0, 40);"), 'نوع الفشل يُسجَّل للتشخيص (مضيف أُزيل أم لا ردّ)');
  assert.ok(!/\.err\b/.test(src.slice(src.indexOf('function streamUsable('), src.indexOf('function mOf('))), 'العميل لا يقرأ err');
  assert.ok(src.includes('if(ss[u].geo) return !strict || !!TV_ARAB_CC[cc];') && src.includes('if(ss[u].ok === false) return false;'));
  assert.ok(src.includes('function chVisible(ch){ return !TV_M3U || !!mOf(ch); }'));
});
