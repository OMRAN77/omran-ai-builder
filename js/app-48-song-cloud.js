/* ───────── v-song-cloud: الأغنية على كلّ أجهزته (المالك ٢٦ ديسمبر ٢٠٢٦: «أبيها تشتغل على كل أجهزتي»، «الي اريده مجاني») ─────────
 * بطاقة أغنية ملفّها على هذا الجهاز (ملحّنة أو مقطع مرفوع) تُرفع نسختها إلى حسابه في الخلفيّة، واحدة بعد واحدة، قطعًا (api/_lib/song-cloud.js).
 * والجهاز الآخر لا يحتاج علامة في المحادثة: المعرّف نفسه يُسأل عنه عند التشغيل، ثمّ تبقى نسخته على الجهاز فلا تُنزَّل ثانية.
 * الخادم بلا مخزن (off) = لا سطر ولا رفع. الحذف مع المحادثة؛ وحذف بلا شبكة ينتظر في aiapp_song_cloud_del. ١٤ لغة بمفاتيح songCloud*. */
(function(){
  'use strict';
  var S = window.__omranSong; if(!S || !S.kit) return;
  var K = S.kit, API = '/api/media?action=song&op=', KEPT = 'aiapp_song_cloud', DEL = 'aiapp_song_cloud_del', MAX = 40 * 1024 * 1024, PART = 4 * 1024 * 1024; // = الخادم
  var off = false, at = {}, tried = {}, line = Promise.resolve(), oldForget = window.omranClipForget; // at: go · done · full · big
  function list(k){ try{ var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a.filter(function(x){ return typeof x === 'string'; }) : []; }catch(e){ __swallow(e, 'cloud:list'); return []; } }
  function put(k, a){ try{ localStorage.setItem(k, JSON.stringify(a.slice(-800))); }catch(e){ __swallow(e, 'cloud:put'); } }
  function post(op, body, raw, ms){
    body.token = K.token();
    return fetch(API + op, { method: 'POST', headers: { 'Content-Type': raw ? 'application/octet-stream' : 'application/json' }, signal: AbortSignal.timeout(ms || 30000), body: raw ? new Blob([JSON.stringify(body) + '\n', raw]) : JSON.stringify(body) });
  }
  function kept(id){ return at[id] === 'done' || list(KEPT).indexOf(id) !== -1; }
  function mark(id){ var a = list(KEPT); if(a.indexOf(id) === -1){ a.push(id); put(KEPT, a); } }
  function say(id, st){ at[id] = st; var w = K.mounted[id]; if(w && w.__cloud) w.__cloud.textContent = text(id); }
  function text(id){ var st = kept(id) ? 'done' : at[id]; return st ? '☁️ ' + K.tt({ go: 'songCloudGo', done: 'songCloudOk', full: 'songCloudFull', big: 'songCloudBig' }[st]) : ''; }
  async function local(id){ if(K.blobs[id]) return K.blobs[id]; try{ return (await idbGet('song-' + id)) || null; }catch(e){ __swallow(e, 'cloud:idb'); return null; } }
  async function send(id){
    if(off || kept(id) || !K.token() || !K.find(id)) return;
    var b = await local(id); if(!b || !b.size) return;
    if(b.size > MAX){ say(id, 'big'); return; }
    try{
      var r = await post('keep', { id: id, bytes: b.size, mime: String(b.type || '').split(';')[0] }), d = await K.json(r);
      if(!r.ok) throw new Error('keep ' + r.status);
      if(d.state === 'off'){ off = true; return; }
      if(d.state === 'go') say(id, 'go');
      for(var bad = 0; d.state === 'go';){
        if(!K.find(id)) return; // حُذفت المحادثة أثناء الرفع
        var i = d.from, q = null;
        try{ r = await post('part', { id: id, i: i }, b.slice(i * PART, (i + 1) * PART), 180000); q = r.ok ? await K.json(r) : null; if(!q && r.status < 500) throw Object.assign(new Error('part ' + r.status), { stop: 1 }); }
        catch(e){ if(e.stop) throw e; __swallow(e, 'cloud:part'); }
        if(q && q.state) d = q; else if(++bad > 3) throw new Error('part'); else await K.sleep(2000 * bad);
      }
      if(d.state === 'done'){
        if(!K.find(id)){ drop([id]); return; }
        mark(id); say(id, 'done');
        if((K.find(id) || {}).unsaved){ K.patch(id, { unsaved: 0 }); K.persist(); K.refresh(id); }
      }else say(id, d.state === 'full' || d.state === 'big' ? d.state : '');
    }catch(e){ __swallow(e, 'cloud:send'); say(id, ''); }
  }
  /** الملفّ · null ليس في حسابه · false انقطعت الشبكة */
  async function get(c){
    if(off || !K.token()) return null;
    try{
      for(var parts = [], n = 1, type = '', i = 0; i < n; i++){
        var r = await post('pull', { id: c.id, i: i }, null, 120000);
        if(!r.ok) return r.status >= 500 ? false : null;
        n = Number(r.headers.get('X-Song-Parts')) || 1; type = r.headers.get('X-Song-Type') || 'audio/mpeg';
        parts.push(await r.arrayBuffer());
      }
      mark(c.id); say(c.id, 'done');
      return new Blob(parts, { type: type });
    }catch(e){ __swallow(e, 'cloud:get'); return false; }
  }
  /* ── الحذف ── */
  async function flush(){
    var a = list(DEL).slice(0, 40); if(!a.length || !K.token()) return;
    try{ var r = await post('forget', { ids: a }, null, 120000); if(!r.ok) throw new Error('forget ' + r.status); put(DEL, list(DEL).filter(function(x){ return a.indexOf(x) === -1; })); }
    catch(e){ __swallow(e, 'cloud:forget'); return; }
    if(list(DEL).length) await flush();
  }
  function drop(ids){
    put(KEPT, list(KEPT).filter(function(x){ return ids.indexOf(x) === -1; })); put(DEL, list(DEL).concat(ids));
    ids.forEach(function(id){ delete at[id]; });
    line = line.then(flush).catch(function(e){ __swallow(e, 'cloud:drop'); });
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
    if(off || kept(c.id) || tried[c.id] || !K.token()) return;
    tried[c.id] = 1;
    line = line.then(function(){ return send(c.id); }).catch(function(e){ __swallow(e, 'cloud:line'); });
  }
  S.cloud = { line: add, get: get, idle: function(){ return line; } };
  line = line.then(flush).catch(function(e){ __swallow(e, 'cloud:start'); });
})();
