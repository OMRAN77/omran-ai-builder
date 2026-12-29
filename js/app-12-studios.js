// v530: مساعد ضغط الصور — يُقلّص الصورة إلى حدّ MAX px ويُصدّرها JPEG 0.85
// يمنع خطأ «Request Entity Too Large» (413) في كل مودالات الاستوديو.
function __compressImg(file, onDone, MAX){
  MAX = MAX || 1024;
  if(file && !file.__omranNorm && (/hei[cf]/i.test(file.type || '') || /\.hei[cf]$/i.test(file.name || '')) && typeof omranNormalizeImageFile === 'function'){
    omranNormalizeImageFile(file).then(function(f){ try{ f.__omranNorm = true; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:6'); /* guard-ok */ } __compressImg(f, onDone, MAX); }, function(){ onDone(''); });
    return;
  }
  const reader = new FileReader();
  reader.onerror = function(){ onDone(''); };
  reader.onload = function(){
    const img = new Image();
    img.onload = function(){
      let w = img.width, h = img.height;
      if(Math.max(w,h) > MAX){ const k = MAX/Math.max(w,h); w=Math.round(w*k); h=Math.round(h*k); }
      const c = document.createElement('canvas');
      c.width=w; c.height=h;
      c.getContext('2d').drawImage(img,0,0,w,h);
      onDone(c.toDataURL('image/jpeg',0.85));
    };
    img.onerror = function(){ onDone(''); };
    img.src = String(reader.result||'');
  };
  reader.readAsDataURL(file);
}
/* v-fav-quota (تدقيق ١٨ أكتوبر: الحفظ الثالث في مفضّلة «ستايل AI» والثاني في الأزياء يفشلان بصمت؛ أمر المالك ٢٠ أكتوبر، الدفعة ٣:
   «إما ينحفظ، أو تطلع رسالة واضحة»؛ من حزمة a11 في ten-a): المفضّلة كانت تخزّن النتيجة كاملة (~٢٫٤ م.ب dataURL) في localStorage بلا
   حارس، فيرمي setItem عند الحدّ ولا يقول الزرّ شيئًا — واللوحة تعرض مصغّرة ٥٠×٥٠ فقط. __omranFavThumb تصغّرها JPEG بضلع ٧٦٨ (نحو ١٠٠ ك.ب)
   قبل الحفظ فتتّسع لعشرات، و__omranLsPut تحفظ داخل try وترجع نجح/فشل. لا حذف تلقائيّ لمفضّلة قائمة عند الامتلاء (بيانات المستخدم) —
   الفشل يظهر على الزرّ (memorySaveError) وstorageFullWarning في سطر الحالة. */
function __omranFavThumb(src, onDone){
  let done = false;
  const fin = function(v){ if(done) return; done = true; onDone(v); };
  try{
    const img = new Image();
    img.onload = function(){
      try{
        let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if(!w || !h){ fin(src); return; }
        if(Math.max(w, h) > 768){ const k = 768 / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        fin(c.toDataURL('image/jpeg', 0.85));
      }catch(e){ __swallow(e, 'fav:thumb'); fin(src); }
    };
    img.onerror = function(){ fin(src); };
    img.src = src;
  }catch(e){ __swallow(e, 'fav:thumb'); fin(src); }
}
function __omranLsPut(key, val){
  try{ localStorage.setItem(key, JSON.stringify(val)); return true; }
  catch(e){ __swallow(e, 'fav:quota'); return false; }
}
// v530: آمن res.json() — يُرجع كائن خطأ بدل رمي استثناء JSON حين يردّ السيرفر نصًّا (مثل 413)
async function __safeJson(res){
  const txt = await res.text().catch(()=>'');
  try{ return JSON.parse(txt); }
  catch(e){ return { error: txt.slice(0,200) || ('HTTP '+res.status) }; }
}
/* v-audit-studcli (cli-studios-4): كتل catch في الاستوديوهات كانت تلصق e.message بعد «❌ خطأ:» — فيرى المستخدم بأيّ لغة جملة الخادم
   العربيّة («تعذّر إنشاء الصورة الآن…»)، أو نصًّا تقنيًّا فيه اسم مزوّد ومتغيّر («Server is missing <المفتاح>»، «Proxy error: …»)، أو
   نصّ ٤١٣ الخامّ من __safeJson. الرموز المعروفة تُحوَّل إلى مفاتيحها بالـ١٤ لغة، وما سواها رسالة عامّة مترجمة (fbKey وإلّا «تعذّر إنشاء
   الصورة»)، والنصّ الخامّ للمالك وحده بين قوسين للتشخيص. الاحتياط العربيّ/الإنجليزيّ لا يُستعمل إلّا قبل جاهزيّة المترجم. */
const __STUDIO_ERR_FB = {
  voiceImageFailed: ['ما قدرت أسوي الصورة، حاول مرة ثانية.', "Couldn't create the image, please try again."],
  designAiSuggestError: ['تعذر توليد أفكار، حاول مرة أخرى.', 'Could not generate ideas, try again.'],
  svcPaused: ['الخدمة متوقّفة مؤقّتًا — جرّب بعد قليل.', 'This service is temporarily unavailable — please try again shortly.'],
  portraitLimitReached: ['وصلت للحد اليومي المسموح لهذه الميزة، حاول غدًا', 'You reached the daily limit for this feature, try again tomorrow'],
  portraitNeedLogin: ['يرجى تسجيل الدخول لاستخدام هذه الميزة', 'Please log in to use this feature'],
  acctAvatarTooBig: ['الصورة كبيرة جدًا، اختر صورة أصغر', 'The image is too large, choose a smaller one'],
};
function __studioErrMsg(e, fbKey){
  const raw = String((e && e.message) || e || '').trim();
  let key = fbKey || 'voiceImageFailed';
  if(raw === 'unavailable') key = 'svcPaused';
  else if(raw === 'daily_limit_reached') key = 'portraitLimitReached';
  else if(raw === 'auth_required') key = 'portraitNeedLogin';
  else if(/\b413\b|Entity Too Large|PAYLOAD_TOO_LARGE/i.test(raw)) key = 'acctAvatarTooBig';
  let msg = '';
  try{ if(typeof window.t === 'function'){ const v = window.t(key); if(v && v !== key) msg = String(v); } }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-12-studios:81'); /* guard-ok — المترجم لم يجهز: الاحتياط أدناه */ }
  if(!msg){ const fb = __STUDIO_ERR_FB[key] || __STUDIO_ERR_FB.voiceImageFailed; msg = (typeof window.__bT === 'function') ? window.__bT(fb[0], fb[1]) : fb[0]; }
  msg = '❌ ' + String(msg).replace(/^\s*❌\s*/, '');
  if(raw && !/^[a-z_]+$/.test(raw) && typeof omranOwnerUi === 'function' && omranOwnerUi()) msg += ' (' + raw.slice(0, 300) + ')';
  return msg;
}

/* ---------- 🏠 AI Interior Design (Gemini image, server-side owner key) ---------- */
(function(){
  const modal = $('#designAiModal');
  const btnOpen = $('#btnDesignAI');
  const btnClose = $('#designAiCloseBtn');
  const btnGenerate = $('#designAiGenerateBtn');
  const btnSuggest = $('#designAiSuggestBtn');
  const suggestBox = $('#designAiSuggestBox');
  const suggestList = $('#designAiSuggestList');
  const fileInput = $('#designAiFileInput');
  const fileBtn = $('#designAiFileBtn');
  const fileNameEl = $('#designAiFileName');
  const sourcePreview = $('#designAiSourcePreview');
  const placeEl = $('#designAiPlace');
  const gridEl = $('#designAiGrid');
  /* v-decor-upload-top (المالك ٢٤ أكتوبر: «اذا فتحت الأفكار خاصية التحميل ماتسكر»): مربّع الرفع أوّل النافذة ولا يُخفى أبدًا — كان syncPlace
     (v-decor-place-sync) يخفيه مع أيّ مكان: من المعرض، أو عند إعادة فتح النافذة بعد نقطة في البوستر (تكتب المكان بلا change).
     «نوع المكان» يبقى صادقًا: مكان مختار = تصميم بلا صورة، فتُخفى المعاينة وحدها ويقول المربّع «لم يتم اختيار ملف» (الصورة لا تُرسل —
     لا إسقاط بلا تنبيه)، و«من صورتي» يعيدهما. وصندوق الأفكار لا يكتب المكان ما دامت صورة مرفوعة (ideaPlace) — تصفّح الأفكار لا يمسّ الرفع. */
  function syncPlace(){
    const on = !!(placeEl && placeEl.value);
    if(sourcePreview) sourcePreview.style.display = (!on && selectedBase64) ? 'block' : 'none';
    if(selectedFile) fileLabel(on ? '' : selectedFile.name);
  }
  /* v-decor-file-lang: السطر يحمل data-i18n="fileNoneChosen" فكان تبديل اللغة (applyLanguage يكتب كلّ [data-i18n]) يعيده «لم يتم اختيار ملف»
     وصورتك مرفوعة. اسم الملفّ يُكتب بلا المفتاح، و«لا ملفّ» يعيده فيُترجم مع اللغة كما كان. */
  function fileLabel(name){
    if(!fileNameEl) return;
    if(name){ fileNameEl.removeAttribute('data-i18n'); fileNameEl.textContent = name; }
    else { fileNameEl.setAttribute('data-i18n', 'fileNoneChosen'); fileNameEl.textContent = t('fileNoneChosen'); }
  }
  /* بطاقة «نوع المكان» (selTrigger في design-sels) تتبع ما يكتبه صندوق الأفكار بلا change، والمعاينة معها */
  function placeCard(){ try{ if(placeEl && placeEl.__tr) placeEl.__tr.refresh(); }catch(e){ __swallow(e, 'decor:place-card'); } syncPlace(); }
  if(placeEl) placeEl.addEventListener('change', syncPlace);
  const styleEl = $('#designAiStyle');
  const lightingEl = $('#designAiLighting');
  const furnitureEl = $('#designAiFurniture');
  const flooringEl = $('#designAiFlooring');
  const fabricEl = $('#designAiFabric');
  const wallColorEl = $('#designAiWallColor');
  const curtainsEl = $('#designAiCurtains');
  const rearrangeEl = $('#designAiRearrange');
  const decorPlantsEl = $('#designAiDecorPlants');
  const decorArtEl = $('#designAiDecorArt');
  const decorAccessoriesEl = $('#designAiDecorAccessories');
  const statusEl = $('#designAiStatus');
  const resultEl = $('#designAiResult');
  const resultWrap = $('#designAiResultWrap'); /* v-decor-fix: كان غير معرّف فيرمي ReferenceError عند كل ضغطة «صمم الغرفة» */
  const downloadEl = $('#designAiDownloadLink');
  if(!modal || !btnOpen) return;

  function isEn(){ return localStorage.getItem('aiapp_lang') === 'en'; }
  function bT(a,e){ return (typeof window!=='undefined'&&window.__bT) ? window.__bT(a,e) : (isEn()?e:a); }
  function t(key){
    /* v-global-first: المترجم العام (الـ14 لغة) أولًا — المحلي يعرف عربي/إنجليزي فقط */
    try{ if(typeof window.t === 'function' && window.t !== t){ const g = window.t(key); if(g && g !== key) return g; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:143'); /* لم يجهز بعد */ }
    const dict = (typeof I18N !== 'undefined') ? I18N[bT('ar','en')] : null;
    return (dict && dict[key]) || key;
  }
  function setStatus(text){
    statusEl.style.display = text ? 'block' : 'none';
    statusEl.textContent = text || '';
  }

  let selectedFile = null;
  let selectedBase64 = '';
  let selectedMime = 'image/jpeg';

  btnOpen.onclick = () => {
    modal.style.display = 'flex';
    /* v651: صفّ «غرفتي بكل الأنماط» يُبنى قبل وصول ملفّ اللغة الكسول فيتجمّد — يُعاد عند الفتح. */
    try { buildCompareStyleRow(); } catch(_e651) { typeof __swallow === 'function' && __swallow(_e651, 'app-12-studios:159'); /* guard-ok: rebuilding the compare row is cosmetic — a failure must never block opening the modal. */ }
    closeHeaderMenu();
  };
  btnClose.onclick = () => { modal.style.display = 'none'; };
  modal.addEventListener('click', (e) => { if(e.target === modal) modal.style.display = 'none'; });

  if(fileBtn) fileBtn.onclick = () => fileInput.click();

  fileInput.onchange = () => {
    const file = fileInput.files && fileInput.files[0];
    if(!file) return;
    if(suggestStatusEl) suggestStatus(''); /* v-decor-suggest-msg: «ارفع صورة الغرفة أولًا» تحت الزرّ لا يبقى بعد رفعها */
    selectedFile = file;
    /* v-decor-place-sync: صورة جديدة ترجع «نوع المكان» إلى «من صورتي» (بحدث change فتتبعه البطاقة) — كان المكان يُسقطها بلا تنبيه */
    if(placeEl && placeEl.value){ placeEl.value = ''; placeEl.dispatchEvent(new Event('change', { bubbles: true })); }
    selectedMime = 'image/jpeg';
    fileLabel(file.name);
    __compressImg(file, function(dataUrl){
      if(!dataUrl){ selectedBase64 = ''; sourcePreview.style.display = 'none'; return; }
      selectedBase64 = dataUrl.split(',')[1] || '';
      sourcePreview.src = dataUrl;
      sourcePreview.style.display = 'block';
    });
  };

  let variantSrc = null;
  /* v-decor-ideas: أفكار بلا صورة — رقائق لأنواع الأماكن + سطر حرّ «اكتب ما تريد» */
  const ideaChips = document.getElementById('designAiIdeaChips');
  const ideaText = document.getElementById('designAiIdeaText');
  const ideaGo = document.getElementById('designAiIdeaGo');
  const ideaTitle = document.getElementById('designAiIdeasTitle');
  /* v-decor-poster: البوستر نفسه هو الأزرار — كل غرفة نقطة نقر، والمخ = أعطني أفكارًا */
  /* v-poster-notext (أمر المالك ١٧ أكتوبر «أولّده»): بوستر مولَّد بمولّد الموقع المدفوع بلا أيّ نصّ، 1640×1230 (ضعفا عرض العرض ٨٢٠)،
     الغرف الـ١٢ شبكة ٤×٣ والمواضع مقيسة بالشبكة المئويّة من الصورة نفسها (scratchpad grid.mjs). الأسماء HTML فوقه لكلّ اللغات. */
  const POSTER_SRC = 'assets/decor/chips/poster.webp';
  const POSTER_HOT = {
    restaurant: [4.5, 5.0, 21.5, 29.0],
    cafe:       [27.3, 5.0, 21.5, 29.0],
    bedroom:    [50.3, 5.0, 22.5, 29.0],
    majlis:     [74.0, 5.0, 22.5, 29.0],
    living:     [4.5, 36.0, 21.5, 29.0],
    kitchen:    [27.3, 36.0, 21.5, 29.0],
    office:     [50.3, 36.0, 22.5, 29.0],
    kids:       [74.0, 36.0, 22.5, 29.0],
    shop:       [4.5, 66.5, 21.5, 29.0],
    bath:       [27.3, 66.5, 21.5, 29.0],
    entrance:   [50.3, 66.5, 22.5, 29.0],
    garden:     [74.0, 66.5, 22.5, 29.0]
  };
  function buildIdeaChips(){
    if(!ideaChips || !placeEl) return;
    ideaChips.innerHTML = '';

    function optName(o){ return (window.__optT ? window.__optT(o) : o.textContent).trim(); }

    function textChips(){
      ideaChips.innerHTML = '';
      Array.prototype.forEach.call(placeEl.options, function(o){
        if(!o.value) return;
        const c = document.createElement('button');
        c.type = 'button'; c.className = 'btn'; c.dataset.place = o.value;
        c.style.cssText = 'width:auto; padding:6px 11px; font-size:12.5px; border-radius:999px;';
        c.textContent = optName(o);
        c.onclick = function(){ ideaPlace(o.value); };
        ideaChips.appendChild(c);
      });
    }

    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative; width:100%; max-width:820px; margin:0 auto; line-height:0; container-type:inline-size;';
    wrap.className = 'om3-skip'; /* v-three-colors: أزرار المواقع شفّافة فوق الصورة — لا تعبئة ولا حدّ (لقطة المالك ١٧ أكتوبر) */
    const poster = document.createElement('img');
    poster.src = POSTER_SRC;
    poster.alt = ''; poster.loading = 'lazy';
    poster.style.cssText = 'display:block; width:100%; height:auto; border-radius:14px;';
    poster.onerror = function(){ textChips(); };
    wrap.appendChild(poster);

    function hotBtn(box, name, round){
      const b = document.createElement('button');
      b.type = 'button';
      b.title = name;
      b.setAttribute('aria-label', name);
      b.style.cssText = 'position:absolute; left:' + box[0] + '%; top:' + box[1] + '%; width:' + box[2] + '%; height:' + box[3] +
        '%; background:none; border:2px solid transparent; border-radius:' + (round ? '50%' : '12px') +
        '; padding:0; margin:0; min-height:0; cursor:pointer; box-shadow:none; transition:.15s;';
      b.onmouseenter = function(){ b.style.borderColor = '#d4af37'; b.style.background = 'rgba(212,175,55,.15)'; };
      b.onmouseleave = function(){ b.style.borderColor = 'transparent'; b.style.background = 'none'; };
      return b;
    }

    Array.prototype.forEach.call(placeEl.options, function(o){
      const box = POSTER_HOT[o.value];
      if(!box) return;
      const name = optName(o);
      const b = hotBtn(box, name, false);
      b.dataset.place = o.value;
      /* v-poster-notext: البوستر الجديد بلا أيّ نصّ مطبوع (قواعد الصور) — الاسم HTML لكلّ اللغات والعربيّة معها */
      {
        const cap = document.createElement('span');
        cap.textContent = name;
        /* تدقيق ١٨ أكتوبر (الدفعة ٥، من b8 في ten-a): سطر واحد بقصّ كان يقطع «Living ro…» في خانة ~٦١px على جوّال ٣٩٠ — يلتفّ سطرين (الحاسوب سطر واحد كما كان) */
        cap.style.cssText = 'position:absolute; left:50%; bottom:3%; transform:translateX(-50%); width:96%; white-space:normal; overflow-wrap:anywhere; line-height:1.1; text-align:center;' +
          ' font-size:10px; font-size:clamp(10px, 1.5cqw, 14px); font-weight:800; color:#f3d98a; text-shadow:0 1px 3px #000, 0 0 8px #000; pointer-events:none;';
        /* v-hw-1316 (لقطة الديكور الإنجليزيّة): كلمة واحدة طويلة («Restaurant»، «Restaurante») كانت تنكسر وسط الكلمة «Restaura/nt».
           التقطيع بشرطة (hyphens) لا قاموس له في Chromium ويندوز فتختلف اللقطة عن الهاتف، والاسم يُترجم بعد البناء (مترجم الخيارات) فلا
           يُقاس هنا — فالعرض بقدر النصّ حتّى ١٢٤٪ يمتدّ في الفراغ بين الخانتين، وما زاد يلتفّ كما كان */
        cap.style.width = 'max-content';
        cap.style.maxWidth = '124%';
        b.appendChild(cap);
      }
      b.onclick = function(){ ideaPlace(o.value); };
      wrap.appendChild(b);
    });

    /* لا «مخ» في البوستر الجديد — زرّ «أعطني أفكارًا» الحقيقيّ (designAiIdeaGo) يبقى تحت البوستر */
    ideaChips.appendChild(wrap);

     if(ideaTitle){
     var __k = 'decorIdeasTitlePoster', __g = '';
    try{ if(typeof window.t === 'function'){ var __v = window.t(__k); if(__v && __v !== __k) __g = __v; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:279'); /* guard-ok */ }
      ideaTitle.textContent = '💡 ' + (__g || bT('أفكار بلا صورة — اضغط على المكان في الصورة أو اكتب ما تريد', 'Ideas without a photo — tap a place in the image or describe what you want'));
    }
    /* v-hw-resubmit-2: مفتاح أوّلًا (decorIdeaPh/decorIdeaGo بالـ١٤ لغة)، والثنائيّ احتياطًا */
    var __tk = function(k, ar, en){ try{ if(typeof window.t === 'function'){ var v = window.t(k); if(v && v !== k) return v; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:283'); /* guard-ok */ } return bT(ar, en); };
    if(ideaText) ideaText.placeholder = __tk('decorIdeaPh', 'مثال: مجلس عربي فخم لعشرين شخصًا', 'e.g. a luxurious Arabic majlis for twenty guests');
    if(ideaGo){ ideaGo.textContent = '✨ ' + __tk('decorIdeaGo', 'أعطني أفكارًا', 'Give me ideas'); ideaGo.style.display = ''; } /* v-poster-notext: الزرّ ظاهر — لا مخ في البوستر */
  }
  buildIdeaChips();
  /* v-poster-notext: الأسماء فوق البوستر HTML فتُعاد عند تبديل اللغة (applyLanguage يكتب html.lang) */
  try{ new MutationObserver(function(){ buildIdeaChips(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:289'); /* guard-ok — المتصفّحات القديمة: تبقى لغة التحميل */ }
  /* v-decor-gallery: معرض صور حقيقية (عشرات) من الويب — يفتح فورًا، والتوليد بالذكاء زرّ منفصل */
  const ideaStatusEl = document.getElementById('designAiIdeaStatus');
  const ideaGallery = document.getElementById('designAiIdeaGallery');
  const ideaAI = document.getElementById('designAiIdeaAI');
  function ideaStatus(txt){ if(!ideaStatusEl) return; ideaStatusEl.textContent = txt || ''; ideaStatusEl.style.display = txt ? 'block' : 'none'; }
  function noPhotos(){ return '😕 ' + bT('ما حصلت صورًا لهذا الطلب — جرّب وصفًا آخر، أو ولّد تصاميم بالذكاء.', 'No photos found for this — try another description, or generate AI designs.'); }
  let ideaReq = 0;
  let lastIdea = null; /* v-decor-ideas-ai: آخر ما فُتح في صندوق الأفكار (مكان أو وصف) — «ولّد ٤ تصاميم» يولّده هو */
  async function loadIdeas(opts){
    const my = ++ideaReq;
    lastIdea = { place: opts.place || '', q: opts.q || '' };
    if(ideaGallery){ ideaGallery.style.display = 'none'; ideaGallery.innerHTML = ''; }
    if(ideaAI) ideaAI.style.display = 'none';
    ideaStatus('⏳ ' + bT('أجمع لك صورًا وتصاميم…', 'Collecting photos and designs…'));
    try{
      const r = await fetch('/api/design-ideas', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ place: opts.place || '', q: opts.q || '', style: styleEl ? styleEl.value : '', token: (typeof authGet === 'function') ? authGet('aiapp_auth_token') : '' }) });
      const d = await __safeJson(r);
      if(my !== ideaReq) return;
      /* v-open-tools-cap: المعرض صار بجلسة وسقف يوميّ ثابت — نصّ الدخول والحدّ الموجودان بالـ١٤ لغة */
      if(d && d.error === 'auth_required'){ ideaStatus(t('designAiNeedLogin')); return; }
      if(d && d.error === 'daily_limit_reached'){ ideaStatus(t('designAiLimitReached')); return; }
      const imgs = Array.isArray(d.images) ? d.images : [];
      if(!imgs.length){
        /* v-ideas-resilient: مصدر الصور متوقف (حصّة) ≠ لا نتائج — نقول الحقيقة */
        if(d && d.error === 'provider'){
          /* v-audit-studcli (cli-studios-3): حالة المصادر (أسماء المزوّدين، off للمفتاح الناقص، عدد المدفوع) للمالك وحده — كـv-decor-fallback في designRun */
          var __dt = ''; try{ __dt = (d.detail && typeof omranOwnerUi === 'function' && omranOwnerUi()) ? (' (' +Object.keys(d.detail).map(function(k){ return k + ':' + d.detail[k]; }).join(' · ') + ')') : ''; }catch(e){ __dt = ''; }
          ideaStatus('⚠️ ' + bT('مصدر الصور متوقف مؤقتًا — جرّب بعد قليل، أو ولّد تصاميم بالذكاء.', 'The photo source is temporarily unavailable — try again shortly, or generate AI designs.') + __dt);
        }
        else ideaStatus(noPhotos());
        if(ideaAI) ideaAI.style.display = ''; return;
      }
      /* v-ideas-hosts (تدقيق ١٨ أكتوبر: «٢٩ صورة» والمعروض ١٨): العدد كان يُكتب قبل سقوط المكسورة — يتبع الظاهر، وصفر = «ما حصلت صورًا» */
      let shown = imgs.length;
      const galleryLine = () => '🖼️ ' + shown + ' ' + bT('صورة وتصميم من الويب — اضغط أي صورة لعرضها كبيرة', 'photos and designs from the web — tap any to open it');
      imgs.forEach(function(u){
        const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener';
        a.onclick = function(e){ if(window.omranLightbox){ e.preventDefault(); window.omranLightbox(u); } }; /* v-cx-ideas: معرض داخل التطبيق */
        a.style.cssText = 'display:block; break-inside:avoid; margin-bottom:6px; border-radius:12px; overflow:hidden; background:rgba(255,255,255,.04);';
        const im = document.createElement('img'); im.referrerPolicy = 'no-referrer'; im.src = u; im.loading = 'lazy'; im.alt = ''; /* مواقع تمنع الربط بالمُحيل */
        im.style.cssText = 'display:block; width:100%; height:auto;';
        im.onerror = function(){
          a.remove();
          shown--;
          if(my !== ideaReq) return;
          if(shown > 0){ ideaStatus(galleryLine()); return; }
          ideaGallery.style.display = 'none';
          ideaStatus(noPhotos());
          if(ideaAI) ideaAI.style.display = '';
        };
        a.appendChild(im); ideaGallery.appendChild(a);
      });
      ideaGallery.style.display = 'block';
      ideaStatus(galleryLine());
      if(ideaAI) ideaAI.style.display = '';
      try{ ideaGallery.scrollIntoView({ behavior:'smooth', block:'start' }); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:345'); /* guard-ok */ }
    }catch(e){ if(my === ideaReq) ideaStatus('⚠️ ' + bT('تعذّر جلب الصور الآن.', 'Could not fetch photos right now.')); }
  }
  if(ideaChips) Array.prototype.forEach.call(ideaChips.querySelectorAll('button[data-place]'), function(c){
    c.onclick = function(){ ideaPlace(c.dataset.place); };
  });
  /* v-decor-upload-top: مكان من صندوق الأفكار يُكتب في «نوع المكان» ما لم تكن صورتك المرفوعة قيد الاستعمال («من صورتي») — حينها تبقى
     هي ما يُصمَّم والبطاقة «من صورتي» والمعاينة ظاهرة؛ وفي وضع المكان (اختير من المعرض) تبدّله النقطة كما بلا صورة */
  function ideaPlace(v){
    if(placeEl && !(selectedBase64 && !placeEl.value)){ placeEl.value = v; placeCard(); }
    if(ideaText) ideaText.value = '';
    loadIdeas({ place: v });
  }
  if(ideaGo) ideaGo.onclick = function(){
    const v = ideaText ? ideaText.value.trim() : '';
    if(!v){ ideaStatus(bT('اكتب ما تريد أو اختر نوع المكان.', 'Describe what you want or pick a place.')); return; }
    if(placeEl && !selectedBase64){ placeEl.value = ''; placeCard(); }
    loadIdeas({ q: v });
  };
  if(ideaAI) ideaAI.onclick = async function(){
    ideaAI.disabled = true;
    ideaStatus('⏳ ' + bT('يولّد ٤ تصاميم بالذكاء… نحو دقيقة', 'Generating 4 AI designs… about a minute'));
    /* v-decor-ideas-ai: كان ينادي «صمم الغرفة» نفسه فيصمّم صورتك المرفوعة (تصميمًا واحدًا) والزرّ يقول ٤ تصاميم بلا صورة. الآن بلا صورتك دائمًا:
       النصّ الظاهر في السطر (وإلّا آخر وصف فُتح)، والمكان من «نوع المكان» كما كان — إلّا وصورتك قيد الاستعمال فالأفكار لا تكتبه، فمن آخر نقطة. */
    const q = (ideaText ? ideaText.value.trim() : '') || (lastIdea ? lastIdea.q : '');
    const photoInUse = !!(selectedBase64 && !(placeEl && placeEl.value));
    const pl = (photoInUse ? (lastIdea ? lastIdea.place : '') : (placeEl ? placeEl.value : '')) || (q ? 'custom' : '');
    try{ await designRun(pl ? { place: pl, idea: q } : null); }finally{ ideaAI.disabled = false; }
    ideaStatus('');
    try{
      const target = (gridEl && gridEl.style.display !== 'none') ? gridEl : ((resultEl && resultEl.style.display !== 'none') ? resultEl : statusEl);
      if(target) target.scrollIntoView({ behavior:'smooth', block:'start' });
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:377'); /* guard-ok */ }
  };
  if(ideaAI) ideaAI.textContent = '🎨 ' + bT('ولّد ٤ تصاميم بالذكاء الاصطناعي', 'Generate 4 AI designs');
  if(ideaText) ideaText.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); if(ideaGo) ideaGo.onclick(); } });

  /* run: null = «صمم الغرفة» (صورتك الظاهرة، وإلّا «نوع المكان»)؛ {place, idea} = تشغيل بلا صورة — من صندوق الأفكار (v-decor-ideas-ai)،
     أو «زوّدني مثله» على شبكة بمكانها نفسه. */
  async function designRun(run){
    const idea = run ? (run.idea || '') : (ideaText ? ideaText.value.trim() : '');
    const photoOn = !run && !!(selectedBase64 && sourcePreview && sourcePreview.style.display !== 'none'); // v-tool-drop: صورة المستخدم الظاهرة تُرسل — مكان من الملصق قبلها كان يُسقطها بصمت
    const placeVal = run ? (run.place || '') : (photoOn ? '' : ((placeEl ? placeEl.value : '') || (idea && !selectedBase64 ? 'custom' : '')));
    /* v-decor-before-pin: الصورة تُلتقط عند البدء — صورة ثانية تُرفع أثناء التوليد كانت تصير «قبل» في السحّاب لنتيجة الأولى */
    const srcB64 = placeVal ? '' : selectedBase64;
    const srcMime = selectedMime;
    const again = run || (placeVal ? { place: placeVal, idea } : null); /* «زوّدني مثله» يعيد مكان شبكته ولو رُفعت صورة بعدها (كان يقرأ الحالة الحاليّة) */
    const notesEl = document.getElementById('designAiNotes');
    if(!srcB64 && !placeVal){
      setStatus(t('designAiNeedPick'));
      return;
    }
    const token = (typeof authGet === 'function') ? authGet('aiapp_auth_token') : null;
    if(!token){
      setStatus(t('designAiNeedLogin'));
      return;
    }

    btnGenerate.disabled = true;
    /* v-fashion-show: الحاوية fashionAiResultWrap كانت تبقى display:none —
       الصورة تتولد وتختفي داخلها («الصور ما تطلع»). تُدار مع الصورة معًا. */
    if(resultWrap) resultWrap.style.display = 'none';
    resultEl.style.display = 'none';
    downloadEl.style.display = 'none';
    baHide();
    if(gridEl){ gridEl.style.display = 'none'; gridEl.innerHTML = ''; }
    setStatus(t('designAiGenerating'));

    try{
      const res = await fetch('/api/design-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: srcB64,
          mimeType: srcMime,
          place: placeVal,
          count: srcB64 ? 1 : 4, /* المكان ٤ تصاميم ولو بقيت صورتك في الذاكرة (كان selectedBase64 ? 1 : 4) */
          notes: ((placeVal && idea ? idea + '. ' : '') + (notesEl ? String(notesEl.value || '') : '')).slice(0, 400),
          variantOf: variantSrc || '',
          style: styleEl.value,
          lighting: lightingEl ? lightingEl.value : '',
          furniture: furnitureEl ? furnitureEl.value : '',
          flooring: flooringEl ? flooringEl.value : '',
          fabric: fabricEl ? fabricEl.value : '',
          wallColor: wallColorEl ? wallColorEl.value : '',
          curtains: curtainsEl ? curtainsEl.value : '',
          rearrange: !!(rearrangeEl && rearrangeEl.checked),
          decor: [
            decorPlantsEl && decorPlantsEl.checked ? 'plants' : null,
            decorArtEl && decorArtEl.checked ? 'art' : null,
            decorAccessoriesEl && decorAccessoriesEl.checked ? 'accessories' : null,
          ].filter(Boolean),
          token,
        }),
      });
      variantSrc = null;
      variantSrc = null;
      const data = await __safeJson(res);
      if(!res.ok || data.error){
        if(data.error === 'auth_required'){ setStatus(t('designAiNeedLogin')); return; }
        if(data.error === 'daily_limit_reached'){ setStatus(t('designAiLimitReached')); return; }
        if(data.error === 'unavailable'){ setStatus(t('svcPaused')); return; } // v-credit-out: رصيد مزوّد الصور نفد
        /* v-decor-fallback: سبب المزوّد (detail) للمالك وحده — مثل v-img-diag-owner؛ غيره يرى الرسالة الودّيّة فقط */
        const __why = (data.detail && typeof omranOwnerUi === 'function' && omranOwnerUi()) ? ' (' + String(data.detail).slice(0, 300) + ')' : '';
        throw new Error((data.error || 'unknown') + __why);
      }
      if(Array.isArray(data.images) && data.images.length && gridEl){
        gridEl.innerHTML = '';
        gridEl.style.display = 'grid';
        data.images.forEach((im, i) => {
          const u = 'data:' + (im.mimeType || 'image/webp') + ';base64,' + im.imageBase64;
          const a = document.createElement('a');
          a.href = u;
          a.download = 'omran-design-' + (i + 1) + '.webp';
          a.style.cssText = 'display:block; border-radius:var(--r-2); overflow:hidden; background:#000;';
          const g = document.createElement('img');
          g.src = u;
          g.style.cssText = 'width:100%; display:block;';
          a.appendChild(g);
          const cell = document.createElement('div');
          cell.appendChild(a);
          const vb = document.createElement('button');
          vb.type = 'button';
          vb.className = 'btn';
          vb.textContent = bT('\u2728 \u0632\u0648\u0651\u062F\u0646\u064A \u0645\u062B\u0644\u0647','\u2728 More like this');
          vb.style.cssText = 'width:100%; margin-top:5px; font-size:11.5px; padding:5px 4px;';
          vb.onclick = (ev) => { ev.preventDefault(); variantSrc = im.imageBase64; designRun(again); };
          cell.appendChild(vb);
          /* v-share-next: «مشاركة» تحت «زوّدني مثله» لكلّ تصميم */
          if(typeof window.omranAddShareNextTo === 'function'){ try{ window.omranAddShareNextTo(a, { kind: 'image', after: vb, className: 'btn', style: vb.style.cssText, name: 'omran-design-' + (i + 1) + '.webp' }); }catch(e){ __swallow(e, 'design:share-next'); } }
          gridEl.appendChild(cell);
        });
        dsReveal(gridEl); /* v-scene-kinds */
        setStatus(t('designAiDone'));
        return;
      }
      const dataUrl = 'data:' + (data.mimeType || 'image/png') + ';base64,' + data.imageBase64;
      // v-decor-ba: مع صورة مرفوعة السحّاب يعرض قبل/بعد؛ وبدونها صورة عادية.
      if(srcB64 && showBeforeAfter('data:' + srcMime + ';base64,' + srcB64, dataUrl)){
        resultEl.style.display = 'none';
      } else {
        resultEl.src = dataUrl;
        resultEl.style.display = 'block';
      }
      downloadEl.href = dataUrl;
      downloadEl.style.display = 'block';
      dsReveal((baWrap && baWrap.style.display !== 'none') ? baWrap : resultEl); /* v-scene-kinds */
      setStatus(t('designAiDone'));
    } catch(e){
      setStatus(__studioErrMsg(e));
    } finally {
      btnGenerate.disabled = false;
    }
  }
  btnGenerate.onclick = () => designRun(null);

  /* v-decor-suggest-msg (تدقيق ١٨ أكتوبر): رسائل «اقترح لي أفكار» كانت في #designAiStatus تحت «صمم الغرفة» — حاسوب top 1047 من 900،
     جوّال أبعد من الشاشة بـ650px — فلا يرى المستخدم شيئًا جنب الزرّ. سطرها تحت زرّها يُنشأ مرّة (بلا لمس partials-core).
     المعالج يظلّل setStatus باسمه فرسائله كلّها (والمثبّتة بنصّها في open-tools-cap) تذهب إليه. */
  let suggestStatusEl = null;
  function suggestStatus(text){
    if(!suggestStatusEl){
      suggestStatusEl = document.createElement('div');
      suggestStatusEl.id = 'designAiSuggestStatus';
      suggestStatusEl.setAttribute('role', 'status');
      suggestStatusEl.style.cssText = 'display:none; margin-top:8px; text-align:center; font-size:var(--fs-3); color:var(--muted);';
      btnSuggest.insertAdjacentElement('afterend', suggestStatusEl);
    }
    suggestStatusEl.style.display = text ? 'block' : 'none';
    suggestStatusEl.textContent = text || '';
  }
  if(btnSuggest) btnSuggest.onclick = async () => {
    const setStatus = suggestStatus; /* v-decor-suggest-msg */
    if(!selectedBase64){
      setStatus(t('designAiNeedImage'));
      return;
    }
    const token = (typeof authGet === 'function') ? authGet('aiapp_auth_token') : null;
    if(!token){
      setStatus(t('designAiNeedLogin'));
      return;
    }
    btnSuggest.disabled = true;
    suggestBox.style.display = 'none';
    setStatus(t('designAiSuggesting'));
    try{
      const res = await fetch('/api/design-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: selectedBase64, mimeType: selectedMime, lang: isEn() ? 'en' : (localStorage.getItem('aiapp_lang') || 'ar'), token }),
      });
      const data = await __safeJson(res);
      if(!res.ok || data.error){
        if(data.error === 'auth_required'){ setStatus(t('designAiNeedLogin')); return; }
        if(data.error === 'daily_limit_reached'){ setStatus(t('designAiLimitReached')); return; } /* v-open-tools-cap */
        if(data.error === 'unavailable'){ setStatus(t('svcPaused')); return; } /* v-provider-fail: رصيد المزوّد أو زحامه — لا «حاول مرة أخرى» */
        throw new Error(data.error || 'unknown');
      }
      const ideas = Array.isArray(data.suggestions) ? data.suggestions : [];
      suggestList.innerHTML = ideas.map((idea) => '<div style="margin-bottom:6px;">💡 ' + String(idea).replace(/</g,'&lt;') + '</div>').join('');
      suggestBox.style.display = ideas.length ? 'block' : 'none';
      setStatus(ideas.length ? '' : t('designAiSuggestError'));
    } catch(e){
      setStatus(t('designAiSuggestError'));
    } finally {
      btnSuggest.disabled = false;
    }
  };

  /* ---- v-decor-ba: سحّاب قبل/بعد — الأصل يتحوّل للتصميم بسحبة إصبع ---- */
  const baWrap = $('#designBAWrap');
  const baAfter = $('#designBAAfter');
  const baBeforeClip = $('#designBABeforeClip');
  const baBefore = $('#designBABefore');
  const baLine = $('#designBALine');
  /* v-compare-drag-all (طلب المالك ٢١ سبتمبر: «غيّرها» — نفس تحسين سحب أنماط الصور على بقيّة الأدوات):
     baSet(p) كانت تُقاد من <input type=range id=designBARange> مخفيّ (v-no-slider ٤ سبتمبر) فبلا وسيلة
     تفاعل. السحب صار مباشرة على baWrap نفسه بمقبض دائريّ فوق الخطّ الفاصل — baSet نفسها لم تتغيّر. */
  function baHide(){ if(baWrap) baWrap.style.display = 'none'; }
  function baSize(){ if(baWrap && baBefore) baBefore.style.width = baWrap.getBoundingClientRect().width + 'px'; }
  function baSet(p){
    if(baBeforeClip) baBeforeClip.style.width = p + '%';
    if(baLine) baLine.style.left = p + '%';
    baSize();
  }
  let __baDragging = false;
  function baPctFromEvent(ev){
    const rect = baWrap.getBoundingClientRect();
    if(!rect.width) return 0;
    return ((ev.clientX - rect.left) / rect.width) * 100;
  }
  if(baWrap){
    baWrap.style.touchAction = 'none';
    baWrap.style.cursor = 'ew-resize';
    baWrap.addEventListener('pointerdown', (ev) => {
      __baDragging = true;
      try{ baWrap.setPointerCapture(ev.pointerId); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:581'); /* guard-ok — بعض المتصفحات القديمة */ }
      baSet(baPctFromEvent(ev));
      ev.preventDefault();
    });
    baWrap.addEventListener('pointermove', (ev) => { if(__baDragging) baSet(baPctFromEvent(ev)); });
    ['pointerup', 'pointercancel'].forEach((evt) => baWrap.addEventListener(evt, () => { __baDragging = false; }));
  }
  window.addEventListener('resize', function(){ if(baWrap && baWrap.style.display !== 'none') baSize(); });
  function showBeforeAfter(beforeUrl, afterUrl){
    if(!baWrap || !baAfter || !baBefore) return false;
    baAfter.src = afterUrl;
    baBefore.src = beforeUrl;
    baAfter.onload = baSize;
    baWrap.style.display = 'block';
    baSet(0);
    return true;
  }
  window.__designShowBA = showBeforeAfter;
  window.__designBAHide = baHide;
  window.__designSourceUrl = function(){ return selectedBase64 ? ('data:' + selectedMime + ';base64,' + selectedBase64) : ''; };

  /* v-scene-kinds (المالك ١١ أكتوبر بصورة مشاهد الديكور: «والثانية للديكور… وكلّهم نفس الأفكار»): مشهد التوليد يُركَّب مكان صندوق
     الأفكار تحت الرفع (app-34-gen-wait، اللوحة decor؛ الرفع فوقه منذ v-decor-upload-top ولا يُخفى). والنتيجة — سحّاب قبل/بعد أو الصورة المفردة أو شبكة التصاميم الأربعة —
     وزرّ التحميل كانت تحت زرّ «صمم الغرفة» بلا تمرير إليها؛ تُنقل (العقد نفسها بمستمعيها) إلى قبل صندوق الأفكار، حيث كان المشهد،
     وبعرضه (٧٦٠ موسَّطة). */
  const DS_RESULT_STYLE = { maxWidth: '760px', marginInline: 'auto' };
  (function(){
    try{
      const anchor = document.getElementById('designAiIdeas');
      if(!anchor || !anchor.parentNode) return;
      [baWrap, resultEl, gridEl, downloadEl].forEach((n) => {
        if(!n) return;
        anchor.parentNode.insertBefore(n, anchor);
        Object.assign(n.style, DS_RESULT_STYLE);
      });
    }catch(e){ __swallow(e, 'decor:result-inplace'); }
  })();
  /* تدخل كاملة في الشاشة: عرض حاوية الصورة يُحدّ بنسبتها حتى يدخل ارتفاعها في DS_RESULT_VH من الشاشة (غرفة طوليّة بعرض ٧٦٠
     أطول من الشاشة). الصور العرضيّة — أغلب الغرف — تبقى بعرض المشهد. */
  const DS_RESULT_VH = 0.7;
  function dsFit(img, box){
    try{
      if(!img || !box || !img.naturalWidth || !img.naturalHeight) return;
      const maxH = Math.round(window.innerHeight * DS_RESULT_VH);
      box.style.maxWidth = Math.min(760, Math.round(maxH * img.naturalWidth / img.naturalHeight)) + 'px';
    }catch(e){ __swallow(e, 'decor:result-fit'); }
  }
  function dsFitAll(){ dsFit(baAfter, baWrap); dsFit(resultEl, resultEl); }
  if(baAfter) baAfter.addEventListener('load', dsFitAll);
  if(resultEl) resultEl.addEventListener('load', dsFitAll);
  window.addEventListener('resize', dsFitAll);
  /* النتيجة مخفيّة لحظة عرضها (المشهد ما زال مكانها حتى المسح التالي) — التمرير إليها يُنفَّذ حين تظهر فعلًا (nearest: من بقي
     عند المشهد لا يتحرّك عنده شيء)، وعرض صورة «قبل» في السحّاب (بالبكسل، كان يُقاس عند العرض فيصير صفرًا) يتبع مقاس حاويته. */
  function dsReveal(el){
    try{
      if(!el) return;
      const go = () => { try{ el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }catch(err){ __swallow(err, 'decor:scroll'); } };
      if(el.clientWidth){ go(); return; }
      if(typeof ResizeObserver !== 'function') return;
      const ro = new ResizeObserver(() => { if(!el.clientWidth) return; ro.disconnect(); go(); });
      ro.observe(el);
    }catch(e){ __swallow(e, 'decor:reveal'); }
  }
  if(baWrap && baBefore && typeof ResizeObserver === 'function'){
    try{ new ResizeObserver(() => { if(baWrap.clientWidth) baSize(); }).observe(baWrap); }catch(e){ __swallow(e, 'decor:ba-sync'); }
  }
  /* «قبل/بعد» في الواجهة العربيّة: طبقة «قبل» (inset:0 + width) يتجاهل فيها RTL الطرف الأيسر فتُثبَّت من اليمين، والخطّ والمقبض
     يُحسبان من اليسار — بالمسبار عند ٤٠٪: الطبقة ٧١٦..١٠٢٠ والخطّ عند ٥٦٤. تُثبَّت من اليسار صراحةً (right:auto). */
  if(baBeforeClip) baBeforeClip.style.right = 'auto';

  /* ---- v-decor-compare: «غرفتي بكل الأنماط» — حتى ٣ أنماط جنبًا إلى جنب ---- */
  const cmpChecksEl = $('#designCompareChecks');
  const cmpBtn = $('#designCompareBtn');
  const cmpStatusEl = $('#designCompareStatus');
  const cmpResultsEl = $('#designCompareResults');
  const cmpPicks = [];
  function cmpStatus(txt){
    if(!cmpStatusEl) return;
    cmpStatusEl.style.display = txt ? 'block' : 'none';
    cmpStatusEl.textContent = txt || '';
    /* السطر تحت زرّ «صمّمها» آخر النافذة: «الحد ٣ أنماط» و«ارفع صورة غرفتك أولًا» ظهرتا على حافّة الشاشة أو تحتها — يُمرَّر إلى
       المرئيّ (nearest: لا حركة إن كان ظاهرًا) وتحته مسافة (scroll-margin لتمرير الزرّ، وmargin لأقصى تمرير يدويّ). */
    if(txt){
      cmpStatusEl.style.marginBottom = '12px';
      cmpStatusEl.style.scrollMarginBottom = '12px';
      try{ if(typeof cmpStatusEl.scrollIntoView === 'function') cmpStatusEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }catch(e){ __swallow(e, 'decor:cmp-status-scroll'); }
    }
  }
  function styleTitle(v){
    const o = styleEl && Array.prototype.find.call(styleEl.options, function(x){ return x.value === v; });
    if(!o) return v;
    const den = isEn() && o.getAttribute('data-en');
    if(den) return String(den).trim();
    /* v649: القاموس الحيّ أوّلًا — البطاقة تُبنى قبل وصول ملفّ اللغة الكسول فتلتقط الإنجليزيّة وتتجمّد. */
    const k649 = o.getAttribute('data-i18n');
    if(k649 && typeof t === 'function'){ const v649 = t(k649); if(v649 && v649 !== k649) return String(v649).trim(); }
    /* v651: 39 نمطًا بلا مفتاح i18n كانت تعرض العربيّة في الـ12 لغة — القاموس الثنائيّ __BI يترجمها. */
    const den651 = o.getAttribute('data-en');
    if(!k649 && den651 && typeof window.__bT === 'function') return window.__bT((o.textContent || '').trim(), String(den651).trim());
    return (o.textContent || '').trim();
  }
  function buildCompareStyleRow(){
    if(!cmpChecksEl || !styleEl) return;
    cmpChecksEl.innerHTML = '';
    Array.prototype.forEach.call(styleEl.options, function(o){
      const v = o.value;
      const on = cmpPicks.indexOf(v) >= 0;
      const card = document.createElement('div');
      card.setAttribute('data-dcompare-card', v);
      card.style.cssText = 'position:relative; flex:0 0 96px; aspect-ratio:3/4; border-radius:12px; overflow:hidden; cursor:pointer; scroll-snap-align:start;' +
        ' background:linear-gradient(160deg,#23232a,#101014); display:flex; align-items:center; justify-content:center;' +
        (on ? ' border:2px solid #d4af37; box-shadow:0 0 12px rgba(212,175,55,.35);' : ' border:1px solid var(--border,#333);');
      // v-decor-swatch: لوحة ألوان النمط بدل شارة الإيموجي — شكل رسمي.
      const pal = (typeof window.__decorPal === 'function') ? window.__decorPal('designAiStyle', v) : '';
      if(pal) card.style.background = pal;
      const img = document.createElement('img');
      img.src = 'assets/design/styles/' + v + '.webp?v=3'; /* v-sharp: الصورة أُعيد توضيحها (Real-ESRGAN) — الوسم يكسر كاش العامل الخدمي والمتصفّح (يوم كامل بلا وسم) */
      img.alt = ''; img.loading = 'lazy';
      img.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; object-fit:cover;';
      img.onerror = function(){ img.remove(); };
      const label = document.createElement('div');
      label.textContent = styleTitle(v);
      /* v649: تسليم التسمية لنظام i18n كي تُترجَم عند تبديل اللغة بلا إعادة بناء الصفّ. */
      const lk649 = o.getAttribute('data-i18n'); if(lk649) label.setAttribute('data-i18n', lk649);
      label.style.cssText = 'position:absolute; left:0; right:0; bottom:0; padding:12px 3px 4px; font-size:10px; font-weight:700; text-align:center; z-index:1;' +
        ' color:' + (on ? '#d4af37' : '#eef0f6') + '; background:linear-gradient(transparent,rgba(0,0,0,.85));';
      if(on){
        const tick = document.createElement('div'); tick.textContent = '✓';
        tick.style.cssText = 'position:absolute; top:5px; inset-inline-start:6px; z-index:2; width:20px; height:20px; border-radius:50%; background:#d4af37; color:#141414; font-weight:800; font-size:12px; display:flex; align-items:center; justify-content:center;';
        card.appendChild(tick);
      }
      card.appendChild(img); card.appendChild(label);
      card.onclick = function(){
        const i = cmpPicks.indexOf(v);
        if(i >= 0) cmpPicks.splice(i, 1);
        else { if(cmpPicks.length >= 3){ cmpStatus(bT('الحد ٣ أنماط','Max 3 styles')); return; } cmpPicks.push(v); }
        cmpStatus('');
        buildCompareStyleRow();
      };
      cmpChecksEl.appendChild(card);
    });
  }
  buildCompareStyleRow();
  if(cmpBtn) cmpBtn.onclick = async () => {
    if(!selectedBase64){ cmpStatus(bT('ارفع صورة غرفتك أولًا','Upload your room photo first')); return; }
    if(cmpPicks.length < 2){ cmpStatus(bT('اختر نمطين أو ثلاثة','Pick 2-3 styles')); return; }
    const token = (typeof authGet === 'function') ? authGet('aiapp_auth_token') : null;
    if(!token){ cmpStatus(t('designAiNeedLogin')); return; }
    cmpBtn.disabled = true;
    cmpResultsEl.style.display = 'none';
    cmpResultsEl.innerHTML = '';
    const picks = cmpPicks.slice();
    try{
      for(let i = 0; i < picks.length; i++){
        const v = picks[i];
        cmpStatus((bT('نصمّم ','Designing ')) + styleTitle(v) + ' — ' + (i + 1) + '/' + picks.length + '…');
        const res = await fetch('/api/design-create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: selectedBase64, mimeType: selectedMime, style: v, token }),
        });
        const data = await __safeJson(res);
        if(!res.ok || data.error){
          if(data.error === 'daily_limit_reached'){ cmpStatus(t('designAiLimitReached')); break; }
          if(data.error === 'auth_required'){ cmpStatus(t('designAiNeedLogin')); break; }
          if(data.error === 'unavailable'){ cmpStatus(t('svcPaused')); break; } // v-credit-out: لا يُكمل بقيّة الأساليب على مزوّد متوقّف
          cmpStatus((bT('❌ تعثّر عند ','❌ Failed at ')) + styleTitle(v));
          continue;
        }
        const u = 'data:' + (data.mimeType || 'image/png') + ';base64,' + data.imageBase64;
        const cell = document.createElement('div');
        cell.style.cssText = 'flex:0 0 78%; max-width:340px; scroll-snap-align:start;';
        const im = document.createElement('img');
        im.src = u;
        im.style.cssText = 'width:100%; border-radius:12px; display:block; background:#000;';
        const cap = document.createElement('div');
        cap.textContent = styleTitle(v);
        cap.style.cssText = 'font-size:12px; font-weight:700; text-align:center; margin-top:4px;';
        const pick = document.createElement('button');
        pick.type = 'button'; pick.className = 'btn';
        pick.textContent = bT('👍 اعتمد هذا','👍 Pick this');
        pick.style.cssText = 'width:100%; margin-top:4px; font-size:11.5px; padding:5px 4px;';
        pick.onclick = function(){
          styleEl.value = v;
          styleEl.dispatchEvent(new Event('change', { bubbles: true }));
          showBeforeAfter('data:' + selectedMime + ';base64,' + selectedBase64, u);
          downloadEl.href = u; downloadEl.style.display = 'block';
          baWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
        cell.appendChild(im); cell.appendChild(cap); cell.appendChild(pick);
        cmpResultsEl.appendChild(cell);
        cmpResultsEl.style.display = 'flex';
        if(i === picks.length - 1) cmpStatus(bT('✓ تم — اسحب وقارن واختر','✓ Done — swipe and pick'));
      }
    } catch(e){
      cmpStatus(__studioErrMsg(e));
    } finally {
      cmpBtn.disabled = false;
    }
  };
})();

/* v-tools-i18n-full: ترجمات أنماط الصور في جميع اللغات */
const STU_XL = {
  'ستايل الأنمي والمانجا': {en:'Anime and Manga Style',fr:'Style Anime et Manga',hi:'एनिमे और मंगा शैली',bn:'অ্যানিমে এবং ম্যাঙ্গা স্টাইল',ne:'एनिमे र म्यांग्गा शैली',id:'Gaya Anime dan Manga',fil:'Anime at Manga Style',tr:'Anime ve Manga Tarzı',zh:'动漫和漫画风格',ru:'Стиль аниме и манги',es:'Estilo Anime y Manga',ml:'അനിമെ കൂടാതെ മംഗ സ്റ്റൈൽ'},
  'كرتون رقمي ناعم': {en:'Soft Digital Cartoon',fr:'Dessin Animé Numérique Doux',hi:'नरम डिजिटल कार्टून',bn:'নরম ডিজিটাল কার্টুন',ne:'नरम डिजिटल कार्टुन',id:'Kartun Digital Lembut',fil:'Malambot na Digital na Kartun',tr:'Yumuşak Dijital Karikatür',zh:'柔和数字卡通',ru:'Мягкий цифровой мультфильм',es:'Caricatura Digital Suave',ml:'മൃദു ഡിജിറ്റൽ കാർട്ടൂൺ'},
  'لوحة زيتية كلاسيكية': {en:'Classical Oil Painting',fr:'Peinture à l\'Huile Classique',hi:'शास्त्रीय तेल चित्रकला',bn:'ক্লাসিক্যাল অয়েল পেইন্টিং',ne:'शास्त्रीय तेल चित्रकला',id:'Lukisan Minyak Klasik',fil:'Klasikong Oil Painting',tr:'Klasik Yağlı Boya',zh:'古典油画',ru:'Классическая масляная живопись',es:'Pintura al Óleo Clásica',ml:'ക്ലാസിക്കൽ ഓയിൽ പെയിന്റിംഗ്'},
  'رسم يدوي بالرصاص': {en:'Pencil Hand Sketch',fr:'Croquis au Crayon',hi:'पेंसिल हाथ स्केच',bn:'পেন্সিল হাতের স্কেচ',ne:'पेंसिल हाथ स्केच',id:'Sketsa Tangan Pensil',fil:'Pencil Hand Sketch',tr:'Kurşun Kalem El Çizimi',zh:'铅笔手绘素描',ru:'Карандашный набросок',es:'Bosquejo de Lápiz Manual',ml:'പെൻസിൽ കൈ സ്കെച്ച്'},
  'بيكسل آرت ريترو': {en:'Retro Pixel Art',fr:'Pixel Art Rétro',hi:'रेट्रो पिक्सेल आर्ट',bn:'রেট্রো পিক্সেল আর্ট',ne:'रेट्रो पिक्सेल आर्ट',id:'Seni Pixel Retro',fil:'Retro Pixel Art',tr:'Retro Piksel Sanatı',zh:'复古像素艺术',ru:'Ретро пиксельная арт',es:'Arte Pixelado Retro',ml:'റെട്രോ പിക്സൽ ആർട്ട്'},
  'كوميكس بخطوط جريئة': {en:'Comics with Bold Lines',fr:'Bandes Dessinées Gras',hi:'साहसी लाइनों वाली कॉमिक्स',bn:'সাহসী লাইন সহ কমিক্স',ne:'साहसी लाइनहरु सहित कमिक्स',id:'Komik dengan Garis Tebal',fil:'Comics na may Bold Lines',tr:'Kalın Çizgili Çizgi Romanlar',zh:'粗线漫画',ru:'Комиксы с жирными линиями',es:'Cómics con Líneas Gruesas',ml:'ധാരസാധ്യ രേഖകളുള്ള കോമിക്സ്'},
  'بوب آرت ملوّن وحيوي': {en:'Colorful Vibrant Pop Art',fr:'Pop Art Coloré et Vibrant',hi:'रंगीन और जीवंत पॉप आर्ट',bn:'রঙিন এবং প্রাণবন্ত পপ আর্ট',ne:'रङ्गीन र जीवन्त पप आर्ट',id:'Pop Art Berwarna Vibran',fil:'Makulay at Vibrant na Pop Art',tr:'Renkli ve Canlı Pop Sanatı',zh:'彩色充满活力的波普艺术',ru:'Яркий и живой поп-арт',es:'Pop Art Colorido y Vibrante',ml:'വർണ്ണിതമായ കൂടാതെ ജീവന്തമായ പോപ്പ് ആർട്ട്'},
  'أسلوب إماراتي تراثي فاخر': {en:'Luxurious Emirati Heritage Style',fr:'Style Patrimonial Émirati Luxueux',hi:'विलासवान एमिराती विरासत शैली',bn:'বিলাসবহুল এমিরাতি ঐতিহ্য শৈলী',ne:'विलासी इमिराती विरासत शैली',id:'Gaya Warisan Emirat Mewah',fil:'Luho Emirati Heritage Style',tr:'Lüks Emiratli Miras Tarzı',zh:'豪华阿联酋遗产风格',ru:'Люксовый стиль Эмиратского наследия',es:'Estilo Patrimonial Emiratí de Lujo',ml:'വിലാസ്യമായ എമിരാതി പാരമ്പര്യ ശൈലി'},
  'كاريكاتير مرح': {en:'Cheerful Caricature',fr:'Caricature Joyeuse',hi:'हंसमुख कारिकेचर',bn:'হাসিখুশি ক্যারিকেচার',ne:'हर्षित क्यारिकेचर',id:'Karikatur Ceria',fil:'Masayang Caricature',tr:'Mutlu Karikatür',zh:'欢快漫画',ru:'Веселая карикатура',es:'Caricatura Alegre',ml:'സന്തോഷകരമായ കാരിക്കേച്ചർ'},
  'إضاءة سينمائية درامية': {en:'Dramatic Cinematic Lighting',fr:'Éclairage Cinématographique Dramatique',hi:'नाटकीय सिनेमाटिक प्रकाश',bn:'নাটকীয় সিনেমাটিক লাইটিং',ne:'नाटकीय सिनेमेटिक प्रकाश',id:'Pencahayaan Sinematik Dramatis',fil:'Dramatikong Cinematic Lighting',tr:'Dramatik Sinematik Aydınlatma',zh:'戏剧性电影照明',ru:'Драматическое кинематографическое освещение',es:'Iluminación Cinematográfica Dramática',ml:'നാടകീയമായ സിനിമാറ്റിക് പ്രകാശം'},
  'شخصيات ثلاثية الأبعاد لطيفة': {en:'Cute 3D Characters',fr:'Personnages 3D Adorables',hi:'प्यारे 3D पात्र',bn:'মসৃণ 3D চরিত্র',ne:'प्यारा 3D क्यारेक्टर',id:'Karakter 3D yang Lucu',fil:'Cute 3D Characters',tr:'Sevimli 3D Karakterler',zh:'可爱的3D角色',ru:'Милые 3D персонажи',es:'Personajes 3D Lindos',ml:'സുന്ദരമായ 3D പാത്രങ്ങൾ'},
  'فيكتور مسطح أنيق': {en:'Elegant Flat Vector',fr:'Vecteur Plat Élégant',hi:'सुरुचिपूर्ण फ्लैट वेक्टर',bn:'মার্জিত সমতল ভেক্টর',ne:'कुलीन फ्लैट भेक्टर',id:'Vektor Datar Elegan',fil:'Elegant Flat Vector',tr:'Zarif Düz Vektör',zh:'优雅的扁平矢量',ru:'Элегантный плоский вектор',es:'Vector Plano Elegante',ml:'മാന്യമായ ഫ്ലാറ്റ് വെക്ടർ'},
  'عالم خيالي بتفاصيل ملحمية': {en:'Epic Fantasy World',fr:'Monde Fantastique Épique',hi:'महाकाव्य कल्पना दुनिया',bn:'মহাকাব্য কল্পনা জগত',ne:'महाकाव्य कल्पना संसार',id:'Dunia Fantasi Epik',fil:'Epic Fantasy World',tr:'Destansı Fantezi Dünyası',zh:'史诗幻想世界',ru:'Эпический мир фантазии',es:'Mundo Fantástico Épico',ml:'ഉജ്ജ്വല കിതാബ് സ്ഥാനം'},
  'طابع وسترن قديم': {en:'Classic Old Western',fr:'Western Classique Ancien',hi:'पुरानी पश्चिमी शैली',bn:'ক্লাসিক পুরানো ওয়েস্টার্ন',ne:'पुरानो पश्चिमी शैली',id:'Western Klasik Tua',fil:'Classic Old Western',tr:'Klasik Eski Western',zh:'经典老西部',ru:'Классический старый вестерн',es:'Western Clásico Antiguo',ml:'ക്ലാസ്സിക് പഴയ വെസ്റ്റേൺ'},
  'أجواء مستقبلية بإضاءة نيون': {en:'Neon Futuristic Vibes',fr:'Ambiance Futuriste Néon',hi:'नीयन भविष्यवादी वातावरण',bn:'নিয়ন ভবিষ্যত পরিবেশ',ne:'नियोन भविष्य वातावरण',id:'Vibes Futuristik Neon',fil:'Neon Futuristic Vibes',tr:'Neon Futuristik Atmosfer',zh:'霓虹未来氛围',ru:'Неоновые футуристические вибрации',es:'Vibraciones Futuristas de Neón',ml:'നിയോൺ ഭാവിഷ്യത് വൈബ്സ്'},
  'فن تجريدي معبّر': {en:'Expressive Abstract Art',fr:'Art Abstrait Expressif',hi:'व्यक्तिपूर्ण अमूर्त कला',bn:'প্রকাশমূলক বিমূর্ত শিল্প',ne:'अभिव्यक्ति अमूर्त कला',id:'Seni Abstrak Ekspresif',fil:'Expressive Abstract Art',tr:'İfadeci Soyut Sanat',zh:'富有表现力的抽象艺术',ru:'Выразительное абстрактное искусство',es:'Arte Abstracto Expresivo',ml:'പ്രകാശിത അമൂർത്ത കലാ'},
  'لوحة مائية بألوان زاهية': {en:'Bright Watercolor Painting',fr:'Peinture Aquarelle Brillante',hi:'चमकीले वाटरकलर पेंटिंग',bn:'উজ্জ্বল জলরঙ রঙ্গ',ne:'उज्ज्वल वाटरकलर पेंटिंग',id:'Lukisan Akuarel Cerah',fil:'Bright Watercolor Painting',tr:'Parlak Suluboya Resmi',zh:'鲜艳水彩画',ru:'Яркая акварельная живопись',es:'Pintura Acuarela Brillante',ml:'തെളിഞ്ഞ വാട്ടർ കളർ പെയിന്റിംഗ്'},
  'منمنمات إسلامية مذهّبة': {en:'Gilded Islamic Miniatures',fr:'Miniatures Islamiques Dorées',hi:'सोने का इस्लामिक लघुचित्र',bn:'সোনালি ইসলামিক মিনিয়েচার',ne:'सुनको इस्लामिक मिनिएचर',id:'Miniatur Islam Berlapis Emas',fil:'Gilded Islamic Miniatures',tr:'Altın Kaplı İslami Minyatürler',zh:'镀金伊斯兰微型画',ru:'Позолоченные исламские миниатюры',es:'Miniaturas Islámicas Doradas',ml:'സ്വർണ്ണപ്പതിത ഇസ്ലാമിക് ചെറുകലാ'},
  'بوستر شخصية لعبة': {en:'Game Character Poster',fr:'Affiche Personnage de Jeu',hi:'गेम चरित्र पोस्टर',bn:'গেম চরিত্র পোস্টার',ne:'गेम क्यारेक्टर पोस्टर',id:'Poster Karakter Game',fil:'Game Character Poster',tr:'Oyun Karakteri Posteri',zh:'游戏角色海报',ru:'Постер персонажа игры',es:'Póster del Personaje del Juego',ml:'ഗെയിം കഥാപാത്ര പോസ്റ്റർ'},
  'كاريكاتير صحفي قديم': {en:'Vintage Newspaper Caricature',fr:'Caricature de Journal Vintage',hi:'विंटेज अखबार कारिकेचर',bn:'ভিন্টেজ সংবাদপত্র ক্যারিকেচার',ne:'भिन्टेज पत्र क्यारिकेचर',id:'Karikatur Koran Vintage',fil:'Vintage Newspaper Caricature',tr:'Vintage Gazete Karikatürü',zh:'复古报纸漫画',ru:'Винтажная газетная карикатура',es:'Caricatura de Periódico Vintage',ml:'വിന്റേജ് സമാചാരപ്പത്ര കാരിക്കേച്ചർ'},
  'أجواء رعب هالوين': {en:'Halloween Horror Vibes',fr:'Ambiance Horreur Halloween',hi:'डरावना हैलोवीन वातावरण',bn:'হ্যালোইন ভয় পরিবেশ',ne:'हेलोइन भय वातावरण',id:'Vibes Horor Halloween',fil:'Halloween Horror Vibes',tr:'Cadılar Bayramı Korku Atmosferi',zh:'万圣节恐怖氛围',ru:'Хэллоуинские ужасные вибрации',es:'Vibraciones de Terror de Halloween',ml:'ഹാലോവീൻ ഭയാനകമായ വൈബ്സ്'},
  'أنمي حركة ياباني': {en:'Japanese Action Anime',fr:'Anime d\'Action Japonais',hi:'जापानी एक्शन एनिमे',bn:'জাপানি অ্যাকশন এনিমে',ne:'जापानी कार्य एनिमे',id:'Anime Aksi Jepang',fil:'Japanese Action Anime',tr:'Japon Aksiyon Animesi',zh:'日本动作动画',ru:'Японское боевое аниме',es:'Anime de Acción Japonés',ml:'ജാപ്പനീസ് നടപടി എനിമെ'},
  'لوحة ملكية كلاسيكية': {en:'Classical Royal Painting',fr:'Peinture Royale Classique',hi:'शास्त्रीय शाही चित्र',bn:'ক্লাসিক্যাল রাজকীয় চিত্র',ne:'शास्त्रीय शाही पेंटिंग',id:'Lukisan Kerajaan Klasik',fil:'Classical Royal Painting',tr:'Klasik Kraliyet Resmi',zh:'古典皇家绘画',ru:'Классическая королевская живопись',es:'Pintura Real Clásica',ml:'ക്ലാസ്സിക്കൽ രാജകീയ പെയിന്റിംഗ്'},
  'زخرفة بالخط العربي': {en:'Arabic Calligraphy Art',fr:'Art de la Calligraphie Arabe',hi:'अरबी सुलेख कला',bn:'আরবি ক্যালিগ্রাফি শিল্প',ne:'अरबी क्यालिग्राफी कला',id:'Seni Kaligrafi Arab',fil:'Arabic Calligraphy Art',tr:'Arap Hat Sanatı',zh:'阿拉伯书法艺术',ru:'Арабское каллиграфическое искусство',es:'Arte de Caligrafía Árabe',ml:'അറബിക് കാലിഗ്രാഫി ആർട്ട്'},
  'إزالة الخلفية بخلفية جاهزة': {en:'Background Removal & Replace',fr:'Suppression et Remplacement du Fond',hi:'पृष्ठभूमि हटाएं और बदलें',bn:'পটভূমি অপসারণ এবং প্রতিস্থাপন',ne:'पृष्ठभूमि हटाएं र बदलें',id:'Penghapusan dan Penggantian Latar',fil:'Background Removal & Replace',tr:'Arka Plan Kaldırma ve Değiştirme',zh:'背景删除和替换',ru:'Удаление и замена фона',es:'Eliminación y Reemplazo de Fondo',ml:'പരിസരം നീക്കം കൂടാതെ പകരം വയ്ക്കുക'},
  'صورة احترافية للعمل والسيرة': {en:'Professional LinkedIn Portrait',fr:'Portrait LinkedIn Professionnel',hi:'पेशेवर LinkedIn पोर्ट्रेट',bn:'পেশাদার LinkedIn পোর্ট্রেট',ne:'पेशेदार LinkedIn पोर्ट्रेट',id:'Potret LinkedIn Profesional',fil:'Professional LinkedIn Portrait',tr:'Profesyonel LinkedIn Portresi',zh:'专业领英肖像',ru:'Профессиональный портрет LinkedIn',es:'Retrato Profesional de LinkedIn',ml:'പ്രൊഫെഷനൽ LinkedIn പോര്ട്രെയ്റ്റ്'},
  'تحسينات خفيفة طبيعية': {en:'Subtle Natural Enhancements',fr:'Améliorations Naturelles Subtiles',hi:'सूक्ष्म प्राकृतिक सुधार',bn:'সূক্ষ্ম প্রাকৃতিক উন্নতি',ne:'सूक्ष्म प्राकृतिक सुधार',id:'Peningkatan Alami Halus',fil:'Subtle Natural Enhancements',tr:'İnce Doğal İyileştirmeler',zh:'微妙自然增强',ru:'Тонкие натуральные улучшения',es:'Mejoras Naturales Sutiles',ml:'സൂക്ഷ്മ പ്രകൃതിക വിഭാഗങ്ങൾ'},
  'إطار احتفالي للعيد': {en:'Festive Holiday Frame',fr:'Cadre de Vacances Festif',hi:'मेहमान छुट्टी फ्रेम',bn:'উৎসবমুখর ছুটির দিনের ফ্রেম',ne:'चहलपहल छुट्टी फ्रेम',id:'Bingkai Liburan Meriah',fil:'Festive Holiday Frame',tr:'Şenlik Tatil Çerçevesi',zh:'节日庆祝框架',ru:'Праздничная праздничная рамка',es:'Marco de Vacaciones Festivo',ml:'ഉത്സവ ശ്രമങ്ങ ഫ്രെയിം'},
  'إطار اليوم الوطني الإماراتي': {en:'UAE National Day Frame',fr:'Cadre Fête Nationale Émirats',hi:'यूएई राष्ट्रीय दिवस फ्रेम',bn:'সংযুক্ত আরব আমিরাত জাতীয় দিবস ফ্রেম',ne:'UAE राष्ट्रीय दिवस फ्रेम',id:'Bingkai Hari Nasional UEA',fil:'UAE National Day Frame',tr:'BAE Ulusal Gün Çerçevesi',zh:'阿联酋国庆框架',ru:'Рамка Национального дня ОАЭ',es:'Marco del Día Nacional de EAU',ml:'യുഎഇ നാഷണൽ ഡേ ഫ്രെയിം'},
  'أجواء رمضانية روحانية': {en:'Spiritual Ramadan Vibes',fr:'Ambiance Ramadan Spirituelle',hi:'आध्यात्मिक रमजान वातावरण',bn:'আধ্যাত্মিক রমজান পরিবেশ',ne:'आध्यात्मिक रमजान वातावरण',id:'Vibes Ramadan Spiritual',fil:'Spiritual Ramadan Vibes',tr:'Manevi Ramazan Atmosferi',zh:'精神斋月氛围',ru:'Духовные вибрации Рамадана',es:'Vibraciones Espirituales de Ramadán',ml:'ആത്മീയമായ റമദാൻ വൈബ്സ്'},
  'شكلك أصغر أو أكبر عمرًا': {en:'Age Shift Younger or Older',fr:'Décalage d\'âge Plus Jeune ou Plus Âgé',hi:'उम्र बदलाव छोटा या बड़ा',bn:'বয়স পরিবর্তন ছোট বা বড়',ne:'उमेर परिवर्तन सानो वा ठुलो',id:'Perubahan Usia Lebih Muda atau Tua',fil:'Age Shift Younger or Older',tr:'Yaş Kayması Daha Genç veya Yaşlı',zh:'年龄转变年轻或年长',ru:'Сдвиг возраста моложе или старше',es:'Cambio de Edad Más Joven u Older',ml:'പ്രായം മാറ്റം പ്രാർത്ഥനയോ വയസ്സാധികയോ'},
  'بوستر بطل رياضي': {en:'Sports Hero Poster',fr:'Affiche Héros du Sport',hi:'खेल हीरो पोस्टर',bn:'ক্রীড়া হিরো পোস্টার',ne:'खेल नायक पोस्टर',id:'Poster Pahlawan Olahraga',fil:'Sports Hero Poster',tr:'Spor Kahramanı Posteri',zh:'运动英雄海报',ru:'Постер спортивного героя',es:'Póster de Héroe Deportivo',ml:'സ്പോർട്സ് നായകൻ പോസ്റ്റർ'},
  'تسريحة ولون شعر جديد': {en:'New Hairstyle and Color',fr:'Nouvelle Coiffure et Couleur',hi:'नई हेयर स्टाइल और रंग',bn:'নতুন চুল স্টাইল এবং রঙ',ne:'नयाँ केश शैली र रंग',id:'Gaya Rambut dan Warna Baru',fil:'New Hairstyle and Color',tr:'Yeni Saç Modası ve Rengi',zh:'新发型和颜色',ru:'Новая прическа и цвет',es:'Nuevo Peinado y Color',ml:'പുതിയ ഹെയർ സ്റ്റൈൽ കൂടാതെ നിറം'},
  'إطلالة زفاف أنيقة': {en:'Elegant Wedding Look',fr:'Apparence Élégante de Mariage',hi:'सुरुचिपूर्ण विवाह देखो',bn:'মার্জিত বিবাহ চেহারা',ne:'मार्जित विवाह रूप',id:'Tampilan Pernikahan Elegan',fil:'Elegant Wedding Look',tr:'Zarif Düğün Görünümü',zh:'优雅的婚礼外观',ru:'Элегантный свадебный вид',es:'Apariencia Elegante de Boda',ml:'മാര്ജിത വിവാഹ ലുക്ക്'},
  'ثوب وقبعة التخرج': {en:'Graduation Gown and Cap',fr:'Robe et Chapeau de Graduation',hi:'स्नातक गाउन और टोपी',bn:'স্নাতক গাউন এবং টুপি',ne:'स्नातक गाउन र टोपी',id:'Gaun dan Topi Kelulusan',fil:'Graduation Gown and Cap',tr:'Mezuniyet Kıyafeti ve Şapkası',zh:'毕业袍和帽子',ru:'Мантия и головной убор выпускника',es:'Túnica y Sombrero de Graduación',ml:'സ്ഥാപനഭരണ വസ്ത്രം കൂടാതെ തൊപ്പി'},
  'بوستر إعلاني باسمك': {en:'Personalized Ad Poster',fr:'Affiche Publicitaire Personnalisée',hi:'व्यक्तिगत विज्ञापन पोस्टर',bn:'ব্যক্তিগত বিজ্ঞাপন পোস্টার',ne:'व्यक्तिगत विज्ञापन पोस्टर',id:'Poster Iklan yang Dipersonalisasi',fil:'Personalized Ad Poster',tr:'Kişiselleştirilmiş Reklam Posteri',zh:'个性化广告海报',ru:'Персонализированный рекламный постер',es:'Póster Publicitario Personalizado',ml:'വ്യക്തിഗതമാക്കിയ വിജ്ഞാപന പോസ്റ്റർ'},
  'صورتك في زمن آخر': {en:'Your Photo in Another Era',fr:'Votre Photo dans une Autre Époque',hi:'दूसरे युग में आपकी तस्वीर',bn:'অন্য যুগে আপনার ছবি',ne:'अन्य युग मा आपको फोटो',id:'Foto Anda di Era Lain',fil:'Your Photo in Another Era',tr:'Fotoğrafınız Başka Bir Çağda',zh:'您在另一个时代的照片',ru:'Ваше фото в другой эпохе',es:'Tu Foto en Otra Era',ml:'അന്ത് കാലത്ത് നിങ്ങളുടെ ഫോട്ടോ'},
  'ستايل موحّد للعائلة': {en:'Unified Family Style',fr:'Style Familial Unifié',hi:'एकीकृत पारिवारिक शैली',bn:'একীভূত পারিবারিক শৈলী',ne:'एकीकृत पारिवारिक शैली',id:'Gaya Keluarga Terpadu',fil:'Unified Family Style',tr:'Birleşik Aile Tarzı',zh:'统一的家庭风格',ru:'Единый семейный стиль',es:'Estilo Familiar Unificado',ml:'ഏകീകൃത കുടുംബ ശൈലി'},
  'دمج صورتين في مشهد': {en:'Merge Two Photos in One Scene',fr:'Fusionner Deux Photos dans une Scène',hi:'दो तस्वीरों को एक दृश्य में मिलाएं',bn:'একটি দৃশ্যে দুটি ছবি মার্জ করুন',ne:'दुई फोटो एक दृश्य मा मिलाउनुहोस्',id:'Menggabungkan Dua Foto dalam Satu Adegan',fil:'Merge Two Photos in One Scene',tr:'İki Fotoğrafı Bir Sahnede Birleştir',zh:'在一个场景中合并两张照片',ru:'Объединить две фотографии в одну сцену',es:'Fusionar Dos Fotos en Una Escena',ml:'ഒരു സീനിൽ രണ്ട് ഫോട്ടോ വിലയിരുത്തുക'},
  'أفاتار متحرك (٦ إطارات)': {en:'Animated Avatar 6 Frames',fr:'Avatar Animé 6 Images',hi:'एनिमेटेड अवतार 6 फ्रेम',bn:'অ্যানিমেটেড অবতার 6 ফ্রেম',ne:'एनिमेटेड अवतार 6 फ्रेमहरु',id:'Avatar Animasi 6 Frame',fil:'Animated Avatar 6 Frames',tr:'Animasyon Avatarı 6 Kare',zh:'动画头像6帧',ru:'Анимированный аватар 6 кадров',es:'Avatar Animado 6 Fotogramas',ml:'അനിമേറ്റഡ് അവതാര 6 ഫ്രെയിമുകൾ'},
  'صورة رسمية للجواز': {en:'Formal Passport Photo',fr:'Photo Officielle de Passeport',hi:'औपचारिक पासपोर्ट फोटो',bn:'আনুষ্ঠানিক পাসপোর্ট ফটো',ne:'आधिकारिक पासपोर्ट फोटो',id:'Foto Paspor Resmi',fil:'Formal Passport Photo',tr:'Resmi Pasaport Fotoğrafı',zh:'正式护照照片',ru:'Официальное паспортное фото',es:'Foto de Pasaporte Oficial',ml:'ഔപചാരിക പാസ്പോർട്ട് ഫോട്ടോ'},
  'ترميم الصور القديمة': {en:'Restore Old Photos',fr:'Restaurer les Vieilles Photos',hi:'पुरानी तस्वीरों को पुनर्स्थापित करें',bn:'পুরানো ফটো পুনরুদ্ধার করুন',ne:'पुरानो तस्वीर पुनः स्थापन गर्नुहोस्',id:'Pulihkan Foto Lama',fil:'Restore Old Photos',tr:'Eski Fotoğrafları Geri Yükle',zh:'恢复旧照片',ru:'Восстановить старые фотографии',es:'Restaurar Fotos Antiguas',ml:'പഴയ ഫോട്ടോകൾ പുനരുദ്ധരിക്കുക'},
  'تلوين الصور القديمة': {en:'Colorize Old Photos',fr:'Colorier les Vieilles Photos',hi:'पुरानी तस्वीरों को रंगित करें',bn:'পুরানো ফটো রঙিন করুন',ne:'पुरानो तस्वीर रङ्गित गर्नुहोस्',id:'Warnai Foto Lama',fil:'Colorize Old Photos',tr:'Eski Fotoğrafları Rengilendir',zh:'给旧照片着色',ru:'Раскрасить старые фотографии',es:'Colorear Fotos Antiguas',ml:'പഴയ ഫോട്ടോകൾ നിറം ചെയ്യുക'},
  'رفع الدقة والوضوح': {en:'Upscale Resolution Quality',fr:'Upscaler la Résolution',hi:'रेजोल्यूशन गुणवत्ता अपस्केल करें',bn:'রেজোলিউশন আপস্কেল করুন',ne:'संकल्प अप्स्केल गरनुहोस्',id:'Tingkatkan Kualitas Resolusi',fil:'Upscale Resolution Quality',tr:'Çözünürlüğü Yükselt',zh:'升级分辨率质量',ru:'Повысить качество разрешения',es:'Aumentar Calidad de Resolución',ml:'വിഭാഗം നിലവാരം ഉയർത്തുക'},
  'إزالة عناصر من الصورة': {en:'Remove Objects from Photo',fr:'Supprimer les Objets de la Photo',hi:'फोटो से ऑब्जेक्ट हटाएं',bn:'ফটো থেকে অবজেক্ট সরান',ne:'फोटोबाट वस्तु हटाउनुहोस्',id:'Hapus Objek dari Foto',fil:'Remove Objects from Photo',tr:'Fotoğraftan Nesneleri Kaldır',zh:'从照片中删除对象',ru:'Удалить объекты с фото',es:'Eliminar Objetos de la Foto',ml:'ഫോട്ടോയിൽ നിന്ന് വസ്തുക്കൾ നീക്കം ചെയ്യുക'},
  'تبديل الملابس في الصورة': {en:'Change Outfit in Photo',fr:'Changer de Vêtements dans la Photo',hi:'फोटो में पोशाक बदलें',bn:'ফটোতে পোশাক পরিবর্তন করুন',ne:'फोटो मा पोशाक परिवर्तन गर्नुहोस्',id:'Ganti Pakaian di Foto',fil:'Change Outfit in Photo',tr:'Fotoğrafta Kıyafeti Değiştir',zh:'更改照片中的服装',ru:'Изменить наряд на фото',es:'Cambiar Atuendo en la Foto',ml:'ഫോട്ടോയിൽ വസ്ത്രം പരിവർത്തനം ചെയ്യുക'},
  'لقطة منتج احترافية': {en:'Professional Product Shot',fr:'Photo de Produit Professionnelle',hi:'पेशेवर उत्पाद शॉट',bn:'পেশাদার পণ্য শট',ne:'पेशेवर उत्पाद शट',id:'Pemotretan Produk Profesional',fil:'Professional Product Shot',tr:'Profesyonel Ürün Fotoğrafı',zh:'专业产品拍摄',ru:'Профессиональная съемка продукта',es:'Foto de Producto Profesional',ml:'പ്രൊഫെഷനൽ ഉൽപ്പാദ്യ ഷോട്ട്'},
  'أجواء الحج والعمرة': {en:'Hajj and Umrah Vibes',fr:'Ambiance Hadj et Omra',hi:'हज और उमराह वातावरण',bn:'হজ এবং উমরা পরিবেশ',ne:'हज र उमरा वातावरण',id:'Vibes Hajj dan Umrah',fil:'Hajj and Umrah Vibes',tr:'Hac ve Umre Atmosferi',zh:'朝觐和副朝氛围',ru:'Атмосфера Хаджа и Умры',es:'Vibraciones de Hajj y Umrah',ml:'ഹജ് കൂടാതെ ഉമ്റ വൈബ്സ്'},
  'احتفال عيد ميلاد': {en:'Birthday Celebration',fr:'Célébration d\'Anniversaire',hi:'जन्मदिन का जश्न',bn:'জন্মদিনের উদযাপন',ne:'जन्मदिनको उदयापन',id:'Perayaan Ulang Tahun',fil:'Birthday Celebration',tr:'Doğum Günü Kutlaması',zh:'生日庆祝',ru:'Празднование дня рождения',es:'Celebración de Cumpleaños',ml:'ജന്മദിനം ആഘോഷം'},
  'تذكار مولود جديد': {en:'Newborn Keepsake',fr:'Souvenir de Nouveau-Né',hi:'नवजात स्मृति',bn:'নবজাত স্মৃতিচিহ্ন',ne:'नवजात स्मरक',id:'Kenang-kenangan Bayi Baru',fil:'Newborn Keepsake',tr:'Yeni Doğan Hatırası',zh:'新生儿纪念品',ru:'Памятка новорожденного',es:'Recuerdo de Recién Nacido',ml:'നവജാത കിതാബ്'},
  'شخصية صلصال لطيفة': {en:'Cute Clay Character',fr:'Personnage d\'Argile Mignon',hi:'प्यारा मिट्टी चरित्र',bn:'সুন্দর মাটির চরিত্র',ne:'प्यारा माटो क्यारेक्टर',id:'Karakter Tanah Liat Lucu',fil:'Cute Clay Character',tr:'Sevimli Kil Karakteri',zh:'可爱粘土角色',ru:'Милый персонаж из глины',es:'Personaje de Arcilla Bonito',ml:'സുന്ദരമായ കളിമണ്ണ് പാത്രം'},
  'تصميم هندسي حديث': {en:'Modern Geometric Design',fr:'Conception Géométrique Moderne',hi:'आधुनिक ज्यामितीय डिजाइन',bn:'আধুনিক জ্যামিতিক ডিজাইন',ne:'आधुनिक ज्यामितीय डिजाइन',id:'Desain Geometris Modern',fil:'Modern Geometric Design',tr:'Modern Geometrik Tasarım',zh:'现代几何设计',ru:'Современный геометрический дизайн',es:'Diseño Geométrico Moderno',ml:'ആധുനിക ജ്യാമിതീയ ഡിസൈൻ'},
  'جرافيتي شارع جريء': {en:'Bold Street Graffiti',fr:'Graffiti de Rue Audacieux',hi:'साहसी सड़क ग्राफिटी',bn:'সাহসী রাস্তা গ্রাফিটি',ne:'साहसी सड़क ग्राफिटी',id:'Graffiti Jalan Berani',fil:'Bold Street Graffiti',tr:'Cesur Sokak Grafitisi',zh:'大胆街头涂鸦',ru:'Смелое уличное граффити',es:'Graffiti Callejero Audaz',ml:'ധാരസാധ്യ തെരുവ് ഗ്രാഫിറ്റി'},
  'فسيفساء فنية': {en:'Artistic Mosaic',fr:'Mosaïque Artistique',hi:'कलात्मक मोज़ेक',bn:'শিল্পকলা মোজাইক',ne:'कलात्मक मोजैक',id:'Mosaik Artistik',fil:'Artistic Mosaic',tr:'Sanatsal Mozaik',zh:'艺术马赛克',ru:'Художественная мозаика',es:'Mosaico Artístico',ml:'കലാത്മക മോസൈക്ക്'},
  'زجاج معشّق ملوّن': {en:'Colored Stained Glass',fr:'Vitrail Coloré',hi:'रंगीन सना हुआ ग्लास',bn:'রঙিন দাগযুক্ত গ্লাস',ne:'रङ्गीन दाग गरिएको गिलास',id:'Kaca Patri Berwarna',fil:'Colored Stained Glass',tr:'Renkli Vitray Cam',zh:'彩色彩玻璃',ru:'Разноцветное витражное стекло',es:'Vidrio Teñido de Color',ml:'വർണ്ണിത ദാഗ് ഗ്ലാസ്'},
  'فن الورق المقصوص': {en:'Paper Cut Art',fr:'Art du Découpage de Papier',hi:'कागज कला कला',bn:'কাগজ কাটা শিল্প',ne:'कागज काट कला',id:'Seni Potong Kertas',fil:'Paper Cut Art',tr:'Kağıt Kesme Sanatı',zh:'纸艺术',ru:'Искусство вырезания из бумаги',es:'Arte de Corte de Papel',ml:'പേപ്പർ കട് ആർട്ട്'},
  'شخصية كروشيه محبوكة': {en:'Crocheted Character',fr:'Personnage au Crochet',hi:'क्रोचेटेड चरित्र',bn:'ক্রোশেটেড চরিত্র',ne:'क्रोचेटेड क्यारेक्टर',id:'Karakter Rajutan Kait',fil:'Crocheted Character',tr:'Tırtıklı Karakter',zh:'钩针编织角色',ru:'Вязаный крючком персонаж',es:'Personaje de Ganchillo',ml:'ഹുക്കിംഗ് ചെയ്ത പാത്രം'},
  'مجسم منفوخ لامع': {en:'Shiny Inflatable Figure',fr:'Figure Gonflable Brillante',hi:'चमकदार फुलाए जाने योग्य आकृति',bn:'চকচকে স্ফীত চিত্র',ne:'चमकदार फुलाउन योग्य चित्र',id:'Figura Balon Berkilau',fil:'Shiny Inflatable Figure',tr:'Parlak Şişirilebilir Figür',zh:'闪亮充气人物',ru:'Блестящая надувная фигура',es:'Figura Inflable Brillante',ml:'തിളങ്ങുന്ന നിരക്കയോഗ്യ ഫിഗർ'},
  'فن ياباني كلاسيكي': {en:'Classical Japanese Art',fr:'Art Japonais Classique',hi:'शास्त्रीय जापानी कला',bn:'ক্লাসিক্যাল জাপানি শিল্প',ne:'शास्त्रीय जापानी कला',id:'Seni Jepang Klasik',fil:'Classical Japanese Art',tr:'Klasik Japon Sanatı',zh:'古典日本艺术',ru:'Классическое японское искусство',es:'Arte Japonés Clásico',ml:'ക്ലാസ്സിക്കൽ ജാപ്പനീസ് കലാ'},
  'رسم رملي إماراتي': {en:'Emirati Sand Art',fr:'Art du Sable Émirati',hi:'एमिराती रेत कला',bn:'এমিরাতি বালি শিল্প',ne:'इमिराती बालु कला',id:'Seni Pasir Emirat',fil:'Emirati Sand Art',tr:'Emiratli Kum Sanatı',zh:'阿联酋沙画艺术',ru:'Эмиратское искусство из песка',es:'Arte de Arena Emiratí',ml:'എമിരാതി മണ്ണ് കലാ'},
  'لوحة نيون مضيئة': {en:'Glowing Neon Sign',fr:'Enseigne Néon Brillante',hi:'चमकता नीयन संकेत',bn:'উজ্জ্বল নিয়ন চিহ্ন',ne:'चमकदार नियोन संकेत',id:'Tanda Neon Bersinar',fil:'Glowing Neon Sign',tr:'Parlayan Neon İşareti',zh:'发光霓虹灯牌',ru:'Светящийся неоновый знак',es:'Letrero de Neón Brillante',ml:'തിളങ്ങുന്ന നിയോൺ ചിഹ്നം'},
  'تعريض مزدوج فني': {en:'Artistic Double Exposure',fr:'Double Exposition Artistique',hi:'कलात्मक दोहरी जोखिम',bn:'শিল্পকলা দ্বৈত এক্সপোজার',ne:'कलात्मक दोहरो जोखिम',id:'Eksposur Ganda Artistik',fil:'Artistic Double Exposure',tr:'Sanatsal Çift Pozlama',zh:'艺术双曝光',ru:'Художественная двойная экспозиция',es:'Exposición Doble Artística',ml:'കലാത്മക രണ്ടിരട്ടി എക്സ്പോഷർ'},
  'مجسم أكشن في علبة': {en:'Action Figure in Box',fr:'Figurine d\'Action dans une Boîte',hi:'बॉक्स में एक्शन फिगर',bn:'বাক্সে অ্যাকশন ফিগার',ne:'बक्स मा एक्शन फिगर',id:'Aksi Figur dalam Kotak',fil:'Action Figure in Box',tr:'Kutuda Aksiyon Figürü',zh:'盒子里的动作人物',ru:'Фигура действия в коробке',es:'Figura de Acción en Caja',ml:'ബോക്സിൽ സാഹചര്യ ഫിഗർ'},
  'ستايل جيبلي ساحر': {en:'Magical Ghibli Style',fr:'Style Ghibli Magique',hi:'जादुई गिबली शैली',bn:'জাদুকর গিবলি স্টাইল',ne:'जादुई गिबली शैली',id:'Gaya Ghibli Magis',fil:'Magical Ghibli Style',tr:'Sihirli Ghibli Tarzı',zh:'魔幻吉卜力风格',ru:'Волшебный стиль Гибли',es:'Estilo Ghibli Mágico',ml:'മാജിക് ഗിബലി സ്റ്റൈൽ'},
  'شخصية ليغو': {en:'LEGO Character',fr:'Personnage LEGO',hi:'लेगो चरित्र',bn:'লেগো চরিত্র',ne:'लेगो क्यारेक्टर',id:'Karakter LEGO',fil:'LEGO Character',tr:'LEGO Karakteri',zh:'乐高角色',ru:'Персонаж LEGO',es:'Personaje de LEGO',ml:'ലെഗോ പാത്രം'},
  'ملصقات واتساب (٦ تعبيرات)': {en:'WhatsApp Stickers 6 Expressions',fr:'Autocollants WhatsApp 6 Expressions',hi:'व्हाट्सएप स्टिकर 6 भाव',bn:'হোয়াটসঅ্যাপ স্টিকার 6 অভিব্যক্তি',ne:'व्हाट्सएप स्टिकर 6 अभिव्यक्ति',id:'Stiker WhatsApp 6 Ekspresi',fil:'WhatsApp Stickers 6 Expressions',tr:'WhatsApp Etiketleri 6 İfade',zh:'WhatsApp贴纸6种表情',ru:'Стикеры WhatsApp 6 выражений',es:'Pegatinas WhatsApp 6 Expresiones',ml:'വാട്സാപ്പ് സ്റ്റിക്കറുകൾ 6 പ്രകാശനങ്ങൾ'},
  'تشيبي ياباني لطيف': {en:'Cute Japanese Chibi',fr:'Chibi Japonais Mignon',hi:'प्यारा जापानी चिबी',bn:'সুন্দর জাপানি চিবি',ne:'प्यारा जापानी चिबी',id:'Chibi Jepang Lucu',fil:'Cute Japanese Chibi',tr:'Sevimli Japon Chibi',zh:'可爱日本奇比',ru:'Милый японский чиби',es:'Chibi Japonés Bonito',ml:'സുന്ദരമായ ജാപ്പനീസ് ചിബി'},
  'تمثال رخامي كلاسيكي': {en:'Classical Marble Statue',fr:'Statue de Marbre Classique',hi:'शास्त्रीय संगमरमर प्रतिमा',bn:'ক্লাসিক্যাল মার্বেল মূর্তি',ne:'शास्त्रीय संगमरमर प्रतिमा',id:'Patung Marmer Klasik',fil:'Classical Marble Statue',tr:'Klasik Mermer Heykeli',zh:'古典大理石雕像',ru:'Классическая мраморная статуя',es:'Estatua de Mármol Clásica',ml:'ക്ലാസ്സിക്കൽ മാർബിൾ പ്രതിമ'},
  'بولارويد قديمة': {en:'Vintage Polaroid Photo',fr:'Photo Polaroid Vintage',hi:'विंटेज पोलारॉयड फोटो',bn:'ভিন্টেজ পোলারয়েড ফটো',ne:'भिन्टेज पोलारॉयड फोटो',id:'Foto Polaroid Vintage',fil:'Vintage Polaroid Photo',tr:'Vintage Polaroid Fotoğrafı',zh:'复古宝丽来照片',ru:'Винтажное фото Polaroid',es:'Foto Polaroid Vintage',ml:'വിന്റേജ് പോലാരോയ്ഡ് ഫോട്ടോ'},
  'كرتون مع شخصيتك المفضلة': {en:'Cartoon with Your Favorite Character',fr:'Dessin Animé avec Votre Personnage Préféré',hi:'अपने पसंदीदा चरित्र के साथ कार्टून',bn:'আপনার প্রিয় চরিত্র সহ কার্টুন',ne:'आपको मनपर्ने क्यारेक्टर सँग कार्टुन',id:'Kartun dengan Karakter Favorit Anda',fil:'Cartoon with Your Favorite Character',tr:'Favori Karakterinizle Karikatür',zh:'与你最喜欢的角色卡通',ru:'Мультфильм с вашим любимым персонажем',es:'Caricatura con tu Personaje Favorito',ml:'നിങ്ങളുടെ പ്രിയപ്പെട്ട പാത്രം കാർട്ടൂൺ'},
  'مهنة: طبيب، طيار، شرطي…': {en:'Profession: Doctor, Pilot, Police...',fr:'Profession: Médecin, Pilote, Police...',hi:'पेशा: डॉक्टर, पायलट, पुलिस...',bn:'পেশা: ডাক্তার, পাইলট, পুলিশ...',ne:'पेशा: डाक्टर, पायलट, पुलिस...',id:'Profesi: Dokter, Pilot, Polisi...',fil:'Profession: Doctor, Pilot, Police...',tr:'Meslek: Doktor, Pilot, Polis...',zh:'职业：医生、飞行员、警察...',ru:'Профессия: Врач, Пилот, Полицейский...',es:'Profesión: Doctor, Piloto, Policía...',ml:'പ്രൊഫഷൻ: ഡോക്ടർ, പൈലറ്റ്, പോലീസ്...'},
  'بطل خارق بزي كامل': {en:'Superhero in Full Costume',fr:'Superhéros en Costume Complet',hi:'पूर्ण पोशाक में सुपरहीरो',bn:'সম্পূর্ণ পোশাকে সুপারহিরো',ne:'पूर्ण पोशाक मा सुपरहीरो',id:'Superhero dalam Kostum Lengkap',fil:'Superhero in Full Costume',tr:'Tam Kostümlü Süper Kahraman',zh:'全装扮超级英雄',ru:'Супергерой в полном костюме',es:'Superhéroe en Traje Completo',ml:'പൂർണ്ണ കോസ്റ്റ്യൂമിൽ സുപ്പർഹീറോ'},
  'رائد فضاء': {en:'Astronaut',fr:'Astronaute',hi:'अंतरिक्ष यात्री',bn:'মহাকাশচারী',ne:'अंतरिक्ष यात्री',id:'Astronot',fil:'Astronaut',tr:'Uzay Astronotu',zh:'宇航员',ru:'Космонавт',es:'Astronauta',ml:'ബഹിരാകാശ യാത്രികൻ'},
  /* v-pstyle-batch-2: ٢١ ستايلًا جديدًا (٢١ سبتمبر ٢٠٢٦) */
  'بطاقة تاروت': {en:'Tarot Card Portrait',fr:'Portrait Carte de Tarot',hi:'टैरो कार्ड पोर्ट्रेट',bn:'ট্যারো কার্ড প্রতিকৃতি',ne:'ट्यारो कार्ड पोट्रेट',id:'Potret Kartu Tarot',fil:'Larawan na Tarot Card',tr:'Tarot Kartı Portresi',zh:'塔罗牌肖像',ru:'Портрет в стиле карты Таро',es:'Retrato de Carta del Tarot',ml:'ടാരറ്റ് കാർഡ് ഛായാചിത്രം'},
  'طابع بريد قديم': {en:'Vintage Postage Stamp',fr:'Timbre-Poste Vintage',hi:'विंटेज डाक टिकट',bn:'ভিন্টেজ ডাকটিকিট',ne:'भिन्टेज हुलाक टिकट',id:'Perangko Vintage',fil:'Lumang Selyo ng Koreo',tr:'Vintage Posta Pulu',zh:'复古邮票',ru:'Винтажная почтовая марка',es:'Sello Postal Vintage',ml:'വിന്റേജ് തപാൽ സ്റ്റാമ്പ്'},
  'بوستر فيلم أكشن': {en:'Action Movie Poster',fr:'Affiche de Film d\'Action',hi:'एक्शन मूवी पोस्टर',bn:'অ্যাকশন মুভি পোস্টার',ne:'एक्शन मुभी पोस्टर',id:'Poster Film Aksi',fil:'Poster ng Action Movie',tr:'Aksiyon Filmi Posteri',zh:'动作电影海报',ru:'Постер боевика',es:'Póster de Película de Acción',ml:'ആക്ഷൻ മൂവി പോസ്റ്റർ'},
  'ديوراما مصغّرة': {en:'Miniature Diorama',fr:'Diorama Miniature',hi:'लघु डायोरामा',bn:'ক্ষুদ্র ডায়োরামা',ne:'साना डायोरामा',id:'Diorama Mini',fil:'Maliit na Diorama',tr:'Minyatür Diyorama',zh:'微缩场景',ru:'Миниатюрная диорама',es:'Diorama en Miniatura',ml:'ചെറിയ ഡയോറാമ'},
  'إيموجي ثلاثي الأبعاد': {en:'3D Emoji Style',fr:'Style Emoji 3D',hi:'3D इमोजी शैली',bn:'৩ডি ইমোজি স্টাইল',ne:'3D इमोजी शैली',id:'Gaya Emoji 3D',fil:'3D Emoji na Estilo',tr:'3D Emoji Tarzı',zh:'3D表情符号风格',ru:'Стиль 3D-эмодзи',es:'Estilo Emoji 3D',ml:'3D ഇമോജി ശൈലി'},
  'ستايل Y2K': {en:'Y2K Aesthetic',fr:'Esthétique Y2K',hi:'Y2K सौंदर्यशास्त्र',bn:'Y2K নান্দনিকতা',ne:'Y2K सौन्दर्यशास्त्र',id:'Estetika Y2K',fil:'Y2K na Estilo',tr:'Y2K Estetiği',zh:'Y2K美学风格',ru:'Эстетика Y2K',es:'Estética Y2K',ml:'Y2K സൗന്ദര്യശാസ്ത്രം'},
  'بوستر ألبوم غنائي': {en:'Music Album Cover',fr:'Pochette d\'Album Musical',hi:'संगीत एल्बम कवर',bn:'মিউজিক অ্যালবাম কভার',ne:'सङ्गीत एल्बम कभर',id:'Sampul Album Musik',fil:'Cover ng Music Album',tr:'Müzik Albümü Kapağı',zh:'音乐专辑封面',ru:'Обложка музыкального альбома',es:'Portada de Álbum Musical',ml:'സംഗീത ആൽബം കവർ'},
  'إطلالة شيخ أو شيخة': {en:'Sheikh/Sheikha Look',fr:'Look Cheikh/Cheikha',hi:'शेख/शेखा लुक',bn:'শেখ/শেখা লুক',ne:'शेख/शेखा लुक',id:'Gaya Sheikh/Sheikha',fil:'Itsura ng Sheikh/Sheikha',tr:'Şeyh/Şeyha Görünümü',zh:'酋长/酋长夫人造型',ru:'Образ шейха/шейхи',es:'Look de Jeque/Jequesa',ml:'ഷെയ്ഖ്/ഷെയ്ഖ ലുക്ക്'},
  'صيد بالصقر': {en:'Falconry Portrait',fr:'Portrait de Fauconnerie',hi:'बाज़ शिकार पोर्ट्रेट',bn:'বাজ শিকার প্রতিকৃতি',ne:'बाज सिकार पोट्रेट',id:'Potret Berburu Elang',fil:'Larawan ng Pangangaso gamit ang Falcon',tr:'Doğancılık Portresi',zh:'猎鹰狩猎肖像',ru:'Портрет соколиной охоты',es:'Retrato de Cetrería',ml:'പരുന്ത് വേട്ട ഛായാചിത്രം'},
  'فروسية عربية': {en:'Arabian Horse Equestrian',fr:'Équitation Cheval Arabe',hi:'अरबी घोड़ा सवारी',bn:'আরবি ঘোড়ার আরোহণ',ne:'अरबी घोडा सवारी',id:'Berkuda Kuda Arab',fil:'Pagsakay sa Kabayong Arabo',tr:'Arap Atı Biniciliği',zh:'阿拉伯马术',ru:'Верховая езда на арабской лошади',es:'Equitación en Caballo Árabe',ml:'അറേബ്യൻ കുതിര സവാരി'},
  'تراث سعودي': {en:'Saudi Heritage Style',fr:'Style Patrimoine Saoudien',hi:'सऊदी विरासत शैली',bn:'সৌদি ঐতিহ্য শৈলী',ne:'साउदी सम्पदा शैली',id:'Gaya Warisan Saudi',fil:'Estilong Pamana ng Saudi',tr:'Suudi Miras Tarzı',zh:'沙特文化遗产风格',ru:'Стиль саудовского наследия',es:'Estilo Patrimonio Saudí',ml:'സൗദി പൈതൃക ശൈലി'},
  'تراث كويتي': {en:'Kuwaiti Heritage Style',fr:'Style Patrimoine Koweïtien',hi:'कुवैती विरासत शैली',bn:'কুয়েতি ঐতিহ্য শৈলী',ne:'कुवेती सम्पदा शैली',id:'Gaya Warisan Kuwait',fil:'Estilong Pamana ng Kuwait',tr:'Kuveyt Miras Tarzı',zh:'科威特文化遗产风格',ru:'Стиль кувейтского наследия',es:'Estilo Patrimonio Kuwaití',ml:'കുവൈറ്റ് പൈതൃക ശൈലി'},
  'تراث عماني': {en:'Omani Heritage Style',fr:'Style Patrimoine Omanais',hi:'ओमानी विरासत शैली',bn:'ওমানি ঐতিহ্য শৈলী',ne:'ओमानी सम्पदा शैली',id:'Gaya Warisan Oman',fil:'Estilong Pamana ng Oman',tr:'Umman Miras Tarzı',zh:'阿曼文化遗产风格',ru:'Стиль оманского наследия',es:'Estilo Patrimonio Omaní',ml:'ഒമാൻ പൈതൃക ശൈലി'},
  'تراث قطري': {en:'Qatari Heritage Style',fr:'Style Patrimoine Qatari',hi:'क़तरी विरासत शैली',bn:'কাতারি ঐতিহ্য শৈলী',ne:'कतरी सम्पदा शैली',id:'Gaya Warisan Qatar',fil:'Estilong Pamana ng Qatar',tr:'Katar Miras Tarzı',zh:'卡塔尔文化遗产风格',ru:'Стиль катарского наследия',es:'Estilo Patrimonio Catarí',ml:'ഖത്തർ പൈതൃക ശൈലി'},
  'تراث بحريني': {en:'Bahraini Heritage Style',fr:'Style Patrimoine Bahreïni',hi:'बहरीनी विरासत शैली',bn:'বাহরাইনি ঐতিহ্য শৈলী',ne:'बहराइनी सम्पदा शैली',id:'Gaya Warisan Bahrain',fil:'Estilong Pamana ng Bahrain',tr:'Bahreyn Miras Tarzı',zh:'巴林文化遗产风格',ru:'Стиль бахрейнского наследия',es:'Estilo Patrimonio Bahreiní',ml:'ബഹ്റൈൻ പൈതൃക ശൈലി'},
  'تصحيح عين مغمضة': {en:'Fix Closed Eyes',fr:'Corriger les Yeux Fermés',hi:'बंद आँखें ठीक करें',bn:'বন্ধ চোখ ঠিক করুন',ne:'बन्द आँखा ठीक गर्नुहोस्',id:'Perbaiki Mata Tertutup',fil:'Ayusin ang Nakapikit na Mata',tr:'Kapalı Gözleri Düzelt',zh:'修复闭眼',ru:'Исправление закрытых глаз',es:'Corregir Ojos Cerrados',ml:'അടഞ്ഞ കണ്ണുകൾ ശരിയാക്കുക'},
  'إضافة أو إزالة نظارة': {en:'Add/Remove Glasses',fr:'Ajouter/Retirer des Lunettes',hi:'चश्मा जोड़ें/हटाएं',bn:'চশমা যোগ/অপসারণ',ne:'चश्मा थप्नुहोस्/हटाउनुहोस्',id:'Tambah/Hapus Kacamata',fil:'Magdagdag/Alisin ang Salamin',tr:'Gözlük Ekle/Çıkar',zh:'添加/移除眼镜',ru:'Добавить/убрать очки',es:'Añadir/Quitar Gafas',ml:'കണ്ണട ചേർക്കുക/നീക്കുക'},
  'ضبابية الخلفية فقط': {en:'Background Blur Only',fr:'Flou d\'Arrière-Plan Seulement',hi:'केवल पृष्ठभूमि धुंधली',bn:'শুধু পটভূমি ঝাপসা',ne:'पृष्ठभूमि मात्र धमिलो',id:'Hanya Blur Latar Belakang',fil:'Malabo lang ang Background',tr:'Sadece Arka Plan Bulanıklığı',zh:'仅背景虚化',ru:'Только размытие фона',es:'Solo Desenfoque de Fondo',ml:'പശ്ചാത്തലം മാത്രം മങ്ങിക്കുക'},
  'ليلة حنّاء أو خطوبة': {en:'Henna Night / Engagement',fr:'Soirée Henné / Fiançailles',hi:'मेहंदी रात / सगाई',bn:'মেহেদি রাত / বাগদান',ne:'मेहेन्दी रात / सगाई',id:'Malam Henna / Pertunangan',fil:'Gabi ng Henna / Kasunduan',tr:'Kına Gecesi / Nişan',zh:'海娜之夜/订婚',ru:'Ночь хны / помолвка',es:'Noche de Henna / Compromiso',ml:'മൈലാഞ്ചി രാത്രി / വിവാഹനിശ്ചയം'},
  'أول يوم دراسة': {en:'First Day of School',fr:'Premier Jour d\'École',hi:'स्कूल का पहला दिन',bn:'স্কুলের প্রথম দিন',ne:'विद्यालयको पहिलो दिन',id:'Hari Pertama Sekolah',fil:'Unang Araw ng Paaralan',tr:'Okulun İlk Günü',zh:'开学第一天',ru:'Первый день в школе',es:'Primer Día de Escuela',ml:'സ്കൂളിലെ ആദ്യ ദിവസം'},
  'يوم العلم الإماراتي': {en:'UAE Flag Day',fr:'Journée du Drapeau des É.A.U.',hi:'यूएई ध्वज दिवस',bn:'ইউএই পতাকা দিবস',ne:'यूएई झण्डा दिवस',id:'Hari Bendera UEA',fil:'Araw ng Watawat ng UAE',tr:'BAE Bayrak Günü',zh:'阿联酋国旗日',ru:'День флага ОАЭ',es:'Día de la Bandera de EAU',ml:'യുഎഇ പതാക ദിനം'},
};

function stuL(ar, en){
  var l = (typeof lang !== 'undefined' && lang) ? lang : (typeof pstyleLang === 'function' ? pstyleLang() : 'ar');
  if(l === 'ar' || l === 'ur') return ar;
  if(l === 'en') return en;
  var m = STU_XL[ar];
  return (m && m[l]) || en;
}

/* v-pstyle-img: وسم إصدار صور الأنماط — /assets/ مخبّأة يومًا كاملًا (وأسبوعًا stale)،
   فاستبدال الملفّ وحده يُبقي الصورة القديمة عند من فتح التطبيق أمس. ارفع الرقم مع كلّ استبدال. */
const PSTYLE_IMG_V = '16'; /* v-sharp: الصورة أُعيد توضيحها (Real-ESRGAN) — الوسم يكسر كاش العامل الخدمي والمتصفّح (يوم كامل بلا وسم) */
function pstyleImg(v){ return 'assets/portrait/styles/' + v + '.webp?v=' + PSTYLE_IMG_V; }

/* v-audit-stud2 (srv-studios-2-8): رمز الخادم (حارس الهويّة/الأسلوب، image_generation_failed، unavailable…) بنصّ الواجهة عبر
   imgErrFriendly كما في studioErrText (app-13) — كان «❌ خطأ: image_edit_identity_mismatch» خامًا في الأنماط والأزياء. العربيّة
   للعربيّة وحدها (الأردو وغيرها تأخذ الإنجليزيّة لا العربيّة)، وما لا ترجمة له يبقى كما كان بالبادئة. */
function stud2ErrText(e, prefix, fbKey){
  const code = (e && e.message) ? String(e.message) : String(e);
  try{
    const lg = (typeof lang !== 'undefined' && lang) ? String(lang) : (localStorage.getItem('aiapp_lang') || 'ar');
    const friendly = (typeof imgErrFriendly === 'function') ? imgErrFriendly(code, lg === 'ar') : null;
    if(friendly) return '⚠️ ' + friendly;
  }catch(err){ __swallow(err, 'stud2:err-text'); }
  /* v-audit-studcli (cli-studios-4): ما لا ترجمة له لا يُعرض خامًّا — رسالة الاستوديو المترجمة (والخامّ للمالك وحده) */
  return (typeof __studioErrMsg === 'function') ? __studioErrMsg(e, fbKey) : prefix + code;
}

/* ---------- 🎨 Portrait Styles (Gemini image, server-side owner key) ---------- */
(function(){
  const modal = $('#portraitStyleModal');
  const btnOpen = $('#btnPortraitStyle');
  const btnClose = $('#portraitStyleCloseBtn');
  const btnGenerate = $('#portraitStyleGenerateBtn');
  const fileInput = $('#portraitStyleFileInput');
  const fileBtn = $('#portraitStyleFileBtn');
  const fileNameEl = $('#portraitStyleFileName');
  const sourcePreview = $('#portraitStyleSourcePreview');
  const styleEl = $('#portraitStyleSelect');
  const backdropWrap = $('#portraitBackdropWrap');
  const backdropEl = $('#portraitBackdropSelect');
  const beautifyWrap = $('#portraitBeautifyWrap');
  const beautifySkinEl = $('#portraitBeautifySkin');
  const beautifyLightEl = $('#portraitBeautifyLight');
  const beautifyTeethEl = $('#portraitBeautifyTeeth');
  const favStarBtn = $('#portraitFavStarBtn');
  const favGroup = $('#portraitFavGroup');
  const FAV_KEY = 'portraitFavStyles';
  function getFavs(){ try{ return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); }catch(e){ return []; } }
  function setFavs(arr){ localStorage.setItem(FAV_KEY, JSON.stringify(arr)); }
  function refreshFavGroup(){
    if(!favGroup || !styleEl) return;
    const favs = getFavs();
    favGroup.innerHTML = '';
    favGroup.label = t('portraitFavGroupLabel') || '⭐ المفضلة';
    if(favs.length === 0){ favGroup.style.display = 'none'; return; }
    favGroup.style.display = '';
    favs.forEach((val) => {
      const orig = styleEl.querySelector('option[value="' + val + '"]');
      if(orig && orig.parentNode !== favGroup){
        const clone = orig.cloneNode(true);
        favGroup.appendChild(clone);
      }
    });
  }
  /* v-portrait-style-page: معرض أنماط الصور ملء الشاشة — شبكة عمودية متجاوبة
     (كمبيوتر وهواتف عبر auto-fill)، بطاقة احترافية: صورة نفس الوجه بالستايل +
     عنوان ووصف، المفضلة ⭐ أولًا، وبلا صورة يبقى الإيموجي بأناقة. */
  const styleSheet = $('#portraitStyleSheet');
  const styleCardsGrid = $('#portraitStyleCards');
  const styleTrigger = $('#portraitStyleTrigger');
  const styleSheetClose = $('#portraitStyleSheetClose');
  const styleSheetCount = $('#portraitStyleSheetCount');
  const PSTYLE_SUBS = {
    anime: 'ستايل الأنمي والمانجا', cartoon: 'كرتون رقمي ناعم', oil: 'لوحة زيتية كلاسيكية',
    sketch: 'رسم يدوي بالرصاص', pixel: 'بيكسل آرت ريترو', comic: 'كوميكس بخطوط جريئة',
    pop: 'بوب آرت ملوّن وحيوي', gulf: 'أسلوب إماراتي تراثي فاخر', caricature: 'كاريكاتير مرح',
    cinematic: 'إضاءة سينمائية درامية', disney: 'شخصيات ثلاثية الأبعاد لطيفة', flat: 'فيكتور مسطح أنيق',
    fantasy: 'عالم خيالي بتفاصيل ملحمية', western: 'طابع وسترن قديم', cyberpunk: 'أجواء مستقبلية بإضاءة نيون',
    abstract: 'فن تجريدي معبّر', watercolor: 'لوحة مائية بألوان زاهية', ottoman: 'منمنمات إسلامية مذهّبة',
    gameposter: 'بوستر شخصية لعبة', newspaper: 'كاريكاتير صحفي قديم', horror: 'أجواء رعب هالوين',
    shonen: 'أنمي حركة ياباني', royal: 'لوحة ملكية كلاسيكية', calligraphy: 'زخرفة بالخط العربي',
    removebg: 'إزالة الخلفية بخلفية جاهزة', linkedin: 'صورة احترافية للعمل والسيرة', beautify: 'تحسينات خفيفة طبيعية',
    eid: 'إطار احتفالي للعيد', national: 'إطار اليوم الوطني الإماراتي', ramadan: 'أجواء رمضانية روحانية',
    ageshift: 'شكلك أصغر أو أكبر عمرًا', sportshero: 'بوستر بطل رياضي', hairstyle: 'تسريحة ولون شعر جديد',
    wedding: 'إطلالة زفاف أنيقة', graduation: 'ثوب وقبعة التخرج', adposter: 'بوستر إعلاني باسمك',
    timeshift: 'صورتك في زمن آخر', familystyle: 'ستايل موحّد للعائلة', merge2: 'دمج صورتين في مشهد',
    avatargif: 'أفاتار متحرك (٦ إطارات)', passport: 'صورة رسمية للجواز', restore: 'ترميم الصور القديمة',
    colorize: 'تلوين الصور القديمة', upscale: 'رفع الدقة والوضوح', objectremove: 'إزالة عناصر من الصورة',
    outfit: 'تبديل الملابس في الصورة', productshot: 'لقطة منتج احترافية', hajj: 'أجواء الحج والعمرة',
    birthday: 'احتفال عيد ميلاد', newborn: 'تذكار مولود جديد', claymation: 'شخصية صلصال لطيفة',
    lowpoly: 'تصميم هندسي حديث', graffiti: 'جرافيتي شارع جريء', mosaic: 'فسيفساء فنية',
    stainedglass: 'زجاج معشّق ملوّن', papercraft: 'فن الورق المقصوص', crochet: 'شخصية كروشيه محبوكة',
    inflatable: 'مجسم منفوخ لامع', ukiyoe: 'فن ياباني كلاسيكي', sandart: 'رسم رملي إماراتي',
    neonsign: 'لوحة نيون مضيئة', doubleexposure: 'تعريض مزدوج فني', figurine: 'مجسم أكشن في علبة',
    ghibli: 'ستايل جيبلي ساحر', lego: 'شخصية ليغو', stickerpack: 'ملصقات واتساب (٦ تعبيرات)',
    chibi: 'تشيبي ياباني لطيف', statue: 'تمثال رخامي كلاسيكي', polaroid: 'بولارويد قديمة',
    celebtoon: 'كرتون مع شخصيتك المفضلة', profession: 'مهنة: طبيب، طيار، شرطي…', superhero: 'بطل خارق بزي كامل',
    astronaut: 'رائد فضاء',
    /* v-pstyle-batch-2: ٢١ ستايلًا جديدًا (طلب المالك «رتّبهم كلهم» بعد فكرة أفكار جديدة ٢١ سبتمبر) */
    tarot: 'بطاقة تاروت', stamp: 'طابع بريد قديم', moviePoster: 'بوستر فيلم أكشن', diorama: 'ديوراما مصغّرة',
    emoji3d: 'إيموجي ثلاثي الأبعاد', y2k: 'ستايل Y2K', albumCover: 'بوستر ألبوم غنائي',
    sheikh: 'إطلالة شيخ أو شيخة', falconry: 'صيد بالصقر', arabianHorse: 'فروسية عربية',
    saudiHeritage: 'تراث سعودي', kuwaitiHeritage: 'تراث كويتي', omaniHeritage: 'تراث عماني',
    qatariHeritage: 'تراث قطري', bahrainiHeritage: 'تراث بحريني',
    eyefix: 'تصحيح عين مغمضة', glasses: 'إضافة أو إزالة نظارة', bokeh: 'ضبابية الخلفية فقط',
    henna: 'ليلة حنّاء أو خطوبة', firstday: 'أول يوم دراسة', flagday: 'يوم العلم الإماراتي',
  };
  function pstyleLang(){ try{ return localStorage.getItem('aiapp_lang') || 'ar'; }catch(e){ return 'ar'; } }
  /* دمج: الأوصاف مترجمة فعليًا لكل اللغات عبر STU_XL (بدل إخفائها) */
  function pstyleSub(v){
    var ar = PSTYLE_SUBS[v] || '';
    if(!ar) return '';
    var m = STU_XL[ar];
    return stuL(ar, (m && m.en) || '');
  }
  /* v-look-labels-fix: optLabel كانت معرّفة في نطاق الأزياء فقط بينما تُستدعى
     هنا أيضًا — فتعطّل فتح ورقة الأنماط (ReferenceError). نسخة النطاق هذه:
     خيارات البورتريه كلها data-i18n مترجمة فترجع نصّها كما هو. */
  function optLabel(o){
    if(!o) return '';
    var l = pstyleLang();
    /* v651: كانت كلّ لغة غير ar/ur ترى الإنجليزيّة، والأردو ترث العربيّة. */
    if(l.indexOf('ar') !== 0 && !o.hasAttribute('data-i18n')){
      var de = o.getAttribute('data-en');
      if(de) return (typeof window.__bT === 'function') ? window.__bT((o.textContent||'').trim(), String(de).trim()) : de;
    }
    return o.textContent;
  }
  /* v-no-flag (تدقيق ١٨ أكتوبر): ويندوز بلا رموز أعلام ملوّنة فيرسم 🇦🇪 حرفين «AE» — «AE إطار وطني» في البطاقة والشريط السفليّ.
     الأسماء المعروضة بلا أزواج علامات المناطق (النصّ في القاموس كما هو، وبقيّة الإيموجي تبقى). */
  function noFlag(s){ return String(s || '').replace(/[\u{1F1E6}-\u{1F1FF}]{2}\s*/gu, '').trim(); }
  /* v-ring-i18n (تدقيق ١٨ أكتوبر): أسماء الحلقة كانت قاموسًا إنجليزيًّا ثابتًا بلا t() وتبقى بعد تبديل اللغة لأنّ الحلقة تُبنى مرّة —
     الاسم الآن من خيار القائمة المترجَم بلا إيموجي، ويُحدَّث في كلّ فتحة للمعرض. */
  function ringLabel(v){
    const o = styleEl.querySelector('option[value="' + v + '"]');
    /* «Comic/Manga» كلمة واحدة بلا فاصل فتفيض عن الدائرة — فاصل صفريّ بعد الشرطة المائلة يسمح بالسطر الثاني */
    return o ? noFlag(optLabel(o)).replace(/^[^\p{L}\p{N}]+/u, '').trim().replace(/\//g, '/​') : '';
  }
  function refreshRingLabels(hero){
    Array.from(hero.querySelectorAll('[data-pstyle-ring] > i')).forEach((lb) => {
      lb.textContent = ringLabel(lb.parentNode.getAttribute('data-pstyle-ring'));
    });
  }
  function pstyleOpts(){
    const favs = getFavs();
    const opts = Array.from(styleEl.querySelectorAll('option'))
      .filter((o) => !(o.parentElement && o.parentElement.id === 'portraitFavGroup'))
      .filter((o) => !(typeof omranHwHidden === 'function' && omranHwHidden('portrait', o.value))); // v-hw-resubmit-2
    opts.sort((a, b) => (favs.includes(b.value) ? 1 : 0) - (favs.includes(a.value) ? 1 : 0));
    return opts;
  }
  function refreshStyleTrigger(){
    if(!styleTrigger || !styleEl) return;
    const opt = styleEl.querySelector('option[value="' + styleEl.value + '"]');
    const img = $('#portraitStyleTriggerImg');
    if(img){ img.src = pstyleImg(styleEl.value); img.onerror = function(){ img.style.visibility = 'hidden'; }; img.style.visibility = 'visible'; }
    const nameEl = $('#portraitStyleTriggerName'); if(nameEl) nameEl.textContent = opt ? noFlag(opt.textContent) : '';
    const subEl = $('#portraitStyleTriggerSub'); if(subEl) subEl.textContent = pstyleSub(styleEl.value);
  }
  /* v-psheet-oneface (فكرة المالك ٥ سبتمبر: نفس الوجه عبر كل الأنماط، فلتر فئات، بطاقة «قبل»،
     لمعة عند التمرير، وزر «جرّب على صورتك»): */
  function gt(k, ar, en){ try{ if(typeof window.t === 'function'){ var v = window.t(k); if(v && v !== k) return v; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:1043'); /* guard-ok */ } return pstyleLang().indexOf('ar') === 0 ? ar : en; }
  let pstyleFilter = 'all';
  function pstyleGroupOf(opt){
    const g = opt.parentElement;
    if(!g || g.tagName !== 'OPTGROUP' || g.id === 'portraitFavGroup') return 'art';
    return (g.getAttribute('data-i18n') || g.getAttribute('label') || 'art').replace(/^\[label\]/, '');
  }
  function pstyleGroups(){
    const out = [{ k: 'all', label: gt('psheetAll', 'الكل', 'All') }, { k: 'art', label: gt('psheetGrpArt', '🎨 فنية', '🎨 Artistic') }];
    Array.from(styleEl.querySelectorAll('optgroup')).forEach((g) => {
      if(g.id === 'portraitFavGroup') return;
      const k = (g.getAttribute('data-i18n') || '').replace(/^\[label\]/, '');
      if(!k) return;
      out.push({ k, label: gt(k, g.getAttribute('label') || k, g.getAttribute('label') || k) });
    });
    return out;
  }
  function ensurePsheetCss(){
    if(document.getElementById('psheetCss')) return;
    const st = document.createElement('style'); st.id = 'psheetCss';
    const B = 'html:not([data-mode="light"]):not(.skin) '; /* الوضع الأسود وحده — لا الفاتح ولا الثيمات */
    st.textContent = '.pstyleCard{transition:transform .18s ease, box-shadow .18s ease, border-color .18s ease; position:relative;}'
      + '.pstyleCard:hover,.pstyleCard:focus-visible{transform:scale(1.035); border-color:#d4af37 !important; box-shadow:0 0 0 2px rgba(212,175,55,.35), 0 12px 30px rgba(0,0,0,.45), 0 0 26px rgba(212,175,55,.35) !important; outline:none; z-index:1;}'
      + '.pstyleCard::after{content:""; position:absolute; inset:0; pointer-events:none; background:linear-gradient(115deg,transparent 40%,rgba(255,238,180,.22) 50%,transparent 60%); background-size:250% 100%; background-position:160% 0; opacity:0; transition:opacity .18s;}'
      + '.pstyleCard:hover::after{opacity:1; animation:pstyleSheen 1.1s ease forwards;}'
      + '@keyframes pstyleSheen{from{background-position:160% 0}to{background-position:-60% 0}}'
      + '.pstyleChips{display:flex; gap:8px; overflow-x:auto; padding:10px 14px 4px; scrollbar-width:none;}'
      + '.pstyleChips::-webkit-scrollbar{display:none}'
      + '.pstyleChip{flex:0 0 auto; border-radius:999px; padding:7px 13px; font-size:12.5px; font-weight:700; border:1px solid rgba(212,175,55,.35); background:rgba(255,255,255,.04); color:#eef0f6; cursor:pointer; font-family:inherit;}'
      + '.pstyleChip.on{background:#d4af37; color:#141414; border-color:#d4af37;}'
      + '.pstyleBefore{border:2px solid rgba(212,175,55,.75) !important; box-shadow:0 0 18px rgba(212,175,55,.3) !important; cursor:default !important;}'
      + '.pstyleCta{display:block; width:min(420px, calc(100% - 28px)); margin:14px auto 8px; padding:14px 18px; border-radius:999px; background:linear-gradient(135deg,#f1d98a,#d4af37 55%,#b8902a); color:#141414; font-weight:800; font-size:15px; border:none; cursor:pointer; box-shadow:0 8px 24px rgba(212,175,55,.35); font-family:inherit;}'
      + '.pstyleCta:active{transform:scale(.985)}'
      + '@keyframes pstyleIn{from{opacity:0; transform:translateY(8px) scale(.97)}to{opacity:1; transform:none}}'
      + '.pstyleCard{animation:pstyleIn .28s ease both;}'
      + '.pstyleEn{font-size:10px; color:#d4af37; letter-spacing:.3px; margin-top:2px; opacity:.9; direction:ltr;}'
      + '.pstyleWork{max-width:640px; margin:10px auto 4px; padding:0 14px;}'
      + '.pstyleWork #portraitWorkOpts > div{margin-top:8px;}'
      + '.pstyleFoot{flex:none; display:flex; align-items:center; gap:10px; padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px)); border-top:1px solid rgba(212,175,55,.25); background:#0b0b0d;}'
      + '.pstyleFootStyle{display:flex; align-items:center; gap:8px; min-width:0; flex:1;}'
      + '.pstyleFootStyle img{width:40px; height:52px; object-fit:cover; border-radius:8px; background:#17171b; flex:none;}'
      + '.pstyleFootStyle div{font-size:13px; font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;}'
      + '.pstyleFoot #portraitFavStarBtn{background:none; border:none; cursor:pointer; font-size:22px; padding:2px 4px; line-height:1; color:#d4af37;}'
      + '.pstyleFoot #portraitFootPhoto{width:auto; padding:9px 12px; flex:none;}'
      + '.pstyleFoot .pstyleCta{flex:0 1 auto; width:auto; min-width:150px; margin:0; padding:11px 18px;}'
      + '.pstyleHero{position:relative; width:min(340px, 92vw); aspect-ratio:1; margin:6px auto 2px; border-radius:50%;'
      + ' background:radial-gradient(circle at 50% 50%, rgba(212,175,55,.16) 0 18%, rgba(212,175,55,.05) 19% 38%, transparent 39%),'
      + ' repeating-conic-gradient(from 0deg, rgba(212,175,55,.22) 0deg 0.8deg, transparent 0.8deg 30deg);}'
      + '.pstyleHero .pstyleHeroC{position:absolute; left:50%; top:50%; width:34%; aspect-ratio:1; transform:translate(-50%,-50%); border-radius:50%; overflow:hidden; border:3px solid #d4af37; box-shadow:0 0 0 6px rgba(212,175,55,.15), 0 0 40px rgba(212,175,55,.45); background:#101014;}'
      + '.pstyleHero .pstyleHeroC img{width:100%; height:100%; object-fit:cover; object-position:50% 12%;}'
      + '.pstyleHero .pstyleHeroC span{position:absolute; left:50%; bottom:6%; transform:translateX(-50%); padding:2px 9px; border-radius:999px; background:#d4af37; color:#141414; font-size:11px; font-weight:800; white-space:nowrap;}'
      + '.pstyleHero .pstyleHeroT{position:absolute; width:19%; aspect-ratio:1; border-radius:50%; overflow:hidden; border:2px solid rgba(212,175,55,.75); background:#17171b; box-shadow:0 6px 18px rgba(0,0,0,.45); cursor:pointer; transform:translate(-50%,-50%); transition:transform .18s, box-shadow .18s;}'
      + '.pstyleHero .pstyleHeroT:hover{transform:translate(-50%,-50%) scale(1.12); box-shadow:0 0 22px rgba(212,175,55,.6);}'
      + '.pstyleHero .pstyleHeroT img{width:100%; height:100%; object-fit:cover; object-position:50% 12%;}'
      /* v-ring-i18n: الاسم كان في أسفل الدائرة (bottom:0، nowrap) حيث الوتر أضيق من الكلمة فتُقصّ «yberpun» و«Watercolo» —
         رُفع إلى الشريط العريض (bottom:25%: وتر أسفل السطر هناك ≈ ٠٫٨٧ من القطر، والسطر الثاني أعرض) بسطرين، والتدرّج على نصف الدائرة السفليّ خلفه. */
      + '.pstyleHero .pstyleHeroT::after{content:""; position:absolute; left:0; right:0; bottom:0; height:62%; background:linear-gradient(transparent, rgba(0,0,0,.82)); pointer-events:none;}'
      + '.pstyleHero .pstyleHeroT i{position:absolute; left:0; right:0; bottom:25%; z-index:1; font-style:normal; font-size:8px; font-weight:700; line-height:1.05; padding:0 3px; text-align:center; white-space:normal; overflow-wrap:anywhere; overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; color:#fff; text-shadow:0 1px 2px rgba(0,0,0,.9); unicode-bidi:plaintext;}'
      /* v-psheet-header-collapse (طلب المالك: الرأس يرفع كتابته ويصغر عند تمرير المعرض لأسفل، بدل مساحة ثابتة كبيرة) */
      + '#portraitStyleSheetHeader{transition:padding .22s ease;}'
      + '#portraitStyleSheetTitle{transition:font-size .22s ease;}'
      + '#portraitStyleSheetCount{transition:opacity .18s ease, max-height .22s ease, margin-top .22s ease; overflow:hidden; max-height:16px;}'
      + '#portraitStyleSheetHeader.pstyleHeaderSmall{padding-top:calc(6px + max(env(safe-area-inset-top,0px), 30px)) !important; padding-bottom:8px !important;}'
      + '#portraitStyleSheetHeader.pstyleHeaderSmall #portraitStyleSheetTitle{font-size:14.5px !important;}'
      + '#portraitStyleSheetHeader.pstyleHeaderSmall #portraitStyleSheetCount{opacity:0; max-height:0; margin-top:-2px;}'
      /* v-psheet-nogold (المالك ١٧ أكتوبر، أنماط الصور أوّلًا): «بدون خطوط… ما أريد الذهبي، الذهبي فقط عند التمرير على الصور،
         واحذف الخيط الذهبي». الوضع الأسود وحده: لا حدّ ولا ذهبيّ في السكون؛ الرقائق والأزرار كـ«صمم الغرفة» (أسود، نصّ أبيض)
         والإنارة بالنصّ الأبيض عند التمرير وللمختارة («سوّ الكتابة فقط» — كلّهم بلا حدود)؛ البطاقات والحلقة بلا حدّ، وتوهّج ذهبيّ عند التمرير على الصورة فقط. */
      + B + '.pstyleChip{border:1px solid transparent !important; background:transparent !important; color:#bdbdbd !important;}'
      + B + '.pstyleChip:hover,' + B + '.pstyleChip.on{color:#fff !important; text-shadow:0 0 10px rgba(255,255,255,.45); background:transparent !important;}' /* «سوّ الكتابة فقط»: الإنارة بالنصّ لا بالحدّ */
      + B + '.pstyleCard{border:1px solid transparent !important; box-shadow:none !important;}'
            + B + '.pstyleCard:hover,' + B + '.pstyleCard:focus-visible{border-color:#d4af37 !important; box-shadow:0 0 0 2px rgba(212,175,55,.35), 0 12px 30px rgba(0,0,0,.45), 0 0 26px rgba(212,175,55,.35) !important;}'
      + B + '.pstyleCard [data-pstyle-name]{color:#fff !important;}'
      + B + '.pstyleCard .pstyleEn{color:#9a9a9e !important;}'
      + B + '.pstyleCard [data-pstyle-tick]{background:#fff !important; color:#000 !important;}'
      + B + '.pstyleBefore [data-pstyle-before-tag], ' + B + '.pstyleHero .pstyleHeroC span{background:#000 !important; color:#fff !important; border:1px solid rgba(255,255,255,.45) !important;}'
      + B + '.pstyleBefore > div:last-child > div:first-child{color:#fff !important;}'
      + B + '.pstyleCard > div:first-child > div:first-child{border-color:rgba(255,255,255,.25) !important; background:transparent !important;}'
      + B + '.pstyleHero{background:none !important;}'
      + B + '.pstyleHero .pstyleHeroC{border-color:transparent !important; box-shadow:none !important;}'
      + B + '.pstyleHero .pstyleHeroT{border-color:transparent !important;}'
      + B + '.pstyleHero .pstyleHeroT:hover{box-shadow:0 0 0 2px rgba(212,175,55,.35), 0 0 22px rgba(212,175,55,.6) !important;}'
      + B + '.pstyleFoot{border-top:0 !important;}'
      + B + '.pstyleCta, ' + B + '.pstyleFoot #portraitFootPhoto{background:#000 !important; color:#fff !important; border:1px solid transparent !important; box-shadow:0 4px 18px rgba(255,255,255,.35) !important;}' /* نفس درجة «صمم الغرفة» (.btn.primary في الأسود) — «خلّها نفس الديكور» */
      + B + '.pstyleCta:hover, ' + B + '.pstyleFoot #portraitFootPhoto:hover{box-shadow:0 6px 24px rgba(255,255,255,.5) !important;}'
      + B + '.pstyleFoot #portraitFavStarBtn{color:#fff !important;}';
    document.head.appendChild(st);
  }
  /* الرأس (العنوان + العدّاد) يصغر ويرتفع فور بدء تمرير المعرض، ويعود لحجمه عند القمّة */
  function bindPsheetHeaderCollapse(scroller){
    if(!scroller || scroller.__pstyleHeaderBound) return;
    scroller.__pstyleHeaderBound = true;
    scroller.addEventListener('scroll', function(){
      const header = document.getElementById('portraitStyleSheetHeader');
      if(header) header.classList.toggle('pstyleHeaderSmall', scroller.scrollTop > 20);
    }, { passive: true });
  }
  function ensurePsheetChrome(){
    ensurePsheetCss();
    const scroller = styleCardsGrid.parentElement; if(!scroller) return;
    bindPsheetHeaderCollapse(scroller);
    let hero = document.getElementById('portraitStyleHero');
    if(!hero){
      hero = document.createElement('div'); hero.id = 'portraitStyleHero'; hero.className = 'pstyleHero';
      const c = document.createElement('div'); c.className = 'pstyleHeroC';
      const ci = document.createElement('img'); ci.src = 'assets/portrait/before.webp?v=2'; ci.alt = ''; ci.onerror = function(){ ci.remove(); };
      const cl = document.createElement('span'); cl.textContent = gt('psheetBefore', 'قبل', 'Before');
      c.appendChild(ci); c.appendChild(cl); hero.appendChild(c);
      /* v-hw-resubmit-2: في نسخة هواوي تسقط أنماط العلامات من الحلقة (لا ثقب — الزوايا تُحسب من العدد الباقي) */
      const RING = ['anime', 'pixel', 'sketch', 'mosaic', 'oil', 'comic', 'watercolor', 'cyberpunk', 'lego', 'statue', 'pop', 'ghibli']
        .filter((v) => !(typeof omranHwHidden === 'function' && omranHwHidden('portrait', v)));
      RING.forEach((v, i) => {
        const a = (-90 + i * (360 / RING.length)) * Math.PI / 180, r = 40.5;
        const tdiv = document.createElement('div'); tdiv.className = 'pstyleHeroT'; tdiv.setAttribute('data-pstyle-ring', v);
        tdiv.style.left = (50 + r * Math.cos(a)) + '%'; tdiv.style.top = (50 + r * Math.sin(a)) + '%';
        const im = document.createElement('img'); im.src = pstyleImg(v); im.alt = ''; im.loading = 'eager'; im.onerror = function(){ tdiv.remove(); };
        const lb = document.createElement('i');
        tdiv.appendChild(im); tdiv.appendChild(lb);
        tdiv.onclick = function(){ selectPortraitStyle(v); };
        hero.appendChild(tdiv);
      });
      scroller.insertBefore(hero, styleCardsGrid);
    }
    refreshRingLabels(hero); /* v-ring-i18n: بلغة الواجهة الحاليّة في كلّ فتحة */
    let chips = document.getElementById('portraitStyleChips');
    if(!chips){ chips = document.createElement('div'); chips.id = 'portraitStyleChips'; chips.className = 'pstyleChips'; scroller.insertBefore(chips, styleCardsGrid); }
    chips.innerHTML = '';
    pstyleGroups().forEach((g) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pstyleChip' + (pstyleFilter === g.k ? ' on' : ''); b.textContent = g.label;
      b.onclick = function(){ pstyleFilter = g.k; renderPortraitStyleCards(); };
      chips.appendChild(b);
    });
    /* v-psheet-only (قرار المالك: «احذف الواجهة وخلّ الداخلي» — الخيار ١): المعرض هو الأداة كلها.
       لوحة العمل أعلى المعرض: خيارات الستايل + الحالة + النتيجة + حفظ ومشاركة.
       شريط سفلي ثابت: الستايل المختار + ⭐ + 📁 تغيير الصورة + زر التنفيذ. */
    let work = document.getElementById('portraitWork');
    if(!work){
      work = document.createElement('div'); work.id = 'portraitWork'; work.className = 'pstyleWork'; work.style.display = 'none';
      const opts = document.createElement('div'); opts.id = 'portraitWorkOpts';
      work.appendChild(opts);
      ['portraitBackdropWrap','portraitBeautifyWrap','portraitAgeWrap','portraitHairWrap','portraitAdWrap','portraitCelebWrap','portraitRemoveWrap','portraitOutfitWrap','portraitProfWrap','portraitEraWrap','portraitMultiWrap'].forEach((id) => { const el = document.getElementById(id); if(el) opts.appendChild(el); });
      ['portraitStyleStatus','portraitCompareWrap','portraitStyleDownloadLink','portraitShareBtn'].forEach((id) => { const el = document.getElementById(id); if(el) work.appendChild(el); });
      scroller.insertBefore(work, scroller.firstChild);
    }
    let foot = document.getElementById('portraitStyleFoot');
    if(!foot){
      foot = document.createElement('div'); foot.id = 'portraitStyleFoot'; foot.className = 'pstyleFoot';
      const pick = document.createElement('div'); pick.id = 'portraitFootStyle'; pick.className = 'pstyleFootStyle';
      const pi = document.createElement('img'); pi.id = 'portraitFootImg'; pi.alt = ''; pi.onerror = function(){ pi.style.visibility = 'hidden'; };
      const pt = document.createElement('div'); pt.id = 'portraitFootName';
      pick.appendChild(pi); pick.appendChild(pt);
      const star = document.getElementById('portraitFavStarBtn');
      const photo = document.createElement('button'); photo.type = 'button'; photo.id = 'portraitFootPhoto'; photo.className = 'btn'; photo.textContent = '📁'; photo.title = gt('fileChooseBtn', '📁 اختيار ملف', '📁 Choose file');
      photo.onclick = function(){ window.__portraitAutoRun = false; const fi = $('#portraitStyleFileInput'); if(fi){ try{ fi.click(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:1196'); /* guard-ok */ } } };
      const cta = document.createElement('button'); cta.type = 'button'; cta.id = 'portraitStyleCta'; cta.className = 'pstyleCta';
      cta.onclick = function(){
        if(!window.__portraitHasPhoto){ window.__portraitAutoRun = true; const fi = $('#portraitStyleFileInput'); if(fi){ try{ fi.click(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:1199'); /* guard-ok */ } } return; }
        const go = $('#portraitStyleGenerateBtn'); if(go && typeof go.onclick === 'function'){ showPortraitWork(true); go.onclick(); }
      };
      foot.appendChild(pick); if(star) foot.appendChild(star); foot.appendChild(photo); foot.appendChild(cta);
      styleSheet.appendChild(foot);
    }
    refreshPortraitFoot();
  }
  function refreshPortraitFoot(){
    const o = styleEl && styleEl.querySelector('option[value="' + styleEl.value + '"]');
    const pi = document.getElementById('portraitFootImg'); if(pi){ pi.src = pstyleImg(styleEl.value); pi.style.visibility = 'visible'; }
    const pt = document.getElementById('portraitFootName'); if(pt) pt.textContent = o ? noFlag(optLabel(o)) : '';
    const cta = document.getElementById('portraitStyleCta');
    if(cta) cta.textContent = window.__portraitHasPhoto ? gt('portraitGenerateBtn', '✨ حوّلها', '✨ Convert') : gt('psheetTry', '✨ جرّب على صورتك', '✨ Try it on your photo');
  }
  function showPortraitWork(scrollTop){
    const work = document.getElementById('portraitWork'); if(!work) return;
    work.style.display = 'block';
    if(scrollTop){ const sc = work.parentElement; if(sc){ try{ sc.scrollTo({ top: 0, behavior: 'smooth' }); }catch(e){ sc.scrollTop = 0; } } }
  }
  function portraitOptsVisible(){
    const opts = document.getElementById('portraitWorkOpts'); if(!opts) return false;
    return Array.from(opts.children).some((el) => el.style.display && el.style.display !== 'none');
  }
  function markActiveCard(v){
    if(!styleCardsGrid) return;
    styleCardsGrid.querySelectorAll('[data-pstyle-card]').forEach((c) => {
      const on = c.getAttribute('data-pstyle-card') === v;
      c.classList.toggle('on', on); /* v-psheet-nogold: الوضع الأسود يميّز المختارة بالصنف لا بالذهبيّ */
      c.style.border = on ? '2px solid #d4af37' : '1px solid var(--border,#2a2a30)';
      c.style.boxShadow = on ? '0 0 14px rgba(212,175,55,.3)' : '';
      const tk = c.querySelector('[data-pstyle-tick]'); if(tk) tk.style.display = on ? 'flex' : 'none';
      const nm = c.querySelector('[data-pstyle-name]'); if(nm) nm.style.color = on ? '#d4af37' : '#eef0f6';
    });
  }
  function selectPortraitStyle(v){
    const o = styleEl.querySelector('option[value="' + v + '"]'); if(!o) return;
    styleEl.value = v;
    styleEl.dispatchEvent(new Event('change', { bubbles: true }));
    refreshStyleTrigger();
    markActiveCard(v);
    refreshPortraitFoot();
    if(window.__portraitHasPhoto && portraitOptsVisible()) showPortraitWork(true);
  }
  /* صورة المستخدم تصير وجه «قبل» في الحلقة وبطاقة «قبل» */
  function setPortraitBeforeFace(dataUrl){
    const c = document.querySelector('#portraitStyleHero .pstyleHeroC img'); if(c) c.src = dataUrl;
    const b = styleCardsGrid && styleCardsGrid.querySelector('[data-pstyle-before] img'); if(b) b.src = dataUrl;
  }
  function renderPortraitStyleCards(){
    if(!styleCardsGrid || !styleEl) return;
    ensurePsheetChrome();
    const favs = getFavs();
    const opts = pstyleOpts().filter((o) => pstyleFilter === 'all' || pstyleGroupOf(o) === pstyleFilter);
    /* v-psub-ar-only: سطر العدّاد صار مفتاح ترجمة لكل اللغات بدل عربي/إنجليزي فقط.
       ملاحظة: t المحلية في هذا الملف تعرف عربي/إنجليزي فقط وتحجب المترجم
       العام — نستدعي window.t (مترجم اللغات الـ14) صراحةً. */
    if(styleSheetCount){
      const __gt = (typeof window !== 'undefined' && typeof window.t === 'function') ? window.t : null;
      const __cntSuffix = (__gt && __gt('psheetCountSuffix') !== 'psheetCountSuffix') ? __gt('psheetCountSuffix') : (pstyleLang().startsWith('en') ? 'styles — same face, every style' : 'ستايلًا — نفس وجهك بكل ستايل');
      styleSheetCount.textContent = opts.length + ' ' + __cntSuffix;
    }
    styleCardsGrid.innerHTML = '';
    /* بطاقة «قبل»: الوجه المرجعي الذي تحوّل إلى كل البطاقات — Before → كل الأنماط */
    (function(){
      const bc = document.createElement('div'); bc.className = 'pstyleCard pstyleBefore'; bc.setAttribute('data-pstyle-before', '1');
      bc.style.cssText = 'border-radius:14px; overflow:hidden; background:#17171b; border:1px solid var(--border,#2a2a30);';
      const w = document.createElement('div'); w.style.cssText = 'position:relative; aspect-ratio:3/4; background:linear-gradient(160deg,#23232a,#101014);';
      const im = document.createElement('img'); im.src = window.__portraitPhotoUrl || 'assets/portrait/before.webp?v=2'; im.alt = ''; im.loading = 'eager';
      im.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; object-fit:cover;'; im.onerror = function(){ im.remove(); };
      const tag = document.createElement('div'); tag.textContent = gt('psheetBefore', 'قبل', 'Before'); tag.setAttribute('data-pstyle-before-tag', '1');
      tag.style.cssText = 'position:absolute; top:6px; inset-inline-start:7px; padding:3px 9px; border-radius:999px; background:#d4af37; color:#141414; font-weight:800; font-size:11.5px;';
      /* v-photo-only (المالك ١٧ أكتوبر: «انماط الصور والاستايل والازياء… اي صوره تحتها احذفها نهائي»): البطاقة صورتها وحدها —
         شارة «قبل» فوق الصورة تكفي، فلا شريط عنوان ووصف تحتها. */
      w.appendChild(im); w.appendChild(tag); bc.appendChild(w);
      styleCardsGrid.appendChild(bc);
    })();
    opts.forEach((opt) => {
      const v = opt.value;
      const active = v === styleEl.value;
      const title = optLabel(opt).trim();
      const card = document.createElement('div');
      card.setAttribute('data-pstyle-card', v); card.className = 'pstyleCard' + (active ? ' on' : ''); card.tabIndex = 0;
      card.style.cssText = 'border-radius:14px; overflow:hidden; cursor:pointer; background:#17171b;' +
        (active ? ' border:2px solid #d4af37; box-shadow:0 0 14px rgba(212,175,55,.3);' : ' border:1px solid var(--border,#2a2a30);');
      const imgWrap = document.createElement('div');
      imgWrap.style.cssText = 'position:relative; aspect-ratio:3/4; background:linear-gradient(160deg,#23232a,#101014); display:flex; align-items:center; justify-content:center;';
      // بلا صورة: شارة صغيرة بحلقة ذهبية — لا إيموجي عملاق يوحي بالألعاب.
      const emoji = document.createElement('div');
      emoji.textContent = (title.match(/^\S+/) || [''])[0];
      emoji.style.cssText = 'width:54px; height:54px; border-radius:50%; border:1px solid rgba(212,175,55,.4); background:rgba(212,175,55,.06); display:flex; align-items:center; justify-content:center; font-size:22px;';
      const img = document.createElement('img');
      img.src = pstyleImg(v);
      img.alt = title; img.loading = 'lazy';
      img.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; object-fit:cover;';
      img.onerror = function(){ img.remove(); };
      imgWrap.appendChild(emoji); imgWrap.appendChild(img);
      if(favs.includes(v)){
        const star = document.createElement('div'); star.textContent = '⭐';
        star.style.cssText = 'position:absolute; top:6px; inset-inline-end:7px; font-size:14px;';
        imgWrap.appendChild(star);
      }
      {
        const tick = document.createElement('div'); tick.textContent = '✓'; tick.setAttribute('data-pstyle-tick', '1');
        tick.style.cssText = 'position:absolute; top:6px; inset-inline-start:7px; width:22px; height:22px; border-radius:50%; background:#d4af37; color:#141414; font-weight:800; font-size:14px; display:' + (active ? 'flex' : 'none') + '; align-items:center; justify-content:center;';
        imgWrap.appendChild(tick);
      }
      /* v-photo-only: اسم النمط نصّ فوق أسفل الصورة بتدرّج — لا شريط تحتها ولا وصف ولا اسم إنجليزيّ. */
      const info = document.createElement('div');
      info.style.cssText = 'position:absolute; inset:auto 0 0 0; padding:22px 8px 8px; text-align:center; pointer-events:none; background:linear-gradient(0deg,rgba(0,0,0,.85),rgba(0,0,0,0));';
      const nameEl = document.createElement('div');
      nameEl.textContent = noFlag(title); nameEl.setAttribute('data-pstyle-name', '1'); /* v-no-flag */
      nameEl.style.cssText = 'font-size:12.5px; font-weight:700; line-height:1.3; text-shadow:0 1px 3px rgba(0,0,0,.9); color:' + (active ? '#d4af37' : '#eef0f6') + ';';
      info.appendChild(nameEl); imgWrap.appendChild(info);
      card.appendChild(imgWrap);
      card.onclick = function(){ selectPortraitStyle(v); };
      styleCardsGrid.appendChild(card);
    });
  }
  if(styleTrigger) styleTrigger.onclick = function(){ renderPortraitStyleCards(); if(styleSheet) styleSheet.style.display = 'flex'; };
  if(styleSheetClose) styleSheetClose.onclick = function(){ styleSheet.style.display = 'none'; };
  refreshStyleTrigger();
  function refreshStarIcon(){
    if(!favStarBtn || !styleEl) return;
    const favs = getFavs();
    favStarBtn.textContent = favs.includes(styleEl.value) ? '⭐' : '☆';
  }
  if(favStarBtn){
    favStarBtn.onclick = () => {
      const val = styleEl.value;
      let favs = getFavs();
      if(favs.includes(val)){ favs = favs.filter((v) => v !== val); }
      else { favs.push(val); }
      setFavs(favs);
      refreshFavGroup();
      refreshStarIcon();
      renderPortraitStyleCards(); // شارة ⭐ وترتيب المفضلة أولًا
    };
  }
  if(styleEl){
    styleEl.addEventListener('change', refreshStarIcon);
    styleEl.addEventListener('change', refreshStyleTrigger);
    refreshFavGroup();
    refreshStarIcon();
    refreshStyleTrigger();
    /* v-ptrigger-lang: إعادة الرسم بعد وصول ملف اللغة الكسول */
    setTimeout(refreshStyleTrigger, 1800);
    setTimeout(refreshStyleTrigger, 4000);
  }
  if(styleEl && backdropWrap){
    styleEl.addEventListener('change', () => {
      backdropWrap.style.display = (styleEl.value === 'removebg') ? 'block' : 'none';
      if(beautifyWrap) beautifyWrap.style.display = (styleEl.value === 'beautify') ? 'block' : 'none';
      const ageWrap = $('#portraitAgeWrap');
      if(ageWrap) ageWrap.style.display = (styleEl.value === 'ageshift') ? 'block' : 'none';
      const hairWrap = $('#portraitHairWrap');
      if(hairWrap) hairWrap.style.display = (styleEl.value === 'hairstyle') ? 'block' : 'none';
      const adWrap = $('#portraitAdWrap');
      if(adWrap) adWrap.style.display = (styleEl.value === 'adposter') ? 'block' : 'none';
      const celebWrap = $('#portraitCelebWrap');
      if(celebWrap) celebWrap.style.display = (styleEl.value === 'celebtoon') ? 'block' : 'none';
      const removeWrap = $('#portraitRemoveWrap');
      if(removeWrap) removeWrap.style.display = (styleEl.value === 'objectremove') ? 'block' : 'none';
      const outfitWrap = $('#portraitOutfitWrap');
      if(outfitWrap) outfitWrap.style.display = (styleEl.value === 'outfit') ? 'block' : 'none';
      const profWrap = $('#portraitProfWrap');
      if(profWrap) profWrap.style.display = (styleEl.value === 'profession') ? 'block' : 'none';
      const eraWrap = $('#portraitEraWrap');
      if(eraWrap) eraWrap.style.display = (styleEl.value === 'timeshift') ? 'block' : 'none';
      const multiWrapEl = $('#portraitMultiWrap');
      const isFamily = (styleEl.value === 'familystyle');
      const isMerge = (styleEl.value === 'merge2');
      if(multiWrapEl) multiWrapEl.style.display = (isFamily || isMerge) ? 'block' : 'none';
      const multiLabelEl = $('#portraitMultiLabel');
      if(multiLabelEl) multiLabelEl.setAttribute('data-i18n', isMerge ? 'portraitMultiLabelMerge' : 'portraitMultiLabelFamily');
      if(multiLabelEl && typeof t === 'function') multiLabelEl.textContent = isMerge ? t('portraitMultiLabelMerge') : t('portraitMultiLabelFamily');
    });
  }
  const statusEl = $('#portraitStyleStatus');
  const resultEl = $('#portraitStyleResult');
  const downloadEl = $('#portraitStyleDownloadLink');
  const compareWrap = $('#portraitCompareWrap');
  const compareBefore = $('#portraitCompareBefore');
  const compareAfterWrap = $('#portraitCompareAfterWrap');
  const shareBtn2 = $('#portraitShareBtn');
  if(shareBtn2){
    /* v-img-save-universal: مشاركة عبر المسار الموحّد (جسر التطبيق → ورقة النظام → رابط سيرفر + واتساب) */
    shareBtn2.onclick = () => {
      const src = (resultEl && resultEl.src) || '';
      const nm = /gif/i.test(src.slice(0, 20)) || (downloadEl && /\.gif$/i.test(downloadEl.getAttribute('download') || '')) ? 'omran-avatar.gif' : 'omran-portrait-style.png';
      /* v-share-next: الـGIF عبر مسار الملفّات — مسار الصور يحوّله JPEG (لقطة ثابتة) */
      if(nm === 'omran-avatar.gif' && typeof window.omranShareMedia === 'function'){ window.omranShareMedia({ src: (downloadEl && downloadEl.getAttribute('href')) || src, name: nm, kind: 'file' }); return; }
      if(typeof window.omranSaveImage === 'function'){ window.omranSaveImage(src, nm, 'share'); return; }
      try{ if(downloadEl) downloadEl.click(); }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-12-studios:1392'); /* guard-ok — fallback */ }
    };
  }
  if(downloadEl){
    /* التحميل على الجوال/الأغلفة يمرّ بالمسار الموحّد؛ الكمبيوتر يبقى تنزيلًا مباشرًا */
    downloadEl.addEventListener('click', (ev) => {
      try{
        /* v-audit-shell (cli-ui-shell-2): الحافظ الموحّد (app-05-save-media، التقاط على document) سبقنا بنقرة المستخدم ونادى omranSaveMedia —
           كان هذا ينادي omranSaveImage فوقه: رفعتان وورقتان للنقرة الواحدة على متصفّح الجوّال. */
        if(ev.defaultPrevented) return;
        const mobile = (typeof omranMobileUA === 'function' && omranMobileUA()) || (typeof omranLikelyApp === 'function' && omranLikelyApp());
        if(!mobile || typeof window.omranSaveImage !== 'function') return;
        ev.preventDefault(); ev.stopPropagation();
        window.omranSaveImage(downloadEl.href, downloadEl.getAttribute('download') || 'omran-portrait-style.png', 'save');
      }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-12-studios:1406'); /* guard-ok — يسقط للتنزيل العادي */ }
    });
  }
  /* v-compare-drag (طلب المالك ٢١ سبتمبر: «تحسّن طريقة السحب» بعد استعادة شريط قبل/بعد): السحب صار
     مباشرة على الصورة نفسها بمقبض دائريّ واضح فوق الخطّ الفاصل — بدل عنصر <input type=range> منفصل
     تحت الصورة (v-no-slider القديم أخفاه بلا بديل، فبدا الشريط معطوبًا رغم بقاء صندوق المقارنة ظاهرًا).
     Pointer Events توحّد الفأرة واللمس بمستمع واحد؛ setPointerCapture يبقي السحب متصلًا حتى خارج حدود
     الصورة، وtouch-action:none على الحاوية (تحت) يمنع تحويل السحب الأفقي إلى تمرير الصفحة على الجوال
     (نفس عطب v-slider-touch القديم لكن بجذر مختلف — الحاوية لا عنصر input). النقر في أيّ نقطة من
     الصورة يقفز الفاصل إليها فورًا (نمط مقارنة الصور المعتاد)، لا يقتصر على سحب المقبض فقط. */
  let comparePct = 100;
  /* v-pcompare-box (تدقيق ١٨ أكتوبر + أمر المالك ٢٠ أكتوبر، الدفعة ٤: «قبل» و«بعد» معكوسة وصورة «بعد» مزاحة عن الأصل): عرض الطبقة كان يتغيّر
     وعرض النتيجة يُقاس بالبكسل من عرض الإطار — والإطار مخفيّ تحت مشهد الانتظار لحظة القياس فيرجع ٠، فتأخذ النتيجة عرضها الطبيعيّ يسارًا والأصل موسَّط.
     الطبقة الآن بملء الإطار وتُقصّ بـclip-path، والصورتان contain في الصندوق نفسه (partials-core) — لا قياس ولا مستمع resize. */
  function setComparePct(pct){
    comparePct = Math.max(0, Math.min(100, pct));
    if(compareAfterWrap) compareAfterWrap.style.clipPath = 'inset(0 ' + (100 - comparePct) + '% 0 0)';
    const divider = $('#portraitCompareDivider');
    if(divider) divider.style.left = comparePct + '%';
  }
  let __compareDragging = false;
  function comparePctFromEvent(ev){
    const rect = compareWrap.getBoundingClientRect();
    if(!rect.width) return comparePct;
    return ((ev.clientX - rect.left) / rect.width) * 100;
  }
  if(compareWrap){
    compareWrap.style.touchAction = 'none';
    compareWrap.style.cursor = 'ew-resize';
    compareWrap.addEventListener('pointerdown', (ev) => {
      __compareDragging = true;
      try{ compareWrap.setPointerCapture(ev.pointerId); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:1437'); /* guard-ok — بعض المتصفحات القديمة */ }
      setComparePct(comparePctFromEvent(ev));
      ev.preventDefault();
    });
    compareWrap.addEventListener('pointermove', (ev) => { if(__compareDragging) setComparePct(comparePctFromEvent(ev)); });
    ['pointerup', 'pointercancel'].forEach((evt) => compareWrap.addEventListener(evt, () => { __compareDragging = false; }));
  }
  if(!modal || !btnOpen) return;

  function isEn(){ return localStorage.getItem('aiapp_lang') === 'en'; }
  function bT(a,e){ return (typeof window!=='undefined'&&window.__bT) ? window.__bT(a,e) : (isEn()?e:a); }
  function t(key){
    /* v-global-first: المترجم العام (الـ14 لغة) أولًا — المحلي يعرف عربي/إنجليزي فقط */
    try{ if(typeof window.t === 'function' && window.t !== t){ const g = window.t(key); if(g && g !== key) return g; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:1450'); /* لم يجهز بعد */ }
    const dict = (typeof I18N !== 'undefined') ? I18N[bT('ar','en')] : null;
    return (dict && dict[key]) || key;
  }
  function setStatus(text){
    statusEl.style.display = text ? 'block' : 'none';
    statusEl.textContent = text || '';
  }

  let selectedBase64 = '';
  let selectedMime = 'image/jpeg';

  btnOpen.onclick = () => {
    /* v-psheet-only: الواجهة الخارجية حُذفت — المعرض يفتح مباشرة */
    modal.style.display = 'none';
    /* المعرض كان ابن النافذة الأم المخفية فلا يُرسم — يُنقل إلى body مرة واحدة */
    if(styleSheet && styleSheet.parentElement !== document.body) document.body.appendChild(styleSheet);
    try{ renderPortraitStyleCards(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:1467'); /* guard-ok — cosmetic */ }
    if(styleSheet) styleSheet.style.display = 'flex';
    closeHeaderMenu();
  };
  btnClose.onclick = () => { modal.style.display = 'none'; };
  modal.addEventListener('click', (e) => { if(e.target === modal) modal.style.display = 'none'; });

  if(fileBtn) fileBtn.onclick = () => fileInput.click();

  fileInput.onchange = () => {
    const file = fileInput.files && fileInput.files[0];
    if(!file) return;
    selectedMime = 'image/jpeg';
    if(fileNameEl) fileNameEl.textContent = file.name;
    __compressImg(file, function(dataUrl){
      if(!dataUrl){ selectedBase64 = ''; sourcePreview.style.display = 'none'; return; }
      selectedBase64 = dataUrl.split(',')[1] || '';
      sourcePreview.src = dataUrl;
      sourcePreview.style.display = 'block';
      window.__portraitHasPhoto = true; window.__portraitPhotoUrl = dataUrl;
      try{ setPortraitBeforeFace(dataUrl); refreshPortraitFoot(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:1487'); /* guard-ok — cosmetic */ }
      if(window.__portraitAutoRun){
        window.__portraitAutoRun = false;
        showPortraitWork(true);
        if(!portraitOptsVisible()) btnGenerate.onclick();
      }
    });
  };

  /* v-merge-scope-fix (لقطة المالك ٢١ سبتمبر: «extraImagesB64 is not defined» عند رفع صورة الشخص
     الثاني لِـ«دمج صورتين»): هذه الكتلة (صور familystyle/merge2 الإضافية) كانت بالخطأ داخل نطاق
     («AI Interior Design») لا هنا — extraImagesB64 هناك محلّي لتلك الدالّة المغلقة، فلا يراه سطر
     الإرسال هنا (btnGenerate.onclick أدناه)، ما يرمي ReferenceError عند التوليد. المعرّفات
     #portraitMulti* تخصّ أنماط الصور فقط؛ styleEl هنا هو portraitStyleSelect الصحيح (كان في
     مكانها القديم styleEl الأزياء الداخلية، فمقارنة 'merge2' لا تتحقّق أبدًا هناك). */
  let extraImagesB64 = [];
  /* v-audit-studcli (cli-studios-2) + v-audit-stud2 (srv-studios-2-5): الصور الإضافيّة كانت تُقرأ بـreadAsDataURL بحجمها الأصليّ
     (صورة كاميرا ٣ م.ب تكفي لتجاوز حدّ الاستضافة ٤٫٥ م.ب فيُرفض الطلب بـ٤١٣) وبلا تحويل HEIC، والقراءة غير متزامنة فكان «حوّلها»
     قبل اكتمالها يرسل extraImages: [] فيخترع النموذج الشخص الثاني. الآن تمرّ كلّ واحدة بـ__compressImg(…, 1024) كالصورة الرئيسيّة،
     بترتيبها، و«حوّلها» ينتظر اكتمال الدفعة (extraReady) ثمّ يرفض الإرسال بلا صورة إضافيّة؛ ودفعة أحدث تُلغي ما لم يكتمل من سابقتها. */
  let extraReady = Promise.resolve();
  let extraBatch = 0;
  const multiFileInput = $('#portraitMultiFileInput');
  const multiFileBtn = $('#portraitMultiFileBtn');
  const multiPreviewWrap = $('#portraitMultiPreviewWrap');
  if(multiFileBtn) multiFileBtn.onclick = () => multiFileInput.click();
  if(multiFileInput){
    multiFileInput.onchange = () => {
      const maxCount = (styleEl.value === 'merge2') ? 1 : 3;
      const files = Array.from(multiFileInput.files || []).slice(0, maxCount);
      const batch = ++extraBatch;
      const slots = [];
      extraImagesB64 = [];
      if(multiPreviewWrap) multiPreviewWrap.innerHTML = '';
      extraReady = Promise.all(files.map((file, i) => new Promise((done) => {
        __compressImg(file, (dataUrl) => {
          if(batch === extraBatch && dataUrl){
            slots[i] = { base64: dataUrl.split(',')[1] || '', mime: 'image/jpeg' };
            if(multiPreviewWrap){
              const img = document.createElement('img');
              img.src = dataUrl;
              img.style.cssText = 'width:56px; height:56px; object-fit:cover; border-radius:8px;';
              multiPreviewWrap.appendChild(img);
            }
          }
          done();
        }, 1024);
      }))).then(() => { if(batch === extraBatch) extraImagesB64 = slots.filter(Boolean); });
    };
  }

  /* v-pstyle-variety (المالك: «شكل واحد… حتى لو اخترت 1 او 2… اريد في كل شخصيه على الاقل 100 شكل»): عدّاد لكلّ نمط (وحقبة/مهنة)
     يُرسَل مع كلّ توليد، والخادم يحوّله إلى شكل من ≥١٠٠ للنمط لا يتكرّر حتّى تنفد (api/_lib/portrait-variety.js). يبدأ من رقم
     عشوائيّ لكلّ جهاز فلا يرى الجميع الشكل نفسه أوّلًا، ويتقدّم عند الإرسال فتعطي الضغطة التالية شكلًا آخر — كعدّاد الأزياء. */
  const PS_VARIANT_KEY = 'aiapp_portrait_variant';
  function psNextVariant(k){
    let map = {};
    try{ map = JSON.parse(localStorage.getItem(PS_VARIANT_KEY) || '{}') || {}; }catch(e){ map = {}; }
    let n = Number(map[k]);
    if(!Number.isSafeInteger(n) || n < 0) n = Math.floor(Math.random() * 100000);
    map[k] = n + 1;
    try{ localStorage.setItem(PS_VARIANT_KEY, JSON.stringify(map)); }catch(e){ __swallow(e, 'portrait:variant'); }
    return n;
  }
  function psVariantKey(){
    const v = styleEl.value;
    if(v === 'timeshift' && $('#portraitEraSelect')) return v + ':' + $('#portraitEraSelect').value;
    if(v === 'profession' && $('#portraitProfSelect')) return v + ':' + $('#portraitProfSelect').value;
    return v;
  }
  // «التصميم رقم ٣٧ من ٣٦٠ لهذا النمط» — النصّ القائم fxDesignNo بالـ١٤ لغة؛ فارغ لخادم قديم أو تعديل أمين بلا الحقل.
  function psLookLine(d){
    if(!d || !(d.n > 0) || !(d.total > 0)) return '';
    const tpl = t('fxDesignNo');
    return (tpl && tpl !== 'fxDesignNo' ? tpl : 'Design {n} of {total}').replace('{n}', d.n).replace('{total}', d.total);
  }

  btnGenerate.onclick = async () => {
    if(!selectedBase64){
      setStatus(t('portraitNeedImage'));
      return;
    }
    const token = (typeof authGet === 'function') ? authGet('aiapp_auth_token') : null;
    if(!token){
      setStatus(t('portraitNeedLogin'));
      return;
    }
    /* v-audit-stud2 (srv-studios-2-5): الدمج والعائلي بلا صورة إضافيّة مقروءة = نصّ خانة الرفع نفسه، بلا طلب */
    const multiStyle = styleEl.value === 'merge2' || styleEl.value === 'familystyle';
    if(multiStyle) await extraReady; /* v-audit-studcli: الصور الإضافيّة مصغّرة وكاملة قبل الفحص والإرسال */
    if(multiStyle && !extraImagesB64.length){
      setStatus(t(styleEl.value === 'merge2' ? 'portraitMultiLabelMerge' : 'portraitMultiLabelFamily'));
      return;
    }

    btnGenerate.disabled = true;
    resultEl.style.display = 'none';
    if(compareWrap) compareWrap.style.display = 'none';
    downloadEl.style.display = 'none';
    if(shareBtn2) shareBtn2.style.display = 'none';
    setStatus(t('portraitGenerating'));

    try{
      const res = await fetch('/api/portrait-style', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: selectedBase64, mimeType: selectedMime, style: styleEl.value, backdrop: (backdropEl ? backdropEl.value : ''), beautify: (styleEl.value === 'beautify') ? { skin: !!(beautifySkinEl && beautifySkinEl.checked), light: !!(beautifyLightEl && beautifyLightEl.checked), teeth: !!(beautifyTeethEl && beautifyTeethEl.checked) } : null, ageTarget: (styleEl.value === 'ageshift' && $('#portraitAgeSelect')) ? $('#portraitAgeSelect').value : '', hairStyle: (styleEl.value === 'hairstyle' && $('#portraitHairSelect')) ? $('#portraitHairSelect').value : '', adText: (styleEl.value === 'adposter' && $('#portraitAdTextInput')) ? $('#portraitAdTextInput').value : '', charName: (styleEl.value === 'celebtoon' && $('#portraitCelebInput')) ? $('#portraitCelebInput').value : '', removeText: (styleEl.value === 'objectremove' && $('#portraitRemoveInput')) ? $('#portraitRemoveInput').value : '', outfit: (styleEl.value === 'outfit' && $('#portraitOutfitSelect')) ? $('#portraitOutfitSelect').value : '', profession: (styleEl.value === 'profession' && $('#portraitProfSelect')) ? $('#portraitProfSelect').value : '', era: (styleEl.value === 'timeshift' && $('#portraitEraSelect')) ? $('#portraitEraSelect').value : '', extraImages: (styleEl.value === 'familystyle' || styleEl.value === 'merge2') ? extraImagesB64.map(function(x){ return x.base64; }) : [], variant: psNextVariant(psVariantKey()), token }),
      });
      const data = await __safeJson(res);
      if(!res.ok || data.error){
        if(data.error === 'auth_required'){ setStatus(t('portraitNeedLogin')); return; }
        if(data.error === 'daily_limit_reached'){ setStatus(t('portraitLimitReached')); return; }
        if(data.error === 'missing_extra_images'){ setStatus(t(styleEl.value === 'merge2' ? 'portraitMultiLabelMerge' : 'portraitMultiLabelFamily')); return; } /* v-audit-stud2 */
        throw new Error(data.error || 'unknown');
      }
      if(styleEl.value === 'avatargif' && Array.isArray(data.frames) && data.frames.length){
        setStatus(t('portraitBuildingGif'));
        const { FFmpeg } = await import('/ffmpeg/lib/index.js');
        const ffmpeg = new FFmpeg();
        await ffmpeg.load({
          coreURL: '/ffmpeg/core/ffmpeg-core.js',
          wasmURL: '/ffmpeg/core/ffmpeg-core.wasm',
          classWorkerURL: '/ffmpeg/lib/worker.js',
        });
        for(let i = 0; i < data.frames.length; i++){
          const bin = atob(data.frames[i]);
          const bytes = new Uint8Array(bin.length);
          for(let j = 0; j < bin.length; j++){ bytes[j] = bin.charCodeAt(j); }
          await ffmpeg.writeFile('f' + i + '.png', bytes);
        }
        await ffmpeg.exec(['-framerate', '2', '-i', 'f%d.png', '-vf', 'fps=6,scale=480:-1:flags=lanczos', '-loop', '0', 'avatar.gif']);
        const gifData = await ffmpeg.readFile('avatar.gif');
        const gifBlob = new Blob([gifData.buffer], { type: 'image/gif' });
        const gifUrl = URL.createObjectURL(gifBlob);
        resultEl.src = gifUrl;
        resultEl.style.display = 'block';
        if(compareWrap) compareWrap.style.display = 'none';
        downloadEl.href = gifUrl;
        downloadEl.setAttribute('download', 'omran-avatar.gif');
        downloadEl.style.display = 'block';
        if(shareBtn2) shareBtn2.style.display = 'block'; /* v-share-next: الأفاتار المتحرّك يُشارَك أيضًا (ملفًّا ليبقى متحرّكًا — انظر onclick) */
        setStatus(t('portraitDone'));
      } else {
        const dataUrl = 'data:' + (data.mimeType || 'image/png') + ';base64,' + data.imageBase64;
        resultEl.src = dataUrl;
        resultEl.style.display = 'block';
        if(compareWrap && compareBefore){
          compareBefore.src = 'data:' + selectedMime + ';base64,' + selectedBase64;
          compareWrap.style.display = 'block';
          setComparePct(100);
        }
        downloadEl.href = dataUrl;
        downloadEl.setAttribute('download', 'omran-portrait-style.png');
        downloadEl.style.display = 'block';
        if(shareBtn2) shareBtn2.style.display = 'block';
        const lookLine = psLookLine(data.look); /* v-pstyle-variety */
        setStatus(t('portraitDone') + (lookLine ? ' · ' + lookLine : ''));
      }
    } catch(e){
      setStatus(stud2ErrText(e, bT('❌ خطأ: ','❌ Error: '))); /* v-audit-stud2 (srv-studios-2-8) + v-audit-studcli (cli-studios-4) */
    } finally {
      btnGenerate.disabled = false;
    }
  };
})();

/* ---------- 👗 AI Fashion Design (Gemini image, server-side owner key) ---------- */
(function(){
  const modal = $('#fashionAiModal');
  const btnOpen = $('#btnFashionAI');
  const btnClose = $('#fashionAiCloseBtn');
  const btnGenerate = $('#fashionAiGenerateBtn');
  const tabImage = $('#fashionAiTabImage');
  const tabText = $('#fashionAiTabText');
  const imagePane = $('#fashionAiImagePane');
  const textPane = $('#fashionAiTextPane');
  const fileInput = $('#fashionAiFileInput');
  const fileBtn = $('#fashionAiFileBtn');
  const fileNameEl = $('#fashionAiFileName');
  const sourcePreview = $('#fashionAiSourcePreview');
  const descriptionEl = $('#fashionAiDescription');
  const styleEl = $('#fashionAiStyle');
  const statusEl = $('#fashionAiStatus');
  const resultEl = $('#fashionAiResult');
  const downloadEl = $('#fashionAiDownloadLink');
  const resultWrap = $('#fashionAiResultWrap');
  const beforeWrap = $('#fashionAiBeforeWrap');
  const beforeImg = $('#fashionAiBeforeImg');
  const favSaveBtn = $('#fashionAiFavoriteSaveBtn');
  /* v-fashion-result-inplace (المالك ١١ أكتوبر بلقطة: «الصورة بعد ما تخلص تنزل تحت — أريدها تكون ثابتة نفس المكان»): النتيجة
     كانت تحت زرّ «صمم» في آخر النموذج، ومشهد التوليد أعلاه مكان مربّع الرفع — فينتهي التوليد والعين في مكان والنتيجة في
     آخر. العقد نفسها (بمستمعيها وصفّ التعديل داخلها) تُنقل إلى قبل لوح الصورة: المكان الذي كان فيه المشهد، وبعرضه (٧٦٠). */
  const FX_RESULT_STYLE = { maxWidth: '760px', marginInline: 'auto' };
  (function(){
    try{
      const pane = $('#fashionAiImagePane');
      if(!pane || !pane.parentNode || !resultWrap) return;
      [resultWrap, document.getElementById('fxTry'), downloadEl, favSaveBtn].forEach((n) => {
        if(!n) return;
        pane.parentNode.insertBefore(n, pane);
        Object.assign(n.style, FX_RESULT_STYLE);
      });
    }catch(e){ __swallow(e, 'fashion:result-inplace'); }
  })();
  /* «ثابتة نفس المكان»: النتيجة الطوليّة بعرض المشهد أطول من الشاشة (٧٦٠×١٠١٣) فتنقصّ وتقفز الصفحة إليها — عرض الحاوية
     يُحدّ بنسبة الصورة حتى يدخل ارتفاعها في FX_RESULT_VH من الشاشة. الصورة تبقى width:100% من حاويتها فشريط «قبل/بعد»
     وصفّ التعديل على حالهما. على الجوّال الحدّ أوسع من الشاشة للصور ٣:٤ فلا يتغيّر شيء. */
  const FX_RESULT_VH = 0.7;
  function fxFitResult(){
    try{
      if(!resultWrap || !resultEl.naturalWidth || !resultEl.naturalHeight) return;
      const maxH = Math.round(window.innerHeight * FX_RESULT_VH);
      resultWrap.style.maxWidth = Math.min(760, Math.round(maxH * resultEl.naturalWidth / resultEl.naturalHeight)) + 'px';
    }catch(e){ __swallow(e, 'fashion:result-fit'); }
  }
  if(resultEl){ resultEl.addEventListener('load', fxFitResult); window.addEventListener('resize', fxFitResult); }
  /* الحاوية مخفيّة لحظة عرض النتيجة (المشهد ما زال مكانها حتى المسح التالي) فكلّ قياس أو تمرير تلك اللحظة لا يفعل شيئًا —
     نتبع ظهورها وتغيّر مقاسها: صورة «قبل» (عرضها بالبكسل = عرض الحاوية، وكان يُقاس مرّة) تتبعه، والتمرير المؤجَّل إلى
     النتيجة يُنفَّذ حين تظهر فعلًا (لمن نزّل الصفحة أثناء الانتظار؛ ومن بقي عند المشهد لا يتحرّك عنده شيء). */
  let fxRevealPending = false;
  function fxRevealResult(){
    try{ resultEl.scrollIntoView({ behavior:'smooth', block:'nearest' }); }catch(err){ __swallow(err, 'fashion:scroll'); }
  }
  /* v-fashion-compare-rtl (المالك ١١ أكتوبر: «أصلحه»): شريط «قبل/بعد» في الواجهة العربيّة كان يعرض جزءًا مزاحًا من صورة «قبل»
     — الصورة أعرض من طبقتها المقصوصة فتفيض يسارًا في RTL وتبدأ من حافّة الطبقة اليمنى لا اليسرى؛ الطبقة LTR دائمًا.
     وكانت الطبقة بارتفاع الحاوية كلّها (height:100%) والحاوية تضمّ صفّ التعديل تحت الصورة — فتغطّي زرّه؛ ارتفاعها الآن
     ارتفاع الصورة وحدها، فتنطبق «قبل» على «بعد» بالضبط ويبقى الصفّ ظاهرًا. */
  if(beforeWrap) beforeWrap.style.direction = 'ltr';
  function fxSyncBefore(){
    if(!resultWrap.clientWidth) return false;
    beforeImg.style.width = resultWrap.clientWidth + 'px';
    if(beforeWrap && resultEl.clientHeight) beforeWrap.style.height = resultEl.clientHeight + 'px';
    return true;
  }
  if(resultWrap && beforeImg && typeof ResizeObserver === 'function'){
    try{
      new ResizeObserver(() => {
        if(!fxSyncBefore()) return;
        if(fxRevealPending){ fxRevealPending = false; fxRevealResult(); }
      }).observe(resultWrap);
    }catch(e){ __swallow(e, 'fashion:before-sync'); }
  }
  const favoritesBtn = $('#fashionAiFavoritesBtn');
  const favoritesPanel = $('#fashionAiFavoritesPanel');
  const profileHeightEl = $('#fashionProfileHeight');
  const profileWeightEl = $('#fashionProfileWeight');
  const profileSkinEl = $('#fashionProfileSkin');
  const profileHairEl = $('#fashionProfileHair');
  const profileSaveBtn = $('#fashionProfileSaveBtn');
  const occasionEl = $('#fashionAiOccasion');
  const seasonEl = $('#fashionAiSeason');
  const suggestBtn = $('#fashionAiSuggestBtn');
  const suggestionsEl = $('#fashionAiSuggestions');
  const multiAngleEl = $('#fashionAiMultiAngle');
  const compareChecksEl = $('#fashionAiCompareChecks');
  const compareBtn = $('#fashionAiCompareBtn');
  const compareStatusEl = $('#fashionAiCompareStatus');
  const compareResultsEl = $('#fashionAiCompareResults');
  if(!modal || !btnOpen) return;

  function isEn(){ return localStorage.getItem('aiapp_lang') === 'en'; }
  function bT(a,e){ return (typeof window!=='undefined'&&window.__bT) ? window.__bT(a,e) : (isEn()?e:a); }
  /* v-look-labels: خيارات اللوكات القديمة نصها عربي مع data-en — غير العربي
     والأردو يأخذ الإنجليزية (خيارات data-i18n تُترجم أصلًا فلا تُمس). */
  function optLabel(o){
    if(!o) return '';
    var l7 = lang7();
    /* v651: كانت كلّ لغة غير ar/ur ترى الإنجليزيّة، والأردو ترث العربيّة. */
    if(l7 !== 'ar' && !o.hasAttribute('data-i18n')){
      var de = o.getAttribute('data-en');
      if(de) return (typeof window.__bT === 'function') ? window.__bT((o.textContent||'').trim(), String(de).trim()) : de;
    }
    return o.textContent;
  }
  function lang7(){ return (typeof currentLang === 'function') ? currentLang() : (localStorage.getItem('aiapp_lang') || 'ar'); }
  function t(key){
    const dict = (typeof window.__i18nDict === 'function') ? window.__i18nDict(lang7()) : ((typeof I18N !== 'undefined') ? I18N[lang7()] : null);
    return (dict && dict[key]) || key;
  }
  function setStatus(text){
    statusEl.style.display = text ? 'block' : 'none';
    statusEl.textContent = text || '';
  }

  /* ---- v-fashion-thumb-cards: بطاقات الأنماط المصوّرة ----
     نماذج مولّدة بمحرّكنا (أصول ثابتة assets/fashion/looks/<style>.webp) بدل
     سلكت نصّي. تتزامن مع #fashionAiStyle المخفي فكل الأسلاك الخلفية كما هي،
     وإن غابت صورة يبقى تدرّج أنيق مع الاسم — لا بطاقة مكسورة. */
  const styleCardsEl = $('#fashionStyleCards');
  // v-fashion-genders: لكل فئة أنماطها وصورها — العباية نسائية فقط، والصور من
  // looks/<الفئة>/، وما لم يُولَّد بعد يسقط لصور النساء ثم للتدرّج الأنيق.
  // v-fashion-78: نسائي 36 · رجالي 24 · أطفال 18 — «٣٠-٥٠ كلام آخر».
  const GENDER_STYLES = {
    women: ['evening', 'formal', 'casual', 'abaya', 'wedding', 'traditional', 'kaftan', 'jalabiya', 'mukhawara', 'hijabchic', 'oldmoney', 'streetwear', 'sporty', 'winterlux', 'summer', 'office', 'cocktail', 'ballgown', 'boho', 'vintage', 'y2k', 'minimal', 'glam', 'leather', 'denim', 'pastel', 'monochrome', 'floral', 'velvet', 'silk', 'suitf', 'turkish', 'indian', 'princess', 'safari', 'preppy', 'artgown'],
    men: ['evening', 'formal', 'casual', 'wedding', 'traditional', 'bisht', 'oldmoney', 'streetwear', 'sporty', 'winterlux', 'summer', 'office', 'leather', 'denim', 'minimal', 'monochrome', 'vintage', 'smartcasual', 'threepiece', 'safari', 'preppy', 'athleisure', 'rockstar', 'moroccan'],
    kids: ['evening', 'formal', 'casual', 'wedding', 'traditional', 'sporty', 'winterlux', 'summer', 'school', 'denim', 'pastel', 'floral', 'streetwear', 'minimal', 'vintage', 'preppy', 'eidkids', 'princess'],
  };
  function currentGender(){
    try{ return (window.omranFashionExtras && window.omranFashionExtras().gender) || 'women'; }
    catch(e){ return 'women'; }
  }
  /* v-fashion-variety (المالك: «الديزينات واحده… الشكل واحد»): عدّاد لكلّ فئة×نمط يُرسَل مع كلّ توليد، والخادم
     يحوّله إلى تصميم من ≥١٠٠ للنمط لا يتكرّر حتّى تنفد (api/_lib/fashion-variety.js). يبدأ من رقم عشوائيّ لكلّ
     جهاز فلا يرى الجميع التصميم نفسه أوّلًا، ويتقدّم عند الإرسال فتعطي المحاولة التالية تصميمًا آخر. */
  let fxStyleManual = ''; /* v-fx-simple: نمط اختاره المستخدم بيده من المعرض */
  const FX_VARIANT_KEY = 'aiapp_fashion_variant';
  function fxNextVariant(styleVal){
    let map = {};
    try{ map = JSON.parse(localStorage.getItem(FX_VARIANT_KEY) || '{}') || {}; }catch(e){ map = {}; }
    const k = currentGender() + '|' + styleVal;
    let n = Number(map[k]);
    if(!Number.isSafeInteger(n) || n < 0) n = Math.floor(Math.random() * 100000);
    map[k] = n + 1;
    try{ localStorage.setItem(FX_VARIANT_KEY, JSON.stringify(map)); }catch(e){ __swallow(e, 'fashion:variant'); }
    return n;
  }
  // «التصميم رقم ٣٧ من ٢١٦ لهذا النمط» — من ردّ الخادم؛ فارغ لخادم قديم بلا الحقل.
  function fxDesignLine(d){
    if(!d || !(d.n > 0) || !(d.total > 0)) return '';
    const tpl = t('fxDesignNo');
    return (tpl && tpl !== 'fxDesignNo' ? tpl : 'Design {n} of {total}').replace('{n}', d.n).replace('{total}', d.total);
  }
  function lookImg(gender, value, alt){
    const img = document.createElement('img');
    img.alt = alt;
    img.loading = 'lazy';
    img.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; object-fit:cover;';
    /* v-art-defer: صفّ المقارنة يبني بطاقةً لكلّ نمط (نسائيّ ٣٦) داخل #fashionAiModal المغلق،
       فكانت ٣٦ صورة (٢٤ م.ب بكسلات) تُحمَّل عند كلّ إقلاع وهي غير مرئيّة. `eager` كان يتجاوز
       التأجيل، و`lazy` وحده لا ينفع داخل display:none (بلا صندوق تخطيط = بلا تقاطع). */
    const __src = 'assets/fashion/looks/' + gender + '/' + value + '.webp?v=4'; /* الوسم يكسر كاش العامل الخدمي والمتصفّح (يوم كامل بلا وسم) — v=4: v-fx-dedupe أعاد توليد ستّ صور بالمسار نفسه */
    if(window.__omranWhenSeen) window.__omranWhenSeen(img, function(){ img.src = __src; });
    else img.src = __src;
    img.onerror = function(){
      if(!img.__flat && gender === 'women'){ img.__flat = 1; img.src = 'assets/fashion/looks/' + value + '.webp'; } /* v-fx-gender-pics: الاحتياط صورة امرأة — لا لرجل أو طفل */
      else img.remove();
    };
    return img;
  }
  function fashionOptFor(v){
    return Array.prototype.find.call(styleEl.options, function(o){ return o.value === v; });
  }
  function openFashionPicker(){
    const g = currentGender();
    const list = GENDER_STYLES[g] || GENDER_STYLES.women;
    if(!window.omranPicker) return;
    window.omranPicker.open({
      title: bT('👗 أنماط الأزياء','👗 Fashion styles'),
      count: list.length + ' ' + ((typeof window.t === 'function' && window.t('pickerOptsPick') !== 'pickerOptsPick') ? window.t('pickerOptsPick') : (bT('نمطًا — اختر ما يناسبك','styles — pick yours'))),
      items: list.map(function(v){
        const opt = fashionOptFor(v);
        return opt && {
          v: v, title: optLabel(opt).trim(), active: v === styleEl.value,
          img: 'assets/fashion/looks/' + g + '/' + v + '.webp?v=4',
          img2: g === 'women' ? 'assets/fashion/looks/' + v + '.webp' : '',
        };
      }).filter(Boolean),
      onPick: function(v){ styleEl.value = v; fxStyleManual = v; renderStyleCards(); },
    });
  }
  function renderStyleCards(){
    if(!styleCardsEl || !styleEl) return;
    const g = currentGender();
    const list = GENDER_STYLES[g] || GENDER_STYLES.women;
    if(list.indexOf(styleEl.value) < 0) styleEl.value = list[0];
    // v-fashion-full-page: بطاقة مصغّرة «عرض الكل ›» تفتح معرضًا ملء الشاشة —
    // نفس نظام أنماط الصور بالضبط (طلب المالك: كل المنتقيات بحجم صفحة كاملة).
    styleCardsEl.style.display = 'block';
    styleCardsEl.innerHTML = '';
    const opt = fashionOptFor(styleEl.value);
    const trig = document.createElement('div');
    trig.id = 'fashionStyleTrigger';
    trig.style.cssText = 'display:flex; align-items:center; gap:10px; border:1px solid var(--border,#333); border-radius:12px; padding:8px 10px; cursor:pointer; background:var(--panel2,#101014);';
    const img = lookImg(g, styleEl.value, opt ? optLabel(opt) : '');
    /* v-fx-mukhawara: الصورة في صندوق ثابت يحمل التدرّج — نمط بلا صورة بعد (المخورة حتّى تُعتمد صورتها) كان يُزيل الصورة فتنكمش البطاقة ~٢٠ بكسل */
    const thumb = document.createElement('div');
    thumb.style.cssText = 'width:44px; height:58px; border-radius:8px; overflow:hidden; background:linear-gradient(160deg,#23232a,#101014); flex:none;';
    img.style.cssText = 'display:block; width:100%; height:100%; object-fit:cover;';
    thumb.appendChild(img);
    const info = document.createElement('div');
    info.style.cssText = 'flex:1; min-width:0;';
    const nm = document.createElement('div');
    nm.textContent = opt ? optLabel(opt) : '';
    nm.style.cssText = 'font-size:13.5px; font-weight:700;';
    const sub = document.createElement('div');
    sub.textContent = list.length + ' ' + ((typeof window.t === 'function' && window.t('pickerStylesForCategory') !== 'pickerStylesForCategory') ? window.t('pickerStylesForCategory') : (bT('نمطًا لهذه الفئة','styles for this category')));
    const __plus = t('fxStylesPlus'); /* v-fashion-variety: «أكثر من 100 تصميم لكل نمط» */
    if(__plus && __plus !== 'fxStylesPlus') sub.textContent += ' · ' + __plus;
    sub.style.cssText = 'font-size:11px; color:var(--muted,#999);';
    info.appendChild(nm); info.appendChild(sub);
    const all = document.createElement('span');
    all.textContent = (typeof window.t === 'function' && window.t('portraitStyleBrowseAll') !== 'portraitStyleBrowseAll') ? window.t('portraitStyleBrowseAll') : (bT('عرض الكل ›','Browse all ›'));
    all.style.cssText = 'color:#d4af37; font-size:12.5px; font-weight:700; flex:none;';
    trig.appendChild(thumb); trig.appendChild(info); trig.appendChild(all);
    trig.onclick = openFashionPicker;
    styleCardsEl.appendChild(trig);
  }
  renderStyleCards();
  // تبديل الفئة (نسائي/رجالي/أطفال) يعيد رسم البطاقات وصفّ المقارنة بصور الفئة.
  window.addEventListener('fashion-gender-change', function(){ renderStyleCards(); buildCompareChecks(); });

  /* v-fx-simple (تبسيط الأزياء): الخادم يبني التصميم من النمط («SPECIFIC DESIGN» من ≥١٠٠ للنمط) ثمّ يقول
     «مخصّص لـ{المناسبة}». فلمّا طُوي منتقي النمط تحت «خصّصها» صار افتراضه («سهرة» أوّل القائمة) يُطبَّق بصمت:
     مناسبة «كاجوال» + نمط «سهرة» = فستان سهرة لطلعة كاجوال. الآن المناسبة الظاهرة تختار النمط المطابق لها
     في الفئة الحاليّة، والنمط الذي يختاره المستخدم بيده من المعرض يغلب (آخر فعل يغلب).
     v-fx-occ-look (المالك ٢٥ أكتوبر: «الصور لي ماتطابق الشي الي اخترته»): للرجال والأطفال النمط هو ما في صورة بطاقة المناسبة
     (KIND_LOOK في design-gen.js) — كان تخرّج الرجل يعرض ثلاث قطع ويولّد رسميًّا، وسفر الطفل دنيم ← كاجوال، وتخرّجه بريبي ← رسمي. */
  const FX_OCC_STYLE = {
    wedding:    { women:'wedding', men:'wedding',     kids:'wedding' },
    work:       { women:'office',  men:'office',      kids:'school' },
    casual:     { women:'casual',  men:'casual',      kids:'casual' },
    sport:      { women:'sporty',  men:'sporty',      kids:'sporty' },
    travel:     { women:'casual',  men:'smartcasual', kids:'denim' },
    formal:     { women:'formal',  men:'formal',      kids:'formal' },
    graduation: { women:'formal',  men:'threepiece',  kids:'preppy' },
    religious:  { women:'abaya',   men:'traditional', kids:'eidkids' },
  };
  function fxStyleForOccasion(){
    const g = currentGender();
    const m = occasionEl && FX_OCC_STYLE[occasionEl.value];
    const v = m && m[g];
    return (v && (GENDER_STYLES[g] || []).indexOf(v) >= 0) ? v : '';
  }
  function fxApplyOccasionStyle(){
    const v = fxStyleForOccasion();
    if(v && styleEl.value !== v){ styleEl.value = v; renderStyleCards(); }
  }
  if(occasionEl) occasionEl.addEventListener('change', function(){ fxStyleManual = ''; fxApplyOccasionStyle(); });
  window.addEventListener('fashion-gender-change', function(){
    const list = GENDER_STYLES[currentGender()] || [];
    if(fxStyleManual && list.indexOf(fxStyleManual) >= 0){ styleEl.value = fxStyleManual; renderStyleCards(); }
    else { fxStyleManual = ''; fxApplyOccasionStyle(); }
  });
  fxApplyOccasionStyle(); /* الافتراضيّ نفسه كان متناقضًا: كاجوال + سهرة */
  window.__fxStyleForOccasion = fxStyleForOccasion; /* للاختبار */

  /* ---- 👤 saved measurements profile ---- */
  const PROFILE_KEY = 'aiapp_fashion_profile';
  function loadProfile(){
    try{ return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}'); }catch(e){ return {}; }
  }
  function fillProfileInputs(){
    const p = loadProfile();
    if(profileHeightEl) profileHeightEl.value = p.height || '';
    if(profileWeightEl) profileWeightEl.value = p.weight || '';
    if(profileSkinEl) profileSkinEl.value = p.skin || '';
    if(profileHairEl) profileHairEl.value = p.hair || '';
  }
  fillProfileInputs();
  if(profileSaveBtn) profileSaveBtn.onclick = () => {
    const p = {
      height: profileHeightEl.value.trim(),
      weight: profileWeightEl.value.trim(),
      skin: profileSkinEl.value.trim(),
      hair: profileHairEl.value.trim(),
    };
    /* v-fav-near (تدقيق ١٨ أكتوبر): «تم حفظ ملفك» كانت تُكتب في سطر الحالة عند زرّ «صمم» تحت الشاشة فلا يراها من ضغط —
       النتيجة على الزرّ نفسه ١٫٨ ث ثمّ يعود نصّه، والحفظ بحارس (v-fav-quota). */
    const ok = __omranLsPut(PROFILE_KEY, p);
    profileSaveBtn.textContent = t(ok ? 'fashionProfileSaved' : 'memorySaveError');
    setTimeout(() => { profileSaveBtn.textContent = t('fashionProfileSave'); }, 1800);
  };

  /* ---- ❤️ favorites ---- */
  const FAV_KEY = 'aiapp_fashion_favorites';
  function loadFavorites(){
    try{ return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); }catch(e){ return []; }
  }
  /* v-fav-quota: مصغّرة JPEG وحفظ بحارس يرجع نجح/فشل — لا حذف تلقائيّ لمفضّلة قائمة */
  function saveFavorite(dataUrl, styleLabel, onDone){
    __omranFavThumb(dataUrl, (img) => {
      const favs = loadFavorites();
      favs.unshift({ img: img, style: styleLabel || '', ts: Date.now() });
      onDone(__omranLsPut(FAV_KEY, favs.slice(0, 30)));
    });
  }
  /* v-fav-near: اللوحة كانت آخر النافذة بعد شبكة المقارنة ونتائجها وزرّها في رأس القسم — تُنقل تحت صفّ الرأس مباشرة */
  if(favoritesBtn && favoritesPanel && favoritesBtn.parentElement){
    try{ favoritesBtn.parentElement.insertAdjacentElement('afterend', favoritesPanel); }catch(e){ __swallow(e, 'fashion:fav-near'); }
  }
  function renderFavorites(){
    const favs = loadFavorites();
    favoritesPanel.innerHTML = '';
    if(!favs.length){
      favoritesPanel.innerHTML = '<p style="font-size:12px; color:var(--muted,#999); text-align:center;">' + t('fashionNoFavorites') + '</p>';
      return;
    }
    favs.forEach((f, idx) => {
      const card = document.createElement('div');
      card.style.cssText = 'display:flex; align-items:center; gap:8px; border:1px solid var(--border,#333); border-radius:8px; padding:6px;';
      card.innerHTML = '<img src="' + f.img + '" style="width:50px; height:50px; object-fit:cover; border-radius:6px;">' +
        '<span style="flex:1; font-size:11.5px; color:var(--muted,#999);"></span>' +
        '<button type="button" class="btn iconBtn" data-idx=' + idx + '" style="padding:2px 8px; font-size:12px;">✕</button>';
      /* v-fav-near: المحفوظ قيمة النمط الخامّ («casual») — يُعرض باسم خياره بلغة الواجهة، وغير المعروف كما هو */
      const o = f.style ? fashionOptFor(f.style) : null;
      card.querySelector('span').textContent = o ? optLabel(o).trim() : (f.style || '');
      card.querySelector('button').onclick = () => {
        const arr = loadFavorites();
        arr.splice(idx, 1);
        __omranLsPut(FAV_KEY, arr);
        renderFavorites();
      };
      favoritesPanel.appendChild(card);
    });
  }
  if(favoritesBtn) favoritesBtn.onclick = () => {
    const showing = favoritesPanel.style.display !== 'none' && favoritesPanel.style.display !== '';
    if(showing){ favoritesPanel.style.display = 'none'; return; }
    renderFavorites();
    favoritesPanel.style.display = 'flex';
    try{ favoritesPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }catch(e){ __swallow(e, 'fashion:fav-scroll'); }
  };
  if(favSaveBtn) favSaveBtn.onclick = () => {
    if(!resultEl.src) return;
    saveFavorite(resultEl.src, styleEl.value, (ok) => {
      /* v-fav-quota: النتيجة على الزرّ نفسه، وسبب الفشل في سطر الحالة */
      favSaveBtn.textContent = t(ok ? 'fashionFavoriteSaved' : 'memorySaveError');
      if(!ok) setStatus(t('storageFullWarning'));
      setTimeout(() => { favSaveBtn.textContent = t('fashionFavoriteSaveBtn'); }, ok ? 1800 : 2500);
    });
  };

  /* ---- 🔄 before/after slider ----
     v-compare-drag-all (طلب المالك ٢١ سبتمبر «غيّرها»): كانت مُقفلة كليًّا (`if(true) return;`) منذ
     v-no-slider — السحب صار مباشرة على resultWrap نفسه بدل <input type=range> مخفيّ. */
  function updateSliderClip(pct){
    pct = Math.max(0, Math.min(100, pct));
    beforeWrap.style.width = pct + '%';
    beforeImg.style.width = resultWrap.clientWidth + 'px';
  }
  function setupBeforeAfter(afterUrl){
    if(mode !== 'image' || !selectedBase64){
      beforeWrap.style.display = 'none';
      return;
    }
    beforeImg.src = 'data:' + selectedMime + ';base64,' + selectedBase64;
    beforeWrap.style.display = 'block';
    updateSliderClip(50);
  }
  let __fashionBaDragging = false;
  function fashionBaPctFromEvent(ev){
    const rect = resultWrap.getBoundingClientRect();
    if(!rect.width) return 50;
    return ((ev.clientX - rect.left) / rect.width) * 100;
  }
  if(resultWrap){
    resultWrap.style.touchAction = 'none';
    resultWrap.addEventListener('pointerdown', (ev) => {
      if(!beforeWrap || beforeWrap.style.display === 'none') return;
      /* v-fashion-compare-rtl: صفّ التعديل داخل الحاوية — نقره ليس سحبًا للشريط (كان يُحرّك الشريط ويمنع تركيز الحقل ونقر الزرّ) */
      if(ev.target && ev.target.closest && ev.target.closest('#fashionRefineRow')) return;
      __fashionBaDragging = true;
      try{ resultWrap.setPointerCapture(ev.pointerId); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:2012'); /* guard-ok */ }
      updateSliderClip(fashionBaPctFromEvent(ev));
      ev.preventDefault();
    });
    resultWrap.addEventListener('pointermove', (ev) => { if(__fashionBaDragging) updateSliderClip(fashionBaPctFromEvent(ev)); });
    ['pointerup', 'pointercancel'].forEach((evt) => resultWrap.addEventListener(evt, () => { __fashionBaDragging = false; }));
  }

  /* ---- 📊 v-fashion-compare-cards: صفّ مقارنة يُسحب باليد — بطاقات صور بلا
     كتابة، اختيار حتى ٣ بعلامة ✓ ذهبية. مربّعات الاختيار باقية مخفيّة فقارئ
     زرّ المقارنة (.fashionCompareCheck:checked) كما هو بلا أي تغيير. ---- */
  function buildCompareChecks(){
    if(!compareChecksEl) return;
    const g = currentGender();
    compareChecksEl.innerHTML = '';
    compareChecksEl.style.cssText = 'display:flex; gap:8px; overflow-x:auto; padding-bottom:6px; scroll-snap-type:x mandatory; -webkit-overflow-scrolling:touch;';
    (GENDER_STYLES[g] || GENDER_STYLES.women).forEach(function(v){
      const opt = Array.prototype.find.call(styleEl.options, function(o){ return o.value === v; });
      if(!opt) return;
      const wrap = document.createElement('div');
      wrap.setAttribute('data-compare-card', v);
      wrap.style.cssText = 'position:relative; flex:0 0 31%; min-width:104px; aspect-ratio:2/3; border-radius:12px; overflow:hidden; cursor:pointer; scroll-snap-align:start;' +
        ' background:linear-gradient(160deg,#23232a,#101014); border:1px solid var(--border,#333);';
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.className = 'fashionCompareCheck'; cb.value = v;
      cb.style.display = 'none';
      const tick = document.createElement('div');
      tick.textContent = '✓';
      tick.style.cssText = 'position:absolute; top:6px; inset-inline-end:6px; width:22px; height:22px; border-radius:50%; background:#d4af37; color:#141414;' +
        ' font-weight:800; font-size:14px; display:none; align-items:center; justify-content:center; z-index:2;';
      const label = document.createElement('div');
      label.textContent = optLabel(opt);
      label.style.cssText = 'position:absolute; left:0; right:0; bottom:0; padding:14px 6px 6px; font-size:11px; font-weight:700; text-align:center; color:#eef0f6;' +
        ' background:linear-gradient(transparent,rgba(0,0,0,.82));';
      function paint(){
        tick.style.display = cb.checked ? 'flex' : 'none';
        wrap.style.border = cb.checked ? '2px solid #d4af37' : '1px solid var(--border,#333)';
        wrap.style.boxShadow = cb.checked ? '0 0 12px rgba(212,175,55,.35)' : 'none';
      }
      wrap.onclick = function(){
        /* تدقيق ١٨ أكتوبر: الرابعة كانت ترجع بصمت و«اختر إطلالتين» باقية وأنت مختار ٣ — رسالة الحدّ كمقارنة الديكور، والتبديل يمسح القديمة */
        if(!cb.checked && compareChecksEl.querySelectorAll('.fashionCompareCheck:checked').length >= 3){
          if(compareStatusEl){ compareStatusEl.style.display = 'block'; compareStatusEl.textContent = bT('الحد ٣ أنماط', 'Max 3 styles'); }
          return;
        }
        cb.checked = !cb.checked; paint();
        if(compareStatusEl && !(compareBtn && compareBtn.disabled)) compareStatusEl.style.display = 'none';
      };
      wrap.appendChild(lookImg(g, v, opt.textContent));
      wrap.appendChild(tick); wrap.appendChild(label); wrap.appendChild(cb);
      compareChecksEl.appendChild(wrap);
    });
  }
  buildCompareChecks();

  let mode = 'image';
  let selectedBase64 = '';
  let selectedMime = 'image/jpeg';

  function setMode(next){
    mode = next;
    if(mode === 'image'){
      tabImage.classList.add('primary');
      tabText.classList.remove('primary');
      imagePane.style.display = 'block';
      textPane.style.display = 'none';
    } else {
      tabText.classList.add('primary');
      tabImage.classList.remove('primary');
      imagePane.style.display = 'none';
      textPane.style.display = 'block';
    }
  }
  tabImage.onclick = () => setMode('image');
  tabText.onclick = () => setMode('text');

  btnOpen.onclick = () => {
    modal.style.display = 'flex';
    renderStyleCards(); // تسميات الترجمة قد تكون تغيّرت بعد التهيئة
    /* v651: صفّ «قارن بين الإطلالات» كان يتجمّد على الإنجليزيّة لنفس السبب. */
    try { buildCompareChecks(); } catch(_e651) { typeof __swallow === 'function' && __swallow(_e651, 'app-12-studios:2092'); /* guard-ok: rebuilding the compare row is cosmetic — a failure must never block opening the modal. */ }
    closeHeaderMenu();
  };
  btnClose.onclick = () => { modal.style.display = 'none'; };
  modal.addEventListener('click', (e) => { if(e.target === modal) modal.style.display = 'none'; });

  if(fileBtn) fileBtn.onclick = (e) => { e.stopPropagation(); fileInput.click(); };
  const dropZone = $('#fashionAiDropZone');
  if(dropZone){
    dropZone.onclick = () => fileInput.click();
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.style.background = 'rgba(212,175,55,.1)'; });
    dropZone.addEventListener('dragleave', () => { dropZone.style.background = 'rgba(212,175,55,.04)'; });
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault(); dropZone.style.background = 'rgba(212,175,55,.04)';
      try{ if(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length){ fileInput.files = e.dataTransfer.files; fileInput.dispatchEvent(new Event('change', { bubbles: true })); } }catch(_){ fileInput.click(); }
    });
  }

  fileInput.onchange = () => {
    const file = fileInput.files && fileInput.files[0];
    if(!file) return;
    selectedMime = 'image/jpeg';
    if(fileNameEl) fileNameEl.textContent = file.name;
    __compressImg(file, function(dataUrl){
      if(!dataUrl){ selectedBase64 = ''; sourcePreview.style.display = 'none'; return; }
      selectedBase64 = dataUrl.split(',')[1] || '';
      sourcePreview.src = dataUrl;
      sourcePreview.style.display = 'block';
    });
  };

  btnGenerate.onclick = async () => {
    if(mode === 'image' && !selectedBase64){
      setStatus(t('fashionAiNeedImage'));
      return;
    }
    if(mode === 'text' && !descriptionEl.value.trim()){
      setStatus(t('fashionAiNeedDescription'));
      return;
    }
    const token = (typeof authGet === 'function') ? authGet('aiapp_auth_token') : null;
    if(!token){
      setStatus(t('fashionAiNeedLogin'));
      return;
    }

    btnGenerate.disabled = true;
    /* v-fashion-show: الحاوية fashionAiResultWrap كانت تبقى display:none —
       الصورة تتولد وتختفي داخلها («الصور ما تطلع»). تُدار مع الصورة معًا. */
    if(resultWrap) resultWrap.style.display = 'none';
    resultEl.style.display = 'none';
    downloadEl.style.display = 'none';
    favSaveBtn.style.display = 'none';
    beforeWrap.style.display = 'none';
    setStatus(t('fashionAiGenerating'));

    try{
      const __engineEl = $('#fashionAiEngine');
      window.__fashionEngine = (__engineEl && __engineEl.value) || '';
      const payload = { mode, style: styleEl.value, token, multiAngle: !!multiAngleEl.checked, engine: window.__fashionEngine, variant: fxNextVariant(styleEl.value) };
      try{ if(window.omranFashionExtras) Object.assign(payload, window.omranFashionExtras()); }catch(err){ console.warn('[fashion] extras merge failed:', err); }
      if(mode === 'image'){
        payload.imageBase64 = selectedBase64;
        payload.mimeType = selectedMime;
      } else {
        payload.description = descriptionEl.value.trim();
      }
      const res = await fetch('/api/fashion-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await __safeJson(res);
      if(!res.ok || data.error){
        if(data.error === 'auth_required'){ setStatus(t('fashionAiNeedLogin')); return; }
        if(data.error === 'daily_limit_reached'){ setStatus(t('fashionAiLimitReached')); return; }
        throw new Error(data.error || 'unknown');
      }
      const dataUrl = 'data:' + (data.mimeType || 'image/png') + ';base64,' + data.imageBase64;
      resultEl.src = dataUrl;
      if(resultWrap) resultWrap.style.display = 'block'; /* v-fashion-show */
      resultEl.style.display = 'block';
      /* v-fashion-result-inplace: النتيجة في مكان المشهد والعين عليه — لا تمرير إلّا إن كانت خارج النظر (كان center فتقفز
         الصفحة). وهي مخفيّة الآن ما دام المشهد — فالتمرير الفعليّ يُعاد حين تظهر (fxRevealPending). */
      fxRevealPending = true;
      fxRevealResult();
      downloadEl.href = dataUrl;
      downloadEl.style.display = 'block';
      favSaveBtn.style.display = 'block';
      favSaveBtn.textContent = t('fashionFavoriteSaveBtn');
      setupBeforeAfter(dataUrl);
      /* v-fashion-refine: احفظ النتيجة كمصدر للتعديل الموضعي وأظهر صفّه */
      __refineRemember(data.imageBase64, data.mimeType || 'image/png');
      const __dl = fxDesignLine(data.design);
      setStatus(t('fashionAiDone') + (__dl ? ' ' + __dl : ''));
    } catch(e){
      setStatus(stud2ErrText(e, bT('❌ خطأ: ','❌ Error: '))); /* v-audit-stud2 (srv-studios-2-8) + v-audit-studcli (cli-studios-4) */
    } finally {
      btnGenerate.disabled = false;
    }
  };

  /* ---- ✏️ v-fashion-refine (شكوى المالك ٢٩ أغسطس): تعديل شيء محدد على
     النتيجة نفسها بدل إعادة توليد اللوك كاملًا — النتيجة الأخيرة تُرسل
     كمصدر مع طلب التعديل، والسيرفر يقفل كل ما عداه. ---- */
  let __lastFxB64 = null, __lastFxMime = 'image/png';
  const __gt2 = (k, arFb, enFb) => {
    try{ if(typeof window.t === 'function'){ const v = window.t(k); if(v && v !== k) return v; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:2199'); /* المترجم لم يجهز */ }
    return isEn() ? enFb : arFb;
  };
  let refineRow = null, refineInput = null, refineBtn = null, refineStatusEl = null;
  function __buildRefineRow(){
    if(refineRow || !resultWrap) return;
    refineRow = document.createElement('div');
    refineRow.id = 'fashionRefineRow';
    /* تدقيق ١٨ أكتوبر: صفّ بلا التفاف والزرّ بعرضه كاملًا كان يقصّ المثال («…the dress colour t») — يلتفّ الزرّ تحت الخانة حين لا يتّسع */
    refineRow.style.cssText = 'display:none; flex-wrap:wrap; gap:8px; margin-top:10px; align-items:stretch;';
    refineInput = document.createElement('input');
    refineInput.id = 'fashionRefineInput';
    refineInput.type = 'text';
    refineInput.maxLength = 300;
    refineInput.style.cssText = 'flex:1 1 280px; min-width:0; padding:10px 12px; border-radius:12px; border:1px solid var(--border,#333); background:var(--panel2,#1b1b22); color:var(--text,#eee); font-family:inherit; font-size:13px;';
    refineBtn = document.createElement('button');
    refineBtn.id = 'fashionRefineBtn';
    refineBtn.type = 'button';
    refineBtn.className = 'btn';
    refineBtn.style.cssText = 'flex:0 0 auto; white-space:nowrap;';
    /* ورسالتا التحقّق كانتا في #fashionAiStatus عند «صمم» أسفل النافذة (خارج الشاشة) — سطرهما داخل الصفّ تحت الخانة والزرّ */
    refineStatusEl = document.createElement('div');
    refineStatusEl.id = 'fashionRefineStatus';
    refineStatusEl.setAttribute('role', 'status');
    refineStatusEl.style.cssText = 'display:none; flex:1 1 100%; text-align:center; font-size:var(--fs-3); color:var(--muted);';
    refineRow.appendChild(refineInput);
    refineRow.appendChild(refineBtn);
    refineRow.appendChild(refineStatusEl);
    resultWrap.appendChild(refineRow);
    refineBtn.onclick = __doRefine;
    refineInput.addEventListener('keydown', (e) => { if(e.key === 'Enter'){ e.preventDefault(); __doRefine(); } });
    refineInput.addEventListener('input', () => __refineStatus(''));
  }
  function __refineStatus(text){
    if(!refineStatusEl) return;
    refineStatusEl.style.display = text ? 'block' : 'none';
    refineStatusEl.textContent = text || '';
  }
  /* v-fx-gender-pics: سطر التعديل تحت نتيجة رجل أو طفل كان «غيّري لون الفستان» و«عدّلي» — لغير النساء نصّ الفئة
     (لغة بلا مدخل = المفتاح الأصليّ، وهو محايد فيها؛ العربيّة وحدها تؤنّث الفعل، و«الفستان» في كلّ اللغات) */
  const FX_REFINE_G = {
    ph: { ar:'مثال: غيّر لون القميص إلى أزرق فقط', en:'e.g. change only the shirt colour to blue', fr:'ex. : changez seulement la couleur de la chemise en bleu', es:'ej.: cambia solo el color de la camisa a azul', tr:'örn. sadece gömleğin rengini maviye çevir', ru:'напр.: измени только цвет рубашки на синий', hi:'जैसे: केवल शर्ट का रंग नीला करें', ur:'مثلاً: صرف قمیص کا رنگ نیلا کریں', bn:'যেমন: শুধু শার্টের রং নীল করুন', ne:'जस्तै: सर्टको रङ मात्र नीलो बनाउनुहोस्', fil:'hal.: palitan lang ang kulay ng polo sa asul', id:'mis.: ubah hanya warna kemeja menjadi biru', zh:'例如：只把衬衫颜色改成蓝色', ml:'ഉദാ: ഷർട്ടിന്റെ നിറം മാത്രം നീലയാക്കൂ' },
    btn: { ar:'✏️ عدّل شيئًا محددًا' },
    need: { ar:'اكتب التعديل المطلوب أولًا' },
  };
  function __refineG(k, key, ar, en){
    const o = currentGender() !== 'women' ? FX_REFINE_G[k] : null;
    return (o && o[lang7()]) || __gt2(key, ar, en);
  }
  function __refineTexts(){
    if(!refineInput) return;
    refineInput.placeholder = __refineG('ph', 'fashionRefinePh', 'مثال: غيّري لون الفستان إلى أزرق فقط', 'e.g. change only the dress colour to blue');
    refineBtn.textContent = __refineG('btn', 'fashionRefineBtn', '✏️ عدّلي شيئًا محددًا', '✏️ Edit one specific thing');
  }
  window.addEventListener('fashion-gender-change', __refineTexts); /* سطر ظاهر يتبع الفئة فورًا */
  function __refineRemember(b64, mime){
    __lastFxB64 = b64; __lastFxMime = mime;
    __buildRefineRow();
    __refineTexts();
    if(refineRow){ refineRow.style.display = 'flex'; refineInput.value = ''; __refineStatus(''); }
  }
  async function __doRefine(){
    if(!__lastFxB64) return;
    const reqTxt = (refineInput.value || '').trim();
    const token = (typeof authGet === 'function') ? authGet('aiapp_auth_token') : null;
    if(!reqTxt || !token){
      const setStatus = __refineStatus; /* رسالتا التحقّق تحت الصفّ (كمقترحات الديكور v-decor-suggest-msg)؛ الانتظار والنتيجة في #fashionAiStatus كما كانا */
      if(!reqTxt){ setStatus(__refineG('need', 'fashionRefineNeed', 'اكتبي التعديل المطلوب أولًا', 'Type the change you want first')); refineInput.focus(); return; }
      setStatus(t('fashionAiNeedLogin')); return;
    }
    __refineStatus('');
    refineBtn.disabled = true; btnGenerate.disabled = true;
    setStatus(__gt2('fashionRefining', 'جاري تطبيق التعديل…', 'Applying your edit…'));
    try{
      const res = await fetch('/api/fashion-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'refine', imageBase64: __lastFxB64, mimeType: __lastFxMime, editRequest: reqTxt, token, engine: window.__fashionEngine || '' }),
      });
      const data = await __safeJson(res);
      if(!res.ok || data.error){
        if(data.error === 'auth_required'){ setStatus(t('fashionAiNeedLogin')); return; }
        if(data.error === 'daily_limit_reached'){ setStatus(t('fashionAiLimitReached')); return; }
        throw new Error(data.error || 'unknown');
      }
      /* قبل/بعد: «قبل» تصير النتيجة السابقة نفسها ليتضح التعديل الموضعي */
      const prevUrl = 'data:' + __lastFxMime + ';base64,' + __lastFxB64;
      const dataUrl = 'data:' + (data.mimeType || 'image/png') + ';base64,' + data.imageBase64;
      if(beforeImg){ beforeImg.src = prevUrl; }
      resultEl.src = dataUrl;
      downloadEl.href = dataUrl;
      __lastFxB64 = data.imageBase64; __lastFxMime = data.mimeType || 'image/png';
      refineInput.value = '';
      setStatus(t('fashionAiDone'));
    }catch(e){
      setStatus(stud2ErrText(e, bT('❌ خطأ: ','❌ Error: '))); /* v-audit-stud2 (srv-studios-2-8) + v-audit-studcli (cli-studios-4) */
    }finally{
      refineBtn.disabled = false; btnGenerate.disabled = false;
    }
  }

  /* ---- 💡 suggest a look ---- */
  if(suggestBtn) suggestBtn.onclick = async () => {
    if(mode === 'image' && !selectedBase64 && !descriptionEl.value.trim()){
      setStatus(t('fashionSuggestNeedImage'));
      return;
    }
    if(mode === 'text' && !descriptionEl.value.trim()){
      setStatus(t('fashionSuggestNeedImage'));
      return;
    }
    const token = (typeof authGet === 'function') ? authGet('aiapp_auth_token') : null;
    if(!token){ setStatus(t('fashionAiNeedLogin')); return; }

    suggestBtn.disabled = true;
    suggestionsEl.style.display = 'none';
    suggestionsEl.innerHTML = '';
    setStatus(t('fashionSuggestGenerating'));
    try{
      const payload = {
        occasion: occasionEl.value, season: seasonEl.value,
        profile: loadProfile(), lang: lang7(), token,
        gender: currentGender(), /* v-fx-gender-pics: بلاها تقترح إطلالات نسائيّة لرجل أو طفل */
      };
      if(mode === 'image' && selectedBase64){
        payload.imageBase64 = selectedBase64;
        payload.mimeType = selectedMime;
      } else {
        payload.description = descriptionEl.value.trim();
      }
      const res = await fetch('/api/fashion-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await __safeJson(res);
      if(!res.ok || data.error){
        if(data.error === 'auth_required'){ setStatus(t('fashionAiNeedLogin')); return; }
        if(data.error === 'daily_limit_reached'){ setStatus(t('fashionAiLimitReached')); return; } /* v-open-tools-cap */
        if(data.error === 'unavailable'){ setStatus(t('svcPaused')); return; } /* v-provider-fail-rest */
        if(data.error === 'failed'){ setStatus(t('designAiSuggestError')); return; } /* الخادم يرسل رمزًا لا نصّ المزوّد — كان «❌ خطأ: <النصّ>» */
        throw new Error(data.error || 'unknown');
      }
      const list = data.suggestions || [];
      list.forEach(s => {
        const card = document.createElement('div');
        card.style.cssText = 'border:1px solid var(--border,#333); border-radius:10px; padding:10px;';
        /* v-sec-card-xss: حقول النموذج تُبنى بـtextContent لا بـinnerHTML — صورةٌ نصُّها المضمَّن كانت
           تجعل النموذج يعيد «<img onerror=…>» في title/clothing فيُنفَّذ في الصفحة الأمّ. */
        const head = document.createElement('div');
        head.style.cssText = 'display:flex; justify-content:space-between; align-items:center;';
        const titleEl = document.createElement('strong');
        titleEl.style.cssText = 'font-size:13px;'; titleEl.textContent = String(s.title || '');
        const matchEl = document.createElement('span');
        matchEl.style.cssText = 'font-size:11.5px; color:#4ade80;'; matchEl.textContent = t('fashionMatchLabel') + ': ' + String(s.matchPercent == null ? '' : s.matchPercent) + '%';
        head.appendChild(titleEl); head.appendChild(matchEl);
        const pClothing = document.createElement('p');
        pClothing.style.cssText = 'font-size:12px; color:var(--muted,#999); margin:6px 0 2px;'; pClothing.textContent = String(s.clothing || '');
        const pColors = document.createElement('p');
        pColors.style.cssText = 'font-size:12px; color:var(--muted,#999); margin:2px 0;'; pColors.textContent = '🎨 ' + String(s.colors || '');
        const pAcc = document.createElement('p');
        pAcc.style.cssText = 'font-size:12px; color:var(--muted,#999); margin:2px 0 8px;'; pAcc.textContent = (currentGender() === 'men' ? '💼 ' : '👜 ') + String(s.accessories || ''); /* v-fx-gender-pics: كبطاقة الحقيبة */
        const useBtn = document.createElement('button');
        useBtn.type = 'button'; useBtn.className = 'btn primary useLookBtn';
        useBtn.style.cssText = 'width:100%; font-size:12px; padding:5px;'; useBtn.textContent = t('fashionUseThisLook');
        card.appendChild(head); card.appendChild(pClothing); card.appendChild(pColors); card.appendChild(pAcc); card.appendChild(useBtn);
        useBtn.onclick = () => {
          /* تدقيق ١٨ أكتوبر: الوصف كان «… . Colors: … Accessories: …» بتسميات إنجليزيّة و«..» — الأجزاء الثلاثة بلا نقطتها الختاميّة مربوطة بـ«. » */
          const look = [s.clothing, s.colors, s.accessories].map((x) => String(x || '').trim().replace(/[.。।]+$/, '').trim()).filter(Boolean).join('. ');
          /* مع صورة مرفوعة يبقى الزرّ كما كان: لبس الإطلالة على صورتك (v-fashion-use-look) يحتاج أمر الخادم — مع طلب الأزياء المنفصل */
          if(mode === 'text' || !selectedBase64){
            setMode('text');
            descriptionEl.value = look;
          }
        };
        suggestionsEl.appendChild(card);
      });
      suggestionsEl.style.display = list.length ? 'flex' : 'none';
      setStatus(list.length ? '' : t('fashionSuggestNeedImage'));
    } catch(e){
      setStatus(stud2ErrText(e, bT('❌ خطأ: ','❌ Error: '), 'designAiSuggestError')); /* v-audit-stud2 (srv-studios-2-8) + v-audit-studcli (cli-studios-4) */
    } finally {
      suggestBtn.disabled = false;
    }
  };

  /* ---- 📊 compare 2-3 looks ---- */
  if(compareBtn) compareBtn.onclick = async () => {
    const checks = Array.from(compareChecksEl.querySelectorAll('.fashionCompareCheck:checked')).map(c => c.value);
    if(checks.length < 2){
      compareStatusEl.style.display = 'block';
      compareStatusEl.textContent = t('fashionCompareNeedTwo');
      return;
    }
    const checkedCount = Math.min(checks.length, 3);
    const stylesToRun = checks.slice(0, 3);
    if(mode === 'image' && !selectedBase64){
      setStatus(t('fashionAiNeedImage'));
      return;
    }
    if(mode === 'text' && !descriptionEl.value.trim()){
      setStatus(t('fashionAiNeedDescription'));
      return;
    }
    const token = (typeof authGet === 'function') ? authGet('aiapp_auth_token') : null;
    if(!token){ setStatus(t('fashionAiNeedLogin')); return; }

    compareBtn.disabled = true;
    compareResultsEl.style.display = 'none';
    compareResultsEl.innerHTML = '';
    compareStatusEl.style.display = 'block';
    compareStatusEl.textContent = t('fashionCompareGenerating');

    try{
      const results = await Promise.all(stylesToRun.map(async (styleVal) => {
        // v-fashion-locks: fairness يفعّل قفل عدالة المقارنة في الخادم —
        // نفس الاستوديو والإضاءة والوقفة في كل الخيارات، فتُقارن الملابس لا الإضاءة.
        const payload = { mode, style: styleVal, token, multiAngle: false, fairness: true, engine: (($('#fashionAiEngine') || {}).value) || '', variant: fxNextVariant(styleVal) };
        try{ if(window.omranFashionExtras) Object.assign(payload, window.omranFashionExtras()); }catch(err){ console.warn('[fashion] extras merge failed:', err); }
        if(mode === 'image'){ payload.imageBase64 = selectedBase64; payload.mimeType = selectedMime; }
        else { payload.description = descriptionEl.value.trim(); }
        try{
          const res = await fetch('/api/fashion-create', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
          });
          const data = await __safeJson(res);
          if(!res.ok || data.error) return { styleVal, error: data.error || 'unknown' };
          return { styleVal, dataUrl: 'data:' + (data.mimeType || 'image/png') + ';base64,' + data.imageBase64 };
        } catch(e){
          return { styleVal, error: e.message };
        }
      }));
      // v-fashion-cards: بطاقات المقارنة بشكل التصميم المعتمد — تسمية أ/ب/ج،
      // اختيار بإطار ذهبي، والمختارة تصير النتيجة الرئيسية القابلة للتحميل.
      /* تدقيق ١٨ أكتوبر: التسميات والتلميح و«✓ اختيارك» كانت عربيّة في كلّ اللغات — أ/ب/ج للعربيّة والأردو وA/B/C لغيرهما،
         والتلميح من __BI (موجود بالـ١٢ لغة)، والمختار علامة ✓ مع الإطار الذهبيّ */
      const LABELS = /^(ar|ur)/.test(lang7()) ? ['أ', 'ب', 'ج'] : ['A', 'B', 'C'];
      const PICK_HINT = bT('اضغطي للاختيار ✓', '👍 Pick this');
      results.forEach((r, ri) => {
        const cell = document.createElement('div');
        cell.style.cssText = 'position:relative; border:1.5px solid var(--border,#333); border-radius:14px; padding:6px; text-align:center; cursor:pointer; transition:border-color .15s, box-shadow .15s;';
        if(r.dataUrl){
          const label = (styleEl.querySelector('option[value="' + r.styleVal + '"]') || {}).textContent || r.styleVal;
          cell.innerHTML = '<span style="position:absolute; top:12px; inset-inline-end:12px; z-index:2; background:rgba(0,0,0,.65); color:#eef0f6; font-weight:700; font-size:12.5px; border-radius:6px; padding:2px 8px;">' + LABELS[ri] + '</span>'
            + '<img src="' + r.dataUrl + '" style="width:100%; border-radius:10px; background:#000;">'
            + '<p style="font-size:11.5px; color:var(--muted,#999); margin:6px 0 2px;">' + label + '</p>'
            + '<p class="fashionPickHint" style="font-size:11.5px; color:#d4af37; margin:0 0 4px;">' + PICK_HINT + '</p>';
          cell.onclick = () => {
            compareResultsEl.querySelectorAll(':scope > div').forEach(c => { c.style.borderColor = 'var(--border,#333)'; c.style.boxShadow = 'none'; const h = c.querySelector('.fashionPickHint'); if(h) h.textContent = PICK_HINT; });
            cell.style.borderColor = '#d4af37';
            cell.style.boxShadow = '0 8px 22px -12px rgba(212,175,55,.55)';
            const h = cell.querySelector('.fashionPickHint'); if(h) h.textContent = '✓';
            resultEl.src = r.dataUrl; if(resultWrap) resultWrap.style.display = 'block'; resultEl.style.display = 'block'; /* v-fashion-show */
            downloadEl.href = r.dataUrl; downloadEl.style.display = 'block';
            favSaveBtn.style.display = 'block';
            /* v-audit-studcli (cli-studios-6): المختارة تصير مصدر «عدّل شيئًا محددًا» — كان __lastFxB64 يبقى على التوليد السابق فيُعدَّل
               التصميم القديم ويحلّ محلّ المختارة. __refineRemember يبني الصفّ إن لم يُبنَ ويفرّغ خانته */
            const __pm = /^data:([^;,]+);base64,(.*)$/.exec(r.dataUrl);
            if(__pm) __refineRemember(__pm[2], __pm[1]);
            /* v-fashion-result-inplace: النتيجة وزرّ التحميل صارا أعلى النافذة — نصعد إليهما ليرى الاختيار */
            fxRevealResult();
          };
        } else {
          /* رمز الخادم الخامّ (tmp_unavailable…) كان يظهر للمستخدم — نصّ مفهوم بالـ١٤ لغة (والحدّ اليوميّ باسمه) */
          cell.innerHTML = '<p style="font-size:11.5px; color:#f87171;">' + (r.error === 'daily_limit_reached' ? t('fashionAiLimitReached') : t('designAiSuggestError')) + '</p>';
        }
        compareResultsEl.appendChild(cell);
      });
      compareResultsEl.style.display = 'grid';
      compareStatusEl.style.display = 'none';
    } catch(e){
      compareStatusEl.textContent = __studioErrMsg(e);
    } finally {
      compareBtn.disabled = false;
    }
  };
})();

/* ---------- 🕌 Religious Insights (verse tafsir / hadith / dream interpretation, text via Gemini) ---------- */
(function(){
  const modal = $('#religionModal');
  const btnOpen = $('#btnReligion');
  const btnClose = $('#religionCloseBtn');
  const btnGenerate = $('#religionGenerateBtn');
  const tabsWrap = $('#religionTabs');
  const inputLabelEl = $('#religionInputLabel');
  const inputEl = $('#religionInput');
  const statusEl = $('#religionStatus');
  const resultEl = $('#religionResult');
  if(!modal || !btnOpen) return;

  let tool = 'verse';

  const SYSTEM_PROMPTS = {
    verse: 'أنت عالم متخصص في تفسير القرآن الكريم. عند إعطائك آية أو اسم سورة ورقم آية، اشرحها بعمق ودقة معتمدًا على أشهر كتب التفسير المعتبرة (تفسير ابن كثير، تفسير الطبري، تفسير السعدي، تفسير القرطبي). اذكر: 1) نص الآية كاملة، 2) سبب النزول إن وجد، 3) المعنى الإجمالي، 4) أهم الفوائد والدروس المستفادة. اكتب بأسلوب واضح ومنظم بعناوين. اختم دائمًا بجملة: "هذا اجتهاد بشري في نقل التفسير المعتمد وليس فتوى شخصية، راجع أهل العلم للتأكد." أجب بنفس لغة سؤال المستخدم.',
    hadith: 'أنت باحث متخصص في الحديث النبوي الشريف. عند إعطائك نص حديث أو موضوعًا، ابحث في معرفتك عن الحديث الأقرب لذلك من الكتب الصحيحة المعتبرة (صحيح البخاري، صحيح مسلم، سنن أبي داود، الترمذي، النسائي، ابن ماجه). اذكر: 1) نص الحديث كاملًا إن استطعت، 2) الراوي ومصدر التخريج، 3) درجة الحديث (صحيح/حسن/ضعيف) بحسب ما هو معروف ومشهور، 4) الشرح والمعنى، 5) الفوائد والأحكام المستفادة. إذا لم تكن متأكدًا من درجة الحديث بدقة تامة، وضّح ذلك صراحة وانصح بالرجوع لموقع الدرر السنية أو مختص. أجب بنفس لغة سؤال المستخدم.',
    /* v-religion-owner: ثلاثة تبويبات بأمر المالك — الأديان كلّها داخل الأحلام لا تبويبات منفصلة (tests/religion-tools) */
    dream: 'أنت مفسر أحلام موسوعي متخصص في تحليل الأحلام من ستة منظورات دينية وثقافية مختلفة. عند إعطائك وصف حلم، يجب عليك دائماً تقديم جميع التفسيرات الستة التالية بالكامل — لا تحذف أي منها مهما كان الحلم. كل تفسير بعنوان واضح ومفصل: 1) ☪️ التفسير الإسلامي الكامل (استنادًا لمنهج ابن سيرين والنابلسي، كتاب تعطير الأنام، مع شرح معاني الرموز بعمق)، 2) ✝️ التفسير المسيحي الكامل (استنادًا لتفسيرات الكتاب المقدس والتقليد الكنسي، قصص يوسف الصديق ودانيال، مع المعاني الروحية)، 3) ✡️ التفسير اليهودي الكامل (التلمود والقبالاه، تفسيرات الحاخامات، الرموز والمعاني العميقة)، 4) 🕉️ التفسير الهندوسي والبوذي الكامل (نظرية الكارما، الرموز الروحية، تفسير الأوبنشاد والسوترا)، 5) 🧠 التفسير النفسي الكامل (تحليل فرويد ويونغ والأرشيتايبس، اللاوعي والرموز النفسية)، 6) 🌍 الرمزية الثقافية العامة (المعاني المشتركة عالميًا للرموز والألوان والحيوانات). أجب بنفس لغة سؤال المستخدم وكن مفصلاً جداً.',
  };

  /* v-religion-dialog (المالك ٢ ديسمبر، لقطة «تفسير الأحلام»: «كل مايخص هذي الاشياء الدينيه ويكون فيها حوار بين الاثنين»): الأداة صارت
     حوارًا — بعد الجواب يكتب المستخدم في الحقل نفسه سؤال متابعة أو تعليقًا، والنموذج يرى ما سبق فيجيبه كعالم يحاور سائله، والحوار يتّسع
     لكلّ ما يتّصل بالدين. بلا أزرار ولا تبويبات جديدة («مااريد ازرار زياده»، v-religion-owner)؛ تبديل التبويب أو إعادة الفتح = حوار جديد. */
  /* v-religion-sug (المالك ٢ ديسمبر بعد التجربة: «في النهاية عن تفسير الحلم أو الحديث أو الآيات يكون اقتراحات قويّة تحت على نفس الموضوع
     وليس عشوائيّة»): الردّ يختم بكتلة [SUGGESTIONS] ثابتة الاسم بأيّ لغة، والعميل يقصّها من النصّ ويرسمها اقتراحات تحت الجواب —
     الضغط يرسلها متابعةً. محلّ سؤال الختام السابق. */
  const SUG_TAG = '[SUGGESTIONS]';
  const SUG_NOTE = 'وفي آخر كلّ ردّ — بعد الخاتمة المطلوبة إن وُجدت — اكتب سطرًا فيه ' + SUG_TAG + ' حرفيًّا بالإنجليزيّة مهما كانت لغة الردّ، ثمّ ثلاثة أسطر تبدأ بـ«- »، كلّ سطر سؤال متابعة يكتبه المستخدم بصيغته (أنا) وبلغته، أقلّ من ٩٠ حرفًا. الاقتراحات على الموضوع نفسه حرفيًّا لا عامّة ولا عشوائيّة: تسمّي الرمز أو الآية أو الحديث المذكور بعينه وتفتح ما لم يُغطَّ في جوابك — في الحلم: تفصيلة غيّرت المعنى (لون، حال، مكان، شعور، حالة الرائي) أو رمز آخر فيه؛ في الآية: سبب نزولها، أو آية تشبهها، أو حكم أو فائدة منها، أو معنى كلمة فيها؛ في الحديث: روايته الأخرى ودرجتها، أو حديث في بابه، أو فقهه والعمل به. لا تكتب أيّ نصّ بعد الاقتراحات.';
  /* يقصّ كتلة الاقتراحات من النصّ (وبادئتها الناقصة أثناء البثّ) ويعيد الجسم والاقتراحات */
  function splitSug(text){
    let body = String(text || ''), sugs = [];
    const at = body.toUpperCase().lastIndexOf(SUG_TAG);
    if(at >= 0){
      const tail = body.slice(at + SUG_TAG.length);
      body = body.slice(0, at);
      const seen = {};
      tail.split('\n').forEach((ln) => {
        const q = ln.replace(/^(?:\s*(?:[-*•·]|\d+[.)\-]|[٠-٩]+[.)\-]))+\s*/, '').replace(/\*\*|__/g, '').replace(/^["«“']+|["»”']+$/g, '').trim();
        if(q.length >= 3 && q.length <= 140 && !seen[q] && sugs.length < 4){ seen[q] = 1; sugs.push(q); }
      });
    } else {
      const nl = body.lastIndexOf('\n');
      const last = body.slice(nl + 1).replace(/[\s*_#>]/g, '').toUpperCase();
      if(!(last && last.charAt(0) === '[' && SUG_TAG.indexOf(last) === 0)) return { body, sugs };
      body = body.slice(0, nl + 1); // «[SUGG…» في منتصف البثّ لا يظهر
    }
    body = body.replace(/[\s*_#>-]+$/, ''); // بقايا سطر الوسم («**» أو «#») — فقط حين قُصّ وسم
    return { body, sugs };
  }
  /* الاقتراحات تحت جواب الدور الأخير فقط: أزرار بصنف التطبيق، الضغط = متابعة بالنصّ نفسه */
  function clearSugs(){
    try{ (resultEl.querySelectorAll ? Array.from(resultEl.querySelectorAll('.relSugs')) : []).forEach((n) => n.parentNode && n.parentNode.removeChild(n)); }catch(e){ __swallow(e, 'religion:sug-clear'); }
  }
  function renderSugs(sugs){
    if(!sugs.length || typeof document === 'undefined' || !document.createElement || answerEl === resultEl) return;
    const box = document.createElement('div');
    box.className = 'relSugs';
    box.style.cssText = 'display:flex; flex-direction:column; gap:8px; margin-top:12px;';
    sugs.forEach((q) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn primary relSug'; // صنف التبويبات نفسه («نفس فسّر») فيظهر زرًّا بحوافّه
      b.style.cssText = 'width:100%; text-align:start; white-space:normal; line-height:1.6;';
      b.textContent = q;
      b.addEventListener('click', () => {
        if(btnGenerate.disabled) return;
        inputEl.value = q; fitInput();
        btnGenerate.click();
      });
      box.appendChild(b);
    });
    resultEl.appendChild(box);
  }
  const DIALOG_NOTE = '\n\n[حوار متواصل]: هذه محادثة بينك وبين المستخدم لا سؤال واحد. الردّ الأوّل بالهيكل أعلاه. وإن تابع المستخدم بسؤال أو تعليق أو استفسار عن جوابك فحاوره كعالم يجيب سائله: أجب ما سأل عنه نفسه مباشرة، واربطه بما سبق في الحوار، ولا تُعِد الهيكل كاملًا إلّا إن جاء بآية أو حديث أو حلم جديد. يتّسع الحوار لكلّ ما يتّصل بالدين: العقيدة والعبادات والأحكام والسيرة وقصص الأنبياء والأدعية والأذكار ومقارنة الأديان. وإن سأل عن حكم مسألة تخصّه فاذكر الأقوال المعتبرة وأحِله إلى أهل العلم. ' + SUG_NOTE;
  const DIALOG_MAX = 12; // آخر ستّة أدوار تُرسل مع السؤال — يكفي الحوار ولا يثقل الطلب
  let history = [];      // [{role:'user'|'assistant', content}] الأدوار المكتملة في التبويب الحاليّ
  let answerEl = resultEl; // صندوق جواب الدور الجاري داخل الحوار

  /* دور جديد في الحوار: سطر سؤال المستخدم ثمّ صندوق جوابه، بلا خلفيّة ولا حدّ جديد (لون «muted» للسؤال فقط) */
  function addTurn(query){
    clearSugs();
    if(typeof document === 'undefined' || !document.createElement){ answerEl = resultEl; return; }
    const q = document.createElement('div');
    q.className = 'relQ';
    q.style.cssText = 'font-weight:700; color:var(--muted); margin:' + (history.length ? '18px' : '0') + ' 0 6px;';
    q.textContent = query;
    const a = document.createElement('div');
    a.className = 'msg-text relA';
    resultEl.appendChild(q);
    resultEl.appendChild(a);
    answerEl = a;
    try{ if(history.length && q.scrollIntoView) q.scrollIntoView({ block: 'start', behavior: 'smooth' }); }catch(e){ __swallow(e, 'religion:scroll'); }
  }

  /* بعد أوّل جواب يصير الحقل حقل متابعة؛ وبلا حوار يرجع لعنوان التبويب ومثاله */
  function syncLabel(){
    const cap = tool.charAt(0).toUpperCase() + tool.slice(1);
    if(inputLabelEl) inputLabelEl.textContent = t(history.length ? 'religionFollowLabel' : 'religionInputLabel' + cap);
    if(inputEl) inputEl.setAttribute('placeholder', t(history.length ? 'religionFollowPlaceholder' : 'religionInputPlaceholder' + cap));
  }

  function setStatus(text){
    statusEl.style.display = text ? 'block' : 'none';
    statusEl.textContent = text || '';
  }

  /* v-religion-paint (لقطة المالك ١٧ أكتوبر: «##» و«**» ظاهرة في النتيجة): الردّ كان textContent خامًا — يُرسم الآن بعارض
     المحادثة نفسه (عناوين وخطّ عريض وقوائم)، حيًّا أثناء البثّ ثمّ رسمًا نهائيًّا. */
  function paint(text, final){
    const el = answerEl; // v-religion-dialog: يُرسم في جواب الدور الجاري لا فوق الحوار كلّه
    try{
      if(!final && typeof renderStreamingAssistant === 'function'){ renderStreamingAssistant(el, text); return; }
      el.classList.remove('msg-streaming');
      el._omStreamHead = null; el._omStreamHeadEl = null; el._omStreamTailEl = null;
      if(typeof buildSpokenWordSpans === 'function') buildSpokenWordSpans(el, text);
      else el.textContent = text;
    }catch(e){ __swallow(e, 'religion:paint'); el.textContent = text; }
  }

  /* v-religion-race (فحص ١٧ أكتوبر): تغيير التبويب أثناء الكتابة كان يُكمل الطلب القديم في صندوق مخفيّ، فيكتب التبويب الجديد
     «تم التفسير» بلا شيء وزرّ «فسّر» معطّل حتّى ينتهي. لكلّ طلب رقم: تغيير التبويب أو الإغلاق يلغيه (إشارة إيقاف خاصّة به،
     لا إشارة المحادثة) ويتجاهل ما يصل منه. */
  let run = 0, ctl = null;
  function stopRun(){
    run++;
    if(ctl){ try{ ctl.abort(); }catch(e){ __swallow(e, 'religion:abort'); } ctl = null; }
    btnGenerate.disabled = false;
  }
  function closeModal(){ stopRun(); modal.style.display = 'none'; }

  function setTool(next){
    stopRun();
    tool = next;
    /* v-religion-tabs («التبويبات… نفس فسّر بالضبط»، بلا فرق للمختار): علامة المختار relOn لا active — مصنّف الألوان الثلاثة
       يستثني .active من تعبئة الأسود فيبقى المختار بخلفيّة أفتح من «فسّر» */
    tabsWrap.querySelectorAll('.religionTabBtn').forEach(b => b.classList.toggle('relOn', b.dataset.tool === next));
    history = []; answerEl = resultEl; // v-religion-dialog: تبويب جديد = حوار جديد
    syncLabel();
    resultEl.style.display = 'none';
    resultEl.textContent = '';
    setStatus('');
    fitInput(); /* تدقيق ١٨ أكتوبر: مثال التبويب الجديد (الأحلام سطران على الجوّال) كان يُقصّ — المقاس يتبع المثال */
  }

  tabsWrap.addEventListener('click', (e) => {
    const b = e.target.closest('.religionTabBtn');
    if(!b) return;
    setTool(b.dataset.tool);
  });

  /* v-religion-field (المالك ١٧ أكتوبر: مكان الكتابة «مايكون مربع… ويكون علو نفس المستوى»): الحقل سطر واحد بارتفاع «فسّر» والتبويبات،
     ويطول مع النصّ الطويل حتّى ١٥٠px (كصندوق المحادثة)؛ والميكروفون دائرة بالارتفاع نفسه. */
  const micBtn = modal.querySelector('.mini-mic-btn');
  /* v-religion-send («تشيل فسّر وتخلي سهم ارسال»): «فسّر» حُذف — المقياس ارتفاع التبويب (الصنف نفسه الذي كان لـ«فسّر»)، والسهم دائرة كالميكروفون */
  const tabRef = tabsWrap.querySelector('.religionTabBtn');
  function fitInput(){
    try{
      const min = (tabRef && tabRef.offsetHeight) || 33;
      inputEl.style.height = min + 'px';
      if(inputEl.scrollHeight > inputEl.clientHeight + 1){
        const frame = inputEl.offsetHeight - inputEl.clientHeight; // الحدّ — الارتفاع border-box
        inputEl.style.height = Math.min(inputEl.scrollHeight + frame, 150) + 'px';
      }
      if(micBtn){ micBtn.style.width = min + 'px'; micBtn.style.height = min + 'px'; }
      btnGenerate.style.width = min + 'px'; btnGenerate.style.height = min + 'px';
    }catch(e){ __swallow(e, 'religion:fit'); }
  }
  inputEl.addEventListener('input', fitInput);
  /* Enter يرسل كالدردشة، وShift+Enter سطر جديد (ولا إرسال أثناء تركيب الحروف بلوحة IME) */
  inputEl.addEventListener('keydown', (e) => {
    if(e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    if(!btnGenerate.disabled) btnGenerate.click();
  });

  btnOpen.addEventListener('click', () => {
    modal.style.display = 'flex';
    setTool(tool);
    fitInput();
    if(typeof closeHeaderMenu === 'function') closeHeaderMenu();
  });
  btnClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if(e.target === modal) closeModal(); });

  btnGenerate.addEventListener('click', async () => {
    const query = (inputEl.value || '').trim();
    if(!query){ setStatus(t('religionNeedInput')); return; }
    stopRun();
    const my = run;
    ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    btnGenerate.disabled = true;
    setStatus(t('religionGenerating'));
    resultEl.style.display = 'block';
    if(!history.length) resultEl.textContent = '';
    addTurn(query);
    const prior = history.slice(-DIALOG_MAX);
    let done = false; // مزوّد تجاوزه حارس الخمول قد يكمل البثّ بعد الجواب أو الخطأ — لا يُرسم فوقهما
    try{
      const messages = [
        { role: 'system', content: SYSTEM_PROMPTS[tool] + DIALOG_NOTE },
        ...prior,
        { role: 'user', content: query },
      ];
      const onDelta = (partial) => { if(my === run && !done) paint(splitSug(partial).body); }; // v-religion-sug: كتلة الاقتراحات لا تُرسم نصًّا
      if(ctl) onDelta.__signal = ctl.signal;
      /* v-religion-rescue: كانت مربوطة بمزوّد واحد (Gemini) — أول 429 يميت
         الأداة كلها (لقطة المالك). الآن سلسلة الاحتياط الكاملة: أي مزوّد
         مشحون واحد يبقيها حيّة.
         v-religion-chain (المالك ١٧ أكتوبر: «اريده نفس قبل… الديانات كلها نفس قبل ومااريد ازرار زياده»): taskPrompt = موجّه
         التبويب هو التعليمات كلّها — السلسلة القديمة نفسها حتّى للمالك، ولا يُحذف الموجّه في أيّ مسار (Kimi). */
      const res = await callAIWithFallback(messages, onDelta, null, { taskPrompt: true });
      if(my !== run) return;
      done = true;
      const split = splitSug((res && res.reply) || '');
      const reply = split.body;
      paint(reply, true);
      if(String(reply).trim()){
        renderSugs(split.sugs);
        history.push({ role: 'user', content: query }, { role: 'assistant', content: String(reply) });
        if(inputEl.value.trim() === query) inputEl.value = ''; // الحقل يفرغ للردّ التالي (إلّا إن كتب فيه شيئًا أثناء الانتظار)
        syncLabel();
        fitInput(); /* بعد تغيير المثال: مثال الأحلام الطويل (سطران على الجوّال) كان يُبقي الحقل طويلًا تحت مثال المتابعة القصير */
      }
      setStatus(t('religionDone'));
    }catch(e){
      if(my !== run) return;
      /* تدقيق ١٨ أكتوبر: كان «حدث خطأ، حاول مرة أخرى: … (الاحتياط فشل أيضًا — …)» تحته صندوق فارغ. حدّ الباقة نصّه ويفتح الباقات
         (v-plans-gate)، وغيره «حدث خطأ» وحده والتفاصيل للكونسول، والصندوق يُخفى إن لم يُكتب فيه شيء. */
      if(e && e.planLimit){
        setStatus(t('plansWhyLimit'));
        try{ if(typeof window.omranOpenPlans === 'function') window.omranOpenPlans('limit', 'chat'); }catch(err){ __swallow(err, 'religion:plans'); }
      } else {
        setStatus(t('religionError'));
        console.warn('[religion]', e && e.message ? e.message : e);
      }
      if(!String(answerEl.textContent || '').trim()){
        if(answerEl === resultEl || !history.length) resultEl.style.display = 'none';
        else { try{ resultEl.removeChild(answerEl.previousSibling); resultEl.removeChild(answerEl); }catch(err){ __swallow(err, 'religion:drop-turn'); } answerEl = resultEl; } // دور فشل بلا كلمة لا يبقى سطرًا معلّقًا في الحوار
      }
    }finally{
      if(my === run){ done = true; btnGenerate.disabled = false; ctl = null; }
    }
  });
})();

/* ---------- 📧 AI Email Assistant (Gmail connect, priority + language-matched drafts, approve-to-send) ---------- */
(function(){
  const modal = $('#emailAssistModal');
  const btnOpen = $('#btnEmailAssist');
  const btnClose = $('#emailAssistCloseBtn');
  const connectBox = $('#emailAssistConnectBox');
  const connectedBox = $('#emailAssistConnectedBox');
  const connectBtn = $('#emailAssistConnectBtn');
  const refreshBtn = $('#emailAssistRefreshBtn');
  const gmailLabel = $('#emailAssistGmailLabel');
  const statusEl = $('#emailAssistStatus');
  const listEl = $('#emailAssistList');
  const voiceBtn = $('#emailAssistVoiceBtn');
  let lastLoadedEmails = [];
  let emailSummaryAudio = null;
  if(!modal || !btnOpen) return;

  const en = () => (localStorage.getItem('aiapp_lang') === 'en');
  const T = () => ({
    connectText: t('emailAsst_connectText'),
    connectBtn: t('emailAsst_connectBtn'),
    disclaimer: t('emailAsst_disclaimer'),
    title: t('emailAssistTitle'), /* تدقيق ١٨ أكتوبر: البطاقة «Smart Email Assistant» والنافذة «AI Email Assistant» في ١٣ لغة — مفتاح البطاقة نفسه */
    refresh: t('emailAsst_refresh'),
    loading: t('emailAsst_loading'),
    empty: t('emailAsst_empty'),
    notConnected: t('emailAsst_notConnected'),
    send: t('emailAsst_send'),
    ignore: t('emailAsst_ignore'),
    sending: t('emailAsst_sending'),
    sent: t('emailAsst_sent'),
    ignored: t('emailAsst_ignored'),
    error: t('emailAsst_error'),
    voiceBtn: t('emailAsst_voiceBtn'),
    addToCalendar: t('emailAsst_addToCalendar'),
    addingEvent: t('emailAsst_addingEvent'),
    eventAdded: t('emailAsst_eventAdded'),
    calReauth: t('emailAsst_calReauth'),
    voiceLoading: t('emailAsst_voiceLoading'),
    voiceEmpty: t('emailAsst_voiceEmpty'),
    urgent: t('emailAsst_urgent'),
    normal: t('emailAsst_normal'),
    low: t('emailAsst_low'),
    regen: t('emailAsst_regen'), // v-email-cache
    more: t('emailAsst_more'),
    drafting: t('emailAsst_drafting'),
    translation: t('emailAsst_translation'), // v-email-thread
    draftMeaning: t('emailAsst_draftMeaning'),
  });

  function setStatus(text){
    statusEl.style.display = text ? 'block' : 'none';
    statusEl.textContent = text || '';
  }

  function priorityLabel(p){
    const tr = T();
    return p === 'urgent' ? tr.urgent : (p === 'low' ? tr.low : tr.normal);
  }

  function extractEmailAddress(fromHeader){
    const m = String(fromHeader || '').match(/<([^>]+)>/);
    return m ? m[1] : String(fromHeader || '').trim();
  }

  /* v-email-safe: (١) المسوّدة كانت تُلصق داخل <textarea> في innerHTML بلا تهريب — ردّ فيه </textarea> (إيميل يحقن
     الموديل) يصير HTML وسكربتًا في صفحتنا. الآن كلّ نصّ من البريد أو الموديل يُكتب بـtextContent/value، والقالب ثابت.
     (٢) المسوّدة الإنجليزيّة كانت تُعرض من اليمين («,Hi Sarah») — الاتّجاه من لغة الرسالة، وإلّا auto؛ والخطّ خطّ
     الواجهة لا خطّ الكود. (٣) المرسل اسمًا وعنوانًا معزولَين (bdi) فلا تنقلب الأقواس. */
  const EM_RTL = /^(ar|fa|ur|he|ps|yi|dv|ckb|sd|ug)$/i;
  function emDir(lang2){ return lang2 ? (EM_RTL.test(lang2) ? 'rtl' : 'ltr') : 'auto'; }
  // اتّجاه سطر المرسل من أوّل حرف في اسمه — dir="auto" لا يرى ما داخل <bdi> فيرجع ltr للاسم العربيّ أيضًا
  function emTextDir(s){
    for(const ch of String(s || '')){
      if(/[֐-ࣿיִ-﷿ﹰ-﻿]/.test(ch)) return 'rtl';
      if(/[A-Za-zÀ-ɏͰ-῿぀-鿿가-힯]/.test(ch)) return 'ltr';
    }
    return 'ltr';
  }
  function emSender(fromHeader){
    const s = String(fromHeader || '').trim();
    const m = s.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
    return m ? { name: m[1].trim(), addr: m[2].trim() } : { name: '', addr: s };
  }
  function emTz(){ // منطقة جهاز المستخدم للبرومبت والتقويم — الخادم يتحقّق منها ويرجع لدبي إن لم تصحّ
    try{ return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }catch(e){ __swallow(e, "misc:app-12-studios#5"); return ''; }
  }
  function emAiMsg(code){
    return (code === 'nokey' || code === 'badkey') ? t('emailAsst_draftNoKey') : (code === 'busy' ? t('emailAsst_draftBusy') : t('emailAsst_draftFailed'));
  }
  /* v-audit-search (srv-search-6/7): خطأ الخادم رمز يُترجم هنا بلغة الواجهة — كان جملة عربيّة ثابتة («الجلسة منتهية…»، «لم يتم ربط
     Gmail بعد»، «صيغة الوقت غير صحيحة») أو نصّ Gmail الخامّ بالإنجليزيّة لكلّ اللغات. صلاحيّة ناقصة/مسحوبة = «أعد الربط» وزرّ الربط ظاهر. */
  const EM_SCOPE = { wide30: 'axSearchEmScope30', latest: 'axSearchEmScopeLatest', empty: 'axSearchEmScopeEmpty' };
  function emErrText(d){
    const c = String((d && (d.code || d.error)) || '');
    if((d && (d.needsReauth || d.notConnected)) || c === 'needs_reauth' || c === 'not_connected') return T().notConnected;
    if(c === 'session_expired') return t('axSearchSessionExpired');
    if(c === 'bad_event') return t('axSearchEmBadEvent');
    return t('svcPaused');
  }
  function emReconnect(){ connectBox.style.display = 'block'; emPrefetchTicket(); }

  /* v-email-cache (البندان ١ و٩): القائمة تُرسم فورًا بلا انتظار ذكاء، والمسوّدات الناقصة تُطلب رسالةً رسالة (ثلاث معًا)
     فتملأ بطاقاتها، والمحفوظ يأتي جاهزًا من الخادم. «إعادة توليد» وحدها تكتب المسوّدة من جديد، و«المزيد» يُلحق الصفحة
     التالية. حين تكتمل كلّها تُرتَّب البطاقات بالأولويّة — إلّا إن كان المستخدم داخل إحداها (لا تقفز البطاقة من تحته). */
  const EM_ORDER = { urgent: 0, normal: 1, low: 2 };
  const moreBtn = $('#emailAssistMoreBtn');
  let emRun = 0;
  let emQueue = [];
  let emActive = 0;
  let emNext = '';
  let emKeyShown = false;

  function emRank(p){ return Object.prototype.hasOwnProperty.call(EM_ORDER, p) ? EM_ORDER[p] : 1; }
  function emBody(extra){
    return JSON.stringify(Object.assign({ token: localStorage.getItem('aiapp_auth_token'), lang: (typeof lang !== 'undefined' && lang) || localStorage.getItem('aiapp_lang') || 'ar', tz: emTz() }, extra || {}));
  }
  function emKeyLine(code, detail){ // سطر المفتاح مرّة واحدة فوق القائمة، لا في كلّ بطاقة
    if(emKeyShown) return;
    emKeyShown = true;
    const line = (code === 'fallback' ? t('emailAsst_draftFallback') : emAiMsg(code)) + (detail ? ' (' + detail + ')' : '');
    setStatus([statusEl.style.display === 'none' ? '' : statusEl.textContent, line].filter(Boolean).join('\n'));
  }

  function fillCard(card, mail){
    const tr = T();
    const dir = emDir(mail.lang);
    const draftEl = card.querySelector('.emailDraftInput');
    const st = card.querySelector('.emailCardStatus');
    const meet = card.querySelector('.emailMeet');
    card.querySelector('.emailSnip').setAttribute('dir', dir);
    draftEl.setAttribute('dir', dir);
    draftEl.value = mail.draft || '';
    draftEl.disabled = !!mail.pending;
    draftEl.placeholder = mail.pending ? tr.drafting : '';
    card.querySelector('.emailPrio').textContent = mail.priority ? priorityLabel(mail.priority) : '';
    card.querySelector('.emailSendBtn').disabled = !!mail.pending;
    card.querySelector('.emailRegenBtn').disabled = !!mail.pending;
    card.querySelector('.emailCalBtn').style.display = mail.meeting ? '' : 'none';
    meet.style.display = mail.meeting ? '' : 'none';
    meet.textContent = mail.meeting ? '📅 ' + String(mail.meeting.title || '') + ' — ' + String(mail.meeting.start || '').replace('T', ' ') : '';
    const trans = card.querySelector('.emailTrans');
    const gloss = card.querySelector('.emailGloss');
    trans.style.display = mail.translation ? '' : 'none';
    card.querySelector('.emailTransTxt').textContent = mail.translation || '';
    gloss.style.display = mail.draftGloss && !mail.pending ? '' : 'none';
    card.querySelector('.emailGlossTxt').textContent = mail.draftGloss || '';
    const keyErr = mail.draftError === 'nokey' || mail.draftError === 'badkey';
    const msg = mail.draftError && !(keyErr && emKeyShown) ? emAiMsg(mail.draftError) : '';
    st.style.display = msg ? 'block' : 'none';
    st.textContent = msg;
  }

  function buildCard(mail){
    const tr = T();
    const card = document.createElement('div');
    card.__emMail = mail;
    card.style.cssText = 'background:var(--panel2,#111); border:1px solid var(--border,#333); border-radius:10px; padding:12px;';
    card.innerHTML =
      '<div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start;">' +
        '<div style="min-width:0;">' +
          '<div class="emailSubj" dir="auto" style="font-size:12.5px; font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></div>' +
          '<div class="emailFrom" style="font-size:11.5px; color:var(--muted,#999); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"><bdi class="emailFromName"></bdi> <bdi class="emailFromAddr" dir="ltr"></bdi></div>' +
        '</div>' +
        '<span class="emailPrio" style="font-size:11.5px; white-space:nowrap;"></span>' +
      '</div>' +
      '<div class="emailSnip" style="font-size:12px; color:var(--muted,#999); margin-top:6px;"></div>' +
      '<div class="emailTrans" dir="auto" style="display:none; font-size:12px; margin-top:6px; padding:8px 10px; border-radius:8px; background:var(--panel,#1a1a1a); border:1px solid var(--border,#333); line-height:1.7;"><b class="emailTransLbl"></b> <span class="emailTransTxt"></span></div>' +
      '<textarea class="emailDraftInput" rows="4" style="width:100%; margin-top:8px; resize:vertical; font-size:13px; font-family:inherit; line-height:1.6;"></textarea>' +
      '<div class="emailGloss" dir="auto" style="display:none; font-size:11.5px; color:var(--muted,#999); margin-top:4px; line-height:1.7;"><b class="emailGlossLbl"></b> <span class="emailGlossTxt"></span></div>' +
      '<div style="display:flex; gap:8px; margin-top:8px; flex-wrap:wrap;">' +
        '<button type="button" class="btn primary emailSendBtn" style="flex:1; min-width:110px;"></button>' +
        '<button type="button" class="btn emailRegenBtn" style="flex:1; min-width:110px;"></button>' +
        '<button type="button" class="btn emailIgnoreBtn" style="flex:1; min-width:110px;"></button>' +
        '<button type="button" class="btn emailCalBtn" style="flex:1; min-width:110px; display:none;"></button>' +
      '</div>' +
      '<div class="emailMeet" dir="auto" style="font-size:11.5px; color:var(--muted,#999); margin-top:6px; display:none;"></div>' +
      '<div class="emailCardStatus" style="display:none; font-size:12px; margin-top:6px; text-align:center;"></div>';

    const sendBtn = card.querySelector('.emailSendBtn');
    const regenBtn = card.querySelector('.emailRegenBtn');
    const ignoreBtn = card.querySelector('.emailIgnoreBtn');
    const draftEl = card.querySelector('.emailDraftInput');
    const cardStatus = card.querySelector('.emailCardStatus');
    const calBtn = card.querySelector('.emailCalBtn');
    const who = emSender(mail.from);
    card.querySelector('.emailSubj').textContent = mail.subject || '';
    card.querySelector('.emailFrom').setAttribute('dir', emTextDir(who.name || who.addr));
    card.querySelector('.emailFromName').textContent = who.name;
    card.querySelector('.emailFromAddr').textContent = who.name ? '<' + who.addr + '>' : who.addr;
    card.querySelector('.emailSnip').textContent = mail.snippet || '';
    card.querySelector('.emailTransLbl').textContent = tr.translation;
    card.querySelector('.emailGlossLbl').textContent = tr.draftMeaning;
    sendBtn.textContent = tr.send;
    regenBtn.textContent = tr.regen;
    ignoreBtn.textContent = tr.ignore;
    calBtn.textContent = tr.addToCalendar;
    fillCard(card, mail);

    regenBtn.addEventListener('click', () => { emQueueDraft(card, mail, true); });

    calBtn.addEventListener('click', async () => {
      if(!mail.meeting) return;
      calBtn.disabled = true;
      cardStatus.style.display = 'block';
      cardStatus.textContent = tr.addingEvent;
      try{
        const token = localStorage.getItem('aiapp_auth_token');
        const r = await fetch('/api/email-calendar', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, title: mail.meeting.title, start: mail.meeting.start, durationMin: mail.meeting.durationMin || 60, tz: mail.meeting.tz || emTz(), description: (mail.subject || '') + '\n' + (mail.from || '') }),
        });
        const d = await r.json();
        if(!r.ok){
          if(d && d.needsReauth){ emReconnect(); throw new Error(tr.calReauth); } // v-audit-search: «أعد الربط» ومعه زرّ الربط
          throw new Error(emErrText(d)); // v-audit-search
        }
        cardStatus.textContent = tr.eventAdded;
        calBtn.textContent = tr.eventAdded;
      }catch(e){
        cardStatus.textContent = tr.error + (e && e.message ? e.message : String(e));
        calBtn.disabled = false;
      }
    });

    sendBtn.addEventListener('click', async () => {
      const text = (draftEl.value || '').trim();
      if(!text) return;
      sendBtn.disabled = true; ignoreBtn.disabled = true;
      cardStatus.style.display = 'block';
      cardStatus.textContent = tr.sending;
      try{
        const token = localStorage.getItem('aiapp_auth_token');
        const r = await fetch('/api/email-send', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, threadId: mail.threadId, to: extractEmailAddress(mail.from), subject: mail.subject, text, messageIdHeader: mail.messageIdHeader }),
        });
        const d = await r.json();
        if(!r.ok){ if(d && d.needsReauth) emReconnect(); throw new Error(emErrText(d)); } // v-audit-search: صلاحيّة الإرسال ناقصة = زرّ الربط
        cardStatus.textContent = tr.sent;
        setTimeout(() => { card.remove(); }, 1200);
      }catch(e){
        cardStatus.textContent = tr.error + (e && e.message ? e.message : String(e));
        sendBtn.disabled = false; ignoreBtn.disabled = false;
      }
    });

    ignoreBtn.addEventListener('click', async () => {
      sendBtn.disabled = true; ignoreBtn.disabled = true;
      cardStatus.style.display = 'block';
      try{
        const token = localStorage.getItem('aiapp_auth_token');
        const pattern = extractEmailAddress(mail.from);
        const r = await fetch('/api/email-ignore', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, pattern }),
        });
        const d = await r.json();
        if(!r.ok) throw new Error(emErrText(d)); // v-audit-search
        cardStatus.textContent = tr.ignored;
        setTimeout(() => { card.remove(); }, 1000);
      }catch(e){
        cardStatus.textContent = tr.error + (e && e.message ? e.message : String(e));
        sendBtn.disabled = false; ignoreBtn.disabled = false;
      }
    });
    return card;
  }

  function emQueueDraft(card, mail, regen){
    mail.pending = true;
    mail.draftError = undefined;
    fillCard(card, mail);
    emQueue.push({ card, mail, regen: !!regen, run: emRun });
    emPump();
  }
  function emPump(){
    while(emActive < 3 && emQueue.length){
      const job = emQueue.shift();
      emActive++;
      emDraft(job).finally(() => {
        emActive--;
        emPump();
        if(!emActive && !emQueue.length && job.run === emRun) emSortCards();
      });
    }
  }
  async function emDraft(job){
    const mail = job.mail;
    try{
      const r = await fetch('/api/email-list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: emBody({ draftFor: mail.id, threadId: mail.threadId || '', regen: job.regen }) });
      const d = await r.json();
      if(job.run !== emRun) return;
      if(!r.ok || (d && d.notConnected)) throw new Error((d && d.error) || 'draft failed'); /* «غير مربوط» صار ٢٠٠ — يبقى فشل مسوّدة */
      if(d.draft){ // فشل «إعادة توليد» لا يمسح المسوّدة القائمة
        mail.draft = d.draft;
        mail.priority = d.priority || 'normal';
        mail.lang = d.lang || '';
        mail.meeting = d.meeting || null;
        mail.translation = d.translation || '';
        mail.draftGloss = d.draftGloss || '';
      }
      mail.draftError = d.draftError || undefined;
      if(d.draftError === 'nokey' || d.draftError === 'badkey') emKeyLine(d.draftError, d.aiErrorDetail || '');
      else if(d.ownerNote) emKeyLine('fallback', d.ownerNote);
    }catch(e){
      if(job.run !== emRun) return;
      __swallow(e, "misc:app-12-studios#6");
      mail.draftError = 'failed';
    }
    mail.pending = false;
    fillCard(job.card, mail);
  }
  function emSortCards(){
    const ae = document.activeElement;
    if(ae && listEl.contains(ae)) return;
    const cards = Array.prototype.slice.call(listEl.children).filter((c) => c.__emMail);
    const sorted = cards.map((c, i) => ({ c, i })).sort((a, b) => (emRank(a.c.__emMail.priority) - emRank(b.c.__emMail.priority)) || (a.i - b.i));
    if(sorted.every((x, k) => x.i === k)) return;
    sorted.forEach((x) => listEl.appendChild(x.c));
  }

  function renderEmails(emails, append){
    const tr = T();
    if(!append) listEl.innerHTML = '';
    if(!append && (!emails || !emails.length)){
      listEl.innerHTML = '<div style="text-align:center; font-size:13px; color:var(--muted,#999); padding:20px 0;">' + tr.empty + '</div>';
      return;
    }
    const shown = {};
    if(append) Array.prototype.slice.call(listEl.children).forEach((c) => { if(c.__emMail && c.__emMail.threadId) shown[c.__emMail.threadId] = 1; });
    (emails || []).forEach((mail) => {
      if(mail.threadId && shown[mail.threadId]) return; // v-email-thread: المحادثة بطاقة واحدة حتّى عبر الصفحات
      if(mail.threadId) shown[mail.threadId] = 1;
      const card = buildCard(mail);
      listEl.appendChild(card);
      if(mail.pending) emQueueDraft(card, mail, false);
    });
  }

  async function loadEmails(append){
    const tr = T();
    const more = append === true; // نقرة «تحديث» تمرّر حدثًا لا true
    if(!more){ emRun++; emQueue = []; emNext = ''; emKeyShown = false; lastLoadedEmails = []; listEl.innerHTML = ''; setStatus(tr.loading); }
    if(moreBtn) moreBtn.style.display = 'none';
    const run = emRun;
    try{
      const r = await fetch('/api/email-list', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: emBody(more && emNext ? { page: emNext } : {}),
      });
      const d = await r.json();
      if(run !== emRun) return;
      /* «غير مربوط» يصل ٢٠٠ (حالة طبيعيّة لا خطأ — كان ٤٠٠ يطبع طلبًا فاشلًا عند كلّ فتح) فيُفحص قبل r.ok */
      if(d.notConnected || d.needsReauth || (!r.ok && /invalid_grant/i.test(String(d.error || '')))){ /* v-audit-search: needsReauth = صلاحيّة ناقصة */
        connectBox.style.display = 'block';
        connectedBox.style.display = 'none';
        setStatus(d.notConnected ? '' : T().notConnected);
        emPrefetchTicket(); // v-oauth-bind
        return;
      }
      if(!r.ok) throw new Error(emErrText(d) + (d && d.aiErrorDetail ? ' (' + d.aiErrorDetail + ')' : '')); // v-audit-search: التفصيل للمالك وحده من الخادم
      gmailLabel.textContent = d.gmailAddress || '';
      if(!more){
        // v-email-scope: الخادم يشرح نطاق ما عرضه (أو أن الوارد فارغ) بدل الصمت.
        // v-email-safe: ومفتاح الكتابة الناقص سطرٌ واضح فوق القائمة؛ v-email-claude: والاحتياط للمالك (اسم المتغيّر للمالك وحده من الخادم).
        const detail = d.aiErrorDetail ? ' (' + d.aiErrorDetail + ')' : '';
        const aiLine = d.aiError ? emAiMsg(d.aiError) + detail : (d.aiNote ? t('emailAsst_draftFallback') + detail : '');
        if(aiLine) emKeyShown = true;
        const scopeLine = EM_SCOPE[d.scope] ? t(EM_SCOPE[d.scope]) : (d.note || ''); // v-audit-search (srv-search-7): رمز النطاق بلغة الواجهة
        setStatus([scopeLine, aiLine].filter(Boolean).join('\n'));
      }
      const emails = d.emails || [];
      lastLoadedEmails = lastLoadedEmails.concat(emails);
      renderEmails(emails, more);
      emNext = d.next || '';
      if(moreBtn){ moreBtn.style.display = emNext ? '' : 'none'; moreBtn.disabled = false; }
    }catch(e){
      setStatus(tr.error + (e && e.message ? e.message : String(e)));
    }
  }
  if(moreBtn) moreBtn.addEventListener('click', () => { moreBtn.disabled = true; loadEmails(true); });

  function applyStaticText(){
    const tr = T();
    const setTxt = (sel, val) => { const el = $(sel); if(el) el.textContent = val; };
    setTxt('#emailAssistHeaderTitle', tr.title);
    setTxt('#emailAssistDisclaimer', tr.disclaimer);
    setTxt('#emailAssistConnectText', tr.connectText);
    if(connectBtn) connectBtn.textContent = tr.connectBtn;
    setTxt('#emailAssistRefreshLabel', tr.refresh);
    setTxt('#emailAssistVoiceLabel', tr.voiceBtn);
    setTxt('#emailAssistMoreBtn', tr.more);
  }

  function buildEmailSummaryText(){
    const isEn = en();
    const emails = lastLoadedEmails || [];
    if(!emails.length) return '';
    const urgentOnes = emails.filter(m => m.priority === 'urgent');
    const senderName = (from) => String(from || '').replace(/<[^>]*>/g, '').replace(/["']/g, '').trim() || (isEn ? 'unknown sender' : 'مرسل غير معروف');
    let s;
    if(isEn){
      s = 'Hello! You have ' + emails.length + ' emails waiting. ';
      if(urgentOnes.length) s += urgentOnes.length + ' of them are urgent. ';
      emails.slice(0, 5).forEach((m, i) => {
        s += 'Email ' + (i + 1) + ': from ' + senderName(m.from) + ', subject: ' + (m.subject || 'no subject') + '. ';
      });
      if(emails.length > 5) s += 'Plus ' + (emails.length - 5) + ' more emails.';
    }else{
      s = 'هلا! عندك ' + emails.length + ' إيميلات بانتظارك. ';
      if(urgentOnes.length) s += 'منها ' + urgentOnes.length + ' عاجلة. ';
      emails.slice(0, 5).forEach((m, i) => {
        s += 'الإيميل ' + (i + 1) + ': من ' + senderName(m.from) + '، بخصوص: ' + (m.subject || 'بدون عنوان') + '. ';
      });
      if(emails.length > 5) s += 'وبعد عندك ' + (emails.length - 5) + ' إيميلات إضافية.';
    }
    return s;
  }

  if(voiceBtn) voiceBtn.addEventListener('click', async () => {
    const tr = T();
    if(emailSummaryAudio){ try{ emailSummaryAudio.pause(); }catch(e){ __swallow(e, "misc:app-12-studios#1"); } emailSummaryAudio = null; voiceBtn.style.opacity = ''; setStatus(''); return; }
    const text = buildEmailSummaryText();
    if(!text){ setStatus(tr.voiceEmpty); setTimeout(() => setStatus(''), 2500); return; }
    voiceBtn.disabled = true;
    setStatus(tr.voiceLoading);
    try{
      /* v-tts-gemini: بصوت مها نفسه (جنسه ولهجته من «الصوت» في الإعدادات)، ويُعدّ على الحساب لا على العنوان.
         - كان «nova» من المحرّك الثاني الذي تحذفه OpenAI في ٦ يناير ٢٠٢٧.
         - الفشل رسالة مترجمة (__studioErrMsg) لا نصّ الخادم، فقد كان يُظهر للمستخدم «OpenAI error: …». */
      const resp = await fetch('/api/tts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voice: 'maha', gender: localStorage.getItem('aiapp_voice_gender') || 'female', lang: en() ? 'en' : 'ar', dialect: ttsDialectSetting(), token: ttsAuthToken(), guestId: ttsGuestId(), text: text.slice(0, 4000) })
      });
      if(!resp.ok) throw new Error(resp.status === 402 ? 'daily_limit_reached' : resp.status === 401 ? 'auth_required' : 'tts_failed');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      emailSummaryAudio = new Audio(url);
      emailSummaryAudio.onended = () => { emailSummaryAudio = null; voiceBtn.style.opacity = ''; };
      voiceBtn.style.opacity = '0.6';
      setStatus('');
      await emailSummaryAudio.play();
    }catch(e){
      setStatus(__studioErrMsg(e, 'svcPaused')); // v-tts-gemini: الرموز المعروفة بالـ١٤ لغة، ونصّ الخطأ الخامّ للمالك وحده
    }finally{
      voiceBtn.disabled = false;
    }
  });

  btnOpen.addEventListener('click', () => {
    modal.style.display = 'flex';
    applyStaticText();
    if(typeof closeHeaderMenu === 'function') closeHeaderMenu();
    const token = localStorage.getItem('aiapp_auth_token');
    if(!token){
      connectBox.style.display = 'block';
      connectedBox.style.display = 'none';
      return;
    }
    // Try loading directly — if not connected yet, loadEmails() will show the connect box.
    connectBox.style.display = 'none';
    connectedBox.style.display = 'block';
    loadEmails();
  });
  btnClose.addEventListener('click', () => { modal.style.display = 'none'; });
  modal.addEventListener('click', (e) => { if(e.target === modal) modal.style.display = 'none'; });

  /* v-oauth-bind: state كان رمز الجلسة نفسه (٣٠ يومًا) — يمرّ في روابط جوجل وسجلّاتها، ومن أكمل رابطًا يحمل رمز
     غيره رُبطت Gmail الخاصّة به بحساب ذلك الغير. الآن تذكرة ربط من الخادم (استعمال واحد، عشر دقائق) تُسكّ مسبقًا
     حين يظهر زرّ الربط، فيبقى فتح سفاري في غلاف الآيفون داخل لمسة المستخدم بلا انتظار شبكة قبله. */
  /* v-audit-search (srv-search-7): التنبيه كان عربيًّا دائمًا ويعرض الرمز الخامّ (session_expired، access_denied…) — الآن نصّ بلغة
     الواجهة: الإلغاء في صفحة جوجل، والصلاحيّات الناقصة، وما سواهما «حاول مرّة ثانية» (التذكرة والشبكة والخادم علاجها واحد). */
  const emLinkError = (err) => alert('⚠️ ' + t(err === 'access_denied' ? 'axSearchEmLinkDenied' : (err === 'missing_scopes' ? 'axSearchEmLinkScopes' : 'axSearchEmLinkFailed')));
  let emTicket = null; // { t: التذكرة، at: وقت سكّها، tok: الجلسة التي سكّتها — حساب آخر على الجهاز نفسه لا يستعملها }
  /* v-audit-main-b (userdata-4 × v-owner-reset-records): Gmail المربوط صار إثبات استرجاع عند المالك، فمن وضع كلمة مروره يكتبها لسكّ التذكرة (الخادم
     يردّ password_required · wrong_password · too_many). خانة كلمة مرور تظهر فوق زرّ الربط لمن يحتاجها وحده (السكّ المسبق يكشفه)، بنصوص قائمة بالـ١٤
     لغة كخانة ربط الهاتف في «حسابي»: acctCurrentPasswordLabel · acctDeleteWrongPass · acctDeleteTooMany. Enter فيها = الربط. */
  let emPass = null, emPassMsg = null;
  function emPassBox(show, code){
    if(!emPass && show){
      emPass = document.createElement('input');
      emPass.type = 'password';
      emPass.id = 'emailAssistPassword';
      emPass.setAttribute('autocomplete', 'current-password');
      emPass.setAttribute('dir', 'auto');
      emPass.style.cssText = 'display:block; width:100%; box-sizing:border-box; height:44px; margin-top:12px; padding:0 10px; border-radius:var(--r-2);';
      emPass.addEventListener('keydown', (ev) => { if(ev.key === 'Enter'){ ev.preventDefault(); connectBtn.click(); } });
      emPassMsg = document.createElement('p');
      emPassMsg.id = 'emailAssistPasswordMsg';
      emPassMsg.style.cssText = 'margin:8px 0 0; font-size:12.5px;';
      connectBox.insertBefore(emPass, connectBtn);
      connectBox.insertBefore(emPassMsg, connectBtn);
    }
    if(!emPass) return;
    const bad = !!show && (code === 'wrong_password' || code === 'too_many'); // سطر أحمر للخطأ وحده — «كلمة المرور الحالية» في الخانة نفسها
    emPass.style.display = show ? 'block' : 'none';
    emPassMsg.style.display = bad ? 'block' : 'none';
    emPass.placeholder = t('acctCurrentPasswordLabel');
    emPassMsg.textContent = bad ? t(code === 'wrong_password' ? 'acctDeleteWrongPass' : 'acctDeleteTooMany') : '';
    emPassMsg.style.color = '#ef4444';
    if(!show) emPass.value = '';
  }
  async function emMintTicket(token, password){
    const body = { token };
    if(password) body.password = password;
    const r = await fetch('/api/system?action=email-link-ticket', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    let d = null;
    try{ d = await r.json(); }catch(e){ __swallow(e, "misc:app-12-studios#3"); }
    if(!r.ok || !d || !d.ticket) throw Object.assign(new Error((d && d.error) || ('HTTP ' + r.status)), { code: d && d.code });
    return d.ticket;
  }
  function emPrefetchTicket(){
    const tok = localStorage.getItem('aiapp_auth_token');
    if(!tok) return;
    emMintTicket(tok).then((tk) => { emTicket = { t: tk, at: Date.now(), tok }; emPassBox(false); }, (e) => {
      emTicket = null;
      if(e && e.code === 'password_required') emPassBox(true, 'password_required'); // v-audit-main-b: الخانة قبل النقر لمن وضع كلمته
      else __swallow(e, "misc:app-12-studios#4");
    });
  }

  connectBtn.addEventListener('click', () => {
    const token = localStorage.getItem('aiapp_auth_token');
    if(!token){
      modal.style.display = 'none';
      const authBtn = $('#btnAuthToggle');
      if(authBtn) authBtn.click();
      return;
    }
    const go = (ticket) => {
      /* v-email-start-server: الرابط كان يُبنى هنا بـ window.location.origin ومعرّف
         عميل مكتوب، بينما يبادل الخادم بـ SITE_URL ومعرّف البيئة — وجوجل تشترط
         تطابق redirect_uri حرفًا بحرف، فكان الربط يفشل («مساعد الإيميل لا يعمل»).
         الآن الخادم يبني الرابط بقيمه هو نفسها. (api/_lib/email-google-start.js) */
      const emStartUrl = '/api/system?action=email-google-start&state=' + encodeURIComponent(ticket);
      /* v-google-safari: داخل تطبيق الآيفون تفويض جوجل داخل الويب-فيو يفشل
         (نفس علة الدخول) — نفتح سفاري، والربط يُخزَّن في الخادم تحت حساب
         المستخدم فيظهر عند العودة والتحديث. */
      let emIosWrap = false;
      /* v-google-safari-2: الكشف بجسر كاباسيتور «bridge» — الغلاف الفعلي بلا جسور omran */
      try { emIosWrap = !!(window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : window.Capacitor.isNative)); } catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:3127'); /* guard-ok */ }
      try { if(!emIosWrap){ const mh = window.webkit && window.webkit.messageHandlers; emIosWrap = !!(mh && (mh.bridge || mh.omranShare || mh.omranPdf)); } } catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:3128'); /* guard-ok */ }
      if (emIosWrap) { window.open(location.origin + emStartUrl, '_blank'); emPrefetchTicket(); return; }
      window.location.href = emStartUrl;
    };
    // v-oauth-bind: state تذكرة الربط لا رمز الجلسة — المسكوكة مسبقًا تُستعمل مرّة إن لم تقدم، وإلّا تُسكّ الآن.
    const fresh = (emTicket && emTicket.tok === token && Date.now() - emTicket.at < 8 * 60 * 1000) ? emTicket.t : '';
    emTicket = null;
    if(fresh){ go(fresh); return; }
    const pw = (emPass && emPass.style.display !== 'none') ? emPass.value : ''; // v-audit-main-b (userdata-4)
    connectBtn.disabled = true;
    emMintTicket(token, pw).then((tk) => { emPassBox(false); go(tk); }, (e) => {
      if(e && (e.code === 'password_required' || e.code === 'wrong_password' || e.code === 'too_many')){ emPassBox(true, e && e.code); if(emPass) emPass.focus(); return; }
      emLinkError(e && e.message ? e.message : String(e));
    }).finally(() => { connectBtn.disabled = false; });
  });

  refreshBtn.addEventListener('click', loadEmails);
  /* v-hw-webview: في WebView حزمة هواوي تفويض جوجل يُفتح في المتصفّح (WebView يحوّل النطاقات الأخرى إليه) والربط
     يُحفظ في الخادم، لكنّ التطبيق حين يعود يبقى على «اربط Gmail» — عند الرجوع للتطبيق يُعاد فتح الأداة فتظهر الرسائل. */
  if(typeof document.addEventListener === 'function') document.addEventListener('visibilitychange', () => {
    if(document.visibilityState !== 'visible' || typeof omranHwWebView !== 'function' || !omranHwWebView()) return;
    if(modal.style.display === 'flex' && connectBox.style.display !== 'none' && localStorage.getItem('aiapp_auth_token')) btnOpen.click();
  });

  // Handle the redirect back from /api/email-callback (?emailconnected=1 or ?emailerror=...)
  (function(){
    try{
      const params = new URLSearchParams(window.location.search);
      const connected = params.get('emailconnected');
      const err = params.get('emailerror');
      if(connected || err){
        const cleanUrl = window.location.origin + window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
        if(connected){
          setTimeout(() => { btnOpen.click(); }, 300);
        }
        if(err){
          setTimeout(() => { emLinkError(err); }, 300);
        }
      }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-12-studios:3164'); /* ignore */ }
  })();
})();
