'use strict';
// v-room-ml-fit: أربعة عيوب في «غرفة الربع» بالملايالامية كشفها فحص الفيديو الترويجيّ المصوَّر من الصفحة الحقيقيّة —
// صفّ طلب الدخول يكسّر الاسم، وقوالب تلصق لاحقة بالاسم، واسم الأداة غير اسم الصفحة، وإشعار المكالمة عربيّ لكلّ اللغات.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { act } = require('../api/_lib/talk-room.js');
const { RING_BODY } = require('../api/_lib/talk-contacts.js');
const { singleKeys } = require('../api/_lib/account-delete.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const LANGS = ['ar', 'en', 'fr', 'es', 'tr', 'ru', 'zh', 'hi', 'ur', 'bn', 'ne', 'ml', 'id', 'fil'];

/** قواميس صفحة الغرفة كما هي في room.html (الكائن I18N نفسه). */
function roomI18n() {
  const src = read('room.html');
  const a = src.indexOf('var I18N = {'), b = src.indexOf('var T = Object.assign');
  assert.ok(a > 0 && b > a, 'I18N في room.html');
  const ctx = {};
  vm.runInNewContext('I18N = ' + src.slice(a + 'var I18N = '.length, src.lastIndexOf('};', b) + 1), ctx);
  return ctx.I18N;
}
const fmt = (s, n) => s.replace('{n}', n);      // fmt في room.html

test('صفّ طلب الدخول: الاسم لا ينكمش تحت عرضه، والزرّان معًا في حاوية تنزل سطرًا ثانيًا حين لا يتّسع الصفّ', () => {
  const html = read('room.html');
  const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
  // القاعدة العامّة كما هي (الصفوف الأخرى لم تُلمس)
  assert.match(css, /\nli span \{ flex: 1; font-weight: 700; overflow-wrap: anywhere; \}\n/);
  assert.match(css, /\nli button \{ min-height: 36px; padding: 4px 12px; font-size: 13\.5px; \}\n/);
  // صفّ الطلب: يلتفّ، والاسم بعرضه كاملًا (ينمو ولا ينكمش؛ لا يزيد على السطر) — كان flex: 1 مع anywhere فيصير «മീ / ര»
  assert.match(css, /\nli\.ask \{ border-color: var\(--gold\); flex-wrap: wrap; \}\n/);
  assert.match(css, /\nli\.ask span \{ flex: 1000000 0 auto; max-width: 100%; \}\n/);
  // الزرّان: حاوية تنكمش إلى عرض السطر وتلفّ زرًّا تحت زرّ في الجوّال الضيّق جدًّا، وفي السطر الثاني يتقاسمانه بالتساوي
  assert.match(css, /\nli\.ask \.acts \{ display: flex; flex-wrap: wrap; gap: 8px; flex: 1 1 auto; \}/);
  assert.match(css, /\nli\.ask \.acts button \{ flex: 1 1 0%; min-width: max-content; \}\n/);
  // القالب: الاسم ثمّ الحالة ثمّ الزرّان داخل .acts (الضغط يقرأ data-admit/data-deny من أقرب زرّ كما كان)
  assert.ok(html.includes(`'<li class="ask"><span>' + esc(cleanName(a.name)) + '</span><small>' + T.wants + '</small><div class="acts"><button type="button" data-admit="' + a.id + '">' + T.admit + '</button><button type="button" class="no" data-deny="' + a.id + '">' + T.deny + '</button></div></li>'`));
  assert.match(html, /var t = e\.target\.closest\('button'\); if \(!t \|\| t\.disabled\) return;/);
  assert.match(html, /else if \(d\.admit\) admit\(d\.admit\);\n\s*else if \(d\.deny\) deny\(d\.deny\);/);
});

test('قوالب الأسماء بالملايالامية بلا لاحقة ملصوقة بالاسم — تصلح لأيّ اسم', () => {
  const ml = roomI18n().ml;
  assert.equal(ml.hostIs, '{n} തുറന്ന റൂം');
  assert.equal(ml.inRoom, 'നിങ്ങൾ {n} തുറന്ന റൂമിലാണ്.');
  assert.equal(ml.calling, 'വിളിക്കുന്നു: {n}…');
  assert.equal(fmt(ml.hostIs, 'സൈഫ്'), 'സൈഫ് തുറന്ന റൂം', 'كان «സൈഫ്-ന്റെ റൂം»');
  assert.equal(fmt(ml.calling, 'മീര'), 'വിളിക്കുന്നു: മീര…', 'كان «മീര-നെ വിളിക്കുന്നു…»');
  for (const [k, v] of Object.entries(ml)) if (typeof v === 'string') assert.ok(!/\{n\}-/.test(v), 'ml.' + k + ': لاحقة ملصوقة بالاسم');
});

test('اسم الأداة ونصّ بطاقتها بالملايالامية = اسم صفحة الغرفة وجملتها الأولى، ووسم ملفّات اللغات مرفوع بسببه', () => {
  const page = roomI18n().ml;
  assert.equal(page.title, 'ഫ്രണ്ട്സ് റൂം');
  const ctx = { window: {} }; ctx.I18N = {}; vm.createContext(ctx);
  vm.runInContext(read('i18n/ml.js'), ctx);
  const ml = ctx.I18N.ml;
  assert.equal(ml.talkRoomTitle, page.title, 'كان «സുഹൃത്തുക്കളുടെ മുറി»');
  assert.equal(ml.tcSub_btnTalkRoom, page.sub.split('. ')[0], 'كلمات الصفحة نفسها (കൂട്ടുകാർ، വോയ്‌സ്، ടെക്സ്റ്റ്)');
  assert.ok(ml.tcSub_btnTalkRoom.includes('‌'), 'ZWNJ في «വോയ്‌സിലും» كما في الصفحة (بدونه يتكدّس «യ്» في بعض الخطوط)');
  assert.ok(ml.friendsHintTitle.startsWith('ഫ്രണ്ട്സ് റൂമിൽ'), 'شريط «خل ربعك يلقونك» بالاسم نفسه');
  const tagLine = read('js/app-04-i18n-state.js').split('\n').find((l) => l.includes("sc.src = 'i18n/' + lg + '.js?v=")) || '';
  const tm = /\.js\?v=(\d+)';/.exec(tagLine);
  assert.ok(tm && Number(tm[1]) >= 814 && tagLine.includes('v-room-ml-fit (814)'), 'وسم اللغات مرفوع وسببه في تعليقه');
});

// ---- إشعار المكالمة بلغة المتّصَل به
function memoryKV() {
  const data = new Map(), ttl = new Map();
  return {
    data, ttl,
    kvGetRaw: async (k) => { const v = data.get(k); return typeof v === 'string' ? v : null; },
    kvSetRaw: async (k, v, t) => { data.set(k, String(v)); if (t) ttl.set(k, t); },
    kvSetIfAbsent: async (k, v) => { if (data.has(k)) return false; data.set(k, String(v)); return true; },
    kvIncr: async (k) => { const n = Number(data.get(k) || 0) + 1; data.set(k, String(n)); return n; },
    kvExpire: async (k, t) => { ttl.set(k, t); },
    kvPipeline: async (cmds) => cmds.map(([c, k]) => (c === 'DEL' ? (data.delete(k) ? 1 : 0) : null)),
    kvGetJSON: async (k) => { const v = data.get(k); return v ? JSON.parse(v) : null; },
  };
}
const PHONES = { '+971500000001': 'saif', '+971500000002': 'mira' };
const fakes = (pushed) => ({
  phoneLink: { normalizePhone: require('../api/_lib/phone-link.js').normalizePhone, maskPhone: require('../api/_lib/phone-link.js').maskPhone, phoneOwner: async (p) => (PHONES[p] ? { key: PHONES[p], user: {} } : null) },
  auth: { getUser: async (u) => ({ phone: Object.keys(PHONES).find((p) => PHONES[p] === u) || null, displayName: u === 'saif' ? 'സൈഫ്' : u }) },
  push: async (K, user, payload) => { pushed.push({ user, payload }); return true; },
});
async function ringMira(K, o) {
  await act({ op: 'contact-add', phone: '+971500000002', name: 'മീര' }, 'ip', K, 'saif', null, o);
  const { code, key } = (await act({ op: 'open' }, 'h', K, 'saif')).json;
  const r = await act({ op: 'ring', code, key, phone: '+971500000002' }, 'h', K, 'saif', null, o);
  assert.deepEqual(r.json, { ok: true, pushed: true });
  return code;
}

test('إشعار المكالمة بلغة صفحة المتّصَل به، وبلا لغة معروفة يبقى العربيّ كما كان', async () => {
  // لم يفتح الصفحة بعد (أو فتحها قبل هذا الإصلاح): النصّ العربيّ نفسه حرفًا
  let K = memoryKV(), pushed = [];
  await ringMira(K, fakes(pushed));
  assert.equal(pushed[0].payload.body, 'يتّصل فيك في غرفة الربع — اضغط للردّ');
  assert.equal(pushed[0].payload.title, '📞 സൈഫ്', 'العنوان اسم المتّصل كما كان');
  // ميرا فتحت الغرفة بالملايالامية: «contacts» يحمل لغة الصفحة فتُحفظ لحسابها، والمكالمة التالية بلغتها
  K = memoryKV(); pushed = [];
  const o = fakes(pushed);
  const c = await act({ op: 'contacts', lang: 'ml' }, 'ip', K, 'Mira', null, o);
  assert.equal(c.status, 200);
  assert.equal(K.data.get('talk/lang/mira'), 'ml', 'بمفتاح الحساب مطبَّعًا');
  assert.equal(K.ttl.get('talk/lang/mira'), 180 * 86400, 'تنتهي إن لم يفتح الصفحة نصف سنة');
  const code = await ringMira(K, o);
  assert.equal(pushed[0].user, 'mira');
  assert.equal(pushed[0].payload.body, 'ഫ്രണ്ട്സ് റൂമിൽ നിങ്ങളെ വിളിക്കുന്നു — എടുക്കാൻ ടാപ്പ് ചെയ്യൂ');
  assert.equal(pushed[0].payload.url, '/room?c=' + code + '&ring=1');
  assert.equal(pushed[0].payload.tag, 'talk-ring');
  // غيّر لغة الصفحة: آخر لغة هي المعتمدة
  await act({ op: 'contacts', lang: 'en' }, 'ip', K, 'mira', null, o);
  await ringMira(K, o);
  assert.equal(pushed[1].payload.body, 'Calling you in the Friends room — tap to answer');
});

test('لغة غير معروفة لا تُحفظ، وعطل التخزين لا يمنع القائمة ولا المكالمة', async () => {
  const K = memoryKV(), pushed = [], o = fakes(pushed);
  for (const lang of ['xx', '__proto__', 'constructor', 'toString', '', null, 7, { a: 1 }, 'ML', 'ml-IN']) {
    const r = await act({ op: 'contacts', lang }, 'ip', K, 'mira', null, o);
    assert.equal(r.status, 200, String(lang));
  }
  assert.ok(!K.data.has('talk/lang/mira'), 'لا شيء يُحفظ من لغة خارج الـ١٤');
  await ringMira(K, o);
  assert.equal(pushed[0].payload.body, RING_BODY.ar);
  // التخزين معطوب: القائمة تصل، والمكالمة بالعربيّة
  const B = memoryKV(), p2 = [], o2 = fakes(p2);
  const setRaw = B.kvSetRaw;
  B.kvSetRaw = async (k, v, t) => { if (k.startsWith('talk/lang/')) throw new Error('kv down'); return setRaw(k, v, t); };
  assert.equal((await act({ op: 'contacts', lang: 'ml' }, 'ip', B, 'mira', null, o2)).status, 200);
  const getRaw = B.kvGetRaw;
  B.kvGetRaw = async (k) => { if (k.startsWith('talk/lang/')) throw new Error('kv down'); return getRaw(k); };
  await ringMira(B, o2);
  assert.equal(p2[0].payload.body, RING_BODY.ar);
});

test('نصّ الإشعار في اللغات الـ١٤ بكلمات صفحة الغرفة، بلا اسم مزوّد، والصفحة ترسل لغتها، والحذف يمحو اللغة مع الحساب', () => {
  assert.deepEqual(Object.keys(RING_BODY).sort(), LANGS.slice().sort());
  const page = roomI18n();
  const ROOM = { ar: 'غرفة الربع', en: 'Friends room', fr: 'Salon entre amis', es: 'Sala de amigos', tr: 'Arkadaş oda', ru: 'Комнате друзей', zh: '好友房间',
    hi: 'दोस्तों के रूम', ur: 'دوستوں کے کمرے', bn: 'বন্ধুদের রুম', ne: 'साथीहरूको कोठा', ml: 'ഫ്രണ്ട്സ് റൂമിൽ', id: 'Ruang teman', fil: 'Kwarto ng Barkada' };
  const seen = new Set();
  for (const L of LANGS) {
    const v = RING_BODY[L];
    assert.equal(typeof v, 'string', L);
    assert.ok(v.includes(ROOM[L]), L + ': اسم الغرفة كما في صفحتها');
    assert.ok(page[L].title.toLowerCase().startsWith(ROOM[L].slice(0, 3).toLowerCase()), L + ': مأخوذ من عنوان الصفحة');
    assert.ok(!/[<>]/.test(v) && v.includes(' — '), L);
    if (L !== 'ar' && L !== 'ur') assert.ok(!/[؀-ۿ]/.test(v), L + ': بلا عربيّ');
    assert.ok(!/claude|gemini|openai|gpt|anthropic|groq/i.test(v), L);
    seen.add(v);
  }
  assert.equal(seen.size, 14, 'كلّ لغة بنصّها');
  const html = read('room.html');
  assert.match(html, /call\(\{ op: 'contacts', token: token, lang: L \}\)\.then\(function \(r\) \{ \/\* [^*]* \*\/ if \(r\.error\) return; contacts = r\.list \|\| \[\];/, 'الصفحة ترسل لغتها مع «جهاتي»');
  // سكربت الصفحة يُترجَم كلّه (تعليق «//» وسط سطر الدالّة كان يُسقط بقيّته ويكسر الصفحة بلا أن يمسكه شيء)
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length >= 1);
  for (const s of scripts) assert.doesNotThrow(() => new vm.Script(s, { filename: 'room.html' }), 'سكربت room.html يُترجَم');
  assert.ok(singleKeys('sara').includes('talk/lang/sara'), 'حذف الحساب يمحو لغته المحفوظة');
});
