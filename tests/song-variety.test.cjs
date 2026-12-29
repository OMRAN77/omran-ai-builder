// tests/song-variety.test.cjs — v-song-variety: المشهد المدفوع يعود بلقطة أخرى لا بإطاراته نفسها (المالك: «الفيديو نفس المكان ينعاد»).
// باني أوامر الحلقة (loopArgs في js/app-46-song-video.js): عدد اللقطات لكلّ عدد مشاهد، القلب للمشهد وحده، حدّ التقريب، إغلاق الدورة، والطول المعلن = الإطارات المطلوبة.
const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./_song-app.cjs');

const FPS = 24, F = 18, ZOOM = 1.2;
const TALL = { w: 720, h: 1280 }, WIDE = { w: 1280, h: 720 };
const V = () => app({ video: true }).win.__omranSong.video;
/** يفكّ أوامر الحلقة: كلّ مدخل بملفّه وإطاره (مقاس الملء، القصّ، القلب) وجزئه من المشهد، وكلّ تداخل بإزاحته */
function read(r) {
  const a = [...r.args], fc = a[a.indexOf('-filter_complex') + 1], files = a.filter((x, i) => a[i - 1] === '-i');
  const ins = fc.split(';').filter((x) => /^\[\d+:v\]/.test(x)).map((x, i) => {
    const m = /^\[(\d+):v\]fps=24,scale=(\d+):(\d+):force_original_aspect_ratio=increase,crop=(\d+):(\d+)(?::([^,:]+):([^,:]+))?(,hflip)?,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=1,trim=start_frame=(\d+):end_frame=(\d+),setpts=PTS-STARTPTS\[(a0|b\d+)\]$/.exec(x);
    assert.ok(m, 'شكل المدخل: ' + x); assert.equal(Number(m[1]), i);
    return { file: files[i], sw: +m[2], sh: +m[3], cw: +m[4], ch: +m[5], x: m[6] || '', y: m[7] || '', flip: !!m[8], from: +m[9], to: +m[10], look: x.slice(x.indexOf(',scale=') + 1, x.indexOf(',setsar')) };
  });
  const fades = fc.split(';').filter((x) => x.includes('xfade=')).map((x) => { const m = /^\[a(\d+)\]\[b(\d+)\]xfade=transition=fade:duration=([\d.]+):offset=([\d.]+)\[a(\d+)\]$/.exec(x); assert.ok(m, 'شكل التداخل: ' + x); return { dur: +m[3], off: +m[4] }; });
  return { fc, files, ins, fades, frames: Number(a[a.indexOf('-frames:v') + 1]), map: a[a.indexOf('-map') + 1] };
}
const frames = (t) => Math.floor((t - 0.1) * FPS);

test('١ عدد اللقطات: مشهد واحد ← أربع (وبلا كلمات لقطتان: المسار الأثقل)، مشهدان ← لقطتان لكلّ واحد، وثلاثة وأربعة كما هي', () => {
  const v = V(), files = (n, words) => read(v.loopArgs(Array(n).fill(10), TALL, words)).files.join(' ');
  assert.equal(files(1, true), 'c1.mp4 c1.mp4 c1.mp4 c1.mp4 c1.mp4'); assert.equal(files(2, true), 'c1.mp4 c2.mp4 c1.mp4 c2.mp4 c1.mp4');
  assert.equal(files(3, true), 'c1.mp4 c2.mp4 c3.mp4 c1.mp4'); assert.equal(files(4, true), 'c1.mp4 c2.mp4 c3.mp4 c4.mp4 c1.mp4');
  assert.equal(files(1, false), 'c1.mp4 c1.mp4 c1.mp4'); assert.equal(files(2, false), files(2, true)); assert.equal(files(4, false), files(4, true));
  for (const [n, words, shots] of [[1, true, 4], [2, true, 4], [3, true, 3], [4, true, 4], [1, false, 2], [2, false, 4], [3, false, 3]]) {
    const r = v.loopArgs(Array(n).fill(10), WIDE, words), p = read(r);
    assert.equal(r.shots, shots, n + ' مشاهد'); assert.equal(p.ins.length, shots + 1, 'مدخل لكلّ لقطة ومدخل الإغلاق'); assert.equal(p.fades.length, shots); assert.equal(p.map, '[a' + shots + ']');
    assert.ok(p.ins.length <= 5, 'لا مدخل فوق ما يحمله تركيب أربعة مشاهد');
  }
  /* ثلاثة مشاهد فأكثر: لا قلب ولا تقريب */
  for (const n of [3, 4]) read(v.loopArgs(Array(n).fill(10), TALL, true)).ins.forEach((x) => { assert.equal(x.look, 'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280'); });
});

test('٢ اللقطات تختلف: كلّ لقطة تخالف التي قبلها والتي بعدها في الاتّجاه (حتّى عند رجوع الدورة)، ولا لقطتان بإطار واحد', () => {
  const v = V();
  for (const d of [TALL, WIDE]) for (const n of [1, 2]) {
    const p = read(v.loopArgs(Array(n).fill(10), d, true)), shots = p.ins.slice(0, -1);
    assert.deepEqual(shots.map((x) => x.flip), n === 1 ? [false, true, false, true] : [false, false, true, true]);
    if (n === 1) shots.forEach((x, i) => assert.notEqual(x.flip, shots[(i + 1) % shots.length].flip, 'جارتان باتّجاه واحد'));
    const seen = new Set(shots.map((x) => x.file + ' ' + x.look)); assert.equal(seen.size, shots.length, 'لقطتان متطابقتان');
    /* المقرَّبتان على جهتين من المشهد: لا شيء يُقصّ في كلّ اللقطات */
    const near = shots.filter((x) => x.x); assert.deepEqual(near.map((x) => x.x), ['0', 'iw-ow']);
    assert.equal(shots[0].look, 'scale=' + d.w + ':' + d.h + ':force_original_aspect_ratio=increase,crop=' + d.w + ':' + d.h, 'الأولى كما وُلّدت');
  }
  const lean = read(v.loopArgs([10], TALL, false)).ins; assert.deepEqual([lean[0].flip, lean[1].flip, !!lean[1].x], [false, true, true]);
});

test('٣ التقريب لا يتجاوز الحدّ، والقصّ بمقاس الفيديو دائمًا وداخل الصورة', () => {
  const v = V();
  for (const d of [TALL, WIDE]) for (const n of [1, 2, 3, 4]) for (const words of [true, false]) read(v.loopArgs(Array(n).fill(10), d, words)).ins.forEach((x) => {
    assert.deepEqual([x.cw, x.ch], [d.w, d.h]);
    assert.ok(x.sw >= d.w && x.sh >= d.h && x.sw <= Math.ceil(d.w * ZOOM) && x.sh <= Math.ceil(d.h * ZOOM), 'تقريب ' + x.sw + 'x' + x.sh);
    assert.equal(x.sw % 2 + x.sh % 2, 0); assert.equal(Math.abs(x.sw / d.w - x.sh / d.h) < 0.01, true, 'النسبة محفوظة');
    assert.equal(!!x.x, x.sw > d.w, 'موضع القصّ للمقرَّبة وحدها (والباقي في الوسط)');
    if (x.x) { assert.ok(x.x === '0' || x.x === 'iw-ow'); const k = /^\(ih-oh\)\*(0?\.\d+)$/.exec(x.y); assert.ok(k && Number(k[1]) > 0 && Number(k[1]) < 1, x.y); }
  });
});

test('٤ القلب للمشهد وحده: أمر الكلمات لا قلب فيه ولا قصّ، والكلمات تُركَّب فوق الحلقة في مكانها', () => {
  const v = V(), loop = read(v.loopArgs([10], TALL, true));
  assert.ok(loop.fc.includes('hflip')); assert.ok(!/overlay|words|png/.test(loop.fc), 'الحلقة مشاهد فقط');
  for (const d of [TALL, WIDE]) {
    const y = v.band({ shape: d === WIDE ? 'wide' : 'tall' }, d).y, fin = v.finalArgs(60, true, y).join(' ');
    assert.ok(fin.includes('[0:v][1:v]overlay=0:' + y + ':eof_action=repeat')); assert.ok(!/hflip|crop=|scale=/.test(fin), 'لا شيء يمسّ الصورة بعد وضع الكلمات');
  }
  assert.ok(!/hflip|crop=|scale=/.test(v.finalArgs(60, false, 0).join(' ')));
});

test('٥ الدورة تُغلق بلا قطع: آخر تداخل يدخل في أوّل اللقطة الأولى بإطارها نفسه، والحلقة تبدأ بعده مباشرة', () => {
  const v = V();
  for (const d of [TALL, WIDE]) for (const n of [1, 2, 3, 4]) for (const words of [true, false]) {
    const p = read(v.loopArgs(Array(n).fill(10), d, words)), first = p.ins[0], close = p.ins[p.ins.length - 1];
    assert.equal(close.file, first.file); assert.equal(close.look, first.look, 'الإغلاق بلقطة البداية نفسها');
    assert.equal(first.from, close.from + F, 'الحلقة تبدأ عند نهاية التداخل'); assert.equal(close.to - close.from, F + 2, 'إطاران زيادة: xfade لا ينقصه إطار');
    assert.ok(Math.abs(p.fades[p.fades.length - 1].off * FPS - (p.frames - F)) < 0.01, 'آخر تداخل ينتهي عند آخر إطار');
  }
});

test('٦ الطول المعلن = الإطارات المطلوبة = مجموع اللقطات ناقصًا تداخلاتها، وكلّ إزاحة على إطار، ولا إطار خارج المشهد', () => {
  const v = V();
  for (const durs of [[10], [10.02], [5.5], [10, 10], [10.04, 6], [8, 10, 5], [10, 10, 10, 10]]) for (const words of [true, false]) {
    const r = v.loopArgs(durs, TALL, words), p = read(r), shots = p.ins.slice(0, -1);
    assert.equal(r.len, p.frames / FPS); assert.equal(p.frames, shots.reduce((s, x) => s + x.to - x.from, 0) - (shots.length - 1) * F, durs.join('+'));
    let len = shots[0].to - shots[0].from;
    p.fades.forEach((f, i) => {
      assert.ok(Math.abs(f.dur * FPS - F) < 0.01); assert.ok(Math.abs(f.off * FPS - (len - F)) < 0.01, 'الإزاحة على إطار'); assert.ok(len - F >= (i ? p.fades[i - 1].off * FPS + F : 0) - 0.01, 'تداخلان لا يتراكبان');
      if (i < shots.length - 1) len = len - F + shots[i + 1].to - shots[i + 1].from;
    });
    assert.equal(len, p.frames);
    p.ins.forEach((x) => { const all = frames(durs[Number(x.file.slice(1, -4)) - 1]); assert.ok(x.from >= 0 && x.to <= all && x.to - x.from >= F + 2, x.file + ' ' + x.from + '-' + x.to + ' من ' + all); });
  }
  /* مشهد واحد بعشر ثوانٍ: أربع لقطات في نحو نصف دقيقة قبل أن تعود الأولى (كانت تسع ثوانٍ) */
  const one = v.loopArgs([10], TALL, true); assert.ok(one.len > 29 && one.len < 37, String(one.len)); assert.ok(v.loopArgs([10], TALL, false).len > 14);
});

test('٧ المقرَّبة ثلثا المشهد (القطع لا يقع على اللحظة نفسها)، والمشهد القصير يبقى كاملًا', () => {
  const v = V(), all = frames(10), p = read(v.loopArgs([10], TALL, true)).ins;
  assert.deepEqual(p.slice(0, 4).map((x) => [x.from, x.to]), [[F, all], [0, all], [Math.round(all / 3), all], [0, Math.round(all * 2 / 3)]]);
  const short = frames(3), s = read(v.loopArgs([3], TALL, true)).ins; assert.ok(short < F * 6);
  assert.deepEqual(s.slice(0, 4).map((x) => [x.from, x.to]), [[F, short], [0, short], [0, short], [0, short]]);
});

test('٨ التركيب يستعمل الباني نفسه: الحلقة بخمسة مداخل للمشهد الواحد، والكلمات في أمر آخر بلا قلب، والشريط لا يرجع', async () => {
  const run = async (words, n) => {
    const a = app({ video: true }), v = a.win.__omranSong.video, execs = []; let on = null;
    v.draw = async () => new Blob([Buffer.alloc(50)]);
    v.engine = async () => ({ on: (k, f) => { on = f; }, writeFile: async () => {}, readFile: async () => new Uint8Array(30000), terminate() {}, exec: async (args) => { execs.push([...args]); if (args.length === 3) { on({ message: 'Duration: 00:00:' + (args[2] === 'song.bin' ? '40.00' : '10.00') + ', start' }); return 1; } ['00:00:02.00', '00:00:20.00'].forEach((t) => on({ message: 'time=' + t })); return 0; } });
    const pct = []; await v.assemble({ shape: 'tall', words, title: 'ع', lines: words ? [{ t: 'سطر أوّل', s: 4 }, { t: 'سطر ثاني', s: 9 }] : [] }, Array(n).fill(new Blob([Buffer.alloc(9)])), new Blob([Buffer.alloc(9)]), (x) => pct.push(x));
    return { loop: execs.find((x) => x[x.length - 1] === 'loop.mp4'), fin: execs.find((x) => x[x.length - 1] === 'out.mp4'), pct };
  };
  const w = await run(true, 1); assert.equal(w.loop.filter((x) => x === '-i').length, 5); assert.ok(w.loop.join(' ').includes('hflip')); assert.ok(!w.fin.join(' ').includes('hflip'));
  assert.ok(w.fin.join(' ').includes('overlay=0:' + Math.round(1280 * 0.62) + ':'), 'شريط الكلمات في مكانه'); assert.ok(w.pct.length > 2 && w.pct.every((x, i) => !i || x >= w.pct[i - 1]) && w.pct[w.pct.length - 1] <= 99);
  const q = await run(false, 1); assert.equal(q.loop.filter((x) => x === '-i').length, 3); assert.ok(q.fin.join(' ').includes('-c:v copy'));
  const two = await run(true, 2); assert.equal(two.loop.filter((x, i) => two.loop[i - 1] === '-i').join(' '), 'c1.mp4 c2.mp4 c1.mp4 c2.mp4 c1.mp4');
});

test('٩ فيديو رُكّب قبل التنويع: «ركّبه مرّة ثانية مجّانًا» يعيد تركيبه من مشاهده بلا نداء مدفوع ثمّ يختفي؛ وثلاثة مشاهد أو غلاف أو فيديو جديد بلا زرّ', async () => {
  const { until, AR } = require('./_song-app.cjs'), bytes = (n) => new Blob([Buffer.alloc(n, 7)]);
  const boot = (o) => {
    const vid = Object.assign({ v: 1, id: 'svA', state: 'vdone', from: 'sdA', title: 'خ', type: 'shela', lines: [], shape: 'tall', words: false, clips: 1, mixed: 1, tasks: ['T1'], bytes: 40000 }, o);
    const a = app({ video: true, projects: [{ id: 'p', messages: [{ role: 'assistant', content: '🎵', cards: { kind: 'song', song: { id: 'sdA', state: 'done', from: 'sgA', title: 'خ', type: 'shela', lines: [] } } }, { role: 'assistant', content: 'x', cards: { kind: 'song', song: vid } }] }] });
    const v = a.win.__omranSong.video; a.mixes = []; v.engine = async () => ({ terminate() {} }); v.assemble = async (c, parts) => { a.mixes.push(parts.length); return bytes(40000); };
    a.idb['song-sdA'] = bytes(5000); a.idb['song-svA'] = bytes(40000); for (let i = 1; i <= vid.clips; i++) a.idb['song-svA-' + i] = bytes(30000);
    a.vid = () => a.state.projects[0].messages[1].cards.song; return a;
  };
  for (const clips of [1, 2]) {
    const a = boot({ clips, mixed: clips }), b = a.card(a.vid()).btn(AR.svidRemix); assert.ok(b, 'زرّ مجّانيّ لفيديو قديم بـ' + clips); assert.ok(!/\d/.test(b.textContent), 'بلا سعر');
    assert.ok(a.card(a.vid()).btn(AR.svidMore), '«زيد مشهد» يبقى'); b.fire('click'); await until(() => a.mixes.length === 1 && a.vid().state === 'vdone', 'رُكّب');
    assert.deepEqual(a.mixes, [clips]); assert.equal(a.vid().cut, 2); assert.deepEqual(a.calls.filter((c) => /minimax-create/.test(c.url)), [], 'لا دفع');
    assert.equal(a.card(a.vid()).btn(AR.svidRemix), undefined, 'بعد التركيب الجديد لا زرّ');
  }
  assert.equal(boot({ clips: 3, mixed: 3 }).card(boot({ clips: 3, mixed: 3 }).vid()).btn(AR.svidRemix), undefined, 'ثلاثة مشاهد لا تتغيّر');
  const cover = boot({ still: 'pcX', clips: 0, mixed: 0 }); assert.equal(cover.card(cover.vid()).btn(AR.svidRemix), undefined, 'فيديو الغلاف لا يتغيّر');
  const fresh = boot({ cut: 2 }); assert.equal(fresh.card(fresh.vid()).btn(AR.svidRemix), undefined);
  const busy = boot({ task: 'T9' }); assert.equal(busy.card(busy.vid()).btn(AR.svidRemix), undefined, 'مشهد جديد في الطريق');
});
