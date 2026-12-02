'use strict';
/* v-media-notify (طلب المالك ٤ أكتوبر: «إذا طلعت من التطبيق وأنا أسوي صورة يعطيني تنبيه أنها جاهزة»):
   وحدة js/media-notify.js المستقلّة — التفاف fetch يرصد اكتمال التوليد من كلّ المسارات، إشعار نظام
   للخارج من التطبيق، شريط سؤال عند أوّل توليد، وقسم «التنبيهات» يُحقن في الإعدادات. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// ── دوم مصغّر ────────────────────────────────────────────────────────────────────────────────
function fakeEl(tag) {
  const e = { tag, children: [], style: { cssText: '' }, attrs: {}, _t: '', disabled: false, checked: false, id: '', type: '', onclick: null, parentNode: null };
  Object.defineProperty(e, 'textContent', { get() { return e._t; }, set(v) { e._t = v; if (v === '') e.children = []; } });
  e.appendChild = (c) => { c.parentNode = e; e.children.push(c); return c; };
  e.setAttribute = (k, v) => { e.attrs[k] = v; };
  e.getAttribute = (k) => e.attrs[k];
  e.remove = () => { e.removed = true; };
  e.querySelector = () => null;
  e.querySelectorAll = () => [];
  e.insertAdjacentHTML = (pos, html) => { e._html = (e._html || '') + html; };
  return e;
}
function boot(opts) {
  const o = Object.assign({ hidden: true, perm: 'granted', supported: true, pref: null, never: null, lang: 'ar', withMemory: true }, opts || {});
  const src = read('js/media-notify.js');
  const els = { mediaNotifToggle: fakeEl('input'), mediaNotifStatus: fakeEl('div') };
  els.mediaNotifToggle.id = 'mediaNotifToggle';
  els.mediaNotifStatus.id = 'mediaNotifStatus';
  const mem = o.withMemory ? fakeEl('div') : null;
  if (mem) mem.id = 'memorySection';
  const body = fakeEl('body');
  const listeners = {};
  const document = {
    documentElement: { lang: o.lang }, hidden: o.hidden, body, readyState: 'complete',
    getElementById: (id) => {
      if (els[id]) return els[id];
      if (id === 'memorySection') return mem;
      const c = body.children.find((x) => x.id === id);
      return (c && !c.removed) ? c : null;
    },
    createElement: fakeEl,
    addEventListener: (type, fn) => { listeners[type] = fn; },
  };
  const ls = new Map();
  if (o.pref !== null) ls.set('aiapp_media_notify', o.pref);
  if (o.never !== null) ls.set('aiapp_media_notify_never', o.never);
  const localStorage = { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) };
  const made = [];
  const perms = [];
  function NotificationFake(t, o2) { this.title = t; this.opts = o2; made.push(this); }
  Object.defineProperty(NotificationFake, 'permission', { get: () => o.perm });
  NotificationFake.requestPermission = () => { perms.push(1); return Promise.resolve(o.perm); };
  const responses = o.responses || {};
  const origFetch = (url, init) => {
    const r = responses[url] || { ok: true, json: async () => ({}) };
    return Promise.resolve({ ok: r.ok !== false, clone: () => ({ json: async () => (r.json ? r.json() : {}) }) });
  };
  const win = Object.assign({ __swallow() {}, fetch: origFetch, focus() { win._focused = true; }, __i18nDict: () => ({}) }, o.win || {});
  const MutationObserverFake = o.MO || function (fn) { this.observe = () => {}; };
  if (o.section) els.notifSection = o.section;
  new Function('window', 'document', 'localStorage', 'sessionStorage', 'Notification', 'MutationObserver', src)
    (win, document, localStorage, localStorage, o.supported ? NotificationFake : undefined, MutationObserverFake);
  return { win, document, els, body, mem, ls, made, perms, listeners, setPerm: (p) => { o.perm = p; } };
}
const tick = () => new Promise((r) => setImmediate(r));

// ── ١. الجوهر: خارج التطبيق + إذن ممنوح = إشعار؛ داخله = لا شيء ──────────────────────────────
test('١. الإشعار يُطلَق فقط والمستخدم خارج التطبيق وبإذن ممنوح', () => {
  const out = boot({ hidden: true, perm: 'granted' });
  assert.equal(out.win.mediaReadyNotify('image', true), true);
  assert.equal(out.made.length, 1);
  assert.equal(out.made[0].opts.tag, 'maha-media-ready', 'وسم ثابت — لا تكديس إشعارات');
  assert.match(out.made[0].opts.body, /صورتك جاهزة/);
  assert.ok(String(out.made[0].opts.icon).includes('icon-192'));

  const inApp = boot({ hidden: false, perm: 'granted' });
  assert.equal(inApp.win.mediaReadyNotify('image', true), false, 'داخل التطبيق ← لا إشعار أبدًا');
  assert.equal(inApp.made.length, 0);

  for (const p of ['default', 'denied']) {
    const b = boot({ hidden: true, perm: p });
    assert.equal(b.win.mediaReadyNotify('image', true), false, p + ' ← لا إشعار');
  }
  const off = boot({ hidden: true, perm: 'granted', pref: '0' });
  assert.equal(off.win.mediaReadyNotify('image', true), false, 'مُطفأ من الإعدادات ← لا إشعار');
});

test('١ب. الفيديو نصّه الخاصّ، والضغطة تُعيد التركيز وتُغلق', () => {
  const v = boot({ hidden: true, perm: 'granted' });
  v.win.mediaReadyNotify('video', true);
  assert.match(v.made[0].opts.body, /الفيديو جاهز/);
  v.win.mediaReadyNotify('video', false);
  assert.match(v.made[1].opts.body, /تعذّر إكمال الفيديو/);
  v.made[0].onclick();
  assert.equal(v.win._focused, true, 'الضغطة تُعيد التركيز للتطبيق');
});

// ── ٢. التفاف fetch: نجاح الصورة والفيديو يُشعِر، وأوّل توليد يسأل ───────────────────────────
test('٢. الالتفاف: POST maha-image بنجاح = إشعار صورة؛ SUCCEEDED = إشعار فيديو؛ البدء يسأل', async () => {
  const b = boot({
    hidden: true, perm: 'default',
    responses: {
      '/api/media?action=maha-image': { ok: true, json: async () => ({ imageBase64: 'AAA', mimeType: 'image/png' }) },
      '/api/video-status?id=1': { ok: true, json: async () => ({ status: 'SUCCEEDED', output: ['https://v/x.mp4'] }) },
      '/api/video-status?id=2': { ok: true, json: async () => ({ status: 'FAILED', failure: 'x' }) },
      '/api/chat': { ok: true, json: async () => ({ reply: 'هلا' }) },
    },
  });
  // v-notif-no-bar: بداية التوليد والإذن غير محسوم = سؤال المتصفّح نفسه مرّة، بلا شريط داخل التطبيق؛ ولا إشعار قبل المنح
  await b.win.fetch('/api/media?action=maha-image', { method: 'POST', body: '{}' });
  await tick(); await tick();
  assert.ok(!b.body.children.some((c) => c.id === 'mediaNotifAskBar'), 'لا شريط سؤال');
  assert.equal(b.perms.length, 1, 'المتصفّح يُسأل مباشرة عند أوّل توليد');
  assert.equal(b.made.length, 0, 'بلا إذن ← لا إشعار ولو نجح التوليد');
  await b.win.fetch('/api/media?action=maha-image', { method: 'POST', body: '{}' });
  await tick(); await tick();
  assert.equal(b.perms.length, 1, 'مرّة واحدة في الصفحة');
  b.setPerm('granted'); // منح الإذن من نافذة المتصفّح — التوليدات التالية تُشعِر
  await b.win.fetch('/api/media?action=maha-image', { method: 'POST', body: '{}' });
  await tick(); await tick();

  await b.win.fetch('/api/video-status?id=1');
  await tick(); await tick();
  await b.win.fetch('/api/video-status?id=2');
  await tick(); await tick();
  await b.win.fetch('/api/chat', { method: 'POST' });
  await tick(); await tick();
  const kinds = b.made.map((n) => n.opts.body);
  assert.ok(kinds.some((t) => /صورتك جاهزة/.test(t)), 'نجاح الصورة أُشعِر');
  assert.ok(kinds.some((t) => /الفيديو جاهز/.test(t)), 'نجاح الفيديو أُشعِر');
  assert.ok(kinds.some((t) => /تعذّر إكمال الفيديو/.test(t)), 'فشل الفيديو النهائيّ أُشعِر');
  assert.equal(kinds.length, 3, 'طلب /api/chat لا يُشعِر');
});

test('٢ب. الالتفاف شفّاف: الاستجابة الأصليّة تُعاد كما هي', async () => {
  const b = boot({ perm: 'granted', responses: { '/api/media?action=maha-image': { ok: true, json: async () => ({ imageBase64: 'AAA' }) } } });
  const res = await b.win.fetch('/api/media?action=maha-image', { method: 'POST' });
  assert.equal(res.ok, true, 'الاستجابة الأصليّة نفسها');
});

// ── ٣. v-notif-no-bar (المالك ٢٨ نوفمبر: «يوصل التنبيه بدون هذا الكلام»): لا شريط — سؤال المتصفّح مرّة، و«لا شكرًا» القديمة والإطفاء يُحترمان ──
test('٣. بلا شريط: الإذن غير المحسوم يُطلب من المتصفّح مرّة، ولا سؤال لمن رفض قبل أو أطفأ أو حسم', () => {
  const b = boot({ perm: 'default' });
  b.win.mediaNotifyMaybeAsk();
  b.win.mediaNotifyMaybeAsk();
  assert.equal(b.perms.length, 1, 'سؤال واحد للمتصفّح');
  assert.equal(b.body.children.length, 0, 'لا شيء يُرسم في التطبيق');
  assert.ok(!/mediaNotifAskBar|createElement\('div'\)[\s\S]{0,80}mediaNotifAsk/.test(read('js/media-notify.js').slice(read('js/media-notify.js').indexOf('window.mediaNotifyMaybeAsk'), read('js/media-notify.js').indexOf('التفاف fetch'))), 'لا شريط في الكود');

  const never = boot({ perm: 'default', never: '1' });
  never.win.mediaNotifyMaybeAsk();
  assert.equal(never.perms.length, 0, '«لا شكرًا» القديمة تُحترم');
  const off = boot({ perm: 'default', pref: '0' });
  off.win.mediaNotifyMaybeAsk();
  assert.equal(off.perms.length, 0, 'المطفأ من الإعدادات لا يُسأل');
  for (const p of ['granted', 'denied']) {
    const settled = boot({ perm: p });
    settled.win.mediaNotifyMaybeAsk();
    assert.deepEqual([settled.perms.length, settled.body.children.length], [0, 0], p + ': لا سؤال');
  }
});

// ── ٤. مفتاح الإعدادات ────────────────────────────────────────────────────────────────────────
test('٤. المفتاح: تفعيله يطلب الإذن، وإطفاؤه يحفظ، والرافض يُفسَّر', async () => {
  const b = boot({ perm: 'default' });
  b.els.mediaNotifToggle.checked = true;
  b.listeners.change({ target: b.els.mediaNotifToggle });
  await tick(); await tick();
  assert.equal(b.perms.length, 1, 'تشغيل المفتاح طلب الإذن');
  assert.equal(b.ls.get('aiapp_media_notify'), '1');

  const off = boot({ perm: 'granted' });
  off.els.mediaNotifToggle.checked = false;
  off.listeners.change({ target: off.els.mediaNotifToggle });
  assert.equal(off.ls.get('aiapp_media_notify'), '0', 'الإطفاء حُفظ');

  const denied = boot({ perm: 'denied' });
  denied.win.mediaNotifySyncToggle();
  assert.match(denied.els.mediaNotifStatus.textContent, /رافض الإشعارات/, 'الرفض الدائم يُفسَّر بجملة');

  const granted = boot({ perm: 'granted' });
  granted.win.mediaNotifySyncToggle();
  assert.equal(granted.els.mediaNotifToggle.checked, true, 'ممنوح + مفعَّل ← مفتاح مشغَّل');
});

// ── ٥. الربط والبنية: محمّل في design-gen (يُحمَّل قبل الحزمة)، وindex.html والحزمة لم تُمسّ ──
test('٥. الربط: محمّل في js/design-gen.js قبل الحزمة، ولا تعديل على index.html ولا أجزائها', () => {
  const host = read('js/design-gen.js');
  assert.match(host, /\/js\/media-notify\.js\?v=\d+/, 'المحمّل يجلب الوحدة المستقلّة');
  assert.ok(host.includes('data-media-notify'), 'حراسة من التحميل المكرّر');
  const html = read('index.html');
  assert.ok(!html.includes('media-notify'), 'index.html لم يُمسّ — التحقّق من الحزمة يمنع تعديله عن بُعد');
  const hostTag = html.indexOf('/js/design-gen.js');
  assert.ok(hostTag > -1, 'وسم الملفّ المضيف موجود');
  assert.ok(hostTag < html.indexOf('/js/app.bundle.js'), 'المضيف يُحمَّل قبل الحزمة — الالتفاف يسبق أوّل توليد');
  const src = read('js/media-notify.js');
  assert.ok(src.includes("window.mediaReadyNotify") && src.includes("window.mediaNotifyMaybeAsk"));
  assert.ok(!/process\.env|API_KEY|SECRET/.test(src), 'لا قراءة بيئة ولا أسرار في ملفّ العميل');
});

// ── ٦. حوافّ: بلا Notification API لا كسر ─────────────────────────────────────────────────────
test('٦. متصفّح بلا Notification: لا إشعار ولا شريط ولا كسر', async () => {
  const b = boot({ supported: false });
  assert.equal(b.win.mediaReadyNotify('image', true), false);
  b.win.mediaNotifyMaybeAsk();
  assert.ok(!b.body.children.length, 'لا شريط');
  b.win.mediaNotifySyncToggle();
  assert.equal(b.els.mediaNotifToggle.disabled, true, 'المفتاح معطَّل');
  assert.match(b.els.mediaNotifStatus.textContent, /رافض الإشعارات/, 'سبب التعطيل ظاهر');
  await b.win.fetch('/api/maha-image', { method: 'POST' }); // الالتفاف لا يرمي بلا Notification
  await tick();
});

// ── ٨. تبديل اللغة يعيد كتابة قسم «التنبيهات» وسطر الحالة (g13 settings-notifications) ─────────────────────────────
function sectionWithNodes() {
  const nodes = ['notifSectionLabel', 'mediaNotifLabel', 'mediaNotifHint'].map((k) => { const n = fakeEl('span'); n.attrs['data-media-notif-i18n'] = k; return n; });
  const sec = fakeEl('div'); sec.id = 'notifSection';
  sec.querySelectorAll = (q) => (q === '[data-media-notif-i18n]' ? nodes : []);
  return { sec, nodes };
}
test('٨. مراقب سمة lang: بعد التحويل en ← ar تصير العناوين وسطر الحالة (رافض) عربيّة', () => {
  const observers = [];
  const MO = function (fn) { const me = { fn, opts: null, target: null }; observers.push(me); this.observe = (t, opts) => { me.target = t; me.opts = opts; }; this.disconnect = () => {}; };
  const { sec, nodes } = sectionWithNodes();
  const b = boot({ lang: 'en', perm: 'denied', MO, section: sec });
  b.win.mediaNotifySyncToggle();
  assert.match(b.els.mediaNotifStatus.textContent, /blocked by the browser/, 'بالإنجليزيّ أوّلًا');
  const langObs = observers.find((x) => x.opts && x.opts.attributes && Array.isArray(x.opts.attributeFilter) && x.opts.attributeFilter.includes('lang'));
  assert.ok(langObs, 'مراقب على سمة lang في documentElement');
  assert.equal(langObs.target, b.document.documentElement);
  b.document.documentElement.lang = 'ar';
  langObs.fn([{ type: 'attributes', attributeName: 'lang' }]);
  assert.match(b.els.mediaNotifStatus.textContent, /رافض الإشعارات/, 'سطر الحالة تعرّب');
  assert.equal(nodes[0].textContent, '🔔 التنبيهات');
  assert.equal(nodes[1].textContent, 'تنبيه اكتمال الصور والفيديو');
  assert.match(nodes[2].textContent, /إذا طلعت من التطبيق/);
  // عنوان صفحة الإعدادات العلويّ تنسخه applyLanguage من h3 القسم قبل أن يعمل المراقب — فالعنوان يحمل مفتاح الحزمة أيضًا
  const h3 = (read('js/media-notify.js').match(/<h3 [^>]*data-media-notif-i18n="notifSectionLabel"[^>]*>/) || [''])[0];
  assert.match(h3, /data-i18n="notifSectionLabel"/, 'applyLanguage تترجم العنوان بمفتاح موجود بالـ١٤ لغة');
});

// ── ٩. القاموس المحلّيّ بالـ١٤ لغة، و«fil» لا يسقط إلى الإنجليزيّ ───────────────────────────────────────────────────
test('٩. STR: كلّ مفتاح بالـ١٤ لغة بنصّ غير فارغ، وtr تحلّ fil كاملة', () => {
  const src = read('js/media-notify.js');
  const lit = (src.match(/var STR = (\{[\s\S]*?\n  \});/) || [])[1];
  assert.ok(lit, 'القاموس المحلّيّ');
  const STR = new Function('return ' + lit)();
  const LANGS = ['ar', 'en', 'fr', 'hi', 'ur', 'bn', 'ne', 'id', 'fil', 'tr', 'zh', 'ru', 'es', 'ml'];
  const keys = Object.keys(STR.ar);
  assert.equal(keys.length, 10);
  for (const l of LANGS) {
    assert.ok(STR[l], 'لغة ' + l);
    for (const k of keys) assert.ok(typeof STR[l][k] === 'string' && STR[l][k].trim(), l + '.' + k);
    assert.deepEqual(Object.keys(STR[l]).sort(), keys.slice().sort(), l + ': المفاتيح نفسها');
  }
  const fil = boot({ lang: 'fil', perm: 'denied' });
  fil.win.mediaNotifySyncToggle();
  assert.equal(fil.els.mediaNotifStatus.textContent, STR.fil.mediaNotifDenied, 'fil (ثلاثة أحرف) لا يُقصّ إلى fi');
  const ur = boot({ lang: 'ur', perm: 'granted', hidden: true });
  ur.win.mediaReadyNotify('video', true);
  assert.equal(ur.made[0].opts.body, STR.ur.mediaNotifReadyVideo, 'الأردو بقاموسها');
});
