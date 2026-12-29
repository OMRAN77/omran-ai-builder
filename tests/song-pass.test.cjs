// tests/song-pass.test.cjs — v-song-pass: المالك «اشغله في الهاتف بدون مفتاح» — الأغنية تعبر بين أجهزة صاحبها عبر قاعدة البيانات
// كود الواجهة الحقيقيّ (app-45 وapp-48) على song-cloud وsong-pass وsong-share الحقيقيّة؛ البديل Redis وحده.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const path = require('path');
const Module = require('module');
const { app, J, until, AR, read, root } = require('./_song-app.cjs');
const abs = (n) => path.join(root, 'api', '_lib', n);
const A = 'sd' + 'a1'.repeat(12), B = 'sd' + 'b2'.repeat(12), C = 'sd' + 'c3'.repeat(12), D = 'sd' + 'd4'.repeat(12), MB = 1048576;
const ENVS = ['SONG_CLOUD_ENDPOINT', 'SONG_CLOUD_BUCKET', 'SONG_CLOUD_KEY_ID', 'SONG_CLOUD_KEY', 'SONG_STORE_MB'];

function world(t, env) {
  const kvs = new Map(), z = {}, sets = {}, w = { kvs, z, sets, want: {}, before: null }, old = {};
  for (const k of ENVS) { old[k] = process.env[k]; delete process.env[k]; } Object.assign(process.env, env || {});
  const get = (k) => (kvs.has(k) ? kvs.get(k) : null), S = (k) => (sets[k] = sets[k] || new Set());
  const kv = {
    kvGetJSON: async (k) => JSON.parse(get(k)), kvGetRaw: async (k) => get(k), kvPutJSON: async (k, v) => { kvs.set(k, JSON.stringify(v)); },
    kvSetIfAbsent: async (k, v, ttl) => { assert.ok(ttl > 0, k); if (w.slow) await new Promise((f) => setTimeout(f, w.slow)); if (w.full && k.startsWith('db/song/')) throw new Error('OOM command not allowed'); if (kvs.has(k)) return false; kvs.set(k, v); return true; }, kvIncrBy: async (k, a) => { const n = (Number(get(k)) || 0) + a; kvs.set(k, String(n)); return n; }, kvExpire: async () => 1,
    kvList: async (p) => [...kvs.keys()].filter((k) => k.startsWith(p)),
    kvPipeline: async (cmds) => cmds.map(([o, k, ...a]) => {
      if (/^db\/song-pass\/w\//.test(k)) {
        const q = (w.want[k] = w.want[k] || new Map()), up = () => [...q].sort((x, y) => x[1] - y[1]);
        if (o === 'ZADD') { const nx = a[0] === 'NX'; if (nx) a.shift(); for (let i = 0; i < a.length; i += 2) if (!nx || !q.has(a[i + 1])) { q.delete(a[i + 1]); q.set(a[i + 1], Number(a[i])); } }
        else if (o === 'ZREM') a.forEach((x) => q.delete(x)); else if (o === 'ZRANGE') return up().map((x) => x[0]); else if (o === 'ZSCORE') return q.has(a[0]) ? String(q.get(a[0])) : null;
        else if (o === 'ZREMRANGEBYRANK') up().slice(0, Math.max(0, q.size + Number(a[1]) + 1)).forEach((x) => q.delete(x[0])); else if (o === 'ZREMRANGEBYSCORE') up().filter((x) => x[1] <= Number(a[1])).forEach((x) => q.delete(x[0])); else assert.equal(o, 'EXPIRE');
        return 1;
      }
      if (o === 'MGET') return [k, ...a].map(get); if (o === 'SET') { assert.equal(a[1], 'EX'); assert.ok(Number(a[2]) > 0); kvs.set(k, a[0]); return 'OK'; }
      if (o === 'ZADD') { if (a[0] === 'XX') { a.shift(); if (!z[a[1]]) return 0; } (w.exp = w.exp || {})[a[1]] = Number(a[0]); z[a[1]] = z[a[1]] || Object.keys(z).length + 1; return 1; } if (o === 'ZRANGEBYSCORE') return Object.keys(z).filter((m) => w.exp[m] <= Number(a[1])); if (o === 'ZREM') { delete z[a[0]]; return 1; } if (o === 'ZRANGE') return Object.keys(z); if (o === 'ZREMRANGEBYSCORE' || o === 'EXPIRE') return 0;
      if (o === 'DEL') { [k, ...a].forEach((x) => kvs.delete(x)); return 1; } throw new Error(o);
    }),
  };
  const mocks = { 'kv.js': kv, 'auth.js': { liveAccount: async (k) => ({ key: k, user: { deleted: k === 'gone' } }) }, 'media-purge.js': { setIfAbsentWithRoom: (x, k, v, ttl) => { w.purged = 1; return kv.kvSetIfAbsent(k, v, ttl); } } };
  const files = Object.keys(mocks).concat('song-cloud.js', 'song-pass.js', 'song-share.js').map(abs), saved = {};
  files.forEach((f) => { saved[f] = require.cache[f]; delete require.cache[f]; });
  for (const n in mocks) { const m = new Module(abs(n)); m.exports = mocks[n]; m.loaded = true; require.cache[abs(n)] = m; }
  const C = require(abs('song-cloud.js')); w.P = require(abs('song-pass.js')); w.S = require(abs('song-share.js')); w.PART = C.PART;
  t.after(() => { files.forEach((f) => { delete require.cache[f]; if (saved[f]) require.cache[f] = saved[f]; }); for (const k of ENVS) if (old[k] == null) delete process.env[k]; else process.env[k] = old[k]; });
  w.run = async (op, body, user) => { const o = { h: {} }; assert.ok(C.has(op), op); await C.run(op, {}, { setHeader: (k, v) => { o.h[k] = v; }, status(s) { o.s = s; return this; }, json(j) { o.j = j; }, send(b) { o.b = b; } }, body, user || 'sara'); return o; };
  w.up = async (id, buf, user) => { let r = await w.run('keep', { id, bytes: buf.length }, user); while (r.j.state === 'go') { const i = r.j.from; r = await w.run('part', { id, i, bytes: buf.length, audio: buf.subarray(i * w.PART, (i + 1) * w.PART) }, user); } return r.j.state; };
  w.device = (o) => app(Object.assign({ cloud: true, server: async ({ op, body }) => {
    let b = body; if (body instanceof Blob) { const raw = Buffer.from(await body.arrayBuffer()), nl = raw.indexOf(10); b = JSON.parse(raw.subarray(0, nl).toString()); b.audio = raw.subarray(nl + 1); }
    if (op === 'audio') return J({ error: 'not_found' }, 404); if (w.before) await w.before(op, b);
    const r = await w.run(op, b, b.token); return r.b ? new Response(r.b, { status: r.s, headers: r.h }) : J(r.j, r.s);
  } }, o));
  w.copies = () => Object.keys(z).filter((m) => m.split('|')[1] === 'c').length;
  return w;
}
const chat = (id) => [{ id: 'p1', messages: [{ role: 'assistant', cards: { kind: 'song', song: { id, state: 'done', title: 'أغنية', lines: [{ t: 'سطر' }] } } }] }];
const same = async (blob, buf) => Buffer.from(await blob.arrayBuffer()).equals(buf);
const idle = (d) => d.win.__omranSong.cloud.idle(), play = (c) => c.all((e) => /omSgPlay/.test(e.className))[0], ops = (d) => d.calls.map((c) => c.op);

test('١ أغنية جديدة: تُرفع وحدها أسبوعًا، والهاتف يشغّلها ثمّ تبقى عليه بلا تنزيل ثانٍ', async (t) => {
  const w = world(t), file = crypto.randomBytes(3 * MB), a = w.device({ token: 'sara', projects: chat(A) }); a.win.__omranSong.kit.blobs[A] = new Blob([file], { type: 'audio/mpeg' });
  const ca = a.card(a.song()); await idle(a); assert.deepEqual(ops(a), ['keep', 'part']); assert.ok(ca.textContent.includes(AR.songPassOk)); assert.ok(!ca.textContent.includes(AR.songCloudOk)); assert.equal(a.ls.aiapp_song_cloud, undefined, 'ليست نسخة دائمة');
  const b = w.device({ token: 'sara', projects: chat(A) }), cb = b.card(b.song()); await idle(b); assert.equal(ops(b)[0], 'wants');
  play(cb).fire('click'); await until(() => play(cb).textContent === '❚❚', 'اشتغلت'); assert.ok(await same(b.idb['song-' + A], file)); assert.equal(b.idb['song-' + A].type, 'audio/mpeg');
  delete b.win.__omranSong.kit.blobs[A]; await b.win.__omranSong.kit.blobOf(b.song()); assert.equal(ops(b).filter((x) => x === 'pull').length, 1);
});

test('٢ أغنية قديمة: لا تُرفع بفتح محادثتها؛ ▶ في الهاتف يطلبها، وجهازها يرفعها حين يُفتح، فتصل وحدها', async (t) => {
  const w = world(t), file = crypto.randomBytes(w.PART + 999), pc = w.device({ token: 'sara', projects: chat(A) }); pc.idb['song-' + A] = new Blob([file], { type: 'audio/wav' }); pc.card(pc.song()); await idle(pc); assert.deepEqual(ops(pc), ['wants']);
  let up = false; w.before = async (op) => { if (op === 'pull' && phone && ops(phone).filter((x) => x === 'pull').length === 3 && !up) { up = true; const again = w.device({ token: 'sara', projects: chat(A) }); again.idb['song-' + A] = pc.idb['song-' + A]; again.card(again.song()); await idle(again); assert.deepEqual(ops(again), ['wants', 'keep', 'part', 'part']); } };
  const phone = w.device({ token: 'sara', projects: chat(A) }), c = phone.card(phone.song()); await idle(phone);
  play(c).fire('click'); await until(() => c.textContent.includes(AR.songPassAsk), 'طُلبت'); assert.ok(!c.textContent.includes(AR.songGone));
  await until(() => play(c).textContent === '❚❚', 'اشتغلت وحدها بعد أن ضغط وانتظر'); assert.ok(await same(phone.idb['song-' + A], file));
  assert.deepEqual((await w.run('wants', {})).j.ids, [], 'الطلب انتهى');
});

test('٣ لصاحبها وحده: حساب آخر لا يقرأها ولا يراها مطلوبة ولا يحذفها، والرابط العامّ لا يفتحها، والحذف يمحوها', async (t) => {
  const w = world(t), f = crypto.randomBytes(5000); assert.equal(await w.up(A, f), 'done'); assert.equal((await w.run('pull', { id: A, i: 0 }, 'noor')).s, 404); assert.deepEqual((await w.run('wants', {})).j.ids, []); assert.deepEqual((await w.run('wants', {}, 'noor')).j.ids, [A]);
  await w.run('forget', { ids: [A] }, 'noor'); assert.ok((await w.run('pull', { id: A, i: 0 })).b.equals(f)); const o = {}; await w.S.audio({ query: { id: w.P.partId('sara', A, 0) }, headers: {} }, { setHeader() {}, status(s) { o.s = s; return this; }, json() {}, end() {} }); assert.equal(o.s, 404);
  const own = await w.S.ownedSongKeys({ kvList: async (p) => [...w.kvs.keys()].filter((k) => k.startsWith(p)), kvGetJSON: async (k) => JSON.parse(w.kvs.get(k)) }, new Set(['sara'])); assert.equal(own.members.length, 1, 'حذف الحساب يجدها');
  await w.run('forget', { ids: [A] }); assert.equal(w.copies(), 0); assert.equal([...w.kvs.keys()].filter((k) => k.startsWith('db/song/')).length, 0); assert.equal((await w.run('keep', { id: A, bytes: 9 }, 'gone')).s, 401);
});

test('٤ الميزانيّة نفسها: النسخ العابرة تتنحّى من الأقدم، ولا تمنع رابط إهداء، ومن سقطت نسخته تُطلب ثانية', async (t) => {
  const w = world(t, { SONG_STORE_MB: '12' }), song = crypto.randomBytes(1.5 * MB), used = () => Object.keys(w.z).reduce((n, m) => n + Number(m.split('|')[2]), 0);
  for (const [i, u] of ['u1', 'u2', 'u3', 'u4'].entries()) assert.equal(await w.up(A, song, u), 'done', u + i); assert.equal(w.copies(), 2, 'نصف الميزانيّة'); assert.equal((await w.run('pull', { id: A, i: 0 }, 'u1')).s, 404); assert.ok((await w.run('pull', { id: A, i: 0 }, 'u4')).b);
  assert.equal(await w.up(B, song, 'u4'), 'done'); assert.equal((await w.run('pull', { id: A, i: 0 }, 'u4')).s, 404, 'حصّة الحساب: أقدم نسخه هو'); assert.ok((await w.run('pull', { id: A, i: 0 }, 'u3')).b, 'لا نسخة غيره');
  for (const u of ['g1', 'g2', 'g3', 'g4']) assert.ok(await w.S.put('s', { owner: u }, song.subarray(0, 1.4 * MB), 100), 'رابط ' + u); assert.ok(used() <= 12 * MB, String(used())); assert.deepEqual((await w.run('wants', {}, 'u4')).j.ids, [A]);
});

test('٥ ملفّ لا يعبر يُقال للهاتف، وسقف اليوم له رسالته، ومفاتيح المخزن تُطفئ العبور', async (t) => {
  const w = world(t), pc = w.device({ token: 'sara', projects: chat(A) }); await w.run('pull', { id: A, i: 0 }); pc.idb['song-' + A] = new Blob([Buffer.alloc(w.P.MAX_FILE + 1)]); pc.card(pc.song()); await idle(pc); await idle(pc); assert.deepEqual(ops(pc), ['wants', 'keep']); assert.deepEqual((await w.run('wants', {})).j.ids, []);
  const ph = w.device({ token: 'sara', projects: chat(A) }), k = ph.win.__omranSong.kit; ph.card(ph.song()); assert.equal(await k.blobOf(ph.song()), null); assert.equal(k.lost(A), 'songPassBig');
  await w.up(B, Buffer.alloc(2000, 1)); w.kvs.set('db/song-cloud/d/p/' + new Date().toISOString().slice(0, 10) + '/all', '999999999'); const p2 = w.device({ token: 'sara', projects: chat(B) }); assert.equal(await p2.win.__omranSong.kit.blobOf(p2.song()), null); assert.equal(p2.win.__omranSong.kit.lost(B), 'songCloudDay');
  const g = w.device({ token: '', projects: chat(D) }); g.card(g.song()); await idle(g); assert.equal(g.calls.length, 0, 'زائر');
  Object.assign(process.env, { SONG_CLOUD_ENDPOINT: 'x', SONG_CLOUD_BUCKET: 'x', SONG_CLOUD_KEY_ID: 'x', SONG_CLOUD_KEY: 'x' }); assert.deepEqual((await w.run('wants', {})).j, { ids: [] });
});

test('٦ جهازان يرفعان القطعة نفسها معًا، وسجلّ بلا صوته: لا «done» كاذب، والهاتف يأخذها', async (t) => {
  const w = world(t), f = crypto.randomBytes(MB); w.slow = 4; const two = await Promise.all([w.up(A, f), new Promise((ok) => setTimeout(ok, 6)).then(() => w.up(A, f))]); w.slow = 0; assert.ok(two.includes('done')); assert.ok((await w.run('pull', { id: A, i: 0 })).b.equals(f)); assert.equal(w.copies(), 1);
  w.kvs.delete('db/song/' + w.P.partId('sara', A, 0) + ':1'); assert.equal((await w.run('pull', { id: A, i: 0 })).s, 404); assert.deepEqual((await w.run('wants', {})).j.ids, [A]); assert.equal(await w.up(A, f), 'done'); assert.ok((await w.run('pull', { id: A, i: 0 })).b.equals(f));
});

test('٧ ▶ أثناء السؤال الدوريّ لا يخرب الملفّ، والانتظار يكمل بعد إعادة فتح الصفحة وتغيب رسالته', async (t) => {
  const w = world(t), f = crypto.randomBytes(w.PART + 50), d = w.device({ token: 'sara', projects: chat(A) }), S = d.win.__omranSong; d.card(d.song()); await w.up(A, f); w.before = () => new Promise((ok) => setTimeout(ok, 5));
  const [x] = await Promise.all([S.cloud.get(d.song()), S.cloud.get(d.song()), S.kit.blobOf(d.song())]); assert.ok(await same(x, f)); assert.ok(await same(d.idb['song-' + A], f)); assert.equal(ops(d).filter((o) => o === 'pull').length, 2);
  w.before = null; const e = w.device({ token: 'sara', projects: chat(B) }); e.ctx.document.hidden = true; e.ls.aiapp_song_wait = JSON.stringify({ [B]: Date.now() }); const c = e.card(e.song()); await w.up(B, f); assert.ok(!e.idb['song-' + B]); e.ctx.document.hidden = false;
  e.win.__omranSong.cloud.wake(); await until(() => c.textContent.includes(AR.songPassCame), 'وصلت'); assert.ok(await same(e.idb['song-' + B], f)); assert.equal(e.ls.aiapp_song_wait, '{}');
});

test('٨ قاعدة ممتلئة: لا نسخة ولا تنظيف لروابط الناس لأجلها، والتنظيف يمحو النسخ أوّلًا؛ ورابط مرفوض لا يمحو نسخة أحد؛ وأحدث الطلبات يُسجَّل', async (t) => {
  const w = world(t, { SONG_STORE_MB: '12' }), song = crypto.randomBytes(1.5 * MB); w.full = 1; assert.equal(await w.up(A, song), 'later'); assert.ok(!w.purged); assert.equal(w.copies(), 0); w.full = 0;
  assert.equal(await w.up(A, song, 'u1'), 'done'); assert.equal(await w.up(A, song, 'u2'), 'done'); for (const u of ['g1', 'g2', 'g3']) await w.S.put('s', { owner: u }, song, 100); const n = w.copies(); assert.ok(n > 0); assert.equal(await w.S.put('s', { owner: 'g1' }, song, 100), ''); assert.equal(w.copies(), n);
  await w.S.dropCopies(require(abs('kv.js'))); assert.equal(w.copies(), 0); assert.equal(Object.keys(w.z).length, 3, 'الروابط باقية'); assert.match(read('api/_lib/media-purge.js'), /dropCopies\(kv\)/);
  for (let i = 0; i < 45; i++) await w.run('pull', { id: 'sd' + String(i).padStart(24, '0'), i: 0 }); const ids = (await w.run('wants', {})).j.ids; assert.equal(ids.length, 40); assert.ok(ids.includes('sd' + '44'.padStart(24, '0')));
  for (let i = 0; i < 60; i++) await w.run('part', { id: B, i: 0, bytes: w.PART + 1, audio: Buffer.alloc(w.PART) }, 'greedy'); assert.ok(Number(w.kvs.get('db/song-cloud/d/u/' + new Date().toISOString().slice(0, 10) + '/all')) < 210e6, 'حساب واحد لا يأكل حصّة الكلّ');
});

test('٩ الانتظار: ضغطة بعد يومين تجدّده، وطلب جديد لا ينتظر قديمًا، وستّ أغانٍ تُسأل كلّها؛ وبمفاتيح تُرفع بطاقات رُسمت والصفحة مخفيّة', async (t) => {
  const w = world(t), f = crypto.randomBytes(2000), id = (i) => 'sd' + String(i).padStart(24, '0'), d = w.device({ token: 'sara', projects: [0, 1, 2, 3, 4, 5, 6].flatMap((i) => chat(id(i))) }), C = d.win.__omranSong.cloud, song = (i) => d.win.__omranSong.kit.find(id(i));
  d.ls.aiapp_song_wait = JSON.stringify({ [id(0)]: Date.now() - 3 * 86400000 }); assert.equal(await C.get(song(0)), 'ask'); assert.ok(Date.now() - JSON.parse(d.ls.aiapp_song_wait)[id(0)] < 60000); for (let i = 1; i < 7; i++) await C.get(song(i));
  for (const i of [0, 6]) await w.up(id(i), f); await until(() => d.idb['song-' + id(0)] && d.idb['song-' + id(6)], 'الأقدم والأحدث'); assert.equal(Object.keys(JSON.parse(d.ls.aiapp_song_wait)).length, 5); d.ctx.document.hidden = true;
  const ops2 = [], k = app({ cloud: true, token: 'sara', projects: chat(A).concat(chat(B)), server: async ({ op, body }) => { ops2.push(op); if (op === 'part') return J({ state: 'done', from: 1 }); return J(op === 'keep' ? { state: 'go', from: 0 } : { ids: [] }); } });
  k.ctx.navigator = { userAgent: 'Mozilla/5.0 (Linux; Android 12) Mobile', connection: { type: 'wifi' } }; k.ctx.document.hidden = true; k.idb['song-' + A] = new Blob([f]); k.card(k.win.__omranSong.kit.find(A)); await idle(k); assert.deepEqual(ops2, []); k.win.__omranSong.kit.blobs[B] = new Blob([f]); k.card(k.win.__omranSong.kit.find(B)); for (let i = 0; i < 3; i++) await idle(k); assert.equal(ops2.filter((x) => x === 'part').length, 2);
});

test('١٠ لا يعد بما لم يحدث: هاتف بلا مساحة يقولها، وجهاز لم يستطع الإرسال يقولها، والانتظار يظهر بعد إعادة الفتح', async (t) => {
  const w = world(t), f = crypto.randomBytes(2000), d = w.device({ token: 'sara', projects: chat(A), idbDown: true }), c = d.card(d.song()); await w.up(A, f);
  play(c).fire('click'); await until(() => play(c).textContent === '❚❚' && c.textContent.includes(AR.songUnsaved), 'تشتغل وتقول إنّها لم تُحفظ'); assert.ok(!c.textContent.includes(AR.songPassCame)); assert.ok(!d.song().unsaved, 'لا تُكتب في المحادثة فتظهر على الأجهزة كلّها');
  const e = w.device({ token: 'sara', projects: chat(B) }); e.ctx.document.hidden = true; e.ls.aiapp_song_wait = JSON.stringify({ [B]: Date.now() }); const k = e.card(e.song()); await until(() => k.textContent.includes(AR.songPassAsk), 'ما زالت في الطريق');
  await w.run('pull', { id: D, i: 0 }); const pc = w.device({ token: 'sara', projects: chat(D).concat(chat(C)) }), find = (id) => pc.win.__omranSong.kit.find(id), run = w.run; pc.idb['song-' + D] = new Blob([f]); w.run = async (op, b, u) => (op === 'keep' ? { s: 200, h: {}, j: { state: 'later', pass: 7 } } : run(op, b, u));
  const box = pc.card(find(D)); for (let i = 0; i < 3; i++) await idle(pc); assert.deepEqual(ops(pc), ['wants', 'keep']); assert.ok(!box.textContent.includes(AR.songPassLater), 'مرّة واحدة قد تكون جهازًا آخر يرفعها');
  require('vm').runInContext('{ const n = Date.now; Date.now = () => n() + 600000; }', pc.ctx); pc.card(find(C)); for (let i = 0; i < 3; i++) await idle(pc); assert.deepEqual(ops(pc), ['wants', 'keep', 'wants', 'keep']); assert.ok(box.textContent.includes(AR.songPassLater));
});

test('١١ البدء وحدها: لآخر أغنية ضغط ▶ عليها فقط، لا بعد «تحميل»، ولا فوق مايك مفتوح أو ردّ يُقرأ', async (t) => {
  const w = world(t), f = crypto.randomBytes(2000), K = (d) => d.win.__omranSong.kit;
  const ask = async (act) => { const d = w.device({ token: 'sara', projects: chat(A).concat(chat(B)) }), a = d.card(K(d).find(A)), b = d.card(K(d).find(B)); await act(d, a, b); await w.up(A, f); await w.up(B, f); await until(() => d.idb['song-' + A], 'وصلت'); await new Promise((r) => setTimeout(r, 20)); await w.run('forget', { ids: [A, B] }); return [play(a).textContent, play(b).textContent, a.textContent.includes(AR.songPassCame)]; };
  const tap = async (c) => { play(c).fire('click'); await until(() => c.textContent.includes(AR.songPassAsk), 'طُلبت'); };
  assert.deepEqual(await ask((d, a) => tap(a)), ['❚❚', '▶', false]);
  assert.deepEqual(await ask(async (d) => { assert.equal(await K(d).blobOf(K(d).find(A)), null); }), ['▶', '▶', true]);
  assert.deepEqual(await ask(async (d, a) => { await tap(a); d.ctx.isListening = true; }), ['▶', '▶', true]);
  assert.deepEqual(await ask(async (d, a) => { await tap(a); d.ctx.currentCloudAudio = {}; }), ['▶', '▶', true]);
  assert.deepEqual((await ask(async (d, a, b) => { await tap(a); await tap(b); })).slice(0, 2), ['▶', '❚❚']);
});

test('١٢ أغانيه القديمة كلّها تصل بلا ضغطة: ثلاث في الجولة، والمضغوطة أوّلًا، وفي الاتّجاهين', async (t) => {
  const vm = require('vm'), w = world(t, { SONG_STORE_MB: '60' }), id = (i) => 'sd' + String(i).padStart(24, '0'), f = (i) => Buffer.alloc(900 + i, i), all = [...Array(10).keys()], ps = () => all.flatMap((i) => Object.assign(chat(id(i)), {})).map((p, i) => Object.assign(p, { id: 'p' + i, updatedAt: 100 - i }));
  const pc = w.device({ token: 'sara', projects: ps() }), ph = w.device({ token: 'sara', projects: ps() }); all.slice(0, 9).forEach((i) => { pc.idb['song-' + id(i)] = new Blob([f(i)]); }); ph.idb['song-' + id(9)] = new Blob([f(9)]);
  const turn = async (d) => { vm.runInContext('{ const n = Date.now; Date.now = () => n() + 60000; }', d.ctx); await d.win.__omranSong.cloud.look(9000); for (let i = 0; i < 6; i++) await idle(d); await new Promise((r) => setTimeout(r, 15)); }, got = (d) => all.filter((i) => d.idb['song-' + id(i)]);
  await turn(ph); assert.deepEqual(ops(ph), ['wants'], 'سؤال واحد لكلّ الناقص'); assert.equal(await ph.win.__omranSong.cloud.get(ph.win.__omranSong.kit.find(id(8))), 'ask');
  await turn(pc); await turn(ph); assert.equal(ops(pc).filter((x) => x === 'keep').length, 4, 'المضغوطة وثلاث'); assert.ok(got(ph).includes(8)); assert.equal(got(ph).length, 5);
  for (let i = 0; i < 3; i++) { await turn(pc); await turn(ph); } assert.deepEqual(got(ph), all); for (const i of all) assert.ok(await same(ph.idb['song-' + id(i)], f(i)), String(i)); assert.deepEqual(got(pc), all, 'أغنية الهاتف وصلت الكمبيوتر');
  const n = ph.calls.length; await turn(ph); assert.ok(ph.calls.slice(n).every((c) => c.op === 'wants' && !c.body.need.length)); assert.equal(ops(ph).filter((x) => x === 'pull').length, 10, 'لا تنزيل ثانٍ');
});

test('١٣ النقل الصامت بحدود: بيانات الجوّال تنتظر ▶، وهاتف بلا مساحة لا يعيد التنزيل، والكبيرة والضائعة لا يُسأل عنهما دائمًا', async (t) => {
  const vm = require('vm'), w = world(t), f = crypto.randomBytes(3000), turn = async (d, ms) => { vm.runInContext('{ const n = Date.now; Date.now = () => n() + ' + (ms || 60000) + '; }', d.ctx); await d.win.__omranSong.cloud.look(9000); for (let i = 0; i < 4; i++) await idle(d); await new Promise((r) => setTimeout(r, 15)); }; await w.up(A, f);
  const cell = w.device({ token: 'sara', projects: chat(A) }); cell.ctx.navigator = { connection: { type: 'cellular' } }; await turn(cell); assert.deepEqual(ops(cell), ['wants']); const c = cell.card(cell.song()); play(c).fire('click'); await until(() => play(c).textContent === '❚❚', '▶ تشغّلها فورًا');
  const full = w.device({ token: 'sara', projects: chat(A), idbDown: true }), k = full.card(full.song()); await idle(full); await turn(full); await turn(full); assert.equal(ops(full).filter((x) => x === 'pull').length, 1); assert.ok(!k.textContent.includes(AR.songUnsaved), 'لم يطلبها فلا تنبيه');
  await w.run('keep', { id: B, bytes: 11 * MB }); const e = w.device({ token: 'sara', projects: chat(B).concat(chat(D)) }); await turn(e); await turn(e); const need = (x) => x.calls.filter((y) => y.op === 'wants').map((y) => y.body.need.length); assert.deepEqual(need(e), [2, 1]);
  await turn(e, 15 * 86400000); assert.equal(need(e)[2], 0, 'أسبوعان بلا جهاز فيه ملفّها');
  const o = await w.run('wants', { need: [D] }, 'other'); assert.deepEqual(o.j.ready, []); assert.deepEqual((await w.run('wants', { need: [A] }, 'other')).j.ready, [], 'لصاحبها وحده');
});

const late = (d, ms) => require('vm').runInContext('{ const n = Date.now; Date.now = () => n() + ' + (ms || 60000) + '; }', d.ctx);
const round = async (d, ms) => { late(d, ms); await d.win.__omranSong.cloud.look(9000); for (let i = 0; i < 6; i++) { await idle(d); await new Promise((r) => setTimeout(r, 4)); } };
const nth = (i) => 'sd' + String(i).padStart(24, '0'), chats = (n) => Array.from({ length: n }, (_, i) => Object.assign(chat(nth(i))[0], { id: 'p' + i, updatedAt: 1000 - i }));

test('١٤ النقل الصامت لا يمسح أغنية جديدة ولا مضغوطة لم تُستلم، ولا يرفع لجهاز مغلق إلّا ما يسع، ويكمل حين تُستلم', async (t) => {
  const w = world(t), f = crypto.randomBytes(2.9 * MB), pc = w.device({ token: 'sara', projects: chats(9) }), ph = w.device({ token: 'sara', projects: chats(9) }), parts = () => ops(pc).filter((x) => x === 'part').length; for (let i = 0; i < 9; i++) pc.idb['song-' + nth(i)] = new Blob([f]);
  await round(ph); assert.equal(await ph.win.__omranSong.cloud.get(ph.win.__omranSong.kit.find(nth(8))), 'ask'); assert.equal(await w.up(A, f), 'done', 'أغنية جديدة');
  for (let i = 0; i < 5; i++) await round(pc); assert.equal(parts(), 2, 'المضغوطة وواحدة، ثمّ لا مكان'); for (const x of [A, nth(8)]) assert.ok((await w.run('pull', { id: x, i: 0 })).b, 'باقية');
  assert.equal(await w.up(A, f), 'done'); await w.run('wants', { got: [A] }); for (let i = 0; i < 9; i++) { await round(ph); await round(pc); } await round(ph); assert.equal(Object.keys(ph.idb).length, 9); assert.equal(parts(), 9, 'كلّ أغنية مرّة');
});

test('١٥ حصّة النقل الصامت غير حصّة ▶ والجديدة، ومن على بيانات الجوّال أو لا يُعرف نوع شبكته لا يطلب، وصفحة قديمة لا ترفع الكلّ', async (t) => {
  const w = world(t), f = Buffer.alloc(500, 7), own = async (id) => { const k = await w.run('keep', { id, bytes: 500, auto: 1 }); if (k.j.state === 'go') await w.run('part', { id, i: 0, bytes: 500, audio: f, auto: 1 }); return k; }; let n = 0;
  for (let i = 0; i < 90; i++) assert.equal((await w.run('keep', { id: nth(99), bytes: 500, auto: 1 })).j.state, 'go', 'رفع لم يصل لا يُعدّ من حصّة اليوم'); for (let i = 0; i < 60; i++) if ((await own(nth(100 + i))).j.state === 'go') n++; assert.equal(n, 36); assert.equal(await w.up(A, f), 'done', 'الجديدة لها مكانها');
  for (const nav of [{ connection: { type: 'cellular' } }, { connection: { saveData: true, type: 'wifi' } }, { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari' }, { userAgent: 'Mozilla/5.0 (Macintosh)', maxTouchPoints: 5 }]) { const d = w.device({ token: 'sara', projects: chats(3) }); d.ctx.navigator = nav; await round(d); assert.deepEqual(d.calls.map((c) => [c.op, c.body.need.length]), [['wants', 0]], JSON.stringify(nav)); }
  const d = w.device({ token: 'sara', projects: chats(3) }); d.ctx.navigator = { userAgent: 'Mozilla/5.0 (Linux; Android 12)', connection: { type: 'wifi' } }; await round(d); assert.equal(d.calls[0].body.need.length, 3);
  const r = (await w.run('wants', {})).j; assert.deepEqual([r.ids.length, r.auto.length], [0, 3], 'الصفحة القديمة تقرأ ids وحدها'); await w.run('pull', { id: nth(1), i: 0 }); assert.deepEqual((await w.run('wants', {})).j.ids, [nth(1)]);
});

test('١٦ خرج من حسابه أثناء التنزيل: لا تُكتب الأغنية على الجهاز، ودخوله ثانية يعيدها؛ وأغانٍ ضاع ملفّها لا تحبس ما بعدها', async (t) => {
  const w = world(t), f = crypto.randomBytes(2000); await w.up(A, f); const d = w.device({ token: 'sara', projects: chat(A) }); w.before = async (op) => { if (op === 'pull') { d.state.projects = []; await new Promise((r) => setTimeout(r, 10)); } };
  await round(d); await round(d); assert.deepEqual(Object.keys(d.idb), []); w.before = null; d.state.projects = chat(A); await round(d); await round(d); assert.ok(d.idb['song-' + A]);
  const pc = w.device({ token: 'sara', projects: chats(36) }), ph = w.device({ token: 'sara', projects: chats(36) }); for (let i = 32; i < 36; i++) pc.idb['song-' + nth(i)] = new Blob([f]); for (let i = 0; i < 8; i++) { await round(ph); await round(pc); } await round(ph); assert.equal(Object.keys(ph.idb).length, 4);
});

test('١٧ أغانٍ جديدة لأصحاب جهاز واحد لا توقف النقل عن غيرهم؛ والمضغوطة تبقى لمن ضغطها ولو أخذها جهاز ثالث؛ وطلب ▶ يبقى طلبًا بعد يومين', async (t) => {
  const w = world(t), f = crypto.randomBytes(2.9 * MB), pair = (n) => [0, 1].map(() => w.device({ token: 'sara', projects: chats(n) })); for (let i = 0; i < 7; i++) assert.equal(await w.up(A.slice(0, -1) + i, f, 'one' + i), 'done');
  assert.ok(await w.S.room('sara') < f.length, 'اليوم الأوّل: لهم'); for (const m in w.exp) w.exp[m] -= 90000; assert.ok(await w.S.room('sara') >= f.length, 'بعد يوم تتنحّى');
  const [pc, ph] = pair(5); for (let i = 0; i < 5; i++) pc.idb['song-' + nth(i)] = new Blob([f]);
  assert.equal((await w.run('pull', { id: nth(4), i: 0 })).j.error, 'asked'); w.want[Object.keys(w.want).find((k) => !k.endsWith('/a'))].set(nth(4), Math.floor(Date.now() / 1000) - 2 * 86400); assert.deepEqual((await w.run('wants', {})).j.ids, [nth(4)]);
  for (let i = 0; i < 6; i++) { await round(ph); await round(pc); } await round(ph); assert.equal(Object.keys(ph.idb).length, 5); assert.ok((await w.run('pull', { id: nth(4), i: 0 })).b, 'لصاحب الضغطة');
  const mark = 'db/song-pass/t/' + w.P.partId('sara', nth(4), 0); assert.equal(w.kvs.get(mark), undefined); await w.run('wants', { got: [nth(4)] }); assert.equal(w.kvs.get(mark), '1');
});

test('١٨ جولة ثانية قبل أن تنتهي الأولى لا تعيد الصامتة بصفة جديدة؛ والكبيرة لا تحبس الصغيرة؛ وسجلّ تالف لا يُسكت الجهاز؛ والهاتف الممتلئ يتذكّر توقّفه', async (t) => {
  const w = world(t), f = crypto.randomBytes(2.9 * MB), pc = w.device({ token: 'sara', projects: chats(9) }), ph = w.device({ token: 'sara', projects: chats(9) }); for (let i = 0; i < 9; i++) pc.idb['song-' + nth(i)] = new Blob([i ? f : crypto.randomBytes(9.5 * MB)]);
  await w.up(A, f); await round(ph); w.before = (op) => (op === 'part' ? new Promise((r) => setTimeout(r, 25)) : null);
  for (let i = 0; i < 5; i++) { late(pc); await pc.win.__omranSong.cloud.look(0); } await idle(pc); await idle(pc); w.before = null;
  assert.ok(pc.calls.filter((c) => c.op === 'keep').length); for (const c of pc.calls.filter((x) => x.op === 'keep')) assert.equal(c.body.auto, 1); assert.ok((await w.run('pull', { id: A, i: 0 })).b, 'الجديدة باقية'); await round(ph); assert.equal(Object.keys(ph.idb).length, 2, 'الكبيرة لم تحبس ما بعدها');
  const g = pc.ctx.idbGet; pc.ctx.idbGet = async (k) => { if (k === 'song-' + nth(1)) throw new Error('damaged'); return g(k); }; const n = pc.calls.length; await round(pc); assert.ok(pc.calls.slice(n).some((c) => c.op === 'wants'));
  await w.up(D, Buffer.alloc(900)); const full = w.device({ token: 'sara', projects: chat(D), idbDown: true }); await round(full); assert.equal(ops(full).filter((x) => x === 'pull').length, 1);
  const again = w.device({ token: 'sara', projects: chat(D), idbDown: true }); Object.assign(again.ls, full.ls); await round(again); assert.equal(ops(again).filter((x) => x === 'pull').length, 0);
});

test('١٩ الجديدة والمضغوطة لا تنتظران النقل الصامت، والمضغوطة أثناء رفعها تصير لمن ضغط، ومن وصلته من رابط الإهداء لا يحبس المكان', async (t) => {
  const w = world(t), f = crypto.randomBytes(2.9 * MB), pc = w.device({ token: 'sara', projects: chats(8) }), ph = w.device({ token: 'sara', projects: chats(8) }), C = pc.win.__omranSong, sent = () => pc.calls.filter((c) => c.op === 'keep').map((c) => [c.body.id, c.body.auto]); for (let i = 0; i < 8; i++) pc.idb['song-' + nth(i)] = new Blob([f]);
  await round(ph); let tapped = 0; w.before = async (op, b) => { if (op === 'part' && !tapped++) { assert.equal((await w.run('pull', { id: b.id, i: 0 })).j.error, 'asked'); pc.state.projects.push(...chat(A)); C.kit.blobs[A] = new Blob([f]); pc.card(C.kit.find(A)); await new Promise((r) => setTimeout(r, 15)); } };
  await round(pc); const first = sent()[0][0]; w.before = null; assert.deepEqual(sent().map((x) => x[1]).slice(0, 2), [1, 0], 'الجديدة بعد أغنية واحدة لا بعد الدفعة'); assert.equal(sent()[1][0], A);
  const mark = (id) => w.kvs.get('db/song-pass/t/' + w.P.partId('sara', id, 0)), left = (id) => w.exp[Object.keys(w.z).find((m) => m.startsWith(w.P.partId('sara', id, 0)))] - Date.now() / 1000; assert.equal(mark(first), 't'); assert.ok(left(first) > 6 * 86400, 'أسبوع لا يوم');
  await w.run('wants', { got: [first] }); assert.equal(mark(first), 't', 'جهاز ثالث أخذها'); await w.run('wants', { mine: [first] }); assert.equal(mark(first), '1');
  const g = w.device({ token: 'sara', projects: chats(8) }); assert.equal(await g.win.__omranSong.cloud.get(g.win.__omranSong.kit.find(nth(7))), 'ask'); g.idb['song-' + nth(7)] = new Blob([f]); g.ctx.document.hidden = false; await round(g); assert.deepEqual(g.calls.filter((c) => c.op === 'wants')[0].body.mine, [nth(7)]); assert.ok(!(await w.run('wants', {})).j.ids.includes(nth(7)), 'لم تعد مطلوبة');
});

test('٢٠ «وحدة بس تفتح»: حفظ بطيء في الهاتف لا يوقف الباقي، والكمبيوتر يرفع وصفحته خلف غيرها، والهاتف المخفيّ لا يسأل', async (t) => {
  const w = world(t), f = crypto.randomBytes(2000), pc = w.device({ token: 'sara', projects: chats(3) }), ph = w.device({ token: 'sara', projects: chats(3) }), wifi = { userAgent: 'Mozilla/5.0 (Linux; Android 12) Mobile', connection: { type: 'wifi' } };
  ph.ctx.navigator = wifi; for (let i = 0; i < 3; i++) pc.idb['song-' + nth(i)] = new Blob([f]);
  const K = ph.win.__omranSong.kit, real = K.stash, sleep = K.sleep; K.sleep = (ms) => sleep(ms > 1000 ? ms / 100 : ms); K.stash = (...a) => sleep(150).then(() => real(...a)); // حفظ يأخذ أكثر من المهلة القديمة (٤ ث ÷ ١٠٠)
  pc.ctx.document.hidden = true; await round(ph); await round(pc); for (let i = 0; i < 2; i++) { await round(ph); await new Promise((z) => setTimeout(z, 600)); }
  assert.equal([0, 1, 2].filter((i) => ph.idb['song-' + nth(i)]).length, 3); assert.equal(ph.ls.aiapp_song_stop, undefined);
  const n = pc.calls.length; await round(pc, 3 * 3600000); assert.equal(pc.calls.length, n, 'بعد ساعتين بلا استعمال يسكت'); const h = w.device({ token: 'sara', projects: chats(3) }); h.ctx.navigator = wifi; h.ctx.document.hidden = true; await round(h); assert.equal(h.calls.length, 0);
});

test('٢١ حصّة البايتات تُقال قبل الرفع لا بعده، وصفحتان في الجهاز نفسه لا ترفعان معًا', async (t) => {
  const w = world(t), day = new Date().toISOString().slice(0, 10), who = require(abs('song-cloud.js')).whoOf('sara'), k = (kind, x) => 'db/song-cloud/d/' + kind + '/' + day + '/' + x, ask = async (auto) => (await w.run('keep', { id: A, bytes: 5 * MB, auto })).j.state;
  assert.equal(await ask(1), 'go'); for (const [kind, x, v] of [['ua', who, 118e6], ['ua', 'all', 598e6]]) { w.kvs.set(k(kind, x), String(v)); assert.equal(await ask(1), 'later', kind + x); assert.equal(await ask(0), 'go', 'الجديدة لها حصّتها'); w.kvs.delete(k(kind, x)); }
  w.kvs.set(k('u', who), String(198e6)); assert.equal(await ask(0), 'later'); w.kvs.delete(k('u', who)); assert.equal(w.kvs.has(k('s', who)), false, 'السؤال لا يُعدّ');
  const two = world(t), f = crypto.randomBytes(3000), ph = two.device({ token: 'sara', projects: chats(3) }); ph.ctx.navigator = { userAgent: 'Mozilla/5.0 (Linux; Android 12) Mobile', connection: { type: 'wifi' } }; await round(ph);
  let last = Promise.resolve(); const locks = { request: (n, fn) => { const r = last.then(fn); last = r.catch(() => {}); return r; } }, tabs = [0, 1].map(() => { const d = two.device({ token: 'sara', projects: chats(3) }); d.ctx.navigator = { locks }; for (let i = 0; i < 3; i++) d.idb['song-' + nth(i)] = new Blob([f]); return d; });
  await Promise.all(tabs.map((d) => round(d))); await Promise.all(tabs.map(idle)); assert.equal(tabs.flatMap(ops).filter((x) => x === 'part').length, 3);
});
