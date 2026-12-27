// ===== v199: reply action bar helpers (⋮ convert menu) =====
/* v-app-share (شكوى ٢٨ أغسطس: «تحميل PDF ما يشتغل» في تطبيق المتجر):
   WKWebView لا يدعم روابط التنزيل <a download> ولا window.print() إطلاقًا —
   فكل التصديرات كانت تموت بصمت داخل تطبيق الآيفون. الغلاف (Capacitor) صار
   يوفر جسرين: omranShare (ملف جاهز → ورقة مشاركة iOS) و omranPdf
   (HTML → يُحوَّل PDF أصليًا → ورقة مشاركة). في المتصفح العادي لا يتغير شيء. */
function omranNativeBridge(name){
  try{
    const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers[name];
    if(h && h.postMessage) return h;
    /* v-android-share (شكوى عمران «مافيه مشاركة» ١ سبتمبر): غلاف أندرويد v12+
       يحقن OmranAndroidShare عبر addJavascriptInterface — نلفّه بنفس عقد
       postMessage فتفتح ورقة مشاركة أندرويد الحقيقية لكل الملفات. */
    if(name === 'omranShare' && window.OmranAndroidShare && typeof window.OmranAndroidShare.share === 'function'){
      return { postMessage: function(m){
        window.OmranAndroidShare.share(
          String((m && m.b64) || ''),
          String((m && m.name) || 'omran-file'),
          String((m && m.mime) || 'application/octet-stream'));
      } };
    }
    return null;
  }catch(e){ return null; }
}
/* v-pdf-universal: حفظ PDF يعمل في كل البيئات — جسر تطبيق الآيفون، ثم ورقة
   مشاركة النظام (أندرويد/هواوي/TWA)، ثم التنزيل العادي (الكمبيوتر).
   AbortError = المستخدم أغلق ورقة المشاركة بنفسه — ليس فشلًا فلا ننزّل نسخة ثانية. */
/* v-pdf-link: هل نعمل داخل غلاف تطبيق (TWA/متجر/PWA مثبّت)؟ الأغلفة لا
   تنفّذ تنزيل blob المحلي — نرفع الملف للسيرفر ونفتح رابط تنزيل حقيقي
   يمرّ عبر منزّل النظام نفسه فيعمل في كل غلاف. */
/* v-hw-webview (رفض هواوي ٣٠ أكتوبر): غلاف WebView الاحتياطيّ لحزمة هواوي (MahaWebViewFallbackActivity —
   أجهزة بلا متصفّح يدعم TWA) وحده يحقن جسر OmranRender؛ في Chrome/TWA والموقع لا يوجد. */
function omranHwWebView(){
  try{ return !!(window.OmranRender && typeof window.OmranRender.mode === 'function'); }
  catch(e){ __swallow(e, 'hw:webview-detect'); return false; }
}
function omranLikelyApp(){
  try{
    if(document.referrer && document.referrer.indexOf('android-app://') === 0) localStorage.setItem('aiapp_twa', '1');
    if(localStorage.getItem('aiapp_twa') === '1') return true;
    if(localStorage.getItem('aiapp_store')) return true;
    /* v-hw-webview: علم المتجر انتقل إلى sessionStorage (v-store-flag-session) فلم يعد السطر أعلاه يراه، وWebView
       الاحتياطيّ لا يرسل android-app:// في document.referrer — فكانت حزمة هواوي تُعامَل موقعًا: تقرير المقاولات
       وجدول الكمّيّات وحفظ الملفّات تنزّل blob محلّيًّا يسقط صامتًا بدل رابط الخادم الذي ينزّله النظام. */
    if(sessionStorage.getItem('aiapp_store')) return true;
    if(omranHwWebView()) return true;
    /* v-desk-pwa-save (لقطة المالك ٧ نوفمبر: «تحميل الصور في الأنماط لي الكمبيوتر … ما يشتغل» — لوحة «مشاركة» ويندوز تدور بلا نهاية):
       التطبيق المثبّت على الكمبيوتر (PWA متجر مايكروسوفت/كروم، standalone) ليس غلاف جوّال — التنزيل المباشر يعمل فيه، ولوحة مشاركة
       النظام هناك تفشل. وضع standalone يُحسب «تطبيقًا» على الجوّال وحده. */
    if(window.matchMedia && matchMedia('(display-mode: standalone)').matches && omranMobileUA()) return true;
    if(navigator.standalone === true) return true;
    /* v-cap-detect (شكوى عمران «PDF عند + ما يشتغل» على TestFlight): غلاف
       كاباسيتور يحمّل الموقع الحي بلا أي علامة — جسره المحقون هو العلامة. */
    if(window.Capacitor && (window.Capacitor.isNative === true || (typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()))) return true;
    if(window.webkit && window.webkit.messageHandlers && (window.webkit.messageHandlers.omranShare || window.webkit.messageHandlers.omranPdf)) return true;
  }catch(e){ __swallow(e, 'share:app-detect'); }
  return false;
}
/* v-desktop-app (لقطات المالك ٧ نوفمبر: «مشاركة» تدور فوق صفحة الصور الشخصيّة بعد «تحميل الصورة» في تطبيق ويندوز): تطبيق المتجر على
   ويندوز/ماك standalone فيصدق فيه omranLikelyApp — لكنّه حاسوب: <a download> يعمل فيه، وnavigator.share هي لوحة النظام التي تعلق. مسارات
   الحفظ والمشاركة تعامله حاسوبًا (تنزيل مباشر + النافذة الموحّدة)، والهواتف وأغلفة أندرويد/آيفون كما كانت. */
function omranDesktopApp(){
  try{
    if(omranMobileUA() || omranNativeBridge('omranShare') || omranHwWebView()) return false;
    const ua = navigator.userAgent || '';
    if(/Android|\bwv\b/i.test(ua) || window.OmranAndroidShare || (window.Capacitor && (window.Capacitor.isNative === true || (typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform())))) return false;
    /* standalone نفسه لا omranLikelyApp: v-desk-pwa-save (main) جعل omranLikelyApp لا يعدّ standalone إلّا على الهاتف، فكان التطبيق المثبّت
       على الحاسوب يخرج من هنا «لا» ودفع ويندوز الضيّق (mobile-ui) يرجع للوحة النظام؛ وأعلام المتجر/TWA تبقى «تطبيقًا» على أيّ جهاز (قراره) */
    const standalone = !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    return standalone && /Windows NT|Macintosh|CrOS|X11|Linux x86_64/i.test(ua);
  }catch(e){ __swallow(e, 'share:desktop-app'); return false; }
}
async function omranBlobToServerLink(blob, filename){
  const b64 = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || '').split(',')[1] || '');
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });
  if(!b64 || b64.length > 4 * 1024 * 1024) throw new Error('too-large');
  /* v-reply-export: PDF إلى نقطته (تفحص التوقيع)، وأيّ ملفّ آخر (Word/TXT/صورة) إلى نقطة الملفّات العامّة */
  const isPdf = !!(blob && (blob.type === 'application/pdf' || /\.pdf$/i.test(filename || '')));
  const r = await fetch(isPdf ? '/api/media?action=pdf' : '/api/media?action=file', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: b64, name: filename, mime: (blob && blob.type) || 'application/octet-stream', token: (typeof authGet === 'function' ? (authGet('aiapp_auth_token') || '') : ''), purpose: 'download' }), /* v-share-guard: الرفع برمز الجلسة · v-media-save: الحفظ تنزيل لا مشاركة */
  });
  if(r.status === 429 && typeof settingsToast === 'function' && typeof t === 'function') settingsToast(t('portraitLimitReached')); /* v-media-save: نصّ الحدّ القائم، ثمّ الورقة المحلّيّة */
  const d = await r.json();
  if(!r.ok || !d || !d.url) throw new Error('upload-failed');
  return d.url;
}
/* v-pdf-sheet (شكوى المالك ٤ سبتمبر «تحميل PDF ما اشتغل في الهواوي والأندرويد»):
   كشف الغلاف كان يخطئ (لا مرجع android-app ولا standalone في بعض الأغلفة) فيسقط
   الملف على تنزيل blob الذي لا تنفّذه الأغلفة — صامتًا. الآن على أي جوال: نرفع
   الملف للسيرفر ونعرض ورقة ثابتة بأزرار حقيقية بلمسة المستخدم (لمسة جديدة =
   تفعيل جديد): تحميل عبر رابط HTTPS برأس attachment، مشاركة، وفتح. */
function omranMobileUA(){
  try{
    if(/Android|HarmonyOS|HUAWEI|HONOR|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent)) return true;
    if(navigator.maxTouchPoints > 1 && /Mac|Linux/i.test(navigator.platform || '')) return true;
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:101'); /* guard-ok */ }
  return false;
}
/* v-ready-sheet (طلب المالك): مكوّن واحد لصندوق «الملف جاهز» يناديه مساراه (omranPdfReadySheet
   وreadySheet في app-05-img-save). الكمبيوتر: بطاقة وسط الشاشة بأزرار تحميل/نسخ/واتساب (لا زرّ
   مشاركة — لوحة ويندوز تفشل صامتة)؛ الجوّال: ورقة أسفل بزرّ مشاركة النظام، وإن فشلت رسالة واضحة.
   أيقونات SVG خطّية بلا إيموجي، مصغّرة + حجم، تحميل ذهبيّ والباقي بإطار وبنفس الحجم.
   opts: { kind:'image'|'pdf'|'video'|'file', name, downloadUrl (زرّ التحميل — قد يعيش ساعة، تُنقر فورًا),
           shareUrl (رابط دائم ٧ أيّام للواتساب/نسخ الرابط — يُمرَّر فقط حين يكون دائمًا؛ غيابه يُخفي واتساب/النسخ
           كيلا يُشارَك رابطٌ يموت بعد ساعة: v-save-no-wa)، shareFile (File للمشاركة بالنظام والنسخ كصورة)،
           size (بايت، اختياريّ)، thumbUrl (مصغّرة صورة، اختياريّ) } */
function rsT(key, ar, en){
  let v = null;
  try{ if(typeof t === 'function'){ const tv = t(key); if(tv && tv !== key) v = tv; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:114'); /* guard-ok */ }
  if(v == null){ const isA = (typeof lang === 'undefined' || !lang || lang === 'ar' || lang === 'ur'); v = isA ? ar : en; }
  /* v-ready-sheet: ننزع أيّ إيموجي/رمز في صدر النصّ (المفاتيح القديمة تحمله) — الأيقونة SVG تحلّ محلّه، فلا إيموجي في الصندوق */
  try{ return String(v).replace(/^[^\p{L}\p{N}]+/u, '').trim() || String(v); }catch(e){ return String(v); }
}
function rsBytes(n){ n = Number(n) || 0; if(n <= 0) return ''; if(n < 1024) return n + ' B'; if(n < 1048576) return (n / 1024).toFixed(0) + ' KB'; return (n / 1048576).toFixed(1) + ' MB'; }
function rsIcon(name){
  const P = {
    download: '<path d="M12 3v11m0 0l-4-4m4 4l4-4M5 17v2a2 2 0 002 2h10a2 2 0 002-2v-2"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>',
    link: '<path d="M10 13a5 5 0 007.1 0l2-2a5 5 0 00-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 00-7.1 0l-2 2a5 5 0 007.1 7.1l1.1-1.1"/>',
    whatsapp: '<path d="M4 20l1.4-4A8 8 0 1112 20a8 8 0 01-4.6-1.5L4 20z"/><path d="M9 9.5c.3 2.5 3 5.2 5.5 5.5l1-1.3 2 .8-.3 1.8c-3.9.6-8.6-4.1-8-8l1.8-.3.8 2L9 9.5z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.4l6.8 4M15.4 6.6l-6.8 4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    file: '<path d="M7 3h7l5 5v12a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M14 3v5h5"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M4 18l5-5 4 4 3-2 4 4"/>',
  };
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
}
function omranReadySheet(opts){
  try{
    const o = opts || {};
    const kind = o.kind || 'file';
    const isArT = (typeof lang === 'undefined' || !lang || lang === 'ar' || lang === 'ur');
    const mobile = (typeof omranMobileUA === 'function' && omranMobileUA()) || (typeof omranLikelyApp === 'function' && omranLikelyApp() && !(typeof omranDesktopApp === 'function' && omranDesktopApp())); /* v-desktop-app: تطبيق ويندوز حاسوب */
    const desktop = !mobile;
    // رابط دائم يصحّ إرساله للغير — واتساب/نسخ الرابط فقط حين يكون موجودًا (لا رابط تنزيل عمره ساعة ولا blob محلّيّ)
    const canLink = /^https?:/i.test(String(o.shareUrl || ''));
    ['omranReadySheet', 'omranReadyBg', 'omranImgSheet', 'omranPdfSheet'].forEach(function(id){ const el = document.getElementById(id); if(el) el.remove(); });
    const wrap = document.createElement('div'); wrap.id = 'omranReadySheet';
    const cardBg = 'background:rgba(20,20,26,.99);border:1px solid rgba(212,175,55,.45);';
    if(desktop){
      const bg = document.createElement('div'); bg.id = 'omranReadyBg';
      bg.style.cssText = 'position:fixed;inset:0;z-index:2147482999;background:rgba(0,0,0,.55);';
      bg.onclick = function(){ try{ wrap.remove(); bg.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:149'); /* guard-ok */ } };
      document.body.appendChild(bg);
      wrap.style.cssText = 'position:fixed;z-index:2147483000;top:50%;left:50%;transform:translate(-50%,-50%);width:min(420px,92vw);' + cardBg + 'border-radius:18px;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.6);direction:' + (isArT ? 'rtl' : 'ltr') + ';font-family:inherit;color:#f3efe4;';
    } else {
      wrap.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483000;' + cardBg + 'border-left:none;border-right:none;border-bottom:none;border-radius:18px 18px 0 0;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -12px 40px rgba(0,0,0,.6);direction:' + (isArT ? 'rtl' : 'ltr') + ';font-family:inherit;color:#f3efe4;';
    }
    const closeAll = function(){ try{ wrap.remove(); const b = document.getElementById('omranReadyBg'); if(b) b.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:155'); /* guard-ok */ } };
    // الرأس: مصغّرة + عنوان + حجم، وزرّ إغلاق
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;gap:12px;margin-bottom:14px;';
    const thumb = document.createElement('div');
    thumb.style.cssText = 'flex:0 0 auto;width:48px;height:48px;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);color:#d4af37;';
    if(kind === 'image' && o.thumbUrl){
      const im = document.createElement('img'); im.src = o.thumbUrl; im.alt = '';
      im.style.cssText = 'width:100%;height:100%;object-fit:cover;';
      thumb.appendChild(im);
    } else {
      const ic = document.createElement('span'); ic.innerHTML = rsIcon(kind === 'video' ? 'video' : (kind === 'image' ? 'image' : 'file'));
      try{ ic.firstChild.setAttribute('width', '26'); ic.firstChild.setAttribute('height', '26'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:167'); /* guard-ok */ }
      thumb.appendChild(ic);
    }
    const meta = document.createElement('div'); meta.style.cssText = 'flex:1;min-width:0;';
    const ttl = document.createElement('div'); ttl.style.cssText = 'font-weight:800;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    // صورة لها عنوانها، وغيرها (PDF/فيديو/ملفّ) «الملفّ جاهز» العامّ — بلا مفاتيح عنوان جديدة
    const fileTtl = rsT('fileReadyTitle', 'الملفّ جاهز', 'File ready');
    ttl.textContent = (kind === 'image') ? rsT('imgReadyTitle', 'الصورة جاهزة', 'Image ready') : fileTtl;
    const sub = document.createElement('div'); sub.style.cssText = 'font-size:12px;opacity:.6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr;text-align:' + (isArT ? 'right' : 'left') + ';';
    const szTxt = rsBytes(o.size);
    sub.textContent = [String(o.name || ''), szTxt].filter(Boolean).join(' · ');
    meta.appendChild(ttl); meta.appendChild(sub);
    const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', rsT('closeTitle', 'إغلاق', 'Close'));
    x.innerHTML = rsIcon('close'); x.style.cssText = 'flex:0 0 auto;background:none;border:none;color:#9a9a9e;cursor:pointer;padding:4px;';
    x.onclick = closeAll;
    head.appendChild(thumb); head.appendChild(meta); head.appendChild(x);
    // الأزرار: تحميل ذهبيّ، والباقي بإطار وبنفس الحجم
    const goldCss = 'display:flex;align-items:center;justify-content:center;gap:7px;min-height:46px;border-radius:12px;font-weight:800;font-size:14px;text-decoration:none;cursor:pointer;touch-action:manipulation;border:1px solid transparent;background:#d4af37;color:#111;';
    const outCss = 'display:flex;align-items:center;justify-content:center;gap:7px;min-height:46px;border-radius:12px;font-weight:800;font-size:14px;text-decoration:none;cursor:pointer;touch-action:manipulation;background:none;color:#f3efe4;border:1px solid rgba(255,255,255,.22);';
    const labelSpan = function(txt){ const s = document.createElement('span'); s.textContent = txt; return s; };
    const addIcon = function(el, name){ const i = document.createElement('span'); i.style.cssText = 'display:inline-flex'; i.innerHTML = rsIcon(name); el.appendChild(i); };
    const status = function(txt){ try{ ttl.textContent = txt; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:188'); /* guard-ok */ } };
    const buttons = [];
    const sheetBtn = function(){ /* v-share-sheet */
      const sb = document.createElement('button'); sb.type = 'button'; sb.style.cssText = outCss;
      addIcon(sb, 'share'); sb.appendChild(labelSpan(rsT('imgShareBtn', 'مشاركة', 'Share')));
      sb.onclick = function(){ try{ window.omranShareSheet({ url: canLink ? o.shareUrl : '', file: o.shareFile || null }); }catch(e){ __swallow(e, 'ready:share-sheet'); } };
      return sb;
    };
    // تحميل (الكلّ)
    const dl = document.createElement('a');
    dl.href = o.downloadUrl; dl.setAttribute('download', o.name || 'omran-ai'); dl.dataset.nativeDownload = '1'; dl.rel = 'noopener';
    dl.style.cssText = goldCss; addIcon(dl, 'download'); dl.appendChild(labelSpan(rsT('imgDlBtn', 'تحميل', 'Download')));
    dl.onclick = function(){ setTimeout(function(){ status(desktop ? rsT('sheetDlDesktop', 'تمّ التحميل — تلقاها في مجلّد التنزيلات', 'Downloaded — find it in your Downloads folder') : rsT('imgDlStarted', 'بدأ التحميل — افتح الإشعارات/التنزيلات', 'Downloading — check notifications/Downloads')); }, 400); };
    buttons.push(dl);
    if(desktop){
      // نسخ: صورة → الحافظة؛ غيرها → نسخ الرابط (إن وُجد رابط خادم)
      const canCopyImg = (kind === 'image' && !!o.shareFile);
      if(canCopyImg || canLink){
        const cp = document.createElement('button'); cp.type = 'button'; cp.style.cssText = outCss;
        if(canCopyImg){
          addIcon(cp, 'copy'); cp.appendChild(labelSpan(rsT('sheetCopyImg', 'نسخ الصورة', 'Copy image')));
          cp.onclick = function(){
            try{
              const toPng = new Promise(function(res, rej){
                try{ const u = URL.createObjectURL(o.shareFile); const im = new Image();
                  im.onload = function(){ try{ const c = document.createElement('canvas'); c.width = im.naturalWidth || 1; c.height = im.naturalHeight || 1; c.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(u); c.toBlob(function(b){ b ? res(b) : rej(new Error('png')); }, 'image/png'); }catch(e2){ rej(e2); } };
                  im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error('img')); }; im.src = u;
                }catch(e3){ rej(e3); }
              });
              if(navigator.clipboard && typeof ClipboardItem === 'function'){
                navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng })])
                  .then(function(){ status(rsT('sheetCopied', 'تمّ النسخ', 'Copied')); })
                  .catch(function(e4){ __swallow(e4, 'sheet:copy-img'); status(rsT('sheetCopyFail', 'تعذّر النسخ', 'Copy failed')); });
              } else { status(rsT('sheetCopyFail', 'تعذّر النسخ', 'Copy failed')); }
            }catch(e){ __swallow(e, 'sheet:copy-img2'); status(rsT('sheetCopyFail', 'تعذّر النسخ', 'Copy failed')); }
          };
        } else {
          addIcon(cp, 'link'); cp.appendChild(labelSpan(rsT('sheetCopyLink', 'نسخ الرابط', 'Copy link')));
          cp.onclick = function(){
            const link = o.shareUrl;
            try{
              if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(link).then(function(){ status(rsT('sheetCopied', 'تمّ النسخ', 'Copied')); }).catch(function(e5){ __swallow(e5, 'sheet:copy-link'); status(rsT('sheetCopyFail', 'تعذّر النسخ', 'Copy failed')); }); }
              else status(rsT('sheetCopyFail', 'تعذّر النسخ', 'Copy failed'));
            }catch(e){ __swallow(e, 'sheet:copy-link2'); status(rsT('sheetCopyFail', 'تعذّر النسخ', 'Copy failed')); }
          };
        }
        buttons.push(cp);
      }
      // v-share-sheet: زرّ «مشاركة» واحد يفتح نافذة المشاركة الموحّدة (app-45) — الرابط الدائم وحده (v-save-no-wa)
      if(typeof window.omranShareSheet === 'function'){ if(canLink) buttons.push(sheetBtn()); }
      // واتساب: الرابط الدائم (٧ أيّام) وحده، لا رابط التنزيل ذي الساعة
      else if(canLink){
        const waLink = o.shareUrl;
        const wa = document.createElement('a'); wa.href = 'https://wa.me/?text=' + encodeURIComponent(waLink); wa.target = '_blank'; wa.rel = 'noopener';
        wa.style.cssText = outCss; addIcon(wa, 'whatsapp'); wa.appendChild(labelSpan(rsT('imgWaBtn', 'واتساب', 'WhatsApp')));
        buttons.push(wa);
      }
    } else {
      // v-share-sheet: النافذة الموحّدة — «المزيد» فيها ورقة الهاتف بالملفّ نفسه
      if(typeof window.omranShareSheet === 'function' && (canLink || o.shareFile)){ buttons.push(sheetBtn()); }
      else {
      // الجوّال: مشاركة النظام، وإن فشلت رسالة واضحة (لا صمت)
      let canShareFile = false;
      try{ canShareFile = !!(o.shareFile && navigator.canShare && navigator.canShare({ files: [o.shareFile] })); }catch(e){ canShareFile = false; }
      if(canShareFile){
        const sh = document.createElement('button'); sh.type = 'button'; sh.style.cssText = outCss;
        addIcon(sh, 'share'); sh.appendChild(labelSpan(rsT('imgShareBtn', 'مشاركة', 'Share')));
        sh.onclick = function(){
          navigator.share({ files: [o.shareFile] }).then(function(){ closeAll(); }).catch(function(e3){
            if(e3 && e3.name === 'AbortError') return;
            __swallow(e3, 'sheet:share');
            status(rsT('sheetShareFail', 'تعذّرت المشاركة — جرّب التحميل', 'Share failed — try Download'));
          });
        };
        buttons.push(sh);
      } else if(canLink){
        // لا مشاركة ملفّات: واتساب (الرابط الدائم) بديلًا
        const waLink = o.shareUrl;
        const wa = document.createElement('a'); wa.href = 'https://wa.me/?text=' + encodeURIComponent(waLink); wa.target = '_blank'; wa.rel = 'noopener';
        wa.style.cssText = outCss; addIcon(wa, 'whatsapp'); wa.appendChild(labelSpan(rsT('imgWaBtn', 'واتساب', 'WhatsApp')));
        buttons.push(wa);
      }
      }
    }
    const row = document.createElement('div');
    row.style.cssText = 'display:grid;grid-template-columns:repeat(' + buttons.length + ',1fr);gap:8px;';
    buttons.forEach(function(b){ row.appendChild(b); });
    wrap.appendChild(head); wrap.appendChild(row);
    document.body.appendChild(wrap);
    setTimeout(function(){ try{ closeAll(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:277'); /* guard-ok */ } }, 120000);
    return true;
  }catch(e){ __swallow(e, 'ready:sheet'); return false; }
}
window.omranReadySheet = omranReadySheet;
/* غلاف التوافق: النداءات القديمة تمرّ للمكوّن الموحّد. url=رابط التنزيل. مناديو هذا الغلاف (PDF/ملفّ/فيديو عبر
   omranSaveBlob وsave-media) يرفعون بـpurpose:download (عمر ساعة) أو blob محلّيّ — لا رابط دائمًا يصحّ إرساله،
   فلا shareUrl (واتساب/نسخ الرابط يظهران فقط حين يكون الرابط دائمًا ٧ أيّام). المشاركة بالملفّ تبقى على الجوّال. */
function omranPdfReadySheet(url, file, filename, kind){
  let size = 0; try{ size = (file && typeof file.size === 'number') ? file.size : 0; }catch(e){ size = 0; }
  let thumbUrl = ''; try{ if(kind === 'image' && file && typeof URL !== 'undefined' && URL.createObjectURL) thumbUrl = URL.createObjectURL(file); }catch(e){ thumbUrl = ''; }
  return omranReadySheet({ kind: kind || 'pdf', name: filename, downloadUrl: url, shareFile: file || null, size: size, thumbUrl: thumbUrl });
}
async function omranSaveBlob(blob, filename){
  const isPdfFile = !!(blob && (blob.type === 'application/pdf' || /\.pdf$/i.test(filename || '')));
  /* v-reply-export: نوع الورقة — PDF بعنوانه، والصورة بعنوانها، وأيّ ملفّ آخر «الملفّ جاهز» */
  const sheetKind = isPdfFile ? 'pdf' : (/^image\//i.test((blob && blob.type) || '') ? 'image' : 'file');
  const sheetMime = isPdfFile ? 'application/pdf' : ((blob && blob.type) || 'application/octet-stream');
  if(omranNativeBridge('omranShare')){ msgDownloadBlob(blob, filename); return; }
  /* v-audit-uicore: مشاركة النظام على الجوّال والأغلفة وحدها (قرار v-ready-sheet، كما في img-save وsave-media) — على الكمبيوتر
     كانت تفتح لوحة ويندوز/ماك بلا «حفظ»، وإغلاقها (AbortError) يُنهي الدالّة بلا تنزيل. الكمبيوتر ينزّل مباشرة في الأسفل. */
  const mobileish = (omranLikelyApp() && !(typeof omranDesktopApp === 'function' && omranDesktopApp())) || omranMobileUA(); /* v-desktop-app: تطبيق ويندوز ينزّل مباشرة — لا لوحة ويندوز */
  try{
    if(mobileish && navigator.canShare && typeof File === 'function'){
      const f = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
      if(navigator.canShare({ files: [f] })){
        try{ await navigator.share({ files: [f] }); return; }
        catch(e){
          if(e && e.name === 'AbortError') return;
          /* v-reply-export: رفض المشاركة (انتهاء «ضغطة المستخدم» في الآيفون، أو نوع خارج قائمة كروم
             مثل .doc) → ورقة الأزرار أدناه لكلّ الأنواع؛ فيها «مشاركة» بلمسة جديدة تغني عن شريط إعادة اللمس. */
        }
      }
    }
  }catch(e){ __swallow(e, 'share:universal'); }
  /* داخل الأغلفة وعلى أي جوال: رابط سيرفر حقيقي لكلّ الأنواع (v-reply-export: كان PDF فقط، فكان
     Word/TXT يسقطان على تنزيل blob الذي تخطفه مصيدة الصور وترفعه «صورة» مكسورة) */
  if(mobileish){
    try{
      const url = await omranBlobToServerLink(blob, filename);
      let fileForShare = null;
      try{ if(typeof File === 'function') fileForShare = new File([blob], filename, { type: sheetMime }); }catch(e){ fileForShare = null; }
      if(omranPdfReadySheet(url, fileForShare, filename, sheetKind)){
        /* محاولة تنزيل تلقائي صامتة إلى جانب الورقة (تعمل في TWA كروم) */
        try{
          const dfr0 = document.createElement('iframe');
          dfr0.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden;';
          dfr0.src = url; document.body.appendChild(dfr0);
          setTimeout(() => { try{ dfr0.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:325'); /* guard-ok */ } }, 60000);
        }catch(e){ __swallow(e, 'pdf:auto-frame'); }
        return;
      }
      /* v-cap-browser: داخل غلاف كاباسيتور القديم افتح الرابط بعارض النظام
         (SFSafariViewController) — قبل window.open حتى لا يُبحر التطبيق نفسه. */
      try{
        const cap = window.Capacitor;
        const br = cap && cap.Plugins && cap.Plugins.Browser;
        if(br && typeof br.open === 'function'){ await br.open({ url: url }); return; }
      }catch(e){ __swallow(e, 'share:cap-browser'); }
      /* v-pdf-noleave + v-pdf-stay (شكوى عمران «بس سكرت»): داخل التطبيق
         window.open قد يُبحر بصفحة التطبيق نفسها إلى الرابط فتختفي الشاشة.
         لا window.open هنا إطلاقًا: iframe خفي يسلّم الملف لمنزّل النظام،
         وشريط صغير بزر فتح يدوي لمن لم يظهر عنده شيء. */
      const dfr = document.createElement('iframe');
      dfr.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden;';
      dfr.src = url;
      document.body.appendChild(dfr);
      setTimeout(() => { try{ dfr.remove(); }catch(e){ __swallow(e, 'share:dl-frame'); } }, 60000);
      try{
        const isArT = (typeof lang === 'undefined' || !lang || lang === 'ar' || lang === 'ur');
        const bar = document.createElement('div');
        bar.style.cssText = 'position:fixed;bottom:calc(84px + env(safe-area-inset-bottom,0px));inset-inline:14px;z-index:99999;background:rgba(24,24,30,.96);border:1px solid rgba(212,175,55,.4);border-radius:14px;padding:11px 14px;display:flex;align-items:center;gap:10px;color:#eef0f6;font-size:13.5px;box-shadow:0 10px 30px rgba(0,0,0,.5);';
        const txt = document.createElement('span');
        txt.style.cssText = 'flex:1;';
        txt.textContent = isArT ? '✅ ملف PDF جاهز' : '✅ PDF ready';
        const a2 = document.createElement('a');
        a2.href = url; a2.target = '_blank'; a2.rel = 'noopener';
        a2.onclick = function(ev){
          try{
            const cap2 = window.Capacitor;
            const br2 = cap2 && cap2.Plugins && cap2.Plugins.Browser;
            if(br2 && typeof br2.open === 'function'){ ev.preventDefault(); br2.open({ url: url }); }
          }catch(e2){ __swallow(e2, 'share:bar-open'); }
        };
        a2.textContent = isArT ? 'فتح' : 'Open';
        a2.style.cssText = 'color:#d4af37;font-weight:800;text-decoration:none;padding:6px 14px;border:1px solid rgba(212,175,55,.5);border-radius:10px;';
        const x2 = document.createElement('button');
        x2.textContent = '✕';
        x2.style.cssText = 'background:none;border:none;color:#9a9a9e;font-size:14px;cursor:pointer;padding:4px 6px;';
        x2.onclick = () => bar.remove();
        bar.appendChild(txt); bar.appendChild(a2); bar.appendChild(x2);
        document.body.appendChild(bar);
        setTimeout(() => { try{ bar.remove(); }catch(e){ __swallow(e, 'share:dl-bar'); } }, 45000);
      }catch(e){ __swallow(e, 'share:dl-bar2'); }
      return;
    }catch(e){
      __swallow(e, 'share:server-link');
      /* v-pdf-big (شكوى المالك: بصورة واحدة يعمل وبخمس لا): تعذّر رابط الخادم (ملف كبير) —
         الورقة نفسها بملف محلي: مشاركة بالملف (تعمل في الأغلفة) ورابط blob وفتح */
      try{
        let f2 = null; try{ if(typeof File === 'function') f2 = new File([blob], filename, { type: sheetMime }); }catch(e2){ f2 = null; }
        const bu = URL.createObjectURL(blob);
        if(omranPdfReadySheet(bu, f2, filename, sheetKind, bu)) return;
      }catch(e3){ __swallow(e3, 'share:big-sheet'); }
    }
  }
  msgDownloadBlob(blob, filename);
}
function msgDownloadBlob(blob, filename){
  const share = omranNativeBridge('omranShare');
  if(share){
    try{
      const fr = new FileReader();
      fr.onload = () => {
        try{
          const b64 = String(fr.result || '').split(',')[1] || '';
          share.postMessage({ b64, name: filename || 'omran-file', mime: String(blob.type || 'application/octet-stream').split(';')[0].trim() });
        }catch(e){ __swallow(e, 'share:app#post'); }
      };
      fr.readAsDataURL(blob);
      return;
    }catch(e){ __swallow(e, 'share:app#reader'); }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function msgEscapeHtml(str){
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
/* v-pdf-file (شكوى ٢٩ أغسطس: «PDF ما يشتغل في الهاتف والكمبيوتر»):
   مسارا «تحويل الرد/المحادثة إلى PDF» كانا يفتحان نافذة طباعة — المستخدم
   يتوقع ملفًا ينزل مباشرة، والطباعة أصلًا ميتة داخل الأغلفة. المسار الموحد:
   نرسم المحتوى بخط الصفحة نفسه (عربي مشكَّل صحيح عبر canvas) ثم نبنيه
   PDF بصفحات A4 وننزله بمسار الحفظ الموحد. الطباعة تبقى احتياطًا أخيرًا. */
let __omranJsPdfLoading = null;
function omranLoadJsPdf(){
  if(window.jspdf && window.jspdf.jsPDF) return Promise.resolve();
  if(__omranJsPdfLoading) return __omranJsPdfLoading;
  const load = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('load-failed'));
    document.head.appendChild(s);
  });
  __omranJsPdfLoading = load('/js/vendor/jspdf.umd.min.js?v=1')
    .catch(() => load('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'))
    .catch((e) => { __omranJsPdfLoading = null; throw e; });
  return __omranJsPdfLoading;
}
/* v-heic (لقطتا عمران ١ سبتمبر): كاميرات هواوي/آيفون تصور HEIC والمتصفح
   لا يفكها — كانت تُفشل صور→PDF وتُربك تحليل المرفقات. نحولها JPEG محليًا
   (مكتبة موطّنة تُحمَّل فقط عند أول ملف HEIC، بلا أي سيرفر). */
let __omranHeicLoading = null;
function omranLoadHeic2Any(){
  if(window.heic2any) return Promise.resolve();
  if(__omranHeicLoading) return __omranHeicLoading;
  __omranHeicLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/js/vendor/heic2any.min.js?v=1';
    s.onload = resolve; s.onerror = () => { __omranHeicLoading = null; reject(new Error('load-failed')); };
    document.head.appendChild(s);
  });
  return __omranHeicLoading;
}
async function omranNormalizeImageFile(file){
  try{
    const heic = /hei[cf]/i.test((file && file.type) || '') || /\.hei[cf]$/i.test((file && file.name) || '');
    if(!heic) return file;
    await omranLoadHeic2Any();
    const out = await window.heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
    const blob = Array.isArray(out) ? out[0] : out;
    const base = String(file.name || 'photo').replace(/\.hei[cf]$/i, '');
    return new File([blob], base + '.jpg', { type: 'image/jpeg' });
  }catch(e){
    /* v-heic-diag: آخر سبب فشل يُحفظ ليُعرض في رسالة الخطأ نفسها —
       سكرينشوت المستخدم يصير هو التشخيص. */
    try{ window.__omranHeicErr = String((e && e.message) || e).slice(0, 160); }catch(e3){ typeof __swallow === 'function' && __swallow(e3, 'app-05-ui:455'); /* guard-ok */ }
    /* v-heic-report: فشل التحويل نفسه يجب أن يصل لوحة المالك — بدونه نعمى
       عن نكهات HEIC التي لا تفكها المكتبة. */
    try{
      fetch('/api/system?action=client-errors', { method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          message: 'HEIC CONVERT FAIL: ' + String((e && e.message) || e).slice(0,150) + ' — ' + ((file && file.name) || ''),
          source: 'heic-convert', url: location.href, ua: navigator.userAgent
        }), keepalive: true
      }).catch(function(){ /* guard-ok: الإبلاغ لا يعطل شيئًا */ });
    }catch(e2){ __swallow(e2, 'heic:report'); }
    __swallow(e, 'heic:convert');
    return file;
  }
}
let __omranH2iLoading = null;
function omranLoadHtmlToImage(){
  if(window.htmlToImage && window.htmlToImage.toCanvas) return Promise.resolve();
  if(__omranH2iLoading) return __omranH2iLoading;
  __omranH2iLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/js/vendor/html-to-image.js?v=1';
    s.onload = resolve; s.onerror = () => { __omranH2iLoading = null; reject(new Error('load-failed')); };
    document.head.appendChild(s);
  });
  return __omranH2iLoading;
}
async function omranExportHtmlAsPdfFile(bodyHtml, opts){
  opts = opts || {};
  const holder = document.createElement('div');
  holder.dir = opts.rtl === false ? 'ltr' : 'rtl';
  holder.style.cssText = 'position:fixed; left:-12000px; top:0; width:794px; background:#ffffff; color:#111; padding:40px 44px; box-sizing:border-box; line-height:1.9; font-size:15px;';
  holder.style.fontFamily = opts.fontFamily || "'Tajawal', Tahoma, Arial, sans-serif";
  holder.innerHTML = bodyHtml;
  document.body.appendChild(holder);
  /* v-pdf-sheet: مؤشر ظاهر أثناء التجهيز ورسالة واضحة عند الفشل بدل الصمت */
  const isArP = (typeof lang === 'undefined' || !lang || lang === 'ar' || lang === 'ur');
  let pill = null;
  try{
    pill = document.createElement('div');
    pill.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:2147483000;background:rgba(20,20,26,.96);color:#f3efe4;border:1px solid rgba(212,175,55,.45);border-radius:999px;padding:9px 16px;font-size:13.5px;font-weight:700;';
    pill.textContent = isArP ? '⏳ جاري تجهيز ملف PDF…' : '⏳ Preparing PDF…';
    document.body.appendChild(pill);
  }catch(e){ pill = null; }
  try{
    await Promise.all([omranLoadJsPdf(), omranLoadHtmlToImage()]);
    try{ if(document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); }catch(e){ __swallow(e, 'pdf:fonts-wait'); }
    /* v-reply-export (PDF «فاضي»): html-to-image ينسخ موضع الحاوية المحسوب (fixed؛ left:-12000px) إلى
       نسختها داخل الصورة، فتُرسم خارج اللوحة ويخرج كلّ PDF أبيض منذ v-pdf-file. النسخة تُرسم في مكانها. */
    const canvas = await window.htmlToImage.toCanvas(holder, { backgroundColor: '#ffffff', pixelRatio: 2, style: { position: 'static', left: '0', top: '0' } });
    if(!canvas.width || !canvas.height) throw new Error('empty-canvas');
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    const pageHpx = Math.floor(canvas.width * (ph / pw));
    let y = 0, first = true;
    while(y < canvas.height){
      const sliceH = Math.min(pageHpx, canvas.height - y);
      const slice = document.createElement('canvas');
      slice.width = canvas.width; slice.height = sliceH;
      slice.getContext('2d').drawImage(canvas, 0, y, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
      if(!first) pdf.addPage();
      pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pw, (sliceH / canvas.width) * pw);
      first = false; y += sliceH;
    }
    await omranSaveBlob(pdf.output('blob'), opts.fileName || 'omran-ai.pdf');
  } catch(err){
    try{
      const errPill = pill; pill = null; /* يبقى ظاهرًا ٦ ثوانٍ — finally لا يزيله */
      if(errPill){ errPill.textContent = (isArP ? '❌ تعذّر إنشاء PDF: ' : '❌ PDF failed: ') + ((err && (err.message || err.name)) || err); errPill.style.borderColor = '#b91c1c'; setTimeout(function(){ try{ errPill.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:525'); /* guard-ok */ } }, 6000); }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:526'); /* guard-ok */ }
    throw err;
  } finally {
    holder.remove();
    try{ if(pill) pill.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:530'); /* guard-ok */ }
  }
}
/* v-pdf-docs (شكوى عمران: «مااقدر احمل الملفات لتحويل PDF — فقط صورة»): زرّ «PDF» كان يقبل الصور
   وحدها. الآن Word (.docx) والنصوص أيضًا، كلّها داخل المتصفّح بلا خادم ولا رصيد. المصدّر أعلاه يرسم
   المحتوى كلّه في لوحة واحدة ثمّ يقصّها — فوثيقة من ١٠ صفحات تتجاوز حدّ لوحة آيفون (≈١٦ ميغابكسل)
   وتخرج بيضاء، ويقطع السطر عند حافّة الصفحة. هنا: الكتل تُقاس ثمّ تُوزَّع على صفحات (لا كتلة تُقطع إلا
   إن كانت أطول من صفحة)، وكلّ صفحة تُرسم بلوحتها الخاصّة — فلا سقف لطول الوثيقة إلا عدد الصفحات. */
let __omranMammothLoading = null;
function omranLoadMammoth(){
  if(window.mammoth) return Promise.resolve();
  if(__omranMammothLoading) return __omranMammothLoading;
  __omranMammothLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/js/vendor/mammoth.browser.min.js?v=1';
    s.onload = resolve; s.onerror = () => { __omranMammothLoading = null; reject(new Error('load-failed')); };
    document.head.appendChild(s);
  });
  return __omranMammothLoading;
}
/* heights: ارتفاع كلّ كتلة (px)، pageH: ارتفاع محتوى الصفحة، breaks[i]: الكتلة i تبدأ صفحة جديدة.
   الناتج: [{items:[فهارس الكتل]}] أو لكتلة أطول من صفحة شرائح [{items:[i], clipTop, clipH}]. */
function omranPaginateBlocks(heights, pageH0, breaks){
  const pages = [];
  let cur = null, used = 0;
  heights.forEach((h0, i) => {
    const h = Math.max(0, Number(h0) || 0);
    const pageH = typeof pageH0 === 'function' ? pageH0(i) : pageH0; /* v-xlsx-pdf-calc: ارتفاع الصفحة لكلّ كتلة (الأفقيّة أقصر) */
    if(h > pageH){
      for(let top = 0; top < h; top += pageH) pages.push({ items: [i], clipTop: top, clipH: pageH });
      cur = null; used = 0;
      return;
    }
    if(!cur || (breaks && breaks[i]) || used + h > pageH){ cur = { items: [] }; pages.push(cur); used = 0; }
    cur.items.push(i); used += h;
  });
  return pages;
}
async function omranExportPagedPdfFile(blocks, opts){
  opts = opts || {};
  const PW = 794, PH = 1123, PADV = 40, PADH = 44;
  const contentH = PH - PADV * 2 - 6;
  const maxPages = opts.maxPages || 80;
  const css = '<style>p{margin:0 0 .6em}h1,h2,h3,h4,h5,h6{margin:.4em 0 .3em;line-height:1.5}h1{font-size:24px}h2{font-size:20px}h3{font-size:17px}ul,ol{margin:0 0 .6em;padding-inline-start:1.6em}table{border-collapse:collapse;width:100%;margin:0 0 .6em}td,th{border:1px solid #999;padding:3px 8px;vertical-align:top}img{max-width:100%;max-height:' + (contentH - 20) + 'px;display:block;margin:0 auto}</style>';
  /* v-xlsx-pdf-calc: كتلة landscape:true تُرسم في صفحة A4 أفقيّة (شبكة أيّام الشهر في PDF الطباعة كما يطبعها Excel). اختياريّ لكلّ كتلة —
     بلاه كلّ شيء عموديّ كما كان؛ وتغيّر الاتّجاه يبدأ صفحة جديدة. */
  const landAt = (i) => !!(blocks[i] && blocks[i].landscape);
  const anyLand = blocks.some((b) => b && b.landscape);
  const contentOf = (land) => (land ? PW : PH) - PADV * 2 - 6;
  const mk = (land) => {
    const h = document.createElement('div');
    h.dir = opts.rtl === false ? 'ltr' : 'rtl';
    h.style.cssText = 'position:fixed; left:-12000px; top:0; width:' + (land ? PH : PW) + 'px; background:#ffffff; color:#111; padding:' + PADV + 'px ' + PADH + 'px; box-sizing:border-box; line-height:1.9; font-size:15px;';
    h.style.fontFamily = opts.fontFamily || "'Tajawal', Tahoma, Arial, sans-serif";
    return h;
  };
  const wrap = (html) => '<div style="display:flow-root">' + html + '</div>';
  let pill = null;
  try{
    pill = document.createElement('div');
    pill.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:2147483000;background:rgba(20,20,26,.96);color:#f3efe4;border:1px solid rgba(212,175,55,.45);border-radius:999px;padding:9px 16px;font-size:13.5px;font-weight:700;';
    pill.textContent = '⏳ …';
    document.body.appendChild(pill);
  }catch(e){ pill = null; }
  const measure = mk(false), measureL = anyLand ? mk(true) : null;
  try{
    await Promise.all([omranLoadJsPdf(), omranLoadHtmlToImage()]);
    try{ if(document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); }catch(e){ __swallow(e, 'pdf:fonts-wait'); }
    /* القياس: كلّ كتلة في غلاف flow-root فلا تُهرَّب هوامشها خارج ارتفاعها، وعرضه كعرض صفحة الرسم */
    measure.innerHTML = css + blocks.map((b) => wrap(b.html)).join('');
    document.body.appendChild(measure);
    await Promise.all(Array.from(measure.querySelectorAll('img')).map((im) => im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 4000); })));
    let heights = Array.from(measure.children).filter((el) => el.tagName === 'DIV').map((el) => el.getBoundingClientRect().height + 1);
    measure.remove();
    if(measureL){
      measureL.innerHTML = css + blocks.map((b) => wrap(b.html)).join('');
      document.body.appendChild(measureL);
      const hl = Array.from(measureL.children).filter((el) => el.tagName === 'DIV').map((el) => el.getBoundingClientRect().height + 1);
      measureL.remove();
      heights = heights.map((h, i) => (landAt(i) ? hl[i] : h));
    }
    const breaks = blocks.map((b, i) => !!(b.newpage || (i > 0 && blocks[i - 1].alone) || (i > 0 && landAt(i) !== landAt(i - 1))));
    let pages = omranPaginateBlocks(heights, anyLand ? (i) => contentOf(landAt(i)) : contentH, breaks);
    const total = pages.length;
    if(!total) throw new Error('empty-doc');
    if(total > maxPages) pages = pages.slice(0, maxPages);
    const { jsPDF } = window.jspdf;
    const pageLand = (pg) => landAt(pg.items[0]);
    const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: pageLand(pages[0]) ? 'landscape' : 'portrait' });
    for(let k = 0; k < pages.length; k++){
      if(pill) pill.textContent = String(t('pdfDocPage')).replace('{i}', k + 1).replace('{n}', pages.length);
      await new Promise((r) => setTimeout(r, 0));
      const pg = pages[k];
      const inner = pg.items.map((i) => wrap(blocks[i].html)).join('');
      const holder = mk(pageLand(pg));
      holder.innerHTML = css + (pg.clipH ? '<div style="height:' + pg.clipH + 'px;overflow:hidden"><div style="margin-top:-' + pg.clipTop + 'px">' + inner + '</div></div>' : inner);
      document.body.appendChild(holder);
      let canvas;
      try{
        await Promise.all(Array.from(holder.querySelectorAll('img')).map((im) => im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 4000); })));
        canvas = await window.htmlToImage.toCanvas(holder, { backgroundColor: '#ffffff', pixelRatio: opts.pixelRatio || 1.3, style: { position: 'static', left: '0', top: '0' } });
      } finally { holder.remove(); }
      if(!canvas.width || !canvas.height) throw new Error('empty-canvas');
      if(k > 0) pdf.addPage('a4', pageLand(pg) ? 'landscape' : 'portrait');
      const pw = pdf.internal.pageSize.getWidth();
      pdf.addImage(canvas.toDataURL('image/jpeg', opts.jpegQuality || 0.72), 'JPEG', 0, 0, pw, (canvas.height / canvas.width) * pw); /* ٠٫٧٢ وx١٫٣: ٨٠ صفحة نصّ ≈٧ م.ب لا ١٦ — رابط الخادم حدّه ٤ م.ب والمشاركة تتعثّر بالكبير (PDF الردّ يمرّر دقّته السابقة x٢ و٠٫٩٢: v-audit-uicore) */
    }
    await omranSaveBlob(pdf.output('blob'), opts.fileName || 'omran-docs.pdf');
    return { pages: pages.length, total, truncated: total > pages.length };
  } catch(err){
    try{
      const errPill = pill; pill = null; /* يبقى ظاهرًا ٦ ثوانٍ — finally لا يزيله */
      if(errPill){ errPill.textContent = '❌ ' + ((err && (err.message || err.name)) || err); errPill.style.borderColor = '#b91c1c'; setTimeout(function(){ try{ errPill.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:628'); /* guard-ok */ } }, 6000); }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:629'); /* guard-ok */ }
    throw err;
  } finally {
    try{ measure.remove(); if(measureL) measureL.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:632'); /* guard-ok */ }
    try{ if(pill) pill.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:633'); /* guard-ok */ }
  }
}
function msgPdfFontSpec(){
  const fallback = {family:"'Tajawal'", google:'', line:1.7};
  try{
    const api = window.Omran && window.Omran.fonts;
    if(!api || !api.current || !api.list) return fallback;
    return api.list().find(f => f.id === api.current()) || fallback;
  }catch(e){ __swallow(e, 'pdf:font-spec'); return fallback; }
}
function msgPdfFontHead(font){
  const family = font.family + ", 'Tajawal', Tahoma, Arial, sans-serif";
  const query = (font.google ? 'family=' + font.google + '&family=' : 'family=') + 'Tajawal:wght@400;500;700';
  /* v-calligraphy-names: الخطّ المستضاف (الثلث/الديواني) ليس في رابط Google — قاعدته في رأس المستند بعنوان كامل،
     لأنّ نافذة الطباعة وsrcdoc وجسر PDF في التطبيق تستلم نصّ HTML قد لا يعرف أصل الموقع */
  const origin = (typeof location !== 'undefined' && location && location.origin && location.origin !== 'null') ? location.origin : '';
  const face = font.url ? '<style>@font-face{font-family:"' + font.css + '";src:url("' + origin + font.url + '") format("woff2");}</style>' : '';
  return {family, link:'<link rel="stylesheet" data-pdf-font href="https://fonts.googleapis.com/css2?' + query + '&display=swap">' + face};
}
function msgPrintAfterFont(view, family, ctx){
  /* v-app-share: داخل تطبيق المتجر window.print() لا يعمل — نرسل مستند
     المعاينة كاملًا لجسر الغلاف ليحوّله PDF أصليًا ويفتح ورقة المشاركة. */
  const pdfBridge = omranNativeBridge('omranPdf');
  if(pdfBridge){
    try{
      pdfBridge.postMessage({ html: view.document.documentElement.outerHTML, name: 'omran-ai.pdf' });
      return;
    }catch(e){ __swallow(e, ctx + ':app-pdf'); }
  }
  let done = false;
  const print = () => { if(done) return; done = true; try{ view.focus(); view.print(); }catch(e){ __swallow(e, ctx); } };
  const timer = setTimeout(print, 3000);
  const wait = () => {
    try{
      const fonts = view.document.fonts;
      if(fonts && fonts.load) fonts.load('16px ' + family).then(() => fonts.ready).then(() => { clearTimeout(timer); print(); }, () => {});
      else print();
    }catch(e){ __swallow(e, ctx + ':font-load'); }
  };
  try{
    const link = view.document.querySelector('link[data-pdf-font]');
    if(link && !link.sheet){ link.addEventListener('load', wait, {once:true}); link.addEventListener('error', print, {once:true}); }
    else wait();
  }catch(e){ __swallow(e, ctx + ':font-link'); wait(); }
}
/* v-audit-uicore (فحص التطبيق: تصدير الردّ كان يكتب ** و### و``` خامًا، ويفرض rtl في كلّ اللغات، ويقطع PDF الطويل وسط
   السطر): محلّل ماركداون صغير واحد لمصدّري الردّ الثلاثة (PDF/Word/صورة) — TXT يبقى خامًا كما هو.
   الاتّجاه بقاعدة الشاشة نفسها (omranMdBlocks في app-02): الردّ عربيّ إن غلب العربيّ (الكود لا يُحسب)، وفي الردّ العربيّ
   السطر الإنجليزيّ الخالص يسار، وفي غيره السطر العربيّ الخالص يمين؛ الكود يسار دائمًا.
   الناتج عنصر لكلّ سطر — فمصدّر PDF المقسَّم يوزّع الأسطر على الصفحات ولا يقطع سطرًا عند حدّها. */
function msgExportParse(text){
  const AR = /[ؠ-يٮ-ۓۺ-ۿݐ-ݿ]/;
  const src = String(text || '').replace(/\r\n?/g, '\n');
  const prose = src.replace(/(```|~~~)[\s\S]*?(\1|$)/g, ' ').replace(/`[^`\n]*`/g, ' ');
  const arN = (prose.match(/[ؠ-يٮ-ۓۺ-ۿݐ-ݿ]/g) || []).length;
  const laN = (prose.match(/[A-Za-z]/g) || []).length;
  const rtl = arN > 0 && arN * 2 >= laN;
  const lineRtl = (s) => { const la = (String(s).match(/[A-Za-z]/g) || []).length; return rtl ? (AR.test(s) || la < 12) : (AR.test(s) && !la); };
  const items = [];
  let fence = null;
  src.split('\n').forEach((ln) => {
    const fm = /^\s*(```|~~~)/.exec(ln);
    if(fence){
      if(fm && fm[1] === fence && !ln.trim().slice(3).trim()){ fence = null; return; }
      items.push({ type: 'code', text: ln.replace(/\t/g, '    ') });
      return;
    }
    if(fm){ fence = fm[1]; return; }
    const s = ln.trim();
    const depth = Math.min(3, Math.floor(((/^\s*/.exec(ln) || [''])[0].replace(/\t/g, '  ').length) / 2));
    let m;
    if(!s) items.push({ type: 'blank', text: '' });
    else if(/^([-*_])(\s*\1){2,}$/.test(s)) items.push({ type: 'hr', text: '' });
    else if((m = /^(#{1,6})\s+(.*?)(\s+#+)?$/.exec(s))) items.push({ type: 'h', level: m[1].length, text: m[2] });
    else if(/^\|?(\s*:?-{2,}:?\s*\|)+\s*(:?-{2,}:?\s*)?\|?$/.test(s)){ const prev = items[items.length - 1]; if(prev && prev.type === 'row') prev.head = true; }
    else if(/^\|.*\|$/.test(s)) items.push({ type: 'row', cells: s.slice(1, -1).split('|').map((c) => c.trim()), text: s });
    else if((m = /^[-*+•]\s+(.*)$/.exec(s))) items.push({ type: 'li', depth: depth, text: m[1] });
    else if((m = /^(\d{1,4})[.)]\s+(.*)$/.exec(s))) items.push({ type: 'li', depth: depth, num: m[1], text: m[2] });
    else if((m = /^>\s?(.*)$/.exec(s))) items.push({ type: 'quote', text: m[1] });
    else items.push({ type: 'p', text: s });
  });
  items.forEach((it) => { it.rtl = (it.type === 'code') ? false : lineRtl(it.text); });
  /* v-audit-uicore: الجدول كلّه باتّجاه واحد بقاعدة الشاشة (omranMdTableEl في app-02: يمين إن كان فيه حرف عربيّ) — لا اتّجاه
     لكلّ صفّ، وإلّا انعكس ترتيب أعمدة صفّ إنجليزيّ خالص في جدول عربيّ (أو العكس) فوقعت قيمه تحت عمود غير عمودها. */
  for(let i = 0, j; i < items.length; i = j){
    j = i + 1;
    if(items[i].type !== 'row') continue;
    while(j < items.length && items[j].type === 'row') j++;
    const run = items.slice(i, j), tr = run.some((x) => AR.test(x.text));
    run.forEach((x) => { x.rtl = tr; });
  }
  return { rtl: rtl, items: items };
}
/* العريض والمائل والمشطوب والروابط والكود داخل السطر — HTML مهرَّب، أو نصّ مجرّد للصورة (plain) */
function msgExportInline(s, plain){
  const codes = [];
  let h = String(s || '').replace(/`([^`\n]+)`/g, (m0, c) => { codes.push(c); return '\ue000' + (codes.length - 1) + '\ue001'; });
  if(!plain) h = msgEscapeHtml(h);
  const W = (tag, x) => plain ? x : '<' + tag + '>' + x + '</' + tag + '>';
  h = h.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (m0, a, u) => plain ? a + ' (' + u + ')' : a + ' <span dir="ltr" style="color:#555">(' + u + ')</span>')
    .replace(/\*\*(?!\s)([^\n]+?)\*\*/g, (m0, x) => W('b', x))
    .replace(/(^|[^*\w])\*(?![\s*])([^*\n]+?)\*(?!\w)/g, (m0, p, x) => p + W('i', x))
    .replace(/~~(?!\s)([^\n]+?)~~/g, (m0, x) => W('s', x));
  return h.replace(/\ue000(\d+)\ue001/g, (m0, i) => plain ? codes[+i] : '<code dir="ltr" style="font-family:Consolas,\'Courier New\',monospace;font-size:.9em;background:#f1f1f1;border-radius:3px;padding:0 4px">' + msgEscapeHtml(codes[+i]) + '</code>');
}
/* كتل HTML (سطر لكلّ كتلة) لـPDF وWord، كلّ كتلة باتّجاهها الصريح */
function msgExportBlocks(text, lineH){
  const P = msgExportParse(text);
  const lh = lineH ? 'line-height:' + lineH + ';' : '';
  const D = (it) => ' dir="' + (it.rtl ? 'rtl' : 'ltr') + '"';
  const blocks = P.items.map((it, i) => {
    const prev = P.items[i - 1], next = P.items[i + 1];
    if(it.type === 'blank') return '<div style="' + lh + '">&nbsp;</div>';
    if(it.type === 'hr') return '<hr style="border:0;border-top:1px solid #ccc;margin:.5em 0">';
    if(it.type === 'h'){ const L = Math.min(6, it.level); return '<h' + L + D(it) + '>' + msgExportInline(it.text) + '</h' + L + '>'; }
    if(it.type === 'li'){
      const pad = 'margin:0;padding-inline-start:' + (1.6 + 1.4 * (it.depth || 0)) + 'em;' + lh;
      return it.num ? '<ol start="' + it.num + '"' + D(it) + ' style="' + pad + '"><li>' + msgExportInline(it.text) + '</li></ol>'
                    : '<ul' + D(it) + ' style="' + pad + '"><li>' + msgExportInline(it.text) + '</li></ul>';
    }
    if(it.type === 'quote') return '<div' + D(it) + ' style="' + lh + 'border-inline-start:3px solid #ccc;padding-inline-start:10px;color:#444;white-space:pre-wrap;word-break:break-word">' + msgExportInline(it.text) + '</div>';
    if(it.type === 'row'){
      const top = (prev && prev.type === 'row') ? 'border-top:0;' : '';
      return '<table' + D(it) + ' style="table-layout:fixed;width:100%;border-collapse:collapse;margin:0"><tr>' + it.cells.map((c) => '<td style="border:1px solid #999;' + top + 'padding:3px 8px;vertical-align:top;word-break:break-word' + (it.head ? ';font-weight:700;background:#f3f3f3' : '') + '">' + msgExportInline(c) + '</td>').join('') + '</tr></table>';
    }
    if(it.type === 'code'){
      const first = !(prev && prev.type === 'code'), last = !(next && next.type === 'code');
      return '<div dir="ltr" style="font-family:Consolas,\'Courier New\',monospace;font-size:13px;line-height:1.55;white-space:pre-wrap;word-break:break-all;text-align:left;background:#f4f4f4;padding:' + (first ? '6px' : '0') + ' 10px ' + (last ? '6px' : '0') + '">' + (it.text ? msgEscapeHtml(it.text) : '&nbsp;') + '</div>';
    }
    return '<div' + D(it) + ' style="' + lh + 'white-space:pre-wrap;word-break:break-word">' + msgExportInline(it.text) + '</div>';
  });
  return { rtl: P.rtl, blocks: blocks };
}
/* التفاف سطر الصورة: عند المسافات، وبالحرف حين لا تتّسع الكلمة وحدها (رابط، سطر كود) أو النصّ بلا مسافات (الصينيّة) */
function msgExportWrap(ctx, text, maxWidth){
  const out = [];
  const fits = (s) => ctx.measureText(s).width <= maxWidth;
  let line = null;
  String(text || '').split(' ').forEach((word) => {
    const test = (line === null) ? word : line + ' ' + word;
    if(fits(test)){ line = test; return; }
    if(line !== null && line.trim() && fits(word)){ out.push(line); line = word; return; }
    let cur = (line === null) ? '' : line + ' ';
    Array.from(word).forEach((ch) => {
      if(cur.trim() && !fits(cur + ch)){ out.push(cur.replace(/\s+$/, '')); cur = ch; }
      else cur += ch;
    });
    line = cur;
  });
  out.push(line === null ? '' : line);
  return out;
}
function exportReplyAsPdf(text){
  const font = msgPdfFontSpec();
  const pdfFont = msgPdfFontHead(font);
  const doc = msgExportBlocks(text, font.line); /* v-audit-uicore: ماركداون محوَّل واتّجاه من النصّ */
  const dir = doc.rtl ? 'rtl' : 'ltr';
  const html = '<html><head><meta charset="utf-8"><title>om ai</title>' + pdfFont.link + '<style>body{font-family:' + pdfFont.family + ';direction:' + dir + ';padding:28px;line-height:' + font.line + ';color:#111;word-break:break-word;}</style></head><body dir="' + dir + '">' + doc.blocks.join('') + '</body></html>';
  /* v-app-share: window.open داخل تطبيق المتجر يرجع null — نرسل للجسر مباشرة */
  const pdfBridge = omranNativeBridge('omranPdf');
  if(pdfBridge){
    try{ pdfBridge.postMessage({ html, name: 'omran-ai.pdf' }); return; }catch(e){ __swallow(e, 'ui:app-05-ui#1-app'); }
  }
  /* v-pdf-file: ملف PDF ينزل مباشرة بدل نافذة الطباعة — الطباعة احتياط أخير.
     v-audit-uicore: المصدّر المقسَّم (كمسار المستندات) لا اللوحة الواحدة المقصوصة بارتفاع ثابت — لا سطر يُقطع بين صفحتين،
     ولا لوحة تتجاوز حدّ سفاري الآيفون (~١٦ ميغابكسل) فيخرج الملفّ أبيض؛ بدقّة الردّ السابقة (x٢، JPEG ٠٫٩٢). */
  omranExportPagedPdfFile(doc.blocks.map((h) => ({ html: h })), { rtl: doc.rtl, fontFamily: pdfFont.family, fileName: 'omran-ai.pdf', pixelRatio: 2, jpegQuality: 0.92 }).catch((e) => {
    __swallow(e, 'ui:app-05-ui#1-file');
    const w = window.open('', '_blank');
    if(!w) return;
    w.document.open(); w.document.write(html); w.document.close();
    msgPrintAfterFont(w, pdfFont.family, 'ui:app-05-ui#1');
  });
}
/* v-docx (فحص المالك ٩ نوفمبر «كل ملفات التحميل»): «تحويل إلى Word» كان HTML باسم ‎.doc‎ — Word على الحاسوب يفتحه، لكنّ الآيفون
   (المعاينة وPages) وGoogle Docs وLibreOffice يقرؤونه صيغة Word 97 فيفشل أو يتشوّه: الجدول أعمدة بحرفين والعربيّ يسارًا (لقطة
   LibreOffice). الآن ‎.docx‎ حقيقيّ (WordprocessingML) من محلّل الردّ نفسه (msgExportParse): فقرة لكلّ سطر باتّجاهه (w:bidi)،
   عريض ومائل ومشطوب وكود، قوائم، اقتباس، كود أحاديّ الخطّ يسارًا، وجدول Word حقيقيّ باتّجاه واحد (bidiVisual) ورأس يتكرّر.
   الحزمة ZIP مخزّنة بلا ضغط (omranZipStore) — لا مكتبة تُحمَّل. */
function omranCrc32(u8){
  let t = omranCrc32.table;
  if(!t){
    t = omranCrc32.table = new Uint32Array(256);
    for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
  }
  let crc = -1;
  for(let i = 0; i < u8.length; i++) crc = t[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}
/* ZIP بلا ضغط (stored) بأسماء UTF-8: [{ name, data: نصّ أو Uint8Array }] → أجزاء Uint8Array لـBlob */
function omranZipStore(files){
  const enc = new TextEncoder(), parts = [], central = [];
  let off = 0;
  files.forEach((f) => {
    const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = omranCrc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 0x21, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
    parts.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 0x21, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
    central.push(new Uint8Array(ch.buffer), name);
    off += 30 + name.length + data.length;
  });
  const cd = central.reduce((n, u) => n + u.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cd, true); end.setUint32(16, off, true);
  return parts.concat(central, [new Uint8Array(end.buffer)]);
}
/* التنسيق داخل السطر (كـmsgExportInline) إلى مقاطع: { t, b, i, s, c } */
function msgDocxRuns(str, base){
  const runs = [];
  const add = (t, f) => { if(t) runs.push({ t: t, b: !!f.b, i: !!f.i, s: !!f.s, c: !!f.c }); };
  const walk = (x, f) => {
    const re = /`([^`\n]+)`|\*\*(?!\s)([^\n]+?)\*\*|~~(?!\s)([^\n]+?)~~|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|\*(?![\s*])([^*\n]+?)\*(?!\w)/g;
    let last = 0, m;
    while((m = re.exec(x))){
      add(x.slice(last, m.index), f);
      if(m[1] != null) add(m[1], Object.assign({}, f, { c: true }));
      else if(m[2] != null) walk(m[2], Object.assign({}, f, { b: true }));
      else if(m[3] != null) walk(m[3], Object.assign({}, f, { s: true }));
      else if(m[4] != null){ walk(m[4], f); add(' (' + m[5] + ')', f); }
      else walk(m[6], Object.assign({}, f, { i: true }));
      last = re.lastIndex;
    }
    add(x.slice(last), f);
  };
  walk(String(str || ''), base || {});
  return runs;
}
function msgDocxXml(text){
  const P = msgExportParse(text);
  const AR = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
  const X = (v) => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const run = (r, o) => {
    const mono = r.c || o.mono, f = mono ? 'Consolas' : 'Arial', sz = o.sz || 24;
    let p = '<w:rFonts w:ascii="' + f + '" w:hAnsi="' + f + '" w:cs="' + f + '"/>';
    if(r.b || o.b) p += '<w:b/><w:bCs/>';
    if(r.i || o.i) p += '<w:i/><w:iCs/>';
    if(r.s) p += '<w:strike/>';
    if(o.color) p += '<w:color w:val="' + o.color + '"/>';
    p += '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/>';
    if(r.c && !o.mono) p += '<w:shd w:val="clear" w:color="auto" w:fill="F1F1F1"/>';
    if(AR.test(r.t)) p += '<w:rtl/>';
    return '<w:r><w:rPr>' + p + '</w:rPr><w:t xml:space="preserve">' + X(r.t) + '</w:t></w:r>';
  };
  const para = (runsXml, o) => {
    let pp = '';
    if(o.keepNext) pp += '<w:keepNext/>';
    if(o.border) pp += '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="CCCCCC"/></w:pBdr>';
    if(o.shd) pp += '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shd + '"/>';
    if(o.rtl) pp += '<w:bidi/>';
    pp += '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after == null ? 120 : o.after) + '"/>';
    if(o.jc) pp += '<w:jc w:val="' + o.jc + '"/>';
    return '<w:p><w:pPr>' + pp + '</w:pPr>' + runsXml + '</w:p>';
  };
  const inline = (t, o, base) => msgDocxRuns(t, base).map((r) => run(r, o)).join('');
  const table = (rows) => {
    const n = Math.max.apply(null, rows.map((r) => r.cells.length)), W = 9638, cw = Math.floor(W / n), rtl = rows[0].rtl;
    let x = '<w:tbl><w:tblPr>' + (rtl ? '<w:bidiVisual/>' : '') + '<w:tblW w:w="' + (cw * n) + '" w:type="dxa"/><w:tblBorders>'
      + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((k) => '<w:' + k + ' w:val="single" w:sz="4" w:space="0" w:color="999999"/>').join('')
      + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'
      + new Array(n + 1).join('<w:gridCol w:w="' + cw + '"/>') + '</w:tblGrid>';
    rows.forEach((r) => {
      x += '<w:tr>' + (r.head ? '<w:trPr><w:tblHeader/></w:trPr>' : '');
      for(let k = 0; k < n; k++){
        x += '<w:tc><w:tcPr><w:tcW w:w="' + cw + '" w:type="dxa"/>' + (r.head ? '<w:shd w:val="clear" w:color="auto" w:fill="F3F3F3"/>' : '') + '</w:tcPr>'
          + para(inline(r.cells[k] || '', { b: r.head }), { rtl: rtl, after: 40, before: 40 }) + '</w:tc>';
      }
      x += '</w:tr>';
    });
    return x + '</w:tbl>' + para('', { after: 120 });
  };
  const body = [];
  for(let i = 0; i < P.items.length; i++){
    const it = P.items[i];
    if(it.type === 'blank') continue;
    if(it.type === 'row'){ let j = i; while(j < P.items.length && P.items[j].type === 'row') j++; body.push(table(P.items.slice(i, j))); i = j - 1; continue; }
    if(it.type === 'hr'){ body.push(para('', { border: true, after: 120 })); continue; }
    if(it.type === 'h'){ const L = Math.min(6, it.level); body.push(para(inline(it.text, { b: true, sz: [0, 36, 32, 28, 26, 24, 24][L] }), { rtl: it.rtl, keepNext: true, before: 200, after: 100 })); continue; }
    if(it.type === 'li'){ body.push(para(run({ t: ' '.repeat(2 * (it.depth || 0)) + (it.num ? it.num + '. ' : '• ') }, {}) + inline(it.text, {}), { rtl: it.rtl, after: 60 })); continue; }
    if(it.type === 'quote'){ body.push(para(inline(it.text, { i: true, color: '444444' }), { rtl: it.rtl, shd: 'F5F5F5', after: 60 })); continue; }
    if(it.type === 'code'){
      const next = P.items[i + 1];
      body.push(para(run({ t: it.text || ' ' }, { mono: true, sz: 20 }), { shd: 'F4F4F4', after: (next && next.type === 'code') ? 0 : 120, jc: 'left' }));
      continue;
    }
    body.push(para(inline(it.text, {}), { rtl: it.rtl }));
  }
  if(!body.length) body.push(para('', {}));
  return { rtl: P.rtl, xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
    + body.join('') + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/>' + (P.rtl ? '<w:bidi/>' : '') + '</w:sectPr></w:body></w:document>' };
}
function msgDocxBlob(text){
  const d = msgDocxXml(text), W = 'http://schemas.openxmlformats.org/', R = W + 'officeDocument/2006/relationships';
  const files = [
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="' + W + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="' + W + 'package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="word/document.xml"/></Relationships>' },
    { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="' + W + 'package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/styles" Target="styles.xml"/></Relationships>' },
    { name: 'word/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="' + W + 'wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>' },
    { name: 'word/document.xml', data: d.xml },
  ];
  return new Blob(omranZipStore(files), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
function exportReplyAsWord(text){
  msgSaveExport(msgDocxBlob(text), 'omran-ai-reply.docx');
}
function exportReplyAsImage(text){
  const width = 900;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const padding = 40;
  const fontSize = 22;
  const FP = fontSize + 'px Tahoma, Arial, sans-serif', FB = 'bold ' + FP, FC = (fontSize - 3) + "px Consolas, 'Courier New', monospace";
  const maxWidth = width - 2 * padding;
  /* v-audit-uicore: نصّ نظيف من رموز الماركداون، واتّجاه كلّ سطر من حروفه (الكود يسار)، والتفاف بالحرف */
  const lines = [];
  msgExportParse(text).items.forEach((it) => {
    if(it.type === 'hr'){ lines.push({ hr: true }); return; }
    let s = '', f = FP;
    if(it.type === 'code'){ s = it.text; f = FC; }
    else if(it.type === 'h'){ s = msgExportInline(it.text, true); f = FB; }
    else if(it.type === 'li') s = '    '.repeat(it.depth || 0) + (it.num ? it.num + '. ' : '• ') + msgExportInline(it.text, true);
    else if(it.type === 'row'){
      /* علامة اتّجاه قويّة (RLM/LRM) حول الفاصل: بدونها يندمج صفّ إنجليزيّ في جدول عربيّ مقطعًا يساريًّا واحدًا، فيُرسم عموده الأوّل يسارًا */
      const mk = it.rtl ? '\u200f' : '\u200e';
      s = it.cells.map((c) => msgExportInline(c, true)).join(mk + '   |   ' + mk); if(it.head) f = FB;
    }
    else if(it.type === 'quote') s = '    ' + msgExportInline(it.text, true);
    else if(it.type === 'p') s = msgExportInline(it.text, true);
    ctx.font = f;
    msgExportWrap(ctx, s, maxWidth).forEach((w) => lines.push({ s: w, f: f, rtl: it.rtl }));
  });
  const lineHeight = Math.round(fontSize * 1.55);
  const height = padding * 2 + lines.length * lineHeight;
  /* سقف اللوحة ١٦٠٠٠ بكسل (٩٠٠×١٦٠٠٠ ≈ ١٤٫٤ ميغابكسل: تحت حدّ سفاري الآيفون ~١٦٫٧ وحدّ كروم ٣٢٧٦٧ للارتفاع). الأطول، أو
     toBlob=null، كان يضيع بصمت — الآن رسالة مترجمة وPDF المقسَّم بدل الصورة (لا سقف لطوله). */
  const asPdf = () => {
    try{ const m = t('axUicoreImgAsPdf'); if(m && m !== 'axUicoreImgAsPdf') settingsToast(m); }catch(e){ __swallow(e, 'export:img-as-pdf'); }
    exportReplyAsPdf(text);
  };
  if(height > 16000){ asPdf(); return; }
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#111111';
  lines.forEach((ln, i) => {
    const y = padding + (i + 1) * lineHeight - Math.round(fontSize * 0.4);
    if(ln.hr){ ctx.fillStyle = '#cccccc'; ctx.fillRect(padding, y - Math.round(fontSize * 0.35), maxWidth, 1); ctx.fillStyle = '#111111'; return; }
    ctx.font = ln.f;
    ctx.direction = ln.rtl ? 'rtl' : 'ltr';
    ctx.textAlign = ln.rtl ? 'right' : 'left';
    ctx.fillText(ln.s, ln.rtl ? canvas.width - padding : padding, y);
  });
  canvas.toBlob(blob => { if(blob) msgSaveExport(blob, 'omran-ai-reply.png'); else asPdf(); }, 'image/png');
}
function exportReplyAsTxt(text){
  const blob = new Blob([text || ''], { type: 'text/plain;charset=utf-8' });
  msgSaveExport(blob, 'omran-ai-reply.txt');
}
/* v-reply-export (شكوى المالك ٢٤ سبتمبر: «الورد والـtxt والصور ما تشتغل»): كانت الثلاثة تنزّل
   blob مباشرة، وداخل التطبيق تخطفها مصيدة الصور فترفع Word/TXT «صورة» مكسورة. على الجوال وفي
   التطبيقات تمرّ الآن بمسار الحفظ الموحّد (جسر ← ورقة المشاركة ← رابط خادم بورقة أزرار)؛
   الكمبيوتر ينزّل مباشرة كما كان. */
function msgSaveExport(blob, filename){
  let viaSheet = false;
  try{ viaSheet = !!(omranNativeBridge('omranShare') || (omranLikelyApp() && !(typeof omranDesktopApp === 'function' && omranDesktopApp())) || omranMobileUA()); }catch(e){ viaSheet = false; } /* v-desktop-app */
  if(viaSheet){
    omranSaveBlob(blob, filename).catch((e) => { __swallow(e, 'export:save-blob'); msgDownloadBlob(blob, filename); });
    return true; /* v-audit-uicore: المسار الموحّد — ورقته هي التأكيد، فلا رسالة «تمّ» من المنادي */
  }
  msgDownloadBlob(blob, filename);
  return false;
}
let __msgMoreMenuOpen = null;
let __msgMoreMenuAnchor = null;
let __msgMoreMenuCounter = 0;
function closeMsgMoreMenu(){
  if(__msgMoreMenuOpen){ __msgMoreMenuOpen.remove(); __msgMoreMenuOpen = null; }
  if(__msgMoreMenuAnchor){
    __msgMoreMenuAnchor.setAttribute('aria-expanded', 'false');
    __msgMoreMenuAnchor.removeAttribute('aria-controls');
    __msgMoreMenuAnchor = null;
  }
  document.removeEventListener('keydown', __msgMoreMenuKeydown);
  window.removeEventListener('resize', closeMsgMoreMenu);
  window.removeEventListener('scroll', closeMsgMoreMenu);
}
function __msgMoreMenuKeydown(e){
  if(!__msgMoreMenuOpen || !__msgMoreMenuAnchor) return;
  if(e.key === 'Escape'){
    e.preventDefault();
    const anchor = __msgMoreMenuAnchor;
    closeMsgMoreMenu();
    anchor.focus();
  }else if(e.key === 'Tab'){
    const buttons = Array.from(__msgMoreMenuOpen.querySelectorAll('button:not(:disabled)'));
    if(!buttons.length) return;
    if(e.shiftKey && document.activeElement === buttons[0]){ e.preventDefault(); buttons[buttons.length - 1].focus(); }
    else if(!e.shiftKey && document.activeElement === buttons[buttons.length - 1]){ e.preventDefault(); buttons[0].focus(); }
  }
}
document.addEventListener('click', closeMsgMoreMenu);
// ✨ v363: قدرات التطبيق داخل المحادثة نفسها — أيقونة سريعة تحت كل رد
// + ملاحظة تلقائية تقترح الميزة المناسبة. الأزرار القديمة في ⋮ تبقى كما هي؛
// هذا باب إضافي (المكانين) عشان المستخدم يختار اللي يريحه.
/* v-tools-pause (المالك ١٠ أكتوبر: «اخفاء محلل المصاريف والسيرة الذاتية»، ثمّ «التلفزيون والاقتراحات»): أدوات مخفيّة مؤقّتًا —
   لا بطاقة في شاشة الأدوات (app-10-features) ولا اقتراح في المحادثة. الكود والنوافذ والخادم باقية كما هي؛
   الإرجاع = حذف المعرّف من هذه القائمة. */
/* v-tv-owner (المالك ٣ نوفمبر: «ضيفه فقط لي المالك»): التلفزيون يبقى موقوفًا للجميع ويظهر للمالك وحده — حساب omran
   (omranOwnerUi، يُقرأ عند التحميل). الإرجاع للجميع = حذف btnOmranTV من القائمتين؛ والإخفاء عن المالك أيضًا = حذفه من قائمة المالك وحدها. */
var OMRAN_PAUSED_TOOLS = ['btnExpense', 'btnCV', 'btnOmranTV', 'btnQuickTemplates'].filter(function(id){ return !(['btnOmranTV'].indexOf(id) >= 0 && typeof omranOwnerUi === 'function' && omranOwnerUi()); }); /* قائمة المالك: ['btnOmranTV'] */
/* v-hw-resubmit-2 (رفض هواوي ٢٦ أكتوبر؛ القاعدة 1.15: لا أسماء علامات أو امتيازات تجاريّة لطرف ثالث بلا ترخيص): داخل تطبيق هواوي
   وحده (html.store-safe ومعه علم الحزمة ?store=huawei في الجلسة — ui-wiring يضع store-safe أيضًا لمتصفّح هواوي على الموقع، وذاك يبقى
   كما هو) تُخفى الخيارات المسمّاة بعلامة أو امتياز تجاريّ — أنماط الصور، ترندات الفيديو، الستايل، الطوابع. الموقع والمتاجر الأخرى كما هي؛
   الأسماء العامّة (هوليوود، كي-بوب، رسمي = أنيق) باقية. الإرجاع = حذف القيمة من القائمة. */
var OMRAN_HW_BRAND_HIDE = {
  portrait: ['disney', 'ghibli', 'lego', 'linkedin', 'stickerpack', 'polaroid', 'celebtoon'],
  trend: ['pixarstory', 'pixarsketch', 'ghibli', 'legofy'],
  studio: ['anime:ghibli', 'anime:anghibliwarm', 'anime:anghiblicool', 'anime:anghiblivivid', 'anime:anghiblipastel', 'idphoto:linkedin',
    'iconic:icracerstd', 'iconic:icracerscene', 'iconic:icracerposter', 'body:bdcrossfita', 'body:bdcrossfitb', 'body:bdcrossfitc'],
  stamps: ['كرومي', 'ماي ملدي', 'هالو كاتي', 'الدببة الثلاثة', 'سبونج بوب', 'توم وجيري', 'ميكي ماوس', 'فروزن', 'سبايدرمان', 'باو باترول', 'بيبا', 'بوكيمون', 'ماريو', 'مينيونز', 'باربي', 'كارز']
};
function omranHwPackage(){
  try{ return document.documentElement.classList.contains('store-safe') && sessionStorage.getItem('aiapp_store') === 'huawei'; }
  catch(e){ __swallow(e, 'ui:hw-package'); return false; }
}
function omranHwHidden(kind, v){
  try{ return omranHwPackage() && (OMRAN_HW_BRAND_HIDE[kind] || []).indexOf(v) >= 0; }
  catch(e){ __swallow(e, 'ui:hw-brand-hide'); return false; }
}
/* ورقة ثيمات الطوابع (app-09 __stPickTheme): تسقط الشخصيّات المخفيّة، والمجموعة التي تفرغ تسقط بعنوانها — خارج __sendPromptCore (سقّاطة البنية) */
function omranHwStampGroups(groups){
  return groups.map(function(g){ return { t: g.t, th: g.th.filter(function(th){ return !omranHwHidden('stamps', th.k); }) }; })
    .filter(function(g){ return g.th.length > 0; });
}
/* بطاقة «اقتراحات» في الصفحة الرئيسيّة (هواوي) تتبع زرّها المخفيّ */
if(OMRAN_PAUSED_TOOLS.indexOf('btnQuickTemplates') >= 0){
  try{ var __hwSug = document.getElementById('hwCardSuggestions'); if(__hwSug){ __hwSug.hidden = true; __hwSug.style.setProperty('display', 'none', 'important'); } }
  catch(e){ __swallow(e, 'ui:paused-hw-card'); }
  /* v-hw-1316: البطاقة الفرديّة الأخيرة قبل المخفيّة تتوسّط بصنف لا بـ:has() (Chromium 105+، وWebView هواوي ≈ 99) */
  try{
    var __hwPrev = __hwSug && __hwSug.previousElementSibling;
    if(__hwPrev && __hwPrev.classList.contains('hwToolCard') && Array.prototype.indexOf.call(__hwPrev.parentNode.children, __hwPrev) % 2 === 0) __hwPrev.classList.add('hwOddLast');
  }catch(e){ __swallow(e, 'ui:hw-odd-last'); }
}
/* v-hw-1316 (رفض هواوي 1.3.15 بالقاعدة 1.14 «المعلومات واللقطات لا تطابق التطبيق»): داخل تطبيق هواوي لا يَعِد نصٌّ ظاهر ببناء
   تطبيقات وألعاب ومواقع — وصف المتجر ولقطاته أدوات ومحادثة. في «عن التطبيق»: السطر التعريفيّ، وبطاقة «بناء تطبيقات بالمحادثة»، والنبذة.
   :has() للحاضنات (Chromium 105+)، والنصوص نفسها احتياط لـWebView 99 في قاعدة مستقلّة (محدِّد غير مفهوم يُسقط قاعدته وحدها). */
if(omranHwPackage()){
  try{
    var __hwNb = document.createElement('style');
    __hwNb.id = 'hwNoBuilderCss';
    __hwNb.textContent = '[data-i18n="aboutTagline"],[data-i18n="aboutFeatChat"],[data-i18n="aboutMoreSummary"],[data-i18n="aboutText"]{display:none !important;}'
      + 'details:has(> [data-i18n="aboutText"]),div:has(> [data-i18n="aboutFeatChat"]){display:none !important;}';
    (document.head || document.documentElement).appendChild(__hwNb);
    var __hwNbBox = function(){
      try{
        document.querySelectorAll('[data-i18n="aboutFeatChat"]').forEach(function(e){ if(e.parentElement) e.parentElement.style.display = 'none'; });
        document.querySelectorAll('[data-i18n="aboutText"]').forEach(function(e){ var d = e.closest('details'); if(d) d.style.display = 'none'; });
      }catch(e){ __swallow(e, 'ui:hw-no-builder-box'); }
    };
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', __hwNbBox, { once: true }); else __hwNbBox();
  }catch(e){ __swallow(e, 'ui:hw-no-builder'); }
}
var APP_CAPABILITIES = [
  { id:'btnCV',       icon:'💼', key:'cvTitle', ar:'مولّد السيرة الذاتية', en:'CV Builder',
    kw:/(سيرة ذاتية|سيره ذاتيه|سي\s?في|resume|\bcv\b|خطاب تقديم|cover letter)/i },
  { id:'btnDocs',     icon:'📄', key:'docsTitle', ar:'مساعد المستندات', en:'Document Assistant',
    kw:/(?:حلل|حلّل|اقرأ|افهم|لخص|لخّص|راجع|افحص).{0,18}(?:مستند|عقد|فاتورة|تقرير|ملف|اتفاقية|pdf)|(?:مستند|عقد|فاتورة|اتفاقية)(?![\u0600-\u06FF])|(?:contract|invoice)\b/i }, // v-arabic-wordb: كان \b بعد الأسماء العربيّة فلا تطابق وحدها
  /* v-gov-hint: «المعاملات الحكومية» متقاعدة في الخادم (api/_lib/_retired.js ← 410 «retired») وزرّها مخفيّ لكلّ أحد (v473)،
     فلا تُقترح هنا — أزالها v386 ثمّ أعادتها مزامنة v468 سهوًا مع المستندات والسيرة. المحادثة نفسها تجيب عن المعاملات. */
  { id:'btnReligion', icon:'☪️', key:'religionMenuLabel', ar:'التفسير الديني', en:'Religious Insights', // v-cap-hint-i18n: key = اسم الأداة في الواجهة بالـ١٤ لغة (الملاحظة تحت الردّ)
    kw:/(ما\s?حكم|وش\s?حكم|شو\s?حكم|فتوى|حلال\s?أو?\s?حرام|تفسير\s?(آية|اية|سورة)|معنى\s?الحديث|fatwa|is it halal|is it haram)/i },
].filter(function(c){ return OMRAN_PAUSED_TOOLS.indexOf(c.id) < 0; });
// ميزة الشخصية الكرتونية الناطقة = من الدردشة (صورة + «سوِّ منها شخصية تتكلم»)
function startTalkingCharFlow(){
  try{
    var p = document.getElementById('prompt');
    if(p){
      var isEn = (typeof lang!=='undefined' && lang==='en');
      p.value = isEn ? 'Turn my photo into a talking cartoon character that says: '
                     : 'حوّل صورتي لشخصية كرتونية تتكلم وتقول: ';
      p.focus();
      try{ p.setSelectionRange(p.value.length, p.value.length); }catch(_){ __swallow(_, "ui:app-05-ui#2"); }
    }
    if(typeof settingsToast==='function') settingsToast((typeof lang!=='undefined'&&lang==='en')?'📎 Attach your photo, then send.':'📎 أرفق صورتك ثم أرسل.');
  }catch(e){ __swallow(e, "upload:app-05-ui#3"); }
}
function openFeatureById(id){
  if(id==='__talk'){ startTalkingCharFlow(); return; }
  try{ var b=document.getElementById(id); if(b) b.click(); }catch(e){ __swallow(e, "upload:app-05-ui#4"); }
}
// ملاحظة تلقائية: تفحص رسالة المستخدم السابقة وترجّع الميزة المناسبة (أو null)
function capabilityHintFor(userText){
  if(!userText) return null;
  var s = String(userText);
  for(var i=0;i<APP_CAPABILITIES.length;i++){
    if(APP_CAPABILITIES[i].kw.test(s)) return APP_CAPABILITIES[i];
  }
  return null;
}
// أيقونة القدرات ✨ تحت الرد → قائمة صغيرة بكل الميزات
function openCapabilitiesMenu(anchorBtn){
  closeMsgMoreMenu();
  var isEn = (typeof lang!=='undefined' && lang==='en');
  var menu = document.createElement('div');
  menu.className = 'msgMoreMenu';
  var list = APP_CAPABILITIES.map(function(c){ return { icon:c.icon, label:(isEn?c.en:c.ar), id:c.id }; });
  list.push({ icon:'🎬', label:(isEn?'Talking character':'شخصية تتكلم'), id:'__talk' });
  list.forEach(function(it){
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = it.icon + '  ' + it.label;
    b.onclick = function(e){ e.stopPropagation(); if(!(typeof window.omranToolInChat === 'function' && window.omranToolInChat(it.id))) openFeatureById(it.id); closeMsgMoreMenu(); }; /* v-tool-dock */
    menu.appendChild(b);
  });
  document.body.appendChild(menu);
  var rect = anchorBtn.getBoundingClientRect();
  var menuW = menu.offsetWidth || 190;
  var menuH = menu.offsetHeight || 220;
  var left = rect.left + window.scrollX;
  if(left + menuW > window.innerWidth - 8) left = window.innerWidth - menuW - 8;
  menu.style.left = Math.max(8, left) + 'px';
  var top = rect.top + window.scrollY - menuH - 6;
  if(top < window.scrollY + 8) top = rect.bottom + window.scrollY + 4;
  menu.style.top = top + 'px';
  __msgMoreMenuOpen = menu;
}

function openMsgMoreMenu(anchorBtn, text, actions){
  if(__msgMoreMenuAnchor === anchorBtn){ closeMsgMoreMenu(); return; }
  closeMsgMoreMenu();
  const menu = document.createElement('div');
  menu.className = 'msgMoreMenu msgReplyMoreMenu';
  menu.id = 'msgMoreMenu-' + (++__msgMoreMenuCounter);
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', t('msgToolbarLabel'));
  const items = (actions || []).concat([
    { label: t('convertToPdf') || 'تحويل إلى PDF', fn: () => exportReplyAsPdf(text) },
    { label: t('convertToWord') || 'تحويل إلى Word', fn: () => exportReplyAsWord(text) },
    { label: t('convertToImage') || 'تحويل إلى صورة', fn: () => exportReplyAsImage(text) },
    { label: t('downloadTxt') || 'تنزيل نص TXT', fn: () => exportReplyAsTxt(text) },
  ]);
  items.forEach((it, index) => {
    if(index === (actions || []).length && index){
      const divider = document.createElement('div');
      divider.className = 'msgMoreDivider';
      divider.setAttribute('role', 'separator');
      menu.appendChild(divider);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.title = it.label;
    b.setAttribute('aria-label', it.label);
    if(it.checkable){
      b.setAttribute('role', 'menuitemcheckbox');
      b.setAttribute('aria-checked', it.active && it.active() ? 'true' : 'false');
    }
    if(it.icon) b.innerHTML = it.icon;
    const label = document.createElement('span');
    label.textContent = it.label;
    b.appendChild(label);
    if(it.active && it.active()) b.classList.add('msgMoreActive');
    if(it.disabled && it.disabled()) b.disabled = true;
    b.onclick = (e) => { e.stopPropagation(); it.fn(b); closeMsgMoreMenu(); };
    menu.appendChild(b);
  });
  document.body.appendChild(menu);
  const rect = anchorBtn.getBoundingClientRect();
  const menuW = menu.offsetWidth || 170;
  const menuH = menu.offsetHeight || 180;
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuW - 8));
  menu.style.left = left + 'px';
  const above = rect.top - menuH - 6;
  const below = rect.bottom + 4;
  menu.style.top = Math.max(8, Math.min(above >= 8 ? above : below, window.innerHeight - menuH - 8)) + 'px';
  __msgMoreMenuOpen = menu;
  __msgMoreMenuAnchor = anchorBtn;
  anchorBtn.setAttribute('aria-controls', menu.id);
  anchorBtn.setAttribute('aria-expanded', 'true');
  document.addEventListener('keydown', __msgMoreMenuKeydown);
  window.addEventListener('resize', closeMsgMoreMenu);
  window.addEventListener('scroll', closeMsgMoreMenu);
  const first = menu.querySelector('button:not(:disabled)');
  if(first) first.focus();
}

/* v-code-viewer: عارض قراءة داخل تبويب «الكود» — ترقيم أسطر وتلوين خفيف.
   طبقة مستقلّة فوق خانة الكود، لا تلمس codeEl ولا cur.code إطلاقًا، فلا خطر
   على التحرير أو الحفظ. تُستعمل لفتح المرفقات النصّيّة والأكواد الملصوقة. */
function omranCodeEscape(s){
  return String(s || '').replace(/[&<>]/g, function(c){
    return c === '&' ? '&amp;' : (c === '<' ? '&lt;' : '&gt;');
  });
}
/* v-viewer-perf: التلوين يبني عنصر <i> لكلّ كلمة مفتاحيّة ونصّ ورقم — على
   لصقة ١٠٠ ك.ب. يعني عشرات آلاف العقد في DOM واحد، فيثقل التمرير والكتابة
   والتبديل بين التبويبات. فوق الحدّ نعرض نصًّا خامًّا (عقدة واحدة)؛ الترقيم
   يبقى دائمًا بلا حدّ. */
var OMRAN_HL_MAX = 120000; /* v-code-color: يشمل ملفّات كبيرة (٦٧ك.ب) في الشات والمحرّر */
function omranCodeHighlight(raw){
  var esc = omranCodeEscape(raw);
  if(esc.length > OMRAN_HL_MAX) return esc;
  var RE = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|(&lt;\/?[a-zA-Z][\w-]*)|\b(function|return|const|let|var|if|else|for|while|try|catch|finally|new|class|this|typeof|null|undefined|true|false|async|await|import|export|from|of|in|do|switch|case|default|break|continue|throw|delete|instanceof|void)\b|\b(\d+(?:\.\d+)?)\b/g;
  var C = function(col, txt){ return '<i style="color:' + col + ';font-style:normal">' + txt + '</i>'; };
  return esc.replace(RE, function(m, cmt, str, tag, kw, num){
    if(cmt) return C('#6a7d52', cmt);
    if(str) return C('#c9a26a', str);
    if(tag) return C('#e06c75', tag);
    if(kw)  return C('#7aa2f7', kw);
    if(num) return C('#c98b6b', num);
    return m;
  });
}
/* v-viewer-bar: أزرار العارض انتقلت إلى شريط #tabs مع بقيّة أزرار اللوحة،
   بأيقونات SVG بدل الإيموجي. تُبنى في دالّة مستقلّة حتى لا تُتخطّى حين تكون
   طبقة العارض موجودة سلفًا (الحارس if(!ov) كان يبتلع بناء الشريط كلّه). */
/* v-viewer-i18n: أزرار الشريط تتبع لغات التطبيق الأربع عشرة. نسأل t() أوّلًا
   فإن لم يكن المفتاح مسجّلًا في جدول الترجمة رجعنا إلى الجدول المحلّي أدناه،
   فلا يحتاج هذا الملفّ تعديلًا في ملفّ اللغات كي يعمل. */
var OMRAN_CODEBAR_I18N = {
  edit: {
    ar:'تحرير', en:'Edit', fr:'Modifier', hi:'संपादित करें', ur:'ترمیم',
    bn:'সম্পাদনা', ne:'सम्पादन', id:'Edit', fil:'I-edit', tr:'Düzenle',
    zh:'编辑', ru:'Редактировать', es:'Editar', ml:'എഡിറ്റ് ചെയ്യുക'
  },
  save: {
    ar:'حفظ', en:'Save', fr:'Enregistrer', hi:'सहेजें', ur:'محفوظ کریں',
    bn:'সংরক্ষণ', ne:'सुरक्षित गर्नुहोस्', id:'Simpan', fil:'I-save', tr:'Kaydet',
    zh:'保存', ru:'Сохранить', es:'Guardar', ml:'സേവ് ചെയ്യുക'
  },
  close: {
    ar:'إغلاق', en:'Close', fr:'Fermer', hi:'बंद करें', ur:'بند کریں',
    bn:'বন্ধ করুন', ne:'बन्द गर्नुहोस्', id:'Tutup', fil:'Isara', tr:'Kapat',
    zh:'关闭', ru:'Закрыть', es:'Cerrar', ml:'അടയ്ക്കുക'
  }
};
function omranCodeBarLabel(which){
  var key = 'codeBar' + which.charAt(0).toUpperCase() + which.slice(1);
  try{
    if(typeof t === 'function'){ var v = t(key); if(v && v !== key) return v; }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1150'); /* guard-ok */ }
  var tb = OMRAN_CODEBAR_I18N[which] || {};
  var L = (typeof lang !== 'undefined' && lang) ? String(lang).slice(0, 3) : 'ar';
  return tb[L] || tb[L.slice(0, 2)] || tb.en;
}
function omranCodeViewerIcon(name){
  var A = 'xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"'
    + ' fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"'
    + ' stroke-linejoin="round" aria-hidden="true"';
  if(name === 'edit') return '<svg ' + A + '><path d="M12 20h9"></path>'
    + '<path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>';
  if(name === 'save') return '<svg ' + A + '>'
    + '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"></path>'
    + '<polyline points="17 21 17 13 7 13 7 21"></polyline>'
    + '<polyline points="7 3 7 8 15 8"></polyline></svg>';
  return '<svg ' + A + '><line x1="18" y1="6" x2="6" y2="18"></line>'
    + '<line x1="6" y1="6" x2="18" y2="18"></line></svg>';
}
var omranTabsDotsRestore = null;
/* زرّ ⋮ يُضاف من شريحة أخرى، فنلتقطه بالشكل لا بالمعرّف: آخر زرّ في #tabs
   نصّه ثلاث نقاط أو وسمه يدلّ على قائمة. يُنقل إلى طرف الشريط ما دام العارض
   مفتوحًا، ويعود مكانه عند الإغلاق. */
/* زرّ ⋮ يُضاف من شريحة أخرى لا نملك معرّفها، وقد يُضاف بعد هذا الملفّ.
   نبحث عنه بثلاث طرق متدرّجة: الرمز نصًّا، ثمّ أيقونة ثلاث دوائر، ثمّ آخر
   عنصر قصير النصّ في #tabs ليس من عناصرنا. ثمّ نعيد المحاولة بعد التحميل. */
var OMRAN_TABS_SKIP = { waPanelTitle:1, waCopyBtn:1, waCollapseBtn:1, omranCodeViewerBar:1 };
function omranFindTabsMenu(tabs, skip){
  try{
    var DOT = /^(?:[\u22EE\u2807\u00B7\u2022\u2026]+|\.{2,})$/;
    var META = /menu|more|kebab|dots|option|overflow|\u0642\u0627\u0626\u0645\u0629|\u0627\u0644\u0645\u0632\u064A\u062F|\u062E\u064A\u0627\u0631/i;
    var kids = tabs.children, i, el;
    var owner = function(node){
      while(node && node.parentNode !== tabs) node = node.parentNode;
      if(!node || node === skip || OMRAN_TABS_SKIP[node.id]) return null;
      return node;
    };
    for(i = kids.length - 1; i >= 0; i--){
      el = kids[i];
      if(el === skip || OMRAN_TABS_SKIP[el.id]) continue;
      if(DOT.test((el.textContent || '').trim())) return el;
      var meta = (el.id || '') + ' ' + (el.getAttribute('class') || '') + ' '
        + (el.title || '') + ' ' + (el.getAttribute('aria-label') || '');
      if(META.test(meta)) return el;
    }
    var svgs = tabs.querySelectorAll('svg');
    for(i = svgs.length - 1; i >= 0; i--){
      if(svgs[i].querySelectorAll('circle').length >= 3){
        var o = owner(svgs[i]);
        if(o) return o;
      }
    }
    for(i = kids.length - 1; i >= 0; i--){
      el = kids[i];
      if(el === skip || OMRAN_TABS_SKIP[el.id]) continue;
      if((el.textContent || '').trim().length > 1) continue;
      if(el.tagName === 'BUTTON' || el.querySelector('button, svg')) return el;
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1207'); /* guard-ok */ }
  return null;
}
function omranPlaceTabsMenu(){
  try{
    var tabs = document.getElementById('tabs');
    var bar = document.getElementById('omranCodeViewerBar');
    if(!tabs || !bar || bar.parentNode !== tabs) return;
    var dots = omranFindTabsMenu(tabs, bar);
    if(dots && dots !== tabs.lastElementChild) tabs.appendChild(dots);
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1217'); /* guard-ok */ }
}
function omranCodeViewerEsc(ev){ if(ev.key === 'Escape') omranCloseCodeViewer(); }
/* v-viewer-title: «كود ملصوق · NN KB» كان يزاحم الشريط في #tabs. نخفي عنصر
   العنوان وزرّ نسخه ما دام العارض مفتوحًا — لا نكتفي بترك استدعاء
   omranPanelTitle، لأنّ المستدعي قد يضبط العنوان بنفسه بعد الفتح. */
function omranPanelTitleSuppress(hide){
  try{
    var el = document.getElementById('waPanelTitle');
    var cb = document.getElementById('waCopyBtn');
    if(el) el.style.visibility = hide ? 'hidden' : '';
    if(cb) cb.style.display = hide ? 'none' : (window.__omranPanelText ? 'flex' : 'none');
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1229'); /* guard-ok */ }
}
function omranCloseCodeViewer(){
  try{ var o = document.getElementById('omranCodeViewer'); if(o) o.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1232'); /* guard-ok */ }
  try{ document.removeEventListener('keydown', omranCodeViewerEsc); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1233'); /* guard-ok */ }
  omranPanelTitleSuppress(false);
  try{
    var b = document.getElementById('omranCodeViewerBar');
    if(b && b._resetEdit) b._resetEdit();
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1238'); /* guard-ok */ }
  try{ if(typeof renderCodeAndPreview === 'function') renderCodeAndPreview(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1239'); /* guard-ok */ }
}
/* v-viewer-bar: الشريط دائم في #tabs، لا يظهر مع العارض ويختفي بعده.
   حين يكون العارض مفتوحًا تعمل الأزرار عليه؛ وحين يكون مغلقًا تعمل على خانة
   الكود نفسها: تحرير يركّز الخانة، حفظ يثبّت ما فيها، إغلاق يطوي اللوحة. */
function omranBuildCodeViewerBar(){
  var bar = document.getElementById('omranCodeViewerBar');
  if(bar) return bar;
  var tabs = document.getElementById('tabs');
  var host = (typeof codeEl !== 'undefined' && codeEl) ? codeEl.parentNode : null;
  if(!tabs && !host) return null;
  bar = document.createElement('div');
  bar.id = 'omranCodeViewerBar';
  if(tabs){
    bar.style.cssText = 'display:flex;align-items:center;gap:6px;flex:none;'
      + 'margin-inline-start:auto;margin-inline-end:4px;';
    tabs.appendChild(bar);
  } else {
    bar.style.cssText = 'position:absolute;top:10px;inset-inline-end:12px;z-index:7;'
      + 'display:flex;align-items:center;gap:6px;direction:ltr;';
    host.appendChild(bar);
  }
  var IDLE_BD = 'rgba(255,255,255,.16)', IDLE_FG = 'var(--muted,#98a0b3)';
  var mkBtn = function(icon, tip){
    var b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = omranCodeViewerIcon(icon);
    b.title = tip;
    b.setAttribute('aria-label', tip);
    b.style.cssText = 'background:transparent;border:1px solid ' + IDLE_BD + ';'
      + 'border-radius:8px;color:' + IDLE_FG + ';cursor:pointer;padding:5px;'
      + 'display:flex;align-items:center;justify-content:center;line-height:0;'
      + 'transition:background .15s,color .15s,border-color .15s;';
    b.onmouseenter = function(){
      if(b._on) return;
      b.style.background = 'rgba(255,255,255,.07)';
      b.style.borderColor = 'rgba(255,255,255,.28)';
      b.style.color = 'var(--text,#eef0f6)';
    };
    b.onmouseleave = function(){
      if(b._on) return;
      b.style.background = 'transparent';
      b.style.borderColor = IDLE_BD;
      b.style.color = IDLE_FG;
    };
    return b;
  };
  var edt = mkBtn('edit', omranCodeBarLabel('edit'));
  var sav = mkBtn('save', omranCodeBarLabel('save'));
  var cls = mkBtn('close', omranCodeBarLabel('close'));
  bar.appendChild(edt); bar.appendChild(sav); bar.appendChild(cls);
  /* لو بُدّلت اللغة بلا إعادة تحميل، هذه تُحدّث التلميحات في مكانها. */
  bar._retitle = function(){
    try{
      var pairs = [[edt,'edit'],[sav,'save'],[cls,'close']];
      for(var i = 0; i < pairs.length; i++){
        var lbl = omranCodeBarLabel(pairs[i][1]);
        pairs[i][0].title = lbl;
        pairs[i][0].setAttribute('aria-label', lbl);
      }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1299'); /* guard-ok */ }
  };
  window.omranCodeBarRetitle = bar._retitle;
  if(tabs) omranPlaceTabsMenu();

  var setOn = function(b, on){
    b._on = on;
    b.style.background = on ? 'rgba(201,162,106,.12)' : 'transparent';
    b.style.borderColor = on ? 'var(--accent,#c9a26a)' : IDLE_BD;
    b.style.color = on ? 'var(--accent,#c9a26a)' : IDLE_FG;
  };
  /* v-code-save (تدقيق ١٨ أكتوبر: «تعديل» بلا علامة): أزرار التحرير والحفظ انتقلت إلى قائمة ⋮ المغلقة بعد النقر، فتمييز setOn
     عليها لا يُرى. العلامة الظاهرة إطار مضمّن على خانة الكود نفسها ما دام التحرير جاريًا — يزول بالحفظ أو الإغلاق. */
  var editRing = function(on){
    try{
      if(typeof codeEl === 'undefined' || !codeEl) return;
      codeEl.style.outline = on ? '2px solid var(--accent,#c9a26a)' : '';
      codeEl.style.outlineOffset = on ? '-2px' : '';
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1317'); /* guard-ok — علامة بصريّة فقط */ }
  };
  bar._resetEdit = function(){ setOn(edt, false); editRing(false); };

  /* v-panel-x (المالك ١٠ أكتوبر: «الإكس مسؤول في الصندوق فقط، إلّا إذا أريد أرجعه من عند المحادثة — الطرفين مشبوكين»):
     على الكمبيوتر يقفل ما يعرضه الصندوق لهذه المحادثة بالترتيب — عارض الكود، ثمّ الصورة، ثمّ معاينة تطبيقها —
     ولا يطوي اللوحة (لذلك زرّ الطيّ). يرجع المعروض من المحادثة (نقر الصورة، «استخدم هذا الإصدار»، كود جديد)
     أو من تبويب المعاينة.
     v-code-x-mobile (تدقيق ١٨ أكتوبر: ✕ لوحة الكود لا يغلقها في الجوّال): في تخطيط الدرج (mobile-ui أو ≤860) كانت النقرة الأولى
     تزيل العارض وحده فيبقى الدرج مفتوحًا، والتالية تنقر #waCollapseBtn المخفيّ (طيّه للحاسوب وحده، tokens.css). الآن يغلق
     العارض إن وُجد ثمّ الدرج نفسه. الحاسوب كما هو. */
  cls.onclick = function(){
    var drawer = document.documentElement.classList.contains('mobile-ui') || window.innerWidth <= 860;
    if(document.getElementById('omranCodeViewer')){
      omranCloseCodeViewer(); /* يزيل علامة التحرير أيضًا (_resetEdit) */
      if(!drawer) return;
    }
    bar._resetEdit();
    if(drawer){
      try{ if(typeof closeDrawers === 'function') closeDrawers(); }catch(e){ __swallow(e, 'ui:code-x-drawer'); }
      return;
    }
    omranPanelCloseShown();
  };

  edt.onclick = function(){
    var p = document.getElementById('omranCodePre');
    if(!p){
      /* لا عارض: التحرير يجري في خانة الكود نفسها. */
      try{ if(typeof switchWorkTab === 'function') switchWorkTab('code'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1346'); /* guard-ok */ }
      try{ codeEl.readOnly = false; codeEl.focus(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1347'); /* guard-ok */ }
      setOn(edt, true);
      editRing(true); // v-code-save
      return;
    }
    /* التلوين يضيف عناصر <i>؛ عند التحرير نرجع للنصّ الخام حتى لا تختلط
       الوسوم بالكتابة، ونعيد الترقيم بعد أن تهدأ الكتابة. */
    p.textContent = p.innerText;
    p.contentEditable = 'true';
    p.spellcheck = false;
    p.style.background = 'rgba(255,255,255,.03)';
    p.style.outline = '2px solid var(--accent,#c9a26a)'; p.style.outlineOffset = '-2px'; /* v-code-save: يزول مع العارض */
    p.focus();
    setOn(edt, true);
    var gutTimer = null;
    p.oninput = function(){
      if(gutTimer) clearTimeout(gutTimer);
      gutTimer = setTimeout(function(){
        gutTimer = null;
        try{
          var g = document.getElementById('omranCodeGutter');
          var n = p.innerText.split('\n').length, out = [];
          for(var i = 1; i <= n; i++) out.push(i);
          g.textContent = out.join('\n');
        }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1371'); /* guard-ok */ }
      }, 180);
    };
  };

  /* v-code-save (تدقيق ١٨ أكتوبر: «حفظ» بلا تأكيد): كان ينادي save() غير موجودة (الموجود محلّيّ داخل شرائح أخرى)،
     فنصّ العارض لا يُحفظ أبدًا. الآن saveState() — باب كلّ حفظ ومزامنة — ثمّ توست «تم الحفظ» بلغة المستخدم. */
  sav.onclick = function(){
    try{
      var p = document.getElementById('omranCodePre');
      var txt = p ? p.innerText : codeEl.value;
      codeEl.value = txt;
      var cur = (typeof getCurrent === 'function') ? getCurrent() : null;
      if(cur){ cur.code = txt; }
      if(typeof saveState === 'function') saveState();
      try{ if(typeof settingsToast === 'function') settingsToast(t('acctSaved')); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1386'); /* guard-ok — التأكيد ترف */ }
      setOn(sav, true);
      setTimeout(function(){ setOn(sav, false); }, 900);
      if(p){ omranCloseCodeViewer(); return; }
      setOn(edt, false);
      editRing(false);
      if(typeof renderCodeAndPreview === 'function') renderCodeAndPreview();
    }catch(e){ __swallow(e, 'ui:code-viewer-save'); }
  };

  document.addEventListener('keydown', omranCodeViewerEsc);
  return bar;
}
/* يفتح نصًّا في تبويب «الكود» كعرض قراءة مرقّم.
   الوسيط title لم يعد يُكتب في عنوان اللوحة — الشريط يغني عنه. */
window.omranOpenTextInCodePanel = function(text, title){
  try{
    if(typeof codeEl === 'undefined' || !codeEl || !codeEl.parentNode) return;
    var host = codeEl.parentNode;
    try{ if(getComputedStyle(host).position === 'static') host.style.position = 'relative'; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1405'); /* guard-ok */ }
    var ov = document.getElementById('omranCodeViewer');
    if(!ov){
      ov = document.createElement('div');
      ov.id = 'omranCodeViewer';
      ov.style.cssText = 'position:absolute;inset:0;z-index:5;display:flex;align-items:flex-start;'
        + 'background:var(--panel2,#0d0f14);overflow:auto;direction:ltr;';
      var gut = document.createElement('div');
      gut.id = 'omranCodeGutter';
      gut.style.cssText = 'flex:none;padding:12px 8px;text-align:right;color:#5a6070;'
        + 'font:12px/1.65 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;'
        + 'background:rgba(0,0,0,.25);user-select:none;border-inline-end:1px solid rgba(255,255,255,.07);white-space:pre;';
      var pre = document.createElement('pre');
      pre.id = 'omranCodePre';
      pre.style.cssText = 'flex:1;margin:0;padding:12px 14px;color:#d8dee9;'
        + 'font:12px/1.65 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre;'
        + 'outline:none;';
      ov.appendChild(gut); ov.appendChild(pre);
      host.appendChild(ov);
    }
    /* خارج الحارس عمدًا: الطبقة قد تكون قائمة والشريط غائبًا. */
    omranBuildCodeViewerBar();
    /* v-code-crlf (تدقيق ١٨ أكتوبر: أرقام الأسطر لا تطابق ملفّات CRLF): محدّد التعليق //[^\n]* يبتلع \r داخل <i>، ومحلّل HTML
       يحوّل الـ\r الوحيد سطرًا زائدًا بينما الهامش يعدّ بـ\n. نهايات الأسطر توحَّد قبل العدّ والتلوين. */
    var body = String(text || '').replace(/\r\n?/g, '\n');
    var lines = body.split('\n').length;
    var nums = [];
    for(var i = 1; i <= lines; i++) nums.push(i);
    ov.querySelector('#omranCodeGutter').textContent = nums.join('\n');
    ov.querySelector('#omranCodePre').innerHTML = omranCodeHighlight(body);
    ov.querySelector('#omranCodePre').contentEditable = 'false';
    try{ ov.dataset.pid = (typeof state !== 'undefined' && state.currentId) || ''; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1436'); /* guard-ok */ }
    ov.scrollTop = 0;
    if(typeof switchWorkTab === 'function') switchWorkTab('code');
    if(typeof window.waAutoExpand === 'function') window.waAutoExpand();
    if(window.innerWidth <= 860 && localStorage.getItem('previewEnabled') !== 'off'){
      try{ if(typeof closeDrawers === 'function') closeDrawers(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1441'); /* guard-ok */ }
      try{ workareaEl.classList.add('open'); backdropEl.classList.add('show'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1442'); /* guard-ok */ }
    }
  }catch(e){ __swallow(e, 'ui:code-viewer'); }
};
/* v-panel-x: معاينة تطبيق محادثةٍ أقفلها الإكس — {معرّف المحادثة: الكود المقفول}. كود جديد في المحادثة يرجعها تلقائيًّا. */
window.__omranPanelHidden = window.__omranPanelHidden || {};
function omranPanelCloseShown(){
  try{
    const cur = (typeof getCurrent === 'function') ? getCurrent() : null;
    if(previewFrame._imageView){
      previewFrame._imageView = false; previewFrame._imagePid = null; previewFrame._lastSrc = null;
      previewFrame.srcdoc = '';
    } else if(cur && cur.code){
      window.__omranPanelHidden[cur.id] = cur.code;
    }
    renderCodeAndPreview();
  }catch(e){ __swallow(e, 'ui:panel-x'); }
}
function omranPanelReopen(){
  try{
    const cur = (typeof getCurrent === 'function') ? getCurrent() : null;
    if(cur && window.__omranPanelHidden[cur.id] !== undefined){ delete window.__omranPanelHidden[cur.id]; renderCodeAndPreview(); }
  }catch(e){ __swallow(e, 'ui:panel-reopen'); }
}
window.omranPanelReopen = omranPanelReopen;
/* v-sec-sandbox: المعاينة صارت iframe معزولًا (sandbox بلا allow-same-origin)، فأصلها «null»
   وlocalStorage/sessionStorage يرميان فيه. تطبيقات المستخدم التي تحفظ حالتها كانت تنكسر، فنحقن
   طبقة تخزين بديلة في الذاكرة أوّلَ <head> (أو <html> أو بعد <!doctype>): تعمل أثناء الجلسة ولا
   تبقى بعد إعادة التحميل — وهي لا تفعل شيئًا إن كان التخزين الحقيقيّ متاحًا (معاينة غير معزولة). */
const OMRAN_PREVIEW_SHIM = '<script>(function(){var ok=true;try{window.localStorage.getItem("__p");}catch(e){ok=false;}if(ok)return;var mk=function(){var m={};return Object.create(Object.prototype,{getItem:{value:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null;}},setItem:{value:function(k,v){m[String(k)]=String(v);}},removeItem:{value:function(k){delete m[String(k)];}},clear:{value:function(){m={};}},key:{value:function(i){return Object.keys(m)[i]||null;}},length:{get:function(){return Object.keys(m).length;}}});};try{Object.defineProperty(window,"localStorage",{value:mk(),configurable:true});}catch(_){/*noop*/}try{Object.defineProperty(window,"sessionStorage",{value:mk(),configurable:true});}catch(_){/*noop*/}})();<\/script>';
function omranPreviewInject(code){
  const s = String(code == null ? '' : code);
  let m = s.match(/<head[^>]*>/i);
  if(m){ const i = m.index + m[0].length; return s.slice(0, i) + OMRAN_PREVIEW_SHIM + s.slice(i); }
  m = s.match(/<html[^>]*>/i);
  if(m){ const i = m.index + m[0].length; return s.slice(0, i) + OMRAN_PREVIEW_SHIM + s.slice(i); }
  m = s.match(/<!doctype[^>]*>/i);
  if(m){ const i = m.index + m[0].length; return s.slice(0, i) + OMRAN_PREVIEW_SHIM + s.slice(i); }
  return OMRAN_PREVIEW_SHIM + s;
}
function omranSetPreview(frame, code){ omranSandboxWrite(frame, omranPreviewInject(code)); }
/* v-sandbox-origin (تقييم الأمان ٦٫٥: «CSP يسمح بأيّ سكربت من أيّ موقع»): srcdoc يرث سياسة CSP الصفحة الأمّ، فكانت سياسة التطبيق
   مفتوحة (script-src https:) لأنّ معاينات المستخدم تحتاج أيّ CDN. الكود الذي يشغّل كود المستخدم (المعاينة، القوالب، «جرّبه لي»،
   التشغيل التجريبيّ، الإصلاح الذاتيّ، مختبر التعليم) صار يحمّل /sandbox.html — وثيقة بسياستها الخاصّة (vercel.json، ومعها
   ترويسة sandbox تعزلها ولو فُتحت وحدها) — ويرسل لها الكود برسالة فتكتبه مكانها. فصار للتطبيق قائمة مصادر سكربت محدّدة.
   الإطار يبقى بلا allow-same-origin (يُنزع إن وُجد)، والكود يُرسل لإطاره هو فقط (event.source)، وإعادة تحميل التطبيق داخل
   المعاينة (location.reload) تعيد طلبه فيُرسل من جديد. srcdoc يُعاد تعيينه لاحقًا (صورة، تفريغ) يغلب src كما كان. */
const OMRAN_SANDBOX_URL = '/sandbox.html';
const __omSbFrames = new Set();
function omranSandboxWrite(frame, html){
  if(!frame) return;
  try{
    if(!frame.hasAttribute('sandbox')) frame.setAttribute('sandbox', 'allow-scripts');
    else if(frame.sandbox && frame.sandbox.contains('allow-same-origin')) frame.sandbox.remove('allow-same-origin');
  }catch(e){ __swallow(e, 'ui:sandbox-attr'); }
  frame.__omSbHtml = String(html == null ? '' : html);
  __omSbFrames.add(frame);
  if(frame.hasAttribute('srcdoc')) frame.removeAttribute('srcdoc');
  frame.src = OMRAN_SANDBOX_URL; // نفس القيمة تعيد التحميل: وثيقة نظيفة لكلّ كود
}
window.omranSandboxWrite = omranSandboxWrite;
window.addEventListener('message', function(e){
  const d = e.data;
  if(!d || d.omSbReady !== 1 || !e.source) return;
  for(const f of __omSbFrames){
    if(f.contentWindow === e.source){
      if(f.hasAttribute('srcdoc') || typeof f.__omSbHtml !== 'string') return; // استُبدل بمحتوى آخر
      f.__omSbSeen = true;
      try{ e.source.postMessage({ omSbHtml: f.__omSbHtml }, '*'); }catch(err){ __swallow(err, 'ui:sandbox-post'); }
      return;
    }
    if(f.__omSbSeen && !f.isConnected) __omSbFrames.delete(f); // إطارات أُزيلت (التشغيل التجريبيّ، الإصلاح)
  }
});
window.omranSetPreview = omranSetPreview;

function renderCodeAndPreview(){
  const cur = getCurrent();
  const pyConsole = $('#pyConsole');
  /* v-panel-x (المالك: «إذا فاتح محادثة فيها صورة تكون في المعاينة، وإذا دخلت محادثة أخرى فيها كتابة تكون الصورة
     موجودة»): الصورة المفتوحة في المعاينة تخصّ محادثتها — علم _imageView كان عامًّا فتبقى في كلّ محادثة بلا كود. */
  if(previewFrame._imageView && previewFrame._imagePid !== ((cur && cur.id) || null)){
    previewFrame._imageView = false; previewFrame._imagePid = null; previewFrame._lastSrc = null;
    previewFrame.srcdoc = '';
  }
  /* v-code-viewer: عارض القراءة يخصّ مشروعًا بعينه — يُزال عند تبديل المشروع */
  try{
    const __ov = document.getElementById('omranCodeViewer');
    if(__ov && __ov.dataset.pid !== String((cur && cur.id) || '')){
      __ov.remove();
      const __bar = document.getElementById('omranCodeViewerBar');
      if(__bar && __bar._resetEdit) __bar._resetEdit();
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:1502'); /* guard-ok */ }
  if(!cur || !cur.code){
    if(previewFrame._imageView){
      pyConsole.style.display = 'none';
      previewFrame.style.display = 'block';
      emptyState.style.display = 'none';
      codeEl.value = '';
      return;
    }
    codeEl.value = '';
    previewFrame.style.display = 'none';
    pyConsole.style.display = 'none';
    emptyState.style.display = 'flex';
    const spinnerEl = $('#emptyStateSpinner');
    const titleEl = $('#emptyTitleEl');
    const descEl = $('#emptyDescEl');
    if(typeof genAbortController !== 'undefined' && genAbortController){
      spinnerEl.style.display = 'block';
      titleEl.textContent = t('generatingInProgressTitle');
      descEl.innerHTML = t('generatingInProgressDesc');
    } else {
      spinnerEl.style.display = 'none';
      titleEl.textContent = t('emptyTitle');
      descEl.innerHTML = t('emptyDesc');
    }
    return;
  }
  /* v-tap-fast: إسناد نص ضخم (مئات الكيلوبايت) لخانة الكود مع كل إعادة رسم
     كان يكلّف تخطيطًا كاملًا — نسنده فقط عند تغيّره فعلًا. */
  if(codeEl.value !== cur.code) codeEl.value = cur.code;
  const __hidden = window.__omranPanelHidden[cur.id];
  if(__hidden !== undefined && __hidden !== cur.code) delete window.__omranPanelHidden[cur.id];
  else if(__hidden !== undefined && !previewFrame._imageView){
    previewFrame.style.display = 'none'; pyConsole.style.display = 'none';
    previewFrame._lastSrc = null; previewFrame.srcdoc = ''; /* لا يبقى التطبيق يعمل مخفيًّا */
    emptyState.style.display = 'flex';
    $('#emptyStateSpinner').style.display = 'none';
    $('#emptyTitleEl').textContent = t('emptyTitle');
    $('#emptyDescEl').innerHTML = t('emptyDesc');
    return;
  }
  emptyState.style.display = 'none';
  /* v-panel-head: العنوان يتبع المعروض — اسم المشروع ونوع الكود */
  try{
    if(!previewFrame._imageView && typeof window.omranPanelTitle === 'function'){
      var __ct = (cur.codeType === 'python') ? 'PY' : 'HTML';
      window.omranPanelTitle((cur.title || '') + ' · ' + __ct, cur.code);
    }
  }catch(e){ __swallow(e, 'ui:panel-head#code'); }
  if(cur.codeType === 'python'){
    previewFrame.style.display = 'none';
    pyConsole.style.display = 'flex';
    if(pyConsole._lastCode !== cur.code){
      pyConsole._lastCode = cur.code;
      $('#pyOutput').textContent = '';
      $('#pyStatus').textContent = '';
      runPythonCode(cur.code);
    }
  } else {
    pyConsole.style.display = 'none';
    previewFrame.style.display = 'block';
    if(previewFrame._lastSrc !== cur.code){
      previewFrame._lastSrc = cur.code;
      previewFrame._imageView = false;
      omranSetPreview(previewFrame, cur.code);
    }
  }
}

let pyodideInstance = null;
let pyodideLoadingPromise = null;
async function getPyodideInstance(){
  if(pyodideInstance) return pyodideInstance;
  if(!pyodideLoadingPromise){
    $('#pyStatus').textContent = t('pythonLoadingRuntime');
    pyodideLoadingPromise = (async () => {
      if(!window.loadPyodide){
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
          s.onload = resolve;
          s.onerror = (e) => { try{ s.remove(); }catch(e2){ __swallow(e2, 'py:script-rm'); } reject(e); }; /* v-audit-uicore: وسم فاشل لا يبقى — المحاولة التالية تضيف جديدًا */
          document.head.appendChild(s);
        });
      }
      /* v-py-locale (تدقيق ١٨ أكتوبر: بايثون يقول «حدث خطأ» و«exit(1)» حين تكون لغة المتصفّح عربيّة): مُشغِّل بايثون
         (Emscripten _tzset_js) يأخذ اسم المنطقة الزمنيّة من toLocaleTimeString(undefined, {hour12:false, timeZoneName:'short'})
         بلغة المتصفّح — بالعربيّة «غرينتش+4» يُقصّ في ٧ بايتات وسط حرف فيفشل بايثون في فكّه وقت الإقلاع (init_fs_encoding).
         مُثبت بمسبار (ar وar-AE تفشل، en وfr تعمل)، وenv:{LANG:'C.UTF-8'} لا يصلحه. أثناء التحميل وحده يُجاب هذا النداء
         بعينه بالإنجليزيّة، ثمّ تعود الدالّة كما كانت (بقيّة التطبيق لا تتأثّر). */
      const __tlt = Date.prototype.toLocaleTimeString;
      Date.prototype.toLocaleTimeString = function(loc, opt){
        if(loc === undefined && opt && opt.timeZoneName === 'short') return __tlt.call(this, 'en-US', opt);
        return __tlt.call(this, loc, opt);
      };
      try{
        const inst = await window.loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' });
        pyodideInstance = inst;
        return inst;
      }finally{
        Date.prototype.toLocaleTimeString = __tlt;
      }
    })();
    /* v-audit-uicore: الوعد المرفوض كان يُخزَّن للأبد — انقطاع عابر واحد يكسر بايثون حتّى إعادة تحميل الصفحة.
       الفشل يصفّره فيعيد التشغيلُ التالي المحاولة. */
    pyodideLoadingPromise.catch(() => { pyodideLoadingPromise = null; });
  }
  /* v-audit-uicore: مهلة ٦٠ ث — CDN معلّق بلا خطأ كان يترك الزرّ معطّلًا و«جاري تحميل البيئة» للأبد. التحميل الجاري لا يُلغى
     ولا يُكرَّر: التشغيل التالي ينتظر الوعد نفسه (فلا يُلفّ toLocaleTimeString مرّتين). */
  let __pyTimer = null;
  try{
    return await Promise.race([pyodideLoadingPromise, new Promise((_, reject) => { __pyTimer = setTimeout(() => reject(new Error('pyodide-timeout')), 60000); })]);
  }finally{
    clearTimeout(__pyTimer);
  }
}

async function runPythonCode(code){
  const outputEl = $('#pyOutput');
  const statusEl = $('#pyStatus');
  const runBtn = $('#btnRunPython');
  runBtn.disabled = true;
  outputEl.textContent = '';
  let __pyStage = 'load';
  try{
    const py = await getPyodideInstance();
    __pyStage = 'run';
    statusEl.textContent = t('pythonRunning');
    py.setStdout({ batched: (s) => { outputEl.textContent += s + '\n'; outputEl.scrollTop = outputEl.scrollHeight; } });
    py.setStderr({ batched: (s) => { outputEl.textContent += s + '\n'; outputEl.scrollTop = outputEl.scrollHeight; } });
    await py.runPythonAsync(code);
    statusEl.textContent = t('pythonDone');
  }catch(err){
    /* v-py-locale: فشل تحميل البيئة نفسها نصّه إنجليزيّ تقنيّ («Program terminated with exit(1)») لا يخصّ كود المستخدم —
       يذهب للكونسول وحده ويرى المستخدم سطر الحالة بلغته. خطأ كود المستخدم (Traceback) يبقى ظاهرًا: هو ناتج البرنامج. */
    if(__pyStage === 'load'){
      console.warn('[python] runtime load failed:', (err && err.message) || err);
      /* v-audit-uicore: سطر يشرح بلغته أنّ البيئة لم تُحمَّل وأنّ «تشغيل» يعيد المحاولة (لا «خطأ» بلا سبب) */
      const __pyMsg = t('axUicorePyLoadFail');
      if(__pyMsg && __pyMsg !== 'axUicorePyLoadFail') outputEl.textContent = __pyMsg;
    }
    else outputEl.textContent += '\n⚠️ ' + (err.message || err);
    statusEl.textContent = t('pythonError');
  }finally{
    runBtn.disabled = false;
  }
}

function renderAll(keepScroll){
  renderHistory();
  renderMessages(keepScroll);
  renderCodeAndPreview();
}

$('#btnNew').onclick = () => {
  const id = 'p_' + Date.now();
  state.projects.push({id, title: t('defaultProjectTitle'), messages: [], code: ''});
  state.currentId = id;
  saveState();
  renderAll();
  // مشروع جديد فعليًا => امسح مرجع صورة مها الأخيرة
  if(typeof mahaClearImageRef === 'function') mahaClearImageRef();
  /* v-new-chat-drawer (تدقيق ١٨ أكتوبر): في الجوّال كان الدرج يبقى مفتوحًا فوق المحادثة الجديدة (والفارغة لا تضيف صفًّا
     فلا يتغيّر شيء). الشرط نفسه الذي يغلق به اختيار صفّ من القائمة (app-10) وإجراء مها new_chat. */
  if(window.innerWidth <= 860 && typeof closeDrawers === 'function') closeDrawers();
};

$('#btnDeleteAll').onclick = () => {
  if(!confirm(t('confirmDeleteAll'))) return;
  // v381: حذف كل المحادثات عبر chats_delete (tombstone) — ما يمسح السيرفر بالكامل.
  const __allIds = state.projects.map(p => p.id).filter(Boolean);
  try{ __allIds.forEach(id => { if(window.chatsMarkDeleted) chatsMarkDeleted(id); if(typeof window.omranClipForget === 'function') window.omranClipForget(id); }); }catch(err){ __swallow(err, "misc:app-05-ui#5"); }
  state.projects = [];
  const id = 'p_' + Date.now();
  state.projects.push({id, title: t('defaultProjectTitle'), messages: [], code: ''});
  state.currentId = id;
  if(typeof mahaClearImageRef === 'function') mahaClearImageRef();
  saveState();
  try{
    const tok = (typeof chatsAuthToken === 'function') ? chatsAuthToken() : '';
    if(tok && __allIds.length){
      fetch('/api/account?action=chats_delete', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tok, ids: __allIds }),
      }).catch(() => {});
    }
  }catch(err){ __swallow(err, "misc:app-05-ui#6"); }
  renderAll();
};

/* v243: 💜 رأيك يهمنا — نافذة تقييم فاخرة */
(function(){
  const css = document.createElement('style');
  css.textContent = `
#fbOverlay{position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;background:rgba(8,6,20,.62);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);padding:16px;}
#fbOverlay.open{display:flex;animation:fbFade .3s ease;}
@keyframes fbFade{from{opacity:0}to{opacity:1}}
#fbCard{position:relative;width:100%;max-width:420px;max-height:92vh;overflow-y:auto;border-radius:28px;padding:2px;background:conic-gradient(from var(--fbAng,0deg),#d4af37,#f1d98a,#b8902a,#f1d98a,#d4af37);animation:fbSpin 5s linear infinite,fbPop .45s cubic-bezier(.2,1.4,.4,1);}
@property --fbAng{syntax:'<angle>';initial-value:0deg;inherits:false;}
@keyframes fbSpin{to{--fbAng:360deg}}
@keyframes fbPop{from{transform:scale(.8);opacity:0}to{transform:scale(1);opacity:1}}
#fbInner{border-radius:26px;background:linear-gradient(160deg,rgba(24,23,20,.98),rgba(12,12,12,.98));padding:28px 24px 24px;text-align:center;position:relative;overflow:hidden;}
#fbInner::before{content:'';position:absolute;top:-70px;right:-70px;width:190px;height:190px;border-radius:50%;background:radial-gradient(circle,rgba(212,175,55,.28),transparent 70%);pointer-events:none;}
#fbInner::after{content:'';position:absolute;bottom:-80px;left:-60px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,rgba(241,217,138,.14),transparent 70%);pointer-events:none;}
#fbHeart{width:64px;height:64px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#d4af37,#f1d98a);box-shadow:0 0 32px rgba(212,175,55,.55);animation:fbBeat 1.6s ease-in-out infinite;}
@keyframes fbBeat{0%,100%{transform:scale(1)}12%{transform:scale(1.12)}24%{transform:scale(1)}36%{transform:scale(1.08)}48%{transform:scale(1)}}
#fbTitle{font-size:21px;font-weight:700;background:linear-gradient(90deg,#fff,#f1d98a);-webkit-background-clip:text;background-clip:text;color:transparent;margin-bottom:4px;}
#fbSub{font-size:13px;color:var(--muted,#9aa);margin-bottom:18px;}
#fbStars{display:flex;justify-content:center;gap:8px;margin-bottom:18px;direction:ltr;}
.fbStar{width:42px;height:42px;cursor:pointer;transition:transform .18s;fill:none;stroke:#6b5f3a;stroke-width:1.6;}
.fbStar:hover{transform:scale(1.22) rotate(-8deg);}
.fbStar.on{fill:url(#fbGold);stroke:#f5b942;filter:drop-shadow(0 0 8px rgba(245,185,66,.65));animation:fbStarPop .35s cubic-bezier(.2,1.6,.4,1);}
@keyframes fbStarPop{50%{transform:scale(1.35)}}
#fbChips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:16px;}
.fbChip{padding:7px 14px;border-radius:999px;font-size:12.5px;cursor:pointer;color:#e6dfc9;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);transition:all .2s;user-select:none;}
.fbChip.on{background:linear-gradient(135deg,#d4af37,#f1d98a);border-color:transparent;color:#141414;box-shadow:0 4px 14px rgba(212,175,55,.45);transform:translateY(-1px);}
#fbNote{width:100%;min-height:72px;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#eee;font-size:13.5px;padding:12px;resize:none;outline:none;margin-bottom:16px;font-family:inherit;}
#fbNote:focus{border-color:#d4af37;box-shadow:0 0 0 3px rgba(212,175,55,.22);}
#fbSendBtn{width:100%;padding:13px;border:none;border-radius:14px;font-size:15px;font-weight:700;color:#141414;cursor:pointer;background:linear-gradient(135deg,#d4af37,#f1d98a);position:relative;overflow:hidden;transition:transform .15s,box-shadow .2s;}
#fbSendBtn:hover{box-shadow:0 8px 24px rgba(212,175,55,.5);}
#fbSendBtn::after{content:'';position:absolute;top:0;left:-80%;width:50%;height:100%;background:linear-gradient(105deg,transparent,rgba(255,255,255,.35),transparent);animation:fbShine 2.8s ease-in-out infinite;}
@keyframes fbShine{0%,60%{left:-80%}100%{left:130%}}
#fbClose{position:absolute;top:14px;inset-inline-end:14px;width:32px;height:32px;border-radius:50%;border:none;background:rgba(255,255,255,.08);color:#bbb;font-size:16px;cursor:pointer;z-index:2;}
#fbClose:hover{background:rgba(255,255,255,.16);color:#fff;}
#fbThanksView{display:none;padding:22px 0 10px;}
#fbCheck{width:84px;height:84px;margin:0 auto 16px;}
#fbCheck circle{stroke:#d4af37;stroke-width:2.4;fill:none;stroke-dasharray:245;stroke-dashoffset:245;animation:fbDraw .7s ease forwards;}
#fbCheck path{stroke:#f1d98a;stroke-width:3;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:60;stroke-dashoffset:60;animation:fbDraw .5s .5s ease forwards;}
@keyframes fbDraw{to{stroke-dashoffset:0}}
.fbConf{position:absolute;top:38%;left:50%;width:9px;height:9px;border-radius:2px;opacity:0;pointer-events:none;animation:fbConf 1.3s ease-out forwards;}
@keyframes fbConf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--cx),var(--cy)) rotate(540deg)}}
#fbOwnerBtn,#inboxOwnerBtn{margin-top:14px;background:none;border:none;color:var(--muted,#99a);font-size:12px;cursor:pointer;text-decoration:underline;position:relative;z-index:2;}
#fbList{display:none;text-align:start;max-height:52vh;overflow-y:auto;position:relative;z-index:2;}
.fbItem{padding:12px 4px;border-bottom:1px solid rgba(255,255,255,.08);font-size:13px;color:#ddd;}
.fbItem .fbStarsSm{color:#f5b942;font-size:13px;letter-spacing:2px;direction:ltr;display:inline-block;}
.fbItem .fbMeta{font-size:11px;color:var(--muted,#889);margin-top:3px;}
@media(max-width:520px){#fbCard{max-width:96vw;}#fbStars .fbStar{width:38px;height:38px;}}
`;
  document.head.appendChild(css);

  const wrap = document.createElement('div');
  wrap.id = 'fbOverlay';
  wrap.innerHTML = `
  <div id="fbCard"><div id="fbInner">
    <button id="fbClose" type="button">✕</button>
    <svg width="0" height="0" style="position:absolute;"><defs><linearGradient id="fbGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe08a"/><stop offset="100%" stop-color="#f5a623"/></linearGradient></defs></svg>
    <div id="fbFormView">
      <div id="fbHeart"><svg width="30" height="30" viewBox="0 0 24 24" fill="#fff" stroke="none"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></div>
      <div id="fbTitle"></div>
      <div id="fbSub"></div>
      <div id="fbStars"></div>
      <div id="fbChips"></div>
      <textarea id="fbNote"></textarea>
      <button id="fbSendBtn" type="button"></button>
      <button id="fbOwnerBtn" type="button" style="display:none;"></button>
      <button id="inboxOwnerBtn" type="button" style="display:none;"></button>
    </div>
    <div id="fbThanksView">
      <svg id="fbCheck" viewBox="0 0 90 90"><circle cx="45" cy="45" r="39"/><path d="M28 46 l12 12 l22 -24"/></svg>
      <div id="fbThanksT" style="font-size:19px;font-weight:700;color:#fff;margin-bottom:6px;"></div>
      <div id="fbThanksS" style="font-size:13px;color:var(--muted,#9aa);"></div>
    </div>
    <div id="fbList"></div>
  </div></div>`;
  document.body.appendChild(wrap);

  let fbRating = 0;
  const fbChipKeys = ['fbChipEasy','fbChipDesign','fbChipAI','fbChipSlow','fbChipBug'];
  const starSvg = '<svg class="fbStar" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';

  function fbIsOwner(){
    try{ return String((typeof authGet==='function'&&authGet('aiapp_username'))||'').trim().toLowerCase()==='omran'; }catch(_){ return false; }
  }

  function fbBuild(){
    document.getElementById('fbTitle').textContent = t('fbTitle');
    document.getElementById('fbSub').textContent = t('fbSubtitle');
    document.getElementById('fbNote').placeholder = t('fbNotePh');
    document.getElementById('fbSendBtn').textContent = t('fbSend');
    const stars = document.getElementById('fbStars');
    stars.innerHTML = starSvg.repeat(5);
    [...stars.children].forEach((s,i)=>{
      s.onclick = ()=>{ fbRating = i+1; [...stars.children].forEach((x,j)=>x.classList.toggle('on', j<fbRating)); };
    });
    const chips = document.getElementById('fbChips');
    chips.innerHTML = '';
    fbChipKeys.forEach(k=>{
      const c = document.createElement('span');
      c.className = 'fbChip'; c.dataset.k = k; c.textContent = t(k);
      c.onclick = ()=>c.classList.toggle('on');
      chips.appendChild(c);
    });
    const ob = document.getElementById('fbOwnerBtn');
    if(fbIsOwner()){ ob.style.display='inline-block'; ob.textContent = t('fbOwnerList'); }
    const ib = document.getElementById('inboxOwnerBtn'); /* v-owner-inbox */
    if(ib && fbIsOwner()){ ib.style.display='inline-block'; ib.textContent = t('inboxOwnerBtn'); }
  }

  window.openFeedback = function(){
    fbRating = 0;
    fbBuild();
    document.getElementById('fbFormView').style.display='block';
    document.getElementById('fbThanksView').style.display='none';
    document.getElementById('fbList').style.display='none';
    document.getElementById('fbNote').value='';
    wrap.classList.add('open');
  };
  document.getElementById('fbClose').onclick = ()=>wrap.classList.remove('open');
  wrap.onclick = (e)=>{ if(e.target===wrap) wrap.classList.remove('open'); };

  document.getElementById('fbSendBtn').onclick = async ()=>{
    if(!fbRating){ document.getElementById('fbStars').style.animation='fbStarPop .35s'; setTimeout(()=>document.getElementById('fbStars').style.animation='',400); return; }
    const chips = [...document.querySelectorAll('#fbChips .fbChip.on')].map(c=>c.dataset.k);
    const note = document.getElementById('fbNote').value.trim();
    let user='guest'; try{ user = (typeof authGet==='function'&&authGet('aiapp_username'))||'guest'; }catch(_){ __swallow(_, "misc:app-05-ui#7"); }
    // v-sec-feedback: الخادم لا يصدّق `user` من الجسم بعد اليوم — يأخذ الاسم من رمز الجلسة الموقَّع، فنرسله معه
    // (وإلّا صار تقييم من لم يختر «تذكّرني» باسم guest).
    let token=''; try{ token = (typeof authGet==='function'&&authGet('aiapp_auth_token'))||''; }catch(_){ __swallow(_, "misc:app-05-ui#7t"); }
    try{
      fetch('/api/system?action=feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rating:fbRating,chips,note,user,token,lang:(typeof lang!=='undefined'?lang:'')})});
    }catch(_){ __swallow(_, "misc:app-05-ui#8"); }
    localStorage.setItem('fbDone','1');
    document.getElementById('fbFormView').style.display='none';
    const tv = document.getElementById('fbThanksView');
    tv.style.display='block';
    document.getElementById('fbThanksT').textContent = t('fbThanks');
    document.getElementById('fbThanksS').textContent = t('fbThanksSub');
    const colors=['#6b7280','#ec4899','#f5b942','#22c55e','#06b6d4'];
    for(let i=0;i<26;i++){
      const p=document.createElement('span'); p.className='fbConf';
      p.style.background=colors[i%colors.length];
      p.style.setProperty('--cx',(Math.random()*320-160)+'px');
      p.style.setProperty('--cy',(Math.random()*300-200)+'px');
      p.style.animationDelay=(Math.random()*.25)+'s';
      document.getElementById('fbInner').appendChild(p);
      setTimeout(()=>p.remove(),1800);
    }
    setTimeout(()=>wrap.classList.remove('open'),2600);
  };

  /* v-sec-feedback: تدقيق ١٠ أكتوبر — «آراء المستخدمين» كانت تلصق اسم المرسل والشرائح ومزوّد البلاغ في HTML
     بلا تهريب (الملاحظة والمحتوى وحدهما يُهرَّب منهما «<»)، والخادم يقبلها من أيّ زائر بلا دخول — فجرى سكربت
     في متصفّح المالك (fb=1 ch=1 في المسبار). كلّ حقل يُهرَّب الآن (& < > " ')، والتقييم يُحصر في ٠–٥ (قيمة
     مخزّنة غريبة كانت ترمي في repeat فتطفئ اللوحة كلّها). الشكل والترتيب كما كانا. */
  function fbEsc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  /* v-fb-owner-i18n (تدقيق ١٨ أكتوبر، لقطتا ٠٢٨ و٠٤٧): عنوان البلاغات من القاموس (كان عربيًّا في كلّ لغة)، والاسم والمزوّد
     في <bdi> والوقت في <bdi dir="ltr"> — «8989][po · 2026-10-18 08:15» كان يظهر «po · 2026-10-18 08:15][8989». */
  function fbOwnerListHtml(items, reports){
    let html = items.map(it=>{
      const n = Math.max(0, Math.min(5, parseInt(it.rating,10)||0));
      const stars='★'.repeat(n)+'☆'.repeat(5-n);
      const chips=(Array.isArray(it.chips)?it.chips:[]).map(k=>fbEsc(t(k))).join(' · ');
      return '<div class="fbItem"><span class="fbStarsSm">'+stars+'</span>'+(chips?' — '+chips:'')+(it.note?'<div style="margin-top:4px;">'+fbEsc(it.note)+'</div>':'')+'<div class="fbMeta"><bdi>'+fbEsc(it.user||'guest')+'</bdi> · <bdi dir="ltr">'+fbEsc(String(it.ts||'').slice(0,16).replace('T',' '))+'</bdi></div></div>';
    }).join('');
    if(reports.length){
      html += '<div style="margin:14px 0 6px;font-weight:700;color:#ff5c6c;">'+fbEsc(t('fbReportsTitle'))+' ('+reports.length+')</div>';
      html += reports.map(rp=>'<div class="fbItem" style="border-color:rgba(255,92,108,.35);"><div style="white-space:pre-wrap;word-break:break-word;">'+fbEsc(String(rp.content||'').slice(0,300))+'</div><div class="fbMeta"><bdi>'+fbEsc(rp.user||'guest')+'</bdi>'+(rp.provider?' · <bdi>'+fbEsc(rp.provider)+'</bdi>':'')+' · <bdi dir="ltr">'+fbEsc(String(rp.ts||'').slice(0,16).replace('T',' '))+'</bdi></div></div>').join('');
    }
    return html;
  }

  document.getElementById('fbOwnerBtn').onclick = async ()=>{
    const list = document.getElementById('fbList');
    document.getElementById('fbFormView').style.display='none';
    list.style.display='block';
    list.innerHTML = '<div style="text-align:center;color:#889;padding:20px;">…</div>';
    try{
      const r = await fetch('/api/system?action=feedback&token=' + (typeof ownerToken === 'function' ? ownerToken() : '') + '',{cache:'no-store'});
      const d = await r.json();
      const items = (d&&d.feedback)||[];
      const reports = (d&&d.reports)||[];
      if(!items.length && !reports.length){ list.innerHTML = '<div style="text-align:center;color:#889;padding:20px;">'+t('fbEmpty')+'</div>'; return; }
      list.innerHTML = fbOwnerListHtml(items, reports);
    }catch(e){ list.innerHTML = '<div style="text-align:center;color:#e66;padding:20px;">⚠️</div>'; }
  };

  /* v-owner-inbox (المالك ٢٠ أكتوبر «نعم ابدا»): صندوق المالك — بلاغات كلام المستخدمين من الخادم (شتيمة · تذمّر من التطبيق · فشل ردّ أمامه)،
     الأحدث أوّلًا، كلّ حقل مهرَّب كآراء المستخدمين. */
  const INBOX_KIND = { insult: ['inboxKindInsult', '#ff5c6c', '🤬'], complaint: ['inboxKindComplaint', '#f5a623', '😠'], error: ['inboxKindError', '#8ab4ff', '⚠️'] };
  function inboxListHtml(items){
    return items.map(it=>{
      const k = INBOX_KIND[it.kind] || INBOX_KIND.error;
      let when = ''; try{ when = it.at ? new Date(it.at).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', hour12: false }) : ''; }catch(e){ __swallow(e, "ui:app-05-ui#inbox-time"); }
      return '<div class="fbItem" style="border-color:'+k[1]+'55;"><span style="color:'+k[1]+';font-weight:700;">'+k[2]+' '+fbEsc(t(k[0]))+'</span>'
        + '<div style="margin-top:4px;white-space:pre-wrap;word-break:break-word;">'+fbEsc(it.text||'')+'</div>'
        + (it.detail ? '<div style="margin-top:2px;color:#aab;font-size:12px;word-break:break-word;">'+fbEsc(it.detail)+'</div>' : '')
        + '<div class="fbMeta">'+fbEsc(it.user||'guest')+' · '+fbEsc(it.prov||'')+(it.via==='agent'?' · '+fbEsc(t('agentLabel')||'agent'):'')+' · '+fbEsc(when)+'</div></div>';
    }).join('');
  }
  const inboxBtn = document.getElementById('inboxOwnerBtn');
  if(inboxBtn) inboxBtn.onclick = async ()=>{
    const list = document.getElementById('fbList');
    document.getElementById('fbFormView').style.display='none';
    list.style.display='block';
    list.innerHTML = '<div style="text-align:center;color:#889;padding:20px;">…</div>';
    try{
      const r = await fetch('/api/system?action=owner-inbox&token=' + (typeof ownerToken === 'function' ? ownerToken() : ''),{cache:'no-store'});
      const d = await r.json();
      const items = (d&&d.items)||[];
      list.innerHTML = items.length ? inboxListHtml(items) : '<div style="text-align:center;color:#889;padding:20px;">'+fbEsc(t('inboxEmpty'))+'</div>';
    }catch(e){ __swallow(e, "ui:app-05-ui#inbox"); list.innerHTML = '<div style="text-align:center;color:#e66;padding:20px;">⚠️</div>'; }
  };

  const fbBtn = document.getElementById('btnFeedback');
  if(fbBtn) fbBtn.onclick = (e)=>{ e.stopPropagation(); try{document.getElementById('plusToolsPopup').classList.remove('open');}catch(_){ __swallow(_, "ui:app-05-ui#9"); } window.openFeedback(); };

  // عرض ذكي مرة واحدة بعد 10 رسائل ناجحة
  window.__fbCountMsg = function(){
    try{
      if(localStorage.getItem('fbDone') || localStorage.getItem('fbAsked')) return;
      const n = (parseInt(localStorage.getItem('fbMsgCount')||'0',10)||0)+1;
      localStorage.setItem('fbMsgCount', String(n));
      /* v-fb-no-stack (تدقيق ١٨ أكتوبر): كان يفتح فوق لوحة الباقات أو أيّ نافذة مفتوحة، وfbAsked يُكتب قبل العرض فلا فرصة
         ثانية. إن كانت نافذة ظاهرة وقت الفتح لا يفتح ولا يكتب fbAsked — يُعاد مع الرسالة التالية؛ ويُكتب عند الفتح فقط. */
      if(n>=10){
        setTimeout(()=>{
          try{
            if(localStorage.getItem('fbDone') || localStorage.getItem('fbAsked')) return;
            if(document.querySelector('dialog[open], .oShOv')) return;
            localStorage.setItem('fbAsked','1');
            window.openFeedback();
          }catch(_){ __swallow(_, 'ui:fb-ask'); }
        },1500);
      }
    }catch(_){ __swallow(_, "save:app-05-ui#10"); }
  };
})();

/* v315: 📄 تحويل آخر رد إلى PDF — من قائمة ⋮ في مربع الكتابة */
(function(){
  const b = document.getElementById('btnChatToPdf');
  if(!b) return;
  b.onclick = (e) => {
    e.stopPropagation();
    try{ document.getElementById('plusToolsPopup').classList.remove('open'); }catch(_){ __swallow(_, "ui:app-05-ui#11"); }
    const cur = state.projects.find(p => p.id === state.currentId);
    let src = null;
    if(cur && cur.messages){
      for(let i = cur.messages.length - 1; i >= 0; i--){
        const m = cur.messages[i];
        if(m.role !== 'user' && m.content && !m._loading && String(m.content).trim().length > 20){ src = String(m.content); break; }
      }
    }
    if(!src){ alert(t('chatToPdfEmpty') || 'لا يوجد رد لتحويله بعد.'); return; }
    exportTextAsPdf(src);
  };
})();

/* v225: 🗑️ حذف المحادثة الحالية فقط — من قائمة ⋮ في مربع الكتابة */
(function(){
  const b = document.getElementById('btnDeleteChat');
  if(!b) return;
  b.onclick = (e) => {
    e.stopPropagation();
    if(!confirm(t('confirmDeleteChat'))) return;
    const __delId = state.currentId;
    try{ if(window.chatsMarkDeleted) chatsMarkDeleted(__delId); }catch(err){ __swallow(err, "misc:app-05-ui#12"); }
    if(typeof window.omranClipForget === 'function') window.omranClipForget(__delId); // v-music-upload
    state.projects = state.projects.filter(p => p.id !== __delId);
    if(!state.projects.length){
      state.projects.push({id: 'p_' + Date.now(), title: t('defaultProjectTitle'), messages: [], code: ''});
    }
    state.currentId = state.projects[state.projects.length - 1].id;
    if(typeof mahaClearImageRef === 'function') mahaClearImageRef();
    saveState();
    // v381: حذف من السيرفر بـ tombstone — لا يرجع أبدًا من أي جهاز.
    try{
      const tok = (typeof chatsAuthToken === 'function') ? chatsAuthToken() : '';
      if(tok){
        fetch('/api/account?action=chats_delete', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: tok, ids: [__delId] }),
        }).catch(() => {});
      }
    }catch(err){ __swallow(err, "misc:app-05-ui#13"); }
    renderAll();
    setTimeout(() => { const p = document.getElementById('plusToolsPopup'); if(p) p.classList.remove('show'); }, 150);
  };
})();

/* ---------- v214: قائمة المشاريع المطوية (مشروع جديد / بحث عن مشروع / حذف الكل) ---------- */
(function(){
  const toggle = document.getElementById('btnProjMenuToggle');
  const panel = document.getElementById('projMenuPanel');
  const chev = document.getElementById('projMenuChevron');
  const searchBtn = document.getElementById('btnProjSearch');
  const searchInput = document.getElementById('projSearchInput');
  if(!toggle || !panel) return;
  toggle.onclick = (e) => {
    e.stopPropagation();
    const open = panel.style.display !== 'flex';
    panel.style.display = open ? 'flex' : 'none';
    if(chev) chev.style.transform = open ? 'rotate(180deg)' : '';
    if(!open && searchInput){ searchInput.style.display = 'none'; searchInput.value = ''; filterProjects(''); }
  };
  /* v-chat-search: البحث داخل محتوى المحادثات كلها لا العناوين فقط —
     «الكود اللي طلبته قبل أسبوعين» يطلع بكلمة واحدة. يفتش العنوان ونصوص
     الرسائل (المستخدم والمساعد) والكود المولّد، محليًا وبلا أي نداء شبكة. */
  function filterProjects(q){
    const norm = String(q || '').trim().toLowerCase();
    let matchIds = null;
    if(norm){
      try{
        const projs = (typeof state !== 'undefined' && Array.isArray(state.projects)) ? state.projects : [];
        matchIds = new Set();
        projs.forEach(p => {
          let hay = String(p.title || '');
          if(Array.isArray(p.messages)){
            for(const m of p.messages){
              if(typeof m.content === 'string') hay += '\n' + m.content;
              else if(m && m.content && Array.isArray(m.content)){
                for(const c of m.content){ if(c && typeof c.text === 'string') hay += '\n' + c.text; }
              }
            }
          }
          if(typeof p.code === 'string') hay += '\n' + p.code;
          if(hay.toLowerCase().includes(norm)) matchIds.add(String(p.id));
        });
      }catch(e){ matchIds = null; __swallow(e, 'search:projects-content'); }
    }
    document.querySelectorAll('#history .hist-item').forEach(item => {
      if(!norm){ item.style.display = ''; return; }
      if(matchIds && item.dataset.pid){ item.style.display = matchIds.has(item.dataset.pid) ? '' : 'none'; return; }
      const title = (item.querySelector('.hist-title') || {}).textContent || '';
      item.style.display = title.toLowerCase().includes(norm) ? '' : 'none';
    });
    /* v-hist-search-empty (تدقيق ١٨ أكتوبر): بحث بلا نتائج كان يعرض قائمة فارغة بلا كلمة — سطر واحد قبل القائمة.
       ما دامت علامة «الأقدم» موجودة فالمحادثات الأقدم لم تُرسم بعد: تُكشف وحدها ثمّ يُعاد الفلتر (__histReFilter). */
    try{
      const histEl = document.getElementById('history');
      let empty = document.getElementById('histSearchEmpty');
      const anyShown = [...document.querySelectorAll('#history .hist-item')].some(it => it.style.display !== 'none');
      const pending = !!document.querySelector('#history .hist-more-sentinel');
      const showEmpty = !!norm && !anyShown && !pending;
      if(showEmpty && !empty && histEl && histEl.parentNode){
        empty = document.createElement('div');
        empty.id = 'histSearchEmpty';
        empty.style.cssText = 'order:4; padding:14px 16px; font-size:13px; color:var(--muted, #9aa); text-align:center;';
        histEl.parentNode.insertBefore(empty, histEl);
      }
      if(empty){
        empty.textContent = t('projSearchEmpty');
        empty.style.display = showEmpty ? 'block' : 'none';
      }
    }catch(e){ __swallow(e, 'search:empty-state'); }
  }
  /* v-hist-search-empty: renderHistory يعيد بناء الصفوف ظاهرة (نبضة المزامنة، كشف الأقدم) — ينادي هذا في آخره فيبقى الفلتر */
  window.__histReFilter = function(){ filterProjects(searchInput ? searchInput.value : ''); };
  if(searchBtn && searchInput){
    searchBtn.onclick = (e) => {
      e.stopPropagation();
      const show = searchInput.style.display === 'none' || !searchInput.style.display;
      searchInput.style.display = show ? 'block' : 'none';
      if(show){ searchInput.focus(); } else { searchInput.value = ''; filterProjects(''); }
    };
    searchInput.addEventListener('input', () => filterProjects(searchInput.value));
  }
  // الأسماء تتغير مع اللغة (بدون رموز)
  window.__refreshProjMenuLabels = function(){
    try{
      const clean = s => String(s || '').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '').replace(/^[+➕🗑️\s]+/u, '').trim();
      const bNew = document.getElementById('btnNew');
      const bDel = document.getElementById('btnDeleteAll');
      if(bNew) bNew.textContent = clean(t('newProject')) || 'مشروع جديد';
      if(bDel) bDel.textContent = clean(t('deleteAllProjects')) || 'حذف الكل';
      if(searchBtn) searchBtn.textContent = t('projSearchLabel') || 'بحث عن مشروع';
      if(searchInput) searchInput.placeholder = t('projSearchLabel') || 'بحث عن مشروع';
      const em = document.getElementById('histSearchEmpty'); /* v-hist-search-empty: بلغة الواجهة الجديدة */
      if(em) em.textContent = t('projSearchEmpty');
    }catch(_){ __swallow(_, "misc:app-05-ui#14"); }
  };
  window.__refreshProjMenuLabels();
})();

/* ---------- 🧩 Templates gallery ---------- */
(function(){
  const modal = $('#templatesModal');
  const grid = $('#templatesGrid');
  const previewWrap = $('#templatePreviewWrap');
  const previewFrame = $('#templatePreviewFrame');
  let pendingTpl = null;
  /* v-i18n-14: القوالب كانت سبع لغات والباقي إنجليزيّ — templates-data.js صار بالأربع عشرة */
  function currentLang(){ const L = (typeof lang !== 'undefined') ? lang : 'ar'; return ['ar','en','fr','es','tr','ru','zh','hi','ur','bn','ne','ml','id','fil'].includes(L) ? L : 'en'; }
  function renderTemplates(){
    if(typeof TEMPLATES === 'undefined') return;
    const L = currentLang();
    grid.innerHTML = '';
    TEMPLATES.forEach(tpl => {
      const card = document.createElement('div');
      card.style.cssText = 'background:#161622; border:1px solid #262b36; border-radius:14px; padding:20px; text-align:center; cursor:pointer; transition:.15s;';
      card.onmouseenter = () => card.style.borderColor = 'var(--accent)';
      card.onmouseleave = () => card.style.borderColor = '#262b36';
      card.innerHTML = `
        <div style="font-size:36px; margin-bottom:10px;">${tpl.icon}</div>
        <div style="font-weight:700; font-size:15px; margin-bottom:6px;">${tpl.title[L]}</div>
        <div style="color:#a7adc0; font-size:12.5px; line-height:1.5;">${tpl.desc[L]}</div>
      `;
      card.onclick = () => showTemplatePreview(tpl);
      grid.appendChild(card);
    });
  }
  function showTemplatePreview(tpl){
    pendingTpl = tpl;
    omranSandboxWrite(previewFrame, tpl.code); // v-sandbox-origin
    grid.style.display = 'none';
    previewWrap.style.display = 'block';
  }
  function closeTemplatePreview(){
    pendingTpl = null;
    previewFrame.srcdoc = '';
    previewWrap.style.display = 'none';
    grid.style.display = 'grid';
  }
  function useTemplate(tpl){
    const L = currentLang();
    const id = 'p_' + Date.now();
    state.projects.push({id, title: tpl.title[L], messages: [], code: tpl.code});
    state.currentId = id;
    saveState();
    renderAll();
    closeTemplatePreview();
    modal.close();
  }
  $('#btnTemplates').onclick = () => { closeTemplatePreview(); renderTemplates(); modal.showModal(); if(typeof closeHeaderMenu === 'function') closeHeaderMenu(); };
  $('#btnCloseTemplates').onclick = () => { closeTemplatePreview(); modal.close(); };
  $('#btnClosePreviewTpl').onclick = () => closeTemplatePreview();
  $('#btnUseThisTemplate').onclick = () => { if(pendingTpl) useTemplate(pendingTpl); };
  modal.addEventListener('click', (e) => { if(e.target === modal){ closeTemplatePreview(); modal.close(); } });
})();

// tabs
document.querySelectorAll('.tab').forEach(tab => {
  tab.onclick = () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    $('#panel-' + tab.dataset.tab).classList.add('active');
    if(tab.dataset.tab === 'preview') omranPanelReopen(); // v-panel-x: تبويب المعاينة يرجّع ما أقفله الإكس
    if(tab.dataset.tab === 'voice' && typeof mahaStartCall === 'function' && !mahaCallActive){
      mahaStartCall('builder');
    }
  };
});

/* v338: حجم خط المحادثة — v-font-tuner (المالك ٢ أكتوبر، لقطة «حجم الخط / سماكة الخط» بمعاينة محادثة): الأزرار الأربعة
   صارت شريطين بمعاينة حيّة — الحجم ٧ درجات (العاديّ الثالثة = حجم المحادثة الافتراضيّ كما هو) والسماكة ٤.
   الاختيار القديم (chatFontSize) يُنقل مرّة: صغير ٠، عاديّ ٢، كبير ٣، كبير جدًّا ٥ — بنفس مقاساته تقريبًا. */
const FT_SIZES = [12, 13, 0, 15.5, 17, 18.5, 20]; // ٠ = العاديّ (لا يُفرض شيء)
const FT_SIZE_KEYS = ['fontSizeTiny', 'fontSizeSmall', 'fontSizeNormal', 'fontSizeMedium', 'fontSizeLarge', 'fontSizeXLarge', 'fontSizeHuge'];
const FT_WEIGHTS = [300, 400, 500, 700];
const FT_WEIGHT_KEYS = ['fontWeightThin', 'fontSizeNormal', 'fontSizeMedium', 'fontWeightBold'];
(function(){
  try{
    const st = document.createElement('style');
    st.id = 'ftChatCss';
    st.textContent = 'html[data-chat-fs] .msg{font-size:var(--omran-chat-fs);} html[data-chat-fw] .msg-text{font-weight:var(--omran-chat-fw);}';
    document.head.appendChild(st);
  }catch(e){ __swallow(e, 'ui:font-tuner-css'); }
  function readStep(key, def, max){
    let v = NaN;
    try{ v = parseInt(localStorage.getItem(key), 10); }catch(e){ __swallow(e, 'ui:font-tuner-read'); }
    return (v >= 0 && v <= max) ? v : def;
  }
  function migrate(){
    try{
      if(localStorage.getItem('chatFontStep') !== null) return;
      const old = localStorage.getItem('chatFontSize');
      const map = { small: 0, normal: 2, large: 3, xlarge: 5 };
      if(old && map[old] !== undefined) localStorage.setItem('chatFontStep', String(map[old]));
    }catch(e){ __swallow(e, 'ui:font-tuner-migrate'); }
  }
  function apply(){
    const root = document.documentElement;
    const si = readStep('chatFontStep', 2, 6), wi = readStep('chatFontWeight', 1, 3);
    root.classList.remove('fs-small','fs-large','fs-xlarge'); // v338 القديمة
    if(FT_SIZES[si]){ root.setAttribute('data-chat-fs', String(si)); root.style.setProperty('--omran-chat-fs', FT_SIZES[si] + 'px'); }
    else { root.removeAttribute('data-chat-fs'); root.style.removeProperty('--omran-chat-fs'); }
    if(wi !== 1){ root.setAttribute('data-chat-fw', String(wi)); root.style.setProperty('--omran-chat-fw', String(FT_WEIGHTS[wi])); }
    else { root.removeAttribute('data-chat-fw'); root.style.removeProperty('--omran-chat-fw'); }
    const sz = document.getElementById('ftSize'), wt = document.getElementById('ftWeight');
    if(sz) sz.value = String(si);
    if(wt) wt.value = String(wi);
    const sn = document.getElementById('ftSizeName'), wn = document.getElementById('ftWeightName');
    try{ if(sn) sn.textContent = t(FT_SIZE_KEYS[si]); if(wn) wn.textContent = t(FT_WEIGHT_KEYS[wi]); }catch(e){ __swallow(e, 'ui:font-tuner-names'); }
  }
  window.omranApplyFontTuner = apply;
  migrate();
  apply();
  [['ftSize', 'chatFontStep'], ['ftWeight', 'chatFontWeight']].forEach(([id, key]) => {
    const el = document.getElementById(id);
    if(!el) return;
    el.addEventListener('input', () => {
      try{ localStorage.setItem(key, el.value); }catch(e){ __swallow(e, 'ui:font-tuner-save'); }
      apply();
    });
  });
})();

/* v-tone-buttons-removed (أمر المالك ١٧ سبتمبر): أزرار النبرة وتخزينها
   (omranTone) وحاقن tone في window.fetch — حُذف كلّه. الأزرار لم تكن تصل
   مسار المحادثة أصلًا: الحاقن كان يضيف tone لطلبات /api/ai، وinjectNote في
   api/ai.js لا يقرأه إلّا للمسارات المدرجة في PROVIDERS، وaction=chat ليس
   منها — فكان الاختيار بلا أثر. البديل: الأسلوب العفويّ افتراضًا في ميثاق
   الشخصيّة + حقل التعليمات المخصّصة أدناه. (كتلة tone.js على الخادم باقية
   لمسارات المزوّدين المباشرة وتكتشف الأسلوب تلقائيًّا كما كانت.) */
/* v-custom-instructions: تعليمات المستخدم — تُحفظ محلّيًّا وتُرسل مع كلّ
   طلب محادثة (app-18-chat-tools) فيحقنها الخادم في تعليمات النظام. */
(function(){
    var ta = document.getElementById('customInstructionsInput');
    var okEl = document.getElementById('customInstructionsSaved');
    var cntEl = document.getElementById('customInstructionsCount');
    var MAXLEN = 1500;
    window.getCustomInstructions = function(){
      try{ return (localStorage.getItem('omranCustomInstructions') || '').slice(0, MAXLEN); }catch(e){ return ''; }
    };
    if(!ta) return;
    ta.value = window.getCustomInstructions();
    var paint = function(){ if(cntEl) cntEl.textContent = ta.value.length + '/' + MAXLEN; };
    paint();
    var okTimer = null, saveTimer = null;
    ta.addEventListener('input', function(){
      paint();
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function(){
        try{ localStorage.setItem('omranCustomInstructions', ta.value.slice(0, MAXLEN)); }
        catch(e){ __swallow(e, 'save:custom-instructions'); }
        if(okEl){
          okEl.style.opacity = '1';
          clearTimeout(okTimer);
          okTimer = setTimeout(function(){ okEl.style.opacity = '0'; }, 1600);
        }
      }, 400);
    });
})();

/* v336: طي/فتح لوحة الكود والمعاينة (كمبيوتر فقط) */
(function(){
  const wa = document.getElementById('workarea');
  const rz = document.getElementById('resizer2');
  const tabs = document.getElementById('tabs');
  if(!wa || !tabs) return;
  const btn = document.createElement('button');
  btn.id = 'waCollapseBtn'; btn.type = 'button';
  /* v-work-tabs-labels (تدقيق ١٨ أكتوبر): الوسم كان «طي اللوحة» عربيًّا ثابتًا في كلّ اللغات — صار مفتاحًا بالـ١٤ لغة،
     وdata-i18n يجعل applyLanguage يحدّثه عند تبديل اللغة (نمط تبويب المعاينة). */
  btn.setAttribute('aria-label', t('waCollapseLbl')); btn.setAttribute('data-i18n', '[aria-label]waCollapseLbl');
  btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="15" y1="4" x2="15" y2="20"></line></svg>';
  tabs.insertBefore(btn, tabs.firstElementChild);
  /* v-panel-head: عنوان يبيّن المعروض حاليًا + زرّ نسخ لمحتوى اللوحة.
     يُضافان داخل شريط #tabs نفسه بلا لمس أيّ زرّ قائم؛ العنوان يُحدَّث من
     omranPanelTitle، والنسخ يأخذ الكود أو النصّ المعروض حسب الحالة. */
  try{
    var __ptl = document.createElement('span');
    __ptl.id = 'waPanelTitle';
    __ptl.style.cssText = 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;'
      + 'font-size:12.5px;font-weight:600;color:var(--muted,#98a0b3);padding:0 8px;';
    tabs.appendChild(__ptl);
    var __pcp = document.createElement('button');
    __pcp.id = 'waCopyBtn'; __pcp.type = 'button';
    /* v-work-tabs-labels: الزرّ ينسخ الكود (أو نصّ اللوحة) لا الردّ — copyMsgTitle «نسخ الردّ» كان المفتاح الخطأ، ويبقى بلغة الإقلاع. */
    __pcp.title = t('copyCodeTitle');
    __pcp.setAttribute('aria-label', __pcp.title);
    __pcp.setAttribute('data-i18n-title', 'copyCodeTitle'); __pcp.setAttribute('data-i18n', '[aria-label]copyCodeTitle');
    var __cpIco = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
    var __okIco = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    __pcp.innerHTML = __cpIco;
    __pcp.style.cssText = 'background:none;border:0;color:var(--muted,#98a0b3);cursor:pointer;padding:4px 8px;display:flex;align-items:center;';
    __pcp.onclick = function(e){
      e.stopPropagation();
      var txt = window.__omranPanelText || (codeEl && codeEl.value) || '';
      if(!txt) return;
      var flash = function(){ __pcp.innerHTML = __okIco; setTimeout(function(){ __pcp.innerHTML = __cpIco; }, 1500); };
      try{
        navigator.clipboard.writeText(txt).then(flash).catch(function(){
          var ta = document.createElement('textarea');
          ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta); ta.select();
          try{ document.execCommand('copy'); flash(); }catch(e2){ typeof __swallow === 'function' && __swallow(e2, 'app-05-ui:2277'); /* guard-ok */ }
          ta.remove();
        });
      }catch(e3){ __swallow(e3, 'ui:panel-copy'); }
    };
    tabs.appendChild(__pcp);
  }catch(e){ __swallow(e, 'ui:panel-head'); }
  /* v-panel-notitle (أمر عمران): عنوان اللوحة «كود ملصوق · 98 KB · HTML» كان
     يأتي من اسم المشروع نفسه عبر renderCodeAndPreview، فلا يكفي حذف استدعاء
     واحد. الدالّة تبقى بتوقيعها كي لا ينكسر مستدعوها (app-04 وغيره) لكنّها لم
     تعد تكتب نصًّا. العنصر يبقى موجودًا كفاصل مرن (flex:1) يدفع أزرار الشريط
     إلى الطرف؛ إزالته كانت ستجرّها نحو التبويبات.
     الوسيط label صار مهملًا؛ نصّ النسخ وحده هو ما يُحفظ. */
  window.omranPanelTitle = function(label, textForCopy){
    try{
      var el = document.getElementById('waPanelTitle');
      if(el) el.textContent = '';
      window.__omranPanelText = (textForCopy === undefined) ? null : textForCopy;
      var cb = document.getElementById('waCopyBtn');
      if(cb) cb.style.display = window.__omranPanelText ? 'flex' : 'none';
    }catch(e){ __swallow(e, 'ui:panel-title'); }
  };
  const ro = document.createElement('button');
  ro.id = 'waReopen'; ro.type = 'button';
  ro.setAttribute('aria-label', t('waReopenLbl')); ro.setAttribute('data-i18n', '[aria-label]waReopenLbl'); // v-work-tabs-labels
  /* v-collapse-top: أيقونة اللوحة المقسومة (طلب المالك) بدل السهم */
  ro.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>';
  document.body.appendChild(ro);
  function setWA(collapsed, persist){
    wa.classList.toggle('waCollapsed', collapsed);
    if(rz) rz.classList.toggle('waCollapsed', collapsed);
    document.body.classList.toggle('waCollapsedMode', collapsed);
    if(persist === false) return;
    try{ localStorage.setItem('waCollapsed', collapsed ? '1' : '0'); }catch(e){ __swallow(e, "save:app-05-ui#17"); }
  }
  /* v-wa-empty-hide (تقييم الواجهة: «لوحة المعاينة فاضية وتاخذ ثلث الشاشة»): على الكمبيوتر تُطوى اللوحة تلقائيًّا ما دامت
     لا تعرض شيئًا (حالة الفراغ في تبويب المعاينة بلا مؤشّر توليد)، وتنفرد وحدها أوّل ما يظهر فيها شيء — كود أو صورة أو مؤشّر
     بناء أو تبويب آخر. الطيّ التلقائيّ لا يُكتب في التخزين (تفضيل المستخدم كما هو)، وزرّ ▯ يفتحها يدويًّا ويثبّتها للجلسة،
     وزرّ الطيّ اليدويّ يبقى كما كان. المراقبة بـMutationObserver على عناصر الحالة نفسها، فلا يحتاج كلّ مسار يعرض شيئًا أن يتذكّرها. */
  let waAutoHidden = false, waPinnedOpen = false;
  function waIsEmpty(){
    try{
      const es = document.getElementById('emptyState');
      const sp = document.getElementById('emptyStateSpinner');
      const pv = document.getElementById('panel-preview');
      if(!es || !pv || !pv.classList.contains('active')) return false;
      if(es.style.display === 'none' || (sp && sp.style.display !== 'none' && sp.style.display !== '')) return false;
      return !(typeof previewFrame !== 'undefined' && previewFrame && previewFrame._imageView);
    }catch(e){ __swallow(e, 'ui:wa-empty'); return false; }
  }
  function waAutoFit(){
    try{
      if(document.documentElement.classList.contains('mobile-ui')) return;
      const collapsed = wa.classList.contains('waCollapsed');
      if(waIsEmpty()){
        if(!collapsed && !waPinnedOpen){ setWA(true, false); waAutoHidden = true; }
      } else if(collapsed && waAutoHidden){ setWA(false, false); waAutoHidden = false; }
    }catch(e){ __swallow(e, 'ui:wa-autofit'); }
  }
  window.omranWaAutoFit = waAutoFit;
  btn.onclick = () => { waAutoHidden = false; waPinnedOpen = false; setWA(true); };
  ro.onclick = () => { waAutoHidden = false; waPinnedOpen = true; setWA(false); };
  window.waAutoExpand = function(){ waAutoHidden = false; if(wa.classList.contains('waCollapsed')) setWA(false); };
  try{
    const mo = new MutationObserver(waAutoFit);
    ['emptyState', 'emptyStateSpinner', 'previewFrame'].forEach((id) => { const el = document.getElementById(id); if(el) mo.observe(el, { attributes:true, attributeFilter:['style'] }); });
    document.querySelectorAll('#panels > .panel').forEach((el) => mo.observe(el, { attributes:true, attributeFilter:['class'] }));
  }catch(e){ __swallow(e, 'ui:wa-observe'); }
  try{
    omranBuildCodeViewerBar();
    setTimeout(omranPlaceTabsMenu, 0);
    setTimeout(omranPlaceTabsMenu, 500);
    setTimeout(omranPlaceTabsMenu, 1500);
    window.addEventListener('load', omranPlaceTabsMenu);
    /* v-code-actions-in-menu (طلب المالك): «تعديل · حفظ · نسخ» تنتقل من شريط
       اللوحة إلى قائمة الثلاث نقاط (⋮)، ويبقى زرّ الإغلاق والتبويبان ظاهرَين.
       النقل يحفظ معالجات الأزرار كما هي. يُشغَّل مرّة واحدة بعد بناء الشريط. */
    window.omranMoveCodeActionsToMenu = function(){
      try{
        if(window.__codeActionsMoved) return;
        var dd = document.getElementById('tabsMenuDropdown');
        var bar = document.getElementById('omranCodeViewerBar');
        var copyBtn = document.getElementById('waCopyBtn');
        if(!dd || !bar || bar.children.length < 3) return;
        var edt = bar.children[0], sav = bar.children[1]; /* [2]=إغلاق يبقى */
        window.__codeActionsMoved = true;
        /* v-code-review-i18n (تدقيق ١٨ أكتوبر: «تعديل · حفظ · نسخ» عربيّة في الإنجليزيّ): الوسم مفتاح بالـ١٤ لغة
           (codeBarEdit · save · copyCode)، وdata-i18n يحدّثه applyLanguage عند تبديل اللغة أو وصول ملفّ اللغة الكسول. */
        var moveOne = function(el, key){
          if(!el) return;
          el.classList.add('btn');
          el.style.cssText = 'display:flex;align-items:center;gap:8px;justify-content:flex-start;width:100%;background:none;border:none;box-shadow:none;';
          if(key && !el.querySelector('.btnLabel')){
            var sp = document.createElement('span'); sp.className = 'btnLabel'; sp.textContent = t(key); sp.setAttribute('data-i18n', key); el.appendChild(sp);
          }
          dd.appendChild(el);
        };
        moveOne(edt, 'codeBarEdit');
        moveOne(sav, 'save');
        moveOne(copyBtn, 'copyCode');
      }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:2346'); /* guard-ok */ }
    };
    setTimeout(window.omranMoveCodeActionsToMenu, 0);
    setTimeout(window.omranMoveCodeActionsToMenu, 600);
    setTimeout(window.omranMoveCodeActionsToMenu, 1600);
  }catch(e){ __swallow(e, 'ui:code-viewer-bar'); }
  try{ if(localStorage.getItem('waCollapsed') === '1' && !document.documentElement.classList.contains('mobile-ui')) setWA(true); }catch(e){ __swallow(e, "ui:app-05-ui#18"); }
  waAutoFit();
  // كود جديد يوصل → اللوحة تفتح تلقائيًا
  try{
    if(typeof renderCodeAndPreview === 'function'){
      const _rcp336 = renderCodeAndPreview;
      let _waLastCode = null;
      renderCodeAndPreview = function(){
        const r = _rcp336.apply(this, arguments);
        try{
          const cur = (typeof getCurrent === 'function') ? getCurrent() : null;
          const code = (cur && cur.code) || '';
          if(_waLastCode !== null && code && code !== _waLastCode && !document.documentElement.classList.contains('mobile-ui')) window.waAutoExpand();
          _waLastCode = code;
        }catch(e){ __swallow(e, "ui:app-05-ui#19"); }
        return r;
      };
    }
  }catch(e){ __swallow(e, "ui:app-05-ui#20"); }
})();

// ===== Theme & provider colors =====
const THEME_DEFAULTS = {
  accent: '#6b7280', text: '#eef0f6', bg: '#000000',
  userBubble: 'var(--accent)', assistantBubble: '#1e1e1e'
};
const PROVIDER_COLOR_DEFAULTS = {
  'OpenAI': '#10a37f',
  'Google Gemini': '#4285f4',
  'Groq': '#f55036',
  'Anthropic Claude': '#d97757',
  'OpenRouter': '#6467f2',
  'Perplexity': '#20808d',
  'Mistral AI': '#ff7000',
  'DeepSeek': '#4d6bfe',
  'Cohere': '#39594d'
};
// Maps the internal provider key (used in localStorage 'aiapp_provider' and
// callProviderAI) to the display label used as the key in PROVIDER_COLOR_DEFAULTS.
function providerPickToast(){
  try{
    const cur = getCurrent();
    const names = (cur && cur.continueProviders || []).map(k => functionalLabel(k));
    const ar = (localStorage.getItem('aiapp_lang') || 'ar') === 'ar';
    const msg = names.length
      ? (ar ? '✅ أسئلتك القادمة ستذهب إلى: ' + names.join('، ') + ' فقط' : '✅ Next questions go to: ' + names.join(', ') + ' only')
      : (ar ? '↩️ رجعنا للوضع الافتراضي' : '↩️ Back to default');
    let el = document.getElementById('provPickToast');
    if(!el){
      el = document.createElement('div');
      el.id = 'provPickToast';
      el.style.cssText = 'position:fixed; bottom:90px; left:50%; transform:translateX(-50%); background:#1c2230; color:#fff; padding:10px 16px; border-radius:20px; font-size:13px; z-index:9999; box-shadow:0 4px 18px rgba(0,0,0,.4); transition:opacity .3s; max-width:90vw; text-align:center; pointer-events:none;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.bottom = __toastBottomPx(); /* v-toast-layer: فوق الصندوق، ولا يلتقط اللمس بعد التلاشي */
    el.style.visibility = 'visible';
    el.style.opacity = '1';
    clearTimeout(el._t);
    clearTimeout(el._v);
    el._t = setTimeout(() => { el.style.opacity = '0'; el._v = setTimeout(() => { el.style.visibility = 'hidden'; }, 320); }, 2500);
  }catch(e){ __swallow(e, "ui:app-05-ui#21"); }
}
const PROVIDER_KEY_LABELS = {
  openai: 'OpenAI',
  gemini: 'Google Gemini',
  groq: 'Groq',
  claude: 'Anthropic Claude',
  openrouter: 'OpenRouter',
  perplexity: 'Perplexity',
  mistral: 'Mistral AI',
  deepseek: 'DeepSeek',
  cohere: 'Cohere',
  kimi: 'Moonshot Kimi' // v-kimi
};
// ===== المزودين التسعة: شبكة الدرج الجانبي + شريط التلفون (شعارات أصلية) =====
const PROVIDER_LOGOS = {"openai":"<svg fill=\"currentColor\" fill-rule=\"evenodd\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z\"></path></svg>","claude":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z\" fill=\"#D97757\" fill-rule=\"nonzero\"></path></svg>","gemini":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z\" fill=\"#3186FF\"></path><path d=\"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z\" fill=\"url(#lobe-icons-gemini-0-_R_0_)\"></path><path d=\"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z\" fill=\"url(#lobe-icons-gemini-1-_R_0_)\"></path><path d=\"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z\" fill=\"url(#lobe-icons-gemini-2-_R_0_)\"></path><defs><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"lobe-icons-gemini-0-_R_0_\" x1=\"7\" x2=\"11\" y1=\"15.5\" y2=\"12\"><stop stop-color=\"#08B962\"></stop><stop offset=\"1\" stop-color=\"#08B962\" stop-opacity=\"0\"></stop></linearGradient><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"lobe-icons-gemini-1-_R_0_\" x1=\"8\" x2=\"11.5\" y1=\"5.5\" y2=\"11\"><stop stop-color=\"#F94543\"></stop><stop offset=\"1\" stop-color=\"#F94543\" stop-opacity=\"0\"></stop></linearGradient><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"lobe-icons-gemini-2-_R_0_\" x1=\"3.5\" x2=\"17.5\" y1=\"13.5\" y2=\"12\"><stop stop-color=\"#FABC12\"></stop><stop offset=\".46\" stop-color=\"#FABC12\" stop-opacity=\"0\"></stop></linearGradient></defs></svg>","mistral":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M3.428 3.4h3.429v3.428H3.428V3.4zm13.714 0h3.43v3.428h-3.43V3.4z\" fill=\"gold\"></path><path d=\"M3.428 6.828h6.857v3.429H3.429V6.828zm10.286 0h6.857v3.429h-6.857V6.828z\" fill=\"#FFAF00\"></path><path d=\"M3.428 10.258h17.144v3.428H3.428v-3.428z\" fill=\"#FF8205\"></path><path d=\"M3.428 13.686h3.429v3.428H3.428v-3.428zm6.858 0h3.429v3.428h-3.429v-3.428zm6.856 0h3.43v3.428h-3.43v-3.428z\" fill=\"#FA500F\"></path><path d=\"M0 17.114h10.286v3.429H0v-3.429zm13.714 0H24v3.429H13.714v-3.429z\" fill=\"#E10500\"></path></svg>","perplexity":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M19.785 0v7.272H22.5V17.62h-2.935V24l-7.037-6.194v6.145h-1.091v-6.152L4.392 24v-6.465H1.5V7.188h2.884V0l7.053 6.494V.19h1.09v6.49L19.786 0zm-7.257 9.044v7.319l5.946 5.234V14.44l-5.946-5.397zm-1.099-.08l-5.946 5.398v7.235l5.946-5.234V8.965zm8.136 7.58h1.844V8.349H13.46l6.105 5.54v2.655zm-8.982-8.28H2.59v8.195h1.8v-2.576l6.192-5.62zM5.475 2.476v4.71h5.115l-5.115-4.71zm13.219 0l-5.115 4.71h5.115v-4.71z\" fill=\"#22B8CD\" fill-rule=\"nonzero\"></path></svg>","deepseek":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M23.748 4.482c-.254-.124-.364.113-.512.234-.051.039-.094.09-.137.136-.372.397-.806.657-1.373.626-.829-.046-1.537.214-2.163.848-.133-.782-.575-1.248-1.247-1.548-.352-.156-.708-.311-.955-.65-.172-.241-.219-.51-.305-.774-.055-.16-.11-.323-.293-.35-.2-.031-.278.136-.356.276-.313.572-.434 1.202-.422 1.84.027 1.436.633 2.58 1.838 3.393.137.093.172.187.129.323-.082.28-.18.552-.266.833-.055.179-.137.217-.329.14a5.526 5.526 0 01-1.736-1.18c-.857-.828-1.631-1.742-2.597-2.458a11.365 11.365 0 00-.689-.471c-.985-.957.13-1.743.388-1.836.27-.098.093-.432-.779-.428-.872.004-1.67.295-2.687.684a3.055 3.055 0 01-.465.137 9.597 9.597 0 00-2.883-.102c-1.885.21-3.39 1.102-4.497 2.623C.082 8.606-.231 10.684.152 12.85c.403 2.284 1.569 4.175 3.36 5.653 1.858 1.533 3.997 2.284 6.438 2.14 1.482-.085 3.133-.284 4.994-1.86.47.234.962.327 1.78.397.63.059 1.236-.03 1.705-.128.735-.156.684-.837.419-.961-2.155-1.004-1.682-.595-2.113-.926 1.096-1.296 2.746-2.642 3.392-7.003.05-.347.007-.565 0-.845-.004-.17.035-.237.23-.256a4.173 4.173 0 001.545-.475c1.396-.763 1.96-2.015 2.093-3.517.02-.23-.004-.467-.247-.588zM11.581 18c-2.089-1.642-3.102-2.183-3.52-2.16-.392.024-.321.471-.235.763.09.288.207.486.371.739.114.167.192.416-.113.603-.673.416-1.842-.14-1.897-.167-1.361-.802-2.5-1.86-3.301-3.307-.774-1.393-1.224-2.887-1.298-4.482-.02-.386.093-.522.477-.592a4.696 4.696 0 011.529-.039c2.132.312 3.946 1.265 5.468 2.774.868.86 1.525 1.887 2.202 2.891.72 1.066 1.494 2.082 2.48 2.914.348.292.625.514.891.677-.802.09-2.14.11-3.054-.614zm1-6.44a.306.306 0 01.415-.287.302.302 0 01.2.288.306.306 0 01-.31.307.303.303 0 01-.304-.308zm3.11 1.596c-.2.081-.399.151-.59.16a1.245 1.245 0 01-.798-.254c-.274-.23-.47-.358-.552-.758a1.73 1.73 0 01.016-.588c.07-.327-.008-.537-.239-.727-.187-.156-.426-.199-.688-.199a.559.559 0 01-.254-.078c-.11-.054-.2-.19-.114-.358.028-.054.16-.186.192-.21.356-.202.767-.136 1.146.016.352.144.618.408 1.001.782.391.451.462.576.685.914.176.265.336.537.445.848.067.195-.019.354-.25.452z\" fill=\"#4D6BFE\"></path></svg>","openrouter":"<svg fill=\"currentColor\" fill-rule=\"evenodd\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M18.654 3.87a5.087 5.087 0 110 10.174L23.7 19.09c.64.641.187 1.737-.72 1.737H8.48a8.479 8.479 0 010-16.958h10.175zM8.479 7.26a5.087 5.087 0 100 10.176 5.087 5.087 0 000-10.175z\"></path></svg>","groq":"<svg fill=\"currentColor\" fill-rule=\"evenodd\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M12.036 2c-3.853-.035-7 3-7.036 6.781-.035 3.782 3.055 6.872 6.908 6.907h2.42v-2.566h-2.292c-2.407.028-4.38-1.866-4.408-4.23-.029-2.362 1.901-4.298 4.308-4.326h.1c2.407 0 4.358 1.915 4.365 4.278v6.305c0 2.342-1.944 4.25-4.323 4.279a4.375 4.375 0 01-3.033-1.252l-1.851 1.818A7 7 0 0012.029 22h.092c3.803-.056 6.858-3.083 6.879-6.816v-6.5C18.907 4.963 15.817 2 12.036 2z\"></path></svg>","cohere":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path clip-rule=\"evenodd\" d=\"M8.128 14.099c.592 0 1.77-.033 3.398-.703 1.897-.781 5.672-2.2 8.395-3.656 1.905-1.018 2.74-2.366 2.74-4.18A4.56 4.56 0 0018.1 1H7.549A6.55 6.55 0 001 7.55c0 3.617 2.745 6.549 7.128 6.549z\" fill=\"#39594D\" fill-rule=\"evenodd\"></path><path clip-rule=\"evenodd\" d=\"M9.912 18.61a4.387 4.387 0 012.705-4.052l3.323-1.38c3.361-1.394 7.06 1.076 7.06 4.715a5.104 5.104 0 01-5.105 5.104l-3.597-.001a4.386 4.386 0 01-4.386-4.387z\" fill=\"#D18EE2\" fill-rule=\"evenodd\"></path><path d=\"M4.776 14.962A3.775 3.775 0 001 18.738v.489a3.776 3.776 0 007.551 0v-.49a3.775 3.775 0 00-3.775-3.775z\" fill=\"#FF7759\"></path></svg>"};
// v358 — نظام الـ3 نماذج الوظيفية: 3 ظاهرة (بشعاراتها الحقيقية) + 6 خلف الكواليس.
// كل مجموعة لها سلسلة احتياط صامتة داخلية — لو تعطّل الأول يغطّيه اللي بعده بنفس الاسم الوظيفي.
// v359 — 3 مجموعات: الرأس ظاهر بشعاره الحقيقي، وبقية المجموعة احتياط صامت خلفه.
const FUNCTIONAL_GROUPS = {
  claude: ['claude'],                                                // 👑 الكينج — بناء/تعديل/تشخيص
  gemini: ['gemini', 'groq'],                                        // ⚡ السريع — ردود فورية/دردشة
  openai: ['openai', 'perplexity'],                                  // 🧠 العميق — تحليل/بحث/مستندات
};
function funcPrimaryOf(key){
  for(const primary in FUNCTIONAL_GROUPS){ if(FUNCTIONAL_GROUPS[primary].indexOf(key) !== -1) return primary; }
  return 'claude';
}
// v359 — الشفافية الكاملة (قرار المستخدم): كل رد يظهر بالاسم الحقيقي الشهير للمزود
// الذي ردّ فعلًا. لو انشغل الرأس وردّ احتياطي مخفي → يظهر باسمه الحقيقي، لا اسم مموّه.
const PROVIDER_DISPLAY = {
  claude: 'الكينج', gemini: 'السريع', openai: 'العميق', groq: 'السريع',
  mistral: 'السريع', deepseek: 'العميق', perplexity: 'العميق',
  cohere: 'العميق', openrouter: 'العميق', kimi: 'العميق', // v-kimi
};
/* v-nick-i18n (شكوى المالك ٢٩ أغسطس: «الكينج» طلعت عربية وسط واجهة
   المليالم): الألقاب الثلاثة صارت مفاتيح ترجمة تتبدل مع لغة الواجهة. */
const PROVIDER_NICK_KEYS = {
  claude: 'provNickKing', gemini: 'provNickFast', openai: 'provNickDeep', groq: 'provNickFast',
  mistral: 'provNickFast', deepseek: 'provNickDeep', perplexity: 'provNickDeep',
  cohere: 'provNickDeep', openrouter: 'provNickDeep', kimi: 'provNickDeep', // v-kimi
};
/* v-owner-real-names (طلب عمران ١٨ سبتمبر: «عند الكتابة وعند ردّ المزوّد أريد اسمه — الحين يكتب الكينج.
   فقط الاسم لا تغيّر شيئًا ثانيًا»): للمالك وحده تُعرض الأسماء الحقيقيّة القصيرة للمزوّد الذي ردّ فعلًا
   (لا رأس مجموعته)، في سطر الحالة وشارة الردّ وقوائم المزوّدين. بقيّة المستخدمين على الألقاب الوظيفيّة. */
const PROVIDER_REAL_SHORT = {
  claude: 'Claude', gemini: 'Gemini', openai: 'GPT', groq: 'Groq', mistral: 'Mistral',
  deepseek: 'DeepSeek', perplexity: 'Perplexity', cohere: 'Cohere', openrouter: 'OpenRouter', kimi: 'Kimi', // v-kimi
};
function omranOwnerUi(){
  try{ return String((typeof authGet === 'function' && authGet('aiapp_username')) || '').trim().toLowerCase() === 'omran'; }catch(e){ return false; }
}
function omranDefaultProv(){ return omranOwnerUi() ? 'openrouter' : 'openai'; } /* v-grok-first: المالك بلا اختيار = كروك؛ غيره GPT */
function functionalLabel(key){
  if(omranOwnerUi() && PROVIDER_REAL_SHORT[key]) return PROVIDER_REAL_SHORT[key]; // v-owner-real-names
  // v362 — الستة المخفيون لا يظهر اسمهم أبدًا: أي مزود يرد → يُعرض باسم
  // رأس مجموعته الظاهر (Groq/Mistral→Gemini، DeepSeek/Perplexity/Cohere/OpenRouter→GPT، Claude→Claude).
  const primary = funcPrimaryOf(key);
  const nickKey = PROVIDER_NICK_KEYS[primary];
  if(nickKey && typeof t === 'function'){
    const v = t(nickKey);
    if(v && v !== nickKey) return v;
  }
  return PROVIDER_DISPLAY[primary] || PROVIDER_KEY_LABELS[primary] || primary;
}
// v359 — 3 أزرار بأسمائها الحقيقية الشهيرة (الناس تعرفها) + شعاراتها الأصلية.
const PROVIDER_QUICK_LIST = [
  { key: 'claude', name: 'الكينج', color: '#d97757' },
  { key: 'gemini', name: 'السريع', color: '#4285f4' },
  { key: 'openai', name: 'العميق', color: '#10a37f' },
];
// ترحيل: من اختار «العميق» (deepseek) في v358 يرجع للزر الظاهر الجديد GPT.
if(!omranOwnerUi()) try{ if(localStorage.getItem('aiapp_provider') === 'deepseek') localStorage.setItem('aiapp_provider', 'openai'); }catch(e){ __swallow(e, "save:app-05-ui#22"); } // v-owner-solo: DeepSeek المالك يبقى DeepSeek
let providerQuickBarBuilt = false;
/* v-provider-arrow (أمر عمران «كل المزودين ٩ في السهم»): منتقٍ من شريط السهم (modes.js)
   يضبط موديل المزوّد ثمّ يبدّل المزوّد بمنطق selectProviderKey نفسه (مشروع/محادثة لكلّ
   مزوّد). للمالك وحده (الشريط لا يظهر لغيره). */
window.omranPickProviderModel = function(provKey, storeKey, modelId){
  try{ if(storeKey && modelId) localStorage.setItem(storeKey, modelId); }catch(e){ __swallow(e, "save:app-05-ui#prov-arrow"); }
  try{
    const cur = localStorage.getItem('aiapp_provider') || omranDefaultProv();
    if(provKey && provKey !== cur) selectProviderKey(provKey);
  }catch(e){ __swallow(e, "misc:app-05-ui#prov-arrow"); }
};
function selectProviderKey(key){
  const prev = localStorage.getItem('aiapp_provider') || omranDefaultProv();
  localStorage.setItem('aiapp_provider', key);
  // v262: المستخدم اختار مزودًا بيده → نحترم اختياره ويتعطل التوجيه بالتخصص
  localStorage.setItem('aiapp_provider_explicit', '1');
  const sel = document.getElementById('provider');
  if(sel) sel.value = key;
  // 🆕 تغيير المزود = محادثة ومشروع جديد نظيف (قرار 26/7) — بدون خلط مواضيع.
  // المشروع السابق يظل محفوظًا في قائمة المشاريع.
  if(key !== prev){
    // 🆕 (27/7) كل مزود له مشروعه/محادثته الخاصة — لا دمج بين المزودين.
    // v216: عزل صارم بحقل provider على كل مشروع — يمنع مشاركة نفس المشروع بين مزودين.
    let provMap = {};
    try{ provMap = JSON.parse(localStorage.getItem('aiapp_provider_projects') || '{}'); }catch(e){ __swallow(e, "misc:app-05-ui#23"); }
    provMap[prev] = state.currentId; // احفظ محادثة المزود السابق
    const curProj = state.projects.find(p => p.id === state.currentId);
    if(curProj && !curProj.provider) curProj.provider = prev; // ثبّت ملكية المشروع الحالي للمزود السابق
    // ارجع فقط لمشروع يملكه هذا المزود فعليًا (provider === key)
    const savedId = provMap[key];
    let saved = savedId ? state.projects.find(p => p.id === savedId && p.provider === key) : null;
    if(!saved){
      const owned = state.projects.filter(p => p.provider === key);
      saved = owned.length ? owned[owned.length - 1] : null;
    }
    if(saved){
      state.currentId = saved.id; // ارجع لمحادثة هذا المزود السابقة
    } else {
      const id = 'p_' + Date.now();
      state.projects.push({id, title: t('defaultProjectTitle'), messages: [], code: '', provider: key});
      state.currentId = id;
    }
    provMap[key] = state.currentId;
    localStorage.setItem('aiapp_provider_projects', JSON.stringify(provMap));
    if(typeof mahaClearImageRef === 'function') mahaClearImageRef();
    saveState();
    renderAll();
  }
  updateProviderQuickBarActive();
  // 🆕 (26/7) الضغط على أي مزود → يرجع المستخدم للمحادثة مباشرة
  try{
    if(typeof closeDrawers === 'function') closeDrawers();
    const inp = document.getElementById('chatInput') || document.getElementById('userInput') || document.querySelector('#chat textarea, textarea');
    if(inp && window.matchMedia && !window.matchMedia('(pointer:coarse)').matches) inp.focus();
    const chatEl = document.getElementById('chat') || document.getElementById('messages');
    if(chatEl) chatEl.scrollTop = chatEl.scrollHeight;
  }catch(e){ __swallow(e, "ui:app-05-ui#24"); }
}
/* v-plan-routing (قرار المالك ٢٠ سبتمبر): منتقي المزوّد (القائمة المنسدلة في الجانبيّ وشريط الجوّال) يظهر
   لمن باقته تسمح باختيار المزوّد (Max) وللمالك وVIP فقط؛ المجّانيّ والضيف وPlus وPro يوجَّهون من الخادم
   بجدول الباقة (tier.js PLAN_ROUTING) فلا يُعرض لهم اختيار لا أثر له. تُستدعى بنتيجة usage-status
   (tier/plan) وبنتيجة رصيد النقاط؛ بلا نتيجة (شبكة مقطوعة) لا تغيّر شيئًا.
   v-providers-owner (أمر المالك ٤ أكتوبر «رجّع المزوّدين إلى المالك فقط»): المنتقي للمالك وحده — Max وVIP صاروا
   كبقيّة الباقات، والخادم يتجاهل اختيارهم القديم المحفوظ (tier.js وchat.js) فلا يعلق أحد على مزوّد اختاره قبل الإخفاء. */
function applyPlanGate(d){
  try{
    if(!d || typeof d !== 'object') return;
    const tier = typeof d.tier === 'string' && d.tier ? d.tier : (d.authed === false ? 'guest' : '');
    if(!tier) return;
    const plan = tier === 'sub' ? String(d.plan || '').toLowerCase() : '';
    const open = tier === 'owner'; // v-providers-owner
    const prevPlan = window.__omranPlan;
    window.__omranPlan = plan || tier;
    if(prevPlan !== window.__omranPlan && typeof renderSettingsNavList === 'function') renderSettingsNavList();
    document.documentElement.classList.toggle('plan-locked', !open);
    // v-gold-badge-plan (قرار المالك ٥ أكتوبر، الجدول الثاني): بطاقة Pro تعد «شارة ذهبية» ولم يكن لها تنفيذ — تظهر بجانب
    // الاسم في رأس الإعدادات (#setProfileName؛ الرأس العلويّ بلا اسم منذ v-auth-optional-3) لمشترك Pro وMax («كل مزايا Pro»).
    // متغيّر CSS على html لا سمة على العنصر: جزء الإعدادات يُحقن بعد هذا النداء أحيانًا. الاسم PRO/MAX كما في البطاقات.
    const gold = plan === 'pro' || plan === 'max';
    const root = document.documentElement;
    root.classList.toggle('plan-gold', gold);
    if(gold) root.style.setProperty('--plan-badge', JSON.stringify(plan.toUpperCase())); else root.style.removeProperty('--plan-badge');
  }catch(e){ __swallow(e, "ui:app-05-ui#plan-gate"); }
}
window.applyPlanGate = applyPlanGate;
function buildProviderQuickBar(){
  const grid = document.getElementById('providerGridCells');
  const strip = document.getElementById('providerStripMobile');
  if(!grid && !strip) return;
  if(grid) grid.innerHTML = '';
  if(strip) strip.innerHTML = '';
  PROVIDER_QUICK_LIST.forEach(p => {
    const svg = PROVIDER_LOGOS[p.key] || '';
    if(grid){
      const cell = document.createElement('div');
      cell.className = 'prov-cell';
      cell.dataset.provider = p.key;
      cell.style.color = p.color;
      cell.innerHTML = svg + '<span class="prov-name">' + functionalLabel(p.key) + '</span><span class="prov-dot"></span>';
      cell.onclick = () => selectProviderKey(p.key);
      grid.appendChild(cell);
    }
    if(strip){
      const chip = document.createElement('div');
      chip.className = 'prov-chip-m';
      chip.dataset.provider = p.key;
      chip.style.color = p.color;
      chip.innerHTML = svg + '<span>' + functionalLabel(p.key) + '</span>';
      chip.onclick = () => selectProviderKey(p.key);
      strip.appendChild(chip);
    }
  });
  providerQuickBarBuilt = true;
  if(typeof initProvDropdown === 'function') initProvDropdown();
}
/* v336: قائمة المزودين المنسدلة (كمبيوتر فقط) */
function provDDUpdateButton(){
  try{
    const cur = localStorage.getItem('aiapp_provider') || omranDefaultProv();
    const p = PROVIDER_QUICK_LIST.find(x => x.key === cur) || PROVIDER_QUICK_LIST[0];
    const logo = document.getElementById('provDDLogo');
    const name = document.getElementById('provDDName');
    if(logo && p){ logo.innerHTML = PROVIDER_LOGOS[p.key] || ''; logo.style.color = p.color; }
    if(name && p){ name.textContent = functionalLabel(p.key); }
  }catch(e){ __swallow(e, "ui:app-05-ui#25"); }
}
let _provDDInited = false;
function initProvDropdown(){
  if(_provDDInited) return;
  const wrap = document.getElementById('providerGridSidebar');
  const btn = document.getElementById('provDropdownBtn');
  const panel = document.getElementById('provDropdownPanel');
  const search = document.getElementById('provSearchInput');
  if(!wrap || !btn || !panel) return;
  _provDDInited = true;
  function provDDFilter(q){
    q = (q || '').trim().toLowerCase();
    document.querySelectorAll('#providerGridCells .prov-cell').forEach(c => {
      const nm = ((c.querySelector('.prov-name') || {}).textContent || '').toLowerCase();
      c.style.display = (!q || nm.indexOf(q) !== -1 || (c.dataset.provider || '').indexOf(q) !== -1) ? '' : 'none';
    });
  }
  btn.onclick = (e) => {
    e.stopPropagation();
    try{ if(typeof closeHeaderMenu === 'function') closeHeaderMenu(); }catch(_){ __swallow(_, "ui:app-05-ui#26"); }
    wrap.classList.toggle('open');
    if(wrap.classList.contains('open') && search){ search.value = ''; provDDFilter(''); try{ search.focus(); }catch(_){ __swallow(_, "ui:app-05-ui#27"); } }
  };
  document.addEventListener('click', (e) => { if(!wrap.contains(e.target)) wrap.classList.remove('open'); });
  panel.addEventListener('click', (e) => { const cell = e.target.closest('.prov-cell'); if(cell) wrap.classList.remove('open'); });
  if(search){ search.addEventListener('input', () => provDDFilter(search.value)); search.onclick = (e) => e.stopPropagation(); }
  provDDUpdateButton();
}
/* v655 — أسماء المزوّدين (الكينج/السريع/العميق) كانت تُكتب مرّة واحدة عند
   البناء فتتجمّد بلغة تلك اللحظة: عربيّة عند تبديل اللغة بلا تحديث،
   وإنجليزيّة في اللغات الكسولة لأنّ الشريط يُبنى قبل وصول ملفّ اللغة.
   الآن تُعاد تسميتها في كلّ تطبيق للّغة. */
function relabelProviders(){
  try{
    document.querySelectorAll('#providerGridCells .prov-cell').forEach(cell => {
      const lbl = functionalLabel(cell.dataset.provider);
      const nm = cell.querySelector('.prov-name');
      if(nm) nm.textContent = lbl;
      cell.title = lbl;
    });
    document.querySelectorAll('#providerStripMobile .prov-chip-m').forEach(chip => {
      const lbl = functionalLabel(chip.dataset.provider);
      const nm = chip.querySelector('span');
      if(nm) nm.textContent = lbl;
      chip.title = lbl;
    });
    if(typeof provDDUpdateButton === 'function') provDDUpdateButton();
  }catch(e){ __swallow(e, "ui:app-05-ui#relabel"); }
}
try{ window.relabelProviders = relabelProviders; }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-05-ui:2659'); /* guard-ok — تصدير اختياري، فشله لا يعطل الشريط */ }
function updateProviderQuickBarActive(){
  const current = localStorage.getItem('aiapp_provider') || omranDefaultProv();
  document.querySelectorAll('.prov-cell, .prov-chip-m').forEach(el => {
    el.classList.toggle('active', el.dataset.provider === current);
    el.title = functionalLabel(el.dataset.provider);
  });
  if(typeof provDDUpdateButton === 'function') provDDUpdateButton();
  if(typeof updatePremiumToggleVisibility === 'function') updatePremiumToggleVisibility();
  /* v-chip-truth (لقطتا المالك ١١ أكتوبر: تحت «DeepSeek» والمجيب Gemini ثمّ Claude): فتح محادثة من القائمة ينقل المزوّد إلى
     مزوّدها، لكنّ شريحة المالك تحت الصندوق (modes.js) لم تكن تُحدَّث إلّا من قائمتها — فتبقى على الاسم القديم. */
  try{ if(typeof window.omModelChipSync === 'function') window.omModelChipSync(); }catch(e){ __swallow(e, 'ui:chip-sync-prov'); }
  try{
    const active = document.querySelector('.prov-chip-m.active');
    if(active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }catch(e){ __swallow(e, "points:app-05-ui#28"); }
}
async function refreshProviderQuickBar(){
  if(!providerQuickBarBuilt) buildProviderQuickBar();
  updateProviderQuickBarActive();
  try{
    const res = await fetch('/api/usage-status', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ token: authGet('aiapp_auth_token'), guestId: window.getGuestId() }),
    });
    const data = await res.json();
    applyPlanGate(data); // v-plan-routing
    const remaining = (data && data.remaining) || {};
    const limit = data.limit || 20;
    document.querySelectorAll('.prov-cell').forEach(cell => {
      const dot = cell.querySelector('.prov-dot');
      if(!dot) return;
      const r = remaining[cell.dataset.provider];
      dot.classList.remove('ok', 'low', 'out');
      if(r === undefined) return;
      if(r === null || limit === null){ // owner: unlimited (Infinity serializes to null)
        dot.classList.add('ok');
        const lbl = functionalLabel(cell.dataset.provider);
        cell.title = lbl + ' — بلا حدود';
        return;
      }
      if(r <= 0) dot.classList.add('out');
      else if(r <= Math.max(1, Math.round(limit * 0.25))) dot.classList.add('low');
      else dot.classList.add('ok');
      const label = functionalLabel(cell.dataset.provider);
      cell.title = label + ' — ' + r + '/' + limit;
    });
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:2707'); /* best-effort only, ignore network errors */ }
}

function getProviderColors(){
  try{ return Object.assign({}, PROVIDER_COLOR_DEFAULTS, JSON.parse(localStorage.getItem('aiapp_provider_colors') || '{}')); }
  catch(e){ return Object.assign({}, PROVIDER_COLOR_DEFAULTS); }
}
function getTheme(){
  try{ return Object.assign({}, THEME_DEFAULTS, JSON.parse(localStorage.getItem('aiapp_theme') || '{}')); }
  catch(e){ return Object.assign({}, THEME_DEFAULTS); }
}
function applyTheme(){
  // v418: فرض الذهبي مرة وحدة على كل الأجهزة اللي عندها لون قديم (بنفسجي) محفوظ محليًا
  try{
    if(!localStorage.getItem('aiapp_gold_forced_v418')){
      const cust = JSON.parse(localStorage.getItem('aiapp_theme') || '{}');
      const OLD_PURPLE = ['#7c5cff','#9b6bff','#a78bfa','#8b5cf6','#818cf8','#6467f2'];
      if(cust.accent && OLD_PURPLE.includes(cust.accent.toLowerCase())){
        delete cust.accent;
        localStorage.setItem('aiapp_theme', JSON.stringify(cust));
      }
      localStorage.setItem('aiapp_gold_forced_v418', '1');
    }
  }catch(e){ __swallow(e, "misc:app-05-ui#gold-force"); }
  // v441: فرض الخلفية السوداء الصافية مرة وحدة — حذف أي خلفية قديمة محفوظة محليًا
  try{
    if(!localStorage.getItem('aiapp_black_bg_forced_v441')){
      const cust = JSON.parse(localStorage.getItem('aiapp_theme') || '{}');
      if(cust.bg){ delete cust.bg; localStorage.setItem('aiapp_theme', JSON.stringify(cust)); }
      localStorage.setItem('aiapp_black_bg_forced_v441', '1');
    }
  }catch(e){ __swallow(e, "misc:app-05-ui#black-bg-force"); }
  const th = getTheme();
  const root = document.documentElement.style;
  try{ const cust = JSON.parse(localStorage.getItem('aiapp_theme') || '{}'); if(cust.accent) root.setProperty('--accent', cust.accent); }catch(e){ __swallow(e, "misc:app-05-ui#29"); }
  root.setProperty('--text', th.text);
  root.setProperty('--bg', th.bg);
  root.setProperty('--user-bubble', th.userBubble);
  root.setProperty('--assistant-bubble', th.assistantBubble);
}
// Safe hex-color helpers: we intentionally avoid <input type="color"> because its
// native OS color-picker overlay can freeze the page on some Android browsers
// (notably older Huawei/EMUI WebViews) when triggered from inside a modal <dialog>.
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
function isValidHex(v){ return typeof v === 'string' && HEX_COLOR_RE.test(v); }
function updateSwatchFor(input){
  if(!input) return;
  const swatch = input.id
    ? document.querySelector('.color-swatch[data-for="'+input.id+'"]')
    : (input.previousElementSibling && input.previousElementSibling.classList && input.previousElementSibling.classList.contains('color-swatch') ? input.previousElementSibling : null);
  if(swatch && isValidHex(input.value)) swatch.style.background = input.value;
}
let lastFocusedColorInput = null;
document.addEventListener('focusin', (e) => {
  if(e.target && e.target.classList && e.target.classList.contains('hex-color-input')) lastFocusedColorInput = e.target;
});
document.addEventListener('input', (e) => {
  if(e.target && e.target.classList && e.target.classList.contains('hex-color-input')) updateSwatchFor(e.target);
});
const COLOR_PRESETS = ['#6b7280','#10a37f','#4285f4','#ff0000','#d97757','#6467f2','#20808d','#ff7000','#4d6bfe','#39594d','#eef0f6','#0a0b10','#ffffff','#000000','#ff4d6d','#00c2a8'];
function buildColorPresetsRow(){
  const row = $('#colorPresetsRow');
  if(!row || row.children.length) return;
  COLOR_PRESETS.forEach(hex => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = hex;
    btn.style.cssText = 'width:26px; height:26px; border-radius:50%; border:1px solid rgba(255,255,255,0.25); background:'+hex+'; cursor:pointer; padding:0;';
    btn.onclick = () => {
      const target = lastFocusedColorInput || $('#themeAccent');
      if(!target) return;
      target.value = hex;
      updateSwatchFor(target);
    };
    row.appendChild(btn);
  });
}
function buildProviderColorGrid(){
  const grid = $('#providerColorGrid');
  if(!grid) return;
  const colors = getProviderColors();
  grid.innerHTML = '';
  Object.keys(PROVIDER_COLOR_DEFAULTS).forEach(name => {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'display:flex; flex-direction:column; gap:4px; font-size:12px;';
    const span = document.createElement('span');
    span.textContent = name;
    const fieldWrap = document.createElement('div');
    fieldWrap.style.cssText = 'display:flex; gap:6px; align-items:center;';
    const swatch = document.createElement('span');
    swatch.className = 'color-swatch';
    const value = colors[name] || PROVIDER_COLOR_DEFAULTS[name];
    swatch.style.cssText = 'width:34px; height:34px; border-radius:8px; flex-shrink:0; border:1px solid rgba(255,255,255,0.2); background:'+value+';';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'hex-color-input';
    input.maxLength = 7;
    input.dataset.providerName = name;
    input.value = value;
    input.style.cssText = 'flex:1; font-family:monospace; height:34px; padding:2px 8px; border-radius:8px;';
    fieldWrap.appendChild(swatch);
    fieldWrap.appendChild(input);
    wrap.appendChild(span);
    wrap.appendChild(fieldWrap);
    grid.appendChild(wrap);
  });
}
function loadThemeToForm(){
  const th = getTheme();
  const THEME_FIELDS = {themeAccent:'accent',themeText:'text',themeBg:'bg',themeUserBubble:'userBubble',themeAssistantBubble:'assistantBubble'};
  Object.keys(THEME_FIELDS).forEach(id => { const el = $('#'+id); if(!el) return; el.value = th[THEME_FIELDS[id]]; updateSwatchFor(el); });
  buildColorPresetsRow();
  buildProviderColorGrid();
  try { buildBg3DPicker(); } catch(e) { console.error(e); }
}
function saveThemeFromForm(){
  const cur = getTheme();
  const pick = (id, fb) => { const el = $('#'+id); return (el && isValidHex(el.value)) ? el.value : fb; };
  const th = {
    accent: pick('themeAccent', cur.accent),
    text: pick('themeText', cur.text),
    bg: pick('themeBg', cur.bg),
    userBubble: pick('themeUserBubble', cur.userBubble),
    assistantBubble: pick('themeAssistantBubble', cur.assistantBubble)
  };
  localStorage.setItem('aiapp_theme', JSON.stringify(th));
  const inputs = document.querySelectorAll('#providerColorGrid input.hex-color-input');
  if(inputs.length){
    const colors = {}; const defaults = getProviderColors();
    inputs.forEach(inp => { colors[inp.dataset.providerName] = isValidHex(inp.value) ? inp.value : defaults[inp.dataset.providerName]; });
    localStorage.setItem('aiapp_provider_colors', JSON.stringify(colors));
  }
  applyTheme();
  renderMessages();
}
applyTheme();
document.addEventListener('DOMContentLoaded', applyTheme);

// ===== 3D animated background system (Vanta.js) =====
const BG3D_EFFECTS = [
  { id: 'none',     emoji: '🚫', ar: 'بدون خلفية',        en: 'No background',   fr: 'Sans arrière-plan',      hi: 'बिना पृष्ठभूमि',        ur: 'بغیر پس منظر',        bn: "কোনো ব্যাকগ্রাউন্ড নেই", ne: "पृष्ठभूमि छैन", lib: null },
  /* v-bg-galaxy (فيديو المالك ٢٨ سبتمبر «اريد تضيف هذي … خلفية ٣ الابعاد»): مجرّة لا نهائية — نجوم كثيفة تطير نحوك من المركز */
  { id: 'galaxy',   emoji: '🌠', ar: 'مجرّة لا نهائية',     en: 'Endless Galaxy',    fr: 'Galaxie infinie',        hi: 'अनंत आकाशगंगा',         ur: 'لامتناہی کہکشاں',     bn: "অসীম ছায়াপথ", ne: "अनन्त आकाशगंगा", es: 'Galaxia infinita', zh: '无尽星河', fil: 'Walang-hanggang Galaksiya', ind: 'Galaksi Tanpa Batas', ml: 'അനന്ത ഗാലക്സി', ru: 'Бесконечная галактика', tr: 'Sonsuz Galaksi', lib: 'custom' },
  { id: 'net',      emoji: '🕸️', ar: 'شبكة سلكية',        en: 'Wire Network',    fr: 'Réseau filaire',         hi: 'तार नेटवर्क',          ur: 'تار نیٹ ورک',        bn: "ওয়্যার নেটওয়ার্ক", ne: "तार नेटवर्क", lib: 'three' },
  { id: 'waves',    emoji: '🌊', ar: 'أمواج سائلة',        en: 'Waves',           fr: 'Vagues',                 hi: 'लहरें',                ur: 'لہریں',              bn: "তরঙ্গ", ne: "लहरहरू", lib: 'three' },
  { id: 'fog',      emoji: '🌫️', ar: 'ضباب متحرك',        en: 'Fog',             fr: 'Brouillard',             hi: 'कोहरा',                ur: 'دھند',               bn: "কুয়াশা", ne: "कुहिरो", lib: 'three' },
  { id: 'globe',    emoji: '🌐', ar: 'كرة أرضية',          en: 'Globe',           fr: 'Globe',                  hi: 'ग्लोब',                ur: 'گلوب',               bn: "গ্লোব", ne: "ग्लोब", lib: 'three' },
  { id: 'rings',    emoji: '💍', ar: 'حلقات دوارة',        en: 'Rings',           fr: 'Anneaux',                hi: 'छल्ले',                ur: 'حلقے',               bn: "রিং", ne: "घण्टी", lib: 'three' },
  { id: 'halo',     emoji: '✨', ar: 'هالة ضوئية',         en: 'Halo',            fr: 'Halo',                   hi: 'प्रभामंडल',            ur: 'ہالہ',               bn: "হ্যালো", ne: "हेलो", lib: 'three' },
  { id: 'dots',     emoji: '⚪', ar: 'نقاط نابضة',         en: 'Pulsing Dots',    fr: 'Points pulsants',        hi: 'स्पंदित बिंदु',         ur: 'دھڑکتے نقطے',        bn: "স্পন্দিত বিন্দু", ne: "पल्सिङ डट्स", lib: 'three' },
  { id: 'birds',    emoji: '🐦', ar: 'جزيئات طائرة',       en: 'Birds',           fr: 'Oiseaux',                hi: 'पक्षी',                ur: 'پرندے',              bn: "পাখি", ne: "चराहरू", lib: 'three' },
  { id: 'clouds',   emoji: '☁️', ar: 'غيوم',              en: 'Clouds',          fr: 'Nuages',                 hi: 'बादल',                 ur: 'بادل',               bn: "মেঘ", ne: "बादल", lib: 'three' },
  { id: 'clouds2',  emoji: '🌥️', ar: 'غيوم متقدمة',       en: 'Clouds 2',        fr: 'Nuages 2',               hi: 'बादल 2',               ur: 'بادل 2',             bn: "মেঘ 2", ne: "बादल २", lib: 'three' },
  { id: 'trunk',    emoji: '🌳', ar: 'أشعة جذعية',         en: 'Trunk',           fr: 'Tronc',                  hi: 'तना',                  ur: 'تنا',                bn: "কাণ্ড", ne: "ट्रंक", lib: 'p5' },
  { id: 'topology', emoji: '🔺', ar: 'طبوغرافيا نقطية',    en: 'Topology',        fr: 'Topologie',              hi: 'स्थलाकृति',            ur: 'ٹوپولوجی',           bn: "টপোলজি", ne: "टोपोलोजी", lib: 'p5' },
  { id: 'cells',    emoji: '🦠', ar: 'خلايا عضوية',        en: 'Cells',           fr: 'Cellules',               hi: 'कोशिकाएं',             ur: 'خلیات',              bn: "কোষ", ne: "कक्षहरू", lib: 'p5' },
  { id: 'ocean',      emoji: '🌊', ar: 'أمواج المحيط',        en: 'Ocean Waves',       fr: 'Vagues océaniques',      hi: 'समुद्री लहरें',         ur: 'سمندری لہریں',       bn: "মহাসাগরের ঢেউ", ne: "महासागर लहरहरू", lib: 'custom' },
  { id: 'bubbles',    emoji: '🫧', ar: 'فقاعات تحت الماء',     en: 'Underwater Bubbles',fr: 'Bulles sous-marines',    hi: 'पानी के नीचे बुलबुले', ur: 'زیر آب بلبلے',       bn: "পানির নিচের বুদবুদ", ne: "पानीमुनि बुलबुले", lib: 'custom' },
  { id: 'stars',      emoji: '🌌', ar: 'سماء ليلية نجمية',     en: 'Starry Night',      fr: 'Nuit étoilée',           hi: 'तारों भरी रात',        ur: 'تاروں بھری رات',     bn: "তারার রাত", ne: "तारायुक्त रात", lib: 'custom' },
  { id: 'snow',       emoji: '❄️', ar: 'تساقط الثلج',         en: 'Snowfall',          fr: 'Chute de neige',         hi: 'बर्फबारी',              ur: 'برف باری',           bn: "তুষারপাত", ne: "हिमपात", lib: 'custom' },
  { id: 'rain',       emoji: '🌧️', ar: 'أمطار هادئة',         en: 'Gentle Rain',       fr: 'Pluie douce',            hi: 'हल्की बारिश',           ur: 'ہلکی بارش',          bn: "মৃদু বৃষ্টি", ne: "हल्का वर्षा", lib: 'custom' },
  { id: 'fireflies',  emoji: '🌳', ar: 'يراعات الغابة',        en: 'Forest Fireflies',  fr: 'Lucioles de forêt',      hi: 'जंगल की जुगनू',         ur: 'جنگل کے جگنو',       bn: "বন ফায়ারফ্লাইস", ne: "वन फायरफ्लाइज", lib: 'custom' }
];
function bgEffLabel(eff){
  /* v-bg-galaxy: رمز الإندونيسيّة 'id' هو مفتاح الخيار نفسه — فكان يُعرض المعرّف الخامّ (net/waves…) اسمًا؛ اسمها في 'ind' */
  return eff[lang === 'id' ? 'ind' : lang] || eff.en;
}
const loadedScripts = {};
function loadScriptOnce(url){
  if(loadedScripts[url]) return loadedScripts[url];
  loadedScripts[url] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('failed to load ' + url));
    document.head.appendChild(s);
  });
  return loadedScripts[url];
}
async function ensureBg3DDeps(lib){
  if(lib === 'three'){
    await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js');
  } else if(lib === 'p5'){
    await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js');
  }
}
async function ensureVantaEffectScript(id){
  await loadScriptOnce('https://cdn.jsdelivr.net/npm/vanta@0.5.24/dist/vanta.' + id + '.min.js');
}
let currentVantaEffect = null;
let bg3dGen = 0; /* v-audit-uicore: جيل الاختيار — نداء applyBg3D أقدم ينتظر سكربتاته لا يُنشئ أثره فوق اختيار أحدث */
let bg3dAutoTimer = null;
let currentCustomBg = null; // {raf, resizeHandler, canvas}
function destroyBg3D(){
  if(currentVantaEffect){
    try { currentVantaEffect.destroy(); } catch(e){ __swallow(e, "misc:app-05-ui#30"); }
    currentVantaEffect = null;
  }
  if(currentCustomBg){
    try { cancelAnimationFrame(currentCustomBg.raf); } catch(e){ __swallow(e, "misc:app-05-ui#31"); }
    if(currentCustomBg.resizeHandler) window.removeEventListener('resize', currentCustomBg.resizeHandler);
    currentCustomBg = null;
  }
  const el = document.getElementById('vantaBg');
  if(el) el.innerHTML = '';
}
// v444: لوحة ألوان موحّدة — كلّ خلفيّات 3D تقرأ منها فتتبع الوضع الفاتح/الداكن
function bg3dPalette(){
  const light = document.documentElement.getAttribute('data-mode') === 'light';
  if(!light) return { light:false, bgHex:0x0a0b10,
    oceanTop:'#04101f', oceanBot:'#062a44',
    wave:['rgba(30,140,190,0.55)','rgba(20,100,160,0.55)','rgba(10,60,110,0.6)'],
    deep:'#03101c', bubble:'140,220,255',
    skyTop:'#01030a', skyBot:'#0a1330', star:'255,255,255',
    snowBg:'#0b1220', flake:'255,255,255,0.85',
    rainBg:'rgba(8,12,20,1)', rainLine:'rgba(160,200,255,0.35)',
    forest:'#020a05', glow:'200,255,120', fly:'220,255,150',
    galaxyBg:'#000000', galaxyStar:'255,255,255' };
  return { light:true, bgHex:0xeef2f8,
    oceanTop:'#f3f7fc', oceanBot:'#dbe6f2',
    wave:['rgba(120,165,205,0.40)','rgba(95,140,185,0.40)','rgba(70,115,165,0.45)'],
    deep:'#eaf1f8', bubble:'45,105,155',
    skyTop:'#f4f7fc', skyBot:'#dde6f3', star:'55,72,105',
    snowBg:'#e9eff7', flake:'95,120,155,0.85',
    rainBg:'rgba(234,239,246,1)', rainLine:'rgba(80,120,170,0.45)',
    forest:'#eef4e8', glow:'110,150,45', fly:'120,160,50',
    galaxyBg:'#eef2f8', galaxyStar:'55,72,105' };
}
// مؤثّرات Vanta التي تتجاهل backgroundColor لها مفاتيحها الخاصّة — في الوضع الفاتح فقط
const BG3D_LIGHT_EXTRA = {
  waves:   { color: 0x9fb4cc },
  fog:     { baseColor: 0xeef2f8, highlightColor: 0xffffff, midtoneColor: 0xc9d8ea, lowlightColor: 0x93a8c2, blurFactor: 0.6 },
  cells:   { color1: 0xd3ddec, color2: 0x8fa5c0 },
  clouds:  { skyColor: 0xdfe9f5, cloudColor: 0xffffff, cloudShadowColor: 0xbecbdc, sunColor: 0xffffff, sunGlareColor: 0xf1f5fa, sunlightColor: 0xffffff },
  clouds2: { skyColor: 0xdfe9f5, cloudColor: 0xffffff, lightColor: 0xffffff }
};
// v-bg-galaxy — خلفيّة «مجرّة لا نهائيّة»: حقل نجوم ثلاثيّ الأبعاد حقيقيّ بإسقاط منظوريّ من مركز الشاشة.
// كلّ نجم (x, y, z) موزّع بانتظام داخل هرم الرؤية؛ الكاميرا تتقدّم (z يتناقص) فيتحرّك النجم على الشاشة نحو الخارج
// بمعدّل سرعة/z. يولد النجم على المستوى البعيد حيث الضباب يخفيه كاملًا، ويظهر تدريجيًّا كلّما اقترب، ويُعاد إلى
// البعيد حين يخرج من الشاشة أو يبلغ المستوى القريب — فلا فاصل حلقة ولا نجم يقفز من العدم، والكثافة ثابتة أبدًا.
// الرسم: canvas 2D بكتابة البكسلات مباشرة (ImageData + putImageData واحد في الإطار). الخافت (الأغلبيّة) يُوزَّع
// ثنائيّ الخطّ على ٤ بكسلات، والأسطع نواة غاوسيّة محسوبة مسبقًا لكلّ حجم ولكلّ موضع دون البكسل، فالحركة ناعمة بلا
// قفز بكسليّ. السطوع يُجمع جمعًا ويُلوَّن بجدول (خلفيّة ← نجم) من لوحة الوضع الحاليّ فيتبع الفاتح/الداكن فورًا.
// الأداء: قائمة الرسم تُرتَّب بالعدّ حسب شريط الصفّ، والمسح يسبق النثر شريطًا شريطًا فتبقى الكتابة في المخبئ؛
// والإطارات محدودة بـ≤60/ث (≤30/ث على اللمس، أو حين تغلو كلفة الإطار) والحركة بالزمن لا بعدد الإطارات.
function bg3dGalaxy(canvas, getPalette) {
  var ctx = canvas.getContext('2d', { alpha: false });
  // ——— ثوابت المشهد (مضبوطة على قياسات الفيديو) ———
  var Z_FAR = 1, Z_NEAR = 0.08;
  var SPEED = 0.156;           // وحدة عمق/ثانية → معدّل التدفّق الشعاعيّ سرعة/z (وسيطه ≈0.24/ث كالفيديو)
  var FOG_Z = 0.94;            // أبعد من هذا يخفت النجم بالضباب حتّى يختفي عند Z_FAR (ظهور تدريجيّ ≈0.4 ث)
  var NEAR_Z = 0.2;            // أقرب من هذا يتلاشى قبل المستوى القريب
  var GAIN_Z = 0.7, GAIN_MAX = 1.35;        // كسب السطوع بالقرب: sqrt(GAIN_Z/z) بسقف
  var KNEE = 205, KNEE_S = 0.35;            // فوق الركبة يُضغط السطوع: قلّة فقط تبلغ الإشباع كما في الفيديو
  var POOL_DENS = 12000;       // نجوم الحوض لكلّ ميغابكسل من اللوحة (≈8400 نجم مرئيّ لكلّ ميغابكسل)
  var MAX_STARS = 52000;
  // شبكة الرسم بمقياس بكسل الفيديو: بكسل لكلّ بكسل CSS على الحاسوب، وضلع أقصر ≥ GRID على الجوّال (دقّة الفيديو
  // نفسه على الهاتف)، بسقف E_MAX لكلّ بكسل CSS وسقف بكسلات للذاكرة والكلفة. لا تصغير تحت بكسل الجهاز قبل السقف:
  // اللوحة المصغَّرة يكبّرها المركّب ببطء على دقّة 1.
  var GRID = 564, E_MAX = 2, PIX_BUDGET = 4200000, MAX_SIDE = 16384;
  var LIFT = 4;                // رفع خفيف للخلفيّة الداكنة (سواد الفيديو ليس صفرًا)
  var LIGHT_K = 0.8;           // النجوم الداكنة على الخلفيّة الفاتحة أهدأ قليلًا
  var MIN_V = 2.5;             // أخفت مساهمة تُكتب (مستوى من 255)
  var QP = 8;                  // مواضع دون البكسل لكلّ محور للنوى الغاوسيّة
  var NORM_P = 0.42;           // تطبيع عبر المواضع: 0 = ثبات الذروة، 0.5 = ثبات معيار L2 — وسط يمنع الوميض أثناء الحركة
  var SIG0 = 0.40, SIGS = 0.05, NSIG = 18;  // أحجام النوى (σ بالبكسل): 0.40..1.25
  var SIG_A0 = 100, SIG_K = 0.0012;         // نموّ الحجم مع السطوع
  var BIG_A0 = 225, BIG_A1 = 340, BIG_SIG = 0.9;  // الأسطع هو الأعرض: σ يرتفع بنعومة إلى BIG_SIG
  var SOFT_SHARE = 0.006, SOFT_M0 = 90, SOFT_M1 = 190, SOFT_SIG = 1.25; // قلّة ناعمة كبيرة خافتة
  var BIL_SHARP = 1.6;         // تحديب الكسر دون البكسل للخافت (1 = ثنائيّ خطّيّ صرف)
  var BIL_A = 150;             // أخفت من هذا: توزيع ثنائيّ الخطّ السريع بدل النواة
  var ROWS = 16;               // ارتفاع شريط الترتيب والمسح
  var NBZ = 2048;              // دقّة جدول السطوع بالعمق
  // الإيقاع: هدف 60 إطارًا/ث (الشاشات 120/144 هرتز ترسم إطارًا من كلّ اثنين أو ثلاثة بإيقاع منتظم)، و30 إطارًا/ث
  // — معدّل الفيديو نفسه — على أجهزة اللمس (بطّاريّة، ومركّب برمجيّ في WebView) أو حين يتجاوز متوسّط كلفة الإطار
  // PACE_HI م‌ث، والعودة إلى 60 تحت PACE_LO. الإطارات الأولى بعد تغيير الحجم (تسخين المترجم) لا تُحتسب.
  var FAST_MS = 1000 / 60, SLOW_MS = 1000 / 30;
  var PACE_HI = 5.5, PACE_LO = 4, PACE_WARM = 20;
  // ألوان احتياطيّة لكلّ وضع حين تنقص اللوحة مفاتيح المجرّة أو تفسد
  var DEF_DARK = ['#000000', '255,255,255'], DEF_LIGHT = ['#eef2f8', '55,72,105'];
  // توزيع السطوع الذاتيّ (مقلوب التوزيع التراكميّ) — مستوى 0..255 عند كسب 1، مضبوط على ذرى نجوم الفيديو
  var QU = [0, 0.15, 0.42, 0.73, 0.9, 0.97, 0.995, 1];
  var QV = [14, 51, 76, 122, 190, 258, 310, 370];

  // ——— الحالة ———
  var W = 0, H = 0, E = 0, cx = 0, cy = 0, scale = 1, halfX = 1, halfY = 1, margin = 4;
  var cssW0 = 0, cssH0 = 0, dpr0 = 0;
  var N = 0, X = null, Y = null, Z = null, M = null;
  var DK = null, DA = null, DB = null, DX = null, DY = null, DQ = null, order = null, cnt = null, nb = 0; // قائمة الرسم للإطار
  var img = null, u32 = null;
  var LUT = new Int32Array(256), INV = new Uint8Array(256), chShift = 0, palKey = null;
  var KOFF = null, KLEN = null, KD = null, KX = null, KY = null, KW = null, kdW = -1, siSoft = 0;
  var SF = new Float32Array(16), BN = new Float32Array(256), BZ = new Float32Array(NBZ + 2), SIA = new Uint8Array(1024);
  var lastT = -1, lastCall = -1, frameMs = FAST_MS, skip = 0, seed = 20260928, cost = 0, halfRate = false, rendered = 0;
  var LE = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 4;
  var touch = false;
  try { touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (err) { touch = false; /* متصفّح بلا matchMedia: نعامله كحاسوب */ }

  function rnd() { // مولّد حتميّ سريع (mulberry32)
    seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function magSample() {
    var u = rnd(), i = 1;
    while (i < QU.length - 1 && u > QU[i]) i++;
    return QV[i - 1] + (QV[i] - QV[i - 1]) * (u - QU[i - 1]) / (QU[i] - QU[i - 1]);
  }
  function mag() { return rnd() < SOFT_SHARE ? -(SOFT_M0 + rnd() * (SOFT_M1 - SOFT_M0)) : magSample(); } // الناعمة الكبيرة بسطوع سالب
  function place(i, z) { // موضع منتظم على مقطع الهرم عند العمق z
    X[i] = (rnd() * 2 - 1) * halfX * z;
    Y[i] = (rnd() * 2 - 1) * halfY * z;
    Z[i] = z;
    M[i] = mag();
  }
  var A3 = Math.pow(Z_NEAR / Z_FAR, 3);
  function steadyZ() { return Math.cbrt(A3 + rnd() * (1 - A3)) * Z_FAR; } // الحالة المستقرّة: كثافة منتظمة في الحجم (∝ z²)

  // جداول ثابتة: السطوع بالعمق (ضباب × كسب × تلاشٍ قريب)، وتطبيع الثنائيّ الخطّ، وفئة الحجم بالسطوع
  (function () {
    for (var j = 0; j <= NBZ + 1; j++) {
      var z = Z_NEAR + (Z_FAR - Z_NEAR) * Math.min(j, NBZ) / NBZ;
      var f = Math.min(1, Math.max(0, (Z_FAR - z) / (Z_FAR - FOG_Z)));
      f = f * f * (3 - 2 * f);
      if (z < NEAR_Z) { var n = (z - Z_NEAR) / (NEAR_Z - Z_NEAR); f *= n * n * (3 - 2 * n); }
      BZ[j] = f * Math.min(GAIN_MAX, Math.sqrt(GAIN_Z / z));
    }
    for (var e = 0; e < 16; e++) { // الكسر دون البكسل مُحدَّبًا قليلًا نحو أقرب بكسل: نجوم أحدّ والحركة متّصلة
      var u = e / 16 + 1 / 32, ua = Math.pow(u, BIL_SHARP), ub = Math.pow(1 - u, BIL_SHARP);
      SF[e] = ua / (ua + ub);
    }
    for (var q = 0; q < 256; q++) {
      var bx = SF[q & 15], by = SF[q >> 4];
      BN[q] = Math.pow(1 / ((bx * bx + (1 - bx) * (1 - bx)) * (by * by + (1 - by) * (1 - by))), NORM_P);
    }
    for (var a = 0; a < 1024; a++) {
      var t = Math.min(1, Math.max(0, (a - BIG_A0) / (BIG_A1 - BIG_A0)));
      var sg = SIG0 + (a > SIG_A0 ? (a - SIG_A0) * SIG_K : 0);
      sg += (BIG_SIG - sg) * t * t * (3 - 2 * t);
      SIA[a] = Math.max(0, Math.min(NSIG - 1, Math.round((sg - SIG0) / SIGS)));
    }
    siSoft = Math.min(NSIG - 1, Math.round((SOFT_SIG - SIG0) / SIGS));
  })();

  // نوى غاوسيّة (تُبنى مرّة واحدة): لكلّ σ ولكلّ موضع دون البكسل قائمة خلايا (إزاحة، وزن) مرتّبة تنازليًّا بالوزن
  // (يُقطع عند الخافت)، ذروتها 1 حين يتوسّط النجم البكسل، ومعيارها ثابت عبر المواضع. إزاحة الخليّة في المخزن
  // (dy·W + dx) وحدها تعتمد على عرض اللوحة فتُعاد في buildOffsets عند تغيّره.
  (function () {
    var nk = NSIG * QP * QP, cells = [], k = 0, maxR = 0;
    KOFF = new Int32Array(nk); KLEN = new Int32Array(nk);
    for (var s = 0; s < NSIG; s++) {
      var sig = SIG0 + s * SIGS, i2s = 1 / (2 * sig * sig), R = Math.ceil(sig * 2.4 + 0.5), s0 = 0;
      if (R > maxR) maxR = R;
      for (var yy = -R; yy <= R; yy++) for (var xx = -R; xx <= R; xx++) s0 += Math.exp(-2 * (xx * xx + yy * yy) * i2s);
      for (var qy = 0; qy < QP; qy++) for (var qx = 0; qx < QP; qx++) {
        var ox = (qx + 0.5) / QP, oy = (qy + 0.5) / QP, list = [], sum = 0, c;
        for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
          var ex = dx + 0.5 - ox, ey = dy + 0.5 - oy, w = Math.exp(-(ex * ex + ey * ey) * i2s);
          sum += w * w; list.push([dx, dy, w]);
        }
        var sc = Math.pow(s0 / sum, NORM_P), kept = [];
        for (c = 0; c < list.length; c++) { list[c][2] *= sc; if (list[c][2] >= 0.006) kept.push(list[c]); }
        kept.sort(function (p1, p2) { return p2[2] - p1[2]; });
        KOFF[k] = cells.length; KLEN[k] = kept.length;
        for (c = 0; c < kept.length; c++) cells.push(kept[c]);
        k++;
      }
    }
    KD = new Int32Array(cells.length); KX = new Int8Array(cells.length); KY = new Int8Array(cells.length); KW = new Float32Array(cells.length);
    for (var j = 0; j < cells.length; j++) { KX[j] = cells[j][0]; KY[j] = cells[j][1]; KW[j] = cells[j][2]; }
    margin = maxR + 1;
  })();
  function buildOffsets(w) {
    if (kdW === w) return;
    kdW = w;
    for (var j = 0; j < KD.length; j++) KD[j] = KY[j] * w + KX[j];
  }

  // لون من '#rgb' أو '#rrggbb' أو 'r,g,b' أو 'rgb(r,g,b)'؛ null إن لم يصلح (فيُستعمل لون الوضع الاحتياطيّ)
  function parseColor(s) {
    s = String(s == null ? '' : s).trim();
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
      var v = parseInt(h, 16);
      return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    }
    var p = s.replace(/^rgba?\(|\)$/gi, '').split(','), out = [];
    if (p.length < 3) return null;
    for (var k = 0; k < 3; k++) {
      var c = parseFloat(p[k]);
      if (!(c === c) || !isFinite(c)) return null;
      out.push(Math.max(0, Math.min(255, Math.round(c))));
    }
    return out;
  }
  // جدول اللون لكلّ مستوى، ومقلوبه من القناة الأوسع مدًى (لجمع سطوع النجوم المتراكبة دون مخزن إضافيّ).
  // يُعاد بناؤه فقط حين تتغيّر نصوص اللوحة، فقلب الوضع حيًّا لا يكلّف شيئًا في الإطارات الأخرى.
  function updatePalette(P) {
    P = P || {};
    var light = !!P.light, key = (light ? 'L' : 'D') + P.galaxyBg + '|' + P.galaxyStar;
    if (key === palKey) return;
    palKey = key;
    var def = light ? DEF_LIGHT : DEF_DARK;
    var bg = parseColor(P.galaxyBg) || parseColor(def[0]), sc = parseColor(P.galaxyStar) || parseColor(def[1]);
    var k = light ? LIGHT_K : 1, ch = 0, i, j, col = [];
    if (!light) for (j = 0; j < 3; j++) bg[j] += (sc[j] - bg[j]) * LIFT / 255;
    for (j = 1; j < 3; j++) if (Math.abs(sc[j] - bg[j]) > Math.abs(sc[ch] - bg[ch])) ch = j;
    for (i = 0; i < 256; i++) {
      var a = Math.min(1, i / 255 * k);
      var r = Math.round(bg[0] + (sc[0] - bg[0]) * a), g = Math.round(bg[1] + (sc[1] - bg[1]) * a), b = Math.round(bg[2] + (sc[2] - bg[2]) * a);
      col.push([r, g, b][ch]);
      LUT[i] = LE ? ((255 << 24) | (b << 16) | (g << 8) | r) : ((r << 24) | (g << 16) | (b << 8) | 255);
    }
    chShift = LE ? ch * 8 : (3 - ch) * 8;
    INV.fill(0);                       // INV[قيمة القناة] = أعلى مستوى يعطيها؛ والخلفيّة نفسها مستوى 0
    for (i = 0; i < 256; i++) INV[col[i]] = i;
    INV[col[0]] = 0;
  }

  function alloc(n) {
    N = n;
    X = new Float32Array(N); Y = new Float32Array(N); Z = new Float32Array(N); M = new Float32Array(N);
    DK = new Int32Array(N); DA = new Float32Array(N); DB = new Int32Array(N); DX = new Int32Array(N); DY = new Int32Array(N); DQ = new Uint16Array(N); order = new Int32Array(N);
  }
  function resize(cssW, cssH, devicePR) {
    cssW = Math.max(1, Math.round(+cssW) || 1); cssH = Math.max(1, Math.round(+cssH) || 1);
    var dp = +devicePR > 0 && isFinite(+devicePR) ? +devicePR : 1;
    // لوحة المفاتيح على اللمس تقصّر الارتفاع وحده: الخلفيّة ثابتة بملء الشاشة فتبقى كما هي (تغطّيها اللوحة فقط)،
    // بلا إعادة بذر ولا انتقال لمركز الطيران؛ وعند إغلاقها يعود الارتفاع نفسه فلا يتغيّر شيء
    // (المراجعة: قصر الارتفاع وحده بلا حقل كتابة مركَّز ليس لوحة مفاتيح — تقسيم الشاشة في أندرويد مثلًا — فيُحجَّم عاديًّا)
    var ae = typeof document !== 'undefined' ? document.activeElement : null;
    var typing = !!ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || !!ae.isContentEditable);
    if (touch && typing && X && cssW === cssW0 && dp === dpr0 && cssH < cssH0) return;
    var e = Math.min(E_MAX, dp, Math.max(1, GRID / Math.min(cssW, cssH)));
    if (cssW * cssH * e * e > PIX_BUDGET) e = Math.sqrt(PIX_BUDGET / (cssW * cssH));
    e = Math.min(e, MAX_SIDE / Math.max(cssW, cssH));   // أبعاد شاذّة: لا ضلع فوق حدّ المتصفّح
    var nw = Math.max(1, Math.round(cssW * e)), nh = Math.max(1, Math.round(cssH * e));
    canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
    cssW0 = cssW; cssH0 = cssH; dpr0 = dp;
    rendered = 0; cost = 0; halfRate = false; skip = 0; // الإيقاع يُقاس من جديد بالحجم الجديد
    if (X && nw === W && nh === H) return;               // حجم الجهاز نفسه: لا شيء يُعاد بناؤه
    var oW = W, oH = H, ocx = cx, ocy = cy, oScale = scale, oMargin = margin, k = E ? e / E : 1;
    canvas.width = nw; canvas.height = nh;
    skip = 1 << 30;                                      // اللوحة المعاد تحجيمها سوداء (alpha:false): الإطار التالي يُرسم حتمًا ولا يُترك
    W = nw; H = nh; E = e; cx = W / 2; cy = H / 2;
    scale = Math.max(W, H) / 2;
    halfX = (W / 2 + margin) / scale; halfY = (H / 2 + margin) / scale;
    buildOffsets(W);
    img = ctx.createImageData(W, H);
    u32 = new Int32Array(img.data.buffer);
    nb = Math.ceil((H + 2 * margin) / ROWS) + 1; cnt = new Int32Array(nb + 1);
    var want = Math.max(300, Math.min(MAX_STARS, Math.round(POOL_DENS * W * H / 1e6)));
    var oX = X, oY = Y, oZ = Z, oM = M, oN = N, i, j, z, sx, sy;
    var x0 = -margin, x1 = W + margin, y0 = -margin, y1 = H + margin;
    if (!X || Math.abs(k - 1) > 0.03) { // أوّل مرّة، أو تغيّر مقياس الشبكة: بذر بالحالة المستقرّة
      alloc(want);
      for (i = 0; i < N; i++) place(i, steadyZ());
      return;
    }
    // غير ذلك: كلّ نجم يبقى في موضعه نفسه على الشاشة (اللوحة مثبّتة من أعلى اليسار)، ومن يخرج من الإطار الجديد
    // يُترك؛ والمساحة المكشوفة حديثًا (لم تكن مرئيّة) تُملأ بنجوم الحالة المستقرّة — فلا قطع ولا فراغ ولا ظهور مفاجئ.
    var keep = new Int32Array(oN), nk = 0;
    for (i = 0; i < oN; i++) {
      z = oZ[i]; sx = (ocx + oX[i] * oScale / z) * k; sy = (ocy + oY[i] * oScale / z) * k;
      if (sx >= x0 && sx < x1 && sy >= y0 && sy < y1) keep[nk++] = i;
    }
    // المستطيل القديم بإحداثيّات اللوحة الجديدة، ومساحة الجديد منه فقط
    var ox0 = -oMargin * k, ox1 = (oW + oMargin) * k, oy0 = -oMargin * k, oy1 = (oH + oMargin) * k;
    var area = (x1 - x0) * (y1 - y0);
    var over = Math.max(0, Math.min(x1, ox1) - Math.max(x0, ox0)) * Math.max(0, Math.min(y1, oy1) - Math.max(y0, oy0));
    var nFill = Math.round(want * Math.max(0, area - over) / area);
    alloc(Math.max(want, nk + nFill));
    for (j = 0; j < nk; j++) {
      i = keep[j]; z = oZ[i];
      sx = (ocx + oX[i] * oScale / z) * k; sy = (ocy + oY[i] * oScale / z) * k;
      X[j] = (sx - cx) * z / scale; Y[j] = (sy - cy) * z / scale; Z[j] = z; M[j] = oM[i];
    }
    for (; j < nk + nFill; j++) {
      for (var tries = 0; tries < 64; tries++) {
        sx = x0 + rnd() * (x1 - x0); sy = y0 + rnd() * (y1 - y0);
        if (sx < ox0 || sx >= ox1 || sy < oy0 || sy >= oy1) break;
      }
      if (tries === 64) { place(j, Z_FAR - rnd() * 0.02); continue; }
      z = steadyZ();
      X[j] = (sx - cx) * z / scale; Y[j] = (sy - cy) * z / scale; Z[j] = z; M[j] = mag();
    }
    for (; j < N; j++) place(j, Z_FAR - rnd() * 0.02); // الفائض الإحصائيّ يولد خفيًّا في البعيد
  }

  function addPx(x, y, v) { // كتابة بكسل مع فحص الحدود (للنجوم على حافّة اللوحة فقط)
    if (v < MIN_V || x < 0 || y < 0 || x >= W || y >= H) return;
    var p = y * W + x, lv = INV[(u32[p] >>> chShift) & 255] + ((v + 0.5) | 0);
    u32[p] = LUT[lv > 255 ? 255 : lv];
  }

  function draw(now) {
    now = +now || 0;
    if (!X || !W) return;
    // فاصل الإطارات الفعليّ (متوسّط متحرّك) ← نرسم إطارًا من كلّ n بإيقاع منتظم: ≤60/ث، أو ≤30/ث في الوضع البطيء
    if (lastCall >= 0) { var gap = now - lastCall; if (gap > 1 && gap < 100) frameMs += (gap - frameMs) * 0.1; }
    lastCall = now;
    var every = Math.max(1, Math.ceil((halfRate || touch ? SLOW_MS : FAST_MS) / frameMs - 0.3));
    if (lastT >= 0 && ++skip < every) return;           // إطار متروك: اللوحة كما هي
    skip = 0;
    var t0 = performance.now();
    render(now);
    var ms = performance.now() - t0;
    if (++rendered <= PACE_WARM) return;
    cost = cost ? cost * 0.9 + ms * 0.1 : ms;
    if (!halfRate && cost > PACE_HI) halfRate = true; else if (halfRate && cost < PACE_LO) halfRate = false;
  }
  function render(now) {
    updatePalette(typeof getPalette === 'function' ? getPalette() : null);
    var dt = lastT < 0 ? 0 : (now - lastT) / 1000;
    lastT = now;
    if (!(dt > 0)) dt = 0; else if (dt > 0.1) dt = 0.1;
    var Wm = W, Hm = H, mg = margin, rows = ROWS, i, d, b;
    // ١) الحركة والسطوع لكلّ النجوم، وجمع المرئيّ منها في قائمة رسم مع عدّها بشرائط الصفوف
    var Xa = X, Ya = Y, Za = Z, Ma = M, Bz = BZ, Sa = SIA;
    var dz = SPEED * dt, sc = scale, x0 = -mg, x1 = W + mg, y0 = -mg, y1 = H + mg, zn = Z_NEAR, bzk = NBZ / (Z_FAR - Z_NEAR);
    var QQ = QP * QP, aMin = MIN_V * 1.6, nd = 0;
    cnt.fill(0);
    for (i = 0; i < N; i++) {
      // الكاميرا تتقدّم؛ من يعبر المستوى القريب أو يخرج من الشاشة يولد من جديد في البعيد (خفيًّا في الضباب)
      var z = Za[i] - dz;
      if (z <= zn) { place(i, Z_FAR); continue; }
      Za[i] = z;
      var iz = sc / z, sx = cx + Xa[i] * iz, sy = cy + Ya[i] * iz;
      if (sx < x0 || sx >= x1 || sy < y0 || sy >= y1) { place(i, Z_FAR); continue; }
      // السطوع: ذاتيّ × ضباب البعد × كسب القرب × تلاشي المستوى القريب؛ ثمّ الحجم منه
      var m = Ma[i], soft = m < 0, A = (soft ? -m : m) * Bz[((z - zn) * bzk) | 0];
      if (A < aMin) continue;
      var ai = A | 0; if (ai > 1023) ai = 1023;
      var si = soft ? siSoft : Sa[ai];
      if (A > KNEE) A = KNEE + (A - KNEE) * KNEE_S;
      // الخافت: ثنائيّ الخطّ بين مراكز البكسلات (رمز سالب يحمل الموضع دون البكسل بدقّة 1/16)؛ الأسطع: نواة
      var bil = A < BIL_A && !soft, ax = sx + (bil ? 1023.5 : 1024), ay = sy + (bil ? 1023.5 : 1024), ix = ax | 0, iy = ay | 0;
      var qx = ax - ix, qy = ay - iy;
      DK[nd] = bil ? -1 - ((((qy * 16) | 0) << 4) | ((qx * 16) | 0)) : si * QQ + ((qy * QP) | 0) * QP + ((qx * QP) | 0);
      ix -= 1024; iy -= 1024;
      DA[nd] = A;
      if (ix >= mg && iy >= mg && ix < Wm - mg && iy < Hm - mg) DB[nd] = iy * Wm + ix;
      else { DB[nd] = -1; DX[nd] = ix; DY[nd] = iy; }
      var bk = (iy + mg) / rows | 0;
      DQ[nd] = bk; cnt[bk + 1]++;
      nd++;
    }
    // ٢) ترتيب بالعدّ حسب الشريط لتكون كتابة الذاكرة متتابعة
    for (b = 1; b <= nb; b++) cnt[b] += cnt[b - 1];
    for (d = 0; d < nd; d++) order[cnt[DQ[d]]++] = d;
    // ٣) النثر: المسح يسبق النثر شريطًا شريطًا (فيبقى الشريط الجاري في المخبئ)، والسطوع يُجمع على القناة
    //    الأوسع مدًى ثمّ يُلوَّن من الجدول
    var U = u32, L = LUT, IV = INV, sh = chShift, bg0 = LUT[0], Kw = KW, Kd = KD, Ko = KOFF, Kl = KLEN, minV = MIN_V;
    var filled = 0, o = 0;
    for (b = 0; b < nb; b++) {
      var need = (b + 1) * rows; if (need > Hm) need = Hm;
      if (need > filled) { U.fill(bg0, filled * Wm, need * Wm); filled = need; }
      for (var oEnd = cnt[b]; o < oEnd; o++) {
        d = order[o];
        var kid = DK[d], Aa = DA[d], base = DB[d], c, v, p, lv;
        if (kid < 0) { // خافت: ٤ بكسلات بأوزان ثنائيّة الخطّ
          var fq = -1 - kid, fx = SF[fq & 15], fy = SF[fq >> 4], gx = 1 - fx, gy = 1 - fy;
          Aa *= BN[fq];
          var v0 = Aa * gx * gy, v1 = Aa * fx * gy, v2 = Aa * gx * fy, v3 = Aa * fx * fy;
          if (base >= 0) {
            if (v0 >= minV) { lv = IV[(U[base] >>> sh) & 255] + ((v0 + 0.5) | 0); U[base] = L[lv > 255 ? 255 : lv]; }
            if (v1 >= minV) { p = base + 1; lv = IV[(U[p] >>> sh) & 255] + ((v1 + 0.5) | 0); U[p] = L[lv > 255 ? 255 : lv]; }
            if (v2 >= minV) { p = base + Wm; lv = IV[(U[p] >>> sh) & 255] + ((v2 + 0.5) | 0); U[p] = L[lv > 255 ? 255 : lv]; }
            if (v3 >= minV) { p = base + Wm + 1; lv = IV[(U[p] >>> sh) & 255] + ((v3 + 0.5) | 0); U[p] = L[lv > 255 ? 255 : lv]; }
          } else {
            var ex = DX[d], ey = DY[d];
            addPx(ex, ey, v0); addPx(ex + 1, ey, v1); addPx(ex, ey + 1, v2); addPx(ex + 1, ey + 1, v3);
          }
          continue;
        }
        var c0 = Ko[kid], c1 = c0 + Kl[kid];
        if (base >= 0) {
          for (c = c0; c < c1; c++) {
            v = Aa * Kw[c];
            if (v < minV) break;
            p = base + Kd[c];
            lv = IV[(U[p] >>> sh) & 255] + ((v + 0.5) | 0);
            U[p] = L[lv > 255 ? 255 : lv];
          }
        } else {
          var bx = DX[d], by = DY[d];
          for (c = c0; c < c1; c++) {
            v = Aa * Kw[c];
            if (v < minV) break;
            addPx(bx + KX[c], by + KY[c], v);
          }
        }
      }
    }
    if (filled < Hm) U.fill(bg0, filled * Wm, Hm * Wm);
    ctx.putImageData(img, 0, 0);
  }
  return { resize: resize, draw: draw };
}
/* v-cpu-calm: في رسم هواوي البرمجيّ (html.omCpu من index.html) الخلفيّة المتحرّكة لقطة ثابتة — كانت ٦٠ إطارًا/ث
   كلّ واحد يعيد رسم الشاشة كلّها في المعالج فيثقل التطبيق كلّه والكتابة. */
function bg3dStill(){ try{ return document.documentElement.classList.contains('omCpu'); }catch(e){ return false; } }
function initCustomBg3D(id){
  const container = document.getElementById('vantaBg');
  if(!container) return;
  const canvas = document.createElement('canvas');
  container.appendChild(canvas);
  if(id === 'galaxy'){
    /* v-bg-galaxy: قبل getContext العامّ (المجرّة تطلب سياقًا بلا شفافيّة) وقبل resize العامّ الذي يضع canvas.width =
       innerWidth بالبكسل CSS فيقصّ الصورة على الجوّال؛ المجرّة تحجّم لوحتها بنفسها على شبكة بكسل الفيديو */
    canvas.style.display = 'block';
    const G = bg3dGalaxy(canvas, bg3dPalette);
    const fit = () => G.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    let fitTimer = 0;
    /* سحب نافذة الحاسوب: بناء واحد بعد التوقّف — ولا بناء إن استُبدلت الخلفيّة خلال المهلة */
    const onResize = () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => { if(currentCustomBg && currentCustomBg.canvas === canvas) fit(); }, 100); };
    fit();
    window.addEventListener('resize', onResize);
    currentCustomBg = { raf: null, resizeHandler: onResize, canvas };
    if(bg3dStill()){
      /* لقطة واحدة (النداءات المتتالية تتجاوز تخطّي الإطار في draw)، وتُعاد بعد التحجيم فقط */
      const still = () => { const t = performance.now(); for(let i = 0; i < 4; i++) G.draw(t + i * 17); };
      still();
      const onStill = () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => { if(currentCustomBg && currentCustomBg.canvas === canvas){ fit(); still(); } }, 100); };
      window.removeEventListener('resize', onResize);
      window.addEventListener('resize', onStill);
      currentCustomBg.resizeHandler = onStill;
      return;
    }
    const galaxyLoop = (ts) => { G.draw(ts); currentCustomBg.raf = requestAnimationFrame(galaxyLoop); };
    currentCustomBg.raf = requestAnimationFrame(galaxyLoop);
    return;
  }
  const ctx = canvas.getContext('2d');
  let w, h;
  function resize(){
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);
  let particles = [];
  let t = 0;
  const rand = (a,b) => a + Math.random()*(b-a);

  function setupParticles(){
    particles = [];
    if(id === 'ocean'){
      // no discrete particles, wave layers computed in draw
    } else if(id === 'bubbles'){
      for(let i=0;i<60;i++) particles.push({ x: rand(0,w), y: rand(0,h), r: rand(3,16), s: rand(0.4,1.6), wob: rand(0,Math.PI*2) });
    } else if(id === 'stars'){
      for(let i=0;i<160;i++) particles.push({ x: rand(0,w), y: rand(0,h*0.85), r: rand(0.5,1.8), phase: rand(0,Math.PI*2), speed: rand(0.01,0.03) });
    } else if(id === 'snow'){
      for(let i=0;i<120;i++) particles.push({ x: rand(0,w), y: rand(0,h), r: rand(1.5,4), s: rand(0.6,2.2), drift: rand(-0.5,0.5), phase: rand(0,Math.PI*2) });
    } else if(id === 'rain'){
      for(let i=0;i<150;i++) particles.push({ x: rand(0,w), y: rand(-h,h), len: rand(10,22), s: rand(6,12) });
    } else if(id === 'fireflies'){
      for(let i=0;i<45;i++) particles.push({ x: rand(0,w), y: rand(0,h), r: rand(1.5,3), vx: rand(-0.3,0.3), vy: rand(-0.3,0.3), phase: rand(0,Math.PI*2) });
    }
  }
  setupParticles();
  const oldResize = resize;
  window.removeEventListener('resize', oldResize);
  function resizeAndReset(){ resize(); setupParticles(); }
  window.addEventListener('resize', resizeAndReset);

  function drawOcean(){
    const P = bg3dPalette();
    t += 0.02;
    const grad = ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0, P.oceanTop);
    grad.addColorStop(1, P.oceanBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0,0,w,h);
    const layers = [
      { amp: 18, freq: 0.008, speed: 1.0, color: P.wave[0], base: h*0.62 },
      { amp: 26, freq: 0.006, speed: 0.6, color: P.wave[1], base: h*0.72 },
      { amp: 34, freq: 0.004, speed: 0.35,color: P.wave[2], base: h*0.84 }
    ];
    layers.forEach(L => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for(let x=0; x<=w; x+=8){
        const y = L.base + Math.sin(x*L.freq + t*L.speed) * L.amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = L.color;
      ctx.fill();
    });
  }
  function drawBubbles(){
    const P = bg3dPalette();
    ctx.fillStyle = P.deep;
    ctx.fillRect(0,0,w,h);
    particles.forEach(p => {
      p.y -= p.s;
      p.wob += 0.03;
      const bx = p.x + Math.sin(p.wob)*8;
      if(p.y < -20){ p.y = h+20; p.x = rand(0,w); }
      ctx.beginPath();
      ctx.arc(bx, p.y, p.r, 0, Math.PI*2);
      ctx.strokeStyle = 'rgba(' + P.bubble + ',0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(' + P.bubble + ',0.12)';
      ctx.fill();
    });
  }
  function drawStars(){
    const P = bg3dPalette();
    const grad = ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0, P.skyTop);
    grad.addColorStop(1, P.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0,0,w,h);
    particles.forEach(p => {
      p.phase += p.speed;
      const alpha = 0.3 + Math.abs(Math.sin(p.phase))*0.7;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(' + P.star + ',' + alpha.toFixed(2) + ')';
      ctx.fill();
    });
    if(Math.random() < 0.006){
      const sx = rand(0,w*0.6), sy = rand(0,h*0.3);
      ctx.strokeStyle = 'rgba(' + P.star + ',0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx+80, sy+40);
      ctx.stroke();
    }
  }
  function drawSnow(){
    const P = bg3dPalette();
    ctx.fillStyle = P.snowBg;
    ctx.fillRect(0,0,w,h);
    particles.forEach(p => {
      p.y += p.s;
      p.phase += 0.02;
      p.x += Math.sin(p.phase)*p.drift;
      if(p.y > h+10){ p.y = -10; p.x = rand(0,w); }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(' + P.flake + ')';
      ctx.fill();
    });
  }
  function drawRain(){
    const P = bg3dPalette();
    ctx.fillStyle = P.rainBg;
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = P.rainLine;
    ctx.lineWidth = 1;
    particles.forEach(p => {
      p.y += p.s;
      if(p.y > h){ p.y = -20; p.x = rand(0,w); }
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x-2, p.y+p.len);
      ctx.stroke();
    });
  }
  function drawFireflies(){
    const P = bg3dPalette();
    ctx.fillStyle = P.forest;
    ctx.fillRect(0,0,w,h);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      p.phase += 0.05;
      if(p.x < 0 || p.x > w) p.vx *= -1;
      if(p.y < 0 || p.y > h) p.vy *= -1;
      const glow = 0.4 + Math.abs(Math.sin(p.phase))*0.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.shadowBlur = 12;
      ctx.shadowColor = 'rgba(' + P.glow + ',' + glow + ')';
      ctx.fillStyle = 'rgba(' + P.fly + ',' + glow + ')';
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }
  const drawers = { ocean: drawOcean, bubbles: drawBubbles, stars: drawStars, snow: drawSnow, rain: drawRain, fireflies: drawFireflies };
  const draw = drawers[id] || drawOcean;
  function loop(){
    draw();
    currentCustomBg.raf = requestAnimationFrame(loop);
  }
  currentCustomBg = { raf: null, resizeHandler: resizeAndReset, canvas };
  if(bg3dStill()){
    draw();
    const onStill = () => { resizeAndReset(); draw(); };
    window.removeEventListener('resize', resizeAndReset);
    window.addEventListener('resize', onStill);
    currentCustomBg.resizeHandler = onStill;
    return;
  }
  loop();
}
function getBg3DAccentColorHex(){
  try {
    let a = (getComputedStyle(document.documentElement).getPropertyValue('--accent') || '').trim();
    if(!/^#[0-9a-fA-F]{6}$/.test(a)) a = '#6b7280';
    return parseInt(a.slice(1), 16);
  } catch(e){ return 0x6b7280; }
}
async function applyBg3D(id, save){
  const gen = ++bg3dGen;
  if(save !== false) localStorage.setItem('aiapp_bg3d', id);
  destroyBg3D();
  document.body.classList.toggle('vantaActive', id !== 'none');
  if(id === 'none') return;
  // v-bg-images: خلفيّة واحدة — اختيار ثلاثيّة يزيل صورة الشاشة (والعكس في app-25)
  try{ if(window.خلفيات) window.خلفيات.طبّق(null); }catch(e){ __swallow(e, 'bg3d:bgimg-off'); }
  const eff = BG3D_EFFECTS.find(e => e.id === id);
  if(!eff) return;
  if(eff.lib === 'custom'){
    try { initCustomBg3D(id); } catch(e){ console.warn('bg3d custom init failed', e); }
    return;
  }
  try {
    await ensureBg3DDeps(eff.lib);
    if(gen !== bg3dGen) return;
    await ensureVantaEffectScript(id);
    /* v-audit-uicore: اختيار أحدث جاء أثناء التحميل («أمواج» ثمّ «ضباب»، أو «أمواج» ثمّ «محيط») — لا إنشاء: كان الأبطأ يكتب
       currentVantaEffect فيُعرض غير المختار، ويبقى الآخر بحلقة rAF وسياق WebGL بلا destroy حتّى إعادة التحميل */
    if(gen !== bg3dGen) return;
    if(!window.VANTA || !window.VANTA[id.toUpperCase()]) return;
    const color = getBg3DAccentColorHex();
    const P = bg3dPalette();
    currentVantaEffect = window.VANTA[id.toUpperCase()](Object.assign({
      el: '#vantaBg',
      mouseControls: true,
      touchControls: true,
      gyroControls: false,
      minHeight: 200.00,
      minWidth: 200.00,
      scale: 1.00,
      scaleMobile: 1.00,
      color: color,
      backgroundColor: P.bgHex
    }, P.light ? (BG3D_LIGHT_EXTRA[id] || {}) : {}));
    /* v-cpu-calm: Vanta يرسم نفسه في حلقة rAF — في رسم هواوي البرمجيّ تُوقف الحلقة بعد أوّل إطارات فتبقى لقطة */
    if(bg3dStill() && currentVantaEffect){
      const eff0 = currentVantaEffect;
      setTimeout(() => { try{ if(currentVantaEffect === eff0 && eff0.req){ cancelAnimationFrame(eff0.req); eff0.req = null; } }catch(e){ __swallow(e, 'bg3d:vanta-still'); } }, 1500);
    }
  } catch(e){ console.warn('bg3d init failed', e); }
}
// v443/v444: تبديل الوضع يعيد بناء الخلفيّة الحاليّة أيًّا كان محرّكها — applyBg3D يوزّع
// على Vanta/three وp5 وCanvas اليدويّ، ودوالّ Canvas تقرأ اللوحة كلّ إطار فتنقلب فورًا.
try{ new MutationObserver(()=>{ const _b = localStorage.getItem('aiapp_bg3d') || 'none'; if(_b !== 'none') applyBg3D(_b, false); }).observe(document.documentElement, { attributes:true, attributeFilter:['data-mode'] }); }catch(e){ __swallow(e, "misc:app-05-ui#bg3d-mode"); }
function buildBg3DPicker(){
  const grid = $('#bg3dGrid');
  if(!grid) return;
  const current = localStorage.getItem('aiapp_bg3d') || 'none';
  const lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar';
  grid.innerHTML = '';
  BG3D_EFFECTS.forEach(eff => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bg3dOption' + (eff.id === current ? ' active' : '');
    btn.innerHTML = '<span class="bg3dEmoji">' + eff.emoji + '</span><span>' + bgEffLabel(eff) + '</span>';
    btn.onclick = () => {
      applyBg3D(eff.id);
      grid.querySelectorAll('.bg3dOption').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    };
    grid.appendChild(btn);
  });
  // 🕯️ ٦ أغسطس: التبديل التلقائي مقتول بأمر عمران — لا مفتاح يُعرض ولا مؤقّت يُخلق.
  const chkAuto = $('#chkBg3dAuto');
  if(chkAuto){
    chkAuto.checked = false;
    const row = chkAuto.closest('label') || chkAuto.parentElement;
    if(row) row.style.display = 'none';
  }
}
function setupBg3DAutoTimer(){
  // مقتول: يوقف أي مؤقّت قديم ويمحو المفتاح المخزَّن فلا تعود الخلفية تتبدّل وحدها.
  if(bg3dAutoTimer){ clearInterval(bg3dAutoTimer); bg3dAutoTimer = null; }
  try{ localStorage.removeItem('aiapp_bg3d_auto'); }catch(e){ __swallow(e, 'bg3d:autokill'); }
}
document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('aiapp_bg3d') || 'none';
  /* v-bg3d-app-defer (بدل المنع الكامل السابق): داخل الأغلفة كانت خلفية
     WebGL تجمّد الإقلاع («يستجيب ببطء» وشاشة سوداء) — نؤجلها ثواني حتى
     تكتمل الواجهة، واختيار المستخدم من الإعدادات يطبق فورًا كالمعتاد. */
  const eff = BG3D_EFFECTS.find(e => e.id === saved);
  const heavy = eff && eff.lib && eff.lib !== 'custom';
  if(heavy && typeof omranLikelyApp === 'function' && omranLikelyApp()){
    setTimeout(() => { try{ applyBg3D(saved, false); }catch(e){ __swallow(e, 'bg3d:defer'); } }, 2500);
  } else {
    applyBg3D(saved, false);
  }
  setupBg3DAutoTimer();
});

// settings dialog
const settingsDialog = $('#settingsDialog');
// Double-click the settings dialog's title bar to instantly maximize it
// (like a real desktop window), double-click again to restore the size
// the user had before (their manual drag-resize is remembered).
(function(){
  const titleEl = document.getElementById('settingsDlgTitle');
  if (!titleEl || !settingsDialog) return;
  let maximized = false;
  let prevRect = null; // {width,height} chosen by the user via drag-resize
  titleEl.addEventListener('dblclick', (e)=>{
    e.preventDefault();
    if (!maximized){
      const r = settingsDialog.getBoundingClientRect();
      prevRect = { width: r.width + 'px', height: r.height + 'px' };
      settingsDialog.style.transition = 'width .18s ease, height .18s ease';
      settingsDialog.style.width = '96vw';
      settingsDialog.style.height = '92vh';
      maximized = true;
    } else {
      settingsDialog.style.transition = 'width .18s ease, height .18s ease';
      if (prevRect){
        settingsDialog.style.width = prevRect.width;
        settingsDialog.style.height = prevRect.height;
      } else {
        settingsDialog.style.width = '';
        settingsDialog.style.height = '';
      }
      maximized = false;
    }
  });
})();
function openDialogSafe(dlg){
  if (dlg.hasAttribute('open')) return; // already open, avoid re-throw
  /* v-settings-push (طلب المالك: «الإعدادات تدفع الدردشة، ما تغطّيها»): عند فتح
     درج الإعدادات نُزيح محتوى التطبيق جنبه على الكمبيوتر فيبقى ظاهرًا بلا تعتيم
     ولا تراكب — بدل نافذةٍ فوق المحادثة. */
  try{ if(dlg && dlg.id === 'settingsDialog') document.documentElement.classList.add('settings-push'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:3648'); /* guard-ok */ }
  if (typeof dlg.showModal === 'function') {
    try { dlg.showModal(); return; } catch(e) { typeof __swallow === 'function' && __swallow(e, 'app-05-ui:3650'); /* fall through to polyfill */ }
  }
  dlg.setAttribute('open', '');
  dlg.style.display = 'block';
}
function closeDialogSafe(dlg){
  try{ if(dlg && dlg.id === 'settingsDialog') document.documentElement.classList.remove('settings-push'); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:3656'); /* guard-ok */ }
  if (typeof dlg.close === 'function') {
    try { dlg.close(); } catch(e) { typeof __swallow === 'function' && __swallow(e, 'app-05-ui:3658'); /* ignore */ }
  }
  dlg.removeAttribute('open');
  dlg.style.display = '';
}
/* شبكة أمان: إغلاق بالـESC أو backdrop يطلق حدث close دون المرور بـcloseDialogSafe */
try{
  document.addEventListener('close', function(e){
    if(e && e.target && e.target.id === 'settingsDialog'){ try{ document.documentElement.classList.remove('settings-push'); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-05-ui:3666'); /* guard-ok */ } }
  }, true);
}catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-05-ui:3668'); /* guard-ok */ }
const SETTINGS_SECTION_IDS = ['langSection','accountSection','statsSection','apiKeysSection','themeSection','fontFamilySection','fontSizeSection','voiceSection','toneSection','memorySection','pricingSection','aboutSection','ownerSection'];
function renderStats(){
  const projects = state.projects || [];
  let messagesCount = 0;
  const providerCounts = {};
  projects.forEach(p => {
    (p.messages || []).forEach(m => {
      if(m.role === 'user') messagesCount++;
      if(m.providerLabel){
        /* v-stats-fav-lang (تدقيق ١٨ أكتوبر، stats-section: «Favorite provider» قيمته «العميق» في الإنجليزيّ؛ الدفعة ٥، من a4 في ten-a): التسمية
           المحفوظة بلغة وقت الإرسال — تُحلّ من providerKey بلغة الواجهة كما في عرض الرسالة، والقديمة بلا مفتاح تبقى بتسميتها. */
        const key = (m.providerKey && typeof functionalLabel === 'function') ? functionalLabel(m.providerKey) : m.providerLabel.replace(/^🔄\s*/, '');
        providerCounts[key] = (providerCounts[key] || 0) + 1;
      }
    });
  });
  let favProvider = '—';
  let favCount = 0;
  Object.keys(providerCounts).forEach(k => {
    if(providerCounts[k] > favCount){ favCount = providerCounts[k]; favProvider = k; }
  });
  /* v-stats-visible (تدقيق ١٨ أكتوبر): «عدد المشاريع» بشرط القائمة نفسه — الفارغة المخفيّة (v-hide-empty-proj) لا تُعدّ */
  const elP = $('#statProjectsCount'); if(elP) elP.textContent = String(projects.filter(__projVisible).length);
  const elM = $('#statMessagesCount'); if(elM) elM.textContent = String(messagesCount);
  const elF = $('#statFavProvider'); if(elF) elF.textContent = favProvider;
}
function renderReferral(){
  const username = authGet('aiapp_username');
  const linkEl = $('#acctReferralLink');
  if(linkEl) linkEl.value = username ? (location.origin + '/?ref=' + encodeURIComponent(username)) : '';
  // v-qr-one: الباركود المفتوح يتبع الرابط — الدخول والخروج لا يعيدان تحميل الصفحة، والصندوق يبقى مفتوحًا بينهما
  const qrBox = $('#acctQrBox');
  if(qrBox && qrBox.style.display === 'block' && window.acctPaintQr) window.acctPaintQr();
  const bonusEl = $('#acctReferralBonus');
  if(!bonusEl) return;
  if(!username){ bonusEl.textContent = ''; return; }
  fetch('/api/usage-status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: authGet('aiapp_auth_token'), guestId: window.getGuestId() }),
  }).then(r => r.json()).then(d => {
    const n = d.bonusMessages || 0;
    bonusEl.textContent = t('acctReferralBonusCount').replace('{n}', String(n));
  }).catch(() => { bonusEl.textContent = ''; });
}
const acctReferralCopyBtnEl = $('#acctReferralCopyBtn');
if(acctReferralCopyBtnEl){
  acctReferralCopyBtnEl.onclick = async () => {
    const linkEl = $('#acctReferralLink');
    if(!linkEl || !linkEl.value) return;
    try {
      await navigator.clipboard.writeText(linkEl.value);
      const old = acctReferralCopyBtnEl.textContent;
      acctReferralCopyBtnEl.textContent = t('acctReferralCopied');
      setTimeout(() => { acctReferralCopyBtnEl.textContent = old; }, 1500);
    } catch(e) {
      linkEl.select();
      try { document.execCommand('copy'); } catch(e2) { typeof __swallow === 'function' && __swallow(e2, 'app-05-ui:3726'); /* ignore */ }
    }
  };
}
function exportProjects(){
  try{
    const payload = {
      app: 'omran-ai-builder',
      exportedAt: new Date().toISOString(),
      projects: state.projects || []
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const dateStr = new Date().toISOString().slice(0, 10);
    /* v-audit-uicore: كان <a download> لـblob مباشرة — ميّت داخل الأغلفة (هواوي/آيفون) ثمّ alert «تمّ التصدير» فيظنّ المستخدم
       أنّ نسخته محفوظة. المسار الموحّد (جسر التطبيق ← المشاركة ← رابط خادم بورقة «الملف جاهز»)؛ الكمبيوتر ينزّل مباشرة كما
       كان، ورسالة النجاح له وحده — في الأغلفة الورقة نفسها هي التأكيد. */
    if(!msgSaveExport(blob, `omran-ai-builder-projects-${dateStr}.json`)) alert(t('exportProjectsSuccess'));
  }catch(err){
    console.error('exportProjects failed', err);
  }
}
function importProjectsFromFile(file){
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const data = JSON.parse(reader.result);
      const imported = Array.isArray(data) ? data : data.projects;
      if(!Array.isArray(imported)) throw new Error('invalid format');
      const validProjects = imported.filter(p => p && typeof p === 'object' && ('code' in p || 'messages' in p));
      if(!validProjects.length) throw new Error('no valid projects');
      if(!confirm(t('importProjectsConfirm'))) return;
      const existingIds = new Set((state.projects || []).map(p => p.id));
      validProjects.forEach(p => {
        if(!p.id || existingIds.has(p.id)) p.id = 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        existingIds.add(p.id);
        state.projects.push(p);
      });
      saveState();
      renderHistory();
      renderStats();
      alert(t('importProjectsSuccess'));
    }catch(err){
      console.error('importProjectsFromFile failed', err);
      alert(t('importProjectsError'));
    }
  };
  reader.readAsText(file);
}
window.toggleSubRow=function(id){var c=document.getElementById(id+'Content');var a=document.getElementById(id+'Arrow');if(!c)return;var open=c.style.display!=='none';c.style.display=open?'none':'block';if(a)a.style.transform=open?'rotate(0deg)':'rotate(90deg)';};
function toggleSettingsSection(id){
  const content = document.getElementById(id + 'Content');
  const arrow = document.getElementById(id + 'Arrow');
  if (!content) return;
  const isOpen = content.style.display !== 'none';
  // close all sections first (accordion behavior: only one open at a time)
  SETTINGS_SECTION_IDS.forEach(sid => {
    const c = document.getElementById(sid + 'Content');
    const a = document.getElementById(sid + 'Arrow');
    if (c) c.style.display = 'none';
    if (a) a.style.transform = 'rotate(0deg)';
  });
  // re-open the clicked one unless it was already open (toggle off)
  if (!isOpen) {
    content.style.display = 'block';
    if (arrow) arrow.style.transform = 'rotate(90deg)';
    // 💰 عند فتح قسم الباقات: جلب رصيد النقاط وعرضه
    if (id === 'pricingSection' && typeof refreshPointsWallet === 'function') refreshPointsWallet();
    // v-points-acct: فتح «حسابي» يجلب الرصيد ويُظهر تحذير قرب النفاد تلقائيًا
    if (id === 'accountSection' && typeof refreshAcctPoints === 'function') refreshAcctPoints();
  }
}
function collapseAllSettingsSections(){
  SETTINGS_SECTION_IDS.forEach(sid => {
    const c = document.getElementById(sid + 'Content');
    const a = document.getElementById(sid + 'Arrow');
    if (c) c.style.display = 'none';
    if (a) a.style.transform = 'rotate(0deg)';
  });
}

// دوال التفاعل مع صفوف قسم «حسابي» والباركود والمشاركة
window.acctToggleRow = function(id, btn) {
  var p = document.getElementById(id);
  if (!p) return;
  var open = p.style.display === 'none' || !p.style.display;
  p.style.display = open ? 'block' : 'none';
  var s = btn ? (btn.querySelector('svg:last-of-type') || btn.querySelector('svg')) : null;
  if (s) s.style.transform = open ? 'rotate(90deg)' : '';
};
window.acctToggleQr = function() {
  var q = document.getElementById('acctQrBox');
  if (q) q.style.display = (q.style.display === 'none' || !q.style.display) ? 'block' : 'none';
  if (q && q.style.display === 'block' && window.acctPaintQr) window.acctPaintQr();
  /* v-acct-referral-i18n (تدقيق ١٨ أكتوبر): الزرّ كان يبقى «فتح الباركود» بعد الفتح — نصّه ومفتاحه يتبعان الحالة،
     والمفتاح معه فيكتبه applyLanguage بالحالة نفسها عند تبديل اللغة (درس v-reset-link). */
  var b = document.getElementById('acctQrBtn');
  if (q && b) {
    var k = q.style.display === 'block' ? 'acctQrClose' : 'acctQrOpen';
    b.setAttribute('data-i18n', k);
    b.textContent = t(k);
  }
};
/* v-acct-referral-i18n (تدقيق ١٨ أكتوبر): «إرسال ومشاركة» كان يُظهر alert عربيًّا (ونصّ المشاركة وprompt عربيّان) في كلّ اللغات.
   النصوص بمفاتيح، واسم التطبيق من pageTitle (om ai / om ai)، والنسخ يومض على الزرّ نفسه كزرّ «نسخ» — التوست يقع
   تحت طبقة نافذة الإعدادات فلا يُرى. */
window.acctShareApp = async function() {
  var u = document.getElementById('acctReferralLink');
  var shareUrl = window.acctQrLink ? window.acctQrLink(u && u.value) : ((u && u.value) ? u.value : 'https://omran-ai-builder.vercel.app/app');
  if (typeof window.omranShareSheet === 'function') { window.omranShareSheet({ url: shareUrl, text: t('acctShareText') }); return; } // v-share-sheet: نافذة المشاركة الموحّدة (app-45)
  if (navigator.share) {
    try { await navigator.share({ title: 'om ai', text: t('acctShareText'), url: shareUrl }); } catch (e) { typeof __swallow === 'function' && __swallow(e, 'app-05-ui:3836'); /* guard-ok — إلغاء نافذة المشاركة من المستخدم طبيعي */ }
  } else {
    try {
      await navigator.clipboard.writeText(shareUrl);
      var b = document.getElementById('acctShareBtn');
      if (b) { b.textContent = t('acctReferralCopied'); setTimeout(function() { b.textContent = t('acctShareBtn'); }, 1500); }
    } catch (e2) {
      prompt(t('acctCopyPrompt'), shareUrl);
    }
  }
};

// ===== v199 Settings redesign: two-level nav (ChatGPT style) =====
// v-owner-page: «صفحة المالك» أوّل القائمة، وتُتخطّى لغير المالك (settingsOwnerUi)
const SETTINGS_NAV_IDS = ['ownerSection','langSection','accountSection','statsSection','apiKeysSection','themeSection','bgImgSection','fontFamilySection','fontSizeSection','voiceSection','toneSection','memorySection','pricingSection','aboutSection'];
const SETTINGS_NAV_ICONS = {
  langSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`,
  accountSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
  statsSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>`,
  agentSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="2"></rect><path d="M12 4v4"></path><circle cx="12" cy="3" r="1"></circle><circle cx="9" cy="13" r="1"></circle><circle cx="15" cy="13" r="1"></circle><path d="M9 17h6"></path></svg>`,
  apiKeysSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="M21 2l-9.6 9.6"></path><path d="M15.5 7.5l3 3L22 7l-3-3"></path></svg>`,
  themeSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>`,
  bgImgSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`,
  fontFamilySection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5h14"></path><path d="M12 5v14"></path><path d="M8 19h8"></path></svg>`,
  fontSizeSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 14h-5"></path><path d="M16 16v-3.5a2.5 2.5 0 0 1 5 0V16"></path><path d="M4.5 13h6"></path><path d="m3 16 4.5-9 4.5 9"></path></svg>`,
  notifSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>`,
  voiceSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.5 8.5a5 5 0 0 1 0 7"></path><path d="M18.5 5.5a9 9 0 0 1 0 13"></path></svg>`,
  toneSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  memorySection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5a3 3 0 0 0-3 3 3 3 0 0 0-1 5.8V16a3 3 0 0 0 4 2.8A3 3 0 0 0 16 16v-2.2A3 3 0 0 0 15 8a3 3 0 0 0-3-3Z"/><path d="M12 5v14"/></svg>`,
  pricingSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>`,
  aboutSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`,
  settingsLogoutRow: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>`,
  ownerSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 18h20"></path><path d="M3 18 2 7l6 4 4-7 4 7 6-4-1 11"></path></svg>`,
  feedbackSection: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`
};
function stripUiEmoji(t){ try{ return (t||'').replace(/[\u{1F000}-\u{1FAFF}\u{2100}-\u{214F}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}]/gu,'').trim(); }catch(e){ return t; } }
function settingsOwnerUi(){
  try{ return String((typeof authGet === 'function' && authGet('aiapp_username')) || '').trim().toLowerCase() === 'omran'; }catch(e){ return false; }
}
/* v-settings-groups (أمر المالك ٢٦ سبتمبر بلقطة إعدادات ChatGPT): رأس بصورة الحساب واسمه، بطاقة «الترقية» لغير
   المشترك، ثمّ الصفوف في مجموعات بعناوين (التخصيص · الحساب · المظهر · عام) بدل قائمة واحدة مرتّبة بالطول
   (v-settings-tidy). «صفحة المالك» تبقى أوّلًا للمالك وحده. */
const SETTINGS_NAV_GROUPS = [
  ['setGrpPersonal', ['toneSection', 'memorySection', 'voiceSection']],
  ['setGrpAccount', ['pricingSection', 'accountSection', 'statsSection']],
  ['setGrpAppearance', ['themeSection', 'bgImgSection', 'fontFamilySection', 'fontSizeSection', 'langSection']],
  ['setGrpGeneral', ['apiKeysSection', 'aboutSection']], // v-news-off: «التنبيهات» أُزيل مع الأخبار
];
// v-apikeys-owner (أمر المالك): صفّ «مفاتيح API لمزوّدي الخدمة» للمالك وحده — يُخفى من قائمة الإعدادات
// لغير المالك ولا تُفتح صفحته مباشرةً (مثل «صفحة المالك»). المفاتيح يديرها المالك لا المستخدمون.
const SETTINGS_OWNER_ONLY = ['apiKeysSection'];
const SETTINGS_PLAN_LABEL = { basic: 'Plus', pro: 'Pro', max: 'Max', owner: 'VIP', vip: 'VIP' };
function settingsTr(k){ try{ return (typeof t === 'function' && t(k)) || ''; }catch(e){ return ''; } }
function settingsLoggedIn(){ try{ return !!(typeof authGet === 'function' && authGet('aiapp_auth_token')); }catch(e){ return false; } }
function settingsPaidPlan(){ const p = String(window.__omranPlan || '').toLowerCase(); return settingsOwnerUi() || !!SETTINGS_PLAN_LABEL[p]; }
function settingsNavRow(sid, label, value, sub){
  const row = document.createElement('div');
  row.className = 'settingsNavRow' + (sid === 'ownerSection' ? ' settingsNavOwner' : '');
  row.innerHTML = '<span class="settingsNavIcon">' + (SETTINGS_NAV_ICONS[sid] || '') + '</span>' +
    '<span class="settingsNavLabel"><span class="settingsNavText"></span><span class="settingsNavSub"></span></span><span class="settingsNavValue"></span>' + '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="settingsNavChevron"><polyline points="9 18 15 12 9 6"></polyline></svg>';
  row.querySelector('.settingsNavText').textContent = label;
  row.querySelector('.settingsNavSub').textContent = sub || '';
  row.querySelector('.settingsNavValue').textContent = value || '';
  if(row.dataset) row.dataset.sid = sid;
  row.onclick = () => showSettingsPage(sid);
  return row;
}
function renderSettingsProfile(){
  const name = document.getElementById('setProfileName');
  if(!name) return;
  const logged = settingsLoggedIn();
  const uname = logged ? String((typeof authGet === 'function' && authGet('aiapp_username')) || '') : '';
  name.textContent = uname;
  const img = document.getElementById('setProfileImg');
  const ini = document.getElementById('setProfileInitials');
  let av = ''; try{ av = logged ? (localStorage.getItem('aiapp_avatar') || '') : ''; }catch(e){ av = ''; }
  if(img){ if(av){ img.src = av; img.style.display = 'block'; } else { img.removeAttribute('src'); img.style.display = 'none'; } }
  /* v-initials-one (تدقيق ١٨ أكتوبر: «TA» هنا و«T» في «حسابي»): قاعدة updateAvatarUI نفسها — حرف واحد بنقطة رمزيّة كاملة
     (Array.from لا يقسم حرفًا خارج BMP نصفين كما كان slice يفعل). */
  if(ini){ ini.textContent = av ? '' : ((Array.from(uname.trim())[0] || '?').toUpperCase()); }
  const edit = document.querySelector('#setProfileAvatar .setProfileEdit');
  if(edit) edit.style.display = logged ? '' : 'none';
  const loginBtn = document.getElementById('setProfileLogin');
  if(loginBtn) loginBtn.style.display = logged ? 'none' : '';
  const up = document.getElementById('settingsUpgradeCard');
  if(up) up.style.display = settingsPaidPlan() ? 'none' : 'flex';
}
window.renderSettingsProfile = renderSettingsProfile;
function renderSettingsNavList(){
  const listEl = document.getElementById('settingsNavList');
  if(!listEl) return;
  listEl.innerHTML = '';
  const owner = settingsOwnerUi();
  const logged = settingsLoggedIn();
  const labelOf = (sid) => { const h = document.querySelector('#' + sid + ' .settingsSectionHeader h3'); return stripUiEmoji(h ? h.textContent : sid); };
  const has = (sid) => !!document.getElementById(sid);
  if(owner && has('ownerSection')){
    const card = document.createElement('div');
    card.className = 'settingsNavGroup';
    card.appendChild(settingsNavRow('ownerSection', labelOf('ownerSection')));
    listEl.appendChild(card);
  }
  const plan = String(window.__omranPlan || '').toLowerCase();
  const planText = owner ? 'VIP' : (SETTINGS_PLAN_LABEL[plan] || settingsTr('setPlanFree'));
  SETTINGS_NAV_GROUPS.forEach(([titleKey, ids]) => {
    const rows = ids.filter(sid => has(sid) && (owner || SETTINGS_OWNER_ONLY.indexOf(sid) === -1)); // v-apikeys-owner: مفاتيح المزوّدين للمالك وحده
    if(!rows.length) return;
    const title = document.createElement('div');
    title.className = 'settingsNavGroupTitle';
    title.textContent = settingsTr(titleKey);
    const card = document.createElement('div');
    card.className = 'settingsNavGroup';
    rows.forEach(sid => {
      card.appendChild(settingsNavRow(sid, labelOf(sid), sid === 'pricingSection' ? planText : ''));
    });
    listEl.appendChild(title);
    listEl.appendChild(card);
  });
  /* v-account-tidy (أمر المالك ٢٦ سبتمبر): الخروج آخر صفّ في الإعدادات بلون عاديّ، لا زرًّا أحمر داخل «حسابي». */
  if(logged){
    const card = document.createElement('div');
    card.className = 'settingsNavGroup settingsNavLogoutCard';
    const row = settingsNavRow('settingsLogoutRow', stripUiEmoji(settingsTr('logoutTitle')));
    row.classList.add('settingsNavLogout');
    row.onclick = () => {
      try{ if(typeof closeDialogSafe === 'function') closeDialogSafe(settingsDialog); else settingsDialog.close(); }catch(e){ __swallow(e, 'ui:settings-logout#close'); }
      if(typeof doLogout === 'function') doLogout();
    };
    listEl.appendChild(card);
    card.appendChild(row);
  }
  try{ renderSettingsProfile(); }catch(e){ __swallow(e, 'ui:settings-profile'); }
}
(function(){
  const av = document.getElementById('setProfileAvatar');
  if(av) av.onclick = () => {
    if(!settingsLoggedIn()){ const b = document.getElementById('acctLoginBtn'); if(b) b.click(); return; }
    const inp = document.getElementById('acctAvatarInput'); if(inp) inp.click();
  };
  const login = document.getElementById('setProfileLogin');
  if(login) login.onclick = () => { const b = document.getElementById('acctLoginBtn'); if(b) b.click(); };
  const up = document.getElementById('setUpgradeBtn');
  if(up) up.onclick = () => showSettingsPage('pricingSection');
  const cls = document.getElementById('setHomeClose');
  if(cls) cls.onclick = () => { try{ if(typeof closeDialogSafe === 'function') closeDialogSafe(settingsDialog); else settingsDialog.close(); }catch(e){ __swallow(e, 'ui:settings-close'); } };
})();
function showSettingsHome(){
  const home = document.getElementById('settingsHomeView');
  const pageHdr = document.getElementById('settingsPageHeader');
  const logoutBtn = document.getElementById('settingsLogoutBtn');
  if(home) home.style.display = '';
  if(pageHdr) pageHdr.style.display = 'none';
  if(logoutBtn) logoutBtn.style.display = 'none';
  document.querySelectorAll('.settingsPageSection').forEach(el => { el.classList.remove('settingsPageActive'); el.style.display = 'none'; });
  if(settingsDialog) settingsDialog.scrollTop = 0;
}
window.showSettingsHome = showSettingsHome;
function showSettingsPage(sid){
  if(sid === 'ownerSection' && !settingsOwnerUi()){ showSettingsHome(); return; }
  if(SETTINGS_OWNER_ONLY.indexOf(sid) !== -1 && !settingsOwnerUi()){ showSettingsHome(); return; } // v-apikeys-owner
  const home = document.getElementById('settingsHomeView');
  const pageHdr = document.getElementById('settingsPageHeader');
  const pageTitleEl = document.getElementById('settingsPageTitle');
  const logoutBtn = document.getElementById('settingsLogoutBtn');
  if(home) home.style.display = 'none';
  if(logoutBtn) logoutBtn.style.display = 'none';
  document.querySelectorAll('.settingsPageSection').forEach(el => {
    if(el.id === sid){ el.style.display = 'block'; el.classList.add('settingsPageActive'); }
    else { el.classList.remove('settingsPageActive'); el.style.display = 'none'; }
  });
  const headerH3 = document.querySelector('#' + sid + ' .settingsSectionHeader h3');
  if(pageTitleEl) pageTitleEl.textContent = stripUiEmoji(headerH3 ? headerH3.textContent : '');
  if(pageHdr) pageHdr.style.display = 'flex';
  const pageClose = document.getElementById('settingsPageCloseBtn'); // v-plans-close: صفحة الباقات على الجوّال
  if(pageClose) pageClose.style.display = (sid === 'pricingSection' && window.innerWidth <= 860) ? 'flex' : 'none';
  // auto-expand the section's own accordion content (kept intact, just forced open)
  const content = document.getElementById(sid + 'Content');
  const arrow = document.getElementById(sid + 'Arrow');
  if(content) content.style.display = 'block';
  if(arrow) arrow.style.transform = 'rotate(90deg)';
  if(settingsDialog) settingsDialog.scrollTop = 0;
  // v-points-acct: الدخول لصفحة «حسابي» أو «الباقات» من القائمة يجلب الرصيد تلقائيًا
  try{
    if(sid === 'accountSection' && typeof refreshAcctPoints === 'function') refreshAcctPoints();
    if(sid === 'pricingSection' && typeof refreshPointsWallet === 'function') refreshPointsWallet();
    // v-bg-images-row: صفحة «خلفيّات الشاشة» تبني شبكة المصغّرات عند فتحها من القائمة
    if(sid === 'bgImgSection' && window.خلفيات) window.خلفيات.افتح();
    if(sid === 'memorySection' && window.livingRefresh) window.livingRefresh(); // v-living-all: «ذاكرتي الحيّة» لكلّ مسجَّل
  }catch(e){ __swallow(e, 'points:acct-refresh'); }
}
window.showSettingsPage = showSettingsPage;
(function(){
  const backBtn = document.getElementById('settingsPageBackBtn');
  /* v-plans-deeplink (تدقيق ١٨ أكتوبر: الباقات المفتوحة من البوّابة سهمها يفتح رئيسيّة الإعدادات): omranOpenPlans يعلّم الفتح
     (settingsDialog.dataset.deepLink)، فالرجوع يغلق الإعدادات إلى ما كان فيه؛ زرّ الإعدادات والإغلاق يمسحان العلم (app-33). من حزمة a8 في ten-a. */
  if(backBtn) backBtn.onclick = () => {
    if(settingsDialog && settingsDialog.dataset && settingsDialog.dataset.deepLink === '1'){
      delete settingsDialog.dataset.deepLink;
      try{ if(typeof closeDialogSafe === 'function') closeDialogSafe(settingsDialog); else settingsDialog.close(); }catch(e){ __swallow(e, 'ui:settings-back-deeplink'); }
      return;
    }
    showSettingsHome();
  };
  /* v-plans-close (تدقيق ١٨ أكتوبر «صفحة الباقات بالجوّال ما فيها إغلاق»، وأمر المالك ٢٠ أكتوبر، الدفعة ٣: «لازم يكون فيها زرّ إغلاق»):
     ✕ في رأس صفحة الباقات على الجوّال وحده (≤ 860، عرض الدرج كاملًا) يغلق الإعدادات إلى المحادثة مباشرة. الحاسوب كما هو. */
  const closeBtn = document.getElementById('settingsPageCloseBtn');
  if(closeBtn) closeBtn.onclick = () => {
    try{ if(settingsDialog && settingsDialog.dataset) delete settingsDialog.dataset.deepLink; if(typeof closeDialogSafe === 'function') closeDialogSafe(settingsDialog); else settingsDialog.close(); }catch(e){ __swallow(e, 'ui:plans-close'); }
  };
})();

// ---- Smart command box (local parser + AI fallback) ----
/* v-toast-layer (تدقيق ١٨ أكتوبر: «لمس وسط الصندوق لا يعمل بعد النسخ»): التوستان (#settingsCmdToast و#provPickToast)
   كانا يُخفيان بالشفافية وحدها فيبقيان طبقة خفيّة تأكل اللمس فوق الصندوق و«إلغاء» الطوابع و✕ الشريحة، والظاهر منهما
   على bottom:90px ثابت يغطّي الصندوق في الجوّال. الآن: pointer-events:none، وvisibility:hidden بعد التلاشي، وbottom
   فوق #composerBox إن كان ظاهرًا (المساعد المشترك window.__omranAboveComposer أوّلًا إن وُجد، وإلّا الحساب هنا). */
function __toastBottomPx(){
  try{
    if(typeof window.__omranAboveComposer === 'function'){
      const v = window.__omranAboveComposer();
      if(typeof v === 'number' && isFinite(v) && v > 0) return Math.max(90, Math.round(v)) + 'px';
      if(typeof v === 'string' && /^\d+(\.\d+)?px$/.test(v)) return v;
    }
    const cb = document.getElementById('composerBox');
    const r = cb && cb.getBoundingClientRect();
    if(r && r.height > 0 && r.top > 0 && r.top < window.innerHeight) return Math.max(90, Math.round(window.innerHeight - r.top + 10)) + 'px';
  }catch(e){ __swallow(e, 'ui:toast-bottom'); }
  return '90px';
}
function settingsToast(msg){
  try{
    let el = document.getElementById('settingsCmdToast');
    if(!el){
      el = document.createElement('div');
      el.id = 'settingsCmdToast';
      el.style.cssText = 'position:fixed; bottom:90px; left:50%; transform:translateX(-50%); background:#1c2230; color:#fff; padding:10px 16px; border-radius:20px; font-size:13px; z-index:100000; box-shadow:0 4px 18px rgba(0,0,0,.4); transition:opacity .3s; max-width:90vw; text-align:center; pointer-events:none;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.bottom = __toastBottomPx();
    el.style.visibility = 'visible';
    el.style.opacity = '1';
    clearTimeout(el._t);
    clearTimeout(el._v);
    el._t = setTimeout(() => { el.style.opacity = '0'; el._v = setTimeout(() => { el.style.visibility = 'hidden'; }, 320); }, 2200);
  }catch(e){ __swallow(e, "ui:app-05-ui#32"); }
}
const SETTINGS_CMD_LANG_MAP = [
  { code:'ar', words:['عربي','العربية','arabic'] },
  { code:'en', words:['انجليزي','إنجليزي','الانجليزية','english'] },
  { code:'fr', words:['فرنسي','الفرنسية','french','français'] },
  { code:'hi', words:['هندي','الهندية','hindi'] },
  { code:'ur', words:['اردو','urdu'] },
  { code:'bn', words:['بنغالي','البنغالية','bengali'] },
  { code:'ne', words:['نيبالي','النيبالية','nepali'] },
  { code:'id', words:['اندونيسي','إندونيسي','indonesian'] },
  { code:'fil', words:['فلبيني','التاغالوغية','filipino','tagalog'] },
  { code:'tr', words:['تركي','التركية','turkish'] },
  { code:'zh', words:['صيني','الصينية','chinese'] },
  { code:'ru', words:['روسي','الروسية','russian'] },
  { code:'es', words:['اسباني','إسباني','الاسبانية','spanish'] },
  { code:'ml', words:['مليالم','malayalam'] },
];
const SETTINGS_CMD_BG_MAP = [
  { id:'ocean', words:['بحر','بحري','محيط','امواج البحر'] },
  { id:'waves', words:['امواج','أمواج'] },
  { id:'stars', words:['فضاء','نجوم','نجمية','سماء ليلية'] },
  { id:'rain', words:['مطر','امطار','أمطار'] },
  { id:'snow', words:['ثلج','ثلوج','تساقط الثلج'] },
  { id:'clouds', words:['غيوم','سحب'] },
  { id:'fog', words:['ضباب'] },
  { id:'bubbles', words:['فقاعات'] },
  { id:'fireflies', words:['يراعات','الغابة','فراشات مضيئة'] },
  { id:'globe', words:['كرة ارضية','كرة أرضية','globe'] },
  { id:'none', words:['بدون خلفية','الغاء الخلفية','إلغاء الخلفية','no background'] },
];
// v202: تطبيع عربي لمطابقة أدق — حذف التشكيل والتطويل + توحيد أ/إ/آ→ا و ة→ه و ى→ي
function settingsCmdNormalize(s){
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0649/g, '\u064A')
    .replace(/\s+/g, ' ')
    .trim();
}
function parseSettingsCommand(raw){
  const text = String(raw || '').trim();
  const low = settingsCmdNormalize(text);
  const has = (words) => words.some(w => { const n = settingsCmdNormalize(w); return n && low.includes(n); });
  const actions = [];
  // 1) reset
  if(has(['رجع كل شي','ارجاع كل شي','استعاده الافتراضي','اعاده الضبط','الوضع الافتراضي','reset all','reset everything','restore defaults'])){
    actions.push({ type:'reset' });
    return actions;
  }
  // 2) language — لغة محددة، وإلا مرادفات (لغة/ترجم/بدل اللغة) → تبديل عربي/إنجليزي
  let langMatched = false;
  for(const entry of SETTINGS_CMD_LANG_MAP){
    if(has(entry.words)){
      actions.push({ type:'lang', value: entry.code });
      langMatched = true;
      break;
    }
  }
  if(!langMatched && has(['بدل اللغة','غير اللغة','تغيير اللغة','ترجم','اللغة','language','translate'])){
    const cur = (typeof lang !== 'undefined' && lang) ? lang : (localStorage.getItem('aiapp_lang') || 'ar');
    actions.push({ type:'lang', value: cur === 'ar' ? 'en' : 'ar' });
  }
  // 3) font size — مرادفات: خط/كتابة/حجم + كبر/صغر
  if(has(['كبر الخط','اكبر','كبر','زود الخط','حجم اكبر','كبر الكتابة','zoom in','bigger','increase font','larger text'])){
    actions.push({ type:'font', value:'bigger' });
  } else if(has(['صغر الخط','اصغر','صغر','قلل الخط','حجم اصغر','صغر الكتابة','zoom out','smaller','decrease font'])){
    actions.push({ type:'font', value:'smaller' });
  }
  // 4) background — مرادفات عامة (خلفية/ثيم/مظهر) + خلفيات محددة
  for(const entry of SETTINGS_CMD_BG_MAP){
    if(has(entry.words)){
      actions.push({ type:'bg', value: entry.id });
      break;
    }
  }
  // 5) voice gender — مرادفات: صوت/تحدث/استماع/نطق
  const voiceCtx = has(['صوت','تحدث','استماع','نطق','قراءة','voice','speech']);
  if((voiceCtx || true) && has(['صوت رجالي','صوت رجل','صوت ذكوري','رجالي','ذكوري','male voice'])){
    actions.push({ type:'voice', value:'male' });
  } else if(has(['صوت نسائي','صوت حريمي','صوت انثوي','نسائي','انثوي','حريمي','female voice'])){
    actions.push({ type:'voice', value:'female' });
  }
  // 6) ticker — مرادفات: اسهم/تيكر/بورصة/شريط + تشغيل/إيقاف
  const tickerCtx = has(['اسهم','الاسهم','تيكر','بورصة','البورصة','شريط','ticker','stocks']);
  if(tickerCtx){
    if(has(['وقف','ايقاف','اخف','اخفاء','اقفل','عطل','stop','disable','hide','off'])){
      actions.push({ type:'ticker', value:'off' });
    } else if(has(['شغل','تشغيل','اظهر','اظهار','فعل','ارجع','رجع','start','enable','show','on'])){
      actions.push({ type:'ticker', value:'on' });
    }
  }
  return actions.length ? actions : null;
}
// v202: عند عدم الفهم — نقترح أقرب أمر معروف بدل تجاهل الطلب
const SETTINGS_CMD_EXAMPLES = ['كبر الخط','صغر الخط','بدل اللغة','غير الخلفية إلى نجوم','خلفية مطر','خلفية بحر','خلفية ثلج','بدون خلفية','شغل شريط الأسهم','وقف شريط الأسهم','صوت رجالي','صوت نسائي','رجع كل شي افتراضي'];
function settingsCmdClosestSuggestion(text){
  const low = settingsCmdNormalize(text);
  if(!low) return null;
  const toks = low.split(' ').filter(w => w.length >= 2);
  let best = null, bestScore = 0;
  for(const ex of SETTINGS_CMD_EXAMPLES){
    const exN = settingsCmdNormalize(ex);
    let score = 0;
    toks.forEach(tk => { if(exN.includes(tk)) score += tk.length; });
    exN.split(' ').forEach(tk => { if(tk.length >= 2 && low.includes(tk)) score += 1; });
    if(score > bestScore){ bestScore = score; best = ex; }
  }
  return bestScore >= 2 ? best : null;
}
function applyUiFontScale(scale){
  scale = Math.max(0.7, Math.min(1.5, scale));
  document.documentElement.style.setProperty('--ui-font-scale', String(scale));
  document.documentElement.style.fontSize = (scale * 100) + '%';
  localStorage.setItem('uiFontScale', String(scale));
}
(function(){
  const saved = parseFloat(localStorage.getItem('uiFontScale'));
  if(saved && isFinite(saved) && saved !== 1) applyUiFontScale(saved);
})();
function settingsResetAll(){
  ['uiFontScale','aiapp_bg3d','aiapp_voice_gender','tickerEnabled','aiapp_cloud_voice','aiapp_cloud_voice_name','aiapp_theme','aiapp_provider_colors'].forEach(k => localStorage.removeItem(k));
  location.reload();
}
async function executeSettingsActions(actions){
  const doneMsgs = [];
  for(const act of actions){
    try{
      if(act.type === 'reset'){ settingsResetAll(); return; }
      if(act.type === 'lang'){ setLang(act.value); doneMsgs.push(t('settingsCmdDoneLang') || 'تم تغيير اللغة'); }
      else if(act.type === 'font'){
        const cur = parseFloat(localStorage.getItem('uiFontScale')) || 1;
        applyUiFontScale(act.value === 'bigger' ? cur * 1.1 : cur * 0.9);
        doneMsgs.push(t('settingsCmdDoneFont') || 'تم تغيير حجم الخط');
      }
      else if(act.type === 'bg'){ if(typeof applyBg3D === 'function') applyBg3D(act.value, true); doneMsgs.push(t('settingsCmdDoneBg') || 'تم تغيير الخلفية'); }
      else if(act.type === 'voice'){ localStorage.setItem('aiapp_voice_gender', act.value); try{ setVoiceGenderUI(act.value); }catch(e){ __swallow(e, "save:app-05-ui#33"); } doneMsgs.push(t('settingsCmdDoneVoice') || 'تم تغيير الصوت'); }
      else if(act.type === 'ticker'){ setTickerEnabled(act.value === 'on'); doneMsgs.push(act.value === 'on' ? (t('settingsCmdDoneTickerOn') || 'تم تشغيل شريط الأسهم') : (t('settingsCmdDoneTickerOff') || 'تم إيقاف شريط الأسهم')); }
    }catch(e){ console.error('settings command action failed', act, e); }
  }
  if(doneMsgs.length) settingsToast('✓ ' + doneMsgs.join(' • '));
}
async function settingsCmdAiFallback(text){
  try{
    const sysNote = 'أعد فقط JSON بالشكل التالي بدون أي شرح: {"actions":[{"type":"lang|font|bg|voice|ticker|reset","value":"..."}]}. اطلب من المستخدم: ' + text;
    const res = await fetch('/api/ai?action=agent', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ provider:'claude', messages:[{ role:'user', content: sysNote }], token: authGet('aiapp_auth_token'), guestId: window.getGuestId ? window.getGuestId() : undefined })
    });
    const data = await res.json();
    const raw = (data && (data.text || data.content || data.reply)) || '';
    const match = String(raw).match(/\{[\s\S]*\}/);
    if(!match) return false;
    const parsed = JSON.parse(match[0]);
    if(!parsed || !Array.isArray(parsed.actions) || !parsed.actions.length) return false;
    await executeSettingsActions(parsed.actions);
    return true;
  }catch(e){ console.warn('settingsCmdAiFallback failed', e); return false; }
}
async function runSettingsCommand(){
  const inp = document.getElementById('settingsCmdInput');
  if(!inp) return;
  const text = inp.value.trim();
  if(!text) return;
  const localActions = parseSettingsCommand(text);
  if(localActions){
    await executeSettingsActions(localActions);
    inp.value = '';
    return;
  }
  const ok = await settingsCmdAiFallback(text);
  if(ok){ inp.value = ''; }
  else {
    const sug = settingsCmdClosestSuggestion(text);
    if(sug){ settingsToast((t('settingsCmdNotUnderstood') || 'ما فهمت الطلب') + ' — هل تقصد: «' + sug + '»؟'); }
    else { settingsToast(t('settingsCmdNotUnderstood') || 'ما فهمت الطلب، جرب صياغة ثانية'); }
  }
}
(function(){
  const sendBtn = document.getElementById('settingsCmdSendBtn');
  const inp = document.getElementById('settingsCmdInput');
  if(sendBtn) sendBtn.onclick = runSettingsCommand;
  if(inp) inp.addEventListener('keydown', (e) => { if(e.key === 'Enter'){ e.preventDefault(); runSettingsCommand(); } });
})();

// ---- Mic button for the smart command box (reuses /api/stt) ----
let settingsCmdRecorder = null, settingsCmdChunks = [], settingsCmdStream = null;
async function settingsCmdMicToggle(){
  const btn = document.getElementById('settingsCmdMicBtn');
  if(settingsCmdRecorder && settingsCmdRecorder.state === 'recording'){ settingsCmdRecorder.stop(); return; }
  try{ settingsCmdStream = await navigator.mediaDevices.getUserMedia({ audio:true }); }
  catch(e){ settingsToast(t('micNotSupported') || 'الميكروفون غير متاح'); return; }
  settingsCmdChunks = [];
  const mimeType = (window.MediaRecorder && MediaRecorder.isTypeSupported('audio/webm')) ? 'audio/webm' : '';
  settingsCmdRecorder = mimeType ? new MediaRecorder(settingsCmdStream, { mimeType }) : new MediaRecorder(settingsCmdStream);
  settingsCmdRecorder.ondataavailable = (e) => { if(e.data && e.data.size) settingsCmdChunks.push(e.data); };
  settingsCmdRecorder.onstop = async () => {
    if(btn){ btn.classList.remove('recording'); btn.style.color = 'var(--accent)'; }
    if(settingsCmdStream) settingsCmdStream.getTracks().forEach(tr => tr.stop());
    try{
      const blob = new Blob(settingsCmdChunks, { type: (settingsCmdRecorder && settingsCmdRecorder.mimeType) || 'audio/webm' });
      if(blob.size < 500) return;
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch('/api/stt', {
        method:'POST', headers:{'Content-Type':'application/json'},
        signal: AbortSignal.timeout(45000), // v600: صفر مهلة = تعليق أبديّ
        body: JSON.stringify({ audioBase64, mimeType: blob.type, lang, token: authGet('aiapp_auth_token'), guestId: window.getGuestId ? window.getGuestId() : undefined })
      });
      const data = await res.json();
      if(res.ok && data && data.text){
        const inp = document.getElementById('settingsCmdInput');
        if(inp){ inp.value = (inp.value ? inp.value + ' ' : '') + data.text.trim(); inp.focus(); }
      }
    }catch(e){ console.error('settingsCmdMicToggle transcribe failed', e); }
  };
  settingsCmdRecorder.start();
  if(btn){ btn.classList.add('recording'); btn.style.color = '#ff4d4d'; }
}
(function(){
  const micBtn = document.getElementById('settingsCmdMicBtn');
  if(micBtn) micBtn.onclick = settingsCmdMicToggle;
})();

// ---- Feature ④: calm stock ticker toggle ----
function setTickerEnabled(on){
  localStorage.setItem('tickerEnabled', on ? '1' : '0');
  if(on){
    // إعادة التشغيل من الإعدادات تفتح الشريط المطوي أيضًا
    try{ localStorage.removeItem('tickerHidden'); localStorage.removeItem('tickerCollapsed'); }catch(e){ __swallow(e, "save:app-05-ui#34"); }
    if(typeof window.__tickerStart === 'function') window.__tickerStart();
  } else {
    if(typeof window.__tickerStop === 'function') window.__tickerStop();
  }
  const sw = document.getElementById('tickerToggleSwitch');
  if(sw) sw.checked = !!on;
}
window.setTickerEnabled = setTickerEnabled;

/* ───────── تأكيد قبل صرف النقاط ─────────
   الخادم يرجع 428 مع السعر بدل التنفيذ الصامت. هنا نعرضه ونعيد الطلب
   بـ confirmed:true فقط بعد موافقة صريحة. */
async function postWithConfirm(url, payload){
  const send = (body) => fetch(url, {
    method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body),
    signal: (typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined,
  });
  let res = await send(payload);
  if(res.status !== 428) return res;

  let q = {};
  try { q = await res.json(); } catch(e){ console.warn('[confirm] bad quote', e); }
  const isEn = (typeof AL === 'function' && AL() === 'en');
  const msg = q.message_ar || ((isEn ? 'This will cost ' : 'هذه العملية تخصم ')
    + (q.cost || '?') + (isEn ? ' points' : ' نقطة') + (q.label ? ' (' + q.label + ')' : '') + '.');
  const okToSpend = confirm(msg + '\n' + (isEn ? 'Continue?' : 'أكمل؟'));
  if(!okToSpend) return res;
  return await send(Object.assign({}, payload, { confirmed: true }));
}


/* v-omran-picker: فاتح المعرض الموحّد — بطاقات صورة+اسم(+وصف)، اختيار ذهبي ✓،
   وبلا صورة شارة أنيقة. الاستدعاء: window.omranPicker.open({title,count,items,onPick}). */
(function(){
  function el(id){ return document.getElementById(id); }
  /* v-picker-shimmer: قاعدة اللمعة تُحقن مرّة (فوق خلفيّة البطاقة المكتوبة في سطرها، فبـ!important)، وتقف مع تقليل الحركة */
  function pkCss(){
    if(!document.head || el('pkLoadingCss')) return;
    var st = document.createElement('style'); st.id = 'pkLoadingCss';
    st.textContent = '.pkLoading{background:linear-gradient(110deg,#17171b 30%,#2c2c35 50%,#17171b 70%) !important; background-size:220% 100% !important; animation:pkShimmer 1.2s linear infinite;}'
      + '@keyframes pkShimmer{from{background-position:120% 0}to{background-position:-120% 0}}'
      + '@media (prefers-reduced-motion: reduce){.pkLoading{animation:none;}}';
    document.head.appendChild(st);
  }
  window.omranPicker = { open: function(cfg){
    var sheet = el('pickerSheet'), grid = el('pickerSheetGrid');
    if(!sheet || !grid) return;
    pkCss();
    /* v-lighting-3d: العرض الأفقي للإضاءة وحدها، ويُصفّر عند فتح معرض آخر.
       v-picker-cols (المالك ١٦ أكتوبر: «صور مغبّشة أكثرها»): '' كانت تمحو الأعمدة المكتوبة في وسم الشبكة نفسه (partials-core)،
       فكلّ معرض غير الإضاءة صار بطاقة واحدة بعرض الشاشة وصورة ٣٦٠ بكسل ممطوطة ٤ أضعاف. الافتراضيّ يُكتب صريحًا. */
    /* v-decor-18 (المالك: «على شكل الفيديوهات مش بالطول»): الأفقيّ عمودان على الجوّال لا بطاقة واحدة بعرض الشاشة. */
    grid.style.gridTemplateColumns = cfg.landscape ? 'repeat(auto-fill,minmax(min(45%,230px),1fr))' : 'repeat(auto-fill,minmax(150px,1fr))';
    el('pickerSheetTitle').textContent = cfg.title || '';
    el('pickerSheetCount').textContent = cfg.count || '';
    grid.innerHTML = '';
    (cfg.items || []).forEach(function(it, idx){
      var card = document.createElement('div');
      card.style.cssText = 'border-radius:14px;overflow:hidden;cursor:pointer;background:#17171b;' +
        (it.active ? 'border:2px solid #d4af37;box-shadow:0 0 14px rgba(212,175,55,.3);' : 'border:1px solid #2a2a30;');
      var wrap = document.createElement('div');
      wrap.style.cssText = 'position:relative;aspect-ratio:'+(cfg.landscape ? '16/9' : '3/4')+';background:linear-gradient(160deg,#23232a,#101014);display:flex;align-items:center;justify-content:center;';
      // it.bg (لوحة ألوان النمط) تعطي بطاقة احترافية بلا شارة إيموجي إطلاقًا.
      if(it.bg){ wrap.style.background = it.bg; }
      else {
        var badge = document.createElement('div');
        badge.textContent = (String(it.title || '').trim().match(/^\S+/) || [''])[0];
        badge.style.cssText = 'width:54px;height:54px;border-radius:50%;border:1px solid rgba(212,175,55,.4);background:rgba(212,175,55,.06);display:flex;align-items:center;justify-content:center;font-size:22px;';
        wrap.appendChild(badge);
      }
      if(it.img){
        var im = document.createElement('img');
        /* v-picker-shimmer (تدقيق ١٨ أكتوبر: صور الخيارات مربّعات فارغة نحو ٨ ث بلا مؤشّر): لمعة تحميل على البطاقة حتّى تصل الصورة
           أو يفشل احتياطها — المعاينة المولّدة تأخذ ثوانيَ في أوّل طلب. */
        wrap.classList.add('pkLoading');
        im.onload = function(){ wrap.classList.remove('pkLoading'); };
        /* v-picker-load: أول ١٢ صورة تُحمَّل فورًا (كانت كلها كسولة فبدت «لا تتحمّل») */
        im.src = it.img; im.alt = it.title || ''; im.loading = idx < 12 ? 'eager' : 'lazy'; im.decoding = 'async';
        im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;';
        im.onerror = function(){
          if(it.img2 && !im.__flat){ im.__flat = 1; im.src = it.img2; }
          else { wrap.classList.remove('pkLoading'); im.remove(); }
        };
        wrap.appendChild(im);
      }
      if(it.active){
        var tk = document.createElement('div'); tk.textContent = '✓';
        tk.style.cssText = 'position:absolute;top:6px;inset-inline-start:7px;width:22px;height:22px;border-radius:50%;background:#d4af37;color:#141414;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;';
        wrap.appendChild(tk);
      }
      /* v-decor-18: بطاقة الترندات — الصورة تملأ البطاقة والاسم فوقها في أسفلها، بلا سطر وصف تحتها.
         v-photo-only (المالك ١٧ أكتوبر: «انماط الصور والاستايل والازياء… اي صوره تحتها احذفها نهائي»): هذا لكلّ معرض «عرض الكل»
         (الستايل والأزياء والديكور)، لا للترندات وحدها — لا شريط اسم ووصف تحت الصورة. */
      var info = document.createElement('div');
      info.style.cssText = 'position:absolute;inset:auto 0 0 0;padding:22px 8px 8px;text-align:center;pointer-events:none;background:linear-gradient(0deg,rgba(0,0,0,.85),rgba(0,0,0,0));';
      var nm = document.createElement('div');
      nm.textContent = it.title || '';
      nm.style.cssText = 'font-size:12.5px;font-weight:700;line-height:1.3;text-shadow:0 1px 3px rgba(0,0,0,.9);color:' + (it.active ? '#e9c75a' : '#fff') + ';';
      info.appendChild(nm);
      wrap.appendChild(info); card.appendChild(wrap);
      card.onclick = function(){ shut(); if(cfg.onPick) cfg.onPick(it.v); };
      grid.appendChild(card);
    });
    sheet.style.display = 'flex';
    var c = el('pickerSheetClose');
    if(c) c.onclick = shut;
  } };
  /* v-picker-release (المالك ٢٤ سبتمبر، قياس «فحص النظام» من جهازه: ٣٣ صورة مفكوكة و«ظاهرة ١»
     — أي ٣٢ صورة في حاويات مخفيّة): الإغلاق كان `display:none` وحده، فتبقى بطاقات المعرض كلّها
     وصورها مفكوكة في الذاكرة إلى أن يُفتح معرض آخر. المعرض يُبنى من الصفر في كلّ فتحة
     (`grid.innerHTML = ''` أوّل open) فإفراغه عند الإغلاق لا يفقد شيئًا ولا يؤخّر فتحة قادمة. */
  function shut(){
    var sheet = el('pickerSheet'), grid = el('pickerSheetGrid');
    if(sheet) sheet.style.display = 'none';
    if(grid) grid.innerHTML = '';
  }
  /* بطاقة مصغّرة موحّدة «عرض الكل ›» — get() ترجع {img,name,sub}،
     وopenCfg() ترجع إعدادات open. ترجع {el,refresh}. */
  window.omranPicker.trigger = function(get, openCfg){
    var d = document.createElement('div');
    d.style.cssText = 'display:flex;align-items:center;gap:10px;border:1px solid var(--border,#333);border-radius:12px;padding:8px 10px;cursor:pointer;background:var(--panel2,#101014);';
    var th = document.createElement('div');
    th.style.cssText = 'position:relative;width:44px;height:58px;border-radius:8px;overflow:hidden;flex:none;background:linear-gradient(160deg,#23232a,#101014);';
    var im = document.createElement('img');
    im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;';
    im.onerror = function(){ im.style.visibility = 'hidden'; };
    th.appendChild(im);
    var info = document.createElement('div');
    info.style.cssText = 'flex:1;min-width:0;';
    var nm = document.createElement('div');
    nm.style.cssText = 'font-size:13.5px;font-weight:700;';
    var sb = document.createElement('div');
    sb.style.cssText = 'font-size:11px;color:var(--muted,#999);';
    info.appendChild(nm); info.appendChild(sb);
    var all = document.createElement('span');
    all.textContent = (typeof t === 'function' && t('portraitStyleBrowseAll') !== 'portraitStyleBrowseAll') ? t('portraitStyleBrowseAll') : ((localStorage.getItem('aiapp_lang') === 'en') ? 'Browse all ›' : 'عرض الكل ›');
    all.style.cssText = 'color:#d4af37;font-size:12.5px;font-weight:700;flex:none;';
    d.appendChild(th); d.appendChild(info); d.appendChild(all);
    function refresh(){
      var s = get() || {};
      nm.textContent = s.name || '';
      sb.textContent = s.sub || '';
      if(s.bg) th.style.background = s.bg;
      /* v-art-defer: البطاقة المصغّرة تُبنى عند الإقلاع داخل نوافذ مغلقة (الديكور، المناسبة،
         الموسم)، فكانت صورتها تُحمَّل بلا أن يراها أحد. الحاوية th بمقاس ثابت 44×58 فلها
         تخطيطها دائمًا — التأجيل عليها آمن، والصورة تصل عند فتح النافذة. */
      if(s.img){
        im.style.visibility = 'visible';
        if(window.__omranWhenSeen) window.__omranWhenSeen(im, function(){ im.src = s.img; });
        else im.src = s.img;
      }
      else im.style.visibility = 'hidden';
    }
    d.onclick = function(){ window.omranPicker.open(openCfg()); };
    refresh();
    return { el: d, refresh: refresh };
  };
})();
/* v-mob-compact: بصمة جديدة لأن CSS الجوال تغيّر — يكسر كاش الـSW */
/* v-mob-lock: بصمة جديدة — قفل تمرير الجوال */
/* v-mob-lock2 */
/* v-ios-textsize */
/* v-morph-btn */

/* v-morph-btn: الخانة فاضية = مايك، تكتب = زر الإرسال مكانه (نمط واتساب).
   المزامنة على input + بعد الإرسال (المسح البرمجي لا يطلق input). */
(function(){
  const p = document.getElementById('prompt'), box = document.getElementById('composerBox');
  if(!p || !box) return;
  const sync = () => box.classList.toggle('typing', !!p.value.trim());
  p.addEventListener('input', sync);
  p.addEventListener('change', sync);
  p.addEventListener('keyup', sync);
  const bs = document.getElementById('btnSend');
  if(bs) bs.addEventListener('click', () => setTimeout(sync, 80));
  setInterval(sync, 700); // شبكة أمان للمسح البرمجي
  sync();
})();
/* v-nav-lower */
/* v-plus-tools-desktop */
/* v-ios-settings-scroll */
/* v-ios-nav-tap */
/* v-ios-tap-fallback */
/* v-diag-nav */
/* v-ios-nav-restore */
/* v-edu-lab */
/* v-stocks-fullpage */
/* v-err-banner-quiet */
/* v-about-lux */
/* v-intro-videos */
/* v-chat-direct */
/* v-boot-watchdog */
/* v-ios-slider */
/* v-boot-watchdog3 */

/* v-maha-center: «م» في خانة الصف توسَّط بحبرها لا بصندوق سطرها — مقاييس
   الخط تختلف بين الأجهزة فتنزل الميم عن المركز؛ نقيس حبر الحرف فعليًّا
   (canvas TextMetrics) ونزيحه ليطابق مركز الخانة بالبكسل، ونعيد القياس
   بعد تحميل خط الصفحة. */
(function centerMahaGlyph(){
  const g = document.querySelector('#composerRow #btnMahaDock .mahaGlyph');
  if(!g) return;
  const fix = () => {
    try{
      const cs = getComputedStyle(g);
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      const m = ctx.measureText(g.textContent || 'م'); // v-voice-letter: «م» أو «ع» حسب الشخصيّة
      if(m.fontBoundingBoxAscent === undefined) return; // متصفح قديم: تبقى إزاحة CSS الافتراضية
      const spanH = g.getBoundingClientRect().height;
      const baselineTop = (spanH - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      const inkCenter = baselineTop + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
      // أفقيًّا كذلك: حبر الميم يميل عن منتصف صندوق تقدّمها فنزيحه للمنتصف.
      // الحبر يمتد من ‎-Left إلى ‎+Right حول نقطة الأصل، ومنتصفه = (R−L)/2.
      const inkMidX = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
      const shiftX = (m.width / 2) - inkMidX;
      g.style.transform = 'translate(' + shiftX.toFixed(1) + 'px,' + (spanH / 2 - inkCenter).toFixed(1) + 'px)';
    }catch(e){ __swallow(e, 'ui:maha-center'); }
  };
  fix();
  window.__mahaGlyphFix = fix; // v-voice-letter: يُعاد التوسيط عند تبديل الحرف
  try{ if(document.fonts && document.fonts.ready) document.fonts.ready.then(fix, () => {}); }catch(e){ __swallow(e, 'ui:maha-center#fonts'); }
})();

/* v-topbar-merge (أمر عمران ١٢ سبتمبر): شريط الأسهم ينتقل إلى وسط الهيدر.
   النقل هنا لا في index.html لأنّ #stockTicker شقيق للهيدر لا ابنه، ونقله
   في المصدر كان يعني تحريك كتلة كاملة داخل ملفّ ٨٧ ك.ب — نقلةٌ واحدة في
   وقت التشغيل أأمن وأقلّ أثرًا.
   لا اسم محادثة ولا خطّ في الوسط: المحاولة السابقة وضعت عنصر عنوان هناك
   فظهر «كود ملصوق · 169 KB» وخلفه خطّ طويل — حُذف العنصر كلّه لا نصّه،
   فلا يبقى أثر مرسوم حين تُطوى الأسهم.
   (كان الجوال مستثنًى؛ صار مشمولًا بأمر عمران ١٣ سبتمبر — v-topbar-merge-mobile.) */
(function(){
  function build(){
    /* v-topbar-merge-mobile (أمر عمران ١٣ سبتمبر): النقل يشمل الجوال أيضًا —
       كان مستثنًى؛ الشكل على الجوال في كتلة v-topbar-merge-mobile بـindex.html. */
    var hdr = document.querySelector('header');
    var acts = document.getElementById('headerActions');
    if(!hdr || !acts) return false;
    if(document.getElementById('omHeadCenter')) return true;
    var tk = document.getElementById('stockTicker');
    var tg = document.getElementById('stockTickerToggle');
    var wrap = document.createElement('div');
    wrap.id = 'omHeadCenter';
    hdr.insertBefore(wrap, acts);
    /* الزرّ يخرج من داخل الشريط ليبقى مضغوطًا حتى لو أُخفي الشريط،
       ومعالجه الأصليّ في شريحة الأسهم يبقى مربوطًا عليه — نقل لا إعادة بناء. */
    if(tg) wrap.appendChild(tg);
    if(tk) wrap.appendChild(tk);
    return true;
  }
  if(!build()){
    var n = 0;
    var id = setInterval(function(){ if(build() || ++n > 40) clearInterval(id); }, 250);
  }
})();

/* v-mode-nav (أمر عمران ١٣ سبتمبر): زرّ الوضع الفاتح/الداكن ينتقل من الهيدر
   إلى شريط الجانبي السفلي بجوار «الإعدادات» — الهيدر صار لعمود المحادثة وحده
   وشريط الأسهم يأخذ سطره كلّه حتى الطرف. الزرّ الأصليّ #btnMode يبقى في
   مكانه مخفيًّا بـCSS (v-frame-c) لأنّ مزامنة الأيقونة والعنوان (v434) تكتب
   عليه؛ زرّ التنقّل مرآة له: أيقونته وعنوانه يُنسخان منه عند كل تغيير
   (MutationObserver) فيتبعان الوضع واللغة بلا منطق ثانٍ.
   ليس .omNavBtn عمدًا: سلك التبويبات في ui-wiring.js يلوّن كل .omNavBtn
   «نشطًا» عند النقر، وهذا زرّ فعل لا تبويب. على الجوال يُلحق بالشريط
   السفلي #omranBottomNav تبويبًا خامسًا. */
(function(){
  function isMobile(){
    try{ return document.documentElement.classList.contains('mobile-ui'); }
    catch(e){ return false; }
  }
  function build(){
    var src = document.getElementById('btnMode');
    /* الجوال: الشريط السفلي (أمر عمران «طبّقها على الهواتف»)؛ الكمبيوتر: أسفل الجانبي. */
    var foot = document.getElementById(isMobile() ? 'omranBottomNav' : 'omranSidebarFoot');
    if(!src || !foot) return false;
    if(document.getElementById('omNavMode')) return true;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'omNavMode'; b.className = 'omModeNav';
    var ic = document.createElement('span'); ic.className = 'omModeNavIcon';
    var lb = document.createElement('span'); lb.className = 'omModeNavLabel';
    b.appendChild(ic); b.appendChild(lb);
    function mirror(){
      ic.innerHTML = src.innerHTML;
      lb.textContent = src.title || '';
      b.title = src.title || '';
    }
    mirror();
    try{
      new MutationObserver(mirror).observe(src, { childList: true, attributes: true, attributeFilter: ['title'] });
    }catch(e){ __swallow(e, 'ui:mode-nav#observe'); }
    b.addEventListener('click', function(){
      try{ if(typeof window.omToggleMode === 'function') window.omToggleMode(); }
      catch(e){ __swallow(e, 'ui:mode-nav#toggle'); }
      mirror();
    });
    foot.appendChild(b);
    return true;
  }
  if(!build()){
    var n = 0;
    var id = setInterval(function(){ if(build() || ++n > 40) clearInterval(id); }, 250);
  }
})();
