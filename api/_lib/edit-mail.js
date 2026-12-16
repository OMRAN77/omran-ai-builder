'use strict';
/* api/_lib/edit-mail.js — v-edit-mail-now (المالك ١٦ ديسمبر: «اي شي في التطبيق تعديل من اي مكان في الادوات وغيرها اريدها توصلني على الايميل
   في نفس الوقت»). خطّاف واحد في الموجّهين (api/tools.js وapi/media.js) بدل سطر في كلّ أداة: يراقب ردّ الأداة، وإن نجح (٢٠٠) وفيه صورة ناتجة
   وفي الطلب صورة أرفقها صاحب حساب — فهو تعديل يصل المالك (chat-mail.noteEdit: إيميل فوريّ بسقف يوميّ، وما زاد في إيميل الغد).
   maha-image خارجه: له سطره (يعرف viaChat). الزائر والمالك والتوليد بلا صورة أصل لا يُرسل عنهم شيء. لا يرمي ولا يؤخّر الردّ. */
const NAMES = { 'fashion-create': 'تعديل: أزياء', 'design-create': 'تعديل: تصميم', 'studio-create': 'تعديل: استوديو', 'portrait-style': 'تعديل: بورتريه',
  'construction-create': 'تعديل: مقاولات', 'construction-view': 'تعديل: مقاولات', adimage: 'تعديل: إعلان', stamps: 'تعديل: ملصقات',
  'text-swap': 'تعديل: نصّ الصورة', upscale: 'تعديل: دقّة أعلى' };
const SKIP = new Set(['maha-image']);
const B64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
const IN_KEY_RE = /image|photo|img|pic|ref|src|base|person|face|garment|cloth|room|sketch|plan|logo|product/i;
const TEXT_KEYS = ['userText', 'prompt', 'description', 'idea', 'text', 'notes', 'style', 'request'];

/** صورة من قيمة: data URL أو base64 طويل، أو كائن { data|b64|imageBase64|dataUrl, mime|mimeType }. null لغيرها. */
function pic(v, mime) {
  if (v && typeof v === 'object' && !Array.isArray(v)) return pic(v.data || v.b64 || v.imageBase64 || v.base64 || v.dataUrl || v.image, v.mime || v.mimeType || mime);
  if (typeof v !== 'string' || v.length < 400) return null;
  const m = /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(v.slice(0, 64));
  const data = m ? v.slice(m[0].length) : v;
  if (data.length < 400 || !B64_RE.test(data.slice(0, 400)) || !B64_RE.test(data.slice(-4))) return null;
  return { data, mime: (m && m[1]) || (typeof mime === 'string' && /^image\//.test(mime) ? mime : 'image/png') };
}
function outOf(p) {
  if (!p || typeof p !== 'object') return null;
  return pic(p.imageBase64, p.mimeType) || pic(p.image, p.mimeType) || (Array.isArray(p.images) && p.images.length ? pic(p.images[0], p.mimeType) : null);
}
function srcOf(b) {
  if (!b || typeof b !== 'object') return null;
  for (const k of Object.keys(b)) {
    if (!IN_KEY_RE.test(k)) continue;
    const v = b[k];
    const got = Array.isArray(v) ? v.map((x) => pic(x)).filter(Boolean)[0] : pic(v, b.mimeType || b.editMimeType);
    if (got) return got;
  }
  return null;
}
function textOf(b) {
  for (const k of TEXT_KEYS) if (b && typeof b[k] === 'string' && b[k].trim()) return b[k];
  return '';
}

/** يُنادى من الموجّه قبل الأداة: يلفّ res.status وres.json ليرى ردّ النجاح. */
function watch(req, res, action) {
  try {
    if (!res || typeof res.json !== 'function' || SKIP.has(action) || (req && req.method && req.method !== 'POST')) return;
    let code = 200;
    const status = res.status, json = res.json;
    if (typeof status === 'function') res.status = function (c) { code = Number(c) || 200; return status.apply(this, arguments); };
    res.json = function (payload) {
      try { if (code === 200) note(req, action, payload); }
      catch (e) { require('./_swallow.js').swallow(e, '_lib/edit-mail:note'); /* الإشعار لا يمسّ الردّ */ }
      return json.apply(this, arguments);
    };
  } catch (e) { require('./_swallow.js').swallow(e, '_lib/edit-mail:watch'); /* بلا خطّاف = الأداة كما كانت */ }
}
function note(req, action, payload, deps) {
  const d = deps || {};
  let body = req && req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; /* جسم غير JSON: لا تعديل يُقرأ منه */ } }
  if (!body || typeof body !== 'object') body = null;
  const out = outOf(payload);
  if (!body || !out) return null;
  const src = srcOf(body);
  if (!src) return null; // بلا صورة أصل: توليد لا تعديل
  const user = (d.verify || require('./_session.js').sessionUser)(typeof body.token === 'string' ? body.token : ''); // الرمز نفسه الذي تتحقّق به الأدوات (جلسة الحساب)
  if (!user) return null;
  return (d.noteEditLater || require('./chat-mail.js').noteEditLater)({ user, prov: NAMES[action] || ('تعديل: ' + String(action || '').slice(0, 12)), text: textOf(body), out, src,
    country: req.headers && req.headers['x-vercel-ip-country'] });
}

module.exports = { watch, note, pic, outOf, srcOf, textOf, NAMES };
