// tests/fast-boot.test.cjs — v-fast-boot: أدوات لا تحتاجها الشاشة الأولى تُحمَّل بعد ظهورها (js/app.late.js + script type="om/late").
// العرض: المالك ١ ديسمبر «ابدا» على «السرعة ٥٫٥: التطبيق يحمّل كلّ شي مرّة وحدة (٥ ميغا) حتّى لو المستخدم يبي يدردش بس».
// يحرس: ١) البناء يفصل LATE_PARTS بترتيبها وبصمة واحدة؛ ٢) الأساسيّ لا يقرأ اسمًا مؤجّلًا عند الإقلاع، وكلّ مرجع منه داخل
// دالّة مراجَع بالاسم (REVIEWED)؛ ٣) المحمِّل يعلّق مستمعي DOMContentLoaded/load ويناديهم بعد آخر ملفّ، ويمسك الضغطة ويعيدها.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const acorn = require('acorn');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const core = require('../api/_lib/bundle-core.js');
const names = core.partNames(fs.readdirSync(path.join(root, 'js')));
const LATE = new Set(core.LATE_PARTS);
const html = read('index.html');
const lateTags = [...html.matchAll(/<script type="om\/late" src="\/([^"?]+)[^"]*"><\/script>/g)].map((m) => m[1]);

/* مراجع من الأساسيّ إلى أسماء مؤجّلة، كلّها داخل دوالّ تُنادى بفعل المستخدم (ضغطة تُمسك حتّى تجهز) أو بحارس typeof.
   اسم جديد هنا يعني: تأكّد أنّ الإقلاع لا يصله قبل app.late.js، ثمّ أضفه مع سببه. */
const REVIEWED = {
  omranLightbox: 'عرض صورة بضغطة',
  openInspireScreen: 'زرّ الاقتراحات',
  purgeOldMedia: 'تنظيف بزرّ المالك (appFullCleanup)',
  __clearFilmHero: 'عند الخروج (__logoutClearMemory)',
  omranOpenVideoMaker: 'زرّ/ردّ __ACTION_VIDEO بحارس typeof، وفي الإرسال',
  mahaAppWinSync: 'سحب نافذة مها', mahaAppHello: 'مكالمة مها (ضغطة)', mahaAppControl: 'مكالمة مها', mahaAppHeard: 'مكالمة مها',
  mahaAppGate: 'أدوات مها أثناء المكالمة', mahaAppTool: 'أدوات مها أثناء المكالمة', mahaAppBrief: 'مكالمة مها',
  mahaAppInside: 'مكالمة مها', mahaAppDockBar: 'إنهاء مكالمة مها', mahaGoldWave: 'موجة مها أثناء المكالمة',
  omranIsVideoFile: 'إرفاق ملفّ (اختيار/لصق/سحب)', omranVideoAttachment: 'إرفاق ملفّ', omranIsAudioFile: 'إرفاق ملفّ (بعد انتظار om:late-ready)', omranClipSend: 'الإرسال بحارس typeof', omranClipForget: 'حذف محادثة بحارس typeof', /* v-music-upload */
  __VIDEO_TRENDS: 'نصّ خطأ فيديو بحارس، وأدوات الوكيل', omranVideoWriteSend: 'الإرسال', omranVideoWatchSend: 'الإرسال',
  autoSaveVideo: 'بعد توليد فيديو', __omranFavThumb: 'استوديو مفتوح', __omranLsPut: 'استوديو مفتوح',
  __omranAdFinish: 'أدوات الوكيل', __vmkTimelinePlan: 'صانع الفيديو (video.js مؤجّل أيضًا)', __vmkProxyUrl: 'صانع الفيديو',
  eduHubOpen: 'زرّ التعليم بحارس typeof',
  __vmkTimelineRun: 'صانع الفيديو', __omranProxyVideoUrl: 'صانع الفيديو', __vmkVoice: 'صانع الفيديو',
  /* v-late-2 */
  __STUDIO_MORE: 'يُتبنّى في مستمع om:late-ready (app-13)',
  callAgentBusy: 'بدء مكالمة مها بحارس typeof', omranCallCard: 'omranRenderCards يحجز مكانها حتّى om:late-ready',
  omranOfficeCard: 'omranRenderCards يحجز مكانها حتّى om:late-ready',
  omranSongCard: 'omranRenderCards يحجز مكانها حتّى om:late-ready', omranSongSend: 'الإرسال', omranSongMind: 'الإرسال بحارس typeof', omranSongAfter: 'بعد الردّ بحارس typeof (sendPrompt ينتظر om:late-ready قبله)', omranSongPause: 'stopAllSpeaking بحارس typeof', /* v-song */
  omranToolCard: 'omranRenderCards يحجز مكانها حتّى om:late-ready', omranToolSend: 'الإرسال', omranToolInChat: 'ضغطة على ملاحظة تحت الردّ أو قائمة القدرات، بحارس typeof', /* v-tool-dock */
  omranOfficeLast: 'الإرسال ينتظر om:late-ready', omranOfficeHintWanted: 'الإرسال ينتظر om:late-ready',
};

/* مشّاء AST صغير: يعطي لكلّ معرّف وكلّ window.X هل هو «فوريّ» (خارج أيّ دالّة، أو في IIFE، أو في مستمع
   DOMContentLoaded/load أو مؤقّت يُضاف فوريًّا) — ما يُنفَّذ عند الإقلاع. */
const BOOT_EV = new Set(['DOMContentLoaded', 'load', 'readystatechange', 'pageshow']);
const TIMERS = new Set(['setTimeout', 'requestAnimationFrame', 'requestIdleCallback', 'queueMicrotask', 'then']);
function walk(src, visit) {
  const ast = acorn.parse(src, { ecmaVersion: 2022, sourceType: 'script' });
  (function go(n, eager, parent) {
    if (!n || typeof n.type !== 'string') return;
    let e = eager;
    if (/Function/.test(n.type)) {
      const iife = parent && parent.type === 'CallExpression' && parent.callee === n;
      let bootCb = false;
      if (parent && parent.type === 'CallExpression' && parent.arguments.includes(n)) {
        const c = parent.callee, nm = c.type === 'MemberExpression' ? (c.property.name || c.property.value) : c.name;
        if (nm === 'addEventListener') bootCb = BOOT_EV.has(parent.arguments[0] && parent.arguments[0].value);
        else bootCb = TIMERS.has(nm);
      }
      e = eager && (iife || bootCb);
    }
    visit(n, e, parent);
    for (const k of Object.keys(n)) {
      if (k === 'type' || k === 'start' || k === 'end') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach((x) => go(x, e, n));
      else if (v && typeof v.type === 'string') go(v, e, n);
    }
  })(ast, true, null);
}
const isWin = (o) => o && o.type === 'Identifier' && (o.name === 'window' || o.name === 'self' || o.name === 'globalThis');
function topNames(src) {
  const out = new Set();
  walk(src, (n, eager, p) => {
    if (p && p.type === 'Program') { // تصريح المستوى الأعلى (الدالّة نفسها ليست «فوريّة» لكنّ اسمها عامّ)
      if ((n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') && n.id) out.add(n.id.name);
      if (n.type === 'VariableDeclaration') n.declarations.forEach((d) => { if (d.id.type === 'Identifier') out.add(d.id.name); });
    }
    if (eager && n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed && isWin(n.left.object)) out.add(n.left.property.name);
  });
  return out;
}

test('١ البناء: الأجزاء المؤجّلة خارج الحزمة وبترتيبها في app.late.js، والبصمة واحدة للملفّين', () => {
  for (const n of core.LATE_PARTS) assert.ok(names.includes(n), 'جزء مؤجّل غير موجود: ' + n);
  assert.ok(names.includes('app-98-late.js') && !LATE.has('app-98-late.js'), 'المحمِّل في الأساسيّة');
  const parts = {}; for (const n of names) parts[n] = read('js/' + n);
  const b = core.buildBundle(parts);
  assert.equal(b.bundle, read('js/app.bundle.js'), 'الحزمة الملتزمة = البناء');
  assert.equal(b.late, read('js/app.late.js'), 'المؤجّلة الملتزمة = البناء');
  assert.equal(b.bundle, names.filter((n) => !LATE.has(n)).map((n) => parts[n]).join(''));
  const order = names.filter((n) => LATE.has(n));
  let at = 0; for (const n of order) { const i = b.late.indexOf(parts[n], at); assert.ok(i >= at, 'ترتيب ' + n); at = i + parts[n].length; }
  assert.ok(html.includes('app.bundle.js?v=' + b.hash), 'index.html مختوم بالبصمة');
  // بلا أجزاء مؤجّلة: لا ملفّ مؤجّل والبصمة بصمة الحزمة وحدها (كما قبل v-fast-boot)
  const only = {}; for (const n of names) if (!LATE.has(n)) only[n] = parts[n];
  const o = core.buildBundle(only);
  assert.equal(o.late, '');
  assert.equal(o.hash, require('crypto').createHash('sha256').update(o.bundle).digest('hex').slice(0, 8));
  assert.match(core.stampHtml('<script src="/js/app.late.js?v=00000000">', 'abcdef12'), /app\.late\.js\?v=abcdef12/);
});

test('٢ index.html: ملفّات الأدوات المستقلّة المؤجّلة بلا defer، وكلّها بعد الحزمة', () => {
  assert.deepEqual(lateTags, ['js/edu.js', 'js/edu-plus.js', 'js/video.js', 'js/video-edit.js']);
  for (const f of lateTags) {
    assert.ok(!new RegExp('<script[^>]*defer[^>]*src="/' + f.replace(/[.]/g, '\\.') + '\\?').test(html), f + ' ما زال defer');
    assert.ok(fs.existsSync(path.join(root, f)), f);
  }
  assert.ok(html.indexOf('app.bundle.js?v=') < html.indexOf('type="om/late"'));
  const sw = read('sw.js');
  assert.ok(sw.includes("'./js/app.late.js'"), 'العامل يخزّن app.late.js للعمل بلا اتّصال');
});

test('٣ الأساسيّ لا يقرأ اسمًا مؤجّلًا عند الإقلاع، وكلّ مرجع داخل دالّة مراجَع', () => {
  const late = new Map();
  for (const n of core.LATE_PARTS) for (const x of topNames(read('js/' + n))) late.set(x, n);
  for (const f of lateTags) for (const x of topNames(read(f))) late.set(x, f);
  const coreFiles = names.filter((n) => !LATE.has(n)).map((n) => 'js/' + n);
  const deferred = [...html.matchAll(/<script defer src="\/([^"?]+\.js)[^"]*"><\/script>/g)].map((m) => m[1]).filter((f) => f !== 'js/app.bundle.js');
  const coreDecl = new Set();
  for (const f of coreFiles.concat(deferred)) for (const x of topNames(read(f))) coreDecl.add(x);
  const bad = [];
  for (const f of coreFiles.concat(deferred)) {
    walk(read(f), (n, eager, p) => {
      let name = null;
      if (n.type === 'Identifier' && !(p && p.type === 'MemberExpression' && p.property === n && !p.computed) && !(p && p.type === 'Property' && p.key === n && !p.computed)) name = n.name;
      else if (n.type === 'MemberExpression' && !n.computed && isWin(n.object)) name = n.property.name;
      if (!name || !late.has(name) || coreDecl.has(name)) return;
      if (p && p.type === 'AssignmentExpression' && p.left === n) return; // كتابة لا قراءة
      if (eager) bad.push(f + ': ' + name + ' (من ' + late.get(name) + ') يُقرأ عند الإقلاع');
      else if (!REVIEWED[name]) bad.push(f + ': ' + name + ' (من ' + late.get(name) + ') مرجع جديد — راجعه وأضفه إلى REVIEWED');
    });
  }
  assert.deepEqual([...new Set(bad)], []);
});

/* بيئة وهميّة صغيرة للمحمِّل: document/window بـEventTarget حقيقيّ من Node */
function fakeEnv(state) {
  class El extends EventTarget { constructor(tag) { super(); this.tagName = tag; this.isConnected = true; this.clicks = 0; } click() { this.clicks++; this.dispatchEvent(Object.assign(new Event('click', { bubbles: true, cancelable: true }), {})); } }
  const doc = new EventTarget();
  const win = new EventTarget();
  doc.readyState = state.readyState || 'interactive';
  const added = [];
  doc.head = { appendChild: (s) => { added.push(s); } };
  doc.createElement = (t) => new El(t);
  doc.querySelector = (sel) => (/app\.bundle/.test(sel) ? { getAttribute: () => '/js/app.bundle.js?v=deadbeef' } : null);
  doc.querySelectorAll = () => (state.tags || []).map((src) => ({ getAttribute: () => src }));
  const swallowed = [];
  const ctx = { window: win, document: doc, EventTarget, Event, setTimeout: (f, ms) => { state.timers.push(f); (state.waits = state.waits || []).push(ms); return 1; }, clearTimeout() {}, Date: { now: () => state.now || 0 }, navigator: (state.nav = state.nav || { onLine: true }), __swallow: (e, k) => swallowed.push(k), console };
  win.window = win;
  return { ctx, doc, win, added, swallowed, El };
}

test('٤ المحمِّل: يحمّل app.late.js ثمّ om/late بالترتيب، ومستمعو DOMContentLoaded/load يُنادون بعد آخرها', () => {
  const state = { timers: [], tags: ['/js/edu.js?v=1', '/js/video.js?v=2'] };
  const env = fakeEnv(state);
  env.doc.readyState = 'complete';
  vm.runInNewContext(read('js/app-98-late.js'), env.ctx);
  assert.equal(env.win.__omLateReady, false);
  state.timers.shift()(); // load()
  assert.deepEqual(env.added.map((s) => s.src), ['/js/app.late.js?v=deadbeef', '/js/edu.js?v=1', '/js/video.js?v=2']);
  assert.ok(env.added.every((s) => s.async === false));
  const calls = [];
  // تنفيذ الملفّ الأوّل: يضيف مستمعين (كما تفعل الأجزاء) — لا يُنادَون الآن
  env.doc.addEventListener('DOMContentLoaded', () => calls.push('dcl-1'));
  env.win.addEventListener('load', () => calls.push('load-1'));
  env.doc.addEventListener('click', () => calls.push('other')); // غير الإقلاع يمرّ كما هو
  env.added[0].onload();
  env.win.addEventListener('DOMContentLoaded', { handleEvent: () => calls.push('dcl-2') });
  state.timers.splice(0, 2); // مهلتا ٥ و١٥ ث
  for (let i = 1; i <= 3; i++) { env.added[i === 1 ? 1 : env.added.length - 1].onerror(); if (i < 3) state.timers.shift()(); } // v-late-retry: ثلاث محاولات
  assert.deepEqual(env.added.map((s) => s.src).slice(3), ['/js/edu.js?v=1.r1', '/js/edu.js?v=1.r2']);
  assert.deepEqual(calls, []);
  assert.equal(env.win.__omLateReady, false);
  env.added[2].onload();
  assert.deepEqual(calls, ['dcl-1', 'dcl-2', 'load-1'], 'DOMContentLoaded بترتيبها ثمّ load');
  assert.equal(env.win.__omLateReady, true);
  assert.ok(!Object.prototype.hasOwnProperty.call(env.doc, 'addEventListener'), 'الخطّاف أُزيل');
  assert.ok(env.swallowed.includes('late:load'), 'فشل ملفّ يُسجَّل ولا يوقف الباقي');
});

test('٥ المحمِّل: ضغطة قبل الجاهزيّة تُمسك ثمّ تُعاد على العنصر نفسه؛ ونداء .click() من الكود يمرّ', () => {
  const state = { timers: [], tags: [] };
  const env = fakeEnv(state);
  vm.runInNewContext(read('js/app-98-late.js'), env.ctx);
  const btn = new env.El('BUTTON');
  let handled = 0;
  env.doc.addEventListener('click', () => { handled++; });
  const ev = new Event('click', { cancelable: true });
  Object.defineProperty(ev, 'isTrusted', { value: true });
  Object.defineProperty(ev, 'target', { value: btn });
  env.doc.dispatchEvent(ev);
  assert.equal(handled, 0, 'الضغطة مُسكت');
  assert.equal(ev.defaultPrevented, true);
  const code = new Event('click');
  env.doc.dispatchEvent(code); // ‎isTrusted=false‎ (من الكود)
  assert.equal(handled, 1, 'نداء الكود مرّ');
  state.timers.shift()(); // load()
  env.added[0].onload();
  assert.equal(env.win.__omLateReady, true);
  assert.equal(btn.clicks, 1, 'الضغطة أُعيدت على الزرّ نفسه');
  env.doc.dispatchEvent(Object.defineProperty(new Event('click'), 'isTrusted', { value: true }));
  assert.equal(handled, 2, 'بعد الجاهزيّة لا إمساك');
});

test('٦ المحمِّل: بطء الملفّ المؤجّل (١٥ ث) يفكّ الإمساك فلا تتجمّد الواجهة', () => {
  const state = { timers: [], tags: [] };
  const env = fakeEnv(state);
  vm.runInNewContext(read('js/app-98-late.js'), env.ctx);
  const btn = new env.El('BUTTON');
  const ev = new Event('click', { cancelable: true });
  Object.defineProperty(ev, 'isTrusted', { value: true });
  Object.defineProperty(ev, 'target', { value: btn });
  env.doc.dispatchEvent(ev);
  state.timers.shift()(); // load()
  state.timers.shift()(); // ٥ ث: لا يُقطع انتظار المحاولة الأولى
  assert.equal(btn.clicks, 0);
  state.timers.shift()(); // مهلة ١٥ ث
  assert.equal(btn.clicks, 1);
  assert.ok(env.swallowed.includes('late:slow'));
});

/* ساعة وهميّة: play(url, n) يقرّر مصير كلّ طلب — رقم موجب: يصل بعده، سالب: ينقطع بعده (ملّي ثانية) */
function clockEnv(play, tags = []) {
  let now = 1e6, id = 0, tm = [];
  const st = { vis: 'visible', nav: { onLine: true }, reqs: [], ready: [] }, env = fakeEnv({ timers: [], tags, nav: st.nav });
  const at = (f, ms) => { tm.push({ id: ++id, t: now + ms, f }); return id; };
  Object.assign(env.ctx, { setTimeout: at, clearTimeout: (x) => { tm = tm.filter((y) => y.id !== x); }, Date: { now: () => now } });
  Object.defineProperty(env.doc, 'visibilityState', { get: () => st.vis });
  env.doc.head.appendChild = (s) => { const ms = play(s.src, st.reqs.length); st.reqs.push([(now - 1e6) / 1000, s.src]); at(() => { if (ms > 0) { if (st.exec) st.exec(s.src); s.onload(); } else s.onerror(); }, Math.abs(ms)); };
  env.win.addEventListener('om:late-ready', () => st.ready.push([(now - 1e6) / 1000, env.win.__omLateMissing]));
  vm.runInNewContext(read('js/app-98-late.js'), env.ctx);
  return Object.assign(st, { env, win: env.win, run(sec) { const end = now + sec * 1000; for (;;) { tm.sort((a, b) => a.t - b.t || a.id - b.id); if (!tm.length || tm[0].t > end) break; const x = tm.shift(); now = x.t; x.f(); } now = end; },
    online(v) { st.nav.onLine = v; env.win.dispatchEvent(new Event(v ? 'online' : 'offline')); }, see(v) { st.vis = v; env.doc.dispatchEvent(new Event('visibilitychange')); } });
}

test('٧ v-late-retry: انقطاع لحظة الفتح — المحاولة الثانية تنجح، والضغطة الممسوكة تُعاد بعدها، ولا شيء يبقى ناقصًا', () => {
  const e = clockEnv((u, n) => (n === 0 ? -100 : 100), ['/js/edu.js?v=1']), btn = new e.env.El('BUTTON');
  e.env.doc.dispatchEvent(Object.defineProperties(new Event('click', { cancelable: true }), { isTrusted: { value: true }, target: { value: btn } }));
  e.run(1); assert.equal(e.win.__omLateReady, false); assert.equal(btn.clicks, 0, 'ما زالت ممسوكة');
  e.run(1); assert.equal(e.reqs[2][1], '/js/app.late.js?v=deadbeef.r1'); assert.deepEqual(e.ready, [[1.2, false]]); assert.equal(btn.clicks, 1);
  e.online(true); e.see('visible'); e.run(3600); assert.equal(e.reqs.length, 3, 'لا طلب بعد الاكتمال'); assert.equal(e.ready.length, 1); assert.ok(!e.env.swallowed.includes('late:load'));
});

test('٨ v-late-retry: ما لم يصل سريعًا يُكمَل في الخلفيّة — الناقص وحده، بلا شبكة، وبعد تبديل التطبيقات، ومخفيًّا', () => {
  let up = false; const late = (u) => /app\.late/.test(u), e = clockEnv((u) => (late(u) && !up ? -100 : 100), ['/js/edu.js?v=1']); let dcl = 0;
  e.exec = (u) => { if (late(u)) e.env.doc.addEventListener('DOMContentLoaded', () => dcl++); }; e.env.doc.readyState = 'complete';
  e.run(4); assert.deepEqual(e.ready, [[3.3, true]], 'ثلاث محاولات ثمّ تُفتح'); assert.equal(e.reqs.length, 4);
  for (let i = 0; i < 20; i++) { e.see('hidden'); e.see('visible'); } e.run(1.2); assert.equal(e.reqs.length, 4, 'التبديل لا يغرق الخادم'); e.run(2); assert.equal(e.reqs.length, 5, 'محاولة واحدة بعد ٣ ث');
  e.see('hidden'); e.run(1300); assert.equal(e.reqs.length, 5, 'لا طلب وهو مخفيّ'); e.see('visible'); e.run(1); assert.equal(e.reqs.length, 6); up = true; e.run(121);
  assert.equal(e.reqs.length, 7, 'فشل بعد الرجوع لا يوقف الإعادة'); assert.equal(dcl, 1, 'مستمع الإقلاع فيه نُودي'); assert.equal(e.ready.length, 2); assert.equal(e.win.__omLateMissing, false); assert.ok(!Object.prototype.hasOwnProperty.call(e.env.doc, 'addEventListener'), 'الخطّاف أُزيل');
  const b = clockEnv(() => (b2.on ? 100 : -100)), b2 = { on: false }; b.nav.onLine = false; b.run(0.2); assert.deepEqual(b.ready, [[0.1, true]], 'بلا شبكة: فورًا'); b.run(1.8); b2.on = true; b.online(true); b.run(2); assert.deepEqual(b.ready[1], [3.2, false], 'انقطاع ثانيتين: لا تنتظر ٣٠ ث');
});

test('٨-ب v-late-retry: ملفّ واحد بطيء ثمّ ينقطع لا يعطّل الباقي أكثر ممّا كان', () => {
  const v = (u) => /video-edit/.test(u), e = clockEnv((u) => (v(u) ? -10000 : 600), ['/js/video-edit.js?v=1']); e.run(12); assert.deepEqual(e.ready, [[10, false]], 'أوّل فشل متأخّر = تُفتح، كما قبل'); 
  const f = clockEnv((u, n) => (v(u) ? (n < 2 ? -2000 : -9000) : 600), ['/js/video-edit.js?v=1']); f.run(6); assert.deepEqual(f.ready, [[5, false]], 'إعادة معلّقة لا تُنتظر بعد ٥ ث'); f.run(3600); assert.ok(f.reqs.length > 5 && f.reqs.length <= 16, 'وتستمرّ بسقف: ' + f.reqs.length);
});

test('٨-ج v-late-retry: بلا أيّ حدث تبدأ الإعادة وحدها، وبعد انقطاع طويل تعود المحاولات كاملة', () => {
  const e = clockEnv(() => -100); e.run(3600); assert.deepEqual(e.reqs.slice(3, 6).map((r) => Math.round(r[0])), [13, 43, 104]); assert.equal(e.reqs.length, 15, 'ثلاث سريعة ثمّ ١٢ ولا تزيد');
  let n = 0; const b = clockEnv(() => (b.nav.onLine && ++n > 1 ? 100 : -100)); b.nav.onLine = false; b.run(1500); assert.equal(b.win.__omLateMissing, true);
  b.online(true); b.run(60); assert.equal(n, 2, 'أوّل طلب بعد الرجوع انقطع والثاني وصل بلا حدث'); assert.equal(b.win.__omLateMissing, false);
});

test('٩ v-late-retry: بطاقة الأغنية تبقى محجوزة حتّى يصل الجزء، والاستوديو يتبنّى جزءه ولو تأخّر، ووسم المحاولة يقبله العامل', () => {
  assert.match(read('js/app-37-cards.js'), /kind === 'song'\) && \(window\.__omLateReady === false \|\| window\.__omLateMissing\)/);
  assert.match(read('js/app-13-stocks-init.js'), /addEventListener\('om:late-ready', adoptMore\);/);
  const re = new RegExp(/return !nav && \/(.+)\/\.test\(url\.search\)/.exec(read('sw.js'))[1]); assert.ok(re.test('?v=4f78e316.r12')); assert.ok(re.test('?v=r1'));
});
