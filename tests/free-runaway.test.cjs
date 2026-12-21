// tests/free-runaway.test.cjs — v-free-runaway (شكوى مستخدم ٢١ ديسمبر، لقطتان من الجوّال): سأل «ابا بهارات أندومي بلدك رامن وردي»
// فبدأ الردّ المجّانيّ بقائمة أماكن ثمّ انقلب عند «المـ» إلى أسطر تطويل تملأ الشاشة — نموذج علق يكرّر حرفًا واحدًا، والسلسلة
// تبثّه كما هو حتّى ينتهي سقف التوكنات. يثبّت: العلوق يُقطع ولا يُعرض، والنموذج التالي يعيد الردّ كاملًا مكانه (patch)، وإن
// لم يردّ غيره بقي الجزء السليم بلا السطر الناقص، والخطوط القصيرة السليمة («---»، «____») تمرّ كما هي.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fc = require(path.join(root, 'api/_lib/free-chain.js'));
const rw = require(path.join(root, 'api/_lib/_runaway.js'));

const sse = (parts) => new Response(parts.map((x) => 'data: ' + JSON.stringify({ choices: [{ delta: { content: x } }] }) + '\n').join('') + 'data: [DONE]\n', { status: 200 });
const GOOD = 'أهلاً! هذي الأماكن:\n\n• كارفور — قسم المنتجات الآسيويّة.\n• لولو — قسم الوجبات السريعة.\n';
// كما في اللقطة: نقطتان سليمتان، ثمّ نقطة ثالثة تبدأ «الم» وتعلق على التطويل (مقسّمًا على دلتا كثيرة)
const STUCK = [GOOD, '• ', 'الم'].concat(Array.from({ length: 60 }, () => 'ـ'.repeat(25)));
const CONVO = [{ role: 'user', content: 'ابا بهارات أندومي بلدك رامن وردي' }];

// يلعب السلسلة ويعيد ما يراه العميل: full كما يبنيه js/app-18-chat-tools.js (delta يُلحق، patch غير الفارغ يستبدل)
async function play(env, answers) {
  const calls = [];
  let full = '', peak = 0;
  const fetchImpl = async (url, init) => {
    const model = JSON.parse(init.body).model;
    calls.push(model);
    const a = answers[calls.length - 1];
    if (!a) return new Response('{"error":"busy"}', { status: 500 });
    return typeof a === 'function' ? a() : sse(a);
  };
  const send = (ev) => {
    if (ev.delta) full += ev.delta;
    if (typeof ev.patch === 'string' && ev.patch.trim()) full = ev.patch;
    const run = (full.match(/ـ+/g) || []).reduce((n, s) => Math.max(n, s.length), 0);
    if (run > peak) peak = run;
  };
  fc.__workingModel.clear();
  const r = await fc.streamFreeChain({ system: 's', convo: CONVO, send, env, fetchImpl, log: () => {} });
  return { r, full, peak, calls };
}

test('الحارس: تطويل متّصل يُحجز ثمّ يُحكم عليه علوقًا عند الحدّ، ولا يخرج منه حرف', () => {
  const g = rw.makeRunawayGuard();
  let out = '', hit = false;
  for (const d of STUCK) { const x = g.push(d); out += x.out; if (x.runaway) { hit = true; break; } }
  assert.equal(hit, true);
  assert.equal(/ـ/.test(out), false, 'لا تطويل في ما عُرض');
  assert.equal(rw.cleanCut(out), GOOD.trim(), 'السطر الناقص «• الم» محذوف');
});

test('الحارس: الخطوط السليمة تمرّ كما هي — فاصل، سطر تعبئة، جدول، نقاط', () => {
  const ok = 'العنوان\n---\nالاسم: ______________________________\n| أ | ب |\n|---|---|\n| ١ | ٢ |\nانتظر... تمام\nكتـــاب';
  for (const size of [1, 3, 7, ok.length]) {
    const g = rw.makeRunawayGuard();
    let out = '';
    for (let i = 0; i < ok.length; i += size) { const x = g.push(ok.slice(i, i + size)); assert.equal(x.runaway, false); out += x.out; }
    out += g.flush();
    assert.equal(out, ok, 'حجم الدلتا ' + size);
  }
  const g = rw.makeRunawayGuard();
  const tail = 'خاتمة\n' + '_'.repeat(30);
  assert.equal(g.push(tail).out + g.flush(), tail, 'ذيل قصير في آخر البثّ يُعرض');
});

test('الحارس: أسطر تطويل يفصلها بياض وحده علوق أيضًا', () => {
  const g = rw.makeRunawayGuard();
  let hit = false;
  for (let i = 0; i < 30 && !hit; i++) hit = g.push('ـ'.repeat(20) + '\n').runaway;
  assert.equal(hit, true);
});

test('السلسلة: نموذج علق → التالي يعيد الردّ كاملًا مكانه، والمستخدم لا يرى الأسطر', async () => {
  const FULL = 'هذي الأماكن:\n• كارفور\n• لولو\n• المتاجر الآسيويّة';
  const { r, full, peak, calls } = await play({ GEMINI_API_KEY: 'gm', GROQ_API_KEY: 'gq' }, [STUCK, [FULL.slice(0, 20), FULL.slice(20)]]);
  assert.equal(calls.length, 2, 'محاولة ثانية واحدة');
  assert.equal(r.ok, true);
  assert.equal(r.text, FULL);
  assert.equal(full, FULL, 'الردّ الثاني استبدل الأوّل');
  assert.ok(peak < 4, 'أقصى تطويل ظهر للمستخدم: ' + peak);
  assert.ok(r.errors.some((e) => /runaway/.test(e)), 'العلوق مسجّل في أسباب السلسلة');
});

test('السلسلة: علق ولم يردّ غيره → يبقى الجزء السليم بلا السطر الناقص', async () => {
  const { r, full, peak } = await play({ GEMINI_API_KEY: 'gm' }, [STUCK]);
  assert.equal(r.ok, true);
  assert.equal(r.truncated, true);
  assert.equal(full, GOOD.trim());
  assert.equal(r.text, GOOD.trim());
  assert.ok(peak < 4);
});

test('السلسلة: علق مرّتين → لا محاولة ثالثة (لا دوّامة)، ويبقى الجزء السليم', async () => {
  const { r, full, calls } = await play({ GEMINI_API_KEY: 'gm', GROQ_API_KEY: 'gq' }, [STUCK, STUCK, [GOOD]]);
  assert.equal(calls.length, 2);
  assert.equal(r.ok, true);
  assert.equal(full, GOOD.trim());
});

test('السلسلة: علق من أوّل حرف ولم يردّ غيره → فشل صريح (رسالة «مشغول») لا ردّ فارغ', async () => {
  const { r, full } = await play({ GEMINI_API_KEY: 'gm' }, [Array.from({ length: 10 }, () => '_'.repeat(30))]);
  assert.equal(r.ok, false);
  assert.equal(full, '');
});

test('السلسلة: الردّ السليم كما كان — دلتا بدلتا بلا patch', async () => {
  const { r, full, calls } = await play({ GEMINI_API_KEY: 'gm' }, [[GOOD, '---\n', 'تمّ.']]);
  assert.equal(calls.length, 1);
  assert.equal(r.ok, true);
  assert.equal(full, GOOD + '---\nتمّ.');
  assert.equal(r.text, full);
});
