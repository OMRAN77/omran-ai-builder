// tests/tool-dock.test.cjs — v-tool-dock: أدوات شاشة الأدوات داخل المحادثة (js/app-46-tool-dock.js): من يُفهم طلب أداة ومن لا،
// من يراها، نقل عنصر الأداة إلى البطاقة وإرجاعه، أداة واحدة حيّة، الربط، و١٤ لغة
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const SRC = read('js/app-46-tool-dock.js');
const LANGS = ['bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh'];

function dict(lang) {
  if (lang === 'ar' || lang === 'en') {
    const row = read('js/app-03-i18n-data.js').split('\n').filter((l) => l.includes('/* v-tool-dock: '))[lang === 'ar' ? 0 : 1];
    return new Function('return {' + row + '}')();
  }
  const ctx = vm.createContext({ I18N: { [lang]: {} } });
  vm.runInContext(read('i18n/' + lang + '.js').split('\n').filter((l) => l.startsWith('/* v-tool-dock ')).join('\n'), ctx);
  return ctx.I18N[lang];
}

/* DOM صغير يكفي النقل: أب وأبناء وترتيب، اتّصال بالمستند، إظهار وإخفاء */
class El {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.on = {}; this.className = ''; this._t = ''; this.hidden = false; this.id = ''; this.clicks = 0;
    const s = this; this.classList = { contains: (c) => s.className.split(' ').includes(c), remove: (c) => { s.className = s.className.split(' ').filter((x) => x && x !== c).join(' '); }, add: (c) => { if (!s.classList.contains(c)) s.className = (s.className + ' ' + c).trim(); }, toggle: (c, on) => { on ? s.classList.add(c) : s.classList.remove(c); } }; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children.slice().forEach((c) => { c.parentNode = null; }); this.children = []; }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === this.doc.body || n === this.doc.head; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  remove() { const p = this.parentNode; if (p) { p.children.splice(p.children.indexOf(this), 1); this.parentNode = null; } }
  appendChild(c) { c.remove(); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { c.remove(); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  addEventListener(k, f) { (this.on[k] = this.on[k] || []).push(f); }
  click() { this.clicks++; const e = { target: this, preventDefault() {}, stopPropagation() {} }; (this.doc.capture.click || []).forEach((f) => f(e)); if (typeof this.onclick === 'function') this.onclick(e); (this.on.click || []).forEach((f) => f(e)); }
  closest(sel) { let n = this; while (n) { if (sel === 'button[id]' ? (n.tagName === 'BUTTON' && n.id) : n.classList.contains(sel.replace('.', ''))) return n; n = n.parentNode; } return null; }
  all(fn, out) { out = out || []; if (fn(this)) out.push(this); this.children.forEach((c) => c.all(fn, out)); return out; }
  querySelector(sel) { const c = sel.slice(1); return this.all((e) => e !== this && (sel[0] === '#' ? e.id === c : e.classList.contains(c)))[0] || null; }
  contains(x) { return x === this || this.children.some((c) => c.contains(x)); }
  btn(part) { return this.all((e) => e.tagName === 'BUTTON' && e.textContent.includes(part))[0]; }
}

/* تطبيق مصغّر: أزرار الأدوات وعناصرها كما في الصفحة (مخفيّة في مكانها الأصليّ)، وزرّ كلّ أداة يُظهر عنصرها الأوّل */
function app(o) {
  o = Object.assign({ paused: ['btnExpense', 'btnCV', 'btnOmranTV', 'btnQuickTemplates'], cssHidden: ['btnGov', 'btnVoiceChat', 'btnSnapBuild', 'btnTemplates'] }, o);
  const doc = { capture: {}, ids: {}, on: {} };
  const mk = (tag, id, parent) => { const e = new El(tag, doc); if (id) { e.id = id; doc.ids[id] = e; } if (parent) parent.appendChild(e); return e; };
  doc.body = new El('body', doc); doc.head = new El('head', doc);
  const AR = dict('ar'), timers = [], later = [], log = { renders: 0, saves: 0 };
  const flush = () => { while (later.length) later.shift()(); }; /* setTimeout(0) بعد انتهاء الرسم، كما في المتصفّح */
  const state = { projects: o.projects || [], currentId: o.projects ? o.projects[0].id : null };
  const win = { addEventListener(k, f) { (doc.on[k] = doc.on[k] || []).push(f); }, omranSwipeBack: { sync() { log.sync = (log.sync || 0) + 1; } } };
  const messages = mk('div', 'messages', doc.body), prompt = mk('textarea', 'prompt', doc.body), stash = mk('div', 'stash', doc.body), overlay = mk('div', 'sectionsToolsOverlay', doc.body);
  prompt.value = ''; overlay.className = 'show';
  const ctx = {
    window: win, state, console, location: { origin: 'https://x' }, pendingAttachments: o.atts || [], OMRAN_PAUSED_TOOLS: o.paused, APP_CAPABILITIES: [{ id: 'btnDocs', kw: /x/ }],
    document: { head: doc.head, body: doc.body, createElement: (t) => new El(t, doc), getElementById: (id) => (doc.ids[id] && doc.ids[id].isConnected ? doc.ids[id] : null) /* كالمتصفّح: المفصول عن المستند لا يُرى */, addEventListener: (k, f, cap) => { if (cap) (doc.capture[k] = doc.capture[k] || []).push(f); } },
    getComputedStyle: (e) => ({ display: (e.style.display === 'none' || o.cssHidden.includes(e.id) || (e.byClass && !e.classList.contains('open'))) ? 'none' : 'block', visibility: 'visible' }),
    getCurrent: () => state.projects.find((p) => p.id === state.currentId) || null, renderAll: () => { log.renders++; ctx.draw(); flush(); }, saveState: () => { log.saves++; },
    t: (k) => AR[k] || ('«' + k + '»'), __swallow: (e, tag) => { throw new Error(tag + ': ' + (e && e.message)); }, setChatEditNotice() {},
    setInterval: (f) => { timers.push(f); return timers.length; }, clearInterval: (n) => { timers[n - 1] = null; }, setTimeout: (f) => { later.push(f); return 0; }, Date, Promise,
  };
  win.__promptAutoGrow = () => {};
  vm.createContext(ctx);
  vm.runInContext('var window = this.window;', ctx);
  /* الأزرار والعناصر قبل تحميل الجزء (تلميحاته تُسجَّل عند التحميل) */
  const probe = vm.createContext(Object.assign({}, ctx, { window: { addEventListener() {} }, document: Object.assign({}, ctx.document, { addEventListener() {} }) }));
  vm.runInContext(SRC, probe);
  probe.window.__omranToolDock.tools.forEach((T) => {
    const b = mk('button', T.btn, stash);
    if (o.paused.includes(T.btn)) b.hidden = true;
    const byClass = T.k === 'edu' || T.k === 'docs'; /* كالتطبيق: #eduHubModal.open و.xm.open — لا display في السطر */
    (T.roots || []).forEach((id, i) => { const r = mk(id === 'clockDialog' || id === 'templatesModal' ? 'dialog' : 'div', id, stash); if (byClass) r.byClass = true; else r.style.display = 'none'; if (i === 0) b.onclick = () => { if (byClass) r.classList.add('open'); else r.style.display = 'flex'; }; });
    if (T.x) { const x = mk('button', T.x, doc.ids[T.roots[0]]); x.onclick = () => {
      if (T.k === 'tv') { const r = ctx.document.getElementById(T.roots[0]); log.tvFound = !!r; if (r) r.style.display = 'none'; return; } /* كالتلفزيون: يبحث عن شاشته بالمعرّف */
      T.roots.forEach((id) => { if (byClass) doc.ids[id].classList.remove('open'); else doc.ids[id].style.display = 'none'; }); }; }
  });
  vm.runInContext(SRC.replace("window.__omranToolDock = {", "window.__omranToolDock = { release: release, tick: tick,"), ctx);
  const D = win.__omranToolDock;
  /* رسم المحادثة كما يفعل renderMessages: يمسح القائمة ويبني فقاعة لكلّ رسالة ويضع بطاقتها */
  ctx.draw = () => {
    messages.children.slice().forEach((c) => c.remove());
    const cur = ctx.getCurrent(); if (!cur) return;
    cur.messages.forEach((m) => { const b = new El('div', doc); b.className = 'msg'; messages.appendChild(b); if (m.cards && m.cards.kind === 'tool') b.appendChild(win.omranToolCard(m.cards.tool)); });
  };
  const cur = () => ctx.getCurrent();
  const cardOf = (i) => { const cs = messages.all((e) => e.classList.contains('omTdCard')); return cs[i < 0 ? cs.length + i : i]; };
  const run = (n) => { flush(); for (let i = 0; i < (n || 1); i++) timers.slice().forEach((f) => f && f()); flush(); };
  return { ctx, win, doc, D, state, log, messages, prompt, stash, overlay, cur, cardOf, run, el: (id) => doc.ids[id] /* بالمعرّف ولو مفصولًا */, send: (s) => { prompt.value = s; const r = win.omranToolSend(s); flush(); return r; } };
}
const a0 = app();
const { ask, norm } = a0.D;

test('١ يُفهم: اسم الأداة وحده أو مع «افتح/شغّل/أبي» وذيل مهذّب، بهمزات وتاء مربوطة وتشكيل كما يكتب الناس', () => {
  const yes = { 'الديكور': 'decor', 'افتح الديكور': 'decor', 'أبي الديكور لو سمحت': 'decor', 'شغّل صانع الفيديو': 'video', 'ودّني على الأسهم': 'stocks', 'القبلة': 'qibla', 'مواقيت الصلاة': 'qibla',
    'افتح لي أنماط الصور': 'portrait', 'الأزياء': 'fashion', 'افتح أداة الستايل هنا': 'style', 'استوديو الإعلانات': 'ads', 'ابغى مخطط البناء': 'build', 'مساعد المستندات': 'docs', 'بريدي': 'email',
    'افتح التعليم في المحادثة': 'edu', 'التفسير الديني': 'religion', 'التلفزيون': 'tv', 'غرفة الربع': 'room', 'open the video maker': 'video', 'Stocks': 'stocks', 'show me the qibla please': 'qibla',
    'الأدوات': 'menu', 'كل الأدوات': 'menu', 'tools': 'menu', 'PDF من الصور': 'pdf', 'رفع ملف كود': 'code' };
  for (const k in yes) assert.equal(ask(k), yes[k], k);
});

test('٢ لا يُفهم: سؤال، جملة فيها كلام غير اسم الأداة، طلب توليد، كلمة داخل كلمة — كلّها للمحادثة كما كانت', () => {
  const no = ['كيف أستخدم صانع الفيديو؟', 'وش الديكور المناسب لغرفتي', 'أبي ديكور لغرفة نومي', 'سوّ لي فيديو عن مطعمي', 'ارسم لي صورة قطة', 'الديكور؟', 'ابي اعرف سعر سهم ارامكو', 'افتح', 'ابي', '',
    'what is the best decor', 'open', 'الاسهم نزلت اليوم', 'ديكورات', 'الأدوات اللي عندك ما تشتغل', 'افتح الديكور\nوبعدين الأزياء', 'x'.repeat(200), 'متى أذان المغرب', 'tools for editing video', 'ابيض', 'فيديوهات'];
  for (const s of no) assert.equal(ask(s), '', s);
});

test('٣ مدوّنة التوجيه: ولا التقاط واحد — الكاشف لا يخطف رسالة من مساراتها القائمة', () => {
  const j = JSON.parse(read('tests/fixtures/route-corpus.json')), rows = Array.isArray(j) ? j : (j.cases || j.items || Object.values(j).find(Array.isArray));
  assert.ok(rows.length > 50);
  const hit = rows.map((r) => String(r.text || r.t || r)).filter((s) => ask(s));
  assert.deepEqual(hit, []);
});

test('٤ السجلّ سليم: كلّ أداة لها زرّ في الصفحة واسم بمفتاح قائم، وأسماؤها مطبَّعة وغير مكرّرة بين أداتين', () => {
  const html = read('index.html'), ar = read('js/app-03-i18n-data.js'), seen = {};
  assert.ok(a0.D.tools.length >= 27);
  for (const T of a0.D.tools) {
    assert.ok(html.includes('id="' + T.btn + '"'), T.btn);
    assert.ok(new RegExp('[\\s,{\'"]' + T.name + '[\'"]?\\s*:').test(ar), T.name);
    assert.ok((T.roots && T.roots.length) || T.url || T.act, T.k);
    for (const s of T.say) { assert.equal(norm(s), s, T.k + ': ' + s); assert.ok(!seen[s], 'مكرّر: ' + s); seen[s] = T.k; assert.equal(ask(s), T.k, s); }
  }
});

test('٥ من يراها في الأدوات يراها هنا: الموقوفة والمخفيّة لا بطاقة لها والرسالة تمضي للمحادثة، وقائمة «الأدوات» تعرض الظاهر وحده', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }] });
  for (const s of ['السيرة الذاتية', 'محلل مصاريفي', 'التلفزيون', 'اقتراحات', 'المعاملات الحكومية', 'محادثة صوتية']) { assert.equal(a.send(s), false, s); }
  assert.equal(a.cur().messages.length, 0); assert.equal(a.prompt.value, 'محادثة صوتية');
  assert.equal(a.send('الأدوات'), true);
  const names = a.cardOf(-1).all((e) => e.classList.contains('omTdPick')).length, visible = a.D.tools.filter(a.D.avail).length;
  assert.equal(names, visible); assert.ok(visible >= 14 && visible < a.D.tools.length);
  const owner = app({ projects: [{ id: 'p1', messages: [] }], paused: ['btnExpense', 'btnCV', 'btnQuickTemplates'] });
  assert.equal(owner.send('التلفزيون'), true); /* المالك يراه في الأدوات فيراه هنا */
});

test('٦ الطلب: رسالة المستخدم ثمّ بطاقة مجّانيّة تفتح الأداة بزرّها وتنقل عنصرها إلى داخلها — بلا مرفقات ولا في وضع الوكيل', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }] });
  assert.equal(a.send('افتح الديكور'), true);
  const m = a.cur().messages;
  assert.deepEqual(m.map((x) => x.role), ['user', 'assistant']); assert.equal(m[0].content, 'افتح الديكور'); assert.equal(m[1]._sys, 'tool'); assert.equal(m[1].cards.tool.k, 'decor'); assert.match(m[1].cards.tool.id, /^tl[a-z0-9]+$/);
  assert.equal(m[1].content, dict('ar').tdIntro); assert.ok(!m[1].content.includes('designAiTitle')); /* النصّ المحفوظ بلا اسم الأداة: محادثة تُفتح على جهاز لا يراها */ assert.equal(a.prompt.value, ''); assert.ok(!a.overlay.classList.contains('show')); assert.ok(a.log.renders >= 1 && a.log.saves >= 1);
  const w = a.cardOf(-1), host = w.querySelector('.omTdHost'), rootEl = a.el('designAiModal');
  assert.equal(a.el('btnDesignAI').clicks, 1); assert.equal(rootEl.parentNode, host); assert.equal(rootEl.style.display, 'flex'); assert.equal(w.__mode, 'live'); assert.ok(w.parentNode.classList.contains('omTdMsg'));
  assert.deepEqual(Object.keys(a.D.live), ['decor']);
  const b = app({ projects: [{ id: 'p1', messages: [] }], atts: [{ isImage: true }] }); assert.equal(b.send('الديكور'), false);
  const c = app({ projects: [{ id: 'p1', messages: [] }] }); c.win.__agentModeOn = true; assert.equal(c.send('الديكور'), false); c.win.__agentModeOn = false; for (const md of ['image_nano', 'web', 'think', 'learn', 'cc']) { c.win.__omMode = md; assert.equal(c.send('الديكور'), false, md); } c.win.__omMode = null; assert.equal(c.send('الديكور'), true);
  const d = app(); assert.equal(d.send('الأسهم'), true); assert.equal(d.state.projects.length, 1); assert.equal(d.cur().title, 'الأسهم'); /* بلا محادثة: تُنشأ */
});

test('٧ الإغلاق بزرّ الأداة نفسه يرجّع عنصرها إلى مكانه الأصليّ بترتيبه، والبطاقة ترجع «افتح هنا» وتفتح من جديد', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }] });
  const rootEl = a.el('videoMakerModal'), before = a.stash.children.indexOf(rootEl), next = rootEl.nextSibling;
  a.send('صانع الفيديو'); a.run(); assert.equal(a.cardOf(-1).__mode, 'live');
  a.el('videoMakerCloseBtn').click(); a.run();
  assert.equal(a.cardOf(-1).__mode, 'idle'); assert.equal(rootEl.parentNode, a.stash); assert.equal(a.stash.children.indexOf(rootEl), before); assert.equal(rootEl.nextSibling, next); assert.deepEqual(Object.keys(a.D.live), []);
  a.cardOf(-1).btn('افتح هنا').click(); a.run();
  assert.equal(a.cardOf(-1).__mode, 'live'); assert.equal(rootEl.parentNode, a.cardOf(-1).querySelector('.omTdHost')); assert.equal(a.el('btnVideoMaker').clicks, 2);
  a.cardOf(-1).btn('إغلاق').click(); assert.equal(rootEl.style.display, 'none'); assert.equal(rootEl.parentNode, a.stash); assert.equal(a.cardOf(-1).__mode, 'idle');
});

test('٨ أداة واحدة = عنصر واحد حيّ: البطاقة الثانية تسحبها من الأولى بلا إغلاق، وزرّها في شاشة الأدوات يخرجها إلى ملء الشاشة مفتوحة', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }] });
  a.send('الأزياء'); a.run(); const rootEl = a.el('fashionAiModal');
  a.send('افتح الأزياء'); a.run();
  assert.equal(a.cardOf(0).__mode, 'idle'); assert.equal(a.cardOf(1).__mode, 'live'); assert.equal(rootEl.parentNode, a.cardOf(1).querySelector('.omTdHost'));
  assert.equal(rootEl.style.display, 'flex'); assert.equal(a.el('btnFashionAI').clicks, 1); assert.deepEqual(Object.keys(a.D.live), ['fashion']);
  a.el('btnFashionAI').click(); /* من شاشة الأدوات */
  assert.equal(rootEl.parentNode, a.stash); assert.equal(rootEl.style.display, 'flex'); assert.equal(a.cardOf(1).__mode, 'idle'); assert.deepEqual(Object.keys(a.D.live), []);
  const synced = a.log.sync;
  a.send('الديكور'); a.run(); a.cardOf(-1).btn('ملء الشاشة').click();
  assert.equal(a.el('designAiModal').parentNode, a.stash); assert.equal(a.el('designAiModal').style.display, 'flex'); assert.equal(a.log.sync, synced + 1); /* مدخل الرجوع يُحسب لها الآن */
});

test('٩ إعادة رسم المحادثة لا تقطع الأداة (العقدة نفسها)، ومغادرة المحادثة تغلقها وترجّع عنصرها مخفيًّا — لا يقفز إلى ملء الشاشة', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }, { id: 'p2', messages: [] }] });
  a.send('الأسهم'); a.run(); const w = a.cardOf(-1), rootEl = a.el('stocksModal');
  a.ctx.renderAll(); a.run(3);
  assert.equal(a.cardOf(-1), w); assert.equal(w.__mode, 'live'); assert.equal(rootEl.parentNode, w.querySelector('.omTdHost'));
  a.state.currentId = 'p2'; a.ctx.renderAll(); a.run(); assert.equal(rootEl.parentNode.classList.contains('omTdHost'), true); /* دورة واحدة لا تكفي: الرسم يفصل ويعيد */
  a.run();
  assert.equal(rootEl.parentNode, a.stash); assert.equal(rootEl.style.display, 'none'); assert.deepEqual(Object.keys(a.D.live), []);
  a.state.currentId = 'p1'; a.ctx.renderAll(); assert.equal(a.cardOf(-1).__mode, 'idle'); /* الرجوع للمحادثة: زرّ «افتح هنا» لا فتح تلقائيّ */
  assert.equal(a.el('btnStocks').clicks, 1);
});

test('١٠ أداة لم تفتح (زرّها لم يُظهر شيئًا) تقول ذلك ولا تترك حاضنة فارغة؛ والأدوات بلا شاشة زرّ «ابدأ» يضغط زرّها الأصليّ', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }] });
  a.el('btnDocs').onclick = () => {};
  const now = Date.now; let t = now();
  a.ctx.Date = { now: () => t }; a.send('مساعد المستندات'); t += 5000; a.run();
  assert.equal(a.cardOf(-1).__mode, 'fail'); assert.ok(a.cardOf(-1).textContent.includes('ما انفتحت')); assert.deepEqual(Object.keys(a.D.live), []);
  a.send('PDF من الصور'); assert.equal(a.cardOf(-1).__mode, 'idle'); assert.equal(a.el('btnImgToPdf').clicks, 0);
  a.cardOf(-1).btn('ابدأ').click(); assert.equal(a.el('btnImgToPdf').clicks, 1); assert.equal(a.cardOf(-1).__mode, 'idle');
});

test('١١ الصفحات المستقلّة (الإعلانات، غرفة الربع) إطار داخل البطاقة بعنوانها كما هو، وزرّها لا يُضغط فلا تغادر التطبيق', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }] });
  a.send('استوديو الإعلانات'); a.run();
  const f = a.cardOf(-1).all((e) => e.tagName === 'IFRAME')[0];
  assert.ok(f); assert.equal(f.src, '/ad-studio.html'); assert.match(f.attrs.allow, /camera; microphone/); assert.equal(a.el('btnAdStudio').clicks, 0);
  a.cardOf(-1).btn('إغلاق').click(); assert.equal(a.cardOf(-1).all((e) => e.tagName === 'IFRAME').length, 0); assert.equal(a.cardOf(-1).__mode, 'idle');
  a.send('غرفة الربع'); a.run(); assert.equal(a.cardOf(-1).all((e) => e.tagName === 'IFRAME')[0].src, '/room');
});

test('١٢ الربط: البوّابة مرّة واحدة بعد الأغنية وقبل مصنّف الوسائط، البطاقة ومكانها المحجوز، الجزء مؤجَّل، والسحب لا يغلق أداة في بطاقة', () => {
  const s = read('js/app-09-attach.js'), i = s.indexOf("window.omranToolSend(text)) return;");
  assert.ok(i > s.indexOf("window.omranSongSend(text)) return;") && i < s.indexOf('let __mediaLane = null;')); assert.equal(s.split('omranToolSend(text)').length, 2);
  const c = read('js/app-37-cards.js'); assert.match(c, /cards\.kind === 'call' \|\| cards\.kind === 'tool' \|\| cards\.kind === 'office' \|\| cards\.kind === 'song'\) && \(?window\.__omLateReady === false/); assert.match(c, /return window\.omranToolCard\(cards\.tool\)/);
  assert.ok(require('../api/_lib/bundle-core.js').LATE_PARTS.includes('app-46-tool-dock.js')); assert.ok(read('.vercelignore').split('\n').includes('js/app-46-tool-dock.js'));
  assert.match(read('js/app-05-swipe-back.js'), /if\(!el \|\| \(el\.closest && el\.closest\('\.omTdHost'\)\)\) return false;/);
  const m = read('js/app-04-i18n-state.js'); assert.match(m, /!\(m\.cards && m\.cards\.kind === 'tool'\) && !\(m\.cards && m\.cards\.kind === 'song'\)\)\{/); assert.match(m, /window\.omranToolInChat\(__hint\.id\)\)\) openFeatureById\(__hint\.id\)/);
  assert.match(read('js/app-05-ui.js'), /window\.omranToolInChat\(it\.id\)\)\) openFeatureById\(it\.id\)/);
  assert.match(m, /!m\.code && !\(m\.cards && m\.cards\.kind === 'tool'\) &&/); /* لا ملاحظة تحت بطاقة الأداة نفسها */
  assert.match(s, /window\.omranToolInChat\('btnVideoMaker', text\)/); assert.match(m, /window\.omranOpenVideoMaker\(__vidPrompt\); if\(typeof window\.omranToolInChat === 'function'\) window\.omranToolInChat\('btnVideoMaker'\)/);
  assert.match(s, /omranToolShown\(el\) && !\(el\.closest && el\.closest\('\.omTdHost'\)\)/); /* لصق في المحادثة لا يذهب لأداة في بطاقة */
  assert.ok(!/omranOpenVideoMaker/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, ''))); /* لا تغليف لدالّة عامّة تناديها مها أيضًا */
});

test('١٣ ١٤ لغة: المفاتيح نفسها بمتغيّراتها، بلا اسم مزوّد، وبلا حروف عربيّة في غير العربيّة والأرديّة؛ والجزء بلا innerHTML ولا نظرة خلفيّة', () => {
  const used = [...new Set((SRC.match(/'td[A-Z][A-Za-z]+'/g) || []).map((x) => x.slice(1, -1)))], EN = dict('en');
  assert.ok(used.length >= 7);
  for (const l of ['ar', 'en'].concat(LANGS)) {
    const d = dict(l); assert.deepEqual(Object.keys(d).sort(), Object.keys(EN).sort(), l);
    for (const k of used) assert.ok(d[k], l + ':' + k);
    for (const k in EN) assert.deepEqual((d[k].match(/\{\w\}/g) || []).sort(), (EN[k].match(/\{\w\}/g) || []).sort(), l + ':' + k);
    assert.ok(!/gemini|google|openai|claude|groq|gpt/i.test(JSON.stringify(d)), l);
    if (l !== 'ar' && l !== 'ur') assert.ok(!/[\u0600-\u06FF]/.test(JSON.stringify(d)), l);
  }
  const code = SRC.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/innerHTML|\(\?<[=!]/.test(code)); assert.ok(!/gemini|openai|claude|groq/i.test(code));
});

test('١٤ السياق: كلمة واحدة بعد سؤال المساعد أو خياراته جواب عليه لا طلب أداة؛ «افتح …» الصريحة تفتح دائمًا', () => {
  const chat = (last) => app({ projects: [{ id: 'p1', messages: [{ role: 'user', content: 'ساعدني' }, last] }] });
  for (const c of ['أي مجال يهمك؟', 'Which field interests you?', 'اختر: [[OPT]]الأسهم|العقار[[/OPT]]']) {
    const a = chat({ role: 'assistant', content: c }); assert.equal(a.send('الأسهم'), false, c); assert.equal(a.cur().messages.length, 2);
    assert.equal(a.send('افتح الأسهم'), true, c);
  }
  const b = chat({ role: 'assistant', content: 'هذي نتائج', cards: { chips: ['الأزياء'] } }); assert.equal(b.send('الأزياء'), false);
  const c = chat({ role: 'assistant', content: 'تمّ، هذا الجواب.' }); assert.equal(c.send('الأسهم'), true);
  assert.equal(c.send('الديكور'), true); /* بعد بطاقة أداة (ليست سؤالًا) */
});

test('١٥ تعديل وإعادة توليد: دور عاديّ يبقى في المحادثة (وصورته معه)، ودور كان طلب أداة يُستبدل ببطاقته — والرسم مضمون ولو لم تتغيّر البصمة', () => {
  const a = app({ projects: [{ id: 'p1', messages: [{ role: 'user', content: 'ديكور', attachments: [{ isImage: true }] }, { role: 'assistant', content: 'ردّ عاديّ.' }] }] });
  a.win.__chatEditRequest = { projectId: 'p1', index: 0 }; assert.equal(a.send('ديكور'), false); assert.equal(a.cur().messages[0].attachments.length, 1);
  const b = app({ projects: [{ id: 'p1', messages: [{ role: 'user', content: 'الأسهم' }, { role: 'assistant', content: 'ردّ عاديّ.' }] }] });
  b.win.__chatEditRequest = { projectId: 'p1', index: 0 }; assert.equal(b.send('الأسهم'), false);
  const c = app({ projects: [{ id: 'p1', messages: [] }] }); c.send('افتح الديكور'); c.run(); const first = c.cur().messages[1].cards.tool.id;
  c.win.__renderMsgSig = 'same'; c.win.__chatEditRequest = { projectId: 'p1', index: 0 }; assert.equal(c.send('افتح الديكور'), true); c.run();
  assert.equal(c.cur().messages.length, 2); assert.notEqual(c.cur().messages[1].cards.tool.id, first); assert.equal(c.win.__renderMsgSig, ''); assert.equal(c.win.__chatEditRequest, null);
  assert.equal(c.cardOf(-1).__mode, 'live'); assert.equal(c.el('designAiModal').parentNode, c.cardOf(-1).querySelector('.omTdHost'));
});

test('١٦ مغادرة المحادثة: العناصر ترجع للمستند قبل الإغلاق — ما يُظهَر بصنف يفتح بعدها، وزرّ إغلاق يبحث بالمعرّف يجد عنصره', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }, { id: 'p2', messages: [] }], paused: ['btnExpense', 'btnCV', 'btnQuickTemplates'] });
  a.send('التعليم'); a.run(); const edu = a.el('eduHubModal'); assert.ok(edu.classList.contains('open')); assert.equal(a.cardOf(-1).__mode, 'live');
  a.send('التلفزيون'); a.run(); const tv = a.el('omranTvShell');
  a.state.currentId = 'p2'; a.ctx.renderAll(); a.run(3);
  assert.deepEqual(Object.keys(a.D.live), []); assert.equal(edu.parentNode, a.stash); assert.ok(!edu.classList.contains('open'));
  assert.notEqual(edu.style.display, 'none'); /* لا display:none في السطر: كان يغلب الصنف فلا تفتح حتّى إعادة التحميل */
  a.el('btnOmranEdu').click(); assert.equal(a.ctx.getComputedStyle(edu).display, 'block');
  assert.equal(a.log.tvFound, true); assert.equal(tv.parentNode, a.stash); assert.equal(tv.style.display, 'none');
});

test('١٧ ردّ يُكتب الآن: الملاحظة والقائمة لا تضيفان رسالة (تمسح فقاعة البثّ) — تفتح الأداة فوق الشاشة كعادتها', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }] }); a.send('الأدوات'); a.run();
  a.ctx.genAbortController = { abort() {} };
  assert.equal(a.win.omranToolInChat('btnDocs'), false); assert.equal(a.cur().messages.length, 2);
  a.cardOf(-1).all((e) => e.classList.contains('omTdPick'))[0].click(); assert.equal(a.cur().messages.length, 2); assert.equal(a.el(a.D.tools.filter(a.D.avail)[0].btn).clicks, 1);
  a.ctx.genAbortController = null; assert.equal(a.win.omranToolInChat('btnDocs'), true); assert.equal(a.cur().messages.length, 3);
});

test('١٨ طلب فيديو من المحادثة: رسالة المستخدم تُسجَّل والصانع في بطاقة؛ طلب ثانٍ والصانع حيّ = بطاقة جديدة تسحبه (لا طلب يضيع)', () => {
  const a = app({ projects: [{ id: 'p1', messages: [] }] }), v = a.el('videoMakerModal');
  v.style.display = 'flex'; /* المسار فتحه معبّأً قبل النداء */
  assert.equal(a.win.omranToolInChat('btnVideoMaker', 'سوّ فيديو عن البحر'), true); a.run();
  assert.deepEqual(a.cur().messages.map((m) => m.role), ['user', 'assistant']); assert.equal(a.cur().messages[0].content, 'سوّ فيديو عن البحر');
  assert.equal(a.el('btnVideoMaker').clicks, 0); assert.equal(v.parentNode, a.cardOf(-1).querySelector('.omTdHost'));
  assert.equal(a.win.omranToolInChat('btnVideoMaker', 'سوّ فيديو عن دبي'), true); a.run();
  assert.equal(a.cur().messages.length, 4); assert.equal(a.cardOf(0).__mode, 'idle'); assert.equal(a.cardOf(1).__mode, 'live'); assert.equal(v.parentNode, a.cardOf(1).querySelector('.omTdHost')); assert.equal(v.style.display, 'flex');
});

test('١٩ الاسم كما تعرضه الواجهة يُفهم، وبطاقة محفوظة لأداة لا يراها هذا الجهاز لا تعرض اسمها ولا زرّها', () => {
  assert.equal(ask('designAiTitle'), 'decor'); assert.equal(ask('افتح «stocksTitle»'), 'stocks'); /* t() في الاختبار يردّ المفتاح: هذا اسم الواجهة */
  const pj = (x) => JSON.stringify(a0.D.parse(x)); /* الكائن من سياق آخر: يُقارَن نصًّا */
  assert.equal(pj('افتح الديكور'), '{"k":"decor","verb":true}'); assert.equal(pj('الديكور'), '{"k":"decor","verb":false}'); assert.equal(pj('الديكور؟'), 'null');
  const a = app({ projects: [{ id: 'p1', messages: [{ role: 'assistant', _sys: 'tool', content: 'x', cards: { kind: 'tool', tool: { id: 'tlold1', k: 'cv' } } }, { role: 'assistant', _sys: 'tool', content: 'x', cards: { kind: 'tool', tool: { id: 'tlold2', k: 'nosuchtool' } } }] }] });
  a.ctx.renderAll();
  for (const i of [0, 1]) { const w = a.cardOf(i); assert.ok(w.classList.contains('omTdOff')); assert.equal(w.textContent, ''); }
  const kw = Object.fromEntries(a0.D.tools.filter((T) => T.kw).map((T) => [T.k, T.kw]));
  for (const s of ['كم الرمز البريدي لمدينة العين', 'وش صندوق بريدي الشركة']) assert.ok(!kw.email.test(s) || s.includes(' بريدي '), s);
  assert.ok(!kw.email.test('كم الرمز البريدي لمدينة العين')); assert.ok(kw.email.test('اقرأ بريدي')); assert.ok(!kw.edu.test('وش واجب العزاء عندكم')); assert.ok(kw.edu.test('حل لي واجب الرياضيات'));
});
