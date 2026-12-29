// tests/song-sung.test.cjs — v-song-sung (فيديو المالك ٢٩ ديسمبر ٢٠٢٦: «شوف الفرق الصوت والكتابة»):
// أغنيته ١٤٤ ثانية، أوّل ٦٥ منها عزف بلا غناء، والكتابة تعرض المقطع الأوّل واللازمة فوقه. المحاذاة كانت توزّع
// ما لم تجده بين جاريه؛ الآن ما لم يُسمع (سطران فأكثر في عزف ١٢ث فأكثر، وخُمس كلماتهما أو أقلّ في نافذتهما) يُعلَّم ولا يُعرض.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const S = require('../api/_lib/song-share.js');
const { app } = require('./_song-app.cjs');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const W = (s, t0, d) => s.split(' ').map((w, i) => ({ w, s: t0 + i * (d || 0.6) }));

/* كلمات أغنيته بترتيبها، وما سمعه التفريغ منها بأزمنته (مقرّبة) */
const LINES = ['طلّي وعطّري المكان', 'عينك أمان وحنان', 'نبض الصالة يثور', 'فرحة تملا الزمان', 'يا منى يا هلا (هلا)', 'نور وجهك حلا (هلا)',
  'إيدك بكفه تدور', 'فرحة تلم الحضور', 'صوت الإيقاع يدق', 'كل ما فينا نور', 'يا منى يا هلا (هلا)', 'نور وجهك حلا (هلا)'];
const HEARD = [{ w: 'موسيقى', s: 0 }, { w: 'اشتركوا', s: 42.8 }, { w: 'في', s: 43.1 }, { w: 'القناة', s: 43.4 }]
  .concat(W('ايدك بكفة تدور', 65.3), W('فرحة لم الحظور', 68.5), W('صوت ليقع يديك', 73.1), W('كل ما فينا نور', 77.4), W('يا مني يا هلا هلا', 92), W('نور وجهك حلا', 96.2));

test('١ مقطع كامل لم يُغنَّ في أوّل الأغنية: يُعلَّم، وما غُنّي يبقى بزمنه', () => {
  const t = S.alignLines(LINES, HEARD, 144.3);
  assert.ok(Array.isArray(t) && t.length === LINES.length);
  assert.deepEqual(t.unsung.slice(0, 6), [true, true, true, true, true, true], 'المقطع الأوّل واللازمة الأولى');
  assert.deepEqual(t.unsung.slice(6), [false, false, false, false, false, false]);
  assert.ok(Math.abs(t[6] - 65.3) < 0.5 && Math.abs(t[10] - 92) < 0.5, 'أزمنة المغنّى: ' + t[6] + ' و' + t[10]);
  for (let i = 1; i < t.length; i++) assert.ok(t[i] >= t[i - 1], 'لا رجوع');
  assert.equal(JSON.stringify(t), JSON.stringify(Array.from(t)), 'المصفوفة أزمنة وحدها: العلامة خارج العدّ');
});

test('٢ لا يُعلَّم سطر واحد أخطأه التفريغ، ولا مقطع سُمعت كلماته بألفاظ أخرى', () => {
  const lines = ['يا أمّي يا نور البيت', 'سلامتك يا الغالية', 'وكلّ عام وأنتي بخير'];
  const one = S.alignLines(lines, W('يا امي يا نور البيت', 4).concat(W('وكل عام وانتي بخير', 13)), 20);
  assert.deepEqual(one.unsung, [false, false, false], 'سطر واحد بين جارين مسموعين يبقى');
  const four = ['يا أمّي يا نور البيت', 'قلبي معاها يطير', 'دعوتها زاد المسير', 'وكلّ عام وأنتي بخير'];
  const heard = S.alignLines(four, W('يا امي يا نور البيت', 4).concat(W('غلبي معها يتير دعوه زات مصير', 8), W('وكل عام وانتي بخير', 16)), 24);
  assert.deepEqual(heard.unsung, [false, false, false, false], 'سُمع في النافذة كلام: غُنّيا وأخطأهما التفريغ');
  const silent = S.alignLines(four, W('يا امي يا نور البيت', 4).concat(W('وكل عام وانتي بخير', 30)), 40);
  assert.deepEqual(silent.unsung, [false, true, true, false], 'سطران بلا أيّ كلمة مسموعة بينهما: لم يُغنَّيا');
});

test('٣ العلامة تصل: الخادم يرسلها، والنشر يحفظها، وفيديو الكلمات لا يعرض ما لم يُغنَّ', () => {
  assert.match(read('api/_lib/song.js'), /times\.unsung && times\.unsung\[i\] \? \{ t, s: times\[i\], u: 1 \}/);
  assert.deepEqual(S.cleanLines([{ t: 'ا', s: 1, u: 1 }, { t: 'ب', s: 2 }, { t: 'ج', s: 3, u: 0 }]), [{ t: 'ا', s: 1, u: 1 }, { t: 'ب', s: 2 }, { t: 'ج', s: 3 }]);
  const a = app({ video: true }), V = a.win.__omranSong.video;
  const lines = [{ t: 'سطر لم يغن اول', s: 0, u: 1 }, { t: 'سطر لم يغن ثاني', s: 30, u: 1 }, { t: 'اول ما غني', s: 65 }, { t: 'ثاني ما غني', s: 69 }], keep = JSON.stringify(lines);
  let at = 0; const q = JSON.parse(JSON.stringify(V.cues({ title: 'اغنيتي', lines }, 100))).map((x) => { const r = { t: x.t, a: at }; at += x.d; return r; });
  assert.deepEqual(q.filter((x) => x.t).map((x) => x.t), ['اغنيتي', 'اول ما غني', 'ثاني ما غني'], 'ما لم يُغنَّ لا يظهر، والعنوان في المقدّمة');
  assert.ok(Math.abs(q.find((x) => x.t === 'اول ما غني').a - 65) < 0.05); assert.ok(q.find((x) => x.t === 'اغنيتي').a < 1);
  assert.equal(JSON.stringify(lines), keep, 'كلمات البطاقة كما هي');
});

test('٤ البطاقة وصفحة الإهداء: لا يُضاء سطر لم يُغنَّ', () => {
  assert.match(read('js/app-45-song.js'), /now >= st\[i\] - 0\.15 && !\(c\.lines\[i\] && c\.lines\[i\]\.u\)/);
  assert.match(read('js/app-45-song.js'), /if\(l && l\.u\) o\.u = 1;/);
  assert.match(read('js/song-page.js'), /now >= st\[i\] - 0\.15 && !lines\[i\]\.u/);
});

test('٥ الحكم حذِر: سطر مغنّى أخطأه التفريغ بجوار مقطع لم يُغنَّ يبقى بزمنه، وفجوة قصيرة لا يُحكم فيها', () => {
  /* لازمة غُنّيت في آخر مقطع لم يُغنَّ وسُمعت بألفاظ أخرى قبل السطر المطابق مباشرة */
  const lines = ['طلّي وعطّري المكان', 'عينك أمان وحنان', 'نبض الصالة يثور', 'يا منى يا هلا', 'إيدك بكفه تدور', 'فرحة تلم الحضور', 'صوت الإيقاع يدق', 'كل ما فينا نور'];
  const heard = W('يمنه يهله', 61.5, 0.8).concat(W('ايدك بكفة تدور', 65.3), W('فرحة لم الحظور', 68.5), W('صوت الايقاع يدق', 73.1), W('كل ما فينا نور', 77.4));
  const t = S.alignLines(lines, heard, 90);
  assert.deepEqual(t.unsung, [true, true, true, false, false, false, false, false], 'اللازمة المسموعة تبقى والمقطع قبلها يُعلَّم');
  assert.ok(Math.abs(t[3] - 61.5) < 0.6, 'وزمنها حيث سُمعت: ' + t[3]); for (let i = 1; i < t.length; i++) assert.ok(t[i] >= t[i - 1], 'لا رجوع');
  /* سطران بلا مطابقة في فجوة أقصر من عزف حقيقيّ: لا نعرف، فيبقيان */
  const four = ['يا أمّي يا نور البيت', 'قلبي معاها يطير', 'دعوتها زاد المسير', 'وكلّ عام وأنتي بخير'];
  assert.deepEqual(S.alignLines(four, W('يا امي يا نور البيت', 4).concat(W('وكل عام وانتي بخير', 14)), 24).unsung, [false, false, false, false]);
  /* كلام سُمع بعد السطر المطابق مباشرة ثمّ عزف طويل: الأوّل غُنّي، والباقي في العزف لم يُغنَّ */
  const six = ['يا أمّي يا نور البيت', 'قلبي معاها يطير', 'دعوتها زاد المسير', 'والفرحة تملا الدار', 'وكلّ عام وأنتي بخير', 'يا أمّي يا نور البيت'];
  const mid = S.alignLines(six, W('يا امي يا نور البيت', 4).concat(W('غلبي معها يتير', 7.5), W('وكل عام وانتي بخير', 50), W('يا امي يا نور البيت', 54)), 60);
  assert.deepEqual(mid.unsung, [false, false, true, true, false, false]); assert.ok(Math.abs(mid[1] - 7.5) < 0.6);
});
