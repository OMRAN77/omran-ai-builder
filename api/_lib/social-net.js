'use strict';
/* v-social-net (المالك ٢٧ نوفمبر: «سوهم كلهم الحين… linkedin زيد… الي اريدهم بالمجان»): نشر مباشر مجّانيّ إلى LinkedIn ويوتيوب
   وتيك توك بتطبيقات مطوّر يملكها المالك — بلا وسيط. يعمل تحت social-direct.js (اللوحة نفسها وردودها)، وكلّ منصّة ساكتة ما لم
   تُضبط مفاتيحها: LINKEDIN_CLIENT_ID/SECRET · YOUTUBE_CLIENT_ID/SECRET · TIKTOK_CLIENT_KEY/SECRET · X_CLIENT_ID/SECRET (v-social-x).
     net-connect ← رابط الربط بحالة عشوائيّة في KV (عشر دقائق: المالك والمنصّة).
     net-cb      ← GET (عبر ‎/api/social-cb): رمز ← توكن (+ معرّف العضو في LinkedIn) مشفَّر في KV؛ آخر نتيجة تبقى أسبوعًا.
     النشر       ← publish يسجّل المنصّة «في الطابور» فقط؛ الرفع الثقيل يبدأ فورًا في خلفيّة نداء النشر (waitUntil)، والمتابعة status تكمل
                   ما بقي — المنصّات بالتوازي وبقفل خمس دقائق لكلّ منصّة، فلا يُرفع الفيديو مرّتين (v-socnet-fast). الملفّ من الرابط العامّ المؤقّت نفسه (حتّى ٢٥٦ م.ب).
   حدود معلنة للمالك: يوتيوب من مشروع غير مدقّق يقفل الفيديو «خاصًّا» (يظهر «private» تحت المنصّة) حتّى تدقيق Google؛ وتيك توك ينشر مباشرة
   (v-tiktok-direct) — بلا تدقيق «أنا فقط» («private»)، وإن رُفض النشر المباشر نزل في صندوقه («inbox»)؛ وLinkedIn بلا تجديد آليّ — ربط كلّ ٦٠ يومًا.
   لا توكن ولا رابط مزوّد في ردّ أو سجلّ؛ الأخطاء رموز. المفاتيح تُقرأ داخل الدوالّ. */
const crypto = require('node:crypto');
const { kvGetRaw, kvSetRaw, kvSetIfAbsent, kvDel } = require('./kv.js');

const PROV = {
  linkedin: {
    id: 'LINKEDIN_CLIENT_ID', secret: 'LINKEDIN_CLIENT_SECRET', idParam: 'client_id',
    auth: 'https://www.linkedin.com/oauth/v2/authorization', token: 'https://www.linkedin.com/oauth/v2/accessToken',
    scope: 'openid profile w_member_social', host: 'www.linkedin.com',
  },
  youtube: {
    id: 'YOUTUBE_CLIENT_ID', secret: 'YOUTUBE_CLIENT_SECRET', idParam: 'client_id',
    alt: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'], // v-socpub-paused: بلا مفتاحَي يوتيوب يُستعمل عميل «الدخول بحساب Google» القائم — لا عميل جديد ولا سرّ يُنسخ

    auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token',
    // youtube.readonly لسؤال واحد عند الربط: أيّ قناة رُبطت (channels.list لا يقبل youtube.upload) — يظهر اسمها قبل أيّ نشر (v-socpub-switch)
    scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly', host: 'accounts.google.com',
    /* v-socpub-switch (المالك ٣ ديسمبر: «اليوتيوب… حسابي الشخصي مش حساب OM»): consent وحده يعيد الموافقة للحساب الذي اختاره Google ويتخطّى
       منتقي الحساب ومعه منتقي القناة (قنوات الحساب التجاريّ) فينزل الرفع في القناة الشخصيّة — select_account يعرضهما في كلّ ربط */
    extra: { access_type: 'offline', prompt: 'select_account consent', include_granted_scopes: 'true' },
  },
  tiktok: {
    id: 'TIKTOK_CLIENT_KEY', secret: 'TIKTOK_CLIENT_SECRET', idParam: 'client_key',
    auth: 'https://www.tiktok.com/v2/auth/authorize/', token: 'https://open.tiktokapis.com/v2/oauth/token/',
    scope: 'user.info.basic,video.upload', host: 'www.tiktok.com', // + video.publish حين TIKTOK_DIRECT_POST=1 (v-tiktok-scope)
  },
  // v-social-x (المالك ٢٨ نوفمبر: «توصلي منصة X» ← «ابدا» بعد قبول الدفع بالاستخدام ~١٫٥ سنت للمنشور): OAuth 2.0 بـPKCE، والعميل السرّيّ
  // يعرّف نفسه بترويسة Basic. النقاط والحقول من حزمة twitter-api-v2 ‏1.31.0 (وثائق X محجوبة عن جلسة العمل).
  x: {
    id: 'X_CLIENT_ID', secret: 'X_CLIENT_SECRET', idParam: 'client_id', pkce: true, basic: true,
    auth: 'https://x.com/i/oauth2/authorize', token: 'https://api.x.com/2/oauth2/token',
    scope: 'tweet.read tweet.write users.read media.write offline.access', host: 'x.com',
  },
  /* v-socpub-three (المالك ٥ ديسمبر: «ضيف الثلاثة» — Threads وتيليجرام وواتساب): Threads بتطبيق Meta للمالك (حالة استخدام Threads — معرّفها
     وسرّها غير معرّف Meta العامّ): الرمز ← توكن قصير ← توكن ٦٠ يومًا (th_exchange_token) يُجدَّد قبل انتهائه (th_refresh_token)؛ والفيديو حاوية من
     الرابط العامّ نفسه ثمّ نشرها حين FINISHED. */
  threads: {
    id: 'THREADS_APP_ID', secret: 'THREADS_APP_SECRET', idParam: 'client_id',
    auth: 'https://threads.net/oauth/authorize', token: 'https://graph.threads.net/oauth/access_token',
    scope: 'threads_basic,threads_content_publish', host: 'threads.net',
  },
  /* تيليجرام وواتساب «إلى جوّالي»: لا منشور علنيّ — الفيديو نفسه يصل محادثة المالك من بوت التطبيق (TELEGRAM_BOT_TOKEN) أو من رقم واتساب
     التطبيق (Cloud API). الربط بلا OAuth: رابط t.me/wa.me برمز عشر دقائق يرسله المالك من جوّاله، والويب هوك (api/telegram.js،
     api/webhook.js?src=wa) يحفظ محادثته (selfBind). واتساب يرسل مجّانًا داخل نافذة ٢٤ ساعة من آخر رسالة للمالك فقط — لا قالب مدفوع (باب مقفل). */
  telegram: { self: true, host: 't.me' },
  whatsapp: { self: true, host: 'wa.me' },
};
const PLATS = Object.keys(PROV);
const YT_UPLOAD = 'https://www.googleapis.com/auth/youtube.upload';
const MAX = 256 * 1024 * 1024;
const UP_LOCK = 300;
const MB = 1024 * 1024;
const X_CHUNK = 4 * MB; // v-social-x: قطع رفع X (حدّ المنصّة أكبر؛ الحزمة تستعمل ١ م.ب)
const TT_ONE = 64 * MB; // v-tiktok-init: حتّى ٦٤ م.ب يُرفع الفيديو قطعة واحدة (chunk_size = حجمه) — أبسط شكل موثّق؛ فوقها قطع ١٠ م.ب
/* v-tiktok-scope: تيك توك يرفض صفحة الربط كلّها («scope») إن طُلبت video.publish قبل أن يمنحها للتطبيق — فلا تُطلب ولا يُشترط الربط بها
   إلّا بعد موافقته، بمتغيّر يضعه المالك في Vercel. النشر المباشر يعمل متى حمل التوكن الصلاحيّة. */
const ttDirect = () => /^(1|true|on|yes)$/i.test(env('TIKTOK_DIRECT_POST'));
const scopeOf = (p) => PROV[p].scope + (p === 'tiktok' && ttDirect() ? ',video.publish' : '');
const hasPub = (c) => String((c && c.scope) || '').split(/[\s,]+/).includes('video.publish');
const ttHead = (c) => ({ Authorization: 'Bearer ' + c.access, 'Content-Type': 'application/json; charset=UTF-8' });
// عنوان تيك توك حتّى ٢٢٠٠ وحدة UTF-16 (حدّ المنصّة)
const ttTitle = (s) => { let t = String(s || '').trim(); while (t.length > 2200) t = Array.from(t).slice(0, -1).join(''); return t; };
const stateKey = (s) => 'socnet:state:' + s;
const credKey = (p) => 'socnet:cred:' + p;
const badKey = (p) => 'socnet:bad:' + p;
const lastKey = (p) => 'socnet:last:' + p;
const upKey = (r, p) => 'socnet:up:' + r + ':' + p;
/* v-socpub-who (المالك ٣ ديسمبر: «شوف اي حساب مربوط في هذيل كلهم»): اسم الحساب المربوط جنب كلّ منصّة في اللوحة — من ردود المنصّة بلا صلاحيّة
   إضافيّة ولا كلفة: LinkedIn من userinfo (الربط يسأله أصلًا)، وتيك توك من user/info (user.info.basic) أو يوزره من النشر المباشر، ويوتيوب اسم القناة
   من ردّ الرفع (youtube.upload لا يقرأ القناة)، وX بلا (سؤال هويّته مدفوع بالاستخدام). يُحفظ حتّى إعادة الربط؛ الفشل يُذكر يومًا فلا يُسأل كلّ فتح. */
const whoKey = (p) => 'socnet:who:' + p;
const WHO_MISS = '-';
// بلا محارف تحكّم (C0 وC1) ولا علامات اتجاه أو فواصل أسطر خفيّة، ويُقصّ بالحرف لا بنصف رمز تعبيريّ (ZWJ/ZWNJ تبقى: الرموز المركّبة والكتابة تحتاجها)
const whoText = (s) => Array.from(String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, '').trim()).slice(0, 40).join('').trim();
/** يحفظ الاسم ما دام الربط نفسه (cred.at) — رفع أو سؤال بدأ قبل إعادة ربط لا يكتب اسم الحساب القديم فوق الجديد. لا يرمي. */
async function saveWho(p, c, name, ttlSec) {
  const now = await getCred(p).catch(() => null);
  if (!now || !c || String(now.at || '') !== String(c.at || '')) return;
  await kvSetRaw(whoKey(p), name, ttlSec).catch((e) => logErr('who ' + p, e));
}

const env = (k) => String(process.env[k] || '').trim();
/** مفتاحا المنصّة: زوجها الخاصّ إن اكتمل، وإلّا البديل المكتمل (`alt`) — لا خلط بين زوجين */
const keys = (p) => {
  const P = PROV[p];
  if (!P) return null;
  for (const [i, k] of [[P.id, P.secret]].concat(P.alt ? [P.alt] : [])) if (env(i) && env(k)) return { id: env(i), secret: env(k) };
  return null;
};
const waOn = () => !!(env('WHATSAPP_TOKEN') && env('WHATSAPP_PHONE_ID') && env('WHATSAPP_NUMBER') && env('WHATSAPP_APP_SECRET')); // الإرسال والويب هوك الموقَّع معًا
const configured = (p) => (p === 'telegram' ? !!env('TELEGRAM_BOT_TOKEN') : p === 'whatsapp' ? waOn() : !!keys(p));
const WA_IN = 'socnet:wa:in'; // آخر رسالة من رقم المالك المربوط (٢٤ ساعة) — نافذة الإرسال المجّانيّ
const selfKey = (c) => 'socnet:self:' + c;
const SELF_RE = /\bSP([A-HJ-NP-Z2-9]{10})\b/;
const any = () => PLATS.some(configured);
const site = () => require('./_site.js').siteUrl();
const redirectUri = () => site() + '/api/social-cb'; // مسار بلا استعلام (vercel.json يعيد كتابته إلى media?action=social-publish&op=net-cb)
const liVer = () => env('LINKEDIN_VERSION') || '202606';
const logErr = (w, e) => console.error('[social-net] ' + w + ': ' + String((e && e.message) || e).replace(/https?:\/\/\S+/g, '<url>').slice(0, 200));
const readJSON = (s) => { try { const o = JSON.parse(s); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } };
const fail = (res, status, error, extra) => res.status(status).json(Object.assign({ ok: false, error }, extra || {}));
/** نصّ خطأ المنصّة للسجلّ وحده (logErr يقصّه ويستبدل الروابط) */
const msgPick = (r) => { const j = (r && r.j) || {}; return (j.error && typeof j.error === 'object' ? j.error.message : '') || j.message || j.error_description || j.detail || (Array.isArray(j.errors) && j.errors[0] && j.errors[0].message) || ''; };
const msgOf = (r) => String(msgPick(r)).replace(/[\r\n]+/g, ' ').slice(0, 140);
/** v-socnet-hint: نصّ خطأ المنصّة مختصرًا للّوحة (المالك وحده — البوت يأخذ الرمز فقط، codeOnly) جنب الرمز لا بدله: الرمز وحده («e400-101») لا يقول
   أيّ إعداد مرفوض. أحرف صغيرة وأرقام فقط، بلا رابط ولا علامات، وبلا ما قد يكون سرًّا تردّده المنصّة: كلّ سلسلة بصيغة رمز/توكن (ومنها المرمَّزة بـ%)
   طولها ٢٤ فأكثر، أو ١٢ فأكثر تخلط حروفًا وأرقامًا (المعرّف الرقميّ الخالص يبقى: «invalid client_id: 4532…» مفيد وعلنيّ). ١٠٠ حرف، والقصّ بعد
   التنظيف لا قبله (قصّ msgOf عند ١٤٠ كان يأكل النصّ إن سبقه رابط أو رمز). نصّ غير نصّيّ (كائن، رقم) ← بلا نصّ. */
const HINT_MAX = 100;
const secretish = (m) => m.length >= 24 || (m.length >= 12 && /[a-z]/.test(m) && /\d/.test(m));
function hintOf(r) {
  const v = msgPick(r);
  if (typeof v !== 'string') return '';
  return v.slice(0, 600).toLowerCase().replace(/https?:\/\/\S+/g, ' ').replace(/[a-z0-9_.~+\/=%-]+/g, (m) => (secretish(m) ? ' ' : m))
    .replace(/[^a-z0-9]+/g, ' ').trim().slice(0, HINT_MAX).trim();
}
/** الرمز وحده من سبب قد يحمل نصّ المنصّة بعده (للسجلّ وللبوت) */
const codeOnly = (w) => String(w == null ? '' : w).split(' ')[0];
/** رمز خطأ قصير بلا نصّ مزوّد: e<الحالة>[-<رمز آمن>] */
function codeOf(r) {
  const j = (r && r.j) || {};
  const e = j.error && typeof j.error === 'object' ? (j.error.code || '') : (j.error || j.serviceErrorCode || j.code || j.title || '');
  const s = String(e).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24);
  return 'e' + ((r && r.status) || 0) + (s && s !== 'ok' ? '-' + s : '');
}

async function call(method, url, opts) {
  const o = opts || {};
  const r = await fetch(url, { method, headers: o.headers || {}, body: o.body });
  const t = o.text ? await r.text().catch(() => '') : '';
  const j = o.raw ? {} : o.text ? (readJSON(t) || {}) : ((await r.json().catch(() => null)) || {});
  return { t, ok: r.ok && !(j.error && (typeof j.error !== 'object' || (j.error.code && j.error.code !== 'ok'))), status: r.status, j, h: r.headers };
}
const form = (o) => new URLSearchParams(o);

/** طلب توكن: تيك توك بـclient_key، X بترويسة Basic (عميل سرّيّ) ومعرّفه في الجسم، والباقي بالمعرّف والسرّ في الجسم. */
function tokenCall(p, body) {
  const k = keys(p), P = PROV[p], headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
  const b = p === 'tiktok' ? Object.assign({ client_key: k.id, client_secret: k.secret }, body)
    : P.basic ? Object.assign({ client_id: k.id }, body) : Object.assign({ client_id: k.id, client_secret: k.secret }, body);
  if (P.basic) headers.Authorization = 'Basic ' + Buffer.from(encodeURIComponent(k.id) + ':' + encodeURIComponent(k.secret)).toString('base64');
  return call('POST', P.token, { headers, body: form(b) });
}

async function getCred(p) {
  const raw = await kvGetRaw(credKey(p));
  return raw ? readJSON(require('./_emailCrypto.js').decrypt(raw)) : null;
}
const putCred = (p, c) => kvSetRaw(credKey(p), require('./_emailCrypto.js').encrypt(JSON.stringify(c)));

/** توكن صالح للمنصّة: يجدّد يوتيوب وتيك توك بالـrefresh؛ LinkedIn بلا تجديد ذاتيّ (ربط كلّ ٦٠ يومًا). null = يحتاج ربط. */
async function token(p) {
  const c = await getCred(p);
  if (c && PROV[p] && PROV[p].self) return c.chat ? c : null; // v-socpub-three: محادثة المالك (رقمه في واتساب أو chat_id في تيليجرام)
  if (!c || !c.access) return null;
  if (p === 'threads') return threadsToken(c);
  if (!(Number(c.exp) > 0) || Date.now() < Number(c.exp) - 60000) return c;
  if (p === 'linkedin' || !c.refresh || !keys(p)) return null;
  const r = await tokenCall(p, { grant_type: 'refresh_token', refresh_token: c.refresh });
  if (!r.ok || !r.j.access_token) { logErr('refresh ' + p, codeOf(r)); if (r.status === 400 || r.status === 401) await kvSetRaw(badKey(p), '1'); return null; }
  const n = Object.assign({}, c, { access: r.j.access_token, refresh: r.j.refresh_token || c.refresh, exp: Date.now() + (Number(r.j.expires_in) || 3600) * 1000 });
  await putCred(p, n);
  return n;
}

/* v-socpub-three: توكن Threads ٦٠ يومًا بلا refresh منفصل — التوكن نفسه يُجدَّد (th_refresh_token) متى بقي أقلّ من أسبوع وما زال صالحًا؛
   المنتهي = ربط من جديد. فشل التجديد لا يُسقط توكنًا ما زال صالحًا. */
const TH = 'https://graph.threads.net';
async function threadsToken(c) {
  const left = Number(c.exp) - Date.now();
  if (!(left > 60000)) return null;
  if (left > 7 * 86400000) return c;
  const r = await call('GET', TH + '/refresh_access_token?' + form({ grant_type: 'th_refresh_token', access_token: c.access })).catch((e) => { logErr('refresh threads', e); return null; });
  if (!r || !r.ok || !r.j.access_token) { if (r) logErr('refresh threads', codeOf(r)); return c; }
  const n = Object.assign({}, c, { access: r.j.access_token, exp: Date.now() + (Number(r.j.expires_in) || 5184000) * 1000 });
  await putCred('threads', n);
  return n;
}

/** الموصول مباشرة من المنصّات المضبوطة، وما يحتاج ربطًا مع سببه رمزًا؛ ومع opts.who اسم الحساب المربوط لكلّ منصّة (v-socpub-who). */
async function state(opts) {
  const on = [], need = [], whyBy = {}, who = {};
  for (const p of PLATS) {
    if (!configured(p)) continue;
    const c = await getCred(p).catch(() => null);
    const bad = !!(await kvGetRaw(badKey(p)).catch(() => null));
    const expired = c && p === 'linkedin' && Number(c.exp) > 0 && Date.now() > Number(c.exp);
    const noPub = c && p === 'tiktok' && ttDirect() && !hasPub(c); // v-tiktok-direct: ربط قديم بلا صلاحيّة النشر المباشر ← إعادة ربط مرّة
    const self = !!PROV[p].self;
    const thDead = c && p === 'threads' && !(Number(c.exp) > Date.now()); // v-socpub-three: توكن Threads انتهى (٦٠ يومًا بلا تجديد)
    const waShut = c && p === 'whatsapp' && c.chat && !(await kvGetRaw(WA_IN).catch(() => null)); // v-socpub-three: لا رسالة من المالك في ٢٤ ساعة
    const live = !!(c && (self ? c.chat : c.access) && !bad && !expired && !noPub && !thDead && !waShut);
    if (opts && opts.who && c) { const w = await whoOf(p, live); if (w) who[p] = w; } // المربوط القديم يُسمّى أيضًا: أيّ حساب يحتاج الربط
    if (live) { on.push(p); continue; }
    need.push(p);
    const last = readJSON(await kvGetRaw(lastKey(p)).catch(() => null));
    whyBy[p] = (bad || expired || thDead) ? 'expired' : noPub ? 'need-publish' : waShut ? 'wa-24h' : (last && last.why && last.why !== 'ok' ? last.why + (last.hint ? ' ' + String(last.hint).slice(0, HINT_MAX) : '') : '');
  }
  return { on, need, whyBy, who };
}

/** اسم الحساب المربوط: المحفوظ، وإلّا سؤال واحد مجّانيّ (LinkedIn وتيك توك) بتوكن ما زال صالحًا — لا تجديد من هنا (فتح اللوحة لا يغيّر
   حالة الربط)، والمنتهي ينتظر تجديد النشر. يُحفظ حتّى إعادة الربط، والفشل يومًا. */
async function whoOf(p, live) {
  const v = await kvGetRaw(whoKey(p)).catch(() => null);
  if (v) return v === WHO_MISS ? '' : whoText(v);
  if (!live || (p !== 'linkedin' && p !== 'tiktok')) return '';
  const c = await getCred(p).catch(() => null);
  if (!c || !c.access || (Number(c.exp) > 0 && Date.now() >= Number(c.exp) - 60000)) return '';
  const r = await call('GET', p === 'linkedin' ? 'https://api.linkedin.com/v2/userinfo' : 'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name',
    { headers: { Authorization: 'Bearer ' + c.access } }).catch((e) => { logErr('who ' + p, e); return null; });
  const j = (r && r.j) || {};
  const w = whoText(p === 'linkedin' ? (j.name || [j.given_name, j.family_name].filter(Boolean).join(' ')) : (j.data && j.data.user && j.data.user.display_name));
  if (!(r && r.ok && w)) { if (r) logErr('who ' + p, codeOf(r)); await saveWho(p, c, WHO_MISS, 86400); return ''; }
  await saveWho(p, c, w);
  return w;
}

async function connect(res, user, p) {
  if (!configured(p)) return fail(res, 400, 'bad_platform');
  const P = PROV[p];
  if (P.self) { // v-socpub-three: الرمز يرسله المالك من جوّاله؛ واتساب المربوط ونافذته مغلقة: الرابط نفسه يفتحها (أيّ رسالة تكفي)
    const b = crypto.randomBytes(10), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = ''; for (let i = 0; i < 10; i++) code += A[b[i] % A.length];
    await kvSetRaw(selfKey(code), JSON.stringify({ u: String(user), p }), 600);
    // البوت والرقم من المتغيّرات نفسها التي يقرؤها ربط الهاتف (phone-link.js)
    const url = p === 'telegram' ? 'https://t.me/' + String(process.env.TELEGRAM_BOT_USERNAME || 'OmranAIBuilder_bot').replace(/^@/, '').trim() + '?start=SP' + code
      : 'https://wa.me/' + String(env('WHATSAPP_NUMBER')).replace(/\D/g, '') + '?text=' + encodeURIComponent('om ai SP' + code);
    return res.status(200).json({ ok: true, url, host: P.host });
  }
  const s = crypto.randomBytes(16).toString('hex');
  const rec = { u: String(user), p }, pk = {};
  if (P.pkce) { // v-social-x: المتحقّق يبقى في KV مع الحالة (عشر دقائق)، والتحدّي SHA-256 في الرابط
    rec.v = crypto.randomBytes(32).toString('base64url');
    Object.assign(pk, { code_challenge: crypto.createHash('sha256').update(rec.v).digest('base64url'), code_challenge_method: 'S256' });
  }
  await kvSetRaw(stateKey(s), JSON.stringify(rec), 600);
  const q = Object.assign({ [P.idParam]: keys(p).id, redirect_uri: redirectUri(), response_type: 'code', scope: scopeOf(p), state: s }, pk, P.extra || {});
  return res.status(200).json({ ok: true, url: P.auth + '?' + form(q), host: new URL(P.auth).host });
}

/** رجوع المنصّة (GET): الحالة في KV وحدها تثبت أنّ المالك بدأ الربط. */
async function callback(req, res) {
  const q = req.query || {};
  const back = async (p, why, hint) => { // v-socnet-hint: hint (نصّ المنصّة المنظَّف) يُحفظ مع آخر نتيجة للّوحة وحدها — رابط الرجوع يبقى بالرمز القصير
    if (p) await kvSetRaw(lastKey(p), JSON.stringify(Object.assign({ why: String(why).slice(0, 40), at: Date.now() }, hint ? { hint: String(hint).slice(0, HINT_MAX) } : {})), 7 * 86400).catch((e) => logErr('last', e));
    res.setHeader('Location', site() + '/?socpub=' + (p ? p + '-' : '') + why); res.setHeader('Cache-Control', 'no-store');
    return res.status(302).end();
  };
  const st = String(q.state || '');
  if (!/^[0-9a-f]{32}$/.test(st)) return back('', 'fail');
  const rec = readJSON(await kvGetRaw(stateKey(st)));
  await kvDel(stateKey(st));
  if (!rec || !PROV[rec.p] || !configured(rec.p) || !require('./_owner.js').isOwnerName(rec.u)) return back('', 'fail');
  const p = rec.p, P = PROV[p];
  if (q.error || !q.code) return back(p, 'denied');
  try {
    const t = await tokenCall(p, Object.assign({ code: String(q.code), grant_type: 'authorization_code', redirect_uri: redirectUri() }, P.pkce ? { code_verifier: String(rec.v || '') } : {}));
    if (!t.ok || !t.j.access_token) { logErr('token ' + p, codeOf(t) + ' ' + msgOf(t)); return back(p, 'fail-token-' + codeOf(t), hintOf(t)); }
    const old = await getCred(p).catch(() => null);
    const cred = { access: t.j.access_token, refresh: t.j.refresh_token || '', exp: Date.now() + (Number(t.j.expires_in) || 3600) * 1000, at: Date.now() };
    if (p === 'tiktok') { cred.sub = String(t.j.open_id || ''); cred.scope = String(t.j.scope || ''); }
    if (p === 'youtube') {
      /* v-socpub-switch: القناة التي رُبطت فعلًا (الشخصيّة أو قناة الحساب التجاريّ المختارة) — معرّفها واسمها قبل أيّ نشر. الموافقة المجزّأة قد تُسقط
         إذنًا: بلا youtube.upload لا ربط؛ وبلا القراءة يبقى الاسم من ردّ أوّل رفع كما كان. */
      const got = String(t.j.scope || '').split(/\s+/).filter(Boolean);
      if (got.length && !got.includes(YT_UPLOAD)) { logErr('scope ' + p, got.join(' ')); return back(p, 'fail-scope-youtube.upload'); }
      const ch = await call('GET', 'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', { headers: { Authorization: 'Bearer ' + cred.access } })
        .catch((e) => { logErr('channel ' + p, e); return null; });
      const it = ch && ch.ok && Array.isArray(ch.j.items) ? ch.j.items[0] : null;
      if (it && it.id) { cred.sub = String(it.id); cred.who = whoText(it.snippet && it.snippet.title); }
      else if (ch && ch.ok) { logErr('channel ' + p, 'none'); return back(p, 'fail-nochannel'); } // حساب بلا قناة: الرفع يُرفض — يُقال الآن لا عند النشر
      else if (ch) logErr('channel ' + p, codeOf(ch));
    }
    if (p === 'threads') {
      const ll = await call('GET', TH + '/access_token?' + form({ grant_type: 'th_exchange_token', client_secret: keys(p).secret, access_token: cred.access }));
      if (!ll.ok || !ll.j.access_token) { logErr('exchange threads', codeOf(ll) + ' ' + msgOf(ll)); return back(p, 'fail-exchange-' + codeOf(ll), hintOf(ll)); }
      cred.access = ll.j.access_token; cred.exp = Date.now() + (Number(ll.j.expires_in) || 5184000) * 1000;
      const me = await call('GET', TH + '/v1.0/me?' + form({ fields: 'id,username', access_token: cred.access }));
      if (!me.ok || !me.j.id) { logErr('me threads', codeOf(me) + ' ' + msgOf(me)); return back(p, 'fail-me-' + codeOf(me), hintOf(me)); }
      cred.sub = String(me.j.id);
      cred.who = me.j.username ? '@' + whoText(me.j.username) : '';
    }
    if (p === 'linkedin') {
      const me = await call('GET', 'https://api.linkedin.com/v2/userinfo', { headers: { Authorization: 'Bearer ' + cred.access } });
      if (!me.ok || !me.j.sub) { logErr('me ' + p, codeOf(me) + ' ' + msgOf(me)); return back(p, 'fail-me-' + codeOf(me), hintOf(me)); }
      cred.sub = String(me.j.sub);
      cred.who = whoText(me.j.name || [me.j.given_name, me.j.family_name].filter(Boolean).join(' '));
    }
    /* v-socpub-switch: refresh القديم لا يُستعار إلّا للحساب نفسه (المعرّف نفسه) — ربط بحساب آخر بلا refresh جديد كان يرجع بعد ساعة للحساب القديم */
    if (!cred.refresh && old && old.refresh && old.sub && old.sub === cred.sub) cred.refresh = old.refresh;
    if ((p === 'youtube' || p === 'x') && !cred.refresh) return back(p, 'fail-norefresh'); // X: توكن ساعتين بلا offline.access // بلا refresh يموت الربط بعد ساعة
    const who = cred.who || ''; delete cred.who;
    await putCred(p, cred);
    await kvDel(badKey(p));
    // ربط جديد قد يكون حسابًا آخر: الاسم القديم لا يبقى؛ والاسم تكميليّ — فشل حفظه لا يقلب ربطًا ناجحًا «فشل»
    if (who) await kvSetRaw(whoKey(p), who).catch((e) => { logErr('who ' + p, e); return kvDel(whoKey(p)).catch(() => null); }); else await kvDel(whoKey(p)).catch((e) => logErr('who ' + p, e));
    return back(p, 'ok');
  } catch (e) {
    logErr('callback ' + p, e);
    return back(p, 'fail');
  }
}

/** يحمّل الفيديو من الرابط العامّ المؤقّت. */
async function bytes(file) {
  const r = await fetch(file);
  if (!r.ok) throw Object.assign(new Error('file ' + r.status), { code: 'file' });
  const b = Buffer.from(await r.arrayBuffer());
  if (!b.length) throw Object.assign(new Error('empty'), { code: 'file' });
  if (b.length > MAX) throw Object.assign(new Error('too_big'), { code: 'too_big' });
  return b;
}
const liHeaders = (c) => ({ Authorization: 'Bearer ' + c.access, 'LinkedIn-Version': liVer(), 'X-Restli-Protocol-Version': '2.0.0', 'Content-Type': 'application/json' });
// نصّ LinkedIn «little text»: المحارف المحجوزة تُهرَّب وإلّا رُفض المنشور
const liText = (s) => String(s || '').replace(/[\\|{}@[\]()<>#*_~]/g, (m) => '\\' + m).slice(0, 2900);
/* v-yt-why (المالك ٢٦ ديسمبر: «YouTube ما نزل init-e400»): Google يضع السبب في errors[0].reason (uploadLimitExceeded، invalidTitle…) ورقم الحالة مكرّرًا
   في error.code — فالرمز كان بلا سبب. حدّ الرفع اليوميّ للقناة، مثلًا، ٤٠٠ لا يحلّه إلّا الانتظار. */
const ytCode = (r) => {
  const e = (r && r.j && r.j.error) || {}, why = Array.isArray(e.errors) && e.errors[0] && e.errors[0].reason;
  return codeOf({ status: r && r.status, j: { code: why || e.status || '' } });
};
const ytText = (s, n) => String(s || '').replace(/[<>]/g, '').slice(0, n);

/** الرفع الثقيل لمنصّة واحدة؛ يرجع حالة المهمّة الجديدة. */
async function upload(p, j, c, file, cap, ctx) {
  // v-socnet-fast: المنصّات تُرفع معًا في نداء واحد — الفيديو يُحمَّل مرّة واحدة ويتشاركونه
  const bufs = (ctx && (ctx.bufs || (ctx.bufs = {}))) || {};
  const getBuf = () => (bufs[file] || (bufs[file] = bytes(file)));
  if (p === 'threads') { // v-socpub-three: Threads يجلب الفيديو من الرابط العامّ بنفسه — حاوية الآن، والنشر حين تجهز (poll)
    const box = await call('POST', TH + '/v1.0/' + encodeURIComponent(c.sub) + '/threads', {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ media_type: 'VIDEO', video_url: file, text: String(cap.threads || cap.cap || '').slice(0, 500), access_token: c.access }),
    });
    if (!box.ok || !box.j.id) { logErr('box threads', codeOf(box) + ' ' + msgOf(box)); return { state: 'fail', error: 'box-' + codeOf(box) }; }
    return { state: 'wait', stage: 'sent', box: String(box.j.id) };
  }
  if (p === 'telegram' || p === 'whatsapp') return sendSelf(p, c, file, cap, getBuf);
  const buf = await getBuf();
  if (p === 'youtube') {
    const meta = { snippet: { title: ytText(cap.yt, 100) || 'om ai', description: ytText(cap.cap, 4900), categoryId: '22' }, status: { privacyStatus: 'public', selfDeclaredMadeForKids: false } };
    const init = await call('POST', 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      headers: { Authorization: 'Bearer ' + c.access, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Length': String(buf.length), 'X-Upload-Content-Type': 'video/mp4' },
      body: JSON.stringify(meta),
    });
    const loc = init.h && init.h.get && init.h.get('location');
    if (!init.ok || !loc) { logErr('init youtube', ytCode(init) + ' ' + msgOf(init) + ' size=' + buf.length); return { state: 'fail', error: 'init-' + ytCode(init) }; }
    const put = await call('PUT', loc, { headers: { 'Content-Type': 'video/mp4' }, body: buf });
    if (!put.ok || !put.j.id) { logErr('up youtube', ytCode(put) + ' ' + msgOf(put)); return { state: 'fail', error: 'up-' + ytCode(put) }; }
    const ch = whoText(put.j.snippet && put.j.snippet.channelTitle); // v-socpub-who: القناة التي نزل فيها فعلًا
    if (ch) await saveWho('youtube', c, ch);
    const priv = put.j.status && put.j.status.privacyStatus;
    return { state: 'ok', url: 'https://youtu.be/' + encodeURIComponent(put.j.id), error: priv && priv !== 'public' ? priv : '' }; // غير مدقّق ← private
  }
  if (p === 'tiktok') {
    const size = buf.length;
    const chunk = size <= TT_ONE ? size : 10 * MB;
    const count = Math.max(1, Math.floor(size / chunk));
    const source_info = { source: 'FILE_UPLOAD', video_size: size, chunk_size: chunk, total_chunk_count: count };
    let init = null, mode = 'inbox', user = '', priv = '';
    if (hasPub(c)) {
      /* v-tiktok-direct: نشر مباشر — إعدادات الحساب أوّلًا (المنصّة تشترطها: الخصوصيّة المتاحة وما أغلقه صاحب الحساب)؛ علنيّ إن أُتيح،
         والتطبيق غير المدقّق تقصره المنصّة على «أنا فقط» فيُعاد بها. أيّ رفض آخر ← الصندوق كما كان، فلا يضيع الفيديو. */
      const ci = await call('POST', 'https://open.tiktokapis.com/v2/post/publish/creator_info/query/', { headers: ttHead(c), body: '{}' });
      const cd = (ci.j && ci.j.data) || {};
      if (ci.ok) {
        const opts = Array.isArray(cd.privacy_level_options) ? cd.privacy_level_options : [];
        user = String(cd.creator_username || '').replace(/[^A-Za-z0-9._]/g, '');
        const post = (lvl) => call('POST', 'https://open.tiktokapis.com/v2/post/publish/video/init/', {
          headers: ttHead(c),
          body: JSON.stringify({ post_info: { title: ttTitle(cap.cap), privacy_level: lvl, disable_duet: !!cd.duet_disabled, disable_comment: !!cd.comment_disabled, disable_stitch: !!cd.stitch_disabled, video_cover_timestamp_ms: 1000 }, source_info }),
        });
        let lvl = opts.includes('PUBLIC_TO_EVERYONE') ? 'PUBLIC_TO_EVERYONE' : (opts.includes('SELF_ONLY') ? 'SELF_ONLY' : String(opts[0] || 'SELF_ONLY'));
        init = await post(lvl);
        if (!init.ok && lvl !== 'SELF_ONLY' && /unaudited|private/.test(codeOf(init))) { lvl = 'SELF_ONLY'; init = await post(lvl); }
        if (init.ok) { mode = 'direct'; priv = lvl === 'PUBLIC_TO_EVERYONE' ? '' : 'private'; if (user) await saveWho('tiktok', c, '@' + user); }
        else logErr('direct tiktok', codeOf(init) + ' ' + msgOf(init) + ' lvl=' + lvl);
      } else logErr('creator tiktok', codeOf(ci) + ' ' + msgOf(ci));
    }
    if (mode !== 'direct') init = await call('POST', 'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/', { headers: ttHead(c), body: JSON.stringify({ source_info }) });
    const d = (init.j && init.j.data) || {};
    if (!init.ok || !d.publish_id || !d.upload_url) {
      // v-tiktok-init: الرمز وحده («invalid_params») لا يقول أيّ حقل — نصّ المنصّة والأحجام في سجلّ الخادم (بلا توكن ولا رابط)
      logErr('init tiktok', codeOf(init) + ' ' + msgOf(init) + ' size=' + size + ' chunk=' + chunk + ' n=' + count);
      return { state: 'fail', error: 'init-' + codeOf(init) };
    }
    for (let i = 0; i < count; i++) {
      const a = i * chunk, b = i === count - 1 ? size - 1 : a + chunk - 1; // القطعة الأخيرة تأخذ الباقي
      const part = buf.subarray(a, b + 1);
      const put = await call('PUT', d.upload_url, { headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(part.length), 'Content-Range': 'bytes ' + a + '-' + b + '/' + size }, body: part, raw: true });
      if (!put.ok) { logErr('up tiktok', codeOf(put) + ' part=' + (i + 1) + '/' + count + ' bytes=' + a + '-' + b + '/' + size); return { state: 'fail', error: 'up-' + codeOf(put) }; }
    }
    return Object.assign({ state: 'wait', stage: 'sent', pid: String(d.publish_id) }, mode === 'direct' ? { direct: 1, user, priv } : {});
  }
  if (p === 'x') {
    // v-social-x: تهيئة ← قطع (multipart) ← إنهاء؛ التغريدة تُنشر حين تنتهي معالجة الفيديو (في السؤال التالي)
    const H = { Authorization: 'Bearer ' + c.access };
    const init = await call('POST', 'https://api.x.com/2/media/upload/initialize', {
      headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify({ media_type: 'video/mp4', total_bytes: buf.length, media_category: 'tweet_video' }),
    });
    const mid = String((init.j && init.j.data && init.j.data.id) || '');
    if (!init.ok || !mid) { logErr('init x', codeOf(init) + ' ' + msgOf(init) + ' size=' + buf.length); return { state: 'fail', error: 'init-' + codeOf(init) }; }
    for (let i = 0, a = 0; a < buf.length; i++, a += X_CHUNK) {
      const fd = new FormData();
      fd.append('segment_index', String(i));
      fd.append('media', new Blob([buf.subarray(a, Math.min(buf.length, a + X_CHUNK))], { type: 'application/octet-stream' }), 'chunk');
      const put = await call('POST', 'https://api.x.com/2/media/upload/' + encodeURIComponent(mid) + '/append', { headers: H, body: fd, raw: true });
      if (!put.ok) { logErr('up x', codeOf(put) + ' part=' + (i + 1)); return { state: 'fail', error: 'up-' + codeOf(put) }; }
    }
    const fin = await call('POST', 'https://api.x.com/2/media/upload/' + encodeURIComponent(mid) + '/finalize', { headers: H });
    if (!fin.ok) { logErr('fin x', codeOf(fin) + ' ' + msgOf(fin)); return { state: 'fail', error: 'fin-' + codeOf(fin) }; }
    const pi = fin.j && fin.j.data && fin.j.data.processing_info;
    return { state: 'wait', stage: 'sent', media: mid, ready: !pi || pi.state === 'succeeded' ? 1 : 0 };
  }
  // LinkedIn: تهيئة ← أجزاء ← إنهاء؛ المنشور يُنشأ حين يصير الفيديو AVAILABLE (في السؤال التالي)
  const owner = 'urn:li:person:' + c.sub;
  const init = await call('POST', 'https://api.linkedin.com/rest/videos?action=initializeUpload', {
    headers: liHeaders(c), body: JSON.stringify({ initializeUploadRequest: { owner, fileSizeBytes: buf.length, uploadCaptions: false, uploadThumbnail: false } }),
  });
  const v = (init.j && init.j.value) || {};
  if (!init.ok || !v.video || !Array.isArray(v.uploadInstructions)) return { state: 'fail', error: 'init-' + codeOf(init) };
  const etags = [];
  for (const ins of v.uploadInstructions) {
    const part = buf.subarray(Number(ins.firstByte), Number(ins.lastByte) + 1);
    const put = await call('PUT', ins.uploadUrl, { headers: { 'Content-Type': 'application/octet-stream' }, body: part, raw: true });
    const et = put.h && put.h.get && put.h.get('etag');
    if (!put.ok || !et) return { state: 'fail', error: 'up-' + codeOf(put) };
    etags.push(et);
  }
  const fin = await call('POST', 'https://api.linkedin.com/rest/videos?action=finalizeUpload', {
    headers: liHeaders(c), body: JSON.stringify({ finalizeUploadRequest: { video: v.video, uploadToken: v.uploadToken || '', uploadedPartIds: etags } }), raw: true,
  });
  if (!fin.ok) return { state: 'fail', error: 'fin-' + codeOf(fin) };
  return { state: 'wait', stage: 'sent', video: String(v.video) };
}

/* v-socpub-three: الفيديو إلى محادثة المالك. تيليجرام: الملفّ نفسه حتّى ٥٠ م.ب (حدّ رفع البوت)، وفوقه رابطه المؤقّت (٦ ساعات) برسالة.
   واتساب: داخل نافذة الـ٢٤ ساعة وحدها (رسالة خدمة مجّانيّة — لا قالب مدفوع)؛ فيديو حتّى ١٦ م.ب، ملفّ حتّى ١٠٠ م.ب، وفوقه الرابط. لا رابط منشور
   (محادثة خاصّة): «نزل» بلا رابط. */
const TG_MAX = 50 * MB, WA_VIDEO = 16 * MB, WA_DOC = 100 * MB;
async function sendSelf(p, c, file, cap, getBuf) {
  const text = String(cap.cap || '').slice(0, 1000);
  const buf = await getBuf().catch((e) => { if (e.code === 'too_big') return null; throw e; });
  const n = buf ? buf.length : Infinity;
  if (p === 'telegram') {
    const T = 'https://api.telegram.org/bot' + env('TELEGRAM_BOT_TOKEN');
    let r;
    if (n <= TG_MAX) {
      const fd = new FormData();
      fd.append('chat_id', String(c.chat)); fd.append('caption', text); fd.append('supports_streaming', 'true');
      fd.append('video', new Blob([buf], { type: 'video/mp4' }), 'om-ai.mp4');
      r = await call('POST', T + '/sendVideo', { body: fd });
    } else r = await call('POST', T + '/sendMessage', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: c.chat, text: (text ? text + '\n\n' : '') + '🎬 ' + file + '\n(الرابط صالح ٦ ساعات — الملفّ أكبر من حدّ تيليجرام)' }) });
    if (!r.ok || !(r.j && r.j.ok)) { logErr('send telegram', codeOf(r) + ' ' + msgOf(r)); return { state: 'fail', error: 'send-' + codeOf(r) }; }
    return { state: 'ok', url: '', error: n <= TG_MAX ? '' : 'link' };
  }
  if (!(await kvGetRaw(WA_IN).catch(() => null))) return { state: 'fail', error: 'wa-24h' }; // النافذة أُغلقت بين فتح اللوحة والنشر
  const msg = n <= WA_VIDEO ? { type: 'video', video: { link: file, caption: text } }
    : n <= WA_DOC ? { type: 'document', document: { link: file, filename: 'om-ai.mp4', caption: text } }
      : { type: 'text', text: { body: (text ? text + '\n\n' : '') + '🎬 ' + file, preview_url: false } };
  const r = await call('POST', 'https://graph.facebook.com/v21.0/' + encodeURIComponent(env('WHATSAPP_PHONE_ID')) + '/messages', {
    headers: { Authorization: 'Bearer ' + env('WHATSAPP_TOKEN'), 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({ messaging_product: 'whatsapp', to: String(c.chat).replace(/\D/g, '') }, msg)),
  });
  if (!r.ok || !(r.j && Array.isArray(r.j.messages) && r.j.messages[0])) { logErr('send whatsapp', codeOf(r) + ' ' + msgOf(r)); return { state: 'fail', error: 'send-' + codeOf(r) }; }
  return { state: 'ok', url: '', error: n <= WA_VIDEO ? '' : n <= WA_DOC ? 'file' : 'link' };
}

/** الويب هوك: رسالة فيها رمز ربط عشر دقائق بدأه المالك ← تُحفظ محادثته. يرجع true إن رُبط. لا يرمي. who: اسم يظهر في اللوحة. */
async function selfBind(p, text, chat, who) {
  try {
    const m = SELF_RE.exec(String(text || '').toUpperCase());
    if (!m || !PROV[p] || !PROV[p].self || !chat) return false;
    const rec = readJSON(await kvGetRaw(selfKey(m[1])));
    if (!rec || rec.p !== p || !require('./_owner.js').isOwnerName(rec.u)) return false;
    await kvDel(selfKey(m[1]));
    await putCred(p, { chat: String(chat), at: Date.now() });
    await kvDel(badKey(p));
    await kvSetRaw(lastKey(p), JSON.stringify({ why: 'ok', at: Date.now() }), 7 * 86400).catch((e) => logErr('last', e));
    if (p === 'whatsapp') await kvSetRaw(WA_IN, String(Date.now()), 86400); // رسالة الربط نفسها تفتح النافذة
    const w = whoText(who);
    if (w) await kvSetRaw(whoKey(p), w).catch((e) => logErr('who ' + p, e)); else await kvDel(whoKey(p)).catch((e) => logErr('who ' + p, e));
    return true;
  } catch (e) { logErr('bind ' + p, e); return false; }
}
/** واتساب: رسالة (أيّ نوع) من رقم المالك المربوط تفتح نافذة الـ٢٤ ساعة. لا يرمي. */
async function waInbound(from) {
  try {
    const c = await getCred('whatsapp');
    if (c && c.chat && String(c.chat).replace(/\D/g, '') === String(from || '').replace(/\D/g, '')) await kvSetRaw(WA_IN, String(Date.now()), 86400);
  } catch (e) { logErr('wa in', e); }
}

/** متابعة مهمّة منصّة: الرفع مرّة واحدة (قفل)، ثمّ المعالجة عند المنصّة. v-socnet-fast: لا دور — كلّ منصّة في الطابور تُرفع
    في أوّل نداء يصلها (المنصّات بالتوازي من status، والفيديو المحمَّل مشترك عبر ctx). */
async function poll(p, j, reqId, d, ctx) {
  const c = await token(p);
  const r = await pollStep(p, j, reqId, d, ctx, c);
  /* v-socnet-dead (لقطة المالك ٧ ديسمبر: LinkedIn «ما نزل init-e401-authentication_failed» وهو باقٍ ✓ في اللوحة بلا زرّ ربط): توكن ترفضه المنصّة
     نفسها (٤٠١، أو ١٩٠ في Threads) ولم ينتهِ وقته. ما لا يتجدّد (LinkedIn، Threads، أو ربط بلا refresh) يُعلَّم فتعرضه اللوحة «يحتاج إعادة ربط»
     قابلًا للضغط؛ وما يتجدّد (يوتيوب، تيك توك، X) قد يكون توكنه انتهى أثناء رفع طويل — يُنهى وقته فقط، فيجدّده النشر التالي، والتجديد المرفوض
     هو الذي يعلّم (token). الربط نفسه شرط (cred.at كما في saveWho): خطوة بدأت قبل إعادة ربط لا تمسّ الربط الجديد. «إلى جوّالي» خارجه
     (رفضهما مفتاح خادم). لا يغيّر نتيجة النشر ولا يرمي. */
  if (r && r.state === 'fail' && c && !PROV[p].self && deadCode(p, r.error)) {
    try {
      const now = await getCred(p);
      if (now && String(now.at || '') === String(c.at || '')) {
        if (p === 'linkedin' || p === 'threads' || !now.refresh || !keys(p)) await kvSetRaw(badKey(p), '1');
        else if (now.access === c.access) await putCred(p, Object.assign({}, now, { exp: 1 })); // انتهى: token() يجدّده في المرّة التالية
      }
    } catch (e) { logErr('dead ' + p, e); }
  }
  return r;
}
const deadCode = (p, e) => /(^|-)e401(-|$)/.test(String(e || '')) || (p === 'threads' && /(^|-)e\d{3}-190(-|$)/.test(String(e || '')));
async function pollStep(p, j, reqId, d, ctx, c) {
  if (!c) return Object.assign(j, { state: 'fail', error: 'expired' });
  if (j.stage === 'queued') {
    if (!(await kvSetIfAbsent(upKey(reqId, p), '1', UP_LOCK))) return j; // نداء آخر يرفعها الآن
    const file = await d.fileOf(j.id || '');
    if (!(typeof file === 'string' && file.startsWith('https://'))) return Object.assign(j, { state: 'fail', error: 'no_file' });
    const n = await upload(p, j, c, file, j.cap || {}, ctx).catch((e) => { logErr('upload ' + p, e); return { state: 'fail', error: e.code === 'too_big' ? 'too_big' : 'retry' }; });
    return Object.assign({ id: j.id, cap: j.cap }, n); // النصّ يبقى للمنشور (LinkedIn ينشره بعد المعالجة)
  }
  if (p === 'tiktok') {
    const r = await call('POST', 'https://open.tiktokapis.com/v2/post/publish/status/fetch/', {
      headers: ttHead(c), body: JSON.stringify({ publish_id: j.pid }), text: true, // النصّ الخام: معرّف المنشور رقم ٦٤ بت يفسده JSON.parse
    });
    const s = String((r.j && r.j.data && r.j.data.status) || '').toUpperCase();
    if (s === 'PUBLISH_COMPLETE' && j.direct) { // v-tiktok-direct: نزل منشورًا — رابطه إن كان علنيًّا (اسم الحقل بتهجئة المنصّة)
      const vid = (/"publicaly_available_post_id"\s*:\s*\[\s*"?(\d{5,25})/.exec(r.t || '') || [])[1] || '';
      return Object.assign(j, { state: 'ok', url: vid && j.user ? 'https://www.tiktok.com/@' + j.user + '/video/' + vid : '', error: j.priv || '' });
    }
    if (s === 'SEND_TO_USER_INBOX' || s === 'PUBLISH_COMPLETE') return Object.assign(j, { state: 'ok', error: s === 'SEND_TO_USER_INBOX' ? 'inbox' : '' }); // في صندوق تيك توك: ينشره المالك من التطبيق
    if (s === 'FAILED') logErr('status tiktok', String((r.j.data && r.j.data.fail_reason) || 'failed'));
    if (s === 'FAILED') return Object.assign(j, { state: 'fail', error: 'e-' + String((r.j.data && r.j.data.fail_reason) || 'failed').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30) });
    return j;
  }
  if (p === 'threads' && j.box && !j.post) {
    const st = await call('GET', TH + '/v1.0/' + encodeURIComponent(j.box) + '?' + form({ fields: 'status,error_message', access_token: c.access }));
    const s = String((st.j && st.j.status) || '').toUpperCase();
    if (s === 'ERROR' || s === 'EXPIRED') { logErr('status threads', s + ' ' + String((st.j && st.j.error_message) || '')); return Object.assign(j, { state: 'fail', error: 'e-' + s.toLowerCase() }); }
    if (s !== 'FINISHED') return j; // IN_PROGRESS أو سؤال تعثّر: السؤال التالي
    if (!(await kvSetIfAbsent(upKey(reqId, p) + ':post', '1', UP_LOCK))) return j;
    const pub = await call('POST', TH + '/v1.0/' + encodeURIComponent(c.sub) + '/threads_publish', { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ creation_id: j.box, access_token: c.access }) });
    if (!pub.ok || !pub.j.id) { logErr('publish threads', codeOf(pub) + ' ' + msgOf(pub)); return Object.assign(j, { state: 'fail', error: 'pub-' + codeOf(pub) }); }
    const pl = await call('GET', TH + '/v1.0/' + encodeURIComponent(pub.j.id) + '?' + form({ fields: 'permalink', access_token: c.access })).catch(() => null);
    return Object.assign(j, { state: 'ok', post: String(pub.j.id), url: pl && pl.ok && /^https:\/\//.test(String(pl.j.permalink || '')) ? String(pl.j.permalink) : '', error: '' });
  }
  if (p === 'x' && j.media && !j.post) {
    if (!j.ready) {
      const r = await call('GET', 'https://api.x.com/2/media/upload?command=STATUS&media_id=' + encodeURIComponent(j.media), { headers: { Authorization: 'Bearer ' + c.access } });
      const pi = (r.j && r.j.data && r.j.data.processing_info) || {};
      if (pi.state === 'failed') { logErr('status x', String((pi.error && pi.error.message) || 'failed')); return Object.assign(j, { state: 'fail', error: 'e-processing' }); }
      if (r.ok && pi.state && pi.state !== 'succeeded') return j; // pending / in_progress
      if (!r.ok) return j;
    }
    if (!(await kvSetIfAbsent(upKey(reqId, p) + ':post', '1', UP_LOCK))) return j;
    const cap = j.cap || {};
    const tw = await call('POST', 'https://api.x.com/2/tweets', {
      headers: { Authorization: 'Bearer ' + c.access, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: String(cap.x || cap.cap || ''), media: { media_ids: [j.media] } }),
    });
    const id = String((tw.j && tw.j.data && tw.j.data.id) || '').replace(/\D/g, '');
    if (!tw.ok || !id) { logErr('post x', codeOf(tw) + ' ' + msgOf(tw)); return Object.assign(j, { state: 'fail', error: 'post-' + codeOf(tw) }); }
    return Object.assign(j, { state: 'ok', post: id, url: 'https://x.com/i/web/status/' + id });
  }
  if (p === 'linkedin' && j.video && !j.post) {
    const v = await call('GET', 'https://api.linkedin.com/rest/videos/' + encodeURIComponent(j.video), { headers: liHeaders(c) });
    const s = String((v.j && v.j.status) || '').toUpperCase();
    if (s === 'PROCESSING_FAILED') return Object.assign(j, { state: 'fail', error: 'e-processing' });
    if (s !== 'AVAILABLE') return j;
    if (!(await kvSetIfAbsent(upKey(reqId, p) + ':post', '1', UP_LOCK))) return j;
    const cap = j.cap || {};
    const post = await call('POST', 'https://api.linkedin.com/rest/posts', {
      headers: liHeaders(c), raw: true,
      body: JSON.stringify({
        author: 'urn:li:person:' + c.sub, commentary: liText(cap.cap), visibility: 'PUBLIC',
        distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
        content: { media: { title: String(cap.yt || 'om ai').slice(0, 200), id: j.video } }, lifecycleState: 'PUBLISHED', isReshareDisabledByAuthor: false,
      }),
    });
    const urn = post.h && post.h.get && post.h.get('x-restli-id');
    if (!post.ok) return Object.assign(j, { state: 'fail', error: 'post-' + codeOf(post) });
    return Object.assign(j, { state: 'ok', post: String(urn || ''), url: urn ? 'https://www.linkedin.com/feed/update/' + encodeURIComponent(urn) + '/' : '' });
  }
  return j;
}

module.exports = { PLATS, PROV, configured, any, state, connect, callback, poll, token, redirectUri, MAX, whoText, selfBind, waInbound, codeOnly };
