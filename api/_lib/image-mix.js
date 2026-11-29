'use strict';
/* image-mix.js — v-mix-real (المالك ٢٩ نوفمبر ٢٠٢٦: «الدمج بين نانو وGPT مش عاجبني، شوف كيف تقدر تسويهم»).
   وضع «دمج نانو + GPT» كان مرشّحين مستقلّين بالتوازي وحكمًا يختار صورة محرّك واحد ويرمي الأخرى — «مافي دمج بين الاثنين — الناتج صفر» (٢٤ سبتمبر)،
   وكان المالك اختار في ٢٣ سبتمبر دمجًا متسلسلًا ثمّ عاد التوازي بعد ثلاثة أيّام بلا قرار منه. هنا الدمج المتسلسل الفعليّ للتوليد والتعديل الإبداعيّ:
     ١) GPT يرسم المسودّة — الفكرة والتكوين (أقواهما في اتّباع الطلب).
     ٢) برو يعيد رسم المسودّة نفسها بدقّته (2K/4K وبالنسبة المطلوبة)، وصورة المالك إن وُجدت مرجع الهويّة — وتُرسل آخرًا فالناتج بنسبة أبعادها.
     ٣) حكم واحد (في deliver) بين النهائيّ والمسودّة: الإنهاء لا يُفسد مسودّة جيّدة. التعادل وعطل الحكم = النهائيّ؛ وطلب فيه كتابة = المسودّة أوّلًا
        (برو قد يكسر الحروف عند إعادة الرسم).
   رسمتان لا ثلاث (لا «تلميع كتابة» يعيد رسم الصورة كلّها بدقّة GPT)، وصورة واحدة اشتغل عليها المحرّكان. محرّك تعطّل = الآخر وحده بطلب المالك
   نفسه، وسطر المحرّك يقول من اشتغل (`mix:gpt>nano-pro` · `mix:openai` · `mix:nano-pro`).
   لا يدخل هنا: التعديل الموضعيّ، تبديل الأشخاص، الكتابة، دمج عدّة صور، الدعاء، الخام — إعادة رسمها مرّتين تُضيع دقّتها؛ تبقى على مسارها في
   maha-image. لم يُقَس على المحرّكات الحيّة (كلّ رسمة من رصيد المالك): الترتيب GPT ← برو اختير لأنّ ناتج برو أعلى دقّة فيكون هو النهائيّ. */
const { buildMixFinalPrompt } = require('./image-prompt');
const { compareImages, looksUnchanged } = require('./image-diff');

/** هل الطلب يدخل الدمج المتسلسل؟ f = { extras, prayer, raw, edit, restyle, reimagine, elevate, sceneUpgrade } */
function sequential(f) {
  return !f.extras && !f.prayer && !f.raw && (!f.edit || !!(f.restyle || f.reimagine || f.elevate || f.sceneUpgrade));
}

/** جسم نداء الإنهاء: التعليمة، ثمّ المسودّة، ثمّ المصدر آخرًا إن وُجد */
function finalBody(o, draft) {
  const parts = [{ text: buildMixFinalPrompt(o.request, !!o.source, o.identity) }, { inlineData: { mimeType: draft.mime || 'image/png', data: draft.b64 } }];
  if (o.source) parts.push({ inlineData: { mimeType: o.source.mime || 'image/png', data: o.source.data } });
  return { contents: [{ parts: parts }], generationConfig: o.generationConfig };
}

/** المرحلة الثانية: محاولة واحدة بمهلة ما بقي؛ فشلها = null (تُسلَّم المسودّة وحدها — لا احتياط مدفوع فوق رسمة GPT) */
async function finalize(o, draft, budget) {
  if (!(budget >= 20000)) return null;
  const r = await o.fetchImage({ maxAttempts: 1, timeoutMs: Math.max(15000, budget), url: o.endpoint,
    init: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(finalBody(o, draft)) } });
  const p = ((((((r || {}).data || {}).candidates || [])[0] || {}).content || {}).parts || []).find(function (x) { return x && x.inlineData && x.inlineData.data; });
  return (r && r.response && r.response.ok && p) ? { b64: p.inlineData.data, mime: p.inlineData.mimeType || 'image/png', engine: 'mix:gpt>' + o.engine } : null;
}

/** مسودّة GPT هي صورة المالك نفسها تقريبًا (لم ينفّذ)؟ لا تُنهى مسودّة ثابتة: برو يُؤمر فيها بـ«حافظ على المسودّة» فيدفع المالك رسمتين لصورته */
function draftUnchanged(o, draft) {
  if (!o.source) return false;
  try { return looksUnchanged(compareImages(o.source.data, draft.b64), true); } catch (e) { return false; } /* guard-ok — صورة لا تُفكّ = لا قياس، تُنهى كما هي */
}

/** o = { budget(): ms باقية, gpt(ms) → مرشّح|null, pro(ms?) → مرشّح|null, textFirst, fetchImage, endpoint, generationConfig, request, source, identity, engine }
    → مصفوفة مرشّحَين [الأوّل يكسب التعادل]، أو مرشّح واحد (محرّك تعطّل)، أو null (تعطّل الاثنان).
    الميزانيّات (مراجعة مستقلّة): المسودّة تترك ٦٥ث للإنهاء والحكم؛ الإنهاء يترك ٣٠ث للحكم؛ وبرو وحده بعد GPT بطيء = محاولة واحدة بما بقي
    ناقص ٢٥ث للحكم (بلا ميزانيّة كانت محاولاته المعتادة فوق ١١٠ث GPT تتجاوز سقف ٣٠٠ث فتضيع صورة مدفوعة). GPT فشل فورًا (بقي ≥ ١٩٠ث) =
    برو بمحاولاته المعتادة كأيّ طلب. o.budget يحصره الموجِّه بمهلة أداة المحادثة (maxMs) حين يأتي الطلب منها. */
async function runSequential(o) {
  const draftBudget = Math.min(110000, o.budget() - 65000);
  const draft = draftBudget >= 20000 ? await o.gpt(draftBudget).catch(function () { return null; }) : null;
  if (draft && !draftUnchanged(o, draft)) {
    draft.engine = 'mix:openai';
    const fin = await finalize(o, draft, Math.min(90000, o.budget() - 30000)).catch(function () { return null; });
    return fin ? (o.textFirst ? [draft, fin] : [fin, draft]) : draft;
  }
  const left = o.budget(); /* GPT فشل، أو رجّع الصورة نفسها: برو وحده بطلب المالك (محاولة مستقلّة كما كان في المرشّحَين) */
  const solo = left >= 45000 ? await o.pro(left < 190000 ? left - 25000 : undefined).catch(function () { return null; }) : null;
  if (solo) solo.engine = 'mix:' + solo.engine;
  return solo || null;
}

module.exports = { sequential, finalBody, finalize, runSequential, draftUnchanged };
