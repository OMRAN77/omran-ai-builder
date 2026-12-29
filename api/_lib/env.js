// api/_lib/env.js — فهرس واحد لكل متغيّر بيئة يطلبه هذا المستودع.
//
// لماذا لا يصرخ عند الإقلاع: كل ملف في api/ دالّة بلا خادم مستقلّة. رمْيُ
// خطأ وقت التحميل يعني ٥٠٠ صامتة على تلك الدالّة كلّها — وهو بالضبط نوع
// العطب الذي نحاول إنهاءه. فالصراخ هنا **عند نقطة الاستخدام**: رسالة
// صريحة تسمّي المتغيّر الغائب والميزة المتعطّلة، بدل انهيار غامض أعمق.
//
// لا يقرأ هذا الملفّ قيمة أيّ سرّ ولا يطبعها. الحضور فقط.

// kind: core = بدونه لا يعمل شيء · feature = ميزة واحدة تتعطّل
//       tunable = له بديل آمن في الكود · money = باب مقفل، حضورٌ فقط
const SPEC = {
  AUTH_SECRET:            ['core',    'الجلسات وبوّابة المالك'],
  AUTH_SECRET_PREVIOUS:   ['tunable', 'مناوبة السرّ: يُقرأ به السجلّ القديم ثمّ يُعاد تعميته بالجديد'],
  CRON_SECRET:            ['tunable', 'Vercel يرسله مع نداء الجرد اليوميّ /api/email-sweep فلا يمرّ غيره — بدونه يمرّ أيّ نداء لكن مرّة كلّ ٢٠ ساعة (v-unverified-email)'],
  OWNER_USERNAME:         ['core',    'بوّابة المالك'],
  MONITOR_KEY:            ['core',    'المراقبة الخارجية'],
  UPSTASH_REDIS_REST_URL: ['core',    'قاعدة البيانات'],
  UPSTASH_REDIS_REST_TOKEN:['core',   'قاعدة البيانات'],
  CLOUDFLARE_TURN_KEY_ID: ['feature', 'غرفة الربع: خوادم الترحيل (TURN) للشبكات التي تمنع الاتّصال المباشر — بدونه STUN وحده (v-talk-room-turn)'],
  CLOUDFLARE_TURN_API_TOKEN:['feature','غرفة الربع: رمز مفتاح TURN (يبقى في الخادم؛ المتصفّح يأخذ بيانات قصيرة العمر)'],
  TURN_DAILY_CAP:         ['tunable', 'بديل: ٤٠٠ — بيانات TURN في اليوم (حماية من تجاوز الباقة المجّانيّة؛ بعده STUN وحده)'],
  GEMINI_API_KEY:         ['feature', 'المحرّك الأساسي'],
  OPENAI_API_KEY:         ['feature', 'محرّك بديل'],
  ANTHROPIC_API_KEY:      ['feature', 'محرّك بديل'],
  GROQ_API_KEY:           ['feature', 'محرّك بديل · السلسلة المجانية'],
  MISTRAL_API_KEY:        ['feature', 'محرّك بديل · السلسلة المجانية'],
  // v-tiers: طبقات المحادثة — كلّها لها بديل آمن في tier.js
  FREE_DAILY:             ['tunable', 'بديل: ٢٠ — رسائل المسجَّل المجاني يوميًّا على السلسلة المجّانيّة (v-free-20)'],
  FREE_FIRST_DAY:         ['tunable', 'بديل: ٢٠ — رسائل المسجَّل المجاني في يوم تسجيله (v-free-first-day)'],
  GUEST_DAILY:            ['tunable', 'بديل: ٠ — رسائل الضيف يوميًّا (التسجيل أوّلًا)'],
  SUB_DAILY_BASIC:        ['tunable', 'بديل: ٥٠ — سقف حماية باقة عادية'],
  SUB_DAILY_PRO:          ['tunable', 'بديل: ١٠٠ — سقف حماية باقة برو (v-plan-routing)'],
  SUB_DAILY_MAX:          ['tunable', 'بديل: ٢٥٠ — سقف حماية باقة ماكس (v-plan-routing)'],
  FREE_CHAIN:             ['tunable', 'بديل: groq,gemini,mistral,openrouter — ترتيب السلسلة المجانية (Groq أوّلًا — v-plan-routing)'],
  FREE_GEMINI_MODEL:      ['tunable', 'يُجرَّب أولًا ثم قائمة مرشّحين ثم استكشاف /models (tier.js)'],
  FREE_GROQ_MODEL:        ['tunable', 'يُجرَّب أولًا ثم قائمة مرشّحين ثم استكشاف /models'],
  FREE_MISTRAL_MODEL:     ['tunable', 'يُجرَّب أولًا ثم قائمة مرشّحين ثم استكشاف /models'],
  FREE_OPENROUTER_MODEL:  ['tunable', 'يُجرَّب أولًا ثم قائمة مرشّحين ثم استكشاف /models'],
  CHAT_PROMPT_CACHE:      ['tunable', 'off يعطّل التخزين المؤقّت للموجّه في المحادثة الرئيسيّة (chat.js) — الافتراضيّ مفعّل'],
  GITHUB_DEFAULT_REPO:    ['tunable', 'owner/repo الذي تقرؤه أداة read_github للمالك حين يقول «اقرأ الجيت هوب» بلا رابط — الافتراضيّ OMRAN77/omran-ai-builder'],
  CODE_ANALYZE_DEEP:      ['tunable', 'القراءة العميقة في فحص الكود (يطلب الملفّات ويفتّش ثمّ يحكم — v-code-deep-read): للمالك افتراضًا · all تفتحها للمشتركين · off تعطّلها'],
  DEEPSEEK_API_KEY:       ['feature', 'محرّك بديل'],
  COHERE_API_KEY:         ['feature', 'ترتيب النتائج'],
  OPENROUTER_API_KEY:     ['feature', 'محرّك بديل'],
  PERPLEXITY_API_KEY:     ['feature', 'بحث'],
  TAVILY_API_KEY:         ['feature', 'بحث'],
  GOOGLE_SEARCH_API_KEY:  ['feature', 'بحث Google'],
  GOOGLE_SEARCH_CX:       ['feature', 'بحث Google'],
  // v-serp-cards: بديل بحث Google (يتوقّف ١ يناير ٢٠٢٧) للبطاقات والبحث الحيّ والتواصل ومعرض الأفكار (v-serp-modules) — أوّل مفتاح موجود يعمل، وبلاها السلسلة كما كانت. اشتراك = إنفاق بموافقة المالك
  SERPER_API_KEY:         ['tunable', 'بديل بحث Google (serper.dev) — أوّلًا إن وُجد؛ بلا صور (لا SafeSearch موثّق)'],
  SEARCHAPI_API_KEY:      ['tunable', 'بديل بحث Google (searchapi.io) — إن غاب SERPER_API_KEY؛ والصور بـSafeSearch أوّلًا'],
  SERPAPI_API_KEY:        ['tunable', 'بديل بحث Google (serpapi.com) — إن غاب الاثنان؛ والصور إن غاب SEARCHAPI_API_KEY'],
  CARDS_SHOPPING:         ['tunable', 'on: نتائج التسوّق (صورة · سعر بعملة البلد · متجر) لبطاقات المنتجات بمفتاح SERPER_API_KEY وحده — رصيدان للنداء؛ الافتراضيّ مطفأ'],
  GOOGLE_CLIENT_ID:       ['feature', 'دخول Google'],
  GOOGLE_CLIENT_SECRET:   ['feature', 'دخول Google'],
  RUNWAY_API_KEY:         ['feature', 'الفيديو'],
  KIMI_API_KEY:           ['feature', 'Kimi في منتقي المالك على مسار Moonshot المباشر (أو MOONSHOT_API_KEY) — بدونه يمرّ Kimi بالوسيط (v-kimi)'],
  MOONSHOT_API_KEY:       ['feature', 'اسم بديل لمفتاح Kimi (v-kimi)'],
  CHAT_KIMI_MODEL:        ['tunable', 'بديل: kimi-k3 — موديل Kimi الافتراضيّ على المسار المباشر'],
  FAL_KEY:                ['feature', 'ممثل يتكلم بصوت إماراتيّ أصيل (حمدان/فاطمة) وتحريك الشفاه عليه — بدونه يعمل الوضع على Veo كما كان (v-actor-lipsync)؛ واحتياط الصور والفيديو حين يخلص رصيد Gemini (v-fal-backup)'],
  // v-fal-backup: نفاد رصيد Gemini ← النموذج نفسه عند fal بمفتاح FAL_KEY نفسه، وإشعار المالك مرّة كلّ ٦ ساعات
  FAL_BACKUP:             ['tunable', 'off يطفئ احتياط الصور والفيديو — بلا ضبط شغّال ما دام FAL_KEY موجودًا'],
  FAL_BACKUP_CAP_CENTS:   ['tunable', 'بديل: ٢٠٠٠ — سقف صرف الاحتياط اليوميّ عند المزوّد بالسنت (يوم UTC)؛ ٠ يغلقه'],
  FAL_BACKUP_TEST_UNTIL:  ['tunable', 'وقت ISO (مثل 2026-11-05T18:00Z) — حتّى ينتهي تمرّ صور المالك وفيديوه وحده على الاحتياط للتجربة؛ ينتهي وحده'],
  ACTOR_LIPSYNC_MODEL:    ['tunable', 'بديل: fal-ai/bytedance/omnihuman/v1.5 — محرّك تحريك الشفاه'],
  ACTOR_MAX_SEC:          ['tunable', 'بديل: ١٥ — أطول كلام للممثّل بالثواني (المحرّك يُحاسَب بالثانية)'],
  // v-video-enhance-pro: «تحسين احترافي» للفيديو — يعمل بمفتاح FAL_KEY نفسه؛ الخمسة لها بديل آمن في video-enhance.js
  VIDEO_ENHANCE:          ['tunable', 'off يوقفه للجميع · on يفتحه للجميع · غير ذلك (الافتراضيّ) للمالك وحده'],
  VIDEO_ENHANCE_TIER:     ['tunable', 'بديل: fast — طبقة المحرّك وسعرها معًا: fast · precise · max'],
  VIDEO_ENHANCE_CAP_CENTS:['tunable', 'بديل: ١٠٠٠ — سقف صرفنا اليوميّ عند المزوّد بالسنت (يوم UTC)؛ ٠ يغلق'],
  VIDEO_ENHANCE_TALL_OK:  ['tunable', 'طبقات (بفواصل) تحقّق المالك من سعر مخرجها الطوليّ — بدونها المخرج الطوليّ للمالك وحده'],
  VIDEO_ENHANCE_UNTRIP:   ['tunable', 'الرمز المكتوب في سجلّ المالك لإعادة الفتح بعد القاطع (مهمّة فاقت تقديرها ثلاث مرّات)'],
  // v-director-erase: «امسح اسم أو كتابة» بالذكاء في مخرج التطبيق (المالك وحده) — بمفتاح FAL_KEY نفسه، ٥ سنتات للمقطع
  VIDEO_ERASE_CAP_CENTS:  ['tunable', 'بديل: ٢٠٠ — سقف صرف مسح الكتابة اليوميّ عند المزوّد بالسنت (يوم UTC، ٥ للمقطع)؛ ٠ يغلقه'],
  // v-trend-face-swap: تبديل وجه إطار ترندات Omni بوجه صورة الشخص — بمفتاح FAL_KEY نفسه؛ الأربعة لها بديل آمن في face-swap.js. تشغيله إنفاق بموافقة المالك
  TREND_FACE_SWAP:        ['tunable', 'بديل: off — off لا أحد · owner المالك وحده · on الجميع'],
  FACE_SWAP_MODEL:        ['tunable', 'بديل: fal-ai/flux-2/klein/9b/edit/lora (وبلا LoRA: fal-ai/flux-2/klein/9b/edit)'],
  FACE_SWAP_LORA:         ['tunable', 'بديل: LoRA «BFS head swap» المثبّت بالالتزام — الفارغ صراحةً = بلا LoRA'],
  FACE_SWAP_CAP_CENTS:    ['tunable', 'بديل: ٣٠٠ — سقف صرف التبديل اليوميّ بالسنت (يوم UTC، ٥ للوجه)؛ ٠ يغلق'],
  MERGE_FACE_SWAP:        ['tunable', 'بديل: on — قفل الوجه بعد «دمج صور» في الستايل (٥ سنتات للوجه، السقف أعلاه مشترك): on الجميع · owner المالك وحده · غيرهما (off) لا أحد (v-merge-face-lock)'],
  BODY_REFRAME:           ['tunable', 'بديل: on — ميزة الجسم بصورة وجه مقرّبة ترسم الجسم كاملًا بالبنية المختارة ثمّ تقفل الوجه؛ off = تعديل الصورة نفسها كما كان (v-body-reframe)'],
  BODY_FACE_SWAP:         ['tunable', 'بديل: on — قفل الوجه بعد رسم الجسم كاملًا (٥ سنتات للوجه، سقف FACE_SWAP_CAP_CENTS المشترك): on الجميع · owner المالك وحده · غيرهما لا أحد (v-body-reframe)'],
  REPLICATE_API_TOKEN:    ['feature', 'ترقية دقّة الصور (مكبّر Real-ESRGAN) — بدونه تُعاد الصورة كما هي (v-img-upscale)'],
  IMAGE_UPSCALE:          ['tunable', 'off يعطّل الترقية التلقائيّة لنواتج الصور دون 2K'],
  UPSCALE_MAX_MS:         ['tunable', 'بديل: ٦٠٠٠٠ — مهلة الترقية'],
  UPSCALE_MODEL:          ['tunable', 'بديل: nightmareai/real-esrgan'],
  RUNWAY_API_KEY_2:       ['tunable', 'الفيديو — مفتاح احتياطي'],
  RUNWAY_API_KEY_3:       ['tunable', 'الفيديو — مفتاح احتياطي'],
  AZURE_SPEECH_KEY:       ['feature', 'الصوت'],
  AZURE_SPEECH_REGION:    ['feature', 'الصوت'],
  // v-song: «لحّن كلماتي» — بمفتاح GEMINI_API_KEY نفسه؛ الخمسة لها بديل آمن في song.js وsong-share.js
  SONG:                   ['tunable', 'بديل: شغّال للجميع — off يوقف توليد الأغاني (الروابط المنشورة تبقى)'],
  SONG_MODEL:             ['tunable', 'بديل: lyria-4 — محرّك الأغاني'],
  SONG_TEXT_MODEL:        ['tunable', 'بديل: gemini-flash-latest — فحص الكلمات، وكتابتها احتياطًا'],
  SONG_WRITER_MODELS:     ['tunable', 'بديل: gpt-6.2-sol,gpt-6-sol,gpt-6-luna — كاتب كلمات الأغاني بمفتاح OPENAI_API_KEY (قائمة بفواصل، أو off)'],
  SONG_WRITER_DAILY:      ['tunable', 'بديل: 300 — سقف يوميّ عامّ لنداءات كاتب الكلمات الأقوى (٠ يطفئه؛ بعده يكتب الاحتياط)'],
  SONG_THINK:             ['tunable', 'بديل: medium — تفكير الكاتب الاحتياطيّ (off · low · medium · high)'],
  SONG_CAP_CENTS:         ['tunable', 'بديل: ١٠٠٠ — سقف صرف الأغاني اليوميّ بالسنت (يوم UTC، ١٠ للأغنية)؛ ٠ يغلق'],
  SONG_STORE_MB:          ['tunable', 'بديل: ٦٠ — سقف ما تشغله الأغاني المشارَكة ونسخ الاسترجاع في قاعدة البيانات (م.ب)'],
  // v-allah-tafkhim: الكلام العربيّ بصوتَي مها وعبدالله من Gemini (يفخّم لفظ الجلالة)، وصوت Azure احتياط تلقائيّ
  MAHA_VOICE:             ['tunable', 'azure يرجع صوت مها/عبدالله العربيّ إلى Azure القديم — بلا ضبط شغّال ما دام GEMINI_API_KEY موجودًا'],
  MAHA_VOICE_CAP_CENTS:   ['tunable', 'بديل: ٣٠٠ — سقف صرف صوت مها العربيّ اليوميّ بالسنت (يوم UTC)؛ بعده صوت Azure، و٠ يغلقه'],
  FINNHUB_API_KEY:        ['feature', 'شريط الأسهم'],
  TWELVEDATA_API_KEY:     ['feature', 'شريط الأسهم — بديل'],
  RESEND_API_KEY:         ['feature', 'البريد'],
  OWNER_NOTIFY_EMAIL:     ['feature', 'إيميل المالك لإشعار كلّ حساب جديد — v-signup-notify'],
  MAIL_FROM:              ['tunable', 'مرسِل البريد (نطاق موثَّق في Resend؛ الافتراضيّ resend.dev يصل صاحب حساب Resend وحده) — v-signup-notify'],
  TELEGRAM_BOT_TOKEN:     ['feature', 'تلغرام'],
  TELEGRAM_BOT_USERNAME:  ['tunable', 'اسم بوت تلغرام لرابط ربط الهاتف (افتراضيًّا OmranAIBuilder_bot) — v-phone-link'],
  WHATSAPP_NUMBER:        ['feature', 'رقم واتساب للأعمال الذي يستقبل رموز ربط الهاتف (أرقام فقط) — v-phone-link'],
  WHATSAPP_VERIFY_TOKEN:  ['feature', 'رمز تحقّق ويب هوك واتساب عند Meta — v-phone-link'],
  WHATSAPP_APP_SECRET:    ['feature', 'سرّ تطبيق Meta لتوقيع ويب هوك واتساب — v-phone-link'],
  WHATSAPP_TOKEN:         ['feature', 'رمز وصول واتساب Cloud API للردّ (رابط الاسترجاع) داخل نافذة الخدمة المجّانيّة — v-phone-link'],
  WHATSAPP_PHONE_ID:      ['feature', 'معرّف رقم واتساب في Cloud API — v-phone-link'],
  TG_WEBHOOK_SECRET:      ['feature', 'تلغرام'],
  VAPID_PUBLIC_KEY:       ['feature', 'الإشعارات'],
  VAPID_PRIVATE_KEY:      ['feature', 'الإشعارات'],
  BLOB_READ_WRITE_TOKEN:  ['feature', 'تخزين الملفّات (يقرأه Vercel ضمنًا)'],
  BLOB_STORE_ID:          ['feature', 'تخزين الملفّات'],
  ELEVENLABS_API_KEY:     ['tunable', 'صوت — غير مستخدم حاليًّا'],
  SENTRY_DSN:             ['tunable', 'تتبّع الأخطاء (مُعطَّل بلا ضرر)'],
  SITE_URL:               ['tunable', 'بديل: عنوان الإنتاج'],
  VERCEL_ENV:             ['tunable', 'يحقنه Vercel'],
  APP_RELEASE:            ['tunable', 'بديل: omran-ai-builder'],
  AI_MODE:                ['tunable', 'بديل: balanced'],
  AGENT_MAX_MS:           ['tunable', 'بديل: ٢٤٠٠٠٠'],
  AGENT_MAX_STEPS:        ['tunable', 'بديل: ٢٥'],
  FETCH_TIMEOUT_MS:       ['tunable', 'بديل: ٣٠٠٠٠'],
  COHERE_RERANK_MODEL:    ['tunable', 'بديل: rerank-v3.5'],
  EDU_USER_DAILY:         ['tunable', 'بديل: ٢٥'],
  EDU_GRADE_DAILY:        ['tunable', 'بديل: ١٢٠'],
  ALLOW_EMAIL_AUTOLINK:   ['tunable', 'بديل: مُعطَّل'],
  STRIPE_SECRET_KEY:      ['money',   'الدفع — باب مقفل'],
  PAYPAL_CLIENT_ID:       ['money',   'الدفع — باب مقفل'],
  PAYPAL_SECRET:          ['money',   'الدفع — باب مقفل'],
  PAYPAL_MODE:            ['money',   'الدفع — باب مقفل'],
};

const has = (n) => typeof process.env[n] === 'string' && process.env[n].trim() !== '';

/** الغائب من قائمة أسماء. */
function missing(names) { return names.filter((n) => !has(n)); }

/**
 * بوّابة ميزة: تُرجع true إن كان كلّ ما تحتاجه حاضرًا.
 * وإلّا تردّ ٥٠٣ برسالة تسمّي الغائب صراحةً — لا انهيار غامض.
 */
function requireEnv(res, names, feature) {
  const gone = missing(names);
  if (!gone.length) return true;
  try {
    res.status(503).json({
      error: 'env_missing',
      feature: feature || 'غير مسمّاة',
      missing: gone,
      hint: 'أضف المتغيّر في Vercel → Settings → Environment Variables ثمّ أعد النشر.',
    });
  } catch { /* الردّ أُرسل سابقًا — لا شيء يُفعل، والسبب مكتوب هنا. */ }
  return false;
}

/** تقرير حضور — أسماء وحالات فقط، ولا قيمة سرّ تخرج من هنا أبدًا. */
function envReport() {
  const out = { core: [], feature: [], tunable: [], money: [], setCount: 0, total: 0 };
  for (const [name, [kind, why]] of Object.entries(SPEC)) {
    out.total++;
    if (has(name)) { out.setCount++; continue; }
    out[kind].push({ name, why });
  }
  out.healthy = out.core.length === 0;
  return out;
}

module.exports = { SPEC, has, missing, requireEnv, envReport };
