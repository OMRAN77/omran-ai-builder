// tests/song-relisten.test.cjs — v-song-relisten (أوّل أغانٍ حقيقيّة قيست، ٢٩ ديسمبر ٢٠٢٦: «شوف الفرق الصوت والكتابة»):
// المحرّك غنّى كلّ الكلمات في مواضعها، والتفريغ أسقط نافذة كاملة تبدأ بعزف (٢٥ث من راب، و٤٥ث من أغنية المالك)، فوُزّعت أسطرها بالتخمين.
// الفجوة يُعاد سماعها بقطع تُقصّ بالبايتات وتبدأ من مواضع أخرى، وما سُمع فيها يُدمج ويعطي الأسطر أزمنتها.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const S = require('../api/_lib/song-share.js');
const { cutter } = require('../api/_lib/song-cut.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const W = (s, t0, d) => s.split(' ').map((w, i) => ({ w, s: t0 + i * (d || 0.6) }));

/* MP3 مصنوع: إطارات MPEG1 الطبقة الثالثة 48k، كلّ إطار يحمل رقمه بعد رأسه (ليعرف البديل من أين قُصّت القطعة) */
const SEC = 1152 / 48000;
function fakeMp3(n, vbr) {
  const parts = [Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 20]), Buffer.alloc(20)];
  for (let i = 0; i < n; i++) { const bi = vbr && i % 2 ? 9 : 11, len = Math.floor(144 * [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192][bi] * 1000 / 48000), f = Buffer.alloc(len); f[0] = 0xff; f[1] = 0xfb; f[2] = (bi << 4) | 4; f.writeUInt32BE(i, 4); parts.push(f); }
  return Buffer.concat(parts);
}
const firstFrame = (b) => b.readUInt32BE(4);

test('١ القصّ بالبايتات: MP3 على حدود الإطارات (ثابت ومتغيّر)، وWAV على حدود العيّنات، وغيرهما بلا قصّ', () => {
  const b = fakeMp3(2000), c = cutter(b);
  assert.ok(c && Math.abs(c.dur - 2000 * SEC) < 1e-6);
  const p = c.cut(13, 41), k = Math.floor(13 / SEC);
  assert.equal(p.buf[0], 0xff); assert.equal(firstFrame(p.buf), k, 'تبدأ عند إطار كامل'); assert.ok(Math.abs(p.from - k * SEC) < 1e-9);
  assert.equal(p.buf.length, (Math.ceil(41 / SEC) - k) * 576); assert.equal(p.mime, 'audio/mpeg');
  assert.equal(c.cut(40, 99).buf.length, (2000 - Math.floor(40 / SEC)) * 576, 'آخر الملفّ');
  const v = cutter(fakeMp3(2000, true)), q = v.cut(13, 41);
  assert.equal(firstFrame(q.buf), k, 'المتغيّر: الموضع من عدّ الإطارات لا من النسبة'); assert.ok(cutter(q.buf), 'والقطعة نفسها ملفّ صحيح');
  /* WAV 16 بت أحاديّ 8000 */
  const head = Buffer.alloc(44); head.write('RIFF', 0, 'latin1'); head.writeUInt32LE(36 + 160000, 4); head.write('WAVEfmt ', 8, 'latin1'); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
  head.writeUInt32LE(8000, 24); head.writeUInt32LE(16000, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36, 'latin1'); head.writeUInt32LE(160000, 40);
  const w = cutter(Buffer.concat([head, Buffer.alloc(160000, 7)])), x = w.cut(2.5, 6);
  assert.equal(w.dur, 10); assert.equal(x.buf.length, 44 + 3.5 * 16000); assert.equal(x.from, 2.5); assert.equal(x.buf.readUInt32LE(40), 56000); assert.equal(x.buf.toString('latin1', 0, 4), 'RIFF');
  assert.equal(cutter(Buffer.alloc(5000, 1)), null); assert.equal(cutter(fakeMp3(10)), null); assert.equal(cutter('x'), null);
});

test('٢ الفجوات والقطع: قطع ٢٨ث كلّ ٧ث على طول الفجوة (لا من الصفر)، ثمانٍ على الأكثر موزّعةً على الفجوات، ولا دوران بلا نهاية', () => {
  const t = Object.assign([10, 20, 30, 65.3, 68.5, 92], {}); Object.defineProperty(t, 'heard', { value: [false, false, false, true, true, true] });
  assert.deepEqual(S.holesOf(t, 6, 144.3), [[0, 65.3]]);
  const p = S.piecesOf([[0, 65.3]], 144.3);
  assert.deepEqual(p.map((x) => x[0]), [3, 10, 17, 24, 31, 38, 45, 52], 'الصفر نافذة السماع الأوّل نفسها'); assert.ok(p.every((x) => x[1] - x[0] === 28));
  assert.deepEqual(S.piecesOf([[0, 30]], 131.5).map((x) => x[0]), [3, 10, 17, 24], 'فجوة قصيرة تُسمع من أربعة مواضع لا من واحد');
  assert.deepEqual(S.piecesOf([[40, 60]], 131.5).map((x) => x[0]), [38, 45, 52]);
  const all = Object.assign([1, 5, 9], {}); Object.defineProperty(all, 'heard', { value: [true, true, true] });
  assert.deepEqual(S.holesOf(all, 3, 60), [], 'كلّه مسموع: لا إعادة');
  const near = Object.assign([4, 6, 8, 10], {}); Object.defineProperty(near, 'heard', { value: [true, false, false, true] });
  assert.deepEqual(S.holesOf(near, 4, 60), [], 'فجوة أقصر من ٨ث لا تُعاد');
  assert.deepEqual(S.holesOf(null, 6, 150), [[0, 150]], 'لا توقيت أصلًا: الأغنية كلّها');
  const wide = S.piecesOf([[0, 150]], 150);
  assert.equal(wide.length, 8); assert.ok(wide[0][0] === 3 && wide[7][0] > 100 && wide.every((x, i) => !i || x[0] > wide[i - 1][0]), 'متباعدة على الأغنية كلّها');
  const tail = Object.assign([5, 9, 100, 110], {}); Object.defineProperty(tail, 'heard', { value: [true, true, false, false] });
  assert.deepEqual(S.holesOf(tail, 4, 140), [[9, 140]]); assert.ok(S.piecesOf([[9, 140]], 140).every((x) => x[1] <= 140 && x[1] - x[0] >= 5));
  /* ثلاث فجوات وثماني قطع: لكلّ فجوة نصيب — الأخيرة لا تسقط */
  const three = S.piecesOf([[0, 65.3], [100, 110], [118, 131]], 131.5);
  assert.equal(three.length, 8); assert.ok(three.some((x) => x[0] >= 96 && x[0] < 112) && three.some((x) => x[0] >= 114), JSON.stringify(three));
  /* مدّة أو حدود ليست أرقامًا (من ردّ الخدمة): لا قطع، ولا دوران */
  assert.deepEqual(S.piecesOf([[NaN, 50]], 100), []); assert.deepEqual(S.piecesOf([[10, NaN]], 100), []); assert.deepEqual(S.piecesOf([[0, Infinity]], Infinity), []); assert.equal(S.piecesOf([[0, 3e8]], 3e8).length, 8);
  assert.deepEqual(S.piecesOf([[0, 65.3]], 144.3, 0), []); assert.equal(S.piecesOf([[0, 65.3]], 144.3, 3).length, 3);
  /* فجوات التفريغ: ١٢ث بلا كلمة وفي الأغنية سطر لم يُسمع */
  const q = Object.assign([5, 9, 40, 44], {}); Object.defineProperty(q, 'heard', { value: [true, false, true, true] });
  assert.deepEqual(S.quietOf(q, 4, 60, W('ا ب', 5, 1).concat(W('ج د', 40, 1))), [[6, 40], [41, 60]]);
  assert.deepEqual(S.quietOf(all, 3, 60, W('ا ب', 5, 1)), [], 'كلّه مسموع: لا إعادة ولو صمت التفريغ'); assert.deepEqual(S.quietOf(null, 3, 60, []), []);
});

test('٣ الدمج: بترتيب الزمن؛ الكلمة نفسها من سماعين مرّة واحدة، والمكرّرة في سماع واحد تبقى', () => {
  const m = S.mergeWords([W('يا منى يا هلا', 33.7, 1), [{ w: 'يا', s: 33.9 }, { w: 'مني', s: 34.6 }, { w: 'نور', s: 38.3 }, { w: 'يا', s: 35.8 }, { w: 'x', s: NaN }, null]]);
  assert.deepEqual(m.map((x) => x.w), ['يا', 'مني', 'يا', 'هلا', 'نور'], 'يا ومنى/مني المكرّرتان مرّة، و«يا» الثانية كلمة أخرى'); assert.ok(m.every((x, i) => !i || x.s >= m[i - 1].s));
  const rep = S.mergeWords([W('يلا يلا يلا يلا قوموا', 10, 0.4), [{ w: 'نور', s: 50 }], null]);
  assert.deepEqual(rep.map((x) => x.w), ['يلا', 'يلا', 'يلا', 'يلا', 'قوموا', 'نور'], 'تكرار حقيقيّ سريع في السماع الأوّل لا يُحذف');
  assert.deepEqual(S.mergeWords(null), []);
});

const LINES = ['طلّي وعطّري المكان', 'عينك أمان وحنان', 'نبض الصالة يثور', 'فرحة تملا الزمان', 'يا منى يا هلا (هلا)', 'نور وجهك حلا (هلا)',
  'إيدك بكفه تدور', 'فرحة تلم الحضور', 'صوت الإيقاع يدق', 'كل ما فينا نور', 'يا منى يا هلا (هلا)', 'نور وجهك حلا (هلا)'];
const FIRST = [{ w: 'موسيقى', s: 0 }, { w: 'اشتركوا', s: 42.8 }, { w: 'في', s: 43.1 }, { w: 'القناة', s: 43.4 }]
  .concat(W('ايدك بكفة تدور', 65.3), W('فرحة لم الحظور', 68.5), W('صوت ليقع يديك', 73.1), W('كل ما فينا نور', 77.4), W('يا مني يا هلا هلا', 92), W('نور وجهك حلا', 96.2));
const TRUTH = W('طلي وعطري المكان', 20, 0.8).concat(W('عينك امان وحنان', 24, 0.8), W('نبض الصالة يثور', 27, 0.8), W('فرحة تملا الزمان', 30, 0.8), W('يا مني يا هلا هلا', 33.7, 0.8), W('نور وجهك حلا هلا', 38.3, 0.8));
/* بديل خدمة التفريغ: الملفّ كاملًا = ما سمعه السماع الأوّل فعلًا؛ والقطعة التي تبدأ بعزف طويل (قبل الثانية ١٠) لا تُسمع، وغيرها يُسمع ما فيه بأزمنة من أوّلها */
function service(o) {
  o = o || {}; const calls = [];
  const fn = async (u, init) => {
    const f = init.body.get('file'), b = Buffer.from(await f.arrayBuffer()), piece = f.name !== 'song.mp3', a = piece ? firstFrame(b) * SEC : 0, z = a + (b.length / 576) * SEC;
    calls.push({ u: String(u), name: f.name, a, z, auth: init.headers.Authorization, model: init.body.get('model') });
    if (o.tick) o.tick(calls.length);
    if (!piece) return o.first === 0 ? new Response('{}', { status: 500 }) : new Response(JSON.stringify({ duration: 144.3, words: FIRST.map((x) => ({ word: x.w, start: x.s })) }), { status: 200 });
    if (o.pieces === 0) return new Response('{}', { status: 429 });
    const words = a < 10 ? [{ word: 'اشتركوا', start: 8 }] : TRUTH.concat(FIRST.slice(4)).filter((x) => x.s >= a && x.s < z).map((x) => ({ word: x.w, start: Math.round((x.s - a) * 100) / 100 }));
    return new Response(JSON.stringify({ duration: z - a, words }), { status: 200 });
  };
  return { fn, calls };
}
const SONG = fakeMp3(Math.round(144.3 / SEC));
async function run(o, buf, opt) {
  const real = global.fetch, key = process.env.GROQ_API_KEY, s = service(o), err = console.error; process.env.GROQ_API_KEY = 'k'; global.fetch = s.fn; console.error = () => {};
  try { return { t: await S.timeLines(buf || SONG, 'audio/mpeg', LINES, opt), calls: s.calls }; }
  finally { global.fetch = real; console.error = err; if (key == null) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = key; }
}

test('٤ أغنية المالك: السماع الأوّل فوّت المقطع الأوّل، وإعادة السماع تعطي أسطره أزمنتها الحقيقيّة ولا يُخفى منها شيء', async () => {
  const { t, calls } = await run();
  assert.equal(calls[0].name, 'song.mp3'); assert.ok(calls.length >= 4 && calls.length <= 9, 'سماع أوّل ثمّ قطع محدودة: ' + calls.length);
  assert.ok(calls.slice(1).every((c) => c.name === 'piece.mp3' && c.z - c.a <= 28.1 && c.model === 'whisper-large-v3' && c.auth === 'Bearer k' && /groq\.com/.test(c.u)));
  assert.ok(calls.slice(1).some((c) => c.a < 10) && calls.slice(1).some((c) => c.a >= 14 && c.a <= 21), 'قطع تبدأ من مواضع مختلفة');
  assert.deepEqual(Array.from(t.heard), new Array(12).fill(true)); assert.deepEqual(Array.from(t.unsung), new Array(12).fill(false));
  [20, 24, 27, 30, 33.7, 38.3, 65.3].forEach((x, i) => assert.ok(Math.abs(t[i] - x) < 0.6, 'السطر ' + (i + 1) + ' عند ' + t[i] + ' لا ' + x));
  for (let i = 1; i < t.length; i++) assert.ok(t[i] >= t[i - 1], 'لا رجوع');
});

test('٥ لا يكسر شيئًا: بلا مفتاح، سماع أوّل فاشل، قطع مرفوضة، صيغة لا تُقصّ، ووقت ضيّق — التوقيت الأوّل كما هو أو لا توقيت', async () => {
  const key = process.env.GROQ_API_KEY; delete process.env.GROQ_API_KEY; assert.equal(await S.timeLines(SONG, 'audio/mpeg', LINES), null); if (key != null) process.env.GROQ_API_KEY = key;
  let r = await run({ first: 0 }); assert.equal(r.t, null); assert.equal(r.calls.length, 1);
  r = await run({ pieces: 0 }); assert.equal(r.calls.length, 5, 'حصّة الخدمة امتلأت (٤٢٩): موجة واحدة من أربع لا ثماني'); assert.ok(Math.abs(r.t[6] - 65.3) < 0.6); assert.deepEqual(Array.from(r.t.heard).slice(0, 6), new Array(6).fill(false)); assert.deepEqual(Array.from(r.t.unsung), new Array(12).fill(false));
  r = await run({}, Buffer.alloc(9000, 3)); assert.equal(r.calls.length, 1, 'لا قصّ = لا إعادة'); assert.ok(Math.abs(r.t[6] - 65.3) < 0.6);
  const now = Date.now; let add = 0; Date.now = () => now() + add;
  try { r = await run({ tick: (n) => { if (n === 1) add = 5000; } }, SONG, { budgetMs: 1 }); } finally { Date.now = now; }
  assert.equal(r.calls.length, 1, 'الوقت الباقي أقلّ من ٦ث: لا إعادة'); assert.ok(r.t && Math.abs(r.t[6] - 65.3) < 0.6);
});

test('٦ الخادم يعطي إعادة السماع وقتًا من ميزانيّة الدالّة، والقرار مسجّل', () => {
  assert.match(read('api/_lib/song.js'), /share\.timeLines\(out\.song\.buf, out\.song\.mime, lines, \{ budgetMs: left\(\) - 20000 \}\)/);
  assert.match(read('api/_lib/song-share.js'), /const PIECE = 28, STRIDE = 7, MAX_PIECES = 8, HOLE = 8, QUIET = 12;/);
  assert.match(read('knowledge/DECISIONS.md'), /v-song-relisten/); assert.match(read('knowledge/PITFALLS.md'), /v-song-relisten/);
});

test('٧ الجملة المختلَقة لا تثبّت سطرًا: كلمة واحدة لا تكفي لسطر من أربع كلمات، والنتيجة الأسوأ لا تُؤخذ', () => {
  const lines = ['دخلنا الساحة والكل يشهد', 'نمشي في الدرب وما نلتفت', 'عزمنا حديد وهمّتنا جبال', 'سجّل يا تاريخ هذي أفعالنا', 'راسنا مرفوع فوق السحاب'];
  const fake = [{ w: 'اشتركوا', s: 9 }, { w: 'في', s: 9.7 }, { w: 'القناة', s: 10.1 }];
  const real = W('عزمنا حديد وهمتنا جبال', 21, 0.5).concat(W('سجل يا تاريخ هذي افعالنا', 24.5, 0.5), W('راسنا مرفوع فوق السحاب', 28, 0.5));
  const t = S.alignLines(lines, fake.concat(real), 40);
  assert.deepEqual(Array.from(t.heard), [false, false, true, true, true], '«في» وحدها لا تجعل السطر الثاني مسموعًا عند الثانية ٩');
  assert.deepEqual(S.holesOf(t, 5, 40), [[0, 21]], 'فتبقى الفجوة كاملة لإعادة السماع'); assert.deepEqual(Array.from(t.unsung), new Array(5).fill(false));
  /* سطر قصير (ثلاث كلمات) تكفيه كلمة — التفريغ يخطئ الباقي كثيرًا */
  const short = S.alignLines(['يا هلا بالغالي', 'نورت الدار كلها', 'والفرحة تمّت بوجودك'], [{ w: 'هلا', s: 5 }].concat(W('نورت الدار كلها', 9, 0.5), W('والفرحة تمت بوجودك', 13, 0.5)), 20);
  assert.equal(short.heard[0], true);
  /* القصّ خارج الملفّ لا يعطي قطعة بزمن مغلوط، وWAV الممتدّ يحتفظ بتتمّة صيغته */
  const c = cutter(fakeMp3(Math.round(60 / SEC))); assert.equal(c.cut(70, 98), null); assert.equal(c.cut(30, 30), null); assert.ok(c.cut(55, 83).buf.length > 576);
  const fmt = Buffer.alloc(40); fmt.writeUInt16LE(0xFFFE, 0); fmt.writeUInt16LE(2, 2); fmt.writeUInt32LE(8000, 4); fmt.writeUInt32LE(32000, 8); fmt.writeUInt16LE(4, 12); fmt.writeUInt16LE(16, 14); fmt.writeUInt16LE(22, 16);
  const h = Buffer.alloc(12); h.write('RIFF', 0, 'latin1'); h.write('WAVE', 8, 'latin1'); const fh = Buffer.alloc(8); fh.write('fmt ', 0, 'latin1'); fh.writeUInt32LE(40, 4); const dh = Buffer.alloc(8); dh.write('data', 0, 'latin1'); dh.writeUInt32LE(0, 4);
  const w = cutter(Buffer.concat([h, fh, fmt, dh, Buffer.alloc(32000 * 20, 1)]));
  assert.ok(w && Math.abs(w.dur - 20) < 0.01, 'حجم بيانات صفر (WAV مبثوث) = إلى آخر الملفّ');
  const piece = w.cut(5, 10).buf; assert.equal(piece.readUInt32LE(16), 40); assert.equal(piece.readUInt16LE(20), 0xFFFE); assert.equal(piece.toString('latin1', 60, 64), 'data'); assert.equal(piece.readUInt32LE(64), 32000 * 5); assert.equal(piece.length, 68 + 32000 * 5);
  assert.equal(w.cut(25, 30), null);
});
