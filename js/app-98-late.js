/* ===== app-98-late — v-fast-boot: تحميل ما لا تحتاجه الشاشة الأولى بعد ظهورها =====
   المالك ١ ديسمبر («ابدا» على «السرعة ٥٫٥: التطبيق يحمّل كلّ شي مرّة وحدة حتّى لو المستخدم يبي يدردش بس»): كلّ الكود
   (٥ م.ب) كان يُنزَّل ويُنفَّذ قبل DOMContentLoaded. الآن بعده، بهذا الترتيب:
   ١) js/app.late.js — أجزاء الاستوديوهات والفيديو والتلفزيون والقبلة والمقاولات وتحليل الكود (LATE_PARTS في
      api/_lib/bundle-core.js)، برابط الحزمة نفسه وبصمتها.
   ٢) كلّ <script type="om/late" src="…"> في index.html (ملفّات أدوات مستقلّة)، بترتيبها في الصفحة.
   هذه الملفّات كُتبت لتُنفَّذ قبل DOMContentLoaded: مستمع DOMContentLoaded/load يُضاف أثناء تحميلها يُعلَّق ويُنادى بالترتيب
   بعد آخرها — كما كان بعد الحزمة الواحدة. ضغطة قبل اكتمالها لا تضيع: تُمسك وتُعاد على العنصر نفسه حين تجهز، فزرّ أداة لم
   تصل دالّتها بعد لا يصير ميّتًا (الإمساك لا يزيد عمّا كان: قبل هذا لا شيء يستجيب حتّى ينتهي تحميل الكلّ). فشل ملفّ أو بطؤه (١٥ ث) يفكّ الإمساك، فلا تتجمّد الواجهة بسبب هذا الجزء أبدًا. */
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
  function finish(){
    if(w.__omLateReady) return;
    unhook();
    try{ flush(); }
    finally{
      w.__omLateReady = true;
      try{ w.dispatchEvent(new Event('om:late-ready')); }catch(e){ __swallow(e, 'late:event'); }
      release();
    }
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
    var left = list.length;
    function one(){ left--; if(left <= 0) finish(); }
    hook(d); hook(w);
    list.forEach(function(src){
      var s = d.createElement('script');
      s.src = src;
      s.async = false; /* تُنزَّل معًا وتُنفَّذ بترتيب الإدراج */
      s.onload = one; /* بعد التنفيذ حتّى لو رمى الملفّ */
      s.onerror = function(){ __swallow(new Error('late script failed: ' + src), 'late:load'); one(); };
      (d.head || d.documentElement).appendChild(s);
    });
    setTimeout(function(){ if(!released){ __swallow(new Error('late scripts slow (15s)'), 'late:slow'); release(); } }, 15000);
  }
  /* setTimeout بعد DOMContentLoaded: معالجات الإقلاع ترسم الشاشة أوّلًا، ثمّ تبدأ الملفّات المؤجّلة */
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function(){ setTimeout(load, 0); });
  else setTimeout(load, 0);
})();
