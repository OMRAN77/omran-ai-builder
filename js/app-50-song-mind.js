/* ───────── v-song-world: فهم طلب الراب والدي جي (المالك ٢٩ ديسمبر ٢٠٢٦: «الي اريده يكون المزود يفهم الطلب لا يستوي غبي للناس ويرفض») ─────────
 * كان كاشف app-45 يفهم ٢٣٪ من ٢٠٠ طلب راب ودي جي بكلام الناس. هنا ثلاث طبقات فوقه، وكلّها تفتح بطاقة فقط — الخصم بزرّها وحده:
 *   ask     كلمة أسلوب (راب، فونك، ريمكس…) + طلب في أيّ مكان من الرسالة، ولا سؤال ولا حجز ولا شراء ولا أغنية موجودة.
 *   restyle «خلها أسرع»، «زود البيس»، «حولها تكنو» تحت بطاقة: كلماتها نفسها بالتغيير.
 *   mind    ما فات وفيه كلمة غناء: مصنّف خفيف (api/_lib/song-intent.js) يجيب بقيم ثابتة وأرقام أسطر، فلا يغيّر حرفًا من كلماته.
 *   marker  ما فات ذلك كلّه: سطر [[SONG: …]] يختم به المساعد ردّه، فيُنزع وتُفتح البطاقة تحته.
 * والستايل والسرعة والباس والانطلاقة قيم ثابتة على البطاقة يفهمها api/_lib/song-styles.js. */
(function(){
  'use strict';
  var S = window.__omranSong; if(!S || !S.kit || !S.kit.place) return;
  var K = S.kit, flat = S.flat, el = K.el, tt = K.tt;
  var B = '(?:^|\\s)', E = '(?=\\s|$)', PRE = '(?:و|ف)?(?:بال|عال|ال|لل|ب|ل|ك)?';
  function re(x){ return new RegExp(B + '(?:' + x + ')' + E); }
  var TRAPPY = '(?:خليجي|اماراتي|سعودي|كويتي|قطري|بحريني|عماني|مصري|عربي|مغربي|عراقي|فيه|فيها|حزين|هادي|حماسي|قوي|ثقيل|نار|جامد|ظلام|دارك|رايق|بصوت|مع عود|مع قانون|بدون غنا|عن(?! طريق)|808|beat|ستايل)';
  function norm(x){
    return K.beats(flat(String(x).replace(/(^|\s)غناي[ةه](?=\s|$)/g, '$1اغنية').replace(/[\u200b-\u200f\u2060\ufeff]/g, '')).replace(/[^\p{L}\p{M}\p{N}\s]+/gu, ' ').replace(/(\p{L})\1{2,}/gu, '$1').replace(/\s+/g, ' ').trim())
      .replace(/(^|\s)((?:و|ف)?(?:بال|ال|لل|ب|ل)?)(?:دي ?جيه?|ديجيه|دجي|ديجاي)(?=\s|$)/g, '$1$2ديجي').replace(/(^|\s)((?:ال|ب|بال|لل|ل)?)(?:رابب|رااب|راپ|رآب|رابر|هب ?هوب|هيب ?هوب|هيبهوب)(?=\s|$)/g, '$1$2راب').replace(/ريميكس|ريمكسات|رمكس|ريمیكس/g, 'ريمكس').replace(/(^|\s)((?:ال|ب)?)درل(?=\s|$)/g, '$1$2دريل').replace(/(^|\s)(سولى)(?=\s|$)/g, '$1سولي')
      .replace(/(^|\s)((?:ال|ب|ع)?)تراب(?=\s|$)/g, function(m, a, b, at, all){ var bef = all.slice(Math.max(0, at - 24), at), aft = all.slice(at + m.length); if(/وطن|غالي|طاهر|الارض|زراع|حديق|شهيد|شهداء/.test(all)) return m; return new RegExp('^\\s+' + TRAPPY + '(?=\\s|$)').test(aft) || (/(?:^|\s)(?:ا?غنيه|تراك|بيت|ميوزك|موسيقي|ستايل|مقطع|شي|لا|راب او|راب ولا|دريل او)(?: لي| لنا)?$/.test(bef) || new RegExp(B + '(?:' + DOW + '|غيره|غيرها|حوله|ابيها|ابيه|ابغاها|ابغاه|اباها|اباه)(?: لي| لنا)?$').test(bef)) ? a + b + 'trap' : m; })
      .replace(/(^|\s)rapp?(?=\s|$)/g, '$1rap').replace(/(^|\s)((?:ال|ب|بال)?)بيز(?=\s|$)/g, '$1$2بيس').trim();
  }
  /* الأساليب من الأخصّ إلى الأعمّ: [نوع، ستايل، كلماته] */
  var G = [
    ['dj', 'phonk', 'فونك|فونق|phonk|фонк\\S*'], ['dj', 'hard', 'هارد ?(?:ستايل|تكنو)|hard ?(?:style|techno)'], ['dj', 'afro', 'ديب هاوس|deep house|افرو ?(?:هاوس|بيتس?|بيت)|afro ?(?:house|beats?)|افرو|afro'],
    ['dj', 'techno', 'ميلوديك تكنو|техно|تكنو|تيكنو|tekno|टेक्नो|ٹیکنو|ٹيکنو|টেকনো|ടെക്നോ|techno|ترانس|trance'], ['dj', 'house', '(?:تك |بيس |tech |bass )?(?:هاوس(?! كيبر)|house(?= (?:music|track|song|beat|mix|remix|about|style|banger|تراك|ميوزك)))|(?:make it|turn it into|switch to|into) house'], ['dj', 'amapiano', 'ام[ا]?بيانو|amapiano'],
    ['dj', 'reggaeton', 'ري[قجغك]ي?تون|ري[قجغك]اتون|reggaeton|regueton|reguet[oó]n'], ['dj', 'festival', 'دب ?ستي?ب|dub ?step|اي دي ام|edm'], ['dj', 'malaya', 'معلايه'],
    ['rap', 'boombap', 'اولد ?سكول|old ?school|بوم ?باب|boom ?bap'], ['rap', 'jersey', 'جيرسي|jersey(?: club)?'], ['rap', 'rage', 'ريج راب|راب ريج|rage(?: rap| beat)?'], ['rap', 'westcoast', 'ويست ?كوست|west ?coast|g ?funk|جي ?فانك'],
    ['drill', '', 'دريل|drill|дрилл\\S*|ड्रिल|ڈرل|ড্রিল|ഡ്രിൽ'], ['trap', '', 'trap|تراب بيت|بيت تراب|трэп\\S*|трап\\S*|ट्रैप|ट्र्याप|ٹریپ|ট্র্যাপ|ട്രാപ്പ?്?|808|808s|(?:hard|dark|قوي|ثقيل) beat|beat (?:قوي|ثقيل|جامد|نار)'],
    ['rap', '', 'راب|rap|freestyle|فري ?ستايل|(?:دي?س|diss) ?(?:تراك|track)|рэп\\S*|रैप|र्याप|ریپ|র্যাপ|റാപ്പ?്?|rapeo|rapero'],
    ['dj', '', 'ديجي|ريمكس|(?:ال)?ميكس|مكس|dj|djs|remix|club(?= (?:banger|track|song|music|mix|hit))|كلوب|موسيقي (?:ال)?الكترونيه?|الكتروني|electronic(?: music)?|[eé]lectro|[eé]lectronique|electr[oó]nic[oa]|elektronik|клубн\\S*|электронн\\S*|dance (?:track|remix|song|music)|(?:hype|party) (?:track|song)|ا?غنيه (?:تولع|ترقص|تحرك|تهز|راقصه)(?= )?|مهرجان(?= (?:شعبي|ديجي))|(?:اعمل\\S*|عايز\\S*|عاوز\\S*|غني\\S*)(?: لي)? مهرجان|диджей|диджейск\\S*|ремикс|डीजे|رिमिक्स|रीमिक्स|ڈی جے|ریمکس|ডিজে|ডি জে|রিমিক্স|ഡിജെ|ഡി ജെ|റീമിക്സ്']
  ].map(function(g){ return [g[0], g[1], new RegExp(B + '(' + PRE + ')(' + g[2] + ')' + E, 'g')]; });
  var ZH = [['trap', '', /陷阱|trap/i], ['drill', '', /钻头|drill/i], ['rap', '', /说唱|饶舌|嘻哈/], ['dj', '', /舞曲|电音|电子音乐|混音|dj/i]];
  var NO = /^(?:و?(?:ما|مو|مب|مش|لا|بدون|بلا|غير|بدل|بدال|مابي|ماابي|مابغي)|not|no|without|dont|instead)$/;
  /** أوّل أسلوب مطلوب في النصّ: لا المنفيّ («ما ابي راب»)، ولا الشخص («لصديقي الديجي»، «dj khaled») */
  function genreIn(h, raw){
    var i, j, m, hit = null;
    for(i = 0; i < G.length; i++){
      G[i][2].lastIndex = 0;
      while((m = G[i][2].exec(h))){
        var bef = h.slice(0, m.index).trim().split(' '), aft = h.slice(m.index + m[0].length).trim(), last = bef[bef.length - 1] || '', skip = false;
        for(j = 1; j < 4 && j <= bef.length; j++){ if(NO.test(bef[bef.length - j])){ skip = true; break; } if(WANT.test(' ' + bef[bef.length - j] + ' ')){ skip = NO.test(bef[bef.length - j - 1] || ''); break; } }
        if(/^(?:مثل|زي|اسم|صديقي|خويي|رفيقي|اخوي|ولدي|عمي|friend|my|the)$/.test(last) && /^(?:ال)?(?:ديجي|dj)$/.test(m[2])) skip = true;
        if(/^(?:dj|ديجي)$/.test(m[2]) && /^(?:khaled|snake|tiesto|خالد|اسمه|اسمها|معروف|مشهور)(?:\s|$)/.test(aft)) skip = true;
        if(!skip && (!hit || !hit[1])){ if(!hit || G[i][1] || m.index < hit[2]) hit = [G[i][0], G[i][1], m.index, m[2]]; }
      }
      if(hit && hit[1]) break;
    }
    if(!hit) for(i = 0; i < ZH.length; i++) if((m = ZH[i][2].exec(raw)) && /[\u4e00-\u9fff]/.test(raw)){ hit = [ZH[i][0], ZH[i][1], m.index, m[0]]; break; }
    return hit;
  }
  var STYLISH = /(?:^|\s)و?ب?(?:ال)?(?:ستايل|ستيل|اسلوب|طريقه|ايقاع|علي شكل|(?:خلها|خليها|سوها|سويها|تكون|يكون|حطها|ابيها|اباها|ابغاها)(?: \S+){0,2}|style|in)\s*$/;
  function genre(text){
    var h = norm(text), cut = h.search(/\s(?:عن|عل[يي]|about|sobre|sur|tentang|про|о)\s/), head = cut < 0 ? h : h.slice(0, cut), g = genreIn(head, text);
    if(!g && cut >= 0){ var t = genreIn(h.slice(cut), text); if(t && (STYLISH.test(h.slice(cut).slice(0, t[2] + 1)) || /[\u0900-\u0dff\u4e00-\u9fff]/.test(text) || LATE.test(h.slice(cut)))) g = t; } // «… عن الليل وخلها دريل»، «شريت سوبرا ابي عليها راب»
    if(!g) return null;
    var o = { type: g[0], style: g[1], word: g[3] };
    /* الأسلوبان معًا: «راب فونك» راب، و«ديجي» مع المناسبة أو الفنّ الشعبيّ */
    if(o.type === 'dj' && /^(?:phonk|afro)$/.test(o.style) && re(PRE + '(?:راب|rap)').test(head)) o.type = 'rap';
    if(o.type === 'rap' && !o.style){ if(/قديم|التسعينات|تسعيني|90s/.test(h)) o.style = 'boombap'; else if(/غنائي|غنايي|ميلودي|اوتوتيون|melodic|autotune|auto tune/.test(h)) o.style = 'melodic'; else if(/دفوف|تصفيق|طبول|مراويس|ايقاع خليجي/.test(h)) o.style = 'khaleeji'; else if(/بيانو (?:بس|فقط)|بدون (?:ايقاع|درامز)|بلا ايقاع/.test(h)) o.style = 'soft'; }
    if(o.type === 'dj' && !o.style) o.style = /شيل[هة]|شيلات|شيلتي/.test(h) ? 'sheila' : /(?:^|\s)(?:ال)?ليوا(?=\s|$)/.test(h) ? 'liwa' : /خبيتي/.test(h) ? 'khobaiti' : /شعبيات|بندري|هبان/.test(h) ? 'shaabi' : /(?:بدون|بلا|من غير) (?:موسيقي|الات|معازف)|اسلامي/.test(h) ? 'voices' : /زفه|زفتي|عرس|زواج|زواجي|عروس|معرس|خطوب|ملكه|ملكتي|ملجه|حنا|wedding|bride|groom|düğün|dugun|mariage|boda|свадьб|शादी|شادی|বিয়ে|কল্যাণ|കല്യാണ|बिहे|pernikahan|nikahan|kasal|婚礼/.test(h) ? 'wedding' : '';
    return o;
  }
  /* «… ابي عليها راب»: طلب بعد القصّة، والأسلوب فيه */
  var WANTW = '(?:ا?بي|ابا|اباي|اب[يا]|ابغ[يا]|ابغي|ابيك|ابيكم|اباك|ابغاك|اريد|اريدك|اريدلي|نبي|نبا|نباه|نبغ[يا]|نريد|ودي|ودنا|خاطري|نفسي|بغيت|بغينا|بغيتك|احتاج|محتاج|محتاجه|محتاجين|عطني|اعطني|اعطيني|عطوني|عطنا|هات|هاتي|هاتلي|جيب|جيبلي|عايز|عاوز|عايزه|عاوزه|عايزين|بدي|بدنا|اشتهي|حاب|حابب|حابه|نحتاج|باغي|باغين|باغيه|نحب|ابيلي|ابغيلي|بغيناه?|ابيها|ابيه)';
  var DOW = '(?:ساوي|ساويلي|ساويلنا|سو|سوي|سوو|سولي|سولنا|سويلي|سويلنا|سوولي|سولها|سووا|سويها|سوها|تسوي|تسويلي|تسويلنا|تسولي|اسوي|اسويله|نسوي|سويت لي|سوله|سولها|سوه|سويه|سووه|ولفلي|ولف لي|انتاج|انشاء|تاليف|تلحين|اعمل|اعملي|اعمللي|اعملنا|اعمليلي|تعمل|تعملي|تعمللي|تعملنا|نعمل|اصنع|اصنعلي|تصنع|تصنعلي|ولدلي|طلعلي|طلع لي|طلع لنا|جهز|جهزلي|جهزي|سجل|سجلي|غن|غني|غنيلي|غنلي|تغني|تغنيلي|لحن|لحنلي|تلحن|الفلي|تالف|الف لي|ابدع|ابدعلي|دير|ديرلي|ديرليا|صاوب|صاوبلي|اكتب وغن|عملي|عملولي|ضبط لي|ضبطلي|ضبط لنا|نزل لي|حطلي|حط لي|ركب|ركبلي|ركب لي|نزلنا|حول|حولي|تحول|حولها|خل|خلي|خلها|خليها|عدل|سرع|make|create|produce|compose|generate|drop|spit|cook|sing|making|creating|turn|record|build|do me|write and (?:sing|rap|produce))';
  var ENW = '(?:i|we) (?:really )?(?:want|need|wanna)|i d (?:like|love)|give (?:me|us)|gimme|need|want|looking for a new|hook me up|let s (?:make|do)|lets (?:make|do)|tsawi|tsawy|tsawili|tsawwi|tsawwili|sawyli|abi|aby|abee|abgha|abghi|abga|aba|abba|nabi|nabgha|sawi|sawwi|sawili|sawwili|sawilna|soy li|swi|swili|bde|bade|3ayez|3awez|ayez|awez|bdi|sawlna|sawlina|sowli|sawly|pls|plz|please|can u (?:do|make)|mak|dir|dirli|bedd[ei]|baddi|biddi|e3mel\\S*|hat|areed|ureed';
  var XXW = '(?:chante|fais|faites|cr[eé]er?|faire|fasses?|cr[eé]ez|compose|compos[eé]|je (?:veux|voudrais)|j ai besoin|j aimerais|on veut|haz|hazme|h[aá]game|crea|cr[eé]ame|quiero|necesito|dame|ponme|produce|yap|yapar|yapsana|yapabilir|istiyorum|lazim|olustur|haz[ıi]rla|besle|buatkan|buatin|buat|bikin|bikinin|bikinkan|mau|minta|tolong|pengen|butuh|ciptakan|gawan|gawa|gumawa|igawa|gusto|pagawa|pahingi|kailangan|сделай|сделайте|создай|хочу|хотим|нужен|нужна|нужно|запиши|сочини|придумай|замути|давай|спой|забабахай|stp|svp|por favor|balance|armas|armame|h[aá]zme|hazırla\\S*|hazirla\\S*|bana\\S*|banai\\S*|baniye\\S*|undakk\\S*|tharum\\S*|venam|chahiye|chahie|chaiye|chai|kar do|kardo|बनाओ|बनाइए|बनाएं|बना|बनाकर|बनाऊ|बनाउनुहोस्|बनाइदेऊ|बनाइदेउ|बनाइदिनुहोस्|बनाइदिनुस्|बनाइदिनु|बनाउनु|चाहिए|चाहियो|चाहिन्छ|दो|दीजिए|بناو|بنا|بنادو|بنائیں|بنایے|چاہیے|چاہئے|چاہیئے|বানাও|বানিয়ে|বানান|বানাতে|চাই|দাও|তৈরি|করো|ഉണ്ടാക്കൂ|ഉണ്ടാക്കി|ഉണ്ടാക്കുക|ഉണ്ടാക്കാമോ|ഉണ്ടാക്കിത്തരൂ|വേണം|വേണമായിരുന്നു|തരൂ|തരാമോ|ചെയ്യൂ|തയ്യാറാക്കൂ)';
  var WANT = re('(?:و|ف)?(?:' + WANTW + '|' + DOW + ')|' + ENW + '|' + XXW), MAKES = re('(?:و|ف)?' + DOW + '|sawi|sawwi|sawili|sawwili|e3mel\\S*'), CAN = re('ممكن|momken|mumkin|تقدر|يمكنك|بامكانك|تستطيع|تقدري|تقدرين|يمديك|ينفع|can you|could you|peux tu|puedes|bisa');
  var ZHW = /做|写|来[一首个段]|想要|要一|创作|生成|制作|帮我|给我/;
  var LATE = new RegExp(B + '(?:و|ف)?(?:' + WANTW + '|' + DOW + ')(?:\\s+\\S+){0,4}\\s+' + PRE + '(?:راب|دريل|trap|ديجي|ريمكس|فونك|تكنو|هاوس|افرو)' + E + '|(?:want|need|make|abi)\\b.{0,30}\\b(?:rap|drill|trap|dj|remix|phonk|techno)\\b');
  /* ليس طلب أغنية جديدة */
  var VETO = [
    /(?:^|\s)(?:شو|ايش|وش|شنو|شنهو|ايه|ما هو|ما هي|يعني ايش)\s+(?:يعني|معني|الفرق|هو|هي|افضل|احسن|احلي|رايك|اسم|قصه|سالفه|اخبار)(?=\s|$)|(?:^|\s)(?:مين|منو|من هو|من هي|من الي|من اللي|من غني|كم|بكم|سعر|سعره|اسعار|تكلفه|بكام|ليش|ليه|لماذا|كيف|كيفيه|ازاي|شلون|شلونه|هل|الفرق|فرق|معني|تعريف|تاريخ|اشرح|اشرحلي|علمني|رابط|لينك|اتعلم|تعلم|تعليم|دوره|دورات|حرام|حلال|رايك|افضل|متي|وينه)(?=\s|$)/,
    /(?:^|\s)وين\s+(?:احصل|القي|الاقي|اشتري|يبيع\S*|مكان|اقرب|في|فيه|يسوون|حفل\S*)/, /(?:^|\s)(?:مثل|احسن|افضل|اشهر|اقوي|اول)\s+(?:رابر|مغني|ديجي|راب في)/,
    /(?:^|\s)(?:رقم|ارقام|احجز\S*|حجز|تاجير|ايجار|للايجار|استاجر|اجار|اشتري|شراء|ابيع|للبيع|بيع|رخيص|رخيصه|مستعمل|معدات|عده|شركه|شركات|مكتب|موظف|وظيفه|عرض سعر|ياخذ|ياخذون|تنصح\S*|تنصحون\S*|انصح\S*|رشح\S*|اقترح\S*|قائمه|بلاي ليست|ليسته|تحميل|تنزيل|حمل|حملي|نزل|نزلي|يوتيوب|سبوتيفاي|انغامي|اسمع|نسمع|يسمع|تسمع|اسمعني|كلمات اغنيه|ترجم\S*|ترجمه|لخص\S*|حلل|مقال|بحث|تقرير|كود)(?=\s|$)/,
    /(?:^|\s)شغل(?:ي|لي| لي|وا)(?=\s|$)|(?:^|\s)شغل\s+(?:راب|ديجي|اغاني|اغنيه|ريمكس|فونك|تكنو|هاوس|مهرجان)/, /(?:^|\s)ديجي و(?:سماعات|اضاءه|ليزر|شاشه)|(?:^|\s)(?:سماعات|سماعه|جهاز|اجهزه|طاوله|مكسر|كونترولر|كنترول|كورس|ميكرفون|لابتوب|برنامج|تطبيق|لعبه|موقع|قناه|زي|تيشيرت|ملابس|قبعه)\s+(?:\S+\s+)?(?:ال|لل|ل)?(?:ديجي|راب|ريمكس)/,
    /(?:^|\s)(?:شعار|لوقو|لوجو|بوستر|ملصق|تصميم|صمم\S*|صوره|صور|رسمه|ارسم\S*|خلفيه|فيديو|كليب|غلاف|اعلان مصور|بوربوينت|عرض|كويز|اختبار|اسئله|بايو|يوزر|اسم لل?ديجي|اسم رابر|بطاقه دعوه|دعوه|برنامج|جدول|خطه)(?=\s|$)/,
    /(?:^|\s)(?:بوش|جدار|للجدار|الجدار|نجار\S*|خشب|مسمار|مسامير|حفر|خربان|بطاريه|ماكيتا|بوليس|ميكانيكي|حدايد|سيراميك|حديد (?:ال)?دريل|اسنان)(?=\s|$)/, /(?:^|\s)راب\s+(?:ال)?(?:دجاج|لحم|جبن|تونه|فلافل|خضار|شاورما|بيض)|(?:^|\s)(?:وصفه|سندويش\S*|ساندويش\S*)(?=\s|$)/,
    /(?:^|\s)(?:زراع\S*|ناعم|احمر|رمل|متر|كيس|سماد|حديقه|شتلات|نباتات)(?=\s|$)|(?:^|\s)(?:لل|ال)(?:حديقه|مزرعه|زرع)(?=\s|$).*تراب|(?:^|\s)عن طريق(?=\s|$)|(?:^|\s)(?:ارخص|بارخص|سماعات(?! السياره| الموتر)|كوره|التمرير|للتمرير|تمرير|مرمي)(?=\s|$)(?!.*(?:ا?غنيه|تراك|بيت|فريق))|(?:^|\s)(?:تطبيق|برنامج|موقع|كتاب) (?:يعلم|لتعليم|تعليم|عن)|(?:^|\s)(?:تعرف(?:ون|وا)?|بتعرف(?:وا)?) (?:احد|حد|حدا|واحد|رقم|ديجي|راب|رابر)(?=\s|$)|(?:^|\s)(?:اعرف|ترخيص|تراخيص|رخصه|ضوابط|قوانين|حدا|ممنوع|مسموح|غرامه|فاتوره|عقد)(?=\s|$)/, /(?:^|\s)ريمكس\s+(?:ديجي )?(?:حق |مال |ل|لل)?اغنيه\s+(?!جديده|عن |باسم |وطني)\S|(?:^|\s)(?:ا?غنيه|شيله)\s+\S+\s+\S+\s+(?:ريمكس)\s+(?:الاصلي\S*)/,
    /^(?:اكتب|اكتبلي|اكتبي|اكتب لي|اكتبي لي|write(?: me)?)\s(?!.*(?:غن|لحن|سجل|sing|rap it|produce|music))/,
    /^(?:so |and |but |ok )*(?:who|what|whats|why|when|where|which|how|is|are|does|did|was|were)\b|\b(?:know|tell me|wonder|explain) (?:who|what|why|when|where|which|how|about)\b|\b(?:do not|don t|dont|never) (?:make|do|sing|create|want|need)\b|\b(?:of|for) .{2,40} by [a-z]+ [a-z]+$|\b(?:passing|shooting|defen[cs]ive|dribbling|warm ?up) drills?\b|\bunder \d+s?\b|\b(?:best|top|vs|versus|difference|meaning|mean|means|explain|history|learn|lessons?|tutorial|course|price|prices|cost|hire|book|booking|rent|rental|buy|sell|cheap|equipment|controller|headphones?|speakers?|software|app|website|game|quiz|poster|logo|flyer|video|image|picture|photo|thumbnail|wallpaper|button|playlist|recommend\w*|suggest\w*|list|play|download|listen|spotify|youtube|translate|summari[sz]e|essay|article|code|html|name for|names for|album cover|text|gift|foil|bubble|christmas|paper|plan|mice|mouse|rats?|cat|bear|fire|safety|vocabulary|sergeant|drill bits?|drill press|checklist|exercise|exercises|evacuation|chicken|sandwich|recipe|up the|for rent|for sale|bedroom)\b/,
    /\b(?:qui|quel|quelle|combien|comment|pourquoi|meilleure?s?|louer|acheter|prix|qui[eé]n|cu[aá]nto|c[oó]mo|qu[eé] (?:es|significa)|mejor(?:es)?|alquilar|comprar|precio|kim|ne kadar|nas[ıi]l|nedir|fiyat\S*|kirala\S*|en iyi|siapa|berapa|bagaimana|apa itu|apa arti|terbaik|sewa|harga|beli|cara|sino|magkano|paano|ano ang|pinakamagaling|rentahan|cancion de|escuchar|descargar|t[eé]l[eé]charger|[eé]couter|dengar|unduh|dinle|indir|poster\w*|logo\w*|resm[iı]|sorah?|soora)\b/,
    /पोस्टर|वेबसाइट|तस्वीर|फोटो|पेज|ऐप|پوسٹر|ویب ?سائٹ|تصویر|ایپ|পোস্টার|ওয়েবসাইট|ছবি/,
    /(?:^|\s)(?:кто|что|как|какой|какая|какие|сколько|почему|лучши\S*|цена|купить|скачать|послушать|включи|арендовать|заказать|кому)(?=\s|$)|कौन|कितन|कैसे|क्या है|क्यों|मतलब|किराए|डाउनलोड|सुनाओ|को हो|कति|कसरी|कसले|के हो|किन्न|کون|کتن|کیسے|کیا ہے|کیوں|مطلب|کرایے|کرائے|ڈاؤنلوڈ|سنا|কে\s|কত|কিভাবে|কীভাবে|কেন|মানে|ভাড়া|ডাউনলোড|শোনাও|ആരാ|എത്ര|എങ്ങനെ|എന്താ|എന്തുകൊണ്ട്|വാടക|ഡൗൺലോഡ്|谁|什么|怎么|多少|哪|吗|下载|播放|推荐|租|买|意思|歌词翻译/
  ];
  var HIS = /(?:^|\s)(?:ل|لل|من )?(?:هال|هذي ال|هذا ال|هذه ال|ال)?(?:شيلتي|قصيدتي|اغنيتي|كلماتي|شعري|ابياتي|(?:هال|هذي ال|هذا ال|هذه ال|ال)(?:شيله|قصيده|كلمات|شعر|ابيات|اغنيه))(?=\s|$)|\b(?:my|this|the) (?:song|poem|lyrics|track)\b/;
  var EVENT = '(?:ال|لل|ل)?(?:حفل|حفله|حفلات|حفلتي|حفلتنا|عرس|عرسي|عرسنا|عراس|اعراس|زواج|زواجي|ملكه|ملكتي|ملجه|خطوبه|خطوبتي|تخرج|تخرجي|مناسبه|قاعه|مطعم|فندق|يخت|شاليه|استراحه|مزرعه|بيت|بيتنا|بارتي|دبي|ابوظبي|الشارقه|العين|عجمان|راس الخيمه|الفجيره|ام القيوين|الرياض|جده|الدمام|الكويت|الدوحه|المنامه|مسقط|باجر|بكره|اليوم|الليله|الخميس|الجمعه|السبت|الاحد|الاثنين|الثلاثاء|الاربعاء)';
  var HIRE = new RegExp(B + '(?:ال)?ديجي(?:\\s+(?:محترف|زين|رخيص|شاطر|معروف|حلو|اماراتي|خليجي|قوي|بنات|نسائي|رجالي))*\\s+(?:حق|مال|في|يوم|علي|عشان|لل?|ل)?\\s*' + EVENT + '(?=\\s|$)|' + B + '(?:ديجي) (?:ي[جيشح]\\S*|عنده|جاهز|متوفر)');
  var SONGY = /(?:^|\s)(?:ال|ب|لل)?(?:ا?غنيه|ا?غاني|تراك|تراكات|شي|بيت|مقطع|مقطوعه|موسيقي|لحن|ريمكس|ميكس|مكس|زفه|شيله|شيلتي|نشيد|انترو|مقدمه|نسخه|ستايل|كلمات|beat|song|track|mix|remix|music|tune|banger|set|edit)(?=\s|$)/;
  var MOODW = '(?:خليجي|اماراتي|سعودي|كويتي|قطري|بحريني|عماني|مصري|عربي|حماسي|قوي|قويه|حزين|هادي|سريع|بطي|فخم|ثقيل|نار|راقص|رقص|حلو|جديد|رهيب|شعبي|برازيلي|عراقي|لبناني|مغربي|strong|hard|sad|dark|happy|arabic|khaleeji|beat|بيت|تراك|موسيقي|music|track|song|mix|مكس|ميكس|سريعه|حماسيه|نص ساعه)';
  var ONLY = new RegExp('^(?:(?:ا?غنيه|تراك|بيت|شيله|موسيقي|انترو|مقدمه|uk|new|hard|sad|dark|hype|short|female|male|happy|arabic|khaleeji|funny)\\s+){0,3}(?:راب|دريل|trap|ديجي|ريمكس|ميكس|مكس|فونك|تكنو|افرو|rap|drill|phonk|techno|remix|dj|هاوس|امابيانو|ريقيتون|(?:diss|دس|ديس) ?(?:track|تراك))(?:\\s+(?:راب|ديجي|ريمكس|هاوس|' + MOODW.slice(3, -1) + '))*(?:\\s+(?:عن|باسم|ل\\S{2,}|بصوت|باسمي|عل[ي] اسم|باتل|مع|فيه|with|about|for|my song)(?:\\s+\\S+){0,14})?$');
  function questionOnly(h){ return !CAN.test(h) && !WANT.test(h); }

  /* ── الصوت والجوّ واللهجة ── */
  function moodFor(h, type, was){
    if(/حزين|حزن|فراق|رثاء|مكسور|(?:^|\s)sad(?=\s|$)|triste|грустн|hüzünlü|sedih|उदास/.test(h)) return 'sad';
    if(/عيد ميلاد|هابي بيرث|ميلاد|تخرج|عرس|زواج|زفه|خطوب|ملكه|فرح|العيد|عن العيد|ضحك|يضحك|مضحك|مرح|birthday|graduation|wedding|funny|party|3ers/.test(h)) return was === 'strong' && !/ميلاد|تخرج|عرس|زواج|زفه|birthday|wedding|graduation/.test(h) ? 'strong' : 'happy';
    if(/هادي|هاديه|رايق|رايقه|هدوء|calm|chill|relax|smooth/.test(h)) return 'calm';
    if(/(?:^|\s)(?:و|ل|ب)?(?:عن )?(?:ال)?ا?حب(?=\s|$)|غزل|رومانس|حبيب|زوجتي|زوجي|love|romantic/.test(h)) return 'love';
    if(/حماس|قوي|قويه|يكسر|يفجر|يهز|يرج|نار|ثقيل|فخم|جامد|كفو|للجيم|الجيم|نهائي|بطوله|فريق|لفريق|تشجيع|الزعيم|تحدي|(?:^|\s)(?:hard|hype|strong|gym|powerful|aggressive)|7amasi|اقوي|وطني|النجاح|قوه/.test(h)) return 'strong';
    return type === 'dj' ? 'happy' : 'strong';
  }
  var DIAL = { 'اماراتي': 'ae', 'سعودي': 'sa', 'كويتي': 'kw', 'قطري': 'qa', 'بحريني': 'bh', 'عماني': 'om' };
  function dialFor(h){ var m = /(?:راب|دريل|trap|ديجي|ريمكس|فونك|تكنو|شيله|ا?غنيه)\s+(?:\S+\s+)?(اماراتي|سعودي|كويتي|قطري|بحريني|عماني)ه?(?=\s|$)/.exec(h) || /(?:بلهجه|باللهجه|بصوت|لهجه|لهجته)\s+(?:ال)?(اماراتي|سعودي|كويتي|قطري|بحريني|عماني)ه?(?=\s|$)/.exec(h); return m ? DIAL[m[1]] : ''; }
  var NOVOX = /(?:بدون|بلا|من غير|من دون)\s+(?:اي\s+)?(?:ال)?(?:غنا|غناء|صوت|كلام|كلمات|مغني|رابر|راب)(?=\s|$)|(?:^|\s)(?:اغني|برب|ارب|اراب|اسجل|بغني|بسجل|احط صوتي)\s+(?:عليه|عليها|فوقه|فوقها)|\binstrumental\b|\bno vocals\b|\bwithout vocals\b/, BEATY = /(?:^|\s)بيت\s+(?:راب|دريل|trap|ديجي)|(?:راب|دريل|trap)\s+بيت(?=\s|$)|\b(?:rap|drill|trap|dj|hard|phonk|house|techno)\s+(?:type\s+)?beats?\b/, TOLD = /(?:^|\s)(?:عن|باسم|عل[ي] اسم|كلماته|كلمات|يقول|فيه اسم|فيها|بصوت|يمدح|مدح|about|named?|lyrics|saying|sings?)(?=\s|$)/;
  /* ── ما يُفهم من كلامه عن التوزيع ── */
  var TOOLS = [['qanun', 'قانون|qanun'], ['violin', 'كمان|كمنجه|كمنجات|violin'], ['strings', 'وتريات|strings|اوركسترا|orchestra'], ['piano', 'بيانو|piano'], ['guitar', 'جيتار|غيتار|قيتار|guitar'], ['flute', 'ناي|flute'], ['rebab', 'ربابه|rebab'], ['habban', 'هبان|جربه|bagpipes?'], ['brass', 'نحاسيات|ترومبيت|بوق|trumpets?|horns?|brass'], ['sax', 'سكسفون|ساكسفون|sax(?:ophone)?'], ['choir', 'كورال|choir'], ['claps', 'تصفيق|صفقه|claps?'], ['drums', 'طبول|دفوف|دف|طبل|مرواس|مراويس'], ['bells', 'اجراس|bells?']];
  function briefOf(text){
    var h = norm(text), o = {}, neg = '(?:بدون|بلا|من غير|لا تحط|ما ابي|without|no) (?:ال)?';
    var easy = /(?:هدي|هد|خفف|نزل|قلل|نقص) (?:من )?(?:ال)?سرع/.test(h); if(!easy && re(PRE + '(?:اسرع|سريع|سريعه|سرع\\S*|تسرع\\S*|زود السرعه|زيد السرعه|faster|fast|speed it up|speed up|rapide|plus vite|accelere\\S*|r[aá]pid[oa]|h[ıi]zl[ıi]\\S*|hizlandir\\S*|cepat|dipercepat|mabilis|bilisan|быстр\\S*|побыстр\\S*|ускор\\S*|asra3|sari3|زربو|زربي|زربها|تيز|तेज|তাড়াতাড়ি|দ্রুত)').test(h) || (!easy && /快/.test(text))) o.tempo = 1; else if(easy || re(PRE + '(?:ابطا|ابطي|بطي|بطيء|بطيئه|بطيه|بطئ\\S*|خفف السرعه|slower|slow|slow it down|lent[oea]?|lentement|ralentis?|despacio|yava[sş]\\S*|pelan\\S*|lambat|mabagal|медленн\\S*|помедленн\\S*|abta2|batee2|هد[يا]? ?(?:ال)?رتم|هدي (?:ال)?سرعه|هدي السرعه|هدي الايقاع|هديها|धीमा|धीरे|ধীরে|آہستہ)').test(h) || /慢/.test(text)) o.tempo = -1;
    if(o.tempo && !/(?:^|\s)(?:خل|سو|حط|ابي|ابا|ابغ|اريد|make)\S*/.test(h) && /(?:^|\s)(?:احس\S*|طالع\S*|طلع\S*|صاير\S*|too|feels|trop|demasiado|muy|çok|cok|terlalu|masyado|слишком)(?=\s|$)|(?:سريع|بطي|بطيء)ه? (?:وايد|واجد|مره|جدا|كلش|اوي|كتير|كثير)$/.test(h) && !/اسرع|ابطا|faster|slower|شوي/.test(h)) o.tempo = -o.tempo; // «احسه بطيء وايد»: يريده أسرع
    if(!new RegExp(neg + '(?:بيس|باس|bass)').test(h) && (re(PRE + '(?:808s?|808 ?bass)').test(h) || new RegExp(B + PRE + '(?:بيس|بيسات|باس|bass)(?: \\S+)? (?:قوي|قويه|اقوي|ثقيل|اثقل|عالي|اعلي|يهز|يرج|يدق|يخبط|جامد|زياده|اكثر|يكسر)').test(h) || new RegExp(B + '(?:زود|زودي|زيد|زيدي|علي|عل|قو|قوي|رفع|ارفع|ثقل|كبر|heavier|more|harder|louder|deeper|stronger|big|heavy|hard|deep|بيس بوست) (?:\\S+ )?' + PRE + '(?:بيس|باس|bass)' + E).test(h) || /(?:بيس|باس|bass) (?:\S+ )?(?:ضعيف|خفيف|واطي|ما ينسمع|مو قوي|مب قوي|مش قوي|weak|low|quiet)|(?:weak|quiet) bass|يهز السياره|يرج السياره|يهز الموتر|يهز الدريشه|يهز الارض|يفجر السماعات|bass boost\S*|(?:plus de|m[aá]s|daha|больше|lebih|dagdagan) \S*\s?(?:bas\S*|бас\S*|bajos?)|бас\S* (?:сильнее|мощнее|громче)/.test(h) || /बास|বেস|ബാസ|低音|贝斯/.test(text) || new RegExp('^' + PRE + 'بيس|(?:حط|ابي|ضيف|add) (?:\\S+ )?(?:بيس|باس|bass)(?= |$)').test(h))) o.bass = 1;
    if(!new RegExp(neg + '(?:دروب|drop)').test(h) && (re(PRE + '(?:دروب|دروبات)').test(h) || /\b(?:big|huge|hard|massive|crazy|bigger|insane|stronger) drops?\b|\bdrops? (?:harder|bigger)\b|with a drop\b|انطلاقه قويه|انفجار|يفجر|تفجر|يكسر الدنيا|تكسر الدنيا/.test(h))) o.drop = 1;
    var w = TOOLS.filter(function(x){ return !new RegExp(neg + '(?:' + x[1] + ')' + E).test(h) && new RegExp(B + '(?:(?:مع|حط|حطي|ضيف|ضيفي|زيد|فيه|فيها|وفيه|وفيها|ابي|with|add|plus|and) (?:ال|a |an |some |صوت )?|و?بال|و)(?:' + x[1] + ')' + E).test(h); }).map(function(x){ return x[0]; }).slice(0, 3);
    if(w.length) o.with = w;
    return o;
  }

  var LOOSE = /^(?:trap|traps|808s?|remix|afro|افرو|deep house|ديب هاوس|jersey|جيرسي|old ?school|اولد ?سكول|west ?coast|ويست ?كوست|rage|drill|دريل|freestyle|(?:ال)?ميكس|مكس|كلوب|الكتروني|electronic|[eé]lectro|[eé]lectronique|electr[oó]nic[oa]|elektronik|электронн\S*)$/;
  var SONGW = /(?:^|\s)(?:ال|ب|لل)?(?:ا?غنيه|ا?غاني|تراك|بيت|موسيقي|لحن|زفه|شيله|راب|ديجي|beats?|songs?|tracks?|music|tune|banger|rap|dj|bass|ughniya|musique|chanson|morceau|son|tema|canci[oó]n|m[uú]sica|m[uü]zik|[sş]ark[ıi]\S*|ga+n[ae]|lagu|musik|трек\S*|песн\S*|музык\S*)(?=\s|$)/;
  var MOODY = new RegExp('^(?:' + MOODW.slice(3, -1) + ')$'), HUE = /^(?:khal[iy]j[iy]|7azeena?|7amasi|ظلام|حزينه|حلوه|خليجيه|خشن|لندني|فلسطيني|سوري|اردني|تونسي|جزائري|دزيري|يمني|سوداني|uk|old|new|cold|triste|dur|oscuro|bien|h[uü]z[uü]nl[uü]|sad|cool|nice)$/;
  var ABOUT = /^(?:و?عن|3an|باسم|اسمه|اسمها|حق|7ag|عشان|بصوت|على|علي|ويا|about|named?|called|sur|sobre|tentang|про|о|pour|para|con|avec|kad[ıi]n|erkek)$/;
  /** كلمة لها معنى آخر (trap، الكتروني، 808): أغنية إن كانت هي المطلوب نفسه — «دريل عن الكويت» — لا وصفًا لغيره: «متجر الكتروني»، «focus trap hook» */
  function alone(h, word){
    var a = h.split(' ').filter(Boolean), g = word.split(' '), i = -1, k; for(k = 0; k + g.length <= a.length && i < 0; k++) if(a.slice(k, k + g.length).join(' ') === word) i = k; if(i < 0) return true;
    var ok = function(x){ return !x || WANT.test(x) || CAN.test(x) || SMALL.test(x) || MOODY.test(x) || HUE.test(x) || !!genreIn(x, x); }, end = i + g.length;
    if(!ok(a[i - 1]) || /^new jersey$/.test(a[i - 1] + ' ' + a[i]) || (/^808s?$/.test(word) && !genreIn(a[i - 1] || '', a[i - 1] || '') && !MOODY.test(a[end] || ''))) return false;
    for(k = end; k < a.length && k < end + 3; k++){ if(ABOUT.test(a[k])) return true; if(k === end && !ok(a[k]) && !ABOUT.test(a[k + 1] || '')) return false; }
    return true;
  }
  var OBJ = /(?:^|\s)(?:landing|pages?|sites?|web|store|shop|portfolio|menu|dashboard|form|template|invoice|flyers?|banner|affiche|p[aá]gina|sitio|cartel|imagen|dessin|mawqe3|saf7a|صفحه|متجر|منيو|فورم|بنر)(?=\s|$)/;
  /** الطلب الجديد: null أو كطلب app-45 نفسه مع الستايل */
  function ask(text){
    var raw = String(text || '').trim(); if(!raw || raw.length > 700 || raw.split('\n').filter(function(l){ return l.trim(); }).length > 3) return null;
    if(raw.indexOf('\n') > 0 && !raw.split('\n').every(function(l){ l = norm(l); return !l || genreIn(l, l) || l.split(' ').length < 4 || /^(?:و?(?:عن|باسم|يكون|تكون|خله|خلها|فيه|فيها|بصوت|السلام|مرحبا|about|with|hi|hello))(?=\s|$)/.test(l); })) return null; // عدّة أسطر: المصنّف أدقّ
    var h = norm(raw).replace(/(?:^|\s)(?:وش|شو|ايش|شنو) رايك (?=ت|ن|ا)/, ' ').replace(/(?:^|\s)نزل(?= لي .*تاليف)/, ' سوي').replace(/(?:^|\s)هل (?=يمكن|تقدر|ممكن|بامكان|تستطيع)/, ' ').replace(/(?:^|\s)(?:(?:حق|مال|عشان|علشان|for|with) (?:ال|the |my |our |a )?|لل|ل|احطه في |نحطه في )(?:فيديو\S*|ستوري|انستا\S*|سناب\S*|تيك ?توك|يوتيوب|قناتي|ريلز|(?:\S+ )?(?:video|playlist|story|reels?|channel|tiktok|youtube))(?=\s|$)/g, ' ').trim().replace(/^(?:(?:و?عليكم|الو|اسمع|اسمعني|شوف|خوي|السلام|السلام عليكم(?: ورحمه الله(?: وبركاته)?)?|مرحبا|هلا|كيفك|كيف حالك|كيف الحال|شلونك|شخبارك|ازيك|hi|hey|hello|yo|bro|salam)\s+)+/, ''), g = genre(raw); if(!g) return null;
    var zh = /[\u4e00-\u9fff]/.test(raw), want = WANT.test(h) || (zh && ZHW.test(raw)), only = ONLY.test(h), can = CAN.test(h);
    if(!want && !only && !can && !(HIS.test(h) && /^(?:remix|ريمكس)/.test(h))) return null;
    var low = h.replace(/(?:^|\s)(?:كيف|كم) (?:حالك|الحال)(?=\s|$)/g, ' '), told = low.search(/\s(?:عن(?! طريق)|3an|on my|about|sobre|sur|tentang|про|باسم|اسمه)\s/), ruled = told < 0 ? low : low.slice(0, told);
    if(/(?:^|\s)تعلم(?=\s|$)/.test(ruled)) return null;
    for(var i = 0; i < VETO.length; i++) if(VETO[i].test(ruled)) return null;
    var ob = OBJ.exec(low), gi = low.indexOf(g.word); if(ob && gi >= 0 && ob.index < gi) return null; // «landing page for my techno club»: المطلوب صفحة
    if(LOOSE.test(g.word) && !SONGW.test(h) && !alone(low, g.word)) return null;
    if(g.type === 'drill' && /(?:^|\s)(?:about )?(?:fire|safety)|(?:حق|لل) ?(?:ال)?(?:جدار|نجاره|خشب)/.test(low)) return null;
    if(g.type === 'drill' && g.word === 'drill' && /^(?:make|create)(?: me)? an? drill (?:for|about)/.test(low)) return null; if(g.type === 'drill' && /\b(?:team|soccer|basketball|players?)\b/.test(low) && !/\b(?:song|track|beat|rap|music)\b/.test(low)) return null; // تمرين
    if(g.type === 'trap' && g.word === 'trap' && /تراب/.test(flat(raw)) === false && /^(?:make|create|need|i need)(?: me)? an? trap for/.test(low)) return null;
    if(g.type === 'dj' && /^(?:ديجي|dj)$/.test(g.word) && !MAKES.test(h) && (HIRE.test(low) || /\bdj (?:for|at|in|to (?:play|come))\b/.test(low)) && !SONGY.test(ruled)) return null; // «ابي دي جي حق العرس»: قد يحجز رجلًا — المساعد يعرض الاثنين
    if(/(?:^|\s)جهز/.test(h) && HIRE.test(low) && !SONGY.test(ruled)) return null;
    if(g.type === 'dj' && g.word === 'هاوس' && /(?:^|\s)(?:ايجار|غرف|غرفه|كيبر)(?=\s|$)/.test(low)) return null;
    var w = K.made({ topic: raw }, raw), none = NOVOX.test(h) || (BEATY.test(h) && !TOLD.test(h));
    w.type = g.type; w.style = g.style; w.mood = moodFor(h, g.type, w.mood); if(!w.dial) w.dial = dialFor(h); w.voice = none ? 'none' : /صوت (?:حرمه|بنت|نسائي|بنيه|بنوته)|\bfemale\b|\bgirl\b/.test(h) ? 'female' : w.voice;
    if(none) w.topic = '';
    var said = /(?:[:：]\s*|["“«](?=[^"”»]{15,}["”»]\s*$))(\S[^]{14,})$/.exec(raw); if(said && !none && /(?:هذي|هذا|هال|الكلام|الكلمات|كلماتي|كلامي|\bmy (?:lyrics|words|bars|verse)\b|\bthis\b|\bthese\b)/.test(norm(raw.slice(0, said.index)))){ w.lyrics = S.cleanWords(said[1]); w.topic = ''; w.ref = false; } // «turn this into a rap: …»
    if(!w.lyrics && !TOLD.test(h) && HIS.test(h)){ w.topic = ''; w.ref = true; } // «ريمكس لشيلتي»: كلماته هو، وإن لم تكن هنا فتحت البطاقة ليلصقها
    return Object.assign(w, briefOf(raw), { wish: raw.slice(0, 400) });
  }

  /* ── «خلها أسرع» تحت بطاقة ── */
  var IT = re('(?:و|ف)?(?:هدي|هد|خفف|قلل|بدون|خله|خلها|خليه|خليها|خلوها|خل|خلي|خليهم|سوه|سوها|سويه|سويها|سولها|سولي|سوي|حوله|حولها|حوليها|اقلبها|اقلبه|قلبها|حطه|حطها|حط|حطلي|حطي|ضيف|ضيفي|ضيفلي|زود|زودي|زوده|زيد|زيدي|زيده|علي|قوي|قو|شيل|رفع|ارفع|ثقل|سرع|سرعها|سرعه|سرعيها|سرعوها|بطئها|بطها|هدها|هديها|نقص|نفسها|نفسه|نفس|ابيه|ابيها|اباها|اباه|ابغاه|ابغاها|اريدها|اريده|ابي|ابا|ابغي|ابغا|اريد|نبيها|نبغاها|عايزها|عاوزها|بديها|بدي|عايز|غيره|غيرها|غيريها|بدلها|ياها|ياه|جرب|جربها|make it|make this|turn it|turn this|change it|add|more|less|give it|same|i want it|switch it|do it|speed|slow|louder|needs?|put|اعملها|اعمليها|اعمله|بغيتها|بغيته|غير|غيري|make the|mets|hazla|fais la|[5k]h?all?i?ha|khalha|khaliha|khalliha|khaleha|sawha|sawwiha|zeed|zid|zawed|abeeha|abiha)');
  var STREET = /(?:عيال|اولاد) (?:ال)?(?:شوارع|شارع|فريج|حاره)|street|gangsta|عصابات/, HARDER = /(?:^|\s)(?:اقوي|اقوى|اثقل|اعنف|احمس|احمي|حماس اكثر|حماسيه اكثر|harder|stronger|heavier|يكسر الدنيا|تكسر الدنيا)(?=\s|$)/, FILL = /(?:^|\s)(?:للديسكو|ديسكو|للسهرات|للنوادي|للكلوب|للحفله|يرقص|ترقص|راقصه?|للرقص|disco|clubby|danceable)(?=\s|$)/;
  var HER = /(?:^|\s)(?:خله|خلها|خليه|خليها|سوه|سوها|سويه|سويها|حوله|حولها|اقلبه|اقلبها|حطه|حطها|ابيه|ابيها|اباه|اباها|ابغاه|ابغاها|اريده|اريدها|نبيها|نبغاها|عايزها|عاوزها|غيرها|غيره|(?:make|turn|change|switch|do) (?:it|this))(?=\s|$)/;
  var SMALL = /^(?:و|ف)?(?:ال|بال|ب|لل|ل)?(?:ليا|lia|liya|شوي|شويه|شوية|اكثر|اكتر|اقل|زياده|بعد|كمان|ثاني|ثانيه|ثانيا|مره|مرتين|وايد|واجد|كلش|جدا|اوي|قوي|لو|سمحت|تكفي|بليز|please|pls|بس|لكن|طيب|الحين|فيها|فيه|عليها|عليه|معها|لها|له|لي|الي|من|هي|هو|هذي|هذا|مع|في|علي|صوت|صوته|يغني|تغني|اللي|واحد|وين|وينه|ياه|ياها|كده|كذا|جذي|هيك|هالقد|يهز|يرج|يدق|السياره|الموتر|السماعات|ضيف|ريال|خشن|بنت|صبيه|sesi|sesle|olsun|voix|voz|suara|sing|instead|ستايل|اسلوب|نسخه|كلمات|كلماتها|كلماتي|نفس|نفسها|اغنيه|شيله|ايقاع|ايقاعها|ايقاعه|لحن|سرعه|سرعتها|بيس|باس|bass|دروب|drop|موسيقي|ممكن|تقدر|اذا|احسها|احسه|the|a|an|it|its|this|that|to|into|in|with|and|but|as|of|for|me|my|more|less|much|bit|little|version|style|song|lyrics|words|track|beat|same|can|you|could|now|voice|vocals?|tempo|same|bass|شكل|خلها|تكون|يكون|تصير|يصير|اعلي|عالي|ثقيل|اثقل|زود|عندك|احسه|احسها|احس|الرتم|رتم|بدل|بدال|الريال|الرجال|رجال|احسن|افضل|ضعيف|خفيف|ما|نلحق|الكلام|زفه|عرس|لستايل|السرعه|avec|une|voix|de|du|في|стиле|в|на|يناسب|تناسب|العرس|شي|shay|زيدلي|ابغيها|ابغي|النص|بالنص|البيت|شب|bigger|instrumental|only|girl|femme|homme|mujer|hombre|basses|daha|erkek|kad[ıi]n|ponle|5aleha|عايزه|عايزها|needs?|bir|un|una|sad|sadder|happy|happier|calm|calmer|اهدي|اهدا|female|male|con|a girl|make|turn|change|switch|give|i|want|down|up|actually|better|feels|too|bro|mas|m[aá]s|por|favor|plus|un|peu|stp|biraz|lebih|tolong|aja|jadi|ganti|dong|чуть|пожалуиста|пожалуйста|сделаи|сделай|shway|shwai|tkfa|la|el|le)$/;
  function up(){ // بطاقة أغنية هي آخر ما في المحادثة (أو تحتها بطاقة غلافها وفيديوها)
    var ms = (getCurrent() || {}).messages || [], a = ms[ms.length - 1], ed = window.__chatEditRequest; if(ed || !a || a.role !== 'assistant' || !a.cards || a.cards.kind !== 'song') return null;
    var c = a.cards.song, n = 0; if(c && c.v && !c.pic) return null; /* «أسرع» تحت بطاقة الفيديو: للفيديو */ while(c && n++ < 4 && (c.v || c.state === 'done') && c.from && K.find(c.from)) c = K.find(c.from);
    return c && !c.v && !c.own && c.state !== 'writing' ? c : null;
  }
  /** loose: لم يفهمها أحد غيره — يُقبل تغيير الصوت وحده */
  function restyle(text, loose){
    var voiceOff = false;
    var raw = String(text || '').trim(), c, h; if(!raw || raw.length > 110 || raw.indexOf('\n') >= 0 || !(c = up())) return null;
    h = norm(raw).replace(/^(?:لا|لأ|no|nah)\s+(?!ت)/, ''); if((/[؟?]\s*$/.test(raw) && !CAN.test(h)) || /(?:^|\s)(?:عن|about|غلاف|صوره|فيديو|كلمات جديده|كلمات ثانيه|(?:ا?غنيه|شيله|وحده) (?:ثاني\S*|جديد\S*|اخري)|(?:another|new) (?:song|one)|ليش|كيف|شو|وش|ايش|why|how|what|video|cover|louder please)(?=\s|$)/.test(h)) return null;
    for(var i = 0; i < VETO.length; i++) if(VETO[i].test(h) && !/(?:^|\s)(?:للسياره)(?=\s|$)/.test(h)) return null;
    if(/(?:^|\s)(?:شيل|احذف|بدون) (?:ال)?(?:صوت|غنا|غناء|كلام|مغني)(?=\s|$)|no vocals|instrumental/.test(h)) voiceOff = true;
    var g = genre(raw.replace(/^\s*(?:لا|لأ|no)[\s،,]+(?!ت)/i, '')), b = briefOf(raw), hue = STREET.test(h) ? 'street' : HARDER.test(h) ? 'hard' : FILL.test(h) ? 'club' : '', voice = voiceOff || NOVOX.test(h) ? 'none' : /(?:^|\s)[بل]?(?:صوت )?(?:بنت|بنات|حرمه|نسائي|انثوي|صبيه|شابه|مراه|امراه|مطربه|female|girl|woman|femme|mujer|femenina|kad[ıi]n|женск\S*|cewek|perempuan|wanita|babae)(?=\s|$)/.test(h) || /女声|女生|लड़की|महिला|لڑکی|عورت|মেয়ে|পেണ്|പെൺ|സ്ത്രീ|केटी|महिलाको/.test(raw) ? 'female' : /(?:^|\s)(?:ب?صوت |(?:ال)?صوت ل)(?:رجال|رجل|ريال|ولد|شاب|خشن|شب|رجالي)(?=\s|$)|(?:^|\s)صوته خشن|(?:^|\s)(?:erkek|homme|hombre|masculina|мужск\S*|cowok|pria|laki|lalaki)(?=\s|$)|\b(?:male|man s|guy) (?:voice|vocals?)\b|\bvoice (?:to )?male\b|\ba (?:guy|man) sing/.test(h) || /男声|男生|लड़के|पुरुष|لڑکے|مرد|ছেলে|ആൺ|പുരുഷ/.test(raw) ? 'male' : /(?:^|\s)ب?(?:مجموعه|كورال|جماعي|جماعيه|group|choir)(?=\s|$)/.test(h) ? 'group' : '';
    if(!g && !hue && /(?:يناسب|تناسب|تصلح|يصلح|ستايل|لستايل|حق|مال|for|fit\S*)(?: the| a)? (?:ال|لل|ل)?(?:عرس|زواج|زفه|wedding)|(?:لل|ل)(?:عرس|زفه|زواج)/.test(h)) g = { type: 'dj', style: 'wedding' };
    var md = /(?:^|\s)sad(?:der)?(?=\s|$)/.test(h) ? 'sad' : /(?:^|\s)happ(?:y|ier)(?=\s|$)/.test(h) ? 'happy' : /(?:^|\s)(?:calm(?:er)?|اهدي|اهدا)(?=\s|$)/.test(h) ? 'calm' : '';
    if(!/^(?:rap|trap|drill|dj)$/.test(c.type) && !g && !hue && !b.tempo && !b.bass && !b.drop) delete b.with; // «لحنها بالبيانو»: لكاشف app-45
    if(!g && !hue && !voice && !md && !Object.keys(b).length) return null;
    if(md && !IT.test(h)) return null;
    if(!IT.test(h) && h.split(' ').length > 7) return null;
    var left = h.replace(STREET, ' ').replace(HARDER, ' ').replace(FILL, ' ').split(' ').filter(function(x){ return x && !IT.test(x) && !SMALL.test(x) && !genreIn(x, x) && !Object.keys(briefOf('مع ' + x)).length && !STREET.test(x) && !HARDER.test(x) && !FILL.test(x) && !new RegExp('^(?:' + MOODW.slice(3, -1) + ')$').test(x); }); if(!g && /[\u0400-\u04ff\u0900-\u0dff\u4e00-\u9fff]/.test(raw) && !/कर|बना|बढ़|बास|आवा[जज़]|গলা|কণ্ঠ|কর|বানা|ശബ്ദ|ആക്ക|ാക്ക|сделай|голос|песн|ритм|добав|быстрее|медленнее|声|歌|[一]?点(?!帮)|节奏/.test(raw)) return null;
    if(left.length > (HER.test(h) && !/\b(?:make|turn|change|switch|do) this (?!(?:song|track|beat|one|more|less|a|into|faster|slower|harder)\b)/.test(h) ? 4 : /[\u0600-\u06ff]/.test(raw) || /[a-z]/i.test(raw) ? 0 : 6)) return null; // «سوي راب باسم علياء»: أغنية جديدة
    if(!g && !hue && voice && !Object.keys(b).length && (!IT.test(h) && /[\u0600-\u06ff]/.test(raw) || (voice === 'none' && !IT.test(h) && !/^instrumental/.test(h)))) return null; // «انا بنت»: ليست طلبًا
    if(!loose && !g && !hue && voice && !Object.keys(b).length) return null; // تغيير الصوت وحده: لكاشف app-45 أوّلًا
    var type = g ? g.type : c.type, beat = /^(?:rap|trap|drill|dj)$/.test(type); if(!beat && !md && !(b.tempo && !b.bass && !b.drop && !hue) && !(voice && !hue && !Object.keys(b).length)){ if(hue === 'street') type = 'rap'; else type = b.bass || b.drop || hue ? (type === 'shela' ? 'dj' : hue === 'hard' && !b.bass && !b.drop ? type : 'dj') : type; }
    if(hue === 'street' && !g) type = c.type === 'drill' ? 'drill' : 'rap';
    if(hue === 'club' && !g) type = 'dj';
    var still = type === c.type, style = g ? g.style : hue === 'club' ? 'club' : still ? c.style || '' : c.type === 'shela' ? 'sheila' : '';
    if(hue === 'hard') b.bass = b.bass || 1;
    if(type === 'nasheed' && voice === 'none') return null;
    var au = c.auto && c.auto.type === c.type ? c.auto : {}, had = {}; if(still){ ['tempo', 'bass', 'drop', 'with'].forEach(function(k){ had[k] = k in c ? c[k] : au[k]; }); if(!style && au.style && !g && !hue) style = au.style; } var w = { lyrics: c.lyrics || '', topic: c.lyrics ? '' : c.topic || '', ref: false, type: type, voice: voice || K.sung(c), mood: hue === 'hard' || hue === 'street' ? 'strong' : md || c.mood || 'happy', oud: !!c.oud && c.type !== 'nasheed', solo: false, dial: c.dial || '', style: style };
    ['tempo', 'bass', 'drop', 'with'].forEach(function(k){ var v = b[k] || had[k]; if(v) w[k] = v; });
    var off = '(?:خفف|قلل|نقص|شيل|بدون|بلا|من غير|less|no|without) (?:ال)?'; if(new RegExp(off + '(?:بيس|باس|bass)').test(h)) w.bass = 0; if(new RegExp(off + '(?:دروب|drop)').test(h)) w.drop = 0;
    if(w.with){ w.with = w.with.filter(function(x){ return !TOOLS.some(function(y){ return y[0] === x && new RegExp(off + '(?:' + y[1] + ')' + E).test(h); }); }); }
    return w;
  }
  /** بعد أن فهم كاشف app-45 الطلب: الستايل والسرعة من سطر طلبه لا من كلماته */
  function brief(want, text){
    if(!want || !/^(?:rap|trap|drill|dj|gulf|pop|shela|ad)$/.test(want.type)) return want;
    var line = String(text || ''); if(want.lyrics) line = line.split('\n').filter(function(l){ l = l.trim(); return l && want.lyrics.indexOf(l) < 0; }).join('\n'); if(line.length > 700) line = line.slice(0, 700);
    var g = want.voice === 'none' && !line ? null : genre(line), beat = /^(?:rap|trap|drill|dj)$/.test(want.type);
    if(g && !beat && want.type !== 'shela') { want.type = g.type; beat = true; if(want.topic) want.mood = moodFor(norm(line), g.type, want.mood); } // «سوي اغنية فونك» كانت خليجيّة
    if(!beat) return want;
    if(g && !want.style && (g.type === want.type || (g.type === 'dj' && want.type !== 'dj' && g.style))) want.style = g.style; if(g && g.style && /^(?:phonk|afro)$/.test(g.style) && want.type === 'rap') want.style = g.style;
    var b = briefOf(line); Object.keys(b).forEach(function(k){ if(!want[k]) want[k] = b[k]; });
    if(!want.wish) want.wish = line.slice(0, 400);
    if(want.mood === 'strong' && !want.lyrics && /بيرث|birthday|عيد ميلاد/.test(norm(line))) want.mood = 'happy';
    if(want.topic && !want.lyrics){ var h = norm(line); if(/(?:ولدي|اخوي|خويي|صديقي|ابوي|عمي|خالي|باسم|اسمه|عن) سعيد/.test(h) || want.mood === 'happy') want.mood = moodFor(h.replace(/سعيد/g, ' '), want.type, want.mood); if(!want.dial) want.dial = dialFor(h); }
    if(want.lyrics && !want.style){ var was = up(); if(was && was.lyrics === want.lyrics && was.type === want.type) ['style', 'tempo', 'bass', 'drop', 'with'].forEach(function(k){ if(was[k] && !(k in want)) want[k] = was[k]; }); } // «ابيها بصوت بنت»: ستايلها يبقى
    return want;
  }

  /* ───── المصنّف ───── */
  var NET = /اغاني|اغني(?!اء)|اغنو|(?<![ء-ي])[وف]?غني(?![اء])|غنوه|غناء|يغن|تغن|(?<![ء-ي])(?:و|ف)?(?:ال|بال|لل|ب|ل|ع)?(?:راب|رابر|تراب)(?![ء-ي])|درل|دريل|(?<![ء-ي])(?:ال|لل|ب|ل)?دي ?جي(?![ء-ي])|ديجي|ريم[ي]?كس|بيس(?![\u0600-\u06ff])|تراك|مهرجان|شيل[هات]|نشيد|اناشيد|انشوده|زفه|زفات|(?<!ا)لحن|موال|موسيق|يرقص|ترقص|فري ?ستايل|كلوب|فونك|تكنو|هاوس|يكسر الدنيا|يحرك الناس|تولع|يولع|يهز(?![ء-ي])|يرج(?![ء-ي])|808|\b(?:songs?|sing(?:er|ing|s)?|rap(?:s|per|ping)?|trap|drill|djs?|edm|remix|(?<!heart )beats?(?! fast)|(?<!to |i |and |please )tracks?(?! (?:my|your|the|order|down))|diss|bars|banger|freestyle|music|tunes?|anthem|jingle|club|phonk|techno|house (?:music|mix|track|beat))\b|\b(?:ughniya|aghani|chanson|chante|musique|canci[oó]n|canta|m[uú]sica|[sş]ark[ıi]|m[uü]zik|lagu|nyanyi|musik|kanta|awit|tugtog)\w*|песн|спой|рэп|реп(?![а-я])|трек|музык|бит(?![а-я])|диджей|ремикс|गान|गीत|रैप|र्‍याप|र्याप|डीजे|संगीत|گان|گیت|ریپ|موسیق|গান|র‍্যাপ|র্যাপ|ডিজে|പാട്ട|റാപ്പ|ഗാന|ഡിജെ|歌|说唱|舞曲|音乐|饶舌|嘻哈/iu;
  var ENUM = { type: /^(?:gulf|shela|nasheed|rap|trap|drill|dj|kids|pop|ad)$/, voice: /^(?:male|female|group|none)$/, mood: /^(?:happy|calm|love|sad|strong)$/, dial: /^(?:ae|sa|kw|qa|bh|om)$/, style: /^[a-z]{2,12}$/ };
  function put(want, r){ Object.keys(ENUM).forEach(function(k){ if(ENUM[k].test(String(r[k] || ''))) want[k] = String(r[k]); }); if(want.type === 'nasheed' && want.voice === 'none') want.voice = 'male'; return want; }
  function numbered(text){
    var l = String(text).split('\n'), n = l.length, keep = function(i){ return n <= 40 || i < 15 || i >= n - 15; };
    return l.map(function(x, i){ return keep(i) ? (i + 1) + '| ' + x.slice(0, 160) : ''; }).filter(Boolean).join('\n');
  }
  async function classify(text){
    try{
      var r = await fetch('/api/tools?action=song-intent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(2500), body: JSON.stringify({ token: K.token(), text: numbered(text), n: String(text).split('\n').length, card: !!up(), above: !!K.lastWords(getCurrent()) }) }), d = r.ok ? await K.json(r) : null;
      return d && d.lane === 'song' ? d : null;
    }catch(e){ return null; /* guard-ok — تعذّر أو مهلة: الرسالة تمضي للمساعد كما كانت */ }
  }
  /** ما فات الكاشف وفيه كلمة غناء. true = فُتحت بطاقة؛ وأيّ تعذّر = false فيمضي الكلام للمساعد */
  async function mind(text){
    window.__omranTyped = '';
    var k = String(text || '').trim(), box = $('#prompt'); if(!k || !K.missed(k) || !K.token() || window.__chatEditRequest || !(NET.test(flat(k)) || NET.test(k))) return false;
    if(typeof pendingAttachments !== 'undefined' && pendingAttachments.length) return false;
    var id = state.currentId, was = box ? String(box.value || '') : '', r = await classify(text), now = box ? String(box.value || '') : ''; if(now !== was) window.__omranTyped = now.indexOf(was) === 0 ? now.slice(was.length).trim() : now; // ما كتبه أثناء الانتظار لا يُمسح
    if(!r || state.currentId !== id || (box && String(box.value || '') !== was)) return false; // غيّر المحادثة أو نصّه أثناء الانتظار
    var L = String(text).split('\n'), want = K.made({ topic: k }, k), a = +r.from, b = +r.to;
    if(r.source === 'lines' && a >= 1 && b >= a && b <= L.length){ want.lyrics = S.cleanWords(L.slice(a - 1, b).join('\n')); want.topic = ''; }
    else if(r.source === 'above'){ want.ref = true; want.topic = ''; }
    put(want, r); if(want.voice === 'none' && !want.lyrics) want.topic = ''; Object.assign(want, briefOf(k)); want.wish = k.slice(0, 400);
    K.forgive(k); if(K.place(want, text)) return true;
    K.miss(k); return false;
  }
  window.omranSongMind = mind;

  /* ───── [[SONG: …]] آخر سطر في ردّ المساعد ───── */
  var MARK = /(?:(?:^|\s)[>*_`-]+[ \t]*|[ \t\n]+)?\[\[SONG:?([^\]\n]*)\]\][*_`.]*/i; // ولو كتبها المساعد في وسط السطر
  /* «The song card is right below» سطر من المساعد لا من الكلمات */
  var CARDY = /\bcards?\b|tarjeta|\bcarte\b|карточк|\bkart[ıiu]?\b|कार्ड|کارڈ|কার্ড|കാർഡ|卡片|بطاق[ةه]/i;
  var NEARBY = /song|below|above|under|أغني|اغني|تحت|فوق|جاهز|canci|chanson|dessous|abajo|песн|ниже|şarkı|aşağı|lagu|गान|गीत|नीचे|گان|نیچے|গান|നিচে|നിച|പാട്ട|歌|下/i;
  function bare(t){ return String(t || '').split(/\n[ \t]*\n/).map(function(b){ var l = b.split('\n'); var its = function(x){ return CARDY.test(x) && NEARBY.test(x); }; while(l.length && its(l[0])) l.shift(); while(l.length && its(l[l.length - 1])) l.pop(); return l.join('\n'); }).filter(function(b){ return b.trim(); }).join('\n\n'); }
  function marker(text){
    var s = String(text || '').replace(/```\w*\s*(\[\[SONG:[^\]\n]*\]\])\s*```/gi, '$1'), m = MARK.exec(s); if(!m || (s.slice(0, m.index).match(/```/g) || []).length % 2) return null;
    var o = {}; m[1].split('|').forEach(function(p){ var kv = p.split('='); if(kv.length === 2) o[kv[0].trim().toLowerCase()] = kv[1].trim().toLowerCase(); });
    return { text: s.replace(new RegExp(MARK.source, 'gi'), '').replace(/\n{3,}/g, '\n\n').trim(), got: o };
  }
  /** ردّ فيه العلامة: البطاقة تحته. k: رسالته هو (الفكرة منها)، his: طلبه إن كان فيه كلمات، words=above: كلمات فوق في المحادثة */
  function landed(m, k, his, p){
    var all = (p && p.messages) || []; if(!his && m.got.words !== 'above' && k.length < 25) for(var i = all.length - 3; i >= 0 && i >= all.length - 9; i--){ var o = all[i], q = o && o.role === 'user' && typeof o.content === 'string' ? o.content.trim() : ''; if(o && o.cards && o.cards.kind === 'song') break; if(q.length > k.length){ k = q + '\n' + k; break; } } // «نعم» بعد سؤال المساعد: الفكرة في رسالته قبلها
    var w = his || K.made({ topic: k.slice(0, 600) }, k); put(w, m.got);
    if(!his && m.got.words === 'above'){ var ms = (p && p.messages) || [], mine = ms[ms.length - 1], l = K.lastWords(p); if(l && mine && String(mine.content || '').replace(/\s+/g, ' ').indexOf(l.replace(/\s+/g, ' ').slice(0, 40)) >= 0) l = bare(l); if(l){ w.lyrics = l; w.topic = ''; } }
    if(w.voice === 'none' && !w.lyrics) w.topic = '';
    w = brief(w, k); var was = ((p && p.messages) || []).map(function(x){ return x && x.cards && x.cards.kind === 'song' && x.cards.song; }).filter(function(c){ return c && w.lyrics && c.lyrics === w.lyrics && c.type === w.type; }).pop();
    if(was) ['style', 'tempo', 'bass', 'drop', 'with', 'dial', 'oud'].forEach(function(x){ if(was[x] && !w[x]) w[x] = was[x]; });
    return w;
  }

  /* ───── صفوف البطاقة ───── */
  var NAME = { boombap: ['بوم باب', 'Boom bap'], westcoast: ['ويست كوست', 'West Coast'], afro: ['أفرو', 'Afro'], jersey: ['جيرسي', 'Jersey'], phonk: ['فونك', 'Phonk'], rage: ['ريج', 'Rage'], sheila: ['شيلة ريمكس', 'Sheila remix'], malaya: ['معلاية', 'Malayah'], liwa: ['ليوا', 'Liwa'], khobaiti: ['خبيتي', 'Khobaiti'], techno: ['تكنو', 'Techno'], house: ['هاوس', 'House'], festival: ['EDM', 'EDM'], hard: ['هارد تكنو', 'Hard techno'], amapiano: ['أمابيانو', 'Amapiano'], reggaeton: ['ريقيتون', 'Reggaeton'] };
  var LISTS = { rap: ['hard', 'khaleeji', 'melodic', 'boombap', 'phonk', 'afro', 'westcoast', 'jersey', 'rage', 'soft'], dj: ['club', 'wedding', 'shaabi', 'sheila', 'house', 'afro', 'phonk', 'techno', 'festival', 'hard', 'malaya', 'liwa', 'khobaiti', 'reggaeton', 'amapiano', 'voices'] };
  function nameOf(type, id){
    if(id === 'hard' && type === 'rap') return tt('songMStrong'); if(id === 'soft') return tt('songMCalm');
    var n = NAME[id]; return n ? n[typeof lang === 'string' && lang !== 'ar' ? 1 : 0] : tt('songS' + id.charAt(0).toUpperCase() + id.slice(1));
  }
  function rows(box, id, type){
    box.textContent = '';
    var c = K.find(id), beat = /^(?:rap|trap|drill|dj)$/.test(type); if(!c || (!beat && !c.tempo)) return; // أغنية خليجيّة طلبها «أسرع»: يظهر اختياره فيُلغيه
    if(LISTS[type]){
      if(c.style && LISTS[type].indexOf(c.style) < 0) K.patch(id, { style: '' });
      K.chips(box, K.find(id), 'style', [['', '✨ ' + tt('songStyleAuto')]].concat(LISTS[type].map(function(x){ return [x, nameOf(type, x)]; })), tt('songStyle'));
      var line = box.children[box.children.length - 1]; line.className += ' omSgSlide'; for(var i = 0; i < line.children.length; i++) if(line.children[i].getAttribute('aria-pressed') === 'true' && i > 3) line.appendChild && slideTo(line, line.children[i]);
    }
    box.appendChild(el('div', 'omSgS', tt('songPower'))); var r = el('div', 'omSgRow'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', tt('songPower'));
    [['tempo', -1, '🐢 ', 'songSlow'], ['tempo', 1, '⚡ ', 'songFast'], ['bass', 1, '🔊 ', 'songBass'], ['drop', 1, '💥 ', 'songDrop']].slice(0, beat ? 4 : 2).forEach(function(x){
      var b = el('button', 'omSgChip', x[2] + tt(x[3])); b.type = 'button'; b.setAttribute('aria-pressed', String((K.find(id) || c)[x[0]] === x[1])); b.__k = x;
      b.addEventListener('click', function(ev){ ev.stopPropagation(); var o = {}, now = K.find(id) || c; o[x[0]] = now[x[0]] === x[1] ? 0 : x[1]; K.patch(id, o); K.persist(); now = K.find(id) || c; for(var j = 0; j < r.children.length; j++){ var q = r.children[j]; q.setAttribute('aria-pressed', String(now[q.__k[0]] === q.__k[1])); } });
      r.appendChild(b);
    });
    box.appendChild(r);
  }
  function slideTo(line, b){ setTimeout(function(){ try{ if(line.isConnected && b.offsetLeft != null && line.scrollTo) line.scrollLeft += b.getBoundingClientRect().left - line.getBoundingClientRect().left - 40; }catch(e){ __swallow(e, 'song:slide'); } }, 60); }
  /** ما يُرسل للخادم من البطاقة */
  function fields(c){ if(!/^(?:rap|trap|drill|dj)$/.test(c.type)) return c.tempo ? { tempo: c.tempo } : {}; var o = {}, a = c.auto && c.auto.type === c.type ? c.auto : {}; ['style', 'tempo', 'bass', 'drop', 'with'].forEach(function(k){ var v = c[k] || (k in c ? 0 : a[k]); if(v) o[k] = v; else if(c[k] === 0) o[k] = 0; }); if(!o.style && a.style) o.style = a.style; if(c.wish && !c.style) o.wish = c.wish; return o; }
  S.mind = { bare: bare, ask: ask, restyle: restyle, brief: brief, briefOf: briefOf, genre: genre, marker: marker, landed: landed, rows: rows, fields: fields, mind: mind, LISTS: LISTS };
})();
