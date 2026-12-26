// 🩺 Self-diagnosis: the app reports its own JS errors to the server so the
// health monitor can detect and fix them automatically.
/* v-cv-webkit: بوابة content-visibility — سفاري وكل متصفحات iOS (محرك WebKit)
   لا يرسم العناصر المؤجّلة أبدًا فتسوّد المحادثة (حريق ٢٨ أغسطس، ٣ هواتف).
   الصنف cv-ok يوضع فقط على كروميوم/فايرفوكس الحقيقيين؛ بدونه قاعدة
   html.cv-ok .msg في tokens.css لا تنطبق ويرجع الرسم التقليدي الآمن. */
(function(){
  try{
    var ua = navigator.userAgent || '';
    if(/Chrome\/\d+/.test(ua) || /Firefox\/\d+/.test(ua)){
      document.documentElement.classList.add('cv-ok');
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:13'); /* guard-ok: بلا الصنف يبقى الرسم التقليدي — آمن دائمًا */ }
})();
/* v-store-safe: رفض AppGallery (قاعدة 11.4 — عملات أجنبية وكريبتو تتطلب
   حساب شركة وتراخيص). حزمة متجر هواوي تدخل برابط ?store=huawei فتُخفى
   كل الواجهات المالية (شريط الأسهم، سوق الأسهم، المحفظة) — العلامة تُحفظ
   فتبقى بعد أول فتحة، والويب ومتاجر أخرى بلا أي تغيير. */
(function(){
  try{
    var sp = new URLSearchParams(location.search).get('store');
    /* v-store-flag-session (بلاغ المالك ١٨ سبتمبر «حذفت الأسهم كاملة» و«شريط الأسهم ما يفتح»):
       العلم كان يُحفظ في localStorage فيلتصق بالمتصفّح العاديّ بعد أيّ فتحة لرابط ?store=huawei
       (تجربة المالك للحزمة) ويخفي الأسهم والشريط إلى الأبد بينما سهم الطيّ يبقى ظاهرًا. الآن يُحفظ في
       sessionStorage: يدوم طوال جلسة التبويب أو الحزمة (وحزمة المتجر تنطلق دائمًا برابط يحمل العلم)
       ويزول بإغلاقها. علم قديم عالق في localStorage يُمسح مرّة واحدة فيتعافى المتصفّح المتأثّر. */
    if(sp) sessionStorage.setItem('aiapp_store', String(sp).slice(0, 20));
    try{ localStorage.removeItem('aiapp_store'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:28'); /* guard-ok */ }
    if((sessionStorage.getItem('aiapp_store') || '') === 'huawei'){
      document.documentElement.classList.add('store-safe');
      /* v-hw-nomarkets (رفض هواوي ٢٩ سبتمبر بقاعدة 11.4 «عملات أجنبيّة وكريبتو» — بعد v-store-safe-revert؛ قرار المالك
         ٢ أكتوبر: «شيلها من هواوي فقط وخلّها لي المالك والتطبيقات الأخرى»): داخل حزمة هواوي تُخفى الأسواق كلّها (شريط
         الأسهم وزرّه، سوق الأسهم بقسم العملات، بطاقة «عن») لكلّ حساب غير المالك — المراجع لا يراها. الموقع والمتاجر
         الأخرى وحساب المالك بلا تغيير، وsticker الطيّ لا يُحذف (قرار مالك) بل يُخفى مع شريطه. */
      try{
        var __u = String(sessionStorage.getItem('aiapp_username') || localStorage.getItem('aiapp_username') || '').trim().toLowerCase();
        if(__u !== 'omran'){
          document.documentElement.classList.add('store-nomarkets');
          var __st = document.createElement('style');
          __st.id = 'hwNoMarketsCss';
          __st.textContent = 'html.store-nomarkets #stockTicker, html.store-nomarkets #stockTickerToggle, html.store-nomarkets #btnStocks, html.store-nomarkets #stocksModal, html.store-nomarkets #aboutStocksCard{display:none !important;}';
          (document.head || document.documentElement).appendChild(__st);
        }
      }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:44'); /* guard-ok: بلا الإخفاء تبقى النسخة الكاملة */ }
      /* v-store-twa (رفض هواوي 4.1 مرة ثانية — 1.3.9): مدخل المتجر يحمل بيان
         الحزمة الخاص به (manifest-huawei.json: start_url = /?store=huawei) حتى
         يبقى العلم بعد التثبيت من المتصفح ويقرأه مولّد الحزمة من الصفحة نفسها. */
      var __ml = document.querySelector('link[rel="manifest"]');
      if(__ml) __ml.setAttribute('href', '/manifest-huawei.json');
      /* v-store-showcase (رفض هواوي 4.1 «ميزة واحدة»): المراجع فتح التطبيق فرأى
         شاشة محادثة فقط. في تشغيل حزمة المتجر يُفتح مربع الأدوات تلقائيًّا
         فيرى الأدوات (صور، فيديو، تعليم، قبلة…) من أول ثانية.
         v-hw-tools-home (رفض هواوي الثالث ٢٨ أكتوبر؛ المالك «ابدأ»): مربّع الأدوات شاشة البداية في كلّ فتح للتطبيق، لا مرّة
         في عمر الجهاز — المراجع يعيد الحزمة نفسها على الهاتف نفسه فكان يفتح على محادثة فارغة («نوع محتوى واحد»). مرّة لكلّ فتح
         (sessionStorage يبقى مع التحديث داخل الفتح نفسه)، وإن كانت المحادثة الحاليّة بعد القديمة ينتظر المحادثة الجديدة الفارغة
         التي يفتحها app-22 مع كلّ فتح (حتّى ١٢ ث، بعد شبكة أمان التحميل ١٠ ث) بدل أن يتركه. ومن بدأ يكتب لا يُغطّى. */
      if(!sessionStorage.getItem('aiapp_store_tour_s')){
        /* v-hw-tour-phone (المالك ٦ نوفمبر: «فقط في الهواوي تخليها عادي، اذا في الهواتف الاندرويد لا تخليها»): الحزمة نفسها
           (?store=huawei) تُثبَّت على أيّ أندرويد، فكان كلّ هاتف يفتح على الأدوات. الجولة لهاتف هواوي وحده: جسر الحزمة يعرف
           الصانع (OmranRender.mode() = «gpu» خارج هواوي — Build.MANUFACTURER في MahaWebViewFallbackActivity)، وبلا جسر (TWA في
           كروم) هويّة أندرويد بلا HUAWEI/HarmonyOS/HMSCore = هاتف آخر. غير أندرويد (معاينة المتصفّح ولقطات المتجر) كما كان. */
        var __hwPhone = function(){
          try{
            var R = window.OmranRender;
            if(R && typeof R.mode === 'function') return R.mode() !== 'gpu';
            var ua = String((window.navigator && window.navigator.userAgent) || '');
            return !/Android/i.test(ua) || /HUAWEI|HarmonyOS|HMSCore/i.test(ua);
          }catch(e){ return true; /* guard-ok — بلا كشف يبقى السلوك القديم */ }
        };
        var __tourTries = 0;
        var __openTour = function(){
          try{
            if(!__hwPhone()){ sessionStorage.setItem('aiapp_store_tour_s', '1'); return; } /* v-hw-tour-phone: أندرويد غير هواوي يفتح على المحادثة */
            /* بدأ يكتب في المحادثة (تركيز أو نصّ في الصندوق — قاعدة app-22 نفسها): لا يُغطّى ولا يعود في هذا الفتح */
            var pr = document.getElementById('prompt');
            if(pr && (document.activeElement === pr || String(pr.value || '').trim())){ sessionStorage.setItem('aiapp_store_tour_s', '1'); return; }
            var cur = (typeof getCurrent === 'function') ? getCurrent() : null;
            var o = document.getElementById('sectionsToolsOverlay');
            /* بلا محادثة حاليّة قبل تحميل المحفوظة = لم يُعرف بعد (إقلاع IndexedDB يغلق المربّع لو فُتح الآن) */
            var busy = cur ? (Array.isArray(cur.messages) && cur.messages.length > 0) : !window.__localChatsLoaded;
            if(!o || busy){ if(++__tourTries < 30) setTimeout(__openTour, 400); return; }
            /* إشعار «جلسة جديدة» من app-22 (عربيّ/إنجليزيّ فقط) لا يبقى فوق شاشة الأدوات */
            var __toast = document.getElementById('sessToast');
            if(__toast) __toast.remove();
            o.classList.add('show');
            sessionStorage.setItem('aiapp_store_tour_s', '1');
          }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:87'); /* guard-ok */ }
        };
        if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(__openTour, 1800); });
        else setTimeout(__openTour, 1800);
      }
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:93'); /* guard-ok: بلا العلامة تبقى النسخة الكاملة */ }
})();
/* v-sat-revert (لقطة Asma ٢٨ أغسطس): افتراض v-sat-measure كان خاطئًا —
   innerHeight أقل من ارتفاع الشاشة بسبب حاشية «القاع» (شريط الهوم)، فصفّرنا
   حاشية «القمة» غلطًا وطلع الشعار تحت الساعة (بلا كيبورد إطلاقًا — حالة
   ساكنة لا تصلها ملاءمة v644/v645 لأنها تعمل فقط والمنفذ منزاح/الكيبورد
   مفتوح). لا يوجد API يميّز إزاحة القمة عن القاع، فالحاشية ترجع env()
   دائمًا (بسقف 62px في CSS) كما كانت طوال عمر التطبيق قبل اليوم. */
(function(){
  try{ document.documentElement.style.setProperty('--omran-sat', 'env(safe-area-inset-top, 0px)'); }
  catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:103'); /* guard-ok: CSS يملك نفس القيمة احتياطيًا في var() */ }
})();
/* v-diag-ua (تدقيق ١٨–١٩ أكتوبر، لوحة ?diag=2): فحص /Safari/ كان يعدّ كروم سفاري — كروم أندرويد وويندوز يحملان «Safari/537.36».
   مصنّف واحد للموضعين: سفاري الحقيقيّ وحده يحمل Version/… Safari/ بلا اسم متصفّح آخر؛ غلاف WebView بلا Safari أصلًا. */
window.__omranIsSafariUA = function(ua){
  ua = String(ua || '');
  return /Version\/[\d.]+.*Safari\//.test(ua) && !/(Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\/|OPiOS|OPR\/|Android)/.test(ua);
};
/* v-diag-pill (مؤقت — يطفئ نفسه بعد 2026-09-05): حبة تشخيص صغيرة على آيفون
   فقط تعرض أرقام المنفذ حيّة سبع دقائق من الإقلاع (v643: تكفي لدخول المحادثة) (تُقفل باللمس).
   لقطة شاشة واحدة معها تحسم مصدر الفراغ فوق الهيدر: تمرير؟ حاشية env؟
   أم إزاحة أصلية من الغلاف لا تراها JS أصلًا (كل الأرقام سليمة والفراغ
   ظاهر بالصورة = إزاحة contentInset أصلية، وعلاجها في الغلاف لا الويب). */
(function diagPill(){
  try{
    if(!/iPad|iPhone|iPod/.test(navigator.userAgent || '')) return;
    if(Date.now() > 1788566400000 /* 2026-09-05 UTC */) return;
    /* v646: بوابة صريحة — لا تظهر إلا بطلب (…/?diag=1).
       v647: غلاف المتجر لا يستطيع كتابة رابط أصلًا — بوابة ثانية من داخل
       التطبيق: ٥ نقرات متتالية (خلال ٢.٥ ثانية) على خلفية الهيدر (وليس
       الشعار — نقرته ريلود) تفتح الحبة فورًا وتثبتها لبقية الجلسة. */
    var tapAllowed = false;
    try{ tapAllowed = sessionStorage.getItem('omranDiagTap') === '1'; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:125'); /* guard-ok: بلا تخزين تكفي النقرات مجددًا */ }
    var urlAllowed = /[?&#]diag=1(?:[&#]|$)/.test(location.search + location.hash);
    var start = function(){
      try{
        if(document.getElementById('omranDiagPill')) return;
        var d = document.createElement('div');
        d.id = 'omranDiagPill';
        d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:2147483645;background:rgba(8,14,28,.88);border:1px solid rgba(212,175,55,.5);color:#ffe9a8;font:10.5px/1.6 -apple-system,Menlo,monospace;padding:7px 10px;border-radius:12px;direction:ltr;text-align:left;white-space:pre-wrap;word-break:break-all;pointer-events:auto;';
        d.addEventListener('click', function(){ try{ d.remove(); clearInterval(t); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:133'); /* guard-ok: إغلاق الحبة لا يفشل بصوت */ } });
        var probe = document.createElement('div');
        probe.style.cssText = 'position:fixed;top:0;left:-9999px;padding-top:env(safe-area-inset-top,0px);visibility:hidden;';
        document.body.appendChild(probe);
        var bsrc = ''; try{ bsrc = (document.querySelector('script[src*="app.bundle.js"]') || {}).src || ''; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:137'); /* guard-ok: زينة تشخيصية */ }
        var build = (bsrc.match(/v=([0-9a-f]+)/) || [])[1] || '?';
        var mxEnv = 0, mxHd = 0;
        var cssv = function(n){ try{ return ((document.querySelector('link[href*="' + n + '.css"]') || {}).href || '').replace(/^.*v=/, '') || '?'; }catch(e){ return '?'; } };
        var upd = function(){
          try{
            var h = document.querySelector('header');
            var hr = h ? h.getBoundingClientRect() : null;
            var vv = window.visualViewport;
            var sat = '';
            try{ sat = getComputedStyle(document.documentElement).getPropertyValue('--omran-sat').trim(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:147'); /* guard-ok: زينة تشخيصية */ }
            var envNow = Math.round(parseFloat(getComputedStyle(probe).paddingTop) || 0);
            if(envNow > mxEnv) mxEnv = envNow;
            if(hr && Math.round(hr.top) > mxHd) mxHd = Math.round(hr.top);
            var pwa = false;
            try{ pwa = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:152'); /* guard-ok: زينة تشخيصية */ }
            var bd = '—';
            try{ bd = Math.round(document.body.getBoundingClientRect().top) + (getComputedStyle(document.body).position || '?').charAt(0); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:154'); /* guard-ok: زينة تشخيصية */ }
            d.textContent = '🩺 صوّر الشاشة كاملة مع هذا الصندوق\n'
              + 'b:' + build + ' css:' + cssv('tokens') + '/' + cssv('redesign')
              + ' sw:' + ((navigator.serviceWorker && navigator.serviceWorker.controller) ? 1 : 0)
              + ' ' + (pwa ? 'pwa' : 'br')
              + ' ua:' + (window.__omranIsSafariUA(navigator.userAgent) ? 'saf' : 'wrap') + '\n'
              + 'env:' + envNow + '/' + mxEnv + ' sat:' + (sat || '—')
              + ' vt:' + (document.documentElement.style.getPropertyValue('--vv-top') || '—')
              + ' ih:' + window.innerHeight + ' sc:' + screen.height
              + ' vv:' + (vv ? Math.round(vv.height) + '/' + Math.round(vv.offsetTop) + '/' + Math.round(vv.pageTop) : '—') + '\n'
              + 'sy:' + Math.round(window.scrollY) + ' de:' + Math.round(document.documentElement.scrollTop)
              + ' bd:' + bd
              + ' hd:' + (hr ? Math.round(hr.top) + '/' + Math.round(hr.height) : '—') + ' mx:' + mxHd
              + ' hp:' + (h ? Math.round(parseFloat(getComputedStyle(h).paddingTop) || 0) : '—');
          }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:168'); /* guard-ok */ }
        };
        var t = setInterval(upd, 1000);
        upd();
        (document.body || document.documentElement).appendChild(d);
        setTimeout(function(){ try{ d.remove(); probe.remove(); clearInterval(t); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:173'); /* guard-ok: تنظيف الحبة ترف */ } }, 420000);
      }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:174'); /* guard-ok: الحبة ترف تشخيصي */ }
    };
    if(urlAllowed || tapAllowed){
      if(document.body) setTimeout(start, 2500);
      else window.addEventListener('DOMContentLoaded', function(){ setTimeout(start, 2500); });
    }
    /* v647: عدّاد النقرات الخمس على خلفية الهيدر — يتجاهل الشعار (ريلود)
       والأزرار، ويعمل حتى في الحالة المنزاحة لأنه لا يعتمد على موضع مرئي. */
    var taps = [];
    document.addEventListener('click', function(e){
      try{
        if(!e.target || !e.target.closest) return;
        if(!e.target.closest('header')) return;
        if(e.target.closest('h1, button, a, input, select, textarea')) return;
        var now = Date.now();
        taps.push(now);
        while(taps.length && now - taps[0] > 2500) taps.shift();
        if(taps.length >= 5){
          taps = [];
          try{ sessionStorage.setItem('omranDiagTap', '1'); }catch(err){ typeof __swallow === 'function' && __swallow(err, 'selfdiag:193'); /* guard-ok: بلا تخزين تعمل هذه الجلسة فقط */ }
          start();
        }
      }catch(err){ typeof __swallow === 'function' && __swallow(err, 'selfdiag:196'); /* guard-ok: العدّاد ترف تشخيصي */ }
    }, true);
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:198'); /* guard-ok */ }
})();
/* v-err-build (تنبيه المالك ٢٣ سبتمبر بأخطاء منها «Unexpected token» من نسخة أُصلحت):
   سجلّ الأخطاء لا ينتهي — خطأ النسخة المكسورة يبقى ينذر المالك بعد إصلاحه. كلّ بلاغ
   يحمل بصمة الحزمة التي وقع فيها، وتنبيه المالك يعرض أخطاء النسخة الحاليّة فقط
   (والقديمة بلا بصمة ما دامت آخر مرّة رُئيت فيها خلال ٢٤ ساعة). */
window.__omranBuild = function(){
  try{ return ((document.querySelector('script[src*="app.bundle.js"]') || {}).src || '').match(/v=([0-9a-f]+)/)[1] || ''; }
  catch(e){ return ''; /* guard-ok: بلا بصمة يُعامَل البلاغ بعمره */ }
};
window.__omranErrLive = function(e, build, now){
  if(!e) return false;
  if(e.build) return !build || e.build === build;
  var t = Date.parse(e.lastSeen || e.firstSeen || '');
  return !isNaN(t) && (now - t) < 24 * 3600 * 1000;
};
(function(){
  var reported = {};
  function report(msg, src, line, col, stack){
    try{
      msg = String(msg || '');
      if(!msg) return;
      var sig = msg + '|' + line;
      if(reported[sig]) return; // once per session per error
      reported[sig] = 1;
      fetch('/api/system?action=client-errors', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          message: msg, source: String(src || ''), line: line || 0, col: col || 0,
          stack: String(stack || '').slice(0, 1500),
          url: location.pathname, ua: navigator.userAgent, build: window.__omranBuild()
        })
      }).catch(function(){}); // guard-ok: مُبلِّغ الأخطاء لا يُبلّغ عن فشل إبلاغه — وإلّا صار الإبلاغ سببًا لإبلاغ جديد (حلقة لا تنتهي)
    }catch(e){ __swallow(e, "misc:index#6"); }
  }
  // v-err-banner: على الجوال يظهر الخطأ الأول شريطًا أحمر مع رقم البنية —
  // لقطة شاشة واحدة من المستخدم تكشف العطل بدل التخمين عن بُعد.
  function showBanner(msg, src, line){
    try{
      if(document.getElementById('omranErrBanner')) return;
      if(!document.documentElement.classList.contains('mobile-ui')) return;
      // ضجيج لا يستحق شريطًا: أخطاء سكربتات خارجية مبهمة (Script error) وأعطال
      // الشبكة والإضافات — نفس فلتر الخادم، فلا إنذارات كاذبة على شاشة المستخدم.
      if(/Script error\.?$|Failed to fetch|NetworkError|Load failed|ResizeObserver|extension/i.test(String(msg || ''))) return;
      var bsrc = ''; try{ bsrc = (document.querySelector('script[src*="app.bundle.js"]') || {}).src || ''; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:242'); /* guard-ok: رقم البنية زينة تشخيصية */ }
      var build = (bsrc.match(/v=([0-9a-f]+)/) || [])[1] || '؟';
      var d = document.createElement('div');
      d.id = 'omranErrBanner';
      d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#7f1d1d;color:#fff;font:12px/1.7 -apple-system,Tahoma,sans-serif;padding:calc(8px + env(safe-area-inset-top,0px)) 14px 8px;direction:rtl;text-align:right;word-break:break-word;';
      d.textContent = '⚠️ خطأ تقني (بنية ' + build + '): ' + String(msg || '').slice(0, 150)
        + ' — ' + String(src || '').split('/').pop().split('?')[0].slice(0, 40) + ':' + (line || 0)
        + ' · صوّر هذا الشريط وأرسله، واضغط عليه للإغلاق';
      d.onclick = function(){ try{ d.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:250'); /* guard-ok: إغلاق الشريط لا يفشل بصوت */ } };
      var mount = function(){ try{ (document.body || document.documentElement).appendChild(d); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:251'); /* guard-ok: إن تعذّر العرض يبقى الإبلاغ للخادم */ } };
      if(document.body) mount(); else window.addEventListener('DOMContentLoaded', mount);
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:253'); /* الشريط ترف تشخيصي — لا يُسقط المُبلِّغ */ }
  }
  window.addEventListener('error', function(e){
    report(e.message, e.filename, e.lineno, e.colno, e.error && e.error.stack);
    showBanner(e.message, e.filename, e.lineno);
  });
  window.addEventListener('unhandledrejection', function(e){
    var r = e.reason;
    report((r && r.message) || String(r), '', 0, 0, r && r.stack);
  });

  /* v-mem-probe (المالك ٢٣ سبتمبر «بعده في تشويش» — لقطات من أندرويد كبير: الصور خضراء مشوّشة، والأيقونات لا تُرسم
     حتّى في محادثة فارغة، ونصوص الإعدادات مخدوشة): عطل ذاكرة رسم لا يُعاد إنتاجه في المحاكي (بلا معالج رسوم).
     بدل التخمين: جهاز المالك وحده يرسل أرقامه الحقيقيّة إلى سجلّ الأخطاء الذي تعرضه «فحص النظام» — ذاكرة JS، ذاكرة
     الجهاز، الشاشة، الصور المفكوكة (الظاهرة والكلّ)، صور المحادثات في الذاكرة، عدد العناصر. بعد ٢٠ث ودقيقتين وخمس. */
  (function memProbe(){
    function ownerNow(){
      try{ var u = (window.authGet && window.authGet('aiapp_username')) || localStorage.getItem('aiapp_username') || ''; return String(u).trim().toLowerCase() === 'omran'; }
      catch(e){ return false; }
    }
    function sample(tag){
      try{
        if(!ownerNow()) return;
        var MB = function(n){ return Math.round(n / 1048576); };
        var pm = performance && performance.memory;
        var heap = pm ? (MB(pm.usedJSHeapSize) + '/' + MB(pm.jsHeapSizeLimit) + 'MB') : '؟';
        var vis = 0, visMB = 0, all = 0, allMB = 0;
        /* v-mem-hosts (المالك ٢٤ سبتمبر: «نفس المشكلة»): الأرقام وحدها قالت «٣٢ صورة مخفيّة
           تحمل ١٥١ م.ب» ولم تقل **أين** — فذهبت جولة أخرى في التخمين. الآن يسمّي المسبار
           الحاويات المخفيّة الأثقل بأسمائها، فتكفي لقطة واحدة لتحديد الجذر بلا تخمين. */
        var hosts = {};
        var imgs = document.images;
        for(var i = 0; i < imgs.length; i++){
          var im = imgs[i]; if(!im.naturalWidth) continue;
          var px = im.naturalWidth * im.naturalHeight * 4;
          all++; allMB += px;
          if(im.offsetParent){ vis++; visMB += px; continue; }
          var host = '?', e = im.parentElement, n = 0;
          while(e && n < 14){
            if(e.id){ host = '#' + e.id; break; }
            e = e.parentElement; n++;
          }
          var h = hosts[host] || (hosts[host] = { n: 0, px: 0 });
          h.n++; h.px += px;
        }
        var top = Object.keys(hosts).sort(function(a, b){ return hosts[b].px - hosts[a].px; }).slice(0, 3)
          .map(function(k){ return k + ' ' + MB(hosts[k].px) + 'MB×' + hosts[k].n; }).join(' · ');
        var st = 0, stN = 0;
        try{
          (window.__omrS && window.__omrS.projects || []).forEach(function(p){ (p && p.messages || []).forEach(function(m){
            (m && m.attachments || []).concat(m && m.apiImages || []).forEach(function(a){ var L = (a && typeof a.dataUrl === 'string') ? a.dataUrl.length : 0; if(L > 20000){ st += L; stN++; } });
          }); });
        }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:305'); /* guard-ok: الحالة لم تجهز بعد */ }
        report('v-mem-probe ' + tag + ': heap ' + heap + ' · جهاز ' + (navigator.deviceMemory || '؟') + 'GB · شاشة '
          + window.innerWidth + 'x' + window.innerHeight + '@' + (Math.round((window.devicePixelRatio || 1) * 100) / 100)
          + ' · صور ظاهرة ' + vis + ' (' + MB(visMB) + 'MB) كلّ ' + all + ' (' + MB(allMB) + 'MB)'
          + (top ? ' · أثقل المخفيّ: ' + top : '')
          /* v-sys-recolor: هل يعيد النظام تلوين ما نرسمه؟ إعلان color-scheme المحسوب يثبت أنّ
             الإصلاح وصل، وبقيّة الاستعلامات تكشف تغميقًا قسريًّا أو إعداد إمكانيّة وصول —
             وهو ما يفسّر أيقونة ممتلئة ونصًّا سليمًا بجانبها بلا أيّ علاقة بالذاكرة. */
          + ' · نظام: ' + (function(){
              var q = function(m){ try{ return matchMedia(m).matches; }catch(e){ return false; } };
              var out = [];
              try{ out.push('scheme=' + (getComputedStyle(document.documentElement).colorScheme || '?')); }
              catch(e){ out.push('scheme=?'); }
              out.push('sysDark=' + (q('(prefers-color-scheme: dark)') ? 'نعم' : 'لا'));
              if(q('(forced-colors: active)')) out.push('ألوان مفروضة!');
              if(q('(inverted-colors: inverted)')) out.push('ألوان معكوسة!');
              if(q('(prefers-contrast: more)')) out.push('تباين عالٍ!');
              if(q('(prefers-reduced-transparency: reduce)')) out.push('شفافيّة مخفّضة');
              /* v-cpu-raster: وضع الرسم من الغلاف (cpu / gpu-video / gpu). بلا WebGL هنا عمدًا
                 (v-mem-probe: المسبار لا يضيف حِملًا على معالج رسوم معطوب). اسم المعالج في /gpu-test.html. */
              try{ out.push('رسم=' + (window.OmranRender && window.OmranRender.mode ? window.OmranRender.mode() : 'بلا-جسر')); }
              catch(e){ out.push('رسم=?'); }
              return out.join(' ');
            })()
          + ' · صور بالذاكرة ' + stN + ' (' + MB(st) + 'MB نصّ) · عناصر ' + document.getElementsByTagName('*').length
          + ' · ' + (document.documentElement.classList.contains('omAndroid') ? 'omAndroid' : 'غير أندرويد'), 'selfdiag.js', 0, 0, '');
      }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:331'); /* guard-ok: المسبار ترف تشخيصيّ */ }
    }
    [[20000, '٢٠ث'], [120000, 'دقيقتان'], [300000, '٥ دقائق']].forEach(function(x){ setTimeout(function(){ sample(x[1]); }, x[0]); });
  })();

  // v-diag-nav: وضع تشخيص حي للتبويبات — يعمل فقط عند فتح الرابط بـ ?diag=1
  // يعرض: البنية، بيئة التشغيل، ماذا يغطي كل تبويب، وعدّادًا حيًّا للمسات
  // واصلة فعلًا لكل زر. لقطة شاشة واحدة تحسم مكان العطل.
  function diagPanel(){
    try{
      var lines = [];
      var bsrc = ''; try{ bsrc = (document.querySelector('script[src*="app.bundle.js"]') || {}).src || ''; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:342'); /* guard-ok: زينة */ }
      lines.push('بنية: ' + ((bsrc.match(/v=([0-9a-f]+)/) || [])[1] || '؟')
        + ' · مثبّت: ' + (navigator.standalone === true ? 'نعم' : 'لا')
        + ' · شاشة: ' + window.innerWidth + 'x' + window.innerHeight
        + (window.visualViewport ? ' · مرئي: ' + Math.round(window.visualViewport.height) + '+' + Math.round(window.visualViewport.offsetTop) : ''));
      var ua = navigator.userAgent || '';
      var m = ua.match(/iPhone OS [\d_]+|Android [\d.]+/);
      lines.push('نظام: ' + (m ? m[0] : ua.slice(0, 50)) + (window.__omranIsSafariUA(ua) ? ' سفاري' : ' متصفح آخر/غلاف'));
      var nav = document.getElementById('omranBottomNav');
      if(!nav){ lines.push('⚠️ شريط التبويبات غير موجود في الصفحة!'); }
      else{
        var nr = nav.getBoundingClientRect();
        lines.push('الشريط: قاعه عند ' + Math.round(nr.bottom) + ' / نافذة ' + window.innerHeight + ' · طبقة ' + getComputedStyle(nav).zIndex);
        var tabs = nav.querySelectorAll('.omNavBtn');
        for(var i = 0; i < tabs.length; i++){
          var b = tabs[i], r = b.getBoundingClientRect();
          var el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          var name = el ? (el.id || String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : (el.className || '')).slice(0, 22) || el.tagName) : 'لا شيء';
          var ok = el && (b === el || b.contains(el));
          lines.push((ok ? '✓ ' : '✗ غطاء! ') + b.textContent.trim() + ' ← ' + name);
        }
      }
      var d = document.createElement('div');
      d.id = 'omranDiagPanel';
      d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#0b2a4a;color:#fff;font:12px/1.8 -apple-system,Tahoma,sans-serif;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 10px;direction:rtl;text-align:right;white-space:pre-wrap;word-break:break-word;';
      var counts = document.createElement('div');
      counts.style.cssText = 'margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.3);font-weight:bold;';
      counts.textContent = '👇 الحين اضغط كل تبويب تحت مرة وحدة ثم صوّر الشاشة';
      d.textContent = lines.join('\n');
      d.appendChild(counts);
      (document.body || document.documentElement).appendChild(d);
      // عدّاد حي: أي لمسة/نقرة تصل فعلًا لأي تبويب تُطبع هنا فورًا
      var got = {};
      function bump(kind, label){
        got[label] = got[label] || {};
        got[label][kind] = (got[label][kind] || 0) + 1;
        var out = [];
        for(var k in got){ out.push(k + '(' + Object.keys(got[k]).map(function(x){ return x + got[k][x]; }).join(' ') + ')'); }
        counts.textContent = '✋ وصل: ' + out.join(' · ') + ' — صوّر الشاشة الآن';
      }
      document.querySelectorAll('#omranBottomNav .omNavBtn').forEach(function(b){
        var label = b.textContent.trim().slice(0, 10);
        ['touchstart', 'click'].forEach(function(t){
          b.addEventListener(t, function(){ bump(t === 'touchstart' ? 'لمس' : 'نقر', label); }, true);
        });
      });
      // ولو لمس مكان الشريط بلا وصول للزر — نلتقطه من الوثيقة ونبيّن أين ذهب
      document.addEventListener('touchstart', function(e){
        try{
          var t = e.touches[0]; if(!t) return;
          var nav2 = document.getElementById('omranBottomNav'); if(!nav2) return;
          var rr = nav2.getBoundingClientRect();
          if(t.clientY < rr.top) return;
          var el = document.elementFromPoint(t.clientX, t.clientY);
          if(el && el.closest && el.closest('.omNavBtn')) return;
          counts.textContent = '⚠️ لمسة على منطقة الشريط ذهبت إلى: ' + (el ? (el.id || String(el.className).slice(0, 25) || el.tagName) : 'خارج الصفحة') + ' — صوّر الشاشة';
        }catch(err){ typeof __swallow === 'function' && __swallow(err, 'selfdiag:398'); /* guard-ok: التشخيص لا يعطّل */ }
      }, true);
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:400'); /* guard-ok: لوحة التشخيص ترف — لا تُسقط الصفحة */ }
  }
  // v-boot-watchdog3: التحديث اليومي كان يترك أول فتحة على الآيفون نصف نسخة
  // قديمة عالقة — وأمر إعادة التحميل من عامل الخدمة (client.navigate) لا يدعمه
  // سفاري iOS أصلًا. القناة البديلة: العامل الجديد يرسل رسالة، وهذا الملف
  // (يُحمَّل مبكرًا حتى في صفحة معطوبة) يعيد التحميل فورًا عند استلامها.
  try{
    if(navigator.serviceWorker){
      var __swReloadedAt = 0;
      navigator.serviceWorker.addEventListener('message', function(ev){
        try{
          if(!ev.data || ev.data.type !== 'omran-reload') return;
          if(Date.now() - __swReloadedAt < 3000) return;
          __swReloadedAt = Date.now();
          /* v653 — هذه القناة كانت تعيد التحميل فورًا ولو كان الردّ يُكتب،
             فيختفي الردّ. الآن تُؤجَّل حتّى يغادر المستخدم الشاشة ولا شيء جارٍ. */
      var __v653Busy = function(){
        try{
          var c = (typeof getCurrent === 'function') ? getCurrent() : null;
          if(c && c.messages && c.messages.some(function(m){ return m && m._loading; })) return true;
          var pr = document.getElementById('prompt');
          if(pr && pr.value && pr.value.trim()) return true;
          if(window.omranSongPlaying && window.omranSongPlaying()) return true; // أغنية تشتغل والشاشة مقفلة
          if(window.omranSwipeBack && window.omranSwipeBack.top()) return true; // v-tool-drop: أداة مفتوحة — منتقي الصور يخفي الصفحة، فلا إعادة تحميل تحته (كانت ترجعه للدردشة وتضيع الصورة)
        }catch(e){ return true; }
        return false;
      };
          var __v653Go = function(){
            try{ sessionStorage.setItem('omranHealed', '1'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:427'); /* guard-ok */ }
            location.reload();
          };
          if(document.visibilityState === 'hidden' && !__v653Busy()) return __v653Go();
          document.addEventListener('visibilitychange', function __v653OnHide(){
            if(document.visibilityState === 'hidden' && !__v653Busy()){
              document.removeEventListener('visibilitychange', __v653OnHide);
              __v653Go();
            }
          });
        }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:437'); /* guard-ok: قناة الإنقاذ لا تكسر شيئًا */ }
      });
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:440'); /* guard-ok: بلا عامل خدمة لا حاجة للقناة */ }
  // توست «تم التحديث تلقائيًا» بعد أي إنقاذ — يشوف عمران أن الرقيب اشتغل.
  try{
    if(sessionStorage.getItem('omranHealed') === '1'){
      sessionStorage.removeItem('omranHealed');
      var __showHeal = function(){
        try{
          var h = document.createElement('div');
          h.style.cssText = 'position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:2147483646;background:rgba(10,20,10,.92);border:1.5px solid #4ade80;color:#d9ffe3;font:13px/1.6 -apple-system,Tahoma,sans-serif;padding:8px 16px;border-radius:999px;direction:rtl;box-shadow:0 8px 26px rgba(0,0,0,.5);';
          h.textContent = '✓ تم تحديث التطبيق تلقائيًا';
          (document.body || document.documentElement).appendChild(h);
          setTimeout(function(){ try{ h.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:451'); /* guard-ok */ } }, 2800);
        }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:452'); /* guard-ok: التوست زينة */ }
      };
      if(document.body) __showHeal(); else window.addEventListener('DOMContentLoaded', __showHeal);
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:456'); /* guard-ok */ }
  // v-boot-watchdog: شكوى عمران ٢٧ أغسطس — آيفون أول ما يفتح «يعلق» ويصلحه
  // الضغط على اسم عمران (وهو إعادة تحميل كاملة). الرقيب يسوي نفس العلاج
  // تلقائيًا: إن لم يكتمل الإقلاع (__omranBootOk من ui-wiring) خلال ٥ ثوانٍ
  // يعيد التحميل مرة واحدة فقط في الجلسة — حارس sessionStorage يمنع الدوران.
  try{
    if(/iPad|iPhone|iPod/.test(navigator.userAgent)){
      var __bootRetried = false;
      try{ __bootRetried = sessionStorage.getItem('omranBootRetry') === '1'; }catch(e){ /* guard-ok: بلا تخزين لا إعادة — أأمن */ __bootRetried = true; }
      if(!__bootRetried){
        setTimeout(function(){
          try{
            // شرطان معًا: الحزمة (آخر شريحة فيها) والأسلاك — فشل أيهما = إقلاع ناقص
            var bootDone = window.__omranBootOk === true && window.__omranBundleOk === true;
            // المرحلة الثانية (لقطة عمران ٢٧ أغسطس): الإقلاع «مكتمل» لكن الشاشة
            // «بيت أسود» — لا رسائل مرسومة ولا شاشة ترحيب ظاهرة. نحاول إعادة
            // الرسم أولًا (أرخص من الريلود)، وإن بقيت سوداء نعاملها كإقلاع معطوب.
            var blackHome = false;
            /* v-maha-wd (المالك ٢٣ سبتمبر «زرّ مها ما يفتح في الآيفون»): مكالمة مها تخفي شاشة الترحيب، فإن فُتحت في
               الثواني الخمس الأولى رآها الرقيب «بيتًا أسود» وأعاد تحميل الصفحة بعد ثانيتين من الضغط فتختفي المكالمة.
               مكالمة جارية أو تبدأ = التطبيق حيّ؛ لا إعادة تحميل. */
            try{
              var __ms = document.getElementById('mahaCallScreen');
              if((typeof mahaCallActive !== 'undefined' && mahaCallActive) || (typeof mahaCallStarting !== 'undefined' && mahaCallStarting)
                 || (__ms && getComputedStyle(__ms).display !== 'none')) return;
            }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:481'); /* guard-ok: فحص المكالمة ترف — الرقيب يكمل كما كان */ }
            if(bootDone){
              try{
                var me = document.getElementById('messages');
                var hero = document.getElementById('omranHero');
                var heroVis = !!(hero && hero.offsetParent !== null);
                var cur = (typeof getCurrent === 'function') ? getCurrent() : null;
                var want = (cur && cur.messages && cur.messages.length) || 0;
                if(me && !me.childNodes.length && !heroVis){
                  try{ if(typeof renderAll === 'function') renderAll(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:490'); /* guard-ok: الرسم قد يفشل بنفس العلة */ }
                  heroVis = !!(hero && hero.offsetParent !== null);
                  blackHome = !me.childNodes.length && !heroVis;
                  report('v-boot-heal: msgs=' + want + ' hero=' + heroVis + ' — إعادة الرسم ' + (blackHome ? 'فشلت، ريلود' : 'نجحت'), 'selfdiag.js', 0, 0, '');
                }
              }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:495'); /* guard-ok: فحص المحتوى ترف — لا يعطّل */ }
            }
            if(bootDone && !blackHome) return;
            if(!bootDone) report('v-boot-heal: إقلاع ناقص bundle=' + (window.__omranBundleOk === true) + ' wiring=' + (window.__omranBootOk === true) + ' — ريلود', 'selfdiag.js', 0, 0, '');
            sessionStorage.setItem('omranBootRetry', '1');
            sessionStorage.setItem('omranHealed', '1');
            location.replace(location.pathname + location.search);
          }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:502'); /* guard-ok: فشل الرقيب لا يزيد العطل */ }
        }, 5000);
      }
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:506'); /* guard-ok: الرقيب ترف أمان */ }
  try{
    if(/[?&#]diag=2/.test(location.search + location.hash)){
      if(document.readyState === 'complete') setTimeout(diagPanel, 1500);
      else window.addEventListener('load', function(){ setTimeout(diagPanel, 1500); });
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'selfdiag:512'); /* guard-ok: قراءة الرابط آمنة */ }
})();
