/* ───────── v-music-upload: مقطع موسيقيّ من جهاز المستخدم (المالك ٢٦ ديسمبر ٢٠٢٦: «إذا أرسلت مقطع موسيقي… لا أستطيع تحميل المقطع الموسيقي») ─────────
 * كان المرفق الصوتيّ يُرفض بـ«صيغة هذا الملفّ لا تُقرأ نصًّا — أرسله PDF أو DOCX…». الآن شريحة 🎵 (app-32 يصنعها)، وعند الإرسال:
 *   بطاقة أغنية (app-45، own:1) يسمعها منها، ينزّلها، ويسوّي لها فيديو (app-46). الملفّ يبقى على جهازه ولا يُخصم شيء.
 *   «سوّ فيديو خيل تركض» معها ← بطاقة الفيديو تُفتح بوصفه. وأيّ كلام آخر («وش يقول؟»، «اكتب الكلمات») ← يُسمع المقطع بمحرّك «شاهد الفيديو»
 *   وبسعره القائم (نقطة + نقطتان لكلّ دقيقة)، والجواب رسالة تحت البطاقة. بلا كلام = البطاقة وحدها، وعليها زرّ «اكتب كلماته» بسعره.
 * لا رابط إهداء لمقطع مرفوع: قد لا يملك حقّه. ١٤ لغة بمفاتيح au*. */
(function(){
  'use strict';
  var S = window.__omranSong; if(!S || !S.kit) return;
  var K = S.kit, el = K.el, btn = K.btn, tt = K.tt, find = K.find, said = {}, gone = {}, line = Promise.resolve(); // said: ما يُسمع الآن وحالته · line: طابور السماع · gone: ملفّه ليس على هذا الجهاز
  function cost(sec){ var c = window.__omranCosts || {}, a = Number(c.video_watch_base), b = Number(c.video_watch_min); return a >= 0 && b > 0 ? a + b * Math.max(1, Math.ceil((sec || 0) / 60)) : 0; }
  function priced(c){ var n = K.isOwner() ? 0 : cost(c.dur); if(n && !c.dur) n += '+'; /* مدّة لم يعرفها المتصفّح: السعر من هنا فأعلى */ return (c.q ? '🔁 ' + (c.q.length > 40 ? c.q.slice(0, 39) + '…' : c.q) : '📝 ' + tt('auListen')) + (n ? ' — ' + K.fill(tt('songPts'), { n: n }) : ''); }
  function send(text){
    var at = (typeof pendingAttachments !== 'undefined' && pendingAttachments) || [], a = at.filter(function(x){ return x && x.isAudioClip; })[0];
    if(!a) return redo(text) || ask(text);
    var asked = String(text || '').trim(); text = asked;
    /* كلام لوضع آخر (صورة، كود) أو لملفّ آخر مرفق: المقطع بطاقة، والكلام يكمل طريقه — لا سماع مدفوع لسؤال ليس له */
    var scene = text && S.video ? S.video.askClip(text) : null;
    var away = !!text && scene === null && !HEAR.test(norm(text)) && (modeOn() || at.some(function(x){ return x && !x.isAudioClip && !x.error; }));
    if(away) text = '';
    var cur = getCurrent(), name = String(a.name || '').replace(/\.[a-z0-9]{2,4}$/i, '').trim().slice(0, 80);
    if(!cur){ cur = { id: 'p_' + Date.now(), title: '', messages: [], code: '', codeType: 'html' }; state.projects.push(cur); state.currentId = cur.id; }
    if(cur.messages.length === 0) cur.title = (text || name || '').slice(0, 30);
    var id = 'sd' + K.newJob(), ext = (/\.([a-z0-9]{2,4})$/i.exec(a.name || '') || [])[1];
    var um = { role: 'user', content: text || name || tt('songReady'), attachments: [{ name: a.name, isImage: false, isAudioClip: true, label: a.label, durationSec: Math.round(a.durationSec || 0) }] };
    var ed = window.__chatEditRequest;
    if(ed && ed.projectId === cur.id && ed.index >= 0 && ed.index < cur.messages.length) cur.messages.splice(ed.index, cur.messages.length - ed.index, um); else cur.messages.push(um);
    cur.messages.push({ role: 'assistant', _sys: 'song', content: tt('auReady'), cards: { kind: 'song', song: { id: id, own: 1, state: 'done', title: name, lines: [], ext: String(ext || ((/webm|ogg|opus|wav|flac|aac|mp4|m4a/i.exec(a.mime || '') || ['mp3'])[0]).replace(/mp4/i, 'm4a')).toLowerCase(), mime: a.mime || '', dur: a.durationSec || 0, bytes: a.size } } });
    K.blobs[id] = a.blob;
    idbSet('song-' + id, a.blob).catch(function(e){ __swallow(e, 'clip:keep'); K.patch(id, { unsaved: 1 }); K.refresh(id); });
    cur.updatedAt = Date.now(); cur.lastMsgWasImageEdit = false; window.__chatEditRequest = null;
    try{ if(typeof setChatEditNotice === 'function') setChatEditNotice(false); }catch(e){ __swallow(e, 'clip:edit'); }
    if(!away) K.clearPrompt();
    pendingAttachments = at.filter(function(x){ return x !== a; }); renderAttachStrip();
    document.body.classList.remove('omranWelcome');
    renderAll(); K.persist();
    if(scene !== null) S.video.open(id, scene);
    else if(text) listen(id, text);
    if(away) return send(asked); // بقيّة المقاطع بطاقات، ثمّ يكمل الكلام في طريقه العاديّ
    if(pendingAttachments.some(function(x){ return x && x.isAudioClip; })) return send('');
    return true;
  }
  function modeOn(){ var m = String(window.__omMode || ''); return m === 'cc' || m.indexOf('image') === 0 || window.__agentModeOn === true; }
  function norm(x){ return S.flat(x).trim().replace(K.POLITE, ''); }
  function clipOf(m){ return (m && ((m.cards && m.cards.kind === 'song' && m.cards.song) || (m._clip && find(m._clip)))) || null; }
  /** «إعادة الرد» وتحرير السؤال: البطاقة تبقى ويُعاد السماع لها. كان الطريق العاديّ يقصّ البطاقة والجواب المدفوع */
  function redo(text){
    var ed = window.__chatEditRequest, cur = getCurrent(); text = String(text || '').trim();
    if(!ed || !cur || ed.projectId !== cur.id || !text || pendingAttachments.length) return false;
    var u = cur.messages[ed.index], n = cur.messages[ed.index + 1], c = clipOf(n), mine = !!u && (u.attachments || []).some(function(x){ return x && x.isAudioClip; });
    if(!c || !c.own || (!mine && (modeOn() || !HEAR.test(norm(text))))) return false;
    if(said[c.id]) return true;
    var same = mine && text === String(u.content || '').trim() && text === c.title, at = ed.index + (n._clip ? 1 : 2); // أُرسل بلا كلام: نصّه اسم الملفّ لا سؤال
    window.__chatEditRequest = null;
    try{ if(typeof setChatEditNotice === 'function') setChatEditNotice(false); }catch(e){ __swallow(e, 'clip:redo'); }
    K.clearPrompt();
    var scene = same || !S.video ? null : S.video.askClip(text);
    if(scene !== null){ u.content = text; cur.messages.splice(at); }
    cur.updatedAt = Date.now(); K.touch(cur); renderAll(); K.persist();
    if(scene !== null) S.video.open(c.id, scene);
    else if(!same) listen(c.id, text, { u: u, tail: cur.messages.slice(at) });
    return true;
  }
  /* المحرّك يوثّق MP3 وWAV وAAC وFLAC. غيرها (m4a من مسجّل الجوّال، ogg/opus من واتساب، webm) يُحوَّل هنا إلى WAV أحاديّ ١٦ ك.هرتز،
     وهو كلّ ما يسمعه المحرّك أصلًا؛ وما تعذّر فكّه يُرسل كما هو ويحكم الخادم. */
  async function plain(b, name, mime){
    if(/\.(mp3|wav|aac|flac)$/i.test(name) || /^audio\/(mpeg|mp3|wav|x-wav|aac|flac)$/i.test(mime)) return null;
    try{
      var AC = window.OfflineAudioContext || window.webkitOfflineAudioContext, rate = 16000, d = await new AC(1, 1, rate).decodeAudioData(await b.arrayBuffer());
      var n = d.length, ch = d.numberOfChannels, v = new DataView(new ArrayBuffer(44 + n * 2)), chans = [], i, k;
      var str = function(at, x){ for(var q = 0; q < x.length; q++) v.setUint8(at + q, x.charCodeAt(q)); };
      str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, d.sampleRate, true); v.setUint32(28, d.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
      for(k = 0; k < ch; k++) chans.push(d.getChannelData(k));
      for(i = 0; i < n; i++){ var x = 0; for(k = 0; k < ch; k++) x += chans[k][i]; x = Math.max(-1, Math.min(1, x / ch)); v.setInt16(44 + i * 2, x * 32767, true); }
      return { blob: new Blob([v.buffer], { type: 'audio/wav' }), dur: d.duration };
    }catch(e){ __swallow(e, 'clip:decode'); return null; }
  }
  /** يسمع المقطع ويكتب الجواب رسالةً (‎_clip يربطها بمقطعها: «سوّ لها فيديو» بعدها يعرف المقصود). واحد بعد واحد: للحساب رفع واحد مفتوح */
  function listen(id, text, swap){
    var c = find(id); if(!c || said[id]) return;
    K.patch(id, { q: text }); K.persist(); // السؤال على البطاقة قبل كلّ شيء: يبقى لو طُلب الدخول أو أُغلقت الصفحة
    if(!K.token()){ K.refresh(id); if(typeof window.requireLogin === 'function') window.requireLogin('guestLimit'); return; }
    said[id] = tt('auUploading') + ' 0%'; K.refresh(id);
    return (line = line.then(function(){ return hear(id, text, swap); }).catch(function(e){ __swallow(e, 'clip:line'); }));
  }
  /* رقم المهمّة لا يُمحى إلّا بالنجاح: انقطع الخطّ أو الدالّة بعد الخصم، فالإعادة تسأل الخادم عنها أوّلًا (بلا رفع ولا خصم ثانٍ، ولا حاجة
     للملفّ نفسه). وما محاه الخادم يردّ not_found فيُرفع من جديد. swap: «إعادة الرد» — الجواب القديم يبقى حتّى ينجح الجديد */
  async function hear(id, text, swap){
    var out = '', c = find(id), cur = K.projOf(id), b = null;
    if(!c || !cur){ delete said[id]; return; } // حُذفت المحادثة وهو ينتظر دوره: لا رفع ولا خصم
    try{
      b = await K.blobOf(c);
      var job = c.jobQ === text ? c.job || '' : '', name = (c.title || 'audio') + '.' + (c.ext || 'mp3'), mime = c.mime || (b && b.type) || '', f = b, w = b && await plain(b, name, mime);
      if(w){ f = w.blob; mime = 'audio/wav'; name = 'audio.wav'; }
      if(!b && !job) out = '⚠️ ' + tt(K.lost(id));
      else out = await window.omranWatchAnswer(cur, text, { isAudioClip: true, blob: f, size: f ? f.size : 0, mime: mime, name: name, durationSec: (w && w.dur) || c.dur || 0,
        job: job, onJob: function(j){ K.patch(id, { job: j, jobQ: text }); K.persist(); } }, function(m){ said[id] = m; paint(id); });
    }catch(e){ __swallow(e, 'clip:listen'); out = '⚠️ ' + tt('auFailed'); }
    delete said[id];
    var ok = !!out && out.indexOf('⚠️') !== 0, p = K.projOf(id);
    if(!ok && !b && K.lost(id) === 'songGone') gone[id] = 1;
    K.patch(id, ok ? { q: '', job: '', jobQ: '' } : { q: text });
    if(p){
      var m = { role: 'assistant', content: out, _clip: id }, ms = p.messages, ed = window.__chatEditRequest, k; if(ok) m._lv = level(text); else m._sys = 'song';
      if(ok && swap && ms.indexOf(swap.u) !== -1){ swap.u.content = text; k = ms.indexOf(swap.tail[0]); ms = p.messages = ms.filter(function(x){ return swap.tail.indexOf(x) === -1; }); }
      if(!(k >= 0)){
        k = ms.length;
        /* ردّ آخر يُكتب الآن في المحادثة: الجواب قبل سؤاله، فزرّ الإيقاف يحفظ ما كُتب حين يكون السؤال آخر رسالة */
        if(typeof __omranRuns !== 'undefined' && __omranRuns[String(p.id)]){ while(k > 0 && ms[k - 1].role !== 'user') k--; k = k > 0 ? k - 1 : ms.length; }
      }
      ms.splice(k, 0, m); if(ed && ed.projectId === p.id && ed.index >= k) ed.index++;
      p.updatedAt = Date.now(); K.touch(p);
    }
    K.persist(); K.refresh(id); K.wallet();
    if(S.video) S.video.redraw(); else renderAll(true);
  }
  function paint(id){ var w = K.mounted[id]; if(w && w.__say) w.__say.textContent = said[id] || ''; }
  /* «وش يقول؟» بعد بطاقة المقطع مباشرة: المزوّد لا يسمع الملفّ، فالسؤال يذهب للمقطع. السماع يُخصم، فالجملة كلّها تُطابَق من أوّلها
     لآخرها: «اكتب لي كلمات تهنئة» و«وش يقول القانون…» و«اسمع، أنا زعلان» كلام عاديّ لا علاقة له بالمقطع */
  var LYR, SAYS, HEAR = (function(){
    var C = '(?:(?:هذا|هذي|هذه)\\s+(?:ال)?|هال|لل|ال)(?:مقطع|اغنيه|شيله|نشيد|انشوده|تسجيل|ملف|صوت|لحن|كليب|موسيقي)(?:\\s+(?:الصوتي|الموسيقي))?(?:\\s+(?:هذا|هذي|هذه))?', Q = '(?:وش|شو|ايش|شنو|ماذا|ايه)';
    var W = '(?:(?:كلمات|كلام)(?:ه|ها)|(?:ال|هال)(?:كلمات|كلام)|(?:كلمات|كلام)\\s+' + C + '|(?:اللي\\s+)?(?:يقوله|تقوله|يقولها|يقولونه|يغنيه|تغنيه)|' + Q + '\\s+يقول)';
    var L = '(?:الي\\s+|بال|لل|ل|ب)(?:ال)?(?:لغه\\s+)?(?:ال)?(?:عربي|انجليزي|انقليزي|انكليزي|فرنسي|هندي|اردو|اوردو|تركي|اسباني|فصحي)\\S*';
    var Z = '(?:\\s+(?:(?:في|من|حق|ب)?\\s*' + C + '|' + L + '|كامله?|كلها|كله|بالضبط|لو سمحتي?|من فضلك|تكفي|هنا|فيه|فيها|مكتوبه|شكرا|الحين|لي|بسرعه))*[\\s؟?!.،]*$';
    var V = '(?:(?:ابي|ابا|ابغي|ابغا|اريد|ودي)ك?\\s+)?(?:[ات]?(?:كتب|فرغ|طلع|ستخرج)|ت?ترجم)(?:لي|ي)?', GET = '(?:ابي|ابا|ابغي|ابغا|اريد|احتاج|هات|هاتي|عطني|اعطني)';
    var EN = '(?: (?:please|of (?:it|this|the) ?(?:song|clip)?|in \\w+))*[\\s.!?]*$';
    LYR = new RegExp('^(?:' + ['(?:(?:' + V.replace('|ت?ترجم', '') + '|' + GET + '|(?:' + Q + '|ما)(?:\\s+هي)?)(?:\\s+لي)?\\s+)?' + W + Z, '[ت]?فرغ(?:لي)?(?:ه|ها|\\s+(?:لي\\s+)?' + C + ')' + Z, '[ت]?حول(?:ه|ها|\\s+' + C + ')\\s+(?:الي\\s+|ل)(?:نص|كتابه|كلام)' + Z,
      '(?:(?:what are|write|give me|get|show me)(?: down)?(?: me)? )?(?:the|its|his|her) (?:words|lyrics)' + EN, '(?:lyrics|transcribe(?: (?:it|this|the (?:song|clip|audio)))?)' + EN].join('|') + ')');
    SAYS = new RegExp('^(?:' + Q + '\\s+(?:(?:اللي|قاعد|جالس|هو)\\s+)?[يت](?:قول|غني)|what(?: does| do|\'s| is| are)? \\w+(?: \\w+)? (?:say|sing))');
    return new RegExp('^(?:' + [
      Q + '\\s+(?:(?:اللي|قاعد|جالس|هو)\\s+)?(?:(?:يقول|يغني)(?:ون|ه)?(?:\\s+(?:المغني|المطرب|الفنان))?|(?:تقول|تغني)\\s+' + C + ')' + Z,
      '(?:' + Q + '|ما)\\s+(?:هي\\s+)?(?:' + W + '|معني\\s+(?:' + C + '|' + W + '))' + Z, '(?:(?:' + V + '|' + GET + ')(?:\\s+لي)?\\s+)?' + W + Z,
      '(?:ت?ترجم|[ت]?فرغ|[ت]?لخص)(?:لي)?(?:ه|ها|\\s+(?:لي\\s+)?' + C + ')' + Z, '[ت]?حول(?:ه|ها|\\s+' + C + ')\\s+(?:الي\\s+|ل)(?:نص|كتابه|كلام)' + Z,
      'اسمع(?:ه|ها|\\s+' + C + ')\\s+و(?:قول|عطني|اكتب).{0,40}$', '(?:من|منو|مين)\\s+(?:هو\\s+)?(?:(?:اللي\\s+)?يغني(?:ها|ه)?|المغني|المطرب|الفنان|صاحب\\s+' + C + ')' + Z,
      Q + '\\s+(?:اسم|نوع)\\s+' + C + Z, 'عن\\s+' + Q + '\\s+(?:تتكلم|يتكلم|تحكي|يحكي)(?:\\s+' + C + ')?' + Z,
      "(?:what(?: does| do|'s| is| are)? (?:he|she|it|they|the singer|the song|the clip)(?: say(?:ing)?| sing(?:ing)?|(?= about))(?: about)?|what are the (?:words|lyrics)|(?:give me|get|show me) (?:the|its|his|her) (?:words|lyrics)|(?:write|translate|transcribe|summarize)(?: down)?(?: me)? (?:it|this|(?:the|its|his|her|this) (?:words|lyrics|song|clip|audio|track))|(?:the )?lyrics|transcribe|who is (?:singing|the singer)|who sings (?:it|this)|listen to (?:it|this|the (?:song|clip|audio|track)) and .{1,60})(?: (?:please|of (?:it|this|the) ?(?:song|clip)?|(?:in)?to \\w+|in \\w+))*[\\s.!?]*$"
    ].join('|') + ')');
  })();
  var SINGER = /مغني|مطرب|فنان|صاحب|يغني|who (?:is|sings)/, FROM_TEXT = /ترجم|لخص|معني|هالكلام|translat|summar/;
  /** ما كتبه الجواب: ٢ = الكلمات كاملة، ١ = ما يقوله المقطع. على رسالة الجواب نفسها، فحذفها أو تحريرها يعيد الزرّ */
  function level(text){ var h = norm(text); return text === tt('auDefaultQ') || lyr(h) ? 2 : SAYS.test(h) && HEAR.test(h) ? 1 : 0; }
  function lyr(h){ return LYR.test(h) && !SAYS.test(h); }
  function known(id){ var p = K.projOf(id), n = 0; ((p && p.messages) || []).forEach(function(m){ if(m && m._clip === id && !m._sys) n = Math.max(n, m._lv || 0); }); return n; }
  function ask(text){
    var cur = getCurrent(), ms = (cur && cur.messages) || [], last = ms[ms.length - 1], c = clipOf(last), h = norm(text);
    if(!c || !c.own || said[c.id] || h.length > 300 || !HEAR.test(h) || /^\s*أسمع/.test(text) || modeOn() || window.__chatEditRequest || pendingAttachments.length) return false;
    /* الجواب فوق في المحادثة: «ترجمها» و«لخّصه» يجيبها المزوّد منه بلا سماع ولا خصم ثانٍ. والملفّ الغائب عن هذا الجهاز لا يُسمع أصلًا */
    var n = known(c.id), after = last._clip && !last._sys;
    if(gone[c.id] || (after && !SINGER.test(h) && (FROM_TEXT.test(h) || n === 2 || (n === 1 && !lyr(h))))) return false;
    ms.push({ role: 'user', content: text }); cur.updatedAt = Date.now(); K.clearPrompt(); renderAll(); K.persist();
    listen(c.id, text);
    return true;
  }
  /** حُذفت المحادثة: ملفّات مقاطعه المرفوعة تُحذف من الجهاز معها، إلّا ما بقي في محادثة أخرى */
  function forget(pid){
    try{
      if(window.__omranSong.cover) window.__omranSong.cover.forget(pid);
      var ids = {};
      state.projects.forEach(function(p){ if(p.id === pid) (p.messages || []).forEach(function(m){ var c = clipOf(m); if(c && c.own) ids[c.id] = 1; }); });
      state.projects.forEach(function(p){ if(p.id !== pid) (p.messages || []).forEach(function(m){ var c = m && m.cards && m.cards.kind === 'song' && m.cards.song; if(c) delete ids[c.id]; }); });
      Object.keys(ids).forEach(function(id){ delete K.blobs[id]; idbDel('song-' + id).catch(function(e){ __swallow(e, 'clip:del'); }); });
    }catch(e){ __swallow(e, 'clip:forget'); }
  }
  function extra(box, c, acts, w){
    if(said[c.id]){ var s = el('div', 'omSgS', said[c.id]); s.setAttribute('role', 'status'); w.__say = s; box.appendChild(s); }
    else if(c.q || known(c.id) !== 2){
      var b = btn('', priced(c), function(){ listen(c.id, c.q || tt('auDefaultQ')); }); acts.appendChild(b);
      if(!cost() && typeof window.omranLoadCosts === 'function') window.omranLoadCosts().then(function(){ b.textContent = priced(c); }, function(e){ __swallow(e, 'clip:cost'); });
    }
    if(c.unsaved) box.appendChild(el('div', 'omSgS', tt('auUnsaved')));
  }
  S.clip = { extra: extra, listen: listen, cost: cost };
  window.omranClipSend = send;
  window.omranClipForget = forget;
})();
