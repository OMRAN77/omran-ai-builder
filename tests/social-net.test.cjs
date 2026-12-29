// tests/social-net.test.cjs — v-social-net (المالك ٢٧ نوفمبر: «سوهم كلهم الحين… linkedin زيد… بالمجان»): نشر مباشر مجّانيّ إلى LinkedIn
// ويوتيوب وتيك توك تحت لوحة «انشر في حساباتي» نفسها. الشبكة وRedis محاكيان — لا ربط ولا رفع حقيقيّ: ساكت بلا مفاتيح، ربط بحالة
// المالك، توكن مشفَّر، رفع المنصّات معًا وبقفل (ومن خلفيّة نداء النشر)، LinkedIn ينشر بعد المعالجة، يوتيوب «private» حين يقفله، تيك توك في صندوقه
// «inbox»، تجديد التوكن، وانتهاء LinkedIn ← «يحتاج ربط»؛ ولا توكن في ردّ.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');

for (const k of ['OWNER_USERNAMES', 'OWNER_USERNAME', 'SITE_URL', 'META_APP_ID', 'META_APP_SECRET', 'UPLOAD_POST_API_KEY', 'LINKEDIN_VERSION',
  'LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET', 'YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET', 'TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET', 'TIKTOK_DIRECT_POST', 'X_CLIENT_ID', 'X_CLIENT_SECRET']) delete process.env[k];
process.env.AUTH_SECRET = 'social-net-test-secret';
const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const J = (x) => JSON.parse(JSON.stringify(x));
const con = [];
for (const m of ['log', 'warn', 'error']) console[m] = (...a) => { con.push(a.map(String).join(' ')); };

const kv = new Map(), ttl = new Map();
let failSet = null; // اختبار ١٢: كتابة مفتاح بعينه تفشل (Redis متعثّر)
require.cache[rp('api/_lib/kv.js')] = { id: rp('api/_lib/kv.js'), filename: rp('api/_lib/kv.js'), loaded: true, exports: {
  kvGetRaw: async (k) => (kv.has(k) ? kv.get(k) : null),
  kvSetRaw: async (k, v, t) => { if (failSet && failSet(k)) throw new Error('kv down'); kv.set(k, String(v)); ttl.set(k, t); },
  kvSetIfAbsent: async (k, v, t) => { if (kv.has(k)) return false; kv.set(k, String(v)); ttl.set(k, t); return true; },
  kvDel: async (k) => { kv.delete(k); ttl.delete(k); },
} };

const calls = [];
let routes = {};
global.fetch = async (url, opts) => {
  const o = opts || {};
  calls.push({ url: String(url), method: o.method || 'GET', headers: o.headers || {}, body: o.body });
  const hit = Object.keys(routes).filter((p) => String(url).includes(p)).sort((a, b) => b.length - a.length)[0];
  if (!hit) throw new Error('unexpected fetch ' + url);
  const r = typeof routes[hit] === 'function' ? routes[hit](String(url), o) : routes[hit];
  const h = r.headers || {};
  return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body, text: async () => (r.raw || JSON.stringify(r.body === undefined ? null : r.body)), headers: { get: (k) => h[String(k).toLowerCase()] || null },
    arrayBuffer: async () => { const b = r.bytes || Buffer.alloc(0); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } };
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
const owner = () => ({ token: token('omran') });
const SITE = 'https://omran-ai-builder.vercel.app';
const keysOn = () => Object.assign(process.env, {
  LINKEDIN_CLIENT_ID: 'li-id', LINKEDIN_CLIENT_SECRET: 'li-secret-x', YOUTUBE_CLIENT_ID: 'yt-id', YOUTUBE_CLIENT_SECRET: 'yt-secret-x',
  TIKTOK_CLIENT_KEY: 'tt-key', TIKTOK_CLIENT_SECRET: 'tt-secret-x',
});
const SECRETS = /li-secret-x|yt-secret-x|tt-secret-x|LI-ACCESS|YT-ACCESS|YT-REFRESH|TT-ACCESS|TT-REFRESH|googleapis|linkedin\.com\/rest|tiktokapis/;
const leaks = (o) => assert.doesNotMatch(JSON.stringify(o), SECRETS, 'تسريب: ' + JSON.stringify(o));
const params = (c) => new URLSearchParams(c.method === 'GET' ? c.url.split('?')[1] : String(c.body));
const stateOf = (url) => new URL(url).searchParams.get('state');

test('١. ساكت بلا مفاتيح: لا LinkedIn ولا ربط، والطريق القديم كما هو', async () => {
  calls.length = 0;
  const r = await call('accounts', owner());
  assert.deepEqual([r.status, r.body.error], [503, 'no_key']);
  assert.equal((await call('net-cb', {}, 'GET', { state: 'a'.repeat(32), code: 'x' })).status, 405);
  assert.equal(calls.length, 0);
});

test('٢. «اربط» لكلّ منصّة: المالك وحده، رابط صفحة ربطها بمعاملاتها، ورجوع بلا استعلام إلى ‎/api/social-cb', async () => {
  keysOn();
  assert.equal((await call('net-connect', { platform: 'linkedin' })).status, 401);
  assert.equal((await call('net-connect', { token: token('ali'), platform: 'linkedin' })).status, 403);
  assert.equal((await call('net-connect', Object.assign(owner(), { platform: 'x' }))).body.error, 'bad_platform');
  const liR = (await call('net-connect', Object.assign(owner(), { platform: 'linkedin' }))).body;
  assert.equal(liR.host, 'www.linkedin.com', 'الموقع المسموح مع الرابط');
  const li = new URL(liR.url);
  assert.equal(li.origin + li.pathname, 'https://www.linkedin.com/oauth/v2/authorization');
  assert.deepEqual([li.searchParams.get('client_id'), li.searchParams.get('scope'), li.searchParams.get('redirect_uri')], ['li-id', 'openid profile w_member_social', SITE + '/api/social-cb']);
  const yt = new URL((await call('net-connect', Object.assign(owner(), { platform: 'youtube' }))).body.url);
  assert.equal(yt.origin, 'https://accounts.google.com');
  assert.deepEqual([yt.searchParams.get('scope'), yt.searchParams.get('access_type'), yt.searchParams.get('prompt'), yt.searchParams.get('login_hint')], ['https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly', 'offline', 'select_account consent', null],
    'v-socpub-switch: منتقي الحساب والقناة في كلّ ربط (consent وحده يتخطّاه فينزل الرفع في القناة الشخصيّة)، وrefresh جديد دائمًا');
  const tt = new URL((await call('net-connect', Object.assign(owner(), { platform: 'tiktok' }))).body.url);
  assert.equal(tt.origin + tt.pathname, 'https://www.tiktok.com/v2/auth/authorize/');
  assert.deepEqual([tt.searchParams.get('client_key'), tt.searchParams.get('scope'), tt.searchParams.get('client_id')], ['tt-key', 'user.info.basic,video.upload', null], 'v-tiktok-scope: بلا موافقة تيك توك لا تُطلب video.publish (يرفض الصفحة كلّها)');
  process.env.TIKTOK_DIRECT_POST = '1';
  assert.equal(new URL((await call('net-connect', Object.assign(owner(), { platform: 'tiktok' }))).body.url).searchParams.get('scope'), 'user.info.basic,video.upload,video.publish', 'بعد الموافقة: TIKTOK_DIRECT_POST=1');
  delete process.env.TIKTOK_DIRECT_POST;
  const st = stateOf(tt.toString());
  assert.deepEqual([JSON.parse(kv.get('socnet:state:' + st)), ttl.get('socnet:state:' + st)], [{ u: 'omran', p: 'tiktok' }, 600]);
  const v = JSON.parse(require('node:fs').readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  assert.ok(v.rewrites.some((x) => x.source === '/api/social-cb' && x.destination === '/api/media?action=social-publish&op=net-cb'), 'إعادة كتابة الرجوع');
});

const tokenRoutes = () => ({
  'www.linkedin.com/oauth/v2/accessToken': { status: 200, body: { access_token: 'LI-ACCESS', expires_in: 5184000 } },
  'api.linkedin.com/v2/userinfo': { status: 200, body: { sub: 'abc123', name: 'Omran' } },
  'oauth2.googleapis.com/token': (u, o) => (params({ method: 'POST', body: o.body }).get('grant_type') === 'refresh_token'
    ? { status: 200, body: { access_token: 'YT-ACCESS-2', expires_in: 3600 } }
    : { status: 200, body: { access_token: 'YT-ACCESS', refresh_token: 'YT-REFRESH', expires_in: 3600 } }),
  // v-socpub-switch: افتراضيًّا القراءة غير ممنوحة (الموافقة المجزّأة أسقطتها) — الاسم من ردّ الرفع كما كان؛ اختبار ١٣ يمنحها
  'www.googleapis.com/youtube/v3/channels': { status: 403, body: { error: { code: 403, message: 'Request had insufficient authentication scopes.', errors: [{ reason: 'insufficientPermissions' }] } } },
  'open.tiktokapis.com/v2/oauth/token/': { status: 200, body: { access_token: 'TT-ACCESS', refresh_token: 'TT-REFRESH', open_id: 'tt-open', expires_in: 86400, scope: 'user.info.basic,video.upload,video.publish' } },
  // v-tiktok-direct: افتراضيًّا إعدادات الحساب مرفوضة ← الصندوق (الاحتياط)؛ اختبار ٩ يفتح النشر المباشر
  'open.tiktokapis.com/v2/post/publish/creator_info/query/': { status: 403, body: { data: {}, error: { code: 'scope_not_authorized', message: 'no' } } },
});
async function link(p) {
  const st = stateOf((await call('net-connect', Object.assign(owner(), { platform: p }))).body.url);
  return call('net-cb', {}, 'GET', { state: st, code: 'CODE-' + p });
}

test('٣. رجوع المنصّة: الرمز ← التوكن (+ معرّف العضو في LinkedIn) مشفَّر، والحالة مرّة، والفشل رمزه بخطوته، ويوتيوب بلا refresh مرفوض', async () => {
  keysOn();
  routes = tokenRoutes();
  calls.length = 0;
  for (const p of ['linkedin', 'youtube', 'tiktok']) {
    const r = await link(p);
    assert.equal(r.headers.Location, SITE + '/?socpub=' + p + '-ok', p);
    const raw = kv.get('socnet:cred:' + p);
    assert.ok(raw && !/ACCESS|REFRESH|abc123/.test(raw), p + ': مشفَّر');
  }
  const li = calls.find((c) => c.url.includes('linkedin.com/oauth/v2/accessToken'));
  assert.deepEqual([params(li).get('code'), params(li).get('redirect_uri'), params(li).get('client_secret')], ['CODE-linkedin', SITE + '/api/social-cb', 'li-secret-x']);
  const tt = calls.find((c) => c.url.includes('tiktokapis.com/v2/oauth/token/'));
  assert.deepEqual([params(tt).get('client_key'), params(tt).get('client_id')], ['tt-key', null]);
  // حالة مستعملة، وغير المالك، والرفض، وفشل التبديل، ويوتيوب بلا refresh
  assert.equal((await call('net-cb', {}, 'GET', { state: 'f'.repeat(32), code: 'x' })).headers.Location, SITE + '/?socpub=fail');
  const st = stateOf((await call('net-connect', Object.assign(owner(), { platform: 'linkedin' }))).body.url);
  assert.equal((await call('net-cb', {}, 'GET', { state: st, error: 'user_cancelled_login' })).headers.Location, SITE + '/?socpub=linkedin-denied');
  routes['www.linkedin.com/oauth/v2/accessToken'] = { status: 400, body: { error: 'invalid_grant', error_description: 'bad' } };
  assert.equal((await link('linkedin')).headers.Location, SITE + '/?socpub=linkedin-fail-token-e400-invalid_grant');
  kv.delete('socnet:cred:youtube');
  routes['oauth2.googleapis.com/token'] = { status: 200, body: { access_token: 'YT-ACCESS', expires_in: 3600 } };
  assert.equal((await link('youtube')).headers.Location, SITE + '/?socpub=youtube-fail-norefresh');
  assert.ok(!con.join('\n').match(SECRETS), 'لا توكن ولا سرّ في السجلّ');
});

test('٤. الحسابات: المربوط مباشرة ✓، وغير المربوط «يحتاج ربط» قابل للضغط وسببه جنبه، وLinkedIn المنتهي يُعاد ربطه', async () => {
  keysOn();
  routes = tokenRoutes();
  for (const p of ['linkedin', 'youtube', 'tiktok']) await link(p);
  let r = await call('accounts', owner());
  assert.deepEqual([r.body.on, r.body.connect], [['tiktok', 'youtube', 'linkedin'], []]);
  leaks(r.body);
  kv.delete('socnet:cred:youtube');
  kv.set('socnet:last:youtube', JSON.stringify({ why: 'fail-norefresh', at: 1 }));
  const c = JSON.parse(require(rp('api/_lib/_emailCrypto.js')).decrypt(kv.get('socnet:cred:linkedin')));
  kv.set('socnet:cred:linkedin', require(rp('api/_lib/_emailCrypto.js')).encrypt(JSON.stringify(Object.assign(c, { exp: Date.now() - 1000 }))));
  r = await call('accounts', owner());
  assert.deepEqual([r.body.on, r.body.reauth, r.body.connect, r.body.whyBy], [['tiktok'], ['youtube', 'linkedin'], ['youtube', 'linkedin'], { youtube: 'fail-norefresh', linkedin: 'expired' }]);
});

const VID = 'd'.repeat(24);
const FILE = 'https://v3.fal.media/files/om-net.mp4';
const BYTES = Buffer.alloc(12 * 1024 * 1024 + 5, 7); // ١٢ م.ب: قطعة واحدة لتيك توك (≤ ٦٤ م.ب)، وجزآن لLinkedIn
test('٥. النشر ثمّ المتابعة: «في الطابور» عند النشر، رفع المنصّات معًا في أوّل سؤال وبقفل، LinkedIn بعد المعالجة، يوتيوب private، تيك توك inbox', async () => {
  keysOn();
  routes = tokenRoutes();
  for (const p of ['linkedin', 'youtube', 'tiktok']) await link(p);
  kv.set('socpub:file:' + VID, FILE);
  let liStatus = 'PROCESSING', ytPuts = 0, liPosts = 0;
  Object.assign(routes, {
    'v3.fal.media/files/om-net.mp4': { status: 200, bytes: BYTES },
    'api.linkedin.com/rest/videos?action=initializeUpload': { status: 200, body: { value: { video: 'urn:li:video:V1', uploadToken: '', uploadInstructions: [
      { uploadUrl: 'https://upload.li.example/p1', firstByte: 0, lastByte: 4194303 }, { uploadUrl: 'https://upload.li.example/p2', firstByte: 4194304, lastByte: BYTES.length - 1 }] } } },
    'upload.li.example/p1': { status: 200, headers: { etag: 'E1' } },
    'upload.li.example/p2': { status: 200, headers: { etag: 'E2' } },
    'api.linkedin.com/rest/videos?action=finalizeUpload': { status: 200 },
    'api.linkedin.com/rest/videos/urn': () => ({ status: 200, body: { status: liStatus } }),
    'api.linkedin.com/rest/posts': () => { liPosts++; return { status: 201, headers: { 'x-restli-id': 'urn:li:share:777' } }; },
    'www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable': { status: 200, headers: { location: 'https://upload.yt.example/session1' } },
    'upload.yt.example/session1': () => { ytPuts++; return { status: 200, body: { id: 'YTID1', status: { uploadStatus: 'uploaded', privacyStatus: 'private' } } }; },
    'open.tiktokapis.com/v2/post/publish/inbox/video/init/': { status: 200, body: { data: { publish_id: 'PUB1', upload_url: 'https://upload.tt.example/u1' }, error: { code: 'ok' } } },
    'upload.tt.example/u1': { status: 201 },
    'open.tiktokapis.com/v2/post/publish/status/fetch/': { status: 200, body: { data: { status: 'SEND_TO_USER_INBOX' }, error: { code: 'ok' } } },
  });
  calls.length = 0;
  const pub = await call('publish', Object.assign(owner(), { id: VID, caption: 'سطر أوّل\nوصف #omai (جديد)', platforms: ['linkedin', 'youtube', 'tiktok'] }));
  assert.equal(pub.status, 200); leaks(pub.body);
  const req = pub.body.request;
  assert.match(req, /^sd-d{24}-[0-9a-f]{8}$/);
  assert.equal(calls.length, 0, 'النشر لا يرفع شيئًا — الرفع في المتابعة');
  const st = () => call('status', Object.assign(owner(), { request: req }));
  // السؤال ١: سؤالان متزامنان — v-socnet-fast: المنصّات الثلاث تُرفع معًا (تيك توك لا ينتظر دوره)، ولا منصّة تُرفع مرّتين،
  // والفيديو يُحمَّل مرّة لكلّ نداء رافع لا مرّة لكلّ منصّة، ولا يمحو أحدهما تقدّم الآخر
  calls.length = 0;
  const [a, b] = await Promise.all([st(), st()]);
  assert.equal(calls.filter((c) => c.url.includes('initializeUpload')).length, 1, 'LinkedIn مرّة');
  assert.equal(ytPuts, 1, 'يوتيوب مرّة');
  assert.equal(calls.filter((c) => c.url.includes('inbox/video/init')).length, 1, 'تيك توك مرّة ومن أوّل سؤال');
  assert.ok(calls.filter((c) => c.url.includes('om-net.mp4')).length <= 2, 'الفيديو مشترك بين المنصّات');
  const ttInit = JSON.parse(calls.find((c) => c.url.includes('inbox/video/init')).body);
  assert.deepEqual(ttInit.source_info, { source: 'FILE_UPLOAD', video_size: BYTES.length, chunk_size: BYTES.length, total_chunk_count: 1 }, 'v-tiktok-init: حتّى ٦٤ م.ب قطعة واحدة بحجم الفيديو');
  assert.equal(calls.find((c) => c.url.includes('upload.tt.example')).headers['Content-Range'], 'bytes 0-' + (BYTES.length - 1) + '/' + BYTES.length);
  const p2 = calls.find((c) => c.url.endsWith('/p2'));
  assert.equal(p2.body.length, BYTES.length - 4194304, 'الجزء الثاني بحدوده');
  const fin = JSON.parse(calls.find((c) => c.url.includes('finalizeUpload')).body);
  assert.deepEqual(fin.finalizeUploadRequest.uploadedPartIds, ['E1', 'E2']);
  assert.equal(calls.find((c) => c.url.includes('initializeUpload')).headers['LinkedIn-Version'], '202606');
  const init = calls.find((c) => c.url.includes('uploadType=resumable'));
  assert.equal(init.headers['X-Upload-Content-Length'], String(BYTES.length));
  assert.deepEqual(JSON.parse(init.body).status, { privacyStatus: 'public', selfDeclaredMadeForKids: false });
  assert.ok([a, b].every((x) => x.body.state === 'wait'));
  // السؤال ٢: التقدّم محفوظ رغم التزامن — يوتيوب private، LinkedIn يعالج، تيك توك في الصندوق، ولا إعادة رفع
  calls.length = 0;
  let r = await st();
  assert.deepEqual(r.body.results.find((x) => x.platform === 'youtube'), { platform: 'youtube', state: 'ok', url: 'https://youtu.be/YTID1', error: 'private' });
  assert.equal(calls.filter((c) => c.url.includes('initializeUpload') || c.url.includes('upload.yt.example') || c.url.includes('inbox/video/init')).length, 0, 'لا إعادة رفع');
  assert.deepEqual(r.body.results.find((x) => x.platform === 'tiktok'), { platform: 'tiktok', state: 'ok', url: '', error: 'inbox' });
  // السؤال ٣: LinkedIn متاح ← منشور بنصّ مهرَّب؛ تيك توك في الصندوق ← inbox
  liStatus = 'AVAILABLE';
  calls.length = 0;
  r = await st();
  const post = JSON.parse(calls.find((c) => c.url.includes('/rest/posts')).body);
  assert.deepEqual([post.author, post.visibility, post.content.media.id, post.commentary], ['urn:li:person:abc123', 'PUBLIC', 'urn:li:video:V1', 'سطر أوّل\nوصف \\#omai \\(جديد\\)']);
  assert.equal(r.body.state, 'done');
  assert.deepEqual(r.body.results, [
    { platform: 'linkedin', state: 'ok', url: 'https://www.linkedin.com/feed/update/urn%3Ali%3Ashare%3A777/', error: '' },
    { platform: 'youtube', state: 'ok', url: 'https://youtu.be/YTID1', error: 'private' },
    { platform: 'tiktok', state: 'ok', url: '', error: 'inbox' }]);
  r = await st();
  assert.equal(liPosts, 1, 'منشور LinkedIn واحد');
  leaks(r.body);
});

test('٦. التوكن: يوتيوب المنتهي يتجدّد قبل الرفع، والتجديد المرفوض ← «يحتاج ربط»؛ والملفّ الأكبر من ٢٥٦ م.ب مرفوض بلا رفع', async () => {
  keysOn();
  routes = tokenRoutes();
  await link('youtube');
  const enc = require(rp('api/_lib/_emailCrypto.js'));
  const old = JSON.parse(enc.decrypt(kv.get('socnet:cred:youtube')));
  kv.set('socnet:cred:youtube', enc.encrypt(JSON.stringify(Object.assign(old, { exp: Date.now() - 1000 }))));
  const tk = await require(rp('api/_lib/social-net.js')).token('youtube');
  assert.equal(tk.access, 'YT-ACCESS-2', 'تجدّد');
  kv.set('socnet:cred:youtube', enc.encrypt(JSON.stringify(Object.assign(old, { exp: Date.now() - 1000 }))));
  routes['oauth2.googleapis.com/token'] = { status: 400, body: { error: 'invalid_grant' } };
  assert.equal(await require(rp('api/_lib/social-net.js')).token('youtube'), null);
  assert.equal(kv.get('socnet:bad:youtube'), '1');
  assert.deepEqual((await call('accounts', owner())).body.whyBy.youtube, 'expired');
  // ملفّ كبير
  kv.delete('socnet:bad:youtube');
  routes = tokenRoutes(); await link('youtube');
  const V2 = 'e'.repeat(24);
  kv.set('socpub:file:' + V2, 'https://v3.fal.media/files/big.mp4');
  routes['v3.fal.media/files/big.mp4'] = { status: 200, bytes: Buffer.alloc(257 * 1024 * 1024) };
  const pub = await call('publish', Object.assign(owner(), { id: V2, caption: 'x', platforms: ['youtube'] }));
  calls.length = 0;
  const r = await call('status', Object.assign(owner(), { request: pub.body.request }));
  assert.deepEqual(r.body.results, [{ platform: 'youtube', state: 'fail', url: '', error: 'too_big' }]);
  assert.equal(calls.some((c) => c.url.includes('googleapis.com/upload')), false);
  assert.equal(kv.has('socdir:sent:' + V2 + ':youtube'), false, 'الفشل يحرّر المنصّة');
});

test('٧. v-tiktok-init: رفض التهيئة يسجّل نصّ المنصّة والأحجام في سجلّ الخادم (بلا توكن)، وفوق ٦٤ م.ب قطع ١٠ م.ب والأخيرة تأخذ الباقي', async () => {
  keysOn();
  routes = tokenRoutes();
  await link('tiktok');
  const TT = (id, bytes, init) => {
    kv.set('socpub:file:' + id, 'https://v3.fal.media/files/' + id + '.mp4');
    routes['v3.fal.media/files/' + id + '.mp4'] = { status: 200, bytes };
    routes['open.tiktokapis.com/v2/post/publish/inbox/video/init/'] = init;
  };
  const go = async (id) => {
    const pub = await call('publish', Object.assign(owner(), { id, caption: 'x', platforms: ['tiktok'] }));
    calls.length = 0; con.length = 0;
    return call('status', Object.assign(owner(), { request: pub.body.request }));
  };
  // رفض: الرمز للّوحة كما كان، والنصّ والأحجام للسجلّ
  const A = '1'.repeat(24), small = Buffer.alloc(3 * 1024 * 1024 + 1, 1);
  TT(A, small, { status: 400, body: { data: {}, error: { code: 'invalid_params', message: 'The chunk size is invalid see https://developers.example/doc', log_id: 'L1' } } });
  let r = await go(A);
  assert.deepEqual(r.body.results, [{ platform: 'tiktok', state: 'fail', url: '', error: 'init-e400-invalid_params' }]);
  const line = con.find((l) => l.startsWith('[social-net] init tiktok'));
  assert.match(line, new RegExp('^\\[social-net\\] init tiktok: e400-invalid_params The chunk size is invalid see <url> size=' + small.length + ' chunk=' + small.length + ' n=1$'));
  assert.ok(!/TT-ACCESS|tt-secret-x/.test(con.join('\n')), 'بلا توكن ولا سرّ');
  assert.equal(calls.some((c) => c.url.includes('upload.tt.example')), false, 'لا رفع بعد رفض التهيئة');
  // ٧٥ م.ب + ٧ بايت: ٧ قطع — ستّ بعشرة ميغا والأخيرة تأخذ الباقي
  const B = '2'.repeat(24), big = Buffer.alloc(75 * 1024 * 1024 + 7, 2), C10 = 10 * 1024 * 1024;
  TT(B, big, { status: 200, body: { data: { publish_id: 'PUB7', upload_url: 'https://upload.tt.example/u7' }, error: { code: 'ok' } } });
  routes['upload.tt.example/u7'] = { status: 206 };
  r = await go(B);
  assert.equal(r.body.results[0].state, 'wait');
  assert.deepEqual(JSON.parse(calls.find((c) => c.url.includes('inbox/video/init')).body).source_info, { source: 'FILE_UPLOAD', video_size: big.length, chunk_size: C10, total_chunk_count: 7 });
  const puts = calls.filter((c) => c.url.includes('upload.tt.example/u7')).map((c) => c.headers['Content-Range']);
  assert.equal(puts.length, 7);
  assert.deepEqual([puts[0], puts[5], puts[6]], ['bytes 0-' + (C10 - 1) + '/' + big.length, 'bytes ' + 5 * C10 + '-' + (6 * C10 - 1) + '/' + big.length, 'bytes ' + 6 * C10 + '-' + (big.length - 1) + '/' + big.length]);
  // ٦٤ م.ب بالضبط: قطعة واحدة
  const C = '3'.repeat(24), edge = Buffer.alloc(64 * 1024 * 1024, 3);
  TT(C, edge, { status: 200, body: { data: { publish_id: 'PUB8', upload_url: 'https://upload.tt.example/u7' }, error: { code: 'ok' } } });
  await go(C);
  assert.deepEqual(JSON.parse(calls.find((c) => c.url.includes('inbox/video/init')).body).source_info, { source: 'FILE_UPLOAD', video_size: edge.length, chunk_size: edge.length, total_chunk_count: 1 });
});

test('٨. v-socnet-fast: الرفع يبدأ في خلفيّة نداء النشر نفسه — قبل أيّ سؤال من اللوحة، ولو سُكّرت', async () => {
  keysOn();
  routes = tokenRoutes();
  await link('tiktok');
  const id = '4'.repeat(24);
  kv.set('socpub:file:' + id, 'https://v3.fal.media/files/' + id + '.mp4');
  Object.assign(routes, {
    ['v3.fal.media/files/' + id + '.mp4']: { status: 200, bytes: Buffer.alloc(2 * 1024 * 1024, 4) },
    'open.tiktokapis.com/v2/post/publish/inbox/video/init/': { status: 200, body: { data: { publish_id: 'PUB9', upload_url: 'https://upload.tt.example/u9' }, error: { code: 'ok' } } },
    'upload.tt.example/u9': { status: 201 },
    'open.tiktokapis.com/v2/post/publish/status/fetch/': { status: 200, body: { data: { status: 'SEND_TO_USER_INBOX' }, error: { code: 'ok' } } },
  });
  const sd = require(rp('api/_lib/social-direct.js'));
  const bg = [];
  sd._seam.waitUntil = (p) => bg.push(p);
  try {
    calls.length = 0;
    const pub = await call('publish', Object.assign(owner(), { id, caption: 'x', platforms: ['tiktok'] }));
    assert.equal(pub.status, 200); leaks(pub.body);
    assert.equal(bg.length, 1, 'وعد واحد في الخلفيّة');
    await Promise.all(bg);
    assert.equal(calls.filter((c) => c.url.includes('inbox/video/init')).length, 1, 'رُفع بلا سؤال من اللوحة');
    assert.equal(calls.filter((c) => c.url.includes('upload.tt.example/u9')).length, 1);
    calls.length = 0;
    const r = await call('status', Object.assign(owner(), { request: pub.body.request }));
    assert.equal(calls.filter((c) => c.url.includes('inbox/video/init')).length, 0, 'السؤال لا يعيد الرفع');
    assert.deepEqual(r.body.results, [{ platform: 'tiktok', state: 'ok', url: '', error: 'inbox' }]);
  } finally { sd._seam.waitUntil = null; }
});

test('٩. v-tiktok-direct: نشر مباشر بلا صندوق — علنيّ برابطه، وغير المدقّق يُعاد «أنا فقط» (private)، والربط القديم بلا الصلاحيّة يحتاج ربط', async () => {
  keysOn();
  routes = tokenRoutes();
  await link('tiktok');
  const enc = require(rp('api/_lib/_emailCrypto.js'));
  const go = async (id, initFn) => {
    kv.set('socpub:file:' + id, 'https://v3.fal.media/files/' + id + '.mp4');
    Object.assign(routes, {
      ['v3.fal.media/files/' + id + '.mp4']: { status: 200, bytes: Buffer.alloc(1024 * 1024, 5) },
      'open.tiktokapis.com/v2/post/publish/creator_info/query/': { status: 200, body: { data: { creator_username: 'omran.ai', privacy_level_options: ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY'], comment_disabled: true, duet_disabled: false, stitch_disabled: false }, error: { code: 'ok' } } },
      'open.tiktokapis.com/v2/post/publish/video/init/': initFn,
      'upload.tt.example/d1': { status: 201 },
      'open.tiktokapis.com/v2/post/publish/status/fetch/': { status: 200, raw: '{"data":{"status":"PUBLISH_COMPLETE","publicaly_available_post_id":[7300000000000000001]},"error":{"code":"ok"}}' }, // رقم ٦٤ بت كما ترسله المنصّة
    });
    const pub = await call('publish', Object.assign(owner(), { id, caption: 'فيديو جديد #omai', platforms: ['tiktok'] }));
    calls.length = 0;
    await call('status', Object.assign(owner(), { request: pub.body.request }));
    const inits = calls.filter((c) => c.url.includes('/v2/post/publish/video/init/')).map((c) => JSON.parse(c.body));
    const r = await call('status', Object.assign(owner(), { request: pub.body.request }));
    return { inits, r };
  };
  const ok = { status: 200, body: { data: { publish_id: 'PD1', upload_url: 'https://upload.tt.example/d1' }, error: { code: 'ok' } } };
  // علنيّ: إعدادات الحساب محترمة (التعليقات المقفلة تبقى مقفلة) والرابط باسم الحساب
  let { inits, r } = await go('5'.repeat(24), ok);
  assert.equal(inits.length, 1);
  assert.deepEqual(inits[0].post_info, { title: 'فيديو جديد #omai', privacy_level: 'PUBLIC_TO_EVERYONE', disable_duet: false, disable_comment: true, disable_stitch: false, video_cover_timestamp_ms: 1000 });
  assert.equal(calls.some((c) => c.url.includes('inbox/video/init')), false, 'لا صندوق');
  assert.deepEqual(r.body.results, [{ platform: 'tiktok', state: 'ok', url: 'https://www.tiktok.com/@omran.ai/video/7300000000000000001', error: '' }]);
  leaks(r.body);
  // غير مدقّق: العلنيّ مرفوض ← «أنا فقط» ويظهر private
  ({ inits, r } = await go('6'.repeat(24), (u, o) => (JSON.parse(o.body).post_info.privacy_level === 'SELF_ONLY' ? ok
    : { status: 403, body: { data: {}, error: { code: 'unaudited_client_can_only_post_to_private_accounts', message: 'x' } } })));
  assert.deepEqual(inits.map((x) => x.post_info.privacy_level), ['PUBLIC_TO_EVERYONE', 'SELF_ONLY']);
  assert.equal(r.body.results[0].state, 'ok');
  assert.equal(r.body.results[0].error, 'private');
  // ربط بلا الصلاحيّة: v-tiktok-scope — يبقى موصولًا (ينشر للصندوق) ما لم يُفعَّل TIKTOK_DIRECT_POST، ومعه «يحتاج ربط» بسببه
  const old = JSON.parse(enc.decrypt(kv.get('socnet:cred:tiktok'))); delete old.scope;
  kv.set('socnet:cred:tiktok', enc.encrypt(JSON.stringify(old)));
  let acc = (await call('accounts', owner())).body;
  assert.ok(acc.on.includes('tiktok') && !acc.connect.includes('tiktok'), 'الربط القديم لا ينكسر');
  process.env.TIKTOK_DIRECT_POST = '1';
  try {
    acc = (await call('accounts', owner())).body;
    assert.ok(acc.connect.includes('tiktok'));
    assert.equal(acc.whyBy.tiktok, 'need-publish');
  } finally { delete process.env.TIKTOK_DIRECT_POST; }
});

test('١٠. v-social-x: X — ربط بـPKCE وBasic، رفع الفيديو قطعًا، ينتظر المعالجة، ثمّ تغريدة بنصّ X والفيديو ورابطها', async () => {
  keysOn();
  Object.assign(process.env, { X_CLIENT_ID: 'x-id', X_CLIENT_SECRET: 'x-secret-x' });
  try {
    routes = Object.assign(tokenRoutes(), {
      'api.x.com/2/oauth2/token': { status: 200, body: { access_token: 'X-ACCESS', refresh_token: 'X-REFRESH', expires_in: 7200, token_type: 'bearer' } },
    });
    // الربط: رابط X بتحدّي S256، والمتحقّق في KV مع الحالة
    const r0 = (await call('net-connect', Object.assign(owner(), { platform: 'x' }))).body;
    const u = new URL(r0.url);
    assert.equal(u.origin + u.pathname, 'https://x.com/i/oauth2/authorize');
    assert.deepEqual([u.searchParams.get('client_id'), u.searchParams.get('scope'), u.searchParams.get('code_challenge_method')], ['x-id', 'tweet.read tweet.write users.read media.write offline.access', 'S256']);
    const st = u.searchParams.get('state'), rec = JSON.parse(kv.get('socnet:state:' + st));
    assert.equal(u.searchParams.get('code_challenge'), crypto.createHash('sha256').update(rec.v).digest('base64url'));
    calls.length = 0;
    const cb = await call('net-cb', {}, 'GET', { state: st, code: 'CODE-x' });
    assert.equal(cb.headers.Location, SITE + '/?socpub=x-ok');
    const tk = calls.find((c) => c.url.includes('api.x.com/2/oauth2/token'));
    assert.equal(tk.headers.Authorization, 'Basic ' + Buffer.from('x-id:x-secret-x').toString('base64'), 'العميل السرّيّ بترويسة Basic');
    assert.deepEqual([params(tk).get('code_verifier'), params(tk).get('client_secret'), params(tk).get('grant_type')], [rec.v, null, 'authorization_code'], 'المتحقّق نفسه، والسرّ ما ينرسل في الجسم');
    assert.ok((await call('accounts', owner())).body.on.includes('x'));
    // النشر
    const id = '9'.repeat(24), big = Buffer.alloc(9 * 1024 * 1024 + 3, 9);
    kv.set('socpub:file:' + id, 'https://v3.fal.media/files/' + id + '.mp4');
    let proc = 'in_progress';
    Object.assign(routes, {
      ['v3.fal.media/files/' + id + '.mp4']: { status: 200, bytes: big },
      'api.x.com/2/media/upload/initialize': { status: 200, body: { data: { id: '1880000000000000001', media_key: '7_1' } } },
      'api.x.com/2/media/upload/1880000000000000001/append': { status: 204 },
      'api.x.com/2/media/upload/1880000000000000001/finalize': { status: 200, body: { data: { id: '1880000000000000001', processing_info: { state: 'pending', check_after_secs: 1 } } } },
      'api.x.com/2/media/upload?command=STATUS': () => ({ status: 200, body: { data: { processing_info: { state: proc } } } }),
      'api.x.com/2/tweets': { status: 201, body: { data: { id: '1990000000000000002', text: 'x' } } },
    });
    const pub = await call('publish', Object.assign(owner(), { id, caption: 'فيديو جديد #omai', platforms: ['x'] }));
    const s = () => call('status', Object.assign(owner(), { request: pub.body.request }));
    calls.length = 0;
    let r = await s();
    const init = JSON.parse(calls.find((c) => c.url.includes('/initialize')).body);
    assert.deepEqual(init, { media_type: 'video/mp4', total_bytes: big.length, media_category: 'tweet_video' });
    const parts = calls.filter((c) => c.url.includes('/append'));
    assert.equal(parts.length, 3, '٩ م.ب = ثلاث قطع ٤ م.ب');
    assert.deepEqual(parts.map((c) => c.body.get('segment_index')), ['0', '1', '2']);
    assert.equal(parts[2].body.get('media').size, big.length - 8 * 1024 * 1024);
    assert.equal(r.body.results[0].state, 'wait');
    // المعالجة ما خلصت ← لا تغريدة
    calls.length = 0;
    r = await s();
    assert.equal(calls.some((c) => c.url.endsWith('/2/tweets')), false, 'ما يغرّد قبل ما تخلص المعالجة');
    // خلصت ← تغريدة بنصّ X والفيديو
    proc = 'succeeded'; calls.length = 0;
    r = await s();
    const tw = JSON.parse(calls.find((c) => c.url.endsWith('/2/tweets')).body);
    assert.deepEqual(tw, { text: 'فيديو جديد #omai', media: { media_ids: ['1880000000000000001'] } });
    assert.deepEqual(r.body.results, [{ platform: 'x', state: 'ok', url: 'https://x.com/i/web/status/1990000000000000002', error: '' }]);
    calls.length = 0; await s();
    assert.equal(calls.filter((c) => c.url.endsWith('/2/tweets')).length, 0, 'تغريدة وحدة');
    leaks(r.body); assert.doesNotMatch(JSON.stringify(r.body), /X-ACCESS|x-secret-x/);
    // رصيد X خلص: الرمز يقول السبب
    const id2 = '8'.repeat(24);
    kv.set('socpub:file:' + id2, 'https://v3.fal.media/files/' + id + '.mp4');
    routes['api.x.com/2/media/upload/initialize'] = { status: 402, body: { title: 'CreditsDepleted', detail: 'Your enrolled account does not have any credits', type: 'https://api.x.com/2/problems/credits', status: 402 } };
    const pub2 = await call('publish', Object.assign(owner(), { id: id2, caption: 'x', platforms: ['x'] }));
    r = await call('status', Object.assign(owner(), { request: pub2.body.request }));
    assert.deepEqual(r.body.results, [{ platform: 'x', state: 'fail', url: '', error: 'init-e402-creditsdepleted' }]);
  } finally { delete process.env.X_CLIENT_ID; delete process.env.X_CLIENT_SECRET; }
});

test('١١. v-socpub-who: اسم الحساب المربوط لكلّ منصّة — LinkedIn من الربط، تيك توك بسؤال واحد يُحفظ، يوتيوب اسم القناة من ردّ الرفع، والفشل يُذكر يومًا، وإعادة الربط تمسح الاسم، ولا سؤال هويّة مدفوع لـX', async () => {
  keysOn();
  routes = tokenRoutes();
  for (const p of ['linkedin', 'youtube', 'tiktok']) { kv.delete('socnet:who:' + p); kv.delete('socnet:bad:' + p); }
  for (const p of ['linkedin', 'youtube', 'tiktok']) await link(p);
  assert.equal(kv.get('socnet:who:linkedin'), 'Omran', 'LinkedIn: الاسم من userinfo الذي يسأله الربط أصلًا');
  assert.equal(ttl.get('socnet:who:linkedin'), undefined, 'يبقى حتّى إعادة الربط');
  assert.ok(!kv.has('socnet:who:youtube') && !kv.has('socnet:who:tiktok'));
  // تيك توك: سؤال واحد بتوكن الربط، والاسم بلا محارف اتجاه خفيّة
  routes['open.tiktokapis.com/v2/user/info/'] = { status: 200, body: { data: { user: { open_id: 'tt-open', display_name: '‮Om Tik' } }, error: { code: 'ok', message: '' } } };
  calls.length = 0;
  let r = await call('accounts', owner());
  assert.deepEqual(r.body.who, { tiktok: 'Om Tik', linkedin: 'Omran' });
  leaks(r.body);
  const ui = calls.filter((c) => c.url.includes('/v2/user/info/'));
  assert.equal(ui.length, 1);
  assert.deepEqual([new URL(ui[0].url).searchParams.get('fields'), ui[0].headers.Authorization], ['open_id,display_name', 'Bearer TT-ACCESS']);
  calls.length = 0;
  r = await call('accounts', owner());
  assert.equal(calls.filter((c) => c.url.includes('/v2/user/info/')).length, 0, 'محفوظ: لا سؤال كلّ فتح');
  assert.deepEqual(r.body.who, { tiktok: 'Om Tik', linkedin: 'Omran' });
  // الفشل يُذكر يومًا: لا اسم ولا سؤال في كلّ فتح
  kv.delete('socnet:who:tiktok');
  routes['open.tiktokapis.com/v2/user/info/'] = { status: 401, body: { data: {}, error: { code: 'access_token_invalid', message: 'x' } } };
  r = await call('accounts', owner());
  assert.deepEqual([r.body.who.tiktok, kv.get('socnet:who:tiktok'), ttl.get('socnet:who:tiktok')], [undefined, '-', 86400]);
  calls.length = 0;
  await call('accounts', owner());
  assert.equal(calls.filter((c) => c.url.includes('/v2/user/info/')).length, 0, 'الفشل لا يُعاد سؤاله في اليوم نفسه');
  // يوتيوب: اسم القناة من ردّ الرفع نفسه (youtube.upload لا يقرأ القناة) — بعد نشر واحد
  const V2 = 'e'.repeat(24);
  kv.set('socpub:file:' + V2, FILE);
  Object.assign(routes, {
    'v3.fal.media/files/om-net.mp4': { status: 200, bytes: BYTES },
    'www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable': { status: 200, headers: { location: 'https://upload.yt.example/session2' } },
    'upload.yt.example/session2': { status: 200, body: { id: 'YTID2', snippet: { channelId: 'UC1', channelTitle: 'قناة عمران' }, status: { uploadStatus: 'uploaded', privacyStatus: 'public' } } },
  });
  const pub = await call('publish', Object.assign(owner(), { id: V2, caption: 'نصّ', platforms: ['youtube'] }));
  const s = await call('status', Object.assign(owner(), { request: pub.body.request }));
  assert.deepEqual(s.body.results, [{ platform: 'youtube', state: 'ok', url: 'https://youtu.be/YTID2', error: '' }]);
  r = await call('accounts', owner());
  assert.equal(r.body.who.youtube, 'قناة عمران', 'القناة التي نزل فيها فعلًا');
  // المربوط الذي يحتاج ربطًا يُسمّى أيضًا، وإعادة الربط تمسح الاسم القديم (قد يكون حسابًا آخر)
  kv.set('socnet:bad:linkedin', '1');
  r = await call('accounts', owner());
  assert.deepEqual([r.body.reauth.includes('linkedin'), r.body.who.linkedin], [true, 'Omran']);
  await link('youtube');
  assert.equal(kv.has('socnet:who:youtube'), false, 'ربط يوتيوب جديد: لا اسم قديم');
  r = await call('accounts', owner());
  assert.equal(r.body.who.youtube, undefined);
  // X: سؤال هويّته مدفوع بالاستخدام — لا يُضاف
  assert.doesNotMatch(require('node:fs').readFileSync(path.join(root, 'api/_lib/social-net.js'), 'utf8'), /users\/me/, 'لا نداء هويّة مدفوع لـX');
  assert.ok(!con.join('\n').match(SECRETS), 'لا توكن في السجلّ');
  kv.delete('socnet:bad:linkedin');
});

test('١٢. v-socpub-who (المراجعة): الاسم لا يُنسب لحساب الوسيط، ولا يكتبه رفع أو سؤال بدأ قبل إعادة ربط، وفشل حفظه لا يُفشل الربط، ولا تجديد توكن من فتح اللوحة، والقصّ بالحرف', async () => {
  keysOn();
  routes = tokenRoutes();
  for (const p of ['linkedin', 'youtube', 'tiktok']) { kv.delete('socnet:who:' + p); kv.delete('socnet:bad:' + p); }
  for (const p of ['linkedin', 'youtube', 'tiktok']) await link(p);
  const enc = require(rp('api/_lib/_emailCrypto.js'));
  const cred = (p) => JSON.parse(enc.decrypt(kv.get('socnet:cred:' + p)));
  const setCred = (p, c) => kv.set('socnet:cred:' + p, enc.encrypt(JSON.stringify(c)));
  const relinked = (p) => () => { const c = cred(p); setCred(p, Object.assign(c, { at: Number(c.at) + 1 })); }; // ربط جديد وقع أثناء النداء
  const uiCalls = () => calls.filter((c) => c.url.includes('/v2/user/info/')).length;
  const { whoText } = require(rp('api/_lib/social-net.js'));
  // القصّ بالحرف: لا نصف رمز تعبيريّ، ومحارف التحكّم وعلامات الاتجاه وفواصل الأسطر الخفيّة تُمسح، وZWJ يبقى
  assert.equal(whoText('ا'.repeat(39) + '🎬xyz'), 'ا'.repeat(39) + '🎬');
  assert.equal(Array.from(whoText('n'.repeat(60))).length, 40);
  assert.equal(whoText('a\u0085b\u061cc\u2028d\u2029e\u202ef\u2067g\u009f'), 'abcdefg');
  assert.equal(whoText('👨\u200d👩\u200d👧 Om'), '👨\u200d👩\u200d👧 Om');
  // LinkedIn بلا اسم محفوظ (ربط أقدم من الميزة): سؤال واحد بتوكنه، والاسم الأوّل والأخير حين لا name
  kv.delete('socnet:who:linkedin');
  routes['api.linkedin.com/v2/userinfo'] = { status: 200, body: { sub: 'abc123', given_name: 'Om', family_name: 'Ran' } };
  routes['open.tiktokapis.com/v2/user/info/'] = { status: 200, body: { data: { user: { display_name: 'Om Tik' } }, error: { code: 'ok' } } };
  calls.length = 0;
  let r = await call('accounts', owner());
  const li = calls.filter((c) => c.url.includes('api.linkedin.com/v2/userinfo'));
  assert.deepEqual([r.body.who.linkedin, li.length, li[0].headers.Authorization, kv.get('socnet:who:linkedin'), ttl.get('socnet:who:linkedin')], ['Om Ran', 1, 'Bearer LI-ACCESS', 'Om Ran', undefined]);
  kv.delete('socnet:who:linkedin'); await link('linkedin');
  assert.equal(kv.get('socnet:who:linkedin'), 'Om Ran', 'الربط نفسه: الاسم الأوّل والأخير');
  // فشل حفظ الاسم لا يقلب ربطًا ناجحًا «فشل»، والاسم القديم لا يبقى
  routes['api.linkedin.com/v2/userinfo'] = { status: 200, body: { sub: 'abc123', name: 'New Name' } };
  failSet = (k) => k === 'socnet:who:linkedin';
  let cb;
  try { cb = await link('linkedin'); } finally { failSet = null; }
  assert.equal(cb.headers.Location, SITE + '/?socpub=linkedin-ok');
  assert.deepEqual([cred('linkedin').access, kv.has('socnet:who:linkedin')], ['LI-ACCESS', false]);
  assert.ok(con.some((l) => /who linkedin/.test(l)), 'الفشل في سجلّ الخادم');
  // فتح اللوحة لا يجدّد توكنًا منتهيًا ولا يسأل به، ولا يذكره فشلًا (ينتظر تجديد النشر)
  kv.delete('socnet:who:tiktok');
  setCred('tiktok', Object.assign(cred('tiktok'), { exp: Date.now() - 1000 }));
  calls.length = 0;
  r = await call('accounts', owner());
  assert.deepEqual([calls.filter((c) => c.url.includes('tiktokapis')).length, r.body.on.includes('tiktok'), r.body.who.tiktok, kv.has('socnet:who:tiktok'), kv.has('socnet:bad:tiktok')], [0, true, undefined, false, false]);
  assert.equal(cred('tiktok').access, 'TT-ACCESS', 'لا تجديد');
  setCred('tiktok', Object.assign(cred('tiktok'), { exp: Date.now() + 3600e3 }));
  // ربط ميّت: لا سؤال بتوكنه؛ واسم فارغ = فشل يومًا
  kv.set('socnet:bad:tiktok', '1'); calls.length = 0;
  r = await call('accounts', owner());
  assert.deepEqual([uiCalls(), r.body.who.tiktok, r.body.connect.includes('tiktok')], [0, undefined, true]);
  kv.delete('socnet:bad:tiktok');
  routes['open.tiktokapis.com/v2/user/info/'] = { status: 200, body: { data: { user: { display_name: '\u202e' } }, error: { code: 'ok' } } };
  r = await call('accounts', owner());
  assert.deepEqual([r.body.who.tiktok, kv.get('socnet:who:tiktok'), ttl.get('socnet:who:tiktok')], [undefined, '-', 86400]);
  // سؤال بدأ قبل إعادة ربط: لا يكتب اسم الحساب القديم ولا فشله فوق الربط الجديد
  kv.delete('socnet:who:tiktok');
  const mark = relinked('tiktok');
  routes['open.tiktokapis.com/v2/user/info/'] = () => { mark(); return { status: 200, body: { data: { user: { display_name: 'Old Acc' } }, error: { code: 'ok' } } }; };
  await call('accounts', owner());
  assert.equal(kv.has('socnet:who:tiktok'), false, 'نجاح قديم لا يُكتب');
  routes['open.tiktokapis.com/v2/user/info/'] = () => { mark(); return { status: 401, body: { data: {}, error: { code: 'access_token_invalid' } } }; };
  await call('accounts', owner());
  assert.equal(kv.has('socnet:who:tiktok'), false, 'فشل قديم لا يُكتب');
  // يوتيوب: رفع بدأ قبل إعادة ربط لا يكتب قناته
  const V = 'f'.repeat(24);
  kv.set('socpub:file:' + V, FILE);
  const ytMark = relinked('youtube');
  Object.assign(routes, {
    'v3.fal.media/files/om-net.mp4': { status: 200, bytes: BYTES },
    'www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable': { status: 200, headers: { location: 'https://upload.yt.example/session3' } },
    'upload.yt.example/session3': () => { ytMark(); return { status: 200, body: { id: 'YTID3', snippet: { channelTitle: 'قناة قديمة' }, status: { uploadStatus: 'uploaded', privacyStatus: 'public' } } }; },
  });
  const pub = await call('publish', Object.assign(owner(), { id: V, caption: 'نصّ', platforms: ['youtube'] }));
  const s = await call('status', Object.assign(owner(), { request: pub.body.request }));
  assert.equal(s.body.results[0].state, 'ok');
  assert.equal(kv.has('socnet:who:youtube'), false);
  // تيك توك المباشر: يوزر الحساب الذي نزل فيه يحلّ محلّ الاسم، ويوزر بلا محارف صالحة لا يكتب «@» وحدها، ونشر بدأ قبل إعادة ربط لا يكتب
  const ttGo = async (id, username, during) => {
    kv.set('socpub:file:' + id, 'https://v3.fal.media/files/' + id + '.mp4');
    Object.assign(routes, {
      ['v3.fal.media/files/' + id + '.mp4']: { status: 200, bytes: Buffer.alloc(1024 * 1024, 5) },
      'open.tiktokapis.com/v2/post/publish/creator_info/query/': { status: 200, body: { data: { creator_username: username, privacy_level_options: ['PUBLIC_TO_EVERYONE'] }, error: { code: 'ok' } } },
      'open.tiktokapis.com/v2/post/publish/video/init/': () => { if (during) during(); return { status: 200, body: { data: { publish_id: 'PD9', upload_url: 'https://upload.tt.example/d9' }, error: { code: 'ok' } } }; },
      'upload.tt.example/d9': { status: 201 },
      'open.tiktokapis.com/v2/post/publish/status/fetch/': { status: 200, raw: '{"data":{"status":"PUBLISH_COMPLETE","publicaly_available_post_id":[7300000000000000009]},"error":{"code":"ok"}}' },
    });
    const pb = await call('publish', Object.assign(owner(), { id, caption: 'x', platforms: ['tiktok'] }));
    await call('status', Object.assign(owner(), { request: pb.body.request }));
    return (await call('status', Object.assign(owner(), { request: pb.body.request }))).body.results[0];
  };
  kv.set('socnet:who:tiktok', 'Om Tik');
  assert.equal((await ttGo('a'.repeat(24), 'omran.ai')).state, 'ok');
  assert.deepEqual([kv.get('socnet:who:tiktok'), ttl.get('socnet:who:tiktok')], ['@omran.ai', undefined]);
  assert.equal((await ttGo('b'.repeat(24), '!!!')).state, 'ok');
  assert.equal(kv.get('socnet:who:tiktok'), '@omran.ai', 'لا «@» وحدها');
  assert.equal((await ttGo('c'.repeat(24), 'old.acc', relinked('tiktok'))).state, 'ok');
  assert.equal(kv.get('socnet:who:tiktok'), '@omran.ai', 'نشر بدأ قبل إعادة ربط لا يكتب يوزره');
  routes['open.tiktokapis.com/v2/post/publish/creator_info/query/'] = tokenRoutes()['open.tiktokapis.com/v2/post/publish/creator_info/query/'];
  // الوسيط ينشر تيك توك لحسابه هو، والربط المباشر ميّت: لا يُنسب للمنصّة اسم الربط المباشر
  process.env.UPLOAD_POST_API_KEY = 'up-k';
  try {
    routes['/uploadposts/users'] = { status: 200, body: { profiles: [{ username: 'omranaibuilder', social_accounts: { tiktok: { u: 1 } } }] } };
    kv.set('socnet:bad:tiktok', '1');
    r = await call('accounts', owner());
    assert.deepEqual([r.body.on.includes('tiktok'), r.body.connect.includes('tiktok'), r.body.who.tiktok, r.body.who.linkedin], [true, false, undefined, 'New Name']);
    assert.ok(r.body.relink.includes('tiktok'), 'v-socpub-switch: موصول الوسيط وربطه المباشر مضبوط ← «غيّر الحساب» يربطه مباشرة');
    kv.delete('socnet:bad:tiktok');
    r = await call('accounts', owner());
    assert.equal(r.body.who.tiktok, '@omran.ai', 'الربط المباشر حيّ وهو طريق النشر ← اسمه');
    routes['/uploadposts/users'] = { status: 200, body: { profiles: [{ username: 'omranaibuilder', social_accounts: { twitter: { u: 1 }, tiktok: { u: 1 } } }] } };
    r = await call('accounts', owner());
    assert.deepEqual([r.body.on.includes('x'), r.body.relink], [true, ['tiktok', 'youtube', 'linkedin']], 'X عند الوسيط بلا مفاتيحه المباشرة: لا «غيّر الحساب»');
  } finally { delete process.env.UPLOAD_POST_API_KEY; kv.delete('socnet:bad:tiktok'); }
  leaks(r.body);
});

test('١٣. v-socpub-switch: ربط يوتيوب يقول أيّ قناة رُبطت قبل أيّ نشر (الشخصيّة أو قناة الحساب التجاريّ)، وrefresh حساب لا يُستعار لحساب آخر، وما يُسقطه الربط يُقال', async () => {
  keysOn();
  routes = tokenRoutes();
  const enc = require(rp('api/_lib/_emailCrypto.js'));
  const cred = (p) => JSON.parse(enc.decrypt(kv.get('socnet:cred:' + p)));
  const UP = 'https://www.googleapis.com/auth/youtube.upload', RO = 'https://www.googleapis.com/auth/youtube.readonly';
  let tok = { access_token: 'YT-ACCESS', refresh_token: 'YT-REFRESH', expires_in: 3600, scope: UP + ' ' + RO };
  routes['oauth2.googleapis.com/token'] = (u, o) => (params({ method: 'POST', body: o.body }).get('grant_type') === 'refresh_token'
    ? { status: 200, body: { access_token: 'YT-ACCESS-2', expires_in: 3600 } } : { status: 200, body: tok });
  let chan = { status: 200, body: { items: [{ id: 'UC-OM', snippet: { title: 'OM' } }] } };
  routes['www.googleapis.com/youtube/v3/channels'] = () => chan;
  // قناة الحساب التجاريّ المختارة: اسمها ومعرّفها عند الربط نفسه
  calls.length = 0;
  let r = await link('youtube');
  assert.equal(r.headers.Location, SITE + '/?socpub=youtube-ok');
  const ch = calls.filter((c) => c.url.includes('/youtube/v3/channels'));
  assert.equal(ch.length, 1);
  assert.deepEqual([new URL(ch[0].url).searchParams.get('part'), new URL(ch[0].url).searchParams.get('mine'), ch[0].headers.Authorization], ['snippet', 'true', 'Bearer YT-ACCESS']);
  assert.deepEqual([cred('youtube').sub, cred('youtube').refresh, kv.get('socnet:who:youtube'), ttl.get('socnet:who:youtube')], ['UC-OM', 'YT-REFRESH', 'OM', undefined]);
  let a = (await call('accounts', owner())).body;
  assert.deepEqual([a.who.youtube, a.relink.includes('youtube')], ['OM', true], 'الاسم قبل أيّ نشر، و«غيّر الحساب» عليه');
  leaks(a);
  // حساب آخر بلا refresh جديد: لا يُستعار refresh القديم (كان يرجع بعد ساعة للقناة القديمة) — والربط القديم يبقى كما هو
  tok = { access_token: 'YT-OTHER', expires_in: 3600, scope: UP + ' ' + RO };
  chan = { status: 200, body: { items: [{ id: 'UC-PERSONAL', snippet: { title: 'Omran Personal' } }] } };
  assert.equal((await link('youtube')).headers.Location, SITE + '/?socpub=youtube-fail-norefresh');
  assert.deepEqual([cred('youtube').sub, cred('youtube').access, cred('youtube').refresh, kv.get('socnet:who:youtube')], ['UC-OM', 'YT-ACCESS', 'YT-REFRESH', 'OM']);
  // القناة نفسها بلا refresh جديد: يُستعار refresh الربط نفسه
  tok = { access_token: 'YT-SAME', expires_in: 3600, scope: UP + ' ' + RO };
  chan = { status: 200, body: { items: [{ id: 'UC-OM', snippet: { title: 'OM' } }] } };
  assert.equal((await link('youtube')).headers.Location, SITE + '/?socpub=youtube-ok');
  assert.deepEqual([cred('youtube').access, cred('youtube').refresh], ['YT-SAME', 'YT-REFRESH']);
  // الموافقة المجزّأة أسقطت الرفع: لا ربط ولا سؤال قناة، والقديم يبقى
  tok = { access_token: 'YT-NOUP', refresh_token: 'R2', expires_in: 3600, scope: RO + ' openid' };
  calls.length = 0;
  assert.equal((await link('youtube')).headers.Location, SITE + '/?socpub=youtube-fail-scope-youtube.upload');
  assert.deepEqual([calls.filter((c) => c.url.includes('/youtube/v3/channels')).length, cred('youtube').access], [0, 'YT-SAME']);
  // حساب Google بلا قناة يوتيوب: يُقال عند الربط لا عند النشر، والقديم يبقى
  tok = { access_token: 'YT-NOCH', refresh_token: 'R3', expires_in: 3600, scope: UP + ' ' + RO };
  chan = { status: 200, body: { kind: 'youtube#channelListResponse', pageInfo: { totalResults: 0 } } };
  assert.equal((await link('youtube')).headers.Location, SITE + '/?socpub=youtube-fail-nochannel');
  assert.deepEqual([cred('youtube').access, kv.get('socnet:who:youtube')], ['YT-SAME', 'OM']);
  // القراءة مرفوضة (أُسقطت): يُربط كما كان بلا اسم (قد يكون حسابًا آخر) والاسم من ردّ أوّل رفع؛ ولا معرّف ← لا استعارة refresh بعده
  tok = { access_token: 'YT-NORO', refresh_token: 'R4', expires_in: 3600, scope: UP };
  chan = { status: 403, body: { error: { code: 403, errors: [{ reason: 'insufficientPermissions' }] } } };
  assert.equal((await link('youtube')).headers.Location, SITE + '/?socpub=youtube-ok');
  assert.deepEqual([cred('youtube').access, cred('youtube').refresh, cred('youtube').sub, kv.has('socnet:who:youtube')], ['YT-NORO', 'R4', undefined, false]);
  tok = { access_token: 'YT-NORO2', expires_in: 3600, scope: UP };
  assert.equal((await link('youtube')).headers.Location, SITE + '/?socpub=youtube-fail-norefresh', 'بلا معرّف لا يُعرف أنّه الحساب نفسه');
  // شبكة القراءة انقطعت: الربط لا يفشل بسببها
  tok = { access_token: 'YT-NET', refresh_token: 'R5', expires_in: 3600, scope: UP + ' ' + RO };
  routes['www.googleapis.com/youtube/v3/channels'] = () => { throw new Error('net down'); };
  assert.equal((await link('youtube')).headers.Location, SITE + '/?socpub=youtube-ok');
  assert.ok(con.some((l) => /channel youtube/.test(l)));
  // تيك توك: refresh حسابه نفسه (open_id نفسه) فقط
  kv.delete('socnet:bad:tiktok');
  await link('tiktok');
  routes['open.tiktokapis.com/v2/oauth/token/'] = { status: 200, body: { access_token: 'TT-2', open_id: 'tt-other', expires_in: 86400, scope: 'user.info.basic,video.upload' } };
  await link('tiktok');
  assert.deepEqual([cred('tiktok').sub, cred('tiktok').refresh], ['tt-other', ''], 'حساب تيك توك آخر: لا refresh القديم');
  routes['open.tiktokapis.com/v2/oauth/token/'] = { status: 200, body: { access_token: 'TT-1', refresh_token: 'TT-R1', open_id: 'tt-open', expires_in: 86400, scope: 'user.info.basic,video.upload' } };
  await link('tiktok');
  routes['open.tiktokapis.com/v2/oauth/token/'] = { status: 200, body: { access_token: 'TT-3', open_id: 'tt-open', expires_in: 86400, scope: 'user.info.basic,video.upload' } };
  await link('tiktok');
  assert.deepEqual([cred('tiktok').access, cred('tiktok').refresh], ['TT-3', 'TT-R1'], 'الحساب نفسه: refresh ربطه');
  assert.ok(!con.join('\n').match(SECRETS), 'لا توكن في السجلّ');
});

test('١٤. v-socnet-dead: توكن ترفضه المنصّة (٤٠١) يعلّمها «يحتاج ربط» قابلًا للضغط — لا تبقى ✓ وهي لا تنشر؛ عطل خادم لا يعلّم، وإعادة الربط تمحو العلم', async () => {
  keysOn();
  routes = tokenRoutes();
  for (const p of ['linkedin', 'youtube']) await link(p);
  for (const p of ['linkedin', 'youtube']) kv.delete('socnet:bad:' + p);
  const V1 = '1e'.repeat(12), V2 = '2e'.repeat(12);
  kv.set('socpub:file:' + V1, FILE); kv.set('socpub:file:' + V2, FILE);
  Object.assign(routes, {
    'v3.fal.media/files/om-net.mp4': { status: 200, bytes: BYTES },
    'api.linkedin.com/rest/videos?action=initializeUpload': { status: 500, body: { message: 'boom' } },
    'www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable': { status: 200, headers: { location: 'https://upload.yt.example/s14' } },
    'upload.yt.example/s14': { status: 200, body: { id: 'YT14', status: { privacyStatus: 'public' } } },
  });
  // عطل خادم (٥٠٠): فشل بلا تعليم — المنصّة تبقى موصولة
  let pub = await call('publish', Object.assign(owner(), { id: V1, caption: 'x', platforms: ['linkedin'] }));
  let st = await call('status', Object.assign(owner(), { request: pub.body.request }));
  assert.deepEqual(st.body.results.map((x) => [x.platform, x.state, x.error]), [['linkedin', 'fail', 'init-e500']]);
  assert.ok((await call('accounts', owner())).body.on.includes('linkedin'), '٥٠٠ لا يفكّ الربط');
  // رفض التوكن (٤٠١ — جسم المنصّة في لقطة المالك): يُعلَّم، ويوتيوب في الطلب نفسه لا يتأثّر
  { const e0 = require(rp('api/_lib/_emailCrypto.js')), c0 = JSON.parse(e0.decrypt(kv.get('socnet:cred:linkedin'))); kv.set('socnet:cred:linkedin', e0.encrypt(JSON.stringify(Object.assign(c0, { refresh: 'LI-R' })))); } // LinkedIn لا يتجدّد عندنا ولو حمل refresh
  routes['api.linkedin.com/rest/videos?action=initializeUpload'] = { status: 401, body: { status: 401, code: 'AUTHENTICATION_FAILED', message: 'The token used in the request has been revoked by the user' } };
  pub = await call('publish', Object.assign(owner(), { id: V2, caption: 'x', platforms: ['linkedin', 'youtube'] }));
  st = await call('status', Object.assign(owner(), { request: pub.body.request }));
  const by = Object.fromEntries(st.body.results.map((x) => [x.platform, [x.state, x.error]]));
  assert.deepEqual(by.linkedin, ['fail', 'init-e401-authentication_failed']);
  assert.equal(by.youtube[0], 'ok');
  const a = await call('accounts', owner());
  assert.ok(!a.body.on.includes('linkedin') && a.body.reauth.includes('linkedin') && a.body.connect.includes('linkedin'), 'يحتاج ربط وقابل للضغط');
  assert.equal(a.body.whyBy.linkedin, 'expired');
  assert.ok(a.body.on.includes('youtube'), 'منصّة أخرى في الطلب نفسه تبقى');
  leaks(a.body); leaks(st.body);
  // إعادة الربط تمحو العلم
  await link('linkedin');
  assert.ok((await call('accounts', owner())).body.on.includes('linkedin'));
  // (المراجعة) خطوة بدأت بالتوكن القديم واكتمل ربط جديد أثناءها: رفضها لا يعلّم الربط الجديد
  const enc = require(rp('api/_lib/_emailCrypto.js'));
  const cred = (p) => JSON.parse(enc.decrypt(kv.get('socnet:cred:' + p)));
  const V3 = '3e'.repeat(12); kv.set('socpub:file:' + V3, FILE);
  routes['api.linkedin.com/rest/videos?action=initializeUpload'] = () => {
    kv.set('socnet:cred:linkedin', enc.encrypt(JSON.stringify({ access: 'LI-NEW', exp: Date.now() + 5e9, sub: 'abc123', at: Date.now() + 777 }))); kv.delete('socnet:bad:linkedin'); // ربط اكتمل الآن
    return { status: 401, body: { status: 401, code: 'REVOKED_ACCESS_TOKEN' } };
  };
  pub = await call('publish', Object.assign(owner(), { id: V3, caption: 'x', platforms: ['linkedin'] }));
  st = await call('status', Object.assign(owner(), { request: pub.body.request }));
  assert.equal(st.body.results[0].state, 'fail');
  assert.equal(kv.has('socnet:bad:linkedin'), false, 'الربط الجديد لا يُعلَّم برفض القديم');
  assert.ok((await call('accounts', owner())).body.on.includes('linkedin'));
  // (المراجعة) منصّة تتجدّد (يوتيوب): ٤٠١ أثناء الخطوة لا يعلّمها — يُنهى وقت التوكن فيجدّده النشر التالي وينزل
  const V4 = '4e'.repeat(12), V5 = '5e'.repeat(12); kv.set('socpub:file:' + V4, FILE); kv.set('socpub:file:' + V5, FILE);
  routes['www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable'] = { status: 401, body: { error: { code: 401, message: 'Invalid Credentials', status: 'UNAUTHENTICATED' } } };
  pub = await call('publish', Object.assign(owner(), { id: V4, caption: 'x', platforms: ['youtube'] }));
  st = await call('status', Object.assign(owner(), { request: pub.body.request }));
  assert.deepEqual(st.body.results.map((x) => [x.state, /^init-e401/.test(x.error)]), [['fail', true]]);
  assert.equal(kv.has('socnet:bad:youtube'), false, 'يتجدّد: لا يُعلَّم');
  assert.ok((await call('accounts', owner())).body.on.includes('youtube'));
  assert.equal(cred('youtube').exp, 1, 'انتهى وقته ليتجدّد');
  routes['www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable'] = { status: 200, headers: { location: 'https://upload.yt.example/s14' } };
  calls.length = 0;
  pub = await call('publish', Object.assign(owner(), { id: V5, caption: 'x', platforms: ['youtube'] }));
  st = await call('status', Object.assign(owner(), { request: pub.body.request }));
  assert.equal(st.body.results[0].state, 'ok', 'النشر التالي جدّد التوكن ونزل');
  assert.ok(calls.some((c) => c.url.includes('oauth2.googleapis.com/token') && params(c).get('grant_type') === 'refresh_token'));
});

test('v-yt-why: رفض يوتيوب يقول سببه في اللوحة والسجلّ (حدّ الرفع اليوميّ ٤٠٠) — عند البدء وعند الرفع، وبلا جسم يبقى الرمز، ولا توكن', async () => {
  keysOn();
  routes = tokenRoutes(); await link('youtube');
  const INIT = 'www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable';
  const err = (code, reason, message) => ({ status: code, body: { error: { code, message, errors: [{ domain: 'youtube.video', reason, message }] } } });
  const go = async (id, more) => {
    kv.set('socpub:file:' + id, 'https://v3.fal.media/files/' + id + '.mp4');
    Object.assign(routes, { ['v3.fal.media/files/' + id + '.mp4']: { status: 200, bytes: Buffer.alloc(2048) } }, more);
    const pub = await call('publish', Object.assign(owner(), { id, caption: 'x', platforms: ['youtube'] }));
    const st = await call('status', Object.assign(owner(), { request: pub.body.request }));
    leaks(st.body);
    return st.body.results[0];
  };
  con.length = 0;
  let r = await go('1a'.repeat(12), { [INIT]: err(400, 'uploadLimitExceeded', 'The user has exceeded the number of videos they may upload.') });
  assert.deepEqual([r.state, r.error], ['fail', 'init-e400-uploadlimitexceeded']);
  assert.ok(con.some((l) => l.includes('[social-net] init youtube: e400-uploadlimitexceeded The user has exceeded')), con.join(' | '));
  assert.equal(con.some((l) => /YT-ACCESS|YT-REFRESH/.test(l)), false);
  r = await go('2b'.repeat(12), { [INIT]: { status: 200, headers: { location: 'https://upload.yt.example/s9' } }, 'upload.yt.example/s9': err(400, 'invalidTitle', 'bad title') });
  assert.equal(r.error, 'up-e400-invalidtitle');
  r = await go('3c'.repeat(12), { [INIT]: { status: 400 } });
  assert.equal(r.error, 'init-e400', 'بلا جسم: الرمز وحده');
  r = await go('4d'.repeat(12), { [INIT]: { status: 400, body: { error: { code: 400, status: 'INVALID_ARGUMENT', message: 'x' } } } });
  assert.equal(r.error, 'init-e400-invalid_argument');
});
