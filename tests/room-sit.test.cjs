'use strict';
// v-rab3-sit (المالك ٢٥ ديسمبر: «لكن الفكره تعبانه» ← «سو نموذج الجلسة» ← «ابدأ بالجلسة والأسئلة»): «غرفة الربع» صارت جلسة —
//   ١) رابط الدعوة يدخّل على طول (سرّ بعد # يطابقه متصفّح صاحب الجلسة)، والكود وحده يطلب الإذن؛ ومن طُلّع يطلب من جديد.
//   ٢) كلّ من في الجلسة له مكان: صورته أو حرفه، وصورتك آخرها.
//   ٣) بلا ألعاب (المالك ٢٦ ديسمبر: «لا مااريد اي العاب تسويلي اياهم»): «أسئلة وتحدّي» أُزيلت كلّها.
// الدوالّ الحقيقيّة من room.html تجري في vm (طريقة fnSrc).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'room.html'), 'utf8');
function fnSrc(src, head) {
  const a = src.indexOf(head);
  assert.ok(a >= 0, head);
  let d = 0, i = src.indexOf('{', a);
  for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}') { d--; if (!d) break; } }
  return src.slice(a, i + 1);
}
const I18N = new Function(html.slice(html.indexOf('var I18N = {'), html.indexOf('var T = Object.assign')) + '; return I18N;')();
const T = Object.assign({}, I18N.en, I18N.ar);
const LANGS = ['ar', 'en', 'fr', 'es', 'tr', 'ru', 'zh', 'hi', 'ur', 'bn', 'ne', 'ml', 'id', 'fil'];

function el() {
  const cls = new Set();
  const e = {
    parentNode: null, children: [], srcObject: null, hidden: false, textContent: '', innerHTML: '',
    get className() { return Array.from(cls).join(' '); }, set className(v) { cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => cls.add(c)); },
    classList: { toggle(c, on) { if (on === undefined) on = !cls.has(c); if (on) cls.add(c); else cls.delete(c); return on; }, contains: (c) => cls.has(c) },
    appendChild(k) { if (k.parentNode) k.parentNode.children = k.parentNode.children.filter((x) => x !== k); k.parentNode = e; e.children.push(k); return k; },
    remove() { if (e.parentNode) e.parentNode.children = e.parentNode.children.filter((x) => x !== e); e.parentNode = null; },
    play() { return Promise.resolve(); },
  };
  return e;
}
const FNS = ['var esc = function', 'function svg(', 'var ICON = {', 'function hue(', 'function avatar(', 'function roomNames(', 'function askRow(', 'function talkBox(', 'function tile(', 'function drawVids(',
  'function otherNames(', 'function clockText(', 'function roster(', 'function inviter(', 'function sit(', 'function people(', 'function seats(', 'function guestView('];
function page(over) {
  const vids = el();
  const ctx = Object.assign({
    T, L: 'ar', MAX_LINE: 300, FACES: ['👋'], role: 'host', code: '4821', myName: 'عمران', hostName: '', asks: [], members: [], peers: new Map(), linkPass: '',
    facesOpen: false, chatOpen: false, unread: 0, callWho: '', answered: false, hang: false, callAt: 0, error: '', myId: 'host', micOn: true, deaf: false, camOn: false, camCount: 0, flipping: false, cam: null, facing: 'user',
    slots: [], gstreams: [], dv: null, tiles: new Map(),
    fmt: (s, n) => s.replace('{n}', n), cleanName: (v) => String(v || 'guest'), $: (id) => (id === 'vids' ? vids : null), document: { createElement: el }, draw() {},
  }, over || {});
  vm.runInNewContext(FNS.map((h) => fnSrc(html, h)).join('\n'), ctx);
  return Object.assign(ctx, { vids });
}
const peer = (name) => ({ name, dc: { readyState: 'open' } });
const hangout = (over) => page(Object.assign({ peers: new Map([['g1', peer('سالم')], ['g2', peer('<b>نورة</b>')]]) }, over || {}));

test('كلّ من في الجلسة له مكان: حرفه إن لم يفتح الكاميرا، وصورتك آخرها — والمكالمة كما كانت', () => {
  const p = hangout(); p.drawVids();
  assert.deepEqual(p.vids.children.map((e) => e.pid), ['g1', 'g2', 'host']); assert.equal(p.vids.className, 'vids n3');
  assert.ok(p.vids.children[1].innerHTML.includes('&lt;b&gt;نورة&lt;/b&gt;') && p.vids.children[2].innerHTML.includes('data-cam="1"'), 'مهرَّب، وزرّ الكاميرا عليّ أنا');
  Object.assign(p.peers.get('g2'), { cam: true, vstream: { id: 's' } }); p.camOn = true; p.cam = { id: 'me' }; p.drawVids();
  assert.deepEqual(p.vids.children.map((e) => e.pid), ['g1', 'g2', 'host'], 'الترتيب ثابت حين تُفتح كاميرا');
  assert.deepEqual(Array.from(p.tiles.keys()).sort(), ['g2', 'me', 'xg1']);
  p.peers.clear(); p.camOn = false; p.cam = null; p.drawVids(); assert.equal(p.vids.hidden, true, 'وحده: بطاقة الدعوة');
  const c = hangout({ callWho: 'سالم' }); c.drawVids(); assert.equal(c.vids.children.length, 0, 'المكالمة: لا أماكن فارغة');
});

test('شاشة الجلسة: اسمها وعدد من فيها و«ادعُ»؛ والضيف يعرف من صاحبها أنّها جلسة', () => {
  const h = hangout().talkBox();
  assert.ok(h.includes('<b>جلسة عمران</b><small>3 موجودين</small>') && h.includes('class="pill" data-share="1"'));
  const alone = page().talkBox(); assert.ok(alone.includes('class="card invite"'));
  assert.match(fnSrc(html, 'function admit('), /sit: sit\(\)/); assert.match(fnSrc(html, 'function fromHost('), /hang = m\.sit === true;/);
  const g = page({ role: null, linkPass: 'a'.repeat(12), hostName: '<i>' });
  assert.ok(g.guestView().includes('&lt;i&gt; يدعوك للجلسة') && g.guestView().includes(T.sitJoin) && g.guestView().includes(T.noSign));
  g.linkPass = ''; assert.ok(g.guestView().includes(T.ask) && !g.guestView().includes(T.sitJoin), 'بالكود وحده: يطلب');
});

test('رابط الدعوة: السرّ بعد # ويدخّل على طول؛ والكود وحده أو سرّ خطأ يطلب؛ والتطليع يغيّره', async () => {
  const mk = (over) => { const ctx = Object.assign({ role: 'host', code: '1234', key: 'k', pass: 'abcdef012345', linkPass: '', linkCode: '', location: { origin: 'https://x', pathname: '/room' } }, over); vm.runInNewContext(fnSrc(html, 'function link('), ctx); return ctx.link(); };
  assert.equal(mk(), 'https://x/room?c=1234#k=abcdef012345');
  assert.equal(mk({ role: 'guest', linkCode: '1234', linkPass: '00000000000f', pass: '' }), 'https://x/room?c=1234#k=00000000000f', 'الضيف يمرّر رابطه');
  assert.equal(mk({ role: 'guest', linkCode: '', pass: '' }), 'https://x/room?c=1234');
  const run = async (joins, pass) => {
    const done = [], ctx = { role: 'host', code: '1', key: 'k', pass, asks: [], peers: new Map(), RTC: {}, ice() {}, setPlan() {}, endFree() {}, loadPlan() {}, draw() {}, $: () => null, closeRoom() {}, error: '', T, quiet: 0, roomPlan: 'sub', cap: 10,
      iceFor: '1', timeUp: false, dvStop() {}, revideo() {}, admit: (id) => done.push(id), call: () => Promise.resolve({ joins }) };
    ctx.window = ctx; vm.runInNewContext(fnSrc(html, 'function capOf(') + '\n' + fnSrc(html, 'function poll('), ctx); ctx.poll(); for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); return done;
  };
  const joins = [{ id: 'a', pass: 'abcdef012345' }, { id: 'b' }, { id: 'c', pass: '000000000000' }, { id: 'd', inv: 1 }];
  assert.deepEqual(await run(joins, 'abcdef012345'), ['a', 'd']); assert.deepEqual(await run([{ id: 'b' }, { id: 'e', pass: '' }], ''), [], 'بلا سرّ لا يدخل أحد وحده');
  assert.match(html, /else if \(d\.kick\) \{ pass = nonce\(\)\.slice\(0, 12\); drop\(d\.kick, true\); \}/);
  assert.match(fnSrc(html, 'function join('), /pass: c === linkCode && linkPass \? linkPass : undefined/, 'السرّ لغرفته فقط');
  assert.match(fnSrc(html, 'function host('), /pass = nonce\(\)\.slice\(0, 12\);/);
  assert.match(html, /\+ 'lang=' \+ \(en \? 'ar' : 'en'\) \+ \(\/\^#k=/, 'تبديل اللغة لا يضيّعه');
});

test('بلا ألعاب: لا زرّ ولا ملفّ ولا رسالة ولا كلمة — وزرّ «اختر من جهاتك» يعمل (كان سطر اللعبة يخطف data-pick)', () => {
  assert.doesNotMatch(html, /quiz|data-games|data-qstop|room-quiz/i);
  assert.ok(!fs.existsSync(path.join(ROOT, 'js/room-quiz.js')));
  for (const L of LANGS) for (const k of ['games', 'whatPlay', 'quiz', 'quizSub', 'play', 'hostPlays', 'qOf', 'stopGame', 'wins', 'tie', 'again', 'done']) assert.equal(I18N[L][k], undefined, L + '.' + k);
  assert.equal((html.match(/else if \(d\.pick\)/g) || []).length, 1); assert.match(html, /else if \(d\.pick\) \{ if \(!needCC\(\)\) pickContacts\(\); \}/);
});

test('الضغطات: كلّ data-… له سطر واحد في مستمع الضغط — زرّ جديد لا يخطف زرًّا قائمًا', () => {
  const a = html.indexOf("app.addEventListener('click'"), src = html.slice(a, html.indexOf('\n  });', a));
  const keys = (src.match(/else if \(d\.(\w+)\)/g) || []);
  assert.ok(keys.length > 15, String(keys.length)); assert.equal(new Set(keys).size, keys.length, keys.filter((k, i) => keys.indexOf(k) !== i).join());
});

test('الكلمات بالـ١٤ لغة، وصورة الوجوه موجودة وموصولة', () => {
  const keys = ['sitTitle', 'sitSub', 'sitStart', 'haveCode', 'callOne', 'invites', 'sitJoin', 'noSign', 'sitOf', 'here', 'bring'];
  assert.deepEqual(Object.keys(I18N).sort(), LANGS.slice().sort());
  for (const L of LANGS) for (const k of keys) {
    const v = I18N[L][k]; assert.ok(typeof v === 'string' && v.trim() && !/[<>]/.test(v), L + '.' + k); assert.doesNotMatch(v, /claude|gemini|gpt|openai|groq|anthropic/i);
    if (['invites', 'sitOf', 'here'].includes(k)) assert.ok(v.includes('{n}'), L + '.' + k);
    if (L !== 'ar' && L !== 'ur') assert.doesNotMatch(v, /[؀-ۿ]/, L + '.' + k);
  }
  assert.ok(html.includes('url(/assets/room/faces.webp)') && fs.statSync(path.join(ROOT, 'assets/room/faces.webp')).size > 10000);
});
