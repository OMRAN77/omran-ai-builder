// tests/song-video.test.cjs — v-song-video: «فيديو للأغنية» (js/app-46-song-video.js): الجمل، أوامر التركيب، الدفع مرّة، الاستئناف، الفشل، و١٤ لغة
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const { app, J, framed, until, AR, VSRC, read } = require('./_song-app.cjs');
const LANGS = ['bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh'];
const LINES = [{ t: 'سطر أوّل', s: 4 }, { t: 'سطر ثاني', s: 9 }, { t: 'سطر أوّل', s: 14 }];
const bytes = (n) => new Blob([Buffer.alloc(n, 7)]);
const convo = (extra) => [{ id: 'p', messages: [{ role: 'user', content: 'سوّ شيلة' }, { role: 'assistant', content: '🎵', cards: { kind: 'song', song: { id: 'sdA', state: 'done', from: 'sgA', title: 'خيل زايد', type: 'shela', lines: LINES } } }].concat(extra || []) }];
/** خادم المحرّك الوهميّ: قبول، ثمّ «يعمل» مرّة، ثمّ جاهز */
const good = () => { let n = 0; return (c) => (c.op === 'minimax-create' ? J({ task_id: 'T' + (++n) }) : c.op === 'minimax-status' ? (c.n = (good.k = (good.k || 0) + 1), good.k % 2 ? J({ status: 'RUNNING' }) : J({ status: 'SUCCEEDED', output: ['https://cdn/x.mp4'] })) : c.url.startsWith('/api/video-download') ? new Response(Buffer.alloc(30000, 5)) : null); };
function boot(o) {
  o = o || {}; good.k = 0;
  const a = app(Object.assign({ video: true, projects: convo(o.extra), server: good() }, o)), V = a.win.__omranSong.video;
  a.V = V; a.mixes = []; a.loads = 0; if (!o.noSong) a.idb['song-sdA'] = bytes(5000);
  V.engine = async () => { a.loads++; if (o.engineDown) throw new Error('wasm'); return { terminate() {} }; };
  V.assemble = async (c, parts, song, pct) => { a.mixes.push({ n: parts.length, words: c.words, shape: c.shape, song: song.size }); pct(50); if (o.mixFail && a.mixes.length <= o.mixFail) throw new Error('mix'); return bytes(40000); };
  a.vid = () => { const all = []; a.state.projects.forEach((p) => p.messages.forEach((m) => { if (m.cards && m.cards.song && m.cards.song.v) all.push(m.cards.song); })); return all.pop(); };
  a.n = (op) => a.calls.filter((c) => c.op === op).length;
  return a;
}
const start = (a, desc) => { a.V.open('sdA', desc === undefined ? 'خيل تركض' : desc); a.card(a.vid()).btn(AR.svidMake).fire('click'); };

test('١ جمل المحادثة: فيديو لأغنيته يُفهم بوصفه، وغيرها لا', () => {
  const { V } = boot(), ask = (s) => { const q = V.ask(s); return q && [q.named, q.desc]; };
  for (const [s, named, desc] of [['سو لها فيديو خيل تركض', false, 'خيل تركض'], ['سوّ فيديو للأغنية', true, ''], ['ابي فيديو للشيلة فيه صقور وخيل في الصحراء', true, 'صقور وخيل في الصحراء'], ['ركّب على الأغنية فيديو بحر وقت الغروب', true, 'بحر وقت الغروب'],
    ['سوّ لي فيديو على هذي الأغنية عن دبي', true, 'دبي'], ['سو لهالأغنية فيديو نجوم', true, 'نجوم'], ['حط لها فيديو يطلع فيه رجال يرقصون العيالة', false, 'رجال يرقصون العيالة'], ['أضيف لها فيديو', false, ''], ['حوّلها فيديو', false, ''],
    ['make a video for the song with horses', true, 'horses'], ['turn it into a music video', false, '']]) assert.deepEqual(ask(s), [named, desc], s);
  for (const s of ['اصنع فيديو للأغنية', 'أنشئ فيديو لهذه الأغنية', 'ابي اسوي فيديو للأغنية', 'ابغاك تسوي لها فيديو', 'ممكن فيديو للأغنية', 'سو لها مقطع فيديو', 'سو ڤيديو للأغنية', 'حول الأغنية إلى فيديو', 'سوي الأغنية فيديو', 'turn the song into a video', 'i want a video for the song',
    'ممكن تسوي لها فيديو؟', 'can you make a video for the song?', 'سو فيديو للأغنية هذي', 'سو فيديو للأغنية اللي سويتها', 'سو لها فيديو لو سمحت', 'make a video for the song please', 'سو لها فيديو شكرا', 'سو لها فيديو الله يعافيك', 'make a video for the song, thank you so much']) assert.equal((ask(s) || [])[1], '', s);
  assert.deepEqual(ask('سو لها فيديو خيلٍ تركض لو سمحت'), [false, 'خيلٍ تركض']);
  for (const s of ['create a video for this product', 'make video for this photo: a cat', 'ابي فيديو عليه شعار شركتي', 'سو فيديو له موسيقى هادية وفيه بحر', 'ابي فيديو للنشيد الوطني الإماراتي', 'ابي فيديو للأغنية القديمة حق محمد عبده', 'ابي فيديو للأغنية من يوتيوب', 'ابي فيديو للأغنية الي نزلت امس', 'make a video for the song of umm kulthum', 'make a video for the song Shape of You',
    'سو فيديو خيل تركض', 'سوّ فيديو لأغنية الأماكن', 'كيف أسوي فيديو للأغنية؟', 'سوي فيديو أغنية لأمي', 'الفيديو حق الأغنية حلو', 'سوّ شيلة عن الخيل']) assert.equal(ask(s), null, s);
  const sp = (s) => { const x = V.split(s); return x && [x.song, x.desc]; };
  assert.deepEqual(sp('سوّ شيلة عن الخيل مع فيديو فيه خيل تركض'), ['سوّ شيلة عن الخيل', 'خيل تركض']); assert.deepEqual(sp('سوّ أغنية لأمي ومعها فيديو'), ['سوّ أغنية لأمي', '']);
  assert.deepEqual(sp('سوي شيلة عن زايد مع فيديو خيل تركض في الصحراء'), ['سوي شيلة عن زايد', 'خيل تركض في الصحراء']); assert.deepEqual(sp('سوّ أغنية مع فيديو لأمي'), ['سوّ أغنية لأمي', '']); assert.equal(sp('سو أغنية لمحل صور وفيديو'), null);
  assert.deepEqual(sp('سو أغنية وفيديو عن دبي'), ['سو أغنية عن دبي', 'دبي']); assert.deepEqual(sp('سوي أغنية لأمي وابي معها فيديو فيه ورد'), ['سوي أغنية لأمي', 'ورد']); assert.equal(sp('make a song about chess and video games'), null);
  assert.deepEqual(sp('لحّن هذي الكلمات مع فيديو:\nسطر أوّل\nسطر ثاني'), ['لحّن هذي الكلمات:\nسطر أوّل\nسطر ثاني', '']); assert.equal(sp('سوّ أغنية لأمي'), null);
});

test('٢ «سوّ لها فيديو» بعد الأغنية يفتح البطاقة بوصفه بلا نداء ولا خصم؛ وبعد شيء آخر أو مع مرفق يبقى لغيرها', () => {
  const a = boot(); assert.equal(a.win.omranSongSend('سوّ لها فيديو خيل تركض'), true);
  const ms = a.state.projects[0].messages; assert.equal(ms.length, 4); assert.equal(ms[2].content, 'سوّ لها فيديو خيل تركض'); assert.equal(ms[3]._sys, 'song');
  const v = a.vid(); assert.deepEqual([v.state, v.desc, v.shape, v.words, v.from, v.title], ['vform', 'خيل تركض', 'tall', true, 'sdA', 'خيل زايد']); assert.deepEqual(a.calls, []);
  const other = [{ role: 'user', content: 'ارسم صقر' }, { role: 'assistant', content: 'صورة' }];
  const b = boot({ extra: other }); assert.equal(b.win.omranSongSend('سوّ لها فيديو'), false, 'الضمير للصورة'); assert.equal(b.win.omranSongSend('سوّ فيديو للأغنية'), true);
  assert.equal(boot({ atts: [{ isImage: true }] }).win.omranSongSend('سوّ فيديو للأغنية'), false);
  const e = boot(); e.win.__chatEditRequest = { projectId: 'p', index: 0 }; assert.equal(e.win.omranSongSend('سوّ لها فيديو'), false);
  for (const mode of ['cc', 'image', 'agent']) { const x = boot(); if (mode === 'agent') x.win.__agentModeOn = true; else x.win.__omMode = mode; assert.equal(x.win.omranSongSend('سو فيديو للأغنية'), false, mode); }
  /* أغنية أحدث لم تُلحَّن بعد: الفيديو لها لا للقديمة، وبطاقته تأتي بعدها */
  const w = boot({ extra: [{ role: 'user', content: 'سوّ أغنية لأمي' }, { role: 'assistant', content: 'x', cards: { kind: 'song', song: { id: 'sgB', state: 'form', lyrics: 'سطر أوّل جميل', type: 'gulf', voice: 'male', mood: 'happy' } } }] });
  assert.equal(w.win.omranSongSend('سو لها فيديو ورد'), true); assert.equal(w.vid(), undefined); assert.equal(w.song('form').video, 'ورد'); assert.ok(w.card(w.song('form')).textContent.includes(AR.svidAfter));
  const none = app({ video: true }); assert.equal(none.win.omranSongSend('سوّ فيديو للأغنية'), false, 'لا أغنية = المسار القائم');
});

test('٣ زرّ الأغنية يفتح بطاقة واحدة تسأل، والسعر على الزرّ من الخادم (والمالك بلا سعر)', () => {
  const a = boot(), done = a.song('done'); a.card(done).btn(AR.svidBtn).fire('click'); a.card(done).btn(AR.svidBtn).fire('click');
  assert.equal(a.state.projects[0].messages.length, 3, 'لا تتكرّر'); const c = a.card(a.vid());
  assert.ok(c.textContent.includes(AR.svidAsk)); assert.match(c.btn(AR.svidMake).textContent, /55/); assert.deepEqual(a.calls, []);
  const o = boot({ owner: true }); o.V.open('sdA'); assert.ok(!/55/.test(o.card(o.vid()).btn(AR.svidMake).textContent));
  start(a, ''); assert.equal(a.vid().err, AR.svidEDesc); assert.equal(a.n('minimax-create'), 0);
});

test('٤ المسار كاملًا: دفعة واحدة، رقم المهمّة محفوظ قبل السؤال عنها، والمشهد والناتج على الجهاز بلا بايتات في المحادثة', async () => {
  let atStatus = null; const g = good();
  const a = boot({ server: (c) => { if (c.op === 'minimax-status' && !atStatus) atStatus = Object.assign({}, a.vid()); return g(c); } });
  start(a); await until(() => a.vid().state === 'vdone', 'جاهز');
  const b = a.calls.find((c) => c.op === 'minimax-create').body; assert.equal(a.n('minimax-create'), 1); assert.equal(b.confirmed, true); assert.equal(b.ratio, '720:1280'); assert.equal(b.durationSeconds, 10);
  assert.ok(b.promptText.startsWith('خيل تركض\n') && /captions/.test(b.promptText) && /Emirates/.test(b.promptText)); assert.equal(atStatus.task, 'T1'); assert.equal(atStatus.state, 'vgen');
  const id = a.vid().id; assert.equal((await a.idb['song-' + id + '-1']).size, 30000); assert.equal((await a.idb['song-' + id]).size, 40000); assert.deepEqual(a.mixes, [{ n: 1, words: true, shape: 'tall', song: 5000 }]);
  const m = a.state.projects[0].messages[2]; assert.equal(m._sys, undefined, 'وسم المحتوى المولَّد'); assert.equal(m.content, '🎬 خيل زايد'); assert.ok(!/data:|base64|blob:/.test(JSON.stringify(m)) && JSON.stringify(m).length < 900);
  assert.deepEqual(Object.keys(a.ls), []); assert.ok(a.calls.some((c) => c.url.startsWith('/api/video-download')));
});

test('٥ لا خصم إن لم يمكن إكمالها: محرّك التركيب لا يعمل، أو الأغنية ليست على الجهاز، أو بلا دخول', async () => {
  const a = boot({ engineDown: true }); start(a); await until(() => a.vid().err, 'خطأ'); assert.equal(a.vid().err, AR.svidEEngine); assert.equal(a.n('minimax-create'), 0); assert.equal(a.vid().desc, 'خيل تركض');
  const b = boot({ noSong: true }); start(b); await until(() => b.vid().err, 'خطأ'); assert.equal(b.vid().err, AR.songGone); assert.equal(b.n('minimax-create'), 0);
  const c = boot({ token: '' }); start(c); assert.equal(c.log.login, 1); assert.deepEqual(c.calls, []);
});

test('٦ رفض الخادم: نصّ من عندنا، والوصف يبقى، ولا محاولة ثانية من نفسها', async () => {
  for (const [st, body, has] of [[403, { error: 'video_subscribers' }, 'plansWhyVideoSubs'], [402, { error: 'points_insufficient' }, 'plansWhyPoints'], [429, { error: 'video_cooldown', retryAfter: 100 }, 'axVideoCooldown'], [422, { error: 'video_rejected', reason: 'real_person' }, 'vidRealPerson'],
    [422, { error: 'video_rejected', message_ar: 'MiniMax' }, 'vidRejected'], [503, { error: 'unavailable' }, 'svcPaused'], [503, { error: 'video_busy' }, 'vidBusy'], [401, { error: 'auth_required' }, AR.songELogin]]) {
    const a = boot({ server: () => J(body, st) }); start(a); await until(() => a.vid().err, body.error);
    assert.equal(a.vid().state, 'vform'); assert.equal(a.vid().err, has); assert.equal(a.vid().desc, 'خيل تركض'); assert.equal(a.n('minimax-create'), 1); assert.ok(!a.card(a.vid()).textContent.includes('MiniMax'));
  }
  const f = boot({ server: (c) => (c.op === 'minimax-create' ? J({ task_id: 'T' }) : J({ status: 'FAILED' })) }); start(f); await until(() => f.vid().err, 'فشل'); assert.deepEqual([f.vid().state, f.vid().err, f.vid().task], ['vform', AR.svidEFail, '']);
  const g = boot({ server: () => new Response('Bad gateway', { status: 504 }) }); start(g); await until(() => g.vid().err, 'بوّابة'); assert.equal(g.vid().err, AR.svidELost, 'لا نقول «رصيدك ما راح» ونحن لا نعرف');
  const l = boot({ server: () => new Error('net') }); start(l); await until(() => l.vid().err, 'انقطع'); assert.equal(l.vid().err, AR.svidELost); assert.equal(l.n('minimax-create'), 1);
});

test('٧ التركيب تعثّر: المشهد محفوظ ويُعاد بلا دفع ثانٍ، ويُنزَّل وحده', async () => {
  const a = boot({ mixFail: 1 }); start(a); await until(() => a.vid().err, 'تعثّر'); assert.deepEqual([a.vid().state, a.vid().err], ['vmix', AR.svidEMix]);
  const c = a.card(a.vid()); c.btn(AR.svidClip).fire('click'); await until(() => a.log.saved.length, 'نُزّل'); assert.equal(a.log.saved[0], 'خيل زايد.mp4');
  c.btn(AR.svidRemix).fire('click'); await until(() => a.vid().state === 'vdone', 'رُكّب'); assert.equal(a.n('minimax-create'), 1); assert.equal(a.mixes.length, 2);
});

test('٨ إعادة الفتح: الجهاز الذي دفع يكمل بالمهمّة نفسها، وجهاز آخر لا يسأل، والمعلّق من التركيب يُعاد مجّانًا', async () => {
  const card = (o) => [{ role: 'assistant', content: 'x', cards: { kind: 'song', song: Object.assign({ v: 1, id: 'svA', state: 'vgen', task: 'T9', t0: Date.now(), from: 'sdA', title: 'خ', type: 'shela', lines: LINES, shape: 'wide', words: false, clips: 0 }, o) } }];
  const a = boot({ extra: card() }); a.ls.aiapp_song_svA = '1'; a.card(a.vid()); await until(() => a.vid().state === 'vdone', 'أُكمل'); assert.equal(a.n('minimax-create'), 0); assert.ok(a.calls.filter((c) => c.op === 'minimax-status').every((c) => /task_id=T9$/.test(c.url)));
  const b = boot({ extra: card() }); b.card(b.vid()); await new Promise((r) => setTimeout(r, 20)); assert.deepEqual(b.calls, []); assert.equal(b.vid().state, 'vgen');
  const old = boot({ extra: card({ t0: Date.now() - 3600e3 }) }); old.card(old.vid()); assert.deepEqual([old.vid().state, old.vid().err, old.vid().task], ['vgen', AR.songOffline, 'T9'], 'المهمّة المدفوعة لا تُنسى بالعمر');
  const m = boot({ extra: card({ state: 'vmix', task: '', clips: 1 }) }); m.idb['song-svA-1'] = bytes(30000); m.card(m.vid()).btn(AR.svidRemix).fire('click'); await until(() => m.vid().state === 'vdone', 'رُكّب'); assert.deepEqual(m.calls, []);
  /* النتيجة لم تصل: «شوف النتيجة» تسأل ولا تدفع */
  const n = boot({ extra: card(), server: () => J({ error: 'x' }, 500) }); n.ls.aiapp_song_svA = '1'; n.card(n.vid()); await until(() => n.vid().err, 'لم تصل'); assert.equal(n.vid().state, 'vgen'); assert.ok(n.card(n.vid()).btn(AR.songCheck)); assert.equal(n.n('minimax-create'), 0);
});

test('٩ زيد مشهد: كلّ مشهد بضغطته، والمشاهد كلّها تُركَّب، والحدّ أربعة، والرجوع بلا خسارة', async () => {
  const a = boot(); start(a); await until(() => a.vid().state === 'vdone', '١');
  a.card(a.vid()).btn(AR.svidMore).fire('click'); assert.ok(a.card(a.vid()).textContent.includes(AR.svidAskMore)); a.card(a.vid()).btn(AR.svidBack).fire('click'); assert.equal(a.vid().state, 'vdone');
  for (let i = 2; i <= 4; i++) { a.card(a.vid()).btn(AR.svidMore).fire('click'); a.vid().desc = 'مشهد ' + i; a.card(a.vid()).btn(AR.svidMore).fire('click'); await until(() => a.vid().state === 'vdone' && a.vid().clips === i && a.mixes.length === i, String(i)); await new Promise((r) => setTimeout(r, 5)); }
  assert.deepEqual(a.mixes.map((x) => x.n), [1, 2, 3, 4]); assert.equal(a.n('minimax-create'), 4); assert.equal(a.card(a.vid()).btn(AR.svidMore), undefined);
});

test('١٠ «سوّ شيلة مع فيديو»: الأغنية أوّلًا، ثمّ بطاقة الفيديو بوصفها — والفيديو لا يُدفع من نفسه', async () => {
  const a = boot({ projects: null, server: (c) => (c.op === 'write' ? J({ title: 'الخيل', lyrics: 'سطر أوّل جميل\nسطر ثاني جميل' }) : c.op === 'create' ? framed({ title: 'الخيل', lines: LINES, ack: 1, type: 'shela' }) : J({ ok: true })) });
  assert.equal(a.win.omranSongSend('سوّ شيلة عن الخيل مع فيديو فيه خيل تركض'), true); await until(() => a.song().state === 'form', 'كُتبت');
  assert.ok(a.card(a.song()).textContent.includes(AR.svidAfter)); a.card(a.song()).btn(AR.songMake).fire('click'); await until(() => a.vid(), 'بطاقة الفيديو');
  assert.deepEqual([a.vid().state, a.vid().desc, a.vid().type], ['vform', 'خيل تركض', 'shela']); await new Promise((r) => setTimeout(r, 20)); assert.equal(a.n('minimax-create'), 0);
  assert.equal(a.state.projects[0].messages[1].cards.song.video, '', 'اللحن الثاني لا يفتحها ثانية');
});

test('١١ أوامر التركيب: مدد على الإطار وناتج محدّد العدد (xfade كان يدور بلا نهاية)، والكلمات في وقتها', async () => {
  const { V } = boot(), d = { w: 720, h: 1280 };
  for (const n of [1, 2, 3, 4]) {
    const shots = n < 3 ? 4 : n; // v-song-variety: المشهد والمشهدان يعودان بلقطات أخرى (المقرَّبتان ثلثا المشهد) — tests/song-variety
    const r = V.loopArgs(Array(n).fill(10.02), d, true), fc = r.args[r.args.indexOf('-filter_complex') + 1], frames = Number(r.args[r.args.indexOf('-frames:v') + 1]);
    assert.equal(r.args.filter((x) => x === '-i').length, shots + 1); assert.equal(frames, n < 3 ? 2 * 238 + 2 * 159 - 4 * 18 : n * 238 - n * 18, 'كلّ لقطة ناقصةً تداخلها'); assert.equal(r.len, frames / 24);
    const ends = [...fc.matchAll(/start_frame=(\d+):end_frame=(\d+)/g)].map((x) => x[2] - x[1]), offs = [...fc.matchAll(/duration=([\d.]+):offset=([\d.]+)/g)]; assert.equal(offs.length, shots);
    let len = ends[0]; offs.forEach((o, i) => { assert.ok(Math.abs(Number(o[2]) * 24 - (len - 18)) < 0.01, 'الإزاحة على إطار'); len = len - 18 + ends[i + 1]; }); assert.ok(len >= frames, 'لا إطار ناقص'); assert.equal(fc.split('tpad=').length, shots + 2);
  }
  assert.ok(V.finalArgs(60, false, 0).join(' ').includes('-c:v copy')); const w = V.finalArgs(60, true, 800).join(' '); assert.ok(w.includes('overlay=0:800') && w.includes('-map 2:a:0') && w.includes('-t 60 '));
  const q = V.cues({ title: 'ع', lines: LINES }, 40); assert.deepEqual([...q].map((x) => x.t), ['', 'ع', '', 'سطر أوّل', 'سطر ثاني', 'سطر أوّل', '']);
  const tie = V.cues({ lines: [5, 10, 10, 18, 24].map((x, i) => ({ t: 'س' + i, s: x })) }, 40), pos = {}; tie.reduce((t, x) => { if (x.t) pos[x.t] = Math.round(t); return t + x.d; }, 0); assert.deepEqual(pos, { س0: 5, س1: 10, س2: 14, س3: 18, س4: 24 }, 'زمنان متساويان لا يؤخّران ما بعدهما');
  let at = 0; const when = {}; q.forEach((x) => { if (x.t && !(x.t in when)) when[x.t] = at; at += x.d; }); assert.ok(Math.abs(when['سطر أوّل'] - 4) < 0.05 && Math.abs(when['سطر ثاني'] - 9) < 0.05); assert.ok(at >= 40);
});

test('١٢ التركيب الحقيقيّ بمحرّك وهميّ: صورة واحدة للسطر المكرّر، ويُغلق المحرّك دائمًا', async () => {
  const run = async (rc) => {
    const a = app({ video: true }), V = a.win.__omranSong.video, files = {}, execs = []; let killed = 0, on = null;
    V.draw = async () => bytes(50);
    V.engine = async () => ({ on: (k, f) => { on = f; }, writeFile: async (n, d) => { files[n] = d; }, readFile: async () => new Uint8Array(30000), terminate: () => { killed++; }, exec: async (args) => { execs.push(args); if (args.length === 3) { on({ message: 'Duration: 00:00:' + (args[2] === 'song.bin' ? '40.00' : '10.00') + ', start' }); return 1; } on({ message: 'time=00:00:05.00' }); return rc; } });
    const pct = []; let out = null, err = null; try { out = await V.assemble({ shape: 'tall', words: true, title: 'ع', lines: LINES }, [bytes(9)], bytes(9), (p) => pct.push(p)); } catch (e) { err = e; }
    return { files, execs, killed, pct, out, err };
  };
  const ok = await run(0); assert.equal(ok.out.type, 'video/mp4'); assert.equal(Object.keys(ok.files).filter((n) => /^w\d+\.png$/.test(n)).length, 4); assert.equal(ok.killed, 1); assert.ok(ok.pct.every((p, i) => !i || p >= ok.pct[i - 1]));
  const txt = Buffer.from(ok.files['words.txt']).toString(); assert.ok(txt.startsWith('ffconcat version 1.0\n') && !/[\u0600-\u06ff]/.test(txt));
  const bad = await run(1); assert.match(bad.err.message, /^mix 1/); assert.equal(bad.killed, 1);
});

test('١٣ ١٤ لغة: كلّ نصّ موجود وغير مترجَم ناقصًا، بلا اسم مزوّد، وبـtextContent وحده', () => {
  const used = [...new Set((VSRC + read('js/app-45-song.js')).match(/'svid[A-Z][A-Za-z]*'/g))].map((x) => x.slice(1, -1)).sort(); assert.equal(used.length, 32);
  const rows = read('js/app-03-i18n-data.js').split('\n').filter((l) => l.includes('/* v-song-video: ')).map((r) => new Function('return {' + r + '}')()); assert.equal(rows.length, 2); const EN = rows[1];
  const all = rows.concat(LANGS.map((l) => { const c = vm.createContext({ I18N: { [l]: {} } }); vm.runInContext(read('i18n/' + l + '.js').split('\n').filter((x) => x.startsWith('/* v-song-video ')).join('\n'), c); return c.I18N[l]; }));
  all.forEach((d, i) => { assert.deepEqual(Object.keys(d).sort(), used); for (const k of used) { assert.ok(d[k].trim()); if (i !== 1) assert.notEqual(d[k], EN[k]); } assert.ok(!/minimax|hailuo|ffmpeg|gemini|google|claude/i.test(JSON.stringify(d))); });
  assert.ok(!/innerHTML/.test(VSRC)); assert.ok(require('../api/_lib/bundle-core.js').LATE_PARTS.indexOf('app-46-song-video.js') > require('../api/_lib/bundle-core.js').LATE_PARTS.indexOf('app-45-song.js'));
});

test('١٤ المشهد المدفوع لا يضيع: تنزيل تعثّر بعد ساعة، ومساحة ممتلئة، وفيديو سابق وراء تركيب متعثّر', async () => {
  let down = true; const a = boot({ server: (c) => (c.op === 'minimax-create' ? J({ task_id: 'T1' }) : c.op === 'minimax-status' ? J({ status: 'SUCCEEDED', output: ['https://cdn/x.mp4'] }) : down ? new Response('', { status: 502 }) : new Response(Buffer.alloc(30000, 5))) });
  start(a); await until(() => a.vid().err, 'تعثّر'); a.vid().t0 = Date.now() - 3600e3; a.card(a.vid()).btn(AR.songCheck).fire('click'); await until(() => !a.vid().err, 'يسأل'); await until(() => a.vid().err, 'تعثّر ثانية');
  assert.deepEqual([a.vid().state, a.vid().task, a.vid().err], ['vgen', 'T1', AR.songOffline]); down = false; await new Promise((r) => setTimeout(r, 10)); a.card(a.vid()).btn(AR.songCheck).fire('click'); await until(() => a.vid().state === 'vdone', 'وصل'); assert.equal(a.n('minimax-create'), 1);

  /* انقطاع الخدمة بعد التسليم لا يمحو المهمّة */
  const o = boot({ extra: [{ role: 'assistant', content: 'x', cards: { kind: 'song', song: { v: 1, id: 'svO', state: 'vgen', task: 'T7', got: 1, err: 'x', t0: Date.now(), from: 'sdA', lines: LINES, clips: 0 } } }], server: () => J({ error: 'unavailable' }, 503) }); o.card(o.vid()).btn(AR.songCheck).fire('click'); await until(() => o.vid().err === 'svcPaused', 'متوقّفة'); assert.deepEqual([o.vid().state, o.vid().task], ['vgen', 'T7']);

  const b = boot({ idbDown: true }); start(b); await until(() => b.vid().state === 'vdone', 'جاهز'); assert.ok(b.card(b.vid()).textContent.includes(AR.svidUnsaved)); assert.deepEqual([...b.vid().tasks], ['T1']);
  /* صفحة جديدة بلا الملفّ: يُطلب من مهمّته نفسها بلا دفع */
  const c = boot({ extra: [{ role: 'assistant', content: 'x', cards: { kind: 'song', song: JSON.parse(JSON.stringify(b.vid())) } }] }); good.k = 1; const cc = c.card(c.vid()); await until(() => cc.btn(AR.svidRemix), 'زرّ مجّانيّ'); cc.btn(AR.svidRemix).fire('click'); await until(() => c.mixes.length === 1 && c.vid().state === 'vdone', 'استُرجع'); assert.equal(c.n('minimax-create'), 0); assert.ok(c.idb['song-' + c.vid().id + '-1']);

  const d = boot(); start(d); await until(() => d.vid().state === 'vdone', '١'); const okMix = d.V.assemble; d.V.assemble = async () => { throw new Error('mem'); };
  d.card(d.vid()).btn(AR.svidMore).fire('click'); d.vid().desc = 'بحر'; d.card(d.vid()).btn(AR.svidMore).fire('click'); await until(() => d.vid().err, 'تعثّر'); d.card(d.vid()).btn(AR.svidBack).fire('click');
  assert.equal(d.vid().state, 'vdone'); assert.ok(d.card(d.vid()).btn(AR.svidRemix), 'المشهد المدفوع الجديد ما زال يُركَّب مجّانًا'); d.V.assemble = okMix; await new Promise((r) => setTimeout(r, 10)); d.card(d.vid()).btn(AR.svidRemix).fire('click'); await until(() => d.vid().mixed === 2, '٢'); assert.equal(d.n('minimax-create'), 2);
  assert.ok(d.card(d.vid()).btn(AR.svidMore));
});

test('١٥ المجّانيّ يُقال له قبل تنزيل محرّك التركيب، وصاحب «صور وفيديو» يمرّ', async () => {
  const a = boot(), opened = []; a.win.__omranPlan = 'free'; a.win.__omranMediaStatus = {}; a.win.omranOpenPlans = (w, t) => opened.push(w + ':' + t); start(a); assert.equal(a.vid().err, 'plansWhyVideoSubs'); assert.deepEqual([opened, a.loads, a.calls.length], [['subs:media'], 0, 0]);
  const b = boot(); b.win.__omranPlan = 'free'; b.win.__omranMediaStatus = { mix: { active: true } }; start(b); await until(() => b.vid().state === 'vdone', 'مرّ');
});

test('١٦ صوت واحد في اللحظة: ما يوقف الأغنية يوقف الفيديو، وتشغيل الفيديو لا يوقف نفسه', async () => {
  const a = boot(); a.ctx.stopAllSpeaking = () => a.win.omranSongPause(); start(a); await until(() => a.vid().state === 'vdone', 'جاهز');
  const v = a.card(a.vid()).all((e) => e.tagName === 'VIDEO')[0]; let n = 0; v.paused = false; v.pause = () => { n++; v.paused = true; };
  v.fire('play'); v.fire('play'); assert.equal(n, 0); a.win.omranSongPause(); assert.equal(n, 1); assert.ok(v.getAttribute('aria-label'));
});

test('١٧ المزامنة: نسخة قديمة من جهاز آخر لا تمحو الفيديو المدفوع ولا مهمّته، والجهاز الآخر يرى الجاهز', () => {
  const src = read('js/app-04-i18n-state.js'), body = src.slice(src.indexOf('function __chatsMergeServer('), src.indexOf('\n}\n/* v376: تنزيل نسخة السيرفر') + 2);
  const run = (state, server) => new Function('state', '__swallow', 'saveState', 'renderHistory', 'renderAll', 'buildChatList', 'server', 'chatsDeletedIds', body + '\n; return __chatsMergeServer(server, []);')(state, () => {}, () => {}, () => {}, () => {}, () => {}, server, () => []);
  const card = (o) => ({ role: 'assistant', content: 'قول لي', cards: { kind: 'song', song: Object.assign({ v: 1, id: 'svA', state: 'vform', clips: 0 }, o) } }), proj = (c, more) => [{ id: 'p_1', messages: [{ role: 'user', content: 'س' }, card(c)].concat(more || []) }];
  const got = (st) => st.projects[0].messages[1].cards.song, extra = [{ role: 'user', content: 'هلا' }];
  const phone = { projects: proj({ state: 'vdone', clips: 1 }) }; assert.equal(run(phone, proj({}, extra)), true); assert.equal(got(phone).state, 'vdone'); assert.equal(phone.projects[0].messages.length, 3);
  const busy = { projects: proj({ state: 'vgen', task: 'T' }) }; run(busy, proj({}, extra)); assert.equal(got(busy).task, 'T'); run(busy, proj({ state: 'vdone', clips: 3 }, extra)); assert.equal(got(busy).task, 'T');
  const laptop = { projects: proj({}) }; assert.equal(run(laptop, proj({ state: 'vdone', clips: 1 })), true); assert.equal(got(laptop).state, 'vdone'); assert.equal(run(laptop, proj({ state: 'vdone', clips: 1 })), false, 'لا إعادة رسم بلا جديد');
  for (const o of [{ state: 'vgen', task: 'T' }, { state: 'vmix', clips: 1, tasks: ['T'], err: 'x' }]) { const l = { projects: proj(o) }; assert.equal(run(l, proj({ state: 'vdone', clips: 1, mixed: 1, tasks: ['T'] })), true); assert.equal(got(l).state, 'vdone', 'جهاز رآها وهي ' + o.state); }
});
