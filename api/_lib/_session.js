'use strict';
/* api/_lib/_session.js — v-video-open-lock: رمز جلسة حقيقيّ فقط.

   نسخ verifyToken المتفرّقة تقارن `data.exp < Date.now()`، وحمولة موقّعة بلا exp تمرّ منها (undefined < رقم = false)
   فتُقبل للأبد. تذكرة مهمّة البناء (construction-create.signJob: {u,p,h,r,n,e}) موقّعة بالسرّ نفسه وبلا exp، فتمرّ
   «رمز جلسة» لا ينتهي. هنا شكل الجلسة كما يصنعها auth.makeToken حرفيًّا: { u: نصّ، exp: رقم في المستقبل }.
   السرّ يُقرأ عند النداء لا في نطاق الوحدة (نقاط api/*.js تُحمَّل في بيئة عارية). */
const crypto = require('crypto');

/** اسم المستخدم من رمز جلسة صالح، وإلّا null — لا يرمي. */
function sessionUser(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    const expected = crypto.createHmac('sha256', require('./_secrets.js').AUTH_SECRET).update(parts[0]).digest('base64url');
    const a = Buffer.from(parts[1]);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    if (!data || typeof data.u !== 'string' || !data.u.trim()) return null;
    if (typeof data.exp !== 'number' || !(data.exp > Date.now())) return null;
    return data.u;
  } catch (e) {
    return null; // رمز مشوّه = لا جلسة
  }
}

/* v-cookie-session (تقييم ١ ديسمبر ٢٠٢٦: «رمز الدخول محفوظ في مكان يقدر أيّ كود خبيث يوصل له»): الرمز الحقيقيّ صار في كوكي
   HttpOnly لا تقرؤه أيّ شيفرة في الصفحة، والواجهة تحفظ وتُرسل مكانه العلامة COOKIE_SENTINEL. adoptCookieSession (في
   withErrorCapture قبل أيّ معالج) تبدّل العلامة أينما جاءت — حقل في الجسم أو ?query أو Authorization: Bearer — بالرمز من
   الكوكي، فكلّ المعالجات تبقى كما هي وترى رمزًا حقيقيًّا. SameSite=Strict: لا يُرسل الكوكي في أيّ طلب يبدأ من موقع آخر (CSRF).
   البادئة __Host- تفرض Secure وPath=/ وبلا Domain، فلا يكتبه نطاق فرعيّ. رمز حقيقيّ يُرسل صراحة يعمل كما كان (الجسر والسكربتات). */
const SESSION_COOKIE = '__Host-om_s';
const COOKIE_SENTINEL = 'om-cookie';
const SESSION_MAX_AGE_S = 60 * 60 * 24 * 30; // عمر الرمز نفسه (auth.makeToken)

/** الرمز من كوكي الجلسة HttpOnly، وإلّا ''. */
function cookieToken(req) {
  const raw = String((req && req.headers && (req.headers.cookie || req.headers.Cookie)) || '');
  const m = raw.match(/(?:^|;\s*)__Host-om_s=([^;]*)/);
  if (!m) return '';
  try { return decodeURIComponent(m[1]).trim(); } catch (e) { return ''; } // كوكي مشوّه = لا جلسة
}

/* v-song-raw-login (المالك ٢٧ ديسمبر «وحدة بس تفتح»): جسم ثنائيّ مؤطَّر = سطر JSON فيه token ثمّ بايتات الملفّ (رفع الأغنية ونشرها). كان يصل Buffer
   فلا تُرى العلامة داخله، وكلّ رفع من صفحة مسجَّلة يُرفض 401. */
const FRAME_HEAD = 1024 * 1024; // صورة الإهداء (حتّى ٤٢٠ ك.ب) في السطر نفسه
/** سطر JSON الأوّل من جسم مؤطَّر: { o, end }، أو null لملفّ خام. song.js يقرأ به أيضًا: قارئان مختلفان = رمز ملغى يمرّ من الحاجز */
function frameHead(buf) {
  const nl = buf.indexOf(10), end = nl < 0 ? buf.length : nl;
  if (!end || end > FRAME_HEAD) return null;
  try { const o = JSON.parse(buf.subarray(0, end).toString('utf8')); return o && typeof o === 'object' && !Array.isArray(o) ? { o, end } : null; } catch (e) { return null; } // ليس مؤطَّرًا
}

/** يبدّل العلامة بالرمز من الكوكي في الجسم و?query وAuthorization. بلا كوكي تصير ''، فيُعامل الطلب بلا جلسة. لا يرمي. */
function adoptCookieSession(req) {
  if (!req) return;
  let tok = null;
  const real = () => (tok === null ? (tok = cookieToken(req)) : tok);
  const swap = (o) => {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    let hit = false;
    for (const k of Object.keys(o)) if (o[k] === COOKIE_SENTINEL) { o[k] = real(); hit = true; }
    return hit;
  };
  try {
    const h = req.headers || {};
    for (const name of ['authorization', 'Authorization']) {
      if (typeof h[name] === 'string' && /^Bearer\s+om-cookie$/i.test(h[name].trim())) h[name] = real() ? 'Bearer ' + real() : '';
    }
    swap(req.query);
    const b = req.body;
    if (typeof b === 'string') {
      if (b.indexOf(COOKIE_SENTINEL) !== -1) {
        try { const o = JSON.parse(b); if (swap(o)) req.body = JSON.stringify(o); } catch (e) { return; /* جسم ليس JSON — يبقى كما هو */ }
      }
    } else if (Buffer.isBuffer(b)) {
      const f = frameHead(b);
      if (f && swap(f.o)) req.body = Buffer.concat([Buffer.from(JSON.stringify(f.o)), b.subarray(f.end)]);
    } else swap(b);
  } catch (e) { require('./_swallow.js').swallow(e, '_session:adoptCookieSession'); }
}

function appendSetCookie(res, cookie) {
  if (!res || typeof res.setHeader !== 'function') return;
  const prev = typeof res.getHeader === 'function' ? res.getHeader('Set-Cookie') : null;
  const list = Array.isArray(prev) ? prev.slice() : (prev ? [String(prev)] : []);
  list.push(cookie);
  res.setHeader('Set-Cookie', list);
}

/** remember=false ← كوكي جلسة يموت بإغلاق المتصفّح («تذكّرني» غير مؤشَّرة)؛ وإلّا بعمر الرمز. */
function sessionCookie(token, remember) {
  return SESSION_COOKIE + '=' + encodeURIComponent(String(token)) + '; Path=/; HttpOnly; Secure; SameSite=Strict'
    + (remember === false ? '' : '; Max-Age=' + SESSION_MAX_AGE_S);
}

function clearSessionCookie(res) {
  appendSetCookie(res, SESSION_COOKIE + '=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
}

/** لردود الدخول والتحقّق: الطالب الذي يطلب كوكي (body.cs) يأخذ الرمز في كوكي HttpOnly والعلامة في الجسم؛ غيره يأخذ الرمز كما كان. */
function issueSession(res, body, token) {
  const b = body || {};
  if (!token || !(b.cs === 1 || b.cs === true || b.cs === '1')) return token;
  appendSetCookie(res, sessionCookie(token, b.remember === false || b.remember === 0 || b.remember === '0' ? false : true));
  return COOKIE_SENTINEL;
}

/** الرمز من الجسم أو ?token= أو ترويسة Authorization: Bearer — بهذا الترتيب. العلامة ← الكوكي (لمن ينادي بلا withErrorCapture). */
function tokenOf(req) {
  const t = tokenOfRaw(req);
  return t === COOKIE_SENTINEL ? cookieToken(req) : t;
}
function tokenOfRaw(req) {
  const raw = req && req.body, b = Buffer.isBuffer(raw) ? (frameHead(raw) || { o: {} }).o : raw && typeof raw === 'object' ? raw : {};
  const q = (req && req.query) || {};
  if (b.token) return String(b.token);
  if (q.token) return String(q.token);
  const h = String((req && req.headers && (req.headers.authorization || req.headers.Authorization)) || '');
  const m = h.match(/^Bearer\s+(\S+)$/i);
  return m ? m[1] : '';
}

/* v-session-revoke (فحص Desloppify ٩ نوفمبر ٢٠٢٦): تغيير كلمة المرور أو استعادتها يزيد sv في سجلّ الحساب، لكنّ الرفض كان في
   auth.js وحده؛ المحادثة والذاكرة والنقاط والبريد والنشر تقبل الرمز القديم حتّى انتهائه (٣٠ يومًا). سجلّ الحساب لا يُقرأ في
   كلّ طلب، فإصدارات من غيّر كلمته تُنسخ إلى جدول صغير واحد (Redis hash) يُقرأ مرّة في الدقيقة لكلّ نسخة خادم —
   لا قراءة لكلّ طلب (حدّ الطلبات اليوميّ). تعذّر القراءة = يُقبل الرمز كما كان قبل هذا القرار (لا يُطرد أحد بعطل عابر). */
const SV_KEY = 'db/session-versions';
const SV_TTL_MS = 60 * 1000;
let __sv = { at: 0, map: {} };

/** رقم إصدار الرمز (v)، وصفر لرمز بلا إصدار. */
function tokenVersion(token) {
  try {
    const d = JSON.parse(Buffer.from(String(token || '').split('.')[0], 'base64url').toString());
    const v = Number(d && d.v);
    return Number.isInteger(v) && v > 0 ? v : 0;
  } catch (e) { return 0; } // رمز مشوّه = إصدار صفر؛ sessionUser يرفضه قبل ذلك
}

async function sessionVersions() {
  if (Date.now() - __sv.at < SV_TTL_MS) return __sv.map;
  try {
    const [flat] = await require('./kv.js').kvPipeline([['HGETALL', SV_KEY]]);
    const map = {};
    if (Array.isArray(flat)) for (let i = 0; i + 1 < flat.length; i += 2) map[String(flat[i])] = Number(flat[i + 1]) || 0;
    else if (flat && typeof flat === 'object') for (const k of Object.keys(flat)) map[k] = Number(flat[k]) || 0;
    __sv = { at: Date.now(), map };
  } catch (e) {
    __sv = { at: Date.now(), map: __sv.map }; // العطل لا يُعاد كلّ طلب؛ آخر جدول معروف يبقى
    require('./_swallow.js').swallow(e, '_session:sessionVersions');
  }
  return __sv.map;
}

/** true إذا كان الرمز صالح التوقيع لكنّه أقدم من آخر تغيير لكلمة مرور صاحبه. */
async function sessionRevoked(token) {
  const u = sessionUser(token);
  if (!u) return false;
  const need = (await sessionVersions())[u.trim().toLowerCase()] || 0;
  return need > 0 && tokenVersion(token) < need;
}

/** يُنادى حين يزيد sv (تغيير كلمة المرور، الاستعادة) وعند verify لمن له sv — يكتب فقط إذا كان الجدول أقدم. لا يرمي. */
async function recordSessionVersion(username, sv) {
  const u = String(username || '').trim().toLowerCase();
  const v = Number(sv);
  if (!u || !Number.isInteger(v) || v <= 0) return;
  try {
    if (((await sessionVersions())[u] || 0) >= v) return;
    await require('./kv.js').kvPipeline([['HSET', SV_KEY, u, String(v)]]);
    __sv.map = Object.assign({}, __sv.map, { [u]: v });
  } catch (e) { require('./_swallow.js').swallow(e, '_session:recordSessionVersion'); }
}

function __resetSessionVersionsForTest() { __sv = { at: 0, map: {} }; }

module.exports = { SESSION_COOKIE, COOKIE_SENTINEL, cookieToken, frameHead, adoptCookieSession, issueSession, clearSessionCookie, sessionCookie, sessionUser, tokenOf, tokenVersion, sessionRevoked, recordSessionVersion, __resetSessionVersionsForTest };
