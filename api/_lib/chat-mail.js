'use strict';
/* v-chat-mail (أمر المالك ٤ نوفمبر: «اريد الدردشه الي في التطبيق تتحول كله على الايميل لكي اطور التطبيق من المستخدمين»):
   كلّ دور في المحادثة الرئيسيّة لغير المالك (كلامه + ردّ التطبيق + الخطأ إن وقع) يُحفظ في قائمة يومه (توقيت الإمارات) في KV،
   ويصل المالك إيميل واحد في اليوم بمحادثات الأمس كلّها مجمّعة بالمستخدم — من جرد البريد (email-sweep، Vercel Cron ٧:٢٣ الإمارات).
   - لماذا يوميّ لا رسالة لكلّ دور: Resend المجّانيّ ١٠٠ رسالة في اليوم، ومنها رموز الدخول وإشعار الحساب الجديد؛ رسالة لكلّ دور
     تستنفدها فيتوقّف دخول المستخدمين.
   - الخصوصيّة: لا صور (علامة «صورة مرفقة» فقط)، المفاتيح وأرقام البطاقات تُحذف قبل الحفظ، النصّ مقصوص، والقائمة تُحذف بعد
     الإرسال وتنتهي وحدها بعد ٤ أيّام إن فشل. الزائر باسم مستعار من بصمة معرّفه لا بالمعرّف نفسه.
   - يعمل فقط بوجود OWNER_NOTIFY_EMAIL وRESEND_API_KEY (بدونهما لا يُحفظ شيء)، وCHAT_MAIL=off يطفئه. لا سرّ يُقرأ في نطاق الوحدة. */
const crypto = require('crypto');

const DAY_PREFIX = 'db/chat-mail/day/';
const DROP_PREFIX = 'db/chat-mail/drop/';
const USER_MAX = 6000;      // كلام المستخدم مع ما ألصقه: مواصفات ٤ ك.ب (luki، ٤ نوفمبر) تصل كاملة — v-inbox-own-words
const REPLY_MAX = 1200;     // ردّ التطبيق: ما يكفي للحكم على جودته
const ERR_MAX = 240;
const DAY_MAX = 1000;       // سقف أدوار اليوم (سعة Redis محدودة — v-redis-capacity)؛ الزائد يُعدّ ولا يُحفظ
const TTL_S = 4 * 86400;
const LOOKBACK_DAYS = 3;    // الجرد يرسل الأمس وما فشل قبله
const UAE_MS = 4 * 3600000;

const _seam = { waitUntil: null }; // للاختبارات وحدها

function uaeDay(ms) { return new Date(ms + UAE_MS).toISOString().slice(0, 10); }
function uaeClock(ms) { return new Date(ms + UAE_MS).toISOString().slice(11, 16); }

function luhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = digits.charCodeAt(digits.length - 1 - i) - 48;
    if (i % 2) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}
const CARD_RE = /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g;
const EXTRA_KEY_RE = /\b(?:sk-or-[A-Za-z0-9_-]{16,}|sk-ant-[A-Za-z0-9_-]{16,}|xox[abprs]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/g;

/** نصّ آمن للحفظ: بلا مفاتيح ولا أرقام بطاقات ولا محارف تحكّم، مقصوص إلى max. */
function scrub(text, max) {
  let s = String(text == null ? '' : text);
  s = require('./_msgs.js').redactSecrets(s);
  s = s.replace(EXTRA_KEY_RE, '[مفتاح محذوف]');
  s = s.replace(CARD_RE, (m) => { const d = m.replace(/\D/g, ''); return d.length >= 13 && luhn(d) ? '[رقم بطاقة محذوف]' : m; });
  s = s.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (s.length > max) { const cut = s.slice(0, max); s = (typeof cut.toWellFormed === 'function' ? cut.toWellFormed() : cut) + '…'; }
  return s;
}

/* v-chat-mail-files (المالك ٥ ديسمبر، بعد مراجعة محادثات يوم: «الي اريده تظيف موضوع الملفات الي يضيفها المستخدم»):
   الإيميل كان يقول «صورة مرفقة» وحدها، ونصّ الملفّ النصّيّ مدفون داخل كلام المستخدم بلا سطر يقول أيّ ملفّات أُرفقت. الآن سطر لكلّ دور:
   اسم كلّ ملفّ ونوعه وحجمه — من الدور نفسه كما وصل الخادم:
   - الصور: كتل image (نوعها وحجمها كما أُرسلت)، واسمها من سطر العميل «[مرفقات: …]» إن وُجد.
   - الملفّات النصّيّة (PDF، Word، جداول، كود، نصّ ملصوق): كتل «📄 الاسم:» التي يلصقها العميل في نصّ الدور، وحجمها حجم نصّها المستخرج.
   - ما سمّاه سطر العميل ولم يصل له كتلة (فيديو مثلًا): باسمه وحده.
   الصورة نفسها لا تُحفظ ولا تُرسل (وعد سياسة الخصوصيّة) — الاسم والنوع والحجم فقط، والاسم يمرّ بالتعقيم نفسه. */
const FILES_MAX = 8;        // ملفّات الدور المعروضة؛ الزائد يُعدّ
const FNAME_MAX = 60;
const FILE_NOTE_RE = /\[(?:مرفقات|attachments?)\s*:\s*([^\]\n]{1,600})\]/i;
const FILE_BLOCK_RE = /(?:^|\n)📄 ([^\n]{1,200}):\n```\n([\s\S]*?)\n```/g;
const SIZED_NAME_RE = /·\s*[\d.,]+\s*(?:B|KB|MB)\s*$/i; // «كود ملصوق · 4 KB»: الاسم يحمل حجمه
function fileName(s) { return scrub(String(s == null ? '' : s).replace(/\s+/g, ' '), FNAME_MAX); }
function imageBytes(b) {
  const src = (b && b.source) || {};
  const data = typeof src.data === 'string' ? src.data : '';
  return data ? Math.floor(data.length * 3 / 4) : 0;
}
/** ملفّات دور المستخدم: [{ k: 'img'|'doc'|'file', n: الاسم, b: الحجم بالبايت, m: نوع الصورة }] ومعها more للزائد عن السقف. لا يرمي أبدًا. */
function filesOf(msg) {
  const out = [];
  try {
    const c = msg && msg.content;
    const blocks = Array.isArray(c) ? c : [];
    const text = typeof c === 'string' ? c : blocks.filter((b) => b && b.type === 'text').map((b) => String(b.text || '')).join('\n');
    const docs = [];
    FILE_BLOCK_RE.lastIndex = 0;
    let m;
    while ((m = FILE_BLOCK_RE.exec(text)) && docs.length < 64) {
      const n = fileName(m[1]);
      docs.push(SIZED_NAME_RE.test(n) ? { k: 'doc', n } : { k: 'doc', n, b: Buffer.byteLength(m[2], 'utf8') });
    }
    const note = FILE_NOTE_RE.exec(text);
    const taken = new Set(docs.map((d) => d.n));
    const named = (note ? note[1].split(/\s*[,،]\s*/) : []).map(fileName).filter((n) => n && !taken.has(n));
    const imgs = blocks.filter((b) => b && b.type === 'image');
    imgs.forEach((b, i) => {
      const it = { k: 'img', n: named[i] || '' };
      const bytes = imageBytes(b);
      if (bytes) it.b = bytes;
      const mime = String((b.source && b.source.media_type) || '').toLowerCase();
      if (/^image\/[a-z0-9.+-]{1,20}$/.test(mime)) it.m = mime.slice(6);
      out.push(it);
    });
    for (const d of docs) out.push(d);
    for (const n of named.slice(imgs.length)) out.push({ k: 'file', n });
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/chat-mail:files'); /* guard-ok — دور بشكل غريب: بلا سطر ملفّات، والمحادثة تُحفظ كما كانت */ }
  const list = out.slice(0, FILES_MAX);
  if (out.length > FILES_MAX) list.more = out.length - FILES_MAX;
  return list;
}
/** ما يُحفظ من القائمة: الحقول المعروفة وحدها، مقصوصة — لا يثق بشكل ما يصله. */
function cleanFiles(files) {
  if (!Array.isArray(files) || !files.length) return null;
  const list = files.slice(0, FILES_MAX).map((f) => {
    const x = f || {};
    const it = { k: x.k === 'img' || x.k === 'doc' ? x.k : 'file', n: fileName(x.n) };
    const b = Math.floor(Number(x.b));
    if (Number.isFinite(b) && b > 0) it.b = b;
    if (it.k === 'img' && /^[a-z0-9.+-]{1,20}$/.test(String(x.m || ''))) it.m = String(x.m);
    return it;
  });
  const more = Math.floor(Number(files.more)) || 0;
  return { list, more: Math.max(0, more) + Math.max(0, files.length - FILES_MAX) };
}
function sizeText(b) {
  const n = Number(b) || 0;
  if (n <= 0) return '';
  if (n < 1024) return n + ' B';
  if (n < 1048576) return Math.round(n / 1024) + ' KB';
  return (n / 1048576).toFixed(1) + ' MB';
}
/** ملفّات الدور في الإيميل: سطر لكلّ ملفّ، والاسم آخر السطر في عنصره (dir=auto) — اسم لاتينيّ وسط سطر عربيّ يقلب ترتيبه. */
function filesLine(f, more, esc) {
  const name = (n) => (n ? ': <span dir="auto">' + esc(n) + '</span>' : '');
  const one = (x) => {
    if (x.k === 'img') {
      const bits = [x.m ? String(x.m).toUpperCase() : '', sizeText(x.b)].filter(Boolean).join(' · ');
      return '🖼 صورة' + (bits ? ' (' + esc(bits) + ')' : '') + name(x.n);
    }
    if (x.k === 'doc') return '📄 ملفّ نصّيّ' + (x.b ? ' (نصّه ' + esc(sizeText(x.b)) + ')' : '') + name(x.n);
    return '📎 ملفّ' + name(x.n);
  };
  return f.map((x) => '<div>' + one(x) + '</div>').join('') + (more > 0 ? '<div>و' + more + ' غيرها</div>' : '');
}

function enabled(env) {
  const e = env || process.env;
  if (String(e.CHAT_MAIL || '').trim().toLowerCase() === 'off') return false;
  return !!(String(e.OWNER_NOTIFY_EMAIL || '').trim() && e.RESEND_API_KEY);
}
function isOwnerUser(user) { try { return require('./_owner.js').isOwnerName(user); } catch (e) { return false; } } // guard-ok — بلا ملفّ المالك: ليس مالكًا
function guestAlias(guestId) {
  const g = String(guestId || '').trim();
  return g ? 'زائر-' + crypto.createHash('sha256').update(g).digest('hex').slice(0, 6) : '';
}

/** يحفظ دورًا واحدًا. لا يرمي أبدًا. args: { user, guestId, prov, text, reply, error, image, files, country } — files من filesOf */
async function noteTurn(args, opts) {
  const a = args || {};
  const o = opts || {};
  try {
    if (!enabled(o.env)) return 'off';
    const user = String(a.user || '').trim();
    if (user && isOwnerUser(user)) return 'owner';
    const who = user ? user.slice(0, 40) : guestAlias(a.guestId);
    if (!who) return 'skip';
    const q = scrub(a.text, USER_MAX);
    const files = cleanFiles(a.files); // v-chat-mail-files
    if (!q && !a.image && !files) return 'skip';
    const now = typeof o.now === 'number' ? o.now : Date.now();
    const item = { t: now, u: who, q };
    if (files) { item.f = files.list; if (files.more) item.fm = files.more; }
    if (!user) item.g = 1;
    if (a.prov) item.p = String(a.prov).slice(0, 20);
    const reply = scrub(a.reply, REPLY_MAX);
    if (reply) item.a = reply;
    if (a.error) item.e = scrub(typeof a.error === 'string' ? a.error : JSON.stringify(a.error), ERR_MAX);
    if (a.image) item.i = 1;
    const cc = String(a.country || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(cc)) item.c = cc;
    const kv = o.kv || require('./kv.js');
    const key = DAY_PREFIX + uaeDay(now);
    const r = await kv.kvPipeline([['RPUSH', key, JSON.stringify(item)], ['LTRIM', key, '0', String(DAY_MAX - 1)], ['EXPIRE', key, String(TTL_S)]]);
    if (Number(r && r[0]) > DAY_MAX) {
      const dk = DROP_PREFIX + uaeDay(now);
      await kv.kvPipeline([['INCR', dk], ['EXPIRE', dk, String(TTL_S)]]);
      return 'capped';
    }
    return 'saved';
  } catch (e) {
    try { require('./log-error.js').logError('chat-mail:note', e); } catch (e2) { typeof require === 'function' && require('./_swallow.js').swallow(e2, '_lib/chat-mail:93'); /* guard-ok — فشل التسجيل لا يوقف المحادثة */ }
    return 'error';
  }
}

/** من chat.js عند نهاية الردّ: الحفظ يكمل بعد الردّ بـwaitUntil المنصّة ولا يؤخّره. */
function noteTurnLater(args) {
  try { require('./owner-live.js').turnLater(args); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/chat-mail:live'); /* guard-ok — v-owner-live: الإشعار الفوريّ مستقلّ عن الإيميل اليوميّ، وفشله لا يمسّه */ }
  const job = noteTurn(args);
  try {
    const w = _seam.waitUntil || require('./signup-notify.js').platformWaitUntil();
    if (w) w(job);
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/chat-mail:104'); /* guard-ok — بلا سياق طلب يكمل الوعد وحده */ }
  return job;
}

function buildMail(day, items, dropped, esc) {
  const users = new Map();
  for (const x of items) {
    if (!users.has(x.u)) users.set(x.u, []);
    users.get(x.u).push(x);
  }
  const guests = Array.from(users.values()).filter((l) => l[0].g).length;
  /* v-chat-mail-files: عدد ملفّات الدور — قائمته إن حُفظت، وإلّا علامة الصورة القديمة (أدوار حُفظت قبل هذا التغيير) */
  const fileCount = (x) => (Array.isArray(x.f) && x.f.length ? x.f.length + (Number(x.fm) || 0) : (x.i ? 1 : 0));
  const filesOfList = (l) => l.reduce((n, x) => n + fileCount(x), 0);
  const allFiles = filesOfList(items);
  const box = 'margin:8px 0;padding:8px 10px;background:#f6f7f9;border-radius:8px';
  const parts = [];
  parts.push('<div dir="rtl" style="font-family:sans-serif;max-width:760px;margin:0 auto;font-size:14px;line-height:1.6">');
  parts.push('<h2 style="margin:0 0 6px">محادثات المستخدمين — ' + esc(day) + '</h2>');
  parts.push('<p style="margin:0 0 12px;color:#666">الرسائل: ' + items.length + ' · المستخدمون: ' + users.size + ' (مسجّل: ' + (users.size - guests) + ' · زائر: ' + guests + ')'
    + (allFiles > 0 ? ' · الملفّات المرفقة: ' + allFiles : '')
    + (dropped > 0 ? ' · لم تُحفظ بعد سقف اليوم (' + DAY_MAX + '): ' + dropped : '') + ' · التوقيت توقيت الإمارات.</p>');
  parts.push('<table style="border-collapse:collapse;margin:0 0 16px">'
    + Array.from(users.entries()).map(([u, l]) => '<tr><td style="padding:3px 10px;border-bottom:1px solid #eee"><b dir="auto">' + esc(u) + '</b></td><td style="padding:3px 10px;border-bottom:1px solid #eee;color:#666">'
      + 'الرسائل: ' + l.length + (filesOfList(l) ? ' · 📎 الملفّات: ' + filesOfList(l) : '') + (l.some((x) => x.e) ? ' · ⚠️ خطأ' : '') + '</td></tr>').join('') + '</table>');
  for (const [u, l] of users) {
    parts.push('<h3 style="margin:18px 0 4px;padding-top:10px;border-top:2px solid #ddd"><span dir="auto">' + esc(u) + '</span>' + (l[0].c ? ' <span style="color:#888;font-weight:normal;font-size:13px">· ' + esc(l[0].c) + '</span>' : '') + '</h3>');
    for (const x of l) {
      parts.push('<div style="' + box + '">'
        + '<div style="color:#888;font-size:12px">' + esc(uaeClock(Number(x.t) || 0)) + (x.p ? ' · ' + esc(x.p) : '') + (x.i && !(Array.isArray(x.f) && x.f.length) ? ' · صورة مرفقة' : '') + '</div>'
        + (Array.isArray(x.f) && x.f.length ? '<div style="margin-top:4px;font-size:12.5px;color:#345"><b>📎 الملفّات المرفقة (' + fileCount(x) + '):</b>' + filesLine(x.f, Number(x.fm) || 0, esc) + '</div>' : '')
        + '<div style="margin-top:4px"><b>المستخدم:</b></div><div dir="auto" style="white-space:pre-wrap">' + esc(x.q || '') + '</div>' // نصّ إنجليزيّ في سطر عربيّ يُقلب ترتيبه — سطره وحده بـdir=auto
        + (x.a ? '<div style="margin-top:6px"><b>التطبيق:</b></div><div dir="auto" style="white-space:pre-wrap;color:#333">' + esc(x.a) + '</div>' : '')
        + (x.e ? '<div dir="auto" style="margin-top:6px;color:#a33">⚠️ ' + esc(x.e) + '</div>' : '')
        + '</div>');
    }
  }
  parts.push('</div>');
  return parts.join('');
}

/** الإيميل اليوميّ: أيّام الأمس وما قبله (حتّى ٣) التي فيها محادثات، رسالة لكلّ يوم، والقائمة تُحذف بعد الإرسال الناجح. يُنادى من email-sweep. */
async function dailyDigest(opts) {
  const o = opts || {};
  const env = o.env || process.env;
  const to = String(env.OWNER_NOTIFY_EMAIL || '').trim();
  if (!to || !env.RESEND_API_KEY) return { sent: 0, reason: 'off' };
  const kv = o.kv || require('./kv.js');
  const now = typeof o.now === 'number' ? o.now : Date.now();
  const days = [];
  for (let d = LOOKBACK_DAYS; d >= 1; d--) days.push(uaeDay(now - d * 86400000));
  const got = await kv.kvPipeline(days.flatMap((day) => [['LRANGE', DAY_PREFIX + day, '0', '-1'], ['GET', DROP_PREFIX + day]]));
  const auth = require('./auth.js');
  const send = o.sendMail || auth.sendMail;
  const esc = (s) => auth.escapeHtml(String(s == null ? '' : s));
  const out = { sent: 0, days: [] };
  for (let i = 0; i < days.length; i++) {
    const raw = Array.isArray(got && got[i * 2]) ? got[i * 2] : [];
    const items = raw.map((s) => { try { return JSON.parse(s); } catch (e) { return null; } }).filter((x) => x && x.u); // guard-ok — سطر تالف يُتخطّى
    if (!items.length) continue;
    const dropped = Number(got && got[i * 2 + 1]) || 0;
    const users = new Set(items.map((x) => x.u)).size;
    const subject = ('محادثات المستخدمين ' + days[i] + ' — الرسائل: ' + items.length + ' · المستخدمون: ' + users).slice(0, 120);
    const ok = await send(to, subject, buildMail(days[i], items, dropped, esc));
    if (ok) {
      await kv.kvPipeline([['DEL', DAY_PREFIX + days[i]], ['DEL', DROP_PREFIX + days[i]]]);
      out.sent++;
    }
    out.days.push({ day: days[i], count: items.length, users, ok: !!ok });
  }
  if (!out.days.length) out.reason = 'empty';
  return out;
}

module.exports = { noteTurn, noteTurnLater, dailyDigest, scrub, guestAlias, uaeDay, buildMail, enabled, filesOf, FILES_MAX, _seam, DAY_PREFIX, DROP_PREFIX, DAY_MAX, USER_MAX, REPLY_MAX, TTL_S };
