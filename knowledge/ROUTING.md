# خريطة التوجيه — أين يذهب الطلب فعلًا

**ما هذا الملفّ:** مسار الطلب من نقطة الدخول إلى المزوّد، نقطةَ قرارٍ نقطة، مع مرساة
(`ملفّ:سطر`) لكلّ واحدة. استُخرج من الكود لا من الذاكرة، وتُحقّق منه `tests/routing-anchors.test.cjs`
(مسجَّل في `npm run ci`) — إن تغيّر التوجيه ولم تُحدَّث هذه الخريطة **يفشل الفحص**.

**لماذا:** كلّ من يريد تعديل التوجيه (أو يسأل عنه) كان يبدأ من الصفر. وأخطر ما تكشفه الخريطة
قسمُ **«أسلاك مقطوعة»** في آخرها: إعدادٌ في الواجهة لا يصل المسار الذي يستعمله المستخدم فعلًا.

> ملاحظة: `knowledge/PROJECT.md` مثالٌ حيّ على توثيقٍ تخلّف عن الواقع (`CLAUDE.md` نفسه يستثني
> منه نقطة). لذلك هذه الخريطة مقفولة باختبار، لا بالنيّة الحسنة.

---

## ١. نقطة الدخول الوحيدة

كلّ نداءات الذكاء تمرّ من دالّة واحدة: `api/ai.js:481` (`module.exports = withErrorCapture('ai', …)`).
الفرز بـ`?action=` عبر `load()` في `api/ai.js:19`.

```
POST /api/ai?action=<name>
│
├─ load(action)                                   ai.js:19
│     openai · gemini · groq · claude · cohere · deepseek · mistral
│     openrouter · perplexity · agent · chat
│     (غير ذلك → 404 «unknown ai route»)
│
└─ action ضمن PROVIDERS؟                          ai.js:479
   │  ['openai','gemini','groq','claude','cohere','deepseek',
   │   'mistral','openrouter','perplexity']   ← لاحظ: «chat» و«agent» ليسا منها
   │
   ├─ نعم (مزوّد مباشر) ──→ §٢
   └─ لا  (chat / agent) ──→ §٣
```

**نتيجة عمليّة:** كلّ ما يُحقن في `injectNote` لا يصل مسار المحادثة الرئيسيّ. هذا مصدر
«الأسلاك المقطوعة» في §٦.

---

## ٢. مسار المزوّد المباشر (PROVIDERS)

يُطبَّق فقط حين `action` في القائمة **و**`req.method === 'POST'` (`ai.js:489`).

| # | القرار | المرساة | الأثر |
|---|--------|---------|-------|
| ١ | تنظيف محادثة Claude (آخر رسالة يجب أن تكون للمستخدم) | `ai.js` داخل المعالج | يمنع خطأ 400 (v262) |
| ٢ | تنظيف `contents` لـGemini | `sanitizeGeminiContents` | يمنع 400 صامتًا |
| ٣ | هل الطالب المالك؟ | `isOwner` → `body.__ownerFactory` | يفتح الوضع الخام |
| ٤ | المالك + `raw === true` → نزع طبقة التطبيق (اختياريّ منذ v-religion-owner، كـ`chat.js`) | `stripAppSystem` — `ai.js:354` | يحذف كلّ رسائل `system` |
| ٥ | حقن الملاحظات | `injectNote` — `ai.js:360` | §٢-أ |
| ٦ | حذف علم المالك قبل الإرسال | داخل المعالج | لا يتسرّب للمزوّد |

### ٢-أ. `injectNote` — ماذا يُحقن ومتى

```
injectNote(action, body, country)                 ai.js:360
│
├─ resolveMode(body)                              ai.js:309
│   ├─ body.mode صريح وضمن MODES؟ → هو            MODES: ai.js:298
│   │     ['factory','balanced','minimal','guided']   ('minimal' → 'balanced')
│   ├─ body.__ownerFactory === true  → 'factory'   (المالك افتراضًا)
│   └─ وإلّا → AI_MODE من البيئة أو 'balanced'     ai.js:296
│
├─ mode === 'factory'
│     └─ المالك فقط: OWNER_DIRECT_NOTE ثمّ **توقّف** — لا شيء آخر يُحقن
│
├─ mode === 'balanced'  (الافتراضيّ للمستخدم)
│     balancedNote + [صور؟ IMAGE_ANALYSIS_NOTE] + [إرشاد؟ SCREEN_GUIDE_NOTE]
│     + toneNote + intentNote + APP_FACTS_NOTE + HIVE
│
└─ وإلّا (guided / احترافيّ)
      serverNote + [CLAUDE_STYLE_NOTE | ORIGINAL_PERSONA_NOTE] + noteIdentity
      + IDENTITY_BEHAVIOR_NOTE + [أكاديميّ] + [صور] + toneNote + intentNote
      + APP_FACTS_NOTE + HIVE
```

الحقن نفسه يُكتب في الحقل الذي يقرأه كلّ مزوّد: `applyNote` — `ai.js:442`
(Gemini → `systemInstruction`، Claude → `body.system`، الباقي → رسالة `system` في `messages`).

مصادر الملاحظات: النيّة `quickIntent` — `_lib/router.js:32` و`INTENT_NOTES` — `router.js:78`؛
النبرة `toneSection` — `_lib/tone.js:85` (تفضيل صريح أو كشف تلقائيّ).

---

## ٣. مسار المحادثة الرئيسيّ (`action=chat`)

`api/ai.js:31` يسلّم كلّ شيء إلى `api/_lib/chat.js:1167`. **لا يمرّ بـ`injectNote` إطلاقًا.**

### ٣-أ. اختيار الوجهة والمفتاح

```
prov (من body.provider، افتراضه 'claude')
│
├─ viaOR ؟                                        chat.js:1188
│     claude:  لا ANTHROPIC_API_KEY  و  يوجد OPENROUTER_API_KEY
│     غيره:    يوجد OPENROUTER_API_KEY
│
├─ المفتاح الأوّليّ = viaOR ? OPENROUTER_API_KEY : ANTHROPIC_API_KEY   chat.js:1191
│     (فحص غيابه بعد اختيار المسار الفعليّ، لا هنا)                chat.js:1648
│
├─ العنوان   = viaOR ? openrouter.ai/api/v1/messages              chat.js:1192
│                    : api.anthropic.com/v1/messages
│
└─ النموذج الافتراضيّ                              chat.js:1198
      viaOR → OR_MODELS[prov]        (chat.js:608)
      وإلّا → CHAT_CLAUDE_MODEL أو 'claude-haiku-4-5'   (غير المالك، وإنقاذ المالك عند الرفض)
      المالك على كلود بلا اختيار → 'claude-opus-5-5'  (pickClaudeModel، v-owner-claude-all)
```

**v-plan-routing (قرار المالك ٢٠ سبتمبر):** الحقول الأربعة أعلاه `let` لا `const`، لأنّ `applyRoute(p, model, direct)`
(`chat.js:1237`) يعيد ضبط الوجهة مع قرار الباقة أو بالالتقاط (المزوّد · الوسيط · المفتاح · العنوان · الموديل).
مزوّد بلا مفتاح في البيئة لا يُختار (تعود false فلا يتغيّر شيء). فحص المفتاح النهائيّ يأتي **بعد**
اختيار المسار الفعليّ: الباقة/المجانيّ/المباشر؛ المسار المجانيّ يستخدم مفاتيح سلسلة الاحتياط،
والمباشر مفتاح مزوّده، ولا يُطلب مفتاح Anthropic/OpenRouter لهما.

**اختيار المستخدم للنموذج — للمالك وحده:** `chat.js:1205` يستدعي `pickClaudeModel`
(`chat.js:601`) فقط إن كان `prov === 'claude'` **و**الطالب المالك. القائمة المقبولة حصرًا
`CLAUDE_MODELS` (`chat.js:595`) — أيّ اسم خارجها يسقط للافتراضيّ بلا خطأ.

**v-owner-direct (أمر المالك ٢٢ سبتمبر) — Groq وGPT وKimi وGemini مباشرةً للمالك:** `chat.js:1210` — إن كان الطالب المالك والمزوّد
`groq` أو `openai` أو `kimi` أو `gemini` ومفتاحه (`GROQ_API_KEY` / `OPENAI_API_KEY` / `KIMI_API_KEY` / `GEMINI_API_KEY`) في البيئة، يُرسل الطلب إلى عنوان المزوّد نفسه
(`api.groq.com` بصيغة chat/completions، و`api.openai.com` بصيغة `/v1/responses` — v-oa-responses: GPT المفكّر لا يقبل
الأدوات في chat/completions — مع chat/completions احتياطًا إن رفض responses الطلب لسبب غير الموديل، وGemini على `generativelanguage.googleapis.com` بصيغة chat/completions) عبر
`api/_lib/oa-direct.js` الذي يترجم الطلب والبثّ بين البروتوكولين فلا تتغيّر حلقة الأدوات. فشل المباشر قبل أوّل حرف =
الوسيط للمزوّد نفسه بسطر حالة `stModelFallback` (إلا Groq وPerplexity). قائمة GPT في السهم من `api.openai.com/v1/models` نفسه (v-oa-models)،
وموديل مختار يرفضه المفتاح يُمسح من اختيار الجهاز (`deadModel`). غير المالك، أو بلا المفتاح: الوسيط كما في المخطّط أعلاه. v-gemini-direct: اختيار `google/gemini-…` يُقصّ إلى معرّف Google.

### ٣-ب. بوّابة الطبقة والحصّة

```
resolveTier(username)                             tier.js:187
│  لا اسم           → guest            (cap = caps().guest)
│  المالك            → owner  · subscriber:true · cap = ∞     tier.js:167
│  VIP              → vip    · subscriber:true · cap = ∞
│  باقة سارية        → sub    · subscriber:true · cap = caps()[plan]   planActive: tier.js:172
│  وإلّا             → free   · subscriber:false
│  (نتيجة مخبّأة TIER_CACHE_MS لكلّ اسم)
│
planRoute(tier, reqProv, lastUserText, used, env, hasImage)   tier.js:71  ← v-plan-routing (مشترك فقط)
│  الجدول PLAN_ROUTING (tier.js:46، v-plan-jobs): كلّ رسالة وظيفةٌ turnJob (tier.js:60، فوق isStrongTurn tier.js:54) → مزوّدها المختصّ
│    (v-plan-models، قرار المالك ١٦ أكتوبر)
│    Plus: دردشة وحساب GPT-6 Luna (مباشر) · كود Haiku 5.5 — كلاهما بلا حدّ خاصّ (~٠٫٠٠١$ للرسالة)
│    Pro: دردشة Gemini 3.8 Flash (مباشر، ٤٠/يوم SUB_GEMINI_PRO) ثمّ Luna · كود وحساب وملفّ طويل Mistral Large 3 (الوسيط mistralai/mistral-large-2512)
│    Max: دردشة وحساب GPT-6 Sol (مباشر) · كود Sonnet 5.5 — حدّ مشترك ١٠٠/يوم (SUB_PREMIUM_MAX، عدّاد plan-premium) ثمّ Gemini 3.8 Flash
│    صورة مرفقة: Gemini مباشر لكلّ الباقات · المقياس يُحجز ذرّيًّا لرأس السلسلة المحدود أيًّا كان مزوّده (takeMeter 'plan-<meter>')
│    الالتقاط قبل أوّل حرف: باقي موديلات الوظيفة (بلا مقياس) ثمّ Groq المجّانيّ ثمّ Gemini. السقف الكلّيّ في سلّة «plan». لا منتقٍ لأيّ باقة
│  مزوّد مباشر بلا مفتاحه: OpenAI وGemini بالموديل نفسه عبر الوسيط (للمسار المحدّد الموديل؛ مسار الصورة بلا موديل يُتخطّى)، وGroq يُتخطّى؛ غير كلود بلا مفتاح الوسيط → يُتخطّى (applyRoute تعود false)
│  التطبيق في chat.js:1318 (قبل الحصّة كي تُعدّ الرسالة على المزوّد الذي يخدمها فعلًا)
│  المالك · VIP · المجانيّ · الضيف → null (لا يمرّون هنا)
│
checkAndConsume(...)                              chat.js:1333
│  السلّة = غير مشترك ? 'chat' : prov   ← المجانيّ سقفه رقم واحد، والمشترك سلّة مزوّده
│
├─ usage.allowed === false                        chat.js:1334
│    ├─ reason 'auth'          → «الجلسة منتهية…»
│    ├─ free / guest           → tier:'free-limit' | 'guest-limit' + نصّ + done
│    │                            (**لا هبوط لمزوّد آخر** — كلّها مغلقة أمامه)
│    └─ مشترك تجاوز سقفه        → FREE_TEXT.subLimit(cap)
│
└─ __freeLane = usage.tier && !usage.subscriber && !__officeTurn   chat.js:1374
     (طلب ملفّ Excel/PowerPoint من مجّانيّ بقيت حصّته الشهريّة: هذا الدور وحده على المسار المدفوع بأداة الملفّ — office.js؛ ونفادها كرت اشتراك قبل هذا السطر.
      مع صورة: المجّانيّ والضيف على سلسلة الرؤية كما كانا، والمالك والمشترك تُضاف لهما الأداة وسطر «الصورة مصدر الملفّ» للطلب الصريح وحده —
      office.js isOfficeImageAsk: الفعل مفعوله الملفّ أو الملفّ صيغته أو تحويل إليه، لا «ابي رايك…» ولا «صمم بوستر…» — v-office-image · v-office-explicit)
```

### ٣-ج. بناء تعليمات النظام

```
sysParts                                          chat.js:1441
├─ رسائل system من العميل (ما عدا نسخة الذاكرة القديمة — isClientMemoryNote)
├─ body.system إن وُجد
├─ ذاكرة الحساب (memoryPromptBlock)
└─ التعليمات المخصّصة                              chat.js:1451
      customInstructionsBlock(body.customInstructions)   chat.js:65
      سقف 1500 حرفًا · تعلو على الأسلوب الافتراضيّ · تحت الهويّة والأبواب المقفلة

baseSystem = sysParts.join('\n\n')
النظام النهائيّ = PERSONA_NOTE + '\n' + baseSystem + (وقت · دولة · ملف المالك · ملاحظات الصور)
PERSONA_NOTE هو ميثاق الشخصيّة (الهويّة · اللغة · الأسلوب العفويّ الافتراضيّ · الأدوات · قواعد صلبة)
```

### ٣-د. الطبقة المجانيّة تنتهي هنا

```
if (__freeLane || !__visionRoute)                 chat.js:1631
   للمجانيّ: send({tier}) ثمّ streamFreeChain(...) free-chain.js:182
   بلا أدوات · بلا بحث حيّ · الصورة تُمرَّر فقط لمزوّد يرى (Gemini)، وينتهي الطلب
   قبلها: الروابط تُقرأ (free-read.js)، وسؤال «من هو/ما هو/معلومات عن…» تُلحق به مقدّمة مقالته من
   الموسوعة الحرّة مرجعًا (free-facts.js — v-free-facts، بلا إنفاق)، ومعه قاعدة الدقّة ACCURACY_NOTE
   الصورة تطلب الرؤية تلقائيًّا؛ لا تُرسل إلى مزوّد نصّيّ أعمى
   فشل السلسلة كلّها → logError + tierDiag + FREE_TEXT.busy
   وفشل الصورة → FREE_TEXT.imageBusy صريح (لا تخمين أعمى ولا هبوط للعميل)
```

### ٣-هـ. المشترك: الجولة مع الأدوات

`MAX_STEPS` جولات: النموذج يقرّر بنفسه متى يستعمل `web_search` · `fetch_page` ·
`generate_image` · `edit_image` · `run_js` · `test_html` · `get_location` · `read_github`
(v-chat-github-read: قراءة GitHub فقط لكلّ المزوّدين — غير المالك بلا مفتاح؛ لا `write_github` هنا).
من يمرّ بهذا المسار من العميل: `TOOL_PROVIDERS` في `app-06` — claude · openai · gemini · deepseek · mistral ·
groq · cohere (v-cohere-tools: Cohere عبر الوسيط `cohere/command-a`). Perplexity و«OpenRouter» العامّ يبقيان
على المسار المباشر (§٢) **بلا أدوات** — Sonar لا يقبل أدوات وبحثه مدمج.
دور فيه صورة يعيد ضبط النموذج عبر `imageTurnConfig` — `chat.js:575` / `chat.js:1575`.

---

## ٤. سلسلة الاحتياط المجانيّة

```
streamFreeChain(args)                             free-chain.js:182
│
├─ الترتيب: freeChain(env)                        tier.js:235
│     من FREE_CHAIN في البيئة، وإلّا DEFAULT_CHAIN  tier.js:145
│     ['groq','gemini','mistral','openrouter']   ← v-plan-routing: Groq أوّلًا (المجّاني ٥ رسائل عليه)
│     ومزوّد بلا مفتاح يُستبعد من القائمة أصلًا
│
├─ لكلّ مزوّد: modelsToTry                         free-chain.js:308
│     المفضّل من البيئة أوّلًا، ثمّ مرشّحو المزوّد، ثمّ استكشاف /models
│     والمتقاعدون مستبعَدون (RETIRED_MODELS)
│
├─ نجح → rememberWorking(id, model)               free-chain.js:315
│     يُحفظ في ذاكرة العمليّة فلا تتكرّر المحاولات كلّ رسالة
│
├─ علق يكرّر حرفًا (runaway — v-free-runaway)       _lib/_runaway.js
│     يُقطع ولا يُعرض؛ التالي مرّة واحدة وردّه يستبدل الأوّل (patch)،
│     وإلّا يبقى الجزء السليم بلا سطره الناقص
│
├─ فشل (429 أو أيّ عطل) → المزوّد التالي **بصمت**
└─ فشل الجميع → {ok:false, errors}
```

في دور الصورة تُشتقّ ضرورة الرؤية تلقائيًّا من المحادثة في `free-chain.js:190`؛
تُستبعد كلّ الوجهات العمياء في `free-chain.js:195`، ولو لم يبقَ مزوّد رؤية يُعاد
`no-vision-provider` صراحةً (`free-chain.js:206`). لا تحاول السلسلة نصًّا بديلًا بلا بكسلات.
كلّها بصيغة OpenAI المتوافقة (`chat/completions` + SSE) فدالّة بثّ واحدة تكفي.
ملاحظة نظامها `FREE_NOTE` — `free-chain.js:18` (بلا اسم أيّ مزوّد — قرار المالك).

---

## ٥. مسارات الفشل (مَن يلتقط ماذا)

| الحالة | أين | ماذا يحدث |
|--------|-----|-----------|
| لا مفتاح بعد تحديد المسار الفعليّ (وليس قبل اختيار المجانيّ/المباشر/الباقة) | `chat.js:1648` | خطأ صريح عند الحاجة لمفتاح Anthropic/OpenRouter فقط؛ المجانيّ بسلسلته والمباشر بمفتاحه |
| الطبقة المجانيّة أو صورة بلا مسار رؤية مدفوع متاح | `chat.js:1631` | سلسلة احتياط تستبعد الوجهات العمياء تلقائيًّا للصورة، وينتهي الطلب |
| 400 على حقول إطفاء التفكير (وسيط OpenRouter، غير كلود) | قبل الفشل النهائيّ (`v-chat-fast`، `chat/or-quick-400`) | إعادة فوريّة بلا الحقل المرفوض (`thinking`/`reasoning`)، ويُذكَر المستوى لبقيّة عمر الدالّة (`__orQuick.level`) |
| المالك: 400 على حقول «بلا تفكير» لدوره العاديّ (جهد كلود `low`، أو حقول الوسيط) | بعد إعادة دور الصورة وقبل رجوع الموديل المختار (`v-owner-auto`، `chat/owner-quick-400`) | إعادة فوريّة بالموديل نفسه بلا الحقل المرفوض، ويُذكَر (`owner-think.js` للجهد، `__orQuick.level` للوسيط). GPT المباشر يعالجها داخل `oa-direct.js`: سلّم `none → minimal → low` ثمّ بلا reasoning |
| مشترك: تعطّل مزوّد باقته **قبل أوّل حرف** | `chat.js:1844` (`v-plan-routing`، `chat/plan-fallback-<status>`) | التالي في سلسلة الباقة **بصمت** (أرخص فأرخص، مزوّد بلا مفتاح أو رؤية للصورة يُتخطّى) قبل الهبوط المجانيّ أدناه |
| المالك: تعطّل مزوّده المختار **قبل أوّل حرف** (رصيد · 401 · 429 · 5xx) | `chat.js:1833` (`v-owner-solo`، كان `v-owner-swap`) | **المزوّد نفسه وحده**: كلود المباشر يُعاد عبر الوسيط (كلود أيضًا) وإن أجاب فسطر «🔧 للمالك فقط — … فشل … · أجاب بدله: OpenRouter · anthropic/…»؛ والمفتاح المباشر لـGPT/Groq/Kimi يُعاد عبر الوسيط للمزوّد نفسه. غير ذلك لا مزوّد آخر ولا سلسلة مجّانيّة: حدث `{ error: ownerStopNote(…), ownerStop: true }` («الحساب · الموديل — لا رصيد كافٍ (نصّ المزوّد) … لم يُجب مزوّد آخر مكانه.»)، والعميل يعرضه ولا يجرّب فريق الأدوات ولا المسار القديم لغيره. الوكيل كما هو: كلود عبر الوسيط بأدواته قبل DeepSeek/Mistral/Groq |
| انهيار المحرّك الاحترافيّ **قبل أوّل حرف** (رصيد · 401 · 429 · 5xx) | `chat.js:1860` (`v-king-fallback`) | هبوط إلى `streamFreeChain` **بصمت** (`v-silent-fallback`) — بلا سطر حالة ولا بادئة |
| … ودور فيه **صورة** | نفس الموضع (`v-img-no-blind`) | صورة المحادثة تفرض الرؤية تلقائيًّا؛ المزوّدات العمياء تُستبعد، ولا مزوّد يرى → `FREE_TEXT.imageBusy` صريح، **لا تأليف** ولا هبوط للعميل. المالك وحده يرى `modelLabel: احتياط · مزوّد/نموذج`. نفاد الرصيد (402) → إشعار دفع للمالك مرّة كلّ ٦ ساعات (`_owner-alert.js`) |
| فشل السلسلة أيضًا في دور نصّيّ | نفس الموضع | `tierDiag` + `error` مع `fallback:true` فيهبط العميل بمساره القديم؛ الصورة تُستثنى فلا هبوط أعمى |
| انهيار **بعد** بدء البثّ (`anyText`) | نفس الموضع | لا هبوط — النصّ المكتوب يبقى |
| نفاد حصّة المجانيّ/الضيف | `chat.js:1334` | ردّ عاديّ بزرّ اشتراك، لا خطأ |

القاعدة المستخلصة: **الهبوط الصامت مشروط بألّا يكون كُتب حرف واحد.**

---

## ٦. أسلاك مقطوعة (إعداد واجهة لا يصل وجهته)

أهمّ قسم. كلّ بند هنا **مُثبَت بالكود لا مُخمَّن**.

### ٦-أ. مُصلَحة

| السلك | كان ينقطع عند | الحالة |
|-------|---------------|--------|
| أزرار «النبرة» (ودود · مباشر · رسمي) | العميل يحقن `tone` لطلبات `/api/ai`، و`injectNote` لا يقرأه إلّا لمسارات `PROVIDERS` (`ai.js:479`) — و`chat` ليس منها | **حُذفت** (`v-tone-buttons-removed`). البديل: الأسلوب العفويّ في `PERSONA_NOTE` + حقل التعليمات المخصّصة |

### ٦-ب. قائمة ما زال يستحقّ الانتباه

| البند | الواقع | الأثر |
|-------|--------|-------|
| `tone.js` كامل (`TONE_MATCHING` · `TONE_BLOCKS` · `TONE_LIMITS`) | يعمل على مسارات `PROVIDERS` فقط، ولا يصل `action=chat` | مسار المحادثة الرئيسيّ **لا يرى** حدود النبرة الثابتة (`TONE_LIMITS`: منع الغزل وادّعاء الإنسانيّة). بدائلها في `PERSONA_NOTE` جزئيّة |
| `quickIntent` / `INTENT_NOTES` (`router.js`) | نفس الشيء — `injectNote` فقط | تصنيف النيّة لا يصل المحادثة الرئيسيّة |
| `APP_FACTS_NOTE` (حارس أسئلة «مَن صنع التطبيق») | نفس الشيء | حماية خصوصيّة المالك من هذا الحارس لا تسري على `chat` (يغطّيها `_knowledge.js` و`PERSONA_NOTE` بصياغة أخرى) |
| `ONBOARDING` في `tone.js:132` | مُصدَّر ولا يستهلكه أحد | كود ميّت |
| `scripts/build.mjs` يختم `sw.js` (منطقه في `api/_lib/bundle-core.js`، ويستعمله `github-write.js` أيضًا) | يبحث عن `CACHE_NAME` و`sw.js` يستعمل `BUILD_ID` | الختم لاغٍ. غير مؤثّر عمليًّا (القشرة تُجلب `no-store`) لكنّه تناقض قائم |

> **القاعدة:** أيّ إعداد واجهة جديد يجب أن يُثبِت وصوله إلى المسار الذي يستعمله المستخدم
> فعلًا — لا إلى مسارٍ كان يستعمله يومًا. `chat` انفصل عن `PROVIDERS` فسقطت معه كلّ طبقة
> كانت تُحقن في `injectNote`، بصمتٍ تامّ.

---

## ٧. كيف تُحدَّث هذه الخريطة

أداتان تحرسان هذه الخريطة:

| الأداة | ماذا تفحص | متى تعمل |
|--------|-----------|----------|
| `tests/routing-anchors.test.cjs` | **البنية**: كلّ مرساة `ملفّ:سطر` موجودة وتحمل التعريف الذي ادّعته الخريطة (٦٣ مرساة، ٦ ملفّات)، والقوائم الحاسمة (`PROVIDERS` · `DEFAULT_CHAIN` · `MODES` · `CLAUDE_MODELS`) مطابقة عنصرًا عنصرًا، والأسلاك المقطوعة في §٦-ب ما زالت مقطوعة فعلًا | داخل `npm run ci` |
| `scripts/routing-probe.mjs` | **السلوك**: ١٩ نقطة قرار تُستدعى فعلًا (`__resolveMode` · `__injectNote` · `__stripAppSystem` · `resolveTier` · `freeChain`) ويُقارَن الفرع المأخوذ بما تصفه الخريطة. بلا شبكة وبلا مفاتيح | `node scripts/routing-probe.mjs` |

الأوّل يمسك انزياح الكود، والثاني يمسك تغيّر السلوك مع بقاء الشكل. أُثبت أنّ الأوّل يفشل
فعلًا: إزاحة سطر واحد في `api/ai.js` أسقطته فورًا («المرساة `api/ai.js:481` تشير إلى سطر فارغ»).

عند تغيير التوجيه: عدّل الكود، ثمّ عدّل هذه الخريطة، ثمّ `npm run ci`.
