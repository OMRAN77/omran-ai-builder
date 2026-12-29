/* v-song: صفحة الإهداء ‎/song?id=…‎ — الخادم (api/_lib/song-share.js) يضع بيانات الأغنية في ‎#song‎، وهنا الرسم والتشغيل.
   بلا تشغيل تلقائيّ (المتصفّحات تمنعه)، والنصوص بـtextContent وحده. اللغة من التطبيق (aiapp_lang) ثمّ المتصفّح ثمّ العربيّة. */
(function () {
  'use strict';
  // [إهداء إلى، سوّ مثلها، انتهى الرابط، تعذّر الصوت، تشغيل، إيقاف، صُنعت في، موضع الأغنية]
  var T = {
    ar: ['إهداء إلى {n}', '🎵 سوّ أغنية مثلها', 'هذي الأغنية انتهى رابطها أو أوقفها صاحبها.', 'ما قدرنا نشغّل الأغنية — جرّب مرّة ثانية.', 'تشغيل', 'إيقاف', 'صُنعت في om ai', 'موضع التشغيل'],
    en: ['For {n}', '🎵 Make a song like this', 'This song link has expired or its owner turned it off.', 'We could not play the song. Please try again.', 'Play', 'Pause', 'Made in om ai', 'Playback position'],
    fr: ['Pour {n}', '🎵 Créer une chanson comme celle-ci', 'Le lien de cette chanson a expiré ou a été désactivé.', 'Impossible de lire la chanson. Réessayez.', 'Lire', 'Pause', 'Créée avec om ai', 'Position de lecture'],
    es: ['Para {n}', '🎵 Crea una canción como esta', 'El enlace de esta canción caducó o su autor lo desactivó.', 'No pudimos reproducir la canción. Inténtalo de nuevo.', 'Reproducir', 'Pausar', 'Hecha en om ai', 'Posición de reproducción'],
    hi: ['{n} के लिए', '🎵 ऐसा ही गाना बनाएँ', 'इस गाने का लिंक समाप्त हो गया है या बंद कर दिया गया है।', 'गाना नहीं चल सका। फिर से कोशिश करें।', 'चलाएँ', 'रोकें', 'om ai में बना', 'प्लेबैक स्थिति'],
    ur: ['{n} کے لیے', '🎵 ایسا ہی گانا بنائیں', 'اس گانے کا لنک ختم ہو گیا ہے یا بند کر دیا گیا ہے۔', 'گانا نہیں چل سکا۔ دوبارہ کوشش کریں۔', 'چلائیں', 'روکیں', 'om ai میں بنا', 'پلے بیک کی جگہ'],
    bn: ['{n}-এর জন্য', '🎵 এমন একটি গান বানান', 'এই গানের লিংকের মেয়াদ শেষ বা এটি বন্ধ করা হয়েছে।', 'গানটি চালানো যায়নি। আবার চেষ্টা করুন।', 'চালান', 'থামান', 'om ai-তে তৈরি', 'প্লেব্যাক অবস্থান'],
    ne: ['{n} का लागि', '🎵 यस्तै गीत बनाउनुहोस्', 'यो गीतको लिङ्कको म्याद सकियो वा बन्द गरिएको छ।', 'गीत बजाउन सकिएन। फेरि प्रयास गर्नुहोस्।', 'बजाउनुहोस्', 'रोक्नुहोस्', 'om ai मा बनेको', 'प्लेब्याक स्थिति'],
    fil: ['Para kay {n}', '🎵 Gumawa ng ganitong kanta', 'Nag-expire na ang link ng kantang ito o isinara na ng may-ari.', 'Hindi mapatugtog ang kanta. Subukan muli.', 'I-play', 'I-pause', 'Ginawa sa om ai', 'Posisyon ng playback'],
    id: ['Untuk {n}', '🎵 Buat lagu seperti ini', 'Tautan lagu ini sudah kedaluwarsa atau dimatikan pemiliknya.', 'Lagu tidak bisa diputar. Coba lagi.', 'Putar', 'Jeda', 'Dibuat di om ai', 'Posisi pemutaran'],
    ml: ['{n}-ന് വേണ്ടി', '🎵 ഇതുപോലൊരു പാട്ട് ഉണ്ടാക്കൂ', 'ഈ പാട്ടിന്റെ ലിങ്ക് കാലഹരണപ്പെട്ടു അല്ലെങ്കിൽ ഉടമ നിർത്തി.', 'പാട്ട് പ്ലേ ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.', 'പ്ലേ', 'നിർത്തുക', 'om ai-ൽ നിർമ്മിച്ചത്', 'പ്ലേബാക്ക് സ്ഥാനം'],
    ru: ['Для {n}', '🎵 Создать такую же песню', 'Срок ссылки на песню истёк, или автор её отключил.', 'Не удалось воспроизвести песню. Попробуйте ещё раз.', 'Воспроизвести', 'Пауза', 'Создано в om ai', 'Позиция воспроизведения'],
    tr: ['{n} için', '🎵 Böyle bir şarkı yap', 'Bu şarkının bağlantısının süresi doldu veya sahibi kapattı.', 'Şarkı çalınamadı. Tekrar deneyin.', 'Çal', 'Duraklat', 'om ai ile yapıldı', 'Oynatma konumu'],
    zh: ['献给 {n}', '🎵 制作一首这样的歌', '这首歌的链接已过期或已被作者关闭。', '无法播放这首歌，请重试。', '播放', '暂停', '由 om ai 制作', '播放位置']
  };
  function pick(c) { var b = String(c || '').toLowerCase().split(/[-_]/)[0]; if (b === 'tl') b = 'fil'; return T[b] ? b : ''; }
  var lang = '';
  try { lang = pick(localStorage.getItem('aiapp_lang')); } catch (e) { lang = ''; /* تخزين محجوب — لغة المتصفّح */ }
  if (!lang) lang = pick(navigator.language) || 'ar';
  var S = T[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = (lang === 'ar' || lang === 'ur') ? 'rtl' : 'ltr';
  var D = null;
  try { D = JSON.parse(document.getElementById('song').textContent); } catch (e) { D = null; /* بيانات لا تُقرأ = صفحة «انتهى الرابط» */ }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var app = document.getElementById('app'); app.className = 'wrap';
  var cta = el('a', 'cta', S[1]); cta.href = '/?song=1';
  var by = el('div', 'by', S[6]);
  if (!D || !D.id) { var top0 = el('div', 'top'); top0.appendChild(el('div', 'note', '🎵')); app.appendChild(top0); app.appendChild(el('p', 'msg', S[2])); app.appendChild(cta); app.appendChild(by); return; }

  var top = el('div', 'top');
  if (D.photo) {
    var im = el('img', 'pic'); im.alt = ''; im.src = D.photo;
    im.onerror = function () { im.replaceWith(el('div', 'note', '🎵')); };
    top.appendChild(im);
  } else top.appendChild(el('div', 'note', '🎵'));
  if (D.to) { var to = el('div', 'to', '🎁 ' + S[0].replace('{n}', function () { return D.to; })); to.dir = 'auto'; top.appendChild(to); }
  var h = el('h1', '', D.title || 'om ai'); h.dir = 'auto'; top.appendChild(h);
  app.appendChild(top);

  var au = el('audio'); au.preload = 'metadata'; au.src = D.audio; app.appendChild(au);
  var ctl = el('div', 'ctl'), play = el('button', 'play', '▶'), seek = el('input'), time = el('span', 'time', '0:00');
  play.type = 'button'; play.setAttribute('aria-label', S[4]);
  seek.type = 'range'; seek.min = '0'; seek.max = '1000'; seek.value = '0'; seek.setAttribute('aria-label', S[7]);
  ctl.appendChild(play); ctl.appendChild(seek); ctl.appendChild(time); app.appendChild(ctl);
  var msg = el('div', 'msg'); msg.setAttribute('role', 'status'); msg.hidden = true; app.appendChild(msg);
  var box = el('div', 'lines'), rows = [], on = -1, drag = false, raf = 0;
  var lines = Array.isArray(D.lines) ? D.lines : [];
  function dur() { return isFinite(au.duration) && au.duration > 0 ? au.duration : 0; }
  /* نسخة starts في js/app-45-song.js: أزمنة الخادم، وإلّا التوزيع بطول السطر بعد مقدّمة قصيرة */
  function starts() {
    if (lines.length && lines.every(function (l) { return typeof l.s === 'number'; })) return lines.map(function (l) { return l.s; });
    var d = dur(); if (!d) return [];
    var lead = Math.min(8, d * 0.08), sum = 0, at = 0;
    lines.forEach(function (l) { sum += l.t.length + 6; });
    return lines.map(function (l) { var s = lead + (d * 0.95 - lead) * at / (sum || 1); at += l.t.length + 6; return s; });
  }
  function fail() { msg.textContent = S[3]; msg.hidden = false; }
  function go() { msg.hidden = true; if (au.error) au.load(); var p = au.play(); if (p && p.catch) p.catch(function (e) { if (!e || e.name !== 'AbortError') fail(); }); }
  lines.forEach(function (l, i) {
    var b = el('button', 'line', l.t); b.type = 'button'; b.dir = 'auto';
    b.onclick = function () { var s = starts()[i]; if (s != null) au.currentTime = s; go(); };
    rows.push(b); box.appendChild(b);
  });
  app.appendChild(box); app.appendChild(cta); app.appendChild(by);
  function clock(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function tick() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    var d = dur(), now = au.currentTime, st = starts(), k = -1;
    play.textContent = au.paused ? '▶' : '❚❚'; play.setAttribute('aria-label', au.paused ? S[4] : S[5]);
    if (!drag) seek.value = d ? String(Math.round(now / d * 1000)) : '0';
    time.textContent = clock(now) + (d ? ' / ' + clock(d) : '');
    for (var i = 0; i < st.length; i++) if (now >= st[i] - 0.15 && !lines[i].u) k = i; // v-song-sung
    if (!au.currentTime && au.paused) k = -1;
    if (k !== on) {
      if (rows[on]) rows[on].classList.remove('on');
      on = k;
      if (rows[on]) { rows[on].classList.add('on'); box.scrollTop = Math.max(0, rows[on].offsetTop - box.clientHeight / 2 + rows[on].offsetHeight / 2); }
    }
    if (!au.paused) raf = requestAnimationFrame(tick);
  }
  ['play', 'pause', 'ended', 'loadedmetadata', 'seeked', 'timeupdate'].forEach(function (e) { au.addEventListener(e, tick); });
  au.addEventListener('error', fail);
  play.onclick = function () { if (au.paused) go(); else au.pause(); };
  seek.addEventListener('input', function () { drag = true; });
  seek.addEventListener('change', function () { drag = false; if (dur()) au.currentTime = dur() * Number(seek.value) / 1000; });
})();
