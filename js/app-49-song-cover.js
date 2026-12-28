/* ───────── v-song-cover: «غلاف باسم الأغنية» (المالك ٢٨ ديسمبر ٢٠٢٦: «ابن الأغنية الكاملة مع الغلاف») ─────────
 * زرّ في بطاقة الأغنية الجاهزة (app-45)، أو «سوّ غلاف للأغنية»، أو «سوّ راب عن … مع غلاف» ← بطاقة (kind song · v:1 · pic:1):
 *   cform   اسم الأغنية كما سيُكتب، وزرّ عليه السعر — الخصم بضغطته وحدها.
 *   cwork   محرّك الصور القائم وبسعره القائم (maha-image) لصورة بلا أيّ كتابة. معها رقم حجز: صورة لم تصل تُردّ نقاطها وحدها (image-hold).
 *   cdone   الاسم يُكتب هنا فوق الصورة (canvas): حادّ بأيّ لغة، ويُغيَّر مجّانًا. تنزيل، مشاركة، «فيديو بالغلاف» (app-46، بلا خصم)، وغلاف ثانٍ بسعره.
 * الصورة بلا الاسم في IndexedDB على الجهاز (song-<id>-bg)؛ لا بايتات في المحادثة. ١٤ لغة بمفاتيح songCover*. */
(function(){
  'use strict';
  var S = window.__omranSong; if(!S || !S.kit || !S.video) return;
  var K = S.kit, V = S.video, el = K.el, btn = K.btn, tt = K.tt, find = K.find, set = K.set, patch = K.patch;
  var SIDE = 1600, MAX_NAME = 60, live = {}, bg = {}, urls = {}, turn = {};
  /* المالك: «لا تحط الغلافات الي ارسلتها» — لا مشهد هنا يشبهها (نصب متشقّق، برق، طفل بفانوس) */
  /* مشهد كلّ نوع حين لم يصف الخادم مشهدًا من الكلمات (عزف بلا غناء، مقطعه هو) */
  var SCENE = {
    gulf: 'an ornate oud resting on a carpet beside a brass coffee pot in a desert camp at dusk', shela: 'an Arabian horse galloping across golden dunes at sunset', nasheed: 'a calm night sky full of stars over quiet mountains',
    rap: 'a vintage microphone in front of a glowing Gulf city skyline at night', trap: 'a black sports car on a wet neon street at night with drifting smoke', drill: 'a black motorcycle parked under a single street lamp in heavy rain',
    dj: 'a glowing turntable throwing beams of coloured light into the dark', kids: 'a cheerful paper boat sailing on fluffy clouds under a rainbow', pop: 'a glowing heart-shaped balloon floating over a pastel city at sunset', ad: 'a bright gift box bursting with golden light' };
  var LOOK = { gulf: 'warm cinematic light', shela: 'epic golden-hour light, dust in the air', nasheed: 'serene soft light', rap: 'gritty cinematic night look, dramatic rim light, film grain', trap: 'dark moody neon look, smoke, dramatic rim light', drill: 'cold blue night light, wet reflections, hard dramatic light', dj: 'vivid neon club light', kids: 'colourful playful 3D illustration', pop: 'modern dreamy colour light', ad: 'bright clean studio light' };
  var MOOD = { happy: 'joyful', calm: 'calm', love: 'tender', sad: 'melancholic', strong: 'powerful' };

  function cost(){ return Number(window.__omranCosts && window.__omranCosts.image) || 0; }
  function priced(k){ return K.isOwner() || !cost() ? tt(k) : tt(k) + ' — ' + K.fill(tt('songPts'), { n: cost() }); }
  function nameOf(c){ return String(c.title || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME); }
  function fileOf(c){ return (nameOf(c).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || 'om ai') + '.jpg'; }
  var ROUTE = /\b[48]\s?k\b|high[- ]?res|\bprint(?:ed|s|able)?\b|quality|\bhd\b|landscape|banner|widescreen|\d\s*[:x]\s*\d|thumbnail|story|wallpaper|reels|tiktok|shorts|logo|\btexts?\b|\bwords?\b|\bwrit|label|icon|\bui\b|screen|interface|\bapp\b|menu|typograph|lettering|\bletters?\b|caption|["“”«»]/i;
  function promptOf(c){
    var ty = SCENE[c.type] ? c.type : 'pop', art = String(c.art || '').replace(/[^\x20-\x7e]+/g, ' ').replace(/[.\s]+$/, '').slice(0, 300);
    art = art.replace(/\blandscapes?\b/gi, 'scenery').replace(/\biconic\b/gi, 'famous').replace(/\bhigh[- ]?res(?:olution)?\b|\b[48]k\b/gi, 'detailed'); if(ROUTE.test(art)) art = ''; // كلمة منها تغيّر السعر أو المقاس أو المحرّك (maha-image)
    return 'Square 1:1 album cover background artwork: ' + (art.length > 12 ? art : SCENE[ty]) + '. ' + LOOK[ty] + ', ' + (MOOD[c.mood] || 'expressive') + ' mood. One strong focal object in the middle, with calm dark uncluttered space across the top third and the bottom quarter. No people, no faces, no writing of any kind.';
  }

  /* ───── الصورة: مربّعة بلا تكبير، ثمّ الاسم فوقها ───── */
  function load(b){
    return new Promise(function(res, rej){
      var u = URL.createObjectURL(b), i = new Image(), end = function(f, x){ return function(){ URL.revokeObjectURL(u); f(x); }; };
      i.onload = end(res, i); i.onerror = end(rej, new Error('cover image')); i.src = u;
    });
  }
  function toBlob(cv, q){ return new Promise(function(res, rej){ cv.toBlob(function(b){ if(b) res(b); else rej(new Error('cover canvas')); }, 'image/jpeg', q); }); }
  function squareOf(i, max){
    var w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, s = Math.min(w, h), n = Math.min(s, max), cv = document.createElement('canvas');
    if(!(s > 200)) throw new Error('cover size ' + w + 'x' + h);
    cv.width = cv.height = n; var g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, (w - s) / 2, (h - s) / 2, s, s, 0, 0, n, n);
    return cv;
  }
  async function square(b){ return toBlob(squareOf(await load(b), SIDE), 0.95); }
  function wrap(g, text, max){
    var out = [], cur = '';
    (text.match(/[\u3040-\u30ff\u3400-\u9fff]|[^\s\u3040-\u30ff\u3400-\u9fff]+|\s+/g) || []).forEach(function(w){ var n = cur + w; if(cur.trim() && w.trim() && g.measureText(n.trim()).width > max){ out.push(cur.trim()); cur = w; } else cur = n; }); // الصينيّة بلا مسافات
    if(cur.trim()) out.push(cur.trim()); return out;
  }
  async function compose(b, title){
    var cv = squareOf(await load(b), SIDE), n = cv.width, g = cv.getContext('2d'), fam = 'sans-serif', rows = [], px = n * 0.15;
    if(title){
      try{ fam = getComputedStyle(document.body).fontFamily || fam; if(document.fonts && document.fonts.load) await Promise.race([document.fonts.load('900 60px ' + fam, title), K.sleep(3000)]); }catch(e){ __swallow(e, 'cover:font'); }
      g.font = '900 ' + n * 0.105 + 'px ' + fam; var one = g.measureText(title).width <= n * 0.86 ? 1 : 2; // سطر واحد ما دام يُقرأ من بعيد
      do{ g.font = '900 ' + px + 'px ' + fam; rows = wrap(g, title, n * 0.84); if(rows.length <= one && rows.every(function(r){ return g.measureText(r).width <= n * 0.88; })) break; px *= 0.93; }while(px > n * 0.028);
      var lh = px * 1.28, top = n * 0.075, tall = lh * rows.length, sh = g.createLinearGradient(0, 0, 0, top + tall + n * 0.16);
      sh.addColorStop(0, 'rgba(0,0,0,.62)'); sh.addColorStop(0.6, 'rgba(0,0,0,.34)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, 0, n, top + tall + n * 0.16);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = /[\u0590-\u08FF]/.test(title) ? 'rtl' : 'ltr';
      rows.forEach(function(r, i){ g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = px * 0.18; g.shadowOffsetY = px * 0.04; g.fillStyle = '#ffffff'; g.fillText(r, n / 2, top + lh * (i + 0.5), n * 0.9); });
    }
    return toBlob(cv, 0.93);
  }
  async function base(c){
    var b = bg[c.id] || null;
    if(!b){ try{ b = await Promise.race([idbGet('song-' + c.id + '-bg'), K.sleep(6000)]); }catch(e){ __swallow(e, 'cover:idb'); } if(b) bg[c.id] = b; }
    return b || null;
  }
  /** الغلاف كاملًا بالاسم الحاليّ، أو null إن لم يكن على هذا الجهاز */
  async function image(c){ var b = await base(c); return b ? S.cover.compose(b, nameOf(c)) : null; }

  /* ───── التوليد: ضغطة = طلب واحد ───── */
  function msgFor(d, status){
    var code = String((d && d.error) || '');
    if(code === 'points_insufficient') return tt('plansWhyPoints');
    if(code === 'image_hourly_limit') return K.fill(tt('imgHourlyLimit'), { max: d.max || 20, m: Math.max(1, Math.ceil((Number(d.retryAfter) || 600) / 60)) });
    if(code === 'image_generation_failed' && status === 422) return tt('songCoverNo'); // الخادم أبقى الخصم: لا نقول «ما راحت»
    if(code === 'auth_required' || status === 401) return tt('songELogin');
    return tt('songCoverFail');
  }
  async function make(id){
    var c = find(id), src = id; if(!c || live[id] || !/^c(?:form|done)$/.test(c.state)) return;
    if(c.state === 'cdone' && K.token()){ // «غلاف ثاني»: بطاقة جديدة، والأوّل المدفوع يبقى
      var home = K.projOf(id), next = cardFor(c, c.from, (c.n || 1) + 1); if(!home) return;
      live[src] = 1; // ضغطتان سريعتان = غلاف واحد
      home.messages.push(next); home.updatedAt = Date.now(); K.touch(home); K.persist(); V.redraw(); id = next.cards.song.id; c = next.cards.song; V.show(id);
    }
    if(!K.token()){ if(typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); return; }
    var hold = K.newJob(), back = function(err){ set(id, { state: 'cform', err: err, at: Date.now() }); };
    live[id] = 1; K.mark(id, true); set(id, { state: 'cwork', err: '', at: Date.now() });
    try{
      var r, d;
      try{
        r = await fetch('/api/media?action=maha-image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(295000), body: JSON.stringify({ token: K.token(), prompt: promptOf(c), hold: hold }) });
        d = await K.json(r);
      }catch(e){ __swallow(e, 'cover:make'); back(tt('songCoverLost')); return; }
      if(!r.ok || !d.imageBase64){ back(!d.error && (r.ok || r.status >= 500) ? tt('songCoverLost') : msgFor(d, r.status)); return; } // بوّابة سقطت بلا جسم: لا نعرف هل خُصم
      var pic, kept = true;
      try{ var bin = atob(d.imageBase64), a = new Uint8Array(bin.length); for(var i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i); pic = await S.cover.square(new Blob([a], { type: d.mimeType || 'image/png' })); }
      catch(e){ __swallow(e, 'cover:read'); back(tt('songCoverLost')); return; } // بلا تأكيد استلام: الحجز يردّ نقاطه
      bg[id] = pic;
      try{ await idbSet('song-' + id + '-bg', pic); }catch(e){ kept = false; __swallow(e, 'cover:keep'); }
      if(d.hold && find(id) && typeof mahaAckImage === 'function') mahaAckImage(d.hold).catch(function(e){ __swallow(e, 'cover:ack'); });
      K.eachMsg(id, function(m, x){ delete m._sys; m.content = '🎨 ' + tt('songCover'); }); // ناتج مولَّد: وسمه يظهر تحته. بلا الاسم: يُغيَّر بعدها
      set(id, { state: 'cdone', err: '', unsaved: kept ? 0 : 1, at: Date.now() });
      V.redraw();
    }finally{ delete live[id]; delete live[src]; K.mark(id, false); K.refresh(id); K.wallet(); }
  }

  /* ───── البطاقة ───── */
  function nameBox(box, c, then){
    var i = el('input', 'omSgArea'); i.type = 'text'; i.style.minHeight = '0'; i.maxLength = MAX_NAME; i.dir = 'auto'; i.value = c.title || ''; i.setAttribute('aria-label', tt('songCoverName'));
    var keep = 0;
    i.addEventListener('input', function(){ patch(c.id, { title: i.value, at: Date.now() }); clearTimeout(keep); keep = setTimeout(function(){ K.persist(); if(then) then(); }, 450); });
    i.addEventListener('keydown', function(ev){ ev.stopPropagation(); });
    box.appendChild(el('div', 'omSgS', tt('songCoverName'))); box.appendChild(i);
  }
  function err(box, c){ if(!c.err) return; var e = el('div', 'omSgErr', c.err); e.dir = 'auto'; e.setAttribute('role', 'alert'); box.appendChild(e); }
  function payBtn(cls, icon, key, id){
    var b = btn(cls, icon + priced(key), function(){ make(id); });
    if(!cost() && typeof window.omranLoadCosts === 'function') window.omranLoadCosts().then(function(){ b.textContent = icon + priced(key); }, function(e){ __swallow(e, 'cover:cost'); });
    return b;
  }
  function done(box, c){
    var img = el('img', 'omSgVideo'), note = el('div', 'omSgS', ''), acts = el('div', 'omSgRow omSgActs'); note.setAttribute('role', 'status');
    img.style.aspectRatio = '1/1'; img.style.maxWidth = '360px'; img.style.objectFit = 'contain'; img.alt = tt('songCover');
    var show = function(){
      var x = find(c.id) || c, n = turn[c.id] = (turn[c.id] || 0) + 1;
      return image(x).then(function(b){
        if(n !== turn[c.id]) return; // كتابة أحدث سبقت
        if(!b){ img.style.display = 'none'; note.textContent = tt('songCoverGone'); [vid, dl, sh].forEach(function(z){ z.style.display = 'none'; }); return; }
        if(urls[c.id]) URL.revokeObjectURL(urls[c.id]);
        img.src = urls[c.id] = URL.createObjectURL(b); img.alt = nameOf(x) || tt('songCover');
      }).catch(function(e){ __swallow(e, 'cover:show'); note.textContent = tt('songCoverGone'); });
    };
    var withPic = function(fn){ return function(){ var x = find(c.id) || c; image(x).then(function(b){ if(b) fn(b, x); else note.textContent = tt('songCoverGone'); }).catch(function(e){ __swallow(e, 'cover:pic'); }); }; };
    var vid = btn('omSgMain', '🎬 ' + tt('songCoverVid'), function(){ V.still(find(c.id) || c); }), dl = btn('', '⬇️ ' + tt('officeDownload'), withPic(function(b, x){ msgSaveExport(b, fileOf(x)); })),
      sh = btn('', tt('shareNextBtn'), withPic(function(b, x){ window.omranShareMedia({ src: b, name: fileOf(x), kind: 'image', download: function(){ msgSaveExport(b, fileOf(x)); } }); }));
    box.appendChild(img); nameBox(box, c, show); err(box, c);
    acts.appendChild(vid); acts.appendChild(dl); acts.appendChild(sh); acts.appendChild(payBtn('', '🔁 ', 'songCoverAgain', c.id)); box.appendChild(acts);
    if(c.unsaved) note.textContent = tt('svidUnsaved');
    box.appendChild(note); show();
  }
  function draw(box, c){
    box.appendChild(el('div', 'omSgT', '🎨 ' + tt('songCover')));
    if(c.state === 'cdone'){ done(box, c); return; }
    if(c.state === 'cwork'){
      box.appendChild(el('div', 'omSgS', tt('songCoverWait'))).setAttribute('role', 'status');
      var bar = el('div', 'omSgBar'); bar.appendChild(el('i')); box.appendChild(bar); return;
    }
    nameBox(box, c); err(box, c);
    var r = el('div', 'omSgRow omSgActs'); r.appendChild(payBtn('omSgMain', '🎨 ', 'songCoverMake', c.id)); box.appendChild(r);
  }
  /** بطاقة علقت: بدأت هنا وأُغلقت الصفحة، أو مضت عليها ستّ دقائق. غير ذلك جهازه الآخر يرسمها الآن، ونتيجتها تأتي بالمزامنة */
  function resume(c){
    if(c.state !== 'cwork' || live[c.id]) return;
    var left = (c.at || 0) + 360000 - Date.now();
    if(left > 0 && !K.marked(c.id)){ if(!turn['w' + c.id]) turn['w' + c.id] = setTimeout(function(){ delete turn['w' + c.id]; var x = find(c.id); if(x){ resume(x); K.refresh(c.id); } }, left + 500); return; }
    K.mark(c.id, false); patch(c.id, { state: 'cform', err: tt('songCoverLost') }); K.persist(); // تُحفظ مع رفع العلامة: إغلاق ثانٍ لا يعيدها «أرسم»
  }
  function cardFor(s, from, n){
    return { role: 'assistant', _sys: 'song', content: tt('songCoverAsk'), cards: { kind: 'song', song: { v: 1, pic: 1, id: 'sc' + K.newJob(), n: n, state: 'cform', from: from, sid: s.sid || '', gift: s.gift || '', title: s.title || '', type: s.type || '', mood: s.mood || '', art: s.art || '', lines: s.lines || [] } } };
  }

  /** بطاقة الغلاف تحت الأغنية — بلا خصم */
  function open(sid){
    var s = find(sid), p = K.projOf(sid), c = null; if(!s || !p) return null;
    p.messages.forEach(function(m){ var x = m && m.cards && m.cards.kind === 'song' && m.cards.song; if(x && x.pic && x.from === sid) c = x; });
    if(!c){
      var msg = cardFor(s, sid, 1); c = msg.cards.song; p.messages.push(msg);
      p.updatedAt = Date.now(); K.touch(p); K.persist(); V.redraw();
    }
    V.show(c.id);
    return c;
  }

  /* ───── «سوّ غلاف للأغنية» في المحادثة ───── */
  var SONG = '(?:اغنيه|شيله|نشيد|انشوده|راب)', COV = '(?:ال)?غلاف', OF = '(?:لل' + SONG + '|(?:ل|علي\\s+|حق\\s+)(?:هال|(?:هذي|هذه|هذا)\\s+(?:ال)?|ال)' + SONG + '|(?:ل|حق\\s+)(?:اغنيتي|شيلتي|انشودتي))', IT = '(?:لها|عليها|له)';
  var DO = '(?:(?:ابي|ابا|ابيك|ابغي|ابغا|ابغاك|اريد|اريدك|ودي|نبي|عطني|ممكن|تقدر|سو|سوي|سولي|سويلي|تسوي|تسويلي|اسوي|اعمل|اعملي|صمم|صممي|صمملي|تصمم|ارسم|ارسمي|ارسملي|ترسم|حط|حطي|حطلي|ركب|ضيف|ضيفي|ولد|طلع|طلعلي|جهز|اصنع)\\s+){1,3}(?:(?:لي|لنا)\\s+)?';
  var TAIL = '(?:\\s+و?(?:عليه|فيه|ب|مكتوب عليه)\\s*(?:ال)?اسم(?:ها|ه)?(?:\\s+(?:ال)?' + SONG + ')?)?(?:\\s+(?:لو سمحت|من فضلك|تكفي|الحين|بسرعه))?$';
  var NAMED = [new RegExp('^' + DO + '(?:' + IT + '\\s+)?' + COV + '\\s+' + OF + TAIL), new RegExp('^' + DO + OF + '\\s+' + COV + TAIL), new RegExp('^' + COV + '\\s+' + OF + TAIL), /^(?:please )?(?:make|create|design|draw|generate|add)(?: me)? (?:an? |the )?(?:album |song )?cover(?: art)? for (?:the|this|my) (?:song|nasheed|track)(?: please)?$/];
  var LOOSE = [new RegExp('^' + DO + IT + '\\s+' + COV + TAIL), new RegExp('^' + DO + COV + '(?:\\s+' + IT + ')?' + TAIL), /^(?:please )?(?:make|create|design|draw|generate|add)(?: me)? (?:an? |the )?(?:album |song )?cover(?: art)?(?: for (?:it|this))?(?: please)?$/];
  function asks(text){
    var h = S.flat(String(text || '')).replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim(); if(!h || h.length > 90) return 0;
    var hit = function(x){ return x.test(h); }; return NAMED.some(hit) ? 2 : LOOSE.some(hit) ? 1 : 0;
  }
  function send(text){
    var q = asks(text); if(!q) return false;
    var mode = String(window.__omMode || ''); if(mode === 'cc' || mode.indexOf('image') === 0 || window.__agentModeOn === true) return false;
    if((typeof pendingAttachments !== 'undefined' && pendingAttachments && pendingAttachments.length) || window.__chatEditRequest) return false;
    var cur = getCurrent(), ms = (cur && cur.messages) || [], sid = '', soon = null, first = true;
    for(var i = ms.length - 1; i >= 0 && i >= ms.length - 12 && !sid && !soon; i--){
      var m = ms[i]; if(!m || m.role !== 'assistant') continue;
      var c = (m.cards && m.cards.kind === 'song' && m.cards.song) || (m._clip && find(m._clip));
      if(!c && first && q < 2) return false; // «سوّ غلاف» بعد شيء غير الأغنية = لذلك الشيء
      if(c && c.v){ if(find(c.from)) sid = c.from; } else if(c && c.state === 'done') sid = c.id; else if(c) soon = c;
      first = false;
    }
    if(!sid && !soon) return false;
    ms.push({ role: 'user', content: text });
    if(soon){ cur.updatedAt = Date.now(); set(soon.id, { cover: 1 }); V.show(soon.id); } else if(!open(sid)) return false;
    K.clearPrompt(); renderAll(); K.persist();
    return true;
  }
  /** «سوّ راب عن مها مع غلاف» ← الطلب بلا ذكر الغلاف، أو '' */
  function split(text){
    var raw = String(text || ''), end = raw.replace(/\s+$/, ''), cut = end.lastIndexOf('\n');
    var top = strip(raw); if(top || cut < 0) return top;
    if(!/^\s*و?(?:سو|سوي|سولي|سويلي|سوها|سويها|لحن|لحني|لحنها|لحنلي|غن|غني|غنها|غنيها|ابي|ابيها|ابغي|ابغا|اريد|اريدها|حول|حولها|خلها|خليها|make|sing|turn|create|compose)(?=\s)/.test(S.flat(end.slice(cut + 1)))) return '';
    var low = strip(end.slice(cut + 1)); return low ? end.slice(0, cut + 1) + low : ''; // الطلب تحت القصيدة
  }
  function strip(raw){
    var nl = raw.search(/\n/), head = nl < 0 ? raw : raw.slice(0, nl), h = S.flat(head);
    var m = /\s+(?:ومعها|معها|ومع|مع|و)\s*(?:ال)?غلاف(?:ها)?(?:\s+(?:لها|عليها|لل(?:اغنيه|شيله|نشيد)|حلو|جميل|فخم|قوي|رهيب|مرتب|خاص|عليه اسمها|باسمها))*(?=\s*(?:$|[:،,.!؟?]|و|(?:عن|لو سمحت|من فضلك|تكفي|شكرا)(?=\s|$)))/.exec(h) || /\s+(?:with|and) (?:an? )?(?:album )?cover(?: art)?(?=\s*(?:$|[:,.!?]|(?:please|and|about)\b))/.exec(h);
    if(!m) return '';
    var tail = h.slice(m.index + m[0].length); return K.rawTo(head, m.index) + (tail ? K.rawFrom(head, tail.length) : '') + (nl < 0 ? '' : raw.slice(nl));
  }
  S.cover = { fill: draw, resume: resume, open: open, make: make, send: send, split: split, asks: asks, image: image, compose: compose, square: square, promptOf: promptOf };
})();
