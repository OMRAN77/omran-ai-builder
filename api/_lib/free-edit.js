'use strict';
/* api/_lib/free-edit.js — v-free-edit (قرار المالك ١٦ ديسمبر: «2 باليوم مجاني»).
   العرض: مستخدم مجّانيّ أرفق سيّارة وجنوطًا وكتب «ضع الرنقات على السياره» — فردّ عليه المحرّك «تعديل الصور في النسخة الاحترافيّة».
   القرار: للمسجَّل بلا اشتراك تعديلان على صورة في اليوم بلا نقاط (FREE_EDIT_DAILY يغيّره المالك بلا نشر، و٠ يطفئه)، وبعدهما النقاط
   كما كانت. الحجز ذرّيّ في عدّاد اليوم (takeMeter) ويُردّ إن لم تخرج صورة. المشترك والمالك وVIP والضيف كما كانوا حرفيًّا. */
const BUCKET = 'free-edit';
const CAP_DEFAULT = 2;

function cap(env) {
  const e = env || process.env;
  const raw = e.FREE_EDIT_DAILY === undefined || e.FREE_EDIT_DAILY === null ? '' : String(e.FREE_EDIT_DAILY).trim();
  if (!raw) return CAP_DEFAULT;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 20) : CAP_DEFAULT;
}

/** يحجز تعديلًا مجّانيًّا لهذا اليوم: true = حُجز (لا نقاط). لا يرمي — أيّ عطب = false فيسري الخصم العاديّ. */
async function take(username, deps) {
  const d = deps || {};
  try {
    if (!username) return false;
    const c = cap(d.env);
    if (c <= 0) return false;
    const tier = await (d.resolveTier || require('./tier.js').resolveTier)(username);
    if (!tier || tier.tier !== 'free') return false;
    return !!(await (d.takeMeter || require('./_usage.js').takeMeter)(username, BUCKET, c));
  } catch (e) { return false; /* guard-ok — عطب العدّاد لا يمنح مجّانًا ولا يمنع الخصم العاديّ */ }
}

/** يردّ الحجز حين لا تخرج صورة — أفضل جهد ولا يرمي. */
async function giveBack(username, deps) {
  const d = deps || {};
  try { if (username) await (d.giveMeter || require('./_usage.js').giveMeter)(username, BUCKET); }
  catch (e) { require('./_swallow.js').swallow(e, '_lib/free-edit:giveBack'); /* ردّ الحجز أفضل جهد */ }
}

/* طلب تعديل على الصورة المرفقة في دور المحادثة المجّانيّ: أمر قصير بفعل تعديل في أوّل كلمة، لا سؤال ولا نفي ولا كود.
   العميل يلتقط أغلب الصيغ قبل الخادم (__imgEditRe)؛ هذا لما فاته — فيُنفَّذ التعديل بدل «في النسخة الاحترافيّة». */
const B = '(?:^|[\\s،,.!؟?«"\'(])(?:و|ف)?';
const E = '(?=$|[\\s،,.!؟?»"\')])';
const VERB_RE = new RegExp(B + '(?:عدّ?ل(?:ها|ه|ي)?|غيّ?ر(?:ها|ه|ي)?|بدّ?ل(?:ها|ه|ي)?|حوّ?ل(?:ها|ه|ي)?|لوّ?ن(?:ها|ه|ي)?|ضع(?:ها|ه|ي)?|حطّ?(?:ها|ه|ي)?|ركّ?ب(?:ها|ه|ي)?|لبّ?س(?:ها|ه|ي)?|ضيف|أضف|اضف|احذف|امسح|شيل|أزل|ازل|اجعل(?:ها|ه)?|خلّ?(?:ها|ه|ي)?|كبّ?ر(?:ها|ه)?|صغّ?ر(?:ها|ه)?|حسّ?ن(?:ها|ه)?|ادمج|دمج|edit|change|replace|remove|add|put|make|turn|convert|recolor|enhance|merge|combine)' + E, 'i');
const NOT_RE = /(?:^|[\s،,.!؟?«"'(])(?:لا|ما|بدون|مو|مب|مش|ليش|ليه|لماذا|كيف|هل|وش|شو|ايش|متى|وين|why|how|what|can|could|don'?t|do\s+not)(?=$|[\s،,.!؟?»"')])/i;
const CODE_RE = /(كود|الكود|ملف|ملفّ|الصفحة|الصفحه|الواجهة|التطبيق|الزر|المستودع|الخادم|السيرفر|\bcode\b|\bfile\b|\bapp\b|\bbutton\b)/i;

/* v-free-compose (المالك ٢٩ ديسمبر «شوف المزود معطى المستخدم حقه في هذا»): «ارسم صورة تعبّر عن هذا الموضوع… وتشتمل على هذه الصورة» بعد بيتَي شعر.
   «ارسم/صمّم» ليس فعل تعديل، لكنّه مع إشارة صريحة للصورة المرفقة طلب تركيب عليها — وهو نفس التعديل المجّانيّ. النصّ قبل الأمر (قصيدة، وصف)
   قد يحمل «لا/ما»، فالنفي والاستفهام يُفحصان حول الأمر وحده لا في النصّ كلّه. */
const DRAW_RE = new RegExp(B + '(?:[اأ]رسم(?:ها|ه|لي|\\s+لي)?|صمّ?م(?:ها|ه|لي)?|اصنع|[اأ]نشئ|draw|paint|design|create)' + E, 'i');
const REF_RE = /(?:هذه|هذي|هاذي|هاي)\s+(?:ال)?صور[ةه]|(?:ال)?صور[ةه]\s+(?:ال)?مرفق[ةه]|(?:^|\s)(?:و|ب|ل|ك)?صورتي(?=$|[\s،,.!])|\b(?:this|the\s+attached|attached|my)\s+(?:image|photo|picture)\b/i;

function wantsEdit(text) {
  const t = String(text || '').replace(/\n*\[[^\[\]\n]*\]\s*$/, '').trim();
  if (!t || /[?؟]\s*$/.test(t) || CODE_RE.test(t)) return false;
  if (t.length <= 300 && !NOT_RE.test(t) && VERB_RE.test(t)) return true;
  const m = t.length <= 600 && REF_RE.test(t) ? DRAW_RE.exec(t) : null;
  return !!m && !NOT_RE.test(t.slice(Math.max(0, m.index - 12)));
}

module.exports = { BUCKET, CAP_DEFAULT, cap, take, giveBack, wantsEdit };
