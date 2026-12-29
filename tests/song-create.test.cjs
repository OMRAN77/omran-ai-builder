// tests/song-create.test.cjs — v-song: «لحّن كلماتي» على الخادم (api/_lib/song.js). KV في الذاكرة ومحرّك مزيّف — لا شبكة.
// يحرس المال قبل كلّ شيء: ٢٠ نقطة مرّة واحدة لكلّ معرّف، وردّ كامل لكلّ ما لم يصل، ولا نصّ مزوّد في أيّ ردّ.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const Module = require('module');

const lib = path.join(__dirname, '..', 'api', '_lib');
const abs = (n) => path.join(lib, n);
const MP3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(700 * 1024, 7)]);

/** عالم صغير: kv بأعمار، نقاط، ومحرّك يردّ ما نقول. الحقيقيّ: song.js وsong-share.js وimage-hold.js و_videoFail.js. */
function world(o) {
  o = Object.assign({ balance: 100, user: 'sara' }, o);
  const store = new Map(), log = { spends: 0, refunds: 0, engine: [], cost: 0 };
  const W = { store, log, get balance() { return o.balance; } };
  const kv = {
    kvGetRaw: async (k) => (store.has(k) ? store.get(k) : null),
    kvGetJSON: async (k) => (store.has(k) ? JSON.parse(store.get(k)) : null),
    kvSetRaw: async (k, v) => { store.set(k, String(v)); return 'OK'; },
    kvSetIfAbsent: async (k, v) => { if (o.kvDown) throw new Error('kv down'); if (store.has(k)) return false; store.set(k, String(v)); return true; },
    kvDel: async (k) => { store.delete(k); },
    kvIncr: async (k) => { const n = Number(store.get(k) || 0) + 1; store.set(k, String(n)); return n; },
    kvIncrBy: async (k, n) => { const v = Number(store.get(k) || 0) + n; store.set(k, String(v)); return v; },
    kvDecrBy: async (k, n) => { const v = Number(store.get(k) || 0) - n; store.set(k, String(v)); return v; },
    kvExpire: async () => {},
    kvPipeline: async (cmds) => cmds.map((c) => {
      if (c[0] === 'ZADD') { const z = JSON.parse(store.get(c[1]) || '{}'); z[c[3]] = Number(c[2]); store.set(c[1], JSON.stringify(z)); return 1; }
      if (c[0] === 'ZREMRANGEBYSCORE') { const z = JSON.parse(store.get(c[1]) || '{}'); for (const k in z) if (z[k] <= Number(c[3])) delete z[k]; store.set(c[1], JSON.stringify(z)); return 0; }
      if (c[0] === 'ZRANGE') return Object.keys(JSON.parse(store.get(c[1]) || '{}'));
      if (c[0] === 'ZREM') { const z = JSON.parse(store.get(c[1]) || '{}'); delete z[c[2]]; store.set(c[1], JSON.stringify(z)); return 1; }
      if (c[0] === 'DEL') { let n = 0; c.slice(1).forEach((k) => { if (store.delete(k)) n++; }); return n; }
      return 1;
    }),
  };
  const points = {
    COSTS: { song: 20 }, isOwnerUsername: (u) => u === 'boss',
    verifyPointsToken: (t) => (t === 'T' ? o.user : null),
    canAfford: async (u, st) => u === 'boss' || o.balance >= st[0][1],
    requireConfirmation: (b, c, l) => (b.confirmed ? null : { status: 428, payload: { error: 'confirm_required', cost: c, label: l } }),
    spendPoints: async (u, n) => { if (u === 'boss') return { ok: true, owner: true }; if (o.balance < n) return { ok: false, points: o.balance }; o.balance -= n; log.spends++; return { ok: true, points: o.balance }; },
    refundPoints: async (u, n, pay) => { assert.ok(pay, 'نوع الخصم يُمرَّر'); o.balance += n; log.refunds++; },
  };
  const usage = { checkAndConsumeCustom: async (t, a, b, bucket, lim) => (bucket === 'song-create' ? ((log.tries = (log.tries || 0) + 1) > (o.triesMax || lim) ? { allowed: false, reason: 'limit' } : { allowed: true }) : o.writeGate || { allowed: true, username: o.user, remaining: 5 }), refundCustom: async () => { log.writeBack = (log.writeBack || 0) + 1; } };
  const mocks = {
    [abs('kv.js')]: kv, [abs('points.js')]: points, [abs('_usage.js')]: usage,
    [abs('cost-meter.js')]: { addCost: async (u, c) => { log.cost += c; } },
    [abs('media-purge.js')]: { setIfAbsentWithRoom: (k, key, v, ttl) => kv.kvSetIfAbsent(key, v, ttl) },
  };
  const saved = {}, files = ['song.js', 'song-share.js', 'image-hold.js', 'kv.js', 'points.js', '_usage.js', 'cost-meter.js', 'media-purge.js'].map(abs);
  files.forEach((f) => { saved[f] = require.cache[f]; delete require.cache[f]; });
  Object.keys(mocks).forEach((f) => { const m = new Module(f); m.exports = mocks[f]; m.loaded = true; require.cache[f] = m; });
  const env = { GEMINI_API_KEY: process.env.GEMINI_API_KEY, GROQ_API_KEY: process.env.GROQ_API_KEY, SONG: process.env.SONG, SONG_CAP_CENTS: process.env.SONG_CAP_CENTS };
  process.env.GEMINI_API_KEY = 'k'; delete process.env.GROQ_API_KEY; delete process.env.SONG; delete process.env.SONG_CAP_CENTS;
  Object.assign(process.env, o.env || {});
  const realFetch = global.fetch, realErr = console.error;
  console.error = () => {};
  global.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (/flash/.test(url)) {
      log.text = (log.text || 0) + 1;
      const text = typeof o.text === 'function' ? o.text(body) : (o.text === undefined ? { refuse: '', title: '', sections: null } : o.text);
      if (text && text.raw) return new Response(JSON.stringify(text.raw));
      if (text === null) return new Response('{}', { status: 500 });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(text) }] } }] }));
    }
    log.engine.push({ url, body, key: init.headers['x-goog-api-key'] });
    const r = o.engine ? await o.engine(log.engine.length, W) : null;
    if (r) return new Response(JSON.stringify(r.body), { status: r.status });
    return new Response(JSON.stringify({ steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: '# x' }, { type: 'audio', mime_type: 'audio/mpeg', data: MP3.toString('base64') }] }] }));
  };
  W.song = require(abs('song.js')); W.hold = require(abs('image-hold.js')); W.points = points; W.kv = kv;
  W.call = async (op, body) => {
    const out = { headers: {}, chunks: [] };
    const res = {
      headersSent: false, setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; }, status(c) { out.code = c; return this; },
      json(x) { out.json = x; this.headersSent = true; }, write(b) { this.headersSent = true; out.chunks.push(Buffer.from(b)); }, end() { this.headersSent = true; }, send(b) { out.chunks.push(Buffer.from(b)); },
    };
    await W.song({ method: 'POST', query: { op }, headers: {}, body: Object.assign({ token: 'T' }, body) }, res);
    out.raw = Buffer.concat(out.chunks);
    if (out.raw.length) { const nl = out.raw.indexOf(10); out.meta = JSON.parse(out.raw.subarray(0, nl)); out.mp3 = out.raw.subarray(nl + 1); }
    return out;
  };
  W.close = () => {
    global.fetch = realFetch; console.error = realErr;
    files.forEach((f) => { if (saved[f]) require.cache[f] = saved[f]; else delete require.cache[f]; });
    Object.keys(env).forEach((k) => { if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; });
    Object.keys(o.env || {}).forEach((k) => { if (!(k in env)) delete process.env[k]; });
  };
  return W;
}
async function inWorld(o, fn) { const w = world(o); try { await fn(w); } finally { w.close(); } }
const JOB = 'a1b2c3d4e5f6a1b2c3d4e5f6';
const LYR = 'يا أمي يا نور البيت\nيا ريحة العود والطيب\nسلامتك يا الغالية\nوكل عام وأنتي بخير';
const good = { job: JOB, confirmed: true, lyrics: LYR, type: 'gulf', voice: 'female', mood: 'love' };

test('١ أغنية ناجحة: ٢٠ نقطة مرّة واحدة، والردّ إطار (سطر JSON ثمّ mp3) والكلمات كلمات المستخدم', async () => {
  await inWorld({}, async (w) => {
    const r = await w.call('create', good);
    assert.equal(r.code, 200); assert.equal(r.headers['x-song'], '1');
    assert.ok(r.mp3.equals(MP3), 'البايتات كما أنتجها المحرّك');
    assert.ok(Math.max(...r.chunks.map((c) => c.length)) <= 512 * 1024, 'قطع لا جسم واحد');
    assert.equal(r.meta.lines.length >= 4, true); assert.equal(r.meta.lines[0].t, 'يا أمي يا نور البيت');
    assert.equal(w.balance, 80); assert.equal(w.log.spends, 1); assert.equal(w.log.refunds, 0); assert.equal(w.log.cost, 0.1);
    const e = w.log.engine[0];
    assert.match(e.url, /\/interactions$/); assert.equal(e.body.model, 'lyria-4'); assert.deepEqual(e.body.response_modalities, ['audio', 'text']);
    assert.ok(!e.url.includes('key='), 'المفتاح في الرأس لا في الرابط');
    assert.match(e.body.input, /أغنية خليجية/); assert.match(e.body.input, /مغنية إماراتية/); assert.match(e.body.input, /\[Verse\]\nيا أمي/);
    assert.equal(w.store.has(w.song.lockKey('sara')), false, 'القفل يُفكّ');
  });
});

test('٢ المعرّف نفسه مرّتين = نتيجة محفوظة لا دفع ثانٍ ولا توليد ثانٍ', async () => {
  await inWorld({}, async (w) => {
    const a = await w.call('create', good), b = await w.call('create', good);
    assert.equal(b.json.state, 'done'); assert.equal(b.json.id, a.meta.id);
    assert.equal(w.log.spends, 1); assert.equal(w.log.engine.length, 1);
    const s = await w.call('status', { job: JOB });
    assert.equal(s.json.state, 'done'); assert.equal(s.json.lines.length, a.meta.lines.length);
  });
});

test('٣ كلّ فشل يردّ النقاط كاملة مرّة واحدة، وبرمز لا بنصّ المزوّد', async () => {
  const cases = [
    [{ status: 400, body: { error: { message: 'The prompt was blocked: prohibited_content (Google)' } } }, 422, 'song_blocked', 0],
    [{ status: 200, body: { steps: [{ type: 'model_output', content: [{ type: 'text', text: 'no' }] }] } }, 422, 'song_blocked', 10],
    [{ status: 400, body: { error: { code: 'recitation', message: 'Request blocked due to copyright/recitation content.' } } }, 422, 'song_copy', 0],
    [{ status: 429, body: { error: { message: 'Gemini quota exceeded' } } }, 503, 'unavailable', 0],
    [{ status: 500, body: { error: { message: 'internal lyria' } } }, 503, 'unavailable', 0],
  ];
  for (const [engine, code, error, spent] of cases) {
    await inWorld({ engine: async () => engine }, async (w) => {
      const r = await w.call('create', good);
      assert.equal(r.code, code); assert.deepEqual(r.json, { error });
      assert.equal(w.balance, 100); assert.equal(w.log.refunds, 1); assert.equal(w.log.cost, 0);
      const cap = [...w.store.keys()].find((k) => k.startsWith('db/song/spent/'));
      assert.equal(Number(w.store.get(cap)), spent, 'السقف يُردّ إلّا لما حاسبنا عليه المزوّد');
      const j = await w.call('status', { job: JOB });
      assert.equal(j.json.state, 'failed'); assert.equal(j.json.error, error);
      assert.equal((await w.hold.settleStale('sara', { points: w.points, kv: w.kv, now: Date.now() + 3600e3 })).refunded, 0, 'الكنس لا يردّ ثانية');
    });
  }
});

test('٤ مهلة أو شبكة: ردّ كامل والسقف يبقى محجوزًا (ربّما حوسبنا)', async () => {
  await inWorld({ engine: async () => { throw new Error('timeout'); } }, async (w) => {
    const r = await w.call('create', good);
    assert.equal(r.code, 503); assert.equal(w.balance, 100); assert.equal(w.log.refunds, 1);
  });
});

test('٥ رفض شكل الطلب (٤٠٠ ليس حجبًا): الصيغة الأقدم مرّة واحدة بالنموذج نفسه، وخصم واحد', async () => {
  await inWorld({ engine: async (n) => (n === 1 ? { status: 400, body: { error: { message: 'Unknown name "response_modalities"' } } }
    : { status: 200, body: { candidates: [{ content: { parts: [{ text: 'x' }, { inlineData: { mimeType: 'audio/mpeg', data: MP3.toString('base64') } }] } }] } }) }, async (w) => {
    const r = await w.call('create', good);
    assert.equal(r.code, 200); assert.ok(r.mp3.equals(MP3)); assert.equal(w.log.engine.length, 2);
    assert.match(w.log.engine[1].url, /\/models\/lyria-4:generateContent$/); assert.equal(w.log.spends, 1);
  });
});

test('٦ لا خصم قبل القرار: بلا دخول، بلا تأكيد، بلا كلمات، رصيد ناقص، مفتاح غائب، موقوف، سقف اليوم، KV معطّل', async () => {
  await inWorld({}, async (w) => {
    assert.equal((await w.call('create', Object.assign({}, good, { token: 'bad' }))).code, 401);
    assert.equal((await w.call('create', Object.assign({}, good, { confirmed: false }))).code, 428);
    assert.equal((await w.call('create', Object.assign({}, good, { lyrics: ' ،، ' }))).json.error, 'song_no_lyrics');
    assert.equal((await w.call('create', Object.assign({}, good, { lyrics: 'كلمة '.repeat(500) }))).json.error, 'song_too_long');
    assert.equal((await w.call('create', Object.assign({}, good, { job: '../x' }))).json.error, 'bad_job');
    assert.equal(w.log.spends + w.log.engine.length, 0);
  });
  await inWorld({ balance: 5 }, async (w) => {
    const r = await w.call('create', good);
    assert.equal(r.code, 402); assert.deepEqual(r.json, { error: 'points_insufficient', needed: 20 }); assert.equal(w.log.engine.length, 0);
    assert.equal(w.log.text, undefined, 'لا نداء فاحص مدفوع بلا رصيد'); assert.equal(w.log.tries, undefined);
  });
  for (const [env, error] of [[{ GEMINI_API_KEY: '' }, 'unavailable'], [{ SONG: 'off' }, 'unavailable'], [{ SONG_CAP_CENTS: '0' }, 'song_full'], [{ SONG_CAP_CENTS: '9' }, 'song_full']]) {
    await inWorld({ env }, async (w) => { const r = await w.call('create', good); assert.equal(r.code, 503); assert.equal(r.json.error, error); assert.equal(w.log.spends + w.log.engine.length, 0); });
  }
  await inWorld({ kvDown: true }, async (w) => { assert.equal((await w.call('create', good)).code, 503); assert.equal(w.log.spends, 0); });
});

test('٧ أغنية واحدة في اللحظة لكلّ حساب: الثانية «مشغول» بلا خصم، والأولى تكمل', async () => {
  let release; const gate = new Promise((r) => { release = r; });
  await inWorld({ engine: async () => { await gate; return null; } }, async (w) => {
    const first = w.call('create', good);
    for (let i = 0; i < 5000 && !w.log.engine.length; i++) await new Promise((r) => setImmediate(r));
    const second = await w.call('create', Object.assign({}, good, { job: 'b'.repeat(24) }));
    assert.equal(second.code, 429); assert.equal(second.json.error, 'song_busy');
    assert.equal((await w.call('status', { job: JOB })).json.state, 'running');
    release(); assert.equal((await first).code, 200); assert.equal(w.log.spends, 1);
  });
});

test('٨ لم تصل الأغنية إلى الجهاز (لا ack): نقاطها ترجع وحدها؛ ومع ack يثبت الخصم', async () => {
  await inWorld({}, async (w) => {
    const r = await w.call('create', good); assert.equal(r.meta.ack, 1);
    assert.equal((await w.hold.settleStale('sara', { points: w.points, kv: w.kv, now: Date.now() + 10 * 60e3 })).refunded, 0, 'نسخة الاسترجاع حيّة: لا نقاط وأغنية معًا');
    const o = { points: w.points, kv: w.kv, now: Date.now() + 61 * 60e3 };
    assert.equal((await w.hold.settleStale('sara', o)).points, 20); assert.equal(w.balance, 100);
    assert.equal((await w.hold.settleStale('sara', o)).refunded, 0);
  });
  await inWorld({}, async (w) => {
    await w.call('create', good); await w.call('ack', { job: JOB });
    assert.equal((await w.hold.settleStale('sara', { points: w.points, kv: w.kv, now: Date.now() + 90 * 60e3 })).refunded, 0); assert.equal(w.balance, 80);
  });
});

test('٩ المالك: لا خصم ولا تذكرة ولا سؤال', async () => {
  await inWorld({ user: 'boss' }, async (w) => {
    const r = await w.call('create', Object.assign({}, good, { confirmed: undefined }));
    assert.equal(r.code, 200); assert.equal(w.log.spends, 0); assert.equal(r.meta.ack, undefined);
  });
});

test('١٠ القرآن لا يُلحَّن: بالعلامات والآيات محلّيًّا، وبالفاحص — قبل أيّ خصم', async () => {
  await inWorld({ text: { refuse: 'quran' } }, async (w) => {
    for (const lyrics of ['﴿إنا أعطيناك﴾ وكلام بعدها طويل', 'قُلْ هُوَ اللَّهُ أَحَدٌ اللَّهُ الصَّمَدُ', LYR]) {
      const r = await w.call('create', Object.assign({}, good, { lyrics, job: 'c' + String(lyrics.length).padStart(20, '0') }));
      assert.equal(r.code, 422); assert.equal(r.json.error, 'song_quran');
    }
    assert.equal(w.log.spends + w.log.engine.length, 0);
    assert.equal(w.song.isQuran('يا رب صلّ على النبي محمد'), false); assert.equal(w.song.isQuran(LYR), false);
  });
});

test('١١ الفاحص يشكّل ويقسّم ولا يغيّر كلمة: ما خالف نصّ المستخدم يُهمل كلّه', async () => {
  const S = require('../api/_lib/song.js');
  assert.ok(S.trustSections([{ tag: 'verse', lines: ['يَا أُمِّي يَا نُورَ البَيْت'] }, { tag: 'chorus', lines: ['سَلامَتِك'] }], 'يا أمي يا نور البيت\nسلامتك'));
  assert.equal(S.trustSections([{ tag: 'verse', lines: ['يا أبي يا نور البيت'] }], 'يا أمي يا نور البيت'), null);
  assert.equal(S.trustSections([{ tag: 'verse', lines: ['سلامتك', 'يا أمي'] }], 'يا أمي\nسلامتك'), null);
  assert.equal(S.trustSections('x', 'y'), null);
  await inWorld({ text: { refuse: '', title: 'نور البيت', sections: [{ tag: 'verse', lines: ['كلمات ثانية تمامًا'] }] } }, async (w) => {
    const r = await w.call('create', good); assert.equal(r.meta.title, 'نور البيت'); assert.ok(!r.raw.toString('utf8', 0, 3000).includes('كلمات ثانية'));
  });
});

test('١٢ وصف الأسلوب من قوائم ثابتة: لا نصّ حرّ ولا اسم فنّان يصل المحرّك من غير الكلمات', async () => {
  await inWorld({}, async (w) => {
    await w.call('create', Object.assign({}, good, { type: 'بصوت فنّان معروف', voice: '__proto__', mood: 'constructor' }));
    const p = w.log.engine[0].body.input.split('Lyrics:')[0];
    assert.ok(!/فنّان|__proto__|constructor/.test(p)); assert.match(p, /خليجية/);
  });
  const S = require('../api/_lib/song.js');
  assert.match(S.buildPrompt({ sections: [{ tag: 'Verse', lines: ['ا ب'] }], type: 'nasheed', voice: 'male', mood: 'calm' }), /no musical instruments/);
  assert.equal(S.cleanLyrics('[Verse]\nسطر\u0000 أوّل\n\n\n\nثاني'), 'سطر أوّل\n\nثاني');
  assert.ok(S.seconds([{ lines: ['كلمة '.repeat(400)] }], 'gulf') <= 155 && S.seconds([{ lines: ['كلمة'] }], 'gulf') >= 45);
});

test('١٣ كتابة الكلمات: مجّانيّة بحصّة يوميّة، تُردّ عند الفشل، والرفض برمز', async () => {
  await inWorld({ text: { refuse: '', title: 'سلامتك', to: 'أمي موزة', lyrics: 'سطر أوّل جميل\nسطر ثانٍ جميل' } }, async (w) => {
    const r = await w.call('write', { topic: 'أغنية لأمي موزة', type: 'gulf', mood: 'happy' });
    assert.deepEqual(r.json, { title: 'سلامتك', to: 'أمي موزة', lyrics: 'سطر أوّل جميل\nسطر ثانٍ جميل' }); assert.equal(w.log.spends, 0);
  });
  await inWorld({ text: null }, async (w) => { const r = await w.call('write', { topic: 'أغنية' }); assert.equal(r.json.error, 'song_write_failed'); assert.equal(w.log.writeBack, 1); });
  // v-song-only-two: طلب كلمات أغنية مشهورة لا يُرفض — تُكتب كلمات جديدة عن فكرتها
  await inWorld({ text: { refuse: 'copy', title: 'ليل', lyrics: 'سطر جديد جميل\nسطر ثانٍ جديد' } }, async (w) => { assert.equal((await w.call('write', { topic: 'كلمات أغنية مشهورة' })).json.lyrics, 'سطر جديد جميل\nسطر ثانٍ جديد'); });
  await inWorld({ writeGate: { allowed: false, reason: 'limit' } }, async (w) => { assert.equal((await w.call('write', { topic: 'أغنية' })).json.error, 'song_write_limit'); });
});

test('١٥ الفاحص يُسأل دائمًا: حجبه مرّتين لا يوقف كلمات صاحبها (تصل المحرّك بحروفها)، وتعثّره = حكم مختصر مرّة، وتعذّره = لا تلحين ولا خصم', async () => {
  for (const raw of [{ promptFeedback: { blockReason: 'SAFETY' } }, { candidates: [{ finishReason: 'PROHIBITED_CONTENT' }] }]) {
    await inWorld({ text: { raw } }, async (w) => { const r = await w.call('create', good); assert.equal(r.code, 200, 'المالك: «فقط يبني الاغنيه»'); assert.equal(w.log.text, 2); assert.equal(w.log.engine.length, 1); for (const l of good.lyrics.split('\n').filter(Boolean)) assert.ok(w.log.engine[0].body.input.includes(l), l); });
    await inWorld({ text: { raw }, engine: async () => ({ status: 400, body: { error: { message: 'Input blocked', code: 'prohibited_content' } } }) }, async (w) => { const r = await w.call('create', good); assert.equal(r.json.error, 'song_blocked'); assert.equal(w.balance, 100); });
  }
  await inWorld({ text: null }, async (w) => { const r = await w.call('create', good); assert.equal(r.code, 503); assert.equal(w.log.text, 2); assert.equal(w.log.spends + w.log.engine.length, 0); });
  let n = 0; // قصيدة معروفة: ترديدها يُقطع (RECITATION) والحكم وحده يمرّ
  await inWorld({ text: () => (++n === 1 ? { raw: { candidates: [{ finishReason: 'RECITATION' }] } } : { refuse: '' }) }, async (w) => { const r = await w.call('create', good); assert.equal(r.code, 200); assert.equal(r.meta.lines[0].t, 'يا أمي يا نور البيت'); });
});

test('١٦ محاولات اليوم لكلّ حساب تُحسب قبل الفاحص ولا تُردّ: حساب واحد لا يستهلك سقف الكلّ', async () => {
  await inWorld({ triesMax: 3, engine: async () => ({ status: 200, body: {} }) }, async (w) => {
    for (let i = 0; i < 5; i++) { const r = await w.call('create', Object.assign({}, good, { job: 'd'.repeat(20) + i })); assert.equal(r.json.error, i < 3 ? 'song_blocked' : 'song_full'); }
    assert.equal(w.log.text, 3, 'فحص واحد لكلّ مرفوضة، بلا اقتراح'); assert.equal(w.log.engine.length, 6, 'محاولة ثانية واحدة لا أكثر'); assert.equal(w.balance, 100);
  });
});

test('١٧ الآيات بالرسم العثمانيّ تُعرف، والدعاء والتهنئة لا، ووسم طويل من المستخدم لا يصل المحرّك', () => {
  const S = require('../api/_lib/song.js');
  for (const a of ['ٱهۡدِنَا ٱلصِّرَٰطَ ٱلۡمُسۡتَقِيمَ', 'قُلۡ يَٰٓأَيُّهَا ٱلۡكَٰفِرُونَ', 'وَٱلضُّحَىٰ وَٱلَّيۡلِ إِذَا سَجَىٰ']) assert.ok(S.isQuran(a), a);
  for (const a of ['يا أمي يا نور البيت سلامتك', 'الحمد لله رب العالمين على سلامتك', 'يا رب احفظ لي أمي وأبوي', 'والله ما نسينا يا دار زايد', 'محمد الهادي هدانا للصراط المستقيم', 'قال هو له أحد غيري', 'هذا جانا نصر الله والفتح المبين']) assert.ok(!S.isQuran(a), a);
  assert.equal(S.cleanLyrics('[' + 'spoken words by a famous singer '.repeat(3) + ']\nسطر [أوّل'), 'سطر أوّل');
});

/* v-song-norefuse (المالك ٢٨ ديسمبر: «اهم شي مااريد اي رفض من المزود يعني الشخص بيكون تعبان في الكلمات واخر شي يرفض») */
const ok = { status: 200, body: { steps: [{ type: 'model_output', content: [{ type: 'audio', mime_type: 'audio/mpeg', data: MP3.toString('base64') }] }] } };
test('١٨ حجب المحرّك وزحامه: محاولة ثانية واحدة بخصم واحد، والمحجوبة بكلمات صاحبها كما كتبها', async () => {
  const review = { refuse: '', title: 'نور', sections: [{ tag: 'verse', lines: ['يَا أُمِّي يَا نُورَ البَيْت', 'يَا رِيحَةَ العُودِ وَالطِّيب', 'سَلامَتِك يَا الغَالْيَة', 'وَكِلّ عَام وَأَنْتِي بْخَيْر'] }] };
  for (const bad of [{ status: 400, body: { error: { message: 'blocked', code: 'prohibited_content' } } }, { status: 200, body: { promptFeedback: { blockReason: 'PROHIBITED_CONTENT' } } }, { status: 200, body: { candidates: [{ finishReason: 'RECITATION' }] } }]) {
    await inWorld({ text: review, engine: async (n) => (n === 1 ? bad : ok) }, async (w) => {
      const r = await w.call('create', good); assert.equal(r.code, 200); assert.ok(r.mp3.equals(MP3));
      assert.equal(w.log.engine.length, 2); assert.equal(w.log.spends, 1); assert.equal(w.log.refunds, 0); assert.equal(w.balance, 80);
      const [a, b] = w.log.engine.map((e) => e.body.input); assert.ok(a.includes('يَا أُمِّي')); assert.ok(b.includes('يا أمي يا نور البيت') && !b.includes('يَا أُمِّي')); assert.match(b, /باللهجة الإماراتية/); assert.ok(b.length < a.length);
      assert.deepEqual(r.meta.lines.slice(0, 4).map((x) => x.t), LYR.split('\n'), 'أسطر العرض هي ما غُنّي');
    });
  }
  for (const status of [429, 500, 503]) await inWorld({ engine: async (n) => (n === 1 ? { status, body: { error: { message: 'overloaded' } } } : ok) }, async (w) => {
    const r = await w.call('create', good); assert.equal(r.code, 200); assert.equal(w.log.engine[0].body.input, w.log.engine[1].body.input); assert.equal(w.log.spends, 1);
    assert.equal(Number(w.store.get([...w.store.keys()].find((k) => k.startsWith('db/song/spent/')))), 10, 'المزدحم لا يُحسب على السقف');
  });
  // عطب عندنا (رصيد المزوّد): لا محاولة ثانية
  await inWorld({ engine: async () => ({ status: 429, body: { error: { message: 'Your prepayment credits are depleted' } } }) }, async (w) => { const r = await w.call('create', good); assert.equal(r.code, 503); assert.equal(w.log.engine.length, 1); });
  // حُجبت ثمّ ازدحم: الجواب يبقى عن الكلمات. وجسم ٢٠٠ مقطوع = شبكة: لا محاولة ثانية ولا لوم للكلمات
  await inWorld({ engine: async (n) => (n === 1 ? { status: 200, body: {} } : { status: 503, body: { error: { message: 'overloaded' } } }) }, async (w) => { const r = await w.call('create', good); assert.equal(r.json.error, 'song_blocked'); assert.equal(w.log.engine.length, 2); assert.equal(w.balance, 100); });
  await inWorld({}, async (w) => { const f = global.fetch; let k = 0; global.fetch = async (u, i) => (/flash/.test(u) ? f(u, i) : (k++, new Response('{"steps":[{"type"', { status: 200 }))); const r = await w.call('create', good); assert.equal(r.json.error, 'unavailable'); assert.equal(k, 1); assert.equal(w.balance, 100); });
  // المحاولة الثانية انقطعت: ردّ كامل، والجواب عن الكلمات لا «غير متاح»
  await inWorld({ engine: async (n) => { if (n === 1) return { status: 200, body: {} }; throw new Error('timeout'); } }, async (w) => { const r = await w.call('create', good); assert.equal(r.json.error, 'song_blocked'); assert.equal(w.balance, 100); assert.equal(w.log.refunds, 1); });
});

/* v-song-words (المالك ٢٨ ديسمبر: «الكلمات لا يوقفها ولا يغيرها شو ماكانت … لا يغير اي كلمه») */
test('١٩ لا اقتراح بدل كلماته: حجبها المحرّك أو منعها الفاحص، الجواب خطأ وحده والنقاط ترجع', async () => {
  const blocked = async () => ({ status: 200, body: {} });
  for (const refuse of ['', 'copy']) await inWorld({ text: { refuse, theme: 'شوق', lines: [{ n: 1, to: 'سطر بديل' }] }, engine: blocked }, async (w) => {
    const r = await w.call('create', good); assert.equal(r.code, 422); assert.deepEqual(r.json, { error: 'song_blocked' }); assert.equal(w.balance, 100); assert.equal(w.log.refunds, 1); assert.equal(w.log.text, 1);
    for (const e of w.log.engine) for (const l of LYR.split('\n')) assert.ok(e.body.input.includes(l), l);
    assert.deepEqual((await w.call('status', { job: JOB })).json, { state: 'failed', error: 'song_blocked' });
  });
  for (const [refuse, error] of [['quran', 'song_quran'], ['unsafe', 'song_unsafe']]) await inWorld({ text: { refuse } }, async (w) => { const r = await w.call('create', good); assert.deepEqual(r.json, { error }); assert.equal(w.log.text, 1); });
  await inWorld({ text: { refuse: 'copy' } }, async (w) => { assert.equal((await w.call('create', good)).code, 200, 'قصيدة معروفة قبلها المحرّك تُغنّى'); });
});

test('٢٠ المالك: «فقط القرآن وكلام السب مايستوي»: لا منع ثالث من فاحصنا، وحجبه مرّة لا يرفض', async () => {
  let rules = '', n = 0;
  await inWorld({ text: (b) => { rules = b.contents[0].parts[0].text; return ++n === 1 ? { raw: { promptFeedback: { blockReason: 'SAFETY' } } } : { refuse: '' }; } }, async (w) => { const r = await w.call('create', good); assert.equal(r.code, 200); assert.equal(w.log.text, 2); assert.equal(w.log.spends, 1); });
  assert.match(rules, /ONLY if it contains abusive language/); assert.match(rules, /Nothing else is unsafe/); assert.match(rules, /"quran" if the words are verses/); assert.ok(!/drugs|terrorism|sexual/.test(rules));
  for (const refuse of ['violence', 'copy', 'politics', '']) await inWorld({ text: { refuse } }, async (w) => { assert.equal((await w.call('create', good)).code, 200, refuse); });
  for (const [refuse, error] of [['quran', 'song_quran'], ['unsafe', 'song_unsafe']]) await inWorld({ text: { refuse } }, async (w) => { const r = await w.call('create', good); assert.equal(r.json.error, error); assert.equal(w.log.spends + w.log.engine.length, 0); });
});

test('٢١ راب ودي جي: وصف المحرّك لكلّ نوع، و«عود فقط» لا يلغي إيقاع الدي جي', () => {
  const S = require('../api/_lib/song.js'), sections = S.splitSections(good.lyrics), p = (o) => S.buildPrompt(Object.assign({ sections, voice: 'male', mood: 'happy' }, o));
  const rap = p({ type: 'rap' }), dj = p({ type: 'dj', voice: 'female', dial: 'sa' });
  /* v-song-strong: وصف العزف إنجليزيّ باسم اللون المعتمد، والنطق وحده عربيّ */
  assert.match(rap, /Khaleeji \(Gulf Arabian\) hip-hop[\s\S]*a male rapper[\s\S]*Emirati dialect[\s\S]*\nالأداء باللهجة الإماراتية/); assert.match(rap, /\nRap the lyrics below exactly as written/); assert.doesNotMatch(rap, /عُرَب/);
  assert.match(dj, /Khaleeji house[\s\S]*a female vocalist[\s\S]*Saudi dialect[\s\S]*\nالغناء باللهجة السعودية/); assert.match(dj, /\nSing the lyrics below exactly as written/); assert.doesNotMatch(dj, /عُرَب/);
  assert.match(p({ type: 'dj', oud: 2 }), /^Create a \d+-second Khaleeji house .*featuring a plucked oud\.\n[\s\S]*four-on-the-floor kick/); assert.doesNotMatch(p({ type: 'dj', oud: 2 }), /وحدهما/); assert.match(p({ type: 'rap', oud: 2 }), /وحدهما.*كالراب/);
  const en = (o) => S.buildPrompt(Object.assign({ sections: S.splitSections('my sunny day\nin the city'), voice: 'male', mood: 'happy' }, o));
  assert.match(en({ type: 'rap' }), /hip-hop.*\n?Rap the lyrics/s); assert.doesNotMatch(en({ type: 'dj' }), /Arabic|Khaleeji/); assert.match(p({ type: 'gulf' }), /\nغنِّ/);
});

test('٢٢ المالك: «الصوت مش خليجي مصري طلع … العود طلع ايقاعات معاه»: الوصف بالعربيّة، بلا اسم لهجة أخرى، وعود وحده بلا ذكر إيقاع', () => {
  const S = require('../api/_lib/song.js'), BEAT = require('../api/_lib/song-styles.js'), sections = S.splitSections(good.lyrics), p = (o) => S.buildPrompt(Object.assign({ sections, type: 'gulf', voice: 'male', mood: 'happy' }, o)), head = (o) => p(o).split('Lyrics:')[0];
  for (const plain of [false, true]) for (const type of Object.keys(S.TYPES).filter((k) => k !== 'nasheed')) for (const dial of ['', 'ae', 'sa', 'kw', 'qa', 'bh', 'om']) for (const oud of [0, 1, 2]) for (const voice of ['male', 'female', 'group']) for (const mood of Object.keys(S.MOODS)) {
    const h = head({ type, dial, oud, plain, voice, mood }), k = [type, dial, oud, plain, voice, mood].join();
    /* v-song-strong: الراب والتراب والدريل والدي جي وصف عزفها إنجليزيّ ووسومها مرقّمة؛ الباقي (وعود وحده) عربيّ كلّه كما كان */
    const beat = BEAT.isBeat(type) && !(oud === 2 && type !== 'dj'), tags = beat ? BEAT.names(sections) : sections.map((s) => s.tag);
    assert.doesNotMatch(h, /مصر|شامي|فصحى|Egypt|Levant|undefined|NaN|\$\d|%/, k); assert.match(h, /باللهجة ال/, k);
    if (beat) { const ar = h.split('\n').filter((l) => /[\u0600-\u06FF]/.test(l)); assert.equal(ar.length, 1, k); assert.match(ar[0], /^(?:الأداء|الغناء) باللهجة ال/, k); assert.match(h, /; in Gulf Arabic, [A-Z][a-z]+ dialect\.\n/, k); }
    else assert.doesNotMatch(h.replace(/808|126/g, ''), /[A-Za-z]/, k);
    if (oud === 2 && type !== 'dj') assert.doesNotMatch(h, /إيقاع|طبل|مرواس|دفوف|تصفيق|درامز|احتفال|حماس/, k);
    assert.equal(p({ type, dial, oud, plain, voice, mood }).split('Lyrics:\n')[1], sections.map((s, i) => '[' + tags[i] + ']\n' + s.lines.join('\n')).join('\n\n'), 'كلماته بحروفها');
  }
  assert.match(head({ dial: 'kw', voice: 'female' }), /مغنية كويتية من أهل الكويت.*باللهجة الكويتية.*الجيم معطشة/); assert.doesNotMatch(head({ dial: 'om' }), /الجيم/); assert.match(head({ oud: 1 }), /جلسة عود إماراتية.*إيقاع خليجي خفيف/);
  assert.doesNotMatch(S.buildPrompt({ sections: S.splitSections('my sunny day\nin the city'), type: 'gulf', voice: 'male', mood: 'happy', oud: 2 }), /drum|percussion|clap|celebrat/);
});

test('٢٣ مراجعة قبل النشر: كلمة أو حرف مزخرف لا يُخرج قصيدة خليجيّة من صوتها، والفاحص لا يبدّل حرفًا ولا علامة ولا تشكيلًا كتبه', async () => {
  const S = require('../api/_lib/song.js'), head = (l, o) => S.buildPrompt(Object.assign({ sections: S.splitSections(l), type: 'gulf', voice: 'male', mood: 'happy' }, o)).split('Lyrics:')[0];
  for (const l of ['آوي إلى حضنك وأرتاح\nيا بعد روحي وعمري', 'بدى ليلي طويل بلاك\nيا بعد روحي وعمري', 'فازت برشا والعيال فرحانين\nيا بعد روحي', 'قلبي بحبك يا بلادي\nفوق السحاب اسمك علم', 'يا ھلا يا ھلا بالغالي\nيا بعد روحي وعمري', 'يا بعد روحی وعمري\nوين رايح يا غالي']) assert.match(head(l), /باللهجة الإماراتية/, l);
  for (const plain of [false, true]) { assert.match(head('عايز اقولك بحبك اوي\nانت حبيبي وروحي', { plain }), /in the dialect the lyrics are written in/); assert.match(head('عايز اقولك بحبك اوي\nانت حبيبي وروحي', { plain, dial: 'kw' }), /باللهجة الكويتية/); }
  assert.doesNotMatch(head('دل من تنها بود\nگل من چرا رفت از خانه'), /الإماراتية/); assert.doesNotMatch(head('میں تم سے پیار کرتا ہوں\nیہ دل تمہارا ہے'), /الإماراتية/);
  const his = 'سأل القلب عنك وأنا علي بابك\nيا حياة الروح، يا آمال قلبي!\nيا حُبّ قلبي؟ [يا ليل يا عين]', sung = async (lyrics, lines) => { let out; await inWorld({ text: { refuse: '', title: 'ت', sections: [{ tag: 'verse', lines }] } }, async (w) => { const r = await w.call('create', Object.assign({}, good, { lyrics })); assert.equal(r.code, 200); out = w.log.engine[0].body.input.split('Lyrics:\n')[1]; }); return out; };
  const a = await sung(his, ['سال القَلْب عنك وانا على بابك', 'يا حياه الرُّوح يا امال قلبي', 'يا حَبّ قلبي يا ليل يا عين']);
  for (const x of ['سأل القَلْب عنك وأنا علي بابك', 'يا حياة الرُّوح، يا آمال قلبي!', 'يا حُبّ قلبي؟ يا ليل يا عين']) assert.ok(a.includes(x), x + ' ⇐ ' + a);
  const b = await sung(his, ['سأل القلب عنك وأنا عند بابك', 'يا حياة الروح يا آمال قلبي', 'يا حب قلبي يا ليل يا عين']); assert.ok(b.includes('علي بابك') && !b.includes('عند'));
  assert.equal(S.cleanLyrics('[Verse 1]\nيا حبي\u200bبي وينك\n[لازمة]\nتعال [Chorus] لا تروح'), 'يا حبيبي وينك\n\nتعال لا تروح');
});

test('٢٤ المالك: قصيدة منشورة حجبها المحرّك وقيل له «جرّب مرّة ثانية»: السبب المسمّى يصله، ولا يضيع في المحاولة الثانية، ونقاطه ترجع', async () => {
  const copy = { status: 400, body: { error: { code: 'recitation', message: 'Request blocked due to copyright/recitation content.' } } }, other = { status: 400, body: { error: { code: 'prohibited_content', message: 'Input blocked: x' } } }, old = { status: 200, body: { candidates: [{ finishReason: 'RECITATION' }] } };
  for (const [a, b, want] of [[copy, copy, 'song_copy'], [copy, other, 'song_copy'], [other, copy, 'song_copy'], [other, other, 'song_blocked'], [old, old, 'song_copy'], [copy, { status: 503, body: { error: { message: 'overloaded' } } }, 'song_copy']])
    await inWorld({ engine: async (n) => (n === 1 ? a : b) }, async (w) => { const r = await w.call('create', good); assert.equal(r.code, 422); assert.deepEqual(r.json, { error: want }); assert.equal(w.balance, 100); assert.deepEqual((await w.call('status', { job: JOB })).json, { state: 'failed', error: want }); });
  await inWorld({ engine: async (n) => (n === 1 ? copy : undefined) }, async (w) => { const r = await w.call('create', good); assert.ok(r.code === 200 || r.json.error === 'song_copy'); });
});

test('٢٥ عطل الأغنية يترك رمزه في سجلّ الخادم (بلا كلمات ولا اسم)، وقصيدة معروفة يقطع الفاحص ترديدها تصل المحرّك', async () => {
  const f = require.resolve('../api/_lib/log-error.js'), old = require.cache[f], seen = [], m = new Module(f);
  m.exports = { logErrorAndFlush: async (scope, err, meta) => { seen.push([scope, err.message, JSON.stringify(meta)]); } }; m.loaded = true; require.cache[f] = m;
  const run = async (o) => { seen.length = 0; let r; await inWorld(o, async (w) => { r = await w.call('create', good); r.left = w.balance; r.engine = w.log.engine.length; }); assert.ok(!/أمي|sara|يا نور/.test(JSON.stringify(seen)), 'لا كلمات ولا اسم'); return r; };
  try {
    await run({ engine: async () => ({ status: 400, body: { error: { code: 'recitation', message: 'Blocked due to copyright: ' + LYR } } }) }); assert.deepEqual(seen.map((x) => x.slice(0, 2)), [['song/engine-1', '400 recitation known'], ['song/engine-2', '400 recitation known']]);
    await run({ engine: async () => ({ status: 200, body: { promptFeedback: { blockReason: 'PROHIBITED_CONTENT' } } }) }); assert.match(seen[0][1], /^200 .*PROHIBITED_CONTENT/);
    await run({ engine: async () => ({ status: 404, body: { error: { status: 'NOT_FOUND', message: 'model x not found' } } }) }); assert.deepEqual(seen.map((x) => x[1]), ['404 NOT_FOUND']);
    let r = await run({ text: null }); assert.equal(r.code, 503); assert.deepEqual(seen.map((x) => x.slice(0, 2)), [['song/checker', 'no answer']]); assert.equal(r.left, 100);
    r = await run({ text: { raw: { candidates: [{ finishReason: 'RECITATION' }] } } }); assert.equal(r.code, 200); assert.equal(r.engine, 1); assert.deepEqual(seen, []);
    r = await run({ engine: async () => { throw new Error('socket ' + LYR); } }); assert.equal(r.left, 100); assert.equal(seen[0][0], 'song/crash');
  } finally { if (old) require.cache[f] = old; else delete require.cache[f]; }
});

test('٢٦ بطاقة المالك تحمل رمز العطل (وحالته المحفوظة كذلك)، وغيره لا يرى رمزًا', async () => {
  const eng = { engine: async () => ({ status: 400, body: { error: { code: 'recitation', message: 'copyright ' + LYR } } }) }, why = '400 recitation known / 400 recitation known';
  await inWorld(Object.assign({ user: 'boss' }, eng), async (w) => { const r = await w.call('create', good); assert.deepEqual(r.json, { error: 'song_copy', why }); assert.deepEqual((await w.call('status', { job: JOB })).json, { state: 'failed', error: 'song_copy', why }); });
  await inWorld({ user: 'boss', text: null }, async (w) => { assert.deepEqual((await w.call('create', good)).json, { error: 'unavailable', why: 'checker no answer' }); });
  await inWorld({ user: 'boss', engine: async () => { throw new TypeError('x ' + LYR); } }, async (w) => { assert.deepEqual((await w.call('create', good)).json, { error: 'unavailable', why: 'crash TypeError' }); });
  await inWorld(eng, async (w) => { assert.deepEqual((await w.call('create', good)).json, { error: 'song_copy' }); assert.deepEqual((await w.call('status', { job: JOB })).json, { state: 'failed', error: 'song_copy' }); });
});

test('٢٧ «بدون غناء»: عزف وحده، ولا كلمة من القصيدة تصل أحدًا، بالسعر نفسه، وبلا كلمات أصلًا', async () => {
  const oud = Object.assign({}, good, { voice: 'none', oud: 2 });
  await inWorld({}, async (w) => {
    const r = await w.call('create', oud); assert.equal(r.code, 200);
    assert.deepEqual([r.meta.voice, r.meta.lines, r.meta.title], ['none', [], 'يا أمي يا نور البيت']); assert.equal(w.balance, 80); assert.equal(w.log.spends, 1);
    assert.equal(w.log.text || 0, 0, 'لا فاحص: لا شيء يُغنّى'); const p = JSON.stringify(w.log.engine);
    assert.equal(w.log.engine.length, 1); assert.ok(!/[\u0600-\u06ff]/.test(p), 'لا حرف من كلماته'); assert.match(p, /Instrumental only, no vocals/); assert.match(p, /oud alone/); assert.ok(!/percussion|drum|tabl|Lyrics/i.test(p));
  });
  await inWorld({}, async (w) => { const r = await w.call('create', Object.assign({}, oud, { lyrics: '' })); assert.equal(r.code, 200); assert.match(w.log.engine[0].body.input, /120-second/); });
  await inWorld({}, async (w) => { const r = await w.call('create', Object.assign({}, oud, { type: 'nasheed' })); assert.match(w.log.engine[0].body.input, /يا أمي/, 'النشيد أصوات بلا آلات: يُغنّى'); assert.equal(r.meta.voice, 'male'); });
  await inWorld({}, async (w) => { await w.call('create', Object.assign({}, oud, { type: ['nasheed'] })); assert.ok(!/undefined/.test(JSON.stringify(w.log.engine))); });
  await inWorld({}, async (w) => { const r = await w.call('create', Object.assign({}, oud, { voice: 'male', lyrics: '' })); assert.equal(r.json.error, 'song_no_lyrics'); });
  await inWorld({ engine: async () => ({ status: 400, body: { error: { code: 'recitation', message: 'copyright' } } }) }, async (w) => { const r = await w.call('create', oud); assert.deepEqual(r.json, { error: 'unavailable' }, 'لا يُقال إنّ كلماته أوقفته'); assert.equal(w.balance, 100); });
  const S = require('../api/_lib/song.js');
  for (const type of Object.keys(S.TYPES).filter((k) => k !== 'nasheed')) for (const o of [0, 1, 2]) for (const sections of [[], [{ tag: 'Verse', lines: ['سر القصيدة'] }]]) { const p = S.buildPrompt({ type, voice: 'none', mood: 'love', dial: 'ae', oud: o, sections }); assert.ok(!/undefined|سر القصيدة/.test(p), type + o); assert.match(p, /no vocals/); }
});

test('١٤ السعر من جدول النقاط، وليس في رصيد «صور وفيديو»، والمتغيّرات موصوفة', () => {
  const fs = require('fs'), read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
  assert.equal(require('../api/_lib/points.js').COSTS.song, 20);
  const unit = /const UNIT_COST = \{[\s\S]*?\};/.exec(read('api/_lib/_mediaPlans.js')); assert.ok(unit && !/song/.test(unit[0]));
  for (const k of ['SONG', 'SONG_MODEL', 'SONG_TEXT_MODEL', 'SONG_CAP_CENTS', 'SONG_STORE_MB']) assert.match(read('api/_lib/env.js'), new RegExp('\\b' + k + ':\\s+\\[\'tunable\''));
  assert.match(read('api/media.js'), /case 'song': return require\('\.\/_lib\/song\.js'\)/);
});

test('٢٨ v-song-full: أغنية كاملة بلازماتها — تراب ودريل، سقف كلّ نوع، والطول من سرعة أدائه وضمن رابط الإهداء', async () => {
  const S = require('../api/_lib/song.js'), V = (n) => Array.from({ length: 12 }, (_, i) => 'سطر ' + n + ' رقم ' + i + ' من كلام الراب السريع').join('\n'), H = 'علياء ومريم في الصدارة\nنمشي بكل الذوق\nاسمنا يهز المكان\nودايم فوق', full = [V('أ'), H, V('ب'), H, 'جسر قصير\nوختام', H].join('\n\n');
  const sec = S.splitSections(full); assert.deepEqual(sec.map((s) => s.tag), ['Verse', 'Chorus', 'Verse', 'Chorus', 'Verse', 'Chorus']);
  assert.deepEqual(S.splitSections(H + '\n\n' + V('أ') + '\n\n' + H).map((s) => s.tag), ['Chorus', 'Verse', 'Chorus'], 'المتكرّر هو اللازمة ولو بدأت بها'); { const ar = S.arrange(sec, 'trap'); assert.equal(ar.length, sec.length, 'لا تُزاد لازمة على أغنية كاملة'); assert.deepEqual(ar.map((s) => s.lines), sec.map((s) => s.lines), 'الكلمات كما هي'); assert.deepEqual(ar.map((s) => s.tag), ['Verse', 'Chorus', 'Verse', 'Chorus', 'Bridge', 'Chorus'], 'v-song-strong: السطران بين لازمتين جسر باسمه'); assert.deepEqual(S.arrange(sec, 'gulf'), sec); }
  const secs = S.seconds(sec, 'drill'); assert.ok(secs > 110 && secs <= 155, String(secs)); assert.ok(Math.abs(S.seconds(sec, 'trap') - secs) <= 10); assert.equal(S.seconds(sec, 'gulf'), 155);
  for (const [type, word] of [['trap', /Khaleeji trap[\s\S]*a female rapper[\s\S]*Emirati dialect[\s\S]*\nالأداء باللهجة الإماراتية/], ['drill', /Khaleeji drill[\s\S]*a female rapper[\s\S]*Emirati dialect[\s\S]*\nالأداء باللهجة الإماراتية/]]) {
    const p = S.buildPrompt({ sections: sec, type, voice: 'female', mood: 'strong', oud: 0 }); assert.match(p, word); assert.match(p, /\nRap the lyrics below exactly as written/); assert.doesNotMatch(p, /عُرَب/);
    assert.match(S.buildPrompt({ sections: sec, type, voice: 'male', mood: 'strong', oud: 2 }), /وحدهما.*كالراب/); assert.match(S.buildPrompt({ sections: [], type, voice: 'none', mood: 'strong', oud: 0 }), new RegExp(type + '[^]*Instrumental only'));
    const en = S.buildPrompt({ sections: S.splitSections('my sunny day\nin the city'), type, voice: 'male', mood: 'strong' }); assert.match(en, /Rap the lyrics/); assert.doesNotMatch(en, /Arabic|Middle Eastern/);
  }
  await inWorld({}, async (w) => {
    const long = Array.from({ length: 40 }, (_, i) => 'سطر طويل من كلام الأغنية رقم ' + i).join('\n'); assert.ok(long.length > 1200 && long.length < 1800);
    const no = await w.call('create', Object.assign({}, good, { lyrics: long, type: 'gulf' })); assert.equal(no.code, 400); assert.equal(no.json.max, 1200); assert.equal(w.log.engine.length, 0);
    const ok = await w.call('create', Object.assign({}, good, { lyrics: long, type: 'drill' })); assert.equal(ok.code, 200); assert.equal(w.log.engine.length, 1);
  });
  /* كاتب أطال: يُقصّ عند آخر سطر كامل */
  await inWorld({ text: { refuse: '', title: 'x', to: '', lyrics: Array.from({ length: 90 }, (_, i) => 'سطر من كلام الأغنية ' + i).join('\n') } }, async (w) => {
    const r = await w.call('write', { topic: 'راب عن علياء ومريم', type: 'trap', mood: 'strong' }); assert.ok(r.json.lyrics.length <= 1800 && r.json.lyrics.length > 1500); assert.match(r.json.lyrics, /سطر من كلام الأغنية \d+$/);
  });
});

test('٢٩ v-song-cover-ai: مشهد الغلاف قرار مدير فنّيّ مستقلّ وقت الغلاف، لا وصفًا جانبيًّا من فاحص الكلمات', async () => {
  await inWorld({ text: { refuse: '', title: 'سلامتك', art: 'A palm grove', sections: [] } }, async (w) => {
    const r = await w.call('create', good); assert.equal(r.code, 200); assert.equal(r.meta.art, undefined); assert.equal(w.log.text, 1, 'بلا نداء زائد مع الأغنية');
  });
});
