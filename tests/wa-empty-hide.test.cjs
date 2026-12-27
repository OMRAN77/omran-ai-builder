'use strict';
/* v-wa-empty-hide — تقييم الواجهة: «لوحة المعاينة فاضية وتاخذ ثلث شاشة الكمبيوتر». يشغّل كتلة v336 الحقيقيّة من app-05-ui.js
   على DOM مصغّر: اللوحة تُطوى ما دامت فارغة بلا كتابة في التخزين، وتنفرد وحدها حين يظهر فيها شيء، والأزرار اليدويّة كما كانت. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'js/app-05-ui.js'), 'utf8');
const A = SRC.indexOf('/* v336: طي/فتح لوحة الكود والمعاينة');
const B = SRC.indexOf('// ===== Theme & provider colors =====', A);

function boot({ mobile = false, stored = null } = {}) {
  const observers = [];
  const els = {};
  const cls = () => { const s = new Set(); return { add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c), toggle: (c, on) => { if (on === undefined) on = !s.has(c); on ? s.add(c) : s.delete(c); return on; } }; };
  const mk = (id, style = {}) => {
    const el = { id, style: Object.assign({ cssText: '' }, style), classList: cls(), attrs: {}, children: [], firstElementChild: null,
      setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); return c; }, insertBefore(c) { this.children.unshift(c); return c; } };
    if (id) els[id] = el; return el;
  };
  ['workarea', 'resizer2', 'tabs'].forEach((id) => mk(id));
  mk('emptyState'); mk('emptyStateSpinner', { display: 'none' }); mk('previewFrame', { display: 'none' });
  const pPrev = mk('panel-preview'); pPrev.classList.add('active'); const pCode = mk('panel-code');
  const store = new Map(); if (stored !== null) store.set('waCollapsed', stored);
  const html = { classList: cls() }; if (mobile) html.classList.add('mobile-ui');
  const body = mk(''); 
  const previewFrame = els.previewFrame;
  const ctx = {
    console, setTimeout: () => 0, window: { addEventListener() {} },
    t: (k) => k, __swallow: (e, tag) => { if (/wa-/.test(tag)) throw e; }, previewFrame, // شريط عارض الكود خارج الاختبار
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    MutationObserver: class { constructor(f) { this.f = f; observers.push(this); } observe() {} },
    document: {
      documentElement: html, body,
      getElementById: (id) => els[id] || null,
      createElement: () => mk(''),
      querySelectorAll: (s) => (s === '#panels > .panel' ? [pPrev, pCode] : []),
    },
  };
  ctx.window = Object.assign(ctx.window, {});
  vm.createContext(ctx);
  vm.runInContext(SRC.slice(A, B).replace(/window\./g, 'globalThis.'), ctx);
  const flush = () => observers.forEach((o) => o.f());
  const shown = () => !els.workarea.classList.contains('waCollapsed');
  return { els, ctx, store, flush, shown, pPrev, pCode, previewFrame };
}

test('١. الكمبيوتر بلا محتوى: اللوحة مطويّة من الإقلاع، والتخزين لا يُلمس', () => {
  assert.ok(A > 0 && B > A);
  const r = boot({ stored: '0' });
  assert.equal(r.shown(), false);
  assert.equal(r.store.get('waCollapsed'), '0', 'تفضيل المستخدم كما هو');
});

test('٢. يظهر شيء (كود/صورة، مؤشّر بناء، تبويب آخر) ← تنفرد وحدها، ويرجع الفراغ ← تُطوى', () => {
  const r = boot({ stored: '0' });
  r.els.emptyState.style.display = 'none'; r.flush();
  assert.equal(r.shown(), true, 'كود أو صورة');
  r.els.emptyState.style.display = 'flex'; r.flush();
  assert.equal(r.shown(), false, 'محادثة جديدة فارغة');
  r.els.emptyStateSpinner.style.display = 'block'; r.flush();
  assert.equal(r.shown(), true, 'مؤشّر البناء ظاهر');
  r.els.emptyStateSpinner.style.display = 'none'; r.flush();
  assert.equal(r.shown(), false);
  r.pPrev.classList.remove('active'); r.pCode.classList.add('active'); r.flush();
  assert.equal(r.shown(), true, 'تبويب الكود');
  r.pCode.classList.remove('active'); r.pPrev.classList.add('active'); r.flush();
  r.previewFrame._imageView = true; r.flush();
  assert.equal(r.shown(), true, 'صورة في المعاينة');
  assert.equal(r.store.get('waCollapsed'), '0', 'الطيّ والفرد التلقائيّان لا يكتبان');
});

test('٣. زرّ الفتح اليدويّ يثبّتها للجلسة، وزرّ الطيّ اليدويّ يبقى مطويًّا ولو جاء محتوى', () => {
  const r = boot({ stored: '0' });
  const reopen = r.ctx.document.body.children.find((c) => c.id === 'waReopen');
  const collapse = r.els.tabs.children.find((c) => c.id === 'waCollapseBtn');
  reopen.onclick(); r.flush();
  assert.equal(r.shown(), true, 'فتحها بنفسه وهي فارغة: تبقى');
  collapse.onclick();
  assert.equal(r.store.get('waCollapsed'), '1');
  r.els.emptyState.style.display = 'none'; r.flush();
  assert.equal(r.shown(), false, 'طواها بنفسه: لا تنفرد وحدها');
  r.ctx.waAutoExpand();
  assert.equal(r.shown(), true, 'waAutoExpand (كود جديد، الملفات، الكود المقروء) يفردها كما كان');
});

test('٤. الجوّال لا يُلمس', () => {
  const r = boot({ mobile: true, stored: '0' });
  r.flush();
  assert.equal(r.shown(), true);
});
