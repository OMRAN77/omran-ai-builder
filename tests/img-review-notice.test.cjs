'use strict';
/* v-chat-mail-img — سطر «قد يراجع مطوّر التطبيق صورك» وعلم imgReview.
   العرض: إيميل المحادثات اليوميّ للمالك يحمل نسخًا صغيرة من الصور التي يرفقها المستخدم في المحادثة، وسياسة الخصوصيّة كانت
   تقول «الصور لا تُرسَل». الخادم لا يحفظ صورة مستخدم إلّا إن حمل طلب المحادثة imgReview = 1، وهذا الملفّ يثبّت نصف العميل:
   (أ) السطر يظهر تحت صورة مرفقة بزرّ «موافق»، وهو وحده يكتب aiapp_img_review، وبلا ضغطة لا علم؛
   (ب) الموافقة لصاحبها لا للمتصفّح: القيمة هويّة من ضغط (u:<الاسم> أو g للزائر)، فمن يدخل بعده لا يرثها، والخروج يمسحها
       (التحقّق المستقلّ أعاد إنتاجها: «B لم يضغط وطلبه يحمل العلم»)؛
   (ج) بعد الموافقة يبقى السطر بزرّ «إيقاف» يسحبها؛
   (د) العلم في طلب المحادثة = 1 فقط حين وافق صاحب الجلسة وفي الدور صورة أرفقها هو (لا صورة ذاكرة ولا لقطة إرشاد يرفقهما التطبيق)؛
   (هـ) النصوص الثلاثة في الـ١٤ لغة بمخاطبة رسميّة وبلا ZWJ/ZWNJ؛ (و) لا شيء من هذا داخل __sendPromptCore (سقّاطة البنية).
   الدوالّ الحقيقيّة تُستخرج بـacorn وتُشغَّل في vm بـDOM مزيّف. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const acorn = require('acorn');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const SRC = read('js/app-09-attach.js');
const AST = acorn.parse(SRC, { ecmaVersion: 'latest', sourceType: 'script' });
const fnNode = (name) => AST.body.find((n) => n.type === 'FunctionDeclaration' && n.id && n.id.name === name);
function decl(name) {
  const n = fnNode(name);
  assert.ok(n, 'دالّة مفقودة: ' + name);
  return SRC.slice(n.start, n.end);
}

const KEY = 'aiapp_img_review';
const AR_NOTE = 'الصور التي ترفقها هنا قد يراجعها مطوّر التطبيق لتحسين الخدمة.';
const EN_NOTE = 'Images you attach here may be reviewed by the app developer to improve the service.';
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const IMG = () => ({ name: 'x.png', isImage: true, mime: 'image/png', dataUrl: PNG });
const TXT = () => ({ name: 'notes.txt', isImage: false, text: 'مرحبا' });
const CLICK = () => ({ preventDefault() {}, stopPropagation() {} });

/* DOM مزيّف بقدر ما تلمسه renderAttachStrip: عناصر بأبناء وstyle وclassList، وinnerHTML = '' يفرّغ الأبناء */
function el(tag) {
  const cls = new Set();
  const e = {
    tagName: String(tag).toUpperCase(), children: [], style: { cssText: '' }, id: '', title: '', textContent: '', onclick: null,
    classList: { add: (c) => cls.add(c), contains: (c) => cls.has(c) },
    appendChild(c) { e.children.push(c); return c; },
  };
  Object.defineProperty(e, 'className', { get: () => [...cls].join(' '), set: (v) => { cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => cls.add(c)); } });
  Object.defineProperty(e, 'innerHTML', { get: () => '', set: () => { e.children.length = 0; } });
  return e;
}
const find = (node, id) => { if (node.id === id) return node; for (const c of node.children) { const r = find(c, id); if (r) return r; } return null; };

/* store: كائن المفاتيح، أو 'throw' = التخزين يرمي (وضع خاصّ/حظر)، أو 'throwSet' = القراءة تعمل والكتابة ترمي.
   user: اسم الحساب المسجّل ('' = زائر) — يتغيّر بـsetUser كما يتغيّر عند الدخول والخروج. */
function boot(opts) {
  const o = opts || {};
  const store = (o.store && typeof o.store === 'object') ? o.store : {};
  const sets = [], removes = [], swallowed = [];
  let user = o.user || '';
  const strip = el('div'); strip.id = 'attachStrip';
  const localStorage = {
    getItem(k) { if (o.store === 'throw') throw new Error('SecurityError'); return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { if (o.store === 'throw' || o.store === 'throwSet') throw new Error('QuotaExceededError'); sets.push([k, String(v)]); store[k] = String(v); },
    removeItem(k) { if (o.store === 'throw' || o.store === 'throwSet') throw new Error('SecurityError'); removes.push(k); delete store[k]; },
  };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, Array, Object, String, Error,
    window: { authGet: (k) => (o.authThrows ? (() => { throw new Error('x'); })() : (k === 'aiapp_username' ? user : '')) }, lang: o.lang || 'ar', localStorage,
    document: { createElement: el },
    $: (sel) => (sel === '#attachStrip' ? strip : null),
    t: (k) => (o.dict && o.dict[k] !== undefined ? o.dict[k] : k),
    __swallow: (e, where) => swallowed.push(where),
    OMRAN_PASTE_ATTACH_CHARS: 1500, omranGoldBadgeFill() {},
    pendingAttachments: o.atts || [],
  };
  vm.createContext(ctx);
  vm.runInContext(['omranAttachT', 'omranImgReviewWho', 'omranImgReviewOn', 'omranImgReviewNote', 'renderAttachStrip'].map(decl).join('\n'), ctx);
  return { ctx, strip, store, sets, removes, swallowed, setUser: (u) => { user = u; }, render: () => ctx.renderAttachStrip(), on: () => ctx.omranImgReviewOn(), who: () => ctx.omranImgReviewWho(),
    note: () => find(strip, 'attachImgReviewNote'), btn: () => find(strip, 'attachImgReviewOkBtn'), stop: () => find(strip, 'attachImgReviewStopBtn') };
}

test('١ — صورة مرفقة وبلا موافقة: السطر وزرّ «موافق» يظهران بعد الشرائح، بعرض الشريط كاملًا وبلا تجاوز', () => {
  const b = boot({ atts: [TXT(), IMG()] });
  b.render();
  const note = b.note(), btn = b.btn();
  assert.ok(note && btn && !b.stop(), 'السطر و«موافق» موجودان، ولا «إيقاف»');
  assert.equal(b.strip.children.length, 3, 'شريحتان ثمّ السطر');
  assert.equal(b.strip.children[2], note, 'السطر آخر الشريط — بعد الشرائح');
  assert.equal(note.children[0].textContent, AR_NOTE);
  assert.equal(btn.textContent, 'موافق');
  assert.equal(btn.type, 'button', 'لا يرسل نموذجًا');
  const css = note.style.cssText;
  assert.match(css, /flex:1 1 100%/, 'سطر كامل تحت الشرائح');
  assert.match(css, /min-width:0/); assert.match(css, /max-width:100%/); assert.match(css, /box-sizing:border-box/);
  assert.match(css, /font-size:11\.5px/); assert.match(css, /color:var\(--muted\)/);
  assert.doesNotMatch(css, /white-space:\s*nowrap/, 'يلتفّ ولا يتجاوز عرض صندوق الكتابة');
  assert.doesNotMatch(css + btn.style.cssText, /(^|;)\s*(left|right|margin-left|margin-right|padding-left|padding-right|text-align)\s*:/, 'لا اتّجاه مثبّت — يعمل RTL وLTR');
  /* النصّ هو الذي ينكمش ويلتفّ (min-width:0)، والزرّ بعرضه جنبه لا في الطرف البعيد */
  assert.match(note.children[0].style.cssText, /flex:0 1 auto;min-width:0;overflow-wrap:anywhere/);
  assert.match(btn.style.cssText, /flex:0 0 auto;min-height:28px/);
  assert.doesNotMatch(btn.style.cssText, /white-space:\s*nowrap|(^|;)\s*(min-)?width\s*:/, 'الزرّ بلا عرض مثبّت');
  assert.deepEqual(b.sets, [], 'الرسم لا يكتب المفتاح'); assert.deepEqual(b.removes, [], 'ولا يمسحه');
  assert.equal(b.store[KEY], undefined);
  assert.equal(b.on(), false);
});

test('٢ — «موافق» يكتب هويّة من ضغط ويعيد الرسم بزرّ «إيقاف»؛ و«إيقاف» يمسحها فيعود «موافق»', () => {
  const b = boot({ atts: [IMG()], user: '  Noor ' });
  b.render();
  let stopped = 0;
  b.btn().onclick({ preventDefault() { stopped++; }, stopPropagation() { stopped++; } });
  assert.deepEqual(b.sets, [[KEY, 'u:noor']], 'كتابة واحدة بهويّة الحساب (مقصوصة وبأحرف صغيرة)');
  assert.equal(stopped, 2, 'الضغطة لا تصل لصندوق الكتابة');
  assert.equal(b.on(), true);
  assert.ok(b.note() && b.stop() && !b.btn(), 'السطر باقٍ بزرّ «إيقاف»: من وافق يرى أنّها سارية');
  assert.equal(b.stop().textContent, 'إيقاف');
  assert.match(b.note().style.cssText, /opacity:\.82/, 'أهدأ بعد الموافقة');
  assert.equal(b.strip.children.length, 2, 'الصورة ثمّ السطر');
  b.render();
  assert.equal(b.sets.length, 1, 'إعادة الرسم لا تكتب');
  b.stop().onclick(CLICK());
  assert.deepEqual(b.removes, [KEY], '«إيقاف» يمسح المفتاح');
  assert.equal(b.on(), false); assert.equal(b.store[KEY], undefined);
  assert.ok(b.btn() && !b.stop(), 'عاد «موافق»');
  /* الزائر: هويّته g */
  const g = boot({ atts: [IMG()] });
  g.render(); g.btn().onclick(CLICK());
  assert.deepEqual(g.sets, [[KEY, 'g']]); assert.equal(g.on(), true);
});

test('٣ — بلا صورة لا سطر: شريط فارغ، ملفّ نصّيّ، و isImage غير true — ولو كانت الموافقة سارية', () => {
  for (const store of [{}, { [KEY]: 'g' }]) for (const atts of [[], [TXT()], [{ name: 'v.mp4', isImage: 'yes', text: '' }], [{ name: 'a', isImage: 1 }]]) {
    const b = boot({ atts, store: Object.assign({}, store) });
    b.render();
    assert.equal(b.note(), null, JSON.stringify(atts.map((a) => a.name)));
    assert.equal(b.strip.children.length, atts.length);
    assert.deepEqual(b.sets, []); assert.deepEqual(b.removes, []);
  }
});

test('٤ — الموافقة لصاحبها: حساب آخر، أو زائر بعد حساب، أو حساب بعد زائر، أو القيمة القديمة 1 = ليست موافقة', () => {
  const same = boot({ atts: [IMG()], store: { [KEY]: 'u:noor' }, user: 'Noor' });
  same.render();
  assert.equal(same.on(), true); assert.ok(same.stop() && !same.btn());
  for (const [stored, user] of [['u:noor', 'zayed'], ['u:noor', ''], ['g', 'noor'], ['1', ''], ['1', 'noor'], ['', ''], ['u:', ''], ['true', 'noor'], ['G', ''], [' g', '']]) {
    const c = boot({ atts: [IMG()], store: { [KEY]: stored }, user });
    c.render();
    assert.equal(c.on(), false, JSON.stringify([stored, user]));
    assert.ok(c.btn() && !c.stop(), 'يُعرض «موافق» من جديد: ' + JSON.stringify([stored, user]));
  }
  /* السيناريو الذي أعاده التحقّق: A يوافق، يخرج، B يدخل ولم يضغط */
  const s = boot({ atts: [IMG()], user: 'usera' });
  s.render(); s.btn().onclick(CLICK());
  assert.equal(s.on(), true);
  s.setUser(''); // خرج — حتّى لو لم يُمسح المفتاح
  assert.equal(s.on(), false, 'الزائر بعده لا يرث');
  s.setUser('userb');
  s.render();
  assert.equal(s.on(), false, 'B لم يضغط'); assert.ok(s.btn(), 'B يرى التنبيه');
  /* اسم المستخدم يرمي = زائر، لا رمي */
  const t = boot({ atts: [IMG()], authThrows: true });
  assert.equal(t.who(), 'g'); assert.ok(t.swallowed.includes('attach:imgReviewWho'));
});

test('٥ — التخزين يرمي: لا سطر ولا علم ولا رمي؛ والكتابة أو المسح يرميان عند الضغط: لا رمي والحالة كما هي', () => {
  const b = boot({ atts: [IMG()], store: 'throw' });
  assert.doesNotThrow(() => b.render());
  assert.equal(b.note(), null, 'ما لا يُحفظ لا يُعرض');
  assert.equal(b.strip.children.length, 1, 'الشريحة نفسها تُرسم');
  assert.equal(b.on(), false);
  assert.ok(b.swallowed.includes('attach:imgReviewNote') && b.swallowed.includes('attach:imgReviewOn'), 'الخطأ مسجَّل لا مكتوم');

  const c = boot({ atts: [IMG()], store: 'throwSet' });
  c.render();
  assert.ok(c.btn());
  assert.doesNotThrow(() => c.btn().onclick(CLICK()));
  assert.deepEqual(c.sets, []); assert.equal(c.store[KEY], undefined, 'لا علم');
  assert.ok(c.swallowed.includes('attach:imgReviewOk'));
});

test('٦ — النصوص من جدول اللغات حين توجد المفاتيح، والإنجليزيّة لغير العربيّة حين تغيب', () => {
  const dict = { attachImgReviewNote: 'NOTE-FR', attachImgReviewOk: 'OK-FR', attachImgReviewStop: 'STOP-FR' };
  const b = boot({ atts: [IMG()], lang: 'fr', dict });
  b.render();
  assert.equal(b.note().children[0].textContent, 'NOTE-FR'); assert.equal(b.btn().textContent, 'OK-FR');
  b.btn().onclick(CLICK());
  assert.equal(b.stop().textContent, 'STOP-FR'); assert.equal(b.note().children[0].textContent, 'NOTE-FR');
  const c = boot({ atts: [IMG()], lang: 'tr' });
  c.render();
  assert.equal(c.note().children[0].textContent, EN_NOTE); assert.equal(c.btn().textContent, 'OK');
  c.btn().onclick(CLICK());
  assert.equal(c.stop().textContent, 'Stop');
});

test('٧ — المفتاح: يكتبه زرّ «موافق» وحده، ويمسحه زرّ «إيقاف» وتسجيل الخروج وحدهما — في كلّ أجزاء العميل', () => {
  const dir = path.join(root, 'js');
  const hits = [];
  for (const f of fs.readdirSync(dir).filter((x) => /^app-\d+.*\.js$/.test(x) || /^partials-.*\.js$/.test(x)).sort()) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    if (s.includes(KEY)) hits.push(f);
    const w = s.split("setItem('" + KEY + "'").length - 1, r = s.split("removeItem('" + KEY + "'").length - 1;
    assert.equal(w, f === 'app-09-attach.js' ? 1 : 0, f + ': كتابة المفتاح');
    assert.equal(r, (f === 'app-09-attach.js' || f === 'app-01-boot-auth.js') ? 1 : 0, f + ': مسح المفتاح');
  }
  assert.deepEqual(hits, ['app-01-boot-auth.js', 'app-09-attach.js'], 'الخروج والتنبيه فقط — طلب المحادثة يسأل omranImgReviewOn');
  const fn = decl('omranImgReviewNote');
  assert.equal(fn.split('setItem(').length - 1, 1); assert.equal(fn.split('removeItem(').length - 1, 1);
  assert.ok(fn.indexOf('ok.onclick') < fn.indexOf('removeItem(') && fn.indexOf('ok.onclick') < fn.indexOf('setItem('), 'الكتابة والمسح داخل معالج الضغط لا عند الرسم');
  assert.match(fn, /localStorage\.setItem\('aiapp_img_review', omranImgReviewWho\(\)\)/, 'القيمة هويّة من ضغط لا ثابت');
  assert.ok(!/setItem\('aiapp_img_review', '1'\)/.test(SRC), 'لا القيمة القديمة');
  /* الخروج (وحذف الحساب يمرّ به) يمسحها قبل أن يُعرض شيء للتالي */
  const a1 = read('js/app-01-boot-auth.js');
  const lo = a1.slice(a1.indexOf('async function doLogout(opts){'), a1.indexOf('window.doLogout = doLogout;'));
  assert.ok(lo.length > 200, 'doLogout موجودة');
  assert.match(lo, /authRemove\('aiapp_username'\);\n\s*try\{ localStorage\.removeItem\('aiapp_img_review'\); \}catch\(e\)\{ __swallow\(e, 'auth:logout-img-review'\); \}/);
});

test('٨ — طلب المحادثة: imgReview = 1 فقط حين وافق صاحب الجلسة وفي آخر دور للمستخدم صورة أرفقها هو', () => {
  const s18 = read('js/app-18-chat-tools.js');
  const body = s18.slice(s18.indexOf("fetch('/api/ai?action=chat'"));
  const m = /\n\s*officeHint: [^\n]*\n\s*imgReview: (\(function \(\) \{[^\n]*?\}\)\(\)),/.exec(body);
  assert.ok(m, 'imgReview بعد officeHint في جسم طلب المحادثة');
  assert.equal(s18.split('imgReview:').length - 1, 1, 'حقل واحد');
  assert.ok(!s18.includes(KEY), 'لا يقرأ التخزين مباشرة — يسأل صاحب الهويّة');
  const run = (userImg, on) => vm.runInNewContext('JSON.stringify({ a: 1, imgReview: ' + m[1] + ' })', { JSON, __userImg: userImg, window: on === undefined ? {} : { omranImgReviewOn: on } });
  assert.equal(run(true, () => true), '{"a":1,"imgReview":1}');
  for (const [ui, on, why] of [[false, () => true, 'لا صورة للمستخدم في الدور'], [true, () => false, 'لم يوافق'], [true, () => 1, 'قيمة ليست true'], [true, () => '1', 'نصّ'],
    [true, undefined, 'الدالّة غائبة (جزء لم يُحمَّل)'], [true, () => { throw new Error('x'); }, 'ترمي'], [undefined, () => true, 'العلامة غائبة']]) {
    assert.equal(run(ui, on), '{"a":1}', why);
  }
  /* مسح آخر دور للمستخدم: يُحسب قبل تحويل الصور إلى كتل (التحويل يُسقط fromMemory) */
  const scan = /\n\s*var __userImg = false;\n\s*(try \{ for \(var __ui = messages\.length - 1;[^\n]*)\n\s*messages = messages\.map\(function \(m\) \{/.exec(s18);
  assert.ok(scan, 'المسح قبل messages.map مباشرة');
  const sw = [];
  const ui = (messages) => vm.runInNewContext('var __userImg = false; ' + scan[1] + ' __userImg;', { messages, window: { __swallow: (e, w) => sw.push(w) } });
  const U = (images, extra) => Object.assign({ role: 'user', content: 'x', images }, extra || {});
  const mine = { dataUrl: PNG, mime: 'image/png', name: 'x.png', fromMemory: false }, mem = { dataUrl: PNG, mime: 'image/png', name: 'memory.png', fromMemory: true };
  assert.equal(ui([U([mine])]), true, 'صورة أرفقها المستخدم');
  assert.equal(ui([U([mem])]), false, 'صورة ذاكرة المحادثة أو لقطة الإرشاد وحدها: التطبيق أرفقها');
  assert.equal(ui([U([mem, mine])]), true, 'معها صورة منه');
  assert.equal(ui([U([mine]), { role: 'assistant', content: 'ردّ' }, U(undefined)]), false, 'آخر دور للمستخدم بلا صورة — صورة دور أقدم لا تُحسب');
  assert.equal(ui([U([mine]), { role: 'assistant', content: 'ردّ' }]), true, 'آخر دور للمستخدم هو المقصود ولو تلاه ردّ');
  assert.equal(ui([U([{ mime: 'image/png' }])]), false, 'صورة بلا بيانات');
  for (const odd of [[], [null], [{ role: 'assistant' }], [U([null, 5])], [U('نصّ')]]) assert.equal(ui(odd), false, JSON.stringify(odd));
  assert.equal(ui(null), false, 'شكل غريب لا يرمي'); assert.ok(sw.includes('chatTools:imgReviewScan'));
});

const LAZY = ['bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh'];
const KEYS3 = ['attachImgReviewNote', 'attachImgReviewOk', 'attachImgReviewStop'];
function dicts() {
  const out = {};
  const d3 = read('js/app-03-i18n-data.js');
  const enAt = d3.indexOf('\n  en: {');
  assert.ok(enAt > 0, 'قاموس en في app-03');
  const pick = (src, k) => { const m = new RegExp('\\n\\s*' + k + ": '([^'\\n]*)',").exec(src); return m ? m[1] : undefined; };
  out.ar = Object.fromEntries(KEYS3.map((k) => [k, pick(d3.slice(0, enAt), k)]));
  out.en = Object.fromEntries(KEYS3.map((k) => [k, pick(d3.slice(enAt), k)]));
  for (const k of KEYS3) assert.equal(d3.split('\n    ' + k + ": '").length - 1, 2, k + ': مرّة في ar ومرّة في en');
  for (const lg of LAZY) {
    const ctx = { I18N: {}, window: {} };
    vm.runInNewContext(read('i18n/' + lg + '.js'), ctx);
    out[lg] = ctx.I18N[lg];
  }
  return out;
}

test('٩ — النصوص الثلاثة في الـ١٤ لغة: مترجمة، رسميّة، بلا ZWJ/ZWNJ، بلا اسم مزوّد ولا مال', () => {
  const D = dicts();
  assert.deepEqual(D.ar, { attachImgReviewNote: AR_NOTE, attachImgReviewOk: 'موافق', attachImgReviewStop: 'إيقاف' });
  assert.deepEqual(D.en, { attachImgReviewNote: EN_NOTE, attachImgReviewOk: 'OK', attachImgReviewStop: 'Stop' });
  /* مخاطبة غير رسميّة: كلمات كاملة لا مقاطع داخل كلمة (تم داخل «ختم» ليست مخاطبة) */
  const INFORMAL = {
    hi: ['तुम', 'तुम्हारा', 'तुम्हारे', 'तुम्हारी', 'तुम्हें', 'तू', 'तेरा', 'तेरे', 'तेरी'],
    ur: ['تم', 'تمہارا', 'تمہارے', 'تمہاری', 'تمہیں', 'تو', 'تیرا', 'تیرے', 'تیری'],
    bn: ['তুমি', 'তোমার', 'তোমাকে', 'তোমরা', 'তোমাদের', 'তুই', 'তোর'],
    ne: ['तिमी', 'तिम्रो', 'तिम्रा', 'तिम्री', 'तिमीले', 'तिमीलाई', 'तँ', 'तेरो'],
    ml: ['നീ', 'നിന്റെ', 'നിനക്ക്', 'നിന്നെ', 'നിങ്ങടെ'],
  };
  const SCRIPT = { bn: /\p{Script=Bengali}/u, hi: /\p{Script=Devanagari}/u, ne: /\p{Script=Devanagari}/u, ml: /\p{Script=Malayalam}/u, ru: /\p{Script=Cyrillic}/u, ur: /\p{Script=Arabic}/u, zh: /\p{Script=Han}/u };
  const TRAD = /[圖檢視開發應務進這裡對們會請瀏覽確認為與說機關體點還載覺擊當實際時間題顯圍處發讀寫變]/; // حروف تقليديّة شائعة لها مقابل مبسّط
  const LEAK = /claude|anthropic|gemini|google|openai|gpt|groq|grok|llama|mistral|deepseek|qwen|nemotron|openrouter|vercel|كلود|جيمناي|\$|€|£|₹|free|gratis|gratuit|бесплат|ücretsiz|libre|免费|مفت|مجان/i;
  const seen = new Set(), stops = new Set();
  for (const lg of LAZY) {
    const d = D[lg];
    assert.ok(d, lg + ': القاموس محمّل');
    for (const k of KEYS3) {
      const v = d[k];
      assert.equal(typeof v, 'string', lg + ' ' + k);
      assert.ok(v.length > 0 && v.trim() === v, lg + ' ' + k + ': بلا فراغ زائد');
      assert.doesNotMatch(v, /[‌‍]/, lg + ' ' + k + ': بلا ZWJ/ZWNJ');
      assert.doesNotMatch(v, /[​‎‏⁠﻿�]/, lg + ' ' + k + ': بلا محارف خفيّة أو تالفة');
      assert.doesNotMatch(v, /[{}<>\\\n\t]/, lg + ' ' + k + ': نصّ صرف بلا خانات');
      assert.doesNotMatch(v, /\p{Extended_Pictographic}/u, lg + ' ' + k + ': بلا إيموجي');
      assert.doesNotMatch(v, LEAK, lg + ' ' + k + ': بلا اسم مزوّد ولا مال');
      const words = v.split(/[^\p{L}\p{M}]+/u).filter(Boolean);
      for (const w of INFORMAL[lg] || []) assert.ok(!words.includes(w), lg + ' ' + k + ': مخاطبة غير رسميّة «' + w + '»');
    }
    const note = d.attachImgReviewNote;
    assert.ok(note !== EN_NOTE && note !== AR_NOTE, lg + ': السطر مترجَم');
    assert.ok(!seen.has(note), lg + ': ليس نسخة من لغة أخرى');
    seen.add(note);
    assert.ok(note.length >= 20 && note.length <= 160, lg + ': سطر قصير (' + note.length + ')');
    assert.ok(d.attachImgReviewOk.length <= 12, lg + ': زرّ قصير');
    assert.ok(d.attachImgReviewStop.length <= 16 && d.attachImgReviewStop !== 'Stop' && d.attachImgReviewStop !== d.attachImgReviewOk, lg + ': «إيقاف» قصير ومترجَم وغير «موافق»');
    assert.ok(!stops.has(d.attachImgReviewStop), lg + ': «إيقاف» ليس نسخة من لغة أخرى');
    stops.add(d.attachImgReviewStop);
    if (SCRIPT[lg]) for (const k of KEYS3) assert.match(d[k], SCRIPT[lg], lg + ' ' + k + ': بخطّ لغته');
    if (lg === 'zh') assert.doesNotMatch(KEYS3.map((k) => d[k]).join(''), TRAD, 'zh: صينيّة مبسّطة');
    if (lg !== 'ur') assert.doesNotMatch(KEYS3.map((k) => d[k]).join(''), /[؀-ۿ]/, lg + ': بلا عربيّة');
    /* المخاطبة الرسميّة بضميرها حيث للّغة ضمير (es وfil على صيغة ملفّيهما القائمة: tú / mo) */
    const FORMAL = { hi: 'आप', ur: 'آپ', bn: 'আপনি', ne: 'तपाईंले', ml: 'നിങ്ങൾ', ru: 'вы', fr: 'vous', id: 'Anda', zh: '您' };
    if (FORMAL[lg]) assert.ok(note.includes(FORMAL[lg]), lg + ': ضمير رسميّ «' + FORMAL[lg] + '»');
  }
  assert.doesNotMatch(KEYS3.map((k) => D.ar[k] + D.en[k]).join(''), LEAK);
  /* الواجهة تستعمل المفاتيح بالأسماء نفسها */
  const fn = decl('omranImgReviewNote');
  assert.ok(fn.includes("omranAttachT('attachImgReviewNote', '" + AR_NOTE + "', '" + EN_NOTE + "')"));
  assert.ok(fn.includes("omranAttachT('attachImgReviewOk', 'موافق', 'OK')"));
  assert.ok(fn.includes("omranAttachT('attachImgReviewStop', 'إيقاف', 'Stop')"));
});

test('١٠ — لا شيء داخل __sendPromptCore ولا فروعها: التنبيه في renderAttachStrip والعلم في app-18، والحزمة مبنيّة', () => {
  const names = AST.body.filter((n) => n.type === 'FunctionDeclaration' && n.id && /^(__sendPromptCore|__sendRoute[A-Z]\w*)$/.test(n.id.name));
  assert.ok(names.some((n) => n.id.name === '__sendPromptCore'), '__sendPromptCore موجودة');
  for (const n of names) {
    const body = SRC.slice(n.start, n.end);
    for (const w of [KEY, 'imgReview', 'omranImgReview', 'attachImgReview']) assert.ok(!body.includes(w), n.id.name + ' لا تذكر ' + w);
  }
  const core = fnNode('__sendPromptCore'), who = fnNode('omranImgReviewWho'), note = fnNode('omranImgReviewNote'), strip = fnNode('renderAttachStrip');
  assert.ok(who.end < note.start && note.end < strip.start && strip.end < core.start, 'الهويّة والتنبيه ورسم الشريط قبل __sendPromptCore وخارجها');
  assert.match(SRC.slice(strip.start, strip.end), /const reviewNote = omranImgReviewNote\(pendingAttachments, renderAttachStrip\);[^\n]*\n\s*if\(reviewNote\) strip\.appendChild\(reviewNote\);/);
  assert.ok(SRC.includes('\nwindow.omranImgReviewOn = omranImgReviewOn;\n'), 'معرَّضة لطلب المحادثة');
  const bundle = read('js/app.bundle.js');
  for (const w of ['attachImgReviewOkBtn', 'attachImgReviewStopBtn', 'function omranImgReviewWho(){', 'window.omranImgReviewOn() === true', "removeItem('aiapp_img_review'); }catch(e){ __swallow(e, 'auth:logout-img-review')"]) assert.ok(bundle.includes(w), 'الحزمة مبنيّة: ' + w);
});
