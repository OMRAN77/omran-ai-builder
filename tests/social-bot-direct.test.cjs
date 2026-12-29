// tests/social-bot-direct.test.cjs — v-bot-direct (المالك ٢ ديسمبر ٢٠٢٦: «الربط خاصّ لي… خاصّ للتطبيق للنشر»، ثمّ «نعم» على
// «أخلّي البوت ينشر من ربطك المباشر بدل Upload-Post؟»): بوت التسويق ينشر بحسابه (omaisocial، VIP) عبر طريق «انشر في حساباتي» المباشر.
// الخادم وRedis والشبكة محاكيات — لا ربط ولا نشر حقيقيّ:
//   الخادم: حساب البوت يمرّ بشرطَي الاسم وVIP وعمليّاته محصورة (لا ربط)، ولا طريق قديم له؛ سجلّ الحلقات؛ نصّ لكلّ منصّة.
//   البوت: المنصّات من الموصول مباشرة بلا X (بفلوس)، النشر هدف ← رفع ← نشر ← حالة ← سجلّ، والسجلّ القديم يُضمّ للترقيم.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

for (const k of ['OWNER_USERNAMES', 'OWNER_USERNAME', 'SITE_URL', 'META_APP_ID', 'META_APP_SECRET', 'UPLOAD_POST_API_KEY', 'UPLOAD_POST_USER', 'MONITOR_KEY',
  'LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET', 'YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET', 'TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET', 'TIKTOK_DIRECT_POST',
  'X_CLIENT_ID', 'X_CLIENT_SECRET', 'PUBLISH_VIA', 'PLATFORMS', 'GITHUB_ACTIONS', 'FAL_KEY']) delete process.env[k];
process.env.AUTH_SECRET = 'social-bot-direct-secret';
const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const J = (x) => JSON.parse(JSON.stringify(x));
const con = [];
for (const m of ['log', 'warn', 'error']) console[m] = (...a) => { con.push(a.map(String).join(' ')); };

/* ── Redis محاكى (قيم وقوائم) و VIP ── */
const kv = new Map(), lists = new Map();
require.cache[rp('api/_lib/kv.js')] = { id: rp('api/_lib/kv.js'), filename: rp('api/_lib/kv.js'), loaded: true, exports: {
  kvGetRaw: async (k) => (kv.has(k) ? kv.get(k) : null),
  kvSetRaw: async (k, v) => { kv.set(k, String(v)); },
  kvSetIfAbsent: async (k, v) => { if (kv.has(k)) return false; kv.set(k, String(v)); return true; },
  kvDel: async (k) => { kv.delete(k); },
  kvPipeline: async (cmds) => cmds.map(([c, k, a, b]) => {
    const l = lists.get(k) || [];
    if (c === 'RPUSH') { l.push(a); lists.set(k, l); return l.length; }
    if (c === 'LTRIM') { const n = -Number(a); lists.set(k, l.slice(Math.max(0, l.length - n))); return 'OK'; }
    if (c === 'LRANGE') return l.slice();
    throw new Error('unexpected ' + c);
  }),
} };
const vip = new Set(['omaisocial']);
require.cache[rp('api/_lib/_vip.js')] = { id: rp('api/_lib/_vip.js'), filename: rp('api/_lib/_vip.js'), loaded: true, exports: { isVip: async (u) => vip.has(String(u).toLowerCase()) } };

const calls = [];
let routes = {};
global.fetch = async (url, opts) => {
  const o = opts || {};
  calls.push({ url: String(url), method: o.method || 'GET', headers: o.headers || {}, body: o.body });
  const hit = Object.keys(routes).filter((p) => String(url).includes(p)).sort((a, b) => b.length - a.length)[0];
  if (!hit) throw new Error('unexpected fetch ' + url);
  const r = typeof routes[hit] === 'function' ? routes[hit](String(url), o) : routes[hit];
  const h = r.headers || {};
  return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body, text: async () => JSON.stringify(r.body === undefined ? null : r.body), headers: { get: (k) => h[String(k).toLowerCase()] || null } };
};

const sp = require(rp('api/_lib/social-publish.js'));
const token = (u) => {
  const p = Buffer.from(JSON.stringify({ u, exp: Date.now() + 60000 })).toString('base64url');
  return p + '.' + crypto.createHmac('sha256', process.env.AUTH_SECRET).update(p).digest('base64url');
};
async function call(op, body, method, query) {
  const out = { status: 0, body: null, headers: {} };
  const res = { setHeader: (k, v) => { out.headers[k] = v; }, status(c) { out.status = c; return this; }, json(b) { out.body = J(b); return this; }, end() { return this; } };
  await sp({ method: method || 'POST', query: Object.assign({ action: 'social-publish', op }, query || {}), headers: {}, body: body || {} }, res);
  return out;
}
const as = (u, extra) => Object.assign({ token: token(u) }, extra || {});
const keysOn = () => Object.assign(process.env, { LINKEDIN_CLIENT_ID: 'li-id', LINKEDIN_CLIENT_SECRET: 'li-secret-x', YOUTUBE_CLIENT_ID: 'yt-id', YOUTUBE_CLIENT_SECRET: 'yt-secret-x' });
const linkRoutes = () => ({
  'www.linkedin.com/oauth/v2/accessToken': { status: 200, body: { access_token: 'LI-ACCESS', expires_in: 5184000 } },
  'api.linkedin.com/v2/userinfo': { status: 200, body: { sub: 'abc123', name: 'Omran' } },
  'oauth2.googleapis.com/token': { status: 200, body: { access_token: 'YT-ACCESS', refresh_token: 'YT-REFRESH', expires_in: 3600 } },
});
async function link(p) {
  const st = new URL((await call('net-connect', as('omran', { platform: p }))).body.url).searchParams.get('state');
  return call('net-cb', {}, 'GET', { state: st, code: 'CODE-' + p });
}

test('١. الصلاحيّة: البوت VIP يمرّ في الرفع والنشر والحالة والموصول والسجلّ وحدها — الربط للمالك، وبلا VIP أو باسم آخر ٤٠٣، ولا طريق قديم له', async () => {
  keysOn(); routes = linkRoutes();
  assert.equal((await call('accounts', as('omaisocial'))).status, 200, 'البوت VIP');
  assert.equal((await call('accounts', as('omran'))).status, 200, 'المالك');
  for (const op of ['meta-connect', 'net-connect', 'note']) assert.equal((await call(op, as('omaisocial', { platform: 'linkedin' }))).status, 403, 'البوت لا يربط: ' + op);
  vip.delete('omaisocial');
  assert.equal((await call('accounts', as('omaisocial'))).status, 403, 'اسم البوت بلا VIP (حساب حُذف وسجّله غيره)');
  vip.add('omaisocial'); vip.add('ali');
  assert.equal((await call('accounts', as('ali'))).status, 403, 'VIP آخر ليس البوت');
  assert.equal((await call('accounts', {})).status, 401);
  // مفتاح الخدمة القديمة مضبوط: المالك يُسأل عنده، والبوت لا
  process.env.UPLOAD_POST_API_KEY = 'up-key-test';
  routes['api.upload-post.com/api/uploadposts/users'] = { status: 200, body: { profiles: [{ username: 'omranaibuilder', social_accounts: { instagram: { username: 'om' } } }] } };
  calls.length = 0;
  const b = await call('accounts', as('omaisocial'));
  assert.equal(b.status, 200);
  assert.ok(!calls.some((c) => c.url.includes('upload-post')), 'البوت لا يلمس الخدمة القديمة');
  assert.ok(!b.body.on.includes('instagram'), 'الموصول عند الخدمة القديمة لا يُعرض للبوت');
  calls.length = 0;
  await call('accounts', as('omran'));
  assert.ok(calls.some((c) => c.url.includes('upload-post')), 'المالك كما كان');
  delete process.env.UPLOAD_POST_API_KEY;
});

test('٢. سجلّ الحلقات: صفّ بشكل سجلّ الخدمة القديم (external_id، الوقت، النصّ)، المعرّف من شكلَي الحلقات وحدهما، والروابط https لمنصّة معروفة، و٥٠٠ صفّ', async () => {
  lists.clear();
  assert.equal((await call('bot-log', as('omaisocial', { add: { external_id: 'x; DROP', post_title: 't' } }))).status, 400);
  const add = await call('bot-log', as('omaisocial', { add: { external_id: 'omai-ep-7-video', post_title: '🎬 الحلقة 7', urls: { instagram: 'https://instagram.com/reel/1', tiktok: 'http://bad', evil: 'https://x' } } }));
  assert.deepEqual(add.body, { ok: true });
  assert.equal((await call('bot-log', as('omaisocial', { add: { external_id: 'mira-app-1' } }))).status, 200, 'معرّف ميرا');
  const r = await call('bot-log', as('omaisocial'));
  assert.equal(r.body.items.length, 2);
  const row = r.body.items[0];
  assert.equal(row.external_id, 'omai-ep-7-video'); assert.equal(row.post_title, '🎬 الحلقة 7'); assert.equal(row.success, true);
  assert.ok(Date.parse(row.upload_timestamp) > Date.now() - 60000);
  assert.deepEqual(row.urls, { instagram: 'https://instagram.com/reel/1' });
  for (let i = 0; i < 520; i++) await call('bot-log', as('omaisocial', { add: { external_id: 'omai-ep-' + (100 + i) } }));
  assert.equal(lists.get('socbot:history').length, 500, 'الأحدث ٥٠٠');
  assert.equal((await call('bot-log', as('ali'))).status, 403);
});

test('٣. نصّ لكلّ منصّة (capBy): كلّ منصّة تأخذ نصّها وعنوانها، والغائب يأخذ النصّ الواحد كما كان — والبوت لا يصل منصّة غير موصولة', async () => {
  keysOn(); routes = linkRoutes();
  await link('linkedin'); await link('youtube');
  const id = 'a'.repeat(24), id2 = 'b'.repeat(24);
  kv.set('socpub:file:' + id, 'https://cdn.example/v.mp4'); kv.set('socpub:file:' + id2, 'https://cdn.example/w.mp4');
  const p = await call('publish', as('omaisocial', { id, vid: id, caption: 'FB نصّ', capBy: { linkedin: 'LI نصّ', youtube: 'عنوان يوتيوب #shorts\n\nالوصف' }, platforms: ['linkedin', 'youtube'] }));
  assert.equal(p.status, 200, JSON.stringify(p.body));
  const rec = JSON.parse(kv.get('socdir:req:' + p.body.request));
  assert.equal(rec.jobs.linkedin.cap.cap, 'LI نصّ');
  assert.equal(rec.jobs.youtube.cap.yt, 'عنوان يوتيوب #shorts');
  const q = await call('publish', as('omran', { id: id2, vid: id2, caption: 'نصّ واحد', platforms: ['linkedin'] }));
  assert.equal(JSON.parse(kv.get('socdir:req:' + q.body.request)).jobs.linkedin.cap.cap, 'نصّ واحد', 'بلا capBy كما كان');
  const n = await call('publish', as('omaisocial', { id: 'c'.repeat(24), caption: 'x', platforms: ['instagram'] }));
  assert.equal(n.status, 503, 'لا شيء مباشر ولا طريق قديم للبوت');
});

/* ── البوت (scripts/social-bot.mjs) بشبكة محاكاة ── */
let bot = null;
const APP = 'http://app.test';
async function loadBot() {
  if (bot) return bot;
  process.env.BASE = APP; process.env.UPLOAD_POST_API_KEY = 'up-old-key';
  bot = await import(pathToFileURL(path.join(root, 'scripts', 'social-bot.mjs')).href);
  delete process.env.UPLOAD_POST_API_KEY;
  bot._seam.sleep = async () => {};
  bot._seam.token = 'BOT-TOKEN';
  return bot;
}
function appRoutes(map) {
  const seen = [];
  bot._seam.fetch = async (url, o) => {
    const u = String(url), opts = o || {};
    if (u.startsWith(APP + '/api/media?action=social-publish&op=')) {
      const op = u.split('op=')[1], body = JSON.parse(opts.body || '{}');
      seen.push({ op, body, auth: opts.headers.Authorization });
      const f = map[op];
      const r = typeof f === 'function' ? f(body, seen) : f;
      return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body };
    }
    seen.push({ op: 'PUT', url: u, len: opts.body && opts.body.length, ctype: opts.headers && opts.headers['Content-Type'] });
    const r = map.PUT || { status: 200 };
    return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => ({}) };
  };
  return seen;
}

test('٤. المنصّات: الموصول مباشرة بلا X (كلّ منشور فيه بفلوس)، وما يحتاج ربطًا يُسمّى، ولا شيء موصول = لا نشر', async () => {
  const b = await loadBot();
  assert.equal(b.VIA, 'direct', 'الافتراضيّ');
  assert.deepEqual(J(b.directPick({ on: ['instagram', 'x', 'tiktok', 'linkedin'], reauth: ['facebook', 'youtube', 'threads'] })),
    { pick: ['instagram', 'tiktok', 'linkedin'], need: ['facebook', 'youtube'], xOn: true });
  appRoutes({ accounts: { status: 200, body: { ok: true, on: ['instagram', 'facebook', 'x'], reauth: ['tiktok'] } } });
  con.length = 0;
  assert.deepEqual(await b.resolvePlatforms(), ['instagram', 'facebook']);
  assert.match(con.join('\n'), /x connected \(not automatic — paid per post/);
  assert.match(con.join('\n'), /needs connecting \(skipped\): tiktok/);
  appRoutes({ accounts: { status: 200, body: { ok: true, on: ['x'], reauth: [] } } });
  await assert.rejects(b.resolvePlatforms(), /no platform connected directly/);
  appRoutes({ accounts: { status: 403, body: { ok: false, error: 'owner_only' } } });
  await assert.rejects(b.resolvePlatforms(), /accounts 403 owner_only/, 'البوت ليس VIP = خطأ ظاهر');
});

test('٥. النشر المباشر: هدف ← رفع الملفّ نفسه ← نشر بنصّ لكلّ منصّة ← حالة حتّى تُحسم ← سطر في سجلّ الحلقات بروابط ما نزل', async () => {
  const b = await loadBot();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-direct-')), mp4 = path.join(dir, 'r.mp4');
  fs.writeFileSync(mp4, Buffer.alloc(4321, 7));
  const cap = b.buildCaption({ name: 'مطعم شاورما', tags: ['#مطاعم'] }, 42, 7);
  let polls = 0;
  const seen = appRoutes({
    target: (body) => ({ status: 200, body: { ok: true, id: 'd'.repeat(24), up: 'https://up.test/put/1', ctype: 'video/mp4', size: body.size } }),
    publish: { status: 200, body: { ok: true, request: 'sd-' + 'd'.repeat(24) + '-0000abcd', already: [], held: {} } },
    status: () => (++polls < 3 ? { status: 200, body: { ok: true, state: 'wait', results: [{ platform: 'instagram', state: 'wait' }] } }
      : { status: 200, body: { ok: true, state: 'done', results: [{ platform: 'instagram', state: 'ok', url: 'https://instagram.com/reel/9', error: '' }, { platform: 'tiktok', state: 'ok', url: '', error: 'inbox' }, { platform: 'facebook', state: 'fail', error: 'retry' }] } }),
    'bot-log': { status: 200, body: { ok: true } },
  });
  const pub = await b.publish(mp4, null, cap, ['instagram', 'tiktok', 'facebook'], 7, 'site');
  assert.deepEqual(seen.map((x) => x.op), ['target', 'PUT', 'publish', 'status', 'status', 'status', 'bot-log']);
  assert.ok(seen.filter((x) => x.op !== 'PUT').every((x) => x.auth === 'Bearer BOT-TOKEN'), 'رمز حساب البوت');
  assert.deepEqual([seen[0].body.size, seen[0].body.type], [4321, 'video/mp4']);
  assert.deepEqual([seen[1].url, seen[1].len, seen[1].ctype], ['https://up.test/put/1', 4321, 'video/mp4'], 'الملفّ نفسه إلى الهدف');
  const pb = seen[2].body;
  assert.deepEqual([pb.id, pb.vid, pb.platforms], ['d'.repeat(24), 'd'.repeat(24), ['instagram', 'tiktok', 'facebook']]);
  assert.equal(pb.capBy.instagram, cap.ig); assert.doesNotMatch(pb.capBy.instagram, /https?:/, 'إنستغرام بلا رابط');
  assert.equal(pb.capBy.facebook, cap.fb); assert.match(pb.capBy.facebook, /\?src=facebook/);
  assert.equal(pb.capBy.x, cap.x); assert.doesNotMatch(pb.capBy.x, /https?:/, 'X بلا رابط (المنشور بالرابط أغلى)');
  assert.ok(pb.capBy.youtube.startsWith((cap.head + ' #shorts').slice(0, 100) + '\n\n' + cap.fb), 'يوتيوب: عنوان الحلقة كما في الطريق القديم ثمّ الوصف');
  assert.equal(pb.caption, cap.fb);
  const lg = seen[6].body.add;
  assert.deepEqual([lg.external_id, lg.post_title, J(lg.urls)], ['omai-ep-7-site', cap.ig, { instagram: 'https://instagram.com/reel/9' }]);
  const per = b.platformResults(pub);
  assert.deepEqual(per.map((x) => [x.platform, x.ok, x.inbox]), [['instagram', true, false], ['tiktok', true, true], ['facebook', false, false]]);
  assert.equal(per[2].error, 'retry');
});

test('٦. فشل كلّ المنصّات = خطأ بلا سطر في السجلّ (فلا يُحسب رقم حلقة لم تنزل)، ورفض الهدف أو الرفع يوقف قبل النشر', async () => {
  const b = await loadBot();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-direct-')), mp4 = path.join(dir, 'r.mp4');
  fs.writeFileSync(mp4, Buffer.alloc(10));
  const cap = b.buildCaption({ name: 'مقهى', tags: [] }, 30, 8);
  let seen = appRoutes({
    target: { status: 200, body: { ok: true, id: 'e'.repeat(24), up: 'https://up.test/2', ctype: 'video/mp4' } },
    publish: { status: 200, body: { ok: true, request: 'sd-' + 'e'.repeat(24) + '-00000001' } },
    status: { status: 200, body: { ok: true, state: 'done', results: [{ platform: 'instagram', state: 'fail', error: 'e190' }] } },
    'bot-log': { status: 200, body: { ok: true } },
  });
  await assert.rejects(b.publish(mp4, null, cap, ['instagram'], 8, 'site'), /publish failed on every platform: instagram e190/);
  assert.ok(!seen.some((x) => x.op === 'bot-log'));
  seen = appRoutes({ target: { status: 503, body: { ok: false, error: 'no_storage' } } });
  await assert.rejects(b.publish(mp4, null, cap, ['instagram'], 8, 'site'), /upload target 503 no_storage/);
  seen = appRoutes({ target: { status: 200, body: { ok: true, id: 'f'.repeat(24), up: 'https://up.test/3' } }, PUT: { status: 403 } });
  await assert.rejects(b.publish(mp4, null, cap, ['instagram'], 8, 'site'), /upload 403/);
  assert.ok(!seen.some((x) => x.op === 'publish'), 'لا نشر بلا رفع');
});

test('٧. الترقيم: سجلّ التطبيق + سجلّ الخدمة القديم (فالحلقة ٧ بعد ٦ القديمة)؛ عطل القديم سطر لا يوقف، وعطل سجلّ التطبيق يوقف', async () => {
  const b = await loadBot();
  appRoutes({ 'bot-log': { status: 200, body: { ok: true, items: [{ external_id: 'omai-ep-7-video', upload_timestamp: '2026-12-03T10:00:00Z', post_title: '🎬 الحلقة 7', success: true }] } } });
  routes = { 'api.upload-post.com/api/uploadposts/history': { status: 200, body: { history: [{ external_id: 'omai-ep-6-styles', upload_timestamp: '2026-10-25T19:06:59Z', success: true }, { external_id: 'mira-app-1', upload_timestamp: '2026-10-26T10:00:00Z', success: true }] } } };
  const items = await b.historyItems();
  assert.deepEqual(items.map((x) => x.external_id), ['omai-ep-7-video', 'omai-ep-6-styles', 'mira-app-1']);
  const st = b.seriesFromHistory(items);
  assert.deepEqual([st.last, st.lastKind, st.lastAt], [7, 'video', Date.parse('2026-12-03T10:00:00Z')]);
  routes = { 'api.upload-post.com/api/uploadposts/history': { status: 402, body: { error: 'paused' } } };
  con.length = 0;
  assert.deepEqual((await b.historyItems()).map((x) => x.external_id), ['omai-ep-7-video'], 'القديم معطّل');
  assert.match(con.join('\n'), /old history \(ignored\): upload history 402/);
  appRoutes({ 'bot-log': { status: 403, body: { ok: false, error: 'owner_only' } } });
  await assert.rejects(b.historyItems(), /app history 403 owner_only/, 'لا تخمين لرقم الحلقة');
});

test('٨. الربط: النشر والبوّابة وحلقة ميرا على الطريق المباشر افتراضيًّا (القديم بـPUBLISH_VIA=upload-post)، وميرا تقرأ ٣٠ صفحة من القديم', () => {
  const s = read('scripts/social-bot.mjs'), m = read('scripts/social-bot-mira.mjs');
  assert.match(s, /export async function publish\(mp4, cover, cap, PLATFORMS, epN, kind, extId\) \{\n  if \(VIA === 'direct'\) return publishDirect\(mp4, cap, PLATFORMS, extId \|\| EP_ID\(epN, kind\)\);/);
  assert.match(s, /process\.env\.GITHUB_EVENT_NAME === 'schedule' && \(UP_KEY \|\| VIA === 'direct'\)/, 'البوّابة تقرأ الحلقات بلا مفتاح الخدمة');
  assert.match(s, /const live = !DRY && \(VIA === 'direct' \|\| !!UP_KEY\);/);
  assert.match(s, /_seam\.token = token;/, 'رمز حساب البوت يُحفظ عند دخوله');
  assert.match(m, /return miraFromHistory\(await historyItems\(30\)\);/);
  assert.match(m, /const CAN = \(\) => !!UP_KEY \|\| VIA === 'direct';/);
  assert.ok(fs.existsSync(path.join(root, 'scripts', 'social-bot.paused')), 'الإيقاف بأمر المالك باقٍ — هذا التغيير لا يشغّل البوت');
  assert.ok(!/LI-ACCESS|YT-ACCESS|li-secret-x|yt-secret-x/.test(con.join('\n')), 'لا توكن ولا سرّ في السجلّ');
});
