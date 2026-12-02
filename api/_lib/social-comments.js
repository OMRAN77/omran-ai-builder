'use strict';
/* social-comments.js — الرد التلقائي على تعليقات فيسبوك وإنستغرام بالذكاء الاصطناعي (طلب المالك ٢ ديسمبر ٢٠٢٦:
   «يرد لحاله من غير ما أتحكّم فيه… على كل التواصل الاجتماعي المربوط»).

   التدفّق: Meta ترسل تعليقًا جديدًا ← نتحقّق من توقيعه ← يكتب الذكاء ردًّا قصيرًا بلغة التعليق ← ينشره بتوكن الصفحة المربوطة.
   - الويب هوك: ‎/api/webhook?src=meta-comments‎ — GET تحقّق بـMETA_COMMENTS_VERIFY_TOKEN، وPOST موقَّع بـMETA_APP_SECRET (بلا سرّ = رفض).
   - مفتاح الإيقاف: socc:state = off يُطفئ كلّ شيء فورًا (op comments مع action off).
   - السقف اليومي: COMMENT_REPLY_DAILY_CAP (افتراضي ٢٠٠) على عدد المسودّات — كلّ مسودّة استدعاء مدفوع.
   - ممنوع: الرد على أنفسنا، والرد على تعليق كتبناه نحن (حلقة)، والرد على التعليق نفسه مرّتين، والردّ على حسابات غير المربوطة.
   - ما يُسجَّل: آخر ١٠٠ سطر قصير (نصّ التعليق مقصوص، الردّ، الحالة). لا توكن ولا رابط ولا معرّف مستخدم.
   - ساعة الفحص والنشر: حدّ ٥ تعليقات لكلّ تسليم من Meta وإلّا تعدّت الدالّة سقفها؛ الباقي يُسجَّل «مؤجّل» لا يُنشر. */
const crypto = require('node:crypto');
const { kvGetRaw, kvSetRaw, kvSetIfAbsent, kvIncr, kvExpire, kvGetJSON, kvPutJSON } = require('./kv.js');

const STATE = 'socc:state';
const PERSONA = 'socc:persona';
const LOG = 'socc:log';
const LOG_MAX = 100;
const SEEN_TTL = 7 * 86400;
const OURS_TTL = 30 * 86400;
const DAY_TTL = 2 * 86400;
const MAX_PER_DELIVERY = 5;
const DRAFT_MODEL = 'claude-haiku-5-5';
const OR_MODEL = 'anthropic/claude-haiku-5.5';

const env = (k) => String(process.env[k] || '').trim();
const graph = () => 'https://graph.facebook.com/' + (env('META_GRAPH_VERSION') || 'v23.0');
const today = () => new Date().toISOString().slice(0, 10);
const cap = () => { const n = Math.trunc(Number(env('COMMENT_REPLY_DAILY_CAP'))); return n > 0 ? n : 200; };

const SYS = [
  'أنت ترد نيابةً عن صاحب الحساب على تعليق عام تحت منشوره في وسائل التواصل.',
  'القواعد: ردّ بلغة التعليق ولهجته (خليجي إذا كتب خليجي، فصحى إذا كتب فصيح، إنجليزي إذا كتب إنجليزي)، جملة أو جملتان قصيرتان، بودّ وبلا مبالغة.',
  'لا تعِد بشيء، ولا تذكر أسعارًا ولا روابط ولا بيانات شخصية، ولا تجادل ولا ترد على الإهانات.',
  'إذا كان التعليق إهانة أو سبامًا أو رابطًا مشبوهًا أو سؤالًا عن معلومات خاصة أو خلافًا قانونيًّا، أو لا يحتاج ردًّا أصلًا: اكتب بالضبط SKIP ولا شيء غيرها.',
  'إن سألك أحد هل أنت بوت، قل إنك ردّ آلي من فريق الحساب.',
].join('\n');

/* حدث تعليق جديد من جسم Meta: فيسبوك (feed/comment/add) وإنستغرام (comments). غير ذلك (إعجابات، تعديلات، منشورات) يُتجاهل. */
function events(payload) {
  const out = [];
  const object = String((payload && payload.object) || ''); /* نوع الجسم (page | instagram) على المستوى الأعلى لا على كلّ مدخل */
  const list = payload && Array.isArray(payload.entry) ? payload.entry : [];
  for (const e of list) {
    const acct = String((e && e.id) || '');
    const changes = e && Array.isArray(e.changes) ? e.changes : [];
    for (const ch of changes) {
      const v = (ch && ch.value) || {};
      let ev = null;
      if (object === 'page' && ch.field === 'feed' && v.item === 'comment' && v.verb === 'add') {
        ev = { p: 'facebook', id: v.comment_id, text: v.message, from: v.from && v.from.id, parent: v.parent_id };
      } else if (object === 'instagram' && ch.field === 'comments') {
        ev = { p: 'instagram', id: v.id, text: v.text, from: v.from && v.from.id, parent: v.parent_id };
      }
      if (ev && ev.id && ev.text) {
        out.push({ p: ev.p, acct, id: String(ev.id), text: String(ev.text).slice(0, 600), from: String(ev.from || ''), parent: String(ev.parent || '') });
      }
    }
  }
  return out;
}

/* التوقيع: HMAC-SHA256 على الجسم الخام بسرّ التطبيق (المقارنة بثابت الزمن). */
function verifySig(rawBody, header, secret) {
  try {
    const want = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const a = Buffer.from(String(header || '')), b = Buffer.from(want);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch (e) { return false; }
}

/* المسودّة: كلود الخفيف مباشرة، وإن غاب مفتاحه فعبر الوسيط. undefined = لا مفتاح؛ 'SKIP' = لا ردّ. */
async function draft(text, persona) {
  const sys = SYS + (persona ? '\nعن الحساب: ' + persona : '');
  const key = env('ANTHROPIC_API_KEY');
  if (key) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env('COMMENT_REPLY_MODEL') || DRAFT_MODEL, max_tokens: 200, system: sys, messages: [{ role: 'user', content: text }] }),
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) throw new Error('draft ' + r.status);
    const j = await r.json().catch(() => null);
    const t = j && Array.isArray(j.content) && j.content[0] && j.content[0].text;
    return typeof t === 'string' ? t.trim() : '';
  }
  const or = env('OPENROUTER_API_KEY');
  if (or) {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + or, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: OR_MODEL, max_tokens: 200, messages: [{ role: 'system', content: sys }, { role: 'user', content: text }] }),
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) throw new Error('draft ' + r.status);
    const j = await r.json().catch(() => null);
    const t = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    return typeof t === 'string' ? t.trim() : '';
  }
  return undefined;
}

/* النشر: فيسبوك ردّ على التعليق بـ/comments، وإنستغرام بـ/replies — بتوكن الصفحة المربوطة. يرجّع معرّف الردّ. */
async function post(p, commentId, message, token) {
  const path = p === 'instagram' ? '/replies' : '/comments';
  const r = await fetch(graph() + '/' + encodeURIComponent(commentId) + path, {
    method: 'POST', body: new URLSearchParams({ message, access_token: token }), signal: AbortSignal.timeout(10000),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.error || !j.id) throw new Error('post ' + ((j && j.error && j.error.code) || r.status));
  return String(j.id);
}

async function record(entry) {
  const arr = (await kvGetJSON(LOG)) || [];
  arr.push(entry);
  await kvPutJSON(LOG, arr.slice(-LOG_MAX));
}

const short = (s, n) => String(s || '').replace(/\s+/g, ' ').slice(0, n);

/* معالجة تسليم واحد: تعليقات بالتسلسل (السجلّ والسقف لا يتسابقان). كلّ نتيجة تُسجَّل، ولا شيء يرمي إلى Meta. */
async function run(evs, creds) {
  const on = (await kvGetRaw(STATE)) !== 'off';
  const persona = (await kvGetRaw(PERSONA)) || '';
  for (const ev of evs) {
    const base = { t: new Date().toISOString(), p: ev.p, c: short(ev.text, 80), r: '' };
    if (!on) { await record(Object.assign(base, { s: 'off' })); continue; }
    const own = ev.p === 'facebook' ? creds.page : creds.ig;
    if (!own || ev.acct !== String(own)) { await record(Object.assign(base, { s: 'acct' })); continue; }
    if (ev.from && (ev.from === String(creds.page) || ev.from === String(creds.ig))) continue; // تعليقنا نحن
    if (!(await kvSetIfAbsent('socc:seen:' + ev.id, '1', SEEN_TTL))) continue; // تسليم مكرّر
    if (ev.parent && (await kvGetRaw('socc:ours:' + ev.parent))) { await record(Object.assign(base, { s: 'loop' })); continue; }
    const n = await kvIncr('socc:day:' + today());
    if (n === 1) await kvExpire('socc:day:' + today(), DAY_TTL);
    if (n > cap()) { await record(Object.assign(base, { s: 'cap' })); continue; }
    let text;
    try { text = await draft(ev.text, persona); } catch (e) { await record(Object.assign(base, { s: 'err', e: 'draft' })); console.error('[social-comments] draft: ' + String((e && e.message) || e).slice(0, 120)); continue; }
    if (text === undefined) { await record(Object.assign(base, { s: 'nokey' })); continue; }
    if (!text || /\bSKIP\b/.test(text)) { await record(Object.assign(base, { s: 'skip' })); continue; }
    const reply = text.slice(0, 400);
    try {
      const rid = await post(ev.p, ev.id, reply, creds.token);
      await kvSetRaw('socc:ours:' + rid, '1', OURS_TTL);
      await record(Object.assign(base, { s: 'ok', r: short(reply, 160) }));
    } catch (e) {
      await record(Object.assign(base, { s: 'err', e: 'post' }));
      console.error('[social-comments] post: ' + String((e && e.message) || e).slice(0, 120));
    }
  }
}

/* نقطة الويب هوك. rawBody = قارئ الجسم الخام من webhook.js (التوقيع يحتاج البايتات كما وصلت). */
async function hook(req, res, rawBody) {
  if (req.method === 'GET') {
    const q = req.query || {};
    const vt = env('META_COMMENTS_VERIFY_TOKEN');
    if (vt && q['hub.mode'] === 'subscribe' && q['hub.verify_token'] === vt) { res.status(200).end(String(q['hub.challenge'] || '')); return; }
    res.status(403).end('forbidden');
    return;
  }
  if (req.method !== 'POST') { res.status(405).end('Method Not Allowed'); return; }
  const secret = env('META_APP_SECRET');
  if (!secret) { res.status(503).json({ error: 'META_APP_SECRET missing' }); return; }
  let evs;
  try {
    const buf = await rawBody(req);
    if (!verifySig(buf, req.headers['x-hub-signature-256'], secret)) { res.status(401).json({ error: 'bad signature' }); return; }
    evs = events(JSON.parse(buf.toString('utf8')));
  } catch (e) { res.status(400).json({ error: 'bad payload' }); return; }
  try {
    const creds = await require('./social-direct.js').creds();
    if (creds && evs.length) {
      if (evs.length > MAX_PER_DELIVERY) await record({ t: new Date().toISOString(), p: '-', c: '', r: '', s: 'late', n: evs.length - MAX_PER_DELIVERY });
      await run(evs.slice(0, MAX_PER_DELIVERY), creds);
    }
  } catch (e) { console.error('[social-comments] ' + String((e && e.message) || e).slice(0, 160)); }
  res.status(200).json({ received: true }); // Meta تعيد الإرسال عند غير 200 — الأخطاء أعلاه مسجَّلة لا تُعاد
}

/* أوامر المالك (تمرّ بالبوابة نفسها في social-publish: مالك فقط). */
async function owner(res, body) {
  const act = String(body.action || 'status');
  if (act === 'on' || act === 'off') { await kvSetRaw(STATE, act); return res.status(200).json({ ok: true, on: act === 'on' }); }
  if (act === 'persona') { const t = short(body.text, 300); await kvSetRaw(PERSONA, t); return res.status(200).json({ ok: true, persona: t }); }
  if (act === 'log') return res.status(200).json({ ok: true, log: ((await kvGetJSON(LOG)) || []).slice(-LOG_MAX) });
  if (act === 'subscribe') {
    const creds = await require('./social-direct.js').creds();
    if (!creds || !creds.page || !creds.token) return res.status(409).json({ ok: false, error: 'no_page' });
    const r = await fetch(graph() + '/' + encodeURIComponent(creds.page) + '/subscribed_apps', {
      method: 'POST', body: new URLSearchParams({ subscribed_fields: 'feed', access_token: creds.token }), signal: AbortSignal.timeout(10000),
    });
    const j = await r.json().catch(() => null);
    return res.status(r.ok && j && j.success ? 200 : 502).json({ ok: !!(r.ok && j && j.success), error: r.ok ? undefined : 'graph ' + r.status });
  }
  const on = (await kvGetRaw(STATE)) !== 'off';
  const used = Number((await kvGetRaw('socc:day:' + today())) || 0);
  return res.status(200).json({ ok: true, on, persona: (await kvGetRaw(PERSONA)) || '', today: used, cap: cap() });
}

module.exports = { hook, owner, events, verifySig, draft, post, cap };
