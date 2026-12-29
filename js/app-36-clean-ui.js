/* ───────── v-clean-ui: واجهة رسميّة بلا إيموجي (أمر المالك: «كلّ شيء نظيف… شغل رسميّ») ─────────
 * تنظيف وقت العرض بدل تحرير آلاف النصوص في ١٤ قاموسًا: تُزال الإيموجي من كلّ نصوص الصفحة
 * عدا المستثنى أدناه (بطاقات الستايلات والتسميات والأزرار كلّها divs عاديّة فلا قائمة بيضاء تصلح).
 * ما لا يُمَسّ: رسائل المحادثة والكود (.msg/pre/code)، حقول الكتابة، الأعلام (مؤشّرات المناطق)،
 *   وأيّ عنصر وُسم data-keep-emoji. وعقدة نصّية كلّها إيموجي (أيقونة زرّ بلا كلمة) تبقى كما هي كي لا يفرغ الزرّ.
 * ZWJ لا يُحذف إلّا قبل رمز تصويريّ — فهو لازم لتشكيل الهنديّة والمالايالمية والعربيّة. */
(function(){
  'use strict';
  var EMO;
  try{ EMO = new RegExp('\\u200D(?=\\p{Extended_Pictographic})|(?![\\u00A9\\u00AE\\u2122\\u2605])\\p{Extended_Pictographic}|\\p{Emoji_Modifier}|\\uFE0F|\\u20E3', 'gu'); }
  catch(e){ return; /* guard-ok — متصفّح قديم بلا خصائص يونيكود: تبقى الواجهة كما هي */ }
  var SKIP = '.msg,pre,code,textarea,[contenteditable],[data-keep-emoji],script,style';
  var HAS_WORD = /[\p{L}\p{N}]/u;
  function clean(s){ return String(s).replace(EMO, '').replace(/[ \t]{2,}/g, ' ').trim(); }
  window.__noEmoji = clean;
  function fixText(n){
    var v = n.nodeValue; if(!v) return;
    EMO.lastIndex = 0; if(!EMO.test(v)) return; EMO.lastIndex = 0;
    var p = n.parentElement; if(!p || p.closest(SKIP)) return;
    var c = clean(v);
    /* v-edu-hub-polish (تدقيق ١٨–١٩ أكتوبر): القصّ كان يلصق النصّ بالعنصر المجاور («Review:التمثيل»، «المستوىأساسي») —
       مسافة الحدّ تبقى إن كان للعقدة شقيق من جهتها */
    if(c && n.nextSibling && /\s$/.test(v)) c += ' ';
    if(c && n.previousSibling && /^\s/.test(v.replace(EMO, ''))) c = ' ' + c;
    if(HAS_WORD.test(c) && c !== v) n.nodeValue = c;
  }
  function fixAttrs(el){
    ['placeholder', 'title', 'aria-label'].forEach(function(a){
      var v = el.getAttribute && el.getAttribute(a); if(!v) return;
      EMO.lastIndex = 0; if(!EMO.test(v)) return; EMO.lastIndex = 0;
      if(el.closest && el.closest(SKIP)) return;
      var c = clean(v); if(HAS_WORD.test(c) && c !== v) el.setAttribute(a, c);
    });
  }
  function walk(root){
    if(!root) return;
    if(root.nodeType === 3){ fixText(root); return; }
    if(root.nodeType !== 1 || (root.closest && root.closest(SKIP))) return;
    fixAttrs(root);
    var t = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null), n;
    while((n = t.nextNode())){ if(n.nodeType === 3) fixText(n); else fixAttrs(n); }
  }
  /* v-no-emoji-flash (المالك ٢٣ أكتوبر بلقطة «أنماط الصور»: «إذا اختار أي صورة من الأنماط تستوي حركة قوية عند جرّب على صورتك»):
     التنظيف كان بعد ٤٠ م.ث (setTimeout) فيُرسم النصّ بإيموجيه إطارًا أو اثنين ثمّ يُقصّ — «✨ جرّب على صورتك» يكبر ١٧ بكسل ثمّ يرجع،
     والنجمة و📁 تقفزان معه في كلّ اختيار (قيس في الإنتاج: ١٥٠←١٦٧←١٥٠ خلال ~٥٠ م.ث). المراقب يُسلَّم في مهمّة دقيقة قبل الرسم،
     فالتنظيف داخله = لا إطار بالإيموجي أبدًا، في كلّ نصّ يُكتب بإيموجي لا هذا الزرّ وحده. */
  var queue = [];
  function flush(){ var q = queue; queue = []; q.forEach(walk); }
  /* v-genw-order (المالك ٩ ديسمبر «الفيديوات ماتشتغل»): بطاقة انتظار التوليد تعرف الانشغال من إيموجي سطر الحالة («🚀 جاري…»)،
     ومراقبها كان يُنشأ قبل هذا فيقرأ النصّ الخامّ أوّلًا. v-late-2 نقل app-34 إلى الحزمة المؤجّلة فصار مراقبها بعد هذا — والمراقبون
     يُنادَون بترتيب إنشائهم — فلا ترى إلّا النصّ المنظَّف: لا بطاقة في صانع الفيديو والأنماط والأزياء والاستوديو والديكور منذ ١ ديسمبر.
     من يحتاج النصّ قبل التنظيف يسجّل قارئه هنا، فيُنادى قبل flush أيًّا كان ترتيب التحميل. */
  var preClean = window.__omPreClean = window.__omPreClean || [];
  function readRaw(){ for(var i = 0; i < preClean.length; i++){ try{ preClean[i](); }catch(e){ __swallow(e, 'clean-ui:pre-clean'); } } }
  function schedule(n){ queue.push(n); }
  function start(){
    if(!document.body) return;
    walk(document.body);
    try{
      new MutationObserver(function(list){
        list.forEach(function(m){
          if(m.type === 'childList') m.addedNodes.forEach(schedule);
          else if(m.type === 'characterData') schedule(m.target);
          else if(m.type === 'attributes') schedule(m.target);
        });
        readRaw(); /* v-genw-order: قبل أن يُقصّ الإيموجي */
        flush(); /* قبل الرسم */
      }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
    }catch(e){ __swallow(e, 'clean-ui:observer'); }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
