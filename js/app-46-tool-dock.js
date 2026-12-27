/* ───────── v-tool-dock (أمر المالك ٢٦ ديسمبر ٢٠٢٦: «الأشياء الموجودة في الأدوات أريدها كلّها… في الدردشة نفسها بالضبط…
 * المستخدم عنده مكانين: من الدردشة أو الأدوات… كلّ شيء بدون استثناء») ─────────
 *
 * كلّ أداة تبقى هي نفسها: عنصرها وأزرارها وطلباتها وحصصها وخصمها — لا نسخة ثانية من أيّ منها. الجديد «حاضنة» في رسالة
 * المحادثة: بطاقة (m.cards.kind === 'tool') تفتح الأداة بزرّها الأصليّ ثمّ تنقل عنصرها إلى داخلها. الحاضنة عليها transform، فهي
 * الإطار المرجعيّ لكلّ position:fixed داخلها — الأداة تملأ البطاقة بتنسيقها كما هو، بلا تعديل في CSS أيّ أداة.
 *
 *  - أداة واحدة = عنصر واحد حيّ: فتحها من بطاقة ثانية أو من شاشة الأدوات يسحبها من الأولى (الأولى ترجع زرّ «افتح هنا»).
 *  - إغلاق الأداة بزرّها، أو مغادرة المحادثة، يرجّع عنصرها إلى مكانه الأصليّ.
 *  - من يراها في المحادثة = من يراها في شاشة الأدوات: زرّ موقوف أو مخفيّ (OMRAN_PAUSED_TOOLS، وضع المتجر) لا يُفتح من هنا.
 *  - الكاشف ضيّق عمدًا: الرسالة كلّها اسم أداة (مع «افتح/شغّل/أبي» اختياريًّا). كلّ ما عداه للمحادثة، وتحته ملاحظة تفتح الأداة هنا.
 *  - لا مال هنا: البطاقة مجّانيّة، وكلّ خصم يبقى في زرّ الأداة نفسه بسعره وتأكيده.
 */
(function(){
  'use strict';
  /* k المعرّف · btn زرّها في الأدوات · roots عناصرها (تُنقل كلّها) · x زرّ إغلاقها · name مفتاح اسمها في الواجهة ·
     url أداة هي صفحة مستقلّة (إطار) · act أداة بلا شاشة (زرّ واحد) · say ما يكتبه المستخدم (بعد التطبيع) · kw تلميح تحت الردّ */
  var TOOLS = [
    { k: 'portrait', btn: 'btnPortraitStyle', roots: ['portraitStyleSheet', 'portraitStyleModal'], x: 'portraitStyleSheetClose', name: 'portraitBtnTitle',
      say: ['انماط الصور', 'انماط الصوره', 'ستايلات الصور', 'photo styles'] },
    { k: 'video', btn: 'btnVideoMaker', roots: ['videoMakerModal'], x: 'videoMakerCloseBtn', name: 'videoMakerTitle',
      say: ['صانع الفيديو', 'صانع فيديو', 'video maker'] },
    { k: 'decor', btn: 'btnDesignAI', roots: ['designAiModal'], x: 'designAiCloseBtn', name: 'designAiTitle',
      say: ['الديكور', 'ديكور', 'تصميم الديكور', 'تصميم ديكور', 'decor', 'interior design'], kw: /ديكور|interior design|\bdecor\b/i },
    { k: 'fashion', btn: 'btnFashionAI', roots: ['fashionAiModal'], x: 'fashionAiCloseBtn', name: 'fashionAiTitle',
      say: ['الازياء', 'ازياء', 'تصميم الازياء', 'تصميم ازياء', 'fashion', 'fashion design'], kw: /أزياء|ازياء|تصميم (?:فستان|عباي|ثوب)|fashion design/i },
    { k: 'style', btn: 'btnStudioAI', roots: ['studioAiModal'], x: 'studioAiCloseBtn', name: 'studioAiTitle',
      say: ['الستايل', 'ستايل', 'ستايل ai', 'style studio'] },
    { k: 'ads', btn: 'btnAdStudio', url: '/ad-studio.html', name: 'adStudioTitle',
      say: ['استوديو الاعلانات', 'استديو الاعلانات', 'الاعلانات', 'ad studio', 'ads studio'] },
    { k: 'build', btn: 'btnConstruction', roots: ['constructionModal'], x: 'constructionCloseBtn', name: 'constructionTitle',
      say: ['مخطط البناء', 'تصاميم المقاولات', 'المقاولات', 'المقاولات والبناء', 'construction', 'construction designs'], kw: /مخطط (?:بيت|فيلا|منزل|بناء)|مقاولات|floor ?plan/i },
    { k: 'docs', btn: 'btnDocs', roots: ['docModal'], x: 'docX', name: 'docsTitle',
      say: ['مساعد المستندات', 'المستندات', 'document assistant', 'documents'] },
    { k: 'email', btn: 'btnEmailAssist', roots: ['emailAssistModal'], x: 'emailAssistCloseBtn', name: 'emailAssistTitle',
      say: ['مساعد البريد', 'مساعد الايميل', 'البريد', 'الايميل', 'بريدي', 'ايميلي', 'email assistant', 'my email'], kw: /(?:^|[^\u0600-\u06FF])(?:ايميلاتي|إيميلاتي|بريدي)(?![\u0600-\u06FF])|رسائل (?:البريد|الايميل|الإيميل)|my (?:emails|inbox)/i },
    { k: 'edu', btn: 'btnOmranEdu', roots: ['eduHubModal', 'omranEduModal'], x: 'eduCloseBtn', name: 'omranEduTitle',
      say: ['التعليم', 'تعليم', 'مركز التعليم', 'education'], kw: /(?:حل|حلّ|سو|سوّ|ساعدني في) (?:لي )?(?:ال)?(?:واجب|مسأل|مساله)|ذاكر لي|اختبرني|homework|quiz me/i },
    { k: 'religion', btn: 'btnReligion', roots: ['religionModal'], x: 'religionCloseBtn', name: 'religionModalTitle',
      say: ['التفسير الديني', 'الاسئله الدينيه', 'اسئله دينيه', 'religious insights', 'religion'] },
    { k: 'qibla', btn: 'btnQibla', roots: ['omranQiblaShell'], x: 'qClose', name: 'qiblaTitle',
      say: ['القبله', 'اتجاه القبله', 'القبله والمواقيت', 'مواقيت الصلاه', 'اوقات الصلاه', 'qibla', 'prayer times'], kw: /القبل[ةه]|(?:مواقيت|أوقات|اوقات|وقت) (?:ال)?صلا[ةه]|متى (?:ي[أا]ذن|[اأ]ذان)|qibla|prayer times?/i },
    { k: 'stocks', btn: 'btnStocks', roots: ['stocksModal'], x: 'stocksCloseBtn', name: 'stocksTitle',
      say: ['الاسهم', 'سوق الاسهم', 'سوق الاسهم العالمي', 'stocks', 'stock market'], kw: /(?:سعر|سوق|تحليل) (?:ال)?(?:سهم|أسهم|اسهم)|stock (?:price|market)/i },
    { k: 'tv', btn: 'btnOmranTV', roots: ['omranTvShell'], x: 'tvClose', name: 'tvTitle',
      say: ['التلفزيون', 'تلفزيون', 'التلفاز', 'القنوات', 'tv', 'television'], kw: /قنا[ةه] |بث مباشر|live tv/i },
    { k: 'room', btn: 'btnTalkRoom', url: '/room', name: 'talkRoomTitle',
      say: ['غرفه الربع', 'جلسه الربع', 'الربع', 'talk room'] },
    { k: 'cv', btn: 'btnCV', roots: ['cvModal'], x: 'cvX', name: 'cvTitle',
      say: ['السيره الذاتيه', 'مولد السيره الذاتيه', 'cv builder', 'resume builder'] },
    { k: 'expense', btn: 'btnExpense', roots: ['expModal'], x: 'expCloseBtn', name: 'expenseTitle',
      say: ['محلل مصاريفي', 'مصاريفي', 'محلل المصاريف', 'expense analyzer'] },
    { k: 'inspire', btn: 'btnQuickTemplates', roots: ['inspireScreen'], x: 'inspireCloseBtn', name: 'quickTemplatesTitle',
      say: ['اقتراحات', 'الاقتراحات', 'suggestions'] },
    { k: 'clock', btn: 'btnClock', roots: ['clockDialog'], name: 'clockBtnTitle',
      say: ['الساعه', 'التقويم', 'التقويم والوقت', 'الوقت والتقويم', 'clock', 'calendar'] },
    { k: 'templates', btn: 'btnTemplates', roots: ['templatesModal'], name: 'templatesBtn',
      say: ['القوالب', 'قوالب جاهزه', 'القوالب الجاهزه', 'templates', 'ready templates'] },
    { k: 'history', btn: 'btnTimeMachine', roots: ['tmOverlay'], name: 'timeMachineTitle',
      say: ['اله الزمن', 'الاصدارات السابقه', 'اصدارات المشروع', 'time machine'] },
    { k: 'snap', btn: 'btnSnapBuild', act: true, name: 'snapBuildLabel',
      say: ['ورني وابنيه', 'ورني وابني', 'snap build', 'snap and build'] },
    { k: 'pdf', btn: 'btnImgToPdf', act: true, name: 'imgToPdfTitle',
      say: ['pdf من الصور', 'صور الي pdf', 'تحويل الصور الي pdf', 'حول الصور الي pdf', 'images to pdf', 'image to pdf'] },
    { k: 'chatpdf', btn: 'btnChatToPdf', act: true, name: 'chatToPdfLabel',
      say: ['تحويل المحادثه الي pdf', 'المحادثه الي pdf', 'chat to pdf'] },
    { k: 'code', btn: 'btnUploadCode', act: true, name: 'uploadCodeTitle',
      say: ['رفع ملف كود', 'رفع كود', 'ارفع كود', 'upload code', 'upload code file'] },
    { k: 'voice', btn: 'btnVoiceChat', act: true, name: 'voiceChatTitle',
      say: ['محادثه صوتيه', 'المحادثه الصوتيه', 'voice chat'] },
    { k: 'gov', btn: 'btnGov', roots: ['govModal'], x: 'govX', name: 'govTitle',
      say: ['المعاملات الحكوميه', 'معاملات حكوميه', 'government services'] },
  ];
  var MENU = ['الادوات', 'ادوات', 'كل الادوات', 'قائمه الادوات', 'شاشه الادوات', 'tools', 'all tools', 'the tools'];
  /* «افتح الديكور» = اسم الأداة بعد تجريد هذه البادئات والذيول؛ ما يبقى يجب أن يساوي اسمًا من say حرفًا بحرف */
  var LEAD = ['افتح لي', 'افتحلي', 'افتحي', 'افتح', 'شغل لي', 'شغلي', 'شغل', 'ودني علي', 'ودني', 'وديني علي', 'وديني', 'ورني', 'وريني', 'عطني', 'ابغي', 'ابغا', 'ابي', 'ابا', 'اريد', 'بغيت', 'هات',
    'open the', 'open', 'launch the', 'launch', 'show me the', 'show me', 'show', 'start the', 'start', 'go to the', 'go to', 'i want the', 'i want'];
  var MID = ['اداه', 'الاداه', 'شاشه', 'صفحه', 'قسم', 'tool', 'the'];
  var TAIL = ['لو سمحت', 'من فضلك', 'هنا في المحادثه', 'في المحادثه', 'في الدردشه', 'بالمحادثه', 'بالدردشه', 'هنا', 'الحين', 'tool', 'please', 'here', 'in chat', 'in the chat', 'now'];
  var MAX_ASK = 48;

  var byK = {}, byBtn = {};
  TOOLS.forEach(function(T){ byK[T.k] = T; byBtn[T.btn] = T; });
  var mounted = {}, live = {}, auto = '', selfClick = 0, styled = false;

  function byId(id){ return document.getElementById(id); }
  function tt(k){ try{ return typeof t === 'function' ? t(k) : k; }catch(e){ return k; } }
  function el(tag, cls, text){ var n = document.createElement(tag); if(cls) n.className = cls; if(text != null) n.textContent = text; return n; }
  function nameOf(T){ var s = String(tt(T.name) || '').replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').trim(); var cut = s.indexOf(' — '); return cut > 0 ? s.slice(0, cut) : s; }
  function newId(){ return 'tl' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function token(){ try{ return (typeof authGet === 'function' && authGet('aiapp_auth_token')) || ''; }catch(e){ return ''; } }

  /* ── من يراها هنا = من يراها في شاشة الأدوات: الزرّ موجود، غير موقوف، وغير مخفيّ بنفسه (hidden أو display:none من الكود أو CSS) ── */
  function avail(T){
    try{
      var b = byId(T.btn);
      if(!b || b.hidden) return false;
      if(typeof OMRAN_PAUSED_TOOLS !== 'undefined' && Array.isArray(OMRAN_PAUSED_TOOLS) && OMRAN_PAUSED_TOOLS.indexOf(T.btn) >= 0) return false;
      return getComputedStyle(b).display !== 'none';
    }catch(e){ __swallow(e, 'tool-dock:avail'); return false; }
  }

  /* ── الكاشف ── */
  function norm(s){
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/[.!،,:؛;«»"'()\-–—_]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function strip(s, list, front){
    for(var i = 0; i < list.length; i++){
      var w = list[i];
      if(front ? (s === w || s.indexOf(w + ' ') === 0) : (s === w || (s.length > w.length && s.lastIndexOf(' ' + w) === s.length - w.length - 1))){
        return front ? s.slice(w.length).trim() : s.slice(0, s.length - w.length).trim();
      }
    }
    return s;
  }
  /* اسم أداة: من say، أو الاسم الذي تعرضه الواجهة نفسها بلغتها الآن (بطاقتها وقائمتها تكتبانه — فيُفهم إن كُتب) */
  function named(s){
    for(var i = 0; i < TOOLS.length; i++){ if(TOOLS[i].say.indexOf(s) >= 0 || s === norm(nameOf(TOOLS[i]))) return TOOLS[i].k; }
    return '';
  }
  /* { k: مفتاح الأداة أو 'menu'، verb: معها «افتح/شغّل/أبي» } أو null — سؤال أو جملة أطول من اسم أداة = null دائمًا */
  function parse(text){
    var raw = String(text || '');
    if(raw.length > MAX_ASK * 2 || raw.indexOf('?') >= 0 || raw.indexOf('؟') >= 0 || raw.indexOf('\n') >= 0) return null;
    var s = norm(raw);
    if(!s || s.length > MAX_ASK) return null;
    var bare = s, k = named(bare); /* الاسم كما هو أوّلًا: «ورّني وأبنيه» يبدأ بكلمة من البادئات */
    if(k) return { k: k, verb: false };
    s = strip(s, TAIL, false); s = strip(s, TAIL, false);
    var rest = strip(s, LEAD, true), verb = rest !== s;
    s = strip(rest, MID, true);
    if(!s) return null;
    if(MENU.indexOf(s) >= 0 || MENU.indexOf(bare) >= 0) return { k: 'menu', verb: verb };
    k = named(s);
    return k ? { k: k, verb: verb } : null;
  }
  function ask(text){ var p = parse(text); return p ? p.k : ''; }

  /* ── الحالة الحيّة: هل الأداة ظاهرة؟ ── */
  function shown(n){
    if(!n) return false;
    if(n.tagName === 'DIALOG') return n.hasAttribute('open');
    if(!n.isConnected) return n.style.display !== 'none' && !n.hidden;
    var cs = getComputedStyle(n);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }
  function rootsOf(T){ return (T.roots || []).map(byId).filter(Boolean); }
  function anyShown(T){ return rootsOf(T).some(shown); }
  function click(T){
    var b = byId(T.btn);
    if(!b) return false;
    selfClick++;
    try{ b.click(); }catch(e){ __swallow(e, 'tool-dock:click'); }finally{ selfClick--; }
    return true;
  }

  /* ── النقل: العنصر إلى الحاضنة، ومكانه الأصليّ محفوظ ── */
  function adopt(L, T){
    rootsOf(T).forEach(function(n){
      if(n.parentNode === L.host) return;
      var known = L.homes.some(function(h){ return h.n === n; });
      if(!known) L.homes.push({ n: n, parent: n.parentNode, next: n.nextSibling });
      L.host.appendChild(n); /* نافذة <dialog> مفتوحة بـshowModal تفقد الطبقة العليا عند نقلها وتبقى مفتوحة — فترسم داخل الحاضنة */
    });
  }
  function home(L){
    L.homes.forEach(function(h){
      try{
        if(!h.parent || !h.parent.isConnected){ if(h.n.parentNode === L.host) document.body.appendChild(h.n); return; }
        h.parent.insertBefore(h.n, h.next && h.next.parentNode === h.parent ? h.next : null);
      }catch(e){ __swallow(e, 'tool-dock:home'); }
    });
    L.homes = [];
  }
  /* إغلاق بمنطق الأداة نفسه (زرّها)، ثمّ إخفاء صريح لما بقي ظاهرًا — فلا يبقى عنصر ظاهر فوق الشاشة من غير طلب.
     يُنادى والعناصر في مكانها الأصليّ داخل المستند (release يرجّعها أوّلًا): زرّ الإغلاق وكود الأداة يبحثان بالمعرّف، والمفصول لا يُرى —
     التلفزيون كان يبني شاشة ثانية، وما يُظهَر بصنف CSS (التعليم، المستندات) كان يأخذ display:none في السطر فلا يفتح بعدها. */
  function shut(T, ns){
    var x = T.x ? byId(T.x) : null;
    if(x && ns.some(shown)){ try{ x.click(); }catch(e){ __swallow(e, 'tool-dock:shut'); } }
    ns.forEach(function(n){
      if(!shown(n)) return;
      try{
        if(n.tagName === 'DIALOG'){ n.close(); return; }
        n.classList.remove('open'); n.classList.remove('show');
        if(shown(n)) n.style.display = 'none'; /* لمن يُظهَر بالسطر وحده: زرّه يكتب display من جديد عند الفتح */
      }catch(e){ __swallow(e, 'tool-dock:hide'); }
    });
  }
  /* how: 'closed' أُغلقت · 'full' إلى ملء الشاشة (تبقى مفتوحة) · 'gone' بطاقتها غادرت الشاشة · 'fail' لم تفتح */
  function release(k, how){
    var L = live[k], T = byK[k];
    if(!L) return;
    delete live[k];
    clearInterval(L.timer);
    if(L.frame){ try{ L.frame.remove(); }catch(e){ __swallow(e, 'tool-dock:frame'); } }
    else {
      var ns = L.homes.map(function(h){ return h.n; });
      home(L);
      if(how !== 'full') shut(T, ns); /* في المهمّة نفسها: لا رسم بين الإرجاع والإغلاق */
      if(how === 'full'){ try{ if(window.omranSwipeBack && typeof window.omranSwipeBack.sync === 'function') window.omranSwipeBack.sync(); }catch(e){ __swallow(e, 'tool-dock:back'); } }
    }
    var w = mounted[L.id];
    if(w) paint(w, how === 'fail' ? 'fail' : 'idle');
  }
  function tick(k){
    var L = live[k], T = byK[k];
    if(!L) return;
    if(!L.host.isConnected){ if(++L.away >= 2) release(k, 'gone'); return; } /* إعادة رسم المحادثة تفصل البطاقة وتعيدها في اللحظة نفسها */
    L.away = 0;
    if(L.frame) return;
    adopt(L, T);
    if(anyShown(T)){ L.seen = true; return; }
    if(L.seen) release(k, 'closed');
    else if(Date.now() - L.t0 > 4000) release(k, 'fail');
  }

  /* ── تشغيل الأداة في بطاقتها ── */
  function go(id){
    var w = mounted[id], c = w && w.__c, T = c && byK[c.k];
    if(!T) return;
    if(!avail(T)){ paint(w, 'fail'); return; }
    if(T.act){ click(T); return; }
    var old = live[T.k];
    if(old && old.id === id) return;
    paint(w, 'live');
    var host = w.querySelector('.omTdHost');
    var L = { id: id, host: host, homes: [], t0: Date.now(), seen: false, away: 0, timer: 0, frame: null, scrolled: [], focus: null };
    try{
      /* الشريط (إغلاق/ملء الشاشة) والأداة معًا في مدى القائمة: حاضنة أطول من القائمة تُخفي الشريط ولا رجعة إليه بالتمرير */
      var list = byId('messages');
      if(list && list.clientHeight > 0) host.style.height = Math.max(360, Math.min(700, list.clientHeight - 56)) + 'px';
      host.addEventListener('scroll', function(e){ var n = e.target; if(!n || n === host || typeof n.scrollTop !== 'number') return; n.__omTdY = n.scrollTop; if(L.scrolled.indexOf(n) < 0) L.scrolled.push(n); }, true);
      host.addEventListener('focusin', function(e){ L.focus = e.target; });
      host.addEventListener('focusout', function(e){ if(L.focus === e.target) L.focus = null; });
    }catch(e){ __swallow(e, 'tool-dock:host'); }
    if(T.url){
      if(old) release(T.k, 'closed');
      var f = L.frame = el('iframe', 'omTdFrame');
      f.setAttribute('allow', 'camera; microphone; display-capture; autoplay; fullscreen; clipboard-write; geolocation');
      f.setAttribute('title', nameOf(T));
      f.src = T.url;
      /* خروج الصفحة إلى التطبيق (زرّ رجوعها، أو طلبها تسجيل الدخول) = «أغلِق البطاقة»: يُمسك قبل أن يُحمَّل التطبيق كلّه داخل الإطار
         (Navigation API)، ومتصفّح بلا هذه الواجهة يُغلق عند وصول التحميل. الخروج بلا استعلام وبلا جلسة = الصفحة تطلب الدخول. */
      var leave = function(ask){ release(T.k, 'closed'); if(ask && !token() && typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); };
      var appPath = function(p){ return p === '/' || p === '/index.html'; };
      f.addEventListener('load', function(){
        try{
          var cw = f.contentWindow;
          if(appPath(cw.location.pathname)){ leave(!cw.location.search); return; }
          if(cw.document && cw.document.getElementById('prompt')){ release(T.k, 'fail'); return; } /* بلا شبكة: عامل الخدمة يردّ هيكل التطبيق مكان الصفحة */
          if(cw.navigation && typeof cw.navigation.addEventListener === 'function') cw.navigation.addEventListener('navigate', function(ev){
            try{
              var u = new URL(ev.destination.url);
              if(u.origin !== location.origin || !appPath(u.pathname)) return;
              if(ev.cancelable) ev.preventDefault();
              setTimeout(function(){ leave(!u.search); }, 0);
            }catch(e){ __swallow(e, 'tool-dock:nav'); }
          });
        }catch(e){ __swallow(e, 'tool-dock:frame-load'); }
      });
      host.appendChild(f);
    } else {
      if(old){
        /* تُسحب من البطاقة الأولى مفتوحة كما هي: عناصرها تُنقل بمراجعها قبل مسح تلك البطاقة (بعد المسح تصير مفصولة ولا يراها المستند) */
        L.homes = old.homes; L.seen = old.seen; old.homes = []; delete live[T.k]; clearInterval(old.timer);
        L.homes.forEach(function(h){ host.appendChild(h.n); });
        var ow = mounted[old.id]; if(ow) paint(ow, 'idle');
      }
      else if(!anyShown(T)) click(T);
      adopt(L, T);
    }
    live[T.k] = L;
    L.timer = setInterval(function(){ tick(T.k); }, 250);
    tick(T.k);
    /* القائمة مُرّرت إلى آخرها والبطاقة شريط صغير؛ الحاضنة أُضيفت تحته خارج الشاشة — تُحضَر ورأسها (الشريط) ظاهر */
    try{ if(live[T.k] === L && typeof w.scrollIntoView === 'function') w.scrollIntoView({ block: 'start' }); }catch(e){ __swallow(e, 'tool-dock:view'); }
  }
  /* إعادة رسم المحادثة تفصل البطاقة وتعيدها: تمرير الأداة وتركيز حقلها يضيعان بالفصل فيُعادان */
  function restore(L){
    try{
      L.scrolled = L.scrolled.filter(function(n){ return L.host.contains(n); });
      L.scrolled.forEach(function(n){ if(n.scrollTop !== n.__omTdY) n.scrollTop = n.__omTdY; });
      var f = L.focus;
      if(f && L.host.contains(f) && typeof f.focus === 'function' && document.activeElement === document.body) f.focus({ preventScroll: true });
    }catch(e){ __swallow(e, 'tool-dock:restore'); }
  }
  function full(id){
    var w = mounted[id], c = w && w.__c, T = c && byK[c.k];
    if(!T) return;
    if(T.url){ release(T.k, 'closed'); click(T); return; }
    if(live[T.k] && live[T.k].id === id) release(T.k, 'full');
  }
  function close(id){
    var w = mounted[id], c = w && w.__c, T = c && byK[c.k];
    if(T && live[T.k] && live[T.k].id === id) release(T.k, 'closed');
  }

  /* الأداة فُتحت من زرّها في شاشة الأدوات وهي في بطاقة: تخرج من البطاقة أوّلًا، ثمّ يفتحها زرّها كعادته */
  document.addEventListener('click', function(e){
    if(selfClick || e.isTrusted === false) return;
    try{
      var b = e.target && e.target.closest ? e.target.closest('button[id]') : null, T = b && byBtn[b.id];
      if(T && live[T.k] && !live[T.k].frame) release(T.k, 'full');
    }catch(err){ __swallow(err, 'tool-dock:tools-click'); }
  }, true);

  /* ── الرسم ── */
  function css(){
    if(styled) return; styled = true;
    var s = document.createElement('style');
    s.id = 'omToolDockCss';
    s.textContent =
      '.omTdCard{width:100%;max-width:100%;margin:2px 0 6px;border:1px solid var(--border,rgba(255,255,255,.12));border-radius:16px;overflow:hidden;background:var(--panel,rgba(255,255,255,.04));}' +
      '.omTdBar{display:flex;align-items:center;gap:8px;padding:8px 10px 8px 12px;min-height:44px;}' +
      '.omTdName{flex:1;min-width:0;font-weight:600;font-size:14px;line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.omTdBtn{flex:none;border:1px solid var(--border,rgba(255,255,255,.14));background:transparent;color:inherit;border-radius:10px;min-height:32px;padding:4px 10px;font:inherit;font-size:12.5px;cursor:pointer;}' +
      '.omTdBtn:hover{background:rgba(127,127,127,.14);}' +
      '.omTdMain{border-color:transparent;background:var(--accent,#7c5cff);color:#fff;font-weight:600;padding:6px 14px;}' +
      '.omTdMain:hover{background:var(--accent,#7c5cff);filter:brightness(1.08);}' +
      '.omTdNote{padding:0 12px 10px;font-size:12.5px;color:var(--muted,#98a0b3);line-height:1.7;}' +
      /* transform: الحاضنة إطار مرجعيّ لكلّ position:fixed داخلها، وطبقة تراصّ مستقلّة — z-index الأداة لا يعلو التطبيق */
      '.omTdHost{position:relative;height:min(700px,78vh);min-height:360px;transform:translateZ(0);overflow:hidden;container-type:inline-size;border-top:1px solid var(--border,rgba(255,255,255,.12));background:var(--bg,#0a0b10);}' +
      /* tokens.css يحشو هذه الأدوات بـ(100vw − 1100px)/2 على الحاسوب: على شاشة ١٩٢٠ يبقى للأداة ٢٦٠ بكسل داخل البطاقة */
      'html:not(.mobile-ui) .omTdHost #portraitStyleModal > div,html:not(.mobile-ui) .omTdHost #designAiModal > div,html:not(.mobile-ui) .omTdHost #fashionAiModal > div,html:not(.mobile-ui) .omTdHost #studioAiModal > div,html:not(.mobile-ui) .omTdHost #constructionModal > div,html:not(.mobile-ui) .omTdHost #religionModal > div,html:not(.mobile-ui) .omTdHost #emailAssistModal > div{padding-left:24px !important;padding-right:24px !important;}' +
      /* صانع الفيديو يصير عمودًا واحدًا بسؤال عرض الشاشة (modules.css: max-width 860px)؛ هنا السؤال عن عرض البطاقة */
      '.omTdHost #videoMakerModal .vmk-studio{max-height:100% !important;}' +
      '@container (max-width:860px){.omTdHost #videoMakerModal .vmk-studio{display:flex !important;flex-direction:column;gap:14px;overflow-y:auto;}.omTdHost #videoMakerModal .vmk-side{position:static;max-height:none;overflow:visible;}.omTdHost #videoMakerModal .vmk-stage{max-width:100% !important;}.omTdHost #videoMakerModal .vmk-cards{grid-template-columns:repeat(2,minmax(0,1fr));}.omTdHost #videoMakerModal .vmk-main{max-height:none;overflow:visible;}}' +
      /* «شاشة السوق» تكبّر المستند كلّه وصفحة الأسهم إلى 100vh: للبطاقة زرّ «ملء الشاشة» */
      '.omTdHost #stocksFullBtn{display:none !important;}' +
      '.omTdOff{display:none !important;}' +
      '.omTdHost > dialog{position:absolute !important;inset:0 !important;margin:0 !important;width:100% !important;max-width:none !important;height:100% !important;max-height:none !important;border:0 !important;border-radius:0 !important;box-sizing:border-box;overflow:auto;}' +
      '.omTdFrame{position:absolute;inset:0;width:100%;height:100%;border:0;background:var(--bg,#0a0b10);}' +
      '.omTdGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;padding:4px 12px 12px;}' +
      '.omTdPick{border:1px solid var(--border,rgba(255,255,255,.14));background:transparent;color:inherit;border-radius:12px;min-height:44px;padding:8px 10px;font:inherit;font-size:13px;line-height:1.5;text-align:start;cursor:pointer;}' +
      '.omTdPick:hover{background:rgba(127,127,127,.14);}' +
      '.msg.omTdMsg{max-width:100% !important;width:100%;align-self:stretch;}' +
      'html:not(.mobile-ui) body #messages > .msg.omTdMsg{margin-inline:max(var(--om-chat-pad,16px),calc((100% - 1080px) / 2)) !important;}' +
      'html.cv-ok .msg.omTdMsg{content-visibility:visible;}' +
      '@media (max-width:640px){.omTdHost{height:82vh;height:82dvh;}.omTdGrid{grid-template-columns:repeat(2,minmax(0,1fr));}}';
    document.head.appendChild(s);
  }
  function button(cls, label, fn){
    var b = el('button', cls, label); b.type = 'button';
    b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); try{ fn(); }catch(err){ __swallow(err, 'tool-dock:btn'); } });
    return b;
  }
  /* mode: idle زرّ «افتح هنا» · live الحاضنة · fail لم تفتح */
  function paint(w, mode){
    var c = w.__c, T = byK[c.k];
    w.textContent = '';
    w.__mode = mode;
    if(c.k === 'menu'){
      w.appendChild(el('div', 'omTdBar')).appendChild(el('div', 'omTdName', tt('tdMenu')));
      var grid = el('div', 'omTdGrid');
      TOOLS.filter(avail).forEach(function(X){ grid.appendChild(button('omTdPick', nameOf(X), function(){ if(!card(X.k)) click(X); })); }); /* ردّ يُكتب الآن: تفتح فوق الشاشة كعادتها */
      w.appendChild(grid);
      tag(w, false);
      return;
    }
    w.classList.toggle('omTdOff', !T || !avail(T)); /* أداة لا يراها هذا الحساب أو هذا الجهاز (وضع المتجر، موقوفة): لا تُعرض باسمها */
    if(!T || !avail(T)) return;
    var bar = el('div', 'omTdBar');
    bar.appendChild(el('div', 'omTdName', nameOf(T)));
    if(mode === 'live'){
      bar.appendChild(button('omTdBtn', tt('tdFull'), function(){ full(c.id); }));
      bar.appendChild(button('omTdBtn', tt('tdClose'), function(){ close(c.id); }));
      w.appendChild(bar);
      w.appendChild(el('div', 'omTdHost'));
    } else {
      bar.appendChild(button('omTdBtn omTdMain', tt(T.act ? 'tdStart' : 'tdOpen'), function(){ go(c.id); }));
      w.appendChild(bar);
      if(mode === 'fail') w.appendChild(el('div', 'omTdNote', tt('tdFail')));
    }
    tag(w, mode === 'live');
  }
  /* فقاعة البطاقة الحيّة تأخذ عرض عمود المحادثة كاملًا (الأدوات صُمّمت لشاشة لا لفقاعة) */
  function tag(w, wide){
    var set = function(){ var m = w.parentNode; if(m && m.classList && m.classList.contains('msg')) m.classList.toggle('omTdMsg', !!wide); };
    set(); setTimeout(set, 0);
  }
  window.omranToolCard = function(c){
    css();
    c = c || {};
    var w = mounted[c.id];
    if(w && w.__lang === tt('tdOpen')){ /* العقدة نفسها: الأداة الحيّة لا تنقطع بإعادة الرسم */
      w.__c = c; tag(w, w.__mode === 'live');
      var T1 = byK[c.k], L1 = T1 && live[T1.k];
      if(L1 && L1.id === c.id && !L1.frame) setTimeout(function(){ restore(L1); }, 0);
      return w;
    }
    if(w){ var T0 = byK[c.k]; if(T0 && live[T0.k] && live[T0.k].id === c.id) release(T0.k, 'closed'); }
    w = mounted[c.id] = el('div', 'omTdCard'); w.setAttribute('data-keep-emoji', '1'); w.__c = c; w.__lang = tt('tdOpen');
    paint(w, 'idle');
    if(auto === c.id){ auto = ''; setTimeout(function(){ go(c.id); }, 0); }
    return w;
  };

  /* ── إضافة البطاقة إلى المحادثة ── */
  function push(k, userText){
    var cur = getCurrent();
    if(!cur){ cur = { id: 'p_' + Date.now(), title: '', messages: [], code: '', codeType: 'html' }; state.projects.push(cur); state.currentId = cur.id; }
    var T = byK[k], id = newId();
    if(userText != null){
      if(cur.messages.length === 0) cur.title = String(userText).slice(0, 30);
      var um = { role: 'user', content: userText }, ed = window.__chatEditRequest;
      if(ed && ed.projectId === cur.id && ed.index >= 0 && ed.index < cur.messages.length) cur.messages.splice(ed.index, cur.messages.length - ed.index, um);
      else cur.messages.push(um);
      window.__chatEditRequest = null;
      try{ if(typeof setChatEditNotice === 'function') setChatEditNotice(false); }catch(e){ __swallow(e, 'tool-dock:edit'); }
    }
    cur.messages.push({ role: 'assistant', _sys: 'tool', content: T ? tt(T.act ? 'tdIntroAct' : 'tdIntro') : '', cards: { kind: 'tool', tool: { id: id, k: k } } });
    cur.updatedAt = Date.now(); cur.lastMsgWasImageEdit = false;
    document.body.classList.remove('omranWelcome');
    try{ var ov = byId('sectionsToolsOverlay'); if(ov) ov.classList.remove('show'); }catch(e){ __swallow(e, 'tool-dock:overlay'); }
    if(T && !T.act) auto = id;
    /* الرسالتان في المحادثة من الآن: عطل في الرسم أو الحفظ لا يعيد الرسالة إلى المسار العاديّ (كانت تُرسل مرّتين) */
    try{
      window.__renderMsgSig = ''; /* تعديل رسالة وإرسالها بنصّها: بصمة الرسم لا تتغيّر فيُتخطّى الرسم والبطاقة الجديدة لا تظهر */
      renderAll(); saveState();
    }catch(e){ __swallow(e, 'tool-dock:render'); }
    if(auto === id && !mounted[id]) auto = ''; /* لم تُرسم (خارج نافذة الرسم): لا تُفتح لاحقًا من غير طلب */
    return id;
  }
  /* ردّ يُكتب الآن في المحادثة المعروضة: إضافة رسالة تعيد رسم القائمة فتمسح فقاعة البثّ وتجعل «إيقاف» يرمي ما كُتب */
  function busy(){ try{ return typeof genAbortController !== 'undefined' && !!genAbortController; }catch(e){ return false; } }
  /* آخر ما قبل هذه الرسالة سؤال من المساعد أو خياراته: كلمة واحدة بعده جواب عليه لا طلب أداة («أيّ مجال يهمّك؟» ← «الأسهم») */
  function answering(cur, end){
    var m = cur && cur.messages ? cur.messages[end - 1] : null;
    if(!m || m.role !== 'assistant' || m._sys) return false;
    var c = String(m.content || '').trim(), last = c.charAt(c.length - 1);
    return last === '?' || last === '؟' || c.indexOf('[[OPT') >= 0 || c.indexOf('[[MULTI') >= 0 || !!(m.cards && m.cards.chips && m.cards.chips.length);
  }
  /* من زرّ أو ملاحظة أو مسار في الإرسال (userText: رسالة المستخدم التي طلبتها، إن وُجدت). true = وُضعت البطاقة */
  function card(k, userText){
    var T = byK[k];
    if(k !== 'menu' && (!T || !avail(T))) return false;
    if(busy()) return false;
    try{ push(k, userText == null || userText === '' ? null : String(userText)); return true; }catch(e){ __swallow(e, 'tool-dock:card'); return false; }
  }
  /* بوّابة الإرسال (app-09، قبل مصنّف الوسائط): true = الرسالة طلب أداة ووُضعت بطاقتها */
  function send(text){
    var q = parse(text), k = q ? q.k : '';
    if(!k) return false;
    try{
      if(k !== 'menu' && !avail(byK[k])) return false; /* موقوفة أو مخفيّة: المحادثة تجيب كما كانت */
      if(typeof pendingAttachments !== 'undefined' && pendingAttachments && pendingAttachments.length) return false;
      /* أيّ وضع اختاره المستخدم (بحث الويب، التفكير، التعلّم، الصور، الكود) والوكيل: رسالته لذلك الوضع */
      if(window.__omMode || window.__agentModeOn === true) return false;
      var cur = getCurrent(), ed = window.__chatEditRequest, end = cur ? cur.messages.length : 0;
      if(cur && ed && ed.projectId === cur.id && ed.index >= 0 && ed.index < cur.messages.length){
        /* تعديل أو إعادة توليد: يبقى في المحادثة ما لم يكن الدور نفسه طلب أداة (بعده بطاقتها) — دور عاديّ بصورته لا يُستبدل ببطاقة */
        var was = cur.messages[ed.index], nxt = cur.messages[ed.index + 1];
        if((was && was.attachments && was.attachments.length) || !(nxt && nxt.cards && nxt.cards.kind === 'tool')) return false;
        end = ed.index;
      }
      if(!q.verb && answering(cur, end)) return false;
    }catch(e){ __swallow(e, 'tool-dock:gate'); return false; }
    try{ push(k, text); }catch(e){ __swallow(e, 'tool-dock:send'); }
    try{ var p = byId('prompt'); if(p) p.value = ''; if(window.__promptAutoGrow) window.__promptAutoGrow(); }catch(e){ __swallow(e, 'tool-dock:grow'); }
    return true;
  }
  window.omranToolSend = send;
  /* الملاحظة تحت الردّ وقائمة القدرات (app-04/app-05) وطلب الفيديو (app-09): تفتح الأداة هنا بدل شاشتها. تأخذ معرّف الزرّ */
  window.omranToolInChat = function(btnId, userText){ var T = byBtn[btnId]; return !!T && card(T.k, userText); };

  /* تلميح تحت الردّ لأدوات أكثر: نفس آليّة APP_CAPABILITIES القائمة، بالأدوات الظاهرة وحدها */
  try{
    if(typeof APP_CAPABILITIES !== 'undefined' && Array.isArray(APP_CAPABILITIES)){
      TOOLS.forEach(function(T){
        if(!T.kw || !avail(T) || APP_CAPABILITIES.some(function(c){ return c.id === T.btn; })) return;
        APP_CAPABILITIES.push({ id: T.btn, icon: '', key: T.name, get ar(){ return nameOf(T); }, get en(){ return nameOf(T); }, kw: T.kw }); /* الاسم بلغة الواجهة لحظة العرض */
      });
    }
  }catch(e){ __swallow(e, 'tool-dock:caps'); }

  window.__omranToolDock = { ask: ask, parse: parse, norm: norm, tools: TOOLS, avail: avail, live: live, go: go, card: card }; // للاختبار
})();
