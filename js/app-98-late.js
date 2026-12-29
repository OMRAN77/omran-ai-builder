/* ===== app-98-late — v-fast-boot: تحميل ما لا تحتاجه الشاشة الأولى بعد ظهورها =====
   المالك ١ ديسمبر («ابدا» على «السرعة ٥٫٥: التطبيق يحمّل كلّ شي مرّة وحدة حتّى لو المستخدم يبي يدردش بس»): كلّ الكود
   (٥ م.ب) كان يُنزَّل ويُنفَّذ قبل DOMContentLoaded. الآن بعده، بهذا الترتيب:
   ١) js/app.late.js — أجزاء الاستوديوهات والفيديو والتلفزيون والقبلة والمقاولات وتحليل الكود (LATE_PARTS في
      api/_lib/bundle-core.js)، برابط الحزمة نفسه وبصمتها.
   ٢) كلّ <script type="om/late" src="…"> في index.html (ملفّات أدوات مستقلّة)، بترتيبها في الصفحة.
   هذه الملفّات كُتبت لتُنفَّذ قبل DOMContentLoaded: مستمع DOMContentLoaded/load يُضاف أثناء تحميلها يُعلَّق ويُنادى بالترتيب
   بعد آخرها — كما كان بعد الحزمة الواحدة. ضغطة قبل اكتمالها لا تضيع: تُمسك وتُعاد على العنصر نفسه حين تجهز، فزرّ أداة لم
   تصل دالّتها بعد لا يصير ميّتًا (الإمساك لا يزيد عمّا كان: قبل هذا لا شيء يستجيب حتّى ينتهي تحميل الكلّ). فشل ملفّ بعد محاولاته أو بطؤه (١٥ ث) يفكّ الإمساك، فلا تتجمّد الواجهة بسبب هذا الجزء أبدًا. */
(function(){
  var w = window, d = document;
  if(w.__omLateReady !== undefined) return;
  w.__omLateReady = false;
  var held = null, released = false;
  function hold(e){
    if(released || !e.isTrusted) return; // نداءات .click() من الكود نفسه تمرّ
    held = e.target;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  d.addEventListener('click', hold, true);
  function release(){
    if(released) return;
    released = true;
    d.removeEventListener('click', hold, true);
    var h = held; held = null;
    if(h && h.isConnected){
      /* عنصر SVG (أيقونة داخل زرّ) بلا .click() — حدث click مُرسَل يمرّ بالفقاعة نفسها وينفّذ فعل الرابط/الخانة */
      try{ if(typeof h.click === 'function') h.click(); else h.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: w })); }
      catch(e){ __swallow(e, 'late:replay'); }
    }
  }

  /* تعليق مستمعي DOMContentLoaded/load أثناء تنفيذ الملفّات المؤجّلة (سبق الحدثان، فلن يطلقا مرّة ثانية) */
  var queue = [], hooked = [];
  function hook(t){
    var own = Object.prototype.hasOwnProperty.call(t, 'addEventListener') ? t.addEventListener : null;
    var orig = own || EventTarget.prototype.addEventListener;
    hooked.push([t, own]);
    t.addEventListener = function(type, fn, opt){
      if((type === 'DOMContentLoaded' && d.readyState !== 'loading') || (type === 'load' && t === w && d.readyState === 'complete')){ queue.push([t, type, fn]); return; }
      return orig.call(this, type, fn, opt);
    };
  }
  function unhook(){
    hooked.forEach(function(x){ if(x[1]) x[0].addEventListener = x[1]; else delete x[0].addEventListener; });
    hooked = [];
  }
  function flush(){
    var q = queue.filter(function(x){ return x[1] === 'DOMContentLoaded'; }).concat(queue.filter(function(x){ return x[1] === 'load'; }));
    queue = [];
    q.forEach(function(x){
      try{
        var ev = new Event(x[1]);
        if(typeof x[2] === 'function') x[2].call(x[0], ev);
        else if(x[2] && typeof x[2].handleEvent === 'function') x[2].handleEvent(ev);
      }catch(e){ __swallow(e, 'late:' + x[1]); }
    });
  }
  /* v-late-retry (المالك ٢٧ ديسمبر «أضف إعادة المحاولة»): انقطاع لحظة الفتح كان يُسقط الملفّ حتّى تُحدَّث الصفحة، فلا أغاني ولا استوديوهات.
     لكلّ ملفّ حالته: ما ينقطع في أوّل ٤ ثوانٍ يُعاد سريعًا (٣ محاولات) والضغطة ممسوكة، ولا تُنتظر إعادة بعد ٥ ثوانٍ — تُفتح الواجهة بما وصل
     والناقص يُكمَل في الخلفيّة: حين ترجع الشبكة أو يُرجع إلى التطبيق، وإلّا على مهل. وصوله يطلق om:late-ready مرّة ثانية.
     __omLateMissing: app.late.js لم يصل بعد — بطاقة الأغنية تبقى محجوزة لا فارغة. */
  var files = [], t0 = 0, last = 0, opened = false, over = false, tries = 0, turn = 0, timer = 0, due = 0;
  function lacking(){ return files.filter(function(f){ return !f.ok; }); }
  function get(f){
    var s = d.createElement('script');
    /* المحاولات التالية بوسم مختلف: ردّ خطأ خُبّئ خمس دقائق (Cache-Control على ‎/js/‎) لا يُقرأ ثانية */
    s.src = f.n++ ? f.src + (f.src.indexOf('?') === -1 ? '?v=r' : '.r') + (++tries) : f.src;
    s.async = false; /* تُنزَّل معًا وتُنفَّذ بترتيب الإدراج */
    f.on = true;
    if(!hooked.length){ hook(d); hook(w); }
    s.onload = function(){ f.on = false; f.ok = true; settle(true); }; /* بعد التنفيذ حتّى لو رمى الملفّ */
    s.onerror = function(){
      f.on = false; last = Date.now();
      if(!opened && f.n < 3 && last - t0 < 4000 && !(typeof navigator !== 'undefined' && navigator.onLine === false)){
        f.on = f.late = true; setTimeout(function(){ get(f); }, f.n * 1000);
      }else __swallow(new Error('late script failed: ' + f.src), 'late:load');
      settle(false);
    };
    (d.head || d.documentElement).appendChild(s);
  }
  /** بعد كلّ ملفّ: أوّل مرّة حين لا يبقى ما يُنتظر، ثمّ مع كلّ ناقص يصل */
  function settle(came){
    if(!opened && files.some(function(f){ return f.on && (!f.late || !over); })) return;
    if(!files.some(function(f){ return f.on; })) unhook();
    if(opened && !came) return again();
    var start = !opened;
    opened = true;
    w.__omLateMissing = !files[0].ok;
    try{ flush(); }
    finally{
      w.__omLateReady = true;
      try{ w.dispatchEvent(new Event('om:late-ready')); }catch(e){ __swallow(e, 'late:event'); }
      release();
      if(start && lacking().length){ w.addEventListener('online', wake); d.addEventListener('visibilitychange', wake); }
      again();
    }
  }
  function arm(ms){
    var at = Date.now() + ms;
    if(timer){ if(due <= at) return; clearTimeout(timer); }
    due = at; timer = setTimeout(run, ms);
  }
  /* العدّاد للمحاولات الفعليّة وحدها: التبديل بين التطبيقات لا يستهلكها */
  function again(){ if(turn < 12 && lacking().some(function(f){ return !f.on; })) arm([10, 30, 60, 120][Math.min(turn, 3)] * 1000); }
  function wake(e){ if(e.type === 'online') turn = 0; /* رجعت الشبكة: محاولات انقطاعها لا تُحسب */ if(d.visibilityState !== 'hidden' && lacking().length) arm(Math.max(0, 3000 - (Date.now() - last))); }
  function run(){
    timer = 0;
    var list = lacking().filter(function(f){ return !f.on; });
    if(!list.length || d.visibilityState === 'hidden') return; // الرجوع إلى التطبيق يوقظها
    turn++; last = Date.now();
    list.forEach(get);
  }

  function lateSrc(){
    var me = d.querySelector('script[src*="app.bundle.js"]');
    var src = me ? (me.getAttribute('src') || '') : '';
    return src ? src.replace('app.bundle.js', 'app.late.js') : '/js/app.late.js';
  }
  function load(){
    var list = [lateSrc()];
    var tags = d.querySelectorAll('script[type="om/late"][src]');
    for(var i = 0; i < tags.length; i++) list.push(tags[i].getAttribute('src'));
    t0 = Date.now();
    files = list.map(function(src){ return { src: src, n: 0, on: true, ok: false }; });
    files.forEach(get);
    setTimeout(function(){ over = true; if(!opened) settle(false); }, 5000);
    setTimeout(function(){ if(!released){ __swallow(new Error('late scripts slow (15s)'), 'late:slow'); release(); } }, 15000);
  }
  /* setTimeout بعد DOMContentLoaded: معالجات الإقلاع ترسم الشاشة أوّلًا، ثمّ تبدأ الملفّات المؤجّلة */
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function(){ setTimeout(load, 0); });
  else setTimeout(load, 0);
})();
