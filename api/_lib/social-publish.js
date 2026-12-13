'use strict';
/* v-director-publish (المالك ٧ نوفمبر: «اي فيديو الي اسويه اقدر ارسله الي اي مكان… في السوشيل ميديا هذي الخاصيه موجوده عندي لكن ضيفها
   عندي في المخرج»، واختار «انشر في حساباتي»): زرّ في «مخرج التطبيق» — للمالك وحده — ينشر الفيديو في حساباته الموصولة بخدمة النشر نفسها
   التي يستعملها بوت التسويق (scripts/social-bot.mjs: الملفّ UPLOAD_POST_USER والمنصّات الستّ).
   الفيديو ملفّ على جهاز المالك (يُلصق في المتصفّح) وحدّ جسم الدالّة ٤٫٥MB، فالمتصفّح يرفعه مباشرة إلى هدف مؤقّت عند مزوّد التخزين (المسار
   نفسه في video-enhance.js)، وخدمة النشر تجلب الرابط العامّ بنفسها (video رابط + async_upload):
     accounts ← المنصّات الموصولة (والتي تحتاج إعادة ربط) — بلا نشر.
     target   ← هدف رفع مؤقّت؛ الرابط العامّ يُحفظ في KV باسم معرّف عشوائيّ ولا يُرسل للعميل، فلا يُنشر إلّا ملفّ رفعه المالك هنا.
     publish  ← نشر واحد لكلّ فيديو ومنصّة (ضغطتان = طلب واحد)، بمعرّف طلب يُرسل أيضًا مفتاح عدم تكرار.
     status   ← حالة كلّ منصّة ورابط منشورها.
   المفاتيح تُقرأ داخل المعالج لا في نطاق الوحدة، ولا اسم مزوّد ولا رابط ولا مفتاح في أيّ ردّ.
   v-director-publish-guard (مراجعة مستقلّة ٨ نوفمبر): القفل كان على «مجموعة المنصّات»، فمجموعة تتداخل مع سابقتها (إنستغرام ثمّ إنستغرام +
   يوتيوب) تنشر الفيديو مرّة ثانية علنًا في المنصّة المشتركة. الآن كلّ (فيديو، منصّة) يُحجز وحده، ولا يتحرّر الحجز إلّا بإثبات من الخدمة أنّ
   المنصّة لم تنشر (فشل نهائيّ، أو طلب ما وصلها بعد مهلة أطول من عمر الدالّة). «في الطابور» ليس «نزل»، ومسوّدة صندوق تيك توك ليست منشورًا،
   ونصّ X بوزن X ونصّ Threads ببايتات الإيموجي. */
const crypto = require('node:crypto');
const { kvGetRaw, kvSetRaw, kvSetIfAbsent, kvDel } = require('./kv.js');
const { sessionUser, tokenOf } = require('./_session.js');
const { isOwnerName } = require('./_owner.js');

const UP_API = 'https://api.upload-post.com/api';
const INITIATE = 'https://rest.fal.ai/storage/upload/initiate?storage_type=fal-cdn-v3';
const PLATFORMS = ['instagram', 'facebook', 'tiktok', 'youtube', 'x', 'threads'];
const TYPES = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
const MAX_BYTES = 500 * 1024 * 1024;
const FILE_TTL = 6 * 3600; // خدمة النشر تجلب الملفّ في الخلفيّة وقد تعيد المحاولة — يبقى ستّ ساعات ثمّ يُحذف عند المزوّد
const SENT_TTL = 7 * 86400;
const GRACE_MS = 10 * 60 * 1000; // أطول من أقصى عمر للدالّة (٣٠٠ ث): «لا طلب بهذا المعرّف» بعدها = ما وصلهم أبدًا
const LOST_MAX_MS = 24 * 3600 * 1000; // بعد يوم قد تكون الخدمة نسيت الطلب: غيابه عندها لم يعد دليلًا على أنّه ما وصل
const REL_TTL = 60; // رمز التحرير قصير: يمنع محرِّرَين متزامنَين، وحذفٌ فشل يُعاد بعد دقيقة لا بعد أسبوع
const CAP_MAX = 2200;
const HEX24 = /^[0-9a-f]{24}$/;
const REQ_RE = /^[A-Za-z0-9_-]{6,80}$/;
const PENDING = ['queued', 'pending', 'processing', 'retryable']; // retryable: فشل والخدمة تعيد المحاولة بنفسها — لم يُحسم
const PRE_SEND = ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'UND_ERR_CONNECT_TIMEOUT']; // الطلب ما خرج أصلًا
const fileKey = (id) => 'socpub:file:' + id;
/* v-socpub-paused: خدمة النشر أوقفت الحساب (٤٠٢ — دفعة لم تمرّ): منصّاتها ليست «موصولة» يومًا كاملًا، فلا تُعرض ✓ على ما لن ينزل
   ويظهر مدخل الربط المباشر لما له ربط مباشر. نشر تقبله الخدمة يمحو العلامة. */
const PAUSED = 'socpub:paused';
const PAUSED_TTL = 86400;
const sentKey = (v, p) => 'socpub:sent:' + v + ':' + p; // المنصّة p أخذت الفيديو v بالطلب المخزَّن قيمةً
const reqKey = (r) => 'socpub:req:' + r; // وقت الطلب وقبول الخدمة له: «لا طلب» في المهلة = ينتظر، وبعدها = ما وصل
const seenKey = (r) => 'socpub:seen:' + r; // الخدمة أرت الطلب حيًّا مرّة: غيابه بعدها نسيان لا ضياع
const relKey = (r, p) => 'socpub:rel:' + r + ':' + p; // تحرير حجز منصّة من طلب ميّت: محرِّر واحد في الدقيقة، ولا يمسح حجزًا جديدًا لغيره
const logErr = (where, e) => console.error('[social-publish] ' + where + ': ' + String((e && e.message) || e).replace(/https?:\/\/\S+/g, '<url>').slice(0, 200));
const isHttps = (u) => typeof u === 'string' && u.startsWith('https://');
const lc = (v) => String(v == null ? '' : v).trim().toLowerCase();
const norm = (p) => { const q = lc(p); return q === 'twitter' ? 'x' : q; };
const fail = (res, status, error, extra) => res.status(status).json(Object.assign({ ok: false, error }, extra || {}));
const upKey = () => String(process.env.UPLOAD_POST_API_KEY || '').trim();
const BOT_USER = 'omaisocial'; // اسم حساب البوت كما في scripts/social-bot.mjs (BOT_USER)
const BOT_OPS = ['target', 'publish', 'status', 'accounts', 'bot-log'];
/* v-bot-direct: سجلّ حلقات البوت في KV بدل سجلّ خدمة النشر — بالشكل الذي يقرؤه البوت (external_id, upload_timestamp, post_title)، ٥٠٠ صفّ */
const BOT_LOG = 'socbot:history';
const EXT_RE = /^(omai-ep-\d{1,4}(-(site|video|styles))?|mira-[a-z0-9:-]{1,40})$/;
async function botLog(res, body) {
  const { kvPipeline } = require('./kv.js');
  const a = body.add;
  if (a && typeof a === 'object') {
    const ext = String(a.external_id || '');
    if (!EXT_RE.test(ext)) return fail(res, 400, 'bad_id');
    const urls = {};
    for (const [k, v] of Object.entries(a.urls && typeof a.urls === 'object' ? a.urls : {})) if (PLATFORMS.concat('linkedin').includes(k) && isHttps(v)) urls[k] = String(v).slice(0, 300);
    const row = { external_id: ext, upload_timestamp: new Date().toISOString(), post_title: cut(String(a.post_title || ''), 600), success: true, urls };
    await kvPipeline([['RPUSH', BOT_LOG, JSON.stringify(row)], ['LTRIM', BOT_LOG, '-500', '-1']]);
    return res.status(200).json({ ok: true });
  }
  const r = await kvPipeline([['LRANGE', BOT_LOG, '0', '-1']]);
  const items = (Array.isArray(r[0]) ? r[0] : []).map((x) => { try { return JSON.parse(x); } catch (e) { return null; } }).filter(Boolean); // صفّ تالف يُترك
  return res.status(200).json({ ok: true, items });
}
const upUser = () => String(process.env.UPLOAD_POST_USER || 'omranaibuilder').trim();
const falKey = () => String(process.env.FAL_KEY || '').trim();

async function upFetch(key, p, opts) {
  const o = opts || {};
  const r = await fetch(UP_API + p, Object.assign({}, o, { headers: Object.assign({ Authorization: 'Apikey ' + key }, o.headers || {}) }));
  const j = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, j: j || {} };
}
const upStatus = (key, r) => upFetch(key, '/uploadposts/status?request_id=' + encodeURIComponent(r));

/** المنصّات الموصولة من social_accounts: مفتاح X قد يأتي twitter، والحساب الذي يحتاج إعادة ربط لا يُعدّ موصولًا. */
function accountsOf(sa) {
  const acc = (p) => (sa && (sa[p] || (p === 'x' ? sa.twitter : null))) || null;
  const on = [], reauth = [];
  for (const p of PLATFORMS) {
    const a = acc(p);
    if (!a || typeof a !== 'object') continue;
    if (a.reauth_required) reauth.push(p); else on.push(p);
  }
  return { on, reauth };
}

/* أطوال المنصّات. X يزن النصّ: ١ للّاتينيّة والعربيّة وعلامات بعينها و٢ لغيرها (الإيموجي و«…» نفسها) — xLen بوت التسويق حرفيًّا.
   Threads: ٥٠٠ والإيموجي ببايتاته UTF-8 (وثائق Meta وخدمة النشر) — كلّ نقطة رمز من الإيموجي، ومعها ZWJ وVS16 ومفتاح الأرقام، ببايتاتها. */
const xLen = (s) => { let n = 0; for (const ch of String(s)) { const c = ch.codePointAt(0); n += (c <= 0x10FF || (c >= 0x2000 && c <= 0x200D) || (c >= 0x2010 && c <= 0x201F) || (c >= 0x2032 && c <= 0x2037)) ? 1 : 2; } return n; };
const EMO = /[\p{Extended_Pictographic}‍️⃣]/u;
const threadsLen = (s) => { let n = 0; for (const ch of String(s)) n += ch.codePointAt(0) > 0xFFFF ? 4 : (EMO.test(ch) ? Buffer.byteLength(ch, 'utf8') : 1); return n; };
const u16 = (s) => String(s).length;
/** قصّ بمقياس المنصّة نقطةَ رمزٍ نقطة (لا نصف زوج بديل)، و«…» داخل الحدّ. */
function cutBy(s, n, len) {
  const t = String(s || '').trim();
  if (len(t) <= n) return t;
  const room = n - len('…');
  let out = '', w = 0;
  for (const ch of t) { const k = len(ch); if (w + k > room) break; out += ch; w += k; }
  return out.trimEnd() + '…';
}
const cut = (s, n) => cutBy(s, n, u16);
/** نصّ كلّ منصّة بحدّها: يوتيوب عنوان سطر واحد ≤١٠٠، وX ≤٢٨٠ بوزنه، وThreads ≤٥٠٠ بمقياسه. */
function captions(raw) {
  const cap = cut(String(raw || '').replace(/\r\n?/g, '\n'), CAP_MAX);
  const first = (cap.split('\n').find((l) => l.trim()) || cap).trim();
  return { cap, yt: cut(first, 100), x: cutBy(cap, 280, xLen), threads: cutBy(cap, 500, threadsLen) };
}

function rowsOf(j) {
  const raw = (j && (j.results || j.data)) || [];
  const rows = Array.isArray(raw) ? raw : (typeof raw === 'object' ? Object.entries(raw).map(([platform, v]) => Object.assign({ platform }, v || {})) : []);
  return rows.filter((x) => x && x.platform);
}
/** صفّ منصّة ← ok|fail|wait. «success:true» وحده لا يعني «نزل»: الخدمة تقولها لما هو في الطابور (message: Queued). */
function rowOf(x, top) {
  const s = lc(x.status), msg = lc(x.message);
  const url = isHttps(x.post_url) ? x.post_url : (isHttps(x.url) ? x.url : '');
  const why = (t) => cut(String(t || ''), 160);
  if (x.fallback_to_inbox === true) { // مسوّدة في صندوق تيك توك بلا رابط علنيّ — لم ينزل للعامّة
    const note = typeof x.post_url === 'string' && x.post_url && !isHttps(x.post_url) ? x.post_url : 'fallback_to_inbox';
    return { state: 'fail', url: '', error: why('inbox: ' + note) };
  }
  // طابور في مهمّة أعلنت الخدمة فشلها لن يُعالَج: «ما نزل» (كما يحرّره deadRow) لا «ينتظر» للأبد
  if (top === 'failed' && (s === 'queued' || s === 'pending' || (!s && msg === 'queued'))) return { state: 'fail', url, error: why(x.message || s || 'failed') };
  if (PENDING.includes(s)) return { state: 'wait', url, error: '' };
  if (s === 'failed' || s === 'skipped' || x.skipped === true || x.success === false || x.error || x.error_code) {
    return { state: 'fail', url, error: why(x.error_message || (typeof x.error === 'string' ? x.error : '') || x.skip_reason || x.message || x.error_code || s) };
  }
  const ok = s === 'completed' || msg === 'published' || !!url || (top === 'completed' && x.success === true);
  return { state: ok ? 'ok' : 'wait', url, error: '' };
}
/** حالة خدمة النشر ← { state: wait|done|fail, results: [{ platform, state: ok|fail|wait, url, error }] } */
function statusOf(j) {
  const top = lc(j && j.status);
  const results = rowsOf(j).map((x) => Object.assign({ platform: norm(x.platform) }, rowOf(x, top)));
  const state = top === 'completed' ? 'done' : (top === 'failed' || top === 'not_found' ? 'fail' : 'wait');
  return { state, results };
}
/** المنصّة لم تنشر يقينًا فيُسمح بإرسالها من جديد: فشل نهائيّ أو تخطٍّ، أو طابور في مهمّة أعلنت الخدمة فشلها، أو لا صفّ لها فيها.
    لا يُحرَّر: ما في الطابور أو قيد المعالجة أو إعادة المحاولة، وما له رابط أو اكتمل، ومسوّدة صندوق تيك توك (موجودة وإن لم تكن علنيّة). */
function deadRow(x, top) {
  if (!x) return top === 'failed';
  const s = lc(x.status), msg = lc(x.message);
  if (x.fallback_to_inbox === true || isHttps(x.post_url) || isHttps(x.url) || s === 'completed' || msg === 'published') return false;
  if (s === 'failed' || s === 'skipped' || x.skipped === true) return true;
  if (s === 'processing' || s === 'retryable') return false;
  if (s === 'queued' || s === 'pending' || msg === 'queued') return top === 'failed';
  return x.success === false;
}
const readRec = (s) => { try { const o = JSON.parse(s); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }; // سجلّ تالف = لا سجلّ
/** الطلب ما وصل الخدمة أبدًا: لا طلب عندهم، ومضت المهلة على إرساله، ولم تقبله صراحةً (ردّ 2xx) ولم ترِه حيًّا قطّ، وما زال في يومه الأوّل
    (بعدها قد تكون نسيته). بلا سجلّ لا نحكم (يبقى محجوزًا). */
async function lostReq(r) {
  const rec = readRec(await kvGetRaw(reqKey(r)));
  if (!rec || rec.ok || !(Number(rec.at) > 0)) return false;
  const age = Date.now() - Number(rec.at);
  if (!(age > GRACE_MS && age < LOST_MAX_MS)) return false;
  return !(await kvGetRaw(seenKey(r)));
}
const notFound = (st) => !!st && (st.status === 404 || lc(st.j && st.j.status) === 'not_found');

async function accounts(res, key) {
  const r = await upFetch(key, '/uploadposts/users');
  if (!r.ok) return fail(res, 502, 'accounts', { status: r.status });
  const profs = r.j.profiles || (r.j.profile ? [r.j.profile] : []);
  const prof = profs.find((p) => p && p.username === upUser()) || null;
  if (!prof) return fail(res, 404, 'no_profile');
  const a = accountsOf(prof.social_accounts || {});
  if (await kvGetRaw(PAUSED)) return res.status(200).json({ ok: true, on: [], reauth: a.reauth.concat(a.on), paused: true });
  return res.status(200).json(Object.assign({ ok: true }, a));
}

/* v-socpub-bridge: مزوّد التخزين المؤقّت رفض (٤٠٣ — حسابه موقوف) فلم يبلغ النشر أيّ منصّة. الاحتياط جسر المالك نفسه:
   تذكرة رفع قصيرة العمر (HMAC بسرّ الجسر، لاسم عشوائيّ وحجم محدّد — نفس صيغة cc-bridge/pub.mjs)، والمنصّات تقرأ الملفّ من الاسم نفسه. */
const brSecret = () => String(process.env.CC_BRIDGE_SECRET || '').trim();
const brBase = () => String(process.env.DIRECTOR_BRIDGE_URL || process.env.CC_BRIDGE_URL || '').trim().replace(/\/+$/, '');
const bridgeCfg = () => { const secret = brSecret(), base = brBase(); return secret && isHttps(base) ? { secret, base } : null; };
const UP_TICKET_MS = 2 * 3600 * 1000;
function upTicket(name, size, secret, exp) {
  const p = Buffer.from(JSON.stringify({ n: name, s: size, exp: exp || (Date.now() + UP_TICKET_MS) })).toString('base64url');
  return p + '.' + crypto.createHmac('sha256', String(secret)).update('pub.' + p).digest('base64url');
}
async function falTarget(fk, ctype, ext) {
  const life = JSON.stringify({ expiration_duration_seconds: FILE_TTL });
  let r = null, d = null;
  try {
    r = await fetch(INITIATE, {
      method: 'POST',
      headers: { Authorization: 'Key ' + fk, 'Content-Type': 'application/json', 'X-Fal-Object-Lifecycle': life, 'X-Fal-Object-Lifecycle-Preference': life },
      body: JSON.stringify({ file_name: 'om-' + crypto.randomBytes(8).toString('hex') + '.' + ext, content_type: ctype }),
    });
    d = r.ok ? await r.json().catch(() => null) : null;
  } catch (e) { require('./_swallow.js').swallow(e, 'socpub:storage'); } // انقطاع = كرفض: يجرَّب الاحتياط
  if (!d || !isHttps(d.upload_url) || !isHttps(d.file_url)) return { ok: false, status: r ? r.status : 0 };
  return { ok: true, up: d.upload_url, file: d.file_url };
}

async function target(res, body) {
  const fk = falKey(), br = bridgeCfg();
  if (!fk && !br) return fail(res, 503, 'no_storage');
  const ctype = String(body.type || '').toLowerCase().split(';')[0].trim();
  const ext = TYPES[ctype];
  const size = Number(body.size);
  if (!ext) return fail(res, 400, 'bad_type');
  if (!(size > 0) || size > MAX_BYTES) return fail(res, 413, 'too_big', { maxMB: MAX_BYTES / 1048576 });
  let t = fk ? await falTarget(fk, ctype, ext) : { ok: false, status: 0 };
  let via = '';
  if (!t.ok && br) {
    const name = crypto.randomBytes(16).toString('hex') + '.' + ext;
    t = { ok: true, up: br.base + '/pub/' + name + '?t=' + upTicket(name, size, br.secret), file: br.base + '/pub/' + name };
    via = 'bridge';
  }
  if (!t.ok) return fail(res, 502, 'storage', { status: t.status });
  const id = crypto.randomBytes(12).toString('hex');
  await kvSetRaw(fileKey(id), t.file, FILE_TTL);
  return res.status(200).json(Object.assign({ ok: true, id, up: t.up, ctype }, via ? { via } : {}));
}

async function publish(res, body, key) {
  const id = String(body.id || '');
  if (!HEX24.test(id)) return fail(res, 400, 'bad_id');
  const vid = HEX24.test(String(body.vid || '')) ? String(body.vid) : id; // الفيديو نفسه وإن أُعيد رفعه بعد عمر الملفّ: حجوزاته تبقى عليه
  const plats = [...new Set((Array.isArray(body.platforms) ? body.platforms : []).map((p) => String(p).toLowerCase()))].filter((p) => PLATFORMS.includes(p));
  if (!plats.length) return fail(res, 400, 'no_platforms');
  const c = captions(body.caption);
  if (!c.cap) return fail(res, 400, 'no_caption');
  const file = await kvGetRaw(fileKey(id));
  if (!isHttps(file)) return fail(res, 404, 'no_file');
  // نشر واحد لكلّ فيديو ومنصّة: كلّ منصّة تُحجز وحدها (SET NX)، فالضغطة الثانية وانقطاع الردّ ومجموعة تتداخل مع سابقتها لا تنشر في منصّة
  // أخذت الفيديو. السجلّ (ووقته) قبل الحجز: من يجد الحجز يجد وقت طلبه.
  const reqId = 'omdir-' + id + '-' + crypto.randomBytes(4).toString('hex');
  const at = Date.now();
  await kvSetRaw(reqKey(reqId), JSON.stringify({ at, id, v: vid, p: plats }), SENT_TTL);
  const mine = [], held = {};
  const release = async () => { for (const p of mine) await kvDel(sentKey(vid, p)); };
  let posting = false, r, send = [], already = [];
  const hold = {}; // منصّة ← الطلب الذي يحجزها: اللوحة تتابعه فتعرف هل نزل
  try {
    for (const p of plats) {
      if (await kvSetIfAbsent(sentKey(vid, p), reqId, SENT_TTL)) mine.push(p);
      else held[p] = String((await kvGetRaw(sentKey(vid, p))) || '');
    }
    // المحجوز لطلب سابق يتحرّر بإثبات من الخدمة وحدها: صفّه ميّت يقينًا، أو طلبه ما وصلها بعد المهلة. سؤال واحد لكلّ طلب.
    const byReq = {};
    for (const p of Object.keys(held)) (byReq[held[p]] = byReq[held[p]] || []).push(p);
    for (const q of Object.keys(byReq)) {
      let free = [];
      if (!q) free = byReq[q]; // انتهى الحجز بين الخطوتين
      else {
        const st = await upStatus(key, q).catch(() => null);
        if (notFound(st)) { if (await lostReq(q)) free = byReq[q]; }
        else if (st && st.ok) {
          const top = lc(st.j.status), rows = rowsOf(st.j);
          free = byReq[q].filter((p) => deadRow(rows.find((x) => norm(x.platform) === p), top));
        }
      }
      for (const p of free) {
        // محرِّر واحد في الدقيقة، والحجز يُحذف فقط إن بقي على الطلب الميّت نفسه — لا يُمسح حجز جديد لغيره
        if (q && (await kvSetIfAbsent(relKey(q, p), reqId, REL_TTL)) && (await kvGetRaw(sentKey(vid, p))) === q) await kvDel(sentKey(vid, p));
        if (await kvSetIfAbsent(sentKey(vid, p), reqId, SENT_TTL)) { mine.push(p); delete held[p]; }
      }
    }
    send = plats.filter((p) => mine.includes(p));
    already = plats.filter((p) => !mine.includes(p));
    for (const p of already) if (held[p]) hold[p] = held[p];
    if (!send.length) {
      await kvDel(reqKey(reqId));
      return res.status(200).json({ ok: true, again: true, already, held: hold, request: already.map((p) => held[p]).find(Boolean) || '' });
    }
    const fd = new FormData();
    fd.append('user', upUser());
    for (const p of send) fd.append('platform[]', p);
    fd.append('title', c.cap);
    fd.append('video', file);
    if (send.includes('instagram')) { fd.append('media_type', 'REELS'); fd.append('share_to_feed', 'true'); }
    if (send.includes('facebook')) {
      const pg = await upFetch(key, '/uploadposts/facebook/pages?profile=' + encodeURIComponent(upUser())).catch(() => ({ j: {} }));
      const pages = (pg.j && pg.j.pages) || [];
      const page = pages.find((x) => /om\s*ai/i.test((x && x.name) || '')) || pages[0];
      if (page && page.id) fd.append('facebook_page_id', String(page.id));
      fd.append('facebook_title', c.yt); fd.append('facebook_description', c.cap); fd.append('facebook_media_type', 'VIDEO'); // VIDEO: أيّ نسبة وأيّ طول (الريلز حدّها أقصر)
    }
    if (send.includes('tiktok')) {
      fd.append('tiktok_title', c.cap); fd.append('privacy_level', 'PUBLIC_TO_EVERYONE');
      fd.append('disable_inbox_fallback', 'true'); // حدّ تيك توك اليوميّ = فشل معلَن، لا مسوّدة بلا نصّ في صندوقه لا تُحذف
    }
    if (send.includes('youtube')) { fd.append('youtube_title', c.yt); fd.append('youtube_description', c.cap); }
    if (send.includes('x')) fd.append('x_title', c.x);
    if (send.includes('threads')) fd.append('threads_title', c.threads);
    fd.append('request_id', reqId);
    fd.append('async_upload', 'true');
    fd.append('external_id', 'director-' + vid);
    posting = true;
    r = await upFetch(key, '/upload', { method: 'POST', body: fd, headers: { 'Idempotency-Key': reqId } });
  } catch (e) {
    // قبل خروج الطلب (خطأ في الحجز أو التحضير): ما حُجز يتحرّر، والمعالج يقول «أعد» — لا «انرسل قبل» كاذبة عشر دقائق
    if (!posting) { await release().catch((er) => logErr('release', er)); throw e; }
    const code = String((e && e.cause && e.cause.code) || (e && e.code) || '');
    if (PRE_SEND.includes(code)) { await release(); return fail(res, 503, 'retry', { detail: code }); } // ما خرج الطلب: المحاولة الثانية آمنة
    return res.status(200).json({ ok: true, request: reqId, unsure: true, already, held: hold }); // ربّما وصل: الاستطلاع يحسم، وما لم يصل خلال المهلة يتحرّر
  }
  if (!r.ok && r.status !== 202) {
    // رفض صريح قبل البدء (4xx: حدّ الشهر، الباقة، صيغة): ما حُجز في هذا الطلب يتحرّر فتصحّ محاولة ثانية. أمّا 5xx (مهلة البوّابة بعد
    // الإرسال) و408/409 فقد يكون الطلب وصل وأُنشئ — وثائق الخدمة: لا تُعِد بعد مهلة — فلا تحرير: «غير متأكّد» والاستطلاع يحسم.
    if (r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 409) {
      await release();
      if (r.status === 402) await kvSetRaw(PAUSED, '1', PAUSED_TTL).catch((e) => logErr('paused', e)); // v-socpub-paused
      return fail(res, 502, r.status === 429 ? 'limit' : 'publish', { status: r.status, detail: cut(String(r.j.message || r.j.error || ''), 160) });
    }
    return res.status(200).json({ ok: true, request: reqId, unsure: true, already, held: hold });
  }
  // قبلته الخدمة صراحةً: غيابه عندها لاحقًا (نسيان) لا يحرّر حجوزه أبدًا
  const accepted = JSON.stringify({ at, id, v: vid, p: send, ok: 1 });
  await kvSetRaw(reqKey(reqId), accepted, SENT_TTL);
  await kvDel(PAUSED).catch((e) => logErr('paused', e)); // v-socpub-paused: قبلت = عادت
  const got = String(r.j.request_id || '');
  const request = REQ_RE.test(got) ? got : reqId;
  if (request !== reqId) {
    // الخدمة ردّت بمعرّفها: الحالة تُسأل به، فالحجز يشير إليه ولسجلّه الوقت نفسه
    await kvSetRaw(reqKey(request), accepted, SENT_TTL);
    for (const p of send) await kvSetRaw(sentKey(vid, p), request, SENT_TTL);
  }
  return res.status(200).json({ ok: true, request, already, held: hold });
}

async function status(res, body, key) {
  const reqId = String(body.request || '');
  if (!REQ_RE.test(reqId)) return fail(res, 400, 'bad_request');
  const r = await upStatus(key, reqId);
  // لا طلب بهذا المعرّف: في المهلة يُنتظر (قد يكون في الطريق)، وبعدها ما وصل أبدًا — اللوحة تقول ذلك والنشر التالي يرسله من جديد
  if (notFound(r)) return res.status(200).json((await lostReq(reqId)) ? { ok: true, state: 'fail', lost: true, results: [] } : { ok: true, state: 'wait', results: [] });
  if (!r.ok) return fail(res, 502, 'status', { status: r.status });
  await kvSetIfAbsent(seenKey(reqId), '1', SENT_TTL); // رأته الخدمة حيًّا: غيابه بعدها لا يحرّر
  return res.status(200).json(Object.assign({ ok: true }, statusOf(r.j)));
}

/* v-socpub-trace (المالك ٢٧ نوفمبر: «ماينشر على المواقع… افحص»): سبب الفشل كان يذهب للوحة وحدها، فالسجلّ فارغ ولا يُفحص النشر إلّا بلقطة
   شاشة. الآن كلّ ردّ للوحة يُسجَّل سطرًا: الإجراء والحالة والخطأ ونتيجة كلّ منصّة برمزها — بلا روابط ولا توكنات ولا نصّ المنشور. */
const clip = (v) => String(v == null ? '' : v).replace(/https?:\/\/\S+/g, '<url>').replace(/[\r\n]+/g, ' ').slice(0, 80);
/* v-socnet-hint: السطر يحمل رمز كلّ منصّة وحده — نصّ المنصّة (حتّى ١٠٠ حرف) كان يأكل الثمانين فتسقط رموز المنصّات التالية؛ النصّ في سطر [social-net] */
const whyCodes = (w) => { const o = {}; for (const [k, v] of Object.entries(w && typeof w === 'object' ? w : {})) o[k] = String(v == null ? '' : v).split(' ')[0]; return o; };
function traceLine(op, code, b) {
  const o = b && typeof b === 'object' ? b : {};
  const parts = ['op=' + clip(op), 'code=' + code, 'ok=' + !!o.ok];
  if (o.error) parts.push('error=' + clip(o.error), 'status=' + clip(o.status), 'detail=' + clip(o.detail));
  if (Array.isArray(o.on)) parts.push('on=' + o.on.join(','), 'reauth=' + (o.reauth || []).join(','), 'why=' + clip(JSON.stringify(whyCodes(o.whyBy))));
  if (o.request) parts.push('req=' + clip(o.request));
  if (Array.isArray(o.already) && o.already.length) parts.push('already=' + o.already.join(','));
  if (o.state) parts.push('state=' + clip(o.state));
  if (o.via) parts.push('via=' + clip(o.via)); // v-socpub-bridge: أيّ تخزين أخذ الملفّ
  if (o.note) parts.push('note=' + clip(o.note)); // v-socpub-note: أين وقف المتصفّح قبل أن يصل النشر
  if (Array.isArray(o.results)) parts.push('results=' + o.results.map((x) => clip(x.platform) + ':' + clip(x.state) + (x.error ? '(' + clip(x.error) + ')' : '')).join(','));
  return '[socpub] ' + parts.join(' ');
}
function traceRes(res, op) {
  let code = 200;
  const st = res.status, js = res.json;
  res.status = function (c) { code = c; return st.call(this, c); };
  res.json = function (b) {
    try { console.log(traceLine(op, code, b)); } catch (e) { require('./_swallow.js').swallow(e, 'socpub:trace'); } // السجلّ لا يكسر الردّ
    return js.call(this, b);
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  const direct = require('./social-direct.js'); // v-social-direct: النشر المباشر بلا وسيط — ساكت ما لم تُضبط مفاتيح Meta
  if (req.method === 'GET' && String((req.query && req.query.op) || '') === 'meta-cb' && direct.configured()) {
    try { return await direct.callback(req, res); } catch (e) { console.error('[social-publish] meta-cb: ' + String((e && e.message) || e).slice(0, 200)); return fail(res, 503, 'retry'); }
  }
  // v-social-net: رجوع LinkedIn ويوتيوب وتيك توك (‎/api/social-cb يُعاد كتابته إلى هنا)
  if (req.method === 'GET' && String((req.query && req.query.op) || '') === 'net-cb' && direct.net.any()) {
    try { return await direct.net.callback(req, res); } catch (e) { console.error('[social-publish] net-cb: ' + String((e && e.message) || e).slice(0, 200)); return fail(res, 503, 'retry'); }
  }
  if (req.method !== 'POST') return fail(res, 405, 'method');
  let body = req.body;
  if (!body || typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch (e) { body = {}; } }
  if (!body || typeof body !== 'object') body = {};
  req.body = body;
  const user = sessionUser(tokenOf(req));
  if (!user) return fail(res, 401, 'auth');
  const op = String((req.query && req.query.op) || body.op || '');
  /* v-bot-direct (المالك ٢ ديسمبر: «نعم» — البوت ينشر من ربط المالك المباشر بدل خدمة النشر): حساب البوت ينشر في حسابات المالك الموصولة مباشرة،
     بشرطين: اسمه اسم البوت، وهو في قائمة VIP (لا يدخلها إلّا المالك أو مفتاح المراقب) — فاسم البوت وحده لا يكفي لو حُذف حسابه وسجّله غيره.
     عمليّاته محصورة: رفع، نشر، حالة، الموصول، وسجلّ الحلقات. الربط وفكّه للمالك وحده، ولا طريق قديم (خدمة النشر) للبوت. */
  const bot = !isOwnerName(user) && lc(user) === BOT_USER && BOT_OPS.includes(op) && await require('./_vip.js').isVip(user).catch(() => false);
  if (!isOwnerName(user) && !bot) return fail(res, 403, 'owner_only');
  traceRes(res, op); // v-socpub-trace: كلّ ردّ للوحة يُسجَّل ملخّصًا — بلا رابط ولا مفتاح
  try {
    // v-socpub-note: اللوحة تبلّغ أين وقفت قبل الخادم (بلا نصّ، رفع ما اكتمل، إلغاء) — مرحلة ورمز، لا رابط ولا نصّ المنشور
    if (op === 'note') return res.status(200).json({ ok: true, note: String(body.stage || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 24) + ':' + clip(body.why) });
    if (op === 'target') return await target(res, body);
    if (op === 'bot-log') return await botLog(res, body);
    const key = bot ? '' : upKey();
    if (direct.active()) {
      // ردّ الطريق القديم يُلتقط بدل أن يُرسل، فيُضمّ إلى المباشر في ردّ واحد
      const cap = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; }, setHeader() {} });
      if (op === 'meta-connect' && direct.configured()) return await direct.connect(res, user);
      if (op === 'meta-page' && direct.configured()) return await direct.pickPage(res, body); // v-fb-page-pick: المالك وحده (البوت خارج BOT_OPS)
      if (op === 'net-connect') return await direct.net.connect(res, user, String(body.platform || '').toLowerCase());
      if (op === 'accounts') return await direct.accounts(res, key ? async () => { const r = cap(); await accounts(r, key); return r.body && r.body.ok ? r.body : null; } : null, { codes: bot });
      if (op === 'publish') {
        return await direct.publish(res, body, {
          captions, fileOf: (id) => kvGetRaw(fileKey(id)),
          upPublish: key ? (b) => publish(res, b, key) : null,
          upCapture: key ? async (b) => { const r = cap(); await publish(r, b, key); return r; } : null,
        });
      }
      if (op === 'status' && direct.isReq(body.request)) return await direct.status(res, body, { upStatus: key ? (r) => upStatus(key, r) : null, statusOf, fileOf: (id) => kvGetRaw(fileKey(id)) });
    }
    if (!key) return fail(res, 503, 'no_key');
    if (op === 'accounts') return await accounts(res, key);
    if (op === 'publish') return await publish(res, body, key);
    if (op === 'status') return await status(res, body, key);
    return fail(res, 400, 'bad_op');
  } catch (e) {
    console.error('[social-publish] ' + op + ': ' + String((e && e.message) || e).replace(/https?:\/\/\S+/g, '<url>').slice(0, 200));
    return fail(res, 503, 'retry');
  }
};
Object.assign(module.exports, { PLATFORMS, MAX_BYTES, FILE_TTL, GRACE_MS, LOST_MAX_MS, accountsOf, captions, statusOf, deadRow, xLen, threadsLen });
