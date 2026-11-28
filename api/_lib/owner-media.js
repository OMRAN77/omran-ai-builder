'use strict';
/* owner-media.js — v-owner-paid-gate (المالك ١٤ أكتوبر، لقطة: Claude بدأ generate_image وتفكيره «The owner explicitly asked for decor and lighting
   photos, so I'll generate the first image, confirm it saves properly» — «ليش يسوي صوره… خسرة الرصيد أكثر من اللزم على تفاهات»):
   النموذج كان يكمل طلب رسم قديمًا من السجلّ، ويرسم ليشخّص الحفظ؛ وحارس الأدوات المدفوعة لم يكن إلّا لدور السؤال. كلّ رسمة وفيديو من رصيد
   المالك، فالأداة المدفوعة لا تُنفَّذ إلّا بطلب في **رسالته الأخيرة** نفسها — يفحصه الخادم في المحادثة (كلّ المزوّدين) والوكيل. */

// الحدود: بداية كلمة (مسافة أو ترقيم) — لا «سوي» داخل «يسوي» ولا «add» داخل «address»
const B = '(?:^|[\\s،,.!؟?«"\'(])(?:و|ف)?';
const E = '(?=$|[\\s،,.!؟?»"\')])';
// فعل رسم صريح يكفي وحده: ارسم/صمّم/ولّد/draw/generate…
const DRAW_RE = new RegExp(B + '(?:ارسم|أرسم|ترسم|يرسم|نرسم|ارسمي|ارسمها|ارسمهم|ارسمه|ارسملي|ارسم\\s*لي|رسم\\s*لي|صمّ?م|صمّ?مي|صمّ?مها|صمّ?ملي|ولّ?د|ولّ?دي|ولّ?دها|draw|generate|render|paint|sketch|illustrate)' + E, 'i');
/* v-bare-draw (لقطة المالك ١٥ أكتوبر: «رسم صور الستائر وارفعها» بعد أن طُلب منه «ارسم…»): «رسم» بلا ألف أمرٌ في كتابته — يكفي مع اسم
   وسيط (صور/صورة…) وبلا سياق كود، أو مع رفع («…وارفعها للمستودع»). النفي و«ليش» قبله كما هما. */
const BARE_DRAW_RE = new RegExp(B + 'رسم' + E, 'i');
// فعل عامّ لا يكفي وحده: سوّي/اعمل/اصنع/make/create/design — يحتاج اسم وسيط مرئيّ («سوّ لي صورة»، «make a logo»)
const MAKE_RE = new RegExp(B + '(?:ت|ي)?(?:سوّ?ي|سوّ?يها|سوّ?يلي|سولي|سوّ?ها|سوّ?\\s*لي|اعمل|اعملي|اصنع|انشئ|أنشئ|make|create|design)' + E, 'i');
// اسم وسيط مرئيّ: صورة/صور/رسمة/فيديو/شعار…
/* v-chat-ad-video: «سوّ دعاية لهذا الحذاء» طلب وسائط (فيديو إعلان) — لا «سوّ إعلان في الكود» (CODE_RE يمنعه كما يمنع غيره) */
const MEDIA_NOUN_RE = /(صور[ةه]?|الصور|رسم[ةه]|رسومات|فيديو|مقطع|دعاي[ةه]|دعايات|إعلان|اعلان|لوجو|شعار|بوستر|بنر|خلفي[ةه]|خريط[ةه]|خرائط|\bmaps?\b|أيقون[ةه]|ايقون[ةه]|\bimages?\b|\bpictures?\b|\bphotos?\b|\bvideos?\b|\blogos?\b|\bposters?\b|\bbanners?\b|\bicons?\b|\billustrations?\b)/i;
// تعديل على صورة بأيّ سابقة مضارعة ولاحقة («تغيرها»، «يبدّلها»)؛ الحذف تعديلٌ للمرفق وحده (EDIT_ATTACH_RE)
const EDIT_RE = new RegExp(B + '(?:ت|ي|ن|أ|ا)?(?:عدّ?ل|غيّ?ر|بدّ?ل|حوّ?ل|لوّ?ن|كبّ?ر|صغّ?ر|حسّ?ن|اجعل|edit|change|turn|convert|recolor|enhance|replace)', 'i');
const EDIT_ATTACH_RE = new RegExp(B + '(?:ت|ي|ن|أ|ا)?(?:عدّ?ل|غيّ?ر|بدّ?ل|حوّ?ل|لوّ?ن|كبّ?ر|صغّ?ر|حسّ?ن|اجعل|خلّ?ي|خلها|ضيف|أضف|اضف|احذف|امسح|شيل|سوّ?ها|سوها|edit|change|turn|convert|recolor|enhance|remove|add|replace)', 'i');
// رفع فقط: «ارفع الصور» لا يعني ارسمها (الرسمة السابقة تُحفظ من المتصفّح — v-agent-img-keep)
const UPLOAD_RE = new RegExp(B + '(?:ارفع|ارفعها|ارفعهم|رفع|ادفع|حمّ?ل|upload|push|commit)' + E, 'i');
// نفي قبل الرسم أو الصور بكلمتين على الأكثر: «لا ترسم»، «ما ابي صور»، «بدون صور»، «خلاص لا…»
const NEG_RE = /(?:^|[\s،,.!؟?«"'(])(?:لا|ما|بدون|بلا|مو|مب|مش|وقف|وقّف|بطّ?ل|don'?t|do\s+not|no|stop)\s+(?:\S+\s+){0,2}?(?:ت|ي)?(?:رسم|ارسم|ترسم|صمّ?م|صور|الصور|صوره|صورة|رسم[ةه]|فيديو|images?|pictures?|photos?|draw|generate|video)/i;
// سؤال عن السبب أو الحال: شكوى أو استيضاح لا طلب رسم
const WHY_RE = /(?:^|[\s،,.!؟?«"'(])(?:ليش|ليه|لماذا|لم|علامك|وش\s+صار|شو\s+صار|ايش\s+صار|why|what\s+happened)(?=$|[\s،,.!؟?»"')])/i;
// سياق كود: الصور مذكورة في عمل على الكود/المستودع لا طلب رسم («غيّر الكود عشان الصور تنحفظ»)
const CODE_RE = /(كود|الكود|ملف|ملفّ|الحفظ|تنحفظ|انحفظ|الصفحة|الصفحه|الواجهة|التطبيق|الزر|زر\s|المستودع|طلب\s*سحب|فرع|دمج|ادمج|انشر|الخادم|السيرفر|\bcode\b|\bfile\b|\bbranch\b|\bPR\b|\bpull\s+request\b|\bcommit\b|\bsave\b|\bapp\b)/i;

/** نصّ المالك الأخير (بلا ملحق المرفقات «[…]» في آخره) يطلب رسمًا أو تعديل صورة أو فيديو؟ hasImage = أرفق صورة في هذه الرسالة. */
function askedMedia(text, hasImage) {
  const t = String(text || '').slice(0, 2000).replace(/\n*\[[^\[\]\n]*\]\s*$/, '');
  if (!t.trim()) return !!hasImage; // صورة بلا كلام: المعالج يقرّر (تعديل المرفق) كما كان
  if (NEG_RE.test(t)) return false; // «خلاص لا ترسم»، «ما ابي صور»
  if (WHY_RE.test(t) && !DRAW_RE.test(t)) return false; // سؤال «ليش/وش صار» عن الصور شكوى لا طلب: «ليش يسوي صوره»
  const noun = MEDIA_NOUN_RE.test(t), code = CODE_RE.test(t);
  if (DRAW_RE.test(t)) return true; // «ارسم…»، «صمّم…» — طلب صريح ولو مع كود («ارسم صورة وارفعها للمستودع»)
  if (noun && BARE_DRAW_RE.test(t) && (!code || UPLOAD_RE.test(t))) return true; // v-bare-draw: «رسم صور الستائر وارفعها» (بلا ألف) — لا «رسم الصور في الصفحة ما يطلع»
  if (MAKE_RE.test(t) && noun && !code) return true; // «سوّ لي صورة»، «make a logo» — لا «سوّها في طلب سحب»
  if (!code && new RegExp(B + 'سوّ?\\s+(?:لي\\s+)?(?:ال)?(?:دعاي[ةه]|إعلان|اعلان)' + E).test(t)) return true; // v-chat-ad-video: «سو دعاية لهذا الحذاء» (سوّ بلا «لي»)
  if (hasImage && !code && EDIT_ATTACH_RE.test(t)) return true; // تعديل الصورة المرفقة («سوّها 3D»، «احذف الخلفية»)
  if (noun && !code && EDIT_RE.test(t)) return true; // «غيّر الصورة»، «اريدك ان تغيرها» — لا «غيّر الكود عشان الصور»
  if (noun && !code && !UPLOAD_RE.test(t) && /(?:^|\s)(?:أبي|ابي|أبغى|ابغى|أريد|اريد|ابغي|أبغي|بدي|عطني|اعطني|هات|want|need|give\s+me)/i.test(t)) return true; // «أبي صورة لـ…»
  return false;
}

/* v-draw-go (لقطة المالك ٢٨ نوفمبر: اتّفق مع التطبيق على فكرة صورة، كتب «ابدأ»، فرُفضت الأداة «المالك لم يطلب رسمًا… في رسالته الأخيرة» وردّ
   التطبيق «ما فهمت "ابدأ" كإذن. اكتب "ارسم الآن…"» — «صلح»): الرفض نفسه يقول للنموذج «اسأله»، وجواب السؤال كان يُرفض. كلمة موافقة قصيرة
   على **عرض رسم في ردّ التطبيق السابق مباشرةً** إذنٌ: ما وافق عليه المالك هو ما عُرض عليه. لا يفتحها طلب قديم في السجلّ ولا موافقة على شغل
   كود يذكر الصور (الثغرتان اللتان أُغلق الحارس لأجلهما). كلمة بدء («ابدأ»، «يلا»، «نفّذ»…) تكفي بعد العرض؛ وكلمة قبول («نعم»، «تمام»…) جوابُ
   سؤال فتكفي حين ينتهي العرض بسؤال — «تمام» بعد تسليم شكرٌ لا إذن. */
const LT = '\\u0621-\\u0652\\u0670-\\u06D3'; // حرف عربيّ أو تشكيل — بلا «،» و«؟» و«؛»
const GO_START = '(?:[اأإ]بد[أاءئ]|بلّ?ش|يلّ?ا|يا?لله|ياللّ?ه|نفّ?ذ(?:ها|ه)?|كمّ?ل(?:ها|ه)?|سوّ?(?:ها|يها)|اعتمد(?:ها|ه)?|توكّ?ل|go(?:\\s+ahead|\\s+for\\s+it)?|start|begin|proceed|do\\s+it)';
const GO_YES = '(?:نعم|[اأإ]ي(?:ه|وه|وا)|أكيد|اكيد|موافق|تمام|[اأ]وكي?|ماشي|زين|yes|yep|yeah|ok(?:ay)?|sure)';
const GO_END = '(?=$|[^' + LT + 'a-z0-9_])';
const GO_START_RE = new RegExp('^(?:' + GO_YES + GO_END + '[\\s،,.!]*){0,2}(?:و|ف)?' + GO_START + GO_END, 'i');
const GO_YES_RE = new RegExp('^(?:' + GO_YES + GO_END + '|[اأإ]ي(?=[\\s،,.!]*$))', 'i');
/** رسالة المالك موافقة قصيرة؟ 'start' كلمة بدء · 'yes' كلمة قبول · '' ليست موافقة (سؤال، نفي، كلام طويل، أمر آخر) */
function goAhead(text) {
  const t = String(text || '').slice(0, 2000).replace(/\n*\[[^\[\]\n]*\]\s*$/, '').trim().replace(/^[«"'\s]+/, '');
  if (!t || t.length > 60 || notACommand(t)) return '';
  return GO_START_RE.test(t) ? 'start' : (GO_YES_RE.test(t) ? 'yes' : '');
}
// اسم وسيط في كلام التطبيق، ملاصقًا لفعل التعديل/الصنع («أعدّل الصورة») — لا «أعدّل الكود عشان الصور» ولا «أغيّر مسار الصور»
const A_NOUN = '(?:ال|لل|بال)?(?:صور|رسم[ةه]|فيديو|مقطع|شعار|لوجو|بوستر|بنر|خلفي[ةه]|[أا]يقون[ةه]|دعاي[ةه]|إعلان|اعلان|غلاف|ملصق)';
const A_FILL = '(?:(?:على|في|لك|لكم|هذي|هذه|هذا|كل|نسخة\\s+من)\\s+){0,2}';
const OFFER_RES = [
  /\b(?:generate_image|edit_image|generate_video)\b/,
  // رسم: «أرسم»، «سأرسم»، «نرسمها»، «ارسم الآن…» (يقترح على المالك ما يكتبه)، «برسم»، «الرسم/بالرسم»، «رسمة» — لا «رسم الصور في الصفحة» ولا «رسمتُ»
  new RegExp('(?<![' + LT + '])(?:س|ب)?[أان]رسم(?:ها|ه|هم|لك|لي)?(?![' + LT + '])'),
  new RegExp('(?<![' + LT + '])(?:برسم(?:ها|ه)?|(?:بال|لل|ال)رسم|(?:ال)?رسم[ةه]|(?:ال)?رسمات)(?![' + LT + '])'),
  // توليد: «أولّد»، «نولّدها»، «نبدأ بالتوليد»، «توليد الصورة»، «ما تولّدت الصورة» (ردّ اللقطة)
  new RegExp('(?<![' + LT + '])(?:س|ب)?[أان]ولّ?د(?:ها|ه|هم)?(?![' + LT + '])'),
  new RegExp('(?<![' + LT + '])[أان]بد[أا]\\s+(?:في\\s+)?(?:بال|ال|ب)?توليد(?![' + LT + '])'),
  new RegExp('(?<![' + LT + '])(?:ال)?تو?لّ?يد\\s+' + A_FILL + A_NOUN + '|(?<![' + LT + '])تولّ?دت?\\s+' + A_FILL + A_NOUN),
  // تعديل/تصميم/صنع + الوسيط ملاصقًا: «أعدّل الصورة»، «إعادة تصميم الصورة»، «بسوّي لك صورة»، «أنشئ الفيديو»
  new RegExp('(?<![' + LT + '])[' + LT + ']{0,3}(?:صمّ?م|تصميم|عدّ?ل|تعديل|غيّ?ر|تغيير|حوّ?ل|تحويل|سوّ?ي|نشئ|إنشاء|انشاء|صنع)[' + LT + ']{0,3}\\s+' + A_FILL + A_NOUN),
  /\b(?:generate|draw|render|redesign|regenerate|redraw|create|make|produce|edit|design)\b(?:\s+(?:the|an?|your|this|that|new|another|first|second|final)){0,3}\s+(?:image|picture|photo|video|logo|poster|banner|illustration|artwork|cover)s?\b(?!\s+(?:upload|sav|load|path|file|url|tag|element|component|size|code|bug))/i,
  /\b(?:generate|draw|render|redesign|regenerate|redraw)\s+(?:it|this|that|them|one)\b/i,
];
/** ردّ التطبيق يعرض رسمًا أو تعديل صورة أو فيديو (أو يخبر أنّه لم يتمّ)؟ يُفحص آخر النصّ وحده — خطّيّ على أيّ طول. */
function offeredMedia(assistantText) {
  const a = String(assistantText || '').slice(-4000);
  return !!a.trim() && OFFER_RES.some((re) => re.test(a));
}
const __textOf = (m) => { const c = m && m.content; return typeof c === 'string' ? c : (Array.isArray(c) ? c.filter((b) => b && b.type === 'text').map((b) => String(b.text || '')).join('\n') : ''); };
/** الحارس: طلب في رسالة المالك الأخيرة نفسها، أو موافقته فيها على عرض رسم في ردّ التطبيق السابق مباشرةً (messages = المحادثة كما وصلت). */
function allowedMedia(text, hasImage, messages) {
  if (askedMedia(text, hasImage)) return true;
  const go = goAhead(text);
  if (!go) return false;
  const list = Array.isArray(messages) ? messages : [];
  let i = list.length - 1;
  while (i >= 0 && !(list[i] && list[i].role === 'user')) i--;
  const prev = i > 0 ? list[i - 1] : null;
  if (!prev || prev.role !== 'assistant') return false;
  const a = __textOf(prev).trim();
  return offeredMedia(a) && (go === 'start' || /[?؟]/.test(a.slice(-220)));
}

const PAID_MEDIA_TOOLS = ['generate_image', 'edit_image', 'generate_video'];
const REFUSAL = '✗ لم يُنفَّذ: المالك لم يطلب رسمًا ولا تعديل صورة ولا فيديو في رسالته الأخيرة، وكلّ تشغيل من رصيده. لا تكمل طلبًا قديمًا من السجلّ، ولا ترسم لتجرّب أو تشخّص. رسمة سابقة تُرفع برمزها (write_github image: "__IMG_N__") بلا رسم جديد. إن احتجت الرسم فعلًا فاسأله في سطر يذكر الرسم وينتهي بسؤال — مثل «أرسم الصورة الآن؟» — وجوابه «ابدأ» أو «نعم» يكفي إذنًا؛ لا تطلب منه أن يعيد كتابة طلبه.';

/** رسالة المالك سؤال «ليش/وش صار» أو نفي أو تنتهي بعلامة استفهام — شكوى أو استيضاح لا أمر بإكمال شغل سابق */
function notACommand(text) {
  const t = String(text || '').slice(0, 2000).replace(/\n*\[[^\[\]\n]*\]\s*$/, '').trim();
  return WHY_RE.test(t) || NEG_RE.test(t) || /[?؟]\s*$/.test(t);
}
/** خطّة النموذج المتوقّفة رسمٌ؟ («سأرسم الصورة الأولى…») — لا تُحمَل للتنفيذ إلّا بطلب رسم في الرسالة الأخيرة */
const PLAN_DRAW_RE = /(?:سأرسم|سوف\s+أرسم|راح\s+أرسم|بأرسم|برسم\s+(?:ال)?صور|خلّ?ني\s+أرسم|أرسم\s+(?:أوّ?ل\s+)?(?:ال)?صور|generate_image|edit_image|(?:I'?ll|will|let\s+me)\s+(?:generate|draw|create)\s+(?:the\s+|an?\s+)?(?:first\s+)?(?:image|picture|photo))/i;
/** لقطة التطبيق + «الصور»: استبدال صور (يُرسم) لا حذفها أو إصلاح عرضها (كود) */
const PICS_FIX_RE = /(?:احذف|حذف|شيل|امسح|صلّ?ح|أصلح|اصلح|خبّ?ي|أخف|اخف|ما\s+تظهر|ما\s+تطلع|delete|remove|hide|fix)/i;
function picsReplace(text) { return !PICS_FIX_RE.test(String(text || '')); }
const CAP_REFUSAL = '✗ لم يُنفَّذ: أربع رسمات في الردّ الواحد حدّ مقصود (كلّ رسمة من رصيد المالك). ارفع ما رُسم برموزه، وأكمل في ردّ لاحق إن طلب المالك.';
/** مهلة المتصفّح انتهت والرسمة قد تكون ما زالت جارية (مدفوعة): لا يُفهم «لم يُنفَّذ» فيُعاد الرسم */
function waitNote(result) {
  const r = String(result || '');
  return /^لم يستجب متصفح المستخدم/.test(r) ? '⏳ الرسمة ما زالت جارية في متصفّح المالك أو تعذّر وصول نتيجتها — لا تُعِد الرسم في هذا الردّ (كلّ رسمة من رصيده). قل له إنّها قيد الإنشاء، وإن ظهرت ارفعها برمزها.' : r;
}

module.exports = { askedMedia, allowedMedia, goAhead, offeredMedia, notACommand, picsReplace, PLAN_DRAW_RE, PAID_MEDIA_TOOLS, REFUSAL, CAP_REFUSAL, waitNote };
