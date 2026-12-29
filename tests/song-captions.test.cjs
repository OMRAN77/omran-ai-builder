// tests/song-captions.test.cjs — v-song-captions: كلمات فيديو الأغنية (المالك: «الكتابة خايسة غير مرتبة»).
// ما يُعرض ومتى: تنظيف للعرض وحده، مقاس خطّ واحد للفيديو كلّه، صفّان متوازنان على الأكثر، وسطر لا يبقى فوق العزف.
const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./_song-app.cjs');

const boot = () => { const a = app({ video: true }); return { a, V: a.win.__omranSong.video, C: a.win.__omranSong.video.captions }; };
const at = (q) => { let t = 0; return [...q].map((x) => { const r = { t: x.t, a: t, d: x.d }; t += x.d; return r; }); };
const words = (s) => s.split(' ').filter(Boolean).length;
const here = (x) => JSON.parse(JSON.stringify(x)); // قيم سياق vm ليست من نماذج هذا العالم: deepEqual يرفضها
/* لوحة رسم وهميّة: عرض النصّ = عدد أحرفه × نصف المقاس. تسجّل كلّ ما رُسم */
function fakeCanvas(a, log) {
  const real = a.ctx.document.createElement;
  a.ctx.document.createElement = (t) => {
    if (t !== 'canvas') return real(t);
    const g = { font: '', measureText(s) { const px = Number((/(\d+)px/.exec(this.font) || [0, 10])[1]); return { width: s.length * px * 0.5, fontBoundingBoxAscent: px * 0.8, fontBoundingBoxDescent: px * 0.2 }; }, strokeText() {}, fillText(s, x, y) { log.push({ s, x, y, font: this.font, color: this.fillStyle }); } };
    return { width: 0, height: 0, getContext: () => g, toBlob: (cb) => cb(new Blob(['png'])) };
  };
}

test('١ التنظيف للعرض وحده: بلا وسم مقطع ولا تطويل ولا مسافات مكرّرة ولا تشكيل يزحم — والشدّة تبقى، والمحفوظ لا يُمسّ', () => {
  const { V, C } = boot();
  assert.equal(C.tidy('[Chorus] يـــا  ســلام   على الدار'), 'يا سلام على الدار');
  assert.equal(C.tidy('أَنَا وِلْدِ الدَّارْ وْرَاسِي فُوقْ'), 'أنا ولد الدّار وراسي فوق', 'الحركات تُحذف والشدّة تبقى');
  assert.equal(C.tidy('ارْفَعْ إِيدِكْ (هَيَّا)'), 'ارفع إيدك (هيّا)', 'الردّة بين قوسين تبقى');
  assert.equal(C.tidy('We rise  from the sand'), 'We rise from the sand');
  assert.equal(C.tidy(null), '');
  const lines = [{ t: '[Verse 1]', s: 5 }, { t: 'يـــا سَلَام', s: 8 }], keep = JSON.stringify(lines);
  const q = V.cues({ title: 'عُنْوَان', lines }, 30);
  assert.equal(JSON.stringify(lines), keep, 'كلمات الأغنية المحفوظة كما هي');
  assert.deepEqual(here(q).filter((x) => x.t).map((x) => x.t), ['عنوان', 'يا سلام'], 'وسم وحده لا يُعرض، ووقته فراغ');
});

test('٢ بأزمنة حقيقيّة: الأزمنة تغلب، وسطر اللازمة لا يبقى فوق فاصل العزف، والعنوان في المقدّمة وحدها', () => {
  const { V, C } = boot();
  // مقدّمة ١٤ث، ثمّ أسطر كلّ ٢٫٥ث، وبعد الرابع فاصل عزف ١٥ث، وخاتمة طويلة
  const s = [14, 16.5, 19, 21.5, 39, 41.5, 44, 46.5], lines = s.map((x, i) => ({ t: i % 4 === 3 ? 'عالي فوق السحاب' : 'نمشي والنجوم تحت الركاب سطر ' + i, s: x }));
  const q = at(V.cues({ title: 'ولد الدار', lines }, 90));
  lines.forEach((l, i) => { const c = q.filter((x) => x.t === l.t)[l.t === 'عالي فوق السحاب' ? (i > 3 ? 1 : 0) : 0]; assert.ok(Math.abs(c.a - l.s) < 0.02, 'السطر ' + i + ' يبدأ في زمنه ' + l.s + ' لا ' + c.a); });
  const hook = q.filter((x) => x.t === 'عالي فوق السحاب');
  assert.ok(hook[0].d < 6 && hook[0].d >= 2.4, 'لازمة من ٣ كلمات قبل فاصل ١٧٫٥ث تبقى ' + hook[0].d + 'ث (كانت ٩)');
  const gap = q[q.indexOf(hook[0]) + 1]; assert.equal(gap.t, ''); assert.ok(gap.d > 10, 'العزف بلا كلام فوقه: ' + gap.d);
  assert.ok(hook[1].d < 6, 'وآخر سطر لا يبقى إلى الخاتمة'); const end = q[q.length - 1]; assert.equal(end.t, ''); assert.ok(end.d > 35);
  const title = q.filter((x) => x.t === 'ولد الدار'); assert.equal(title.length, 1); assert.ok(title[0].a < 1 && title[0].a + title[0].d <= 14, 'العنوان قبل أوّل سطر وحده');
  assert.ok(q.reduce((n, x) => n + x.d, 0) >= 90, 'القائمة تغطّي الأغنية كلّها');
  /* وقت القراءة من عدد الكلمات وإيقاع الأغنية نفسها: يزيد بالكلمات، وأغنية أبطأ تمهل أكثر، وله حدّان */
  assert.ok(C.hold(2, 0.6) < C.hold(6, 0.6) && C.hold(6, 0.6) < C.hold(6, 1.2));
  assert.equal(C.hold(1, 0.25), 2.4); assert.equal(C.hold(30, 2), 9);
  /* أغنية بطيئة (٨ث للسطر): السطر يبقى حتّى تاليه، لا يختفي والمغنّي ما زال فيه */
  const slow = at(V.cues({ lines: [0, 1, 2, 3].map((i) => ({ t: 'يا دار يا دار الهنا', s: 10 + i * 8 })).map((l, i) => ({ t: l.t + ' ' + i, s: l.s })) }, 60)).filter((x) => x.t);
  assert.ok(slow.slice(0, 3).every((x) => Math.abs(x.d - 8) < 0.02), 'متّصلة: ' + slow.map((x) => x.d));
});

test('٣ بلا أزمنة: الوقت بطول السطر لا بالتساوي، والمقدّمة والخاتمة فارغتان', () => {
  const { V } = boot();
  const texts = ['ما أوقف', 'من الفجر لين الليل وأنا أركض ورا حلمي', 'قلبي على أهلي', 'ما غيّرتني الأيام ولا الناس ولا المال', 'عالي فوق السحاب'];
  const q = at(V.cues({ title: 'ولد الدار', lines: texts.map((t) => ({ t })) }, 30)), shown = q.filter((x) => x.t && x.t !== 'ولد الدار');
  assert.deepEqual(shown.map((x) => x.t), texts);
  assert.ok(shown[0].a >= 2.3, 'المقدّمة بلا كلمات أغنية: أوّل سطر عند ' + shown[0].a);
  assert.ok(shown[1].d > shown[0].d * 1.5 && shown[3].d > shown[2].d * 1.5, 'السطر الطويل وقته أطول: ' + shown.map((x) => x.d));
  const last = shown[4], end = q[q.length - 1];
  assert.ok(end.t === '' && last.a + last.d <= 30 * 0.95 + 0.01, 'الخاتمة فارغة: آخر سطر ينتهي ' + (last.a + last.d));
  assert.ok(q.filter((x) => x.t === 'ولد الدار').length === 1 && q[1].t === 'ولد الدار' && q[1].a + q[1].d < shown[0].a);
  /* كلمات قليلة على أغنية طويلة: السطر لا يبقى نصف دقيقة — يُقرأ ثمّ تفرغ الشاشة */
  const far = at(V.cues({ lines: texts.map((t) => ({ t })) }, 150)), f = far.filter((x) => x.t);
  assert.ok(f[0].a >= 7.9 && f.every((x) => x.d <= 9), 'أطول بقاء ٩ث: ' + f.map((x) => x.d));
  assert.ok(far.filter((x) => !x.t && x.d > 5).length >= 4, 'وبين السطور فراغ لا سطر معلّق');
});

test('٤ سطر أطول من صفّين: صفحتان متتاليتان متقاربتان بدل تصغير الخطّ، ووقته بينهما بعدد الكلمات', () => {
  const { V, C } = boot();
  const long = 'من الفجر لين الليل وأنا أركض ورا حلمي وما وقّفت يوم ولا قلت تعبت', pg = here(C.pages(long, 48));
  assert.equal(pg.length, 2); assert.equal(pg.join(' '), long, 'لا كلمة ضاعت ولا تبدّل ترتيبها');
  assert.ok(pg.every((p) => words(p) >= 5) && Math.abs(pg[0].length - pg[1].length) <= 12, 'متقاربتان: ' + pg.map((p) => p.length));
  assert.deepEqual(here(C.pages('عالي فوق السحاب', 48)), ['عالي فوق السحاب']);
  assert.deepEqual(here(C.pages(long, 85)), [long], 'الفيديو العريض يسعه في صفّين');
  assert.equal(C.pages('أنا ولد الدّار وراسي فوق ما ينحني للرّيح ولا للنّاس', 48).length, 1, 'الشدّة لا تُحسب عرضًا');
  const ad = C.pages('ارفع إيدك فوق فوق فوق (هيّا يا شباب يلا) وخلّ الأرض كلها تهتزّ تحتنا الليلة', 48);
  assert.ok(ad.length === 2 && ad.some((p) => p.includes('(هيّا يا شباب يلا)')), 'الردّة بين قوسين لا تُقسم بين صفحتين');
  assert.equal(C.pages('我们从沙漠中升起城市的灯光照亮了整个天际线今夜我们不回头一直走到天亮为止', 48).length, 2, 'نصّ بلا مسافات يُقسم أيضًا');
  const q = at(V.cues({ lines: [{ t: long, s: 10 }, { t: 'عالي فوق السحاب', s: 17 }] }, 40)).filter((x) => x.t);
  assert.deepEqual(q.map((x) => x.t), [pg[0], pg[1], 'عالي فوق السحاب']);
  assert.ok(Math.abs(q[0].a - 10) < 0.02 && Math.abs(q[0].d + q[1].d - 7) < 0.03 && Math.abs(q[0].d / q[1].d - words(pg[0]) / words(pg[1])) < 0.05, 'الصفحتان تقتسمان وقت السطر: ' + q[0].d + ' + ' + q[1].d);
});

test('٥ صفّان على الأكثر ومتوازنان: لا كلمة يتيمة، ولا شيء خارج العرض', () => {
  const { C } = boot(), wid = (s) => s.length * 10;
  assert.deepEqual(here(C.rows2(['عالي', 'فوق', 'السحاب'], wid, 400)), { rows: ['عالي فوق السحاب'], ok: true }, 'ما يسعه صفّ يبقى صفًّا');
  const ws = 'من الفجر لين الليل وأنا أركض ورا حلمي'.split(' '), r = C.rows2(ws, wid, 220);
  assert.equal(r.rows.length, 2); assert.ok(r.ok); assert.equal(r.rows.join(' '), ws.join(' '));
  assert.ok(Math.abs(wid(r.rows[0]) - wid(r.rows[1])) <= 40 && r.rows.every((x) => words(x) >= 2), 'متوازنان: ' + JSON.stringify(r.rows));
  const orphan = C.rows2('يا سلام على الدار'.split(' '), wid, 150); // الالتفاف القديم كان يترك «الدار» وحدها
  assert.deepEqual(here(orphan.rows), ['يا سلام', 'على الدار']);
  for (let n = 2; n <= 14; n++) assert.ok(C.rows2(Array(n).fill('كلمة'), wid, 120).rows.length <= 2, n + ' كلمة');
  assert.equal(C.rows2(Array(14).fill('كلمة'), wid, 120).ok, false, 'ما لا يسعه صفّان يُعلَن: المقاس يصغر للفيديو كلّه');
});

test('٦ مقاس خطّ واحد للفيديو كلّه من أطول سطر، والخطّ يُنتظر قبل القياس', async () => {
  const { a, V, C } = boot(), log = [], order = [];
  fakeCanvas(a, log);
  a.ctx.document.fonts = { load: async (f, t) => { order.push('load ' + f); await new Promise((r) => setTimeout(r, 5)); order.push('loaded'); return []; } };
  const real = a.ctx.document.createElement; a.ctx.document.createElement = (t) => { if (t === 'canvas') order.push('measure'); return real(t); };
  const texts = ['عالي فوق السحاب', 'أنا ولد الدّار وراسي فوق ما ينحني للرّيح ولا للنّاس', 'ارفع إيدك فوق (هيّا) وخلّ الأرض تهتزّ (هيّا)', 'We rise from the sand, lights on the skyline'];
  const st = await V.style(texts, 720, 308);
  assert.ok(/^load 700 \d+px "IBM Plex Sans Arabic"/.test(order[0]) && order.indexOf('measure') > order.lastIndexOf('loaded'), 'الخطّ يُحمَّل ثمّ يُقاس: ' + order.join(' · '));
  assert.ok(st.fam.startsWith('"IBM Plex Sans Arabic", '), 'وجه واحد للعربيّ واللاتينيّ، وخطّ الواجهة احتياط');
  assert.ok(st.px < C.sizeOf(720, 308) && st.px >= C.sizeOf(720, 308) / 2, 'السطر الأطول يحدّد المقاس: ' + st.px);
  const seen = new Set();
  for (const t of texts) {
    log.length = 0; const b = await V.draw(t, 720, 308, st); assert.ok(b && b.size);
    const main = log.filter((x) => x.color === '#fff'), dim = log.filter((x) => x.color !== '#fff');
    main.forEach((x) => seen.add(x.font));
    assert.ok(new Set(main.map((x) => x.y)).size <= 2, 'صفّان على الأكثر: ' + t);
    assert.ok(log.every((x) => x.x >= 720 * 0.06 - 1 && x.x <= 720 * 0.94 + 1), 'داخل الهامش الآمن');
    if (t.includes('(')) { assert.deepEqual(dim.map((x) => x.s), ['(هيّا)', '(هيّا)']); assert.ok(dim.every((x) => Number(/(\d+)px/.exec(x.font)[1]) < st.px), 'الردّة أصغر وأخفت'); }
    else assert.equal(dim.length, 0);
  }
  assert.deepEqual([...seen], ['700 ' + st.px + 'px ' + st.fam], 'مقاس واحد لكلّ الأسطر: ' + [...seen].join(' | '));
  /* وفيديو كلّ أسطره قصيرة يبقى بالمقاس الكامل */
  assert.equal((await V.style(['عالي فوق السحاب', 'ما أوقف'], 720, 308)).px, C.sizeOf(720, 308));
  assert.deepEqual([C.sizeOf(720, 308), C.sizeOf(1080, 302), C.sizeOf(1280, 244)], [54, 66, 54]);
});

test('٧ التركيب يحسب الشكل مرّة ويرسم به كلّ سطر، والشريط في مكانه', async () => {
  const { a, V } = boot(), got = [], styles = [];
  const style = V.style; V.style = async (...x) => { const s = await style(...x); styles.push({ texts: x[0], w: x[1], h: x[2], s }); return s; };
  V.draw = async (t, w, h, st) => { got.push({ t, w, h, st }); return new Blob([new Uint8Array(50)]); };
  let on = null; const files = {};
  V.engine = async () => ({ on: (k, f) => { on = f; }, writeFile: async (n, d) => { files[n] = d; }, readFile: async () => new Uint8Array(30000), terminate() {}, exec: async (args) => { if (args.length === 3) { on({ message: 'Duration: 00:00:' + (args[2] === 'song.bin' ? '40.00' : '10.00') + ', start' }); return 1; } on({ message: 'time=00:00:05.00' }); return 0; } });
  const lines = [{ t: 'سَطْر أوّل', s: 4 }, { t: 'سطر ثاني', s: 9 }, { t: '[Chorus] سـطر أوّل', s: 14 }];
  await V.assemble({ shape: 'tall', words: true, title: 'ع', lines }, [new Blob([new Uint8Array(9)])], new Blob([new Uint8Array(9)]), () => {});
  assert.equal(styles.length, 1, 'الشكل يُحسب مرّة'); assert.deepEqual([styles[0].w, styles[0].h], [720, 308]);
  assert.deepEqual(got.map((x) => x.t), ['', 'ع', 'سطر أوّل', 'سطر ثاني'], 'سطر مكرّر بعد التنظيف = صورة واحدة');
  assert.ok(got.every((x) => x.st === styles[0].s && x.w === 720 && x.h === 308), 'كلّ سطر بالشكل نفسه');
  assert.deepEqual(here(V.band({ shape: 'tall' }, { w: 720, h: 1280 })), { h: 308, y: 794 });
  assert.deepEqual(here(V.band({ shape: 'wide' }, { w: 1280, h: 720 })), { h: 244, y: 454 });
  assert.deepEqual(here(V.band({ shape: 'square', still: 'x' }, { w: 1080, h: 1080 }, true)), { h: 302, y: 22 }, 'اسم الأغنية أسفل الغلاف ← الكلمات فوق');
  assert.ok(Buffer.from(files['words.txt']).toString().includes('file w3.png'));
});

test('٨ لغات بلا مسافات: مسافة صاحب الكلمات تبقى ولا تُخترع غيرها، والكوريّة لا تُقطع كلمتها، والسطر يبقى بقدر حروفه لا «كلمة واحدة»', () => {
  const C = require('./_song-app.cjs').app({ video: true }).win.__omranSong.video.captions, same = (t) => assert.equal(C.glue(C.toks(t)), t, t);
  for (const t of ['我爱你 妈妈。谢谢你', 'こんにちは、世界。ありがとう', '나는 너를 사랑해', 'نور وجهك غلا (هلا)', 'يا منى يا هلا', 'hello 世界 friend', '我爱你妈妈']) same(t);
  assert.deepEqual([...C.toks('نور وجهك (يا هلا)')], ['نور', ' وجهك', ' (يا هلا)'], 'الردّة قطعة واحدة كما كانت');
  const ko = '사랑해 엄마 오늘도 고마워요 정말 많이 사랑해요 우리 엄마 언제나 곁에 있어줘서 고마워요', pk = C.pages(ko, 24);
  assert.ok(pk.length >= 2); assert.equal(pk.join(' '), ko, 'الصفحات تقطع عند المسافات'); for (const p of pk) for (const w of p.split(' ')) assert.ok(ko.split(' ').includes(w), 'كلمة كاملة: ' + w);
  const zh = '我爱你妈妈谢谢你一直在我身边', ar = 'نور وجهك غلا يا منى';
  assert.equal(C.count(ar), 5); assert.equal(C.count(zh), 7, 'كلّ حرفين وحدة قراءة'); assert.equal(C.count('hello 世界 friend'), 3); assert.equal(C.count(ko.split(' ').slice(0, 3).join(' ')), 3);
  assert.ok(C.hold(C.count(zh), 1) >= 9 - 1e-9 || C.hold(C.count(zh), 1) > C.hold(1, 1) + 5, 'السطر الصينيّ لا يختفي بعد ٤ ثوانٍ');
  const pz = C.pages('我爱你妈妈谢谢你一直在我身边我爱你妈妈谢谢你一直在我身边', 16); assert.ok(pz.length >= 2); assert.equal(pz.join(''), '我爱你妈妈谢谢你一直在我身边我爱你妈妈谢谢你一直在我身边', 'لا مسافة مخترعة بين الصفحات ولا داخلها');
});
