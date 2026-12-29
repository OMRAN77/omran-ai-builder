// tests/song-share.test.cjs — v-song: حفظ الأغنية، الصوت بمدى، صفحة الإهداء ‎/song‎، والتوقيت (api/_lib/song-share.js + js/song-page.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const abs = (n) => path.join(root, 'api', '_lib', n);

function setup(o) {
  o = o || {};
  const store = new Map(), log = { refund: 0, photos: [], delPhotos: [], reads: 0 };
  const z = {};
  const kv = {
    kvGetRaw: async (k) => { if (/:\d+$/.test(k)) log.reads++; return store.has(k) ? store.get(k) : null; }, kvGetJSON: async (k) => (store.has(k) ? JSON.parse(store.get(k)) : null),
    kvDel: async (k, x) => { if (o.delDown) { if (x && x.strict) throw new Error('kv'); return; } store.delete(k); }, kvList: async (p) => [...store.keys()].filter((k) => k.startsWith(p)),
    kvSetIfAbsent: async (k, v) => { if (o.failAt && k.endsWith(o.failAt)) throw new Error('full'); store.set(k, v); return true; },
    kvPipeline: async (cmds) => cmds.map((c) => {
      if (c[0] === 'ZADD') { z[c[3]] = Number(c[2]); return 1; }
      if (c[0] === 'ZREMRANGEBYSCORE') { for (const k in z) if (z[k] <= Number(c[3])) delete z[k]; return 0; }
      if (c[0] === 'ZRANGE') return o.badIndex ? null : Object.keys(z);
      if (c[0] === 'ZREM') { delete z[c[2]]; return 1; }
      if (c[0] === 'DEL') { c.slice(1).forEach((k) => store.delete(k)); return 1; }
      return 0;
    }),
  };
  const mocks = {
    [abs('kv.js')]: kv, [abs('media-purge.js')]: { setIfAbsentWithRoom: (k, key, v, t) => kv.kvSetIfAbsent(key, v, t) },
    [abs('share-gate.js')]: { gateShare: async (req, res) => { if (o.gate) { res.status(429).json({ error: 'daily_limit' }); return null; } return 'sara'; }, refundShare: async () => { log.refund++; } },
    [abs('img-share.js')]: { putImage: async (d) => { log.photos.push(d); return 'abcdef123456'; }, delImage: async (id) => { log.delPhotos.push(id); }, getImage: async (id) => (id === 'abcdef123456' ? { mime: 'image/jpeg', b64: '/9j/AAAA' } : null) },
    [abs('auth.js')]: { liveAccount: async (k) => ({ key: k === 'sara' && o.moved ? 'saranew' : k }) },
    [abs('points.js')]: { verifyPointsToken: (t) => ({ T: 'sara', U: 'other', N: 'saranew' }[t] || null) },
  };
  const files = Object.keys(mocks).concat([abs('song.js'), abs('song-share.js')]), saved = {};
  files.forEach((f) => { saved[f] = require.cache[f]; delete require.cache[f]; });
  Object.keys(mocks).forEach((f) => { const m = new Module(f); m.exports = mocks[f]; m.loaded = true; require.cache[f] = m; });
  const song = require(abs('song.js')), share = require(abs('song-share.js')), realErr = console.error;
  console.error = () => {};
  const run = async (method, op, query, body, headers) => {
    const out = { headers: {}, chunks: [] };
    const res = { headersSent: false, setHeader: (k, v) => { out.headers[k.toLowerCase()] = String(v); }, status(c) { out.code = c; return this; }, json(x) { out.json = x; }, send(x) { out.html = x; }, write(b) { out.chunks.push(Buffer.from(b)); }, end(b) { if (b) out.chunks.push(Buffer.from(b)); }, destroy() { out.destroyed = true; } };
    await song({ method, query: Object.assign({ op }, query), headers: headers || {}, body }, res);
    out.body = Buffer.concat(out.chunks); return out;
  };
  const close = () => { console.error = realErr; files.forEach((f) => { if (saved[f]) require.cache[f] = saved[f]; else delete require.cache[f]; }); };
  return { store, z, log, share, song, run, close };
}
async function inside(o, fn) { const w = setup(o); try { await fn(w); } finally { w.close(); } }
const MP3 = Buffer.alloc(1300 * 1024); for (let i = 0; i < MP3.length; i++) MP3[i] = (i * 31 + (i >> 9)) & 255; MP3.write('ID3', 0);
const LINES = [{ t: 'يا أمي يا نور البيت', s: 3 }, { t: 'سلامتك يا الغالية', s: 8.5 }];
const frame = (meta, audio) => Buffer.concat([Buffer.from(JSON.stringify(Object.assign({ token: 'T' }, meta)) + '\n'), audio || MP3]);

test('١ النشر: البايتات كما هي، والصفحة بوسوم og للأغنية ولا تكشف صاحبها', async () => {
  await inside({}, async (w) => {
    const r = await w.run('POST', 'publish', {}, frame({ title: 'نور <script>البيت', to: 'أمي "موزة"', type: 'gulf', lines: LINES, photo: '/9j/AAAA', pw: 10, ph: 10 }));
    assert.equal(r.code, 200); assert.match(r.json.url, /^https:\/\/[^/]+\/song\?id=[a-f0-9]{20}$/); assert.equal(r.json.days, 7);
    const all = await w.run('GET', 'audio', { id: r.json.id }); assert.equal(all.code, 200); assert.ok(all.body.equals(MP3));
    const p = await w.run('GET', 'page', { id: r.json.id });
    assert.equal(p.code, 200); assert.match(p.html, /og:title" content="🎵 نور &lt;script&gt;البيت — 🎁 أمي &quot;موزة&quot;"/);
    assert.match(p.html, /og:image" content="https:\/\/[^"]+op=photo&amp;id=[a-f0-9]{20}"/); assert.match(p.html, /noindex/); assert.ok(!p.html.includes('abcdef123456'), 'رابط الصورة العامّ الدائم لا يُكشف');
    const ph = await w.run('GET', 'photo', { id: r.json.id }); assert.equal(ph.headers['content-type'], 'image/jpeg'); assert.ok(!/public|immutable/.test(ph.headers['cache-control'] + all.headers['cache-control'])); assert.equal((await w.run('GET', 'photo', { id: 'f'.repeat(20) })).code, 404);
    assert.ok(!p.html.includes('<script>البيت') && !/sara|owner|member/.test(p.html));
    const data = JSON.parse(/id="song">(.*?)<\/script>/.exec(p.html)[1]); assert.equal(data.title, 'نور <script>البيت'); assert.deepEqual(data.lines, LINES);
  });
});

test('٢ الصوت بمدى كما يطلبه iPhone: 206 بالبايتات نفسها، وقراءة القطع اللازمة فقط', async () => {
  await inside({}, async (w) => {
    const id = (await w.run('POST', 'publish', {}, frame({ title: 'x', lines: LINES }))).json.id;
    const g = async (range) => w.run('GET', 'audio', { id }, null, { range });
    w.log.reads = 0;
    let r = await g('bytes=0-1'); assert.equal(r.code, 206); assert.equal(r.body.length, 2); assert.equal(r.headers['content-range'], 'bytes 0-1/' + MP3.length); assert.equal(w.log.reads, 1);
    const cut = w.share.RAW; r = await g('bytes=' + (cut - 5) + '-' + (cut + 9)); assert.ok(r.body.equals(MP3.subarray(cut - 5, cut + 10)), 'عبر حدّ القطعتين');
    r = await g('bytes=-100'); assert.ok(r.body.equals(MP3.subarray(MP3.length - 100)));
    r = await g('bytes=1000000-'); assert.ok(r.body.equals(MP3.subarray(1000000)));
    r = await g('bytes=' + MP3.length + '-'); assert.equal(r.code, 416);
    assert.equal((await w.run('GET', 'audio', { id: '../../x' })).code, 404);
    w.store.delete('db/song/' + id + ':1'); r = await g('bytes=0-'); assert.ok(r.destroyed, 'قطعة ناقصة = انقطاع لا أغنية مبتورة «كاملة»');
  });
});

test('٣ ما لا يُنشر: ليس mp3، بلا كلمات، قرآن، كبير، صورة غير JPEG، وسقف اليوم', async () => {
  await inside({}, async (w) => {
    const code = async (m, a) => (await w.run('POST', 'publish', {}, frame(m, a))).code;
    assert.equal(await code({ lines: LINES }, Buffer.alloc(5000, 65)), 400);
    assert.equal(await code({ lines: [] }), 400);
    assert.equal(await code({ lines: [{ t: 'قل هو الله أحد' }] }), 400);
    assert.equal(await code({ lines: LINES }, Buffer.concat([MP3, Buffer.alloc(3 * 1024 * 1024)])), 413);
    assert.equal(await code({ lines: LINES, photo: '<svg onload=1>' }), 400);
    assert.equal(await code({ token: 'bad', lines: LINES }), 401);
    assert.equal(w.store.size, 0);
  });
  await inside({ gate: true }, async (w) => { assert.equal((await w.run('POST', 'publish', {}, frame({ lines: LINES }))).code, 429); assert.equal(w.store.size, 0); });
});

test('٤ الإيقاف لصاحبها وحده: يمحو الصوت والصورة ويحرّر المساحة، والصفحة تصير «انتهى الرابط»', async () => {
  await inside({}, async (w) => {
    const id = (await w.run('POST', 'publish', {}, frame({ lines: LINES, photo: '/9j/AAAA' }))).json.id;
    assert.equal((await w.run('POST', 'unpublish', {}, { token: 'U', id })).code, 403); assert.ok(w.store.size > 0);
    assert.equal((await w.run('POST', 'unpublish', {}, { token: 'T', id })).code, 200);
    assert.equal(w.store.size, 0); assert.deepEqual(Object.keys(w.z), []); assert.deepEqual(w.log.delPhotos, ['abcdef123456']);
    const p = await w.run('GET', 'page', { id }); assert.equal(p.code, 404); assert.match(p.html, /song-page\.js/);
  });
});

test('٥ ميزانيّة القاعدة: ممتلئة أو لا تُقرأ = لا حفظ ولا بقايا، والحصّة والصورة تُردّان', async () => {
  for (const o of [{ badIndex: true }, { failAt: ':2' }]) {
    await inside(o, async (w) => {
      const r = await w.run('POST', 'publish', {}, frame({ lines: LINES, photo: '/9j/AAAA' }));
      assert.equal(r.code, 503); assert.equal(r.json.error, 'song_share_full'); assert.equal(w.log.refund, 1); assert.equal(w.log.delPhotos.length, 1);
      assert.equal(w.store.size, 0);
    });
  }
  process.env.SONG_STORE_MB = '12';
  try {
    await inside({}, async (w) => {
      assert.ok(await w.share.put('s', { owner: 'a' }, MP3, 100)); assert.equal(await w.share.put('s', { owner: 'A' }, MP3, 100), '', 'ربع الميزانيّة لكلّ حساب');
      for (const owner of ['b', 'c', 'd']) assert.ok(await w.share.put('s', { owner }, MP3, 100));
      assert.equal(await w.share.put('s', { owner: 'e' }, MP3, 100), '', 'الروابط ثلثاها'); assert.equal(Object.keys(w.z).length, 4);
      assert.ok(await w.share.putDraft('e', {}, MP3), 'ونسخة الاسترجاع لها ثلثها'); assert.ok(await w.share.putDraft('f', {}, MP3)); assert.equal(await w.share.putDraft('g', {}, MP3), '');
    });
  } finally { delete process.env.SONG_STORE_MB; }
});

test('٩ الإيقاف بعد تغيير الاسم يعمل، وتعذّر الحذف لا يقول «توقّف»، وحذف الحساب يجد أغانيه وصورها', async () => {
  const pub = (w) => w.run('POST', 'publish', {}, frame({ lines: LINES, photo: '/9j/AAAA' }));
  await inside({ moved: true }, async (w) => { const id = (await pub(w)).json.id; assert.equal((await w.run('POST', 'unpublish', {}, { token: 'U', id })).code, 403); assert.equal((await w.run('POST', 'unpublish', {}, { token: 'N', id })).code, 200); assert.equal(w.store.size, 0); });
  await inside({ delDown: true }, async (w) => { const id = (await pub(w)).json.id; assert.equal((await w.run('POST', 'unpublish', {}, { token: 'T', id })).code, 503); assert.equal((await w.run('GET', 'page', { id })).code, 200); });
  await inside({}, async (w) => {
    const id = (await pub(w)).json.id, kv = require('../api/_lib/kv.js');
    const got = await w.share.ownedSongKeys(kv, new Set(['sara'])); assert.deepEqual(got.members, Object.keys(w.z));
    assert.deepEqual(got.keys.sort(), [...w.store.keys()].concat('db/img/abcdef123456').sort());
    assert.deepEqual(await w.share.ownedSongKeys(kv, new Set(['other'])), { keys: [], members: [] }); assert.ok(id);
  });
  assert.match(read('api/_lib/account-delete.js'), /ownedSongKeys\(kv, keys\)/);
});

test('٦ نسخة الاسترجاع صوت لصاحبها لا صفحة عامّة', async () => {
  await inside({}, async (w) => {
    const id = await w.share.putDraft('sara', { mime: 'audio/mpeg', lines: LINES }, MP3);
    assert.equal((await w.run('GET', 'page', { id })).code, 404);
    const a = await w.run('GET', 'audio', { id }); assert.equal(a.code, 200); assert.match(a.headers['cache-control'], /no-store/);
  });
});

test('٧ التوقيت: زمن أوّل كلمة مطابقة، وما لم يُسمع بين جاريه، ولا رجوع، والتفريغ الغريب = لا توقيت', () => {
  const S = require('../api/_lib/song-share.js');
  const W = (s, t0, d) => s.split(' ').map((w, i) => ({ w, s: t0 + i * (d || 0.5) }));
  const lines = ['يا أمّي يا نور البيت', 'سلامتك يا الغالية', 'وكلّ عام وأنتي بخير'];
  const a = S.alignLines(lines, W('يا امي يا نور البيت', 4).concat(W('سلامتك يالغاليه', 9), W('وكل عام وانتي بخير', 13)), 20);
  assert.deepEqual(a, [4, 9, 13]);
  const b = S.alignLines(lines, W('يا امي يا نور البيت', 4).concat(W('وكل عام وانتي بخير', 13)), 20);
  assert.equal(b[0], 4); assert.equal(b[2], 13); assert.ok(b[1] > 4 && b[1] < 13);
  assert.equal(S.alignLines(lines, W('اشتركوا في القناة', 0), 20), null); assert.equal(S.alignLines(lines, [], 20), null);
  for (let i = 1; i < 3; i++) assert.ok(b[i] >= b[i - 1]);
});

test('٨ الصفحة: ١٤ لغة كاملة بلا اسم مزوّد، بلا تشغيل تلقائيّ ولا innerHTML، والمسار في vercel.json', () => {
  const js = read('js/song-page.js');
  const T = new Function('return ' + /var T = (\{[\s\S]*?\n  \});/.exec(js)[1])();
  assert.deepEqual(Object.keys(T).sort(), ['ar', 'bn', 'en', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh']);
  for (const l in T) { assert.equal(T[l].length, 8, l); assert.ok(T[l].every(Boolean)); assert.ok(T[l][0].includes('{n}')); }
  assert.ok(!/innerHTML|autoplay|gemini|google|lyria/i.test(js.replace(/\/\*[\s\S]*?\*\//g, '')));
  const v = JSON.parse(read('vercel.json')).rewrites.find((r) => r.source === '/song'); assert.equal(v.destination, '/api/media?action=song&op=page');
  assert.ok(!/song/.test(read('sitemap.xml')));
});

test('١٠ v-song-full: أغانٍ طويلة متتابعة — نسخة استُلمت أغنيتها تتنحّى لمن لم تصله، وما لم يُستلم لا يُمسّ؛ وصفحة الإهداء تعرض كلمات الراب كلّها', async () => {
  await inside({}, async (w) => {
    const base = w.store, long = Buffer.alloc(3.7e6, 5), kv = require(abs('kv.js')), pipe = kv.kvPipeline; long.write('ID3', 0);
    kv.kvPipeline = async (cmds) => (await pipe(cmds)).map((r, i) => (cmds[i][0] === 'MGET' ? cmds[i].slice(1).map((k) => (base.has(k) ? base.get(k) : null)) : r));
    const ids = []; for (let i = 0; i < 4; i++) ids.push(await w.share.putDraft('u' + i, { title: 'x' }, long));
    assert.equal(ids.slice(0, 4).filter(Boolean).length, 4 - ids.filter((x) => !x).length); const full = ids.findIndex((x) => !x); assert.ok(full >= 3 || full === -1, 'الثلث يسع ثلاثًا على الأقلّ');
    while (await w.share.putDraft('more', { title: 'x' }, long)); // حتّى الامتلاء
    base.set(w.share.COPY(ids[1]), '1'); const late = await w.share.putDraft('late', { title: 'x' }, long); assert.ok(late, 'المستلَمة أفسحت'); assert.equal(await w.share.load(ids[1]), null); assert.ok(await w.share.load(ids[0]), 'غير المستلَمة تبقى');
    const lines = Array.from({ length: 95 }, (_, i) => ({ t: 'بار سريع رقم ' + i })), r = await w.run('POST', 'publish', {}, frame({ title: 'راب', type: 'rap', lines })); assert.equal(r.code, 200); assert.match((await w.run('GET', 'page', { id: r.json.id })).html, /بار سريع رقم 94/);
  });
});
