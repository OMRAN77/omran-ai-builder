/* ───────── v-song-video: «فيديو للأغنية» (المالك ٢٦ ديسمبر ٢٠٢٦: «في الأغاني أو الشيلة تضيف لي ميزة فيديو، يطلب شو في الفيديو») ─────────
 * زرّ في بطاقة الأغنية الجاهزة (app-45)، أو «سوّ لها فيديو…» في المحادثة، أو «سوّ شيلة … مع فيديو» ← بطاقة تسأل «شو تبي يطلع في الفيديو؟»:
 *   vform   الوصف، المقاس، الكلمات على الفيديو أو بدونها، وزرّ عليه السعر — الخصم بضغطته وحدها.
 *   vgen    محرّك الفيديو القائم وبسعره القائم (minimax-create: للمشتركين، وردّ النقاط عند الفشل كما هو). رقم المهمّة يُحفظ: إعادة الفتح = سؤال لا دفع ثانٍ.
 *   vmix    التركيب داخل الجهاز (ffmpeg.wasm، نسخة محرّر الفيديو نفسها): المشاهد تتداخل وتدور بلا قطع بطول الأغنية، والأغنية صوتها، والكلمات فوقها.
 *           المشهد محفوظ قبله، فتعثّره يُعاد مجّانًا.
 *   vdone   مشغّل، مشاركة، تنزيل، و«زيد مشهد» (مشهد آخر بسعره، حتّى ٤).
 * البطاقة نوعها song ومعها v:1 فأدوات app-45 (find/patch/set…) تخدمها. المشاهد والناتج في IndexedDB على الجهاز (song-<id>-<n> · song-<id>).
 * DOM بـtextContent وحده. ١٤ لغة بمفاتيح svid*. لا اسم مزوّد في أيّ نصّ. */
(function(){
  'use strict';
  var S = window.__omranSong; if(!S || !S.kit) return;
  var K = S.kit, el = K.el, btn = K.btn, tt = K.tt, fill = K.fill, find = K.find, set = K.set, patch = K.patch;
  var MAX_CLIPS = 4, MAX_DESC = 600, CLIP_SEC = 10, FPS = 24, FADE = 0.75, STALL_MS = 4 * 60000, MIX_MS = 25 * 60000, POLL_MS = 8000, LIFE_MS = 15 * 60000, OLD_MS = 35 * 60000;
  var live = {}, clips = {}, urls = {}, bars = {}, why = {};
  var LOOK = '\nSilent visual footage for a music video, cinematic light, smooth steady camera, rich natural detail. Keep the picture free of captions, letters, logos and watermarks.';
  var GULF = ' Unless the description says otherwise, set it in the United Arab Emirates.';

  function cost(){ return Number(window.__omranCosts && window.__omranCosts.minimax_video) || 0; }
  function priced(k){ return K.isOwner() || !cost() ? tt(k) : tt(k) + ' — ' + fill(tt('songPts'), { n: cost() }); }
  function dims(shape){ return shape === 'square' ? { w: 1080, h: 1080 } : shape === 'wide' ? { w: 1280, h: 720 } : { w: 720, h: 1280 }; }
  function r2(n){ return Math.round(n * 100) / 100; }

  /* ───── أوامر التركيب (دوالّ خالصة) ───── */
  /** المشاهد تتداخل، وآخرها يتداخل مع أوّل ثانية من الأوّل: يدور بلا قطع ولا حركة معكوسة.
      كلّ مدّة تُضبط على إطار كامل (tpad ثمّ trim) والناتج بعدد إطارات محدّد: xfade في نسخة المتصفّح يدور بلا نهاية إن نقصه إطار من آخر تداخل. */
  function loopArgs(durs, d, words){
    var norm = 'fps=' + FPS + ',scale=' + d.w + ':' + d.h + ':force_original_aspect_ratio=increase,crop=' + d.w + ':' + d.h + ',setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=1';
    var fr = function(n){ return String(Math.round(n / FPS * 1e4) / 1e4); };
    var cut = function(from, to){ return ',trim=start_frame=' + from + ':end_frame=' + to + ',setpts=PTS-STARTPTS'; };
    var a = ['-hide_banner', '-y'], fc = [], n = durs.length, F = Math.round(FADE * FPS), len = 0, cur = 'a0';
    durs = durs.map(function(t){ return Math.floor((t - 0.1) * FPS); });
    for(var i = 0; i < n; i++) a.push('-i', 'c' + (i + 1) + '.mp4');
    a.push('-i', 'c1.mp4');
    fc.push('[0:v]' + norm + cut(F, durs[0]) + '[a0]'); len = durs[0] - F;
    for(i = 1; i <= n; i++){
      var last = i === n;
      fc.push('[' + i + ':v]' + norm + cut(0, last ? F + 2 : durs[i]) + '[b' + i + ']');
      fc.push('[' + cur + '][b' + i + ']xfade=transition=fade:duration=' + fr(F) + ':offset=' + fr(len - F) + '[a' + i + ']');
      cur = 'a' + i; if(!last) len = len - F + durs[i];
    }
    return { len: len / FPS, args: a.concat(['-filter_complex', fc.join(';'), '-map', '[' + cur + ']', '-frames:v', String(len), '-an', '-c:v', 'libx264', '-preset', words ? 'ultrafast' : 'veryfast', '-crf', words ? '18' : '21', '-bf', '0', '-g', String(FPS * 2), '-pix_fmt', 'yuv420p', 'loop.mp4']) };
  }
  /* v-song-cover: غلاف ثابت — ١٢ إطارًا في الثانية تكفي لحركة الكلمات، ونصف وقت التركيب على الهاتف */
  function stillArgs(d, words){
    return ['-hide_banner', '-y', '-loop', '1', '-framerate', '12', '-i', 'cover.jpg', '-vf', 'scale=' + d.w + ':' + d.h + ',setsar=1,format=yuv420p', '-frames:v', '48', '-an', '-c:v', 'libx264', '-preset', words ? 'ultrafast' : 'veryfast', '-crf', words ? '16' : '19', '-bf', '0', '-g', '24', '-pix_fmt', 'yuv420p', 'loop.mp4'];
  }
  function finalArgs(dur, words, y){
    var a = ['-hide_banner', '-y', '-stream_loop', '-1', '-i', 'loop.mp4'];
    if(words) a.push('-f', 'concat', '-safe', '0', '-i', 'words.txt');
    a.push('-i', 'song.bin');
    if(words) a.push('-filter_complex', '[0:v][1:v]overlay=0:' + y + ':eof_action=repeat,format=yuv420p[v]', '-map', '[v]', '-map', '2:a:0', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-maxrate', '4M', '-bufsize', '8M', '-g', String(FPS * 2));
    else a.push('-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy');
    return a.concat(['-c:a', 'aac', '-b:a', '192k', '-t', String(r2(dur)), '-movflags', '+faststart', 'out.mp4']);
  }
  /** ما يظهر على الشاشة ومتى: العنوان في المقدّمة، ثمّ كلّ سطر حتّى تاليه (٩ ثوانٍ على الأكثر)، والفراغ بينهما فارغ */
  function cues(c, dur){
    var st = S.starts(c, dur), ls = c.lines || [], out = [], at = 0;
    var push = function(t, a, b){ if(b - a < 0.05) return; if(a > at + 0.05) out.push({ t: '', d: r2(a - at) }); out.push({ t: t, d: r2(b - Math.max(a, at)) }); at = b; };
    if(ls.length && st[0] > 1.5 && c.title) push(c.title, 0.3, Math.min(st[0] - 0.3, 6));
    for(var i = 0; i < ls.length; i++){
      /* أسطر بزمن واحد (المحاذاة تعطيها أحيانًا) تتقاسم الوقت حتّى أوّل زمن بعدها — كانت تؤخّر كلّ ما يليها */
      var j = i + 1; while(j < ls.length && !(st[j] > st[i])) j++;
      var a = Math.max(at, st[i] || 0), end = Math.min(dur, j < ls.length ? st[j] : dur);
      push(ls[i].t, a, Math.min(a + (end - a) / (j - i), a + 9));
    }
    if(at < dur) out.push({ t: '', d: r2(dur - at + 1) });
    return out;
  }
  function durOf(log){ var m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(log); return m ? m[1] * 3600 + m[2] * 60 + Number(m[3]) : 0; }

  /* ───── سطر الكلمات صورة شفّافة (المتصفّح يشكّل العربيّة صحيحة) ───── */
  function wrap(g, text, max){
    var out = [], cur = '';
    String(text).split(/\s+/).forEach(function(w){ var n = cur ? cur + ' ' + w : w; if(cur && g.measureText(n).width > max){ out.push(cur); cur = w; } else cur = n; });
    if(cur) out.push(cur);
    return out;
  }
  function drawLine(text, w, h){
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var g = cv.getContext('2d'), fam = 'sans-serif', px = 54, rows = [];
    try{ fam = getComputedStyle(document.body).fontFamily || fam; }catch(e){ __swallow(e, 'svid:font'); }
    if(text){
      do{ g.font = '800 ' + px + 'px ' + fam; rows = wrap(g, text, w * 0.88); if(rows.length <= 3 && rows.every(function(r){ return g.measureText(r).width <= w * 0.94; })) break; px -= 4; }while(px > 26);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.direction = /[\u0590-\u08FF]/.test(text) ? 'rtl' : 'ltr';
      var lh = px * 1.42, y = h / 2 - lh * (rows.length - 1) / 2;
      rows.forEach(function(r, i){
        g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 16; g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = px * 0.16; g.strokeText(r, w / 2, y + i * lh);
        g.shadowBlur = 0; g.shadowColor = 'transparent'; g.fillStyle = '#fff'; g.fillText(r, w / 2, y + i * lh);
      });
    }
    return new Promise(function(res, rej){ cv.toBlob(function(b){ if(b) res(b); else rej(new Error('canvas')); }, 'image/png'); });
  }

  /* ───── ffmpeg داخل الجهاز ───── */
  function within(p, ms, what){ var t; return Promise.race([p, new Promise(function(_, no){ t = setTimeout(function(){ no(new Error(what + ' timeout')); }, ms); })]).finally(function(){ clearTimeout(t); }); }
  async function engine(){
    var mod = await import('/ffmpeg/lib/index.js'), f = new mod.FFmpeg();
    try{ await within(f.load({ coreURL: '/ffmpeg/core/ffmpeg-core.js', wasmURL: '/ffmpeg/core/ffmpeg-core.wasm', classWorkerURL: '/ffmpeg/lib/worker.js' }), 180000, 'engine'); }
    catch(e){ kill(f); throw e; }
    return f;
  }
  function kill(f){ try{ f.terminate(); }catch(e){ __swallow(e, 'svid:kill'); } }
  async function u8(b){ return new Uint8Array(await b.arrayBuffer()); }
  async function assemble(c, parts, song, onPct){
    var f = await S.video.engine(), log = [], span = 0, base = 0, share = 1, best = -1, idle = 0;
    f.on('log', function(e){
      var m = String((e && e.message) || ''); log.push(m); if(log.length > 300) log.shift();
      var x = span && /time=(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(m);
      var at = x ? x[1] * 3600 + x[2] * 60 + Number(x[3]) : 0;
      if(x && at > best){ best = at; idle = 0; }
      if(x) onPct(Math.min(99, Math.round(100 * (base + share * Math.min(1, at / span)))));
    });
    var run = async function(args){
      best = -1; idle = 0; var iv = 0, ticks = 0, code;
      /* دقّات لا ساعة: صفحة جمّدها الهاتف في الخلفيّة لا تُحسب متوقّفة */
      try{ code = await Promise.race([f.exec(args), new Promise(function(_, no){ iv = setInterval(function(){ if(++idle * 10000 > STALL_MS || ++ticks * 10000 > MIX_MS) no(new Error('mix stalled')); }, 10000); })]); }
      finally{ clearInterval(iv); }
      if(code !== 0) throw new Error('mix ' + code + ' ' + log.slice(-3).join(' | ').slice(0, 300));
    };
    var probe = async function(name){ log.length = 0; await f.exec(['-hide_banner', '-i', name]); return durOf(log.join('\n')); }; // يرجع خطأ دائمًا (بلا مخرج): المدّة في السجلّ
    try{
      var d = dims(c.shape), durs = [], i, words = c.words !== false && (c.lines || []).length > 0;
      if(c.still) await f.writeFile('cover.jpg', await u8(parts[0]));
      else for(i = 0; i < parts.length; i++){
        await f.writeFile('c' + (i + 1) + '.mp4', await u8(parts[i]));
        var t = await probe('c' + (i + 1) + '.mp4'); if(!(t > FADE * 3)) throw new Error('clip ' + (i + 1) + ' duration ' + t);
        durs.push(t);
      }
      await f.writeFile('song.bin', await u8(song));
      var dur = await probe('song.bin'); if(!(dur > 3)) throw new Error('song duration ' + dur);
      var lp = c.still ? { len: 4, args: stillArgs(d, words) } : loopArgs(durs, d, words), y = 0;
      var of = c.still && find(c.still), low = !!(of && of.look && of.look.place === 'bottom'); // الاسم أسفل الغلاف ← الكلمات فوق
      span = lp.len; share = words ? 0.15 : 0.85; await run(lp.args);
      if(words){
        var h = Math.round(d.h * (c.shape === 'wide' ? 0.34 : c.still ? 0.28 : 0.24) / 2) * 2, list = cues(c.still ? Object.assign({}, c, { title: '' }) : c, dur), txt = 'ffconcat version 1.0\n', seen = {}, n = 0;
        y = Math.round(d.h * (c.shape === 'wide' ? 0.63 : c.still ? (low ? 0.02 : 0.7) : 0.62));
        for(i = 0; i < list.length; i++){
          var q = list[i]; if(!seen['_' + q.t]){ seen['_' + q.t] = 'w' + (n++) + '.png'; await f.writeFile(seen['_' + q.t], await u8(await S.video.draw(q.t, d.w, h))); }
          txt += 'file ' + seen['_' + q.t] + '\nduration ' + q.d + '\n';
        }
        await f.writeFile('words.txt', new TextEncoder().encode(txt));
      }
      base = share; share = 1 - base; span = dur; await run(finalArgs(dur, words, y));
      var out = await f.readFile('out.mp4');
      if(!out || out.length < 20000) throw new Error('empty video');
      return new Blob([out], { type: 'video/mp4' });
    }finally{ kill(f); }
  }

  /* ───── المشهد من المحرّك ───── */
  function msgFor(d, status){
    var code = String((d && d.error) || '');
    if(code === 'video_subscribers') return tt('plansWhyVideoSubs');
    if(code === 'points_insufficient') return tt('plansWhyPoints');
    if(code === 'video_cooldown') return fill(tt('axVideoCooldown'), { m: Math.max(1, Math.ceil((Number(d.retryAfter) || 180) / 60)) });
    if(code === 'video_rejected') return tt(d.reason === 'real_person' ? 'vidRealPerson' : 'vidRejected');
    if(code === 'unavailable') return tt('svcPaused');
    if(code === 'video_busy') return tt('vidBusy');
    if(code === 'auth_required' || status === 401) return tt('songELogin');
    return tt('svidEFail');
  }
  function back(id, err){ K.mark(id, false); set(id, { state: 'vform', task: '', err: err || '' }); } // المشاهد السابقة تبقى: «رجوع للفيديو»
  function songRef(c){ return find(c.from) || { id: c.from, gift: c.gift, sid: c.sid }; }
  async function make(id){
    var c = find(id); if(!c || live[id] || c.state !== 'vform') return;
    if(!K.token()){ if(typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); return; }
    var desc = String(c.desc || '').trim();
    if(desc.replace(/\s/g, '').length < 3){ set(id, { err: tt('svidEDesc') }); return; }
    if((c.clips || 0) >= MAX_CLIPS) return;
    /* المجّانيّ يُقال له قبل تنزيل محرّك التركيب؛ والمجهول يحسمه الخادم */
    var ms = window.__omranMediaStatus;
    if(!K.isOwner() && window.__omranPlan === 'free' && ms && !ms.mix && !ms.video){ set(id, { err: tt('plansWhyVideoSubs') }); if(typeof window.omranOpenPlans === 'function') window.omranOpenPlans('subs', 'media'); return; }
    live[id] = 'gen'; set(id, { state: 'vgen', task: '', got: 0, t0: Date.now(), err: '' });
    try{
      /* قبل أيّ خصم: الأغنية والمشاهد السابقة على هذا الجهاز، والجهاز يشغّل التركيب */
      if(!(await K.blobOf(songRef(c)))){ back(id, tt(K.lost(c.from))); return; }
      if(!(await clipsOf(c))){ back(id, tt('svidGone')); return; }
      try{ kill(await S.video.engine()); }catch(e){ __swallow(e, 'svid:engine'); back(id, tt('svidEEngine')); return; }
      K.mark(id, true);
      var r, d;
      try{
        r = await fetch('/api/video?action=minimax-create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(120000), body: JSON.stringify({
          token: K.token(), confirmed: true, quality: 'fast', durationSeconds: CLIP_SEC, ratio: c.shape === 'wide' ? '1280:720' : '720:1280',
          promptText: desc.slice(0, MAX_DESC) + LOOK + (c.type === 'gulf' || c.type === 'shela' ? GULF : '') }) });
        d = await K.json(r);
      }catch(e){ __swallow(e, 'svid:create'); back(id, tt('svidELost')); return; }
      if(!r.ok || !d.task_id){ back(id, !d.error && (r.ok || r.status >= 500) ? tt('svidELost') : msgFor(d, r.status)); return; } // بوّابة سقطت بلا جسم: لا نعرف هل خُصم
      set(id, { task: String(d.task_id) });
      await follow(id);
    }finally{ delete live[id]; K.refresh(id); K.wallet(); }
  }
  /** يسأل عن المهمّة حتّى تُحسم. لا طلب مدفوع هنا أبدًا؛ وما لم نره يبقى «شوف النتيجة» */
  async function follow(id){
    var until = Date.now() + LIFE_MS, bad = 0, c = find(id), url = '';
    while(c && c.task && Date.now() < until){
      var r = null, d = null;
      try{ r = await fetch('/api/video?action=minimax-status&task_id=' + encodeURIComponent(c.task), { signal: AbortSignal.timeout(30000) }); d = await K.json(r); }catch(e){ __swallow(e, 'svid:status'); }
      if(d && d.status === 'SUCCEEDED' && d.output && d.output[0]){ url = d.output[0]; patch(id, { got: 1 }); break; }
      if(d && d.error === 'unavailable' && c.got){ set(id, { err: tt('svcPaused') }); return; } // سُلّم عند الخادم: الانقطاع لا يمحو مهمّته
      if(d && (d.status === 'FAILED' || d.error === 'unavailable')){ back(id, tt(c.got ? 'svidExpired' : d.error === 'unavailable' ? 'svcPaused' : 'svidEFail')); return; }
      if(d && d.status === 'RUNNING') bad = 0; else if(++bad >= 6) break;
      await K.sleep(POLL_MS); c = find(id);
    }
    c = find(id); if(!c) return;
    var b = url ? await grab(url) : null;
    if(!b){ set(id, { err: tt('songOffline') }); return; } // المهمّة لا تُنسى إلّا بجواب صريح من الخادم: المشهد مدفوع
    var n = (c.clips || 0) + 1, ts = (c.tasks || []).slice(), kept = await keep(id + '-' + n, b); ts[n - 1] = c.task;
    K.mark(id, false);
    set(id, { state: 'vmix', clips: n, tasks: ts, task: '', got: 0, desc: '', err: '', unsaved: kept ? 0 : 1 });
    await mix(id);
  }
  async function keep(k, b){ clips[k] = b; try{ await idbSet('song-' + k, b); return true; }catch(e){ __swallow(e, 'svid:keep'); return false; } }
  /** مشهد لم يُحفظ على الجهاز: يُطلب ملفّه من مهمّته نفسها — سؤال بلا خصم، ما دام الملفّ باقيًا */
  async function refetch(task, k){
    try{
      var d = await K.json(await fetch('/api/video?action=minimax-status&task_id=' + encodeURIComponent(task), { signal: AbortSignal.timeout(30000) }));
      var b = d.status === 'SUCCEEDED' && d.output && d.output[0] ? await grab(d.output[0]) : null;
      if(b) await keep(k, b);
      return b;
    }catch(e){ __swallow(e, 'svid:refetch'); return null; }
  }
  async function grab(url){
    var tries = [['/api/video-download?url=' + encodeURIComponent(url), { Authorization: 'Bearer ' + K.token() }], [url, null]];
    for(var i = 0; i < tries.length; i++){
      try{ var r = await fetch(tries[i][0], { headers: tries[i][1] || {}, signal: AbortSignal.timeout(180000) }), b = r.ok ? await r.blob() : null; if(b && b.size > 20000) return b; }catch(e){ __swallow(e, 'svid:grab'); }
    }
    return null;
  }
  /** المشاهد المحفوظة بترتيبها، أو null إن نقص واحد (جهاز آخر) */
  async function clipsOf(c){
    if(c.still){ var pic = S.cover && find(c.still) ? await S.cover.image(find(c.still)) : null; return pic ? [pic] : null; }
    var out = [];
    for(var i = 1; i <= (c.clips || 0); i++){
      var k = c.id + '-' + i, b = clips[k] || null;
      if(!b){ try{ b = await idbGet('song-' + k); }catch(e){ __swallow(e, 'svid:idb'); } }
      if(!b && c.tasks && c.tasks[i - 1]) b = await refetch(c.tasks[i - 1], k);
      if(!b) return null;
      out.push(clips[k] = b);
    }
    return out;
  }
  async function mix(id){
    var c = find(id); if(!c || live[id] === 'mix') return;
    var was = live[id], ready = c.state === 'vdone'; live[id] = 'mix'; bars[id] = 0; delete why[id]; set(id, { state: 'vmix', err: '' });
    try{
      var parts = await clipsOf(c), song = await K.blobOf(songRef(c));
      if(ready && (!parts || !parts.length || !song)){ why[id] = tt(song ? 'svidGone' : K.lost(c.from)); set(id, { state: 'vdone', err: '' }); return; } // فيديو جاهز على جهاز آخر لا يصير خطأ أحمر هنا
      if(!parts || !parts.length || !song){ set(id, { err: tt(song ? 'svidGone' : K.lost(c.from)) }); return; }
      var out = await S.video.assemble(c, parts, song, function(p){ bars[id] = p; paint(id); });
      if(urls[id]){ try{ URL.revokeObjectURL(urls[id]); }catch(e){ __swallow(e, 'svid:revoke'); } delete urls[id]; }
      K.blobs[id] = out;
      var kept = true; try{ await idbSet('song-' + id, out); }catch(e){ kept = false; __swallow(e, 'svid:keep-out'); }
      K.eachMsg(id, function(m, song){ delete m._sys; m.content = '🎬 ' + (song.title || tt('svidReady')); }); // ناتج مولَّد: وسمه يظهر تحته
      set(id, { state: 'vdone', err: '', bytes: out.size, mixed: parts.length, unsaved: kept ? 0 : 1 });
      if((c.clips || 0) < 2) redraw(); // نصّ الرسالة تغيّر
    }catch(e){ __swallow(e, 'svid:mix'); var u = find(id); set(id, { err: tt(u && u.unsaved ? 'svidUnsaved' : 'svidEMix') }); }
    finally{ if(was) live[id] = was; else delete live[id]; K.refresh(id); }
  }
  /** إعادة الرسم لا تُسقط ردًّا يُكتب الآن في المحادثة نفسها: فقاعته ليست من الرسائل فتُعاد في اللحظة نفسها */
  function redraw(){
    try{
      if(typeof renderAll === 'function') renderAll(true);
      var r = typeof __omranRuns !== 'undefined' && __omranRuns[String(state.currentId)], b = r && r.thinking;
      if(b && !b.__gone && !b.isConnected && typeof messagesEl !== 'undefined' && messagesEl) messagesEl.appendChild(b);
    }catch(e){ __swallow(e, 'svid:render'); }
  }
  /* صوت واحد في اللحظة: ما يوقف الأغنية (صوت الردود، مها، المكالمات، الأغنية نفسها) يوقف الفيديو */
  var playing = null, hush = window.omranSongPause, sings = window.omranSongPlaying;
  window.omranSongPlaying = function(){ return !!(sings && sings()) || !!(playing && !playing.paused && !playing.ended); };
  window.omranSongPause = function(){ if(hush) hush(); try{ if(playing && !playing.paused) playing.pause(); }catch(e){ __swallow(e, 'svid:pause'); } };
  function paint(id){ var w = K.mounted[id], i = w && w.__svBar; if(i){ i.style.width = Math.max(3, bars[id] || 0) + '%'; w.__svPct.textContent = (bars[id] || 0) + '%'; } }

  /* ───── البطاقة ───── */
  function row(box){ var r = el('div', 'omSgRow omSgActs'); box.appendChild(r); return r; }
  function fileName(c){ return (String(c.title || 'om ai').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 60) || 'om ai') + '.mp4'; }
  function err(box, c){ if(!c.err) return; var e = el('div', 'omSgErr', c.err); e.dir = 'auto'; e.setAttribute('role', 'alert'); box.appendChild(e); }
  function form(box, c){
    var more = !!c.clips;
    var ta = el('textarea', 'omSgArea'); ta.style.minHeight = '84px'; ta.dir = 'auto'; ta.maxLength = MAX_DESC; ta.value = c.desc || ''; ta.placeholder = tt('svidPh'); ta.setAttribute('aria-label', tt(more ? 'svidAskMore' : 'svidAsk'));
    var keep = 0;
    ta.addEventListener('input', function(){ patch(c.id, { desc: ta.value }); clearTimeout(keep); keep = setTimeout(K.persist, 600); });
    ta.addEventListener('keydown', function(ev){ ev.stopPropagation(); });
    box.appendChild(el('div', 'omSgS', tt(more ? 'svidAskMore' : 'svidAsk'))); box.appendChild(ta);
    if(!more) K.chips(box, c, 'shape', [['tall', '📱 ' + tt('svidTall')], ['wide', '🖥️ ' + tt('svidWide')]], tt('svidShape'));
    if((c.lines || []).length) K.chips(box, c, 'words', [[true, tt('svidWordsOn')], [false, tt('svidWordsOff')]], tt('svidWords'));
    if(!more) box.appendChild(el('div', 'omSgS', tt('svidNote')));
    err(box, c);
    var r = row(box), b = btn('omSgMain', '🎬 ' + priced(more ? 'svidMore' : 'svidMake'), function(){ make(c.id); }); r.appendChild(b);
    if(more) r.appendChild(btn('', tt('svidBack'), function(){ set(c.id, { state: 'vdone', err: '' }); }));
    if(!cost() && typeof window.omranLoadCosts === 'function') window.omranLoadCosts().then(function(){ b.textContent = '🎬 ' + priced(more ? 'svidMore' : 'svidMake'); }, function(e){ __swallow(e, 'svid:cost'); });
  }
  function done(box, c, w){
    var v = el('video', 'omSgVideo'); v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'metadata';
    v.style.aspectRatio = c.still ? '1/1' : c.shape === 'wide' ? '16/9' : '9/16'; if(c.shape !== 'wide') v.style.maxWidth = c.still ? '360px' : '300px';
    v.setAttribute('aria-label', c.title || tt('svidReady'));
    v.addEventListener('play', function(){ if(playing === v) playing = null; try{ if(typeof stopAllSpeaking === 'function') stopAllSpeaking(); }catch(e){ __swallow(e, 'svid:hush'); } playing = v; });
    var note = el('div', 'omSgS', ''); note.setAttribute('role', 'status');
    var r = el('div', 'omSgRow omSgActs');
    /* الملفّ ليس هنا (لم يُحفظ، أو جهاز آخر): المشهد يُستعاد من مهمّته ويُركَّب بلا دفع */
    var gone = function(){
      note.textContent = why[c.id] || tt('svidGone'); v.style.display = 'none';
      if(!c.task && (c.still || (c.tasks || []).length) && !r.__re){ r.__re = 1; r.appendChild(btn('omSgMain', '🔁 ' + tt('svidRemix'), function(){ mix(c.id); })); }
    };
    K.blobOf({ id: c.id }).then(function(b){ if(!b){ gone(); return; } v.src = urls[c.id] || (urls[c.id] = URL.createObjectURL(b)); }, function(e){ __swallow(e, 'svid:load'); gone(); });
    box.appendChild(v);
    var withBlob = function(fn){ return function(){ K.blobOf({ id: c.id }).then(function(b){ if(b) fn(b); else gone(); }).catch(function(e){ __swallow(e, 'svid:blob'); }); }; };
    box.appendChild(r);
    r.appendChild(btn('omSgMain', tt('shareNextBtn'), withBlob(function(b){ window.omranShareMedia({ src: b, name: fileName(c), kind: 'video', download: function(){ msgSaveExport(b, fileName(c)); } }); })));
    r.appendChild(btn('', '⬇️ ' + tt('officeDownload'), withBlob(function(b){ msgSaveExport(b, fileName(c)); })));
    if(c.task) r.appendChild(btn('', tt('songCheck'), function(){ recheck(c.id); })); // مشهد جديد لم يصل بعد
    else if((c.mixed || 0) < (c.clips || 0)) r.appendChild(btn('', '🔁 ' + tt('svidRemix'), function(){ mix(c.id); }));
    else if(!c.still && (c.clips || 0) < MAX_CLIPS) r.appendChild(btn('', '➕ ' + tt('svidMore'), function(){ set(c.id, { state: 'vform', err: '' }); }));
    if(c.unsaved) note.textContent = tt('svidUnsaved');
    box.appendChild(note);
  }
  function wait(box, c, w){
    var mixing = c.state === 'vmix';
    if(c.err){
      err(box, c); var r = row(box);
      if(mixing){
        r.appendChild(btn('omSgMain', '🔁 ' + tt('svidRemix'), function(){ mix(c.id); }));
        if(!c.still) r.appendChild(btn('', '⬇️ ' + tt('svidClip'), function(){ clipsOf(c).then(function(p){ if(p && p.length) msgSaveExport(p[p.length - 1], fileName(c)); }).catch(function(e){ __swallow(e, 'svid:clip'); }); }));
      }
      else r.appendChild(btn('omSgMain', tt('songCheck'), function(){ recheck(c.id); }));
      if(c.bytes) r.appendChild(btn('', tt('svidBack'), function(){ set(c.id, { state: 'vdone', err: '' }); })); // الفيديو السابق لا يُحجب بتعثّر الجديد
      return;
    }
    var h = el('div', 'omSgS', ''), say = el('span', '', tt(mixing ? 'svidMixing' : 'svidWorking')); say.setAttribute('role', 'status'); h.appendChild(say); box.appendChild(h); // النسبة خارج ما يُنطق
    var bar = el('div', 'omSgBar'), i = el('i'); bar.appendChild(i); box.appendChild(bar);
    if(mixing){ i.style.animation = 'none'; w.__svBar = i; w.__svPct = el('span', 'omSgTime', ''); h.appendChild(document.createTextNode(' ')); h.appendChild(w.__svPct); paint(c.id); }
    box.appendChild(el('div', 'omSgS', tt(mixing ? 'svidMixingSub' : 'svidWorkingSub')));
  }
  function draw(box, c, w){
    w.__svBar = null;
    var h = el('div', 'omSgT', '🎬 ' + tt(c.state === 'vdone' ? 'svidReady' : 'svidTitle')); box.appendChild(h);
    if(c.title){ var s = el('div', 'omSgS', '🎵 ' + c.title); s.dir = 'auto'; box.appendChild(s); }
    if(c.state === 'vform') form(box, c); else if(c.state === 'vdone') done(box, c, w); else wait(box, c, w);
  }
  function recheck(id){
    if(live[id]) return;
    live[id] = 'gen'; set(id, { state: 'vgen', err: '' });
    follow(id).catch(function(e){ __swallow(e, 'svid:resume'); }).then(function(){ delete live[id]; K.refresh(id); K.wallet(); });
  }
  /** بطاقة علقت من جلسة سابقة */
  function resume(c){
    if(live[c.id]) return;
    if(c.state === 'vmix' && !c.err) patch(c.id, { err: tt('svidEMix') });
    else if(c.state === 'vgen' && !c.err){
      if(c.task && K.marked(c.id)) setTimeout(function(){ recheck(c.id); }, 0);
      else if(!c.task) patch(c.id, { state: 'vform', err: tt('svidELost') });
      else if(Date.now() - (c.t0 || 0) > OLD_MS) patch(c.id, { err: tt('songOffline') });
    }
  }

  /** بطاقة فيديو جديدة تحت الأغنية — بلا خصم */
  function open(sid, desc){
    var s = find(sid), p = K.projOf(sid); if(!s || !p) return;
    var c = null;
    p.messages.forEach(function(m){ var x = m && m.cards && m.cards.kind === 'song' && m.cards.song; if(x && x.v && x.from === sid && x.state === 'vform' && !x.clips) c = x; });
    if(c){ if(desc) set(c.id, { desc: desc, err: '' }); }
    else{
      c = { v: 1, id: 'sv' + K.newJob(), state: 'vform', from: sid, sid: s.sid || '', gift: s.gift || '', title: s.title || '', type: s.type, lines: s.lines || [], desc: desc || '', shape: 'tall', words: true, clips: 0 };
      p.messages.push({ role: 'assistant', _sys: 'song', content: tt('svidIntro'), cards: { kind: 'song', song: c } });
      p.updatedAt = Date.now(); K.touch(p); K.persist();
      redraw();
    }
    show(c.id);
    return c;
  }
  /** v-song-cover: فيديو بالغلاف نفسه — بلا خصم، يتركّب على الجهاز. pc بطاقة الغلاف؛ بطاقة واحدة لكلّ غلاف */
  function still(pc){
    var p = K.projOf(pc.id), c = null; if(!p) return;
    p.messages.forEach(function(m){ var x = m && m.cards && m.cards.kind === 'song' && m.cards.song; if(x && x.still === pc.id) c = x; });
    if(c) patch(c.id, { title: pc.title });
    else{
      c = { v: 1, still: pc.id, id: 'sv' + K.newJob(), state: 'vmix', from: pc.from, sid: pc.sid || '', gift: pc.gift || '', title: pc.title || '', type: pc.type, lines: pc.lines || [], shape: 'square', words: true, clips: 0 };
      p.messages.push({ role: 'assistant', _sys: 'song', content: tt('svidMixing'), cards: { kind: 'song', song: c } });
      live[c.id] = 'new'; p.updatedAt = Date.now(); K.touch(p); K.persist(); redraw(); delete live[c.id];
    }
    show(c.id); return mix(c.id);
  }
  function show(id){ setTimeout(function(){ var m = K.mounted[id]; if(m && m.isConnected && m.scrollIntoView) m.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60); }

  /* ───── «سوّ لها فيديو خيل تركض» في المحادثة ───── */
  var VID = '(?:ال)?(?:مقطع\\s+)?(?:[فڤ]ي?ديو كليب|[فڤ]ي?ديو|كليب)', END = '(?=$|[\\s:،,.!؟?])', PRON = '(?:لها|له|عليها|عليه|معها)';
  var WANT = '(?:ابي|ابا|ابيك|اباك|ابغي|ابغا|ابغاك|اريد|اريدك|ودي|بغيت|نبي|نبغي|بدي|عايز|عاوز|احتاج|عطني|اعطني|ممكن|تقدر|تقدرين)';
  var VERB = '(?:سو|سوي|سوو|سولي|سويلي|تسوي|تسويلي|اسوي|نسوي|اعمل|اعملي|تعمل|تعملي|اصنع|تصنع|انشي|انشئ|ولد|جهز|جهزلي|تجهز|طلع|طلعلي|تطلع|ركب|ركبلي|تركب|حط|حطي|تحط|ضيف|ضيفلي|تضيف|اضف|اضيف|صمم|تصمم)';
  var DO = '(?:(?:والحين|والان)\\s+)?(?:(?:' + WANT + '\\s+)?' + VERB + '|' + WANT + ')(?:\\s+(?:لي|لنا))?';
  /* أغنيته هو: معرّفة أو مضافة إليه. «لأغنية الأماكن» أغنية أخرى */
  var NOUN = '(?:اغنيه|شيله|نشيد|انشوده)', THE = '(?:(?:هذي|هذه|هذا)\\s+(?:ال)?|هال|ال)' + NOUN;
  var OF_SONG = '(?:(?:لل' + NOUN + '|(?:ل|علي\\s+|مع\\s+|حق\\s+)' + THE + ')|(?:ل|علي\\s+|مع\\s+|حق\\s+)(?:اغنيتي|شيلتي|انشودتي))';
  var EN_DO = '(?:(?:i want|i need|we need|i would like|i\'d like)(?: you)?(?: to)? )?(?:(?:make|create|add|do|generate|produce|get|give)(?: me| us)? )?(?:an? |the )?(?:music )?(?:video|clip)(?: clip)? (?:for|to) ';
  var EN_END = '(?=\\s*(?:$|[.,!:?]|(?:with|showing|where|of|about|please|now)\\b))';
  var P_NAMED = [new RegExp('^' + DO + '\\s+' + OF_SONG + '\\s+' + VID + END), new RegExp('^' + DO + '\\s+' + VID + '\\s+' + OF_SONG + END), new RegExp('^(?:حول|حولي|سو|سوي|خل|خلي)\\s+(?:' + THE + '|اغنيتي|شيلتي)\\s+(?:الي\\s+|ل|ك)?' + VID + END),
    new RegExp('^' + EN_DO + '(?:the|this|my) (?:song|nasheed)' + EN_END), new RegExp('^(?:turn|make) (?:the|this|my) (?:song|nasheed) (?:into )?an? (?:music )?video' + EN_END)];
  var P_IT = [new RegExp('^' + DO + '\\s+' + PRON + '\\s+' + VID + END), new RegExp('^' + DO + '\\s+' + VID + '\\s+(?:(?:لها|عليها|معها)' + END + '|(?:له|عليه)(?=\\s*(?:$|[:،,.!؟?]|و?(?:فيه|يطلع|يكون|تطلع)\\s|عن\\s)))'),
    new RegExp('^(?:سوها|سويها|خلها|خليها|حولها|حوليها|ابيها|ابغاها|اباها)\\s+(?:الي\\s+|ل)?' + VID + END), new RegExp('^' + EN_DO + '(?:it|this)' + EN_END), new RegExp('^(?:turn|make) it (?:into )?a (?:music )?video' + EN_END)];
  var BARE = new RegExp('^' + VID + '\\s+' + OF_SONG + END); // «ممكن فيديو للأغنية؟»
  var LEAD = /^[\s:،,.!]*(?:(?:و?(?:يطلع|يكون|تطلع|يظهر) فيه|و?فيه|عن|في|من|showing|with|where|about|of)(?=\s)\s*)?/;
  var OTHERS = /^\s*(?:الوطني|القديمه|المشهوره|حق\s|(?:الجديده|الاخيره) حق\s|لل?فنان|من (?:ال)?يوتيوب|(?:اللي|الي|التي) (?:نزلت|سمعتها|غناها|غنتها)|of\s)/; // أغنية موجودة لغيره
  var FILL = '(?:هذا|هذي|هذه|هاي|نفسها|(?:اللي|الي|التي) (?:سويتها|سويناها|فوق|قبل)|لو سمحتي?|من فضلك|تكفي|تكفون|الحين|الان|بسرعه|و?شكرا|مشكور|تسلم|الله (?:يعافيك|يخليك|يعطيك العافيه)|يا بطل|please|now|thanks|thank you(?: so much)?)';
  var FILL_A = new RegExp('^[\\s:،,.!]*' + FILL + END), FILL_Z = new RegExp('(?:^|[\\s،,.!]+)' + FILL + '$'), TAIL = /[\s،,.!؟?]+$/;
  /** يرجع {named, desc} أو null */
  function askVideo(text){
    var raw = String(text || '').trim(); if(!raw || raw.length > 700) return null;
    var h0 = S.flat(raw), h = h0.replace(K.POLITE, ''), polite = h !== h0, m = null, named = false;
    if(/[؟?]\s*$/.test(raw) && !polite) return null;
    P_NAMED.forEach(function(x){ if(!m && (m = x.exec(h))) named = true; });
    if(!m && polite && (m = BARE.exec(h))) named = true;
    if(!m) P_IT.forEach(function(x){ if(!m) m = x.exec(h); });
    if(!m) return null;
    var rest = h.slice(m[0].length);
    if(named && OTHERS.test(rest)) return null;
    return { named: named, desc: scene(raw, rest) };
  }
  function scene(raw, rest){
    var x, n;
    /* المجاملة والإشارة («هذي»، «لو سمحت»، «الحين») ليست وصفًا يُدفع عليه */
    while((x = FILL_A.exec(rest)) && x[0]) rest = rest.slice(x[0].length);
    rest = rest.slice(LEAD.exec(rest)[0].length);
    var own = K.rawFrom(raw, rest.length);
    do{ n = rest.length; rest = rest.replace(TAIL, '').replace(FILL_Z, ''); }while(rest.length < n);
    return rest.trim().length >= 3 ? K.rawTo(own, rest.length).trim().slice(0, MAX_DESC) : '';
  }
  /* v-music-upload: مع مقطعه المرفق يكفي «سوّ فيديو خيل تركض» أو «حوّله لفيديو» — المقصود هو المقطع. يرجع الوصف أو null */
  var CLIP = '(?:(?:ل|لل|من|علي|مع|حق|ب)\\s*)?(?:(?:هذا|هذي|هذه|هال)\\s*)?(?:ال)?(?:مقطع|صوت|تسجيل|موسيقي|ملف|اغنيه|شيله|نشيد|انشوده|لحن)(?:\\s+(?:الموسيقي|الصوتي))?(?:\\s+(?:هذا|هذي|هذه)(?=$|[\\s:،,.!؟?]))?';
  var EN_CLIP = '(?:(?:the|this|my) (?:song|clip|audio|music|track|file|recording|nasheed)(?: (?:file|clip))?|it|this|that)', Q_BARE = /(?:^|\s)(?:وين|وش|شو|ايش|ليش|متي|منو|لمنو|لمن|مين|بس|لكن|لا|مو|(?:ال)?كلمات\S*|but|what|who|where|why|is|was)(?=$|[\s،,.!؟?])/;
  var P_CLIP = [new RegExp('^' + DO + '\\s+(?:' + CLIP + '\\s+)?' + VID + END), new RegExp('^(?:(?:' + WANT + '\\s+)?[اتن]?(?:حول|حولي|سو|سوي|خل|خلي|حط|حطي|ركب)(?:ه|ها|ي?لي|ي?له|ي?لها|يه|يها)?|(?:ابي|ابغا|ابا|اريد)(?:ه|ها))(?:\\s+(?:' + PRON + '|منها|منه))?(?:\\s+' + CLIP + ')?\\s+(?:الي\\s+|في\\s+|علي\\s+|ل|ك)?' + VID + END),
    new RegExp('^(?:(?:i want|i need|i\'d like)(?: to)? )?(?:(?:please )?(?:make|create|add|do|generate|produce|turn|convert|change)(?: me| us| ' + EN_CLIP + ')?(?: into| to)? )(?:an? |the )?(?:music )?video(?: clip)?(?=$|[\\s:,.!?])'), /^(?:i want|i need|i'd like) (?:an? |the )?(?:music )?video(?: clip)?(?=$|[\s:,.!?])/],
    P_BARE = [new RegExp('^' + VID + END), /^(?:an? |the )?(?:music )?video(?: clip)?(?=$|[\s:,.!?])/];
  var OF_CLIP = new RegExp('^\\s*(?:' + CLIP + '|(?:لها|له|عليها|عليه|معها|معه)|(?:for|from|of|with|to|using) ' + EN_CLIP + ')' + END), ON_IT = /^\s*و?(?:اكتب|حط|مع)\s+(?:ال)?كلمات(?:ه|ها)?(?:\s+(?:عليه|عليها|فوقه|فيه))?(?=\s*(?:$|[،,.!؟?]))/;
  var HAS_VID = new RegExp('(?:^|\\s)' + VID + END + '|\\bvideo\\b');
  /** strict: جملة بعد البطاقة لا معها — الفيديو المذكور قد يكون غير فيديو المقطع */
  function askClip(text, strict){
    var raw = String(text || '').trim(), q = askVideo(raw); if(q) return q.desc;
    if(!raw || raw.length > 700) return null;
    var h0 = S.flat(raw), h = h0.replace(K.POLITE, ''), m = null;
    P_CLIP.forEach(function(x){ if(!m) m = x.exec(h); });
    if(!m && !(/[؟?]\s*$/.test(raw) && h === h0) && !Q_BARE.test(h)) P_BARE.forEach(function(x){ if(!m) m = x.exec(h); });
    if(m) return scene(raw, h.slice(m[0].length).replace(OF_CLIP, '').replace(ON_IT, ''));
    /* ذكر الفيديو بصيغة أخرى («يا عمران سو فيديو»، «use this in a video»): البطاقة المجّانيّة تسأله، لا سماع مدفوع */
    return !strict && h.length <= 120 && !/[؟?]\s*$/.test(raw) && !Q_BARE.test(h) && HAS_VID.test(h) ? '' : null;
  }
  var ALL_VID = new RegExp('(^|\\s)' + VID + END + '|\\b(?:music )?video(?: clip)?\\b', 'g');
  /** هل يقصد المقطع؟ «سو مقطع فيديو عن دبي» و«فيديو فيه صوت البحر» لا؛ «سو فيديو للمقطع» و«حوله لفيديو» نعم */
  function ofClip(text){
    var h = S.flat(text).trim(), x = h.replace(ALL_VID, ' ');
    if(/يوتيوب|youtube|الوطني|المشهور|القديم|الاصلي/.test(h)) return false; // أغنية أخرى
    return /(?:^|\s)(?:ل|ب|ع)?(?:ال|هال|لل)(?:مقطع|ملف|صوت|تسجيل|لحن|اغنيه|شيله|نشيد|انشوده|موسيقي)(?=[\s،,.!؟?]|$)/.test(x) || /(?:^|\s)(?:هذا|هذي|هذه) (?:ال)?(?:مقطع|ملف|صوت|تسجيل|لحن|اغنيه|شيله|نشيد)/.test(x)
      || /(?:^|\s)(?:[اتن]?(?:حول|حولي|سو|سوي|سوي?ل|خل|خلي|ابي|ابغا|ابا|اريد)(?:ه|ها)|منه|منها)(?=\s)/.test(h) || /(?:^|\s)[اتن]?(?:سو|سوي|حط|حطي|ركب|ضيف|اعمل|صمم)\s+(?:له|لها|عليه|عليها)(?=\s)/.test(h) || /\s(?:له|لها)[\s،,.!؟?]*$/.test(h)
      || /\b(?:for|from|of|with|to|using|turn|convert|make) (?:it|this|(?:the|this|my) (?:song|clip|audio|track|music|recording|file))(?=\s*(?:$|[,.!?]|into|to|a\b|with))/.test(x);
  }
  function send(text){
    var q = askVideo(text), last = !q && (((getCurrent() || {}).messages || []).slice(-1)[0]), lc = last && ((last.cards && last.cards.kind === 'song' && last.cards.song) || (last._clip && find(last._clip)));
    if(!q && lc && lc.own && ofClip(text)){ var cd = askClip(text, true); if(cd !== null) q = { named: true, desc: cd }; }
    if(!q) return false;
    var mode = String(window.__omMode || '');
    if(mode === 'cc' || mode.indexOf('image') === 0 || window.__agentModeOn === true) return false; // وضع اختاره بنفسه (كالأغنية)
    if((typeof pendingAttachments !== 'undefined' && pendingAttachments && pendingAttachments.length) || window.__chatEditRequest) return false;
    var cur = getCurrent(), ms = (cur && cur.messages) || [], sid = '', soon = null, first = true;
    for(var i = ms.length - 1; i >= 0 && i >= ms.length - 12 && !sid && !soon; i--){
      var m = ms[i]; if(!m || m.role !== 'assistant') continue;
      var c = (m.cards && m.cards.kind === 'song' && m.cards.song) || (m._clip && find(m._clip)); // v-music-upload: جواب عن مقطعه = المقطع نفسه
      if(!c && first && !q.named) return false; // «سوّ لها فيديو» بعد شيء غير الأغنية = لذلك الشيء
      if(c && c.v){ if(find(c.from)) sid = c.from; }
      else if(c && c.state === 'done') sid = c.id;
      else if(c) soon = c; // أحدث أغنية لم تُلحَّن بعد: بطاقة الفيديو تأتي بعدها، لا على أغنية أقدم
      first = false;
    }
    if(!sid && !soon) return false;
    ms.push({ role: 'user', content: text });
    if(soon){ cur.updatedAt = Date.now(); set(soon.id, { video: q.desc || '1' }); show(soon.id); }
    else if(!open(sid, q.desc)) return false;
    K.clearPrompt(); renderAll(); K.persist();
    return true;
  }
  /** «سوّ شيلة عن الخيل مع فيديو فيه خيل تركض» ← {song, desc}: الأغنية أوّلًا وبطاقة الفيديو بعدها */
  function split(text){
    var raw = String(text || ''), nl = raw.search(/\n/), head = nl < 0 ? raw : raw.slice(0, nl), h = S.flat(head);
    var m = /\s+(?:و\s?(?:ابي|ابا|ابغي|ابغا|اريد|بغيت|ودي)\s+)?(ومعها\s+|معها\s+|ومع\s+|مع\s+|و\s?)(?:مقطع\s+)?(?:[فڤ]يديو كليب|[فڤ]يديو|كليب)(?=$|[\s:،,.!؟?])/.exec(h) || /\s+(with|and) (?:a )?(?:music )?(?:video(?: clip)?|clip)\b(?! (?:games?|gaming|gamer|cameras?|editing|editors?|production|studio|calls?|store|shop|on)\b)/.exec(h);
    if(!m || (/^(?:و\s?|and)$/.test(m[1]) && /(?:صور|صوره|تصوير|مونتاج|photos?)$/.test(h.slice(0, m.index)))) return null; // «محلّ صور وفيديو»
    var tail = h.slice(m.index + m[0].length), before = K.rawTo(head, m.index), after = tail ? K.rawFrom(head, tail.length) : '';
    var d = /^\s*(?:و?(?:يطلع|يكون|تطلع|يظهر) فيه|و?فيه|عن|showing|with|where|about|of)\s+/.exec(tail), t = tail.replace(/^[\s:،,.!؟?]+/, '');
    var hers = /^(?:لها|له)\s+/.exec(t), scene = d ? tail.slice(d[0].length) : hers ? t.slice(hers[0].length) : !t || /^[:：]/.test(tail) || K.isDesc(t) || new RegExp('^' + FILL + '$').test(t) ? '' : t;
    /* «سو أغنية وفيديو عن دبي»: الموضوع للاثنين */
    var both = scene && /(?:اغنيه|شيله|انشوده|نشيد|موسيقي|لحن|راب|ريمكس|دي ?جي|\brap|\bremix|song|nasheed|anthem|jingle|lullaby)$/.test(h.slice(0, m.index)) && /^\s*(?:عن\s|ل\S{2}|about\s|for\s)/.test(tail);
    return { song: before + (scene && !both ? '' : after) + (nl < 0 ? '' : raw.slice(nl)), desc: scene ? K.rawFrom(head, scene.length).trim().slice(0, MAX_DESC) : '' };
  }

  S.video = { draw: drawLine, engine: engine, fill: draw, resume: resume, open: open, still: still, stillArgs: stillArgs, show: show, send: send, split: split, ask: askVideo, askClip: askClip, redraw: redraw, loopArgs: loopArgs, finalArgs: finalArgs, cues: cues, durOf: durOf, assemble: assemble };
})();
