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
  var TYPES = [['gulf', '🪕'], ['shela', '🐪'], ['nasheed', '🌙'], ['kids', '🧸'], ['pop', '🎹'], ['ad', '📣']];
  var VOICES = ['male', 'female', 'group'], DIALS = ['ae', 'sa', 'kw', 'qa', 'bh', 'om'];
  var MOODS = ['happy', 'calm', 'love', 'sad', 'strong'];
  var MAX = 1000; // = MAX_LYRICS في الخادم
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
  var NOUN = '(?:اغنيه|اغنيتي|انشوده|انشودتي|نشيد|شيله|شيلات|لحن|موسيقي|جنجل)';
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
  var TO_SONG = LI + IT + '\\s+(?:الي\\s+|علي شكل\\s+|ل|ك)?' + NOUN + '(?=$|[\\s:،,.!؟?])';
  var A_TURN = new RegExp('^(?:(?:' + WANT + '\\s+)?(?:سوها|سوه|سويها|سويه|تسويها|تسويه|خلها|خله|خليها|خليه|تخليها|حولها|حوله|حوليها|تحولها|اعملها|اعمله|تعملها|اجعلها|اجعله|طلعها|اسمعها|(?:سولي|سويلي|سوولي|سوي لي|سو لي|سوي|خليلي)(?=\\s+(?:اياها|اياه|ياها|ياه)\\s))|ابيها|ابغاها|اباها|اريدها'
    + '|(?:سو|سوي|خل|خلي|حول|حولي|اعمل|اجعل|' + WANT + ')\\s+(?:' + THIS + '\\s*)?' + WORDS + ')' + TO_SONG);
  var EN_IT = /^(?:(?:make|turn) (?:it|this|that)(?: into)? an? (?:song|nasheed|lullaby)|sing (?:it|this))[\s.!]*$/;
  var HIS = /(?:هذي|هذا|هذه|ها)\s*(?:ا?ل)?(?:كلمات|كلام|قصيده|شعر|ابيات|نص)|من كلماتي|(?:من|ب)\s*(?:ال)?(?:كلمات|قصيده|ابيات)(?= (?:اللي|الذي|التي|السابق)|$)/; // «من هالكلمات»، «بالقصيدة اللي فوق»
  /* ما بعد الطلب في سطره: وصف للأغنية أو مجاملة، لا بيت منها. «عن…» و«لـ…» وصف إن قصُر، وإلّا فقد يكون بيتًا — والبيت الزائد يُرى في البطاقة ويُحذف، والضائع لا يُلاحَظ */
  var CUE = /^(?:حق|باسم|بمناسبه|بصوت|باسلوب|بطريقه|بشكل|بلهجه|باللهجه|بلحن|لحن|بايقاع|بال(?:خليجي|اماراتي|عربي|فصحي)|مع (?:موسيقي|عود|ايقاع)|في اغنيه|كاغنيه|كانشوده|كنشيد|كشيله|اغنيه|انشوده|نشيد|شيله|خليجي\S*|حزين\S*|هادي\S*|حماسي\S*|رومانسي\S*|وطني\S*|لنا|لي (?:بصوت|باسلوب|بلحن|شيله|نشيد|اغنيه|لو|تكفي)|لي|(?:ال)?(?:سابق|موجود|مرفق)\S*|(?:اللي|الذي|التي) (?:كتب|فوق|قبل|ارسل|رسل|عطي|سو|الف|طرش)\S*|لو سمحت\S*|من فضلك|تكفي|و?شكرا|الله يعافيك|الله يعطيك|الحين|الان|مره ثانيه|علي (?:طريقه|شكل|لحن|ايقاع|اسلوب)|و?(?:ابيها|اباها|ابغاها|اريدها|خلها|خليها)|و(?:غنها|غنيها|سوها))(?=$|[\s،,.!؟?])/;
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
  var FOR = /^(?:[:،,.!]|ل\S|عن\s|حق\s|باسم|بمناسبه|بصوت|بهال|بال?كلمات|من (?:ال)?كلمات|من ه|كلماتها|هذي كلمات|هديه|اهديها|فيها|تكون|راب|مدح|بلهجه|باللهجه|جديد|عيد|ميلاد|تخرج|زواج|عرس|رمضان|هادي|حزين|حلو|جميل|فرح|خليجي|وطني|امارات|سعودي|ديني|اطفال|رومانس|حب|حماس|قصير|خاص)/;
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
    /^sing (?:me |us )?(?:these|this|my) (?:words|poem|text)\b/, /^(?:put|set) (?:these|this|my) (?:words|poem|text) to music\b/,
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
  function typeOf(s){
    if(/شيل[هة]/.test(s) || /شيلات/.test(s)) return 'shela';
    if(/نشيد وطن/.test(s)) return 'gulf';
    if(/نشيد|انشوده|انشودتي|انشد|nasheed|nasyid|ilahi|нашид|نعت/.test(s)) return 'nasheed';
    if(/اطفال|للاطفال|طفل|هدهده|kids|child|children|lullaby|berceuse|\bnana\b|ninni|लोरी|колыбельн/.test(s)) return 'kids';
    if(/اعلان|دعايه|جنجل|لمحل|محلي|متجر|jingle|advert|commercial/.test(s)) return 'ad';
    return /[\u0600-\u06ff]/.test(s) && !/[ٹپچڈڑکگںھہیے]/.test(s) ? 'gulf' : 'pop';
  }
  function voiceOf(s){ return /بصوت (?:بنت|امراه|حرمه|مطربه|انثي|نسائي|بنات)|صوت نسائي|female|woman/.test(s) ? 'female' : (/كورال|جماعي|مجموعه|choir|group/.test(s) ? 'group' : 'male'); }
  function moodOf(s){
    if(/حزين|حزن|فراق|رثاء|\bsad\b/.test(s)) return 'sad';
    if(/حماس|حماسيه|قوي|وطن|energetic|powerful/.test(s)) return 'strong';
    if(/هادي|هاديه|هدوء|نوم|calm|gentle|lullaby/.test(s)) return 'calm';
    if(/(?:^|\s)(?:و|ل|ب)?(?:ال)?ا?حب|غزل|رومانس|زوجتي|زوجي|حبيب|love|romantic/.test(s)) return 'love';
    return 'happy';
  }
  /* «بالعود»: العود يقود الأغنية — علم ثابت لا نصّ حرّ. «عن العود» موضوع لا آلة */
  function oudOf(s){ return /(?:^|\s)و?(?:بال|عال|ب|ع)عود(?=$|[\s،,.!])|(?:مع|علي|عزف|موسيقي|صوت) (?:ال)?عود(?=$|[\s،,.!])|\b(?:with|on) (?:an? |the )?oud\b/.test(s); }
  /* «فقط عود»، «عود بدون إيقاع»: العود وحده، بلا آلة أخرى */
  function soloOf(s){
    return /(?:^|\s)(?:فقط|بس|مجرد)\s+(?:مع\s+|علي\s+)?(?:بال|ال|ب)?عود(?=$|[\s،,.!؛])|(?:^|\s)و?(?:بال|عال|ال|ب|ع)?عود\s*[،,؛;]?\s+(?:(?:فقط|لحاله|لوحده|وحده|لا غير|(?:بدون|بلا|من غير)\s+(?:اي\s+)?(?:ال)?(?:ايقاع|اله|الات|طبل|طبول|موسيقي)(?!\s+(?:الكترون|حديث|غربي|صاخب|صناعي)))(?=$|[\s،,.!؛*])|بس(?=\s*(?:$|[،,.!؛*]|(?:سوها|سويها|ابيها|اريدها|يلا|لو|بدون|بلا|من غير)(?:\s|$))))|\b(?:only|just) (?:an? |the )?oud\b|\boud (?:only|alone)\b|\bsolo oud\b/.test(s);
  }
  var MAN = /(?:^|\s)ب?(?:ال)?(?:رجال|رجالي|رجل|رجولي|راجل|ولد|شاب|شباب|ذكر|ذكوري|مذكر|مطرب|مغني|فنان|خشن)(?=$|[\s،,.!])|\bmale\b|\bman\b/;
  var NOBEAT = /(?:^|\s)و?(?:بدون|بلا|من غير) (?:اي )?(?:ال)?(?:ايقاع|ايقاعات|اله|الات|طبل|طبول|موسيقي)(?: (?:ثاني|ثانيه|اخري|معه))?(?! (?:الكترون|حديث|غربي|صاخب|صناعي))(?: (?:او|ولا|و) ?(?:اي )?(?:ال)?(?:اله|الات|ايقاع|طبل|طبول|موسيقي)(?: (?:ثاني|ثانيه|اخري))?)*(?=$|[\s،,.!؛*])/g;
  var BAND = /(?:^|\s)و?(?:بال|عال|ال|ب|ع)?(?:ايقاع|ايقاعات|طبل|طبول|دف|دفوف|بيانو|كمان|كمنجه|ناي|قانون|جيتار|غيتار|قيتار|اورج|ربابه)(?=$|[\s،,.!؛*])|مع (?:ال)?موسيقي|موسيقي (?:كامله|اكثر)|(?:كل|جميع) الالات|\b(?:piano|drums?|violin|guitar|percussion|flute|full band|all instruments)\b/;
  /* العزف الذي قاله: ٢ عود وحده · ١ عود مع غيره · ٠ بلا عود · undefined لم يقل. had: ما كان عليه */
  function bandOf(s, had){
    var r = s.replace(NOBEAT, ' '), oud = /(?:^|\s)و?(?:بال|عال|ال|ب|ع)?عود(?=$|[\s،,.!؛*])|\boud\b/.test(r), beat = r !== s && /(?:بدون|بلا|من غير) (?:اي )?(?:ال)?(?:ايقاع|اله|الات|طبل)/.test(s);
    if(/(?:بدون|بلا|من غير|مو|ما ابي|ما اريد|شيل|نشيل) (?:ال)?عود(?=$|\s)|\b(?:without|no) (?:the )?oud\b/.test(s)) return 0;
    if(BAND.test(r)) return oud ? 1 : 0;
    if(soloOf(s) || (beat && (oud || had))) return 2;
    return oud ? (had === 2 ? 2 : 1) : undefined;
  }
  /* v-song-gulf-voice: «بصوت سعودي»، «باللهجة الكويتية» ← لهجة المغنّي. «أغنية عن المنتخب السعودي» موضوع لا صوت */
  var DIAL = { 'اماراتي': 'ae', 'سعودي': 'sa', 'كويتي': 'kw', 'قطري': 'qa', 'بحريني': 'bh', 'عماني': 'om' };
  var LAND = '(?:ال)?(?:خليجي(?:ه)?\\s+)?(?:ال)?(اماراتي|سعودي|كويتي|قطري|بحريني|عماني)(?:ه|ات|ين)?(?=$|[\\s،,.!])';
  var SUNG = new RegExp('(?:^|\\s)(?:و?(?:بال|لل|ب|ال)?(?:صوت|اصوات|لهجه|مغني|مغنيه|مطرب|مطربه)|بفنانه?)\\s+(?:(?:بنت|رجل|رجال|رجالي|راجل|امراه|حرمه|نسائي|شاب|شباب|طفل|ولد)\\s+)?' + LAND);
  var KIND = new RegExp('(?:^|\\s)(?:بال|(?:اغنيه|شيله|انشوده)\\s+(?=\\S))' + LAND);
  function dialOf(s){
    s = s.replace(/(?:^|\s)عن\s+(?:ال)?(?:فنان|مطرب|مغني|صوت|لهج|اغني|شيل)\S*\s+\S+/g, ' ').replace(/(?:^|\s)(?:مو|مب|مش|لا|بدون|بلا|غير|من غير)\s+(?:ب|بال|ال)?(?:صوت|لهجه)\s+\S+(?:\s+ولا\s+\S+)*/g, ' ');
    var m = SUNG.exec(s) || KIND.exec(s);
    return m ? DIAL[m[1]] : '';
  }
  function cleanWords(s){ return String(s || '').replace(/\r\n?/g, '\n').replace(/```[\s\S]*?```/g, '').replace(/[*#_`>]+/g, '').split('\n').map(function(l){ return l.trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').replace(/^[\s:،,.«"“]+|[\s»"”]+$/g, ''); }
  /* التطبيع يحذف التشكيل فتختلف الأطوال: موضع القطع في النصّ الأصليّ يُحسب حرفًا حرفًا */
  function rawFrom(raw, n){ var i = raw.length, k = 0; while(i > 0 && k < n){ i--; k += flat(raw.charAt(i)).length; } return raw.slice(i); }
  function rawTo(raw, n){ var i = 0, k = 0; while(i < raw.length && k < n){ k += flat(raw.charAt(i)).length; i++; } while(n && i < raw.length && !flat(raw.charAt(i))) i++; return raw.slice(0, i); }
  function made(o, ctx){ ctx = flat(ctx); return { lyrics: o.lyrics || '', topic: o.topic || '', ref: !!o.ref, type: typeOf(ctx), voice: voiceOf(ctx), mood: moodOf(ctx), oud: oudOf(ctx) || bandOf(ctx) === 2, solo: bandOf(ctx) === 2, dial: dialOf(ctx) }; };
  /** null أو { lyrics, topic, type, voice, mood, ref } — يُفحص رأس الرسالة (أو ذيلها) وحده: الكلمات نفسها فيها «صورة» و«دعوة» وعلامات سؤال. */
  function ask(text, last){
    var raw = String(text || '').trim();
    if(!raw || raw.length > 6000) return null;
    var cut = raw.search(/[:：\n]/), head = cut < 0 ? raw : raw.slice(0, cut), rest = cut < 0 ? '' : cleanWords(raw.slice(cut + 1)), many = rest.split('\n').length > 1;
    var out = made;
    var own = function(after){ return rawFrom(head.trim(), after.length); };
    /* بيت على سطر الطلب نفسه من الأغنية: يُضمّ إلى ما بعده. ونقطتان ثمّ سطر جديد = تقديم للكلمات؛ ونقطتان وسط السطر قد تكونان من البيت */
    var withHead = function(after){
      after = after.replace(/^[\s،,.!]+/, '');
      if(after.length < 12 || after.split(/\s+/).length < 3 || isDesc(after) || (raw.charAt(cut) !== '\n' && /^[:：]\s*\n/.test(raw.slice(cut)))) return rest;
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
        if(an && !new RegExp('(?:^|\\s)(?:' + MAKE + '|' + DOES + ')(?=\\s)').test(an[0]) && !many && (OLD.test(aft) || (aft && !FOR.test(aft) && !(last && played(aft))))) return null;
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
  var STYLE = /^و?\s?(?:بال|عال|لل|ال|ب|ع)?(?:عود|ربابه|ناي|صوت|لهجه|ايقاع|موسيقي|طرب|جلسه|لحن|اسلوب|كلمات|اماراتي|خليجي|شعبي|عربي|بدوي|تراثي|قديم|هادي|هادئ|كامل|قصير|طويل|راب|حزين|حماسي|رومانسي|حلو|جميل|رجال|رجل|بنت|دون|لا|غير|مع|علي|ها(?:ل)?\s?(?:كلمات|قصيده|ابيات)|فيها (?:عود|ايقاع|موسيقي|ناي)|من (?:ها|هذ|غير|ال))/;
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
  function goOn(text){
    var ms = (getCurrent() || {}).messages || [], i = ms.length - 1;
    if(!GO.test(flat(text).trim())) return null;
    for(; i > 0 && i > ms.length - 8; i -= 2){
      var a = ms[i], u = ms[i - 1];
      if(!a || !u || a.role !== 'assistant' || a._sys || a.cards || a._loading || u.role !== 'user' || (u.attachments && u.attachments.length)) return null;
      var af = flat(a.content).replace(/(?:ما|مو|لا) [اب]قدر/g, '');
      if(!(REFUSE.test(flat(a.content)) || GUIDE.test(flat(a.content))) || /[؟?]\s*$/.test(a.content) || /(?:^|\s)[اب]قدر(?:\s|$)|بدالها|بدلها|(?:قل|قول|قولي|اكتب|اكتبي) [«"“]?(?:ابدا|يلا|كمل|نعم)/.test(af)) return null; // «لكن أقدر أسوي لك صورة»: وافق على عرض آخر
      if(/^(?:نعم|اي|ايه|ايوه)/.test(flat(text).trim()) && (/[؟?]/.test(a.content) || /(?:^|\s)(?:تبي|تبغي|تبيني|تحب|حاب|خبرني|[اب]?(?:سوي|كتب|جهز) لك|ن(?:رتب|سوي|كتب|جهز|عدل))(?=\s|$)/.test(af))) return null; // «نعم» على عرض آخر
      if(GO.test(flat(u.content).trim())) continue;
      var w = ask(u.content); if(!w || !w.lyrics){ w = roughAsk(u.content); if(w) w.lyrics = theirs(a.content, w.lyrics); return w; }
      w.lyrics = lastWords(getCurrent()) || w.lyrics; return w; // كمّلها المساعد أو صحّحها: نسخته
    }
    return null;
  }
  /* قصيدة بيّنة وفي سطرها الأخير (أو الأوّل) طلب غناء بصياغة لا يعرفها ask: لا يُسأل عنها إلّا بعد أن ردّ المساعد بالإرشاد أو الاعتذار */
  var ASIDE = /(?:^|\s)(?:و?(?:ما|مو|مب|لا|بدون|بلا|من غير|مين|منو|من (?:غني|كتب|لحن)|باقي)|و?(?:ال)?(?:اعرف|معني|معاني|تحليل|تحلل|تقييم|تقيم|اسم|عنوان|راي|رايك|القاء|تقراها?|هاشتاق\S*|مطرب|صاحب|رابط|قصه|تاريخ|انشرها?|نشر))(?=\s|$)/;
  function roughAsk(text){
    var l = cleanWords(text).split('\n'), n = l.length - 1, R = new RegExp('(?:^|\\s)و?(?:' + WANT + '|' + MAKE + '|(?:سو|خل|حول|طلع|لحن|غن|ابي|ابغا|ابا|اريد)[يا]?(?:ها|ه|لي|لك)\\S*|تلحين|ممكن)(?=\\s|$)'), S = new RegExp('(?:^|\\s)(?:ال|ل|ك)?(?:' + NOUN + '|لحن\\S*|تلحين\\S*|ت?غن(?:ها|يها|ي|وها)|تلحن\\S*)(?=\\s|$)');
    if(n < 4) return null;
    var cut = function(line){ var f = flat(line), m = R.exec(f); return m && S.test(f.slice(m.index)) && f.slice(m.index).split(/\s+/).length <= 16 ? [rawTo(line, m.index), f.slice(m.index)] : null; };
    var z = cut(l[n]), h = z ? null : cut(l[0]), t = z || h; if(!t) return null;
    var up = z ? l.slice(0, n).concat(z[0]).join('\n').trim() : l.slice(1).join('\n').trim(); if(z && z[0].trim() && z[0].trim().split(/\s+/).length < 5 && !joins(up) && !l.slice(0, n).some(function(x){ return flat(x).trim().slice(-2) === flat(z[0]).trim().slice(-2); })) up = l.slice(0, n).join('\n').trim(); // «هذي قصيدتي وابيها…»
    var poem = poemOnly(up);
    if(/[؟?]\s*$/.test(z ? l[n] : l[0]) || NOT.test(t[1]) || ANOTHER.test(t[1]) || TASK.test(t[1]) || ASIDE.test(t[1]) || /(?:^|\s)(?:ما|مو|مب|لا)$/.test(flat(t[0]).trim()) || poemy(poem) !== 2) return null;
    return made({ lyrics: poem }, t[1]);
  }
  /* v-song-net: ما فات الكاشف فأجابه المساعد «اكتب «لحّن هذي الكلمات»» أو «ما عندي أداة»: البطاقة تفتح تحت ردّه، بلا كتابة ثانية وبلا خصم */
  /* رتّبها المساعد أو كمّلها: نسخته، بلا كلامه قبلها («تفضل كلماتك:») وبعدها («المقام: بياتي»، «جاهزة للتلحين.») */
  function theirs(reply, his){
    var l = poemOf(cleanWords(noHeads(reply))).split('\n'), mine = his.split('\n'), talk = function(x){ return !x.trim() || (mine.indexOf(x) < 0 && /[:：]|[.!]\s*$/.test(x)); };
    while(l.length && talk(l[0])) l.shift(); while(l.length && talk(l[l.length - 1])) l.pop();
    var g = l.join('\n'); return g.length >= 24 && worded(g, his) ? g : his;
  }
  var missed = {}; // ما مرّ على send ولم يُعدّ أغنية: لا تفتح البطاقة إلّا بعد ردّ على رسالة أُرسلت الآن
  function after(id){
    var p = id ? (state.projects || []).filter(function(x){ return x && x.id === id; })[0] : getCurrent(), ms = (p && p.messages) || [], a = ms[ms.length - 1], u = ms[ms.length - 2], k = u && typeof u.content === 'string' ? u.content.trim() : '';
    if(!k || !missed[k]) return false;
    delete missed[k];
    if(!token() || u.role !== 'user' || (u.attachments && u.attachments.length) || a.role !== 'assistant' || a._sys || a.cards || a._loading || typeof a.content !== 'string') return false;
    var af = flat(a.content); if(!GUIDE.test(af) && !REFUSE.test(af)) return false;
    var w = roughAsk(k); if(!w) return false;
    w.lyrics = theirs(a.content, w.lyrics);
    ms.push(cardOf(w)); p.updatedAt = Date.now(); touch(p); renderAll(); saveState();
    return true;
  }
  window.omranSongAfter = after;
  /* الكلمات التي طلب غناءها فردّ عليها المساعد عند i («ابدا» بينهما لا يُحسب). طلب آخر بينهما («اكتب لي عن البحر») = '' */
  function askedBefore(ms, i){
    for(var k = i - 1; k >= 0 && k >= ms.length - 8; k--){
      var u = ms[k]; if(u && u.cards) return ''; // أغنية سابقة أُجيبت ببطاقتها
      if(!u || u.role !== 'user' || typeof u.content !== 'string' || GO.test(flat(u.content).trim())) continue;
      return (ask(u.content) || {}).lyrics || '';
    }
    return '';
  }
  /* في ردّه كلمات تُغنّى؟ «الأداة مو متاحة» أو وصف يستشهد ببيت: لا. قصيدة جديدة، أو قصيدته مكمَّلة أو مصحَّحة: نعم */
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
      if(m.role === 'user'){ var q = ask(m.content); if(q && q.lyrics){ from = q; return q.lyrics; } } // قصيدته مع طلبها: بلا سطر الطلب
      if(m.role === 'assistant' && (REFUSE.test(flat(m.content)) || GUIDE.test(flat(m.content))) && !worded(poemOf(w), askedBefore(ms, i))) continue;
      if(m.role === 'assistant'){
        var p = poemOf(w);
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
  var SAY = /^و?(?:(?:بال|لل|ال|ب|ل|ع)?(?:عود|ايقاع|طبل|موسيقي|صوت|اصوات|لهجه|اماراتي|سعودي|كويتي|قطري|بحريني|عماني|خليجي|رجال|رجالي|رجل|راجل|بنت|امراه|نسائي|حزين|هادي|هادئ|رومانسي|حماسي|اغنيه|شيله)(?:ه|يه)?|الي|اللي|ابي|ابيه|ابيها|اريد|اريده|اريدها|ابغي|ابغاه|ابغاها|ابا|اباه|اباها|فقط|بس|مع|علي|خلها|خليها|سوها|سويها|سوهالي|سو|سوي|سولي|لحنها|غنيها|تكون|يكون|يلا|ابدا|نفذ|لو|سمحت|تكفي|فضلك|وحده|لحاله)$/;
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
    var f = words(text), go = GO.test(f), cur = getCurrent() || {}, ms = cur.messages || [], last = ms[ms.length - 1], c = null;
    if(!f || f.length > 120 || /[؟?]/.test(text) || !last || last.role !== 'assistant' || last._loading) return null;
    var a = words(last.content), rest = f.replace(NOBEAT, ' ').replace(/(?:^|\s)ب?نفس ال?كلمات(?:ي|ها)?(?: كامله)?(?=\s|$)/, ' ').trim();
    if(go ? last.cards || !agreed(last.content) : rest && !rest.split(/\s+/).every(function(x){ return SAY.test(x); })) return null; // «سوها» بعد «تبيها مع العود فقط»
    if(last.cards ? last.cards.kind !== 'song' : OFFER.test(a) || !ABOUT.test(a)) return null;
    for(var i = ms.length - 1; i >= 0 && i >= ms.length - 10 && !c; i--){
      var m = ms[i], card = m && m.cards && m.cards.kind === 'song', q = !card && m && m.role === 'user' && typeof m.content === 'string' ? ask(m.content) : null;
      if(card && m.cards.song && m.cards.song.state === 'done' && m.cards.song.from){ if(!(c = find(m.cards.song.from)) || !c.lyrics) return null; } // سمع الأغنية ويريد غيرها: كلماتها في بطاقتها هي
      else if(card){ if(!(c = m.cards.song) || !c.lyrics) return null; }
      else if(q && q.lyrics) c = q;
      else if(m && m.role === 'user' && !(q && q.ref) && !ABOUT.test(words(m.content)) && !GO.test(words(m.content))) return null; // تكلّم في غيرها بعد البطاقة
    }
    if(!c) return null;
    var now = go ? a : f, had = c.type === 'nasheed' ? 0 : c.solo ? 2 : +c.oud || 0, band = bandOf(now, had), only = band === 2 && bandOf(now) !== 1, lyr = last.cards ? c.lyrics : lastWords(cur); if(!lyr || (from && from.state)) lyr = c.lyrics; from = null;
    var girl = /(?:^|\s)ب?(?:ال)?(?:بنت|امراه|نسائي)(?:ه|يه)?(?=\s|$)/.test(now), man = MAN.test(now), mood = /حزين|هادي|هادئ|رومانسي|حماسي/.test(f), type = /شيله/.test(f) ? 'shela' : /خليجيه|اغنيه/.test(f.replace(/(?:صوت|اصوات|لهجه) (?:ال)?خليجيه?/g, ' ')) ? 'gulf' : '';
    var dm = /(?:^|\s)(?:ب|ال|بال)?(اماراتي|سعودي|كويتي|قطري|بحريني|عماني)(?:ه|ات)?(?=\s|$)/.exec(f), dial = dialOf(f) || (dm ? DIAL[dm[1]] : '');
    if(lyr !== c.lyrics && poemy(lyr) !== 2) return null; // كتب المساعد كلمات غيرها
    if(/^(?:الاغنيه|الشيله) (?:لحنها|غنيها)|^ال?لي (?:سوي|غني|لحن)/.test(f)) return null; // خبر عنها لا طلب
    if(last.cards && last.cards.song.state === 'done' && (type === 'gulf' || type === c.type) && !/خليجي/.test(f)) type = ''; // «ابي الأغنية» بعد سماعها: يريدها هي
    if(!last.cards && !go && !only) return null; // بعد كلام آخر: «عود فقط» وحدها واضحة
    if(girl && man || !(go || only || (VERB.test(f) && (band !== undefined || girl || man || mood || type || dial || /خليجي/.test(f))))) return null;
    if(band === undefined) band = had;
    return { lyrics: lyr, topic: '', ref: false, type: type || (c.type === 'nasheed' && (band || BAND.test(now.replace(NOBEAT, ' '))) ? 'gulf' : c.type), oud: band > 0, solo: band === 2, dial: dial || c.dial || '',
      voice: girl ? 'female' : man ? 'male' : c.voice, mood: mood ? moodOf(f.replace(/هادئ/g, 'هادي')) : c.mood };
  }
  function cardOf(want){
    var song = { id: 'sg' + newJob(), state: want.topic && !want.lyrics ? 'writing' : 'form', lyrics: want.lyrics, topic: want.topic, type: want.type, voice: want.voice, mood: want.mood };
    if(want.oud && want.type !== 'nasheed') song.oud = want.solo ? 2 : 1;
    if(want.dial) song.dial = want.dial;
    if(want.video) song.video = want.video;
    if(want.lyrics.length > MAX) song.err = 'songELong';
    return { role: 'assistant', _sys: 'song', content: tt('songIntro'), cards: { kind: 'song', song: song } };
  }
  function send(text){
    var V = window.__omranSong.video, want = ask(text) || (window.__chatEditRequest ? null : tweak(text) || goOn(text)); // v-song-video
    if(!want && V){
      if(V.send(text)) return true;
      var sp = V.split(text); want = sp && ask(sp.song);
      if(want) want.video = sp.desc || '1';
    }
    if(!want){ if(String(text).length <= 6000 && !/^(?:cc|image)/.test(String(window.__omMode || '')) && window.__agentModeOn !== true) missed[String(text).trim()] = 1; return false; }
    try{
      /* مرفق: ملفّ نصّ واحد و«لحّن هذي القصيدة» = الكلمات منه؛ وغير ذلك للمسار العاديّ الذي يقرأ المرفقات */
      var at = (typeof pendingAttachments !== 'undefined' && pendingAttachments) || [];
      if(at.length){
        var a0 = at[0], tx = at.length === 1 && a0 && !a0.isImage && !a0.isVideoWatch && !a0.isAudioClip && !a0.error && typeof a0.text === 'string' ? cleanWords(a0.text) : '';
        if(!want.ref || tx.length < 24 || tx.length > 6000 || tx.indexOf('⚠️') === 0) return false;
        want.lyrics = tx; want.ref = false; want.file = at.slice();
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
      if(from && from.state && bandOf(flat(text)) !== 2) from = null; // بطاقة سابقة: يرثها طلب «عود فقط» وحده
      if(from){ // وصف طلبه السابق يبقى ما لم يقل غيره الآن
        var now = flat(text), had = from.type === 'nasheed' ? 0 : from.solo ? 2 : +from.oud || 0, band = bandOf(now, had), tune = band || /موسيقي/.test(now.replace(NOBEAT, ' ')) || BAND.test(now.replace(NOBEAT, ' ')); if(band === undefined) band = had; want.oud = band > 0; want.solo = band === 2; want.dial = want.dial || from.dial || '';
        if(want.voice === 'male' && !MAN.test(now) && !/رجال|رجل|رجولي|شاب|شباب|ذكر/.test(now)) want.voice = from.voice;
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
      var c = find(id) || {}, r = await post('write', { token: token(), topic: idea, type: c.type, mood: c.mood, dial: c.dial || undefined }, 45000), d = await json(r);
      if(r.ok && d.lyrics){ up.lyrics = d.lyrics; up.title = d.title || ''; up.to = d.to || ''; up.topic = idea; } else up.err = errKey(d.error, r.status);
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
  async function make(id){
    var c = find(id);
    if(!c || live[id] || c.state !== 'form') return;
    if(!token()){ if(typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); return; }
    for(var k in live) if(live[k] === 'make'){ set(id, { err: 'songEBusy' }); return; }
    var lyr = cleanWords(c.lyrics);
    if(lyr.replace(/\s/g, '').length < 8){ set(id, { err: 'songEShort' }); return; }
    if(lyr.length > MAX){ set(id, { err: 'songELong' }); return; }
    var job = newJob(), home = projOf(id);
    homes[job] = home && home.id;
    live[id] = 'make'; mark(job, true);
    set(id, { state: 'working', job: job, t0: Date.now(), err: '' });
    try{
      var r = await post('create', { token: token(), confirmed: true, job: job, lyrics: lyr, type: c.type, voice: c.voice, mood: c.mood, oud: c.oud || undefined, dial: c.dial || undefined, title: c.title || '', to: c.to || '' }, 295000);
      if(r.ok && r.headers.get('X-Song')){ var got = await unframe(r); await done(id, job, got.meta, got.blob); return; }
      var d = await json(r);
      if(r.ok || (r.status >= 500 && !d.error)) await follow(id, job); // المعرّف نفسه يعمل بعد، أو بوّابة قطعت الردّ
      else over(id, job, errKey(d.error, r.status));
    }catch(e){ __swallow(e, 'song:make'); await follow(id, job); }
    finally{ delete live[id]; refresh(id); wallet(); }
  }
  function over(id, job, err){ mark(job, false); set(id, { state: 'form', job: '', err: err || '' }); }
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
      else if(d && d.state === 'failed'){ over(id, job, errKey(d.error)); return; }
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
    if(meta.ack && kept && p) post('ack', { token: token(), job: job }, 20000).catch(function(e){ __swallow(e, 'song:ack'); });
    mark(job, false);
    if(p && !find(sid)){
      var lines = (Array.isArray(meta.lines) ? meta.lines : []).map(function(l){ return typeof l.s === 'number' ? { t: String(l.t || ''), s: l.s } : { t: String((l && l.t) || '') }; });
      p.messages.push({ role: 'assistant', content: '🎵 ' + (meta.title || tt('songReady')), cards: { kind: 'song', song: { id: sid, state: 'done', from: id, title: meta.title || '', to: meta.to || '', type: meta.type, voice: meta.voice, mood: meta.mood, lines: lines, sid: meta.id || '', bytes: blob.size, unsaved: kept ? 0 : 1 } } });
      p.updatedAt = Date.now(); p.lastMsgWasImageEdit = false; touch(p);
    }
    var vd = (find(id) || {}).video; // «شيلة … مع فيديو»: بطاقة الفيديو تلي الأغنية الأولى، بلا خصم
    patch(id, { state: 'form', job: '', err: '', made: 1, video: '' });
    persist(); refresh(id);
    try{ if(typeof renderAll === 'function') renderAll(true); }catch(e){ __swallow(e, 'song:render'); }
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
    for(var i = 0; i < st.length; i++) if(now >= st[i] - 0.15) on = i;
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
      + '.omSgHint:empty{display:none;}.omSgBand{display:flex;flex-direction:column;gap:12px;}'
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
    var idea = function(){ var v = ta.value.trim(); return c.topic && (!v || v.indexOf('\n') !== -1) ? c.topic : (v.indexOf('\n') === -1 && v.length <= 300 ? v : ''); };
    var w = btn('', '✍️ ' + tt(c.topic && c.lyrics ? 'songRewrite' : 'songWrite'), function(){ var i = idea(); if(i.length < 3){ set(c.id, { err: 'songEIdea' }); return; } write(c.id, i); });
    wr.appendChild(w); wr.appendChild(el('span', 'omSgS', tt('songWriteFree'))); box.appendChild(wr);
    chips(box, c, 'type', TYPES.map(function(x){ return [x[0], x[1] + ' ' + tt('songT' + cap(x[0]))]; }), tt('songType'), shown);
    /* العزف: «عود فقط» اختيار ظاهر — والنشيد بلا موسيقى أصلًا */
    var band = el('div', 'omSgBand'), dial = el('div', 'omSgBand'); box.appendChild(band);
    chips(band, c, 'oud', [[0, tt('songOFull')], [1, tt('songOLead')], [2, '🪕 ' + tt('songOSolo')]], tt('songOud'));
    chips(box, c, 'voice', VOICES.map(function(v){ return [v, tt('songV' + cap(v))]; }), tt('songVoice'));
    /* لهجة المغنّي للكلمات العربيّة (أسماؤها من إعدادات «استمع») */
    box.appendChild(dial); chips(dial, c, 'dial', DIALS.map(function(v){ return [v, tt('voiceDialect' + v.toUpperCase())]; }), tt('voiceDialectLabel'));
    function shown(t){ var no = t === 'nasheed'; band.style.display = no ? 'none' : ''; dial.style.display = no || latin() ? 'none' : ''; }
    function latin(){ var v = ta.value.trim() || c.topic || ''; return !!v && (v.match(/[\u0600-\u06ff]/g) || []).length < (v.match(/[^\s\d.,!?'"-]/g) || []).length * 0.6; }
    shown(c.type);
    chips(box, c, 'mood', MOODS.map(function(v){ return [v, tt('songM' + cap(v))]; }), tt('songMood'));
    if(c.video) box.appendChild(el('div', 'omSgS', '🎬 ' + tt('svidAfter')));
    if(c.err) { var er = el('div', 'omSgErr', fill(tt(c.err), { n: MAX })); er.setAttribute('role', 'alert'); box.appendChild(er); }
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
    if(!c.own) acts.appendChild(btn('omSgMain', '🎁 ' + tt('songGift'), function(){ patch(c.id, { giftOpen: !(find(c.id) || {}).giftOpen }); refresh(c.id); }));
    if(window.__omranSong.video) acts.appendChild(btn('omSgMain', '🎬 ' + tt('svidBtn'), function(){ window.__omranSong.video.open(c.id); })); // v-song-video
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
    if(typing && w.__state === c.state && !c.err && (c.state === 'form' || c.state === 'vform')) return; // لا تُسحب الخانة من تحت أصابعه
    w.textContent = ''; w.__ui = null; w.__state = c.state;
    var box = el('div', 'omSg'); w.appendChild(box);
    if(c.v){ if(window.__omranSong.video) window.__omranSong.video.fill(box, c, w); }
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
    if(c.v){ if(window.__omranSong.video) window.__omranSong.video.resume(c); }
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
      token: token, isOwner: isOwner, wallet: wallet, newJob: newJob, sleep: sleep, mark: mark, marked: marked, json: json, clearPrompt: clearPrompt, rawFrom: rawFrom, rawTo: rawTo, POLITE: POLITE, isDesc: isDesc } };
})();
