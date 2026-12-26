// tests/song-cloud.test.cjs — v-song-cloud: الأغنية على كلّ أجهزة صاحبها (api/_lib/song-cloud.js + js/app-48-song-cloud.js)
// الجهازان يشغّلان كود الواجهة الحقيقيّ على كود الخادم الحقيقيّ؛ البديل هو Redis والمخزن (بنسخ قديمة وعلامات حذف كـB2) وحدهما.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const path = require('path');
const Module = require('module');
const { app, J, until, AR, read, root } = require('./_song-app.cjs');
const abs = (n) => path.join(root, 'api', '_lib', n);
const LANGS = ['bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh'];
const ENV = { SONG_CLOUD_ENDPOINT: 's3.eu-central-003.backblazeb2.com', SONG_CLOUD_BUCKET: 'songs-b', SONG_CLOUD_KEY_ID: 'KID', SONG_CLOUD_KEY: 'SECRET' };
const A = 'sd' + 'a1'.repeat(12), B = 'sd' + 'b2'.repeat(12);

function world(t, env) {
  const kvs = new Map(), z = {}, trash = new Set(), store = new Map(), w = { kvs, z, trash, store, down: null, hits: [], moved: {}, deleted: {} };
  const all = Object.assign({ SONG_CLOUD_REGION: '', SONG_CLOUD_GB: '', SONG_CLOUD_USER_MB: '' }, ENV, env), old = {};
  for (const k in all) { old[k] = process.env[k]; process.env[k] = all[k]; }
  const kv = {
    kvGetJSON: async (k) => (kvs.has(k) ? JSON.parse(kvs.get(k)) : null), kvGetRaw: async (k) => (kvs.has(k) ? kvs.get(k) : null), kvPutJSON: async (k, v) => { kvs.set(k, JSON.stringify(v)); },
    kvIncr: async (k) => { const n = (Number(kvs.get(k)) || 0) + 1; kvs.set(k, String(n)); return n; }, kvExpire: async () => 1,
    kvPipeline: async (cmds) => cmds.map(([o, k, ...a]) => {
      if (o === 'ZADD') { z[a[1]] = 1; return 1; } if (o === 'ZREM') { delete z[a[0]]; return 1; } if (o === 'ZRANGE') return w.badIndex ? null : Object.keys(z);
      if (o === 'SADD') { a.forEach((x) => trash.add(x)); return 1; } if (o === 'SREM') { trash.delete(a[0]); return 1; } if (o === 'SMEMBERS') return [...trash];
      if (o === 'DEL') { [k, ...a].forEach((x) => kvs.delete(x)); return 1; } throw new Error(o);
    }),
  };
  const mocks = { 'kv.js': kv, 'auth.js': { liveAccount: async (k) => ({ key: w.moved[k] || k, user: { deleted: !!w.deleted[k] } }) } }, files = Object.keys(mocks).concat('song-cloud.js').map(abs), saved = {};
  files.forEach((f) => { saved[f] = require.cache[f]; delete require.cache[f]; });
  for (const n in mocks) { const m = new Module(abs(n)); m.exports = mocks[n]; m.loaded = true; require.cache[abs(n)] = m; }
  w.C = require(abs('song-cloud.js'));
  const realFetch = global.fetch, realErr = console.error;
  console.error = () => {};
  global.fetch = async (url, init) => { // المخزن
    const u = new URL(url), key = decodeURIComponent(u.pathname.slice('/songs-b/'.length)), m = init.method; w.hits.push(m + ' ' + key);
    assert.equal(u.origin, 'https://s3.eu-central-003.backblazeb2.com'); assert.match(init.headers.Authorization, /^AWS4-HMAC-SHA256 Credential=KID\/\d{8}\/eu-central-003\/s3\/aws4_request, /); assert.ok(!url.includes('SECRET'));
    if (w.down) { const r = w.down(m, key); if (r) return r; }
    const vs = store.get(key) || [];
    if (m === 'PUT') { vs.push({ v: 'v' + w.hits.length, b: Buffer.from(init.body) }); store.set(key, vs); return new Response(''); }
    if (m === 'GET' && u.searchParams.has('versions')) return new Response([...store].filter(([k]) => k.startsWith(u.searchParams.get('prefix'))).flatMap(([k, l]) => l.map((x) => (x.b ? '<Version>' : '<DeleteMarker>') + '<Key>' + k + '</Key><VersionId>' + x.v + '</VersionId>' + (x.b ? '</Version>' : '</DeleteMarker>'))).join(''));
    if (m === 'GET') { const x = vs[vs.length - 1]; return x && x.b ? new Response(x.b) : new Response('<Code>NoSuchKey</Code>', { status: 404 }); }
    const v = u.searchParams.get('versionId'), left = vs.filter((x) => x.v !== v); // حذف بالاسم وحده يخفي ولا يحذف
    if (!v) { vs.push({ v: 'm' + w.hits.length }); store.set(key, vs); } else if (left.length) store.set(key, left); else store.delete(key);
    return new Response(null, { status: 204 });
  };
  t.after(() => { global.fetch = realFetch; console.error = realErr; files.forEach((f) => { delete require.cache[f]; if (saved[f]) require.cache[f] = saved[f]; }); for (const k in all) if (old[k] == null) delete process.env[k]; else process.env[k] = old[k]; });
  w.run = async (op, body, user) => { const o = { h: {} }; await w.C.run(op, {}, { setHeader: (k, v) => { o.h[k] = v; }, status(s) { o.s = s; return this; }, json(j) { o.j = j; }, send(b) { o.b = b; } }, body, user || 'sara'); return o; };
  /** جهاز: واجهة حقيقيّة، وشبكتها هي الخادم أعلاه */
  w.device = (o) => app(Object.assign({ cloud: true, server: async ({ op, body }) => {
    if (w.offline) throw new Error('net');
    let b = body; if (body instanceof Blob) { const raw = Buffer.from(await body.arrayBuffer()), nl = raw.indexOf(10); b = JSON.parse(raw.subarray(0, nl)); b.audio = raw.subarray(nl + 1); }
    if (!w.C.has(op)) return J({ error: 'not_found' }, 404);
    try { const r = await w.run(op, b, b.token); return r.b ? new Response(r.b, { status: r.s, headers: r.h }) : J(r.j, r.s); } catch (e) { return J({ error: 'unavailable' }, 503); }
  } }, o));
  w.versions = () => [...store.values()].reduce((n, l) => n + l.length, 0);
  return w;
}
const chat = (id, extra) => [{ id: 'p1', messages: [{ role: 'assistant', content: '🎵', cards: { kind: 'song', song: Object.assign({ id, state: 'done', title: 'أغنية', lines: [] }, extra) } }] }];
const same = async (blob, buf) => Buffer.from(await blob.arrayBuffer()).equals(buf);

test('١ جهازان: البطاقة ترفع نسختها، والجهاز الثاني يشغّلها بالمعرّف نفسه ولا ينزّلها ثانية، ومقطع من ثلاث قطع يصل كما هو', async (t) => {
  const w = world(t), file = crypto.randomBytes(w.C.PART * 2 + 777), a = w.device({ token: 'sara', projects: chat(A, { own: 1, unsaved: 1 }), clip: true }); a.idb['song-' + A] = new Blob([file], { type: 'audio/wav' });
  const ca = a.card(a.song()); await a.win.__omranSong.cloud.idle();
  assert.deepEqual(a.calls.map((c) => c.op), ['keep', 'part', 'part', 'part']); assert.ok(ca.textContent.includes(AR.songCloudOk)); assert.equal(a.song().unsaved, 0); assert.equal(w.store.size, 3);
  const b = w.device({ token: 'sara', projects: chat(A, { own: 1 }), clip: true }), cb = b.card(b.song()); await b.win.__omranSong.cloud.idle(); assert.equal(b.calls.length, 0, 'لا ملفّ هنا = لا رفع');
  cb.all((e) => /omSgPlay/.test(e.className))[0].fire('click'); await until(() => b.idb['song-' + A], 'نُزّلت'); assert.ok(await same(b.idb['song-' + A], file)); assert.equal(b.idb['song-' + A].type, 'audio/wav');
  const n = b.calls.length; delete b.win.__omranSong.kit.blobs[A]; assert.ok(await b.win.__omranSong.kit.blobOf(b.song())); assert.equal(b.calls.length, n); assert.ok(cb.textContent.includes(AR.songCloudOk));
});

test('٢ لصاحبها وحده: حساب آخر لا يقرأ ولا يكتب ولا يحذف، ومن غيّر اسمه يبقى له ما حفظه، ومن حُذف حسابه لا يحفظ', async (t) => {
  const w = world(t), buf = Buffer.alloc(3000, 5); await w.run('keep', { id: A, bytes: 3000 }); assert.equal((await w.run('part', { id: A, i: 0, audio: buf })).j.state, 'done');
  assert.equal((await w.run('pull', { id: A, i: 0 }, 'noor')).s, 404); assert.equal((await w.run('keep', { id: A, bytes: 9 }, 'noor')).s, 403); assert.equal((await w.run('part', { id: A, i: 0, audio: buf }, 'noor')).s, 404);
  await w.run('forget', { ids: [A] }, 'noor'); assert.equal(w.store.size, 1);
  w.moved.sara = 'saranew'; assert.ok((await w.run('pull', { id: A, i: 0 }, 'saranew')).b.equals(buf));
  w.deleted.old = true; assert.equal((await w.run('keep', { id: B, bytes: 9 }, 'old')).s, 401);
  for (const id of ['../x', 'sd1', '', null]) assert.equal((await w.run('keep', { id, bytes: 9 })).s, 400);
});

test('٣ حذف المحادثة يحذف كلّ نسخ الصوت، وما في محادثة أخرى يبقى، وحذف بلا شبكة يُكمَل لاحقًا', async (t) => {
  const w = world(t), ps = chat(A).concat({ id: 'p2', messages: chat(B)[0].messages.concat(chat(A)[0].messages) }), d = w.device({ token: 'sara', projects: ps }), idle = () => d.win.__omranSong.cloud.idle();
  for (const id of [A, B]) { d.idb['song-' + id] = new Blob([Buffer.alloc(5000, 1)]); d.win.omranSongCard(ps[id === A ? 0 : 1].messages[0].cards.song); } await idle(); assert.equal(w.store.size, 2);
  w.store.get('songs/' + B + '/0').unshift({ v: 'old', b: Buffer.alloc(9) }, { v: 'mk' });
  d.win.omranClipForget('p1'); await idle(); assert.equal(w.store.size, 2, 'الأغنية في محادثة ثانية');
  d.state.projects = d.state.projects.filter((p) => p.id !== 'p1'); w.offline = true; d.win.omranClipForget('p2'); await idle(); assert.equal(w.store.size, 2); w.offline = false;
  await w.device({ token: 'sara' }).win.__omranSong.cloud.idle(); assert.equal(w.store.size, 2, 'جهاز آخر بلا قائمة انتظار');
  const again = w.device({ token: 'sara', projects: [{ id: 'p9', messages: [] }] }); again.ls.aiapp_song_cloud_del = d.ls.aiapp_song_cloud_del; assert.ok(d.ls.aiapp_song_cloud_del.includes(A)); await again.win.__omranSong.cloud.idle();
  assert.equal(w.versions(), 0); assert.deepEqual(w.z, {}); assert.equal(w.trash.size, 0); assert.match(read('js/app-05-ui.js'), /__allIds\.forEach\([^\n]*omranClipForget\(id\)/);
});

test('٤ مجّانيّ يبقى مجّانيًّا: السقف الكلّيّ وسقف الحساب وحجم الملفّ، والمخزن الممتلئ يُقال، ولا أغنية تُحذف لأخرى', async (t) => {
  const w = world(t, { SONG_CLOUD_GB: '0.00001', SONG_CLOUD_USER_MB: '0.006' }), put = async (id, n, u) => { const r = await w.run('keep', { id, bytes: n }, u); if (r.j.state === 'go') await w.run('part', { id, i: 0, audio: Buffer.alloc(n, 2) }, u); return r.j.state; };
  assert.equal(await put(A, 5000), 'go'); assert.equal(await put(B, 5000), 'full', 'سقف الحساب'); assert.equal(await put(B, 5000, 'noor'), 'go'); assert.equal(await put('sd' + 'c3'.repeat(12), 900, 'ali'), 'full', 'السقف الكلّيّ'); assert.equal(w.store.size, 2);
  assert.equal(await put('sd' + 'd4'.repeat(12), w.C.MAX_FILE + 1), 'big');
  w.badIndex = true; await assert.rejects(w.run('keep', { id: 'sd' + 'e5'.repeat(12), bytes: 9 }, 'zed')); w.badIndex = false;
  const v = world(t); v.down = (m) => m === 'PUT' && new Response('<Error><Code>AccessDenied</Code><Message>Cannot upload files, storage cap exceeded.</Message></Error>', { status: 403 });
  const d = v.device({ token: 'sara', projects: chat(A) }); d.idb['song-' + A] = new Blob([Buffer.alloc(5000, 1)]); const c = d.card(d.song()); await d.win.__omranSong.cloud.idle(); assert.ok(c.textContent.includes(AR.songCloudFull)); assert.deepEqual(v.z, {});
});

test('٥ بلا مفاتيح: لا سطر ولا رفع ولا حذف حساب يتعطّل؛ وانقطاع في الوسط يُكمَل من قطعته', async (t) => {
  const w = world(t, { SONG_CLOUD_KEY: '' }), d = w.device({ token: 'sara', projects: chat(A) }); d.idb['song-' + A] = new Blob([Buffer.alloc(5000, 1)]); const c = d.card(d.song()); await d.win.__omranSong.cloud.idle();
  assert.deepEqual(d.calls.map((x) => x.op), ['keep']); assert.ok(!c.textContent.includes('☁️')); assert.deepEqual(await w.C.owned(new Set(['sara'])), []); assert.equal(w.hits.length, 0);
  const g = world(t), guest = g.device({ token: '', projects: chat(A) }); guest.idb['song-' + A] = new Blob(['x']); guest.card(guest.song()); await guest.win.__omranSong.cloud.idle(); assert.equal(guest.calls.length, 0);
  let k = 0; g.down = (m) => m === 'PUT' && ++k === 2 && new Response('', { status: 503 }); const file = crypto.randomBytes(g.C.PART + 50), e = g.device({ token: 'sara', projects: chat(A) }); e.idb['song-' + A] = new Blob([file]); e.card(e.song()); await e.win.__omranSong.cloud.idle();
  assert.equal(k, 3); assert.equal((await g.run('part', { id: A, i: 1, audio: Buffer.alloc(3) })).s, 400); assert.ok(Buffer.concat([(await g.run('pull', { id: A, i: 0 })).b, (await g.run('pull', { id: A, i: 1 })).b]).equals(file));
});

test('٦ مخزن متوقّف وقت الحذف: لا تُقرأ بعدها، وتبقى محسوبة حتّى تُحذف في أوّل حفظ، ولا يُحذف معها رفع جديد', async (t) => {
  const w = world(t), up = async (id) => { const r = await w.run('keep', { id, bytes: 3000 }); if (r.j.state === 'go') await w.run('part', { id, i: 0, audio: Buffer.alloc(3000, 4) }); return r.j.state; };
  await up(A); w.down = () => new Response('', { status: 503 }); assert.equal((await w.run('forget', { ids: [A] })).s, 200); assert.equal((await w.run('pull', { id: A, i: 0 })).s, 404); assert.equal(Object.keys(w.z).length, 1);
  assert.equal(await up(A), 'later'); w.down = null; assert.equal(await up(B), 'go'); assert.deepEqual([...w.store.keys()], ['songs/' + B + '/0']); assert.equal(w.trash.size, 0); assert.equal(await up(A), 'go'); assert.equal(w.store.size, 2);
});

test('٧ حذف الحساب يحذف صوته بكلّ أسمائه وحده، والربط: المسار والبناء والخصوصيّة و١٤ لغة بلا اسم مزوّد', async (t) => {
  const w = world(t); for (const [id, u] of [[A, 'sara'], [B, 'noor']]) { await w.run('keep', { id, bytes: 3000 }, u); await w.run('part', { id, i: 0, audio: Buffer.alloc(3000, 4) }, u); }
  await w.C.erase(await w.C.owned(new Set(['new', 'sara']))); assert.deepEqual([...w.store.keys()], ['songs/' + B + '/0']);
  const del = read('api/_lib/account-delete.js'); assert.ok(del.indexOf("song-cloud.js').owned(") < del.indexOf('await stopAutoRenew(token') && del.indexOf('await stopAutoRenew(token') < del.indexOf("song-cloud.js').erase("));
  assert.match(read('api/_lib/song.js'), /song-cloud\.js'\)\.run\(op, req, res, body, user\)/); assert.ok(require('../api/_lib/bundle-core.js').LATE_PARTS.includes('app-48-song-cloud.js')); assert.match(read('privacy.html'), /تخزين سحابية خاصة/);
  const EN = new Function('return {' + read('js/app-03-i18n-data.js').split('\n').filter((l) => l.includes('/* v-song-cloud: '))[1] + '}')(), keys = Object.keys(EN);
  for (const g of LANGS) { const l = read('i18n/' + g + '.js').split('\n').filter((x) => x.startsWith('/* v-song-cloud '))[0], I18N = { [g]: {} }; new Function('I18N', l)(I18N); assert.deepEqual(Object.keys(I18N[g]), keys, g); keys.forEach((k) => assert.ok(I18N[g][k] && I18N[g][k] !== EN[k], g + k)); }
  assert.ok(!/backblaze|cloudflare|amazon/i.test(JSON.stringify([AR, EN]))); assert.ok(!/SONG_CLOUD_/.test(read('js/app-48-song-cloud.js')));
});
