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
    kvIncrBy: async (k, a) => { const n = (Number(kvs.get(k)) || 0) + a; kvs.set(k, String(n)); return n; }, kvExpire: async () => 1,
    kvPipeline: async (cmds) => cmds.map(([o, k, ...a]) => {
      if (o === 'ZADD') { z[a[1]] = 1; return 1; } if (o === 'ZREM') { delete z[a[0]]; return 1; } if (o === 'ZRANGE') return w.badIndex ? null : Object.keys(z);
      if (o === 'MGET') return [k, ...a].map((x) => kvs.get(x) || null); if (o === 'SADD') { if (w.sadd) return null; a.forEach((x) => trash.add(x)); return 1; } if (o === 'SREM') { trash.delete(a[0]); return 1; } if (o === 'SMEMBERS') return [...trash];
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
    if (w.offline) throw new Error('net'); if (w.before) await w.before(op, body);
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
  assert.deepEqual(a.calls.map((c) => c.op), ['keep', 'part', 'part', 'part', 'tidy']); assert.ok(ca.textContent.includes(AR.songCloudOk)); assert.equal(a.song().unsaved, 0); assert.equal(w.store.size, 3);
  const b = w.device({ token: 'sara', projects: chat(A, { own: 1 }), clip: true }), cb = b.card(b.song()); await b.win.__omranSong.cloud.idle(); assert.ok(b.calls.every((c) => c.op === 'tidy'), 'لا ملفّ هنا = لا رفع');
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

test('٣ حذف المحادثة يحذف كلّ نسخ الصوت، وما في محادثة أخرى يبقى', async (t) => {
  const w = world(t), ps = chat(A).concat({ id: 'p2', messages: chat(B)[0].messages.concat(chat(A)[0].messages) }), d = w.device({ token: 'sara', projects: ps }), idle = () => d.win.__omranSong.cloud.idle();
  for (const id of [A, B]) { d.idb['song-' + id] = new Blob([Buffer.alloc(5000, 1)]); d.win.omranSongCard(ps[id === A ? 0 : 1].messages[0].cards.song); } await idle(); assert.equal(w.store.size, 2);
  [...w.store].find(([k]) => k.includes(B))[1].unshift({ v: 'old', b: Buffer.alloc(9) }, { v: 'mk' });
  d.win.omranClipForget('p1'); await idle(); assert.equal(w.store.size, 2, 'الأغنية في محادثة ثانية');
  d.state.projects = d.state.projects.filter((p) => p.id !== 'p1'); d.win.omranClipForget('p2'); await idle();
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

test('٦ مخزن متوقّف وقت الحذف: لا تُقرأ بعدها، وتبقى محسوبة حتّى تُحذف، ولا يُحذف معها رفع جديد', async (t) => {
  const w = world(t), up = async (id) => { const r = await w.run('keep', { id, bytes: 3000 }); if (r.j.state === 'go') await w.run('part', { id, i: 0, audio: Buffer.alloc(3000, 4) }); return r.j.state; };
  await up(A); w.down = () => new Response('', { status: 503 }); assert.equal((await w.run('forget', { ids: [A] })).s, 200); assert.equal((await w.run('pull', { id: A, i: 0 })).s, 404); assert.equal(Object.keys(w.z).length, 1);
  w.down = null; assert.equal(await up(A), 'go'); assert.equal(w.store.size, 2, 'القديمة تنتظر والجديدة بجانبها'); await w.C.drain(); assert.equal(w.store.size, 1); assert.equal(w.trash.size, 0); assert.equal((await w.run('pull', { id: A, i: 0 })).s, 200, 'حذف الرفعة القديمة لا يمسّ الجديدة');
  w.down = () => new Response('<Error><Code>NoSuchBucket</Code></Error>', { status: 404 }); await assert.rejects(w.run('pull', { id: A, i: 0 }), /NoSuchBucket/); w.down = null; assert.equal((await w.run('pull', { id: A, i: 0 })).s, 200, 'اسم مخزن خاطئ لا يمسح السجلّ');
  w.store.clear(); assert.equal((await w.run('pull', { id: A, i: 0 })).s, 404); assert.equal(await up(A), 'go', 'ملفّ اختفى من المخزن يُرفع ثانية'); assert.match(read('api/_lib/email-sweep.js'), /song-cloud\.js'\)\.drain\(\)/);
});

test('٧ حذف الحساب يحذف صوته بكلّ أسمائه وحده، والربط: المسار والبناء والخصوصيّة و١٤ لغة بلا اسم مزوّد', async (t) => {
  const w = world(t); for (const [id, u] of [[A, 'sara'], [B, 'noor']]) { await w.run('keep', { id, bytes: 3000 }, u); await w.run('part', { id, i: 0, audio: Buffer.alloc(3000, 4) }, u); }
  await w.C.erase(await w.C.owned(new Set(['new', 'sara']))); assert.deepEqual([...w.store.keys()].map((k) => k.split('/')[1]), [B]);
  const del = read('api/_lib/account-delete.js'); assert.ok(del.lastIndexOf('c.owned(keys, kv)') > del.indexOf('selfDeleted: true'), 'ما رُفع أثناء الحذف يُمحى بعد الشاهد'); assert.ok(del.indexOf("song-cloud.js').owned(") < del.indexOf('await stopAutoRenew(token') && del.indexOf('await stopAutoRenew(token') < del.indexOf("song-cloud.js').toss("));
  assert.match(read('api/_lib/song.js'), /song-cloud\.js'\)\.run\(op, req, res, body, user\)/); assert.ok(require('../api/_lib/bundle-core.js').LATE_PARTS.includes('app-48-song-cloud.js')); assert.match(read('privacy.html'), /تخزين سحابية خاصة/);
  const EN = new Function('return {' + read('js/app-03-i18n-data.js').split('\n').filter((l) => l.includes('/* v-song-cloud: '))[1] + '}')(), keys = Object.keys(EN);
  for (const g of LANGS) { const l = read('i18n/' + g + '.js').split('\n').filter((x) => x.startsWith('/* v-song-cloud '))[0], I18N = { [g]: {} }; new Function('I18N', l)(I18N); assert.deepEqual(Object.keys(I18N[g]), keys, g); keys.forEach((k) => assert.ok(I18N[g][k] && I18N[g][k] !== EN[k], g + k)); }
  assert.ok(!/backblaze|cloudflare|amazon/i.test(JSON.stringify([AR, EN]))); assert.ok(!/SONG_CLOUD_/.test(read('js/app-48-song-cloud.js')));
});

test('٨ ما فات الحذف المباشر: محادثات الخادم هي الحكم، ولا تُحذف أغنية بلا دليل ولا قبل يومين', async (t) => {
  const ids = 'abcdef'.split('').map((c) => 'sd' + (c + '7').repeat(12)), w = world(t), [gone, cut, old, here, half, fresh] = ids;
  for (const [id, chat] of [[gone, 'pDel'], [cut, 'pHas'], [old, 'pTrimmed'], [here, 'pDel'], [half, 'pHas'], [fresh, 'pDel']]) { await w.run('keep', { id, bytes: 3000, chat }); if (id !== half) await w.run('part', { id, i: 0, audio: Buffer.alloc(3000, 4) }); }
  w.kvs.set('chats:sara', JSON.stringify({ projects: [{ id: 'pHas', messages: chat(here)[0].messages }] })); w.kvs.set('chats_deleted:sara', JSON.stringify({ ids: ['pDel'] }));
  for (const id of ids) if (id !== fresh) { const k = 'db/song-cloud/m/' + id, m = JSON.parse(w.kvs.get(k)); m.at -= 3 * 86400000; w.kvs.set(k, JSON.stringify(m)); }
  assert.deepEqual((await w.run('tidy', {}, 'noor')).j.ids, []); assert.equal(w.store.size, 5);
  assert.deepEqual((await w.run('tidy', {})).j.ids.sort(), [old, here, fresh].sort()); assert.deepEqual([...w.store.keys()].map((k) => k.split('/')[1]).sort(), [old, here, fresh].sort()); assert.equal(Object.keys(w.z).length, 3);
  w.sadd = true; w.down = () => new Response('', { status: 503 }); await assert.rejects(w.run('forget', { ids: [old] })); w.sadd = false; w.down = null; await w.run('forget', { ids: [old] }); assert.equal(w.store.size, 2, 'سلّة تعذّرت كتابتها: السجلّ بقي فيُعاد الحذف');
  // الجهاز يسأل مرّة في اليوم، ويصحّح علامته بما هو محفوظ فعلًا
  const d = w.device({ token: 'sara', projects: chat(A) }); d.ls.aiapp_song_cloud = JSON.stringify([old]); d.idb['song-' + A] = new Blob([Buffer.alloc(3000, 1)]); d.card(d.song()); await d.win.__omranSong.cloud.idle();
  assert.deepEqual(JSON.parse(d.ls.aiapp_song_cloud).sort(), [here, fresh, A].sort()); const n = d.calls.filter((c) => c.op === 'tidy').length; assert.equal(n, 1);
  // تغيير الاسم لا ينقل المحادثات: جهاز برمز قديم لا يحكم بمحادثاته القديمة على أغانٍ حُفظت بالاسم الجديد، ولا العكس
  const v = world(t); v.moved.sara = 'saranew'; for (const [id, u] of [[here, 'saranew'], [old, 'sara']]) { await v.run('keep', { id, bytes: 9, chat: 'pHas' }, u); await v.run('part', { id, i: 0, audio: Buffer.alloc(9) }, u); const k = 'db/song-cloud/m/' + id, m = JSON.parse(v.kvs.get(k)); m.at -= 9 * 86400000; v.kvs.set(k, JSON.stringify(m)); }
  v.kvs.set('chats:sara', JSON.stringify({ projects: [{ id: 'pHas', messages: chat(old)[0].messages }] })); v.kvs.set('chats:saranew', JSON.stringify({ projects: [{ id: 'pHas', messages: chat(here)[0].messages }] })); for (const u of ['sara', 'saranew']) assert.equal((await v.run('tidy', {}, u)).j.ids.length, 2, u);
});

test('٩ الخروج من الحساب أثناء الرفع لا يحذف النسخة، وملفّ لا يشغّله الجهاز لا يُنزَّل كلّ ضغطة، وسقف التنزيل ليس «ليست هنا»', async (t) => {
  const w = world(t), d = w.device({ token: 'sara', projects: chat(A) }); d.idb['song-' + A] = new Blob([Buffer.alloc(3000, 1)]); w.before = async (op) => { if (op === 'part') d.state.projects = [{ id: 'new', messages: [] }]; };
  d.win.omranSongCard(d.state.projects[0].messages[0].cards.song); await d.win.__omranSong.cloud.idle(); assert.ok(!d.calls.some((c) => c.op === 'forget')); assert.equal(w.store.size, 1); w.before = null;
  const Bad = class { constructor() { this.paused = true; this.currentTime = 0; } addEventListener() {} async play() { throw Object.assign(new Error('x'), { name: 'NotSupportedError' }); } pause() {} };
  const e = w.device({ token: 'sara', projects: chat(A, { own: 1 }), Audio: Bad }), c = e.card(e.song()), tap = () => c.all((x) => /omSgPlay/.test(x.className))[0].fire('click');
  for (let i = 0; i < 3; i++) { tap(); await until(() => c.textContent.includes(AR.songNoPlay), 'رُفض'); await until(() => c.all((x) => /omSgPlay/.test(x.className))[0].textContent === '▶', 'توقّف'); } assert.equal(e.calls.filter((x) => x.op === 'pull').length, 1);
  process.env.SONG_CLOUD_PULL_GB = '0.000001'; const f = w.device({ token: 'sara', projects: chat(A) }), k = f.win.__omranSong.kit; f.card(f.song()); assert.equal(await k.blobOf(f.song()), null); delete process.env.SONG_CLOUD_PULL_GB; assert.equal(k.lost(A), 'songCloudDay');
  // ثلاث ضغطات «تحميل» = تنزيل واحد، وقطعة تعثّرت لا تعيد ما قبلها، والمحاولة التالية تكمل
  const g = world(t), big = crypto.randomBytes(g.C.PART * 2 + 9); await g.run('keep', { id: B, bytes: big.length }); for (let i = 0; i < 3; i++) await g.run('part', { id: B, i, audio: big.subarray(i * g.C.PART, (i + 1) * g.C.PART) });
  let bad = 0; g.down = (m, key) => m === 'GET' && key.endsWith('/1') && ++bad < 5 && new Response('', { status: 503 }); const h = g.device({ token: 'sara', projects: chat(B) }), hc = h.card(h.song()), pulls = () => h.calls.filter((x) => x.op === 'pull').map((x) => x.body.i), dl = () => hc.btn(AR.officeDownload || 'officeDownload').fire('click');
  dl(); dl(); dl(); assert.ok(hc.textContent.includes(AR.songLoading)); await until(() => hc.textContent.includes(AR.songNoNet), 'تعثّرت'); assert.deepEqual(pulls(), [0, 1, 1, 1]);
  dl(); await until(() => h.log.saved.length, 'نُزّلت'); assert.equal(h.log.saved.length, 1); assert.deepEqual(pulls(), [0, 1, 1, 1, 1, 1, 2]); assert.ok(await same(h.idb['song-' + B], big)); assert.equal(h.idb['song-' + B].type, '', 'نوع مجهول يبقى مجهولًا');
});

test('١٠ التوقيع يطابق مثال التوثيق الرسميّ (GET Bucket Lifecycle)', (t) => {
  const { C } = world(t), s = C.sign({ base: new URL('https://examplebucket.s3.amazonaws.com'), region: 'us-east-1', key: 'AKIAIOSFODNN7EXAMPLE', secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' }, 'GET', '/', { lifecycle: '' }, crypto.createHash('sha256').update('').digest('hex'), Date.UTC(2013, 4, 24));
  assert.match(s.headers.Authorization, /Signature=fea454ca298b7da1c68078a5d1bdbfbbe0d65c699e0f91ac7a200a0136783543$/);
});
