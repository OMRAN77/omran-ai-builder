'use strict';
// v-rab3-whatsapp (المالك ١٨ ديسمبر: «اريد الصفحه مرتبة نفس الوتساب… تكبر الفيديو يكون مايكون صغير»):
//   ١) لوحتان على الحاسوب كواتساب ويب: القائمة (الربع، الجهات، من في الغرفة) في جهة، ومحادثة الغرفة في الأخرى؛ وعلى الجوّال شاشتان.
//   ٢) الغرفة كمحادثة واتساب: شريط فيه من معك والكود والأزرار، ثمّ الصور، ثمّ المحادثة، ثمّ سطر الكتابة ثابت تحت.
//   ٤) v-rab3-one-page («انته سويت صفحتين الي اريده صفحه ١ فقط… الوجوه ورا +… الغرفة تنفتح فورًا»): صفحة واحدة في كلّ شاشة كالجوّال،
//      والوجوه خلف زرّ + جنب سطر الكتابة، وزرّ الغرفة في التطبيق يفتح غرفة على طول.
//   ٣) الفيديو كبير: شبكة تملأ معظم لوحة الغرفة، صورتك آخرها، والأولى أعرض حين يترك العدد فراغًا؛ والكاميرا 640×480 لا 320×240.
// الدوالّ الحقيقيّة من room.html تجري في vm (طريقة fnSrc في tests/room-flip.test.cjs).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'room.html'), 'utf8');
const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
function fnSrc(src, head) {
  const a = src.indexOf(head);
  assert.ok(a >= 0, head);
  let d = 0, i = src.indexOf('{', a);
  for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}') { d--; if (!d) break; } }
  return src.slice(a, i + 1);
}
const I18N = new Function(html.slice(html.indexOf('var I18N = {'), html.indexOf('var T = Object.assign')) + '; return I18N;')();
const T = Object.assign({}, I18N.en, I18N.ar);
const FNS = ['var esc = function', 'function svg(', 'var ICON = {', 'function hue(', 'function avatar(', 'function roomNames(', 'function askRow(', 'function talkBox(',
  'function tile(', 'function drawVids('];

function el() {
  const cls = new Set();
  const e = {
    parentNode: null, kids: [], srcObject: null, hidden: true,
    get className() { return Array.from(cls).join(' '); }, set className(v) { cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => cls.add(c)); },
    classList: { toggle(c, on) { if (on === undefined) on = !cls.has(c); if (on) cls.add(c); else cls.delete(c); return on; }, contains: (c) => cls.has(c) },
    appendChild(k) { if (k.parentNode) k.parentNode.kids = k.parentNode.kids.filter((x) => x !== k); k.parentNode = e; e.kids.push(k); return k; },
    remove() { if (e.parentNode) e.parentNode.kids = e.parentNode.kids.filter((x) => x !== e); e.parentNode = null; },
    play() { return Promise.resolve(); },
  };
  return e;
}
function page(over) {
  const vids = el();
  const open = { readyState: 'open' };
  const ctx = Object.assign({
    T, MAX_LINE: 300, FACES: ['👋', '😂'], role: 'host', code: '4821', myName: 'عمران', hostName: '', asks: [], members: [],
    peers: new Map([['g1', { name: 'سالم', dc: open }], ['g2', { name: '<b>نورة</b>', dc: open }], ['g3', { name: 'يتّصل', dc: { readyState: 'connecting' } }]]),
    facesOpen: false, micOn: false, deaf: false, camOn: false, camCount: 0, flipping: false, cam: null, facing: 'user', slots: [], gstreams: [], dv: null, tiles: new Map(),
    fmt: (s, n) => s.replace('{n}', n), cleanName: (v) => String(v || 'guest'), $: (id) => (id === 'vids' ? vids : null), document: { createElement: el },
  }, over || {});
  vm.runInNewContext(FNS.map((h) => fnSrc(html, h)).join('\n'), ctx);
  ctx.vids = vids;
  return ctx;
}

test('الصفحة لوحتان: القائمة (#view) في #listPane، والغرفة (#vids و#chat) في #stage — والضغط على الصفحة كلّها', () => {
  const body = html.slice(html.indexOf('<main id="app">'), html.indexOf('</main>'));
  assert.ok(body.indexOf('id="listPane"') < body.indexOf('id="view"') && body.indexOf('id="view"') < body.indexOf('id="stage"'));
  assert.ok(body.indexOf('id="stage"') < body.indexOf('id="vids"') && body.indexOf('id="vids"') < body.indexOf('id="chat"'));
  for (const ev of ['change', 'click', 'input', 'submit']) {
    assert.ok(html.includes("app.addEventListener('" + ev + "'"), ev + ': المحادثة لم تعد داخل #view');
    assert.ok(!html.includes("view.addEventListener('" + ev + "'"), ev);
  }
  const d = fnSrc(html, 'function draw(');
  assert.match(d, /view\.innerHTML = h; chat\.innerHTML = inRoom \? talkBox\(\) : '';/);
  assert.ok(!/h \+= talkBox\(\)/.test(d), 'المحادثة لا تُرسم في القائمة');
  assert.match(d, /app\.querySelectorAll\('#view input\[id\], #chat input\[id\]'\)/, 'ما يُكتب في المحادثة يبقى بعد إعادة الرسم');
  assert.match(d, /root\.classList\.toggle\('inroom', inRoom\); root\.classList\.toggle\('info', infoOpen\);/);
  assert.match(html, /else if \(d\.info\) \{ infoOpen = d\.info === '1' && !infoOpen; draw\(\); \}/);
});

test('شريط الغرفة: من معك (مهرَّبة، المتّصل فقط)، الكود، المايك والصوت والكاميرا وإنهاء — والمالك يسكّر والضيف يطلع', () => {
  const p = page();
  const h = p.talkBox();
  assert.ok(h.startsWith('<header class="rbar"><button type="button" class="who" data-info="1"'));
  assert.match(h, /<small>عمران · سالم · &lt;b&gt;نورة&lt;\/b&gt;<\/small>/);
  assert.ok(!h.includes('يتّصل'), 'من لم يتّصل بعد لا يُعدّ');
  assert.match(h, /<span class="chip" dir="ltr">4821<\/span>/);
  for (const k of ['data-mic="1"', 'data-deaf="1"', 'data-cam="1"', 'data-close="1"', 'aria-label="' + T.closeRoom + '"']) assert.ok(h.includes(k), k);
  assert.ok(!h.includes('data-leave') && !h.includes('data-flip'));
  assert.ok(h.includes('<div class="log" id="log"></div>') && h.includes('<form class="say" id="say">') && h.includes('<input id="line"'));
  assert.ok(!h.includes('invite'), 'معه ربعه: لا بطاقة إرسال الكود');
  const alone = page({ peers: new Map() }).talkBox();
  assert.ok(alone.includes('class="card invite"') && alone.includes('<div class="code">4821</div>') && alone.includes('data-wa="1"'), 'لا أحد بعد: الكود للإرسال فوق المحادثة (الجوّال)');
  p.micOn = true; p.camOn = true; p.camCount = 2;
  const on = p.talkBox();
  assert.match(on, /class="ib on" data-mic="0"/); assert.match(on, /class="ib on" data-cam="0"/); assert.ok(on.includes('data-flip="1"'));
  const g = page({ role: 'guest', code: '', hostName: 'سالم', peers: new Map(), members: [{ id: 'host', name: 'سالم' }, { id: 'g1', name: 'أنا' }] }).talkBox();
  assert.ok(g.includes('data-leave="1"') && !g.includes('data-close') && !g.includes('class="chip"') && !g.includes('invite'));
  assert.ok(g.includes('<b>' + T.hostIs.replace('{n}', 'سالم') + '</b>'));
});

test('من يطرق الباب: فوق المحادثة بالقالب نفسه (الجوّال)، ولا بطاقة إرسال الكود حينها', () => {
  const h = page({ asks: [{ id: 'a1', name: 'خالد' }], peers: new Map() }).talkBox();
  assert.ok(h.includes('<ul class="asks"><li class="ask"><span>خالد</span>') && h.includes('data-admit="a1"') && h.includes('data-deny="a1"'));
  assert.ok(!h.includes('invite'));
  assert.doesNotMatch(css, /min-width: 769px/, 'صفحة واحدة: الطارق والكود فوق المحادثة في الحاسوب أيضًا');
});

test('الحرف الدائريّ: أوّل حرف مهرَّب، ولون ثابت للاسم نفسه', () => {
  const p = page();
  assert.match(p.avatar('سالم'), /^<i class="av" style="--h:\d+" aria-hidden="true">س<\/i>$/);
  assert.equal(p.avatar('<x>'), '<i class="av" style="--h:' + p.hue('<x>') + '" aria-hidden="true">&lt;</i>');
  assert.equal(p.hue('نورة'), p.hue('نورة'));
  assert.ok(p.hue('a') >= 0 && p.hue('a') < 360);
  assert.equal(p.avatar(''), '<i class="av" style="--h:' + p.hue('') + '" aria-hidden="true">?</i>');
});

test('الفيديو: الآخرون أوّلًا وصورتك آخرها، وصنف العدد يختار الأعمدة', () => {
  const p = page({ camOn: true, cam: { id: 'me' } });
  p.drawVids();
  assert.equal(p.vids.className, 'vids n1'); assert.equal(p.vids.hidden, false);
  p.peers.get('g1').cam = true; p.peers.get('g1').vstream = { id: 's1' };
  p.peers.get('g2').cam = true; p.peers.get('g2').vstream = { id: 's2' };
  p.drawVids();
  assert.equal(p.vids.className, 'vids n3');
  assert.equal(p.vids.kids[p.vids.kids.length - 1], p.tiles.get('me').el, 'صورتك آخرها');
  assert.equal(p.vids.kids[0], p.tiles.get('g1').el);
  const meEl = p.tiles.get('me').el;
  p.drawVids();
  assert.equal(p.tiles.get('me').el, meEl, 'لا يُعاد بناء الصورة');
  p.camOn = false; p.cam = null; p.drawVids();
  assert.equal(p.vids.className, 'vids n2');
  p.peers.get('g1').cam = false; p.peers.get('g2').cam = false; p.drawVids();
  assert.equal(p.vids.hidden, true);
});

test('الفيديو كبير: يأخذ ثلاثة أرباع لوحة الغرفة والمحادثة الربع، والشبكة بلا نسبة 4:3 صغيرة، والكاميرا 640×480', () => {
  assert.match(css, /\n\.vids \{ flex: 3 1 0; min-height: 0; display: grid; grid-template-columns: repeat\(var\(--c, 1\), minmax\(0, 1fr\)\); grid-auto-rows: minmax\(0, 1fr\);/);
  assert.match(css, /#stage \.log \{ order: 3; flex: 1 1 0; min-height: 110px; \}/);
  assert.doesNotMatch(css, /aspect-ratio: 4 \/ 3/);
  assert.doesNotMatch(css, /minmax\(140px, 1fr\)/);
  assert.doesNotMatch(css, /max-height: 40vh/);
  assert.match(css, /\.vids\.n2, \.vids\.n3, \.vids\.n4 \{ --c: 2; \}/);
  assert.match(css, /\.vids\.n10 \{ --c: 4; --s: 3; \}/);
  assert.match(fnSrc(html, 'function camWant('), /width: \{ ideal: 640 \}, height: \{ ideal: 480 \}/);
  assert.match(fnSrc(html, 'function afterCam('), /capRate\(gv\[0\]\.sender, 1\);/, 'صورة الضيف الأكبر تحت الحدّ نفسه');
});

test('صفحة واحدة في كلّ شاشة: القائمة عمودًا، أو الغرفة كاملة — اسم الغرفة يفتح من فيها وسهم يرجع، ولا لوحة فارغة', () => {
  for (const r of ['#stage { flex: 1 1 100%; position: relative; display: none; }', '\nhtml.inroom #listPane { display: none; }', '\nhtml.inroom #stage { display: flex; }',
    '\nhtml.inroom.info #listPane { display: flex; }', '\nhtml.inroom.info #stage { display: none; }', '\nhtml.inroom.info #infoBack { display: inline-grid; }']) assert.ok(css.includes(r), r + ' (خارج أيّ @media)');
  assert.match(css, /#listPane \{ flex: 1 1 100%; background: var\(--bg\); \}/);
  assert.doesNotMatch(css, /400px|350px/, 'لا قائمة جانبيّة');
  assert.ok(!html.includes('id="hello"') && !html.includes('helloT'), 'لا لوحة فارغة');
  assert.ok(css.includes('html.inroom .scroll > .sub { display: none; }'), 'في الغرفة: سطر «افتح غرفة» لا يظهر فوق من فيها');
  assert.match(css, /padding: 14px max\(14px, calc\(\(100% - 680px\) \/ 2\)\)/, 'عمود القائمة بعرض جوّال في وسط الحاسوب');
  assert.match(html, /<button type="button" class="ib soft" id="infoBack" data-info="0"><\/button>/);
  assert.match(css, /main#app \{ display: flex; height: 100vh; height: 100dvh; overflow: hidden; \}/);
});

test('الوجوه خلف +: مخفيّة حتّى يُضغط، والزرّ يقول حاله، والكلمة باللغات الـ١٤', () => {
  const p = page();
  let h = p.talkBox();
  assert.ok(!h.includes('class="faces"') && !h.includes('data-face='), 'مطويّة');
  assert.match(h, /<form class="say" id="say"><button type="button" class="ib soft plus" data-faces="1" aria-expanded="false" aria-label="الوجوه"/);
  p.facesOpen = true; h = p.talkBox();
  assert.ok(h.includes('<div class="faces"><button type="button" data-face="👋">👋</button>') && h.includes('aria-expanded="true"'));
  assert.match(html, /else if \(d\.faces\) \{ facesOpen = !facesOpen; draw\(\); \}/);
  assert.match(fnSrc(html, 'function draw('), /if \(!inRoom\) \{ infoOpen = false; facesOpen = false; \}/);
  for (const L of Object.keys(I18N)) assert.ok(typeof I18N[L].faces === 'string' && I18N[L].faces.length, L);
  assert.equal(Object.keys(I18N).length, 14);
});

test('زرّ «غرفة الربع» في التطبيق يفتح غرفة على طول — إلّا بلا حساب، أو برابط غرفة، أو بعد التسجيل', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js/app-10-features.js'), 'utf8');
  assert.match(app, /btnTalkRoom\.onclick = \(\) => \{ window\.location\.href = '\/room\?go=1'; \};/);
  assert.match(html, /var goNow = \/\[\?&\]go=1\/\.test\(search\);/);
  assert.match(html, /if \(goNow && token && !linkCode && !welcome\) host\(\);/);
});

test('المحادثة كواتساب: فقاعاتهم يسار وفقاعاتي يمين بذهب التطبيق، وسطر الخصوصيّة أوّلها، ولا نصّ واجهة جديد', () => {
  assert.match(css, /html\[dir="rtl"\] \.log \{ --them: flex-end; --mine: flex-start; \}/);
  assert.match(css, /--bubble-me: #3a3016;/);
  assert.match(fnSrc(html, 'function drawLog('), /lock\.className = 'sys lock'; lock\.textContent = '🔒 ' \+ T\.privacy;/);
  const t = fnSrc(html, 'function talkBox(');
  for (const k of (t.match(/T\.(\w+)/g) || []).map((x) => x.slice(2))) for (const L of Object.keys(I18N)) assert.equal(typeof I18N[L][k], 'string', L + '.' + k);
});
