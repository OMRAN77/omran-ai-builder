// tests/late-2.test.cjs — v-late-2: أربعة أجزاء أخرى إلى app.late.js (بيانات الاستوديو، بطاقة انتظار التوليد، بطاقة المكالمة،
// ملفّات Excel/PowerPoint) — ٤٤٠ ك.ب أقلّ في الحزمة الأساسيّة. يحرس الجسور الثلاثة التي جعلت النقل آمنًا:
// ١) omranRenderCards يحجز مكان بطاقتي المكالمة والملفّ قبل الجاهزيّة ويستبدلهما عند om:late-ready؛
// ٢) الإرسال (Enter/مها — المفاتيح لا يمسكها app-98-late) ينتظر الجاهزيّة بعد قفل الدور وقبل أيّ انتظار آخر؛
// ٣) الاستوديو يتبنّى __STUDIO_MORE عند om:late-ready ولا يقرؤه عند الإقلاع.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const core = require('../api/_lib/bundle-core.js');

test('١ الأجزاء الأربعة في LATE_PARTS، والحزمة الأساسيّة خالية منها', () => {
  for (const p of ['app-12-studio-more.js', 'app-34-gen-wait.js', 'app-42-call-agent.js', 'app-44-office.js']) {
    assert.ok(core.LATE_PARTS.includes(p), p);
  }
  const bundle = read('js/app.bundle.js'), late = read('js/app.late.js');
  assert.ok(!bundle.includes('window.__STUDIO_MORE = {'), 'بيانات الاستوديو خرجت من الأساسيّ');
  assert.ok(late.includes('window.__STUDIO_MORE = {'));
  assert.ok(!bundle.includes('window.omranOfficeCard = function') && !/window\.omranOfficeCard\s*=(?!=)/.test(bundle));
  assert.ok(/window\.omranCallCard\s*=/.test(late) && /window\.omranOfficeCard\s*=/.test(late));
});

/* بيئة DOM صغيرة تكفي app-37-cards: عقد بأبناء وisConnected وreplaceWith، ومستمعو window حقيقيّون */
function domEnv() {
  const listeners = {};
  function el(tag) {
    const n = { tagName: tag, childNodes: [], style: {}, className: '', parent: null, attrs: {},
      appendChild(c) { c.parent = n; n.childNodes.push(c); return c; },
      setAttribute(k, v) { n.attrs[k] = v; },
      replaceWith(x) { const i = n.parent.childNodes.indexOf(n); n.parent.childNodes[i] = x; x.parent = n.parent; n.parent = null; },
      get isConnected() { let p = n; while (p.parent) p = p.parent; return p === body; },
    };
    return n;
  }
  const body = el('body');
  const win = {
    addEventListener(t, fn, o) { (listeners[t] = listeners[t] || []).push({ fn, once: o && o.once }); },
    dispatch(t) { const l = listeners[t] || []; listeners[t] = l.filter((x) => !x.once); l.forEach((x) => x.fn({ type: t })); },
    count(t) { return (listeners[t] || []).length; },
  };
  const document = { createElement: el, getElementById: () => null, head: el('head'), body };
  const ctx = { window: win, document, __swallow: (e) => { throw e; } };
  vm.createContext(ctx);
  vm.runInContext(read('js/app-37-cards.js'), ctx);
  return { win, body, ctx };
}

test('٢ بطاقة المكالمة/الملفّ قبل الجاهزيّة: مكان محجوز يُستبدل بالبطاقة الحقيقيّة عند om:late-ready', () => {
  const { win, body } = domEnv();
  win.__omLateReady = false;
  const cards = { kind: 'office', office: { name: 'حضور.xlsx' } };
  const ph = win.omranRenderCards(cards);
  assert.match(ph.className, /omCardsLate/);
  body.appendChild(ph);
  assert.match(win.omranRenderCards({ kind: 'song', song: { id: 'x' } }).className, /omCardsLate/); // v-song
  const detached = win.omranRenderCards({ kind: 'call', call: {} }); // رسم أُلغي قبل الجاهزيّة (renderAll ثانٍ)
  /* اكتمال app.late.js: الدالّتان صارتا موجودتين */
  win.omranOfficeCard = (o) => ({ tagName: 'office', o, childNodes: [], parent: null });
  win.omranCallCard = () => { throw new Error('لا يُرسم مكان غير متّصل'); };
  win.__omLateReady = true;
  win.dispatch('om:late-ready');
  assert.equal(body.childNodes.length, 1);
  assert.equal(body.childNodes[0].tagName, 'office');
  assert.equal(body.childNodes[0].o.name, 'حضور.xlsx');
  assert.equal(detached.parent, null);
  assert.equal(win.count('om:late-ready'), 0, 'المستمع مرّة واحدة');
});

test('٣ بعد الجاهزيّة (أو بلا محمِّل): البطاقة تُرسم مباشرة، وأنواع البطاقات الأخرى لا تُحجز', () => {
  const { win } = domEnv();
  win.omranOfficeCard = () => ({ tagName: 'office' });
  win.__omLateReady = true;
  assert.equal(win.omranRenderCards({ kind: 'office', office: {} }).tagName, 'office');
  win.__omLateReady = false;
  const g = win.omranRenderCards({ kind: 'listing', items: [] });
  assert.doesNotMatch(g.className, /omCardsLate/);
  assert.equal(win.count('om:late-ready'), 0);
});

test('٤ sendPrompt ينتظر om:late-ready بعد قفل الدور وقبل أيّ await آخر، بسقف ١٥ ث', () => {
  const src = read('js/app-09-attach.js');
  const i = src.indexOf('async function sendPrompt(){');
  assert.ok(i > 0);
  const body = src.slice(i, i + 4000);
  const lock = body.indexOf('__omranSendPending[__spk] = __spt;');
  const wait = body.indexOf("if(window.__omLateReady === false){ await new Promise((r) => { window.addEventListener('om:late-ready', r, { once: true }); setTimeout(r, 15000); }); }");
  const firstAwait = body.indexOf('await ');
  assert.ok(lock > 0 && wait > lock, 'الانتظار بعد القفل (ضغطتا Enter = دور واحد)');
  assert.equal(firstAwait, body.indexOf('await new Promise'), 'لا await قبله');
  assert.ok(wait < firstAwait + 60);
});

test('٥ sendPrompt فعليًّا: ينتظر الحدث، ونداء ثانٍ أثناء الانتظار لا يبدأ دورًا ثانيًا', async () => {
  const src = read('js/app-09-attach.js');
  const i = src.indexOf('async function sendPrompt(){');
  const lockAt = src.indexOf('__omranSendPending[__spk] = __spt;', i);
  const waitEnd = src.indexOf('\n', src.indexOf('if(window.__omLateReady === false)', lockAt));
  const head = src.slice(i, waitEnd) + '\n  started.push(Date.now());\n}';
  const listeners = [];
  const ctx = { started: [], state: { currentId: 'c1' }, __omranSendPending: {}, setTimeout: () => 0,
    window: { __omLateReady: false, addEventListener: (t, fn) => { if (t === 'om:late-ready') listeners.push(fn); } } };
  vm.createContext(ctx);
  vm.runInContext(head + '\nthis.sendPrompt = sendPrompt;', ctx);
  const a = ctx.sendPrompt(), b = ctx.sendPrompt();
  await b;
  await new Promise((r) => setImmediate(r));
  assert.equal(ctx.started.length, 0, 'لم يبدأ قبل الجاهزيّة');
  assert.equal(listeners.length, 1, 'النداء الثاني ردّه القفل');
  listeners[0]();
  await a;
  assert.equal(ctx.started.length, 1);
});

test('٦ الاستوديو: __STUDIO_MORE يُتبنّى في مستمع om:late-ready ويحقن التبويبات، ولا يُقرأ عند الإقلاع', () => {
  const src = read('js/app-13-stocks-init.js');
  const reads = src.split('\n').filter((l) => l.includes('window.__STUDIO_MORE'));
  assert.equal(reads.length, 1);
  assert.match(reads[0], /const m = window\.__STUDIO_MORE;/);
  const fn = src.slice(src.indexOf('function adoptMore(){'), src.indexOf("window.addEventListener('om:late-ready', adoptMore);"));
  assert.ok(fn.length > 100 && fn.length < 900, 'المقطع هو adoptMore وحدها');
  assert.match(fn, /STUDIO_OPTIONS\[k\] = MORE\.options\[k\]/);
  assert.match(fn, /injectMoreTabs\(\);/);
  assert.match(src, /let MORE = \{ features: \[\], options: \{\} \};/);
});
