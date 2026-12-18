'use strict';
// v-room-app-look + v-room-swipe-back (لقطة المالك ١٨ ديسمبر: «في غرفة الربع الالوان غير مطابقة الثيمات ولا الالوان ولا نفس الي في التطبيق
//   السحب الرجوع الي الصفحه الي قبلها»):
//   ١) الغرفة تأخذ مظهر التطبيق المحفوظ على الجهاز (aiapp_mode، aiapp_bgimg) بملفّات التطبيق نفسها، لا ألوانها المكتوبة القديمة.
//   ٢) سحبة يمين (إصبع أو فأرة) أو Esc ترجع لقائمة الأدوات التي فيها زرّ الغرفة، ولا تقطع مكالمة جارية أبدًا.
// السكربتان الحقيقيّان من room.html يجريان في vm بمستند مزيّف.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const html = read('room.html');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const bootSrc = scripts.find((s) => s.includes('window.__roomBack = back'));
const swipeSrc = scripts.find((s) => s.includes('omranSwipeSettle'));

function classList() {
  const set = new Set();
  return { set, add: (...c) => c.forEach((x) => set.add(x)), remove: (...c) => c.forEach((x) => set.delete(x)), contains: (c) => set.has(c),
    toggle: (c, on) => (on ? set.add(c) : set.delete(c)) };
}
function boot({ store = {}, referrer = '', search = '', mobile = false, scene = '' } = {}) {
  const attrs = {}, props = {};
  const h = { classList: classList(), setAttribute: (k, v) => { attrs[k] = v; }, style: { setProperty: (k, v) => { props[k] = v; } } };
  const win = {};
  const ctx = {
    window: win, document: { documentElement: h, referrer }, location: { origin: 'https://app.test', search }, URL,
    localStorage: { getItem: (k) => (k in store ? store[k] : null) },
    matchMedia: () => ({ matches: mobile }), getComputedStyle: () => ({ getPropertyValue: () => scene }), JSON, String, encodeURIComponent,
  };
  win.matchMedia = ctx.matchMedia;
  vm.runInNewContext(bootSrc, ctx);
  return { cls: [...h.classList.set].sort(), attrs, props, back: win.__roomBack, bg: win.__roomBgUrl };
}
const bg = (o) => ({ aiapp_bgimg: JSON.stringify(o) });
// إصدار صور الشاشة يُقرأ من التطبيق (BG_VER في js/app-25-خلفيات.js) — الغرفة والتطبيق يطلبان الملفّ نفسه
const BG_VER = (read('js/app-25-خلفيات.js').match(/var BG_VER = (\d+);/) || [])[1];

test('الرجوع: من التطبيق لقائمة الأدوات، ومن رابط مباشر أو من شريط الترحيب أو غرفة أخرى للرئيسيّة', () => {
  assert.equal(boot({ referrer: 'https://app.test/' }).back, '/?tools=1');
  assert.equal(boot({ referrer: '' }).back, '/');
  assert.equal(boot({ referrer: 'https://wa.me/x' }).back, '/');
  assert.equal(boot({ referrer: 'https://app.test/room?r=1' }).back, '/');
  assert.equal(boot({ referrer: 'https://app.test/', search: '?welcome=1' }).back, '/');
});

test('المظهر: الوضع الفاتح، والثيم، والخشبيّ، والمشهد — كما يطبّقها التطبيق', () => {
  assert.equal(boot({ store: { aiapp_mode: 'light' } }).attrs['data-mode'], 'light');
  assert.deepEqual(boot().cls, []);      // بلا اختيار: داكن التطبيق الافتراضيّ
  assert.deepEqual(boot({ store: bg({ ملف: 'ثيم:غروب', ثيم: 'sunset', لون: '#7a4a5a', فاتحة: false }), scene: 'url(x)' }).cls,
    ['bgimg', 'bgimg-dark', 'skin', 'skin-scene', 'skin-sunset']);
  assert.deepEqual(boot({ store: bg({ ملف: 'ثيم:رخام', ثيم: 'marble', لون: '#111112' }) }).cls, ['bgimg', 'bgimg-dark', 'skin', 'skin-marble']);
  assert.deepEqual(boot({ store: bg({ ملف: 'ثيم:خشبي', ثيم: 'wood', لون: '#ece3d3', فاتحة: true }) }).cls, ['bgimg', 'bgimg-light', 'skin-wood']);
  assert.deepEqual(boot({ store: bg({ ملف: 'ثيم:x', ثيم: 'a"b<c' }) }).cls, ['bgimg', 'bgimg-dark', 'skin', 'skin-abc']);      // اسم ثيم ملوّث لا يدخل الصنف
});

test('صورة الشاشة: نسخة الحاسوب على الحاسوب فقط، وصورة الجهاز من خزنتها، ولون مغشوش لا يمرّ', () => {
  const w = { ملف: '038-بحيرة-جليدية.jpg', لون: '#35799c', فاتحة: false, حاسوب: true };
  const pc = boot({ store: bg(w) });
  assert.ok(BG_VER, 'BG_VER');
  assert.equal(decodeURIComponent(pc.bg), '/assets/خلفيات/حاسوب/038-بحيرة-جليدية.jpg' + '?v=' + BG_VER);
  assert.equal(pc.props['--bgimg-tint'], '#35799c');
  assert.deepEqual(pc.cls, ['bgimg', 'bgimg-dark']);
  const ph = boot({ store: bg(w), mobile: true });
  assert.equal(decodeURIComponent(ph.bg), '/assets/خلفيات/038-بحيرة-جليدية.jpg' + '?v=' + BG_VER);
  assert.ok(ph.cls.includes('mobile-ui'));
  assert.equal(boot({ store: bg({ ...w, لون: 'red;x:1' }) }).props['--bgimg-tint'], '#000');
  const mine = { ...bg({ ملف: 'custom:k1', لون: '#ffffff', فاتحة: true }), aiapp_bgimg_custom: JSON.stringify([{ id: 'k1', data: 'data:image/jpeg;base64,AA' }]) };
  const c = boot({ store: mine });
  assert.equal(c.bg, 'data:image/jpeg;base64,AA');
  assert.deepEqual(c.cls, ['bgimg', 'bgimg-light']);
  const gone = boot({ store: { ...mine, aiapp_bgimg_custom: '[]' } });      // صورة حُذفت من الجهاز: بلا خلفيّة كالتطبيق
  assert.equal(gone.bg, undefined);
  assert.deepEqual(gone.cls, []);
  assert.deepEqual(boot({ store: { aiapp_bgimg: '{bad' } }).cls, []);
});

test('ملفّات المظهر هي ملفّات التطبيق بالإصدار نفسه، ولا ألوان مكتوبة قديمة', () => {
  const index = read('index.html');
  for (const f of ['خلفيات', 'ثيم-خشبي', 'ثيمات']) {
    const v = (index.match(new RegExp('css/' + f + '\\.css\\?v=(\\d+)')) || [])[1];
    assert.ok(v, f);
    assert.ok(html.includes('href="/css/' + f + '.css?v=' + v + '"'), f + ' في الغرفة بإصدار التطبيق ' + v);
  }
  assert.ok(/<div id="bgImgLayer"><\/div>/.test(html), 'طبقة صورة الشاشة كالتطبيق');
  assert.doesNotMatch(html, /#090a0d|#d4af37/i, 'الألوان القديمة المكتوبة');
  assert.match(html, /button \{[^}]*background: var\(--btn\)/, 'الزرّ بذهب التطبيق أو زرّ الثيم');
});

function swipeRig({ live = false, focus = null } = {}) {
  const on = {}, body = { classList: classList(), style: {} };
  const win = { innerWidth: 1000, __roomBack: '/?tools=1', __roomLive: live, getSelection: () => null };
  const loc = { href: '/room' };
  const timers = [];
  const doc = {
    body, documentElement: { classList: classList() }, activeElement: focus,
    head: { appendChild() {} }, createElement: () => ({}),
    addEventListener: (t, f) => { (on[t] = on[t] || []).push(f); },
  };
  let now = 1000;
  const ctx = { window: win, document: doc, location: loc, setTimeout: (f) => timers.push(f), getComputedStyle: () => ({}),
    Date: { now: () => now }, Math, String };
  vm.runInNewContext(swipeSrc, ctx);
  const fire = (t, e) => (on[t] || []).forEach((f) => f(Object.assign({ target: body, preventDefault() {}, stopPropagation() {} }, e)));
  const touch = (x) => ({ touches: [{ clientX: x, clientY: 300 }], changedTouches: [{ clientX: x, clientY: 300 }] });
  return {
    loc, body, win,
    drag(from, to, ms = 600) {
      fire('touchstart', touch(from));
      for (let x = from + 20; x <= to; x += 20) fire('touchmove', touch(x));
      now += ms; fire('touchend', { touches: [], changedTouches: [{ clientX: to, clientY: 300 }] });
      timers.splice(0).forEach((f) => f());
    },
    mouse(from, to, ms = 600) {
      fire('mousedown', { button: 0, clientX: from, clientY: 300 });
      for (let x = from + 20; x <= to; x += 20) fire('mousemove', { clientX: x, clientY: 300 });
      now += ms; fire('mouseup', { clientX: to, clientY: 300 });
      timers.splice(0).forEach((f) => f());
    },
    key(k) { fire('keydown', { key: k, defaultPrevented: false }); },
  };
}

test('السحب: يمين بعد ثلث العرض أو نفضة سريعة يرجع، القصير والعموديّ لا', () => {
  let r = swipeRig(); r.drag(100, 200); assert.equal(r.loc.href, '/room', 'سحبة بطيئة قصيرة');
  r = swipeRig(); r.drag(100, 500); assert.equal(r.loc.href, '/?tools=1', 'بعد ثلث العرض');
  r = swipeRig(); r.drag(100, 200, 150); assert.equal(r.loc.href, '/?tools=1', 'نفضة سريعة');
  r = swipeRig(); r.drag(500, 100); assert.equal(r.loc.href, '/room', 'يسار لا يرجع');
  r = swipeRig(); r.mouse(100, 600); assert.equal(r.loc.href, '/?tools=1', 'بالفأرة على الحاسوب');
  r = swipeRig(); r.key('Escape'); assert.equal(r.loc.href, '/?tools=1', 'Esc على الحاسوب');
  let blurred = false;
  r = swipeRig({ focus: { tagName: 'INPUT', blur: () => { blurred = true; } } }); r.key('Escape');
  assert.equal(r.loc.href, '/room'); assert.ok(blurred, 'Esc في حقل يخرج من الحقل أوّلًا');
});

test('المكالمة الجارية لا تُقطع بإيماءة: الصفحة تتبع قليلًا وترجع، وEsc لا يفعل شيئًا', () => {
  const r = swipeRig({ live: true });
  r.drag(100, 900); assert.equal(r.loc.href, '/room');
  r.drag(100, 300, 100); assert.equal(r.loc.href, '/room');
  r.mouse(100, 900); assert.equal(r.loc.href, '/room');
  r.key('Escape'); assert.equal(r.loc.href, '/room');
  assert.equal(r.body.style.transform, '', 'رجعت مكانها');
  assert.match(html, /window\.__roomLive = role === 'host' \|\| role === 'guest' \|\| peers\.size > 0;/, 'draw() يعلن المكالمة');
});
