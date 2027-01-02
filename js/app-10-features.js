window.postWithConfirm = postWithConfirm;
// --- Offline banner ---
(function(){
  const banner = $('#offlineBanner');
  let hideTimer = null;
  function refreshBannerText(){
    const span = banner.querySelector('[data-i18n]');
    if(span) span.textContent = t(navigator.onLine ? 'backOnlineBanner' : 'offlineBanner');
  }
  function setOffline(){
    clearTimeout(hideTimer);
    refreshBannerText();
    banner.style.background = '#b45309';
    banner.style.display = 'block';
  }
  function setOnline(){
    if(banner.style.display === 'none') return; // wasn't showing offline state, no need to flash
    banner.style.background = '#16a34a';
    banner.querySelector('[data-i18n]').setAttribute('data-i18n', 'backOnlineBanner');
    banner.querySelector('[data-i18n]').textContent = t('backOnlineBanner');
    hideTimer = setTimeout(() => {
      banner.style.display = 'none';
      banner.querySelector('[data-i18n]').setAttribute('data-i18n', 'offlineBanner');
    }, 2500);
  }
  window.addEventListener('offline', setOffline);
  window.addEventListener('online', setOnline);
  if(!navigator.onLine) setOffline();
})();

// --- Freeze detector: uses a Web Worker heartbeat so it keeps ticking even
// if the main thread is blocked. When the main thread finally catches up
// with a large delay, we know it was frozen and warn the user (after
// auto-saving their current project so nothing is lost). ---
(function(){
  const FREEZE_THRESHOLD_MS = 6000;
  /* v-freeze-tune (لقطة عمران: بانر «يستجيب ببطء» أثناء إقلاع ثقيل): الإقلاع
     على جهاز/شبكة بطيئة يحجب الخيط الرئيسي لحظيًا فيطلع البانر بلا داعٍ.
     الآن: مهلة سماح ١٨ث بعد الفتح (فترة الإقلاع لا تُحسَب تجمّدًا)، ونحتاج
     رصدين متتاليين لا واحد (توقّف GC عابر لا يطلّعه). */
  const BOOT_GRACE_MS = 18000;
  const bootAt = Date.now();
  const banner = $('#freezeBanner');
  const reloadBtn = $('#freezeReloadBtn');
  const dismissBtn = $('#freezeDismissBtn');
  if(!banner || !window.Worker) return;
  let shown = false;
  let dismissedUntil = 0;
  let strikes = 0;

  /* v-r3 (r3-f2): «تم حفظ عملك تلقائيًا» صادقة — إعادة التحميل تنتظر كتابة ما ينتظر في الحفظ المجمّع (مهلة ٥ث لانتظار IndexedDB)؛
     كانت تعيد فورًا فيضيع تغيير لم يمرّ عليه الحفظ بعد (١٫٥–٣٠ث حسب حجم السجلّ) */
  reloadBtn.onclick = () => {
    reloadBtn.disabled = true;
    let wait = null;
    try{ if(typeof window.__saveFlushWait === 'function') wait = window.__saveFlushWait(5000); }catch(e){ __swallow(e, 'freeze:flush'); }
    Promise.resolve(wait).then(() => location.reload(), () => location.reload());
  };
  dismissBtn.onclick = () => {
    banner.style.display = 'none';
    shown = false;
    strikes = 0;
    dismissedUntil = Date.now() + 120000; // لا إزعاج لمدة دقيقتين
  };

  /* v-freeze-why (لقطة عمران ١٠ نوفمبر: الشريط طلع، وقياسي بحسابه وبعرض شاشته لم يُعِده — أطول تعليق نصف ثانية): لا أحد يعرف ماذا
     جمّد الخيط لحظتها. الآن حين يطلع الشريط يُرسَل تقرير واحد إلى سجلّ أخطاء المالك (مصدر diag:freeze = قياس لا خطأ): مدّة التعليق،
     الشاشة المفتوحة، آخر ٥ نقرات (معرّف الزرّ/مفتاح ترجمته لا نصّه)، وأطول إطارات الرسم ومن جمّدها — Long Animation Frames في Chrome
     تسمّي الدالّة وموضعها في الحزمة (يُقرأ بالبصمة build). لا نصّ مستخدم ولا رمز ولا محتوى محادثة. ٣ تقارير لكلّ فتح على الأكثر. */
  const fzClicks = [];
  const fzFrames = [];
  const fzLabel = (el) => {
    if(!el || !el.closest) return '?';
    const own = el.closest('[id],[data-i18n],[data-i18n-title]');
    if(!own) return (el.tagName || '?').toLowerCase();
    const key = own.getAttribute('data-i18n') || own.getAttribute('data-i18n-title') || '';
    return ((own.id ? '#' + own.id : own.tagName.toLowerCase()) + (key ? '[' + key + ']' : '')).slice(0, 60);
  };
  try{
    document.addEventListener('click', (e) => {
      fzClicks.push({ at: Date.now(), what: fzLabel(e.target) });
      if(fzClicks.length > 5) fzClicks.shift();
    }, true);
  }catch(e){ __swallow(e, 'freeze-why:clicks'); }
  try{
    const types = (window.PerformanceObserver && PerformanceObserver.supportedEntryTypes) || [];
    const kind = types.indexOf('long-animation-frame') >= 0 ? 'long-animation-frame' : (types.indexOf('longtask') >= 0 ? 'longtask' : '');
    if(kind){
      new PerformanceObserver((list) => {
        list.getEntries().forEach((en) => {
          if(en.duration < 300) return;
          const scripts = (en.scripts || []).slice().sort((a, b) => b.duration - a.duration).slice(0, 3).map((sc) =>
            Math.round(sc.duration) + 'ms ' + String(sc.invoker || sc.invokerType || '').slice(0, 50) + ' ' + String(sc.sourceFunctionName || '').slice(0, 40)
            + ' @' + String(sc.sourceURL || '').replace(/^.*\//, '').replace(/\?.*$/, '').slice(0, 30) + ':' + (sc.sourceCharPosition >= 0 ? sc.sourceCharPosition : '?'));
          fzFrames.push({ at: Math.round(performance.timeOrigin + en.startTime), ms: Math.round(en.duration), scripts });
          fzFrames.sort((a, b) => b.ms - a.ms);
          if(fzFrames.length > 6) fzFrames.length = 6;
        });
      }).observe({ type: kind, buffered: true });
    }
  }catch(e){ __swallow(e, 'freeze-why:observer'); }
  let fzReports = 0;
  let fzPending = null;
  /* المتصفّح يسلّم سجلّ الإطار الطويل بعد انتهائه بلحظات — مسبار Chromium: التقرير الفوريّ خلا من إطار الـ١٥ث الذي جمّد. فيُرسَل بعد
     ثانيتين، وفورًا إن غادر المستخدم الصفحة (زرّ «إعادة التحميل») — keepalive يوصله. */
  function freezeReport(delays){
    if(fzReports >= 3 || fzPending) return;
    fzReports++;
    try{ // التقرير لا يكسر الشريط أبدًا
      const at = Date.now();
      const go = () => { if(!fzPending) return; clearTimeout(fzPending); fzPending = null; window.removeEventListener('pagehide', go); sendFreezeReport(delays, at); };
      fzPending = setTimeout(go, 2000);
      window.addEventListener('pagehide', go);
    }catch(e){ __swallow(e, 'freeze-why:schedule'); }
  }
  function sendFreezeReport(delays, at){
    try{
      const now = at;
      const settings = document.querySelector('.settingsPageActive');
      const open = [...document.querySelectorAll('dialog[open],[id$="Modal"],[id$="modal"],[role="dialog"]')]
        .filter((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed' && getComputedStyle(el).display !== 'none')
        .map((el) => el.id).filter(Boolean).slice(0, 4);
      const screen = (settings ? 'settings:' + settings.id : 'chat') + (open.length ? ' +' + open.join(',') : '');
      const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + '/' + Math.round(performance.memory.jsHeapSizeLimit / 1048576) + 'MB' : '?';
      const clicks = fzClicks.map((c) => c.what + ' -' + Math.round((now - c.at) / 1000) + 's').join(' · ') || 'لا نقرات';
      const frames = fzFrames.map((f) => f.ms + 'ms -' + Math.round((now - f.at) / 1000) + 's [' + f.scripts.join(' | ') + ']').join('\n') || 'لا إطارات مقيسة';
      const env = 'vp ' + innerWidth + 'x' + innerHeight + ' dpr ' + (window.devicePixelRatio || 1) + ' cpu ' + (navigator.hardwareConcurrency || '?')
        + ' ram ' + (navigator.deviceMemory || '?') + 'GB heap ' + mem + ' dom ' + document.getElementsByTagName('*').length
        + ' img ' + document.images.length + ' up ' + Math.round((now - bootAt) / 1000) + 's';
      fetch('/api/system?action=client-errors', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'تعليق ' + Math.round(Math.max.apply(null, delays) / 1000) + 'ث — ' + screen + ' — آخر نقرة: ' + (fzClicks.length ? fzClicks[fzClicks.length - 1].what : 'لا شيء'),
          source: 'diag:freeze', line: 0, col: 0,
          stack: ('التأخيرات: ' + delays.map((d) => Math.round(d / 100) / 10 + 'ث').join('، ') + '\nالنقرات: ' + clicks + '\nالإطارات:\n' + frames + '\n' + env).slice(0, 1500),
          url: location.pathname, ua: navigator.userAgent,
          build: (typeof window.__omranBuild === 'function') ? window.__omranBuild() : '',
        }) }).catch((e) => { __swallow(e, 'freeze-why:send'); });
    }catch(e){ __swallow(e, 'freeze-why:report'); }
  }
  window.__omranFreezeReport = freezeReport; // للاختبار والفحص اليدويّ فقط

  let worker = null;
  try{
    const workerSrc = "setInterval(function(){ postMessage(Date.now()); }, 1000);";
    const blob = new Blob([workerSrc], {type: 'application/javascript'});
    worker = new Worker(URL.createObjectURL(blob));
  }catch(e){ return; }

  /* v-freeze-bg (لقطة عمران ٤ نوفمبر: البانر فوق محادثة عن إكسل — النافذة كانت خلف إكسل): الصفحة المخفيّة يخنقها
     المتصفّح، فكان أيّ انشغال وهي مخفيّة يُحسب «تجمّدًا» ويطلع البانر عند الرجوع وما رأى المستخدم شيئًا (مسبار:
     مخفيّة + ٨ث انشغال ← البانر). الآن: لا يُحسب إلّا ما جرى والصفحة ظاهرة — نبضة أُرسلت قبل آخر ظهور تُهمل، وتوقّف
     العامل نفسه (نوم الجهاز/تعليق العمليّة) ليس تجمّد الخيط الرئيسيّ. التجمّد الحقيقيّ والصفحة ظاهرة يُظهره كما كان. */
  let lastVisibleAt = 0;
  let lastBeat = 0;
  let strikeDelays = []; // v-freeze-why
  const markVisible = () => { if(!document.hidden){ lastVisibleAt = Date.now(); strikes = 0; } };
  document.addEventListener('visibilitychange', markVisible);
  document.addEventListener('resume', markVisible);
  window.addEventListener('pageshow', markVisible);

  worker.onmessage = (e) => {
    const delay = Date.now() - e.data;
    const gap = lastBeat ? e.data - lastBeat : 0;
    lastBeat = e.data;
    // خلال فترة الإقلاع لا نحسب أي تأخّر تجمّدًا
    if(Date.now() - bootAt < BOOT_GRACE_MS){ strikes = 0; strikeDelays = []; return; }
    // الصفحة مخفيّة، أو النبضة من قبل رجوعها، أو العامل نفسه توقّف (نوم) — ليس تجمّدًا رآه المستخدم
    if(document.hidden || e.data < lastVisibleAt || gap > 4000){ strikes = 0; strikeDelays = []; return; }
    if(delay > FREEZE_THRESHOLD_MS){
      strikes++;
      strikeDelays.push(delay);
      if(strikes >= 2 && !shown && Date.now() > dismissedUntil){
        /* v-freeze-fix: لا إعادة حفظ هنا — كانت تُبطل النسخة المنحّفة وتجدول رفعها وحفظ السجلّ كاملًا في IndexedDB لحظة التجمّد نفسها
           (مسبار سجلّ المالك الثقيل: تجمّد ثانٍ ١٤ث بعد البانر). أيّ تغيير ينتظر أصلًا في الحفظ المجمّع (١٫٥ث)، و«إعادة التحميل» =
           pagehide ← __saveFlush والمرآة؛ فـ«تم حفظ عملك تلقائيًا» صادقة بلا هذه الكلفة.
           v-r3 (r3-f2): pagehide وحده لا يكمل حفظه بعد المغادرة — فزرّ «إعادة التحميل» ينتظر الحفظ (__saveFlushWait) قبل أن يعيد. */
        shown = true;
        banner.style.display = 'flex';
        freezeReport(strikeDelays.slice(-4)); // v-freeze-why: لماذا — للمالك
      }
    } else {
      strikes = 0; // نبضة سليمة تصفّر العدّاد
      strikeDelays = [];
    }
  };
  window.addEventListener('beforeunload', () => { try{ worker.terminate(); }catch(e){ __swallow(e, "save:app-10-features#2"); } });
})();

// --- AppGallery 7.5: طلب قراءة سياسة الخصوصية صراحةً عند أول إطلاق ---
// نافذة سفلية مرة واحدة في العمر: رابط السياسة + زر موافقة. الموافقة تُحفظ
// محليًا فلا تُعرض ثانية. لا تحجب شيئًا سواها ولا تجمع أي بيانات شخصيّة (v-funnel: الموافقة تزيد عدّادًا مجهولًا).
(function privacyFirstLaunch(){
  var KEY = 'aiapp_privacy_ack';
  try { if (localStorage.getItem(KEY) === '1') return; } catch(e){ return; }
  var wrap = document.createElement('div');
  wrap.id = 'privacyConsent';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center;';
  var card = document.createElement('div');
  /* v-privacy-i18n (شكوى المالك: البطاقة عربية بكل اللغات): النص من مفاتيح
     الترجمة (t جاهزة هنا — عربي/إنجليزي فورًا)، وdata-i18n تلتقطها جولة
     applyLanguage الثانية بعد وصول ملف اللغة الكسول. الاتجاه يتبع الصفحة. */
  card.style.cssText = 'width:min(100%,560px);background:var(--panel,#161616);border-radius:18px 18px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -8px 40px rgba(0,0,0,.5);text-align:start;';
  var pt = function(k, fb){ try{ if(typeof t === 'function'){ var v = t(k); if(v && v !== k) return v; } }catch(e){ __swallow(e, 'ui:privacy-t'); } return fb; };
  card.innerHTML = '<h3 style="margin:0 0 8px;font-size:16px;" data-i18n="privacyConsentTitle">' + pt('privacyConsentTitle', '🔒 خصوصيتك أولًا') + '</h3>'
    + '<p style="margin:0 0 14px;font-size:13px;line-height:1.8;color:var(--muted,#9a9a9a);" data-i18n="privacyConsentText">' + pt('privacyConsentText', 'قبل استخدام om ai، يرجى قراءة <a href="/privacy.html" target="_blank" rel="noopener" style="color:var(--accent2,#a78bfa);text-decoration:underline;">سياسة الخصوصية</a> و<a href="/terms.html" target="_blank" rel="noopener" style="color:var(--accent2,#a78bfa);text-decoration:underline;">شروط الاستخدام</a>. نوضح فيهما ما نجمعه وكيف نحميه وحقك في حذف بياناتك.') + '</p>'
    + '<div style="display:flex;gap:10px;"><a href="/privacy.html" target="_blank" rel="noopener" class="btn" style="flex:1;justify-content:center;text-align:center;line-height:42px;height:42px;text-decoration:none;border:1px solid var(--border,#333);border-radius:10px;color:var(--text,#eee);" data-i18n="privacyConsentRead">' + pt('privacyConsentRead', 'قراءة السياسة') + '</a>'
    + '<button type="button" id="privacyAgreeBtn" class="btn primary" style="flex:1;justify-content:center;height:42px;border-radius:10px;font-weight:bold;" data-i18n="privacyConsentAgree">' + pt('privacyConsentAgree', 'أوافق وأتابع') + '</button></div>';
  wrap.appendChild(card);
  function mount(){ try { document.body.appendChild(wrap); } catch(e){ __swallow(e, 'ui:privacy-consent'); } }
  if (document.body) mount(); else window.addEventListener('DOMContentLoaded', mount);
  wrap.addEventListener('click', function(ev){
    if (ev.target && ev.target.id === 'privacyAgreeBtn') {
      try { localStorage.setItem(KEY, '1'); } catch(e){ __swallow(e, 'ui:privacy-ack'); }
      if(typeof omranFunnelMark === 'function') omranFunnelMark('consent'); wrap.remove(); // v-funnel: عدّاد مجهول واحد عند الموافقة — لا هويّة ولا محتوى
    }
  });
})();

// --- PWA: service worker + install prompt ---
if('serviceWorker' in navigator){
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => {
      // Check for a newer service worker on every load, and whenever the tab regains focus.
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if(document.visibilityState === 'visible') reg.update().catch(() => {});
      });
      /* v-no-kickout (شكوى: «داخل المحادثة ويطلع واذا رجع يطلعه»): كانت
         الصفحة تعيد تحميل نفسها لحظة مغادرة المستخدم الشاشة بعد كل نشر
         (controllerchange مؤجَّل للإخفاء) — فيرجع ليجد التطبيق مقلوبًا من
         أوله، ومع نشرات اليوم المتلاحقة صار طردًا متكررًا. القشرة أصلًا
         network-first منذ v669، فالفتحة الطبيعية القادمة تجلب الأحدث بلا
         أي إعادة — لا reload على تحديث روتيني إطلاقًا. قناة إنقاذ v653
         في selfdiag باقية لحالات العامل المكسور فقط. */
    }).catch(() => {});
  });
}

let deferredInstallPrompt = null;
const btnInstall = $('#btnInstall');
(function migrateOpenrouterModel(){
  try {
    const __orOld = localStorage.getItem('aiapp_openrouter_model');
    if (__orOld === 'meta-llama/llama-3.1-8b-instruct:free' || __orOld === 'meta-llama/llama-3.3-70b-instruct:free') {
      localStorage.setItem('aiapp_openrouter_model', 'nvidia/nemotron-3-ultra-550b-a55b:free'); /* v-claude-56: Super 120B ميّت في فحص ٢٧ ديسمبر */
    }
    /* v-or-models: أسماء أخرى ماتت من كتالوج OpenRouter — من حفظها قديمًا
       كانت رسائله تفشل. تهاجر لأقرب بديل حي (متحقَّق في ورشة model-probe). */
    const __orRemap = {
      'google/gemini-flash-1.5:free': 'google/gemma-4-31b-it:free',
      'mistralai/mistral-7b-instruct:free': 'nvidia/nemotron-3-ultra-550b-a55b:free',
      'nvidia/nemotron-3-super-120b-a12b:free': 'nvidia/nemotron-3-ultra-550b-a55b:free', /* v-claude-56: خرج من الوسيط — ميّت في فحص ٢٧ ديسمبر الحيّ */
      'z-ai/glm-5.2:free': 'nvidia/nemotron-3-ultra-550b-a55b:free', /* v-dead-models-2: GLM 5.2 المجّانيّ خرج من الوسيط (٧ سبتمبر) — ميّت في فحص ١٦ أكتوبر الحيّ */
      'anthropic/claude-3.5-sonnet': 'anthropic/claude-sonnet-5',
      'google/gemini-pro-1.5': 'google/gemini-3.8-flash',
      /* v-models-family: بدائل الجيل السابق في المنسدلة المدفوعة → معرّفاتها الحاليّة. */
      'openai/gpt-4o-mini': 'openai/gpt-5.6-terra',
      'openai/gpt-4o': 'openai/gpt-5.6-terra',
      'anthropic/claude-sonnet-4.5': 'anthropic/claude-sonnet-5',
      'google/gemini-2.5-pro': 'google/gemini-3.8-flash',
      'meta-llama/llama-3.1-70b-instruct': 'meta-llama/llama-4-maverick',
      'deepseek/deepseek-chat': 'deepseek/deepseek-v4-pro',
      /* v-models-latest (٢٥ سبتمبر): خيارات المنسدلة التي رُقّيت → معرّفاتها الجديدة. */
      'anthropic/claude-opus-5': 'anthropic/claude-opus-5.5',
      'google/gemini-3.5-flash': 'google/gemini-3.8-flash',
      'deepseek/deepseek-v3.2': 'deepseek/deepseek-v4-pro',
    };
    if (__orRemap[__orOld]) localStorage.setItem('aiapp_openrouter_model', __orRemap[__orOld]);
  } catch(e){ __swallow(e, "save:app-10-features#3"); }
})();
const btnRefreshPage = $('#btnRefreshPage');
if (btnRefreshPage) {
  btnRefreshPage.onclick = () => { location.reload(); };
}
const btnInstallHeader = $('#btnInstallHeader');
const installButtons = [btnInstall].filter(Boolean); // header install button retired in clean design

function isStandalone(){
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
function showInstallButtons(show){
  installButtons.forEach(b => { b.style.display = show ? 'inline-flex' : 'none'; });
}

// If already installed/running as an app, hide the buttons entirely.
if(isStandalone()){
  showInstallButtons(false);
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  showInstallButtons(true);
  // Auto-show the native install dialog the first time this browser ever
  // becomes eligible (Chrome/Edge on Android + desktop only — iOS Safari
  // does not support beforeinstallprompt, so there users still see the
  // manual "Add to Home Screen" instructions instead).
  try {
    // Auto-prompt removed: browsers require a user gesture for prompt().
    // Install happens only via the install button click (onInstallBtnClick).
    if(!isStandalone() && !localStorage.getItem('aiapp_autoinstall_prompted')){
      localStorage.setItem('aiapp_autoinstall_prompted', '1');
    }
  } catch(err){ __swallow(err, "save:app-10-features#4"); }
});

/* v-browser-install: المتصفّحات التي لا تطلق beforeinstallprompt (Safari، Firefox، متصفّحات iOS)
   تحصل على خطوات متصفّحها بلغة الواجهة. iPadOS يعرّف نفسه «Macintosh» فيُميَّز باللمس. */
function installHowKey(ua, touchPoints){
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  if(isIOS) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? 'installHowIOSOther' : 'installHowIOS';
  if(/Android/i.test(ua)) return 'installHowAndroid';
  if(/Firefox\//.test(ua)) return 'installHowFirefox';
  if(/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg\/|OPR\//.test(ua)) return 'installHowMacSafari';
  return 'installHowDesktop';
}
function showManualInstallInstructions(){
  const key = installHowKey(navigator.userAgent || '', navigator.maxTouchPoints || 0);
  const d = (typeof window.curT === 'function') ? window.curT() : {};
  alert(d[key] || (I18N.en || {})[key] || '');
}

const onInstallBtnClick = async () => {
  if(deferredInstallPrompt){
    try {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
    } catch(e){ __swallow(e, "misc:app-10-features#5"); }
    deferredInstallPrompt = null;
    showInstallButtons(false);
  } else {
    showManualInstallInstructions();
  }
};
installButtons.forEach(b => { b.onclick = onInstallBtnClick; });
window.addEventListener('appinstalled', () => {
  showInstallButtons(false);
  const pill = document.getElementById('installPill');
  if(pill) pill.remove();
});

/* v-qr-one: الباركود الواحد (/app ← download.html) يفتح التطبيق بـ?install=1 على أيّ جهاز: زرّ «تثبيت التطبيق» عائم
   أعلى الشاشة بنصّ install الموجود في الـ١٤ لغة، ونقره = زرّ التثبيت نفسه (نافذة المتصفّح أو خطوات جهازه).
   لا يظهر داخل التطبيق المثبّت ولا داخل تطبيق هواوي (الرابط يفتح فيه بفلتر autoVerify، وWebView ليس standalone —
   جسره OmranRender أو علم المتجر يدلّان عليه)، ويُحذف install من الرابط كي لا يعود مع التحديث.
   v-ref-stores: وref معه — حفظه app-01 قبله في aiapp_pending_ref ولا شيء آخر يقرؤه من الرابط، وبقاء ‎/?ref=omran‎ كان يعيد
   تحويل رابط المالك إلى صفحة المتاجر مع كلّ تحديث (سحب الصفحة، وإعادة التحميل بعد كلّ نشر) فيعود هذا الزرّ والتعريف. */
(function(){
  try {
    const here = new URL(location.href);
    if(here.searchParams.get('install') !== '1') return;
    here.searchParams.delete('install');
    here.searchParams.delete('ref');
    history.replaceState(history.state, '', here.pathname + here.search + here.hash);
    const root = document.documentElement;
    if(isStandalone() || window.OmranRender || (root && root.classList.contains('store-safe'))) return;
    const mount = () => {
      if(document.getElementById('installPill')) return;
      const d = (typeof window.curT === 'function') ? window.curT() : {};
      const pill = document.createElement('div');
      pill.id = 'installPill';
      pill.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top, 0px) + 12px);left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:4px;padding:4px;border-radius:999px;background:#14161c;border:1px solid rgba(212,175,55,.55);box-shadow:0 8px 28px rgba(0,0,0,.45);';
      const go = document.createElement('button');
      go.type = 'button';
      go.style.cssText = 'display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:9px 16px;background:linear-gradient(135deg,#d4af37,#9b791e);color:#111;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap;';
      go.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>';
      const label = document.createElement('span');
      label.setAttribute('data-i18n', 'install');
      label.textContent = d.install || (I18N.en || {}).install || '';
      go.appendChild(label);
      go.onclick = () => { pill.remove(); onInstallBtnClick(); };
      const x = document.createElement('button');
      x.type = 'button';
      x.setAttribute('aria-label', d.closeTitle || (I18N.en || {}).closeTitle || '×');
      x.textContent = '×';
      x.style.cssText = 'border:0;background:none;color:#cfd3dc;font-size:20px;line-height:1;width:32px;height:32px;border-radius:50%;cursor:pointer;';
      x.onclick = () => pill.remove();
      pill.appendChild(go);
      pill.appendChild(x);
      document.body.appendChild(pill);
    };
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
    else setTimeout(mount, 0);
  } catch(e){ __swallow(e, "misc:app-10-features#install-pill"); }
})();

/* v-play-invite (المالك ٣٠ أكتوبر: «ماعندي احد… حطّ الدعوة في التطبيق»): Google Play يشترط ١٢ مختبِرًا ١٤ يومًا متواصلة قبل
   النشر للعموم، والاختبار المغلق لا يقبل إلّا من في قائمته. بطاقة فوق صندوق الكتابة لمن يفتح الموقع في متصفّح أندرويد عاديّ:
   ١) الانضمام لمجموعة Google المضافة للاختبار ٢) رابط الاشتراك في بلي ثمّ التثبيت. لا تظهر داخل أيّ تطبيق (هواوي، TWA، PWA مثبّت،
   WebView)، ولا على آيفون أو الحاسوب أو متصفّح هواوي، ولا ما دام أحد الرابطين فارغًا. تنتظر ٨ ثوانٍ وتتأخّر ما دامت نافذة أخرى
   ظاهرة؛ مرّة في الجلسة على الأكثر. ✕ أو الخطوة الثانية = لا تعود على هذا الجهاز؛ التركيز على الكتابة يخفيها بلا حفظ.
   ألوانها من الثيم (--panel2 و--text و--muted)، وفي الوضع الأسود لون صندوق الكتابة #101013: --panel2 هناك أسود صافٍ والحدّ يُمسح
   (v-no-lines-2) فكانت البطاقة أسود على أسود. مع صورة خلفيّة (bgimg) لون الكتابة على html يتبع الصورة لا البطاقة (كان ١٫١:١) —
   فالبطاقة سطح معتم بألوان وضعها (كـ v-bgimg-surface-text). القواعد في <style> واحد لا inline، كي تتبع تبديل الوضع وهي ظاهرة.
   والخطوتان زرّان أساسيّان — .btn العاديّ في الوضع الأسود نصّ بلا صندوق. */
(function(){
  // المالك ٦ نوفمبر: المجموعة om-ai-testers (أيّ أحد ينضمّ) مضافة لمسار Alpha المغلق، والتطبيق في بلي com.omran.aibuilder
  /* v-groups-ban (المالك ١٢ ديسمبر بلقطة: «Banned content warning — om ai testers has been identified as containing spam, malware…»):
     جوجل حظرت المجموعة، فالبطاقة كانت تودّي الناس لتحذير «برمجيّات خبيثة» باسم التطبيق. متوقّفة لين ترجع المجموعة بعد طلب المراجعة —
     للإرجاع احذف «paused: true» (ومثله صنف paused في android.html). */
  const PLAY_TEST = { paused: true, group: 'https://groups.google.com/g/om-ai-testers', optIn: 'https://play.google.com/apps/testing/com.omran.aibuilder' };
  const SEEN = 'aiapp_play_invite_x', SESSION = 'aiapp_play_invite_s';
  try {
    if(PLAY_TEST.paused || !PLAY_TEST.group || !PLAY_TEST.optIn) return;
    const ua = navigator.userAgent || '';
    if(!/Android/i.test(ua) || /HUAWEI|HarmonyOS|HONOR|HuaweiBrowser|HMSCore/i.test(ua) || /;\s*wv\)/.test(ua)) return;
    if(localStorage.getItem(SEEN) === '1' || sessionStorage.getItem(SESSION) === '1') return;
  } catch(e){ __swallow(e, 'play-invite:gate'); return; }
  // يُعاد عند العرض: store-safe من ui-wiring (مؤجَّل) وomranLikelyApp من الجزء ٠٥
  const inApp = () => {
    const root = document.documentElement;
    if(root && root.classList.contains('store-safe')) return true;
    if(isStandalone() || (typeof omranLikelyApp === 'function' && omranLikelyApp())) return true;
    return !!(window.matchMedia && (window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: minimal-ui)').matches));
  };
  const inCall = () => {
    const c = document.getElementById('mahaCallScreen');
    return !!(c && c.style.display === 'flex') || !!(document.body && document.body.classList.contains('maha-band-on'));
  };
  const blocked = () => {
    if(document.visibilityState && document.visibilityState !== 'visible') return true;
    if(['privacyConsent', 'introTourOverlay', 'installPill', 'mediaNotifAskBar', 'sessToast', 'askAllHintTip'].some(id => document.getElementById(id))) return true;
    if(inCall() || document.querySelector('#sectionsToolsOverlay.show, #sidebar.open, #workarea.open')) return true;
    const p = document.getElementById('prompt');
    return !!(p && document.activeElement === p);
  };
  const mount = () => {
    if(document.getElementById('playInvite')) return;
    const d = (typeof window.curT === 'function') ? window.curT() : {};
    const tx = (k) => d[k] || (I18N.en || {})[k] || '';
    if(!document.getElementById('playInviteCss')){
      const st = document.createElement('style');
      st.id = 'playInviteCss';
      st.textContent = '#playInvite{background:var(--panel2, #1c2230); color:var(--text, #eee); border:1px solid rgba(201,162,39,.45); box-shadow:var(--sh-2, 0 8px 24px rgba(0,0,0,.45));}'
        + '#playInvite .omPiMuted{color:var(--muted, #999);}'
        + 'html:not([data-mode="light"]):not(.skin):not(.skin-wood) #playInvite, html.bgimg:not([data-mode="light"]) #playInvite{background:#101013; --text:#eef0f6; --muted:#9a9a9e;}'
        + 'html.bgimg[data-mode="light"] #playInvite{background:#fbf5e9; --text:#1d1a16; --muted:#5f574c;}';
      document.head.appendChild(st);
    }
    const card = document.createElement('div');
    card.id = 'playInvite';
    card.style.cssText = 'position:fixed; transform:translateX(-50%); max-width:440px; box-sizing:border-box; z-index:50; padding:12px 14px; border-radius:var(--r-3, 14px); line-height:1.5;';
    const head = document.createElement('div');
    head.style.cssText = 'display:flex; align-items:flex-start; gap:8px;';
    const title = document.createElement('div');
    title.style.cssText = 'flex:1; min-width:0; font-weight:700;';
    title.setAttribute('data-i18n', 'playTestTitle');
    title.textContent = tx('playTestTitle');
    const x = document.createElement('button');
    x.type = 'button';
    x.textContent = '✕';
    x.setAttribute('data-i18n', '[aria-label]closeTitle');
    x.setAttribute('aria-label', tx('closeTitle') || '✕');
    x.className = 'omPiMuted';
    x.style.cssText = 'flex:none; background:none; border:none; font-size:16px; line-height:1; cursor:pointer; padding:4px;';
    head.append(title, x);
    const hint = document.createElement('div');
    hint.className = 'omPiMuted';
    hint.style.cssText = 'margin:4px 0 10px; font-size:var(--fs-4, 12.5px);';
    hint.setAttribute('data-i18n', 'playTestHint');
    hint.textContent = tx('playTestHint');
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; flex-wrap:wrap; gap:8px;';
    const step = (key, href) => {
      const a = document.createElement('a');
      a.className = 'btn primary';
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.style.cssText = 'flex:1 1 140px; display:inline-flex; align-items:center; justify-content:center; text-align:center; text-decoration:none; white-space:normal;';
      const s = document.createElement('span');
      s.setAttribute('data-i18n', key);
      s.textContent = tx(key);
      a.appendChild(s);
      return a;
    };
    const join = step('playTestStep1', PLAY_TEST.group);
    const install = step('playTestStep2', PLAY_TEST.optIn);
    row.append(join, install);
    card.append(head, hint, row);
    const offs = [];
    const close = (forever) => {
      card.remove();
      offs.splice(0).forEach(off => { try { off(); } catch(e){ __swallow(e, 'play-invite:unwatch'); } });
      if(forever){ try { localStorage.setItem(SEEN, '1'); } catch(e){ __swallow(e, 'play-invite:dismiss'); } }
    };
    /* فوق الصندوق المقيس، وفوق شريط ملاحظات المالك إن ظهر؛ يُعاد مع كبر الصندوق (مرفقات) والتدوير وفتح الجوّال المطويّ.
       مكالمة مها أو شريط الإشعارات (نفس الموضع، z أعلى) = تُخفى بلا حفظ، وكذا إن لم يبقَ لها مكان في الشاشة. */
    const place = () => {
      if(inCall() || document.getElementById('mediaNotifAskBar')){ close(false); return; }
      let pos = null, bottom = 0;
      try { pos = (typeof window.__omranAboveComposer === 'function') ? window.__omranAboveComposer(10) : null; } catch(e){ __swallow(e, 'play-invite:pos'); }
      if(pos) bottom = pos.bottom;
      try {
        const hb = document.getElementById('ownerHealthBar'), ih = window.innerHeight || 0;
        const r = hb && hb.getBoundingClientRect();
        if(r && r.height > 0 && r.top > 0 && r.top < ih) bottom = Math.max(bottom, Math.round(ih - r.top + 10));
      } catch(e){ __swallow(e, 'play-invite:health'); }
      card.style.bottom = bottom ? bottom + 'px' : 'calc(76px + env(safe-area-inset-bottom, 0px))';
      card.style.left = pos ? pos.cx + 'px' : '50%';
      card.style.width = pos ? Math.min(440, pos.width) + 'px' : 'calc(100% - 24px)';
      const r = card.getBoundingClientRect();
      if(r && r.height > 0 && r.top < 0) close(false);
    };
    x.onclick = () => close(true);
    install.addEventListener('click', () => close(true));
    const p = document.getElementById('prompt');
    if(p) p.addEventListener('focus', () => close(false), { once: true });
    document.body.appendChild(card);
    try { sessionStorage.setItem(SESSION, '1'); } catch(e){ __swallow(e, 'play-invite:session'); }
    place();
    if(!card.isConnected) return;
    window.addEventListener('resize', place);
    offs.push(() => window.removeEventListener('resize', place));
    const box = document.getElementById('composerBox') || document.getElementById('inputbar');
    if(box && typeof window.ResizeObserver === 'function'){ const ro = new window.ResizeObserver(place); ro.observe(box); offs.push(() => ro.disconnect()); }
    if(typeof window.MutationObserver === 'function'){
      const mo = new window.MutationObserver(place);
      mo.observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
      const call = document.getElementById('mahaCallScreen');
      if(call) mo.observe(call, { attributes: true, attributeFilter: ['style'] });
      offs.push(() => mo.disconnect());
    }
  };
  let tries = 0;
  const arm = () => {
    try {
      if(inApp()) return;
      if(blocked()){ if(++tries < 300) setTimeout(arm, 1000); return; }
      mount();
    } catch(e){ __swallow(e, 'play-invite:arm'); }
  };
  const start = () => setTimeout(arm, 8000);
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

/* v-browser-install: /?q=نصّ (بحث المتصفّح عبر opensearch.xml، وقائمة إضافة المتصفّح) يعبّئ صندوق
   المحادثة ولا يرسل — الإرسال بيد المستخدم. يُحذف q من الرابط كي لا يعود مع التحديث. */
(function(){
  try {
    const u = new URL(location.href);
    const q = (u.searchParams.get('q') || '').trim().slice(0, 4000);
    if(!q) return;
    u.searchParams.delete('q');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    const fill = () => {
      const p = document.getElementById('prompt');
      if(!p) return;
      p.value = q;
      p.dispatchEvent(new Event('input', { bubbles: true }));
      try { p.focus(); } catch(e){ __swallow(e, "misc:app-10-features#q-focus"); }
    };
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill, { once: true });
    else setTimeout(fill, 0);
  } catch(e){ __swallow(e, "misc:app-10-features#q"); }
})();

/* v-tool-pages (المالك ١ نوفمبر «ابدأ»: Search Console يعرف الصفحة الرئيسيّة وحدها — ٤٣ ظهورًا في ٣ أشهر): صفحات الأدوات الثابتة
   (/tools/<slug> و/en/tools/<slug>) تفتح أداتها بـ/?open=<slug>. قائمة ثابتة لا معرّف حرّ من الرابط؛ يُحذف open قبل الفتح (الرجوع
   يغلق الأداة ثمّ يعود للصفحة)؛ يُنتظر DOMContentLoaded لأنّ المستندات والتعليم يُربطان في سكربتات مؤجَّلة بعد الحزمة، وتُنتظر
   موافقة الخصوصيّة بلا سقف (من يقرأ السياسة دقائق لا يفقد أداته)، ثمّ قاموس اللغة الكسول (بدونه تُبنى الأداة بالإنجليزيّة لمستخدم
   الفرنسيّة والأرديّة…)؛ والأداة الموقوفة أو المخفيّة لا تُفتح. hl (لغة الصفحة، app-04) يُحذف معه. الإعلانات صفحة مستقلّة: رابطها مباشر. */
(function(){
  const OPEN = { portrait: 'btnPortraitStyle', video: 'btnVideoMaker', decor: 'btnDesignAI', fashion: 'btnFashionAI', style: 'btnStudioAI',
    docs: 'btnDocs', email: 'btnEmailAssist', construction: 'btnConstruction', education: 'btnOmranEdu', qibla: 'btnQibla', religion: 'btnReligion' };
  try {
    const u = new URL(location.href);
    const slug = String(u.searchParams.get('open') || '').trim().toLowerCase();
    if(!slug) return;
    u.searchParams.delete('open');
    u.searchParams.delete('hl');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    const id = Object.prototype.hasOwnProperty.call(OPEN, slug) ? OPEN[slug] : '';
    if(!id) return;
    let started = false;
    const click = () => {
      try {
        /* v-open-late (٩ ديسمبر): v-fast-boot نقل أدوات الفيديو والاستوديوهات إلى app.late.js — b.click() قبل جاهزيّتها يقع على زرّ
           بلا معالج (app-98-late لا يمسك إلّا نقرات المستخدم)، فكانت صفحات /tools/video تفتح الرئيسيّة بلا الأداة */
        if(window.__omLateReady === false){ window.addEventListener('om:late-ready', click, { once: true }); return; }
        const b = document.getElementById(id);
        const paused = (typeof OMRAN_PAUSED_TOOLS !== 'undefined' && Array.isArray(OMRAN_PAUSED_TOOLS)) ? OMRAN_PAUSED_TOOLS : [];
        if(!b || paused.indexOf(id) >= 0 || getComputedStyle(b).display === 'none') return;
        b.click();
      } catch(e){ __swallow(e, 'misc:app-10-features#open-tool'); }
    };
    const go = () => {
      try {
        if(document.getElementById('privacyConsent')){ setTimeout(go, 1000); return; }
        const ready = (typeof loadLangFile === 'function' && typeof lang === 'string') ? loadLangFile(lang) : null;
        if(ready && typeof ready.then === 'function') ready.then(click, click); else click();
      } catch(e){ __swallow(e, 'misc:app-10-features#open-wait'); }
    };
    const start = () => { if(started) return; started = true; setTimeout(go, 0); };
    if(document.readyState === 'complete') start();
    else { document.addEventListener('DOMContentLoaded', start, { once: true }); window.addEventListener('load', start, { once: true }); }
  } catch(e){ __swallow(e, 'misc:app-10-features#open'); }
})();

/* ---------- Share App button ---------- */
/* v-talk-room (المالك ٢٣ نوفمبر: «اتصال نفس الي في اللعبه»): «غرفة الربع» صفحة مستقلّة ‎/room‎ — صوت وكتابة بين الناس مباشرة (WebRTC) */
const btnTalkRoom = $('#btnTalkRoom');
if(btnTalkRoom){ btnTalkRoom.onclick = () => { window.location.href = '/room'; }; }      // v-rab3-calls: straight to the calls (ربعك وزرّا الصوت والفيديو) — no in-between page
const btnShareApp = $('#btnShareApp');
if(btnShareApp){
  btnShareApp.onclick = async () => {
    const shareUrl = 'https://omran-ai-builder.vercel.app';
    const currentLang = (typeof lang !== 'undefined') ? lang : 'ar';
    const titles = { ar:'om ai', en:'om ai', fr:'om ai', hi:'om ai', ur:'om ai', bn:'om ai', ne:'om ai' };
    const texts = {
      ar: 'جرّب تطبيق om ai لإنشاء تطبيقات بالذكاء الاصطناعي مجانًا:',
      en: 'Try om ai to build apps with AI for free:',
      fr: "Essayez om ai pour créer des applications avec l'IA gratuitement :",
      hi: 'AI से मुफ्त में ऐप बनाने के लिए om ai आज़माएं:',
      ur: 'مفت میں AI سے ایپس بنانے کے لیے om ai آزمائیں:',
      bn: 'বিনামূল্যে AI দিয়ে অ্যাপ তৈরি করতে om ai ব্যবহার করুন:',
      ne: 'निःशुल्क AI ले एप बनाउन om ai प्रयोग गर्नुहोस्:'
    };
    const shareText = texts[currentLang] || texts.ar;
    if(typeof window.omranShareSheet === 'function'){ window.omranShareSheet({ url: shareUrl, text: shareText }); return; } // v-share-sheet: نافذة المشاركة الموحّدة (app-45)
    if(navigator.share){
      try {
        await navigator.share({ title: titles[currentLang] || titles.ar, text: shareText, url: shareUrl });
      } catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-10-features:522'); /* user cancelled share, ignore */ }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        const copiedMsg = { ar:'تم نسخ رابط التطبيق!', en:'App link copied!', fr:"Lien de l'application copié !", hi:'ऐप लिंक कॉपी हो गया!', ur:'ایپ کا لنک کاپی ہو گیا!', bn:'অ্যাপ লিঙ্ক কপি হয়েছে!', ne:'एप लिंक कपी भयो!' };
        alert(copiedMsg[currentLang] || copiedMsg.ar);
      } catch(e){
        const cp = (typeof t === 'function') ? t('axChatcliCopyLinkPrompt') : '';
        prompt((cp && cp !== 'axChatcliCopyLinkPrompt') ? cp : 'انسخ الرابط:', shareUrl); // v-audit-chatcli (x-i18n-5): بلغة الواجهة
      }
    }
  };
}

/* ---------- Mobile drawers (projects / code / preview) ----------
   On mobile the chat is the main screen. ☰ opens the code drawer,
   💬 opens the preview drawer, 📂 opens the projects-history drawer. */
const sidebarEl = $('#sidebar');
const chatcolEl = $('#chatcol');
const workareaEl = $('#workarea');
const backdropEl = $('#drawerBackdrop');
const btnToggleHistory = $('#btnToggleHistory'); // ☰ -> code/preview drawer
const btnToggleProjects = $('#btnToggleProjects'); // 📂 -> project list
// 🤖 وكيل عمران: زر التشغيل/الإيقاف في قائمة ⋮
(function(){
  const b = document.getElementById('btnAgentMode');
  if(b){
    b.onclick = () => {
      window.__agentModeOn = !window.__agentModeOn;
      updateAgentModeUI();
      if(typeof closeHeaderMenu === 'function') closeHeaderMenu();
    };
  }
  updateAgentModeUI();
})();

function closeDrawers(){
  sidebarEl.classList.remove('open');
  workareaEl.classList.remove('open');
  backdropEl.classList.remove('show');
}
function openDrawer(el){
  const isOpen = el.classList.contains('open');
  closeDrawers();
  if(!isOpen){
    el.classList.add('open');
    backdropEl.classList.add('show');
    try{ document.getElementById('plusToolsPopup').classList.remove('show'); }catch(_){ __swallow(_, "ui:app-10-features#6"); }
  }
}
/* v-drawer-drag2 (طلب عمران): نفس سحب الإعدادات لدرجي المحادثات والملفات —
   الدرج يتبع الإصبع؛ فلته قبل ثلث العرض يرجع، وبعده (أو سحبة سريعة)
   ينزلق ويغلق. يعمل بالاتجاهين (RTL يمين / LTR يسار). */
function omranDrawerDrag(el){
  if(!el) return;
  let t0 = null, dragging = false, w = 0, sign = 1;
  const setX = (x, anim) => {
    el.style.setProperty('transition', anim ? 'transform .18s ease-out' : 'none', 'important');
    if(x === null) el.style.removeProperty('transform');
    else el.style.setProperty('transform', 'translateX(' + x + 'px)', 'important');
  };
  const clear = () => { el.style.removeProperty('transform'); el.style.removeProperty('transition'); };
  el.addEventListener('touchstart', (e) => {
    if(e.touches.length !== 1 || !el.classList.contains('open')){ t0 = null; return; }
    t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, ts: Date.now() };
    dragging = false;
    w = el.getBoundingClientRect().width || 300;
    sign = (document.documentElement.dir === 'rtl') ? 1 : -1;
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if(!t0) return;
    const d = (e.touches[0].clientX - t0.x) * sign;  /* موجب = نحو حافة الإغلاق */
    const dy = e.touches[0].clientY - t0.y;
    if(!dragging){
      if(Math.abs(d) < 14 || Math.abs(d) < Math.abs(dy) * 1.4) return;
      if(d <= 0){ t0 = null; return; }
      dragging = true;
    }
    setX(Math.max(0, d) * sign, false);
  }, { passive: true });
  const fin = (e) => {
    if(!t0) return;
    const was = dragging;
    const d = (was && e.changedTouches && e.changedTouches[0]) ? (e.changedTouches[0].clientX - t0.x) * sign : 0;
    const dt = Date.now() - t0.ts;
    t0 = null; dragging = false;
    if(!was) return;
    if(d > w * 0.35 || (dt < 300 && d > 70)){
      setX((w + 40) * sign, true);
      setTimeout(() => { clear(); closeDrawers(); }, 190);
    } else {
      setX(0, true);
      setTimeout(clear, 220);
    }
  };
  el.addEventListener('touchend', fin, { passive: true });
  el.addEventListener('touchcancel', fin, { passive: true });
}
omranDrawerDrag(sidebarEl);
omranDrawerDrag(workareaEl);

function switchWorkTab(tabName){
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + tabName));
}
btnToggleHistory.onclick = () => {
  switchWorkTab('code'); openDrawer(workareaEl);
  /* v-desk-strips: على الكمبيوتر openDrawer لا يُظهر شيئًا واللوحة مطويّة (display:none) — يُفرَد كما في كلّ طريق آخر يُظهرها */
  if(!document.documentElement.classList.contains('mobile-ui') && typeof window.waAutoExpand === 'function') window.waAutoExpand();
};

// 🧠 Ask-All toggle button + first-time hint
(function(){
  const b = document.getElementById('btnAskAllToggle');
  if(!b) return;
  window.__askAllToggleOn = false;
  const paint = () => {
    b.style.background = window.__askAllToggleOn ? 'var(--accent)' : '';
    b.style.color = window.__askAllToggleOn ? '#fff' : '';
    b.style.boxShadow = window.__askAllToggleOn ? '0 0 0 2px rgba(var(--accent-rgb),.35)' : '';
  };
  b.addEventListener('click', () => {
    window.__askAllToggleOn = !window.__askAllToggleOn;
    paint();
  });
  // إعادة تعيين الزر تلقائيًا (لمرة واحدة لكل رسالة) حتى لا يظل «اسأل الكل»
  // مفعّلًا فيتجاهل اختيار المستخدم ✅ للمزود في الرسائل التالية.
  window.__resetAskAllToggle = () => { window.__askAllToggleOn = false; paint(); };
  try{
    /* v-hw-1316: داخل تطبيق هواوي لا حبّة «الذكاء الاصطناعي يبني تطبيقك فورًا» — زرّها مخفيّ للكلّ أصلًا، ووصف المتجر أدوات ومحادثة (رفض 1.14) */
    if(!localStorage.getItem('askAllHintSeen') && !(typeof omranHwPackage === 'function' && omranHwPackage())){
      const tip = document.createElement('div');
      tip.id = 'askAllHintTip'; tip.setAttribute('data-i18n', 'askAllHintText'); // v-hw-resubmit-2: يُعاد مع وصول القاموس (zh كان يبقى إنجليزيًّا)
      const txt = (typeof t === 'function') ? t('askAllHintText') : '';
      tip.textContent = (txt && txt !== 'askAllHintText') ? txt : "💡 اكتب طلبك عادي — والذكاء الاصطناعي يبني تطبيقك فورًا";
      tip.style.cssText = 'margin:4px 12px 0; padding:8px 12px; border-radius:12px; background:rgba(var(--accent-rgb),.14); color:inherit; font-size:12.5px; cursor:pointer; text-align:center;';
      const bar = document.getElementById('inputbar');
      if(bar && bar.parentNode){
        bar.parentNode.insertBefore(tip, bar);
        const dismiss = () => { try{ tip.remove(); localStorage.setItem('askAllHintSeen','1'); }catch(e){ __swallow(e, "save:app-10-features#7"); } };
        tip.addEventListener('click', dismiss);
        /* v-hint-visible (تدقيق ١٨–١٩ أكتوبر): المؤقّت كان يبدأ مع الحزمة، فمن بقي على ورقة الموافقة
           ٢٥ ثانية لا يرى التلميح أبدًا (dismiss يحفظه مُشاهَدًا). الآن يبدأ بعد زوالها. (شاشة الافتتاح حُذفت — v-no-intro) */
        const blocked = () => !!document.getElementById('privacyConsent');
        const arm = () => { if(blocked()){ setTimeout(arm, 1000); return; } setTimeout(dismiss, 25000); };
        arm();
      }
    }
  }catch(e){ __swallow(e, "save:app-10-features#8"); }
})();

// ➕ composer tools popup
(function(){
  const plusBtn = document.getElementById('btnPlusTools');
  const popup = document.getElementById('plusToolsPopup');
  if(!plusBtn || !popup) return;
  plusBtn.onclick = (e) => { e.stopPropagation(); popup.classList.toggle('show'); if(popup.classList.contains('show')){ try{ closeDrawers(); }catch(_){ __swallow(_, "ui:app-10-features#9"); } try{ closeHeaderMenu(); }catch(_){ __swallow(_, "ui:app-10-features#10"); } } };
  popup.addEventListener('click', (e) => {
    // close after choosing a tool (but keep open for stop toggling)
    if(e.target.closest('button')) setTimeout(() => popup.classList.remove('show'), 150);
  });
  document.addEventListener('click', (e) => {
    if(!e.target.closest('#plusToolsWrap')) popup.classList.remove('show');
  });
})();

// v207: قائمة ⋮ في شريط التبويبات (رفع/تنزيل/ZIP)
// v-tabsmenu-mobile (بلاغ المالك «⋮ في الهاتف ما يشتغل»): على الجوال يقصّ #tabs
// القائمةَ المطلقة (overflow للتمرير الأفقي) فتفتح غير مرئيّة. الحلّ: على الجوال
// ننقل القائمة إلى body ونثبّتها fixed تحت الزرّ فتهرب من القصّ، ونعيدها عند الإغلاق.
(function(){
  const btn = document.getElementById('btnTabsMenu');
  const dd = document.getElementById('tabsMenuDropdown');
  if(!btn || !dd) return;
  const wrap = document.getElementById('tabDownloadWrap');
  const isMobile = () => document.documentElement.classList.contains('mobile-ui');
  function placeFixed(){
    try{
      const r = btn.getBoundingClientRect();
      document.body.appendChild(dd);
      dd.style.position = 'fixed';
      dd.style.top = (r.bottom + 4) + 'px';
      dd.style.right = Math.max(6, window.innerWidth - r.right) + 'px';
      dd.style.left = 'auto';
      dd.style.insetInlineEnd = 'auto';
      dd.style.zIndex = '99999';
      /* v-nav-cards-menus: في العربيّ ⋮ قرب يسار الشاشة، والقائمة المحاذاة لحافّته اليمنى كانت تبدأ خارجها (-11px) — تُحصر بهامش ٦px */
      const edge = window.innerWidth - parseFloat(dd.style.right);
      if(edge - (dd.offsetWidth || 0) < 6){ dd.style.left = '6px'; dd.style.right = 'auto'; }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-10-features:711'); /* guard-ok */ }
  }
  function restore(){
    try{
      if(wrap && dd.parentNode !== wrap) wrap.appendChild(dd);
      dd.style.position=''; dd.style.top=''; dd.style.right=''; dd.style.left=''; dd.style.insetInlineEnd=''; dd.style.zIndex='';
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-10-features:717'); /* guard-ok */ }
  }
  function close(){ dd.classList.remove('show'); btn.classList.remove('active'); restore(); }
  // v-review-menu-close: «مراجعة» و«تحليل» (app-24/app-27) يوقفان انتشار نقرتهما فلا يصل مستمع الإغلاق أدناه — يناديان هذا قبل فتح نافذتيهما
  window.omranCloseTabsMenu = close;
  btn.onclick = (e) => {
    e.stopPropagation();
    if(dd.classList.contains('show')){ close(); return; }
    dd.classList.add('show'); btn.classList.add('active');
    if(isMobile()) placeFixed();
  };
  dd.addEventListener('click', (e) => {
    if(e.target.closest('button')) setTimeout(close, 150);
  });
  document.addEventListener('click', (e) => {
    if(e.target.closest('#tabsMenuDropdown') || e.target.closest('#tabDownloadWrap')) return;
    close();
  });
})();

// v207: تقسيم قائمة ⋮ الرئيسية إلى مجموعات بعناوين صغيرة
(function(){
  const dd = document.getElementById('headerMenuDropdown');
  if(!dd) return;
  const groups = [
    { title: null, ids: ['btnSettings','btnAuthToggle','btnToggleHistory'] },
    /* v-tools-groups3 (المالك ٥ سبتمبر): تجميع منطقي بثلاثة عناوين — إنشاء / أعمال / حياة يومية — بدل شبكة مكدّسة */
    { title: 'grpCreate', ids: ['btnPortraitStyle','btnQuickTemplates','btnVideoMaker','btnDesignAI','btnFashionAI','btnStudioAI'] },
    { title: 'grpBusiness', ids: ['btnAdStudio','btnStocks','btnExpense','btnCV','btnDocs','btnEmailAssist','btnConstruction'] },
    { title: 'grpLife', ids: ['btnQibla','btnOmranTV','btnOmranEdu','btnReligion','btnGov','btnTalkRoom','btnFeedback'] }
  ];
  // v433: مجموعات الإبداع/الأقسام/الأدوات في مربع الأدوات المنفصل (تبويب الأدوات)
  const ptPopup = document.getElementById('sectionsToolsPopup');
  const ptOverlay = document.getElementById('sectionsToolsOverlay');
  if(ptOverlay){
    ptOverlay.addEventListener('click', (e) => { if(e.target === ptOverlay) ptOverlay.classList.remove('show'); });
  }
  const stpCloseBtn = document.getElementById('stpCloseBtn');
  if(stpCloseBtn && ptOverlay){ stpCloseBtn.onclick = () => ptOverlay.classList.remove('show'); }
  /* v-tools-shelves: الصفحة الرئيسية صفوف اكتشاف أفقية، و«عرض الكل» يستبدل
     المحتوى داخل شاشة الأدوات نفسها. لا نافذة متداخلة ولا نسخ للأزرار. */
  let ptSectionsView = null, ptAllView = null, ptAllTitle = null, ptAllHost = null, ptAllBack = null;
  if(ptPopup){
    ptSectionsView = document.createElement('div');
    ptSectionsView.className = 'ptSectionsView';
    ptAllView = document.createElement('section');
    ptAllView.className = 'ptAllView';
    ptAllView.hidden = true;
    ptAllView.innerHTML = '<div class="ptAllHead"><button type="button" class="ptAllBack"></button><h2 class="ptAllTitle" tabindex="-1"></h2></div><div class="ptAllHost"></div>';
    ptAllTitle = ptAllView.querySelector('.ptAllTitle');
    ptAllHost = ptAllView.querySelector('.ptAllHost');
    ptAllBack = ptAllView.querySelector('.ptAllBack');
    ptAllBack.setAttribute('data-i18n-title', 'back');
    ptAllBack.title = (typeof t === 'function') ? t('back') : 'رجوع';
    ptAllBack.setAttribute('aria-label', ptAllBack.title);
    ptAllBack.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>';
    ptPopup.appendChild(ptSectionsView);
    ptPopup.appendChild(ptAllView);
  }
  // v434: أيقونات Microsoft Fluent 3D الرسمية لبطاقات تبويب الأدوات
  const STP_3D = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/';
  const STP_ICONS = {
    btnVideoMaker:  'Clapper%20board/3D/clapper_board_3d.png',
    btnDesignAI:    'Artist%20palette/3D/artist_palette_3d.png',
    btnFashionAI:   'Dress/3D/dress_3d.png',
    btnStudioAI:    'Magic%20wand/3D/magic_wand_3d.png',
    btnAdStudio:    'Megaphone/3D/megaphone_3d.png',
    btnQibla:       'Kaaba/3D/kaaba_3d.png',
    btnOmranTV:     'Television/3D/television_3d.png',
    btnStocks:      'Chart%20increasing/3D/chart_increasing_3d.png',
    btnConstruction:'Building%20construction/3D/building_construction_3d.png',
    btnOmranEdu:    'Graduation%20cap/3D/graduation_cap_3d.png',
    btnExpense:     'Money%20bag/3D/money_bag_3d.png',
    btnReligion:    'Mosque/3D/mosque_3d.png',
    btnEmailAssist: 'E-mail/3D/e-mail_3d.png',
    btnPortraitStyle:'Framed%20picture/3D/framed_picture_3d.png',
    btnTemplates:   'Light%20bulb/3D/light_bulb_3d.png',
    btnAgentMode:   'Robot/3D/robot_3d.png',
    btnInstall:     'Mobile%20phone/3D/mobile_phone_3d.png',
    btnShareApp:    'Outbox%20tray/3D/outbox_tray_3d.png',
    btnFeedback:    'Speech%20balloon/3D/speech_balloon_3d.png',
    btnTalkRoom:    'Speaking%20head/3D/speaking_head_3d.png' // v-talk-room
  };
  function stpApply3d(b, id){
    const path = STP_ICONS[id];
    if(!path) return;
    const img = document.createElement('img');
    img.className = 'stp3d';
    img.loading = 'lazy';
    img.alt = '';
    img.src = STP_3D + path;
    b.insertBefore(img, b.firstChild);
    b.classList.add('has3d');
  }
  groups.forEach(g => {
    if(g.title && ptPopup){
      const section = document.createElement('section');
      section.className = 'ptSection';
      section.setAttribute('data-tools-group', g.title);
      const head = document.createElement('div');
      head.className = 'ptSectionHead';
      const h = document.createElement('h2');
      h.className = 'ptSectionTitle';
      const lbl = document.createElement('span');
      lbl.setAttribute('data-i18n', g.title);
      lbl.textContent = (typeof t === 'function') ? t(g.title) : g.title;
      h.appendChild(lbl);
      const controls = document.createElement('div');
      controls.className = 'ptShelfControls';
      const all = document.createElement('button');
      all.type = 'button';
      all.className = 'ptViewAll';
      all.setAttribute('data-i18n', 'portraitStyleBrowseAll');
      all.textContent = (typeof t === 'function') ? t('portraitStyleBrowseAll') : 'عرض الكل';
      const prev = document.createElement('button');
      prev.type = 'button'; prev.className = 'ptShelfArrow ptShelfPrev'; prev.innerHTML = '‹';
      const next = document.createElement('button');
      next.type = 'button'; next.className = 'ptShelfArrow ptShelfNext'; next.innerHTML = '›';
      prev.setAttribute('aria-label', '‹ ' + lbl.textContent);
      next.setAttribute('aria-label', '› ' + lbl.textContent);
      controls.appendChild(all);
      head.appendChild(h); head.appendChild(controls);
      const carouselShell = document.createElement('div');
      carouselShell.className = 'ptCarouselShell';
      const viewport = document.createElement('div');
      viewport.className = 'ptCarousel';
      const track = document.createElement('div');
      track.className = 'ptGrid ptTrack';
      const start = document.createElement('i');
      start.className = 'ptSentinel ptSentinelStart';
      start.setAttribute('aria-hidden', 'true');
      const end = document.createElement('i');
      end.className = 'ptSentinel ptSentinelEnd';
      end.setAttribute('aria-hidden', 'true');
      track.appendChild(start);
      g.ids.forEach(id => {
        const b = document.getElementById(id);
        if(!b) return;
        /* v-tools-pause: الأداة المخفيّة مؤقّتًا لا تدخل الصفّ (فلا تُحسب في الأسهم و«عرض الكل»)، وتبقى في ⋮ مخفيّة */
        if(OMRAN_PAUSED_TOOLS.indexOf(id) >= 0){ b.hidden = true; b.style.setProperty('display', 'none', 'important'); return; }
        track.appendChild(b); stpApply3d(b, id);
      });
      track.appendChild(end);
      viewport.appendChild(track);
      carouselShell.appendChild(viewport);
      carouselShell.appendChild(prev);
      carouselShell.appendChild(next);
      section.appendChild(head); section.appendChild(carouselShell);
      ptSectionsView.appendChild(section);
      /* v-tools-back (طلب عمران ١ سبتمبر): اختيار ميزة كان يغلق مربع
         الأدوات تحتها — فإغلاق الميزة يرمي المستخدم للمحادثة بدل «نقطة
         خلف». كل الميزات تفتح فوق المربع (تدقيق z-index للسبع عشرة)،
         فنبقيه مفتوحًا: إغلاق الميزة يكشف المربع، وإغلاق المربع نفسه
         (✕ أو الخلفية) يعود للمحادثة. */
    } else {
      g.ids.forEach(id => { const b = document.getElementById(id); if(b && b.parentElement === dd) dd.appendChild(b); });
    }
  });
  if(ptPopup && ptSectionsView && ptAllView){
    let allState = null, historyToken = 0;
    const cards = (track) => Array.from(track.children).filter(el => el.matches && el.matches('button.btn'));
    const moveShelf = (section, delta) => {
      const viewport = section.querySelector('.ptCarousel'), list = cards(section.querySelector('.ptTrack'));
      if(!viewport || !list.length) return;
      const vr = viewport.getBoundingClientRect();
      const visible = list.map((el, i) => ({ el, i, r:el.getBoundingClientRect() }))
        .filter(x => x.r.left >= vr.left - 2 && x.r.right <= vr.right + 2);
      const first = visible.length ? visible[0].i : 0;
      const amount = Math.max(1, visible.length - 1);
      const target = list[Math.max(0, Math.min(list.length - 1, first + delta * amount))];
      if(!target) return;
      try{ target.scrollIntoView({ behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'nearest', inline:'start' }); }
      catch(e){ try{ target.scrollIntoView(); }catch(_){ __swallow(_, 'tools:shelf-scroll'); } }
    };
    /* v-hw-tools-grid (المالك ٢٨ سبتمبر بعد نشر v-shelf-nocomposite: «الحين أبطأ كثير، وما توقف آخر صورة، واحذف
       الدوائر اللي فيها الأسهم»): تطبيق هواوي يرسم بالمعالج المركزيّ (v-cpu-raster)، فالصفّ الأفقيّ يا ماسح مركّب
       يفرغ (فيديو ١٧:٤٦) يا سحب بـJS يعيد رسم النافذة كلّها مع كلّ حركة إصبع فيبطؤ. داخل تطبيق هواوي لا سحب
       جانبيّ إذن: كلّ قسم شبكة عموديّة ببطاقاته كلّها (شكل الأدوات قبل الصفوف، وكان سليمًا على الجهاز نفسه)، بلا
       أسهم ولا «عرض الكل». البوّابة: جسر OmranRender (1.3.12+) أو html.store-safe (selfdiag.js المتزامن يضبطه من
       ?store=huawei قبل الحزمة). الحاسوب والمتصفّحات على الصفوف كما هي. */
    /* v-tools-one-col (المالك بلقطة من جهازه: «رجّعلي في الأدوات نفس قبل… نفس هاذي»): الشكل المطلوب
       بطاقة واحدة بعرض كامل في الصفّ. البوّابة نفسها تُوسَّع للهواتف والتابلت (حتّى ١٠٢٤) بدل قاعدة CSS مستقلّة — فتُعاد
       استعمال قواعد الشبكة القائمة وإخفاء الأسهم و«عرض الكل»، ويبقى سحب الرجوع يعمل (app-05-swipe-back
       يسمح به فوق .ptHwGrid ويحجبه فوق الصفّ الأفقيّ). الحاسوب على صفوفه كما هو. */
    const ptHwGrid = (() => { try{
      if((window.OmranRender && typeof window.OmranRender.mode === 'function') || document.documentElement.classList.contains('store-safe')) return true;
      return !!(window.matchMedia && window.matchMedia('(max-width:1024px)').matches);
    }catch(e){ return false; } })();
    if(ptHwGrid) ptSectionsView.classList.add('ptHwGrid');
    const closeAll = (restoreFocus) => {
      if(!allState) return;
      const s = allState, track = ptAllHost.querySelector('.ptTrack');
      if(track) s.viewport.appendChild(track);
      ptAllView.hidden = true;
      ptSectionsView.hidden = false;
      allState = null;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        ptPopup.scrollTop = s.top;
        s.viewport.scrollLeft = s.left;
        if(restoreFocus && s.opener) try{ s.opener.focus(); }catch(e){ __swallow(e, 'tools:focus-return'); }
      }));
    };
    const openAll = (section, opener) => {
      const viewport = section.querySelector('.ptCarousel'), track = section.querySelector('.ptTrack');
      const title = section.querySelector('.ptSectionTitle');
      if(!viewport || !track || !title) return;
      historyToken++;
      allState = { section, viewport, opener, top:ptPopup.scrollTop, left:viewport.scrollLeft, token:historyToken };
      ptAllTitle.textContent = title.textContent;
      ptSectionsView.hidden = true;
      ptAllView.hidden = false;
      ptAllHost.appendChild(track);
      ptPopup.scrollTop = 0;
      try{ history.pushState({ omranToolsAll:historyToken }, '', location.href); }catch(e){ __swallow(e, 'tools:history-push'); }
      requestAnimationFrame(() => { try{ ptAllTitle.focus(); }catch(e){ __swallow(e, 'tools:focus-title'); } });
    };
    ptAllBack.onclick = () => {
      if(allState && history.state && history.state.omranToolsAll === allState.token) history.back();
      else closeAll(true);
    };
    if(ptOverlay){
      ptOverlay.__omranSwipeBackStep = () => {
        if(!allState) return false;
        if(history.state && history.state.omranToolsAll === allState.token) history.back();
        else closeAll(true);
        return true;
      };
    }
    /* v-back-layers: الأدوات صار لها مدخل في التاريخ (app-05-swipe-back) — رجوع من أداة فُتحت فوق «عرض الكل» يصل إلى مدخل
       «عرض الكل» نفسه، فلا يُغلق المستوى إلّا إن لم يعد مدخله هو الحاليّ */
    window.addEventListener('popstate', () => { if(allState && !(history.state && history.state.omranToolsAll === allState.token)) closeAll(true); });
    ptSectionsView.querySelectorAll('.ptSection').forEach(section => {
      const viewport = section.querySelector('.ptCarousel');
      if(viewport && typeof window.omranStripDesktopScroll === 'function') window.omranStripDesktopScroll(viewport); /* v-desk-strips: العجلة والسحب على الكمبيوتر — «التمرير بالماوس» الذي يذكره قرار إخفاء الأسهم */
      const start = section.querySelector('.ptSentinelStart'), end = section.querySelector('.ptSentinelEnd');
      const all = section.querySelector('.ptViewAll'), prev = section.querySelector('.ptShelfPrev'), next = section.querySelector('.ptShelfNext');
      const edge = { start:false, end:false, seenStart:false, seenEnd:false };
      const paint = () => {
        if(!edge.seenStart || !edge.seenEnd) return;
        const noOverflow = edge.start && edge.end;
        section.classList.toggle('ptNoOverflow', noOverflow);
        prev.disabled = edge.start; next.disabled = edge.end;
        prev.hidden = noOverflow || edge.start; next.hidden = noOverflow || edge.end; all.hidden = noOverflow;
      };
      try{
        const observer = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            const k = entry.target === start ? 'start' : 'end';
            edge[k] = entry.isIntersecting && entry.intersectionRatio >= .9;
            edge[k === 'start' ? 'seenStart' : 'seenEnd'] = true;
          });
          paint();
        }, { root:viewport, threshold:[0, .9, 1] });
        observer.observe(start); observer.observe(end);
      }catch(e){
        all.hidden = false; prev.hidden = false; next.hidden = false;
      }
      prev.onclick = () => moveShelf(section, -1);
      next.onclick = () => moveShelf(section, 1);
      all.onclick = () => openAll(section, all);
    });
    if(ptOverlay && window.MutationObserver){
      new MutationObserver(() => {
        if(ptOverlay.classList.contains('show') || !allState) return;
        const hadHistory = history.state && history.state.omranToolsAll === allState.token;
        closeAll(false);
        if(hadHistory) try{ history.back(); }catch(e){ __swallow(e, 'tools:history-clean'); }
      }).observe(ptOverlay, { attributes:true, attributeFilter:['class'] });
    }
  }
  // v214: تسجيل الخروج دائمًا آخر خانة في القائمة
  const lastLogout = document.getElementById('btnMenuLogout');
  if(lastLogout) dd.appendChild(lastLogout);
})();

// v207: إغلاق الإعدادات بالضغط في أي مكان خارجها
(function(){
  const dlg = document.getElementById('settingsDialog');
  if(!dlg) return;
  dlg.addEventListener('click', (e) => {
    if(e.target === dlg){
      const r = dlg.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if(!inside) dlg.close();
    }
  });
})();

// «المتصفح» (v361) — خانة بحث ويب مربوطة بالمحادثة الحالية: المستخدم يكتب
// موضوعًا، يُرسَل داخل نفس المحادثة عبر sendPrompt() فيكمّل النموذج على نفس
// السياق (بحث حي + ربط بالكلام السابق). الدخول والخروج بحرية؛ الموضوع محفوظ.
(function(){
  const b = document.getElementById('omranBtnWeb') || document.getElementById('btnPreviewToggle');
  if(!b) return;
  try{ if(localStorage.getItem('previewEnabled') === 'off') localStorage.removeItem('previewEnabled'); }catch(e){ __swallow(e, "misc:app-10-features#11"); }
  function isAr(){ return (typeof lang === 'undefined' || !lang || lang === 'ar' || lang === 'ur'); }
  function openBrowserBox(){
    const ar = isAr();
    const dir = ar ? 'rtl' : 'ltr';
    let old = document.getElementById('webBrowserOverlay');
    if(old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'webBrowserOverlay';
    ov.dir = dir;
    ov.style.cssText = 'position:fixed; inset:0; z-index:950; background:rgba(0,0,0,.6); backdrop-filter:blur(4px); display:flex; align-items:flex-start; justify-content:center; padding:14vh 16px 16px;';
    const card = document.createElement('div');
    card.style.cssText = 'width:100%; max-width:560px; background:var(--panel,#000000); border:1px solid rgba(255,255,255,.12); border-radius:16px; box-shadow:0 20px 60px rgba(0,0,0,.5); overflow:hidden;';
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex; align-items:center; gap:8px; padding:12px 14px; border-bottom:1px solid rgba(255,255,255,.08);';
    bar.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8b8ba7" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>' +
      '<input id="webBrowserInput" type="text" autocomplete="off" placeholder="' + (ar ? 'ابحث في الويب وتابع نفس الموضوع…' : 'Search the web, continue the same topic…') + '" style="flex:1; background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.1); border-radius:10px; color:#fff; font-size:15px; padding:11px 13px; outline:none;">' +
      '<button id="webBrowserGo" type="button" style="flex-shrink:0; background:var(--accent,#6b7280); border:none; color:#fff; border-radius:10px; padding:11px 15px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;"><svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg></button>';
    const hint = document.createElement('div');
    hint.style.cssText = 'padding:10px 16px 14px; color:#8b8ba7; font-size:12.5px; line-height:1.7;';
    hint.textContent = ar ? 'اكتب موضوعك وبيكمّل مع محادثتك الحالية على نفس السياق. اضغط خارج الصندوق للإغلاق.' : 'Type your topic — it continues within your current chat and context. Tap outside to close.';
    card.appendChild(bar); card.appendChild(hint); ov.appendChild(card);
    document.body.appendChild(ov);
    const input = document.getElementById('webBrowserInput');
    setTimeout(() => { try{ input.focus(); }catch(e){ __swallow(e, "ui:app-10-features#12"); } }, 50);
    function go(){
      const q = (input.value || '').trim();
      if(!q) return;
      ov.remove();
      try{ if(typeof closeDrawers === 'function') closeDrawers(); }catch(e){ __swallow(e, "ui:app-10-features#13"); }
      try{
        const p = document.getElementById('prompt');
        if(p){
          p.value = q;
          p.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if(typeof sendPrompt === 'function') sendPrompt();
      }catch(e){ __swallow(e, "misc:app-10-features#14"); }
    }
    document.getElementById('webBrowserGo').onclick = go;
    input.addEventListener('keydown', (ev) => { if(ev.key === 'Enter'){ ev.preventDefault(); go(); } });
    ov.addEventListener('click', (ev) => { if(ev.target === ov) ov.remove(); });
  }
  b.onclick = (e) => {
    e.stopPropagation();
    openBrowserBox();
    setTimeout(() => {
      const p = document.getElementById('plusToolsPopup'); if(p) p.classList.remove('show');
      if(typeof closeHeaderMenu === 'function') try{ closeHeaderMenu(); }catch(e2){ __swallow(e2, "ui:app-10-features#15"); }
    }, 100);
  };
})();

// 🕰️ آلة الزمن — عرض واسترجاع إصدارات المشروع
(function(){
  const btn = document.getElementById('btnTimeMachine');
  if(!btn) return;
  btn.onclick = () => {
    const cur = getCurrent();
    const isAr = (typeof lang === 'undefined' || !lang || lang === 'ar' || lang === 'ur');
    const hist = (cur && cur.codeHistory) ? cur.codeHistory.slice().reverse() : [];
    let old = document.getElementById('tmOverlay');
    if(old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'tmOverlay';
    ov.style.cssText = 'position:fixed; inset:0; z-index:900; background:rgba(0,0,0,.75); backdrop-filter:blur(3px); display:flex; align-items:center; justify-content:center; padding:16px;';
    const box = document.createElement('div');
    box.style.cssText = 'background:#12151d; border-radius:14px; max-width:560px; width:100%; max-height:80vh; display:flex; flex-direction:column; overflow:hidden;';
    const head = document.createElement('div');
    head.style.cssText = 'display:flex; align-items:center; gap:10px; padding:14px 16px; font-size:14px; font-weight:700;';
    /* v-i18n-14: آلة الزمن كانت عربيّ/إنجليزيّ فقط — نصوصها عبر __bT (القاموس __BI) وتاريخها بلغة الواجهة */
    const __tmT = (a, e) => ((typeof window.__bT === 'function') ? window.__bT(a, e) : (isAr ? a : e));
    head.innerHTML = '<span>🕰️ ' + __tmT('آلة الزمن — إصدارات المشروع', 'Time Machine — project versions') + '</span><span style="flex:1;"></span>';
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✖';
    closeBtn.style.cssText = 'background:none; border:none; color:#fff; cursor:pointer; font-size:15px;';
    closeBtn.onclick = () => ov.remove();
    head.appendChild(closeBtn);
    box.appendChild(head);
    const body = document.createElement('div');
    body.style.cssText = 'overflow:auto; flex:1; padding:0 16px 16px;';
    if(!hist.length){
      body.innerHTML = '<div style="color:#98a0b3; padding:12px 0;">' + __tmT('لا توجد إصدارات محفوظة بعد — كل تعديل على الكود ينحفظ هنا تلقائيًا.', 'No saved versions yet — every code change is saved here automatically.') + '</div>';
    }
    hist.forEach((h, idx) => {
      const isCurrent = cur.code === h.code;
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; align-items:center; gap:10px; padding:10px 0; font-size:13px;';
      const d = new Date(h.ts);
      const when = d.toLocaleString(isAr ? 'ar-AE' : ((typeof lang !== 'undefined' && lang && lang !== 'en') ? (({ zh:'zh-CN', fil:'fil-PH' })[lang] || lang) : 'en-GB'), { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
      const info = document.createElement('span');
      info.style.cssText = 'flex:1; color:' + (isCurrent ? 'var(--accent2,#00e0b8)' : '#e8eaf1') + ';';
      info.textContent = (isCurrent ? '✅ ' : '') + when + ' — ' + Math.round(h.code.length / 1024) + 'KB';
      row.appendChild(info);
      if(!isCurrent){
        const diffB = document.createElement('button');
        diffB.className = 'btn';
        diffB.style.cssText = 'font-size:12px; padding:5px 10px;';
        diffB.textContent = '🔀';
        diffB.title = __tmT('الفروقات', 'Diff');
        diffB.onclick = () => showCodeDiff(cur.code, h.code, when);
        row.appendChild(diffB);
        const restB = document.createElement('button');
        restB.className = 'btn';
        restB.style.cssText = 'font-size:12px; padding:5px 10px;';
        restB.textContent = __tmT('↩️ استرجاع', '↩️ Restore');
        restB.onclick = () => {
          cur.code = h.code;
          cur.codeType = h.codeType || 'html';
          saveState();
          renderAll(true);
          ov.remove();
        };
        row.appendChild(restB);
      }
      body.appendChild(row);
    });
    box.appendChild(body);
    ov.appendChild(box);
    ov.onclick = (e) => { if(e.target === ov) ov.remove(); };
    document.body.appendChild(ov);
  };
})();

// 🖼️ صور → PDF (client-side, no API cost)
(function(){
  const btn = document.getElementById('btnImgToPdf');
  const input = document.getElementById('imgToPdfInput');
  if(!btn || !input) return;
  /* v-pdf-file: محمّل مشترك واحد في app-05 (النسخة الموطّنة أولًا ثم CDN) */
  function loadJsPdf(){ return omranLoadJsPdf(); }
  function readImage(file){
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => resolve({ img, dataUrl: fr.result });
        img.onerror = reject;
        img.src = fr.result;
      };
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
  }
  /* v-pdf-docs (شكوى عمران: «فقط صورة أقدر أحمّل»): الزرّ كان يقبل الصور وحدها (accept=image/* يفتح
     المعرض فقط في أندرويد). الآن: صور + Word (.docx) + نصوص (txt/md/csv/log/json…) — كلّها داخل
     المتصفّح بلا خادم ولا رصيد. «PDF» و«.doc» القديم وExcel/PowerPoint تُتخطّى برسالة تسمّيها. */
  const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  function pdfKindOf(f){
    const n = String((f && f.name) || ''), ty = String((f && f.type) || '');
    if(ty.indexOf('image/') === 0 || /\.(jpe?g|png|gif|webp|bmp|hei[cf]|avif)$/i.test(n)) return 'image';
    if(ty === DOCX_MIME || /\.docx$/i.test(n)) return 'docx';
    if(/\.(html?|rtf|xml)$/i.test(n) || ty === 'text/html' || ty === 'text/rtf') return 'other';
    if(ty.indexOf('text/') === 0 || /\.(txt|md|markdown|csv|tsv|log|json|ini|ya?ml)$/i.test(n)) return 'text';
    return 'other';
  }
  function fmtPdf(key, vars){
    return String(t(key)).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined) ? vars[k] : m);
  }
  /* «نوت باد» العربيّ القديم يحفظ بترميز ويندوز ١٢٥٦ لا UTF-8 — بلا هذا يخرج النصّ رموزًا */
  async function readTextFile(file){
    const bytes = new Uint8Array(await file.arrayBuffer());
    if(bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(bytes);
    if(bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(bytes);
    try{ return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch(e){ __swallow(e, 'pdf:not-utf8'); }
    try{ return new TextDecoder('windows-1256').decode(bytes); }
    catch(e){ __swallow(e, 'pdf:no-1256'); return new TextDecoder('utf-8').decode(bytes); }
  }
  /* كلّ سطر كتلة: السطر لا يُقطع عند حافّة الصفحة، واتّجاهه يُكتشف من حروفه (عربيّ/إنجليزيّ) */
  function textBlocks(text, title){
    const lines = String(text || '').slice(0, 400000).replace(/\r\n?/g, '\n').split('\n').slice(0, 20000);
    const out = [];
    if(title) out.push({ html: '<div dir="auto" style="font-weight:700;font-size:18px;margin-bottom:10px;">' + msgEscapeHtml(title) + '</div>' });
    lines.forEach((ln) => out.push({ html: '<div dir="auto" style="white-space:pre-wrap;word-break:break-word;">' + (ln.trim() ? msgEscapeHtml(ln.replace(/\t/g, '    ')) : '&nbsp;') + '</div>' }));
    if(out.length) out[0].newpage = true;
    return out;
  }
  /* mammoth يحوّل Word إلى HTML (عناوين/قوائم/جداول/صور)؛ نمرّره بقائمة بيضاء قبل أن يلمس الصفحة
     فلا وسم ولا خاصّية (onerror/href/style) من ملفّ غريب تصل إلى DOM التطبيق */
  async function docxBlocks(file, title){
    await omranLoadMammoth();
    const res = await window.mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
    const doc = new DOMParser().parseFromString('<!doctype html><body>' + res.value, 'text/html');
    doc.querySelectorAll('script,style,iframe,object,embed,link,meta,form,svg,audio,video').forEach((n) => n.remove());
    doc.body.querySelectorAll('*').forEach((el) => {
      Array.from(el.attributes).forEach((a) => {
        const n = a.name.toLowerCase();
        const ok = n === 'colspan' || n === 'rowspan' || n === 'alt' || (n === 'src' && el.tagName === 'IMG' && /^data:image\//i.test(a.value));
        if(!ok) el.removeAttribute(a.name);
      });
      if(/^(P|H[1-6]|LI|TD|TH|UL|OL)$/.test(el.tagName)) el.setAttribute('dir', 'auto');
    });
    const out = [];
    if(title) out.push({ html: '<div dir="auto" style="font-weight:700;font-size:18px;margin-bottom:10px;">' + msgEscapeHtml(title) + '</div>' });
    Array.from(doc.body.children).forEach((el) => {
      const tag = el.tagName;
      if(tag === 'UL' || tag === 'OL'){
        /* القائمة الطويلة تُوزَّع بنودها على الصفحات؛ start يحفظ الترقيم */
        Array.from(el.children).forEach((li, k) => out.push({ html: '<' + tag.toLowerCase() + ' dir="auto"' + (tag === 'OL' ? ' start="' + (k + 1) + '"' : '') + '>' + li.outerHTML + '</' + tag.toLowerCase() + '>' }));
      } else out.push({ html: el.outerHTML });
    });
    if(!out.length || (title && out.length === 1)) throw new Error('empty-doc');
    out[0].newpage = true;
    return out;
  }
  async function imageBlock(file){
    const dec = await readImage(await omranNormalizeImageFile(file));
    const img = dec.img;
    const cv = document.createElement('canvas');
    const sc = Math.min(1, 1600 / Math.max(img.width, img.height));
    cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
    const cx = cv.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(img, 0, 0, cv.width, cv.height);
    return [{ html: '<img alt="" src="' + cv.toDataURL('image/jpeg', 0.82) + '">', newpage: true, alone: true }];
  }
  /* ملفّات مختلطة أو وثائق: تُرتَّب كما اختارها المستخدم في ملفّ PDF واحد، والتالف يُتخطّى ويُسمّى */
  async function runPdfDocs(all){
    const failed = [], skipped = [];
    let added = 0, outcome = null;
    btn.disabled = true;
    try{
      const blocks = [];
      const multi = all.length > 1;
      for(const f of all){
        const kind = pdfKindOf(f);
        if(kind === 'other'){ skipped.push(f.name || f.type || '?'); continue; }
        try{
          const part = kind === 'image' ? await imageBlock(f)
            : kind === 'docx' ? await docxBlocks(f, multi ? f.name : '')
            : textBlocks(await readTextFile(f), multi ? f.name : '');
          if(part.length){ part.forEach((b) => blocks.push(b)); added++; } /* لا spread: آلاف الكتل تتجاوز حدّ وسائط الدالّة */
        }catch(e){
          failed.push((f.name || '?') + ' (' + String((e && e.message) || e).slice(0, 60) + ')');
          __swallow(e, 'pdf:doc-read');
        }
      }
      if(added){
        const only = all.length === 1 ? String(all[0].name || '').replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|]+/g, '_').trim() : '';
        outcome = await omranExportPagedPdfFile(blocks, { fileName: (only || 'omran-docs') + '.pdf' });
      }
    }catch(err){
      try{
        fetch('/api/system?action=client-errors', { method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({
            message: 'DOC2PDF FAIL: ' + String((err && err.message) || err).slice(0,120)
              + ' — types: ' + all.map(f => f.type || f.name || '?').slice(0,5).join(','),
            source: 'doc-to-pdf', url: location.href, ua: navigator.userAgent
          }), keepalive: true
        }).catch(function(){ /* guard-ok: الإبلاغ لا يعطل شيئًا */ });
      }catch(e2){ __swallow(e2, 'doc2pdf:report'); }
      failed.push(String((err && err.message) || err).slice(0, 120));
    }
    btn.disabled = false;
    try{ input.value = ''; }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-10-features:1263'); /* guard-ok — cleanup */ }
    const notes = [];
    if(outcome && outcome.truncated) notes.push(fmtPdf('pdfDocTruncated', { n: outcome.pages }));
    if(skipped.length) notes.push(fmtPdf('pdfDocSkipped', { n: skipped.length, names: skipped.slice(0, 3).join('، ') }));
    if(failed.length) notes.push(fmtPdf('pdfDocFail', { why: failed.slice(0, 3).join(' | ') }));
    if(notes.length) alert(notes.join('\n'));
  }
  let __pdfPickHandled = false;
  async function runPdfFiles(rawFiles){
    const all = Array.from(rawFiles || []);
    if(all.some(f => pdfKindOf(f) !== 'image')) return runPdfDocs(all);
    const files = all;
    /* v-attach-picker-v3: مسح input.value يُؤجَّل إلى ما بعد قراءة الصور.
       مسحه هنا (قبل القراءة) يفصل الملفّ عن مصدره داخل غلاف أندرويد
       (content://) فتفشل كلّ الصور بصمت ولا يُنتَج PDF — نفس فخّ v405. */
    if(!files.length){ try{ input.value = ''; }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-10-features:1278'); /* guard-ok — cleanup */ } return; }
    const isAr = (typeof lang === 'undefined' || !lang || lang === 'ar' || lang === 'ur');
    btn.disabled = true;
    /* v-img2pdf-heic (لقطة عمران ١ سبتمبر): صورة واحدة بصيغة لا يفكها
       المتصفح (HEIC من كاميرات هواوي/آيفون) كانت تُفشل العملية كلها برسالة
       عامة. الآن: الصورة الفاشلة تُتخطى، والرسالة تسمي السبب، والفشل يُبلغ
       لوحة الأخطاء ليُشخَّص عن بُعد. */
    const failedNames = [];
    let added = 0;
    try{
      await loadJsPdf();
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      for(let i = 0; i < files.length; i++){
        let decoded;
        try{
          /* v-heic: تحويل HEIC إلى JPEG محليًا قبل الفك */
          const nf = await omranNormalizeImageFile(files[i]);
          decoded = await readImage(nf);
        }
        catch(e){ failedNames.push(files[i].name || files[i].type || '?'); continue; }
        const img = decoded.img;
        // draw to canvas as JPEG to keep the PDF small and support all formats
        const cv = document.createElement('canvas');
        const maxSide = 1600; /* v-pdf-big: صفحات أخفّ حتى تمرّ ٥ صور وأكثر عبر رابط الخادم */
        const sc = Math.min(1, maxSide / Math.max(img.width, img.height));
        cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        const cx = cv.getContext('2d');
        cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(img, 0, 0, cv.width, cv.height);
        const jpg = cv.toDataURL('image/jpeg', 0.82);
        const margin = 24;
        const fit = Math.min((pw - margin * 2) / cv.width, (ph - margin * 2) / cv.height);
        const w = cv.width * fit, h = cv.height * fit;
        if(added > 0) pdf.addPage();
        pdf.addImage(jpg, 'JPEG', (pw - w) / 2, (ph - h) / 2, w, h);
        added++;
      }
      if(!added) throw new Error('no-decodable-images');
      /* v-pdf-universal: pdf.save() = رابط تنزيل لا يعمل داخل الأغلفة —
         المسار الموحد: جسر الآيفون ← ورقة مشاركة النظام ← تنزيل عادي. */
      await omranSaveBlob(pdf.output('blob'), 'omran-images.pdf');
      if(failedNames.length){
        alert(isAr
          ? 'تم إنشاء الـPDF، لكن تخطّيت ' + failedNames.length + ' صورة بصيغة غير مدعومة (HEIC؟): ' + failedNames.slice(0,3).join('، ')
          : 'PDF created, but ' + failedNames.length + ' unsupported image(s) were skipped (HEIC?): ' + failedNames.slice(0,3).join(', '));
      }
    }catch(err){
      try{
        fetch('/api/system?action=client-errors', { method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({
            message: 'IMG2PDF FAIL: ' + String((err && err.message) || err).slice(0,120)
              + ' — types: ' + files.map(f => f.type || f.name || '?').slice(0,5).join(','),
            source: 'img-to-pdf', url: location.href, ua: navigator.userAgent
          }), keepalive: true
        }).catch(function(){ /* guard-ok: الإبلاغ لا يعطل شيئًا */ });
      }catch(e2){ __swallow(e2, 'img2pdf:report'); }
      /* v-heic-diag: الرسالة تطبع السبب الفعلي واسم/نوع الملف — سكرينشوت
         المستخدم يصير هو التشخيص الكامل بدل جولات تخمين. */
      const detParts = [];
      if(failedNames.length) detParts.push(failedNames.slice(0,3).join('، '));
      detParts.push(files.map(f => (f.type || '?').replace('image/','')).slice(0,4).join('،'));
      if(window.__omranHeicErr) detParts.push(window.__omranHeicErr);
      detParts.push(String((err && err.message) || err).slice(0,120));
      const heicish = files.some(f => /hei[cf]/i.test((f.type || '') + (f.name || '')));
      alert((heicish
        ? (isAr ? 'تعذر فك صور HEIC هذه بالذات.' : 'Could not decode these specific HEIC photos.')
        : (isAr ? 'تعذر قراءة الصور المحددة.' : 'Could not read the selected images.'))
        + '\n' + (isAr ? 'التفاصيل: ' : 'Details: ') + detParts.filter(Boolean).join(' | '));
    }
    btn.disabled = false;
    try{ input.value = ''; }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-10-features:1351'); /* guard-ok — cleanup */ }
  }
  // v-attach-picker-v3: تُعاد الوعدة للمراقب فلا يُمسح input.value قبل أن
  // تنتهي قراءة الصور فعلًا (فصل الملفّ عن مصدره يُفشل القراءة بصمت).
  btn.onclick = () => { __pdfPickHandled = false; if(typeof omranPickerPrep === 'function') omranPickerPrep(input); /* v-attach-huawei */ input.click(); omranWatchFilePicker(input, (files) => { if(!__pdfPickHandled){ __pdfPickHandled = true; return runPdfFiles(files); } }); };
  input.onchange = () => { if(__pdfPickHandled) return; __pdfPickHandled = true; runPdfFiles(input.files); };
})();

// Brand title: click = home, text follows language
(function(){
  const h1 = document.querySelector('header h1');
  /* v-logo-soft (شكوى: «الصفحة تومض كأني أسويله أبديت»): الشعار كان يعيد
     تحميل الصفحة كاملة — ولمسه سهل على الآيفون فتومض الشاشة وتعيد الإقلاع.
     صار يرجع للرئيسية داخل الصفحة نفسها بلا أي إعادة تحميل. */
  /* v-logo-keep (شكوى عمران ٣١ أغسطس: «إذا أضغط على كلمة عمران يفتح محادثة
     جديدة»): الشعار كان ينقر زر «الرئيسية» فيُنشئ محادثة جديدة — ولمسه سهل
     أعلى الشاشة فتضيع المحادثة الحالية من قدام المستخدم. صار غير مدمر:
     يقفل الأدراج ويرجع لأعلى المحادثة فقط. محادثة جديدة = زر + أو الرئيسية. */
  if(h1) h1.onclick = () => {
    try{ saveState(); }catch(_){ __swallow(_, "save:app-10-features#16"); }
    try{ if(typeof closeDrawers === 'function') closeDrawers(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-10-features:1371'); /* guard-ok */ }
    try{ window.scrollTo(0, 0); const m = document.getElementById('messages'); if(m) m.scrollTop = 0; }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-10-features:1372'); /* guard-ok */ }
  };
  /* v-om-brand (طلب عمران ٢٥ سبتمبر): شعار «OM Ai» بنجومه الثلاث واحد لكلّ اللغات
     ومكتوب في index.html بأبعاده (لا قفزة)، فلا تبديل صورة حسب اللغة — بدّل شعار
     «عمران» الخاصّ بكلّ لغة (v-brand-l10n). يبقى نسخه إلى رأس القائمة الجانبيّة. */
  const syncBrand = () => {
    const bt = document.getElementById('brandTitle');
    if(bt){
      const sb = document.getElementById('sidebarBrand');
      if(sb){ sb.innerHTML = bt.innerHTML; if(h1 && !sb.onclick) sb.onclick = h1.onclick; }
    }
  };
  syncBrand();
  window.__syncBrandTitle = syncBrand;
})();
btnToggleProjects.onclick = () => { openDrawer(sidebarEl); closeHeaderMenu(); };

backdropEl.onclick = closeDrawers;
// v-drawer-close + v-sb-collapse (طلب المالك): سهم القائمة الجانبيّة —
// على الجوّال يسكر الدرج، وعلى سطح المكتب يطوي العمود (مثل طيّ لوحة العمل) مع مقبض إعادة فتح.
try{
  const __sbClose = document.getElementById('sidebarCloseBtn');
  let __sbReopen = document.getElementById('sbReopen');
  if(!__sbReopen){
    __sbReopen = document.createElement('button');
    __sbReopen.id = 'sbReopen'; __sbReopen.type = 'button';
    /* v-nav-cards-menus: الوصف بمفتاح الترجمة (١٤ لغة) لا بنصّ عربيّ ثابت — data-i18n يعيد كتابته مع كلّ تبديل لغة */
    try{ const __sbT = t('sidePanelTitle'); __sbReopen.setAttribute('aria-label', __sbT); __sbReopen.title = __sbT; }catch(e){ __swallow(e, "ui:app-10-features#sb-reopen-i18n"); }
    __sbReopen.setAttribute('data-i18n', '[aria-label]sidePanelTitle'); __sbReopen.setAttribute('data-i18n-title', 'sidePanelTitle');
    __sbReopen.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>';
    document.body.appendChild(__sbReopen);
  }
  const __setSB = (collapsed) => {
    sidebarEl.classList.toggle('sbCollapsed', collapsed);
    const __rz1 = document.getElementById('resizer1');
    if(__rz1) __rz1.classList.toggle('sbCollapsed', collapsed);
    document.body.classList.toggle('sbCollapsedMode', collapsed);
    try{ localStorage.setItem('sidebarCollapsed', collapsed ? '1' : '0'); }catch(e){ __swallow(e, "save:app-10-features#sb-collapse"); }
  };
  if(__sbClose) __sbClose.onclick = () => {
    if(document.documentElement.classList.contains('mobile-ui')) closeDrawers();
    else __setSB(true);
  };
  __sbReopen.onclick = () => __setSB(false);
  try{ if(localStorage.getItem('sidebarCollapsed') === '1' && !document.documentElement.classList.contains('mobile-ui')) __setSB(true); }catch(e){ __swallow(e, "ui:app-10-features#sb-restore"); }
}catch(e){ __swallow(e, "ui:app-10-features#drawer-close"); }

/* ---------- Header "more" dropdown (📂 projects / 📲 install / 🚪 logout) ---------- */
const btnHeaderMenu = $('#btnHeaderMenu');
const headerMenuDropdown = $('#headerMenuDropdown');
function closeHeaderMenu(){
  headerMenuDropdown.classList.remove('show');
  btnHeaderMenu.classList.remove('active');
  const qc = $('#quickChips');
  if(qc) qc.style.display = '';
  const msgs = $('#messages');
  if(msgs) msgs.style.visibility = '';
  const pf = $('#previewFrame');
  if(pf) pf.style.visibility = '';
  const pc = $('#panel-code');
  if(pc) pc.style.visibility = '';
}
// v202: بعض نصوص الترجمة تحتوي إيموجي (مثل 📈/✅) — ننظف تسميات قائمة الأقسام
// لأن أيقوناتها الآن SVG احترافية فقط بدون أي إيموجي.
function stripHeaderMenuEmoji(){
  try{
    const scopes = [headerMenuDropdown, document.getElementById('plusToolsPopup'), document.getElementById('sectionsToolsPopup')];
    ['#btnDeleteAll','#authToggleBtn','#settingsLogoutBtn','#btnExportZip','[data-i18n="exportZip"]'].forEach(sel=>{
      const el = document.querySelector(sel); if(el) scopes.push(el);
    });
    let emoRe; try{ emoRe = new RegExp('[\\p{Extended_Pictographic}\\uFE0F\\u200D]', 'gu'); }catch(e2){ emoRe = /[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\uFE0F\u200D]/g; /* v-es-floor: محرّك قديم — تقريب بلا خصائص يونيكود */ }
    scopes.forEach(scope=>{
      if(!scope) return;
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
      let n; const nodes=[];
      while((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(tn=>{
        const clean = tn.textContent.replace(emoRe, '').replace(/\s{2,}/g, ' ');
        if(clean !== tn.textContent) tn.textContent = clean;
      });
    });
  }catch(e){ __swallow(e, "misc:app-10-features#18"); }
}
try{ setInterval(stripHeaderMenuEmoji, 3000); setTimeout(stripHeaderMenuEmoji, 800); }catch(e){ __swallow(e, "misc:app-10-features#19"); }
function toggleHeaderMenu(){
  const willShow = !headerMenuDropdown.classList.contains('show');
  if(willShow){ stripHeaderMenuEmoji(); try{ const pg=document.getElementById('providerGridSidebar'); if(pg) pg.classList.remove('open'); }catch(_){ __swallow(_, "ui:app-10-features#20"); } }
  headerMenuDropdown.classList.toggle('show', willShow);
  btnHeaderMenu.classList.toggle('active', willShow);
  const qc = $('#quickChips');
  if(qc) qc.style.display = willShow ? 'none' : '';
  const msgs = $('#messages');
  if(msgs) msgs.style.visibility = willShow ? 'hidden' : '';
  const pf = $('#previewFrame');
  if(pf) pf.style.visibility = willShow ? 'hidden' : '';
  const pc = $('#panel-code');
  if(pc) pc.style.visibility = willShow ? 'hidden' : '';
}
btnHeaderMenu.onclick = (e) => { e.stopPropagation(); toggleHeaderMenu(); };
document.addEventListener('click', (e) => {
  if(!headerMenuDropdown.classList.contains('show')) return;
  if(e.target.closest('#headerMenuDropdown button')){ closeHeaderMenu(); return; }
  if(headerMenuDropdown.contains(e.target) || e.target === btnHeaderMenu) return;
  closeHeaderMenu();
});

window.addEventListener('resize', () => { if(window.innerWidth > 860) closeDrawers(); });

/* ---------- Draggable resizers (desktop) ---------- */
function setupResizer(resizerEl, panelEl, opts){
  const { min = 180, max = 560, storeKey, invert = false } = opts;
  const saved = parseInt(localStorage.getItem(storeKey) || '', 10);
  if(saved && saved >= min && saved <= max){
    panelEl.style.width = saved + 'px';
  }
  let startX = 0, startWidth = 0, dragging = false;
  const isRTL = () => document.documentElement.dir === 'rtl';

  function onMove(clientX){
    let delta = clientX - startX;
    if(isRTL()) delta = -delta;
    // v-resizer2-work: مقبض لوحة العمل على الجهة المقابلة للعمود المرن، فاتّجاه سحبه معكوس.
    if(invert) delta = -delta;
    let newWidth = startWidth + delta;
    newWidth = Math.max(min, Math.min(max, newWidth));
    panelEl.style.width = newWidth + 'px';
  }
  function onUp(){
    if(!dragging) return;
    dragging = false;
    resizerEl.classList.remove('dragging');
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
    document.body.classList.remove('resizing-active');
    localStorage.setItem(storeKey, parseInt(panelEl.style.width, 10));
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onUp);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', onUp);
  }
  function onMouseMove(e){ onMove(e.clientX); }
  function onTouchMove(e){ if(e.touches[0]) onMove(e.touches[0].clientX); }
  function onDown(clientX){
    dragging = true;
    startX = clientX;
    startWidth = panelEl.getBoundingClientRect().width;
    resizerEl.classList.add('dragging');
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    document.body.classList.add('resizing-active');
  }
  resizerEl.addEventListener('mousedown', (e) => {
    if(window.innerWidth <= 860) return;
    onDown(e.clientX);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onUp);
  });
  resizerEl.addEventListener('touchstart', (e) => {
    if(window.innerWidth <= 860) return;
    if(e.touches[0]) onDown(e.touches[0].clientX);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onUp);
  }, { passive: true });
}
// v-free-resize (طلب المالك): سحب حرّ لأيّ حجم — من التصغير الشديد (شبه طيّ) حتّى كبير.
// القائمة تصل 0 (طيّ كامل بالسحب)، والمحادثة تتوسّع فيضيق workarea (min-width:0) حتّى شبه الطيّ.
setupResizer($('#resizer1'), sidebarEl, { min: 0, max: 560, storeKey: 'panelWidthSidebar' });
// v-resizer2-work (طلب المالك «شريط المعاينة والكود ما أقدر أحرّكه»): في شبكة v-frame-c
// عمود المحادثة #chatcol هو 1fr (لا يُضبط بعرض)، فكان سحب resizer2 بلا أثر. اللوحة #workarea
// في عمود auto يتبع عرضها الصريح، فالمقبض يضبط عرض اللوحة نفسها (باتّجاه معكوس لأنّها الجهة المقابلة).
setupResizer($('#resizer2'), workareaEl, { min: 240, max: 1600, storeKey: 'panelWidthWork', invert: true });

// v-tools-below (طلب المالك): «+» والمايك (مجموعة الأدوات) تخرج من صندوق الكتابة
// وتصير صفًّا تحته؛ يبقى زرّ الإرسال وحده داخل الصندوق. نقل DOM فقط — المعرّفات
// والنوافذ المنبثقة تبقى كما هي فلا يتأثّر أيّ منطق.
try{
  const __tools = document.querySelector('#composerBox > .inputbar-tools');
  const __row = document.getElementById('composerRow');
  if(__tools && __row && __row.parentNode){
    __row.parentNode.insertBefore(__tools, __row.nextSibling);
    __tools.classList.add('inputbar-tools-below');
    // v-maha-in-tools (طلب المالك): «مها» تخرج من الصندوق الطويل جنب الصندوق وتصير زرًّا
    // دائريًّا صغيرًا ضمن صفّ الأدوات مع «+» والمايك — نقل DOM فقط، المعرّف ومنطق النقر يبقيان.
    const __maha = document.getElementById('btnMahaDock');
    const __toolsLeft = __tools.querySelector('.inputbar-tools-left');
    if(__maha && __toolsLeft){ __toolsLeft.appendChild(__maha); __maha.classList.add('maha-in-tools'); }
  }
}catch(e){ __swallow(e, 'ui:app-10-features#tools-below'); }

// On mobile, picking a project from the history list should close the drawer.
$('#history').addEventListener('click', () => {
  if(window.innerWidth <= 860) closeDrawers();
});

/* ---------- 🎓 Omran Edu (educational video builder, embedded in-app) ---------- */
(function(){
  const btn = $('#btnOmranEdu');
  const modal = $('#omranEduModal');
  const frame = $('#omranEduFrame');
  const closeBtn = $('#omranEduCloseBtn');
  if(!btn || !modal || !frame) return;
  // v306: the OLD education modal's open logic, kept fully intact and exposed
  // globally so the Edu Hub («التعليم») home card can open it.
  function openOldEdu(){
    if(frame.src === 'about:blank' || !frame.src){
      /* v-edu-selfhost: مستودع omran-edu غير موصول بالنشر التلقائي — الصفحة
         المحدثة تُستضاف هنا (edu-old/) فتنشر مع التطبيق، والخلفية تبقى على
         النشر القديم الشغال (CORS مفتوح). */
      frame.src = '/edu-old/index.html?v=15l'; /* الدفعة ٥: بلا أسماء الأصوات وEsc يغلقه */ /* v-gold-unify */ /* v-edu-14: كسر الكاش بعد إضافة اللغات */
    }
    /* v-edu-hub-polish (تدقيق ١٨–١٩ أكتوبر): العنوان «التعليم» كان يتكرّر فوق رأس الإطار — نأخذ اسم صفّه المترجم في المركز،
       ونرفع data-i18n كي لا تعيده الترجمة. الفتح المباشر بلا مركز يبقى كما هو. */
    const oldTitle = modal.querySelector('h3'), oldLabel = document.querySelector('#eduOldEduRow .eduLessonTitle');
    if(oldTitle && oldLabel && String(oldLabel.textContent || '').trim()){
      oldTitle.textContent = String(oldLabel.textContent).trim();
      oldTitle.removeAttribute('data-i18n');
    }
    modal.style.display = 'flex';
    if(window.innerWidth <= 860 && typeof closeDrawers === 'function') closeDrawers();
    const dd = $('#headerMenuDropdown');
    if(dd) dd.classList.remove('show');
  }
  window.openOmranEduModal = openOldEdu;
  // v306: the single «التعليم» button now opens the NEW Edu Hub; the old
  // modal stays reachable from a card inside the Edu Hub home view.
  btn.addEventListener('click', () => {
    const dd = $('#headerMenuDropdown');
    if(dd) dd.classList.remove('show');
    if(window.innerWidth <= 860 && typeof closeDrawers === 'function') closeDrawers();
    if(typeof window.eduHubOpen === 'function') window.eduHubOpen();
    else openOldEdu();
  });
  function closeModal(){ modal.style.display = 'none'; }
  if(closeBtn) closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if(e.target === modal) closeModal(); });
})();

/* ---------- 🔗 Share project (public/private link) ---------- */
let shareModalProject = null;
function openShareModal(project){
  shareModalProject = project;
  const modal = $('#shareModal');
  if(!modal) return;
  $('#shareResultBox').style.display = 'none';
  $('#shareStatusMsg').style.display = 'none';
  $('#sharePublicYes').checked = true;
  modal.style.display = 'flex';
}
(function(){
  const modal = $('#shareModal');
  if(!modal) return;
  const closeBtn = $('#shareModalCloseBtn');
  const createBtn = $('#shareCreateBtn');
  const copyBtn = $('#shareCopyBtn');
  const statusMsg = $('#shareStatusMsg');
  const resultBox = $('#shareResultBox');
  const resultUrl = $('#shareResultUrl');

  function closeModal(){ modal.style.display = 'none'; shareModalProject = null; }
  if(closeBtn) closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if(e.target === modal) closeModal(); });
  /* v-share-once (تدقيق ١٨ أكتوبر): كلّ «إنشاء الرابط» كان مشاركة جديدة وسجلًّا جديدًا في «استكشف» — فتكرّرت المشاريع هناك.
     ذاكرة جلسة {مشروع|ظهور → رابط}: المشروع نفسه بلا تغيير يأخذ رابطه الموجود بلا نداء، وتغيّر توقيعه (العنوان وطول الكود
     وعدد الرسائل) يصنع رابطًا جديدًا يحلّ محلّه. لا حذف لأيّ مشاركة قائمة. */
  const __shareMade = {};

  if(createBtn) createBtn.addEventListener('click', async () => {
    if(!shareModalProject) return;
    /* v-share-chat (طلب المالك: «مش ضروري فقط التطبيق — كل شي»): المحادثة
       تُشارك أيضًا — الرفض فقط لمشروع فارغ تمامًا (لا كود ولا رسائل). */
    const __shareMsgs = (shareModalProject.messages || [])
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && String(m.content || '').trim())
      .slice(-300)
      .map((m) => ({ role: m.role, content: String(m.content).slice(0, 20000) }));
    if(!String(shareModalProject.code || '').trim() && !__shareMsgs.length){
      statusMsg.style.display = 'block';
      statusMsg.textContent = t('shareNeedCode');
      return;
    }
    const isPublic = $('#sharePublicYes').checked;
    const __shareKey = shareModalProject.id ? (String(shareModalProject.id) + '|' + (isPublic ? 1 : 0)) : '';
    const __shareSig = String(shareModalProject.title || '') + '|' + String(shareModalProject.code || '').length + '|' + __shareMsgs.length;
    const __shareOld = __shareKey ? __shareMade[__shareKey] : null;
    if(__shareOld && __shareOld.sig === __shareSig){
      if(typeof window.omranShareSheet === 'function'){ const __ttl0 = String(shareModalProject.title || ''); closeModal(); window.omranShareSheet({ url: __shareOld.url, text: __ttl0 }); return; } // v-share-sheet: الرابط الموجود في النافذة الموحّدة (العنوان قبل الإغلاق — closeModal يصفّر المشروع)
      resultUrl.value = __shareOld.url;
      resultBox.style.display = 'block';
      statusMsg.style.display = 'none';
      return;
    }
    statusMsg.style.display = 'block';
    statusMsg.textContent = t('shareCreating');
    resultBox.style.display = 'none';
    createBtn.disabled = true;
    try{
      /* v-share-guard: النشر برمز الجلسة — الخادم يأخذ اسم الناشر من الرمز، فلا يُرسَل الاسم */
      const resp = await fetch('/api/share', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: shareModalProject.title || t('defaultProjectTitle'),
          code: shareModalProject.code || '',
          token: (typeof authGet === 'function' ? (authGet('aiapp_auth_token') || '') : ''),
          isPublic,
          messages: __shareMsgs, /* v-share-chat */
        }),
      });
      if(resp.status === 401){ closeModal(); if(typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); return; } /* v-share-guard: الضيف → التسجيل (النافذة فوق شاشة الدخول فتُغلق أوّلًا) */
      const data = await resp.json();
      if(!resp.ok || !data.id) throw new Error(data.error || 'error');
      const fullUrl = location.origin + '/p.html?id=' + data.id;
      if(__shareKey) __shareMade[__shareKey] = { sig: __shareSig, url: fullUrl };
      /* v-share-sheet (المالك ٧ نوفمبر: نافذة يوتيوب في كلّ التطبيق): الرابط العامّ يُرسَل من النافذة الموحّدة (app-45) بدل صندوق النسخ وحده */
      if(typeof window.omranShareSheet === 'function'){ const __ttl = String((shareModalProject && shareModalProject.title) || ''); closeModal(); window.omranShareSheet({ url: fullUrl, text: __ttl }); return; }
      resultUrl.value = fullUrl;
      resultBox.style.display = 'block';
      statusMsg.style.display = 'none';
    }catch(e){
      /* v-share-why: السبب الحقيقي يظهر — «بلا كود» و«أكبر من الحد» لهما
         رسالتاهما، وأي خطأ خادم آخر يُعرض نصّه بين قوسين ليُشخَّص فورًا. */
      var __sm = (e && e.message) || '';
      if(__sm === 'Missing code' || __sm === 'empty_project') statusMsg.textContent = t('shareNeedCode');
      else if(__sm === 'code_too_large') statusMsg.textContent = t('shareTooLarge');
      else statusMsg.textContent = t('shareError') + ((__sm && __sm !== 'error') ? ' (' + __sm.slice(0, 120) + ')' : '');
    }finally{
      createBtn.disabled = false;
    }
  });

  if(copyBtn) copyBtn.addEventListener('click', () => {
    resultUrl.select();
    navigator.clipboard && navigator.clipboard.writeText(resultUrl.value).catch(()=>{});
    try{ document.execCommand('copy'); }catch(e){ __swallow(e, "misc:app-10-features#21"); }
    statusMsg.style.display = 'block';
    statusMsg.textContent = t('shareCopied');
  });
})();

/* v-modal-img-release (المالك ٢٤ سبتمبر، الجولة الرابعة: «نفس المشكلة»).
   قياس «فحص النظام» من جهازه بعد v-art-defer: `صور ظاهرة 1 (0MB) كلّ 33 (151MB)` — أي **٣٢
   صورة داخل حاويات مخفيّة تحمل ١٥١ م.ب**. صور المعارض كلّها 360×540 (٠٫٧٤ م.ب) فلا تفسّر الرقم؛
   الذي يفسّره صور **النتائج المولَّدة** (2K = ١٦ م.ب للواحدة) الباقية في `<img>` داخل نوافذ
   الاستوديوهات بعد إغلاقها: عشرة منها ≈ ١٦٠ م.ب. إغلاق النافذة كان `display:none` وحده، فتبقى
   البكسلات محجوزة إلى نهاية الجلسة، وعليها تتزاحم فكّ الصور والرسم فتتأخّر الطبقة الرئيسيّة —
   وهذا ما يظهر في فيديو المالك: مربّعات رماديّة مكان الأيقونات ثمّ شاشة فارغة ثمّ الرسم الصحيح
   (بلاطات لم تُرسَم بعد)، بينما شريط الأسهم يبقى مرسومًا لأنّه طبقة تركيب مستقلّة.

   هنا: عند إخفاء النافذة تُفرَّغ صورها الكبيرة وحدها (≥ ٤ م.ب مفكوكة — النتائج والمعاينات، لا
   بطاقات المعارض ولا الأيقونات) ويُحفظ مصدرها؛ وعند إظهارها يُعاد فورًا قبل أن يراها المستخدم.
   لا تُمسّ صورة قيد التحميل (naturalWidth == 0) فلا يُقطع توليد جارٍ. */
(function omranModalImgRelease(){
  var MIN_PX = 4 * 1048576 / 4; /* ≥ ٤ م.ب مفكوكة = مليون بكسل (١٠٢٤×١٠٢٤ فأكثر) */
  var IDS = ['portraitStyleModal','videoMakerModal','designAiModal','fashionAiModal','studioAiModal',
    'constructionModal','religionModal','emailAssistModal','expModal','docModal','govModal','cvModal',
    'eduHubModal','omranEduModal','portraitStyleSheet','pickerSheet','adStudioModal','imgTextModal'];

  function shown(el){
    try{ return !!el.offsetParent || getComputedStyle(el).display !== 'none'; }
    catch(e){ return true; /* guard-ok: عند الشكّ لا نحرّر شيئًا */ }
  }
  function release(modal){
    var n = 0;
    try{
      var imgs = modal.getElementsByTagName('img');
      for(var i = 0; i < imgs.length; i++){
        var im = imgs[i];
        if(!im.naturalWidth) continue;                    /* قيد التحميل — لا يُقطع */
        if(im.naturalWidth * im.naturalHeight < MIN_PX) continue;
        var src = im.getAttribute('src');
        if(!src || im.__omHold) continue;
        im.__omHold = src;
        im.removeAttribute('src');
        n++;
      }
    }catch(e){ __swallow(e, 'modal-img-release'); }
    return n;
  }
  function restore(modal){
    try{
      var imgs = modal.getElementsByTagName('img');
      for(var i = 0; i < imgs.length; i++){
        var im = imgs[i];
        if(!im.__omHold) continue;
        /* v-audit-tools: مصدر كُتب والنافذة مغلقة (نتيجة توليد اكتمل بعد الإغلاق) أحدث من المحجوز — لا يُكتب فوقه
           (كانت إعادة الفتح تعرض القديمة وزرّ التحميل يشير إلى الجديدة) */
        if(im.getAttribute('src') !== null){ im.__omHold = null; continue; }
        im.src = im.__omHold;
        im.__omHold = null;
      }
    }catch(e){ __swallow(e, 'modal-img-restore'); }
  }
  /* أيّ كود يقرأ .src ونافذته مغلقة يجد الفراغ — لذلك مُتاح استرجاعها صراحةً. */
  window.omranModalImgSrc = function(img){ return (img && (img.getAttribute('src') || img.__omHold)) || ''; }; /* v-audit-tools: المكتوب بعد الإغلاق أوّلًا */

  function watch(id){
    var m = document.getElementById(id);
    if(!m || m.__omImgWatch) return;
    m.__omImgWatch = 1;
    var was = shown(m);
    try{
      new MutationObserver(function(){
        var now = shown(m);
        if(now === was) return;
        was = now;
        if(now) restore(m); else release(m);
      }).observe(m, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    }catch(e){ __swallow(e, 'modal-img-watch'); }
  }
  function arm(){ IDS.forEach(watch); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arm);
  arm(); setTimeout(arm, 1500); setTimeout(arm, 4000);
})();

/* v-modal-close-fix (شكوى عمران: «✕ فوق عند الساعة ما ينضغط» — وبطلبه لاحقًا:
   بلا أي زر إضافي): كل نوافذ الأدوات الكبيرة يأخذ رأسها هامش أمان علويًّا حتى
   لا يختبئ ✕ تحت الساعة، ويكبر الزر نفسه. قائمة معلنة — لا لمس لغيرها. */
(function omranModalCloseFix(){
  var PAIRS = [
    ['designAiModal', 'designAiCloseBtn'],
    ['fashionAiModal', 'fashionAiCloseBtn'],
    ['studioAiModal', 'studioAiCloseBtn'],
    ['portraitStyleModal', 'portraitStyleCloseBtn'],
    ['omranEduModal', 'omranEduCloseBtn'],
    ['videoMakerModal', 'videoMakerCloseBtn'],
    ['constructionModal', 'constructionCloseBtn'],
    ['religionModal', 'religionCloseBtn'],
    ['emailAssistModal', 'emailAssistCloseBtn'],
  ];
  function arm(){
    PAIRS.forEach(function(p){
      var modal = document.getElementById(p[0]);
      var closeBtn = document.getElementById(p[1]);
      if(!modal || !closeBtn || modal.__omranBC) return;
      modal.__omranBC = 1;
      try{ modal.style.paddingTop = 'calc(20px + max(env(safe-area-inset-top, 0px), 30px))'; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-10-features:1806'); /* guard-ok — cosmetic */ }
      try{ closeBtn.style.minWidth = '44px'; closeBtn.style.minHeight = '40px'; closeBtn.style.fontSize = '16px'; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-10-features:1807'); /* guard-ok — cosmetic */ }
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ arm(); setTimeout(arm, 1200); });
  else { arm(); setTimeout(arm, 1200); }
})();
/* v-funnel (المالك ٢١ نوفمبر ٢٠٢٦، على أرقامه «١٠ آلاف متابع ← ١٥٠ دخول ← ٨ مشتركين»: «نجرب، ركّب» عن قياس يبيّن المسار من المتابع إلى
   التسجيل): عدّاد داخليّ مجهول للزائر الجديد — زيارة ← موافقة ← أوّل رسالة ← دخول بحساب — حسب المصدر ونوع الجهاز. يُرسل كلّ حدث مرّة واحدة
   في عمر المتصفّح إلى /api/system?action=funnel (api/_lib/funnel.js): أعداد فقط، بلا هويّة ولا كوكيز ولا طرف ثالث.
   لا يُعدّ: من وافق أو دخل قبل اليوم (متصفّح قديم)، والتطبيق المثبّت وأغلفة المتاجر (إفصاحها لا يتغيّر)، والزواحف والمتصفّحات الآليّة،
   ومن فعّل «عدم التتبّع». المصدر يُحفظ في المتصفّح عند أوّل زيارة (aiapp_src) فتُنسب المراحل التالية إليه.
   الدالّتان omranFunnelSource وomranFunnelPlatform نسخة حرفيّة في download.html (صفحة /app تعدّ الزائر قبل أن يغادر إلى متجره) —
   اختبار funnel يثبت التطابق. مُلحق بآخر هذا الجزء: الخريطة عند سقفها فلا جزء جديد، والأسطر قبله لا تنزاح. */
function omranFunnelSource(search, ua, referrer, host){
  var q = String(search || ''), u = String(ua || '');
  var m = /[?&](?:src|utm_source)=([^&#]*)/i.exec(q);
  if(m){
    var named = '';
    try{ named = decodeURIComponent(m[1]).toLowerCase(); }catch(e){ named = ''; /* guard-ok — ترميز مكسور = مصدر غير معروف */ }
    var alias = { tt: 'tiktok', tiktok: 'tiktok', ig: 'instagram', insta: 'instagram', instagram: 'instagram', snap: 'snapchat', snapchat: 'snapchat', yt: 'youtube', youtube: 'youtube', fb: 'facebook', facebook: 'facebook', meta: 'facebook', x: 'x', twitter: 'x', wa: 'whatsapp', whatsapp: 'whatsapp', tg: 'telegram', telegram: 'telegram', linkedin: 'linkedin', google: 'google' };
    return Object.prototype.hasOwnProperty.call(alias, named) ? alias[named] : 'other';
  }
  if(/musical_ly|BytedanceWebview|TikTok|trill_/i.test(u)) return 'tiktok';
  if(/Instagram/i.test(u)) return 'instagram';
  if(/Snapchat/i.test(u)) return 'snapchat';
  if(/FBAN|FBAV|FB_IAB|FB4A/.test(u)) return 'facebook';
  if(/Twitter/i.test(u)) return 'x';
  if(/LinkedInApp/i.test(u)) return 'linkedin';
  var r = /^https?:\/\/([^\/?#:]+)/i.exec(String(referrer || ''));
  var h = r ? r[1].toLowerCase().replace(/^www\./, '') : '';
  if(h && h !== String(host || '').toLowerCase().replace(/^www\./, '')){
    if(/(^|\.)tiktok\.com$/.test(h)) return 'tiktok';
    if(/(^|\.)instagram\.com$/.test(h)) return 'instagram';
    if(/(^|\.)snapchat\.com$/.test(h)) return 'snapchat';
    if(/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'youtube';
    if(/(^|\.)(facebook\.com|fb\.com|messenger\.com)$/.test(h)) return 'facebook';
    if(/(^|\.)(twitter\.com|x\.com)$|^t\.co$/.test(h)) return 'x';
    if(/(^|\.)(whatsapp\.com|wa\.me)$/.test(h)) return 'whatsapp';
    if(/(^|\.)(t\.me|telegram\.org|telegram\.me)$/.test(h)) return 'telegram';
    if(/(^|\.)(linkedin\.com|lnkd\.in)$/.test(h)) return 'linkedin';
    if(/(^|\.)google\.[a-z.]+$/.test(h)) return 'google';
    if(/(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com|yandex\.[a-z.]+|baidu\.com|ecosia\.org|brave\.com)$/.test(h)) return 'search';
    return 'other';
  }
  if(h) return 'site';
  if(/[?&]ref=[a-zA-Z0-9_-]{3,64}(?:[&#]|$)/.test(q)) return 'invite';
  return 'direct';
}
function omranFunnelPlatform(ua, touch){
  var u = String(ua || '');
  if(/iPhone|iPad|iPod/i.test(u) || (/Macintosh/.test(u) && touch > 1)) return 'ios';
  if(/Android|HarmonyOS/i.test(u)) return 'android';
  return 'desktop';
}
/* من لا يُعدّ إطلاقًا: زاحف أو متصفّح آليّ، «عدم التتبّع»، التطبيق المثبّت وأغلفة المتاجر. أيّ خطأ في الكشف = لا عدّ. */
function omranFunnelQuiet(ua, search){
  try{
    if(/bot|crawl|spider|slurp|headless|lighthouse|pagespeed|prerender|preview/i.test(String(ua || ''))) return true;
    if(navigator.webdriver === true || navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return true;
    if(/[?&]store=/.test(String(search || ''))) return true;
    if((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true) return true;
    return typeof omranLikelyApp === 'function' && !!omranLikelyApp();
  }catch(e){ __swallow(e, 'funnel:quiet'); return true; }
}
function omranFunnelSend(ev, src, plat){
  var body = JSON.stringify({ e: ev, s: src, p: plat });
  try{ if(navigator.sendBeacon && navigator.sendBeacon('/api/system?action=funnel', body)) return; }catch(e){ __swallow(e, 'funnel:beacon'); }
  try{ fetch('/api/system?action=funnel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function(e){ __swallow(e, 'funnel:fetch'); }); }
  catch(e){ __swallow(e, 'funnel:send'); }
}
/* حالة المتصفّح في aiapp_fn: غائبة = لم يُفحص بعد؛ «-» = لا يُعدّ أبدًا؛ «v» ثمّ حرف لكلّ مرحلة أُرسلت (t متجر، c موافقة، m رسالة، a حساب).
   المراحل تُحسب لمن عُدّ زائرًا جديدًا وحده، فلا تزيد مرحلة على الزيارات. العلامة تُكتب قبل الإرسال: تخزين لا يُكتب = لا عدّ متكرّر. */
function omranFunnelMark(ev){
  try{
    var code = { store: 't', consent: 'c', msg: 'm', account: 'a' }[ev];
    var st = localStorage.getItem('aiapp_fn');
    if(!code || !st || st.charAt(0) !== 'v' || st.indexOf(code) !== -1) return false;
    var sp = String(localStorage.getItem('aiapp_src') || '').split('|');
    localStorage.setItem('aiapp_fn', st + code);
    omranFunnelSend(ev, sp[0] || 'direct', sp[1] || 'desktop');
    return true;
  }catch(e){ __swallow(e, 'funnel:mark'); return false; }
}
(function omranFunnelBoot(){
  try{
    if(localStorage.getItem('aiapp_fn') !== null) return;
    var ua = navigator.userAgent || '';
    var old = localStorage.getItem('aiapp_privacy_ack') === '1' || !!localStorage.getItem('aiapp_auth_token') || !!localStorage.getItem('aiapp_username');
    if(old || omranFunnelQuiet(ua, location.search || '')){ localStorage.setItem('aiapp_fn', '-'); return; }
    var src = omranFunnelSource(location.search || '', ua, document.referrer || '', location.hostname || '');
    var plat = omranFunnelPlatform(ua, navigator.maxTouchPoints || 0);
    localStorage.setItem('aiapp_src', src + '|' + plat);
    localStorage.setItem('aiapp_fn', 'v');
    omranFunnelSend('visit', src, plat);
  }catch(e){ __swallow(e, 'funnel:boot'); }
})();
/* لوحة المالك: أسطر المسار تُلحق بصندوق الإحصائيات بعد رسمه — طلب منفصل (admin-stats كما هو)، والرمز في الجسم لا في العنوان.
   T وltr دالّتا ترجمة اللوحة وعزل الاتّجاه (ownT وownLtr في app-01-boot-auth). تحديث ثانٍ قبل وصول الأوّل = يُهمَل الأوّل. */
function omranFunnelLines(d, T, ltr){
  var row = function(label, o){ return '  • ' + T('ownerFunnelRow', { src: label, v: o.visit || 0, t: o.store || 0, c: o.consent || 0, m: o.msg || 0, a: o.account || 0 }); };
  if(!d || !d.total || !d.total.visit) return [T('ownerFunnelEmpty')];
  var lines = [T('ownerFunnelTitle', { n: d.days })];
  lines.push(row(T('ownerFunnelAll'), d.total));
  (d.bySource || []).forEach(function(s){ lines.push(row(ltr(s.src), s)); });
  if((d.byPlatform || []).length) lines.push('');
  (d.byPlatform || []).forEach(function(p){ lines.push(row('📱 ' + ltr(p.plat), p)); });
  return lines;
}
function omranFunnelPanel(box, T, ltr, token){
  if(!box) return null;
  var seq = box.__fnSeq = (box.__fnSeq || 0) + 1;
  return fetch('/api/system?action=funnel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'report', days: 30, token: token || '' }) })
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(d){ if(d && box.__fnSeq === seq) box.textContent = box.textContent + '\n\n' + omranFunnelLines(d, T, ltr).join('\n'); })
    .catch(function(e){ __swallow(e, 'funnel:panel'); });
}
