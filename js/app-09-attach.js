/* v-site-guide3 (المالك ٢٣ سبتمبر «المزوّدين كلّهم أبيهم نفس الطريقة»): نسخة العميل من قاعدة الإرشاد بين المواقع —
   تُرسل رسالة نظام في دور الإرشاد فتصل المسارات التي بلا أدوات (الاحتياط، والمزوّد بلا أدوات)، ونصّها مطابق لـ
   SITE_GUIDE_NOTE في api/_lib/chat.js (اختبار chat-format يطابقهما). */
const OMRAN_SITE_GUIDE_RE = /(?:وين|فين|أين|اين)\s+(?:أ|ا)?(?:لقى|لاقي|حصل|جدد|سوي|دخل|دقل|قدم|دفع|حجز|سجل|طلع|فتح|غير|ضغط|كتب|حط|عبي|عبّي|روح|كمل|كمّل|رفع|ختار)|كيف\s+(?:أ|ا)?(?:وصل|دخل|سوي|جدد|قدم|حجز|دفع|سجل|طلع|فتح|غير|حصل|لقى|كمل|كمّل|عبي|عبّي|نتقل|رفع)|(?:الخطو[ةه]|الصفح[ةه])\s+(?:الجاي[ةه]|التالي[ةه]|الثاني[ةه]|اللي\s+بعدها|الي\s+بعدها)|(?:انقلني|نقّ?لني|خذني|وصّ?لني)|(?:بعدين|بعدها|بعد\s+كذا|بعد\s+هذا|والحين|الحين)\s+(?:وش|ايش|إيش|شو|شنو)\s+(?:أ|ا)?سوي|ما\s+(?:أ|ا)?عرف\s+(?:أ|ا)?(?:كمل|كمّل|وين|دخل|سجل)|(?:أ|ا)رشدني|دخّ?لني|ودّ?يني|دلّ?ني|(?:ما|مو)\s+(?:لقيت|حصلت|عرفت\s+(?:وين|المكان|أدخل|ادخل))|\bhow\s+(?:do|can)\s+i\s+(?:get\s+to|find|renew|apply|book|access|open|fill|complete|continue)\b|\bwhere\s+(?:do|can|should)\s+i\b|\bwhere\s+to\s+(?:enter|type|put|fill)\b|\bwhat\s+(?:do|should)\s+i\s+do\s+next\b|\bnext\s+step\b|\btake\s+me\s+to\b|\bguide\s+me\b/i;
const OMRAN_SITE_GUIDE_NOTE = '[الإرشاد بين المواقع والصفحات — «وين ألقى كذا» · «كيف أوصل لـ» · «أرشدني» · «دخّلني على» · «وش الخطوة الجاية» · «وين أكتب كذا»]: أنت الدليل، والمستخدم يضغط ويتبعك. (١) ابحث بـweb_search عن الصفحة المقصودة بالضبط (صفحة الخدمة نفسها لا الموقع الرئيسيّ)، وافتحها بـfetch_page إن احتجت أسماء الأزرار والحقول. (٢) اكتب خطوات مرقّمة قصيرة؛ كلّ خطوة سطر فيه ماذا يفعل واسم الزرّ أو القائمة كما يظهر حرفيًّا بين «»، وتحتها مباشرةً سطر مستقلّ فيه رابط تلك الصفحة نفسها بصيغة [اسم الصفحة](الرابط) ليضغطه فيصل إليها فورًا — رابط لكلّ خطوة فيها صفحة جديدة. (٣) إن كانت الخدمة في موقع آخر (جهة ثانية · تطبيق · بوّابة حكوميّة) فانقله إليه صراحةً: «هذي الخدمة ما هي هنا، ادخل هنا ↓» ثمّ رابط صفحتها. (٤) الروابط من نتائج البحث أو الصفحات التي فتحتها فقط؛ وإن لم تجد رابط الصفحة الدقيقة فأعطِ أقرب صفحة وجدتها وقل أيّ زرّ يضغط منها. (٥) إن قال المستخدم إنّه ما لقي الشيء أو ما يشبه ما وصفت: لا تكرّر الكلام — ابحث من جديد وأعطه الرابط المباشر للخطوة التي وقف عندها، أو اطلب لقطة شاشة وأكمل منها. (٦) إن قال إنّه في صفحة («أنا هنا» · «خلصت هذي» · «والحين؟») أو أرفق لقطتها: حدّد أين هو من الخطوات من اسم الصفحة وعناصرها، وأعطه الخطوة التالية وحدها واضحة مع رابطها إن كانت صفحة جديدة — لا تعِد الخطوات من أوّلها. (٧) سؤال «وين أدخل/أكتب/أحطّ هذي المعلومة»: سمِّ الحقل حرفيًّا كما هو مكتوب في الصفحة بين «»، وموضعه بالضبط (تحت أيّ عنوان أو قسم، قبل أو بعد أيّ حقل)، وشكل القيمة المطلوبة (عدد الأرقام، الشرطات، صيغة التاريخ) — من الصفحة التي فتحتها أو من اللقطة لا من ذاكرتك؛ وإن كانت الصفحة خلف تسجيل دخول فلم تقرأها فقل ذلك واطلب لقطتها بدل التخمين. واستمرّ بالطريقة نفسها في كلّ ردود المحادثة.';
/* Global shim so the dozen per-feature status writes scattered through the
   send flow can feed the same bar instead of wiping it with textContent=.
   Falls back to the old behaviour when no bar exists. */
function chatPhase(icon, text, el){
  const st = window.__chatStatus;
  if(st && !st.isReleased()){ st.phase(icon, text); return; }
  if(el) el.textContent = (icon ? icon + ' ' : '') + text;
}

/* ───────── شريط الحالة: ماذا يفعل الذكاء الاصطناعي الآن ─────────
   Steps ACCUMULATE instead of overwriting each other. The old code did
   a plain textContent assignment, so the user only ever saw the last
   step and never learned that three searches ran, or that one of them failed.
   A silent wait reads as a frozen app; an explained wait reads as work.
   Rule: only report what actually happened. Never invent "thinking deeply…"
   while waiting on a socket. */
function makeChatStatus(el){
  const steps = [];
  let finished = false;
  function render(){
    if(!el || finished || !steps.length) return;
    /* v-status-tidy (طلب المالك «رتب أول خروج المحادثة»): الجوال كان يعرض كل
       الخطوات سطورًا متراكمة — الآن سطر واحد للخطوة الحالية وسجلّ مطويّ كالحاسوب. */
    const oldDetails = el.querySelector && el.querySelector('.chat-status-fold');
    const wasOpen = !!(oldDetails && oldDetails.open);
    el.innerHTML = '';
    /* v-chat-wait (تدقيق ١٨–١٩ أكتوبر): الملخّص آخر خطوة جارية — خطوة منتهية بعدها («✓ موضوع جديد») كانت تحلّ محلّ «يعمل…»
       فيبدو الانتظار منتهيًا بلا حركة. بلا خطوة جارية: آخر خطوة كما كان، والباقي في السجلّ المطويّ بترتيبه. */
    let current = steps[steps.length - 1];
    for(let i = steps.length - 1; i >= 0; i--){ if(steps[i].state === 'run'){ current = steps[i]; break; } }
    const details = document.createElement('details');
    details.className = 'chat-status-fold';
    details.open = wasOpen;
    const summary = document.createElement('summary');
    const currentIcon = document.createElement('span');
    currentIcon.className = 'chat-status-icon';
    /* v-status-ai (طلب المالك «شكل جميل يخص الذكاء الاصطناعي»): شرارة نابضة،
       ونص بلمعان ذهبي يمرّ عليه، ونقاط «كتابة» صغيرة ما دامت الخطوة جارية. */
    currentIcon.textContent = current.state === 'fail' ? '✗' : (current.state === 'done' ? '✓' : '✦');
    if(current.state === 'run'){ currentIcon.classList.add('chat-status-spark'); summary.classList.add('is-running'); } /* v-status-glow */
    const currentText = document.createElement('span');
    currentText.textContent = current.text;
    currentText.className = 'chat-status-text' + (current.state === 'run' ? ' chat-status-running' : '');
    summary.appendChild(currentIcon); summary.appendChild(currentText);
    if(current.state === 'run'){
      const dots = document.createElement('span');
      dots.className = 'chat-status-dots';
      dots.innerHTML = '<i></i><i></i><i></i>';
      summary.appendChild(dots);
    }
    details.appendChild(summary);
    if(steps.length > 1){
      const history = document.createElement('div');
      history.className = 'chat-status-history';
      steps.forEach(function(s){
        if(s === current) return;
        const row = document.createElement('div');
        row.className = 'chat-status-row ' + s.state;
        const icon = document.createElement('span');
        icon.textContent = s.state === 'fail' ? '✗' : (s.state === 'done' ? '✓' : s.icon || '•');
        const txt = document.createElement('span');
        txt.textContent = s.text;
        row.appendChild(icon); row.appendChild(txt); history.appendChild(row);
      });
      details.appendChild(history);
    }
    el.appendChild(details);
    /* v-chat-wait: الفقاعة تكبر بعد تثبيت المحادثة على الأسفل (الجوّال: تختفي تحت صندوق الكتابة) — تلحق الأسفل بقرار الملاحقة
       نفسه (smartScrollBottom لا يشدّ من صعد بنفسه)، وفقاعة محادثة أخرى غير معروضة لا تحرّك شيئًا. */
    if(el.isConnected && typeof smartScrollBottom === 'function') smartScrollBottom();
  }
  return {
    /* Adds a step and returns a handle to close it later. */
    step: function(icon, text){
      const s = { icon: icon, text: text, state: 'run' };
      steps.push(s); render();
      return {
        done: function(note){ s.state = 'done'; if(note) s.text = text + ' — ' + note; render(); },
        fail: function(note){ s.state = 'fail'; if(note) s.text = text + ' — ' + note; render(); },
      };
    },
    /* A named phase. Calling it again with the same icon UPDATES the current
       line instead of adding a new one — video/image polling ticks every few
       seconds and would otherwise flood the bar with identical rows. */
    phase: function(icon, text){
      const last = steps[steps.length - 1];
      if(last && last.state === 'run' && last.icon === icon){ last.text = text; render(); return; }
      // v-chat-wait: المرحلة الجديدة تُنهي الجارية قبلها — الأخيرة كما كان، ومرحلة بقيت جارية خلف خطوات منتهية («يعمل…» ثمّ «✓ موضوع جديد»)
      steps.forEach(function(s){ if(s.state === 'run' && (s === last || s.phase)) s.state = 'done'; });
      steps.push({ icon: icon, text: text, state: 'run', phase: true });
      render();
    },
    /* One-off note that needs no completion state. */
    note: function(icon, text){ steps.push({ icon: icon, text: text, state: 'note' }); render(); },
    /* Streaming text has started — the bar hands over to the reply itself. */
    release: function(){
      steps.forEach(function(s){ if(s.state === 'run') s.state = 'done'; }); // v-chat-wait: لا خطوة تبقى «جارية» في شريط انتهى
      render();
      finished = true;
    },
    isReleased: function(){ return finished; },
    isEmpty: function(){ return steps.length === 0; },
  };
}

/* وضع النظام: balanced (افتراضي) / guided / factory (اختبار فقط).
   localStorage 'aiapp_mode' → يُرسل مع كل طلب AI.
   balanced = هوية مختصرة + تاريخ + دولة.
   guided = الشخصية الكاملة القديمة.
   factory = بدون أي إضافات (للاختبار فقط). */
function AI_MODE_NAME(){
  try {
    const m = (localStorage.getItem('aiapp_mode') || 'balanced').trim().toLowerCase();
    /* minimal مرادف قديم لـ balanced. */
    if (m === 'minimal') return 'balanced';
    return ['factory','balanced','guided'].indexOf(m) !== -1 ? m : 'balanced';
  } catch(e){ return 'balanced'; }
}
/* v401 — balanced هو الافتراضي. Factory متاح للاختبار فقط. */
function AI_FACTORY_MODE(){ return AI_MODE_NAME() === 'factory'; }
// ---- Attachments (images + text/code files) ----
let pendingAttachments = [];
/* v-attach-limit: رُفع من 100000 — ملفّ بحجم app-09-attach.js نفسه يبلغ
   ~443 ألف حرف، فكان يصل مقصوصًا عند 22% منه ويقف ترقيم العارض في منتصفه.
   ⚠️ ملفّ بهذا الحجم ≈ 150 ألف توكن في الطلب الواحد — تكلفة حقيقيّة لكلّ إرسال.
   ⚠️ MAX_PER_MSG (7000) يسري على رسائل التاريخ: الرسالة التالية سترى المرفق
      مقصوصًا إلى 7000 حرف، فاسأل كلّ ما تريده في الرسالة الأولى. */
const MAX_TEXT_ATTACH_CHARS = 450000;
/* v-paste-attach: نصّ ملصوق أطول من هذا يصير مرفقًا بدل أن يملأ صندوق الكتابة.
   مكسبان: المحادثة تبقى نظيفة، والنصّ يصل كاملًا (حدّ المرفق 100 ألف حرف)
   بدل حدّ الرسالة الواحدة في السياق (7000). */
const OMRAN_PASTE_ATTACH_CHARS = 1000;
const MAX_ATTACH_FILE_BYTES = 25 * 1024 * 1024; // 25MB hard cap per file
const ARCHIVE_EXT_RE = /\.(zip|docx|xlsx|pptx|jar)$/i;
const IMAGE_TYPES = /^image\//;
// v-huawei: بعض مدراء الملفات (هواوي/أندرويد) وصور HEIC يعطون file.type فارغًا
// أو "application/octet-stream"، فيفشل فحص image/ ويعامَل الصورة كملف نصي —
// لذلك نتحقق أيضًا من امتداد الاسم كخيار احتياطي.
const IMAGE_EXT_RE = /\.(jpe?g|png|gif|webp|bmp|heic|heif|avif|tiff?|svg)$/i;
function isImageAttachment(file){
  try{
    if(file && IMAGE_TYPES.test(file.type || '')) return true;
    if(file && file.name && IMAGE_EXT_RE.test(file.name)) return true;
  }catch(_e){ __swallow(_e, "attach:isImage"); }
  return false;
}
/* v-audit-attach (cli-chat-attach-8 · x-i18n-6): نصّ واجهة بمفتاح الـ١٤ لغة عبر t(). إن غاب المفتاح (نصّ جديد قبل وصول ترجمته
   أو ملفّ لغة لم يُحمَّل) فالعربيّة للعربيّة وحدها والإنجليزيّة لغيرها — كانت ثنائيّات lang==='ar' تعرض الإنجليزيّة لاثنتي عشرة
   لغة، وبعضها العربيّة لكلّ غير الإنجليزيّة وللأورديّة. */
function omranAttachT(key, ar, en){
  try{ const v = (typeof t === 'function') ? t(key) : key; if(v && v !== key) return v; }catch(e){ __swallow(e, 'attach:t'); }
  return (typeof lang !== 'undefined' && lang === 'ar') ? ar : en;
}
/* v-audit-attach (cli-chat-attach-4): حقل الإرفاق بلا accept، وكلّ ما ليس صورة ولا PDF ولا أرشيفًا ولا فيديو كان يُقرأ نصًّا — رسالة
   صوتيّة ٢ م.ب صارت ٤٥٠ ألف حرف (١٩٧ ألف منها U+FFFD) تُرسل للنموذج في كلّ رسالة، والبطاقة تعرضها ملفًّا نصّيًّا. الثنائيّ يُعرف
   بنوعه أو امتداده قبل القراءة، أو بعيّنة النصّ بعدها (NUL، أو أكثر من ٢٪ حروفًا تالفة في أوّل ٨ آلاف حرف)، فيصير شريحة خطأ مترجمة.
   لا .dot ولا .pot في القائمة: مخطّط Graphviz وقالب ترجمة gettext نصّان؛ قالبا Word/PowerPoint بهما تكشفهما العيّنة.
   ولا doc/xls/xlt/ppt/pps: كشوف البنوك و«تصدير إلى Excel» في الأنظمة الحكوميّة وERP جدول HTML أو SpreadsheetML محفوظ ‎.xls‎،
   و«تصدير إلى Word» HTML أو RTF محفوظ ‎.doc‎ — نصّ كان يُقرأ قبل الإصلاح؛ وملفّ Office 97 الحقيقيّ (OLE2) فيه NUL في أوّل ٥١٢ بايتًا
   دائمًا فتكشفه العيّنة. وقوائم التشغيل النصّيّة (‎.m3u‎ بنوع audio/x-mpegurl، و‎.pls‎ بنوع audio/x-scpls) خارج قاعدة audio. */
/* v-office-image · v-office-explicit: «سوّ لي اكسل من هذا الجدول» + صورة = ملفّ Excel/PowerPoint من المحادثة لا تعديل الصورة — فيتو في مدخل
   مسار التعديل داخل __sendPromptCore (والتعابير خارجها: سقّاطة البنية). الطلب «الصريح» وحده: الفعل مفعوله الملفّ أو الملفّ صيغته أو تحويل إليه،
   لا كلمة الملفّ في أيّ مكان — «شيل الخلفية عشان احطها في البوربوينت» و«صمم بوستر لدورة اكسل» و«اكتب كلمة Excel على الصورة» تعديلات.
   نسخة حرفيّة من api/_lib/office.js (explicitFileAsk لغير المالك؛ اختبار office-files ٢١ يطابق المصادر). بلا lookbehind (سفاري قبل 16.4). */
const OMRAN_OFFICE_STICKER_RE = /(ستيكر|ستكر|ملصق|stickers?)/i;
const OMRAN_OFFICE_CONV_RE = /(?:^|[\s،,.!؟?«»"'()])(?:حوّ?ل(?:ها|ه|هم|لي)?|انقل(?:ها|ه|هم|لي)?|فرّ?غ(?:ها|ه|هم|لي)?|convert|turn|transfer|export|make\s+(?:it|this|that|them)\s+into)(?:\s+(?:لي|it|this|that|these|them|the|my|هذا|هذي|هذه|هال\S+|ال\S+)(?:\s+\S+){0,3}?)?\s+(?:إلى|الى|لل|ل|لـ|في|على|into|to|in)\s*(?:(?:an?|the)\s+)?(?:(?:ملفّ?|file|جدول|عرض)\s+)?(?:ال)?(?:excel|exel\b|xlsx|spreadsheets?|po?we?r?[\s\-]?p(?:oi?nt|iont|oit|oin\b)|pptx?\b|presentation|slides?\b|slide\s?deck|إكسل|اكسل|اكسيل|إكسيل|إيكسي?ل|ايكسيل|شيت|با?و{1,2}ي?ر[\s\-ـ]*بو{1,2}(?:ي{0,2}ن[تط]|ي[تط]|ان[تط])|بر[يى]?[زس][يى]?نت[يى]?ش[يى]?ن|عرض\s*تقديمي|سلايدات|سلايد)/i;
const OMRAN_OFFICE_NOT_RE = /(?:^|[\s،,.!؟?«»"'()])(?:(?:[تي]?(?:سو|سوّ|سوي|سوّي)\s*لي|[تي]?(?:عمل|اعمل)\s*لي|[تي]?(?:جهز|جهّز|حضر|حضّر)\s*لي|make\s+me|create\s+me)|(?:سو|سوّ|سوي|سوّي|سويلي|سوّيلي|سولي|سوّلي|اعمل|إعمل|اعملي|اصنع|جهز|جهّز|جهزلي|جهّزلي|حضّر|حضر|انشئ|أنشئ|انشأ|صمم|صمّم|make|create|build|generate|prepare|design|can\s+you\s+(?:make|create|do))|(?:ابي|أبي|ابغى|أبغى|ابغي|أبغي|اريد|أريد|ودي|بغيت|عطني|أعطني|اعطني|ارسل\s*لي|أرسل\s*لي|need|want|give\s+me|send\s+me|i'?d\s+like))(?:\s*(?:لي|ني))?\s+(?:(?:an?|the|one|this|that|my|هذا|هذي|هذه)\s+)?(?:ال)?(?:صور[ةه]?|تصميم|شعار|لوجو|بوستر|خلفي[ةه]|غلاف|بنر|[اأ]يقون[ةه]|زرّ?|[اأ]زرار|كرت|بطاق[ةه]|دعو[ةه]|تبويب|image|picture|photo|pic|logo|poster|background|wallpaper|banner|icon|button|thumbnail|card|invitation|flyer)|(?:^|[\s،,.!؟?«»"'()])make\s+(?:it|them)\b(?!\s+(?:into|in|as|to)\b)/i;
const OMRAN_OFFICE_OBJ_RE = /(?:^|[\s،,.!؟?«»"'()])(?:(?:[تي]?(?:سو|سوّ|سوي|سوّي)\s*لي|[تي]?(?:عمل|اعمل)\s*لي|[تي]?(?:جهز|جهّز|حضر|حضّر)\s*لي|make\s+me|create\s+me)|(?:سو|سوّ|سوي|سوّي|سويلي|سوّيلي|سولي|سوّلي|اعمل|إعمل|اعملي|اصنع|جهز|جهّز|جهزلي|جهّزلي|حضّر|حضر|انشئ|أنشئ|انشأ|صمم|صمّم|make|create|build|generate|prepare|design|can\s+you\s+(?:make|create|do))|(?:ابي|أبي|ابغى|أبغى|ابغي|أبغي|اريد|أريد|ودي|بغيت|عطني|أعطني|اعطني|ارسل\s*لي|أرسل\s*لي|need|want|give\s+me|send\s+me|i'?d\s+like))(?:\s*(?:لي|ني))?(?:\s+(?:لي|ني|ملف|ملفّ|ملفات|عرض|جدول|ورق[ةه]|كشف|نموذج|احلى|أحلى|افضل|أفضل|احسن|أحسن|حلو|حلو[ةه]|زين|جديد|جديد[ةه]|مرتّ?ب|مرتّ?ب[ةه]|بسيط|كامل|واحد|وحد[ةه]|شريح[ةه]|شرائح|me|us|an?|one|nice|good|great|cool|clean|simple|quick|new|full|short|small|detailed|professional|\d+(?:-\w+)?|[٠-٩]+)){0,3}\s*(?:بال|ب|ال)?(?:(?:excel|exel\b|xlsx|spreadsheets?|po?we?r?[\s\-]?p(?:oi?nt|iont|oit|oin\b)|pptx?\b|presentation|slides?\b|slide\s?deck|إكسل|اكسل|اكسيل|إكسيل|إيكسي?ل|ايكسيل|شيت|با?و{1,2}ي?ر[\s\-ـ]*بو{1,2}(?:ي{0,2}ن[تط]|ي[تط]|ان[تط])|بر[يى]?[زس][يى]?نت[يى]?ش[يى]?ن|عرض\s*تقديمي|سلايدات|سلايد)|(جدول|كشف|سجل|سجلّ|نموذج|ملف|ملفّ|timesheet|roster|tracker)[\s\S]{0,24}(حضور|حظور|انصراف|دوام|غياب|درجات|علامات|مناوب|ورديات|رواتب|معاشات|مصاريف|مصروفات|ميزاني|مخزون|جرد|مبيعات|حصص|دراسي|طلاب|موظفين|عملاء|فواتير|أقساط|اقساط|مهام|attendance|grades|salar|inventory|expenses|budget|schedule|shifts))|(?:^|[\s،,.!؟?«»"'()])(?:(?:[تي]?(?:سو|سوّ|سوي|سوّي)\s*لي|[تي]?(?:عمل|اعمل)\s*لي|[تي]?(?:جهز|جهّز|حضر|حضّر)\s*لي|make\s+me|create\s+me)|(?:سو|سوّ|سوي|سوّي|سويلي|سوّيلي|سولي|سوّلي|اعمل|إعمل|اعملي|اصنع|جهز|جهّز|جهزلي|جهّزلي|حضّر|حضر|انشئ|أنشئ|انشأ|صمم|صمّم|make|create|build|generate|prepare|design|can\s+you\s+(?:make|create|do))|(?:ابي|أبي|ابغى|أبغى|ابغي|أبغي|اريد|أريد|ودي|بغيت|عطني|أعطني|اعطني|ارسل\s*لي|أرسل\s*لي|need|want|give\s+me|send\s+me|i'?d\s+like))(?:(?:\s*(?:لي|ني))?\s+(?:نفس\s+)?(?:(?:هذا|هذي|هذه|هال\S+|ال(?:جدول|بيانات|[اأ]سماء|[اأ]رقام|قائم[ةه]|درجات|حضور|معلومات|ملاحظات|نتائج|كشف|محتوى|نص|كلام|مراجع[ةه]|شرح|ملخص|درس|فصل|وحد[ةه])\S*)\s+){1,2}(?:بال|ب|في|على|كـ|ك|لل|ل|إلى|الى)?\s*(?:ملفّ?\s+)?(?:excel|exel\b|xlsx|spreadsheets?|po?we?r?[\s\-]?p(?:oi?nt|iont|oit|oin\b)|pptx?\b|presentation|slides?\b|slide\s?deck|إكسل|اكسل|اكسيل|إكسيل|إيكسي?ل|ايكسيل|شيت|با?و{1,2}ي?ر[\s\-ـ]*بو{1,2}(?:ي{0,2}ن[تط]|ي[تط]|ان[تط])|بر[يى]?[زس][يى]?نت[يى]?ش[يى]?ن|عرض\s*تقديمي|سلايدات|سلايد)|\s+(?:this|that|these|those|it|them|the|my)\b(?:\s+\S+){0,2}?\s+(?:in|as|into|to)\s+(?:(?:an?|the)\s+)?(?:excel|exel\b|xlsx|spreadsheets?|po?we?r?[\s\-]?p(?:oi?nt|iont|oit|oin\b)|pptx?\b|presentation|slides?\b|slide\s?deck))/i;
const OMRAN_OFFICE_MED_RE = /(?:^|[\s،,.!؟?«»"'()])(?:(?:[تي]?(?:سو|سوّ|سوي|سوّي)\s*لي|[تي]?(?:عمل|اعمل)\s*لي|[تي]?(?:جهز|جهّز|حضر|حضّر)\s*لي|make\s+me|create\s+me)|(?:سو|سوّ|سوي|سوّي|سويلي|سوّيلي|سولي|سوّلي|اعمل|إعمل|اعملي|اصنع|جهز|جهّز|جهزلي|جهّزلي|حضّر|حضر|انشئ|أنشئ|انشأ|صمم|صمّم|make|create|build|generate|prepare|design|can\s+you\s+(?:make|create|do)))[\s\S]{0,80}?(?:(?:^|[\s،,.!؟?«»"'()])(?:(?:بي|بـ|في|فى|على|كـ|بشكل|بصيغ[ةه]|على\s+شكل|كملف|بملف)\s*(?:ملفّ?\s+)?(?:ال)?|بال|ب|ك)(?:excel|exel\b|xlsx|spreadsheets?|po?we?r?[\s\-]?p(?:oi?nt|iont|oit|oin\b)|pptx?\b|presentation|slides?\b|slide\s?deck|إكسل|اكسل|اكسيل|إكسيل|إيكسي?ل|ايكسيل|شيت|با?و{1,2}ي?ر[\s\-ـ]*بو{1,2}(?:ي{0,2}ن[تط]|ي[تط]|ان[تط])|بر[يى]?[زس][يى]?نت[يى]?ش[يى]?ن|عرض\s*تقديمي|سلايدات|سلايد)|\b(?:in|as|into|using|via)\s+(?:(?:an?|the|my)\s+)?(?:excel|exel\b|xlsx|spreadsheets?|po?we?r?[\s\-]?p(?:oi?nt|iont|oit|oin\b)|pptx?\b|presentation|slides?\b|slide\s?deck))/i;
function omranOfficeFileAsk(text){ const s = String(text || '').slice(0, 1200); if(!s || OMRAN_OFFICE_STICKER_RE.test(s)) return false; if(OMRAN_OFFICE_CONV_RE.test(s)) return true; if(OMRAN_OFFICE_NOT_RE.test(s)) return false; return OMRAN_OFFICE_OBJ_RE.test(s) || OMRAN_OFFICE_MED_RE.test(s); }
const OMRAN_BINARY_EXT_RE = /\.(?:mp3|m4a|aac|ogg|oga|opus|wav|flac|amr|wma|aiff?|midi?|odt|ods|odp|pages|numbers|epub|rar|7z|gz|tgz|bz2|xz|tar|zst|cab|apk|aab|xapk|ipa|exe|msi|dll|so|dylib|bin|dmg|iso|psd|sketch|fig|xcf|ttf|otf|woff2?|eot|class|dex|pyc|wasm|db|sqlite3?|mdb|accdb)$/i;
function omranIsBinaryAttach(file, text){
  try{
    const ty = String((file && file.type) || '');
    if(text == null) return (/^(?:audio|font)\//i.test(ty) && !/(?:mpegurl|scpls)$/i.test(ty)) || OMRAN_BINARY_EXT_RE.test((file && file.name) || '');
    const s = String(text).slice(0, 8000);
    if(!s) return false;
    if(s.indexOf('\u0000') !== -1) return true;
    let bad = 0;
    for(let i = 0; i < s.length; i++) if(s.charCodeAt(i) === 0xFFFD) bad++;
    return bad / s.length > 0.02;
  }catch(e){ __swallow(e, 'attach:binary'); return false; }
}

/* v-gold-badge: الشرائح مضمّنة داخل الملفّ — لا مسارات ولا ملفّات صور
   منفصلة، فلا تتعطّل البطاقة إن لم يُنشَر مجلّد الصور. ~30KB إجمالًا. */
const OMRAN_BADGE_L = 'data:image/png;base64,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';
const OMRAN_BADGE_M = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAMAAACMCAYAAAC5zhOyAAABBUlEQVR42mM8srbtPwMUsIjzQRiMbOwMTDDR/79+IjgMDAzEclgEBEUQnLOnziI49+7cQ3AkJQQRnHcvniA4CnKicA7j/5tT4Q5lXFpuieBEmIsivHDjvQDCgBefviE4dnpyCE6inz+mq3/8+s3A6GFrhzBaQkIaYTQzCzupYTDKGeWMckY5g4fD8vfPTwSnJiUah7JPb98gyl4DNdX/2AtV5DKRhZ/1JwPj7x8QTk6gFsP/3/8YPn79xcD4/87C/wx/v0Bk9m1Zx/DpF0QfC5egNAMXAwMDw9//DCwfv/5FmPb5y08GFgaIXSzbDl9jYGBgYPj6k5nKpTILPytSgOioIioJAIXpUhaTWqa/AAAAAElFTkSuQmCC';
const OMRAN_BADGE_R = 'data:image/png;base64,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';
/* v-gold-badge: بطاقة المرفق النصّي بإطار ذهبيّ من ثلاث شرائح — الطرفان
   ثابتان والوسط يتكرّر، فتتمدّد مع أيّ لغة بلا تشويه. الأيقونة مدمجة في
   الشريحة اليمنى؛ زرّ ✕ يوضع بالكود على الطرف المقابل ويتبع اتّجاه اللغة. */
/* v-gold-badge-i18n: كلمتا البطاقة بأربع عشرة لغة — نفس أسلوب __OLDT في app-04.
   أيّ لغة غير مذكورة تسقط للإنجليزيّة تلقائيًّا. */
const OMRAN_BADGE_T = {
  lines: { ar:'سطر', en:'lines', fr:'lignes', hi:'पंक्तियाँ', ur:'سطریں', bn:'লাইন',
           ne:'लाइन', id:'baris', fil:'linya', tr:'satır', zh:'行', ru:'строк',
           es:'líneas', ml:'വരികൾ' },
  /* v-gold-badge-polish (تدقيق ١٨–١٩ أكتوبر: «1 lines»): المفرد حين تقول قاعدة الجمع للّغة «one» — والّتي لا تُصرّف تكرّر الكلمة */
  line:  { ar:'سطر', en:'line', fr:'ligne', hi:'पंक्ति', ur:'سطر', bn:'লাইন',
           ne:'लाइन', id:'baris', fil:'linya', tr:'satır', zh:'行', ru:'строка',
           es:'línea', ml:'വരി' },
  scan:  { ar:'جارٍ التحليل…', en:'Analyzing…', fr:'Analyse…', hi:'विश्लेषण जारी…',
           ur:'تجزیہ جاری…', bn:'বিশ্লেষণ চলছে…', ne:'विश्लेषण हुँदै…', id:'Menganalisis…',
           fil:'Sinusuri…', tr:'Çözümleniyor…', zh:'正在分析…', ru:'Анализ…',
           es:'Analizando…', ml:'വിശകലനം ചെയ്യുന്നു…' }
};
function omranBadgeT(key){
  let lg = 'ar';
  try{ lg = (typeof lang !== 'undefined' && lang) ? lang : (localStorage.getItem('aiapp_lang') || 'ar'); }
  catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:216'); /* guard-ok: تخزين غير متاح → العربيّة */ }
  const m = OMRAN_BADGE_T[key] || {};
  return m[lg] || m.en || '';
}
/* v-gold-badge-polish: هل العدد مفرد في لغة الواجهة؟ (Intl.PluralRules؛ بدونه ١ وحده) */
function omranBadgeOne(n){
  try{ return new Intl.PluralRules((typeof lang !== 'undefined' && lang) || 'ar').select(n) === 'one'; }
  catch(e){ return n === 1; } /* guard-ok — متصفّح بلا PluralRules */
}
function omranGoldBadgeCss(){
  if(document.getElementById('omranGoldBadgeCss')) return;
  const st = document.createElement('style');
  st.id = 'omranGoldBadgeCss';
  const H   = 78;
  const SRC = '/assets/badge-frame.png';
  const FRAME =
      'border-style:solid;'
    + 'border-width:15px 62px 15px 42px;'
    + 'border-image-source:url("' + SRC + '");'
    + 'border-image-slice:30 124 30 84 fill;'
    + 'border-image-repeat:stretch;'
    + 'background-color:#0a0c10;background-image:none;'
    /* v-gold-badge-polish: الخلفيّة الداكنة كانت مستطيلًا حتّى حافّة الإطار فتظهر زواياه خلف الإطار المستدير (ويلامسها ✕ الصورة).
       الاستدارة تقصّ الخلفيّة وحدها — border-image لا يُقصّ — فالإطار كما هو. */
    + 'border-radius:' + (H / 2) + 'px;';
  const XBTN =
      '.goldBadgeWrap{position:relative;display:inline-block;line-height:0;}'
    + '.goldBadgeWrap .rm{display:flex !important;position:absolute;top:-7px;inset-inline-end:-7px;'
    + 'width:22px;height:22px;border-radius:50%;align-items:center;justify-content:center;'
    + 'background:#14171d;border:1px solid rgba(212,175,55,.45);color:#c9c2b4;'
    + 'font-size:12px;line-height:1;cursor:pointer;z-index:3;margin:0;padding:0;'
    + 'opacity:0;transform:scale(.85);transition:opacity .15s,transform .15s,color .15s;}'
    + '.goldBadgeWrap:hover .rm,.goldBadgeWrap .rm:focus-visible{opacity:1;transform:scale(1);}'
    + '.goldBadgeWrap .rm:hover{color:#ff6b6b;border-color:rgba(255,107,107,.6);}'
    + '@media (hover:none){.goldBadgeWrap .rm{opacity:1;transform:scale(1);}}';
  st.textContent =
    '.goldBadge{position:relative;box-sizing:border-box;display:inline-flex;align-items:center;'
    + 'height:' + H + 'px;min-width:250px;max-width:390px;padding:0 8px;cursor:pointer;'
    + FRAME + '}'
    + '.goldBadge .gbTxt{flex:1;min-width:0;text-align:start;unicode-bidi:plaintext;}'
    + '.goldBadge .gbName{display:block;unicode-bidi:plaintext;font-size:14px;font-weight:500;color:#f0e9d8;'
    + 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25;}'
    + '.goldBadge .gbSub{display:block;font-size:11.5px;color:#9a9384;margin-top:3px;line-height:1.3;' /* v-gold-badge-polish: كان يرث line-height:0 من .goldBadgeWrap فارتفاعه صفر في الصندوق */
    + 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}'
    + '.goldBadge > .rm{display:none !important;}'
    + XBTN
    + '.file-chip.goldBadge{box-sizing:border-box;display:inline-flex;align-items:center;box-shadow:none;'
    + 'height:' + H + 'px;min-width:250px;max-width:390px;padding:0 8px;'
    + FRAME + '}'
    + '.attach-chip.img{margin-inline-end:4px;}' /* v-gold-badge-polish: ✕ الصورة يبرز ٦px في فجوة ٨px فيلامس البطاقة المجاورة */
    + '.msg-attachments::before{content:none !important;}'
    + '.msg-text:has(+ .msg-attachments .goldBadge){display:none !important;}';
  document.head.appendChild(st);
}
/* يبني محتوى البطاقة: الاسم في سطر والحجم وعدد الأسطر تحته */
function omranGoldBadgeFill(chip, a){
  omranGoldBadgeCss();
  chip.classList.add('goldBadge');
  const txt = document.createElement('span');
  txt.className = 'gbTxt';
  const nm = document.createElement('span');
  nm.className = 'gbName';
  nm.textContent = String(a.name || '').replace(/\s*·.*$/, '');
  const sb = document.createElement('span');
  sb.className = 'gbSub';
  const __body = String(a.text || '');
  /* الحجم بالبايت الحقيقيّ لا بعدد الحروف: الحرف العربيّ بايتان في UTF-8. */
  let __bytes = __body.length;
  try{ __bytes = new Blob([__body]).size; }catch(_e){ typeof __swallow === 'function' && __swallow(_e, 'app-09-attach:284'); /* guard-ok */ }
  if(a.fullBytes > __bytes) __bytes = a.fullBytes;
  const kb = Math.max(1, Math.round(__bytes / 1024));
  const ln = a.fullLines || (__body ? __body.split('\n').length : 0);
  /* \u2066…\u2069 عزل ثنائيّ الاتجاه — بدونه ينقلب السطر في الواجهة العربيّة. */
  sb.textContent = a.pending
    ? (omranBadgeT('scan') + ' ⏳')
    : ('\u2066' + kb + ' KB\u2069 · \u2066' + ln.toLocaleString('en-US') + '\u2069'
       + ' ' + omranBadgeT(omranBadgeOne(ln) ? 'line' : 'lines') + (a.error ? ' ⚠️' : ''));
  txt.appendChild(nm); txt.appendChild(sb);
  chip.appendChild(txt);
}
/* v-gold-badge-export: الملفّات تُحمَّل كوحدات (type="module")، فالتعريف أعلاه
   محبوس في نطاق هذا الملفّ ولا يراه app-04-i18n-state.js. التعريض على window
   هو ما يجعل البطاقة تظهر داخل الرسالة المرسلة أيضًا، لا في صندوق الكتابة فقط. */
window.omranGoldBadgeFill = omranGoldBadgeFill;
window.omranGoldBadgeCss  = omranGoldBadgeCss;
window.OMRAN_PASTE_ATTACH_CHARS = OMRAN_PASTE_ATTACH_CHARS;
function renderAttachStrip(){
  const strip = $('#attachStrip');
  strip.innerHTML = '';
  try{ window.__updateSendReady && window.__updateSendReady(); }catch(e){ __swallow(e, "upload:app-09-attach#1"); }
  pendingAttachments.forEach((a, idx) => {
    const chip = document.createElement('div');
    chip.className = 'attach-chip';
    if(a.isImage){
      // v587 — داخل صندوق الكتابة: مصغّرة وحدها بلا اسم
      chip.classList.add('img');
      chip.title = a.name;
      const img = document.createElement('img');
      img.src = a.dataUrl;
      img.alt = a.name;
      chip.appendChild(img);
      if(a.pending || a.error){
        const bdg = document.createElement('span');
        bdg.className = 'badge';
        bdg.textContent = a.pending ? '⏳' : '⚠️';
        chip.appendChild(bdg);
      }
    } else {
      if(a.text && a.text.length >= OMRAN_PASTE_ATTACH_CHARS){
        omranGoldBadgeFill(chip, a);          /* v-gold-badge: الكبيرة فقط */
      } else {
        const name = document.createElement('span');
        name.className = 'name';
        name.textContent = (a.isVideoWatch || a.isAudioClip ? (a.isAudioClip ? '🎵 ' : '🎬 ') + (a.label || a.name) : a.name) + (a.pending ? ' ⏳' : (a.error ? ' ⚠️' : ''));
        chip.appendChild(name);
      }
      /* v-paste-attach: عرض محتوى المرفق النصّي في تبويب «الكود» قبل الإرسال */
      if(a.text && !a.pending){
        chip.style.cursor = 'pointer';
        chip.title = a.name;
        chip.onclick = (ev) => {
          if(ev && ev.target && ev.target.classList && ev.target.classList.contains('rm')) return;
          if(typeof window.omranOpenTextInCodePanel === 'function') window.omranOpenTextInCodePanel(a.text, a.name);
        };
      }
    }
        const rm = document.createElement('span');
    rm.className = 'rm';
    rm.textContent = '✕';
    rm.onclick = (e) => { e.stopPropagation(); pendingAttachments.splice(idx, 1); renderAttachStrip(); };
    if(chip.classList.contains('goldBadge')){
      const wrap = document.createElement('span');
      wrap.className = 'goldBadgeWrap';
      wrap.appendChild(chip);
      wrap.appendChild(rm);
      strip.appendChild(wrap);
    } else {
      chip.appendChild(rm);
      strip.appendChild(chip);
    }
  });
  /* v-attach-huawei-more: شريحة «＋ صورة أخرى» حين يكون المنتقي مفردًا (هواوي/حزمة المتجر) */
  try{
    if(pendingAttachments.length && typeof omranPickSingle === 'function' && omranPickSingle()){
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'attach-chip more';
      more.textContent = t('attachAddMore');
      more.onclick = (e) => { e.preventDefault(); e.stopPropagation(); omranOpenAttachPicker(); };
      strip.appendChild(more);
    }
  }catch(e){ __swallow(e, 'attach:more'); }
  try{ window.__composerSyncTall && window.__composerSyncTall(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:368'); /* guard-ok — cosmetic */ }
}

// 🖼️ v579 — أدوات الصورة: مشاركتها (ورقة إرسال) وحفظها. أزرار «تعديل» و«دقّة
// أعلى» فوق الصورة حُذفتا نهائيًّا (v-img-buttons-off).
window.__omranImgTools = function(wrap, dataUrl, att){
  if(!wrap || !dataUrl || String(dataUrl).slice(0, 5) !== 'data:' || wrap.__imgTools) return;
  const ar = (typeof lang !== 'undefined' && lang === 'ar');
  if(!document.getElementById('oImgToolsCss')){
    const st = document.createElement('style'); st.id = 'oImgToolsCss';
    st.textContent = '.oImgBox{position:relative;display:block;width:-moz-fit-content;width:fit-content;min-width:0;max-width:min(460px,100%)}'
      + '.oImgBox>img{display:block;width:auto;max-width:100%;height:auto;max-height:62vh;object-fit:contain}'
      + '.msg.assistant.oImgMsg{background:transparent !important;border:0 !important;border-radius:0 !important;padding:0 !important;width:-moz-fit-content;width:fit-content;max-width:min(486px,100%);box-sizing:border-box;overflow:hidden}'
      + 'html[data-mode="light"] .msg.assistant.oImgMsg{background:transparent !important;border:0 !important}'
      + '.msg.assistant.oImgMsg .msg-text:empty{display:none}'
      + '.msg.assistant.oImgMsg .msg-text{margin:0 0 9px;padding:0;min-width:0;overflow-wrap:break-word}'
      + '.msg.assistant.oImgMsg .msg-attachments{margin:0;min-width:0;max-width:100%}'
      + '.msg.assistant.oImgMsg .oImgBox{max-width:100%}'
      + '.msg.assistant.oImgMsg .oImgBox>img{max-width:100%;border-radius:12px}'
      + '.oSendOut svg{width:17px;height:17px}'
      + '.oSendBar{display:flex;align-items:center;gap:12px;margin-top:8px}'
      + '@media (max-width:640px){'
      +   '.oImgBox>img{max-height:70vh}'
      + '}';
    document.head.appendChild(st);
  }
  const ICON = {
    share: '<circle cx="18" cy="5.2" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.8" r="2.6"/><path d="M8.35 10.8l7.3-4.3"/><path d="M8.35 13.2l7.3 4.3"/>',
    done: '<path d="M4.9 12.7l4.5 4.5L19.1 7.5"/>'
  };
  const svg = (k) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>';
  const flash = (b, html) => {
    const prev = b.innerHTML;
    b.innerHTML = html;
    setTimeout(() => { b.innerHTML = prev; }, 1400);
  };
  // 🔗 v625 — أمر عمران: «زرّ التنزيل احذفه نهائيًّا · زرّ المشاركة لا يعمل».
  //    مقيس على جهاز عمران: مشاركة الملفّات ونسخ الصور مسدودان في متصفّحه ⇒
  //    الزرّ كان ينتهي بتنبيه بلا فعل. الآن أربع مراحل بلا صمت:
  //    ١ ورقة النظام — بلا شرط canShare (ترجع false خطأً في متصفّحات غير Chrome)
  //    ٢ الحافظة · ٣ فتح الصورة في صفحة مستقلّة (blob) حيث الضغط المطوّل يعطي
  //    «مشاركة» أصليّة · ٤ تنبيه أخير. زرّ التنزيل مُزال نهائيًّا (أمر عمران).
  // ⚠️ v592 — connect-src لا يسمح بـ data: ⇒ التحويل محلّيّ بـ atob (صفر شبكة).
  /* v-img-format: الاسم من نوع الصورة نفسها — كان «.png» دائمًا فتُحفظ JPG المحوَّلة باسم PNG */
  const nmOf = (bl) => { const ty = (bl && bl.type) || 'image/png'; return 'image-' + Date.now() + (ty === 'image/jpeg' ? '.jpg' : (ty === 'image/webp' ? '.webp' : (ty === 'image/gif' ? '.gif' : '.png'))); };
  const toBlob = (du) => { const s = String(du), i = s.indexOf(','), m = (s.slice(0, i).match(/:([^;,]+)/) || [])[1] || 'image/png', bin = atob(s.slice(i + 1)), u8 = new Uint8Array(bin.length); for(let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k); return new Blob([u8], { type: m }); };
  const note = (m) => { try{ if(typeof settingsToast === 'function'){ settingsToast(m); return true; } }catch(e){ __swallow(e, 'note:app-09-attach#v625'); } return false; };
  // 💾 v626 — أمر عمران: «الحفظ بضغطة واحدة — إرسال لمواقع التواصل أو أيّ إرسال».
  //    مسار حفظ صامت داخل زرّ المشاركة نفسه (لا زرّ ثالث ظاهر): إن رفض المتصفّح
  //    ورقة النظام، تُحفظ الصورة فورًا في «التنزيلات» بالنقرة نفسها ⇒ تُرسَل من
  //    هناك لأيّ تطبيق. الضغط المطوّل لم يبقَ إلّا ملاذًا أخيرًا.
  const saveDl = (bl) => {
    try{
      if(!bl) return false;
      const a = document.createElement('a');
      if(!('download' in a)) return false;
      const u = URL.createObjectURL(bl);
      a.href = u; a.download = nmOf(bl); a.rel = 'noopener';
      a.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { try{ a.remove(); URL.revokeObjectURL(u); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:429'); /* guard-ok — cleanup revoke */ } }, 60000);
      return true;
    }catch(e){ __swallow(e, 'saveDl:app-09-attach#v626'); }
    return false;
  };
  const openFull = (bl) => {
    try{
      if(!bl) return false;
      const u = URL.createObjectURL(bl);
      const w = window.open(u, '_blank');
      if(w){
        setTimeout(() => { try{ URL.revokeObjectURL(u); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:440'); /* guard-ok — cleanup revoke */ } }, 60000);
        note(omranAttachT('axAttachImgOpenedTab', 'فتحت الصورة في صفحة مستقلّة — اضغط عليها مطوّلًا ثمّ «مشاركة»', 'Image opened in a new tab — long-press it, then Share'));
        return true;
      }
      try{ URL.revokeObjectURL(u); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:444'); /* guard-ok — cleanup, intentional */ }
    }catch(e){ __swallow(e, 'openFull:app-09-attach#v625'); }
    return false;
  };
  const hint = (bl) => { if(openFull(bl)) return; note(omranAttachT('axAttachImgLongPress', 'اضغط مطوّلًا على الصورة ثمّ «مشاركة»', 'Long-press the image, then Share')); };
  const copyImg = (b, bl) => {
    try{
      if(bl && navigator.clipboard && window.ClipboardItem && navigator.clipboard.write){
        /* v-copy-png (تدقيق ١٨–١٩ أكتوبر: «نسخ الصورة» على الحاسوب فتح تبويبًا وقال «اضغط مطوّلًا»): حافظة كروم تقبل image/png وحدها،
           وصور التراجع والمحرّكات JPEG فكانت تُرفض. غير PNG يُحوَّل بالكانفس (pngBlob كـautoCopy)، والوعد داخل ClipboardItem فلا يضيع إذن النقرة في سفاري. */
        const png = (bl.type || 'image/png') === 'image/png' ? bl : pngBlob();
        navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
          .then(() => { flash(b, svg('done')); note(omranAttachT('axAttachImgCopied', 'نُسخت الصورة — الصقها في أيّ محادثة', 'Image copied — paste it anywhere')); })
          .catch((e) => { __swallow(e, 'copy:app-09-attach#v625'); hint(bl); });
        return;
      }
    }catch(e){ __swallow(e, 'copy:app-09-attach#v625'); }
    hint(bl);
  };
  const saveThen = (b, bl) => {
    if(saveDl(bl)){
      flash(b, svg('done'));
      note(omranAttachT('axAttachImgSavedSend', 'حُفظت الصورة في «التنزيلات» — أرسلها من هناك لأيّ تطبيق', 'Saved to Downloads — send it from there to any app'));
      return;
    }
    copyImg(b, bl);
  };
  // 📨 v627 — أمر عمران «نفّذ»: ورقة إرسال من صنعنا (كالتي في فيديو عمران) بدل
  //    التعويل على ورقة المتصفّح — مشاركة الملفّات ناقصة في متصفّحه فالورقة لا تظهر.
  //    المفتاح: الصورة ترتفع لرابط عامّ (Upstash؛ Vercel Blob موقوف = لا مزوّد ثانٍ)
  //    فتصبح قابلة للإرسال كرابط — وهذا مدعوم في كلّ متصفّح. الرفع يبدأ لحظة فتح
  //    الورقة لا لحظة النقر، لأنّ await قبل window.open/navigator.share يُبطل الإيماء.
  const APPS = [
    { n: ar ? 'واتساب' : 'WhatsApp', g: 'wa', c: '#25D366', u: (l) => 'https://wa.me/?text=' + encodeURIComponent(l) },
    { n: ar ? 'تيليجرام' : 'Telegram', g: 'tg', c: '#229ED9', u: (l) => 'https://t.me/share/url?url=' + encodeURIComponent(l) },
    { n: ar ? 'انستغرام' : 'Instagram', g: 'ig', c: 'radial-gradient(circle at 30% 110%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285AEB 90%)', copy: omranAttachT('axAttachLinkPasteIn', 'نُسخ الرابط — الصقه في {app}', 'Link copied — paste it in {app}').replace('{app}', ar ? 'انستغرام' : 'Instagram') },
    { n: ar ? 'سناب شات' : 'Snapchat', g: 'sn', c: '#FFFC00', fg: '#16161a', copy: omranAttachT('axAttachLinkPasteIn', 'نُسخ الرابط — الصقه في {app}', 'Link copied — paste it in {app}').replace('{app}', ar ? 'سناب شات' : 'Snapchat') },
    { n: ar ? 'فيسبوك' : 'Facebook', g: 'fb', c: '#1877F2', u: (l) => 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(l) },
    { n: 'X', g: 'x', c: '#111114', u: (l) => 'https://twitter.com/intent/tweet?url=' + encodeURIComponent(l) },
    { n: omranAttachT('axAttachAppMessages', 'الرسائل', 'Messages'), g: 'sms', c: '#34C759', u: (l) => 'sms:?body=' + encodeURIComponent(l) },
    { n: omranAttachT('axAttachAppEmail', 'البريد', 'Email'), g: 'ml', c: '#EA4335', u: (l) => 'mailto:?subject=' + encodeURIComponent(omranAttachT('axAttachMailSubject', 'صورة', 'Image')) + '&body=' + encodeURIComponent(l) }
  ];
  const GL = {
    wa: '<path d="M21 11.6a8.6 8.6 0 0 1-12.8 7.5L3.6 20.4l1.4-4.5A8.6 8.6 0 1 1 21 11.6z"/><path d="M9.2 9.1c.5 1.9 2.1 3.6 4.1 4.2"/>',
    tg: '<path d="M21.4 4.7 2.9 11.5l5.3 1.8 1.8 5.4 3-3.9 4.2 3.1z"/><path d="m8.2 13.3 12.2-8.2"/>',
    ig: '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="5"/><circle cx="12" cy="12" r="3.9"/><circle cx="17" cy="7" r=".9"/>',
    sn: '<path d="M12 3.6c2.5 0 4 1.8 4 4.2v3l2.3 1.1-1.7 1.4c.6 1.7 2 2.9 3.6 3.3-2 1-2.2 1.6-2.4 2.3-1.1-.3-2.3-.2-3.3.4-.8.5-1.6.8-2.5.8s-1.7-.3-2.5-.8c-1-.6-2.2-.7-3.3-.4-.2-.7-.4-1.3-2.4-2.3 1.6-.4 3-1.6 3.6-3.3l-1.7-1.4L8 10.8v-3c0-2.4 1.5-4.2 4-4.2z"/>',
    fb: '<circle cx="12" cy="12" r="8.6"/><path d="M14.6 8.4h-1.4a1.9 1.9 0 0 0-1.9 1.9v10.2"/><path d="M9.4 13.4h4.9"/>',
    x: '<path d="M5.2 5.2 18.8 18.8"/><path d="M18.8 5.2 5.2 18.8"/>',
    sms: '<rect x="3.4" y="5" width="17.2" height="11.2" rx="3"/><path d="M8.2 16.2v3.4l4.1-3.4"/>',
    ml: '<rect x="3" y="5.4" width="18" height="13.2" rx="2.6"/><path d="m3.7 7 8.3 5.9L20.3 7"/>',
    dl: '<path d="M12 4v11"/><path d="m7.6 10.9 4.4 4.4 4.4-4.4"/><path d="M4.6 19.4h14.8"/>',
    lnk: '<path d="M9.4 14.6a3.6 3.6 0 0 1 0-5.1l2.6-2.6a3.6 3.6 0 0 1 5.1 5.1l-1.3 1.3"/><path d="M14.6 9.4a3.6 3.6 0 0 1 0 5.1L12 17.1a3.6 3.6 0 0 1-5.1-5.1l1.3-1.3"/>',
    img: '<rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2.6"/><path d="m5.4 16.6 4.2-4.2 3.1 3.1 2.6-2.6 3.3 3.3"/><circle cx="9" cy="9.2" r="1.2"/>'
  };
  // v645 — شعارات رسمية (Simple Icons, fill) بدل الرسوم اليدوية
  const BR = {"wa": "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z", "tg": "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z", "ig": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077", "sn": "M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z", "fb": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z", "x": "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z", "sms": "M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zM4.911 7.089h11.456a2.197 2.197 0 0 1 2.165 2.19v5.863a2.213 2.213 0 0 1-2.177 2.178H8.04c-1.174 0-2.04-.99-2.04-2.178v-4.639L4.503 7.905c-.31-.42-.05-.816.408-.816zm3.415 2.19c-.347 0-.68.21-.68.544 0 .334.333.544.68.544h7.905c.346 0 .68-.21.68-.544 0-.334-.334-.545-.68-.545zm0 2.177c-.347 0-.68.21-.68.544 0 .334.333.544.68.544h7.905c.346 0 .68-.21.68-.544 0-.334-.334-.544-.68-.544zm-.013 2.19c-.346 0-.68.21-.68.544 0 .334.334.544.68.544h5.728c.347 0 .68-.21.68-.544 0-.334-.333-.545-.68-.545z", "ml": "M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"};
  // v650 — أيقونات التطبيقات الرسمية كاملة الألوان (ويكيميديا) مطابقة لأيقونات الهاتف
  const BRIMG = {"wa": "<svg preserveAspectRatio=\"xMidYMid meet\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 175.216 175.552\"><defs><linearGradient id=\"b\" x1=\"85.915\" x2=\"86.535\" y1=\"32.567\" y2=\"137.092\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#57d163\"/><stop offset=\"1\" stop-color=\"#23b33a\"/></linearGradient><filter id=\"a\" width=\"1.115\" height=\"1.114\" x=\"-.057\" y=\"-.057\" color-interpolation-filters=\"sRGB\"><feGaussianBlur stdDeviation=\"3.531\"/></filter></defs><path fill=\"#b3b3b3\" d=\"m54.532 138.45 2.235 1.324c9.387 5.571 20.15 8.518 31.126 8.523h.023c33.707 0 61.139-27.426 61.153-61.135.006-16.335-6.349-31.696-17.895-43.251A60.75 60.75 0 0 0 87.94 25.983c-33.733 0-61.166 27.423-61.178 61.13a60.98 60.98 0 0 0 9.349 32.535l1.455 2.312-6.179 22.558zm-40.811 23.544L24.16 123.88c-6.438-11.154-9.825-23.808-9.821-36.772.017-40.556 33.021-73.55 73.578-73.55 19.681.01 38.154 7.669 52.047 21.572s21.537 32.383 21.53 52.037c-.018 40.553-33.027 73.553-73.578 73.553h-.032c-12.313-.005-24.412-3.094-35.159-8.954zm0 0\" filter=\"url(#a)\"/><path fill=\"#fff\" d=\"m12.966 161.238 10.439-38.114a73.42 73.42 0 0 1-9.821-36.772c.017-40.556 33.021-73.55 73.578-73.55 19.681.01 38.154 7.669 52.047 21.572s21.537 32.383 21.53 52.037c-.018 40.553-33.027 73.553-73.578 73.553h-.032c-12.313-.005-24.412-3.094-35.159-8.954z\"/><path fill=\"url(#linearGradient1780)\" d=\"M87.184 25.227c-33.733 0-61.166 27.423-61.178 61.13a60.98 60.98 0 0 0 9.349 32.535l1.455 2.312-6.179 22.559 23.146-6.069 2.235 1.324c9.387 5.571 20.15 8.518 31.126 8.524h.023c33.707 0 61.14-27.426 61.153-61.135a60.75 60.75 0 0 0-17.895-43.251 60.75 60.75 0 0 0-43.235-17.929z\"/><path fill=\"url(#b)\" d=\"M87.184 25.227c-33.733 0-61.166 27.423-61.178 61.13a60.98 60.98 0 0 0 9.349 32.535l1.455 2.313-6.179 22.558 23.146-6.069 2.235 1.324c9.387 5.571 20.15 8.517 31.126 8.523h.023c33.707 0 61.14-27.426 61.153-61.135a60.75 60.75 0 0 0-17.895-43.251 60.75 60.75 0 0 0-43.235-17.928z\"/><path fill=\"#fff\" fill-rule=\"evenodd\" d=\"M68.772 55.603c-1.378-3.061-2.828-3.123-4.137-3.176l-3.524-.043c-1.226 0-3.218.46-4.902 2.3s-6.435 6.287-6.435 15.332 6.588 17.785 7.506 19.013 12.718 20.381 31.405 27.75c15.529 6.124 18.689 4.906 22.061 4.6s10.877-4.447 12.408-8.74 1.532-7.971 1.073-8.74-1.685-1.226-3.525-2.146-10.877-5.367-12.562-5.981-2.91-.919-4.137.921-4.746 5.979-5.819 7.206-2.144 1.381-3.984.462-7.76-2.861-14.784-9.124c-5.465-4.873-9.154-10.891-10.228-12.73s-.114-2.835.808-3.751c.825-.824 1.838-2.147 2.759-3.22s1.224-1.84 1.836-3.065.307-2.301-.153-3.22-4.032-10.011-5.666-13.647\"/></svg>", "tg": "<svg preserveAspectRatio=\"xMidYMid meet\" id=\"Livello_1\" data-name=\"Livello 1\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" viewBox=\"0 0 240 240\"><defs><linearGradient id=\"linear-gradient\" x1=\"120\" y1=\"240\" x2=\"120\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#1d93d2\"/><stop offset=\"1\" stop-color=\"#38b0e3\"/></linearGradient></defs><title>Telegram_logo</title><circle cx=\"120\" cy=\"120\" r=\"120\" fill=\"url(#linear-gradient)\"/><path d=\"M81.229,128.772l14.237,39.406s1.78,3.687,3.686,3.687,30.255-29.492,30.255-29.492l31.525-60.89L81.737,118.6Z\" fill=\"#c8daea\"/><path d=\"M100.106,138.878l-2.733,29.046s-1.144,8.9,7.754,0,17.415-15.763,17.415-15.763\" fill=\"#a9c6d8\"/><path d=\"M81.486,130.178,52.2,120.636s-3.5-1.42-2.373-4.64c.232-.664.7-1.229,2.1-2.2,6.489-4.523,120.106-45.36,120.106-45.36s3.208-1.081,5.1-.362a2.766,2.766,0,0,1,1.885,2.055,9.357,9.357,0,0,1,.254,2.585c-.009.752-.1,1.449-.169,2.542-.692,11.165-21.4,94.493-21.4,94.493s-1.239,4.876-5.678,5.043A8.13,8.13,0,0,1,146.1,172.5c-8.711-7.493-38.819-27.727-45.472-32.177a1.27,1.27,0,0,1-.546-.9c-.093-.469.417-1.05.417-1.05s52.426-46.6,53.821-51.492c.108-.379-.3-.566-.848-.4-3.482,1.281-63.844,39.4-70.506,43.607A3.21,3.21,0,0,1,81.486,130.178Z\" fill=\"#fff\"/></svg>", "ig": "<svg preserveAspectRatio=\"xMidYMid meet\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\"> <defs> <linearGradient id=\"b\"> <stop offset=\"0\" stop-color=\"#3771c8\"/> <stop stop-color=\"#3771c8\" offset=\".128\"/> <stop offset=\"1\" stop-color=\"#60f\" stop-opacity=\"0\"/> </linearGradient> <linearGradient id=\"a\"> <stop offset=\"0\" stop-color=\"#fd5\"/> <stop offset=\".1\" stop-color=\"#fd5\"/> <stop offset=\".5\" stop-color=\"#ff543e\"/> <stop offset=\"1\" stop-color=\"#c837ab\"/> </linearGradient> <radialGradient id=\"c\" cx=\"158.429\" cy=\"578.088\" r=\"65\" xlink:href=\"#a\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"matrix(0 -1.98198 1.8439 0 -1031.402 454.004)\" fx=\"158.429\" fy=\"578.088\"/> <radialGradient id=\"d\" cx=\"147.694\" cy=\"473.455\" r=\"65\" xlink:href=\"#b\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"matrix(.17394 .86872 -3.5818 .71718 1648.348 -458.493)\" fx=\"147.694\" fy=\"473.455\"/> </defs> <path fill=\"url(#c)\" d=\"M65.03 0C37.888 0 29.95.028 28.407.156c-5.57.463-9.036 1.34-12.812 3.22-2.91 1.445-5.205 3.12-7.47 5.468C4 13.126 1.5 18.394.595 24.656c-.44 3.04-.568 3.66-.594 19.188-.01 5.176 0 11.988 0 21.125 0 27.12.03 35.05.16 36.59.45 5.42 1.3 8.83 3.1 12.56 3.44 7.14 10.01 12.5 17.75 14.5 2.68.69 5.64 1.07 9.44 1.25 1.61.07 18.02.12 34.44.12 16.42 0 32.84-.02 34.41-.1 4.4-.207 6.955-.55 9.78-1.28 7.79-2.01 14.24-7.29 17.75-14.53 1.765-3.64 2.66-7.18 3.065-12.317.088-1.12.125-18.977.125-36.81 0-17.836-.04-35.66-.128-36.78-.41-5.22-1.305-8.73-3.127-12.44-1.495-3.037-3.155-5.305-5.565-7.624C116.9 4 111.64 1.5 105.372.596 102.335.157 101.73.027 86.19 0H65.03z\" transform=\"translate(1.004 1)\"/> <path fill=\"url(#d)\" d=\"M65.03 0C37.888 0 29.95.028 28.407.156c-5.57.463-9.036 1.34-12.812 3.22-2.91 1.445-5.205 3.12-7.47 5.468C4 13.126 1.5 18.394.595 24.656c-.44 3.04-.568 3.66-.594 19.188-.01 5.176 0 11.988 0 21.125 0 27.12.03 35.05.16 36.59.45 5.42 1.3 8.83 3.1 12.56 3.44 7.14 10.01 12.5 17.75 14.5 2.68.69 5.64 1.07 9.44 1.25 1.61.07 18.02.12 34.44.12 16.42 0 32.84-.02 34.41-.1 4.4-.207 6.955-.55 9.78-1.28 7.79-2.01 14.24-7.29 17.75-14.53 1.765-3.64 2.66-7.18 3.065-12.317.088-1.12.125-18.977.125-36.81 0-17.836-.04-35.66-.128-36.78-.41-5.22-1.305-8.73-3.127-12.44-1.495-3.037-3.155-5.305-5.565-7.624C116.9 4 111.64 1.5 105.372.596 102.335.157 101.73.027 86.19 0H65.03z\" transform=\"translate(1.004 1)\"/> <path fill=\"#fff\" d=\"M66.004 18c-13.036 0-14.672.057-19.792.29-5.11.234-8.598 1.043-11.65 2.23-3.157 1.226-5.835 2.866-8.503 5.535-2.67 2.668-4.31 5.346-5.54 8.502-1.19 3.053-2 6.542-2.23 11.65C18.06 51.327 18 52.964 18 66s.058 14.667.29 19.787c.235 5.11 1.044 8.598 2.23 11.65 1.227 3.157 2.867 5.835 5.536 8.503 2.667 2.67 5.345 4.314 8.5 5.54 3.054 1.187 6.543 1.996 11.652 2.23 5.12.233 6.755.29 19.79.29 13.037 0 14.668-.057 19.788-.29 5.11-.234 8.602-1.043 11.656-2.23 3.156-1.226 5.83-2.87 8.497-5.54 2.67-2.668 4.31-5.346 5.54-8.502 1.18-3.053 1.99-6.542 2.23-11.65.23-5.12.29-6.752.29-19.788 0-13.036-.06-14.672-.29-19.792-.24-5.11-1.05-8.598-2.23-11.65-1.23-3.157-2.87-5.835-5.54-8.503-2.67-2.67-5.34-4.31-8.5-5.535-3.06-1.187-6.55-1.996-11.66-2.23-5.12-.233-6.75-.29-19.79-.29zm-4.306 8.65c1.278-.002 2.704 0 4.306 0 12.816 0 14.335.046 19.396.276 4.68.214 7.22.996 8.912 1.653 2.24.87 3.837 1.91 5.516 3.59 1.68 1.68 2.72 3.28 3.592 5.52.657 1.69 1.44 4.23 1.653 8.91.23 5.06.28 6.58.28 19.39s-.05 14.33-.28 19.39c-.214 4.68-.996 7.22-1.653 8.91-.87 2.24-1.912 3.835-3.592 5.514-1.68 1.68-3.275 2.72-5.516 3.59-1.69.66-4.232 1.44-8.912 1.654-5.06.23-6.58.28-19.396.28-12.817 0-14.336-.05-19.396-.28-4.68-.216-7.22-.998-8.913-1.655-2.24-.87-3.84-1.91-5.52-3.59-1.68-1.68-2.72-3.276-3.592-5.517-.657-1.69-1.44-4.23-1.653-8.91-.23-5.06-.276-6.58-.276-19.398s.046-14.33.276-19.39c.214-4.68.996-7.22 1.653-8.912.87-2.24 1.912-3.84 3.592-5.52 1.68-1.68 3.28-2.72 5.52-3.592 1.692-.66 4.233-1.44 8.913-1.655 4.428-.2 6.144-.26 15.09-.27zm29.928 7.97c-3.18 0-5.76 2.577-5.76 5.758 0 3.18 2.58 5.76 5.76 5.76 3.18 0 5.76-2.58 5.76-5.76 0-3.18-2.58-5.76-5.76-5.76zm-25.622 6.73c-13.613 0-24.65 11.037-24.65 24.65 0 13.613 11.037 24.645 24.65 24.645C79.617 90.645 90.65 79.613 90.65 66S79.616 41.35 66.003 41.35zm0 8.65c8.836 0 16 7.163 16 16 0 8.836-7.164 16-16 16-8.837 0-16-7.164-16-16 0-8.837 7.163-16 16-16z\"/> </svg>", "fb": "<svg preserveAspectRatio=\"xMidYMid meet\" xmlns=\"http://www.w3.org/2000/svg\" xml:space=\"preserve\" viewBox=\"0 0 40 40\"> <linearGradient id=\"a\" x1=\"-277.375\" x2=\"-277.375\" y1=\"406.6018\" y2=\"407.5726\" gradientTransform=\"matrix(40 0 0 -39.7778 11115.001 16212.334)\" gradientUnits=\"userSpaceOnUse\"> <stop offset=\"0\" stop-color=\"#0062e0\"/> <stop offset=\"1\" stop-color=\"#19afff\"/> </linearGradient> <path fill=\"url(#a)\" d=\"M16.7 39.8C7.2 38.1 0 29.9 0 20 0 9 9 0 20 0s20 9 20 20c0 9.9-7.2 18.1-16.7 19.8l-1.1-.9h-4.4l-1.1.9z\"/> <path fill=\"#fff\" d=\"m27.8 25.6.9-5.6h-5.3v-3.9c0-1.6.6-2.8 3-2.8H29V8.2c-1.4-.2-3-.4-4.4-.4-4.6 0-7.8 2.8-7.8 7.8V20h-5v5.6h5v14.1c1.1.2 2.2.3 3.3.3 1.1 0 2.2-.1 3.3-.3V25.6h4.4z\"/> </svg>", "x": "<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"12\" fill=\"#000\"/><path fill=\"#fff\" transform=\"translate(5.50,6.13) scale(0.0433)\" d=\"m236 0h46l-101 115 118 156h-92.6l-72.5-94.8-83 94.8h-46l107-123-113-148h94.9l65.5 86.6zm-16.1 244h25.5l-165-218h-27.4z\"/></svg>", "ml": "<svg preserveAspectRatio=\"xMidYMid meet\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"52 42 88 66\"> <path fill=\"#4285f4\" d=\"M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6\"/> <path fill=\"#34a853\" d=\"M120 108h14c3.32 0 6-2.69 6-6V59l-20 15\"/> <path fill=\"#fbbc04\" d=\"M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2\"/> <path fill=\"#ea4335\" d=\"M72 74V48l24 18 24-18v26L96 92\"/> <path fill=\"#c5221f\" d=\"M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2\"/> </svg>", "sms": "<svg preserveAspectRatio=\"xMidYMid meet\" version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\"> <path fill=\"#86A9FF\" d=\"M58.639,123.429C26.222,123.429,0,95.767,0,61.714S26.222,0,58.639,0h61.008 c32.417,0,58.639,27.662,58.639,61.714s-26.222,61.714-58.639,61.714H58.639z\"/> <path fill=\"#578CFF\" d=\"M98.181,148.368V186c0,3.274-2.637,6-5.798,6c-1.547-0.011-3.022-0.651-4.087-1.773l-57.189-58.903 c-11.201-11.451-17.393-27.13-17.393-43.358c0-33.405,26.222-60.538,58.639-60.538h61.008c32.417,0,58.639,27.134,58.639,60.538 s-26.222,60.538-58.639,60.538H98.181V148.368z\"/> <path fill=\"#0057CC\" d=\"M58.354,123.429h61.155c32.493,0,58.776-28.303,58.776-63.147c0-4.125-0.398-8.105-1.056-12.089 c-10.697-12.799-26.283-20.763-43.587-20.763H72.49c-32.493,0-58.776,28.303-58.776,63.147c0,4.125,0.398,8.105,1.056,11.945 c10.697,12.799,26.283,20.907,43.587,20.907H58.354z\"/> </svg>", "sn": "<svg viewBox=\"-4 -4 32 32\"><circle cx=\"12\" cy=\"12\" r=\"16\" fill=\"#FFFC00\"/><path d=\"M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z\" fill=\"#fff\" stroke=\"#16161a\" stroke-width=\".7\"/></svg>"};
  const gsvg = (k) => BRIMG[k] || (BR[k]
    ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + BR[k] + '"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (GL[k] || ICON[k] || '') + '</svg>');
  // 🖼️ v640 — أمر عمران «صورة خاليّة»: واتساب لا يُظهر أيّ رابط صورةً نقيّة —
  //    يبني بطاقة معاينة + سطر دومين من عنده (لا يُخفى). الطريق الوحيد لصورة
  //    نقيّة: إرسال الملفّ نفسه (Web Share Level 2). كروم أندرويد يدعمه، فإن
  //    رفض المتصفّح (canShare=false) نرجع للرابط كما كان تمامًا — صفر خسارة.
  const fileOf = () => {
    const bl = toBlob(dataUrl);
    const ty = bl.type || 'image/png';
    const ext = ty === 'image/jpeg' ? '.jpg' : (ty === 'image/webp' ? '.webp' : '.png');
    return new File([bl], 'image-' + Date.now() + ext, { type: ty });
  };
  // 🩹 v642 — أمر عمران: الرابط ما زال يُرسَل. العيب في كودي: كنت أشترط
  //    canShare قبل الإرسال، ومقيس سابقًا (v625) أنّها ترجع false كذبًا في
  //    متصفّحات تدعم share بالملفّات فعلًا ⇒ يسقط الكود للرابط. الآن:
  //    أُرسل الملفّ بلا شرط، وألتقط الرفض، ولا أرسل رابطًا أبدًا — بدله
  //    تُحفظ الصورة في «التنزيلات» لتُرفَق يدويًّا. وسبب الرفض يُعلَن لا يُبلَع.
  let __shF = null;
  const fileOnce = () => {
    if(!__shF){ try{ __shF = fileOf(); }catch(e){ __swallow(e, 'fileOnce:app-09-attach#v642'); __shF = null; } }
    return __shF;
  };
  /* v-share-lazy (فحص ذاكرة جهاز المالك): الفحص كان يبني ملفّ الصورة الكامل (atob لعشرات الميغا) لكلّ صورة لحظة ظهور زرّها
     ويُبقيه في الذاكرة — ٤٧٢ م.ب في محادثة صور. canShare يحكم بالنوع لا بالمحتوى، فيُفحص بملفّ بايت واحد من النوع نفسه،
     والملفّ الحقيقيّ يُبنى عند النقر وحدها (shareFile/fileOnce)؛ إن تعذّر بناؤه حينها تُكمل المسارات البديلة كما كانت. */
  const filePossible = () => {
    try{
      const nv = navigator;
      if(typeof File !== 'function' || typeof nv.share !== 'function') return false;
      const ty = (String(dataUrl).match(/^data:([^;,]+)/) || [])[1] || 'image/png';
      const probe = new File([new Uint8Array(1)], 'image' + (ty === 'image/jpeg' ? '.jpg' : (ty === 'image/webp' ? '.webp' : '.png')), { type: ty });
      if(typeof nv.canShare === 'function'){ try{ if(nv.canShare({ files: [probe] })) return true; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:535'); /* guard-ok — canShare() may throw on some browsers */ } }
      return true;
    }catch(e){ __swallow(e, 'filePossible:app-09-attach#v642'); }
    return false;
  };
  const saveOpen = (t) => {
    let bl = null;
    try{ bl = toBlob(dataUrl); }catch(e){ __swallow(e, 'saveOpen:app-09-attach#v642'); }
    const nm = (t && t.n) ? t.n : omranAttachT('axAttachTheApp', 'التطبيق', 'the app');
    if(saveDl(bl)){
      note(omranAttachT('axAttachSavedAttachIn', 'حُفظت الصورة في «التنزيلات» — أرفقها في {app}', 'Saved to Downloads — attach it in {app}').replace('{app}', nm));
      return true;
    }
    hint(bl);
    return false;
  };
  const nativeBridgeShare = () => {
    try{
      if(typeof omranNativeBridge !== 'function' || !omranNativeBridge('omranShare')) return false;
      const bl = toBlob(dataUrl);
      if(!bl) return false;
      if(typeof msgDownloadBlob === 'function'){ msgDownloadBlob(bl, nmOf(bl)); return true; }
    }catch(e){ __swallow(e, 'bridgeShare:app-09-attach#v-share-bridge'); }
    return false;
  };
  /* غلاف WebView (تطبيق المتجر بلا جسر): روابط intent: لا تُنفَّذ فيه — نفتح ورقتنا فورًا بلا انتظار */
  const inWebView = () => { try{ const ua = navigator.userAgent || ''; return /\bwv\b/.test(ua) || /Version\/\d+\.\d+.*Chrome\//.test(ua) || !!window.OmranAndroidShare; }catch(e){ return false; } };
  const shareFile = (onFail) => {
    const nv = navigator;
    if(typeof File !== 'function' || typeof nv.share !== 'function') return false;
    const f = fileOnce();
    if(!f) return false;
    try{
      const pr = nv.share({ files: [f] });
      if(pr && pr.catch) pr.catch((e) => {
        if(e && e.name === 'AbortError') return;
        __why = 'file:' + ((e && (e.name || e.message)) || '?');
        __swallow(e, 'shareFile:app-09-attach#v642');
        note(omranAttachT('axAttachBrowserRefused', 'رفض المتصفّح إرسال الملفّ', 'Browser refused the file') + ' — ' + ((e && (e.name || e.message)) || '?'));
        if(typeof onFail === 'function') onFail();
      });
      return true;
    }catch(e){
      __swallow(e, 'shareFile:app-09-attach#v642');
      try{ note(omranAttachT('axAttachBrowserRefused', 'رفض المتصفّح إرسال الملفّ', 'Browser refused the file') + ' — ' + ((e && (e.name || e.message)) || '?')); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:579'); /* guard-ok — cleanup, intentional */ }
    }
    return false;
  };
  let shUrl = '', shBusy = null, __shW = 0, __shH = 0, __why = '';
  // v653 — نسخ الصورة تلقائيًّا للحافظة على متصفّحات بلا Web Share (هواوي):
  //    المستخدم يلصقها في واتساب فتصل صورةً لا رابطًا. الحافظة تضمن PNG فقط.
  const pngBlob = () => new Promise((res, rej) => {
    try{
      const bl = toBlob(dataUrl);
      if((bl.type || '') === 'image/png'){ res(bl); return; }
      const im = new Image();
      im.onload = () => {
        try{
          const c = document.createElement('canvas');
          c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
          c.getContext('2d').drawImage(im, 0, 0);
          c.toBlob((o) => { if(o) res(o); else rej(new Error('toBlob')); }, 'image/png');
        }catch(e){ rej(e); }
      };
      im.onerror = () => rej(new Error('img-load'));
      im.src = dataUrl;
    }catch(e){ rej(e); }
  });
  const autoCopy = () => {
    try{
      if(!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem)) return Promise.resolve(false);
      // Safari: الـ Promise يُمرّر داخل ClipboardItem لا قبله — وإلّا ضاع إذن النقرة
      return navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob() })])
        .then(() => true).catch((e) => { __swallow(e, 'autoCopy:app-09-attach#v653'); return false; });
    }catch(e){ __swallow(e, 'autoCopy:app-09-attach#v653'); return Promise.resolve(false); }
  };
  const cpTxt = (t) => {
    try{ if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t); return true; } }catch(e){ __swallow(e, 'cpTxt:app-09-attach#v627'); }
    try{
      const ta = document.createElement('textarea'); ta.value = t;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      return true;
    }catch(e){ __swallow(e, 'cpTxt:app-09-attach#v627'); }
    return false;
  };
  const shrink = (du) => new Promise((res) => {
    try{
      const im = new Image();
      im.onload = () => {
        try{
          const M = 1600, w0 = im.naturalWidth || im.width, h0 = im.naturalHeight || im.height;
          const k = Math.min(1, M / Math.max(w0 || 1, h0 || 1));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round((w0 || 1) * k)); c.height = Math.max(1, Math.round((h0 || 1) * k));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          __shW = c.width; __shH = c.height; // v649 — أبعاد للمعاينة الكبيرة
          res(c.toDataURL('image/jpeg', 0.9));
        }catch(e){ __swallow(e, 'shrink:app-09-attach#v627'); res(du); }
      };
      im.onerror = () => res(du);
      im.src = du;
    }catch(e){ __swallow(e, 'shrink:app-09-attach#v627'); res(du); }
  });
  const upload = () => {
    if(shUrl) return Promise.resolve(shUrl);
    if(shBusy) return shBusy;
    shBusy = (async () => {
      try{
        const du = await shrink(dataUrl);
        const i = du.indexOf(',');
        const r = await fetch('/api/media?action=img', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: du.slice(i + 1), mime: (du.slice(5).split(';')[0] || 'image/jpeg'), w: __shW || undefined, h: __shH || undefined, token: (typeof authGet === 'function' ? (authGet('aiapp_auth_token') || '') : '') }) /* v-share-guard: الرفع برمز الجلسة */
        });
        const j = await r.json();
        if(j && j.url) shUrl = location.origin + j.url;
      }catch(e){ __swallow(e, 'upload:app-09-attach#v627'); }
      shBusy = null;
      return shUrl;
    })();
    return shBusy;
  };
  const sheetCss = () => {
    if(document.getElementById('oShCss')) return;
    const st = document.createElement('style'); st.id = 'oShCss';
    st.textContent = '.oShOv{position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.58);display:flex;align-items:flex-end;justify-content:center}'
      + '.oShSh{width:100%;max-width:520px;background:#15171b;color:#f1f2f4;border:1px solid rgba(255,255,255,.09);border-bottom:0;border-radius:20px 20px 0 0;padding:16px 16px 20px;box-shadow:0 -20px 60px rgba(0,0,0,.55);animation:oShUp .2s ease}'
      + '@keyframes oShUp{from{transform:translateY(24px);opacity:.3}to{transform:none;opacity:1}}'
      + '.oShHd{display:flex;align-items:center;justify-content:space-between;font-size:16px;font-weight:600;margin:0 2px 4px}'
      + '.oShX{background:0;border:0;color:inherit;opacity:.65;font-size:15px;cursor:pointer;padding:4px 6px;font-family:inherit}'
      + '.oShS{font-size:12px;opacity:.55;margin:0 2px 13px}'
      + '.oShGr{display:grid;grid-template-columns:repeat(4,1fr);gap:15px 4px;margin-bottom:15px}'
      + '.oShT{display:flex;flex-direction:column;align-items:center;gap:7px;background:0;border:0;padding:0;color:inherit;font-family:inherit;font-size:11.5px;cursor:pointer}'
      + '.oShT i{display:inline-flex;align-items:center;justify-content:center;width:52px;height:52px;border-radius:999px;background:rgba(255,255,255,.085);border:1px solid rgba(255,255,255,.07);transition:transform .12s}'
      + '.oShT i svg{width:24px;height:24px}'
      + '.oShT i svg[preserveAspectRatio],.oShT i svg[viewBox]{width:46px;height:46px;border-radius:12px}'
      + '.oShT:active i{transform:scale(.92)}'
      + '.oShAc{display:grid;gap:8px;border-top:1px solid rgba(255,255,255,.08);padding-top:13px}'
      + '.oShA{display:flex;align-items:center;gap:11px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07);border-radius:13px;color:inherit;font-family:inherit;font-size:14.5px;padding:12px 14px;cursor:pointer;text-align:start}'
      + '.oShA svg{width:20px;height:20px;flex:none;opacity:.85}'
      + '.oShA:active{transform:scale(.99)}'
      + 'html[data-mode="light"] .oShSh{background:#fff;color:#14161a;border-color:rgba(0,0,0,.1)}'
      + 'html[data-mode="light"] .oShT i,html[data-mode="light"] .oShA{background:rgba(0,0,0,.045);border-color:rgba(0,0,0,.085)}';
    document.head.appendChild(st);
  };
  const openSheet = () => {
    sheetCss();
    try{ if(!filePossible()) upload(); }catch(e){ __swallow(e, 'preupload:app-09-attach#v643'); }
    const ov = document.createElement('div'); ov.className = 'oShOv';
    const sh = document.createElement('div'); sh.className = 'oShSh';
    ov.appendChild(sh);
    const esc = (e) => { if(e.key === 'Escape') close(); };
    const close = () => { try{ ov.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:688'); /* guard-ok — cleanup: remove overlay */ } document.removeEventListener('keydown', esc); };
    ov.onclick = (e) => { if(e.target === ov) close(); };
    document.addEventListener('keydown', esc);
    const hd = document.createElement('div'); hd.className = 'oShHd';
    hd.innerHTML = '<span>' + omranAttachT('axAttachSendImage', 'إرسال الصورة', 'Send image') + '</span>';
    const xb = document.createElement('button'); xb.type = 'button'; xb.className = 'oShX';
    xb.textContent = omranAttachT('closeTitle', 'إغلاق', 'Close'); xb.onclick = close; hd.appendChild(xb);
    sh.appendChild(hd);
    const stx = document.createElement('p'); stx.className = 'oShS';
    stx.textContent = filePossible()
      ? omranAttachT('axAttachSentAsFile', 'تُرسَل الصورة ملفًّا — بلا رابط ولا بطاقة', 'Sent as a file — no link, no card')
      : omranAttachT('axAttachSentAsLink', 'سيُرسَل رابط الصورة مباشرةً للتطبيق الذي تختاره', 'A direct image link will be sent to the app you pick');
    sh.appendChild(stx);
    /* v-share-bridge: سطر التشخيص (no-share-api • Chrome …) أُزيل من ورقة المستخدم — أدّى غرضه */
    const gr = document.createElement('div'); gr.className = 'oShGr'; sh.appendChild(gr);
    const go = (t) => {
      // v643 — الملفّ أوّلًا إن أمكن؛ وإلّا نرسل رابط الصورة مباشرةً لتطبيق
      //    الوجهة (wa.me / mailto...) بدل حفظها كتنزيل — التنزيل صار آخر حلّ.
      if(filePossible()){ if(shareFile(() => saveOpen(t))){ close(); return; } saveOpen(t); return; }
      if(t.copy){
        if(shUrl){ if(cpTxt(shUrl)) note(t.copy); else saveOpen(t); close(); return; }
        upload().then((u) => { if(u && cpTxt(u)) note(t.copy); else saveOpen(t); });
        close(); return;
      }
      if(t.u){
        if(shUrl){ try{ window.open(t.u(shUrl), '_blank'); close(); return; }catch(e){ __swallow(e, 'go:app-09-attach#v643'); } }
        else {
          let w = null; try{ w = window.open('', '_blank'); }catch(e){ __swallow(e, 'go:app-09-attach#v643'); }
          upload().then((u) => {
            if(u){ if(w){ try{ w.location = t.u(u); return; }catch(e){ __swallow(e, 'go:app-09-attach#v643'); } } try{ window.open(t.u(u), '_blank'); return; }catch(e){ __swallow(e, 'go:app-09-attach#v643'); } }
            try{ if(w) w.close(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:718'); /* guard-ok — cleanup popup ref */ }
            saveOpen(t);
          });
          close(); return;
        }
      }
      saveOpen(t);
    };
    APPS.forEach((t) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'oShT';
      b.innerHTML = '<i>' + gsvg(t.g) + '</i><span>' + t.n + '</span>';
      // v650 — الشعار الرسمي يحمل ألوانه بنفسه؛ بلا خلفية ملونة مرسومة
      if(BRIMG[t.g]){ const ic = b.querySelector('i'); ic.style.background = 'transparent'; ic.style.borderColor = 'transparent'; }
      else if(t.c){ const ic = b.querySelector('i'); ic.style.background = t.c; ic.style.borderColor = 'transparent'; ic.style.color = t.fg || '#fff'; }
      b.setAttribute('aria-label', t.n);
      b.onclick = () => go(t);
      gr.appendChild(b);
    });
    const ac = document.createElement('div'); ac.className = 'oShAc'; sh.appendChild(ac);
    const act = (label, ic, fn) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'oShA';
      b.innerHTML = gsvg(ic) + '<span>' + label + '</span>';
      b.onclick = () => fn(b);
      ac.appendChild(b);
      return b;
    };
    act(omranAttachT('axAttachShareDevice', 'مشاركة عبر تطبيقات الجهاز', 'Share via device apps'), 'share', () => {
      if(nativeBridgeShare()){ close(); return; }
      // v642 — الملفّ فقط. إن رفضه المتصفّح تُحفظ الصورة — لا يُشارَك رابط.
      if(shareFile(() => saveOpen(null))){ close(); return; }
      saveOpen(null);
    });
    act(omranAttachT('sheetCopyLink', 'نسخ رابط الصورة', 'Copy image link'), 'lnk', () => {
      const run = (l) => { if(l && cpTxt(l)) note(omranAttachT('sheetCopied', 'نُسخ الرابط', 'Link copied')); else note(omranAttachT('axAttachLinkFailed', 'تعذّر تحضير الرابط', 'Could not prepare the link')); };
      if(shUrl) run(shUrl); else upload().then(run);
    });
    act(omranAttachT('axAttachDownloadImage', 'تنزيل الصورة', 'Download image'), 'dl', () => {
      let bl = null;
      try{ bl = toBlob(dataUrl); }catch(e){ __swallow(e, 'dl:app-09-attach#v627'); }
      if(saveDl(bl)){ note(omranAttachT('sheetDlDesktop', 'حُفظت الصورة في «التنزيلات»', 'Saved to Downloads')); close(); return; }
      hint(bl);
    });
    act(omranAttachT('sheetCopyImg', 'نسخ الصورة', 'Copy image'), 'img', (b) => {
      let bl = null;
      try{ bl = toBlob(dataUrl); }catch(e){ __swallow(e, 'cpimg:app-09-attach#v627'); }
      copyImg(b, bl);
    });
    // v653 — أندرويد بمتصفّح بلا Web Share: زرّ يفتح الصفحة في كروم حيث
    //    قائمة النظام الحقيقية تعمل كاملة (نشاط كروم يعلن BROWSABLE).
    try{
      if(/android/i.test(navigator.userAgent || '') && typeof navigator.share !== 'function' && !inWebView()){
        act(omranAttachT('axAttachOpenChrome', 'فتح الموقع في متصفّح كروم', 'Open in Chrome'), 'share', () => {
          const u = new URL(location.href); u.hash = '';
          const tg = u.host + u.pathname + u.search;
          location.href = 'intent://' + tg + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(u.href) + ';end';
        });
      }
    }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:775'); /* guard-ok — overlay close cleanup */ }
    document.body.appendChild(ov);
  };
  // 🔄 زر «نسخة ثانية» أُزيل من فوق الصورة (طلب المالك ٦ سبتمبر: كان يغطّي نصّ
  //    الصورة نفسها). window.omranAnotherVersion تبقى متاحة برمجيًا بلا زرّ.
  // v-img-buttons-off (طلب المالك ٢٠ سبتمبر: «فيه كلمتين تعديل وترقية الصورة احذفهم نهائي»):
  //    زرّا «تعديل» و«دقّة أعلى» فوق الصورة حُذفا نهائيًّا. الترقية التلقائية (sendImg في
  //    maha-image.js لكل ناتج دون 2K) لم تُمَسّ — هي خادميّة بلا زرّ ولا تكلفة إضافية.
  // 📤 v635 — أمر عمران «زرّ الإرسال حطه هني جنبهم»: الإرسال يسكن شريط أزرار
  // الرسالة نفسه (بعد النسخ/الإعجاب) بنفس شكلهم وحجمهم.
  // رسالة الصورة بلا نصّ لا تبني شريطًا ⇒ أُنشئ شريطًا بنفس الصنف.
  // 🩹 v636 — تصحيح v635: شريط أزرار الرسالة **أخٌ** للفقاعة لا ابنٌ لها
  //    (app-04-i18n-state: bubbleCol ← [الفقاعة, msgActionBar]) ⇒ البحث داخل
  //    الفقاعة يعيد null فيُبنى صفٌّ وحيد فوق الشريط. الآن أبحث في الأب أوّلًا،
  //    ولا أبني صفًّا بديلًا إلّا إن لم يوجد شريط أصلًا (صورة بلا نصّ).
  const findBar = (mb) => {
    const p = mb.parentNode;
    if(p && p.children){
      for(let i = 0; i < p.children.length; i++){
        const c = p.children[i];
        if(c !== mb && c.classList && c.classList.contains('msgActionBar')) return c;
      }
    }
    return mb.querySelector ? mb.querySelector('.msgActionBar') : null;
  };
  const mountSend = (last) => {
    const mb = wrap.closest && wrap.closest('.msg');
    if(!mb || mb.__oSendMounted) return;
    const abar = findBar(mb);
    if(!abar && !last) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'oSendOut';
    b.title = omranAttachT('axAttachSendImage', 'إرسال الصورة', 'Send image');
    b.setAttribute('aria-label', b.title);
    b.innerHTML = svg('share');
    b.onclick = (e) => {
      if(e && e.stopPropagation) e.stopPropagation();
      /* v-share-sheet (المالك ٧ نوفمبر: نافذة يوتيوب في كلّ التطبيق): النافذة الموحّدة (app-45) أوّلًا — دوائر التطبيقات بالرابط العامّ
         (يُرفع عند الفتح إن لم يكن جاهزًا)، و«المزيد» على الهاتف ورقته بالملفّ نفسه (أو جسر الغلاف)، والتنزيل ونسخ الصورة دائرتان. */
      if(typeof window.omranShareSheet === 'function'){
        let bl0 = null;
        try{ bl0 = toBlob(dataUrl); }catch(err){ __swallow(err, 'sheet:app-09-attach#v-share-sheet'); }
        window.omranShareSheet({ url: shUrl || '', getUrl: shUrl ? undefined : upload, file: fileOnce(),
          mailSubject: omranAttachT('axAttachMailSubject', 'صورة', 'Image'),
          extras: [
            { label: omranAttachT('axAttachDownloadImage', 'تنزيل الصورة', 'Download image'), icon: 'download', onClick: (close, say) => { if(saveDl(bl0)) say(omranAttachT('sheetDlDesktop', 'حُفظت الصورة في «التنزيلات»', 'Saved to Downloads')); else hint(bl0); } },
            { label: omranAttachT('sheetCopyImg', 'نسخ الصورة', 'Copy image'), icon: 'copy', onClick: () => copyImg(b, bl0) },
          ] });
        return;
      }
      /* v-share-bridge (صورة المالك ٤ سبتمبر: «share-api:no» داخل تطبيق المتجر): غلاف المتجر
         (أندرويد/آيفون) بلا navigator.share لكنه يوفّر جسر omranShare — ورقة مشاركة النظام
         الحقيقية بالملف نفسه. المسار الأول قبل أي شيء. */
      if(nativeBridgeShare()) return;
      // v646 — أمر عمران: زرّ الإرسال يفتح ورقة النظام (تطبيقات الجهاز الحقيقية)
      //    مباشرةً — الملفّ إن أمكن، وإلّا الرابط. ورقتنا تبقى حلًّا أخيرًا فقط.
      if(filePossible() && shareFile(() => openSheet())) return;
      if(navigator.share){
        // v648 — الرابط يُجهَّز مسبقًا فتُطلب ورقة النظام داخل نقرة المستخدم نفسها؛
        //    الانتظار بعد النقرة كان يُفقد إذن الإيماءة فترتدّ ورقتنا كأن شيئًا لم يتغيّر.
        if(shUrl){
          try{
            const pr0 = navigator.share({ title: 'om ai', url: shUrl });
            if(pr0 && pr0.catch) pr0.catch((err) => {
              if(err && err.name === 'AbortError') return;
              __why = 'url:' + ((err && (err.name || err.message)) || '?');
              __swallow(err, 'nativeShare:app-09-attach#v648');
              openSheet();
            });
            return;
          }catch(err){ __swallow(err, 'nativeShare:app-09-attach#v648'); }
        }
        upload().then((u) => {
          if(!u){ __why = 'upload-failed'; openSheet(); return; }
          try{
            const pr = navigator.share({ title: 'om ai', url: u });
            if(pr && pr.catch) pr.catch((err) => {
              if(err && err.name === 'AbortError') return;
              __why = 'url:' + ((err && (err.name || err.message)) || '?');
              __swallow(err, 'nativeShare:app-09-attach#v646');
              openSheet();
            });
          }catch(err){ __why = 'url-sync:' + ((err && (err.name || err.message)) || '?'); __swallow(err, 'nativeShare:app-09-attach#v646'); openSheet(); }
        });
        return;
      }
      // v647 — متصفّحات بلا navigator.share (متصفّح هواوي مثلًا): نفتح ورقة
      //    النظام عبر intent أندرويد؛ إن حُجب الانتقال تنفتح ورقتنا بعد ثانية.
      const tryIntent = (u) => {
        try{
          if(!/android/i.test(navigator.userAgent || '') || inWebView()) return false;
          setTimeout(() => { try{ if(!document.hidden) openSheet(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:866'); /* guard-ok — delayed openSheet, suppress if dismissed */ } }, 1200);
          location.href = 'intent:#Intent;action=android.intent.action.SEND;type=text/plain;S.android.intent.extra.TEXT=' + encodeURIComponent(u) + ';end';
          return true;
        }catch(err){ __swallow(err, 'intentShare:app-09-attach#v647'); }
        return false;
      };
      __why = 'no-share-api';
      // v653 — قبل فتح ورقتنا: انسخ الصورة نفسها للحافظة ليلصقها المستخدم صورةً
      try{ autoCopy().then((ok) => { if(ok) note(omranAttachT('axAttachImgAutoCopied', 'نُسخت الصورة تلقائيًّا — الصقها داخل المحادثة بعد فتح التطبيق', 'Image copied — paste it after opening the app')); }); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:874'); /* guard-ok — cleanup, intentional */ }
      if(shUrl){ if(tryIntent(shUrl)) return; openSheet(); return; }
      upload().then((u) => { if(u && tryIntent(u)) return; openSheet(); });
    };
    if(abar) abar.appendChild(b);
    else {
      const nb = document.createElement('div'); nb.className = 'msgActionBar oSendBar';
      nb.appendChild(b);
      if(mb.parentNode) mb.parentNode.appendChild(nb); else mb.appendChild(nb);
    }
    mb.__oSendMounted = 1;
    // v648 — تجهيز رابط المشاركة فور ظهور الزرّ حتى تكون النقرة فوريّة
    try{ if(navigator.share && !filePossible()) upload(); }catch(err){ __swallow(err, 'prewarm:app-09-attach#v648'); }
  };
  setTimeout(() => mountSend(false), 0);
  setTimeout(() => mountSend(false), 200);
  setTimeout(() => mountSend(true), 800);
  wrap.classList.add('oImgBox');
  // 🧊 v583 — الصورة تعيش داخل صندوق المحادثة، لا سابحة خارجه (أمر عمران).
  // وقت الاستدعاء يكون العنصر خارج شجرة الصفحة ⇒ closest = null، فيلزم وسم مؤجَّل.
  const __markBox = () => { try{ const __mb = wrap.closest && wrap.closest('.msg.assistant'); if(__mb) __mb.classList.add('oImgMsg'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:894'); /* guard-ok — DOM query, element may be detached */ } };
  __markBox(); setTimeout(__markBox, 0);
  wrap.style.position = 'relative'; wrap.__imgTools = 1;
  try{
    const im = wrap.querySelector('img');
    const r = im ? getComputedStyle(im).borderRadius : '';
    // 🔓 v635 — overflow:hidden كان يقصّ صفّ «تعديل» تحت الصورة. الصورة نفسها
    //    تحمل border-radius من CSS ⇒ لا حاجة لقصّ الحاوية.
    if(r && r !== '0px'){ wrap.style.borderRadius = r; }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:903'); /* guard-ok — style cleanup */ }
};

function readFileAsDataUrl(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Downscale + recompress an image before it ever touches localStorage or the
// network. Phone photos can be 3-10MB, which blows past localStorage quotas
// and provider payload limits, silently killing the whole send. We cap the
// longest side at 1280px and re-encode as JPEG (unless it's a PNG with
// transparency, which we keep as PNG) at moderate quality.
/* v-img-fast (شكوى المالك: «الكينج HTTP 400» مع صورة + «المحادثة أسرع»):
   كانت الصورة حتى 3.5MB تمر خامًا — رفعها على شبكة الجوال ياخذ دقيقة كاملة
   قبل أن يبدأ الرد، وقد تتجاوز حدود مزوّد الرؤية فيرد 400 ويضيع وقت التحويل.
   والموثّق أن كلود يصغّر أي صورة أطول من ~1568px على خادمه أصلًا — فالإرسال
   الأكبر هدر محض بلا أي مكسب جودة عند النموذج. 1568px + JPEG 85% تعطي نفس
   ما يراه النموذج بحجم ~200-400KB بدل عدة ميغا. */
/* v-edit-pro (قرار المالك ٢٠ سبتمبر): المصدر كان يُضغط عند الرفع إلى 1568px بجودة 0.85 فتضيع حواف الحروف قبل أن يصل
   المحرّك. الآن: تمرير بلا إعادة ترميز حتّى 1.5MB، و2048px بجودة 0.92 لما فوقها (≈ 1–2MB، تحت حدّ Vercel 4.5MB). */
const IMAGE_MAX_DIMENSION = 2048;
const IMAGE_JPEG_QUALITY = 0.92;
const IMAGE_PASSTHROUGH_BYTES = 1536 * 1024; // send as-is, zero re-encode
// v381: نسخة مضغوطة للمزامنة بين الأجهزة (400px, JPEG 40%)
const SERVER_THUMB_MAX = 400;
const SERVER_THUMB_QUALITY = 0.4;
function makeServerThumb(dataUrl){
  return new Promise(function(resolve){
    try{
      var img = new Image();
      img.onload = function(){
        try{
          var w = img.width, h = img.height;
          var scale = Math.min(1, SERVER_THUMB_MAX / Math.max(w, h));
          w = Math.round(w * scale); h = Math.round(h * scale);
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', SERVER_THUMB_QUALITY));
        }catch(e){ resolve(''); }
      };
      img.onerror = function(){ resolve(''); };
      img.src = dataUrl;
    }catch(e){ resolve(''); }
  });
}
window.makeServerThumb = makeServerThumb;
function resizeImageFile(file){
  return new Promise((resolve, reject) => {
    // Small enough: pass through untouched for perfect color fidelity
    if (file.size <= IMAGE_PASSTHROUGH_BYTES && (file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp')){
      const fr = new FileReader();
      fr.onload = () => {
        // v-visual-assist: الأبعاد الأصلية مطلوبة لكشف لقطات الشاشة حتى في مسار التمرير
        try{
          const im = new Image();
          im.onload = () => resolve({ dataUrl: fr.result, mime: file.type, width: im.naturalWidth || im.width, height: im.naturalHeight || im.height });
          im.onerror = () => resolve({ dataUrl: fr.result, mime: file.type });
          im.src = fr.result;
        }catch(_e){ resolve({ dataUrl: fr.result, mime: file.type }); }
      };
      fr.onerror = reject;
      fr.readAsDataURL(file);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try{
        let { width, height } = img;
        const __ow = width, __oh = height;
        const scale = Math.min(1, IMAGE_MAX_DIMENSION / Math.max(width, height));
        width = Math.round(width * scale);
        height = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const keepPng = file.type === 'image/png' || file.type === 'image/gif';
        const mime = keepPng ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mime, keepPng ? undefined : IMAGE_JPEG_QUALITY);
        URL.revokeObjectURL(url);
        resolve({ dataUrl, mime, width: __ow, height: __oh });
      }catch(err){
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image load failed')); };
    img.src = url;
  });
}
function readFileAsText(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

/* v-attach-picker-v2 (فيديو المالك ١٧ سبتمبر: يختار صورة من منتقي النظام،
   يضغط «تم»، يرجع للتطبيق، والصندوق فاضٍ تمامًا — لا صورة ولا خطأ):
   الشبكة السابقة كانت تعتمد على حدث window «focus» وفحص واحد بعد 500ms.
   داخل غلاف أندرويد الأصلي (WebView) منتقي الملفات يُدار عبر
   onShowFileChooser الأصلي — الـwindow لا «يفقد التركيز» فعليًا من منظور
   DOM فحدث focus لا يصل إطلاقًا، فالشبكة كانت معطّلة كليًا في هذا الغلاف
   تحديدًا (لا حدث change من العارض ولا حدث focus يشغّل الفحص البديل).
   الحل: مراقبة مباشرة بلا اعتماد على أي حدث — فحص input.files كل 350ms
   لعشرين ثانية بعد كل ضغطة على أزرار الرفع، تلتقط الملف مهما كان الغلاف
   أو العارض. تعمل مع أو بدون أي حدث آخر، فهي شبكة أمان شاملة. */
/* v-attach-huawei (فيديو المالك ٢٠ سبتمبر — حزمة هواوي: المنتقي يفتح، يختار صورة،
   يضغط «تم»، ويرجع بلا شيء رغم v2/v3): على أجهزة هواوي/HarmonyOS/Honor — وحزمة
   المتجر التي تحمل علم store-safe — يُفتح المنتقي بلا multiple: وضع الاختيار
   المتعدّد في معرض هواوي يعيد النتيجة بصيغة لا تصل إلى input.files، فيختار
   المستخدم صورة واحدة في كلّ مرّة (ويعيد «إرفاق» للثانية). وكلّ فشل صامت
   (لا ملفّ خلال ٢٠ ثانية، أو فشل قراءة ملفّ وصل) يُبلَّغ إلى سجلّ أخطاء
   العميل ليُقرأ من تقرير client-errors بدل التخمين من فيديو. */
function omranPickSingle(){
  try{
    if(document.documentElement.classList.contains('store-safe')) return true;
    return /HUAWEI|HarmonyOS|HONOR|HuaweiBrowser|HMSCore/i.test(navigator.userAgent || '');
  }catch(e){ return false; /* guard-ok — بلا كشف يبقى الاختيار المتعدّد كما كان */ }
}
function omranPickerPrep(input){
  try{ if(input && omranPickSingle() && input.hasAttribute('multiple')) input.removeAttribute('multiple'); }
  catch(e){ __swallow(e, 'attach:prep'); }
}
function omranPickerDiag(kind, input, err){
  try{
    const n = (input && input.files) ? input.files.length : -1;
    const msg = 'attach-picker ' + kind + ': #' + ((input && input.id) || '?') + ' multiple=' + !!(input && input.multiple)
      + ' files=' + n + (input ? ' cancel-evt=' + ('oncancel' in input) : '') + (err ? ' — ' + String((err && err.message) || err).slice(0, 160) : '');
    fetch('/api/system?action=client-errors', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg, source: 'attach-picker', line: 0, col: 0, stack: '', url: location.pathname, ua: navigator.userAgent,
        build: (typeof window.__omranBuild === 'function') ? window.__omranBuild() : '' }) })
      .catch((e) => { __swallow(e, 'attach:diag'); });
  }catch(e){ __swallow(e, 'attach:diag'); }
}
/* v-attach-nofalse (تنبيه المالك ٢٣ سبتمبر: «attach-picker timeout … files=0» مرّتين
   بين أخطاء المستخدمين): بلاغ «timeout» كان يُرسَل بعد ٢٠ ثانية من النقر مهما حدث —
   (١) المستخدم ألغى المنتقي، (٢) بقي في المعرض أكثر من ٢٠ ثانية يختار (فتوقّف المراقب
   ثمّ وصلت الصورة بـchange سليمة)، (٣) change سبق المراقب فاستوعب الملفّ ومسح
   input.value قبل الفحص التالي. الثلاث نجاح أو إلغاء لا عطل. الآن: المراقب لا يعدّ
   الوقت والمنتقي مفتوح؛ change بملفّات أو cancel يُنهيانه بصمت؛ والبلاغ «no-file»
   فقط إن عاد المستخدم للصفحة (focus/visible) ومرّت ٨ ثوانٍ بلا ملفّ ولا change ولا
   cancel — وهي الحالة الوحيدة المريبة فعلًا (معرض هواوي). حدّ أقصى ٥ دقائق بلا بلاغ. */
function omranWatchFilePicker(input, onFiles){
  let handled = false, total = 0, returnedAt = 0;
  const stop = () => {
    handled = true;
    clearInterval(iv);
    window.removeEventListener('focus', onReturn);
    document.removeEventListener('visibilitychange', onVis);
    if(input){ input.removeEventListener('change', onChange); input.removeEventListener('cancel', stop); }
  };
  const take = () => {
    if(handled) return;
    const files = Array.from((input && input.files) || []);
    if(!files.length) return;
    stop();
    /* v-attach-picker-v3: مسح input.value يُؤجَّل حتى تنتهي القراءة فعلًا.
       قراءة الملفّ مؤجَّلة (FileReader/createObjectURL بعد await)، ومسح
       القيمة يفصل الملفّ عن مصدره في غلاف أندرويد (content:// — نفس فخّ
       v405)، فكانت القراءة تفشل بصمت ويبقى الشريط فاضيًا. مسار حدث
       change كان ينتظر (await) قبل المسح؛ المراقب كان يمسح فورًا. */
    Promise.resolve(onFiles(files))
      .catch((e) => { __swallow(e, 'attach:picker'); omranPickerDiag('ingest-failed', input, e); })
      .then(() => { try{ input.value = ''; }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:1077'); /* guard-ok — cleanup */ } });
  };
  const onReturn = () => { take(); if(!handled && !returnedAt) returnedAt = Date.now(); };
  const onVis = () => { if(document.visibilityState === 'visible') onReturn(); };
  /* change بملفّات: معالجه الخاصّ يستوعبها ويمسح القيمة بعد القراءة — المراقب يتوقّف
     فقط، ولا يمسح هو input.value أثناء قراءة المعالج (فخّ v3). */
  const onChange = () => { if(input && input.files && input.files.length) stop(); };
  const iv = setInterval(() => {
    take();
    if(handled) return;
    if(++total > 857){ stop(); return; } // ٥ دقائق: لا نعرف شيئًا — لا بلاغ
    if(returnedAt && Date.now() - returnedAt > 8000){ stop(); omranPickerDiag('no-file', input); }
  }, 350);
  window.addEventListener('focus', onReturn);
  document.addEventListener('visibilitychange', onVis);
  if(input){ input.addEventListener('change', onChange); input.addEventListener('cancel', stop); }
}
let __attachHandled = false;
/* v-attach-huawei-more («استوى لكن صورة وحدة وحدة، على الأقلّ ٥»): على أجهزة
   الاختيار المفرد يفتح المنتقي من زرّ «إرفاق» ومن شريحة «＋ صورة أخرى» في شريط
   المرفقات — نقرة واحدة لكلّ صورة إضافيّة (نقرة المستخدم شرط لفتح المنتقي؛
   لا يمكن فتحه تلقائيًّا بعد وصول الصورة). */
function omranOpenAttachPicker(){
  __attachHandled = false;
  const input = $('#attachInput');
  omranPickerPrep(input);
  input.click();
  omranWatchFilePicker(input, (files) => { if(!__attachHandled){ __attachHandled = true; return omranIngestFiles(files); } });
}
$('#btnAttach').onclick = omranOpenAttachPicker;

// ---- Emoji picker ----
const EMOJI_LIST = [
  '😀','😁','😂','🤣','😊','😇','🙂','🙃','😉','😍','🥰','😘','😗','😙','😚','😋',
  '😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🤨','😐','😑','😶','🙄','😏','😣',
  '😥','😮','🤐','😯','😪','😫','🥱','😴','😌','😛','😷','🤒','🤕','🤢','🤮','🤧',
  '🥵','🥶','🥴','😵','🤯','🤠','🥳','😎','🤓','🧐','😕','😟','🙁','😮\u200d💨','😲','😳',
  '🥺','😦','😧','😨','😰','😥','😢','😭','😱','😖','😣','😞','😓','😩','😫','😤',
  '😡','😠','🤬','😈','👿','💀','💩','🤡','👻','👽','🤖','🎃','😺','😸','😹','😻',
  '😼','😽','🙀','😿','😾','❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️',
  '💕','💞','💓','💗','💖','💘','💝','💟','💯','💢','💥','💫','💦','💨','🕳️','💣',
  '👍','👎','👏','🙌','🙏','👋','🤝','💪','✌️','🤞','🤟','🤘','👌','🤌','✊','👊',
  '😽','💋','😙','😚','🎉','🎊','🎁','🔥','⭐','🌟','✨','💐','🌹','🌸','🍕','🍔',
  '🍟','🍰','🎂','☕','🍺','⚽','🏀','🎮','📱','💻','📸','🎵','🎶','✅','❌','⚠️'
];
const emojiPickerEl = $('#emojiPicker');
emojiPickerEl.innerHTML = EMOJI_LIST.map(e => `<span class="em">${e}</span>`).join('');
emojiPickerEl.addEventListener('click', e => {
  const t = e.target.closest('.em');
  if (!t) return;
  const promptEl = $('#prompt');
  // v-old-webview (رفض هواوي 4.1 على EMUI 8.1/10): «??» و«?.» صياغة لا تفهمها
  // متصفحات الأجهزة القديمة فتموت الحزمة كلها ويبقى للمراجع شاشة واحدة.
  const start = (promptEl.selectionStart != null) ? promptEl.selectionStart : promptEl.value.length;
  const end = (promptEl.selectionEnd != null) ? promptEl.selectionEnd : promptEl.value.length;
  promptEl.value = promptEl.value.slice(0, start) + t.textContent + promptEl.value.slice(end);
  const newPos = start + t.textContent.length;
  promptEl.focus();
  promptEl.setSelectionRange(newPos, newPos);
  promptEl.dispatchEvent(new Event('input', {bubbles:true}));
});
$('#btnEmoji').onclick = (e) => {
  e.stopPropagation();
  // v207: أغلق قائمة ⋮ أولًا حتى لا تتداخل لوحة الإيموجي فوقها
  const ptp = document.getElementById('plusToolsPopup');
  if(ptp) ptp.classList.remove('show');
  emojiPickerEl.classList.toggle('open');
};
document.addEventListener('click', (e) => {
  if (emojiPickerEl.classList.contains('open') && !emojiPickerEl.contains(e.target) && e.target.id !== 'btnEmoji') {
    emojiPickerEl.classList.remove('open');
  }
});
// Uploads a file directly to Vercel Blob storage from the browser (bypassing
// our serverless function body-size limits) using a short-lived client token
// minted by /api/blob-client-upload, then returns the public blob URL.
async function uploadFileToBlob(file){
  const { upload } = await import('https://esm.sh/@vercel/blob@0.27.1/client');
  const blob = await upload(file.name, file, {
    access: 'public',
    handleUploadUrl: '/api/blob-client-upload',
  });
  return blob.url;
}

// Archives (.zip/.docx/.xlsx/.pptx/.jar are all ZIP containers under the
// hood) are uploaded then unpacked server-side by /api/analyze-zip, which
// extracts readable text/code so every AI provider can actually read what's
// inside instead of seeing raw binary garbage.
// v402: الأرشيف يُرسَل مع الطلب مباشرة بدل الرفع لتخزين خارجي.
//
// المسار القديم كان: المتصفح → Vercel Blob → رابط → /api/analyze-zip.
// لكن Vercel Blob عُلِّق و/api/blob-client-upload صار يرجع 503 عمدًا، فانقطعت
// الخطوة الأولى وتوقّفت الميزة كلها. الحد الجديد ~3 م.ب لأن جسم دالة Vercel
// محدود — وهو يكفي مشروع كود، لا مشروعًا مليئًا بالصور.
const MAX_ARCHIVE_DIRECT_BYTES = 3 * 1024 * 1024;

/* v412 — قراءة مجزّأة بدل FileReader.readAsDataURL:
 * ① arrayBuffer() يرمي خطأً يحمل اسمه وسببه (بدل onerror الصامت).
 * ② التحويل على أجزاء 32 ك.ب يبقي الذاكرة منخفضة. */
/* v-audit-chatcli (x-i18n-5): أخطاء المرفقات الظاهرة في شريطها بلغة الواجهة (axChatcliAtt*) — كانت عربيّة ثابتة لكلّ اللغات؛ العربيّة احتياطها */
function omranAttTx(k, fb, vars){
  let v = '';
  try{ v = (typeof t === 'function') ? t(k) : ''; }catch(e){ v = ''; } // guard-ok — بلا قاموس يبقى الاحتياط العربيّ
  let s = String((v && v !== k) ? v : fb);
  if(vars) Object.keys(vars).forEach(n => { s = s.split('{' + n + '}').join(String(vars[n])); });
  return s;
}
async function fileToBase64(file){
  let buf;
  try {
    buf = await file.arrayBuffer();
  } catch (e) {
    const why = (e && (e.name || e.message)) ? (' (' + (e.name || e.message) + ')') : '';
    throw new Error(omranAttTx('axChatcliAttReadFail', 'تعذّر قراءة الملف{why}. تأكد أنه محمّل على جهازك فعلًا وليس على السحابة فقط، ثم أعد المحاولة.', { why }));
  }
  if (!buf || !buf.byteLength) throw new Error(omranAttTx('axChatcliAttEmpty', 'الملف فارغ أو تعذّر فتحه.'));
  const bytes = new Uint8Array(buf);
  let binary = '';
  const CHUNK = 32768;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

/* v-audit-attach (cli-chat-attach-3): وثيقة Office (docx/xlsx/pptx) أرشيف zip من XML. الفكّ المحلّيّ كان يقرأ كلّ ‎.xml‎ فيها نصًّا
   خامًا بوسومه (styles وtheme و[Content_Types]…) ويقصّ document.xml عند ٨٠ ألف حرف — وثيقة ٦٠٠ فقرة وصل منها ٣١٧ بسبعة أضعاف
   التكلفة، وخلايا Excel منفصلة عن نصوصها — ولا خطأ فلا يبلغ الخادمَ أبدًا. الآن أجزاء المحتوى وحدها بلا وسوم: كلّ فقرة سطر، وكلّ
   صفّ سطر بخلاياه (النصوص المشتركة في خلاياها)، والشرائح بترتيبها. وثيقة بلا نصّ = خطأ فيكمل المسار إلى الخادم كما كان. */
function omranXmlText(xml){
  return String(xml || '').replace(/\r?\n/g, ' ')
    .replace(/<(?:\w+:)?tab\/>/g, '\t')
    .replace(/<\/(?:\w+:)?p>|<(?:\w+:)?(?:br|cr)\b[^>]*\/>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x([0-9a-f]+);|&#(\d+);/gi, (m, h, d) => { try{ return String.fromCodePoint(h ? parseInt(h, 16) : parseInt(d, 10)); }catch(e){ return m; } })
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
    .split('\n').map((l) => l.replace(/ {2,}/g, ' ').replace(/^ +| +$/g, '')).join('\n')
    .replace(/\n{3,}/g, '\n\n').trim();
}
function omranXlsxShared(xml){
  const out = [];
  String(xml || '').replace(/<(?:\w+:)?si\b[^>]*>([\s\S]*?)<\/(?:\w+:)?si>|<(?:\w+:)?si\s*\/>/g, (m, body) => {
    let s = '';
    String(body || '').replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, '')
      .replace(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g, (m2, tx) => { s += tx; return m2; });
    out.push(omranXmlText(s));
    return m;
  });
  return out;
}
function omranXlsxSheetText(xml, shared){
  const rows = [];
  String(xml || '').replace(/<(?:\w+:)?row\b[^>]*>([\s\S]*?)<\/(?:\w+:)?row>/g, (m, body) => {
    const cells = [];
    body.replace(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g, (m2, attrs, inner) => {
      const ref = (attrs.match(/\br="([A-Z]+)\d*"/) || [])[1];
      const typ = (attrs.match(/\bt="(\w+)"/) || [])[1] || '';
      let val = '';
      if(inner){
        if(typ === 'inlineStr') val = omranXmlText(inner);
        else {
          const v = (inner.match(/<(?:\w+:)?v>([\s\S]*?)<\/(?:\w+:)?v>/) || [])[1];
          if(v != null) val = typ === 's' ? String(shared[parseInt(v, 10)] || '') : omranXmlText(v);
        }
      }
      let col = cells.length;
      if(ref){ col = 0; for(const ch of ref) col = col * 26 + (ch.charCodeAt(0) - 64); col -= 1; }
      while(cells.length < col && cells.length < 256) cells.push(''); // عمود بعيد في ورقة متناثرة لا يصنع آلاف الخلايا الفارغة
      cells.push(val.replace(/\t/g, ' '));
      return m2;
    });
    while(cells.length && !cells[cells.length - 1]) cells.pop();
    if(cells.length) rows.push(cells.join('\t'));
    return m;
  });
  return rows.join('\n');
}
async function omranOfficeZipText(zip, fileName){
  const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir);
  const num = (n) => parseInt((n.match(/(\d+)\.xml$/) || [])[1] || '0', 10);
  const pick = (re) => names.filter((n) => re.test(n)).sort((a, b) => num(a) - num(b));
  const read = async (n) => { try{ return await zip.files[n].async('string'); }catch(e){ __swallow(e, 'attach:office-part'); return ''; } };
  const sections = [];
  for(const n of pick(/^word\/document\d*\.xml$/)) sections.push([n, omranXmlText(await read(n))]);
  const sheets = pick(/^xl\/worksheets\/sheet\d+\.xml$/);
  if(sheets.length){
    const shared = names.indexOf('xl/sharedStrings.xml') !== -1 ? omranXlsxShared(await read('xl/sharedStrings.xml')) : [];
    for(const n of sheets) sections.push([n, omranXlsxSheetText(await read(n), shared)]);
  }
  for(const n of pick(/^ppt\/slides\/slide\d+\.xml$/)) sections.push([n, omranXmlText(await read(n))]);
  const MAX_TOTAL = 300000;
  const parts = ['النصّ المستخرج من المستند "' + fileName + '" (بلا تنسيق):'];
  let used = 0, readCount = 0, cut = false;
  for(const [n, txt] of sections){
    if(!txt) continue;
    if(used >= MAX_TOTAL){ cut = true; break; }
    const piece = txt.slice(0, MAX_TOTAL - used);
    if(piece.length < txt.length) cut = true;
    parts.push('\n--- ' + n + ' ---\n' + piece);
    used += piece.length; readCount++;
  }
  if(!used) throw new Error('لا يوجد نصّ قابل للقراءة داخل المستند.');
  parts.push('\n\n=== خلاصة القراءة ===\nقُرئ ' + readCount + ' جزء (' + used.toLocaleString('en-US') + ' حرف).' + (cut ? ' اختُصر الباقي بعد بلوغ الحدّ الإجماليّ.' : ''));
  return parts.join('\n');
}

/* v412 — فكّ الأرشيف في المتصفح: يزيل حدّ الـ3 م.ب كليًا. بدل إرسال الأرشيف
 * كاملًا للخادم، نرسل النص المستخرج فقط (الصور والثنائيات وnode_modules
 * و.git تُستبعد أصلًا — مشروع 20 م.ب قد يصير 200 ك.ب نصًّا مفيدًا). */
async function unzipInBrowser(file){
  if(!window.JSZip){
    await new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      sc.onload = res; sc.onerror = () => rej(new Error('تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.'));
      document.head.appendChild(sc);
    });
  }
  const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
  if(zip.files['[Content_Types].xml']) return omranOfficeZipText(zip, file.name); // v-audit-attach (cli-chat-attach-3): Office = نصّه لا XML
  const TEXT = /\.(txt|md|markdown|js|jsx|ts|tsx|mjs|cjs|json|html?|css|scss|less|py|rb|php|java|c|cpp|h|hpp|cs|go|rs|swift|kt|sh|bash|yml|yaml|xml|sql|env|vue|svelte|toml|ini|conf|csv)$/i;
  const SKIP = /(^|\/)(node_modules|\.git|dist|build|\.next|__pycache__|__MACOSX)\//;
  const names = Object.keys(zip.files)
    .filter(n => !zip.files[n].dir && TEXT.test(n) && !SKIP.test(n))
    .slice(0, 120);
  if(!names.length) throw new Error('لا توجد ملفات نصية قابلة للقراءة داخل الأرشيف.');

  const parts = ['ملفات داخل الأرشيف "' + file.name + '" (' + names.length + ' ملف):', names.join('\n'), '', '=== المحتوى ==='];
  let used = 0, readCount = 0, truncatedFiles = 0, skippedFiles = 0;
  const MAX_TOTAL = 300000;
  // ملف واحد كبير (مثل index.html) لا يُقصّ إلى 20K — يُعطى كاملًا حتى حدّ الإجمالي.
  const MAX_PER_FILE = names.length === 1 ? MAX_TOTAL : 80000;
  for(const n of names){
    if(used >= MAX_TOTAL) { skippedFiles++; continue; }
    let txt = '';
    try{ txt = await zip.files[n].async('string'); }
    catch(e){ continue; }
    const full = txt.length;
    txt = txt.slice(0, Math.min(MAX_PER_FILE, MAX_TOTAL - used));
    if(txt.length < full) truncatedFiles++;
    parts.push('\n--- ' + n + ' ---\n' + txt);
    used += txt.length;
    readCount++;
  }
  // خلاصة صريحة بدل «قُصّ الباقي» التي توهم النموذج أن الملف انقطع/تالف.
  let note = '\n\n=== خلاصة القراءة ===\nقُرئ ' + readCount + ' من ' + names.length +
    ' ملف (' + used.toLocaleString('en-US') + ' حرف).';
  if(truncatedFiles) note += ' اختُصر ' + truncatedFiles + ' ملف كبير جدًا.';
  if(skippedFiles) note += ' لم يُقرأ ' + skippedFiles + ' ملف بعد بلوغ الحد الإجمالي.';
  parts.push(note);
  return parts.join('\n');
}

async function processArchiveAttachment(file, attachment, preReadB64){
  try{
    // v412 — المسار الأول: الفكّ في المتصفح — بلا حدّ حجم عمليًا.
    try{
      attachment.text = await unzipInBrowser(file);
      return;
    }catch(localErr){
      console.warn('[archive] local unzip failed, falling back to server:', localErr && localErr.message);
      // ملفات Office (docx/xlsx/pptx) بنيتها خاصة — الخادم يعرف كيف يقرأها.
    }
    if(file.size > MAX_ARCHIVE_DIRECT_BYTES){
      throw new Error(omranAttTx('axChatcliAttZipBig', 'الملف {size} م.ب — الحد {max} م.ب للتحليل على الخادم. احذف مجلدات مثل node_modules وأعد الضغط.',
        { size: (file.size / 1048576).toFixed(1), max: MAX_ARCHIVE_DIRECT_BYTES / 1048576 }));
    }
    const fileBase64 = preReadB64 || await fileToBase64(file);
    const resp = await fetch('/api/analyze-zip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileBase64, filename: file.name, token: authGet('aiapp_auth_token'), guestId: (window.getGuestId ? window.getGuestId() : undefined) }) // v-sec-zip-gate: الحصّة على الحساب/الشبكة
    });
    const data = await resp.json().catch(() => ({}));
    /* v-audit-chatcli: نصّ الخادم عربيّ ثابت — يظهر للعربيّ وحده، وغيره سطر مترجَم بحالة الطلب (دخول/حدّ يوميّ قائمان، وغيرهما فشل التحليل) */
    if(!resp.ok || !data.ok) throw new Error(((typeof lang === 'undefined' || lang === 'ar') && data.error) || omranAttTx(resp.status === 401 ? 'portraitNeedLogin' : (resp.status === 429 ? 'portraitLimitReached' : 'axChatcliAttZipFail'), data.error || 'فشل التحليل (HTTP {status})', { status: resp.status }));
    attachment.text = data.content;
  }catch(err){
    console.error('archive analyze error', err);
    attachment.error = true;
    // نعرض السبب الحقيقي — الرسالة العامة كانت تترك المستخدم بلا فكرة
    // عمّا يفعله (يصغّر الملف؟ يعيد المحاولة؟ الميزة معطّلة؟).
    attachment.text = '⚠️ ' + file.name + ': ' + (err.message || err);
  }finally{
    attachment.pending = false;
    renderAttachStrip();
  }
}

// 🛠️ أدوات إضافية: قراءة PDF داخل المتصفح (pdf.js يُحمّل عند أول استخدام فقط)
async function extractPdfText(file){
  if(!window.__pdfjs){
    const mod = await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.8.69/pdf.min.mjs');
    mod.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.8.69/pdf.worker.min.mjs';
    window.__pdfjs = mod;
  }
  const buf = await file.arrayBuffer();
  const pdf = await window.__pdfjs.getDocument({ data: buf }).promise;
  let out = '';
  const maxPages = Math.min(pdf.numPages, 60);
  for(let p = 1; p <= maxPages; p++){
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    out += tc.items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim() + '\n\n';
    if(out.length > MAX_TEXT_ATTACH_CHARS) break;
  }
  if(pdf.numPages > maxPages) out += '\n... (' + pdf.numPages + ' pages total, first ' + maxPages + ' extracted)';
  return out;
}

// 🛠️ أدوات إضافية: ملخص إحصائي فوري لملفات CSV/TSV قبل إرسالها للنموذج
function summarizeCsvText(text){
  try{
    const delim = (text.indexOf('\t') !== -1 && text.indexOf('\t') < (text.indexOf(',') === -1 ? Infinity : text.indexOf(','))) ? '\t' : ',';
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if(lines.length < 2) return '';
    const header = lines[0].split(delim).map(h => h.trim());
    const rows = lines.slice(1, 5001).map(l => l.split(delim));
    let summary = 'ROWS: ' + (lines.length - 1) + ' | COLUMNS (' + header.length + '): ' + header.join(', ') + '\n';
    header.forEach((h, ci) => {
      const vals = rows.map(r => parseFloat(r[ci])).filter(v => isFinite(v));
      if(vals.length > rows.length * 0.6 && vals.length > 0){
        const sum = vals.reduce((a, b) => a + b, 0);
        summary += '- ' + h + ': min=' + Math.min(...vals) + ', max=' + Math.max(...vals) + ', avg=' + (sum / vals.length).toFixed(2) + '\n';
      }
    });
    return summary;
  }catch(_e){ return ''; }
}

/* v-nano-pro-edit: الطلب الإبداعي القصير على صورة (أقوى/أفخم/طوّرها/فكرة ثانية/كرتون…) — يُقرأ هنا وفي أداة
   edit_image/generate_image (app-17) حتى لا يرسم النموذج صورة جديدة بلا علاقة بالمصدر. */
const __IMG_CREATIVE_RE = /(?:^|[\s،,])(?:نسخ[ةه]\s*)?(?:ال)?(?:أ|ا|إ)(?:قوى|قوي|فخم|رقى|جمل|حلى|روع|بدع|حسن|فضل|بهى)(?=$|[\s،,.!؟?])|(?:^|[\s،,])(?:فخم[ةه]?|راقي[ةه]?|خيالي[ةه]?|جبار[ةه]?|مبهر[ةه]?|إبداعي[ةه]?|ابداعي[ةه]?|احترافي[ةه]?|تجنن|لايق[ةه]?)(?=$|[\s،,.!؟?])|(?:^|[\s،,])(?:[اأ]?(?:طوّ?ر|حسّ?ن|جمّ?ل|قوّ?|رقّ?|زيّ?ن|زخرف|فخّ?م|عزّ?ز)|ارفع|ابهر|أبهر)(?:ها|ه|يها|يه|ني)(?=$|[\s،,.!؟?])|(?:^|[\s،,])(?:ارفع|إرفع)\s*(?:ال)?(?:مستوى|مستواها|جودتها|جودة)|(?:^|[\s،,])(?:زوّ?د|زيد)\s*(?:ال)?(?:زخارف|زخرف[ةه]|تفاصيل|فخام[ةه])|فكر[ةه]\s*(?:ثاني[ةه]|مختلف[ةه]|جديد[ةه]|أقوى|اقوى)|(?:^|[\s،,])(?:3d|ثلاثي|مجسم|مجسّم|كرتون|كارتون|أنيمي|انمي|بيكسار|ديزني|anime|cartoon|pixar|disney)(?=$|[\s،,.!؟?])|(?:^|[\s،,])(?:عطني|أعطني|اعطني|هات|هاتي|اقترح|أقترح|اقترحي|ابي|أبي|ابغى|أبغى|ابغي|أبغي|أريد|اريد|ودي|ودّي|ممكن)\s*(?:لي\s*)?(?:فكر[ةه]|أفكار|افكار|اقتراح|اقتراحات)(?!\s*(?:ل|عن|بخصوص|اسم|نص|كلام|عبار[ةه]|شعار|تعليق|كابشن|وصف|هاشتاق|نكت[ةه]))(?=$|[\s،,.!؟?])|(?:زي|مثل|كأنه|كانه|كإنه|كأنها|كانها|شغل|بال|ب)\s*(?:ال)?ذكاء\s*(?:ال)?(?:اصطناعي|إصطناعي|صناعي)|(?:مو|مش|ليس|لا|بدون|بلا|غير)\s*(?:شغل\s*)?فوتو\s*شوب|شغل\s*فوتو\s*شوب|(?:^|[\s،,])(?:(?:سوّ?ي?|سو|اعمل|أعمل|عطني|أعطني|اعطني|هات|ابي|أبي|ابغى|أبغى|ابغي|أبغي|أريد|اريد|ودي|ودّي|طلع|طلّع)\s*(?:لي\s*)?(?:شي|شيء|نسخ[ةه]|تصميم|صور[ةه]|شكل)\s*(?:\S+\s+)?|(?:خلّ?ي?ها|سوّ?ي?ها|اجعلها|صيّ?رها|خلّ?ي?ه|سوّ?ي?ه|اجعله|صيّ?ره)\s*)(?:يجنن|تجنن|يخبل|تخبل|يهبل|تهبل|خرافي[ةه]?|أسطوري[ةه]?|اسطوري[ةه]?|رهيب[ةه]?|خيال|فخام[ةه])(?=$|[\s،,.!؟?])|(?:^|[\s،,])[اأ]?قوّ?م(?:ها|ه|\s*(?:(?:هذي|هذه|هذا|ذي)\s*|ه)?(?:ال)?(?:صور[ةه]|كرت|بطاق[ةه]|تصميم))(?=$|[\s،,.!؟?])|\b(?:give\s+me|suggest|any)\s+(?:an?\s+|some\s+)?(?:ideas?|suggestions?)\b(?!\s+for\s+(?:a\s+|the\s+)?(?:name|caption|slogan|title|text|tagline))|\bmake\s+(?:it|this|everything|the\s+(?:whole\s+|entire\s+)?(?:image|picture|photo|card|design|scene|look))\s+(?:much\s+|way\s+|a\s+lot\s+)?(?:stronger|bolder|richer|fancier|nicer|prettier|better|premium|luxurious|epic|pop|shine|stand\s*out|more\s+\w+)\b|\b(?:stronger|bolder|richer|fancier|nicer|prettier|cleaner|premium|luxurious|epic|enhanced|improved|upgraded|polished|more\s+\w+)\s+(?:version|look|take|edition)\b|^\s*(?:stronger|bolder|richer|fancier|nicer|prettier|better|premium|luxurious|epic|more\s+\w+)\s*[.!]*\s*$|\b(?:level\s*up|glow\s*up|next\s*level|better\s+than|best\s+version|reimagine|different\s+(?:idea|concept)|(?:enhance|improve|upgrade|elevate|polish)\s+(?:it|this|everything|the\s+(?:whole\s+|entire\s+)?(?:image|picture|photo|card|design|scene|look)))\b/i;
/* v-visual-assist: لقطة شاشة لواجهة (اسم الملف/لصق من الحافظة/PNG بنسبة شاشة)
   تُعلَّم _screenshot لتذهب للتحليل والإرشاد بدل مسار تعديل الصور. */
function omranLooksLikeScreenshot(file, dims, opts){
  try{
    const name = String((file && file.name) || '');
    if(/screen\s*shot|screenshot|snip|capture|لقطة|screencap/i.test(name)) return true;
    if(opts && opts.pasted) return true;
    const w = (dims && dims.width) || 0, h = (dims && dims.height) || 0;
    if(!w || !h) return false;
    const png = /png/i.test((file && file.type) || '') || /\.png$/i.test(name);
    if(!png) return false;
    const r = Math.max(w, h) / Math.min(w, h);
    return r >= 1.55 && r <= 2.45 && Math.max(w, h) >= 640;
  }catch(e){ return false; }
}
/* v-owner-ui-shot-client (لقطة المالك ١٠ أكتوبر، بعد #967): «احذف هذا المكان» مع لقطة من التطبيق كانت تذهب من هنا
   إلى محرّر الصور (/api/maha-image) قبل أن تصل الخادم، فإصلاح الخادم (uiEditTurn) لم يُستدعَ قطّ. التعابير الثلاثة نسخة
   حرفيّة من api/_lib/owner-carry.js (اختبار owner-ui-shot يثبت التطابق)، وفوقها شرط: المرفق لقطة شاشة أو النصّ يسمّي
   عنصر واجهة صريحًا — فصورة كاميرا مع «شيل الشجرة هذي» تبقى تعديل صورة. للمالك وحده. */
const OMRAN_UI_VERB_RE = /(?:احذف|حذف|شيل|امسح|عدّ?ل|غيّ?ر|كبّ?ر|صغّ?ر|انقل|حرّ?ك|لوّ?ن|صلّ?ح|أصلح|اصلح|خبّ?ي|أخف|اخف|ضيف|أضف|اضف|وسّ?ط|ابعد|قرّ?ب|delete|remove|hide|move|fix|change)/i;
const OMRAN_UI_REF_RE = /(?:هذا|هذي|هذه|هاذا|هاذي|هنا|ذا\s|المكان|الزر|زر\s|زرّ|القائمة|قائمة|القسم|الشريط|الأيقونة|ايقونة|السهم|العنصر|البلوك|الخانة|الإطار|الاطار|الكلمة|النص|الشاشة|الواجهة|التطبيق|button|menu|section|element|icon|bar)/i;
const OMRAN_UI_IMG_RE = /(?:الصور[ةه]|صورتي|صوره|صورة|الخلفي[ةه]\s+من|من\s+الصور|في\s+الصور|الشخص|الوجه|فوتوشوب|photo|picture|image|background\s+from)/i;
const OMRAN_UI_NAMED_RE = /(?:الزر|زرّ|زر\s|الأيقونة|ايقونة|العنصر|الخانة|الواجهة|التطبيق|button|element|icon)/i; /* لا «القائمة/الشريط/الشاشة»: تظهر في صور حقيقيّة (قائمة مطعم، شريط لاصق، شاشة تلفزيون) */
function omranOwnerUiShotTurn(text, att){
  try{
    if(String(authGet('aiapp_username') || '').trim().toLowerCase() !== 'omran') return false;
    if(!att || !att.isImage || att._fromMemory) return false;
    const s = String(text || '');
    if(!s.trim() || s.length > 600) return false;
    if(!OMRAN_UI_VERB_RE.test(s) || !OMRAN_UI_REF_RE.test(s) || OMRAN_UI_IMG_RE.test(s)) return false;
    return !!(att._screenshot || OMRAN_UI_NAMED_RE.test(s));
  }catch(e){ return false; }
}
/* v-tool-drop (المالك ١٧ أكتوبر: «اذا اختار اي صوره من الانماط او الديكور اوالاستايل من اي مكان على طول تتحول الي الدردشة الصوره
   الموجوده مش الي انا اضيفها»): الإفلات واللصق يُلتقطان على مستوى الصفحة (أدناه) فيصيران مرفق دردشة ما لم يقعا على المربّع المنقّط نفسه —
   صورة المستخدم تذهب للدردشة والأداة تبقى بصورتها القديمة. نافذة أداة صور مفتوحة = الصورة لملفّ الأداة نفسها بحدث change الذي يطلقه
   «اختيار ملف» (كما يفعل مربّع الديكور)، والاستوديو يتولّى لصقه بنفسه (v-studio-slots). */
function omranToolShown(el){
  if(!el) return false;
  try{ const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0; }catch(e){ return false; }
}
function omranOpenImageTool(target){
  const list = [['studioAiModal', ''], ['fashionAiModal', 'fashionAiFileInput'], ['designAiModal', 'designAiFileInput'], ['portraitStyleSheet', 'portraitStyleFileInput']];
  let hit = null;
  try{ const box = target && target.closest ? target.closest('#studioAiModal,#fashionAiModal,#designAiModal,#portraitStyleSheet') : null; if(box && omranToolShown(box)) hit = list.find((x) => x[0] === box.id) || null; }catch(e){ hit = null; }
  /* v-tool-dock: أداة في بطاقة محادثة لا تغطّي المحادثة — لصق أو إفلات خارجها مرفق دردشة (ما وقع عليها نفسها أمسكه السطر فوق) */
  if(!hit) hit = list.find((x) => { const el = document.getElementById(x[0]); return omranToolShown(el) && !(el.closest && el.closest('.omTdHost')); }) || null;
  if(!hit) return null;
  if(hit[0] === 'portraitStyleSheet'){ // «دمج شخصين»/«ستايل عائلي»: صورة الشخص الثاني لخانة الصور الإضافية لا فوق صورتك
    const mw = document.getElementById('portraitMultiWrap'), pw = document.getElementById('portraitMultiPreviewWrap');
    const inMw = !!(target && target.closest && target.closest('#portraitMultiWrap'));
    const sv = (document.getElementById('portraitStyleSelect') || {}).value;
    if(mw && (sv === 'merge2' || sv === 'familystyle') && ((inMw && omranToolShown(mw)) || (window.__portraitHasPhoto && !(pw && pw.querySelector('img'))))) return { id: hit[0], input: document.getElementById('portraitMultiFileInput'), ownPaste: false };
  }
  if(hit[0] === 'studioAiModal'){ // الخانة الثانية إن كانت ظاهرة فارغة والأولى ممتلئة (الدمج)، وإلّا الأولى
    const a = document.getElementById('studioAiSlotA'), b = document.getElementById('studioAiSlotB'), bw = document.getElementById('studioAiImageBWrap');
    const useB = !!(a && a.classList.contains('has') && b && !b.classList.contains('has') && omranToolShown(bw));
    return { id: hit[0], input: document.getElementById(useB ? 'studioAiFileInputB' : 'studioAiFileInputA'), ownPaste: true };
  }
  return { id: hit[0], input: document.getElementById(hit[1]), ownPaste: false };
}
function omranFilesToTool(files, tool){
  const f = Array.from(files || []).find((x) => x && (/^image\//.test(x.type || '') || /\.(heic|heif|jpe?g|png|webp)$/i.test(x.name || '')));
  if(!f || !tool || !tool.input) return false;
  if(tool.id === 'portraitStyleSheet') window.__portraitAutoRun = false; // صورة مُفلَتة تُحمَّل وتنتظر «حوّلها» كزرّ 📁 — لا توليد بنفسه (حتّى بعد «جرّب على صورتك» ملغًى)
  if(tool.id === 'fashionAiModal'){ const ti = document.getElementById('fashionAiTabImage'); if(ti && !ti.classList.contains('primary')) ti.click(); } // لوح الصورة مخفيّ في «من وصف نصّي»
  try{ const dt = new DataTransfer(); dt.items.add(f); tool.input.files = dt.files; tool.input.dispatchEvent(new Event('change', { bubbles: true })); return true; }
  catch(e){ __swallow(e, 'attach:tool-drop'); return false; }
}
async function omranIngestFiles(files, opts){
  files = Array.from(files || []);
  opts = opts || {};
  for(let file of files){
    let hold = null;
    const settle = (att) => { const i = pendingAttachments.indexOf(hold); if(i !== -1) pendingAttachments.splice(i, 1, ...(att ? [att] : [])); hold = null; }; // شالها المستخدم وهي ⏳ = لا ترجع
    try{
      /* v-music-upload: شريحة ⏳ حتّى يُقرأ الملفّ وتُعرف مدّته، فمن ضغط «إرسال» قبلها يُطلب منه الانتظار بدل أن يضيع ملفّه. وapp-32 في
         الجزء المؤجّل، فمن أرفق قبل وصوله رُفض ملفّه بـ«أرسله PDF»: تُقرأ البايتات أوّلًا (الحقل يُمسح) ثمّ يُنتظر. */
      if(/^(?:audio|video)\//i.test(file.type || '') || /\.(?:mp3|m4a|aac|og[ga]|opus|wav|flac|mp4|m4v|mov|webm|3gp)$/i.test(file.name || '')){
        hold = { name: file.name, isImage: false, pending: true, text: '' };
        pendingAttachments.push(hold); renderAttachStrip();
        if(window.__omLateReady === false && file.size <= 104857600){
          file = new File([await file.arrayBuffer()], file.name, { type: file.type || '' });
          await new Promise((r) => { if(window.__omLateReady !== false) return r(); window.addEventListener('om:late-ready', r, { once: true }); setTimeout(r, 15000); });
        }
      }
      /* v-video-watch: الفيديو كان يسقط في الفرع الأخير فيُقرأ نصًّا ثنائيًّا ويُرسل مرفقًا نصّيًّا — صار شريحة 🎬 تُشاهَد
         وتُسمَع عند الإرسال (app-32؛ حدّه ١٠٠MB لا حدّ المرفقات ٢٥MB). */
      if(typeof window.omranIsVideoFile === 'function' && (window.omranIsVideoFile(file) || window.omranIsAudioFile(file))){ // v-music-upload: والصوت شريحة 🎵
        const att = await window.omranVideoAttachment(file);
        if(hold) settle(att); else pendingAttachments.push(att);
        continue;
      }
      if(hold) settle();
      if(file.size > MAX_ATTACH_FILE_BYTES){
        console.error('attach file too large', file.name, file.size);
        pendingAttachments.push({ name: file.name, isImage: false, error: true, text: '⚠️ ' + file.name + ': ' + t('attachTruncated') });
        continue;
      }
      if(isImageAttachment(file)){
        /* v-heic: صور HEIC (هواوي/آيفون) كانت تمر خامًا فيرفضها التحليل —
           تُحوَّل JPEG محليًا قبل التصغير. */
        let imgFile = file;
        try{ imgFile = await omranNormalizeImageFile(file); }
        catch(e){ __swallow(e, 'attach:heic'); }
        let dataUrl, mime, __dims = null;
        try{
          const resized = await resizeImageFile(imgFile);
          dataUrl = resized.dataUrl;
          mime = resized.mime;
          __dims = resized;
        }catch(resizeErr){
          // Fall back to the original file if resizing fails for any reason
          // (e.g. unsupported image type in <canvas>), but warn if it's huge.
          console.error('image resize failed, using original', resizeErr);
          dataUrl = await readFileAsDataUrl(imgFile);
          mime = imgFile.type;
        }
        // v381: نسخة مضغوطة للمزامنة
        var serverThumb = '';
        try{ serverThumb = await makeServerThumb(dataUrl); }catch(e){ __swallow(e, "misc:app-09-attach#2"); }
        pendingAttachments.push({ name: file.name, isImage: true, mime, dataUrl, serverThumb, _screenshot: omranLooksLikeScreenshot(file, __dims, opts) });
      } else if(/\.pdf$/i.test(file.name)){
        // 📄 PDF: استخراج النص صفحة بصفحة داخل المتصفح
        const attachment = { name: file.name, isImage: false, pending: true, text: '' };
        pendingAttachments.push(attachment);
        renderAttachStrip();
        extractPdfText(file).then(txt => {
          attachment.text = txt && txt.trim() ? txt.slice(0, MAX_TEXT_ATTACH_CHARS) : '⚠️ (PDF بدون نص قابل للاستخراج — قد يكون صورًا ممسوحة)';
          attachment.pending = false;
          renderAttachStrip();
        }).catch(pdfErr => {
          console.error('pdf extract error', pdfErr);
          attachment.text = '⚠️ ' + t('attachTruncated') + ' (' + file.name + '): ' + (pdfErr.message || pdfErr);
          attachment.pending = false;
          renderAttachStrip();
        });
      } else if(ARCHIVE_EXT_RE.test(file.name)){
        // Large archive: upload to Blob storage then let the server unzip +
        // extract its text content so all providers can read it - runs in
        // the background while the user keeps composing; sendPrompt() is
        // blocked while any attachment is still `pending`.
        const attachment = { name: file.name, isImage: false, pending: true, text: '' };
        pendingAttachments.push(attachment);
        // v405: نقرأ البايتات هنا (قبل ما يُمسح input.value في نهاية المعالج)
        // — القراءة المؤجلة كانت تجد الملف منفصلًا فتفشل بـ«تعذّر قراءة الملف».
        // التحليل نفسه يبقى بالخلفية.
        let archiveB64 = null;
        try{ archiveB64 = file.size <= MAX_ARCHIVE_DIRECT_BYTES ? await fileToBase64(file) : null; }catch(e){ __swallow(e, 'attach:zipread'); }
        processArchiveAttachment(file, attachment, archiveB64);
      } else {
        /* v-audit-attach (cli-chat-attach-4): الثنائيّ شريحة خطأ — لا قراءة ولا إرسال لحروفه التالفة */
        const __binErr = () => ({ name: file.name, isImage: false, error: true, text: '⚠️ ' + file.name + ': ' + omranAttachT('axAttachBinary', 'صيغة هذا الملفّ لا تُقرأ نصًّا — أرسله PDF أو DOCX أو XLSX أو TXT أو صورة.', "This file format can't be read as text — send it as PDF, DOCX, XLSX, TXT or an image.") });
        if(omranIsBinaryAttach(file)){ pendingAttachments.push(__binErr()); continue; }
        let text = await readFileAsText(file);
        if(omranIsBinaryAttach(file, text)){ pendingAttachments.push(__binErr()); continue; }
        if(text.length > MAX_TEXT_ATTACH_CHARS){
          text = text.slice(0, MAX_TEXT_ATTACH_CHARS) + '\n... (' + t('attachTruncated') + ')';
        }
        pendingAttachments.push({ name: file.name, isImage: false, text });
      }
    }catch(err){
      console.error('attach read error', err);
      if(hold) settle();
      /* v-attach-huawei: الفشل الصامت كان يترك الشريط فاضيًا بلا كلمة — شريحة خطأ مرئيّة + بلاغ تشخيصيّ */
      pendingAttachments.push({ name: (file && file.name) || 'file', isImage: false, error: true, text: '⚠️ ' + t('attachReadFail') + ((file && file.name) ? ' (' + file.name + ')' : '') });
      omranPickerDiag('read-failed', null, err);
    }
  }
  renderAttachStrip();
}
$('#attachInput').addEventListener('change', async (e) => {
  if(__attachHandled) return; // التقطتها شبكة الأمان (v-attach-picker) — لا تُكرَّر
  __attachHandled = true;
  const files = Array.from(e.target.files || []);
  await omranIngestFiles(files);
  e.target.value = '';
});
/* v-visual-assist: سحب وإفلات على صندوق المحادثة + لصق لقطة الشاشة (Ctrl+V). */
(function(){
  try{
    const box = document.getElementById('composerBox');
    if(!box) return;
    const st = document.createElement('style');
    st.textContent = '#composerBox.omranDragOver{outline:2px dashed var(--omGold,#d4af37) !important; outline-offset:2px; position:relative;}'
      + '#composerBox.omranDragOver::after{content:attr(data-drop-hint); position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:700; color:var(--omGold,#d4af37); background:rgba(0,0,0,.55); border-radius:inherit; pointer-events:none; z-index:5;}'
      /* v-gold-badge-polish (تدقيق ١٨–١٩ أكتوبر): الطبقة نصف شفّافة، فنصّ الصندوق التوضيحيّ يظهر تحت «أفلت الصورة هنا» ويتداخلان في صندوق ضيّق */
      + '#composerBox.omranDragOver #prompt,#composerBox.omranDragOver #prompt::placeholder{color:transparent !important;}';
    document.head.appendChild(st);
    let __dragDepth = 0;
    const hasFiles = (e) => { try{ return Array.from((e.dataTransfer && e.dataTransfer.types) || []).indexOf('Files') !== -1; }catch(_){ return false; } };
    const on = () => { try{ box.setAttribute('data-drop-hint', t('attachDropHere')); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:1586'); /* guard-ok — cleanup, intentional */ } box.classList.add('omranDragOver'); };
    const off = () => { __dragDepth = 0; box.classList.remove('omranDragOver'); };
    document.addEventListener('dragenter', (e) => { if(!hasFiles(e)) return; __dragDepth++; on(); });
    document.addEventListener('dragover', (e) => { if(!hasFiles(e)) return; e.preventDefault(); });
    document.addEventListener('dragleave', (e) => { if(!hasFiles(e)) return; __dragDepth = Math.max(0, __dragDepth - 1); if(!__dragDepth) off(); });
    /* v-tool-drop (المراجعة العدائيّة — مسار المالك الحقيقيّ): الضغط على صورة بطاقة نمط/ديكور/ستايل مع حركة يد بسيطة يبدأ سحبًا أصليًّا للصورة
       فلا يصل click (البطاقة لا تُختار)، ويضع المتصفّح صورة العيّنة نفسها ملفًّا في الإفلات — فكانت تصير مرفق دردشة («على طول تتحول الي
       الدردشة الصوره الموجوده»). صور الأدوات لا تُسحب: الضغطة تبقى ضغطة. الملفّات من خارج الصفحة لا dragstart لها هنا فتمرّ كما هي. */
    /* v-tool-drop٢ (لقطة المالك بعد الدمج: أربع عيّنات «أنماط الصور» مرفقات في الدردشة — «نفس الشي … من اي مكان»): المنع كان لنوافذ الأدوات
       الأربع وحدها، وصور البطاقات في كلّ مكان آخر (بطاقات الأدوات، الأقسام، المعارض) تُسحب بالضغطة المرتجفة نفسها فتصير مرفقًا. لا ميزة في
       التطبيق تعتمد سحب الصور (مها بمؤشّر لا بسحب HTML) — كلّ صورة تُمنع من السحب إلّا صور المحادثة نفسها (حفظها بسحبها إلى سطح المكتب). */
    document.addEventListener('dragstart', (e) => { try{ const tg = e.target; if(tg && tg.tagName === 'IMG' && tg.closest && !tg.closest('#messages')) e.preventDefault(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:1597'); /* guard-ok — صور العيّنات لا تُسحب */ } }, true);
    document.addEventListener('drop', (e) => {
      if(!hasFiles(e)) return;
      off();
      if(e.defaultPrevented) return; // منطقة إفلات خاصة (ديكور/تصميم) أخذته
      e.preventDefault();
      const files = Array.from(e.dataTransfer.files || []);
      if(!files.length) return;
      const __tool = omranOpenImageTool(e.target); if(__tool){ omranFilesToTool(files, __tool); return; } // v-tool-drop: نافذة أداة صور مفتوحة = لملفّها لا للدردشة
      omranIngestFiles(files).then(() => { try{ $('#prompt').focus(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:1606'); /* guard-ok — cleanup, intentional */ } });
    });
    document.addEventListener('paste', (e) => {
      try{
        const ae = document.activeElement;
        if(ae && ae.id !== 'prompt' && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
        const items = Array.from((e.clipboardData && e.clipboardData.items) || []);
        const files = items.filter(i => i.kind === 'file' && /^image\//.test(i.type)).map(i => i.getAsFile()).filter(Boolean);
        if(files.length){ const __tool = omranOpenImageTool(ae); if(__tool){ if(!__tool.ownPaste || (ae && ae.id === 'prompt')){ e.preventDefault(); omranFilesToTool(files, __tool); } return; } } /* الاستوديو يلصق بنفسه إلّا والتركيز في صندوق الدردشة المخفيّ تحته (معالجه يتخطّى الحقول فتضيع الصورة) */ // v-tool-drop: لصق صورة والأداة مفتوحة = للأداة (الاستوديو يلصق بنفسه)
        if(!files.length){
          /* v-paste-attach: لصق نصّ طويل → مرفق قابل للفتح في تبويب «الكود» */
          try{
            const __pt = (e.clipboardData && e.clipboardData.getData) ? String(e.clipboardData.getData('text') || '') : '';
            if(__pt.length > OMRAN_PASTE_ATTACH_CHARS){
              e.preventDefault();
              let __body = __pt;
              if(__body.length > MAX_TEXT_ATTACH_CHARS) __body = __body.slice(0, MAX_TEXT_ATTACH_CHARS) + '\n... (' + t('attachTruncated') + ')';
              /* الاسم يعكس المخزَّن فعلًا لا الملصوق الأصلي، ويميّز الكود عن النثر */
              const __looksCode = /[{}();=<>]/.test(__body.slice(0, 4000)) && /\n/.test(__body);
              const __kb = Math.max(1, Math.round(__body.length / 1024));
              pendingAttachments.push({
                /* v-audit-attach (cli-chat-attach-8): كانت الأورديّة تُعامَل عربيّة («نص ملصوق»)، وبقيّة اللغات إنجليزيّة — مفاتيح الـ١٤ لغة */
                name: (__looksCode ? omranAttachT('axAttachPastedCode', 'كود ملصوق', 'Pasted code') : omranAttachT('axAttachPastedText', 'نص ملصوق', 'Pasted text'))
                  + ' · ' + __kb + ' KB' + (__body.length < __pt.length ? ' (' + omranAttachT('axAttachCutShort', 'مقتطع', 'truncated') + ')' : ''),
                isImage: false, text: __body, _pasted: true
              });
              renderAttachStrip();
              try{ if(typeof settingsToast === 'function') settingsToast('📄 ' + omranAttachT('axAttachPasteToast', 'حُوّل النص إلى مرفق — اضغط عليه لعرضه', 'Converted to an attachment — tap it to view')); }catch(_e){ typeof __swallow === 'function' && __swallow(_e, 'app-09-attach:1633'); /* guard-ok */ }
              try{ $('#prompt').focus(); }catch(_e){ typeof __swallow === 'function' && __swallow(_e, 'app-09-attach:1634'); /* guard-ok */ }
            }
          }catch(err2){ __swallow(err2, 'attach:paste-text'); }
          return;
        }
        e.preventDefault();
        const named = files.map((f, i) => { try{ return new File([f], 'pasted-' + Date.now() + (i ? '-' + i : '') + '.png', { type: f.type || 'image/png' }); }catch(_){ return f; } });
        omranIngestFiles(named, { pasted: true }).then(() => { try{ $('#prompt').focus(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:1641'); /* guard-ok — cleanup, intentional */ } });
      }catch(err){ __swallow(err, 'attach:paste'); }
    });
  }catch(e){ __swallow(e, 'attach:dnd'); }
})();

// "المدرب" (smart router): reads the user's message and picks the 2-3
// providers best suited to it out of the eligible pool, so every message
// automatically gets routed to specialists instead of always asking all 9.
// No UI/buttons involved - this is silent, automatic, and always falls back
// to the full eligible pool on any failure so a message is never blocked.
const SMART_PROVIDER_SPECIALTIES = {
  openai: 'محادثة عامة متوازنة، كتابة، أسئلة عامة',
  gemini: 'سياق طويل جدًا، تحليل مستندات/فيديو كبيرة، أسئلة عامة',
  groq: 'إجابات سريعة جدًا وبسيطة',
  claude: 'أفضل خيار لتصميم واجهات وتصاميم كاملة، وأقوى خيار للبرمجة المعقدة والدقيقة',
};

async function pickSmartProviders(userText, eligibleKeys){
  if(!eligibleKeys || eligibleKeys.length <= 3) return eligibleKeys;
  const safePick = ['claude', 'openai'].filter(k => eligibleKeys.includes(k));
  if(safePick.length === 0) safePick.push(eligibleKeys[0]);
  try{
    const list = eligibleKeys.map(k => '- ' + k + ': ' + (SMART_PROVIDER_SPECIALTIES[k] || '')).join('\n');
    const sys = 'أنت مصنّف مهام صامت. مهمتك اختيار أنسب مزودي ذكاء اصطناعي (من القائمة أدناه) لسؤال المستخدم، حسب تخصص كل مزود وحسب حجم/تعقيد المهمة:\n- مهمة بسيطة أو صغيرة (لعبة بسيطة، صفحة واحدة قصيرة، سؤال عام، شرح سريع): اختر مزود واحد فقط، الأسرع والأنسب.\n- مهمة متوسطة: اختر مزودين.\n- مهمة معقدة فعلًا (تطبيق كامل متعدد الصفحات، تصميم متقدم يحتاج مقارنة جودة): اختر 3 كحد أقصى.\nلا تختر أكثر من مزود واحد إلا إذا كانت المهمة فعلًا تستحق ذلك. رد فقط بمصفوفة JSON من المفاتيح بدون أي شرح، مثال: ["claude"]\n\nالمزودون المتاحون:\n' + list;
    const res = await fetch('/api/groq', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b', /* v-free-models: الخادم يجرّب مرشّحين إن تقاعد هذا الاسم أيضًا */
        messages: [
          {role: 'system', content: sys},
          {role: 'user', content: String(userText || '').slice(0, 2000)}
        ],
        token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), stream: false
      })
    });
    if(!res.ok) return safePick;
    const data = await res.json();
    const raw = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if(!raw) return safePick;
    const match = raw.match(/\[[\s\S]*?\]/);
    if(!match) return safePick;
    const parsed = JSON.parse(match[0]);
    const picked = parsed.filter(k => eligibleKeys.includes(k));
    if(picked.length >= 1) return picked.slice(0, 3);
    return safePick;
  }catch(smartErr){
    console.error('[smart router] classifier unavailable, using safe 2-provider fallback:', smartErr);
    return safePick;
  }
}


// ✍️ كتابة نص على الصورة محليًا (Canvas) — خط عربي سليم 100% بدل رسم Gemini المشوه
/* v-spell-literal (لقطة المالك ٢٧ سبتمبر: «اكتب على اليمين مشكور اخوي» طُبعت «آخوي» — «عذبتني… صلح من الصفر»):
   النصّ الحرفيّ لا يمرّ على أيّ ذكاء بعد اليوم. مدقّق v-spell-quran القديم كان يسأل مزوّدَين غير المعتمدَين للكتابة (قرار
   المالك: GPT أو نانو)، وينتظر حتّى ٦ ثوانٍ، ويختلف ناتجه بين مرّة وأخرى، وحارسه (مسافة تحرير ≤ حرفين للكلمة) قبل
   «اخوي→آخوي» و«عمران→عمرن». الآن قاموس عبارات ثابت فقط، والمرجع في الألفاظ الدينيّة رسم المصحف:
   - يُطابَق على كلمات حقيقيّة: المسافة وعلامات الترقيم حدود («انشالله.» تُصحَّح)، والعبارة لا تعبر علامة ترقيم ولا سطرًا،
     وكلّ تكرار يُصحَّح (القاعدة القديمة كانت تأكل المسافة فتفوّت الثاني).
   - أيّ كلمة لا يطابقها القاموس تبقى حرفًا بحرف: الهمزة والمدّة والتشكيل واللهجة والأسماء («اخوي» تبقى «اخوي»).
   - الاسترجاع المشكول من fixKnownPhrases في المحلّل كما كان. بلا lookbehind (Safari القديم يرفضه). */
const __SPELL_PHRASES = [
  [['انشاء', 'الله'], 'إن شاء الله'], [['انشاءالله'], 'إن شاء الله'], [['انشالله'], 'إن شاء الله'], [['انشاالله'], 'إن شاء الله'],
  [['ان', 'شاء', 'الله'], 'إن شاء الله'], [['ان', 'شاءالله'], 'إن شاء الله'], [['ان', 'شاالله'], 'إن شاء الله'], [['ان', 'شالله'], 'إن شاء الله'],
  [['ماشاء', 'الله'], 'ما شاء الله'], [['ماشاءالله'], 'ما شاء الله'], [['ماشالله'], 'ما شاء الله'], [['ما', 'شاالله'], 'ما شاء الله'], [['ما', 'شاءالله'], 'ما شاء الله'],
  [['الحمدالله'], 'الحمد لله'], [['الحمد', 'الله'], 'الحمد لله'],
  [['عبداله'], 'عبدالله'], [['عبد', 'اله'], 'عبد الله'],
  [['جزاك', 'اله'], 'جزاك الله'], [['بارك', 'اله'], 'بارك الله'], [['يرحمه', 'اله'], 'يرحمه الله'],
];
/* v-text-colors (لقطة المالك «حبيبه قلبي»): تاء مربوطة كُتبت هاءً في مضاف يليه مضاف إليه — «حبيبه» ضميرًا لا يليها اسم */
const __SPELL_TA_HEAD = /^(حبيب|غالي|أمير|امير|ملك|قر)ه$/;
const __SPELL_TA_NEXT = ['قلبي', 'عمري', 'روحي', 'عيني', 'ابوها', 'أبوها', 'امها', 'أمها', 'بابا', 'ماما'];
function literalSpellFix(text){
  const parts = String(text == null ? '' : text).split(/(\s+|[،,.!؟?«»"'():;…]+)/); /* [كلمة، فاصل، كلمة، …] والفواصل تبقى كما هي */
  const words = [], seps = [];
  parts.forEach((p, i) => (i % 2 ? seps : words).push(p));
  const bare = (w) => String(w || '').replace(/ـ/g, ''), inline = (s) => /^[ \t\u00a0]+$/.test(s || '');
  let out = '';
  for(let i = 0; i < words.length; ){
    let hit = null;
    for(const [seq, rep] of __SPELL_PHRASES){
      if(i + seq.length > words.length || (hit && seq.length <= hit[0].length)) continue;
      let ok = true;
      for(let j = 0; j < seq.length && ok; j++) ok = bare(words[i + j]) === seq[j] && (j === seq.length - 1 || inline(seps[i + j]));
      if(ok) hit = [seq, rep];
    }
    if(hit){ out += hit[1] + (seps[i + hit[0].length - 1] || ''); i += hit[0].length; continue; }
    const m = __SPELL_TA_HEAD.exec(words[i]);
    out += (m && inline(seps[i]) && __SPELL_TA_NEXT.indexOf(words[i + 1]) >= 0 ? m[1] + 'ة' : words[i]) + (seps[i] || '');
    i++;
  }
  return out;
}
/* الاسم باقٍ كي تبقى نداءات مساري الكتابة والتوليد كما هي؛ متزامن في جوهره بلا شبكة ولا مهلة. */
async function omranSpellFix(txt){
  const t = String(txt == null ? '' : txt).trim();
  if(!t || !/[؀-ۿ]/.test(t)) return txt;
  let out = literalSpellFix(t);
  if(window.__fixKnownPhrases) out = window.__fixKnownPhrases(out);
  return out;
}
/* v-text-replace: آخر صورة هي ناتج طبقة الكتابة نفسها؟ عندها الأساس النظيف (baseB64) هو ما يُكتب عليه ويُرجَع إليه —
   الكتابة على الصورة المحروقة كانت تكدّس النصّ الجديد فوق القديم. */
function __textLayerOwnsImage(c){
  const l = c && c.imageTextLayer, e = c && c.lastEditedImage;
  return !!(l && l.baseB64 && e && e.b64 && (!l.outTail || String(e.b64).slice(-64) === l.outTail));
}
function __imgAbortNote(c){
  c.messages.push({ role:'assistant', content: window.__omranTimedOut
    ? ('⚠️ ' + omranAttachT('axAttachImgDropped', 'انقطع الاتصال قبل وصول الصورة — أعد المحاولة.', 'The connection dropped before the image arrived — please try again.'))
    : omranAttachT('axAttachImgStopped', 'تم إيقاف إنشاء الصورة.', 'Image generation stopped.') });
}
function extractOverlayText(t){
  const spec = window.__parseImageTextSpec ? window.__parseImageTextSpec(t) : null;
  return spec && spec.exactText ? spec.exactText : null;
}
// 🎨 استخراج سطور النص العربي من طلب التصميم (عنوان + اسم + مناسبة)
function extractDesignLines(t){
  t = String(t || '');
  if(!/[\u0600-\u06FF]/.test(t)) return []; // طلب بغير العربية → نترك المولد يكتب
  const lines = [];
  const mTitle = t.match(/(شهادة|شهاده|بطاقة|بطاقه|دعوة|دعوه|تهنئة|تهنئه)\s*(ترقية|ترقيه|تهنئة|تهنئه|تقدير|شكر|تخرج|زواج|نجاح|دعوة|دعوه|عيد ميلاد|ميلاد)?/);
  if(mTitle) lines.push((mTitle[1] + (mTitle[2] ? ' ' + mTitle[2] : '')).trim());
  const mName = t.match(/(?:باسم|بإسم|إلى|الي|للسيد|للسيدة|لـ)\s+(.+?)(?=\s+(?:بمناسبة|بي\s*مناسبة|بمناسبه|في|على|الي\s+وكيل)|$)/);
  if(mName){ const n = mName[1].trim().replace(/[،.]+$/, ''); if(n && n.length <= 60) lines.push(n); }
  const mOcc = t.match(/(?:بمناسبة|بي\s*مناسبة|بمناسبه)\s+(.+)$/);
  if(mOcc){ const o = ('بمناسبة ' + mOcc[1].trim()).replace(/[،.]+$/, ''); if(o.length <= 80) lines.push(o); }
  return lines.slice(0, 3);
}
// 🧠 استخراج سطور التصميم بالذكاء الاصطناعي (Groq → Mistral) مهما كانت صياغة الطلب،
// مع الرجوع للأنماط الثابتة إذا فشل الاستخراج.
async function aiExtractDesignLines(t){
  const rx = extractDesignLines(t);
  if(!/[\u0600-\u06FF]/.test(String(t || ''))) return rx;
  const sys = 'أنت مساعد يستخرج سطور النص التي ستُكتب على تصميم (شهادة/بطاقة/دعوة/بوستر...). أعد JSON فقط بهذا الشكل بالضبط: {"lines":["السطر1","السطر2"]} — من 2 إلى 4 سطور قصيرة: (1) عنوان التصميم مثل "شهادة ترقية" أو "بطاقة تهنئة"، (2) اسم الشخص إن وُجد، (3) المناسبة إن وُجدت مثل "بمناسبة ترقيته إلى وكيل أول"، (4) عبارة تهنئة قصيرة مناسبة. صحح الأخطاء الإملائية في النص المستخرج. لا تكتب أي شرح خارج الـJSON.';
  const messages = [ { role: 'system', content: sys }, { role: 'user', content: String(t) } ];
  for(const p of ['groq', 'mistral']){
    try{
      const r = await callProviderAI(p, messages, () => {});
      const m = String(r || '').match(/\{[\s\S]*\}/);
      if(m){
        const j = JSON.parse(m[0]);
        if(Array.isArray(j.lines)){
          const ls = j.lines.map(s => String(s || '').trim()).filter(s => s && s.length <= 90).slice(0, 4);
          if(ls.length >= 1) return ls;
        }
      }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:1790'); /* جرّب المزود التالي */ }
  }
  return rx;
}
// 🏆 اسأل الكل للتصاميم: كل مزود يقترح صياغته لنصوص الشهادة/البطاقة ثم يُختار أطيبهم
async function competeDesignLines(t){
  const sys = 'أنت كاتب تهانٍ محترف. المطلوب: أعد JSON فقط بهذا الشكل بالضبط: {"lines":["السطر1","السطر2"]} — من 2 إلى 4 سطور قصيرة وراقية لتصميم (شهادة/بطاقة/دعوة...): (1) عنوان التصميم، (2) اسم الشخص إن وُجد، (3) المناسبة إن وُجدت، (4) عبارة تهنئة بليغة ومؤثرة. صحح الأخطاء الإملائية. لا تكتب أي شرح خارج الـJSON.';
  const messages = [ { role: 'system', content: sys }, { role: 'user', content: String(t) } ];
  const provs = ['claude', 'gemini', 'openai', 'groq'];
  const parse = (r) => {
    const m = String(r || '').match(/\{[\s\S]*\}/);
    if(!m) return null;
    try{
      const j = JSON.parse(m[0]);
      if(!Array.isArray(j.lines)) return null;
      const ls = j.lines.map(s => String(s || '').trim()).filter(s => s && s.length <= 90).slice(0, 4);
      return ls.length >= 2 ? ls : null;
    }catch(e){ return null; }
  };
  const results = await Promise.all(provs.map(p => callProviderAI(p, messages, () => {}).then(parse).catch(() => null)));
  const cands = results.filter(Boolean);
  if(!cands.length) return await aiExtractDesignLines(t);
  if(cands.length === 1) return cands[0];
  // حكم سريع يختار أبلغ صياغة
  const judgeSys = 'أنت حكم لغوي. ستصلك عدة صياغات مرقمة لنصوص تصميم. اختر الأبلغ والأجمل والأصح إملائيًا. أعد JSON فقط: {"best":الرقم} بدون أي شرح.';
  const judgeUser = 'الطلب الأصلي: ' + String(t) + '\n\n' + cands.map((c, i) => (i + 1) + ') ' + c.join(' | ')).join('\n');
  for(const p of ['groq', 'mistral']){
    try{
      const r = await callProviderAI(p, [ { role: 'system', content: judgeSys }, { role: 'user', content: judgeUser } ], () => {});
      const m = String(r || '').match(/\{[\s\S]*\}/);
      if(m){
        const n = parseInt(JSON.parse(m[0]).best, 10);
        if(n >= 1 && n <= cands.length) return cands[n - 1];
      }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:1824'); /* جرّب الحكم التالي */ }
  }
  // بدون حكم: الأطول محتوى (غالبًا الأغنى صياغة)
  return cands.sort((a, b) => b.join('').length - a.join('').length)[0];
}
/* v-image-fonts (المالك ٢٨ سبتمبر: «احذف الخط العادي من الصور نهائي وتخلي الخطوط ٤: الديواني والفارسي والكوفي والثلث»؛
   وقبلها بالتدقيق: «ثلث» كان Aref Ruqaa وهو خطّ رقعة، و«ديواني» كان Katibeh وهو نسخ عناوين). الكتابة على الصور بأربعة خطوط
   فقط، كلّ واحد باسمه الحقيقيّ: الثلث Tholoth والديواني UKIJ Diwani Tom مستضافان في assets/fonts (ليسا في Google Fonts؛
   رخصتاهما هناك)، والكوفي Reem Kufi والفارسي Gulzar من Google Fonts. لا Tajawal ولا Amiri ولا Noto في أيّ راسم صور. */
const MAHA_FONTS = {
  thuluth:{css:'Tholoth', url:'/assets/fonts/tholoth.woff2'},
  diwani:{css:'UKIJ Diwani Tom', url:'/assets/fonts/ukij-diwani-tom.woff2'},
  kufi:{css:'Reem Kufi', gf:'Reem+Kufi:wght@700'},
  farsi:{css:'Gulzar', gf:'Gulzar'}
};
/* الأسماء القديمة (طلبات المستخدم وطبقات محفوظة في المحادثات) ← أقرب الأربعة؛ وما سواها (default/modern/'') = الملصق الافتراضيّ */
const MAHA_FONT_ALIAS = { naskh:'thuluth', naskh2:'thuluth', naskhBody:'thuluth', quran:'thuluth', othmani:'thuluth', ruqaa:'diwani', nastaliq:'farsi' };
function mahaImageFont(key){
  const k = String(key || ''), own = Object.prototype.hasOwnProperty;
  return own.call(MAHA_FONTS, k) ? k : own.call(MAHA_FONT_ALIAS, k) ? MAHA_FONT_ALIAS[k] : null;
}
/* حجم الكتابة معامل على الحجم التلقائيّ: «صغير/كبير» قيمة مطلقة، و«أصغر/كبّر» نسبة من الحاليّ؛ محصور كي لا تختفي ولا تغطّي الصورة. */
function __textScale(prev, size){
  const p = Number(prev) > 0 ? Number(prev) : 1;
  const v = size === 'small' ? 0.68 : size === 'large' ? 1.3 : size === 'smaller' ? p * 0.8 : size === 'larger' ? p * 1.25 : p;
  return Math.max(0.4, Math.min(1.7, Math.round(v * 100) / 100));
}
async function mahaLoadFont(key){
  const f = MAHA_FONTS[mahaImageFont(key) || __DESIGN_BODY_FONT];
  /* v-font-real (شكوى: «جربنا كل الخطوط ما في أي خط مرتب»): كان يضيف رابط
     الخط ويرسم فورًا قبل وصول الملف — fonts.load ترجع فارغة لأن قاعدة
     @font-face لم تُقرأ بعد، فيسقط الرسم على الخط العادي في كل مرة أولى.
     الآن: ننتظر تحميل ورقة الأنماط ثم نتحقق فعليًا أن الخط جاهز (حتى 3 ثوانٍ).
     الطلب بلا bold لأن الثلث والديواني والفارسي (Tholoth/UKIJ Diwani Tom/Gulzar) وزنها 400 فقط. */
  if(f.url){ /* v-image-fonts: خطّ مستضاف — قاعدة @font-face مرّة واحدة، ثمّ الانتظار نفسه أدناه حتّى يجهز */
    const fid = 'ff-' + f.url.replace(/^.*\//, '').replace(/\W/g, '-');
    if(!document.getElementById(fid)){
      const st = document.createElement('style');
      st.id = fid;
      st.textContent = '@font-face{font-family:"' + f.css + '";src:url("' + f.url + '") format("woff2");font-display:swap;}';
      document.head.appendChild(st);
    }
  } else if(!document.getElementById('gf-' + f.gf)){ /* v-text-design: المعرّف بالورقة لا بالعائلة — Noto Naskh 700 (naskh2) لا يمنع تحميل 500 */
    await new Promise((res) => {
      const l = document.createElement('link');
      l.id = 'gf-' + f.gf; l.rel = 'stylesheet';
      l.crossOrigin = 'anonymous'; /* v-gfonts-cors: بلا CORS ترمي قراءة cssRules فيكتب html-to-image (تحويل PDF) خطأين في الكونسول */
      l.href = 'https://fonts.googleapis.com/css2?family=' + f.gf + '&display=swap';
      l.onload = res; l.onerror = res;
      document.head.appendChild(l);
      setTimeout(res, 3000);
    });
  }
  const spec = '40px "' + f.css + '"';
  for(let i = 0; i < 20; i++){
    try{ await document.fonts.load(spec, 'عيدكم مبارك'); }catch(_){ __swallow(_, "misc:app-09-attach#3"); }
    try{ if(document.fonts.check(spec, 'عيدكم مبارك')) break; }catch(_){ break; }
    await new Promise(r => setTimeout(r, 150));
  }
  return f.css;
}
/* 🖋️ v-text-design (المالك ٢٧ سبتمبر بعد #804: «ما تغير نفس الشي أخيس من قبل… اريد شي جميل نفس الصوره الي فيها البنات ٤»).
   مقارنته: هناك عنوان ذهبيّ بخطّ نسخ فخم، وأسطر مشكولة أنيقة بظلّ ناعم، وزخرفة رفيعة، في السماء الفارغة بعيدًا عن الوجوه؛ وعندنا
   سطر عريض بحدّ أسود سميك فوق وجه الرجل. الراسم صار «مصمّم ملصق»، وضُبطت أرقامه بلجنة ثلاثة محكّمين قاسوا مرجع المالك نفسه:
   - النصّ «عنوان\n\nأسطر» = عنوان وأبيات؛ عبارة قصيرة (≤٥ كلمات) = عنوان بطل؛ الأطول = أسطر بلا عنوان.
   - العنوان سيّد الكتلة: عرضه نحو ٠٫٨ من عرض الأسطر (٢٫٦–٥٫٢ ضعف خطّها)، Amiri 700 بذهب شمبانيا مرسوم على حبر الحروف، بحافّة
     تحت التعبئة (لا فوقها: الحدّ فوق التعبئة يرسم فواصل عند كلّ وصل حرف) وتوهّج دافئ؛ وكشيدة عرضيّة في العنوان المفرد («البحــر»).
   - الأسطر Noto Naskh Arabic 500 كريميّة بظلّ ناعم، ومسافة ١٫٦٢، وتفاف متوازن بلا كلمة يتيمة، وزخرفة شعريّة تتلاشى أطرافها.
   - المكان: خريطة بروز منعّمة نسبةً لمتوسّط الصورة، وصناديق الوجوه والأشخاص من الخادم عقوبة ثقيلة، بهامش ٩٪ وتوسيط في أطول
     امتداد هادئ، وعمق يمنع الكتلة العليا من النزول على الجزر والأشخاص؛ والمزدحمة كلّها شريط متدرّج أعلى أو أسفل.
   - اللون: ذهبيّ (فضّيّ للصورة الباردة بلا ضوء دافئ)، وبرونزيّ داكن فوق الفاتح؛ لون يطلبه المستخدم يُشتقّ منه طقم نغميّ. وشاح
     مستطيل مريّش خلف الكتلة وحدها حين يزدحم ما تحتها أو يكثر فيه الذهبيّ. */
/* v-image-fonts: الملصق بلا خطّ مسمّى — العنوان ثلث والأسطر ديواني (كانا Amiri وNoto Naskh) */
const __DESIGN_TITLE_FONT = 'thuluth', __DESIGN_BODY_FONT = 'diwani';
const __KASHIDA_JOIN = 'بتثجحخسشصضطظعغفقكلمنهيئ';
function __designText(exact){
  const parts = String(exact || '').split(/\n[ \t]*\n/).map((p) => p.trim()).filter(Boolean);
  let title = parts.length > 1 ? parts[0].replace(/\s*\n\s*/g, ' ') : '';
  let lines = (parts.length > 1 ? parts.slice(1).join('\n') : (parts[0] || '')).split('\n').map((l) => l.trim()).filter(Boolean);
  const words = lines.join(' ').split(/\s+/).filter(Boolean);
  if(!title && lines.length === 1 && words.length <= 5 && lines[0].replace(/[ً-ْٰـ]/g, '').length <= 34){ title = lines[0]; lines = []; } /* عنوان بطل — الطول بلا تشكيل */
  return { title, lines, hero: !!title && !lines.length };
}
/* كشيدة عرض فقط (النصّ المحفوظ حرفيّ): كلمة عنوان واحدة ≥٤ أحرف، وما قبل الأخير يتّصل من الجهتين — «البَحر» ← «البَحــر» */
function __kashida(title){
  const t = String(title || '');
  if(/\s/.test(t.trim())) return t;
  const base = [];
  for(let i = 0; i < t.length; i++) if(!/[ً-ْٰـ]/.test(t[i])) base.push(i);
  if(base.length < 4) return t;
  const last = base[base.length - 1], prev = base[base.length - 2];
  if(__KASHIDA_JOIN.indexOf(t[prev]) < 0 || /ا$/.test(t.slice(0, last + 1).replace(/[ً-ْٰ]/g, ''))) return t;
  let at = prev + 1; while(at < last && /[ً-ْٰ]/.test(t[at])) at++;
  return t.slice(0, at) + 'ــ' + t.slice(at);
}
function __designSaliency(img){
  const gw = 80, gh = Math.max(24, Math.min(240, Math.round(80 * (img.naturalHeight || 1) / (img.naturalWidth || 1))));
  const cv = document.createElement('canvas'); cv.width = gw; cv.height = gh;
  const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, gw, gh);
  const d = cx.getImageData(0, 0, gw, gh).data, n = gw * gh;
  const L = new Float32Array(n), K = new Uint8Array(n), G = new Uint8Array(n), S = new Float32Array(n);
  let sr = 0, sb = 0, warm = 0;
  for(let i = 0; i < n; i++){
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    L[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255; sr += r; sb += b;
    const cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
    K[i] = (cb >= 77 && cb <= 127 && cr >= 137 && cr <= 173) ? 1 : 0;
    const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, l = (mx + mn) / 2, dd = mx - mn;
    if(dd > 0.02){
      const s = dd / (1 - Math.abs(2 * l - 1)), h = ((mx === r / 255 ? ((g - b) / 255 / dd) % 6 : mx === g / 255 ? (b - r) / 255 / dd + 2 : (r - g) / 255 / dd + 4) * 60 + 360) % 360;
      if(h >= 18 && h <= 58 && s > 0.35 && l > 0.3 && l < 0.85) G[i] = 1; /* ذهبيّ النقش: يبتلع العنوان الذهبيّ */
      if(h >= 8 && h <= 45 && s > 0.45 && l > 0.35) warm++;
    }
  }
  const Bl = new Float32Array(n); /* تنعيم ٣×٣ قبل الحوافّ: نسيج الغيم والموج ليس ازدحامًا */
  for(let y = 0; y < gh; y++) for(let x = 0; x < gw; x++){
    let a = 0, c = 0;
    for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){ const yy = y + dy, xx = x + dx; if(yy >= 0 && yy < gh && xx >= 0 && xx < gw){ a += L[yy * gw + xx]; c++; } }
    Bl[y * gw + x] = a / c;
  }
  for(let y = 1; y < gh - 1; y++) for(let x = 1; x < gw - 1; x++){
    const i = y * gw + x;
    const gx = (Bl[i - gw + 1] + 2 * Bl[i + 1] + Bl[i + gw + 1]) - (Bl[i - gw - 1] + 2 * Bl[i - 1] + Bl[i + gw - 1]);
    const gy = (Bl[i + gw - 1] + 2 * Bl[i + gw] + Bl[i + gw + 1]) - (Bl[i - gw - 1] + 2 * Bl[i - gw] + Bl[i - gw + 1]);
    const e = Math.min(1, Math.abs(gx) + Math.abs(gy));
    S[i] = e + K[i] * Math.max(0, e - 0.12) * 1.5; /* البشرة «مع تفاصيل» وجه؛ الجدار البيج والغيم الدافئ ليسا وجوهًا */
  }
  const W1 = gw + 1, sz = W1 * (gh + 1), IS = new Float64Array(sz), IL = new Float64Array(sz), IQ = new Float64Array(sz), IG = new Float64Array(sz);
  let tot = 0;
  for(let y = 0; y < gh; y++) for(let x = 0; x < gw; x++){
    const i = y * gw + x, o = (y + 1) * W1 + x + 1, u = y * W1 + x + 1, l = (y + 1) * W1 + x, ul = y * W1 + x;
    IS[o] = S[i] + IS[u] + IS[l] - IS[ul]; IL[o] = L[i] + IL[u] + IL[l] - IL[ul]; IQ[o] = L[i] * L[i] + IQ[u] + IQ[l] - IQ[ul]; IG[o] = G[i] + IG[u] + IG[l] - IG[ul];
    tot += S[i];
  }
  /* باردة = زرقاء بلا ضوء دافئ (غروب مرجع المالك يبقى ذهبيًّا) */
  return { gw, gh, W1, IS, IL, IQ, IG, mean: tot / n, cool: (sb - sr) / (n * 255) > 0.04 && warm / n < 0.03 };
}
function __designRect(m, fx0, fy0, fx1, fy1){
  const cl = (v, hi) => Math.max(0, Math.min(hi, v));
  const x0 = cl(Math.floor(fx0 * m.gw), m.gw), x1 = cl(Math.ceil(fx1 * m.gw), m.gw), y0 = cl(Math.floor(fy0 * m.gh), m.gh), y1 = cl(Math.ceil(fy1 * m.gh), m.gh);
  const a = Math.max(1, (x1 - x0) * (y1 - y0)), q = (I) => I[y1 * m.W1 + x1] - I[y0 * m.W1 + x1] - I[y1 * m.W1 + x0] + I[y0 * m.W1 + x0];
  const lum = q(m.IL) / a;
  return { sal: q(m.IS) / a, lum, sd: Math.sqrt(Math.max(0, q(m.IQ) / a - lum * lum)), gold: q(m.IG) / a };
}
function __hexHsl(hex){
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if(!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
  return [h, s, l];
}
const __hsl = (h, s, l) => 'hsl(' + Math.round(h) + ',' + Math.round(Math.max(0, Math.min(1, s)) * 100) + '%,' + Math.round(Math.max(0, Math.min(1, l)) * 100) + '%)';
/* 🎨 v-text-ink (مراجعة إعادة البناء): قطبيّة لون المستخدم بالنصوع النسبيّ (WCAG) لا بإضاءة HSL. الأحمر والأزرق والبنفسجيّ والورديّ
   إضاءتها في HSL ٠٫٥١–٠٫٦٦ فعُدّت حبرًا فاتحًا ونصوعها ٠٫١٦–٠٫٢٩، فرُسم خلفها فوق الجدار الفاتح وشاح أسود بنصوعها نفسه (تباين ≈١:١،
   وهو «الدخان» الذي رفضه المالك). الآن (lum = إضاءة ما تحت الكتلة ٠–١، وdarkBg قرار الراسم):
   - حبر فاتح = نصوع > ٠٫٤ (الأبيض والأصفر والسماويّ والفضّيّ والبيج)، وما دونه داكن.
   - تباين ضعيف (lowC): حبر من قطبيّة الخلفيّة نفسها، أو حبر متوسّط فوق فاتحة بتباين < ٢٫٢ (ورديّ/برتقاليّ/رماديّ على جدار فاتح)،
     فحافّة وظلّ بعكس الخلفيّة (haloDark) — اللون نفسه لا يُمسّ.
   - الوشاح (v-text-veil، الجولة الثانية): كان «بقطبيّة الخلفيّة»، و«الشجرة» منطقة مزدحمة تُعدّ داكنة، فصار الكحليّ والأسود والعنّابيّ
     والأخضر والأحمر فوقها بوشاح أسود (دخان داكن حول حبر داكن، تباين ١٫٢–٣٫٦ بعد ٥–١٥). الآن الوشاح بعكس الحبر أمام هذه الخلفيّة:
     يُقاس التباين بعد وشاح أبيض وبعد أسود بشفافيّته (a) ويُختار ما يُبعد الخلفيّة عن الحبر أكثر — فالحبر الداكن وراءه ضباب فاتح،
     والفاتح وراءه ظلّ داكن، ولا يُرسم وشاح يقرّب الخلفيّة من الحبر أبدًا (veil = '' إن لم يرفع التباين). والفاتح فوق الفاتح (أبيض على
     جدار) بلا وشاح: الأسود وراءه هو «الدخان» الذي رفضه المالك، والأبيض من قطبيّته — الحافّة وحدها تحمله. دالّة خالصة تُختبر في vm. */
function __textInk(hex, lum, darkBg, a){
  const lin = (i) => { const v = parseInt(String(hex).slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const inkY = 0.2126 * lin(1) + 0.7152 * lin(3) + 0.0722 * lin(5), bgY = Math.pow(Math.max(0, Math.min(1, Number(lum) || 0)), 2.2);
  const cr = (Math.max(inkY, bgY) + 0.05) / (Math.min(inkY, bgY) + 0.05);
  const lightInk = inkY > 0.4, lowC = (lightInk ? !darkBg : !!darkBg) || (!darkBg && cr < 2.2);
  const l0 = Math.max(0, Math.min(1, Number(lum) || 0)), va = Number(a) > 0 ? Math.min(1, Number(a)) : 0.35;
  const crTo = (y) => (Math.max(inkY, y) + 0.05) / (Math.min(inkY, y) + 0.05);
  const crLight = crTo(Math.pow(l0 + va * (1 - l0), 2.2)), crDark = crTo(Math.pow(l0 * (1 - va), 2.2));
  /* ولا ضباب فاتح خلف حبر فاتح أبدًا، ولا وشاح داكن فوق منطقة فاتحة (≥ ٠٫٥) خلف حبر غير فاتح (برتقاليّ/فيروزيّ/رماديّ على الشجرة):
     هو الدخان نفسه ولو رفع الرقم */
  const darkOk = lightInk || l0 < 0.5, best = !lightInk && (!darkOk || crLight >= crDark) ? 'light' : darkOk ? 'dark' : '';
  const veil = lightInk && !darkBg ? '' : (best === 'light' ? crLight : best === 'dark' ? crDark : 0) > cr ? best : '';
  /* الحافّة للحبر المتوسّط (نصوع > ٠٫٢٥: ورديّ/فيروزيّ/رماديّ/برتقاليّ) فوق منطقة فاتحة مزدحمة (الشجرة) داكنة كما فوق الجدار: الوشاح
     هناك فاتح، والحافّة البيضاء حول حبر متوسّط فوق ضباب فاتح تذيب الحروف */
  return { inkY, bgY, cr, lightInk, lowC, haloDark: lowC ? !darkBg || (!lightInk && inkY > 0.25 && l0 >= 0.5) : lightInk, veil, crLight, crDark };
}
/* 📐 v-text-layout (لقطة المالك ٢٧ سبتمبر: «اكتب على اليمين مشكور اخوي» ← «على / اليمين / مشكور / آخوي» كلمةً في كلّ سطر، في
   عمود ضيّق على اليسار): العبارة القصيرة كانت «عنوانًا بطلًا» بخطّ ٠٫١١٨ من الضلع لا يُقاس على العرض فيلتفّ كلمةً كلمةً داخل
   أعمدة ٠٫٢٢–٠٫٤٤، و«right» و«bottom-right» كانا يسقطان صامتَين إلى «تلقائيّ». الكتلة القصيرة تُبنى الآن من قواعد ثابتة:
   - ≤٦ كلمات: الخطّ = أصغرُ سقفه (٠٫١٢W و٠٫١١H) وعرضِ الجهة ÷ عرض السطر كاملًا. سطر واحد متى بلغ ٠٫٠٧W، وكلمتان سطر واحد
     دائمًا (حتّى أرضيّة ٠٫٠٤٥W)، و٣–٦ كلمات سطران متوازنان (كلمتان على الأقلّ في كلّ سطر من ٤ فصاعدًا) فقط إن كبر بهما الخطّ
     ١٫٢ ضعفًا. لا ثلاثة أسطر ولا كلمة في كلّ سطر أبدًا.
   - أكثر من ٦: أسطر متوازنة العرض بعدد ⌈ن/٥⌉ (حتّى ٤)، والخطّ حتّى ٠٫٠٧٥W وأرضيّته ٠٫٠٤٥W (كان ٠٫٠٣٦ من الضلع فلا يُقرأ).
   - المحاذاة تتبع المرساة: يمين ← محاذاة يمنى عند W−٠٫٠٦W، يسار ← يسرى عند ٠٫٠٦W، والوسط وسط.
   - الجانب المسمّى قيد صلب لا يُعبَر. الجانب وحده (المحلّل يعلّمه positionFlex فيصل «right»/«left») يختار أعلاه أو وسطه أو
     أسفله بالهدوء والوجوه؛ والرأسيّ المسمّى يُحترم ولا يُزاح إلّا عن وجه. التلقائيّ: أعلى/أسفل × وسط ٠٫٨٤W أو جانب ٠٫٤٦W،
     بعقوبة ٠٫١٥ لكلّ سطر زائد و٠٫٥ للخطّ الأصغر من ٠٫٠٧W. الازدحام تحت موضع مسمّى لا ينقل الكتابة: الوشاح المريّش يكفي.
   دالّة الكتلة خالصة بلا DOM (تُختبر في vm): em(s) عرض النصّ بخطّ ١px، وrate(x0,y0,x1,y1) هدوء المستطيل الكسريّ أو null. */
function __textPosNorm(position){
  const raw = String(position == null ? '' : position).trim().toLowerCase();
  if(!raw || raw === 'auto') return { side: '', vert: '', flex: false, auto: true, unknown: false };
  let side = '', vert = '', bad = false;
  raw.split(/[\s_-]+/).forEach((t) => {
    if(t === 'right' || t === 'left'){ if(side && side !== t) bad = true; side = t; }
    else if(t === 'top' || t === 'bottom'){ if(vert && vert !== 'center' && vert !== t) bad = true; vert = t; }
    else if(t === 'center' || t === 'centre' || t === 'middle'){ if(!vert) vert = 'center'; }
    else bad = true;
  });
  /* قيمة مجهولة لا تسقط صامتة: التلقائيّ مع علَم يقرؤه الراسم فيسجّله */
  if(bad || (!side && !vert)) return { side: '', vert: '', flex: false, auto: true, unknown: true };
  return { side, vert, flex: !!side && !vert, auto: false, unknown: false };
}
/* ما يُمرَّر للراسم ويُحفظ في الطبقة: «auto» حين لم يُسمَّ موضع، والجانب وحده حين سمّى المستخدم جانبًا بلا ارتفاع */
function __textPosArg(position, auto, flex){
  if(auto) return 'auto';
  const p = String(position || '').trim(), m = /^(right|left)-(?:center|middle)$/.exec(p);
  return flex && m ? m[1] : (p || 'auto');
}
/* v-text-flex (مراجعة إعادة البناء): موضع إعادة التنسيق/النقل — علَم المحلّل positionFlex (أعلى الناتج أو داخل styleEdit) إن وصل؛
   وإن غاب (مسار «loose»: «لا، على اليمين»، «خله يمين») فالجانب بلا كلمة وسط مرن، لا «right-center» مثبّتًا في منتصف الارتفاع
   فوق صدور الناس. «يمين الوسط/بالنص» يبقى وسطًا. */
function __textStylePos(spec, text){
  const se = spec && spec.styleEdit, p = se && se.position;
  if(!p) return null;
  const flex = typeof spec.positionFlex === 'boolean' ? spec.positionFlex : typeof se.positionFlex === 'boolean' ? se.positionFlex
    : !/وسط|منتصف|مركز|(?:^|\s)(?:في|ف)\s+(?:ال)?نص(?=\s|$)|(?:^|\s)(?:بال|فال|ب)نص(?=\s|$)|middle|cent(?:er|re)/i.test(String(text || ''));
  return __textPosArg(p, false, flex);
}
function __textBlockLayout(o){
  const W = o.W, H = o.H, sc = Number(o.sc) > 0 ? Number(o.sc) : 1, em = o.em, body = o.role === 'body', pos = o.pos;
  const src = (o.lines || []).map((l) => String(l).replace(/\s+/g, ' ').trim()).filter(Boolean);
  const words = src.join(' ').split(' ').filter(Boolean), n = words.length;
  /* v-text-size (مراجعة إعادة البناء: «كبّر الخط» أعاد الصورة نفسها بايتًا ببايت): الحجم كان يضرب السقوف وحدها، والخطّ = أصغرُ
     السقف وعرضِ الجهة ÷ السطر — فحين يحدّه العرض (كلّ جانب لعبارة أعرض من ~٤em، وكلّ نصّ طويل، والتلقائيّ) لا يتغيّر شيء،
     و«صغّر» قد يقلب الموضع فيكبر الخطّ. الآن الكتلة تُلاءَم ويُختار موضعها بالحجم الطبيعيّ (١)، ثمّ تُضرب في الحجم بعد الملاءمة. */
  const FMAX = Math.min(0.12 * W, 0.11 * H), HERO_MIN = 0.07 * W, FMIN = 0.045 * W, BODY_MAX = 0.075 * W;
  const mX = 0.06 * W, mY = 0.045 * H, SIDE_W = 0.46 * W, MID_W = 0.84 * W;
  const LH = o.lh || (body ? 1.52 : 1.3), ink = o.ink || { a: 0.8, d: 0.3 }, orn = o.orn == null ? (body ? 1.2 : 0.41) : o.orn;
  const widest = (ls) => ls.reduce((m, l) => Math.max(m, em(l)), 0);
  const hOf = (nl, F) => body ? F * (LH * nl + orn) : F * (ink.a + LH * (nl - 1) + ink.d + orn);
  /* k أسطر بأصغر «أعرض سطر» (تقسيم خطّيّ ديناميكيّ على عروض الكلمات) */
  const balanced = (ws, k) => {
    const N = ws.length; k = Math.max(1, Math.min(k, N));
    const sp = em(' '), pre = [0]; ws.forEach((w, i) => pre.push(pre[i] + em(w)));
    const span = (i, j) => pre[j] - pre[i] + sp * (j - i - 1);
    let D = []; for(let j = 0; j <= N; j++) D.push(j ? span(0, j) : 0);
    const cuts = [];
    for(let m = 2; m <= k; m++){
      const E = new Array(N + 1).fill(Infinity), C = new Array(N + 1).fill(0);
      for(let j = m; j <= N; j++) for(let i = m - 1; i < j; i++){ const v = Math.max(D[i], span(i, j)); if(v < E[j]){ E[j] = v; C[j] = i; } }
      cuts.push(C); D = E;
    }
    const out = []; let j = N;
    for(let m = k; m >= 2; m--){ const i = cuts[m - 2][j]; out.unshift(ws.slice(i, j).join(' ')); j = i; }
    out.unshift(ws.slice(0, j).join(' '));
    return out;
  };
  /* أضيق سطرين لـ٣–٦ كلمات بلا كلمة يتيمة من ٤ فصاعدًا */
  const twoLines = () => {
    let best = null;
    for(let k = 1; k < n; k++){
      if(n >= 4 && (k === 1 || k === n - 1)) continue;
      const two = [words.slice(0, k).join(' '), words.slice(k).join(' ')], m = widest(two);
      if(!best || m < best.m) best = { two, m };
    }
    return best;
  };
  const fit = (maxW) => {
    let lines = [words.join(' ')], F;
    if(src.length > 1){ /* أسطر كتبها المستخدم بنفسه تُحترم، ويُقسم منها ما لا يسعه العرض عند الأرضيّة */
      lines = src.slice();
      if(widest(lines) * FMIN > maxW) lines = [].concat.apply([], src.map((l) => { const ws = l.split(' '); let k = 1; while(k < ws.length && widest(balanced(ws, k)) * FMIN > maxW) k++; return balanced(ws, k); }));
      F = Math.min(n <= 6 ? FMAX : BODY_MAX, maxW / Math.max(1e-6, widest(lines)));
    }else if(n <= 6){
      const F1 = Math.min(FMAX, maxW / Math.max(1e-6, em(lines[0])));
      F = F1;
      /* ٣–٦ كلمات: سطران متوازنان حين يكبر بهما الخطّ ٣٠٪ فأكثر (لا حين يضيق عن الحدّ الأدنى وحده) — «ألف مبروك / يا بطل»
         بخطّ العنوان أجمل من سطر واحد صغير في جانب الصورة؛ كلمتان تبقيان سطرًا واحدًا دائمًا. */
      if(n >= 3 && F1 < 0.85 * FMAX){
        const best = twoLines();
        const F2 = best ? Math.min(FMAX, maxW / Math.max(1e-6, best.m)) : 0;
        if(F2 >= (F1 < HERO_MIN ? 1.2 : 1.3) * F1){ lines = best.two; F = F2; }
      }
    }else{
      let k = Math.min(4, Math.ceil(n / 5));
      lines = balanced(words, k);
      while(k < n && widest(lines) * FMIN > maxW){ k++; lines = balanced(words, k); }
      F = Math.min(BODY_MAX, maxW / Math.max(1e-6, widest(lines)));
    }
    const lw = Math.max(1e-6, widest(lines));
    F = Math.min(Math.max(F, FMIN), (W - 2 * mX) / lw, (H - 2 * mY) / Math.max(1e-6, hOf(lines.length, 1)));
    F = Math.max(1, Math.floor(F));
    return { lines, F, w: lw * F, h: hOf(lines.length, F), maxW };
  };
  const cache = {}, fitFor = (maxW) => cache[maxW] || (cache[maxW] = fit(maxW));
  const boxes = (o.boxes || []).filter((b) => b && Array.isArray(b.box) && b.box.length === 4);
  const hit = (x0, y0, x1, y1, facesOnly) => boxes.reduce((acc, b) => {
    if(facesOnly && b.label !== 'face') return acc;
    const ix = Math.max(0, Math.min(x1, b.box[2]) - Math.max(x0, b.box[0])), iy = Math.max(0, Math.min(y1, b.box[3]) - Math.max(y0, b.box[1]));
    return acc + (ix * iy / Math.max(1e-4, (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]))) * (b.label === 'face' ? 4 : 1.1);
  }, 0);
  const vTop = (vert, B) => vert === 'top' ? mY : vert === 'bottom' ? H - mY - B.h : (H - B.h) / 2;
  const slot = (side, vert, top) => {
    const B = fitFor(side ? SIDE_W : MID_W);
    const x0 = side === 'right' ? W - mX - B.w : side === 'left' ? mX : (W - B.w) / 2;
    const k = { side, vert, L: B, x0, base: vTop(vert, B) };
    k.top = Math.max(0, Math.min(H - B.h, top == null ? k.base : top));
    const f = [x0 / W, k.top / H, (x0 + B.w) / W, (k.top + B.h) / H];
    k.st = o.rate ? o.rate(f[0], f[1], f[2], f[3]) : null;
    k.rel = k.st && isFinite(k.st.rel) ? k.st.rel : 0.5;
    k.face = hit(f[0], f[1], f[2], f[3], true); k.hit = hit(f[0], f[1], f[2], f[3], false);
    k.extra = B.lines.length - 1; k.small = n <= 6 && B.F < HERO_MIN ? 1 : 0;
    return k;
  };
  /* الرأسيّ المسمّى لا يُزاح إلّا عن وجه: أقرب ارتفاع بلا وجه على الجهة نفسها */
  const slides = (side, vert) => {
    const k0 = slot(side, vert), out = [k0];
    if(k0.face) for(let y = mY; y <= H - mY - k0.L.h; y += 0.02 * H) out.push(slot(side, vert, y));
    return out;
  };
  let cand = [];
  if(pos.auto){
    ['', 'right', 'left'].forEach((s) => ['top', 'bottom'].forEach((v) => cand.push(slot(s, v))));
    cand.forEach((k) => { k.cost = 0.3 * k.rel + k.hit + 0.15 * k.extra + 0.5 * k.small + (k.vert === 'bottom' ? 0.02 : 0) + (k.side ? 0.01 : 0); });
  }else if(pos.flex){
    ['top', 'center', 'bottom'].forEach((v) => cand.push(slot(pos.side, v)));
    cand.forEach((k) => { k.cost = 0.3 * k.rel + k.hit + 0.15 * k.extra + (k.vert === 'center' ? 0.05 : k.vert === 'bottom' ? 0.02 : 0); });
  }else{
    (pos.side ? [pos.side] : ['', 'right', 'left']).forEach((s) => { cand = cand.concat(slides(s, pos.vert)); });
    cand.forEach((k) => { k.cost = 10 * k.face + Math.abs(k.top - k.base) / H + (k.side !== pos.side ? 0.05 : 0) + 0.15 * k.extra + 0.2 * k.small; });
  }
  cand.sort((a, b) => a.cost - b.cost);
  /* v-text-size: الموضع نفسه بأيّ حجم (فـ«كبّر/صغّر» لا تنقل الكتابة)، والخطّ = خطّ الموضع × الحجم محصورًا بالصورة كلّها لا بعرض الجهة.
     «أكبر» يضيق عنه العرض؟ سطر متوازن زائد (لا كلمة يتيمة، وكلمتان سطر واحد، وأسطر المستخدم كما هي). الحافّة المرساة ثابتة:
     الجانب ينمو إلى الداخل، والأعلى إلى أسفل، والأسفل إلى أعلى، والوسط من مركزه. */
  const k = cand[0], B0 = k.L;
  const room = (ls) => Math.min((W - 2 * mX) / Math.max(1e-6, widest(ls)), (H - 2 * mY) / Math.max(1e-6, hOf(ls.length, 1)));
  const at = (B) => ({ x0: k.side === 'right' ? W - mX - B.w : k.side === 'left' ? mX : (W - B.w) / 2,
    top: Math.max(0, Math.min(H - B.h, k.vert === 'bottom' ? k.top + B0.h - B.h : k.vert === 'center' ? k.top + (B0.h - B.h) / 2 : k.top)) });
  /* v-text-face (الجولة الثانية: «كبّر» الثانية والثالثة كتبتا «يا بطل» فوق رؤوس البنات): النموّ لا يزيد تغطية أيّ وجه عمّا كانت
     بالحجم الطبيعيّ (بهامش ~٠٫٤٪ للتقريب). الكتلة الكبيرة تحتوي الصغيرة رأسيًّا (لا تقفز): مكانها المرسى أوّلًا، ثمّ أقرب ارتفاع بين
     الحدّين يخلو فيه الوجه (الوسط الملاصق لوجه ينمو بعيدًا عنه)، ثمّ خطّ أصغر؛ ويُجرَّب سطر أقلّ (نموّ عرضًا لا نزولًا) أو أكثر،
     ويُؤخذ أكبرها. بلا وجوه كما كان. */
  const gap = 0.004, faces = boxes.filter((b) => b.label === 'face');
  const ovs = (x0, top, B) => faces.map((b) => Math.max(0, Math.min((x0 + B.w) / W + gap, b.box[2]) - Math.max(x0 / W - gap, b.box[0])) * Math.max(0, Math.min((top + B.h) / H + gap, b.box[3]) - Math.max(top / H - gap, b.box[1])));
  const ov0 = ovs(k.x0, k.top, B0), okAt = (x0, top, B) => ovs(x0, top, B).every((v, i) => v <= ov0[i] + 1e-9);
  const sized = (ls, F) => { const lw = widest(ls); return { lines: ls, F, w: lw * F, h: hOf(ls.length, F), maxW: B0.maxW }; };
  const place = (B) => { /* ارتفاع بلا وجه جديد أو null */
    const p = at(B); if(!faces.length || okAt(p.x0, p.top, B)) return p.top;
    /* داخل هامش الصورة (لا تلتصق بحافّتها) ما لم تكن الكتلة الطبيعيّة خارجه */
    const lo = Math.max(Math.min(k.top, mY), k.top + B0.h - B.h), hi = Math.min(k.top, Math.max(H - mY, k.top + B0.h) - B.h), ts = [lo, hi];
    if(hi < lo - 1e-6) return null;
    for(let t = lo + 0.01 * H; t < hi; t += 0.01 * H) ts.push(t);
    ts.sort((u, v) => Math.abs(u - p.top) - Math.abs(v - p.top));
    for(const t of ts) if(t <= hi + 1e-6 && okAt(p.x0, t, B)) return t;
    return null;
  };
  let B = B0, top0 = null, blocked = false;
  if(sc !== 1){
    const want = B0.F * sc;
    const grow = (ls) => {
      const F = Math.min(want, room(ls));
      if(sc < 1 || !faces.length) return { F, top: null };
      for(let f = F; f > B0.F; f = Math.ceil(f) - 1){ const t = place(sized(ls, f)); if(t != null) return { F: f, top: t }; }
      return { F: B0.F, top: null };
    };
    let lines = B0.lines, g = grow(lines);
    if(sc > 1 && g.F < want && src.length <= 1 && n >= 3){
      const t2 = n <= 6 && lines.length < 2 ? twoLines() : null, opts = t2 ? [t2.two] : [];
      for(let kk = lines.length + 1; n > 6 && kk <= Math.min(n, lines.length + 4); kk++) opts.push(balanced(words, kk));
      /* وجه تحت النموّ؟ أسطر أقلّ (أعرض وأقصر) */
      if(faces.length && g.F < Math.min(want, room(lines))){
        if(n <= 6 && lines.length > 1) opts.push([words.join(' ')]);
        for(let kk = lines.length - 1; n > 6 && kk >= Math.max(1, lines.length - 3); kk--) opts.push(balanced(words, kk));
      }
      opts.forEach((ls) => { const r = grow(ls); if(r.F > g.F){ lines = ls; g = r; } });
    }
    B = sized(lines, Math.max(1, Math.floor(g.F)));
    if(g.top != null && faces.length){ const p = at(B), t = okAt(p.x0, p.top, B) ? null : place(B); top0 = okAt(p.x0, p.top, B) ? null : t != null ? t : g.top; }
    /* الجولة ٣ (المراجعة: وجه ملاصق للكتلة فـ«كبّر» يرجّع الصورة نفسها — شكوى المالك «ما تغير شي»): لم ينمُ ١٠٪؟ أقرب ارتفاع
       خالٍ من الوجه في الجهة نفسها ولو انتقلت الكتلة. لا مكان أبدًا = لا نغطّي الوجه ولا نسكت: blocked فيقول العميل ذلك صراحة. */
    const target = Math.min(want, room(lines));
    if(sc > 1 && faces.length && B.F < B0.F * 1.1 && target >= B0.F * 1.1){
      let hit = null;
      for(let f = target; f >= B0.F * 1.1 && !hit; f = Math.ceil(f) - 1){
        const Bf = sized(lines, f), p = at(Bf), ts = [];
        for(let t = mY; t <= H - mY - Bf.h + 1e-6; t += 0.01 * H) ts.push(t);
        ts.sort((u, v) => Math.abs(u - p.top) - Math.abs(v - p.top));
        for(const t of ts) if(okAt(p.x0, t, Bf)){ hit = { B: Bf, top: t }; break; }
      }
      if(hit){ B = hit.B; top0 = hit.top; }
    }
    blocked = sc > 1 && B.F < B0.F * 1.05;
  }
  const { x0 } = at(B), top = top0 != null ? top0 : at(B).top;
  return { lines: B.lines, F: B.F, w: B.w, h: B.h, x0, top, side: k.side, vert: k.vert, align: k.side || 'center', ax: k.side === 'right' ? W - mX : k.side === 'left' ? mX : W / 2, cost: k.cost, rel: k.rel, st: k.st, n: cand.length, words: n, blocked };
}
/* القياس بالخطّ المرسوم فعلًا: إن لم يجهز بعد مهلة mahaLoadFont ننتظر document.fonts.ready بحدّ ٢٫٥ث قبل القياس —
   الخطّ الاحتياطيّ أعرض فكان يحوّل ثلاثة أسطر إلى أربعة (لقطة المالك). */
async function __textFontsReady(specs, sample){
  try{
    if(!document.fonts || !document.fonts.check) return true;
    const ok = () => specs.every((s) => document.fonts.check(s, sample));
    if(ok()) return true;
    await Promise.race([
      Promise.all(specs.map((s) => document.fonts.load(s, sample).catch((e) => { __swallow(e, 'img:text-font-load'); return null; }))).then(() => document.fonts.ready),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
    return ok();
  }catch(e){ __swallow(e, 'img:text-fonts-ready'); return false; }
}
/* avoid: صناديق الوجوه/الأشخاص من الخادم [{box:[x0,y0,x1,y1] من ٠ إلى ١, label:'face'|'person'}] — تُحفظ في الطبقة */
async function overlayTextOnImage(b64, mime, txt, fontKey, colorStr, position, scale, avoid){
  window.__textGrowBlocked = false; /* الجولة ٣: «كبّر» بلا مكان خالٍ من الوجوه — يقرؤه مسار التنسيق فيصارح */
  const exact = String(txt == null ? '' : txt).replace(/\r\n?/g, '\n');
  if(!exact.trim()) throw new Error('missing_exact_text');
  const fk = mahaImageFont(fontKey), named = !!fk;
  /* الثلث والديواني والفارسي بوزن واحد 400 — طلب 700 كان يصنع تغليظًا اصطناعيًّا يشوّه اتصال الحروف؛ والكوفي 700 حقيقيّ */
  const fontWeight = fk === 'kufi' ? '700' : '400';
  const titleCss = await mahaLoadFont(named ? fk : __DESIGN_TITLE_FONT), bodyCss = await mahaLoadFont(named ? fk : __DESIGN_BODY_FONT);
  const titleW = named ? fontWeight : '400', bodyW = named ? fontWeight : '400';
  const fontsOk = await __textFontsReady([titleW + ' 40px "' + titleCss + '"', bodyW + ' 40px "' + bodyCss + '"'], exact.replace(/\s+/g, ' ').trim().slice(0, 60));
  const __sc = Math.max(0.4, Math.min(1.7, Number(scale) > 0 ? Number(scale) : 1));
  const T = __designText(exact);
  const titleShown = !named && T.title ? __kashida(T.title) : T.title;
  /* الملصق («عنوان\n\nأسطر» المؤلَّف) باقٍ كما صُمّم؛ كلّ ما عداه (عبارة حرفيّة، أسطر، دعاء بلا عنوان) كتلة v-text-layout */
  const poster = !!(T.title && T.lines.length), P = __textPosNorm(position);
  if(P.unknown) __swallow(new Error('unknown_text_position:' + String(position)), 'img:text-position');
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try{
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const W = c.width, H = c.height, base = Math.min(W, H);
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        ctx.textAlign = 'center';
        ctx.direction = /[؀-ۿ]/.test(exact) ? 'rtl' : 'ltr';
        const fam = (css) => '"' + css + '", "Tholoth", "UKIJ Diwani Tom", "Reem Kufi", serif'; /* v-image-fonts: لا خطّ عاديّ احتياطًا */
        const setT = (px) => { ctx.font = titleW + ' ' + px + 'px ' + fam(titleCss); try{ ctx.wordSpacing = '0px'; }catch(e){ __swallow(e, 'img:design-ws'); } };
        const setB = (px) => { ctx.font = bodyW + ' ' + px + 'px ' + fam(bodyCss); try{ ctx.wordSpacing = '0.06em'; }catch(e){ __swallow(e, 'img:design-ws'); } };
        const wrap = (text, maxW) => {
          const words = String(text).split(/\s+/).filter(Boolean), out = []; let row = '';
          words.forEach((w) => { const next = row ? row + ' ' + w : w; if(row && ctx.measureText(next).width > maxW){ out.push(row); row = w; } else row = next; });
          if(row) out.push(row);
          return out;
        };
        /* تفاف متوازن: أضيق عرض يعطي عدد الأسطر نفسه — لا كلمة يتيمة («راجعون» وحدها) */
        const wrapBal = (text, maxW) => {
          const g = wrap(text, maxW); if(g.length < 2) return g;
          let lo = maxW / g.length, hi = maxW, best = g;
          for(let i = 0; i < 9; i++){ const mid = (lo + hi) / 2, r = wrap(text, mid); if(r.length <= g.length){ best = r; hi = mid; } else lo = mid; }
          return best;
        };
        const widest = (arr) => arr.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
        const ink = (arr) => arr.reduce((m, l) => { const t = ctx.measureText(l); return { a: Math.max(m.a, t.actualBoundingBoxAscent || 0), d: Math.max(m.d, t.actualBoundingBoxDescent || 0) }; }, { a: 0, d: 0 });
        /* قياس الكتلة: الأسطر أوّلًا، ثمّ العنوان من عرضها (سيّد الكتلة)، والارتفاع من حبر الحروف لا من صندوق السطر */
        const measure = (maxW, maxH, k0, s) => { /* s: الحجم (المرشّحون بالطبيعيّ ١، والمختار يُعاد قياسه بحجم المستخدم) */
          const S = s || 1, kk = k0 || 1, bMin = Math.max(10, Math.round(Math.max(base * 0.025, W * 0.026) * S));
          let bFs = Math.max(bMin, Math.round(base * 0.03 * S * Math.max(0.9, kk))), tFs = 0, L = null; /* v-text-layout: القياس للملصق وحده (العبارة والأسطر بلا عنوان في __textBlockLayout) */
          for(let k = 0; k < 48; k++){
            setB(bFs); const bl = [].concat.apply([], T.lines.map((l) => wrapBal(l, maxW))), bw = widest(bl);
            let tl = [], tw = 0, ti = { a: 0, d: 0 };
            if(titleShown){
              setT(100); const t100 = Math.max(1, ctx.measureText(titleShown).width / 100);
              if(!tFs) tFs = Math.round(Math.min(Math.max(0.8 * bw / t100, 2.6 * bFs), 5.2 * bFs, base * 0.15 * S));
              tFs = Math.min(tFs, Math.floor(maxW / t100)); /* العنوان القصير سطر واحد */
              setT(tFs); tl = wrapBal(titleShown, maxW); tw = widest(tl); ti = ink(tl);
            }
            const tLH = tFs * 1.15, bLH = bFs * (fk === 'farsi' ? 1.85 : 1.52); /* النستعليق ينحدر: مسافة أكبر */
            const titleH = tl.length ? ti.a + (tl.length - 1) * tLH + ti.d : 0;
            const gap = tl.length && bl.length ? Math.max(0.45 * bFs, 0.1 * tFs) : 0;
            const orn = Math.max(bl.length ? bFs : tFs * 0.34, tFs * 0.3) * 1.2;
            L = { tFs, bFs, tl, bl, tLH, bLH, ti, gap, orn, titleH, maxW, maxH, k0: kk, w: Math.max(tw, bw), h: titleH + gap + bl.length * bLH + orn };
            if(L.h <= maxH && L.w <= maxW) break;
            if(tl.length && tw > maxW) tFs = Math.max(12, Math.round(tFs * 0.93));
            else if(bl.length && bFs > bMin) { bFs = Math.max(bMin, Math.round(bFs * 0.93)); tFs = Math.round(tFs * 0.93); }
            else if(bl.length && tl.length && tFs > 2.6 * bFs) tFs = Math.max(Math.round(2.6 * bFs), Math.round(tFs * 0.93)); /* الأسطر عند حدّ القراءة: العنوان يتنازل أوّلًا */
            else { tFs = Math.max(12, Math.round(tFs * 0.93)); bFs = Math.max(10, Math.round(bFs * 0.93)); }
          }
          return L;
        };
        let sal = null; try{ sal = __designSaliency(img); }catch(e){ __swallow(e, 'img:design-saliency'); }
        const boxes = (Array.isArray(avoid) ? avoid : []).filter((o) => o && Array.isArray(o.box) && o.box.length === 4);
        let pick = null, nCand = 0;
        if(poster){
        /* عمود بجانب شخص وحيد: عرضه المساحة الحرّة فعلًا (من صناديقه) لا ٠٫٢٨ ثابتة */
        let colW = W * 0.28;
        if(boxes.length){ const bx0 = Math.min.apply(null, boxes.map((o) => o.box[0])), bx1 = Math.max.apply(null, boxes.map((o) => o.box[2])); colW = Math.max(W * 0.22, Math.min(W * 0.44, Math.max(bx0, 1 - bx1) * W - W * 0.08)); }
        const narrow = measure(W * 0.44, H * 0.5), broad = measure(W * 0.6, H * 0.42), wide = measure(W * 0.84, H * 0.36), mid = measure(W * 0.42, H * 0.42, 0.86), small = measure(W * 0.38, H * 0.34, 0.74), column = measure(colW, H * 0.6, 0.8);
        const mX = W * 0.09, mY = H * 0.035;
        const cand = [];
        const add = (L, cx, top, prior, anchor) => { if(top < 0 || top + L.h > H || cx - L.w / 2 < 0 || cx + L.w / 2 > W) return; cand.push({ L, cx, top, prior, anchor: anchor || 'c' }); };
        /* توسيط الكتلة في أطول امتداد هادئ عند ارتفاعها — مرجع المالك متوسّط السماء لا لاصق بالحافّة */
        const runCx = (L, top) => {
          if(!sal) return null;
          const N = 50, cols = []; for(let i = 0; i < N; i++){ const r = __designRect(sal, i / N, top / H, (i + 1) / N, (top + L.h) / H); cols.push(r.sal / (sal.mean + 0.01) < 0.55); }
          let best = null, s0 = -1; for(let i = 0; i <= N; i++){ if(i < N && cols[i]){ if(s0 < 0) s0 = i; } else if(s0 >= 0){ if(!best || i - s0 > best[1] - best[0]) best = [s0, i]; s0 = -1; } }
          if(!best) return null;
          return Math.max(mX + L.w / 2, Math.min(W - mX - L.w / 2, ((best[0] + best[1]) / 2 / N) * W));
        };
        /* v-text-layout: المواضع مطبَّعة (right/bottom-right/right-bottom…)؛ الجانب وحده يختار ارتفاعه، والجانب قيد صلب */
        if(P.side){
          const L = narrow, cx = P.side === 'right' ? W - mX - L.w / 2 : mX + L.w / 2;
          (P.flex ? ['top', 'center', 'bottom'] : [P.vert]).forEach((v) => add(L, cx, v === 'top' ? mY : v === 'bottom' ? H - mY - L.h : (H - L.h) / 2, P.flex ? (v === 'center' ? 0.05 : v === 'bottom' ? 0.02 : 0) : 0, P.side[0]));
          if(!cand.length) add(L, cx, Math.max(0, Math.min(H - L.h, P.vert === 'top' ? mY : P.vert === 'bottom' ? H - mY - L.h : (H - L.h) / 2)), 0, P.side[0]);
        }else if(P.vert){
          add(wide, W / 2, P.vert === 'top' ? mY : P.vert === 'bottom' ? H - mY - wide.h : (H - wide.h) / 2, 0);
        }else{
          [[narrow, 0], [mid, 0.03], [small, 0.08]].forEach(([L, sp]) => [[mY, 0], [H * 0.2, 0.06], [H - mY - L.h, 0.03]].forEach(([top, p]) => {
            add(L, W - mX - L.w / 2, top, p + sp, 'r'); add(L, mX + L.w / 2, top, p + sp, 'l'); add(L, W / 2, top, p + sp + 0.02);
            const rc = runCx(L, top); if(rc != null) add(L, rc, top, p + sp - 0.01);
          }));
          [[mY, 0.02], [H - mY - broad.h, 0.05]].forEach(([top, p]) => { add(broad, W / 2, top, p); const rc = runCx(broad, top); if(rc != null) add(broad, rc, top, p - 0.01); });
          [W - W * 0.04 - column.w / 2, W * 0.04 + column.w / 2].forEach((cx, i) => [[mY, 0.05], [(H - column.h) / 2, 0.07], [H - mY - column.h, 0.07]].forEach(([top, p]) => add(column, cx, top, p, i ? 'l' : 'r')));
          add(wide, W / 2, mY, 0.01); add(wide, W / 2, H - mY - wide.h, 0.04);
        }
        if(!cand.length) add(wide, W / 2, Math.max(0, H - mY - wide.h), 0);
        /* الوجوه والأشخاص من الخادم: تغطية وجه تكاد تمنع الموضع، والشخص أخفّ */
        const hit = (x0, y0, x1, y1) => boxes.reduce((acc, o) => {
          const ix = Math.max(0, Math.min(x1, o.box[2]) - Math.max(x0, o.box[0])), iy = Math.max(0, Math.min(y1, o.box[3]) - Math.max(y0, o.box[1]));
          const ba = Math.max(1e-4, (o.box[2] - o.box[0]) * (o.box[3] - o.box[1]));
          return acc + (ix * iy / ba) * (o.label === 'face' ? 4 : 1.1);
        }, 0);
        cand.forEach((k) => {
          const x0 = (k.cx - k.L.w / 2) / W, y0 = k.top / H, x1 = (k.cx + k.L.w / 2) / W, y1 = (k.top + k.L.h) / H;
          k.st = sal ? __designRect(sal, x0 - 0.03, y0 - 0.02, x1 + 0.03, y1 + 0.045) : { sal: 0, lum: 0.3, sd: 0.2, gold: 0 };
          k.rel = sal ? k.st.sal / (sal.mean + 0.01) : 0.5; /* الهدوء نسبةً لبقيّة الصورة نفسها */
          k.cost = k.rel * 0.3 + k.prior + hit(x0, y0, x1, y1);
        });
        cand.sort((a, b) => a.cost - b.cost);
        pick = cand[0]; nCand = cand.length;
        /* صورة مزدحمة كلّها: شريط أعلى أو أسفل بتدرّج معتم كملصقات الأفلام، في الطرف الأقلّ وجوهًا */
        if(P.auto && sal && sal.mean > 0.35 && (pick.rel > 1.15 || pick.cost > 0.9 || pick.st.sd > 0.2)){
          const bands = [{ L: wide, cx: W / 2, top: mY, prior: 0, band: 'top' }, { L: wide, cx: W / 2, top: H - mY - wide.h, prior: 0, band: 'bottom' }].filter((k) => k.top >= 0);
          bands.forEach((k) => { const y0 = k.top / H, y1 = (k.top + k.L.h) / H; k.st = __designRect(sal, 0.05, y0, 0.95, y1); k.rel = 1; k.cost = hit(0.08, y0, 0.92, y1) + (k.band === 'top' ? 0.02 : 0); });
          bands.sort((a, b) => a.cost - b.cost);
          if(bands.length) pick = bands[0];
        }
        /* كتلة عليا لا تنزل على الجزر والأشخاص: أوّل شريط مزدحم تحتها = عمقها، فتُعاد بأسطر أصغر لتنتهي فوقه */
        if(P.auto && sal && !pick.band && pick.top < H * 0.2){
          const x0 = (pick.cx - pick.L.w / 2) / W - 0.02, x1 = (pick.cx + pick.L.w / 2) / W + 0.02;
          let depth = 0;
          for(let y = pick.top / H + 0.12; y < (pick.top + pick.L.h) / H; y += 0.02){ const r = __designRect(sal, x0, y, x1, y + 0.02); if(r.sal / (sal.mean + 0.01) >= 0.9 || hit(x0, y, x1, y + 0.02) > 0.05){ depth = y * H; break; } }
          if(depth && depth - pick.top >= H * 0.16){
            const L2 = measure(pick.L.maxW, depth - pick.top, pick.L.k0);
            if(L2.h <= depth - pick.top + 1){
              const cx2 = pick.anchor === 'r' ? W - mX - L2.w / 2 : pick.anchor === 'l' ? mX + L2.w / 2 : pick.cx;
              pick = Object.assign({}, pick, { L: L2, cx: cx2 });
            }
          }
        }
        /* v-text-size: الملصق يُختار موضعه وقياسه بالحجم الطبيعيّ، ثمّ يُعاد قياسه بحجم المستخدم في مساحته نفسها × الحجم (محصورة
           بالصورة) — كان الحجم يغيّر المرشّحين نفسهم فيقلب الموضع، و«كبّر» تصغّر أحيانًا (١٠٥ ← ٩٤). الحافّة المرساة ثابتة، ولا
           يُقبل قياس يعاكس الطلب. */
        if(__sc !== 1){
          const L0 = pick.L, p0 = pick;
          const g = 0.004, faceHit = (k) => boxes.reduce((acc, o) => { if(o.label !== 'face') return acc; const x0 = (k.cx - k.L.w / 2) / W - g, x1 = (k.cx + k.L.w / 2) / W + g, y0 = k.top / H - g, y1 = (k.top + k.L.h) / H + g; return acc + Math.max(0, Math.min(x1, o.box[2]) - Math.max(x0, o.box[0])) * Math.max(0, Math.min(y1, o.box[3]) - Math.max(y0, o.box[1])); }, 0);
          const face0 = faceHit(p0);
          /* v-text-face: «كبّر» للملصق لا تُدخله على وجه لم يكن تحته — يُجرَّب الحجم المطلوب ثمّ أصغر منه بخطوة ٠٫٠١ نحو ١ حتّى تخلو
             الوجوه (الخطوة الثابتة تجعل «كبّر» الثالثة لا تصغّر ما كبّرته الثانية) */
          const tries = [__sc];
          if(__sc > 1 && boxes.length) for(let i = Math.round(__sc * 100) - 1; i > 100; i--) tries.push(i / 100);
          for(const s of tries){
            const L2 = measure(Math.min(W * 0.92, L0.maxW * s), Math.min(H - 2 * mY, L0.maxH * s), L0.k0, s);
            const up = L2.tFs >= L0.tFs && L2.bFs >= L0.bFs && (L2.tFs > L0.tFs || L2.bFs > L0.bFs), down = L2.tFs <= L0.tFs && L2.bFs <= L0.bFs && (L2.tFs < L0.tFs || L2.bFs < L0.bFs);
            if(!(__sc > 1 ? up : down)) continue;
            const cx2 = p0.anchor === 'r' ? p0.cx + (L0.w - L2.w) / 2 : p0.anchor === 'l' ? p0.cx - (L0.w - L2.w) / 2 : p0.cx;
            const top2 = p0.band === 'bottom' || (!p0.band && p0.top + L0.h >= H * 0.8) ? p0.top + L0.h - L2.h : p0.band === 'top' || p0.top <= H * 0.2 ? p0.top : p0.top + (L0.h - L2.h) / 2;
            const k2 = Object.assign({}, p0, { L: L2, cx: Math.max(L2.w / 2, Math.min(W - L2.w / 2, cx2)), top: Math.max(0, Math.min(H - L2.h, top2)) });
            if(boxes.length && __sc > 1 && faceHit(k2) > face0 + 1e-9) continue;
            pick = k2; break;
          }
          if(__sc > 1 && pick === p0) window.__textGrowBlocked = true;
        }
        }else{
          /* v-text-layout: عبارة حتّى ٦ كلمات بخطّ العنوان الذهبيّ، وما زاد أسطر بخطّ الأسطر — الكتلة من __textBlockLayout.
             أسطر المستخدم تُحترم، والكشيدة للكلمة الواحدة عرضٌ فقط (نصّ الطبقة حرفيّ). */
          const srcLines = exact.split('\n').map((l) => l.trim()).filter(Boolean);
          const nW = srcLines.join(' ').split(/\s+/).filter(Boolean).length, hero = nW <= 6;
          const shown = hero && nW === 1 && !named ? [__kashida(srcLines[0])] : srcLines;
          if(hero) setT(100); else setB(100);
          const i100 = ink(shown);
          const B = __textBlockLayout({ W, H, lines: shown, em: (s) => ctx.measureText(s).width / 100, ink: { a: (i100.a || 80) / 100, d: (i100.d || 25) / 100 }, role: hero ? 'hero' : 'body', orn: hero ? 0.408 : 1.2, pos: P, sc: __sc, boxes,
            rate: sal ? (x0, y0, x1, y1) => { const r = __designRect(sal, x0 - 0.03, y0 - 0.02, x1 + 0.03, y1 + 0.045); r.rel = r.sal / (sal.mean + 0.01); return r; } : null });
          if(B.blocked) window.__textGrowBlocked = true;
          const F = B.F; let Lb;
          if(hero){ setT(F); Lb = { tFs: F, bFs: 0, tl: B.lines, bl: [], tLH: F * 1.3, bLH: 0, ti: ink(B.lines), gap: 0, orn: F * 0.408 }; }
          else Lb = { tFs: 0, bFs: F, tl: [], bl: B.lines, tLH: 0, bLH: F * 1.52, ti: { a: 0, d: 0 }, gap: 0, orn: F * 1.2 };
          Lb.titleH = Lb.tl.length ? Lb.ti.a + (Lb.tl.length - 1) * Lb.tLH + Lb.ti.d : 0;
          Lb.w = B.w; Lb.h = Lb.titleH + Lb.bl.length * Lb.bLH + Lb.orn; Lb.maxW = B.w;
          pick = { L: Lb, cx: B.x0 + B.w / 2, top: Math.max(0, Math.min(H - Lb.h, B.top)), rel: B.rel, cost: B.cost, st: B.st || { sal: 0, lum: 0.3, sd: 0.2, gold: 0 }, align: B.align, ax: B.ax, side: B.side, vert: B.vert };
          nCand = B.n;
        }
        const L = pick.L, st = pick.st, cx = pick.cx;
        /* المحاذاة تتبع المرساة في الكتلة القصيرة (يمين ← محاذاة يمنى عند حافّتها)؛ الملصق وسطٌ دائمًا */
        const align = pick.align || 'center', ax = pick.ax != null ? pick.ax : cx;
        ctx.textAlign = align;
        try{ window.__lastTextDesign = { w: Math.round(L.w), h: Math.round(L.h), tFs: L.tFs, bFs: L.bFs, F: L.tFs || L.bFs, lines: L.tl.length + L.bl.length, cx: Math.round(cx), top: Math.round(pick.top), band: pick.band || '', cost: +pick.cost.toFixed(3), n: nCand, align, side: pick.side || '', vert: pick.vert || '', poster, fontsOk, pos: String(position == null ? '' : position), lum: +(+st.lum || 0).toFixed(2), sd: +(+st.sd || 0).toFixed(2), rel: +(+pick.rel || 0).toFixed(2) }; }catch(e){ __swallow(e, 'img:design-debug'); } /* لمسبار المتصفّح */
        if(pick.band){
          try{
            const topB = pick.band === 'top', edge = topB ? 0 : H, far = topB ? pick.top + L.h + base * 0.08 : pick.top - base * 0.08;
            const g = ctx.createLinearGradient(0, edge, 0, far);
            g.addColorStop(0, 'rgba(0,0,0,.66)'); g.addColorStop(0.55, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g; ctx.fillRect(0, Math.min(edge, far), W, Math.abs(far - edge));
            st.lum = Math.min(st.lum, 0.3); st.sd = Math.min(st.sd, 0.1); st.gold = 0;
          }catch(e){ __swallow(e, 'img:design-band'); }
        }
        /* اللون */
        const explicit = !!colorStr && /^#[0-9a-f]{6}$/i.test(colorStr) && !/^#ffffff$/i.test(colorStr);
        /* v-text-ink: «بالأصفر» (#ffd400) لون مستخدم يُطبع أصفر — كان من الذهب فيخرج برونزيًّا فوق الفاتح وكريميًّا/أسود في الأسطر.
           الذهب المتدرّج للذهبيّ و«الخطّ الجميل» (#f4cf65) وحده */
        const goldHex = /^#(f4cf65|f4d03f|d4af37|c9962e)$/i.test(String(colorStr || ''));
        /* v-text-layout: الموضع المسمّى يبقى ولو ازدحم تحته (شجرة على جدار فاتح): البرونزيّ بوشاح أبيض يغرق في الأوراق،
           فالعبارة القصيرة فوق منطقة مزدحمة متوسّطة الإضاءة تُكتب بالذهب الفاتح فوق وشاح داكن. الملصق كما صُمّم. */
        const busyMid = !poster && !pick.band && st.sd > 0.16 && st.lum < 0.75;
        const darkBg = st.lum < 0.58 || busyMid, cool = !!(sal && sal.cool) && !goldHex;
        const user = explicit && !goldHex ? __hexHsl(colorStr) : null;
        /* v-text-rebuild (لقطة المالك بعد إعادة البناء: «بالأبيض» خرج رماديًّا): لون المستخدم يُطبع كما طلبه بالضبط — كان يُعتَّم فوق
           الفاتح (أبيض ← رماديّ، ورديّ ← توتيّ) ويُفتَّح فوق الداكن. التباين الضعيف (فاتح على فاتح أو داكن على داكن) يُعالَج بحافّة
           وظلّ بعكس اللون حول الحروف، لا بتغيير اللون ولا بوشاح مستطيل. */
        const uL = user ? user[2] : 0, tone = user ? __textInk(colorStr, st.lum, darkBg) : null;
        const lightInk = tone ? tone.lightInk : darkBg;
        const lowC = !!tone && tone.lowC;
        /* v-text-crisp: الحبر الفاتح فوق الفاتح (أبيض/أصفر على جدار) بتعبئة مسطّحة — تدرّجه كان ينزل بالأبيض إلى رماديّ ٨٧٪ فيبهت */
        const flat = !!tone && tone.lightInk && !darkBg;
        const stops = user ? (flat ? [uL, uL, uL, Math.max(0.12, uL - 0.05), uL].map((l) => __hsl(user[0], user[1], l)) : [__hsl(user[0], user[1], Math.min(0.93, uL + 0.16)), __hsl(user[0], user[1], uL), __hsl(user[0], user[1], uL), __hsl(user[0], user[1], Math.max(0.12, uL - 0.12)), __hsl(user[0], user[1], Math.min(0.9, uL + 0.08))])
          : !lightInk ? ['#b98232', '#8f5a17', '#6e4210', '#8f5a17', '#c79342']
          : cool ? ['#ffffff', '#eef2f7', '#c9d2dc', '#9aa6b5', '#eef2f7'] : ['#fff3d6', '#fcd28a', '#f6b95f', '#e49f4a', '#f9d494'];
        const grad = (y1, y2) => { const g = ctx.createLinearGradient(0, y1, 0, y2); [0, 0.34, 0.58, 0.8, 1].forEach((p, i) => g.addColorStop(p, stops[i])); return g; };
        const bodyColor = user ? __hsl(user[0], user[1], uL) : !lightInk ? '#2a1d12' : cool ? '#f5f8fc' : '#fff8ec';
        /* وشاح مستطيل مريّش خلف الكتلة وحدها حين يزدحم ما تحتها أو يضعف التباين أو يكثر فيه الذهبيّ */
        const contrast = Math.abs((lightInk ? 0.92 : 0.12) - (st.lum + (lightInk ? st.sd : -st.sd) * 0.5));
        const busyK = Math.max(0, Math.min(1, ((pick.rel || 0.5) - 0.5) / 0.8 + (st.gold || 0) * 2));
        const goldBusy = (st.gold || 0) > 0.08 && (pick.rel || 0) > 0.8; /* نقش ذهبيّ مزدحم (تطريز) لا غيم الغروب الناعم */
        /* أخفّ من قبل (المالك رأى الوشاح فوق الشجرة دخانًا ثقيلًا): الحافّة والظلّ يحملان القراءة، والوشاح يهدّئ فقط */
        const scrimOn = !pick.band && (st.sd > 0.14 || (contrast < 0.5 && !lowC) || goldBusy || (pick.rel || 0) > 0.95);
        const a = Math.min(0.5, 0.18 + st.sd * 0.9 + Math.max(0, 0.5 - contrast) * 0.5 + (goldBusy ? st.gold * 0.9 : 0) + Math.max(0, (pick.rel || 0) - 0.95) * 0.2);
        /* v-text-veil: لون المستخدم — الوشاح بعكس الحبر أمام هذه الخلفيّة بشفافيّته الفعليّة، أو لا وشاح (الحافّة وحدها) */
        const veil = !scrimOn ? '' : tone ? __textInk(colorStr, st.lum, darkBg, a).veil : lightInk ? 'dark' : 'light';
        const haloDark = tone ? tone.haloDark : lightInk;
        /* v-text-crisp (الجولة الثانية: «الأبيض على الجدار الفاتح» صار يُقرأ بحافّة رفيعة فوق ضباب باهت): الحافّة الداكنة للتباين الضعيف
           خطّ شبه معتم أعرض وظلّ مسقط قصير، بلا توهّج أسود عريض حول الحروف (ذاك «دخان» صغير) — الأبيض أبيض واضح */
        const crisp = lowC && haloDark;
        if(scrimOn){
          try{
            const pad = Math.max(0.9 * L.bFs, 0.035 * base), rx = cx - L.w / 2 - pad, ry = pick.top - pad * 0.7, rw = L.w + pad * 2, rh = L.h + pad * 1.4, rr = pad;
            const path = (ox) => { ctx.beginPath(); ctx.moveTo(rx + ox + rr, ry); ctx.lineTo(rx + ox + rw - rr, ry); ctx.quadraticCurveTo(rx + ox + rw, ry, rx + ox + rw, ry + rr); ctx.lineTo(rx + ox + rw, ry + rh - rr); ctx.quadraticCurveTo(rx + ox + rw, ry + rh, rx + ox + rw - rr, ry + rh); ctx.lineTo(rx + ox + rr, ry + rh); ctx.quadraticCurveTo(rx + ox, ry + rh, rx + ox, ry + rh - rr); ctx.lineTo(rx + ox, ry + rr); ctx.quadraticCurveTo(rx + ox, ry, rx + ox + rr, ry); ctx.closePath(); };
            const feather = (color, op) => { ctx.save(); ctx.globalCompositeOperation = op; ctx.shadowColor = color; ctx.shadowBlur = Math.max(16, 0.08 * base); ctx.shadowOffsetX = 3 * W; ctx.shadowOffsetY = 0; ctx.fillStyle = '#000'; path(-3 * W); ctx.fill(); ctx.restore(); };
            if(goldBusy && lightInk) feather('rgba(128,128,128,' + Math.min(0.85, st.gold * 2.5) + ')', 'saturation');
            if(veil) feather((veil === 'dark' ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + a + ')', 'source-over');
          }catch(e){ __swallow(e, 'img:design-scrim'); }
        }
        let y = pick.top;
        if(L.tl.length){
          setT(L.tFs);
          L.tl.forEach((line, i) => {
            const by = y + L.ti.a + i * L.tLH, m = ctx.measureText(line), ia = m.actualBoundingBoxAscent || L.tFs * 0.8, id = m.actualBoundingBoxDescent || L.tFs * 0.25;
            ctx.textBaseline = 'alphabetic';
            /* الحافّة تحت التعبئة (التعبئة تغطّي نصفها الداخليّ فلا فواصل عند الوصل)، بظلّ تلامس خفيف */
            if(haloDark || lowC){
              ctx.save(); ctx.lineJoin = 'round'; ctx.miterLimit = 2;
              ctx.shadowColor = haloDark ? 'rgba(0,0,0,' + (crisp ? 0.5 : lowC ? 0.6 : 0.4 + 0.25 * busyK) + ')' : 'rgba(255,255,255,.55)'; ctx.shadowBlur = L.tFs * (crisp ? 0.04 : lowC ? 0.16 : 0.12); ctx.shadowOffsetX = 0; ctx.shadowOffsetY = haloDark ? L.tFs * (crisp ? 0.03 : 0.035) : 0;
              ctx.lineWidth = Math.max(1.2, L.tFs / (crisp ? 13 : lowC ? 16 : user ? 30 : 22)); ctx.strokeStyle = lowC ? (haloDark ? 'rgba(16,12,8,.92)' : 'rgba(255,255,255,.75)') : user ? 'rgba(0,0,0,.45)' : 'rgba(84,46,8,' + (0.45 + 0.4 * busyK) + ')';
              ctx.strokeText(line, ax, by); ctx.restore();
            }
            ctx.save();
            ctx.shadowColor = crisp ? 'rgba(0,0,0,0)' : !haloDark ? 'rgba(255,255,255,.42)' : user ? 'rgba(0,0,0,.35)' : cool ? 'rgba(215,228,255,.28)' : 'rgba(255,196,120,.32)';
            ctx.shadowBlur = L.tFs * 0.18; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
            ctx.fillStyle = grad(by - ia, by + id); ctx.fillText(line, ax, by); ctx.restore();
          });
          y += L.titleH + L.gap;
        }
        if(L.bl.length){
          setB(L.bFs); ctx.textBaseline = 'middle';
          ctx.save();
          if(lowC){ ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.2, L.bFs / (crisp ? 10 : 12)); ctx.strokeStyle = haloDark ? 'rgba(16,12,8,.92)' : 'rgba(255,255,255,.75)'; L.bl.forEach((line, i) => ctx.strokeText(line, ax, y + L.bLH * (i + 0.5))); }
          if(crisp){ ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = Math.max(2, L.bFs * 0.06); ctx.shadowOffsetY = Math.max(1, L.bFs * 0.05); }
          else if(haloDark){ ctx.shadowColor = 'rgba(0,0,0,.62)'; ctx.shadowBlur = Math.max(4, L.bFs * 0.28); ctx.shadowOffsetY = Math.max(1, L.bFs * 0.05); }
          else { ctx.shadowColor = 'rgba(255,255,255,.42)'; ctx.shadowBlur = L.bFs * 0.18; ctx.shadowOffsetY = 0; }
          ctx.shadowOffsetX = 0; ctx.fillStyle = bodyColor;
          L.bl.forEach((line, i) => ctx.fillText(line, ax, y + L.bLH * (i + 0.5)));
          ctx.restore();
          y += L.bl.length * L.bLH;
        }
        /* 🌿 زخرفة شعريّة: خطّان رفيعان يتلاشى طرفاهما وموجة صغيرة في الوسط، داخل عرض الكتلة */
        try{
          const s = Math.max(L.bl.length ? L.bFs : L.tFs * 0.34, base * 0.018), oy = y + L.orn * 0.5;
          const half = Math.min(Math.max(L.w * 0.45, s * 3.2), Math.max(L.w * 0.5, s * 2.6)), wv = s * 1.2;
          const col = (a) => user ? __hsl(user[0], user[1], uL).replace('hsl(', 'hsla(').replace(')', ',' + a + ')') : !lightInk ? 'rgba(143,90,23,' + a + ')' : cool ? 'rgba(221,229,238,' + a + ')' : 'rgba(246,185,95,' + a + ')';
          const hg = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
          hg.addColorStop(0, col(0)); hg.addColorStop(0.25, col(0.95)); hg.addColorStop(0.5, col(1)); hg.addColorStop(0.75, col(0.95)); hg.addColorStop(1, col(0));
          ctx.save(); ctx.shadowColor = haloDark ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.4)'; ctx.shadowBlur = Math.max(2, s * 0.25); ctx.lineCap = 'round';
          ctx.strokeStyle = hg; ctx.lineWidth = Math.max(1.1, s / 15);
          ctx.beginPath(); ctx.moveTo(cx - half, oy); ctx.lineTo(cx - wv, oy); ctx.moveTo(cx + wv, oy); ctx.lineTo(cx + half, oy); ctx.stroke();
          ctx.strokeStyle = col(1); ctx.lineWidth = Math.max(1.3, s / 12);
          ctx.beginPath(); ctx.moveTo(cx - wv, oy); ctx.bezierCurveTo(cx - wv * 0.5, oy - s * 0.4, cx - wv * 0.15, oy - s * 0.4, cx, oy); ctx.bezierCurveTo(cx + wv * 0.15, oy + s * 0.4, cx + wv * 0.5, oy + s * 0.4, cx + wv, oy); ctx.stroke();
          ctx.restore();
        }catch(e){ __swallow(e, 'img:design-ornament'); }
        const __out = c.toDataURL('image/png').split(',')[1]; c.width = c.height = 0; resolve(__out); /* v-view-blank: لوحة بدقّة الأصل تُحرَّر فورًا — ذاكرة رسم الآيفون هي ما يُسقط رسم نسخة العرض بصمت */
      }catch(e){ reject(e); }
    };
    img.onerror = reject;
    img.src = 'data:' + mime + ';base64,' + b64;
  });
}

/* v-edit-shrink (شكوى عمران: «بدل التاريخ بدل 28 حط 12» على دعوة مولّدة فشلت
   ٥ مرات بـ«انقطع الاتصال»): الصور المولّدة عالية الدقة تتجاوز حدّ جسم الطلب
   في فيرسل (~4.5MB) فيسقط الطلب قبل وصول الخادم أصلًا. نضغط لأقصى 1280px
   قبل الإرسال — كافية تمامًا لمولّد التعديل والنص يبقى مقروءًا. */
/* v-full-res (المالك: «كيف توصلني لمستوى نانو»): المصدر كان يُصغَّر إلى 1280px فتضيع تفاصيل الحروف والوجوه. الآن 2048px
   للتعديل بصورة واحدة (≈1MB JPEG، تحت حد Vercel 4.5MB)؛ ومع قناع أو صور إضافية يبقى 1280 كي لا يتجاوز الطلب الحد. */
/* v-edit-pro: تمرير بلا إعادة ترميز حتّى ~1.5MB (b64 2M)، وإعادة الترميز بجودة 0.92 لا 0.88 — الحروف والوجوه تصل كما هي. */
async function omranShrinkForEdit(b64, mime, maxPx, force){
  try{
    if(!b64 || (!force && b64.length < 2000000 && !/webp/i.test(String(mime || '')))) return { b64: b64, mime: mime }; /* v-img-honest (مراجعة): webp لا يقيسه الخادم (JPEG/PNG فقط) — يُعاد ترميزه JPEG بجودة 0.92 */
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i); i.onerror = () => rej(new Error('bad_image'));
      i.src = 'data:' + (mime || 'image/png') + ';base64,' + b64;
    });
    const mx = maxPx || 2048, sc = Math.min(1, mx / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    if(!force && sc >= 1 && b64.length < 2600000 && !/webp/i.test(String(mime || ''))) return { b64: b64, mime: mime };
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round((img.naturalWidth || mx) * sc));
    c.height = Math.max(1, Math.round((img.naturalHeight || mx) * sc));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { b64: c.toDataURL('image/jpeg', force ? 0.88 : 0.92).split(',')[1], mime: 'image/jpeg' };
  }catch(e){ return { b64: b64, mime: mime }; }
}

/* v-layout-timeout (لقطة مستخدم ١٥ أكتوبر: صورة + «اكتب تحت الله يشفيج 🤍» → إطار التحميل فارغ وزرّ الإيقاف باقٍ بلا نهاية): الكتابة
   على الصورة محلّيّة بالكانفس، لكنّ الدور كان ينتظر نداء كشف الوجوه (/api/maha-image layoutOnly) بلا مهلة — فإن تأخّر الخادم بقي كلّ
   شيء معلّقًا، والإيقاف كان يرجّع قائمة فارغة فتُكمل الكتابة بصمت. الآن للنداء مهلته (١٥ ث، فوق مهلة الخادم ١٢ ث) وإشارة الدور معًا:
   المهلة = بلا صناديق (الموضع يبقى، و«تحت» تحت)، والإيقاف = إيقاف. */
const OMRAN_LAYOUT_MS = 15000;
function omranLayoutFetch(runSig, body, ms){
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  const tm = setTimeout(stop, ms || OMRAN_LAYOUT_MS);
  try{ if(runSig){ if(runSig.aborted) ctl.abort(); else runSig.addEventListener('abort', stop, { once: true }); } }catch(e){ __swallow(e, 'img:layout-sig'); }
  const off = () => { clearTimeout(tm); try{ if(runSig) runSig.removeEventListener('abort', stop); }catch(e){ __swallow(e, 'img:layout-sig-off'); } };
  return fetch('/api/maha-image', { method:'POST', headers:{'Content-Type':'application/json'}, signal: ctl.signal, body: JSON.stringify(body) })
    .then((r) => r.json()).then((d) => { off(); return d; }, (e) => { off(); throw e; });
}
/* v-chat-img-budget (لقطة مستخدم ١٥ أكتوبر: «ابا معلومات عن هندسه الطيران» بعد «اكتب تحت…» على صورة → «413 FUNCTION_PAYLOAD_TOO_LARGE»
   على المسار الأوّل وكلّ الاحتياط): صور الدور تُرسل كما هي بلا سقف، وصورة الكتابة المحفوظة PNG بدقّة الأصل (~٦٫٩ مليون حرف) — فيتجاوز
   الجسم حدّ فيرسل (٤٫٥ ميغا) قبل أن يصل الخادم، ويُعاد الجسم نفسه سبع مرّات (~٤٨ ميغا من الجوّال). الآن ميزانيّة على السلك: ما تحت
   السقف يمرّ حرفيًّا كما هو (لا يتغيّر أيّ طلب ينجح اليوم)؛ وما فوقه: صورة الذاكرة أوّلًا ثمّ الأكبر تُصغَّر JPEG ≤1568 على خلفيّة بيضاء
   (الحجم الذي تصغّر إليه نماذج الرؤية أصلًا)، وإن بقي فوقه تُسقط صورة الذاكرة ثمّ الأقدم — أحدث صورة أرفقها المستخدم تبقى — بعلامة للنموذج. */
const OMRAN_CHAT_IMG_BUDGET = 3500000;
function omranImgToJpeg(dataUrl, maxSide){
  return new Promise(function(resolve){
    try{
      const img = new Image();
      img.onload = function(){
        try{
          const w = img.naturalWidth || img.width || 1, h = img.naturalHeight || img.height || 1, k = Math.min(1, maxSide / Math.max(w, h));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
          const x = c.getContext('2d');
          x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); // PNG شفّاف لا يصير أسود في JPEG
          x.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.88));
        }catch(e){ __swallow(e, 'chat:img-budget-draw'); resolve(''); }
      };
      img.onerror = function(){ resolve(''); };
      img.src = dataUrl;
    }catch(e){ __swallow(e, 'chat:img-budget-load'); resolve(''); }
  });
}
async function omranChatImgBudget(imgs, textChars, shrink){
  shrink = shrink || omranImgToJpeg;
  const out = (imgs || []).slice();
  const total = () => (textChars || 0) + out.reduce((n, a) => n + String((a && a.dataUrl) || '').length, 0);
  if(total() <= OMRAN_CHAT_IMG_BUDGET) return { images: out, dropped: 0, droppedMemory: false };
  const order = out.map((a, i) => i).sort((i, j) => ((out[j].fromMemory ? 1 : 0) - (out[i].fromMemory ? 1 : 0)) || (String(out[j].dataUrl).length - String(out[i].dataUrl).length));
  for(let k = 0; k < order.length && total() > OMRAN_CHAT_IMG_BUDGET; k++){
    const a = out[order[k]];
    if(String(a.dataUrl || '').length < 400000) continue;
    let small = '';
    try{ small = await shrink(a.dataUrl, 1568); }catch(e){ __swallow(e, 'chat:img-budget-shrink'); }
    if(small && small.length < String(a.dataUrl).length) out[order[k]] = Object.assign({}, a, { dataUrl: small, mime: 'image/jpeg' });
  }
  let dropped = 0, droppedMemory = false;
  while(total() > OMRAN_CHAT_IMG_BUDGET && out.length){
    let i = out.findIndex((a) => a && a.fromMemory);
    if(i < 0){ if(out.length <= 1) break; i = 0; }
    if(out[i].fromMemory) droppedMemory = true;
    out.splice(i, 1); dropped++;
  }
  return { images: out, dropped: dropped, droppedMemory: droppedMemory };
}
/* v-chat-img-budget (اللقطة نفسها: «المسار الأوّل (كلود): Error: chat 413: Request Entity Too Large FUNCTION_PAYLOAD_TOO_LARGE bom1::…»): السطر
   يظهر لغير المالك وحده، وكان يسمّي مزوّدًا (قاعدة المالك: لا اسم مزوّد في نصّ يراه المستخدم) — وخطأً، فمسار هذا المستخدم لم يكن ذاك —
   ويطبع نصّ الخادم الخام. الآن: الاسم الوظيفيّ للمسار الذي فشل فعلًا، والرقم وحده إن وُجد. */
function omranPrimaryErrLine(raw, prov, lng){
  const ar = (lng || (typeof lang !== 'undefined' ? lang : 'ar')) === 'ar';
  const who = (typeof functionalLabel === 'function') ? functionalLabel(prov || 'claude') : '';
  const st = (String(raw || '').match(/\bchat (\d{3})\b/) || String(raw || '').match(/\b([45]\d\d)\b/) || [])[1];
  const why = st ? ((ar ? 'خطأ ' : 'error ') + st) : String(raw || '').replace(/^\w*Error:\s*/, '').slice(0, 120);
  return (ar ? 'المسار الأوّل' : 'Primary path') + (who ? ' (' + who + ')' : '') + ': ' + why;
}
/* يطبّق الميزانيّة على الدور الأخير: النصّ يُقاس بالبايت (العربيّ حرفان)، والمُسقط يُذكر للنموذج، وملاحظة صورة الذاكرة تُزال إن أُسقطت. */
async function omranApplyChatImgBudget(lastTurn, imgs, turns){
  let textChars = 0;
  try{ textChars = new Blob([JSON.stringify(turns || [])]).size; }catch(e){ textChars = JSON.stringify(turns || []).length * 2; }
  const b = await omranChatImgBudget(imgs, textChars);
  if(b.images.length) lastTurn.images = b.images;
  if(b.images.some(g => g && g.previous)) lastTurn.content = String(lastTurn.content || '') + '\n\n' + OMRAN_PREV_IMG_NOTE; // v-two-images: الملاحظة إن بقيت السابقة
  if(b.dropped){
    let t = String(lastTurn.content || '');
    if(b.droppedMemory) t = t.replace(/\n*\[ملاحظة للنموذج: الصورة memory\.png[^\]]*\]/, '');
    lastTurn.content = t + (t ? '\n\n' : '') + '[ملاحظة للنموذج: ' + b.dropped + ' صورة من هذه المحادثة لم تُرسل لكبر حجمها. لا تدّعِ أنّك تراها؛ إن احتجتها فاطلب من المستخدم إعادة إرفاقها.]';
  }
  return b;
}

/* 🔤 v-text-swap (فكرة عمران): «بدل التاريخ بدل 28 حط 12» — الرؤية تقرأ الصورة
   وتحدد سطر النص وموضعه ولونه، ونبدله هنا محليًّا: نطمس السطر القديم بلون
   الخلفية المأخوذ من الصورة نفسها ونكتب الجديد مكانه — باقي الصورة لا يُمسّ. */
function __textSwapIntent(s){
  s = String(s || '');
  /* v-remove-not-swap (لقطة المالك «شيل الاسم كامل» → «لم أستطع تحديد الحرف»): حذف الاسم/النصّ بلا بديل = تعديل عادي
     يحذف النصّ ويرمّم الخلفية، لا مسار تبديل الحرف. «شيل الاسم وحط عمران» يبقى تبديلًا. */
  if(/(?:^|[\s،,])(?:شيل|احذف|امسح|ازل|أزل|نظّف|نظف)\s*(?:ال)?(?:اسم|أسماء|اسماء|نص|النص|كتابة|كتابه|كلام|كلم[ةه]|عنوان|شعار|لوجو|رقم|تاريخ|توقيع)/i.test(s)
     && !/(?:^|[\s،,و])(?:حط|حطي|اكتب|أكتب|بدل|بدّل|خل|خلي|استبدل|مكان[هاي]?|بدال[هاي]?)(?=$|[\s،,])|\b(?:with|to|into)\b|→|->|(?:^|\s)(?:إلى|الى)(?=\s)/i.test(s)) return false;
  if(/(?:^|[\s،,])(?:بدل|بدّل|غير|غيّر|صحح|صحّح|عدل|عدّل|شيل|احذف|امسح|استبدل)\s*(?:ال)?(?:تاريخ|اسم|رقم|حرف|رمز|كلم[ةه]|نص|سن[ةه]|وقت|عنوان|توقيت)/i.test(s)) return true;
  if(/بدل\s+\S+(?:\s+\S+)?\s+(?:حط|خل|الى|إلى)\s*\S+/i.test(s)) return true;
  return false;
}
/* 🖼️ v-img-format (لقطة المالك ١١ أكتوبر: «حول الصوره لي صيغة pig» → «⚠️ ما تنفّذ التعديل… [nano-pro:not_done]»): تغيير الصيغة لا يغيّر
   شكل الصورة، فكان محرّر الصور يرجعها كما هي فيُحكم «لم يُنفَّذ» — وطلب jpg كان يرجع png. التحويل هنا بالكانفس: بلا محرّك ولا تكلفة.
   صيغة بخطأ حرف («pig») تُقرأ بأقرب صيغة على بعد حرف واحد ويقال ذلك؛ «صيغة» بلا صيغة مفهومة = سؤال؛ طلب معه تعديل آخر يبقى للمحرّر. */
function __imgFormatIntent(s){
  s = String(s || '').trim();
  if(!s || s.length > 120) return null;
  if(/(?:فيديو|ڤيديو|video|متحرك|انيميشن|أنيميشن|animation|pdf|بي\s*دي\s*[اإ]ف)/i.test(s)) return null;
  if(/(?:خلفي|لون|ألوان|الوان|اكتب|أكتب|كتاب|احذف|امسح|شيل|ضيف|اضف|أضف|ارسم|وجه|شعر|ملابس|كبّ?ر|صغّ?ر|قصّ|crop|resize|background|colou?r|write|remove|add\b)/i.test(s)) return null;
  const word = /(?:صيغ[ةه]|امتداد|فورمات|format|extension|file\s*type)/i.test(s);
  const verb = /(?:^|[\s،,])(?:حول|حوّل|غير|غيّر|بدل|بدّل|احفظ|نزل|نزّل|صدر|صدّر|خل|خلّ|خلي|خلّي|اجعل|ابي|أبي|ابغ|أبغ|أريد|اريد|ودي|convert|save|export|change|turn|make)/i.test(s);
  if(!word && !verb) return null;
  const named = [[/(?:^|[^a-z])png(?![a-z])/i, 'png'], [/(?:^|[^a-z])(?:jpe?g|jpe|jfif)(?![a-z])/i, 'jpeg'], [/(?:^|[^a-z])webp(?![a-z])/i, 'webp'],
    [/بي\s*[اإ]ن\s*جي/, 'png'], [/جي\s*بي\s*جي|جيبيجي|جيه\s*بي\s*جي/, 'jpeg'], [/ويب\s*بي/, 'webp']];
  for(const [re, fmt] of named) if(re.test(s)) return { fmt, guess:'' };
  if(!word) return null;
  /* خطأ حرف واحد في كلمة لاتينيّة قصيرة («pig» ← png، «jpq» ← jpg)؛ تعادل صيغتين = سؤال */
  const dist = (a, b) => { const d = Array.from({ length:a.length + 1 }, (_, i) => [i]); for(let j = 1; j <= b.length; j++) d[0][j] = j;
    for(let i = 1; i <= a.length; i++) for(let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1)); return d[a.length][b.length]; };
  for(const tok of (s.match(/[a-z]{3,4}/gi) || [])){
    const w = tok.toLowerCase(), hits = [['png', 'png'], ['jpg', 'jpeg'], ['jpeg', 'jpeg'], ['webp', 'webp']].filter(([n]) => dist(w, n) <= 1).map(([, f]) => f);
    const uniq = hits.filter((f, i) => hits.indexOf(f) === i);
    if(uniq.length === 1) return { fmt:uniq[0], guess:tok };
    if(uniq.length > 1) return { fmt:null, guess:tok };
  }
  return { fmt:null, guess:'' };
}
async function __omranConvertImageFormat(b64, mime, fmt){
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad_source_image')); i.src = 'data:' + (mime || 'image/png') + ';base64,' + b64; });
  const c = document.createElement('canvas'); c.width = img.naturalWidth || 1; c.height = img.naturalHeight || 1;
  const g = c.getContext('2d');
  if(fmt === 'jpeg'){ g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); } /* JPG بلا شفافيّة: الخلفيّة الشفّافة بيضاء لا سوداء */
  g.drawImage(img, 0, 0);
  const type = 'image/' + fmt, url = fmt === 'png' ? c.toDataURL(type) : c.toDataURL(type, 0.92);
  if(url.slice(5, 5 + type.length) !== type) throw new Error('format_unsupported'); /* متصفّح لا يكتب webp يرجع png بصمت */
  return url;
}
async function omranBuildTextEditMask(b64, mime, box){
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i); i.onerror = () => rej(new Error('bad_source_image'));
    i.src = 'data:' + (mime || 'image/png') + ';base64,' + b64;
  });
  /* v-mask-shrink: صورتان PNG بالحجم الكامل (المصدر والقناع) في طلب واحد تتجاوز حدّ جسم الطلب في Vercel
     فيسقط الطلب قبل الخادم — نعمل على 1280px كأي تعديل آخر، والمنطقة تُحسب بالإحداثيات المصغّرة نفسها. */
  const __sc = Math.min(1, 1280 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const W = Math.max(1, Math.round((img.naturalWidth || 1) * __sc)), H = Math.max(1, Math.round((img.naturalHeight || 1) * __sc));
  const source = document.createElement('canvas'); source.width = W; source.height = H;
  source.getContext('2d').drawImage(img, 0, 0, W, H);
  const padX = Math.max(5, Math.round(box.w * W * 0.18));
  const padY = Math.max(5, Math.round(box.h * H * 0.35));
  const region = {
    x: Math.max(0, Math.round(box.x * W) - padX),
    y: Math.max(0, Math.round(box.y * H) - padY),
    w: 0, h: 0
  };
  region.w = Math.min(W - region.x, Math.round(box.w * W) + padX * 2);
  region.h = Math.min(H - region.y, Math.round(box.h * H) + padY * 2);
  const mask = document.createElement('canvas'); mask.width = W; mask.height = H;
  const mx = mask.getContext('2d');
  mx.fillStyle = '#ffffff'; mx.fillRect(0, 0, W, H);
  mx.clearRect(region.x, region.y, region.w, region.h);
  return {
    sourceB64: source.toDataURL('image/png').split(',')[1],
    maskB64: mask.toDataURL('image/png').split(',')[1],
    region: region
  };
}
async function omranMergeTextEditRegion(originalB64, originalMime, editedB64, editedMime, region){
  const load = (b64, mime) => new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i); i.onerror = () => rej(new Error('bad_edit_image'));
    i.src = 'data:' + (mime || 'image/png') + ';base64,' + b64;
  });
  const images = await Promise.all([load(originalB64, originalMime), load(editedB64, editedMime)]);
  const W = images[0].naturalWidth || 1, H = images[0].naturalHeight || 1;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.drawImage(images[0], 0, 0, W, H);
  x.save();
  x.beginPath(); x.rect(region.x, region.y, region.w, region.h); x.clip();
  x.drawImage(images[1], 0, 0, W, H);
  x.restore();
  return c.toDataURL('image/png').split(',')[1];
}
async function omranSwapTextOnImage(b64, mime, spec){
  const fontCss = await mahaLoadFont(spec.fontKey || 'naskh');
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i); i.onerror = () => rej(new Error('bad_source_image'));
    i.src = 'data:' + mime + ';base64,' + b64;
  });
  const W = img.naturalWidth || 1, H = img.naturalHeight || 1;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  const padX = Math.round(spec.box.w * W * 0.08) + 4, padY = Math.round(spec.box.h * H * 0.22) + 3;
  const bx = Math.max(0, Math.round(spec.box.x * W) - padX);
  const by = Math.max(0, Math.round(spec.box.y * H) - padY);
  const bw = Math.min(W - bx, Math.round(spec.box.w * W) + padX * 2);
  const bh = Math.min(H - by, Math.round(spec.box.h * H) + padY * 2);
  /* لون الطمس من الصورة نفسها: متوسط شريطين فوق الصندوق وتحته — أدقّ من تخمين النموذج */
  function stripAvg(sy, sh){
    try{
      const d = x.getImageData(bx, Math.max(0, sy), bw, Math.max(1, sh)).data;
      let r = 0, g = 0, bl = 0, n = 0;
      for(let i2 = 0; i2 < d.length; i2 += 4){ r += d[i2]; g += d[i2 + 1]; bl += d[i2 + 2]; n++; }
      return n ? [r / n, g / n, bl / n] : null;
    }catch(e){ return null; }
  }
  const top = stripAvg(by - 6, 5) || stripAvg(by, 3);
  const bot = stripAvg(by + bh + 1, 5) || stripAvg(by + bh - 3, 3);
  const avg = top && bot ? [(top[0] + bot[0]) / 2, (top[1] + bot[1]) / 2, (top[2] + bot[2]) / 2] : (top || bot || [245, 243, 240]);
  const rgb = (v) => 'rgb(' + Math.round(v[0]) + ',' + Math.round(v[1]) + ',' + Math.round(v[2]) + ')';
  if(top && bot){
    const g2 = x.createLinearGradient(0, by, 0, by + bh);
    g2.addColorStop(0, rgb(top)); g2.addColorStop(1, rgb(bot));
    x.fillStyle = g2;
  }else{ x.fillStyle = rgb(avg); }
  x.fillRect(bx, by, bw, bh);
  /* النص الجديد: نفس الموضع، مقاس يملأ الصندوق الأصلي دون أن يفيض */
  const line = String(spec.newLine || '').trim();
  let fs = Math.max(10, Math.round(spec.box.h * H * 0.92));
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.direction = /[؀-ۿ]/.test(line) ? 'rtl' : 'ltr';
  const weight = spec.bold ? '700 ' : '';
  for(let t2 = 0; t2 < 40; t2++){
    x.font = weight + fs + 'px "' + fontCss + '", sans-serif';
    if(x.measureText(line).width <= spec.box.w * W * 1.04 || fs <= 10) break;
    fs -= Math.max(1, Math.round(fs * 0.06));
  }
  x.fillStyle = spec.color || '#333333';
  x.fillText(line, Math.round(spec.box.x * W + (spec.box.w * W) / 2), Math.round(spec.box.y * H + (spec.box.h * H) / 2));
  return c.toDataURL('image/png').split(',')[1];
}

// 🪪 v-tidy-card: «اكتب نفس المكتوب بس بخط مرتب» — نموذج مصوّر (بطاقة طالب/استمارة)
// يُقرأ عبر /api/tools?action=card-extract ثم يُعاد رسمه هنا محليًّا على كانفس:
// النص لا يمرّ على مولّد صور أبدًا فلا يتشوّه حرف، والصورة الشخصية والرسومات
// تُقتصّ من صورة المستخدم نفسها وتُعاد بإطار مرتب.
function __cardTidyIntent(s){
  s = String(s || '');
  if(/نفس\s*(?:الي|اللي|إلي|إللي|ما\s*هو|ما)?\s*(?:هو\s*)?(?:ال)?مكتوب/i.test(s)
     && /(مرتب|رتب|نظم|منظم|أنظف|انظف|أجمل|اجمل|أحسن|احسن|أنيق|انيق|أفضل|افضل|عدل|عدّل|حسّن|حسن)/i.test(s)) return true;
  if(/(?:^|[\s،,])(?:رتب|رتبي|رتبها|رتبيها|نظم|نظمي|نظمها)\s*(?:لي\s*)?(?:هال|هذي\s*|هذه\s*)?(?:ال)?(?:صور[ةه]|بطاق[ةه]|نموذج|استمار[ةه]|شهاد[ةه]|ورق[ةه]|كرت|بيانات|معلومات)/i.test(s)) return true;
  if(/(بطاق[ةه]|نموذج|استمار[ةه]|كرت)/i.test(s)
     && /(بخط\s*مرتب|مرتب[ةه]?|أنظف|انظف|أجمل|اجمل|أنيق|انيق|من\s*جديد|أعد|اعد|نفس)/i.test(s)) return true;
  return false;
}
function __cardRoundRect(x, px, py, pw, ph, r){
  const rr = Math.min(r, pw / 2, ph / 2);
  x.beginPath();
  x.moveTo(px + rr, py);
  x.arcTo(px + pw, py, px + pw, py + ph, rr);
  x.arcTo(px + pw, py + ph, px, py + ph, rr);
  x.arcTo(px, py + ph, px, py, rr);
  x.arcTo(px, py, px + pw, py, rr);
  x.closePath();
}
async function renderTidyCardCanvas(spec, srcDataUrl){
  await mahaLoadFont('kufi'); /* v-image-fonts: الكوفي أوضح الأربعة للبطاقة المرتّبة (كان Tajawal العاديّ) */
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i); i.onerror = () => rej(new Error('bad_source_image'));
    i.src = srcDataUrl;
  });
  const W = 1600, H = 1048;
  const THEMES = {
    pink:   { main:'#e91e63', soft:'#f8a5c2', line:'#fde3ee', wash:'#fff7fa' },
    blue:   { main:'#1565c0', soft:'#90caf9', line:'#e3f0fd', wash:'#f7fbff' },
    green:  { main:'#2e7d32', soft:'#a5d6a7', line:'#e6f4e7', wash:'#f8fdf8' },
    purple: { main:'#7b1fa2', soft:'#ce93d8', line:'#f3e6f7', wash:'#fdf9ff' },
    gold:   { main:'#b8862b', soft:'#e6c675', line:'#f7ecd4', wash:'#fffdf6' },
    neutral:{ main:'#37474f', soft:'#b0bec5', line:'#eceff1', wash:'#fafbfc' }
  };
  const th = THEMES[spec.theme] || THEMES.neutral;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, th.wash);
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  __cardRoundRect(x, 20, 20, W - 40, H - 40, 42);
  x.lineWidth = 8; x.strokeStyle = th.soft; x.stroke();
  x.save(); x.setLineDash([10, 12]);
  __cardRoundRect(x, 42, 42, W - 84, H - 84, 30);
  x.lineWidth = 3; x.strokeStyle = th.line; x.stroke();
  x.restore();
  const iw = img.naturalWidth || 1, ih = img.naturalHeight || 1;
  const crop = (b) => ({ sx: b.x * iw, sy: b.y * ih, sw: Math.max(1, b.w * iw), sh: Math.max(1, b.h * ih) });
  let hasPhoto = false;
  if(spec.photoBox){
    hasPhoto = true;
    const b = crop(spec.photoBox);
    const pw = 380, ph = Math.max(320, Math.min(520, Math.round(pw * b.sh / b.sw)));
    const px = W - 84 - pw, py = 68;
    x.save(); __cardRoundRect(x, px, py, pw, ph, 28); x.clip();
    x.fillStyle = '#fff'; x.fillRect(px, py, pw, ph);
    x.drawImage(img, b.sx, b.sy, b.sw, b.sh, px, py, pw, ph);
    x.restore();
    __cardRoundRect(x, px, py, pw, ph, 28);
    x.lineWidth = 8; x.strokeStyle = th.soft; x.stroke();
  }
  const decors = Array.isArray(spec.decorBoxes) ? spec.decorBoxes : [];
  let hasTopDecor = false;
  decors.slice(0, 2).forEach((d, i) => {
    const b = crop(d);
    const maxW = 290, maxH = 320;
    const sc = Math.min(maxW / b.sw, maxH / b.sh);
    const dw = Math.round(b.sw * sc), dh = Math.round(b.sh * sc);
    let dx, dy;
    if(i === 0){ dx = 78; dy = 60; hasTopDecor = true; }
    else { dx = hasPhoto ? 90 : (W - 84 - dw); dy = H - 44 - dh; }
    x.drawImage(img, b.sx, b.sy, b.sw, b.sh, dx, dy, dw, dh);
  });
  const LL = hasTopDecor ? 400 : 130;
  const RR = hasPhoto ? W - 510 : W - 140;
  x.direction = 'rtl';
  let y0 = 120;
  if(spec.title){
    x.fillStyle = th.main; x.textAlign = 'center';
    x.font = '700 54px "Reem Kufi", serif';
    x.fillText(String(spec.title), Math.round((LL + RR) / 2), 140);
    y0 = 210;
  }
  const rows = (spec.rows || []).slice(0, 12);
  if(rows.length){
    const rh = Math.max(56, Math.min(100, Math.floor((H - y0 - 90) / rows.length)));
    const fs = rows.length > 8 ? 34 : 42;
    rows.forEach((r, i) => {
      const yy = y0 + i * rh + Math.round(rh / 2) + Math.round(fs * 0.35);
      const label = String(r.label || '').trim(), value = String(r.value || '').trim();
      x.textAlign = 'right';
      let vx = RR;
      if(label){
        x.fillStyle = th.main; x.font = '700 ' + fs + 'px "Reem Kufi", serif';
        /* تسمية لاتينية (Name) تُرسم LTR وإلا انقلبت النقطتان لبدايتها */
        const lLtr = /^[\x20-\x7e]+$/.test(label);
        const ltxt = lLtr ? (label.replace(/\s*[:：]\s*$/, '') + ':') : (label.replace(/\s*[:：]\s*$/, '') + ' :');
        if(lLtr){ x.direction = 'ltr'; }
        x.fillText(ltxt, RR, yy);
        if(lLtr){ x.direction = 'rtl'; }
        vx = RR - x.measureText(ltxt).width - 22;
      }
      if(value){
        x.fillStyle = '#33303a'; x.font = '700 ' + Math.round(fs * 0.95) + 'px "Reem Kufi", serif';
        /* أرقام/لاتيني صِرف تُرسم LTR حتى لا تنقلب خانات الهاتف */
        const ltr = /^[\x20-\x7e]+$/.test(value);
        if(ltr){ x.direction = 'ltr'; }
        x.fillText(value, vx, yy);
        if(ltr){ x.direction = 'rtl'; }
      }
      if(i < rows.length - 1){
        x.strokeStyle = th.line; x.lineWidth = 2;
        x.beginPath();
        x.moveTo(LL, y0 + (i + 1) * rh);
        x.lineTo(RR, y0 + (i + 1) * rh);
        x.stroke();
      }
    });
  }
  return c.toDataURL('image/png').split(',')[1];
}

// 🤖 وكيل عمران — عميل الواجهة: يرسل المحادثة لنقطة /api/ai?action=agent ويستقبل
// بث SSE (حالات + نص). أي كود html يُستخرج للوحة الكود والمعاينة تلقائيًا.
window.__agentModeOn = false; // v321: الوكيل دائمًا مطفي عند الفتح — لا يُحفظ تشغيله أبدًا
try{ localStorage.removeItem('aiapp_agent_mode'); }catch(e){ __swallow(e, "misc:app-09-attach#4"); }
function updateAgentModeUI(){
  /* v-chip-truth: الوكيل يردّ دائمًا بـClaude مهما كان المختار؛ تشغيله من زرّه أو من ⋮ لا يمرّ بقائمة الشريحة، فكانت تبقى على
     اسم المزوّد. الشريحة تكتب «الوكيل» حين يعمل — فيعرف المالك من سيردّ ومن يدفع. */
  try{ if(typeof window.omModelChipSync === 'function') window.omModelChipSync(); }catch(e){ __swallow(e, 'ui:chip-sync-agent'); }
  const btn = document.getElementById('btnAgentMode');
  const lbl = document.getElementById('agentModeLabel');
  if(!btn || !lbl) return;
  const on = !!window.__agentModeOn;
  lbl.textContent = lang === 'ar' ? ('وكيل عمران: ' + (on ? 'شغال ✅' : 'إيقاف')) : ('Omran Agent: ' + (on ? 'ON ✅' : 'OFF'));
  btn.style.color = on ? 'var(--accent, var(--accent))' : '';
}
/* v-owner-memory: full='all' يبقي الردّ كما هو (كوده ونصّه)، وfull آخر غير فارغ يستبدل الكود ولا يقصّ النصّ عند ٣٠٠٠ —
   للمالك وحده (موضع النداء في بناء الأدوار). غير المالك كما كان. */
function __stripCodeForHistory(role, s, full){
  s = String(s || '');
  if(role !== 'assistant' || full === 'all') return s;
  const r = s.replace(/```[\s\S]*?```/g, '[تم بناء/تعديل الكود بنجاح — الكود الكامل محفوظ في المشروع]');
  return full ? r : r.slice(0, 3000); // ✅ v325
}
// 🕯️ الدوام: انقطاع البث لا يعني ضياع العمل — الخادم يكمل ويكتب دفتره كل خطوة.
// نسأل الدفتر حتى ينتهي التشغيل ونستعيد نصّه، بدل رمي خطأ شبكة في وجه المستخدم.
async function __agentRecoverRun(onWait){
  const deadline = Date.now() + 150000;
  while(Date.now() < deadline){
    await new Promise(r => setTimeout(r, 3000));
    let run = null;
    try{
      const r = await fetch('/api/ai?action=agent', { method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ runState: true, token: authGet('aiapp_auth_token') }) });
      if(r.ok) run = (await r.json()).run;
    }catch(e){ continue; } // الشبكة ما زالت مقطوعة — نعيد السؤال
    if(!run) return '';    // ضيف أو دفتر انتهى عمره → لا استعادة ممكنة
    if(run.status !== 'running') return String(run.text || '');
    if(onWait) onWait(run.step || 0);
  }
  return '';
}
// 🪞 الأثر المرئي: ما فعله الوكيل فعلًا، مقروءًا من دفتره لا من كلامه. مَن غاب
// عن الشاشة ثم عاد كان يجد ناتجًا بلا سياق — الآن يجد الخطّة والخطوات.
function __agentTrailText(run){
  let out = '';
  try{
    if(run && run.plan) out += '\n\n🗺️ ' + String(run.plan).slice(0, 160);
    const tr = (run && Array.isArray(run.trail)) ? run.trail : [];
    if(tr.length){
      out += '\n' + (lang === 'ar' ? 'ما جرى فعلًا:' : 'What actually happened:');
      tr.slice(-8).forEach(function(s){
        out += '\n• ' + String((s && s.did) || '').slice(0, 90) + ' — ' + String((s && s.got) || '').slice(0, 80);
      });
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:2965'); /* الأثر ترفٌ لا يُسقط ناتجًا */ }
  return out;
}
// 🕯️ الدوام٢: إعادة تحميل الصفحة كانت تقطع الخيط. الخادم يكمل ويكتب دفتره،
// لكن لا أحد يسأل عنه عند الفتح — فعملٌ اكتمل فعلًا كان يُرمى. هنا نسأل مرة
// واحدة: إن نجا تشغيل هذا المشروع، نعيده إلى مكانه.
async function __agentResumeOnLoad(){
  let mark = null;
  try{ mark = JSON.parse(localStorage.getItem('aiapp_agent_live') || 'null'); }catch(e){ mark = null; }
  const drop = () => { try{ localStorage.removeItem('aiapp_agent_live'); }catch(e){ window.__swallow && window.__swallow(e,'agentLive.clear'); } };
  if(!mark || !mark.p) return;                                        // لا تشغيل كان قائمًا
  if(Date.now() - (mark.t || 0) > 3540000){ drop(); return; }          // انتهى عمر الدفتر (ساعة)
  if(!window.authGet || !window.authGet('aiapp_auth_token')) return;   // جلسة غائبة → لا دفتر يُقرأ، ولا نمحو العلامة
  const cur = (state.projects || []).find(p => p.id === mark.p);
  if(!cur){ drop(); return; }                                         // المشروع حُذف بين الجلستين
  let run = null;
  try{
    const r = await fetch('/api/ai?action=agent', { method:'POST', headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({ runState: true, token: window.authGet('aiapp_auth_token') }) });
    if(r.ok) run = (await r.json()).run;
  }catch(e){ return; }                                                // شبكة ساقطة → نحاول في فتحة قادمة
  // دفتر لمشروع آخر أو لتشغيل أقدم من علامتنا = ليس عملنا. لا نلصقه بمكان لا يخصّه.
  if(!run || run.projId !== mark.p || (run.startedAt || 0) < (mark.t || 0) - 5000){ drop(); return; }
  state.currentId = cur.id;
  const note = { role:'assistant', content: '🕯️ ' + (lang === 'ar' ? 'وكيل عمران كان يعمل قبل إعادة التحميل — أتحقّق من عمله…' : 'Omran Agent was working before the reload — checking on its work…'), _loading: true };
  cur.messages.push(note);
  renderAll();
  let text = String(run.text || ''), finished = (run.status !== 'running');
  if(!finished){
    const later = await __agentRecoverRun(function(n){
      note.content = '🔌 ' + (lang === 'ar' ? ('الوكيل يكمل على الخادم (خطوة ' + n + ')…') : ('Agent still working on the server (step ' + n + ')…'));
      renderMessages(true);
    });
    if(later){ finished = true; if(later.length > text.length) text = later; }
  }
  const i = cur.messages.indexOf(note);
  if(i >= 0) cur.messages.splice(i, 1);                               // الفقاعة المؤقتة لا تُحفظ أبدًا
  if(finished && text){
    await __agentApplyResult(cur, text);
    const last = cur.messages[cur.messages.length - 1];
    if(last) last.content = '🕯️ ' + (lang === 'ar' ? 'اكتمل على الخادم بعد إعادة التحميل.' : 'Completed on the server after the reload.') + __agentTrailText(run) + '\n' + last.content;
    drop();
  } else if(!finished){
    // ما زال يعمل بعد ١٥٠ ثانية: نُبقي العلامة — الفتحة القادمة تسأل من جديد.
    cur.messages.push({ role:'assistant', content: '🕯️ ' + (lang === 'ar' ? 'الوكيل ما زال يعمل على الخادم — أعد تحميل الصفحة بعد قليل ليظهر عمله.' : 'The agent is still working on the server — reload in a moment to see its work.') });
  } else {
    cur.messages.push({ role:'assistant', content: '🕯️ ' + (lang === 'ar' ? ('التشغيل السابق لم يكمل — الحالة: ' + (run.status || 'غير معروفة') + '. اكتب طلبك من جديد.') : ('The previous run did not finish — status: ' + (run.status || 'unknown') + '. Please ask again.')) });
    drop();
  }
  saveState();
  renderAll();
}
/* v-agent-log (المالك ٢٩ سبتمبر، لقطتا Claude Code: «نفس الفكرة بالضبط عند قراءة الكود»): عمل الوكيل سجلّ بترتيبه —
   جملته قبل كلّ خطوة كلامًا، وكلّ أداة سطر «$ عنوان» ينفتح على الأمر وناتجه، و«فكّر N ثانية» ينفتح على ملخّص تفكيره،
   وقراءات الملفّات المتتالية تحت «استكشف N ملفّات». يُبنى حيًّا أثناء العمل (إلحاق لا إعادة رسم) ويُحفظ في الرسالة
   (m._agParts) فيبقى بعد الانتهاء؛ نصّ الرسالة نفسه هو الردّ بعد آخر خطوة. */
const AG_LOG_BUDGET = 40000;
function __agLogPre(text, err){
  const p = document.createElement('pre');
  p.className = 'agPre' + (err ? ' agErr' : '');
  p.dir = 'ltr';
  p.textContent = text;
  return p;
}
function __agLogFillTool(d, p){
  while(d.childNodes.length > 1) d.removeChild(d.lastChild);
  d.classList.toggle('agRun', !!p.run);
  d.classList.toggle('agStepErr', !!p.err);
  if(p.cmd) d.appendChild(__agLogPre(p.cmd, false));
  if(p.out) d.appendChild(__agLogPre(p.out, !!p.err));
  else if(!p.run){ const e = document.createElement('div'); e.className = 'agNone'; e.textContent = t('agNoOutput'); d.appendChild(e); }
}
function __agLogToolEl(p){
  const d = document.createElement('details');
  d.className = 'agStep';
  const s = document.createElement('summary');
  const ic = document.createElement('span'); ic.className = 'agIc'; ic.textContent = '$';
  const tx = document.createElement('span'); tx.className = 'agTt'; tx.textContent = p.title || p.name || '';
  s.appendChild(ic); s.appendChild(tx); d.appendChild(s);
  __agLogFillTool(d, p);
  return d;
}
function __agLogThinkEl(p){
  if(window.omranWorkLog) return window.omranWorkLog.thinkEl(p, false); // v-interleave: الوكيل بعناصر صندوق المحادثة — سطر مطويّ عنوانه آخر جملة
  const label = t('agThought').replace('{n}', String(Math.max(1, Math.round((Number(p.ms) || 0) / 1000))));
  if(!p.s){ const r = document.createElement('div'); r.className = 'agThink'; r.textContent = label; return r; }
  const d = document.createElement('details'); d.className = 'agThink'; if(p.open) d.open = true;
  const s = document.createElement('summary'); s.textContent = label; d.appendChild(s);
  const b = document.createElement('div'); b.className = 'agThinkBody'; b.textContent = p.s; d.appendChild(b);
  return d;
}
/* v-think-talk: ملخّص تفكير المزوّد فوق فقاعة الردّ — خارج __sendPromptCore كي لا يكبر سقفها.
   v-work-log (المالك ١٣ أكتوبر، لقطة واجهة Claude: «سولي نفس هذي بالضبط»): الملخّصات والخطوات ({step} من app-18) تصل صندوق العمل
   (js/app-39-work-log.js) بترتيبها، و{head} يحدّث رأسه بما يجري الآن. الصندوق لا يُنشأ إلّا بأوّل تفكير أو خطوة — ردّ بلا أدوات بلا صندوق.
   يُزال مع الفقاعة المؤقّتة (__thinkBox)، والمحفوظ يرسمه __agLogRender. */
function omranShowThink(thinkingDiv, th){
  try{
    if(!thinkingDiv || !th) return;
    if(th.t0 && !thinkingDiv.__cwT0) thinkingDiv.__cwT0 = th.t0;
    if(th.head){ thinkingDiv.__cwHead = String(th.head); if(thinkingDiv.__cw) thinkingDiv.__cw.head(thinkingDiv.__cwHead); }
    if(!(th.s || th.step) || !window.omranWorkLog) return;
    let cw = thinkingDiv.__cw;
    if(!cw || !cw.el.isConnected){
      cw = window.omranWorkLog.live(thinkingDiv, thinkingDiv.__cwT0, thinkingDiv.__cwHead);
      if(!cw.el.isConnected && typeof messagesEl !== 'undefined' && messagesEl) messagesEl.appendChild(cw.el);
      thinkingDiv.__cw = cw; thinkingDiv.__thinkBox = cw.el;
    }
    cw.add(th.s ? { t: 'think', ms: th.ms || 1000, s: String(th.s) } : th.step);
    if(typeof smartScrollBottom === 'function') smartScrollBottom(); // v-scroll-free: الصندوق يكبر قبل الكلام — الملاحِق ينزل معه
  }catch(e){ __swallow(e, 'chat:think-note'); }
}
function __agLogGroupEl(els){
  const d = document.createElement('details'); d.className = 'agGroup';
  d.appendChild(document.createElement('summary'));
  els.forEach(function(e){ d.appendChild(e); });
  d.firstChild.textContent = t('agExplored').replace('{n}', String(els.length));
  return d;
}
function __agLogTextEl(s){
  const d = document.createElement('div'); d.className = 'agText';
  buildSpokenWordSpans(d, s);
  return d;
}
/** يستدعيه renderMessages لكلّ ردّ وكيل يحمل سجلًّا محفوظًا: عنصر السجلّ يسبق نصّ الردّ. */
function __agLogRender(parts){
  if(parts[0] && parts[0].t === 'meta' && window.omranWorkLog) return window.omranWorkLog.render(parts); // v-work-log: سجلّ المحادثة بصندوق العمل
  /* v-interleave: سجلّ الوكيل المحفوظ بالصندوق نفسه — مدّته مجموع تفكيره */
  if(window.omranWorkLog) return window.omranWorkLog.render([{ t: 'meta', ms: parts.reduce(function(a, p){ return a + ((p && Number(p.ms)) || 0); }, 0) || 1000 }].concat(parts));
  const root = document.createElement('div'); root.className = 'agLog';
  for(let i = 0; i < parts.length; i++){
    const p = parts[i];
    if(!p) continue;
    if(p.t === 'text'){ if(String(p.s || '').trim()) root.appendChild(__agLogTextEl(p.s)); continue; }
    if(p.t === 'think'){ root.appendChild(__agLogThinkEl(p)); continue; }
    if(p.t !== 'tool') continue;
    if(p.g){
      const run = [];
      while(i < parts.length && parts[i] && parts[i].t === 'tool' && parts[i].g){ run.push(__agLogToolEl(parts[i])); i++; }
      i--;
      root.appendChild(run.length > 1 ? __agLogGroupEl(run) : run[0]);
      continue;
    }
    root.appendChild(__agLogToolEl(p));
  }
  return root;
}
window.omranAgentLog = { render: __agLogRender };
/** السجلّ الحيّ داخل فقاعة الوكيل: text() لكلام البثّ، act() لأحداث الخادم، split() للحفظ عند الانتهاء. */
function __agLogLive(host){
  host.innerHTML = '';
  const root = document.createElement('div'); root.className = 'agLog';
  const W = window.omranWorkLog || null; // v-interleave: عناصر صندوق المحادثة نفسها
  const __agT0 = Date.now(); // v-interleave-fix: مدّة التشغيل الحقيقيّة للسجلّ المحفوظ (كانت مجموع التفكير فـ«عمل ١ث»)
  const pill = document.createElement('div'); pill.className = 'agPill';
  host.appendChild(root); host.appendChild(pill);
  const parts = [];
  let cur = null, lastPaint = 0, trail = 0, grp = null;
  const byId = {};
  function paint(force){
    if(!cur) return;
    const now = Date.now();
    if(!force && document.documentElement.classList.contains('mobile-ui') && now - lastPaint < 150){
      if(!trail) trail = setTimeout(function(){ trail = 0; paint(true); }, 150 - (now - lastPaint));
      return;
    }
    if(trail){ clearTimeout(trail); trail = 0; }
    lastPaint = now;
    const clean = stripCodeFromChat(cur.s).trim();
    if(clean) renderStreamingAssistant(cur.el, (parts[0] === cur ? '🤖 ' : '') + clean);
    else {
      const w = '🤖 ' + (lang === 'ar' ? 'الوكيل يكتب الكود…' : 'Agent writing code…');
      if(cur.el.textContent !== w) cur.el.textContent = w;
    }
  }
  function closeText(){ if(cur){ paint(true); cur = null; } }
  function add(p, el){ p.el = el; parts.push(p); root.appendChild(el); }
  return {
    pill: pill,
    text: function(delta){
      if(!cur){ cur = { t: 'text', s: '' }; add(cur, document.createElement('div')); cur.el.className = 'agText'; grp = null; }
      cur.s += delta;
      paint(false);
    },
    act: function(a){
      if(!a || !a.k) return;
      if(a.k === 'done'){
        const p = byId[a.id]; if(!p) return;
        p.run = false; p.err = !a.ok; p.out = String(a.out || '');
        if(W && p.el && p.el.classList.contains('cwItem')){
          const n = W.toolEl(p, p.el.open); p.el.replaceWith(n); p.el = n;
          if(!(n.parentNode && n.parentNode.parentNode && n.parentNode.parentNode.classList && n.parentNode.parentNode.classList.contains('cwGroup'))) n.__last = p; // v-interleave-fix: صفّ مكتمل يُجمَع مع التالي من النوع نفسه
          const g = n.parentNode && n.parentNode.parentNode; if(g && g.classList && g.classList.contains('cwGroup') && p.err) g.classList.add('cwFail');
        } else __agLogFillTool(p.el, p);
        if(a.code && typeof a.code === 'object'){ p.code = a.code; if(window.omranReadPanel) window.omranReadPanel.live(a.code); } // v-read-panel
        return;
      }
      closeText();
      if(a.k === 'note'){ add({ t: 'text', s: String(a.s || ''), note: 1 }, __agLogTextEl(String(a.s || ''))); grp = null; return; }
      if(a.k === 'think'){ const p = { t: 'think', ms: a.ms, s: String(a.s || '') }; add(p, __agLogThinkEl(p)); grp = null; return; }
      if(a.k !== 'tool') return;
      const p = { t: 'tool', id: a.id, name: a.name, title: a.t, cmd: String(a.cmd || ''), g: a.g ? 1 : 0, run: true };
      if(W){ /* v-interleave: الأحدث وحدها مفتوحة، والمتتالية من النوع نفسه سطر «آخر عنوان · +N» */
        Array.prototype.forEach.call(root.querySelectorAll('details.cwItem[open]'), function(x){ x.open = false; });
        const lastEl = root.lastElementChild;
        if(lastEl && lastEl.__last && lastEl.__last.t === 'tool' && lastEl.__last.name === p.name){
          let g = lastEl.classList.contains('cwGroup') ? lastEl : null;
          if(!g){ const first = lastEl.__last; g = W.groupEl([first]); root.replaceChild(g, lastEl); first.el = g.lastChild.firstChild; }
          p.el = W.groupAdd(g, p); g.__last = p;
        } else { p.el = W.toolEl(p, !W.isRead(p)); p.el.__last = p; root.appendChild(p.el); } /* v-read-fold: قراءة الصفحة مطويّة كـClaude لكلّ المزوّدين */
        parts.push(p); if(a.id) byId[a.id] = p; grp = null;
        return;
      }
      p.el = __agLogToolEl(p); parts.push(p);
      if(a.id) byId[a.id] = p;
      if(p.g && grp){
        if(!grp.box){ const first = grp.items[0].el; grp.box = __agLogGroupEl([]); root.replaceChild(grp.box, first); grp.box.appendChild(first); }
        grp.items.push(p); grp.box.appendChild(p.el);
        grp.box.firstChild.textContent = t('agExplored').replace('{n}', String(grp.items.length));
      } else {
        root.appendChild(p.el);
        grp = p.g ? { items: [p], box: null } : null;
      }
    },
    /* للحفظ: السجلّ حتّى آخر خطوة (بلا كود، بسقف حجم)، والنصّ الخامّ بعدها هو الردّ. بلا خطوات = null (المسار القديم). */
    split: function(){
      closeText();
      let last = -1;
      parts.forEach(function(p, i){ if(p.t !== 'text') last = i; });
      if(last < 0) return null;
      let used = 0;
      const cap = function(s, n){ s = String(s || ''); if(s.length > n) s = s.slice(0, n) + '…'; if(used + s.length > AG_LOG_BUDGET) return ''; used += s.length; return s; };
      const log = parts.slice(0, last + 1).map(function(p){
        if(p.t === 'text') return { t: 'text', s: cap(p.note ? p.s : stripCodeFromChat(p.s).trim(), 4000) };
        if(p.t === 'think') return { t: 'think', ms: Number(p.ms) || 0, s: cap(p.s, 2000) };
        const o = { t: 'tool', name: p.name, title: p.title, cmd: cap(p.cmd, 700), out: cap(p.out, 1500), err: p.err ? 1 : 0, g: p.g };
        if(p.code) o.code = p.code; // v-read-panel: سقفه في pack أدناه لا في AG_LOG_BUDGET
        return o;
      }).filter(function(p){ return p.t !== 'text' || p.s; });
      const tail = parts.slice(last + 1).filter(function(p){ return p.t === 'text' && !p.note; }).map(function(p){ return p.s; }).join('');
      if(W) log.unshift({ t: 'meta', ms: Date.now() - __agT0 }); // v-interleave-fix
      if(window.omranReadPanel) window.omranReadPanel.pack(log, tail);
      return { log: log, tail: tail };
    },
  };
}
async function runOmranAgent(cur, apiText, thinkingDiv){
  if(window.omranReadPanel) window.omranReadPanel.begin(); // v-read-panel: أوّل ملفّ يقرؤه هذا التشغيل يبدأ اللوحة من جديد
  const agLog = __agLogLive(thinkingDiv);
  const agentStatus = makeChatStatus(agLog.pill);
  window.__chatStatus = agentStatus;
  let __agentStep = agentStatus.step('🤖', lang === 'ar' ? 'وكيل عمران يخطط…' : 'Omran Agent planning…');
  /* v-living-memory: الذاكرة القصيرة للمالك آخر ٥٠ رسالة كاملة (الكود مجرَّد منها)، وغيره آخر ٨ كما كان؛ الأقدم يحمله ملخّص الحقائق في الخادم. */
  const __histN = (typeof settingsOwnerUi === 'function' && settingsOwnerUi()) ? 50 : 8;
  const history = cur.messages.slice(-__histN).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: __stripCodeForHistory(m.role, m.apiText || m.content) }));
  /* v-agent-attach (لقطة المالك: أرفق sw.js فردّ الوكيل «ما وصلني شي أحلله»): الرسالة المحفوظة تحمل
     نصّ المستخدم وحده («مرفقات» إن كان فارغًا)، ونصّ الملفّ المرفق في apiText لهذا الدور فقط —
     فالدور الحاليّ يُرسل بـapiText كاملًا كما في المحادثة العاديّة ووضع Claude Code. */
  if(apiText && history.length && history[history.length - 1].role === 'user') history[history.length - 1].content = String(apiText);
  // العلامة تُكتب قبل الطلب لا بعده: لو أُعيد التحميل في الثانية الأولى وجب أن
  // نعرف أن هناك دفترًا يُنتظر. localStorage لأنها تنجو من إغلاق التبويب وتُكتب
  // فورًا — IndexedDB غير متزامنة فقد لا تصل قبل موت الصفحة. والضيف بلا دفتر.
  try{ if(authGet('aiapp_auth_token')) localStorage.setItem('aiapp_agent_live', JSON.stringify({ p: cur.id, t: Date.now() })); }catch(e){ __swallow(e, 'misc:agentlive'); }
  /* v-gen-image-agent (أمر المالك ١٣ أكتوبر «اربط صورة عمّم بالوكيل»): «عمّم» من المالك ومعها صورة قريبة تُرسل للوكيل كما للمحادثة (app-18) */
  let __genImg = null;
  try{ const __lu = history.length ? history[history.length - 1] : null; if(__lu && __lu.role === 'user' && typeof window.omranGenImageFor === 'function') __genImg = await window.omranGenImageFor(String(__lu.content || ''), cur); }catch(e){ __swallow(e, 'agent:genImage'); }
  /* v-agent-img-mode (ردّ الوكيل ١٤ أكتوبر «الصور ما تبدّلت… أنت في وضع الوكيل»): الرسم في الوكيل يمرّ بأداة المحادثة نفسها (app-17)،
     وحالتها لكلّ ردّ كما يصفّرها app-18: حدّ الأربع صور حدّ تشغيل لا جلسة، ومرجع صورة المحادثة القديم لا يحوّل الرسم تعديلًا. */
  window.__genImages = {}; window.__chatVideoReference = null; window.__chatLastUserText = ''; const __agRc = { chat: cur, imgs: window.__genImages, ref: null, userText: '' }; try{ if(cur && cur.id != null) (window.__genImagesByChat = window.__genImagesByChat || {})[cur.id] = __agRc.imgs; }catch(e){ __swallow(e, 'agent:img-bind'); } // v-img-run-bind: أدوات الصور في هذا التشغيل لمحادثته
  const __imgIds = (cur && cur.agentImgIds && Object.keys(cur.agentImgIds).length) ? cur.agentImgIds : undefined; // رمز رسمة المحادثة ← معرّفها في المخزن
  const res = await fetch('/api/ai?action=agent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: (thinkingDiv && thinkingDiv.__signal) || (genAbortController ? genAbortController.signal : undefined),
    body: JSON.stringify({ messages: history, token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), currentCode: cur.code || '', projId: cur.id, agentModel: (function(){ try{ return localStorage.getItem('aiapp_agent_model') || ''; }catch(e){ return ''; } })(), genImage: __genImg || undefined, imgIds: __imgIds }),
  });
  if(!res.ok){
    try{ localStorage.removeItem('aiapp_agent_live'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:3241'); /* لم يبدأ تشغيل */ }
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '', full = '', serverErr = null, streamBroke = null;
  while(true){
    let done, value;
    try{ ({ done, value } = await reader.read()); }
    catch(e){ if(e && e.name === 'AbortError'){ try{ localStorage.removeItem('aiapp_agent_live'); }catch(_){ window.__swallow && window.__swallow(_,'agentLive.clear'); } if(full) break; throw e; } streamBroke = e; break; } // انقطاع لا إلغاء → نستعيد من الدفتر
    if(done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop();
    for(const line of lines){
      if(!line.startsWith('data: ')) continue;
      let ev; try{ ev = JSON.parse(line.slice(6)); }catch(e){ continue; }
      // v-agent-log: سطر «↳ فعلتُ — فحصلتُ» صار سطر خطوة في السجلّ نفسه — لا يتكرّر في الحبّة
      if(ev.status && !/^↳/.test(String(ev.status))){
        // Each server step closes the previous one and opens its own line, so
        // the whole trail stays visible instead of being overwritten.
        if(__agentStep) __agentStep.done();
        const __phaseIcon = {planning:'🗺️',executing:'⚙️',verifying:'🧪',reporting:'💬'}[ev.phase] || '•';
        /* v656 — نترجم الحالة بمفتاحها قبل العرض */
        const __st = (typeof tStatus === 'function') ? tStatus(ev) : ev.status;
        __agentStep = agentStatus.step(__phaseIcon, String(__st).replace(/^[^\p{L}\p{N}]+/u, '').trim() || __st);
        agLog.pill.style.display = '';
      }
      if(ev.act){
        agLog.act(ev.act);
        smartScrollBottom(); // v-scroll-free
      }
      if(ev.clientTool && window.omranAgentTools){
        // v411: الوكيل طلب تشغيل كود. ننفّذه في إطار معزول هنا ونعيد الناتج عبر
        // نقطة منفصلة — البث في اتجاه واحد فلا يمكن الرد عليه مباشرة.
        (async function(ct){
          var out;
          try{ out = await window.omranAgentTools.run(ct.name, ct.input, __agRc); }
          catch(err){ out = 'تعذّر التنفيذ: ' + (err && err.message || err); }
          try{
            await fetch('/api/agent-tool-result', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: ct.id, output: out }),
            });
          }catch(err){ __swallow(err, 'misc:agenttool'); }
        })(ev.clientTool);
      }
      if(ev.delta){
        if(__agentStep){ __agentStep.done(); __agentStep = null; }
        agLog.pill.style.display = 'none';
        full += ev.delta;
        /* v-stream-full-agent (لقطة عمران ١٤ سبتمبر «الكلام يطلع مخربط ويوم يخلص يكون تمام»): النصّ كلّه بالمنسّق
           التدريجيّ نفسه الذي تستعمله المحادثة، وكبح ١٥٠مل على الجوال. v-agent-log: كلّ مقطع كلام بين خطوتين يُرسم
           في عنصره داخل السجلّ (__agLogLive.text) — المقاطع السابقة لا يُعاد رسمها. */
        agLog.text(ev.delta);
        smartScrollBottom(); // v-scroll-free
      }
      if(ev.error) serverErr = ev.error;
    }
  }
  if(streamBroke){
    const saved = await __agentRecoverRun(function(n){
      thinkingDiv.textContent = '🔌 ' + (lang === 'ar' ? ('انقطع الاتصال — الوكيل يكمل على الخادم (خطوة ' + n + ')…') : ('Connection lost — agent still working on the server (step ' + n + ')…'));
    });
    if(saved.length > full.length) full = saved;
    if(!full) throw streamBroke;
  }
  if(serverErr && !full) throw new Error(serverErr);
  await __agentApplyResult(cur, full, streamBroke ? null : agLog.split()); // انقطاعٌ استُعيد من الدفتر = نصّ لا يطابق السجلّ الحيّ
  try{ if(window.livingLearn && settingsOwnerUi()) window.livingLearn(cur.messages); }catch(e){ __swallow(e, 'misc:living-learn'); } // v-living-memory: التعلّم بعد ردّ الوكيل للمالك وحده كما كان — المحادثة الرئيسيّة لكلّ مسجَّل (أدناه)
  try{ localStorage.removeItem('aiapp_agent_live'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:3312'); /* العلامة ترفٌ */ }
}
// 🕯️ الدوام٢: تركيب ناتج الوكيل في المشروع (كود + رسالة + إصلاح ذاتي). كان
// محبوسًا في ذيل runOmranAgent، فمسارُ الاستئناف لم يملك طريقًا لتطبيق عملٍ
// اكتمل على الخادم. استُخرج كما هو — بلا تغيير سلوك — ليخدم المسارين.
async function __agentApplyResult(cur, full, agLog){
  /* v-agent-log: بسجلّ خطوات، الكلام قبل آخر خطوة محفوظ في السجلّ، ونصّ الرسالة هو الردّ بعدها (كما يختم Claude Code
     بجوابه). الكود يُلتقط من البثّ كلّه كما كان. */
  const __log = (agLog && Array.isArray(agLog.log) && agLog.log.some(function(p){ return p.t !== 'text'; })) ? agLog : null;
  const chatSrc = __log ? String(__log.tail || '') : full;
  const parsed = extractReply(full, cur.code); // v-chat-edit
  // رقعة: نصّ الرسالة شرحُ ما بعد آخر خطوة (لا سرد الخطوات المعروض في السجلّ) + سطر نتيجة التطبيق
  const __agEditText = () => { if(!__log) return String(parsed.explanation || ''); const __pp = omranEditParse(chatSrc); return stripCodeFromChat(__pp ? __pp.prose : chatSrc).trim() + '\n\n' + (parsed.note || ''); };
  let chatText;
  let codeProducedThisTurn = false;
  if(parsed && parsed.code){
    cur.code = parsed.code;
    cur.codeType = parsed.edits ? (cur.codeType || 'html') : (parsed.codeType || 'html'); // رقعة لا تغيّر نوع المشروع (بايثون)
    codeProducedThisTurn = true;
    chatText = (parsed.edits ? __agEditText() : stripCodeFromChat(chatSrc)).trim();
  } else {
    // 🛟 كود ناقص/غير مغلق (```html بلا إغلاق أو <!DOCTYPE بلا نهاية) → نلتقطه للوحة الكود بدل ما يطيح في الشات
    const fenceIdx = full.search(/```(?:html|HTML)?\s*\n/);
    const docIdx = full.search(/<!DOCTYPE|<html/i);
    const idx = fenceIdx >= 0 ? fenceIdx : docIdx;
    if(!(parsed && parsed.edits) && idx >= 0 && (full.length - idx) > 300){ // v-chat-edit: رقعة رُفضت أو ملفّ كبير انقطع ≠ كود يُلتقط
      let codePart = full.slice(idx).replace(/^```(?:html|HTML)?\s*\n/, '').replace(/```\s*$/, '').trim();
      cur.code = codePart;
      cur.codeType = 'html';
      codeProducedThisTurn = true;
      chatText = __log ? stripCodeFromChat(chatSrc).trim() : full.slice(0, idx).replace(/```\s*$/, '').trim();
      if(chatText) chatText += '\n\n' + (lang === 'ar' ? '⚠️ يبدو أن الكود انقطع قبل اكتماله — اكتب "كمل الكود" وسأكمله.' : '⚠️ The code seems truncated — type "continue" and I will finish it.');
    } else {
      chatText = (parsed && parsed.edits) ? __agEditText().trim() : stripCodeFromChat(chatSrc).trim();
      // ⚠️ v490: مسار الوكيل كان صامتًا — كود مُلغى/محذوف ⇒ رسالة صريحة بدل معاينة فارغة.
      /* v-agent-nocode (لقطة المالك ٣ أكتوبر: الوكيل يشرح إصلاحًا ويسلّمه لـClaude Code فيُلصَق «لم يصل كود من المزوّد»): أيّ
         ``` أو وسم إغلاق كان يكفي — ومقتطف ```js في شرح إصلاح ليس تطبيقًا ضاع. التحذير لصفحة تطبيق بدأت ولم تصل وحدها. */
      if(/```html|<!doctype|<html[\s>]/i.test(full || '')){
        chatText = (chatText ? chatText + '\n\n' : '') + t('buildNoCode');
      }
    }
  }
  if(!chatText) chatText = codeProducedThisTurn
    ? (lang === 'ar' ? 'تم بناء التطبيق ✅ افتح المعاينة وجرّبه — وإذا شي ما اشتغل اكتب لي: "صلح المشكلة".' : 'App built ✅ Open the preview and try it — if something is broken, tell me: "fix it".')
    : (lang === 'ar' ? 'تم ✅' : 'Done ✅');
  const agentMsg = { role: 'assistant', content: '🤖 ' + chatText };
  if(__log) agentMsg._agParts = __log.log;
  if(codeProducedThisTurn && cur.code){
    // 🛠️ إصلاح ذاتي: يفحص كود الوكيل في iframe مخفي ويصلح أخطاء التشغيل تلقائيًا
    try{
      const healed = await selfHealCode(cur.code, cur.codeType || 'html');
      if(healed && healed !== cur.code){
        cur.code = healed;
        agentMsg.content += '\n🛠️ ' + (lang === 'ar' ? 'تم فحص الكود وإصلاح أخطاء تلقائيًا.' : 'Code was tested and errors were auto-fixed.');
      }
    }catch(e){ __swallow(e, "misc:app-09-attach#5"); }
    agentMsg.code = cur.code;
    agentMsg.codeType = cur.codeType || 'html';
    /* v-agent-badge-star (طلب المالك: احذف إيموجي 🤖 وحطّ مكانه وميض نجمة ذهبية — شرارة
       تفكير الوكيل نفسها لا إيموجي ثابت): agentBadge تُقرأ في app-04-i18n-state.js فترسم
       شرارة ✦ متحرّكة بدل نصّ الإيموجي. */
    agentMsg.providerLabel = lang === 'ar' ? 'وكيل عمران' : 'Omran Agent';
    agentMsg.agentBadge = true;
  }
  cur.messages.push(agentMsg);
}

/* ✨ v-sharpen (طلب المالك: تحسين جودة/حدّة الصور بلا تكلفة): قناع حدّة خفيف
   (Unsharp Mask) على ناتج التوليد/التعديل — يجعل الصورة أوضح وأحدّ بلا تكبير
   مبهّت وبلا أي نداء مدفوع. آمن: يسقط للأصل عند أي خطأ، ويتخطّى الصور الضخمة
   حفاظًا على أداء الجوال. */
async function omranSharpenImage(dataUrl, amount){
  try{
    if(!dataUrl || String(dataUrl).slice(0, 5) !== 'data:') return dataUrl;
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if(!w || !h || (w * h) > 5000000) return dataUrl; // نتخطّى الضخم (>5MP) على الجوال
    const base = document.createElement('canvas'); base.width = w; base.height = h;
    const bctx = base.getContext('2d'); if(!bctx) return dataUrl;
    bctx.drawImage(img, 0, 0);
    const blur = document.createElement('canvas'); blur.width = w; blur.height = h;
    const blctx = blur.getContext('2d'); if(!blctx) return dataUrl;
    blctx.filter = 'blur(1.1px)'; blctx.drawImage(img, 0, 0); blctx.filter = 'none';
    const bd = bctx.getImageData(0, 0, w, h), bl = blctx.getImageData(0, 0, w, h);
    const a = (typeof amount === 'number') ? amount : 0.5; // خفيف كي لا تظهر هالات
    const D = bd.data, L = bl.data;
    for(let i = 0; i < D.length; i += 4){
      for(let k = 0; k < 3; k++){ const v = D[i + k] + a * (D[i + k] - L[i + k]); D[i + k] = v < 0 ? 0 : (v > 255 ? 255 : v); }
    }
    bctx.putImageData(bd, 0, 0);
    return base.toDataURL('image/png');
  }catch(e){ __swallow(e, 'img:sharpen'); return dataUrl; }
}

/* v-img-mix + v-img-honest: شريط الحالة يُطلق قبل وصول الصورة (بصمة v-img-engine-tag-owner ميتة في مسار التعديل)، فيُكتب
   سطر المحرّك للمالك وحده تحت التقرير — فقط حين يعمل المحرّكان (وضع الدمج، أو محرّك ثانٍ بعد «لم يُنفَّذ»). غيره لا يرى اسمًا. */
/* v-prov-self (٣): مزوّد المالك المختار بلا أدوات (Perplexity) لا يرسم بنفسه — الصورة من محرّك الصور، فسطر تحتها (رسالة بعدها، لا فوقها: v666)
   يقول أيّ محرّك رسمها بدل أن تبقى الشريحة وحدها باسم المزوّد. للمالك وحده؛ المزوّدون بالأدوات يرسمون بأنفسهم (v-prov-self ١). */
function __omranNoToolsImgNote(engine){
  try{
    if(String(authGet('aiapp_username') || '').trim().toLowerCase() !== 'omran') return '';
    const p = localStorage.getItem('aiapp_provider') || 'openai';
    if(typeof TOOL_PROVIDERS === 'undefined' || TOOL_PROVIDERS.indexOf(p) !== -1) return '';
    const e = String(engine || '');
    const n = /openai|gpt/i.test(e) ? 'GPT Image' : (/gemini|nano/i.test(e) ? 'Gemini Image' : (/pollinations/i.test(e) ? 'Pollinations' : ''));
    return n ? '🎨 ' + n : '';
  }catch(e){ __swallow(e, 'ui:no-tools-img'); return ''; }
}
function __imgEngineLine(engine, d){
  /* v-media-plans: مشترك الصور يرى جودة الصورة والمتبقّي من رصيده تحتها. v-media-merge: ومشترك «صور وفيديو» يرى اسم رصيده المدموج. */
  const mt = d && d.mediaTag;
  /* v-formal-account: ⚡ و💎 خرجا من نصّي الجودة (زرّا «الباقات والنقاط» رسميّان) — وسم المحادثة خارج تلك الصفحة فيبقى برمزيه هنا. */
  const tag = (mt && (mt.q === 'normal' || mt.q === 'high')) ? ('\n\n🏷️ ' + (mt.q === 'normal' ? '⚡ ' : '💎 ') + t(mt.q === 'normal' ? 'mediaQNormal' : 'mediaQHigh') + ' · ' + t(mt.pool === 'mix' ? 'mixLeft' : 'mediaLeftImg') + ': ' + (Math.max(0, Number(mt.left) || 0)) + ' ' + t('mediaImgPlain')) : '';
  const e = String(engine || '');
  if(!e || !/\[|^mix:/.test(e) || String(authGet('aiapp_username') || '').trim().toLowerCase() !== 'omran') return tag;
  return tag + '\n\n⚙️ ' + e;
}

// v660: مؤشر تحميل الصور — خلفية نجوم + شريط تقدم + مراحل نصية
/* v-img-dots-plus (المالك بلقطة «محرّك GPT (خام)» وتحت طلبه سطر «أرسم لك الصورة» وحده: «شوف الشعار الي يرسم غير موجود»):
   مربّع النقاط كان داخل __sendPromptCore فلا تبلغه مسارات «+» (نانو/GPT خام، «إنشاء صورة») — فانتظارها سطر نصّ،
   ورسم القائمة يُسقط فقاعة الانتظار. صار هنا مشتركًا: __showImgLoading يفكّ شريط الحالة ثمّ يرسمه، و__omranImgWait يرسمه لتلك المسارات.
   mine: محادثة الطلب هي المعروضة (v-parallel-chats) — لا يُلصق مربّع طلبٍ في الخلفيّة داخل محادثة أخرى. */
function __omranImgDots(el, mine, label){
  if(!el) return;
  /* v-img-box (فحص المالك ٢٣ سبتمبر «كلّ ما أريد بناء صورة في مربّع يطلع»): مسار «عطني صور…» يعيد رسم القائمة حين لا
     يجد صورًا في البحث فيهبط للتوليد — فكانت البطاقة تُرسم في عنصر خرج من الصفحة ولا تظهر. تُعاد إلى آخر المحادثة. */
  try{ if(!el.isConnected && mine && typeof messagesEl !== 'undefined' && messagesEl) messagesEl.appendChild(el); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:3439'); /* guard-ok — العرض اختياريّ */ }
  /* v-img-gold-dots (المالك ٢٣ سبتمبر، بعد ثلاث معاينات: «الخلفية سوداء، والنقاط بدرجة هذا الذهبي، هي اللي تتحرّك في المربّع
     كامل منظّمة مش عشوائيّة»؛ رفض الموجة بخطوط ثمّ «الانفجار» من الوسط): شبكة نقاط ذهبيّة وإضاءة تمشي
     عليها بخطوط قُطريّة من فوق يمين إلى تحت يسار — كلّ قُطر يلمع معًا ثمّ الذي بعده. CSS + تأخير لكلّ نقطة، وتتوقّف مع
     prefers-reduced-motion.
     v-img-dots-nobox (المالك بلقطة: «عند إنشاء الصور أريده فقط الإضاءة بدون المستطيل البرواز»): البطاقة
     السوداء ذات الزوايا المستديرة وقصّها أُزيلت كلّها — تبقى النقاط
     والعنوان وحدها فوق ما خلفها. الأبعاد باقية لأنّها هندسة الشبكة لا إطارًا، وoverflow:visible كي لا
     تُقصّ هالة النقاط الطرفيّة. الوضع الفاتح كان بلا إطار أصلًا فلم يُمسّ.
     v-img-dots-15x10 (المالك: «الطول ١٥ والعرض ١٠… والطرف شبه دائري ٤ إلى ٥ من طرف اليسار»، و«غيّر
     اللون الأبيض بعد سوّه نفس الشي»): الشبكة صارت ١٥ صفًّا × ١٠ أعمدة بقوس على زاويتَي اليسار،
     والوضع الفاتح صار مطابقًا للداكن — حُذفت الدائرة البيضاء والدوّامة (--lx/--ly/--ld) ولم يبقَ له
     إلّا لون العنوان الداكن ليُقرأ على أبيض. */
  if(!document.getElementById('omran-imggen-css2')){
    const st = document.createElement('style'); st.id = 'omran-imggen-css2';
    st.textContent = ".omGen{position:relative;width:min(220px,55vw);aspect-ratio:9/14;max-width:100%;overflow:visible;margin:6px 0;background:transparent}.omGenTxt{position:absolute;top:0;right:6px;z-index:2;color:#ffd978;font-size:14px;text-shadow:0 0 12px rgba(224,172,43,.5)}.omDot{position:absolute;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:#e0ac2b;opacity:.35;animation:omPulse 2.8s ease-in-out infinite;animation-delay:var(--d)}@keyframes omPulse{0%,100%{transform:scale(.8);opacity:.3;background:#e0ac2b;box-shadow:none}12%{transform:scale(1.6);opacity:1;background:#ffd45a;box-shadow:0 0 6px 2px rgba(255,200,70,.75),0 0 16px 4px rgba(224,172,43,.35)}30%{transform:scale(.9);opacity:.45;background:#e0ac2b;box-shadow:none}}html[data-mode=\"light\"] .omGenTxt{color:#8a6500;text-shadow:none}@media (prefers-reduced-motion:reduce){.omDot{animation:none;opacity:.6}}";
    document.head.appendChild(st);
  }
  /* الشبكة ١٥ طولًا × ١٠ عرضًا (أمر المالك)، وقوس خفيف على الزاوية العليا اليسرى
     على **الزاوية العليا اليسرى وحدها** كما رسمها المالك بيده، والزوايا الثلاث قائمة. ونصف القوس ١
     بعد جولتَي تخفيف («مش هذي فوق، بس قليل يعني خفيف… ومن تحت خلّه سيده مش قوسي» ثمّ «أخفّ قليل»):
     تُحذف نقطة الزاوية وحدها، فالصفّ الأوّل والعمود الأوّل مستقيمان بعدها مباشرة.
     الإضاءة القُطريّة كما هي: كلّ قُطر من فوق يمين إلى تحت يسار يلمع معًا ثمّ الذي بعده. */
  const __C = 10, __R = 15, __steps = (__C - 1) + (__R - 1), __arc = 1;
  let __dots = '';
  for(let y = 0; y < __R; y++) for(let x = 0; x < __C; x++){
    /* الزاوية العليا اليسرى وحدها مقوّسة؛ الثلاث الباقية قائمة (رسمة المالك) */
    if(x < __arc && y < __arc && Math.hypot(x - __arc, y - __arc) > __arc + 0.01) continue;
    __dots += '<i class="omDot" style="left:' + (8 + x * 84 / (__C - 1)).toFixed(2) + '%;top:' + (12 + y * 84 / (__R - 1)).toFixed(2) + '%;--d:' + (((__C - 1 - x) + y) / __steps * 1.9).toFixed(3) + 's"></i>';
  }
  /* v-img-dots-plus (مراجعة): العنوان بلغة الواجهة — العربيّة كما اختارها المالك، وغيرها من مفتاح stGenImage القائم في اللغات الـ١٤
     (كان عربيًّا لكلّ اللغات؛ ومسار «إنشاء صورة» كان يعرض لهم سطره الإنجليزيّ) */
  const __ar = (typeof lang === 'undefined' || lang === 'ar');
  /* v-img-edit-label (تدقيق ١٨–١٩ أكتوبر: وقت التعديل «جارٍ إنشاء الصورة» بدل «جاري تعديل الصورة»): label عنوان مسار بعينه (التعديل)
     يمرّره __showImgLoading بلغة الواجهة؛ بلا label يبقى العنوان الموحّد كما هو */
  const __lbl = String(label || (__ar ? 'جارٍ إنشاء الصورة' : ((typeof t === 'function' && t('stGenImage')) || 'Drawing an image…'))).replace(/^\s*🎨\s*/, '').replace(/[<>"&]/g, '');
  el.innerHTML = '<div class="omGen" role="status" aria-label="' + __lbl + '"><div class="omGenTxt" dir="' + (__ar ? 'rtl' : 'auto') + '">' + __lbl + '</div>' + __dots + '</div>';
}
/* v-img-dots-plus: انتظار مسارات «+» — المربّع في فقاعة الانتظار، ورسالة النتيجة تُضاف حين تصل (put) فلا يمحو رسمُ القائمة المربّع.
   بلا فقاعة (omranAnotherVersion البرمجيّة بلا زرّ تمرّر null) يبقى سطر «🎨 أرسم لك…» كما كان. */
function __omranImgWait(cur, m, el){
  /* __omImgWait: ما دام الانتظار حيًّا يُعيد __omranSyncRunView الفقاعة بعد أيّ رسم كامل للمحادثة نفسها («عرض الرسائل الأقدم»،
     تبديل اللغة) — كانت رسالة الانتظار في القائمة فتنجو من الرسم، والمربّع في فقاعة يُسقطها الرسم. يُطفأ قبل وضع النتيجة. */
  if(el){ el.__omImgWait = true; __omranImgDots(el, String(state.currentId) === String(cur.id)); }
  else { cur.messages.push(m); renderAll(); }
  return function(){ if(el) el.__omImgWait = false; if(cur.messages.indexOf(m) < 0) cur.messages.push(m); };
}
async function omModeGenerateImage(cur, promptText, thinkingDiv){
  const textSpec = window.__parseImageTextSpec ? window.__parseImageTextSpec(promptText) : { wantsText:false, exactText:null, visualPrompt:promptText };
  const __m = { role: 'assistant', content: '🎨 ' + omranAttachT('axAttachDrawingImage', 'أرسم لك الصورة…', 'Generating your image…'), _loading: true };
  if(textSpec.wantsText && !textSpec.exactText && !textSpec.autoAuthored){
    __m._loading = false;
    __m.content = omranAttachT('axAttachExactWording', 'أرسل النص نفسه الذي تريده على الصورة، وسأكتبه حرفيًا بلا تغيير.', 'Send the exact wording you want on the image, and I will reproduce it verbatim.');
    cur.messages.push(__m); /* v-img-dots-plus: سؤال لا انتظار — بلا مربّع */
    renderAll(); saveState();
    try{ thinkingDiv && thinkingDiv.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:3494'); /* guard-ok — cleanup, intentional */ }
    return;
  }
  const __put = __omranImgWait(cur, __m, thinkingDiv); /* v-img-dots-plus: مربّع النقاط بدل سطر النصّ */
  try{
    const __r = await fetch('/api/maha-image', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      signal: (thinkingDiv && thinkingDiv.__signal) || (genAbortController ? genAbortController.signal : undefined),
      body: JSON.stringify(Object.assign({ prompt: String(textSpec.visualPrompt || promptText).slice(0,1200), reserveTextArea: !!textSpec.wantsText, textPosition: textSpec.position, prayerRequest: textSpec.autoAuthored ? String(textSpec.prayerRequest || promptText).slice(0,800) : undefined, token: authGet('aiapp_auth_token'), guestId: window.getGuestId() }, (function(){
        /* v-image-modes: خيارات «+» للصورة (للمالك) تُمرَّر أعلامًا؛ الخادم يقبلها للمالك وحده. */
        var __o = String(window.__omMode || ''), __x = {};
        /* v-img-write-modes: 4K والنصّ الدقيق خرجا من «+» — الخادم يلتقطهما من كتابة الطلب */
        if(__o === 'image_nano') __x.forceEngine = 'nano';
        else if(__o === 'image_gpt') __x.forceEngine = 'gpt';
        else if(__o === 'image_mix') __x.engineMix = true; /* v-img-mix: المحرّكان معًا وصورة واحدة */
        return __x;
      })()))
    });
    const __d = await __r.json().catch(() => ({}));
    __put(); __m._loading = false;
    if(__r.ok && __d && __d.imageBase64){
      let __mime = __d.mimeType || 'image/png', __b64 = __d.imageBase64;
      const __baseB64 = __b64, __baseMime = __mime;
      /* v-text-mode (مراجعة إعادة البناء): «إنشاء صورة» من «+» يمرّ على الإملاء الثابت كمساري الكتابة والتوليد — الاسترجاع المنصَّص كان
         يُطبع «انا لله وانا اليه راجعون» بلا رسم المصحف، و«ان الله وانه…» يغيّر المعنى في صورة عزاء. */
      const __overlayText = textSpec.exactText ? await omranSpellFix(textSpec.exactText) : (textSpec.autoAuthored && typeof __d.authoredText === 'string' ? __d.authoredText.trim() : '');
      if(textSpec.wantsText && !__overlayText) throw new Error('missing_authored_prayer');
      /* الطبقة تحفظ الموضع الذي رُسمت عنده فعلًا («auto»/الجانب وحده) — كانت تحفظ «bottom»/«right-center» فتقفز الكتابة عند أوّل
         «خليه أحمر» أو تعديل الخلفيّة، والنصّ الجديد يرث «أسفل» موضعًا مسمّى */
      const __genPos = __textPosArg(textSpec.position, textSpec.positionAuto, textSpec.positionFlex); /* v-text-layout: بلا موضع مسمّى = الأهدأ لا الأسفل دائمًا */
      if(__overlayText){
        __b64 = await overlayTextOnImage(__b64, __mime, __overlayText, textSpec.fontKey, textSpec.color, __genPos, __textScale(1, textSpec.size));
        __mime = 'image/png';
      }
      __m.content = ''; // v666: بلا جملة فوق الصورة — التفسير يُعرض تحتها كرسالة منفصلة
      let __genUrl = 'data:' + __mime + ';base64,' + __b64;
      try{ __genUrl = await omranSharpenImage(__genUrl); }catch(e){ __swallow(e, 'img:sharpen-gen'); }
      __m.attachments = [{ isImage: true, mime: (__genUrl.slice(5).split(';')[0] || __mime), dataUrl: __genUrl, name: 'image.png' }];
      // v-img-tafsir: «تفسير بعد الصورة» — تقرير قصير أسفل الصورة.
      if((typeof __d.caption === 'string' && __d.caption.trim()) || __imgEngineLine(__d.engine, __d)){ cur.messages.push({ role: 'assistant', content: (String(__d.caption || '').trim() + __imgEngineLine(__d.engine, __d)).trim() }); }
      try{ cur.lastEditedImage = { b64: __b64, mime: __mime }; cur.lastMsgWasImageEdit = true; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:3534'); /* guard-ok — cleanup, intentional */ }
      cur.imageTextLayer = __overlayText ? { baseB64:__baseB64, baseMime:__baseMime, text:__overlayText, fontKey:textSpec.fontKey, color:textSpec.color, position:__genPos, scale:__textScale(1, textSpec.size), outTail:String(__b64).slice(-64) } : null; /* v-text-replace */
      // 🔄 نحفظ طلب التوليد ليعيده زر «نسخة ثانية» بتنويعة جديدة
      try{ window.__omranLastImageReq = { kind:'gen', promptText: promptText }; }catch(e){ __swallow(e, 'img:save-req-gen'); }
    } else {
      /* v-img-diag-owner (شكوى المالك: «عندي مزوّدين نانو وGPT والنتيجة 0» بلا أيّ سبب):
         الوضع الخام وحده كان يُظهر __diag (سبب فشل المزوّد الحقيقيّ)؛ التوليد العاديّ —
         المسار الذي يستعمله المالك فعليًّا — كان يعرض رمز الخطأ العامّ فقط، فلا يُعرف
         أيّ مزوّد فشل ولماذا. يظهر للمالك وحده؛ أسماء المزوّدين ممنوعة عن بقية المستخدمين. */
      var __why = (String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran' && __d && __d.__diag)
        ? (' [' + (__d.__diag.gErr || __d.__diag.openai || __d.__diag.nano || __d.__diag.free || '?') + ']') : '';
      __m.content = ((__d && __d.error === 'unavailable') ? '⚠️ ' + t('svcPaused') : (omranAttachT('axAttachImgFailedNow', 'تعذّر توليد الصورة الآن', 'Image generation failed') + ' — ') + ((__d && __d.error) || ('HTTP ' + __r.status))) + __why; // v-credit-out
    }
  }catch(e){
    __put(); __m._loading = false;
    __m.content = (e && e.name === 'AbortError') ? (window.__omranTimedOut ? ('⚠️ ' + omranAttachT('axAttachImgDropped', 'انقطع الاتصال قبل وصول الصورة — أعد المحاولة.', 'The connection dropped before the image arrived — please try again.')) : omranAttachT('axAttachImgStopped', 'تم إيقاف إنشاء الصورة.', 'Image generation stopped.')) : omranAttachT('axAttachImgFailedRetry', 'تعذّر توليد الصورة الآن — جرّب مرّة ثانية.', 'Image generation failed — please try again.');
  }
  renderAll(); saveState();
  try{ thinkingDiv && thinkingDiv.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:3552'); /* guard-ok — cleanup, intentional */ }
}

/* v-image-modes (أمر عمران «خام خام، لا تخليني أخسر كلمة»): وضعا «نانو/GPT خام» للمالك —
   يمرّ نصّ المستخدم حرفيًّا بلا __parseImageTextSpec ولا كاشف شِعر/دعاء ولا هندسة، ويعمل
   مع صورة مرفقة (تعديل) أو بدونها (توليد). الخادم يُجبَر على الخام والمحرّك المفروض. */
async function omModeRawImage(cur, rawText, thinkingDiv, forceEngine, imgAtts){
  const __m = { role: 'assistant', content: '🎨 ' + omranAttachT('axAttachDrawingImage', 'أرسم لك الصورة…', 'Generating your image…'), _loading: true };
  const __put = __omranImgWait(cur, __m, thinkingDiv); /* v-img-dots-plus: مربّع النقاط بدل سطر النصّ */
  /* v-gpt-multi-merge: يقبل صورة وحدة (توافقًا قديمًا) أو مصفوفة صور — دمج عدّة صور بالوضع الخام
     صار ممكنًا فعليًّا (نانو وGPT كلاهما يقبلان مراجع متعدّدة الآن)، لا صورة واحدة فقط كما كان. */
  const __atts = Array.isArray(imgAtts) ? imgAtts.filter(a => a && a.dataUrl) : (imgAtts && imgAtts.dataUrl ? [imgAtts] : []);
  let __editB64 = '', __editMime = '', __extraImgs;
  try{
    if(__atts.length && String(__atts[__atts.length - 1].dataUrl).slice(0, 5) === 'data:'){
      const __main = __atts[__atts.length - 1];
      const __du = String(__main.dataUrl);
      __editMime = (__du.slice(5).split(';')[0]) || 'image/png';
      __editB64 = __du.split(',')[1] || '';
      if(__atts.length > 1){
        __extraImgs = [];
        for(const __xa of __atts.slice(0, -1)){
          const __xs = await omranShrinkForEdit((__xa.dataUrl || '').split(',')[1] || '', __xa.mime || 'image/png', 1280);
          __extraImgs.push({ data: __xs.b64, mime: __xs.mime });
        }
      }
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:3579'); /* بلا صورة = توليد جديد خام */ }
  try{
    const __body = { prompt: String(rawText || '').slice(0, 4000), rawMode: true, forceEngine: forceEngine, token: authGet('aiapp_auth_token'), guestId: window.getGuestId() };
    if(__editB64){ __body.editImageBase64 = __editB64; __body.editMimeType = __editMime; __body.userText = String(rawText || '').slice(0, 1200); }
    if(__extraImgs){ __body.extraImages = __extraImgs; }
    const __r = await fetch('/api/maha-image', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      signal: (thinkingDiv && thinkingDiv.__signal) || (genAbortController ? genAbortController.signal : undefined),
      body: JSON.stringify(__body)
    });
    const __d = await __r.json().catch(() => ({}));
    __put(); __m._loading = false;
    if(__r.ok && __d && __d.imageBase64){
      let __mime = __d.mimeType || 'image/png', __b64 = __d.imageBase64;
      __m.content = '';
      let __genUrl = 'data:' + __mime + ';base64,' + __b64;
      try{ __genUrl = await omranSharpenImage(__genUrl); }catch(e){ __swallow(e, 'img:sharpen-raw'); }
      __m.attachments = [{ isImage: true, mime: (__genUrl.slice(5).split(';')[0] || __mime), dataUrl: __genUrl, name: 'image.png' }];
      if(typeof __d.caption === 'string' && __d.caption.trim()){ cur.messages.push({ role: 'assistant', content: __d.caption.trim() }); }
      try{ cur.lastEditedImage = { b64: __b64, mime: __mime }; cur.lastMsgWasImageEdit = true; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:3598'); /* guard-ok */ }
      try{ window.__omranLastImageReq = { kind: __editB64 ? 'edit' : 'gen', promptText: rawText }; }catch(e){ __swallow(e, 'img:save-req-raw'); }
    } else {
      /* v-image-modes: في الوضع الخام (للمالك) نُظهر سبب فشل المحرّك الحقيقيّ (openai/gemini)
         من __diag ليعرف المالك لماذا لم يخرج خامًا بدل رسالة عامّة. */
      var __why = (__d && __d.__diag && (__d.__diag.openai || __d.__diag.gErr || __d.__diag.free)) ? (' [' + (__d.__diag.openai || __d.__diag.gErr || __d.__diag.free) + ']') : '';
      __m.content = ((__d && __d.error === 'unavailable') ? '⚠️ ' + t('svcPaused') : (omranAttachT('axAttachImgFailedNow', 'تعذّر توليد الصورة الآن', 'Image generation failed') + ' — ') + ((__d && __d.error) || ('HTTP ' + __r.status))) + __why; // v-credit-out
    }
  }catch(e){
    __put(); __m._loading = false;
    __m.content = (e && e.name === 'AbortError') ? omranAttachT('axAttachImgStopped', 'تم إيقاف إنشاء الصورة.', 'Image generation stopped.') : omranAttachT('axAttachImgFailedRetry', 'تعذّر توليد الصورة الآن — جرّب مرّة ثانية.', 'Image generation failed — please try again.');
  }
  renderAll(); saveState();
  try{ thinkingDiv && thinkingDiv.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:3611'); /* guard-ok */ }
}

// v560: تحرير رسالة قديمة يعيد المحادثة من تلك النقطة، وإعادة التوليد تعيد
// إرسال آخر سؤال بلا فقاعة مستخدم مكررة. لا نلمس واجهة الجوال في هذه المرحلة.
function setChatEditNotice(on){
  const notice = $('#chatEditNotice');
  if(!notice) return;
  notice.hidden = !on;
  const cancel = notice.querySelector('button');
  if(cancel) cancel.onclick = () => window.chatCancelEditMessage();
}
/* v-chat-edit-cancel (تدقيق ١٨–١٩ أكتوبر): «إلغاء» كان يغلق الإشعار ويترك نصّ الرسالة في الصندوق فيرسله Enter نسخةً مكرّرة، والبدء
   كتب فوق مسوّدة المستخدم بلا حفظها. الآن البدء يحفظ المسوّدة (مرّة واحدة وإن عُدّلت رسالة ثانية) والإلغاء يعيدها. */
window.chatCancelEditMessage = function(){
  const req = window.__chatEditRequest;
  window.__chatEditRequest = null;
  setChatEditNotice(false);
  const prompt = $('#prompt');
  if(req && prompt){
    prompt.value = req.draft || '';
    try{ window.__promptAutoGrow && window.__promptAutoGrow(); }catch(e){ __swallow(e, 'ui:chat-edit-cancel-grow'); }
    try{ window.__updateSendReady && window.__updateSendReady(); }catch(e){ __swallow(e, 'ui:chat-edit-cancel-ready'); }
  }
};
window.chatStartEditMessage = function(index){
  if(document.documentElement.classList.contains('mobile-ui') || genAbortController) return false;
  const cur = getCurrent();
  const msg = cur && cur.messages && cur.messages[index];
  if(!cur || !msg || msg.role !== 'user') return false;
  const prompt = $('#prompt');
  const prev = window.__chatEditRequest;
  window.__chatEditRequest = { projectId: cur.id, index: index, draft: (prev && prev.projectId === cur.id && typeof prev.draft === 'string') ? prev.draft : String(prompt.value || '') };
  /* v-chat-edit-cancel: الإشعار يكبّر الصندوق فيقصر القائمة وينقصّ شريط أيقونات آخر ردّ تحته — من كان في الأسفل يبقى فيه */
  const near = typeof chatIsNearBottom === 'function' ? chatIsNearBottom() : false;
  prompt.value = String(msg.content || '');
  setChatEditNotice(true);
  try{ window.__promptAutoGrow && window.__promptAutoGrow(); }catch(e){ __swallow(e, 'ui:chat-edit-grow'); }
  try{ window.__updateSendReady && window.__updateSendReady(); }catch(e){ __swallow(e, 'ui:chat-edit-ready'); }
  requestAnimationFrame(function(){ try{ if(near) messagesEl.scrollTop = messagesEl.scrollHeight; syncChatJumpButton(); }catch(e){ __swallow(e, 'ui:chat-edit-anchor'); } });
  prompt.focus();
  prompt.setSelectionRange(prompt.value.length, prompt.value.length);
  return true;
};
window.chatRegenerateMessage = function(index){
  if(document.documentElement.classList.contains('mobile-ui') || genAbortController) return;
  const cur = getCurrent();
  if(!cur || !Array.isArray(cur.messages)) return;
  let userIndex = Math.min(Number(index) || 0, cur.messages.length - 1);
  while(userIndex >= 0 && cur.messages[userIndex].role !== 'user') userIndex--;
  if(userIndex < 0 || !window.chatStartEditMessage(userIndex)) return;
  sendPrompt();
};

/* 🔄 v-another-version (طلب المالك: «صورة ورا صورة لين ما أقتنع … نتيجة مو
   لعبة»): زر «نسخة ثانية» يعيد تنفيذ آخر طلب صورة (توليد أو تعديل) كما هو
   فيعطي تنويعة جديدة بضغطة واحدة بلا إعادة كتابة، بلا حدّ لعدد المحاولات،
   ويعمل على الجوّال (بخلاف «إعادة توليد الرد» المقيّدة بسطح المكتب). */
window.__omranLastImageReq = null;
window.omranAnotherVersion = async function(){
  if(typeof genAbortController !== 'undefined' && genAbortController) return; // طلب جارٍ
  const req = window.__omranLastImageReq;
  const cur = getCurrent();
  if(!req || !cur || !Array.isArray(cur.messages)) return;
  const __sb = document.getElementById('btnSend'); if(__sb) __sb.disabled = true;
  const __avCtl = new AbortController();
  const __avRun = __omranRunStart(cur.id, __avCtl); /* v-parallel-chats: طلب هذه المحادثة وحدها */
  try{
    if(req.kind === 'gen' && req.promptText){
      await omModeGenerateImage(cur, req.promptText, null);
      return;
    }
    const __m = { role:'assistant', content: '🎨 ' + omranAttachT('axAttachAnotherVersion', 'أرسم لك نسخة ثانية…', 'Creating another version…'), _loading:true };
    cur.messages.push(__m); renderAll();
    const __res = await fetch(req.url || '/api/maha-image', {
      method:'POST', headers:{ 'Content-Type':'application/json' },
      signal: __avCtl.signal,
      body: JSON.stringify(Object.assign({}, req.body, { token: authGet('aiapp_auth_token'), guestId: window.getGuestId() }))
    });
    const __data = await __res.json().catch(() => ({}));
    __m._loading = false;
    if(__res.ok && __data.imageBase64){
      const __outMime = __data.mimeType || 'image/png';
      __m.content = (typeof __data.caption === 'string' ? __data.caption : '');
      __m.attachments = [{ name:'edited.png', isImage:true, mime:__outMime, dataUrl:'data:' + __outMime + ';base64,' + __data.imageBase64 }];
      cur.lastEditedImage = { b64: __data.imageBase64, mime: __outMime };
      cur.lastMsgWasImageEdit = true;
      /* v-img-engine-tag-owner (باب مقفل: لا اسم مزوّد لأيّ مستخدم — كان يظهر للكلّ بلا حارس): المحرّك الحقيقيّ للمالك وحده. */
      try{ if(window.__chatStatus && String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran') window.__chatStatus.note('🎨', String(__data.engine || '?')); }catch(e){ __swallow(e, 'ui:img-engine-again'); }
    } else {
      /* v-img-diag-owner: نفس منطق التوليد والتعديل العاديّين */
      var __whyA = (String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran' && __data && __data.__diag)
        ? (' [' + (__data.__diag.gErr || __data.__diag.openai || __data.__diag.nano || __data.__diag.free || __data.__diag.tried || '?') + ']') : '';
      __m.content = (imgErrFriendly(__data && __data.error, lang === 'ar', __data) || ('⚠️ ' + omranAttachT('axAttachAnotherFailed', 'تعذّر توليد نسخة ثانية — جرّب مرّة أخرى.', 'Could not create another version — try again.'))) + __whyA;
    }
    renderAll(); saveState();
  }catch(e){
    if(!(e && e.name === 'AbortError')) __swallow(e, 'img:another-run');
    try{ renderAll(); saveState(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3709'); /* guard-ok */ }
  }finally{
    __omranRunEnd(__avRun);
  }
};

// v-social-alive: deterministicSocialReply حُذفت — التحية للنموذج دائمًا.

function latestOriginalUserImage(cur){
  try{
    const messages = (cur && cur.messages) || [];
    for(let i = messages.length - 1; i >= 0; i--){
      const msg = messages[i];
      if(!msg || msg.role !== 'user' || !Array.isArray(msg.attachments)) continue;
      for(let j = msg.attachments.length - 1; j >= 0; j--){
        const image = msg.attachments[j];
        if(image && image.isImage && image.dataUrl && !image._fromMemory) return image;
      }
    }
  }catch(e){ __swallow(e, 'img:original-source'); }
  return null;
}
function cumulativeImageEditPrompt(cur, currentText, reset){
  const edits = reset ? [] : (Array.isArray(cur.imageEditInstructions) ? cur.imageEditInstructions.slice() : []);
  const clean = String(currentText || '').trim();
  if(clean && edits[edits.length - 1] !== clean) edits.push(clean);
  const prompt = edits.length <= 1 ? clean : ('طبّق جميع التعديلات التالية مجتمعة على الصورة الأصلية:\n' + edits.map((item, i) => (i + 1) + '. ' + item).join('\n') + '\nلا تغيّر أي شيء آخر.');
  return { prompt, edits };
}

// ⏱️ v586 — حارس الطلب المعلّق. المتصفّح لا يفرض مهلة على fetch وسقف
// الخادم ٣٠٠ ثانية؛ فلو تعثّر المزوّد أو جُمّدت الصفحة (قفل شاشة / تبديل
// تطبيق على الجوّال) بقي الوعد معلّقًا للأبد ⇒ كتلة finally لا تُنفّذ ⇒ زرّ
// الإرسال دوّار والنتيجة لا تصل. الحارس يقطع ويُعيد الزرّ ويقول لماذا.
var __OMRAN_WD_HARD_MS  = 300000;  // سقف صلب = سقف الخادم نفسه
var __OMRAN_WD_STALE_MS = 120000;   // طلب أقدم من ذلك حين تعود الصفحة = مشبوه
var __OMRAN_WD_GRACE_MS = 60000;   // مهلة سماح بعد العودة قبل القطع — مرشّحان على برو قد يستغرقان ٩٠ ثانية

// إعادة زرّ الإرسال إلى هيئته الطبيعيّة (نفس أيقونة finally).
function __omranRestoreSendBtn(){
  try{
    var __b = document.getElementById('btnSend');
    if(!__b) return;
    __b.disabled = false;
    __b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>' /* v-send-plane: سهم الإرسال طائرة ورقية كما في صورة المالك */;
    try{ document.getElementById('btnStop').classList.remove('live'); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3754'); /* guard-ok — cleanup, intentional */ }
  }catch(e){ try{ __swallow(e, 'misc:wd-restore'); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3755'); /* guard-ok — cleanup, intentional */ } }
}
/* v-parallel-chats (طلب المالك ١٠ أكتوبر: «إذا أفتح محادثة جديدة حتى لو أفتح ١٠ يكون الشغل يمشي، مش أنتظر
   المحادثة الأولى»): كان الإرسال كلّه يمرّ بمتحكّم واحد genAbortController، فأيّ طلب جارٍ في محادثة يقفل
   الإرسال في كلّ المحادثات. الآن لكلّ محادثة طلبها في __omranRuns[معرّفها]: متحكّمه، وحارسه (v586 لكلّ طلب)،
   وفقاعة انتظاره. genAbortController صار مرآةً لطلب المحادثة المعروضة وحدها: زرّ الإرسال الدوّار والإيقاف
   و«طلب جارٍ» تخصّ المحادثة التي أمامك، والبقيّة تكمل في الخلفيّة وتكتب ردّها في محادثتها. */
var __omranRuns = {};
/* v-lock-chatvid (cli-chat-attach-2): «إرسال جارٍ» لكلّ محادثة — يرفعه sendPrompt قبل أوّل انتظار، ويفكّه بدء الدور (قفله يأخذ مكانه)
   أو رجوع sendPrompt. قيمته وقت الرفع. */
var __omranSendPending = {};
var __omranRunViewPid = null, __omranRunViewLive = false;
function __omranRunStart(pid, ctl){
  var r = { pid: String(pid), ctl: ctl, t0: Date.now(), wd: null, wake: null, timedOut: false, thinking: null };
  __omranRuns[r.pid] = r;
  delete __omranSendPending[r.pid];
  window.__omranTimedOut = false;
  r.wd = setTimeout(function(){ __omranAbortRun(r); }, __OMRAN_WD_HARD_MS);
  __omranSyncRunView();
  return r;
}
function __omranRunEnd(r){
  if(!r) return;
  try{ clearTimeout(r.wd); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3774'); /* guard-ok — cleanup, intentional */ }
  try{ clearTimeout(r.wake); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3775'); /* guard-ok — cleanup, intentional */ }
  if(__omranRuns[r.pid] === r) delete __omranRuns[r.pid];
  __omranSyncRunView();
}
function __omranAbortRun(r){
  try{
    /* v-lock-chatvid (cli-chat-attach-1): دور يستطلع فيديو مدفوعًا قبله المزوّد (longJob) لا يقطعه الحارسان — استطلاعه محدود بمهلته
       ومهلة كلّ نداء (omranChatVidPoll)، وقطعه كان يُضيع الفيديو المخصوم بصمت. زرّ الإيقاف لا يمرّ من هنا فيوقفه كما كان. */
    if(!r || __omranRuns[r.pid] !== r || r.longJob) return;
    r.timedOut = true;
    window.__omranTimedOut = true;
    r.ctl.abort();
    // ضمان أخير: لو لم تُنفّذ كتلة finally لأي سبب، يُفكّ قفل هذه المحادثة قسرًا.
    setTimeout(function(){ if(__omranRuns[r.pid] === r) __omranRunEnd(r); }, 6000);
  }catch(e){ try{ __swallow(e, 'misc:wd-abort'); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3787'); /* guard-ok — cleanup, intentional */ } }
}
/* يربط الواجهة بطلب المحادثة المعروضة: المرآة، وزرّا الإرسال والإيقاف، وعلامة «يعمل» في القائمة، وإعادة
   فقاعة الانتظار حين يرجع المستخدم إلى محادثة ما زالت تعمل (تُعاد عند الانتقال فقط، لا بعد كلّ رسم، كي لا
   تتكرّر فوق الردّ النهائيّ). يُنادى بعد كلّ رسم للرسائل وعند بدء كلّ طلب وانتهائه. */
function __omranSyncRunView(){
  try{
    var pid = (typeof state !== 'undefined' && state && state.currentId) ? String(state.currentId) : '';
    var r = pid ? __omranRuns[pid] : null;
    genAbortController = r ? r.ctl : null;
    var b = document.getElementById('btnSend');
    var stop = document.getElementById('btnStop');
    if(r){
      if(b && !b.disabled){ b.disabled = true; b.innerHTML = '<span class="spinner"></span>'; }
      if(stop) stop.classList.add('live');
      __omranRunViewLive = true;
      /* v-img-dots-plus: وانتظار صورة «+» حيّ (__omImgWait) يُعاد بعد كلّ رسم للمحادثة نفسها أيضًا — النتيجة لم تُوضع بعد فلا تكرار فوقها */
      if((pid !== __omranRunViewPid || (r.thinking && r.thinking.__omImgWait)) && r.thinking && !r.thinking.isConnected && !r.thinking.__gone
        && typeof messagesEl !== 'undefined' && messagesEl) messagesEl.appendChild(r.thinking);
    } else if(__omranRunViewLive){
      __omranRunViewLive = false;
      __omranRestoreSendBtn();
    }
    __omranRunViewPid = pid;
    document.querySelectorAll('.hist-item[data-pid]').forEach(function(el){
      el.classList.toggle('omRunning', !!__omranRuns[el.dataset.pid]);
    });
  }catch(e){ try{ __swallow(e, 'chat:run-view'); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3814'); /* guard-ok — cleanup, intentional */ } }
}
/* الرسم العامّ كما هو في لحظة النداء — دالّة الإرسال تظلّلهما باسميهما فلا يرسم طلبٌ في الخلفيّة محادثةً غير محادثته */
function __omranRenderAllNow(){ return renderAll.apply(null, arguments); }
function __omranRenderMessagesNow(){ return renderMessages.apply(null, arguments); }
try{
  if(typeof renderMessages === 'function' && !renderMessages.__runView){
    const __rmRunOrig = renderMessages;
    renderMessages = function(){ const out = __rmRunOrig.apply(this, arguments); __omranSyncRunView(); return out; };
    renderMessages.__runView = true;
  }
}catch(e){ __swallow(e, 'chat:run-view-wrap'); }
// عودة الصفحة من الخلفيّة: كلّ طلب قديم لم يعد يُمنح إلّا مهلة سماح ثمّ يُقطع؛
// ولو بقي الزرّ معطّلًا بلا طلب جارٍ للمحادثة المعروضة يُفكّ قفله فورًا بلا انتظار ضغطة.
try{
  document.addEventListener('visibilitychange', function(){
    if(document.visibilityState !== 'visible') return;
    Object.keys(__omranRuns).forEach(function(k){
      var r = __omranRuns[k];
      if(!r || (Date.now() - r.t0) < __OMRAN_WD_STALE_MS) return;
      try{ clearTimeout(r.wake); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3834'); /* guard-ok — cleanup, intentional */ }
      /* v-stall-resume: طلب قديم عند الرجوع يُقطع بعد مهلة السماح إلّا إن كان بثّه حيًّا — بايت خلال المهلة (يعلّمه app-18 على إشارة
         الطلب) = يُعاد الفحص بعد مهلة أخرى. كان يقطع ردًّا يتدفّق لأنّ المالك خرج من التطبيق دقيقتين أثناء مهمّة طويلة. */
      r.wake = setTimeout(function __omWake(){
        var __lb = r.ctl && r.ctl.signal && r.ctl.signal.__omLastByte;
        if(__lb && (Date.now() - __lb) < __OMRAN_WD_GRACE_MS && __omranRuns[r.pid] === r){ r.wake = setTimeout(__omWake, __OMRAN_WD_GRACE_MS); return; }
        __omranAbortRun(r);
      }, __OMRAN_WD_GRACE_MS);
    });
    var __live = (typeof genAbortController !== 'undefined' && genAbortController);
    if(!__live){
      try{
        var __b = document.getElementById('btnSend');
        if(__b && __b.disabled && typeof __omranRestoreSendBtn === 'function') __omranRestoreSendBtn();
      }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3848'); /* guard-ok — cleanup, intentional */ }
    }
  });
}catch(e){ try{ __swallow(e, 'misc:wd-vis'); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3851'); /* guard-ok — cleanup, intentional */ } }

/* v-send-unlock (شكوى المالك ٤ سبتمبر «زر الإرسال بعد المحادثة ما يشتغل»): الزرّ المعطّل لا يستقبل
   نقرًا أصلًا، فحارس v583 داخل sendPrompt لا يعمل باللمس. نلتقط اللمسة على الصندوق كلّه:
   زرّ معطّل بلا طلب جارٍ = قفل يتيم → يُفكّ فورًا فتعمل اللمسة نفسها. */
try{
  ['touchstart','pointerdown'].forEach(function(evName){
    document.addEventListener(evName, function(e){
      try{
        var box = document.getElementById('composerBox');
        if(!box || !e.target || !box.contains(e.target)) return;
        var __b = document.getElementById('btnSend');
        if(!__b || !__b.disabled) return;
        if(typeof genAbortController !== 'undefined' && genAbortController) return;
        if(typeof __omranRestoreSendBtn === 'function') __omranRestoreSendBtn();
      }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3866'); /* guard-ok — cleanup, intentional */ }
    }, { capture: true, passive: true });
  });
}catch(e){ try{ __swallow(e, 'misc:send-unlock'); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:3869'); /* guard-ok — cleanup, intentional */ } }

/* v-send-guard (بلاغ المالك المتكرّر «الرسالة الطويلة/القصّة ما ترد بلا أي أثر»):
   غلاف يلتقط أي استثناء يسقط سطرَ الإرسال بصمت (قبل أو بعد try الداخلي) ويعرضه
   في المحادثة بدل «لا شيء إطلاقًا»، ويكشف السبب الحقيقي في جهاز المستخدم. */
async function sendPrompt(){
  /* v-lock-chatvid (cli-chat-attach-2): قفل v301 (الزرّ المعطّل وgenAbortController) لا يُضبط إلّا بعد انتظار المصنّف (حتّى ٢٫٥ ث)
     والنصّ باقٍ في الصندوق، فنقرة ثانية أو Enter تبدأ دورًا ثانيًا بالنصّ نفسه = صورتان وخصمان. العلَم يُرفع هنا قبل أيّ انتظار، ويُفكّ
     ببدء الدور أو بالرجوع؛ وأقدم من دقيقة = انتظار معلّق لا يقفل المحادثة إلى الأبد. */
  const __spk = String((typeof state !== 'undefined' && state && state.currentId) || ''), __spt = Date.now();
  if(__omranSendPending[__spk] && __spt - __omranSendPending[__spk] < 60000) return;
  __omranSendPending[__spk] = __spt;
  /* v-late-2: Enter أو مها أو أيّ نداء قبل اكتمال app.late.js (الضغطات يمسكها app-98-late، لا المفاتيح) ينتظر الجاهزيّة —
     وإلّا فاتته أدوات مؤجّلة يسألها الإرسال (الفيديو، آخر ملفّ Excel/PowerPoint). القفل فوقه يمنع دورًا ثانيًا أثناء الانتظار،
     والسقف ١٥ ث كسقف المحمِّل نفسه. */
  if(window.__omLateReady === false){ await new Promise((r) => { window.addEventListener('om:late-ready', r, { once: true }); setTimeout(r, 15000); }); }
  /* v-proj-vault: آخر صورة معدّلة ومصدرها وطبقة النصّ قد تكون في المخزن (مشروع عاد إليه المستخدم أو إقلاع) — تُستعاد قبل أن يقرأها الإرسال */
  try{ const __cb = getCurrent(); const __bp = (__cb && window.__vaultProjBlobs) ? window.__vaultProjBlobs(__cb) : null; if(__bp) await __bp; }catch(e){ __swallow(e, 'vault:blobs-send'); }
  try{ if(typeof omranFunnelMark === 'function' && String(($('#prompt') || {}).value || '').trim()) omranFunnelMark('msg'); }catch(e){ __swallow(e, 'funnel:msg'); } /* v-funnel: أوّل رسالة يكتبها زائر جديد — عدّاد مجهول، لا نصّ الرسالة */ try{ const __sr = await __sendPromptCore.apply(this, arguments); try{ if(typeof window.omranSongAfter === 'function') window.omranSongAfter(__spk); }catch(e){ __swallow(e, 'song:after'); } /* v-song-net */ return __sr; }
  catch(e){
    try{
      var __c = (typeof getCurrent === 'function') ? getCurrent() : null;
      var __m = '⚠️ ' + (typeof __friendlyErr === 'function' ? __friendlyErr(e) : ((e && e.message) || e))
        + '\n(تشخيص: ' + String((e && (e.name + ': ' + e.message)) || e).slice(0, 160) + ')';
      if(__c && Array.isArray(__c.messages)){ __c.messages.push({ role:'assistant', content: __m }); try{ renderAll(); saveState(); }catch(_1){ typeof __swallow === 'function' && __swallow(_1, 'app-09-attach:3883'); /* guard-ok — مسار الخطأ القاتل: الرسم أفضل جهد، والخطأ الأصليّ يُطبع بـconsole.error أدناه */ } }
      else { try{ alert(__m); }catch(_2){ typeof __swallow === 'function' && __swallow(_2, 'app-09-attach:3884'); /* guard-ok — مسار الخطأ القاتل: التنبيه أفضل جهد */ } }
    }catch(_3){ typeof __swallow === 'function' && __swallow(_3, 'app-09-attach:3885'); /* guard-ok — مسار الخطأ القاتل: عرضه أفضل جهد، والخطأ يُطبع أدناه */ }
    try{ var __sb=$('#btnSend'); if(__sb){ __sb.disabled=false; } }catch(_4){ typeof __swallow === 'function' && __swallow(_4, 'app-09-attach:3886'); /* guard-ok — فكّ زرّ الإرسال أفضل جهد */ }
    console.error('[sendPrompt] fatal', e);
  }
  finally{ if(__omranSendPending[__spk] === __spt) delete __omranSendPending[__spk]; } // v-lock-chatvid: علَم هذا الإرسال وحده (لا علَم إرسال أحدث بعد انتظار معلّق)
}
/* v-memory-one-hop (لقطتا المالك ١٨ سبتمبر: كلّ ردّ يبدأ بـ«الصورة المرفقة هي نفس صورة طاولة
   التلفزيون السابقة» وهو غيّر الموضوع بلا أيّ مرفق): هل الدور السابق مباشرةً حمل صورة حقيقيّة؟
   (المستخدم أرفق صورة، أو المساعد أخرج صورة). صورة الذاكرة memory.png لا تُحفظ في الرسائل فلا تُعدّ،
   فتنقطع السلسلة بعد قفزة واحدة بدل أن تلاحق كلّ رسالة قصيرة إلى الأبد. */
/* v-owner-solo-all (المالك: «كل واحد بروحه»): «رجّعها/زي أول» للمالك تراجعٌ محلّيّ مجّانيّ عن الصورة فقط حين يكون الدور السابق صورة
   (مرفقة، أو رسمة مزوّده برمز __IMG_N__ في ردّه)؛ وإلّا («رجّع الكود زي أول»، «revert the last commit») يصل مزوّده. */
/* v-owner-solo-all: مكان من واجهة التطبيق في نصّ المالك — اسمٌ لا فعل («حط الردّ في PDF» تصدير، لا تعديل على تطبيقه). */
function omranOwnerAppNoun(text){
  try{ return /(?:الصفح[ةه]\s+الرئيسي[ةه]|التطبيق|الواجه[ةه]|الإعدادات|الاعدادات|القائم[ةه]|الشريط|الهيدر|الفوتر|الزر|زرّ|(?:^|\s)زر(?=\s)|قسم)/i.test(String(text || '')); }
  catch(e){ __swallow(e, 'ui:owner-app-noun'); return false; }
}
/* v-turn-close: الإيقاف أو الحارس الصلب يحفظ نصّ العرض (liveStripCode يقصّ من أوّل سياج كود)، فيضيع سطر الخادم «⏸️ … اكتب «كمل»» إن جاء
   بعد كود — ومنه وحده يعرف دور «كمل» أنّه إكمال وعلى أيّ طلب سحب. السطر وما تحته يُعاد تحت المحفوظ كما وصل. */
function omranKeepStopLine(shown, raw){
  const s = String(shown || '').trim(), r = String(raw || ''), i = r.lastIndexOf('⏸️');
  if(i === -1) return s;
  const tail = r.slice(i).trim();
  return s.indexOf(tail) !== -1 ? s : (s + '\n\n' + tail).trim();
}
/* v-undo-anydevice (تدقيق ١٨–١٩ أكتوبر: «رجعها زي أول» من جهاز ثانٍ ذهبت للمحادثة و«انتهت الرسائل المجانية»): lastEditedImage حالة
   محلّيّة لا تُزامَن، فشرط فرع التراجع كان كاذبًا في الجهاز الثاني. يكفي أنّ في المحادثة صورة مولَّدة (رسالة مساعد بصورة، أصلها أو
   مصغّرتها أو معرّف مخزنها) — والسلسلة نفسها يبنيها الفرع، وما تعذّر منها جوابه imgUndoNone المحلّيّ لا المحادثة. */
function omranUndoHasImages(c){
  if(!c) return false;
  if(c.lastEditedImage && c.lastEditedImage.b64) return true;
  return (Array.isArray(c.messages) ? c.messages : []).some(function(m){
    return !!(m && m.role === 'assistant' && Array.isArray(m.attachments) && m.attachments.some(function(a){
      return !!(a && a.isImage && (String(a.dataUrl || '').slice(0, 11) === 'data:image/' || (a.vaultId && !a.purged)));
    }));
  });
}
function omranOwnerUndoIsImage(messages){
  try{
    if(omranPrevTurnHadImage(messages)) return true;
    const list = Array.isArray(messages) ? messages : [];
    for(let i = list.length - 1; i >= 0; i--){ const m = list[i]; if(m && m.role === 'assistant') return /__IMG_\d+__/.test(String(m.content || '')); }
    return false;
  }catch(e){ __swallow(e, 'ui:owner-undo'); return false; }
}
/* v-two-images (المالك ١٤ ديسمبر «شوفلي المشكله»): هل في آخر n رسائل صورة (مرفق حقيقيّ أو رسمة بالرمز __IMG_n__ أو رابط /i/)؟
   شرط إرفاق الصورة السابقة مع صورة جديدة — صورة قديمة بعيدة لا تُعاد. */
function omranRecentImageTurn(messages, n){
  try{
    const list = Array.isArray(messages) ? messages.slice(-(n || 6)) : [];
    return list.some((m) => !!m && ((Array.isArray(m.attachments) && m.attachments.some(a => a && a.isImage && !a._fromMemory))
      || (m.role === 'assistant' && /__IMG_\d+__|\(\s*\/i\/[\w-]+\.(?:jpe?g|png|webp)\s*\)/i.test(String(m.content || '')))));
  }catch(e){ __swallow(e, 'ui:recent-image'); return false; }
}
const OMRAN_PREV_IMG_NOTE = '[ملاحظة للنموذج: مع هذه الرسالة صورتان — الأولى previous.png هي آخر صورة سابقة في المحادثة أرفقها التطبيق، والأخيرة هي ما أرفقه المستخدم الآن. إن طلب (الآن أو في رسالة سابقة) وضع المرفقة داخل السابقة — باركود أو شعار أو ختم أو توقيع — فاستدعِ edit_image مرّة واحدة بـbase: "previous" وpaste {x, y, w} (مركز اللصق وعرضه نسبًا من السابقة، مقيسة ممّا تراه فيها)، وضع في instruction ما يتغيّر غير ذلك ومعه إزالة ما سيغطّيه اللصق، أو اتركها فارغة للّصق وحده. لا تطلب إرسال الصورة مرّة أخرى. وإن لم تكن الرسالة عن السابقة فتجاهلها ولا تذكرها.]';
/* v-two-images: صورة جديدة وحيدة بعد صورة حديثة في المحادثة (ملصق ثمّ باركوده) — كانت الجديدة تكتب فوق lastEditedImage، والخادم يُسقط
   صور الأدوار السابقة (v-image-stale)، فلا يرى النموذج إلّا واحدة ويطلب الأخرى في كلّ دور. تُلتقط السابقة قبل الكتابة فوقها، وتُرسل
   مع الجديدة في دور المحادثة وحده (omranPrevFirst) — لا مسارات التعديل المحلّيّة، فتلك تعدّ الصور للدمج. */
function omranPrevImageForChat(cur, imageAttachments){
  try{
    const fresh = (imageAttachments || []).filter(a => a && a.dataUrl && !a._fromMemory);
    const pb = cur && cur.lastEditedImage && cur.lastEditedImage.b64;
    if(fresh.length !== 1 || !pb || String(fresh[0].dataUrl).split(',')[1] === pb || !omranRecentImageTurn(cur.messages, 6)) return null;
    const mime = cur.lastEditedImage.mime || 'image/png';
    return { dataUrl: 'data:' + mime + ';base64,' + pb, mime: mime, name: 'previous.png', fromMemory: true, previous: true };
  }catch(e){ __swallow(e, 'upload:prev-image'); return null; }
}
/* صور الدور الأخير: السابقة أوّلًا والمرفقة تبقى الأخيرة (مرجع الأدوات)؛ الميزانيّة بعدها تُسقط صورة الذاكرة أوّلًا، والملاحظة في omranApplyChatImgBudget. */
function omranPrevFirst(imgs, prev){ if(prev && Array.isArray(imgs) && imgs.length === 1) imgs.unshift(prev); return imgs; }
function omranPrevTurnHadImage(messages){
  try{
    const list = Array.isArray(messages) ? messages : [];
    const hasImg = (m) => !!(m && Array.isArray(m.attachments) && m.attachments.some(a => a && a.isImage && !a._fromMemory));
    let lastA = null, lastU = null;
    for(let i = list.length - 1; i >= 0; i--){
      const m = list[i]; if(!m) continue;
      if(m.role === 'assistant' && !lastA){ lastA = m; if(lastU) break; }
      else if(m.role === 'user' && !lastU){ lastU = m; if(lastA) break; }
    }
    return hasImg(lastA) || hasImg(lastU);
  }catch(e){ return false; }
}
/* v-media-gate (بلاغ المالك ١٩ سبتمبر): كلمات الوسائط التي تستدعي البوّابة، وكلمات «الكلام عن» الوسائط
   (كيف/طريقة/أفضل برنامج/يوتيوب/سكربت/سؤال…) التي تعني: لا إنشاء. حدود الكلمة العربيّة يدويّة لأنّ \b لا يفهمها.
   v-route-formal (تدقيق التوجيه ١٠ أكتوبر): «رسم» العارية كانت تطابق «رسمي/رسمية» فينتظر «اكتب لي إيميل رسمي» و«خطاب رسمي»
   نداء المصنّف (حتّى ٢٫٥ث) قبل أن يُرسل — «رسم» لا تُعدّ إذا تلتها ياء. «رسمة/ارسم/رسمها» كما كانت.
   و«انفوجرافيك» صارت كلمة وسائط: «أبي انفوجرافيك عن…» يسأل المصنّف، فإن قال image ذهبت للبانِي (v-route-design). */
const __MEDIA_WORD_RE = /فيديو|ڤيديو|video|صور|image|picture|photo|بوستر|ملصق|ستيكر|شعار|لوجو|لوقو|لوغو|logo|بطاق|شهاد|دعو[ةه]|إعلان|اعلان|أعلان|للبيع|للإيجار|للايجار|banner|بنر|غلاف|رسم(?!ي)|draw|animation|أنيميشن|انيميشن|كليب|clip|مقطع|فيلم|انفوجرافيك|إنفوجرافيك|انفوغرافيك|infographic/i;
/* v-chat-fast (المالك ١٩ سبتمبر «الردود بطيئة»): المصنّف لا يُنادى إلّا حين تحمل الرسالة ما قد يفتح مسار إنشاء
   فعلًا — فعل طلب/إنشاء، أو كلمة إعلان/بيع (مسار الإعلان يطلقها وحدها)، أو بدء الرسالة باسم الوسيط.
   «أتصور إنّ السوق يرتفع» و«رأيك في فيلم الأمس» لا تنتظر شيئًا.
   v-want-verbs (مسبار التوجيه ١١ أكتوبر): أفعال الرغبة الخليجيّة (ودي/نبي/نبغى/بدي/ابغا) وأدوات الطلب المهذّب (تكفى/يا ليت/لو سمحت)
   ترشّح للمصنّف أيضًا — «ودي صورة…» و«يا ليت ترسم لي…» كانت تمرّ بلا استشارته (فلا فيتو لو كانت كلامًا). وستيكر/لوقو/لوغو كلمات وسائط. */
const __MEDIA_MAKE_RE = /(?:^|[\s،,.!؟?()"'«»:؛-])(?:اعمل|أعمل|اعملي|اصنع|أصنع|صنع|سوّ|سوي|سوّي|سولي|أنشئ|انشئ|ولّد|ولد|أبغى|ابغى|أبغي|ابغي|ابغا|أبغا|أبي|ابي|ابا|أبا|ودي|ودّي|نبي|نبغى|نبغي|بدي|تكفى|تكفين|ياليت|يا\s*ليت|ياريت|يا\s*ريت|لو\s*سمحت|من\s*فضلك|بغيت|أريد|اريد|أبيك|ابيك|حاب|حابب|أحتاج|احتاج|طلع|طلعلي|صنعلي|عطني|أعطني|اعطني|هات|ارسمي|ارسم(?!ي)|أرسم(?!ي)|ارسملي|رسم|صمم|صمّم|صممي|تصميم|اكتب|أكتب|اكتبلي|ممكن|تقدر|تگدر|يمكن|create|make|generate|produce|draw|design|build|render|write|give me|i want|show me|can you)(?=$|[\s،,.!؟?()"'«»:؛-])|إعلان|اعلان|أعلان|للبيع|للإيجار|للايجار|^\s*(?:فيلم|فيديو|ڤيديو|مقطع|كليب|صور[ةه]?|بوستر|شعار|لوجو|بطاقة|شهادة|دعوة|غلاف|video|image|logo|poster)\s/i;
/* v-media-examples (لقطة المالك ١١ أكتوبر: «عطني نماذج… في الأنماط والاستايل والأزياء والفيديوهات» صار فيديو مدفوعًا عشوائيًّا): طلب نماذج/أمثلة = للموديل المختار لا لمسار توليد */
const __MEDIA_TALK_RE = /(?:^|[\s،,.!؟?()\"'«»:؛-])(?:كيف|كيفية|طريقة|طريقه|شرح|اشرح|اشرحلي|علمني|علّمني|أفضل|افضل|أحسن|احسن|برنامج|برامج|تطبيق|تطبيقات|موقع|مواقع|أداة|اداة|أدوات|ادوات|يوتيوب|youtube|تيك\s*توك|تيكتوك|tiktok|انستقرام|انستغرام|instagram|سناب|نصيحة|نصائح|خطة|خطوات|مونتاج|تحرير|مشاهدات|ربح|تسويق|فكرة|أفكار|افكار|عنوان|عناوين|سكربت|سكريبت|سيناريو|كلمات|محتوى|قناة|قناتي|متابعين|جودة|صيغة|تحويل|ضغط|تحميل|تنزيل|رابط|مشاهدة|شاهدت|أشاهد|اشاهد|شفت|رأيت|لماذا|ليش|ليه|هل|متى|وين|فين|مين|ماهو|وش|ايش|أيش|what|how|why|when|which|best|tips|script|caption|title|ideas?|نماذج|النماذج|أمثلة|امثلة|الأمثلة|الامثلة|عينات|عيّنات|العينات|examples?|samples?)(?=$|[\s،,.!؟?()"'«»:؛-])|[؟?]\s*$/i;
/* v-video-write-ask (لقطة مشترك Max ١٦ أكتوبر: «اكتب حياتي و قلب لون ابيض في الفيديو» بعد فيديو في المحادثة ← فيديو مدفوع جديد وصفُه الطلب
   نفسه بعد نافذتَي خصم، ثمّ «⚠️ video_cooldown»): الكتابة أو وضع نصّ/إيموجي/قلب على فيديو قائم ليست إنشاء فيديو، ولا كتابة على الفيديو في
   التطبيق بعد (قرار المالك) — جواب صادق بلا شبكة ولا خصم. «اكتب سكربت/ملخص/وش يقول في الفيديو» كلام عن الفيديو. خارج __sendPromptCore (السقّاطة). */
const __VW_PUT_RE = /(?:^|[\s،,.!؟?()"'«»:؛-])و?(?:[اأتني]كتب(?:ي|ين|لي|يلي|ها|ه)?|اكتبلي|أكتبلي|ت?حطّ?(?:ي|ين|لي|يلي|ها|ه)?|ت?ضيف(?:ي|ين|لي|يلي|ها|ه)?|[أا]ضف|ضع|write|add|put|type)(?=$|[\s،,.!؟?()"'«»:؛-])/i;
const __VW_ON_RE = /(?:^|[\s،,])(?:على|في|فوق|تحت|داخل|وسط)\s*(?:هال|ال)?(?:فيديو|ڤيديو|مقطع|كليب)(?![ء-ي])|(?:^|[\s،,])(?:بال|عال|بهال)(?:فيديو|ڤيديو|مقطع|كليب)(?![ء-ي])|\b(?:on|onto|in|over|into|to)\s+(?:the|this|my|that)\s+(?:video|clip)\b/i;
const __VW_PLACE_RE = /(?:^|[\s،,])(?:على|عليه|فوق|فوقه|تحت|تحته|يمين|يسار|وسط|أعلى|اعلى|أسفل|اسفل|بالأعلى|بالاعلى|بالأسفل|بالاسفل|بلون|باللون|لون|بخط|قلب|إيموجي|ايموجي|اموجي)(?![ء-ي])|\b(?:on|top|bottom|emoji|heart)\b/i;
const __VW_ABOUT_RE = /(?:^|[\s،,])(?:ال)?(?:ملخص|تلخيص|لخص|شرح|اشرح|وصف|اوصف|تفريغ|فرغ|ترجم|ترجمة|ترجمه|كابشن|سكربت|سكريبت|سيناريو|قص[ةه]|قصيد[ةه]|تعليق|تقرير|مقال|وش|شو|ايش|إيش|كيف|ليش|رد|ردّ|ملاحظات|ملاحظاتك|ملاحظة|رأي|رأيك|رايك|كلمات|مكونات|المكونات|خطوات|الخطوات|الموجود|الموجودة|موجود|خاصية|خاصيه|ميزة|ميزه|يقول|تقول|يقولون|الكلام|المكتوب|زر|زرّ|صفح[ةه]|الصفح[ةه]|موقع|الموقع|تطبيق|التطبيق|كود|مشغل|summary|summari[sz]e|transcri\w*|translat\w*|caption|script|describe|what|which|button|page|site|app|player|html|css|feedback|notes|lyrics|ingredients|steps|review|opinion|thoughts|feature)(?=$|[\s،,.!؟?])/i;
const __VW_MAKE_RE = /(?:^|[\s،,])(?:سو[يّ]|سوّي|سولي|اعمل|أعمل|اصنع|أصنع|انشئ|أنشئ|ولد|ولّد|make|create|generate)\S*\s+(?:[^\s،,.!؟?]+\s+){0,2}(?:فيديو|ڤيديو|video)/i;
function omranVideoWriteAsk(text, hasVideo){
  const t = String(text || '');
  return !!t && __VW_PUT_RE.test(t) && !__VW_ABOUT_RE.test(t) && !__VW_MAKE_RE.test(t) && (__VW_ON_RE.test(t) || (!!hasVideo && __VW_PLACE_RE.test(t)));
}
/* v-chat-ad-video (المالك ١٦ نوفمبر: «أحطّ أيّ شي، يعني حذاء، ويطلع تصميم ٥ أو ١٠ ثواني… سوّها مع الصوت وضيف الكتابة والاسم»):
   طلب «دعاية/إعلان» فيديو يذهب للمحادثة نفسها (أداة generate_video بحقول الإعلان: الاسم والسطر والتعليق الصوتيّ)، لا لمسارات الواجهة
   الثابتة (فيديو ٥ ثوانٍ بأمر المستخدم الخام، أو صورة إعلان، أو تعديل الصورة المرفقة). فيديو = كلمة فيديو/مقطع/ريلز أو مدّة بالثواني،
   أو منتج مرفق بلا كلمة صورة/بوستر. إعلان البيع والإيجار (سيّارة، شقّة) يبقى تصميم صورة كما كان (v695)، والسؤال والكتابة كلام. */
const __AD_WORD_RE = /(?:^|[^ء-ي])(?:[وب]?(?:ال)?(?:دعاي[ةه]|دعايات|إعلان|اعلان|أعلان|ترويج|ترويجي[ةه]?))(?![ء-ي])|\b(?:ads?|advert\w*|commercials?|promo)\b/i;
const __AD_VID_RE = /فيديو|ڤيديو|مقطع|كليب|ريلز|\bvideo\b|\bclip\b|\breels?\b|(?:\d+|[٠-٩]+|خمس|عشر)\s*(?:ثواني|ثوان|ثانية|ثانيه|ثانيتين|sec\b|secs\b|seconds?\b)/i;
const __AD_STILL_RE = /صور[ةه]|بوستر|منشور|بنر|بانر|ملصق|poster|banner|\bimage\b|\bpost\b|للبيع|للإيجار|للايجار|مطلوب|عقار|شق[ةه]|فيلا|سيار[ةه]/i;
function omranAdVideoAsk(text, hasImage){
  const t = String(text || '').slice(0, 600).trim();
  if(!t || !__AD_WORD_RE.test(t)) return false;
  if(/^(?:كيف|ليش|وش|شو|ايش|أيش|هل|متى|why|how|what)(?=$|[\s،,])/i.test(t) || /[؟?]\s*$/.test(t)) return false; // سؤال لا طلب
  if(/(?:^|[\s،,])(?:اكتب|أكتب|اكتبلي|اكتبي|ترجم|ترجملي|لخص|لخّص)(?=$|[\s،,:])/.test(t)) return false; // نصّ إعلان مكتوب
  if(__AD_VID_RE.test(t)) return true;
  return !!hasImage && !__AD_STILL_RE.test(t);
}
/* v-chat-ad-video: الفيديو يظهر فور جاهزيّته، والكتابة والصوت تُضاف عليه في المتصفّح (app-11 __omranAdFinish) ثمّ تحلّ النسخة الكاملة
   محلّه. الرابط الأصليّ يبقى rawUrl (رابط blob لا يعيش بعد إعادة التحميل — العرض يرجع إليه). تعذّر الإضافة = سطر صادق في الردّ نفسه. */
function omranAdAttach(att, job, chat){
  if(!att || !job || typeof job.then !== 'function') return;
  att.adPending = true;
  job.then(function(r){
    if(r && r.url){ att.rawUrl = att.url; att.url = r.url; att.name = 'ad-video.mp4'; }
    else att.adFail = true;
  }, function(e){ __swallow(e, 'ui:ad-finish'); att.adFail = true; }).then(function(){
    delete att.adPending;
    try{
      if(att.adFail){
        const m = (chat && Array.isArray(chat.messages)) ? chat.messages.find(x => x && Array.isArray(x.attachments) && x.attachments.indexOf(att) !== -1) : null;
        if(m) m.content = String(m.content || '') + '\n\n⚠️ ' + omranAttachT('axAdFinishFail', 'ما قدرت أضيف الكتابة والصوت على الفيديو — هذا الفيديو بدونها.', 'Could not add the text and voice to the video — here it is without them.');
      }
      if(typeof getCurrent === 'function' && getCurrent() === chat) renderMessages(true);
      saveState();
    }catch(e){ __swallow(e, 'ui:ad-finish-render'); }
  });
}
/* مراجعة النقض: يُعترض فقط حين يوجد فيديو فعلًا — مرفق، أو في آخر ٨ رسائل — ولا صورة مرفقة (لقطة الفيديو = مسار الكتابة على الصورة،
   وهو ما يقترحه الجواب)، ولا مشروع كود مفتوح ولا وضع cc/agent (فيديو في صفحة يُعدَّل بالكود). «مقطع» قصيدة بلا فيديو = كلام عاديّ. */
function omranRecentVideo(c){
  const ms = (c && Array.isArray(c.messages)) ? c.messages : [];
  for(let i = ms.length - 1, k = 0; i >= 0 && k < 8; i--, k++){ const at = ms[i] && ms[i].attachments; if(Array.isArray(at) && at.some(a => a && (a.isVideo || a.isVideoWatch))) return true; }
  return false;
}
function omranVideoWriteGate(text, vwAtt){
  if(pendingAttachments.some(a => a && a.isImage)) return false;
  const m = String(window.__omMode || '');
  if(m === 'cc' || m === 'agent') return false;
  const c = typeof getCurrent === 'function' ? getCurrent() : null;
  if(c && String(c.code || '').trim()) return false;
  return (!!vwAtt || omranRecentVideo(c)) && omranVideoWriteAsk(text, !!vwAtt);
}
/* مصنّف النيّة على الخادم (Gemini Flash، حرارة صفر): 'image' | 'video' | 'none' | null عند التعذّر أو المهلة. */
async function omranMediaIntent(text){
  try{
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 2500); /* v-chat-fast: كان ٦ ثوانٍ — تعذّر = null فتحكم التعابير */
    const r = await fetch('/api/tools?action=media-intent', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
      body: JSON.stringify({ text: String(text || '').slice(0, 400), token: (typeof authGet === 'function' ? (authGet('aiapp_auth_token') || '') : ''), guestId: (typeof window.getGuestId === 'function' ? window.getGuestId() : '') })
    });
    clearTimeout(tm);
    const j = await r.json().catch(() => null);
    const lane = j && typeof j.lane === 'string' ? j.lane : null;
    return (lane === 'image' || lane === 'video' || lane === 'none') ? lane : null;
  }catch(e){ return null; }
}
/* v-chat-video-cooldown (مشترك ٣٧٥ بلقطة: فقاعة «⚠️ video_cooldown» وحدها): مسار الفيديو المباشر في المحادثة كان يرمي رمز الخادم
   نصًّا خامًا. النصّ المترجم نفسه الذي تعرضه الترندات (ui.cooldown بالـ14 لغة، v-video-refund) بالدقائق المتبقّية، ونفاد النقاط
   بنصّ الباقات القائم (plansWhyPoints) — بلا نصّ واجهة جديد. غيرهما = '' فيبقى ما كان. خارج __sendPromptCore كي لا يكبر سقفها. */
function omranVideoCodeText(code, retryAfter){
  if(code === 'points_insufficient') return (typeof t === 'function' && t('plansWhyPoints') !== 'plansWhyPoints') ? t('plansWhyPoints') : '';
  if(code === 'unavailable') return t('svcPaused'); // v-credit-out: رصيد مزوّد الفيديو نفد — النقاط رُدّت في الخادم
  if(code === 'video_subscribers') return t('plansWhyVideoSubs'); // v-video-subs: الفيديو للمشتركين (والباقات تُفتح من app-33)
  if(code === 'video_busy') return t('vidBusy'); // v-vid-codes: كان النصّ العربيّ في كلّ اللغات
  if(code === 'video_rejected') return t('vidRejected');
  if(code !== 'video_cooldown') return '';
  const o = (window.__VIDEO_TRENDS && window.__VIDEO_TRENDS.ui && window.__VIDEO_TRENDS.ui.cooldown) || null;
  const s = o ? (o[(typeof lang !== 'undefined' && lang) || 'ar'] || o.en || o.ar || '') : '';
  const m = Math.max(1, Math.ceil((Number(retryAfter) || 180) / 60));
  return s ? s.replace('⏳', '').trim().replace('{m}', String(m)) : '';
}
/* v-img-fail-say (تدقيق ١٨–١٩ أكتوبر: الديكور يقول «اختر النمط» بعد فشل الصور الأربع، والمعماريّ يسكت عن فشل الصورتين بالنقاط):
   سطر الفشل بنصّ قائم بالـ١٤ لغة — نفاد النقاط سطر الباقات، وغيره «ما قدرت أسوي الصورة». خارج __sendPromptCore كي لا يكبر سقفها. */
function omranImgFailLine(code){
  return '⚠️ ' + t(code === 'points_insufficient' ? 'plansWhyPoints' : code === 'unavailable' ? 'svcPaused' : 'voiceImageFailed'); // v-credit-out
}
/* v-stamps-i18n (تدقيق ١٨–١٩ أكتوبر): فشل الطوابع كان message_ar العربيّ من الخادم لكلّ لغة، و«Stamps design failed.» للباقي.
   العربيّة كما كانت؛ غيرها نصّ مترجم (النقاط سطر الباقات). */
function omranStampFailText(d){
  if(d && d.error === 'unavailable') return t('svcPaused'); // v-credit-out: كان نصّ فوترة المزوّد بالإنجليزيّة داخل message_ar
  if(typeof lang === 'undefined' || lang === 'ar') return (d && d.message_ar) || 'تعذّر تصميم الطوابع، حاول مجدداً.';
  return t(d && d.error === 'points_insufficient' ? 'plansWhyPoints' : 'voiceImageFailed');
}
/* v-talkchar-confirm (مراجعة باب المال): الشخصيّة الناطقة تُسعَّر قبل أيّ خطوة مدفوعة — الكرتنة (صورة مدفوعة) كانت تُخصم ثمّ يأتي سؤال
   الفيديو، فالإلغاء يقول «لم تُخصم أيّ نقاط» وقد خُصمت، ومن لا يكفيه رصيده يدفع الكرتون ثمّ يرجع points_insufficient. الإجراء
   veo-price لا يخصم ولا يقفل ولا ينادي المزوّد. يرجع بعد الموافقة (أو بلا سؤال للمالك) فيحمل المتّصل confirmed:true إلى الإنشاء
   وإعادته — سؤال واحد — وإلّا يرمي الخطأ نفسه الذي كان سيظهر بعد الكرتنة. priceOk شرط: ردّ ٢٠٠ بلاه ليس سؤال سعر فلا يُكمل.
   خارج __sendPromptCore كي لا يكبر سقفها. */
async function omranTalkPriceCheck(withCartoon, sig){
  const r = await postWithConfirm('/api/video?action=veo-price', { withCartoon: !!withCartoon, promptText: 'talking character', token: authGet('aiapp_auth_token') }, sig);
  const d = await r.json().catch(()=>({}));
  if(r.ok && d && d.priceOk === true) return true;
  const e = (d && d.error) || ('HTTP ' + r.status);
  if(e === 'HTTP 428') throw Object.assign(new Error(t('vidCancelled')), { __note: true });
  const isAr = (typeof lang === 'undefined' || lang === 'ar');
  if(e === 'auth_required') throw new Error(omranAttachT('axAttachVidLogin', 'سجّل الدخول أولًا عشان أسوي لك الفيديو.', 'Please log in first to create videos.'));
  throw new Error(omranVideoCodeText(e, d && d.retryAfter) || e);
}
/* v-lock-chatvid (cli-chat-attach-1، باب المال بموافقة المالك ٢٧ أكتوبر): استطلاع فيديو المحادثة المدفوع كان على متحكّم الدور العامّ،
   فيقطعه الحارس الصلب (٣٠٠ ث من بدء الدور) أو حارس الرجوع (٦٠ ث بعد العودة لدور أقدم من دقيقتين) والحلقة تسمح بستّ دقائق، وcatch
   يبتلع AbortError: نقاط مخصومة ومهمّة تكتمل عند المزوّد ولا تصل، والكنس يعدّها «مُسلَّمة» فلا يردّ شيئًا. الآن المهمّة المقبولة تعلّم
   الدور longJob فيتخطّاه الحارسان، ولكلّ استطلاع مهلته (٣٠ ث) وعثرة الشبكة تُعاد في الدورة التالية (كأداة generate_video، v-audit-chatcli)،
   والمهلة الكلّيّة تُفحص بعد الاستطلاع لا قبله. زرّ الإيقاف وحده يوقفه كما كان. استطلاع واحد كلّ step: الردّ أو {} لما لم يُحسم.
   خارج __sendPromptCore كي لا يكبر سقفها. */
async function omranChatVidPoll(run, url, step, t0, maxMs){
  run.longJob = true;
  await new Promise(function(res){ setTimeout(res, step); });
  const sig = run.ctl.signal, stopped = () => sig.aborted && !run.timedOut;
  if(stopped()) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
  const ctl = new AbortController(), cut = function(){ if(stopped()) ctl.abort(); }, tm = setTimeout(function(){ ctl.abort(); }, 30000);
  sig.addEventListener('abort', cut);
  let d = null;
  try{ const r = await fetch(url, { signal: ctl.signal }); d = await r.json().catch(function(){ return null; }); }
  catch(e){ if(stopped()) throw Object.assign(new Error('aborted'), { name: 'AbortError' }); d = null; /* guard-ok — عثرة شبكة أو مهلة استطلاع: المهمّة قائمة عند المزوّد، تُستطلع ثانيةً */ }
  finally{ clearTimeout(tm); sig.removeEventListener('abort', cut); }
  /* v-lock-chatvid (cli-chat-attach-1، المراجعة الثانية): بعد المهلة الكلّيّة ينهيه ردٌّ حقيقيّ لم يُحسم (status) وحده؛ والعثرة (شبكة، مهلة
     نداء، خطأ خادم بلا status) تُعاد حتّى ٣ متتالية بعد المهلة. صفحة جُمّدت أكثر من ٦ د ثمّ عثرة عند الرجوع — أو مهلة النداء المتأخّرة تقطع
     نداءً كان جاريًا — كانت تُنهيه قبل استطلاع حقيقيّ واحد، والفيديو المخصوم جاهز عند المزوّد. */
  const late = !(d && (d.status === 'SUCCEEDED' || d.status === 'FAILED' || d.error === 'unavailable')) && Date.now() - t0 > maxMs;
  run.vidLateMiss = (late && !(d && d.status)) ? (run.vidLateMiss || 0) + 1 : 0;
  if(late && ((d && d.status) || run.vidLateMiss >= 3)) throw new Error(omranAttachT('axAttachVidTimeout', 'تأخر إنشاء الفيديو، جرّب مرة ثانية.', 'Video generation timed out, please try again.'));
  return d || {};
}
/* v-lock-chatvid (cli-chat-attach-1، المراجعة الثانية): إنشاء فيديو المحادثة لم يرجع بمعرّف — هل يُعاد؟ دور مقطوع (الحارس أو الإيقاف) لا
   يُرسل بعده شيء: AbortError، فيكتب الإمساك سطر المهلة لقطع الحارس ويسكت للإيقاف. وردّ 2xx = قبل الخادم المهمّة وخصم وجسمه لم يُقرأ
   (قطعه الحارس أثناء القراءة أو انقطع)، فإعادته كانت مهمّة ثانية وخصمًا ثانيًا بـconfirmed بلا نافذة سعر — سطر المهلة القائم بدلها
   (__cut: رسالة تطبيق كقطع الحارس، omranStopMsg). خارج __sendPromptCore كي لا يكبر سقفها. */
function omranChatVidNoRetry(ctl, r){
  if(ctl && ctl.signal && ctl.signal.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
  if(r && r.ok) throw Object.assign(new Error('aborted'), { name: 'AbortError', __cut: true });
}
/* مراجعة الدفعة A (rel-1 · rel-5): ما لا يحسمه التعبير وحده يُبنى صورةً فقط إن قال المصنّف image — لا «ليس none»، فالتعذّر (null) لا يكفي
   ولوحة/خلفية ليستا كلمتَي وسائط فلا يُسأل عنهما أصلًا: (أ) «ممكن/تقدر ترسم…» بلا مفعول صورة («ممكن ترسم لي مسار مهني» مجاز)؛
   (ب) أفعال الرغبة + صورة/رسمة/لوحة/خلفية («نبغى صورة واضحة عن الوضع المالي»، «حاب لوحة مفاتيح»، «نبي لوحة تحكم» كلام)؛
   (ج) الطلب المهذّب + لوحة/خلفية («ممكن تسوي لي لوحة تحكم» بناء، «تقدر تعمل لي خلفية عن الشركة» عرض تقديميّ).
   الأمر الصريح («ارسم/صمّم لوحة») والموصوف («لوحة زيتيّة»، «خلفية جوال») وأفعال الرغبة القديمة + صورة/رسمة باقية في __unifiedBuildRe بلا شرط. */
const __rtLaneImgRe = /(?:^|[\s،,])(?:ممكن|تقدر|تقدرين|تكفى|تكفين|لو\s*سمحت|من\s*فضلك|يا\s*ليت|ياليت|يا\s*ريت|ياريت)\s+(?:ترسم|ترسمي|ترسمين)(?=$|[\s،,])|(?:^|[\s،,])(?:أبي|ابي|ابغى|أبغى|أبغي|ابغي|ابغا|اريد|أريد|عطني|أعطني|اعطني|هات|بدي|ودي|ودّي|نبي|نبغى|حاب|حابب)\s*(?:لي\s*)?(?:صور[ةه]|صوره|رسم[ةه]|لوح[ةه]|خلفي[ةه])(?=$|[\s،,.!])|(?:^|[\s،,])(?:ممكن|تقدر|تقدرين|تكفى|تكفين|لو\s*سمحت|من\s*فضلك|يا\s*ليت|ياليت|يا\s*ريت|ياريت)\s+(?:ترسم|ترسمي|تصمم|تصمّم|تسوي|تسوّي|تعمل|تعملي|تولد|تولّد)\s*(?:لي\s*)?(?:لوح[ةه]|خلفي[ةه])(?=$|[\s،,.!])/i;
function omranLaneImgAsk(text, lane){ return lane === 'image' && __rtLaneImgRe.test(String(text || '')); }
/* مراجعة الدفعة A (rel-2): «ابي فيديو منها» بعد صورة مولَّدة كان يفتح صانع الفيديو بلا الصورة (البطل من المرفقات وحدها)، فالتوليد منه فيديو
   نصّيّ مدفوع من أمر بلا معنى. الصورة الأخيرة بطلُه حين يشير النصّ إليها (منها/لها/هالصورة…) أو لا كلام فيه غير الطلب («ابي فيديو»)؛
   وطلب بموضوعه («ابي فيديو لصقر يطير») جديد بلا بطل. */
const __VID_BACKREF_RE = /(?:^|[\s،,])(?:منها|منه|لها|له|عليها|فيها|بها|هالصور[ةه]|الصور[ةه]|صورتي|this\s+(?:image|picture|photo)|from\s+it|of\s+it)(?=$|[\s،,.!؟?])/i;
function omranLastImageHero(c, text, ownWords){
  try{
    if(!c || !c.lastMsgWasImageEdit || !c.lastEditedImage || !c.lastEditedImage.b64 || !omranPrevTurnHadImage(c.messages)) return null;
    if(ownWords > 0 && !__VID_BACKREF_RE.test(String(text || ''))) return null;
    const mime = c.lastEditedImage.mime || 'image/png';
    return { isImage: true, dataUrl: 'data:' + mime + ';base64,' + c.lastEditedImage.b64, mime: mime };
  }catch(e){ return null; } /* حالة غير متوقّعة = بلا بطل كما كان */
}
/* v-prov-app-edit (المالك ١٤ أكتوبر «المزودين لين الحين مش قادرين» يعدّلون التطبيق):
   تعليمة المعاينة كانت تمنع GitHub إلّا إن قال «التطبيق الحيّ» حرفيًّا، فـ«عدّل التطبيق»
   تُصرف إلى الصفحة المبنية في المحادثة ولا تُفتح رفعة. خارج __sendPromptCore كي لا يكبر سقفها. */
function omranOwnerRepoNote(text){
  return /(?:المستودع|GitHub|github|الجيت\s*ه[وب]|قيت\s*ه[وب]|التطبيق(?:\s*الحيّ)?|الواجه[ةه]|الإعدادات|الاعدادات|omran-ai)/i.test(String(text || ''))
    ? 'طلب على التطبيق الحيّ = اقرأ بـread_github ثمّ عدّل بـedit_github على مستودع OMRAN77/omran-ai-builder. المشروع المفتوح في هذه المحادثة ليس التطبيق.'
    : 'المشروع المفتوح = عدّله في الردّ (رقعة أو ملفّ كامل)؛ مستودع التطبيق فقط إن ذكره صراحةً (مستودع/GitHub/التطبيق/الواجهة)';
}
/* v-photo-honest (لقطة المالك ١٤ أكتوبر: «هذي صور حقيقية من البحث المباشر 👇» بلا صورة واحدة — «ياكذاب»): روابط صور البحث تُعرض
   كما وصلت، وكثير منها يرفض العرض خارج موقعه (حماية الربط) أو انتهى، فتختفي والنصّ يدّعيها. الآن تُجرَّب في المتصفّح أوّلًا، ولا
   يُعرض ولا يُدّعى إلّا ما يفتح فعلًا؛ وإن لم يفتح شيء فالطلب يمرّ للمزوّد كما لو لم تُوجد صور. خارج __sendPromptCore كي لا يكبر سقفها. */
function __omranImgsThatLoad(urls, ms){
  const list = (Array.isArray(urls) ? urls : []).map(u => (typeof u === 'string' ? u : (u && u.url) || '')).filter(u => /^https:\/\//i.test(u));
  return Promise.all(list.map(u => new Promise(res => {
    try{
      const im = new Image(); let done = false;
      const fin = (ok) => { if(done) return; done = true; res(ok && im.naturalWidth > 1 ? u : ''); };
      im.onload = () => fin(true); im.onerror = () => fin(false);
      setTimeout(() => fin(false), ms || 6000);
      im.src = u;
    }catch(e){ res(''); } // guard-ok — صورة لا تُجرَّب = لا تُعرض
  }))).then(a => a.filter(Boolean));
}
/* v-ad-fx-chat (المالك ١٨ نوفمبر: «حطه في المحادثة بعد»): «سوّلي إعلان عطر سموك ريفيل» = تأثير اللقطة نفسه الذي في الاستوديو
   (مسار صورة الإعلان في __sendPromptCore يرسل fx:omranAdFx(text)). القائمة نفسها حرفيًّا في ad-studio.html (اختبار ad-fx يقارنهما)؛
   الأولى المطابقة تغلب، ولا كلمة = '' فيبقى الأمر كما كان. خارج __sendPromptCore عمدًا (سقّاطة البنية). */
const AD_FX_WORDS=[['exploded',/[اإأ]كسبلود|تفكيك\s*(?:ال)?قطع|قطع(?:ه|ها)?\s*تتفكّ?ك|exploded/i],['smoke',/سموك|(?:من\s*(?:بين\s*)?|وسط\s*)(?:ال)?دخان|smoke[\s-]*reveal|(?:from|through|in)\s+(?:the\s+)?smoke/i],['topdown',/(?:دون|داون)\s*شوت|لقط[ةه]\s*(?:من\s*)?(?:فوق|الأعلى|علوي[ةه])|تصوير\s*من\s*فوق|top[\s-]?down|down[\s-]?shot|flat[\s-]?lay|bird'?s?[\s-]?eye/i],['orbit',/[اأ]وربي?ت|لقط[ةه]\s*دوّ?ار[ةه]|الكاميرا\s*تدور|orbit/i]];
function omranAdFx(text){ const w=AD_FX_WORDS.find(function(x){ return x[1].test(String(text||'')); }); return w?w[0]:''; }
/* v-chat-ad-fx (المالك ٢١ نوفمبر: «فيديو في الدردشه يعني مال ثواني… فيديوهات متنوعه مش نوع واحد»): أسلوب لقطة فيديو المنتج في المحادثة
   (generate_video مع صورته). الاسم في كلامه يغلب (الأربعة كما في الصور + أربعة للتنويع)؛ وفيديو الإعلان بلا اسم يأخذ أسلوبًا لم يأخذه في
   دورته (localStorage omranAdVidFx: الثمانية كلّها قبل أيّ تكرار) فلا يتكرّر نوع واحد. فيديو عاديّ بلا اسم أسلوب = '' كما كان. المفاتيح نفسها في FX_VIDEO
   (api/_lib/video-create.js) + exploded. */
const AD_VID_FX_POOL=['smoke','orbit','topdown','lightsweep','splash','float','macro','exploded'];
const AD_VID_FX_MORE=[['lightsweep',/شعاع|ضوء\s*يمر|light[\s-]*sweep/i],['splash',/سبلاش|رذاذ|splash/i],['float',/يطفو|يطير\s*في\s*الهوا|طاير\s*في\s*الهوا|float|levitat/i],['macro',/ماكرو|macro|close[\s-]?up/i]];
const AD_VID_FX_STRONG=/سموك|smoke[\s-]*reveal|[اإأ]كسبلود|exploded|(?:دون|داون)\s*شوت|top[\s-]?down|down[\s-]?shot|flat[\s-]?lay|[اأ]وربي?ت|orbit/i;
function omranAdVideoFx(text, isAd){
  const t=String(text||'');
  if(!isAd) return AD_VID_FX_STRONG.test(t) ? omranAdFx(t) : ''; // فيديو عاديّ: اسم التأثير الصريح وحده («طاير في الهوا» لشخص ليس أسلوب منتج)
  const named=omranAdFx(t)||((AD_VID_FX_MORE.find(function(x){ return x[1].test(t); })||[])[0]||'');
  if(named) return named;
  /* كيس: الدورة تمرّ على الثمانية كلّها بترتيب عشوائيّ قبل أن يتكرّر أحدها، وأوّل الدورة الجديدة غير آخر سابقتها */
  let used=[]; try{ used=JSON.parse(localStorage.getItem('omranAdVidFx')||'[]'); }catch(e){ used=[]; /* guard-ok — تخزين تالف أو محظور: دورة جديدة */ }
  if(!Array.isArray(used)) used=[];
  used=used.filter(function(k){ return AD_VID_FX_POOL.indexOf(k)>=0; });
  let free=AD_VID_FX_POOL.filter(function(k){ return used.indexOf(k)<0; });
  if(!free.length){ const prev=used[used.length-1]; used=[]; free=AD_VID_FX_POOL.filter(function(k){ return k!==prev; }); }
  const pick=free[Math.floor(Math.random()*free.length)];
  try{ localStorage.setItem('omranAdVidFx', JSON.stringify(used.concat(pick))); }catch(e){ if(typeof __swallow==='function') __swallow(e, 'ui:ad-vid-fx-save'); /* بلا تخزين يبقى الاختيار عشوائيًّا */ }
  return pick;
}
const AD_VID_FX_AR={smoke:'ظهور من الدخان',exploded:'تفكيك القطع',topdown:'لقطة من فوق',orbit:'لقطة دوّارة',lightsweep:'شعاع ضوء يكشفه',splash:'رذاذ حوله',float:'يطفو في الهوا',macro:'تفاصيل قريبة'};
/* v-chat-exploded (المالك ٢٠ نوفمبر: «كل الاشياء… السيارات والطيارات والساعات وجسم الانسان والاكترونيات… في المحادثة… فيديو قصير اكثر
   شي 10 ثواني يفكك المنتج الي مرفوعه صورته»): صورة مرفقة + طلب تفكيك = فيديو تفكيك قصير في المحادثة نفسها (مسار الفيديو الثابت بـfx:'exploded'،
   وصورته نفسها أوّل إطار). بلا صورة = لا شيء جديد. النفي («لا تفككه»، «بدون تفكيك») والمعاني الأخرى («فك الحجز»، «فكّني منه»، «فكرة»،
   «اشرحه»، «كيف أفكّكها؟») لا تطلقه. «إعلان» مع «صورة/بوستر» بلا كلمة فيديو يبقى صورة الإعلان بتأثيرها (v-ad-fx-chat). الشدّة تُقرأ قبل
   حذف التشكيل: «شرّحه» تشريح و«شرحه» شرح. خارج __sendPromptCore عمدًا (سقّاطة البنية)، وبثوابته وحدها (اختبار chat-exploded يشغّلها معزولة). */
const __EXPL_AR_CORE = '(?:[يتن]?ت?فكك(?:ه|ها|هم|ي|يه|يها|يهم|وه|وها|وهم|لي|يلي)?|فك(?:ه|ها)(?!\\s*(?:عني|عنا|عنّا|مني|منه|منها|منا|منّا))|فك\\s+(?:ال)?(?:قطع|اجزاء|أجزاء|قطعه|قطعها|اجزاءه|أجزاءه|اجزاءها|أجزاءها)|(?:ال|بال|وال|و|ب)?تفكيك(?:ه|ها|هم)?|[اإأ]كسبلود[ء-ي]*|(?:ال|و)?تشريح(?:ه|ها)?)(?![ء-ي])';
const __EXPL_EN_CORE = '(?:explod(?:e|ed|ing)[\\s-]+view|explode(?=\\s+(?:it|this|that|them|the|my|into|apart)\\b|\\s*[.!]*\\s*$)|disassembl(?:e|ed|ing|y)|tear[\\s-]?down|tear\\s+(?:it|this|them)\\s+down|take\\s+(?:it|this|them|the\\s+\\w+)\\s+apart|take\\s+apart|pull\\s+(?:it|this)\\s+apart|break\\s+(?:it\\s+|this\\s+)?down\\s+into\\s+(?:its\\s+)?(?:parts|pieces|components))\\b';
const __EXPL_AR_RE = new RegExp('(?:^|[^ء-ي])[وف]?' + __EXPL_AR_CORE);
const __EXPL_EN_RE = new RegExp('\\b' + __EXPL_EN_CORE, 'i');
const __EXPL_CUT_RE = /(?:^|[^ء-ي])[وف]?(?:ي|ت)?شررح(?:ه|ها|هم|لي)?(?![ء-ي])/; // «شرّحه» بالشدّة وحدها (تُعلَّم «شررح» قبل حذف التشكيل)
const __EXPL_ASK_RE = /(?:شو|ايش|إيش|أيش|وش|ويش|ماذا|مم)\s+(?:ي|ت)(?:تركب|تكون)(?:ون)?(?![ء-ي])/;
const __EXPL_SHOW_RE = /فيديو|ڤيديو|مقطع|كليب|وريني|ورني|اعرض|\bvideo\b|\bshow\s+me\b/i;
const __EXPL_NEG = '(?:^|[^ء-ي])(?:لا|ما|مو|مب|مش|بدون|بلا|دون|من\\s+غير)\\s+(?:[^\\s،,.!؟?]+\\s+)?[وف]?';
const __EXPL_NEG_AR_RE = new RegExp(__EXPL_NEG + __EXPL_AR_CORE);
const __EXPL_NEG_CUT_RE = new RegExp(__EXPL_NEG + '(?:ي|ت)?شررح'); // «لا تشرّحه»
const __EXPL_NEG_EN_RE = new RegExp("\\b(?:don[’']?t|do\\s+not|no|not|without|never|stop)\\s+(?:\\w+\\s+){0,2}" + __EXPL_EN_CORE, 'i');
const __EXPL_HOW_RE = /^(?:كيف|ليش|لماذا|لمَ|متى|وين|how|why|when|where)(?=$|[\s،,])/i;
const __EXPL_CODE_RE = /كود|الكود|سكربت|سكريبت|برمج|\bcode\b|\bscript\b|\bfunction\b|\brepo\b/i;
const __EXPL_Q_ANY_RE = /(?:^|[^ء-ي])[وف]?(?:كيف|شلون|[اإ]شلون|ليش|لماذا|هل|(?:وش|شو|[اإأ]يش)\s*[اأ]سوي|شسوي|خاي?ف[ةه]?|[اأ]خاف|[اأ]خشى)(?![ء-ي])|\b(?:how|why|is\s+it\s+(?:possible|safe)|can\s+it\s+be)\b/i;
const __EXPL_ABSTRACT_RE = /(?:^|[^ء-ي])[وفبل]?(?:ال|هال|ها|ل)?(?:معادل[ةه]|معادلات|مس[أا]ل[ةه]|مساله|مسائل|جمل[ةه]|كلم[ةه]|كلمات|حروف|رقم|[اأ]رقام|عدد|[اأ]عداد|عوامل|[اإ]عرابي?[اًة]?|[اأ]قواس|فكر[ةه]|مشكل[ةه]|سؤال|[اأ]سئل[ةه]|[اأ]سر[ةه]|مجتمع|انفجار|[يت]نفجر|نار|نيران|لهب|فوتوشوب|تشفير|شفر[ةه]|فاتور[ةه]|نص|كلام)(?:ه|ها|هم|ي|ات)?(?![ء-ي])|\b(?:equations?|sentences?|words?|numbers?|problems?|questions?|math|server|database|text|polynomials?|factors?|brackets?|fire|flames?|blast|bomb|boom|explosions?|photoshop)\b/i;
const __EXPL_SALE_RE = /للبيع|للإيجار|للايجار|\bfor\s+(?:sale|rent)\b/i; // إعلان بيع/إيجار (كما يعدّه __adIntentRe) بلا كلمة فيديو = صورة الإعلان كما في main
const __EXPL_AD_STILL_RE = /(?:إعلان|اعلان|أعلان|دعاي[ةه]|\bads?\b|advert)[\s\S]*?(?:صور[ةه]|بوستر|منشور|بنر|بانر|ملصق|poster|banner|\bimage\b|\bpost\b)|(?:صور[ةه]|بوستر|منشور|بنر|بانر|ملصق|poster|banner|\bimage\b|\bpost\b)[\s\S]*?(?:إعلان|اعلان|أعلان|دعاي[ةه]|\bads?\b|advert)/i;
/* v-chat-exploded (إعادة الفحص): القائمة السوداء لا تُغلق الباب («فكك الفاتورة»، «خطوات تفكيك الجوال»، «يتفكك؟»)، فالقاعدة صارت إيجابيّة:
   يُطلقه أمر صريح وحده — «فكّكه/فككها» بضمير، أو «فكّك/شرّح/تفكيك» + اسم شيء مادّيّ من قائمة (سيارة، طيارة، ساعة، جوال، جسم…) أو «هذا» —
   أو «خله يتفكك/ابيه يتفكك/ابي تفكيكه»، أو «اكسبلودد/exploded view»، أو طلب مهذّب «تقدر تفككه؟». وما عدا ذلك («تفكيك»، «يتفكك»، «فكه»
   مع كلام) لا يكفي إلّا مع كلمة عرض (فيديو/وريني). وطلب الشرح (طريقة/خطوات/اشرح/steps/can I) أو «؟» بلا كلمة عرض = جواب بالكلام.
   الفوت رخيص (جواب عاديّ)، والإطلاق الكاذب فيديو مدفوع لم يطلبه. */
const __EXPL_EXPLAIN_RE = /(?:^|[^ء-ي])[وفب]?(?:ال)?(?:طريق[ةه]|خطوات|[اإ]شرح|شرح|تعليمات|دليل|نصائح|سبب|علمني|[اأ]قدر|[اأ]عرف)(?![ء-ي])|[؟?]|\b(?:steps?|instructions?|guide|tutorial|explain|how\s+to|can\s+i|is\s+it|should\s+i|tips?)\b/i;
const __EXPL_NOUN = '(?:سيار(?:[ةه]|ات|ت)|عربي[ةه]|شاحن[ةه]|طيار(?:[ةه]|ات|ت)|طائر(?:[ةه]|ات|ت)|هليكوبتر|ساع(?:[ةه]|ات|ت)|جوال(?:ات)?|موبايل|تلفون|تليفون|هاتف|[اآأ]يفون|[اآأ]يباد|تابلت|لابتوب|كمبيوتر|حاسوب|حاسب|جهاز|[اأ]جهز[ةه]|محرك|ماطور|موتور|مكين(?:[ةه]|ت)|ماكين(?:[ةه]|ت)|آل(?:[ةه]|ت)|[اأ]دا(?:[ةه]|ت)|كاميرا|دراج(?:[ةه]|ات|ت)|دباب(?:[ةه]|ات|ت)|سيكل|موتوسيكل|قطار|سفين(?:[ةه]|ت)|قارب|يخت|صاروخ|روبوت|درون|طابع(?:[ةه]|ت)|شاش(?:[ةه]|ت)|تلفزيون|تلفاز|سماع(?:[ةه]|ات|ت)|ماوس|كيبورد|بلايستيشن|يد(?:[ةه]) تحكم|قلم|كرسي|طاول(?:[ةه]|ت)|عطر|قارور(?:[ةه]|ت)|علب(?:[ةه]|ت)|منتج|قطع(?:[ةه]|ت)?|شي|شيء|جسم|[اإ]نسان|قلب|دماغ|مخ|هيكل|جمجم(?:[ةه]|ت)|شاحن|بطاري(?:[ةه]|ت)|ثلاج(?:[ةه]|ت)|مكيف|غسال(?:[ةه]|ت)|خلاط|مروح(?:[ةه]|ت)|لعب(?:[ةه]|ت))';
const __EXPL_OBJ_RE = new RegExp('^(?:[وفب]|لل|ل)?(?:ال|هال|ها)?' + __EXPL_NOUN + '(?:ي|ك|ه|ها|نا|هم)?(?![ء-ي])');
const __EXPL_DEM_RE = /^(?:هذا|هذي|هاذا|هاذي|هذه|ذا|ذي)(?![ء-ي])\s*/;
const __EXPL_END_RE = /^(?:$|[.!،,؛:…\-]|(?:بعد|الحين|بليز|لو\s+سمحت|يا)(?![ء-ي])|(?:please|pls)\b)/i;
const __EXPL_IMP_RE = /(?:^|[^ء-ي])[وف]?(?:فكك|شررح)(ه|ها|هم|يه|يها|يهم|وه|وها|وهم|هالي|ي)?(?:لي|لنا|يلي)?(?![ء-ي])(?:\s+(?:لي|لنا)(?![ء-ي]))?([\s\S]*)$/;
const __EXPL_NOUNV_RE = /(?:^|[^ء-ي])[وف]?(?:ال)?(?:تفكيك|تشريح)(?![ء-ي])\s*([\s\S]*)$/;
const __EXPL_PARTS_RE = /(?:^|[^ء-ي])[وف]?فك\s+(?:ال)?(?:قطع|اجزاء|أجزاء)(?:ه|ها)?(?![ء-ي])/;
const __EXPL_ALONE_RE = /^[وف]?(?:فك(?:ه|ها|يه|يها|هم)|(?:ال)?(?:تفكيك|تشريح)(?:ه|ها)?)(?:\s*(?:لي|بليز))?\s*[.!]*\s*$/;
const __EXPL_LET_RE = /(?:^|[^ء-ي])(?:خل(?:ه|ها|يه|يها|هم)?|(?:ابي|أبي|ابغى|أبغى|ابغي|اريد|أريد|ودي|بغيت)(?:ه|ها|هم)|اشوف(?:ه|ها))\s+(?:[يت]تفكك|مفكك)(?![ء-ي])|(?:^|[^ء-ي])(?:نبي|نبغى|نريد)\s+نفكك(?![ء-ي])|(?:^|[^ء-ي])(?:سو|سوي|اعمل)(?:\s+(?:له|لها|لي))?\s+(?:ال)?(?:تفكيك|تشريح)(?![ء-ي])|(?:^|[^ء-ي])(?:ابي|أبي|ابغى|أبغى|ابغي|اريد|أريد|ودي|بغيت)\s+(?:(?:ال)?(?:تفكيك|تشريح)(?:ه|ها)?|اشوف(?:ه|ها)\s+مفكك)(?![ء-ي])/;
const __EXPL_POLITE_AR_RE = /^(?:لو\s+سمحت\s+)?(?:تقدر|تقدرين|ممكن|بليز)\s+(?:ت?فكك|تشررح)(?:ه|ها|هم|يه|يها|يهم)(?:\s*لي)?(?![ء-ي])\s*[؟?!.]*\s*$/;
const __EXPL_EN_N = '(?:car|cars|truck|vehicle|bike|motorcycle|motorbike|bicycle|scooter|plane|airplane|aeroplane|aircraft|jet|helicopter|drone|rocket|ship|boat|train|watch|watches|clock|phone|iphone|smartphone|tablet|ipad|laptop|computer|pc|console|controller|camera|headphones|earbuds|airpods|speaker|tv|monitor|keyboard|mouse|printer|robot|engine|motor|machine|device|gadget|product|bottle|perfume|chair|toy|body|heart|brain|skull|skeleton|human|appliance|fridge|blender|fan)';
const __EXPL_EN_V = '(?:explode|disassemble|dismantle|tear\\s*down|teardown)';
const __EXPL_EN_DET = '(?:the|my|this|that|our|your|these|those)\\s+(?:[\\w-]+\\s+){0,2}' + __EXPL_EN_N + '\\b';
const __EXPL_EN_STEM = '(?:' + __EXPL_EN_V + '(?:\\s+(?:it|them)\\b|\\s+' + __EXPL_EN_DET + '|(?:\\s+(?:this|that|these|those))?(?:\\s+(?:please|pls|now|for\\s+me))?\\s*[.!?]*\\s*$)'
  + '|(?:take|pull)\\s+(?:(?:it|this|that|them)|' + __EXPL_EN_DET + ')\\s+apart\\b|(?:take|pull)\\s+apart\\s+(?:(?:it|this|that|them)\\b|' + __EXPL_EN_DET + ')'
  + '|tear\\s+(?:it|this|that|them)\\s+down\\b|break\\s+(?:it|this|that|them)\\s+(?:down\\s+)?into\\s+(?:its\\s+)?(?:parts|pieces|components)\\b)';
const __EXPL_EN_IMP_RE = new RegExp('^(?:(?:please|pls|plz|ok|okay|now|hey|so|just)\\s+)*' + __EXPL_EN_STEM, 'i');
const __EXPL_POLITE_EN_RE = new RegExp('^(?:can|could|would|will)\\s+you\\s+(?:please\\s+)?' + __EXPL_EN_STEM, 'i');
const __EXPL_TERM_RE = /(?:^|[^ء-ي])[اإأ]كسبلود[ء-ي]*|\bexploded[\s-]+view\b/i;
/* v-chat-exploded (لقطة المالك الثانية: «عدّل الصورة وخلّ السيارة مفككة إلى قطع متباعدة» + صورة ← صورة معدّلة، وهو يريد فيديو): حالة التفكيك
   المطلوبة («خلّها/خلّ السيارة/اجعلها/ابيها… مفكّكة»، «مفكّكة إلى قطع»، «قطع متباعدة») أمر تفكيك صريح كـ«فكّكه» — فيديو لا صورة. والنفي قبلها
   («لا تخليها مفككة») يمنعه. */
const __EXPL_STATE_RE = /(?:^|[^ء-ي])[وف]?(?:خل|خلي|خليها|خلها|خله|خليه|اجعل|اجعلها|اجعله|ابيها|أبيها|ابيه|أبيه|ابغاها|أبغاها|اريدها|أريدها|سوها|سويها|حولها|خلهم|خليهم)\s+(?:[^\s،,.!؟?]+\s+){0,2}مفكك(?:[ةه]|ين)?(?![ء-ي])|(?:^|[^ء-ي])مفكك(?:[ةه])?\s+(?:الى|إلى|ل|لل)\s*(?:ال)?(?:قطع|اجزاء|أجزاء|مكونات)|(?:^|[^ء-ي])(?:ال)?قطع\s+(?:ال)?متباعد[ةه]/;
const __EXPL_NEG_STATE_RE = /(?:^|[^ء-ي])(?:لا|ما|مو|مب|مش|بدون|بلا|دون|من\s+غير)\s+(?:[^\s،,.!؟?]+\s+){0,3}(?:مفكك|متباعد)/;
function __explObjOk(rest, needObj){
  const r = String(rest || '').replace(/^\s+/, '');
  if(!needObj && __EXPL_END_RE.test(r)) return true;
  const d = __EXPL_DEM_RE.exec(r); const r2 = d ? r.slice(d[0].length) : r;
  if(d && __EXPL_END_RE.test(r2)) return true;
  return __EXPL_OBJ_RE.test(r2);
}
function omranExplodedAsk(text, hasImage){
  if(!hasImage) return false;
  const raw = String(text || '').slice(0, 600).trim();
  if(!raw) return false;
  const t = raw.replace(/شرَ?َّ?ح/g, 'شررح').replace(/[ً-ْـ]/g, '').trim(); // «فكّكها» = «فككها»، و«شرّح» ≠ «شرح»
  if(__EXPL_HOW_RE.test(t) || __EXPL_CODE_RE.test(t) || __EXPL_ABSTRACT_RE.test(t)) return false;
  if(__EXPL_NEG_AR_RE.test(t) || __EXPL_NEG_EN_RE.test(t) || __EXPL_NEG_CUT_RE.test(t) || __EXPL_NEG_STATE_RE.test(t)) return false;
  const show = __EXPL_SHOW_RE.test(t), polite = __EXPL_POLITE_AR_RE.test(t) || __EXPL_POLITE_EN_RE.test(t);
  if(!show && (__EXPL_AD_STILL_RE.test(t) || __EXPL_SALE_RE.test(t))) return false; // صورة إعلان بتأثير التفكيك كما كانت
  if(!show && !polite && (__EXPL_Q_ANY_RE.test(t) || __EXPL_EXPLAIN_RE.test(t))) return false; // سؤال/قلق/طلب شرح = جواب بالكلام
  if(polite || __EXPL_LET_RE.test(t) || __EXPL_STATE_RE.test(t) || __EXPL_TERM_RE.test(t) || __EXPL_ALONE_RE.test(t) || __EXPL_PARTS_RE.test(t) || __EXPL_EN_IMP_RE.test(t)) return true;
  const m = __EXPL_IMP_RE.exec(t); if(m && (m[1] || __explObjOk(m[2], false))) return true;
  const n = __EXPL_NOUNV_RE.exec(t); if(n && __explObjOk(n[1], true)) return true;
  return show && (__EXPL_AR_RE.test(t) || __EXPL_EN_RE.test(t) || __EXPL_CUT_RE.test(t) || __EXPL_ASK_RE.test(t) || /(?:^|[^ء-ي])(?:قطع|اجزاء|أجزاء|مكونات)(?:ه|ها)(?![ء-ي])/.test(t));
}
/* v-chat-exploded-prev (لقطة المالك ٢٠ نوفمبر): رفع صورة السيارة في رسالة ثمّ كتب «فككه» في التالية — بلا مرفق في الرسالة نفسها لم ينطلق،
   فذهب لمزوّده فاستدعى أداة تعديل الصورة («الأداة تحتاج طلب أوضح»). آخر صورة رفعها هو في آخر ٦ رسائل من المحادثة نفسها تكفي، وتُستعاد من
   المخزن إن كُنست من الذاكرة (vaultId). لا تمسّ غير طلب التفكيك الصريح. */
function omranExplodedPrevImage(cur){
  try{
    const ms = (cur && Array.isArray(cur.messages)) ? cur.messages : [];
    for(let i = ms.length - 1, n = 0; i >= 0 && n < 6; i--, n++){
      const m = ms[i];
      if(!m || m.role !== 'user' || !Array.isArray(m.attachments)) continue;
      const a = m.attachments.filter(function(x){ return x && x.isImage; }).slice(-1)[0];
      if(a && ((typeof a.dataUrl === 'string' && a.dataUrl.length > 100) || a.vaultId)) return a;
    }
  }catch(e){ __swallow(e, 'ui:expl-prev'); }
  return null;
}
async function omranExplodedPrevSrc(a){
  if(!a) return null;
  let d = a.dataUrl;
  if((typeof d !== 'string' || d.length <= 100) && a.vaultId && typeof __vaultRead === 'function'){ try{ d = await __vaultRead(a); }catch(e){ __swallow(e, 'ui:expl-prev-read'); } }
  const b64 = String(d || '').split(',')[1] || '';
  return b64 ? { b64: b64, mime: a.mime || 'image/png' } : null;
}
/* v-send-split (تقييم الصيانة ٥: «دالّة إرسال واحدة ٣٦٠٠ سطر»): أكبر فروع __sendPromptCore المستقلّة صارت دوالّ مسمّاة قبلها.
   كلّ فرع نُقل يقرأ متغيّرات الإرسال ولا يعيد تعيين أيّ منها (فُحص بمحلّل acorn: tests/send-split.test.cjs)، فتمريرها قيمًا
   يساوي الإغلاق الأصليّ. */
const __SEND_FALLTHRU = Object.freeze({ fallthrough: true });
/* v-send-split: طوابع المدرسة (v725): صورة الطفل واسمه ← ورقة طوابع — كانت فرعًا داخل __sendPromptCore (سطوره كما هي). تقرأ ما يلزمها من حالة الإرسال ولا تعيد تعيينه؛
   «return» فيها ينهي الإرسال كما كان، ونهايتها بلا return تعيد __SEND_FALLTHRU فيكمل __sendPromptCore بعد الفرع. */
async function __sendRouteStamps({ __run, __runCtl, __showImgLoading, __srcImg, cur, imageAttachments, renderAll, text, thinkingDiv }){
      // 🏷️ v725: طوابع المدرسة — صورة الطفل + اسمه → ورقة طوابع جاهزة للطباعة والقص
      // الصورة: إما مرفقة حالاً (__srcImg) أو آخر صورة معدّلة (cur.lastEditedImage)
      const __stSrcB64   = (__srcImg && __srcImg.dataUrl) ? __srcImg.dataUrl.split(',')[1] : (cur.lastEditedImage && cur.lastEditedImage.b64 ? cur.lastEditedImage.b64 : '');
      const __stSrcMime  = (__srcImg && __srcImg.mime) ? __srcImg.mime : (cur.lastEditedImage && cur.lastEditedImage.mime ? cur.lastEditedImage.mime : 'image/jpeg');
      if(!__stSrcB64){
        cur.messages.push({role:'assistant',content: t('stampNeedPhoto')}); /* v-stamps-i18n */
        renderAll(); saveState();
        return;
      }
      /* v-stamps-plus (طلب عمران ٢٥ سبتمبر): حتّى ٣ صور (إخوان) بالترتيب، والخيارات من الكتابة أو من لوحة الثيمات:
         العدد ٦/١٢/٢٤، الشكل منوّع/دائري/مربّع/قلب، الوجه حقيقيّ/كرتونيّ. المحفوظ آخر مرّة هو الافتراضيّ. */
      const __stImgs = imageAttachments.filter(function(a){ return a && a.dataUrl; }).slice(-3).map(function(a){ return { b64:a.dataUrl.split(',')[1], mime:a.mime||'image/jpeg' }; });
      if(!__stImgs.length) __stImgs.push({ b64:__stSrcB64, mime:__stSrcMime });
      window.__stOpts = (function(){
        var o = { count:12, shape:'mixed', style:'real' };
        try{ var sv = JSON.parse(localStorage.getItem('omStampOpts') || '{}'); if([6,12,24].indexOf(sv.count) !== -1) o.count = sv.count; if(['mixed','circle','square','heart'].indexOf(sv.shape) !== -1) o.shape = sv.shape; if(sv.style === 'cartoon') o.style = 'cartoon'; }catch(e){ __swallow(e, 'stamps:opts-read'); }
        var n = text.match(/(?:^|\s)(6|٦|12|١٢|24|٢٤)\s*(?:طابع|طوابع|ملصق|ستيكر)/); if(n) o.count = { '6':6,'٦':6,'12':12,'١٢':12,'24':24,'٢٤':24 }[n[1]];
        if(/دائري|دائريه|دائرية|دوائر/.test(text)) o.shape = 'circle'; else if(/مربع|مربعات/.test(text)) o.shape = 'square'; else if(/قلب|قلوب/.test(text)) o.shape = 'heart';
        if(/كرتون|كرتوني|كرتونيه|كرتونية/.test(text)) o.style = 'cartoon'; else if(/حقيقي|حقيقيه|حقيقية/.test(text)) o.style = 'real';
        return o;
      })();
      const __stNameM = text.match(/(?:باسم|بأسم|اسمه|اسمها|اسم|إسم|بي\s*اسم|\bfor\s)\s*([^\n.،,؟!?]{2,25})/i);
      let __stName = __stNameM ? __stNameM[1].trim() : '';
      // 🏫 v729: المدرسة والمادة اختياريتان — «مدرسة كذا» و«مادة كذا»
      const __stSchM = text.match(/(?:مدرسته|مدرستها|مدرسة|مدرسه|المدرسة|المدرسه)\s*[:：]?\s*([^\n.،,؟!]{2,35})/);
      const __stSubM = text.match(/(?:مادته|مادتها|مادة|ماده|المادة|الماده)\s*[:：]?\s*([^\n.،,؟!]{2,25})/);
      let __stSchool = __stSchM ? __stSchM[1].trim() : '';
      let __stSubject = __stSubM ? __stSubM[1].trim() : '';
      // نظّف تداخل الحقول: الاسم قد يبتلع «مدرسة...» أو «مادة...» لأنه يلتقط حتى نهاية الجملة
      const __stCutRe = /\s*(?:و\s*)?(?:مدرسته|مدرستها|مدرسة|مدرسه|المدرسة|المدرسه|مادته|مادتها|مادة|ماده|المادة|الماده)(?=\s|$)[\s\S]*$/;
      __stName = __stName.replace(__stCutRe,'').trim();
      __stSchool = __stSchool.replace(/\s*(?:و\s*)?(?:مادته|مادتها|مادة|ماده|المادة|الماده)(?=\s|$)[\s\S]*$/,'').trim();
      __stSubject = __stSubject.replace(/\s*(?:و\s*)?(?:مدرسته|مدرستها|مدرسة|مدرسه|المدرسة|المدرسه)(?=\s|$)[\s\S]*$/,'').trim();
      /* v-stamps-plus: «باسم أحمد وسارة» مع صورتين = اسم لكلّ صورة بالترتيب */
      const __stNames = __stImgs.length > 1 ? __stName.split(/\s+و\s*|\s*[،,]\s*/).map(function(x){ return x.trim(); }).filter(Boolean).slice(0, 3) : [];
      if(!/فضاء|كواكب|صاروخ|ديناصور|دايناصور|أميرة|اميرة|برنسيس|ملكة|كرة|كوره|رياضة|رياضه|بحر|سمك|قرش|شاطئ|سيار|سباق|يونيكورن|قوس قزح|حيوان|غابة|باندا|ورد|زهور|فراش|تراث|صقر|روبوت|حلوى|حلويات|كيك|دونات|كلاسيكي|مدرسي كلاسيكي|كرومي|ماي ملدي|ميلودي|هالو كاتي|هيلو كيتي|كيتي|الدبب|دببة|قيمنق|قيمنج|جيمنج|جيمر|بلايستيشن|أنمي|انمي|مانجا|ستريت|سكيت|قرافيتي|جرافيتي|مغامر|طعوس|دباب|اوف رود|أوف رود|أساطير|اساطير|ذئب|تنين|بناتي|استاتيك|اسثتيك|فاشن|موضة|موضه|مكياج|سبونج|توم وجيري|ميكي|ميني|فروزن|إلسا|سبايدر|باو باترول|بيبا|بوكيمون|بيكاتشو|ماريو|مينيون|باربي|كارز|ماكوين|فاجئني|عشوائي/i.test(text)){
        // 🎨 v734: ورقة ثيمات كاملة — overlay picker بدل نص مرقّم
        window.__stPickTheme = window.__stPickTheme || function(){
          return new Promise(function(rs){
            /* v735 (طلب عمران): أقسام بالعمر والجنس — صغار / شباب +12 / بنات. v-stamps-i18n: k يبقى عربيًّا (ما يُرسل للخادم hint)، والمعروض n بالـ١٤ لغة */
            var __groups=(typeof omranHwStampGroups==='function'?omranHwStampGroups:function(g){return g;})([
              { t:t('stampGrpKids'), th:[
                {k:'فضاء',e:'🚀',n:t('stampThSpace')},{k:'ديناصور',e:'🦖',n:t('stampThDino')},{k:'أميرة',e:'👑',n:t('stampThPrincess')},
                {k:'رياضة',e:'⚽',n:t('stampThSports')},{k:'بحر',e:'🌊',n:t('stampThSea')},{k:'سيارة سباق',e:'🏎️',n:t('stampThRaceCar')},
                {k:'يونيكورن',e:'🦄',n:t('stampThUnicorn')},{k:'حيوانات',e:'🐼',n:t('stampThAnimals')},{k:'ورود',e:'🌸',n:t('stampThFlowers')},
                {k:'تراث صقر',e:'🦅',n:t('stampThFalcon')},{k:'روبوتات',e:'🤖',n:t('stampThRobots')},{k:'حلويات',e:'🍩',n:t('stampThSweets')},
                {k:'فراشات',e:'🦋',n:t('stampThButterflies')},{k:'مدرسي كلاسيكي',e:'📚',n:t('stampThSchool')},
                {k:'كرومي',e:'🎨',n:t('stampThKuromi')},{k:'ماي ملدي',e:'🐰',n:t('stampThMelody')},{k:'هالو كاتي',e:'🎀',n:t('stampThKitty')},{k:'الدببة الثلاثة',e:'🐻',n:t('stampThBears')}
              ]},
              /* v-stamps-plus: شخصيات الكرتون المشهورة — t.img (صورة البطاقة من assets/stamps/) تظهر متى أُضيفت، وإلّا الإيموجي */
              { t:t('stampGrpCartoon'), th:[
                {k:'سبونج بوب',e:'🧽',n:t('stampThSponge')},{k:'توم وجيري',e:'🧀',n:t('stampThTomJerry')},{k:'ميكي ماوس',e:'🐭',n:t('stampThMickey')},
                {k:'فروزن',e:'❄️',n:t('stampThFrozen')},{k:'سبايدرمان',e:'🕷️',n:t('stampThSpider')},{k:'باو باترول',e:'🐶',n:t('stampThPaw')},
                {k:'بيبا',e:'🐷',n:t('stampThPeppa')},{k:'بوكيمون',e:'⚡',n:t('stampThPokemon')},{k:'ماريو',e:'🍄',n:t('stampThMario')},
                {k:'مينيونز',e:'💛',n:t('stampThMinions')},{k:'باربي',e:'💖',n:t('stampThBarbie')},{k:'كارز',e:'🏎️',n:t('stampThCars')}
              ]},
              { t:t('stampGrpTeens'), th:[
                {k:'قيمنق',e:'🎮',n:t('stampThGaming')},{k:'أنمي',e:'⚔️',n:t('stampThAnime')},{k:'ستريت',e:'🛹',n:t('stampThStreet')},
                {k:'مغامرات وطعوس',e:'🏜️',n:t('stampThDesert')},{k:'أساطير',e:'🐺',n:t('stampThLegends')}
              ]},
              { t:t('stampGrpGirls'), th:[
                {k:'بناتي راقي',e:'🎀',n:t('stampThGirly')},{k:'فاشن',e:'👜',n:t('stampThFashion')}
              ]}
            ]);
            var ov=document.createElement('div');
            ov.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.76);backdrop-filter:blur(7px);display:flex;align-items:center;justify-content:center;padding:12px;';
            var cards='';
            __groups.forEach(function(g){
              cards+='<div style="font-size:12.5px;font-weight:700;color:#c9b3ff;margin:4px 2px 8px;text-align:start;">'+g.t+'</div>'
                +'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:13px;">';
              g.th.forEach(function(th){
                cards+='<button class="__stCard" data-k="'+th.k+'" style="border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);border-radius:16px;padding:13px 6px 10px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:7px;touch-action:manipulation;-webkit-tap-highlight-color:transparent;">'
                  +(th.img ? '<img src="'+th.img+'" alt="" loading="lazy" style="width:56px;height:56px;object-fit:cover;border-radius:12px" onerror="this.outerHTML=\'<span style=&quot;font-size:34px;line-height:1.1&quot;>'+th.e+'</span>\'">' : '<span style="font-size:34px;line-height:1.1">'+th.e+'</span>')
                  +'<span style="font-size:11px;color:#ddd;font-weight:600;text-align:center;line-height:1.3">'+th.n+'</span>'
                  +'</button>';
              });
              cards+='</div>';
            });
            ov.innerHTML='<div dir="'+(document.documentElement.dir||'rtl')+'" style="width:100%;max-width:430px;max-height:87vh;overflow-y:auto;background:#18181f;border:1px solid rgba(255,255,255,.12);border-radius:22px;padding:18px;color:#fff;font-family:inherit;box-shadow:0 24px 70px rgba(0,0,0,.7);">'
              +'<div style="font-size:17px;font-weight:700;margin-bottom:3px;text-align:center;">'+t('stampTitle')+'</div>'
              +'<div style="font-size:12px;opacity:.55;margin-bottom:14px;text-align:center;">'+t('stampHint')+'</div>'
              +(function(){ /* v-stamps-plus: خيارات الورقة */
                var O = window.__stOpts || { count:12, shape:'mixed', style:'real' };
                var row = function(label, key, items){
                  return '<div style="margin-bottom:10px;"><div style="font-size:12px;color:#aaa;margin:0 2px 6px;text-align:start;">'+label+'</div><div style="display:flex;gap:6px;">'
                    + items.map(function(it){ var on = String(O[key]) === String(it[0]);
                      return '<button class="__stOpt" data-key="'+key+'" data-v="'+it[0]+'" style="flex:1;padding:8px 4px;border-radius:12px;font-size:12px;font-weight:600;cursor:pointer;touch-action:manipulation;border:1px solid '+(on?'rgba(168,130,255,.8)':'rgba(255,255,255,.12)')+';background:'+(on?'rgba(168,130,255,.22)':'rgba(255,255,255,.04)')+';color:'+(on?'#e6dcff':'#ccc')+';">'+it[1]+'</button>'; }).join('')
                    + '</div></div>';
                };
                var nImg = window.__stImgCount || 1;
                return '<div style="border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:12px 10px 4px;margin-bottom:14px;background:rgba(255,255,255,.02);">'
                  + '<div style="font-size:12px;color:#c9b3ff;margin:0 2px 10px;text-align:start;">📸 '+(nImg > 1 ? t('stampImgMany').replace('{n}', nImg) : t('stampImgOne'))+'</div>'
                  + row(t('stampSecCount'), 'count', [[6,t('stampCountBig')],[12,'12'],[24,t('stampCountSmall')]])
                  + row(t('stampSecShape'), 'shape', [['mixed',t('stampShapeMixed')],['circle',t('stampShapeCircle')],['square',t('stampShapeSquare')],['heart',t('stampShapeHeart')]])
                  + row(t('stampSecFace'), 'style', [['real',t('stampFaceReal')],['cartoon',t('stampFaceCartoon')]])
                  + '</div>';
              })()
              +cards
              +'<button id="__stSurp" style="width:100%;padding:13px;border-radius:14px;border:1px solid rgba(168,130,255,.4);background:rgba(168,130,255,.1);color:#c9b3ff;font-size:14px;font-weight:700;cursor:pointer;margin-bottom:9px;touch-action:manipulation;">'+t('stampSurprise')+'</button>'
              +'<button id="__stCnc" style="width:100%;padding:10px;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:transparent;color:#777;font-size:13px;cursor:pointer;touch-action:manipulation;">'+t('cancel')+'</button>'
              +'</div>';
            document.body.appendChild(ov);
            function done(v){try{document.body.removeChild(ov);}catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:5137'); /* guard-ok — cleanup, intentional */ }rs(v);}
            ov.querySelectorAll('.__stCard').forEach(function(b){b.onclick=function(){done(b.getAttribute('data-k'));};});
            ov.querySelectorAll('.__stOpt').forEach(function(b){b.onclick=function(){
              var key = b.getAttribute('data-key'), v = b.getAttribute('data-v');
              window.__stOpts = window.__stOpts || { count:12, shape:'mixed', style:'real' };
              window.__stOpts[key] = key === 'count' ? Number(v) : v;
              try{ localStorage.setItem('omStampOpts', JSON.stringify(window.__stOpts)); }catch(e){ __swallow(e, 'stamps:opts-save'); }
              ov.querySelectorAll('.__stOpt[data-key="'+key+'"]').forEach(function(x){ var on = x === b;
                x.style.borderColor = on ? 'rgba(168,130,255,.8)' : 'rgba(255,255,255,.12)'; x.style.background = on ? 'rgba(168,130,255,.22)' : 'rgba(255,255,255,.04)'; x.style.color = on ? '#e6dcff' : '#ccc'; });
            };});
            ov.querySelector('#__stSurp').onclick=function(){done('فاجئني');};
            ov.querySelector('#__stCnc').onclick=function(){done(null);};
            ov.addEventListener('click',function(e){if(e.target===ov)done(null);});
          });
        };
        window.__stImgCount = __stImgs.length;
        var __stHint = await window.__stPickTheme();
        if(!__stHint){ __run.localDone = true; thinkingDiv.remove(); renderAll(); saveState(); return; } // v-chat-sys-msg: الإلغاء بلا تشخيص
        // فاجئني → أرسل hint فارغ عشان السيرفر يختار عشوائياً
        var __stFinalHint = __stHint === 'فاجئني' ? '' : __stHint;
        __showImgLoading(thinkingDiv, 'جارٍ تصميم الطوابع', 'Designing stamps');
        try{
          var __stBodyOv = { name:__stName, names:__stNames, school:__stSchool, subject:__stSubject, hint:__stFinalHint, imageBase64:__stSrcB64, mimeType:__stSrcMime, images:__stImgs, count:window.__stOpts.count, shape:window.__stOpts.shape, style:window.__stOpts.style, token:authGet('aiapp_auth_token'), guestId:window.getGuestId(), noBrands:(typeof omranHwPackage==='function' && omranHwPackage()) };
          var __stResOv = await fetch('/api/tools?action=stamps',{method:'POST',headers:{'Content-Type':'application/json'},signal:__runCtl.signal,body:JSON.stringify(__stBodyOv)});
          var __stDataOv = await __stResOv.json().catch(()=>({}));
          if(!__stResOv.ok || !__stDataOv.imageBase64){
            thinkingDiv.remove();
            cur.messages.push({role:'assistant',content:omranStampFailText(__stDataOv)});
          } else {
            thinkingDiv.remove();
            var __stMimeOv = __stDataOv.mimeType||'image/webp';
            cur.lastEditedImage={b64:__stDataOv.imageBase64,mime:__stMimeOv};
            cur.lastMsgWasImageEdit=true;
            cur.messages.push({role:'assistant',content:'',attachments:[{name:'stamps.webp',isImage:true,mime:__stMimeOv,dataUrl:'data:'+__stMimeOv+';base64,'+__stDataOv.imageBase64}]});
          }
        }catch(__eOv){
          if(__eOv&&__eOv.name==='AbortError') return;
          thinkingDiv.remove();
          cur.messages.push({role:'assistant',content:omranStampFailText(null)});
        }
        renderAll(); saveState();
        return;
      }
      __showImgLoading(thinkingDiv, 'جارٍ تصميم الطوابع', 'Designing stamps');
      try{
        const __stBody = { name:__stName, names:__stNames, school:__stSchool, subject:__stSubject, hint:text, imageBase64:__stSrcB64, mimeType:__stSrcMime, images:__stImgs, count:window.__stOpts.count, shape:window.__stOpts.shape, style:window.__stOpts.style, token:authGet('aiapp_auth_token'), guestId:window.getGuestId(), noBrands:(typeof omranHwPackage==='function' && omranHwPackage()) };
        const __stRes = await fetch('/api/tools?action=stamps',{method:'POST',headers:{'Content-Type':'application/json'},signal:__runCtl.signal,body:JSON.stringify(__stBody)});
        const __stData = await __stRes.json().catch(()=>({}));
        if(!__stRes.ok || !__stData.imageBase64){
          thinkingDiv.remove();
          cur.messages.push({role:'assistant',content:omranStampFailText(__stData)});
        } else {
          thinkingDiv.remove();
          const __stMime = __stData.mimeType||'image/webp';
          cur.lastEditedImage={b64:__stData.imageBase64,mime:__stMime};
          cur.lastMsgWasImageEdit=true;
          cur.messages.push({role:'assistant',content:'',attachments:[{name:'stamps.webp',isImage:true,mime:__stMime,dataUrl:'data:'+__stMime+';base64,'+__stData.imageBase64}]});
        }
      }catch(__e){
        if(__e&&__e.name==='AbortError') return;
        thinkingDiv.remove();
        cur.messages.push({role:'assistant',content:omranStampFailText(null)});
      }
      renderAll(); saveState();
      return;
    
}
/* v-send-split: شخصيّة تتكلّم من صورة — كانت فرعًا داخل __sendPromptCore (سطوره كما هي). تقرأ ما يلزمها من حالة الإرسال ولا تعيد تعيينه؛
   «return» فيها ينهي الإرسال كما كان، ونهايتها بلا return تعيد __SEND_FALLTHRU فيكمل __sendPromptCore بعد الفرع. */
async function __sendRouteTalkChar({ __alreadyCartoon, __charImg, __friendlyErr, __run, __runCtl, cur, renderAll, text, thinkingDiv }){
      let __dialogue = '';
      const __dm = text.match(/(?:يقول|تقول|قول(?:ي|ه|ها)?|says?|:|：)\s*[:：]?\s*(.+)$/i);
      if(__dm && __dm[1]) __dialogue = __dm[1].trim().replace(/^["'«»\s]+|["'«»\s]+$/g,'');
      // 🎬 v366: نافذة سؤالين سريعة عشان المستخدم يكون على بيّنة — حركة الشخصية + مدة الفيديو
      window.askTalkCharOpts = window.askTalkCharOpts || function(isAr){
        return new Promise(function(resolve){
          const ov = document.createElement('div');
          ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:18px;';
          const dir = (isAr || (typeof lang !== 'undefined' && lang === 'ur')) ? 'rtl' : 'ltr'; const __tcSec = (n) => { let d = String(n); try{ d = new Intl.NumberFormat((typeof lang !== 'undefined' && lang) || 'ar').format(n); }catch(e){ __swallow(e, 'talkchar:num'); } return omranAttachT('axAttachTcSeconds', '{n} ثواني', '{n}s').replace('{n}', d); }; /* v-audit-attach: الأورديّة من اليمين، والثواني بأرقام اللغة */
          ov.innerHTML = '<div dir="'+dir+'" style="width:100%;max-width:340px;background:#1c1c24;border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:20px;color:#fff;font-family:inherit;box-shadow:0 18px 50px rgba(0,0,0,.5);">'
            + '<div style="font-size:16px;font-weight:700;margin-bottom:14px;">'+omranAttachT('axAttachTcOptsTitle', 'إعدادات الشخصية المتكلمة', 'Talking character options')+' 🎬</div>'
            + '<div style="font-size:13px;opacity:.75;margin-bottom:8px;">'+omranAttachT('axAttachTcMotion', 'حركة الشخصية:', 'Character motion:')+'</div>'
            + '<div id="__tcMotion" style="display:flex;gap:8px;margin-bottom:16px;">'
            +   '<button data-v="static" class="__tcOpt" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#fff;font-size:13px;cursor:pointer;">'+omranAttachT('axAttachTcStatic', 'ثابتة (تتكلم فقط)', 'Static (talk only)')+'</button>'
            +   '<button data-v="moving" class="__tcOpt" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#fff;font-size:13px;cursor:pointer;">'+omranAttachT('axAttachTcMoving', 'متحركة', 'Moving')+'</button>'
            + '</div>'
            + '<div style="font-size:13px;opacity:.75;margin-bottom:8px;">'+omranAttachT('axAttachTcDuration', 'مدة الفيديو:', 'Video duration:')+'</div>'
            + '<div id="__tcDur" style="display:flex;gap:8px;margin-bottom:16px;">'
            +   '<button data-v="4" class="__tcD" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#fff;font-size:13px;cursor:pointer;">'+__tcSec(4)+'</button>'
            +   '<button data-v="6" class="__tcD" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#fff;font-size:13px;cursor:pointer;">'+__tcSec(6)+'</button>'
            +   '<button data-v="8" class="__tcD" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#fff;font-size:13px;cursor:pointer;">'+__tcSec(8)+'</button>'
            + '</div>'
            + '<button data-v="more" id="__tcMore" style="width:100%;padding:10px;border-radius:12px;border:1px dashed rgba(168,130,255,.5);background:rgba(168,130,255,.08);color:#c9b3ff;font-size:12.5px;cursor:pointer;margin-bottom:14px;">'+omranAttachT('axAttachTcMore', 'أبي فيديو أطول / أكثر', 'I want a longer / more video')+' ✨</button>'
            + '<div style="display:flex;gap:8px;">'
            +   '<button id="__tcCancel" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#aaa;font-size:13px;cursor:pointer;">'+omranAttachT('cancel', 'إلغاء', 'Cancel')+'</button>'
            +   '<button id="__tcGo" style="flex:2;padding:11px;border-radius:12px;border:none;background:linear-gradient(135deg,#6b7280,#4b5563);color:#fff;font-weight:700;font-size:13px;cursor:pointer;">'+omranAttachT('axAttachTcStart', 'ابدأ', 'Start')+' 🎬</button>'
            + '</div></div>';
          document.body.appendChild(ov);
          let motion = 'moving', dur = 6;
          function paint(){
            ov.querySelectorAll('.__tcOpt').forEach(b=>{ b.style.background = b.getAttribute('data-v')===motion ? 'linear-gradient(135deg,#6b7280,#4b5563)' : 'rgba(255,255,255,.05)'; b.style.borderColor = b.getAttribute('data-v')===motion ? 'transparent' : 'rgba(255,255,255,.15)'; });
            ov.querySelectorAll('.__tcD').forEach(b=>{ b.style.background = parseInt(b.getAttribute('data-v'),10)===dur ? 'linear-gradient(135deg,#6b7280,#4b5563)' : 'rgba(255,255,255,.05)'; b.style.borderColor = parseInt(b.getAttribute('data-v'),10)===dur ? 'transparent' : 'rgba(255,255,255,.15)'; });
          }
          paint();
          ov.querySelectorAll('.__tcOpt').forEach(b=> b.onclick = ()=>{ motion = b.getAttribute('data-v'); paint(); });
          ov.querySelectorAll('.__tcD').forEach(b=> b.onclick = ()=>{ dur = parseInt(b.getAttribute('data-v'),10); paint(); });
          function done(val){ try{ document.body.removeChild(ov); }catch(_){ __swallow(_, "misc:app-09-attach#16"); } resolve(val); }
          ov.querySelector('#__tcMore').onclick = ()=> done('more');
          ov.querySelector('#__tcCancel').onclick = ()=> done(null);
          ov.querySelector('#__tcGo').onclick = ()=> done({ motion, duration: dur });
          ov.addEventListener('click', e=>{ if(e.target===ov) done(null); });
        });
      };
      const __tcChoice = await window.askTalkCharOpts(lang==='ar');
      if(__tcChoice === null){ __run.localDone = true; thinkingDiv && thinkingDiv.remove(); return; } // v-chat-sys-msg: الإلغاء بلا تشخيص
      if(__tcChoice === 'more'){
        cur.messages.push({ role:'assistant', content:'✨ ' + omranAttachT('axAttachTcPaidMore', 'الفيديوهات الأطول والخيارات الإضافية متاحة في الباقات المدفوعة — افتح ⚙️ ← الاشتراك لترقية باقتك وتطلّع فيديوهات أطول بجودة أعلى.', 'Longer videos and extra options are available on paid plans — open ⚙️ → Subscription to upgrade and create longer, higher-quality videos.') });
        thinkingDiv && thinkingDiv.remove(); renderAll(); saveState(); return;
      }
      const __tcMotion = __tcChoice.motion, __tcDur = __tcChoice.duration;
      try{
        let __cartoonB64 = '', __cartoonMime = 'image/png', __cartoonErr = null; await omranTalkPriceCheck(!__alreadyCartoon, __runCtl.signal); /* v-talkchar-confirm: السعر قبل الكرتنة المدفوعة */
        if(__alreadyCartoon){
          // الشخصية الجاهزة كرتونية أصلًا — نستخدمها مباشرة بدون تحويل
          __cartoonB64 = __charImg.b64; __cartoonMime = __charImg.mime || 'image/png';
        } else {
          // ① تحويل الصورة لشخصية كرتونية عبر Gemini
          chatPhase('🎨', omranAttachT('axAttachTcCartoonizing', 'جاري تحويل صورتك لشخصية كرتونية…', 'Turning your photo into a cartoon character…'), thinkingDiv);
          const __cartoonPrompt = 'Transform this photo into a cute chibi-style 3D animated character: big adorable head, small short body, FULL BODY standing pose facing the camera, happy friendly expression, clean modern Pixar-like rendering. Keep the SAME face features, hairstyle, beard/facial hair, skin tone and the same clothing style and colors as the person in the photo (including traditional dress if worn). Soft simple pastel studio background, vertical 9:16 composition with the whole character visible from head to feet.';
          for(let __ct = 0; __ct < 2 && !__cartoonB64; __ct++){
            if(__ct) await new Promise(r=>setTimeout(r,1500));
            const __cr = await fetch('/api/maha-image', {
              method:'POST', headers:{'Content-Type':'application/json'}, signal: __runCtl.signal,
              body: JSON.stringify({ prompt: __cartoonPrompt, editImageBase64: __charImg.b64, editMimeType: __charImg.mime, token: authGet('aiapp_auth_token'), guestId: window.getGuestId() })
            });
            const __cd = await __cr.json().catch(()=>({}));
            if(__cr.ok && __cd.imageBase64){ __cartoonB64 = __cd.imageBase64; __cartoonMime = __cd.mimeType || 'image/png'; } else if((__cartoonErr = __cd) && __cd.error === 'unavailable') throw new Error(t('svcPaused')); // v-credit-out: رصيد المزوّد نفد — لا «جرّب صورة أوضح» ولا إعادة
            else if(__cr.status === 402 || (__cr.status === 422 && __cd.retryable === false) || __cd.billed === true) break; // v-unchanged-cap: ردّ نهائيّ (الخصم باقٍ أو الرصيد نفد) — الإعادة التلقائيّة تخصم مرّة ثانية بلا صورة؛ عطل الشبكة المردود يُعاد كما كان
          }
          if(!__cartoonB64) throw new Error(imgErrFriendly(__cartoonErr && __cartoonErr.error, lang==='ar', __cartoonErr) || omranAttachT('axAttachTcCartoonFail', 'تعذر تحويل الصورة لكرتون، جرّب صورة أوضح.', 'Could not cartoonize the image, try a clearer photo.')); /* v-rest-fixes: «جرّب صورة أوضح» كان لكلّ فشل — زحام ونقاط وسقف الساعة */
          cur.messages.push({ role:'assistant', content:'🎨 ' + omranAttachT('axAttachTcCartoonReady', 'صارت شخصية كرتونية ✅ الحين أحرّكها تتكلم…', 'Cartoon character ready ✅ now animating it to talk…'), attachments:[{ name:'cartoon.png', isImage:true, mime:__cartoonMime, dataUrl:'data:'+__cartoonMime+';base64,'+__cartoonB64 }] });
          cur.lastEditedImage = { b64: __cartoonB64, mime: __cartoonMime };
        }
        // ② تحريكها لفيديو ناطق بصوت مسموع عبر Veo 3 (image-to-video + صوت أصلي)
        //    Runway يطلّع فيديو صامت، فالصوت المنطوق يحتاج Veo 3 — عمودي 9:16.
        chatPhase('🎬', omranAttachT('axAttachTcAnimating', 'جاري تحريك الشخصية لتتكلم بصوت… قد يستغرق ١–٣ دقائق', 'Animating the character to talk with voice… 1–3 minutes'), thinkingDiv);
        const __voiceLang = /[\u0600-\u06FF]/.test((__dialogue || '') + ' ' + (text || '')) ? 'Arabic' : 'the same language as the line';
        const __motionDesc = __tcMotion === 'static'
          ? 'The character stands still in place, only the head and mouth move naturally while talking (minimal body motion)'
          : 'The character is lively and animated: gentle body movement, waving hand gestures and expressive motion while talking';
        const __talkPrompt = 'A cute chibi 3D cartoon character standing and talking directly to the camera, with natural mouth movement and accurate lip-sync, lively friendly facial expression. ' + __motionDesc + '. The character speaks out loud in ' + __voiceLang + (__dialogue ? (', clearly saying: "' + __dialogue.slice(0,300) + '"') : '') + '. Clear spoken voice audio, no background music. Keep the character exactly as in the provided image.';
        /* v-video-first-frame: الشخصيّة الكرتونيّة رُسمت للتوّ لتكون أوّل إطار — keepPhoto يمنع الخادم من رسم إطار ثانٍ فوقها */
        const __vp = { promptText: __talkPrompt.slice(0,1400), ratio: '720:1280', quality: 'fast', durationSeconds: __tcDur, token: authGet('aiapp_auth_token'), imageBase64: __cartoonB64, imageMime: __cartoonMime, keepPhoto: true, confirmed: true }; /* v-talkchar-confirm: الموافقة سبقت (omranTalkPriceCheck) فلا سؤال ثانٍ ولا عند الإعادة */
        let __op = null, __verr = '', __vra = 0;
        for(let __a = 0; __a < 2 && !__op; __a++){
          const __r = await postWithConfirm('/api/video?action=veo-create', __vp, __runCtl.signal); /* v-talkchar-confirm: 428 = سؤال الخصم مرّة ثمّ confirmed:true (كان fetch خامًا فـ«⚠️ confirm_required» لكلّ غير المالك) */
          const __d = await __r.json().catch(()=>({}));
          if(__r.ok && __d.op){ __op = __d.op; }
          else { omranChatVidNoRetry(__runCtl, __r); __verr = (__d && __d.error) || ('HTTP ' + __r.status); __vra = (__d && __d.retryAfter) || 0; if(__verr === 'auth_required' || __verr === 'points_insufficient' || __verr === 'video_cooldown' || __r.status === 428 || __d.retryable === false) break; if(__a === 0){ await new Promise(r=>setTimeout(r,6000)); omranChatVidNoRetry(__runCtl); } } /* المهلة والنقاط والإلغاء بلا إعادة (ولا تأكيد ثانٍ). v-lock-chatvid (المراجعة الثانية): ولا 2xx بلا op (مهمّة قُبلت وخُصمت) ولا دور مقطوع */
        }
        if(!__op){
          if(__verr === 'auth_required') throw new Error(omranAttachT('axAttachVidLogin', 'سجّل الدخول أولًا عشان أسوي لك الفيديو.', 'Please log in first to create videos.'));
          if(__verr === 'points_insufficient') throw new Error(omranVideoCodeText(__verr) || omranAttachT('axAttachTcNoBalance', 'رصيدك غير كافٍ لإنشاء فيديو ناطق.', 'Not enough balance for a talking video.'));
          if(__verr === 'HTTP 428') throw Object.assign(new Error(t('vidCancelled')), { __note: true }); throw new Error(omranVideoCodeText(__verr, __vra) || __verr);
        }
        let __vurl = null; const __vt0 = Date.now();
        while(!__vurl){
          const __sd = await omranChatVidPoll(__run, '/api/video?action=veo-status&op=' + encodeURIComponent(__op), 6000, __vt0, 6*60*1000); /* v-lock-chatvid (cli-chat-attach-1): الحارسان لا يقطعان الفيديو المخصوم، والعثرة تُعاد */
          if(__sd.status === 'SUCCEEDED'){ __vurl = Array.isArray(__sd.output) ? __sd.output[0] : __sd.output; } else if(__sd.error === 'unavailable') throw new Error(t('svcPaused')); // v-credit-out: الخادم سوّى التذكرة وردّ النقاط — لا انتظار ٦ دقائق
          else if(__sd.status === 'FAILED'){ let __fr = __sd.failure || ''; if(__sd.failureCode === 'safety' || /moderation|SAFETY|filtered|content did not pass/i.test(__fr)){ __fr = omranAttachT('axAttachTcSafety', 'الرقابة رفضت المحتوى — جرّب صورة ثانية', 'Content rejected by safety filters — try another photo'); } throw new Error(omranAttachT('axAttachVidFailed', 'فشل إنشاء الفيديو', 'Video generation failed') + (__fr?(' — '+__fr):'')); }
          else { chatPhase('🎬', omranAttachT('axAttachTcAnimatingShort', 'جاري تحريك الشخصية بصوت…', 'Animating with voice…') + ' ' + (__sd.status || ''), thinkingDiv); }
        }
        cur.messages.push({ role:'assistant', content:'🎬 ' + omranAttachT('axAttachTcReady', 'شخصيتك الكرتونية تتكلم بصوت جاهزة ✅ (الرابط صالح ٢٤ ساعة — نزّله عشان يظل عندك)', 'Your talking cartoon character (with voice) is ready ✅ (link valid 24h — download it to keep it)'), attachments:[{ name:'talking-character.mp4', isVideo:true, url:__vurl }] });
        if(window.autoSaveVideo) window.autoSaveVideo(__vurl);
      }catch(e){
        if(e && e.name === 'AbortError'){ if(__run.timedOut || e.__cut) cur.messages.push(omranStopMsg('', true)); } else { cur.messages.push({ role:'assistant', content:(e && e.__note) ? String(e.message) : '⚠️ ' + __friendlyErr(e) }); } /* v-lock-chatvid (cli-chat-attach-1): قطع الحارس (لا زرّ الإيقاف) أو 2xx بلا op (__cut، omranChatVidNoRetry) = سطر المهلة لا صمت */
      }
      cur.lastMsgWasImageEdit = false;
      renderAll(); saveState();
      return;
    
}
/* v-send-split: فيديو من المحادثة — كانت فرعًا داخل __sendPromptCore (سطوره كما هي). تقرأ ما يلزمها من حالة الإرسال ولا تعيد تعيينه؛
   «return» فيها ينهي الإرسال كما كان، ونهايتها بلا return تعيد __SEND_FALLTHRU فيكمل __sendPromptCore بعد الفرع. */
async function __sendRouteVideo({ __animateRe, __explodedTurn, __friendlyErr, __run, __runCtl, __srcImg, __vidSrc, cur, renderAll, text, thinkingDiv }){
      chatPhase('🎬', omranAttachT('axAttachVidCreating', 'جاري إنشاء الفيديو… قد يستغرق ١–٣ دقائق', 'Creating video… this can take 1–3 minutes'), thinkingDiv);
      try{
        const __vp = { promptText: text.slice(0, 900), duration: 5, ratio: '1280:720', token: authGet('aiapp_auth_token') }; if(__explodedTurn) __vp.fx = 'exploded'; /* v-chat-exploded: بلا صورة تصل يرفضه الخادم قبل الخصم — لا فيديو نصّيّ لكلمة «فكّكه» */
        if(__vidSrc && __vidSrc.b64 && (__srcImg || __explodedTurn || __animateRe.test(text) || /منها|عليها|الصورة|صورتي|this image|the image|it/i.test(text))){
          // Runway requires w/h ratio 0.5–2: pad the image if needed
          try{
            const __fixed = await new Promise((resolve) => {
              const __im = new Image();
              __im.onload = () => {
                /* v-video-photo-identity: النسبة كانت عرضيّة ثابتة، فالمحرّك يقصّ صورة الجوّال الطوليّة من
                   وسطها ويضيع الرأس — الطوليّة والمربّعة ⇒ ٩:١٦، والعرضيّة ⇒ ١٦:٩. */
                __vp.ratio = (__im.height >= __im.width) ? '720:1280' : '1280:720';
                const __r2 = __im.width / __im.height;
                if(__r2 >= 0.5 && __r2 <= 2) return resolve(null);
                let __cw = __im.width, __ch = __im.height;
                if(__r2 < 0.5) __cw = Math.ceil(__im.height * 0.52); else __ch = Math.ceil(__im.width * 0.52);
                const __c = document.createElement('canvas');
                __c.width = __cw; __c.height = __ch;
                const __x = __c.getContext('2d');
                __x.fillStyle = '#000'; __x.fillRect(0, 0, __cw, __ch);
                __x.drawImage(__im, Math.round((__cw - __im.width) / 2), Math.round((__ch - __im.height) / 2));
                resolve(__c.toDataURL('image/jpeg', 0.85).split(',')[1]);
              };
              __im.onerror = () => resolve(null);
              __im.src = 'data:' + (__vidSrc.mime || 'image/png') + ';base64,' + __vidSrc.b64;
            });
            if(__fixed){ __vidSrc.b64 = __fixed; __vidSrc.mime = 'image/jpeg'; }
          }catch(e){ __swallow(e, "misc:app-09-attach#17"); }
          __vp.imageBase64 = __vidSrc.b64;
          __vp.imageMime = __vidSrc.mime;
          /* v-video-first-frame: «حرّكها» وحدها (بلا مشهد ولا وصف) = حرّك الصورة كما هي — صورتك نفسها أوّل إطار، لا إطار
             مرسوم (أدقّ ما يكون وبلا كلفة). كلمة مشهد واحدة («حرّكها وهي ترقص في السوق») = يُبنى أوّل إطار بوجهك فيه. */
          const __ANIM_ONLY_RE = /^(?:[وف]?(?:حرك|حرّك)\S*|animate\S*|خل|خلي|خلّي|خلها|خلّها|خليها|خلّيها|خله|خليه|ابيها|أبيها|ابغاها|أبغاها|اريدها|أريدها|اجعلها|سوها|سوّها|سويها|سوّيها|حولها|حوّلها|تتحرك|تتحرّك|يتحرك|متحرك[ةه]?|متحرّك[ةه]?|مقطع|كليب|لفيديو|شوي|شوية|سوي|سوّي|سويلي|سوّيلي|سولي|اعمل|اصنع|فيديو|ڤيديو|video|لي|منها|من|هذي|هذه|هذا|هاي|الصور[ةه]|صورتي|هالصور[ةه]|this|the|image|photo|picture|it|please|لو|سمحت|ممكن|تكفى|بليز)$/i;
          __vp.keepPhoto = String(text || '').split(/[\s،,.!؟?()"'«»:؛\-]+/).filter(Boolean).every(function(w){ return __ANIM_ONLY_RE.test(w); }); if(__explodedTurn) __vp.keepPhoto = true; /* v-chat-exploded: صورته نفسها أوّل إطار بلا رسم ولا صورة وسيطة؛ الأمر والمدّة (٥ث) على الخادم، وسؤال الخصم نفسه */
        }
        let __vid = null, __verr = '', __vra = 0;
        for(let __a = 0; __a < 2 && !__vid; __a++){
          // v405: postWithConfirm يتعامل مع 428 confirm_required (تأكيد التكلفة) بدل خطأ خام
          const __r = await postWithConfirm('/api/video-create', __vp);
          const __d = await __r.json().catch(() => ({}));
          if(__r.ok && __d.id){ __vid = __d.id; }
          else {
            omranChatVidNoRetry(__runCtl, __r); __verr = (__d && __d.error) || ('HTTP ' + __r.status); __vra = (__d && __d.retryAfter) || 0; /* v-lock-chatvid (cli-chat-attach-1، المراجعة الثانية): دور مقطوع أو 2xx بلا معرّف (مهمّة قُبلت وخُصمت) = لا إعادة عمياء */
            if(__verr === 'auth_required' || __verr === 'daily_limit_reached' || __verr === 'video_cooldown' || __verr === 'points_insufficient' || __r.status === 428 || __d.retryable === false) break; if(__r.__omApproved) __vp.confirmed = true; /* v-chat-video-cooldown: المهلة والنقاط وإلغاء التأكيد والرفض الدائم لا يُعاد طلبها بعد ٦ ث؛ والإعادة بالموافقة نفسها (v-talkchar-confirm: كانت تفتح نافذة السعر ثانيةً). v-lock-chatvid (cli-chat-attach-5): الموافقة إن وُجدت فقط — فشل قبل سؤال السعر (500 retryable، 502/504) كان يُعاد بـconfirmed:true فيخصم الخادم بلا أن يرى المستخدم السعر */
            if(__a === 0){ await new Promise(r => setTimeout(r, 6000)); omranChatVidNoRetry(__runCtl); } // v-lock-chatvid: قطعٌ أثناء الانتظار = لا إعادة بلا إشارة
          }
        }
        if(!__vid){
          if(__verr === 'auth_required') throw new Error(omranAttachT('axAttachVidLogin', 'سجّل الدخول أولًا عشان أسوي لك الفيديو.', 'Please log in first to create videos.'));
          if(__verr === 'daily_limit_reached') throw new Error(omranAttachT('axAttachVidDaily', 'وصلت حد الفيديوهات اليومي، جرّب بكرة.', 'Daily video limit reached, try again tomorrow.'));
          if(__verr === 'HTTP 428') throw Object.assign(new Error(t('vidCancelled')), { __note: true }); throw new Error(omranVideoCodeText(__verr, __vra) || __verr); /* v-chat-video-cooldown: ألغى المستخدم التأكيد = سطر «أُلغي — لم تُخصم نقاط» بلا ⚠️ (بلا ردّ = فقاعة تشخيص finally) */
        }
        let __vurl = null;
        const __vt0 = Date.now();
        while(!__vurl){
          const __sd = await omranChatVidPoll(__run, '/api/video-status?id=' + encodeURIComponent(__vid), 5000, __vt0, 6 * 60 * 1000); /* v-lock-chatvid (cli-chat-attach-1): الحارسان لا يقطعان الفيديو المخصوم، والعثرة تُعاد */
          if(__sd.status === 'SUCCEEDED'){ __vurl = Array.isArray(__sd.output) ? __sd.output[0] : __sd.output; } else if(__sd.error === 'unavailable') throw new Error(t('svcPaused')); // v-credit-out: الخادم سوّى التذكرة وردّ النقاط — لا انتظار ٦ دقائق
          else if(__sd.status === 'FAILED'){ let __fr = __sd.failure || ''; if(/moderation|SAFETY|content did not pass/i.test(__fr)){ __fr = omranAttachT('axAttachVidSafety', 'الرقابة رفضت المحتوى — جرّب وصفًا أهدأ أو شِل صورة الشخص', 'Content rejected by safety filters — try a calmer description or remove the person photo'); } throw new Error(omranAttachT('axAttachVidFailed', 'فشل إنشاء الفيديو', 'Video generation failed') + (__fr ? (' — ' + __fr) : '')); }
          else { chatPhase('🎬', omranAttachT('axAttachVidCreatingShort', 'جاري إنشاء الفيديو…', 'Creating video…') + ' ' + (__sd.status || ''), thinkingDiv); }
        }
        cur.messages.push({ role: 'assistant', content: '🎬 ' + omranAttachT('axAttachVidReady', 'فيديوك جاهز ✅ (الرابط صالح ٢٤ ساعة — نزّله عشان يظل عندك)', 'Your video is ready ✅ (link valid 24h — download it to keep it)'), attachments: [{ name: 'video.mp4', isVideo: true, url: __vurl }] });
        if(window.autoSaveVideo) window.autoSaveVideo(__vurl);
      }catch(e){
        if(e && e.name === 'AbortError'){ if(__run.timedOut || e.__cut) cur.messages.push(omranStopMsg('', true)); } else { /* v-lock-chatvid (cli-chat-attach-1): قطع الحارس (لا زرّ الإيقاف) أو 2xx بلا معرّف (__cut، omranChatVidNoRetry) = سطر المهلة لا صمت */
          cur.messages.push({ role: 'assistant', content: (e && e.__note) ? String(e.message) : '⚠️ ' + __friendlyErr(e) });
        }
      }
      cur.lastMsgWasImageEdit = false;
      renderAll(); saveState();
      return;
    
}
/* v-send-split: تعديل صورة أو تطويرها — كانت فرعًا داخل __sendPromptCore (سطوره كما هي). تقرأ ما يلزمها من حالة الإرسال ولا تعيد تعيينه؛
   «return» فيها ينهي الإرسال كما كان، ونهايتها بلا return تعيد __SEND_FALLTHRU فيكمل __sendPromptCore بعد الفرع. */
async function __sendRouteImageEdit({ __IMG_ELEVATE, __IMG_UPGRADE, __IMG_UPGRADE_SRC, __friendlyErr, __runCtl, __showImgLoading, __srcImg, chatStatus, cur, imageAttachments, renderAll, text, thinkingDiv }){
      __showImgLoading(thinkingDiv, (__IMG_UPGRADE || __IMG_ELEVATE) ? 'جاري تطوير الصورة…' : 'جاري تعديل الصورة…', (__IMG_UPGRADE || __IMG_ELEVATE) ? 'Improving the image…' : 'Editing image…', 'stEditImage');
      const __upgSrc = (!__srcImg && (__IMG_UPGRADE || __IMG_ELEVATE) && !(cur.lastEditedImage && cur.lastEditedImage.b64)) ? __IMG_UPGRADE_SRC : null;
      const __b64 = __srcImg ? ((__srcImg.dataUrl || '').split(',')[1] || '') : (__upgSrc ? ((__upgSrc.dataUrl || '').split(',')[1] || '') : ((cur.lastEditedImage && cur.lastEditedImage.b64) || ''));
      const __mime = __srcImg ? (__srcImg.mime || 'image/png') : (__upgSrc ? (__upgSrc.mime || 'image/png') : ((cur.lastEditedImage && cur.lastEditedImage.mime) || 'image/png'));
      const __isNewImageSource = !!(__srcImg && !__srcImg._fromMemory);
      /* 🖼️ v-img-format: تحويل الصيغة محلّيًّا قبل أيّ محرّك — الصورة نفسها بلا تغيير، وتصير مصدر التعديل التالي */
      const __fmtReq = __b64 ? __imgFormatIntent(text) : null;
      if(__fmtReq){
        const __fmtName = (f) => (f === 'jpeg' ? 'JPG' : String(f || '').toUpperCase());
        const __fmtExt = (f) => (f === 'jpeg' ? 'jpg' : f);
        const __guessNote = (f) => (__fmtReq.guess && f ? '\n' + t('imgConvertGuess').replace('{word}', __fmtReq.guess).replace('{fmt}', __fmtName(f)) : '');
        if(!__fmtReq.fmt){
          cur.messages.push({ role:'assistant', content:t('imgConvertAsk') });
        } else if(__mime === 'image/' + __fmtReq.fmt){
          cur.messages.push({ role:'assistant', content:t('imgConvertSame').replace('{fmt}', __fmtName(__fmtReq.fmt)) + __guessNote(__fmtReq.fmt), attachments:[{ name:'image.' + __fmtExt(__fmtReq.fmt), isImage:true, mime:__mime, dataUrl:'data:' + __mime + ';base64,' + __b64 }] });
        } else {
          try{
            const __cvUrl = await __omranConvertImageFormat(__b64, __mime, __fmtReq.fmt), __cvMime = 'image/' + __fmtReq.fmt;
            cur.messages.push({ role:'assistant', content:t('imgConvertDone').replace('{fmt}', __fmtName(__fmtReq.fmt)) + __guessNote(__fmtReq.fmt), attachments:[{ name:'image.' + __fmtExt(__fmtReq.fmt), isImage:true, mime:__cvMime, dataUrl:__cvUrl }] });
            cur.lastEditedImage = { b64:__cvUrl.split(',')[1] || '', mime:__cvMime };
          }catch(e){ __swallow(e, 'img:format'); cur.messages.push({ role:'assistant', content:t('imgConvertFail') }); }
        }
        cur.lastMsgWasImageEdit = true;
        thinkingDiv && thinkingDiv.remove();
        renderAll(); saveState(); return;
      }
      // 🏠 v682: مسار الديكور — صوّر غرفتك والذكاء يولّد ٤ أساليب مختلفة
      const __decorRe = /(?:ديكور|ديكو|décor|decor|تصميم\s*داخلي|interior\s*design|غير\s*(?:شكل|الشكل|الغرفة|البيت|المكان|الطابع)|حسّن\s*(?:الغرفة|البيت|المكان|الديكور)|رتّب\s*الغرفة|تزيين|أثاث\s*جديد|اقتراح\s*(?:ديكور|أثاث)|غرفتي\s*(?:غير|حسّن|بدّل)|بيتي\s*(?:غير|حسّن))/i;
      if(__decorRe.test(text) && __b64){
        // v684: أساليب ذكية تتغير حسب نوع المكان — مطعم، كوفي، محل، غرفة، مكتب، إلخ
        const __spaceStyles = {
          restaurant: [
            { ar:'عصري راقي',    en:'Modern Fine Dining', prompt:'Redesign this restaurant interior in a sleek MODERN FINE DINING style: dark moody palette, statement lighting pendants, marble tables, upholstered chairs, dramatic wall art. Keep layout identical. Photorealistic architectural render.' },
            { ar:'شعبي أصيل',   en:'Traditional Folk',   prompt:'Redesign this restaurant interior in a warm TRADITIONAL FOLK style: exposed brick walls, wooden beams, lanterns, arabesque tiles, rich rugs, authentic regional crafts. Keep layout identical. Photorealistic architectural render.' },
            { ar:'مفهومي فني',  en:'Artistic Concept',   prompt:'Redesign this restaurant as an ARTISTIC CONCEPT space: bold accent wall mural, eclectic art pieces, industrial metal + reclaimed wood, Edison-bulb pendants, vibrant color pops. Keep layout identical. Photorealistic architectural render.' },
            { ar:'فاخر رسمي',   en:'Luxury Formal',      prompt:'Redesign this restaurant in a LUXURY FORMAL style: gold-framed panels, crystal chandeliers, velvet booth seating, marble floors, fresh flowers, white-tablecloth ambiance. Keep layout identical. Photorealistic architectural render.' },
          ],
          cafe: [
            { ar:'صناعي دافئ',   en:'Industrial Warm',    prompt:'Redesign this cafe in an INDUSTRIAL WARM style: exposed brick, steel pipes, Edison bulbs, reclaimed wood bar, chalkboard menu, leather stools, earthy tones. Keep layout identical. Photorealistic architectural render.' },
            { ar:'بوهيمي نباتي', en:'Boho Botanical',     prompt:'Redesign this cafe in a BOHEMIAN BOTANICAL style: lush hanging plants, rattan furniture, macramé wall art, terracotta pots, warm earth palette, cozy nooks with cushions. Keep layout identical. Photorealistic architectural render.' },
            { ar:'اسكندنافي',    en:'Scandinavian',       prompt:'Redesign this cafe in a SCANDINAVIAN style: white walls, light birch wood, minimalist furniture, hygge warmth, simple pendant lights, functional beauty. Keep layout identical. Photorealistic architectural render.' },
            { ar:'كلاسيك فرنسي','en':'French Classic',    prompt:'Redesign this cafe in a FRENCH CLASSIC style: marble bistro tables, bentwood chairs, brass fixtures, mint-green accents, vintage posters, parisian charm. Keep layout identical. Photorealistic architectural render.' },
          ],
          clothing: [
            { ar:'بوتيك فاخر',   en:'Luxury Boutique',   prompt:'Redesign this clothing store as a LUXURY BOUTIQUE: ivory walls with gold trim, crystal display fixtures, velvet hangers, dramatic accent lighting, marble floors, elegant minimalism. Keep layout identical. Photorealistic architectural render.' },
            { ar:'عصري شبابي',  en:'Modern Youth',       prompt:'Redesign this clothing store in a MODERN YOUTH style: bold graphic murals, industrial pipe racks, neon accents, poured concrete floors, street-art vibes, social-media-worthy displays. Keep layout identical. Photorealistic architectural render.' },
            { ar:'بسيط أنيق',   en:'Clean Chic',         prompt:'Redesign this clothing store in a CLEAN CHIC style: all-white display walls, floating racks, spotlighting, neutral warm wood floors, glass display cases, uncluttered premium feel. Keep layout identical. Photorealistic architectural render.' },
            { ar:'تراثي حرفي',  en:'Heritage Artisan',   prompt:'Redesign this clothing store in a HERITAGE ARTISAN style: warm aged wood shelving, brass fixtures, embroidered display fabrics, traditional patterns as wall art, warm amber lighting. Keep layout identical. Photorealistic architectural render.' },
          ],
          bedroom: [
            { ar:'رومانسي',     en:'Romantic',           prompt:'Redesign this bedroom in a ROMANTIC style: soft pink/blush tones, draped canopy bed, plush pillows, warm fairy lights, floral wallpaper accent wall, velvet textures. Keep layout identical. Photorealistic architectural render.' },
            { ar:'فاخر',        en:'Luxury',             prompt:'Redesign this bedroom in a LUXURY style: upholstered headboard, silk bedding, crystal chandelier, mirrored wardrobe, thick carpet, rich cream and gold palette. Keep layout identical. Photorealistic architectural render.' },
            { ar:'اسكندنافي',   en:'Scandinavian',       prompt:'Redesign this bedroom in a SCANDINAVIAN style: white and light wood, linen bedding, simple pendant lights, plants, hygge warmth, clean uncluttered surfaces. Keep layout identical. Photorealistic architectural render.' },
            { ar:'صناعي عصري', en:'Industrial Modern',   prompt:'Redesign this bedroom in an INDUSTRIAL MODERN style: exposed concrete, steel frame bed, dark palette with warm wood accents, Edison bulbs, bold abstract art. Keep layout identical. Photorealistic architectural render.' },
          ],
          office: [
            { ar:'إبداعي ملوّن', en:'Creative Colorful',  prompt:'Redesign this office in a CREATIVE COLORFUL style: accent walls in bold colors, collaborative open zones, art-filled walls, mix of seating types, energizing vibrant palette. Keep layout identical. Photorealistic architectural render.' },
            { ar:'تنفيذي فاخر', en:'Executive Luxury',    prompt:'Redesign this office in an EXECUTIVE LUXURY style: dark wood paneling, leather furniture, statement desk, brass fixtures, library shelves, commanding authoritative feel. Keep layout identical. Photorealistic architectural render.' },
            { ar:'بيوفيليك',    en:'Biophilic',           prompt:'Redesign this office in a BIOPHILIC style: abundant indoor plants, natural wood, green living wall, natural light maximized, calming earth tones, nature-inspired textures. Keep layout identical. Photorealistic architectural render.' },
            { ar:'بسيط مركّز', en:'Minimalist Focus',    prompt:'Redesign this office in a MINIMALIST FOCUS style: white walls, sleek standing desks, hidden cables, acoustic panels, distraction-free environment, monochrome with one accent color. Keep layout identical. Photorealistic architectural render.' },
          ],
          living: [
            { ar:'عصري',        en:'Modern',             prompt:'Redesign this living room in a MODERN style: sectional sofa, geometric rug, statement pendant light, clean lines, neutral palette with one bold accent, gallery wall. Keep layout identical. Photorealistic architectural render.' },
            { ar:'فاخر',        en:'Luxury',             prompt:'Redesign this living room in a LUXURY style: velvet sofa, crystal chandelier, marble coffee table, gold accents, large artwork, layered textures, sophisticated palette. Keep layout identical. Photorealistic architectural render.' },
            { ar:'عربي خليجي', en:'Gulf Arabic',         prompt:'Redesign this living room in a GULF ARABIC style: ornate carved plasterwork, majlis floor seating with cushions, Persian rug, brass lanterns, warm jewel tones, arabesque patterns. Keep layout identical. Photorealistic architectural render.' },
            { ar:'اسكندنافي',   en:'Scandinavian',       prompt:'Redesign this living room in a SCANDINAVIAN style: white walls, light oak flooring, hygge cozy textiles, simple sofa, floor lamp, plants, calm natural palette. Keep layout identical. Photorealistic architectural render.' },
          ],
        };
        // كشف نوع المكان من النص
        const __spaceMap = [
          [/مطعم|restaurant|dining|مأكل|أكل/i, 'restaurant'],
          [/كوفي|قهوه|قهوة|كافيه|café|cafe|coffee/i, 'cafe'],
          [/محل\s*ملابس|بوتيك|ملابس|boutique|cloth|fashion|store/i, 'clothing'],
          [/غرفة\s*نوم|نوم|bedroom|sleeping/i, 'bedroom'],
          [/مكتب|office|عمل|work/i, 'office'],
          [/غرفة\s*(?:جلوس|معيشة|استقبال)|صالة|living|salon/i, 'living'],
        ];
        let __spaceKey = null;
        for(const __sm of __spaceMap){ if(__sm[0].test(text)){ __spaceKey = __sm[1]; break; } }
        const __decorStyles = __spaceKey ? __spaceStyles[__spaceKey] : [
          { ar:'عصري',        en:'Modern',         prompt:'Redesign this space with MODERN interior design: clean lines, neutral palette, contemporary furniture, ambient lighting. Keep layout identical. Photorealistic architectural render.' },
          { ar:'فاخر',        en:'Luxury',         prompt:'Redesign this space with LUXURY interior design: rich marble, gold accents, velvet, crystal lighting, jewel tones. Keep layout identical. Photorealistic architectural render.' },
          { ar:'بسيط',        en:'Minimalist',     prompt:'Redesign this space with MINIMALIST interior design: white walls, essential furniture, natural light, wood tones, zero clutter. Keep layout identical. Photorealistic architectural render.' },
          { ar:'عربي كلاسيك','en':'Classic Arabic', prompt:'Redesign this space with CLASSIC ARABIC interior design: mashrabiya patterns, mosaic tiles, lanterns, arabesque details, warm jewel colors. Keep layout identical. Photorealistic architectural render.' },
        ];
        const __spaceName = __spaceKey ? ({restaurant:'المطعم',cafe:'الكوفي',clothing:'المحل',bedroom:'غرفة النوم',office:'المكتب',living:'الصالة'}[__spaceKey]||'المكان') : 'المكان';
        // ضغط الصورة لـ 800px مرة واحدة
        const __decCmp = await new Promise(function(r4){
          const __di = new Image();
          __di.onload = function(){
            const __ms = 800, __sc = Math.min(1, __ms / Math.max(__di.naturalWidth||1, __di.naturalHeight||1));
            const __dc = document.createElement('canvas');
            __dc.width = Math.round((__di.naturalWidth||__ms)*__sc);
            __dc.height = Math.round((__di.naturalHeight||__ms)*__sc);
            __dc.getContext('2d').drawImage(__di,0,0,__dc.width,__dc.height);
            r4({ b64: __dc.toDataURL('image/jpeg',0.82).split(',')[1], mime:'image/jpeg' });
          };
          __di.onerror = function(){ r4({ b64:__b64, mime:__mime }); };
          __di.src = 'data:' + __mime + ';base64,' + __b64;
        });
        const __decorLabel = lang==='ar' ? ('🏠 أولّد لك ٤ أساليب لـ'+__spaceName+' — انتظر لحظة…') : '🏠 Generating 4 tailored decor styles — please wait…';
        if(thinkingDiv) thinkingDiv.querySelector && (thinkingDiv.querySelector('[data-phase]') || thinkingDiv).textContent !== undefined && chatPhase('🏠', lang==='ar' ? __decorLabel : __decorLabel, thinkingDiv);
        let __dOk = 0, __dErr = ''; for(let __di2 = 0; __di2 < __decorStyles.length; __di2++){ /* v-img-fail-say: عدّاد النجاح وآخر رمز فشل */
          const __ds = __decorStyles[__di2];
          chatPhase('🏠', (lang==='ar' ? ('جاري توليد النمط ' + __ds.ar + ' (' + (__di2+1) + '/4)…') : ('Generating ' + __ds.en + ' style (' + (__di2+1) + '/4)…')), thinkingDiv);
          try{
            const __dRes = await fetch('/api/maha-image', {
              method:'POST', headers:{'Content-Type':'application/json'},
              signal: __runCtl.signal,
              body: JSON.stringify({ prompt: __ds.prompt, editImageBase64: __decCmp.b64, editMimeType: __decCmp.mime, token: authGet('aiapp_auth_token'), guestId: window.getGuestId() })
            });
            const __dData = await __dRes.json().catch(()=>({}));
            if(!__dRes.ok || !__dData.imageBase64){ __dErr = __dData.error || __dRes.status; if(__dRes.status === 402 || (__dData.retryable === false && __dRes.status !== 422)) break; } else { /* v-img-fail-say: ردّ نهائيّ (النقاط، أو فشل بلا إعادة) لا يُكرَّر مع الأنماط الباقية؛ 422 «لم تتغيّر» تخصّ نمطها */
              const __dMime = __dData.mimeType || 'image/jpeg'; __dOk++;
              cur.messages.push({ role:'assistant', content: (lang==='ar' ? ('نمط ' + __ds.ar) : (__ds.en + ' Style')), attachments:[{ name:'decor-'+__ds.en.toLowerCase()+'.jpg', isImage:true, mime:__dMime, dataUrl:'data:'+__dMime+';base64,'+__dData.imageBase64 }] });
              cur.lastEditedImage = { b64: __dData.imageBase64, mime: __dMime };
              // v683: احفظ كل أسلوب حتى يقدر المستخدم يعدّل على أي واحد منها لاحقاً
              if(!cur.decorHistory) cur.decorHistory = {};
              cur.decorHistory[__ds.ar] = { b64: __dData.imageBase64, mime: __dMime };
              renderAll(); saveState();
            }
          }catch(e){ if(e && e.name === 'AbortError') return; __swallow(e, 'decor:'+__ds.en); }
        }
        if(!__dOk){ cur.messages.push({ role:'assistant', content: omranImgFailLine(__dErr) }); renderAll(); saveState(); return; } cur.lastMsgWasImageEdit = true; /* v-img-fail-say: بلا صورة لا «اختر النمط» */
        // تلميح للمستخدم بعد الانتهاء
        cur.messages.push({ role:'assistant', content: lang==='ar'
          ? 'اختر النمط الي أعجبك واكتب مثلاً: «عدّل النمط الفاخر وخلّ الأرضية بيج» — وسأطبّق تعديلك عليه فوراً.'
          : 'Pick a style and say e.g. "refine the luxury style with beige floors" — I will apply your changes to that exact result.' });
        renderAll(); saveState();
        return;
      }
      // 🏠 v683: تعديل على أسلوب ديكور محدد من النتائج السابقة
      if(cur.decorHistory && text){
        const __styleNames = { 'عصري':'عصري','عصرى':'عصري','فاخر':'فاخر','بسيط':'بسيط','عربي':'عربي كلاسيك','عربي كلاسيك':'عربي كلاسيك','classic':'عربي كلاسيك','modern':'عصري','luxury':'فاخر','minimalist':'بسيط' };
        const __refineRe = /(?:عدّل|عدل|غيّر|غير|حسّن|حسن|طوّر|طور|خذ|اشتغل\s+على|استخدم)\s+(?:ال)?نمط\s+(\S+)|(?:النمط|الأسلوب|الستايل)\s+ال?(\S+)\s+(?:عدّل|غيّر|حسّن)/i;
        const __rm = __refineRe.exec(text);
        const __rawStyle = __rm ? (__rm[1]||__rm[2]||'').replace(/[،,.؟?!]/g,'').trim().toLowerCase() : '';
        const __mappedStyle = __rawStyle ? (__styleNames[__rawStyle] || Object.keys(cur.decorHistory).find(k => k.includes(__rawStyle) || __rawStyle.includes(k.replace(' كلاسيك',''))) || '') : '';
        const __refSrc = __mappedStyle ? cur.decorHistory[__mappedStyle] : null;
        if(__refSrc){
          chatPhase('🏠', lang==='ar' ? ('جاري تعديل النمط '+__mappedStyle+'…') : 'Refining decor style…', thinkingDiv);
          const __refCmp = await new Promise(function(r5){
            const __ri = new Image();
            __ri.onload = function(){
              const __ms5=800,__sc5=Math.min(1,__ms5/Math.max(__ri.naturalWidth||1,__ri.naturalHeight||1));
              const __rc=document.createElement('canvas');__rc.width=Math.round((__ri.naturalWidth||__ms5)*__sc5);__rc.height=Math.round((__ri.naturalHeight||__ms5)*__sc5);
              __rc.getContext('2d').drawImage(__ri,0,0,__rc.width,__rc.height);r5({b64:__rc.toDataURL('image/jpeg',0.82).split(',')[1],mime:'image/jpeg'});
            };__ri.onerror=function(){r5(__refSrc);}; __ri.src='data:'+__refSrc.mime+';base64,'+__refSrc.b64;
          });
          try{
            const __refEdit = text.replace(__refineRe,'').trim() || text;
            const __refRes = await fetch('/api/maha-image',{method:'POST',headers:{'Content-Type':'application/json'},signal:__runCtl.signal,
              body:JSON.stringify({prompt:'Apply this change to the room decor: '+__refEdit+'. Keep the same overall style and room layout, only apply the specific requested change.',editImageBase64:__refCmp.b64,editMimeType:__refCmp.mime,token:authGet('aiapp_auth_token'),guestId:window.getGuestId()})});
            const __refData=await __refRes.json().catch(()=>({}));
            if(__refRes.ok&&__refData.imageBase64){
              const __refMime=__refData.mimeType||'image/jpeg';
              cur.decorHistory[__mappedStyle]={b64:__refData.imageBase64,mime:__refMime};
              cur.lastEditedImage={b64:__refData.imageBase64,mime:__refMime};
              cur.lastMsgWasImageEdit=true;
              cur.messages.push({role:'assistant',content:(lang==='ar'?'نمط '+__mappedStyle+' — بعد التعديل':'After edit — '+__mappedStyle),attachments:[{name:'decor-refined.jpg',isImage:true,mime:__refMime,dataUrl:'data:'+__refMime+';base64,'+__refData.imageBase64}]});
              renderAll();saveState();return;
            }
          }catch(e){if(e&&e.name==='AbortError')return;__swallow(e,'decor:refine');}
        }
      }
      // 🪪 v-tidy-card: صورة نموذج/بطاقة + «نفس المكتوب بس مرتب» → قراءة ثم رسم محلي مرتب
      if(__isNewImageSource && __b64 && __cardTidyIntent(text)){
        try{
          __showImgLoading(thinkingDiv, 'جاري قراءة النموذج…', 'Reading the card…');
          const __ceShr = await omranShrinkForEdit(__b64, __mime); /* v-edit-shrink */
          const __ceRes = await fetch('/api/tools?action=card-extract', {
            method:'POST', headers:{ 'Content-Type':'application/json' }, signal: __runCtl.signal,
            body: JSON.stringify({ imageBase64:__ceShr.b64, mimeType:__ceShr.mime, hint:String(text || '').slice(0, 300), token:authGet('aiapp_auth_token'), guestId:window.getGuestId() })
          });
          const __ceSpec = await __ceRes.json().catch(() => ({}));
          if(!__ceRes.ok || !Array.isArray(__ceSpec.rows) || !__ceSpec.rows.length){
            throw new Error(__ceSpec.error === 'unavailable' ? t('svcPaused') : (__ceSpec.message_ar || (__ceSpec.error === 'failed' ? imgErrFriendly('image_generation_failed', lang === 'ar') : '') || __ceSpec.error || ('HTTP ' + __ceRes.status))); /* v-provider-fail: رمز المزوّد بنصّ الواجهة لا نصّه الخام (سطر واحد: سقف __sendPromptCore) */
          }
          chatPhase('🪪', lang === 'ar' ? 'جاري رسم النموذج بخط مرتب…' : 'Redrawing the card neatly…', thinkingDiv);
          const __cardB64 = await renderTidyCardCanvas(__ceSpec, 'data:' + __mime + ';base64,' + __b64);
          cur.lastEditedImage = { b64: __cardB64, mime: 'image/png' };
          cur.lastMsgWasImageEdit = true;
          cur.messages.push({ role:'assistant', content:'', attachments:[{ name:'tidy-card.png', isImage:true, mime:'image/png', dataUrl:'data:image/png;base64,' + __cardB64 }] });
          renderAll(); saveState(); return;
        }catch(e){
          if(e && e.name === 'AbortError') return;
          cur.messages.push({ role:'assistant', content:'⚠️ ' + __friendlyErr(e) });
          renderAll(); saveState(); return;
        }
      }
      // ✍️ إذا الطلب كتابة نص/اسم على الصورة → نرسمه محليًا بخط سليم (بدون Gemini)
      const __writeIntentRe = /(اكتب|أكتب|حط\s+(?:لي\s+)?(?:اسمي|اسم|كلمة|نص)|(?:ضيف|أضف|اضف)\s+(?:لي\s+)?(?:اسمي|اسم|كلمة|نص)|write|put\s+(?:my\s+)?name|add\s+(?:the\s+)?text)/i;
      let __textSpec = window.__parseImageTextSpec ? window.__parseImageTextSpec(text) : { wantsText:__writeIntentRe.test(text), exactText:extractOverlayText(text), fontKey:'modern', color:'#ffffff', position:'bottom' };
      /* v-text-replace: «غير الكلام الى مبروك» / «خلي الكتابه مبروك» على صورة كتبنا عليها = نصّ جديد يحلّ محلّ القديم.
         على صورة المستخدم نفسها يبقى الطلب لمسار تبديل النصّ داخل التصميم. */
      if(!__textSpec.wantsText && !__textSpec.styleEdit && !__isNewImageSource && __textLayerOwnsImage(cur) && window.__imageTextReplace){
        const __rt = (window.__layerWordSwap && window.__layerWordSwap(text, cur.imageTextLayer.text)) || window.__imageTextReplace(text);
        if(__rt) __textSpec = window.__parseImageTextSpec('اكتب «' + __rt + '»');
      }
      const __styleOnly = __textSpec.styleEdit || (cur.imageTextLayer ? __textSpec.styleEditLoose : null);
      if(__styleOnly && cur.imageTextLayer){ __textSpec = Object.assign({}, __textSpec, { styleEdit: __styleOnly }); }
      /* v-merge-image-repair: main أضاف «احذف هذا الشي» لطبقة النصّ الوحيدة،
         وحلّ تعارض #798 أسقط منفّذه. لا نحذف بالتخمين: يعمل فقط إن كانت آخر
         صورة بالبصمة هي طبقتنا، فيرجع للأساس النظيف حرفيًّا. */
      if(__textSpec.removeText && __textLayerOwnsImage(cur)){
        const __l = cur.imageTextLayer, __lm = __l.baseMime || 'image/png';
        cur.lastEditedImage = { b64:__l.baseB64, mime:__lm };
        cur.imageTextLayer = null; cur.lastMsgWasImageEdit = true;
        cur.messages.push({ role:'assistant', content:'', attachments:[{ name:'edited.png', isImage:true, mime:__lm, dataUrl:'data:' + __lm + ';base64,' + __l.baseB64 }] });
        renderAll(); saveState(); return;
      }
      if(__textSpec.styleEdit && cur.imageTextLayer){ const __l=Object.assign({},cur.imageTextLayer); Object.keys(__textSpec.styleEdit).forEach(k=>{if(k!=='size'&&k!=='positionFlex'&&__textSpec.styleEdit[k])__l[k]=k==='position'?__textStylePos(__textSpec,text):__textSpec.styleEdit[k]}); /* v-text-flex: علَم المرونة من المحلّل، وإن غاب فالجانب بلا «وسط» مرن */ if(__textSpec.styleEdit.size) __l.scale=__textScale(__l.scale,__textSpec.styleEdit.size); try{const __outB64=await overlayTextOnImage(__l.baseB64,__l.baseMime,__l.text,__l.fontKey,__l.color,__l.position,__l.scale,__l.avoid);__l.outTail=__outB64.slice(-64);cur.imageTextLayer=__l;cur.lastEditedImage={b64:__outB64,mime:'image/png'};cur.lastMsgWasImageEdit=true;const __blk=/^(?:larger|large)$/.test(String(__textSpec.styleEdit.size||''))&&window.__textGrowBlocked; /* الجولة ٣: لا تكبير بلا تغطية وجه = مصارحة لا صورة صامتة */ cur.messages.push({role:'assistant',content:__blk?(omranAttachT('axAttachTextNoRoom', 'ما في مساحة أكبر هنا بدون ما يغطي الوجوه — تبيني أنقل الكتابة فوق أو تحت؟', 'There is no room to make it bigger here without covering faces — want me to move the text up or down?')):'' /* v671: بلا جملة فوق الصورة */,attachments:[{name:'edited.png',isImage:true,mime:'image/png',dataUrl:'data:image/png;base64,'+__outB64}]})}catch(e){cur.messages.push({role:'assistant',content:omranAttachT('axAttachTextStyleFail', 'تعذّر تعديل تنسيق الكتابة.', 'Could not update the text styling.')})} renderAll();saveState();return; }
      /* v-text-colors: «اكتب بخط صغير ومزخرف» بلا كتابة سابقة = لا نصّ نطبعه ولا تعديل نرسله للمولّد — نطلب النصّ نفسه. */
      if(__textSpec.styleOnlyWrite && !cur.imageTextLayer){
        cur.messages.push({ role:'assistant', content:(lang === 'ar'
          ? 'أكتبه لك على نفس الصورة بدون أي تغيير فيها — بس حدّد النص بين علامتي تنصيص، مثل: اكتب «عمران» بالأصفر في الأعلى.'
          : 'I will write it on the same image without altering it — put the exact text in quotes, e.g. write «Omran» in yellow at the top.') });
        cur.lastMsgWasImageEdit = true;
        renderAll(); saveState(); return;
      }
      if(__textSpec.wantsText){
        /* v-text-design: الذكاء يرى الصورة نفسها — مصغّرها يذهب مع طلب التأليف (عنوان + أسطر مشكولة عنها) أو وحده لكشف
           الوجوه والأشخاص فتبتعد عنها الكتابة. الصناديق تُحفظ في الطبقة فلا يُعاد النداء عند التنسيق أو الاستبدال. */
        const __layer0 = (!__isNewImageSource && __textLayerOwnsImage(cur)) ? cur.imageTextLayer : null;
        let __thumb = null;
        try{ __thumb = await omranShrinkForEdit(__layer0 ? __layer0.baseB64 : __b64, __layer0 ? (__layer0.baseMime || 'image/png') : __mime, 640, true); }catch(e){ __swallow(e, 'img:design-thumb'); }
        let __avoid = __layer0 && Array.isArray(__layer0.avoid) ? __layer0.avoid : null;
        const __layoutFetch = () => omranLayoutFetch(__runCtl.signal, { layoutOnly:true, imageBase64:__thumb.b64, imageMime:__thumb.mime, token:authGet('aiapp_auth_token'), guestId:window.getGuestId() })
          .then((d) => Array.isArray(d && d.avoid) ? d.avoid : []).catch((e) => { __swallow(e, 'img:design-layout'); return []; }); /* v-layout-timeout */
        /* مراجعة #805: الدعاء لا يمرّ بالتصميم فلا صناديق معه — يُكشف بالتوازي كالنصّ الحرفيّ */
        let __avoidP = (!__avoid && __thumb && (!__textSpec.autoAuthored || __textSpec.kind === 'prayer')) ? __layoutFetch() : Promise.resolve(__avoid);
        let __resolvedText = __textSpec.exactText;
        if(__resolvedText) __resolvedText = await omranSpellFix(__resolvedText); /* v-spell-quran */
        let __planVisual = ''; /* فكرة المشهد من مخطّط الدعاء — هدفٌ لـ«غير الخلفية» حين لا يسمّي المستخدم هدفًا */
        if(!__resolvedText && __textSpec.autoAuthored){
          try{
            const __planRes = await fetch('/api/maha-image', { method:'POST', headers:{'Content-Type':'application/json'}, signal:__runCtl.signal, body:JSON.stringify({ prayerRequest:String(__textSpec.prayerRequest || text).slice(0,800), textKind:__textSpec.kind, planPrayerOnly:true, wantDesign:true, designImageBase64:__thumb ? __thumb.b64 : undefined, designImageMime:__thumb ? __thumb.mime : undefined, textPosition:__textSpec.position, token:authGet('aiapp_auth_token'), guestId:window.getGuestId() }) });
            const __planData = await __planRes.json().catch(() => ({}));
            if(__planRes.ok && typeof __planData.authoredText === 'string') __resolvedText = __planData.authoredText.trim();
            if(__planRes.ok && typeof __planData.visualPrompt === 'string') __planVisual = __planData.visualPrompt.trim().slice(0, 300);
            if(__planRes.ok && Array.isArray(__planData.avoid)){ if(!__avoid) __avoid = __planData.avoid; }
            else if(__planRes.ok && !__avoid && __thumb && __textSpec.kind !== 'prayer') __avoidP = __layoutFetch(); /* تصميم فشل فرجع المخطّط الكلاسيكيّ بلا صناديق */
          }catch(e){ if(e && e.name === 'AbortError'){ __imgAbortNote(cur); renderAll(); saveState(); return; } }
        }
        try{ const __av = await __avoidP; if(!__avoid) __avoid = __av; }catch(e){ __swallow(e, 'img:design-layout-wait'); } if(__runCtl.signal.aborted){ __imgAbortNote(cur); renderAll(); saveState(); return; } /* v-layout-timeout: الإيقاف يوقف فعلًا */
        if(!__resolvedText){
          cur.messages.push({ role:'assistant', content:__textSpec.autoAuthored ? omranAttachT('axAttachPrayerFail', 'تعذّر تأليف الدعاء بدقة الآن. جرّب مرة أخرى.', 'Could not author the prayer accurately. Please try again.') : (omranAttachT('axAttachExactWording', 'أرسل النص نفسه الذي تريده على الصورة، وسأكتبه حرفيًا بلا تغيير.', 'Send the exact wording you want on the image, and I will reproduce it verbatim.')) });
          renderAll(); saveState();
          return;
        }
        try{
          /* v-text-replace (لقطات المالك: «لا… بس مكتوب فيها…» و«اكتب قوف شكراً اخوي» أبقت النصّ القديم تحت الجديد):
             نصّ جديد على صورة كتبنا عليها = استبدال — يُكتب على الأساس النظيف وبنفس الخط واللون والموضع ما لم يُطلب غيرها. */
          const __prevLayer = (!__isNewImageSource && __textLayerOwnsImage(cur)) ? cur.imageTextLayer : null;
          if(__prevLayer){
            __textSpec = Object.assign({}, __textSpec, {
              fontKey: __textSpec.fontKey === 'default' ? (__prevLayer.fontKey || 'default') : __textSpec.fontKey,
              color: (__textSpec.colorSet === undefined ? __textSpec.color !== '#ffffff' : __textSpec.colorSet) ? __textSpec.color : (__prevLayer.color || '#ffffff'),
              positionAuto: __textSpec.positionAuto && __prevLayer.position === 'auto',
              position: __textSpec.positionAuto && __prevLayer.position && __prevLayer.position !== 'auto' ? __prevLayer.position : __textSpec.position
            });
          }
          const __pos = __textPosArg(__textSpec.position, __textSpec.positionAuto, __textSpec.positionFlex); /* v-text-layout: الجانب وحده = «right»/«left» */
          const __scale = __textScale(__prevLayer ? __prevLayer.scale : 1, __textSpec.size);
          // 🎨 v576: طلب مركّب (تعديل بصريّ + كتابة) = مرحلتان — المولّد يعدّل الصورة أولًا،
          // ثم نكتب النصّ فوق ناتجه. حاجز v574 محفوظ: بلا visualEdit صريح لا يلمس المولّد الصورة.
          let __wb64 = __prevLayer ? __prevLayer.baseB64 : __b64, __wmime = __prevLayer ? (__prevLayer.baseMime || 'image/png') : __mime;
          /* الجولة ٣: «ارسم قمر وتكتب تحته مبروك» على صورة مرفوعة كان يكتب «مبروك» ويُسقط القمر — أفعال الرسم كلمةً كاملة تعديلُ مشهد */
          const __visRe = /(?:خلفية|خلفيه|background|لون|لوّن|غير|غيّر|بدل|بدّل|حول|حوّل|امسح|احذف|ازل|أزل|اضف|أضف|ضيف|اجعل|خل|صحراء|بحر|سماء|ورد|زهور|ليل|غروب|blur)|(?:^|\s)(?:ارسم|ارسمي|سو|سوي|سوّي|حط|حطي|ركب|ركّب|draw|add)(?=\s|$)/i;
          const __noTouchRe = /(?:بدون|بلا|دون|من\s+غير)\s*(?:أي\s*)?(?:تغيير|تغير|تعديل|مساس|لمس)|لا\s*(?:تغير|تغيّر|تعدل|تلمس)|without\s+(?:any\s+)?(?:change|edit|alter)/i;
          let __visEdit = (__textSpec.visualEdit && __visRe.test(__textSpec.visualEdit) && !__noTouchRe.test(text)) ? String(__textSpec.visualEdit).slice(0, 600) : '';
          /* لقطة المالك «غيرالخلفيه واكتب دعاء الاولاد» (الخلفيّة لم تتغيّر والدعاء كُتب بصمت): «غير الخلفية» بلا هدف كان يصل المحرّر
             كما هو فيعيد الصورة نفسها. الآن أمر صريح بهدف — فكرة مشهد المخطّط أو مكان جميل مختلف — والأشخاص كما هم. */
          if(__visEdit && /(?:خلفي[ةه]|background)[\s،,.!؟?]*$/i.test(__visEdit)) __visEdit = 'غيّر الخلفية بالكامل وراء الأشخاص إلى ' + (__planVisual || 'مكان مختلف تمامًا وجميل يناسب الصورة والمناسبة') + '، وأبقِ الأشخاص كما هم تمامًا بوجوههم وملابسهم ووقفتهم.';
          let __visFailed = false;
          if(__visEdit){
            chatPhase('🎨', omranAttachT('axAttachEditingBg', 'جاري تعديل الخلفية…', 'Editing background…'), thinkingDiv);
            try{
              const __wShr = await omranShrinkForEdit(__wb64, __wmime); /* v-edit-shrink */
              __wb64 = __wShr.b64; __wmime = __wShr.mime;
              const __vRes = await fetch('/api/maha-image', {
                method:'POST', headers:{ 'Content-Type':'application/json' },
                signal: __runCtl.signal,
                body: JSON.stringify({ prompt:__visEdit, editImageBase64:__wb64, editMimeType:__wmime, reserveTextArea:true, textPosition:__textSpec.position, token: authGet('aiapp_auth_token'), guestId: window.getGuestId() }) /* v-vis-edit-auth: كان بلا جلسة فيُرفض 401 دائمًا */
              });
              const __vData = await __vRes.json().catch(() => ({}));
              if(__vRes.ok && __vData.imageBase64){ __wb64 = __vData.imageBase64; __wmime = __vData.mimeType || 'image/png'; } else __visFailed = true;
            }catch(e){ if(e && e.name === 'AbortError'){ __imgAbortNote(cur); renderAll(); saveState(); return; } __visFailed = true; __swallow(e, "img:visualEdit-v576"); }
            chatPhase('✍️', omranAttachT('axAttachWritingText', 'جاري كتابة النص…', 'Writing text…'), thinkingDiv);
          }
          // 🖌️ v681: الذكاء يرسم الخط أولاً (ضغط لـ800px يمنع 413) → كانفس كبديل احتياطي فقط
          const __compressB64 = (b64, mime) => new Promise(function(res3){
            const __ci2 = new Image();
            __ci2.onload = function(){
              /* v-hifi-edit: 800px كانت تمسح تفاصيل نصوص البطاقة فيعيد المحرك رسمها خربانة — 1600px تبقى تحت حد الطلب وتحفظ القراءة */
              const __mxd2 = 1600, __sc2 = Math.min(1, __mxd2 / Math.max(__ci2.naturalWidth||1, __ci2.naturalHeight||1));
              const __cc2 = document.createElement('canvas');
              __cc2.width = Math.round((__ci2.naturalWidth||__mxd2) * __sc2);
              __cc2.height = Math.round((__ci2.naturalHeight||__mxd2) * __sc2);
              __cc2.getContext('2d').drawImage(__ci2, 0, 0, __cc2.width, __cc2.height);
              res3({ b64: __cc2.toDataURL('image/jpeg', 0.88).split(',')[1], mime: 'image/jpeg' });
            };
            __ci2.onerror = function(){ res3({ b64, mime }); };
            __ci2.src = 'data:' + mime + ';base64,' + b64;
          });
          let __finalB64 = null, __finalMime = 'image/png', __byCanvas = false;
          /* v-named-font: المستخدم سمّى خطًا (رقعة/ديواني/ثلث…) = يريد ميزة
             الخطوط المحلية بعينها — الكانفس يكتب بخطه المطلوب على صورته
             نفسها بلا أي توليد (رسّام الذكاء يتجاهل اختيار الخط ويعيد رسم
             المشهد أحيانًا — لقطة الطفل المستبدل). */
          /* v-font-pretty: الكلمات الجمالية أيضًا = رسم محلي بخط مزخرف مضمون */
          const __wantsNamedFont = /(ديواني|رقع[ةه]|كوفي|عثماني|نسخ|ثلث|فارسي|نستعليق|مصحف|قرآني|diwani|ruqaa|kufi|othmani|naskh|thuluth|farsi|nastaliq|quran|مزخرف|زخرف|بخط\s+(?:جميل|حلو|مرتب|أنيق|انيق|راقي|فخم|رائع|مميز|ملكي)|beautiful|fancy|elegant|ornate|decorated)/i.test(text || '');
          /* v-name-swap (لقطة بطاقة التجنيد: «غيري الاسم واكتبي سيف» كتب الجملة
             فوق البطاقة وترك «أحمد») — نية تغيير الاسم/النص الموجود = أمر
             استبدال للرسّام: يمحو القديم ويكتب الجديد في مكانه بنفس الأسلوب. */
          const __nameSwap = /(?:غير|غيّر|غيري|غيّري|بدل|بدّل|بدلي|بدّلي|استبدل|استبدلي)\s+(?:ال[إا]سم|اسم|النص|الكلمة|الكلمه|المكتوب)/i.test(text || '');
          try{
            /* v-style-honor (شكوى: «غير الخط واللون ووين مكانه — ما صار شي»):
               رسّام الذكاء يتجاهل اللون والموضع المطلوبين — أي طلب فيه تنسيق
               صريح (خط مسمّى أو لون أو موضع) يُرسم محليًا بالكانفس الذي يحترمه. */
            /* v-exact-canvas (شكوى: «عبداله مران تيم — الأسامي ليس دقيقة»):
               رسّام الذكاء يسقط حروفًا من الأسماء العربية. النص الحرفي يطبعه
               الراسم المحلي دائمًا — حرفيًا بلا خطأ إملائي ممكن، وبخطوطه
               المزخرفة الشغالة (v-font-real). الذكاء فقط لتبديل اسمٍ داخل
               تصميم (الوحيد القادر على المحو). */
            if(!__nameSwap || __prevLayer) throw { __localFont: true }; /* مباشرة للكانفس — والاسم القديم طبقتنا فالأساس النظيف يكفي */
            const __cmp = await __compressB64(__wb64, __wmime);
            const __aiTxtPrompt = __nameSwap
              ? 'This image contains a personal name (or short text) written on it. REPLACE that existing name with the EXACT Arabic text \u00AB' + __resolvedText + '\u00BB: erase the old name completely and write the new one in its exact place, matching the original calligraphy style, size, color and orientation as closely as possible. The script MUST be classical ARABIC calligraphy (Thuluth or Diwani), upright and horizontal like the original \u2014 NEVER Urdu Nastaliq, never slanted Persian-style lettering. Do NOT change anything else \u2014 keep every other text, logo, decoration and layout identical.'
              : 'Write this EXACT Arabic text verbatim onto the image — do NOT change, add, or remove any word or letter: \u00AB' + __resolvedText + '\u00BB. Use beautiful classical ARABIC calligraphy (Thuluth or Diwani \u2014 NEVER Urdu Nastaliq or slanted Persian lettering) with full diacritics (tashkeel) harmonizing with the scene palette and lighting. Place it ONLY in a clean empty area (sky, wall, margins) — NEVER over faces or the main subject. Do not alter anything else.';
            const __aiTRes = await fetch('/api/maha-image', {
              method:'POST', headers:{ 'Content-Type':'application/json' },
              signal: __runCtl.signal,
              body: JSON.stringify({ prompt: __aiTxtPrompt, editImageBase64: __cmp.b64, editMimeType: __cmp.mime, token: authGet('aiapp_auth_token'), guestId: window.getGuestId() })
            });
            const __aiTData = await __aiTRes.json().catch(() => ({}));
            if(__aiTRes.ok && __aiTData.imageBase64){ __finalB64 = __aiTData.imageBase64; __finalMime = __aiTData.mimeType || 'image/jpeg'; }
          }catch(e){ if(e && e.name === 'AbortError'){ __imgAbortNote(cur); renderAll(); saveState(); return; } __swallow(e, 'img:aiText-v681'); }
          /* v-edit-honest: في الاستبدال، الكانفس لا يمحو الاسم القديم —
             الكتابة فوق البطاقة «غش» (كلمة عمران). فشل الرسّام = مصارحة. */
          if(!__finalB64 && __nameSwap && !__prevLayer){
            cur.messages.push({ role:'assistant', content: lang==='ar'
              ? 'ما قدرت أبدّل الاسم داخل التصميم هالمرة — محرك تعديل الصور مشغول أو رفض هذا التصميم. أعد المحاولة بعد دقيقة، وإذا تكررت جرّب صورة أوضح.'
              : 'I could not replace the name inside the design this time — the image editor is busy or declined this design. Try again in a minute.' });
            renderAll(); saveState();
            return;
          }
          // احتياطي: كانفس إذا فشل الذكاء
          if(!__finalB64){
            try{ __finalB64 = await overlayTextOnImage(__wb64, __wmime, __resolvedText, __textSpec.fontKey, __textSpec.color, __pos, __scale, __avoid); __finalMime = 'image/png'; __byCanvas = true; }
            catch(e2){ cur.messages.push({ role:'assistant', content:omranAttachT('axAttachTextAddFail', 'تعذّرت كتابة النص على الصورة.', 'Could not add text to image.') }); renderAll(); saveState(); return; }
          }
          cur.imageTextLayer = __byCanvas ? { baseB64:__wb64, baseMime:__wmime, text:__resolvedText, fontKey:__textSpec.fontKey, color:__textSpec.color, position:__pos, scale:__scale, avoid:__avoid || undefined, outTail:String(__finalB64).slice(-64) } : null;
          /* لا صمت: تعديل الخلفيّة لم ينجح = نقولها بدل أن تبدو الصورة كأنّها المطلوب */
          cur.messages.push({ role: 'assistant', content: __visFailed ? omranAttachT('axAttachBgChangeFail', 'كتبت على صورتك، بس تغيير الخلفية ما نجح هالمرة — تبيني أحاول مرة ثانية؟', 'I wrote it on your photo, but the background change did not work this time — want me to try again?') : '', attachments: [{ name: 'edited.png', isImage: true, mime: __finalMime, dataUrl: 'data:' + __finalMime + ';base64,' + __finalB64 }] });
          cur.lastEditedImage = { b64: __finalB64, mime: __finalMime };
          cur.lastMsgWasImageEdit = true;
          renderAll(); saveState();
          return;
        }catch(e){
          cur.messages.push({ role:'assistant', content:omranAttachT('axAttachTextAddFail', 'تعذّرت كتابة النص على الصورة.', 'Could not add text to image.') });
          renderAll(); saveState();
          return;
        }
      }
      // 🛡️ v574: نيّة كتابة صريحة بلا نصّ مفهوم → نطلب النصّ ولا نمسّ الصورة.
      // ممنوع منعًا باتًا أن يعيد مولّد الصور رسمها في شؤون الكتابة.
      /* v-swap-before-ask (لقطة المالك ١١ أكتوبر: «بدل بليدر حط om ai» على لقطة → «حدّد النص بين علامتي تنصيص» مرّتين): «بدل X حط Y»
         تبديل نصّ مكتوب، ومساره (v-text-swap) بعد هذا الحارس مباشرةً — كان الحارس يردّ قبله لأنّ «حط» نيّة كتابة. */
      if(!__textSpec.wantsText && !__textSpec.styleEdit && window.__imageWriteIntent && window.__imageWriteIntent(text) && !(__b64 && __textSwapIntent(text))){
        cur.messages.push({ role:'assistant', content:(lang === 'ar'
          ? 'أكتبه لك على نفس الصورة بدون أي تغيير فيها — بس حدّد النص بين علامتي تنصيص، مثل: اكتب «عمران» بالأصفر في الأعلى.'
          : 'I will write it on the same image without altering it — put the exact text in quotes, e.g. write «Omran» in yellow at the top.') });
        cur.lastMsgWasImageEdit = true;
        renderAll(); saveState();
        return;
      }
      /* 🔤 v-text-swap: تغيير نص مكتوب (تاريخ/اسم/رقم) → قراءة بالرؤية وتبديل محلي
         دقيق؛ إن لم تجد الرؤية سطرًا نصيًا يسقط الطلب لمسار المولّد كالسابق. */
      if(__b64 && __textSwapIntent(text)){
        /* v-letter-swap (لقطة المالك: «غير حرف م حط ع» رجّعت الصورة نفسها بينما Gemini بدّل الحرف): أولًا نانو بنانا
           برو على الصورة كاملة بتعليمة قصيرة كتطبيق Gemini (الخادم يقرأ textSwap ويوجّه لبرو، وgpt-image ينافس بالحكم)؛
           مسار «حدّد الموضع ثم قناع gpt-image» يبقى احتياطًا عند فشل الخادم فقط. */
        try{
          __showImgLoading(thinkingDiv, 'جاري تبديل الحرف في مكانه…', 'Swapping the letter in place…');
          const __lsShr = await omranShrinkForEdit(__b64, __mime);
          const __lsBody = { prompt: String(text || '').slice(0, 600), userText: String(text || '').slice(0, 600), textSwap: true, editImageBase64: __lsShr.b64, editMimeType: __lsShr.mime, engineMix: (window.__omMode === 'image_mix') || undefined };
          const __lsRes = await fetch('/api/maha-image', { method:'POST', headers:{ 'Content-Type':'application/json' }, signal: __runCtl.signal, body: JSON.stringify(Object.assign({}, __lsBody, { token: authGet('aiapp_auth_token'), guestId: window.getGuestId() })) });
          const __lsData = await __lsRes.json().catch(() => ({}));
          if(__lsRes.ok && __lsData.imageBase64){
            const __lsMime = __lsData.mimeType || 'image/png';
            let __lsUrl = 'data:' + __lsMime + ';base64,' + __lsData.imageBase64;
            try{ __lsUrl = await omranSharpenImage(__lsUrl); }catch(e){ __swallow(e, 'img:sharpen-swap'); }
            cur.messages.push({ role:'assistant', content:(typeof __lsData.caption === 'string' ? __lsData.caption : '') + __imgEngineLine(__lsData.engine, __lsData), attachments:[{ name:'edited.png', isImage:true, mime:(__lsUrl.slice(5).split(';')[0] || __lsMime), dataUrl:__lsUrl }] });
            /* v-img-engine-tag-owner: المحرّك الحقيقيّ للمالك وحده. */
            try{ if(chatStatus && String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran') chatStatus.note('🎨', String(__lsData.engine || '?')); }catch(e){ __swallow(e, 'ui:img-engine-swap'); }
            cur.lastEditedImage = { b64: __lsData.imageBase64, mime: __lsMime };
            cur.imageEditSource = { b64:__b64, mime:__mime };
            cur.imageEditInstructions = [String(text || '').trim()];
            cur.imageTextLayer = null;
            cur.lastMsgWasImageEdit = true;
            try{ window.__omranLastImageReq = { kind:'edit', url:'/api/maha-image', body: __lsBody }; }catch(e){ __swallow(e, 'img:save-req'); }
            renderAll(); saveState(); return;
          }
        }catch(e){
          if(e && e.name === 'AbortError') return;
          __swallow(e, 'img:letter-swap'); /* يسقط بهدوء لمسار القناع الاحتياطي */
        }
        /* v-lanes (قرار المالك ٢٠ سبتمبر «التعديل مرّة وحدة»): تبديل الحرف ضربة واحدة عند الخادم (مسار النصّ → GPT).
           مرحلتا «قراءة الموضع بالرؤية ثمّ قناع» الاحتياطيّتان أُزيلتا — فشل الخادم = مصارحة لا محاولة ثالثة. */
        cur.messages.push({ role:'assistant', content:omranAttachT('axAttachTextSwapFail', 'تعذّر تبديل النصّ هذه المرّة — أعد المحاولة أو صِف الكلمة المطلوبة بوضوح أكثر.', 'Could not swap the text this time — retry or describe the target word more clearly.') });
        cur.lastMsgWasImageEdit = true;
        renderAll(); saveState(); return;
      }
      const __continuesEditChain = !__isNewImageSource && cur.lastEditedImage && cur.lastEditedImage.b64 === __b64;
      const __original = latestOriginalUserImage(cur);
      /* v-text-keep: تعديل بصريّ («غير الخلفية») على صورة كتبنا عليها — المحرّك يأخذ الأساس بلا كتابة (كان يعيد رسم
         الحروف العربيّة المحروقة فتتشوّه وتضيع الطبقة)، ثمّ يُعاد رسم النصّ نفسه فوق الناتج. طلبٌ يذكر الكتابة نفسها يبقى كالسابق. */
      const __keepLayer = (!__isNewImageSource && __textLayerOwnsImage(cur) && !/(?:كلام|كتاب|النص|نص\s|الخط|خط\s|مكتوب|عبار|حروف|حرف|كلم[ةه]|كلمات|text|font|writing|letter|word)/i.test(text || '')) ? cur.imageTextLayer : null;
      const __pendingImageEditSource = __keepLayer ? { b64:__keepLayer.baseB64, mime:__keepLayer.baseMime || 'image/png' } : { b64:__b64, mime:__mime };
      const __combinedEdit = cumulativeImageEditPrompt(cur, text, true);
      const __editShr = await omranShrinkForEdit(__pendingImageEditSource.b64, __pendingImageEditSource.mime); /* v-edit-shrink */
      const __editB64 = __editShr.b64;
      const __editMime = __editShr.mime;
      const __editPrompt = __combinedEdit.prompt;
      const __pendingImageEditInstructions = __combinedEdit.edits;
      let __extraImgs;
      if(imageAttachments.length > 1){
        __extraImgs = [];
        for(const __xa of imageAttachments.slice(0, -1)){
          const __xs = await omranShrinkForEdit((__xa.dataUrl || '').split(',')[1] || '', __xa.mime || 'image/png', 1280);
          __extraImgs.push({ data: __xs.b64, mime: __xs.mime });
        }
      }
      const __res = await fetch('/api/maha-image', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: __runCtl.signal,
        body: JSON.stringify({ prompt: __editPrompt, userText: String(text || '').slice(0, 600) /* v-nano-pro-edit: كلمات المستخدم نفسها للنيّة */, editImageBase64: __editB64, editMimeType: __editMime, sceneUpgrade: __IMG_UPGRADE || undefined, extraImages: __extraImgs, history: (__continuesEditChain && Array.isArray(cur.imageTurns) && cur.imageTurns.length) ? cur.imageTurns.slice(-3) : undefined /* v-image-memory */, engineMix: (window.__omMode === 'image_mix') || undefined /* v-img-mix (الخادم يقبله للمالك وحده) */, token: authGet('aiapp_auth_token'), guestId: window.getGuestId() }),
      });
      const __data = await __res.json().catch(() => ({}));
      const __ok = __res.ok && !!__data.imageBase64;
      if(!__ok) __data.__status = __res.status;
      if(__ok){
        const __outMime = __data.mimeType || 'image/png';
        let __editUrl = 'data:' + __outMime + ';base64,' + __data.imageBase64;
        try{ __editUrl = await omranSharpenImage(__editUrl); }catch(e){ __swallow(e, 'img:sharpen-edit'); }
        let __keptLayer = null;
        if(__keepLayer){
          try{
            const __kBase = __editUrl.split(',')[1] || __data.imageBase64, __kMime = __editUrl.slice(5).split(';')[0] || __outMime;
            const __kOut = await overlayTextOnImage(__kBase, __kMime, __keepLayer.text, __keepLayer.fontKey, __keepLayer.color, __keepLayer.position, __keepLayer.scale, __keepLayer.avoid);
            __editUrl = 'data:image/png;base64,' + __kOut;
            __keptLayer = Object.assign({}, __keepLayer, { baseB64:__kBase, baseMime:__kMime, outTail:__kOut.slice(-64) });
          }catch(e){ __swallow(e, 'img:text-keep'); }
        }
        cur.messages.push({ role: 'assistant', content: (typeof __data.caption === 'string' ? __data.caption : '') /* v-nano-chat: جملة قصيرة مع الصورة */ + __imgEngineLine(__data.engine, __data), attachments: [{ name: 'edited.png', isImage: true, mime: (__editUrl.slice(5).split(';')[0] || __outMime), dataUrl: __editUrl }] });
        { const __nt = __omranNoToolsImgNote(__data.engine); if(__nt) cur.messages.push({ role: 'assistant', content: __nt }); } /* v-prov-self */
        // v-img-engine-tag-owner: بصمة المحرك الحرفيّة في شريط الحالة — للمالك وحده (باب مقفل: لا اسم مزوّد لأيّ مستخدم).
        try{ if(chatStatus && String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran') chatStatus.note('🎨', String(__data.engine || '?')); }catch(e){ __swallow(e, 'ui:img-engine'); }
        cur.lastEditedImage = __keptLayer ? { b64: __editUrl.split(',')[1], mime: 'image/png' } : { b64: __data.imageBase64, mime: __outMime };
        /* v-image-memory: نحفظ الدور (كلمات المستخدم + مصغّر النتيجة 768px، ومصغّر المصدر الأصلي في أول دور) ليراه النموذج في الدور القادم */
        try{
          if(!__continuesEditChain || !Array.isArray(cur.imageTurns)) cur.imageTurns = [];
          const __tRes = await omranShrinkForEdit(__data.imageBase64, __outMime, 768, true);
          const __turn = { text: String(text || '').slice(0, 400), resultBase64: __tRes.b64, resultMime: __tRes.mime };
          if(!cur.imageTurns.length){ const __tSrc = await omranShrinkForEdit(__pendingImageEditSource.b64, __pendingImageEditSource.mime, 768, true); __turn.sourceBase64 = __tSrc.b64; __turn.sourceMime = __tSrc.mime; }
          cur.imageTurns = cur.imageTurns.concat([__turn]).slice(-4);
        }catch(e){ __swallow(e, 'img:memory-turn'); }
        cur.imageEditSource = __pendingImageEditSource;
        cur.imageEditInstructions = __pendingImageEditInstructions;
        cur.imageTextLayer = __keptLayer;
        cur.lastMsgWasImageEdit = true;
        // 🔄 نحفظ الطلب كما هو ليعيده زر «نسخة ثانية» بتنويعة جديدة
        try{ window.__omranLastImageReq = { kind:'edit', url:'/api/maha-image', body: { prompt: __editPrompt, userText: String(text || '').slice(0, 600), editImageBase64: __editB64, editMimeType: __editMime, sceneUpgrade: __IMG_UPGRADE || undefined, extraImages: __extraImgs } }; }catch(e){ __swallow(e, 'img:save-req'); }
      } else {
        /* v-img-diag-owner: نفس منطق التوليد العاديّ — السبب الحقيقيّ (__diag) يظهر للمالك وحده */
        var __whyE = (String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran' && __data && __data.__diag)
          ? (' [' + (__data.__diag.gErr || __data.__diag.openai || __data.__diag.nano || __data.__diag.free || __data.__diag.tried || '?') + ']') : '';
        cur.messages.push({ role: 'assistant', content: (imgErrFriendly(__data && __data.error, lang === 'ar', __data) || (('⚠️ ' + omranAttachT('axAttachImgEditFailed', 'تعذر تعديل الصورة', 'Image edit failed') + ': ') + ((__data && __data.error) || ('HTTP ' + (__data.__status || '?'))))) + __whyE });
        cur.lastMsgWasImageEdit = true;
      }
      renderAll(); saveState();
      return;
    
}
/* v-send-split: توليد صورة جديدة من النصّ — كانت فرعًا داخل __sendPromptCore (سطوره كما هي). تقرأ ما يلزمها من حالة الإرسال ولا تعيد تعيينه؛
   «return» فيها ينهي الإرسال كما كان، ونهايتها بلا return تعيد __SEND_FALLTHRU فيكمل __sendPromptCore بعد الفرع. */
async function __sendRouteImageGen({ __isVagueMediaRequest, __runCtl, __showImgLoading, cur, renderAll, text, thinkingDiv }){
      /* v-img-bare (مسبار الصور ٢٣ سبتمبر): «ارسم» وحدها كانت تُرسل للمولّد بلا موضوع فترسم شيئًا عشوائيًّا —
         فعل رسم بلا موضوع يُسأل عنه كالطلب المبهم. */
      const __bareDraw = /^\s*(?:ارسم|أرسم|ارسمي|ارسم\s*لي|ارسملي|رسمة|رسمه|صمم|صمّم|draw|imagine)\s*[.!؟?]*\s*$/i.test(text);
      if(__bareDraw || __isVagueMediaRequest(text)){ /* v-vague-guard: «ارسم لي شي» كان يتخطّى الفحص لأنّ __txtOnlyImgRe يطابق «ارسم» */
        cur.messages.push({ role: 'assistant', content: omranAttachT('axAttachImgAskWhat', 'صورة عن شو؟ وصفلي اللي تبيه', 'An image of what? Describe what you want') + ' 🖼️' });
        renderAll(); saveState();
        thinkingDiv && thinkingDiv.remove();
        return;
      }
      const __genTextSpec = window.__parseImageTextSpec ? window.__parseImageTextSpec(text) : { wantsText:false, exactText:null, visualPrompt:text };
      if(__genTextSpec.wantsText && !__genTextSpec.exactText && !__genTextSpec.autoAuthored){
        cur.messages.push({ role:'assistant', content:omranAttachT('axAttachExactWording', 'أرسل النص نفسه الذي تريده على الصورة، وسأكتبه حرفيًا بلا تغيير.', 'Send the exact wording you want on the image, and I will reproduce it verbatim.') });
        renderAll(); saveState();
        thinkingDiv && thinkingDiv.remove();
        return;
      }
      __showImgLoading(thinkingDiv, 'جاري إنشاء الصورة…', 'Generating image…');
      let __gData = {}; let __gOk = false;
      try{
        const __gT0 = Date.now();
        for(let __t2 = 0; __t2 < 2 && !__gOk; __t2++){
          /* v-img-silent-abort: إعادة المحاولة للعطل السريع فقط — بعد محاولة طويلة كانت الثانية تمدّ «جارٍ إنشاء الصورة» لعشر دقائق */
          if(__t2 && Date.now() - __gT0 > 45000) break;
          const __gRes = await fetch('/api/maha-image', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            signal: __runCtl.signal,
            body: JSON.stringify({ prompt: String(__genTextSpec.visualPrompt || text).slice(0,1200), reserveTextArea:!!__genTextSpec.wantsText, textPosition:__genTextSpec.position, prayerRequest:__genTextSpec.autoAuthored ? String(__genTextSpec.prayerRequest || text).slice(0,800) : undefined, textKind:__genTextSpec.kind, token: authGet('aiapp_auth_token'), guestId: window.getGuestId() }),
          });
          __gData = await __gRes.json().catch(() => ({}));
          __gOk = __gRes.ok && !!__gData.imageBase64;
          if(!__gOk){ if(!__gData) __gData = {}; __gData.__status = __gRes.status; }
          if(!__gOk && (__gRes.status === 402 || (__gRes.status === 422 && __gData.retryable === false) || __gData.billed === true || __gData.error === 'unavailable')) break; // v-unchanged-cap: ردّ نهائيّ — لا خصم ثانٍ بلا صورة
        }
        if(__gOk){
          let __resolvedText = __genTextSpec.exactText ? await omranSpellFix(__genTextSpec.exactText) : ((__genTextSpec.autoAuthored && typeof __gData.authoredText === 'string') ? __gData.authoredText.trim() : ''); /* v-spell-quran */
          if(__genTextSpec.wantsText && !__resolvedText) throw new Error('missing_authored_prayer');
          cur.imageTextLayer = null;
          if(__resolvedText){
            cur.imageTextLayer = { baseB64:__gData.imageBase64, baseMime:__gData.mimeType||'image/png', text:__resolvedText, fontKey:__genTextSpec.fontKey, color:__genTextSpec.color, position:__textPosArg(__genTextSpec.position, __genTextSpec.positionAuto, __genTextSpec.positionFlex), scale:__textScale(1, __genTextSpec.size) }; /* v-text-layout: بلا موضع مسمّى = الأهدأ لا الأسفل دائمًا */
            __gData.imageBase64 = await overlayTextOnImage(__gData.imageBase64, __gData.mimeType || 'image/png', __resolvedText, __genTextSpec.fontKey, __genTextSpec.color, cur.imageTextLayer.position, cur.imageTextLayer.scale);
            __gData.mimeType = 'image/png';
            cur.imageTextLayer.outTail = String(__gData.imageBase64).slice(-64);
          }
        }
      }catch(e){
        if(e && e.name === 'AbortError'){ __imgAbortNote(cur); renderAll(); saveState(); return; } /* v-img-silent-abort: كان المربّع يختفي بلا أيّ ردّ */
        __gOk = false;
        __gData = { error: (e && e.message) ? e.message : String(e) };
      }
      if(__gOk){
        const __gm = __gData.mimeType || 'image/png';
        cur.messages.push({ role: 'assistant', content: '' /* v666: بلا جملة فوق الصورة — طلب عمران */, attachments: [{ name: 'generated.png', isImage: true, mime: __gm, dataUrl: 'data:' + __gm + ';base64,' + __gData.imageBase64 }] });
        { const __nt = __omranNoToolsImgNote(__gData.engine); if(__nt) cur.messages.push({ role: 'assistant', content: __nt }); } /* v-prov-self */
        // v-img-tafsir: «تفسير بعد الصورة» — تقرير قصير أسفل الصورة (لا فوقها).
        if(typeof __gData.caption === 'string' && __gData.caption.trim()){
          cur.messages.push({ role: 'assistant', content: __gData.caption.trim() });
        }
        cur.lastEditedImage = { b64: __gData.imageBase64, mime: __gm };
        cur.lastMsgWasImageEdit = true;
      } else {
        cur.messages.push({ role: 'assistant', content: imgErrFriendly(__gData && __gData.error, lang === 'ar', __gData) || (('⚠️ ' + omranAttachT('axAttachImgGenFailed', 'تعذر إنشاء الصورة', 'Image generation failed') + ': ') + ((__gData && __gData.error) || ('HTTP ' + (__gData.__status || '?')))) });
        cur.lastMsgWasImageEdit = false;
      }
      renderAll(); saveState();
      return;
    
}
/* v-send-split: «اسأل الكلّ»: عدّة مزوّدين ثمّ دمج الإجابات — كانت فرعًا داخل __sendPromptCore (سطوره كما هي). تقرأ ما يلزمها من حالة الإرسال ولا تعيد تعيينه؛
   «return» فيها ينهي الإرسال كما كان، ونهايتها بلا return تعيد __SEND_FALLTHRU فيكمل __sendPromptCore بعد الفرع. */
async function __sendRouteAskAll({ __askAllExplicit, __fileAnalyze, __friendlyErr, __gateNoBuild, __histOffset, __planMsg, __runCtl, __searchData, __sigFn, __siteGuideTurn, __staticSys, __strongBuildRe, __taskPlan, apiMessages, cur, customProviders, renderAll, renderMessages, text }){
      // v426 — الأربعة المعتمدون فقط يعملون بمفاتيح المالك (قرار عمران ٦ أغسطس).
      const hasClaude = localStorage.getItem('aiapp_include_claude') !== 'false';
      const hasGemini = localStorage.getItem('aiapp_include_gemini') !== 'false';
      const hasOpenAI = localStorage.getItem('aiapp_include_openai') !== 'false';
      const hasGroq = localStorage.getItem('aiapp_include_groq') !== 'false';
      const keyCount = [hasClaude, hasGemini, hasOpenAI, hasGroq].filter(Boolean).length;
      if(!customProviders && keyCount < 2){
        throw new Error(t('missingKeysAskAll'));
      }
      let providers = [];
      if(hasClaude) providers.push({ key: 'claude', label: 'Anthropic Claude' });
      if(hasGemini) providers.push({ key: 'gemini', label: 'Google Gemini' });
      if(hasOpenAI) providers.push({ key: 'openai', label: 'OpenAI' });
      if(hasGroq) providers.push({ key: 'groq', label: 'Groq' });
      const trueFullPoolKeys = providers.map(p => p.key);
      // قرار نهائي: أي بناء أو "اسأل الكل" يستخدم كل المزودين دائمًا.
      // اختيار ○/✅ الجانبي ما يقلّص القائمة أبدًا.
      // "isBuildTask" must stay in the outer function scope (not just this
      // block) because it's also used further below to decide whether any
      // code block a provider happens to return should actually replace the
      // live preview - a plain question should never touch the preview/app,
      // even if a provider's answer happens to contain a stray ``` block.
      let isBuildTask = false;
      {
        // "المدرب" smart router: silently narrow the eligible pool down to the
        // best-suited providers for this specific message. Falls back to the
        // full pool automatically on any failure - never blocks sending.
        // Any request that's clearly "build me a full app/bot/page/site" is
        // always treated as complex, regardless of what the classifier says
        // AND regardless of any earlier "continue with this provider only"
        // pin - a pin from a past simple reply should never lock a later
        // full-app request down to a single provider.
        const BUILD_TASK_RE = /بوت|تطبيق|برنامج|موقع|صفحة|لعبة|لعبه|العاب|ألعاب|أداة|اداة|نسخة|نسخه|شهادة|شهاده|بطاقة|بطاقه|دعوة|دعوه|بوستر|شعار|لوجو|تهنئة|تهنئه|\bapp\b|\bwebsite\b|\bpage\b|\bbot\b|\bgame\b|\btool\b|\bclone\b|\bcertificate\b|\bcard\b|\binvitation\b|\bposter\b|\blogo\b/i;
        isBuildTask = !__gateNoBuild && !__fileAnalyze && (BUILD_TASK_RE.test(text) || __strongBuildRe.test(text));
        if(__gateNoBuild){
          apiMessages.push({ role: 'system', content: 'المستخدم طلب بناء شيء. ممنوع أن تبنيه الآن. ردّ بنصّ محادثة فقط بلا أيّ كتلة كود: اذكر في سطرين إلى ثلاثة ماذا ستبني بالضبط (الأقسام الرئيسية + أنّك سترسم الصور بنفسك)، ثمّ اختم بسؤال واحد فقط: «تبيني أبدأ البناء الحين؟». لا تبدأ البناء حتّى يوافق المستخدم في رسالته التالية.' });
          // 💰 دور البوابة = وصف قصير فقط — مزود واحد يكفي بدل التسعة (توفير).
          const __gateOne = ['claude', 'gemini', 'groq'].find(k => providers.some(p => p.key === k));
          if(__gateOne) providers = providers.filter(p => p.key === __gateOne);
        }
        if(isBuildTask){
          // Hard rule: in a build turn every provider must BUILD immediately -
          // never reply with just an idea/plan or ask "shall I start?".
          apiMessages.push({ role: 'system', content: 'This turn is a BUILD request. You MUST return the complete, fully working app NOW as one single ```html code block in this same reply. Never reply with only an idea, a plan, or a question like "shall I start building?" - build it immediately and completely.' });
        }
        const fullPoolKeys = isBuildTask ? trueFullPoolKeys : providers.map(p => p.key);
        if(fullPoolKeys.length > 1){
          if(isBuildTask){
            // البناء الافتراضي: Claude Sonnet 4 بكامل قوته لوحده — نفس نموذج claude.ai
            // بالضبط، بدون دمج يخفف الجودة. كتابة "اسأل الكل" صراحةً ترجع دمج الكل.
            let forced;
            if(__askAllExplicit){
              // 🎯 "كل واحد ودوره": بدل ما التسعة يبنون نفس الشي، نختار فرقة
              // المتخصصين حسب نوع الطلب — أسرع وأرخص وأجود. Groq يظل المخطط
              // (planBuildSteps) وClaude يظل المهندس الرئيسي للدمج.
              const __DESIGN_RE = /شهادة|شهاده|بطاقة|بطاقه|دعوة|دعوه|بوستر|لوجو|شعار|بنر|غلاف|إعلان|اعلان|تهنئة|تهنئه|منشور|certificate|card|invitation|poster|logo|banner|cover|flyer/i;
              const __GAME_RE = /لعبة|لعبه|العاب|ألعاب|\bgame\b/i;
              let squad;
              if(__DESIGN_RE.test(text)){
                // فرقة التصميم: الأقوى بصريًا
                squad = ['gemini', 'claude', 'openai'];
              } else if(__GAME_RE.test(text)){
                // فرقة الألعاب: منطق + رسوميات
                squad = ['claude', 'openai', 'gemini'];
              } else {
                // فرقة التطبيقات والمواقع
                squad = ['claude', 'openai', 'gemini', 'groq'];
              }
              forced = squad.filter(k => fullPoolKeys.includes(k));
              if(forced.length < 2) forced = fullPoolKeys.slice();
            } else if(customProviders && customProviders.length && customProviders.some(k => fullPoolKeys.includes(k))){
              // المستخدم اختار ✅ مزودًا معيّنًا → طلبات البناء التالية تروح له هو
              // (وليس Claude الافتراضي) حتى يلغي الاختيار أو يكتب "اسأل الكل".
              forced = customProviders.filter(k => fullPoolKeys.includes(k));
            } else if(fullPoolKeys.includes('claude')){
              forced = ['claude'];
            } else {
              forced = ['claude', 'openai', 'gemini'].filter(k => fullPoolKeys.includes(k)).slice(0, 1);
            }
            if(forced.length >= 1){
              providers = forced.map(k => ({ key: k, label: functionalLabel(k) }));
            }
          } else if(customProviders && customProviders.length){
            // "أكمل مع هذا المزود" — للسؤال العادي فقط: نستخدم المزودين
            // المختارين ✅ فقط بدل الكل. البناء الكامل ما يتأثر بالاختيار.
            const picked = providers.filter(p => customProviders.includes(p.key));
            if(picked.length) providers = picked;
          }
        }
      }

      // Show every provider's bubble immediately (no waiting for the slowest
      // one) and stream each provider's text into its own bubble live, word
      // by word, as soon as it arrives - same spirit as single-provider mode.
      // ✏️ مزود واحد مختار ✅ + طلب تعديل → الكود الراجع يُطبَّق مباشرة على
      // المعاينة (مثل وضع المزود الواحد العادي) بدل أن يبقى حبيس الفقاعة.
      const __pinEditRe = /(عدل|عدّل|غير|غيّر|ضيف|أضف|اضف|حط|زيد|زد|كبر|كبّر|صغر|صغّر|لون|لوّن|بدل|بدّل|احذف|امسح|ازل|أزل|صلح|أصلح|اصلح|طور|طوّر|حدث|حدّث|كمل|أكمل|اكمل|خل|اجعل|رتب|حسن|حسّن|\badd\b|\bchange\b|\bedit\b|\bfix\b|\bupdate\b|\bimprove\b|\bremove\b|\bmake\b|\bset\b)/i;
      const __applyCode = isBuildTask || (providers.length === 1 && !!cur.code && __pinEditRe.test(text));
      const askAllBatchId = 'batch' + (++askAllUidCounter);
      const placeholders = providers.map(p => {
        /* v665 — احتياط: بطاقة المزوّد ووسمه («الكينج») للمقارنة بين مزوّدين.
           مع مزوّد واحد لا مقارنة، فكانت تطلع بطاقة ضيّقة موسومة بدل فقاعة
           عاديّة. askAllReply=false للمزوّد الواحد → فقاعة عاديّة بلا وسم؛
           data-askuid يبقى مضبوطًا فالتحديث الحيّ للنصّ كما هو. */
        const msg = {role: 'assistant', content: '', providerLabel: p.label, providerKey: p.key, askAllReply: providers.length > 1, code: null, _loading: true, _uid: ++askAllUidCounter, batchId: askAllBatchId};
        cur.messages.push(msg);
        return msg;
      });
      // Show one visible "preparing best result" bubble immediately so the
      // user always sees feedback while the 9 providers work silently in the
      // background - it's removed the instant the real merge bubble appears.
      // 🎯 مزود واحد فقط (اختيار ✅) → رده يظهر مباشرة بدون فقاعة تجهيز ولا دمج.
      const prepMsg = { role: 'assistant', content: '🧠 ' + t('preparingBestResult'), providerLabel: '', code: null, _loading: true, _uid: ++askAllUidCounter, isAskAllPrep: true, batchId: askAllBatchId };
      if(providers.length > 1) cur.messages.push(prepMsg);
      renderMessages(true);

      let autoApplied = false;
      // Gently smooth out how fast each Ask-All bubble's text appears, so it
      // doesn't all pop in at once - a light typewriter feel rather than a
      // raw network-speed dump.
      const revealStates = new Map();
      /* v-reveal-slow (طلب عمران ٣١ أغسطس: «اريد سرعة المحادثة بطيئة»):
         الوتيرة المتسارعة السابقة (v-reveal-fast) كانت تلحق البث خلال نصف
         ثانية فيظهر الرد دفعة واحدة تقريبًا. رجعنا لإحساس الكتابة الهادئ
         ~66 حرفًا بالثانية، مع تسريع فقط عند تراكم يفوق 1200 حرف حتى لا
         يقضي ردٌّ طويل جدًا دقيقة كاملة «يتكتب» بعد اكتماله. */
      const REVEAL_TICK_MS = 30;
      /* v-askall-fast (المالك ٢٣ سبتمبر «المزوّد بطيء وهو يكتب — كلّ المزوّدين»): فقاعات «اسأل الكل»
         بقيت على وتيرة v-reveal-slow (حرفان كلّ ٣٠مل ≈ ٦٦ حرفًا/ث) بعد أن ألغتها v-chat-fast في المحادثة
         العاديّة — فكلّ مزوّد يبدو بطيئًا مهما كانت سرعته. الآن كلّ نبضة تعرض كلّ ما وصل: سرعة المزوّد نفسه. */
      const __revealStep = (st) => st.target.length - st.shown;
      const ensureRevealTimer = (msg) => {
        let st = revealStates.get(msg._uid);
        if(!st){
          st = { target: '', shown: 0, done: false, timer: null };
          revealStates.set(msg._uid, st);
        }
        if(!st.timer){
          st.timer = setInterval(() => {
            if(st.shown < st.target.length){
              st.shown = Math.min(st.target.length, st.shown + __revealStep(st));
              // v310: msg.content يحمل النص الكامل دائمًا — الحركة عرض فقط.
              // قبل: كان يُحفظ المقطع الجزئي، ولو سُكِّر التطبيق قبل نهاية
              // الحركة ينحفظ الرد مقطوعًا للأبد (سبب الردود الناقصة بالآيفون).
              msg.content = st.target;
              const el = messagesEl.querySelector('[data-askuid="' + msg._uid + '"]');
              // strip ** أثناء الحركة حتى لا يظهر الماركداون خامًا للمستخدم
              // v-askall-fast: المنسّق الحيّ نفسه الذي تستعمله المحادثة (أسطر مرتّبة، روابط، عناوين) بدل نصّ خام
              if(el) renderStreamingAssistant(el, st.target.slice(0, st.shown));
              // v610 — الحركة تكتب النصّ خامًّا بـtextContent، فروابط الماركداون
              // تبقى عارية حتّى الرسم النهائيّ. ولو بُتر الردّ أو تعطّل الإنهاء
              // لم يأتِ ذلك الرسم أبدًا فبقيت خامًا (عيب رآه عمران). عند لحاق
              // الحركة نعيد الرسم المصيَّر مرّة واحدة، ونعيده متى زاد النصّ.
              if(st.shown >= st.target.length && !st._flushed){ st._flushed = 1; renderMessages(true); }
            } else if(st.done){
              clearInterval(st.timer);
              st.timer = null;
              revealStates.delete(msg._uid);
              renderMessages(true);
              saveState();
            }
          }, REVEAL_TICK_MS);
        }
        return st;
      };
      // 📊 عداد تقدم حي على فقاعة التحضير: المستخدم يشوف (4/9) بدل فقاعة
      // صامتة تبدو معلقة — يعرف أن المزودين يشتغلون فعلًا.
      const __prepStartTs = Date.now();
      const __updatePrepCounter = () => {
        if(providers.length > 1 && cur.messages.includes(prepMsg) && prepMsg._loading){
          const doneCount = placeholders.filter(m => !m._loading).length;
          const __el = Math.floor((Date.now() - __prepStartTs) / 1000);
          const __mm = Math.floor(__el / 60), __ss = String(__el % 60).padStart(2, '0');
          prepMsg.content = '🧠 ' + t('preparingBestResult') + ' (' + doneCount + '/' + providers.length + ') ⏱️ ' + __mm + ':' + __ss;
          renderMessages(true);
        }
      };
      // ⏱️ مؤقت مباشر كل ثانيتين حتى يعرف المستخدم أن العملية حية وليست معلقة.
      const __prepTicker = setInterval(() => {
        try{
          if(!prepMsg._loading || !cur.messages.includes(prepMsg)){ clearInterval(__prepTicker); return; }
          __updatePrepCounter();
        }catch(e){ clearInterval(__prepTicker); }
      }, 2000);
      const finalizeOne = (msg) => {
        msg._loading = false;
        if(isBuildTask && !__gateNoBuild && !msg.code && !msg._failed && !msg._noCode){ msg._noCode = 1; msg.content = (msg.content ? msg.content + '\n\n' : '') + t('buildNoCode'); }
        try{ __updatePrepCounter(); }catch(e){ __swallow(e, "misc:app-09-attach#21"); }
        const st = revealStates.get(msg._uid);
        if(st){
          st.target = msg.content;
          st._flushed = 0; // v610 — نصّ جديد يستحقّ رسمًا مصيَّرًا جديدًا
          st.done = true;
          ensureRevealTimer(msg);
          // v310: حفظ فوري للرد الكامل — لا ننتظر نهاية حركة الكتابة.
          try{ saveState(); }catch(e){ __swallow(e, "save:app-09-attach#22"); }
        } else {
          renderMessages(true);
          saveState();
        }
      };
      // ⏱️ حارس التعليق: أي نداء ما يرسل ولا حرف جديد خلال stallMs، أو يتجاوز
      // hardMs بالكامل، يُعتبر فاشلًا فورًا بدل ما يعلّق الصفحة إلى ما لا نهاية.
      const callWithWatchdog = (key, msgs, onDelta, stallMs, hardMs) => new Promise((resolve, reject) => {
        let done = false, lastTick = Date.now();
        const start = Date.now();
        const iv = setInterval(() => {
          if(done) { clearInterval(iv); return; }
          if(Date.now() - lastTick > stallMs || Date.now() - start > hardMs){
            done = true; clearInterval(iv);
            const e = new Error('انتهت مهلة المزود (توقف عن الرد)'); e.status = 408;
            reject(e);
          }
        }, 5000);
        callProviderAI(key, msgs, __sigFn((t) => { lastTick = Date.now(); if(!done && onDelta) onDelta(t); }))
          .then(v => { if(!done){ done = true; clearInterval(iv); resolve(v); } },
                e => { if(!done){ done = true; clearInterval(iv); reject(e); } });
      });
      const streamOne = async (p, msg) => {
        const onDelta = (partial) => {
          const st = ensureRevealTimer(msg);
          // ✂️ لا يظهر الكود الخام في فقاعة المحادثة أثناء البث أبدًا
          const stripped = liveStripCode(partial);
          if(st.target && stripped.length < st.target.length) st.shown = Math.min(st.shown, Math.max(0, stripped.length - 1));
          st.target = stripped;
          st._flushed = 0; // v610 — نصّ جديد يستحقّ رسمًا مصيَّرًا جديدًا
        };
        try{
          /* v-site-guide3: «اسأل الكل» يستدعي كلّ مزوّد مباشرةً بلا بحث — فلا روابط صفحات. في دور الإرشاد يمرّ
             مزوّدو الأدوات بمسار الأدوات نفسه (بحث + قراءة صفحة) كالمحادثة العاديّة؛ أيّ عثرة تهبط للمباشر. */
          let reply = null;
          if(__siteGuideTurn && TOOL_PROVIDERS.indexOf(p.key) !== -1 && typeof window.callChatWithTools === 'function'){
            try{ const __gr = await window.callChatWithTools(apiMessages.filter(m => m !== __staticSys), __sigFn(onDelta), p.key, { histOffset: __histOffset }); if(__gr && __gr.reply) reply = __gr.reply; }
            catch(e){ if(e && e.name === 'AbortError') throw e; __swallow(e, 'askall:site-guide-tools'); }
          }
          if(reply === null) reply = await callWithWatchdog(p.key, apiMessages, onDelta, 75000, 360000);
          var __chatVideo = (window.__chatVideoByChat && window.__chatVideoByChat[cur.id]) || window.__chatVideoResult; /* v-audit-chatcli: فيديو محادثة هذا الطلب */
          if (__chatVideo && __chatVideo.url) {
            msg.attachments = (msg.attachments || []).concat([{ isVideo: true, url: __chatVideo.url, name: __chatVideo.name || 'chat-video.mp4', mime: 'video/mp4' }]);
            if (window.__chatVideoByChat && window.__chatVideoByChat[cur.id] === __chatVideo) delete window.__chatVideoByChat[cur.id]; else window.__chatVideoResult = null;
          }
          let { code, explanation, edits: __edits } = extractReply(reply, cur.code); // v-chat-edit
          // 🔁 v326: مهمة بناء/تصميم رجعت نصًا بلا أي كود (مثل «تمام، هذا
          // لوجو دعائي كامل» والمعاينة فاضية) → إعادة الطلب مرة وحدة بأمر
          // صارم يلزم المزود يرجع الملف الكامل.
          if(!code && !__edits && isBuildTask && !__gateNoBuild){ // v-chat-edit: رقعة لم تُطبَّق ليست «ردًّا بلا كود» — لا يُطلب الملفّ كاملًا
            try{
              msg.content = '';
              const __strictMsgs = apiMessages.concat([{ role: 'system', content: omranEditBigOpen(cur)
                ? 'FINAL STRICT ORDER: your previous reply changed NOTHING. Apply the requested change NOW to the CURRENT project as ```patch blocks (@@PATCH/@@OLD/@@NEW/@@END) exactly as instructed in the user turn — never the full file. Text-only replies are FORBIDDEN.' // v-chat-edit
                : 'FINAL STRICT ORDER: your previous reply contained NO code block — that counts as a FAILED answer. Reply NOW with the COMPLETE finished design/app as ONE single ```html code block (the full file from <!DOCTYPE html> to </html>, nothing omitted). Claiming it is done without code is FORBIDDEN. Text-only replies are FORBIDDEN.' }]);
              const __strictReply = await callWithWatchdog(p.key, __strictMsgs, onDelta, 75000, 180000);
              const __r2 = extractReply(__strictReply, cur.code); // v-chat-edit
              if(__r2.code){ code = __r2.code; explanation = __r2.explanation; } else if(__r2.edits){ explanation = __r2.explanation; }
            }catch(e){ __swallow(e, "misc:app-09-attach#23"); }
          }
          msg.content = (__applyCode ? stripCodeFromChat(explanation) : explanation) || (code ? t('buildSuccess') : '');
          msg.code = code || null;
          if(code && __applyCode && !autoApplied){
            cur.code = code;
            msg.autoApplied = true;
            autoApplied = true;
          }
          finalizeOne(msg);
        }catch(err){
          if(err && err.name === 'AbortError') throw err;
          // In "Ask All" mode every provider is already being tried in parallel,
          // so there is no other provider left to fall back to. Instead, a 429
          // (rate limit) is very often transient - especially for shared
          // free-tier keys like OpenRouter's - so retry the *same* provider a
          // couple of times with a short backoff before giving up.
          if(err && (err.status === 429 || err.status === 402)){
            // OpenRouter's free tier is rate-limited per-minute (not a hard
            // daily quota), and in "Ask All" mode every other provider key is
            // already in use, so there is no alternate provider to fall back
            // to. Use a longer backoff instead of giving up immediately.
            const delays = (p.key === 'openrouter') ? [15000, 30000] : [2500, 5000];
            for(const delay of delays){
              await new Promise(r => setTimeout(r, delay));
              try{
                msg.content = '';
                const retryReply = await callWithWatchdog(p.key, apiMessages, onDelta, 60000, 150000);
                const { code, explanation } = extractReply(retryReply, cur.code);
                msg.content = (__applyCode ? stripCodeFromChat(explanation) : explanation) || (code ? t('buildSuccess') : '');
                msg.code = code || null;
                if(code && __applyCode && !autoApplied){
                  cur.code = code;
                  msg.autoApplied = true;
                  autoApplied = true;
                }
                finalizeOne(msg);
                return;
              }catch(retryErr){
                if(retryErr && retryErr.name === 'AbortError') throw retryErr;
                err = retryErr;
                if(!(retryErr && (retryErr.status === 429 || retryErr.status === 402))) break;
              }
            }
            // Still failing after retries - try ONE different provider not
            // already included in this "Ask All" batch (single attempt only;
            // do NOT chain through the whole fallback order, since if the
            // account is rate-limited across the board that turns into a
            // multi-minute cascade of 429s).
            const triedKeys = new Set(providers.map(pp => pp.key));
            const altKey = AUTO_FALLBACK_ORDER.find(k => !triedKeys.has(k));
            if(altKey){
              try{
                msg.content = '';
                const altReply = await callWithWatchdog(altKey, apiMessages, onDelta, 60000, 120000);
                const { code, explanation } = extractReply(altReply, cur.code);
                msg.content = (__applyCode ? stripCodeFromChat(explanation) : explanation) || (code ? t('buildSuccess') : '');
                msg.code = code || null;
                msg.providerLabel = '🔄 ' + functionalLabel(altKey);
                msg.providerKey = altKey;
                if(code && __applyCode && !autoApplied){
                  cur.code = code;
                  msg.autoApplied = true;
                  autoApplied = true;
                }
                finalizeOne(msg);
                return;
              }catch(altErr){
                if(altErr && altErr.name === 'AbortError') throw altErr;
                if(!(altErr && (altErr.status === 429 || altErr.status === 402))) err = altErr;
              }
            }
          }
          msg._failed = true;
          msg.content = '⚠️ ' + msg.providerLabel + ': ' + __friendlyErr(err);
          finalizeOne(msg);
        }
      };

      // 🚦 حد التزاحم: المتصفح يسمح بـ~6 اتصالات متزامنة لنفس النطاق فقط.
      // إطلاق 9 بثوث دفعة واحدة كان يخنق الزائد عن الحد (يفشل بـ"توقف عن
      // الرد") ويحشر نداء الدمج النهائي خلفهم. التشغيل بمجموعات من 5 يضمن
      // اتصالًا حقيقيًا لكل مزود وطريقًا فاضيًا للمهندس الرئيسي بعدهم.
      let __poolIdx = 0;
      const __poolWorker = async () => {
        while(__poolIdx < providers.length){
          const __i = __poolIdx++;
          try{ await streamOne(providers[__i], placeholders[__i]); }
          catch(e){ if(e && e.name === 'AbortError') throw e; }
        }
      };
      const settled = await Promise.allSettled(Array.from({ length: Math.min(5, providers.length) }, () => __poolWorker()));
      if(__runCtl.signal.aborted){ omranAskAllSealStop(cur, placeholders, prepMsg, revealStates); // v-audit-attach (cli-chat-attach-6): لا ⏳ عالقة ولا مؤقّت حيّ
        // User cancelled while "ask all" was mid-flight: skip showing any of
        // these results and let the outer catch restore the message for editing.
        const abortErr = new Error('aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      // If any provider genuinely rejected for a reason other than abort
      // (already handled/logged inline above), nothing further to do here -
      // each bubble already shows its own success/error text.
      void settled;

      // إخفاء المزودين الفاشلين بهدوء: إذا نجح مزوّد واحد على الأقل، تُحذف
      // فقاعات الأخطاء (429/422/...) نهائيًا بدل إزعاج المستخدم برسائل تحذير.
      {
        const __okCount = placeholders.filter(m => !m._failed).length;
        if(__okCount > 0){
          let __removed = false;
          for(const m of placeholders){
            if(m._failed){
              const i = cur.messages.indexOf(m);
              if(i !== -1){ cur.messages.splice(i, 1); __removed = true; }
            }
          }
          if(__removed){ renderMessages(true); saveState(); }
        }
      }

      // After every provider has answered, synthesize all the successful
      // replies into one unified, de-duplicated answer using a single
      // strong provider - so the user gets one clean final answer in
      // addition to the individual per-provider bubbles above.
      const usableAnswers = placeholders
        .filter(m => m.content && !m.content.startsWith('⚠️'))
        .map(m => ({ label: m.providerLabel, text: m.content, code: m.code, codeType: m.codeType }));
      {
        const prepIdx = cur.messages.indexOf(prepMsg);
        if(prepIdx !== -1) cur.messages.splice(prepIdx, 1);
      }
      if(providers.length > 1 && (usableAnswers.length >= 2 || (isBuildTask && usableAnswers.length === 1 && usableAnswers[0].code))){
        const mergeMsg = { role: 'assistant', content: '', providerLabel: '🧠 ' + t('mergedAnswerLabel'), code: null, _loading: true, _uid: ++askAllUidCounter, isMergeHeader: true, batchId: askAllBatchId, batchCount: usableAnswers.length,
          // ✅ v535: عادت المصادر والصور إلى المحادثة. إطفاء v368 كان مؤقّتًا
          // بانتظار «المتصفح» — وقد أُلغي المتصفح نهائيًّا، فلا سبب للإخفاء.
          sources: (__searchData && __searchData.sources) || undefined,
          searchImages: (__searchData && __searchData.images) || undefined };
        cur.messages.push(mergeMsg);
        renderMessages(true);
        // Only treat this as a code-merge (which would overwrite the live
        // preview/app) when the user actually asked to build something this
        // turn. A provider occasionally echoes a stray ``` code block inside
        // an otherwise plain answer - that must never hijack the preview.
        const hasAnyCode = usableAnswers.length >= 2 && usableAnswers.some(a => a.code);
        const mergeOrder = ['claude', 'openai', 'gemini', ...AUTO_FALLBACK_ORDER];
        let mergeDone = false;
        try{
        if(hasAnyCode){
          // 🧩 نهج جديد (أساس + تعزيز): بدل خلط 4 أكواد كاملة (كان يفشل دائمًا)،
          // نأخذ أفضل نسخة كاملة كأساس، نستخرج المميزات التي انفردت بها النسخ
          // الأخرى، ثم نطلب من نموذج قوي إضافتها على الأساس - فتكون النتيجة
          // فعليًا أقوى من أي مزود منفرد.
          const looksCompleteCode = (code, type) => {
            if(!code) return false;
            const ty = (type || '').toLowerCase();
            if(ty.includes('html') || /<html[\s>]/i.test(code)) return /<\/html>\s*$/i.test(code.trim());
            return true;
          };
          const __rankScore = (a) => {
            if(!a.code) return -1;
            let s = a.code.length;
            try{ if(looksCompleteCode(a.code, a.codeType)) s += 1000000; }catch(e){ __swallow(e, "misc:app-09-attach#24"); }
            return s;
          };
          const __cands = usableAnswers.filter(a => a.code).sort((x, y) => __rankScore(y) - __rankScore(x));
          const __base = __cands[0];
          const __others = __cands.slice(1, 5);
          const __useBaseAsIs = () => {
            mergeMsg.providerLabel = '🏆 أفضل نسخة (' + (__base.label || '') + ')';
            mergeMsg.content = t('buildSuccess');
            mergeMsg.code = __base.code;
            mergeMsg.codeType = __base.codeType;
            cur.code = __base.code;
            cur.codeType = __base.codeType;
            mergeDone = true;
          };
          // 🧠 نهج Mixture of Agents: "المهندس الرئيسي" يقرأ أفضل المقترحات
          // كاملة + مقتطفات أفكار من الباقين، ثم يعيد كتابة نسخة نهائية
          // واحدة متفوقة من الصفر — مو لصق ميزات، إعادة بناء واعية.
          if(__cands.length < 2){
            __useBaseAsIs();
          } else {
            const __top = __cands.slice(0, 3);
            const __rest = __cands.slice(3, 8);
            const __budget = 110000;
            let __used = 0;
            const __parts = [];
            for(const a of __top){
              const __cap = Math.min(a.code.length, 40000, Math.max(0, __budget - __used));
              if(__cap <= 0) break;
              const chunk = a.code.slice(0, __cap);
              __used += chunk.length;
              __parts.push('### مقترح كامل (' + a.label + ')' + (chunk.length < a.code.length ? ' — (مقتطع)' : '') + '\n```' + (a.codeType || '') + '\n' + chunk + '\n```');
            }
            for(const a of __rest){
              if(__used > __budget) break;
              const chunk = a.code.slice(0, 3000);
              __used += chunk.length;
              __parts.push('### مقتطف أفكار إضافية (' + a.label + ')\n```\n' + chunk + '\n```');
            }
            const __lastUserMsg = (apiMessages.filter(m => m.role === 'user').slice(-1)[0] || {}).content || '';
            const __moaSystem = APP_IDENTITY_NOTE + BUILD_COMPLETENESS_RULE + DESIGN_POSTER_RULE + NO_FAKE_EDIT_RULE + CHAT_STYLE_RULE +
              '\n\nأنت المهندس الرئيسي والمدمج الذكي لفريق من نماذج ذكاء اصطناعي متعددة. أمامك مقترحات متعددة لنفس طلب المستخدم. مهمتك: حلّل المقترحات، وخذ أجمل تصميم وأقوى منطق وكل ميزة مفيدة ظهرت في أي مقترح، وتخلّص من الأخطاء والتكرار، ثم اكتب النسخة النهائية الواحدة فائقة الجودة كاملة من أول سطر إلى آخر سطر. يجب أن تكون النتيجة أفضل وأكمل من أي مقترح منفرد. أعد كودًا واحدًا كاملًا قابلًا للتشغيل داخل fence واحد، بدون شرح خارج الصندوق، وبدون اختصار أو وضع تعليقات بدل الكود.';
            const __moaUser = 'طلب المستخدم الأصلي: "' + String(__lastUserMsg).slice(0, 2000) + '"\n\n' + __parts.join('\n\n') + '\n\nاكتب الآن النسخة النهائية الكاملة المتفوقة.';
            const __mergePhaseStart = Date.now();
            for(const mKey of ['gemini', 'claude', 'openai']){
              if(mergeDone) break;
              if(Date.now() - __mergePhaseStart > 480000) break;
              try{
                const __reply = await callWithWatchdog(mKey, [
                  { role: 'system', content: __moaSystem },
                  { role: 'user', content: __moaUser }
                ], () => {}, 60000, 240000);
                const { code: __mc, codeType: __mct, explanation: __mex } = extractReply(__reply || '');
                if(!(__mc && looksCompleteCode(__mc, __mct) && __mc.length >= __base.code.length * 0.75)){
                  console.warn('[MoA] rejected from ' + mKey + ': len=' + (__mc ? __mc.length : 0) + ' base=' + __base.code.length + ' complete=' + (__mc ? looksCompleteCode(__mc, __mct) : false));
                }
                if(__mc && looksCompleteCode(__mc, __mct) && __mc.length >= __base.code.length * 0.75){
                  mergeMsg.providerLabel = '🧠 نسخة الفريق النهائية';
                  mergeMsg.content = stripCodeFromChat(__mex) || t('buildSuccess');
                  mergeMsg.code = __mc;
                  mergeMsg.codeType = __mct || __base.codeType;
                  cur.code = __mc;
                  cur.codeType = mergeMsg.codeType;
                  mergeDone = true;
                }
              }catch(mergeErr){ console.warn('[MoA] master ' + mKey + ' failed:', mergeErr && mergeErr.message); if(mergeErr && mergeErr.name === 'AbortError') break; }
            }
            if(!mergeDone) __useBaseAsIs();
          }
        } else {
          const mergePrompt = usableAnswers.map((a, i) => '### ' + t('mergedAnswerSourceLabel') + ' ' + (i + 1) + ' (' + a.label + ')\n' + a.text).join('\n\n');
          const mergeMessages = [
            { role: 'system', content: t('mergedAnswerSystemPrompt') + '\n[قاعدة إلزامية]: أثناء الدمج ممنوع حذف أي بيانات ملموسة وردت في الإجابات: روابط الإعلانات المباشرة، الأسعار، أرقام الهواتف، أسماء المناطق. إذا احتوت الإجابات على إعلانات حقيقية (عقارات/سيارات/وظائف) بروابط، اعرضها في الإجابة النهائية كقائمة منظمة: العنوان + السعر + المنطقة + الرابط المباشر — ممنوع استبدالها بنصيحة عامة مثل "ادخل الموقع وابحث".' + APP_IDENTITY_NOTE + CONVERSATION_QUALITY_RULE + CHAT_STYLE_RULE },
            ...apiMessages.filter(m => m.role !== 'system'),
            { role: 'user', content: mergePrompt }
          ];
          for(const mKey of mergeOrder){
            if(mergeDone) break;
            try{
              const mergedReply = await callProviderAI(mKey, mergeMessages, __sigFn(() => {}));
              // This branch is for plain Q&A merging (not a build task), so
              // even if a provider slipped a ```code``` fence into its
              // answer, we must never show raw code in the chat bubble here
              // - strip it out and keep only the natural-language explanation.
              const { explanation: mergedExplanation } = extractReply(mergedReply || '');
              mergeMsg.content = (mergedExplanation && mergedExplanation.trim()) ? mergedExplanation : mergedReply;
              mergeDone = true;
            }catch(mergeErr){
              if(mergeErr && mergeErr.name === 'AbortError') break;
            }
          }
        }
        }catch(outerMergeErr){
          console.error('[askAll merge] unexpected error:', outerMergeErr);
        }
        // Safety net: no matter what happened above (success, checklist
        // rejection, or an unexpected error we didn't anticipate), the user
        // must always see a concrete final state here - never a failure
        // message. If a real merge never completed, fall back to the
        // strongest individual answer already collected above instead of
        // showing an error - the user always gets a usable final result.
        mergeMsg._loading = false;
        // 🔒 ضمانة: في مهمة بناء، الرسالة النهائية لازم يظهر معها زر
        // "استخدم هذا الإصدار" دائمًا - حتى لو الدمج رجع نصًا بدون كود
        // مرفق، نربط أفضل كود متاح (المطبّق حاليًا أو أول نسخة ناجحة).
        if(!mergeMsg.code && (isBuildTask || usableAnswers.some(a => a.code))){
          const bestCodeAns = usableAnswers.find(a => a.code);
          const fallbackCode = (bestCodeAns && bestCodeAns.code) || cur.code;
          if(fallbackCode){
            mergeMsg.code = fallbackCode;
            mergeMsg.codeType = cur.codeType || (bestCodeAns && bestCodeAns.codeType) || 'html';
            if(!cur.code){ cur.code = fallbackCode; cur.codeType = mergeMsg.codeType; }
          }
        }
        if(!mergeMsg.code && !(mergeMsg.content && mergeMsg.content.trim())){
          const bestText = usableAnswers.filter(a => !a.code).sort((a, b) => (b.text || '').length - (a.text || '').length)[0];
          if(bestText && bestText.text){
            mergeMsg.content = bestText.text;
          } else {
            const bestCodeAns = usableAnswers.find(a => a.code) || null;
            if(bestCodeAns){
              mergeMsg.content = t('buildSuccess');
              mergeMsg.code = bestCodeAns.code;
              mergeMsg.codeType = bestCodeAns.codeType;
              cur.code = bestCodeAns.code;
              cur.codeType = bestCodeAns.codeType;
            } else {
              mergeMsg.content = '⚠️ ' + t('mergedAnswerFailed');
            }
          }
        }
        if(mergeMsg.code){
          // 🔁 التصحيح الذاتي: فحص الكود المدموج وإصلاح أخطائه قبل العرض
          try{
            // ⏱️ سقف زمني: الإصلاح الذاتي ما يحبس النتيجة النهائية أبدًا —
            // إذا تجاوز 120 ثانية نعرض الكود كما هو (وهو أصلًا كامل وصالح).
            const healed = await Promise.race([
              selfHealCode(mergeMsg.code, mergeMsg.codeType, () => {
                mergeMsg.content = t('selfHealing');
                renderMessages(true);
              }),
              new Promise(res => setTimeout(() => res(null), 120000))
            ]);
            if(healed && healed !== mergeMsg.code){
              mergeMsg.code = healed;
              cur.code = healed;
            }
            if(mergeMsg.content === t('selfHealing')) mergeMsg.content = t('buildSuccess');
          }catch(healErr){ console.warn('[selfHeal] skipped:', healErr); }
          // 📋 تقسيم المهام: التحقق من إنجاز كل خطوة، وإكمال الناقص تلقائيًا
          if(__taskPlan && __planMsg){
            try{
              __planMsg.content = formatTaskPlan(__taskPlan, null) + '\n\n' + taskTxt('verifying');
              renderMessages(true);
              let done = await verifyBuildSteps(mergeMsg.code, __taskPlan);
              // بناء متعدد المراحل حقيقي: كل شاشة/ميزة ناقصة تُبنى في نداء مستقل
              // فوق الكود الحالي، مع تحديث ⬜→✅ مباشرة أمام المستخدم.
              let __refineBudget = 6;
              if(done && done.some(d => !d)){
                for(let i = 0; i < __taskPlan.length && __refineBudget > 0; i++){
                  if(done[i]) continue;
                  __planMsg.content = formatTaskPlan(__taskPlan, done) + '\n\n' + taskTxt('refining') + ' — ' + __taskPlan[i];
                  renderMessages(true);
                  __refineBudget--;
                  try{
                    const refMsgs = [
                      { role: 'system', content: 'You are a senior developer. You receive a complete single-file HTML app and ONE missing feature/screen to add. Return the FULL updated HTML file inside a single ```html fence. Keep all existing code exactly the same - only ADD the missing feature as a beautiful, fully working screen with realistic demo data and working navigation to/from it. No explanations outside the fence.' },
                      { role: 'user', content: 'Missing feature/screen to add now:\n' + __taskPlan[i] + '\n\nCode:\n```html\n' + mergeMsg.code + '\n```' }
                    ];
                    const r = await callAIWithFallback(refMsgs, __sigFn(() => {}));
                    const ref = extractReply((r && r.reply) || '');
                    if(ref.code && ref.code.length > mergeMsg.code.length * 0.7){
                      mergeMsg.code = ref.code;
                      cur.code = ref.code;
                      done[i] = true;
                      renderAll(true);
                    }
                  }catch(refErr){ console.warn('[taskPlan refine] step failed:', refErr); }
                }
                // تحقق نهائي صادق: ما نعلّم ✅ إلا المنجز فعلاً
                try{
                  const recheck = await verifyBuildSteps(mergeMsg.code, __taskPlan);
                  if(recheck) done = done.map((d, i) => d || recheck[i]);
                }catch(e){ __swallow(e, "misc:app-09-attach#25"); }
              }
              __planMsg.content = formatTaskPlan(__taskPlan, done);
            }catch(taskErr){
              console.warn('[taskPlan verify] skipped:', taskErr);
              __planMsg.content = formatTaskPlan(__taskPlan, null);
            }
          }
          renderAll(true);
          if(window.innerWidth <= 860 && localStorage.getItem('previewEnabled') !== 'off'){
            switchWorkTab('preview');
            setTimeout(() => openDrawer($('#workarea')), 200);
          }
        } else {
          renderMessages(true);
        }
        saveState();
      } else {
        // Fewer than 2 usable answers - merging isn't useful, so just reveal
        // whichever individual bubble(s) came back instead of showing nothing.
        if(!cur.expandedAskAllBatches.includes(askAllBatchId)) cur.expandedAskAllBatches.push(askAllBatchId);
        renderMessages(true);
        saveState();
      }
    
  return __SEND_FALLTHRU;
}
/* v-send-split: (v-send-split-2) طلب فيديو صريح من المحادثة («سوّ فيديو…» وليس سؤالًا) — كانت فرعًا داخل __sendPromptCore (سطوره كما هي). تقرأ ما يلزمها من حالة الإرسال ولا تعيد تعيينه؛
   «return» فيها ينهي الإرسال كما كان، ونهايتها بلا return تعيد __SEND_FALLTHRU فيكمل __sendPromptCore بعد الفرع. */
async function __sendRouteVideoAsk({ promptEl, text }){
    promptEl.value = '';
    /* v-video-photo-identity: «سوّي فيديو لي وأنا أمشي في دبي» + صورة كان يُرمى فيها كلام المستخدم كلّه
       ويُستبدل بوصف آليّ للصورة من عشرين كلمة — فيخرج فيديو لا يطلبه، وأمره يصف الشخص نصًّا بدل أن يحرّكه.
       كلام المستخدم يبقى أمر الفيديو متى قال شيئًا غير «سوّ فيديو من الصورة»؛ الوصف الآليّ لذاك وحده. */
    const __VID_FILLER = /^(?:اعمل|اصنع|سوّي|سوي|سولي|سوّ|سو|سوّلي|سويلي|سوّيلي|سوولي|اسوي|أنشئ|انشئ|ولّد|ولد|أبغى|ابغى|أبغي|ابغي|ابغا|أبغا|ابي|أبي|ابا|أبا|نبي|نبغى|ودي|بغيت|أريد|اريد|حاب|أحتاج|احتاج|طلعلي|طلع|صنعلي|لي|ليا|فيديو|فيديوهات|فيلم|مقطع|مقاطع|كليب|أنيميشن|انيميشن|من|منها|هذي|هذه|هذا|ذي|هاي|هاذي|بهذي|لهذي|حق|حقي|حقتي|عن|لو|سمحت|فضلك|ممكن|تكفى|تكفا|بليز|يعافيك|يخليك|create|make|generate|produce|a|an|the|of|from|me|my|this|that|photo|pic|image|picture|video|clip|film|reel|short|animation|please|for|it)$/i;
    const __VID_PHOTO_WORD = /^[وبل]{0,2}(?:ال|هال|ل)?صور(?:ة|ه|تي|ي|ته)?$/;
    /* كلمة حقيقيّة = حرفان على الأقلّ (عربيّ/لاتينيّ)، ليست حشوًا ولا «الصورة» بأشكالها — «رقص»/«بحر» كلام، والرموز لا. */
    const __vidOwnWordsOf = function(t){
      return String(t || '').split(/[\s،,.!؟?()"'«»:؛\-]+/).filter(function(w){
        return /[ء-يA-Za-z]{2,}/.test(w) && !__VID_FILLER.test(w) && !__VID_PHOTO_WORD.test(w);
      });
    };
    const __vidOwnWords = __vidOwnWordsOf(text);
    const __heroAtt = pendingAttachments.find(function(a){ return a.isImage && a.dataUrl; }) || omranLastImageHero(getCurrent(), text, __vidOwnWords.length); /* rel-2: والصورة المولَّدة الأخيرة */
    if(__heroAtt && __heroAtt.dataUrl && __vidOwnWords.length > 0){
      window.omranOpenVideoMaker(text, __heroAtt.dataUrl, __heroAtt.mime || 'image/jpeg');
    } else if(__heroAtt && __heroAtt.dataUrl){
      // صورة مرفقة — نولّد prompt إنجليزي دقيق منها أولاً
      (async function(){
        try{
          const __statusEl = document.getElementById('videoMakerStatus');
          // افتح المودال فوراً بنص مؤقت
          window.omranOpenVideoMaker('', __heroAtt.dataUrl, __heroAtt.mime || 'image/jpeg');
          // اعرض رسالة تحميل
          if(__statusEl){ __statusEl.textContent = '🔍 ' + omranAttachT('axAttachAnalyzingImage', 'جاري تحليل الصورة...', 'Analyzing image...'); /* v-audit-attach (cli-chat-attach-8): كان عربيًّا لكلّ لغة غير الإنجليزيّة */ __statusEl.style.display = 'block'; }
          const b64 = __heroAtt.dataUrl.indexOf(',') !== -1 ? __heroAtt.dataUrl.split(',')[1] : __heroAtt.dataUrl;
          const res = await fetch('/api/video-prompt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageBase64: b64, mime: __heroAtt.mime || 'image/jpeg', token: authGet('aiapp_auth_token') || '' }), /* v-video-open-lock: الخادم يشترط الجلسة وسقفًا يوميًّا */
          });
          if(res.ok){
            const d = await res.json();
            if(d.prompt){
              const vpEl = document.getElementById('videoMakerPrompt');
              if(vpEl) vpEl.value = d.prompt;
            }
          }
          if(__statusEl){ __statusEl.textContent = ''; __statusEl.style.display = 'none'; }
        }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:4232'); /* guard-ok — يفتح المودال على أي حال */ }
      })();
    } else {
      // بدون صورة — افتح مباشرة بنص المستخدم
      window.omranOpenVideoMaker(text, null, null);
    }
    try{ if(typeof window.__clearAttachments === 'function') window.__clearAttachments(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:4238'); /* guard-ok */ }
    /* v-tool-dock: الصانع فُتح معبّأً بالطلب — يُنقل إلى بطاقة في المحادثة، ورسالة المستخدم تُسجَّل قبلها (كانت تُمسح بلا أثر) */
    try{ if(typeof window.omranToolInChat === 'function') window.omranToolInChat('btnVideoMaker', text); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'chat:video-card'); }
    return;
  
}
/* v-send-split: (v-send-split-2) جلب شعار أو صورة حقيقيّة من البحث — كانت فرعًا داخل __sendPromptCore (سطوره كما هي). تقرأ ما يلزمها من حالة الإرسال ولا تعيد تعيينه؛
   «return» فيها ينهي الإرسال كما كان، ونهايتها بلا return تعيد __SEND_FALLTHRU فيكمل __sendPromptCore بعد الفرع. */
async function __sendRoutePhotoFetch({ __isLogoFetch, cur, renderAll, renderMessages, text, thinkingDiv }){
      const __logoMsg = { role: 'assistant', content: '🔍 ' + (__isLogoFetch ? omranAttachT('axAttachLogoFetching', 'أجيب لك الشعار الأصلي من البحث…', 'Fetching the original logo from live search…') : omranAttachT('axAttachImgsFetching', 'أجيب لك صور حقيقية من البحث…', 'Fetching real images from live search…')), _loading: true };
      cur.messages.push(__logoMsg);
      renderMessages(true);
      // v-photo-ctx: «عطني صور السيارة» بعد نقاش عن ليوبارد 8 كانت تجيب سيارات
      // عشوائية — البحث كان بالكلمات الحرفية. الطلب القصير المُشير (السيارة ·
      // الفندق · هذي…) يُثرى بموضوع آخر رسالة مستخدم سابقة فتُطلب صور
      // الموضوع نفسه لا الكلمة العامة.
      // v-photo-clean: «صور لي هواتف هواوي» أعادت صفر صور — كلمات «صور/لي»
      // تخرّب بحث الصور في كل المزوّدين. يُبحث عن الشيء نفسه لا عن كلمة «صور».
      let __photoQ = text.replace(/عطني|أعطني|اعطني|هات|جيب|ابغي|أبي|اريد|أريد|وريني|أرني|ارني|اعرض/g, '')
        .replace(/(^|\s)(صور|صورة|صوره|photos?|images?|pictures?|لي|لى|بعض|شوية|شوي)(?=\s|$)/gi, ' ')
        .replace(/\s+/g, ' ').trim();
      if(!__photoQ) __photoQ = text.replace(/عطني|أعطني|اعطني|هات|جيب/g, '').trim();
      try{
        if(!__isLogoFetch && __photoQ.length < 45 && /(السيار|الفندق|المطعم|المكان|الجهاز|المنتج|الهاتف|الجوال|الشق|الفيلا|الطائر|هذي|هذه|هذا|نفسه|نفسها)/.test(text)){
          const __prevU = [...cur.messages].reverse().find(m => m && m.role === 'user' && typeof m.content === 'string' && m.content.trim() !== text.trim() && m.content.trim().length > 4);
          if(__prevU) __photoQ = __prevU.content.replace(/\s+/g, ' ').trim().slice(0, 70) + ' ' + __photoQ;
        }
      }catch(e){ __swallow(e, 'photo:ctx'); }
      try{
        const __lr = await fetch('/api/search', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: __photoQ + (__isLogoFetch ? ' logo png' : ''), images: true, lang, token: authGet('aiapp_auth_token'), guestId: window.getGuestId() })
        });
        const __ld = await __lr.json();
        const __imgs = (await __omranImgsThatLoad((Array.isArray(__ld.images) ? __ld.images : []).slice(0, 6), 6000)).slice(0, 4); // v-photo-honest: ما يفتح فعلًا وحده
        if(__imgs.length){
          __logoMsg._loading = false;
          __logoMsg.content = __isLogoFetch ? omranAttachT('axAttachLogoFound', 'هذا الشعار الأصلي من البحث المباشر 👇 اضغط على الصورة لعرضها كبيرة، أو حمّلها مباشرة.', 'Here is the original logo from live search 👇 Tap the image to view it large, or download it directly.') : omranAttachT('axAttachImgsFound', 'هذي صور حقيقية من البحث المباشر 👇 اضغط على أي صورة لعرضها كبيرة، أو حمّلها مباشرة.', 'Here are real images from live search 👇 Tap any image to view it large, or download it directly.');
          __logoMsg.attachments = __imgs.map((u, i) => ({ isImage: true, dataUrl: (typeof u === 'string' ? u : (u && u.url) || ''), name: (__isLogoFetch ? 'logo-' : 'photo-') + (i + 1) + '.png' })).filter(a => a.dataUrl);
        } else if(__isLogoFetch){
          __logoMsg._loading = false;
          __logoMsg.content = omranAttachT('axAttachLogoNotFound', 'ما حصلت الشعار في البحث المباشر 😕 جرب تكتب اسم الجهة بشكل أوضح (مثال: "شعار شرطة دبي").', 'Could not find the logo via live search 😕 Try writing the organization name more clearly (e.g. "Dubai Police logo").');
        } else {
          /* v-photo-fallthrough (عقل واحد): فشل جلب الصور لا يعود رسالة فشل
             مخزنة — الطلب يمرّ للنموذج فيرسم المطلوب أو يتصرف بذكائه. */
          cur.messages = cur.messages.filter(m => m !== __logoMsg);
          renderMessages(true);
          throw { __fallthrough: true };
        }
      }catch(e){
        if(e && e.__fallthrough){
          /* يكمل المسار الطبيعي للنموذج تحت */
        } else if(__isLogoFetch){
          __logoMsg._loading = false;
          __logoMsg.content = omranAttachT('axAttachLogoFetchFail', 'تعذر جلب الشعار الآن — جرب مرة ثانية.', 'Could not fetch the logo right now — try again.');
        } else {
          cur.messages = cur.messages.filter(m => m !== __logoMsg);
          renderMessages(true);
        }
      }
      const __photoHandled = cur.messages.includes(__logoMsg);
      if(__photoHandled){
        renderAll(); saveState();
        thinkingDiv && thinkingDiv.remove();
        return;
      }
      /* لم يُعالج — يسقط للنموذج (عقل واحد) */
    
  return __SEND_FALLTHRU;
}
/* v-send-split: (v-send-split-2) وضع الإعلان: بوستر HTML فورًا — كانت فرعًا داخل __sendPromptCore (سطوره كما هي). تقرأ ما يلزمها من حالة الإرسال ولا تعيد تعيينه؛
   «return» فيها ينهي الإرسال كما كان، ونهايتها بلا return تعيد __SEND_FALLTHRU فيكمل __sendPromptCore بعد الفرع. */
async function __sendRouteAdPoster({ apiMessages, cur }){
      const __hasUserImg = !!(cur.lastEditedImage && cur.lastEditedImage.b64);
      const __bgRule = __hasUserImg
        ? "Use background-image:url('__USER_IMAGE__') — the app automatically replaces this token with the user's real photo."
        : "No user photo available. Create a STUNNING CSS-only cinematic background: use a radial or linear gradient matching the product vibe (cars → dark charcoal + gold shimmer; real estate → deep navy + warm amber; phone → near-black + electric blue; default → dark slate + gold). Add a subtle CSS animation (slow shimmer or pulse). Make it look premium.";
      apiMessages.push({role:'system', content:`ADVERTISEMENT POSTER DESIGN — HIGHEST PRIORITY

You are a world-class Arabic advertising designer. Build a jaw-dropping, print-ready HTML advertisement RIGHT NOW.

BACKGROUND RULE: ${__bgRule}

REQUIRED OUTPUT FORMAT:
\`\`\`html
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="UTF-8">
<style>
  /* 800×800px, dark luxury aesthetic, glass-morphism cards, gold accents */
</style>
</head>
<body>
  <!-- Full-screen background, then overlay, then content -->
  <!-- Product title prominent at top -->
  <!-- Details in frosted glass cards in the middle/lower section -->
  <!-- WhatsApp CTA button at bottom if phone number in text -->
  <!-- Subtle "om ai" brand mark -->
</body>
</html>
\`\`\`

DESIGN RULES (non-negotiable):
1. 800×800px — no scrollbars (overflow:hidden on body)
2. Rich dark background — photo or CSS gradient, NEVER plain white or grey
3. Glass-morphism info cards: background:rgba(255,255,255,0.1); backdrop-filter:blur(16px); border:1px solid rgba(255,255,255,0.2); border-radius:16px
4. Gold accent color: #FFD700 for prices and labels
5. White bold Arabic titles with text-shadow for legibility
6. Grid of 2-4 cards showing all numerical details (price, year, mileage, rooms, area, specs…)
7. If a phone number is in the text → WhatsApp green CTA button at bottom
8. RTL layout, Arabic-first typography
9. Zero lorem ipsum — use ONLY real data from the user's message
10. Output ONLY the \`\`\`html block — absolutely no text before or after it`});
    
  return __SEND_FALLTHRU;
}
/* v-gate-attach (المالك ٢١ نوفمبر: «وسّع البوّابة… المستخدم ينبهر من التعديلات»): صورة سيّارة + «ركّب سبويلر» أو «نزّل السيارة وظلّل القزاز» كانت تذهب
   للمحادثة — والمجّانيّ هناك بلا أدوات فيردّ عليه كلامًا بلا تعديل؛ «حط» و«سولي» وحدهما كانا يصلان محرّر الصور. فعل تركيب/تنزيل/تظليل بمفعول بعده
   مع صورة مرفقة = تعديل عليها. لا «ركب السيارة/الخيل» (ركوب) ولا «نزّل» لغير مركبة (نزل السوق، نزّل الصورة = تحميل) ولا «حطها/نزّلها» بالضمير ولا النفي ولا السؤال. التعبيران نسخة حرفيّة من
   api/_lib/owner-media.js (اختبار owner-paid-gate يثبت التطابق). خارج __sendPromptCore (سقّاطة البنية). */
const OMRAN_ATTMOD_RE = /(?:^|[\s،,.!؟?«"'(])(?:و|ف)?(?:ت?حطّ?(?:ي)?(?:\s*ل(?:ي|نا|ها|ه|هم))?\s+\S|ت?ركّ?ب(?:ي)?(?:\s*ل(?:ي|نا|ها|ه|هم))?\s+(?!(?:ال|لل)?(?:سيار|طيار|باص|حافل|قطار|مترو|تاكسي|خيل|حصان|فرس|جمل|ناق|بعير|حمار|دراج|سيكل|دباب|موتر|سفين|قارب|يخت|مركب|طراد|موج|بحر)|مع(?:ي|ك|ه|ها|هم|نا)?(?=$|[\s،,.!؟?»"')]))\S|ت?نزّ?ل(?:ي)?(?:لي|لنا)?\s+(?:ل(?:ي|نا|ها|ه|هم)\s+)?(?:ال)?(?:سيار|موتر|جيب|مركب|عربي|شاص|وانيت|ارتفاع)|ت?ظلّ?ل(?:ي|ها|ه|هم)?(?=$|[\s،,.!؟?»"')])|(?:put|install|lower|tint)\s+\S)/i;
const OMRAN_ATTMOD_NEG_RE = /(?:^|[\s،,.!؟?«"'(])(?:لا|ما|بدون|بلا|مو|مب|مش|وقف|وقّف|don'?t|do\s+not|no|stop|without)\s+(?:\S+\s+)?(?:ت|ي|ن|أ|ا)?(?:حطّ?|ركّ?ب|نزّ?ل|ظلّ?ل|سوّ?ي|سوّ?\s*لي|سولي|اعمل|اصنع|[أا]شكال|put|install|lower|tint|make)/i;
function omranAttachModAsk(text){
  try{
    const s = String(text || '').trim();
    if(!s || s.length > 220 || /[?؟]\s*$/.test(s)) return false; // سؤال («تقدر تنزّل السيارة؟») يُجاب بالكلام
    return OMRAN_ATTMOD_RE.test(s) && !OMRAN_ATTMOD_NEG_RE.test(s);
  }catch(e){ return false; }
}
async function __sendPromptCore(){
  /* v-parallel-chats: هذا الطلب يخصّ المحادثة التي بدأ فيها. الرسم باسمَي renderAll/renderMessages مظلَّل هنا:
     يرسم فقط إن كانت محادثته هي المعروضة، وإلّا يحدّث القائمة الجانبيّة وحدها — فلا يكتب طلب في الخلفيّة
     فوق المحادثة التي يقرؤها المستخدم، ولا يحرّك تمريرها. */
  const __startPid = (typeof state !== 'undefined' && state) ? state.currentId : null;
  let __runPid = null;
  const __mine = () => !__runPid || String(state.currentId) === String(__runPid);
  const renderAll = function(){
    if(__mine()) return __omranRenderAllNow.apply(null, arguments);
    try{ renderHistory(); __omranSyncRunView(); }catch(e){ __swallow(e, 'chat:bg-render'); }
  };
  const renderMessages = function(){ if(__mine()) return __omranRenderMessagesNow.apply(null, arguments); };
  // ✅ v301: قفل الإرسال أثناء التوليد — Enter أو أي ضغطة إضافية لا ترسل
  // الطلب مرة ثانية (كان زر الإرسال ينقفل لكن Enter يظل شغالًا فيتكرر الطلب).
  // 🔓 v583 — قفل يتيم: الزرّ يبقى معطّلًا لو جُمّدت الصفحة أو انقطعت الشبكة
  // أثناء توليد صورة (المتصفّح لا يُنهي الوعد ⇒ finally لا يعمل). لو ما فيه
  // طلب جارٍ فعلًا، فُكّ القفل بدل ما يصير الزرّ «شكل بلا فعل» (بلاغ عمران).
  try{
    const __sb = $('#btnSend');
    if(__sb && __sb.disabled){
      if(typeof genAbortController !== 'undefined' && genAbortController) return;
      __sb.disabled = false;
      __sb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>' /* v-send-plane: سهم الإرسال طائرة ورقية كما في صورة المالك */;
    }
  }catch(e){ __swallow(e, "misc:app-09-attach#6"); }
  const promptEl = $('#prompt');
  let text = promptEl.value.trim();
  if(!text && pendingAttachments.length === 0) return;
  /* v-secret-vault (طلب المالك: «حقل خاصّ مشفّر لحفظ الأسرار بدل كتابته نصًّا خامًا بالمحادثة»):
     توكن GitHub أو مفتاح API ملصوق في الرسالة لا يُرسل للنموذج ولا يُحفظ في المحادثة.
     المالك يُعرض عليه حفظه في الخزنة المشفّرة؛ غيره يُنبَّه ويُحذف السرّ من نصّه.
     الأنماط نفسها في الخادم (_msgs.js redactSecrets) شبكةَ أمان للحزم القديمة. */
  try{
    const __secRe = /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-ant-[A-Za-z0-9_\-]{20,}|sk-[A-Za-z0-9_\-]{32,}|AIza[0-9A-Za-z_\-]{30,})\b/g;
    const __found = text.match(__secRe);
    if(__found && __found.length){
      const __isAr = (lang === 'ar');
      const __gh = __found.find(function(s){ return /^(gh[pousr]_|github_pat_)/.test(s); });
      const __ownerUi = String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran';
      text = text.replace(__secRe, '[' + omranAttachT('axAttachSecretTag', 'سرّ حُذف من الرسالة', 'secret removed') + ']').trim();
      promptEl.value = text;
      if(__gh && __ownerUi && typeof window.omranVaultStore === 'function'){
        if(confirm(__isAr ? 'رصدتُ توكن GitHub في رسالتك. أحفظه في خزنة الأسرار المشفّرة بدل إرساله للمحادثة؟' : 'A GitHub token was detected in your message. Save it in the encrypted secrets vault instead of sending it to the chat?')){
          window.omranVaultStore('github_token', __gh).then(function(r){
            try{ settingsToast(r && r.ok ? (__isAr ? '🔐 حُفظ توكن GitHub في الخزنة' : '🔐 GitHub token saved to the vault') : ((__isAr ? '⚠️ تعذّر الحفظ: ' : '⚠️ Save failed: ') + ((r && r.error) || ''))); }catch(e){ __swallow(e, 'vault:toast'); }
          });
        }
      } else {
        try{ settingsToast('🔒 ' + omranAttachT('axAttachSecretToast', 'حُذف السرّ من رسالتك — الأسرار لا تُكتب في المحادثة', 'The secret was removed from your message — never paste secrets in chat')); }catch(e){ __swallow(e, 'vault:toast2'); }
      }
      if(!text && pendingAttachments.length === 0) return;
    }
  }catch(e){ __swallow(e, 'vault:intercept'); }
  if(pendingAttachments.some(a => a.pending)){
    alert(omranAttachT('axAttachWaitPending', 'الرجاء الانتظار حتى تنتهي معالجة المرفقات', 'Please wait until the attachments finish processing')); // v-audit-attach (cli-chat-attach-8): PDF معلَّق ليس «أرشيفًا»
    return;
  }
  /* v-video-watch: فيديو مرفق = يُشاهَد ويُسمَع (app-32) — قبل بوّابات الوسائط كي لا يُفهم «وش يقول في الفيديو؟» طلبَ إنشاء فيديو. */
  const __vwAtt = pendingAttachments.find(a => a && a.isVideoWatch); if(!__vwAtt && typeof window.omranClipSend === 'function' && window.omranClipSend(text)) return; /* v-music-upload: مقطع صوت ← بطاقته (app-47) */
  if(typeof window.omranVideoWriteSend === 'function' && omranVideoWriteGate(text, __vwAtt)){ await window.omranVideoWriteSend(text, __vwAtt); return; } if(__vwAtt && typeof window.omranVideoWatchSend === 'function'){ await window.omranVideoWatchSend(text, __vwAtt); return; } if(typeof window.omranSongSend === 'function' && window.omranSongSend(text)) return; if(typeof window.omranSongMind === 'function' && await window.omranSongMind(text)) return; /* v-song */ if(typeof window.omranToolSend === 'function' && window.omranToolSend(text)) return; /* v-tool-dock */

  /* v-media-gate: طبقتان قبل أيّ مسار وسائط كلماتيّ — (١) كلام «عن» الوسائط = لا إنشاء؛ (٢) وإلّا المصنّف الرخيص
     على الخادم. يُستدعى فقط حين تحوي الرسالة كلمة وسائط وبلا صورة مرفقة؛ تعذّره = null فتحكم التعابير المضيَّقة. */
  let __mediaLane = null;
  /* v-prov-self (المالك ١١ أكتوبر «كلّ واحد ونفسه… من غير لفّ ودوران»، ولقطة Groq وصورة «غير الاشكال» يبنيها محرّك آخر): للمالك والمزوّد
     المختار يحمل الأدوات، لا مسار وسائط في الواجهة يسبقه — لا مصنّف خفيّ، ولا تعديل/رسم/فيديو مباشر. الطلب يصل المزوّد نفسه فيقرّر
     ويرسم أو يعدّل بأداته ويقول بأيّ محرّك. يبقى كما كان: أوضاع «+» التي يختارها المالك بيده، وClaude Code، والوكيل، والأدوات المطفأة،
     وتحويل الصيغة المحلّيّ (كانفس في المتصفّح، لا محرّك). */
  const __ownerProvTurn = (function(){
    try{
      if(!(typeof omranOwnerUi === 'function' && omranOwnerUi())) return false;
      if((window.__omMode && window.__omMode !== 'web' && window.__omMode !== 'think') || window.__chatToolsOn === false) return false; // v-owner-solo-all: «بحث الويب» و«التفكير العميق» لا يختاران محرّكًا — المزوّد يبقى صاحب الطلب
      const __p = localStorage.getItem('aiapp_provider') || (typeof omranDefaultProv === 'function' ? omranDefaultProv() : 'openai'); /* v-grok-first */
      if(window.__agentModeOn === true && __p === 'claude') return false;
      if(typeof TOOL_PROVIDERS === 'undefined' || TOOL_PROVIDERS.indexOf(__p) === -1) return false;
      if(pendingAttachments.some(a => a && a.isImage) && __imgFormatIntent(text)) return false; if(omranExplodedAsk(text, pendingAttachments.some(a => a && a.isImage) || !!omranExplodedPrevImage(getCurrent()))) return false; /* v-chat-exploded: صورة + «فكّكه» = فيديو التفكيك نفسه للمالك أيضًا (أمره ٢٠ نوفمبر «في المحادثة»)، لا وصف يخمّنه المزوّد */
      return true;
    }catch(e){ __swallow(e, 'ui:prov-self'); return false; }
  })();
  try{
    const __mediaHasImg = pendingAttachments.some(a => a && a.isImage);
    if(__ownerProvTurn) __mediaLane = 'none';
    else if(text && !__mediaHasImg && __MEDIA_WORD_RE.test(text)){
      __mediaLane = __MEDIA_TALK_RE.test(text) ? 'none' : (__MEDIA_MAKE_RE.test(text) ? await omranMediaIntent(text) : null); /* v-chat-fast */
    }
  }catch(e){ __mediaLane = null; }
  /* v-owner-ui-shot-client: لقطة المالك + أمر على عنصر فيها = تعديل التطبيق — لا صور ولا فيديو ولا إعلان في هذا الدور،
     فيصل الطلب للمحادثة حيث يقرأ المزوّد الكود ويعدّله (ملاحظة UI_SHOT_NOTE في الخادم).
     إعادة التوليد والتحرير بلا مرفق جديد تعيد مرفقات الرسالة الأصليّة (attachmentsForMsg أدناه) — تُفحص هي نفسها هنا. */
  const __gateAtts = pendingAttachments.length ? pendingAttachments : (function(){
    try{
      const r = window.__chatEditRequest, c = getCurrent();
      const m = (r && c && r.projectId === c.id && Number.isInteger(r.index)) ? c.messages[r.index] : null;
      return (m && m.role === 'user' && Array.isArray(m.attachments)) ? m.attachments : [];
    }catch(e){ return []; }
  })();
  const __ownerUiShot = omranOwnerUiShotTurn(text, __gateAtts.filter(a => a && a.isImage).slice(-1)[0]);
  if(__ownerUiShot) __mediaLane = 'none'; const __explodedTurn = !__ownerUiShot && omranExplodedAsk(text, __gateAtts.some(a => a && a.isImage) || !!omranExplodedPrevImage(getCurrent())); /* v-chat-exploded-prev: أو صورته في رسالة سابقة قريبة */ /* v-chat-exploded: صورة + طلب تفكيك = فيديو التفكيك في المحادثة (يغلب إعلان الفيديو وصانع الفيديو وصورة الإعلان) */ const __adVideoTurn = !__ownerUiShot && !__explodedTurn && omranAdVideoAsk(text, __gateAtts.some(a => a && a.isImage)); if(__adVideoTurn) __mediaLane = 'none'; /* v-chat-ad-video: إعلان الفيديو للمحادثة وأداتها — لا مسار وسائط في الواجهة */
  window.__ownerUiShotTurn = __ownerUiShot; /* يُرسل مع طلب المحادثة (app-18) */
  window.__mediaGate = __mediaLane; /* للتشخيص */
  // 🎬 v525: اكتشاف طلب إنشاء فيديو → فتح صانع الفيديو مباشرة
  // إذا فيه صورة: نحلّلها بـ AI ليطلع prompt إنجليزي دقيق بدل نص المستخدم الخام
  // v-video-ad-route: «سوّ لي فيديو إعلان لمطعم» — «سوّ/سو» لم تكن في القائمة فيسقط الطلب لمسار الإعلان فيخرج صورة إعلان بدل فيديو.
  // البديل الأخير لـ«سوّ/سو» مع كلمات الفيديو الصريحة وحدها: «سو لي مقطع صوتي» و«سو لي shortcut» ليست فيديو.
  /* v-want-verbs (مسبار التوجيه ١١ أكتوبر، c8: «ودي فيديو لسيارة…»، «نبي فيديو قصير…»، «ابي كليب…» تذهب للمحادثة، و«ممكن تعمل لي فيديو»
     كذلك): أفعال الرغبة الخليجيّة (ابي/ودي/نبي/بدي/ابغا) مع أخواتها القائمة، والمخاطَب المهذّب («تسوي/تعمل») بعد أداة طلب فقط
     (ممكن/تقدر/تكفى/لو سمحت/يا ليت) — «شرح لي طريقة تسوي فيديو» ليست طلبًا. وفرع «فيديو قصير/سينمائي/عن…» كان ميّتًا (\b قبل حرف عربيّ
     لا يطابق أبدًا): صار بعد أداة طلب («ممكن فيديو قصير لشخص…»)، لا وسط أيّ جملة («رأيك في فيلم عن الحرب» ليست طلب فيديو). v-vid-make-en (تدقيق ١٨–١٩ أكتوبر): «Make me a video of…» بدأ فيديو مدفوعًا بدل الصانع — الفرع الإنجليزيّ الأوّل يشترط الاسم بعد الفعل مباشرة، فالأخير يقبل me/us وأداة التعريف وصفة قصيرة. */
  const __VID_MAKE_RE = /(?:^|[\s،,.!؟?()\"'«»:؛-])(?:(?:اعمل|اصنع|سوّي|سوي|سولي|أنشئ|انشئ|ولّد|ولد|طلعلي|طلع\s+لي|صنعلي|(?:ممكن|تقدر|تقدرين|تكفى|تكفين|لو\s*سمحت|من\s*فضلك|يا\s*ليت|ياليت|يا\s*ريت|ياريت)\s+(?:تسوي|تسوّي|تسويلي|تسوّيلي|تعمل|تعملي|تصنع|تولد|تولّد)|create|make|generate|produce)\s*(?:لي\s*)?(?:فيديو|فيديوهات|فيلم|مقطع|مقاطع|كليب|أنيميشن|انيميشن|animation|video|clip|film|reel|short)|(?:أبغى|ابغى|أبغي|ابغي|ابغا|أبغا|بغيت|أريد|اريد|ابي|أبي|ابا|أبا|ودي|ودّي|نبي|نبغى|نبغي|بدي|حاب|أحتاج|احتاج)\s*(?:لي\s*)?(?:فيديو|فيديوهات|كليب|أنيميشن|انيميشن|animation|video|clip|reel|short|(?:فيلم|مقطع|مقاطع|film)(?![^،,.!؟?]*(?:من\s+(?:ال)?(?:قصيد|رواي|سور[ةه]|كتاب|اغني|أغني)|اشوف|أشوف|نشوف|انصحني|أنصحني|صوتي))))|(?:^|[\s،,.!؟?])(?:ممكن|تكفى|تكفين|لو\s*سمحت|من\s*فضلك|يا\s*ليت|ياليت|يا\s*ريت|ياريت)\s+(?:فيلم|فيديو|مقطع)\s+(?:نفس|مثل|شبه|يوضح|يبيّن|يشرح|سينمائي|قصير|احترافي|عن\s|عمراني|فيه)|^(?:فيلم|فيديو|مقطع)\s+.{4,}|(?:^|[\s،,.!؟?()\"'«»:؛-])(?:سوّ|سو)\s*(?:لي\s*)?(?:مقطع\s+|مقاطع\s+)?(?:فيديو|فيديوهات|فيلم|كليب|أنيميشن|انيميشن)|(?:^|[\s,.!?()\"'«»:;-])(?:create|make|generate|produce)\s+(?:(?:me|us)\s+)?(?:(?:an?|the)\s+)?(?:(?:short|quick|cinematic)\s+)?(?:video|clip|film|reel|animation)\b/i;
  const __VID_Q_RE    = /^(?:كيف|ما|وش|ايش|أيش|هل|لماذا|why|how|what|can\s+i|where)\s|[؟?]\s*$/;
  if(text && !__explodedTurn /* v-chat-exploded: «سوّ فيديو يفكّكه» في المحادثة لا في الصانع */ && __VID_MAKE_RE.test(text) && !__VID_Q_RE.test(text) && __mediaLane !== 'none' && __mediaLane !== 'image' /* v-media-gate */ && typeof window.omranOpenVideoMaker === 'function'){
    const __r = await __sendRouteVideoAsk({ promptEl, text });
    if(__r !== __SEND_FALLTHRU) return __r;
  }

  // 🔒 بوابة البناء الطبيعية: أول طلب بناء → المزود يناقش الفكرة ويختم رده
  // بسؤال «تبيني أبدأ البناء؟». البناء الفعلي لا يبدأ إلا بعد موافقة صريحة
  // (نعم/ابدأ/سو...) في الرسالة التالية — بدون أي أزرار أو شرائط.
  // فعل بناء صريح في بداية الرسالة + موضوع بعده = طلب بناء حتى لو الموضوع
  // غير موجود في القوائم (ساعة، حاسبة، آلة حاسبة...). يغطي فجوة القوائم الثابتة.
  /* v-route-gate (تدقيق التوجيه ١٠ أكتوبر، مسبار ١١٥ رسالة لمستخدمة عاديّة): الذيل المفتوح «فعل + أيّ شيء» (.{2,}) جعل أشيع
     صيغة طلب خليجيّة بناءً — «سوي لي ملخص لاجتماع اليوم»، «سوي لي جدول مقارنة»، «اعمل لي ايميل ترحيب»، «Make me a logo» كانت
     تُجاب «تبيني أبدأ البناء الحين؟» على المسار القديم بلا أدوات (لا بحث ولا صور). البناء الآن فقط حين يكون المفعول به
     شيئًا يُبنى فعلًا (موقع/تطبيق/لعبة/بوت/صفحة/أداة/برنامج/سكربت/حاسبة/ساعة/متجر…) بعد الفعل مباشرةً
     (مع «لي/me» وصفات إنجليزيّة قبل الاسم). المخرجات النصّيّة تذهب للمحادثة بأدواتها. */
  const __strongBuildRe = /^\s*(?:(?:ممكن|ممكنك|لو\s*سمحت|من\s*فضلك|بليز|please|can\s*you|could\s*you|أبغى|ابغى|أبغي|ابغي|أبي|ابي|بغيت|أريد|اريد|ودّي|ودي|حاب|حابب|تقدر|تقدرين|أحتاج|احتاج|يا\s*ريت|ياريت|i\s*want|i\s*need)\s+){0,3}(?:تسوي|تسوّي|تسويلي|تصمم|تصمّم|تصميم|تبني|تبنيلي|تعمل|تعملي|تنشئ|تصنع|ابني|ابنيلي|نبني|اعمل|أعمل|سوي|سوّي|سولي|سوّلي|صمم|صمّم|انشئ|أنشئ|اصنع|build|create|make|design)\s+(?:(?:لي|لنا|ليا|إلي|الي|me|us)\s+)?(?:(?!(?:of|about|for|on|in|with|from|to|that|which|and)\b)[a-z][\w'-]*\s+){0,3}(?:ال)?(?:موقع|مواقع|تطبيق|تطبيقات|لعب[ةه]|ألعاب|العاب|بوت|شات\s*بوت|صفح[ةه]|أدا[ةه]|ادا[ةه]|أدوات|ادوات|برنامج|برامج|سكربت|سكريبت|(?:آل[ةه]|ال[ةه])\s*حاسب[ةه]|حاسب[ةه]|ساع[ةه]|متجر|لوح[ةه]\s*تحكم|داشبورد|apps?|application|web\s*site|website|site|web\s*page|webpage|page|games?|bot|chatbot|tool|script|program|calculator|clock|timer|dashboard|store|extension)(?![ء-يa-z])/i;
  /* v-route-want (إعادة التقييم ١٠ أكتوبر، ١١ من ١٢ حالة): «عطني/أبي/ممكن + موقع/تطبيق/برنامج/أداة/صفحة/لعبة» بلا فعل بناء صريح كانت تُسأل
     «تبيني أبدأ البناء؟» على المسار القديم بلا أدوات — «عطني موقع مركز خدمة العملاء»، «ابي موقع السفارة الهندية»، «أبي أفضل تطبيق لتعلم الإنجليزي»،
     «ممكن تقترح لي برنامج»، «أبي لعبة أنزلها لولدي». جلبٌ لا بناء حين: تنزيل (أنزلها/حمّل) بلا وصف صنع، أو بحث/توصية (رابط/أعرف/تقترح/«أفضل تطبيق») بلا وصف صنع
     ولا ملكيّة، أو «عطني/هات» أو «موقع/صفحة/تطبيق + جهة قائمة» (السفارة/الهيئة/وزارة…) بلا ملكيّة ولا استنساخ. «أبي تطبيق ملاحظات»، «اريد موقع لشركتي»، «ابي موقع»،
     «عطني موقع لمطعمي»، «ابي موقع لمطعمي فيه رابط واتساب»، «ابي نسخة من انستقرام» تبقى بناءً؛ والدالّة نفسها تحرس شبكة استرجاع الطلب المعلّق («تمام» بعد جواب البحث ليست موافقة)؛
     وفعل البناء الصريح (ابني/سوّي/صمّم…) والمشروع المفتوح (كود حاضر = تعديل) كما كانا. */
  const __rtBuildVerbRe = /(ابني|ابن\s|تبني|تعمل|تنشئ|تصنع|بناء|نبني|اعمل|أعمل|سوي|سوّي|صمم|صمّم|انشئ|أنشئ|انشاء|إنشاء|اصنع|سولي|سوّلي|اضف|أضف|عدل|عدّل|طور|طوّر|حدث|حدّث|build|create|make|design|develop)|(?:^|[\s،,])سوّ?(?=$|[\s،,])/i;
  const __rtGiveRe = /(?:^|[\s،,])(?:عطني|أعطني|اعطني|تعطيني|عطيني|هات|هاتي|جيب|give\s+me)(?=$|[\s،,])/i;
  const __rtDlRe = /(?:^|[\s،,.!؟?])(?:أنزل|انزل|نزّل|أحمل|احمل|حمّل)(?:ه|ها|هم)?(?=$|[\s،,.!؟?])/i; // فعل التنزيل («أنزلها لولدي»): جلب حتّى مع المستفيد؛ «صفحة تحميل لتطبيقي» صنع
  const __rtLookupRe = /(?:^|[\s،,.!؟?])(?:رابط|لينك|link|أعرف|اعرف|تقترح|تقترحين|اقترح|أنصح|انصح|تنصح|تنصحني|ترشح|رشح|رشّح|recommend|suggest|best)(?=$|[\s،,.!؟?])/i; // يُفحص قبل اسم البناء وحده: «ابي رابط موقع الهيئة» بحث، «ابي تطبيق يرسل رابط الدفع» صنع
  const __rtBestRe = /(?:أفضل|افضل|أحسن|احسن)\s+(?:موقع|مواقع|تطبيق|تطبيقات|برنامج|برامج|لعب[ةه]|ألعاب|العاب|أدا[ةه]|ادا[ةه])/;
  const __rtNounRe = /(?:موقع|مواقع|تطبيق|برنامج|لعب[ةه]|بوت|صفح[ةه]|أدا[ةه]|ادا[ةه]|متجر|\bapps?\b|website|\bsite\b|\bpage\b|\bgame\b|\bbot\b|\btool\b)/i;
  const __rtNotLookupRe = /(?:صفح[ةه]|موقع|page)\s+(?:رابط|لينك|link)(?![ء-يa-z])|(?:^|[\s،,.!؟?])و?(?:ما|مو|مب|لا|ماني)\s+(?:أعرف|اعرف)(?=$|[\s،,.!؟?])|link\s+(?:shortener|in\s+bio)|لينك\s+تري/gi; // «صفحة لينك» صنع و«(و)ما اعرف برمجة» نفي — تُحذف قبل الفحص (بلا lookbehind: سفاري قبل 16.4 يرفض الحزمة كلّها)
  const __rtEntityRe = /(?:موقع|مواقع|صفح[ةه]|رابط|تطبيق)\s+(?:ال(?:وزار|هيئ|سفار|قنصلي|دائر|بلدي|مستشف|جامع[ةه]|شرط|محكم|محاكم|مطار(?![ء-ي])|بنك|مصرف|حكوم|مجلس|ديوان)|(?:وزار[ةه]|هيئ[ةه]|سفار[ةه]|قنصلي[ةه]|بلدي[ةه]|شرط[ةه])\s+[ء-ي]{2,}|(?:بنك|مصرف|مستشف[ىي]|جامع[ةه]|دائر[ةه]|محكم[ةه]|مجلس|ديوان|مطار)\s+(?:دبي|أبوظبي|ابوظبي|الشارقة|عجمان|راشد|زايد|خليفة|الإمارات|الامارات)(?![ء-ي]))/; // جهة قائمة: «موقع السفارة»، «موقع وزارة الصحة»، «مستشفى راشد» — لا «بنك الأسئلة» ولا «مجلس الطلاب» ولا «حساب الدائرة»
  const __rtMineRe = /(?:^|[\s،,])(?:ل[ء-ي]{2,}(?:ي|نا)|حق(?:ت)?(?:ي|نا)|حگ(?:ت)?(?:ي|نا)|(?:حق|حگ)(?:ت)?\s+[ء-ي]{2,}(?:ي|نا))(?=$|[\s،,.!؟?])|\bfor\s+(?:my|our)\b/i; // ملكيّة بعد الاسم («لمطعمي/حقتي/حق مطعمي») = صنع؛ «هات لي» ليست ملكيّة
  const __rtFeatureRe = /(?:^|[\s،,])و?(?:فيه|فيها|منه|منها|به|بها|عليه|عليها|يعرض|تعرض|يحسب|تحسب|مثل|زي|نسخ[ةه]|كلون)(?=$|[\s،,])|\b(?:clone|like|with)\b/i; // وصف صنع: «موقع فيه رابط واتساب»، «انزل عليه المنتجات»، «اعرف منه»، «نسخة من انستقرام»
  const __rtCloneRe = /(?:^|[\s،,])(?:مثل|زي|نسخ[ةه]|كلون)(?=$|[\s،,])|\b(?:clone|like)\b/i;
  const __rtIsLookup = (t, code) => {
    t = String(t || '');
    if(!t || code || __rtBuildVerbRe.test(t)) return false;
    const feat = __rtFeatureRe.test(t), mine = __rtMineRe.test(t);
    if(__rtDlRe.test(t) && !feat) return true;
    const nm = __rtNounRe.exec(t), pre = (nm ? t.slice(0, nm.index) : t).replace(__rtNotLookupRe, ' ');
    if((__rtLookupRe.test(pre) || __rtBestRe.test(t)) && !feat && !mine) return true;
    return !!((__rtGiveRe.test(t) || __rtEntityRe.test(t)) && !mine && !__rtCloneRe.test(t));
  };
  const __rtCurP = ((typeof __startPid !== 'undefined' && __startPid && typeof state !== 'undefined' && state && Array.isArray(state.projects)) ? state.projects.find(p => p && p.id === __startPid) : null) || getCurrent(); // المحادثة التي كُتبت فيها الرسالة (v-parallel-chats) لا الظاهرة بعد انتظار المصنّف
  const __rtWantLookup = __rtIsLookup(text, __rtCurP && __rtCurP.code);
  // 🖼️ v330: متابعة بعد تعديل صورة (بدون مرفق جديد) → مسار تعديل الصورة مباشرة
  // بآخر صورة محفوظة — ممنوع بوابة البناء وممنوع خطة عمل («ضيفه الرابط» كانت
  // تروح للبوابة فيرسم المزود الصورة من خياله بدل تعديل الأصلية).
  // v577: قائمة سوداء للمتابعة — هذه وحدها تخرج من «تعديل نفس الصورة».
  /* v-route-write (تدقيق التوجيه ١٠ أكتوبر): «اكتب لي قصيدة قصيرة عن الصقر» بعد صورة مولَّدة كانت تذهب لخطّ الكتابة على
     الصورة (تُطبع القصيدة على الصقر بدل أن تُجاب)، و«اكتب لي دعوة لاجتماع/شهادة خبرة» تصير صورة حين يتعذّر المصنّف.
     طلب كتابة وثيقة (قصيدة/إيميل/رسالة/مقال/خطاب/تقرير…، أو «اكتب لي نص/تهنئة») بلا إشارة إلى الصورة
     (عليها/فيها/الصورة/على البطاقة/نصّ بين علامتي تنصيص) = محادثة. «اكتب عليها…» و«اكتب «عيد مبارك»» تبقى كتابة على الصورة. */
  const __rtWriteVerbRe = /(?:^|[\s،,.!؟?])(?:اكتب|أكتب|اكتبي|اكتبلي|أكتبلي|تكتب|تكتبلي|نكتب|write|compose|draft)(?=$|[\s،,.:!؟?])/i;
  const __rtImgRefRe = /عليها|فوقها|تحتها|فيها|عليه(?=$|[\s،,.!؟?])|(?:ال|لل|بال)صور[ةه]|صورتي|هالصور|(?:على|في|فوق|تحت|داخل)\s*(?:ال)?(?:بطاق[ةه]|بوستر|تصميم|خلفي[ةه]|لوح[ةه]|شعار|لوجو)|[«»"“”]|\b(?:it|image|picture|photo)\b/i;
  const __rtDocNounRe = /(?:^|[\s،,.])(?:ال)?(?:قصيد[ةه]|قصائد|شعر|إيميل|ايميل|رسال[ةه]|مقال[ةه]?|خطاب|تغريد[ةه]|تقرير|قص[ةه]|بوست|منشور|كابشن|poem|email|letter|essay|article|story|tweet|report|post|caption)(?=$|[\s،,.:!؟?])|(?:(?:اكتب|أكتب|اكتبي|تكتب)\s*لي|اكتبلي|أكتبلي|تكتبلي)\s+(?:نص|تهنئ[ةه])(?=$|[\s،,.:!؟?])/i;
  /* المراجعة: «اكتب رسالة رمضان كريم بخط ذهبي» و«اكتب رسالة: عيد مبارك» بعد صورة كتابةٌ عليها (خطّ/لون/نقطتان) لا وثيقة */
  const __rtStyleCueRe = /بخط|بالخط|خط\s*(?:ديواني|كوفي|فارسي|ثلث|رقعة|عريض|ذهبي)|بلون|باللون|ذهبي|فضي|[:：]/;
  /* v-route-suggest (المدوّنة العمياء ٢): بعد صورة شعار «اقترح لي اسم للنادي» صارت تعديلًا على الصورة فجرّت ما بعدها («عطني خمس أسماء ثانية»، «الثالث حلو»).
     طلب اقتراح نصّيّ (اسم/أسماء/عبارة/سلوقن) بلا إشارة للصورة ولا فعل وضع (حطّه/اكتبه) جوابٌ بالكلام؛ «عطني فكرة ثانية» تبقى لقطة بصريّة جديدة (__IMG_CREATIVE_RE). */
  const __rtSuggestRe = /(?:^|[\s،,.!؟?])(?:اقترح|أقترح|اقترحي|تقترح|عطني|أعطني|اعطني|عطيني|هات|suggest|give\s+me)\s+(?:(?:لي|لنا|me|us)\s+)?(?:[^\s،,.!؟?]+\s+){0,2}?(?:اسم|اسماء|أسماء|عبار[ةه]|عبارات|سلوقن|سلوغن|names?|slogans?)(?=$|[\s،,.!؟?])/i;
  const __rtPutRe = /(?:^|[\s،,.!؟?])و?(?:حط|حطه|حطها|حطيه|اكتب|اكتبه|اكتبها|ضيف|ضيفه|ضيفها|أضف|اضف|ضعه|ضعها|خل|خله|خلها|put|add|write)(?=$|[\s،,.!؟?])/i; // «اقترح اسم واكتبه على الشعار» تعديل لا اقتراح
  const __rtWriteAsk = !!(text && (__rtWriteVerbRe.test(text) && __rtDocNounRe.test(text) || (__rtSuggestRe.test(text) && !__rtPutRe.test(text))) && !__rtImgRefRe.test(text) && !__rtStyleCueRe.test(text));
  /* v-route-sticky: طلب مخرَج نصّيّ (ملخص/معلومات/نبذة/شرح/مقال…) بلا إشارة للصورة لا تُرفق له صورة الذاكرة — فيصل مسار النصّ بلا صورة وتنتهي سلسلة الصورة
     (كان «سوي لي ملخص عن تاريخ الاتحاد» بعد البوستر يحمل الصورة فيبقى «بالإنجليزي» بعده تعديلًا عليها). */
  const __rtTextOutRe = /(?:^|[\s،,.!؟?])(?:اكتب|أكتب|اكتبي|اكتبلي|سوي|سوّي|سولي|اعمل|أعمل|عطني|أعطني|اعطني|هات|ابي|أبي|ابغى|أبغى|اريد|أريد|ابا|أبا|ابغا|أبغا|ابغي|أبغي|ودي|ودّي|نبي|نبغى|بدي)\s+(?:(?:لي|لنا)\s+)?(?:[^\s،,.!؟?]+\s+)?(?:ملخص|تلخيص|معلومات|نبذ[ةه]|شرح|مقال[ةه]?|قصيد[ةه]|إيميل|ايميل|رسال[ةه]|تقرير|بوست|منشور|تغريد[ةه]|خطاب|قص[ةه]|كابشن|نقاط)(?=$|[\s،,.!؟?])/i;
  const __rtTextOut = !!(text && (__rtWriteAsk || (__rtTextOutRe.test(text) && !__rtImgRefRe.test(text))));
  /* v-route-sticky (المدوّنة العمياء + أربع مراجعات عدائيّة): «اختصرها/خله أقصر/بالإنجليزي/بأسلوب رسمي» بعد «اكتب لي قصيدة/بوست/ملخص» كانت تعدّل آخر صورة
     (lastMsgWasImageEdit تبقى مرفوعة بعد الدور النصّيّ). مراجعة نصّيّة لا تذكر الصورة، ورسالة المستخدم السابقة طلب مخرَج نصّيّ (أو مراجعات نصّيّة متتالية بعده)
     = للنصّ لا للصورة. العلامة نفسها لا تُمسّ: «خلها بالليل/الخلفية بحر/كرتون» بعد القصيدة تعدّل الصورة كما في main، و«حلوة» بينهما تُرجع سلوك main. */
  const __rtTextRevRe = /(?:^|[\s،,.!؟?])(?:اختصر|اختصره|اختصرها|اختصري|لخص|لخّص|لخصه|لخصها|قصّر|قصره|قصرها|أقصر|اقصر|أطول|اطول|طوّل|طوله|طولها|ترجم|ترجمه|ترجمها|ترجمي|بالإنجليزي|بالانجليزي|بالإنقليزي|بالعربي|بالفرنسي|رسمي|أرسمي|أسلوب|اسلوب|بأسلوب|باسلوب|صياغ[ةه]|صيغ[ةه]|نقاط|بنقاط|shorter|longer|translate|english|formal)(?=$|[\s،,.!؟?])/i;
  const __rtIsTextOut = (t) => !!(t && !__rtImgRefRe.test(t) && ((__rtWriteVerbRe.test(t) && __rtDocNounRe.test(t) && !__rtStyleCueRe.test(t)) || __rtTextOutRe.test(t) || (__rtSuggestRe.test(t) && !__rtPutRe.test(t))));
  const __rtQRe = /[؟?]\s*$|^\s*(?:وش|شو|ايش|إيش|ليش|كيف|متى|وين|هل|مين|كم|ماهو|ماهي|what|why|how|when|where|who)(?=$|[\s،,])/i; // سؤال يُجاب نصًّا
  const __rtContRe = /^\s*(?:كمل|كمّل|كمل لي|زيد|وبعد|continue|more)\s*[.!؟?]*\s*$/i;
  const __rtDocNameRe = /(?:^|[\s،,.!؟?])(?:ال)?(?:قصيد[ةه]|إيميل|ايميل|رسال[ةه]|مقال[ةه]?|بوست|منشور|ملخص|تقرير|كابشن|الكلام|الشرح|الجواب|الرد|الردّ)(?=$|[\s،,.!؟?])/i; // «اختصر القصيدة» تسمّي النصّ
  const __rtCtx = (() => { // سياق الأدوار السابقة: strict = طلب مخرَج نصّيّ صريح (أو اقتراح أسماء)، any = أو سؤال يُجاب نصًّا — عبر المراجعات و«كمل»
    const out = { strict: false, any: false };
    try{
      const ms = ((typeof __rtCurP !== 'undefined' && __rtCurP) || getCurrent() || {}).messages || [];
      let hops = 0;
      for(let i = ms.length - 1; i >= 0 && hops < 5; i--){
        const m = ms[i]; if(!m || m.role !== 'user') continue;
        const u = String(m.content || ''); if(u === String(text) && i === ms.length - 1) continue; // الرسالة الحاليّة إن دُفعت
        hops++;
        if(__rtIsTextOut(u)){ out.strict = out.any = true; break; }
        if(__rtQRe.test(u) && !__rtImgRefRe.test(u)){ out.any = true; break; }
        if((__rtTextRevRe.test(u) && !__rtImgRefRe.test(u)) || __rtContRe.test(u)) continue;
        break;
      }
    }catch(e){ __swallow(e, 'route:text-ctx'); }
    return out;
  })();
  const __rtTextRev = !!(text && __rtTextRevRe.test(text) && !__rtImgRefRe.test(text) && (__rtCtx.any || __rtDocNameRe.test(text)));
  const __rtAfterTextOut = __rtCtx.strict; // بعد طلب نصّيّ صريح: الالتقاط الشامل (__FOLLOW_ANY) مطفأ — «الثالث حلو» بعد «عطني خمس أسماء» للنصّ، والتعديل الصريح يبقى
  /* «اكتب لي دعوة/شهادة/بطاقة…» في أوّل الرسالة = وثيقة تُكتب، لا تصميم بنصّ (فعل التصميم «صمّم/سوّ» يبقى صورة) */
  const __rtWriteDocAsk = !!(text && !__rtImgRefRe.test(text) && /^\s*(?:(?:ممكن|لو\s*سمحت|من\s*فضلك|بليز|please|ساعدني)\s+)?(?:اكتب|أكتب|اكتبي|اكتبلي|أكتبلي|تكتب|تكتبلي|write)\s*(?:لي\s*|لنا\s*|me\s+)?(?:(?:a|an)\s+)?(?:ال)?(?:دعو[ةه]|شهاد[ةه]|بطاق[ةه]|تهنئ[ةه]|كرت|invitation|certificate|card)(?=$|[\s،,.:!؟?])/i.test(text));
  const __IMGF_NEW_RE = /(?:صورة|صوره|بطاق[ةه]|بوستر|ملصق|شهاد[ةه]|غلاف|بنر|لوجو|شعار|image|picture|card|poster)\s*(?:جديد[ةه]|ثاني[ةه]|أخرى|اخرى|new|another)(?=$|[\s،,.!?؟])|(?:^|[\s،,])(?:ارسم|أرسم|اصنع|انشئ|أنشئ|صمم|صمّم|ولّد|ولد|draw|create|generate|design)\s*(?:لي\s*)?(?:صورة|صوره|بطاق[ةه]|بوستر|ملصق|شهاد[ةه]|غلاف|بنر|لوجو|شعار|image|picture|card|poster|logo|banner)(?=$|[\s،,.!?؟])|(?:^|[\s،,])(?:صوّر|صور|صوره|صورة|تصور)\s?لي\s+\S/i; // v659: «صوّر لي X» = صورة جديدة، لا تعديل على السابقة
  /* v-ack-one (مسبار التوجيه ١١ أكتوبر، c8: ٧ من ١٠ رسائل شكر بعد صورة مولَّدة صارت تعديلًا مدفوعًا): قائمة شكر/موافقة واحدة
     بدل ثلاث (__IMGF_NOT_RE، __ackOnly الحرفيّتين، وفيتو __FOLLOW_DEFAULT الميّت بـ\b). كلمة شكر/موافقة وبعدها مقوّيات ومجاملات فقط
     («شكرا وايد»، «تسلم ايدك»، «مشكور ما قصرت»، «يعطيك العافية وايد حلوة»، «thanks a lot»، «تمام كذا»، «خلاص بس»).
     أيّ كلمة أخرى بعدها تُبقي الرسالة تعديلًا: «تمام بس كبر الشعار»، «حلوة بس الإضاءة قوية»، «لا، الخلفية فقط». */
  const __OMRAN_ACK_RE = /^\s*(?:هلا(?:\s*والله)?|مرحبا|السلام\s*عليكم|شكرا+|شكرًا|شكراً|مشكو+ر|مشكور[ةه]|تسلم|تسلمين|تسلمي|تسلم\s*(?:ايدك|إيدك|يدك|يمينك)|سلمت\s*(?:ايدك|يدك|يمينك)|يعطيك\s*العافي[ةه]|الله\s*يعطيك\s*العافي[ةه]|الله\s*يسلمك|الله\s*يعافيك|الله\s*يخليك|ما\s*قصّ?رت|ما\s*شاء\s*الله|ماشاء\s*الله|ماشالله|تبارك\s*الله|و?الله|تمام|ممتاز[ةه]?|رائع[ةه]?|روع[ةه]|جميل[ةه]?|حلو+[ةه]?|زين|طيب|كفو|اوك|أوك|اوكي|أوكي|نعم|ايه|أيه|ايوه|أيوه|يب|لا|خلاص|بس|ok|okay|thanks|thank\s*you|thx|nice|great|perfect|cool|awesome|good|yes|no)(?:[\s،,.!~]+و?(?:شكرا+|شكرًا|مشكور|تسلم|يعطيك\s*العافي[ةه]|الله\s*يسلمك|الله\s*يعافيك|ما\s*قصّ?رت|و?الله|تمام|ممتاز[ةه]?|رائع[ةه]?|جميل[ةه]?|حلو+[ةه]?|زين|خلاص|بس|لا|نعم|ايه|أيه|كذا|وايد|واجد|كثير|جزيلا|جزيلاً|جزيلًا|مر[ةها]|حيل|بالحيل|جدا|جدًا|جداً|حبيبي|حبيبتي|اخوي|أخوي|اختي|أختي|يا\s+[^\s،,.!؟?]+|a\s*lot|so\s*much|very\s*much|again|bro|man|thanks|thank\s*you|ok|okay|no|yes|nice|great|perfect))*[\s.!،,~…👍👌🙏❤️♥️🌹😍🥰😊💯✨🔥]*$/i;
  /* v-ack-one: فرع الشكر الحرفيّ هنا صار __OMRAN_ACK_RE المشترك («شكرا وايد» بعد صورة كانت تعديلًا لأنّها ليست «شكرا» حرفًا) */
  const __IMGF_NOT_RE = new RegExp(/^(?:وش|شو|ايش|أيش|ليش|كيف|متى|وين|فين|هل|مين|كم|لماذا|ماذا|ما|من|why|how|what|where|when|who)(?=$|[\s،,.!?؟])|[؟?]\s*$|(?:^|[\s،,])(?:ابحث|دور|اعطني|أعطني|معلومات|سعر|أسعار|اسعار|فندق|فنادق|مطعم|مطاعم|طيران|تذاكر|وظيف[ةه]|وظائف|عقار|شق[ةه]|سيار[ةه]|سيارات|أخبار|اخبار|طقس|أسهم|اسهم|ذهب|search|find|price|hotel|restaurant|flight|news|weather)(?=$|[\s،,.!?؟])|(?:^|[\s،,])(?:فيديو|حركها|حركه|حرك|صوت|video|animate|audio)(?=$|[\s،,.!?؟])/.source + '|' + __OMRAN_ACK_RE.source, 'i');
  // v725: أمر تعديل صريح يتغلّب على فلتر «سؤال معلومات» — «غيّر السيارة» و«شيل السعر» تعديلان لا بحث
  const __IMG_EDIT_VERB_RE = /(عدل|عدّل|تعديل|غير|غيّر|بدل|بدّل|امسح|احذف|ازل|أزل|شيل|صغر|صغّر|كبر|كبّر|اجعل|\bedit\b|\bchange\b|\bremove\b|\bdelete\b)/i;
  const __IMG_FOLLOW = (function(){
    try{
      const c = getCurrent();
      if(!c || !c.lastMsgWasImageEdit || !c.lastEditedImage || !c.lastEditedImage.b64) return false;
      if(__rtWriteAsk || __rtTextRev /* v-route-sticky */) return false; // v-route-write: طلب كتابة وثيقة بلا إشارة للصورة = محادثة لا كتابة عليها
      if(pendingAttachments.some(a => a.isImage)) return false;
      if(!text || text.length > 220) return false;
      if(/بوت|تطبيق|برنامج|موقع|صفحة|لعبة|لعبه|سكربت|\bapp\b|\bwebsite\b|\bpage\b|\bbot\b|\bgame\b|\bscript\b|\bcode\b|كود/i.test(text)) return false;
      if(typeof window.__isExplicitImageEdit === 'function' && window.__isExplicitImageEdit(text)) return true;
      // v577: «سوي التسريحه ذيل حصان» كانت تسقط للدردشة فترسم شخصًا جديدًا.
      // الافتراضيّ الآن: تعديل على نفس الصورة، إلّا إذا طلبت صورة جديدة أو سألت.
      if(__IMGF_NEW_RE.test(text) || (__IMGF_NOT_RE.test(text) && !__IMG_EDIT_VERB_RE.test(text))) return false;
      const __wc = String(text).trim().split(/\s+/).filter(Boolean);
      if(__wc.length < 2 && String(text).trim().length < 12) return false;
      // السطر المحذوف كان: if(typeof window.__isExplicitImageEdit === 'function') return true;
      // كان يُعيد true لأي رسالة بمجرد وجود الدالة، متجاوزاً فلتر __editVerb+__priorRef.
      const __editVerb = /(عدل|عدّل|غير|غيّر|بدل|بدّل|امسح|احذف|ازل|أزل|شيل|أضف|اضف|ضيف|حط|اكتب|أكتب|خل|اجعل|كبر|كبّر|صغر|صغّر|\bedit\b|\bchange\b|\bremove\b|\badd\b|\bput\b|\bwrite\b)/i;
      // «عليها|فيها|منها» + لواحق فعلية شائعة («اجعلها/كبّرها/غيّرها...»)
      const __priorRef = /(الصورة\s+السابقة|الصوره\s+السابقه|هذه\s+الصورة|هذي\s+الصورة|هالصورة|عليها|فيها|منها|اجعلها|كبّرها|كبرها|صغّرها|صغرها|غيّرها|غيرها|عدّلها|عدلها|احذفها|امسحها|بدّلها|بدلها|شيلها|حطّها|حطها|خذها|ازلها|أزلها|\bit\b|this\s+(?:image|picture)|previous\s+(?:image|picture))/i;
      return __editVerb.test(text) && __priorRef.test(text);
    }catch(e){ return false; }
  })();
  const __entryImageTextSpec = window.__parseImageTextSpec ? window.__parseImageTextSpec(text) : { wantsText:false };
  const __explicitImageTextRequest = !!(__entryImageTextSpec.wantsText &&
    /(?:صورة|صوره|بطاقة|بطاقه|دعوة|دعوه|بوستر|ملصق|شهادة|شهاده|غلاف|بنر|شعار|لوجو|image|picture|card|invitation|poster|banner|cover|logo)/i.test(text) &&
    !/(?:تطبيق|برنامج|موقع|صفحة|لعبة|سكربت|كود|\bapp\b|\bwebsite\b|\bpage\b|\bgame\b|\bscript\b|\bcode\b)/i.test(text)
    && !__rtWriteDocAsk /* v-route-write: «اكتب لي دعوة لاجتماع» وثيقة تُكتب لا تصميم */);
  let __gateNoBuild = false;
  let __gateApprovedText = null; // ما كتبه المستخدم فعلًا (نعم/ابدأ) ليُعرض كما هو
  let __ownerBuildAsk = false; // v-claude-code-level: طلب بناء المالك (بلا دور استئذان) — إشارة اعتماد الكود مشروعًا
  {
    /* v-route-gate: أسماء التصميم (بوستر/شعار/لوجو/بطاقة/دعوة/شهادة/تهنئة) خرجت من كلمات البناء — «صمّم لي بوستر لليوم الوطني»
       كانت تُسأل «تبيني أبدأ البناء الحين؟» ثمّ «نعم» تبني صفحة HTML. طلب التصميم يذهب للبانِي المباشر (v-route-design أدناه). */
    const GATE_BUILD_RE = /بوت|تطبيق|برنامج|موقع|صفحة|لعبة|لعبه|العاب|ألعاب|أداة|اداة|نسخة|نسخه|\bapp\b|\bwebsite\b|\bpage\b|\bbot\b|\bgame\b|\btool\b|\bclone\b/i;
    const GATE_CMD_RE = /(ابني|ابن\s|بناء|نبني|اعمل|أعمل|سوي|سوّي|صمم|صمّم|انشئ|أنشئ|انشاء|إنشاء|اصنع|ممكن|ابغي|أبغي|ابغى|أبغى|ابي(?!ض)|أبي(?!ض)|بغيت|اريد|أريد|عطني|أعطني|اعطني|هات|سولي|سوّلي|build|create|make|design|develop|\bwant\b|\bgive\b|\bcan you\b)/i;
    const GATE_FIX_RE = /(صلح|أصلح|اصلح|إصلاح|اصلاح|خطأ|خطا|أخطاء|اخطاء|مشكل|عطل|توقف|خرب|ما\s*يشتغل|مو\s*شغال|لا\s*يعمل|\bfix\b|\berror\b|\bbug\b|\bdebug\b|\bbroken\b)/i;
    /* v-loc-not-build (لقطة المالك ١ أكتوبر: «دي تو دي عجمان — عطني الموقع» فرجع ردّ فارغ): «موقع» + «عطني» كانتا تفتحان
       بوّابة البناء فتُطفأ الأدوات (لا بحث) ويُطلب من النموذج «تبيني أبدأ البناء؟». «الموقع/موقعه» المعرّف أو المضاف طلبُ
       مكان أو رابط موجود لا بناء موقع — يُحذف من نصّ الفحص ما لم يكن في الرسالة فعل بناء صريح (ابني/سوّي/صمّم…). */
    const GATE_HARD_RE = /(ابني|ابن\s|بناء|نبني|اعمل|أعمل|سوي|سوّي|صمم|صمّم|انشئ|أنشئ|انشاء|إنشاء|اصنع|سولي|سوّلي|build|create|make|design|develop)/i;
    const __gateText = (text && !GATE_HARD_RE.test(text)) ? String(text).replace(/(?:ال|بال|لل)موقع(?![ء-ي])|موقع(?:ه|ها|هم|هن|ك|كم|ي|نا)(?![ء-ي])/g, ' ') : text;
    const GATE_APPROVE_RE = /^\s*(نعم|أجل|اجل|اي(?:ه|وه|وا)?|إيه?|أيوه|ايوه|يلا|يالله|ابدأ|أبدأ|ابدا|ابدي|ابنيه?|ابنيها|سو|سوه|سوها|سويها|سوي|تمام|اوك|أوك|اوكي|اوكيه|موافق|زين|طيب|وافقت|yes|ok|okay|go|start|build)[\sء-ي!.،؟]{0,30}$/i;
    // الطلب المعلّق يُحفظ في localStorage أيضًا حتى لا يضيع عند تحديث الصفحة
    // بين سؤال «تبيني أبدأ؟» وموافقة المستخدم.
    let __pend = window.__pendingBuildPrompt;
    if(!__pend){ try{ __pend = localStorage.getItem('aiapp_pending_build') || null; }catch(e){ __swallow(e, "misc:app-09-attach#7"); } }
    // رسالة تحتوي طلب بناء كامل (فعل + موضوع مثل «ابني لي لعبة») = طلب جديد،
    // وليست موافقة قصيرة مثل «نعم/ابدأ» — حتى لو بدأت بكلمة تشبه الموافقة.
    // v285: نص ملصوق (طويل/متعدد الأسطر/قوائم وإشعارات 📋⬜) بدون فعل بناء صريح
    // في البداية = ليس طلب بناء أبدًا — يروح نقاش عادي فقط.
    const __looksPasted = !!(text && !__strongBuildRe.test(text) && (
      text.length > 400 ||
      text.split('\n').length >= 6 ||
      /[📋⬜☐🔹▪•✔️]/.test(text) ||
      /^\s*(?:[-*]|\d+[.)])\s+\S.*\n\s*(?:[-*]|\d+[.)])\s+\S/m.test(text)
    ));
    const __isFullBuildReq = !!(text && !__looksPasted && ((GATE_BUILD_RE.test(__gateText) && GATE_CMD_RE.test(text) && !__rtWantLookup /* v-route-want */) || __strongBuildRe.test(text)));
    // 🤝 v345: موافقة قصيرة («نعم/تمام/يلا») بعد عرض بناء من المزود نفسه في
    // رده السابق («أقدر أبنيلك أداة... تبيني أبدأ فيها؟») = موافقة تنفيذ فورية
    // على ما عرضه المزود، لا إعادة تشغيل الطلب السابق المرفوض.
    let __offerApproved = false;
    if(text && !__isFullBuildReq && GATE_APPROVE_RE.test(text)){
      try{
        const __gp = getCurrent();
        const __ms = __gp ? __gp.messages : [];
        const __lastA = [...__ms].reverse().find(m => m.role === 'assistant' && m.content && !m.code);
        const OFFER_RE = /(تبيني\s*أبدأ|تبيني\s*ابدأ|تبي\s*أبدأ|تبغى\s*أبدأ|أبنيلك|ابنيلك|أبنيها|ابنيها|أسويها|اسويها|أسوي\s*لك|اسوي\s*لك|نبدأ\s*فيها|أبدأ\s*فيها|تبيني\s*أسوي|تبيني\s*اسوي|تبيني\s*أبنيها|أبدأ\s*البناء|shall i build|want me to build|start building)/i;
        if(__lastA && OFFER_RE.test(String(__lastA.content))) __offerApproved = true;
      }catch(e){ __swallow(e, "misc:app-09-attach#8"); }
    }
    // شبكة أمان إضافية: لو ضاع الطلب المعلّق نهائيًا، نسترجعه من آخر رسالة
    // بناء كتبها المستخدم في نفس المشروع.
    if(!__pend && !__offerApproved && text && !__isFullBuildReq && !(typeof omranOwnerUi === 'function' && omranOwnerUi()) && GATE_APPROVE_RE.test(text)){
      try{
        const __gp = getCurrent();
        const __ms = __gp ? __gp.messages : [];
        // آخر طلب بناء كتبه المستخدم في هذا المشروع
        const __cand = [...__ms].reverse().find(m => {
          const __t = String(m.apiText !== undefined ? m.apiText : (m.content || ''));
          return m.role === 'user' && GATE_BUILD_RE.test(__t) && GATE_CMD_RE.test(__t);
        });
        // v-route-want: «تمام/زين/شكرًا» بعد جواب بحث ليست موافقة على بناء ما بُحث عنه — ولا على طلب أقدم منه
        const __lastU = (__cand && !__rtIsLookup(String(__cand.apiText !== undefined ? __cand.apiText : (__cand.content || '')), __gp && __gp.code)) ? __cand : null;
        if(__lastU){
          const __idx = __ms.lastIndexOf(__lastU);
          // إذا ما انبنى كود فعلي بعد ذلك الطلب → «ابدأ» معناها الموافقة على بنائه
          const __builtAfter = __ms.slice(__idx + 1).some(m => m.role !== 'user' && m.code);
          if(!__builtAfter) __pend = String(__lastU.apiText !== undefined ? __lastU.apiText : __lastU.content);
        }
      }catch(e){ __swallow(e, "misc:app-09-attach#9"); }
    }
    const __setPend = (v)=>{ window.__pendingBuildPrompt = v; try{ if(v) localStorage.setItem('aiapp_pending_build', v); else localStorage.removeItem('aiapp_pending_build'); }catch(e){ __swallow(e, "save:app-09-attach#10"); } };
    if(__offerApproved && text && !__isFullBuildReq && !(typeof omranOwnerUi === 'function' && omranOwnerUi()) /* v-owner-solo-all: «نعم»/«نعم ادمج» من المالك تصل الخادم ومزوّده كما كتبها — بوّابة «ادمج» تقرأ كلامه هو، ومزوّده يرى عرضه في السجلّ */ && GATE_APPROVE_RE.test(text)){
      // موافقة على عرض المزود نفسه → يبني بالضبط ما عرضه، فورًا وبالكامل.
      __gateApprovedText = text;
      text = 'نعم، ابدأ الآن ببناء الأداة/التطبيق الذي عرضته في ردك السابق بالكامل.';
      window.__buildOfferApproved = true;
      __setPend(null);
    } else if(__pend && text && !__isFullBuildReq && !(typeof omranOwnerUi === 'function' && omranOwnerUi()) && GATE_APPROVE_RE.test(text)){
      // موافقة → نفّذ طلب البناء الأصلي كاملًا الآن (ويظهر بالمحادثة ما كتبه المستخدم فقط).
      __gateApprovedText = text;
      text = __pend;
      __setPend(null);
    } else if(text && !__IMG_FOLLOW && !__explicitImageTextRequest && !__looksPasted && ((GATE_BUILD_RE.test(__gateText) && GATE_CMD_RE.test(text) && !__rtWantLookup /* v-route-want */) || __strongBuildRe.test(text)) && !GATE_FIX_RE.test(text)
      && !(typeof omranOwnerUi === 'function' && omranOwnerUi()) /* v-claude-code-level (المالك: «ولا يبني ولا يقرى»): لا دور استئذان للمالك — طلبه أمر، يُبنى في الدور نفسه بالأدوات */
      && !omranEditBigOpen(getCurrent())){ // v-chat-edit: «ممكن تغيّر … في اللعبة» على تصميم كبير تعديلٌ برقع، لا بناء يُستأذن
      __setPend(text);
      __gateNoBuild = true;
    } else if(text){
      __setPend(null);
    }
    /* v-claude-code-level: «أبي لعبة ثعبان» كانت تمرّ بالبوّابة فتُعلَّم بـ«نعم»؛ المالك بلا بوّابة الآن، فتُحفظ نيّة البناء هنا
       بشرط البوّابة نفسه — والسؤال («how does the app build…»، «كيف…») ليس طلب بناء. */
    __ownerBuildAsk = !!(typeof omranOwnerUi === 'function' && omranOwnerUi() && (__offerApproved /* v-owner-solo-all: موافقته على عرض بناء — بلا تبديل كلامه */ || __isFullBuildReq && !__IMG_FOLLOW && !__explicitImageTextRequest && !GATE_FIX_RE.test(text)
      && (__strongBuildRe.test(text) || !/^\s*(?:وش|شو|ايش|إيش|أيش|ليش|ليه|كيف|متى|وين|فين|هل|مين|كم|لماذا|ماذا|how|what|why|where|when|who|which|does|do|is|are)(?=$|[\s،,.!?؟])/i.test(text))));
  }

  // Guest gate: users without an account get GUEST_MSG_LIMIT free messages,
  // then must log into an existing account (or sign up) to keep chatting.
  if(!authGet('aiapp_auth_token')){
    if(window.getGuestMsgCount() >= window.GUEST_MSG_LIMIT){
      window.requireLogin('guestLimit');
      return;
    }
    window.incrementGuestMsgCount();
  }

  try{ window.__fbCountMsg && window.__fbCountMsg(); }catch(_){ __swallow(_, "auth:app-09-attach#11"); }

  /* v-parallel-chats: لو انتقل المستخدم أثناء التصنيف تبقى الرسالة في محادثتها التي كُتبت فيها */
  let cur = (__startPid && String(state.currentId) !== String(__startPid))
    ? (state.projects.find(p => p && p.id === __startPid) || getCurrent()) : getCurrent();
  if(!cur){
    const id = 'p_' + Date.now();
    cur = {id, title: (text || (pendingAttachments[0] && pendingAttachments[0].name) || 'مشروع').slice(0, 30), messages: [], code: '', codeType: 'html'};
    state.projects.push(cur);
    state.currentId = id;
  }
  __runPid = cur.id;
  const __editReq = window.__chatEditRequest;
  const __editIndex = (__editReq && __editReq.projectId === cur.id && Number.isInteger(__editReq.index) &&
    __editReq.index >= 0 && __editReq.index < cur.messages.length && cur.messages[__editReq.index].role === 'user') ? __editReq.index : -1;
  const __editedOriginal = __editIndex >= 0 ? cur.messages[__editIndex] : null;
  if(cur.messages.length === 0 && !cur.inspire){ // تجربة «الإلهام» تبقى باسمها عند أوّل تعديل
    cur.title = (text || (pendingAttachments[0] && pendingAttachments[0].name) || 'مشروع').slice(0, 30);
  }

  // عند إعادة التوليد نعيد استخدام مرفقات السؤال الأصلي؛ وعند التحرير مع
  // مرفقات جديدة نعتمد الجديدة. هكذا لا تضيع الصورة/الملف بصمت.
  const attachmentsForMsg = pendingAttachments.length ? pendingAttachments.slice() :
    (__editedOriginal && Array.isArray(__editedOriginal.attachments) ? __editedOriginal.attachments.filter(a => !(a && a.isAudioClip)) : []); // v-music-upload: بلا بايتات ولا نصّ — كان يصل المزوّد «undefined»
  /* v-regen-fullfile: المرفق المحفوظ معاينة ٦٠٠٠ حرف (v-attach-light) — إعادة التوليد والتحرير
     كانت ترسلها للنموذج فيقول «الملفّ مقطوع». النصّ الكامل يُستعاد من IndexedDB في نسخة. */
  for(let __i = 0; __i < attachmentsForMsg.length; __i++){
    const __a = attachmentsForMsg[__i];
    if(!__a || !__a.textFullId || typeof idbGet !== 'function') continue;
    try{
      const __full = await idbGet(__a.textFullId);
      if(typeof __full === 'string' && __full.length > String(__a.text || '').length) attachmentsForMsg[__i] = Object.assign({}, __a, { text: __full });
    }catch(e){ __swallow(e, 'upload:regen-fullfile'); }
  }
  const imageAttachments = attachmentsForMsg.filter(a => a.isImage); const __prevForChat = omranPrevImageForChat(cur, imageAttachments); // v-two-images: قبل أن يكتب المرفق فوق lastEditedImage
  const textAttachments = attachmentsForMsg.filter(a => !a.isImage);
  /* v-file-analyze: ملف نصّي/كودي مرفق بلا أمر بناء صريح = طلب تحليل لا بناء.
     بدونه كان وجود كود سابق في المشروع (cur.code) يكفي لتصنيف الرسالة بناءً،
     فيُلصَق تحذير «لم يصل كود من المزوّد» في ذيل تحليل صحيح تمامًا. */
  const __fileAnalyze = !!(textAttachments.length && !__strongBuildRe.test(text)
    && !/(?:ابني|ابن\s|بناء|نبني|اعمل|أعمل|سوي|سوّي|صمم|صمّم|انشئ|أنشئ|اصنع|build|create|make|design)\s*(?:لي\s*)?[^\n]{0,20}(?:تطبيق|موقع|صفحة|لعبة|برنامج|بوت|أداة|اداة|app|website|page|game|bot|tool)/i.test(text || ''));

  // Build the text sent to the AI: original text + any text-file contents appended as code blocks
  let apiText = text;
  try{ if(window.__omMode==='think') apiText = (lang==='ar'?'فكّر بعمق خطوة بخطوة، وحلّل الاحتمالات قبل أن تجيب.\n\n':'Think deeply, step by step, before answering.\n\n') + apiText; else if(window.__omMode==='learn') apiText = (lang==='ar'?'اشرح لي كمعلّم صبور: خطوات مرقّمة، أمثلة بسيطة، ثمّ سؤال يختبر فهمي.\n\n':'Teach me patiently: numbered steps, simple examples, then one question.\n\n') + apiText; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:4513'); /* guard-ok — cleanup, intentional */ }
  textAttachments.forEach(a => {
    apiText += (apiText ? '\n\n' : '') + '📄 ' + a.name + ':\n```\n' + a.text + '\n```';
  });
  // 🛠️ أدوات إضافية: بيانات CSV/Excel → ملخص إحصائي + تعليمة تحليل بجداول Markdown
  const dataAttachments = textAttachments.filter(a => /\.(csv|tsv|xlsx)$/i.test(a.name || ''));
  if(dataAttachments.length){
    dataAttachments.forEach(a => {
      if(/\.(csv|tsv)$/i.test(a.name || '')){
        const s = summarizeCsvText(a.text || '');
        if(s) apiText += '\n\n📊 ' + a.name + ' (quick stats):\n' + s;
      }
    });
    apiText += '\n\n[SYSTEM: The user attached data file(s). Analyze the data carefully and present your findings using clear Markdown tables, key statistics, and insights. Answer in the user\'s language.]';
  }
  if(imageAttachments.length){
    apiText += (apiText ? '\n\n' : '') + '[' + t('imagesAttachedNote') + ': ' + imageAttachments.map(a => a.name).join(', ') + ']';
  }

  // 🧠 ذاكرة الصور (v293): طلب يذكر «الصورة/صورتي» بدون مرفق جديد → أرفق آخر
  // صورة من المحادثة تلقائيًا (للتعديل أو السؤال) حتى لو مرّت رسائل نصية بينهما.
  try{
    const __memRefRe = /(الصورة|الصوره|هالصورة|هالصوره|صورتي|بالصورة|بالصوره|للصورة|للصوره|نفس الصورة|نفس الصوره|نفس الشعار|هالشعار|شعاري|الشعار السابق|الشعار اللي|الشعار الي|نفس اللوجو|هاللوجو|اللوجو اللي|اللوجو الي|the image|this image|that image|the photo|this photo|the picture|this picture|same logo|this logo|that logo)/i;
    if(!imageAttachments.length && cur.lastEditedImage && cur.lastEditedImage.b64 && text && __memRefRe.test(text)){
      imageAttachments.push({ isImage: true, name: 'memory.png', mime: cur.lastEditedImage.mime || 'image/png', dataUrl: 'data:' + (cur.lastEditedImage.mime || 'image/png') + ';base64,' + cur.lastEditedImage.b64, _fromMemory: true });
    }
    // v473c: بعد «وصلتني الصورة» أي رسالة تالية قصيرة تُرفق الصورة المحفوظة تلقائياً
    // v-memory-one-hop: قفزة واحدة فقط — الدور السابق مباشرةً حمل صورة حقيقيّة (v574 يبقي العلم
    // مرفوعًا عبر الرسائل، فكان أيّ نصّ قصير يعيد الصورة إلى الأبد). الإشارة الصريحة أعلاه تبقى دائمًا.
    if(!imageAttachments.length && cur.lastEditedImage && cur.lastEditedImage.b64 && !__rtWriteAsk /* v-route-write */ && !__rtTextOut && !__rtTextRev /* v-route-sticky */ && cur.lastMsgWasImageEdit && text && text.length <= 220 && omranPrevTurnHadImage(cur.messages)){
      imageAttachments.push({ isImage: true, name: 'memory.png', mime: cur.lastEditedImage.mime || 'image/png', dataUrl: 'data:' + (cur.lastEditedImage.mime || 'image/png') + ';base64,' + cur.lastEditedImage.b64, _fromMemory: true });
      /* الصورة أُرفقت بالتخمين لا بالطلب: النموذج يتجاهلها بصمت إن لم تكن الرسالة عنها (بدل «الصورة المرفقة لا علاقة لها…») */
      apiText += (apiText ? '\n\n' : '') + '[ملاحظة للنموذج: الصورة memory.png أُرفقت تلقائيًّا من ذاكرة المحادثة لأنّ الرسالة قد تشير إليها. إن كانت الرسالة لا تخصّ الصورة فتجاهلها تمامًا: لا تذكرها ولا تصفها ولا تقل إنّها لا علاقة لها بالسؤال، وأجب عن الرسالة وحدها.]';
    }
    /* v-img-mix (مراجعة): في وضع «دمج نانو + GPT» بعد صورة، رسالة ليست طلب صورة جديدة = تعديل على آخر نسخة. التقرير رسالة منفصلة
       بعد الصورة فكان فحص «الدور السابق حمل صورة» يفشل، فتُرسم صورة جديدة من «خلها سوداء» وحدها. */
    if(!imageAttachments.length && window.__omMode === 'image_mix' && cur.lastEditedImage && cur.lastEditedImage.b64 && cur.lastMsgWasImageEdit && text && text.length <= 300 && !__IMGF_NEW_RE.test(text)){
      imageAttachments.push({ isImage: true, name: 'memory.png', mime: cur.lastEditedImage.mime || 'image/png', dataUrl: 'data:' + (cur.lastEditedImage.mime || 'image/png') + ';base64,' + cur.lastEditedImage.b64, _fromMemory: true });
    }
    /* v-guide: نعيد نفس اللقطة مع الرسائل التالية داخل جلسة الإرشاد، وإلا أجاب
       النموذج من ذاكرته عن شكل البرنامج بدل الشاشة التي أمام المستخدم.
       السقف (٦ أدوار / ٤٠٠ حرف) يحدّ تكلفة إعادة الإرسال. */
    if(!imageAttachments.length && cur.guideOn && cur.guideShot && cur.guideShot.b64 && text && text.length <= 400 && (cur.guideTurns || 0) < 6){
      cur.guideTurns = (cur.guideTurns || 0) + 1;
      imageAttachments.push({ isImage: true, name: 'screen.png', mime: cur.guideShot.mime || 'image/png', dataUrl: 'data:' + (cur.guideShot.mime || 'image/png') + ';base64,' + cur.guideShot.b64, _fromMemory: true, _screenshot: true, _guide: true });
      }
  }catch(e){ __swallow(e, "upload:app-09-attach#12"); }
  const __textAtPush = String(text || ''); // v-img-wire: مرجع لحساب ما يُضاف إلى النصّ لاحقًا في هذا الدور
  const __nextUserMessage = {role: 'user', content: (__gateApprovedText || text) || (t('imagesAttachedNote')), attachments: attachmentsForMsg.length ? attachmentsForMsg : undefined};
  if(__editIndex >= 0){
    // ChatGPT-like branch semantics في مخزن خطّي: التعديل يلغي الردود اللاحقة
    // ثم يولّد جوابًا جديدًا من الرسالة المعدّلة، بلا نسخ السؤال مرتين.
    cur.messages.splice(__editIndex, cur.messages.length - __editIndex, __nextUserMessage);
  } else {
    cur.messages.push(__nextUserMessage);
  }
  cur.updatedAt = Date.now(); // v-chat-order: آخر محادثة كتب فيها المستخدم تصعد أوّل القائمة
  document.body.classList.remove('omranWelcome');
  try{
    const __hw = document.getElementById('huaweiHeroWrap'); if(__hw) __hw.style.setProperty('display', 'none', 'important');
    const __hero = document.getElementById('omranHero'); if(__hero) __hero.style.setProperty('display', 'none', 'important');
    const __tools = document.getElementById('sectionsToolsOverlay'); if(__tools) __tools.classList.remove('show');
  }catch(_e){ typeof __swallow === 'function' && __swallow(_e, 'app-09-attach:4575'); /* guard-ok */ }
  /* v-attach-light (بلاغ المالك «الشاشة تثقل لما أرفع ملفات»): نصّ المرفق الكامل
     (قد يبلغ مئات الكيلوبايتات للملف) لزِم فقط لبناء apiText لهذا الدور — وقد بُني
     أعلاه بالكامل والنموذج سيستلمه. الإبقاء عليه كاملًا داخل كل رسالة يُضخّم الحالة
     فيُثقل كلّ حفظ/نسخ/مزامنة/رسم، فيتجمّد التمرير والتطبيق كله عند تراكم الملفات.
     نُبقي معاينةً خفيفة فقط في الرسالة المحفوظة؛ الإرسال الحاليّ يستخدم apiText
     الكامل بلا تأثّر (السجل اللاحق يقصّ لكلّ رسالة أصلًا). */
  try{
    (attachmentsForMsg || []).forEach(a => {
      if(a && !a.isImage && !a.isVideo && typeof a.text === 'string' && a.text.length > 6000){
        /* v-attach-viewfull (المالك «الملفّ غير كامل في العارض»): كان يُقصّ إلى ٦٠٠٠ حرف
           لتخفيف حالة الرسائل، فيظهر ناقصًا عند إعادة فتحه في تبويب «الكود». الآن النصّ
           الكامل يُحفظ مرّة واحدة في IndexedDB (خارج الحالة الثقيلة) والرسالة تحمل معاينة
           خفيفة + معرّف الاستعادة؛ العارض يفتح الكامل من المخزن (app-04). الإرسال للنموذج
           لا يتأثّر — يُبنى من المرفق الكامل قبل هذا التخفيف. */
        try{
          if(!a.textFullId){
            var __tid = 'atxt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
            if(typeof idbSet === 'function'){ idbSet(__tid, a.text).catch(function(){ /* المخزن قد يكون مقفلًا — تبقى المعاينة */ }); a.textFullId = __tid; }
          }
        }catch(e2){ typeof __swallow === 'function' && __swallow(e2, 'app-09-attach:4595'); /* المعاينة تكفي عند تعذّر المخزن */ }
        /* البطاقة تعرض حجم الملفّ وأسطره الحقيقيّة لا حجم المعاينة */
        try{ a.fullBytes = new Blob([a.text]).size; }catch(e3){ a.fullBytes = a.text.length; }
        a.fullLines = a.text.split('\n').length;
        a.text = a.text.slice(0, 6000) + '\n… (اختُصر للعرض — انقر لفتح الملفّ كاملًا)';
      }
    });
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:4602'); /* guard-ok — التخفيف تحسينيّ */ }
  window.__chatEditRequest = null;
  setChatEditNotice(false);
  promptEl.value = window.__omranTyped || ''; window.__omranTyped = '';
  try{ window.__promptAutoGrow && window.__promptAutoGrow(); }catch(e){ __swallow(e, "upload:app-09-attach#13"); }
  try{ $('#btnSend').classList.remove('ready'); }catch(e){ __swallow(e, "upload:app-09-attach#14"); }
  pendingAttachments = [];
  renderAttachStrip();
  // v462: توقيت — CSS class msg-anim يضاف أثناء بناء العنصر لمدة 800ms
  window.__userAnimUntil = Date.now() + 800;
  renderAll();
  saveState();

  const sendBtn = $('#btnSend');
  sendBtn.disabled = true;
  sendBtn.innerHTML = '<span class="spinner"></span>';

  // Let the ⏹️ button cancel this in-flight request; it lights up while
  // generating so the user knows they can stop it and edit their message.

  /* v-parallel-chats: متحكّم هذا الطلب وحده باسم محادثته؛ المرآة genAbortController وزرّ الإيقاف يتبعان المعروضة */
  const __runCtl = new AbortController();
  const __run = __omranRunStart(cur.id, __runCtl);
  // دوالّ المزوّدين تأخذ إشارة الإيقاف من ردّ النداء (onDelta.__signal) لا من المرآة العامّة
  const __sigFn = (fn) => { try{ if(fn){ fn.__signal = __runCtl.signal; fn.__status = chatStatus; fn.__chat = cur; /* v-img-run-bind */ } }catch(e){ __swallow(e, 'chat:run-sig'); } return fn; };
  /* v-diag-turn (تشخيص «النص الطويل ما يرد»): نلتقط نتيجة الدور لنعرف السبب
     الحقيقي — لو انتهى الدور بلا رد ظاهر نعرض سطرًا فيه المزوّد وطول الرد والوقت
     والخطأ. طول رد>0 بلا ظهور = عطل عرض؛ طول 0 = المزوّد رجّع فارغًا؛ خطأ = مهلة/شبكة. */
  window.__diagTurn = { t0: Date.now(), provider: '', replyLen: -1, err: '', toolsErr: '', path: '' };
/* v-err-human: أخطاء الشبكة العابرة كانت تنزل خامًا في المحادثة
   («⚠️ Load failed» عند مستخدمة حقيقية) — تُترجم لعربي واضح مع إرشاد. */
function __friendlyErr(e){
  var m = (e && e.message) ? String(e.message) : String(e || '');
  if(/Load failed|Failed to fetch|NetworkError|network error|The Internet connection|cancelled|ERR_NETWORK|ERR_INTERNET/i.test(m)){
    return omranAttachT('axAttachNetDrop', // v-audit-attach: كان عربيًّا/إنجليزيًّا فقط
      'انقطع الاتصال لحظة أثناء الرد 📡 — أعد إرسال سؤالك وسيصلك الجواب.',
      'Connection dropped for a moment 📡 — resend your question.');
  }
  return m;
}

  const thinkingDiv = document.createElement('div');
  thinkingDiv.className = 'msg assistant'; thinkingDiv.style.contentVisibility = 'visible'; // v-chat-wait: على cv-ok تبقى الفقاعة الجديدة ٤px حتّى يُرسم إطار، فيقع التمرير قبل نموّها وتنقصّ تحت الصندوق
  if(__mine()) messagesEl.appendChild(thinkingDiv);
  // v-parallel-chats: الإزالة المقصودة تُعلَّم فلا تُعاد الفقاعة حين يرجع المستخدم إلى المحادثة
  thinkingDiv.remove = function(){ thinkingDiv.__gone = true; try{ if(thinkingDiv.__thinkBox) thinkingDiv.__thinkBox.remove(); }catch(e){ __swallow(e, 'chat:think-box'); } return Element.prototype.remove.call(thinkingDiv); };
  __run.thinking = thinkingDiv;
  thinkingDiv.__signal = __runCtl.signal;
  // شريط الحالة: يُظهر خطوات العمل بدل انتظار صامت. v-chat-wait: «يعمل…» فورًا (كان «جارٍ البناء...» ثابتًا لكلّ رسالة حتّى يردّ الخادم)
  const chatStatus = makeChatStatus(thinkingDiv); chatStatus.phase('✦', t('cwWorking'));
  window.__chatStatus = chatStatus; // v-parallel-chats: للمسارات القديمة؛ هذا الطلب يكتب في شريطه هو (chatStatus)
  if(__mine()) anchorLastUserMsgTop(thinkingDiv);

  // A "continue with this only" selection (one or more providers picked from a
  // previous ask-all round) always takes priority: it lets the user keep
  // chatting with a custom subset of providers without needing to re-check
  // "ask all". If nothing is pinned, fall back to the ask-all checkbox.
  let customProviders = (cur.continueProviders && cur.continueProviders.length) ? cur.continueProviders.slice() : null;
  // 🎭 فريق العمل الثلاثي (خطة المدرب عمران):
  //   1. نقاش/أسئلة عادية  → Gemini Flash (مجاني وسريع) واحتياطه Claude Haiku.
  //   2. إصلاح/تعديل كود موجود → Claude Sonnet "خلف الكواليس".
  //   3. بناء تطبيق/موقع/بوت  → اسأل الكل بالدمج (بدون أي تغيير).
  /* v-route-gate: أسماء التصميم خرجت من هنا أيضًا — بعد خروجها من البوّابة كانت «ممكن تكتب لي دعوة» و«أبغى بوستر» ستسقط
     إلى «اسأل الكل» القديم بتعليمة «This turn is a BUILD request» فتُبنى صفحة HTML؛ تذهب للمحادثة بأدواتها أو للبانِي. */
  const __routeBuildRe = /بوت|تطبيق|برنامج|موقع|صفحة|لعبة|لعبه|العاب|ألعاب|أداة|اداة|نسخة|نسخه|\bapp\b|\bwebsite\b|\bpage\b|\bbot\b|\bgame\b|\btool\b|\bclone\b/i;
  const __routeFixRe = /(صلح|أصلح|اصلح|إصلاح|اصلاح|خطأ|خطا|أخطاء|اخطاء|مشكل|عطل|توقف|خرب|ما\s*يشتغل|مو\s*شغال|لا\s*يعمل|\bfix\b|\berror\b|\bbug\b|\bdebug\b|\bbroken\b)/i;
  // ✏️ نية تعديل على المشروع المفتوح: فعل تعديل (عدّل/غيّر/حط/بدل/خل...) +
  // عنصر داخل التصميم (نص/شعار/لون/خلفية/زر...) → يروح لمسار التعديل الحقيقي
  // (Claude + الكود الحالي + إلزام إرجاع الملف كاملاً) بدل وضع النقاش الممنوع
  // فيه الأكواد — هذا كان سبب رد "تم عدّلت" الوهمي بدون أي تغيير فعلي.
  const __editVerbRe = /(عدل|عدّل|غير|غيّر|بدل|بدّل|ضيف|أضف|اضف|حط|خل|اجعل|زيد|زد|كبر|كبّر|صغر|صغّر|لون|لوّن|احذف|امسح|ازل|أزل|شل|شيل|رتب|حسن|حسّن|كتب|اكتب|أكتب|وضح|وضّح|\badd\b|\bchange\b|\bedit\b|\breplace\b|\bremove\b|\bmake\b|\bset\b|\bput\b)/i;
  const __editObjRe = /(نص|كلام|كلمة|جملة|عبارة|شعار|لوجو|لون|ألوان|الوان|خلفية|صورة|زر|عنوان|اسم|أسماء|اسماء|تصميم|صفحة|خط|حجم|مكان|رقم|تاريخ|شكل|أيقونة|ايقونة|إطار|اطار|بطاقة|بوستر|دعوة|شهادة|مستطيل|مربع|دائرة|دايرة|خانة|خانه|عنصر|قسم|جزء|سطر|جدول|قائمة|أصفر|اصفر|أحمر|احمر|أخضر|اخضر|أزرق|ازرق|ذهبي|فضي|أسود|اسود|أبيض|ابيض|بنفسجي|وردي|برتقالي|\btext\b|\blogo\b|\bcolor\b|\bbackground\b|\bbutton\b|\btitle\b|\bfont\b|\bimage\b|\bname\b|\bbox\b|\brectangle\b|\bcircle\b|\bsection\b|\brow\b)/i;
  // سؤال استفهامي واضح (شو/كيف/ليش...) = نقاش، مو أمر تعديل.
  /* v-arabic-wordb: كان `\b` بعد الكلمات العربيّة فلا يطابق سؤالًا عربيًّا واحدًا — «كيف اضيف ميزة البحث؟» والمشروع مفتوح كانت أمر تعديل للكود */
  const __questionStartRe = /^(?:شو|وش|ايش|إيش|كيف|ليش|ليه|هل(?!\s+(?:تقدر|تقدرين|ممكن|بإمكانك|بامكانك|تستطيع|تستطيعين|يمكنك)(?=$|[\s،,]))|متى|وين|كم|ما هو|ماهو|من هو)(?=$|[\s،,.!؟?])|^(?:what|how|why|when|where|who)\b/i; /* rel-4: «هل تقدر/هل ممكن تضيف…» طلب تعديل لا سؤال */
  // مشروع مفتوح + فعل تعديل → مسار التعديل الحقيقي حتى لو العنصر مو في القائمة
  // (كان "شيل المستطيل الأصفر" يروح للنقاش فيرد "شلت" بدون أي كود — خطأ 26/7).
  /* v-img-write-first (لقطة عمران: أرفق صورته وطلب الكتابة عليها فرسم
     التطبيق طفلًا آخر): وجود كود سابق بالمحادثة كان يخطف «اكتب عليها…»
     لمسار تعديل الكود. صورة مرفقة + نية كتابة = الكتابة على صورته هو،
     ولها الأسبقية المطلقة على أي مسار كود. */
  const __imgWriteAsk = !!(pendingAttachments.some(a => a.isImage)) && /(اكتب|أكتب|حط\s|ضيف|أضف|اضف|write|put|add)/i.test(text || '');
  const __editVerbHit = !!cur.code && __editVerbRe.test(text), __editIntent = !__imgWriteAsk && __editVerbHit && (__editObjRe.test(text) || (!__questionStartRe.test(text.trim()) && text.trim().length <= 90)); /* rel-4: __editVerbHit يفتو «موضوع جديد» على المشروع المفتوح */
  const __routeFix = (__routeFixRe.test(text) || __editIntent) && !!cur.code && !__imgWriteAsk;
  // البناء لا يبدأ إلا بفعل أمر صريح (ابني/بناء/سوي/اعمل...) + كلمة تطبيق/موقع/بوت.
  const __routeCmdRe = /(ابني|ابن\s|بناء|نبني|اعمل|أعمل|سوي|سوّي|صمم|صمّم|انشئ|أنشئ|انشاء|إنشاء|اصنع|اضف|أضف|عدل|عدّل|طور|طوّر|حدث|حدّث|كمل|أكمل|اكمل|ممكن|ابغي|أبغي|ابغى|أبغى|ابي(?!ض)|أبي(?!ض)|بغيت|اريد|أريد|عطني|أعطني|اعطني|(?:^|\s)و?هات(?!ف)|سولي|سوّلي|(?:^|\s)سو\s|build|create|make|design|develop|add|update|improve|\bwant\b|\bgive\b|\bcan you\b)/i;
  // 🚫 قرار نهائي (26/7): "اسأل الكل" ملغي بالكامل — لا زر ولا كتابة.
  // كلود يبني ويرد بروحه دائمًا (وGPT احتياط صامت إذا فشل).
  const __askAllExplicit = false;
  customProviders = null;
  /* v665 — «في المحادثة الطويلة يطلع الكينج» (شكوى عمران ٩ سبتمبر):
     شرط البناء كان يكفيه أن يجد اسم بناء + فعل أمر في أي موضع من النصّ، فقصّة
     نوح (١٩٣٠ حرفًا) طابقت «دعوه» داخل «يدعوهم» (الموضع ٩١٩) و«بناء» من
     «بناء السفينة» (الموضع ١٧١٩) → askAll=true → الردّ طلع بطاقة مزوّد بوسم
     «الكينج» بلا تمرير يتبع الردّ. في الطلب الحقيقيّ الفعل والاسم متجاوران
     (قياس: «ابني لي تطبيق»=٥ · «تصمم لي بطاقة»=٧)، وفي السرد متباعدان
     (نوح=٢٣١). فللنصوص الطويلة نشترط الجوار أو الصدر — صفر تغيير في
     المطابقات نفسها، والرسائل ≤٢٢٠ حرفًا على سلوكها القديم بالضبط. */
  const __buildIntentShape = (() => {
    try{
      const __t = String(text || '').trim();
      if(__t.length <= 220) return true;
      const __idx = (re) => {
        const __g = new RegExp(re.source, 'gi'), __out = [];
        let __m;
        while((__m = __g.exec(__t))){
          __out.push(__m.index);
          if(__g.lastIndex <= __m.index) __g.lastIndex = __m.index + 1;
          if(__out.length > 400) break;
        }
        return __out;
      };
      const __cmds = __idx(__routeCmdRe), __nouns = __idx(__routeBuildRe);
      if(!__cmds.length || !__nouns.length) return false;
      // ١) جوار: فعل أمر واسم بناء داخل ٦٠ حرفًا = طلب صريح.
      for(const __c of __cmds){ for(const __n of __nouns){ if(Math.abs(__c - __n) <= 60) return true; } }
      // ٢) صدر: فعل الأمر في أوّل ٦٠ حرفًا واسم البناء في أوّل ٢٥٠.
      if(__cmds[0] <= 60 && __nouns[0] <= 250) return true;
      return false;
    }catch(e){ return true; } // guard-ok: أي خطأ → السلوك القديم بالضبط
  })();
  const askAll = !!customProviders || __askAllExplicit || (!(typeof omranOwnerUi === 'function' && omranOwnerUi()) /* v-owner-solo: البناء الضمنيّ يفرض كلود — المالك على مزوّده */ && !__gateNoBuild && !__gateApprovedText && !__fileAnalyze && ((__routeBuildRe.test(text) && __routeCmdRe.test(text) && __buildIntentShape && !__rtWantLookup /* v-route-want */) || __strongBuildRe.test(text)) && !__routeFix);
  // آخر نص كامل وصل من البث؛ نحتفظ به إذا أوقف المستخدم التوليد.
  let __lastStreamPartial = '', __lastStreamRaw = ''; /* v-turn-close: الخام لسطر الخادم بعد الإيقاف */
  if(askAll) chatStatus.phase('✦', t('building')); // v-chat-wait: «جارٍ البناء...» لمسار البناء وحده

  try{
    // v-social-alive: الردود المخزنة الحرفية حُذفت نهائيًا بطلب
    // المالك — «انا اكلم الذكاء الاصطناعي مش قوالب». كل تحية تمر للنموذج
    // ببصمة الشخصية، والخادم يعزلها عن الذاكرة والمواضيع القديمة بنفسه.
    // v-cc-chat: وضع «Claude Code» من قائمة @ (المالك وحده) — الرسالة إلى Claude Code
    // على خادمه عبر المرحّل، والردّ رسالة عاديّة هنا؛ الكلمات الآمرة (انشر/ادمج…) من الصندوق نفسه.
    // v-cc-images: اللقطة المرفقة تذهب إلى Claude Code ليراها (كما يراها المالك في الويب) لا إلى مسار الصور.
    if(window.__omMode === 'cc' && window.omranCC){
      await window.omranCC.runInChat(cur, apiText, thinkingDiv, chatStatus, imageAttachments);
      return;
    }
    // 🤖 وكيل عمران: وضع الوكيل المستقل (Claude Sonnet 4 + أدوات) — يخطط ويبحث ويبني.
    /* v-prov-self: الوكيل وكيلُ Claude — مع مزوّد آخر مختار يردّ المزوّد نفسه بأدواته (مسار المحادثة أدناه)، لا Claude بالخفاء */
    if(window.__agentModeOn && !imageAttachments.length && (localStorage.getItem('aiapp_provider') || 'openai') === 'claude'){
      await runOmranAgent(cur, apiText, thinkingDiv);
      return;
    }
    // 🎯 v526: الوضع الصريح @صورة — يتخطّى كلّ الكواشف ويولّد مباشرة
    // 🍌🤖 «نانو/GPT خام» (المالك): نصّ حرفيّ للمحرّك بلا تفسير، ومع صورة مرفقة أو بدونها.
    if((window.__omMode === 'image_nano' || window.__omMode === 'image_gpt') && text){
      try{ chatStatus.release(); }catch(e){ __swallow(e, 'img:plus-status'); } await omModeRawImage(cur, text, thinkingDiv, window.__omMode === 'image_gpt' ? 'gpt' : 'nano', imageAttachments); /* v-img-dots-plus: الشريط يُفكّ كـ__showImgLoading — وإلّا كتب chatPhase محادثة أخرى فوق المربّع */
      return;
    }
    if(String(window.__omMode || '').indexOf('image') === 0 && apiText && !imageAttachments.length){
      try{ chatStatus.release(); }catch(e){ __swallow(e, 'img:plus-status'); } await omModeGenerateImage(cur, apiText, thinkingDiv); /* v-img-dots-plus: كما فوق */
      return;
    }
    // 🏛️ شعارات الجهات الحقيقية: "عطني شعار شرطة دبي" → جلب الشعار الأصلي
    // من البحث المباشر وعرضه صورًا في الشات (بدون رسم نسخة مقلدة).
    // "صمم لي لوجو" (تصميم جديد) يظل على مسار التصميم العادي.
    const __logoFetchRe = /شعار|لوجو|\blogo\b/i;
    /* v-route-logo (تدقيق التوجيه ١٠ أكتوبر): «سوّ لي لوجو لمقهى اسمه سنع» كانت تبحث عن شعار رسميّ فتردّ «ما حصلت الشعار
       في البحث المباشر» — «سوّ/سو» لم تكن فعل تصميم هنا (بحدود كلمة كي لا تُقرأ «سوق» في «شعار سوق دبي الحرة»)، ولا «لمقهى/لكافيه/
       لصالون/لعيادة/لمكتب…» هدفًا جديدًا. «عطني شعار شرطة دبي» تجلب الشعار الأصليّ كما كانت. */
    const __logoDesignRe = /(صمم|صمّم|تصميم|ارسم|أرسم|ارسمي|ارسملي|ابتكر|انشئ|أنشئ|إنشاء|انشاء|اعمل|أعمل|سوي|سوّي|ابني|اقترح|\bdesign\b|\bcreate\b|\bmake\b|\binvent\b)|(?:^|[\s،,.!؟?])(?:سوّ|سو|سوّلي|سولي)(?=$|[\s،,.!؟?])/i;
    // v295: 🖼️ بحث صور حقيقي عام — "عطني/هات/وريني صور [أي شي]" → صور حقيقية من النت
    const __photoFetchRe = /(عطني|أعطني|اعطني|هات|جيب|وريني|أرني|ارني|اعرض|ابغي|أبي|ابي|اريد|أريد|show me|give me|find me)[^]{0,40}?(صور|صورة|photos?|images?|pictures?)/i;
    const __genDrawRe = /(ارسم|ولّد|ولد لي|تخيل|اصنع|صمم|أنشئ صورة|انشئ صورة|generate|draw|imagine)/i;
    // v322: "لوجو لتطبيقي/لشركتي/دعاية..." = تصميم جديد، مو بحث عن شعار رسمي موجود
    const __logoNewRe = /(لتطبيق|لموقع|لشرك|لمشروع|لمتجر|لقناة|لبراند|لعلامت|لمطعم|لمحل|دعاي|اعلان|إعلان|جديد|خاص|هوية|براند|for my|my app|my site|my brand|my company|new logo|(لي|إلي|الي|حق|حگ)\s*(تطبيق|موقع|شرك|مشروع|متجر|قناة|براند|مطعم|محل))|(?:^|[\s،,.])ل(?:نادي|فريق|جمعي|مدرس|مؤسس|مركز|مقه[ىي]|كافي|كوفي|صالون|عياد|مكتب|مخبز|حلويات|محمص|مغسل|بقال|صيدلي|مطبخ|بوتيك|مشغل|ورش)/i; /* v-route-logo: «لوجو لمقهى/لكافيه/لصالون…» تصميم جديد — اللام أوّل الكلمة كي لا تُقرأ «المكتب الإعلامي» */
    // v324: سؤال/متابعة عن شعار سبق ذكره بالمحادثة (وين الشعار اللي عطيتك...) = مو بحث — يروح للمزود عادي
    const __logoRefRe = /(عطيتك|أعطيتك|اعطيتك|أرفقت|ارفقت|رفعت|حطيت|اللي عطيت|الي عطيت|وين|فين|ليش|ما استخدمت|مااستخدمت|استخدم|ضفه|أضفه|اضفه|حطه|بدله|غيره|عدله)/i;
    // 🧭 v326 القبطان: بوابة بحث الشعارات الرسمية تفتح فقط في أول رسالة
    // بمحادثة جديدة. محادثة فيها موضوع جاري = البوابة مقفولة نهائيًا مهما
    // كانت الكلمات — «وين لوجو/هات الشعار» بنص المحادثة تروح للمزود يكمل
    // على نفس الموضوع من السياق.
    const __freshChat = cur.messages.filter(m => m.role === 'user').length <= 1;
    /* v-owner-logo-place (مسبار التوجيه ١٠ أكتوبر): المالك «حط شعار الدائرة الاقتصادية في الصفحة الرئيسية» = تعديل في تطبيقه،
       لا بحث صور شعارات — مكان من واجهة التطبيق في الطلب يُغلق بوّابة الجلب له. */
    const __ownerAppPlace = String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran'
      && /(?:الصفح[ةه]\s+الرئيسي[ةه]|التطبيق|الواجه[ةه]|الإعدادات|الاعدادات|القائم[ةه]|الشريط|الهيدر|الفوتر|الزر|زرّ|قسم|ادخل|(?:^|\s)(?:ت|ي)?حطّ?(?:لي|ها|هم)?(?=\s))/i.test(text); // v-photo-honest: «ادخل الديكور… تحطلي صور» تعديل في تطبيقه لا بحث صور
    const __isLogoFetch = __freshChat && __logoFetchRe.test(text) && !__logoDesignRe.test(text) && !__logoNewRe.test(text) && !__logoRefRe.test(text) && !(cur && cur.code) && !__ownerAppPlace;
    // v-design-img-followup (لقطات عمران ٢٧ أغسطس): «عطني صورة التصميم/الفكرة»
    // بعد نقاش تصميم كان يُخطف لبحث صور حقيقية فيرجع صور أجنبية لا علاقة لها —
    // الإشارة لتصميمٍ من المحادثة نفسها ليست بحثًا: تمر للنموذج فيرسمها.
    const __designCtxRe = /التصميم|التصور|التصوّر|الفكر[ةه]|المخطط|تصميم(ك|ي|نا)|فكرت(ك|ي)|اللي (رسمت|صممت|فوق)|الي (رسمت|صممت|فوق)|نفس (التصميم|الفكر)/;
    // v-photo-make (لقطة عمران: «صورة جميلة عليها دعاء الجمعة» رُدّت بفشل جلب):
    // «صورة عليها/مكتوب عليها…» طلب صناعة لا جلب — يمر للنموذج فيرسمها.
    const __photoMakeRe = /عليها|عليه\s|مكتوب|اكتب|دعاء|أدعي[ةه]|تهنئ|بطاق[ةه]|معايد|قالب|بوستر|منشور/i;
    /* v-img-one-road: جلب صور الإنترنت فقط حين يُطلب صراحةً («صور حقيقية»، «من النت») أو بالجمع («عطني صور ليوبارد 8»)؛
       المفرد («أبي صورة قطة») بناء. */
    const __realPhotoCue = /(حقيقي|حقيقية|من\s*النت|من\s*الانترنت|من\s*الإنترنت|من\s*قوقل|من\s*جوجل|\breal\b|\bactual\b|from\s+the\s+(?:web|internet))/i.test(text) || /(?:^|[\s،,])(?:صور)(?!\s*لي(?:$|[\s،,.!]))(?=$|[\s،,.!])|\b(?:photos|pictures|images)\b/i.test(text);
    const __isPhotoFetch = !__isLogoFetch && !__ownerAppPlace && __realPhotoCue && __photoFetchRe.test(text) && !__genDrawRe.test(text) && !__designCtxRe.test(text) && !__photoMakeRe.test(text) && !cur.adMode && !cur.awaitingAdMode;
    if(!imageAttachments.length && !__editIntent && (__isLogoFetch || __isPhotoFetch)){
      const __r = await __sendRoutePhotoFetch({ __isLogoFetch, cur, renderAll, renderMessages, text, thinkingDiv });
      if(__r !== __SEND_FALLTHRU) return __r;
    }
    // 🖼️ تعديل الصور بالأوامر النصية: صورة مرفقة + طلب تعديل → Gemini يرجع الصورة معدّلة
    // Follow-up edits on the same image work too ("زين، الحين كبّر الخط").
    const __imgEditRe = /(?:^|[\s،,.!؟?()"'«»])(?:تعديل|عدل|عدّل|شيل|ابعد|أبعد|غير|غيّر|ضيف|أضف|اضف|حط|امسح|احذف|ازل|أزل|اجعل|خل|لون|لوّن|كبر|كبّر|صغر|صغّر|زخرف|اكتب|ارسم|حسن|حسّن|حول|حوّل|صمم|صمّم|نسق|نسّق|رتب|رتّب|ديكور|سوي|سوّي|سولي|دمج|ادمج|أدمج)|(?:^|[\s،,.!؟?()"'«»])(?:ضع|ركّ?ب|لبّ?س)(?:ها|ه|ي|لي)?(?=$|[\s،,.!؟?])|سو لي|\b(?:edit|change|add|put|remove|erase|make|recolor|write|draw|enhance|convert|transform|redesign|restyle|decor|merge|combine)\b/i; // v720: مطابقة على بداية كلمة فقط — «ادخل» ليست «خل» و«احوله» تبقى تمر عبر استثناء المواضيع
    const __srcImg = imageAttachments.length ? imageAttachments[imageAttachments.length - 1] : null;
    // v-no-img-on-paste (أمر المالك: «الصور بالطلب أو تعديل صورة مرفقة فقط»):
    // نصّ ملصوق طويل (قصّة/شرح/تقرير) بلا صورة مرفقة وبلا طلب صريح للصورة = يُمنع
    // أيّ توليد صورة تلقائيّ لهذا الدور. الطلب الصريح («ارسم/صمّم/اصنع لي صورة/
    // بوستر/شعار») يبقى يعمل، وتعديل صورة مرفقة يبقى يعمل (شرطه __srcImg).
    const __explicitImgReq = /(?:^|[\s،,.])(?:ارسمي|ارسم(?!ي)|أرسم(?!ي)|اصنع|اصنعي|انشئ|أنشئ|صمم|صمّم|صمّمي|ولّد|ولد|صوّر|صور)\s*(?:لي\s*)?[^\n]{0,25}?(?:صور|رسم|بوستر|ملصق|شعار|لوجو|بطاق|بنر|غلاف|تصميم|image|picture|poster|logo|banner|drawing)/i.test(text || '');
    // نُعيد حساب «نصّ ملصوق» محليًّا لأنّ __looksPasted معرّف في كتلة أخرى أعلى
    // (نطاق const مقفل) — لا نُشير إليه هنا (كان يسبّب __looksPasted is not defined).
    const __pastedLike = !!(text && !__strongBuildRe.test(text) && (
      text.length > 400 ||
      text.split('\n').length >= 6 ||
      /[📋⬜☐🔹▪•✔️]/.test(text) ||
      /^\s*(?:[-*]|\d+[.)])\s+\S.*\n\s*(?:[-*]|\d+[.)])\s+\S/m.test(text)
    ));
    const __blockAutoImage = !!(__ownerProvTurn /* v-prov-self */ || __adVideoTurn /* v-chat-ad-video */ || (__pastedLike && !__srcImg && !__explicitImgReq));
    /* v-support-q (لقطة عمران ١ سبتمبر: «عندي مشكلة في الطباعة تصور خارج
       الصورة... كيف اسوي الإعدادات» راحت لتعديل صورة قديمة): سؤال مساعدة
       يحوي كلمات صور عرضًا (تصور/الصورة/تعديل) — نمنع توجيهه للصور حين لا
       يوجد مرفق صورة جديد. علاماته: شكوى/سؤال «كيف/ليش» عن إعداد أو ميزة. */
    /* v-support-multi: كلمات الشكوى/السؤال بلغات المقيمين أيضًا (إنجليزي،
       أوردو، هندي، بنغالي...) حتى لا يُوجَّه سؤال دعم للصور بأي لغة. */
    const __supIssueRe = /(?:عندي|فيه|صار|طلع|يطلع|ما\s*(?:يشتغل|يفتح|يظهر)|مايشتغل|مايفتح|تعذّ?ر|خطأ|مشكل[ةه]|عالق|problem|issue|error|not\s*work|doesn'?t\s*work|can'?t|unable|مسئلہ|مسئله|خرابی|काम नहीं|समस्या|সমস্যা)/i;
    const __supTopicRe = /(الطباع[ةه]|الإعدادات|الاعدادات|الآيفون|الايفون|الأندرويد|الاندرويد|الكمبيوتر|المتصفح|الشاشة|الشاشه|التطبيق|الحساب|الإشعارات|الاشعارات|الصوت|الكاميرا|الموقع|الشبك[ةه]|الواي\s*فاي|print|setting|iphone|android|screen|camera|account|notification|wifi|wi-fi|app\b|براوزر|سیٹنگ|प्रिंट|सेटिंग|প্রিন্ট|সেটিং)/i;
    const __supHowRe = /(?:^|[\s،,])(?:كيف|ليش|وش\s*السبب|ايش\s*السبب|why|how|kaise|kaisay|kese|कैसे|کیسے|কিভাবে)[\s\S]{0,60}(الطباع[ةه]|الإعدادات|الاعدادات|أسوي|اسوي|أعمل|اعمل|أضبط|اضبط|أفعّ?ل|افعل|settings?|print|enable|change|fix|setup|set\s*up)/i;
    const __isSupportQ = !!(text && !__srcImg && ((__supIssueRe.test(text) && __supTopicRe.test(text)) || __supHowRe.test(text)));
    /* v-text-replace (لقطة المالك: «حوز الكلام الي تحت» قُرئت «انقل النصّ تحت» فتلخبطت الكتابة): حذف الكتابة التي رسمناها
       = الرجوع للأساس النظيف محليًّا، بلا مولّد يعيد رسم الصورة. */
    if((!__srcImg || (__srcImg._fromMemory && !__srcImg._screenshot)) && window.__imageTextRemoveIntent && window.__imageTextRemoveIntent(text) && __textLayerOwnsImage(cur)){
      try{ thinkingDiv && thinkingDiv.remove(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:4882'); /* guard-ok — cleanup, intentional */ }
      const __rl = cur.imageTextLayer, __rm = __rl.baseMime || 'image/png';
      cur.messages.push({ role:'assistant', content:'', attachments:[{ name:'image.png', isImage:true, mime:__rm, dataUrl:'data:' + __rm + ';base64,' + __rl.baseB64 }] });
      cur.lastEditedImage = { b64:__rl.baseB64, mime:__rm };
      cur.imageTextLayer = null;
      cur.lastMsgWasImageEdit = true;
      renderAll(); saveState();
      return;
    }
    /* v-font-ask (لقطة عمران: «عدل الخط» وحدها راحت لمحرر الصور فطلعت
       «مشغولة»): أمر الخط الناقص يسأل محليًا عن الخط واللون والمكان —
       ويعرض الخطوط الأربعة (v-image-fonts) — بدل مغامرة توليد. */
    if(!__ownerProvTurn /* v-owner-solo-all: مزوّده يسأل بنفسه */ && /^\s*(?:عدل|عدّل|غير|غيّر|تعديل)\s*(?:الخط|النص|الكتاب[ةه])\s*[.!؟?]*\s*$/i.test(text || '') && cur.imageTextLayer && cur.imageTextLayer.baseB64){
      try{ thinkingDiv && thinkingDiv.remove(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:4895'); /* guard-ok — cleanup, intentional */ }
      cur.messages.push({role:'assistant',content: lang==='ar'
        ? 'أبشر! قل لي وش تبي بالضبط وأعدّله فورًا على نفس الصورة ✍️\n\n• الخط: ديواني · فارسي · كوفي · ثلث\n• اللون: ذهبي · أبيض · أسود · أخضر · أزرق · أحمر · بيج\n• المكان: الأعلى · الوسط · الأسفل\n\nمثال: «غيّر الخط إلى ديواني ولونه ذهبي في الوسط»'
        : 'Sure! Tell me exactly what to change ✍️ Font: diwani · farsi · kufi · thuluth — Color: gold · white · black · green · blue · red — Position: top · middle · bottom'});
      renderAll(); saveState();
      return;
    }
    // 🖊️ v727: «تعديل» أو «عدل» لوحدها بعد صورة → نسأل محليًا وش التعديل بدل رد دردشة عشوائي
    if(!__ownerProvTurn /* v-owner-solo-all */ && /^\s*(?:تعديل|عدل|عدّل|edit)\s*[.!؟?]*\s*$/i.test(text || '') && ((cur.lastEditedImage && cur.lastEditedImage.b64) || pendingAttachments.some(a => a.isImage) || __srcImg)){
      try{ thinkingDiv && thinkingDiv.remove(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:4904'); /* guard-ok — cleanup, intentional */ }
      cur.messages.push({role:'assistant',content: lang==='ar' ? 'تمام — اكتب وش التعديل اللي تبيه على الصورة (مثال: شيل الخلفية، غيّر اللون، اكتب اسم…) ✏️' : 'Sure — describe the edit you want on the image ✏️'});
      renderAll(); saveState();
      return;
    }
    const __codeWordRe = /(كود|تطبيق|موقع|صفحة|(?:^|[^\u0600-\u06FF])زر(?=\s)|لعبة|سكربت|\b(?:code(?:s|base)?|(?:web)?apps?|websites?|(?:web|home)?pages?|buttons?|games?|(?:java|type)?scripts?)\b)/i; /* v-reply-gaps: الإنجليزيّة كلماتٍ كاملة — «app» داخل «appears» أسقطت أمر فيديو للمحادثة النصّيّة */ /* v-ad-route-zr (تدقيق ١٨–١٩ أكتوبر): «زر» كلمةً وحدها — «لاندكروزر للبيع» كانت كودًا فسقط الإعلان للمحادثة */
    /* v-analysis-words (لقطة المالك ٦ سبتمبر: «عطني تحليل عن اليد كامل فقط» بعد تعديل صورة صار توليد صورة): الاسم «تحليل»
       والشرح والتلخيص والاستخراج والتقييم طلبات قراءة لا تعديل — تخرج من بوّابة «أي رسالة بعد صورة = تعديل». */
    /* v-talk-words (لقطة «قولي عن تنبؤا» بعد صورة → توليد صورة): أفعال الحديث والتوقع طلبات جواب نصي. بحدود صريحة كي لا تُلتقط
       «قلل الإضاءة» و«قلب الصورة» و«وضح الصورة» (تعديلات). */
    /* v-att-ocr (مسبار التوجيه ١١ أكتوبر، b4/b5/c9): مع صورة مرفقة «حول اللي في الصورة لنص» و«حول الكلام اللي فيها لنص اقدر انسخه» صارتا تعديلًا مدفوعًا،
       و«اكتب النص اللي في الصورة» كتابةً على الصورة. نسخ النصّ من الصورة قراءةٌ: «حوّل … لنص/إلى نص»، «انسخ النص»، «اكتب النص/الكلام اللي في(ها)».
       «اكتب عليها…» و«حول النص للون الأحمر» تبقيان تعديلًا (لا «لـنص» بعد حوّل، ولا «اللي في» بعد اكتب النص). */
    const __ATT_VISION_RE = /(?:^|[\s،,])(?:حول|حوّل|حولي|حوّلي|حولها|حوّلها|حوله|حوّله)(?:\s+[^\s،,.!؟?]+){0,6}?\s+(?:لل?|لـ|الى\s*|إلى\s*)(?:ال)?(?:نص|نصّ|نصوص|text)(?=$|[\s،,.!؟?])|(?:^|[\s،,])(?:انسخ|أنسخ|انسخلي|انسخ\s+لي)\s+(?:ال)?(?:نص|نصّ|كلام|مكتوب)(?=$|[\s،,.!؟?])|(?:^|[\s،,])(?:اكتب|أكتب|اكتبلي|اكتب\s+لي)\s+(?:ال)?(?:نص|نصّ|كلام|مكتوب)\s+(?:اللي|الي|الذي|الموجود)\s+(?:فيها|عليها|في\s+(?:ال)?صور[ةه]|على\s+(?:ال)?صور[ةه]|بالصور[ةه]|بخط\s+(?:ال)?يد)(?=$|[\s،,.!؟?])(?![^،,.!؟?]*(?:بخط|بلون|بحجم|ذهبي|أكبر|اكبر|أوضح|اوضح|أصغر|اصغر))|\b(?:convert|turn)\b[^?]{0,30}\bto\s+text\b|\bcopy\s+the\s+text\b|(ترجم|translate|اقرأ|اقري|إقرأ|قراءة|\bread\b|وصف|اوصف|صف\s|describe|حلل|حلّل|تحليل|analyz|اشرح|اشرحي|شرح|فسّر|فسر|تفسير|لخّص|لخص|ملخص|تلخيص|summar|explain|استخرج|استخراج|extract|رأيك|رايك|تقييم|قيّم|قارن|compare|(?:^|[\s،,])(?:قول|قولي|قلي|قل\s+لي|احكي|احك|احكيلي|كلمني|خبرني|اخبرني|أخبرني|حدثني|حدّثني|جاوب|جاوبني|اجب|أجب|توقع|توقّع|تنبأ|تنبؤ|تنبؤا|تنبؤات|توقعات|نصيحة|انصحني|أنصحني)(?=$|[\s،,.!؟?])|\btell\s+me\b|\bpredict|\badvi[cs]e\b|(?:^|[\s،,])(?:وين|فين|شلون|ليش|متى|هل|وش|ايش|أيش|شو|كيف|ماذا)(?=[\s؟?]|$)|مواصفات|مواصفه|مواصفة|سعر|سعره|بكم|كم\s*سعر|نوع|موديل|ماركة|ماركه|جهاز|معلومات\s*عن|متابعة|إجراء|اجراء|إجراءات|اجراءات|معاملة|معامله|خدمة|خدمه|طلب|حجز|موعد|رخصة|رخصه|شهادة|شهاده|فاتورة|فاتوره|سداد|استعلام|منصة|منصه|بوابة|بوابه|حساب|باي\s*بال|بايبال|paypal|بنك|تجاري|اشتراك|تفعيل|تسجيل|إعدادات|اعدادات|رصيد|فلوس|أموال|اموال|جوجل\s*بلاي|قوقل|google\s*play|app\s*store|\baccount\b|\bsettings\b|sign\s*up|log\s*in)/i; // v719: أسئلة الحسابات والخدمات مع صورة = سؤال محادثة، ليست تعديل صورة. v-assistant2: أضيف مواصفات/سعر/نوع/موديل/إجراءات/خدمة = سؤال مساعد لا توليد صورة
    const __nanoQ = /[؟?]\s*$|^\s*(?:وش|شو|ايش|أيش|ليش|كيف|متى|وين|فين|هل|مين|كم|لماذا|ماذا|why|how|what|where|when|who)(?=$|[\s،,])/i;
    // 🧠 v293: أي صورة مرفقة جديدة تنحفظ كآخر صورة في المحادثة
    if(__srcImg && !__srcImg._fromMemory){
      cur.lastEditedImage = { b64: (__srcImg.dataUrl || '').split(',')[1] || '', mime: __srcImg.mime || 'image/png' };
      /* v-guide: لقطة شاشة = جلسة إرشاد — الشاشة تبقى حاضرة أمام النموذج في الأدوار
         التالية. بدونها كان «عندي بالهاتف» يصل بلا صورة فيجيب من معلوماته العامة. */
      if(__srcImg._screenshot && !__ownerUiShot /* v-owner-ui-shot-client: لقطة يُطلب تعديلها ليست جلسة إرشاد — المتابعة («نعم نفّذ») تكمل الكود لا تعيد اللقطة مع «المساعد البصري» */){ cur.guideShot = { b64: (__srcImg.dataUrl || '').split(',')[1] || '', mime: __srcImg.mime || 'image/png' }; cur.guideOn = true; cur.guideTurns = 0; }
      else { cur.guideShot = null; cur.guideOn = false; }
      cur.imageEditInstructions = [];
      cur.imageEditSource = null;
      cur.imageTurns = []; /* v-image-memory: مصدر جديد = سلسلة جديدة */
      cur.imageTextLayer = null;
      cur.adMode = null; // صورة جديدة = وضع إعلان جديد
    }
    const __followUp = !__srcImg && cur.lastEditedImage && cur.lastMsgWasImageEdit && __IMG_FOLLOW;
    // 🌟 v605 — ترقية المشهد. «أعطني الأفضل» و«طبّق التوصيات» كانت تسقط
    // للدردشة (اعطني داخل __IMGF_NOT_RE) فيرجع كلام بلا صورة؛ ولو وصلت لمسار
    // التعديل فالبند ٧ في buildEditPrompt يأمر بإرجاع الصورة كما هي. هذا مسار
    // منفصل: نفس المكان ونفس الزاوية + ترقية كاملة، وبلا إعادة رفع الصورة.
    const __IMG_UPGRADE_RE = /(?:^|[\s،,])(?:أعطني|اعطني|عطني|أعطيني|اعطيني|أبي|ابي|أبغى|ابغى|أبغي|ابغي|أريد|اريد|ودّي|ودي|هات)\s*(?:لي\s*)?(?:نسخ[ةه]\s*)?(?:ال)?(?:أفضل|افضل|أحسن|احسن|أرقى|ارقى|أجمل|اجمل)(?=$|[\s،,.!?؟])|(?:^|[\s،,])(?:طبّق|طبق|نفّذ|نفذ|سوّي|سوي)\s*(?:لي\s*)?(?:كل\s*)?(?:ال)?(?:توصيات|اقتراحات|تحسينات|ترقي[ةه]|خطوات)(?=$|[\s،,.!?؟])|(?:^|[\s،,])(?:حسّن|حسن|طوّر|طور|جدّد|جدد|جمّل|جمل|رقّي)(?:ها|ه|\s*(?:ال)?(?:صور[ةه]|غرف[ةه]|مكان|مشهد|ديكور|تصميم|جلس[ةه]|صال[ةه]))(?=$|[\s،,.!?؟])|(?:^|[\s،,])(?:خلّها|خلها|خلّه|خله|اجعلها|اجعله|صيّرها|سوّها)\s*(?:ال)?(?:أفضل|افضل|أحسن|احسن|فخم[ةه]|فخم|أرقى|ارقى|أجمل|اجمل|راقي[ةه])(?=$|[\s،,.!?؟])|(?:apply\s+(?:the\s+)?(?:recommendations|suggestions|upgrades)|(?:make|upgrade|improve|enhance)\s+(?:it|the\s+(?:room|space|place|scene|photo|image))|give\s+me\s+(?:the\s+)?best|best\s+version)/i;
    const __IMG_UPGRADE_SRC = (!__srcImg && !(cur.lastEditedImage && cur.lastEditedImage.b64)) ? latestOriginalUserImage(cur) : null;
    const __IMG_UPGRADE_NOT_RE = /(?:^|[\s،,])(?:ابحث|دور|بحث|معلومات|سعر|أسعار|اسعار|أخبار|اخبار|طقس|فندق|مطعم|طيران|وظيف[ةه]|search|find|news|weather|price|hotel|flight)(?=$|[\s،,.!?؟])|[؟?]\s*$/i;
    /* v-bold-wins (المالك: «أفضل من هذي» رجّع نفس الصورة): طلب المقارنة «أفضل/أقوى
       من هذي» = إعادة تخيّل جريئة لا ترقية محافظة — نستثنيه من مسار ترقية المشهد
       ليعامله الخادم كإعادة تصوّر. «أعطني الأفضل» (للغرف) يبقى ترقية كما هو. */
    const __IMG_REIMAGINE_HINT = /(?:أقوى|اقوى|(?:أفضل|افضل|أحسن|احسن)\s*من|فكرة\s*(?:أقوى|اقوى|أبدع|ابدع)|من\s*هذي|من\s*هذه|من\s*هذا)(?=$|[\s،,.!؟?])/.test(text || '');
    const __IMG_UPGRADE = !!(text && text.length <= 140 && __IMG_UPGRADE_RE.test(text) && !__IMG_REIMAGINE_HINT && !__IMG_UPGRADE_NOT_RE.test(text) && !__codeWordRe.test(text) && !__IMGF_NEW_RE.test(text) && (__srcImg || (cur.lastEditedImage && cur.lastEditedImage.b64) || __IMG_UPGRADE_SRC));
    const __IMG_ELEVATE = !!(text && text.length <= 140 && __IMG_REIMAGINE_HINT && !__IMG_UPGRADE_NOT_RE.test(text) && !__codeWordRe.test(text) && !__IMGF_NEW_RE.test(text) && (__srcImg || (cur.lastEditedImage && cur.lastEditedImage.b64) || __IMG_UPGRADE_SRC));
    // v311: رسالة تفاصيل إضافية أثناء تصميم إعلان قائم → تكمل التصميم نفسه.
    if(text && cur.adMode && !cur.awaitingAdMode && !__codeWordRe.test(text) && text.indexOf('ملاحظة للنظام') === -1){
      text += '\n(ملاحظة للنظام: هذه تفاصيل إضافية للإعلان قيد التصميم — أكمل/حدّث تصميم الإعلان الكامل بهذه التفاصيل حسب قالب ' + (cur.adMode === 'inside' ? 'INSIDE فوق صورة المستخدم background-image:url(\'__USER_IMAGE__\')' : 'OUTSIDE مع src="__USER_IMAGE__"') + ' وأعد الملف كاملًا. ممنوع البحث في الإنترنت وممنوع عرض إعلانات مواقع أخرى وممنوع الرد بنص فقط)';
    }
    // 📄 v314: «حطه في PDF / حوله PDF» → التطبيق نفسه يجهز PDF من آخر رد
    if(text && !__srcImg && !cur.awaitingAdMode && !(__ownerProvTurn && omranOwnerAppNoun(text)) /* v-owner-solo-all: «زر PDF في الإعدادات» طلب على تطبيقه لمزوّده، و«حط الردّ PDF» تصدير كما كان */ && /(بي\s*دي\s*[اإ]ف|pdf)/i.test(text) && /(حط|حوّ?ل|سو|سوّ?ي|اعمل|أعمل|صدّ?ر|نزّ?ل|انزل|أنزل|اطبع|جهّ?ز|ممكن|ابي|أبي|ابغي|أبغي|اريد|أريد|عطني|أعطني|هات|save|make|convert|export|put)/i.test(text)){
      let __pdfSrc = null;
      for(let __i = cur.messages.length - 1; __i >= 0; __i--){
        const __m = cur.messages[__i];
        if(__m.role !== 'user' && __m.content && !__m._loading && !__m._diag && !__m._sys && String(__m.content).length > 60){ __pdfSrc = String(__m.content); break; } // v-chat-sys-msg: لا سطر تشخيص ولا رسالة تطبيق
      }
      if(__pdfSrc){
        exportTextAsPdf(__pdfSrc); __run.localDone = true; /* v-chat-sys-msg: مخرج مقصود بلا ردّ — لا «تشخيص الرد الغائب» */
        renderAll(); saveState();
        return;
      }
    }
    // 🪧 v300: سؤال داخل/خارج قبل تصميم إعلان على صورة مرفقة
    const __adIntentRe = /(إعلان|اعلان|أعلان|للبيع|للإيجار|للايجار)/i;
    /* v-route-ad (تدقيق التوجيه ١٠ أكتوبر): كلمة «إعلان/للبيع/للإيجار» وحدها كانت تكفي لصورة إعلان «للبيع» حين يتعذّر المصنّف
       (لا مفتاح، مهلة ٢٫٥ث، أو السقف اليوميّ) — «اكتب لي إعلان وظيفة محاسب»، «لخص النص التالي: أعلنت دائرة…»، «أبي أعرف أسعار
       الفلل للإيجار»، «كم سعر إعلان في جريدة الخليج»، «ترجم الإعلان هذا» صارت صور إعلان بعنوان جملة المستخدم.
       مسار صورة الإعلان الآن فقط لإعلان بيع/إيجار صريح بتفاصيله (سعر/موديل/غرف/رقم)، أو فعل صنع + «إعلان»، أو مصنّف قال image؛
       والكتابة/الترجمة/التلخيص/السؤال عن السعر محادثة دائمًا. «اعلان سيارة للبيع لكزس موديل 2020 السعر 90 الف» كما كانت. */
    const __rtAdNoRe = /^\s*(?:كم|بكم|سعر|أسعار|اسعار)(?=$|[\s،,.:!؟?])|(?:^|[\s،,.!؟?:])(?:اكتب|أكتب|اكتبي|اكتبلي|أكتبلي|تكتب|ترجم|ترجملي|ترجمه|ترجمها|لخص|لخّص|لخصلي|لخّصلي|أسعار|اسعار)(?=$|[\s،,.:!؟?])|(?:أبي|ابي|أبغى|ابغى|أبغي|ابغي|ودي|ودّي|حاب|أريد|اريد)\s+(?:أعرف|اعرف)(?=$|[\s،,.!؟?])/i;
    const __rtAdListing = /(?:لل?بيع|للإيجار|للايجار|للأجار|للاجار)/i.test(text || '') && /[0-9٠-٩]|غرف|موديل|السعر|درهم|ريال|للتواصل|واتساب|واتس/i.test(text || '');
    const __rtAdMake = /(?:^|[\s،,.!؟?])(?:صمم|صمّم|صممي|سوّ|سو|سوي|سوّي|سولي|سوّلي|سويلي|اعمل|أعمل|اعملي|اصنع|أصنع|انشئ|أنشئ|جهز|جهّز|أبي|ابي|أبغى|ابغى|أبغي|ابغي|أريد|اريد|بغيت|ودي|ودّي|عطني|أعطني|اعطني|ابا|أبا|design|make|create)\s+(?:(?:لي|لنا|me)\s+)?(?:(?:a|an)\s+)?(?:[^\s،,.!؟?]+\s+)?(?:إعلان|اعلان|أعلان|ad\b)/i.test(text || '');
    /* المراجعة العدائيّة قبل الدمج: (١) صورة سيّارة/عقار مرفقة + «للبيع» أو «سيارة للبيع» وحدها كانت تذهب للمحادثة (المصنّف لا يُنادى مع
       صورة فلا تفاصيل ولا مصنّف) — صورة جديدة مرفقة + كلمة إعلان = الإعلان كما كان، إلّا السؤال والكتابة/الترجمة/التلخيص.
       (٢) إعلان صريح بتفاصيله يغلب كلمات السعر («للإيجار شقق… أسعار مناسبة للتواصل 050…»، «سعر حرق للبيع ايفون 2500 درهم»)؛
       الكتابة والترجمة والتلخيص تبقى محادثة دائمًا. */
    const __rtAdHardNo = /(?:^|[\s،,.!؟?:])(?:اكتب|أكتب|اكتبي|اكتبلي|أكتبلي|تكتب|ترجم|ترجملي|ترجمه|ترجمها|لخص|لخّص|لخصلي|لخّصلي)(?=$|[\s،,.:!؟?])/i;
    const __rtAdImg = !!(__srcImg && !__srcImg._fromMemory && !/[؟?]\s*$/.test(text || ''));
    const __rtAdOk = !__rtAdHardNo.test(text || '') && (__rtAdListing || (!__rtAdNoRe.test(text || '') && (__mediaLane === 'image' || __rtAdMake || __rtAdImg)));
    if(text && cur.awaitingAdMode){
      // v311: «ثنتين/الاثنين/كلاهما» = داخل (صورة كاملة + كل التفاصيل فوقها).
      const __ansInside = /(داخل|فوق|عليها|على الصور|ثنتين|ثنتينهم|الاثنين|الإثنين|الثنتين|كلاهما|كليهما|الكل|both|inside)/i.test(text);
      const __ansOutside = !__ansInside && /(خارج|برا|بره|براها|تحت|حول|outside)/i.test(text);
      if(!__ansInside && !__ansOutside){
        // v311: رد غامض → نعيد السؤال باختصار بدل ما يضيع الطلب.
        cur.messages.push({ role: 'assistant', content: (lang === 'ar' ? 'رد بكلمة وحدة بس: **داخل** (كل التفاصيل مكتوبة فوق الصورة) أو **خارج** (الصورة بروحها والتفاصيل تحتها).' : 'One word please: **inside** (details written over the photo) or **outside** (photo alone, details below it).') });
        renderAll(); saveState();
        return;
      }
      cur.awaitingAdMode = false;
      const __orig = cur.pendingAdText || '';
      cur.pendingAdText = null;
      if(__ansInside){
        cur.adMode = 'inside';
        if(__orig) text = __orig;
        if(cur.lastEditedImage && cur.lastEditedImage.b64){
          text += '\n(ملاحظة للنظام: المستخدم أرفق صورة لهذا الإعلان — اجعلها خلفية البوستر الكاملة باستخدام background-image:url(\'__USER_IMAGE__\') بالضبط، وصمم الإعلان الكامل حسب قالب INSIDE: كل التفاصيل والسعر وأي أرقام أعطاها المستخدم على بطاقات زجاجية أنيقة فوق الصورة — ممنوع الاكتفاء بلافتة أو كلمة وحدة)';
        }
      } else {
        cur.adMode = 'outside';
        if(__orig) text = __orig;
        if(cur.lastEditedImage && cur.lastEditedImage.b64){
          text += '\n(ملاحظة للنظام: المستخدم أرفق صورة لهذا الإعلان — اجعلها صورة البطل باستخدام src="__USER_IMAGE__" بالضبط، والتفاصيل خارج الصورة حسب قالب OUTSIDE)';
        }
      }
    } else if(text && cur.__stPending && (/^\s*([1-9]|1[0-9])\s*$/.test(text) || /فضاء|كواكب|صاروخ|ديناصور|دايناصور|أميرة|اميرة|برنسيس|ملكة|كرة|كوره|رياضة|رياضه|بحر|سمك|قرش|شاطئ|سيار|سباق|يونيكورن|قوس قزح|حيوان|غابة|باندا|ورد|زهور|فراش|تراث|صقر|روبوت|حلوى|حلويات|كيك|دونات|كلاسيكي|مدرسي كلاسيكي|كرومي|ماي ملدي|ميلودي|هالو كاتي|هيلو كيتي|كيتي|الدبب|دببة|قيمنق|قيمنج|جيمنج|جيمر|بلايستيشن|أنمي|انمي|مانجا|ستريت|سكيت|قرافيتي|جرافيتي|مغامر|طعوس|دباب|اوف رود|أوف رود|أساطير|اساطير|ذئب|تنين|بناتي|استاتيك|اسثتيك|فاشن|موضة|موضه|مكياج|فاجئني|عشوائي/i.test(text)) && text.length < 60){
      // 🏷️ v732: المستخدم اختار ثيم الطوابع من قائمة الاقتراحات
      const __sp = cur.__stPending; cur.__stPending = null;
      const __numMap = {1:'فضاء',2:'ديناصور',3:'أميرة',4:'كرة',5:'بحر',6:'سيارة سباق',7:'يونيكورن',8:'حيوانات',9:'ورد',10:'مدرسي كلاسيكي',11:'تراث صقر',12:'روبوت',13:'حلويات',14:'فراشة',15:'كرومي',16:'ماي ملدي',17:'هالو كاتي',18:'الدببة الثلاثة'};
      const __nm = text.match(/^\s*([1-9]|1[0-4])\s*$/);
      const __stHint = __nm ? __numMap[Number(__nm[1])] : text;
      __showImgLoading(thinkingDiv, 'جارٍ تصميم الطوابع', 'Designing stamps');
      try{
        const __stBody = { name:__sp.name, school:__sp.school, subject:__sp.subject, hint:__stHint, imageBase64:__sp.b64, mimeType:__sp.mime, token:authGet('aiapp_auth_token'), guestId:window.getGuestId() };
        const __stRes = await fetch('/api/tools?action=stamps',{method:'POST',headers:{'Content-Type':'application/json'},signal:__runCtl.signal,body:JSON.stringify(__stBody)});
        const __stData = await __stRes.json().catch(()=>({}));
        if(!__stRes.ok || !__stData.imageBase64){
          thinkingDiv.remove();
          cur.messages.push({role:'assistant',content:omranStampFailText(__stData)});
        } else {
          thinkingDiv.remove();
          const __stMime = __stData.mimeType||'image/webp';
          cur.lastEditedImage={b64:__stData.imageBase64,mime:__stMime};
          cur.lastMsgWasImageEdit=true;
          cur.messages.push({role:'assistant',content:'',attachments:[{name:'stamps.webp',isImage:true,mime:__stMime,dataUrl:'data:'+__stMime+';base64,'+__stData.imageBase64}]});
        }
      }catch(__e){
        if(__e&&__e.name==='AbortError') return;
        thinkingDiv.remove();
        cur.messages.push({role:'assistant',content:omranStampFailText(null)});
      }
      renderAll(); saveState();
      return;
    } else if(text && !__ownerProvTurn /* v-owner-solo-all: مزوّد المالك يرسمها بأداته (وبوّابة الرسم المدفوع) لا محرّك الطوابع الثابت */ && /(?:^|[\s،,.])(طوابع|ملصقات|ستيكرات|استيكرات)|\b(?:(?:name|school)\s+)?(?:stamps|stickers)\b|\b(?:name|school)\s+labels\b/i.test(text) /* v-stamps-i18n: والإنجليزيّ */ && !cur.adMode && !cur.awaitingAdMode && !__codeWordRe.test(text) && !__IMG_EDIT_VERB_RE.test(text) && !__IMGF_NOT_RE.test(text) && !__adIntentRe.test(text)){
      const __r = await __sendRouteStamps({ __run, __runCtl, __showImgLoading, __srcImg, cur, imageAttachments, renderAll, text, thinkingDiv });
      if(__r !== __SEND_FALLTHRU) return __r;
    } else if(text && __adIntentRe.test(text) && !__blockAutoImage && __mediaLane !== 'none' /* v-media-gate */ && !(__mediaLane === 'video' || /(?:إعلان|اعلان)\s*(?:فيديو|ڤيديو)|(?:فيديو|ڤيديو)\s*(?:إعلان|اعلان|إعلاني|اعلاني|دعائي|ترويجي)|\bvideo\s+ad\b|\bad\s+video\b/i.test(text)) /* v-video-ad-route: «إعلان فيديو» ليس صورة إعلان؛ «للبيع ايفون يصور فيديو 4K» تبقى إعلانًا */ && __rtAdOk /* v-route-ad */ && !__explodedTurn /* v-chat-exploded */ && !cur.adMode && !cur.awaitingAdMode && !__codeWordRe.test(text) && !/(داخل|خارج)/i.test(text)){
      // v695: إعلان → /api/tools?action=adimage (gpt-image-2) بجودة احترافية حقيقية
      const __wM  = text.match(/(?:مطلوب|السعر|ب\s*(?:فقط)?)\s*([\d,،\s]+(?:الف|ألف|k)?)/i);
      const __mmM = text.match(/(?:الممشى|ممشى)\s*([\d,،\s]+(?:الف|ألف|k)?)/i);
      const __yrM = text.match(/(?:موديل|سنة|عام|model|year)\s*(\d{4})/i);
      const __phM = text.match(/((?:\+971|\+966|\+965|\+973|\+968|\+974|05|00966|00971)\d[\d\s\-]{6,})/);
      let __clnTitle = text.replace(/\n[\s\S]*/,'').replace(/(إعلان|اعلان|لل?بيع|لي\s*البيع|للإيجار|مطلوب[\s\d,،الفk]*|السعر[\s\d,،الفk]*|الممشى[\s\d,،الفk]*(?:كم)?|ممشى[\s\d,،الفk]*(?:كم)?|موديل\s*\d+|سنة\s*\d+|عام\s*\d+|رقم\s*(?:ال)?توا\S*|للتواصل|اتصل\s*(?:على)?|جوال|هاتف|واتساب|(?:\+?\d[\d\s\-]{6,})|المعاين[ةه][^\n]{0,40}|قابل\s*لل?تفاوض|خليجي|المكينة\s*نظيفة|نظيفة?|عدد\s*الغرف\s*\d*|\d+\s*غرف|دورات\s*(?:ال)?مياه\s*\d*|\d+\s*دورات\s*(?:ال)?مياه|مع\s*مجلس|ومجلس|مجلس|مع\s*مسبح|ومسبح|مسبح)\s*/gi,' ').replace(/[.،,:]+/g,' ').replace(/\s{2,}/g,' ').replace(/(?:^|\s)(مع|و|في)\s*$/,'').trim();
      if(__clnTitle.length>40){ __clnTitle = __clnTitle.slice(0,40).replace(/\s\S*$/,''); }
      const __adTitle = __clnTitle || (lang==='ar'?'للبيع':'For Sale');
      const __adPrice = __wM ? __wM[1].trim() : '';
      const __adPhone = __phM ? __phM[0].replace(/[\s\-]/g,'') : '';
      const __rmM = text.match(/(?:عدد\s*الغرف|الغرف)\s*(\d+)|(\d+)\s*غرف/);
      const __wcM = text.match(/(\d+)?\s*دورات\s*(?:ال)?مياه\s*(\d+)?/);
      const __adChips = [__yrM?('الموديل '+__yrM[1]):'', __mmM?('المسافة المقطوعة '+__mmM[1].trim()+' كم'):'', /خليجي/.test(text)?'المواصفات خليجي':'', /نظيف/.test(text)?'المكينة نظيفة':'', __rmM?('الغرف '+(__rmM[1]||__rmM[2])):'', __wcM?('دورات المياه'+((__wcM[1]||__wcM[2])?(' '+(__wcM[1]||__wcM[2])):'')):'', /مجلس/.test(text)?'مجلس':'', /مسبح/.test(text)?'مسبح':''].filter(Boolean).slice(0,5);
      const __adSpecs = '';
      const __adKick  = /(إيجار|للإيجار)/i.test(text)?'للإيجار': (/مطلوب/i.test(text) && !/مطلوب\s*[\d٠-٩]/.test(text))?'مطلوب':'للبيع';
      const __adLook  = /(شقة|شقه|فيلا|عقار|بيت|منزل|أرض|ارض)/i.test(text)?'royal': /(جوال|ايفون|سامسونج)/i.test(text)?'minimal':'neon';
      // صورة المستخدم إذا أرفق واحدة
      const __adUserB64 = (__srcImg && cur.lastEditedImage && cur.lastEditedImage.b64) ? cur.lastEditedImage.b64 : null;
      const __adUserMime= (__srcImg && cur.lastEditedImage && cur.lastEditedImage.mime) ? cur.lastEditedImage.mime : 'image/jpeg';
      // v705: نفس بطاقة توليد الصور الرمادية (نقاط تتنفس) — طلب عمران «اريد نفس هذي»
      window.__adProgressTimer = null;
      __showImgLoading(thinkingDiv, 'جارٍ إنشاء الصورة', 'Generating image');
      try{
        const __adCat = /(سكن\s*عمال|غرف\s*عمال|معسكر\s*(?:عمال|سكن)|worker\s*housing|labou?r\s*camp)/i.test(text)?'worker'
          : /(صيدل|دواء|أدوية|توصيل\s*(?:دواء|صيدل)|pharmacy|medicine\s*delivery)/i.test(text)?'pharmacy'
          : /(شقة|شقه|فيلا|عقار|بيت|منزل|أرض|ارض)/i.test(text)?'estate'
          : /(سيارة|سياره|لاندكروزر|تويوتا|نيسان|جيب|باترول|لكزس|مرسيدس|بي ام|موتر)/i.test(text)?'car':'other';
        const __adNote = /(تفاوض|قابل للتفاوض)/i.test(text)?'قابل للتفاوض':'';
        const __ftM = text.match(/(المعاين[ةه][^\n.،,]{0,30})/);
        const __adFoot = __ftM ? __ftM[1].trim() : '';
        const __bgM = text.match(/(?:غير|غيّر|بدل|بدّل|اجعل|خل|خلي|خلّي|مع|ب)?\s*(?:ال)?خلفي[ةه]\s*[:\-]?\s*([^\n.،,؟!]{2,60})/);
        const __adBg = __bgM ? __bgM[1].trim() : '';
        const __adBody = { title:__adTitle, spec:__adSpecs, kick:__adKick, price:__adPrice, unit:'درهم', tel:__adPhone, look:__adLook, ac:'#FFD700', ratio:'square', lang:'ar', chips:__adChips, note:__adNote, foot:__adFoot, cat:__adCat, bg:__adBg, fx:omranAdFx(text), token:authGet('aiapp_auth_token'), guestId:window.getGuestId() };
        if(__adUserB64){ __adBody.imageBase64=__adUserB64; __adBody.mimeType=__adUserMime; }
        const __adRes = await fetch('/api/tools?action=adimage',{method:'POST',headers:{'Content-Type':'application/json'},signal:__runCtl.signal,body:JSON.stringify(__adBody)});
        const __adData = await __adRes.json().catch(()=>({}));
        clearInterval(window.__adProgressTimer);
        if(!__adRes.ok || !__adData.imageBase64){
          const __errMsg = __adData.error === 'unavailable' ? t('svcPaused') : (lang === 'ar' ? (__adData.message_ar || 'خطأ غير معروف') : t('voiceImageFailed')); // v-credit-out · v-rest-fixes: message_ar العربيّ في الواجهة الإنجليزيّة
          thinkingDiv.remove(); cur.adMode=null;
          cur.messages.push({role:'assistant',content:lang==='ar'?('تعذّر تصميم الإعلان: '+__errMsg):'Ad design failed: '+__errMsg});
        } else {
          thinkingDiv.remove();
          const __adMime2 = __adData.mimeType||'image/webp';
          cur.lastEditedImage={b64:__adData.imageBase64,mime:__adMime2};
          cur.lastMsgWasImageEdit=true; cur.adMode=null;
          cur.messages.push({role:'assistant',content:'',attachments:[{name:'ad.webp',isImage:true,mime:__adMime2,dataUrl:'data:'+__adMime2+';base64,'+__adData.imageBase64}]});
        }
      }catch(__e){
        clearInterval(window.__adProgressTimer);
        if(__e&&__e.name==='AbortError') return;
        thinkingDiv.remove(); cur.adMode=null;
        cur.messages.push({role:'assistant',content:lang==='ar'?'تعذّر تصميم الإعلان، حاول مجدداً.':'Ad design failed.'});
      }
      renderAll(); saveState();
      return;
    } else if(text && !__blockAutoImage && !__ownerUiShot /* v-owner-ui-shot-client: لقطة يُطلب تعديلها في الكود لا تُضمَّن صورةً في تصميم */ && (__srcImg || __followUp) && /(لوجو|شعار|logo|أيقون|ايقون|صمم|صمّم|تصميم|بطاقة|دعوة|بوستر|غلاف|بنر|نفس هذ|design)/i.test(text) && !cur.adMode && !cur.awaitingAdMode && text.indexOf('ملاحظة للنظام') === -1 && !(text.length <= 300 && !__codeWordRe.test(text) && !__ATT_VISION_RE.test(text) && !__nanoQ.test(text))){
      // نمط نانو: رسالة قصيرة مع صورة (مرفقة أو من الذاكرة) بلا كلمة كود = تعديل صورة، لا تُطوَّل بملاحظة النظام حتى لا تُحرَم من مسار الصور.
      // 🎨 v328: صورة/شعار مرفق + طلب تصميم → صورة المستخدم تُضمَّن كما هي — ممنوع إعادة رسمها
      text += '\n(ملاحظة للنظام: المستخدم أرفق صورة/شعارًا — إذا كان ردك تصميمًا أو كودًا يجب استخدام صورته نفسها كما هي عبر src="__USER_IMAGE__" أو background-image:url(\'__USER_IMAGE__\') بالضبط، والتطبيق يستبدلها بالصورة الحقيقية تلقائيًا. ممنوع منعًا باتًا استبدال صورة المستخدم بلوجو أو صورة من تصميمك أو من الإنترنت — صورة المستخدم هي الأصل الرسمي وتظهر بدون أي تشويه أو قلب أو قص)';
    }
    // 🖼️ صورة مرفقة بدون أي نص → v-img-wire: تُحلَّل بالنموذج دائمًا، لا ردّ جاهز محلّيّ
    if(__srcImg && !(text || '').trim()){
      cur.lastEditedImage = { b64: (__srcImg.dataUrl || '').split(',')[1] || '', mime: __srcImg.mime || 'image/png' };
      cur.lastMsgWasImageEdit = true;
      /* v-img-wire (لقطة المالك ١٢ سبتمبر: أرسل اللقطة بلا نصّ فجاءه «وصلتني الصورة 👍
         شو تبي أسوي فيها؟» ثلاث مرّات بلا أيّ تحليل): الردّ الجاهز كان يُقال محلّيًّا
         لكلّ محادثة بلا سياق نصّيّ حديث — وهي الحالة الغالبة عند إرسال لقطة شاشة —
         فلا يرى النموذج الصورة أصلًا. الآن الصورة بلا نصّ = طلب تحليل كامل يُرسل
         للنموذج دائمًا؛ ومع سياق نصّيّ حديث تُقرأ في ضوئه (v716). النصّ بصوت
         المستخدم لا «ملاحظة للنظام» حتّى يبقى السجلّ طبيعيًّا عند أيّ مزوّد. v-shot-prompt: لا «اقرأ كلّ نصّ حرفيًّا… الخطأ قبل غيره» — كان الردّ يبدأ «لا توجد رسالة خطأ» ويسرد أزرار عارض الصور وينسخ الورقة بلا جواب (ملخّص محادثات ١٢ نوفمبر)؛ الأسئلة يُجاب عنها. */
      var __imgCtx = (cur.messages || []).slice(-6).filter(function(m){
        return m && m !== __nextUserMessage && typeof m.content === 'string' && m.content.trim().length >= 12
          && m.content.indexOf('وصلتني الصورة') === -1 && m.content.indexOf('Got the image') === -1;
      });
      text = __imgCtx.length
        ? ((lang === 'ar')
          ? 'أرفقت هذه الصورة استكمالًا لكلامنا أعلاه: حلّلها في ضوء آخر موضوع بيننا وأعطني الجواب العمليّ مباشرة — إن كانت أسئلة أو تمرينًا فأجب عنها، وإن كان فيها خطأ أو تنبيه فسببه وحلّه. لا تسرد نصوصها ولا تصف أزرار الشاشة، ولا تسألني ماذا أريد أن أفعل بها.'
          : 'I attached this image as a follow-up to our conversation above: analyze it in the context of our last topic and give me the practical answer directly — if it contains questions or an exercise, answer them; if it shows an error or alert, give its cause and fix. Do not list its text or describe on-screen buttons, and do not ask what I want to do with it.')
        : ((lang === 'ar')
          ? 'حلّل هذه الصورة وأعطني الجواب العمليّ مباشرة: إن كان فيها خطأ أو تنبيه فابدأ بسببه وحلّه، وإن كانت أسئلة أو تمرينًا فأجب عنها، وإلّا فاشرح المهمّ فيها وما أفعله بعدها. لا تسرد نصوصها ولا تصف أزرار الشاشة، ولا تسألني ماذا أريد أن أفعل بها.'
          : 'Analyze this image and give me the practical answer directly: if it shows an error or alert, start with its cause and fix; if it contains questions or an exercise, answer them; otherwise explain what matters in it and what to do next. Do not list its text or describe on-screen buttons, and do not ask what I want to do with it.');
    }
    // 🎬 v363: شخصية كرتونية تتكلم من الدردشة مباشرة — صورة → كرتون (Gemini) → فيديو ناطق (Runway)
    let __charImg = __srcImg
      ? { b64: (__srcImg.dataUrl || '').split(',')[1] || '', mime: __srcImg.mime || 'image/png' }
      : (cur.lastEditedImage ? { b64: cur.lastEditedImage.b64, mime: cur.lastEditedImage.mime || 'image/png' } : null);
    const __talkCharRe = /(شخصية|شخصيه|كرتون|كارتون|كرتوني|كرتونية|كارتونية|character|cartoon|avatar|أفتار|افتار)/i;
    const __speakRe = /(تتكلم|يتكلم|تحكي|يحكي|تتحدث|يتحدث|ناطق|ناطقة|يقول|تقول|talk|talking|speak|speaking|say)/i;
    const __talkCharIntent = !__ownerProvTurn /* v-prov-self */ && !!text && !__codeWordRe.test(text) && __talkCharRe.test(text) && __speakRe.test(text);
    let __alreadyCartoon = false;
    // 🎬 v367: طلب شخصية تتكلم بدون صورة مرفقة → افتح مكتبة شخصيات جاهزة يختار منها (أو يرفع صورته)
    window.pickTalkCharacter = window.pickTalkCharacter || function(isAr){
      return new Promise(function(resolve){
        const chars = [
          {id:'c1', name:omranAttachT('axAttachTcEmiratiMan', 'شاب إماراتي', 'Emirati man')},
          {id:'c2', name:omranAttachT('axAttachTcEmiratiWoman', 'فتاة إماراتية', 'Emirati woman')},
          {id:'c3', name:omranAttachT('axAttachTcRobot', 'روبوت', 'Robot')},
          {id:'c4', name:omranAttachT('axAttachTcBoy', 'ولد', 'Boy')},
          {id:'c5', name:omranAttachT('axAttachTcGirl', 'بنت', 'Girl')},
          {id:'c6', name:omranAttachT('axAttachTcGrandpa', 'جدّ', 'Grandpa')}
        ];
        const ov = document.createElement('div');
        ov.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:18px;';
        const dir=(isAr || (typeof lang !== 'undefined' && lang === 'ur'))?'rtl':'ltr'; /* v-audit-attach: الأورديّة نصّها من اليمين */
        let grid='';
        chars.forEach(function(c){
          grid += '<button class="__pcItem" data-id="'+c.id+'" style="position:relative;border:2px solid rgba(255,255,255,.12);background:#111;border-radius:14px;padding:0;overflow:hidden;cursor:pointer;display:block;">' /* v-photo-only (المالك ١٧ أكتوبر): الصورة وحدها والاسم فوق أسفلها لا تحتها */
            + '<img src="/assets/characters/'+c.id+'.png" style="display:block;width:100%;aspect-ratio:9/16;object-fit:cover;background:#111;" loading="lazy">'
            + '<span style="position:absolute;inset:auto 0 0 0;padding:16px 4px 6px;font-size:11.5px;font-weight:700;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.9);background:linear-gradient(0deg,rgba(0,0,0,.85),rgba(0,0,0,0));pointer-events:none;">'+c.name+'</span></button>';
        });
        ov.innerHTML='<div dir="'+dir+'" style="width:100%;max-width:380px;max-height:88vh;overflow:auto;background:#1c1c24;border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:18px;color:#fff;font-family:inherit;box-shadow:0 18px 50px rgba(0,0,0,.5);">'
          + '<div style="font-size:16px;font-weight:700;margin-bottom:4px;">'+omranAttachT('axAttachTcPickTitle', 'اختر شخصية تتكلم', 'Pick a talking character')+' 🎭</div>'
          + '<div style="font-size:12px;opacity:.7;margin-bottom:14px;">'+omranAttachT('axAttachTcPickSub', 'اختر شخصية جاهزة، أو ارفع صورتك.', 'Pick a ready character, or upload your photo.')+'</div>'
          + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;">'+grid+'</div>'
          + '<button id="__pcUpload" style="width:100%;padding:11px;border-radius:12px;border:1px dashed rgba(168,130,255,.5);background:rgba(168,130,255,.08);color:#c9b3ff;font-size:12.5px;cursor:pointer;margin-bottom:10px;">📎 '+omranAttachT('axAttachTcUploadOwn', 'أو ارفع صورتك بدل ذلك', 'Or upload your own photo')+'</button>'
          + '<button id="__pcCancel" style="width:100%;padding:10px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#aaa;font-size:13px;cursor:pointer;">'+omranAttachT('cancel', 'إلغاء', 'Cancel')+'</button>'
          + '</div>';
        document.body.appendChild(ov);
        function done(v){ try{document.body.removeChild(ov);}catch(_){ __swallow(_, "misc:app-09-attach#15"); }; resolve(v); }
        ov.querySelectorAll('.__pcItem').forEach(function(b){ b.onclick=function(){ done({id:b.getAttribute('data-id')}); }; });
        ov.querySelector('#__pcUpload').onclick=function(){ done('upload'); };
        ov.querySelector('#__pcCancel').onclick=function(){ done(null); };
        ov.addEventListener('click', function(e){ if(e.target===ov) done(null); });
      });
    };
    if(__talkCharIntent && !(__charImg && __charImg.b64)){
      const __pick = await window.pickTalkCharacter(lang==='ar');
      if(__pick === null){ __run.localDone = true; thinkingDiv && thinkingDiv.remove(); return; } // v-chat-sys-msg: الإلغاء بلا تشخيص
      if(__pick === 'upload'){
        cur.messages.push({ role:'assistant', content:'📎 ' + omranAttachT('axAttachTcAttachHint', 'ارفع صورتك من زر المشبك ثم أعد نفس الطلب مع الجملة اللي تبي الشخصية تقولها.', 'Attach your photo, then resend the same request with the line you want the character to say.') });
        thinkingDiv && thinkingDiv.remove(); renderAll(); saveState(); return;
      }
      try{
        const __pr = await fetch('/assets/characters/'+__pick.id+'.png');
        const __pb = await __pr.blob();
        const __pd = await new Promise(function(res){ const fr=new FileReader(); fr.onload=function(){res(fr.result);}; fr.readAsDataURL(__pb); });
        __charImg = { b64: (String(__pd).split(',')[1]||''), mime:'image/png' };
        __alreadyCartoon = true;
      }catch(_){ thinkingDiv && thinkingDiv.remove(); cur.messages.push({ role:'assistant', content:'⚠️ ' + omranAttachT('axAttachTcLoadFail', 'تعذّر تحميل الشخصية، جرّب مرة ثانية.', 'Could not load the character, try again.') }); renderAll(); saveState(); return; }
    }
    const __wantsTalkChar = __talkCharIntent && !!(__charImg && __charImg.b64);
    if(__wantsTalkChar){
      const __r = await __sendRouteTalkChar({ __alreadyCartoon, __charImg, __friendlyErr, __run, __runCtl, cur, renderAll, text, thinkingDiv });
      if(__r !== __SEND_FALLTHRU) return __r;
    }
    // 🏠 طلب توليد صورة جديدة انطلاقًا من صورة مرفقة (مثال: مخطط منزل + "عطني تصميم خارجي")
    const __imgGenIntentRe = /^\s*صور[هة]\s+\S|(?:^|[\s.,،!؟?])(?:صوّر|صور|صوره|صورة|تصور)\s?لي\s+\S|(?:^|[\s،,.!؟?()\"'«»:؛-])(عطني|أعطني|اعطني|هات|ابا|أبا|ابي|أبي|ابغي|أبغي|اريد|أريد|سو|سوي|سوّي|اعمل|أعمل|give me|make me|i want|show me)\s+(?:لي\s+)?.{0,20}?(تصميم|تصور|منظر|واجهة|صوره?|رسمة|شكل|design|render|view|image|picture|visual)/i;
    // 🎬 فيديو من المحادثة مباشرة: صورة + "سوي فيديو/حركها" → Runway image_to_video،
    // وبدون صورة مع طلب فيديو صريح → text_to_video. (كل الأقسام في مكان واحد)
    const __videoWordRe = /فيديو|ڤيديو|\bvideo\b/i;
    /* v-animate-word: «حرك» كلمةً قائمة (مع و/ف اختياريّة) لا مقطعًا داخل «محرك/متحرك/الحركة» — لا `\b` للعربيّة في JS.
       «انته اي محرك» بعد تعديل صورة كان يطلق فيديو مدفوعًا من آخر صورة. */
    /* v-animate-phrase (مسبار التوجيه ١١ أكتوبر، b4/c7/c8): مع صورة «خل الصورة تتحرك»، «خلها تتحرك»، «ابيها تتحرك»، «خلها متحركة»، «سوها فيديو»
       كانت تعديلًا مدفوعًا للصورة. الصيغ المتصرّفة مقيّدة بعبارة («خلها/ابيها/اجعلها + تتحرك/متحركة»، «سوها/حولها + فيديو») لا كلمةً وحدها:
       «متحرك» و«يتحرك» وحدهما يبقيان لا تحريكًا (v-animate-word). الفيديو يمرّ بتأكيد الكلفة 428 من الخادم كما كان. */
    const __animateRe = /(?:^|[^\u0600-\u06FF])[وف]?(?:حرك|حرّك)|(?:^|[^\u0600-\u06FF])(?:خل|خلي|خلّي|خلها|خلّها|خليها|خلّيها|خله|خلّه|خليه|ابيها|أبيها|ابغاها|أبغاها|ابغيها|أبغيها|اريدها|أريدها|اجعلها|اجعله)\s+(?:(?:ال)?صور[ةه]\s+)?(?:تتحرك|تتحرّك|يتحرك|يتحرّك|متحرك[ةه]?|متحرّك[ةه]?)|(?:^|[^\u0600-\u06FF])(?:سوها|سوّها|سويها|سوّيها|حولها|حوّلها|خلها|خلّها|خليها|اجعلها)\s+(?:لي\s+)?(?:لـ?|الى\s+|إلى\s+)?(?:فيديو|ڤيديو|مقطع|كليب)|\banimate/i;
    const __vidSrc = __srcImg
      ? { b64: (__srcImg.dataUrl || '').split(',')[1] || '', mime: __srcImg.mime || 'image/png' }
      : (__explodedTurn && omranExplodedPrevImage(cur)) ? await omranExplodedPrevSrc(omranExplodedPrevImage(cur)) /* v-chat-exploded-prev */ : (cur.lastEditedImage ? { b64: cur.lastEditedImage.b64, mime: cur.lastEditedImage.mime || 'image/png' } : null);
    const __wantsVideo = __explodedTurn /* v-chat-exploded */ || !!text && !__codeWordRe.test(text) && __mediaLane !== 'none' && __mediaLane !== 'image' /* v-media-gate */ && (
      (__videoWordRe.test(text) && (__routeCmdRe.test(text) || /(حول|حوّل|حوله|حوّله|ولد|ولّد|انتج|أنتج|اطلع لي|طلع لي|generate|convert|turn)/i.test(text) || /(فيديو|ڤيديو|video)\s+(عن|يظهر|فيه|about|of|showing)\s+\S/i.test(text))) ||
      (!!__vidSrc && (__srcImg || cur.lastMsgWasImageEdit) && __animateRe.test(text))
    );
    // v204: a request like just "اريد فيديو" / "سوي فيديو" (no actual subject)
    // used to fall straight into real Runway/Veo generation — burning credits
    // on a random default scene. Strip the trigger words/pronouns/punctuation
    // and require at least 2 remaining meaningful words before generating;
    // otherwise ask what the video/image should be about instead of calling
    // the generation API. Only applies to the text_to_video path (no source
    // image) — when an image is attached/animated, the image itself is the
    // subject, so this check is skipped for that flow.
    /* v-vague-guard (مسبار التوجيه ١١ أكتوبر، b6/c8: «ابي صورة»، «ابغى رسمة»، «سو لي رسمة»، «ارسم لي شي»، «make me a video» تولّد صورة أو فيديو
       عشوائيًّا مدفوعًا): كانت الكلمات العربيّة كلّها بين `\b…\b` فلا يُحذف منها شيء، و«كلمتان على الأقلّ» تجعل «ابي صورة» غير مبهمة.
       الحدود يدويّة الآن، والحشو أوسع (أفعال الرغبة والطلب المهذّب، شي/رسمة/تصميم، make/me/a)، والمبهم = لا تبقى كلمة موضوع واحدة
       («صورة قطة» يبقى منها «قطة» فتُرسم). السؤال نفسه القائم («صورة عن شو؟»/«فيديو عن شو؟»)، بلا نصّ جديد. */
    const __mediaTriggerWordsRe = /[؟?!.,،؛:]|(?:^|[\s،,.!؟?()"'«»:؛-])(?:اريد|أريد|ابي|أبي|ابغى|ابغي|أبغى|أبغي|ابغا|أبغا|ابا|أبا|ودي|ودّي|نبي|نبغى|نبغي|بدي|بغيت|حاب|حابب|سوي|سوّي|سو|سوّ|سولي|سويلي|سوّيلي|اعمل|أعمل|اعملي|اصنع|أصنع|انشئ|أنشئ|ولد|ولّد|ارسم|أرسم|ارسمي|ارسملي|ترسم|ترسمي|صمم|صمّم|صممي|صمملي|تصمم|تصمّم|تسوي|تسوّي|تعمل|اعطني|أعطني|عطني|هات|ممكن|تقدر|تكفى|تكفين|ياليت|يا\s*ليت|ياريت|يا\s*ريت|لو\s*سمحت|من\s*فضلك|بليز|لي|لى|إلي|الي|ليا|انا|أنا|شي|شيء|اي|أي|فيديو|ڤيديو|مقطع|كليب|صورة|صوره|رسمة|رسمه|تصميم|video|clip|image|picture|photo|pic|drawing|make|create|generate|draw|give|me|a|an|some|something|any|please)(?=$|[\s،,.!؟?()"'«»:؛-])/gi;
    function __isVagueMediaRequest(raw){
      const core = String(raw || '').replace(__mediaTriggerWordsRe, ' ').replace(/\s+/g, ' ').trim();
      return !core;
    }
    const __videoHasConcreteSubject = !!(__vidSrc && (__srcImg || cur.lastMsgWasImageEdit) && __animateRe.test(text || ''));
    if(__wantsVideo && !__videoHasConcreteSubject && __isVagueMediaRequest(text)){
      cur.messages.push({ role: 'assistant', content: omranAttachT('axAttachVidAskWhat', 'فيديو عن شو؟ وصفلي المشهد اللي تبيه', 'A video about what? Describe the scene you want') + ' 🎬' });
      renderAll(); saveState();
      thinkingDiv && thinkingDiv.remove();
      return;
    }
    if(__wantsVideo){
      const __r = await __sendRouteVideo({ __animateRe, __explodedTurn, __friendlyErr, __run, __runCtl, __srcImg, __vidSrc, cur, renderAll, text, thinkingDiv });
      if(__r !== __SEND_FALLTHRU) return __r;
    }
    
// v660 + v-img-dots-plus: الرسم نفسه في __omranImgDots (خارج هذه الدالّة) ليبلغه كلّ مسار صورة
function __showImgLoading(el, ar, en, key){ /* v-img-edit-label: key = مفتاح عنوان المسار بالـ١٤ لغة (التعديل وحده يمرّره) — العربيّة عنوانه الممرَّر */
  const _st = chatStatus;
  if(_st && !_st.isReleased()){ try{ _st.release(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-09-attach:5583'); /* guard-ok — cleanup, intentional */ } }
  __omranImgDots(el, __mine(), key ? ((typeof lang === 'undefined' || lang === 'ar') ? ar : t(key)) : '');
}

    // v579: صورة مرفقة + طلب قصير (مثلًا بعد زرّ «تعديل») = تعديل عليها افتراضيًّا — إلّا سؤال/بحث/فيديو/شكر/صورة جديدة/قراءة-ترجمة-وصف.
    const __ATT_EDIT = !!(__srcImg && !__srcImg._fromMemory && text && text.length <= 220 && (__imgEditRe.test(text) || omranAttachModAsk(text) /* v-gate-attach */) && (!__IMGF_NOT_RE.test(text) || __IMG_EDIT_VERB_RE.test(text)) && !__IMGF_NEW_RE.test(text) && !__ATT_VISION_RE.test(text) && !__codeWordRe.test(text));
    /* v-nano-chat (المالك: «نفس فكرة نانو»): كتطبيق Gemini — صورة مرفقة مع أي طلب قصير ليس سؤالًا ولا كودًا
       = صورة جديدة من الفكرة نفسها؛ وأي رسالة قصيرة بعد صورة أنتجناها = تعديل عليها بلا إعادة رفع. */
    // صورة بلا طلب، أو معها سؤال/طلب قراءة = تحليل. أي أمر غير استفهامي يعدّل
    // نفس الصورة مباشرة، حتى لو كانت لقطة شاشة أو لم تأتِ من زر «تعديل».
    const __SHOT_ANALYZE = !!(__srcImg && !__srcImg._fromMemory && __srcImg._screenshot && !__IMG_UPGRADE && !__IMG_ELEVATE && !__imgEditRe.test(text || '') && !__IMGF_NEW_RE.test(text || '') && (!String(text || '').trim() || __nanoQ.test(text) || __ATT_VISION_RE.test(text)));
    // v-att-edit-intent (شكوى المالك «أعطيك صورة وتغيّر الصورة ليش»): صورة مرفقة
    // + أيّ نصّ (حتى «1024 w × 500 h») كانت تُعتبَر أمر تعديل تلقائيًّا فتُشوَّه
    // صورته. الآن التعديل الافتراضيّ يشترط نيّة تعديل/أسلوب صريحة؛ وغير كذا تذهب
    // الصورة للتحليل/الإجابة (لا تُعدَّل).
    const __editStyleIntent = __imgEditRe.test(text) || __IMG_CREATIVE_RE.test(text) || /(?:^|[\s،,])(?:أحمر|احمر|أزرق|ازرق|أخضر|اخضر|أصفر|اصفر|أسود|اسود|أبيض|ابيض|برتقالي|بنفسجي|وردي|زهري|ذهبي|فضي|رمادي|بني|سماوي|تركوازي|فاتح|غامق|أكبر|اكبر|أصغر|اصغر|أطول|أعرض|أوضح|خلفية|إضاءة|اضاءة|ظل|red|blue|green|yellow|black|white|orange|purple|pink|gold|silver|gray|grey|brown|bigger|smaller|larger|lighter|darker|brighter|background|shadow)(?=$|[\s،,.!؟?])/i.test(text || '');
    const __ATT_DEFAULT = !!(__srcImg && !__srcImg._fromMemory && String(text || '').trim() && __editStyleIntent && !__SHOT_ANALYZE && !__nanoQ.test(text) && !__ATT_VISION_RE.test(text) && !__codeWordRe.test(text) && !__IMGF_NEW_RE.test(text));
    // بعد أول تعديل تبقى آخر نتيجة هي المصدر. لا نفرض عدد كلمات، كي تعمل أوامر
    // متتابعة قصيرة مثل «أحمر» و«أكبر» مهما طال تسلسل التعديلات.
    // v-follow-edit-intent: المتابعة على آخر صورة مولّدة تشترط نيّة تعديل/أسلوب
    // صريحة (__editStyleIntent المعرّف أعلى) — «كبّرها/خلها أحمر/3d» تعمل، و«الفئة»
    // ونحوها لا تولّد شيئًا.
    /* v-img-loop (المالك ٢٣ سبتمبر: «عند رفع الصور أريد كذا وكذا لين أوصل للصورة المطلوبة»): مسبار ١٤ متابعة بعد صورة —
       ٥ منها («أكثر واقعية»، «نفس الشي بس مبتسمة»، «لا، الخلفية فقط»، «حلوة بس الإضاءة قوية») ذهبت للمحادثة لأنّ نيّة
       التعديل قائمة كلمات («واقعي» لا تطابق «واقعية»، «إضاءة» لا تطابق «الإضاءة»). كتطبيقات الصور الكبرى: بعد صورة مباشرةً
       أيّ رسالة قصيرة ليست سؤالًا ولا شكرًا ولا طلب صورة جديدة ولا كودًا = تعديل على آخر نسخة. */
    /* v-ack-one: قائمة الشكر الحرفيّة (__ackOnly) صارت __OMRAN_ACK_RE المشتركة (قبل __IMGF_NOT_RE) */
    const __FOLLOW_ANY = !!((!__srcImg || __srcImg._fromMemory) && cur.lastMsgWasImageEdit && cur.lastEditedImage && cur.lastEditedImage.b64 && String(text || '').trim() && text.length <= 300 && !__OMRAN_ACK_RE.test(text) && !__nanoQ.test(text) && !__ATT_VISION_RE.test(text) && !__codeWordRe.test(text) && !__IMGF_NEW_RE.test(text) && !__rtWriteAsk /* v-route-write */ && !__rtTextRev && !__rtAfterTextOut /* v-route-sticky */);
    const __FOLLOW_DEFAULT = __FOLLOW_ANY || !!((!__srcImg || __srcImg._fromMemory) && cur.lastMsgWasImageEdit && cur.lastEditedImage && cur.lastEditedImage.b64 && String(text || '').trim() && text.length <= 1200 && __editStyleIntent && !__nanoQ.test(text) && !__ATT_VISION_RE.test(text) && !__codeWordRe.test(text) && !__IMGF_NEW_RE.test(text) && !__OMRAN_ACK_RE.test(text) /* v-ack-one: كان فيتو بـ\b ميّت بعد العربيّة */ && !__rtWriteAsk /* v-route-write */ && !__rtTextRev /* v-route-sticky */);
    /* v-fresh-gen-wins (شكوى المالك: «عطني صور» مع صورة مرفقة كانت تُعدّل
       اللقطة بدل توليد صور جديدة → نتيجة زفت). طلب توليد صريح («عطني/ولّد/
       ارسم صورة») بلا أي فعل تعديل وبلا إشارة للمرفق = توليد جديد نظيف
       يتجاهل المرفق، إلّا لو كتب المستخدم فعل تعديل صريح أو أشار للصورة. */
    const __refersAttachment = /هذه?\s*الصور|هذي\s*الصور|هالصور|علي?ها|في?ها|من?ها|نفس\s*(?:الصور|الشكل|هذ)|\bthis\s*(?:image|picture|photo)\b|\bit\b/i.test(text || '');
    /* v-style-word-edit (رد «زفت»: «3d» مع صورة راح للنموذج النصي فشرح أي أداة
       تُستعمل بدل التنفيذ): كلمة أسلوب قصيرة مع صورة مرفقة — أو بعد صورة
       معدّلة للتو — = تحويل أسلوب فوري في محرر الصور، بلا حاجة لفعل «عدّل». */
    const __STYLE_RE = /(^|[\s،,])(3d|ثلاثي|مجسم|مجسّم|كرتون|كارتون|أنيمي|انمي|بيكسار|ديزني|زيتي|مائي|رصاص|بكسل|بيكسل|سايبر|نيون|كوميك|كومكس|مانجا|فانتازيا|واقعي|ستايل|أسلوب|اسلوب|نمط|anime|cartoon|pixar|disney|pixel|cyberpunk|neon|comic|manga|fantasy|watercolor|sketch|realistic|render|style)(?=$|[\s،,.!?؟])/i;
    const __styleShort = !!(text && text.length <= 80 && __STYLE_RE.test(text) && !__ATT_VISION_RE.test(text) && !__codeWordRe.test(text) && !/[؟?]\s*$/.test(text));
    const __ATT_STYLE = !!(__srcImg && !__srcImg._fromMemory && __styleShort);
    const __STYLE_FOLLOW = !!(!__srcImg && __styleShort && cur.lastEditedImage && cur.lastEditedImage.b64 && cur.lastMsgWasImageEdit && !__rtTextRev /* v-route-sticky: «بأسلوب رسمي» بعد قصيدة للنصّ */);
    const __freshGenWins = !!(text && __srcImg && !__srcImg._fromMemory
      && __imgGenIntentRe.test(text)
      && !__imgEditRe.test(text) && !__IMG_UPGRADE && !__IMG_ELEVATE && !__IMG_FOLLOW && !__ATT_EDIT && __IMGF_NEW_RE.test(text)
      && !__refersAttachment && !__cardTidyIntent(text)
      && !/(شهادة|بطاقة|دعوة|بوستر|إعلان|اعلان|لوجو|شعار|بنر|غلاف|للتواصل|poster|logo|banner|certificate|card|invitation)/i.test(text));
    /* v-img-undo (مسبار المتابعات: «رجعها زي أول» ذهبت للمحادثة — لا تراجع إطلاقًا): الرجوع للنسخة السابقة («زي أول»،
       «رجعها»، «تراجع») أو الأصليّة («الأصلية»، «الأولى») من صور المحادثة نفسها — فوريّ بلا نداء محرّك، وتصير هي
       المصدر للتعديل التالي. */
    const __undoRe = /^\s*(?:رجّ?ع(?:ها)?|ارجع(?:ها)?|تراجع|الغ[يِ]?\s*(?:التعديل|آخر\s*تعديل)|undo|go\s*back|revert)(?=$|[\s،,.!])|زي\s*(?:أول|اول|قبل|ما\s*كانت)|(?:النسخة|الصورة)\s*(?:السابقة|الأولى|الاولى|الأصلية|الاصلية)|(?:لل|ل)(?:أصلية|اصلية|أولى|اولى)/i;
    if(text && text.length <= 80 && (!__srcImg || __srcImg._fromMemory) && omranUndoHasImages(cur) /* v-undo-anydevice */ && (!__ownerProvTurn || omranOwnerUndoIsImage(cur.messages)) /* v-owner-solo-all */ && __undoRe.test(text) && !__nanoQ.test(text)){
      const __chain = [];
      /* v-mem-guard2: صور خارج نافذة العرض تعود لمعرّفها في المخزن — تبقى في السلسلة وتُقرأ منه حين تُختار */
      cur.messages.forEach(m => { if(m && Array.isArray(m.attachments)) m.attachments.forEach(a => { if(a && a.isImage && (/^data:image\//.test(a.dataUrl || '') || (a.vaultId && !a.purged))) __chain.push(a); }); });
      const __wantOrig = /(أصلي|اصلي|أولى|اولى|original)/i.test(text); // «للأصلية» و«الأصلية» و«الأولى»
      const __pick = __wantOrig ? __chain[0] : __chain[__chain.length - 2];
      if(!__pick || __pick === __chain[__chain.length - 1]){
        cur.messages.push({ role: 'assistant', content: t('imgUndoNone') });
        thinkingDiv && thinkingDiv.remove();
        renderAll(); saveState();
        return;
      }
      {
        if(__pick.vaultId && !__isBigDataImg(__pick.dataUrl)){ try{ await __vaultRead(__pick); }catch(e){ __swallow(e, 'img:undo-vault'); } } /* v-undo-anydevice: المصغّرة (المزامنة) ليست الأصل — المخزن أوّلًا */
        if(!/^data:image\//.test(__pick.dataUrl || '')){ cur.messages.push({ role: 'assistant', content: t('imgUndoNone') }); thinkingDiv && thinkingDiv.remove(); renderAll(); saveState(); return; }
        const __mm = (__pick.dataUrl.match(/^data:([^;]+);base64,/) || [])[1] || 'image/png';
        cur.messages.push({ role: 'assistant', content: t(__wantOrig ? 'imgUndoOrig' : 'imgUndoPrev'), attachments: [{ name: 'image.png', isImage: true, mime: __mm, dataUrl: __pick.dataUrl }] });
        cur.lastEditedImage = { b64: __pick.dataUrl.split(',')[1] || '', mime: __mm };
        cur.lastMsgWasImageEdit = true;
        thinkingDiv && thinkingDiv.remove();
        renderAll(); saveState();
        return;
      }
    }
    if(!__freshGenWins && !__SHOT_ANALYZE && !(__srcImg && __srcImg._guide) && text && !__OMRAN_ACK_RE.test(text) /* v-ack-one: «خلاص بس» تطابق «خل» ومعها صورة الذاكرة */ && !cur.adMode && !__isSupportQ && !__blockAutoImage && __mediaLane !== 'none' /* v-media-gate */ && (__IMG_UPGRADE || __IMG_ELEVATE || __IMG_FOLLOW || __ATT_EDIT || __ATT_DEFAULT || __FOLLOW_DEFAULT || __ATT_STYLE || __STYLE_FOLLOW || (__srcImg && !__srcImg._fromMemory && __cardTidyIntent(text)) || (window.__omMode === 'image_mix' && __srcImg && !__srcImg._fromMemory) /* v-img-mix: الوضع الصريح + صورة مرفقة = تعديل عليها */ || __imgEditRe.test(text) || __imgGenIntentRe.test(text) || /(شهادة|بطاقة|دعوة|بوستر|إعلان|اعلان|لوجو|شعار|بنر|غلاف|تصميم|للتواصل|poster|logo|banner|design)/i.test(text)) && !__codeWordRe.test(text) && !omranOfficeFileAsk(text) && !__ATT_VISION_RE.test(text) && !/^(?:وش|شو|ايش|أيش|ليش|كيف|متى|وين|فين|هل|مين|كم|why|how|what|where|when|who)/i.test(text) /* v-arabic-wordb: «ما\b|من\b» لم تطابقا قطّ، وحُذفتا لا أُحييتا: «ما ابي الخلفية» و«من غير خلفية» تعديلان */ && !/[؟?]\s*$/.test(text) && (__srcImg || __followUp || __IMG_FOLLOW || __STYLE_FOLLOW || __FOLLOW_DEFAULT || ((__IMG_UPGRADE || __IMG_ELEVATE) && ((cur.lastEditedImage && cur.lastEditedImage.b64) || __IMG_UPGRADE_SRC)))){
      const __r = await __sendRouteImageEdit({ __IMG_ELEVATE, __IMG_UPGRADE, __IMG_UPGRADE_SRC, __friendlyErr, __runCtl, __showImgLoading, __srcImg, chatStatus, cur, imageAttachments, renderAll, text, thinkingDiv });
      if(__r !== __SEND_FALLTHRU) return __r;
    }
    // 🏗️ v260: طلب تصميم معماري نصي من المحادثة (تصميم/مخطط + غرف/فيلا/بيت...)
    // → مخطط 2D + واجهة خارجية + مواصفات نصية من المزود — كلها في رد واحد.
    let __archImagesDone = false;
    const __designDocRe = /(شهادة|بطاقة|دعوة|بوستر|إعلان|اعلان|لوجو|شعار|بنر|غلاف|سيرة ذاتية|certificate|invitation|poster|logo|banner|\bcv\b|resume)/i;
    const __archVerbRe = /(تصميم|صمم|صمّم|صممي|مخطط|اسكتش|ابني|أبني|نبني|بناء|ارسمي|ارسم(?!ي)|أرسم(?!ي))/i;
    const __archHomeRe = /(غرف|غرفة|غرفتين|صالة|صاله|فيلا|فله|فلة|بيت|منزل|شقة|شقه|ملحق|مجلس|استراحة|عمارة|مزرعة|دور\s?أرضي|واجهة|villa|floor\s?plan|house\s?design|apartment\s?design)/i;
    // ⛔ طلبات الإيجار/البيع/الأسعار = بحث حي، مو تصميم معماري.
    const __archExcludeRe = /(ايجار|إيجار|اجار|أجار|تأجير|تاجير|استئجار|للبيع|شراء|اشتري|بكم|سعر|أسعار|اسعار|rent|for\s?sale|price)/i;
    // 🏗️ v297: متابعة قصيرة بعد تصميم معماري («طابق 1»، «الواجهة»، «الدور الثاني»...) تكمل نفس المسار.
    const __archFollowRe = /(طابق|الطابق|دور|الدور|واجهة|الواجهة|مخطط|المخطط|خارطة|توزيع|غرف|غرفة|مجلس|صالة|صاله|مطبخ|حمام|حديقة|مدخل|سور|مواقف|ملحق|سطح|قبو|الشكل الخارجي|شكل خارجي|floor|facade|plan|garden|entrance|roof|basement|exterior)/i;
    // ✅ v303: «نعم/ابدأ/يلا/تمام» بعد رد معماري = تنفيذ فوري (مخطط + واجهة) بلا أسئلة.
    const __archAffirmRe = /^\s*(نعم|أجل|اجل|ايه|إيه|اي نعم|اوك|أوك|اوكي|أوكي|تمام|زين|طيب|يلا|يالله|ابدا|ابدأ|أبدأ|ابدي|كمل|أكمل|اكمل|نفذ|نفّذ|سو|سوها|yes|ok|okay|go|start|sure|continue)[\s.!،؟]*$/i;
    // ✅ v303: لو الرد الأخير من المساعد كان مواصفات معمارية نصية (بدون صور)، نعتبره سياق معماري حتى لو lastArchText فاضي.
    /* ✅ v-arch-topic (لقطة المالك ٦ سبتمبر: «نعم» بعد ردّ عن شاحن BYD رسم مخطط كراج وواجهة، وكُتب نصّ الردّ كله داخل صورة
       الواجهة): «تثبيت» كانت تُقرأ «بيت» و«مواصفات الشاحن» كانت تُعدّ سياقًا معماريًا لأن JS بلا حدود كلمات عربية. الآن:
       كلمات البناء بحدود صريحة، و«نعم» بعد ردّ ينتهي بسؤال عن موضوع آخر جوابٌ لذلك السؤال لا موافقة على المخطط. */
    const __archStrongRe = /(?:^|[\s،,.:؛()«»"'\-])(?:ال|لل|بال|وال|و)?(?:فيلا|فله|فلة|منزل|بيت|بيوت|شقة|شقه|عمارة|ملحق|استراحة|مخطط|مخططات|واجهة(?!\s*(?:المستخدم|مستخدم|برمجي))|واجهات|توزيع\s*داخلي|دور\s?أرضي|الشكل\s*الخارجي|م²|متر\s*مربع)(?:ي|ك|نا|كم|ها|ه)?(?=$|[\s،,.:؛()«»"'\-!؟?])|\b(?:floor\s?plan|facade|exterior|villa)\b/i;
    const __lastAskedOffTopic = (m) => {
      const c = String((m && m.content) || '').trim();
      const q = Math.max(c.lastIndexOf('؟'), c.lastIndexOf('?'));
      if(q < 0 || q < c.length - 200) return false;
      const st = Math.max(c.lastIndexOf('\n', q - 1), c.lastIndexOf('.', q - 1), c.lastIndexOf('!', q - 1), c.lastIndexOf('؟', q - 1), c.lastIndexOf('?', q - 1)) + 1;
      const sent = c.slice(st, q);
      return !__archStrongRe.test(sent) && !/(?:أبدأ|ابدأ|ابدا|نبدأ|أنفذ|انفذ|أرسم|ارسم|أسوي|اسوي|نكمل|أكمل|اكمل|أصمم|اصمم|نصمم|أكمّل|start|proceed|begin|go\s*ahead|draw)/i.test(sent);
    };
    let __lastAsst = null;
    try{ __lastAsst = [...cur.messages].reverse().find(m => m && m.role === 'assistant' && typeof m.content === 'string') || null; }catch(e){ __swallow(e, 'arch:last-asst'); }
    let __archCtxText = cur.lastArchText || '';
    if(!__archCtxText){
      try{
        const __la = __lastAsst;
        if(__la && __la.content.length > 250 && __archStrongRe.test(__la.content) && !/```/.test(__la.content) && !/(function|class |const |import |namespace|#include|برمج|كود|code|script|API|SDK|C#|C\+\+|Python|Java(?:Script)?)/i.test(__la.content)){
          /* نصّ وصفي بلا ماركداون: الجداول والعناوين كانت تُرسم حرفيًا داخل صورة الواجهة */
          __archCtxText = __la.content.replace(/[#*|_`>]+|-{3,}/g, ' ').replace(/\s+/g, ' ').slice(0, 1500);
        }
      }catch(e){ __swallow(e, "misc:app-09-attach#18"); }
    }
    // ✅ v373: السياق المعماري صالح فقط إذا كان آخر رد مساعد بنفس الموضوع —
    // «نعم» بعد رد عن فنادق/مواضيع ثانية ممنوع يرجّع تصميم فيلا قديم من lastArchText.
    if(__archCtxText){
      try{
        const __laChk = __lastAsst;
        if(!__laChk || !__archStrongRe.test(__laChk.content) || /(function|class |const |import |namespace|#include|برمج|كود|code|script|API|SDK|C#|C\+\+|Python|Java(?:Script)?)/i.test(__laChk.content)){
          __archCtxText = '';
          cur.lastArchText = '';
        }
      }catch(e){ __swallow(e, "misc:app-09-attach#19"); }
    }
    const __archAffirm = !!(__archCtxText && text && __archAffirmRe.test(text) && !__lastAskedOffTopic(__lastAsst));
    const __archFollowUp = !!(__archCtxText && text && !__srcImg && !__followUp &&
       !__codeWordRe.test(text) && !__designDocRe.test(text) && !__archExcludeRe.test(text) &&
       (__archAffirm || (text.length < 120 && __archFollowRe.test(text))));
    // v-arch-doclen (لقطة المالك: نصّ ديني/سردي طويل رسم مخطط فيلا): «بناء
    // السفينة» يطابق فعل البناء و«البيت الحرام» يطابق كلمة البيت، وregex العربي
    // بلا حدود كلمات فتلتقط الكلمتين داخل السرد. طلب التصميم الحقيقي أمرٌ قصير
    // («صمّم فيلا دورين ٤ غرف»)، لا وثيقة ملصوقة. حدّ ٥٠٠ حرف يمنع الوثيقة من
    // إطلاق المخطط، ويُبقي كلّ طلبات التصميم الفعليّة تعمل (المتابعة لها حدّها).
    const __archReqOk = text.length < 500 && __archVerbRe.test(text) && __archHomeRe.test(text) && !__archExcludeRe.test(text);
    if(text && !__srcImg && !__blockAutoImage && __mediaLane !== 'none' /* v-media-gate */ && !__followUp && !__codeWordRe.test(text) && !__designDocRe.test(text) &&
       (__archReqOk || __archFollowUp)){
      const __archText = __archFollowUp ? (__archAffirm ? __archCtxText : (__archCtxText + ' — والمطلوب الآن تحديدًا: ' + text)) : text;
      cur.lastArchText = __archFollowUp ? __archCtxText : text;
      let __archErr = ''; const __archGen = async (label, prompt) => { /* v-img-fail-say: آخر رمز فشل لسطر ما بعد الصورتين */
        __showImgLoading(thinkingDiv, label, label); // v-img-box: المربّع بدل سطر «⚙️»
        let __d = {}; let __k = false;
        try{
          for(let __t3 = 0; __t3 < 3 && !__k; __t3++){
            // ✅ v301: مهلة متزايدة بين المحاولات — أخطاء Gemini المؤقتة (429/500)
            // كانت تفشّل صورة الواجهة بصمت عند محاولتين متتاليتين بدون انتظار.
            if(__t3) await new Promise(r => setTimeout(r, 1500 * __t3));
            const __r = await fetch('/api/maha-image', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              signal: __runCtl.signal,
              body: JSON.stringify({ prompt: prompt.slice(0, 1800), token: authGet('aiapp_auth_token'), guestId: window.getGuestId() }),
            });
            __d = await __r.json().catch(() => ({}));
            __k = __r.ok && !!__d.imageBase64; if(!__k) __archErr = (__d && __d.error) || __r.status;
            if(!__k && (__r.status === 402 || (__r.status === 422 && __d.retryable === false) || __d.billed === true || __d.error === 'unavailable')) break; // v-unchanged-cap: ردّ نهائيّ — لا خصم ثانٍ وثالث بلا صورة
          }
        }catch(e){ if(e && e.name === 'AbortError') throw e; }
        return __k ? __d : null;
      };
      try{
        let __floorsCount = 0;
        const __fm = __archText.match(/(\d{1,4}|واحد|وحده|وحدة|اثنين|ثنتين|ثلاث(?:ة)?|أربع(?:ة)?|اربع(?:ة)?)\s*(?:طوابق|طابق|أدوار|ادوار|دور|floors?|stor(?:y|ies))/i) || __archText.match(/(?:طابق|دور)\s*(واحد|1|١)/); /* v-quad-fix: \d{1,4} بدل \d+ — كانت O(n²) على تتابع أرقام طويل */
        if(__fm){ const __w = __fm[1]; __floorsCount = /^\d+$/.test(__w) ? parseInt(__w) : ({'واحد':1,'وحده':1,'وحدة':1,'١':1,'1':1,'اثنين':2,'ثنتين':2,'ثلاث':3,'ثلاثة':3,'أربع':4,'أربعة':4,'اربع':4,'اربعة':4}[__w] || 0); }
        if(!__floorsCount && /أرضي|ارضي/.test(__archText)) __floorsCount = 1;
        const __floorRule = __floorsCount ? (' STRICT REQUIREMENT: the building must have EXACTLY ' + __floorsCount + ' floor(s)' + (__floorsCount === 1 ? ' — single-story ground-level building only, absolutely no upper floor, no first floor windows above, flat single-level roofline' : '') + '. Do not add extra floors.') : '';
        // ✅ v304: مطابقة حرفية — موقع المسبح + عدد مواقف السيارات في صورة الواجهة.
        let __poolRule = '';
        if(/مسبح|حوض\s*سباح|swimming\s?pool|\bpool\b/i.test(__archText)){
          __poolRule = /داخلي|وسط|حوش|فناء|courtyard|central|inner/i.test(__archText)
            ? ' STRICT: the swimming pool is located in an INNER COURTYARD at the CENTER of the building, surrounded by the house wings — it must NOT appear in front of the villa; show it glimpsed through the central courtyard.'
            : ' STRICT: include the swimming pool exactly where the request places it — do not relocate it.';
        }
        let __garageRule = '';
        const __gm = __archText.match(/(?:كراج|جراج|مواقف|موقف|garage|carport|parking)[^\d٠-٩]{0,15}(\d+|١|٢|٣|٤|واحد|وحدة|اثنتين|اثنين|سيارتين|ثلاث(?:ة)?|أربع(?:ة)?|اربع(?:ة)?)|(\d+|سيارتين|ثلاث|أربع|اربع)\s*سيار(?:ات|ة)/i);
        if(__gm){
          const __gw = __gm[1] || __gm[2];
          const __gn = /^\d+$/.test(__gw) ? parseInt(__gw) : ({'١':1,'٢':2,'٣':3,'٤':4,'واحد':1,'وحدة':1,'اثنين':2,'اثنتين':2,'سيارتين':2,'ثلاث':3,'ثلاثة':3,'أربع':4,'أربعة':4,'اربع':4,'اربعة':4}[__gw] || 0);
          if(__gn) __garageRule = ' STRICT: the garage/carport must fit EXACTLY ' + __gn + ' car(s) — show ' + __gn + ' parking bay(s), not more, not fewer.';
        }
        const __planImg = await __archGen(
          lang === 'ar' ? '📐 جاري رسم المخطط 2D…' : '📐 Drawing 2D floor plan…',
          'Professional 2D architectural floor plan, top-down view, CAD blueprint style, for this request: "' + __archText + '". Clean technical drawing, every room labeled in Arabic with its area in square meters, dimensions in meters on all walls, furniture layout drawn inside rooms, thin black lines with soft pastel colored room fills, white background, no 3D, no photo. STRICTLY FORBIDDEN: any company names, brand names, phone numbers, account numbers, placeholder text, or watermarks anywhere in the image — the only text allowed is Arabic room labels, areas, and wall dimensions.');
        if(__planImg){
          const __pm = __planImg.mimeType || 'image/png';
          cur.messages.push({ role: 'assistant', content: (lang === 'ar' ? '📐 المخطط 2D بالمقاسات:' : '📐 2D floor plan with dimensions:'), attachments: [{ name: 'plan-2d.png', isImage: true, mime: __pm, dataUrl: 'data:' + __pm + ';base64,' + __planImg.imageBase64 }] });
          renderAll(); saveState();
        }
        const __extImg = (__archFollowUp && !__archAffirm && !/واجهة|الواجهة|خارجي|الشكل|facade|exterior/i.test(text)) ? null : await __archGen(
          lang === 'ar' ? '🏠 جاري توليد الواجهة الخارجية…' : '🏠 Generating exterior facade…',
          'Photorealistic exterior architectural photograph of the finished building.' + __floorRule + __poolRule + __garageRule + ' Request (a written description only — never print, write or render any of its words, headings, tables or numbers as text inside the photo; the photo must contain no text at all): "' + __archText + '". STRICT CONSISTENCY REQUIREMENT: this exterior photo must depict the exact same building described in the request and its 2D floor plan — same number of floors, same entrances (including a separate majlis/guest entrance if mentioned), same garage/carport, swimming pool and outdoor kitchen only if mentioned, same facade materials and window sizes as specified. Do NOT invent floors, wings, or elements not in the request. Modern UAE/Gulf villa facade, sand-tone and stone finishes with dark window frames, covered entrance, landscaped front yard, clear daytime sky, ultra realistic professional real-estate photo, no text, no watermark.');
        if(__extImg){
          const __em = __extImg.mimeType || 'image/png';
          cur.messages.push({ role: 'assistant', content: (lang === 'ar' ? '🏠 الشكل الخارجي:' : '🏠 Exterior view:'), attachments: [{ name: 'exterior.png', isImage: true, mime: __em, dataUrl: 'data:' + __em + ';base64,' + __extImg.imageBase64 }] });
          cur.lastEditedImage = { b64: __extImg.imageBase64, mime: __em };
          renderAll(); saveState();
        }
        __archImagesDone = !!(__planImg || __extImg); if(!__archImagesDone){ cur.messages.push({ role: 'assistant', content: omranImgFailLine(__archErr) }); renderAll(); saveState(); } /* v-img-fail-say: الفشل يُقال قبل أن يكمل المسار للمحادثة */
      }catch(e){
        if(e && e.name === 'AbortError'){ renderAll(); saveState(); return; }
      }
      if(__archImagesDone){
        // ✅ v301: المسار المعماري نفّذ الطلب فعلًا (مخطط + واجهة) — تُلغى بوابة
        // البناء والطلب المعلّق نهائيًا حتى لا يسأل مزود ثانٍ «تبيني أبدأ البناء؟».
        __gateNoBuild = false;
        try{ window.__pendingBuildPrompt = null; localStorage.removeItem('aiapp_pending_build'); }catch(e){ __swallow(e, "misc:app-09-attach#20"); }
        chatPhase('✍️', lang === 'ar' ? 'جاري كتابة المواصفات…' : 'Writing the specifications…', thinkingDiv);
      }
      // لا return هنا — يكمل للمزود عشان يكتب المواصفات النصية تحت الصور.
    }
    // 🏛️ v225: طلب نصي بنية صورة بدون أي صورة مرفقة (تصور معماري/منظور/ارسم...)
    // → توليد صورة فعلي بـ Gemini بدل رد نظري أو وعود فارغة من المزود.
    /* v-img-one-road (المالك ٢٣ سبتمبر «وحّد طرق بناء الصور في طريق واحد»): مسبار ٣٠ طلبًا — «ولّد صورة»، «تخيّل مدينة»، «لوحة
       زيتيّة»، «خلفية جوال»، «generate an image of» كانت تذهب لأداة المحادثة (بلا مربّع ولا تقرير ولا حلقة تعديل)، و«أبي صورة
       قطة» لبحث صور الإنترنت. كلّ طلب صورة جديدة يمرّ الآن بالبانِي نفسه: مربّع · تقرير · متابعة وتراجع. */
    const __unifiedBuildRe = /(?:^|[\s،,])(?:ولّد|ولد|اصنع|أنشئ|انشئ|سوّ?ي|سو|اعمل|أعمل|صمّ?م|ارسمي|ارسم(?!ي)|أرسم(?!ي)|generate|create|make|draw|render)\s*(?:لي\s*)?(?:صور[ةه]|صوره|رسم[ةه]|لوح[ةه]|خلفي[ةه]|خريط[ةه](?!\s*(?:ذهني|مفاهيم|طريق|الطريق|طرق|موقع|الموقع|جوجل|قوقل))|خرائط(?!\s*(?:ذهني|مفاهيم|جوجل|قوقل))|an?\s+map|map|an?\s+image|an?\s+picture|an?\s+illustration|image|picture|illustration|wallpaper)(?=$|[\s،,.!])|(?:^|[\s،,])(?:أبي|ابي|ابغى|أبغى|أبغي|ابغي|اريد|أريد|عطني|أعطني|اعطني|هات|بدي|ودي)\s*(?:لي\s*)?خريط[ةه](?=[^]*?(?:قديم|عتيق|تاريخي|أثري|اثري|مرسوم|ملوّن|ملون|بالألوان|بالالوان|كتاب[ةه]|بالرسم|رسم[ةه]|صور[ةه]))|(?:^|[\s،,])(?:ممكن|تقدر|تقدرين|تكفى|تكفين|لو\s*سمحت|من\s*فضلك|يا\s*ليت|ياليت|يا\s*ريت|ياريت)\s+(?:ترسم|ترسمي|تصمم|تصمّم|تسوي|تسوّي|تعمل|تعملي|تولد|تولّد)\s*(?:لي\s*)?(?:صور[ةه]|صوره|رسم[ةه])(?=$|[\s،,.!])|(?:^|[\s،,])(?:صوّ?رني|صوّر\s*لي)|(?:^|[\s،,])(?:أبي|ابي|ابغى|أبغى|أبغي|ابغي|اريد|أريد|عطني|أعطني|اعطني|هات|بدي|ودي)\s*(?:لي\s*)?(?:صور[ةه]|صوره|رسم[ةه])(?=$|[\s،,.!])|(?:^|[\s،,])(?:لوح[ةه]\s*(?:زيتي[ةه]|مائي[ةه]|فني[ةه])|خلفي[ةه]\s*(?:جو[ّا]?ل|للجوال|شاش[ةه]|للشاش[ةه]|موبايل|ايفون|آيفون)|منظر\s*طبيعي|wallpaper)|(?:^|[\s،,])تخيّ?ل\s+(?!لو|إن|ان|انك|إنك|معي|معاي|أن|اني|إني)\S|\b(?:an?|the)\s+(?:image|picture|illustration)\s+of\b/i;
    const __txtOnlyImgRe = /^\s*صور[هة]\s+\S|(تصور|منظور|بورتريه|ارسمي|ارسم(?!ي)|أرسم(?!ي)|رسمة|معماري|معمارية|واجهات\s|تصميم\s*(?:لي\s*)?صوره?|صمم\s*(?:لي\s*)?صوره?|توليد\s*صوره?|(?:انشئ|أنشئ|انشاء|إنشاء|اصنع)\s*(?:لي\s*)?صوره?|صوره?\s*(?:من|عن)\s*الخيال|خيال\s*علمي|render|perspective|elevation|concept\s?art|\bdraw\b|\bpainting\b)/i;
    /* v-route-design (تدقيق التوجيه ١٠ أكتوبر): «صمّم لي بوستر لليوم الوطني»، «صمّم لي بطاقة تهنئة»، «سوّ لي لوجو لمقهى»،
       «Make me a logo» كانت تُسأل «تبيني أبدأ البناء الحين؟» على المسار القديم بلا أدوات، و«نعم» بعدها تبني صفحة HTML للبوستر.
       فعل تصميم صريح + اسم تصميم مفعولًا به = البانِي المباشر نفسه (v-img-one-road: مربّع · تقرير · متابعة وتراجع)؛
       فعل الرغبة («أبي بوستر/انفوجرافيك») فقط إن قال المصنّف image. «اكتب لي دعوة/شهادة» كتابة لا تصميم (ليس «اكتب» هنا)،
       و«شهادة خبرة/راتب» و«دعوة لاجتماع» وثائق لا تصاميم. */
    const __rtDesignMakeRe = /(?:^|[\s،,.!؟?])(?:(?:ممكن|تقدر|تقدرين|تكفى|تكفين|لو\s*سمحت|من\s*فضلك|يا\s*ليت|ياليت|يا\s*ريت|ياريت)\s+(?:تصمم|تصمّم|تصممي|ترسم|ترسمي|تسوي|تسوّي|تعمل|تعملي)|صمم|صمّم|صممي|صمملي|سوّ|سو|سوي|سوّي|سولي|سوّلي|سويلي|اعمل|أعمل|اعملي|اصنع|أصنع|انشئ|أنشئ|ارسم|أرسم|ارسمي|ارسملي|ولّد|ولد|جهز|جهّز|design|make|create|draw|generate)\s+(?:(?:لي|لنا|me|us)\s+)?(?:(?:a|an|the|new|nice|simple|modern)\s+)?(?:تصميم\s+)?(?:ال)?(?:بوستر|ملصق|ستيكر|استيكر|فلاير|بنر|بانر|غلاف|شعار|لوجو|لوقو|لوغو|بطاق[ةه]|كرت|دعو[ةه](?!\s*(?:لل?اجتماع|اجتماع))|شهاد[ةه](?!\s*(?:خبر|راتب|لمن))|تهنئ[ةه]|انفوجرافيك|إنفوجرافيك|انفوغرافيك|poster|flyer|banner|cover|logo|card|invitation|certificate|infographic)(?=$|[\s،,.!؟?:])/i;
    const __rtDesignWantRe = /(?:^|[\s،,.!؟?])(?:أبي|ابي|أبغى|ابغى|أبغي|ابغي|ابغا|أريد|اريد|بغيت|ودي|ودّي|نبي|نبغى|بدي|حاب|حابب|عطني|أعطني|اعطني|هات|ابا|أبا|i\s+want|i\s+need|give\s+me)\s+(?:(?:لي|لنا)\s+)?(?:(?:a|an)\s+)?(?:تصميم\s+)?(?:ال)?(?:بوستر|ملصق|ستيكر|استيكر|فلاير|بنر|بانر|غلاف|شعار|لوجو|لوقو|لوغو|بطاق[ةه]|كرت|دعو[ةه](?!\s*(?:لل?اجتماع|اجتماع))|شهاد[ةه](?!\s*(?:خبر|راتب|لمن))|تهنئ[ةه]|انفوجرافيك|إنفوجرافيك|انفوغرافيك|poster|flyer|banner|cover|logo|card|invitation|certificate|infographic)(?=$|[\s،,.!؟?:])/i;
    const __rtDesignImg = !!(text && !__nanoQ.test(text) && (__rtDesignMakeRe.test(text) || (__mediaLane === 'image' && __rtDesignWantRe.test(text))));
    if(text && !__blockAutoImage && __mediaLane !== 'none' && __mediaLane !== 'video' /* v-media-gate */ && (!__srcImg || __freshGenWins) && !__followUp && !__archImagesDone && !__codeWordRe.test(text) && (!__designDocRe.test(text) || __explicitImageTextRequest || __rtDesignImg) &&
       (__rtDesignImg /* v-route-design */ || __explicitImageTextRequest || omranLaneImgAsk(text, __mediaLane) /* rel-1 · rel-5 */ || __txtOnlyImgRe.test(text) || (__imgGenIntentRe.test(text) && /صور|رسمة|منظر|تصور|image|picture|visual/i.test(text)) || (__unifiedBuildRe.test(text) && !__nanoQ.test(text)))){
      const __r = await __sendRouteImageGen({ __isVagueMediaRequest, __runCtl, __showImgLoading, cur, renderAll, text, thinkingDiv });
      if(__r !== __SEND_FALLTHRU) return __r;
    }
    // 🧠 v574: صورة محفوظة في المحادثة تبقى قابلة للمتابعة حتى لو مرّت رسائل بينها،
    // فلا يُطلب من المستخدم إرسال صورته مرّة ثانية بعد كل تعديلين.
    if(!(cur.lastEditedImage && cur.lastEditedImage.b64)) cur.lastMsgWasImageEdit = false;
    // v464 — حقن ذكي: قواعد البناء الثقيلة تُرسل فقط عند طلب بناء/تصميم فعلي.
    // الأسئلة العادية تحصل على system prompt خفيف = ردود أفضل + ما يشفّر.
    const __bldRe = /(ابني|ابن\s|بناء|نبني|اعمل|أعمل|سوي|سوّي|(?:^|[\s،,])سوّ?(?=$|[\s،,])|صمم|صمّم|انشئ|أنشئ|انشاء|إنشاء|اصنع|عدل|عدّل|طور|طوّر|اضف|أضف|كمل|أكمل|build|create|make|design|develop|fix|add|update|improve)/i; // v-arabic-wordb: «سو\b» كانت لا تطابق أبدًا
    const __appWd = /(تطبيق|موقع|لعبة|برنامج|بوت|صفحة|أداة|app|website|game|bot|page|tool|clone)/i;
    const __dsnRe = /(إعلان|بوستر|شهادة|بطاقة|دعوة|لوجو|شعار|بنر|غلاف|منشور|poster|flyer|certificate|card|invitation|logo|banner|cover)/i;
    /* v-pasted-no-design (شكوى المالك «مافي أي رد» على لصق قصّة نوح): كلمة
       «دعوة» داخل القصّة كانت تُطابق __dsnRe فيُفعَّل مسار البناء/الملصق
       (DESIGN_POSTER_RULE)، فيردّ النموذج بكتلة كود ```html (ملصق) بدل نصّ —
       والعميل يوجّه الكود للمعاينة لا لفقاعة المحادثة، فيبدو «ما فيه ردّ».
       النصّ الملصوق الطويل تحليلٌ لا طلب تصميم: نُعرّف __pastedDoc هنا (نُقل من
       الأسفل) ونستثنيه من البناء والتصميم كي يمرّ للبروم الخفيف ويردّ نصًّا. */
    const __pastedDoc = !!(text && !(imageAttachments.length && !__textAtPush) /* v-img-wire: طلب تحليل الصورة المولَّد ليس نصًّا ملصوقًا */ && !__strongBuildRe.test(text) && (text.length > 400 || text.split('\n').length >= 6 || /\b(issue|suggestion|rejected|review|error|exception|traceback|report|dear|regards)\b/i.test(text)));
    const __designAskRe = /(صمم|صمّم|صممي|اصنع|ابغى|ابي|أبي|أبغى|سو|سوّ?ي|اعمل|أعمل|عطني|أعطني|هات|ارسم|صم?ّ?ملي|بوستر|تصميم|design|make|create)\s*(?:لي\s*)?(?:[^\n]{0,20})?(إعلان|بوستر|شهادة|بطاقة|دعوة|لوجو|شعار|بنر|غلاف|منشور|poster|flyer|certificate|card|invitation|logo|banner|cover)/i;
    // النصّ الملصوق لا يُفعّل البناء إطلاقًا؛ وكلمات التصميم لا تُفعّله إلا بطلبٍ
    // صريح («صمّم بطاقة»)، لا مجرّد ورود «دعوة/بطاقة» داخل جملة سرديّة.
    const __needsBuild = !__pastedDoc && !__fileAnalyze && ((__bldRe.test(text) && __appWd.test(text)) || (__dsnRe.test(text) && __designAskRe.test(text)) || !!cur.code || !!window.__buildOfferApproved);
    // v469: Q&A = بروم خفيف مثل ChatGPT؛ البناء = تعليمات كاملة.
    let __sys;
    if(__needsBuild){
      __sys = t('systemPrompt') + APP_IDENTITY_NOTE + CONVERSATION_QUALITY_RULE + TOPIC_FOLLOW_RULE + BUILD_COMPLETENESS_RULE + NO_FAKE_EDIT_RULE + CHAT_STYLE_RULE + APP_CAPABILITY_RULE;
      if(__dsnRe.test(text) && __designAskRe.test(text)) __sys += DESIGN_POSTER_RULE;
    } else {
      __sys = 'أنت مساعد ذكي في تطبيق om ai من فريق om ai.' + CONVERSATION_QUALITY_RULE +
        '\n[قواعد سياق المحادثة]:\n' +
        '- التأكيد القصير بعد سؤال منك (نعم/تمام/يلا/أوكي) موافقة؛ أكمل فورًا.\n' +
        '- لا تنادِ المستخدم باسم إلا إذا كان محفوظًا في ذاكرته أو ذكره في هذه المحادثة.\n' +
        '- الرسالة القصيرة قد تكون متابعة للموضوع السابق؛ افهمها من السياق بدل معاملتها كموضوع عشوائي.\n' +
        '- السؤال العادي أو النقاش يُجاب عنه نصيًّا بلا كود ما لم يطلب المستخدم البناء صراحة.\n' +
        '- التطبيق يوفّر توليد الصور والفيديو وPDF؛ استخدم القدرة المناسبة بدل ادعاء العجز.\n' +
        '- التحية الخالصة لها رد قصير مستقل. أمّا سؤال المجاملة أو المتابعة مثل «كيف الحال؟» فأجب عنه كحديث مستمر بلا إعادة تحية أو عرض خدمة.';
    }
    /* v-reply-lang2 (تدقيق المالك ٢٩ أغسطس: «على حسب السؤال — كل واحد ولغته»):
       الأساس لغة رسالة المستخدم نفسها، أيًّا كانت لغة الواجهة. لغة الواجهة
       احتياط فقط حين لا تُعرف لغة الرسالة (أرقام، إيموجي، كلمة غامضة).
       القواعد الملحقة العربية كانت تجرّ النموذج للعربي — هذه توقفه. */
    const __LANG_NAMES = { ar:'Arabic', en:'English', zh:'Chinese', hi:'Hindi', es:'Spanish', fr:'French', bn:'Bengali', ru:'Russian', ur:'Urdu', id:'Indonesian', fil:'Filipino', tr:'Turkish', ne:'Nepali', ml:'Malayalam' };
    const __uiLangName = __LANG_NAMES[(typeof lang !== 'undefined' && lang) ? lang : 'ar'] || 'Arabic';
    __sys += '\nREPLY LANGUAGE RULE (mandatory, highest priority): ALWAYS write your ENTIRE reply in the SAME language the user\'s latest message is written in — whoever writes in Malayalam gets Malayalam, whoever writes in French gets French, and so on, regardless of the app UI language. The fact that the instructions above are written in Arabic or English does NOT mean you should reply in them. Only when the message\'s language cannot be determined (numbers, emoji, a name, an ambiguous short word), fall back to the app UI language, which is ' + __uiLangName + '. Never default to Arabic unless the user wrote in Arabic or that fallback applies.';
    // الدور الاجتماعي القصير يُعزل عن الذاكرة والمواضيع السابقة، لكن سؤال الحال
    // يبقى استمرارًا للمحادثة لا تحية جديدة.
    const __quietSocialTurn = isPureGreeting(text) || isCasualCheckIn(text);
    /* v-style-rebirth: التوجيه القديم كان يفرض «كلمة إلى ثلاث بلا سؤال» فخرجت
       التحية جافة حتى من النموذج — المالك رفضها. الآن بروح المجلس. */
    if(isPureGreeting(text)){
      __sys = 'المستخدم أرسل تحية لفظية خالصة. رحّب به ترحيبًا حارًّا راقيًا بروح المجلس فيه حضور وشخصية — جملة أو جملتان بلا صيغة محفوظة — واسأله سؤالًا واحدًا طبيعيًّا عن حاله أو يومه. ممنوع «كيف أقدر أساعدك؟» الرسمية وعرض الخدمات، وممنوع فتح مواضيع قديمة أو استخدام الذاكرة.';
    } else if(isCasualCheckIn(text)){
      __sys = 'هذا سؤال حال ضمن محادثة مستمرة، وليس تحية جديدة. أجب عن حالك بدفء وحضور — جملتان أو ثلاث فيها روح — واسأله عن حاله أو يومه بسؤال واحد طبيعي. لا تبدأ بتحية جديدة، ولا تعرض المساعدة، ولا تذكر أي مشروع أو اهتمام أو موضوع سابق، ولا تلتزم صيغة محفوظة.';
    }
    /* v-clean-slate: __sys (كتاب قواعد العميل الثابت) يُوسم static — مسار العقل
       الواحد يرشّحه (هوية النظام هناك من الخادم القصير)، والمسار الاحتياطي
       القديم يبقى عليه. التوجيهات السياقية لكل دور (تحية، بناء، صورة) تمر. */
    /* v-static-leak (لقطة المالك: Groq 400 «property '__static' is unsupported»): الخاصيّة
       كانت تُرسل مع الرسالة إلى المزوّدات الصارمة على المسار الاحتياطيّ. الترشيح صار بالهويّة. */
    const __staticSys = {role: 'system', content: __sys};
    const apiMessages = [__staticSys];
    /* v-topic-switch (شكوى المالك: يغيّر الموضوع فيجيه جواب الأول والثاني معًا):
       TOPIC_FOLLOW_RULE كان داخل النظام الثابت الذي يُرشَّح عن مسار الأدوات —
       نسخة قصيرة غير ثابتة تصل المسارين، وتأتي أخيرة فتغلب. */
    /* v-pasted-analyze (لقطة المالك: لصق تقرير رفض هواوي فبنى النموذج تطبيقًا
       بدل تحليله — رأى «Submit an app with … features» فاعتبره طلب بناء):
       نص طويل ملصوق (تقرير/رسالة/سجل/خطأ) بلا أمر بناء صريح = تحليل وشرح
       وخطوات، لا بناء ولا كود. (عُرّف __pastedDoc أعلى — v-pasted-no-design) */
    if(__pastedDoc && !(__ownerProvTurn && cur.code) /* v-owner-solo-all: سجلّ ملصوق على مشروع المالك المفتوح يُصلَح برقعة — لا «بلا كود» */) apiMessages.push({role: 'system', content: 'رسالة المستخدم الأخيرة نصٌّ ملصوق (تقرير أو رسالة أو سجل أخطاء) وليست طلب بناء. حلّله: ماذا يعني، ما السبب، وما الخطوات العملية المطلوبة من المستخدم بالترتيب — بلغة المستخدم. ممنوع منعًا باتًا بناء تطبيق أو صفحة أو أي كتلة كود ردًّا عليه، حتى لو ورد فيه «app» أو «feature» أو «submit» — إلا إذا كتب المستخدم بنفسه أمر بناء صريحًا.'});
    /* v-topic-memory: الصياغة القديمة «أجب عن الأخيرة وحدها… التاريخ خلفيّة فقط» علّمت النموذج النسيان. */
    if(!__quietSocialTurn) apiMessages.push({role: 'system', content: 'قاعدة الموضوع (أولوية قصوى): رسالة المستخدم الأخيرة تحدّد الموضوع الحاليّ. إن كانت موضوعًا جديدًا فأجب عنه وحده ولا تكمل السابق ولا تخلطه به من تلقاء نفسك. وإن عادت إلى موضوع سابق في هذه المحادثة فأنت تذكره كاملًا بتفاصيله وتبني عليه — لا تقل إنّك لا تعرفه ولا تطلب إعادته. تاريخ المحادثة كلّه ذاكرتك الحاضرة، لا قائمة مهام تُعاد.', __topicRule: true});
    const __siteGuideTurn = !__quietSocialTurn && !!text && OMRAN_SITE_GUIDE_RE.test(text) && !(__ownerProvTurn && (__ownerAppPlace || cur.code)); // v-site-guide3 · v-owner-solo-all: طلب المالك على تطبيقه ليس دليل موقع خارجيّ
    if(__siteGuideTurn) apiMessages.push({role: 'system', content: OMRAN_SITE_GUIDE_NOTE});
    // 🤝 v345: المستخدم وافق على عرض بناء قدّمه المزود في رده السابق — يبنيه الآن كاملًا.
    if(window.__buildOfferApproved){
      apiMessages.push({role: 'system', content: 'BUILD-OFFER APPROVAL (highest priority): In your PREVIOUS assistant message you offered to build a specific tool/app for the user and asked permission to start. The user has just approved. Build EXACTLY the tool/app you offered in that previous message NOW — completely, as ONE working single-file ```html app in this reply. Do NOT re-explain, do NOT repeat your earlier advice, do NOT ask again, and NEVER return to any earlier request that was rejected. Just build the offered tool fully.' + (omranEditBigOpen(cur) ? OMRAN_EDIT_APPROVE_NOTE : '')});
      window.__buildOfferApproved = false;
    }
    // 🏗️ v260: الصور المعمارية انعرضت فوق — المزود يكتب المواصفات فقط.
    if(__archImagesDone){
      apiMessages.push({role: 'system', content: 'IMPORTANT CONTEXT FOR THIS TURN ONLY: a 2D architectural floor plan image AND a photorealistic exterior facade image were ALREADY generated and shown to the user above for their request. Do NOT say you cannot draw, do NOT tell the user to rephrase, do NOT promise images. Your job now: write ONLY the full written specifications in Arabic for this design — التوزيع الداخلي بالمساحات بالمتر المربع لكل غرفة، المواصفات الداخلية (أرضيات، أسقف، إضاءة، تكييف، نوافذ)، المواصفات الخارجية (واجهة، مواد، سور، مواقف)، وتوصية واحدة حاسمة في النهاية. Start directly with the specifications.'});
    }
    // 👁️ صورة مرفقة مع السؤال → أمر صريح بتحليلها بالتفصيل وعدم الرد الفارغ
    if(imageAttachments.length){
      apiMessages.push({role: 'system', content: 'The user has ATTACHED an image with this message. You MUST look at the attached image carefully and answer based on its actual visual content in detail (identify objects, brands, models, text, measurements — whatever is relevant to the question). Never say you cannot see images, never give a generic answer that ignores the image, and never reply with empty or evasive text.'});
    }
    /* 📰 v-news-intent (شكوى المالك: «اخبار العالمي» فُهمت نادي النصر واختُرعت
       نتائج مباريات): طلب أخبار عام = أخبار دولية حقيقية من بحث حي — لا نادٍ
       رياضي إلا إذا سمّاه المستخدم بنفسه، ولا اختراع خبر بلا مصدر أبدًا. */
    if(text && /(اخبار|أخبار|الاخبار|الأخبار|\bnews\b)/i.test(text)
      && !/(النصر|الهلال|الاتحاد|الأهلي|الاهلي|ريال|برشلونة|دوري|مباراة|مباريات|كورة|كرة|لاعب|فريق|نادي|رياضة|رياضية|football|soccer|match|league|team|club|sport)/i.test(text)){
      apiMessages.push({role: 'system', content: 'طلب المستخدم أخبارًا عامة. «أخبار العالم/العالمية/العالمي/آخر الأخبار» تعني عناوين الأخبار الدولية العامة (سياسة، اقتصاد، أحداث كبرى) — وليست أخبار أي نادٍ رياضي: كلمة «العالمي» وحدها ليست نادي النصر. ابحث الآن بحثًا حيًّا عن أحدث العناوين وقدّم ٥-٧ عناوين موجزة بمصادرها. ممنوع منعًا باتًا اختراع أي خبر أو نتيجة مباراة أو تاريخ من ذاكرتك — إذا لم يتوفر لك بحث حي فقل ذلك بصراحة بجملة واحدة.'});
    }
    // v686: وضع الإعلان — فرض توليد HTML إعلان فوراً بدون نص
    if(cur.adMode === 'inside' || cur.adMode === 'outside'){
      const __r = await __sendRouteAdPoster({ apiMessages, cur });
      if(__r !== __SEND_FALLTHRU) return __r;
    }
    // 🧠 الذاكرة طويلة المدى لا تدخل التحية أو سؤال الحال؛ كلاهما لا يحتاج
    // مشاريع المستخدم واهتماماته، وكانت هي مصدر فتح المواضيع القديمة.
    const __memMsg = __quietSocialTurn ? null : memorySystemMsg();
    if(__memMsg) apiMessages.push(__memMsg);
    if(cur.code){
      apiMessages.push({role: 'assistant', content: '```' + (cur.codeType === 'python' ? 'python' : 'html') + '\n' + codeForApi(cur.code) + '\n```'});
    }
    // Only the last few turns are sent (plus the current full code above) so that
    // long-running projects (many edit rounds) don't blow past provider token
    // limits and silently fail with no result.
    // If the CURRENT message is just a plain question (not itself a build
    // request), strip out any earlier "build me an app/bot/site" user turns
    // from the history sent to the provider. Otherwise a model can see that
    // old, already-fulfilled build request sitting in the history and decide
    // to "helpfully" resume building it alongside the answer to the new,
    // unrelated question - producing a reply that mixes a real answer with
    // leftover app-building text the user never asked for this turn.
    const __historyBuildRe = /بوت|تطبيق|برنامج|موقع|صفحة|\bapp\b|\bwebsite\b|\bpage\b|\bbot\b/i;
    // ⚠️ البناء لا يبدأ إلا بأمر صريح (ابنِ/اعمل/سوّي...) + كلمة تطبيق/موقع/بوت.
    // مجرد ذكر "موقع" أو "تطبيق" في سؤال عادي (مثل "فكرة عن هذا الموقع") لا يشغّل البناء.
    const __buildCmdRe = /(ابني|ابن\s|بناء|نبني|اعمل|أعمل|سوي|سوّي|صمم|صمّم|انشئ|أنشئ|انشاء|إنشاء|اصنع|اضف|أضف|عدل|عدّل|طور|طوّر|حدث|حدّث|كمل|أكمل|اكمل|build|create|make|design|develop|add|update|improve|fix)/i;
    const __curIsBuildTask = __historyBuildRe.test(text) && __buildCmdRe.test(text);
    // Keep merged-answer messages (isMergeHeader) in history: they ARE the
    // assistant's reply in ask-all mode. Without them, old user questions
    // look unanswered, so providers "helpfully" re-answer them and mix topics.
    // ردود المزود المختار ✅ (فقاعة مزود واحد بدون رأس دمج في نفس الدفعة) يجب أن
    // تبقى في الذاكرة، وإلا تبدو أسئلة المستخدم القديمة بلا جواب فيعيد المزود
    // الرد عليها ويخلط المواضيع.
    let __historyMsgs = cur.messages.filter(m =>
      !m.providerLabel || m.isMergeHeader ||
      // 🧠 إصلاح الذاكرة (٧ أغسطس ٢٠٢٦): كان الشرط يشترط askAllReply — وهي false
      // لكل ردّ عاديّ منذ v463، فكانت كل ردود المساعد تسقط من السياق: المستخدم يسأل
      // والتطبيق لا يتذكّر أنه أجاب. الآن يبقى كل ردّ حقيقيّ، ويسقط فقط الفاشل
      // والجاري وردود دفعة «اسأل الكل» التي لها رأس دمج يمثّلها.
      (!m._failed && !m._loading &&
        !(m.batchId && cur.messages.some(x => x !== m && x.isMergeHeader && x.batchId === m.batchId)))
    );
    if(!__curIsBuildTask){
      // ✅ v323: آخر 5 رسائل تبقى كاملة في الذاكرة حتى لو فيها كلمات بناء —
      // حذفها كان يقطع سياق الموضوع الجاري (طلب تصميم ثم متابعة قصيرة).
      const __keepFrom = __historyMsgs.length - 5;
      // v654 — الحذف فقط لأوامر البناء الفعلية (كلمة بناء + أمر صريح): مجرد ذكر
      //    «موقع/تطبيق» في رسالة قديمة كان يمسحها من الذاكرة فينسى النموذج المحادثة.
      __historyMsgs = __historyMsgs.filter((m, __i) => { if(__i >= __keepFrom || m.role !== 'user') return true; const __t = (m.apiText !== undefined ? m.apiText : (m.content || '')); return !(__historyBuildRe.test(__t) && __buildCmdRe.test(__t)); });
    }
    /* v-topic-memory (شكوى المالك «أبدّل الموضوع وأرجع للي قبله فكأنّي ما سألته شي»): لا يُحذف
       شيء من التاريخ؛ الكاشف يصنّف الرسالة الحاليّة ويضيف تعليمة الدور فقط: موضوع جديد → لا
       تكمل السابق لكن احفظه؛ عودة لموضوع أقدم → استدعِ سؤاله وجوابه نصًّا ولا تقل إنّك لا تذكره.
       لا يمسّ التعديل على كود المشروع ولا موافقة البناء ولا تعديل رسالة سابقة ولا الدور الاجتماعيّ. */
    try{
      if(typeof window.omranTopicSwitch === 'function' && !__quietSocialTurn && !__routeFix && !__editIntent && !__editVerbHit /* rel-4 */ && !window.__buildOfferApproved && !__editedOriginal && __historyMsgs.length > 1){
        const __txt = (m) => String(__stripCodeForHistory(m.role === 'user' ? 'user' : 'assistant', (m.apiText !== undefined ? m.apiText : (m.content || ''))) || '');
        const __prevs = __historyMsgs.slice(0, -1);
        const __users = __prevs.map((m, i) => ({ m, i })).filter(x => x.m.role === 'user');
        const __pu = __users[__users.length - 1];
        const __pa = __pu ? __prevs.slice(__pu.i + 1).filter(m => m.role !== 'user').slice(-1)[0] : null;
        const __olderUsers = __users.slice(0, -1).reverse().slice(0, 40);
        const __d = window.omranTopicSwitch(text, __pu ? __txt(__pu.m) : '', __pa ? __txt(__pa) : '', __olderUsers.map(x => __txt(x.m)));
        if(__d.kind === 'new'){
          apiMessages.push({ role: 'system', content: 'ملاحظة هذا الدور: رسالة المستخدم الأخيرة موضوع جديد مختلف عمّا قبله. أجب عنه وحده كاملًا، ولا تكمل الموضوع السابق ولا تشير إليه من تلقاء نفسك. لكن تاريخ المحادثة كلّه يبقى في ذاكرتك: إن عاد المستخدم إلى أيّ موضوع سابق لاحقًا فأنت تذكره بتفاصيله.' });
          try{ if(typeof chatStatus !== 'undefined' && chatStatus){ const __s = chatStatus.step('🧭', omranAttachT('axAttachNewTopic', 'موضوع جديد', 'New topic')); __s.done(); } }catch(e){ __swallow(e, 'topic:status'); }
        } else if(__d.kind === 'back'){
          let __recall = '';
          const __hit = __d.backIndex >= 0 ? __olderUsers[__d.backIndex] : null;
          if(__hit){
            const __ans = __prevs.slice(__hit.i + 1).find(m => m.role !== 'user');
            __recall = '\nسؤاله السابق كان: «' + __txt(__hit.m).slice(0, 400) + '»' + (__ans ? '\nوجوابك عليه (مختصرًا): «' + __txt(__ans).slice(0, 1500) + '»' : '');
          }
          apiMessages.push({ role: 'system', content: 'ملاحظة هذا الدور: المستخدم يعود إلى موضوع سابق في هذه المحادثة نفسها. أنت تذكر ذلك الموضوع كاملًا مع ما قيل فيه؛ ابنِ على ما سبق مباشرةً، ولا تقل إنّك لا تذكره ولا تطلب منه إعادته، ولا تخلطه بالموضوع الذي جاء بينهما.' + __recall });
          try{ if(typeof chatStatus !== 'undefined' && chatStatus){ const __s = chatStatus.step('🔁', omranAttachT('axAttachBackTopic', 'عودة إلى موضوع سابق', 'Back to an earlier topic')); __s.done(); } }catch(e){ __swallow(e, 'topic:status'); }
        }
      }
    }catch(e){ __swallow(e, 'topic:notes'); }
    // 🔒 الصور تُرسل فقط مع الرسالة الحالية (الأخيرة) — صور الرسائل القديمة
    // لا تُعاد إرسالها أبدًا حتى لا يظل المزود يحلل صورة قديمة بدل السؤال الجديد.
    let __histOffset = 0; /* v-tokens-window: عدد رسائل المحادثة قبل أوّل دور يُرسل — الخادم يثبّت به بداية نافذة التاريخ فتُقرأ من الكاش */
    {
      /* v-owner-memory (المالك ٢٢ سبتمبر «المحادثة شبه ضعيفة»): للمالك المحادثة كاملة كالتطبيقات الأصليّة —
         ٢٠٠ دور حتّى ٤٠٠ ألف حرف، والردّ السابق بكوده ونصّه كاملًا ما لم يكن للمحادثة مشروع (كوده يُرسل منفصلًا). */
      const __ownerCtx = (typeof omranOwnerUi === 'function' && omranOwnerUi());
      const MAX_TURNS = __ownerCtx ? 200 : 24;        // عدد أدوار المحادثة المرسلة كاملة
      const MAX_CHARS = __ownerCtx ? 400000 : 90000;  // سقف حجم السياق الكلي
      const MAX_PER_MSG = __ownerCtx ? 60000 : 7000;  // سقف الرسالة الواحدة (بلا قص من المنتصف)

      // ① مرساة الموضوع: أوائل رسائل المحادثة تبقى كتعليمة نظام قصيرة
      //    حتى لا يضيع موضوع المحادثة الأصلي بعد عشرات الرسائل.
      if(__historyMsgs.length > MAX_TURNS){
        const __openers = __historyMsgs.slice(0, __historyMsgs.length - MAX_TURNS).filter(m => m.role === 'user').slice(0, 3);
        if(__openers.length){
          const __anchorTxt = __openers.map(m => {
            let s = String(__stripCodeForHistory('user', (m.apiText !== undefined ? m.apiText : m.content)) || '').replace(/\b\S{1,120}\.(jpg|jpeg|png|webp|gif)\b/gi, '(صورة)'); /* v-quad-fix: \S{1,120} بدل \S+ — كانت O(n²) على نصّ طويل بلا مسافات */
            return '- ' + (s.length > 300 ? s.slice(0, 300) + '…' : s);
          }).join('\n');
          apiMessages.push({role: 'system', content: '📌 موضوع هذه المحادثة الأصلي (للرجوع إليه عند الأسئلة المتصلة فقط):\n' + __anchorTxt + '\n⛔ لا تفتح موضوعًا قديمًا من نفسك إذا كان سؤال المستخدم الجديد غير متعلق به.'});
        }
      }

      // ② أدوار محادثة حقيقية بدل ضغط السجل في رسالة system واحدة.
      //    هذا هو الإصلاح الأساسي: النموذج يرى محادثة، لا تعليمات.
      let __turns = [];
      /* v-history-files: الرسالة المحفوظة تحمل نصّ المستخدم وحده، فالملفّ المرفق كان يصل
         في دوره فقط ثمّ يغيب — «وش في السطر كذا؟» بعده بلا ملفّ. الكامل من IndexedDB
         (textFullId) أو المرفق الصغير نفسه، والأحدث أولًا ضمن ميزانيّة تحفظ سقف السياق. */
      const __histFiles = new Map();
      if(!__quietSocialTurn || __ownerCtx){
        let __fileBudget = __ownerCtx ? 200000 : 40000;
        const __withFiles = __historyMsgs.slice(-MAX_TURNS).filter(m => m && m.role === 'user' && m !== __nextUserMessage
          && m.apiText === undefined && Array.isArray(m.attachments) && m.attachments.some(a => a && !a.isImage && !a.isVideo && typeof a.text === 'string'));
        for(let __k = __withFiles.length - 1; __k >= 0 && __fileBudget > 0; __k--){
          const m = __withFiles[__k];
          let __out = '';
          for(const a of m.attachments){
            if(!a || a.isImage || a.isVideo || typeof a.text !== 'string' || __fileBudget <= 0) continue;
            let __body = a.text;
            if(a.textFullId && typeof idbGet === 'function'){
              try{ const __full = await idbGet(a.textFullId); if(typeof __full === 'string' && __full.length > __body.length) __body = __full; }
              catch(e){ __swallow(e, 'history:file-full'); }
            }
            if(__body.length > __fileBudget) __body = __body.slice(0, __fileBudget) + '\n… [بقيّة الملفّ لم تُرسل في هذا الدور لطول المحادثة — الملفّ عند المستخدم كامل غير مقطوع]';
            __fileBudget -= __body.length;
            __out += '\n\n📄 ' + (a.name || 'file') + ':\n```\n' + __body + '\n```';
          }
          if(__out) __histFiles.set(m, __out);
        }
      }
      if(!__quietSocialTurn || __ownerCtx){ // v-owner-memory: للمالك «زين/ممتاز» وسط الشغل تحمل التاريخ
        __historyMsgs.slice(-MAX_TURNS).forEach(m => {
          if(!m || m._loading || m._failed) return;
          const role = (m.role === 'user') ? 'user' : 'assistant';
          const __src = (m.apiText !== undefined ? m.apiText : m.content);
          let txt = String(__stripCodeForHistory(role, (role === 'assistant' && !m.code && cur.code) ? String(__src || '').replace(/```[\s\S]*?```/g, '[مقتطف كود في الردّ — لم يُطبَّق على المشروع]') : __src, __ownerCtx ? (cur.code ? 'text' : 'all') : '') || '').trim(); // v-chat-edit
          if(!txt) return;
          txt = txt.replace(/\b\S+\.(jpg|jpeg|png|webp|gif)\b/gi, '(صورة سابقة)');
          if(txt.length > MAX_PER_MSG) txt = txt.slice(0, MAX_PER_MSG) + '…'; // قص من الآخر فقط
          if(__histFiles.has(m)) txt += __histFiles.get(m);
          const prev = __turns[__turns.length - 1];
          if(prev && prev.role === role) prev.content += '\n\n' + txt; // دمج بدل الرفض
          else __turns.push({role, content: txt});
        });
      }

      // ③ الرسالة الحالية دائمًا آخر دور
      const __lastM = __historyMsgs[__historyMsgs.length - 1];
      /* v-img-wire: apiText (نصّ الملفّات المرفقة + بادئة الوضع + ملاحظات الدور + طلب
         تحليل الصورة) كان يُحسب ولا يُرسل — كان يُرسل content الفقاعة («مرفقات») —
         فلا يصل للنموذج لا الملفّ ولا التعليمة. الآن يُرسل مع الدور الحاليّ، وما
         أُضيف إلى text بعد الدفع يُلحق به. */
      const __curApiText = (function(){
        try{
          var base = String(apiText || ''), now = String(text || ''), delta = '';
          if(now !== __textAtPush) delta = (now.indexOf(__textAtPush) === 0) ? now.slice(__textAtPush.length) : now;
          delta = delta.trim();
          var out = !delta ? base : (!base ? delta : (__textAtPush ? (base + '\n\n' + delta) : (delta + '\n\n' + base)));
          if(out.length > 200000) out = out.slice(0, 200000) + '\n… (قُصّ النصّ لطوله)';
          if(cur && cur.code && cur.codeType !== 'python' && cur.code.length > OMRAN_EDIT_BIG) out += omranEditAsk(cur.code.length); // v-chat-edit
          return out;
        }catch(e){ return String(apiText || ''); }
      })();
      if(__lastM){
        const __curText = (__lastM === __nextUserMessage && __curApiText) ? __curApiText : String((__lastM.apiText !== undefined ? __lastM.apiText : __lastM.content) || '');
        if(__turns.length && __turns[__turns.length - 1].role === __lastM.role) __turns.pop();
        __turns.push({role: __lastM.role, content: __curText});
      }

      // ④ تنظيف: يبدأ بـ user، ويبقى ضمن سقف الحجم
      const __turnsBefore = __turns.length;
      while(__turns.length && __turns[0].role !== 'user') __turns.shift();
      const __size = () => __turns.reduce((n, m) => n + m.content.length, 0);
      while(__turns.length > 2 && __size() > MAX_CHARS) __turns.splice(0, 2); // زوجًا للحفاظ على التناوب
      while(__turns.length && __turns[0].role !== 'user') __turns.shift();
      __histOffset = Math.max(0, __historyMsgs.length - MAX_TURNS) + (__turnsBefore - __turns.length); // ما قبل الشريحة + ما قُصّ من أوّلها

      // ⑤ الصور على الرسالة الأخيرة فقط (v687: في وضع الإعلان لا ترسل الصورة)
      const __lastTurn = __turns[__turns.length - 1];
      /* v-img-wire: apiImages لم يكن يُكتب في أيّ مكان، فكانت الصور المرفقة لا تصل
         للنموذج إطلاقًا (المسار المباشر ومسار الاحتياط كلاهما يقرأ images من هنا)
         وتعليمة «الصورة مرفقة» تُرسل بلا صورة فيؤلّف النموذج وصفًا. صور هذا الدور
         (المرفقة أو المستدعاة من الذاكرة) تُلحق بالدور الأخير. */
      const __turnImgs = (__lastM && __lastM.apiImages && __lastM.apiImages.length) ? __lastM.apiImages
        : ((__lastM === __nextUserMessage) ? imageAttachments.filter(function(a){ return a && a.isImage && a.dataUrl; }).slice(0, 6).map(function(a){ return { dataUrl: a.dataUrl, mime: a.mime || 'image/png', name: a.name || '', fromMemory: !!a._fromMemory }; }) : []); omranPrevFirst(__turnImgs, __lastM === __nextUserMessage ? __prevForChat : null); // v-two-images
      if(__lastTurn && __lastTurn.role === 'user' && !cur.adMode && __turnImgs.length) await omranApplyChatImgBudget(__lastTurn, __turnImgs, __turns); // v-chat-img-budget

      __turns.forEach(m => apiMessages.push(m));
    }

    // 🔍 قراءة وتحليل قوي للصور المرفقة: تعليمة رؤية شاملة تُحقن فقط عند وجود صورة
    if(imageAttachments.length && !cur.adMode && !__ownerUiShot && imageAttachments.some(a => a && a._screenshot)){
      // v-visual-assist: دور المساعد البصري للقطات الواجهات (لا لقطة المالك التي يطلب تعديلها — تلك تعديل كود لا إرشاد)
      apiMessages.push({role: 'system', content: lang === 'ar'
        ? 'أنت المساعد البصري داخل تطبيق om ai. المرفق لقطة شاشة لواجهة. القواعد:\n• اعتمد على ما يظهر في اللقطة فقط، لا على ذاكرتك عن شكل البرنامج في أجهزة أخرى.\n• احفظ سياق المحادثة كاملًا: نوع الجهاز (جوال أو كمبيوتر)، لغة الواجهة، اسم البرنامج، هدف المستخدم، وكل خطوة سبق أن أعطيتها — حتى لو لم يذكرها في رسالته الأخيرة. الرسالة القصيرة مثل «ما فهمت» تعني إعادة الشرح لنفس الموقف لا بدء موضوع جديد.\n• إذا كان الجهاز جوالًا فممنوع ذكر اختصارات الكيبورد (Ctrl / Alt / Shift / Delete) — أعطِ البديل باللمس من القوائم.\n• إذا كانت الواجهة بالعربية فاذكر أسماء الأزرار بالعربية كما تظهر فيها.\n• اذكر اسم الزر بنصه الحرفي كما يظهر في اللقطة، ثم موضعه على الشاشة (أعلى اليمين، أسفل اليسار...).\n• إذا كانت الميزة التي يسأل عنها غير موجودة في هذا البرنامج فقل ذلك صراحةً في أول سطر، ثم اذكر البرنامج الذي فيه الميزة فعلًا. «غير موجودة» جواب صحيح ومقبول.\n• ممنوع اقتراح أداة وظيفتها مختلفة لمجرد تشابه الاسم أو الأيقونة أو قربها في القائمة.\n• ممنوع منعًا باتًا توجيه المستخدم إلى أداة تحذف أو تغيّر المحتوى نهائيًا (Redact / Flatten / Apply / Delete) كبديل عن ميزة سأل عنها — تُذكر فقط إذا طلبها بنفسه صراحةً.\n• خطوة واحدة في كل رد، ثم اطلب لقطة جديدة للتحقق. إذا بدت الشاشة الجديدة كالسابقة فالخطوة فشلت — أعطِ طريقة بديلة لا نفس الكلام.\n• إذا لم تجد العنصر في اللقطة فقل ذلك واطلب لقطة أوضح — ممنوع «دوّر على» أو «جرّب تضغط» أو «أحيانًا». الفشل الممنوع هنا هو إرسال المستخدم إلى زر خاطئ، لا الاعتراف بعدم وجود الميزة.'
        : 'You are the visual assistant inside the om ai app. Rely ONLY on what is visible in the screenshot, never on your memory of how the program looks elsewhere. Keep the FULL conversation context: device type, UI language, app name, the user goal, and every step you already gave — a short message like "I do not understand" means re-explain the same situation, not start a new topic. On a phone, NEVER give keyboard shortcuts (Ctrl / Alt / Shift / Delete) — give the touch alternative from the menus. Quote button labels verbatim as they appear, in the UI language, then give their position on screen. If the feature the user asks about does not exist in this program, say so plainly in the first line and name the program that does have it — "it does not exist here" is a correct answer. Never suggest a different-purpose tool because its name, icon or menu position looks similar, and never point the user to a destructive tool (Redact / Flatten / Apply / Delete) as a substitute for a feature they asked about. One step per reply, then ask for a fresh screenshot; if the new screen looks unchanged the step failed — give a different route, not the same words. If you cannot find the element in the screenshot, say so and ask for a clearer one — never "look around" or "try tapping". The forbidden failure here is sending the user to the wrong button, not admitting a feature is missing.'});
    }
    if(imageAttachments.length && !cur.adMode){
      apiMessages.push({role: 'system', content: 'صورة مرفقة — القاعدة الأولى والأهم:\n0) إذا كتب المستخدم مع الصورة سؤالًا أو طلبًا محددًا فأجب عن طلبه هو فقط، مباشرة وباختصار مفيد — ممنوع منعًا باتًا نسخ نصوص الصورة كاملة أو سرد تحليل شامل (عناصر/ألوان/تقييم/خطوات) لم يطلبه. التحليل الشامل أدناه يُطبَّق فقط إذا أرسل الصورة بلا طلب محدد أو طلب صراحةً «حلّل الصورة».\n1) عند التحليل الشامل فقط: اقرأ كل نص ظاهر في الصورة بدقّة (عربي أو إنجليزي أو أي لغة) واذكر منه المهمّ فقط — نسخ نصوص الصورة كاملةً حرفيًا فقط إن طلبه المستخدم صراحةً («وش مكتوب»، «انسخ النص»، «ترجم»).\n2) عند التحليل الشامل فقط: حلّل الصورة بعمق: العناصر، الأشخاص، الألوان، المكان، السياق، الأرقام، الجداول، أي أخطاء أو ملاحظات مهمة، واستنتاجاتك.\n3) في كل الحالات، الإجابة تكون مربوطة بالصورة نفسها: حدّد لنفسك أي شاشة/صفحة بالضبط تظهر في الصورة (اسم التطبيق والقسم) بلا وصفها في الردّ، ثم أعط الخطوة الدقيقة انطلاقًا من هذه الشاشة بالذات — سمِّ الزر أو الخيار الظاهر في الصورة حرفيًا الذي يضغطه المستخدم، وإذا كان المطلوب غير موجود في هذه الشاشة قل له بوضوح: «هذا غير موجود هنا، ارجع/ادخل على …» بخطوة واحدة محددة. ممنوع سرد كل الطرق والأماكن الممكنة — طريق واحد دقيق فقط.\n3ب) إذا أعاد المستخدم إرسال نفس الصورة بعد إجابة سابقة فمعناها أن إجابتك ما كانت دقيقة كفاية — ممنوع تكرار نفس الإجابة؛ دقّق في الصورة أكثر وأعطه خطوة أدق وأكثر تحديدًا، أو اسأله سؤالًا واحدًا قصيرًا يحدد وين توقف.\n4) لا تقل أبدًا "لا أستطيع رؤية الصورة" — الصورة أمامك، حلّلها مباشرة.' +
        // v604 — المشاهد والأماكن والديكور: الأربع الأولى تعطي وصفًا محايدًا بلا
        // تسمية نمط ولا تقييم ولا توصية عمليّة، وتجرّ حشوًا جنائيًّا (غياب أشخاص/علامات).
        '\n5) عند التحليل الشامل فقط: إذا كانت الصورة مكانًا أو غرفة أو ديكورًا أو واجهة أو مبنى أو حديقة أو أثاثًا أو تصميمًا معماريًا فالتقرير إلزاميًا بهذا الترتيب: ① سمِّ النمط التصميميّ باسمه المعروف (Japandi أو Minimal أو Scandinavian أو Industrial أو Boho أو Classic أو Modern Luxury أو غيره) وسبب التصنيف. ② العناصر: الأرضيّة والجدران والإضاءة ودرجة حرارتها والأثاث والأقمشة والنباتات ولوحة الألوان. ③ نقاط القوّة ثمّ ملاحظات التحسين بصراحة بلا مجاملة. ④ تقييم من 10 لكلّ بند: الفكرة العامّة، تناسق الألوان، الإضاءة، الفخامة والذوق النهائيّ. ⑤ قائمة ترقية عمليّة: من 4 إلى 6 خطوات محدّدة قابلة للتنفيذ (قطعة أو لون أو إضاءة أو نسيج) مع أثر كلّ خطوة.' +
        '\n6) ممنوع الحشو: لا تذكر غياب نصّ أو أشخاص أو علامات تجاريّة أو أطراف أجسام أو انعكاسات لا قيمة لها إلّا إذا سأل المستخدم عنها، ولا تنهِ ردّك بسؤال عن خدمة أخرى — أنهِ بالخلاصة أو التقييم.'});
    }

    // For plain questions (not app-building tasks), ground the answer in a
    // real live web search when the question looks like it needs current/
    // factual info, so providers don't guess or drift onto an unrelated
    // topic. Reuses the same Tavily/Google-backed /api/search endpoint and
    // keyword heuristic already used for مها's voice tab.
    // 📚🖼️ Feature ②: kept in the outer scope (not just this `if` block) so
    // the assistant message(s) pushed further below (single-provider reply
    // and/or Ask-All merge reply) can attach __searchData.sources /
    // __searchData.images for the ChatGPT-style image strip + source badges.
    let __searchData = null;
    // 👋 التحية اللفظية وحدها: رد قصير طبيعي بلا صيغة محفوظة.
    // سؤال المجاملة («كيف الحال؟») يبقى محادثة متصلة ولا يدخل هذا المسار.
    if(isPureGreeting(text)){
      apiMessages.push({role: 'system', content: 'رسالة المستخدم الأخيرة تحية لفظية فقط وليست سؤالًا. رحّب به ترحيبًا حارًّا راقيًا بروح المجلس فيه حضور وشخصية بلغة المستخدم — جملة أو جملتان بلا صيغة ثابتة — واسأله سؤالًا واحدًا طبيعيًّا عن حاله أو يومه. ممنوع عرض الخدمات أو الأمثلة، وممنوع فتح موضوع سابق أو استخدام الذاكرة.'});
    }
    /* v-one-brain: طبقة البحث الاستباقي في العميل حُذفت كليًا بقرار المالك.
       كانت تخمّن «هل هذا بحث؟» بمئات الأنماط وتحجز النموذج وتبحث مرتين —
       الآن عقل واحد: النموذج يقرر بنفسه ويبحث بأداته، وبطاقات «المصادر»
       تأتي من نتائج بحثه عبر حدث sources في البث. */

    // 📋 تقسيم المهام: للطلبات الكبيرة، نضع خطة خطوات ونتابعها حتى النهاية
    let __taskPlan = null, __planMsg = null;
    // 📋 v345: خطة العمل تظهر فقط في وضع «اسأل الكل» الصريح (متعدد المزودين) —
    // في وضع الكينج يبني Claude وحده، فتظل الخطة يتيمة فارغة (⬜⬜) بلا تحقّق.
    // لذلك نمنعها نهائيًا للمزود الواحد حتى لا تطلع خطة فارغة للمزودين غير Claude.
    if(__askAllExplicit && askAll && __curIsBuildTask && text.length >= 12){
      try{
        __planMsg = { role: 'assistant', content: taskTxt('planning'), providerLabel: '📋' };
        cur.messages.push(__planMsg);
        renderMessages(true);
        __taskPlan = await planBuildSteps(text);
        if(__taskPlan && __taskPlan.length >= 2){
          __planMsg.content = formatTaskPlan(__taskPlan, null);
          apiMessages.push({ role: 'system', content: 'UNIFIED BUILD BLUEPRINT - this is the single agreed spec. Every builder MUST follow it exactly (same app, same screens, same style) - do not invent a different concept:\n' + (__taskPlan.__spec || '') + 'Steps - the final single HTML file MUST implement ALL of them:\n' + __taskPlan.map((s, i) => (i + 1) + '. ' + s).join('\n') });
        } else {
          cur.messages = cur.messages.filter(m => m !== __planMsg);
          __taskPlan = null; __planMsg = null;
        }
        renderMessages(true);
      }catch(planErr){
        console.warn('[taskPlan] skipped:', planErr);
        if(__planMsg){ cur.messages = cur.messages.filter(m => m !== __planMsg); __planMsg = null; }
        __taskPlan = null;
      }
    }

    if(askAll){
      const __r = await __sendRouteAskAll({ __askAllExplicit, __fileAnalyze, __friendlyErr, __gateNoBuild, __histOffset, __planMsg, __runCtl, __searchData, __sigFn, __siteGuideTurn, __staticSys, __strongBuildRe, __taskPlan, apiMessages, cur, customProviders, renderAll, renderMessages, text });
      if(__r !== __SEND_FALLTHRU) return __r;
    } else {
      // فقاعة واحدة من الانتظار حتى آخر كلمة: ننسّق Markdown المكتمل داخل
      // البث نفسه، ونأخذ قرار متابعة التمرير قبل أن يكبر الرد.
      /* v-reveal-live (طلب عمران ٢ سبتمبر: «اريده الرد مرتب تدريجى»):
         فقاعة المزود الواحد كانت ترسم النص بسرعة الشبكة — دفعات كبيرة تقفز
         دفعة واحدة فيبدو الرد مكوَّمًا لا متدرّجًا. الآن نفس إحساس الكتابة
         الهادئ المعتمد في Ask-All (~66 حرفًا بالثانية، مع تسارع عند تراكم
         يفوق 1200 حرف)، والتنسيق حيّ عبر renderStreamingAssistant فيظهر
         الرد مرتّبًا تدريجيًّا. الحركة عرضٌ فقط: النص الكامل محفوظ دائمًا. */
      const __live = { target: '', shown: 0, timer: null, done: false, waiters: [], _mLast: 0 };
      const __liveRender = () => {
        const shownTxt = __live.target.slice(0, __live.shown);
        /* v-stream-scroll-free ← v-scroll-free (المالك ١٣ أكتوبر: «حرية الحركة داخل المحادثة… تنزل معها ونفس الوقت أقدر أحرّكها»): الملاحقة
           يقرّرها omranChatFollow (app-40) من أفعال المستخدم نفسها (عجلة، لمس، أزرار، شريط) لا من فرق scrollTop — فلا شدّ أثناء السحب البطيء،
           ولا كتابة فوق إصبعه أو انزلاقه، ورجوعه للأسفل يعيد الملاحقة. الجوّال: كبح إعادة البناء كلّ ١٥٠مل كما كان. */
        const __mob = document.documentElement.classList.contains('mobile-ui'), __now = Date.now();
        if(!__mob || __now - __live._mLast >= 150 || __live.shown >= __live.target.length){ __live._mLast = __now; renderStreamingAssistant(thinkingDiv, shownTxt); }
        smartScrollBottom();
      };
      const __liveTimer = () => {
        if(__live.timer) return;
        __live.timer = setInterval(() => {
          // الفقاعة أُزيلت (إيقاف/خطأ) → الحركة تنتهي بصمت ولا تعلّق شيئًا.
          if(!thinkingDiv.isConnected){ __live.shown = __live.target.length; __live.done = true; }
          if(__live.shown < __live.target.length){
            /* v-chat-fast (المالك ١٩ سبتمبر «سرعة الردود في المحادثة وتكون منتظمة»): لا وتيرة كتابة
               مصطنعة بعد اليوم. v-reveal-quick (~١٦٦ حرفًا/ث مع لحاق متغيّر) كانت تمطّط الردّ ثوانيَ
               بعد اكتماله وتجعل السرعة تتقلّب بين بطء ولحاق. الآن كلّ نبضة (٣٠مل) تعرض كلّ ما وصل من
               الشبكة: السرعة سرعة المزوّد نفسه، والنبض ثابت. النصّ الكامل محفوظ دائمًا كما كان. */
            __live.shown = __live.target.length;
            __liveRender();
          } else if(__live.done){
            clearInterval(__live.timer);
            __live.timer = null;
            __live.waiters.splice(0).forEach((fn) => fn());
          }
        }, 30);
      };
      // بعد اكتمال البث ننتظر الحركة تلحق آخر حرف (بسقف أمان) قبل الرسم
      // النهائي — وإلا قفز باقي الرد دفعة واحدة وضاع الإحساس التدريجي.
      const __liveFinish = (maxMs) => new Promise((res) => {
        __live.done = true;
        __liveTimer();
        if(__live.shown >= __live.target.length && !__live.timer) return res();
        __live.waiters.push(res);
        setTimeout(() => { __live.shown = __live.target.length; }, maxMs);
      });
      const onDelta = (partial) => {
        onDelta._p = partial; __lastStreamRaw = partial;
        const stripped = liveStripCode(partial);
        __lastStreamPartial = stripped;
        (function(){ try{ if(chatStatus) chatStatus.release(); }catch(e){ __swallow(e, "misc:app-09-attach#26"); } })();
        // ✂️ liveStripCode قد يُرجِع نصًّا أقصر عند دخول كتلة كود — لا نتجاوزه
        if(stripped.length < __live.target.length) __live.shown = Math.min(__live.shown, Math.max(0, stripped.length - 1));
        __live.target = stripped;
        __liveTimer();
      };
      // المزود المختار من المستخدم يرد بنفسه (GPT هو الافتراضي)؛ الاحتياط صامت عند التعطل فقط
      const isBuildTask = __routeFix && !__gateNoBuild;
      const __selProv = localStorage.getItem('aiapp_provider') || (typeof omranDefaultProv === 'function' ? omranDefaultProv() : 'openai'); /* v-grok-first */
      // v262 — 🎯 التوجيه بالتخصص: في الوضع الافتراضي فقط (المستخدم ما اختار مزودًا بيده)
      // الطلب يروح خلف الكواليس للمزود المتخصص، والواجهة تعرض المزود الافتراضي كما هو.
      // ٦ أغسطس: الاختيار الصريح يُحترم فقط حيث توجد قائمة تُختار منها (الجوال).
      /* v-owner-free (أمر المالك ٢٢ سبتمبر «الصلاحيّة التامّة للمزوّدين — أنا صاحب التطبيق»): للمالك وحده
         المزوّد الذي اختاره هو الذي يردّ — لا تحويل قسريّ إلى كلود للبناء/الإصلاح/الرؤية، ولا قفل خيط.
         غير المالك كما كان. */
      const __ownerFree = (typeof omranOwnerUi === 'function' && omranOwnerUi());
      const __respectExplicit = __ownerFree || (!__provUiHidden() && !!localStorage.getItem('aiapp_provider_explicit'));
      const __specProv = (!__routeFix && !__respectExplicit) ? pickSpecialtyProvider(text) : null;
      // 🖼️→🌐 v272: صورة مرفقة + طلب ترجمة/قراءة نص → توجيه خلفي لأقوى مزود رؤية (Claude)
      // حتى لو المستخدم واقف على مزود نظره ضعيف بالصور (Cohere/Groq...). الواجهة ما تتغير.
      const __visionOverride = (!__ownerFree && imageAttachments.length && text && /(ترجم|ترجمه|ترجمة|ترجملي|translate|translation|اقرأ|اقري|إقرأ|قراءة|شو مكتوب|وش مكتوب|ما المكتوب|what does it say|read the)/i.test(text)) ? 'claude' : null;
      // v382: بوابة البناء دائمًا تروح لـ Claude (الكينج) — أي مزود ثاني ممنوع يوصف البناء
      // v401: البناء وإصلاح الكود يثبتان على Claude — لا كل رسالة قصيرة.
      //
      // v388 استخدم __routeFix، وكان خطأ: تعريفه أوسع بكثير من اسمه. فهو يشمل
      // __editIntent، الذي يتحقّق لأي رسالة ≤ 90 حرفًا فيها فعل من __routeCmdRe
      // — وتلك القائمة تحوي «ممكن» و«أبي» و«أريد» و«عطني». فبمجرد وجود مشروع
      // مفتوح، «ممكن تشرح لي كذا» كانت تُعتبر تعديل كود وتُحوَّل إلى Claude رغم
      // اختيار المستخدم Gemini.
      //
      // الصحيح: بوابة البناء (موافقة صريحة) أو طلب إصلاح صريح («صلّح»، «ما
      // يشتغل»، «error»). أما «ممكن…» فتحترم الزر الذي ضغطه المستخدم.
      // v405: احترام الزر خيارٌ للمستخدم — من يريد مزوده في كل شيء يثبته ويتحمّل نتيجته.
      var __pinProv = __ownerFree; // v-owner-free: المالك مثبَّت على اختياره دائمًا
      try{ __pinProv = __pinProv || localStorage.getItem('aiapp_pin_provider') === '1'; }catch(e){ __swallow(e, 'ui:pinprov'); }
      const __effProv0 = (!__pinProv && (__gateNoBuild || __routeFix)) ? 'claude' : (__visionOverride || __specProv || __selProv);
      const __effProv = __convLockProvider(cur, __effProv0, !!(__gateNoBuild || __routeFix || __visionOverride), __respectExplicit, isCasualTurn(text));
      // v405: التحويل يُعلَن بدل الصمت — المستخدم يرى مزودًا غير الذي اختاره فيظن الاختيار معطّلًا.
      try{
        var __selLabel = (typeof functionalLabel === 'function') ? functionalLabel(__selProv) : __selProv;
        if(__effProv !== __selProv && chatStatus && !chatStatus.isReleased() && !cur.adMode){
          /* v-prov-status-i18n (شكوى المالك: جملة التحويل عربية وسط واجهة أجنبية):
             قالب مترجم بلغة الواجهة مع خانات {sel}/{why}/{eff}. */
          var __why = (__gateNoBuild || __routeFix) ? t('provWhyBuild')
                    : (__visionOverride ? t('provWhyVision') : t('provWhyGeneral'));
          var __effLabel = (typeof functionalLabel === 'function') ? functionalLabel(__effProv) : __effProv;
          chatStatus.note('↪️', t(__provUiHidden() ? 'provSwitchNoteHidden' : 'provSwitchNote')
            .replace(/\{sel\}/g, __selLabel).replace('{why}', __why).replace('{eff}', __effLabel));
        }
      }catch(e){ __swallow(e, 'ui:switchnote'); }
      const __teamOrder = [__effProv, ...(__routeFix ? ['claude', 'openai', 'gemini'] : ['claude', 'openai', 'gemini']).filter(p => p !== __effProv)];
      window.__claudeModelOverride = null;
      window.__claudeThinking = !__routeFix && __selProv === 'claude' && !cur.adMode; // 🧠 تفكير داخلي — مُعطَّل في وضع الإعلان
      // 🛠️ v468: البوّابة تعلو على اليد — في دور الاستئذان لا تُمرَّر الأدوات
      // إطلاقًا، وإلّا غلبت تعليمة «ابنِ ولا تستأذن» داخل chat.js. بعد الموافقة
      // يسقط __gateNoBuild فتعمل اليد كاملة (صور + كود + تجربة).
      // v-chat-vision: الصور مع كلود تمر بمسار الأدوات المباشر القوي نفسه —
      // كانت تُقصى منه كلها فتسقط لمسار قديم أضعف (سبب تحليل الصور السطحي).
      // بقية المزوّدات تبقى مُقصاة: كتل الرؤية بصيغة Anthropic لا تناسبها.
      // v-owner-vision (المالك ٦ أكتوبر «كلّ واحد يحلّل ويشوف… أنا المالك عند اختيار أيّ مزوّد»): صورة المالك تمرّ هنا
      // لأيّ مزوّد — الخادم يعطيه موديل رؤيته (owner-vision.js) بدل المسار القديم الذي يُسقطها أو يصفها Gemini وحده.
      // v-claude-code-level (المالك: «ولا يبني ولا يقرى»): إصلاحه وتعديله على مشروع مفتوح يمرّان بالأدوات أيضًا — لا المسار القديم بلا أدوات.
      const __toolsWillRun = (window.__chatToolsOn !== false && (__ownerFree || !__routeFix) && (!__gateNoBuild || !!__gateApprovedText)
        && (__ownerFree || (!imageAttachments.length || (__effProv === 'claude' || __effProv === 'openai')))
        && TOOL_PROVIDERS.indexOf(__effProv) !== -1
        && typeof window.callChatWithTools === 'function');
      if(__gateApprovedText && __toolsWillRun){
        // ✅ وافق المستخدم → يبني الآن كاملًا باليد الكاملة (صور مرسومة + كود + تجربة).
        apiMessages.push({ role: 'system', content: 'وافق المستخدم على البناء. ابنِه الآن كاملًا في هذا الردّ داخل كتلة ```html واحدة، مستندًا كاملًا. استدعِ generate_image لكل صورة تحتاجها (حتّى أربع) وضع الرمز العائد حرفيًّا في src — ممنوع picsum أو placeholder أو أي رابط صورة خارجي. ممنوع أن تسأل مرّة أخرى.' + (omranEditBigOpen(cur) ? OMRAN_EDIT_APPROVE_NOTE : '') });
      } else if(__gateNoBuild){
        // 🔒 دور البوابة: صف الفكرة واسأل الإذن — ممنوع البناء الآن.
        apiMessages.push({ role: 'system', content: 'المستخدم طلب بناء شيء. ممنوع أن تبنيه الآن. ردّ بنصّ محادثة فقط بلا أيّ كتلة كود: اذكر في سطرين إلى ثلاثة ماذا ستبني بالضبط (الأقسام الرئيسية + أنّك سترسم الصور بنفسك)، ثمّ اختم بسؤال واحد فقط: «تبيني أبدأ البناء الحين؟». لا تبدأ البناء حتّى يوافق المستخدم في رسالته التالية.' });
      } else if(__ownerFree && !!cur.code && __toolsWillRun){ /* rel-4: كلّ دور والمشروع مفتوح — كان على __routeFix وحده فسقط عن «هل تقدر تضيف…» و«كيف أضيف…؟» */
        apiMessages.push({ role: 'system', content: omranOwnerRepoNote(text) }); /* v-prov-app-edit: التطبيق/الواجهة/المستودع → GitHub لا المعاينة */
      }
      // v469: Q&A system prompt مدمج في __sys — لا حاجة لـ unshift إضافي.
      let reply, providerKey, switched, requestedKey;
      let __ctUsed = false;
      let __ctFenceCut = false; /* v-claude-code-level: app-18 أغلق سياجًا قطعه خطأ المزوّد قبل سطر السبب — الكود ناقص */
      let __ctSources = null; /* v-one-brain: مصادر بحث النموذج — نطاق يبلغ موضع اللصق */
      let __ctModel = ''; /* v-owner-model-badge: ما أعلنه الخادم عن الموديل الذي أجاب (للمالك) */
      let __ctServed = ''; /* v-owner-identity: الموديل كما أعلنه المزوّد نفسه — دليل المالك فوق الردّ */
      let __ctTier = null; /* v-tiers: طبقة الردّ (free / free-limit / guest / guest-limit) لشارة «ردّ مجاني» */
      let __ctLog = null, __ctCards = null; /* v-read-all: سجلّ ما قرأه وفعله قبل الردّ — يُحفظ كسجلّ الوكيل (m._agParts) · v-audit-chatcli: بطاقات هذا الطلب (كانت window.__chatCardsResult يصفّره طلب محادثة أخرى أو يلتقطه ردّها) */
      // 💬 عقل واحد: Claude وحده يرد في النقاش العادي — الاحتياط (GPT ثم Gemini)
      // صامت ويشتغل فقط إذا Claude تعطل أو خلص حده.
      // 🛠️ ومعه يداه: النقاش العادي على Claude يمرّ بحلقة الأدوات (بحث · قراءة
      // صفحة · تشغيل كود)، فيقرّر النموذج بنفسه متى يحتاج أداة بدل أن تقرّر
      // عنه أنماط نصّيّة في المتصفّح. أيّ عثرة تهبط صامتة إلى المسار القديم.
      /* v-img-box: أداة generate_image/edit_image في مسار الأدوات كانت تُظهر سطر «🎨 يرسم صورة…» بلا مربّع. الآن
         app-18 يستدعي هذا فيظهر المربّع نفسه فوق الردّ (الصورة تُعرض فوق النصّ في الرسم النهائيّ). */
      window.__omranThinkNote = function(th){ omranShowThink(thinkingDiv, th); }; window.__omranImgBox = function(){
        try{
          let b = thinkingDiv.__imgBox;
          if(!b || !b.isConnected){
            b = document.createElement('div'); b.className = 'msg assistant omImgBoxLive';
            if(thinkingDiv.isConnected) thinkingDiv.parentNode.insertBefore(b, thinkingDiv); else if(__mine()) messagesEl.appendChild(b);
            thinkingDiv.__imgBox = b;
          }
          __showImgLoading(b, 'جارٍ إنشاء الصورة', 'Generating image');
          return true;
        }catch(e){ __swallow(e, 'img:box'); return false; }
      };
      try{
        let __ct = null, __ctErr = null;
        if(__toolsWillRun){
          try{ __ct = await window.callChatWithTools(apiMessages.filter(m => m !== __staticSys), __sigFn(onDelta), __effProv, { histOffset: __histOffset }); }
          catch(e){ if(e && e.ownerStop) throw e; __ctErr = e; /* v-owner-solo */ /* v-owner-solo: فشل مزوّد المالك لا يتجاوزه مزوّد آخر */ if(e && (e.name === 'AbortError' || e.planLimit)) throw e; /* v-plans-gate: حدّ الباقة لا يتجاوزه مزوّد آخر */ __ct = null; try{ window.__diagTurn.toolsErr = String((e && (e.name + ': ' + e.message)) || e || '').slice(0, 180); window.__diagTurn.toolsProv = __effProv; /* v-chat-img-budget: اسم المسار الوظيفيّ في سطر الفشل */ window.__diagTurn.path = 'tools-failed→fallback'; }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-09-attach:7518'); /* guard-ok: تشخيص فقط؛ الخطأ يُبلَّغ بـ__swallow أدناه */ } __swallow(e, 'chat:tools'); }
          /* v-tools-team (شكوى المالك «خربت الدنيا بخصوص الأخبار»): فشل مزود
             الأدوات الأول (مثال: رصيد كلود نفد) كان يهبط فورًا للمسار القديم
             بلا بحث حي، فيؤلف البديل أخبارًا من خياله (فهم «العالمي» نادي
             النصر واخترع نتائج). الآن الاحتياط يبقى داخل مسار الأدوات نفسه —
             نفس البحث الحي الحقيقي — قبل أي هبوط للمسار القديم. */
          /* v-owner-solo (المالك ٨ أكتوبر «أيّ واحد أختاره يكون نفسه»): للمالك لا فريق بديل — مزوّده وحده، وفشله يُكتب له. */
          if(!__ct && !__ownerFree && !(imageAttachments.length && __effProv === 'claude')){
            const __toolsTeam = ['openai', 'deepseek', 'gemini'].filter(p => p !== __effProv && TOOL_PROVIDERS.indexOf(p) !== -1).slice(0, 2);
            for(const __tp of __toolsTeam){
              try{
                try{
                  if(chatStatus && !chatStatus.isReleased()){
                    chatStatus.phase('💭', functionalLabel(__tp) + ' ' + t('provTypingSuffix'));
                  }
                }catch(e){ __swallow(e, 'ui:toolsteam'); }
                __ct = await window.callChatWithTools(apiMessages.filter(m => m !== __staticSys), __sigFn(onDelta), __tp, { histOffset: __histOffset });
                if(__ct) break;
              }catch(e){ if(e && (e.name === 'AbortError' || e.planLimit)) throw e; __ct = null; __swallow(e, 'chat:tools-team'); }
            }
          }
        }
        if(__ct){ __ctUsed = true; __ctFenceCut = !!__ct.fenceCut; ({ reply, providerKey, switched, requestedKey } = __ct); if(__ct.sources) __ctSources = __ct.sources; __ctCards = __ct.cards || null; /* v-cards */ if(__ct.tier) __ctTier = __ct.tier; if(Array.isArray(__ct.log) && __ct.log.length) __ctLog = __ct.log; if(typeof __ct.served === 'string' && __ct.served) __ctServed = __ct.served; /* v-owner-identity */ if(typeof __ct.model === 'string' && __ct.model) __ctModel = __ct.model; }
        else ({ reply, providerKey, switched, requestedKey } = await callAIWithFallback(apiMessages, __sigFn(onDelta), __ownerFree ? [__effProv] : __teamOrder, { solo: __ownerFree, toolsErr: __ownerFree ? __ctErr : null })); // v-owner-solo
      }finally{
        window.__claudeModelOverride = null;
        window.__claudeThinking = false; window.__omranThinkNote = null;
      }
      try{ window.__diagTurn.provider = String(providerKey||''); window.__diagTurn.replyLen = String(reply||'').length; if(!window.__diagTurn.path) window.__diagTurn.path = __ctUsed ? 'tools' : 'fallback'; }catch(e){ __swallow(e,'ui:diag-ok'); }
      let { code, explanation, codeType } = extractReply(reply, cur.code); // v-chat-edit: الرقع تُطبَّق على المشروع الحاليّ
      /* v-claude-code-level (المالك: «ولا يبني ولا يقرى»): مقتطف في شرحٍ (كود من المستودع فيه <div>، رأس index.html، مثال بايثون)
         كان يصير cur.code فيقلب المحادثة «مشروعًا مفتوحًا» وقد يمحو مشروعًا صغيرًا. للمالك وحده يُعتمد الكود مشروعًا فقط إن كان:
         رقعة طُبّقت، أو مستندًا كاملًا (<html…</html> في الكود المستخرَج نفسه)، أو بايثون طلبه، أو أيّ كود في محادثة بلا مشروع
         على طلب بناء صريح؛ وإلّا يبقى في الفقاعة. مقطع على مشروع مفتوح لا يحلّ محلّه أبدًا (قاعدة التصميم الكبير في extractReply)،
         و__routeFix و__bldRe+__appWd ليسا إشارة (يلتقطان «خلنا نراجع…» و«اقرأ كود التطبيق…»). وسياج لم يُغلق = ردّ انقطع لطوله: لا يحلّ
         محلّ المشروع المفتوح. غير المالك كما كان (v491). */
      if(code && __ownerFree){
        const __ownRaw = String((typeof stripLeakedThinking === 'function') ? stripLeakedThinking(String(reply || '')) : (reply || ''));
        const __ownPatch = !!(cur.code && typeof omranEditParse === 'function' && (function(){ const __p = omranEditParse(__ownRaw); return !!(__p && __p.blocks.length && !__p.bad); })());
        const __ownDoc = codeType === 'html' && /<!doctype html|<html[\s>]/i.test(code) && /<\/html>\s*$/i.test(code) && /<!doctype html|<html[\s>]/i.test(__ownRaw); // الأخير: لا مقطعًا لفّه v490
        const __ownPy = codeType === 'python' && (/(?:python|بايثون|بايثن|\bpy\b|سكربت|سكريبت|\bscript\b)/i.test(text) || (cur.codeType === 'python' && isBuildTask));
        const __ownAsk = !cur.code && !!(__gateApprovedText || __ownerBuildAsk || (__dsnRe.test(text) && __designAskRe.test(text)));
        if(!__ownPatch && __ctFenceCut){
          code = ''; explanation = __ownRaw.trim() + '\n\n' + omranEditNote('editTruncated'); // السياج أُغلق في app-18 قبل السبب: كود ناقص لا يصير مشروعًا ولا يحلّ محلّ المفتوح
        } else if(!__ownPatch && !__ownDoc && cur.code && (__ownRaw.match(/```/g) || []).length % 2 === 1){
          code = ''; explanation = __ownRaw.trim() + '\n```\n\n' + omranEditNote('editTruncated'); // يُغلق السياج: الفقاعة ترسمه كتلة، والتاريخ يطويه «مقتطفًا لم يُطبَّق» بدل إعادة إرساله كلّ دور
        } else if(!__ownPatch && !__ownDoc && !__ownPy && !__ownAsk){
          code = ''; explanation = __ownRaw.trim() + ((isBuildTask && cur.code) ? '\n\n' + omranEditNote('editPartial') : ''); // دور تعديل بمقطع = لم يُطبَّق، والسبب مكتوب
        }
      }
      // v-reveal-live: رد نصّي بلا كود → ننتظر حركة الكتابة تلحق آخر حرف
      // قبل الرسم النهائي. مع الكود لا ننتظر إطلاقًا حتى لا تتأخر المعاينة.
      if(code){
        __live.done = true;
        __live.shown = __live.target.length;
        if(__live.timer){ clearInterval(__live.timer); __live.timer = null; }
      } else {
        // v-reveal-quick: سقف الأمان هبط ١٥→٦ ثوانٍ — اللحاق المتسارع يكفي.
        try{ await __liveFinish(6000); }catch(e){ __swallow(e, 'ui:reveal-live'); }
      }
      const __builtByTools = !!(code && __ctUsed && !isBuildTask);
      // v491: أيّ كود مُستخرَج يصل المعاينة دائمًا — حتّى لو لم يعرف كاشف
      // النيّة الطلب (مثال: ردّ المستخدم «أبدأ» على سؤال البوّابة).
      void __builtByTools;
      if(code){
        // 🔁 التصحيح الذاتي: فحص الكود وإصلاح أخطائه قبل العرض
        try{
          const healed = await selfHealCode(code, codeType, () => {
            chatPhase('🩹', t('selfHealing'), thinkingDiv);
            smartScrollBottom();
          });
          if(healed) code = healed;
        }catch(healErr){ console.warn('[selfHeal] skipped:', healErr); }
        cur.code = code;
      }
      // v359 — الشفافية الكاملة (قرار المستخدم): الفقاعة تعرض الاسم الحقيقي الشهير
      // للمزود الذي ردّ فعلًا (Claude/Gemini/GPT أو الاحتياط الحقيقي مثل DeepSeek).
      void __specProv; void __selProv; void switched;
      let providerLabel = functionalLabel(providerKey);
      void switched; void requestedKey;
      // v463: askAllReply=false — الردود العادية ما تدخل compare-row
      // v559: لا بطاقات مصادر تحت سؤال توضيحي قصير بلا نتائج.
      const __ansTxt = String((code ? stripCodeFromChat(explanation) : explanation) || '').trim();
      const __clarifyQ = __ansTxt.length < 140 && /[?？؟]\s*$/.test(__ansTxt);
      /* v-chat-video-attach (لقطة المالك: «تم! هذا فيديو ترويجي…» بلا أي فيديو):
         أداة generate_video تنجح وتحفظ الرابط في __chatVideoResult، لكن هذا
         المسار (المزود الواحد + الأدوات) لم يكن يقرأه — كان يُقرأ في مسار
         «اسأل الكل» فقط — فيضيع الفيديو وتبدو الرسالة إنجازًا وهميًّا. */
      let __chatVidAtt;
      try{
        const __cv = (window.__chatVideoByChat && window.__chatVideoByChat[cur.id]) || window.__chatVideoResult; /* v-audit-chatcli: فيديو محادثة هذا الطلب (app-17) — العامّ لما بلا محادثة */
        if(__cv && __cv.url){ __chatVidAtt = [{ isVideo: true, url: __cv.url, name: __cv.name || 'chat-video.mp4', mime: 'video/mp4' }]; if(__cv.adJob) omranAdAttach(__chatVidAtt[0], __cv.adJob, cur); /* v-chat-ad-video */ if(window.__chatVideoByChat && window.__chatVideoByChat[cur.id] === __cv) delete window.__chatVideoByChat[cur.id]; else window.__chatVideoResult = null; }
      }catch(e){ __swallow(e, 'ui:chat-video-attach'); }
      cur.messages.push({role: 'assistant', content: (code ? stripCodeFromChat(explanation) : explanation) || (code ? t('buildSuccess') : ''), code: code || null, providerLabel, providerKey, model: __ctModel || undefined /* v-owner-model-badge */, askAllReply: false, attachments: __chatVidAtt,
        tier: __ctTier || undefined, /* v-tiers */
        served: __ctServed || undefined, /* v-owner-identity: الموديل كما أعلنه المزوّد نفسه — دليل المالك فوق الردّ */
        _agParts: __ctLog || undefined,
        // v-one-brain: بطاقات المصادر من بحث النموذج نفسه (حدث sources في البث).
        sources: (!__clarifyQ && (__ctSources || (__searchData && __searchData.sources))) || undefined,
        searchImages: (__searchData && __searchData.images) || undefined, cards: __ctCards || undefined /* v-cards · v-audit-chatcli: بطاقات هذا الطلب وحده فلا تلتصق برسالة تالية ولا بمحادثة أخرى */});
      // v-plans-gate: انتهت الرسائل المجّانيّة/التجربة — الردّ نفسه يبقى بشارته وزرّه، والباقات (أو التسجيل للضيف) تنفتح.
      if(__ctTier === 'free-limit' || __ctTier === 'guest-limit'){
        try{ if(typeof window.omranOpenPlans === 'function') window.omranOpenPlans('limit', 'chat'); }catch(e){ __swallow(e, 'chat:plans-gate'); }
      }
      // 👑 الرد الاحترافي اكتمل: حدّث رصيد النقاط وأظهر خصمًا متحركًا صغيرًا.
      try{
        if(window.__premiumOn === true && typeof isPremiumProvider === 'function' && isPremiumProvider()){
          if(typeof showPremiumDeduction === 'function') showPremiumDeduction();
          if(typeof refreshPremiumPoints === 'function') refreshPremiumPoints();
        }
      }catch(_){ __swallow(_, "points:app-09-attach#27"); }
    }
  }catch(err){
    try{ window.__diagTurn.err = String((err && (err.name+': '+err.message)) || err || ''); }catch(e){ __swallow(e,'ui:diag-err'); }
    if(err && err.name === 'AbortError'){
      // الإيقاف لا يمحو سؤال المستخدم ولا يعيده إلى الصندوق. نثبّت آخر نص
      // وصل من البث كإجابة متوقفة، فيستطيع المستخدم قراءته أو إعادة توليده.
      try{ thinkingDiv.remove(); }catch(e){ __swallow(e, 'ui:chat-stop-remove'); }
      const lastMsg = cur.messages[cur.messages.length - 1];
      if(lastMsg && lastMsg.role === 'user'){
        const partial = omranKeepStopLine(__lastStreamPartial, __lastStreamRaw); // v-turn-close: سطر «كمل» يبقى بعد الإيقاف
        cur.messages.push(omranStopMsg(partial, __run.timedOut, (err && Array.isArray(err.log)) ? err.log : undefined)); // v-interleave-fix: سجلّ العمل يبقى بعد الإيقاف · v-chat-sys-msg
      }
      if(__mine()){ promptEl.value = ''; window.__chatEditRequest = null; setChatEditNotice(false); } // v-parallel-chats: لا تمسح ما يكتبه في محادثة أخرى
    } else if(err && err.premiumNoPoints){
      // 👑 نفاد النقاط أثناء الرد الاحترافي: رسالة ودّية + طريقة لشراء نقاط،
      // وإطفاء الوضع الاحترافي حتى تكون الرسالة التالية مجانية.
      window.__premiumOn = false;
      try{ if(typeof updatePremiumToggleVisibility === 'function') updatePremiumToggleVisibility(); }catch(_){ __swallow(_, "points:app-09-attach#28"); }
      try{ settingsToast(t('premiumNoPoints')); }catch(_){ __swallow(_, "points:app-09-attach#29"); }
      try{ if(typeof window.omranOpenPlans === 'function') window.omranOpenPlans('points', 'pts'); /* v-plans-gate */ else if(typeof openPremiumBuyPoints === 'function') openPremiumBuyPoints(); }catch(_){ __swallow(_, "points:app-09-attach#30"); }
    } else if(err && err.planLimit){
      // v-plans-gate: حدّ الباقة اليوميّ — سطر واضح بدل «جرّب مزوّدًا آخر أو أدخل مفتاحك»، والباقات تنفتح للترقية.
      cur.messages.push(omranPlanLimitMsg(err)); /* v-limit-msg-i18n: المجّانيّ والضيف بنصّ ردّ المحادثة وطبقته */
      try{ if(typeof window.omranOpenPlans === 'function') window.omranOpenPlans('limit', 'chat'); }catch(e){ __swallow(e, 'chat:plans-limit'); }
    } else {
      /* v-img-err: حين يفشل مسار الأدوات (كلود المباشر) ثمّ يفشل الاحتياط أيضًا،
         كانت الفقاعة تعرض خطأ آخر مزوّد احتياطيّ وحده فيختفي السبب الحقيقيّ. نُظهر
         خطأ المسار الأوّل معه. */
      var __primaryErr = '';
      try{ __primaryErr = String((window.__diagTurn && window.__diagTurn.toolsErr) || '').trim(); }catch(e){ __primaryErr = ''; }
      /* v-owner-solo (المالك: «أيّ شي زائد ما أريده»): للمالك رسالة الفشل وحدها — بلا سطر المسار الأوّل التقنيّ. */
      if(__primaryErr && ((typeof omranOwnerUi === 'function' && omranOwnerUi()) || !omranPrimaryErrShown(__primaryErr))) __primaryErr = ''; // v-chat-sys-msg: وخطأ الشبكة أو بلا رمز حالة
      cur.messages.push({role: 'assistant', _sys: 'err', content: '⚠️ ' + __friendlyErr(err) + (__primaryErr ? ('\n' + omranPrimaryErrLine(__primaryErr, window.__diagTurn && window.__diagTurn.toolsProv, lang)) : ''), _agParts: (err && Array.isArray(err.log)) ? err.log : undefined}); // v-interleave-fix: وسجلّه بعد الخطأ
    }
  }finally{
    const __keepReaderPosition = !document.documentElement.classList.contains('mobile-ui') && (window.omranChatFollow ? !window.omranChatFollow.follow() : (typeof chatIsNearBottom === 'function' && !chatIsNearBottom())); // v-chat-wait: قرار الملاحقة لا الفجوة بعد نموّ صورة جديدة
    __omranRunEnd(__run); /* v-parallel-chats: يُفكّ قفل هذه المحادثة وحدها؛ زرّ الإرسال يرجع إن كانت هي المعروضة */
    saveState();
    renderAll(__keepReaderPosition);
    /* v-diag-turn: دور انتهى بلا ردّ ظاهر — سطر التشخيص للمالك وحده (omranDiagTurnMsg، v-chat-sys-msg). */
    try{
      var __dgm = omranDiagTurnMsg(cur, text, __run);
      if(__dgm){ cur.messages.push(__dgm); renderAll(__keepReaderPosition); }
      else if(thinkingDiv.isConnected) thinkingDiv.remove(); // دور بلا رسالة (تصدير PDF): بصمة الرسم لم تتغيّر فلا يُعاد الرسم، وكان سطر التشخيص وحده يزيل «يعمل…»
    }catch(e){ __swallow(e, 'ui:diag-finally'); }
    // 🧠 تحديث ذاكرة المستخدم بعد اكتمال الرد (بدون انتظار)
    try{
      const __lastA = cur.messages.filter(m => m.role === 'assistant').slice(-1)[0];
      if(__lastA && __lastA.content && !__lastA._cc && !__lastA._sys && !String(__lastA.content).startsWith('⚠️') && !(isPureGreeting(text) || isCasualCheckIn(text))){ // v-cc-chat: ردود Claude Code لا تدخل ذاكرة المستخدم
        memoryUpdate(text, String(__lastA.content));
        try{ if(window.livingLearn) window.livingLearn(cur.messages); }catch(e){ __swallow(e, 'misc:living-learn-chat'); } // v-living-all: «ذاكرتي الحيّة» — بعد الردّ، طلب منفصل، وبلا تحيّة/مجاملة
        // 🗂️ v326: تحديث ملخص موضوع هذه المحادثة في الذاكرة السحابية
        try{ window.memoryTopicUpdate && window.memoryTopicUpdate(cur, text, String(__lastA.content)); }catch(e){ __swallow(e, "misc:app-09-attach#31"); }
      }
    }catch(e){ __swallow(e, "misc:app-09-attach#32"); }
    if(__mine() && $('#btnVoiceChat').classList.contains('active')){
      const lastMsg = cur.messages[cur.messages.length - 1];
      if(lastMsg && lastMsg.role === 'assistant' && lastMsg.content){
        const assistantDivs = messagesEl.querySelectorAll('.msg.assistant');
        const lastDiv = assistantDivs[assistantDivs.length - 1];
        const wordEls = lastDiv ? Array.from(lastDiv.querySelectorAll('.tts-word')) : null;
        speakSmart(lastMsg.content, null, null, false, wordEls);
      }
    }
    // Preview no longer auto-opens on mobile after generation; the user
    // must tap "استخدم هذا الإصدار" to view the result, matching Ask-All mode.
    refreshProviderQuickBar();
  }
}

localStorage.removeItem('autoSpeakReplies');
applyLanguage();
renderAll();
try{ refreshProviderQuickBar(); }catch(e){ console.error('quickbar init', e); }
// 💾 تحميل/ترحيل المشاريع من IndexedDB (سعة كبيرة، تحل مشكلة "مساحة التخزين ممتلئة").
(async () => {
  // v378: شبكة أمان — لو علّق التحميل المحلي لأي سبب، نفتح المزامنة بعد 10 ثواني.
  setTimeout(() => { window.__localChatsLoaded = true; }, 10000);
  if(!window.indexedDB){ window.__localChatsLoaded = true; return; }
  // v-idb-timeout: على iOS PWA قد يتجمد idbGet للأبد عند الإقلاع البارد —
  // مهلة ٣ ثوانٍ ثم محاولة إنعاش واحدة (٥ ثوانٍ)؛ الفشل النهائي يُبلَّغ
  // ويُترك للمرآة (v-idb-mirror) التي رسمت المحادثات أصلًا من أول لحظة.
  // v-r3 (r3-f1): القارئ دالّة لا مفتاح — المشاريع صارت فهرسًا وسجلًّا لكلّ مشروع (__projLoad يقرأ الصيغتين ويختار الأحدث).
  // والمهلة لانقطاع التقدّم لا للمدّة كلّها: سجلّ ثقيل (٢٤١ محادثة، ٣٧٦م حرف، المعالج ×٢) يُقرأ في أكثر من ٣ث وهو يتقدّم سجلًّا
  // سجلًّا — فكانت المهلة تطلق قراءة ثانية كاملة فوق الأولى (ضعف العمل والذاكرة)، وإن جاوزت الثانية ٥ث صار __idbBroken والحفظ
  // في localStorage. التعليق الحقيقيّ (علّة iOS) لا تقدّم فيه فيُكشف كما كان.
  const idbGetGuarded = async (load) => {
    const withTimeout = (ms) => new Promise((res, rej) => {
      let fin = false, timer = 0;
      const arm = () => { clearTimeout(timer); if(!fin) timer = setTimeout(() => { fin = true; rej(new Error('idb-timeout')); }, ms); };
      arm();
      load(arm).then(v => { fin = true; clearTimeout(timer); res(v); }, e => { fin = true; clearTimeout(timer); rej(e); });
    });
    try{ return await withTimeout(3000); }
    catch(e1){
      try{ return await withTimeout(5000); }
      catch(e2){
        try{
          fetch('/api/system?action=client-errors', { method:'POST', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({ message: 'v-idb-hang: تجمّد تحميل المحادثات من IndexedDB — المرآة هي المعروضة', source: 'app-09', line: 0, col: 0, stack: '', url: location.pathname, ua: navigator.userAgent }) }).catch(function(){ /* guard-ok */ });
        }catch(e3){ typeof __swallow === 'function' && __swallow(e3, 'app-09-attach:7723'); /* guard-ok: الإبلاغ ترف */ }
        throw e2;
      }
    }
  };
  try{
    const migrated = localStorage.getItem('aiapp_idb_on') === '1';
    if(!migrated){
      // أول تشغيل: بيانات localStorage هي المصدر → ننسخها إلى IndexedDB ثم نحرر المساحة.
      const idbOld = __codeExpand(await idbGetGuarded(__projLoad)); // v-code-dedupe: الصيغة المضغوطة تعود نصوصًا كاملة
      const merged = Array.isArray(idbOld) && idbOld.length
        ? idbOld.filter(p => !state.projects.some(q => q.id === p.id)).concat(state.projects)
        : state.projects;
      state.projects = merged;
      await idbSet('aiapp_projects', JSON.parse(JSON.stringify(merged)));
      localStorage.setItem('aiapp_idb_on', '1');
      try{ localStorage.removeItem('aiapp_projects'); }catch(e){ __swallow(e, "save:app-09-attach#33"); }
      renderAll();
    } else {
      const idbProjects = __codeExpand(await idbGetGuarded(__projLoad)); // v-code-dedupe: الصيغة المضغوطة تعود نصوصًا كاملة
      if(Array.isArray(idbProjects) && idbProjects.length){
        // دمج أي مشاريع أنشئت قبل اكتمال التحميل (نادر) بدون فقدان — وإن كان
        // المعروض مرآةً وكتب المستخدم فيها رسالة قبل وصول الكاملة، تُحفظ نسخته
        // الأغنى بدل سحقها (v-idb-mirror).
        const extra = state.projects.filter(p => !idbProjects.some(q => q.id === p.id));
        state.projects = idbProjects.map(ip => {
          const sp = state.projects.find(q => q.id === ip.id);
          return (sp && (sp.messages || []).length > (ip.messages || []).length) ? sp : ip;
        }).concat(extra);
        window.__usingSlimProjects = false;
        /* v-image-vault: صور المشروع المفتوح تُستعاد من المخزن قبل أول رسم؛ الباقي عند عرضه؛ وكنس اليتيمة بعد الإقلاع */
        try{ await window.__hydrateProjectImages(state.projects.find(q => q.id === state.currentId)); }catch(e){ __swallow(e, 'vault:boot'); }
        /* v-img-view: بصمة الرسم نفسها للمرآة والكاملة (نفس العدد والنصّ) فكان الرسم بالكاملة يُتخطّى وتبقى صور المرآة مخفيّة */
        window.__renderMsgSig = '';
        renderAll();
        try{ setTimeout(() => { window.__vaultSweep && window.__vaultSweep(); }, 15000); }catch(e){ __swallow(e, 'vault:sweep'); }
      }
      try{ if(window.__writeChatsMirror) window.__writeChatsMirror(); }catch(e){ __swallow(e, 'mirror:app-09#fresh'); }
    }
    // 🧹 v308: تنظيف لمرة واحدة — لقطات آلة الزمن القديمة المنتفخة بوسائط base64
    // (كانت تنسخ الصور المضمنة 12 مرة وتفجّر تخزين iOS فتختفي المحادثات).
    try{
      let cleaned = false;
      (state.projects || []).forEach(p => {
        (p.codeHistory || []).forEach((s, si) => {
          if(s && typeof s.code === 'string' && s.code.length > 500000){
            let c = s.code.replace(/data:(image|audio|video)\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]{200,}/g, 'data:image/png;base64,SNAPSHOT_MEDIA_OMITTED');
            if(c.length > 500000) c = c.slice(0, 500000);
            s.code = c; cleaned = true;
          }
        });
      });
      if(cleaned) saveState();
    }catch(e){ __swallow(e, "save:app-09-attach#34"); }
    // 🧹 v310: تنظيف بقايا الجلسات المقطوعة — معرفات _uid القديمة (تسبب تصادم
    // البث مع فقاعات قديمة) + فقاعات "⏳/يجهز" عالقة انحفظت قبل اكتمال الرد.
    try{
      let fixed = false;
      (state.projects || []).forEach(p => {
        if(!Array.isArray(p.messages)) return;
        const before = p.messages.length;
        p.messages = p.messages.filter(m => !(m && (m.isAskAllPrep || (m._loading && !m.content))));
        if(p.messages.length !== before) fixed = true;
        p.messages.forEach(m => {
          if(!m) return;
          if(m._uid !== undefined){ delete m._uid; fixed = true; }
          if(m._loading){ m._loading = false; fixed = true; }
        });
      });
      if(fixed) saveState();
    }catch(e){ __swallow(e, "save:app-09-attach#35"); }
    // 🧹 v-no-starter: «لوحة القيادة الذكية» كانت تُحقن في كلّ محادثة فارغة — تُكنس النسخ
    // المحفوظة التي لم يكتب فيها المستخدم شيئًا؛ أيّ مشروع فيه رسالة يبقى كما هو.
    try{
      const isStarter = p => p && !(p.messages || []).length && typeof p.code === 'string'
        && p.code.indexOf('<title>لوحة القيادة الذكية | عمران AI</title>') >= 0;
      const starterIds = (state.projects || []).filter(isStarter).map(p => p.id);
      if(starterIds.length){
        starterIds.forEach(id => { try{ if(window.chatsMarkDeleted) chatsMarkDeleted(id); }catch(err){ __swallow(err, "save:app-09-attach#no-starter-mark"); } });
        state.projects = state.projects.filter(p => !isStarter(p));
        if(!state.projects.length){
          state.projects.push({id: 'p_' + Date.now(), title: t('defaultProjectTitle'), messages: [], code: ''});
        }
        if(!state.projects.some(p => p.id === state.currentId)) state.currentId = state.projects[state.projects.length - 1].id;
        saveState();
        const tok = (typeof chatsAuthToken === 'function') ? chatsAuthToken() : '';
        if(tok){
          fetch('/api/account?action=chats_delete', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: tok, ids: starterIds }),
          }).catch(() => {});
        }
        renderAll();
      }
    }catch(e){ __swallow(e, "save:app-09-attach#no-starter"); }
    // 🔁 فتح آخر مشروع تلقائيًا حتى يشوف المستخدم آخر محادثته فورًا.
    if(!state.currentId && state.projects.length){
      const savedId = localStorage.getItem('aiapp_current_id');
      const p = state.projects.find(q => q.id === savedId) || state.projects[state.projects.length - 1];
      if(p){
        state.currentId = p.id;
        renderAll();
        try{ messagesEl.scrollTop = messagesEl.scrollHeight; }catch(e){ __swallow(e, "misc:app-09-attach#36"); }
      }
    }
    // 🕯️ الدوام٢: المشاريع صارت في اليد → اسأل الدفتر إن كان تشغيل قد نجا.
    // بلا await: الاستئناف قد ينتظر دقائق، ولا يجوز أن يحبس بقيّة التحميل.
    __agentResumeOnLoad().catch(e => console.warn('[agent] resume on load failed', e));
  }catch(e){
    console.error('IDB init/migration failed → staying on localStorage', e);
    __idbBroken = true;
  }
  // v378: اكتمل تحميل المحادثات المحلية → المزامنة مع السيرفر مسموحة الآن.
  window.__localChatsLoaded = true;
})();
if('speechSynthesis' in window){
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => { window.speechSynthesis.getVoices(); };
}


/* v-limit-msg-i18n (تدقيق ١٨–١٩ أكتوبر): رسالة حدّ مسار المزوّدين القديم (البناء والتعديل). حدّ المجّانيّ أو الضيف (طبقة جسم 402،
   وإلّا باقة الواجهة) بنصّ ردّ المحادثة نفسه وطبقته فيأخذ شارته وزرّه — كان «وصلت حدّ باقتك» لمن لا باقة له. المشترك كما كان،
   ورفض المدفوع (subscribeOnly) بعد فشل المجّانيّين ليس نفادًا فيبقى سطره القديم. */
function omranPlanLimitMsg(err){
  const lt = (err && err.subscribeOnly) ? '' : ((err && err.limitTier) || ((window.__omranPlan === 'free' || window.__omranPlan === 'guest') ? window.__omranPlan : ''));
  if(lt === 'free' || lt === 'guest') return {role: 'assistant', content: t(lt === 'guest' ? 'chatGuestLimitMsg' : 'chatFreeLimitMsg'), tier: lt + '-limit', _sys: 'limit'};
  // v-chat-sys-msg: رسالة تطبيق (_sys) — بلا وسم «محتوى مولّد» ولا استماع ولا إعادة (تعيد الحدّ نفسه)
  return {role: 'assistant', content: '⚠️ ' + t('plansWhyLimit'), _sys: 'limit'};
}

/* v-chat-sys-msg (تدقيق ١٨–١٩ أكتوبر): رسالة الإيقاف أو المهلة. بلا نصّ جزئيّ كانت عربيّة/إنجليزيّة ثابتة («تم إيقاف الرد قبل اكتماله.»)
   ويضيف الرسّام تحتها «تم إيقاف الرد» (مكرّرة)، ومعها وسم «محتوى مولّد» والاستماع. الآن بمفتاح الـ١٤ لغة، رسالة تطبيق (_sys) بلا
   ملاحظة ثانية (_stopEmpty). الردّ الجزئيّ نصّ من النموذج فيبقى كما كان. */
function omranStopMsg(partial, timedOut, log){
  const m = { role: 'assistant', content: partial || t(timedOut ? 'stTimeout' : 'msgStopped'), _stopped: true, askAllReply: false, _agParts: log };
  if(!partial){ m._stopEmpty = true; m._sys = 'stop'; }
  return m;
}
/* v-audit-attach (cli-chat-attach-6): الإيقاف (⏹ أو قطع الحارس) أثناء «اسأل الكل» — ومسار البناء بمزوّد واحد يمرّ به — كان يرمي
   AbortError وفقاعات المزوّدين ما زالت _loading. الإمساك الخارجيّ لا يضيف رسالة الإيقاف إلّا بعد رسالة مستخدم، فتبقى ⏳ بلا شريط
   أدوات حتّى إعادة التحميل، ويُسقط فلتر !m._loading نصّها الجزئيّ من سياق الدور التالي، ومؤقّت العرض (كلّ ٣٠مل) لا يُطفأ لأنّ
   done لا يُضبط. هنا قبل الرمي: كلّ مؤقّت عرض يُطفأ، والفقاعة بنصّ جزئيّ تُختم ردًّا موقوفًا (_stopped كالمحادثة العاديّة)، والفارغة
   وفقاعة التجهيز تُحذفان فيضيف الإمساك الخارجيّ رسالة الإيقاف المترجمة كما يفعل للمزوّد الواحد. */
function omranAskAllSealStop(cur, placeholders, prepMsg, revealStates){
  try{
    if(revealStates && typeof revealStates.forEach === 'function'){
      revealStates.forEach((st) => { try{ if(st && st.timer) clearInterval(st.timer); }catch(e){ __swallow(e, 'askall:stop-timer'); } });
    }
    const drop = (m) => { const i = cur.messages.indexOf(m); if(i !== -1) cur.messages.splice(i, 1); };
    (placeholders || []).forEach((m) => {
      if(!m || !m._loading) return;
      const st = (revealStates && revealStates.get) ? revealStates.get(m._uid) : null;
      const txt = String((st && st.target) || m.content || '');
      m._loading = false;
      if(txt.trim()){ m.content = txt; m._stopped = true; }
      else drop(m);
    });
    if(prepMsg){ prepMsg._loading = false; drop(prepMsg); }
    if(revealStates && typeof revealStates.clear === 'function') revealStates.clear();
  }catch(e){ __swallow(e, 'askall:stop-seal'); }
}
/* v-chat-sys-msg: سطر «المسار الأوّل» (v-img-err) لغير المالك برمز الحالة وحده («خطأ 503») — خطأ الشبكة («Failed to fetch»)
   والنصّ بلا رمز تقنيّان لا يفيدان المستخدم (المالك شاله لنفسه، v-owner-solo)، فيذهبان إلى سجلّ الأخطاء. */
function omranPrimaryErrShown(raw){
  const s = String(raw || '');
  if(!/Failed to fetch|Load failed|NetworkError|AbortError/i.test(s) && /\b[45]\d\d\b/.test(s)) return true;
  console.error('[chat] primary path error:', s);
  return false;
}
/* v-diag-turn (تشخيص «النص الطويل ما يرد»): دور انتهى بلا ردّ ظاهر (لا نصّ ولا كود ولا مرفق)، وليس إيقافًا ولا مهلة — سطر فيه المزوّد
   والمسار وطول الردّ والوقت والخطأ. v-chat-sys-msg (تدقيق ١٨–١٩ أكتوبر): للمالك وحده (فيه اسم المزوّد ونصّ تقنيّ عربيّ)، ولا بعد
   مخرج محلّيّ مقصود بلا ردّ (run.localDone: تصدير PDF، وإلغاء الطوابع أو الشخصيّة الناطقة). null = لا سطر. */
function omranDiagTurnMsg(cur, text, run){
  const la = cur.messages[cur.messages.length - 1];
  const visible = !!(la && la.role === 'assistant' && (String(la.content || '').trim() || la.code || (la.attachments && la.attachments.length)));
  if(visible || (run && (run.timedOut || run.localDone)) || !(typeof omranOwnerUi === 'function' && omranOwnerUi()) || isPureGreeting(text) || isCasualCheckIn(text)) return null;
  const d = window.__diagTurn || {};
  return { role: 'assistant', _diag: true, content:
    '🔧 تشخيص الرد الغائب:\n'
    + '• المزوّد: ' + (d.provider || '—') + '\n'
    + '• المسار: ' + (d.path || '—') + '\n'
    + '• طول الرد المُستلَم: ' + (d.replyLen >= 0 ? (d.replyLen + ' حرف') : 'لم يصل') + '\n'
    + '• الوقت: ' + Math.round((Date.now() - (d.t0 || Date.now())) / 1000) + ' ثانية\n'
    + '• خطأ مسار الأدوات: ' + ((d.toolsErr || '').slice(0, 200) || 'لا يوجد') + '\n'
    + '• الخطأ النهائي: ' + ((d.err || '').slice(0, 200) || 'لا يوجد') + '\n'
    + '(طول>0 بلا ظهور = عطل عرض · طول «لم يصل» = المزوّد لم يرجّع · خطأ مهلة/idle = انقطاع الاتصال)' };
}

/* ───────── تأكيد قبل صرف النقاط ─────────
   الخادم يرجع 428 مع السعر بدل التنفيذ الصامت. هنا نعرضه ونعيد الطلب
   بـ confirmed:true فقط بعد موافقة صريحة. */
async function postWithConfirm(url, payload, sig){
  const send = (body) => fetch(url, {
    method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body),
    signal: sig || ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined), /* v-talkchar-confirm: إشارة الطلب نفسه إن مُرّرت */
  });
  let res = await send(payload);
  if(res.status !== 428) return res;

  let q = {};
  try { q = await res.json(); } catch(e){ console.warn('[confirm] bad quote', e); }
  /* v-spend-confirm-i18n (تدقيق ١٨–١٩ أكتوبر): كان يفحص دالّة لغة غير معرّفة في الحزمة فيعرض message_ar العربيّ لكلّ اللغات. العربيّة كما
     كانت حرفًا، وغيرها spendConfirm بعدد النقاط من الخادم. هذه النسخة وحدها تعمل (آخر تصريح في الحزمة)، والتدفّق لم يتغيّر. */
  const __arUi = (typeof lang === 'undefined' || lang === 'ar');
  const msg = __arUi
    ? (q.message_ar || ('هذه العملية تخصم ' + (q.cost || '?') + ' نقطة' + (q.label ? ' (' + q.label + ')' : '') + '.')) + '\n' + 'أكمل؟'
    : t('spendConfirm').replace('{n}', q.cost || '?');
  const okToSpend = confirm(msg);
  if(!okToSpend) return res;
  const approved = await send(Object.assign({}, payload, { confirmed: true }));
  try{ approved.__omApproved = true; }catch(e){ __swallow(e, 'points:confirm-mark'); } // v-lock-chatvid (cli-chat-attach-5): المتّصل يعرف أنّ المستخدم رأى السعر ووافق — إعادته تحمل confirmed بعدها وحدها
  return approved;
}
