/* ───────── v-share-sheet: نافذة مشاركة واحدة لكلّ التطبيق (لقطة المالك ٧ نوفمبر: نافذة يوتيوب — دوائر التطبيقات ورابط بزرّ «نسخ» —
 * «الي اريده في التطبيق نفس هذي في كل التطبيق»، ثمّ «الصور لا ترسمه، الي اريده الصور الرسمية») ─────────
 * الجذر: تطبيق متجر مايكروسوفت يُعدّ «تطبيقًا» (omranLikelyApp: display-mode standalone) فكانت مسارات المشاركة تفتح لوحة ويندوز —
 * تعلق على الدوّارة «مشاركة». الآن كلّ زرّ مشاركة يفتح هذه النافذة داخل التطبيق:
 *   WhatsApp · Telegram · Facebook · X · Snapchat · الرسائل (الجوّال) · البريد · المزيد (الجوّال وحده: ورقة الهاتف أو جسر غلاف المتجر —
 *   الطريق الوحيد لإرسال الملفّ نفسه) ثمّ الرابط بزرّ «نسخ». لا «المزيد» على ويندوز/ماك أبدًا (هو لوحة ويندوز المعلّقة). إنستغرام لا
 *   يقبل المشاركة من المواقع فلا زرّ له (قرار المالك: سناب شات مكانه).
 * الشعارات رسميّة: مسارات Simple Icons (CC0) بألوان العلامات؛ البريد والمزيد أيقونتان عامّتان كيوتيوب.
 * الحاسوب: نافذة وسط بصفّ واحد يتمرّر بسهمين؛ الجوّال: ورقة من الأسفل بشبكة ٤ أعمدة (لا تمرير أفقيّ — فخّ هواوي v-shelf-nocomposite).
 * داخل <dialog> مفتوح (الإعدادات) تُلحق النافذة بالحوار نفسه وإلّا رُسمت خلف طبقته العليا.
 * opts: { url, getUrl (وعد رابط يُجهَّز عند الفتح — رفع الصورة)، text، title، file (File لـ«المزيد»)، more (دالّة بديلة لـ«المزيد»)،
 *         extras: [{ label, icon: 'download'|'copy', onClick(close, note) }] }
 * ملفّ مستقلّ لا جزء من الحزمة (v-share-next): تحمّله index.html قبل الحزمة، وتحمّله الصفحات المستقلّة (استوديو الإعلانات) وحدها.
 * لذلك لا يمسّ أيّ اسم من الحزمة إلّا عبر typeof/window وقت الاستدعاء، ولا يعرّف اسمًا عُلويًّا (كلّه داخل هذه الدالّة). */
(function(){
  'use strict';
  /* الكتمة الموحّدة إن وُجدت وقت الخطأ (الحزمة تستبدل بذرة index.html بنسختها الكاملة بعد هذا الملفّ) — الصفحات المستقلّة بلاها */
  function sw(e, c){ try{ if(typeof window.__swallow === 'function') window.__swallow(e, c); }catch(x){ typeof __swallow === 'function' && __swallow(x, 'share-sheet:18'); /* guard-ok — لا استثناء من داخل الكتمة */ } }
  var P = {"whatsapp": "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z", "telegram": "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z", "facebook": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z", "x": "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z", "snapchat": "M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z", "googlemessages": "M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zM4.911 7.089h11.456a2.197 2.197 0 0 1 2.165 2.19v5.863a2.213 2.213 0 0 1-2.177 2.178H8.04c-1.174 0-2.04-.99-2.04-2.178v-4.639L4.503 7.905c-.31-.42-.05-.816.408-.816zm3.415 2.19c-.347 0-.68.21-.68.544 0 .334.333.544.68.544h7.905c.346 0 .68-.21.68-.544 0-.334-.334-.545-.68-.545zm0 2.177c-.347 0-.68.21-.68.544 0 .334.333.544.68.544h7.905c.346 0 .68-.21.68-.544 0-.334-.334-.544-.68-.544zm-.013 2.19c-.346 0-.68.21-.68.544 0 .334.334.544.68.544h5.728c.347 0 .68-.21.68-.544 0-.334-.333-.545-.68-.545z"};
  var BRAND = {
    whatsapp: { bg: '#25D366', fg: '#fff', d: P.whatsapp, s: 0.62 },
    telegram: { bg: '#fff', fg: '#26A5E4', d: P.telegram, s: 1, round: true },
    facebook: { bg: '#fff', fg: '#0866FF', d: P.facebook, s: 1, round: true },
    x: { bg: '#000', fg: '#fff', d: P.x, s: 0.5 },
    snapchat: { bg: '#FFFC00', fg: '#fff', d: P.snapchat, s: 0.62, stroke: '#000' },
    messages: { bg: '#fff', fg: '#1A73E8', d: P.googlemessages, s: 1, round: true }
  };
  var LINE = {
    chat: '<path d="M4 6a3 3 0 013-3h10a3 3 0 013 3v7a3 3 0 01-3 3H10l-5 4v-4.3A3 3 0 014 13V6z" fill="currentColor" stroke="none"/>',
    email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    more: '<circle cx="6" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18" cy="12" r="1.3" fill="currentColor"/>',
    download: '<path d="M12 3v11m0 0l-4-4m4 4l4-4M5 17v2a2 2 0 002 2h10a2 2 0 002-2v-2"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>'
  };
  /* v-follow-share: حسابات التطبيق نفسها التي في «عن البرنامج» (روابطها وأيقوناتها — يثبّت التطابقَ tests/follow-share.test.cjs) */
  var FOLLOW = [
    { n: 'TikTok', u: 'https://www.tiktok.com/@omranaibuilderver', bg: '#000', d: 'M16.6 2h-3.3v13.5a3 3 0 11-2.1-2.9V9.2a6.1 6.1 0 104.4 5.9V8.5a7.8 7.8 0 004.6 1.5V6.8a4.6 4.6 0 01-3.6-4.8z' },
    { n: 'Instagram', u: 'https://www.instagram.com/omranaibuilder/', bg: 'linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)', d: 'M12 2.2c3.2 0 3.6 0 4.9.07 1.2.06 2 .25 2.6.5.7.28 1.2.6 1.7 1.1.5.5.9 1 1.1 1.7.25.6.44 1.4.5 2.6.06 1.3.07 1.7.07 4.9s0 3.6-.07 4.9c-.06 1.2-.25 2-.5 2.6-.28.7-.6 1.2-1.1 1.7-.5.5-1 .9-1.7 1.1-.6.25-1.4.44-2.6.5-1.3.06-1.7.07-4.9.07s-3.6 0-4.9-.07c-1.2-.06-2-.25-2.6-.5-.7-.28-1.2-.6-1.7-1.1-.5-.5-.9-1-1.1-1.7-.25-.6-.44-1.4-.5-2.6C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.9c.06-1.2.25-2 .5-2.6.28-.7.6-1.2 1.1-1.7.5-.5 1-.9 1.7-1.1.6-.25 1.4-.44 2.6-.5C8.4 2.2 8.8 2.2 12 2.2zm0 1.8c-3.14 0-3.5 0-4.75.07-1 .05-1.6.2-1.98.35-.5.2-.85.42-1.22.8-.38.37-.6.72-.8 1.22-.15.38-.3.98-.35 1.98C2.8 8.5 2.8 8.86 2.8 12s0 3.5.07 4.75c.05 1 .2 1.6.35 1.98.2.5.42.85.8 1.22.37.38.72.6 1.22.8.38.15.98.3 1.98.35 1.25.07 1.61.07 4.75.07s3.5 0 4.75-.07c1-.05 1.6-.2 1.98-.35.5-.2.85-.42 1.22-.8.38-.37.6-.72.8-1.22.15-.38.3-.98.35-1.98.07-1.25.07-1.61.07-4.75s0-3.5-.07-4.75c-.05-1-.2-1.6-.35-1.98-.2-.5-.42-.85-.8-1.22-.37-.38-.72-.6-1.22-.8-.38-.15-.98-.3-1.98-.35C15.5 4 15.14 4 12 4zm0 3.4a4.6 4.6 0 110 9.2 4.6 4.6 0 010-9.2zm0 1.8a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6zm4.8-2.2a1.08 1.08 0 110 2.16 1.08 1.08 0 010-2.16z' },
    { n: 'YouTube', u: 'https://www.youtube.com/@omran-ai-builder', bg: '#FF0000', d: 'M23.5 6.2a3 3 0 00-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 00.5 6.2 31 31 0 000 12a31 31 0 00.5 5.8 3 3 0 002.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 002.1-2.1A31 31 0 0024 12a31 31 0 00-.5-5.8zM9.6 15.5v-7l6.3 3.5-6.3 3.5z' },
    { n: 'Facebook', u: 'https://www.facebook.com/61595409062427', bg: '#1877F2', d: 'M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V22h3.4z' },
    { n: 'X', u: 'https://x.com/omranalsamxa3p', bg: '#000', d: 'M18.9 2H22l-7.6 8.7L23.3 22h-6.9l-5.4-6.9L4.7 22H1.6l8.2-9.3L1 2h7.1l4.9 6.4L18.9 2zm-1.2 18h1.9L7.4 4H5.4l12.3 16z' }
  ];
  function tt(k, ar, en){
    try{ var v = (typeof window.t === 'function') ? window.t(k) : ''; if(typeof v === 'string' && v && v !== k) return v; }catch(e){ sw(e, 'share-sheet:t'); }
    var l = ''; try{ l = (typeof lang !== 'undefined' && lang) ? lang : (document.documentElement.lang || 'ar'); }catch(e){ l = 'ar'; }
    return (l === 'ar' || l === 'ur') ? ar : en;
  }
  function phone(){ try{ return typeof omranMobileUA === 'function' ? !!omranMobileUA() : /Android|iPhone|iPad|iPod|HarmonyOS|HUAWEI|Mobile/i.test(navigator.userAgent || ''); }catch(e){ return false; } }
  function android(){ try{ return /Android|HarmonyOS|HUAWEI|HONOR/i.test(navigator.userAgent || ''); }catch(e){ return false; } }
  function brandSvg(b){
    var k = b.s, off = (24 - 24 * k) / 2;
    var g = '<g transform="translate(' + off + ' ' + off + ') scale(' + k + ')"><path d="' + b.d + '" fill="' + b.fg + '"' + (b.stroke ? ' stroke="' + b.stroke + '" stroke-width="1.1" paint-order="stroke"' : '') + '/></g>';
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (b.round ? '<circle cx="12" cy="12" r="10.6" fill="#fff"/>' : '') + g + '</svg>';
  }
  function lineSvg(name){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (LINE[name] || '') + '</svg>'; }
  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = String(text); return e; }
  function copyText(txt){
    try{ if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).catch(function(e){ sw(e, 'share-sheet:copy-async'); }); return true; } }catch(e){ sw(e, 'share-sheet:copy'); }
    try{ var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok; }catch(e){ sw(e, 'share-sheet:copy-legacy'); }
    return false;
  }
  function openUrl(u){
    if(/^(mailto|sms):/i.test(u)){ try{ location.href = u; return; }catch(e){ sw(e, 'share-sheet:href'); } }
    try{ var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(a); a.click(); setTimeout(function(){ try{ a.remove(); }catch(e){ sw(e, 'share-sheet:a-rm'); } }, 1500); return; }catch(e){ sw(e, 'share-sheet:a'); }
    try{ window.open(u, '_blank', 'noopener'); }catch(e){ sw(e, 'share-sheet:open'); }
  }
  function css(){
    if(document.getElementById('omShareCss')) return;
    var st = document.createElement('style'); st.id = 'omShareCss';
    st.textContent = '.omShOv{position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}'
      + '.omSh{box-sizing:border-box;width:min(560px,calc(100vw - 24px));background:#212121;color:#fff;border-radius:16px;padding:18px 20px 20px;box-shadow:0 20px 60px rgba(0,0,0,.5);font-family:inherit;text-align:start}'
      + '.omShHd{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}.omShHd b{font-size:17px;font-weight:700}'
      + '.omShX{-webkit-appearance:none;appearance:none;background:none;border:0;color:#ddd;cursor:pointer;padding:4px;display:flex}.omShX svg{width:24px;height:24px}'
      + '.omShRowW{position:relative}.omShRow{display:flex;gap:18px;overflow-x:auto;scrollbar-width:none;padding:2px 2px 6px;scroll-behavior:smooth}.omShRow::-webkit-scrollbar{display:none}'
      + '.omShIt{-webkit-appearance:none;appearance:none;background:none;border:0;color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;min-width:72px;padding:0}'
      + '.omShIt span{font-size:12.5px;color:#e5e5e5;white-space:nowrap}.omShIt[disabled]{opacity:.4;cursor:default}'
      + '.omShC{width:60px;height:60px;border-radius:50%;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#fff}.omShC svg{width:100%;height:100%;display:block}'
      + '.omShC.ln svg{width:28px;height:28px}'
      + '.omShArr{position:absolute;top:12px;width:38px;height:38px;border-radius:50%;border:0;background:#3a3a3a;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.5);z-index:2;font-size:20px;line-height:1}'
      + '.omShArr[hidden]{display:none}'
      + '.omShLk{margin-top:18px;display:flex;align-items:center;gap:10px;border:1px solid #3d3d3d;border-radius:12px;background:#0f0f0f;padding:8px 10px}'
      + '.omShLk input{flex:1;min-width:0;background:none;border:0;outline:0;color:#ddd;font:inherit;font-size:14px;direction:ltr;text-align:left;text-overflow:ellipsis}'
      + '.omShLk button{-webkit-appearance:none;appearance:none;border:0;cursor:pointer;background:#3ea6ff;color:#0f0f0f;font:inherit;font-weight:700;border-radius:999px;padding:8px 16px;font-size:13.5px;white-space:nowrap}'
      + '.omShLk button[disabled]{opacity:.5;cursor:default}'
      + '.omShNote{margin-top:10px;font-size:12.5px;color:#bdbdbd;min-height:1em}'
      + '.omShFw{margin-top:8px;padding-top:14px;border-top:1px solid #3d3d3d;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 14px;font-size:13.5px;font-weight:700}'
      + '.omShFw div{display:flex;gap:10px}.omShFw a{width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;text-decoration:none}.omShFw svg{width:20px;height:20px}'
      /* omShPh: هاتف في صفحة مستقلّة بلا html.mobile-ui (استوديو الإعلانات) — الورقة نفسها بلا تمرير أفقيّ */
      + 'html.mobile-ui .omShOv,.omShOv.omShPh{align-items:flex-end}html.mobile-ui .omSh,.omShPh .omSh{width:100%;border-radius:18px 18px 0 0;padding-bottom:calc(22px + env(safe-area-inset-bottom,0px))}'
      + 'html.mobile-ui .omShRow,.omShPh .omShRow{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px 4px;overflow:visible}html.mobile-ui .omShIt,.omShPh .omShIt{min-width:0}html.mobile-ui .omShArr,.omShPh .omShArr{display:none}'
      + 'html[data-mode="light"] .omSh{background:#fff;color:#0f0f0f}html[data-mode="light"] .omShIt span{color:#0f0f0f}html[data-mode="light"] .omShX{color:#333}'
      + 'html[data-mode="light"] .omShLk{background:#f2f2f2;border-color:#e0e0e0}html[data-mode="light"] .omShLk input{color:#0f0f0f}html[data-mode="light"] .omShC.ln{background:#e8e8e8 !important;color:#0f0f0f}'
      + 'html[data-mode="light"] .omShNote{color:#555}html[data-mode="light"] .omShFw{border-color:#e0e0e0}';
    document.head.appendChild(st);
  }
  function host(){ try{ var ds = document.querySelectorAll('dialog[open]'); if(ds.length) return ds[ds.length - 1]; }catch(e){ sw(e, 'share-sheet:host'); } return document.body; }

  window.omranShareSheet = function(opts){
    var o = opts || {};
    css();
    try{ var old = document.querySelector('.omShOv'); if(old) old.remove(); }catch(e){ sw(e, 'share-sheet:old'); }
    var text = String(o.text || '').trim(), url = String(o.url || ''), pending = !url && typeof o.getUrl === 'function';
    var title = o.title || tt('shareSheetTitle', 'مشاركة', 'Share');
    var ov = el('div', 'omShOv'), sh = el('div', 'omSh'); ov.appendChild(sh);
    try{ sh.dir = (document.documentElement.dir || 'rtl'); }catch(e){ sw(e, 'share-sheet:dir'); }
    var close = function(){ try{ ov.remove(); document.removeEventListener('keydown', onKey, true); }catch(e){ sw(e, 'share-sheet:close'); } };
    var onKey = function(e){ if(e.key === 'Escape'){ e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey, true);
    ov.addEventListener('click', function(e){ if(e.target === ov) close(); });
    var hd = el('div', 'omShHd'); hd.appendChild(el('b', '', title));
    var xb = el('button', 'omShX'); xb.type = 'button'; xb.setAttribute('aria-label', tt('closeTitle', 'إغلاق', 'Close'));
    xb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    xb.onclick = close; hd.appendChild(xb); sh.appendChild(hd);
    var note = el('div', 'omShNote');
    var say = function(m){ note.textContent = m || ''; };
    var msg = function(){ return [text, url].filter(Boolean).join('\n'); };
    var e = encodeURIComponent;
    var isPhone = phone();
    /* need: يحتاج رابطًا (فيسبوك وسناب لا يقبلان نصًّا وحده) */
    var APPS = [
      { id: 'whatsapp', n: 'WhatsApp', go: function(){ return 'https://wa.me/?text=' + e(msg()); } },
      { id: 'telegram', n: 'Telegram', go: function(){ return 'https://t.me/share/url?url=' + e(url || text) + (url && text ? '&text=' + e(text) : ''); } },
      { id: 'facebook', n: 'Facebook', need: true, go: function(){ return 'https://www.facebook.com/sharer/sharer.php?u=' + e(url); } },
      { id: 'x', n: 'X', go: function(){ return 'https://x.com/intent/tweet?text=' + e(text || '') + (url ? '&url=' + e(url) : ''); } },
      { id: 'snapchat', n: 'Snapchat', need: true, go: function(){ return 'https://www.snapchat.com/scan?attachmentUrl=' + e(url); } }
    ];
    if(isPhone) APPS.push({ id: 'messages', n: tt('shareMessages', 'الرسائل', 'Messages'), line: !android() ? 'chat' : '', go: function(){ return 'sms:?&body=' + e(msg()); } });
    APPS.push({ id: 'email', n: tt('shareEmail', 'البريد', 'Email'), line: 'email', bg: '#5f6368', go: function(){ return 'mailto:?subject=' + e(o.mailSubject || 'om ai') + '&body=' + e(msg()); } });
    var bridged = typeof omranNativeBridge === 'function' && !!omranNativeBridge('omranShare') && typeof msgDownloadBlob === 'function';
    var canMore = isPhone && (typeof o.more === 'function' || (bridged && (o.file || o.filePromise)) || typeof navigator.share === 'function'); /* الملفّ قد يُجهَّز بعد الفتح (filePromise) — غلاف المتجر بلا navigator.share */
    var rowW = el('div', 'omShRowW'), row = el('div', 'omShRow'); rowW.appendChild(row);
    var needBtns = [];
    var addItem = function(label, circle, onClick, needsUrl){
      var b = el('button', 'omShIt'); b.type = 'button';
      b.appendChild(circle); b.appendChild(el('span', '', label));
      b.onclick = function(ev){ try{ if(ev && ev.stopPropagation) ev.stopPropagation(); if(b.disabled) return; onClick(); }catch(err){ sw(err, 'share-sheet:item'); } };
      if(needsUrl){ needBtns.push(b); if(!url) b.disabled = true; }
      row.appendChild(b);
      return b;
    };
    var nothing = !url && !pending && !text; /* ملفّ بلا رابط ولا نصّ: «المزيد» والإضافات وحدها — لا واتساب برسالة فارغة */
    APPS.forEach(function(a){
      if(nothing || (a.need && !url && !pending)) return;
      var c = el('div', 'omShC' + (a.line ? ' ln' : ''));
      if(a.line){ c.style.background = a.bg || '#34C759'; c.innerHTML = lineSvg(a.line); }
      else { var br = BRAND[a.id]; c.style.background = br.round ? 'transparent' : br.bg; c.innerHTML = brandSvg(br); }
      addItem(a.n, c, function(){ openUrl(a.go()); }, !!(a.need || (pending && !text)));
    });
    if(canMore){
      var mc = el('div', 'omShC ln'); mc.style.background = '#3a3a3a'; mc.innerHTML = lineSvg('more');
      addItem(tt('shareMore', 'المزيد', 'More'), mc, function(){
        if(typeof o.more === 'function'){ o.more(close); return; }
        if(bridged && !o.file && o.filePromise){ /* جسر الغلاف لا يحتاج إذن اللمسة — ننتظر الملفّ ثمّ نسلّمه */
          say(tt('sharePreparing', 'جارٍ تجهيز الرابط…', 'Preparing the link…'));
          o.filePromise.then(function(){ if(o.file){ msgDownloadBlob(o.file, o.file.name || 'omran-file'); close(); } else say(tt('shareFail', 'تعذّرت المشاركة — جرّب نسخ الرابط', 'Could not share — try copying the link')); },
            function(err){ sw(err, 'share-sheet:more-file'); say(tt('shareFail', 'تعذّرت المشاركة — جرّب نسخ الرابط', 'Could not share — try copying the link')); });
          return;
        }
        try{
          if(o.file && typeof omranNativeBridge === 'function' && omranNativeBridge('omranShare') && typeof msgDownloadBlob === 'function'){ msgDownloadBlob(o.file, o.file.name || 'omran-file'); close(); return; }
          var data = (o.file && navigator.canShare && navigator.canShare({ files: [o.file] })) ? { files: [o.file] } : { title: 'om ai', text: text || undefined, url: url || undefined };
          var pr = navigator.share(data);
          if(pr && pr.then) pr.then(close, function(err){ if(!(err && err.name === 'AbortError')) say(tt('shareFail', 'تعذّرت المشاركة — جرّب نسخ الرابط', 'Could not share — try copying the link')); });
        }catch(err){ sw(err, 'share-sheet:more'); say(tt('shareFail', 'تعذّرت المشاركة — جرّب نسخ الرابط', 'Could not share — try copying the link')); }
      }, false);
    }
    (o.extras || []).forEach(function(x){
      var c = el('div', 'omShC ln'); c.style.background = '#3a3a3a'; c.innerHTML = lineSvg(x.icon || 'download');
      /* «⬇️ تحميل» من القاموس تحت دائرة فيها أيقونة التحميل نفسها = سهمان — الرمز البادئ يُحذف من التسمية */
      addItem(String(x.label || '').replace(/^[←-⯿️\s]+/, ''), c, function(){ x.onClick(close, say); }, false);
    });
    var prev = el('button', 'omShArr'), next = el('button', 'omShArr');
    prev.type = next.type = 'button'; prev.textContent = '‹'; next.textContent = '›';
    prev.style.left = '-14px'; next.style.right = '-14px';
    prev.setAttribute('aria-label', '‹'); next.setAttribute('aria-label', '›');
    prev.onclick = function(){ row.scrollBy({ left: -260, behavior: 'smooth' }); };
    next.onclick = function(){ row.scrollBy({ left: 260, behavior: 'smooth' }); };
    rowW.appendChild(prev); rowW.appendChild(next);
    var arrows = function(){
      var max = row.scrollWidth - row.clientWidth, x = row.scrollLeft;
      if(max <= 2){ prev.hidden = next.hidden = true; return; }
      /* يمين-يسار في كروم: scrollLeft من ٠ نزولًا إلى -max */
      var rtl = getComputedStyle(row).direction === 'rtl';
      var atLeft = rtl ? (x <= -max + 2) : (x <= 2), atRight = rtl ? (x >= -2) : (x >= max - 2);
      prev.hidden = atLeft; next.hidden = atRight;
    };
    row.addEventListener('scroll', arrows, { passive: true });
    sh.appendChild(rowW);
    var lk = el('div', 'omShLk'), inp = el('input'); inp.readOnly = true; inp.setAttribute('aria-label', title);
    var cp = el('button', '', tt('shareCopy', 'نسخ', 'Copy')); cp.type = 'button';
    var setUrl = function(u){
      url = String(u || ''); inp.value = url || text; cp.disabled = !inp.value;
      var rtlTxt = !url && /[\u0600-\u06FF]/.test(text); inp.style.direction = rtlTxt ? 'rtl' : 'ltr'; inp.style.textAlign = rtlTxt ? 'right' : 'left'; /* نصّ الردّ العربيّ من اليمين، والرابط من اليسار */
      needBtns.forEach(function(b){ b.disabled = !url; });
    };
    cp.onclick = function(){ if(copyText(url || text)){ cp.textContent = tt('shareSheetCopied', 'تمّ النسخ', 'Copied'); setTimeout(function(){ cp.textContent = tt('shareCopy', 'نسخ', 'Copy'); }, 1600); } else say(tt('sheetCopyFail', 'تعذّر النسخ', 'Copy failed')); };
    inp.addEventListener('focus', function(){ try{ inp.select(); }catch(err){ sw(err, 'share-sheet:select'); } });
    lk.appendChild(inp); lk.appendChild(cp);
    if(url || text || pending) sh.appendChild(lk);
    sh.appendChild(note);
    /* v-follow-share: من يشارك نتيجته راضٍ عنها — هنا يُدعى للمتابعة، لا بنافذة تقطع عليه. الرمز البادئ في العنوان يُحذف كتسميات الإضافات */
    var fw = el('div', 'omShFw'), fi = el('div');
    fw.appendChild(el('span', '', tt('socialTitle', 'تابعنا على مواقع التواصل الاجتماعي', 'Follow us on social media').replace(/^\s*📱\s*/, '')));
    FOLLOW.forEach(function(f){
      var a = el('a'); a.href = f.u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = f.n; a.setAttribute('aria-label', f.n);
      a.style.background = f.bg; a.innerHTML = '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="' + f.d + '"/></svg>'; fi.appendChild(a);
    });
    fw.appendChild(fi); sh.appendChild(fw);
    setUrl(url);
    if(pending){
      inp.value = tt('sharePreparing', 'جارٍ تجهيز الرابط…', 'Preparing the link…'); cp.disabled = true;
      Promise.resolve().then(o.getUrl).then(function(u){ if(!ov.isConnected) return; if(u) setUrl(u); else { setUrl(''); say(tt('shareLinkFail', 'تعذّر تجهيز الرابط', 'Could not prepare the link')); } },
        function(err){ sw(err, 'share-sheet:get-url'); if(!ov.isConnected) return; setUrl(''); say((err && err.userMsg) || tt('shareLinkFail', 'تعذّر تجهيز الرابط', 'Could not prepare the link')); });
    }
    if(isPhone && typeof omranMobileUA !== 'function') ov.className += ' omShPh'; /* صفحة مستقلّة على هاتف */
    host().appendChild(ov);
    setTimeout(arrows, 0);
    return true;
  };

  /* ── زرّ «مشاركة» بجانب كلّ زرّ تحميل لنتيجة (المالك ٧ نوفمبر بلقطة استوديو فيها «تحميل الصورة» و«حفظ في المفضلة» وحدهما:
     «مافي اي شي — فقط تحميل في التطبيق كامل في الهاتف والكمبيوتر… الايميل والسناب والتواصل الاجتماعي») ──
     omranShareMedia({ src, name, kind }): الصورة ← omranSaveImage(…, 'share') (رابط /i/ أسبوعًا + «المزيد» بالملفّ)، وفي صفحة بلاه رفع /i/
     مباشر (uploadImageForShare)؛ الفيديو والـPDF والملفّ: رابط https قائم يُشارَك كما هو، وdata:/blob: يُرفع إلى /api/media (PDF ≈٣ م.ب،
     ملفّ ≈٤ م.ب، أسبوعًا) — الأكبر سطر واضح و«المزيد» على الهاتف بالملفّ نفسه، و«تحميل» دائرة إضافيّة.
     omranAddShareNextTo(dl, { getSrc, name, kind, after }): زرّ بصنف زرّ التحميل وأسلوبه نفسه يُدرج بعده (أو بعد after)، يظهر ويختفي معه
     (مراقب سماته)، ونصّه بمفتاح shareNextBtn فيتبع تبديل اللغة. omranShareNextAuto(): يربط قائمة عناصر التحميل المعروفة (SHARE_NEXT) كلّما
     ظهرت في الصفحة — القوالب تُحقن بعد الحزمة. */
  function kindOf(src, name, mime){
    var s = (typeof src === 'string') ? src : '', n = String(name || '').toLowerCase(), m = String(mime || (src && src.type) || '').toLowerCase();
    var both = n + ' ' + s.slice(0, 300).toLowerCase();
    if(/^image\//.test(m) || /^data:image\//i.test(s) || /\.(png|jpe?g|webp|gif|bmp|avif|heic)(\?|#|\s|$)/i.test(both) || /\/i\/[a-f0-9]{6,}/i.test(s)) return 'image';
    if(/^video\//.test(m) || /^data:video\//i.test(s) || /\.(mp4|webm|mov|m4v)(\?|#|\s|$)/i.test(both)) return 'video';
    if(/pdf/.test(m) || /^data:application\/pdf/i.test(s) || /\.pdf(\?|#|\s|$)/i.test(both)) return 'pdf';
    return 'file';
  }
  function blobOf(src){
    if(src && typeof src === 'object' && typeof src.size === 'number') return Promise.resolve(src);
    return fetch(String(src)).then(function(r){ if(!r.ok) throw new Error('fetch ' + r.status); return r.blob(); });
  }
  function bigErr(){ var e = new Error('too-large'); e.userMsg = tt('shareFileBig', 'الملفّ أكبر من حدّ رابط المشاركة — حمّله وأرسله، أو من «المزيد» في الجوّال', 'The file is too big for a share link — download it and send it, or use More on your phone'); return e; }
  /* رمز الجلسة: authGet في التطبيق، والتخزين المحلّيّ في الصفحات المستقلّة (كـTOKEN في ad-studio.html) — الرفع يُرفض بلا رمز */
  function token(){
    try{ if(typeof authGet === 'function') return authGet('aiapp_auth_token') || ''; }catch(e){ sw(e, 'share-next:token'); }
    try{ return localStorage.getItem('aiapp_auth_token') || ''; }catch(e){ return ''; }
  }
  function readData(blob){ return new Promise(function(res, rej){ var fr = new FileReader(); fr.onload = function(){ res(String(fr.result || '')); }; fr.onerror = function(){ rej(new Error('read')); }; fr.readAsDataURL(blob); }); }
  /* الصورة في صفحة بلا omranSaveImage (استوديو الإعلانات): رابط /i/ أسبوعًا كمسار صور التطبيق — JPEG متدرّج حتّى ≤٦٤٠ ك.ب base64
     (حدّ مخزن الروابط؛ app-05-img-save بالخطوات نفسها). رابط /f/ لا يصلح هنا: يُنزَّل ملفًّا ولا يظهر صورةً في واتساب. */
  var IMG_B64_MAX = 640 * 1024;
  function shrinkJpeg(blob, maxDim, q){
    return new Promise(function(res){
      try{
        var u = URL.createObjectURL(blob), im = new Image();
        im.onload = function(){
          try{
            var k = Math.min(1, maxDim / Math.max(im.naturalWidth || 1, im.naturalHeight || 1)), c = document.createElement('canvas');
            c.width = Math.max(1, Math.round((im.naturalWidth || 1) * k)); c.height = Math.max(1, Math.round((im.naturalHeight || 1) * k));
            var cx = c.getContext('2d'); cx.fillStyle = '#000'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height);
            URL.revokeObjectURL(u); res({ data: c.toDataURL('image/jpeg', q), w: c.width, h: c.height });
          }catch(e){ sw(e, 'share-next:shrink'); res(null); }
        };
        im.onerror = function(){ res(null); };
        im.src = u;
      }catch(e){ sw(e, 'share-next:shrink0'); res(null); }
    });
  }
  function uploadImageForShare(blob){
    var steps = [[1400, 0.88], [1200, 0.84], [1024, 0.8], [800, 0.75], [640, 0.7]], i = 0;
    return readData(blob).then(function(d0){
      var st = { data: d0, mime: blob.type || 'image/png' };
      var next = function(){
        if(st.data.length <= IMG_B64_MAX || i >= steps.length) return st;
        var s0 = steps[i++];
        return shrinkJpeg(blob, s0[0], s0[1]).then(function(sm){ if(!sm) return st; st = { data: sm.data, mime: 'image/jpeg', w: sm.w, h: sm.h }; return next(); });
      };
      return next();
    }).then(function(st){
      return fetch('/api/media?action=img', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: st.data.slice(st.data.indexOf(',') + 1), mime: st.mime, w: st.w, h: st.h, token: token() }) })
        .then(function(r){ return r.json().catch(function(){ return null; }).then(function(j){
          if(!r.ok || !j || !j.id) throw new Error((j && j.error) || ('http ' + r.status));
          var ext = st.mime === 'image/png' ? 'png' : (st.mime === 'image/webp' ? 'webp' : (st.mime === 'image/gif' ? 'gif' : 'jpg'));
          return location.origin + '/i/' + j.id + '.' + ext;
        }); });
    });
  }
  function uploadForShare(blob, name){
    var isPdf = (blob.type === 'application/pdf') || /\.pdf$/i.test(name || '');
    var cap = 4 * 1024 * 1024; /* base64 تحت حدّ جسم الطلب في Vercel (٤٫٥ م.ب) كـomranBlobToServerLink — نحو ٣ م.ب من الملفّ */
    if(blob.size * 1.37 > cap) return Promise.reject(bigErr());
    return readData(blob).then(function(d){ return d.split(',')[1] || ''; })
      .then(function(b64){
        if(!b64 || b64.length > cap) throw bigErr();
        return fetch(isPdf ? '/api/media?action=pdf' : '/api/media?action=file', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: b64, name: name || 'omran-file', mime: blob.type || 'application/octet-stream', token: token() }) });
      })
      .then(function(r){ if(r.status === 413) throw bigErr(); return r.json().catch(function(){ return null; }).then(function(d){ if(!r.ok || !d || !d.url) throw new Error((d && d.error) || ('http ' + r.status)); return /^https?:/i.test(d.url) ? d.url : (location.origin + d.url); }); });
  }
  function plainDl(src, name){
    try{
      var a = document.createElement('a'); a.href = (typeof src === 'string') ? src : URL.createObjectURL(src); a.download = name || ''; a.rel = 'noopener';
      a.dataset.nativeDownload = '1'; a.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(a); a.click();
      setTimeout(function(){ try{ a.remove(); }catch(e){ sw(e, 'share-next:dl-rm'); } }, 3000);
    }catch(e){ sw(e, 'share-next:dl'); }
  }
  /* رابط البروكسي /api/video-download?url=… يُفكّ إلى الأصل (كـunwrap في app-05-save-media) — البروكسي يطلب جلسة فلا يُشارَك */
  function unwrapProxy(u){
    try{ var x = new URL(u, location.href); if(x.origin === location.origin && x.pathname === '/api/video-download'){ var raw = x.searchParams.get('url') || ''; if(/^https:\/\//.test(raw)) return raw; } }catch(e){ sw(e, 'share-next:unwrap'); }
    return u;
  }
  function dataBlob(u){
    var i = u.indexOf(','), m = (u.slice(5, i).split(';')[0]) || 'application/octet-stream', bin = atob(u.slice(i + 1)), a = new Uint8Array(bin.length);
    for(var k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k);
    return new Blob([a], { type: m });
  }
  window.omranShareMedia = function(o){
    o = o || {};
    var src = o.src, name = o.name || '', kind = o.kind || kindOf(src, name, o.mime);
    if(!src) return false;
    if(kind === 'image' && typeof window.omranSaveImage === 'function'){ window.omranSaveImage(src, name || ('omran-image-' + Date.now() + '.png'), 'share'); return true; }
    var isBlob = !!(src && typeof src === 'object' && typeof src.size === 'number');
    var s = isBlob ? '' : unwrapProxy(String(src));
    /* رابط https أو رابط داخل التطبيق (/api/video?action=veo-download… الموقَّع، /i/، /f/) = رابط جاهز — لا يُنزَّل الفيديو كلّه ليُرفع ثانية */
    var link = '';
    if(/^https?:/i.test(s)) link = s;
    else if(s && !/^(data:|blob:)/i.test(s)){ try{ link = new URL(s, location.href).href; }catch(e){ link = ''; } }
    var nm = name || ('omran-' + kind);
    var opts = { url: link };
    var mkFile = function(b){ try{ if(b && typeof File === 'function') opts.file = new File([b], nm, { type: b.type || 'application/octet-stream' }); }catch(e){ sw(e, 'share-next:file'); } return opts.file || b; };
    /* الملفّ لـ«المزيد» يُجهَّز قبل الفتح حيث يمكن (الغلاف يقرّر إظهاره لحظة الفتح). blob0 يبقى وإن تعذّر File (متصفّح قديم):
       كان الرفع يرجع إلى blobOf('') فيطلب صفحة فارغة بدل الملفّ */
    var blob0 = null;
    if(isBlob) blob0 = src;
    else if(/^data:/i.test(s)){ try{ blob0 = dataBlob(s); }catch(e){ sw(e, 'share-next:data'); } }
    if(blob0) mkFile(blob0);
    else if(/^blob:/i.test(s)) opts.filePromise = blobOf(s).then(mkFile);
    opts.extras = [{ label: tt('imgDlBtn', 'تحميل', 'Download'), icon: 'download', onClick: function(close){
      close();
      if(typeof o.download === 'function'){ o.download(); return; }
      /* رابط بعيد: الحافظ الموحّد (البروكسي بالجلسة، وورقة الهاتف والأغلفة) — <a download> على أصل آخر يستبدل التطبيق بالملفّ */
      if(link && typeof window.omranSaveMedia === 'function'){ window.omranSaveMedia(String(src), nm); return; }
      plainDl(opts.file || blob0 || s, nm);
    } }];
    if(!link){
      opts.getUrl = function(){
        var p = opts.file ? Promise.resolve(opts.file) : (blob0 ? Promise.resolve(blob0) : (opts.filePromise || blobOf(s).then(mkFile)));
        return p.then(function(b){ return kind === 'image' ? uploadImageForShare(b) : uploadForShare(b, nm); });
      };
    }
    return window.omranShareSheet(opts);
  };
  function hiddenEl(el){
    try{
      if(!el) return true;
      if(el.hidden || el.style.display === 'none' || el.style.visibility === 'hidden') return true;
      if(!el.isConnected) return false; /* أُنشئ ولم يُلحق بالصفحة بعد (فقاعة رسالة تُبنى ثمّ تُلحق) — يُحكم بأسلوبه المضمّن وحده */
      var cs = getComputedStyle(el); return cs.display === 'none' || cs.visibility === 'hidden';
    }catch(e){ return false; }
  }
  window.omranAddShareNextTo = function(dl, o){
    o = o || {};
    if(!dl || dl.__omShareNext) return dl ? dl.__omShareNext : null;
    var b = document.createElement('button'); b.type = 'button';
    b.className = String(o.className != null ? o.className : (dl.className || 'btn')).replace(/\bomShareNext\b/g, '').trim() + ' omShareNext';
    b.style.cssText = (o.style != null) ? String(o.style) : dl.style.cssText; b.style.removeProperty('display');
    if(o.label){ b.textContent = String(o.label); } /* نصّ خاصّ (مثل «↗️ مشهد ٢») — يُبنى مع العنصر نفسه عند كلّ رسم */
    else { b.setAttribute('data-i18n', 'shareNextBtn'); b.textContent = tt('shareNextBtn', '↗️ مشاركة', '↗️ Share'); }
    b.addEventListener('click', function(ev){
      try{
        if(ev){ ev.preventDefault(); ev.stopPropagation(); }
        var src = (typeof o.getSrc === 'function' ? o.getSrc() : '') || dl.getAttribute('href') || dl.getAttribute('src') || '';
        if(!src || src === '#') return;
        var nm = (typeof o.name === 'function' ? o.name() : o.name) || dl.getAttribute('download') || '';
        window.omranShareMedia({ src: src, name: nm, kind: o.kind });
      }catch(err){ sw(err, 'share-next:click'); }
    });
    /* الزرّ يلازم زرّ التحميل: إن نُقل التحميل (صانع الفيديو ينقله إلى عمود النتيجة عند فتحه) لحقه الزرّ */
    var place = function(){ try{ var an = o.after || dl; if(an.parentNode && an.nextSibling !== b) an.parentNode.insertBefore(b, an.nextSibling); }catch(err){ sw(err, 'share-next:place'); } };
    place();
    var lastCss = null;
    var sync = function(){
      try{
        place();
        /* v-share-visible: أسلوب زرّ التحميل كما هو الآن لا لحظة الربط — الاستوديو والأزياء يضيفان max-width:760px;margin-inline:auto
           بعد الربط (الحزمة ٤٫٧ م.ب تنفَّذ بعد هذا الملفّ)، فكان زرّ المشاركة بعرض النافذة (١١٠٠) تحت تحميلٍ بعرض ٧٦٠. عند تغيّره فقط:
           إسناد cssText ولو بالنصّ نفسه طفرةُ style توقظ مراقب app-41 — ومع autoRun كلّ ٦٠ م.ث أثناء بثّ الردّ تشبّع الخيط على الهاتف */
        if(o.style == null && dl.style.cssText !== lastCss){ lastCss = dl.style.cssText; b.style.cssText = lastCss; }
        if(hiddenEl(dl)){ b.style.display = 'none'; return; }
        var cs = dl.isConnected ? getComputedStyle(dl) : null;
        var d = o.display || (cs ? cs.display : (dl.style.display || '')); /* نفس عرض زرّ التحميل: كتلة بعرضه أو سطريّ بجانبه */
        b.style.display = d;
        /* بعرض الحاوية فقط إن كان زرّ التحميل نفسه بعرضها: داخل حاوية مرنة يُحسب كلّ ابن «block» وإن كان شريحة صغيرة (فيديو المحادثة،
           مشاهد الصانع) فكان الزرّ يأخذ سطرًا كاملًا وحده */
        var p = dl.parentNode, pcs = (cs && p && p.nodeType !== 9) ? getComputedStyle(p) : null;
        var full = /^(block|flex|grid)$/.test(d) && !(pcs && /flex|grid/.test(pcs.display));
        if(!full && pcs && p.clientWidth){ var cw = p.clientWidth - (parseFloat(pcs.paddingLeft) || 0) - (parseFloat(pcs.paddingRight) || 0); full = cw > 0 && dl.offsetWidth >= cw - 2; }
        if(full){ b.style.width = '100%'; b.style.boxSizing = 'border-box'; } else b.style.width = '';
        if(o.mirrorColor && cs) b.style.color = cs.color; /* لون رابط التحميل نفسه (الذهبيّ في فقاعة المحادثة) */
      }catch(err){ sw(err, 'share-next:sync'); }
    };
    try{ new MutationObserver(sync).observe(dl, { attributes: true, attributeFilter: ['style', 'hidden', 'class', 'href', 'src', 'data-genw-hide'] }); }catch(err){ sw(err, 'share-next:observe'); }
    if(dl.parentNode && dl.parentNode !== document.body){ try{ new MutationObserver(sync).observe(dl.parentNode, { attributes: true, attributeFilter: ['style', 'hidden', 'class', 'data-genw-hide'] }); }catch(err){ sw(err, 'share-next:observe-parent'); } }
    sync();
    dl.__omShareNext = b;
    dl.__omShareResync = sync;
    return b;
  };
  /* عناصر التحميل المعروفة في القوالب (جرد الأدوات) — تُربط تلقائيًّا حين تظهر. after: عنصر يُدرج الزرّ بعده بدل زرّ التحميل نفسه. */
  var SHARE_NEXT = [
    { sel: '#studioAiDownloadLink', className: 'btn' },          // الاستوديو
    { sel: '#fashionAiDownloadLink', className: 'btn' },         // الأزياء
    { sel: '#designAiDownloadLink', className: 'btn' },          // الديكور
    { sel: '#constructionDownloadLink', className: 'btn' },      // المقاولات: المخطّط
    { sel: '#constructionPhotoDownloadLink', className: 'btn' }, // المقاولات: الصورة الواقعيّة
    { sel: '#constructionInteriorDownloadLink', className: 'btn' },
    { sel: '#constructionAngleDownloadLink', className: 'btn' },
    { sel: '#constructionRoomDownloadLink', className: 'btn' },
    { sel: '#videoMakerDownloadLink', className: 'btn', kind: 'video' }, // صانع الفيديو
    { sel: '#vdDl', className: 'vmk-dir-dl', kind: 'video', style: 'cursor:pointer;font-family:inherit;' },  // مخرج التطبيق (video.js) — v-share-visible: لا خلفيّة مضمّنة؛ قاعدتا button.vmk-dir-dl في modules.css (شفّافة داكنًا، بيضاء فاتحًا) كبقيّة الصفّ
    { sel: '#vmkClDl', className: 'vmk-cl-dl', kind: 'video', style: '' } // تنظيف الفيديو (video.js) — أسلوبه في modules.css (v-share-visible): المضمَّن كان يمحو الذهبيّ ويُبقي النصّ الداكن على الأسود
  ];
  window.omranShareNextList = SHARE_NEXT;
  var autoTimer = 0;
  function autoRun(){
    autoTimer = 0;
    SHARE_NEXT.forEach(function(r){
      try{
        var els = document.querySelectorAll(r.sel);
        for(var i = 0; i < els.length; i++){
          var el = els[i];
          if(el.__omShareNext){ if(typeof el.__omShareResync === 'function') el.__omShareResync(); continue; } /* نُقل أو تبدّلت حاويته — يلحقه زرّه */
          var after = r.after ? document.querySelector(r.after) : null;
          window.omranAddShareNextTo(el, { kind: r.kind, className: r.className, style: r.style, after: after && after.parentNode === el.parentNode ? after : null, getSrc: r.getSrc, name: r.name });
        }
      }catch(err){ sw(err, 'share-next:auto'); }
    });
  }
  window.omranShareNextAuto = function(){ if(!autoTimer) autoTimer = setTimeout(autoRun, 60); };
  try{
    window.omranShareNextAuto();
    new MutationObserver(function(){ window.omranShareNextAuto(); }).observe(document.documentElement, { childList: true, subtree: true });
  }catch(err){ sw(err, 'share-next:boot'); }
})();
