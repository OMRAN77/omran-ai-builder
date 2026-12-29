// tests/song-sung.test.cjs — v-song-sung (فيديو المالك ٢٩ ديسمبر ٢٠٢٦: «شوف الفرق الصوت والكتابة»)، مصحَّحة بـv-song-relisten:
// ظُنّ أنّ أوّل ٦٥ ثانية من أغنيته عزف بلا غناء لأنّ التفريغ لم يسمع فيها شيئًا؛ إعادة تفريغها بقطع تبدأ من مواضع أخرى أظهرت الغناء من الثانية ٢٠.
// «لم يُسمع» ليس «لم يُغنَّ»: لا يُعلَّم إلّا آخر كلمات أطول من التسجيل، والباقي يبقى معروضًا ويُعاد سماعه (tests/song-relisten.test.cjs).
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

test('١ مقطع لم يُسمع في أوّل الأغنية يبقى معروضًا: التفريغ يفوّت نوافذ مغنّاة، والوقت يسعه', () => {
  const t = S.alignLines(LINES, HEARD, 144.3);
  assert.ok(Array.isArray(t) && t.length === LINES.length);
  assert.deepEqual(Array.from(t.unsung), new Array(12).fill(false), 'لا يُخفى ما لم يُسمع');
  assert.deepEqual(Array.from(t.heard), [false, false, false, false, false, false, true, true, true, true, true, true], 'والفجوة معروفة لإعادة السماع');
  assert.ok(Math.abs(t[6] - 65.3) < 0.5 && Math.abs(t[10] - 92) < 0.5, 'أزمنة المسموع: ' + t[6] + ' و' + t[10]);
  for (let i = 1; i < t.length; i++) assert.ok(t[i] >= t[i - 1], 'لا رجوع');
  assert.equal(JSON.stringify(t), JSON.stringify(Array.from(t)), 'المصفوفة أزمنة وحدها: العلامتان خارج العدّ');
  /* ما أعادت القطع سماعه (كما سُمع فعلًا في أغنيته) يعطي الأسطر أزمنتها الحقيقيّة */
  const more = W('يا مني يا هلا هلا', 33.7, 0.9).concat(W('نور وجهك حلا هلا', 38.3, 0.9));
  const u = S.alignLines(LINES, S.mergeWords([HEARD, more]), 144.3);
  assert.ok(Math.abs(u[4] - 33.7) < 0.5 && Math.abs(u[5] - 38.3) < 0.5, 'اللازمة الأولى في موضعها: ' + u[4] + ' و' + u[5]);
  assert.ok(u[3] < u[4] && u[0] >= 0 && u.heard[4] && u.heard[5]);
});

test('٢ لا يُعلَّم «لم يُغنَّ» إلّا آخر كلمات أطول من التسجيل؛ ما بين جارين يبقى معروضًا، والأزمنة لا ترجع', () => {
  const lines = ['يا أمّي يا نور البيت', 'سلامتك يا الغالية', 'وكلّ عام وأنتي بخير'];
  assert.deepEqual(Array.from(S.alignLines(lines, W('يا امي يا نور البيت', 4).concat(W('وكل عام وانتي بخير', 13)), 20).unsung), [false, false, false], 'سطر بين جارين مسموعين يبقى');
  const four = ['يا أمّي يا نور البيت', 'قلبي معاها يطير', 'دعوتها زاد المسير', 'وكلّ عام وأنتي بخير'];
  assert.deepEqual(Array.from(S.alignLines(four, W('يا امي يا نور البيت', 4).concat(W('وكل عام وانتي بخير', 30)), 40).unsung), [false, false, false, false], 'سطران لم يُسمعا في نافذة تسعهما: يبقيان');
  /* التسجيل انتهى بعد السطر الثاني بثانيتين وبقيت أربعة أسطر: لا وقت لها */
  const long = ['يا أمّي يا نور البيت', 'قلبي معاها يطير', 'دعوتها زاد المسير', 'والفرحة تملا الدار', 'وكلّ عام وأنتي بخير', 'يا رب تحفظها لنا'];
  const cut = S.alignLines(long, W('يا امي يا نور البيت', 20).concat(W('قلبي معاها يطير', 24), W('دعوتها زاد المسير', 27)), 30.5);
  assert.deepEqual(Array.from(cut.unsung), [false, false, false, true, true, true], 'ما بعد آخر التسجيل');
  /* جاران مسموعان بينهما ثانية وثلاثة أسطر: في كلّ ما قيس كان جارًا ثُبّت في غير موضعه (خاتمة دريل حقيقيّ)، لا أسطرًا لم تُغنَّ — تبقى */
  const mid = S.alignLines(long, W('يا امي يا نور البيت', 4).concat(W('وكل عام وانتي بخير', 7.2), W('يا رب تحفظها لنا', 10)), 14);
  assert.deepEqual(Array.from(mid.unsung), new Array(6).fill(false));
  /* المدّة مجهولة: لا حكم بلا آخر تسجيل معروف */
  const cut3 = W('يا امي يا نور البيت', 20).concat(W('قلبي معاها يطير', 24), W('دعوتها زاد المسير', 27));
  assert.deepEqual(Array.from(S.alignLines(long, cut3).unsung), new Array(6).fill(false)); assert.deepEqual(Array.from(S.alignLines(long, cut3, 0).unsung), new Array(6).fill(false));
  /* سطر لم يُسمع لا يأخذ كلمة بعد جاره المسموع: الأزمنة لا ترجع */
  const three = ['يا أمّي يا نور البيت', 'قلبي معاها يطير', 'وكلّ عام وأنتي بخير'];
  const back = S.alignLines(three, W('يا امي يا نور البيت', 4).concat([{ w: 'وكل', s: 7 }, { w: 'آم', s: 7.6 }, { w: 'وانتي', s: 8.2 }, { w: 'بخيل', s: 8.8 }]), 20);
  for (let i = 1; i < back.length; i++) assert.ok(back[i] >= back[i - 1], 'لا رجوع: ' + JSON.stringify(back));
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

test('٥ سطر أخطأه التفريغ بجوار جاره المطابق يأخذ زمن ما سُمع، وما لم يُسمع قبله يبقى معروضًا', () => {
  const lines = ['طلّي وعطّري المكان', 'عينك أمان وحنان', 'نبض الصالة يثور', 'يا منى يا هلا', 'إيدك بكفه تدور', 'فرحة تلم الحضور', 'صوت الإيقاع يدق', 'كل ما فينا نور'];
  const heard = W('يمنه يهله', 61.5, 0.8).concat(W('ايدك بكفة تدور', 65.3), W('فرحة لم الحظور', 68.5), W('صوت الايقاع يدق', 73.1), W('كل ما فينا نور', 77.4));
  const t = S.alignLines(lines, heard, 90);
  assert.deepEqual(Array.from(t.unsung), new Array(8).fill(false)); assert.deepEqual(Array.from(t.heard), [false, false, false, true, true, true, true, true]);
  assert.ok(Math.abs(t[3] - 61.5) < 0.6, 'وزمنها حيث سُمعت: ' + t[3]); for (let i = 1; i < t.length; i++) assert.ok(t[i] >= t[i - 1], 'لا رجوع');
});
