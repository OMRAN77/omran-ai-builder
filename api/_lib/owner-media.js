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
   التطبيق «ما فهمت "ابدأ" كإذن. اكتب "ارسم الآن…"» — «صلح»): الرفض نفسه يقول للنموذج «اسأله»، وجواب السؤال كان يُرفض.
   الإذن بغير طلب صريح في الرسالة الأخيرة = **موافقة خالصة** من المالك (كلمات موافقة وحدها، لا كلام آخر معها) على أحد اثنين في ردّ التطبيق
   السابق مباشرةً:
   (١) سؤال رسم في آخر الردّ — سطر الرفض المُملى («أرسم الصورة الآن؟»)، أو جملة أخيرة بنحو محدّد: فعل رسم بصيغة المتكلّم + ضمير أو اسم وسيط.
   (٢) خيط طلب: المالك نفسه طلب الصورة في رسالته السابقة (أو قبلها بجولة أجاب فيها بكلمة من سؤال التطبيق)، والتطبيق وصف ما سيفعل وختم
       بسؤال بدء («…أبدأ؟»، «أنفّذها؟»، «أعدّلها على هذي الفكرة؟») — لا «شو رايك؟» بعد تسليم، ولا سؤال عن شيء آخر.
       هذا الطريق للصور وحدها: الفيديو أغلى ولا يترك تسليمه أثرًا في نصّ الردّ، فلا يمرّ إلّا بطلب صريح أو بسؤال (١).
   جولتا مراجعة مستقلّة نقضتا صيغتين سابقتين: «فعل رسم في أيّ مكان من الردّ» فتحت الرسم على موافقات شغل الكود (٧٥ من ١٠٧)، ثمّ قوائم «ما ليس
   موافقة» قبلت «هونت» و«باجر» و«وريني الوصف أول» (١٠٩ من ١٢١) وتسليمًا بلا علامة ثمّ «تمام». لذلك هنا قوائم **ما يُقبل** لا ما يُرفض:
   رسالة فيها كلمة خارج قاموس الموافقة ليست موافقة، وجواب السؤال يجب أن يردّد كلمة منه. ما لا يُفهم يرجع للرفض، والرفض يملي السؤال الذي يمرّ جوابه. */
const AL = '\\u0621-\\u064A'; // حروف عربيّة (بعد الطيّ: بلا تشكيل)
const ZW_RE = /[​-‏‪-‮⁦-⁩﻿]/g;
/** طيّ للمطابقة: بلا تشكيل ولا تطويل ولا محارف اتّجاه؛ الألف بأشكالها «ا»، و«ى» «ي»، وحروف فارسيّة شائعة */
function fold(s) {
  return String(s || '').replace(ZW_RE, '').replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ی/g, 'ي').replace(/ک/g, 'ك').toLowerCase();
}
// ما يلصقه العميل بكلام المالك: بادئة وضع «تفكير/تعلّم» (app-09: apiText)، وملاحظات بين قوسين في الآخر، ونصّ ملفّ مرفق
const MODE_PREFIX_RE = /^(?:فكّر بعمق خطوة بخطوة، وحلّل الاحتمالات قبل أن تجيب\.|Think deeply, step by step, before answering\.|اشرح لي كمعلّم صبور: خطوات مرقّمة، أمثلة بسيطة، ثمّ سؤال يختبر فهمي\.|Teach me patiently: numbered steps, simple examples, then one question\.)\n\n/;
function ownWords(text) {
  let t = String(text || '').slice(0, 2000).replace(MODE_PREFIX_RE, '');
  const f = t.indexOf('\n\n📄 '); if (f >= 0) t = t.slice(0, f);
  for (let i = 0; i < 3; i++) t = t.replace(/\n*\[[^\[\]\n]*\]\s*$/, '');
  return t.trim();
}
/** كلام المالك مطويًّا، بلا ترقيم ولا علامات اقتباس */
function plain(text) {
  return fold(ownWords(text)).replace(/[\u{1F3FB}-\u{1F3FF}️]/gu, '').replace(/[«»"'’“”()]/g, ' ').replace(/[.!،,؛;:…~—–-]+/g, ' ').replace(/\s+/g, ' ').trim();
}
const W = (alts) => '(?:' + alts + ')';
// قاموس الموافقة — كلّ كلمة في الرسالة يجب أن تكون منه
const GO_START = W('ابد[اءئي]ا{0,3}|بلش|يل+ا+|يا?لله|نفذ(?:ها|ه|هم)?|كمل(?:ها|ه)?|سو(?:ي|ها|ه|يها|يه|هم)?|اعتمد(?:ها|ه)?|توكل(?:نا)?(?: علي الله)?|امشي?|انطلق|هيا|باشر|واصل|استمر|شغل(?:ها|ه)?|عدل(?:ها|ه)|جهز(?:ها|ه)|طبق(?:ها|ه)|هات(?:ها|ه)|ابي(?:ها|ه)|طلع(?:ها|ه)|وري?ني(?: ياها| اياها)?|go(?: ahead| for it| on)?|start|begin|proceed|do it|please do|let ?s (?:go|do it|start)');
const GO_YES = W('نعم|اي(?:ه|وه|وا|وة)?|اكيد|موافق|اجل|بلي|معتمد[ةه]?|ابي|ابغي|yes|yep|yup|yeah|sure|approved|confirmed');
const GO_ACK = W('تما+م|اوك(?:ي+|يه)?|ماشي|زين|طيب|تم|صح|مضبوط|ok(?:ay)?|k|perfect|sounds good|looks good|👍|👌|✅');
const GO_PRE = W('خلاص|حلو[ةه]?|ممتاز[ةه]?|جميل[ةه]?|عجبتني|عجبني|تعجبني|تفضل|كفو|great|nice|cool'); // استحسان يسبق كلمة البدء — وحده ليس موافقة («تمام خلاص» = يكفي)
const GO_FILL = W('الحين|الحينه|الان|هسه|حالا|يا بطل|يا وحش|يا غالي|يا خوي|لو سمحت|من فضلك|بسرعه|علي برك[ةه] الله|بسم الله|ان شاء الله|والله|كلهم|كلها|please|pls|now|right now|🔥|🙏|❤|💪');
const GO_PICK = W('(?:(?:الفكر[ةه]|الخيار|رقم|النسخ[ةه]|the) )?(?:ال)?(?:اول[يه]?|ثاني[ةه]?|ثالث[ةه]?|رابع[ةه]?|[1-9١-٩]|الثنتين|both|first|second|third)(?: one)?');
const GO_DELEGATE = W('علي ذوقك|اللي تشوفه|كيفك|انت اختار|اختار انت|اي شي|ما يفرق');
const WB = '(?= |$)';
const GO_TOKEN_RE = new RegExp('^(?:(?<start>(?:لا (?:تسال )?)?(?:و|ف)?' + GO_START + ')|(?<yes>' + GO_YES + '|' + GO_PICK + '|' + GO_DELEGATE + ')|(?<ack>' + GO_ACK + ')|(?<pre>' + GO_PRE + ')|(?<fill>' + GO_FILL + '))' + WB + ' ?');
/** رسالة المالك موافقة خالصة؟ 'start' فيها كلمة بدء («ابدأ»، «يلا»، «إيه سوّه») · 'yes' قبول أو اختيار («نعم»، «الأولى») · 'ack' تسليم («تمام») ·
    '' فيها أيّ كلمة أخرى، أو سؤال، أو «أبدًا» — «ابدأ بعد الصلاة» و«تمام باجر» و«ابدأ بالكود» ليست موافقة. */
function goAhead(text) {
  const raw = ownWords(text);
  if (!raw || raw.length > 80 || /بدً/.test(raw) || /[?؟]/.test(raw)) return '';
  let t = plain(text), start = false, yes = false, ack = false, pre = false;
  if (!t) return '';
  while (t) {
    const m = GO_TOKEN_RE.exec(t);
    if (!m) return '';
    const g = m.groups; start = start || !!g.start; yes = yes || !!g.yes; ack = ack || !!g.ack; pre = pre || !!g.pre;
    t = t.slice(m[0].length);
  }
  return start ? 'start' : (pre ? '' : (yes ? 'yes' : (ack ? 'ack' : '')));
}
const PICK_ONLY_RE = new RegExp('^(?:' + GO_PICK + '|' + GO_DELEGATE + ')(?: ' + GO_FILL + ')*$');
/** اختيار من خيارات عرضها التطبيق («الثانية»، «رقم ٢»، «على ذوقك») — جواب سؤال «أيّهم؟» لا «نعم» عامّة */
function pickAnswer(text) { const raw = ownWords(text); return !!raw && raw.length <= 40 && !/[?؟]/.test(raw) && PICK_ONLY_RE.test(plain(text)); }
// كلمات وظيفيّة لا تُحسب ترديدًا للسؤال
const STOP = new Set('في من علي الي عن مع او ولا ام هل ما هذا هذي هذه انت انا تبي تبيها تبيه ابي ابيها اي كم شو وش ايش بعد قبل مثل زي كذا هي هو لك لي لها له بس يعني the a an or and of to you it is do in on for with'.split(' '));
const stemTok = (w) => w.replace(/^(?:وال|بال|لل|ال)(?=.{3})/, '').replace(/^(?:و|ب|ل|ف)(?=.{4})/, '').replace(/^[انيت](?=.{3})/, '').replace(/(?:ها|هم)$/, '').replace(/[ةهيا]$/, '');
const toks = (s) => new Set(s.split(/[^ء-يa-z0-9٠-٩]+/).map(stemTok).filter((w) => w.length >= 3 && !STOP.has(w)));
const ANSWER_NO_RE = /(?:^| )(?:لا|لأ|مو|مب|مش|انسي|انس|كنسل|الغ|الغي|وقف|بعدين|باجر|بكر[ةه]|هونت|غيرت|no|not|cancel|stop|later|never)(?= |$)|^(?:اكتب|ابحث|دور|ترجم|افتح|شوف|ذكرني|ارسل|عطني|احسب|اقرا|وريني|صلح|ارفع|احذف|write|search|find|send|show|fix|open)(?= |$)/; // رفض أو أمر آخر
const ANSWER_NUM_RE = /^[0-9٠-٩]+(?:[:x×/][0-9٠-٩]+)?(?: (?:ثواني|ثانيه|ثانية|دقيقه|دقيقة|دقايق|صور|صوره|صورة|نسخ|نسخه|نسخة|sec|seconds?|s))?$/;
/** جواب المالك يردّ على سؤال التطبيق نفسه؟ يردّد كلمة من السؤال («مربّعة» لـ«مربّعة ولا طوليّة؟»)، أو رقم («١٠ ثواني») — لا «هونت» ولا أمر آخر */
function echoAnswer(text, reply) {
  const raw = ownWords(text);
  if (!raw || raw.length > 60 || /[?؟]/.test(raw)) return false;
  const same = /(?:مثل|زي) ما (?:هي|هو)/, p = plain(text), t = p.replace(/(?:^| )(?:مثل|زي) ما(?= |$)/g, ' مثل');
  if (!t || ANSWER_NO_RE.test(t) || goAhead(text)) return false; // الموافقة («تمام»، «اعتمد») ليست جوابًا: طريقها سؤال البدء وحده
  if (ANSWER_NUM_RE.test(fold(raw).replace(/\s+/g, ' ').trim()) || ANSWER_NUM_RE.test(t)) return true;
  if (same.test(p) && same.test(closing(reply).slice(-2).join(' '))) return true; // «خلها مثل ما هي» لـ«أخلّيها مثل ما هي ولا…؟»
  if (CODE_RE.test(raw) || UPLOAD_RE.test(raw)) return false;
  const q = toks(closing(reply).slice(-2).join(' '));
  for (const w of toks(t)) if (q.has(w)) return true;
  return false;
}

// ── ردّ التطبيق ──
/** فقاعة العميل عند فشل الدور («⚠️ تعذّر الاتصال»، «⏱️ انتهت المهلة»، «تم إيقاف الرد»): قصيرة وبلا سؤال — ردّ نموذج يبدأ بـ«تعذّر…» وينتهي بسؤال ليس فقاعة */
function isBubble(raw) {
  const s = String(raw || '').trim();
  return s.length <= 160 && !/[?؟]/.test(s) && /^(?:⚠️|⏱️|🕯️|⏸️|تم إيقاف الرد|Response stopped)/.test(s);
}
/** آخر جمل الردّ مطويّةً (بلا كود ولا علامات ماركداون) — يُقرأ آخر ٧٠٠ حرف وحده: خطّيّ على أيّ طول */
function closing(a) {
  const s = fold(String(a || '').slice(-700)).replace(/```[\s\S]*?(?:```|$)/g, ' ').replace(/[*_`#>|]+/g, ' ').replace(/✅/g, ' ✅. ').replace(/[«»"“”]/g, ' ');
  return s.split(/(?<=[.!?؟…])\s+|\n+/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => /[ء-يa-z✅]/.test(x));
}
// سطر الرفض المُملى — يُقبل أينما ورد في آخر الردّ («أرسم الصورة الآن؟ (جوابك ابدأ يكفي)»)، إلّا منفيًّا
const DICTATED_RE = new RegExp('(?<![' + AL + '])(?<!(?:ما|لا|لن|لم|مو) )(?:ارسم|اعدل|اسوي) (?:الصور[ةه]|الفيديو) (?:الان|الحين) ?[?؟]');
// سؤال موافقة بلا مضمون («أبدأ؟»، «موافق؟»، «Shall I proceed?») — العرض في الجملة التي قبله
const BARE_Q_RE = new RegExp('^(?:(?:و|ف|هل|طيب|زين|تمام|اوكي|يعني|اذن|so|ok|okay)[ ،,]+)*(?:(?:تبيني|تبغاني|تريدني|تبي|تبيه|shall i|should i|can i|may i|do you want me to|want me to) )?(?:(?:ابدا|نبدا|ابدي|انفذ|نفذ|اعتمد|نعتمد|اكمل|نكمل|امشي|نمشي|اباشر|اسويها|اسويه|انفذها|انفذه|اعتمدها|ابدا فيها|ابدا فيه|ابدا به|ابدا بها|start|begin|proceed|go ahead|go|continue)(?: (?:الحين|الان|هسه|علي طول|التنفيذ|الشغل|علي هالفكره|علي هذي الفكره|now|then))?|موافق|تمام|جاهز|اوكي|زين|ماشي|تاكيدك|وش رايك|شو رايك|ايش رايك|رايك|ready|ok|okay|sound good|sounds good|good to go|deal)[ ]*[?؟]$');
const LEAD = '(?:(?:هل|طيب|زين|تمام|اوكي|يعني|اذن|و|ف|تبيني|تبغاني|تريدني|تبي|تحب|ودك|خلني|خليني|تود ان|تريد ان|تريد|ترغب في ان|ترغب ان|تحب ان|راح|اذا تمام عندك|اعتمد الوصف|اثبت الوصف)[ ،,]+)*';
const MN = '(?:ال|لل)?(?:صور[ةه]?|فيديو|رسم[ةه]|بوستر|شعار|لوجو|غلاف|نسخ[ةه]|مشهد)(?![' + AL + '])';
const ADV = '(?: (?:الان|الحين|الحينه|هسه|علي طول|كذا|لك|لكم|منها|منه|ياها|اياها))*';
// فعل رسم/توليد صريح بصيغة المتكلّم؛ مفعوله ضمير أو اسم وسيط أو لا شيء — «أرسم لك الجدول…» ليس منه
const DRAW_V = '(?:[وف]?(?:س|ب|راح |رح )?[ان](?:رسم|ولد)(?:ها|ه|هم|هن)?(?:لك|لي)?|[وف]?برسم(?:ها|ه)?(?:لك)?|(?:اقوم|اباشر) (?:ب|في )?(?:رسم|توليد)(?:ها|ه)?|(?:ابدا|نبدا|اباشر) (?:في )?(?:ب|بال|ال)?(?:رسم|توليد)(?:ها|ه)?|اعيد (?:رسم|توليد)(?:ها|ه)?|(?:رسم|توليد)(?= (?:ال)?(?:صور|فيديو|شعار|بوستر)))';
// فعل تعديل/صنع: يحتمل الكود، فيلزمه اسم الوسيط ملاصقًا («أعدّل الصورة…»، «أسوّي لك شعار…»، «أبدأ بتعديل الصورة…»)
const MAKE_V = '(?:[وف]?(?:س|ب)?[ان]?(?:عدل|غير|حول|سوي|صمم|نشئ|جهز)|(?:ابدا|نبدا|اباشر|اقوم) (?:في |ب)?(?:تعديل|انشاء|تصميم|تجهيز|توليد|رسم))';
const TAILW = '(?: [^ .?؟!]+){0,6}';
const DRAW_Q_RE = new RegExp('^' + LEAD + DRAW_V + ADV + '(?: ' + MN + TAILW + ')?' + ADV + '[ ،,]*(?:ابدا|تمام|اوكي|زين|موافق)? ?[?؟]$');
const MAKE_Q_RE = new RegExp('^' + LEAD + MAKE_V + '(?: لك| لكم)? ' + MN + TAILW + '[ ،,]*(?:ابدا)? ?[?؟]$');
const DRAW_S_RE = new RegExp('^' + LEAD + DRAW_V + ADV + '(?: ' + MN + TAILW + ')?' + ADV + '[.!…]?$');
const EN_Q_RE = /^(?:(?:shall|should|can|may) i |(?:do you )?want me to |would you like me to )?(?:generate|draw|create|redesign|regenerate|redraw) (?:(?:the|an?|your|this|that|new|another) )?(?:[a-z-]+ ){0,2}(?:image|picture|photo|video|logo|poster|illustration|artwork)(?: (?:now|for you|for it|to go with it|with [a-z0-9 '-]{1,40}|based on [a-z0-9 '-]{1,40}))? ?\?$|^(?:(?:shall|should|can) i |want me to )(?:draw|redesign|regenerate) (?:it|them|one)(?: now)? ?\?$/;
const OFFER_NEG_RE = /(?:^| )(?:ما|لا|لن|لم|مو|مب|مش|بدون|بلا|ماراح|مارح|won'?t|will not|not|no|without|never|don'?t|can'?t|cannot|need not|no need)(?= )/;
const unNeg = (c) => c.replace(/(?:^| )(?:مثل|زي|كل|متي|بعد|قبل|اول|لين|عشان|بدون|الين|وقت) ما(?= )/g, ' '); // «متى ما قلت»، «بدون ما نعيد» ليست نفيًا
// علامة تسليم أو تشغيل جارٍ في نصّ الردّ: الطلب خُدم — «تمام» بعده ليست طلبًا جديدًا
const SERVED_RE = new RegExp('✅|__img_|\\(صورة سابقة\\)|/i/[a-z0-9]{6}|(?<![' + AL + '])(?:رسمت|عدلت|سويت|صممت|ولدت|انشات|غيرت|حولت|جهزت|خلصت|طلعت|نزلت)(?:ها|ه)?(?![' + AL + '])|(?:^| )تم (?:ال)?(?:رسم|تعديل|توليد|انشاء|تحويل|تصميم|رفع)|قيد الانشاء|قيد التنفيذ|ما زالت|لسه|لسا|جاري[ةه]? |شغال[ةه]? الحين|still (?:rendering|generating|running)|in progress|here (?:it is|you go)');
// سياق كود/مستودع صريح في الجملة: ليست عرض رسم ولو ذكرت الصورة (قائمة بحدود كلمات: «لاندكروزر» و«ينرفع» ليستا كودًا)
const OFFER_CODE_RE = new RegExp('(?<![' + AL + '])(?:ال|بال|لل)?(?:كود|ملف|ملفات|صفح[ةه]|زر|ازرار|هيدر|فوتر|مستودع|فرع|سكربت|اختبار|دال[ةه]|متغير|مهل[ةه]|خزن[ةه]|اعدادات|استوديو|كانفس|جدول|مخطط|خادم|سيرفر|حزم[ةه]|تطبيق|موقع|واجه[ةه])(?![' + AL + '])|طلب سحب|(?<![' + AL + '])(?:ا|ن)?(?:صلح|رفع|دمج|نشر|حفظ)(?![' + AL + '])|بياني|تنحفظ|انحفظ|الحفظ'
  + '|\\b(?:css|html|json|svg|webp|png|jpe?g|pdf|api|sdk|npm|bundle|code|file|page|button|header|footer|repo|branch|commit|upload|path|script|test|bug|fix|endpoint|timeout|component|attribute|gallery|canvas|resize|responsive|report|migration)\\b|\\.[a-z]{2,4}(?![a-z])|[/<>{}]');
const INVITE_RE = /(?:اذا|لو|ان) (?:انت )?(?:موافق|تبي|تبغي|تمام|وافقت|حبيت|عجبتك)|قل ?لي|قول ?لي|متي (?:ما )?(?:قلت|اردت|تبي|حبيت|شئت)|عطني الضوء|(?:اعطيني|عطني|اكتب|قل|قول) ابدا|say (?:go|start|yes|the word)|let me know|when you'?re ready|ready when you are/;
// دعوة ملاصقة لفعل الرسم: «قل لي وأرسمها»، «اكتب ابدأ وأولّدها»، «جاهز أولّد الصورة متى ما قلت»، «إذا تبي أرسم نسخة ثانية قل لي»، «اكتب "ارسم…"» —
// لا «لو تبي أشرح لك كيف أرسم… قل لي» ولا «قل لي لو تبي أوقّف وما أرسم»
const SAY = '(?:قل ?لي|قول ?لي|(?:اكتب|قل|قول|عطني|اعطيني) ابدا|عطني الضوء(?: الاخضر)?)', WHEN = '(?:متي (?:ما )?(?:قلت|اردت|تبي|حبيت|شئت))', IF = '(?:(?:اذا|لو|ان) (?:انت )?(?:موافق|تبي|تبغي|تمام|وافقت|حبيت)(?: علي (?:ال)?(?:وصف|فكر[ةه]))?)';
const INVITE_DRAW_RE = new RegExp('(?:^| )' + SAY + ' ' + DRAW_V + '(?![' + AL + '])|(?<![' + AL + '])' + DRAW_V + '(?: ' + MN + ')?(?: [^ .?؟!]+){0,2} ' + WHEN + '|(?:^| )[وف]?' + IF + ' ' + DRAW_V + '(?![' + AL + '])|(?:^| )اكتب (?:لي )?ارسم ');
/** ردّ التطبيق ينتهي بعرض رسم/تعديل صورة/فيديو؟ '' ليس عرضًا · 'q' سؤال رسم («أرسم الصورة الآن؟») · 'i' دعوة («قل لي وأرسمها»، «اكتب "ارسم…"») */
function offerKind(assistantText) {
  const raw = String(assistantText || '');
  if (!raw.trim() || isBubble(raw) || /^\s*```/.test(raw)) return '';
  if (DICTATED_RE.test(fold(raw.slice(-400)).replace(/[*_`«»"“”]+/g, ''))) return 'q';
  const ss = closing(raw);
  if (!ss.length) return '';
  const last = ss[ss.length - 1], bare = BARE_Q_RE.test(last), c = bare ? (ss[ss.length - 2] || '') : last;
  if (!c || c.length > 120 || OFFER_NEG_RE.test(unNeg(c)) || SERVED_RE.test(c) || OFFER_CODE_RE.test(c)) return '';
  if (bare ? DRAW_S_RE.test(c) : (DRAW_Q_RE.test(c) || EN_Q_RE.test(c))) return 'q';
  if (!bare && INVITE_DRAW_RE.test(c)) return 'i';
  return ''; // «أعدّل الصورة؟» وحدها تحتمل شغل واجهة («…في رأس الصفحة مضغوطة. أعدّل الصورة؟»): تمرّ بالسطر المُملى أو في خيط طلب المالك
}
function offeredMedia(assistantText) { return !!offerKind(assistantText); }
// سؤال بدء بعد وصف الفكرة: «أبدأ؟»، «أنفّذها؟»، «أمشي على هالفكرة؟»، "Shall I proceed?" — لا «شو رايك؟» ولا «نعتمدها؟» (سؤالان بعد التسليم)
const START_Q_RE = new RegExp('^(?:(?:و|ف|هل|طيب|زين|تمام|اوكي|يعني|اذن|so|ok|okay)[ ،,]+)*(?:(?:تبيني|تبغاني|تريدني|shall i|should i|can i|may i|do you want me to|want me to) )?(?:(?:اعتمد|نعتمد)(?: (?:ال)?(?:فكر[ةه]|وصف))? و)?(?:ابدا|نبدا|ابدي|انفذ|انفذها|انفذه|اباشر|اسويها|اسويه|اطبقها|ابدا فيها|ابدا فيه|ابدا به|ابدا بها|جاهز ابدا|ا?مشي(?: عليه| عليها| علي \\S+)?|نمشي(?: عليه| عليها| علي \\S+)?|start|begin|proceed|go ahead)(?: (?:الحين|الان|هسه|علي طول|التنفيذ|الشغل|علي هالفكره|علي هذي الفكره|now|then))? ?[?؟]$');
// فعل تعديل/صنع بضمير يعود على ما طلبه المالك للتوّ: «أعدّلها على هذي الفكرة؟»، «أسوّيها لك؟»، «أجهّزه؟»
const PRON_Q_RE = new RegExp('^' + LEAD + '[وف]?(?:س|ب)?[ان]?(?:عدل|غير|حول|سوي|صمم|نشئ|جهز|طبق)(?:ها|ه)(?: لك| لكم)?(?: [^ .?؟!]+){0,4} ?[?؟]$');
// فعل متكلّم لغير الرسم في جملة العرض («أكتب لك الوصف أول. أبدأ؟»، «أضيف…»، «أراجع…»): البدء المعروض ليس الرسم
const OTHER_ACT_RE = new RegExp('^' + LEAD + '[وف]?(?:س|ب|راح |رح )?ا(?:ضيف|ضبط|خفي|حط|رجع|مسح|خزن|رتب|شيل|نقل|ربط|فتح|كتب|شرح|علمك|وصف لك|نشر|صلح|حذف|ختصر|رفع|راجع|دور|بحث|حسب|رسل|تاكد|شوف|قرا|جرب|لخص|ترجم)(?![' + AL + '])(?! ابدا)|^(?:ok,? |sure,? )?i(?:\'ll| will| can) (?:fix|add|write|change|update|move|remove|hide|store|rename|check|review|search|send|explain)\\b');
/** ردّ التطبيق يختم بسؤال بدء عن ما طلبه المالك للتوّ؟ (خيط الطلب: الجولة الأخيرة) */
function startAsk(assistantText) {
  const raw = String(assistantText || '');
  if (!raw.trim() || isBubble(raw) || /^\s*```/.test(raw)) return false;
  const ss = closing(raw);
  if (!ss.length) return false;
  const last = ss[ss.length - 1], before = ss[ss.length - 2] || '';
  if (!(START_Q_RE.test(last) || PRON_Q_RE.test(last) || (MAKE_Q_RE.test(last) && last.length <= 70) || (INVITE_RE.test(last) && /(?<![\u0621-\u064A])(?:ابدا|انفذ|اسويها|اعدلها|اطلعها)(?![\u0621-\u064A])/.test(last)))) return false;
  return !SERVED_RE.test(fold(raw.slice(-700))) && !OFFER_CODE_RE.test(ss.slice(-3).join(' ')) && !OTHER_ACT_RE.test(before) && !OTHER_ACT_RE.test(last) && !OFFER_NEG_RE.test(unNeg(last));
}
/** ردّ التطبيق سؤال معلّق عن طلب المالك — لا تسليم ولا تشغيل جارٍ ولا شغل مستودع (خيط الطلب: الجولة الوسطى) */
function pendingAsk(assistantText) {
  const raw = String(assistantText || '');
  if (!raw.trim() || isBubble(raw) || /^\s*```/.test(raw)) return false;
  const ss = closing(raw);
  if (!ss.length) return false;
  const last = ss[ss.length - 1], prev = ss[ss.length - 2] || '';
  // السؤال آخر جملة، أو قبل جملة شرح قصيرة («خريف ولا صيف؟ الخريف أخضر وضباب.»)، أو دعوة («جاهز أبدأ متى ما قلت.»)
  if (!/[?؟]$/.test(last) && !(/[?؟]$/.test(prev) && last.length <= 120 && !OFFER_NEG_RE.test(unNeg(last))) && !INVITE_RE.test(last)) return false;
  return !SERVED_RE.test(fold(raw.slice(-700))) && !OFFER_CODE_RE.test(ss.slice(-3).join(' '));
}
const __textOf = (m) => { const c = m && m.content; return typeof c === 'string' ? c : (Array.isArray(c) ? c.filter((b) => b && b.type === 'text').map((b) => String(b.text || '')).join('\n') : ''); };
const __hasImg = (m) => !!(m && Array.isArray(m.content) && m.content.some((b) => b && b.type === 'image'));
/** رسالة المالك عند i في خيط طلب وسائط؟ طلبها هو نفسه، أو جواب يردّد كلمة من سؤال التطبيق المعلّق عن طلبٍ قبله مباشرةً (جولة واحدة للخلف) */
function inThread(list, i, depth) {
  const u = list[i];
  if (!u || u.role !== 'user') return false;
  const t = __textOf(u);
  if (askedMedia(t, __hasImg(u))) return true;
  if (depth <= 0 || i < 2) return false;
  const a = list[i - 1];
  if (!a || a.role !== 'assistant') return false;
  const at = __textOf(a);
  return (pickAnswer(t) || echoAnswer(t, at)) && pendingAsk(at) && inThread(list, i - 2, depth - 1); // «الثانية»، «فكرة الجوال»: اختيار/جواب، لا «نعم» ولا «تمام» ولا «كمّل»
}
function goAt(list, i, text, tool) {
  const prev = i > 0 ? list[i - 1] : null;
  if (!prev || prev.role !== 'assistant') return false;
  const a = __textOf(prev), go = goAhead(text), k = go ? offerKind(a) : '';
  if (k && (go !== 'ack' || k === 'q')) return true; // (١) سؤال رسم + موافقة خالصة — «تمام» تحتاج سؤالًا لا دعوة
  if (tool === 'generate_video') return false; // (٢) للصور وحدها
  return ((!!go && startAsk(a)) || ((pickAnswer(text) || echoAnswer(text, a)) && pendingAsk(a) && !OTHER_ACT_RE.test(closing(a).slice(-1)[0] || ''))) && inThread(list, i - 2, 1); // «…أبدأ؟» + «ابدأ» · «مربّعة ولا طوليّة؟» + «مربّعة»
}
/** الحارس: طلب في رسالة المالك الأخيرة نفسها، أو موافقته الخالصة فيها على عرض رسم في ردّ التطبيق السابق مباشرةً (messages = المحادثة كما وصلت؛
    tool = الأداة المطلوبة — خيط الطلب لا يفتح generate_video). */
function allowedMedia(text, hasImage, messages, tool) {
  if (askedMedia(text, hasImage)) return true;
  const list = Array.isArray(messages) ? messages : [];
  let i = list.length - 1;
  while (i >= 0 && !(list[i] && list[i].role === 'user')) i--;
  if (i < 1) return false;
  const own = __textOf(list[i]), t = String(text || '');
  if (!t.trim() || own.indexOf(t.slice(0, 80)) === -1) return false; // النصّ المفحوص ليس نصّ الرسالة الأخيرة نفسها (الوكيل: محتوى على شكل كتل)
  /* فقاعة فشل الدور قبل «ابدأ» ثانية لا تُتخطّى: رسمة انتهت مهلتها قد تكون ما زالت جارية ومحسوبة — يُسأل المالك من جديد */
  return goAt(list, i, t, tool);
}

const PAID_MEDIA_TOOLS = ['generate_image', 'edit_image', 'generate_video'];
const REFUSAL = '✗ لم يُنفَّذ: المالك لم يطلب رسمًا ولا تعديل صورة ولا فيديو في رسالته الأخيرة، وكلّ تشغيل من رصيده. لا تكمل طلبًا قديمًا من السجلّ، ولا ترسم لتجرّب أو تشخّص. رسمة سابقة تُرفع برمزها (write_github image: "__IMG_N__") بلا رسم جديد. إن احتجت الرسم فعلًا فاسأله بهذا السطر حرفيًّا في آخر ردّك: «أرسم الصورة الآن؟» (أو «أعدّل الصورة الآن؟» / «أسوّي الفيديو الآن؟») — جوابه «ابدأ» أو «نعم» يكفي إذنًا؛ لا تطلب منه أن يعيد كتابة طلبه.';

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

module.exports = { askedMedia, allowedMedia, goAhead, echoAnswer, pickAnswer, offeredMedia, offerKind, pendingAsk, startAsk, notACommand, picsReplace, PLAN_DRAW_RE, PAID_MEDIA_TOOLS, REFUSAL, CAP_REFUSAL, waitNote };
