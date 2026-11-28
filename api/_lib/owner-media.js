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
   الإذن بغير طلب صريح في الرسالة الأخيرة طريقان، وكلاهما يقرأ **ردّ التطبيق السابق مباشرةً** لا السجلّ:
   (١) سؤال رسم: آخر جملة في الردّ (أو التي قبل «أبدأ؟») عرضُ رسم بصيغة المتكلّم — «أرسم الصورة الآن؟»، «تبيني أرسمها؟»، «اكتب ابدأ وأولّدها» —
       بلا نفي ولا سياق كود ولا تسليم، وجوابها موافقة قصيرة («ابدأ»، «نعم»…).
   (٢) خيط طلب: المالك نفسه طلب الوسيط في رسالته السابقة، والتطبيق ردّ بسؤال معلّق عنه («مربّعة ولا طوليّة؟»، «…أبدأ؟») بلا تسليم ولا شغل
       كود، وجوابه موافقة أو جواب قصير («مربّعة»، «الأولى»).
   المراجعة المستقلّة على الصيغة الأولى (فعل رسم في أيّ مكان من آخر ٤٠٠٠ حرف): موافقة على شغل كود يذكر صورة أو شعارًا، و«ما راح أرسم…»، وتلخيص
   يقتبس طلبًا قديمًا، وتسليم سابق — كلّها كانت تفتح الرسم (٧٥ من ١٠٧ ردًّا ليست عرضًا). لذلك: الجملة الأخيرة وحدها، وأفعال الرسم الصريحة، وما
   يحتمل الكود («أعدّل الصورة في الهيدر») مرفوض بقائمة سياق الكود. ما لا يُفهم يرجع للرفض، والرفض يملي على النموذج سؤالًا يمرّ جوابه. */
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
const W = (alts) => '(?:' + alts + ')';
const GO_START = W('ابد[اءئي]ا{0,3}|بلش|يل+ا+|يا?لله|نفذ(?:ها|ه|هم)?|كمل(?:ها|ه)?|سو(?:ي|ها|ه|يها|يه)?|اعتمد(?:ها|ه)?|توكل(?:نا)?|امشي?|انطلق|هيا|باشر|واصل|استمر|شغل(?:ها|ه)?|اشتغل(?: عليها| عليه)?|هات(?:ها|ه)|ابي(?:ها|ه)|ابغا(?:ها|ه)|طلع(?:ها|ه)|وري?ني(?: ياها| اياها)?|عطني (?:ياها|اياها)|go(?: ahead| for it| on)?|start|begin|proceed|do it|please do|let ?s (?:go|do it|start)');
const GO_YES = W('نعم|اي(?:ه|وه|وا|وة)?|اكيد|موافق|اجل|بلي|معتمد[ةه]?|yes|yep|yup|yeah|sure|approved|confirmed');
const GO_ACK = W('تما+م|اوك(?:ي+|يه|ي)?|ماشي|زين|طيب|تم|صح|مضبوط|جاهز|ok(?:ay)?|k|perfect|sounds good|looks good|👍|👌|✅');
// كلمات استحسان تسبق كلمة البدء («حلو ابدأ»، «خلاص سوّها») — وحدها ليست موافقة («تمام خلاص» = يكفي)
const GO_PRE = W('خلاص|حلو[ةه]?|ممتاز[ةه]?|جميل[ةه]?|عجبتني|تفضل|كفو|great|nice|cool');
const GO_FILL = W('الحين|الحينه|الان|هسه|حالا|يا بطل|يا وحش|يا غالي|لو سمحت|من فضلك|بسرعه|علي بركه الله|بسم الله|علي الله|والله|please|pls|now|right now|🔥|🙏|❤️|💪');
const WB = '(?= |$)';
const GO_LEAD_RE = new RegExp('^(?:(?:' + GO_YES + '|' + GO_ACK + '|' + GO_FILL + '|' + GO_PRE + ')' + WB + ' ?)*');
const GO_END_RE = new RegExp('(?:^| )(?:و|ف)?' + GO_START + '(?: ' + GO_FILL + ')*$'); // «الفكرة حلوة سوّها»، «يا خوي ابدأ»
const GO_START_RE = new RegExp('^(?:و|ف)?' + GO_START + WB);
const GO_YES_RE = new RegExp('^' + GO_YES + WB);
const GO_ACK_RE = new RegExp('^' + GO_ACK + WB);
const GO_PICK_RE = new RegExp('^(?:(?:الفكر[ةه]|الخيار|رقم|النسخ[ةه]|the) )?(?:ال)?(?:اول[يه]?|ثاني[ةه]?|ثالث[ةه]?|رابع[ةه]?|[1-9١-٩]|كلهم|الكل|الثنتين|both|first|second|third)(?: one)?(?: (?:' + GO_START + '|' + GO_FILL + '))*$');
// بعد كلمة الموافقة: تأجيل أو إيقاف أو تحويل إلى الكود أو سؤال — ليست موافقة على الرسم
const TAIL_HOLD_RE = /(?:^| )(?:و?بعدين|بكر[ةه]|لاحقا|later|tomorrow|wait|انتظر|استن[يا]|اصبر|لحظ[ةه]|دقيق[ةه]|stop|cancel|وقف|اوقف|الغ|الغي|الغاء|باي|bye|مع السلام[ةه]|away|back|over|only|فقط|خلاص|كفاي[ةه]|يكفي|شكرا|مشكور|يعطيك|thanks|thank you|ب?ال?كود|code|fix|pr|pull request|طلب سحب|ب?ال?(?:اصلاح|تصليح)|صلح\S*|اصلح\S*|ب?ال?زر|ال?حفظ|كلامك|ال?شرح|اشرح|كم|وش|شو|شنو|ايش|ليش|ليه|كيف|شلون|متي|وين|هل|what|how|why|when|where|which)(?= |$)/;
const TAIL_NEG_RE = /(?:^| )(?:لا|مو|مب|مش|ما|بدون|بلا|غير|not|no|without|don\'?t|never)(?= |$)((?: \S+){0,3})/g;
const TEXTISH_RE = /^ (?:ال)?(?:كتاب[ةه]|نص|نصوص|كلام|حروف|اسم|اسماء|شعار|لوجو|خلفي[ةه]|علام[ةه]|توقيع|اطار|text|logo|watermark|caption|background|border)(?= |$)/;
/** في الذيل نفي لغير الكتابة («بدون صور»، «لا ترسم») أو تأجيل/تحويل؟ «بدون كتابة في الصورة» و«ولا تحط نص» تعديلٌ لا نفي. */
function vetoTail(tail) {
  if (!tail) return false;
  if (TAIL_HOLD_RE.test(tail)) return true;
  TAIL_NEG_RE.lastIndex = 0;
  const t = tail.replace(/(?:^| )(?:مثل|زي|كل|متي|بعد|قبل|اول|لين|عشان|مثلما) ما(?= |$)/g, ' ').replace(/(?:^| )لا (?:تتاخر|تطول|تنسي)(?= |$)/g, ' '); // «مثل ما هي» و«لا تتأخّر» ليستا نفيًا
  for (let m; (m = TAIL_NEG_RE.exec(t));) { if (!TEXTISH_RE.test(m[1].replace(/^ (?:تحط|تكتب|تضيف|تخلي|تسوي|تحطي|ابي|ابغي|اريد|فيها|فيه) /, ' ')) && !TEXTISH_RE.test(m[1])) return true; }
  return false;
}
/** رسالة المالك موافقة قصيرة؟ 'start' كلمة بدء («ابدأ»، «يلا»، «سوّها») · 'yes' قبول صريح («نعم»، «موافق») أو اختيار («الأولى») ·
    'ack' تسليم («تمام»، «اوكي») · '' ليست موافقة (سؤال، نفي، تأجيل، تحويل إلى الكود، كلام طويل). */
function goAhead(text) {
  const raw = ownWords(text);
  if (!raw || /بدً/.test(raw)) return ''; // «أبدًا» ليست «ابدأ»
  const t = fold(raw).replace(/[\u{1F3FB}-\u{1F3FF}️]/gu, '').replace(/[«»"'’“”()]/g, ' ').replace(/[.!،,…~—–-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 90 || /[?؟]/.test(t) || WHY_RE.test(raw)) return '';
  if (GO_PICK_RE.test(t)) return 'yes';
  const lead = GO_LEAD_RE.exec(t)[0], rest = t.slice(lead.length);
  const st = GO_START_RE.exec(rest), end = !st && t.length <= 40 ? GO_END_RE.exec(t) : null;
  let kind = '', tail = '';
  if (st) { kind = 'start'; tail = rest.slice(st[0].length).trim(); }
  else if (end) return vetoTail(t.slice(0, end.index)) ? '' : 'start';
  else if (new RegExp('(?:^| )' + GO_PRE + WB).test(lead)) return ''; // «تمام خلاص»، «حلو» وحدها: استحسان أو «يكفي» لا إذن
  else if (GO_YES_RE.test(t)) { kind = 'yes'; tail = rest; }
  else if (GO_ACK_RE.test(t) || (lead && !rest && new RegExp('^(?:' + GO_FILL + WB + ' ?)+$').test(t))) { kind = 'ack'; tail = rest; }
  else return '';
  while (tail) { const m = new RegExp('^(?:و|ف)?(?:' + GO_FILL + '|' + GO_START + '|' + GO_YES + '|' + GO_ACK + ')' + WB + ' ?').exec(tail); if (!m) break; if (GO_START_RE.test(tail)) kind = 'start'; tail = tail.slice(m[0].length); }
  if (kind !== 'start' && tail.length > 40) return ''; // «تمام» ثمّ كلام طويل: رسالة أخرى لا موافقة
  return vetoTail(tail) ? '' : kind;
}
/** جواب قصير على سؤال التطبيق («مربّعة»، «ذهبي»، «١٠ ثواني») — لا أمر ولا سؤال ولا رفض ولا شكر */
function shortAnswer(text) {
  const raw = ownWords(text);
  const t = fold(raw).replace(/[«»"'“”().!،,…~—–-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 60 || /[?؟]/.test(t) || WHY_RE.test(raw)) return false;
  if (/^(?:لا|لأ|مو|مب|مش|ما|no|nope|not|شكرا|مشكور|يعطيك|thanks|thank you|خلاص|كفاي[ةه]|يكفي)(?= |$)/.test(t)) return false;
  return !vetoTail(t) && !UPLOAD_RE.test(raw) && !CODE_RE.test(raw);
}

/** ملاحظة على الفكرة وسط النقاش («خلّ الجوال في النص والعوالم تطلع من الشاشة») — لا شكوى ولا كود ولا رفع ولا نفي للرسم ولا سؤال */
function refines(text) {
  const raw = ownWords(text);
  return !!raw && raw.length <= 300 && !/[?؟]\s*$/.test(raw) && !WHY_RE.test(raw) && !NEG_RE.test(raw) && !CODE_RE.test(raw) && !UPLOAD_RE.test(raw) && !TAIL_HOLD_RE.test(fold(raw).replace(/[.!،,…]+/g, ' '));
}

// ── ردّ التطبيق ──
const BUBBLE_RE = /^\s*(?:⚠️|⏱️|🕯️|⏸️|⛔)|^\s*(?:تم إيقاف|تعذّر|انتهت مهلة|Response stopped|Request timed out)/;
/** آخر جمل الردّ مطويّةً (بلا كود ولا علامات ماركداون) — يُقرأ آخر ٧٠٠ حرف وحده: خطّيّ على أيّ طول */
function closing(a) {
  const s = fold(String(a || '').slice(-700)).replace(/```[\s\S]*?(?:```|$)/g, ' ').replace(/[*_`#>|]+/g, ' ').replace(/✅/g, ' ✅. ').replace(/[«»"“”]/g, ' ');
  return s.split(/(?<=[.!?؟…])\s+|\n+/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => /[ء-يa-z✅]/.test(x));
}
// سؤال موافقة بلا مضمون («أبدأ؟»، «موافق؟»، «Shall I proceed?») — العرض في الجملة التي قبله
const BARE_Q_RE = new RegExp('^(?:(?:و|ف|هل|طيب|زين|تمام|اوكي|يعني|اذن|so|ok|okay)[ ،,]+)*(?:(?:تبيني|تبغاني|تريدني|تبي|تبيه|shall i|should i|can i|may i|do you want me to|want me to) )?(?:(?:ابدا|نبدا|ابدي|انفذ|نفذ|اعتمد|نعتمد|اكمل|نكمل|امشي|نمشي|اباشر|اسويها|اسويه|انفذها|انفذه|اعتمدها|ابدا فيها|ابدا فيه|ابدا به|ابدا بها|start|begin|proceed|go ahead|go|continue)(?: (?:الحين|الان|هسه|علي طول|التنفيذ|الشغل|علي هالفكره|علي هذي الفكره|now|then))?|موافق|تمام|جاهز|اوكي|زين|ماشي|تاكيدك|وش رايك|شو رايك|ايش رايك|رايك|ready|ok|okay|sound good|sounds good|good to go|deal)[ ]*[?؟]$');
// فعل رسم/توليد صريح بصيغة المتكلّم (أو أمرًا يقترحه التطبيق: «اكتب "ارسم الآن…"») — يكفي وحده
const DRAW_VERB_RE = new RegExp('(?<![' + AL + '])[وفل]?(?:س|ب|راح |رح |بـ)?[ان](?:رسم|ولد)(?:ها|ه|هم|لك|لي|هن)?(?![' + AL + '])|(?<![' + AL + '])[وف]?برسم(?:ها|ه)?(?![' + AL + '])'
  + '|\\b(?:generate|draw|render|redesign|regenerate|redraw)\\b (?:(?:the|an?|your|this|that|new|another) ){0,3}(?:image|picture|photo|video|logo|poster|illustration|artwork)s?\\b|\\b(?:draw|redesign) (?:it|them|one)\\b');
// فعل تعديل/صنع ملاصق لاسم الوسيط نفسه («أعدّل الصورة»، «بسوّي لك صورة»، «أنشئ الفيديو») — يحتمل الكود، فيُقبل في جملة قصيرة بلا سياق كود
const MAKE_NOUN_RE = new RegExp('(?<![' + AL + '])[وف]?(?:س|ب)?[ان]?(?:عدل|غير|حول|سوي|صمم|نشئ|صنع)(?:ها|ه)? (?:لك |لكم )?(?:ال)?(?:صور[ةه]?|فيديو|رسم[ةه]|بوستر)(?![' + AL + '])'
  + '|\\b(?:create|make|produce|edit)\\b (?:(?:the|an?|your|this|that|new|another) ){1,3}(?:image|picture|photo|video|poster|illustration|artwork)s?\\b');
const OFFER_NEG_RE = /(?:^| )(?:ما|لا|لن|لم|مو|مب|مش|بدون|بلا|ماراح|مارح|won'?t|will not|not|no|without|never|don'?t|can'?t|cannot|need not|no need)(?= )/;
const unNeg = (c) => c.replace(/(?:^| )(?:مثل|زي|كل|متي|بعد|قبل|اول|لين|عشان|بدون|الين|وقت) ما(?= )/g, ' '); // «متى ما قلت»، «بدون ما نعيد» ليست نفيًا
const OFFER_DONE_RE = new RegExp('✅|__img_|\\(صورة سابقة\\)|/i/[a-z0-9]{6}|جاهز[ةه] ومرفوع|(?:ال)?(?:صور[ةه]?|فيديو) (?:جاهز[ةه]?|مرفوع[ةه]?|انرفع\\S*)|(?<![' + AL + '])(?:رسمت|عدلت|سويت|صممت|ولدت|انشات|غيرت|حولت|جهزت|خلصت)(?:ها|ه)?(?: (?:لك )?(?:ال)?(?:صور|فيديو|رسم|شعار|لوجو|بوستر))?(?![' + AL + '])|(?:^| )تم (?:ال)?(?:رسم|تعديل|توليد|انشاء|تحويل|تصميم|رفع)');
// سياق كود/إصلاح/رفع في الجملة: ليست عرض رسم ولو ذكرت الصورة
const OFFER_CODE_RE = new RegExp('كود|ملف|صفح[ةه]|زر(?![' + AL + '])|ازرار|هيدر|فوتر|قائم[ةه]|مستودع|فرع|طلب سحب|دمج|ادمج|انشر|النشر|حفظ|تنحفظ|انحفظ|ارفع|رفع|مسار|رابط|روابط|سكربت|اختبار|دال[ةه]|متغير|مهل[ةه]|مفتاح|خزن[ةه]|اعدادات|واجه[ةه]|استوديو|معرض|مجلد|كانفس|بياني|جدول|مخطط|خادم|سيرفر|ترجم[ةه]|مستخدم|رمزي[ةه]|بطاقات|تحميل|ضغط|اصلح|اصلاح|تصليح|صلح|خلل|خطا|عطل|يتاخر|تتاخر|ما تطلع|ما تظهر'
  + '|موقع|تخزين|علام[ةه] مائي|object-fit|بنر|بانر|تلقائي|الليلي'
  + '|css|html|json|svg|webp|png|jpe?g|pdf|api|sdk|npm|bundle|code|file|page|button|header|footer|banner|repo|branch|commit|upload|path|script|test|bug|fix|endpoint|timeout|component|attribute|gallery|canvas|thumbnail|resize|responsive|report|migration|tag|\\bci\\b|\\.[a-z]{2,4}(?![a-z])|[/<>{}]');
// فعل متكلّم لغير الرسم («أضيف»، «أغيّر مكان…»، «أكتب»، «أشرح»): ردّ يقترح شغلًا آخر ليس سؤالًا معلّقًا عن الوسيط
const OTHER_ACT_RE = new RegExp('(?<![' + AL + '])[وف]?(?:س|ب|راح |رح )?ا(?:ضيف|ضبط|خفي|حط|رجع|مسح|خزن|رتب|كبر|صغر|شيل|نقل|ربط|فتح|كتب|شرح|علمك|وصف|نشر|صلح|حذف|ختصر|رفع)(?![' + AL + ']) (?!(?:ابدا|نعم|موافق|تم)(?![' + AL + ']))'
  + '|(?<![' + AL + '])[وف]?(?:س|ب|راح |رح )?ا(?:عدل|غير|بدل|حول)(?![' + AL + ']) (?!(?:لك |لكم )?(?:ال)?(?:صور[ةه]?|فيديو|رسم[ةه]|بوستر)(?![' + AL + ']))'
  + '|\\bi(?:\'ll| will| can) (?:fix|add|edit|make|write|change|update|move|remove|hide|store|rename)\\b');
const INVITE_RE = /(?:اذا|لو|ان) (?:انت )?(?:موافق|تبي|تبغي|تمام|وافقت|حبيت|عجبتك)|قل ?لي|قول ?لي|متي (?:ما )?(?:قلت|اردت|تبي|حبيت|شئت)|تبيني|عطني الضوء|(?:اعطيني|عطني|اكتب|قل|قول) ابدا|اختر (?:رقم|وحد[ةه]|واحد[ةه]|فكر[ةه])|say (?:go|start|yes|the word)|let me know|when you'?re ready|ready when you are/;
/** ردّ التطبيق يعرض رسمًا/تعديل صورة/فيديو في آخره؟ يعيد '' أو 'q' (ينتهي بسؤال) أو 'i' (دعوة: «قل لي وأرسمها») أو 's' (عرض بلا سؤال). */
function offerKind(assistantText) {
  const raw = String(assistantText || '');
  if (!raw.trim() || BUBBLE_RE.test(raw) || /^\s*```/.test(raw)) return '';
  const ss = closing(raw);
  if (!ss.length) return '';
  const last = ss[ss.length - 1], bare = BARE_Q_RE.test(last);
  const c = bare ? (ss[ss.length - 2] || '') : last;
  if (!c || c.length > 260) return '';
  const draw = DRAW_VERB_RE.test(c) || (MAKE_NOUN_RE.test(c) && c.length <= 70);
  if (!draw || OFFER_NEG_RE.test(unNeg(c)) || OFFER_DONE_RE.test(c) || OFFER_CODE_RE.test(c)) return '';
  return /[?؟]$/.test(last) ? 'q' : (INVITE_RE.test(c) || INVITE_RE.test(last) ? 'i' : 's');
}
function offeredMedia(assistantText) { return !!offerKind(assistantText); }
/** ردّ التطبيق سؤال/دعوة معلّقة — لا تسليم ولا نفي رسم ولا شغل كود في آخره (لخيط طلب المالك) */
function pendingAsk(assistantText) {
  const raw = String(assistantText || '');
  if (!raw.trim() || BUBBLE_RE.test(raw) || /^\s*```/.test(raw)) return false;
  const ss = closing(raw);
  if (!ss.length) return false;
  const two = ss.slice(-2).join(' '), last = ss[ss.length - 1], four = ss.slice(-4).join(' ').slice(-320); // خطّة كود من بنود ثمّ «أبدأ؟»: يُقرأ ما قبل السؤال
  if (!/[?؟]$/.test(last) && !INVITE_RE.test(two)) return false;
  if (OFFER_DONE_RE.test(fold(raw.slice(-700))) || OFFER_CODE_RE.test(four) || OTHER_ACT_RE.test(four)) return false;
  return !(OFFER_NEG_RE.test(unNeg(two)) && /رسم|ولد|توليد|صور|فيديو|draw|generate|image|video/.test(two));
}
const __textOf = (m) => { const c = m && m.content; return typeof c === 'string' ? c : (Array.isArray(c) ? c.filter((b) => b && b.type === 'text').map((b) => String(b.text || '')).join('\n') : ''); };
const __hasImg = (m) => !!(m && Array.isArray(m.content) && m.content.some((b) => b && b.type === 'image'));
/** رسالة المالك عند i في خيط طلب وسائط؟ طلبها هو نفسه، أو جواب قصير على سؤال معلّق عن طلبٍ قبله (حتّى جولتين للخلف) */
function inThread(list, i, depth) {
  const u = list[i];
  if (!u || u.role !== 'user') return false;
  const t = __textOf(u);
  if (askedMedia(t, __hasImg(u))) return true;
  if (depth <= 0 || i < 2 || !(shortAnswer(t) || goAhead(t) || refines(t))) return false;
  const a = list[i - 1];
  return !!(a && a.role === 'assistant' && pendingAsk(__textOf(a)) && inThread(list, i - 2, depth - 1));
}
function goAt(list, i, text) {
  const prev = i > 0 ? list[i - 1] : null;
  if (!prev || prev.role !== 'assistant') return false;
  const a = __textOf(prev), go = goAhead(text);
  if (go) { const k = offerKind(a); if (k && (go === 'start' || k === 'q' || (go === 'yes' && k === 'i'))) return true; } // (١) سؤال رسم
  return (!!go || shortAnswer(text)) && pendingAsk(a) && inThread(list, i - 2, 2); // (٢) خيط طلب المالك
}
/** الحارس: طلب في رسالة المالك الأخيرة نفسها، أو موافقته فيها على عرض رسم في ردّ التطبيق السابق مباشرةً (messages = المحادثة كما وصلت). */
function allowedMedia(text, hasImage, messages) {
  if (askedMedia(text, hasImage)) return true;
  const list = Array.isArray(messages) ? messages : [];
  let i = list.length - 1;
  while (i >= 0 && !(list[i] && list[i].role === 'user')) i--;
  if (i < 1) return false;
  const own = __textOf(list[i]), t = String(text || '');
  if (!t.trim() || own.indexOf(t.slice(0, 80)) === -1) return false; // النصّ المفحوص ليس نصّ الرسالة الأخيرة نفسها (الوكيل: محتوى على شكل كتل)
  if (goAt(list, i, t)) return true;
  /* فقاعة التطبيق («⚠️ تعذّر الاتصال»، «⏱️ انتهت المهلة»، «تم إيقاف الرد») ليست ردًّا: «ابدأ» أُعيدت بعد فشل الدور تُقرأ كالأولى */
  const p = list[i - 1], pp = list[i - 2];
  if (p && p.role === 'assistant' && BUBBLE_RE.test(__textOf(p)) && pp && pp.role === 'user' && (goAhead(__textOf(pp)) || shortAnswer(__textOf(pp))) && fold(ownWords(__textOf(pp))) === fold(ownWords(t))) return goAt(list, i - 2, __textOf(pp));
  return false;
}

/** تنبيه الدور حين مرّ الحارس بالموافقة لا بطلب صريح: قاعدة الصور العامّة تقول «العبرة بالرسالة الحاليّة فقط» — هذه موافقته عليها */
const GO_NOTE = '[موافقة المالك — هذا الدور]: رسالته هذه موافقة على الرسم/تعديل الصورة/الفيديو الذي عرضتَه في ردّك السابق. نفّذه الآن بالأداة كما اتّفقتما (مرّة واحدة، بلا سؤال ثانٍ وبلا إعادة شرح)، وإن غيّر شيئًا في رسالته فطبّقه.';
function goNote(text, hasImage, messages) { return (!askedMedia(text, hasImage) && allowedMedia(text, hasImage, messages)) ? GO_NOTE : ''; }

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

module.exports = { askedMedia, allowedMedia, goAhead, shortAnswer, refines, offeredMedia, offerKind, pendingAsk, goNote, GO_NOTE, notACommand, picsReplace, PLAN_DRAW_RE, PAID_MEDIA_TOOLS, REFUSAL, CAP_REFUSAL, waitNote };
