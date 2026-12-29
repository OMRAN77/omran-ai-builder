/* ───────── v-song-cloud: الأغنية على كلّ أجهزته (المالك ٢٦ ديسمبر ٢٠٢٦: «أبيها تشتغل على كل أجهزتي»، «الي اريده مجاني») ─────────
 * بطاقة أغنية ملفّها على هذا الجهاز (ملحّنة أو مقطع مرفوع) تُرفع نسختها إلى حسابه في الخلفيّة، واحدة بعد واحدة، قطعًا (api/_lib/song-cloud.js).
 * والجهاز الآخر لا يحتاج علامة في المحادثة: المعرّف نفسه يُسأل عنه عند التشغيل، ثمّ تبقى نسخته على الجهاز فلا تُنزَّل ثانية.
 * الخادم بلا مفاتيح مخزن (pass، v-song-pass: «اشغله في الهاتف بدون مفتاح») = نسخة عابرة أسبوعًا: الجديدة تُرفع وحدها، والقديمة حين يطلبها جهاز. الحذف مع المحادثة، وما فات (بلا شبكة، من جهاز آخر، بطاقة سقطت
 * بتعديل) يحذفه tidy مرّة في اليوم من محادثات الخادم — غياب البطاقة هنا ليس دليل حذف: الخروج من الحساب يفرّغها. ١٤ لغة بمفاتيح songCloud*. */
(function(){
  'use strict';
  var S = window.__omranSong; if(!S || !S.kit) return;
  var K = S.kit, API = '/api/media?action=song&op=', KEPT = 'aiapp_song_cloud', DAY = 'aiapp_song_cloud_at', WAIT = 'aiapp_song_wait', NEED = 'aiapp_song_need', STOP = 'aiapp_song_stop', MAX = 40 * 1024 * 1024, PART = 4 * 1024 * 1024; // = الخادم
  var off = false, pass = 0, known = false, looked = 0, late = {}, have = {}, took = {}, more = false, full = 0, waitFor = -1, turn = 0, who = '', filling = null, busy = null, q = {}, silent = [], pump = null, fly = {}, todo = {}, since = 0, polling = false, used = Date.now(), quick = 0, soon = 0, at = {}, tried = {}, half = {}, line = Promise.resolve(), oldForget = window.omranClipForget; // at: go · done · full · big · pass
  function list(k){ try{ var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a.filter(function(x){ return typeof x === 'string'; }) : []; }catch(e){ __swallow(e, 'cloud:list'); return []; } }
  function put(k, a){ try{ localStorage.setItem(k, JSON.stringify(a.slice(-800))); }catch(e){ __swallow(e, 'cloud:put'); } }
  function post(op, body, raw, ms){
    body.token = K.token();
    return fetch(API + op, { method: 'POST', headers: { 'Content-Type': raw ? 'application/octet-stream' : 'application/json' }, signal: AbortSignal.timeout(ms || 30000), body: raw ? new Blob([JSON.stringify(body) + '\n', raw]) : JSON.stringify(body) });
  }
  function kept(id){ return at[id] === 'done' || list(KEPT).indexOf(id) !== -1; }
  function mark(id){ var a = list(KEPT); if(a.indexOf(id) === -1){ a.push(id); put(KEPT, a); } }
  function say(id, st){ at[id] = st; var w = K.mounted[id]; if(w && w.__cloud) w.__cloud.textContent = text(id); }
  function text(id){ var st = kept(id) ? 'done' : at[id]; return st ? '☁️ ' + K.tt({ go: 'songCloudGo', done: 'songCloudOk', full: 'songCloudFull', big: 'songCloudBig', pass: 'songPassOk', later: 'songPassLater' }[st]) : ''; }
  async function local(id){ if(K.blobs[id]) return K.blobs[id]; try{ return (await K.here(id)) || null; }catch(e){ __swallow(e, 'cloud:idb'); return null; } }
  /** how: ١ ضُغطت ▶ عليها في جهاز آخر · ٢ تعبر وحدها · لا شيء: جديدة هنا */
  async function send(id, how){
    var own = how === 2;
    if(off || kept(id) || (!own && at[id] === 'pass') || !K.token() || !K.find(id)) return;
    if(own && waitFor === looked) return; // انتهت حصّة اليوم أو سبقه غيره إلى المكان
    var b = await local(id); if(!b || !b.size) return;
    if(b.size > MAX && !pass){ say(id, 'big'); return; }
    var net = typeof navigator !== 'undefined' && navigator.connection; // بيانات الجوّال: الأغنية نعم، والملفّ الكبير ينتظر الواي فاي
    if(!how && b.size > 8 * 1024 * 1024 && net && (net.saveData || net.type === 'cellular')) return;
    try{
      var r = await post('keep', { auto: own ? 1 : 0, id: id, bytes: b.size, chat: String((K.projOf(id) || {}).id || ''), mime: String(b.type || '').split(';')[0] }), d = await K.json(r);
      if(!r.ok) throw new Error('keep ' + r.status);
      if(d.state === 'off'){ off = true; return; }
      pass = d.pass || 0; known = true; rest();
      if(d.state === 'go' && !own) say(id, 'go');
      for(var bad = 0; d.state === 'go';){
        if(!K.find(id)) return; // حُذفت المحادثة أو خرج من حسابه أثناء الرفع
        var i = d.from, q = null;
        try{ r = await post('part', { auto: own ? 1 : 0, id: id, i: i, bytes: b.size, mime: String(b.type || '').split(';')[0] }, b.slice(i * PART, (i + 1) * PART), 180000); q = r.ok ? await K.json(r) : null; if(!q && r.status < 500) throw Object.assign(new Error('part ' + r.status), { stop: 1 }); }
        catch(e){ if(e.stop) throw e; __swallow(e, 'cloud:part'); }
        if(q && q.state) d = q; else if(++bad > 3) throw new Error('part'); else await K.sleep(2000 * bad);
      }
      if(own){ // القديمة تعبر بصمت: لا وعد على بطاقتها بنسخة تبقى أسبوعًا
        if(d.state === 'later'){ waitFor = looked; full++; }else full = 0;
        return;
      }
      if(d.state !== 'later') delete late[id];
      if(d.state === 'done' && d.pass) say(id, 'pass'); // عابرة أسبوعًا: لا علامة «محفوظة»
      else if(d.state === 'done'){
        mark(id); say(id, 'done');
        if((K.find(id) || {}).unsaved){ K.patch(id, { unsaved: 0 }); K.persist(); K.refresh(id); }
      }else say(id, d.state === 'full' || d.state === 'big' ? d.state : how === 1 && (late[id] = (late[id] || 0) + 1) > 1 ? 'later' : ''); // مرّة قد تكون جهازًا آخر يرفعها الآن
    }catch(e){ __swallow(e, 'cloud:send'); if(!own) say(id, ''); }
  }
  /** بمفاتيح المخزن: بطاقات رُسمت قبل أن يُعرف نوع الحفظ تُرفع الآن؛ وبلا مفاتيح تنتظر أن تُطلب */
  function rest(){ var ids = Object.keys(todo); todo = {}; if(!pass) ids.forEach(function(id){ line = line.then(function(){ return send(id); }); }); }
  /** الملفّ · null ليس في حسابه · false تعذّر الآن · 'day' سقف تنزيل اليوم · 'ask' طُلبت من جهازه الآخر · 'big' لا تعبر. القطع التي وصلت تبقى: المحاولة التالية تكمل ولا تبدأ من جديد */
  function get(c, auto){
    var f = fly[c.id]; if(f) return auto || !f.auto ? f : f.then(function(b){ return b === 'day' || b === 'ask' ? get(c) : b; }); // حصّة النقل الصامت ليست حصّة ▶
    f = fly[c.id] = fetchAll(c, auto).finally(function(){ delete fly[c.id]; }); f.auto = auto; return f;
  } // ▶ والسؤال الدوريّ معًا كانا يضعان القطعة نفسها مرّتين
  async function fetchAll(c, auto){
    if(off || !K.token()) return null;
    var h = half[c.id] || (half[c.id] = { parts: [], n: 1, type: '' }), bad = 0;
    while(h.parts.length < h.n){
      try{
        var r = await post('pull', { auto: auto ? 1 : 0, id: c.id, i: h.parts.length }, null, 120000);
        if(r.status === 429) return 'day';
        if(r.status === 413){ delete half[c.id]; return 'big'; }
        if(!r.ok && r.status < 500){ delete half[c.id]; if(r.status !== 404) return false; if((await K.json(r)).error !== 'asked') return null; return 'ask'; }
        if(!r.ok) throw new Error('pull ' + r.status);
        var p = await r.arrayBuffer(); h.n = Number(r.headers.get('X-Song-Parts')) || 1; h.type = r.headers.get('X-Song-Type') || ''; h.pass = Number(r.headers.get('X-Song-Pass')) || 0; h.parts.push(p);
      }catch(e){ __swallow(e, 'cloud:get'); if(++bad > 2) return false; await K.sleep(1000 * bad); }
    }
    delete half[c.id]; if(!K.token() || !K.find(c.id)) return false; // خرج من حسابه أو حذفها أثناء التنزيل: لا تُكتب على الجهاز
    if(h.pass){ pass = h.pass; var o = needs(); if(!(o[c.id] < 0)) o[c.id] = Date.now(); keepNeeds(o); } else { mark(c.id); say(c.id, 'done'); }
    return new Blob(h.parts, { type: h.type });
  }
  /* ── v-song-pass: بلا مفتاح تعبر الأغنية القديمة بالطلب. ▶ هنا يسجّل الطلب ثمّ يسأل حتّى تصل؛ والجهاز الذي فيه الملفّ يرى الطلب حين
     يُفتح أو يُرجع إليه أو يُلمس (وكلّ ثلاث دقائق وهو ظاهر) فيرفعها ── */
  function waits(){ var o = {}; try{ o = JSON.parse(localStorage.getItem(WAIT) || '{}') || {}; }catch(e){ __swallow(e, 'cloud:waits'); } return o; }
  function keepWaits(o){ try{ localStorage.setItem(WAIT, JSON.stringify(o)); }catch(e){ __swallow(e, 'cloud:keepwaits'); } }
  /** ما تناديه البطاقة: كلّ ضغطة تجدّد الانتظار وتعيد السؤال السريع */
  async function want(c){ var b = await get(c); if(b === 'ask'){ var o = waits(); o[c.id] = Date.now(); keepWaits(o); o = needs(); o[c.id] = -Date.now(); keepNeeds(o); back(); } return b; }
  /** الانتظار يُحفظ: يكمل بعد قفل الهاتف وإعادة فتح الصفحة. كلّ ٦ ثوانٍ ثلاث دقائق، ثمّ كلّ دقيقة ما دام التطبيق ظاهرًا، حتّى يومين */
  function back(){ since = Date.now(); if(!polling){ polling = true; poll().catch(function(e){ __swallow(e, 'cloud:poll'); }).then(function(){ polling = false; }); } }
  async function poll(){
    for(var n = 1, turn = 0;; n++){
      var o = waits(), old = Object.keys(o).filter(function(id){ return Date.now() - o[id] > 172800000; });
      if(old.length){ old.forEach(function(id){ delete o[id]; }); keepWaits(o); }
      var ids = Object.keys(o).filter(K.find);
      if(!ids.length || !K.token() || document.hidden) return;
      await K.sleep(6000);
      if(Date.now() - since > 180000 && n % 10) continue;
      for(var i = 0; i < Math.min(5, ids.length); i++){ var c = K.find(ids[turn++ % ids.length]); if(c && !document.hidden) await arrive(c); } // خمس في الجولة، والتالية تكمل بعدها
    }
  }
  async function arrive(c){
    var id = c.id, had = !!(await local(id)), b = had || await get(c), w;
    if(b === false || b === 'ask') return;
    var o = waits(); delete o[id]; keepWaits(o);
    if(had || K.blobs[id]) return; // وصلت بضغطة ▶
    if(!b || typeof b === 'string'){ K.say(id, b === 'big' ? 'songPassBig' : b ? 'songCloudDay' : 'songGone'); return; }
    K.blobs[id] = b; w = K.mounted[id]; if(w && w.__ui) w.__ui.note.textContent = '';
    K.say(id, await Promise.race([K.stash(id, b), K.sleep(4000)]) ? 'songPassCame' : ''); // لا «انحفظت» إلّا بعد أن تُحفظ، ومخزن لا يردّ لا يحبسها
    if(K.expected(id)) K.toggle(id).catch(function(e){ __swallow(e, 'cloud:play'); });
  }
  /* ── v-song-all: «اخر واحد يفتح والبقيه مايفتحون» — كانت كلّ أغنية قديمة تحتاج ▶ وحدها ثمّ رجوعًا للجهاز الآخر. الآن كلّ جهاز يذكر في سؤاله
     المعتاد ما ينقصه من أغاني محادثاته (الأحدث أوّلًا، حتّى ٣٠)، فتُرفع له ثلاثًا في الجولة وتُحفظ عليه بلا ضغطة ── */
  /** هاتف لا يقول نوع شبكته (iPhone) يُعامل كبيانات الجوّال: لا تُصرف باقته وهو لا يدري، و▶ تعمل عليه كما كانت */
  function handheld(){ var v = typeof navigator !== 'undefined' ? navigator : {}, ua = String(v.userAgent || ''); return /Android|iPhone|iPad|Mobile/i.test(ua) || (/Macintosh/.test(ua) && v.maxTouchPoints > 1); }
  function metered(){ var n = (typeof navigator !== 'undefined' && navigator.connection) || {}; return !!n.saveData || n.type === 'cellular' || (!n.type && handheld()); }
  function keepNeeds(o){ try{ localStorage.setItem(NEED, JSON.stringify(o)); }catch(e){ __swallow(e, 'cloud:keepneeds'); } }
  function needs(){ try{ return JSON.parse(localStorage.getItem(NEED) || '{}') || {}; }catch(e){ __swallow(e, 'cloud:needs'); return {}; } }
  /** need: ما ينقص هذا الجهاز · got: ما وصله وحُفظ، فتتنحّى نسخته على الخادم للتالية · mine: ومنه ما ضُغطت ▶ عليه هنا (وقته سالب في السجلّ) */
  async function lacks(){
    var cs = [], seen = {}, miss = [], got = [], mine = [], was = needs(), add = {}, now = Date.now();
    state.projects.slice().sort(function(a, b){ return (b.updatedAt || 0) - (a.updatedAt || 0); }).forEach(function(p){ (p.messages || []).slice().reverse().forEach(function(m){
      var c = m && m.cards && m.cards.kind === 'song' && m.cards.song; if(c && c.id && !c.v && c.state === 'done' && !seen[c.id]){ seen[c.id] = 1; cs.push(c.id); }
    }); });
    for(var i = 0; i < cs.length && i < 200 && miss.length < 120; i++){
      var id = cs[i]; if(have[id] || was[id] === 0 || (K.blobs[id] && !was[id])) continue; // 0: كبيرة لا تعبر
      var b = await Promise.race([idbGet('song-' + id).catch(function(e){ __swallow(e, 'cloud:bad'); return 'bad'; }), K.sleep(4000).then(function(){ return 'slow'; })]);
      if(b === 'slow') return { need: [], got: [], mine: [] };
      if(b === 'bad') continue; // سجلّ تالف: لا يُسكت الجهاز عن بقيّة أغانيه
      if(b){ if(was[id]) (was[id] < 0 ? mine : got).push(id); else have[id] = 1; continue; }
      if(K.blobs[id] || (was[id] && now - Math.abs(was[id]) > 1209600000)) continue; // سُئل عنها أسبوعين ولا جهاز فيه ملفّها
      if(!was[id]) add[id] = now;
      miss.push(id);
    }
    if(metered() || now < paused()) miss = [];
    else{
      var o = needs(); Object.keys(o).forEach(function(k){ if(!seen[k]) delete o[k]; }); for(var k in add) if(o[k] == null) o[k] = add[k]; keepNeeds(o);
      if(miss.length > 30){ turn %= miss.length; miss = miss.slice(turn).concat(miss.slice(0, turn)); turn += 30; } // الخادم يسجّل أوّل ٣٠: أغانٍ ضاع ملفّها لا تحبس ما بعدها
    }
    return { need: miss, got: got.slice(0, 60), mine: mine.slice(0, 60) };
  }
  /** التوقّف ٦ ساعات يبقى بعد إعادة فتح الصفحة: هاتف بلا مساحة كان ينزّل أغنية ويرميها مع كلّ فتحة */
  function paused(){ try{ return Number(localStorage.getItem(STOP)) || 0; }catch(e){ return 0; } }
  function pause(ms){ try{ if(ms) localStorage.setItem(STOP, String(Date.now() + ms)); else localStorage.removeItem(STOP); }catch(e){ __swallow(e, 'cloud:pause'); } }
  /** وصلت نسخة أغنية ناقصة: تُحفظ بصمت */
  async function fill(ids){
    for(var i = 0, n = 0; i < ids.length && Date.now() > paused(); i++){
      var c = K.find(ids[i]); if(!c || document.hidden || !K.token()) break;
      if(waits()[c.id]){ await arrive(c); if(await local(c.id)) n++; continue; } // ضغط ▶ عليها: برسالتها
      if(metered() || took[c.id] || await local(c.id)) continue;
      var b = await get(c, true); if(b === 'day'){ pause(21600000); break; }
      if(!b || typeof b === 'string') continue;
      var put1 = await Promise.race([K.stash(c.id, b, true), K.sleep(60000).then(function(){ return 'slow'; })]);
      if(put1 === 'slow') break; // حفظ بطيء ليس مساحة ممتلئة: كان يوقف النقل ٦ ساعات بعد أوّل أغنية
      if(!put1) pause(21600000); // هاتف بلا مساحة: لا تنزيل يتكرّر
      else if(!K.token() || !K.find(c.id)) idbDel('song-' + c.id).catch(function(e){ __swallow(e, 'cloud:left'); }); // خرج من حسابه أثناء الحفظ
      else{ took[c.id] = 1; n++; }
    }
    return n;
  }
  function hasSong(){ return state.projects.some(function(p){ return (p.messages || []).some(function(m){ var c = m && m.cards && m.cards.kind === 'song' && m.cards.song; return c && !c.v && c.state === 'done'; }); }); }
  /** مرّة واحدة في الطابور لكلّ أغنية: جولة ثانية قبل أن تنتهي الأولى كانت تعيد الصامتة بصفة جديدة فتمسح غيرها. وضغطة ▶ ترفع صفتها.
      والصامتة في طابورها: لا تبدأ إلّا وطابور الجديدة والمضغوطة فارغ، فلا تنتظران على شبكة بطيئة إلّا أغنية واحدة */
  function push(id, how){
    if(how === 1 && at[id] === 'pass') delete at[id];
    if(how === 2){ if(!q[id]){ q[id] = 2; silent.push(id); drain(); } return; }
    var i = silent.indexOf(id), was = q[id]; q[id] = 1;
    if(i !== -1) silent.splice(i, 1); else if(was) return; // تُرفع الآن: تُعاد بصفتها بعد أن تنتهي
    line = line.then(function(){ return go(id); });
  }
  async function go(id){ try{ for(var h = 0; h !== q[id];){ h = q[id]; await send(id, h); } }catch(e){ __swallow(e, 'cloud:want'); } delete q[id]; }
  /** صفحتان في الكمبيوتر نفسه كانتا ترفعان الأغنية نفسها معًا: واحدة بعد الأخرى، والثانية يقال لها «وصلت» */
  function alone(id){ var L = typeof navigator !== 'undefined' && navigator.locks; return L && L.request ? L.request('om-song-up', function(){ return go(id); }).catch(function(e){ __swallow(e, 'cloud:lock'); return go(id); }) : go(id); }
  function drain(){
    if(!pump) pump = (async function(){
      await null;
      while(silent.length){
        for(var l = null; l !== line;){ l = line; await l; }
        var id = silent.shift(); if(!id) break;
        await (line = alone(id));
      }
    })().catch(function(e){ __swallow(e, 'cloud:drain'); }).then(function(){ pump = null; });
  }
  function look(gap){ return busy || (busy = seek(gap).finally(function(){ busy = null; })); }
  async function seek(gap){
    // الكمبيوتر يرفع وصفحته خلف غيرها ساعتين بعد آخر استعمال (المالك يمسك الهاتف وقتها)؛ والهاتف المخفيّ لا يسأل
    if(off || !K.token() || (document.hidden && (handheld() || Date.now() - used > 7200000)) || Date.now() - looked < gap || (known && !pass) || !hasSong()) return;
    looked = Date.now();
    try{
      if(who !== K.token()){ if(who) pause(0); who = K.token(); have = {}; took = {}; } // حساب آخر، أو دخول بعد خروج مسح الجهاز
      var L = await lacks(), r = await post('wants', L), d = await K.json(r); if(!r.ok) return;
      pass = d.pass || 0; known = true;
      rest();
      var ids = Array.isArray(d.ids) ? d.ids : [], auto = d.auto || [], ready = d.ready || [], n = 0, o = needs();
      if(pass && (L.got.length || L.mine.length || (d.big || []).length)){ L.got.concat(L.mine).forEach(function(id){ delete o[id]; have[id] = 1; }); (d.big || []).forEach(function(id){ o[id] = 0; }); keepNeeds(o); }
      more = ready.length > 0;
      if(pass && L.need.length && !soon && quick < 9 && handheld()){ quick++; soon = setTimeout(function(){ soon = 0; look(15000); }, 20000); } // الهاتف يُفتح دقيقة ويُقفل: يسأل كلّ ٢٠ ث في أوّل ثلاث دقائق
      if(ready.length && !filling) filling = fill(ready).catch(function(e){ __swallow(e, 'cloud:fill'); }).then(function(k){ filling = null; if(k) look(0); }); // يخبر الخادم بما استلم
      ids.forEach(function(id){ if(K.find(id) && L.need.indexOf(id) === -1) push(id, 1); });
      var room = Number(d.room) || 0, left = false;
      if(pump) more = true; // دفعة سابقة لم تنتهِ: لا تتراكم
      else if(!metered()) for(var i = 0; i < auto.length; i++){
        var id = auto[i]; if(!K.find(id) || L.need.indexOf(id) !== -1 || q[id]) continue;
        if(n >= 3 || room < 100000){ left = true; break; } // ثلاث في الجولة
        var b = await local(id); if(!b || !b.size) continue;
        if(b.size > room){ left = true; continue; } // كبيرة لا يسعها المكان الآن: لا تحبس ما بعدها
        room -= b.size + 20000; n++; push(id, 2);
      }
      if(left && !n) full++;
      more = more || (left && full < 5); // الجهاز الآخر المغلق لا يُسأل عنه كلّ دقيقة
    }catch(e){ __swallow(e, 'cloud:look'); }
  }
  /* ── الحذف ── */
  function drop(ids){
    put(KEPT, list(KEPT).filter(function(x){ return ids.indexOf(x) === -1; })); ids.forEach(function(id){ delete at[id]; delete have[id]; });
    line = line.then(async function(){ if(K.token()) for(var i = 0; i < ids.length; i += 40) await post('forget', { ids: ids.slice(i, i + 40) }, null, 120000); }).catch(function(e){ __swallow(e, 'cloud:drop'); });
  }
  async function tidy(){
    try{
      if(off || !K.token() || Date.now() - (Number(localStorage.getItem(DAY)) || 0) < 72000000) return;
      var r = await post('tidy', {}, null, 120000), d = await K.json(r); if(!r.ok) return;
      if(d.state === 'off'){ off = true; return; }
      if(d.pass){ pass = d.pass; return; }
      localStorage.setItem(DAY, String(Date.now()));
      if(Array.isArray(d.ids)) put(KEPT, d.ids); // ما لم يعد في حسابه يُرفع ثانية حين تُرسم بطاقته
    }catch(e){ __swallow(e, 'cloud:tidy'); }
  }
  window.omranClipForget = function(pid){
    try{
      var ids = {}, each = function(p, f){ (p.messages || []).forEach(function(m){ var c = m && m.cards && m.cards.kind === 'song' && m.cards.song; if(c && !c.v && c.state === 'done') f(c.id); }); };
      state.projects.forEach(function(p){ if(p.id === pid) each(p, function(id){ ids[id] = 1; }); });
      state.projects.forEach(function(p){ if(p.id !== pid) each(p, function(id){ delete ids[id]; }); });
      if(!off && Object.keys(ids).length) drop(Object.keys(ids));
    }catch(e){ __swallow(e, 'cloud:gone'); }
    if(typeof oldForget === 'function') oldForget(pid);
  };
  /* ── سطر البطاقة: رسمُها هو ما يضع ملفّها في طابور الرفع، مرّة لكلّ فتحة ── */
  function add(box, c, w){
    w.__cloud = K.el('div', 'omSgS omSgHint', text(c.id)); w.__cloud.setAttribute('role', 'status'); box.appendChild(w.__cloud);
    if(waits()[c.id] && !K.blobs[c.id]) local(c.id).then(function(b){ if(!b && w.__ui && !w.__ui.hint.textContent) K.say(c.id, 'songPassAsk'); }); // ما زالت في الطريق بعد إعادة فتح الصفحة
    if(off || kept(c.id) || tried[c.id] || !K.token()) return;
    tried[c.id] = 1;
    var fresh = !!K.blobs[c.id]; // سُوّيت أو أُرفقت الآن؛ والقديمة بلا مفتاح تنتظر أن يطلبها جهاز
    // الجديدة لا تنتظر السؤال: قد تكتمل والصفحة مخفيّة فلا يُسأل. والقديمة تنتظر أوّل سؤال ينجح
    line = line.then(function(){ return fresh || look(9000); }).then(function(){ if(!fresh && !known) todo[c.id] = 1; else if(!pass || fresh) return send(c.id); }).then(function(){ if(known && !pass) return tidy(); }).catch(function(e){ __swallow(e, 'cloud:line'); });
  }
  S.cloud = { line: add, get: want, wake: back, look: look, idle: function(){ return Promise.resolve(pump).then(function(){ return line; }); } };
  if(list(KEPT).length) line = line.then(tidy);
  if(typeof window.addEventListener === 'function'){
    var here = function(){ if(!document.hidden){ quick = 0; look(9000); back(); } }, touch = function(){ used = Date.now(); look(50000); };
    window.addEventListener('focus', here); document.addEventListener('visibilitychange', here);
    ['pointerdown', 'keydown'].forEach(function(ev){ window.addEventListener(ev, touch, { passive: true, capture: true }); });
    setTimeout(here, 6000); setInterval(function(){ look(more || Date.now() - used < 600000 ? 50000 : 170000); }, 60000);
  }
})();
