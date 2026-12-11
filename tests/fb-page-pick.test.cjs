// tests/fb-page-pick.test.cjs — v-fb-page-pick
// (المالك ١١ ديسمبر: «أبغى أغيّر ربط فيسبوك في أداة النشر. حالياً فيسبوك مربوط على صفحة OM Ai، وأبغى النشر يصير من… Omran Ai Alshamsi»،
//  ثمّ «إنستغرام بروحه»). الربط كان يختار الصفحة وحده (ذات إنستغرام واسمها OM Ai أوّلًا) فلا تُبدَّل صفحة فيسبوك ولو مُنحت غيرها،
//  وإنستغرام معلّق بتوكنها. يثبت: (١) الربط يحفظ الصفحات الممنوحة مشفَّرة والافتراضيّ كما كان؛ (٢) الحسابات تعرضها بلا توكن حين
//  تزيد على واحدة؛ (٣) «meta-page» يبدّل صفحة فيسبوك وإنستغرام يبقى بحسابه وتوكن صفحته في النشر والمتابعة؛ (٤) الاختيار يبقى بعد
//  إعادة الربط ويسقط للافتراضيّ إن سُحبت الصفحة (ويُنسى)؛ (٥) المالك وحده، ومعرّف من القائمة وحده؛ (٦) فيديو يُعالَج يُتابَع بتوكن صفحته
//  ولو بُدّلت الصفحة بعده؛ (٧) النصّ الجديد بالـ١٤ لغة.
// الخادم بشبكة Meta وRedis محاكيين — لا ربط ولا نشر حقيقيّ.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const k of ['OWNER_USERNAMES', 'OWNER_USERNAME', 'UPLOAD_POST_USER', 'SITE_URL', 'META_APP_ID', 'META_APP_SECRET', 'META_GRAPH_VERSION', 'META_CONFIG_ID', 'UPLOAD_POST_API_KEY']) delete process.env[k];
process.env.AUTH_SECRET = 'fb-page-pick-test-secret';
process.env.META_APP_ID = '1234567890';
process.env.META_APP_SECRET = 'app-secret-x';
const root = path.resolve(__dirname, '..');
const rp = (f) => require.resolve(path.join(root, f));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const J = (x) => JSON.parse(JSON.stringify(x));
const con = [];
for (const m of ['log', 'warn', 'error']) console[m] = (...a) => { con.push(a.map(String).join(' ')); };

const kv = new Map();
require.cache[rp('api/_lib/kv.js')] = { id: rp('api/_lib/kv.js'), filename: rp('api/_lib/kv.js'), loaded: true, exports: {
  kvGetRaw: async (k) => (kv.has(k) ? kv.get(k) : null),
  kvSetRaw: async (k, v) => { kv.set(k, String(v)); },
  kvSetIfAbsent: async (k, v) => { if (kv.has(k)) return false; kv.set(k, String(v)); return true; },
  kvDel: async (k) => { kv.delete(k); },
} };

const calls = [];
let routes = {};
global.fetch = async (url, opts) => {
  const o = opts || {};
  calls.push({ url: String(url), method: o.method || 'GET', body: o.body });
  const hit = Object.keys(routes).filter((p) => String(url).includes(p)).sort((a, b) => b.length - a.length)[0];
  if (!hit) throw new Error('unexpected fetch ' + url);
  const r = typeof routes[hit] === 'function' ? routes[hit](String(url), o) : routes[hit];
  return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body };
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
const owner = (o) => Object.assign({ token: token('omran') }, o || {});
const G = 'graph.facebook.com/v23.0', GV = 'graph-video.facebook.com/v23.0';
const T1 = 'EAAG-page-one-secret', T2 = 'EAAG-page-two-secret', T3 = 'EAAG-page-three-secret';
const P1 = '100000000000001', P2 = '100000000000002', P3 = '100000000000003';
const leaks = (o) => assert.doesNotMatch(JSON.stringify(o), /page-(one|two|three)-secret|app-secret-x|graph\.facebook|graph-video|EAAG/i, 'تسريب: ' + JSON.stringify(o));
const params = (c) => new URLSearchParams(c.method === 'GET' ? c.url.split('?')[1] : String(c.body));
const PAGE1 = { id: P1, name: 'OM Ai', access_token: T1, instagram_business_account: { id: 'IG1', username: 'omranaibuilder' } };
const PAGE2 = { id: P2, name: 'Omran Ai Alshamsi Buildervercel', access_token: T2 };
const PAGE3 = { id: P3, name: 'Third', access_token: T3 };
const oauth = { [G + '/oauth/access_token']: (u) => ({ status: 200, body: { access_token: /fb_exchange_token/.test(u) ? 'LONG-user' : 'SHORT-user' } }) };
async function link(pages) {
  routes = Object.assign({}, oauth, { [G + '/me/accounts']: { status: 200, body: { data: pages } } });
  const st = new URL((await call('meta-connect', owner())).body.url).searchParams.get('state');
  return call('meta-cb', {}, 'GET', { state: st, code: 'CODE' });
}
const VID = (c) => c.repeat(24);

test('١. الربط بصفحتين: الافتراضيّ كما كان (صفحة إنستغرام)، والصفحات الممنوحة تُحفظ مشفَّرة، والحسابات تعرضها بلا توكن', async () => {
  const r = await link([PAGE2, PAGE1]);
  assert.equal(r.headers.Location, 'https://omran-ai-builder.vercel.app/?socpub=ok');
  const raw = kv.get('socdir:meta:pages');
  assert.ok(raw && !/page-(one|two)-secret|Omran|OM Ai/.test(raw), 'قائمة الصفحات مشفَّرة في KV');
  assert.equal(kv.has('socdir:meta:fbpick'), false, 'لا اختيار قبل أن يختار المالك');
  const a = await call('accounts', owner());
  leaks(a.body);
  assert.deepEqual([a.body.on, a.body.who], [['instagram', 'facebook'], { instagram: '@omranaibuilder', facebook: 'OM Ai' }]);
  assert.deepEqual(a.body.fbPages, [{ id: P2, name: 'Omran Ai Alshamsi Buildervercel', cur: false }, { id: P1, name: 'OM Ai', cur: true }]);
  assert.deepEqual(Object.keys(a.body.fbPages[0]).sort(), ['cur', 'id', 'name'], 'معرّف واسم وعلامة الحاليّة — لا غير');
});

test('٢. «meta-page»: المالك وحده، ومعرّف من الصفحات الممنوحة وحده', async () => {
  assert.equal((await call('meta-page', { id: P2 })).status, 401);
  assert.deepEqual([(await call('meta-page', { token: token('ali'), id: P2 })).status, (await call('meta-page', { token: token('ali'), id: P2 })).body.error], [403, 'owner_only']);
  assert.deepEqual([(await call('meta-page', owner({ id: 'P2' }))).status, (await call('meta-page', owner({ id: '../' + P2 }))).body.error], [400, 'bad_id']);
  const no = await call('meta-page', owner({ id: '999999999999999' }));
  assert.deepEqual([no.status, no.body.error], [404, 'no_page'], 'صفحة لم تُمنح في آخر ربط');
  assert.equal(kv.has('socdir:meta:fbpick'), false, 'الرفض لا يكتب اختيارًا');
  assert.equal((await call('accounts', owner())).body.who.facebook, 'OM Ai', 'ولا يغيّر الربط');
  assert.ok(require(rp('api/_lib/social-publish.js')) && !/'meta-page'/.test(read('api/_lib/social-publish.js').match(/const BOT_OPS = \[[^\]]*\]/)[0]), 'البوت لا يبدّل الصفحة');
});

test('٣. اختيار الصفحة الثانية: فيسبوك ينشر عليها بتوكنها، وإنستغرام يبقى بحسابه وتوكن صفحته — في الإنشاء والمتابعة والنشر', async () => {
  kv.set('socdir:meta:bad:facebook', 'e200'); // رفض صلاحيّة قديم على الصفحة السابقة
  const r = await call('meta-page', owner({ id: P2 }));
  assert.deepEqual([r.status, r.body], [200, { ok: true, page: 'Omran Ai Alshamsi Buildervercel' }]);
  leaks(r.body);
  assert.equal(kv.get('socdir:meta:fbpick'), P2);
  assert.equal(kv.has('socdir:meta:bad:facebook'), false, 'علم الصفحة السابقة لا يخصّ الجديدة');
  assert.ok(!/page-(one|two)-secret/.test(kv.get('socdir:meta')), 'الربط مشفَّر');
  const a = await call('accounts', owner());
  assert.deepEqual([a.body.on, a.body.who], [['instagram', 'facebook'], { instagram: '@omranaibuilder', facebook: 'Omran Ai Alshamsi Buildervercel' }]);
  assert.deepEqual(a.body.fbPages.map((x) => [x.id, x.cur]), [[P2, true], [P1, false]]);
  // النشر
  kv.set('socpub:file:' + VID('a'), 'https://v3.fal.media/files/om-1.mp4');
  routes = {
    [GV + '/' + P2 + '/videos']: { status: 200, body: { id: 'FBV2' } },
    [G + '/IG1/media']: { status: 200, body: { id: 'BOX1' } },
  };
  calls.length = 0;
  const pub = await call('publish', owner({ id: VID('a'), caption: 'نصّ', platforms: ['instagram', 'facebook'] }));
  assert.equal(pub.status, 200); leaks(pub.body);
  const fbCall = calls.find((c) => c.url.includes('/videos')), igCall = calls.find((c) => c.url.includes('/IG1/media'));
  assert.ok(fbCall.url.includes(GV + '/' + P2 + '/videos') && !calls.some((c) => c.url.includes('/' + P1 + '/videos')), 'فيسبوك على الصفحة المختارة لا القديمة');
  assert.deepEqual([params(fbCall).get('access_token'), params(igCall).get('access_token')], [T2, T1], 'كلٌّ بتوكن صفحته');
  // المتابعة: حاوية إنستغرام تُسأل وتُنشر ويُجلب رابطها بتوكن صفحتها، وفيديو فيسبوك بتوكن صفحته
  routes = {
    [G + '/FBV2']: { status: 200, body: { status: { video_status: 'ready' }, permalink_url: '/watch/?v=1' } },
    [G + '/BOX1']: { status: 200, body: { status_code: 'FINISHED' } },
    [G + '/IG1/media_publish']: { status: 200, body: { id: 'MEDIA1' } },
    [G + '/MEDIA1']: { status: 200, body: { permalink: 'https://www.instagram.com/reel/x/' } },
  };
  calls.length = 0;
  const s = await call('status', owner({ request: pub.body.request }));
  assert.deepEqual(s.body.results.map((x) => [x.platform, x.state]).sort(), [['facebook', 'ok'], ['instagram', 'ok']]);
  const tok = (frag) => params(calls.find((c) => c.url.includes(frag))).get('access_token');
  assert.deepEqual([tok('/FBV2'), tok('/BOX1'), tok('/IG1/media_publish'), tok('/MEDIA1')], [T2, T1, T1, T1]);
  assert.ok(!con.join('\n').match(/page-(one|two)-secret/), 'لا توكن في السجلّ');
});

test('٤. الرجوع لصفحة إنستغرام نفسها: توكن واحد من جديد (لا igToken زائد)، والنشر على الصفحة الأولى', async () => {
  assert.equal((await call('meta-page', owner({ id: P1 }))).status, 200);
  assert.equal(kv.get('socdir:meta:fbpick'), P1);
  const rec = JSON.parse(require(rp('api/_lib/_emailCrypto.js')).decrypt(kv.get('socdir:meta')));
  assert.deepEqual([rec.page, rec.token, rec.ig, 'igToken' in rec], [P1, T1, 'IG1', false]);
  kv.set('socpub:file:' + VID('b'), 'https://v3.fal.media/files/om-2.mp4');
  routes = { [GV + '/' + P1 + '/videos']: { status: 200, body: { id: 'FBV1' } }, [G + '/IG1/media']: { status: 200, body: { id: 'BOX2' } } };
  calls.length = 0;
  await call('publish', owner({ id: VID('b'), caption: 'نصّ', platforms: ['instagram', 'facebook'] }));
  assert.deepEqual(calls.filter((c) => /\/videos|\/media/.test(c.url)).map((c) => params(c).get('access_token')).sort(), [T1, T1]);
});

test('٥. إعادة الربط تُبقي اختيار المالك لصفحة فيسبوك، وإنستغرام من صفحته؛ وإن سُحبت الصفحة المختارة عاد الافتراضيّ', async () => {
  await call('meta-page', owner({ id: P2 }));
  let r = await link([PAGE1, PAGE2, PAGE3]);
  assert.equal(r.headers.Location, 'https://omran-ai-builder.vercel.app/?socpub=ok');
  let a = await call('accounts', owner());
  assert.deepEqual(a.body.who, { instagram: '@omranaibuilder', facebook: 'Omran Ai Alshamsi Buildervercel' }, 'الربط من جديد لا يرجّع OM Ai');
  assert.deepEqual(a.body.fbPages.map((x) => [x.name, x.cur]), [['OM Ai', false], ['Omran Ai Alshamsi Buildervercel', true], ['Third', false]]);
  let rec = JSON.parse(require(rp('api/_lib/_emailCrypto.js')).decrypt(kv.get('socdir:meta')));
  assert.deepEqual([rec.page, rec.token, rec.ig, rec.igToken], [P2, T2, 'IG1', T1]);
  // المالك منح صفحة واحدة هذه المرّة (سحب المختارة): الافتراضيّ القديم، ولا قائمة
  r = await link([PAGE1]);
  assert.equal(r.headers.Location, 'https://omran-ai-builder.vercel.app/?socpub=ok');
  a = await call('accounts', owner());
  assert.deepEqual([a.body.who.facebook, 'fbPages' in a.body], ['OM Ai', false], 'صفحة واحدة: لا قائمة، والاسم يفتح الربط كما كان');
  rec = JSON.parse(require(rp('api/_lib/_emailCrypto.js')).decrypt(kv.get('socdir:meta')));
  assert.deepEqual([rec.page, 'igToken' in rec], [P1, false]);
  assert.deepEqual([(await call('meta-page', owner({ id: P2 }))).status, (await call('meta-page', owner({ id: P2 }))).body.error], [404, 'no_page'], 'ما سُحب لا يُختار');
  // اختيار سُحبت صفحته يُنسى: ربط لاحق يمنح الصفحتين لا يرجّعها وحده (المالك لم يخترها من جديد)
  assert.equal(kv.has('socdir:meta:fbpick'), false, 'الاختيار المسحوب مُسح');
  await link([PAGE1, PAGE2]);
  a = await call('accounts', owner());
  assert.deepEqual([a.body.who.facebook, a.body.fbPages.map((x) => [x.id, x.cur])], ['OM Ai', [[P1, true], [P2, false]]]);
});

test('٦. صفحة النشر بلا إنستغرام والربط بلا أيّ إنستغرام: فيسبوك يعمل، وإنستغرام «يحتاج ربط» كما كان', async () => {
  kv.delete('socdir:meta:fbpick');
  const r = await link([PAGE2, PAGE3]);
  assert.equal(r.headers.Location, 'https://omran-ai-builder.vercel.app/?socpub=no_ig');
  const a = await call('accounts', owner());
  assert.deepEqual([a.body.on, a.body.reauth, a.body.who.facebook], [['facebook'], ['instagram'], 'Omran Ai Alshamsi Buildervercel']);
  assert.equal((await call('meta-page', owner({ id: P3 }))).status, 200);
  const rec = JSON.parse(require(rp('api/_lib/_emailCrypto.js')).decrypt(kv.get('socdir:meta')));
  assert.deepEqual([rec.page, rec.token, rec.ig, 'igToken' in rec], [P3, T3, '', false]);
});

test('٧. ربط قديم بلا قائمة محفوظة (قبل هذه النسخة): لا قائمة في الحسابات، و«meta-page» يطلب إعادة الربط — والنشر كما كان', async () => {
  kv.delete('socdir:meta:pages'); kv.delete('socdir:meta:fbpick');
  kv.set('socdir:meta', require(rp('api/_lib/_emailCrypto.js')).encrypt(JSON.stringify({ page: P1, pageName: 'OM Ai', token: T1, ig: 'IG1', igName: 'omranaibuilder', at: 1 })));
  const a = await call('accounts', owner());
  assert.deepEqual([a.body.on, 'fbPages' in a.body], [['instagram', 'facebook'], false]);
  assert.deepEqual([(await call('meta-page', owner({ id: P2 }))).status, (await call('meta-page', owner({ id: P2 }))).body.error], [404, 'no_page']);
  kv.set('socdir:meta:pages', 'not-a-cipher'); // قائمة تالفة = لا قائمة، لا ٥٠٠
  assert.deepEqual([(await call('accounts', owner())).status, 'fbPages' in (await call('accounts', owner())).body], [200, false]);
  kv.set('socpub:file:' + VID('c'), 'https://v3.fal.media/files/om-3.mp4');
  routes = { [GV + '/' + P1 + '/videos']: { status: 200, body: { id: 'FBV9' } }, [G + '/IG1/media']: { status: 200, body: { id: 'BOX9' } } };
  calls.length = 0;
  await call('publish', owner({ id: VID('c'), caption: 'نصّ', platforms: ['instagram', 'facebook'] }));
  assert.deepEqual(calls.filter((c) => /\/videos|\/media/.test(c.url)).map((c) => params(c).get('access_token')), [T1, T1], 'سجلّ قديم بلا igToken: توكن الصفحة للاثنين');
  kv.delete('socdir:meta');
  assert.deepEqual([(await call('meta-page', owner({ id: P2 }))).status, (await call('meta-page', owner({ id: P2 }))).body.error], [409, 'reauth'], 'بلا ربط أصلًا');
});

test('٨. تبديل الصفحة وفيديو فيسبوك ما زال يُعالَج: المتابعة بتوكن صفحته هو لا الصفحة الجديدة، والمهمّة تحمل معرّف الصفحة لا توكنها', async () => {
  kv.clear();
  await link([PAGE1, PAGE2]);
  kv.set('socpub:file:' + VID('d'), 'https://v3.fal.media/files/om-4.mp4');
  routes = { [GV + '/' + P1 + '/videos']: { status: 200, body: { id: 'FBV7' } } };
  const pub = await call('publish', owner({ id: VID('d'), caption: 'نصّ', platforms: ['facebook'] }));
  assert.equal(pub.status, 200);
  const raw = [...kv.entries()].filter(([k]) => k.startsWith('socdir:req:')).map(([, v]) => v).join('\n');
  assert.ok(raw.includes('"pg":"' + P1 + '"') && !/page-(one|two)-secret/.test(raw), 'سجلّ الطلب (نصّ صريح) فيه معرّف الصفحة بلا توكن');
  assert.equal((await call('meta-page', owner({ id: P2 }))).status, 200);
  routes = { [G + '/FBV7']: (u) => (new URL(u).searchParams.get('access_token') === T1
    ? { status: 200, body: { status: { video_status: 'ready' }, permalink_url: '/watch/?v=7' } }
    : { status: 400, body: { error: { code: 100, message: 'Unsupported get request' } } }) };
  calls.length = 0;
  const s = await call('status', owner({ request: pub.body.request }));
  assert.deepEqual(s.body.results.map((x) => [x.platform, x.state]), [['facebook', 'ok']], 'لا يعلق «ينتظر» بتوكن صفحة أخرى');
  assert.deepEqual(calls.filter((c) => c.url.includes('/FBV7')).map((c) => params(c).get('access_token')), [T1]);
  leaks(s.body);
  // صفحة المهمّة سُحبت من القائمة (ربط جديد بلاها): يُسأل بالتوكن الحاليّ — لا رمي
  kv.set('socpub:file:' + VID('e'), 'https://v3.fal.media/files/om-5.mp4');
  routes = { [GV + '/' + P2 + '/videos']: { status: 200, body: { id: 'FBV8' } } };
  const pub2 = await call('publish', owner({ id: VID('e'), caption: 'نصّ', platforms: ['facebook'] }));
  await link([PAGE1]);
  routes = { [G + '/FBV8']: { status: 200, body: { status: { video_status: 'processing' } } } };
  calls.length = 0;
  const s2 = await call('status', owner({ request: pub2.body.request }));
  assert.deepEqual([s2.status, s2.body.results.map((x) => x.state), calls.filter((c) => c.url.includes('/FBV8')).map((c) => params(c).get('access_token'))], [200, ['wait'], [T1]]);
  // توكن الصفحة السابقة وحده انتهى (١٩٠) والفيديو يُعالَج: مهمّته تفشل وحدها — لا يُعلَّم الربط الحاليّ «يحتاج ربط» وتوكنه سليم
  kv.clear();
  await link([PAGE1, PAGE2]);
  kv.set('socpub:file:' + VID('f'), 'https://v3.fal.media/files/om-6.mp4');
  routes = { [GV + '/' + P1 + '/videos']: { status: 200, body: { id: 'FBV9' } } };
  const pub3 = await call('publish', owner({ id: VID('f'), caption: 'نصّ', platforms: ['facebook'] }));
  await call('meta-page', owner({ id: P2 }));
  routes = { [G + '/FBV9']: { status: 400, body: { error: { code: 190, error_subcode: 492, message: 'no role' } } } };
  const s3 = await call('status', owner({ request: pub3.body.request }));
  assert.deepEqual(s3.body.results.map((x) => [x.platform, x.state]), [['facebook', 'fail']]);
  const a3 = await call('accounts', owner());
  assert.deepEqual([a3.body.on, a3.body.reauth], [['instagram', 'facebook'], []], 'الربط الحاليّ سليم: لا «يحتاج ربط»');
});

test('٩. النصّ الجديد بالـ١٤ لغة مترجمًا لا منسوخًا، والوسوم مرفوعة، واللوحة تنادي «meta-page»', () => {
  const base = { $: () => null, document: { getElementById: () => null, querySelector: () => null }, window: {}, localStorage: { getItem: () => null } }; base.window = base;
  vm.runInNewContext(read('js/app-03-i18n-data.js'), base);
  const seen = new Set();
  for (const lg of ['ar', 'en']) { const v = base.I18N[lg].vdPubFbPages; assert.ok(v && v.length > 40, lg); seen.add(v); }
  for (const lg of ['fr', 'es', 'tr', 'ru', 'zh', 'hi', 'ur', 'bn', 'ne', 'ml', 'id', 'fil']) {
    const m = read('i18n/' + lg + '.js').match(/v-fb-page-pick[^\n]*Object\.assign\(I18N\["(\w+)"\], (\{.*\})\);/);
    assert.ok(m && m[1] === lg, lg + ' كتلة الترجمة');
    const o = JSON.parse(m[2]);
    assert.deepEqual(Object.keys(o), ['vdPubFbPages'], lg);
    assert.ok(o.vdPubFbPages.trim().length > 20 && !/\{\w+\}/.test(o.vdPubFbPages), lg);
    seen.add(o.vdPubFbPages);
  }
  assert.equal(seen.size, 14, 'أربع عشرة ترجمة مختلفة');
  for (const v of seen) assert.doesNotMatch(v, /claude|anthropic|gemini|google|\bgpt|openai/i);
  const v = read('js/video.js');
  assert.ok(v.includes("if(p==='facebook') pbFbPick(); else pbConnect(p);"), 'اسم فيسبوك يفتح الاختيار');
  assert.ok(v.includes("pbApi('meta-page',{id:pid})"));
  assert.ok(v.includes("}finally{ PB.busy=false; if(PB.fbOpen) pbPlats();"), 'أزرار الصفحات المقفلة أثناء النشر تُعاد رسمها حين ينتهي');
  assert.ok(v.includes("PB.fbPages=Array.isArray(d.fbPages)?d.fbPages:[];"));
  const tagV = Number((read('index.html').match(/\/js\/video\.js\?v=(\d+)/) || [])[1]), tagC = Number((read('index.html').match(/css\/modules\.css\?v=(\d+)/) || [])[1]);
  const tagL = Number((read('js/app-04-i18n-state.js').match(/'\.js\?v=(\d+)'/) || [])[1]);
  assert.ok(tagV >= 480 && tagC >= 704 && tagL >= 815, 'وسوم video.js وmodules.css وملفّات اللغات مرفوعة');
});
