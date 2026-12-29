/* v-video-watch (طلب المالك ٥ أكتوبر: «يشوف الفيديو مع الصوت نفس الوقت»، «بدون أيّ أزرار»، «الدقّة العالية»): فيديو يُرفق من 📎
   في المحادثة (أو بالسحب) يصير شريحة 🎬 بمدّته — كان يسقط في الفرع الأخير فيُقرأ نصًّا ثنائيًّا ويُرسل مرفقًا نصّيًّا. عند الإرسال
   يُرفع قطعًا عبر /api/video?action=video-watch (api/_lib/video-watch.js) إلى محرّك يشاهده ويسمعه معًا، وسؤال المستخدم هو الطلب
   (بلا سؤال = وصف كامل بالتوقيت وتفريغ الكلام). الخصم تلقائيّ بالمدّة الحقيقيّة (نقطة + نقطتان لكلّ دقيقة) بلا نافذة تأكيد،
   وسطره تحت الردّ؛ فشل التحليل يردّه. الحدّ ١٠٠MB و١٠ دقائق. */
(function(){
  var MAX_BYTES = 100 * 1024 * 1024, MAX_SEC = 600;
  var EXT_RE = /\.(mp4|m4v|mov|webm|3gp|mpe?g|avi|wmv|flv)$/i;
  /* v-music-upload (المالك ٢٦ ديسمبر: «إذا أرسلت مقطع موسيقي… لا أستطيع تحميل المقطع»): الصوت كان يُرفض بـ«أرسله PDF أو DOCX» — صار شريحة 🎵 (app-47).
     كلّ نصّ هنا له مقابل للصوت: vwX ← auX. القوائم النصّيّة (m3u/pls) ليست صوتًا، وMIDI نوتة لا صوت. */
  var AUD_EXT_RE = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|amr|wma|aiff?)$/i, AUD_NO_RE = /\.(amr|wma|aiff?)$/i, AUD_NO_TYPE = /^audio\/(amr|3gpp|x-ms-wma|x-aiff|aiff)/i;
  function isAudioFile(f){
    var ty = String((f && f.type) || ''), n = String((f && f.name) || '');
    return !!f && ((/^audio\//i.test(ty) && !/(?:mpegurl|scpls|midi?|3gpp2?)$/i.test(ty) && !/\.midi?$/i.test(n)) || (!/^video\/(?!ogg)/i.test(ty) && AUD_EXT_RE.test(n)));
  }
  function tx(att, k){ return t(att && att.isAudioClip ? k.replace(/^vw/, 'au') : k); }
  function isVideoFile(f){ return !!f && !isAudioFile(f) && (/^video\//i.test(f.type || '') || EXT_RE.test(f.name || '')); }
  function fmtDur(sec){
    var all = Math.max(0, Math.round(Number(sec) || 0)), s = all % 60;
    return Math.floor(all / 60) + ':' + (s < 10 ? '0' : '') + s;
  }
  function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  function readDuration(blob){
    return new Promise(function(resolve){
      var url = '', done = false;
      function fin(d){
        if(done) return; done = true;
        try{ if(url) URL.revokeObjectURL(url); }catch(e){ __swallow(e, 'vwatch:revoke'); }
        resolve(isFinite(d) && d > 0 ? d : 0);
      }
      try{
        url = URL.createObjectURL(blob);
        var v = document.createElement('video');
        v.preload = 'metadata'; v.muted = true;
        v.onloadedmetadata = function(){
          if(v.duration !== Infinity) return fin(v.duration);
          v.ondurationchange = function(){ if(isFinite(v.duration)) fin(v.duration); }; // تسجيل المتصفّح (webm) بلا مدّة في رأسه: القفز إلى آخره يكشفها
          v.currentTime = 1e101;
        };
        v.onerror = function(){ fin(0); };
        setTimeout(function(){ fin(0); }, 8000);
        v.src = url;
      }catch(e){ fin(0); }
    });
  }
  // البايتات تُقرأ لحظة الاختيار: بعض المتصفّحات تفصل الملفّ بعد مسح حقل الاختيار (درس v405 في مسار الأرشيف).
  async function makeAttachment(file){
    var au = isAudioFile(file) ? { isAudioClip: true } : null, name = file.name || (au ? 'audio.mp3' : 'video.mp4');
    var no = function(k){ return { name: name, isImage: false, error: true, text: '⚠️ ' + name + ': ' + tx(au, k) }; };
    if(au && (AUD_NO_RE.test(name) || AUD_NO_TYPE.test(file.type || ''))) return no('vwFormat');
    if(file.size > MAX_BYTES) return no('vwTooBig');
    var blob = new Blob([await file.arrayBuffer()], { type: file.type || '' });
    var dur = await readDuration(blob);
    if(dur > MAX_SEC + 2) return no('vwTooLong');
    var att = { name: name, isImage: false, blob: blob, mime: file.type || '', size: file.size, durationSec: dur, label: name + (dur ? ' · ' + fmtDur(dur) : '') };
    att[au ? 'isAudioClip' : 'isVideoWatch'] = true;
    return att;
  }
  function b64(buf){
    var bytes = new Uint8Array(buf), s = '';
    for(var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  async function api(step, payload){
    var r = await fetch('/api/video?action=video-watch&step=' + step, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(step === 'start' ? 120000 : 320000) : undefined, // طلب معلّق لا يوقف طابور ما بعده؛ والقطعة ٣٫٥ م.ب تحتاج دقائق على خطّ بطيء
      body: JSON.stringify(Object.assign({ token: authGet('aiapp_auth_token') || '' }, payload)),
    });
    var d = await r.json().catch(function(){ return {}; });
    return { status: r.status, d: d || {} };
  }
  /* v-video-watch-diag: سبب الفشل الحقيقيّ للمالك وحده — الخادم لا يرسل __diag لغيره، وانقطاع الشبكة أو المهلة تُكتب هنا. */
  function isOwnerUi(){ try{ return String(authGet('aiapp_username') || '').trim().toLowerCase() === 'omran'; }catch(e){ return false; } }
  function diag(d, local){
    var s = (d && d.__diag) || (local && isOwnerUi() ? local : '');
    return s ? ' [' + String(s).slice(0, 300) + ']' : '';
  }
  function errText(d, att){
    var c = d && d.error;
    if(c === 'auth') return tx(att, 'vwLogin');
    if(c === 'too_big') return tx(att, 'vwTooBig');
    if(c === 'too_long') return tx(att, 'vwTooLong');
    if(c === 'format') return tx(att, 'vwFormat');
    if(c === 'points_insufficient') return tx(att, 'vwNoPoints').replace('{p}', String(d.points || 0)).replace('{n}', String(d.needed || ''));
    if(c === 'unavailable') return tx(att, 'vwUnavailable'); // v-plans-gate: رصيد المزوّد عندنا — لا ذنب للمستخدم ولا تحويل للباقات
    if(c === 'limit') return t('portraitLimitReached'); // v-audit-video (srv-video-4): حدّ فتح الرفع لليوم — النصّ العامّ القائم بالـ١٤ لغة
    return tx(att, 'vwFailed');
  }
  /* v-owner-solo-all (المالك: «كل واحد بروحه»): الفيديو المرفق كان يجيب عنه محرّك المشاهدة وحده فلا يرى مزوّد المالك سؤاله. للمالك
     ومزوّده ذي الأدوات: المحرّك يشاهد (المشاهدة تحتاج محرّك فيديو — والخصم كما هو)، ومزوّده يجيب سؤاله من نتيجتها وسياق المحادثة. */
  function ownerProv(){
    try{
      if(!(typeof omranOwnerUi === 'function' && omranOwnerUi()) || typeof window.callChatWithTools !== 'function') return '';
      var sel = localStorage.getItem('aiapp_provider') || (typeof omranDefaultProv === 'function' ? omranDefaultProv() : 'openai');
      return (typeof TOOL_PROVIDERS !== 'undefined' && TOOL_PROVIDERS.indexOf(sel) !== -1) ? sel : '';
    }catch(e){ __swallow(e, 'vwatch:owner-sel'); return ''; }
  }
  async function ownerAnswer(cur, text, w, att){
    var prov = ownerProv();
    if(!prov || !w || !w.result) return '';
    var ms = cur.messages, last = ms[ms.length - 1];
    if(att && att.isAudioClip) ms = ms.filter(function(m){ return m && !m._sys; }).concat(last && last.role === 'user' ? [] : [null]); // سؤاله وحده يُستثنى، وبطاقة المقطع ليست كلامًا
    var hist = ms.slice(-9, -1).filter(function(m){ return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content; })
      .map(function(m){ return { role: m.role, content: m.content }; });
    var r = await window.callChatWithTools(hist.concat([
      { role: 'system', content: (att && att.isAudioClip ? 'نتيجة سماع المقطع الصوتيّ المرفق (من محرّك السماع — أنت لا تسمع المقطع نفسه' : 'نتيجة مشاهدة الفيديو المرفق (من محرّك المشاهدة — أنت لا ترى الفيديو نفسه') + '، فاعتمد عليها ولا تدّعِ ما ليس فيها):\n' + w.result },
      { role: 'user', content: text || tx(att, 'vwDefaultQ') },
    ]), null, prov, { noTools: true });
    var out = String((r && r.reply) || '').trim();
    return out ? out + w.tail : '';
  }
  async function watch(text, att, status, got){
    if(att.job){ var old = await poll(att.job, text, att, status, got, true); if(old !== null) return old; }
    if(!att.blob && att.isAudioClip) return '⚠️ ' + t('songGone'); // قُطع بعد الرفع: النتيجة محفوظة على الخادم بلا خصم ثانٍ
    var s = await api('start', { size: att.size, mime: att.mime, name: att.name, durationSec: att.durationSec });
    if(!s.d.ok) return '⚠️ ' + errText(s.d, att) + diag(s.d, 'start ' + s.status);
    var id = s.d.id, chunk = Number(s.d.chunk) || 2621440, off = 0; if(att.onJob) att.onJob(id);
    while(off < att.size){
      var data = b64(await att.blob.slice(off, Math.min(att.size, off + chunk)).arrayBuffer());
      var r = null;
      for(var k = 0; k < 3; k++){ // عطل شبكة أو 5xx: القطعة نفسها بالإزاحة نفسها
        try{ r = await api('chunk', { id: id, offset: off, data: data }); }catch(e){ r = null; }
        if(r && r.status < 500) break;
        await sleep(1500 * (k + 1));
      }
      if(!r) return '⚠️ ' + tx(att, 'vwFailed') + diag(null, 'chunk@' + off + ': network');
      if(r.status === 409 && isFinite(r.d.expected)){ off = Number(r.d.expected); continue; }
      if(!r.d.ok) return '⚠️ ' + errText(r.d, att) + diag(r.d, 'chunk@' + off + ' ' + r.status);
      off = Number(r.d.offset) || att.size;
      status(tx(att, 'vwUploading') + ' ' + Math.min(99, Math.floor(off * 100 / att.size)) + '%');
      if(r.d.done) break;
    }
    return poll(id, text, att, status, got);
  }
  async function poll(id, text, att, status, got, again){
    status(tx(att, 'vwWatching'));
    for(var i = 0; i < 110; i++){ // pending (المحرّك يجهّز الملفّ) أو busy (تشغيل سابق لم ينتهِ) ← انتظار ثمّ إعادة؛ النتيجة محفوظة بلا خصم ثانٍ
      var q = null;
      try{ q = await api('run', { id: id, prompt: text, lang: lang }); }catch(e){ q = null; }
      if(q && q.d.ok && !q.d.pending){
        var __tail = (q.d.cost ? '\n\n' + tx(att, 'vwCharged').replace('{n}', String(q.d.cost)).replace('{d}', fmtDur(q.d.sec)) : '') + diag(q.d);
        got.w = { result: String(q.d.result || ''), tail: __tail }; // v-owner-solo-all: نتيجة المشاهدة منفصلة عن سطر الخصم لمزوّد المالك
        return String(q.d.result || '') + __tail;
      }
      if(again && q && (q.d.error === 'not_found' || q.d.error === 'not_uploaded')) return null;
      if(q && !q.d.ok && !q.d.error && att.isAudioClip) return '⚠️ ' + t('auLost') + diag(q.d, 'run ' + q.status); // قُطعت الدالّة: قد يكون الخصم تمّ والجواب محفوظ، فلا نقول «لم يُخصم»
      if(q && !q.d.ok && q.d.error !== 'busy') return '⚠️ ' + errText(q.d, att) + diag(q.d, 'run ' + q.status);
      await sleep(3000);
    }
    return '⚠️ ' + t(att.isAudioClip ? 'auLost' : 'vwFailed') + diag(null, 'run: timeout');
  }
  /** يرفع ويسمع/يشاهد ويرجع الردّ جاهزًا: مزوّد المالك يجيب من النتيجة إن اختاره، وإلّا نتيجة المحرّك */
  var line = Promise.resolve(); // للحساب رفع واحد مفتوح على الخادم: فيديو ومقطع معًا يمرّان بالدور
  function answer(cur, text, att, status){
    var p = line.then(function(){ return answerNow(cur, text, att, status); });
    line = p.catch(function(){ /* الخطأ يصل المنادي في p؛ هنا الدور فقط */ });
    return p;
  }
  async function answerNow(cur, text, att, status){
    var got = {}, reply = await watch(text, att, status, got); // got محلّيّ: مقطع يُسمع وفيديو يُشاهَد معًا لا يتبادلان النتيجة
    if(got.w){ try{ reply = (await ownerAnswer(cur, text, got.w, att)) || reply; }catch(e){ __swallow(e, 'vwatch:owner-answer'); } } // v-owner-solo-all: فشل مزوّده = نتيجة المشاهدة كما كانت
    return reply;
  }
  async function send(text, att){
    if(!att) return;
    var cur = getCurrent();
    if(!cur){ // أوّل رسالة في تطبيق جديد — المحادثة تُنشأ كما في المسار العاديّ (كانت تعود بلا شيء؛ كشفتها اللقطة)
      var id = 'p_' + Date.now();
      cur = { id: id, title: '', messages: [], code: '', codeType: 'html' };
      state.projects.push(cur);
      state.currentId = id;
    }
    if(cur.messages.length === 0) cur.title = (text || att.name || '').slice(0, 30);
    var promptEl = $('#prompt'), sendBtn = $('#btnSend');
    // رسالة المستخدم بشريحة 🎬 خفيفة — بايتات الفيديو لا تدخل الحالة المحفوظة.
    cur.messages.push({ role: 'user', content: text || t('vwDefaultQ'), attachments: [{ name: att.name, isImage: false, isVideoWatch: true, label: att.label, durationSec: Math.round(att.durationSec || 0) }] });
    cur.updatedAt = Date.now(); // v-chat-order
    window.__chatEditRequest = null;
    try{ if(typeof setChatEditNotice === 'function') setChatEditNotice(false); }catch(e){ __swallow(e, 'vwatch:edit'); }
    if(promptEl) promptEl.value = '';
    try{ window.__promptAutoGrow && window.__promptAutoGrow(); }catch(e){ __swallow(e, 'vwatch:grow'); }
    pendingAttachments = pendingAttachments.filter(function(a){ return a !== att; });
    renderAttachStrip();
    document.body.classList.remove('omranWelcome');
    renderAll(); saveState();
    if(sendBtn) sendBtn.disabled = true;
    var box = document.createElement('div');
    box.className = 'msg assistant';
    box.textContent = t('vwUploading') + ' 0%';
    messagesEl.appendChild(box);
    try{ box.scrollIntoView({ block: 'end', behavior: 'smooth' }); }catch(e){ __swallow(e, 'vwatch:scroll'); }
    var reply = '';
    try{ reply = await answer(cur, text, att, function(msg){ box.textContent = msg; }); }
    catch(e){ __swallow(e, 'vwatch:run'); reply = '⚠️ ' + t('vwFailed') + diag(null, 'client: ' + ((e && e.message) || e)); }
    finally{
      try{ box.remove(); }catch(e){ __swallow(e, 'vwatch:box'); }
      if(sendBtn) sendBtn.disabled = false;
    }
    cur.messages.push({ role: 'assistant', content: reply });
    renderAll(); saveState();
    try{ if(typeof window.refreshPointsWallet === 'function') window.refreshPointsWallet(); }catch(e){ __swallow(e, 'vwatch:wallet'); }
  }
  /* v-video-write-ask: «اكتب … على/في الفيديو» = جواب صادق محلّيّ — لا رفع ولا تحليل ولا توليد ولا خصم */
  async function writeSend(text, att){
    var cur = getCurrent();
    if(!cur){ var id = 'p_' + Date.now(); cur = { id: id, title: '', messages: [], code: '', codeType: 'html' }; state.projects.push(cur); state.currentId = id; }
    if(cur.messages.length === 0) cur.title = String(text || '').slice(0, 30);
    var um = { role: 'user', content: text };
    if(att) um.attachments = [{ name: att.name, isImage: false, isVideoWatch: true, label: att.label, durationSec: Math.round(att.durationSec || 0) }];
    cur.messages.push(um); cur.updatedAt = Date.now();
    window.__chatEditRequest = null;
    try{ if(typeof setChatEditNotice === 'function') setChatEditNotice(false); }catch(e){ __swallow(e, 'vwrite:edit'); }
    var promptEl = $('#prompt'); if(promptEl) promptEl.value = '';
    try{ window.__promptAutoGrow && window.__promptAutoGrow(); }catch(e){ __swallow(e, 'vwrite:grow'); }
    if(att){ pendingAttachments = pendingAttachments.filter(function(a){ return a !== att; }); renderAttachStrip(); }
    document.body.classList.remove('omranWelcome');
    cur.messages.push({ role: 'assistant', content: t('vwWriteNo') });
    renderAll(); saveState();
  }
  window.omranVideoWriteSend = writeSend;
  window.omranIsVideoFile = isVideoFile;
  window.omranIsAudioFile = isAudioFile;
  window.omranVideoAttachment = makeAttachment;
  window.omranWatchAnswer = answer; // app-47
  window.omranVideoWatchSend = send;
})();
