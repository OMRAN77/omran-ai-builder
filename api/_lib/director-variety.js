// 🎬 v-director-ideas — «توجيه إخراجيّ» مختلف لكلّ فيديو يكتبه مخرج التطبيق.
//
// المالك (١٨ ديسمبر ٢٠٢٦): «انا اطلب شي وهو يسويلي الفيديوهات كلها يتغير الكلام ومافي شي جديد. سويت 3 فيديوهات وكلهم نفس الافكار
// فقط الكلام الي يتغير ويعيد اخر شي الكلام».
// الجذر: الأمر المرسل لنموذج المخرج ثابت (buildPrompt في app-director.js) — «ابدأ بخطّاف، غطِّ الشاشات بالترتيب المنطقيّ، اختم بدعوة» —
// فيخرج القالب نفسه كلّ مرّة بكلمات أخرى، والنموذج لا يعرف ما كتبه في الفيديوهات السابقة.
//
// الحلّ بلا نداء إضافيّ: أربعة محاور محسوسة (زاوية السرد × الخطّاف × النبرة × الخاتمة) يختار منها عدّاد العميل توجيهًا واحدًا
// (الخطوة الأوّليّة نفسها في fashion-variety: لا يتكرّر توجيه حتّى تنفد، والزاوية تتغيّر في كلّ فيديو)، وقائمة «ما صُنع قبل»
// يرسلها العميل (آخر ستّة فيديوهات: العنوان والفكرة وجملتا الافتتاح والختام وأوّل الشاشات) فيُمنع تكرارها صراحةً.
// ملفّ بيانات صرف: بلا process.env.
'use strict';

const { strideFor } = require('./fashion-variety');

const ANGLES = [
  ['day', '«يوم كامل مع التطبيق»: تتبّع شخصًا واحدًا من الصباح إلى الليل، وكلّ مشهد لحظة من يومه تحلّها ميزة — الترتيب زمنيّ لا ترتيب القائمة.'],
  ['problem', '«مشكلة ثمّ حلّ»: كلّ فقرة تبدأ بموقف مزعج يعرفه المشاهد (جملة واحدة) ثمّ تريه الميزة التي تنهيه.'],
  ['countdown', '«عدّ تنازليّ»: رتّب أقوى ما في الطلب عدًّا تنازليًّا حتّى الرقم ١، وكلّ بطاقة عنوان تحمل رقمها، والأقوى يأتي آخرًا.'],
  ['challenge', '«تحدّي الوقت»: الفيديو سباق مع الوقت — كم شيئًا يُنجَز في دقيقة؟ جمل قصيرة لاهثة وإحساس بعدّاد يجري.'],
  ['beforeafter', '«قبل وبعد»: لكلّ ميزة حال قبلها ثمّ حال بعدها، والمقارنة نفسها هي البطل.'],
  ['qa', '«أسئلة المشاهد»: الفيديو أسئلة يطرحها مشاهد فضوليّ («وهل يقدر…؟») والتعليق يجيب بالعرض مباشرة.'],
  ['tour', '«افتحه معي»: جولة بصيغة المتكلّم كأنّك تمسك الهاتف وتُري صديقًا («شوف هذي… والحين…»)، لا إعلانًا رسميًّا.'],
  ['persona', '«لمن هذا؟»: اختر ثلاث شخصيّات مختلفة (مثل صاحبة مشروع، طالب، أب) وأرِ ما يأخذه كلّ واحد من التطبيق.'],
  ['myths', '«تتوقّع… والحقيقة»: اكسر في كلّ فقرة توقّعًا شائعًا («تظنّه للدردشة فقط؟») بميزة تثبت العكس.'],
  ['secrets', '«أشياء ما تعرفها»: ركّز على ما لا ينتبه له الناس من أوّل مرّة — الخيارات المخفيّة والتفاصيل الذكيّة — بنبرة من يفشي سرًّا.'],
  ['oldnew', '«الطريقة القديمة والجديدة»: قارن كيف كان يُنجَز الشيء (وقت، برامج، تكلفة) بكيف صار بضغطة.'],
  ['trailer', '«إعلان سينمائيّ»: جمل قصيرة جدًّا وقويّة كإعلان فيلم، بلا شرح طويل — تصاعد ثمّ ذروة ثمّ الاسم.'],
];
const HOOKS = [
  ['question', 'سؤال مباشر يمسّ المشاهد شخصيًّا.'],
  ['number', 'رقم أو حقيقة مفاجئة من الكتالوج (عدد الأنماط، اللغات، التصاميم…).'],
  ['midscene', 'مشهد من منتصف الحدث، كأنّ الفيديو بدأ قبل أن نصل.'],
  ['dare', 'تحدٍّ صريح للمشاهد.'],
  ['confession', 'اعتراف قصير بصيغة المتكلّم («كنت أضيّع ساعة على…»).'],
  ['promise', 'وعد بنتيجة محدّدة يراها المشاهد قبل نهاية الفيديو.'],
  ['paradox', 'مفارقة تلفت («تطبيق واحد… يسوّي شغل خمسة»).'],
  ['callout', 'نداء لفئة بعينها («يا أصحاب المشاريع…»).'],
];
const TONES = [
  ['fast', 'حماسيّ سريع الإيقاع.'],
  ['calm', 'هادئ واثق كخبير يعرف ما يقول.'],
  ['fun', 'مرح خفيف الظلّ بلا تهريج.'],
  ['epic', 'فخم سينمائيّ.'],
  ['friend', 'ودود كصديق يحكي لصديقه.'],
  ['teach', 'تعليميّ واضح خطوة خطوة.'],
];
const ENDINGS = [
  ['ask', 'سؤال للمشاهد يدعوه للتجربة.'],
  ['callback', 'عودة إلى جملة الخطّاف بإجابتها.'],
  ['today', 'تحدٍّ: «جرّب أوّل شي بنفسك اليوم».'],
  ['three', 'تلخيص بثلاث كلمات ثمّ اسم التطبيق.'],
  ['firstopen', 'وعد بما سيجده المشاهد أوّل ما يفتح التطبيق.'],
  ['punch', 'جملة قصيرة قويّة واحدة ثمّ الاسم وحده.'],
  ['share', 'دعوة لتجربته ومشاركة النتيجة مع صديق.'],
  ['startwith', 'توصية محدّدة: «ابدأ بهذي الميزة أوّلًا».'],
];
const AXES = [ANGLES, HOOKS, TONES, ENDINGS];
const TOTAL = AXES.reduce((p, a) => p * a.length, 1);
const MAX_AVOID = 6;

function clip(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }
/** عدّاد العميل: عدد صحيح غير سالب، وإلّا NaN (بلا عدّاد = بلا توجيه، كالسابق) */
function variantOf(v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return NaN;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && Math.floor(n) === n ? n % 1e12 : NaN;
}
/** التوجيه رقم (index+1) من TOTAL — null بلا عدّاد */
function directionFor(variant) {
  const n = variantOf(variant);
  if (!Number.isFinite(n)) return null;
  const index = ((n % TOTAL) * strideFor(TOTAL)) % TOTAL;
  let rest = index;
  const pick = (list) => { const x = list[rest % list.length]; rest = Math.floor(rest / list.length); return x; };
  const angle = pick(ANGLES), hook = pick(HOOKS), tone = pick(TONES), ending = pick(ENDINGS);
  return { n, index, total: TOTAL, key: [angle[0], hook[0], tone[0], ending[0]].join('/'), angle: angle[1], hook: hook[1], tone: tone[1], ending: ending[1] };
}
/** سطور التوجيه في الأمر: الجزء الأوّل (أو الوحيد) يأخذه كاملًا، والأجزاء التالية الزاوية والنبرة (والخاتمة للأخير) */
function directionLines(d, opts) {
  if (!d) return [];
  const o = opts || {}, parts = o.parts || 1, part = o.part || 1;
  const once = 'الدعوة للتجربة تُقال مرّة واحدة فقط: آخر مشهدين لا يكرّران الجملة نفسها ولا معناها.';
  if (part > 1) {
    const L = ['التوجيه الإخراجيّ للفيديو كلّه (كما بدأ به الجزء الأوّل — أكمل عليه): الزاوية: ' + d.angle + ' النبرة: ' + d.tone];
    if (part === parts) L.push('الخاتمة: ' + d.ending + ' ' + once);
    L.push('لا تكرّر جملة ولا معنى قيل في مشهد سابق؛ كلّ مشهد يضيف جديدًا.');
    return L;
  }
  const L = [
    'التوجيه الإخراجيّ لهذا الفيديو — التزم به من أوّل مشهد إلى آخره، ولا تعُد إلى القالب المعتاد «ترحيب ثمّ جولة على الشاشات بالترتيب ثمّ دعوة»:',
    '- الزاوية: ' + d.angle,
    '- الخطّاف (أوّل جملة): ' + d.hook,
    '- النبرة: ' + d.tone,
  ];
  if (parts === 1) L.push('- الخاتمة: ' + d.ending + ' ' + once);
  L.push('لا تكرّر جملة ولا معنى قيل في مشهد سابق؛ كلّ مشهد يضيف جديدًا.');
  return L;
}
/** «ما صُنع قبل» كما أرسله العميل — منقّى ومحصور (آخر ستّة) */
function cleanAvoid(list) {
  const out = [];
  for (const x of (Array.isArray(list) ? list : []).slice(-MAX_AVOID)) {
    if (!x || typeof x !== 'object') continue;
    const e = { title: clip(x.title, 100), idea: clip(x.idea, 200), hook: clip(x.hook, 140), end: clip(x.end, 140), screens: (Array.isArray(x.screens) ? x.screens : []).map((t) => clip(t, 30)).filter((t) => /^[A-Za-z0-9_-]+$/.test(t)).slice(0, 4) };
    if (e.title || e.idea || e.hook) out.push(e);
  }
  return out;
}
function avoidLines(avoid) {
  const list = cleanAvoid(avoid);
  if (!list.length) return [];
  const L = ['فيديوهات صنعتها للمالك قبل هذا — يجب أن يختلف هذا الفيديو عنها كلّها: عنوان آخر، وفكرة أخرى، وجملة افتتاح وجملة ختام أخريان، ولا يبدأ بالشاشات نفسها:'];
  list.forEach((e, i) => {
    L.push((i + 1) + ') ' + (e.title ? '«' + e.title + '»' : '') + (e.idea ? ' — ' + e.idea : '') + (e.hook ? ' — افتتح بـ: «' + e.hook + '»' : '') + (e.end ? ' — ختم بـ: «' + e.end + '»' : '') + (e.screens.length ? ' — بدأ بـ: ' + e.screens.join(', ') : ''));
  });
  return L;
}

/* «يعيد اخر شي الكلام»: مشهد يكرّر تعليق مشهد سابق حرفيًّا (الدعوة تُقال في آخر لقطة ثمّ تُعاد على بطاقة الختام). المقارنة بعد
   إسقاط التشكيل وعلامات الترقيم والمسافات؛ بطاقة العنوان تبقى صامتة بنصّها، والمشهد الذي لا يحمل إلّا التعليق المكرّر يسقط. */
function normLine(s) { return String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[\s\p{P}\p{S}]+/gu, ''); }
function dedupeNarration(scenes) {
  const seen = new Set(), out = [];
  for (const s of (Array.isArray(scenes) ? scenes : [])) {
    const k = normLine(s.narration);
    if (k.length >= 8 && seen.has(k)) {
      if (s.type === 'title' && s.text) out.push(Object.assign({}, s, { narration: '' }));
      continue;
    }
    if (k) seen.add(k);
    out.push(s);
  }
  return out;
}

module.exports = { ANGLES, HOOKS, TONES, ENDINGS, TOTAL, MAX_AVOID, directionFor, directionLines, cleanAvoid, avoidLines, dedupeNarration };
