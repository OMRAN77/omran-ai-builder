'use strict';
// v-rab3-sit (المالك ٢٥ ديسمبر: «لكن الفكره تعبانه» ← «سو نموذج الجلسة» ← «ابدأ بالجلسة والأسئلة»): «غرفة الربع» صارت جلسة —
//   ١) رابط الدعوة يدخّل على طول (سرّ بعد # يطابقه متصفّح صاحب الجلسة)، والكود وحده يطلب الإذن؛ ومن طُلّع يطلب من جديد.
//   ٢) كلّ من في الجلسة له مكان: صورته أو حرفه، وصورتك آخرها، والنقاط عليها وقت اللعب.
//   ٣) «أسئلة وتحدّي»: صاحب الجلسة يحكم (js/room-quiz.js يصنع الأسئلة)، والجواب لا يُرسل قبل الكشف.
// الدوالّ الحقيقيّة من room.html تجري في vm (طريقة fnSrc)، والأسئلة من الملفّ نفسه.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'room.html'), 'utf8');
const Q = require('../js/room-quiz.js');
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
const J = (v) => JSON.parse(JSON.stringify(v));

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
  'function otherNames(', 'function clockText(', 'function roster(', 'function inviter(', 'function sit(', 'function people(', 'function seats(', 'function pointsOf(', 'function quizMsg(', 'function quizSend(',
  'function quizStart(', 'function quizAsk(', 'function quizPick(', 'function quizShow(', 'function quizStop(', 'function quizLeft(', 'function pick(', 'function quizFrom(', 'function quizBox(', 'function guestView('];
function page(over) {
  const vids = el(), store = {}, out = [], up = [];
  let now = 1_000_000; const timers = [];
  const ctx = Object.assign({
    T, L: 'ar', MAX_LINE: 300, FACES: ['👋'], role: 'host', code: '4821', myName: 'عمران', hostName: '', asks: [], members: [], peers: new Map(), linkPass: '',
    facesOpen: false, chatOpen: false, unread: 0, callWho: '', answered: false, hang: false, callAt: 0, error: '', myId: 'host', micOn: true, deaf: false, camOn: false, camCount: 0, flipping: false, cam: null, facing: 'user',
    slots: [], gstreams: [], dv: null, tiles: new Map(), game: null, gamesOpen: true, quizT: 0, ROUND: 10, ASK_MS: 15000, SHOW_MS: 4000, window: { RoomQuiz: Q },
    fmt: (s, n) => s.replace('{n}', n), cleanName: (v) => String(v || 'guest'), $: (id) => (id === 'vids' ? vids : null), document: { createElement: el }, draw() {},
    toAll: (m) => out.push(J(m)), toHost: (m) => up.push(J(m)), lsGet: (k) => store[k] || null, lsSet: (k, v) => { store[k] = v; },
    Date: class extends Date { static now() { return now; } },
    setTimeout: (f, ms) => { timers.push({ f, at: now + ms }); return timers.length; }, clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].f = null; },
  }, over || {});
  vm.runInNewContext(FNS.map((h) => fnSrc(html, h)).join('\n'), ctx);
  /** Time passes; the timers that are due run in order. */
  ctx.pass_ = (ms) => { const end = now + ms; for (;;) { const t = timers.filter((x) => x.f && x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!t) break; now = Math.max(now, t.at); const f = t.f; t.f = null; f(); } now = end; };
  return Object.assign(ctx, { vids, out, up, store });
}
const peer = (name) => ({ name, dc: { readyState: 'open' } });
const hangout = (over) => page(Object.assign({ peers: new Map([['g1', peer('سالم')], ['g2', peer('<b>نورة</b>')]]) }, over || {}));

test('الأسئلة: ٣٠ سؤالًا عامًّا بكلّ لغة من الـ١٤، كلّ لغة بنصّها، والخيارات أربعة مختلفة وفيها الصحيح', () => {
  assert.equal(Q.GEN.length, 30);
  assert.deepEqual(Object.keys(Q.TEXT).sort(), LANGS.slice().sort()); assert.deepEqual(Object.keys(Q.ASK).sort(), LANGS.slice().sort());
  for (const g of Q.GEN) assert.equal(new Set(g).size, 4, g.join());
  for (const L of LANGS) {
    assert.equal(Q.TEXT[L].length, 30, L); assert.equal(new Set(Q.TEXT[L]).size, 30, L + ': بلا تكرار');
    for (const s of Q.TEXT[L].concat(Object.values(Q.ASK[L]))) {
      assert.ok(s.trim() && !/[<>]/.test(s), L); assert.doesNotMatch(s, /claude|gemini|gpt|openai|groq|anthropic/i);
      if (L !== 'ar' && L !== 'ur') assert.doesNotMatch(s, /[؀-ۿ]/, L + ': بلا عربيّ');
    }
    for (const k of ['count', 'code', 'cont']) assert.ok(Q.ASK[L][k].includes('{n}'), L + '.' + k);
  }
});

test('جولة: ١٠ أسئلة منوّعة، صحيحة الجواب (الحساب، العدّ، المفتاح، القارّة، المساحة)، ولا يتكرّر سؤال عامّ حتّى تخلص الثلاثون', () => {
  const seen = [], used = [];
  for (let r = 0; r < 300; r++) {
    const round = Q.make(10, r < 6 ? seen : []);
    assert.equal(round.length, 10); assert.ok(new Set(round.map((q) => q.k)).size >= 6);
    for (const q of round) {
      assert.equal(new Set(q.o).size, 4); assert.ok(q.ok >= 0 && q.ok < 4); assert.ok(Q.clean(q)); assert.equal('ok' in Q.clean(q), false);
      const right = q.o[q.ok];
      if (q.k === 'gen') { assert.equal(right, String(Q.GEN[Number(q.v)][0])); if (r < 6) used.push(q.v); }
      if (q.k === 'math') { const [a, b] = q.v.split(' × ').map(Number); assert.equal(right, String(a * b)); }
      if (q.k === 'count') { const [e, row] = q.v.split('|'); assert.equal(right, String(row.split(' ').filter((x) => x === e).length)); }
      if (q.k === 'code') assert.equal(String(Q.CODES[right]), q.v);
      if (q.k === 'cont') q.o.forEach((c, i) => assert.equal(Q.CONT[q.v].includes(c), i === q.ok));
      if (q.k === 'area') q.o.forEach((c, i) => assert.ok(i === q.ok || Q.AREA[right] >= Q.AREA[c] * 1.5));
    }
  }
  assert.equal(new Set(used).size, used.length, '٦ جولات × ٥ أسئلة عامّة بلا تكرار');
  assert.match(Q.text({ k: 'cont', v: '142', o: [] }, 'ar').text, /آسيا/); assert.equal(Q.label({ k: 'code', o: ['AE'] }, 0, 'en'), 'United Arab Emirates');
});

test('ما يصل من صفحة أخرى يُفحص: نوع مجهول أو قيمة طويلة أو خيارات ناقصة = لا سؤال', () => {
  const good = { k: 'gen', v: '1', o: ['3', '1', '2', '4'] };
  assert.deepEqual(Q.clean({ ...good, ok: 0, x: 1 }), good);
  for (const bad of [null, 'x', { ...good, k: 'toString' }, { ...good, k: '__proto__' }, { ...good, v: '99' }, { ...good, v: 1 }, { ...good, o: ['1'] }, { ...good, o: [1, 2, 3, 4] }, { ...good, o: ['', '1', '2', '3'] },
    { ...good, o: ['x'.repeat(13), '1', '2', '3'] }, { k: 'count', v: 'x'.repeat(121), o: good.o }, { k: 'code', v: '971', o: ['AE', 'SA', 'KW', '<b>'] }, { k: 'cont', v: 'constructor', o: ['AE', 'SA', 'KW', 'QA'] }]) assert.equal(Q.clean(bad), null, JSON.stringify(bad));
});

test('صاحب الجلسة يحكم: السؤال يُرسل بلا الجواب، وأوّل اختيار فقط يُحسب، والصحيح ١٠ والأسرع +٥، ثمّ التالي وحده', () => {
  const p = hangout(); p.quizStart();
  const ask = p.out[0];
  assert.equal(ask.ph, 'ask'); assert.equal(ask.n, 0); assert.equal(ask.of, 10); assert.equal(ask.left, 15000);
  assert.ok(!('ok' in ask) && !('picks' in ask) && !('ok' in ask.q) && !JSON.stringify(ask).includes('qs'), 'الجواب لا يُرسل');
  const ok = p.game.qs[0].ok, bad = (ok + 1) % 4;
  p.quizPick('g1', 0, ok); p.quizPick('g1', 0, bad); p.quizPick('zzz', 0, ok); p.quizPick('g2', 1, ok); p.quizPick('g2', 0, 4); p.quizPick('g2', 0, '1'); p.quizPick('g2', 0, null);
  assert.deepEqual(J(p.game.picks), { g1: ok }, 'الأوّل فقط، ومن في الجلسة، وللسؤال الحاليّ، و٠–٣');
  p.quizPick('g2', 0, bad); assert.equal(p.game.ph, 'ask', 'صاحب الجلسة لم يجب بعد');
  p.pick(ok);
  const show = p.out[p.out.length - 1];
  assert.equal(show.ph, 'show'); assert.equal(show.ok, ok); assert.deepEqual(show.picks, { g1: ok, g2: bad, host: ok }); assert.deepEqual(show.pts, { g1: 15, host: 10 }, 'الأسرع ١٥');
  p.pass_(4000); assert.equal(p.game.ph, 'ask'); assert.equal(p.game.n, 1); assert.deepEqual(J(p.game.picks), {}); assert.equal(p.game.mine, -1);
  p.pass_(15500); assert.equal(p.game.ph, 'show', 'خلص الوقت بلا أجوبة'); assert.deepEqual(J(p.game.pts), { g1: 15, host: 10 });
  p.pass_(4000 + 8 * 19500); assert.equal(p.game.ph, 'end'); assert.equal(p.out[p.out.length - 1].ph, 'end');
  assert.ok(p.quizBox().includes('<h2>سالم فاز!</h2>') && p.quizBox().includes('data-quiz="1"'), 'النتيجة وجولة ثانية');
  p.game.pts = { g1: 10, host: 10 }; assert.ok(p.quizBox().includes(T.tie));
  p.quizStop(); assert.equal(p.game, null); assert.equal(p.out[p.out.length - 1].ph, 'off');
});

test('من يطلع وسط السؤال لا يوقف اللعبة، ولا لعبة لمن بقي وحده، ولا في مكالمة', () => {
  const p = hangout(); p.quizStart();
  p.quizPick('g1', 0, 0); p.pick(1); p.peers.delete('g2'); p.quizLeft(); assert.equal(p.game.ph, 'show', 'الباقون أجابوا كلّهم');
  p.peers.clear(); p.quizLeft(); assert.equal(p.game, null);
  p.pass_(60000); assert.equal(p.game, null, 'لا مؤقّت باقٍ');
  p.quizStart(); assert.equal(p.game, null, 'وحده');
  const c = hangout({ callWho: 'سالم' }); c.quizStart(); assert.equal(c.game, null, 'مكالمة');
  const g = hangout({ role: 'guest', hang: true }); g.quizStart(); assert.equal(g.game, null, 'الضيف لا يبدأ');
  assert.match(fnSrc(html, 'function drop('), /if \(role === 'host' && game\) quizLeft\(\);/);
  assert.match(fnSrc(html, 'function admit('), /if \(game\) send\(p\.dc, quizMsg\(\)\);/, 'من يدخل متأخّرًا يرى السؤال');
  assert.match(fnSrc(html, 'function admit('), /else if \(m\.t === 'pick'\) quizPick\(id, m\.n, m\.a\)/, 'باسم صاحب القناة لا بما يقوله');
  for (const f of ['function closeRoom(', 'function left(']) assert.match(fnSrc(html, f), /game = null;/, f);
});

test('الضيف: يرسل اختياره مرّة، والمكتوب بلغته، وما يصله يُفحص ويُهرَّب', () => {
  const g = page({ role: 'guest', hang: true, code: '', myId: 'g1', hostName: 'عمران', members: [{ id: 'host', name: 'عمران' }, { id: 'g1', name: 'سالم' }, { id: 'g2', name: '<b>نورة</b>' }], gamesOpen: false, chatOpen: true });
  const q = { k: 'gen', v: '1', o: ['1', '3', '4', '2'] };
  g.quizFrom({ t: 'quiz', ph: 'ask', n: 0, of: 10, q, left: 9000, pts: {} });
  assert.equal(g.gamesOpen, true, 'اللعبة تطلع وحدها'); assert.equal(g.chatOpen, false);
  let h = g.quizBox();
  assert.ok(h.includes('كم قلب عند الأخطبوط؟') && h.includes('سؤال 1 من 10') && h.includes('animation-delay:-6000ms') && !h.includes('data-qstop'));
  g.pick(1); g.pick(2); assert.deepEqual(g.up, [{ t: 'pick', n: 0, a: 1 }]);
  h = g.quizBox(); assert.ok(h.includes('id="op1" data-pick="1" class="my" disabled'));
  g.quizFrom({ ph: 'ask', n: 0, of: 10, q, left: 5000, pts: {} }); assert.equal(g.game.mine, 1, 'اختياري باقٍ إن أُعيد السؤال');
  g.quizFrom({ ph: 'show', n: 0, of: 10, q, ok: 1, picks: { g1: 1, g2: 0, evil: 3 }, pts: { g1: 15, g2: '<x>', evil: 99 } });
  assert.deepEqual(J(g.game.pts), { g1: 15, g2: 0 }, 'من في الجلسة فقط، وأرقام فقط');
  h = g.quizBox();
  assert.ok(h.includes('class="ok" disabled><bdi>3</bdi><small>أنا</small>') && h.includes('class="bad" disabled><bdi>1</bdi><small>&lt;b&gt;نورة&lt;/b&gt;</small>'));
  g.quizFrom({ ph: 'ask', n: 1, q: { k: 'x' } }); assert.equal(g.game.n, 0, 'سؤال غير صالح يُتجاهل');
  g.quizFrom({ ph: 'off' }); assert.equal(g.game, null); assert.ok(g.quizBox().includes('عمران يبدأ اللعبة') && !g.quizBox().includes('data-quiz'));
  g.window = {}; assert.equal(g.quizBox(), '', 'ملفّ الأسئلة لم يصل: لا لعبة'); assert.ok(!g.talkBox().includes('data-games'));
});

test('كلّ من في الجلسة له مكان: حرفه إن لم يفتح الكاميرا، وصورتك آخرها، والنقاط وقت اللعب فقط — والمكالمة كما كانت', () => {
  const p = hangout(); p.drawVids();
  assert.deepEqual(p.vids.children.map((e) => e.pid), ['g1', 'g2', 'host']); assert.equal(p.vids.className, 'vids n3');
  assert.ok(p.vids.children[1].innerHTML.includes('&lt;b&gt;نورة&lt;/b&gt;') && p.vids.children[2].innerHTML.includes('data-cam="1"'), 'مهرَّب، وزرّ الكاميرا عليّ أنا');
  assert.ok(p.vids.children.every((e) => e.pt.hidden));
  Object.assign(p.peers.get('g2'), { cam: true, vstream: { id: 's' } }); p.camOn = true; p.cam = { id: 'me' }; p.drawVids();
  assert.deepEqual(p.vids.children.map((e) => e.pid), ['g1', 'g2', 'host'], 'الترتيب ثابت حين تُفتح كاميرا');
  assert.deepEqual(Array.from(p.tiles.keys()).sort(), ['g2', 'me', 'xg1']);
  p.game = { pts: { g2: 25 } }; p.drawVids();
  assert.deepEqual(p.vids.children.map((e) => [e.pt.hidden, e.pt.textContent, e.classList.contains('lead')]), [[false, '0', false], [false, '25', true], [false, '0', false]]);
  p.peers.clear(); p.game = null; p.camOn = false; p.cam = null; p.drawVids(); assert.equal(p.vids.hidden, true, 'وحده: بطاقة الدعوة');
  const c = hangout({ callWho: 'سالم' }); c.drawVids(); assert.equal(c.vids.children.length, 0, 'المكالمة: لا أماكن فارغة');
});

test('شاشة الجلسة: اسمها وعدد من فيها و«ادعُ» والألعاب؛ والضيف يعرف من صاحبها أنّها جلسة', () => {
  const h = hangout().talkBox();
  assert.ok(h.includes('<b>جلسة عمران</b><small>3 موجودين</small>') && h.includes('class="pill" data-share="1"') && h.includes('data-games="1"') && h.includes(T.whatPlay));
  assert.ok(!hangout({ gamesOpen: false }).talkBox().includes('class="jbox"'), 'زرّ الألعاب يطويها');
  const alone = page().talkBox(); assert.ok(alone.includes('class="card invite"') && !alone.includes('data-games') && !alone.includes('jbox'));
  assert.ok(!hangout({ callWho: 'سالم' }).talkBox().includes('data-games'), 'لا ألعاب في المكالمة');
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

test('الكلمات بالـ١٤ لغة، وملفّ الأسئلة والوجوه موجودان وموصولان', () => {
  const keys = ['sitTitle', 'sitSub', 'sitStart', 'haveCode', 'callOne', 'invites', 'sitJoin', 'noSign', 'sitOf', 'here', 'bring', 'games', 'whatPlay', 'quiz', 'quizSub', 'play', 'hostPlays', 'qOf', 'stopGame', 'wins', 'tie', 'again', 'done'];
  assert.deepEqual(Object.keys(I18N).sort(), LANGS.slice().sort());
  for (const L of LANGS) for (const k of keys) {
    const v = I18N[L][k]; assert.ok(typeof v === 'string' && v.trim() && !/[<>]/.test(v), L + '.' + k); assert.doesNotMatch(v, /claude|gemini|gpt|openai|groq|anthropic/i);
    if (['invites', 'sitOf', 'here', 'hostPlays', 'qOf', 'wins'].includes(k)) assert.ok(v.includes('{n}'), L + '.' + k);
    if (k === 'qOf') assert.ok(v.includes('{m}'), L); if (L !== 'ar' && L !== 'ur') assert.doesNotMatch(v, /[؀-ۿ]/, L + '.' + k);
  }
  assert.ok(html.indexOf('<script src="/js/room-quiz.js?v=') > 0 && html.indexOf('/js/room-quiz.js') < html.indexOf('var I18N = {'));
  assert.ok(html.includes('url(/assets/room/faces.webp)') && fs.statSync(path.join(ROOT, 'assets/room/faces.webp')).size > 10000);
});
