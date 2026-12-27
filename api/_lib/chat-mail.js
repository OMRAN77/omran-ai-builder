'use strict';
/* v-chat-mail (أمر المالك ٤ نوفمبر: «اريد الدردشه الي في التطبيق تتحول كله على الايميل لكي اطور التطبيق من المستخدمين»):
   كلّ دور في المحادثة الرئيسيّة لغير المالك (كلامه + ردّ التطبيق + الخطأ إن وقع) يُحفظ في قائمة يومه (توقيت الإمارات) في KV،
   ويصل المالك إيميل واحد في اليوم بمحادثات الأمس كلّها مجمّعة بالمستخدم — من جرد البريد (email-sweep، Vercel Cron ٧:٢٣ الإمارات).
   - لماذا يوميّ لا رسالة لكلّ دور: Resend المجّانيّ ١٠٠ رسالة في اليوم، ومنها رموز الدخول وإشعار الحساب الجديد؛ رسالة لكلّ دور
     تستنفدها فيتوقّف دخول المستخدمين.
   - الخصوصيّة: الصور بإذن المستخدم وحده ومصغّرةً (v-chat-mail-img أدناه؛ بلا إذنه اسمها ونوعها وحجمها فقط)، المفاتيح وأرقام البطاقات تُحذف قبل الحفظ، النصّ مقصوص، والقائمة تُحذف بعد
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
/* سطر العميل «[<imagesAttachedNote بلغة الواجهة>: …]» — الـ١٤ لغة (المراجعة العدائيّة: بغير العربيّة والإنجليزيّة كانت الصور بلا أسماء).
   tests/chat-mail.test.cjs يطابقها بملفّات اللغات. */
const FILE_NOTE_RE = /\[(?:مرفقات|attachments?|সংযুক্তি|adjuntos|mga attachment|pièces jointes|संलग्नक|संलग्नकहरू|lampiran|അറ്റാച്ച്മെന്റുകൾ|вложения|ekler|منسلکات|附件)\s*:\s*([^\]\n]{1,600})\]/gi;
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
    const note = Array.from(text.matchAll(FILE_NOTE_RE)).pop(); // سطر العميل آخر النصّ: الأخير لا الأوّل (المراجعة الثانية)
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
function filesLine(f, more, esc, pics) {
  const name = (n) => (n ? ': <span dir="auto">' + esc(n) + '</span>' : '');
  /* v-chat-mail-img: الصورة نفسها تحت سطرها — مضمّنة في الإيميل (cid)، أو سبب غيابها إن حُفظت ولم تُرفق */
  const pic = (x) => {
    if (x.k !== 'img' || !IMG_ID_RE.test(String(x.t || ''))) return '';
    const cid = pics && pics.cid && pics.cid.get(x.t);
    if (cid) return '<div style="margin:4px 0 8px"><img src="cid:' + esc(cid) + '" alt="" width="320" style="max-width:100%;height:auto;border:1px solid #ddd;border-radius:6px"></div>';
    const why = pics && pics.failed ? FAIL_TEXT[pics.failed] || FAIL_TEXT.send
      : (pics && pics.bad && pics.bad.has(x.t) ? 'تعذّر تصغير هذه الصورة (لا تُفكّ أو أكبر من الحدّ)' : 'الصورة لم تعد محفوظة');
    return '<div style="color:#a33">(' + why + ')</div>';
  };
  const one = (x) => {
    if (x.k === 'img') {
      const bits = [x.m ? String(x.m).toUpperCase() : '', sizeText(x.b)].filter(Boolean).join(' · ');
      return '🖼 صورة' + (bits ? ' (' + esc(bits) + ')' : '') + name(x.n);
    }
    if (x.k === 'doc') return '📄 ملفّ نصّيّ' + (x.b ? ' (نصّه ' + esc(sizeText(x.b)) + ')' : '') + name(x.n);
    return '📎 ملفّ' + name(x.n);
  };
  return f.map((x) => '<div>' + one(x) + '</div>' + pic(x)).join('') + (more > 0 ? '<div>و' + more + ' غيرها</div>' : '');
}

/* v-chat-mail-img (المالك ٥ ديسمبر: «حط الصور عشان افهم الاخطاء»): صورة الدور نفسها تصل الإيميل مصغّرةً — بثلاثة قيود:
   - من: صورة أرفقها صاحب حساب بنفسه (العميل يرسل userImg=1، لا لصورة ذاكرة المحادثة أو لقطة الإرشاد)، ولطلب خُدم فعلًا (chat.js: usage.allowed).
     بلا تنبيه في التطبيق (المالك ٥ ديسمبر: «شيل التنبيه وزرّ موافق… خلها صوره عاديه نفس الارفاق»)؛ الإفصاح في سياسة الخصوصيّة.
   - المكان: مصغّرة JPEG في Redis تحت مفتاح خاصّ لا يخدمه أيّ مسار (ليست /i/<id> العامّ)، تنتهي وحدها بعد ٤ أيّام،
     وتُحذف بعد الإرسال الناجح ومع حذف الحساب (forgetUser). تصل المالك مضمّنةً في الإيميل نفسه (cid) لا رابطًا.
   - السعة (Redis ٢٥٦ م.ب مشتركة): ٣ صور للرسالة و٦ للمستخدم و٤٠ لليوم، وكلّ مصغّرة ≤ ٢٤٠ ألف حرف base64 (~١٨٠ ك.ب JPEG) —
     يوم كامل ≤ ٩٫٦ م.ب في Redis؛ الزائد يُعدّ (iq في الدور) ولا يُحفظ.
   المراجعة العدائيّة (٥ ديسمبر) أثبتت وأُصلح: WebP بلا سقف بكسلات (٤٠ بايت تعلن ١٦٠٠٠×١٦٠٠٠ = ٢٫٨ غ.ب ذاكرة) → سقف ٢٠ م.ب من رأس الملفّ
   قبل الفكّ؛ النصّ كان يُحفظ بعد المصغّرات فيضيع إن مات المثيل → الدور أوّلًا ثمّ المصغّرات؛ طلب مرفوض (زائر بلا حصّة) كان يملأ
   سقف اليوم → صور الطلب المخدوم وحده وحصّة لكلّ مستخدم؛ الشفّاف ≥١٤٤٠ بكسل كان أسود → التسطيح قبل التصغير؛ عطب قراءة عابر كان
   يحذف صور اليوم → اليوم يُؤجَّل لجرد الغد. */
const IMG_PREFIX = 'db/chat-mail/img/';       // <اليوم>/<المعرّف> ← JPEG base64، أو «!» لصورة تعذّر تصغيرها
const IMG_COUNT_PREFIX = 'db/chat-mail/imgn/'; // عدّاد صور اليوم (المحجوزة)
const IMG_USER_PREFIX = 'db/chat-mail/imgu/';  // <اليوم>/<بصمة المستخدم> ← عدّاد حصّته
const IMG_PER_TURN = 3;
const IMG_USER_MAX = 6;
const IMG_DAY_MAX = 40;
const THUMB_STEPS = [[960, 68], [640, 58]];   // الضلع الأطول والجودة؛ الثانية إن كبرت الأولى
const THUMB_B64_MAX = 240000;                 // ~١٨٠ ك.ب
const SRC_B64_MAX = 8 * 1024 * 1024;          // أكبر من حدّ الطلب نفسه — لا يُفكّ
const SRC_MAX_PIXELS = 20e6;                  // سقف image-diff.decodeImage نفسه لـPNG/JPEG، ويُطبَّق على WebP من رأسه
const MAIL_IMG_B64_MAX = 12 * 1024 * 1024;    // مجموع مرفقات الإيميل الواحد
const MAIL_IMG_TIMEOUT_MS = 30000;            // رفع الإيميل بالصور (≤٩٫٦ م.ب)؛ الجرد كلّه ضمن مهلة email-sweep
const FORGET_DAYS = 5;                        // اليوم و٤ قبله: كلّ ما قد يبقى حيًّا بعمر ٤ أيّام
const THUMB_BAD = '!';
const IMG_ID_RE = /^[a-f0-9]{16}$/;
const B64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
const FAIL_TEXT = { send: 'تعذّر إرفاق الصور بهذا الإيميل', read: 'تعذّر قراءة الصور من المخزن' };

/** أبعاد WebP من رأسه (VP8X / VP8 / VP8L) دون فكّه: { w, h } أو null لرأس لا يُعرف. */
function webpSize(buf) {
  if (!buf || buf.length < 30 || buf.toString('latin1', 0, 4) !== 'RIFF' || buf.toString('latin1', 8, 12) !== 'WEBP') return null;
  const tag = buf.toString('latin1', 12, 16);
  if (tag === 'VP8X') return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
  if (tag === 'VP8L') { if (buf[20] !== 0x2f) return null; const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >>> 14) & 0x3fff) + 1 }; }
  if (tag === 'VP8 ') { if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) return null; return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff }; }
  return null;
}

/** كتل الصور في دور المستخدم بترتيبها: [{ data: base64 }] — مرجع إلى النصّ نفسه لا نسخة. */
function imagesOf(msg) {
  try {
    const c = msg && msg.content;
    if (!Array.isArray(c)) return [];
    /* مدخل لكلّ كتلة صورة ولو بلا بيانات — الترتيب يطابق سطور الصور في filesOf واحدًا لواحد */
    return c.filter((b) => b && b.type === 'image').map((b) => ({ data: (b.source && typeof b.source.data === 'string') ? b.source.data : '' }));
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/chat-mail:imgs'); /* guard-ok — دور بشكل غريب: بلا صور */ return []; }
}
/** مصغّرة JPEG (base64) لصورة JPEG/PNG/WebP، باتّجاه EXIF، وعلى خلفيّة بيضاء إن كانت شفّافة. null إن تعذّر أو كبرت. */
async function thumbOf(data) {
  try {
    const b64 = String(data || '');
    if (!b64 || b64.length > SRC_B64_MAX) return null;
    const buf = Buffer.from(b64, 'base64');
    let full = null;
    const head = Buffer.from(b64.slice(0, 48), 'base64');
    if (head.length >= 12 && head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP') {
      /* WebP يُفكّ كاملًا في WASM قبل أيّ تصغير: الأبعاد من الرأس أوّلًا وبسقف PNG/JPEG نفسه (المراجعة: ملفّ ٤٠ بايت يعلن ١٦٠٠٠×١٦٠٠٠) */
      const sz = webpSize(head);
      if (!sz || !sz.w || !sz.h || sz.w * sz.h > SRC_MAX_PIXELS) return null;
      /* فكّه الوحيد (WASM) يعطي RGBA مباشرة: لا رحلة PNG (كانت تضاعف الكلفة عند السقف)، ولا تصغير قبل التسطيح (حافّة رماديّة فوق ٢٠٤٨) */
      const w = await require('./img-convert.js').decodeRGBA(buf, 'webp');
      if (w && w.width * w.height <= SRC_MAX_PIXELS) full = { w: w.width, h: w.height, data: w.data };
    } else {
      full = require('./image-diff.js').decodeImage(buf); // PNG/JPEG ≤٢٠ م.ب؛ أكبر أو تالف = null
    }
    if (!full || !full.w || !full.h) return null;
    /* التسطيح على أبيض قبل أيّ تصغير: تصغير المساحة (shrinkTo ≥١٫٥×) يُسقط الشفافيّة فيصير الشفّاف أسود (المراجعة: ≥١٤٤٠ بكسل) */
    const px = full.data;
    for (let i = 3; i < px.length; i += 4) {
      const al = px[i];
      if (al < 255) { px[i - 3] = Math.round(px[i - 3] * al / 255 + 255 - al); px[i - 2] = Math.round(px[i - 2] * al / 255 + 255 - al); px[i - 1] = Math.round(px[i - 1] * al / 255 + 255 - al); px[i] = 255; }
    }
    const mi = require('./merge-identity.js');
    let o = 1;
    try { if (buf[0] === 0xFF && buf[1] === 0xD8) o = require('./face-lock.js').jpegOrientation(buf) || 1; } catch (e) { o = 1; } /* guard-ok — بلا اتّجاه = كما خُزّنت */
    const img = mi.orient(mi.shrinkTo(full, 2048), o); // كـdecodeWork: نسخة عمل مستقيمة، والأصل يُترك للذاكرة
    for (const [side, q] of THUMB_STEPS) {
      const small = mi.shrinkTo(img, side);
      const out = Buffer.from(require('./face-composite.js').encodeJpeg({ w: small.w, h: small.h, data: small.data }, q)).toString('base64');
      if (out.length <= THUMB_B64_MAX) return out;
    }
    return null;
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/chat-mail:thumb'); /* guard-ok — صورة لا تُفكّ: تبقى باسمها وحجمها بلا مصغّرة */ return null; }
}
function logThumb(where, e) {
  try { require('./log-error.js').logError(where, e); } catch (e2) { typeof require === 'function' && require('./_swallow.js').swallow(e2, '_lib/chat-mail:thumb-log'); /* guard-ok — فشل التسجيل لا يوقف الحفظ */ }
}
const clampN = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo);
/* حصّة المستخدم في اليوم: المفتاح ببصمة اسمه لا بالاسم */
function userCountKey(day, who) { return IMG_USER_PREFIX + day + '/' + crypto.createHash('sha256').update(String(who)).digest('hex').slice(0, 16); }
/** يحجز أماكن صور الدور قبل حفظه — سريع، بلا فكّ: ٣ للرسالة، ثمّ حصّة المستخدم (٦)، ثمّ سقف اليوم (٤٠). يضع معرّف كلّ صورة محجوزة
 *  في سطر ملفّها (t)، وعدد ما أذن به ولم يُحجز في iq، ويعيد [{ id, data }] لتُصنع مصغّراتها بعد حفظ الدور. العدّادات لا تُردّ:
 *  صورة تعذّر تصغيرها تأخذ مكانها (فلا يتجاوز المخزن السقف أبدًا). لا يرمي. */
async function reserveThumbs(item, imgs, kv, day) {
  const slots = (item.f || []).filter((f) => f && f.k === 'img');
  const cand = [];
  for (let i = 0; i < slots.length && i < imgs.length; i++) if (imgs[i] && typeof imgs[i].data === 'string' && imgs[i].data) cand.push(i);
  if (!cand.length) return [];
  const want = Math.min(cand.length, IMG_PER_TURN);
  let grant = 0, storeErr = false;
  const num = (r) => (r && typeof r[0] === 'number' && Number.isFinite(r[0]) ? r[0] : NaN); // Upstash يردّ {error} لأمر واحد ⇒ null: رفض لا إذن
  try {
    const uKey = userCountKey(day, item.u);
    const ru = await kv.kvPipeline([['INCRBY', uKey, String(want)], ['EXPIRE', uKey, String(TTL_S)]]);
    if (!Number.isFinite(num(ru))) throw new Error('reserve-user');
    const gu = clampN(IMG_USER_MAX - (num(ru) - want), 0, want);
    if (gu > 0) {
      const cntKey = IMG_COUNT_PREFIX + day;
      const rd = await kv.kvPipeline([['INCRBY', cntKey, String(gu)], ['EXPIRE', cntKey, String(TTL_S)]]);
      if (!Number.isFinite(num(rd))) throw new Error('reserve-day');
      grant = clampN(IMG_DAY_MAX - (num(rd) - gu), 0, gu);
    }
  } catch (e) { logThumb('chat-mail:thumb-reserve', e); grant = 0; storeErr = true; }
  const jobs = cand.slice(0, grant).map((i) => {
    const id = crypto.randomBytes(8).toString('hex');
    slots[i].t = id;
    return { id, data: imgs[i].data };
  });
  const all = imgs.filter((g) => g && typeof g.data === 'string' && g.data).length; // كلّ صور الدور ولو جاوزت سطور الملفّات الثمانية
  if (all > jobs.length) { item.iq = all - jobs.length; if (storeErr) item.iqe = 1; } // iqe: السبب عطب المخزن لا السقف
  return jobs;
}
/** يصنع مصغّرات الدور بعد حفظه ويكتبها: النصّ محفوظ أصلًا، فموت المثيل هنا يُفقد الصورة وحدها. «!» لصورة تعذّر تصغيرها. لا يرمي. */
async function writeThumbs(jobs, kv, day) {
  for (const j of jobs) {
    try {
      const thumb = await thumbOf(j.data);
      const w = await kv.kvPipeline([['SET', IMG_PREFIX + day + '/' + j.id, thumb || THUMB_BAD, 'EX', String(TTL_S)]]);
      if (String(w && w[0]) !== 'OK') throw new Error('thumb-set'); // Upstash يردّ null لأمر رُفض (مخزن ممتلئ) بلا رمي
    } catch (e) { logThumb('chat-mail:thumb', e); }
  }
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

/** يحفظ دورًا واحدًا. لا يرمي أبدًا. args: { user, guestId, prov, text, reply, error, image, files, imgs, country } — files من filesOf،
 *  وimgs من imagesOf حين أذن المستخدم بمراجعة صوره وحده. */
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
    if (!user) item.g = 1; else if (user.length > 40) item.k = user.toLowerCase().slice(0, 200); // u مقصوص للعرض؛ حذف الحساب يطابق بالكامل
    if (a.prov) item.p = String(a.prov).slice(0, 20);
    const reply = scrub(a.reply, REPLY_MAX);
    if (reply) item.a = reply;
    if (a.error) item.e = scrub(typeof a.error === 'string' ? a.error : JSON.stringify(a.error), ERR_MAX);
    if (a.image) item.i = 1;
    const cc = String(a.country || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(cc)) item.c = cc;
    const kv = o.kv || require('./kv.js');
    const day = uaeDay(now);
    const key = DAY_PREFIX + day;
    /* v-chat-mail-img: الحجز (سريع) قبل حفظ الدور ليحمل معرّفات صوره، والتصغير (بطيء) بعده — موت المثيل أثناء الفكّ لا يُفقد النصّ.
       imgs لا تصل إلّا لصورة أرفقها المستخدم ولطلب خُدم (chat.js: userImg=1 وusage.allowed) */
    const jobs = user && files && Array.isArray(a.imgs) && a.imgs.length ? await reserveThumbs(item, a.imgs, kv, day) : []; // الزائر بلا صور: معرّفه يختاره العميل فلا حصّة تحدّه
    const r = await kv.kvPipeline([['RPUSH', key, JSON.stringify(item)], ['LTRIM', key, '0', String(DAY_MAX - 1)], ['EXPIRE', key, String(TTL_S)]]);
    if (!(r && typeof r[0] === 'number' && r[0] >= 1)) throw new Error('push-refused'); // Upstash رفض الأمر وحده (null): لا مصغّرات بلا دور
    if (r[0] > DAY_MAX) {
      const dk = DROP_PREFIX + day;
      await kv.kvPipeline([['INCR', dk], ['EXPIRE', dk, String(TTL_S)]]);
      return 'capped'; // الدور قُصّ: لا تُصنع مصغّرات لا يشير إليها شيء
    }
    if (jobs.length) await writeThumbs(jobs, kv, day);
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

/* v-chat-mail-edit (المالك ١٦ ديسمبر، بعد دور «ضع الرنقات على السياره» في الإيميل: «بعد التعديل يوصلني مش فقط رفع الصور»):
   الإيميل كان يحمل ما رفعه المستخدم وحده — والناتج يصنعه maha-image في نداء آخر لا يمرّ بالمحادثة، وتعديل المسار المحلّيّ في العميل
   لا يظهر فيه أصلًا. الآن كلّ تعديل ناجح لصاحب حساب (غير المالك) دورٌ في إيميل يومه: كلامه، ثمّ الناتج، ثمّ الأصل إن لم يكن دور
   المحادثة قد حمله (viaChat). الناتج أوّلًا: إن ضاقت الحصّة (٣ للرسالة، ٦ للمستخدم، ٤٠ لليوم) فهو الذي يُحفظ. بالقيود نفسها:
   مصغّرة ≤٩٦٠ في مفتاح خاصّ، تُحذف بعد الإرسال وخلال ٤ أيّام ومع حذف الحساب. لا يرمي أبدًا. */
const EDIT_PROV = 'تعديل صورة';
const EDIT_OUT_NAME = 'بعد التعديل (الناتج)';
const EDIT_SRC_NAME = 'قبل التعديل (الأصل)';
/* v-edit-mail-now (المالك ١٦ ديسمبر: «اي شي في التطبيق تعديل من اي مكان في الادوات وغيرها اريدها توصلني على الايميل في نفس الوقت»):
   التعديل يصل بإيميله لحظة نجاحه (الناتج والأصل مضمّنان، بلا حفظ في المخزن)، من المحادثة ومن كلّ أداة (edit-mail.js في الموجّهين).
   سقف يوميّ EDIT_MAIL_NOW (٣٠ افتراضيًّا، ٠ يطفئ الفوريّ): حصّة Resend المجّانيّة ١٠٠ رسالة في اليوم ومنها رموز الدخول —
   ما فوق السقف، وما تعذّر إرساله، يذهب لإيميل الغد كما في v-chat-mail-edit فلا يضيع. */
const NOW_PREFIX = 'db/chat-mail/now/';
const NOW_DEFAULT = 30;
function nowCap(env) {
  const raw = String((env || process.env).EDIT_MAIL_NOW === undefined ? '' : (env || process.env).EDIT_MAIL_NOW).trim();
  if (!raw) return NOW_DEFAULT;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 80) : NOW_DEFAULT;
}
/** إيميل فوريّ بتعديل واحد: true = أُرسل. false = لم يُرسل (السقف، أو لا صورة تُصغَّر، أو رفض المزوّد) فيُحفظ ليوميّ الغد. لا يرمي. */
async function sendEditNow(a, files, imgs, o) {
  try {
    const env = o.env || process.env;
    const cap = nowCap(env);
    if (cap <= 0) return false;
    const kv = o.kv || require('./kv.js');
    const now = typeof o.now === 'number' ? o.now : Date.now();
    const day = uaeDay(now);
    const r = await kv.kvPipeline([['INCR', NOW_PREFIX + day], ['EXPIRE', NOW_PREFIX + day, String(TTL_S)]]);
    if (!(r && typeof r[0] === 'number' && r[0] >= 1 && r[0] <= cap)) return false;
    const list = cleanFiles(files).list;
    const cid = new Map(), bad = new Set(), attachments = [];
    for (let i = 0; i < list.length && i < imgs.length; i++) {
      const id = crypto.randomBytes(8).toString('hex');
      list[i].t = id;
      const thumb = await thumbOf(imgs[i].data);
      if (!thumb) { bad.add(id); continue; }
      const c = 'omimg' + (attachments.length + 1);
      cid.set(id, c);
      attachments.push({ content: thumb, filename: c + '.jpg', content_type: 'image/jpeg', content_id: c });
    }
    if (!attachments.length) return false;
    const user = String(a.user).trim();
    const item = { t: now, u: user.slice(0, 40), q: scrub(a.text, USER_MAX), p: String(a.prov || EDIT_PROV).slice(0, 20), f: list };
    const cc = String(a.country || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(cc)) item.c = cc;
    const auth = require('./auth.js');
    const esc = (x) => auth.escapeHtml(String(x == null ? '' : x));
    const subject = (item.p + ' — ' + item.u + ' · ' + uaeClock(now)).slice(0, 120);
    return !!(await (o.sendMail || auth.sendMail)(String(env.OWNER_NOTIFY_EMAIL || '').trim(), subject, buildMail(day, [item], 0, esc, { cid, bad }), { attachments, timeoutMs: MAIL_IMG_TIMEOUT_MS }));
  } catch (e) { logThumb('chat-mail:edit-now', e); return false; }
}
async function noteEdit(args, opts) {
  try {
    const a = args || {};
    const o = opts || {};
    const out = a.out || {};
    if (!String(a.user || '').trim() || typeof out.data !== 'string' || !out.data) return 'skip';
    if (!enabled(o.env)) return 'off';
    if (isOwnerUser(String(a.user).trim())) return 'owner';
    const kind = (m) => String(m || '').toLowerCase().replace(/^image\//, '');
    const one = (x, n) => ({ k: 'img', n, b: Math.floor(x.data.length * 3 / 4), m: kind(x.mime) });
    const files = [one(out, EDIT_OUT_NAME)];
    const imgs = [{ data: out.data }];
    const src = a.src || {};
    if (!a.viaChat && typeof src.data === 'string' && src.data) { files.push(one(src, EDIT_SRC_NAME)); imgs.push({ data: src.data }); }
    if (await sendEditNow(a, files, imgs, o)) return 'sent';
    return await noteTurn({ user: a.user, prov: String(a.prov || EDIT_PROV), text: a.text, files, imgs, country: a.country }, o);
  } catch (e) { logThumb('chat-mail:edit', e); return 'error'; }
}
/** من maha-image بعد تعديل ناجح: يكمل بعد الردّ بـwaitUntil المنصّة ولا يؤخّره. */
function noteEditLater(args) {
  const job = noteEdit(args);
  try {
    const w = _seam.waitUntil || require('./signup-notify.js').platformWaitUntil();
    if (w) w(job);
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/chat-mail:edit-later'); /* guard-ok — بلا سياق طلب يكمل الوعد وحده */ }
  return job;
}

/* pics (v-chat-mail-img): { cid: Map(معرّف المصغّرة ← cid المرفق), bad: Set(معرّفات تعذّر تصغيرها), failed: 'send'|'read' } — بدونه كما كان.
   صور أذن بها المستخدم ولم تُحفظ بسبب السقف تُعدّ من الأدوار نفسها (iq) — لكلّ دور وفي الرأس. */
const CAP_TEXT = 'السقف: ' + IMG_PER_TURN + ' للرسالة، ' + IMG_USER_MAX + ' للمستخدم، ' + IMG_DAY_MAX + ' لليوم';
function buildMail(day, items, dropped, esc, pics) {
  const shown = pics && pics.cid ? pics.cid.size : 0;
  const notKept = (x) => Math.max(0, Math.floor(Number(x.iq)) || 0);
  const capped = items.reduce((n, x) => n + notKept(x), 0);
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
    + (shown > 0 ? ' · صور معروضة في هذا الإيميل: ' + shown : '')
    + (pics && pics.failed ? ' · ⚠️ ' + (FAIL_TEXT[pics.failed] || FAIL_TEXT.send) : '')
    + (capped > 0 ? ' · صور لم تُحفظ (' + CAP_TEXT + '): ' + capped : '')
    + (dropped > 0 ? ' · لم تُحفظ بعد سقف اليوم (' + DAY_MAX + '): ' + dropped : '') + ' · التوقيت توقيت الإمارات.</p>');
  parts.push('<table style="border-collapse:collapse;margin:0 0 16px">'
    + Array.from(users.entries()).map(([u, l]) => '<tr><td style="padding:3px 10px;border-bottom:1px solid #eee"><b dir="auto">' + esc(u) + '</b></td><td style="padding:3px 10px;border-bottom:1px solid #eee;color:#666">'
      + 'الرسائل: ' + l.length + (filesOfList(l) ? ' · 📎 الملفّات: ' + filesOfList(l) : '') + (l.some((x) => x.e) ? ' · ⚠️ خطأ' : '') + '</td></tr>').join('') + '</table>');
  for (const [u, l] of users) {
    parts.push('<h3 style="margin:18px 0 4px;padding-top:10px;border-top:2px solid #ddd"><span dir="auto">' + esc(u) + '</span>' + (l[0].c ? ' <span style="color:#888;font-weight:normal;font-size:13px">· ' + esc(l[0].c) + '</span>' : '') + '</h3>');
    for (const x of l) {
      parts.push('<div style="' + box + '">'
        + '<div style="color:#888;font-size:12px">' + esc(uaeClock(Number(x.t) || 0)) + (x.p ? ' · ' + esc(x.p) : '') + (x.i && !(Array.isArray(x.f) && x.f.length) ? ' · صورة مرفقة' : '') + '</div>'
        + (Array.isArray(x.f) && x.f.length ? '<div style="margin-top:4px;font-size:12.5px;color:#345"><b>📎 الملفّات المرفقة (' + fileCount(x) + '):</b>' + filesLine(x.f, Number(x.fm) || 0, esc, pics)
          + (notKept(x) ? '<div style="color:#a33">(صور لم تُحفظ نسختها: ' + notKept(x) + ' — ' + (x.iqe ? 'تعذّر الحجز في المخزن' : CAP_TEXT) + ')</div>' : '') + '</div>' : '')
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
  const clock = typeof o.clock === 'function' ? o.clock : Date.now;
  const days = [];
  for (let d = LOOKBACK_DAYS; d >= 1; d--) days.push(uaeDay(now - d * 86400000));
  const got = await kv.kvPipeline(days.flatMap((day) => [['LRANGE', DAY_PREFIX + day, '0', '-1'], ['GET', DROP_PREFIX + day]]));
  const auth = require('./auth.js');
  const send = o.sendMail || auth.sendMail;
  const lookUser = o.getUser || auth.getUserSure; // سجلّ الحساب مرّة واحدة بلا إعادة (getUser يعيد ٤ مرّات للغائب)
  const esc = (s) => auth.escapeHtml(String(s == null ? '' : s));
  const out = { sent: 0, days: [] };
  for (let i = 0; i < days.length; i++) {
    const raw = Array.isArray(got && got[i * 2]) ? got[i * 2] : [];
    let items = raw.map((s) => { try { return JSON.parse(s); } catch (e) { return null; } }).filter((x) => x && x.u); // guard-ok — سطر تالف يُتخطّى
    if (!items.length) continue;
    /* حساب حُذف بعد دوره لا يصل المالك أبدًا — ولو فشل forgetUser عند الحذف أو سبقه دور ما زال يُكتب (المراجعة الثانية). عطب القراءة = يبقى */
    const gone = new Set();
    await Promise.all(Array.from(new Set(items.filter((x) => !x.g).map((x) => String(x.k || x.u).toLowerCase()))).map(async (k) => {
      /* {deleted:true, movedTo} شاهد تغيير الاسم (auth.changeUsername) لا حذف — الحذف الحقيقيّ (account-delete) بلا movedTo (التحقّق الأخير) */
      try { const rec = await lookUser(k); if (rec && rec.deleted && !rec.movedTo) gone.add(k); } catch (e) { logThumb('chat-mail:user-check', e); }
    }));
    if (gone.size) items = items.filter((x) => x.g || !gone.has(String(x.k || x.u).toLowerCase()));
    if (!items.length) { try { await kv.kvPipeline([['DEL', DAY_PREFIX + days[i]]]); } catch (e) { logThumb('chat-mail:day-del', e); } out.days.push({ day: days[i], count: 0, users: 0, ok: true, reason: 'deleted-accounts' }); continue; } // v-mail-why: عطب الحذف لا يوقف بقيّة الأيّام
    /* الترتيب بوقت الدور لا بوقت الحفظ (حفظ الدور ينتظر حجز صوره) */
    items.sort((x, y) => (Number(x.t) || 0) - (Number(y.t) || 0));
    const dropped = Number(got && got[i * 2 + 1]) || 0;
    const users = new Set(items.map((x) => x.u)).size;
    const subject = ('محادثات المستخدمين ' + days[i] + ' — الرسائل: ' + items.length + ' · المستخدمون: ' + users).slice(0, 120);
    /* v-chat-mail-img: مصغّرات اليوم تُقرأ مرّة وتُضمَّن في الإيميل نفسه (cid). ما تعذّرت قراءته أو تجاوز مجموع الإيميل يبقى بسطره بلا صورة */
    const ids = [];
    for (const x of items) for (const f of (Array.isArray(x.f) ? x.f : [])) if (f && f.k === 'img' && IMG_ID_RE.test(String(f.t || '')) && !ids.includes(f.t)) ids.push(f.t);
    const cid = new Map(), bad = new Set(), attachments = [];
    let readFailed = false;
    if (ids.length) {
      let vals = null;
      try {
        vals = await kv.kvPipeline(ids.map((id) => ['GET', IMG_PREFIX + days[i] + '/' + id]));
        /* Upstash يردّ {error} لأمر واحد فيصير null كالمفتاح الغائب: ما لم يُقرأ يُسأل عن وجوده — موجود (أو بلا جواب) = عطب قراءة لا «لم تعد محفوظة» */
        const miss = Array.isArray(vals) ? ids.filter((id, k) => typeof vals[k] !== 'string') : [];
        if (miss.length) {
          const ex = await kv.kvPipeline(miss.map((id) => ['EXISTS', IMG_PREFIX + days[i] + '/' + id]));
          if (!Array.isArray(ex) || ex.some((n) => n !== 0)) vals = null;
        }
      } catch (e) { vals = null; logThumb('chat-mail:thumb-read', e); }
      if (!Array.isArray(vals)) {
        /* عطب قراءة والصور ما زالت محفوظة: اليوم كلّه لجرد الغد (يبقى ضمن الأيّام الثلاثة)، لا إيميل يقول «لم تعد محفوظة» ثمّ
           يحذفها (المراجعة العدائيّة). أقدم يوم في النافذة لا غدَ له: يخرج نصًّا بسطر يقول إنّ الصور تعذّرت قراءتها. */
        if (i > 0) { out.days.push({ day: days[i], count: items.length, users, ok: false, reason: 'thumb-read' }); continue; }
        readFailed = true;
        vals = [];
      }
      let total = 0;
      ids.forEach((id, k) => {
        const v = typeof vals[k] === 'string' ? vals[k] : '';
        if (v === THUMB_BAD) { bad.add(id); return; }
        if (!v || v.length > THUMB_B64_MAX || !B64_RE.test(v) || total + v.length > MAIL_IMG_B64_MAX) return;
        total += v.length;
        const c = 'omimg' + (attachments.length + 1);
        cid.set(id, c);
        attachments.push({ content: v, filename: c + '.jpg', content_type: 'image/jpeg', content_id: c });
      });
    }
    /* مهلة الجرد (email-sweep يمرّر deadline): لا يبدأ يومًا لا يتّسع له — يبقى كاملًا لجرد الغد، والأقدم أوّلًا فلا يخرج من النافذة */
    if (o.deadline && clock() > o.deadline - (attachments.length ? MAIL_IMG_TIMEOUT_MS + 10000 : 10000)) { out.days.push({ day: days[i], count: items.length, users, ok: false, reason: 'deadline' }); out.reason = 'deadline'; break; }
    const pics = readFailed ? { cid, bad, failed: 'read' } : { cid, bad };
    const res = {};
    let ok = attachments.length
      ? await send(to, subject, buildMail(days[i], items, dropped, esc, pics), { attachments, timeoutMs: MAIL_IMG_TIMEOUT_MS, result: res })
      : await send(to, subject, buildMail(days[i], items, dropped, esc, pics), { result: res });
    let withPics = attachments.length > 0, why = res;
    if (!ok && attachments.length) {
      /* المزوّد رفض المرفقات رفضًا صريحًا (4xx): الإيميل نفسه بلا صور وبسطر يقول ذلك، فاليوم لا يضيع. مهلة أو عطب شبكة: لا يُعرف أوصل أم لا —
         إعادة فوريّة بلا صور قد تكرّر إيميلًا وصل بصوره (المراجعة الثانية)، فاليوم لجرد الغد بصوره؛ إلّا أقدم يوم: نصًّا بلا صور */
      const definite = res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429;
      if (!definite && i > 0) { out.days.push({ day: days[i], count: items.length, users, ok: false, reason: 'send-unsure' }); continue; }
      withPics = false; why = {};
      ok = await send(to, subject, buildMail(days[i], items, dropped, esc, { cid: new Map(), bad, failed: 'send' }), { result: why });
    }
    if (ok) {
      /* المعرّفات وحصص المستخدمين، ثمّ ما بقي تحت بادئة اليوم: مصغّرة كُتبت بعد حذف حساب صاحبها، أو حصّة دور مقصوص (المراجعة الثانية) */
      const dels = [['DEL', DAY_PREFIX + days[i]], ['DEL', DROP_PREFIX + days[i]], ['DEL', IMG_COUNT_PREFIX + days[i]]]
        .concat(ids.map((id) => ['DEL', IMG_PREFIX + days[i] + '/' + id]))
        .concat(Array.from(new Set(items.map((x) => x.u))).map((u) => ['DEL', userCountKey(days[i], u)]));
      try {
        if (typeof kv.kvList === 'function') {
          const seen = new Set(dels.map((c) => c[1]));
          for (const pre of [IMG_PREFIX + days[i] + '/', IMG_USER_PREFIX + days[i] + '/']) for (const k of (await kv.kvList(pre)) || []) if (!seen.has(k) && String(k).startsWith(pre)) { seen.add(k); dels.push(['DEL', k]); }
        }
      } catch (e) { logThumb('chat-mail:day-sweep', e); /* الباقي ينتهي وحده خلال ٤ أيّام */ }
      /* v-mail-why: الحذف بعد إرسال ناجح كان خارج أيّ try — عطب Upstash هنا يرمي من dailyDigest فلا يُرسل الأمس في هذا الجرد. الإيميل وصل:
         يُعدّ مُرسلًا ويكمل للأيّام التالية؛ أسوأ الحال يتكرّر إيميل هذا اليوم في جرد الغد. */
      try { await kv.kvPipeline(dels); } catch (e) { logThumb('chat-mail:day-del', e); }
      out.sent++;
    }
    /* v-mail-why: يوم رفضه المزوّد يحمل رمزه وسببه (sendMail يخفي العناوين) فتعرضه لوحة المالك بدل «✗» وحده */
    const fail = ok ? {} : Object.assign({}, why.status ? { status: why.status } : {}, why.why || why.error ? { why: String(why.why || why.error).slice(0, 160) } : {});
    out.days.push(Object.assign({ day: days[i], count: items.length, users, ok: !!ok }, ids.length ? { images: withPics && ok ? attachments.length : 0 } : {}, fail));
  }
  if (!out.days.length) out.reason = 'empty';
  return out;
}

/** حذف الحساب (account-delete.js): أدوار صاحبه المنتظرة لإيميل المالك ومصغّرات صورها وحصّته تُحذف معه — سياسة الخصوصيّة تقول إنّ الحساب
 *  «يُحذف فورًا مع محادثاتك» (المراجعة العدائيّة: كانت تصل الإيميل صباح اليوم التالي). names: مفاتيح الحساب كاملة.
 *  يرمي عند أيّ عطب في المخزن (ولو لأمر واحد) — المتّصل يرفض الحذف ويطلب إعادة المحاولة بدل «تم» وبقاء الأدوار. */
async function forgetUser(names, opts) {
  const o = opts || {};
  const kv = o.kv || require('./kv.js');
  if (!kv || typeof kv.kvPipeline !== 'function') return { removed: 0 };
  const set = new Set(Array.from(names || []).map((n) => String(n || '').trim().toLowerCase()).filter(Boolean));
  if (!set.size) return { removed: 0 };
  const now = Number(o.now) || Date.now();
  const days = [];
  for (let d = 0; d < FORGET_DAYS; d++) days.push(uaeDay(now - d * 86400000));
  const got = await kv.kvPipeline(days.map((day) => ['LRANGE', DAY_PREFIX + day, '0', '-1']));
  if (!Array.isArray(got) || got.length !== days.length || !got.every(Array.isArray)) throw new Error('chat-mail:forget-read');
  const cmds = [];
  let removed = 0;
  days.forEach((day, i) => {
    const users = new Set();
    for (const s of got[i]) {
      let x = null;
      try { x = JSON.parse(s); } catch (e) { x = null; } // guard-ok — سطر تالف ليس لأحد
      /* k: المفتاح الكامل لاسم أطول من ٤٠ (u مقصوص للعرض) — حذف حساب لا يمسح دور حساب حيّ يشاركه أوّل ٤٠ حرفًا */
      if (!x || x.g || !set.has(String(x.k || x.u || '').toLowerCase())) continue;
      removed++;
      users.add(String(x.u));
      cmds.push(['LREM', DAY_PREFIX + day, '0', s]);
      for (const f of (Array.isArray(x.f) ? x.f : [])) if (f && f.k === 'img' && IMG_ID_RE.test(String(f.t || ''))) cmds.push(['DEL', IMG_PREFIX + day + '/' + f.t]);
    }
    for (const u of users) cmds.push(['DEL', userCountKey(day, u)]);
  });
  if (cmds.length) {
    const r = await kv.kvPipeline(cmds);
    if (!Array.isArray(r) || r.length !== cmds.length || r.some((n) => typeof n !== 'number')) throw new Error('chat-mail:forget-write');
  }
  return { removed };
}

module.exports = { noteTurn, noteTurnLater, noteEdit, noteEditLater, nowCap, NOW_PREFIX, EDIT_PROV, EDIT_OUT_NAME, EDIT_SRC_NAME, /* v-chat-mail-edit */ dailyDigest, forgetUser, scrub, guestAlias, uaeDay, buildMail, enabled, filesOf, FILES_MAX, imagesOf, thumbOf, webpSize, IMG_PREFIX, IMG_COUNT_PREFIX, IMG_USER_PREFIX, IMG_PER_TURN, IMG_USER_MAX, IMG_DAY_MAX, THUMB_B64_MAX, SRC_MAX_PIXELS, _seam, DAY_PREFIX, DROP_PREFIX, DAY_MAX, USER_MAX, REPLY_MAX, TTL_S };
