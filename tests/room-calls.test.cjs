'use strict';
// v-rab3-calls (المالك ٢٥ ديسمبر: «عطني فكره اسهل من هذي… نفس بوتم ونفس الوتساب… والكاميره ضعيفه… المستخدمون يقولون التطبيق جميل لكن معقد»):
//   ١) الدخول يُقرأ من حيث يحفظه التطبيق (الجلسة بلا «تذكّرني»، ثمّ الجهاز، ثمّ نسخة الكوكي) — كان يُقرأ من الجهاز وحده فيرى المسجّل «سجّل دخولك أوّل».
//   ٢) مكالمة صوت أو فيديو بضغطة: الصوت (والكاميرا) بعد فتح الغرفة، شاشة رنين كاملة عند المتّصَل به، ولا ردّ في دقيقة = «ما ردّ».
//   ٣) الكاميرا HD: مكالمة الاثنين 720p وحتّى 1.8 ميغابت، والغرفة الأكبر صورة أصغر لا ضبابيّة.
// الدوالّ الحقيقيّة من room.html تجري في vm (طريقة fnSrc).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'room.html'), 'utf8');
function fnSrc(src, head) {
  const a = src.indexOf(head);
  assert.ok(a >= 0, head);
  let d = 0, i = src.indexOf('{', a);
  for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}') { d--; if (!d) break; } }
  return src.slice(a, i + 1);
}
const I18N = new Function(html.slice(html.indexOf('var I18N = {'), html.indexOf('var T = Object.assign')) + '; return I18N;')();
const store = (o) => ({ getItem: (k) => (k in o ? o[k] : null) });

test('الدخول: جلسة هذا التبويب أوّلًا (بلا «تذكّرني»)، ثمّ الجهاز، ثمّ نسخة الكوكي — والتخزين المحجوب لا يكسر', () => {
  const run = (ctx) => { vm.runInNewContext(fnSrc(html, 'function authRead('), ctx); return ctx.authRead('aiapp_auth_token'); };
  assert.equal(run({ sessionStorage: store({ aiapp_auth_token: 'S' }), localStorage: store({ aiapp_auth_token: 'L' }), document: { cookie: '' } }), 'S');
  assert.equal(run({ sessionStorage: store({}), localStorage: store({ aiapp_auth_token: 'L' }), document: { cookie: '' } }), 'L');
  assert.equal(run({ sessionStorage: store({}), localStorage: store({}), document: { cookie: 'a=1; aiapp_auth_token=C%2Bx; aiapp_username=o' } }), 'C+x', 'كما يحفظه cookieSet (encodeURIComponent)');
  const blocked = { getItem() { throw new Error('SecurityError'); } };
  assert.equal(run({ sessionStorage: blocked, localStorage: blocked, document: { cookie: 'aiapp_auth_token=K' } }), 'K');
  assert.equal(run({ sessionStorage: blocked, localStorage: blocked, document: { cookie: 'aiapp_auth_token=%E0%A4%A' } }), '', 'كوكي تالف = خارج');
  assert.equal(run({}), '', 'لا شيء = خارج');
  assert.match(html, /var token = authRead\('aiapp_auth_token'\);/);
  assert.match(fnSrc(html, 'function bookUser('), /authRead\('aiapp_username'\)/, 'وجهات الحساب نفسه');
  const boot = fs.readFileSync(path.join(__dirname, '..', 'js/app-01-boot-auth.js'), 'utf8');
  assert.match(boot, /else \{ sessionStorage\.setItem\(key, value\); localStorage\.removeItem\(key\);/, 'التطبيق يحفظ في الجلسة بلا «تذكّرني» — سبب العطل');
});

function caller(over) {
  const sent = [], media = [], timers = [];
  const ctx = Object.assign({
    role: null, code: '', key: '', token: 'tok', error: '', callWho: '', callAt: 0, ringT: 0, peers: new Map(), book: null,
    contacts: [{ phone: '+971500000009', name: 'سالم', onApp: true }],
    T: { calling: 'Calling {n}…', pushOff: '{n} off', offline: 'offline', noReply: '{n} did not answer.' }, WHY: {},
    say: () => {}, draw: () => {}, fmt: (s, n) => s.replace('{n}', n), bookEntry: () => null, saveBook: () => {},
    media: (v) => media.push(v), closeRoom: () => { ctx.closed = (ctx.closed || 0) + 1; ctx.role = null; },
    host: () => { ctx.role = ctx.openOk === false ? null : 'host'; ctx.code = '1234'; ctx.key = 'k'; return Promise.resolve(); },
    call: (b) => { sent.push(JSON.parse(JSON.stringify(b))); return Promise.resolve({ ok: true, pushed: true }); },
    setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearTimeout: () => {},
  }, over || {});
  vm.runInNewContext(fnSrc(html, 'function ring('), ctx);
  return { ctx, sent, media, timers };
}
const tick = () => new Promise((r) => setImmediate(r));

test('اتصال فيديو بضغطة: تُفتح الغرفة، ثمّ الصوت والكاميرا، ويُرسل video:1؛ والشاشة تقول من يرن', async () => {
  const c = caller();
  c.ctx.ring('+971500000009', '', true); await tick();
  assert.equal(c.ctx.callWho, 'سالم');
  assert.deepEqual(c.media, [true], 'الكاميرا مع الصوت');
  assert.deepEqual(c.sent[0], { op: 'ring', token: 'tok', code: '1234', key: 'k', video: 1, phone: '+971500000009' });
  const v = caller(); v.ctx.ring('+971500000009', '', false); await tick();
  assert.deepEqual(v.media, [false]); assert.equal(v.sent[0].video, 0);
  const bad = caller({ openOk: false }); bad.ctx.ring('+971500000009', '', true); await tick();
  assert.deepEqual(bad.media, [], 'غرفة ما انفتحت: لا مايك ولا كاميرا'); assert.equal(bad.ctx.callWho, '');
  const more = caller({ role: 'host', code: '1234', key: 'k', callWho: 'نورة', callAt: 5 }); more.ctx.ring('+971500000009', '', true); await tick();
  assert.deepEqual(more.media, [], 'إضافة أحد لمكالمة قائمة لا تمسّ المايك'); assert.equal(more.ctx.callWho, 'نورة');
});

test('ما ردّ في دقيقة: المكالمة تُسكَّر ويقول «سالم ما ردّ» — ولا تُسكَّر إن ردّ', async () => {
  const c = caller(); c.ctx.ring('+971500000009', '', false); await tick();
  const [f, ms] = c.timers[0];
  assert.equal(ms, 60000, 'الخادم ينسى الرنين بعد دقيقة');
  f(); assert.equal(c.ctx.closed, 1); assert.equal(c.ctx.error, 'سالم did not answer.');
  const d = caller(); d.ctx.ring('+971500000009', '', false); await tick();
  d.ctx.callAt = Date.now(); d.timers[0][0]();
  assert.equal(d.ctx.closed, undefined);
});

test('الطرف الآخر: شاشة الرنين كاملة (فيديو أو صوت)، والردّ يفتح ما يناسب، والرفض يقفلها — وما بدأه ردّ لم يكتمل ينطفي', () => {
  const T = Object.assign({}, I18N.en, I18N.ar);
  const ctx = { T, ringIn: { code: '4821', from: '<b>نورة', video: true } };
  vm.runInNewContext(['var esc = function', 'function svg(', 'var ICON = {', 'function hue(', 'function avatar(', 'function ringView('].map((h) => fnSrc(html, h)).join('\n'), ctx);
  let h = ctx.ringView();
  assert.ok(h.includes('<b>&lt;b&gt;نورة</b><small>' + T.videoCall + '…</small>'));
  assert.ok(h.indexOf('data-decline="1"') < h.indexOf('data-answer="1"'), 'ارفض ثمّ ردّ');
  assert.ok(h.includes('class="rb on" data-answer="1" aria-label="' + T.answer + '">' + ctx.ICON.cam));
  ctx.ringIn = { code: '4821', from: 'نورة' }; h = ctx.ringView();
  assert.ok(h.includes(T.voiceCall + '…') && h.includes(ctx.ICON.phone));
  ctx.ringIn = null; assert.equal(ctx.ringView(), '');
  assert.equal(T.decline, 'ارفض');
  assert.match(html, /<div class="ringScreen" id="ringScreen" role="dialog" hidden><\/div>\n<\/main>/, 'داخل #app: أزرارها تصل');
  assert.match(fnSrc(html, 'function answer('), /media\(!!ringIn\.video\); ringIn = null;/);
  assert.match(fnSrc(html, 'function pollRings('), /if \(rg && !ringIn\) buzz\(\);/, 'يهتزّ مرّة لكلّ مكالمة');
  assert.match(fnSrc(html, 'function join('), /if \(micOn\) setMic\(false\); if \(camOn\) setCam\(false\);/);
  assert.match(html, /if \(ringLink && token\) setTimeout\(function \(\) \{ if \(!role && !busy\) \{ answered = true; media\(ringVid\); join/, 'من الإشعار: الردّ بالكاميرا لمكالمة الفيديو');
});

test('إنهاء المكالمة: صاحبها يسكّر = «end» للآخر (لا «انقطع الاتصال»)، ومكالمة الاثنين تنتهي حين يطلع الآخر — والغرفة الجماعيّة تبقى', () => {
  assert.match(fnSrc(html, 'function closeRoom('), /drop\(id, 'end'\)/);
  assert.match(fnSrc(html, 'function drop('), /send\(p\.dc, \{ t: kicked === 'end' \? 'end' : 'kick' \}\)/);
  assert.match(fnSrc(html, 'function drop('), /if \(role === 'host' && callWho && callAt && !peers\.size\) setTimeout\(function \(\) \{ if \(role === 'host' && !peers\.size\) closeRoom\(\); \}, 0\);/);
  assert.match(fnSrc(html, 'function fromHost('), /else if \(m\.t === 'end'\) left\(''\);/);
  for (const f of ['function closeRoom(', 'function left(']) assert.match(fnSrc(html, f), /callWho = ''; callAt = 0; chatOpen = false; unread = 0;/, f);
});

test('بعد مكالمة رددت عليها: ترجع للمكالمات لا لصفحة «اطلب الدخول» — ومن دخل برابط غرفة يبقى له رابطه', () => {
  const urls = [], ctx = { answered: true, linkCode: '4821', q: 'ar', location: { pathname: '/room' }, history: { replaceState: (a, b, u) => urls.push(u) } };
  vm.runInNewContext(fnSrc(html, 'function callOver('), ctx);
  ctx.callOver(); assert.equal(ctx.linkCode, ''); assert.equal(ctx.answered, false); assert.deepEqual(urls, ['/room?lang=ar'], 'تحديث الصفحة لا يعيد الردّ');
  ctx.linkCode = '1111'; ctx.callOver(); assert.equal(ctx.linkCode, '1111'); assert.equal(urls.length, 1);
  assert.match(fnSrc(html, 'function answer('), /answered = true;/);
  assert.match(html, /\{ answered = true; media\(ringVid\);/, 'والردّ من الإشعار');
  assert.match(fnSrc(html, 'function left('), /callOver\(\);/);
  assert.match(fnSrc(html, 'function join('), /error = text; callOver\(\);/);
});

test('HD: الكاميرا 1280×720 بـ30 إطارًا، ومكالمة الاثنين 1.8 ميغابت بلا تصغير — وكلّما كبرت الغرفة صورة أصغر بسرعة أقلّ', () => {
  const ctx = {};
  vm.runInNewContext(fnSrc(html, 'function camWant(') + '\n' + fnSrc(html, 'function capRate('), ctx);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.camWant({ facingMode: 'user' }))), { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 }, facingMode: 'user' });
  const sender = () => { const s = { prm: { encodings: [{}] }, sets: 0, getParameters: () => JSON.parse(JSON.stringify(s.prm)), setParameters: (p) => { s.prm = p; s.sets++; return Promise.resolve(); } }; return s; };
  const at = (n) => { const s = sender(); ctx.capRate(s, n); return [s.prm.encodings[0].maxBitrate, s.prm.encodings[0].scaleResolutionDownBy]; };
  assert.deepEqual([1, 2, 3, 4, 6, 7, 9].map(at), [[1800000, 1], [600000, 1.5], [600000, 1.5], [250000, 2], [250000, 2], [150000, 3], [150000, 3]]);
  const s = sender(); ctx.capRate(s, 1); ctx.capRate(s, 1); assert.equal(s.sets, 1, 'نفس الحدّ: لا تُعاد');
  ctx.capRate(s, 5); assert.equal(s.sets, 2);
  const g = { members: [] }; vm.runInNewContext(fnSrc(html, 'function guestsNow('), g);
  assert.equal(g.guestsNow(), 1); g.members = [1, 2]; assert.equal(g.guestsNow(), 1); g.members = [1, 2, 3, 4, 5]; assert.equal(g.guestsNow(), 4);
  assert.match(fnSrc(html, 'function fromHost('), /if \(gv\[0\]\) capRate\(gv\[0\]\.sender, guestsNow\(\)\);/, 'الضيف يعرف حجم الغرفة من قائمة صاحبها');
});

test('الكلمات الجديدة باللغات الـ١٤، بلا اسم مزوّد', () => {
  const keys = ['calls', 'voiceCall', 'videoCall', 'groupCall', 'notOnAppTitle', 'noFriends', 'ringing', 'chatBtn', 'signTitle', 'signBtn', 'byCode', 'noReply'];
  assert.equal(Object.keys(I18N).length, 14);
  for (const L of Object.keys(I18N)) for (const k of keys) {
    assert.equal(typeof I18N[L][k], 'string', L + '.' + k); assert.ok(I18N[L][k].length > 1, L + '.' + k);
    assert.doesNotMatch(I18N[L][k], /claude|gemini|gpt|openai|groq|anthropic/i);
  }
  for (const L of Object.keys(I18N)) assert.ok(I18N[L].noReply.includes('{n}'), L);
  assert.equal(I18N.ar.calls, 'المكالمات'); assert.equal(I18N.ar.ringing, 'يرن…');
});
