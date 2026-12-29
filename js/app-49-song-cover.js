/* ───────── v-song-cover: «غلاف باسم الأغنية» (المالك ٢٨ ديسمبر ٢٠٢٦: «ابن الأغنية الكاملة مع الغلاف») ─────────
 * زرّ في بطاقة الأغنية الجاهزة (app-45)، أو «سوّ غلاف للأغنية»، أو «سوّ راب عن … مع غلاف» ← بطاقة (kind song · v:1 · pic:1):
 *   cform   اسم الأغنية كما سيُكتب، وزرّ عليه السعر — الخصم بضغطته وحدها.
 *   cwork   محرّك الصور القائم وبسعره القائم (maha-image) لصورة بلا أيّ كتابة. معها رقم حجز: صورة لم تصل تُردّ نقاطها وحدها (image-hold).
 *   cdone   الاسم يُكتب هنا فوق الصورة (canvas): حادّ بأيّ لغة، ويُغيَّر مجّانًا. تنزيل، مشاركة، «فيديو بالغلاف» (app-46، بلا خصم)، وغلاف ثانٍ بسعره.
 * v-song-cover-ai (المالك ٢٩ ديسمبر: «تخلي الذكاء الاصطناعي هو الي يختار مش من عندك … الكتابه … اقدر ارفق صور»): لا مشهد ولا لون محفوظ هنا.
 *   مدير فنّيّ (api/_lib/song-cover.js) يقرأ الأغنية فيقرّر المشهد، ثمّ يرى الغلاف فيقرّر خطّ الاسم وألوانه ومكانه. «خطّ ثاني» مجّانيّ.
 *   v-song-world: «غلاف جاهز ببلاش» — صور صنعها المالك (assets/covers) للراب والتراب والدريل والدي جي والزفّة والشيلة: الذكاء يختار المناسبة، بلا محرّك صور ولا خصم.
 *   صوره (حتّى ٤): تدخل المشهد بأمانة الدمج نفسها، أو تكون هي الغلاف كما هي بلا خصم ولا أيّ تعديل عليها.
 * الصورة بلا الاسم في IndexedDB على الجهاز (song-<id>-bg)؛ لا بايتات في المحادثة. ١٤ لغة بمفاتيح songCover*. */
(function(){
  'use strict';
  var S = window.__omranSong; if(!S || !S.kit || !S.video) return;
  var K = S.kit, V = S.video, el = K.el, btn = K.btn, tt = K.tt, find = K.find, set = K.set, patch = K.patch;
  var SIDE = 1600, MAX_NAME = 60, MAX_PICS = 4, live = {}, pen = {}, bg = {}, urls = {}, turn = {}, shots = {}, adding = {}, views = {};
  var KIND = { gulf: 'Khaleeji Gulf', shela: 'Gulf sheila', nasheed: 'nasheed', rap: 'rap', trap: 'Gulf trap', drill: 'Gulf drill', dj: 'dance party', kids: "children's", pop: 'pop', ad: 'advertising jingle' };

  function cost(){ return Number(window.__omranCosts && window.__omranCosts.image) || 0; }
  function priced(k){ return K.isOwner() || !cost() ? tt(k) : tt(k) + ' — ' + K.fill(tt('songPts'), { n: cost() }); }
  function nameOf(c){ return String(c.title || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME); }
  function fileOf(c){ return (nameOf(c).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || 'om ai') + '.jpg'; }
  /* كلمات يقرأها موجّه الصور (maha-image) سعرًا أعلى أو مقاسًا عريضًا أو محرّك كتابة: تُحذف وحدها ويبقى المشهد */
  var ROUTE = /\b[48]\s?k\b|high[- ]?res(?:olution)?|print[- ]?(?:ready|quality)|\w*banner\w*|widescreen|16\s*[:x]\s*9|thumbnail|\btexts?\b|\w*(?:label|screen|interface|typograph|lettering|caption)\w*|\b(?:high|top|best|ultra)?[- ]?quality\b|\b(?:ultra[- ]?)?u?hd\b|\b\w*words?\b|\bwrit(?:e|es|ten)\b|\bicons?\b|\bui\b|\bapp\b|\bmenus?\b|["“”«»`]/gi;
  var USER = 'Square album cover with the people and things from my photos';
  function promptOf(c, scene){
    var art = String(scene || '').replace(/[^\x20-\x7e]+/g, ' ').replace(/landscapes?/gi, 'scenery').replace(/\w*iconic\w*/gi, 'famous').replace(/\w*icon\w*/gi, ' ').replace(/\s+/g, ' '), was;
    do{ was = art; art = art.replace(ROUTE, ' ').replace(/\s+/g, ' '); }while(art !== was); // حذف كلمة قد يلصق جارتيها فتصير كلمة سعر أخرى
    art = art.replace(/[.\s]+$/, '').trim().slice(0, 480);
    return 'Square 1:1 album cover artwork for a ' + (KIND[c.type] || 'modern') + ' song' + (c.mood ? ', ' + c.mood + ' mood' : '') + '. ' + (art.length > 12 ? art : c.shots ? 'Invent one striking realistic scene around the people and things in the photos' : 'Invent one striking, unexpected concept of your own that suits it') + '. Leave one calm uncluttered area for a name that is added later. No writing of any kind.';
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
  /** «صورتي كما هي»: كاملة بلا قصّ ولا تكبير؛ ما بقي من المربّع بلون حافّتها */
  async function whole(b){
    var i = await load(b), w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, z = Math.min(1, SIDE / Math.max(w, h)); w = Math.round(w * z); h = Math.round(h * z); var n = Math.max(w, h); if(!(n > 200)) throw new Error('cover size ' + w + 'x' + h);
    var cv = sheet(n), g = cv.getContext('2d'), x = Math.round((n - w) / 2), y = Math.round((n - h) / 2); g.imageSmoothingQuality = 'high'; g.drawImage(i, x, y, w, h);
    var tone = function(a, c, d, e){ var p = g.getImageData(a, c, d, e).data, s = [0, 0, 0], k = p.length / 4; for(var j = 0; j < p.length; j += 4){ s[0] += p[j]; s[1] += p[j + 1]; s[2] += p[j + 2]; } return 'rgb(' + s.map(function(v){ return Math.round(v / k); }).join(',') + ')'; }, t;
    if(x > 0){ t = tone(x + 1, y, 3, h); g.fillStyle = t; g.fillRect(0, 0, x, n); t = tone(x + w - 4, y, 3, h); g.fillStyle = t; g.fillRect(x + w, 0, n, n); }
    if(y > 0){ t = tone(x, y + 1, w, 3); g.fillStyle = t; g.fillRect(0, 0, n, y); t = tone(x, y + h - 4, w, 3); g.fillStyle = t; g.fillRect(0, y + h, n, n); }
    return toBlob(cv, 0.95);
  }
  function wrap(g, text, max){
    var out = [], cur = '';
    (text.match(/[\u3040-\u30ff\u3400-\u9fff]|[^\s\u3040-\u30ff\u3400-\u9fff]+|\s+/g) || []).forEach(function(w){ var n = cur + w; if(cur.trim() && w.trim() && g.measureText(n.trim()).width > max){ out.push(cur.trim()); cur = w; } else cur = n; }); // الصينيّة بلا مسافات
    if(cur.trim()) out.push(cur.trim()); return out;
  }
  /* ───── الاسم: شكله من المدير الفنّيّ (c.look)، والرسم هنا ─────
     الخطوط خطوط الصور الأربعة وحدها (v-image-fonts). اسم بلا حروف عربيّة: الكوفيّ وفيه اللاتينيّ، وغيره بخطّ الواجهة */
  function lum(h){ var v = [1, 3, 5].map(function(i){ var x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  function mix2(h, to, k){ return '#' + [1, 3, 5].map(function(i){ var a = parseInt(h.slice(i, i + 2), 16), b = parseInt(to.slice(i, i + 2), 16); return ('0' + Math.round(a + (b - a) * k).toString(16)).slice(-2); }).join(''); }
  function lookOf(l, title){
    l = l && typeof l === 'object' ? l : {}; var hex = function(v, d){ return /^#[0-9a-f]{6}$/i.test(v || '') ? v : d; }, n = function(v, a, b, d){ v = Number(v); return v === v ? Math.max(a, Math.min(b, v)) : d; }, fill = hex(l.fill, '#ffffff');
    return { font: /[\u0600-\u06ff]/.test(title) && /^(?:thuluth|diwani|kufi|farsi)$/.test(l.font) ? l.font : 'kufi', effect: /^(?:metal|neon|deep|outline|rough)$/.test(l.effect) ? l.effect : 'soft', fill: fill, fill2: hex(l.fill2, fill), edge: hex(l.edge, ''), glow: hex(l.glow, ''), place: /^(?:middle|bottom)$/.test(l.place) ? l.place : 'top', size: n(l.size, 0.6, 1.4, 1), tilt: n(l.tilt, -8, 8, 0) };
  }
  function sheet(n){ var cv = document.createElement('canvas'); cv.width = cv.height = n; return cv; }
  async function compose(b, title, look){
    var cv = squareOf(await load(b), SIDE), n = cv.width, g = cv.getContext('2d'); if(!title) return toBlob(cv, 0.93);
    var L = lookOf(look, title), ui = 'sans-serif', fam = 'Reem Kufi';
    try{ ui = getComputedStyle(document.body).fontFamily || ui; if(typeof mahaLoadFont === 'function') fam = await Promise.race([mahaLoadFont(L.font), K.sleep(7000)]) || fam; }catch(e){ __swallow(e, 'cover:font'); }
    var face = function(x){ return (L.font === 'kufi' ? '700 ' : '400 ') + x + 'px "' + fam + '", ' + ui; };
    var ink = sheet(n), k = ink.getContext('2d'), px = n * 0.2 * L.size, rows = [], up = 0, down = 0, wide = 0;
    [k, g].forEach(function(z){ z.textAlign = 'center'; z.textBaseline = 'alphabetic'; z.lineJoin = 'round'; z.direction = /[\u0590-\u08FF]/.test(title) ? 'rtl' : 'ltr'; });
    for(;; px *= 0.94){ // الحبر نفسه يُقاس: الديوانيّ والفارسيّ يخرجان عن صندوق الخطّ
      k.font = face(px); rows = wrap(k, title, n * 0.84); up = down = wide = 0;
      rows.forEach(function(r){ var m = k.measureText(r); up = Math.max(up, m.actualBoundingBoxAscent || px); down = Math.max(down, m.actualBoundingBoxDescent || px * 0.3); wide = Math.max(wide, m.width, (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0)); });
      if((wide <= n * 0.88 && rows.length <= (px > n * 0.1 ? 1 : 3) && (up + down) * rows.length <= n * 0.34) || px < n * 0.028) break;
    }
    var lh = (up + down) * 1.08, tall = lh * rows.length, y0 = L.place === 'top' ? n * 0.065 : L.place === 'bottom' ? n * 0.935 - tall : (n - tall) / 2, mid = y0 + tall / 2;
    var each = function(z, fn, dx, dy){ rows.forEach(function(r, i){ z[fn](r, n / 2 + (dx || 0), y0 + up + i * lh + (dy || 0)); }); };
    /* يُقرأ دائمًا بلا أن تُغطّى الصورة: نقيس ما خلف الاسم، وما نقص من التباين تكمله هالة حول الحروف نفسها — لا شريط يمرّ على وجه */
    var i, top = Math.max(0, Math.floor(y0)), px4 = g.getImageData(Math.round(n * 0.06), top, Math.round(n * 0.88), Math.max(1, Math.min(n - top, Math.ceil(tall)))).data, sum = 0, sq = 0, cnt = 0;
    for(i = 0; i < px4.length; i += 4 * 97){ var u = 0.2126 * Math.pow(px4[i] / 255, 2.2) + 0.7152 * Math.pow(px4[i + 1] / 255, 2.2) + 0.0722 * Math.pow(px4[i + 2] / 255, 2.2); sum += u; sq += u * u; cnt++; }
    var avg = sum / cnt, dev = Math.sqrt(Math.max(0, sq / cnt - avg * avg)), txt = L.effect === 'neon' ? lum(mix2(L.fill, '#ffffff', 0.55)) : (lum(L.fill) + lum(L.fill2)) / 2, light = txt > 0.3 || txt > avg + 0.15, worst = light ? avg + dev : Math.max(0, avg - dev);
    var ratio = (Math.max(txt, worst) + 0.05) / (Math.min(txt, worst) + 0.05), rgb = light ? '0,0,0,' : '255,255,255,';
    /* الحروف على ورقة شفّافة: الحافّة تحت التعبئة (فوقها ترسم فواصل عند وصل الحروف) */
    var gr = k.createLinearGradient(0, y0, 0, y0 + tall), hollow = L.effect === 'outline', rim = L.edge || (hollow ? L.fill : '');
    if(ratio < 2.6 && !L.edge && !hollow) rim = mix2(L.fill, light ? '#000000' : '#ffffff', 0.8); // لون قريب ممّا خلفه: حافّة رفيعة تفصله
    if(L.effect === 'metal') [[0, mix2(L.fill, '#ffffff', 0.55)], [0.42, L.fill], [0.5, mix2(L.fill2, '#000000', 0.35)], [0.58, L.fill2], [1, mix2(L.fill2, '#ffffff', 0.35)]].forEach(function(q){ gr.addColorStop(q[0], q[1]); });
    else{ gr.addColorStop(0, L.fill); gr.addColorStop(1, L.fill2); }
    if(L.effect === 'deep'){ k.fillStyle = L.edge || mix2(L.fill2, '#000000', 0.6); for(i = Math.round(px * 0.09); i > 0; i--) each(k, 'fillText', i * 0.6, i); }
    else if(rim){ k.strokeStyle = rim; k.lineWidth = px * (hollow ? 0.05 : 0.045); each(k, 'strokeText'); }
    if(hollow) k.globalCompositeOperation = 'destination-out';
    k.fillStyle = hollow ? '#000' : L.effect === 'neon' ? mix2(L.fill, '#ffffff', 0.55) : gr; each(k, 'fillText'); k.globalCompositeOperation = 'source-over';
    if(L.effect === 'rough'){ // تآكل ثابت لا يتغيّر بين رسمتين
      k.globalCompositeOperation = 'destination-out'; var sd = 7, rnd = function(){ sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for(i = 0; i < 900; i++){ k.globalAlpha = 0.35 + rnd() * 0.5; k.beginPath(); k.arc(n * rnd(), y0 + tall * rnd(), px * (0.004 + rnd() * rnd() * 0.022), 0, 7); k.fill(); }
      k.globalAlpha = 1; k.globalCompositeOperation = 'source-over';
    }
    g.save(); g.translate(n / 2, mid); g.rotate((wide * Math.abs(Math.sin(L.tilt * Math.PI / 180)) / 2 > n * 0.05 ? 0 : L.tilt) * Math.PI / 180); g.translate(-n / 2, -mid);
    var held = !!L.edge || L.effect === 'deep'; g.shadowColor = 'rgba(' + rgb + (ratio < 4.5 && !held ? '.75)' : '.45)'); // لها حافّة من المدير الفنّيّ: هالة أخفّ
    if(ratio < 4.5){ g.shadowBlur = px * (held ? 0.25 : 0.5); for(i = held ? 1 : ratio < 2.6 ? 3 : 2; i > 0; i--) g.drawImage(ink, 0, 0); }
    if(L.glow || L.effect === 'neon'){ g.save(); g.shadowColor = L.glow || L.fill; g.shadowBlur = px * 0.42; g.drawImage(ink, 0, 0); if(L.effect === 'neon'){ g.shadowBlur = px * 0.16; g.drawImage(ink, 0, 0); } g.restore(); }
    g.shadowBlur = px * 0.12; g.shadowOffsetY = light ? px * 0.03 : 0; g.drawImage(ink, 0, 0); g.restore();
    return toBlob(cv, 0.93);
  }
  async function base(c){
    if(c.stock){ var k = 'ready:' + c.stock; if(!bg[k]){ try{ bg[k] = await readyPic(c.stock); }catch(e){ __swallow(e, 'cover:stock'); } } return bg[k] || null; }
    var b = bg[c.id] || null;
    if(!b){ try{ b = await Promise.race([idbGet('song-' + c.id + '-bg'), K.sleep(6000)]); }catch(e){ __swallow(e, 'cover:idb'); } if(b) bg[c.id] = b; }
    return b || null;
  }
  async function readyPic(k){ var r = await fetch('/assets/covers/' + k + '.webp', { signal: AbortSignal.timeout(60000) }); if(!r.ok) throw new Error('cover stock ' + r.status); return S.cover.square(await r.blob()); }
  /** الغلاف كاملًا بالاسم الحاليّ، أو null إن لم يكن على هذا الجهاز. المعروض وحده بلا اسم ريثما يُختار شكله؛ ما يخرج من التطبيق باسمه دائمًا */
  async function image(c, shown){ var b = await base(c); return b ? S.cover.compose(b, shown && pen[c.id] ? '' : nameOf(c), c.look) : null; }
  /** تحديث في المكان: إعادة بناء البطاقة تُتخطّى وهو يكتب في خانة الاسم، فتعلق على «يختار الشكل» */
  function paint(id){ if(views[id]) views[id](); else K.refresh(id); }

  /* ───── صوره: على الجهاز وحده (song-<ph>-ph)، ومعرّف جديد لكلّ مجموعة فلا تتبدّل صور غلاف سابق ───── */
  async function photos(c){
    if(!c.shots) return []; if(shots[c.ph]) return shots[c.ph];
    try{ var a = await Promise.race([idbGet('song-' + c.ph + '-ph'), K.sleep(6000)]); if(Array.isArray(a) && a.length){ shots[c.ph] = a; return a; } }catch(e){ __swallow(e, 'cover:photos'); }
    return null;
  }
  function stow(list){ var ph = K.newJob(); shots[ph] = list; idbSet('song-' + ph + '-ph', list).catch(function(e){ __swallow(e, 'cover:stow'); }); return { ph: ph, shots: list.length }; }
  /** أصل المستخدم مصغّرًا لا مكبّرًا، بحدّ أحرف يقبله الخادم */
  async function fit(b, side, most, blob){
    var i = await load(b);
    for(var t = 0; t < 6; t++, side = Math.round(side * 0.8)){
      var w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, z = Math.min(1, side / Math.max(w, h)), cv = document.createElement('canvas'); if(!(w > 0)) break;
      cv.width = Math.max(1, Math.round(w * z)); cv.height = Math.max(1, Math.round(h * z)); var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, cv.width, cv.height);
      if(blob) return toBlob(cv, 0.93);
      var d = cv.toDataURL('image/jpeg', 0.88); if(d.length < most) return { data: d.slice(d.indexOf(',') + 1), mime: 'image/jpeg' };
    }
    throw new Error('cover photo');
  }
  function unpack(u){ var m = /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(String(u || '')); if(!m) return null; var x = atob(m[2]), a = new Uint8Array(x.length); for(var i = 0; i < a.length; i++) a[i] = x.charCodeAt(i); return new Blob([a], { type: m[1] }); }
  function attached(){ var at = (typeof pendingAttachments !== 'undefined' && pendingAttachments) || []; return at.length && at.every(function(a){ return a && a.isImage && !a.error && a.dataUrl; }) ? at.slice() : null; }
  /** صور أرفقها في خانة الكتابة مع «سوّ غلاف» */
  function take(at){ return stow(at.slice(0, MAX_PICS).map(function(a){ return unpack(a.dataUrl); }).filter(Boolean)); }
  /** دفعات الإرفاق بالدور، وزرّ الدفع مقفل حتّى تنتهي: وإلّا خُصم لغلاف بلا صورته */
  function add(id, files){
    if(!files.length || live[id]) return Promise.resolve();
    var a = adding[id] || (adding[id] = { n: 0, q: Promise.resolve() }); a.n++; paint(id);
    a.q = a.q.then(function(){ return put(id, files); }).catch(function(e){ __swallow(e, 'cover:put'); }).then(function(){ if(!--a.n) delete adding[id]; paint(id); });
    return a.q;
  }
  async function put(id, files){
    var c = find(id); if(!c) return;
    var was = (await photos(c)) || [], bad = 0; if(c.state === 'cdone' && was.length >= MAX_PICS) was = []; // غلاف جاهز بأربع: الجديد يبدأ بصوره الجديدة
    var fresh = [];
    for(var i = 0; i < files.length && was.length + fresh.length < MAX_PICS; i++){ try{ var f = typeof omranNormalizeImageFile === 'function' ? await omranNormalizeImageFile(files[i]) : files[i]; fresh.push(await S.cover.fit(f, 2048, 0, 1)); }catch(e){ bad = 1; __swallow(e, 'cover:add'); } }
    c = find(id); if(!c) return;
    if(!fresh.length){ set(id, { err: bad ? tt('songEPhoto') : '' }); return; }
    var got = Object.assign(stow(was.concat(fresh)), { err: bad ? tt('songEPhoto') : '', at: Date.now() });
    if(c.state === 'cform'){ set(id, got); K.persist(); return; }
    var home = K.projOf(id), next = cardFor(c, c.from, (c.n || 1) + 1); if(!home) return; Object.assign(next.cards.song, got); // غلاف جاهز لا يُمسّ: بطاقة جديدة بصوره
    home.messages.push(next); home.updatedAt = Date.now(); K.touch(home); K.persist(); V.redraw(); V.show(next.cards.song.id);
  }

  /* ───── المدير الفنّيّ: فشله أو صمته = {}، ولا يوقف الغلاف ───── */
  async function direct(step, c, pics, past, wait){
    try{
      var s = find(c.from) || {}, f = find(s.from) || {};
      var r = await fetch('/api/media?action=song&op=cover', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(wait || 26000), body: JSON.stringify({ token: K.token(), step: step, ready: c.stock || undefined, title: nameOf(c), type: c.type, mood: c.mood, topic: String(f.topic || s.topic || '').slice(0, 400), lines: (c.lines || []).map(function(l){ return l && l.t; }), past: past, photos: pics }) });
      return r.ok ? (await K.json(r)) || {} : {};
    }catch(e){ __swallow(e, 'cover:direct'); return {}; }
  }
  /** شكل الاسم بعد رؤية الغلاف نفسه. مجّانيّ؛ وحتّى يصل يظهر الغلاف بلا اسم */
  async function letter(id, past){
    var c = find(id); if(!c || pen[id] || !K.token()) return;
    pen[id] = 1; paint(id);
    try{ var b = await base(c); if(!b) return; var d = await direct('letters', c, [await S.cover.fit(b, 640, 390000)], past); if(d.letters && find(id)) patch(id, { look: d.letters, at: Date.now() }); }
    catch(e){ __swallow(e, 'cover:letters'); }
    finally{ delete pen[id]; K.persist(); paint(id); }
  }
  function ready(id, pic, more){ if(pic) bg[id] = pic; set(id, Object.assign({ state: 'cdone', stock: '', err: '', at: Date.now() }, more)); K.persist(); V.redraw(); letter(id); } // لا يُنتظر: الأزرار لا تتجمّد ريثما يُختار الشكل
  /** «صورتي كما هي»: لا محرّك صور ولا خصم ولا قصّ ولا تعديل عليها — الاسم فوقها */
  async function mine(id){
    var c = find(id); if(!c || live[id] || adding[id] || c.state !== 'cform') return; live[id] = 1;
    try{
      var ps = await photos(c); if(!ps || !ps.length){ set(id, { err: tt('songCoverShots'), shots: 0, ph: '' }); return; }
      var pic = await S.cover.whole(ps[0]), kept = 1; try{ await idbSet('song-' + id + '-bg', pic); }catch(e){ kept = 0; __swallow(e, 'cover:keep'); }
      K.eachMsg(id, function(m){ m.content = '🎨 ' + tt('songCover'); });
      ready(id, pic, { mine: 1, unsaved: kept ? 0 : 1 });
    }catch(e){ __swallow(e, 'cover:mine'); set(id, { err: tt('songEPhoto') }); }
    finally{ delete live[id]; K.refresh(id); }
  }

  /* ───── «غلاف جاهز»: مجّانيّ. الذكاء يختار الصورة، وصمته = الأقرب لنوع الأغنية ───── */
  var STOCK = { rap: 'rap', trap: 'trap', drill: 'drill', dj: 'dj', shela: 'shela' };
  var WED = /(?:^|[^ء-ي])(?:ال|لل|ل|ب|و)?(?:زف[ةه]|زفاف|عرس|أعراس|اعراس|زواج|عروس|معرس)|\bwedding\b|\bbride\b/i;
  function nearest(c){ var s = find(c.from) || {}, f = find(s.from) || s, st = c.type !== 'dj' ? '' : c.style || s.style || f.style || (f.auto && f.auto.type === c.type && f.auto.style) || '', say = [c.title, s.title, s.topic, f.topic, f.title].join(' '); return /^(?:wedding|malaya|shaabi|khobaiti)$/.test(st) || (/^(?:gulf|pop)$/.test(c.type) && WED.test(say) && !/فراق|طلاق|حزن|حزين|breakup|divorce/i.test(say) && c.mood !== 'sad') ? 'wedding' : /^(?:sheila|liwa)$/.test(st) ? 'shela' : STOCK[c.type]; }
  async function stock(id){
    var c = find(id); if(!c || live[id] || adding[id] || pen[id] || !nearest(c) || !/^c(?:form|done)$/.test(c.state) || (c.state === 'cdone' && !c.stock)) return; var ok = 0; live[id] = 1; pen[id] = 1; paint(id);
    try{
      var used = (c.used || []).slice(), ids = STOCK[c.type] ? Object.keys(STOCK).concat('wedding') : ['wedding']; if(used.length >= ids.length) used = c.stock ? [c.stock] : []; // دارت كلّها: من الأوّل بلا تكرار الحاليّة
      var d = K.token() && ids.length > 1 ? await direct('ready', c, [], used, 9000) : {}, near = nearest(c), pick = ids.indexOf(d.ready) >= 0 && used.indexOf(d.ready) < 0 ? d.ready : used.indexOf(near) < 0 ? near : ids.filter(function(x){ return used.indexOf(x) < 0; })[0];
      bg['ready:' + pick] = bg['ready:' + pick] || await readyPic(pick); c = find(id);
      if(!c || c.state === 'cwork' || (c.state === 'cdone' && !c.stock)) return;
      K.eachMsg(id, function(m){ m.content = '🎨 ' + tt('songCover'); }); ok = 1;
      delete pen[id]; ready(id, null, { stock: pick, used: used.concat(pick), look: null, unsaved: 0 });
    }catch(e){ __swallow(e, 'cover:stock'); set(id, { err: tt('songCoverFail') }); }
    finally{ delete live[id]; if(!ok) delete pen[id]; K.refresh(id); }
  }

  /* ───── التوليد: ضغطة = طلب واحد ───── */
  function msgFor(d, status){
    var code = String((d && d.error) || '');
    if(code === 'points_insufficient') return tt('plansWhyPoints');
    if(code === 'image_hourly_limit') return K.fill(tt('imgHourlyLimit'), { max: d.max || 20, m: Math.max(1, Math.ceil((Number(d.retryAfter) || 600) / 60)) });
    if((code === 'image_generation_failed' || code === 'image_edit_no_change') && status === 422) return tt('songCoverNo'); // الخادم أبقى الخصم: لا نقول «ما راحت»
    if(code === 'auth_required' || status === 401) return tt('songELogin');
    return tt('songCoverFail');
  }
  async function make(id){
    var c = find(id), src = id; if(!c || live[id] || adding[id] || !/^c(?:form|done)$/.test(c.state)) return;
    if(c.state === 'cdone' && K.token()){ // «غلاف ثاني»: بطاقة جديدة، والأوّل المدفوع يبقى
      var home = K.projOf(id), next = cardFor(c, c.from, (c.n || 1) + 1); if(!home) return;
      live[src] = 1; // ضغطتان سريعتان = غلاف واحد
      home.messages.push(next); home.updatedAt = Date.now(); K.touch(home); K.persist(); V.redraw(); id = next.cards.song.id; c = next.cards.song; V.show(id);
    }
    if(!K.token()){ if(typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); return; }
    live[id] = 1; var ps = await photos(c), refs = [];
    try{ for(var q = 0; ps && q < ps.length; q++) refs.push(await S.cover.fit(ps[q], 1200, 390000)); }catch(e){ ps = null; __swallow(e, 'cover:refs'); }
    if(!ps){ delete live[id]; delete live[src]; set(id, { err: tt('songCoverShots'), shots: 0, ph: '', at: Date.now() }); return; } // صوره ليست هنا: لا يدفع لغلاف بدونها
    var hold = K.newJob(), back = function(err){ set(id, { state: 'cform', err: err, at: Date.now() }); };
    K.mark(id, true); set(id, { state: 'cwork', err: '', at: Date.now() });
    try{
      var r, d, past = []; (K.projOf(id) || { messages: [] }).messages.forEach(function(m){ var x = m && m.cards && m.cards.kind === 'song' && m.cards.song; if(x && x.pic && x.from === c.from && x.art) past.push(x.art); });
      var plan = await direct('scene', c, refs, past), send = { token: K.token(), prompt: promptOf(c, plan.scene), hold: hold }; if(plan.scene) patch(id, { art: String(plan.scene).slice(0, 300) });
      /* نيّة ثابتة محايدة: كلمة في المشهد («مرسوم»، «مختلف») لا تصير تعديلًا إبداعيًّا بسعر غير المكتوب على الزرّ */
      if(refs.length){ var main = refs[refs.length - 1]; send.userText = USER; send.editImageBase64 = main.data; send.editMimeType = main.mime; send.extraImages = refs.length > 1 ? refs.slice(0, -1) : [main]; }
      try{
        r = await fetch('/api/media?action=maha-image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(295000), body: JSON.stringify(send) });
        d = await K.json(r);
      }catch(e){ __swallow(e, 'cover:make'); back(tt('songCoverLost')); return; }
      if(!r.ok || !d.imageBase64){ back(!d.error && (r.ok || r.status >= 500) ? tt('songCoverLost') : msgFor(d, r.status)); return; } // بوّابة سقطت بلا جسم: لا نعرف هل خُصم
      var pic, kept = 1;
      try{ var bin = atob(d.imageBase64), a = new Uint8Array(bin.length); for(var i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i); pic = await S.cover.square(new Blob([a], { type: d.mimeType || 'image/png' })); }
      catch(e){ __swallow(e, 'cover:read'); back(tt('songCoverLost')); return; } // بلا تأكيد استلام: الحجز يردّ نقاطه
      try{ await idbSet('song-' + id + '-bg', pic); }catch(e){ kept = 0; __swallow(e, 'cover:keep'); }
      if(d.hold && find(id) && typeof mahaAckImage === 'function') mahaAckImage(d.hold).catch(function(e){ __swallow(e, 'cover:ack'); });
      K.eachMsg(id, function(m, x){ delete m._sys; m.content = '🎨 ' + tt('songCover'); }); // ناتج مولَّد: وسمه يظهر تحته. بلا الاسم: يُغيَّر بعدها
      K.mark(id, false); ready(id, pic, { unsaved: kept ? 0 : 1 });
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
  /** زرّ إرفاق، وصوره مصغّرة ولكلّ واحدة حذف */
  function picker(box, c, row){
    var f = el('input'); f.type = 'file'; f.accept = 'image/*,.heic,.heif'; f.multiple = true; f.style.display = 'none';
    f.addEventListener('change', function(){ var l = Array.prototype.slice.call(f.files || []); f.value = ''; add(c.id, l); });
    row.appendChild(btn('', '🖼️ ' + tt('songCoverPhotos'), function(){ var a = document.activeElement; if(a && a.blur) a.blur(); f.click(); })); box.appendChild(f);
  }
  function strip4(box, c){
    if(!c.shots) return; var r = el('div', 'omSgRow'); box.appendChild(r);
    photos(c).then(function(ps){
      if(!ps){ r.appendChild(el('div', 'omSgErr', tt('songCoverShots'))); return; }
      ps.forEach(function(b, i){
        var u = URL.createObjectURL(b), im = el('img', 'omSgPic'); im.alt = ''; im.onload = im.onerror = function(){ URL.revokeObjectURL(u); }; im.src = u;
        var x = btn('', '✕', function(){ if(live[c.id] || adding[c.id]) return; var rest = ps.filter(function(_, j){ return j !== i; }); set(c.id, Object.assign(rest.length ? stow(rest) : { ph: '', shots: 0 }, { at: Date.now() })); K.persist(); }); x.setAttribute('aria-label', tt('songCoverDrop'));
        r.appendChild(im); r.appendChild(x);
      });
    });
  }
  function done(box, c){
    var img = el('img', 'omSgVideo'), note = el('div', 'omSgS', ''), acts = el('div', 'omSgRow omSgActs'); note.setAttribute('role', 'status');
    img.style.aspectRatio = '1/1'; img.style.maxWidth = '360px'; img.style.objectFit = 'contain'; img.alt = tt('songCover');
    var show = function(){
      var x = find(c.id) || c, n = turn[c.id] = (turn[c.id] || 0) + 1;
      return image(x, 1).then(function(b){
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
    var st = btn('', '✍️ ' + tt('songCoverStyle'), function(){ var x = find(c.id) || c; letter(c.id, x.look || {}); });
    acts.appendChild(vid); acts.appendChild(dl); acts.appendChild(sh); acts.appendChild(st); var sw = btn('', '🔀 ' + tt('songCoverReady'), function(){ stock(c.id); }); if(c.stock && STOCK[c.type]) acts.appendChild(sw); picker(box, c, acts); var again = payBtn('', '🔁 ', 'songCoverAgain', c.id); acts.appendChild(again); box.appendChild(acts);
    box.appendChild(note);
    var view = views[c.id] = function(){
      var x = find(c.id) || c, p = !!pen[c.id], a = !!adding[c.id];
      sw.disabled = st.disabled = vid.disabled = dl.disabled = sh.disabled = p; again.disabled = a; note.textContent = a ? tt('songCoverAdding') : p ? tt('songCoverPen') : x.unsaved ? tt('svidUnsaved') : ''; return show();
    };
    view();
  }
  function draw(box, c){
    box.appendChild(el('div', 'omSgT', '🎨 ' + tt('songCover'))); delete views[c.id];
    if(c.state === 'cdone'){ done(box, c); return; }
    if(c.state === 'cwork'){
      box.appendChild(el('div', 'omSgS', tt('songCoverWait'))).setAttribute('role', 'status');
      var bar = el('div', 'omSgBar'); bar.appendChild(el('i')); box.appendChild(bar); return;
    }
    nameBox(box, c); box.appendChild(el('div', 'omSgS', tt(c.shots ? 'songCoverHow' : 'songCoverAi'))); strip4(box, c); err(box, c);
    var r = el('div', 'omSgRow omSgActs'); r.appendChild(payBtn('omSgMain', '🎨 ', 'songCoverMake', c.id)); if(nearest(c) && !c.shots) r.appendChild(btn('', '✨ ' + tt('songCoverReady'), function(){ stock(c.id); }));
    if(c.shots) r.appendChild(btn('', '🖼️ ' + tt('songCoverMine'), function(){ mine(c.id); }));
    if((c.shots || 0) < MAX_PICS) picker(box, c, r);
    box.appendChild(r); var note = el('div', 'omSgS', ''); note.setAttribute('role', 'status'); box.appendChild(note);
    (views[c.id] = function(){ var p = !!pen[c.id], a = !!adding[c.id] || p; note.textContent = p ? tt('songCoverPen') : a ? tt('songCoverAdding') : ''; Array.prototype.forEach.call(r.children, function(b){ b.disabled = a; }); })();
  }
  /** بطاقة علقت: بدأت هنا وأُغلقت الصفحة، أو مضت عليها ستّ دقائق. غير ذلك جهازه الآخر يرسمها الآن، ونتيجتها تأتي بالمزامنة */
  function resume(c){
    if(c.state !== 'cwork' || live[c.id]) return;
    var left = (c.at || 0) + 360000 - Date.now();
    if(left > 0 && !K.marked(c.id)){ if(!turn['w' + c.id]) turn['w' + c.id] = setTimeout(function(){ delete turn['w' + c.id]; var x = find(c.id); if(x){ resume(x); K.refresh(c.id); } }, left + 500); return; }
    K.mark(c.id, false); patch(c.id, { state: 'cform', err: tt('songCoverLost') }); K.persist(); // تُحفظ مع رفع العلامة: إغلاق ثانٍ لا يعيدها «أرسم»
  }
  function cardFor(s, from, n){
    return { role: 'assistant', _sys: 'song', content: tt('songCoverAsk'), cards: { kind: 'song', song: { v: 1, pic: 1, id: 'sc' + K.newJob(), n: n, state: 'cform', from: from, sid: s.sid || '', gift: s.gift || '', title: s.title || '', type: s.type || '', mood: s.mood || '', ph: s.ph || '', shots: s.shots || 0, lines: s.lines || [] } } };
  }

  /** بطاقة الغلاف تحت الأغنية — بلا خصم */
  function open(sid, pics){
    var s = find(sid), p = K.projOf(sid), c = null; if(!s || !p) return null;
    p.messages.forEach(function(m){ var x = m && m.cards && m.cards.kind === 'song' && m.cards.song; if(x && x.pic && x.from === sid) c = x; });
    if(!c || (pics && c.state !== 'cform')){
      var msg = cardFor(s, sid, c ? (c.n || 1) + 1 : 1); c = msg.cards.song; p.messages.push(msg);
      if(pics) Object.assign(c, pics); p.updatedAt = Date.now(); K.touch(p); K.persist(); V.redraw();
    }else if(pics){ set(c.id, Object.assign({ at: Date.now() }, pics)); K.persist(); }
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
    var any = typeof pendingAttachments !== 'undefined' && pendingAttachments && pendingAttachments.length, at = any ? attached() : null; if((any && !at) || window.__chatEditRequest) return false;
    var cur = getCurrent(), ms = (cur && cur.messages) || [], sid = '', soon = null, first = true;
    for(var i = ms.length - 1; i >= 0 && i >= ms.length - 12 && !sid && !soon; i--){
      var m = ms[i]; if(!m || m.role !== 'assistant') continue;
      var c = (m.cards && m.cards.kind === 'song' && m.cards.song) || (m._clip && find(m._clip));
      if(!c && first && q < 2) return false; // «سوّ غلاف» بعد شيء غير الأغنية = لذلك الشيء
      if(c && c.v){ if(find(c.from)) sid = c.from; } else if(c && c.state === 'done') sid = c.id; else if(c) soon = c;
      first = false;
    }
    if(!sid && !soon) return false;
    var um = { role: 'user', content: text }, pics = null; if(at){ um.attachments = at; pics = take(at); }
    ms.push(um);
    if(soon){ cur.updatedAt = Date.now(); set(soon.id, Object.assign({ cover: 1 }, pics)); V.show(soon.id); } else if(!open(sid, pics)) return false;
    if(at){ pendingAttachments = []; renderAttachStrip(); }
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
  /** حُذفت المحادثة: أغلفتها وصوره تُحذف من الجهاز معها، إلّا ما بقي في محادثة أخرى */
  function forget(pid){
    var keys = function(on){ var o = {}; state.projects.forEach(function(p){ if((p.id === pid) !== on) return; (p.messages || []).forEach(function(m){ var c = m && m.cards && m.cards.kind === 'song' && m.cards.song; if(!c) return; if(c.pic) o['song-' + c.id + '-bg'] = 1; if(c.ph) o['song-' + c.ph + '-ph'] = 1; }); }); return o; }, gone = keys(true), stay = keys(false);
    Object.keys(gone).forEach(function(k){ if(!stay[k]) idbDel(k).catch(function(e){ __swallow(e, 'cover:del'); }); });
  }
  S.cover = { whole: whole, attached: attached, take: take, add: add, mine: mine, stock: stock, nearest: nearest, letter: letter, fit: fit, lookOf: lookOf, forget: forget, fill: draw, resume: resume, open: open, make: make, send: send, split: split, asks: asks, image: image, compose: compose, square: square, promptOf: promptOf };
})();
