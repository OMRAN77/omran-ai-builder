/* v424: أساس الاحتياط للّغات. سبعة ملفّات لغة ناقصة (٣٠ مفتاحًا من ٧٩٦) كانت
   تُظهر العربية لمن لا يقرأها. الإنجليزية أساسٌ أصدق، ولغة الملفّ تبقى فوقه.
   العربية والإنجليزية تُعادان كما هما — لا دمج ولا كلفة على الجمهور الأوّل. */
var __i18nDictCache = {};
window.__i18nDict = function(lg){
  var own = I18N[lg];
  if(lg === 'ar' || lg === 'en') return own || I18N.en || I18N.ar || {};
  var base = I18N.en || I18N.ar || {};
  if(!own) return base;
  var c = __i18nDictCache[lg];
  if(c && c.src === own) return c.dict;
  var merged = Object.assign({}, base, own);
  __i18nDictCache[lg] = { src: own, dict: merged };
  return merged;
};
const I18N_LAZY = ['fr','hi','ur','bn','ne','id','fil','tr','zh','ru','es','ml'];
const I18N_LOADING = {};
function loadLangFile(lg){
  return new Promise(function(res){
    if(I18N[lg] || I18N_LAZY.indexOf(lg) < 0) return res();
    if(I18N_LOADING[lg]){ I18N_LOADING[lg].push(res); return; }
    I18N_LOADING[lg] = [res];
    var sc = document.createElement('script');
    /* v-video-real-person (805): سبب رفض المحرّك لاسم شخص حقيقيّ والكلام المرفوض (١٤ لغة) */
    /* v-chat-ad-video (804): «ما قدرت أضيف الكتابة والصوت» تحت فيديو إعلان المحادثة (١٤ لغة) */
    /* v-video-one-shot (803): «سينمائي» — الحوار فيديو واحد متّصل يمدّه المحرّك (١٤ لغة) */
    /* v-video-dialogue-merge (802): حوار المقاطع — استئناف المكتمل بلا خصم ثانٍ وتعذّر الدمج (١٤ لغة) */
    /* v-video-dialogue-reject (801): حوار المقاطع — إعادة المرفوض بمرجع آخر وتسليم ما اكتمل (١٤ لغة) */
    /* v-video-dialogue-clips (800): الحوار كامل على مقاطع متتالية — سطر التوليد وتنبيه «أطول من أقصى مدّة» (١٤ لغة) */
    /* v-video-dialogue-fit (799): تنبيه «الحوار أطول من مدّة الفيديو» في «سريع» و«سينمائي» (١٤ لغة) */
    /* v-i18n-14 (798): ترجمات فحص اللغات الـ١٤ (bT وقوائم الساعة والشعر والمعاملات وآلة الزمن ومفاتيح التلفزيون) */
    /* v-call-link (808): زرّ «أرسل رابط» في كرت الاتّصال — رسالة الواتساب وحالات الرابط (١٤ لغة) */
    sc.src = 'i18n/' + lg + '.js?v=832'; /* v-hw-resubmit-2 (774): أسطر «أفكار بلا صورة» في الديكور (١٤ لغة) · v-video-subs (771): «الفيديو بالذكاء الاصطناعي للمشتركين» — سطر الباقات وردّ الميزة (١٤ لغة) · v-rest-fixes (769): سقف الصور في الساعة وبدء الفيديو (زحام · رفض) — ١٤ لغة · v-app-director-watchdog (768): نصّا «تعذّر تصويره» و«صورة ثابتة» لمخرج التطبيق بعد دمج main (١٤ لغة) · v-misc (767): الدفعة ٦ — المتفرّقات من حزم ten-a (ملاحظة القدرات، رفض سلّة ستايل AI، نصوص الطوابع والتعديل، وغيرها) — ١٤ لغة · v-en-ui (766): الدفعة ٥ — ردّ الحدّ وتأكيد النقاط وصفحة المالك والإحالة ومراجعة الكود والبورصة ولوحة الطوابع وأزرار لوحة العمل واسم أنماط الصور (١٤ لغة) · v-acct-delete (765): ١٢ نصًّا لحذف الحساب من «حسابي» + v-logout-wipe: تأكيدا الخروج + v-about-truth: «عن البرنامج» بلا مزوّدين (١٤ لغة) · v-plans-real-balance (764): نصّان لسطر الباقات بالرصيد الحقيقيّ — «رصيدك وتحتاج» و«رصيدك وما يكفي» (١٤ لغة) · v-owner-inbox (763): خمسة مفاتيح لصندوق المالك (١٤ لغة) · v-ai-video-speed (749): خمس حالات جديدة لـ«فيديو AI فقط» في القاموس الثنائيّ · v-rich-reply (744): زرّ بطاقة الأسئلة «اعرض التفاصيل» (١٤ لغة) · v-work-log (743): ستّة نصوص لصندوق العمل — «عمل لمدّة» و«الطلب/النتيجة» والوقت (١٤ لغة) · v-read-panel (742): «الكود المقروء» ونصّ رقم الموضع (١٤ لغة) · v-cards (741): بطاقات الخيارات — أربعة مفاتيح (١٤ لغة) · v-app-director-bridge-check (740): نصّ «الجسر بنسخة قديمة» (١٤ لغة) · v-app-director-voice (739): أربعة نصوص «مع صوت/بدون صوت» والصوت الاحتياطيّ (١٤ لغة) · v-app-director (738): ٢٦ نصًّا لقسم «مخرج التطبيق» للمالك (١٤ لغة) · v-img-format (737): خمسة نصوص تحويل الصيغة · v-video-enhance-pro (736): ١٦ نصًّا لزرّ «تحسين احترافي» (١٤ لغة) · v-owner-claude-all (735): ثمانية نصوص لمنتقي المالك — «الجهد» ومستوياته الستّة و«نماذج أخرى» (١٤ لغة) · v-no-provider-names (734): أسماء المزوّدين خرجت من خيارات صانع الفيديو (١٤ لغة) · v-no-recovery-code (733): حُذفت سبعة مفاتيح رمز الاسترجاع (١٤ لغة) · v-vmk-clean-video (732): ١٩ نصًّا لقسم «تحسين فيديو» (١٤ لغة) · v-video-write/v-vmk-sections (730): نصوص مساعد الكتابة والأقسام والشخصيّات (١٤ لغة) · v-themes-ten (729): أسماء الثيمات العشرة · v-chat-edit (728): ثلاثة نصوص لتعديل التصميم الكبير بالمقاطع — طُبّق / لم يُطبَّق / انقطع (١٤ لغة). قبله v-inspire (727): ستّة نصوص لشاشة «اقتراحات» — «الإلهام» و«اقتراحات سريعة» و«مدينتك الحقيقيّة» (١٤ لغة). قبله v-formal-account (726): نصوص «حسابي» و«الباقات والنقاط» بلا رموز تعبيريّة (١٤ لغة). v-media-merge (725): قسم «صور وفيديو» ونصوص الباقات بلا أعداد صور/فيديو (١٤ لغة). v-google-login-help (724): نصّ «سجّلت بحساب Google؟» تحت خطأ الدخول بإيميل (١٤ لغة). قبله v-plans-gate (723): ٧ نصوص — سطر سبب فتح الباقات، تنبيه انتهاء الاشتراك وقربه، و«تحليل الفيديو متوقّف مؤقّتًا». قبله v-video-watch (722) + v-paypal-honest + v-fair-video: «وصلنا دفعك» وPro بلا «أولوية» وأسعار الفيديو (١٤ لغة). قبله v-pdf-docs: ٤ نصوص (تحويل Word والنصوص إلى PDF). قبله v-living-all: «ذاكرتي الحيّة» لكلّ مسجَّل (٨ نصوص) + v-redis-capacity (لا نصوص). قبله v-themes (٢): حذف «المحادثات الجديدة» مع «بيت» الخشبيّ (بعد دمج v-living-memory على ٧١٧). قبله v-living-memory: نصوص «الذاكرة الحيّة». قبله v-themes: أسماء الثيمات الثلاثة عشر. قبله v-frame-design: نصوص التصميم الجديد. قبله v-skin-wood: «خشبي» و«المحادثات الجديدة». قبله v-phone-link: نصوص ربط الهاتف والاسترجاع به. قبله v-actor-lipsync: صوت الممثل (رجل/امرأة) وحذف «(Veo 3)» من اسم الوضع. قبله v-video-seq-cooldown + v-film-mode-gate: مفتاحا انتظار المشهد التالي وبوّابة «فيلم متكامل». قبله v-agent-log: agThought وagExplored وagNoOutput. قبله v-fashion-variety: ثلاثة مفاتيح للأزياء (رقم التصميم، ١٠٠+ تصميم، شرح الإضافات). قبله v-account-tidy: نصّ خانة الإيميل، ودمجه مع v-browser-install. قبله v-browser-install: خطوات التثبيت لكلّ متصفّح. قبله دمج v-free-first-day وv-simple-login وv-settings-groups. قبله v-settings-groups: مجموعات الإعدادات ورأس الحساب، وv-simple-login: مفاتيح شاشة الدخول البسيطة. قبله v-checkout-login: مفتاحا التسجيل أوّلًا والتجديد التلقائيّ. قبله v-maha-plans: قسم مها ودقائقها. قبله v-price-tabs: أقسام الأسعار. قبله v-media-plans: مفاتيح اشتراكات الصور والفيديو وجودة الصور. قبله v-reply-export: مفتاح fileReadyTitle. قبله v-img-honest: مفتاح imgUnchanged. قبله v-settings-tidy: عنوان «مشاريعي والنسخ الاحتياطي». قبله v-owner-page. قبله v-img-undo: مفاتيح الرجوع لنسخة الصورة. قبله v-tv-no-youtube: حُذف مفتاح زرّ يوتيوب من الـ14 لغة (وقبله v-tv-matches)  · v-lighting-3d (745): ألوان الإضاءة السبعة الجديدة (١٤ لغة) · v-plan-models (746): «الوكيل الذكي» خرج من بطاقة Pro بالـ١٤ لغة · v-video-write-ask (747): نصّ «الكتابة على الفيديو غير متاحة بعد» (١٤ لغة) · v-decor-18 (748): أسماء ٦٥ خيار ديكور جديدًا (١٤ لغة) — ٧٤٧ أخذه main لـv-video-write-ask قبل الدمج · v-call-agent (750): ٥١ نصًّا لبطاقة «اتّصل بالنيابة عنّي» ونافذة التجربة والنتيجة (١٤ لغة) · v-name-no-at (751): nameNoAt بالـ١٤ لغة · v-google-cards (752): «السعر في الموقع» على البطاقة بلا سعر (١٤ لغة) — ٧٥١ أخذه main لـv-name-no-at قبل الدمج · v-vip-verified (753): خمسة نصوص لتأكيد الإيميل برمز في «حسابي» (١٤ لغة) — ٧٥٢ أخذه main لـv-google-cards قبل الدمج · v-director-story (778): نوع «قصة» في «مخرج التطبيق» — تسعة نصوص (١٤ لغة) · v-reply-dialect (779): «لهجة الصوت العربي» وأسماء اللهجات الستّ (١٤ لغة) · v-hw-1316 (781): نائب صندوق الكتابة «اكتب رسالتك هنا» في ١٢ لغة كان «ابنِ تطبيقًا أو لعبة» · v-google-retry (782): نصّ access_denied «أُلغي أو لم تسمح به» لا اتّهام المستخدم بالإلغاء (١٢ لغة) · v-play-invite (783): بطاقة دعوة مختبري Google Play (١٤ لغة) · v-pub-snap (811): زرّ سناب من الكمبيوتر (١٤ لغة) */ /* v-fx-mukhawara (755): اسم «مخورة إماراتية» في __BI بالـ١٢ لغة — ٧٥٣ و٧٥٤ أخذهما main قبل الدمج */ /* v-email-safe (756): ثلاثة نصوص لمساعد البريد — مفتاح الكتابة ناقص / مشغول / تعذّرت المسوّدة (١٤ لغة) */ /* v-email-cache (757): أربعة نصوص لمساعد البريد — إعادة توليد / المزيد / جارٍ كتابة المسوّدة / الاحتياط للمالك (١٤ لغة) */ /* v-email-thread (758): «الترجمة» و«معنى الردّ» لمساعد البريد (١٤ لغة) */ /* v-unverified-email (759): رسالة «هذا الإيميل غير مؤكَّد…» وتنبيه «أكّد إيميلك» وزرّه «أرسل الكود» (١٤ لغة) — ٧٥٦–٧٥٨ أخذها main قبل الدمج */ /* v-call-agent-paid (760): أربعة نصوص لاتّصال المشترك بالنقاط — الباقة والرصيد والحجز وتأكيد التجربة (١٤ لغة؛ ٧٥٥ و٧٥٩ أخذهما main قبل الدمج) */ /* v-provider-fail (761): svcPaused «الخدمة متوقّفة مؤقّتًا» لأدوات القراءة والاقتراح (١٤ لغة) */ /* v-ready-sheet (772): ٦ نصوص صندوق «الملفّ جاهز» (نسخ الصورة، نسخ الرابط، تمّ النسخ، تعذّر النسخ، تعذّرت المشاركة، تمّ التحميل) — ١٤ لغة */ /* v-fx-dedupe (773): «خليجي تقليدي» لباسًا لا بحرًا/خليجًا (١٠ لغات)، و«لون واحد» بالصينيّة 单色同色系 لا «أبيض وأسود» */ /* v-audit-fixes (775): نصوص إصلاحات الفحص الشامل — رسائل الدخول والأخطاء الودّيّة والاستوديوهات والتعليم والأدوات والتصدير والمحادثة والصوت (١٤ لغة)؛ ٧٧٤ نشره main بنصوص هواوي فارتفع الوسم مرّة أخرى · v-video-modes-by-result (776): أسماء الأوضاع بالنتيجة ومربّع «مقدّمة وخاتمة بتوقيعك» (١٤ لغة) · v-video-durations (777): «فيلم متكامل» بلا «سريع» (١٤ لغة) · v-office-files (784): كرت ملفّ Excel/PowerPoint في المحادثة (١٤ لغة) · v-director-timed (785): ثلاثة وعشرون نصًّا لـ«بتوقيتي» في مخرج التطبيق (١٤ لغة) · v-share-next (786): أمثلة خانة الكتابة ونافذة المشاركة و«مشاركة» بجانب كلّ تحميل (١٤ لغة) · v-owner-reset-link (787): «رابط استرجاع الحساب» للمالك (١٤ لغة) · v-owner-reset-find (788): رسالتا حساب Google والحساب الغائب (١٤ لغة) · v-director-publish (789): «انشر في حساباتي» في مخرج التطبيق (١٤ لغة) · v-bridge-disk (790): «مساحة قرص الجسر» في المخرج (١٤ لغة) · v-owner-reset-records (792): «حسابات محتملة» و«أين بحثت» و«ما اكتمل البحث» و«بحث PayPal الكامل مقفل» لرابط الاسترجاع (١٤ لغة) · v-owner-link-sub (793): ١٣ نصًّا لـ«ربط اشتراك Stripe» في لوحة المالك (١٤ لغة) — ٧٩٢ أخذه main لـv-owner-reset-records قبل الدمج · v-director-upload (795): «ارفع فيديو جاهز» في مخرج التطبيق (١٤ لغة) · v-director-endcard (796): «باركود التطبيق في آخر الفيديو» في مخرج التطبيق — ٦ نصوص (١٤ لغة) · v-director-erase (797): «امسح اسم أو كتابة» في مخرج التطبيق (١٤ لغة) */ /* v-lock-fixes (791): نصوص بنود الأبواب المقفلة — الباقة الأدنى والتجديد بالبطاقة وتحميل PayPal وتجهيز Google Pay والتحقّق من الدفع، ونصّ نجاح الدفع بلا «وضع تجريبي» (١٤ لغة) */ /* v-audit-main (805): دمج main (٨٠٤) فوق فرع الأبواب المقفلة (٧٩١) */ /* v-audit-main-2 (807): دمج main (٨٠٦) فوق الأبواب المقفلة (٨٠٥) · v-talk-room-simple (810): شريط «خل ربعك يلقونك» بعد التسجيل (١٤ لغة) · v-religion-dialog (812): عنوان حقل المتابعة ومثاله في «التفسير الديني» (١٤ لغة) · v-socpub-switch (813): «غيّر الحساب» جنب المنصّة الموصولة في لوحة النشر (١٤ لغة) · v-room-ml-fit (814): اسم «غرفة الربع» ونصّ بطاقتها بالملايالامية = اسم الصفحة (ml) */
    sc.onload = sc.onerror = function(){
      (I18N_LOADING[lg]||[]).forEach(function(f){ try{ f(); }catch(_){ __swallow(_, "misc:app-04-i18n-state#1"); }});
      delete I18N_LOADING[lg];
    };
    document.head.appendChild(sc);
  });
}

/* v-hw-lang-follow (رفض هواوي 1.3.15 بالقاعدة 1.14 «اللقطات لا تطابق التطبيق»، في «بيئة متعدّدة اللغات»): applyLanguage يحفظ
   aiapp_lang في كلّ إقلاع، فاللغة المكتشفة في أوّل تشغيل تُحفظ كأنّها اختيار — مراجعٌ بدّل لغة هاتفه ليقارن لقطات لغة أخرى يبقى
   على الأولى (وتخزين WebView يعيش مع التحديثات). داخل حزمة هواوي (علم الجلسة من selfdiag.js، يُحمَّل قبل الحزمة) تتبع اللغة
   الهاتف في كلّ تشغيل ما لم يكن aiapp_lang_manual='1' — يُكتب في setLang وحده (الإعدادات، أمر الإعدادات، مها). الموقع كما كان.
   وفي عارض WebView الحزمة وحده (جسر OmranRender يُحقن قبل سكربتات الصفحة — هاتف المراجع بلا Chrome): في TWA داخل Chrome التخزين
   مشترك مع الموقع، فكان إقلاع الحزمة يمحو لغة اختارها الموقع (/ar أو ?hl= أو اختيار قبل هذا العلم). */
function omranLangAuto(){
  try { return sessionStorage.getItem('aiapp_store') === 'huawei' && !!window.OmranRender && localStorage.getItem('aiapp_lang_manual') !== '1'; }
  catch(e){ __swallow(e, 'i18n:hw-lang-auto'); return false; }
}
let lang = (!omranLangAuto() && localStorage.getItem('aiapp_lang')) || (function(){
  // 🌍 كشف لغة الهاتف تلقائيًا عند أول زيارة — الاختيار اليدوي المحفوظ له الأولوية دائمًا
  try {
    const navs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']).map(x => String(x).toLowerCase());
    const map = { ar:'ar', en:'en', fr:'fr', hi:'hi', ur:'ur', bn:'bn', ne:'ne', id:'id', 'in':'id', fil:'fil', tl:'fil', tr:'tr', zh:'zh', ru:'ru', es:'es', ml:'ml' };
    for(const nav of navs){
      for(const p in map){ if(nav === p || nav.startsWith(p + '-')) return map[p]; }
    }
  } catch(e){ __swallow(e, "misc:app-04-i18n-state#2"); }
  return 'en';
})();
/* v-hw-lang-follow: يُحفظ فورًا — أجزاء تقرأ aiapp_lang عند التحميل قبل applyLanguage (جولة التعريف) تأخذ لغة الهاتف لا القديمة */
if(omranLangAuto()){ try { localStorage.setItem('aiapp_lang', lang); } catch(e){ __swallow(e, 'i18n:hw-lang-save'); } }
// Language-specific shareable links: /ar, /en, /fr, /hi, /ur, /bn, /ne
// Opening one of these paths forces that language immediately (no need to
// open settings and switch manually) — meant for sending direct links to
// people who speak a specific language.
(function(){
  try {
    const urlLangMatch = location.pathname.match(/^\/(ar|en|fr|hi|ur|bn|ne|id|fil|tr|zh|ru|es|ml)\/?$/i);
    if(urlLangMatch){
      lang = urlLangMatch[1].toLowerCase();
      localStorage.setItem('aiapp_lang', lang);
    } else {
      /* v-tool-pages: ?hl=ar|en من صفحات الأدوات — زائر بلا لغة محفوظة يأخذ لغة الصفحة التي قرأها بدل لغة جهازه (العربيّ بهاتف
         إنجليزيّ كان يفتح التطبيق إنجليزيًّا). المحفوظة لا تُمسّ؛ وapplyLanguage يحفظ ما يُعرض كما يفعل مع كشف الجهاز. */
      const hl = String(new URLSearchParams(location.search).get('hl') || '').toLowerCase();
      if((hl === 'ar' || hl === 'en') && !localStorage.getItem('aiapp_lang')) lang = hl;
    }
  } catch(e){ __swallow(e, "save:app-04-i18n-state#3"); }
})();

/* v-loc-not-build (لقطة المالك ١ أكتوبر: «دي تو دي عجمان — عطني الموقع» فظهرت فقاعة فارغة): طلب موقع مكان — رابط الخريطة
   جوابه فلا يُخفى. نفس نمط WHERE_ASK_RE في الخادم (chat.js) — يثبّت تطابقهما tests/loc-ask. */
function omranIsLocationAsk(t){
  return /الموقع|موقع(?:ه|ها|هم|ك|كم)(?![ء-ي])|لوكيشن|لوكيشين|العنوان|عنوان(?:ه|ها|هم)(?![ء-ي])|خريط|وين\s+(?:مكان|محل|فرع|يقع|موقع)|[أا]ين\s+(?:يقع|تقع|مكان|موقع)|\blocation\b|\baddress\b|\bdirections?\b|\bwhere\s+is\b|\bmaps?\b/i.test(String(t || ''));
}
/* روابط خرائط Google تُحذف من ردود القوائم (الأماكن بأسمائها فقط — قرار المالك)، إلّا لمن طلب الموقع؛ ولا يُمحى الردّ
   كلّه أبدًا: سطر الرابط كان يُحذف بنصّه فصار ردّ «موقع X: رابط» فقاعة فارغة بلا تشخيص (المحتوى غير فارغ). */
function omranMapFilter(text, prevUserText){
  const s = String(text || '');
  if(!s || omranIsLocationAsk(prevUserText)) return s;
  const mapUrlRe = /https?:\/\/(?:www\.)?(?:maps\.google\.[^\s)]+|google\.[^/\s)]+\/maps(?:[/?][^\s)]*)?)[^\s)]*/i;
  const kept = s.split('\n').filter(line => !mapUrlRe.test(line)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return kept || s;
}
function mahaPersonaName(){
  var isAr = false;
  try { isAr = (typeof lang !== 'undefined' && lang === 'ar'); } catch(e) { typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:91'); /* guard-ok: unavailable language state falls back to English. */ }
  /* v-maha-pause: مها موقوفة مؤقتًا لغير المالك — كل نصوص {voice} تصير محايدة */
  /* v-maha-subs: قفل v-maha-pause أُزيل — الاسم الحقيقيّ للجميع */
  var male = false;
  try { male = localStorage.getItem('aiapp_voice_gender') === 'male'; } catch(e) { typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:95'); /* guard-ok: unavailable storage falls back to the default persona. */ }
  if (male) return isAr ? 'عبدالله' : 'Abdullah';
  return isAr ? 'مها' : 'Maha';
}
function __voiceFill(v){
  if (typeof v !== 'string' || v.indexOf('{voice') === -1) return v;
  var male = false;
  try { male = localStorage.getItem('aiapp_voice_gender') === 'male'; } catch(e) { typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:102'); /* guard-ok: unavailable storage keeps the default voice label. */ }
  return v.split('{voiceAdj}').join(male ? 'الصوتي' : 'الصوتية')
          .split('{voice}').join(mahaPersonaName());
}
function t(key){
  var v = tRaw(key);
  if (typeof v === 'string' && v.indexOf('{voice') !== -1) {
    var male = false;
    try { male = localStorage.getItem('aiapp_voice_gender') === 'male'; } catch(e) { typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:110'); /* guard-ok: unavailable storage keeps the default translation. */ }
    return v.split('{voiceAdj}').join(male ? 'الصوتي' : 'الصوتية')
            .split('{voice}').join(mahaPersonaName());
  }
  return v;
}
function tRaw(key){
  const v = I18N[lang] ? I18N[lang][key] : undefined;
  if (v !== undefined) return v;
  // v424: الإنجليزية قبل العربية — الناقص كان يخرج عربيًّا في واجهة صينية
  const vEn = I18N.en ? I18N.en[key] : undefined;
  if (vEn !== undefined) return vEn;
  const fb = I18N.ar ? I18N.ar[key] : undefined;
  return fb !== undefined ? fb : key;
}

/* قفل t: عالميّ و writable — كودٌ خارجيّ (إضافة متصفّح، سطر مُحقَّن) يكتب t = شيء
 * فيُسقط كلّ ترجمة بعده؛ استُنسخ حيًّا (عمود ٢٩ في renderCodeAndPreview).
 * القفل يحوّل الاختطاف إلى لا-عمليّة صامتة بلا كسر أيّ قراءة. */
try{ Object.defineProperty(window, "t", { writable: false }); }catch(_){ __swallow(_, "lock:app-04-t"); }

/* v656 — رسائل حالة الخادم كانت نصًّا عربيًّا ثابتًا تظهر في كلّ لغة.
 * صار الخادم يرسل مفتاحًا (k) وبارامترات (p) بجانب النصّ، والترجمة تتمّ هنا؛
 * ولو غاب المفتاح أو الترجمة نعود إلى نصّ الخادم كما كان. */
function tStatus(ev){
  try{
    if(ev && ev.k){
      var v = t(ev.k);
      if(v && v !== ev.k){
        var p = ev.p || {};
        Object.keys(p).forEach(function(key){ v = v.split('{' + key + '}').join(String(p[key])); });
        return v;
      }
    }
  }catch(e){ __swallow(e, "misc:app-04-i18n-state#tStatus"); }
  return (ev && ev.status) || '';
}
try{ window.tStatus = tStatus; }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-04-i18n-state:147'); /* guard-ok: تعريض عالميّ اختياريّ — فشله لا يمنع الترجمة المحلّيّة. */ }

function applyLanguage(){
  if(!I18N[lang] && I18N_LAZY.indexOf(lang) >= 0){
    loadLangFile(lang).then(function(){ if(I18N[lang]) { applyLanguage(); try{ renderAll(); }catch(_){ __swallow(_, "misc:app-04-i18n-state#4"); } } });
  }
  const dict = window.__i18nDict ? window.__i18nDict(lang) : (I18N[lang] || I18N.en || I18N.ar);
  try{ if(window.__syncBrandTitle) window.__syncBrandTitle(); }catch(_){ __swallow(_, "misc:app-04-i18n-state#5"); }
  try{ if(window.__tickerRelabel) window.__tickerRelabel(); }catch(_){ __swallow(_, "misc:app-04-i18n-state#tick"); }
  /* v655 — أسماء أزرار المزوّدين تتبع اللغة (تُستدعى ثانيةً بعد وصول ملفّ
     اللغة الكسول عبر applyLanguage نفسها). */
  try{ if(typeof relabelProviders === 'function') relabelProviders(); }catch(_){ __swallow(_, "misc:app-04-i18n-state#prov"); }
  /* v656 — الرسائل المرسومة تحمل نصًّا مترجمًا (وسم الذكاء، «تم إيقاف الرد»)
     فتبقى بلغة وقت الرسم. نعيد رسمها عند تبديل اللغة — إلّا أثناء انتظار ردّ
     جارٍ، فإعادة الرسم تُتلف عقدة البثّ. */
  try{
    if(typeof renderMessages === 'function' && typeof getCurrent === 'function'){
      var __c = getCurrent();
      if(__c && __c.messages && __c.messages.length && !__c.messages.some(function(m){ return m && m._loading; })) renderMessages(true);
    }
  }catch(_){ __swallow(_, "misc:app-04-i18n-state#relang"); }
  document.documentElement.lang = lang;
  /* v652 — الأردو كانت تنقلب ltr لحظة ثمّ ترجع rtl (الشعار يقفز عرض الشاشة):
     ملفّات اللغات الكسولة بلا مفتاح dir، فحتّى وصول ur.js يأتي القاموس
     الاحتياطيّ الإنجليزيّ ومعه ltr. الاتّجاه صفة لغة لا صفة قاموس. */
  document.documentElement.dir = (lang === 'ar' || lang === 'ur') ? 'rtl' : (dict.dir || 'ltr');
  if (dict.pageTitle && dict.pageTitle.trim()) document.title = dict.pageTitle;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const raw = el.getAttribute('data-i18n');
    const m = raw.match(/^\[(.+)\]([\s\S]+)$/);
    if(m){
      const attrName = m[1];
      const key = m[2];
      if(dict[key] !== undefined) el.setAttribute(attrName, dict[key]);
    } else if(dict[raw] !== undefined){
      el.innerHTML = __voiceFill(dict[raw]);
    }
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = dict[el.getAttribute('data-i18n-placeholder')];
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if(dict[key] !== undefined) el.setAttribute('title', dict[key]);
  });
  // v212: refresh settings nav list + open page title on language switch
  try{
    if(typeof renderSettingsNavList === 'function') renderSettingsNavList();
    const act = document.querySelector('.settingsPageSection.settingsPageActive');
    if(act && typeof stripUiEmoji === 'function'){
      const h3 = act.querySelector('.settingsSectionHeader h3');
      const t = document.getElementById('settingsPageTitle');
      if(h3 && t) t.textContent = stripUiEmoji(h3.textContent);
    }
  }catch(_){ __swallow(_, "misc:app-04-i18n-state#6"); }
  document.querySelectorAll('.langFlagBtn').forEach(b => b.classList.remove('active'));
  const idMap = {
    ar: ['btnLangAr','btnAuthLangAr'],
    en: ['btnLangEn','btnAuthLangEn'],
    fr: ['btnLangFr','btnAuthLangFr'],
    hi: ['btnLangHi','btnAuthLangHi'],
    ur: ['btnLangUr','btnAuthLangUr'],
    bn: ['btnLangBn','btnAuthLangBn'],
    ne: ['btnLangNe','btnAuthLangNe'],
    id: ['btnLangId'],
    fil: ['btnLangFil'],
    tr: ['btnLangTr'],
    zh: ['btnLangZh'],
    ru: ['btnLangRu'],
    es: ['btnLangEs'],
    ml: ['btnLangMl'],
  };
  const activeIds = idMap[lang] || idMap.ar;
  activeIds.forEach(id => { const el = $('#'+id); if(el) el.classList.add('active'); });
  localStorage.setItem('aiapp_lang', lang);
  renderQuickChips();
  renderOmranBotChips();
  /* v658: خيارات القوائم وقائمة الدول والعناصر الموسومة تتبع اللغة بعد كلّ تطبيق. */
  try{ if(window.__langSync) window.__langSync(); }catch(_){ __swallow(_, "misc:app-04-i18n-state#v658"); }
  try{ if(window.__refreshProjMenuLabels) window.__refreshProjMenuLabels(); }catch(_){ __swallow(_, "save:app-04-i18n-state#7"); }
  /* v-boot-l10n: ستار الإقلاع (index.html) يُرفع فقط بعد تطبيق قاموس اللغة
     الحقيقي — قبل ذلك كانت الصفحة تظهر عربية كاملة ثم تنقلب أمام المستخدم. */
  try{ if(lang === 'ar' || lang === 'en' || I18N[lang]) document.documentElement.classList.remove('l10nPending'); }catch(_){ __swallow(_, "misc:app-04-l10nveil"); }
}

/* v-quicksug-10: قائمة «اقتراحات» ١٠ بنود بترتيب صريح (order) لا بطول النصّ، كلّ بند بـ١٤ لغة (تسمية + برومبت).
   ثلاثة أنواع: بوتات (priority — تظهر أيضًا كشرائح تحت الصندوق)، قوالب بناء (prompt يُرسَل)، واختصارات أدوات (open → زرّ الأداة). */
const __BOT_LANG_NAME = { ar:'العربية', en:'English', fr:'français', hi:'हिन्दी', ur:'اردو', bn:'বাংলা', ne:'नेपाली', ml:'മലയാളം', fil:'Filipino', id:'Bahasa Indonesia', zh:'中文', ru:'русский', tr:'Türkçe', es:'español' };
const __BOT_SPECS = {
  legal: {
    ar: 'أنشئ لي صفحة ويب واحدة (HTML/CSS/JS) اسمها "بوت استشارات قانونية — قوانين دولة الإمارات". لكل سؤال يكتبه المستخدم: أولاً أرسل fetch POST إلى المسار النسبي /api/search بالجسم {query: السؤال + " قانون الإمارات المادة", lang:"ar", domains:["uaelegislation.gov.ae","moj.gov.ae","u.ae","elaws.moj.gov.ae"]} (JSON)، انتظر النتيجة. إذا رجعت نتائج قليلة أو فارغة أعد المحاولة مرة واحدة بدون حقل domains. ثم اعرض الإجابة بهذه الصيغة الإلزامية: 1) 📜 اسم القانون ورقمه وسنته، 2) 🔢 رقم المادة، 3) النص من نتائج البحث الفعلية (title/url/content)، 4) 💡 شرح مبسط بالعربي، 5) 🔗 رابط المصدر الرسمي. لا تختلق نص مواد أو أرقام قوانين من عندك أبدًا؛ إن لم تجد المادة في النتائج قل صراحة "لم أجد نص المادة في المصادر الرسمية" واعرض الروابط. أضف أسفل كل إجابة تنويه: "هذه معلومات إرشادية وليست استشارة قانونية رسمية". إن فشل البحث اعرض "تعذر جلب معلومات دقيقة الآن". صمم الواجهة بسيطة ونظيفة بدون مربعات/حدود، نفس أسلوب التطبيق (خلفية شفافة، نص فقط، أيقونة نسخ SVG تحت كل رد).',
    en: (L, N) => `Build a single web page (HTML/CSS/JS) named "Legal Advice Bot — UAE Laws". For every question the user types: first send a fetch POST to the relative path /api/search with body {query: question + " UAE law article", lang:"${L}", domains:["uaelegislation.gov.ae","moj.gov.ae","u.ae","elaws.moj.gov.ae"]} (JSON) and wait for the result. If results are few or empty, retry once without the domains field. Then present the answer in this mandatory format: 1) 📜 law name, number and year, 2) 🔢 article number, 3) the text from the actual search results (title/url/content), 4) 💡 a plain explanation in ${N}, 5) 🔗 link to the official source. Never invent article text or law numbers; if the article is not in the results say clearly "I could not find the article text in official sources" and show the links. Under every answer add the note: "This is guidance, not official legal advice". If the search fails show "Could not fetch accurate information right now". All UI text and answers in ${N}. Design the UI simple and clean without boxes/borders, same style as the app (transparent background, text only, an SVG copy icon under every reply).`,
  },
  medical: {
    ar: 'أنشئ لي صفحة ويب واحدة (HTML/CSS/JS) اسمها "بوت استشارات طبية أولية". لكل سؤال يكتبه المستخدم عن أعراض أو معلومات صحية: أولاً أرسل fetch POST إلى المسار النسبي /api/search بالجسم {query, lang:"ar"} (JSON)، انتظر النتيجة، ثم اعرض ملخصاً دقيقاً مبنياً فعلياً على نتائج البحث المرجعة (title/url/content) مع ذكر المصادر كروابط. لا تختلق معلومات طبية من عندك؛ إن فشل البحث اعرض رسالة "تعذر جلب معلومات دقيقة الآن". صمم الواجهة بسيطة ونظيفة بدون مربعات/حدود، نفس أسلوب التطبيق (خلفية شفافة، نص فقط، أيقونة نسخ SVG تحت كل رد).',
    en: (L, N) => `Build a single web page (HTML/CSS/JS) named "Primary Medical Advice Bot". For every question the user types about symptoms or health information: first send a fetch POST to the relative path /api/search with body {query, lang:"${L}"} (JSON), wait for the result, then show an accurate summary actually based on the returned search results (title/url/content) citing the sources as links. Never invent medical information; if the search fails show "Could not fetch accurate information right now". All UI text and answers in ${N}. Design the UI simple and clean without boxes/borders, same style as the app (transparent background, text only, an SVG copy icon under every reply).`,
  },
  student: {
    ar: 'أنشئ لي صفحة ويب واحدة (HTML/CSS/JS) اسمها "بوت مساعدة طلابية". لكل سؤال دراسي/منهجي يكتبه الطالب: أولاً أرسل fetch POST إلى المسار النسبي /api/search بالجسم {query, lang:"ar"} (JSON)، انتظر النتيجة، ثم اشرح الإجابة بأسلوب مبسط تعليمي مبني فعلياً على نتائج البحث المرجعة (title/url/content) مع ذكر المصادر كروابط للمزيد من القراءة. لا تختلق معلومات من عندك؛ إن فشل البحث اعرض رسالة "تعذر جلب معلومات دقيقة الآن". صمم الواجهة بسيطة ونظيفة بدون مربعات/حدود، نفس أسلوب التطبيق (خلفية شفافة، نص فقط، أيقونة نسخ SVG تحت كل رد).',
    en: (L, N) => `Build a single web page (HTML/CSS/JS) named "Student Help Bot". For every study/curriculum question the student types: first send a fetch POST to the relative path /api/search with body {query, lang:"${L}"} (JSON), wait for the result, then explain the answer in a simple educational style actually based on the returned search results (title/url/content), citing the sources as links for further reading. Never invent information; if the search fails show "Could not fetch accurate information right now". All UI text and answers in ${N}. Design the UI simple and clean without boxes/borders, same style as the app (transparent background, text only, an SVG copy icon under every reply).`,
  },
};
function __botPrompt(key){
  const spec = __BOT_SPECS[key], out = {};
  Object.keys(__BOT_LANG_NAME).forEach(l => { out[l] = l === 'ar' ? spec.ar : spec.en(l, __BOT_LANG_NAME[l]); });
  return out;
}
const QUICK_SUGGESTIONS = [
  {order:1, priority:true, icon:'⚖️', ar:'بوت استشارات قانونية', en:'Legal advice bot', fr:'Bot de conseil juridique', hi:'कानूनी सलाह बॉट', ur:'قانونی مشاورت بوٹ', bn:'আইনি পরামর্শ বট', ne:'कानुनी सल्लाह बोट', ml:'നിയമോപദേശ ബോട്ട്', fil:'Bot ng Legal na Payo', id:'Bot Konsultasi Hukum', zh:'法律咨询机器人', ru:'Бот юридических консультаций', tr:'Hukuki Danışma Botu', es:'Bot de asesoría legal', prompt:__botPrompt('legal')},
  {order:2, priority:true, icon:'🩺', ar:'بوت استشارات طبية', en:'Medical advice bot', fr:'Bot de conseil médical', hi:'चिकित्सा सलाह बॉट', ur:'طبی مشاورت بوٹ', bn:'চিকিৎসা পরামর্শ বট', ne:'चिकित्सा सल्लाह बोट', ml:'വൈദ്യോപദേശ ബോട്ട്', fil:'Bot ng Medikal na Payo', id:'Bot Konsultasi Medis', zh:'医疗咨询机器人', ru:'Бот медицинских консультаций', tr:'Tıbbi Danışma Botu', es:'Bot de asesoría médica', prompt:__botPrompt('medical')},
  {order:3, priority:true, icon:'🎓', ar:'بوت مساعدة طلابية', en:'Student help bot', fr:'Bot d\'aide aux étudiants', hi:'छात्र सहायता बॉट', ur:'طلبہ معاون بوٹ', bn:'শিক্ষার্থী সহায়তা বট', ne:'विद्यार्थी सहायता बोट', ml:'വിദ്യാർത്ഥി സഹായ ബോട്ട്', fil:'Bot ng Tulong sa Estudyante', id:'Bot Bantuan Pelajar', zh:'学生助手机器人', ru:'Бот помощи студентам', tr:'Öğrenci Yardım Botu', es:'Bot de ayuda estudiantil', prompt:__botPrompt('student')},
  {order:4, icon:'🛒', ar:'متجر إلكتروني', en:'Online store', fr:'Boutique en ligne', hi:'ऑनलाइन स्टोर', ur:'آن لائن اسٹور', bn:'অনলাইন স্টোর', ne:'अनलाइन स्टोर', ml:'ഓൺലൈൻ സ്റ്റോർ', fil:'Online na Tindahan', id:'Toko Online', zh:'网上商店', ru:'Интернет-магазин', tr:'Online Mağaza', es:'Tienda en línea',
    prompt:{ar:'أنشئ لي صفحة متجر إلكتروني بمنتجات وسلة شراء', en:'Build an online store page with products and a shopping cart', fr:'Crée-moi une page de boutique en ligne avec des produits et un panier', hi:'मेरे लिए उत्पादों और शॉपिंग कार्ट वाला ऑनलाइन स्टोर पेज बनाएं', ur:'میرے لیے مصنوعات اور شاپنگ کارٹ والا آن لائن اسٹور پیج بنائیں', bn:'আমার জন্য পণ্য এবং শপিং কার্ট সহ একটি অনলাইন স্টোর পেজ তৈরি করুন', ne:'मेरो लागि उत्पादन र किनमेल कार्ट भएको अनलाइन स्टोर पेज बनाउनुहोस्', ml:'ഉൽപ്പന്നങ്ങളും ഷോപ്പിംഗ് കാർട്ടും ഉള്ള ഒരു ഓൺലൈൻ സ്റ്റോർ പേജ് ഉണ്ടാക്കൂ', fil:'Gumawa ng online store page na may mga produkto at shopping cart', id:'Buatkan halaman toko online dengan produk dan keranjang belanja', zh:'为我创建一个带有商品和购物车的网上商店页面', ru:'Создай страницу интернет-магазина с товарами и корзиной', tr:'Ürünler ve alışveriş sepeti olan bir online mağaza sayfası oluştur', es:'Crea una página de tienda en línea con productos y carrito de compras'}},
  {order:5, icon:'🍽️', ar:'موقع مطعم', en:'Restaurant site', fr:'Site de restaurant', hi:'रेस्टोरेंट साइट', ur:'ریسٹورنٹ سائٹ', bn:'রেস্তোরাঁ সাইট', ne:'रेस्टुरेन्ट साइट', ml:'റെസ്റ്റോറന്റ് സൈറ്റ്', fil:'Website ng Restaurant', id:'Situs Restoran', zh:'餐厅网站', ru:'Сайт ресторана', tr:'Restoran Sitesi', es:'Sitio de restaurante',
    prompt:{ar:'أنشئ لي موقع لمطعم يعرض القائمة والحجوزات', en:'Build a restaurant website with a menu and reservations', fr:'Crée-moi un site de restaurant avec menu et réservations', hi:'मेरे लिए मेन्यू और आरक्षण वाली रेस्टोरेंट वेबसाइट बनाएं', ur:'میرے لیے مینو اور ریزرویشن والی ریسٹورنٹ ویب سائٹ بنائیں', bn:'আমার জন্য মেনু এবং রিজার্ভেশন সহ একটি রেস্তোরাঁ ওয়েবসাইট তৈরি করুন', ne:'मेरो लागि मेनु र आरक्षण भएको रेस्टुरेन्ट वेबसाइट बनाउनुहोस्', ml:'മെനുവും റിസർവേഷനും ഉള്ള ഒരു റെസ്റ്റോറന്റ് വെബ്സൈറ്റ് ഉണ്ടാക്കൂ', fil:'Gumawa ng website ng restaurant na may menu at reservation', id:'Buatkan situs restoran dengan menu dan reservasi', zh:'为我创建一个带有菜单和预订功能的餐厅网站', ru:'Создай сайт ресторана с меню и бронированием', tr:'Menü ve rezervasyon içeren bir restoran web sitesi oluştur', es:'Crea un sitio web de restaurante con menú y reservas'}},
  {order:6, icon:'💼', ar:'بورتفوليو', en:'Portfolio', fr:'Portfolio', hi:'पोर्टफोलियो', ur:'پورٹ فولیو', bn:'পোর্টফোলিও', ne:'पोर्टफोलियो', ml:'പോർട്ട്‌ഫോളിയോ', fil:'Portfolio', id:'Portofolio', zh:'作品集', ru:'Портфолио', tr:'Portfolyo', es:'Portafolio',
    prompt:{ar:'أنشئ لي صفحة بورتفوليو شخصي احترافية', en:'Build a professional personal portfolio page', fr:'Crée-moi une page de portfolio personnel professionnelle', hi:'मेरे लिए एक पेशेवर व्यक्तिगत पोर्टफोलियो पेज बनाएं', ur:'میرے لیے ایک پیشہ ورانہ ذاتی پورٹ فولیو پیج بنائیں', bn:'আমার জন্য একটি পেশাদার ব্যক্তিগত পোর্টফোলিও পেজ তৈরি করুন', ne:'मेरो लागि एक व्यावसायिक व्यक्तिगत पोर्टफोलियो पेज बनाउनुहोस्', ml:'ഒരു പ്രൊഫഷണൽ വ്യക്തിഗത പോർട്ട്‌ഫോളിയോ പേജ് ഉണ്ടാക്കൂ', fil:'Gumawa ng propesyonal na personal portfolio page', id:'Buatkan halaman portofolio pribadi yang profesional', zh:'为我创建一个专业的个人作品集页面', ru:'Создай профессиональную страницу личного портфолио', tr:'Profesyonel bir kişisel portfolyo sayfası oluştur', es:'Crea una página de portafolio personal profesional'}},
  {order:7, icon:'📄', ar:'سيرة ذاتية', en:'Resume', fr:'CV', hi:'रिज़्यूमे', ur:'سی وی', bn:'জীবনবৃত্তান্ত', ne:'बायोडाटा', ml:'റെസ്യൂമെ', fil:'Resume', id:'CV', zh:'简历', ru:'Резюме', tr:'Özgeçmiş', es:'Currículum',
    prompt:{ar:'أنشئ لي صفحة سيرة ذاتية احترافية', en:'Build a professional resume page', fr:'Crée-moi une page de CV professionnelle', hi:'मेरे लिए एक पेशेवर रिज़्यूमे पेज बनाएं', ur:'میرے لیے ایک پیشہ ورانہ سی وی پیج بنائیں', bn:'আমার জন্য একটি পেশাদার জীবনবৃত্তান্ত পেজ তৈরি করুন', ne:'मेरो लागि एक व्यावसायिक बायोडाटा पेज बनाउनुहोस्', ml:'ഒരു പ്രൊഫഷണൽ റെസ്യൂമെ പേജ് ഉണ്ടാക്കൂ', fil:'Gumawa ng propesyonal na resume page', id:'Buatkan halaman CV yang profesional', zh:'为我创建一个专业的简历页面', ru:'Создай профессиональную страницу резюме', tr:'Profesyonel bir özgeçmiş sayfası oluştur', es:'Crea una página de currículum profesional'}},
  {order:8, open:'btnPortraitStyle', icon:'🖼️', ar:'جرّب نمطًا على صورتك', en:'Try a style on your photo', fr:'Essayez un style sur votre photo', hi:'अपनी फोटो पर स्टाइल आज़माएं', ur:'اپنی تصویر پر اسٹائل آزمائیں', bn:'আপনার ছবিতে একটি স্টাইল চেষ্টা করুন', ne:'आफ्नो फोटोमा स्टाइल प्रयास गर्नुहोस्', ml:'നിങ്ങളുടെ ഫോട്ടോയിൽ ഒരു സ്റ്റൈൽ പരീക്ഷിക്കൂ', fil:'Subukan ang istilo sa iyong larawan', id:'Coba gaya pada foto Anda', zh:'在你的照片上试一种风格', ru:'Примерь стиль на своё фото', tr:'Fotoğrafında bir stil dene', es:'Prueba un estilo en tu foto'},
  {order:9, open:'btnVideoMaker', icon:'🎬', ar:'حوّل صورة إلى فيديو', en:'Turn a photo into a video', fr:'Transformer une photo en vidéo', hi:'फोटो को वीडियो में बदलें', ur:'تصویر کو ویڈیو میں بدلیں', bn:'ছবিকে ভিডিওতে রূপান্তর করুন', ne:'फोटोलाई भिडियोमा बदल्नुहोस्', ml:'ഫോട്ടോ വീഡിയോ ആക്കൂ', fil:'Gawing video ang larawan', id:'Ubah foto menjadi video', zh:'把照片变成视频', ru:'Преврати фото в видео', tr:'Fotoğrafı videoya dönüştür', es:'Convierte una foto en video'},
  {order:10, open:'btnDesignAI', icon:'🏠', ar:'صمّم ديكور غرفتك', en:'Redesign your room', fr:'Redécorez votre pièce', hi:'अपने कमरे का डिज़ाइन बदलें', ur:'اپنے کمرے کا ڈیکور بنائیں', bn:'আপনার ঘর নতুন করে সাজান', ne:'आफ्नो कोठाको डिजाइन गर्नुहोस्', ml:'നിങ്ങളുടെ മുറി പുതുക്കി രൂപകൽപ്പന ചെയ്യൂ', fil:'Idisenyo muli ang iyong kwarto', id:'Desain ulang kamar Anda', zh:'重新设计你的房间', ru:'Оформи интерьер своей комнаты', tr:'Odanı yeniden tasarla', es:'Rediseña tu habitación'},
];

function __quickSugLabel(s){ return s[lang] || s.en; }
function __runQuickSuggestion(s){
  closeQuickTemplates();
  if(s.open){
    try{ const _ov = document.getElementById('sectionsToolsOverlay'); if(_ov) _ov.classList.remove('show'); }catch(_){ __swallow(_, "ui:quicksug#close-ov"); }
    const b = document.getElementById(s.open);
    if(b) b.click();
    return;
  }
  $('#prompt').value = s.prompt[lang] || s.prompt.en;
  sendPrompt();
}
function renderQuickChips(){
  const wrap = $('#quickChips');
  if(!wrap) return;
  const order = QUICK_SUGGESTIONS.map((s,i) => i).sort((a,b) => (QUICK_SUGGESTIONS[a].order||99) - (QUICK_SUGGESTIONS[b].order||99));
  wrap.innerHTML = order.map(i => {
    const s = QUICK_SUGGESTIONS[i];
    return `<button type="button" class="btn quickChip" data-idx="${i}" style="display:block; width:100%; text-align:right; background:none; border:none; box-shadow:none; color:var(--text); font-size:13px; padding:5px 8px; min-height:0; line-height:1.4;">${s.icon ? s.icon + ' ' : ''}${__quickSugLabel(s)}</button>`;
  }).join('');
  wrap.querySelectorAll('.quickChip').forEach(btn => {
    btn.onclick = () => __runQuickSuggestion(QUICK_SUGGESTIONS[+btn.dataset.idx]);
  });
}

/* v532: بوتات جاهزة كشرائح تحت صندوق المحادثة — نفس مصدر «الاقتراحات» عند ＋
   v-quicksug-10: تُلحَق بعد الشرائح الثابتة الأربع في index.html (chipExam…) بدل مسحها؛ إعادة النداء تستبدل شرائح البوتات فقط. */
function renderOmranBotChips(){
  const wrap = $('#omranChips');
  if(!wrap) return;
  wrap.querySelectorAll('.omChip[data-bot]').forEach(el => el.remove());
  QUICK_SUGGESTIONS.filter(s => s.priority).sort((a,b) => (a.order||99) - (b.order||99)).forEach(s => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'omChip';
    b.setAttribute('data-bot', '1');
    b.textContent = (s.icon ? s.icon + ' ' : '') + __quickSugLabel(s);
    b.setAttribute('data-omchip', s.prompt[lang] || s.prompt.en);
    b.onclick = () => {
      const p = $('#prompt');
      if(!p) return;
      p.value = b.getAttribute('data-omchip') || '';
      try{ p.dispatchEvent(new Event('input', { bubbles:true })); }catch(_){ __swallow(_, "ui:botchips#input"); }
      try{ p.focus(); p.selectionStart = p.selectionEnd = p.value.length; }catch(_){ __swallow(_, "ui:botchips#focus"); }
    };
    wrap.appendChild(b);
  });
}

// v549: رصف شريط الاقتراحات داخل مربّع الأدوات — يُفتح في مكانه لا يقذف المستخدم إلى المحادثة
(function(){
  const OV  = () => document.getElementById('sectionsToolsOverlay');
  const POP = () => document.getElementById('sectionsToolsPopup');
  const W   = () => document.getElementById('chatQuickChipsWrap');
  let home = null, homeNext = null, homeStyle = null;
  const DOCK_STYLE = 'display:block; position:static; inset:auto; margin:2px 2px 6px; max-height:38vh; overflow-y:auto; background:rgba(255,255,255,.02); border:1px solid var(--omGoldSoft); border-radius:var(--r-3); padding:8px; box-shadow:none; z-index:auto;';
  function isDocked(){ const w = W(), pop = POP(); return !!(w && pop && pop.contains(w)); }
  window.__sugDock = function(){
    const w = W(), pop = POP();
    if(!w || !pop || isDocked()) return;
    home = w.parentNode; homeNext = w.nextSibling; homeStyle = w.getAttribute('style') || '';
    pop.appendChild(w);
    w.setAttribute('style', DOCK_STYLE);
    try{ w.scrollIntoView({ block:'nearest', behavior:'smooth' }); }catch(_){ __swallow(_, "ui:sugdock#scroll"); }
  };
  window.__sugUndock = function(){
    const w = W();
    if(!w || !isDocked()) return;
    try{ if(home) home.insertBefore(w, homeNext || null); }catch(_){ __swallow(_, "ui:sugdock#restore"); }
    if(homeStyle !== null) w.setAttribute('style', homeStyle);
    w.style.display = 'none';
    home = null; homeNext = null; homeStyle = null;
  };
  const ov = OV();
  if(ov && window.MutationObserver){
    new MutationObserver(() => {
      if(!ov.classList.contains('show') && isDocked()){
        window.__sugUndock();
        const b = document.getElementById('btnQuickTemplates');
        if(b) b.classList.remove('active');
      }
    }).observe(ov, { attributes:true, attributeFilter:['class'] });
  }
  const chips = document.getElementById('quickChips');
  if(chips) chips.addEventListener('click', (e) => {
    if(!isDocked()) return;
    if(!e.target.closest || !e.target.closest('button')) return;
    setTimeout(() => {
      try{ const o = OV(); if(o) o.classList.remove('show'); }catch(_){ __swallow(_, "ui:sugdock#pick"); }
    }, 60);
  }, true);
})();

function closeQuickTemplates(){
  const wrap = $('#chatQuickChipsWrap');
  try{ if(typeof __sugUndock === 'function') __sugUndock(); }catch(_){ __swallow(_, "ui:quicksug#undock"); }
  if(wrap) wrap.style.display = 'none';
  const btn = $('#btnQuickTemplates');
  if(btn) btn.classList.remove('active');
  const msgs = $('#messages');
  if(msgs) msgs.style.visibility = '';
}
function toggleQuickTemplates(){
  const wrap = $('#chatQuickChipsWrap');
  if(!wrap) return;
  const willShow = wrap.style.display === 'none' || !wrap.style.display;
  try{
    const _ov = document.getElementById('sectionsToolsOverlay');
    if(willShow && _ov && _ov.classList.contains('show')){ if(typeof __sugDock === 'function') __sugDock(); }
    else if(!willShow){ if(typeof __sugUndock === 'function') __sugUndock(); }
  }catch(_){ __swallow(_, "ui:quicksug#dock"); }
  wrap.style.display = willShow ? 'block' : 'none';
  const btn = $('#btnQuickTemplates');
  if(btn) btn.classList.toggle('active', willShow);
  const msgs = $('#messages');
  if(msgs) msgs.style.visibility = '';
  if(willShow){ try{ const p = document.getElementById('plusToolsPopup'); if(p){ p.classList.remove('show'); p.classList.remove('open'); } }catch(_){ __swallow(_, "ui:quicksug#close-plus"); } }
}
if($('#btnQuickTemplates')) $('#btnQuickTemplates').onclick = (e) => { e.stopPropagation(); if(typeof openInspireScreen === 'function') openInspireScreen(); else toggleQuickTemplates(); }; // v-inspire: «اقتراحات» شاشة بتبويبين (app-35-inspire.js)
document.addEventListener('click', (e) => {
  const wrap = $('#chatQuickChipsWrap');
  if(!wrap || wrap.style.display === 'none' || !wrap.style.display) return;
  if(wrap.contains(e.target) || e.target === $('#btnQuickTemplates')) return;
  closeQuickTemplates();
});

function toggleLang(){
  lang = lang === 'ar' ? 'en' : 'ar';
  applyLanguage();
  renderAll();
}
function setLang(newLang){ try{ setTimeout(()=>{ if(typeof markActiveLang==="function") markActiveLang(); },0); }catch(e){ __swallow(e, "misc:app-04-i18n-state#8"); }
  /* v-hw-lang-follow: اختيار باليد (ولو للّغة الظاهرة) — حزمة هواوي لا تعود تتبع الهاتف بعده */
  try { localStorage.setItem('aiapp_lang_manual', '1'); } catch(e){ __swallow(e, 'i18n:lang-manual'); }
  if(lang === newLang) return;
  lang = newLang;
  applyLanguage();
  renderAll();
  try { populateVoicePicker(); } catch(e){ __swallow(e, "misc:app-04-i18n-state#9"); }
}
if($('#btnLangAr')) $('#btnLangAr').onclick = () => setLang('ar');
if($('#btnLangEn')) $('#btnLangEn').onclick = () => setLang('en');
if($('#btnLangFr')) $('#btnLangFr').onclick = () => setLang('fr');
if($('#btnLangHi')) $('#btnLangHi').onclick = () => setLang('hi');
if($('#btnLangUr')) $('#btnLangUr').onclick = () => setLang('ur');
if($('#btnLangBn')) $('#btnLangBn').onclick = () => setLang('bn');
if($('#btnLangNe')) $('#btnLangNe').onclick = () => setLang('ne');
if($('#btnLangId')) $('#btnLangId').onclick = () => setLang('id');
if($('#btnLangFil')) $('#btnLangFil').onclick = () => setLang('fil');
if($('#btnLangTr')) $('#btnLangTr').onclick = () => setLang('tr');
if($('#btnLangZh')) $('#btnLangZh').onclick = () => setLang('zh');
if($('#btnLangRu')) $('#btnLangRu').onclick = () => setLang('ru');
if($('#btnLangEs')) $('#btnLangEs').onclick = () => setLang('es');
if($('#btnLangMl')) $('#btnLangMl').onclick = () => setLang('ml');
function markActiveLang(){
  const map={ar:'Ar',en:'En',fr:'Fr',hi:'Hi',ur:'Ur',bn:'Bn',ne:'Ne',id:'Id',fil:'Fil',tr:'Tr',zh:'Zh',ru:'Ru',es:'Es',ml:'Ml'};
  const cur=map[(typeof lang!=='undefined'&&lang)?lang:(localStorage.getItem('aiapp_lang')||'ar')]||'Ar';
  document.querySelectorAll('#langListWrap .langFlagBtn').forEach(b=>{
    const on=b.id==='btnLang'+cur;
    const c=b.querySelector('.langCheck'); if(c) c.style.display=on?'block':'none';
    b.style.background=on?'rgba(var(--accent-rgb),.12)':'none';
    b.style.fontWeight=on?'700':'400';
  });
}
markActiveLang();

// The login/signup overlay sits above the header (so it can fully block the
// app until the user authenticates), which means the header's own language
// buttons are not reachable while it's open. Mirror the same controls here so
// users can still switch AR/EN from the login screen itself.
const authLangArInit = $('#btnAuthLangAr');
const authLangEnInit = $('#btnAuthLangEn');
if(authLangArInit) authLangArInit.onclick = () => setLang('ar');
if(authLangEnInit) authLangEnInit.onclick = () => setLang('en');

let state = {
  projects: safeParseLS('aiapp_projects', []),
  currentId: null,
};
// v-idb-mirror (جذر «البيت الأسود» و«المحادثات الفاضية» — ٢٧ أغسطس): المشاريع
// صارت في IndexedDB وحده، والإقلاع يبدأ فاضيًا بانتظار تحميله — وعلى iOS PWA
// هذا التحميل قد يتجمد للأبد (علة WebKit موثقة). المرآة المنحّفة في
// localStorage تُقرأ فورًا فتظهر المحادثات من أول لحظة، والنسخة الكاملة
// من IndexedDB تحل محلها عند وصولها.
if(!state.projects.length){
  const __slimBoot = safeParseLS('aiapp_projects_slim', []);
  if(Array.isArray(__slimBoot) && __slimBoot.length){
    state.projects = __slimBoot;
    window.__usingSlimProjects = true;
  }
}
// v-idb-mirror: استرجاع المحادثة الحالية كان حبيس كتلة تحميل IndexedDB —
// إن علّق التحميل لا يُسترجع أبدًا فتبقى الشاشة سوداء رغم وجود المشاريع.
// يُسترجع هنا من أول لحظة؛ وكتلة التحميل اللاحقة تظل تعمل (شرطها !currentId).
if(!state.currentId && state.projects.length){
  try{
    const __savedCur = localStorage.getItem('aiapp_current_id');
    const __curP = state.projects.find(q => q.id === __savedCur) || state.projects[state.projects.length - 1];
    if(__curP) state.currentId = __curP.id;
  }catch(e){ __swallow(e, 'boot:app-04#cur-early'); }
}
// v522: نكشف state على window حتى يقدر app-22-session-new.js يصل إليه من داخل IIFE
window.__omrS = state;

// 💾 IndexedDB storage — سعة بالجيجات بدل حد 5MB في localStorage.
// المشاريع/المحادثات/الصور تنحفظ هنا؛ localStorage يبقى للإعدادات الصغيرة فقط.
const IDB_NAME = 'aiapp_db', IDB_STORE = 'kv', IDB_IMAGES = 'images';
function idbOpen(){
  return new Promise((res, rej) => {
    /* v-image-vault: الإصدار 2 يضيف مخزن «images» — كل صورة سجلٌّ مستقل يُكتب مرة واحدة عند إنشائها */
    const r = indexedDB.open(IDB_NAME, 2);
    r.onupgradeneeded = () => {
      const db = r.result;
      if(!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      if(!db.objectStoreNames.contains(IDB_IMAGES)) db.createObjectStore(IDB_IMAGES);
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function idbSet(key, val){
  return idbOpen().then(db => new Promise((res, rej) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(val, key);
    tx.oncomplete = () => { db.close(); res(); };
    tx.onerror = () => { db.close(); rej(tx.error); };
    tx.onabort = () => { db.close(); rej(tx.error); }; /* v-song: امتلاء المساحة يُجهض المعاملة بلا error — كان الانتظار لا ينتهي */
  }));
}
function idbDel(key){
  return idbOpen().then(db => new Promise((res, rej) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(key);
    tx.oncomplete = () => { db.close(); res(); };
    tx.onerror = tx.onabort = () => { db.close(); rej(tx.error); };
  }));
}
function idbGet(key){
  return idbOpen().then(db => new Promise((res, rej) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const rq = tx.objectStore(IDB_STORE).get(key);
    rq.onsuccess = () => { db.close(); res(rq.result); };
    rq.onerror = () => { db.close(); rej(rq.error); };
  }));
}
let __idbBroken = false;

/* v-image-vault (المالك ٦ سبتمبر: «أقدر أعدل حتى لو 1000 صورة ورا بعض»): كانت كل الصور base64 داخل سجلّ المشاريع الواحد،
   فكل حفظ ينسخ الجيجات كلها وتتجمد الصفحة. الآن الصورة الكبيرة (> 150KB) تُكتب مرة واحدة في مخزن «images» بمعرّف vaultId،
   وسجلّ المشاريع يحمل المعرّف فقط؛ وعند العرض تُستعاد من المخزن. في الذاكرة يبقى dataUrl كما هو فلا يتغير أي مسار آخر. */
const VAULT_MIN = 150000;
let __vaultSeq = 0;
function __vaultEach(projects, fn){
  (projects || []).forEach(p => (p && p.messages || []).forEach(m => {
    (m && m.attachments || []).forEach(a => { if(a && a.isImage) fn(a); });
    (m && m.apiImages || []).forEach(a => { if(a) fn(a); });
  }));
}
/* v-proj-vault (فحص الإقلاع في محادثة فارغة ببيانات كبيانات المالك: ١٨٣ م.ب من ذاكرة JS نصوصُ base64 على مستوى المشروع —
   آخر صورة معدّلة، مصدر التعديل، أساس طبقة النصّ، لقطة الدليل، وسجلّ الديكور — تُحمَّل لكلّ المشاريع عند كلّ إقلاع ولا يعرضها
   شيء، ثمّ ينسخها كلّ حفظ ٣–٤ مرّات: قمّة ١٫٣ غ.ب ومهامّ طويلة ٢–٧ث): تُخزَّن في مخزن الصور كالمرفقات، ويبقى في السجلّ معرّفها.
   كلّ كاتب لهذه الحقول يُسند كائنًا جديدًا (لا تعديل في المكان)، فالكائن الجديد بلا معرّف يُكتب في الحفظ التالي والقديم يكنسه الكنس. */
const __PROJ_BLOBS = [['lastEditedImage', 'b64'], ['imageEditSource', 'b64'], ['imageTextLayer', 'baseB64'], ['guideShot', 'b64']];
function __projBlobEach(projects, fn){
  (projects || []).forEach(p => {
    if(!p) return;
    __PROJ_BLOBS.forEach(fk => { const o = p[fk[0]]; if(o && typeof o === 'object') fn(o, fk[1], p); });
    if(p.decorHistory && typeof p.decorHistory === 'object') Object.keys(p.decorHistory).forEach(s => { const o = p.decorHistory[s]; if(o && typeof o === 'object') fn(o, 'b64', p); });
  });
}
function __blobDegraded(o, k){ return !!(o && o.vaultId && !o.vaultPending && (typeof o[k] !== 'string' || o[k].length <= VAULT_MIN)); }
/* v-gen-thumb (تدقيق ١٨–١٩ أكتوبر: الصور المولَّدة مكسورة «image.png» حين تُفتح المحادثة من جهاز ثانٍ؛ أمر المالك ٢٠ أكتوبر، الدفعة ٤): مرفقات المستخدم وحدها تحصل
   على مصغّرة الخادم عند الرفع (makeServerThumb في app-09)، فالصورة المولَّدة الكبيرة تصل نسخة المزامنة «[media]» أو فارغة. هنا تُصنع
   لها مرّة واحدة بلا انتظار — في طابور نسخ العرض (__viewQ) كي لا تُفكّ أصول كثيرة معًا — ثمّ تُبطَل نسخة المزامنة وتُجدول. */
const __genThumbTried = new WeakSet();
function __genThumbKick(a){
  if(!a || !a.isImage || a.serverThumb || __genThumbTried.has(a) || typeof window === 'undefined' || typeof window.makeServerThumb !== 'function') return;
  __genThumbTried.add(a);
  __viewQ = __viewQ.then(() => {
    if(a.serverThumb || !__isBigDataImg(a.dataUrl)){ __genThumbTried.delete(a); return; } /* أُخلي الأصل قبل دوره: يُعاد حين يرجع */
    return window.makeServerThumb(a.dataUrl).then(th => {
      if(typeof th !== 'string' || th.slice(0, 11) !== 'data:image/') return;
      a.serverThumb = th;
      __slimCache = null;
      try{ scheduleChatsServerSync(); }catch(e){ __swallow(e, 'thumb:sync'); }
    });
  }).catch(e => __swallow(e, 'thumb:make'));
}
/* يعيّن معرّفًا لكل صورة كبيرة بلا معرّف ويعيد ما يجب كتابته في المخزن */
function __vaultAssign(projects, now){
  const puts = [];
  __vaultEach(projects, a => {
    if(typeof a.dataUrl !== 'string' || a.dataUrl.length <= VAULT_MIN) return;
    if(a.isImage && !a.serverThumb) __genThumbKick(a); /* v-gen-thumb */
    if(!a.vaultId){ a.vaultId = 'v' + (now || Date.now()).toString(36) + '_' + (++__vaultSeq).toString(36); a.vaultPending = true; }
    if(a.vaultPending) puts.push({ id: a.vaultId, dataUrl: a.dataUrl, ref: a });
  });
  __projBlobEach(projects, (o, k) => { /* v-proj-vault */
    if(typeof o[k] !== 'string' || o[k].length <= VAULT_MIN) return;
    if(!o.vaultId){ o.vaultId = 'v' + (now || Date.now()).toString(36) + '_' + (++__vaultSeq).toString(36); o.vaultPending = true; }
    if(o.vaultPending) puts.push({ id: o.vaultId, dataUrl: o[k], ref: o });
  });
  return puts;
}
/* نسخة الحفظ: الصورة المخزونة تُستبدل بمعرّفها فقط */
function __vaultReplacer(k, v){
  if(k === 'viewUrl') return undefined; /* v-img-view: نسخة العرض تُحفظ في المخزن بمفتاحها لا في السجلّ */
  if(k === 'dataUrl' && this && this.vaultId && !this.vaultPending && typeof v === 'string' && (v.length > VAULT_MIN || v === '[media]')) return '';
  if((k === 'b64' || k === 'baseB64') && this && this.vaultId && !this.vaultPending && typeof v === 'string' && v.length > VAULT_MIN) return ''; /* v-proj-vault */
  if(k === 'vaultPending') return undefined;
  return v;
}
/* v-vault-restore (المالك ٢٣ سبتمبر «الصور تمسح من المحادثه»): الصورة المخزونة قد تحمل في الذاكرة بديلًا متدهورًا —
   «[media]» أو المصغّرة من المرآة المنحّفة/السيرفر، أو فراغًا بعد purgeOldImages — والأصل سليم في المخزن. المعرّف لا
   يُعيَّن إلّا لصورة فوق VAULT_MIN، فأيّ dataUrl أقصر مع معرّف = بديل يجب استبداله بالأصل. */
function __vaultDegraded(a){
  return !!(a && a.vaultId && !a.vaultPending && (typeof a.dataUrl !== 'string' || a.dataUrl.length <= VAULT_MIN));
}
/* v-mem-guard (لقطات المالك ٢٣ سبتمبر: «خربت الدنيا — ولا شي يفتح»: الكتابة تتقطّع خطوطًا، صفوف سوداء، والشعار تشويش):
   v-vault-restore كان يستعيد أصول كلّ صور المحادثة المفتوحة بحجمها الكامل مع كلّ رسم، ثمّ يبني الحفظ (كلّ ١٫٥ث) نصًّا من
   المشروع كلّه بصوره، وتنسخ المرآة (كلّ ١٠ث) كلّ رسالة بصورها — مسبار ٤٠ صورة: الذاكرة ٣٤ ← ٣٧١ م.ب ونصّ ٦٢ مليون حرف
   في كلّ حفظ؛ بصور المالك الحقيقيّة (٥–٢٠ م.ب) غيغابايتات فتنهار ذاكرة الرسم في الجوّال. الاستعادة الآن لنافذة العرض
   وحدها (آخر ٣٠ رسالة كما يرسم renderMessages)؛ الأقدم تُقرأ صورةً صورةً حين تُعرض («عرض الأقدم»). */
const __IMG_WINDOW = 30;
function __imgWindowStart(p){
  const n = (p && Array.isArray(p.messages)) ? p.messages.length : 0;
  return (p && p.__showAllMsgs) ? 0 : Math.max(0, n - __IMG_WINDOW);
}
/* v-mem-guard2 (فيديو المالك بعد #739: النصّ صار سليمًا، لكنّ الشعار تشويش وصفوف لا تُرسم — في محادثة جديدة فارغة):
   (١) صور المحادثة التي غادرها تبقى بحجمها الكامل في الذاكرة ولا شيء يعيدها للمخزن، فحِمل محادثة الصور يبقى وأنت في غيرها.
   (٢) فتح المحادثة كان يقرأ كلّ صورة نحو ٤٫٥ مرّات بالتوازي (كلّ renderMessages يطلق استعادة بلا قفل، ومسار الرسم يقرأ كلّ صورة
   مرّة ثانية). الآن: ما خارج نافذة المحادثة المفتوحة يعود لمعرّفه (الأصل في المخزن ويُستعاد حين يُعرض)، وكلّ صورة قيد القراءة
   تُقرأ مرّة واحدة وينتظرها الجميع. المعلّقة (لم تُكتب في المخزن بعد) والصغيرة بلا معرّف لا تُمسّ. */
const __vaultReads = new WeakMap();
function __vaultRelease(keepP, keepFrom){
  let freed = 0;
  ((typeof state !== 'undefined' && state && state.projects) || []).forEach(p => ((p && p.messages) || []).forEach((m, i) => {
    if(!m || (p === keepP && i >= keepFrom)) return;
    (m.attachments || []).concat(m.apiImages || []).forEach(a => {
      if(a && a.vaultId && !a.vaultPending && typeof a.dataUrl === 'string' && a.dataUrl.length > VAULT_MIN && !__vaultReads.has(a)){ a.dataUrl = ''; freed++; }
      if(a && a.vaultId && !a.vaultPending && a.viewUrl && !__viewReads.has(a)) delete a.viewUrl; /* v-img-view: نسختها في المخزن */
    });
  }));
  /* v-proj-vault: base64 المشاريع الأخرى يعود لمعرّفه (المفتوح يبقى، والمعلّق لم يُكتب بعد) */
  __projBlobEach(((typeof state !== 'undefined' && state && state.projects) || []).filter(p => p !== keepP), (o, k) => {
    if(o.vaultId && !o.vaultPending && typeof o[k] === 'string' && o[k].length > VAULT_MIN && !__vaultReads.has(o)){ o[k] = ''; freed++; }
  });
  return freed;
}
function __collectVaultIds(projects){
  const ids = new Set();
  __vaultEach(projects, a => { if(a.vaultId) ids.add(a.vaultId); });
  __projBlobEach(projects, o => { if(o.vaultId) ids.add(o.vaultId); }); /* v-proj-vault: الكنس لا يمسحها */
  return ids;
}
/* v-proj-vault: base64 المشروع المفتوح يُستعاد من المخزن (قراءة مشتركة لكلّ كائن)، ويُنتظر قبل أيّ إرسال */
function __vaultProjBlobs(p){
  const prs = [];
  __projBlobEach(p ? [p] : [], (o, k) => {
    if(!__blobDegraded(o, k)) return;
    let pr = __vaultReads.get(o);
    if(!pr){
      pr = idbImgGet(o.vaultId).then(d => { if(typeof d === 'string' && d) o[k] = d; return o[k]; }).catch(e => { __swallow(e, 'vault:blob'); return o[k]; }).finally(() => __vaultReads.delete(o));
      __vaultReads.set(o, pr);
    }
    prs.push(pr);
  });
  return prs.length ? Promise.all(prs) : null; /* لا شيء في المخزن = لا انتظار (الإرسال يبدأ في المهمّة نفسها كما كان) */
}
function idbImgPutAll(puts){
  if(!puts.length) return Promise.resolve();
  return idbOpen().then(db => new Promise((res, rej) => {
    const tx = db.transaction(IDB_IMAGES, 'readwrite');
    const st = tx.objectStore(IDB_IMAGES);
    puts.forEach(x => st.put(x.dataUrl, x.id));
    tx.oncomplete = () => { db.close(); res(); };
    tx.onerror = () => { db.close(); rej(tx.error); };
  }));
}
function idbImgGet(id){
  return idbOpen().then(db => new Promise((res, rej) => {
    const tx = db.transaction(IDB_IMAGES, 'readonly');
    const rq = tx.objectStore(IDB_IMAGES).get(id);
    rq.onsuccess = () => { db.close(); res(rq.result); };
    rq.onerror = () => { db.close(); rej(rq.error); };
  }));
}
/* v-mem-guard2: قراءة صورة واحدة من المخزن — إن كانت قيد القراءة (الاستعادة أو رسم سابق) يُنتظر الوعد نفسه */
function __vaultRead(a){
  let pr = __vaultReads.get(a);
  if(!pr){
    pr = idbImgGet(a.vaultId).then(d => { if(typeof d === 'string' && d){ a.dataUrl = d; delete a.purged; } return a.dataUrl; }).finally(() => __vaultReads.delete(a));
    __vaultReads.set(a, pr);
  }
  return pr;
}
/* v-img-view (فيديو المالك بعد #740: الشعار وصور بطاقات الأدوات تشويش ومربّعات سوداء — ذاكرة رسم الصور في الجوّال):
   صور المحادثة كانت تُرسم بأصلها (2K–4K، ٥–٢٠ م.ب data URL) في فقاعة عرضها ٤٦٠px؛ كلّ صورة تُفكّ بحجمها الكامل (4K = ٦٤ م.ب
   بكسلات) وتُرفع للرسم، وكلّ إعادة رسم تحلّل عشرات الميغا. الآن تُرسم نسخة عرض (أطول ضلع 1280px، JPEG، أو PNG إن كانت شفّافة)
   تُصنع مرّة من الأصل وتُحفظ في المخزن بمفتاح «معرّف~v»؛ الأصل يبقى كما هو لكلّ ما يحتاجه (المشاركة، الحفظ، العرض الكامل،
   التعديل، التراجع). التوليد صورةً صورةً (طابور) كي لا تُفكّ أصول كثيرة معًا. */
const __VIEW_MAX = 1280;
const __viewReads = new WeakMap();
const __viewFailAt = new WeakMap(); /* v-view-blank (مراجعة النقض): نسخة فشلت لا تُعاد مع كلّ رسم تحت ضغط الذاكرة نفسه — دقيقة ثمّ محاولة */
let __viewQ = Promise.resolve();
function __isBigDataImg(u){ return typeof u === 'string' && u.length > VAULT_MIN && u.slice(0, 11) === 'data:image/'; }
function __makeView(src){
  return new Promise(res => {
    try{
      const im = new Image();
      im.onload = () => {
        try{
          const w0 = im.naturalWidth || im.width, h0 = im.naturalHeight || im.height;
          if(!w0 || !h0){ res(''); return; }
          const k = Math.min(1, __VIEW_MAX / Math.max(w0, h0));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
          const cx = c.getContext('2d', { willReadFrequently: true }); /* لوحة برمجيّة: الأصل 4K لا يُرفع لذاكرة الرسم لصنع نسخته */
          cx.drawImage(im, 0, 0, c.width, c.height);
          /* v-view-blank: WebKit يُسقط drawImage بصمت حين لا يفكّ إطار المصدر (لا استثناء) — لوحة بلا حبر = فشل لا شفافية،
             فلا تُعرض ولا تُحفظ «معرّف~v» فارغةً للأبد؛ والرسم يرجع للأصل. JPEG بلا شفافيّة: سطر واحد يكفي */
          const jpg = /^data:image\/jpe?g/i.test(src);
          const d = cx.getImageData(0, jpg ? c.height >> 1 : 0, c.width, jpg ? 1 : c.height).data;
          let alpha = false, ink = false;
          for(let i = 3; i < d.length; i += 16){ if(d[i] > 0) ink = true; if(d[i] < 250) alpha = true; if(ink && alpha) break; }
          if(!ink){ c.width = c.height = 0; res(''); return; }
          const out = (alpha && !jpg) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.86);
          c.width = c.height = 0;
          res(typeof out === 'string' && out.slice(0, 11) === 'data:image/' ? out : '');
        }catch(e){ __swallow(e, 'view:make'); res(''); }
      };
      im.onerror = () => res('');
      im.src = src;
    }catch(e){ __swallow(e, 'view:make#img'); res(''); }
  });
}
/* v-view-blank: نسخة PNG (شفّافة أو فارغة) تُصغَّر ٨×٨ — بلا حبر = فارغة صنعها رسم أسقطه WebKit قبل الإصلاح؛ أيّ تعذّر = تُقبل كما كانت */
function __viewHasInk(u){
  return new Promise(res => {
    try{
      const im = new Image();
      im.onload = () => { try{ const c = document.createElement('canvas'); c.width = c.height = 8; const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, 8, 8); const d = cx.getImageData(0, 0, 8, 8).data; c.width = c.height = 0; for(let i = 3; i < d.length; i += 4) if(d[i] > 0){ res(true); return; } res(false); }catch(e){ __swallow(e, 'view:ink'); res(true); } };
      im.onerror = () => res(true);
      im.src = u;
    }catch(e){ __swallow(e, 'view:ink#img'); res(true); }
  });
}
/* نسخة العرض لمرفق: من الذاكرة، أو من المخزن، أو تُصنع من الأصل (المخزون يُقرأ عبر القارئ المشترك) وتُحفظ */
function __imgView(a){
  if(!a) return Promise.resolve('');
  if(a.viewUrl) return Promise.resolve(a.viewUrl);
  if(Date.now() - (__viewFailAt.get(a) || 0) < 60000) return Promise.resolve('');
  let pr = __viewReads.get(a);
  if(pr) return pr;
  pr = (async () => {
    if(a.vaultId && !a.vaultPending){
      try{ const v = await idbImgGet(a.vaultId + '~v'); if(typeof v === 'string' && v.slice(0, 11) === 'data:image/' && (v.slice(0, 14) !== 'data:image/png' || await __viewHasInk(v))){ a.viewUrl = v; return v; } }catch(e){ __swallow(e, 'view:get'); } /* v-view-blank: PNG محفوظة قبل الإصلاح قد تكون فارغة — تُفحص وتُصنع من جديد */
      if(typeof window !== 'undefined' && window.__usingSlimProjects) return ''; /* المرآة المنحّفة تُستبدل بالكاملة قريبًا — لا تُفكّ أصولها */
    }
    const job = __viewQ.then(async () => {
      let src = __isBigDataImg(a.dataUrl) ? a.dataUrl : '';
      if(!src && a.vaultId && !a.vaultPending){ try{ const d = await __vaultRead(a); if(__isBigDataImg(d)) src = d; }catch(e){ __swallow(e, 'view:orig'); } }
      if(!src) return '';
      const v = await __makeView(src);
      if(!v){ __viewFailAt.set(a, Date.now()); return ''; }
      a.viewUrl = v;
      if(a.vaultId && !a.vaultPending) idbImgPutAll([{ id: a.vaultId + '~v', dataUrl: v }]).catch(e => __swallow(e, 'view:put'));
      return v;
    });
    __viewQ = job.catch(() => '');
    return job;
  })().finally(() => __viewReads.delete(a));
  __viewReads.set(a, pr);
  return pr;
}
window.__imgView = __imgView;
function idbImgSweep(liveIds){
  return idbOpen().then(db => new Promise((res, rej) => {
    const tx = db.transaction(IDB_IMAGES, 'readwrite');
    const st = tx.objectStore(IDB_IMAGES);
    const rq = st.getAllKeys();
    rq.onsuccess = () => { (rq.result || []).forEach(k => { if(!liveIds.has(String(k).replace(/~v$/, ''))) st.delete(k); }); }; /* v-img-view: نسخة العرض تبقى ما بقي أصلها */
    tx.oncomplete = () => { db.close(); res(); };
    tx.onerror = () => { db.close(); rej(tx.error); };
  }));
}
/* الحفظ: الصور الجديدة إلى المخزن أولًا، ثم سجلّ المشاريع بلا base64؛ أي تعثّر في المخزن = الحفظ الكامل كما كان */
/* v-perf-save-slices (المالك ٣٠ سبتمبر: «إذا أدخل أيّ مكان يكون معلّق ويفتح»): الحفظ بعد أيّ تغيير (فتح محادثة، رسالة)
   كان يسلسل السجلّ كلّه دفعة واحدة مرّتين — مرّة لحارس الحجم ومرّة للنسخة — والمُستبدِل يُنادى لكلّ مفتاح. مسبار حساب ثقيل
   (٣٦ م.ب، المعالج ×٤): ٢٫٩ث للحارس و٢٫٩ث للنسخة في مهمّة واحدة تجمّد الشاشة. الآن مشروعًا مشروعًا بمهلة للرسم كلّ ٤٠مل
   (والحفظ عند الخروج دفعة واحدة كما كان)، والحارس يأخذ حجم الحفظ السابق بلا تسلسل جديد. حفظٌ أحدث يبدأ = الأقدم يتوقّف
   قبل الكتابة، فلا تكتب نسخة قديمة فوق أحدث. */
let __vaultGen = 0;
let __vaultLastLen = 0;
/* v-r3 (r3-f1): بانر «التطبيق يستجيب ببطء» (الجذر الثاني بعد v-freeze-fix): الحفظ كان يكتب السجلّ كلّه put واحدًا، والاستنساخ البنيويّ
   داخل put متزامن على الخيط الرئيسيّ ويكبر مع التاريخ كلّه (مسبار المعالج ×٢: ٢٤١ محادثة ٦٫٢ث، ٣٠١ ‏٧٫٧ث، ٣٦١ ‏١٢٫٧ث والبانر).
   الآن كلّ مشروع سجلٌّ بمفتاح فريد (aiapp_p:<تبويب>:<زمن>:<تسلسل>) يُكتب في معاملات صغيرة (≤ PROJ_BATCH حرفًا) بمهلة بينها، ثمّ
   الفهرس (الترتيب والمفاتيح وبصمات المحتوى) آخرًا في معاملة واحدة تتحقّق أوّلًا أنّ كلّ مفتاح فيه موجود. فأطول مهمّة يحدّها أكبر مشروع
   لا التاريخ، والانقطاع أو امتلاء السعة بين الكتابات يُبقي الفهرس السابق وسجلّاته سليمة. والمشروع الذي لم تتغيّر بصمة نصّه منذ آخر
   كتابة لا يُعاد (حفظ معتاد = المحادثة المفتوحة وحدها). السجلّ القديم الواحد يُقرأ ويُرحَّل (__projLoad)، وكلّ التزام فهرس يمحوه. */
const PROJ_PFX = 'aiapp_p:', PROJ_MANIFEST = 'aiapp_projects_m', PROJ_LEGACY = 'aiapp_projects';
const PROJ_BATCH = 4000000; /* ≈ ١٥٠ م.ث استنساخًا في المعالج ×٢ */
const PROJ_FOREIGN_TTL = 600000; /* مفتاح تبويب آخر أحدث من ١٠ دقائق قد يكون قيد الكتابة قبل فهرسه: لا يُكنس بعد (فهرسه يتحقّق على كلّ حال) */
const __projTab = Math.random().toString(36).slice(2, 8) || 't0';
let __projSeq = 0;
let __projRec = new WeakMap(); /* المشروع ← { key, h }: آخر سجلّ كُتب له أو قُرئ منه وبصمة نصّه */
let __vaultChain = Promise.resolve(); /* حفظ واحد في كلّ لحظة في التبويب: الأحدث ينتظر الأقدم الذي يتوقّف عند أوّل مهلة */
/* v-r3 (r3-rv1): يُنادى مع كلّ تقدّم للحفظ (بدؤه، كلّ مهلة، قبل كلّ معاملة) — __saveFlushWait يقيس به انقطاع التقدّم لا المدّة */
let __vaultTick = null;
function __vaultProgress(){ if(__vaultTick){ try{ __vaultTick(); }catch(e){ __swallow(e, 'save:tick'); } } }
function __projKey(){ return PROJ_PFX + __projTab + ':' + Date.now().toString(36) + ':' + (++__projSeq).toString(36); }
function __projHashStr(s, h){
  const imul = Math.imul, n = s.length; /* محلّيّ: لا بحث عن Math في كلّ حرف */
  let x = h[0] | 0, y = h[1] | 0;
  for(let i = 0; i < n; i++){ const c = s.charCodeAt(i); x = (imul(x, 31) + c) | 0; y = (imul(y, 0x01000193) ^ c) | 0; }
  h[0] = (imul(x, 31) + 1) | 0; h[1] = y; h[2] += n + 1;
}
/* بصمة النصّ كلّه (لا عيّنات): أيّ تغيير في أيّ حرف يغيّرها؛ ~٢ن.ث للحرف، والبديل (إبقاء آخر نصّ مكتوب لكلّ مشروع) يضاعف الذاكرة */
function __projHash(js, table){
  const h = [0, 7, 0];
  __projHashStr(js, h);
  (table || []).forEach(t => __projHashStr(t, h));
  return (h[0] >>> 0).toString(36) + '.' + (h[1] >>> 0).toString(36) + '.' + h[2];
}
/* v-code-dedupe (المالك ٣٠ سبتمبر: «كمل على نسخ آلة الزمن»): كلّ إصدار كود كان يُكتب في السجلّ مرّتين أو ثلاثًا — في رسالة البناء
   (m.code لزرّ «استخدم هذا الإصدار») وفي لقطة آلة الزمن، والحاليّ في p.code أيضًا — فيتضخّم السجلّ وتطول قراءته عند الإقلاع وكلّ
   حفظ. عند الكتابة في IndexedDB وحدها: ما يساوي p.code يصير «\0omcode:cur»، وما يتكرّر غيره يُكتب مرّة في p.__omCodes ويصير
   «\0omcode:N»؛ p.code والمفرد يبقيان نصًّا كما هما. القراءة (__codeExpand) تعيد كلّ شيء كما كان — والصيغة القديمة تمرّ بلا مساس.
   الذاكرة والمزامنة والمرآة لا ترى إلّا النصوص الكاملة. */
const OMCODE_PFX = '\u0000omcode:', OMCODE_MIN = 1000;
/* بصمة رخيصة (الطول والطرفان و٦٤ عيّنة موزّعة) لا تجزئة للنصّ كلّه: V8 لا يجزّئ النصّ الأطول من ١٦ ألفًا إلّا بطوله، فمفتاح Map بنصّ كود
   كامل يتصادم مع كلّ إصدار بالطول نفسه ويُقارَن كاملًا (قيس: ٤٣٤مل للحفظ الواحد). المطابقة الفعليّة بـ=== داخل البصمة الواحدة. */
function __codeFp(str){
  const n = str.length, step = Math.max(1, Math.floor(n / 64));
  let h = n + ':' + str.slice(0, 32) + '|' + str.slice(-32) + '|'; /* تعديل في الآخر (أكثر التعديلات) يغيّر البصمة */
  for(let i = 0; i < n; i += step) h += str.charCodeAt(i).toString(36) + ',';
  return h;
}
function __codeDedupePlan(p){
  if(!p || typeof p !== 'object') return null;
  const groups = new Map(), entries = [];
  const see = (o) => {
    if(!o || typeof o !== 'object' || typeof o.code !== 'string' || o.code.length < OMCODE_MIN) return;
    const fp = __codeFp(o.code);
    let g = groups.get(fp);
    if(!g){ g = []; groups.set(fp, g); }
    let e = null;
    for(let i = 0; i < g.length; i++) if(g[i].str === o.code){ e = g[i]; break; }
    if(!e){ e = { str: o.code, holders: [] }; g.push(e); entries.push(e); }
    e.holders.push(o);
  };
  (Array.isArray(p.codeHistory) ? p.codeHistory : []).forEach(see);
  (Array.isArray(p.messages) ? p.messages : []).forEach(see);
  if(!entries.length) return null;
  const cur = typeof p.code === 'string' ? p.code : null, tokenOf = new Map(), table = [];
  entries.forEach(e => {
    let tok = null;
    if(cur !== null && e.str === cur) tok = OMCODE_PFX + 'cur';
    else if(e.holders.length >= 2){ tok = OMCODE_PFX + table.length; table.push(e.str); }
    if(tok) e.holders.forEach(o => tokenOf.set(o, tok));
  });
  return tokenOf.size ? { tokenOf: tokenOf, table: table } : null;
}
function __codeExpand(list){
  (Array.isArray(list) ? list : []).forEach(p => {
    if(!p || typeof p !== 'object') return;
    const tbl = Array.isArray(p.__omCodes) ? p.__omCodes : [];
    const fix = (o) => {
      if(!o || typeof o.code !== 'string' || o.code.charCodeAt(0) !== 0 || o.code.indexOf(OMCODE_PFX) !== 0) return;
      const r = o.code.slice(OMCODE_PFX.length);
      o.code = r === 'cur' ? (typeof p.code === 'string' ? p.code : '') : (typeof tbl[+r] === 'string' ? tbl[+r] : '');
    };
    (Array.isArray(p.codeHistory) ? p.codeHistory : []).forEach(fix);
    (Array.isArray(p.messages) ? p.messages : []).forEach(fix);
    delete p.__omCodes;
  });
  return list;
}
/* v-r3 (r3-f1): الحفظ في سلسلة التبويب — نداء أحدث يرفع الجيل فيتوقّف الأقدم عند أوّل مهلة أو قبل الفهرس ولا يُلتزم بنسخة قديمة */
function __vaultSave(sync){
  const gen = ++__vaultGen;
  const run = __vaultChain.then(() => __vaultSaveRun(sync, gen, 0));
  __vaultChain = run.then(() => {}, () => {}); /* السلسلة لا تنقطع بفشل حفظ (الفشل يصل لمن نادى) */
  return run;
}
async function __vaultSaveRun(sync, gen, attempt){
  if(gen !== __vaultGen) return;
  __vaultProgress();
  const puts = __vaultAssign(state.projects, Date.now());
  let vaulted = true;
  /* v-img-view: نسخة عرض صُنعت قبل أن يُكتب الأصل تُكتب معه */
  try{ await idbImgPutAll(puts.concat(puts.filter(x => x.ref && x.ref.viewUrl).map(x => ({ id: x.id + '~v', dataUrl: x.ref.viewUrl })))); puts.forEach(x => { delete x.ref.vaultPending; }); }
  catch(e){ vaulted = false; __swallow(e, 'vault:put'); }
  __vaultProgress();
  const rep = vaulted ? __vaultReplacer : __noViewReplacer;
  const projs = state.projects.slice(), keys = [], hs = [];
  let len = 1, t0 = Date.now(), batch = [], batchLen = 0;
  const done = (b) => b.forEach(d => __projRec.set(d.p, { key: d.key, h: d.h }));
  for(let i = 0; i < projs.length; i++){
    const p = projs[i];
    const plan = __codeDedupePlan(p);
    const js = JSON.stringify(projs[i], plan ? function(k, v){
      if(k === 'code' && typeof v === 'string' && plan.tokenOf.has(this)) return plan.tokenOf.get(this);
      return rep.call(this, k, v);
    } : rep);
    const tlen = plan ? plan.table.reduce((a, t) => a + t.length + 3, 0) : 0;
    len += (js === undefined ? 4 : js.length) + 1 + tlen;
    if(js !== undefined && p && typeof p === 'object'){ /* ما ليس كائنًا (null) لا مشروع فيه: كان null في المصفوفة ويكسر الإقلاع */
      const h = __projHash(js, plan && plan.table);
      const r = __projRec.get(p);
      if(r && r.h === h){ keys.push(r.key); hs.push(h); }
      else {
        const obj = JSON.parse(js);
        if(obj && plan && plan.table.length) obj.__omCodes = plan.table;
        const key = __projKey(), sz = js.length + tlen;
        keys.push(key); hs.push(h);
        if(!sync && batch.length && batchLen + sz > PROJ_BATCH){ /* المعاملة ≤ max(PROJ_BATCH، مشروع واحد) */
          const b = batch; batch = []; batchLen = 0;
          __vaultProgress();
          await __projTx(b.map(d => [d.key, d.obj]), null);
          done(b);
          if(gen !== __vaultGen) return;
          t0 = Date.now();
        }
        batch.push({ p: p, key: key, h: h, obj: obj }); batchLen += sz;
      }
    }
    if(!sync && i < projs.length - 1 && Date.now() - t0 > 40){
      await new Promise(r => setTimeout(r, 0));
      if(gen !== __vaultGen) return;
      __vaultProgress();
      t0 = Date.now();
    }
  }
  if(gen !== __vaultGen) return;
  __vaultLastLen = len;
  /* الدفعة الأخيرة والفهرس في معاملة واحدة (حفظ معتاد = معاملة واحدة صغيرة) */
  __vaultProgress(); /* v-r3 (r3-rv1): بعد التسلسل المتزامن مباشرةً — مهلة __saveFlushWait التي انقضت أثناءه تُلغى قبل أن تسبق الالتزام */
  const missing = await __projTx(batch.map(d => [d.key, d.obj]), { v: 1, at: Date.now(), keys: keys, hs: hs });
  if(missing.length){
    /* مفتاح أُعيد استعماله مسحه تبويب آخر: يُكتب من جديد — لا يُلتزم فهرسٌ بمفتاح غير موجود */
    const gone = new Set(missing);
    projs.forEach(p => { const r = (p && typeof p === 'object') ? __projRec.get(p) : null; if(r && gone.has(r.key)) __projRec.delete(p); });
    if(gen !== __vaultGen) return; /* حفظ أحدث ينتظر في السلسلة ويكتبها */
    if(attempt < 2) return __vaultSaveRun(sync, gen, attempt + 1);
    throw new Error('proj-store: missing ' + missing.length);
  }
  done(batch);
  /* v-proj-vault: ما كُتب للتوّ في المخزن من غير المحادثة المفتوحة يخرج من الذاكرة الآن لا عند الرسم التالي (أوّل حفظ بعد النشر
     ينقل base64 كلّ المشاريع إلى المخزن دفعة واحدة) */
  if(vaulted && puts.length){ try{ const __cp = (typeof getCurrent === 'function') ? getCurrent() : null; __vaultRelease(__cp, __cp ? __imgWindowStart(__cp) : 0); }catch(e){ __swallow(e, 'vault:release-after-save'); } }
}
function __noViewReplacer(k, v){ return k === 'viewUrl' ? undefined : v; }
/* الاستعادة: صور مشروع بلا dataUrl تُقرأ من المخزن (عند الإقلاع للمشروع المفتوح، وعند العرض لغيره) */
function idbImgGetMany(ids){
  if(!ids.length) return Promise.resolve({});
  return idbOpen().then(db => new Promise((res, rej) => {
    const out = {};
    const tx = db.transaction(IDB_IMAGES, 'readonly');
    const st = tx.objectStore(IDB_IMAGES);
    ids.forEach(id => { const rq = st.get(id); rq.onsuccess = () => { if(typeof rq.result === 'string') out[id] = rq.result; }; });
    tx.oncomplete = () => { db.close(); res(out); };
    tx.onerror = () => { db.close(); rej(tx.error); };
  }));
}
/* v-r3 (r3-f1): سجلّ لا يذكره الفهرس الجديد يُكنس إن كان من هذا التبويب (حفظ سابق أو مشروع حُذف) أو من تبويب آخر قبل ١٠ دقائق */
function __projGone(k, now){
  const m = /^aiapp_p:([^:]+):([0-9a-z]+):[0-9a-z]+$/.exec(String(k));
  if(!m || m[1] === __projTab) return true;
  const at = parseInt(m[2], 36);
  return !(at > 0) || now - at > PROJ_FOREIGN_TTL;
}
/* v-r3 (r3-f1): معاملة واحدة على مخزن kv: سجلّات [مفتاح، قيمة]، ثمّ إن أُعطي فهرس: التحقّق أنّ كلّ مفتاح فيه موجود — في المعاملة نفسها،
   فلا يمسح تبويب آخر بين التحقّق والالتزام — ثمّ الفهرس، ومحو السجلّ القديم الواحد، وكنس اليتيم. ينقص مفتاح = تُلغى المعاملة كلّها
   (ومعها سجلّاتها) ويرجع الناقص ليُعاد كتابته. أيّ تعثّر آخر (امتلاء السعة) يرفض والفهرس السابق باقٍ كما هو. */
function __projTx(recs, man){
  return idbOpen().then(db => new Promise((res, rej) => {
    let missing = [], fin = false, tx = null;
    const end = (ok, v) => { if(fin) return; fin = true; try{ db.close(); }catch(e){ __swallow(e, 'proj:close'); } (ok ? res : rej)(v); };
    try{
      tx = db.transaction(IDB_STORE, 'readwrite');
      const st = tx.objectStore(IDB_STORE);
      tx.oncomplete = () => end(true, []);
      tx.onabort = () => (missing.length ? end(true, missing) : end(false, tx.error || new Error('proj-tx abort')));
      recs.forEach(x => st.put(x[1], x[0]));
      if(man){
        const rq = st.getAllKeys(IDBKeyRange.bound(PROJ_PFX, PROJ_PFX + '\uffff'));
        rq.onsuccess = () => {
          const all = rq.result || [], have = new Set(all);
          missing = man.keys.filter(k => !have.has(k));
          if(missing.length){ tx.abort(); return; }
          st.put(man, PROJ_MANIFEST);
          st.delete(PROJ_LEGACY); /* وجوده بعد هذا = كتبه بعدنا تبويب من الإصدار السابق (أو احتياط الحفظ) فهو الأحدث عند الإقلاع */
          const live = new Set(man.keys), now = Date.now();
          all.forEach(k => { if(!live.has(k) && __projGone(k, now)) st.delete(k); });
        };
      }
    }catch(e){
      try{ if(tx) tx.abort(); }catch(e2){ __swallow(e2, 'proj:abort'); }
      end(false, e);
    }
  }));
}
/* v-r3 (r3-f1): قراءة المشاريع عند الإقلاع — الفهرس ثمّ سجلّاته بترتيبه في معاملة واحدة، ويُسجَّل لكلّ مشروع مفتاحه وبصمته فلا يُعاد
   كتابة ما لم يتغيّر. إن وُجد السجلّ القديم الواحد فهو الأحدث (كلّ التزام فهرس يمحوه في معاملته): يُقرأ (مدموجًا بالفهرس) ويرحّله الحفظ التالي.
   يرجع ما كان يرجعه idbGet('aiapp_projects') — مصفوفة قبل __codeExpand، أو undefined. alive يُنادى مع كلّ سجلّ (مهلة الإقلاع للتعليق لا للحجم).
   v-r3 (r3-rv2): «القديم هو الأحدث» لا يعني أنّه الأكمل — الإصدار السابق (بعد تراجع) لا يقرأ إلّا السجلّ القديم فيقلع على المرآة المنحّفة
   ويكتبها سجلًّا قديمًا ببضع محادثات؛ قراءته وحده ثمّ الكنس بعد ١٠ دقائق (مفاتيح «تبويب آخر» خارج الفهرس الجديد) محَوَا التاريخ كلّه
   (مسبار المراجعة: ٦١ محادثة و٢٠ تطبيقًا ← ٦ محادثات بلا تطبيقات). فإن وُجدا معًا يُدمجان بالمعرّف (__projMerge). */
function __projMerge(fromMan, old){
  const byId = new Map(), seen = new Set();
  old.forEach(l => { if(l && typeof l === 'object' && l.id) byId.set(l.id, l); });
  const n = (p) => (Array.isArray(p.messages) ? p.messages.length : 0);
  /* لكلّ معرّف: الأكثر رسائل (قاعدة دمج المرآة عند الإقلاع، v-idb-mirror)، وعند التساوي الأطول نصًّا — المنحّفة بلا كود ولا آلة زمن.
     ترتيب الفهرس يبقى، وما في القديم وحده (محادثة كتبها الإصدار السابق) يُلحق بترتيبه (الجديد يُلحق في آخر state.projects) */
  const out = fromMan.map(m => {
    seen.add(m.id);
    const l = byId.get(m.id);
    if(!l) return m;
    if(n(l) !== n(m)) return n(l) > n(m) ? l : m;
    return JSON.stringify(l).length > JSON.stringify(m).length ? l : m;
  });
  old.forEach(l => { if(l && typeof l === 'object' && !(l.id && seen.has(l.id))){ if(l.id) seen.add(l.id); out.push(l); } });
  return out;
}
function __projLoad(alive){
  return idbOpen().then(db => new Promise((res, rej) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const st = tx.objectStore(IDB_STORE);
    let out, man = null, recs = null, pend = 2, old;
    const rm = st.get(PROJ_MANIFEST), rc = st.count(PROJ_LEGACY);
    const ping = () => { if(typeof alive === 'function') alive(); };
    const next = () => {
      ping();
      if(--pend) return;
      if(rc.result > 0){ const rl = st.get(PROJ_LEGACY); rl.onsuccess = () => { old = rl.result; ping(); }; } /* v-r3 (r3-rv2): والفهرس يُقرأ معه */
      man = rm.result;
      if(!man || !Array.isArray(man.keys)) return;
      recs = new Array(man.keys.length);
      man.keys.forEach((k, i) => { const r = st.get(k); r.onsuccess = () => { recs[i] = r.result; ping(); }; });
    };
    rm.onsuccess = next; rc.onsuccess = next;
    tx.oncomplete = () => {
      db.close();
      if(recs){
        out = [];
        recs.forEach((p, i) => {
          if(!p || typeof p !== 'object'){ __swallow(new Error('proj-store: no record ' + man.keys[i]), 'proj:load'); return; }
          __projRec.set(p, { key: man.keys[i], h: Array.isArray(man.hs) ? String(man.hs[i]) : '' });
          out.push(p);
        });
      }
      if(old !== undefined) out = (out && Array.isArray(old)) ? __projMerge(out, old) : (out || old);
      res(out);
    };
    tx.onerror = () => { db.close(); rej(tx.error); };
  }));
}
async function hydrateProjectImages(p, fromIdx){
  const need = [];
  const start = (typeof fromIdx === 'number') ? fromIdx : __imgWindowStart(p);
  if(p) __vaultRelease(p, start); /* v-mem-guard2: ما خارج النافذة يعود لمعرّفه */
  /* v-img-view: المرآة المنحّفة تُستبدل بالكاملة بعد لحظات فقراءة أصولها ضائعة (كانت تُقرأ كلّ صورة مرّتين عند الإقلاع)؛
     وapiImages لا يقرؤها شيء إلّا للرسالة الجديدة (قبل أن تُخزَّن) فلا تُستعاد — كانت تضاعف الذاكرة. */
  if(typeof window !== 'undefined' && window.__usingSlimProjects) return 0;
  if(p) __vaultProjBlobs(p); /* v-proj-vault: لا يُنتظر هنا (لا يُعرض) — الإرسال ينتظره */
  ((p && p.messages) || []).forEach((m, i) => {
    if(!m || i < start) return;
    (m.attachments || []).forEach(a => { if(a && a.isImage && __vaultDegraded(a) && !__vaultReads.has(a)) need.push(a); });
  });
  if(!need.length) return 0;
  /* معاملة واحدة لكل صور المشروع بدل فتح القاعدة لكل صورة؛ وكلّ صورة تُسجَّل «قيد القراءة» فلا تُقرأ ثانية حتّى تنتهي */
  const batch = idbImgGetMany(need.map(a => a.vaultId));
  need.forEach(a => { __vaultReads.set(a, batch.then(got => { if(got[a.vaultId]){ a.dataUrl = got[a.vaultId]; delete a.purged; } return a.dataUrl; }, () => a.dataUrl).finally(() => __vaultReads.delete(a))); });
  try{ await Promise.all(need.map(a => __vaultReads.get(a))); }catch(e){ __swallow(e, 'vault:get'); }
  return need.length;
}
window.__hydrateProjectImages = hydrateProjectImages;
window.__vaultProjBlobs = __vaultProjBlobs;
window.__vaultSweep = function(){ try{ return idbImgSweep(__collectVaultIds(state.projects)); }catch(e){ return Promise.resolve(); } };

// Strips old image data (keeps a small placeholder) to free up localStorage
// space. Keeps the most recent images in the active project untouched so the
// current conversation still looks right; purges everything older/elsewhere.
function purgeOldImages(keepCount){
  if(keepCount === undefined) keepCount = 4;
  let purgedAny = false;
  const currentId = state.currentId;
  state.projects.forEach(p => {
    const isCurrent = p.id === currentId;
    const msgs = p.messages || [];
    msgs.forEach((m, idx) => {
      const keepThis = isCurrent && keepCount > 0 && idx >= msgs.length - keepCount;
      if(keepThis) return;
      if(m.attachments && m.attachments.length){
        m.attachments.forEach(a => {
          if(a.isImage && a.dataUrl){ a.dataUrl = ''; a.purged = true; purgedAny = true; }
        });
      }
      if(m.apiImages && m.apiImages.length){
        m.apiImages.forEach(a => { if(a.dataUrl){ a.dataUrl = ''; purgedAny = true; } });
      }
    });
  });
  return purgedAny;
}

// 🕰️ آلة الزمن — لقطة تلقائية لكل تغيير في كود المشروع
function pushCodeSnapshot(){
  try{
    const cur = getCurrent();
    if(!cur || !cur.code) return;
    cur.codeHistory = cur.codeHistory || [];
    const last = cur.codeHistory[cur.codeHistory.length - 1];
    if(last && last.code === cur.code) return;
    // 🧹 v308: اللقطات بدون وسائط مضمنة — نسخة واحدة كاملة تكفي (المشروع نفسه)،
    // أما 12 لقطة × صور base64 عملاقة = انفجار تخزين iOS واختفاء المحادثات.
    let snapCode = cur.code;
    if(snapCode.length > 500000){
      snapCode = snapCode.replace(/data:(image|audio|video)\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]{200,}/g, 'data:image/png;base64,SNAPSHOT_MEDIA_OMITTED');
      if(snapCode.length > 500000) snapCode = snapCode.slice(0, 500000);
    }
    // v318: الكود المقصوص يولّد لقطة مختلفة عن الأصل كل مرة → انفجار لقطات. قارن اللقطة نفسها.
    if(last && last.code === snapCode) return;
    cur.codeHistory.push({ ts: Date.now(), code: snapCode, codeType: cur.codeType || 'html' });
    if(cur.codeHistory.length > 12) cur.codeHistory.splice(0, cur.codeHistory.length - 12);
  }catch(e){ __swallow(e, "misc:app-04-i18n-state#10"); }
}
/* v318: الحفظ المجمّع — بدل نسخ JSON كامل لكل المشاريع عشرات المرات أثناء
   الرد الواحد (كان يجمّد الخيط الرئيسي ويطلّع «يستجيب ببطء»)، نجمع الطلبات
   ونكتب مرة كل 1.5 ثانية كحد أقصى، مع حفظة فورية مضمونة عند إخفاء/إغلاق الصفحة. */
let __saveTimer = null;
let __saveDirty = false;
/* v-perf-slim-once: نسخة المزامنة المنحّفة تُحسب مرّة لكلّ تغيير — المرآة (عند الحفظ) والرفع (بعده بثوانٍ) كانا يبنيانها
   مرّتين لنفس الحالة (~١ث لكلّ مرّة في حساب ثقيل على جوّال). saveState — باب كلّ تغيير محفوظ — يُبطلها. */
let __slimCache = null;
// v-idb-mirror: كتابة المرآة المنحّفة — chatsSlimForServer تُعرَّف لاحقًا في هذا
// الملف والاستدعاء يحدث بعد اكتمال التحميل، فالمرجع آمن وقت التنفيذ.
let __mirrorAt = 0;
let __idbSavedAt = 0; /* v-no-purge: آخر حفظ فعلي في IndexedDB — للتباعد مع كبر السجل */
/* v-audit-boot (cli-boot-4): تبويب حمّل محادثات حساب ثمّ خرج الحساب من تبويب آخر (فمسح الجهاز) — لم يعد في هذا التبويب رمز، والذاكرة
   ما زالت محادثات الحساب. إغلاقه كان يكتبها من جديد في المرآة وIndexedDB فتظهر للضيف التالي ويرفعها أوّل حساب يدخل. لا كتابة حينها. */
function __chatsAccountGone(){
  try{ return !!__chatsLoadedFor && !chatsAuthToken(); }
  catch(e){ return false; } /* guard-ok — قبل تعريف __chatsLoadedFor (لا نداء متوقَّع قبله): لا حساب محمَّل بعد */
}
function __writeChatsMirror(){
  if(__chatsAccountGone()) return;
  try{ localStorage.setItem('aiapp_projects_slim', JSON.stringify(chatsSlimForServer())); }
  catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:947'); /* guard-ok: المرآة رفاهية إقلاع — امتلاء التخزين لا يكسر الحفظ الأصلي */ }
}
window.__writeChatsMirror = __writeChatsMirror;
function __saveFlush(force){
  if(!__saveDirty) return;
  __saveDirty = false;
  if(__chatsAccountGone()) return; // v-audit-boot (cli-boot-4): لا تُعاد محادثات حساب خرج من تبويب آخر إلى IndexedDB
  try{ clearTimeout(__saveTimer); }catch(e){ __swallow(e, "save:app-04-i18n-state#11"); }
  __saveTimer = null;
  if(!__idbBroken && window.indexedDB){
    try{
      /* v-no-purge (المالك ٦ سبتمبر: «🗑️ تم حذف الصورة تلقائيًا — شيل هذي الميزة… وأقدر أعدل حتى لو 1000 صورة ورا بعض»):
         v714 كان يمسح بيانات الصور القديمة فوق ~12MB كي لا يجمّد الحفظ الدوري الصفحة. IndexedDB سعته بالجيجات، فلا حذف
         بعد اليوم: بدل الحذف يتباعد الحفظ مع كبر السجل (فوق 12MB كل ١٠ ثوانٍ، فوق 60MB كل ٣٠ ثانية)، وعند مغادرة
         الصفحة يُحفظ فورًا. المنظّف بقي لمسار localStorage الاحتياطي وحده لأن سقفه 5MB فعليًا. */
      if(!force){
        try{
          const __sz = __vaultLastLen; /* v-mem-guard + v-perf-save-slices: حجم ما كتبه الحفظ السابق فعلًا (صور المخزن معرّفات) — بلا تسلسل للسجلّ كلّه في كلّ حفظ */
          const __gap = __sz > 60000000 ? 30000 : (__sz > 12000000 ? 10000 : 0);
          const __wait = __gap - (Date.now() - __idbSavedAt);
          if(__gap && __wait > 0){ __saveDirty = true; __saveTimer = setTimeout(__saveFlush, __wait); return; }
        }catch(e){ __swallow(e, 'save:sizeGuard#v714'); }
      }
      __idbSavedAt = Date.now();
      __vaultSave(!!force || document.visibilityState === 'hidden').catch(err => { /* الخروج من التطبيق: دفعة واحدة قبل التجميد */
        console.error('IDB save failed → fallback to localStorage', err);
        __idbBroken = true;
        saveStateLocal();
      });
      // v-idb-mirror: تحديث المرآة المنحّفة (سقف 2MB) كل ١٠ ثوانٍ كحد أقصى —
      // هي اللي تجعل الإقلاع القادم يعرض المحادثات فورًا دون انتظار IndexedDB.
      if(Date.now() - __mirrorAt > 10000){ __mirrorAt = Date.now(); __writeChatsMirror(); }
      return;
    }catch(err){
      // كائن غير قابل للاستنساخ البنيوي → نسخة JSON نظيفة مرة واحدة.
      try{
        idbSet('aiapp_projects', JSON.parse(JSON.stringify(state.projects))).catch(() => { __idbBroken = true; saveStateLocal(); });
        return;
      }catch(e2){ __idbBroken = true; }
    }
  }
  saveStateLocal();
}
window.addEventListener('pagehide', __saveFlush);
window.addEventListener('pagehide', __writeChatsMirror); /* v-idb-mirror: مرآة طازجة عند كل مغادرة */
document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden') __saveFlush(); });
/* v-r3 (r3-f2): «تم حفظ عملك تلقائيًا. إعادة التحميل الآن؟» لم تكن صادقة — تغيير عبر saveState ثمّ إعادة تحميل داخل نافذة التجميع
   (١٫٥ث، و١٠ث فوق 12MB، و٣٠ث فوق 60MB) يضيع: pagehide ← __saveFlush يبدأ حفظًا غير متزامن لا يكتمل بعد مغادرة الصفحة.
   هنا: ما ينتظر في التجميع يُكتب الآن بلا تباعد (مقسّمًا منذ r3-rv3)، ويُنتظر الحفظ الجاري كلّه.
   v-r3 (r3-rv1): مراجعة على ٣٦١ محادثة (المعالج ×٢): النقر أثناء حفظ مقسّم جارٍ (٦٫٢ث) ولا شيء «قذر» كان يعيد بعد ٥ث من النقر قبل
   التزام الفهرس فيضيع التغيير الذي يحمله؛ والمهلة المسلّحة من النقر قد تنقضي أثناء تسلسل متزامن طويل فتسبق الالتزام. الآن المهلة
   لانقطاع التقدّم: يعيد تسليحها الحفظ نفسه (__vaultProgress: بدؤه، كلّ مهلة، وقبل كلّ معاملة — أي بعد التسلسل مباشرةً)، فتحدّ انتظار
   IndexedDB المعلّق (iOS) وحده. وحفظ أحدث أوقف المنتظَر (الجيل ارتفع) هو الذي يحمل التغيير الآن فيُتبع، حتّى ٣٠ث من النقر. */
function __saveFlushWait(ms){
  const idle = Promise.resolve(), chain = () => (typeof __vaultChain !== 'undefined' && __vaultChain) || idle;
  const tickable = typeof __vaultTick !== 'undefined', until = Date.now() + 30000;
  return new Promise(res => {
    let fin = false, timer = 0;
    const end = () => { if(fin) return; fin = true; clearTimeout(timer); if(tickable && __vaultTick === arm) __vaultTick = null; res(); };
    const arm = () => { clearTimeout(timer); if(!fin) timer = setTimeout(end, ms || 5000); };
    const follow = () => {
      const run = chain();
      arm();
      run.then(() => { if(fin) return; if(run === chain() || Date.now() > until) end(); else follow(); });
    };
    if(tickable) __vaultTick = arm;
    /* v-r3 (r3-rv3): بلا تباعد لكن مقسّم — __saveFlush(true) متزامن = كلّ سجلّ تغيّر في معاملة الفهرس الواحدة، وبعد أوّل إقلاع من السجلّ
       القديم (لا __projRec لأيّ مشروع) هو التاريخ كلّه: استنساخه داخل put متزامن >٥ث على ٣٦١ محادثة (المعالج ×٢) فتنقضي المهلة أثناءه
       وتقتل الإعادةُ المعاملة قبل التزامها. المقسّم يعيد تسليح المهلة مع كلّ دفعة ٤م حرف. pagehide والإخفاء والمكالمة يبقون متزامنين. */
    try{ if(__saveDirty){ __idbSavedAt = 0; __saveFlush(); } }catch(e){ __swallow(e, 'save:flush-wait'); }
    follow();
  });
}
window.__saveFlushWait = __saveFlushWait;
/* v-hist-select-persist: شبكة أمان — نحو عشرين مسارًا (الصوت، مها، مشاهدة الفيديو…) تغيّر state.currentId بلا saveState،
   فيفتح الإقلاع التالي غير المحادثة الظاهرة. عند المغادرة أو الإخفاء يُحفظ المعرّف الحاليّ؛ والفارغ لا يمسح المحفوظ. */
function __saveCurIdFlush(){
  try{ if(state.currentId) localStorage.setItem('aiapp_current_id', state.currentId); }catch(e){ __swallow(e, 'save:cur-id-flush'); }
}
window.addEventListener('pagehide', __saveCurIdFlush);
document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden') __saveCurIdFlush(); });
function saveState(){
  __slimCache = null;
  pushCodeSnapshot();
  try{ localStorage.setItem('aiapp_current_id', state.currentId || ''); }catch(e){ __swallow(e, "save:app-04-i18n-state#12"); }
  // ☁️ v306: مزامنة صامتة مؤجَّلة مع السيرفر للمستخدمين المسجّلين.
  try{ scheduleChatsServerSync(); }catch(e){ __swallow(e, "save:app-04-i18n-state#13"); }
  __saveDirty = true;
  if(__saveTimer) return;
  __saveTimer = setTimeout(__saveFlush, 1500);
}
// ⚡ v320: الحفظ يعالج المشروع المفتوح فقط — الباقي من نسخة نصية جاهزة (كاش).
let __projJsonCache = new WeakMap();
function __projectsToJson(){
  const curId = state.currentId;
  const parts = state.projects.map(p => {
    if(p.id !== curId){
      const c = __projJsonCache.get(p);
      if(c !== undefined) return c;
    }
    const s = JSON.stringify(p, __noViewReplacer);
    __projJsonCache.set(p, s);
    return s;
  });
  return '[' + parts.join(',') + ']';
}
function saveStateLocal(){
  try{
    localStorage.setItem('aiapp_projects', __projectsToJson());
  }catch(err){
    console.error('saveState failed, attempting auto-cleanup of old images', err);
    __projJsonCache = new WeakMap(); // الكاش قد يصير قديمًا بعد التنظيف
    // Progressive cleanup: first try keeping only the last 4 messages' images,
    // then last 2, then just the very last message (the one currently being
    // sent to the AI providers) — never 0, so an in-flight send never loses
    // its own image data out from under it.
    const steps = [4, 2, 1];
    for(const keepCount of steps){
      const purged = purgeOldImages(keepCount);
      if(!purged) continue;
      try{
        localStorage.setItem('aiapp_projects', JSON.stringify(state.projects));
        renderHistory();
        return; // recovered silently, no need to alarm the user
      }catch(err2){
        console.error('saveState failed again after cleanup (keepCount=' + keepCount + ')', err2);
      }
    }
    // Quota exceeded (usually from many/large image attachments piling up in
    // history) must never silently break the send flow. Surface it instead.
    if(!saveState._warned){
      saveState._warned = true;
      setTimeout(() => { saveState._warned = false; }, 15000);
      alert(t('storageFullWarning'));
    }
  }
}

/* ☁️ v306: مزامنة المحادثات مع السيرفر للمستخدمين المسجّلين فقط.
   iOS Safari يمسح localStorage/IndexedDB أحيانًا → المحادثات تختفي.
   الحل: نسخة احتياطية في السيرفر (chats:{username}) تُدمج عند فتح التطبيق.
   الضيوف بدون أي تغيير. أخطاء الشبكة صامتة تمامًا. */
let __chatsSyncTimer = null;
let __chatsLoadedFor = null;
function chatsAuthToken(){
  try{ return (window.authGet && window.authGet('aiapp_auth_token')) || ''; }catch(e){ return ''; }
}
/* v381: تطبيع الرسالة قبل الرفع — الصور الكبيرة تُستبدل بـ serverThumb المضغوط.
   الصور الصغيرة (< 150KB base64) تبقى كما هي. بدون thumb + كبيرة = [media]. */
function __msgForServer(m){
  try{
    /* v-mem-guard: كانت JSON.parse(JSON.stringify(m)) تنسخ كلّ base64 الرسالة ثمّ تستبدلها بـ«[media]» — كلّ ١٠ث ولكلّ رسالة في
       كلّ المحادثات، مئات الميغا بعد v-vault-restore. الآن تُستبدل أثناء النسخ: المصغّرة (serverThumb) للصورة إن وُجدت،
       والأكبر من 150KB «[media]» (ومنها apiImages بلا isImage التي كانت تُنسخ كاملة)، والصغيرة تبقى كما هي. */
    var o = JSON.parse(JSON.stringify(m, function(k, v){
      if(k === 'serverThumb' && this && this.isImage) return undefined;
      if(k === 'viewUrl') return undefined; /* v-img-view: نسخة العرض محلّيّة */
      if(k === 'dataUrl' && this && typeof v === 'string'){
        if(this.isImage && this.serverThumb) return this.serverThumb;
        if(v.length > 150000) return '[media]';
      }
      return v;
    }));
    // النص الطويل
    if(o && typeof o.content === 'string' && o.content.length > 12001){
      o.content = o.content.slice(0, 12000) + '…';
    }
    // الكود المضمن في المحتوى
    if(o && typeof o.content === 'string'){
      o.content = o.content.replace(/data:(image|audio|video)\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]{200,}/g, '[media]');
    }
    return o || m;
  }catch(e){ return m; }
}
function chatsSlimForServer(){
  if(__slimCache) return __slimCache;
  // v381: رفع الحد لـ 2MB عشان الصور المضغوطة تمر
  const LIMIT = 2000000;
  const src = state.projects || [];
  const slimOf = p => ({
    id: p.id,
    title: p.title || '',
    provider: p.provider || '',
    messages: Array.isArray(p.messages) ? p.messages.map(__msgForServer) : [],
    code: (typeof p.code === 'string') ? p.code : '',
    updatedAt: Number(p.updatedAt) || 0, // v-chat-order: الخادم يحفظه أصلًا (slimProjects)
  });
  /* v-freeze-fix (لقطة عمران ٨ نوفمبر: «التطبيق يستجيب ببطء» على الحاسوب فوق محادثة فارغة): كانت تنسخ كلّ رسالة في كلّ المحادثات
     (__msgForServer يحمل كود التطبيق كاملًا في رسائل البناء) وتسلسلها ثانيةً للقياس، ثمّ لا تُبقي إلّا أحدث ما يتّسع في 2MB — الكلفة
     بحجم السجلّ كلّه والناتج ثابت. مسبار سجلّ المالك الثقيل (٢٤١ محادثة، ٢٥٦ مليون حرف كود في الرسائل، المعالج ×٢): مهمّة واحدة
     ٧٫٨ث بعد «محادثة جديدة» (مرآة الحفظ) ← البانر. الآن تُبنى من الأحدث وتتوقّف أوّل ما يفيض الجزء الأحدث حتّى بلا p.code: حينها
     كانت الخوارزميّة السابقة ستنزع p.code من الكلّ (الإجماليّ يبقى فوق الحدّ) وتُبقي أطول ذيل يتّسع — وهو ما بُني بالضبط. وإن اتّسع
     السجلّ كلّه بلا p.code طُبّقت الحلقتان السابقتان حرفيًّا على القائمة كاملة. العمل = الحدّ + محادثة واحدة، والناتج نفسه حرفيًّا. */
  const full = [], bare = [];
  let sum = 0;
  for(let j = src.length - 1; j >= 0; j--){
    const sp = slimOf(src[j]);
    if(!sp.id) continue;
    const b = sp.code ? Object.assign({}, sp, { code: '' }) : sp;
    let ln;
    try{ ln = JSON.stringify(b).length; }catch(e){ return []; } /* guard-ok — كالسابق: مشروع لا يُسلسَل يفرّغ القائمة */
    if(2 + bare.length + sum + ln > LIMIT){ __slimCache = bare.reverse(); return __slimCache; }
    full.push(sp); bare.push(b); sum += ln;
  }
  const list = full.reverse();
  /* v-perf-slim-linear (المالك ٢٩ سبتمبر: «إذا أطلع من التطبيق وأدخل يأخذ ١٠–٢٠ ثانية، وإذا أدخل أيّ مكان مجمّد ويفتح»):
     كان كلّ دور في الحلقتين يعيد JSON.stringify للقائمة كلّها — مئات النسخ لعدّة ميغا (تربيعيّ). مسبار حساب ثقيل
     (٤٠ محادثة، المعالج ×٤): ٤٫٣ ثانية للنداء الواحد، وهو يُنادى عند الإقلاع (المرآة) وكلّ حفظ ومزامنة وعند الخروج.
     الآن يُقاس كلّ مشروع مرّة: طول نصّ المصفوفة = '[' + العناصر مفصولة بفواصل + ']'، والناتج هو نفسه حرفيًّا. */
  let lens;
  try{ lens = list.map(p => JSON.stringify(p).length); }catch(e){ return []; } /* guard-ok — كالسابق: قائمة لا تُسلسَل = Infinity فتُفرَّغ كلّها */
  let total = list.length ? 2 + (list.length - 1) + lens.reduce((a, b) => a + b, 0) : 2;
  let i = 0;
  while(total > LIMIT && i < list.length){
    if(list[i].code){
      const np = Object.assign({}, list[i], { code: '' });
      const nl = JSON.stringify(np).length;
      total += nl - lens[i]; lens[i] = nl; list[i] = np;
    }
    i++;
  }
  let k = 0;
  while(total > LIMIT && k < list.length){ total -= lens[k] + (list.length - k > 1 ? 1 : 0); k++; }
  __slimCache = k ? list.slice(k) : list;
  return __slimCache;
}
// v311: أي صورة داخل المحادثة يفشل تحميلها (انحذفت من المزامنة) تختفي
// بهدوء بدل ما يظهر «⚠️ Load failed» ويشوه المحادثة.
document.addEventListener('error', function(e){
  try{
    const t = e.target;
    if(t && t.tagName === 'IMG' && t.closest && t.closest('.msg')) t.style.display = 'none';
  }catch(err){ __swallow(err, "ui:app-04-i18n-state#14"); }
}, true);
/* v375: سجل المحادثات المحذوفة عمدًا — المزامنة ممنوعة ترجّعها أبدًا. */
function chatsDeletedIds(){
  try{ const a = JSON.parse(localStorage.getItem('aiapp_deleted_chats') || '[]'); return Array.isArray(a) ? a : []; }catch(e){ return []; }
}
window.chatsMarkDeleted = function(id){
  if(!id) return;
  try{
    const ids = chatsDeletedIds();
    if(ids.indexOf(id) === -1){
      ids.push(id);
      while(ids.length > 300) ids.shift();
      localStorage.setItem('aiapp_deleted_chats', JSON.stringify(ids));
    }
  }catch(e){ __swallow(e, "save:app-04-i18n-state#15"); }
};
/* v375: رفع فوري للسيرفر (بدون انتظار 4 ثواني) — يُستدعى بعد الحذف مباشرة. */
window.chatsServerSaveNow = function(){
  try{ clearTimeout(__chatsSyncTimer); }catch(e){ __swallow(e, "save:app-04-i18n-state#16"); }
  try{ chatsServerSave(); }catch(e){ __swallow(e, "sync:app-04-i18n-state#17"); }
};
/* v376: دمج نسخة السيرفر مع المحلي — دالة مشتركة يستخدمها
   الفتح + المزامنة الدورية + الدمج قبل كل رفع. ترجّع true إذا تغيّر شيء. */
function __chatsMergeServer(server, deletedIds){
  var hasServer = Array.isArray(server) && server.length > 0;
  var hasDeleted = Array.isArray(deletedIds) && deletedIds.length > 0;
  if(!hasServer && !hasDeleted) return false;
  // v383: بناء قائمة المحذوفات من السيرفر
  var delSet = Object.create(null);
  if(hasDeleted) for(var di=0; di<deletedIds.length; di++) delSet[deletedIds[di]] = 1;
  // v-del-stick (المالك ٤ أكتوبر «احذف الكل وأضغط مشروع جديد ولا كأني حذفت»): سجلّ الحذف المحلّيّ (v375) كان يُكتب ولا يُقرأ —
  // فإن فشل حذف السيرفر (القاعدة ممتلئة أو انقطاع) رجعت نسخته في المزامنة التالية. المحذوف محلّيًّا لا يعود أبدًا.
  try{ var __locDel = chatsDeletedIds(); for(var li=0; li<__locDel.length; li++) delSet[__locDel[li]] = 1; }catch(e){ __swallow(e, 'sync:del-stick'); }
  // v382: بصمة سريعة قبل الدمج — لو ما تغيّر شي نتجاوز إعادة الرسم
  var __fingerprint = function(list){
    var fp = '';
    for(var i=0; i<list.length; i++){
      var p = list[i];
      if(!p || !p.id) continue;
      var ml = Array.isArray(p.messages) ? p.messages.length : 0;
      fp += p.id + ':' + ml + ':' + (p.title||'') + ':' + (p.provider||'') + ':' + (Number(p.updatedAt) || 0) + ':' + (p.codeType||'') + ';';
    }
    return fp;
  };
  /* v-py-sync (تدقيق ١٨ أكتوبر: مشروع بايثون مرفوع يُفتح من جهاز آخر صفحةَ HTML بلا «تشغيل الكود»): الخادم لا يحفظ codeType،
     فمشروع بلا نوع يُستنتج نوعه بقاعدة زرّ «تشغيل» (btnRunCode): لا يبدأ بـ«<» وفيه import/def/print = بايثون. ما سواه بلا
     نوع كما كان (= HTML)، والنوع المحفوظ محلّيًّا لا يُمسّ. والنوع في البصمة أعلاه كي يُحفظ التصحيح ويُعاد الرسم مرّة. */
  var __pyGuess = function(p){
    if(p && !p.codeType && typeof p.code === 'string' && p.code
      && !/^\s*</.test(p.code) && /(^|\n)\s*(import |def |print\()/.test(p.code)) p.codeType = 'python';
  };
  var fpBefore = __fingerprint(state.projects);
  /* v-song-video: بطاقة فيديو الأغنية تتقدّم داخل رسالتها (نموذج ← رقم مهمّة مدفوعة ← فيديو) فلا يتغيّر عدد الرسائل. نسخة قديمة منها من جهاز
     آخر كانت تمحو الفيديو المدفوع: المحلّيّة تبقى ما لم تكن نسخة السيرفر أبعد منها (مشاهد أكثر أو مركَّبة) وفيها المهمّة الجارية هنا. */
  var __vidCard = function(m){ var c = m && m.cards && m.cards.song; return c && c.v ? c : null; }, __cardNewer = false;
  var __sameVidCard = function(a, b){ var x = __vidCard(a), y = __vidCard(b); return !!(x && y && x.id === y.id); };
  var __newerVidCard = function(lm, sm){ var x = __vidCard(lm), y = __vidCard(sm), a = x.clips || 0, b = y.clips || 0;
    if(x.pic) return (y.at || 0) > (x.at || 0); // v-song-cover: بطاقة الغلاف بوقت آخر تغيير
    return (!x.task || (y.tasks || []).indexOf(x.task) !== -1) && (b > a || (b === a && !x.mixed && !!y.mixed)); };
  // v381c: بسّط — السيرفر هو المصدر الوحيد.
  const localById = Object.create(null);
  state.projects.forEach(p => { if(p && p.id) localById[p.id] = p; });
  const result = [];
  const seen = Object.create(null);
  server.forEach(sp => {
    if(!sp || !sp.id || delSet[sp.id]) return; // v-del-stick
    seen[sp.id] = 1;
    const local = localById[sp.id];
    if(local){
      const lMsgs = Array.isArray(local.messages) ? local.messages : [];
      const sMsgs = Array.isArray(sp.messages) ? sp.messages : [];
      if(sMsgs.length > lMsgs.length){
        // v456: دمج ذكي — لو الرسالة المحلية فيها محتوى والسيرفر فاضي، نحتفظ بالمحلي
        const merged = sMsgs.map((sm, idx) => {
          const lm = lMsgs[idx];
          if(!lm) return sm;
          if(__sameVidCard(lm, sm)) return __newerVidCard(lm, sm) ? sm : lm;
          // لو المحلي فيه محتوى والسيرفر فاضي → خذ المحلي
          if(lm.content && (!sm.content || sm.content === '[media]')) return lm;
          // لو المحلي أطول بكثير → خذ المحلي (السيرفر مقصوص)
          if(lm.content && sm.content && lm.content.length > sm.content.length + 50) return lm;
          // v-keep-local-attachments: رسالة موجودة محليًّا أصلًا (نفس الفهرس) —
          // مرفقاتها (صور) لا يمكن أن تكون نسخة السيرفر المرفوعة (مضغوطة أو
          // '[media]' إن فشل الضغط) أوضح منها أبدًا. بلا هذا الفحص، رسالة صورة
          // بلا نصّ (content فارغ) كانت تسقط للشرطين أعلاه فتُستبدل بصمت بنسخة
          // متدهورة لمجرّد أنّ جهازًا آخر أضاف رسالة جديدة لنفس المحادثة.
          if((Array.isArray(lm.attachments) && lm.attachments.length) || (Array.isArray(lm.apiImages) && lm.apiImages.length)) return lm;
          return sm;
        });
        local.messages = merged;
      }else if(sMsgs.length === lMsgs.length){
        lMsgs.forEach((lm, idx) => { if(__sameVidCard(lm, sMsgs[idx]) && __newerVidCard(lm, sMsgs[idx])){ lMsgs[idx] = sMsgs[idx]; __cardNewer = true; } });
      }
      if(sp.title && !local.title) local.title = sp.title;
      if((Number(sp.updatedAt) || 0) > (Number(local.updatedAt) || 0)) local.updatedAt = Number(sp.updatedAt); // v-chat-order: كتابة من جهاز آخر
      if(sp.code && !local.code) local.code = sp.code;
      __pyGuess(local); // v-py-sync
      if(sp.provider && !local.provider) local.provider = sp.provider;
      result.push(local);
    } else {
      __pyGuess(sp); // v-py-sync
      result.push(sp);
    }
  });
  state.projects.forEach(p => {
    if(p && p.id && !seen[p.id] && !delSet[p.id]) result.push(p);
  });
  // v-stable-order (شكوى المالك «الأماكن تتغير كل مرة، ماتكون ثابتة»): ترتيب
  // القائمة كان يتبع ترتيب السيرفر المتغيّر بين المزامنات فتقفز المشاريع. نرتّبها
  // ترتيبًا ثابتًا بزمن الإنشاء المستخرَج من المعرّف (p_<وقت>)، فيبقى نفسه دائمًا
  // (renderHistory يعكسها فيظهر الأحدث أولًا بترتيب ثابت لا يتغيّر).
  const __projTs = (p) => { const m = /^p_(\d{10,})/.exec(String((p && p.id) || '')); return m ? Number(m[1]) : 0; };
  result.sort((a, b) => __projTs(a) - __projTs(b));
  state.projects = result;
  var fpAfter = __fingerprint(result);
  if(fpAfter === fpBefore && !__cardNewer){
    // v382: لا تغيير → لا إعادة رسم = لا وميض
    return false;
  }
  try{ saveState(); }catch(e){ __swallow(e, "save:app-04-i18n-state#18"); }
  try{ renderHistory(); }catch(e){ __swallow(e, "save:app-04-i18n-state#19"); }
  // v-keep-scroll (لقطة المالك: «المحادثة ترتفع فوق كل مرة أنزل»): دمج المحادثات
  // مع السيرفر يعمل دوريًّا، وكان يُعيد الرسم بلا حفظ التمرير فيقفز لأسفل القائمة
  // (scrollTop=scrollHeight) وسط قراءة ردّ طويل — فيبدو أن المحتوى «يرتفع». مع
  // عدم تطابق عدّ السيرفر/المحلي كان يتكرّر كلّ دورة مزامنة. الآن يحفظ الموضع.
  try{ if(typeof renderAll === 'function') renderAll(true); }catch(e){ __swallow(e, "save:app-04-i18n-state#20"); }
  try{ if(typeof buildChatList === 'function') buildChatList(); }catch(e){ __swallow(e, "save:app-04-i18n-state#21"); }
  return true;
}
/* v376: تنزيل نسخة السيرفر ودمجها ثم استدعاء cb. */
function chatsServerPull(cb){
  const token = chatsAuthToken();
  if(!token){ if(cb) cb(); return; }
  fetch('/api/account?action=chats_load', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  }).then(r => {
    // v378: رد خطأ من السيرفر (500/429...) = فشل، مو قائمة فاضية.
    if(!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }).then(d => {
    const server = (d && Array.isArray(d.projects)) ? d.projects : [];
    const __deletedIds = (d && Array.isArray(d.deletedIds)) ? d.deletedIds : [];
    window.__chatsServerCount = server.length;
    try{
      var mergeResult = __chatsMergeServer(server, __deletedIds);
      window.__chatsMergeResult = mergeResult ? 'changed' : 'no-change';
      window.__chatsMergeErr = '';
    }catch(e){
      window.__chatsMergeErr = String(e && e.message || e).slice(0,60);
      window.__chatsMergeResult = 'ERROR';
    }
    window.__chatsLastPull = Date.now(); window.__chatsLastPullErr = '';
    if(cb) cb(true);
  }).catch(err => { window.__chatsLastPullErr = String(err && err.message || err).slice(0,40); if(cb) cb(false); });
}
function __chatsPushNow(){
  const token = chatsAuthToken();
  if(!token) return;
  const __slim = chatsSlimForServer();
  // v311: قائمة بلا أي رسالة = لا ترفع أبدًا (لا تمسح النسخة الاحتياطية).
  let __total = 0;
  try{ (__slim || []).forEach(p => { __total += (Array.isArray(p.messages) ? p.messages.length : 0); }); }catch(e){ __swallow(e, "misc:app-04-i18n-state#22"); }
  if(!__total) return;
  try{
    fetch('/api/account?action=chats_save', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, projects: __slim }),
    }).then(r => {
      if(r && r.ok){ window.__chatsLastPush = Date.now(); window.__chatsLastPushErr = ''; }
      else { window.__chatsLastPushErr = 'http ' + (r ? r.status : '?'); }
    }).catch(err => { window.__chatsLastPushErr = String(err && err.message || err).slice(0,40); });
  }catch(e){ __swallow(e, "misc:app-04-i18n-state#23"); }
}
function chatsServerSave(){
  const token = chatsAuthToken();
  if(!token) return;
  // v378: البوابة الوحيدة = اكتمال تحميل المحادثات المحلية (IndexedDB) —
  // لو لسه ما اكتمل نعيد الجدولة بدل ما نمنع الرفع للأبد.
  if(!window.__localChatsLoaded){ scheduleChatsServerSync(); return; }
  // v376/v378: دمج قبل كل رفع — والرفع فقط بعد سحب "ناجح" حتى لا نكتب
  // فوق شغل جهاز آخر عند فشل الشبكة.
  chatsServerPull(ok => {
    if(ok === false){ scheduleChatsServerSync(); return; }
    window.__chatsMergeDone = true;
    try{ __chatsPushNow(); }catch(e){ __swallow(e, "sync:app-04-i18n-state#24"); }
  });
}
window.appFullCleanup = function(){
  // v-media-purge: عند المالك الزرّ نفسه ينظّف روابط المشاركة القديمة (لا يحذف محادثاته). غيره كما كان.
  try{ if(String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran' && window.purgeOldMedia){ window.purgeOldMedia(); return; } }catch(e){ __swallow(e, 'misc:app-04-media-purge'); }
  var msg = 'سيتم حذف كل المحادثات والمشاريع نهائيًا. هل أنت متأكد؟';
  try{ var m = (typeof t === 'function') ? t('acctCleanupConfirm') : ''; if(m && m !== 'acctCleanupConfirm') msg = m; }catch(e){ __swallow(e, "misc:app-04-i18n-state#25"); }
  if(!confirm(msg)) return;
  try{ clearTimeout(__chatsSyncTimer); }catch(e){ __swallow(e, "sync:app-04-i18n-state#26"); }
  window.__chatsMergeDone = false;
  var token = '';
  try{ token = chatsAuthToken(); }catch(e){ __swallow(e, "sync:app-04-i18n-state#27"); }
  var finish = function(){
    try{ localStorage.removeItem('aiapp_projects'); }catch(e){ __swallow(e, "sync:app-04-i18n-state#28"); }
    try{ localStorage.removeItem('aiapp_current_id'); }catch(e){ __swallow(e, "misc:app-04-i18n-state#29"); }
    try{ localStorage.removeItem('aiapp_provider_projects'); }catch(e){ __swallow(e, "misc:app-04-i18n-state#30"); }
    try{ if(window.indexedDB) indexedDB.deleteDatabase('aiapp_db'); }catch(e){ __swallow(e, "save:app-04-i18n-state#31"); }
    setTimeout(function(){ location.reload(); }, 400);
  };
  if(token){
    fetch('/api/account?action=chats_wipe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    }).catch(function(e){ window.__swallow && window.__swallow(e,'chats.wipe'); }).finally(finish);
  } else { finish(); }
};
function scheduleChatsServerSync(){
  if(!chatsAuthToken()) return;
  try{ clearTimeout(__chatsSyncTimer); }catch(e){ __swallow(e, "sync:app-04-i18n-state#32"); }
  __chatsSyncTimer = setTimeout(chatsServerSave, 4000);
}
/* v-audit-boot (cli-boot-5): بيانات الجهاز بلا صاحب كانت تُدمج في أيّ حساب يدخل: جلسة (أ) رُفضت عند الإقلاع (٣٠ يومًا أو إيقاف) أو جلسة
   «لا تتذكّرني» انتهت، فيُحذف الرمز وحده وتبقى محادثاته — ثمّ يدخل (ب) فيضمّ __chatsMergeServer كلّ مشروع محلّيّ إلى حسابه ويرفعه.
   الآن صاحب البيانات موسوم (DATA_OWNER_KEY): دخول اسم آخر يمسح بيانات السابق بصمت قبل الدمج (المحادثات وIndexedDB والمفضّلة وصورة
   البطل وما في الذاكرة — ونسخة محادثاته في حسابه على الخادم)، ويُلغي اشتراك الدفع لهذا المتصفّح (تذكيراته). بيانات الضيف (بلا وسم)
   تُدمج كما كانت، وصاحب البيانات نفسه إن عاد لا يُمسح له شيء (وما لم يُرفع يُرفع). يرجع true إن تولّى المسح ثمّ استأنف بعده. */
function __chatsOwnerSwitch(resume){
  let me = '';
  try{ me = String((window.authGet && window.authGet('aiapp_username')) || '').trim().toLowerCase(); }catch(e){ __swallow(e, 'sync:owner-me'); }
  if(!me) return false;
  let owner = '';
  try{ owner = localStorage.getItem(DATA_OWNER_KEY) || ''; }catch(e){ __swallow(e, 'sync:owner-read'); }
  const mark = () => { try{ localStorage.setItem(DATA_OWNER_KEY, me); }catch(e){ __swallow(e, 'sync:owner-write'); } };
  if(!owner){ mark(); return false; }
  if(owner === me) return false;
  try{ if(typeof window.__pushDropDevice === 'function') window.__pushDropDevice(''); }catch(e){ __swallow(e, 'sync:owner-push'); }
  Promise.resolve().then(() => window.chatsLogoutWipe({ silent: true })).catch(e => __swallow(e, 'sync:owner-wipe')).then(() => {
    const tk = chatsAuthToken();
    if(!tk) return; // خرج أثناء المسح
    __chatsLoadedFor = tk; // المسح يصفّره
    mark();
    resume();
  });
  return true;
}
window.chatsSyncOnAuth = function(){
  const token = chatsAuthToken();
  if(!token || __chatsLoadedFor === token) return;
  __chatsLoadedFor = token;
  // v378: ننتظر اكتمال تحميل IndexedDB "فعليًا" (ترتيب حتمي) بدل مهلة عمياء 1500ms.
  var __waited = 0;
  var __tick = function(){
    if(!window.__localChatsLoaded && __waited < 10000){ __waited += 200; setTimeout(__tick, 200); return; }
    if(__chatsOwnerSwitch(__tick)) return; // v-audit-boot (cli-boot-5): بعد تحميل IndexedDB (وإلّا عادت بيانات السابق فوق المسح) وقبل الدمج
    chatsServerPull(ok => {
      // v378: فشل التنزيل (شبكة/خطأ سيرفر) → إعادة المحاولة تلقائيًا بعد 8 ثواني.
      if(ok === false){ __chatsLoadedFor = null; setTimeout(function(){ try{ window.chatsSyncOnAuth(); }catch(e){ __swallow(e, "sync:app-04-i18n-state#33"); } }, 8000); return; }
      // بعد أول دمج ناجح: يُسمح بالرفع + رفع نسخة موحّدة.
      window.__chatsMergeDone = true;
      scheduleChatsServerSync();
      // v376: مزامنة مستمرة — نفس الحساب = نفس المحادثات على كل الأجهزة.
      __chatsStartLiveSync();
    });
  };
  __tick();
};
/* v376: مزامنة حيّة — سحب دوري من السيرفر + كل ما يرجع المستخدم للتطبيق. */
var __chatsLivePollTimer = null;
var __chatsLastPull = 0;
/* v-logout-wipe (تدقيق ١٨ أكتوبر «بعد الخروج تبقى محادثات الحساب كلها ظاهرة على الجهاز، حتى بعد التحديث»، وأمر المالك ٢٠ أكتوبر،
   الدفعة ٢: «تسجيل الخروج يمسح المحادثات والصور المحفوظة في الجهاز»): الخروج كان يمسح الرمز والاسم والصورة الرمزيّة وحدها.
   الآن قبل مسح الرمز: (١) رفع أخير مضمون للحساب (سحب ودمج ثمّ رفع، بمهلة) فلا تضيع محادثة لم تُرفع؛ (٢) تأكيد بنصّ صريح لأنّ
   الصور الكاملة والمفضّلة في الجهاز وحده (الحساب يحفظ المحادثات بنسخة مصغّرة للصور) — وإن فشل الرفع يُقال ذلك قبل المسح؛
   (٣) مسح المحادثات (الذاكرة وlocalStorage وIndexedDB كلّها بمخزن صورها) ومفضّلة الاستوديو والأزياء وصورة بطل الفيلم.
   الإعدادات والتعليمات والثيم تبقى (ليست محادثات ولا صورًا). يرجع false إن ألغى. */
const LOGOUT_WIPE_KEYS = ['aiapp_projects', 'aiapp_projects_slim', 'aiapp_current_id', 'aiapp_provider_projects', 'aiapp_deleted_chats',
  'aiapp_studio_favorites', 'aiapp_fashion_favorites', 'omran_hero_b64', 'omran_hero_mime',
  'room-book', 'room-sync-ok', 'room-sync-pend']; // v-talk-contacts-sync: جهات الهاتف في «غرفة الربع» وموافقتها — في الآخر (‎.slice(5)‎ تعدّ ما بعد الخامس بيانات جهاز)
/* v-audit-boot (cli-boot-5): صاحب بيانات الجهاز (اسمه بحروف صغيرة) — يُكتب حين تُحمَّل بيانات حساب، ويُزال بالخروج. خارج LOGOUT_WIPE_KEYS
   لأنّ وجوده وحده ليس «بيانات على الجهاز» تستدعي سؤال الخروج. */
const DATA_OWNER_KEY = 'aiapp_data_owner';
function __chatsFlushNow(ms){
  return new Promise(res => {
    let done = false;
    const fin = (v) => { if(!done){ done = true; res(v); } };
    const token = chatsAuthToken();
    if(!token || !window.__localChatsLoaded) return fin(false);
    setTimeout(() => fin(false), ms || 8000);
    try{
      chatsServerPull(ok => {
        if(ok === false) return fin(false);
        __slimCache = null;
        const slim = chatsSlimForServer();
        let total = 0;
        (slim || []).forEach(p => { total += (Array.isArray(p.messages) ? p.messages.length : 0); });
        if(!total) return fin(true); // v311: لا رسائل = لا شيء يُرفع
        fetch('/api/account?action=chats_save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, projects: slim }) })
          .then(r => fin(!!(r && r.ok))).catch(() => fin(false));
      });
    }catch(e){ __swallow(e, 'logout:flush'); fin(false); }
  });
}
/* v-audit-boot (cli-video-1): الخروج والدخول لا يعيدان تحميل الصفحة، والمسح كان للتخزين وحده — فصورة بطل الفيلم في المتغيّر والمعاينة
   تُرسل مع فيديو من يدخل بعده في الجلسة نفسها، وكذا صور الأشخاص في لوحة الترند المفتوحة وملفّ محرّر «كتابة وصوت». يُفرَّغ ما في الذاكرة. */
function __logoutClearMemory(){
  try{ if(typeof mahaClearImageRef === 'function') mahaClearImageRef(); }catch(e){ __swallow(e, 'logout:maha'); }
  try{ if(typeof window.__clearFilmHero === 'function') window.__clearFilmHero(); }catch(e){ __swallow(e, 'logout:hero'); }
  try{ if(window.omranVideoTrends && typeof window.omranVideoTrends.reset === 'function') window.omranVideoTrends.reset(); }catch(e){ __swallow(e, 'logout:trends'); }
  try{ if(window.omranVideoEdit && typeof window.omranVideoEdit.reset === 'function') window.omranVideoEdit.reset(); }catch(e){ __swallow(e, 'logout:ved'); }
}
function __hasLocalAccountData(){
  if((state.projects || []).some(p => p && Array.isArray(p.messages) && p.messages.length)) return true;
  try{ return LOGOUT_WIPE_KEYS.slice(5).some(k => { const v = localStorage.getItem(k); return !!v && v !== '[]'; }); }catch(e){ return false; }
}
/* v-audit-boot: ما ينتهي بانتهاء جلسة الحساب في هذا التبويب — المؤقّتات، وعلم «حساب محمَّل» (بقاؤه بعد خروج بلا محادثات كان سيمنع حفظ
   الضيف بحارس cli-boot-4)، وما في الذاكرة (cli-video-1). */
function __chatsForgetSession(){
  try{ clearTimeout(__chatsSyncTimer); }catch(e){ __swallow(e, 'logout:sync-timer'); }
  try{ if(__chatsLivePollTimer){ clearInterval(__chatsLivePollTimer); __chatsLivePollTimer = null; } }catch(e){ __swallow(e, 'logout:live-timer'); }
  __chatsLoadedFor = null; window.__chatsMergeDone = false; window.__usingSlimProjects = false; __slimCache = null;
  __logoutClearMemory();
}
function __chatsDropOwner(){ try{ localStorage.removeItem(DATA_OWNER_KEY); }catch(e){ __swallow(e, 'logout:owner'); } } // v-audit-boot (cli-boot-5): الجهاز بعده للضيف
window.chatsLogoutWipe = async function(opts){
  const silent = !!(opts && opts.silent); // v-acct-delete: الحساب حُذف — لا حساب يُرفع إليه ولا سؤال ثانٍ
  if(!silent){
    if(!__hasLocalAccountData()){ __chatsForgetSession(); __chatsDropOwner(); return true; }
    if(!confirm(t('logoutWipeConfirm'))) return false;
    const synced = await __chatsFlushNow(8000);
    if(!synced && !confirm(t('logoutWipeOffline'))) return false;
  }
  __chatsForgetSession();
  __chatsDropOwner();
  LOGOUT_WIPE_KEYS.forEach(k => { try{ localStorage.removeItem(k); }catch(e){ __swallow(e, 'logout:ls'); } });
  // IndexedDB كلّها (المحادثات ومخزن الصور) — الفتح التالي (حفظ المحادثة الفارغة) يُنتظر خلف الحذف حسب المعيار فيُنشئها جديدة
  await new Promise(res => {
    try{
      if(!window.indexedDB) return res();
      const rq = indexedDB.deleteDatabase(IDB_NAME);
      rq.onsuccess = rq.onerror = () => res();
      setTimeout(res, 3000); // محجوب باتّصال مفتوح: لا نعلّق الخروج
    }catch(e){ __swallow(e, 'logout:idb'); res(); }
  });
  const nid = 'p_' + Date.now();
  state.projects = [{ id: nid, title: (typeof t === 'function' ? t('defaultProjectTitle') : '') || 'محادثة جديدة', messages: [], code: '' }];
  state.currentId = nid;
  try{ saveState(); }catch(e){ __swallow(e, 'logout:save'); }
  try{ renderAll(); }catch(e){ __swallow(e, 'logout:render'); }
  return true;
};
function __chatsPullMerge(){
  if(!chatsAuthToken() || !window.__chatsMergeDone) return;
  __chatsLastPull = Date.now();
  try{ chatsServerPull(() => {}); }catch(e){ __swallow(e, "sync:app-04-i18n-state#34"); }
}
function __chatsStartLiveSync(){
  if(__chatsLivePollTimer) return;
  // سحب كل 20 ثانية طول ما التطبيق مفتوح وظاهر.
  __chatsLivePollTimer = setInterval(() => {
    if(document.visibilityState === 'visible') __chatsPullMerge();
  }, 20000);
  // رجوع للتطبيق (فتح تبويب/عودة من الخلفية) → سحب فوري مع تهدئة 5 ثواني.
  var onFocus = () => {
    if(document.visibilityState !== 'visible') return;
    if(Date.now() - __chatsLastPull < 5000) return;
    __chatsPullMerge();
  };
  try{ document.addEventListener('visibilitychange', onFocus); }catch(e){ __swallow(e, "sync:app-04-i18n-state#35"); }
  try{ window.addEventListener('focus', onFocus); }catch(e){ __swallow(e, "sync:app-04-i18n-state#36"); }
}
/* v-audit-boot (cli-boot-4): خروج من تبويب آخر — الرمز أُزيل (أو ظهر رمز بعد غيابه: دخول بعد خروج فاتنا) — وهذا التبويب يحمل محادثات
   حساب بلا جلسة خاصّة به (sessionStorage): تُفرَّغ من الذاكرة بلا أيّ كتابة (التبويب الآخر مسح الجهاز)، ومعها صورة البطل وما يشبهها.
   تجديد الجلسة (رمز يحلّ محلّ رمز) لا يمسّ شيئًا. */
window.addEventListener('storage', function(e){
  try{
    if(!e || e.key !== 'aiapp_auth_token' || (e.oldValue && e.newValue) || !__chatsLoadedFor) return;
    try{ if(sessionStorage.getItem('aiapp_auth_token')) return; }catch(e2){ __swallow(e2, 'logout:other-tab-ss'); }
    try{ clearTimeout(__saveTimer); }catch(e2){ __swallow(e2, 'logout:other-tab-save'); }
    __saveTimer = null; __saveDirty = false;
    __chatsForgetSession();
    const nid = 'p_' + Date.now();
    state.projects = [{ id: nid, title: (typeof t === 'function' ? t('defaultProjectTitle') : '') || 'محادثة جديدة', messages: [], code: '' }];
    state.currentId = nid;
    try{ renderAll(); }catch(e2){ __swallow(e2, 'logout:other-tab-render'); }
  }catch(err){ __swallow(err, 'logout:other-tab'); }
});

function getCurrent(){
  return state.projects.find(p => p.id === state.currentId);
}

// 🧹 v307: تنظيف الكود قبل إرساله للمزود — الصور المضمنة base64 (عدة ميغا)
// تُستبدل بعلامة قصيرة + سقف للحجم، حتى لا يتجاوز الطلب حد التوكنات ويفشل.
function codeForApi(code){
  let c = String(code || '');
  c = c.replace(/data:(image|audio|video)\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]{200,}/g, 'data:image/png;base64,EMBEDDED_MEDIA_OMITTED');
  if(c.length > 300000) c = c.slice(0, 300000) + '\n<!-- … الكود طويل جدًا: تم اقتطاع الباقي … -->';
  return c;
}

/* v-perf-hist-lazy (المالك ٣٠ سبتمبر: «أطلع من التطبيق وأدخل يأخذ ١٠–٢٠ ثانية» — ومقترح وكيله: «معاينات iframe في سجلّ
   المحادثات… تحميلها فقط عند ظهورها»): كلّ مشروع بكود كان يبني عند الإقلاع iframe بصفحة التطبيق كاملة (تحليل وتخطيط ورسم)
   حتّى والقائمة مخفيّة في الجوّال — loading=lazy لا يؤجّل srcdoc. مسبار حساب ثقيل: ١٤ صفحة تُبنى قبل أن يرى المستخدم شيئًا.
   الآن تُبنى المعاينة حين تقترب من الظهور فقط (IntersectionObserver)، وبلا مراقب كما كانت. */
let __histThumbIO = null;
function __histThumbLazy(thumb, p){
  const make = () => {
    if(thumb.querySelector('iframe') || thumb.querySelector('img')) return;
    /* v-inspire: تجارب «مدينتك الحقيقيّة» تبني واجهتها كلّها بالسكربت — بلا سكربتات تبقى صفحة بيضاء، فتُعرض صورة بطاقتها */
    const __insp = p ? String(p.inspire || ((/<meta name="omran-inspire" content="([a-z]+)">/.exec(String(p.code || '').slice(0, 600)) || [])[1]) || '') : '';
    if(/^[a-z]+$/.test(__insp)){
      const im = document.createElement('img');
      im.setAttribute('src', '/assets/inspire/city/' + __insp + '.jpg?v=1');
      im.setAttribute('alt', '');
      im.setAttribute('loading', 'lazy');
      im.setAttribute('style', 'width:100%;height:100%;object-fit:cover;display:block;');
      thumb.appendChild(im);
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', '');
    iframe.setAttribute('loading', 'lazy');
    iframe.srcdoc = String(p.code || '').replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    thumb.appendChild(iframe);
  };
  if(typeof IntersectionObserver !== 'function'){ make(); return; }
  if(!__histThumbIO) __histThumbIO = new IntersectionObserver(function(ents){
    ents.forEach(function(en){
      if(!en.isIntersecting || !en.target.__histMake) return;
      const f = en.target.__histMake;
      en.target.__histMake = null;
      __histThumbIO.unobserve(en.target);
      f();
    });
  }, { rootMargin: '200px' });
  thumb.__histMake = make;
  __histThumbIO.observe(thumb);
}
/* v-stats-visible (تدقيق ١٨ أكتوبر): شرط ظهور المشروع في القائمة (v-hide-empty-proj أدناه) — يستعمله «عدد المشاريع» في
   الإحصاء فلا يعدّ الفارغة المخفيّة. tests/stats-visible-projects يثبت تطابقه مع شرط القائمة. */
function __projVisible(p){ return !!(p && ((p.messages && p.messages.length) || p.code)); }
function renderHistory(){
  // 🆕 (27/7) كل مزود يشوف مشاريعه فقط — أي مشروع بلا وسم ينتمي للمزود الحالي
  const provKey = localStorage.getItem('aiapp_provider') || (typeof omranDefaultProv === 'function' ? omranDefaultProv() : 'openai'); /* v-grok-first */
  let provDirty = false;
  state.projects.forEach(p => { if(!p.provider){ p.provider = provKey; provDirty = true; } });
  if(provDirty) saveState();
  // v380: القائمة تعرض كل المحادثات من كل المزودات — حساب واحد، قائمة وحدة.
  // v-stable-order: نرتّب دائمًا بزمن الإنشاء (من المعرّف p_<وقت>) تنازليًّا —
  // الأحدث أولًا — فلا يتغيّر ترتيب القائمة بين الفتحات مهما كان ترتيب المصفوفة.
  /* v-chat-order (المالك ١٠ أكتوبر: «أريد المحادثات بالترتيب — آخر وحدة كتبتها تكون أوّل وحدة»): المفتاح وقت آخر رسالة
     كتبها المستخدم (p.updatedAt، يُحفظ ويتزامن)، وإلّا وقت الإنشاء من المعرّف. ثابت بين الفتحات والمزامنات (v-stable-order)
     لأنّه محفوظ في المشروع لا مستمدّ من ترتيب المصفوفة؛ يتغيّر فقط حين يكتب المستخدم. */
  const __histTs = (p) => { const u = Number(p && p.updatedAt) || 0; if(u) return u; const m = /^p_(\d{10,})/.exec(String((p && p.id) || '')); return m ? Number(m[1]) : 0; };
  const __histSorted = [...state.projects].filter(p => p && ((p.messages && p.messages.length) || p.code)).sort((a, b) => __histTs(b) - __histTs(a)); /* v-hide-empty-proj (المالك ١٧ أكتوبر «احذف مشروع جديد»): المشروع الفارغ لا يظهر في القائمة حتّى يُكتب فيه */
  // v-perf-history-guard (المالك ٢٩ سبتمبر: «الشاشة تتأخر وتعلّق»): renderHistory تبني <iframe>
  // كاملة لكلّ محادثة فيها كود، وتُستدعى بعد كلّ رسالة وعند كلّ نبضة مزامنة حيّة (٢٠ث) حتّى لو لم
  // يتغيّر شيء فعليًّا. بصمة خفيفة بنفس فكرة v-render-guard في renderMessages أعلاه: إن طابقت آخر
  // رسم والقائمة معروضة فعلًا نتخطّى كليًّا — لا مسح، لا إعادة بناء iframes حيّة بلا داعٍ.
  try{
    const __sig = state.currentId + '|' + (window.__histShowAll ? 1 : 0) + '|' +
      __histSorted.map(p => p.id + ':' + p.title + ':' + (p.code && p.codeType !== 'python' ? 1 : 0)).join(',');
    if(window.__renderHistSig === __sig && historyEl.childElementCount > 0) return;
    window.__renderHistSig = __sig;
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:1582'); /* guard-ok — البصمة تحسين لا شرط؛ عند أيّ خطأ نرسم كالمعتاد */ }
  if(__histThumbIO) __histThumbIO.disconnect(); // v-perf-hist-lazy: صفوف الرسم السابق لا تُراقَب بعد مسحها
  historyEl.innerHTML = '';
  // v-perf-history-guard: نافذة عرض بنفس فكرة __MSGWIN في renderMessages — أقدم ٣٠ محادثة
  // تُبنى iframes حيّة لها فقط لو طلب المستخدم صراحةً؛ الأقدم تظهر بزرّ عند الطلب.
  const __HIST_WINDOW = 30;
  // المحادثة المفتوحة حاليًّا يجب أن تبقى ظاهرة في قائمتها حتى لو كانت أقدم من النافذة
  // (تُفتح أحيانًا من البحث أو رابط مباشر لا من هذه القائمة نفسها).
  const __curIdx = state.currentId ? __histSorted.findIndex(p => p.id === state.currentId) : -1;
  const __histWinEnd = window.__histShowAll ? __histSorted.length
    : Math.min(Math.max(__HIST_WINDOW, __curIdx + 1), __histSorted.length);
  __histSorted.slice(0, __histWinEnd).forEach(p => {
    const div = document.createElement('div');
    div.className = 'hist-item' + (p.id === state.currentId ? ' active' : '');
    div.dataset.pid = String(p.id); // v-chat-search: يربط العنصر بمشروعه للبحث داخل المحتوى

    const thumb = document.createElement('div');
    thumb.className = 'hist-thumb';
    if(p.code && p.codeType !== 'python'){
      __histThumbLazy(thumb, p);
    } else {
      const ph = document.createElement('span');
      ph.className = 'hist-thumb-emoji';
      ph.innerHTML = p.codeType === 'python'
        ? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>'
        : '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>';
      thumb.appendChild(ph);
    }
    div.appendChild(thumb);

    const titleSpan = document.createElement('span');
    titleSpan.className = 'hist-title';
    titleSpan.textContent = p.title;
    titleSpan.onclick = () => {
      // v380: الضغط على محادثة من مزود آخر → ينتقل لمزودها تلقائيًا (بدون إنشاء محادثة جديدة)
      try{
        const cur = localStorage.getItem('aiapp_provider') || (typeof omranDefaultProv === 'function' ? omranDefaultProv() : 'openai'); /* v-grok-first */
        if(p.provider && p.provider !== cur){
          localStorage.setItem('aiapp_provider', p.provider);
          const sel = document.getElementById('provider');
          if(sel) sel.value = p.provider;
          let pm = {};
          try{ pm = JSON.parse(localStorage.getItem('aiapp_provider_projects') || '{}'); }catch(e){ __swallow(e, "save:app-04-i18n-state#37"); }
          pm[p.provider] = p.id;
          localStorage.setItem('aiapp_provider_projects', JSON.stringify(pm));
          if(typeof updateProviderQuickBarActive === 'function') updateProviderQuickBarActive();
        }
      }catch(e){ __swallow(e, "save:app-04-i18n-state#38"); }
      state.currentId = p.id;
      /* v-hist-select-persist (تدقيق ١٨ أكتوبر: «فتحت محادثة قديمة ثمّ F5 فطلع مشروع جديد فارغ»): المعرّف كان يُكتب في
         saveState وحده، والإقلاع يقرؤه. يُحفظ هنا مباشرة بلا saveState (لا لقطة كود ولا مزامنة لكلّ نقرة). */
      try{ localStorage.setItem('aiapp_current_id', p.id); }catch(e){ __swallow(e, 'save:hist-select'); }
      const hasMsgs = !!(p.messages && p.messages.length > 0);
      document.body.classList.toggle('omranWelcome', !hasMsgs);
      const hwHero = document.getElementById('huaweiHeroWrap');
      const oHero = document.getElementById('omranHero');
      if(hasMsgs){
        if(hwHero) hwHero.style.setProperty('display', 'none', 'important');
        if(oHero) oHero.style.setProperty('display', 'none', 'important');
        const oTools = document.getElementById('sectionsToolsOverlay');
        if(oTools) oTools.classList.remove('show');
      } else {
        if(hwHero) hwHero.style.removeProperty('display');
        if(oHero) oHero.style.removeProperty('display');
      }
      mahaClearImageRef(); renderAll();
    };
    div.appendChild(titleSpan);

    // v202: بدل أزرار الحذف/المشاركة الظاهرة — زر ⋮ صغير يفتح قائمة (إعادة تسمية / حذف / مشاركة)
    const menuBtn = document.createElement('button');
    menuBtn.className = 'hist-menu-btn';
    menuBtn.type = 'button';
    menuBtn.title = '';
    menuBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>';
    menuBtn.onclick = (e) => {
      e.stopPropagation();
      openHistItemMenu(menuBtn, p, provKey);
    };
    div.appendChild(menuBtn);

    historyEl.appendChild(div);
  });
  /* v-hist-autoload (المالك ٢ أكتوبر «احذف عرض محادثات أقدم»): الزرّ حُذف — الأقدم تُحمَّل وحدها حين يصل التمرير
     آخر القائمة (علامة غير مرئيّة)، فتبقى نافذة الـ٣٠ وسرعتها (v-perf-history-guard) بلا زرّ. */
  if(__histWinEnd < __histSorted.length){
    const sentinel = document.createElement('div');
    sentinel.className = 'hist-more-sentinel';
    sentinel.style.cssText = 'height:1px;';
    sentinel.__reveal = () => { if(window.__histShowAll) return; window.__histShowAll = true; window.__renderHistSig = null; renderHistory(); };
    historyEl.appendChild(sentinel);
    if(typeof IntersectionObserver === 'function'){
      const io = new IntersectionObserver((ents) => { if(ents.some(e => e.isIntersecting)){ io.disconnect(); sentinel.__reveal(); } }, { rootMargin: '300px' });
      io.observe(sentinel);
    } else { setTimeout(sentinel.__reveal, 0); }
  }
  /* v-hist-search-empty: الصفوف الجديدة تُبنى ظاهرة — البحث المكتوب يُعاد عليها (filterProjects في app-05) */
  try{ if(typeof window.__histReFilter === 'function') window.__histReFilter(); }catch(e){ __swallow(e, 'hist:refilter'); }
}

// v202: قائمة ⋮ الصغيرة لكل مشروع — إعادة تسمية / حذف (بتأكيد) / مشاركة
function ensureHistItemMenu(){
  let m = document.getElementById('histItemMenu');
  if(!m){
    m = document.createElement('div');
    m.id = 'histItemMenu';
    document.body.appendChild(m);
    document.addEventListener('click', (e) => {
      if(!e.target.closest('#histItemMenu') && !e.target.closest('.hist-menu-btn')) m.classList.remove('show');
    });
    window.addEventListener('resize', () => m.classList.remove('show'));
  }
  return m;
}
function histRenameProject(p){
  /* v-audit-attach (x-i18n-6): كانت الأورديّة تُعامَل عربيّة وبقيّة اللغات إنجليزيّة — مفتاح الـ١٤ لغة، وبلا مفتاح العربيّة للعربيّة وحدها */
  const __k = t('axAttachHistNewName');
  const nv = prompt((__k && __k !== 'axAttachHistNewName') ? __k : (lang === 'ar' ? 'الاسم الجديد للمشروع:' : 'New project name:'), p.title);
  if(nv === null) return;
  const clean = String(nv).trim();
  if(!clean) return;
  p.title = clean;
  saveState();
  renderAll();
}
function histDeleteProject(p, provKey){
  if(!confirm(t('confirmDeleteProject').replace('{name}', p.title))) return;
  const __delId = p.id;
  try{ if(window.chatsMarkDeleted) chatsMarkDeleted(__delId); }catch(e){ __swallow(e, 'hist:delete#tombstone'); }
  if(typeof window.omranClipForget === 'function') window.omranClipForget(__delId); // v-music-upload: ملفّه المرفوع يُحذف معها
  state.projects = state.projects.filter(x => x.id !== __delId);
  if(state.currentId === __delId){
    const sameProv = state.projects.filter(x => (x.provider || provKey) === provKey);
    state.currentId = sameProv.length ? sameProv[sameProv.length - 1].id : null;
    mahaClearImageRef();
  }
  if(!state.currentId){
    const id = 'p_' + Date.now();
    state.projects.push({id, title: t('defaultProjectTitle'), messages: [], code: '', provider: provKey});
    state.currentId = id;
    mahaClearImageRef();
  }
  saveState();
  // v715: أخبر السيرفر بالحذف (tombstone) — بدونه تجيب المزامنة المحادثة راجعة
  try{
    const tok = (typeof chatsAuthToken === 'function') ? chatsAuthToken() : '';
    if(tok){
      fetch('/api/account?action=chats_delete', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tok, ids: [__delId] }),
      }).catch(() => {});
    }
  }catch(e){ __swallow(e, 'hist:delete#server'); }
  renderAll();
}
function openHistItemMenu(anchorBtn, p, provKey){
  const m = ensureHistItemMenu();
  m.innerHTML = '';
  const mkBtn = (label, svg, cls, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    if(cls) b.className = cls;
    b.innerHTML = svg + '<span>' + label + '</span>';
    b.onclick = (e) => { e.stopPropagation(); m.classList.remove('show'); fn(); };
    m.appendChild(b);
  };
  const svgPre = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  /* v-audit-attach (x-i18n-6): قائمة ⋮ كانت «Rename/Delete» لاثنتي عشرة لغة والعربيّة للأورديّة — مفاتيح الـ١٤ لغة */
  const __rn = t('axAttachHistRename');
  mkBtn((__rn && __rn !== 'axAttachHistRename') ? __rn : (lang === 'ar' ? 'إعادة تسمية' : 'Rename'),
    svgPre + '<path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"></path></svg>',
    '', () => histRenameProject(p));
  mkBtn(t('shareProjectBtnTitle'),
    svgPre + '<circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>',
    '', () => { if(typeof openShareModal === 'function') openShareModal(p); });
  mkBtn(t('bgImgDelete'), /* «حذف/Delete» العامّ نفسه بالـ١٤ لغة */
    svgPre + '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
    'danger', () => histDeleteProject(p, provKey));
  // موضع القائمة بجانب زر ⋮ مع البقاء داخل الشاشة
  m.classList.add('show');
  const r = anchorBtn.getBoundingClientRect();
  const mw = m.offsetWidth || 140, mh = m.offsetHeight || 100;
  /* v-hist-menu-rtl (تدقيق ١٨ أكتوبر): فرع RTL كان يساوي «r.right − mw» فتمتدّ القائمة يسارًا من ⋮ (طرف الصفّ الأيسر)
     خارج الشريط؛ صارت تبدأ من حافّة ⋮ اليسرى وتمتدّ فوق الصفّ داخله. */
  let left = document.documentElement.dir === 'rtl' ? r.left : r.right - mw;
  left = Math.max(6, Math.min(left, window.innerWidth - mw - 6));
  let top = r.bottom + 4;
  if(top + mh > window.innerHeight - 6) top = Math.max(6, r.top - mh - 4);
  m.style.left = left + 'px';
  m.style.top = top + 'px';
}

// 🔀 محرك الفروقات — line diff بين كود المشروع الحالي وإصدار المزود
function computeLineDiff(oldText, newText){
  const a = String(oldText || '').split('\n');
  const b = String(newText || '').split('\n');
  const MAX = 2500;
  if(a.length > MAX || b.length > MAX){
    return null; // too large for in-browser LCS
  }
  // trim common prefix/suffix to shrink LCS matrix
  let start = 0;
  while(start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length, endB = b.length;
  while(endA > start && endB > start && a[endA - 1] === b[endB - 1]){ endA--; endB--; }
  const ca = a.slice(start, endA), cb = b.slice(start, endB);
  const n = ca.length, mm = cb.length;
  const dp = new Uint16Array((n + 1) * (mm + 1));
  for(let i = n - 1; i >= 0; i--){
    for(let j = mm - 1; j >= 0; j--){
      dp[i * (mm + 1) + j] = ca[i] === cb[j]
        ? dp[(i + 1) * (mm + 1) + j + 1] + 1
        : Math.max(dp[(i + 1) * (mm + 1) + j], dp[i * (mm + 1) + j + 1]);
    }
  }
  const ops = [];
  for(let k = 0; k < start; k++) ops.push({ t: ' ', line: a[k] });
  let i = 0, j = 0;
  while(i < n && j < mm){
    if(ca[i] === cb[j]){ ops.push({ t: ' ', line: ca[i] }); i++; j++; }
    else if(dp[(i + 1) * (mm + 1) + j] >= dp[i * (mm + 1) + j + 1]){ ops.push({ t: '-', line: ca[i] }); i++; }
    else { ops.push({ t: '+', line: cb[j] }); j++; }
  }
  while(i < n){ ops.push({ t: '-', line: ca[i] }); i++; }
  while(j < mm){ ops.push({ t: '+', line: cb[j] }); j++; }
  for(let k = endA; k < a.length; k++) ops.push({ t: ' ', line: a[k] });
  return ops;
}
function showCodeDiff(oldCode, newCode, label){
  const isAr = (typeof lang === 'undefined' || !lang || lang === 'ar' || lang === 'ur');
  const ops = computeLineDiff(oldCode, newCode);
  let old = document.getElementById('diffOverlay');
  if(old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'diffOverlay';
  ov.style.cssText = 'position:fixed; inset:0; z-index:900; background:rgba(0,0,0,.75); backdrop-filter:blur(3px); display:flex; align-items:center; justify-content:center; padding:16px;';
  const box = document.createElement('div');
  box.style.cssText = 'background:#12151d; border-radius:14px; max-width:920px; width:100%; max-height:88vh; display:flex; flex-direction:column; overflow:hidden;';
  const added = ops ? ops.filter(o => o.t === '+').length : 0;
  const removed = ops ? ops.filter(o => o.t === '-').length : 0;
  const head = document.createElement('div');
  head.style.cssText = 'display:flex; align-items:center; gap:10px; padding:12px 16px; font-size:13px; font-weight:700;';
  head.innerHTML = '<span>🔀 ' + (isAr ? 'الفروقات' : 'Differences') + (label ? ' — ' + label : '') + '</span>'
    + '<span style="color:#2ecc71;">+' + added + '</span><span style="color:#ff5f56;">−' + removed + '</span>'
    + '<span style="flex:1;"></span>';
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '✖';
  closeBtn.style.cssText = 'background:none; border:none; color:#fff; cursor:pointer; font-size:15px;';
  closeBtn.onclick = () => ov.remove();
  head.appendChild(closeBtn);
  box.appendChild(head);
  const body = document.createElement('div');
  body.style.cssText = 'overflow:auto; flex:1; padding:0 8px 12px; direction:ltr; font-family:monospace; font-size:12px; line-height:1.5; white-space:pre;';
  if(!ops){
    body.style.cssText += 'direction:rtl; font-family:inherit; padding:16px; white-space:normal;';
    body.textContent = isAr ? 'الكود كبير جدًا للمقارنة التفصيلية — الفروقات بالحجم: '
      + (String(newCode||'').length - String(oldCode||'').length) + ' حرف'
      : 'Code too large for a detailed diff.';
  } else {
    let shown = 0;
    let skipRun = 0;
    const flushSkip = () => {
      if(skipRun > 3){
        const gap = document.createElement('div');
        gap.style.cssText = 'color:#5a6070; padding:2px 8px;';
        gap.textContent = '··· ' + (skipRun) + ' ···';
        body.appendChild(gap);
      }
      skipRun = 0;
    };
    for(let k = 0; k < ops.length; k++){
      const o = ops[k];
      const nearChange = ops.slice(Math.max(0, k - 2), k + 3).some(x => x.t !== ' ');
      if(o.t === ' ' && !nearChange){ skipRun++; continue; }
      flushSkip();
      const row = document.createElement('div');
      row.textContent = (o.t === ' ' ? '  ' : o.t + ' ') + o.line;
      row.style.cssText = o.t === '+' ? 'background:rgba(46,204,113,.14); color:#7ee2a8;'
        : o.t === '-' ? 'background:rgba(255,95,86,.12); color:#ff9d97;' : 'color:#98a0b3;';
      body.appendChild(row);
      if(++shown > 1200){ const more = document.createElement('div'); more.textContent = '…'; body.appendChild(more); break; }
    }
    flushSkip();
    if(!added && !removed){
      body.style.cssText += 'direction:rtl; font-family:inherit; padding:16px; white-space:normal;';
      body.textContent = isAr ? 'لا توجد فروقات — الكودان متطابقان ✅' : 'No differences — identical ✅';
    }
  }
  box.appendChild(body);
  ov.appendChild(box);
  ov.onclick = (e) => { if(e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
}
/* ═══ v555 — بطاقات الخيارات داخل ردّ المساعد (معالج الكتالوج) ═══ */
function omranOptCss(){
  if(document.getElementById('omranOptCss')) return;
  const st = document.createElement('style');
  st.id = 'omranOptCss';
  st.textContent = '.omranOpts{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 2px;}'
    + '.omranOpt{padding:8px 14px;border-radius:14px;border:1px solid var(--border,rgba(255,255,255,.16));background:rgba(255,255,255,.05);color:var(--text,#eee);font:inherit;font-size:13.5px;cursor:pointer;transition:.15s;}'
    + '.omranOpt:hover{border-color:var(--accent2,#a78bfa);}' /* v-btn-no-lift */
    + '.omranOpt.on{background:var(--accent2,#a78bfa);color:#fff;border-color:transparent;}'
    + '.omranOptDone{padding:8px 18px;border-radius:14px;border:0;background:linear-gradient(135deg,var(--accent2,#a78bfa),#06b6d4);color:#fff;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;}'
    + '.omranOptDone:disabled{opacity:.45;cursor:default;}'
    /* v-rich-reply: بطاقة الأسئلة كما في ChatGPT — إطار، سؤال عريض، صفوف بدائرة، وزرّ عريض فاتح */
    + '.omranOptForm{border:1px solid var(--border,rgba(255,255,255,.16));border-radius:18px;padding:14px 16px 16px;margin:14px 0 4px;}'
    + '.omranOptQ{font-weight:700;font-size:15px;margin:2px 0 8px;}'
    + '.omranOptRow{display:flex;align-items:center;gap:12px;width:100%;padding:9px 2px;border:0;background:none;color:var(--text,#eee);font:inherit;font-size:14.5px;text-align:start;cursor:pointer;}'
    + '.omranOptDot{flex:0 0 auto;width:20px;height:20px;border-radius:50%;border:1.5px solid currentColor;opacity:.55;box-sizing:border-box;}'
    + '.omranOptRow.on .omranOptDot{opacity:1;border:6px solid currentColor;}'
    + '.omranOptSep{height:1px;background:var(--border,rgba(255,255,255,.12));margin:10px 0;}'
    + '.omranOptSend{display:block;width:100%;margin-top:14px;padding:12px;border:0;border-radius:999px;background:var(--text,#f2f2f2);color:var(--bg,#111);font:inherit;font-size:14.5px;font-weight:600;cursor:pointer;}'
    + '.omranOptSend:disabled{opacity:.4;cursor:default;}';
  document.head.appendChild(st);
}
function omranExtractOptions(txt){
    if(!txt || txt.indexOf('[[') < 0) return null;
    const blocks = [];
    const source = String(txt);
    let clean = source.replace(/\[\[(OPT|MULTI)\]\]([\s\S]*?)\[\[\/(?:OPT|MULTI)\]\]/g, function(m, kind, body){
      const items = body.split('|').map(function(x){ return x.trim(); }).filter(Boolean);
      if(items.length) blocks.push({ multi: kind === 'MULTI', items: items.slice(0, 28) });
      return '';
    });
    // Accept the occasional malformed form: [[OPT:]] [one| [[OPT:]] [two]].
    // A reply must show usable buttons rather than raw model markup.
    if(!blocks.length){
      clean = source.replace(/\[\[(OPT|MULTI):\]\]\s*\[?([\s\S]*?)\]\](?=\s*$)/g, function(m, kind, body){
        const repeat = new RegExp('\\|\\s*\\[\\[' + kind + ':\\]\\]\\s*\\[?', 'g');
        const items = body.replace(repeat, '|').split('|').map(function(x){
          return x.replace(/^\s*\[|\]\s*$/g, '').trim();
        }).filter(Boolean);
        if(items.length) blocks.push({ multi: kind === 'MULTI', items: items.slice(0, 28) });
        return '';
      });
    }
    /* v-rich-reply (لقطة ChatGPT للمالك: «أي موضوع يهمك أكثر؟» و«عن أي دولة؟» في بطاقة واحدة بزرّ «اعرض التفاصيل»): سؤالان أو
       أكثر باختيار واحد = بطاقة: كلّ سؤال (سطره المنتهي بـ؟ فوق خياراته) يدخلها، والاختيارات تُرسل معًا بزرّ واحد. سؤال واحد كما كان. */
    if(blocks.length >= 2 && blocks.every(function(b){ return !b.multi; })){
      const form = [];
      const rest = source.replace(/(?:^|\n)[ \t]*([^\n]*[؟?][*_ \t]*)\n+[ \t]*\[\[OPT\]\]([\s\S]*?)\[\[\/OPT\]\]/g, function(m, q, body){
        const items = body.split('|').map(function(x){ return x.trim(); }).filter(Boolean);
        if(items.length) form.push({ q: q.replace(/^[#>*\s-]+|\*+/g, '').trim(), items: items.slice(0, 12) });
        return '\n';
      });
      if(form.length === blocks.length) return { text: rest.replace(/\n{3,}/g, '\n\n').trim(), blocks: [{ form: form }] };
    }
    clean = clean.replace(/\n{3,}/g, '\n\n').trim();
    return blocks.length ? { text: clean, blocks: blocks } : null;
    }
function omranSendOption(val){
  const el = document.getElementById('prompt');
  if(!el || typeof sendPrompt !== 'function') return;
  el.value = val;
  try{ el.dispatchEvent(new Event('input', { bubbles: true })); }catch(e){ __swallow(e, "misc:app-04-i18n-state#opt"); }
  sendPrompt();
}
function omranRenderOptForm(host, form){
  const card = document.createElement('div');
  card.className = 'omranOptForm';
  const picked = form.map(function(){ return ''; });
  let send = null;
  form.forEach(function(g, gi){
    const q = document.createElement('div'); q.className = 'omranOptQ'; q.textContent = g.q; card.appendChild(q);
    g.items.forEach(function(label){
      const row = document.createElement('button');
      row.type = 'button'; row.className = 'omranOptRow'; row.setAttribute('role', 'radio'); row.setAttribute('aria-checked', 'false');
      const dot = document.createElement('span'); dot.className = 'omranOptDot';
      const tx = document.createElement('span'); tx.textContent = label;
      row.appendChild(dot); row.appendChild(tx);
      row.onclick = function(){
        picked[gi] = label;
        Array.prototype.forEach.call(row.parentNode.querySelectorAll('.omranOptRow[data-g="' + gi + '"]'), function(r){ r.classList.toggle('on', r === row); r.setAttribute('aria-checked', r === row ? 'true' : 'false'); });
        if(send) send.disabled = !picked.some(Boolean);
      };
      row.setAttribute('data-g', String(gi));
      card.appendChild(row);
    });
    if(gi < form.length - 1){ const hr = document.createElement('div'); hr.className = 'omranOptSep'; card.appendChild(hr); }
  });
  send = document.createElement('button');
  send.type = 'button'; send.className = 'omranOptSend'; send.disabled = true;
  send.textContent = (typeof t === 'function' && t('optFormSend') !== 'optFormSend') ? t('optFormSend') : 'Show details';
  send.onclick = function(){ const v = picked.filter(Boolean); if(v.length) omranSendOption(v.join(' — ')); };
  card.appendChild(send);
  host.appendChild(card);
}
function omranRenderOptions(host, blocks){
  omranOptCss();
  if(blocks.length === 1 && blocks[0].form){ omranRenderOptForm(host, blocks[0].form); return; } // v-rich-reply
  blocks.forEach(function(b){
    const wrap = document.createElement('div');
    wrap.className = 'omranOpts';
    const picked = [];
    let doneBtn = null;
    b.items.forEach(function(label){
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'omranOpt';
      btn.textContent = label;
      btn.onclick = function(){
        if(!b.multi){ omranSendOption(label); return; }
        const i = picked.indexOf(label);
        if(i < 0){ picked.push(label); btn.classList.add('on'); }
        else { picked.splice(i, 1); btn.classList.remove('on'); }
        if(doneBtn) doneBtn.disabled = !picked.length;
      };
      wrap.appendChild(btn);
    });
    if(b.multi){
      doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'omranOptDone';
      doneBtn.disabled = true;
      doneBtn.textContent = ((localStorage.getItem('aiapp_lang') || 'ar') === 'ar') ? 'تمّ ✅' : 'Done ✅';
      doneBtn.onclick = function(){ if(picked.length) omranSendOption(picked.join('، ')); };
      wrap.appendChild(doneBtn);
    }
    host.appendChild(wrap);
  });
}
/* v-limit-msg-i18n (تدقيق ١٨–١٩ أكتوبر): ردّ نفاد الرسائل المجّانيّة/التجربة نصّ عربيّ ثابت من الخادم (tier.js FREE_TEXT) يُحفظ
   محتوى الرسالة كما هو، فظهر عربيًّا في الإنجليزيّ وبقيّة اللغات. الترجمة عند العرض وحده: العربيّة بنصّ الخادم بأرقامه، وغيرها
   بمفتاح بلا أرقام (السقوف من الخادم وحده). أيّ ردّ آخر يُعرض كما هو. */
/* v-limit-msg-lang (طلب المالك ٢٥ نوفمبر، من لقطة: الواجهة عربيّة والمستخدم يكتب إنجليزيًّا فطلعت رسالة الحدّ عربيّة — «الاثنين»):
   اللغة تتبع ما يكتبه المستخدم فعلًا (كشف detectSpeechLang نفسه المستعمَل للصوت: السكربت أوّلًا ثمّ اللاتينيّ)، وترجع للغة
   الواجهة حين لا يتبيّن نصّ المستخدم. العربيّة تبقى بنصّ الخادم بأرقامه، وبقيّة اللغات بمفتاحها. */
function omranTierLimitLang(){
  var lc = (typeof lang === 'string' && lang) ? lang : 'ar';
  try{
    var cur = (typeof getCurrent === 'function') ? getCurrent() : null;
    var msgs = (cur && Array.isArray(cur.messages)) ? cur.messages : [];
    var txt = '';
    for(var i = msgs.length - 1; i >= 0; i--){
      var mm = msgs[i];
      if(mm && mm.role === 'user' && typeof mm.content === 'string' && mm.content.trim()){ txt = mm.content; break; }
    }
    if(txt && typeof detectSpeechLang === 'function'){
      var d = detectSpeechLang(txt);
      if(d && typeof I18N !== 'undefined' && I18N[d]) lc = d;
    }
  }catch(e){ if(typeof __swallow === 'function') __swallow(e, 'tierLimit:lang'); }
  return lc;
}
function omranTierLimitText(m){
  const tier = m && m.tier;
  if(tier !== 'free-limit' && tier !== 'guest-limit') return m ? m.content : '';
  const lc = omranTierLimitLang();
  if(lc === 'ar') return m ? m.content : ''; // العربيّة: نصّ الخادم بأرقامه (٥٠–٢٥٠)
  const key = tier === 'guest-limit' ? 'chatGuestLimitMsg' : 'chatFreeLimitMsg';
  const dict = (typeof I18N !== 'undefined') ? (I18N[lc] || I18N.en) : null;
  const s = dict && dict[key];
  return (typeof s === 'string' && s) ? s : (m ? m.content : '');
}
/* v-long-reply-off (طلب المالك ١٨ سبتمبر): الردّ الطويل يُعرض كاملًا في المحادثة بلا قصّ ولا
   أزرار — أُزيل القناع وزرّا القراءة والطيّ ولوحة القراءة التي كانت هنا (v-long-reply). */
function renderMessages(keepScroll){
  /* v-vault-restore: كلّ فتح لمحادثة يستعيد أصول صورها المتدهورة (المرفقات وapiImages التي يعدّل عليها المحرّر) من المخزن */
  try{ const __hp = getCurrent(); if(__hp) hydrateProjectImages(__hp).catch(e => __swallow(e, 'vault:open')); }catch(e){ __swallow(e, 'vault:open#sync'); }
  const __cInit = getCurrent();
  const hasMsgs = !!(__cInit && Array.isArray(__cInit.messages) && __cInit.messages.length > 0);
  document.body.classList.toggle('omranWelcome', !hasMsgs);
  const hwHero = document.getElementById('huaweiHeroWrap');
  const oHero = document.getElementById('omranHero');
  if(hasMsgs){
    if(hwHero) hwHero.style.setProperty('display', 'none', 'important');
    if(oHero) oHero.style.setProperty('display', 'none', 'important');
    const oTools = document.getElementById('sectionsToolsOverlay');
    if(oTools) oTools.classList.remove('show');
  } else {
    if(hwHero) hwHero.style.removeProperty('display');
    if(oHero) oHero.style.removeProperty('display');
  }
  // v-scroll-respect (لقطة المالك: «المحادثة ترتفع كل مرة أنزل»): أيّ إعادة رسم
  // بلا keepScroll كانت تقفز لأسفل القائمة (scrollHeight)، فإن كان المستخدم يقرأ
  // ردًّا طويلًا في الأعلى تُقذف القائمة للأسفل ويبدو المحتوى «يرتفع». الآن نلتقط
  // الموضع دائمًا ونقيس هل هو متابعٌ في الأسفل: إن كان يقرأ في الأعلى نحفظ موضعه،
  // ولا نتبع الأسفل إلّا إن كان أصلًا هناك. إرسال رسالة جديدة يمرّر للأسفل عبر
  // anchorLastUserMsgTop المستقلّ، فلا يتأثّر.
  // v-render-guard (لقطة المالك: «تطلع وتختفي وتطلع» + وميض خفيف + قفز): إعادات
  // رسم متطابقة متتالية (المزامنة الدوريّة تلحق الرسم الأوّل) كانت تمسح القائمة
  // ثمّ تعيد بناءها بلا تغيّر فعليّ — فيومض المحتوى ويقفز التمرير. نحسب بصمة
  // خفيفة لما سيُرسم (المحادثة · عدد الرسائل · مجموع أطوال النصّ · العلامات ·
  // اللغة)؛ إن طابقت آخر رسم والقائمة معروضة نتخطّى كليًّا — لا مسح، لا وميض.
  try{
    const __c0 = getCurrent();
    let __sig = 'none';
    if(__c0 && Array.isArray(__c0.messages)){
      let __len = 0;
      for(let __i = 0; __i < __c0.messages.length; __i++){
        const __m = __c0.messages[__i];
        if(!__m) continue;
        if(typeof __m.content === 'string') __len += __m.content.length;
        if(__m.code) __len += 7;
        if(__m.attachments) __len += __m.attachments.length * 3;
      }
      const __exp = Array.isArray(__c0.expandedAskAllBatches) ? __c0.expandedAskAllBatches.join(',') : '';
      __sig = __c0.id + '|' + __c0.messages.length + '|' + __len + '|' + (__c0.__showAllMsgs ? 1 : 0) + '|' + __exp;
    }
    __sig += '|' + (localStorage.getItem('aiapp_lang') || 'ar');
    if(window.__renderMsgSig === __sig && messagesEl.childElementCount > 0) return;
    window.__renderMsgSig = __sig;
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:2058'); /* guard-ok — البصمة تحسين لا شرط؛ عند أي خطأ نرسم كالمعتاد */ }
  const prevScrollTop = messagesEl.scrollTop;
  let __wasNearBottom = true;
  /* v-scroll-free: قرار الملاحقة نفسه (app-40) — محادثة أخرى تُفتح من الأسفل، وإصبع على الشاشة لا يُقفز من تحته */
  try{ __wasNearBottom = window.omranChatFollow ? window.omranChatFollow.forRender(__cInit && __cInit.id) : (messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight) < 160; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:2062'); /* guard-ok — قياس اختياري */ }
  window.__isRenderingMsgs = true;
  try{
    messagesEl.innerHTML = '';
  const cur = getCurrent();
  const chipsWrap = $('#chatQuickChipsWrap');
  if(chipsWrap && cur && cur.messages && cur.messages.length) chipsWrap.style.display = 'none';
  if(!cur) return;
  let compareGroup = null;
  cur.expandedAskAllBatches = cur.expandedAskAllBatches || [];
  // ⚡ v320: نافذة عرض — نرسم آخر 30 رسالة فقط؛ الأقدم تظهر بزر عند الطلب.
  const __MSGWIN = __IMG_WINDOW; /* v-mem-guard: النافذة نفسها التي تُستعاد صورها */
  const __winStart = cur.__showAllMsgs ? 0 : Math.max(0, cur.messages.length - __MSGWIN);
  if(__winStart > 0){
    const __OLDT = { ar:'عرض الرسائل الأقدم', en:'Show older messages', fr:'Afficher les messages plus anciens', hi:'पुराने संदेश दिखाएँ', ur:'پرانے پیغامات دکھائیں', bn:'পুরনো বার্তা দেখান', ne:'पुराना सन्देशहरू देखाउनुहोस्', id:'Tampilkan pesan lama', fil:'Ipakita ang mga lumang mensahe', tr:'Eski mesajları göster', zh:'显示较早的消息', ru:'Показать старые сообщения', es:'Mostrar mensajes anteriores', ml:'പഴയ സന്ദേശങ്ങൾ കാണിക്കുക' };
    const __uiL = localStorage.getItem('aiapp_lang') || 'ar';
    const olderBtn = document.createElement('button');
    olderBtn.type = 'button';
    olderBtn.textContent = '⬆ ' + (__OLDT[__uiL] || __OLDT.en) + ' (' + __winStart + ')';
    olderBtn.style.cssText = 'display:block; margin:8px auto 14px; padding:7px 16px; border-radius:20px; border:1px solid var(--border,rgba(255,255,255,.15)); background:transparent; color:var(--accent2,#a78bfa); font-size:12.5px; cursor:pointer;';
    olderBtn.onclick = () => { cur.__showAllMsgs = true; renderMessages(false); };
    messagesEl.appendChild(olderBtn);
  }
  cur.messages.forEach((m, mIdx) => {
    if(mIdx < __winStart) return;
    // v463: فقط الردود المعلّمة askAllReply تدخل compare-row — الردود العادية تُعرض طبيعي
    const isAskAllReply = !!(m.askAllReply && m.providerLabel) && !m.isMergeHeader;
    if(m.askAllReply && !m.isMergeHeader && m.batchId && !cur.expandedAskAllBatches.includes(m.batchId) && cur.messages.some(x => x !== m && (x.isMergeHeader || x.isAskAllPrep) && x.batchId === m.batchId)){
      return; // individual per-provider replies stay hidden until the user expands them
    }
    let rowWrap = null;
    if(isAskAllReply){
      rowWrap = document.createElement('div');
      rowWrap.style.cssText = 'display:flex; align-items:flex-start; gap:6px; max-width:100%;';
    }
    const div = document.createElement('div');
    const _isLastUser = m.role === 'user' && mIdx === cur.messages.length - 1 && window.__userAnimUntil > Date.now();
    div.className = 'msg ' + (m.role === 'user' ? 'user' : 'assistant') + (_isLastUser ? ' msg-anim' : '');
    if(isAskAllReply) div.style.flex = '1 1 auto';
    let copyMsgBtn = null;
    let pColor = null;
    if(m.providerLabel){
      const label = document.createElement('div');
      pColor = getProviderColors()[m.providerLabel] || null;
      // v311: اسم المزود يظهر كامل داخل الشاشة بدون قص (سفاري الآيفون).
      label.style.cssText = 'font-size:11px; font-weight:700; color:' + (pColor || 'var(--accent2)') + '; margin-bottom:4px; display:block; unicode-bidi:isolate; max-width:100%; overflow-wrap:anywhere; white-space:normal;';
      /* v-prov-status-i18n: الاسم المحفوظ كان بلغة وقت التوليد — يُعاد حلّه بلغة
         الواجهة الحالية من providerKey عند العرض. */
      let __plbl = m.providerLabel;
      try{
        if(m.providerKey && typeof functionalLabel === 'function'){
          __plbl = (/^🔄\s*/.test(__plbl || '') ? '🔄 ' : '') + functionalLabel(m.providerKey);
        }
      }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:2115'); /* الاسم المحفوظ احتياط */ }
      /* v-owner-model-badge (سؤال المالك ١٩ سبتمبر «كيف أعرف الموديل اللي عندي؟»): للمالك وحده يظهر
         فوق كلّ ردّ اسم المزوّد الحقيقيّ + ما أعلنه الخادم (الموديل الذي خدم الطلب · كاش · جديد · خرج).
         كان الحدث يُلتقط ولا يُعرض في أيّ مكان. بقيّة المستخدمين: كما كان (v464 — «اسأل الكل» فقط). */
      const __ownerBadge = (typeof omranOwnerUi === 'function' && omranOwnerUi());
      if(__ownerBadge && m.model) __plbl = (__plbl ? __plbl + ' · ' : '') + m.model;
      /* v-agent-badge-star (طلب المالك: احذف إيموجي 🤖 وحطّ مكانه وميض نجمة ذهبية — شرارة
         تفكير الوكيل نفسها): شارة الوكيل وحدها ترسم شرارة ✦ متحرّكة قبل النصّ بدل إيموجي ثابت. */
      if(m.agentBadge){
        const spark = document.createElement('span');
        spark.className = 'agent-badge-spark';
        spark.setAttribute('aria-hidden', 'true');
        spark.textContent = '✦';
        label.appendChild(spark);
        label.appendChild(document.createTextNode(__plbl));
      } else {
        label.textContent = __plbl;
      }
      // v-badge-white (طلب المالك): شارة الموديل فوق الردّ بالأبيض (كالكتابة والأرقام)،
      // لا بلون المزوّد — يبقى لون المزوّد لتمييز «اسأل الكل» فقط.
      if(__ownerBadge && !isAskAllReply){ label.style.color = 'var(--text)'; }
      /* v-owner-solo (المالك ٨ أكتوبر على لقطة «claude-haiku… · كاش ٠ · جديد 34.5k · خرج 34 ⚡»: «أريد المحادثة فقط، أيّ شي زائد ما أريده»):
         شارة الموديل والتوكنات لا تظهر فوق ردود المحادثة — تبقى لشارة الوكيل (شرارته ✦) و«اسأل الكل». */
      /* v-name-below (المالك ١١ أكتوبر على ثلاث لقطات «Mistral · mistralai/…» و«DeepSeek · deepseek/…» و«OpenRouter · x-ai/grok-4.6»:
         «ليش يطلع الاسم فوق المزوّدين كلّهم… كلّ واحد واسمه تحت بس، هذا يكفي»): سطر v-owner-identity فوق ردّ المحادثة رُفع —
         الشريحة تحت الصندوق تقول من يردّ (v-chip-truth). يبقى فوق ردّ الوكيل (شرارته ✦) و«اسأل الكل» وحدهما. */
      if(isAskAllReply || (__ownerBadge && __plbl && m.agentBadge)) div.appendChild(label); // v464: اسم المزود يظهر في «اسأل الكل» فقط (أمر عمران: «أخفِ»)
    }
    /* v-tiers (قرار المالك ١٢ سبتمبر): شارة صغيرة فوق الردّ المجاني، وزرّ اشتراك/تسجيل
       عند نفاد الحصة. بلا اسم أي مزوّد. المشترك لا يرى شيئًا. */
    if(m.role !== 'user' && (m.tier === 'free' || m.tier === 'free-limit' || m.tier === 'guest' || m.tier === 'guest-limit')){
      try{
        /* v-limit-msg-i18n: العنوان والزرّ بمفاتيح الـ١٤ لغة (كانا ثنائيّة ar/en: الأردو تأخذ العربيّ والعشر الإنجليزيّ) */
        const __isGuestT = (m.tier === 'guest' || m.tier === 'guest-limit');
        const tb = document.createElement('div');
        tb.className = 'tier-badge';
        tb.style.cssText = 'display:flex; flex-wrap:wrap; align-items:center; gap:6px; font-size:11px; color:var(--muted); margin-bottom:4px;';
        const tl = document.createElement('span');
        tl.textContent = t((m.tier === 'guest-limit') ? 'tierGuestLimitTitle' : (m.tier === 'free-limit') ? 'tierFreeLimitTitle' : 'tierFreeReply');
        tb.appendChild(tl);
        const ta = document.createElement('button');
        ta.type = 'button';
        ta.style.cssText = 'padding:2px 10px; border-radius:12px; border:1px solid var(--border,rgba(255,255,255,.16)); background:transparent; color:var(--accent2,#d4af37); font:inherit; font-size:11px; cursor:pointer;';
        if(__isGuestT){
          ta.textContent = t('tierSignupBtn');
          ta.onclick = function(e){
            e.stopPropagation();
            try{
              const __tog = document.getElementById('btnAuthToggle');
              const __ov = document.getElementById('authOverlay');
              if(__tog) __tog.click(); else if(__ov) __ov.style.display = 'flex';
            }catch(_e){ __swallow(_e, 'ui:tier-auth'); }
          };
        } else {
          ta.textContent = t('tierUpgradeBtn');
          ta.onclick = function(e){ e.stopPropagation(); try{ if(typeof openCheckout === 'function') openCheckout('pro'); }catch(_e){ __swallow(_e, 'ui:tier-checkout'); } };
        }
        tb.appendChild(ta);
        div.appendChild(tb);
      }catch(e){ __swallow(e, 'ui:tier-badge'); }
    }
    const textDiv = document.createElement('div');
    textDiv.className = 'msg-text';
    if(pColor) textDiv.style.setProperty('--msg-accent', pColor);
    if(m._uid) textDiv.dataset.askuid = m._uid;
    if(m._loading && !m.content){
      const dots = document.createElement('span');
      dots.className = 'ask-all-typing-dots';
      dots.textContent = '⏳';
      textDiv.appendChild(dots);
    }
    // 🎨 رمز الصورة (__IMG_n__) عقدٌ بين النموذج والعميل لبناء المواقع — لا نصّ
    // يُقرأ. كان يُطبع خامًّا في الدردشة؛ الآن يصير صورةً ويُنزع من الكلام.
    let __mc = (m.role !== 'user') ? omranTierLimitText(m) : m.content, __genShown = null; /* v-limit-msg-i18n: ردّ الحدّ بلغة الواجهة */ if(m.role !== 'user' && typeof __mc === 'string' && __mc.indexOf('[[SONG:') !== -1) __mc = __mc.replace(/(?:(?:^|\s)[>*_`-]+[ \t]*|[ \t\n]+)?\[\[SONG:[^\]\n]*(?:\]\][*_`.]*|$)/gi, '').trimEnd(); /* v-song-world: علامة البطاقة (app-50) */
    // 🎬 v522: __ACTION_VIDEO: — رمز يُطلقه الذكاء الاصطناعي ليفتح صانع الفيديو تلقائياً
    if(m.role !== 'user' && typeof __mc === 'string' && __mc.indexOf('__ACTION_VIDEO:') !== -1){
      const __vidMatch = __mc.match(/__ACTION_VIDEO:\s*([^\n]+)/);
      if(__vidMatch){
        const __vidPrompt = (__vidMatch[1] || '').trim();
        __mc = __mc.replace(/__ACTION_VIDEO:\s*[^\n]*/g, '').replace(/\n{3,}/g, '\n\n').trim();
        if(__vidPrompt && mIdx === cur.messages.length - 1){
          setTimeout(function(){
            try{ if(typeof window.omranOpenVideoMaker === 'function'){ window.omranOpenVideoMaker(__vidPrompt); if(typeof window.omranToolInChat === 'function') window.omranToolInChat('btnVideoMaker'); /* v-tool-dock: في بطاقة داخل المحادثة */ } }catch(e){ try{ __swallow(e,'chat:video-open'); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-04-i18n-state:2197'); /* guard-ok */ } }
          }, 800);
        }
      }
    }
    if(m.role !== 'user' && typeof __mc === 'string' && __mc.indexOf('__IMG_') !== -1){
      __genShown = [];
      __mc = __mc.replace(/!?\[[^\]]*\]\(\s*(__IMG_\d+__)\s*\)|`?(__IMG_\d+__)`?/g, (whole, a, b) => {
        const tok = a || b;
        // v735 — احتفظ بالصورة داخل الرسالة نفسها حتى بعد إعادة تعيين __genImages
        m._imgCache = m._imgCache || {};
        const url = m._imgCache[tok] || (((window.__genImagesByChat || {})[cur && cur.id]) || window.__genImages || {})[tok]; // v-img-run-bind: صور محادثتها لا آخر طلب في أيّ محادثة
        if(url) m._imgCache[tok] = url;
        if(!url) return '';
        if(__genShown.indexOf(url) === -1) __genShown.push(url);
        return '';
      }).replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      if(!__mc && !__genShown.length) __mc = m.content;
    }
    // روابط خرائط Google لا تُعرض في المحادثة: الأماكن تظهر بأسمائها فقط.
    // يزيل ذلك أيضًا روابط محفوظة في ردود قديمة.
    // v-loc-not-build: إلّا لمن طلب الموقع نفسه (الرابط جوابه)، ولا يُمحى الردّ كلّه أبدًا — كان يصير فقاعة فارغة.
    if(m.role !== 'user' && typeof __mc === 'string'){
      let __prevU = '';
      for(let __k = mIdx - 1; __k >= 0; __k--){ const __u = cur.messages[__k]; if(__u && __u.role === 'user'){ __prevU = String(__u.apiText !== undefined ? __u.apiText : (__u.content || '')); break; } }
      __mc = omranMapFilter(__mc, __prevU);
    }
    let msgWordEls = null;
    if(m.role !== 'user' && __mc){
      const __oOpt = omranExtractOptions(__mc);
      msgWordEls = buildSpokenWordSpans(textDiv, __oOpt ? __oOpt.text : __mc);
      if(__oOpt && mIdx === cur.messages.length - 1) omranRenderOptions(textDiv, __oOpt.blocks);
      // v-cc-fold: ردّ Claude Code — أدواته وأكواده الطويلة مطويّة بترتيبها داخل الردّ
      if(m._cc && window.omranCC && typeof window.omranCC.decorate === 'function'){
        try{ const __ccw = window.omranCC.decorate(textDiv, m); if(__ccw) msgWordEls = __ccw; }catch(e){ __swallow(e, 'cc:fold'); }
      } else if(window.omranCC && typeof window.omranCC.foldCode === 'function'){
        /* v-read-fold: كود الصفحة الطويل مطويّ لكلّ المزوّدين كتطبيق Claude — لا وضع Claude Code وحده */
        try{ window.omranCC.foldCode(textDiv); }catch(e){ __swallow(e, 'cc:fold-all'); }
        /* v-read-fold-in-reply: أدوات المزود سطر مطوي داخل الرد (🔧 استخدم N أدوات) — لا تُدفن في صندوق «عمل لمدّة» */
        try{
          if(Array.isArray(m._agParts) && typeof window.omranCC.toolsEl === 'function' && typeof window.omranCC.toolsFromParts === 'function'){
            const __ccItems = window.omranCC.toolsFromParts(m._agParts);
            if(__ccItems.length) textDiv.insertBefore(window.omranCC.toolsEl(__ccItems), textDiv.firstChild);
          }
        }catch(e){ __swallow(e, 'cc:tools-all'); }
      }
    } else {
      textDiv.textContent = __mc;
    }
    if(__genShown && __genShown.length){
      const genStrip = document.createElement('div');
      genStrip.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:6px 0';
      div.appendChild(genStrip); // v-share-visible: قبل أدوات الصورة — فيجد وسمُها (‎.oImgMsg‎) فقاعتَه فورًا، لا بعد تمرير الرسم للأسفل
      __genShown.slice(0, 4).forEach((url) => {
        const gimg = document.createElement('img');
        gimg.src = url; gimg.alt = ''; gimg.loading = 'lazy';
        gimg.style.cssText = 'max-width:min(100%,320px);border-radius:12px';
        gimg.onerror = () => { gimg.remove(); };
        /* v-share-visible (فحص المتصفّح ٧ نوفمبر): صورة أداة التوليد ارتفاعها صفر حتّى يُفكّ ترميزها، والتمرير للأسفل يسبقها — فيبقى
           آخر الردّ (الشرح وزرّ «مشاركة») تحت صندوق الكتابة. عند تحميلها تلحق الأسفل إن كان القارئ ملاحِقًا ولم يصعد منذ كان في الأسفل
           (followGrowth في app-40): بحث Ctrl+F وscrollIntoView يصعدان بلا عجلة ولا إصبع فيبقى follow() صحيحًا — وحدود الارتفاع
           (الصورة، الشريط، الرسالة) فشلت كلّها في فحص ما. وصورة مخزّنة (إعادة رسم، فتح المحادثة ثانيةً) مقاسة لحظة إدراجها ويُطلق
           load مع ذلك بلا نموّ — فلا مستمع لها، وإلّا شدّت قارئًا أبقته إعادة الرسم مكانه. */
        if(!(gimg.complete && gimg.naturalHeight)) gimg.addEventListener('load', () => { try{ if(gimg.isConnected && window.omranChatFollow && window.omranChatFollow.followGrowth()) smartScrollBottom(true); }catch(e){ __swallow(e, 'gen:follow'); } });
        if(window.__omranImgTools){ const gb = document.createElement('div'); gb.style.cssText = 'position:relative;display:inline-block;max-width:100%'; gb.appendChild(gimg); genStrip.appendChild(gb); window.__omranImgTools(gb, url); }
        else genStrip.appendChild(gimg);
      });
    }
    // 🖼️ Feature ② — image strip ABOVE the reply text: up to 4 live images
    // returned by the search backend, ChatGPT-style horizontal scroller.
    // 🖼️ v610 — أُعيد فتحه بأمر عمران: شريط الصور فوق الردّ مثل ChatGPT.
    // الصور تأتي من مزوّد البحث نفسه (Tavily، ومعه احتياطيّ Google CSE بـsafe=active).
    const SEARCH_IMG_ON = true;
    if(SEARCH_IMG_ON && m.role !== 'user' && Array.isArray(m.searchImages) && m.searchImages.length){
      const imgStrip = document.createElement('div');
      imgStrip.className = 'msgSearchImgStrip';
      m.searchImages.slice(0, 4).forEach(url => {
        const img = document.createElement('img');
        img.src = url;
        img.loading = 'lazy';
        img.alt = '';
        img.onerror = () => { img.remove(); };
        imgStrip.appendChild(img);
      });
      div.appendChild(imgStrip);
    }
    // v-agent-log: ردّ الوكيل بسجلّ خطواته (كلامه، «$ خطوة»، «فكّر N ثانية»، «استكشف N ملفّات») — السجلّ قبل نصّ الردّ
    if(m.role !== 'user' && Array.isArray(m._agParts) && m._agParts.length && window.omranAgentLog){
      try{ div.appendChild(window.omranAgentLog.render(m._agParts)); }catch(e){ __swallow(e, 'agent:log'); }
    }
    if (m.cards && typeof window.omranRenderCards === 'function') { try{ div.appendChild(window.omranRenderCards(m.cards)); }catch(e){ __swallow(e, 'ui:cards'); } } else if(m.cards) window.__omCardsMissed = 1; /* v-song-phone-keep: رُسمت من المرآة قبل app-37 فضاعت البطاقة */ /* v-cards: الرقائق والبطاقات فوق نصّ الردّ (كما شريط صور البحث) — المواقع بزرّ المصادر تحته */
    div.appendChild(textDiv);
    // v-read-panel: `مسار:سطر` في ردّ قرأ ملفّات GitHub يصير رقمًا يفتح السطر في لوحة «الكود المقروء»
    if(m.role !== 'user' && Array.isArray(m._agParts) && window.omranReadPanel){
      try{ window.omranReadPanel.linkify(textDiv, m._agParts); }catch(e){ __swallow(e, 'read:cite'); }
    }
    // AppGallery: وسم صريح للمحتوى المولّد بالذكاء الاصطناعي على كل ردّ مساعد.
    /* v-chat-sys-msg (تدقيق ١٨–١٩ أكتوبر): لا على رسائل يكتبها التطبيق نفسه (_sys: الإيقاف والانقطاع وحدّ الباقة، و_diag، وردّ بوّابة الحدّ) */
    if(m.role !== 'user' && __mc && !m._sys && !m._diag && m.tier !== 'free-limit' && m.tier !== 'guest-limit'){
      const aiTag = document.createElement('div');
      aiTag.className = 'aiGenTag';
      aiTag.textContent = t('aiGenTag');  /* v656 — كان ar/en فقط */
      /* v-tidy-bubble (أمر عمران «خلّه لكن أخفى وأصغر»): يبقى للالتزام بمتجر AppGallery
         لكن أدقّ وأخفت فلا يلفت النظر.
         v-theme-contrast (أمره ٢١ أكتوبر: «تباين الكلام مع الخلفية ما يقل عن 4.5:1»): الخفوت برماديّ الفقاعة (--muted، ≥ ٤٫٥ في
         كلّ ثيم ووضع) لا بشفافيّة ٠٫٢٨ (كانت ١٫٧:١ — لا يُقرأ). الحجم الصغير كما هو. */
      aiTag.style.cssText = 'font-size:8px;color:var(--muted);margin-top:3px;user-select:none;';
      div.appendChild(aiTag);
    }
    if(m.role !== 'user' && m._stopped && !m._stopEmpty /* v-chat-sys-msg: رسالة الإيقاف نفسها لا تُكرَّر تحتها */ && !document.documentElement.classList.contains('mobile-ui')){
      const stoppedNote = document.createElement('div');
      stoppedNote.className = 'msgStoppedNote';
      stoppedNote.textContent = t('msgStopped');  /* v656 — كان ar/en فقط */
      div.appendChild(stoppedNote);
    }
    // 📚 اجمع الروابط المضمّنة في نص الرد + روابط المصادر في قائمة واحدة
    {
      // الروابط الخارجية الظاهرة في النصّ — تبقى روابط، وتُستثنى من بطاقة المصادر
      const __inlineLinks = [];
      if(m.role !== 'user' && !m._loading){
        textDiv.querySelectorAll('a[href^="http"]').forEach(a => {
          const url = a.href || '';
          const title = a.textContent.trim() || url;
          if(url && !__inlineLinks.some(l => l.url === url)){
            __inlineLinks.push({ url, title });
          }
        });
      }
      // ادمج الروابط: المصادر أولاً ثم الروابط المضمّنة (بلا تكرار)
       const __isMapUrl = (url) => /https?:\/\/(?:www\.)?(?:maps\.google\.[^\s)]+|google\.[^/\s)]+\/maps(?:[/?][^\s)]*)?)[^\s)]*/i.test(String(url || ''));
       const __srcBase = Array.isArray(m.sources) ? m.sources.filter(s => s && s.url && !__isMapUrl(s.url)) : [];
      /* v-inline-links-stay (المالك ٢٣ سبتمبر: «يقول ادخل الرابط… يعطيني مرّة أو مرّتين صح والباقي يخربط»):
         كان الرابط يبقى قابلًا للضغط في ردّ فيه رابط واحد فقط؛ رابطان فأكثر = كلّها تتحوّل نصًّا عاديًّا
         (msgInlineRef) وتختفي في زرّ «المصادر» المطويّ. الآن الرابط في النصّ يبقى رابطًا ذهبيًّا يُفتح دائمًا،
         وبطاقة «المصادر» لا تحمل إلّا مصادر البحث التي ليست ظاهرة في النصّ أصلًا. */
      const __normU = (u) => String(u || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '').toLowerCase();
      const validSrcs = __srcBase.filter(s => !__inlineLinks.some(l => __normU(l.url) === __normU(s.url))).slice(0, 15);
      const __skipCard = false;

      if(validSrcs.length && !__skipCard){
        // زر «المصادر» المدمج — يجمع كل الروابط في مكان واحد
        const btn = document.createElement('button');
        btn.className = 'msgSrcBtn';
        btn.type = 'button';
        // معاينة أيقونات (أول 3)
        const favStack = document.createElement('span');
        favStack.className = 'msgSrcFavs';
        validSrcs.slice(0, 3).forEach(s => {
          let host = ''; try{ host = new URL(s.url).hostname.replace(/^www\./, ''); }catch(_){ return; }
          const img = document.createElement('img');
          img.src = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(host) + '&sz=32';
          img.alt = ''; img.loading = 'lazy'; img.onerror = () => img.remove();
          favStack.appendChild(img);
        });
        btn.appendChild(favStack);
        const lbl = document.createElement('span');
        lbl.className = 'msgSrcLabel';
        lbl.textContent = (lang === 'ar' ? 'المصادر' : 'Sources');
        btn.appendChild(lbl);
        const cnt = document.createElement('span');
        cnt.className = 'msgSrcCount';
        cnt.textContent = validSrcs.length;
        btn.appendChild(cnt);

        // قائمة منسدلة بكل الروابط
        const drop = document.createElement('div');
        drop.className = 'msgSrcDrop';
        drop.hidden = true;
        validSrcs.forEach(s => {
          let host = ''; try{ host = new URL(s.url).hostname.replace(/^www\./, ''); }catch(_){ return; }
          const row = document.createElement('a');
          row.className = 'msgSrcItem';
          row.href = s.url; row.target = '_blank'; row.rel = 'noopener noreferrer';
          const fav = document.createElement('img');
          fav.src = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(host) + '&sz=32';
          fav.alt = ''; fav.onerror = () => fav.remove();
          const info = document.createElement('span');
          info.className = 'msgSrcItemInfo';
          const title = document.createElement('span');
          title.className = 'msgSrcItemTitle';
          title.textContent = (s.title && /^(إنستغرام|تيك توك|إكس|يوتيوب|فيسبوك|سناب شات) · /.test(s.title)) ? s.title : (s.title || host);
          info.appendChild(title);
          // v-src-dedupe (أمر عمران أ): لا تكرّر النطاق لو هو نفسه العنوان (رابط بلا عنوان).
          if(title.textContent.trim().toLowerCase() !== host.toLowerCase()){
            const domain = document.createElement('span');
            domain.className = 'msgSrcItemDomain';
            domain.textContent = host;
            info.appendChild(domain);
          }
          row.appendChild(fav); row.appendChild(info);
          drop.appendChild(row);
        });

        btn.onclick = (e) => {
          e.stopPropagation();
          const open = !drop.hidden;
          drop.hidden = open;
          btn.classList.toggle('msgSrcBtnOpen', !open);
          /* v-src-unclip: content-visibility (v-tap-fast) تقصّ ما يتدلى خارج
             حدود الرسالة — القائمة كانت تفتح مقصوصة غير مرئية. نرفع القصّ
             عن هذه الرسالة ما دامت القائمة مفتوحة. */
          const msgEl = btn.closest('.msg');
          if(msgEl) msgEl.style.contentVisibility = open ? '' : 'visible';
          if(!open){
            const close = (ev) => { if(!drop.contains(ev.target) && ev.target !== btn){ drop.hidden = true; btn.classList.remove('msgSrcBtnOpen'); if(msgEl) msgEl.style.contentVisibility = ''; document.removeEventListener('click', close); } };
            setTimeout(() => document.addEventListener('click', close), 10);
          }
        };

        const wrap = document.createElement('div');
        wrap.className = 'msgSrcWrap';
        wrap.appendChild(btn);
        wrap.appendChild(drop);
        div.appendChild(wrap);
      }
    }
    if(m.attachments && m.attachments.length){
      const wrap = document.createElement('div');
      wrap.className = 'msg-attachments';
      m.attachments.forEach(a => {
        if(a.isVideo && a.url){
          const vid = document.createElement('video');
          vid.src = a.url;
          vid.controls = true;
          vid.playsInline = true;
          vid.style.maxWidth = 'min(320px, 100%)';
          vid.style.borderRadius = '10px';
          wrap.appendChild(vid);
          const dl = document.createElement('a');
          dl.href = a.url;
          dl.download = a.name || 'video.mp4';
          dl.target = '_blank';
          dl.className = 'file-chip';
          dl.textContent = '⬇️ ' + (lang === 'ar' ? 'تنزيل الفيديو' : 'Download video');
          dl.style.textDecoration = 'none';
          dl.style.alignSelf = 'center';
          wrap.appendChild(dl);
          /* v-chat-ad-video: نسخة الإعلان الكاملة (كتابة + صوت) رابط blob يموت بإعادة التحميل — يرجع العرض والتنزيل للفيديو الأصليّ */
          if(a.rawUrl && /^blob:/.test(a.url)) vid.onerror = () => { if(vid.src !== a.rawUrl){ vid.src = a.rawUrl; dl.href = a.rawUrl; } };
          /* v-share-next (المالك ٧ نوفمبر: «فقط تحميل في التطبيق كامل»): «مشاركة» بجانب «تنزيل الفيديو» — النافذة الموحّدة (app-45) */
          if(typeof window.omranAddShareNextTo === 'function'){ try{ window.omranAddShareNextTo(dl, { kind: 'video', className: 'file-chip', mirrorColor: true, style: 'text-decoration:none;align-self:center;cursor:pointer;font-family:inherit;' }); }catch(e){ __swallow(e, 'ui:video-share-next'); } }
        } else if(a.isImage && a.purged && !a.vaultId){
          const chip = document.createElement('div');
          chip.className = 'file-chip';
          chip.textContent = '🗑️ ' + t('imagePurgedNote');
          wrap.appendChild(chip);
        } else if(a.isImage){
          const img = document.createElement('img');
          img.decoding = 'async';
          let __ibox = null;
          /* v-img-view: تُرسم نسخة العرض (1280px) لا الأصل. صورة جديدة لم تُخزَّن بعد تظهر بأصلها فورًا ثمّ تُستبدل بنسختها؛
             المخزونة بلا نسخة في الذاكرة تنتظر نسختها (من المخزن، أو تُصنع مرّة من الأصل). كلّ تعيين في مهمّته (v-mem-guard3:
             الدفعة الواحدة جمّدت الإقلاع ١٫٥ث)، والمنفصلة عن الصفحة تُتخطّى، والمخفيّة بعد خطأ src فارغ تعود ظاهرة. */
          const __showSrc = (u) => { if(typeof u === 'string' && u) setTimeout(() => { if(!img.isConnected || img.getAttribute('src') === u) return; img.style.display = ''; img.src = u; }, 0); };
          /* v-chip-thumb: رقاقة مرفق المستخدم ٦٠px (object-fit:cover يفكّ الأصل كاملًا) تُرسم بمصغّرتها المحفوظة (400px) إن وُجدت */
          const __chipThumb = (m.role === 'user' || a._fromMemory) && typeof a.serverThumb === 'string' && a.serverThumb.slice(0, 11) === 'data:image/' ? a.serverThumb : '';
          if(__chipThumb) img.src = __chipThumb;
          else if(a.viewUrl) img.src = a.viewUrl;
          else if(__isBigDataImg(a.dataUrl) || __vaultDegraded(a)){
            if(__isBigDataImg(a.dataUrl) && (!a.vaultId || a.vaultPending)) img.src = a.dataUrl;
            __imgView(a).then(u => __showSrc(u || (String(a.dataUrl || '').slice(0, 11) === 'data:image/' ? a.dataUrl : ''))).catch(e => __swallow(e, 'img:view')); /* v-view-blank: بلا نسخة = الأصل، لا صورة بلا src · v-gen-thumb: والجهاز الثاني بلا أصل ولا نسخة عرض يرسم مصغّرة المزامنة */
          } else img.src = a.dataUrl === '[media]' ? '' : (a.dataUrl || '');
          /* v-image-vault/v-mem-guard2: أدوات المشاركة والحفظ تحتاج الأصل — يُقرأ من المخزن (قراءة مشتركة) وتُلحق حين يصل */
          if(__vaultDegraded(a) && !window.__usingSlimProjects){ __vaultRead(a).then(d => { if(__isBigDataImg(d)) setTimeout(() => { if(img.isConnected && __ibox && window.__omranImgTools) window.__omranImgTools(__ibox, d, a); }, 0); }).catch(e => __swallow(e, 'vault:render')); }
          img.title = a.name;
          img.style.cursor = 'pointer';
          // v531: صور المساعد مولَّدة ⇒ تُعرض كبيرة. مرفقات المستخدم تبقى رقاقات صغيرة.
          /* v-chat-wait (تدقيق ١٨–١٩ أكتوبر): الصورة الجديدة ارتفاعها صفر حتّى يُفكّ ترميزها، فتكبر بعد التمرير وتنقصّ تحت صندوق
             الكتابة — عند تحميلها تلحق الأسفل إن كان القارئ ملاحِقًا (omranChatFollow)، ولا تشدّ من صعد بنفسه. */
          if(m.role !== 'user' && !a._fromMemory){ img.classList.add('genImg'); img.addEventListener('load', () => { try{ if(img.isConnected && window.omranChatFollow && window.omranChatFollow.follow()) smartScrollBottom(true); }catch(e){ __swallow(e, 'img:follow'); } }); }
          img.onclick = () => {
            previewFrame.style.display = 'block';
            $('#pyConsole').style.display = 'none';
            emptyState.style.display = 'none';
            previewFrame._imageView = true;
            previewFrame._imagePid = state.currentId; // v-panel-x: الصورة تخصّ هذه المحادثة وتُطوى عند الانتقال لغيرها
            previewFrame._lastSrc = null;
            previewFrame.srcdoc = '<html><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh;"><img src="' + ((a.dataUrl && a.dataUrl !== '[media]') ? a.dataUrl : (a.viewUrl || '')) + '" style="max-width:100%;max-height:100vh;object-fit:contain;"></body></html>';
            switchWorkTab('preview');
            closeDrawers();
            if(localStorage.getItem('previewEnabled') !== 'off'){
              workareaEl.classList.add('open');
              backdropEl.classList.add('show');
            }
          };
          if(m.role !== 'user' && !a._fromMemory && window.__omranImgTools){
            const ibox = document.createElement('div');
            ibox.style.cssText = 'position:relative;display:block;min-width:0;width:fit-content;max-width:min(460px,100%)';
            __ibox = ibox; ibox.appendChild(img); window.__omranImgTools(ibox, a.dataUrl, a); wrap.appendChild(ibox); // v-img-upscale: المرفق كي تُحفظ النسخة المرقّاة
          } else wrap.appendChild(img);
        } else {
          const chip = document.createElement('div');
          chip.className = 'file-chip';
          /* v-gold-badge: نفس بطاقة صندوق الكتابة داخل الرسالة المرسلة.
             الدالة معرّفة في app-09-attach.js الذي يُحمّل بعد هذا الملفّ،
             لذا نفحص وجودها وقت العرض لا وقت التحليل. */
          const __lim = window.OMRAN_PASTE_ATTACH_CHARS || 1000;
          const __big = !!(a.text && a.text.length >= __lim);
          if(__big && typeof window.omranGoldBadgeFill === 'function'){
            window.omranGoldBadgeFill(chip, a);
          } else {
            chip.textContent = a.isVideoWatch || a.isAudioClip ? (a.isAudioClip ? '🎵 ' : '🎬 ') + (a.label || a.name) : '📄 ' + a.name; // v-video-watch
          }
          if(a.text){
            chip.style.cursor = 'pointer';
            chip.title = a.name;
            /* v-code-viewer: المرفق النصّي يُفتح في تبويب «الكود» بترقيم وتلوين.
               المسار القديم (المعاينة الخام) يبقى احتياطًا إن غاب العارض. */
            const __showAttach = (txt) => {
              if(typeof window.omranOpenTextInCodePanel === 'function'){
                window.omranOpenTextInCodePanel(txt, a.name);
                return;
              }
              previewFrame.style.display = 'block';
              $('#pyConsole').style.display = 'none';
              emptyState.style.display = 'none';
              const esc = (txt || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
              previewFrame.srcdoc = '<html><body style="margin:0;background:#111;color:#eee;font-family:monospace;white-space:pre-wrap;word-break:break-word;padding:16px;">' + esc + '</body></html>';
              switchWorkTab('preview');
              closeDrawers();
              if(localStorage.getItem('previewEnabled') !== 'off'){
                workareaEl.classList.add('open');
                backdropEl.classList.add('show');
              }
            };
            chip.onclick = () => {
              /* v-attach-viewfull (المالك «الملفّ غير كامل في العارض»): المعاينة المحفوظة
                 مختصرة (٦٠٠٠ حرف) لتخفيف الحالة؛ النصّ الكامل في IndexedDB — نستعيده عند الفتح. */
              if(a.textFullId && typeof idbGet === 'function'){
                idbGet(a.textFullId)
                  .then(full => __showAttach(typeof full === 'string' && full.length ? full : a.text))
                  .catch(() => __showAttach(a.text));
                return;
              }
              __showAttach(a.text);
            };
          }
          wrap.appendChild(chip);
        }
      });
      /* v-img-first (المالك ٢٣ سبتمبر «الردود آخر الصورة لا أوّل الصور»): صور المساعد المرفقة (تعديل، بحث صور، البانيات)
         كانت تُلحق تحت النصّ، والمرسومة داخل الردّ فوقه — فيتقلّب الترتيب. الآن الصورة أوّلًا ثمّ الردّ دائمًا. */
      if(m.role !== 'user' && textDiv.parentNode === div && m.attachments.some(a => a && (a.isImage || a.isVideo))) div.insertBefore(wrap, textDiv);
      else div.appendChild(wrap);
    }
    if((m.content && m.content.trim()) || (m.role !== 'user' && m.attachments && m.attachments.some(a => a && (a.isImage || a.isVideo)))){ // v669: الأيقونات تظهر تحت الصور حتى بلا نص
      const actionBar = document.createElement('div');
      actionBar.className = 'msgActionBar';
      if(m.role !== 'user'){
        actionBar.classList.add('msgReplyActions');
        actionBar.setAttribute('dir', 'rtl');
        actionBar.setAttribute('role', 'toolbar');
        actionBar.setAttribute('aria-label', t('msgToolbarLabel'));
      }
      const copyIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
      const checkIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      let moreBtnEl = null;
      const moreActions = [];
      /* v-chat-sys-msg (تدقيق ١٨–١٩ أكتوبر): رسائل التطبيق بلا استماع؛ وإعادة الحدّ (بوّابة الخادم أو حدّ الباقة) تعيد الحدّ نفسه فتُخفى،
         وتبقى تحت الانقطاع والإيقاف. ونسخ رسالة المستخدم «نسخ» لا «نسخ الردّ». */
      const __limitMsg = m.tier === 'free-limit' || m.tier === 'guest-limit' || m._sys === 'limit';
      const __appMsg = !!(m._sys || m._diag || __limitMsg);
      const __copyKey = m.role === 'user' ? 'copyCode' : 'copyMsgTitle';
      if(m.role !== 'user'){
        // إعادة توليد آخر الدور من سؤال المستخدم نفسه — بلا فقاعة مكررة.
        if(!document.documentElement.classList.contains('mobile-ui') && !m._loading && !m.askAllReply && !m.isAskAllPrep && !__limitMsg && !(m.cards && m.cards.kind === 'tool') && !(m.cards && m.cards.kind === 'song')){ /* v-song: الإعادة تمسح ما بعد السؤال — والأغنية مدفوعة؛ v-tool-dock: وبطاقة الأداة ليست ردًّا يُعاد */
          const retryBtn = document.createElement('button');
          retryBtn.type = 'button';
          retryBtn.title = t('msgRegenerate');
          retryBtn.setAttribute('aria-label', retryBtn.title);
          retryBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7v5h-5"></path><path d="M4 17v-5h5"></path><path d="M6.1 9a7 7 0 0 1 11.5-2.6L20 9"></path><path d="M17.9 15a7 7 0 0 1-11.5 2.6L4 15"></path></svg>';
          retryBtn.onclick = () => { if(window.chatRegenerateMessage) window.chatRegenerateMessage(mIdx); };
          actionBar.appendChild(retryBtn);
        }
        // قائمة الإجراءات الإضافية تأتي بعد فاصل مستقل.
        const moreBtn = document.createElement('button');
        moreBtnEl = moreBtn;
        moreBtn.type = 'button';
        moreBtn.title = t('moreOptionsTitle') || 'خيارات إضافية';
        moreBtn.setAttribute('aria-label', moreBtn.title);
        moreBtn.setAttribute('aria-haspopup', 'menu');
        moreBtn.setAttribute('aria-expanded', 'false');
        moreBtn.className = 'msgMoreTrigger';
        moreBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>';
        actionBar.appendChild(moreBtn);

        // يحتفظ زر الاستماع بمسار الإيقاف واستدعاء انتهاء التشغيل الأصليين.
        const speakIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.5 8.5a5 5 0 0 1 0 7"></path><path d="M18.5 5.5a9 9 0 0 1 0 13"></path></svg>';
        const stopSpeakIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="1.5"></rect></svg>';
        const speakBtn = document.createElement('button');
        speakBtn.type = 'button';
        const listenLabel = (t('speakBtn') || 'استماع').replace(/\s*🔊\s*/g, '');
        speakBtn.title = listenLabel;
        speakBtn.setAttribute('aria-label', speakBtn.title);
        speakBtn.innerHTML = speakIconSVG;
        const resetSpeakBtn = () => { speakBtn.innerHTML = speakIconSVG; speakBtn.style.color = ''; speakBtn._speaking = false; speakBtn.title = listenLabel; speakBtn.setAttribute('aria-label', listenLabel); };
        speakBtn.onclick = () => {
          if(speakBtn._speaking){
            stopAllSpeaking();
            resetSpeakBtn();
            return;
          }
          speakBtn._speaking = true;
          speakBtn.innerHTML = stopSpeakIconSVG;
          speakBtn.style.color = 'var(--accent2,#00e0b8)';
          speakBtn.title = t('msgStopListening');
          speakBtn.setAttribute('aria-label', speakBtn.title);
          speakSmart(m.content, null, resetSpeakBtn, true, msgWordEls);
        };
        if(!__appMsg) actionBar.insertBefore(speakBtn, actionBar.firstChild); // v-chat-sys-msg: لا استماع لرسالة تطبيق

        // التقييم متبادل الحصر ويُقرأ من الرسالة عند كل فتح للقائمة.
        const thumbDownIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"></path></svg>';
        const thumbUpIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>';
        const thumbDownBtn = document.createElement('button');
        thumbDownBtn.type = 'button';
        thumbDownBtn.title = t('thumbDownTitle') || 'غير مفيد';
        thumbDownBtn.setAttribute('aria-label', thumbDownBtn.title);
        thumbDownBtn.innerHTML = thumbDownIconSVG;
        const thumbUpBtn = document.createElement('button');
        thumbUpBtn.type = 'button';
        thumbUpBtn.title = t('thumbUpTitle') || 'مفيد';
        thumbUpBtn.setAttribute('aria-label', thumbUpBtn.title);
        thumbUpBtn.innerHTML = thumbUpIconSVG;
        thumbDownBtn.onclick = () => {
          m._feedback = m._feedback === 'down' ? null : 'down';
          thumbDownBtn.classList.toggle('msgThumbDownActive', m._feedback === 'down');
          thumbUpBtn.classList.remove('msgThumbActive');
        };
        thumbUpBtn.onclick = () => {
          m._feedback = m._feedback === 'up' ? null : 'up';
          thumbUpBtn.classList.toggle('msgThumbActive', m._feedback === 'up');
          thumbDownBtn.classList.remove('msgThumbDownActive');
        };
        if(m._feedback === 'down') thumbDownBtn.classList.add('msgThumbDownActive');
        if(m._feedback === 'up') thumbUpBtn.classList.add('msgThumbActive');
        moreActions.push({ label: thumbUpBtn.title, icon: thumbUpIconSVG, checkable: true, active: () => m._feedback === 'up', fn: () => thumbUpBtn.click() });
        moreActions.push({ label: thumbDownBtn.title, icon: thumbDownIconSVG, checkable: true, active: () => m._feedback === 'down', fn: () => thumbDownBtn.click() });

        // لا يُؤكَّد البلاغ قبل نجاح الطلب، ويُمنع تكراره أثناء الإرسال.
        const flagIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>';
        const reportBtn = document.createElement('button');
        reportBtn.type = 'button';
        reportBtn.title = t('reportMsgTitle') || 'الإبلاغ عن محتوى غير لائق';
        reportBtn.setAttribute('aria-label', reportBtn.title);
        reportBtn.innerHTML = flagIconSVG;
        reportBtn.onclick = async () => {
          if(m._reportPending || m._reported) return;
          if(!confirm(t('reportConfirm') || 'هل تريد الإبلاغ عن هذا الرد كمحتوى غير لائق؟')) return;
          m._reportPending = true;
          try{
            let u='guest'; try{ u = (typeof authGet==='function'&&authGet('aiapp_username'))||'guest'; }catch(_){ __swallow(_, "ui:app-04-i18n-state#39"); }
            const response = await fetch('/api/system?action=feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'report',content:String(m.content||'').slice(0,2000),provider:(m.provider||''),user:u,token:((typeof authGet==='function'&&authGet('aiapp_auth_token'))||''),lang:(typeof lang!=='undefined'?lang:'')})}); /* v-sec-feedback: الخادم يأخذ الاسم من الرمز الموقَّع وحده — بلا رمز يُسجَّل «guest» */
            if(!response.ok) throw new Error('Report request failed: ' + response.status);
            const result = await response.json();
            if(!result || result.ok !== true) throw new Error('Report not accepted');
            m._reported = true;
            if(typeof settingsToast === 'function') settingsToast(t('reportSentToast') || 'تم استلام البلاغ — شكرًا لك');
          }catch(e){
            if(typeof settingsToast === 'function') settingsToast(t('msgReportFailed'));
          }finally{ m._reportPending = false; }
        };
        moreActions.push({ label: reportBtn.title, icon: flagIconSVG, active: () => !!m._reported, disabled: () => !!(m._reported || m._reportPending), fn: () => reportBtn.click() });
      } else if(!document.documentElement.classList.contains('mobile-ui')){
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.title = lang === 'ar' ? 'تعديل الرسالة' : 'Edit message';
        editBtn.setAttribute('aria-label', editBtn.title);
        editBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"></path></svg>';
        editBtn.onclick = () => { if(window.chatStartEditMessage) window.chatStartEditMessage(mIdx); };
        actionBar.appendChild(editBtn);
      }

      // يُحدَّث زر النسخ وحده؛ لا تُستبدل أيقونات الشريط الأخرى عند النسخ.
      const copyBtnEl = document.createElement('button');
      copyBtnEl.type = 'button';
      copyBtnEl.onmouseenter = () => { copyBtnEl.style.color = 'var(--accent2,#00e0b8)'; };
      copyBtnEl.onmouseleave = () => { copyBtnEl.style.color = 'var(--muted,#98a0b3)'; };
      copyBtnEl.innerHTML = copyIconSVG;
      copyBtnEl.title = t(__copyKey) || 'نسخ';
      copyBtnEl.setAttribute('aria-label', copyBtnEl.title);
      copyBtnEl.onclick = async (e) => {
        e.stopPropagation();
        try{
          try{
            await navigator.clipboard.writeText(m.content);
          }catch(e1){
            const ta = document.createElement('textarea');
            ta.value = m.content;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            try{
              ta.select();
              if(!document.execCommand('copy')) throw new Error('Copy failed');
            }finally{ ta.remove(); }
          }
          copyBtnEl.innerHTML = checkIconSVG;
          const copiedLabel = t('copiedToast');
          copyBtnEl.title = copiedLabel;
          copyBtnEl.setAttribute('aria-label', copiedLabel);
          if(typeof settingsToast === 'function') settingsToast(copiedLabel);
          clearTimeout(copyBtnEl._copyTimer);
          copyBtnEl._copyTimer = setTimeout(() => {
            copyBtnEl.innerHTML = copyIconSVG;
            copyBtnEl.title = t(__copyKey);
            copyBtnEl.setAttribute('aria-label', copyBtnEl.title);
          }, 1500);
        }catch(e2){
          if(typeof settingsToast === 'function') settingsToast(t('msgCopyFailed'));
        }
      };
      if(m.role === 'user') actionBar.appendChild(copyBtnEl);
      else actionBar.insertBefore(copyBtnEl, actionBar.firstChild);
      /* مشاركة الردّ النصّي ضمن القائمة؛ الصور لها زرّ المشاركة الخاص فلا نكرّره. */
      if(m.role !== 'user' && !m._loading
         && !((m.attachments || []).some(a => a && (a.isImage || a.isVideo)))
         && !(typeof m.content === 'string' && m.content.indexOf('__IMG_') !== -1)){
        const shareIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.2" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.8" r="2.6"/><path d="M8.35 10.8l7.3-4.3"/><path d="M8.35 13.2l7.3 4.3"/></svg>';
        moreActions.unshift({ label: t('msgShareReply'), icon: shareIconSVG, fn: (menuBtn) => {
          if(typeof window.omranShareText === 'function') window.omranShareText((textDiv && textDiv.innerText) || String(m.content || ''), menuBtn);
        } });
      }
      if(moreBtnEl) moreBtnEl.onclick = (e) => {
        e.stopPropagation();
        openMsgMoreMenu(moreBtnEl, m.content, moreActions);
      };
      // يحتفظ المستخدم بزرّ النسخ؛ وتبقى إعادة التوليد مخفية على الجوّال.
      copyMsgBtn = actionBar;
    }
    if(m.code && m.providerLabel){
      const isActive = cur.code === m.code;
      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.style.cssText = 'margin-top:8px; margin-inline-end:8px; font-size:12px; padding:6px 12px;' + (isActive ? ' opacity:.85;' : '');
      btn.textContent = isActive ? '✅ ' + t('useThisVersion') : t('useThisVersion');
      btn.onclick = () => {
        cur.code = m.code;
        cur.codeType = m.codeType;
        if(window.__omranPanelHidden) delete window.__omranPanelHidden[cur.id]; // v-panel-x: الرجوع من المحادثة
        saveState();
        renderAll(true);
        if(window.innerWidth <= 860 && localStorage.getItem('previewEnabled') !== 'off'){
          switchWorkTab('preview');
          setTimeout(() => openDrawer($('#workarea')), 200);
        }
      };
      div.appendChild(btn);
      // 🔀 زر الفروقات — أُزيل بطلب المستخدم
    }
    if(m.isMergeHeader && m.batchId && m.batchCount){
      const expanded = cur.expandedAskAllBatches.includes(m.batchId);
      const toggleBtn = document.createElement('button');
      toggleBtn.className = 'btn';
      toggleBtn.style.cssText = 'margin-top:8px; font-size:12px; padding:6px 12px;';
      toggleBtn.textContent = '📋 ' + t('viewIndividualReplies').replace('{n}', m.batchCount);
      toggleBtn.onclick = () => {
        const pos = cur.expandedAskAllBatches.indexOf(m.batchId);
        if(pos === -1) cur.expandedAskAllBatches.push(m.batchId);
        else cur.expandedAskAllBatches.splice(pos, 1);
        saveState();
        renderMessages(true);
      };
      div.appendChild(toggleBtn);
      void expanded;
    }
    if(isAskAllReply){
      const providerFailed = !m.code && /^⚠️/.test(m.content || '');
      // 🔑 المفتاح مخزّن داخل الرسالة نفسها (m.providerKey) — مطابقة الاسم كانت
      // تفشل بصمت مع فقاعات البديل «🔄 …» فيصير زر ✅ بلا مفعول.
      const __cleanLbl = String(m.providerLabel || '').replace(/^🔄\s*/, '');
      const providerKey = m.providerKey || Object.keys(PROVIDER_KEY_LABELS).find(k => PROVIDER_KEY_LABELS[k] === __cleanLbl);
      if(!cur.continueProviders) cur.continueProviders = [];
      const isChosen = providerKey && cur.continueProviders.includes(providerKey);
      const chooseBtn = document.createElement('button');
      chooseBtn.className = 'btn';
      chooseBtn.title = t('continueWithProvider');
      chooseBtn.setAttribute('aria-label', t('continueWithProvider'));
      chooseBtn.style.cssText = 'flex:0 0 auto; align-self:flex-start; margin-top:4px; width:30px; height:30px; border-radius:50%; padding:0; font-size:15px; line-height:1; display:flex; align-items:center; justify-content:center;' + (isChosen ? ' background:var(--accent2,#2ecc71); color:#fff; border-color:var(--accent2,#2ecc71);' : ' opacity:.55;');
      chooseBtn.textContent = isChosen ? '✅' : '○';
      chooseBtn.onclick = () => {
        if(!cur.continueProviders) cur.continueProviders = [];
        const pos = providerKey ? cur.continueProviders.indexOf(providerKey) : -1;
        if(pos === -1){
          if(providerKey) cur.continueProviders.push(providerKey);
          if(m.code){ cur.code = m.code; cur.codeType = m.codeType; }
          // اختيار مزود ✅ = المستخدم يريد الاستمرار معه → أطفئ زر 🧠 «اسأل الكل».
          if(window.__resetAskAllToggle) window.__resetAskAllToggle();
        } else {
          cur.continueProviders.splice(pos, 1);
        }
        saveState();
        renderAll(true);
        // v204: removed the "✅ أسئلتك القادمة ستذهب إلى: ... فقط" toast
        // entirely per spec — provider switching itself is unchanged, only
        // the confirmation popup is gone.
      };
      if(copyMsgBtn){
        const bubbleCol = document.createElement('div');
        /* v-one-side: الفقاعة وأيقوناتها على جهة واحدة (البداية = يمين عربيّ/يسار إنجليزيّ). */
        bubbleCol.style.cssText = 'display:flex; flex-direction:column; align-items:flex-start; flex:1 1 auto; min-width:0;';
        bubbleCol.appendChild(div);
        bubbleCol.appendChild(copyMsgBtn);
        rowWrap.appendChild(bubbleCol);
      } else {
        rowWrap.appendChild(div);
      }
      // v208: أيقونة اختيار المزود ○/✅ أُزيلت نهائيًا — شريط المزودات يغني عنها
      void providerFailed; void chooseBtn;
      if(!compareGroup){
        const layout = localStorage.getItem('askAllLayout') || 'horizontal';
        compareGroup = document.createElement('div');
        compareGroup.className = 'ask-all-compare-row';
        /* v664 — «مافي أي رد» (شكوى عمران ٩ سبتمبر): #messages عمود flex، وهذا
           الصفّ وحده يحمل overflow-x:auto فيفقد حماية min-height:auto، فيصبح
           العنصر الوحيد القابل للضغط في العمود؛ فمتى طالت المحادثة عن الشاشة
           امتصّ الفائض وانهار ارتفاعه إلى الحشو (٦ بكسل) وقصّ الردّ كاملًا
           (قياس حيّ: فقاعة ٤٥٤ بكسل و٦١٦ حرفًا داخل صفّ ارتفاعه ٦). flex-shrink:0
           يمنع الضغط فقط — لا يمسّ منطقًا ولا تصميمًا ولا مزوّدًا. */
        if(layout === 'vertical'){
          compareGroup.style.cssText = 'display:flex; flex-direction:column; gap:10px; max-width:100%; padding-bottom:6px; align-items:stretch; flex-shrink:0;';
        } else {
          compareGroup.style.cssText = 'display:flex; gap:10px; overflow-x:auto; max-width:100%; padding-bottom:6px; align-items:flex-start; scroll-snap-type:x proximity; flex-shrink:0;';
        }
        messagesEl.appendChild(compareGroup);
      }
      const layoutNow = localStorage.getItem('askAllLayout') || 'horizontal';
      if(layoutNow === 'vertical'){
        rowWrap.style.cssText += ' width:100%; max-width:100%;';
      } else {
        rowWrap.style.cssText += ' min-width:260px; max-width:340px; flex:1 0 260px; scroll-snap-align:start;';
      }
      compareGroup.appendChild(rowWrap);
    } else {
      compareGroup = null;
      if(copyMsgBtn){
        const bubbleCol = document.createElement('div');
        /* v-one-side: الفقاعة وأيقوناتها على جهة واحدة (البداية = يمين عربيّ/يسار إنجليزيّ). */
        bubbleCol.style.cssText = 'display:flex; flex-direction:column; align-items:flex-start; max-width:100%;';
        bubbleCol.appendChild(div);
        bubbleCol.appendChild(copyMsgBtn);
        // ✨ v363: ملاحظة تلقائية آخر الرد تقترح الميزة المناسبة من رسالة المستخدم السابقة
        try{
          if(m.role !== 'user' && m.content && m.content.trim() && !m.code && !(m.cards && m.cards.kind === 'tool') && /* v-tool-dock: لا ملاحظة «تقدر تسويها بالأداة» تحت بطاقة الأداة نفسها */
             !(m.attachments && m.attachments.some(a => a && (a.isImage || a.isVideo)))){
            let __prevU = '';
            for(let __j = mIdx - 1; __j >= 0; __j--){
              if(cur.messages[__j] && cur.messages[__j].role === 'user'){ __prevU = String(cur.messages[__j].content || ''); break; }
            }
            const __hint = capabilityHintFor(__prevU);
            if(__hint){
              const __note = document.createElement('div');
              __note.style.cssText = 'font-size:12px; color:var(--muted,#98a0b3); margin-top:6px; line-height:1.7; max-width:100%;';
              /* v-cap-hint-i18n (تدقيق ١٨–١٩ أكتوبر): اسم الأداة من مفتاحها (كان «Religious Guidance» والأداة «Religious Insights»)،
                 والجملة القائدة بمفتاح الـ١٤ لغة (كانت ثنائيّة: الفرنسيّة والعشر تأخذ ملاحظة عربيّة). */
              const __lbl = t(__hint.key);
              /* v-gov-hint: بلا إيموجي في المصدر — منظّف v-clean-ui يقصّ (trim) كلّ عقدة نصّ فيها إيموجي فتضيع المسافة قبل الرابط
                 («عن طريقالمعاملات…»، PITFALLS). الواجهة بلا إيموجي أصلًا بأمر المالك، فلا يتغيّر الظاهر إلّا المسافة. */
              __note.appendChild(document.createTextNode(t('capHintLead') + ' '));
              const __a = document.createElement('a');
              __a.textContent = __lbl;
              __a.href = 'javascript:void(0)';
              __a.style.cssText = 'color:var(--accent2,#a78bfa); text-decoration:none; font-weight:500; cursor:pointer;';
              __a.onclick = (e) => { e.preventDefault(); e.stopPropagation(); if(!(typeof window.omranToolInChat === 'function' && window.omranToolInChat(__hint.id))) openFeatureById(__hint.id); }; /* v-tool-dock: الأداة تُفتح هنا في المحادثة */
              __note.appendChild(__a);
              bubbleCol.appendChild(__note);
            }
          }
        }catch(__e){ __swallow(__e, "misc:app-04-i18n-state#40"); }
        messagesEl.appendChild(bubbleCol);
      } else {
        messagesEl.appendChild(div);
      }
    }
  });
  // v-scroll-respect: نتبع الأسفل فقط إن كان المستخدم أصلًا هناك (متابِعًا) أو
  // طُلب keepScroll صراحةً؛ وإلا نحفظ موضع قراءته كما كان.
  // v-scroll-free: على cv-ok كلّ رسالة جديدة تُقدَّر ١٦٠px (content-visibility) حتّى يُرسم إطار، فالموضع المحفوظ كان يُقصّ — مسبار:
  // يقرأ عند 9414 وينتهي الردّ فيُقذف إلى 0 (أعلى المحادثة). تُرسم كاملة لحظة الاستعادة وتعود في الإطار التالي بأحجامها المحفوظة (auto).
  const __cvAll = document.documentElement.classList.contains('cv-ok') ? Array.from(messagesEl.querySelectorAll('.msg')) : [];
  __cvAll.forEach(__m => { __m.style.contentVisibility = 'visible'; });
  if(__cvAll.length) requestAnimationFrame(() => requestAnimationFrame(() => __cvAll.forEach(__m => { if(__m.style.contentVisibility === 'visible') __m.style.contentVisibility = ''; })));
  if(__wasNearBottom && !keepScroll){
    messagesEl.scrollTop = messagesEl.scrollHeight;
  } else {
    messagesEl.scrollTop = prevScrollTop;
  }
  try{ if(typeof syncChatJumpButton === 'function') syncChatJumpButton(); }catch(e){ __swallow(e, "ui:chatJump"); }
  // v462: أنيميشن رسالة المستخدم — CSS class msg-anim يضاف أثناء بناء العنصر (سطر 973)
  }finally{
    window.__isRenderingMsgs = false;
    try{ if(typeof window.syncWelcome === 'function') window.syncWelcome(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-04-i18n-state:2886'); /* guard-ok */ }
  }
}
