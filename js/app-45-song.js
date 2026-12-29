/* ───────── v-song: «لحّن كلماتي» في المحادثة (المالك ٢٥ ديسمبر ٢٠٢٦: «في المحادثة أحط كلمات وأقول له لحّن، مع الأغاني أو نشيد»،
 * ثمّ «افتحها للناس جميع… من الاشتراكات نفسها، من النقاط») ─────────
 * الإرسال ينادي omranSongSend قبل أيّ مسار وسائط (app-09، سطر الفيديو المرفق): طلب أغنية ← بطاقة في المحادثة، بلا خصم.
 * البطاقة (m.cards.song، يرسمها app-37 كبطاقتي المكالمة والملفّ):
 *   form     الكلمات (تُعدَّل؛ أو «اكتب لي الكلمات» مجّانًا)، النوع والصوت والجوّ، وزرّ واحد عليه السعر — الخصم بضغطته وحدها.
 *   writing · working   الخادم يكتب / يلحّن. معرّف الطلب (job) يُحفظ قبل الإرسال: انقطاع أو إعادة فتح = سؤال عن النتيجة لا دفع ثانٍ.
 *   done     رسالة جديدة: مشغّل تمشي فيه الكلمات، تحميل، مشاركة، «رابط إهداء» (صفحة ‎/song‎)، ولحن ثانٍ بسعره.
 * الصوت في IndexedDB على الجهاز (idbSet 'song-…'، لا مخزن 'images' الذي يُكنس) — لا بايتات في m.cards لأنّها تُزامَن مع الخادم.
 * DOM فقط بـtextContent. ١٤ لغة بمفاتيح song*. لا اسم مزوّد في أيّ نصّ. */
(function(){
  'use strict';
  var API = '/api/media?action=song&op=';
  var TYPES = [['gulf', '🪕'], ['shela', '🐪'], ['nasheed', '🌙'], ['rap', '🎤'], ['trap', '🔥'], ['drill', '⚡'], ['dj', '🎧'], ['kids', '🧸'], ['pop', '🎹'], ['ad', '📣']];
  var VOICES = ['male', 'female', 'group'], DIALS = ['ae', 'sa', 'kw', 'qa', 'bh', 'om'];
  var MOODS = ['happy', 'calm', 'love', 'sad', 'strong'];
  var MAX = 1800, MAX_SUNG = 1200; // = MAX_LYRICS وMAX_SUNG في الخادم: الراب أسرع فيسع أكثر
  function maxOf(type){ return /^(?:rap|trap|drill)$/.test(type) ? MAX : MAX_SUNG; }
  function sizeOf(s){ return String(s || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u0640]/g, '').length; } // v-song-strong: التشكيل لا يُحسب من السقف (= الخادم)
  var mounted = {}, live = {}, blobs = {}, homes = {};

  /* ── أدوات صغيرة ── */
  function tt(k){ try{ var v = (typeof t === 'function') ? t(k) : ''; return (typeof v === 'string' && v) ? v : k; }catch(e){ return k; } }
  function fill(s, map){ s = String(s); for(var k in map) s = s.split('{' + k + '}').join(String(map[k])); return s; }
  function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = String(text); return e; }
  function btn(cls, label, fn){
    var b = el('button', 'omSgBtn ' + (cls || ''), label); b.type = 'button';
    b.addEventListener('click', function(ev){ try{ if(ev && ev.stopPropagation) ev.stopPropagation(); fn(b); }catch(e){ __swallow(e, 'song:click'); } });
    return b;
  }
  function token(){ try{ return (typeof authGet === 'function' && authGet('aiapp_auth_token')) || ''; }catch(e){ return ''; } }
  function isOwner(){ try{ return typeof omranOwnerUi === 'function' && !!omranOwnerUi(); }catch(e){ return false; } }
  function price(){ return Number(window.__omranCosts && window.__omranCosts.song) || 0; }
  function priced(k){ return isOwner() || !price() ? tt(k) : tt(k) + ' — ' + fill(tt('songPts'), { n: price() }); }
  function wallet(){ try{ if(typeof window.refreshPointsWallet === 'function') window.refreshPointsWallet(); }catch(e){ __swallow(e, 'song:wallet'); } }
  function newJob(){
    var a = new Uint8Array(12), s = '';
    (window.crypto || window.msCrypto).getRandomValues(a);
    for(var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
    return s;
  }
  if(typeof window.addEventListener === 'function'){ window.addEventListener('pagehide', function(){ if(window.omranSongPlaying()) keepSpot(); }); }
  function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  function mark(job, on){ try{ if(on) localStorage.setItem('aiapp_song_' + job, '1'); else localStorage.removeItem('aiapp_song_' + job); }catch(e){ __swallow(e, 'song:mark'); } }
  function marked(job){ try{ return localStorage.getItem('aiapp_song_' + job) === '1'; }catch(e){ return false; } }

  /* ── الحالة في الرسالة: كلّ بطاقة بنفس المعرّف في كلّ المحادثات (كـapp-42) ── */
  function each(id, fn){
    if(!id) return;
    try{
      var ps = (typeof state !== 'undefined' && state && Array.isArray(state.projects)) ? state.projects : [], hits = [];
      ps.forEach(function(p){ (p && Array.isArray(p.messages) ? p.messages : []).forEach(function(m){
        var c = m && m.cards && m.cards.kind === 'song' && m.cards.song;
        if(c && c.id === id) hits.push([c, p]);
      }); });
      hits.forEach(function(h){ fn(h[0], h[1]); });
    }catch(e){ __swallow(e, 'song:find'); }
  }
  function find(id){ var out = null; each(id, function(c){ if(!out) out = c; }); return out; }
  function projOf(id){ var out = null; each(id, function(c, p){ if(!out) out = p; }); return out; }
  function touch(p){ try{ if(typeof __projJsonCache !== 'undefined' && __projJsonCache && typeof __projJsonCache.delete === 'function') __projJsonCache.delete(p); }catch(e){ __swallow(e, 'song:cache'); } }
  function eachMsg(id, fn){ each(id, function(c, p){ p.messages.forEach(function(m){ if(m && m.cards && m.cards.song === c) fn(m, c); }); }); }
  function patch(id, obj){ each(id, function(c, p){ Object.assign(c, obj); touch(p); }); }
  function persist(){ try{ if(typeof saveState === 'function') saveState(); }catch(e){ __swallow(e, 'song:save'); } }
  function refresh(id){ var w = mounted[id], c = find(id); if(w && c) fillCard(w, c); }
  function set(id, obj){ patch(id, obj); persist(); refresh(id); }

  /* ───── هل يطلب أغنية؟ ───── */
  function flat(s){
    return String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و')
      .replace(/ş/g, 's').replace(/ı/g, 'i').normalize('NFC');
  }
  var POLITE = /^(?:(?:السلام عليكم(?: ورحمه الله(?: وبركاته)?)?|هلا|مرحبا|هاي|ممكن|تكفي|تكفون|لو سمحت|لو سمحتي|من فضلك|يا ?ريت|تقدر|تقدرين|عندي كلمات|الحين|يلا|طيب|اوك|ok|okay|هل|please|pls|can you|could you|hi|hey|hello)[\s،,.!]+)+/;
  var WANT = '(?:ابي|ابا|اباي|ابغي|ابغا|اريد|اريدك|ابيك|ابغاك|اباك|ودي|بغيت|احتاج|عطني|اعطني|اعطيني)';
  var MAKE = '(?:سو|سوي|سوو|سولي|سويلي|سوولي|تسوي|تسويلي|تسولي|اسوي|اعمل|اعملي|اعمللي|تعمل|تعملي|اصنع|صمم|انشي|انشئ|الف|الفلي|ولد|جهز|جهزلي|سجل|سجلي|لحن|لحنلي|غن|غني)';
  var DOES = '(?:تسوي|تسويلي|تسولي|تعمل|تعمللي|تصنع|تصنعلي|تولف|تجهز|تجهزلي)';
  var LI = '(?:\\s+(?:لي|لنا|لك))?';
  var NOUN = '(?:اغنيه|اغنيتي|انشوده|انشودتي|نشيد|شيله|شيلات|لحن|موسيقي|جنجل|راب(?= (?:عن (?!طريق)|بصوت|مدح|من (?:ال|هال|هذ)|بهال))|(?:دي ?جي|ريمكس)(?= عن (?!طريق|يوم)))';
  var WORDS = '(?:ال)?(?:كلمات|كلماتي|كلام|قصيده|قصيدتي|شعر|شعري|ابيات|ابياتي|نص)';
  var THIS = '(?:ها|هذا|هذي|هذه|هاي|هالـ?|هاذي|هاذا|ذي|ذا)';
  var A_LAHHIN = new RegExp('^(?:(?:لحن|غن|غني|انشد|تلحن|تغني|تنشد)' + LI + '\\s*(?:' + THIS + '\\s*)?' + WORDS + '|(?:لحنلي|لحن لي|لحنها|لحنه|لحنهم|لحنيها|لحنيه|تلحنلي|تلحن لي|تلحنها|تلحنه|غنها|غنيها|غنه|غنيلي|غنلي|غني لي|غن لي|تغنيلي|تغني لي|تغنيها|انشدها|انشدلي|انشد لي|نشدلي)|(?:لحن|غن|انشد)\\s*' + THIS + '?\\s*$|(?:' + WANT + '|ممكن)\\s+(?:تلحين|تلحن|تلحنلي|تلحنها|تلحن لي|تغني لي|الحان))(?=$|[\\s:،,.!؟?])');
  var A_NOUN = new RegExp('^(?:' + MAKE + '|' + WANT + LI + '(?:\\s+' + DOES + ')?|(?:اكتب|اكتبلي)' + LI + '\\s+و(?:لحن|غن|غني))' + LI + '\\s+(?:مقطع\\s+|مقطوعه\\s+)?' + NOUN + '(?=$|[\\s:،,.!؟?])');
  /* الطلب ثمّ القصيدة كلّها في سطر واحد طويل: لا يُقبل إلّا بفعل التلحين وكلمة «كلمات/قصيدة/شعر» */
  var A_LONG = new RegExp('^(?:(?:' + WANT + '|ممكن)\\s+)?(?:لحن|غن|غني|انشد|تلحن|تغني|تنشد|لحنلي|تلحنلي)' + LI + '\\s*(?:' + THIS + '\\s*)?' + WORDS + '(?=[\\s:،,.!])');
  /* «سوي منها شيلة»، «سو من هذي الكلمات نشيد»: كلمات في المحادثة */
  var A_FROM = new RegExp('^' + MAKE + LI + '\\s+(?:منها|منه|من\\s+(?:' + THIS + '\\s*)?' + WORDS + ')\\s+' + NOUN + '(?=$|[\\s:،,.!؟?])');
  /* «سوها أغنية»، «حوّل القصيدة إلى نشيد»: ما في المحادثة يصير أغنية */
  var IT = '(?:\\s+(?:اياها|اياه|ياها|ياه))?'; // «سولي اياها اغنيه»
  var TO_SONG = LI + IT + '\\s+(?:الي\\s+|علي شكل\\s+|ل|ك)?(?:' + NOUN + '|راب|تراب|دريل|دي ?جي|ريمكس|هيب ?هوب)(?=$|[\\s:،,.!؟?])';
  var A_TURN = new RegExp('^(?:(?:' + WANT + '\\s+)?(?:سوها|سوه|سويها|سويه|تسويها|تسويه|خلها|خله|خليها|خليه|تخليها|حولها|حوله|حوليها|تحولها|اعملها|اعمله|تعملها|اجعلها|اجعله|طلعها|اسمعها|(?:سولي|سويلي|سوولي|سوي لي|سو لي|سوي|خليلي)(?=\\s+(?:اياها|اياه|ياها|ياه)\\s))|ابيها|ابغاها|اباها|اريدها'
    + '|(?:سو|سوي|خل|خلي|حول|حولي|اعمل|اجعل|' + WANT + ')\\s+(?:' + THIS + '\\s*)?' + WORDS + ')' + TO_SONG);
  var EN_IT = /^(?:(?:make|turn) (?:it|this|that)(?: into)? an? (?:song|nasheed|lullaby|rap|(?:trap|drill) (?:song|track|rap|beat)|remix|hip.?hop(?: song)?|dj (?:song|track|mix|remix))|(?:make|turn) (?:it|this|that)(?: into)? (?:t?rap|drill|hip.?hop|dj)|sing (?:it|this))[\s.!]*$/;
  var HIS = /(?:هذي|هذا|هذه|ها)\s*(?:ا?ل)?(?:كلمات|كلام|قصيده|شعر|ابيات|نص)|من كلماتي|(?:من|ب)\s*(?:ال)?(?:كلمات|قصيده|ابيات)(?= (?:اللي|الذي|التي|السابق)|$)/; // «من هالكلمات»، «بالقصيدة اللي فوق»
  /* ما بعد الطلب في سطره: وصف للأغنية أو مجاملة، لا بيت منها. «عن…» و«لـ…» وصف إن قصُر، وإلّا فقد يكون بيتًا — والبيت الزائد يُرى في البطاقة ويُحذف، والضائع لا يُلاحَظ */
  var CUE = /^(?:حق|باسم|بمناسبه|بصوت|باسلوب|بطريقه|بشكل|بلهجه|باللهجه|بلحن|لحن|بايقاع|بال(?:خليجي|اماراتي|عربي|فصحي)|مع (?:موسيقي|عود|ايقاع)|في اغنيه|كاغنيه|كانشوده|كنشيد|كشيله|اغنيه|انشوده|نشيد|شيله|راب|دريل|دي ?جي|ريمكس|خليجي\S*|حزين\S*|هادي\S*|حماسي\S*|رومانسي\S*|وطني\S*|لنا|لي (?:بصوت|باسلوب|بلحن|شيله|نشيد|اغنيه|لو|تكفي)|لي|(?:ال)?(?:سابق|موجود|مرفق)\S*|(?:اللي|الذي|التي) (?:كتب|فوق|قبل|ارسل|رسل|عطي|سو|الف|طرش)\S*|لو سمحت\S*|من فضلك|تكفي|و?شكرا|الله يعافيك|الله يعطيك|الحين|الان|مره ثانيه|علي (?:طريقه|شكل|لحن|ايقاع|اسلوب)|و?(?:ابيها|اباها|ابغاها|اريدها|خلها|خليها)|و(?:غنها|غنيها|سوها))(?=$|[\s،,.!؟?])/;
  var PLAYED = /^(?:بالعود|بالربابه|بالناي|بالبيانو|علي العود|(?:بدون|بلا|من غير) (?:موسيقي|الات|ايقاع))(?=$|[\s،,.!؟?])/;
  var WITH = /^و?(?:بال|لل|ال|ب)?(?:عود|ربابه|ناي|بيانو|صوت|لهجه|ايقاع|موسيقي|اماراتي|خليجي|سعودي|شعبي|هادي|هادئ|حزين|حماسي|رومانسي|رجال|رجل|بنت|امراه|لو|سمحت|تكفي|من|فضلك|مع|فقط|بس)(?:ه|يه)?$/;
  /* «بالعود» وصف حين يكون ما بعده وصفًا كلّه؛ «بالعود والناي نبتدي الليلة» بيت، و«لحنها بالعود جميل» رأي */
  function played(s){ var m = PLAYED.exec(s); return !!m && s.slice(m[0].length).split(/[\s،,.!؟?]+/).filter(Boolean).every(function(w){ return WITH.test(w); }); }
  function isDesc(s){
    if(/^لي\s/.test(s) && !/^لي (?:بصوت|باسلوب|بلحن|شيله|نشيد|اغنيه|لو|تكفي|الحين)/.test(s)) return false; // «لي خليلٍ…» مطلع قصيدة
    if(played(s)) return true;
    return CUE.test(s) || (/^(?:عن\s|ل\S{2})/.test(s) && (s.split(/\s+/).length <= 3 || /^\S+(?: \S+){1,3} (?:بمناسبه|بصوت|باسلوب|تكفي|لو سمحت)/.test(s)));
  }
  var ITS = /(?:لحنها|لحنه|لحنهم|لحنيها|لحنيه|غنها|غنيها|غنه|انشدها)$/; // «لحنها جميل» رأي لا طلب
  function itsOk(s){ s = s.replace(/^[\s:،,.!؟?]+/, ''); return !s || isDesc(s) || /^(?:لي|عن|يا|ل\S{2,})(?:\s|$)/.test(s); }
  /* «ابي أغنية …» بلا فعل صنع: أغنية موجودة يبحث عنها، أو وصف لأغنية تُصنع */
  var OLD = /^(?:اسمها|(?:ال)?قديم|مكتوب)|يوتيوب|للفنان|حق (?:ال)?فنان|(?:^|\s)(?:اسمعها|احملها|انزلها|احمل|انزل)(?:\s|$)/;
  var FOR = /^(?:[:،,.!]|ل\S|عن\s|حق\s|باسم|بمناسبه|بصوت|بهال|بال?كلمات|من (?:ال)?كلمات|من ه|كلماتها|هذي كلمات|هديه|اهديها|فيها|تكون|راب|دريل|دي ?جي|ريمكس|مدح|بلهجه|باللهجه|جديد|عيد|ميلاد|تخرج|زواج|عرس|رمضان|هادي|حزين|حلو|جميل|فرح|خليجي|وطني|امارات|سعودي|ديني|اطفال|رومانس|حب|حماس|قصير|خاص)/;
  var NOT = /فيديو|كليب|تطبيق|موقع|برنامج|لعبه|قائمه|رابط|صوره|بوستر|video|clip|\bapp\b|website|game|playlist|poster|image|picture|\blist\b|\blyrics\b/;
  /* بغير العربيّة: سؤال عن أغنية، أو عمل آخر عليها (ترجمة، تلخيص)، أو أغنية موجودة («هذه الأغنية») */
  var ASKS = /\bkim\b|\bnasil\b|ne zaman|\bbu (?:sarki|ninni|ilahi)|(?:sarki|ninni|ilahi)n[iı]n|किसने|कैसे|कब|अनुवाद|(?:यह|ये|इस|यो) (?:गाना|गाने|गीत)|کیسے|کس نے|کب|ترجمہ|خلاصہ|(?:یہ|اس) (?:گانا|گانے|گیت|نظم)|(?:^|\s)কে\s|কিভাবে|কবে|অনুবাদ|এই গান|ആരാ|ഈ (?:പാട്ട|ഗാന)|谁|什么|怎么|吗|哪|翻译|歌单|歌手|歌词|[这那]首歌|\b(?:lagu|nasyid)(?: ini|nya)\b|перевод|анализ|описани/;
  /* «هذه الكلمات» بكلّ لغة: الكلمات كلماته ولو كانت سطرين */
  var OWN = /\b(?:these|this|my) (?:words|poem|text)\b|\bfrom this\b|ces paroles|ce po[eè]me|ce texte|est[ae]s? (?:letra|palabras|poema|texto)|\bbu (?:s[oö]z|siir)\S*|эт(?:и|их) слов\S*|эт(?:от|ого) текст\S*|(?:lirik|kata|kata-kata|puisi) ini|इन शब्द\S*|(?:इस|यह|यो) कविता|यी शब्द\S*|ان الفاظ|(?:اس|یہ) نظم|এই (?:কথা|কবিতা)\S*|[这那]些(?:歌词|文字|话)|[这那]段(?:歌词|文字)|这首诗|(?:salitang|liriko|tulang) ito|ഈ (?:വരിക|കവിത)\S*/;
  /* بقيّة اللغات: فعل الصنع ثمّ اسم الأغنية (أو العكس حيث الفعل آخر الجملة). «اكتب أغنية» بالإنجليزيّة كلمات فقط — تبقى للمحادثة. */
  var MID = '(?: (?!(?:of|to|this|that|the|my|for|from|about|with|sense|title|name|email)\\b)[\\w\'-]+){0,3}';
  var EN = '(?:song|nasheed|anthem|jingle|melody|tune|lullaby)\\b(?! (?:shorter|longer|louder|better|title|name|by|called|named|player|page|quiz|form|request|generator|maker|class|function|component|database|system|detector|recommendations?|suggestions?|ideas?|logo|cover|art|description|caption|review|table|library|book|up)\\b)';
  var OTHER = [
    new RegExp('^(?:make|create|compose|generate|sing|produce)(?: me| us| (?:my|our) [\\w\'-]+(?= an? ))?(?: an?| some)?' + MID + ' ' + EN),
    new RegExp('^(?:i want|i need|i\'d like|i would like)(?: you)?(?: to (?:make|create|compose|sing))?(?: me| us)? an?' + MID + ' ' + EN),
    /^(?:make|create|compose|produce)(?: me| us)? an? (?:[\w'-]+ )?(?:rap(?: song| track)?|(?:trap|drill) (?:song|track|rap|beat)|dj (?:track|mix|remix))(?= (?:about|for my) |[\s.!]*$)/, /^sing (?:me |us )?(?:these|this|my) (?:words|poem|text)\b/, /^(?:put|set) (?:these|this|my) (?:words|poem|text) to music\b/,
    /^compose (?:music|a melody|a tune) for (?:these|this|my) (?:words|poem|text)\b/, /^(?:turn|make) (?:these|this|my) (?:words|poem|text) into an? (?:song|nasheed)\b/,
    /^(?:fais|faites|cree|crée|compose|chante)(?:-moi|z-moi)?(?: une?)?(?: (?!(?:de|du|cette|la|ma|ta)(?: |$))[\wà-ÿ'-]+){0,2} (?:chanson|berceuse|mélodie|nasheed)/,
    /^(?:haz|hazme|crea|créame|creame|compón|componme|canta|cántame)(?: una?)?(?: (?!(?:de|esta|la|mi)(?: |$))[\wà-ÿ-]+){0,2} (?:canción|cancion|nana|melodía)/,
    /^(?=.*(?:\bbir\b|için|sarkisi|ninnisi)).{0,80}(?:sarki|ninni|ilahi)\S*(?: [^\s]+){0,2} (?:yap|bestele|olustur|soyle)(?!\w*(?:di|mis)\b)/,
    /^(?:buatkan|buat|bikin|bikinkan|ciptakan|nyanyikan)(?: aku| saya)?(?: sebuah)? (?:lagu|nasyid)/,
    /^(?:gumawa|gawan|gawin|igawa|kantahan)(?: mo)?(?: ako| ng| mo ako ng)*(?: [\w-]+){0,2} (?:kanta|awit)/,
    /^(?:сделай|создай|сочини|спой|придумай)(?: мне| нам)?(?: (?!эт)[\u0400-\u04ff]+){0,2} (?:песн|нашид|колыбельн)/,
    /(?:गाना|गीत|भजन|लोरी).{0,30}(?:बनाओ|बनाइए|बनाएं|बनाएँ|बना दो|बना दीजिए|बनाऊ|गाओ|बनाउ)/, /(?:গান|গজল).{0,30}(?:বানাও|বানিয়ে|বানান|তৈরি কর|গাও)/,
    /(?:گانا|گیت|نظم|نعت).{0,30}(?:بناو|بنا دو|بنا دیں|بنائیں|بنائیے|بنایے|گاو)/, /(?:പാട്ട്|ഗാനം).{0,30}(?:ഉണ്ടാക്ക|തയ്യാറാക്ക)/, /(?:做|写|创作|生成|唱|来)[^，。]{0,10}[首支个][^，。]{0,8}(?:歌|曲子)/
  ];
  /* «راب» و«دي جي» أسلوبان: كلمة واحدة بعد الجمع («دي-جي»، «هيب هوب») */
  function beats(f){ return f.replace(/(^|\s)([وبلك]?(?:ال)?)دي جي(?=\s|$)/g, '$1$2ديجي').replace(/(^|\s)(و?ب?)هيب ?هوب(?=\s|$)/g, '$1$2راب').replace(/\bhip ?hop\b/g, 'rap').replace(/((?:^|\s)(?:ب|عل[يه] )?(?:ستايل|اسلوب|طريقه|نوع|شكل)) ال(?=(?:راب|دريل|ديجي|ريمكس)(?:\s|$))/g, '$1 ')
    .replace(/(^|\s)((?:ال|ب|بال|ل|لل)?تراب)(?=\s|$)/g, function(m, a, b, at, all){ return soil(all.slice(0, at).split('\n').pop(), all.slice(at + m.length).split('\n')[0], b) ? m : a + 'trap'; }); }
  /* «تراب» أسلوب بعد «ستايل/راب»، أو بعد اسم الأغنية أو طلب التحويل وبعده وصف غناء أو لا شيء، أو في طلب «سوي تراب … عن»؛ وإلّا فهي الأرض («عن تراب الوطن»، بيت فيه «تراب إماراتي») */
  var T_HUE = '(?:حماسي|قوي|حزين|هادي|سريع|بطي|فخم|جديد|حلو|رهيب|شعبي|رومانسي|غنايي|احترافي|كامل|طويل|قصير|عربي|خليجي|اماراتي|سعودي|كويتي|قطري|بحريني|عماني)(?:ه|يه)?';
  var T_AFTER = new RegExp('^(?:\\s+' + T_HUE + ')*(?:\\s*$|\\s+(?:عن|عل[يه]|مع|ب?صوت|باسم|حق|لو|من فضلك|الحين|بدون|بال\\S+|ل\\S{2,})(?=\\s|$))'), T_ABOUT = new RegExp('^(?:\\s+' + T_HUE + ')*\\s+عن\\s');
  var T_LEAD = new RegExp('(?:^|\\s)(?:و?ب?(?:ال)?(?:ستايل|ستيل|اسلوب|راب|ايقاع)|(?:ا?غنيه|(?:سو|سوي|خل|خلي|حول|حولي|لحن|غن|غني|ابي|ابغا|ابا|اريد)(?:ها|ه)|(?:هال|هذي ال|هذا ال|هذه ال|ال)(?:قصيده|كلمات|كلام|ابيات|شعر|اغنيه))(?:\\s+' + T_HUE + ')*(?:\\s+(?:الي|علي شكل))?)$');
  function soil(before, after, word){
    var b = before.replace(/\s+$/, ''), f = after.replace(/[^\p{L}\p{N}\s]+/gu, ' ');
    if(/(?:^|\s)(?:شيله|نشيد|انشوده)(?:\s|$)/.test(b) && !/(?:ستايل|اسلوب|راب)$/.test(b)) return true;
    if(/(?:^|\s)و?ب?(?:ال)?(?:ستايل|ستيل|اسلوب|راب)$/.test(b)) return false;
    if(/^ال|^بال/.test(word)) return true;
    if(T_LEAD.test(b)) return !T_AFTER.test(f);
    return !(T_ABOUT.test(f) && /^(?:\s*(?:ممكن|تقدر|ابي|ابيك|ابغي|ابغا|ابا|اريد|اريدك|ودي|تسوي|تسويلي|سو|سوي|سولي|سويلي|سوولي|اسوي|اعمل|اصنع|ولد|طلع|جهز|عطني|لي|لنا|لو سمحت))*\s*$/.test(b));
  }
  /* الأسلوب المطلوب يغلب غيره («شيلة ريمكس»). المنفيّ («ما ابي راب»)، والموضوع («عن مزارع يحب الراب»)، والشخص («لصديقي الدي جي»، «DJ Khaled») ليست أسلوبًا */
  var BEAT = /^و?(?:ب|بال|ال)?(راب|دريل|ديجي|ريمكس)$|^(t?rap|drill|dj|remix|edm)$/, NOTBEAT = /^و?(?:ما|مو|مب|مش|لا|بدون|بلا|غير|مابي|ماابي|بدل|بدال|مابغي|not|no|without|dont|instead)$/;
  var STYLED = /^(?:و?(?:سو|تسو|خل|حول|لحن|غن|اعمل)\S*|(?:ب|عل[يه] )?(?:ستايل|اسلوب|طريقه|نوع|ايقاع|شكل|موسيقي|لحن)|علي|ا?غني[هت]|شيله|نشيد|انشوده|make|sing)$/;
  function beatOf(s){
    var w = beats(wordy(s)).split(' '), i, j, m;
    next: for(i = 0; i < w.length; i++){
      if(!(m = BEAT.exec(w[i]))) continue;
      if(/^(?:عن|مع|مثل|اسم|حق|about|like|friend)$/.test(w[i - 1] || '') || (/ال/.test(w[i].slice(0, 3)) && !STYLED.test(w[i - 1] || '')) || (m[2] === 'dj' && !/^(?:song|track|mix|remix|music|style|version|beat|edit|please|plz|about|with|for|and|female|male|bass|)$/.test(w[i + 1] || ''))) continue;
      for(j = 1; j < 4 && i - j >= 0; j++){ if(NOTBEAT.test(w[i - j])) continue next; if(STYLED.test(w[i - j]) && !/^موسيقي$/.test(w[i - j])) break; }
      var kind = function(x){ return x === 'trap' ? 'trap' : /^(?:drill|(?:ال|ب)?دريل)$/.test(x || '') ? 'drill' : ''; }, own = kind(m[1] || m[2]);
      if(own && /(?:^|\s)(?:عن|about)(?=\s|$)/.test(w.slice(0, i).join(' ')) && !/^(?:و?ب?(?:ال)?(?:ستايل|ستيل|اسلوب|ايقاع|راب)|و?(?:تكون|خلها|خليها|سوها|سويها))$/.test(w[i - 1] || '') && !/^(?:style|version)$/.test(w[i + 1] || '')) continue; // «عن الدريل»، «about a trap»
      return own || (/راب|rap/.test(m[1] || m[2]) ? kind(w[i + 1]) || 'rap' : 'dj'); // «راب تراب» = تراب
    }
    return '';
  }
  function typeOf(s){
    var b = beatOf(s); if(b) return b;
    if(/شيل[هة]/.test(s) || /شيلات/.test(s)) return 'shela';
    if(/نشيد وطن/.test(s)) return 'gulf';
    if(/نشيد|انشوده|انشودتي|انشد|nasheed|nasyid|ilahi|нашид|نعت/.test(s)) return 'nasheed';
    if(/اطفال|للاطفال|طفل|هدهده|kids|child|children|lullaby|berceuse|\bnana\b|ninni|लोरी|колыбельн/.test(s)) return 'kids';
    if(/اعلان|دعايه|جنجل|لمحل|محلي|متجر|jingle|advert|commercial/.test(s)) return 'ad';
    return /[\u0600-\u06ff]/.test(s) && !/[ٹپچڈڑکگںھہیے]/.test(s) ? 'gulf' : 'pop';
  }
  function voiceOf(s){ return /صوت (?:بنت|صبيه|حريمي|وحده|امراه|حرمه|مطربه|انثي|نسائي|بنات|بنيه|ست|سيده|فتاه)(?=$|[^\p{L}])|صوت نسائي|(?:^|\s)(?:مطربه|مغنيه)(?=\s|$)|(?:^|\s)(?:بنت|حرمه|وحده|امراه|صبيه) (?:ا?ل?ي ?)?(?:تغني|تنشد)|female|woman/u.test(s) ? 'female' : (/كورال|جماعي|مجموعه|choir|group/.test(s) ? 'group' : 'male'); }
  function moodOf(s){
    if(/حزين|حزن|فراق|رثاء|\bsad\b/.test(s)) return 'sad';
    if(/حماس|حماسيه|قوي|وطن|energetic|powerful/.test(s)) return 'strong';
    if(/هادي|هاديه|هدوء|نوم|calm|gentle|lullaby/.test(s)) return 'calm';
    if(/(?:^|\s)(?:و|ل|ب)?(?:ال)?ا?حب|غزل|رومانس|زوجتي|زوجي|حبيب|love|romantic/.test(s)) return 'love';
    return 'happy';
  }
  /* «بالعود»: العود في الأغنية — علم ثابت لا نصّ حرّ. «عن العود» موضوع لا آلة، و«أغنية حب وعود» وعود لا آلة */
  function oudOf(s){
    s = s.replace(/(?:^|\s)(?:عن|about)\s+(?:ال|the )?(?:عود|oud)(?=$|\s)/g, ' ');
    return /(?:^|\s)(?:رجل|رجال|رجالي|راجل|بنت|امراه|نسائي|حرمه|صوت|اماراتي|خليجي|سعودي|كويتي|قطري|بحريني|عماني|ايقاع|بيانو|كمان|ناي|قانون|طبل|موسيقي)\s+وعود(?=\s*(?:$|[:،.!؟?]))|\band oud\b/.test(s)
      || /(?:^|\s)و?(?:بال|عال|ب|ع)عود(?=$|[\s،,.!])|(?:مع|معها|معاها|فيها|علي|عزف|انغام|الحان|اله|باله|بعزف|جلسه|موسيقي|صوت) (?:ال)?عود(?=$|[\s،,.!])|(?:^|\s)عود (?:هادي|هاديه|منفرد|شرقي|خليجي|اماراتي)(?=$|[\s،,.!])|\b(?:with|on|using|by|plus) (?:an? |the |some )?(?:(?:arabic|solo|soft|just|only) )*oud\b|\boud (?:song|music|only|solo)\b/.test(s);
  }
  /* «فقط عود»، «عود بدون إيقاع»: العود وحده، بلا آلة أخرى */
  function soloOf(s){
    return /(?:^|\s)(?:فقط|بس|مجرد)\s+(?:مع\s+|علي\s+)?(?:بال|ال|ب)?عود(?=$|[\s،,.!؛])|(?:^|\s)و?(?:بال|عال|ال|ب|ع)?عود\s*[،,؛;]?\s+(?:(?:فقط|لحاله|لوحده|وحده|لا غير|(?:بدون|بلا|من غير)\s+(?:اي\s+)?(?:ال)?(?:ايقاع|اله|الات|طبل|طبول|موسيقي)(?!\s+(?:الكترون|حديث|غربي|صاخب|صناعي)))(?=$|[\s،,.!؛*])|بس(?=\s*(?:$|[،,.!؛*]|(?:سوها|سويها|ابيها|اريدها|يلا|لو|بدون|بلا|من غير)(?:\s|$))))|\b(?:only|just) (?:an? |the )?oud\b|\boud (?:only|alone)\b|\bsolo oud\b/.test(s);
  }
  var MAN = /(?:^|\s)ب?(?:ال)?(?:رجال|رجالي|رجل|رجولي|راجل|ولد|شاب|شباب|ذكر|ذكوري|مذكر|مطرب|مغني|فنان|خشن)(?=$|[\s،,.!])|\bmale\b|\bman\b/;
  /* الآلات والإيقاع، ونفيها بأيّ صيغة («وما ابي ايقاع»، «لا طبل ولا دف»، «no drums»): المنفيّ ليس طلبًا */
  var GEAR = '(?:ايقاع|ايقاعات|طبل|طبله|طبول|دف|دفوف|مرواس|مراويس|دربكه|درامز|درام|تصفيق|بيانو|كمان|كمنجه|ناي|قانون|جيتار|غيتار|قيتار|اورج|اورغ|ربابه|مزمار|وتريات|باس|سكسفون)';
  var GEARS = '(?:' + GEAR + '|(?:اله|الات|موسيقي)(?: (?:ثاني|ثانيه|اخري|معه))?)(?! (?:الكترون|حديث|غربي|صاخب|صناعي))', EOW = '(?=$|[\\s،,.!؛*])';
  var ENGEAR = '(?:drums?|percussion|beats?|rhythm|tabla|claps?|clapping|piano|violin|guitar|flute|strings?|qanun|bass|synths?|(?:other )?instruments?)';
  var NAY = '(?:بدون|بلا|بليا|من غير|من دون|بغير|مابي|ما ابي|ما ابغي|مابغي|ما اريد|ما ابا|ماابي|لا ابي|لا اريد|لا تحط|لا تضيف|لا تخلي|ما فيها|مافيها|لا|ولا|مب|مو|مش|شيل|شيلي|نشيل)(?: معها| معه| فيها)?';
  var NOBEAT = new RegExp('(?:^|\\s)و?' + NAY + ' (?:اي )?(?:ال)?' + GEARS + '(?: (?:او |ولا |و ?|لا )(?:اي )?(?:ال)?' + GEARS + ')*' + EOW + '|\\b(?:no|without(?: any)?|not?) ' + ENGEAR + '(?:(?:,| or| and| nor)? (?:no |any )?' + ENGEAR + ')*\\b', 'g');
  var BAND = new RegExp('(?:^|\\s)و?(?:بال|عال|ال|ب|ع)?' + GEAR + EOW + '|(?:^|\\s)(?:و|مع )(?:ال)?(?:موسيقي|الات|فرقه)' + EOW + '|(?:^|\\s)(?:والطار|والرق|بالطار)' + EOW + '|موسيقي (?:كامله|اكثر)|(?:كل|جميع) الالات|\\b(?:' + ENGEAR + '|full band|band)\\b');
  /* العزف الذي قاله: ٢ عود وحده · ١ عود مع غيره · ٠ بلا عود · undefined لم يقل. had: ما كان عليه */
  function bandOf(s, had){
    var r = s.replace(NOBEAT, ' '), oud = /(?:^|\s)و?(?:بال|عال|ال|ب|ع)?عود(?=$|[\s،,.!؛*])|\boud\b/.test(r), beat = r !== s && (s.match(NOBEAT) || []).some(function(x){ return /ايقاع|اله|الات|طبل|طبول|دف|درام|drum|percussion|beat|rhythm|instrument/.test(x); });
    if(/(?:بدون|بلا|من غير|مو|ما ابي|ما اريد|شيل|نشيل) (?:ال)?عود(?=$|\s)|\b(?:without|no) (?:the )?oud\b/.test(s)) return 0;
    if(BAND.test(r)) return oud ? 1 : 0;
    if(soloOf(s) || (beat && (oud || had))) return 2;
    return oud ? (had === 2 ? 2 : 1) : undefined;
  }
  /* v-song-oud-first (المالك: «العود طلع ايقاعات معاه»): «بالعود» بلا ذكر آلة أخرى = عود وحده. الإيقاع لمن طلبه، أو للراب والدي جي */
  function bandIn(s, had){ var b = bandOf(s, had); return b === 1 && !BAND.test(s.replace(NOBEAT, ' ')) && !beatOf(s) && !/(?:اله|الات|موسيقي|ايقاع|طبل|طبول) (?:ال)?(?:الكترون|حديث|غربي|صاخب|صناعي)/.test(s) && !/عود (?:ي|ال)?(?:قود|قائد|اساس)|\boud[- ]?(?:led|leads?)\b/.test(s) ? 2 : b; }
  /* v-song-gulf-voice: «بصوت سعودي»، «باللهجة الكويتية» ← لهجة المغنّي. «أغنية عن المنتخب السعودي» موضوع لا صوت */
  var DIAL = { 'اماراتي': 'ae', 'سعودي': 'sa', 'كويتي': 'kw', 'قطري': 'qa', 'بحريني': 'bh', 'عماني': 'om' };
  var LAND = '(?:ال)?(?:خليجي(?:ه)?\\s+)?(?:ال)?(اماراتي|سعودي|كويتي|قطري|بحريني|عماني)(?:ه|ات|ين)?(?=$|[\\s،,.!])';
  var SUNG = new RegExp('(?:^|\\s)(?:و?(?:بال|لل|ب|ال)?(?:صوت|اصوات|لهجه|مغني|مغنيه|مطرب|مطربه)|بفنانه?)\\s+(?:(?:بنت|رجل|رجال|رجالي|راجل|امراه|حرمه|نسائي|شاب|شباب|طفل|ولد)\\s+)?' + LAND);
  var KIND = new RegExp('(?:^|\\s)(?:بال|(?:اغنيه|شيله|انشوده)\\s+(?=\\S))' + LAND);
  var TUNE = new RegExp('(?:^|\\s)(?:لحن|سامري|جلسه|(?:خلها|خليها|سوها|ابيها)(?: تصير)?)\\s+' + LAND);
  function dialOf(s){
    s = s.replace(/(?:^|\s)عن\s+(?:ال)?(?:فنان|مطرب|مغني|صوت|لهج|اغني|شيل)\S*\s+\S+/g, ' ').replace(/(?:^|\s)(?:مو|مب|مش|لا|بدون|بلا|غير|من غير)\s+(?:ب|بال|ال)?(?:صوت|لهجه)\s+\S+(?:\s+ولا\s+\S+)*/g, ' ');
    s = s.replace(/[؟?!:.]/g, ' ');
    var m = SUNG.exec(s) || KIND.exec(s) || TUNE.exec(s), e = /\b(emirati|saudi|kuwaiti|qatari|bahraini|omani)\b/.exec(s);
    return m ? DIAL[m[1]] : e ? ({ emirati: 'ae', saudi: 'sa', kuwaiti: 'kw', qatari: 'qa', bahraini: 'bh', omani: 'om' })[e[1]] : '';
  }
  function cleanWords(s){ return String(s || '').replace(/\r\n?/g, '\n').replace(/```[\s\S]*?```/g, '').replace(/[*#_`>]+/g, '').split('\n').map(function(l){ return l.trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').replace(/^[\s:،,.«"“]+|[\s»"”]+$/g, ''); }
  /* التطبيع يحذف التشكيل فتختلف الأطوال: موضع القطع في النصّ الأصليّ يُحسب حرفًا حرفًا */
  function rawFrom(raw, n){ var i = raw.length, k = 0; while(i > 0 && k < n){ i--; k += flat(raw.charAt(i)).length; } return raw.slice(i); }
  function rawTo(raw, n){ var i = 0, k = 0; while(i < raw.length && k < n){ k += flat(raw.charAt(i)).length; i++; } while(n && i < raw.length && !flat(raw.charAt(i))) i++; return raw.slice(0, i); }
  function made(o, ctx){ ctx = flat(ctx); return { lyrics: o.lyrics || '', topic: o.topic || '', ref: !!o.ref, type: typeOf(ctx), voice: voiceOf(ctx), mood: moodOf(ctx) === 'happy' && /rap|drill/.test(beatOf(ctx)) && !/فرح|سعيد|مرح|عيد|زواج|عرس|تخرج|ميلاد|مضحك|ضحك|كوميدي|مبهج|بهجه|اطفال|طفل|ترحيب|happy|birthday|funny|\bfun\b|cute|\bkids?\b|child|party|wedding|graduation/.test(ctx) ? 'strong' : moodOf(ctx), oud: oudOf(ctx) || bandOf(ctx) === 2, solo: bandOf(ctx) === 2 || (oudOf(ctx) && bandIn(ctx) === 2), dial: dialOf(ctx) }; };
  /* v-song-full: «سوي راب حماسي عن علياء ومريم» — وصف بين الأسلوب و«عن». فكرة في سطر واحد، فلا كلمات تُؤخذ منها */
  var STYLISH = '(?:خليجي|اماراتي|سعودي|كويتي|قطري|بحريني|عماني|عربي|حماسي|قوي|حزين|هادي|سريع|فخم|احترافي|جديد|كامل|طويل|شعبي|حلو|رهيب|رجالي|نسائي|ب?صوت (?:بنت|رجل|رجال|ولد|شباب|اماراتي|سعودي|كويتي|قطري|بحريني|عماني)|بال?لهجه ال\\S+)(?:ه|يه)?';
  var IDEA = new RegExp('^(?:(?:' + WANT + '|ممكن|تقدر|تقدرين)\\s+)?(?:(?:' + DOES + '|سو|سوي|سولي|سويلي|سوولي|اسوي|اعمل|اعملي|اصنع|اصنعلي|ولد|ولدلي|طلع|طلعلي|جهز|جهزلي|عطني|اعطني|ابدع)\\s+)?(?:لي\\s+|لنا\\s+)?(?:(?:اغنيه|مقطع)\\s+)?(?:(?:ستايل|اسلوب|ب?ايقاع)\\s+)?(?:راب|دريل|trap|ديجي|ريمكس)(?:\\s+(?:راب|دريل|trap|ريمكس))?(?:\\s+' + STYLISH + ')*\\s+(?:عن (?!طريق|يوم)|(حق|باسم) )\\S');
  function idea(raw){
    var h = beats(flat(raw).replace(POLITE, '').replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim());
    var im = IDEA.exec(h); if(im && im[1] && !/(?:^|\s)(?:راب|trap|اغنيه)(?=\s)/.test(im[0])) return null; // «ابي دي جي حق العرس»، «دريل حق الجدار»: ليست أغنية
    if(HIS.test(h) || /(?:هذي|هذا|هذه|هال|ها)\s*(?:ا?ل)?(?:كلمات|كلام|قصيده|شعر|ابيات|نص)|(?:كلماتي|قصيدتي|ابياتي|شعري|نصي|اللي فوق|الي فوق|السابقه?)(?=\s|$)/.test(h)) return null; // «راب عن هذي القصيدة»: كلماته هو
    return raw.length <= 300 && raw.indexOf('\n') < 0 && !/[:：]/.test(raw) && !NOT.test(h) && (!/[؟?]/.test(raw) || /^(?:ممكن|تقدر)/.test(flat(raw))) && IDEA.test(h) ? made({ topic: raw }, raw) : null;
  }
  /** null أو { lyrics, topic, type, voice, mood, ref } — يُفحص رأس الرسالة (أو ذيلها) وحده: الكلمات نفسها فيها «صورة» و«دعوة» وعلامات سؤال. */
  function ask(text, last){
    var raw = String(text || '').trim();
    if(!raw || raw.length > 6000) return null;
    var styled1 = idea(raw); if(styled1) return styled1;
    var cut = raw.search(/[:：\n]/), head = cut < 0 ? raw : raw.slice(0, cut), rest = cut < 0 ? '' : cleanWords(raw.slice(cut + 1)), many = rest.split('\n').length > 1;
    var out = made;
    var own = function(after){ return rawFrom(head.trim(), after.length); };
    /* بيت على سطر الطلب نفسه من الأغنية: يُضمّ إلى ما بعده. ونقطتان ثمّ سطر جديد = تقديم للكلمات؛ ونقطتان وسط السطر قد تكونان من البيت */
    var withHead = function(after){
      after = after.replace(/^[\s،,.!]+/, '');
      if(/^(?:التالي|السابق|اللي (?:تحت|فوق)|الاتي|المرفق)/.test(after) || after.length < 12 || after.split(/\s+/).length < 3 || isDesc(after) || (raw.charAt(cut) !== '\n' && /^[:：]\s*\n/.test(raw.slice(cut)))) return rest;
      return cleanWords(own(after) + raw.slice(cut));
    };
    if(head.length > 260){
      var g = flat(head).trim().replace(POLITE, ''), lg = A_LONG.exec(g);
      if(lg && !NOT.test(lg[0])) return out({ lyrics: cleanWords(own(g.slice(lg[0].length)) + (cut < 0 ? '' : raw.slice(cut))) }, lg[0]);
    }
    if(head.length <= 260){
      var h0 = flat(head).trim(), h = h0.replace(POLITE, ''), polite = h !== h0;
      h = h.replace(/\b(these|this|my|the following) lyrics\b/g, function(x, a){ return (a === 'the following' ? 'these' : a) + ' words'; });
      var q = /[؟?]\s*$/.test(head) && !polite;
      if(!q && !NOT.test(h)){
        if(EN_IT.test(h)) return out({ ref: true }, h);
        var tn = A_TURN.exec(h), m = A_LAHHIN.exec(h) || A_FROM.exec(h) || tn;
        if(m){
          var its = ITS.test(m[0]) || (!!tn && m === tn), tail = h.slice(m[0].length);
          if(its && !many && !itsOk(tail)) return null;
          var nm = new RegExp('^[\\s:،,.!؟?]*(?:' + THIS + '\\s*)?(' + WORDS + '(?=$|[\\s:،,.!؟?]))?[\\s:،,.!؟?]*').exec(tail), named = its || !!nm[1] || new RegExp(WORDS).test(m[0]) || A_FROM.test(h);
          tail = tail.slice(nm[0].length);
          if(rest) return out({ lyrics: withHead(tail) }, h);
          if(!named && !HIS.test(h) && /^(?:عن\s|حق\s|ل(?:ا?م|اب|بنت|ولد|زوج|اخ)|باسم|بمناسبه|اغنيه|انشوده|نشيد|شيله)/.test(tail)) return out({ topic: raw }, h);
          if(tail.length >= 24 && !isDesc(tail)) return out({ lyrics: cleanWords(own(tail)) }, h);
          return out({ ref: true }, h);
        }
        var an = A_NOUN.exec(h), aft = an ? h.slice(an[0].length).trim() : '';
        if(an && !new RegExp('(?:^|\\s)(?:' + MAKE + '|' + DOES + ')(?=\\s)').test(an[0]) && !many && (OLD.test(aft) || (aft && !FOR.test(aft) && !/^اغنيه trap(?=\s|$)/.test(beats('اغنيه ' + aft)) && !(last && played(aft))))) return null;
        if(an && !(/^(?:ابي|ابا|ابغي|ابغا|اريد|شيل)\s+شيله/.test(h) && !/شيلة/.test(head))){
          var words = new RegExp(WORDS).test(h);
          var wm = new RegExp('(?:^|\\s)(?:ب|هال|بهال)?' + WORDS + '(?=$|[\\s،,.])').exec(h);
          if(rest && !(brief(rest) && !words) && (words || rest.split('\n').length > 2)) return out({ lyrics: wm ? withHead(h.slice(wm.index + wm[0].length)) : rest }, h);
          if(!rest && /^(?:منها|منه)(?=$|\s)/.test(aft)) return out({ ref: true }, h);
          if(!rest && words && HIS.test(h)){
            var af = wm ? h.slice(wm.index + wm[0].length).replace(/^[\s،,.!]+/, '') : '';
            return out(af.length >= 24 && !isDesc(af) ? { lyrics: cleanWords(own(af)) } : { ref: true }, h);
          }
          return out({ topic: raw.slice(0, 600) }, h + ' ' + flat(rest).slice(0, 400));
        }
        var om = OWN.exec(h), hz = om ? h.replace(om[0], ' ') : h;
        if(!ASKS.test(hz)) for(var i = 0; i < OTHER.length; i++){
          var x = OTHER[i].exec(h); if(!x) continue;
          /* ما بعد «هذه الكلمات» بيت حين تأتي بعد اسم الأغنية؛ وقبله (التركيّة والهنديّة…) بقيّة الطلب */
          var aw = om && om.index >= x.index + x[0].length - 1 ? h.slice(om.index + om[0].length).replace(/^[\s،,.!]+/, '') : '';
          if(om && !rest) return out(aw.length >= 24 ? { lyrics: cleanWords(own(aw)) } : { ref: true }, h);
          return rest && (om || (rest.split('\n').length > 2 && !brief(rest))) ? out({ lyrics: om ? withHead(aw) : rest }, h) : out({ topic: raw.slice(0, 600) }, h + ' ' + flat(rest).slice(0, 400));
        }
        /* «هذي كلمات كتبتها لأمي، لحنها لي» ثمّ الأبيات */
        if(many && tailAsk(head)) return out({ lyrics: rest }, h);
      }
    }
    /* الكلمات أوّلًا والطلب في آخرها: سطر أخير وحده، أو «… اريد تلحين هذا الشعر» */
    var nl = raw.lastIndexOf('\n');
    if(nl > 0){
      var r = ask(raw.slice(nl + 1), true), up = cleanWords(raw.slice(0, nl));
      if(r && r.ref && newSay(raw.slice(nl + 1)) && (ORDER.test(flat(up)) || TASK.test(flat(up.split('\n')[0])) || poemy(poemOnly(up)) !== 2)) return null;
      if(r && r.ref && up.length >= 16){ r.lyrics = poemOnly(up); r.ref = false; return r; }
      var ts = tailSong(raw, nl, r && r.topic);
      if(ts){
        var o = out({ lyrics: ts.lyrics }, ts.ask);
        if(o.mood === 'happy') o.mood = moodOf(flat(ts.lyrics)); // لم يصف الجوّ: من قصيدته
        return o;
      }
    }
    var end = tailAsk(raw);
    if(end){
      var before = cleanWords(rawTo(raw, end.index));
      if(before.length >= 24) return out({ lyrics: before.replace(/[\s،]+$/, '') }, end[1]);
    }
    return null;
  }
  /* v-song-tail: قصيدة كاملة ثمّ «سولي اغنيه بالعود والصوت إماراتي» — في سطر وحده أو ملصوقًا بآخر بيت. «سوي لحن» ملصوقة قد تكون من البيت فلا تُعدّ */
  var LEAD = '(?:(?:و?بعدين|الحين|الان|يلا|هل|تقدر|تقدرين|فضلا|ارجوك|لو سمحت|لو سمحتي|من فضلك|ممكن|تكفي|بالعود|يا (?:مها|عمران)|(?:هذي|هذه|هاي) (?:الكلمات|كلماتي|القصيده|قصيدتي|الابيات))[\\s،,.]+)*';
  var T_SONG = new RegExp('(?:^|[\\s،,.])(' + LEAD + '(?:' + WANT + '\\s+)?و?(?:سو|سوي|سوو|سولي|سويلي|سوولي|تسوي|تسويلي|تسولي|اعمل|اعملي|اعمللي|سجل|سجلي|سجللي|لحنلي|سوها|سويها|خلها|حولها|ابيها|ابغاها|اباها|اريدها)' + LI + IT + '(?:\\s+(?:منها|منه))?\\s+(?:الي\\s+|علي شكل\\s+)?(?:اغنيه|انشوده|نشيد|شيله)|' + LEAD + 'و?(?:لحن|لحنلي|غن|غني)' + LI + '\\s+' + THIS + '\\s*' + WORDS + ')(?=$|[\\s،,.!؟?])([^\\n]*)$');
  var STYLE = /^و?\s?(?:بال|عال|لل|ال|ب|ع)?(?:عود|ربابه|ناي|صوت|لهجه|ايقاع|موسيقي|طرب|جلسه|لحن|اسلوب|كلمات|اماراتي|خليجي|شعبي|عربي|بدوي|تراثي|قديم|هادي|هادئ|كامل|قصير|طويل|راب|دريل|دي ?جي|ريمكس|حزين|حماسي|رومانسي|حلو|جميل|رجال|رجل|بنت|دون|لا|غير|مع|علي|ها(?:ل)?\s?(?:كلمات|قصيده|ابيات)|فيها (?:عود|ايقاع|موسيقي|ناي)|من (?:ها|هذ|غير|ال))/;
  function styled(x){ x = x.replace(/^[\s:،,.!؟?]+/, '').trim(); return !x || (x.split(/\s+/).length <= 14 && (STYLE.test(x) || isDesc(x))); }
  /* «مثلها عن الوطن»، «بكلمات ثانية»، «وزيد عليها بيتين»: كلمات غير التي لصقها — للمساعد */
  var ANOTHER = /(?:^|\s)و?(?:ب|ل|علي )?(?:مثل|زي|نفس|غير (?:ال)?كلمات|كلمات (?:ثاني|جديد|اخري|غير|مختلف)|كمل|تكمل|زيد|تزيد|ضيف|صحح|تصحح|عدل|تعدل|ترجم|تترجم|اختصر|(?:ال)?انجليزي|(?:اغنيه|شيله|نشيد) (?:ثاني|غير)|(?:لكن|بس) غير|علي ها(?:ل)?(?:وزن|قافيه))|\blike (?:this|it|that)\b|\bsimilar\b|\bsame\b|\bnew\b|\banother\b|\bdifferent\b/;
  /* مهمّة أخرى مع الأغنية («زيد عليها بيتين وسوي أغنية»، «… واحذف البيت الأخير») أو سؤال أو تحيّة: قد توافق القافية صدفة */
  var TASK = /(?:^|\s)و?(?:زيد|ضيف|صحح|عدل|كمل|اكمل|احذف|امسح|اختصر|ترجم|اشرح|كرر|حط|بدل|رتب|لخص|اكتب|غير)(?:ي|لي|ها|ه|يها)?(?=\s|$)|(?:^|\s)و?شيلي? (?:ال|اخر|اول|اسم|كلم)|(?:^|\s)و?خلها بال|(?:^|\s)بكلمات(?:ك|\s)|(?:^|\s)(?:ال)?(?:بيت|بيتين|شرح|نوته|نمطها|مشهور\S*)(?=\s|$)|(?:^|\s)ولا (?:شيله|نشيد|اغنيه)|\b(?:but|change|better|add|fix|edit|translate|correct|rewrite|other|explain|first|last|in (?:spanish|french|english|arabic|hindi|urdu))\b/;
  var CHAT = /(?:^|\s)(?:كيف|وش|ايش|شو|شنو|ليش|ليه|كم|بكم|مين|منو|رايك|رايكم|هلا|مرحبا|السلام عليكم|شكرا|مشكور|اعرف|كتبتها|اهداء|هديه|تعديل|تغير|(?:ال)?(?:كلمات|قصيده|بيتين|ابيات))(?=\s|$)|[؟?]/;
  /* قافية: آخر حرفين في أغلب الأسطر أو الأعجاز أو الصدور، أو حرف واحد (غير ه ا ي) في ثلاثة أرباع الأسطر */
  function rhymed(l){
    var e = l.map(function(x){ return flat(x).replace(/[^\p{L}]+/gu, ''); });
    var most = function(g, k, part){ var n = {}, top = 0; g.forEach(function(x){ x = x.slice(-k); if(k > 1 || !/[هاي]/.test(x)){ n[x] = (n[x] || 0) + 1; top = Math.max(top, n[x]); } }); return top >= 2 && top >= g.length * part; };
    if(l.length < 4) return most(e, 2, 1);
    if(l.length >= 8){ var n = {}; e.forEach(function(x){ x = x.slice(-2); n[x] = (n[x] || 0) + 1; }); var t = Object.keys(n).map(function(k){ return n[k]; }).sort(function(a, b){ return b - a; }); if(t[1] >= l.length / 4 && t[0] + t[1] >= l.length * .85) return true; } // قافية للصدور وأخرى للأعجاز، وإن سقط شطر فاختلّ الترتيب
    return most(e, 2, .6) || most(e, 1, .75) || [1, 0].some(function(z){ return most(e.filter(function(x, i){ return i % 2 === z; }), 2, .6); });
  }
  var LABEL = /^(?:(?:ال)?(?:قصيده|كلمات|نص)(?: (?:ال)?(?:اغنيه|قصيده|كامله|شعر))*|lyrics)\s*[:：]\s*$/;
  /** ٢ قصيدة بيّنة، ١ أسطر قد تكون أبياتًا، ٠ كلام أو قائمة أو شيفرة */
  function poemy(s){
    var l = s.split('\n').filter(Boolean), some = function(re){ return l.filter(function(x){ return re.test(x); }).length; };
    if(l.length < 3 || !verse(s) || some(/[;{}=<>]|https?:|^(?:[-•]|\d+[.)-])\s/) || some(/[0-9٠-٩]/) > l.length / 3 || some(/[؟?]\s*$/) > l.length / 2 || s.split(/\s+/).length < l.length * 2) return 0;
    if(rhymed(l)) return 2;
    return l.length >= 4 && !brief(s) ? 1 : 0;
  }
  /* ما قبل الطلب في سطره بيت من القصيدة: ثلاث كلمات فأكثر على قافية سطر آخر. «مين غنى…»، «صححها و…»، «كيف تسوي…» ليست بيتًا */
  function joins(up){
    var l = up.split('\n').filter(function(x){ return x.trim(); }).map(function(x){ return flat(x).replace(/[^\p{L}\s]+/gu, '').trim(); }), z = l.pop() || '';
    return z.split(/\s+/).length > 2 && !TASK.test(z) && !CHAT.test(flat(up.trim().split('\n').pop())) && l.some(function(x){ return x.slice(-2) === z.slice(-2) || (!/[هاي]$/.test(z) && x.slice(-1) === z.slice(-1)); });
  }
  /* أوّل النصّ أمر («اكتب لي تهنئة…») لا بيت */
  var ORDER = /^(?:ابي|ابغي|اريد|بغيت|ودي)\S* (?:\S+ )?(?:تطبيق|موقع|برنامج|لعبه|متجر)|^(?:(?:اكتب|ترجم|صحح|لخص|صمم|برمج|اشرح)\S*|عدل(?:لي|ها|ه)?|سولي|سويلي|سوي لي|write|make|create|build|translate)(?=\s|$)/;
  var NEWSAY = /(?:^|\s)(?:ا?ياها?|علي شكل)(?=\s)/; // «سولي اياها اغنيه»، «ابيها على شكل اغنيه»: تُقبل مع قصيدة بيّنة وحدها
  function newSay(line){ var h = flat(line).trim().replace(POLITE, ''); return NEWSAY.test(h) && !A_LAHHIN.test(h) && !A_FROM.test(h); } // «لحنها على شكل شيلة» طلب صريح كما كان
  function tailSong(raw, nl, lineAsk){
    var line = raw.slice(nl + 1), f = flat(line), m = T_SONG.exec(f), own = !!lineAsk || (!!m && m.index === 0), up, tail;
    if(own && line.length <= 160){ up = raw.slice(0, nl); tail = f; } // السطر الأخير كلّه طلب
    else if(m && !own && styled(m[2])){ up = raw.slice(0, nl + 1) + rawTo(line, m.index); tail = m[1] + m[2]; }
    else return null;
    if(NOT.test(tail) || ANOTHER.test(tail) || TASK.test(tail) || /(?:^|\s)و?(?:غنى|غنّى|سوى|سوّى)(?=\s)/.test(line) || /^و(?:غن|سجل)/.test(tail) || (own && m && !styled(m[2]))) return null; // «غنّى هذي الكلمات» خبر، و«وغنّي هالكلمات» قد تكون ختام القصيدة
    if(!own && (/^و|^تسو|^تعمل/.test(tail) || /^(?:و?بعدين|الحين|الان|يلا|تكفي|بالعود|ارجوك|يا )|^(?:هل\s+)?تقدر(?:ين)?\s+(?!ت)|^(?:هل|تقدر|تقدرين|فضلا|لو سمحتي?|من فضلك|ممكن|(?:هذي|هذه|هاي) \S+)\s+و?(?:لحن|غن)/.test(tail) || !joins(up))) return null; // «… وسوي أغنية»: قبلها مهمّة أخرى لا بيت // «أحبك موت يا مها سولي…»: من البيت أو من الطلب؟ يُترك للمساعد
    var all = cleanWords(up), poem = poemOnly(all).replace(/[\s،,]+$/, ''), sure = poemy(poem);
    if(ORDER.test(flat(poem))) return null;
    var first = flat(poem.split('\n')[0]); if(new RegExp(WORDS).test(first) && (ANOTHER.test(first) || /(?:^|\s)راي(?:ك|كم)(?:\s|$)/.test(first))) return null; // «ابي تصحح لي هالقصيدة:»، «شو رأيك في قصيدتي»: عمل آخر عليها أوّلًا
    if(poem.split('\n').filter(Boolean).length < 4) sure = Math.min(sure, 1); // ثلاثة أسطر آخرها «ات» قد تكون وصف محلّ
    return sure === 2 || (sure === 1 && new RegExp('(?:^|\\s)(?:منها|(?:من |ب)?' + THIS + '\\s*' + WORDS + ')(?=$|\\s)').test(tail)) ? { lyrics: poem, ask: tail } : null; // ما لا يبين أنّه قصيدة يذهب إلى المساعد كما كان
  }
  /* ما نُسخ مع القصيدة في رأسها: «هذي الكلمات كاملة:»، «العنوان:» وسطره، «الشاعر: فلان»، «القصيدة:» — لا يُغنّى. ولا يُحذف بيت: قبل «القصيدة:» سطر واحد على الأكثر */
  function poemOnly(s){
    var l = s.split('\n'), at = 0, body = 0;
    for(var i = 0; i < l.length && i < 12; i++){
      var x = flat(l[i]).trim(); if(!x) continue;
      if(LABEL.test(x)){ if(body < 2) at = i + 1; break; }
      if(!body && (/^(?:الشاعر|العنوان|عنوان القصيده)\s*[:：]\s*\S/.test(x) || (/^(?:هذي|هذه|هاي|تفضل) ال(?:كلمات|قصيده|ابيات)(?=[\s:：])[^:：]*[:：]$/.test(x) && !/(?:تقول|اقول|يقول)\s*[:：]$/.test(x)))){ at = i + 1; continue; }
      if(!/[:：]$/.test(x)) body++;
    }
    var r = at ? l.slice(at).join('\n').trim() : s;
    r = r.length >= 24 && verse(r) ? r : s; l = r.split('\n');
    var T = /^(?:اغاني|قصايد|قصائد|اشعار|كلمات|خواطر) (?:حب|غزل|حزينه|رومانسيه|وطنيه|شوق|عتاب|فراق|نبطيه|شعبيه)$/, hit = l.filter(function(x){ return T.test(flat(x).trim()); }), z = hit.length === 1 ? flat(hit[0]).trim().slice(-2) : '';
    if(!z || l.filter(Boolean).length < 8 || l.some(function(x){ return x !== hit[0] && flat(x).trim().slice(-2) === z; })) return r;
    return l.filter(function(x){ return x !== hit[0]; }).join('\n').replace(/\n{3,}/g, '\n\n'); // «أغاني حب»: عنوان قسم نُسخ مع القصيدة من موقعها، مرّة واحدة ولا يوافق قافية
  }
  /** بيانات عن صاحب الأغنية («اسمها نورة»، «عمرها ٥») لا أبيات: منها تُكتب الكلمات */
  function brief(s){
    return flat(s).split('\n').some(function(l){ return /^(?:[-•]|\d+[.)-])\s|^[^\s:]+(?: [^\s:]+)?\s*:\s*\S|^(?:اسمه|اسمها|الاسم|عمره|عمرها|المناسبه|و?بصوت|(?:his|her|their) name is|(?:s?he|they) (?:is|are) \d)/.test(l); });
  }
  /** الطلب في ذيل الكلام، صريحًا — «ومن لحنها؟» و«بس ما عجبني لحنها» كلام عن أغنية. */
  function tailAsk(s){
    var f = flat(s), end = /(?:^|[\s،,.])((?:و\s?)?(?:ابي|ابغي|ابغا|اريد|اريدك|اباك|ابيك|ابيكم|ممكن|لو سمحت|تكفي)?\s*(?:تلحين|تلحن|تلحنلي|تلحنها|لحن|لحنلي|لحنها|لحنه|غنها|غنيها|غنيلي)(?:\s+(?:لي|هذا|هذي|هذه|ها|الشعر|القصيده|الكلمات|هالشعر|هالكلمات|هالقصيده|القصيد|الابيات)){0,3})[\s.!؟?]*$/.exec(f);
    if(!end || !/تلحين|تلحن|لحنها|لحنه|لحنلي|غنها|غنيها|غنيلي|لحن\s+(?:لي|هذ|ها|ال)/.test(end[1])) return null;
    var b = f.slice(0, end.index).trim();
    if(!/ابي|ابغ|اريد|اباك|ممكن|لو سمحت|تكفي|\sلي|لحنلي|غنيلي|^لحن\s+(?:هذ|ها)/.test(end[1])) return null;
    if(/^(?:من|مين|وش|ايش|شو|ما|كيف|هل|ليش|متي|اشرح|عندي سوال)\s/.test(b) && /[؟?]\s*$|كيف|سوال/.test(f)) return null;
    return end;
  }
  window.omranSongAsk = ask;

  /* ───── الإرسال: بطاقة بدل نموذج المحادثة ───── */
  /* أبيات لا كلام: سطران فأكثر وأغلبها قصير (الطول بلا تشكيل: بيت كامل مشكّل في سطر يبلغ المئة) */
  function verse(s){ var l = s.split('\n').filter(Boolean); return l.length >= 2 && l.filter(function(x){ return flat(x).length <= 80; }).length > l.length / 2; }
  /* نوتة كتبها المساعد («دو ـ ري ـ مي») شرح للحن لا كلمات */
  var NOTES = /(?:^|\s)(?:دو|ري|مي|فا|صول|لا|سي)↑?(?:\s*[ـ\-–—]\s*(?:دو|ري|مي|فا|صول|لا|سي)↑?){2,}/m;
  /* إرشاد المساعد: «اكتب «لحّن هذي الكلمات» فتفتح بطاقة الأغنية» — لا يُغنّى */
  var GUIDE = /(?:اكتب|قل|قول|ارسل)\S*[^\n]{0,12}لحني? (?:هذي|هذه) الكلمات|[«"“]لحني? (?:(?:هذي|هذه) )?الكلمات[»"”]|(?:ظهر|طلع)[^\n]{0,12}حدث الصفحه|بطاقه الاغنيه|^[^\p{L}]*لحن (?:هذي|هذه) الكلمات[^\p{L}]*$|(?:^|\s)(?:اداه|ميزه) (?:ال)?(?:اغاني|توليد|غناء|تلحين)[^\n]{0,40}(?:مو|غير|مب) متاح/u;
  var REFUSE = /(?:^|\s)(?:اداه|ميزه)\s[^\n]{0,40}(?:مو|غير|مب) متاح|ما اقدر [^\n]{0,30}(?:تسجيل|توليد|اغني)|(?:ما|لا) (?:عندي|توجد|يوجد|فيه?|تتوفر)(?: هنا| حاليا| لدي)* (?:اداه|ميزه|اداة)[^\n]{0,40}(?:اغاني|اغنيه|غناء|تلحين|تسجيل|موسيقي)/;
  /* عناوين يضعها المساعد حول الكلمات: «## 🎵 يا دار»، «**[المذهب — يتكرّر]**» — ليست ممّا يُغنّى */
  function noHeads(s){
    return String(s || '').split('\n').filter(function(l){ if(GUIDE.test(flat(l))) return false; var x = l.replace(/[*_\s]+/g, ' ').trim(); return !/^#{1,6}\s/.test(l) && !/^[\[(（【][^\])）】]*[\])）】]\s*:?$/.test(x) && !/^(?:🎵|🎶|🎤|🎼)/.test(x) && !/^(?:(?:ال)?(?:مذهب|كورس|لازمه|ختام|خاتمه|مقدمه)|المقطع \S+|verse(?: \d+)?|chorus|bridge|intro|outro)\s*:?$/.test(flat(x)); }).join('\n');
  }
  /* ردّ المساعد بلا تقديمه («تفضّل قصيدتك:») ولا سؤاله الأخير («تحب أعدّل عليها؟») */
  function poemOf(w){
    var b = w.split(/\n\s*\n/);
    while(b.length && b[0].indexOf('\n') < 0 && (b.length > 1 && /[:؟?!.]\s*$/.test(b[0]))) b.shift();
    while(b.length && /[؟?]\s*$/.test(b[b.length - 1])) b.pop();
    var s = b.join('\n\n'), l = s.split('\n').filter(Boolean), bul = l.filter(function(x){ return /^(?:[-•]|\d+[.)-])\s/.test(x); }).length;
    return verse(s) && bul <= l.length / 2 ? s : '';
  }
  /* «ابدا» بعد قصيدة طلب غناءها فأجابه المساعد بأنّ الأداة غير متاحة (محادثة قبل هذا الإصلاح): الطلب نفسه. وما فيه سؤال أو عرض آخر من المساعد يبقى له */
  var GO = /^(?:يلا )?(?:ابدا|ايدا|ابدي|نعم|اي|ايه|ايوه|اي نعم|يلا|سوها|سويها|نفذ|go|start)[\s.!]*$/;
  /* v-song-sense: القصيدة وطلب غنائها بأيّ صياغة = البطاقة، إلّا إن كان واضحًا أنّه يريد غيرها. (قيس على ٣٧٠ طلبًا كتبها غيرنا: القاموس كان يفهم ١٩٪) */
  function wordy(x){ return flat(x).replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/(\p{L})\1{2,}/gu, '$1').replace(/([اويه])\1(?=\s|$)/gu, '$1').replace(/\s+/g, ' ').trim(); }
  var SONGY = /(?:^|\s)(?:[وفبلك]?(?:ال|لل)?(?:ا?غني[هت]?|ا?غنيي?[هات]\S*|اغاني|اغنيات|غنوه|غنا|غناء\S*|غناي\S*|مغنا\S*|مغني|مغنيه|ملحن\S*|لحن|لحون|الحان|تلحين\S*|موسيقي|شيله|شيلات|شله|شلات|نشيد\S*|انشود\S*|اناشيد|زفه|زفات|موال|سامري|جلسه|طرب|راب|دريل|دي ?جي|ديجي|هيب ?هوب|hip ?hop|ريمكس|t?rap|drill|dj|remix|هدهده|ترنيمه|عرضه|عياله|مهرجان|دبكه|قدود|ليوا|رزفه)|(?:ب?[يتن])?(?:ت?غن[يهاو]\S*|غن|تنغن\S*|لحن\S*|نشد\S*)|[وا]?(?:انشد|غن|لحن|شل|ملحن)(?:ها|يها|ه|لي|يلي|و|وه|وها|ي)?|تلحن\S*|تشلها?|(?:شل|تشل) (?:ها|ال)\S*|u?gh?[aou]?niy+a\S*|[aou]?ghann?[aeiy]\S*|t?ghann?i\S*|she+la|la7+in\S*|[ou]g[hn]*n?iy+a\S*|اغنبه|اغنيخ|مطرب|مطربه|لون خليجي|طربي\S*|سونق|[aou]gh?n[ei]+y+a\S*|متلحن\S*|مغنيه|و?ت?دندن\S*|la[7h]en\S*|lahhin\S*|song|songs|sing|singing|nasheed|music|melody|tune)(?=\s|$)/;
  var BEGIN = /^(?:و?(?:ساوي\S*|ساعد\S*|نبا\S*|شل|حط\S*|انا|انت|عندي|كتبت\S*|فيك|abi|abghak|ya5i|sawh?a|سو|سوي|سوه|سوها|سويها|سويه|سولي|سويلي|سوولي|سوهالي|تسوي\S*|اسوي|حول\S*|تحول\S*|تحويل|خل|خلي|خلها|خليها|خلوها|طلع\S*|تطلع\S*|جيب|جيبها|جيبلي|جيبلنا|اعمل\S*|تعمل\S*|عمول|عملي|اصنع|انشئ|انشي|صمم|ولد|الف|ركب\S*|لحن\S*|تلحن\S*|تلحين|غن|غني\S*|غنها|غنه|غنو\S*|غنا\S*|اغنيه|شيله|شله|شلها|انشوده|نشيد|زفه|انشد\S*|سجل\S*|عطني|اعطني|اعطيني|هات\S*|نفذ\S*|ابي\S*|نبي\S*|ابغ\S*|نبغ\S*|اب[او]\S*|اريد\S*|نريد\S*|بدي|بدنا|بغيت\S*|بغينا\S*|عايز\S*|عاوز\S*|ودي|ياليت|ممكن|ابيك|تكفي|تكفون|يلا|لو|هل|تقدر|تقدرين|بليز|رجاء|ارجو\S*|من|بدون|بلا|بس|لا|مابي|اففف?|make|please|pls|sing|turn|sawi\S*|abiha|اسمعها|اسمع|convert|i|can|could|this|song))$/;
  var CHATTY = /^(?:i|we|you|u|can|could|would|want|need|put|to|it|and|for|me|as|an|the|that|these|out|of|slow|soft|in|with|plz|يبا|شلون|شرايك|عاد|نحط\S*|يعافيك|عافاك|يله|خذ|خاطري|حق|اللي|كلمات|تعرف|ضيف|لها|مساء|صباح|الخير|كتبها|اف|مو|تحلل|شنو|شو|وش|رايك|وين|لليوم|الوطني|دويتو|وبنت|الاغنيه|اغنيه|حطها|حطه|علي|ابيها|ابي|تنقلب|تصير|وودي|هالقصيده|شعر|ساعدني|ساويلي|ياها|للمره|العاشره|اف+|اهديها|لزوجتي|كيف|اخليها|الان|قم|بتلحين|قلت|لكم|اخوك|يا|ياخي|اخي|اخوي|غبي|حبيبي|عمري|صديق|بابا|عمران|مها|يلا|تكفي|تكفون|بس|لو|سمحت|سمحتي|تكرمت|من|فضلك|هذي|هذا|هذه|هاي|هاذي|ذا|ذي|قصيدتي|كلماتي|شعري|(?:ال|ها?ل)(?:قصيده|كلمات|كلام|شعر|ابيات|نص)|القصيد|كتبتها|كتبت|كتبته|انا|انت|قلت|قلتلك|لك|لي|والله|بالله|عليك|هلا|مرحبا|السلام|عليكم|شخبارك|عندي|وانا|طيب|زين|اوك|اوكي|الحين|هل|كم|مره|اقول|اقولك|تعبت|معاك|رفيق|يالله|يا|باشا|ارجوك|منه|منها|بعد|شخبارك|ياريت|يا ليت|ليت|اذا|انها|اياه|ده|دي|دا|بها|لاني|فوق|حق|ابوي|امي|لامي|الله|يرحمه|يخليك|يوفقك|يعطيك|العافيه|لا|تشرح|تكتب|ولا|تعدل|تغير|شي|كلام|زايد|بدون|بلا|بسرعه|خلاص|و|ثاني|ok|okay|hi|hello|hey|please|pls|this|poem|my)$/;
  /* ينفي عملًا آخر («لا تشرح»، «مو قصيدة ثانية»، «بدون كلام زايد»): لا يُحسب عليه */
  function unsaid(f){ return f.replace(/(?:^|\s)(?:و?لا|مو|مب|مش|بدون|بلا|من غير|مابي|ماابي|ما ابي|ما ابغي|ما ابا|ما اريد|ما طلبت|مو طالب)\s+(?:لي\s+|ابي\s+|ابيك\s+)?(\S+)(?:\s+لي\s+\S+)?/g, function(x, w){ return SONGY.test(w) || /^(?:سو|تسو|نسو|ابي|ابغ|ابا|اريد|بدي|عايز)/.test(w) ? x : ' '; }).replace(/\s+/g, ' ').trim(); }
  var NOSONG = new RegExp('(?:^|\\s)و?(?:ما|مو|مب|مش|لا|مابي|ماابي|بلا|بدون|بدل|بدال|بلاش|من غير|غير|قبل ما|انتهت|خلصت)\\s+(?:(?:ابي|ابيها|ابيه|ابغي|ابغا|ابغاها|ابا|اباها|اريد|اريدها|بدي|عايز|عايزها|طلبت|تسويها|تسوي|تسويه|هي|هذي|قلت)\\s+)?(?:و?(?:ال)?(?:اغني\\S*|غنيه|اغاني|غناء?|لحن|تلحين|شيله|نشيد)|[اتن]?غني\\S*|ت?لحن\\S*|تسويها?|تسوي)(?=\\s|$)'
    + '|(?:^|\\s)(?:ولا|او) (?:ال)?(?:قصيده|اغنيه|شعر|نشيد|ضعيف)(?=\\s|$)|(?:^|\\s)(?:ال)?اسم(?:ها)?(?! ال)(?=\\s|$)|(?:^|\\s)(?:و?(?:ب|ل|لل|ال|هال)?(?:معني|معاني\\S*|معناها?|شرح|شرحها|تشرح\\S*|اشرح\\S*|فسر\\S*|تفسير|اعراب\\S*|ترجم\\S*|ترجمه|تترجم\\S*|صحح\\S*|تصحح\\S*|تصحيح|دقق\\S*|لخص\\S*|تلخيص|ملخص|قارن|مقارنه|حلل\\S*|تحلل\\S*|تحليل|تقييم|تقيم\\S*|قيم|قيمها|رايك(?! (?:ت|ن|ب|ا?لو)\\S+)|راي|عنوان|هاشتاق\\S*|غلاف|بوستر|صوره|صورها|تصميم|لوحه|فيديو|كليب|ريل|جدول|ملف|pdf|وصف|نصايح|نصيحه|القاء|تلقي\\S*|القها|القيها|اقرا\\S*|تقرا\\S*|قراءه|قرايه|كمل|كملها|تكمل\\S*|كلمه|وزن|الوزن|موزونه|بحر|قافيه|القافيه|مقام مناسب|المناسب\\S*|يجوز|حكم|رتل\\S*|حلل\\S*|احمل|تحميل|اتعلم|تعلم|اعزف|مقطع|يوتيوب|حقوق\\S*|(?:مو|مب|مش|ما هو|ماهو|ما في) (?:لازم|ضروري|قصدي|طالب|داعي)|الفاتوره|نقاط|تلاوه|تجويد|قران|القران|احفظ\\S*|(?:رقم|سعر)(?= ملحن| ال|$)|فلوس|شكلها|تشكيل|شكل(?= ال)|كاتب\\S*|كتبها|شاعر\\S*|الشاعر|قايل\\S*|قالها|مين|منو|من (?:هو|كتب|غني|لحن|قال|ملحن|مغني)|كم(?! مره)|متي|سنه|كيف(?! ما)|(?:اغنيها|الحنها|بغنيها|بلحنها|بلحنها وبغنيها) (?:انا|بنفسي)|انا اللي|رسمه|رتبها|رتب|اختصر\\S*|بطاقه|رساله|منشور|بوست|تغريده|كابشن|انشرها|حلال|حرام|احسن|افضل|ينفع|تنفع|يصلح|تصلح|يشتري|رابط|تاريخ|قصه|المشكله|meaning|translate|translation|explain|correct|who|title|picture|image|poster|video|summary|read|recite))(?=\\s|$)');
  var TONE = /^(?:جي|هيب|هوب|hip|hop|و?ب?صوت|و?(?:ال)?موسيقي|عليها|فيها|شي|music|into|a|ب?لهجه|قوي|حلو|حزين\S*|حماسي\S*|خليجي\S*|اماراتي\S*|سعودي\S*|كويتي\S*|عراقي\S*|قطري\S*|و?عود|عالعود|و?ناي|رجال\S*|رجل|راجل|بنت|بنيه|شب|شاب|حرمه|نسائي|هادي\S*|رومنسي\S*|رومانسي\S*|وطني\S*|قديم|و?طبول|مع|و?ايقاع|خفيف|جماعي|للاطفال|للعروس|للمدرسه|من|ده|دي|الي|لي|التاليه?|شويه|دافي)$/;
  var THING = /^(?:[بلوفك]?(?:ال|ها?ل|لل)?(?:قصيده?|كلمات|كلماتها|كلام|حكي|شعر|ابيات|نص)|اغنيه|اغنية|شيله|نشيد|انشوده|غنيه|song|qaseeda|sheela|\S*ghniy?a|lyrics|words|poem)$/;
  /* يريد تغيير الكلمات قبل الغناء، أو يحكي عن غيره: للمساعد، ثمّ «سوها» بعد أن يغيّرها */
  var EDIT = /(?:^|\s)و?(?:زيد\S*|تزيد\S*|احذف\S*|امسح\S*|كمل\S*|اكمل\S*|تكمل\S*|عدل\S*|تعدل\S*|تعديل|حسن|حسنها|صلح\S*|بدل\S*|غير(?:ها|ي| كلمه| كلمات| البيت| الكل\S*| ا?ل?اسم)|طورها|تطورها|خلها اطول|تغير\S*|اختصر\S*|طولها|رتب\S*|كرر\S*|خليها اطول|شيل (?:ال|اخر|اول|اسم|كلم)\S*|حط (?:اسم|كلم\S*)|رايك(?! [تن])|اكتب\S*|غير فيها|زود\S*|اخري|مستوحا\S*|بنفس الاسلوب|حولها لل\S+|خلها قصيده|(?:من )?وين (?:احصل|اقدر|القي)|طريقه|بالذكاء|نفس الموضوع|تشبه\S*|علي نمط\S*|بهالمعني|اقصر|شوف|كلمات احلي|احد غن\S*|about|name|first|like|fix|edit|correct|rewrite|خلها بال(?!عود|صوت|لهجه)\S+|ضيف(?! ل\S+ (?:لحن|موسيقي|صوت)| لحن| موسيقي)|الفرق|كم سعر|احد يسوي|(?:ال)?بيت(?:ين)?|(?:اول|اخر) (?:بيت\S*|سطر\S*)|ب?كلمات (?:ثاني\S*|جديد\S*|غير\S*|من عندك)|كلمات(?= من عندك))(?=\s|$)|(?:^|\s)(?:ال(?:ملحن|مطرب|فنان|مغني|شاعر)|\S+ هو اللي) (?:راح )?ب?ي?(?:سوي|لحن|غني|سجل)\S*/;
  /** كلام مع قصيدة: هل يعني «غنّوها»؟ */
  /* يحكي عمّن غنّاها («هل احد غنى هالقصيدة»، «سمعت أغنية فيها هالكلمات») */
  var SANG = /(?:^|\s)(?:احد|حد|مطرب|اللي|مين|فنان|المطرب|الفنان|خالي|ابوي|عمي|جدي)(?: \S+)? (?:غني|غنا|غناها|غنيها|سجل|لحن|لحنها)(?=\s|$)|(?:^|\s)سمعت (?:\S+ )?اغنيه/;
  function sings(t){ if(SANG.test(wordy(t))) return false; if(REC.test(wordy(t)) && !NOSONG.test(unsaid(wordy(t)))) return true; var f = beats(wordy(t)).replace(/(?:^|\s)كيف (?=(?:اخلي|احول|اسوي)\S*)|(?:^|\s)كيف$|(?:^|\s)(?:ليش|ليه|شفيك) ما (?=ت)/g, ' ').trim(); if(!f || f.split(' ').length > 40 || /(?:^|\s)(?:ولا|او) (?:قصيده|اغنيه|شعر)/.test(f)) return false; var g = unsaid(f); return SONGY.test(g) && !NOSONG.test(g) && !NOT.test(g) && !EDIT.test(g) && !/(?:^|\s)(?:بدون|بلا|من غير) (?:ال|اخر|اول)(?:بيت\S*|كلم\S*| بيت)/.test(f); }
  /* الطلب الصريح (بلا سؤال المساعد): فعل غناء على هذه الكلمات، أو فعل صنع بعده اسم الأغنية، أو سطر كلّه اسمها ووصفها.
     وكلمة «موسيقى» أو «أغاني» وحدها في رسالة عن شيء آخر ليست طلبًا */
  var N_SONG = '(?:[وفبلك]|لل|هال)?(?:ال)?(?:ا?غني+[هت](?:ي|ن)?|سونق|ا?غنيا|[aou]gh?n[ei]+y+a\\S*|اغنبه|اغنيخ|اغني|ا?غنوه|شيله|شله|نشيد|انشوده|زفه|موال|سامري|عرضه|عياله|مهرجان|دبكه|هدهده|ترنيمه|لحن|تلحين|غنا|غناء|ملحنه|مغناه?|song|nasheed|sheela|sheila|[aou]?u?gh[aou]?niy+a\\S*|[ou]g[hn]*n?iy+a\\S*)';
  var IS_SONG = new RegExp('^(?:' + N_SONG + '|ب?(?:راب|دريل|ديجي|ريمكس)|t?rap|drill|dj|remix)$'); // بلا «ال»: «وخلي الدي جي يعلي غنانا» بيت
  var SINGIT = /^(?!(?:و|ل|ب)?ا?غنوه$|(?:و|ل|ب)?اغنيه$|شله$|و?ا(?:غنيه?|لحن)(?:ا|ه|ها|لك|لكم)$)(?:[وف]?(?:ل|ا)?(?:ب?ت|ي|ن)?(?:ا?غن[يو]?|لحن[يو]?|نشد[يو]?|انشد[يو]?|شل)(?:ها|يها|وها|هالي|يهالي|ه|لي|يلي|ولي|لنا|لنا ياها|الي)|تلحين(?:ها|ه)|مغناي\S*|غنا[يئء](?:ها|وها)|وغنا\S?ها|و?(?:تتغني|تنغني|تتلحن|تنلحن)|ملحنه|مغناه?|\S*ghann?[eia]\S*|\S*la[7h]+[ie]n\S*|و?ت?دندن(?:ها|ه|لي|يها)|متلحن\S*)$/;
  var SINGV = /^(?:[وف]?(?:ل|ب|ا)?ت?(?:غن[يو]?|لحن[يو]?|انشد[يو]?|نشد[يو]?|شل|تلحين)|غناء|tghanni|sing)$/, POINT = /^(?:هذ[يا]|هذه|هاي|هاذي|دي|ده|ذي|ذا|دول|اللي|it|this|that|these|poem|lyrics|words|هال\S+|hal|(?:ال|ل|هال)?(?:قصيده|قصيدتي|كلمات|كلام|شعر|ابيات|نص|حكي)|كلماتي|قصيدتي|شعري|ابياتي)$/;
  var MAKER = /^و?(?:دسوي\S*|ساوي\S*|سو|سوه|سوها|سوي(?![تن]\S)\S*|سوول\S*|سوهالي|سول\S*|تسو|تسوي\S*|تسوو\S*|نسو|نسوي\S*|اسوي|حول\S*|ا?ت?حول\S*|تحويل\S*|خل|خلي|خلها|خليها|خلوها|خليهالي|تخلي\S*|اخلي\S*|طلع\S*|تطلع\S*|جيب|جيبها|جيبلي|جيبلنا|ا?عمل\S*|ت?عمل\S*|عمول\S*|اصنع|انشي|انشئ|صمم|ولد|الف|ركب\S*|حط\S*|ضيف\S*|سجل(?:ها|ه|لي|هالي|يها)?|ا?عطني|اعطيني|هات\S*|نفذ\S*|[انت]?(?:بي|بغ[يا]?|با)(?:ك|ج|ها|ه|كم)?|يبغ\S*|نفسي|يبقي|te3mel\S*|t3mel\S*|ا?ريد\S*|نريد\S*|يريد|يبي|بدي|بدنا|بدي ياك|بغيت\S*|بغينا\S*|عا[يو]ز\S*|ود[يه]|خاطري|تصير|يصير|تنقلب|تقلب\S*|اسمع\S*|اسمعني|قم|make|turn|convert|want|create|compose|sawi\S*|sawh?a|abi\S*|abghak)$/;
  function far(g, i, j){ var c = 0; for(i++; i < j; i++) if(!talk(g[i])) c++; return c < 2; } // «ابي تبقى لي اغنيه»، «ما بيننا غنوة الريح»: بيت
  /* «سجلها لي بصوت حرمة»، «ابيها بصوت بنت» تحت قصيدة: غناء وإن لم يُذكر */
  var REC = /(?:سجل(?:ها|يها)|تسجلها|(?:^|\s)(?:ابيها|ابغاها|خلها|خليها))(?: لي)? ب?صوت (?:بنت|حرمه|امراه|رجال|رجل|شاب|ولد|مطرب\S*|مغني\S*|اماراتي|خليجي)|(?:^|\s)(?:ت?سجلها لي|تنسمع بال?عود)(?=\s|$)|^سجلها$/;
  function asks(t, whole){
    if(REC.test(wordy(t)) && !NOSONG.test(unsaid(wordy(t)))) return true;
    var f = beats(wordy(t)), w = f.split(' '); if(!f || w.length > 40 || !sings(t)) return false;
    if(PAST.test(f)) return false;
    var g = unsaid(f).split(' '), i, j; if(/(?:^| )(اغنيه|شيله) \1(?= |$)/.test(f)) return true;
    if(/(?:ها|ه|لي|هال\S+|هذ[يا]) (?:ب?صوت (?:مطرب|مغني|فنان)\S*|طربيه|مغنا\S*)(?=\s|$)|(?:ا?غنيه|شيله|انشوده|نشيد\S*|جلسه|لحن وغناء?) (?:\S+ ){0,3}(?:من |ب)?(?:هال|هذ[يا] ?)(?:كلمات|قصيده|شعر|كلام|ابيات|نص)|^(?:هذي )?(?:ال)?كلمات (?:ال)?اغنيه (?:فوق|سوها|ابدا|نفذ)|يتغن[يا]|المغني يقولها|(?:سوها|خلها|خليها|ابغاها|ابيها|اعملها|نبغاها) جلسه|(?:^| )(?:اغنيه|شيله) هذ[يا](?= لو| من فضلك|$)|(?:كلامي|كلماتي|شعري|قصيدتي) مغن\S*/.test(g.join(' '))) return true;
    for(i = 0; i < g.length; i++){
      if(SINGIT.test(g[i])) return true;
      if(SINGV.test(g[i]) && !/^(?:i|we|they|you|she|he|to|ان|خالي|ابوي|عمي|جدي|جدتي|اخوي|واحد|الفنان|المطرب|اللي|من|هو|هي)$/.test(g[i - 1] || '')) for(j = i + 1; j < g.length && j < i + 4; j++) if(POINT.test(g[j])) return true;
      if(MAKER.test(g[i]) && !(/^(?:و?[ان]?(?:بي|بغ[يا]?|با|ريد)|احتاج|need|want)$/.test(g[i]) && g.slice(i, i + 5).indexOf('ديجي') > 0) && !/^(?:ما|مو|لا)$/.test(g[i - 1] || '')) for(j = i + 1; j < g.length && j < i + 8 && (far(g, i, j) || g[i] === 'make' || g[i] === 'turn'); j++) if((!/^(?:make|turn|convert|want|create|compose)$/.test(g[i]) || g.slice(i, j).some(function(x){ return POINT.test(x); }) || /^(?:of|out|from)$/.test(g[j + 1] || '')) && IS_SONG.test(g[j]) && !/^(?:مع|عن|مثل|زي|في|كلمات|مو|مب|مش|ولا|لا|غير|بدون|with|about)$/.test(g[j - 1]) && !(/^ال/.test(g[j]) && /^(?:ا?[بر]|ود|بد|عا)/.test(g[i]))) return true;
      if(MAKER.test(g[i]) && /^(?:علي|لها|عليها|بلحن)$/.test(g[i + 1] || '') && /لحن/.test(g.slice(i, i + 5).join(' '))) return true;
    }
    /* اسم الأغنية وحده («شيله حماسيه»): سطر كامل، والقصيدة على قافية (تُفحص في sense) */
    return !!whole && g.length <= 9 && g.some(function(x){ return (IS_SONG.test(x) && !/^(?:ال.*|لحن|t?rap|drill|remix|dj)$/.test(x)) || /^(?:غن|غني|لحن|انشد)$/.test(x); }) && g.every(talk);
  }
  function talk(x){ x = wordy(x); return !x || CHATTY.test(x) || BEGIN.test(x) || MAKER.test(x) || SINGIT.test(x) || SINGV.test(x) || IS_SONG.test(x) || THING.test(x) || TONE.test(x); }
  /* أوّل الرسالة مهمّة أخرى: «سوي فيديو لمشروعي … مع موسيقى»، «ابي كود بايثون»، «خل الخلفيه سودا» */
  var JOB = /^(?:please |ممكن |لو سمحت )?(?:و?(?:سو\S*|اعمل\S*|ابي\S*|ابغ\S*|اريد\S*|ممكن|اصنع\S*|صمم\S*|اكتب\S*|عطني|i want|make|create|build|write)\s+)(?:\S+\s+){0,3}(?:فيديو|form|فورم|استماره|صوره|صور|تطبيق|التطبيق|موقع|الموقع|لعبه|كود|خطه|رحله|برنامج|قائمه|جدول|عقد|تصميم|شعار|بوستر|اعلان|رساله|ايميل|تقرير|عرض|code|app|website|video|image|email|list|plan)(?=\s|$)|^(?:فيديو|صوره|خل ال|غير ال|كبر ال|صغر ال|جدول|قائمه|عقد)/;
  var CODE = /[;{}=<>\[\]\\]|https?:|\w\(|^[^\s,]+(?:,[^\s,]+){2,}$|\b(?:error|import|const|module)\b|\b(?:SELECT|FROM|WHERE)\b/m;
  var FORE = /^(?:قلت ?لك|قلتلك|انا (?:ا?يريد|يبي|ابي|ابيك|ابغي)|يا ?ريت|خذ (?:ال|ها)\S+|ممكن|تكفي|تكفون|تعرف|تقدر|فيك|من فضلك|اللي فوق|لا (?:تكتب|تغير|تشرح)|ليش ما|بدون كلام|عاد يلا|يلا|يالله|يا ?(?:اخي|خي|باشا|غبي)|رفيق|ارجوك|اف+|هذ[يا] كلم\S*|(?:هاي|هذ[يا]|هذه) (?:ال)?(?:قصيده|كلام|شعر|ابيات)|بسرعه|السلام عليكم|القصيده هاي|كلمات \S+|انا اريد|please|can|ya5i|حق اليوم)(?=\s|$)/;
  var PAST = /(?:^|\s)(?!ما )(?:اللي )?(?:سوي(?:ت|نا|تو)\S*|سجل(?:ت|نا)\S*|عملت(?:ها|وها)|عملنا\S*|لحنت\S*|غنيت\S*)(?=\s|$)/; // «سويتها اغنيه امس»: خبر
  var WISH = /^و?(?:[انت]ا?ب(?:ي|غ[يا]?|ا)(?:ك|ج|كم|ها)?|يبي|يبغي|يريد|ارجو\S*|ريت|خلني|شرايك|رايك|ساعدني|هل|نبغ\S*|ودي|ودنا|بدي|بدنا|بدك|عا[يو]ز\S*|ا?ريد(?:ك|كم)?|خاطري|نفسي|ممكن|ياريت|ياليت|بغيت\S*)$/;
  var IMPER = /^(?:و?(?:سو|غن(?!ي?ه$)|لحن|حول|عمل|اعمل(?:ها|لي|ي)|ركب|طلع|انشد|شل|حط|خل|سجل|دندن)|make|turn|sing|convert)/;
  var ABOUTME = /^و?(?:هذ[يا]|هذه|هاي|هال\S+|كتبت\S*|انا|عندي|يا ?(?:اخ|غبي|عمران|مها)\S*|السلام|هلا|مرحبا|اذا|لو|مشكور|شكرا|ليش|ليه|من فضلك|please|رفيق|صديق|يالله|يلا)(?=\s|$)/;
  var STUDY = /^(?:ممكن |لو سمحت )?(?:حلل|اشرح|شرح|تشرح|ترجم|ترجمه|صحح|تصحح|قيم|لخص|اعرب|معني|ابي (?:معني|شرح|ترجمه|تشرح|تصحح|اعرف|احمل|اتعلم)|شو معني|وش معني)\S*(?=\s|$)/;
  var INSTR = /موسيقي (?:فقط|بس)|بدون (?:كلام|غناء|كلمات|صوت)(?=\s*(?:\n|$))|instrumental/;
  var ASKLINE = /^و?(?:كيف|شو|وش|شنو|هل|كم|متي|ليش|من وين|وين (?:احصل|القي)|مدتها?|للنوم|يقول المطرب|how|what|when)(?=\s|$)/;
  var MOODY = /^(?:حزين|حماسي|هادي|رومنسي|رومانسي|وطني|طربي|شعبي|حلو|كامل|قصير|طويل|قديم)ه?$/;
  var DESC = /^(?:ب?(?:ال)?لهج\S*|(?:خليجي|اماراتي|سعودي|كويتي|عراقي|قطري|بحريني|عماني|مصري|لبناني|سوري|مغربي|اردني)ه?|(?:ال)?(?:كويتي|اماراتي|خليجي|سعودي)ه|و?(?:ب|ع|بال|عال)?عود|بس|فقط|ست|بنت|بنيه|حرمه|رجال\S*|رجل|راجل|طفل|اطفال|شاب|ولد|مطرب\S*|مغني\S*|له|لها|لي|لك|ياها|اياها|كده|بليز|عليها|رجاء|وصوت|طبول|وطبول|التالي|التاليه|وغنا\S*|ولحن\S*|please|with|female|male|voice|style|soft|slow|sad|happy|plz)$/;
  /* نصّ قرآنيّ: للمساعد لا للتلحين */
  var HOLY = /[﴿﴾ۖ-ۭٱ]|قل هو الله احد|قل اعوذ برب|رب العالمين الرحمن|وضحاها|اعطيناك الكوثر|اذا جاء نصر الله|الم نشرح لك|(?:^|\n)\s*سوره /;
  function rhymes(p, least){ var e = {}, l = p.split('\n').filter(Boolean), c = 0, k; l.forEach(function(x){ x = wordy(x).replace(/\s/g, '').slice(-2); e[x] = (e[x] || 0) + 1; }); for(k in e) if(e[k] > 1) c += e[k]; return c >= l.length * (least || 0.7); }
  /* سطره حكاية عن القصيدة لا طلب: من غنّاها ويغنّيها («ابوي كان يغنيها»)، ومن يلحّنها له («ابي ملحن يلحنها، تعرف احد؟»)، ولحنها اسمًا («لحنها جميل»)، وكلمات جديدة على مثالها */
  var STORY = new RegExp('(?:^|\\s)(?:(?:كان|كانت|كنا|كنت|كانوا)(?! (?:ابي|ابغ|اريد|اتمني))|المفروض|اتمني|تخيل|احلم|ادور|ليت (?![كت])\\S+ \\S*|ب?تعرف (?:احد|حد|حدا|واحد|ملحن|مطرب)|وين (?:احصل|القي|اسمعها|استديو)|كم ياخذ|الملحن|ملحن|اعطيها|\\S*غن\\S+ (?:لي |لنا |له )?كل (?:ليله|يوم)|بنفسي|بنفسك|ناقص\\S*|عشان تصير|ا?تعلم|اتدرب|ادرب|علمني|غناها|غنتها|غناوها|سواها|غنيت\\S*|وش لحنها|شو لحنها|ايش لحنها|اعرف لحنها|عن لحنها|عجبني لحنها|سمعتها|احملها|رابطها|الاصليه|المفضله|اسم الاغنيه|دور لي|شغل لي|شغلها لي'
    + '|(?:امي|جدتي|اختي|زوجتي|بنتي|ابوي|خالي|عمي|اخوي|خويي|صديقي) (?:\\S+ )?(?:[يتب]+ا?(?:غن|لحن)|سوا|غن|لحن)\\S*|(?:مناسبه|تصلح|تنفع|جاهزه) (?:لل|ل)\\S+'
    + '|لحنها (?:لي )?(?:مكسور|جميل|قديم|ضاع|ما|مو|احلي|من|مشهور|يشبه|صعب|معروف|ملحن|صديق\\S*|واحد|خالي|عمي|اخوي|خويي|ابوي|ولد|الفنان|فنان|فايز)|(?:كلمات (?:ال)?اغنيه|اغنيه|شيله|نشيد|كلمات) (?:مثل|ثانيه غير|جديده مثل)\\S*|مثلها)(?=\\s|$)|^لحنها (?:(?!بصوت|علي|لي |بال)\\S+ ?){1,4}[؟?]$|^كلمات اغنيه$|^ابي كلمات اغنيه(?! هذ)');
  var SINGER = /(?:^|\s)[وب]?ي(?:غني|غنو|لحن|نشد)\S*/, HIRED = /(?:^|\s)و?(?:ابي\S*|ابغ\S*|ابا|ودي|بدي|عا[يو]ز|اريد|نبي|خل\S*|فيه?)(?: \S+){0,3} ي(?:غني|غنو|لحن|نشد)\S*/;
  function story(t){
    var q = flat(t).trim(), f = wordy(t) + (/[؟?]\s*$/.test(q) ? '؟' : ''); if(/(?:^|\s)و?(?:سوها|سولي|سويها|سويلي|حولها|خلها|ابيها)(?: \S+){0,2} (?:اغنيه|شيله)/.test(f) && !/كان|مثل/.test(f)) return false;
    if(/(?:don ?t|do not) (?:sing|make)|critique/.test(f)) return true;
    if(!/غن|لحن|تلح|شيله|نشيد|نشد|مثل|سمع|احمل|رابط|لل?غنا/.test(f)) return false; // «كنت فاكر ان الطريق قصير»: بيت
    return STORY.test(f) || STORY.test(wordy(t)) || (SINGER.test(f) && !HIRED.test(f));
  }
  /* أوّل الرسالة وآخرها: كلامه لا أبياته (الملصوق ببيت: ما زاد عن طول البيت) */
  function tale(text){
    var l = cleanWords(text).split('\n').map(function(x){ return x.trim(); }).filter(Boolean), n = l.length; if(n < 3) return false;
    var len = l.map(function(x){ return x.split(/\s+/).length; }).sort(function(a, b){ return a - b; }), mid = len[n >> 1], fin = function(x){ return wordy(x).replace(/\s/g, '').slice(-2); };
    if([0, n - 1].some(function(i){ return l[i].split(/\s+/).length <= mid + 4 && asks(l[i]) && !story(l[i]) && !l[i].split(/\s+/).filter(function(x){ return !talk(x); }).length; })) return false; // طلبه الصريح في الطرف الآخر
    return [0, n - 1].some(function(i){
      var g = l[i].split(/\s+/), long = g.length > mid + 2; if(!long && l.filter(function(x, j){ return j !== i && fin(x) === fin(l[i]); }).length && g.some(function(x){ return !talk(x); }) && rhymes(l.filter(function(x, j){ return j !== i; }).join('\n'), 0.6) && !/ها(?:\s|$)/.test(wordy(l[i]))) return false;
      return story((long ? (i ? g.slice(Math.max(1, mid - 1)) : g.slice(0, g.length - mid + 1)) : g).join(' '));
    });
  }
  /** يفصل القصيدة عن كلامه. الطلب أقصر ذيل (أو رأس) يُفهم وحده، ثمّ يمتدّ على كلامه المتّصل به ويقف عند البيت؛ والشكّ يُبقي الكلام في البطاقة: بيت زائد يُرى، وبيت ضائع لا يُلاحَظ.
      sure: ردّ المساعد عن الأغاني أكّد أنّه طلب، فتكفي كلمة عنها */
  function rhy2(l){ return l.length > 2 || l.every(function(x){ return x.trim().split(/\s+/).length > 2 && !/[؟?:：]\s*$/.test(x) && !/[0-9٠-٩]/.test(x); }); }
  function sense(text, sure){
    if(tale(text)) return null;
    var all = cleanWords(text), l = all.split('\n').map(function(x){ return x.trim(); }).filter(Boolean), n = l.length, says = sure ? sings : asks, l0 = flat(l[0] || ''), i;
    if(n < 2 || all.length > 6000 || CODE.test(all) || HOLY.test(all) || HOLY.test(flat(all).replace(/\n/g, ' ')) || JOB.test(l0) || STUDY.test(l0) || INSTR.test(flat(all)) || (ORDER.test(l0) && !says(l[0]))) return null;
    var fin = function(x){ return wordy(x).replace(/\s/g, '').slice(-2); }, len = l.map(function(x){ return x.split(/\s+/).length; }).sort(function(a, b){ return a - b; }), mid = n === 2 ? len[0] : len[len.length >> 1], tail = '', up = '', reach = '';
    var ends = {}; l.forEach(function(x){ var k = fin(x); if(k.length === 2) ends[k] = (ends[k] || 0) + 1; });
    var own = function(w){ return w.filter(function(x){ return !talk(x); }).length; }, arab = /[ء-ي]/.test(l.slice(1, -1).join(' ')), latin = function(x){ return !/[ء-ي]/.test(x) && /[a-z]/i.test(x); };
    /* سطر على قافية القصيدة وفيه كلمة غناء: بيت، لا طلب */
    var verseLine = function(x, others){ var g = x.split(/\s+/); return g.length <= mid + 2 && !g.some(function(y, i){ return (POINT.test(wordy(y)) && THING.test(wordy(g[i + 1] || ''))) || (THING.test(wordy(y)) && /^(?:ده|دي|هذ[يا]|هاي)$/.test(wordy(g[i + 1] || ''))) || /^[بلم]?ن?هال/.test(wordy(y)); }) && ends[fin(x)] > 1 && own(x.split(/\s+/)) > 1 && rhymes(others, 0.6); };
    var W = l[n - 1].split(/\s+/), from = Math.max(0, W.length - 40), k = -1, at = -1, w = function(j){ return wordy(W[j] || ''); }, part = function(j){ var e = fin(W.slice(0, j).join(' ')); return ends[e] > (e === fin(l[n - 1]) ? 1 : 0); }; // قافية بيت آخر، لا نهاية الطلب نفسه
    for(i = W.length - 1; i >= from && k < 0; i--) if(says(W.slice(i).join(' '), !i)) k = i;
    if(sure && k >= 0 && own(W) > 1 && Math.abs(W.length - mid) < 3 && !asks(l[n - 1])) k = -1; // «وبذكرك تحلو الاغاني»: بيت
    if(k > 1 && k === W.length - 1 && w(k) === 'لحنه') k = -1; // «والطير يشدي لحنه»
    if(k >= 0){
      /* k أقصر ذيل هو طلب تامّ. يمتدّ على ما هو من الطلب بيقين («خلي مها تغنيها»، «من فضلك حوّل…»)، لا على «ابي / ودي / ممكن» قبل أمر تامّ («… ومن زمان ودي غنها لي»): الشكّ يُبقي الكلمة */
      var lead = function(j){ return FORE.test(wordy(W.slice(j, j + 2).join(' '))); }, wants = function(j){ return WISH.test(w(j)); }, stuck = false;
      var twice = function(){ for(var j = at - 1; j >= from && at - j < 7 && !(part(at) && !talk(w(at - 1))); j--) if(asks(W.slice(j, at).join(' '))){ at = j; twice(); return; } }; // «سولي اياها اغنيه سوها اغنيه»، «لحن هالكلام وغنه»
      at = k; twice();
      for(i = at - 1; i >= from && at - i < 3; i--){
        if(wants(i)){ if(IMPER.test(w(at))){ stuck = at === i + 1; break; } at = i; }
        else if(lead(i) || SINGIT.test(w(i)) || (MAKER.test(w(i)) && (!IMPER.test(w(at)) || /ها$/.test(w(i))))) at = i;
        else if(arab && latin(W[i])) at = i;
      }
      for(i = Math.max(from, at - 6); i < at && i < k; i++) if(/^(?:بدون كلام|لا (?:تكتب|تغير|تشرح))(?=\s|$)/.test(wordy(W.slice(i, i + 2).join(' ')))) at = i;
      for(i = k; i > at; i--) if(i > 1 && part(i) && !IS_SONG.test(w(i - 1)) && !MAKER.test(w(i - 1)) && !SINGIT.test(w(i - 1)) && !lead(i - 1)){ at = i; break; } // عند القافية
      twice();
      for(i = at - 2; at && !part(at) && i > 1 && i >= mid - 2 && at - i < 6; i--) if(part(i) && ABOUTME.test(wordy(W.slice(i, at).join(' '))) && own(W.slice(i, at)) < 2){ at = i; break; } // «… بذكرى الغرام كتبت هالقصيدة وابي احد يغنيها»
      if(W.length <= mid + 4 && at && (wants(0) || MAKER.test(w(0)) || ABOUTME.test(wordy(l[n - 1]))) && NOSONG.test(unsaid(wordy(l[n - 1])))) return null; // «اريد اعرف من غنى هالاغنيه»
      var pre = W.slice(0, at), about = ABOUTME.test(wordy(l[n - 1])), has = pre.some(function(x){ return THING.test(wordy(x)) || /^كتبت/.test(wordy(x)); });
      if(at && !stuck && (!part(at) || (own(pre) === 0 && (wants(0) || lead(0) || MAKER.test(w(0))))) && ((about && (own(pre) < 2 || (has && W.length <= mid + 3 && own(pre) < 3))) || (own(pre) === 0 && !(mid < 4 && /^و?ان[اتي]+$/.test(w(0)))) || (own(pre) < 2 && (lead(0) || MAKER.test(w(0))) && !wants(0)))) at = 0; // السطر كلّه كلامه
      if(at > 0 && W.length <= mid + 4 && /^و/.test(w(at)) && /^(?:خلها|خليها|سوها|حطها|حولها)$/.test(w(0)) && MAKER.test(w(at))) at = 0; // «خلها على لسان الاطفال وسوي أغنية»
      if(at === 0 && W.length <= 40 && !sings(l[n - 1])) return null;
      if(!(at > 0 && part(at)) && verseLine(l[n - 1], l.slice(0, n - 1).join('\n'))) at = -1;
    }
    if(at >= 0){
      /* نفي قبل الطلب («مو لازم تسوي أغنية»)، أو حكاية عمّن غنّاها */
var b0 = wordy(W.slice(0, at).join(' ')), says0 = /(?:^|\s)((?:(?:ما (?:ابي|ابغي|ابا|عندي)|بدون|بلا|مو|مب|مش) (?:شرح|كلام|مانع|شعر|موسيقي|شي|تحليل|كتابه)(?: بس)?)|(?:ليش|ليه) ما)$/.exec(b0);
      if(/(?:^|\s)ما$/.test(b0) && /^ت\S*(?:لي|لنا)$/.test(w(at))) at--; // «ما تغنيلي القصيدة دي»
      else if(says0) at -= says0[1].split(' ').length; // «ما ابي شرح سوها اغنيه»
      else if(/(?:^|\s)(?:و?لا|مو|مب|مش|ما|بلاش|بدون|من غير|مين)(?: (?:لازم|ضروري|ابي|ابيك|ابغي|ابغاك|اريد|اريدك|قصدي|داعي|طلبت|قلت))?$/.test(b0) || SANG.test(wordy(W.slice(Math.max(0, at - 4)).join(' '))) || (/^و?غن[\u0651]?ى$/.test(W[at]) && at < mid && own(W.slice(0, at)) > 0)) return null;
      /* عمل آخر قبل الغناء («زيدها بيتين وسوي أغنية»): في كلامه بعد البيت، لا في البيت («واكتب لك اشعار من الياسمين») */
      for(var e0 = part(at) ? at : W.length > mid + 4 || at >= mid + 2 ? Math.max(1, mid - 1) : 0; e0 > 0 && e0 < at && !part(e0) && at - e0 > 6; ) e0++;
      if(part(at)) for(i = Math.max(2, mid - 1); i < at - 1; i++) if(part(i)) e0 = i;
      var b4 = wordy(W.slice(e0, at).join(' '));
      if(b4 && e0 < at && (EDIT.test(unsaid(b4)) || NOSONG.test(unsaid(at < 3 ? b4 : (b4 + ' ' + w(at) + ' ' + w(at + 1)).replace(/(?:^|\s)و?(?:ال)?(?:بحر|قصه|كلمه|وزن|تاريخ)(?=\s|$)/g, ' '))) || /(?:^|\s)و?(?:صحح|ترجم|زيد|عدل|كمل|رتب|اختصر)\S*/.test(b4))) return null;
      if(EDIT.test(unsaid(wordy(W.slice(at).join(' '))))) return null; // «… خليها أطول وسوي أغنية»
      tail = W.slice(at).join(' '); reach = tail; up = all.slice(0, all.lastIndexOf(l[n - 1])) + W.slice(0, at).join(' ');
      for(var u2 = up.trim().split('\n'), z; u2.length > 3 && (z = u2[u2.length - 1].trim()) && z.split(/\s+/).length < 8 && !(ends[fin(z)] > 1) && sings(z) && own(z.split(/\s+/)) < 2; up = u2.join('\n')) u2.pop(); // طلبه على سطرين
    }else{
      var h = l[0].split(/\s+/), H = Math.min(h.length, 40), p = 0, s = 0, q, a, b, c0;
      for(i = 1; i <= H && !p; i++) if(says(h.slice(0, i).join(' '), i === h.length)) p = i;
      if(!p) return null;
      for(i = p - 1; i > 0 && !s; i--) if(says(h.slice(i, p).join(' '))) s = i;
      if(own(h.slice(0, s)) > 2 && !/[:：؟?]\s*$/.test(l[0]) || (h.length <= mid + 1 && verseLine(l[0], l.slice(1).join('\n')))) return null; // «وانا لعيونك كل يوم اغنيها»: بيت
      /* وصف الطلب بعده («بصوت رجال»، «من هالابيات»)، ثمّ يبدأ البيت. والصفة تتبع اسمها: «اغنيه هادي البحر» بيتها يبدأ بـ«هادي» */
      for(q = p; q < H; q++){
        a = wordy(h[q]); b = wordy(h[q + 1] || ''); c0 = wordy(h[q - 1] || ''); var V = /^و?ب?صوت$/.test(c0), who = /^(?:بنت|بنيه|حرمه|ست|رجال\S*|رجل|راجل|طفل|اطفال|شاب|ولد|مطرب\S*|مغني\S*)$/;
        if(!a || (arab && latin(h[q]))) continue;
        if(who.test(a)){ if(V) continue; break; }
        if(/^(?:لي|لك|له|لها|ياها|اياها|الي)$/.test(a)){ if(SINGIT.test(c0) || SINGV.test(c0) || MAKER.test(c0)) continue; break; }
        if(MOODY.test(a)){ if(V || (/ه$/.test(a) && (IS_SONG.test(c0) || MOODY.test(c0) || DESC.test(c0))) || /لحن|رجال|رجل|بنت|حرمه|مطرب|اسلوب|^غنا/.test(c0)) continue; break; }
        var bs = /^(?:(?:راب|تراب|trap|دريل|ديجي|دي جي) )?(?:مع |و)?ب?(?:ال)?(?:بيس|باس|bass|808) (?:ثقيل|قوي|عالي|عميق|جامد)ه?(?=\s|$)/.exec(wordy(h.slice(q, q + 5).join(' '))); if(bs){ q += bs[0].split(' ').length - 1; continue; } // «راب مع بيس ثقيل» وتحتها القصيدة
        if(DESC.test(a)) continue;
        if(a === 'بصوتك' || (/^لها?$|^له$/.test(a) && IS_SONG.test(c0)) || (a === 'ميلاد' && c0 === 'عيد')) continue;
        if((a === 'عيد' && b === 'ميلاد') || (/^(?:مع|بدون|بلا)$/.test(a) && /موسيقي|ايقاع|طبول|عود/.test(b))){ q++; continue; }
        if(/^و?ب?صوت/.test(a)){ if(/^ال/.test(b) || (/^و?ب?صوت$/.test(a) && !DESC.test(b) && !MOODY.test(b))) break; continue; }
        if(IS_SONG.test(a)){ if(DESC.test(b) || MOODY.test(b) || !b || /^و/.test(a)) continue; break; }
        if(THING.test(a) && !THING.test(c0) && (/^[بلم]?ن?(?:ال|هال)/.test(a) || POINT.test(c0))) continue;
        if(/^(?:دي|ده|دول)$/.test(a) && THING.test(c0)) continue;
        if(POINT.test(a) && (THING.test(b) || DESC.test(b))) continue;
        if(/^(?:من|مع|علي|بدون|بلا|في|يا|لو|in|out|of|a|an|the)$/.test(a) && (a !== 'يا' && THING.test(b) || (DESC.test(b) && !who.test(b) && a !== 'يا') || (POINT.test(b) && a !== 'يا') || latin(h[q]) && /^(?:a|an|the|of|soft|sad|happy|slow|male|female|khaleeji)$/.test(b) || /^(?:باشا|سمحت|سمحتي|تكرمت)$/.test(b))){ q++; continue; }
        break;
      }
      var dots = -1; for(i = 0; i < Math.min(h.length, p + 8) && dots < 0; i++) if(/[:：]$/.test(h[i])) dots = i + 1; // «Make a song out of this: …»، «لحن لي هالقصيدة: يا بنت بلدي»: ما بعد النقطتين بيت
      if(dots >= p || (dots > 0 && says(h.slice(0, dots).join(' ')))) q = dots; else dots = -1;
      var rest = h.slice(q), full = !rest.length || (dots < 0 && ends[fin(l[0])] < 2 && ((h.length <= mid + 4 && (own(rest) < 1 || (rest.length < Math.max(3, mid / 2 + 1) && own(rest) < 2) || !unsaid(wordy(rest.join(' '))))) || (rest.length < mid && asks(rest.join(' ')))));
      if(!full && dots < 0 && (h.length <= mid || (h.length === mid + 1 && ends[fin(l[0])] > 1 && !/ها(?: |$)|(?:^| )[بلم]?ن?هال/.test(wordy(h.slice(0, 2).join(' ')))))) return null; // أقصر من أن يكون طلبًا وبيتًا
      if(full && h.length <= mid + 1 && own(h) > 1 && ends[fin(l[0])] > 1) return null; // «غنّي يا بلبل…» بيت
      tail = h.slice(0, full ? h.length : q).join(' '); up = (full ? '' : rest.join(' ')) + all.slice(all.indexOf(l[0]) + l[0].length); reach = full ? wordy(l[0]) : tail;
    }
    var poem = poemOnly(up.trim()).replace(/[\s،,]+$/, ''), pl = poem.split('\n').filter(Boolean), rhy = rhymes(poem);
    /* يشير إلى كلمات لصقها («منها»، «هالكلمات»، «غنيهالي»): قصيدة ولو سألت في أبياتها، ولو كانت بيتين */
    var its = wordy(reach).split(' ').some(function(x){ return POINT.test(x) || /(?:ها|هالي|ياها)$|^منه$|^هال|^[بلم]ن?هال/.test(x) || /^(?:it|this)$/.test(x); }) || /تصير|^(?:هذ|كتبت)/.test(wordy(reach));
    if(pl.length < (its && !sure && rhy2(pl) ? 2 : 3) || poem.length < 24 || !verse(poem) || ORDER.test(flat(poem)) || (brief(poem) && !rhy)) return null;
    var qs = pl.filter(function(x){ return ASKLINE.test(wordy(x)) || /[؟?]\s*$/.test(x); }).length;
    if(!rhy && !(its && mid > 2 && qs < pl.length / 2) && ((qs > 1 && qs >= pl.length / 3) || (qs >= pl.length / 6 && qs && (ASKLINE.test(wordy(pl[pl.length - 1])) || (at < 0 && !wordy(l[0]).split(' ').some(function(x){ return POINT.test(x) || /ها$/.test(x); })))) || (mid < 3 && pl.length < 6))) return null; // «ابي اتعلم اغنيه بالعود / انا مبتدئ / شو ابدأ فيه»
    return sure || asks(tail) || asks(tail, its) || rhy || (poemy(poem) === 2 && pl.every(function(x){ return x.trim().split(/\s+/).length > 2; })) ? made({ lyrics: poem }, tail) : null;
  }
  /* بعد أن طلبها ولم تُفتح: «سوها» بأيّ كلام قصير، بلا سؤال ولا رفض ولا عمل آخر — «مافيها شي الكلمات سوها هذي كلمات الشيخ» */
  var DOIT = /(?:^|\s)و?(?:ابيها|اباها|ابغاها|اريدها|عايزها|عاوزها|بدي ياها|دسويها|(?:اسمعها|اسمعه)(?= الحين| الان|$)|خل(?:ها|يها)(?= (?:ب?صوت|بال?عود|مع|عود|كويتي|اماراتي|سعودي|حزين|هادي|حماسي))|where is my song|سوها|سويها|سوه|سويه|سوهالي|سويهالي|سولي(?: اياها| ياها| ال|$)|سوي?$|سوي?(?= (?:ال|ل|ها|يلا|لي$|الحين|الان|اللي قلت))|ابدا|ابداء|ايدا|ابدي|بلش|نفذ|نفذها|يلا|لحن|لحنها|لحنه|لحنلي|غن|سوي?(?= (?:غنيه|هذي|وحده))|غنها|غنيها|غنه|كمل|كملها|طلعها|شغلها|سويتها|تسويها|مره ثانيه|(?:اعمل|عمل|تعمل|عملت)(?:ها|ي|لي|هاش|ا)?|yalla|ok|okay|sawha|sawiha|عمول|حولها|اشتغل|حاول|جرب|عيد|اعد|نعم|ايوه|ايوا|اي|ايه|هيه|موافق|اوكي|اوك|تمام|زين|go|start|yes|do it|make it)(?=\s|$)/;
  var NODO = /(?:^|\s)(?:مكتوبه|كتابه|thanks|thank|thx|never|got it|ما قصرت\S*|خلاص (?:ما|انس|بطل|هون)|انس\S*|هونت|كنسل|الغ(?!ني)\S*|بطلت|وقف|بلاش|شكرا|مشكور|تسلم|بعدين|لا تسوي\S*|لا تسوها|ما تقدر|بسويها|بلحنها|بنفسي|اول|قبل|لحظه|اصبر|هل|كم|متي|منو|مين|كيف(?! ما)|رحله|احذف|تطبيق ثاني|امس|اللي قبل|القديمه|الاولي|no|dont|why|what)(?=\s|$)/;
  var NO = /(?:^|\s)(?:خلاص(?! (?:و?سو|سوها|يلا|ابد|غن))|خلص|سيبك|عوف\S*|بلاها|فاشل|مابي|ما ?يبي|ما ?يبغي|م[اش]ش? (?:بدي|اريد|ابي|ابغي|عايز|مهم|لازم|يحتاج)|يعني|مفيش|ماكو|صحح|شو|شنو|وش|ليش ما ?(?:عندك|فيه)|بفكر|ضيعت|بشتكي|حسبي|لا مو|لا يابه|لا تحفظ|ولا يهمك|اكلم|دعم)(?=\s|$)/;
  var KNOWN = /^(?:خلصنا|طلبته|منك|عليه|وحده|بعد|اللي|الي|حلو|كلامك|بسك|كلام|واشتغل|وقف|ونفذ|وانت|ساكت|سويتها|شو|تنتظر|من|قبل|انت|ليش|ليه|المحاوله|هسه|زلمه|عمل\S*|لسه|اكتب|عباره|وخلاص|انزين|شغلي|بدا|و?الحين|الان|هلق|هلا|بقي|بسرعه|سريع|مره|ثانيه|ثاني|كمان|اخري|عاد|خلاص|طبعا|اكيد|ماشي|تفضل|توكل|ابشر|ان|شاء|الله|مافيها|مافي|مافيه|ما|فيها|شي|شيء|now|again|please|go|ahead|just|sure|yeah|yep|then|على|بركه|خير|قلت|لك|قلتلك|نفس|كلماتي|هي|هو|هذا|كذا|كده|جدي|طلبتها|طلبت|انتظر|انتظرها|ناطر|مستعد|جاهز|صح|عليك|لا|تقدر|اقدر)$/;
  function saysDo(text){
    var f = wordy(text); if(/(?:^|\s)(?:كمل كلامك|يعني ايه|مفيش|صحح|عدل|زيد|ماكو)(?=\s|$)/.test(f)) return false;
    if(GO.test(f)) return true;
    if(!f || f.length > 160 || ORDERS.test(f)) return false;
    f = f.replace(/(?:^|\s)(?:كم مره(?: لازم)?(?: اقول\S*| قلت\S*)?|وقف (?:كلام|رمسه|هذره)|(?:هذا )?(?:ال|و?بحذف ال|ولا بحذف ال)?تطبيق(?: فاشل| تعبان| زفت)?|شكرا علي \S+|(?:ما راح|ما ?ب|مو شغلي|ليش) ?اكتب \S+)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    f = f.replace(/(?:ليش|ليه|لا)ا? ما ?(?=ت?سوي|عملت)/g, '').replace(/(?:^|\s)(?:كمل(?:ها)?(?! (?:ال)?(?:قصيد|كلم|ابيات|بيت|شعر))|قايل\S*|تونا?ي?|قول?ت ?لك)(?=\s|$)/g, ' سوها ').replace(/\s+/g, ' ').trim();
    f = f.replace(/(?:^|\s)(?:كيف|ليش|شلون) ما (?:تقدر|تعرف)(?=\s\S)/g, ' ').trim();
    if(/عود|oud|صوت|لهج/.test(f) && f.split(' ').length < 6 && f.split(' ').every(function(x){ return DESC.test(x) || MOODY.test(x) || WISH.test(x) || /^(?:وعود|oud|and)$/.test(x) || /^و?ب?(?:ال)?(?:صوت|لهجه)$|^(?:مع|علي)$/.test(x); })) return true; // «بصوت بنت» وحدها: وصف ما ينتظره
    var odd = wordy(text).split(' ').filter(function(x){ return !talk(x) && !DOIT.test(x) && !DESC.test(x) && !MOODY.test(x) && !WISH.test(x) && !KNOWN.test(x); }).length, firm = /(?:^|\s)و?(?:سوها|سويها|سوهالي|سويهالي|سوه|سويه|دسويها|غنها|غنيها|لحنها|اعملها|حولها|نفذها|طلعها|كملها|سولي (?:ال|اي?اها)\S*|ابيها|\S*(?:غنيه|شيله)|song|sing|make it|do it|ابدا بال\S+|هذي كلمات\S*)(?=\s|$)/.test(f);
    if(odd > (firm ? 3 : 0)) return false; // «يلا تصبح على خير»، «نعم فاهم»، «ابدا ما عجبني»
    var g = unsaid(beats(f)); return (DOIT.test(g) || (SONGY.test(g) && /(?:^|\s)(?:ابي\S*|ابغ\S*|ابا\S*|اريد\S*|عايز\S*|بدي|وين(?= (?:ال)?اغني)|سو|سوي|تسوي)(?=\s|$)/.test(g))) && !NODO.test(g) && !NOSONG.test(g) && !NOT.test(g) && !TASK.test(g) && !OFFER.test(g);
  }
  var ORDERS = /(?:^|\s)(?:سوي?|اعمل|اكتب|ابي)(?: لي)? (?:صوره|جدول|بطاقه|رساله|فيديو|بوستر|ملف|تصميم|رحله|موقع|تطبيق|لعبه)/;
  /* قصيدته التي طلب غناءها ولم تُفتح لها بطاقة، وإن كثر الكلام بعدها: اعتذار وإرشاد وانقطاع وتأكيد */
  function other(reply, his){ // كتب المساعد أبياتًا لا سطر منها في قصيدته
    var h = '\n' + wordy(his), own = 0, l = noHeads(reply).split('\n').map(function(x){ return x.replace(/[*_#>]+/g, '').trim(); }).filter(function(x){ return x && x.length <= 70 && x.split(/\s+/).length > 1 && !/[.:؟?!]$/.test(x) && !REFUSE.test(flat(x)); });
    l.forEach(function(x){ if(h.indexOf(wordy(x)) >= 0) own++; }); return l.length >= 2 && !own;
  }
  function waiting(ms, end){
    var fresh = '', newer = '', odd = false;
    for(var k = end; k >= 0 && k > end - 24; k--){
      var m = ms[k]; if(!m || m._loading || (m.cards && m.cards.kind !== 'song') || (m.attachments && m.attachments.length)) return null;
      if(m.cards) return null; // فُتحت
      if(typeof m.content !== 'string') return null;
      if(m.role === 'assistant'){ var af = flat(m.content); if(!REFUSE.test(af) && !GUIDE.test(af) && !ABOUT.test(wordy(m.content)) && !/^\s*⚠/.test(m.content)){ if(odd) return null; odd = true; } else fresh = fresh || m.content; continue; }
      var w = ask(m.content); if(!w || !w.lyrics) w = sense(m.content);
      if(odd && (w || poemy(poemOnly(cleanWords(m.content))) !== 2)) return null; // ردّ في شيء آخر
      if(w && w.lyrics){ if(newer){ w.lyrics = newer; return w; } return other(fresh, w.lyrics) ? null : w; }
      if(w && w.topic) return null;
      if(poemy(poemOnly(cleanWords(m.content))) === 2 && !ORDER.test(flat(m.content))){ newer = newer || poemOnly(cleanWords(m.content)); odd = false; continue; } // لصقها ثانية بتعديل
      if(!saysDo(m.content) && !reminds(m.content)) return null; // طلب آخر بينهما
    }
    return null;
  }
  var SINGS = /(?:^|\s)(?:و|ب|بال|ال)?غنا(?=ء|\s|$)|(?:^|\s)(?:غنيها|غنها|تغني\S*|مغني|مطرب)(?=\s|$)/; // بعد «بدون غناء»: يريدها مغنّاة
  function retone(w, f){ // «سوها بصوت بنت»، «سوها عود فقط»: ما قاله الآن يغلب
    var had = w.solo ? 2 : +w.oud || 0, band = bandIn(f, had), d = dialOf(f), v = voiceOf(f);
    if(band !== undefined){ w.oud = band > 0; w.solo = band === 2; } if(d) w.dial = d;
    if(v !== 'male' || MAN.test(f) || (w.voice === 'none' && SINGS.test(f))) w.voice = v;
    if(beatOf(f)){ w.type = beatOf(f); if(bandOf(f) !== 2) w.solo = false; } else if(/شيله/.test(f)) w.type = 'shela'; else if(/نشيد|انشوده/.test(f)) w.type = 'nasheed';
  }
  /* v-song-here: البطاقة مفتوحة فوق، وهو يقول «ابدا»، «وين الأغنية»، «ما أشوف البطاقة»: كان يجيبه المساعد «ما أنشأت بطاقة». تنفتح ثانية بكلماتها واختياراته، بلا خصم (الخصم بالزرّ وحده) */
  var DENIES = /(?:^|\s)(?:ما|لم|لا) (?:انشات|انشا|انشي|سويت|جهزت|فتحت|ظهرت|توجد|يوجد|في|فيه) (?:لك )?(?:اي )?(?:ال)?(?:بطاقه|اغنيه|تسجيل)|ينقصني اداه[^\n]{0,40}(?:غناء|اغاني|اغنيه|تلحين)|(?:ادوات|اداه)[^\n]{0,30}ما تتيح[^\n]{0,20}(?:تسجيل|غناء|تلحين)/;
  var WHEREIS = /^(?:(?:طيب|زين|عاد|يا ?اخي|انزين|بس) )?(?:و?وين(?:ها|ه|هي| (?:هي )?(?:ال)?(?:اغنيه|شيله|بطاقه|نشيد|لحن|تسجيل))|(?:ما|مافي|ما ?في|مفيش) (?:(?:طلع|ظهر|وصل|سوي|اشوف|شفت|شوف|اسمع|سمع|اشتغل)\S* ?)?(?:شي|(?:ال)?(?:اغنيه|بطاقه|شيله|نشيد|لحن|صوت|تسجيل))?|ليش ما (?:سوي|طلع|ظهر|بدي|لحن|غني|اشتغل)\S*(?: (?:ال)?(?:اغنيه|بطاقه|شيله))?|خلصت|جاهزه|(?:ابي|ابغي|اريد|خلني) (?:اسمع(?:ها)?|(?:ال)?(?:اغنيه|شيله|بطاقه))(?: (?:جاهزه|الحين|الان|اغنيه|الاغنيه))?|(?:شو|وش|ايش|شنو) اسوي(?: الحين| الان)?|(?:انت )?كذاب|تكذب(?: علي)?)$/;
  function cardUp(ms, end){
    for(var k = end; k >= 0 && k > end - 12; k--){
      var m = ms[k], s; if(!m || m._loading || typeof m.content !== 'string' || (m.attachments && m.attachments.length)) return null;
      if(m.cards){ s = m.cards.kind === 'song' && m.cards.song; return s && s.state === 'form' && (s.lyrics || sung(s) === 'none') ? { lyrics: s.lyrics || '', topic: s.topic || '', ref: false, type: s.type, voice: sung(s), mood: s.mood, oud: !!s.oud, solo: s.oud === 2, dial: s.dial || '', again: true } : null; }
      if(m.role === 'assistant'){ var af = flat(m.content); if((!REFUSE.test(af) && !GUIDE.test(af) && !DENIES.test(af)) || /[؟?]\s*$/.test(m.content)) return null; } // «أكتب لك كلمات جديدة؟»: «يلا» جواب عليه
      else if(m.content.length > 160 || ORDERS.test(flat(m.content)) || sense(m.content)) return null; // طلب آخر، أو قصيدة أحدث
    }
    return null;
  }
  function reopen(text){
    var f = wordy(text), ms = (getCurrent() || {}).messages || [];
    if(!f || f.length > 80 || !(WHEREIS.test(f) || (saysDo(text) && !/^(?:نعم|تمام|طيب|اوك|اوكي|ok|okay|yes|اي|ايه|ايوه)$/.test(f)) || reminds(text)) || ORDERS.test(f) || /(?:^|\s)(?:عن|(?:ال)?(?:ثاني|جديد|قديم|اصلي)\S*|اخري|انت عمري)(?=\s|$)/.test(f) || /(?:^|\s)كمل (?!(?:ال)?اغنيه)/.test(f) || !(WHEREIS.test(f) || f.split(' ').every(function(x){ return talk(x) || /^(?:ابدا|ابداء|ايدا|ابدي|بلش|كمل|كملها|شغلها|yalla|start|go)$/.test(x); }))) return null; // «سوها عرض بوربوينت»: طلب آخر
    if(f.split(' ').every(function(x){ return TONE.test(x) || DESC.test(x); })) return null; // «عود»، «صوت بنت؟»: وصف بلا طلب
    var w = cardUp(ms, ms.length - 1); if(w) retone(w, flat(text));
    return w;
  }
  function goOn(text){
    var ms = (getCurrent() || {}).messages || [], a = ms[ms.length - 1];
    if(!a || a.role !== 'assistant' || typeof a.content !== 'string' || !saysDo(text)) return null;
    var af = flat(a.content).replace(/(?:ما|مو|لا) [اب]قدر/g, '');
    if(/[؟?]\s*$/.test(a.content) || /(?:^|\s)[اب]قدر(?:\s|$)|بدالها|بدلها|(?:قل|قول|قولي|اكتب|اكتبي) [«"“]?(?:ابدا|يلا|كمل|نعم)/.test(af)) return null; // «لكن أقدر أسوي لك صورة»: وافق على عرض آخر
    if(/^(?:نعم|اي|ايه|ايوه)/.test(flat(text).trim()) && (/[؟?]/.test(a.content) || /(?:^|\s)(?:تبي|تبغي|تبيني|تحب|حاب|خبرني|[اب]?(?:سوي|كتب|جهز) لك|ن(?:رتب|سوي|كتب|جهز|عدل))(?=\s|$)/.test(af))) return null; // «نعم» على عرض آخر
    var w = waiting(ms, ms.length - 1); if(!w) return null;
    for(var i = ms.length - 1; i >= 0 && ms[i].role === 'assistant' || (ms[i] && saysDo(ms[i].content)); i--) if(ms[i].role === 'assistant'){ var t = theirs(ms[i].content, w.lyrics); if(t !== w.lyrics){ w.lyrics = t; break; } } // كمّلها المساعد أو صحّحها: نسخته
    if(bandOf(af) === 2 && !w.oud){ w.oud = true; w.solo = true; } // وافق على «عود فقط»
    retone(w, flat(text));
    return w;
  }
  /* v-song-net: ما فات الكاشف فأجابه المساعد «اكتب «لحّن هذي الكلمات»» أو «ما عندي أداة»: البطاقة تفتح تحت ردّه، بلا كتابة ثانية وبلا خصم */
  /* رتّبها المساعد أو كمّلها: نسخته، بلا كلامه قبلها («تفضل كلماتك:») وبعدها («المقام: بياتي»، «جاهزة للتلحين.») */
  function theirs(reply, his){
    var l = poemOf(cleanWords(noHeads(reply))).split('\n'), mine = his.split('\n'), talk = function(x){ return !x.trim() || (mine.indexOf(x) < 0 && /[:：]|[.!]\s*$/.test(x)); };
    while(l.length && talk(l[0])) l.shift(); while(l.length && talk(l[l.length - 1])) l.pop();
    var g = l.join('\n'); return g.length >= 24 && worded(g, his) ? g : his;
  }
  var missed = {}; // ما مرّ على send ولم يُعدّ أغنية: لا تفتح البطاقة إلّا بعد ردّ على رسالة أُرسلت الآن
  /* تذكير بطلبه بلا «سوها»: «القصيده فوق»، «توني قايلك» */
  function reminds(k){
    var f = wordy(k); return k.length <= 160 && !/[؟?]/.test(k) && /(?:^|\s)(?:فوق|عندك (?:ال|فوق)\S*|كتبتها?|عطيتك\S*|ارسلت\S*|قلت ?لك|قلتلك|قايل\S*|طلبت\S*|وينها|خلصني|خلصنا|بسرعه|نفسها|تكذب|كذاب|هذي كلمات\S*|(?:ال|ها?ل)?(?:كلمات|قصيده|شعر) (?:حق|لي|انا|جاهز)\S*|استناك|انتظر\S*|استني\S*)(?=\s|$)/.test(f)
      && !NO.test(f) && !NODO.test(f) && !NOSONG.test(unsaid(f)) && !NOT.test(flat(k)) && !TASK.test(flat(k)) && !ORDERS.test(f);
  }
  /* اعتذار أو إرشاد لا غير: لا نوتة ولا ملاحظة على الوزن ولا كلمات ولا شيفرة */
  function hollow(a){ // كلّ جملة فيه اعتذار أو إرشاد إلى العبارة أو إعادة لطلبه؛ أيّ نصيحة («القصيدة على بحر الرجز»، «اكتب المذهب مرّتين») تُبقيه
    return a.length < 500 && !/```|https?:/.test(a) && a.split(/[.!؟?\n؛]+/).map(function(x){ return flat(x).trim(); }).filter(function(x){ return /\p{L}/u.test(x); }).every(function(x){
      var y = x.replace(/^(?:و|لكن|بس|طيب|تمام)\s+/, ''); if(/بطاقه الاغنيه.{0,20}(?:خطا|غير دقيق|غير صحيح)$/.test(y)) return true; if(/(?:^|\s)(?:ملاحظه|وزن|البيت|قافيه|مقام|مقترح|بحر|خطا|سعر\S*|ت?يحتاج|تحتاج|املائي|ملحن|للملحن|مذهب|المذهب|بدل|تشبه|انتبه|حقوق|للحقوق)(?=\s|$)/.test(y) || y.length > 200) return false;
      return REFUSE.test(y) || GUIDE.test(y) || DENIES.test(y) || /تضييع وقتك/.test(y) || /^(?:ما|لا) (?:اقدر|عندي|استطيع|يمكنني)|^(?:و?اعتذر|اسف|للاسف|عذرا|المعذره)/.test(y) || /حدث الصفحه|بطاقه الاغنيه/.test(y) || (/^(?:طلبك|كلماتك|تبيها|تبغاها|فهمت|واضح)(?=\s|$)/.test(y) && /واضح|صوت|لحن|عود|اغني|تلحين|جاهزه/.test(y)); });
  }
  function after(id){
    var p = id ? (state.projects || []).filter(function(x){ return x && x.id === id; })[0] : getCurrent(), ms = (p && p.messages) || [], a = ms[ms.length - 1], u = ms[ms.length - 2], k = u && typeof u.content === 'string' ? u.content.trim() : '';
    if(!k || !missed[k]) return false;
    var only = missed[k] === 2; delete missed[k];
    var M = window.__omranSong.mind, mk = M && a && a.role === 'assistant' && !a.cards && typeof a.content === 'string' ? M.marker(a.content) : null; // v-song-world: [[SONG: …]]
    if(mk){ a.content = mk.text; if(!token() && u.role === 'user'){ if(!a.content) a.content = '🎵'; touch(p); renderAll(); saveState(); if(typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); return false; } } // الزائر: بلا وعد ببطاقة لا تأتي
    if(!token() || u.role !== 'user' || (!mk && u.attachments && u.attachments.length) || (only && !mk) || a.role !== 'assistant' || a._sys || a.cards || a._loading || typeof a.content !== 'string') return false;
    var af = flat(a.content), no = REFUSE.test(af) || DENIES.test(af); if(!mk && !GUIDE.test(af) && !no) return false;
    var w = mk ? M.landed(mk, k, sense(k, true), p) : sense(k, true) || (reminds(k) ? waiting(ms, ms.length - 3) : null) || (no && !ORDERS.test(flat(k)) ? cardUp(ms, ms.length - 3) : null); if(!w) return false; // ينفي بطاقة مفتوحة فوق
    var his = w.lyrics; if(!(mk && mk.got.words === 'topic')) w.lyrics = theirs(M ? M.bare(a.content) : a.content, his); // «البطاقة تحت، اختر الصوت» كلامه لا كلمات
    /* «ما عندي أداة» فوق بطاقة تعمل تناقض: الردّ نفسه يصير البطاقة. ويبقى إن كان فيه ما ينفع */
    if(w.lyrics === his && (!a.content || hollow(a.content))){ var nu = cardOf(w); Object.keys(a).forEach(function(x){ if(x !== 'id' && x !== 'ts' && x !== 'time' && x !== 'at') delete a[x]; }); Object.assign(a, nu); }
    else ms.push(cardOf(w));
    p.updatedAt = Date.now(); touch(p); renderAll(); saveState();
    var nw = ms[ms.length - 1].cards.song; if(nw.state === 'writing') write(nw.id, nw.topic);
    return true;
  }
  window.omranSongAfter = after;
  /* الكلمات التي طلب غناءها فردّ عليها المساعد عند i («ابدا» بينهما لا يُحسب). طلب آخر بينهما («اكتب لي عن البحر») = '' */
  function askedBefore(ms, i){
    for(var k = i - 1; k >= 0 && k >= ms.length - 8; k--){
      var u = ms[k]; if(u && u.cards) return ''; // أغنية سابقة أُجيبت ببطاقتها
      if(!u || u.role !== 'user' || typeof u.content !== 'string' || (saysDo(u.content) && !/كمل/.test(u.content))) continue;
      return ((ask(u.content) || {}).lyrics) || (sense(u.content) || {}).lyrics || '';
    }
    return '';
  }
  /* في ردّه كلمات تُغنّى؟ «الأداة مو متاحة» أو وصف يستشهد ببيت: لا. قصيدة جديدة، أو قصيدته مكمَّلة أو مصحَّحة: نعم */
  function hisBefore(ms, i){ // «سولي اياها اغنيه وكملها»: أبياته بلا سطر الطلب
    var u = ms[i - 1], l = u && u.role === 'user' && typeof u.content === 'string' ? cleanWords(u.content).split('\n').filter(Boolean) : []; l.pop(); l = l.join('\n'); return poemy(l) === 2 ? l : '';
  }
  function worded(got, his){
    if(!his) return true;
    var g = got.split('\n').filter(Boolean), h = his.split('\n').filter(Boolean), same = g.filter(function(l){ return h.indexOf(l) >= 0; }).length;
    return same ? g.length >= h.length : poemy(got) === 2;
  }
  /* أقرب قصيدة في آخر المحادثة: من المساعد، أو ألصقها هو (لا طلبه «اكتب لي قصيدة…») — «العفو!» بينهما لا يحجبها */
  var from = null; // طلبه السابق الذي أُخذت منه الكلمات: وصفه («بالعود»، «بصوت بنت») يبقى
  function lastWords(cur){
    var ms = (cur && cur.messages) || [], plain = null, over = null; from = null;
    for(var i = ms.length - 1; i >= 0 && i >= ms.length - 8; i--){
      var m = ms[i];
      var heard = m && m.cards && m.cards.kind === 'song' && m.cards.song && m.cards.song.state === 'done' && m.cards.song.from && find(m.cards.song.from);
      if(heard && heard.lyrics){ over = over || heard; continue; } // كلماتها هي، إلّا إن كُتبت قصيدة أحدث منها
      if(over && m && m.cards && m.cards.kind === 'song'){ from = over; return over.lyrics; }
      if(m && m.cards && m.cards.kind === 'song' && m.cards.song && m.cards.song.lyrics){ from = m.cards.song; return from.lyrics; } // «سوها شيلة» بعد أغنية: كلماتها نفسها
      if(!m || m._sys || m._loading || m.cards || typeof m.content !== 'string') continue;
      if(m.role === 'assistant' && NOTES.test(m.content)) continue;
      var w = cleanWords(m.role === 'assistant' ? noHeads(m.content) : m.content);
      if(m.role === 'user'){ var q = ask(m.content); if(!q || !q.lyrics) q = sense(m.content) || q; if(q && q.lyrics){ from = q; return q.lyrics; } } // قصيدته مع طلبها: بلا سطر الطلب
      if(m.role === 'assistant' && (REFUSE.test(flat(m.content)) || GUIDE.test(flat(m.content))) && !worded(poemOf(w), askedBefore(ms, i))) continue;
      if(m.role === 'assistant'){
        var p = poemOf(w), his = /تكمل|اكمال|باقي ال|بيتين/.test(flat(m.content)) ? askedBefore(ms, i) || hisBefore(ms, i) : '', rows = p.split('\n');
        while(rows.length > 2 && (/[:：]\s*$/.test(rows[0]) || REFUSE.test(flat(rows[0])))) rows.shift(); // «تم التعديل:» ليس بيتًا
        p = rows.join('\n').trim(); if(p && his && !worded(p, his)) p = his + '\n' + p; // تكملة: أبياته ثمّ الجديد
        if(p.length >= 24) return p;
        if(plain === null) plain = w.length >= 24 && !/[؟?]\s*$/.test(w) ? w : '';
      }
      else if(m.role === 'user' && verse(w) && w.length >= 24 && !/^(?:اكتب|سو|الف|ابي|ابغي|اريد|عطني|ترجم|صحح|ممكن|write|make|create|translate)/.test(flat(w))) return poemOnly(w);
    }
    if(over){ from = over; return over.lyrics; }
    return plain || '';
  }
  /* المالك بعد البطاقة: «الي اريده فقط عود سوها» ← «ما عندي هنا أداة». رسالة كلّ كلمة فيها من قاموس الوصف وفيها طلب صريح، والكلام عن الأغنية:
     بطاقة بالكلمات نفسها والوصف الجديد. سؤال أو تعليق أو نفي أو موضوع آخر أو كلمات جديدة: للمساعد */
  var SAY = /^و?(?:(?:بال|لل|ال|ب|ل|ع)?(?:عود|ايقاع|طبل|موسيقي|صوت|اصوات|لهجه|اماراتي|سعودي|كويتي|قطري|بحريني|عماني|خليجي|رجال|رجالي|رجل|راجل|بنت|امراه|نسائي|حزين|هادي|هادئ|رومانسي|حماسي|اغنيه|شيله|راب|دريل|ديجي|ريمكس)(?:ه|يه)?|t?rap|drill|dj|remix|الي|اللي|ابي|ابيه|ابيها|اريد|اريده|اريدها|ابغي|ابغاه|ابغاها|ابا|اباه|اباها|فقط|بس|مع|علي|خلها|خليها|سوها|سويها|سوهالي|سو|سوي|سولي|لحنها|غنيها|تكون|يكون|يلا|ابدا|نفذ|لو|سمحت|تكفي|فضلك|وحده|لحاله)$/;
  var VERB = /(?:^|\s)(?:ابي|ابيه|ابيها|اريد|اريده|اريدها|ابغي|ابغاه|ابغاها|ابا|اباه|اباها|خلها|خليها|سوها|سويها|سوهالي|سو|سوي|سولي|لحنها|غنيها)(?=\s|$)|^بصوت /;
  var ABOUT = /(?:^|\s)(?:و|ب|ل)?(?:ال|لل)?(?:اغني|اغاني|لحن|تلحين|غناء|صوت|ايقاع)|(?:فقط|بس) (?:ال|ب)?عود|عود (?:فقط|بس)/;
  var OFFER = /صوره|غلاف|فيديو|ترجم|تهنئه|ملصق|تصميم|كلمات (?:جديد|ثاني|اخري|غير)|[اتن]كتب/;
  /* «سوها» جواب على «تبيها مع العود فقط»، لا على عرض آخر في الردّ نفسه («أضيف لها آلات ثانية؟») */
  function agreed(raw){
    var w = function(x){ return flat(x).replace(/[^\p{L}\s]+/gu, ' ').replace(/\s+/g, ' ').trim(); }, all = w(raw), end = String(raw || '').split(/[؟?.!\n]+/).map(w).filter(Boolean).pop() || '';
    return bandOf(all) === 2 && !OFFER.test(all) && !/ او /.test(all.replace(NOBEAT, ' ')) && (!/[؟?]/.test(raw) || bandOf(end) === 2);
  }
  function tweak(text){
    var words = function(x){ return flat(x).replace(/[^\p{L}\s]+/gu, ' ').replace(/\s+/g, ' ').trim(); };
    var f = beats(words(text)), go = GO.test(f), cur = getCurrent() || {}, ms = cur.messages || [], last = ms[ms.length - 1], c = null;
    if(!f || f.length > 120 || /[؟?]/.test(text) || !last || last.role !== 'assistant' || last._loading) return null;
    var a = words(last.content), rest = f.replace(NOBEAT, ' ').replace(/(?:^|\s)ب?نفس ال?كلمات(?:ي|ها)?(?: كامله)?(?=\s|$)/, ' ').trim();
    if(go ? last.cards || !agreed(last.content) : rest && !rest.split(/\s+/).every(function(x){ return SAY.test(x); })) return null; // «سوها» بعد «تبيها مع العود فقط»
    if(last.cards ? last.cards.kind !== 'song' : OFFER.test(a) || !ABOUT.test(a)) return null;
    for(var i = ms.length - 1; i >= 0 && i >= ms.length - 10 && !c; i--){
      var m = ms[i], card = m && m.cards && m.cards.kind === 'song', q = !card && m && m.role === 'user' && typeof m.content === 'string' ? ask(m.content) : null;
      if(card && m.cards.song && m.cards.song.state === 'done' && m.cards.song.from){ if(!(c = find(m.cards.song.from)) || !(c.lyrics || sung(c) === 'none')) return null; } // سمع الأغنية ويريد غيرها: كلماتها في بطاقتها هي
      else if(card){ if(!(c = m.cards.song) || !(c.lyrics || (!c.v && !c.own && sung(c) === 'none'))) return null; }
      else if(q && q.lyrics) c = q;
      else if(m && m.role === 'user' && !(q && q.ref) && !ABOUT.test(words(m.content)) && !GO.test(words(m.content))) return null; // تكلّم في غيرها بعد البطاقة
    }
    if(!c) return null;
    var now = go ? a : f, had = c.type === 'nasheed' ? 0 : c.solo ? 2 : +c.oud || 0, band = bandIn(now, had), only = bandOf(now) === 2 || (bandOf(now, had) === 2 && bandOf(now) !== 1), lyr = last.cards ? c.lyrics : lastWords(cur); if(!lyr || (from && from.state)) lyr = c.lyrics; from = null;
    var girl = /(?:^|\s)ب?(?:ال)?(?:بنت|امراه|نسائي)(?:ه|يه)?(?=\s|$)/.test(now), man = MAN.test(now), mood = /حزين|هادي|هادئ|رومانسي|حماسي/.test(f), type = beatOf(f) ? beatOf(f) : /شيله/.test(f) ? 'shela' : /خليجيه|اغنيه/.test(f.replace(/(?:صوت|اصوات|لهجه) (?:ال)?خليجيه?/g, ' ')) ? 'gulf' : '';
    var dm = /(?:^|\s)(?:ب|ال|بال)?(اماراتي|سعودي|كويتي|قطري|بحريني|عماني)(?:ه|ات)?(?=\s|$)/.exec(f), dial = dialOf(f) || (dm ? DIAL[dm[1]] : '');
    if(lyr !== c.lyrics && poemy(lyr) !== 2) return null; // كتب المساعد كلمات غيرها
    if(/^(?:الاغنيه|الشيله) (?:لحنها|غنيها)|^ال?لي (?:سوي|غني|لحن)/.test(f)) return null; // خبر عنها لا طلب
    if(last.cards && last.cards.song.state === 'done' && (type === 'gulf' || type === c.type) && !/خليجي/.test(f)) type = ''; // «ابي الأغنية» بعد سماعها: يريدها هي
    if(!last.cards && !go && !only) return null; // بعد كلام آخر: «عود فقط» وحدها واضحة
    if(girl && man || !(go || only || (VERB.test(f) && (band !== undefined || girl || man || mood || type || dial || /خليجي/.test(f))))) return null;
    if(band === undefined) band = had;
    if(band === 2 && !only && (beatOf(f) || (oudOf(now) && /rap|drill|dj/.test(type || c.type)))) band = 1; // الراب والدي جي بإيقاعهما ما لم يقل «عود فقط»
    return { lyrics: lyr, topic: '', ref: false, type: type || (c.type === 'nasheed' && (band || BAND.test(now.replace(NOBEAT, ' '))) ? 'gulf' : c.type), oud: band > 0, solo: band === 2, dial: dial || c.dial || '',
      voice: girl ? 'female' : man ? 'male' : sung(c) === 'none' && SINGS.test(f) ? 'male' : sung(c), mood: mood ? moodOf(f.replace(/هادئ/g, 'هادي')) : c.mood };
  }
  /* v-song-tune: «عزف عود بدون غناء»، «سوها بدون غناء» — كلّ كلمة في الرسالة من قاموس الطلب، فلا تُلتقط من كلام ولا من سؤال */
  var NOVOX = /(?:بدون|بلا|من غير|من دون)\s+(?:اي\s+)?(?:ال)?(?:غناء?|مغني|مطرب|صوت|كلام|كلمات)(?=$|[\s،,.:!؛])/;
  var TUNED = /^و?(?:لا|ا?بي|ابيها|ابا|اباها|ابغي|ابغاها|اريد|اريدها|نبي|تبي|بس|فقط|سو|سوي|سولي|سوها|سويها|خلها|خليها|عطني|اعطني|الحين|نفس(?:ها)?|لي|لها|من|في|علي|عليها?|مع|عشان|علشان|انا|بغنيها?|اغني|اغنيها|بصوتي|تكفي|ممكن|تقدر|لو|سمحت|فضلك|السلام|عليكم|هذا|هذي|هذه|لهذي|لحنها|لحنه|(?:ال|ل)?(?:قصيده|كلمات|شعر|ابيات)|(?:ال|ب|بال)?(?:عزف|لحن|موسيقي|مقطوعه|اغنيه|شيله|عود|راب|دريل|trap|ديجي)|هادي|هاديه|هادئ|هادئه|حزين|حزينه|حلو|حلوه|جميل|جميله|رومانسي|رومانسيه|حماسي|حماسيه|ناعم|ناعمه|فرح|طويل|طويله|قصير|قصيره|(?:ال)?(?:خليجي|اماراتي|سعودي|كويتي|قطري|بحريني|عماني)(?:ه)?)$/;
  function bare(x){ return flat(x).replace(/[^\p{L}\s]+/gu, ' ').replace(/\s+/g, ' ').trim(); }
  /** بطاقة الأغنية التي تتبعها آخر رسالة: من الفيديو إلى الأغنية إلى كلماتها. own = مقطعه هو */
  function rootOf(m){
    var c = m && m.cards && m.cards.kind === 'song' && m.cards.song, v = !!(c && c.v), own = !!(m && m._clip), lines = '';
    for(var i = 0; c && i < 4; i++){
      own = own || !!c.own; lines = lines || (c.lines || []).map(function(l){ return l.t; }).join('\n');
      var up = c.from && find(c.from); if(!up) break; c = up;
    }
    return { c: c || null, v: v, own: own, lyrics: (c && c.lyrics) || lines };
  }
  function muted(text){
    var f = beats(bare(text)), no = NOVOX.exec(f), rest = f.replace(NOVOX, ' ').trim(); if(!no || f.length > 120 || (/[؟?]/.test(text) && !/^(?:ممكن|تقدر)/.test(f))) return null;
    if(rest && !rest.split(/\s+/).every(function(x){ return TUNED.test(x); })) return null;
    var cur = getCurrent() || {}, ed = window.__chatEditRequest, ms = cur.messages || []; if(ed && ed.projectId === cur.id && ed.index >= 0) ms = ms.slice(0, ed.index);
    var r = rootOf(ms[ms.length - 1]), c = r.c, lyr = r.lyrics, word = /غنا|مغني|مطرب/.test(no[0]);
    if(r.own || (r.v && !word)) return null; // مقطعه هو: يعني عزل الصوت منه؛ و«بدون كلمات» على بطاقة الفيديو زرّها هي
    if(!c){
      if(!/عزف|لحن|موسيقي|مقطوعه|اغنيه|شيله|راب|دريل|trap|ديجي/.test(rest) && !(word && /عود/.test(rest))) return null; // «ابي عود بدون كلام»: ليست عن أغنية
      lyr = lastWords({ messages: ms }); if(from) c = from; else if(poemy(lyr) !== 2) lyr = ''; from = null;
    }
    var oud = /عود/.test(rest), had = c && c.type !== 'nasheed' ? (c.solo ? 2 : +c.oud || 0) : 0, type = /شيله/.test(rest) ? 'shela' : beatOf(rest) || (c && c.type && c.type !== 'nasheed' ? c.type : 'gulf');
    var dm = /(?:^|\s)(?:ال)?(اماراتي|سعودي|كويتي|قطري|بحريني|عماني)ه?(?=\s|$)/.exec(rest), mood = /حزين|هاد[يئ]|رومانسي|حماسي/.test(rest);
    return { lyrics: lyr || '', topic: '', ref: false, type: type, voice: 'none', mood: mood ? moodOf(rest.replace(/هادئ/g, 'هادي')) : (c && c.mood) || 'happy', oud: oud || had > 0, solo: type !== 'dj' && (oud || had === 2), dial: dm ? DIAL[dm[1]] : (c && c.dial) || '' };
  }
  /** «لحّن هذي الكلمات بدون غناء:» فوق القصيدة أو تحتها: الرسالة بلا العبارة، ليفهمها الكاشف نفسه. '' إن لم تكن في سطر الطلب */
  function unsung(text){
    var l = String(text).trim().split('\n'), RAW = /(?:بدون|بلا|من\s+غير|من\s+دون)\s+(?:[أا]ي\s+)?(?:ال)?(?:غنا[ءا]?|مغن[يى]|مطرب|صوت|كلام|كلمات)(?=$|[\s،,.:!؛])/; if(l.length < 2) return '';
    for(var k = 0; k < 2; k++){ var i = k ? l.length - 1 : 0, f = beats(bare(l[i])); if(NOVOX.test(f) && /لحن|عزف|موسيقي|اغنيه|شيله/.test(f) && RAW.test(l[i]) && f.replace(NOVOX, ' ').trim().split(/\s+/).every(function(x){ return TUNED.test(x); })){ // لا بيت آخره «بدون كلام»
      l[i] = l[i].replace(RAW, ' ').replace(/ +/g, ' ').trim(); return l.join('\n'); } }
    return '';
  }
  function cardOf(want){
    var song = { id: 'sg' + newJob(), state: want.topic && !want.lyrics ? 'writing' : 'form', lyrics: want.lyrics, topic: want.topic, type: want.type, voice: want.voice, mood: want.mood };
    if(want.oud && want.type !== 'nasheed') song.oud = want.solo ? 2 : 1;
    if(want.dial) song.dial = want.dial;
    ['style', 'tempo', 'bass', 'drop', 'with', 'wish'].forEach(function(k){ if(want[k]) song[k] = want[k]; }); // v-song-world (app-50)
    if(want.video) song.video = want.video;
    if(want.cover) song.cover = 1; if(want.pics) Object.assign(song, window.__omranSong.cover.take(want.pics));
    if(sizeOf(want.lyrics) > maxOf(want.type) || want.lyrics.length > 3 * maxOf(want.type)) song.err = 'songELong';
    return { role: 'assistant', _sys: 'song', content: tt('songIntro') + (want.again ? '\n«' + tt('songMake') + '» 🎵' : ''), cards: { kind: 'song', song: song } };
  }
  function send(text){
    var M = window.__omranSong.mind, get = function(x){ return ask(x) || (M ? M.ask(x) : null); };
    var V = window.__omranSong.video, said = text, tune = muted(text), nv = tune ? '' : unsung(text); if(nv) text = nv;
    var C = window.__omranSong.cover; if(C && C.send(said)) return true; // v-song-cover: «سوّ غلاف للأغنية»
    var pic = C ? C.split(text) : ''; if(pic && !get(pic) && !(V && V.split(pic) && get(V.split(pic).song))) pic = ''; if(pic) text = pic; // «… مع غلاف»
    var want = tune || ask(text), again = M && !tune && !(want && want.lyrics) ? M.restyle(text) : null; want = again || want || (window.__chatEditRequest ? null : tweak(text) || goOn(text) || reopen(text) || (M ? M.restyle(text, 1) : null)); // v-song-video
    if(!want && V){
      if(V.send(text)) return true;
      var sp = V.split(text); want = sp && get(sp.song);
      if(want) want.video = sp.desc || '1';
    }
    if(want && tale(text)) want = null; // «لحنها لي صديقي العام» تحت قصيدة
    if(want && !want.lyrics && !tune){ // «can you sing it:» وتحتها القصيدة
      var en = /^([^\n:：]*)[:：?؟]?([^]*)$/.exec(String(text).trim()), its = EN_IT.test(flat(en[1]).trim().replace(POLITE, '')) ? poemOnly(cleanWords(en[2])) : '';
      if(its.split('\n').filter(Boolean).length > 1 && verse(its)){ want.lyrics = its; want.ref = false; want.topic = ''; }
    }
    var sen = tune || again ? null : sense(text); if(!want) want = sen;
    else if(sen && (want.lyrics ? want.lyrics !== sen.lyrics : want.ref || rhymes(sen.lyrics) || !/[ء-ي]/.test(String(text).split('\n')[0]) || wordy(String(text).split('\n')[0]).split(' ').some(function(x){ return /كلمات|كلام|قصيد|شعر|ابيات|^(?:منها?|هذي|هذا)$/.test(x); }))){ want.lyrics = sen.lyrics; want.topic = ''; want.ref = false; } // «… العرب يلا غنيها»، وبيت أوّل بعد الطلب في سطره
    if(want && want.type === 'dj' && !want.ref && want.lyrics && want.lyrics.split('\n').length < 3 && /(?:^|\s)و?(?:ابي|ابغي|ابا|اريد|نبي|احتاج) ديجي$/.test(beats(wordy(text)))) want = null; // «ابي قاعة في دبي / وابي دي جي»: حفلة لا قصيدة
    if(want && want.lyrics && !want.ref && INSTR.test(flat(text)) && !rhymes(want.lyrics) && String(text).indexOf('\n') > 0) want = null; // «ابي موسيقى فقط / بدون كلام»: لا يُغنّى وصفها
    if(!want && M) want = M.ask(text);
    if(want && nv){ want.voice = 'none'; if(want.type === 'nasheed') want.type = 'gulf'; if(!want.lyrics) want.topic = ''; var up = cleanWords(said.trim().split('\n').slice(0, -1).join('\n')); if(want.lyrics && want.lyrics.indexOf(up + '\n') === 0 && poemy(up) === 2) want.lyrics = up; }
    if(want && pic) want.cover = 1;
    text = said;
    if(!want){ if(String(text).length <= 6000 && !/^(?:cc|image)/.test(String(window.__omMode || '')) && window.__agentModeOn !== true) missed[String(text).trim()] = 1; return false; }
    if(want.type === 'pop' && /[ء-ي]/.test(want.lyrics || '') && !/\bpop\b/i.test(text)) want.type = 'gulf'; // «make it a song» فوق قصيدة عربيّة
    var put = place(M ? M.brief(want, text) : want, text); if(!put && String(text).length <= 6000 && !/^(?:cc|image)/.test(String(window.__omMode || '')) && window.__agentModeOn !== true) missed[String(text).trim()] = 2; // مرفق مثلًا: البطاقة لا تأتي إلّا بعلامة المساعد
    return put;
  }
  /** يفتح البطاقة لطلب مفهوم. false = لا مكان لها هنا (مرفق آخر، أو وضع آخر) */
  function place(want, text){
    var C = window.__omranSong.cover;
    try{
      /* مرفق: ملفّ نصّ واحد و«لحّن هذي القصيدة» = الكلمات منه؛ وغير ذلك للمسار العاديّ الذي يقرأ المرفقات */
      var at = (typeof pendingAttachments !== 'undefined' && pendingAttachments) || [];
      if(at.length){
        var a0 = at[0], tx = at.length === 1 && a0 && !a0.isImage && !a0.isVideoWatch && !a0.isAudioClip && !a0.error && typeof a0.text === 'string' ? cleanWords(a0.text) : '';
        if(want.cover && !want.ref && C.attached()){ want.pics = at.slice(); want.file = want.pics; } // «سوّ راب عن … مع غلاف» وصورته: للغلاف
        else if(!want.ref || tx.length < 24 || tx.length > 6000 || tx.indexOf('⚠️') === 0) return false;
        else{ want.lyrics = tx; want.ref = false; want.file = at.slice(); }
      }
      var mode = String(window.__omMode || '');
      if(mode === 'cc' || mode.indexOf('image') === 0 || window.__agentModeOn === true) return false;
    }catch(e){ __swallow(e, 'song:mode'); }
    if(!token()){ if(typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); return true; } // نصّه يبقى في الخانة
    var cur = getCurrent();
    if(!cur){ cur = { id: 'p_' + Date.now(), title: '', messages: [], code: '', codeType: 'html' }; state.projects.push(cur); state.currentId = cur.id; }
    if(cur.messages.length === 0) cur.title = String(text).slice(0, 30);
    if(want.ref){
      want.lyrics = lastWords(cur); if(!want.lyrics && newSay(text)) return false;
      var rc = rootOf(cur.messages[cur.messages.length - 1]).c; if(!from && rc && sung(rc) === 'none') from = rc;
      if(from && sung(from) === 'none' && want.voice === 'male' && want.type !== 'nasheed' && !MAN.test(flat(text)) && !SINGS.test(flat(text)) && !/اغنيه/.test(flat(text))) want.voice = 'none'; // «سوها شيلة» بعد عزف: عزف
      if(from && from.state && bandOf(flat(text)) !== 2){ // بطاقة سابقة: يرثها طلب «عود فقط» وحده، وعودها يبقى ما لم يطلب غيره
        var was = from.type === 'nasheed' ? 0 : +from.oud || 0, keep = bandIn(flat(text), was); if(keep === undefined) keep = was;
        if(keep && !want.oud && want.type !== 'nasheed'){ want.oud = true; want.solo = keep === 2 && !beatOf(flat(text)); }
        from = null;
      }
      if(from){ // وصف طلبه السابق يبقى ما لم يقل غيره الآن
        var now = flat(text), had = from.type === 'nasheed' ? 0 : from.solo ? 2 : +from.oud || 0, band = bandIn(now, had), tune = band || /موسيقي/.test(now.replace(NOBEAT, ' ')) || BAND.test(now.replace(NOBEAT, ' ')); if(band === undefined) band = had; want.oud = band > 0; want.solo = band === 2; want.dial = want.dial || from.dial || '';
        if(want.voice === 'male' && !MAN.test(now) && !/رجال|رجل|رجولي|شاب|شباب|ذكر/.test(now)) want.voice = sung(from);
        if(want.mood === 'happy' && !/فرح|فرايح|سعيد|مرح|بهج|سريع|راقص|happy/.test(now)) want.mood = from.mood;
        if(want.type === 'gulf' && !/خليجي|اماراتي|اغنيه/.test(now) && !(tune && from.type === 'nasheed')) want.type = from.type;
      }
    }
    var um = { role: 'user', content: text }; if(want.file) um.attachments = want.file;
    var ed = window.__chatEditRequest;
    if(ed && ed.projectId === cur.id && ed.index >= 0 && ed.index < cur.messages.length) cur.messages.splice(ed.index, cur.messages.length - ed.index, um);
    else cur.messages.push(um);
    var card = cardOf(want), song = card.cards.song; cur.messages.push(card);
    cur.updatedAt = Date.now(); cur.lastMsgWasImageEdit = false;
    window.__chatEditRequest = null;
    try{ if(typeof setChatEditNotice === 'function') setChatEditNotice(false); }catch(e){ __swallow(e, 'song:edit'); }
    clearPrompt();
    if(pendingAttachments.length){ pendingAttachments = []; renderAttachStrip(); }
    document.body.classList.remove('omranWelcome');
    if(song.state === 'writing') write(song.id, want.topic);
    renderAll(); saveState();
    return true;
  }
  function clearPrompt(){
    var p = $('#prompt'); if(p) p.value = '';
    try{ if(window.__promptAutoGrow) window.__promptAutoGrow(); }catch(e){ __swallow(e, 'song:grow'); }
  }
  window.omranSongSend = send;

  /* ───── الخادم ───── */
  function errKey(code, status){
    return ({ song_quran: 'songEQuran', song_unsafe: 'songEUnsafe', song_copy: 'songECopy', song_blocked: 'songEBlocked', song_too_long: 'songELong', song_no_lyrics: 'songEShort', song_no_topic: 'songEShort',
      song_busy: 'songEBusy', song_full: 'songEFull', song_write_limit: 'songEWriteLimit', song_write_failed: 'songEWrite', points_insufficient: 'songEPoints', song_share_full: 'songEShareFull',
      song_share_big: 'songEShareBig', song_photo_bad: 'songEPhoto', daily_limit: 'songEShareLimit', daily_bytes: 'songEShareLimit', auth_required: 'songELogin' })[code] || (status === 401 ? 'songELogin' : 'songEFail');
  }
  function post(op, body, ms, raw){
    return fetch(API + op, { method: 'POST', headers: { 'Content-Type': raw ? 'application/octet-stream' : 'application/json' }, signal: AbortSignal.timeout(ms),
      body: raw ? new Blob([JSON.stringify(body) + '\n', raw]) : JSON.stringify(body) });
  }
  async function json(r){ try{ return (await r.json()) || {}; }catch(e){ return {}; } }
  async function write(id, idea){
    if(live[id]) return;
    live[id] = true; set(id, { state: 'writing', err: '' });
    var up = { state: 'form' };
    try{
      var c = find(id) || {}, r = await post('write', { token: token(), topic: idea, type: c.type, mood: c.mood, dial: c.dial || undefined, voice: sung(c) }, 95000), d = await json(r); // v-song-write: الكاتب يفكّر الآن (حتّى ٧٥ث في الخادم)
      if(r.ok && d.lyrics){ up.lyrics = d.lyrics; up.title = d.title || ''; up.to = d.to || ''; up.topic = idea; up.wrote = d.lyrics; if(d.brief) up.auto = Object.assign({}, d.brief, { type: c.type }); } else up.err = errKey(d.error, r.status);
    }catch(e){ __swallow(e, 'song:write'); up.err = 'songEWrite'; }
    delete live[id];
    set(id, up);
  }
  /** ردّ التوليد: سطر JSON ثمّ «\n» ثمّ mp3 */
  async function unframe(r){
    var a = new Uint8Array(await r.arrayBuffer()), nl = a.indexOf(10);
    if(nl < 2) throw new Error('song frame');
    var meta = JSON.parse(new TextDecoder().decode(a.subarray(0, nl)));
    var body = a.subarray(nl + 1);
    if(body.length < 2000) throw new Error('song short');
    return { meta: meta, blob: new Blob([body], { type: meta.mime || 'audio/mpeg' }) };
  }
  function sung(c){ return c.voice === 'none' ? (c.type === 'nasheed' ? 'male' : 'none') : c.voice || 'male'; } // النشيد أصوات بلا آلات: لا عزف له
  async function make(id){
    var c = find(id);
    if(!c || live[id] || c.state !== 'form') return;
    if(!token()){ if(typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); return; }
    for(var k in live) if(live[k] === 'make'){ set(id, { err: 'songEBusy' }); return; }
    var lyr = cleanWords(c.lyrics);
    if(sung(c) !== 'none' && lyr.replace(/\s/g, '').length < 8){ set(id, { err: 'songEShort' }); return; }
    if(sizeOf(lyr) > maxOf(c.type) || lyr.length > 3 * maxOf(c.type)){ set(id, { err: 'songELong' }); return; }
    var job = newJob(), home = projOf(id), M = window.__omranSong.mind;
    homes[job] = home && home.id;
    live[id] = 'make'; mark(job, true);
    set(id, { state: 'working', job: job, t0: Date.now(), err: '', why: '' });
    try{
      var r = await post('create', Object.assign(M ? M.fields(c) : {}, { token: token(), confirmed: true, job: job, lyrics: lyr, type: c.type, voice: sung(c), mood: c.mood, oud: c.oud || undefined, dial: c.dial || undefined, title: c.title || '', to: c.to || '' }), 295000);
      if(r.ok && r.headers.get('X-Song')){ var got = await unframe(r); await done(id, job, got.meta, got.blob); return; }
      var d = await json(r);
      if(r.ok || (r.status >= 500 && !d.error)) await follow(id, job); // المعرّف نفسه يعمل بعد، أو بوّابة قطعت الردّ
      else over(id, job, errKey(d.error, r.status), d.why || (isOwner() ? r.status + ' ' + (d.error || '') : ''));
    }catch(e){ __swallow(e, 'song:make'); await follow(id, job); }
    finally{ delete live[id]; refresh(id); wallet(); }
  }
  function over(id, job, err, why){ // v-song-code: why رمز العطل، يرسله الخادم للمالك وحده
    mark(job, false); set(id, { state: 'form', job: '', err: err || '', why: String(why || '').slice(0, 120), whyFor: err || '' });
  }
  /** انقطع الردّ: نسأل عن المعرّف حتّى يُحسم. لا توليد جديد هنا أبدًا. بلا شبكة تبقى البطاقة «يلحّن» ومعها «شوف النتيجة» — لا نحكم على ما لم نره. */
  async function follow(id, job){
    var c = find(id), until = Math.max(Date.now() + 20000, ((c && c.t0) || Date.now()) + 330000), miss = 0;
    while(Date.now() < until){
      var d = null;
      try{ var q = await post('status', { token: token(), job: job }, 20000); d = q.ok ? await json(q) : null; }catch(e){ __swallow(e, 'song:status'); }
      if(d && d.state === 'done' && d.id){
        try{
          var r = await fetch(API + 'audio&id=' + encodeURIComponent(d.id), { signal: AbortSignal.timeout(90000) });
          if(r.ok){ await done(id, job, d, await r.blob()); return; }
          if(r.status === 404) break;
        }catch(e){ __swallow(e, 'song:fetch'); }
      }
      else if(d && d.state === 'failed'){ over(id, job, errKey(d.error), d.why); return; }
      else if(d && d.state === 'sent') break;
      else if(d && d.state === 'unknown' && ++miss >= 3) break;
      d = null;
      await sleep(5000);
    }
    if(d) over(id, job, 'songELost'); else set(id, { err: 'songOffline' });
  }
  function recheck(id){
    var c = find(id); if(!c || live[id] || !c.job) return;
    live[id] = 'make'; set(id, { err: '', t0: Math.max(c.t0 || 0, Date.now() - 300000) });
    follow(id, c.job).catch(function(e){ __swallow(e, 'song:resume'); }).then(function(){ delete live[id]; refresh(id); wallet(); });
  }
  async function done(id, job, meta, blob){
    /* حُذفت البطاقة أثناء التلحين: الأغنية تنزل في محادثتها؛ وحُذفت المحادثة: لا تأكيد استلام فترجع نقاطه */
    var sid = 'sd' + job, p = projOf(id) || (homes[job] && state.projects.filter(function(x){ return x && x.id === homes[job]; })[0]) || null, kept = false;
    blobs[sid] = blob;
    try{ await idbSet('song-' + sid, blob); kept = true; }catch(e){ __swallow(e, 'song:keep'); }
    if((meta.ack || meta.id) && kept && p) post('ack', { token: token(), job: job }, 20000).catch(function(e){ __swallow(e, 'song:ack'); });
    mark(job, false);
    if(p && !find(sid)){
      var lines = (Array.isArray(meta.lines) ? meta.lines : []).map(function(l){ var o = typeof l.s === 'number' ? { t: String(l.t || ''), s: l.s } : { t: String((l && l.t) || '') }; if(l && l.u) o.u = 1; return o; }); // u (v-song-sung): سطر لم يغنِّه المحرّك
      p.messages.push({ role: 'assistant', content: '🎵 ' + (meta.title || tt('songReady')), cards: { kind: 'song', song: { id: sid, state: 'done', from: id, title: meta.title || '', to: meta.to || '', type: meta.type, voice: meta.voice, mood: meta.mood, lines: lines, sid: meta.id || '', bytes: blob.size, unsaved: kept ? 0 : 1 } } });
      p.updatedAt = Date.now(); p.lastMsgWasImageEdit = false; touch(p);
    }
    var fm = find(id) || {}, cv = fm.cover && (fm.shots ? { ph: fm.ph, shots: fm.shots } : 1), vd = (find(id) || {}).video; // «شيلة … مع فيديو»: بطاقة الفيديو تلي الأغنية الأولى، بلا خصم
    patch(id, { state: 'form', job: '', err: '', made: 1, video: '', cover: '', ph: '', shots: 0 });
    persist(); refresh(id);
    try{ if(typeof renderAll === 'function') renderAll(true); }catch(e){ __swallow(e, 'song:render'); }
    if(cv && p && window.__omranSong.cover) window.__omranSong.cover.open(sid, cv === 1 ? null : cv);
    if(vd && p && window.__omranSong.video) window.__omranSong.video.open(sid, vd === '1' ? '' : vd);
  }

  /* ───── الصوت ───── */
  /* v-song-play-phone: المالك «الزر التشغيل في الهاتف لا يعمل» — كان يسكت: أغنية سُوّيت على جهاز آخر تُنزَّل حتّى دقيقة بلا علامة،
     ورفض الجهاز ومكالمة مفتوحة وانقطاع الشبكة تُبتلع. الآن ⏳ أثناء التحميل، وكلّ توقّف له سطر على البطاقة. */
  var player = null, playing = '', url = '', raf = 0, want = '', wait = {}, miss = {}, fly = {}; // miss: ١ شبكة، أو سبب من app-48
  /* v-song-phone-keep: «اول شي اشتغل في الهاتف وبند» — نسخة لم يسعها الهاتف كانت تشتغل مرّة ثمّ تختفي بلا كلمة. loose: لم تُحفظ هنا (لهذا الجهاز، فلا تُكتب في المحادثة) */
  var loose = {}, stopped = '', pend = '', pendAt = 0, mine = 0, spot = 0, SPOT = 'aiapp_song_spot';
  function stash(id, b, quiet){
    return idbSet('song-' + id, b).then(function(){
      delete loose[id];
      try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function(e){ __swallow(e, 'song:persist'); }); }catch(e){ __swallow(e, 'song:persist'); }
      return true;
    }, function(e){ __swallow(e, 'song:rekeep'); if(!quiet){ loose[id] = 1; refresh(id); } return false; });
  }
  /** قراءة الجهاز لا تعلّق الزرّ: مخزن لا يردّ خلال ٤ ثوانٍ = تُطلب من الخادم */
  function here(id){ return Promise.race([idbGet('song-' + id), sleep(4000)]); }
  /** مكان الوقوف يبقى بعد إغلاق الهاتف للصفحة */
  function keepSpot(){ try{ spot = Date.now(); if(player && playing && player.currentTime > 3 && !player.ended) localStorage.setItem(SPOT, JSON.stringify({ id: playing, at: Math.floor(player.currentTime) })); }catch(e){ __swallow(e, 'song:spot'); } }
  function dropSpot(){ try{ localStorage.removeItem(SPOT); }catch(e){ __swallow(e, 'song:spot'); } }
  function spotOf(id){ try{ var o = JSON.parse(localStorage.getItem(SPOT) || 'null'); return o && o.id === id && o.at > 3 ? o.at : null; }catch(e){ __swallow(e, 'song:spot'); return null; } }
  /** أزرار شاشة القفل وشريط الإشعارات، واسم الأغنية فيهما */
  function lockScreen(){
    try{
      var ms = navigator.mediaSession, c = find(playing); if(!ms || !c) return;
      if(typeof MediaMetadata === 'function') ms.metadata = new MediaMetadata({ title: c.title || tt('songReady'), artist: 'om ai', artwork: [{ src: '/icons/icon-512-v2.png?icon=black-20261022', sizes: '512x512', type: 'image/png' }] });
      ms.setActionHandler('play', function(){ if(playing && player && player.paused) toggle(playing).catch(function(e){ __swallow(e, 'song:lock'); }); });
      ms.setActionHandler('pause', pause);
    }catch(e){ __swallow(e, 'song:session'); }
  }
  /** صوت آخر بدأ (فيديو الأغنية، قراءة ردّ، مكالمة) أو انتهت: شاشة القفل تتبعه هو لا الأغنية */
  function release(){
    try{ var ms = navigator.mediaSession; if(ms && ms.metadata){ ms.setActionHandler('play', null); ms.setActionHandler('pause', null); ms.metadata = null; } }catch(e){ __swallow(e, 'song:session'); }
  }
  async function pull(c, again){
    var S = window.__omranSong, k = !again && S && S.cloud ? await S.cloud.get(c) : null; // v-song-cloud: نسخته الدائمة أوّلًا
    if(k === false) miss[c.id] = 1; else if(typeof k === 'string'){ miss[c.id] = k; k = null; } // day · ask · big
    if(k){ stash(c.id, k); return k; }
    var from = c.gift || c.sid;
    if(!from) return null;
    try{
      var r = await fetch(API + 'audio&id=' + encodeURIComponent(from), { signal: AbortSignal.timeout(60000) });
      if(r.ok){ var b = await r.blob(); stash(c.id, b); return b; }
      if(r.status !== 404 && !miss[c.id]) miss[c.id] = 1;
    }catch(e){ __swallow(e, 'song:refetch'); miss[c.id] = miss[c.id] || 1; }
    return null;
  }
  /** طلب واحد لكلّ أغنية: ضغطات «تحميل» و▶ أثناء التنزيل تنتظره ولا تنزّل ثانية */
  function blobOf(c){
    if(blobs[c.id]) return Promise.resolve(blobs[c.id]);
    return fly[c.id] || (fly[c.id] = seek(c).finally(function(){ delete fly[c.id]; }));
  }
  async function seek(c){
    var b = null;
    delete miss[c.id];
    try{ b = await here(c.id); }catch(e){ __swallow(e, 'song:idb'); }
    if(!b) b = await pull(c);
    if(b) blobs[c.id] = b;
    return b || null;
  }
  /** تحت زرّ التشغيل لا آخر البطاقة: هناك يغطّيه صندوق الكتابة على الجوّال */
  function say(id, k){ var w = mounted[id], u = w && w.__ui; if(u) u.hint.textContent = k ? tt(k) : ''; }
  function lost(id){ return { day: 'songCloudDay', ask: 'songPassAsk', big: 'songPassBig' }[miss[id]] || (miss[id] ? 'songNoNet' : 'songGone'); }
  function busyVoice(){
    try{ return (typeof mahaCallActive !== 'undefined' && !!mahaCallActive) || (typeof mahaCallStarting !== 'undefined' && !!mahaCallStarting) || (typeof callAgentBusy === 'function' && !!callAgentBusy()); }
    catch(e){ return false; }
  }
  /** أغنية ضغط ▶ عليها ووصلت من جهازه الآخر: تبدأ وحدها إن كانت آخر ما ضغط، خلال دقيقتين، ولا صوت ولا تسجيل الآن */
  function expected(id){
    if(pend !== id || Date.now() - pendAt > 120000 || document.hidden || busyVoice() || window.omranSongPlaying()) return false;
    try{
      if((typeof isListening !== 'undefined' && isListening) || (typeof micStarting !== 'undefined' && micStarting)) return false;
      if((typeof currentCloudAudio !== 'undefined' && currentCloudAudio) || (typeof currentCloudToken !== 'undefined' && currentCloudToken)) return false;
      return !(window.speechSynthesis && window.speechSynthesis.speaking);
    }catch(e){ return false; }
  }
  function pause(){ try{ if(player && !player.paused){ mine = 1; player.pause(); } }catch(e){ __swallow(e, 'song:pause'); } }
  window.omranSongPlaying = function(){ return !!(player && !player.paused); }; // selfdiag: لا إعادة تحميل تحت أغنية تشتغل
  window.omranSongPause = function(){ pause(); release(); }; // stopAllSpeaking (app-02): صوت الردود ومها والمكالمات يوقف الأغنية
  /* بلا أزمنة من الخادم: تُوزَّع الأسطر على المدّة بطول نصّها بعد مقدّمة قصيرة */
  function starts(c, dur){
    var ls = c.lines || [];
    if(ls.length && ls.every(function(l){ return typeof l.s === 'number'; })) return ls.map(function(l){ return l.s; });
    if(!(dur > 0)) return [];
    var lead = Math.min(8, dur * 0.08), sum = 0, at = 0;
    ls.forEach(function(l){ sum += l.t.length + 6; });
    return ls.map(function(l){ var s = lead + (dur * 0.95 - lead) * at / (sum || 1); at += l.t.length + 6; return s; });
  }
  function clock(s){ s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function tick(){
    if(raf){ cancelAnimationFrame(raf); raf = 0; }
    var w = mounted[playing], u = w && w.__ui, c = find(playing);
    if(!player || !u || !c || wait[playing] === 2) return;
    var dur = isFinite(player.duration) ? player.duration : 0, now = player.currentTime;
    u.play.textContent = player.paused ? '▶' : '❚❚';
    u.play.setAttribute('aria-label', tt(player.paused ? 'songPlay' : 'songPause'));
    if(!u.drag) u.seek.value = dur ? String(Math.round(now / dur * 1000)) : '0';
    u.time.textContent = clock(now) + (dur ? ' / ' + clock(dur) : '');
    var st = starts(c, dur), on = -1;
    for(var i = 0; i < st.length; i++) if(now >= st[i] - 0.15 && !(c.lines[i] && c.lines[i].u)) on = i; // v-song-sung: ما لم يُغنَّ لا يُضاء
    if(on !== u.on){
      if(u.rows[u.on]) u.rows[u.on].classList.remove('on');
      u.on = on;
      var row = u.rows[on];
      if(row){ row.classList.add('on'); u.box.scrollTop = Math.max(0, row.offsetTop - u.box.clientHeight / 2 + row.offsetHeight / 2); }
    }
    if(!player.paused) raf = requestAnimationFrame(tick);
  }
  function src(id, b){
    if(url){ try{ URL.revokeObjectURL(url); }catch(e){ __swallow(e, 'song:revoke'); } }
    url = URL.createObjectURL(b); playing = id;
    if(!player){
      player = new Audio(); ['play', 'pause', 'ended', 'loadedmetadata', 'seeked', 'timeupdate'].forEach(function(ev){ player.addEventListener(ev, tick); });
      player.addEventListener('pause', function(){
        var own = mine; mine = 0; keepSpot();
        if(!own && !player.ended && playing && !wait[playing]){ stopped = playing; say(playing, 'songStopped'); } // أوقفها الهاتف (قفل الشاشة، تطبيق آخر) لا هو
      });
      player.addEventListener('play', function(){ if(stopped){ if(stopped === playing) say(playing, ''); stopped = ''; } });
      player.addEventListener('timeupdate', function(){ if(!player.paused && Date.now() - spot > 5000) keepSpot(); });
      player.addEventListener('ended', function(){ dropSpot(); release(); });
      player.addEventListener('seeked', function(){ if(!player.paused || wait[playing]) return; if(player.currentTime > 3) keepSpot(); else if(spotOf(playing) != null) dropSpot(); }); // حرّكها وهي واقفة
      player.addEventListener('error', function(){ if(!wait[playing]){ pause(); tick(); say(playing, 'songNoPlay'); } });
    }
    player.src = url; mine = 0; // المصدر الجديد يلغي حدث الإيقاف المنتظر، فلا يُحسب على الأغنية التالية
  }
  async function load(id){
    var c = find(id), b = c && await blobOf(c);
    if(want !== id) return false; // ضغط أغنية أخرى وهذه تُحمَّل
    if(!b){ say(id, lost(id)); return false; }
    if(playing === id && player) return true;
    pause();
    var old = playing;
    src(id, b);
    if(old && old !== id) refresh(old);
    return true;
  }
  /** null = بدأ الصوت، وإلّا الخطأ. جهاز لا يردّ لا يعلّق الزرّ. والرفض يترك paused=false في المتصفّح، فالمنادي يوقفه وإلّا ضاعت الضغطة التالية */
  function start(){
    return new Promise(function(ok){
      var t = setTimeout(function(){ ok({ name: 'TimeoutError' }); }, 10000), end = function(e){ clearTimeout(t); ok(e); };
      try{ Promise.resolve(player.play()).then(function(){ end(null); }, function(e){ end(e || { name: 'Error' }); }); }catch(e){ end(e); }
    });
  }
  /** رفض الجهاز النسخة المحفوظة: نسخة من الخادم، وإلّا البايتات نفسها من جديد */
  async function renew(id){
    var c = find(id), old = blobs[id], b = c && await pull(c, true); // نسخة حسابه رُفعت من هذا الملفّ نفسه: لا تُصلحه، وتنزيلها كلّ ضغطة هدر
    try{ if(!b && old && !(c.bytes && old.size !== c.bytes)) b = new Blob([await old.arrayBuffer()], { type: old.type }); }catch(e){ __swallow(e, 'song:renew'); }
    if(!b && c) b = await pull(c); // ملفّ الجهاز لم يعد يُقرأ
    if(!b || want !== id) return false;
    blobs[id] = b; src(id, b);
    return true;
  }
  async function toggle(id, at){
    if(playing === id && player && !player.paused && at == null){ if(want === id) want = ''; pause(); return; } // أغنية أخرى تُحمَّل تبقى مطلوبة
    if(busyVoice()){ say(id, 'songCallOn'); return; }
    if(wait[id] && want === id) return; // تُحمَّل
    want = pend = id; pendAt = Date.now(); wait[id] = 1; say(id, '');
    var slow = setTimeout(function(){ wait[id] = 2; var w = mounted[id]; if(w && w.__ui) w.__ui.play.textContent = '⏳'; say(id, 'songLoading'); }, 300), end = '';
    try{
      var first = playing !== id;
      if(!(await load(id))){ end = want === id ? lost(id) : ''; return; }
      if(busyVoice()){ end = 'songCallOn'; return; }
      try{ if(typeof stopAllSpeaking === 'function') stopAllSpeaking(); }catch(e){ __swallow(e, 'song:hush'); }
      if(at == null && first) at = spotOf(id);
      if(at != null) player.currentTime = at;
      var e = await start();
      if(e && at == null && player.currentTime > 0) at = player.currentTime; // النسخة البديلة تكمل من المكان نفسه
      if(e && want === id && e.name !== 'NotAllowedError' && e.name !== 'AbortError' && await renew(id)){
        if(busyVoice()){ end = 'songCallOn'; return; }
        if(at != null) player.currentTime = at;
        e = await start();
      }
      if(e){ if(want === id && playing === id) pause(); __swallow(e, 'song:play'); if(want === id && e.name !== 'AbortError') end = e.name === 'NotAllowedError' ? 'songTap' : 'songNoPlay'; }
    }finally{
      clearTimeout(slow); delete wait[id]; say(id, end);
      var w = mounted[id]; if(w && w.__ui && !(playing === id && player && !player.paused)) w.__ui.play.textContent = '▶';
      if(playing === id){ tick(); if(player && !player.paused) lockScreen(); }
    }
  }

  /* ───── البطاقة ───── */
  function css(){
    if(document.getElementById('omranSongCss')) return;
    var st = el('style'); st.id = 'omranSongCss';
    st.textContent = '.omSgWrap{margin:6px 0 10px;max-width:560px;white-space:normal;}'
      + '.msg .omSg{display:flex;flex-direction:column;gap:12px;padding:14px;border:1px solid var(--border,rgba(255,255,255,.14));border-radius:var(--r-3,14px);background:rgba(127,127,127,.10);color:var(--text,#eee) !important;}'
      + '.msg .omSgT{font-size:15px;font-weight:800;line-height:1.4;color:var(--text,#eee) !important;overflow-wrap:anywhere;}'
      + '.omSgHint:empty{display:none;}.omSgBand,.omSgVox,.omSgHow{display:flex;flex-direction:column;gap:12px;}'
      + '.msg .omSgS{font-size:12.5px;line-height:1.55;color:var(--muted,#9aa3b2) !important;}'
      + '.msg .omSgErr{font-size:13px;line-height:1.55;font-weight:700;color:#f87171 !important;}'
      + '.omSgArea{box-sizing:border-box;width:100%;min-height:150px;resize:vertical;padding:10px 12px;border-radius:12px;border:1px solid var(--border,rgba(255,255,255,.18));background:rgba(127,127,127,.10);color:var(--text,#eee);font:inherit;font-size:15px;line-height:1.8;}'
      + '.omSgIn{box-sizing:border-box;flex:1 1 180px;min-width:0;min-height:42px;padding:8px 12px;border-radius:12px;border:1px solid var(--border,rgba(255,255,255,.18));background:rgba(127,127,127,.10);color:var(--text,#eee);font:inherit;font-size:15px;}'
      + '.omSgRow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}'
      + '.msg .omSgChip,.msg .omSgBtn{-webkit-appearance:none;appearance:none;font:inherit;font-weight:700;cursor:pointer;border:1px solid var(--border,rgba(255,255,255,.18)) !important;background:rgba(127,127,127,.12) !important;color:var(--text,#eee) !important;}'
      + '.msg .omSgChip{min-height:36px;padding:6px 13px;border-radius:999px;font-size:13px;}'
      + '.msg .omSgChip[aria-pressed="true"]{background:rgba(16,185,129,.20) !important;border-color:#10b981 !important;}'
      + '.msg .omSgBtn{min-height:42px;padding:9px 18px;border-radius:999px;font-size:13.5px;}'
      + '.msg .omSgMain{background:#059669 !important;border-color:transparent !important;color:#fff !important;}'
      + '.msg .omSgBtn:disabled,.msg .omSgChip:disabled{opacity:.55;cursor:default;}'
      + '.msg .omSgPlay{flex:0 0 auto;width:52px;height:52px;min-height:0;padding:0;border-radius:50%;font-size:18px;line-height:1;}'
      + '.omSgSeek{flex:1 1 120px;min-width:0;accent-color:#10b981;height:28px;direction:ltr;}'
      + '.msg .omSgTime{font-size:12.5px;direction:ltr;font-variant-numeric:tabular-nums;color:var(--muted,#9aa3b2) !important;}'
      + '.omSgLines{position:relative;max-height:216px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;}'
      + '.msg .omSgLine{-webkit-appearance:none;appearance:none;border:0 !important;background:none !important;cursor:pointer;text-align:start;font:inherit;font-size:15.5px;line-height:1.7;padding:4px 8px;border-radius:8px;color:var(--muted,#9aa3b2) !important;}'
      + '.msg .omSgLine.on{color:var(--text,#fff) !important;font-weight:800;background:rgba(16,185,129,.16) !important;}'
      + '.omSgBar{height:6px;border-radius:99px;overflow:hidden;background:rgba(127,127,127,.22);} .omSgBar i{display:block;height:100%;width:35%;border-radius:99px;background:#10b981;animation:omSgGo 1.6s ease-in-out infinite;}'
      + '@keyframes omSgGo{0%{transform:translateX(-110%)}100%{transform:translateX(300%)}} @media (prefers-reduced-motion:reduce){.omSgBar i{animation:none;width:100%;opacity:.6}}'
      + '.omSgVideo{display:block;width:100%;max-height:70vh;margin:0 auto;border-radius:12px;background:#000;object-fit:contain;}'
      + '.omSgPic{width:52px;height:52px;border-radius:12px;object-fit:cover;}'
      + '.omSgSlide{flex-wrap:nowrap;overflow-x:auto;margin:-10px -14px;padding:10px 14px;scrollbar-width:none;overscroll-behavior-x:contain;} .omSgSlide::-webkit-scrollbar{display:none;} .omSgSlide .omSgChip{flex:0 0 auto;white-space:nowrap;}'
      + 'html.mobile-ui .omSgWrap{max-width:100%;} html.mobile-ui .omSgActs .omSgBtn{flex:1 1 auto;}'
      + 'html[data-mode="light"] .msg .omSg{background:#fff;border-color:rgba(0,0,0,.12);} html[data-mode="light"] .msg .omSgErr{color:#b91c1c !important;}';
    document.head.appendChild(st);
  }
  function chips(box, c, field, list, label, then){
    box.appendChild(el('div', 'omSgS', label));
    var row = el('div', 'omSgRow'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', label);
    list.forEach(function(x){
      var b = el('button', 'omSgChip', x[1]); b.type = 'button'; b.setAttribute('aria-pressed', String((c[field] || list[0][0]) === x[0]));
      b.addEventListener('click', function(ev){
        ev.stopPropagation(); var o = {}; o[field] = x[0]; patch(c.id, o); persist();
        for(var i = 0; i < row.children.length; i++) row.children[i].setAttribute('aria-pressed', String(row.children[i] === b));
        if(then) then(x[0]);
      });
      row.appendChild(b);
    });
    box.appendChild(row);
  }
  function formCard(box, c){
    box.appendChild(el('div', 'omSgT', '🎵 ' + tt('songTitle')));
    var ta = el('textarea', 'omSgArea'); ta.dir = 'auto'; ta.maxLength = MAX; ta.value = c.lyrics || ''; ta.placeholder = tt('songPh'); ta.setAttribute('aria-label', tt('songPh'));
    var keep = 0;
    ta.addEventListener('input', function(){ shown((find(c.id) || c).type); patch(c.id, { lyrics: ta.value, title: '' }); clearTimeout(keep); keep = setTimeout(persist, 600); });
    ta.addEventListener('keydown', function(ev){ ev.stopPropagation(); });
    box.appendChild(ta);
    var wr = el('div', 'omSgRow');
    /* الخانة فيها فكرة قصيرة أو الفكرة محفوظة من الطلب — كلمات طويلة كتبها بنفسه لا تُستبدل */
    var idea = function(){ var v = ta.value.trim(); return c.topic && (!v || v === String(c.wrote || '').trim()) ? c.topic : (v.indexOf('\n') === -1 && v.length <= 300 ? v : ''); };
    var w = btn('', '✍️ ' + tt(c.topic && c.lyrics ? 'songRewrite' : 'songWrite'), function(){ var i = idea(); if(i.length < 3){ set(c.id, { err: 'songEIdea' }); return; } write(c.id, i); });
    wr.appendChild(w); wr.appendChild(el('span', 'omSgS', tt('songWriteFree'))); box.appendChild(wr);
    chips(box, c, 'type', TYPES.map(function(x){ return [x[0], x[1] + ' ' + tt('songT' + cap(x[0]))]; }), tt('songType'), shown);
    var how = el('div', 'omSgHow'), M = window.__omranSong.mind; box.appendChild(how); // v-song-world: الستايل والقوّة للراب والدي جي
    /* العزف: «عود فقط» اختيار ظاهر — والنشيد بلا موسيقى أصلًا */
    var band = el('div', 'omSgBand'), dial = el('div', 'omSgBand'); box.appendChild(band);
    chips(band, c, 'oud', [[0, tt('songOFull')], [1, tt('songOLead')], [2, '🪕 ' + tt('songOSolo')]], tt('songOud'));
    var vox = el('div', 'omSgVox'); box.appendChild(vox); // v-song-tune: «بدون غناء» = عزف يغنّي عليه صاحب الكلمات بصوته
    chips(vox, c, 'voice', VOICES.concat('none').map(function(v){ return [v, (v === 'none' ? '🎼 ' : '') + tt('songV' + cap(v))]; }), tt('songVoice'), function(){ shown((find(c.id) || c).type); });
    /* لهجة المغنّي للكلمات العربيّة (أسماؤها من إعدادات «استمع») */
    box.appendChild(dial); chips(dial, c, 'dial', DIALS.map(function(v){ return [v, tt('voiceDialect' + v.toUpperCase())]; }), tt('voiceDialectLabel'));
    function shown(t){ if(M && how.__t !== t){ how.__t = t; M.rows(how, c.id, t); } var no = t === 'nasheed', vo = vox.children[1].children, sg = sung(Object.assign({}, find(c.id) || c, { type: t })); VOICES.concat('none').forEach(function(v, i){ vo[i].setAttribute('aria-pressed', String(v === sg)); }); vo[3].style.display = no ? 'none' : ''; band.style.display = no ? 'none' : ''; dial.style.display = no || sg === 'none' || latin() ? 'none' : ''; var o = band.children[1].children, v = +(find(c.id) || c).oud || 0; o[2].style.display = t === 'dj' ? 'none' : ''; for(var i = 0; i < 3; i++) o[i].setAttribute('aria-pressed', String(i === (t === 'dj' ? Math.min(v, 1) : v))); } // دي جي بلا إيقاع لا يكون: «عود فقط» يُعرض ويُنفَّذ «عود مع إيقاع»، ويرجع مع غيره
    function latin(){ var v = ta.value.trim() || c.topic || ''; return !!v && (v.match(/[\u0600-\u06ff]/g) || []).length < (v.match(/[^\s\d.,!?'"-]/g) || []).length * 0.6; }
    shown(c.type);
    chips(box, c, 'mood', MOODS.map(function(v){ return [v, tt('songM' + cap(v))]; }), tt('songMood'));
    if(c.video) box.appendChild(el('div', 'omSgS', '🎬 ' + tt('svidAfter')));
    if(c.cover) box.appendChild(el('div', 'omSgS', '🎨 ' + tt('songCoverAfter')));
    if(c.err) { var er = el('div', 'omSgErr', fill(tt(c.err), { n: maxOf(c.type) })); er.setAttribute('role', 'alert'); box.appendChild(er); if(c.why && c.whyFor === c.err){ var wy = el('div', 'omSgS', '🩺 ' + c.why); wy.dir = 'ltr'; box.appendChild(wy); } }
    var go = el('div', 'omSgRow omSgActs'), b = btn('omSgMain', priced(c.made ? 'songAgain' : 'songMake'), function(){ make(c.id); });
    go.appendChild(b); box.appendChild(go);
    if(!price() && typeof window.omranLoadCosts === 'function') window.omranLoadCosts().then(function(){ b.textContent = priced(c.made ? 'songAgain' : 'songMake'); }, function(e){ __swallow(e, 'song:cost'); });
  }
  function waitCard(box, title, sub){
    box.appendChild(el('div', 'omSgT', title)).setAttribute('role', 'status');
    var bar = el('div', 'omSgBar'); bar.appendChild(el('i')); box.appendChild(bar);
    if(sub) box.appendChild(el('div', 'omSgS', sub));
  }
  function fileName(c){ return (String(c.title || 'om ai').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 60) || 'om ai') + '.' + (c.ext || 'mp3'); }
  function doneCard(box, c, w){
    var ui = w.__ui = { rows: [], on: -1, drag: false };
    box.appendChild(el('div', 'omSgT', '🎵 ' + (c.title || tt('songReady')))).dir = 'auto';
    if(c.to) box.appendChild(el('div', 'omSgS', '🎁 ' + c.to));
    var row = el('div', 'omSgRow');
    ui.play = btn('omSgMain omSgPlay', wait[c.id] === 2 ? '⏳' : '▶', function(){ toggle(c.id); }); ui.play.setAttribute('aria-label', tt('songPlay'));
    ui.seek = el('input', 'omSgSeek'); ui.seek.type = 'range'; ui.seek.min = '0'; ui.seek.max = '1000'; ui.seek.value = '0'; ui.seek.setAttribute('aria-label', tt('songSeek'));
    ui.seek.addEventListener('input', function(){ ui.drag = true; });
    ui.seek.addEventListener('change', function(){ ui.drag = false; if(playing === c.id && player && isFinite(player.duration)) player.currentTime = player.duration * Number(ui.seek.value) / 1000; });
    ui.time = el('span', 'omSgTime', '0:00');
    row.appendChild(ui.play); row.appendChild(ui.seek); row.appendChild(ui.time); box.appendChild(row);
    ui.hint = el('div', 'omSgS omSgHint', wait[c.id] === 2 ? tt('songLoading') : stopped === c.id ? tt('songStopped') : ''); ui.hint.setAttribute('role', 'status'); box.appendChild(ui.hint);
    if((c.unsaved && !c.own) || loose[c.id]) box.appendChild(el('div', 'omSgS', tt('songUnsaved')));
    if(window.__omranSong.cloud) window.__omranSong.cloud.line(box, c, w); // v-song-cloud
    ui.box = el('div', 'omSgLines');
    (c.lines || []).forEach(function(l, i){
      var b = el('button', 'omSgLine', l.t); b.type = 'button'; b.dir = 'auto';
      b.addEventListener('click', function(ev){ ev.stopPropagation(); var dur = playing === c.id && player && isFinite(player.duration) ? player.duration : 0, st = starts(c, dur); toggle(c.id, st[i] != null ? st[i] : 0).catch(function(e){ __swallow(e, 'song:line'); }); });
      ui.rows.push(b); ui.box.appendChild(b);
    });
    box.appendChild(ui.box);
    ui.note = el('div', 'omSgS', ''); ui.note.setAttribute('role', 'status');
    var withBlob = function(fn){ return function(){ if(!blobs[c.id]) ui.note.textContent = tt('songLoading'); blobOf(c).then(function(b){ ui.note.textContent = ''; if(b) fn(b); else ui.note.textContent = tt(lost(c.id)); }).catch(function(e){ __swallow(e, 'song:blob'); }); }; };
    var acts = el('div', 'omSgRow omSgActs');
    if(!c.own && c.voice !== 'none') acts.appendChild(btn('omSgMain', '🎁 ' + tt('songGift'), function(){ patch(c.id, { giftOpen: !(find(c.id) || {}).giftOpen }); refresh(c.id); }));
    if(window.__omranSong.video) acts.appendChild(btn('omSgMain', '🎬 ' + tt('svidBtn'), function(){ window.__omranSong.video.open(c.id); })); // v-song-video
    if(window.__omranSong.cover) acts.appendChild(btn('omSgMain', '🎨 ' + tt('songCover'), function(){ window.__omranSong.cover.open(c.id); })); // v-song-cover
    acts.appendChild(btn('', '⬇️ ' + tt('officeDownload'), withBlob(function(b){ msgSaveExport(b, fileName(c)); })));
    acts.appendChild(btn('', tt('shareNextBtn'), withBlob(function(b){ window.omranShareMedia({ src: b, name: fileName(c), kind: 'file', download: function(){ msgSaveExport(b, fileName(c)); } }); })));
    var from = find(c.from);
    if(from){
      var ag = btn('', '🔁 ' + priced('songAgain'), function(){
        var f = find(c.from); if(!f || f.state !== 'form') return;
        make(c.from); var m = mounted[c.from]; if(m && m.isConnected) m.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
      if(!price() && typeof window.omranLoadCosts === 'function') window.omranLoadCosts().then(function(){ ag.textContent = '🔁 ' + priced('songAgain'); }, function(e){ __swallow(e, 'song:cost'); });
      acts.appendChild(ag);
    }
    box.appendChild(acts);
    if(c.own && window.__omranSong.clip) window.__omranSong.clip.extra(box, c, acts, w); // v-music-upload: مقطعه هو
    if(c.giftOpen || c.giftUrl) gift(box, c, ui);
    box.appendChild(ui.note);
    if(playing === c.id) setTimeout(tick, 0);
  }

  /* ───── رابط الإهداء ───── */
  var pics = {};
  /** صورة الإهداء: تصغير فقط (لا تكبير) إلى ١٢٠٠ وJPEG تحت سقف الخادم — نسبة الأبعاد كما هي */
  function shrink(file){
    return new Promise(function(res, rej){
      var u = URL.createObjectURL(file), im = new Image();
      im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error('photo')); };
      im.onload = function(){
        try{
          var side = 1200, out = null;
          for(var i = 0; i < 4 && !out; i++, side = Math.round(side * 0.8)){
            var k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
            var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
            var d = cv.toDataURL('image/jpeg', 0.88);
            if(d.length < 400000) out = { data: d.slice(d.indexOf(',') + 1), src: d, w: cv.width, h: cv.height };
          }
          URL.revokeObjectURL(u);
          if(out) res(out); else rej(new Error('photo big'));
        }catch(e){ rej(e); }
      };
      im.src = u;
    });
  }
  function giftText(c){ return fill(tt(c.to ? 'songGiftMsgTo' : 'songGiftMsg'), { n: c.to || '', t: c.title || '' }); }
  function gift(box, c, ui){
    var g = el('div', 'omSgRow');
    if(c.giftUrl){
      box.appendChild(el('div', 'omSgS', tt('songGiftNote')));
      g.appendChild(btn('omSgMain', tt('songGiftSend'), function(){ window.omranShareSheet({ text: giftText(c), url: c.giftUrl }); }));
      g.appendChild(btn('', tt('songGiftOpen'), function(){ window.open(c.giftUrl, '_blank', 'noopener'); }));
      g.appendChild(btn('', tt('songGiftOff'), function(b){
        b.disabled = true;
        post('unpublish', { token: token(), id: c.gift }, 20000).then(function(r){ if(!r.ok) throw new Error('unpublish ' + r.status); set(c.id, { gift: '', giftUrl: '', giftOpen: false }); })
          .catch(function(e){ __swallow(e, 'song:off'); b.disabled = false; ui.note.textContent = tt('songEShare'); });
      }));
      box.appendChild(g); return;
    }
    var to = el('input', 'omSgIn'); to.type = 'text'; to.maxLength = 40; to.dir = 'auto'; to.value = c.to || ''; to.placeholder = tt('songGiftTo'); to.setAttribute('aria-label', tt('songGiftTo'));
    to.addEventListener('input', function(){ patch(c.id, { to: to.value }); });
    to.addEventListener('keydown', function(ev){ ev.stopPropagation(); });
    g.appendChild(to);
    var f = el('input'); f.type = 'file'; f.accept = 'image/*'; f.style.display = 'none';
    var pic = el('img', 'omSgPic'); pic.alt = ''; pic.style.display = 'none';
    var show = function(){ if(pics[c.id]){ pic.src = pics[c.id].src; pic.style.display = ''; } };
    f.addEventListener('change', function(){
      if(!f.files || !f.files[0]) return;
      shrink(f.files[0]).then(function(p){ pics[c.id] = p; ui.note.textContent = ''; show(); }, function(e){ __swallow(e, 'song:photo'); ui.note.textContent = tt('songEPhoto'); });
    });
    g.appendChild(btn('', '🖼️ ' + tt('songGiftPhoto'), function(){ f.click(); })); g.appendChild(pic); g.appendChild(f); show();
    box.appendChild(g);
    var row = el('div', 'omSgRow omSgActs');
    row.appendChild(btn('omSgMain', tt('songGiftMake'), function(b){
      b.disabled = true; ui.note.textContent = tt('songGiftWait');
      publish(c.id).then(function(err){ if(err){ var w = mounted[c.id]; if(w && w.__ui) w.__ui.note.textContent = tt(err); b.disabled = false; } });
    }));
    box.appendChild(row);
    box.appendChild(el('div', 'omSgS', tt('songGiftNote')));
  }
  async function publish(id){
    if(live[id]) return '';
    live[id] = true;
    try{
      var c = find(id), b = await blobOf(c), p = pics[id];
      if(!b) return lost(id);
      var r = await post('publish', { token: token(), title: c.title, to: String(c.to || '').trim(), type: c.type, lines: c.lines, photo: p ? p.data : '', pw: p ? p.w : 0, ph: p ? p.h : 0 }, 120000, b), d = await json(r);
      if(r.status === 413) return 'songEShareBig';
      if(!r.ok || !d.url) return r.status >= 500 && !d.error ? 'songEShare' : (d.error ? errKey(d.error, r.status).replace('songEFail', 'songEShare') : 'songEShare');
      delete pics[id];
      set(id, { gift: d.id, giftUrl: d.url });
      return '';
    }catch(e){ __swallow(e, 'song:publish'); return 'songEShare'; }
    finally{ delete live[id]; }
  }

  function fillCard(w, c){
    var a = document.activeElement, typing = a && w.contains(a) && /^(TEXTAREA|INPUT)$/.test(a.tagName) && a.type !== 'range';
    if(typing && w.__state === c.state && !c.err && /^(?:form|vform|cform|cdone)$/.test(c.state)) return; // لا تُسحب الخانة من تحت أصابعه
    w.textContent = ''; w.__ui = null; w.__state = c.state;
    var box = el('div', 'omSg'); w.appendChild(box);
    if(c.v){ var kin = window.__omranSong[c.pic ? 'cover' : 'video']; if(kin) kin.fill(box, c, w); }
    else if(c.state === 'done') doneCard(box, c, w);
    else if(c.state === 'writing') waitCard(box, '✍️ ' + tt('songWriting'), c.video ? '🎬 ' + tt('svidAfter') : '');
    else if(c.state === 'working' && c.err){
      box.appendChild(el('div', 'omSgT', '🎵 ' + tt('songTitle'))); box.appendChild(el('div', 'omSgErr', tt(c.err)));
      var again = el('div', 'omSgRow'); again.appendChild(btn('omSgMain', tt('songCheck'), function(){ recheck(c.id); })); box.appendChild(again);
    }
    else if(c.state === 'working') waitCard(box, '🎶 ' + tt('songWorking'), tt('songWorkingSub') + (c.video ? ' 🎬 ' + tt('svidAfter') : ''));
    else formCard(box, c);
  }
  window.omranSongCard = function(song){
    css();
    var c = song || {}, w = mounted[c.id];
    if(w && w.__song === c && w.__state === c.state && w.__lang === tt('songTitle')) return w; // العقدة نفسها: الصوت والكتابة لا ينقطعان
    w = mounted[c.id] = el('div', 'omSgWrap'); w.setAttribute('data-keep-emoji', '1'); w.__song = c; w.__lang = tt('songTitle');
    /* حالة علقت من جلسة سابقة: كتابة الكلمات تُعاد بضغطة، والتلحين يُسأل عنه بمعرّفه على الجهاز الذي طلبه */
    if(c.v){ var kin = window.__omranSong[c.pic ? 'cover' : 'video']; if(kin) kin.resume(c); }
    else if(!live[c.id]){
      if(c.state === 'writing') patch(c.id, { state: 'form' });
      else if(c.state === 'working'){
        if(c.job && marked(c.job))setTimeout(function(){ recheck(c.id); }, 0);
        else if(!(Date.now() - (c.t0 || 0) < 330000)) patch(c.id, { state: 'form', job: '' });
      }
    }
    fillCard(w, c);
    return w;
  };

  /* ───── «سوّ مثلها» من صفحة الإهداء: ‎/?song=1‎ يملأ خانة الكتابة، والإرسال بيده ───── */
  try{
    var u = new URL(location.href);
    if(u.searchParams.get('song')){
      u.searchParams.delete('song');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      var seed = function(){
        try{
          var p = $('#prompt'); if(!p || p.value) return;
          p.value = tt('songSeed') + ' ';
          p.dispatchEvent(new Event('input', { bubbles: true }));
          var a = document.activeElement; if(!a || a === document.body) p.focus(); /* v-late-retry: قد يصل الجزء متأخّرًا وهو يكتب في خانة أخرى */
        }catch(e){ __swallow(e, 'song:seed'); }
      };
      var ready = (typeof loadLangFile === 'function' && typeof lang === 'string') ? loadLangFile(lang) : null;
      if(ready && typeof ready.then === 'function') ready.then(seed, seed); else setTimeout(seed, 0);
    }
  }catch(e){ __swallow(e, 'song:open'); }
  window.__omranSong = { starts: starts, flat: flat, cleanWords: cleanWords, errKey: errKey, /* للاختبار، وkit لبطاقة الفيديو (app-46) */
    kit: { el: el, btn: btn, tt: tt, fill: fill, chips: chips, find: find, patch: patch, set: set, eachMsg: eachMsg, projOf: projOf, touch: touch, persist: persist, refresh: refresh, blobOf: blobOf, lost: lost, say: say, stash: stash, here: here, toggle: toggle, expected: expected, blobs: blobs, mounted: mounted,
      beats: beats, made: made, place: place, sung: sung, lastWords: lastWords, missed: function(k){ return !!missed[k]; }, forgive: function(k){ delete missed[k]; }, miss: function(k){ missed[k] = 1; },
      token: token, isOwner: isOwner, wallet: wallet, newJob: newJob, sleep: sleep, mark: mark, marked: marked, json: json, clearPrompt: clearPrompt, rawFrom: rawFrom, rawTo: rawTo, POLITE: POLITE, isDesc: isDesc } };
})();
