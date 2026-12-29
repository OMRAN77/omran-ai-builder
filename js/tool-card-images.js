/* Tool card photo upgrade: visual-only; preserves every existing button and handler. */
(function(){
  'use strict';
  /* v-tools-clean (المالك ٥ سبتمبر: «جبتلك الصور نظيفة — غيّر الصور كاملة بالترتيب ونفس المقاس مع 14 لغة»):
     ثماني عشرة صورة نظيفة بلا نصّ مطبوع، كلها بمقاس واحد 1200×720، لكل اللغات بما فيها العربية.
     العنوان والوصف يُكتبان نصًّا مترجمًا فوق البطاقة (tcMeta) بالـ14 لغة. */
  /* v-gpu-lite (فيديو المالك ٢٣ سبتمبر «التطبيق كامل يشوش»): البطاقة تُعرض 173×96 على الجوّال (~300 على الكمبيوتر)،
     والأصل 1200×720 يكلّف 3.3MB من ذاكرة الرسم لكلّ واحدة — ثماني عشرة = ~60MB، فتمتلئ ذاكرة معالج الرسوم في
     أندرويد وتظهر مستطيلات سوداء فوق البطاقات. نسخة عرض 600×360 في assets/tool-cards/s (الأصول باقية في clean/). */
  var CLEAN_V = '5';      // v-rab3-card (5): new «غرفة الربع» image under the same name — a new tag so no device keeps the old one
  var IDS = ['btnPortraitStyle','btnQuickTemplates','btnVideoMaker','btnDesignAI','btnFashionAI','btnStudioAI','btnAdStudio','btnStocks','btnOmranTV','btnQibla','btnExpense','btnOmranEdu','btnConstruction','btnReligion','btnCV','btnDocs','btnFeedback','btnEmailAssist','btnTalkRoom'];
  var TOOL_PHOTOS = {};
  IDS.forEach(function(id){ TOOL_PHOTOS[id] = '/assets/tool-cards/s/' + id + '.jpg?v=' + CLEAN_V; });
  function isAr(){ return String(document.documentElement.lang || 'ar').toLowerCase().indexOf('ar') === 0; }
  /* v-rab3-card (المالك ١٨ ديسمبر: «احذف الصوره الي غرفة الربع وحط هذي مع 14 لغة الاسامي» ثمّ «هي الصوره بدون اسامي انته اكتب عليها»): صورة واحدة للوضعين بدل صورتَي
     v-talk-room-themes (الفاتحة حُذفت). الأصل في assets/tool-cards/full/btnTalkRoom-original.webp، والبطاقة هي الصورة كاملة بتصميمها
     (المالك: «لا تخرب اي شي ولا الصوره») — قصّ الحافّتين لإطار 5:3 فقط (٢٫٩٪ من كلّ جانب، تقصّه البطاقة أصلًا)؛ والاسم بالـ١٤ لغة نصّ التطبيق. */
  /* ثمّ «الي بي العربي خلها نفسها لا تغير اي شي فيها الي طرشتها»: بالعربيّة صورته الأولى كما هي (بخطّ «غرفة الربع» واللافتة فيها)
     — تصغير لمقاس البطاقة فقط بنسبتها، بلا قصّ (الأصل full/btnTalkRoom-ar-original.webp) — واسم التطبيق فوقها يختفي فلا يتكرّر الاسم
     (يبقى للقارئ الصوتيّ). اللغات الثلاث عشرة الأخرى: الصورة بلا أسماء والاسم نصّ مترجم فوقها. */
  var AR_ART = { btnTalkRoom: 1 };
  function arArt(id){ return !!AR_ART[id] && isAr(); }
  function srcFor(id){ return arArt(id) ? '/assets/tool-cards/s/' + id + '-ar.jpg?v=' + CLEAN_V : TOOL_PHOTOS[id]; }
  function nameOverArt(id, btn){
    var m = btn.querySelector('.tcMeta');
    if(m) m.style.opacity = arArt(id) ? '0' : '';      // opacity, not display/visibility: the name stays the card's accessible text
    /* the card frame (16:10) is narrower than the image (1.77): the frame sits on its left edge so the neon sign at the top-left shows
       whole; what the frame leaves out is the right edge (a lantern and the railing) */
    var im = btn.querySelector('img.toolPhotoImage');
    if(im){ if(arArt(id)) im.style.setProperty('object-position', '0% 45%', 'important'); else im.style.removeProperty('object-position'); }
  }

  /* v-shelf-paint-throttle (فيديو المالك ٢٨ سبتمبر — بعد ١٫٣٫١٢: صفوف كاملة تفرغ عند تمرير لوحة
     الأدوات على هواوي، بينما السهمان (طبقة تركيب مستقلّة) يبقيان مرسومين — علامة «تأخّر رسم» الموثّقة
     في PITFALLS (فخّ ٢٤ سبتمبر v-modal-img-release)، لا تلف ذاكرة (تلك عالجها 1.3.12 بالفعل). السحب
     السريع يكشف عدّة أزرار دفعة واحدة فيطلق __omranWhenSeen لكلّ واحد فورًا: عدّة new Image() تتزاحم
     على فكّ الترميز في نفس الإطار فتتأخّر الطبقة الرئيسيّة. طابور بحدّ تزامن يبعثر العمل زمنيًّا
     بدل تصغير الصور (نزلت أصلًا لـ600×360 في v-gpu-lite) — لم يُختبر على الجهاز نفسه بعد؛ يحتاج تأكيد المالك. */
  var TC_MAX_CONCURRENT = 3;
  var tcActive = 0;
  var tcQueue = [];
  function tcNext(){
    if(tcActive >= TC_MAX_CONCURRENT) return;
    var job = tcQueue.shift();
    if(!job) return;
    tcStartLoad(job.id, job.src);
  }
  function tcStartLoad(id, src){
    var button = document.getElementById(id);
    if(!button){ tcNext(); return; }
    tcActive++;
    var preload = new Image();
    preload.onload = function(){
      tcActive--;
      var oldImage = button.querySelector('img.stp3d');
      var media = button.querySelector('.tcMedia');
      if(button.classList.contains('hasToolPhoto')){ tcNext(); return; }
      if(oldImage){
        oldImage.src = src;
        oldImage.classList.add('toolPhotoImage');
      } else {
        oldImage = document.createElement('img');
        oldImage.className = 'stp3d toolPhotoImage';
        oldImage.loading = 'lazy';
        oldImage.alt = '';
        oldImage.src = src;
      }
      oldImage.width = 600;
      oldImage.height = 360;
      if(!media){ media = document.createElement('span'); media.className = 'tcMedia'; button.insertBefore(media, button.firstChild); }
      media.appendChild(oldImage);
      var live = button.querySelector('.tcLive'); if(live) media.appendChild(live);
      button.classList.add('has3d', 'hasToolPhoto');
      nameOverArt(id, button);
      tcNext();
    };
    preload.onerror = function(){ tcActive--; button.__tcLoading = null; /* Keep the existing icon when a photo cannot load. */ tcNext(); };
    preload.src = src;
  }
  function upgradeButton(id, src){
    var button = document.getElementById(id);
    if(!button) return;
    var cur = button.querySelector('img.stp3d.toolPhotoImage');
    if(button.classList.contains('hasToolPhoto')){
      if(cur && cur.getAttribute('src') !== src){ cur.src = src; }
      nameOverArt(id, button);
      button.classList.remove('toolPhotoCard');
      return;
    }
    /* سباق تحميل: نداءان متتاليان قبل اكتمال أول تحميل كانا يضيفان صورتين للزر (لقطة المالك: اقتراحات) */
    if(button.__tcLoading === src) return;
    button.__tcLoading = src;
    if(tcActive < TC_MAX_CONCURRENT) tcStartLoad(id, src);
    else tcQueue.push({ id: id, src: src });
  }

  /* v-tools-14 (المالك: «ترتب مكان واحد وكأنه ما عندي 14 لغة»): خارج العربية تُبنى البطاقة
     نفسها نصًّا مترجمًا — العنوان، الوصف، والسهم — بدل عنوان وحيد وفراغ. */
  function subFor(id){
    var k = 'tcSub_' + id;
    try{ if(typeof window.t === 'function'){ var v = window.t(k); if(v && v !== k) return v; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'tool-card-images:83'); /* guard-ok */ }
    try{ var I = window.I18N, L = document.documentElement.lang || 'en'; if(I){ if(I[L] && I[L][k]) return I[L][k]; if(I.en && I.en[k]) return I.en[k]; } }catch(e){ typeof __swallow === 'function' && __swallow(e, 'tool-card-images:84'); /* guard-ok */ }
    return '';
  }
  /* v-tools-accent (المالك ٥ سبتمبر): لون تمييزي لكل أداة + أيقونة مسطّحة صغيرة في زاوية الصورة */
  var ACCENT = {
    btnPortraitStyle: '#d4af37', btnQuickTemplates: '#f2b94a', btnVideoMaker: '#e0555b', btnDesignAI: '#f28c5a',
    btnFashionAI: '#ff6fae', btnStudioAI: '#5ad1ff', btnAdStudio: '#ff5fa2', btnStocks: '#34d399', btnExpense: '#22c55e',
    btnCV: '#60a5fa', btnDocs: '#a78bfa', btnEmailAssist: '#fb923c', btnConstruction: '#fbbf24', btnQibla: '#d4af37',
    btnOmranTV: '#ef4444', btnOmranEdu: '#38bdf8', btnReligion: '#10b981', btnGov: '#94a3b8', btnTalkRoom: '#d4af37', btnFeedback: '#f472b6'
  };
  function decorate(id){
    var b = document.getElementById(id); if(!b) return;
    var lab = b.querySelector('.btnLabel'); if(!lab) return;
    /* v-clean-cards (المالك: «أنا عاطنك صور نظيفة ليش حطيت أشياء من عندك»): لا شارة أيقونة ولا لون تمييزي فوق الصورة */
    try{ b.style.removeProperty('--tc'); var oldIco = b.querySelector('.tcIco'); if(oldIco) oldIco.remove(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'tool-card-images:98'); /* guard-ok */ }
    var meta = b.querySelector('.tcMeta');
    if(!meta){
      meta = document.createElement('span'); meta.className = 'tcMeta';
      var txt = document.createElement('span'); txt.className = 'tcTxt';
      var sub = document.createElement('span'); sub.className = 'tcSub'; sub.setAttribute('data-i18n', 'tcSub_' + id);
      lab.parentNode.insertBefore(meta, lab);
      txt.appendChild(lab); txt.appendChild(sub); meta.appendChild(txt);
    }
    var s = meta.querySelector('.tcSub'); if(s){ var v = subFor(id); if(v) s.textContent = v; }
    /* العنوان نظيف بلا إيموجي في أوله (بعض المفاتيح تبدأ برمز) */
    try{ var clean = String(lab.textContent || '').replace(/^[^\p{L}\p{N}]+/u, '').trim(); if(clean && clean !== lab.textContent) lab.textContent = clean; }catch(e){ typeof __swallow === 'function' && __swallow(e, 'tool-card-images:109'); /* guard-ok */ }
    b.classList.add('tcTxt');
  }
  /* v-live-cards: بيانات حيّة على البطاقة — القبلة (الصلاة القادمة ووقتها واتجاه القبلة) والأسهم (أول سهم في الشريط) */
  function liveChip(id, txt){
    var b = document.getElementById(id); if(!b) return;
    var c = b.querySelector('.tcLive');
    if(!txt){ if(c) c.remove(); return; }
    if(!c){ c = document.createElement('span'); c.className = 'tcLive'; var host = b.querySelector('.tcMedia') || b.querySelector('.tcTxt') || b; host.appendChild(c); }
    c.textContent = txt;
  }
  function fmtNum(n){ try{ return Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 }); }catch(e){ return String(n); } }
  function liveCards(){
    try{
      if(window.omranQibla && typeof window.omranQibla.live === 'function'){
        window.omranQibla.live().then(function(v){
          if(!v || !v.name) return;
          liveChip('btnQibla', '🕋 ' + v.name + ' ' + v.time + (v.bearing != null ? ' · ' + v.bearing + '°' : ''));
        }).catch(function(){ /* guard-ok */ });
      }
      var tk = window.__tickerLatest;
      if(tk && tk.syms && tk.syms[0]){
        var it = tk.syms[0], up = (it.change || 0) >= 0;
        liveChip('btnStocks', it.symbol + ' ' + (up ? '▲' : '▼') + ' ' + fmtNum(it.price));
        var lb = document.querySelector('#btnStocks .tcLive'); if(lb) lb.style.color = up ? '#34d399' : '#f87171';
      }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'tool-card-images:135'); /* guard-ok */ }
  }
  var liveTimer = null;
  function watchOverlay(){
    var o = document.getElementById('sectionsToolsOverlay'); if(!o || o.__tcLive) return; o.__tcLive = 1;
    var tick = function(){ if(o.classList.contains('show')){ liveCards(); if(!liveTimer) liveTimer = setInterval(function(){ if(o.classList.contains('show')) liveCards(); }, 60000); } };
    try{ new MutationObserver(tick).observe(o, { attributes: true, attributeFilter: ['class'] }); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'tool-card-images:141'); /* guard-ok */ }
    tick();
  }
  /* v-art-defer (المالك ٢٤ سبتمبر «… والأدوات»): الثماني عشرة بطاقة داخل #sectionsToolsOverlay
     المغلق، وupgradeButton كان يحمّلها كلّها عند الإقلاع بـ`new Image()` — ١٤٫٨ م.ب بكسلات لا
     يراها أحد حتّى تُفتح لوحة الأدوات. التأجيل على **الزرّ** لا على الصورة: الصورة بلا
     `hasToolPhoto` بلا ارتفاع فلا تتقاطع أبدًا، والزرّ له تخطيطه في الشبكة دائمًا. النصّ
     (decorate) يبقى عند الإقلاع كما كان — العناوين والأوصاف ليست بكسلات. */
  function applyToolPhotos(){
    watchOverlay();
    Object.keys(TOOL_PHOTOS).forEach(function(id){
      decorate(id);
      var btn = document.getElementById(id);
      if(!btn) return;
      nameOverArt(id, btn);
      if(window.__omranWhenSeen) window.__omranWhenSeen(btn, function(){ upgradeButton(id, srcFor(id)); });
      else upgradeButton(id, srcFor(id));
    });
  }
  try{ new MutationObserver(function(){ applyToolPhotos(); setTimeout(applyToolPhotos, 400); setTimeout(applyToolPhotos, 1600); setTimeout(applyToolPhotos, 3200); }).observe(document.documentElement, { attributes:true, attributeFilter:['lang', 'data-mode'] }); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'tool-card-images:159'); /* بلا مراقب: تُطبَّق عند التحميل فقط */ }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyToolPhotos, { once:true });
  else applyToolPhotos();
  setTimeout(applyToolPhotos, 250);
  setTimeout(applyToolPhotos, 1200);
  setTimeout(applyToolPhotos, 3000); /* بعد وصول ملف اللغة الكسول */
})();
