'use strict';
/* v-song: حفظ الأغنية وتشغيلها وصفحة الإهداء ‎/song?id=…‎ (المسار نفسه /api/media?action=song).
   putDraft   نسخة استرجاع DRAFT_TTL لمن انقطع ردّه — أفضل جهد: الميزانيّة ممتلئة = لا نسخة (الأغنية وصلت الجهاز أصلًا).
   publish    صاحب الأغنية ينشر رابطًا أسبوعًا: الصوت من جهازه بايتات خامًا (النسخة عندنا قصيرة العمر) + اسم المُهدى إليه وصورة اختياريّة.
   audio      البايتات بمدى (206) — مشغّل iPhone لا يعمل بلا مدى.
   photo      صورة الإهداء من سجلّ الأغنية نفسه لا من ‎/i/…‎ العامّ المخزَّن سنة: إيقاف الرابط يوقفها.
   page       HTML بوسوم og لكلّ أغنية (زاحف واتساب لا ينفّذ سكربتًا)، والتشغيل وحركة الكلمات في js/song-page.js.
   القاعدة ٢٥٦ م.ب مشتركة مع الحسابات والمحادثات، وامتلأت مرّة — فكلّ ما هنا تحت ميزانيّة بايت واحدة حيّة (زِد‌سِت بأعمار). */
const crypto = require('crypto');
const KV = require('./kv.js');
const { setIfAbsentWithRoom } = require('./media-purge.js');

const DRAFT_TTL = 3600;               // عمر سجلّ الطلب نفسه (JOB_TTL_SEC في song.js)
const SHARE_TTL = 7 * 86400;
const RAW = 510 * 1024;               // بايتات القطعة (من مضاعفات ٣ فلا حشو base64 في الوسط)
const MAX_AUDIO = 3.9 * 1024 * 1024;  // للنشر: مع الصورة دون سقف جسم الطلب ٤٫٥ م.ب (≈ ٢:٥٠ دقيقة)
const MAX_DRAFT = 6 * 1024 * 1024;
const MAX_PHOTO_B64 = 420 * 1024;
const DAILY_SHARES = 5;
const IDX = 'db/song/idx';
const KEY = (id) => 'db/song/' + id;
const COPY = (id) => 'db/song-pass/t/' + id; // نسخة عابرة: '1' استلمها جهازه · 'a' رُفعت وحدها (v-song-all) · 't' ضُغطت ▶ عليها ولم يأخذها من ضغط · لا شيء: جديدة
const idOk = (id) => /^[a-f0-9]{20}$/.test(String(id || ''));
const envMb = (name, dflt) => { const raw = String(process.env[name] == null ? '' : process.env[name]).trim(); const n = Number(raw); return (raw && Number.isFinite(n) && n >= 0 ? n : dflt) * 1048576; };

/* ───── ميزانيّة البايت: عضو «id|kind|bytes|بصمة صاحبه» بعمره درجةً — ما انتهى عمره يسقط من الحساب مع انتهاء مفاتيحه ───── */
/** نسخ الاسترجاع ثلث الميزانيّة والروابط ثلثاها، ولكلّ حساب ربعها من الروابط: حساب واحد لا يغلق الإهداء على الناس. */
async function takeRoom(id, kind, bytes, ttl, owner, auto) {
  const who = crypto.createHash('sha256').update(String(owner || '').toLowerCase()).digest('hex').slice(0, 12);
  const now = Math.floor(Date.now() / 1000), member = [id, kind, bytes, who].join('|');
  const r = await KV.kvPipeline([['ZREMRANGEBYSCORE', IDX, '-inf', String(now)], ['ZADD', IDX, String(now + ttl), member], ['ZRANGE', IDX, '0', '-1']]);
  if (!Array.isArray(r[2])) return null; // عدّ لا يُقرأ = لا حفظ
  let mine = 0, all = 0, his = 0;
  const cap = envMb('SONG_STORE_MB', 60), size = (m) => Number(m.split('|')[2]) || 0, old = []; // old: النسخ العابرة (v-song-pass) من الأقدم
  for (const x of r[2]) { const m = String(x), p = m.split('|'), b = size(m); all += b; if (p[1] === kind) { mine += b; if (p[3] === who) his += b; } if (p[1] === 'c' && m !== member) old.push(m); }
  if (old.length && (kind === 'c' || all > cap)) { // المستلَمة أوّل ما يتنحّى، ثمّ المرفوعة وحدها، ثمّ الأقدم. والمرفوعة وحدها لا تُزيح إلّا ما تسمح به spare
    const t = await marks(old), rank = new Map(old.map((m, i) => [m, t[i] === '1' ? 0 : t[i] === 'a' ? 1 : 2]));
    if (auto) { const ok = await spare(old, t, who); old.splice(0, old.length, ...ok); }
    old.sort((a, b) => rank.get(a) - rank.get(b));
  }
  const out = async (m) => { const b = size(m); old.splice(old.indexOf(m), 1); all -= b; if (kind === 'c') { mine -= b; if (m.split('|')[3] === who) his -= b; } await drop(m.split('|')[0], Math.ceil(b / RAW), m); };
  if (kind === 'c') { // تتنحّى أقدم نسخه هو، ثمّ أقدم النسخ كلّها؛ ونصف الميزانيّة حدّها
    for (const m of old.filter((x) => x.split('|')[3] === who)) if (his > cap / 4 && !require('./_owner.js').isOwnerName(owner)) await out(m);
    while (mine > cap / 2 && old.length) await out(old[0]);
    if (auto) { while (all > cap && old.length) await out(old[0]); }
  }
  if (kind === 'd' && mine > cap / 3) { // نسخ استُلمت أغانيها (song.js got) تتنحّى من الأقدم
    const ds = r[2].map(String).filter((m) => m.split('|')[1] === 'd' && m !== member), t = await marks(ds);
    for (let i = 0; i < ds.length && mine > cap / 3; i++) if (t[i] === '1') { const b = size(ds[i]); mine -= b; all -= b; await drop(ds[i].split('|')[0], Math.ceil(b / RAW), ds[i]); }
  }
  const no = async () => { await KV.kvPipeline([['ZREM', IDX, member]]); return null; };
  if (mine > (kind === 'd' ? cap / 3 : kind === 'c' ? cap / 2 : cap * 2 / 3) || ((kind === 's' || auto) && his > cap / 4 && !(auto && require('./_owner.js').isOwnerName(owner)))) return no(); // مرفوض أصلًا: لا تُمحى نسخة أحد لأجله
  while (all > cap && old.length) await out(old[0]); // رابط أو نسخة استرجاع يحتاج المكان
  if (all > cap) return no();
  return member;
}
async function put(kind, meta, buf, ttl, name) {
  const id = name || crypto.randomBytes(10).toString('hex');
  const n = Math.ceil(buf.length / RAW), bytes = Math.ceil(buf.length / 3) * 4 + 4096;
  let member = null;
  const set = kind === 'c' ? (k, key, v, t) => k.kvSetIfAbsent(key, v, t) : setIfAbsentWithRoom; // نسخة عابرة لا تُنظَّف لأجلها روابط الناس
  try {
    member = await takeRoom(id, kind, bytes, ttl, meta.owner, meta.auto);
    if (!member) return '';
    for (let i = 0; i < n; i++) if (!(await set(KV, KEY(id) + ':' + i, buf.subarray(i * RAW, (i + 1) * RAW).toString('base64'), ttl))) throw new Error('chunk');
    if (!(await set(KV, KEY(id), JSON.stringify(Object.assign({}, meta, { id, bytes: buf.length, n, member })), ttl))) throw new Error('meta');
    return id;
  } catch (e) {
    console.error('[song-share] store: ' + (e && e.message));
    await drop(id, n, member);
    return '';
  }
}
const marks = async (ms) => (ms.length ? (await KV.kvPipeline([['MGET'].concat(ms.map((m) => COPY(m.split('|')[0])))]))[0] : null) || [];
/** ما يجوز أن تُزيحه نسخة عبرت وحدها: المستلَم، ونسخة حساب آخر مضت عليها ٦ ساعات ولم يأخذها أحد (صاحب جهاز واحد لا يستلم أبدًا، فكانت توقف النقل عن الكلّ أسبوعًا) */
async function spare(ms, t, who) {
  const r = await KV.kvPipeline([['ZRANGEBYSCORE', IDX, '-inf', String(Math.floor(Date.now() / 1000) + SHARE_TTL - 6 * 3600)]]), aged = new Set((Array.isArray(r[0]) ? r[0] : []).map(String));
  return ms.filter((m, i) => t[i] === '1' || (t[i] !== 'a' && m.split('|')[3] !== who && aged.has(m)));
}
/** كم بايتًا يسع المكان لنسخة تعبر وحدها — يُسأل قبل الرفع فلا تُصرف بايتات ولا حصّة */
async function room(owner) {
  const who = crypto.createHash('sha256').update(String(owner || '').toLowerCase()).digest('hex').slice(0, 12), cap = envMb('SONG_STORE_MB', 60);
  const r = await KV.kvPipeline([['ZREMRANGEBYSCORE', IDX, '-inf', String(Math.floor(Date.now() / 1000))], ['ZRANGE', IDX, '0', '-1']]);
  if (!Array.isArray(r[1])) return 0;
  const all = r[1].map(String), cs = all.filter((m) => m.split('|')[1] === 'c'), go = new Set(cs.length ? await spare(cs, await marks(cs), who) : []), stay = all.filter((m) => !go.has(m)), sum = (a) => a.reduce((n, m) => n + (Number(m.split('|')[2]) || 0), 0), mine = stay.filter((m) => m.split('|')[1] === 'c');
  const left = Math.min(cap / 2 - sum(mine), cap - sum(stay), require('./_owner.js').isOwnerName(owner) ? cap : cap / 4 - sum(mine.filter((m) => m.split('|')[3] === who)));
  return Math.max(0, Math.floor((left - 3 * 4100) * 3 / 4));
}
async function drop(id, n, member) {
  const cmds = [['DEL', KEY(id)].concat(Array.from({ length: n }, (_, i) => KEY(id) + ':' + i))];
  if (member) cmds.push(['ZREM', IDX, member]);
  try { await KV.kvPipeline(cmds); } catch (e) { require('./_swallow.js').swallow(e, '_lib/song-share:drop'); /* تنتهي أعمارها وحدها */ }
}
async function putDraft(owner, meta, buf) {
  if (!buf || buf.length > MAX_DRAFT) return '';
  return put('d', Object.assign({ owner }, meta), buf, DRAFT_TTL);
}
async function load(id) { return idOk(id) ? KV.kvGetJSON(KEY(id), { strict: true }) : null; }

/* ───── الصوت بمدى ───── */
function parseRange(h, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(h || '').trim());
  if (!m || (!m[1] && !m[2])) return null;
  let start, end;
  if (!m[1]) { const n = Number(m[2]); if (!(n > 0)) return false; start = Math.max(0, size - n); end = size - 1; }
  else { start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1; }
  return start <= end && start < size ? { start, end } : false;
}
async function audio(req, res) {
  let meta = null;
  try { meta = await load(req.query.id); } catch (e) { res.status(503).json({ error: 'unavailable' }); return; }
  if (!meta || meta.pass || !(meta.bytes > 0)) { res.status(404).json({ error: 'not_found' }); return; }
  const rg = parseRange(req.headers && req.headers.range, meta.bytes);
  res.setHeader('Accept-Ranges', 'bytes');
  if (rg === false) { res.setHeader('Content-Range', 'bytes */' + meta.bytes); res.status(416).end(); return; }
  const start = rg ? rg.start : 0, end = rg ? rg.end : meta.bytes - 1;
  const piece = async (i) => {
    const s = await KV.kvGetRaw(KEY(meta.id) + ':' + i);
    if (!s) throw new Error('chunk_missing');
    const b = Buffer.from(String(s), 'base64'), at = i * RAW;
    return b.subarray(Math.max(0, start - at), Math.min(b.length, end + 1 - at));
  };
  let i = Math.floor(start / RAW);
  const last = Math.floor(end / RAW);
  let first;
  try { first = await piece(i); } catch (e) { res.status(503).json({ error: 'unavailable' }); return; } // قبل الرؤوس
  res.setHeader('Content-Type', meta.mime || 'audio/mpeg');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', meta.pub ? 'private, max-age=600' : 'private, no-store');
  res.setHeader('Content-Length', String(end - start + 1));
  if (rg) res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + meta.bytes);
  res.status(rg ? 206 : 200);
  if (i === last || typeof res.write !== 'function') {
    const all = [first];
    for (i++; i <= last; i++) all.push(await piece(i));
    res.end(Buffer.concat(all));
    return;
  }
  if (res.flushHeaders) res.flushHeaders();
  res.write(first);
  try { for (i++; i <= last; i++) res.write(await piece(i)); res.end(); }
  catch (e) { console.error('[song-share] stream: ' + (e && e.message)); if (res.destroy) res.destroy(); else res.end(); } // طول ناقص يفشل عند العميل ولا يُحسب أغنية كاملة
}

async function photo(req, res) {
  let meta = null, im = null;
  try { meta = await load(req.query.id); if (meta && meta.pub && meta.photo) im = await require('./img-share.js').getImage(meta.photo); } catch (e) { res.status(503).json({ error: 'unavailable' }); return; }
  if (!im || !im.b64) { res.status(404).json({ error: 'not_found' }); return; }
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=600');
  res.status(200).send(Buffer.from(im.b64, 'base64'));
}
const photoPath = (meta) => '/api/media?action=song&op=photo&id=' + meta.id;

/* ───── النشر ───── */
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
function isMp3(b) { return b.length > 2000 && ((b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0)); }
function cleanLines(lines) {
  const { clip } = require('./song.js');
  let prev = 0;
  return (Array.isArray(lines) ? lines : []).slice(0, 300).map((l) => {
    const o = { t: clip(l && l.t, 160) }, s = Number(l && l.s);
    if (l && l.s != null && Number.isFinite(s) && s >= prev && s < 900) { o.s = Math.round(s * 100) / 100; prev = s; }
    if (l && l.u) o.u = 1; // v-song-sung: لم يُغنَّ ← لا يُضاء في صفحة الإهداء
    return o;
  }).filter((l) => l.t);
}
async function publish(req, res, body) {
  const { clip, isQuran, TYPES } = require('./song.js');
  const { gateShare, refundShare } = require('./share-gate.js');
  const buf = Buffer.isBuffer(body.audio) ? body.audio : Buffer.alloc(0); // إطار song.js: JSON ثمّ «\n» ثمّ البايتات
  if (buf.length > MAX_AUDIO) { res.status(413).json({ error: 'song_share_big' }); return; }
  const lines = cleanLines(body.lines);
  if (!isMp3(buf) || !lines.length || isQuran(lines.map((l) => l.t).join(' '))) { res.status(400).json({ error: 'bad_data' }); return; }
  let photo = typeof body.photo === 'string' ? body.photo : '';
  if (photo && (photo.length > MAX_PHOTO_B64 || !B64.test(photo) || photo.slice(0, 4) !== '/9j/')) { res.status(400).json({ error: 'song_photo_bad' }); return; }
  const user = await gateShare(req, res, body, 'share-song', DAILY_SHARES, Math.ceil(buf.length * 4 / 3) + photo.length);
  if (!user) return;
  const img = require('./img-share.js');
  let photoId = '';
  if (photo) {
    photoId = await img.putImage(photo, 'image/jpeg', body.pw, body.ph, SHARE_TTL);
    if (!photoId) { await refundShare(req, body, 'share-song'); res.status(503).json({ error: 'song_share_full' }); return; }
  }
  const id = await put('s', {
    owner: user, pub: 1, mime: 'audio/mpeg', title: clip(body.title, 60), to: clip(body.to, 40),
    type: Object.prototype.hasOwnProperty.call(TYPES, String(body.type)) ? String(body.type) : '', lines, photo: photoId, at: Date.now(),
  }, buf, SHARE_TTL);
  if (!id) {
    if (photoId) { try { await img.delImage(photoId); } catch (e) { require('./_swallow.js').swallow(e, '_lib/song-share:photo'); } }
    await refundShare(req, body, 'share-song');
    res.status(503).json({ error: 'song_share_full' });
    return;
  }
  res.status(200).json({ id, url: require('./_site.js').siteUrl() + '/song?id=' + id, days: 7 });
}
async function unpublish(req, res, body, user) {
  const meta = await load(body.id);
  if (!meta) { res.status(200).json({ ok: true }); return; }
  const me = String(user).toLowerCase();
  let own = String(meta.owner).toLowerCase();
  if (own !== me) own = (await require('./auth.js').liveAccount(own)).key; // غيّر اسمه بعد النشر: الاسم القديم يشير إلى الجديد
  if (own !== me) { res.status(403).json({ error: 'forbidden' }); return; }
  /* الصورة ثمّ السجلّ حذف صارم: تعذّر = يرمي فـ503، ويبقى زرّ الإيقاف عند صاحبها — لا «توقّف» والصفحة تعمل */
  if (meta.photo) await require('./img-share.js').delImage(meta.photo, { strict: true });
  await KV.kvDel(KEY(meta.id), { strict: true });
  await drop(meta.id, Number(meta.n) || 0, meta.member);
  res.status(200).json({ ok: true });
}

/** لحذف الحساب: مفاتيح كلّ أغنية له (رابط أو نسخة استرجاع) بصوتها وصورتها. قراءة وحدها؛ عطل القراءة يرمي. */
async function ownedSongKeys(kv, keys) { // { keys للحذف، members أعضاؤها في فهرس الميزانيّة }
  const metas = (await kv.kvList('db/song/')).filter((k) => /^db\/song\/[a-f0-9]{20}$/.test(k)), out = [], members = [];
  for (let i = 0; i < metas.length; i += 16) {
    const part = metas.slice(i, i + 16), recs = await Promise.all(part.map((k) => kv.kvGetJSON(k, { strict: true })));
    recs.forEach((m, j) => {
      if (!m || !keys.has(String(m.owner || '').trim().toLowerCase())) return;
      out.push(part[j]);
      if (m.member) members.push(String(m.member));
      for (let c = 0; c < (Number(m.n) || 0); c++) out.push(part[j] + ':' + c);
      if (/^[a-f0-9]{6,24}$/.test(String(m.photo || ''))) out.push('db/img/' + m.photo);
    });
  }
  return { keys: out, members };
}

/* ───── الصفحة ───── */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function page(req, res) {
  let meta = null;
  try { meta = await load(req.query.id); } catch (e) { meta = null; }
  if (meta && !meta.pub) meta = null; // نسخة الاسترجاع ليست صفحة
  const site = require('./_site.js').siteUrl();
  const title = meta ? (meta.title || 'om ai') + (meta.to ? ' — 🎁 ' + meta.to : '') : 'om ai';
  const desc = meta ? meta.lines.slice(0, 2).map((l) => l.t).join(' · ') : 'om ai';
  const image = meta && meta.photo ? site + photoPath(meta) : site + '/icons/og-omran.jpg';
  const pub = meta ? { id: meta.id, title: meta.title, to: meta.to, lines: meta.lines, photo: meta.photo ? photoPath(meta) : '', audio: '/api/media?action=song&op=audio&id=' + meta.id } : null;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.status(meta ? 200 : 404).send('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(title) + '</title><meta name="robots" content="noindex"><meta name="description" content="' + esc(desc) + '">'
    + '<meta property="og:type" content="website"><meta property="og:site_name" content="om ai"><meta property="og:title" content="' + esc('🎵 ' + title) + '"><meta property="og:description" content="' + esc(desc) + '">'
    + (meta ? '<meta property="og:url" content="' + esc(site + '/song?id=' + meta.id) + '">' : '')
    + '<meta property="og:image" content="' + esc(image) + '"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0d0b14">'
    + '<link rel="icon" href="/icons/icon-192.png"><link rel="stylesheet" href="/css/song-page.css?v=1"></head><body>'
    + '<main id="app"></main><script type="application/json" id="song">' + JSON.stringify(pub).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ') + '</script>'
    + '<script src="/js/song-page.js?v=2"></script></body></html>');
}

/* ───── توقيت الأسطر: التفريغ للأزمنة وحدها، والمعروض كلمات صاحب الأغنية دائمًا ───── */
/** words: [{w, s}] بالترتيب. محاذاة كلمات الأسطر بكلمات التفريغ (أطول تتابع مشترك متسامح) ثمّ زمن أوّل كلمة مطابقة في كلّ سطر.
    أقلّ من ٤٠٪ من الأسطر مطابقة = null (توزيع العميل أصدق من توقيت مخترَع). الأزمنة لا ترجع إلى الوراء. */
function alignLines(lines, words, dur) {
  const { norm } = require('./song.js');
  const L = [];
  lines.forEach((t, li) => norm(t).split(' ').filter(Boolean).forEach((w, wi) => L.push({ w, li, wi })));
  const W = (words || []).map((x) => ({ w: norm(x && x.w).replace(/ /g, ''), s: Number(x && x.s) })).filter((x) => x.w && Number.isFinite(x.s));
  if (!L.length || !W.length) return null;
  const same = (a, b) => {
    if (a === b) return 1;
    const x = a.replace(/^(?:وال|ال|و|ف|ب|ل)(?=..)/, ''), y = b.replace(/^(?:وال|ال|و|ف|ب|ل)(?=..)/, '');
    if (x === y) return 0.9;
    const n = Math.min(x.length, y.length);
    if (n < 3) return 0;
    let k = 0; while (k < n && x[k] === y[k]) k++;
    return k >= 3 && k / Math.max(x.length, y.length) >= 0.6 ? 0.6 : 0;
  };
  const n = L.length, m = W.length, D = Array.from({ length: n + 1 }, () => new Float32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    const q = same(L[i].w, W[j].w);
    D[i][j] = Math.max(D[i + 1][j], D[i][j + 1], q ? q + D[i + 1][j + 1] : 0);
  }
  const at = new Array(lines.length).fill(null), used = new Set(), hit = lines.map(() => []);
  for (let i = 0, j = 0; i < n && j < m;) {
    const q = same(L[i].w, W[j].w);
    if (q && Math.abs(D[i][j] - (q + D[i + 1][j + 1])) < 1e-4) { if (at[L[i].li] == null) at[L[i].li] = Math.max(0, W[j].s - L[i].wi * 0.4); used.add(j); hit[L[i].li].push(j); i++; j++; }
    else if (D[i + 1][j] >= D[i][j + 1]) i++;
    else j++;
  }
  /* كلمة واحدة لا تثبّت سطرًا من أربع كلمات فأكثر: «في» من جملة مختلَقة («اشتركوا في القناة») ثبّتت سطرًا في أغنيتين حقيقيّتين قبل موضعه بثوانٍ وقسمت الفجوة */
  { const nw = lines.map((t) => norm(t).split(' ').filter(Boolean).length); hit.forEach((h, li) => { if (nw[li] >= 4 && h.length === 1) { at[li] = null; used.delete(h[0]); } }); }
  if (at.filter((x) => x != null).length < Math.max(1, Math.ceil(lines.length * 0.4))) return null;
  const len = lines.map((t) => norm(t).length + 4), out = at.slice(), unsung = new Array(lines.length).fill(false);
  for (let i = 0, prev = 0; i < out.length; i++) { if (out[i] != null) { if (out[i] < prev) out[i] = null; else prev = out[i]; } }
  /* v-song-sung، مصحَّحة بـv-song-relisten: التفريغ يفوّت نوافذ كاملة من غناء حقيقيّ (قيس على أغنيتين: ٢٥ث و٤٥ث مغنّاة لم يُفرَّغ منها حرف)،
     فـ«لم يُسمع» ليس «لم يُغنَّ» — قاعدة «لم يُسمع» أخفت أسطرًا مغنّاة وأُلغيت. الباقي:
     (١) سطر بلا مطابقة لكن سُمع كلام في مكانه الملاصق لجاره المطابق (بعده مباشرة أو قبل الذي يليه) = غُنّي وأخطأه التفريغ: يأخذ زمن ما سُمع؛
     (٢) ما بقي يُوزَّع بين جاريه بطوله، ولا يُعلَّم «لم يُغنَّ» إلّا آخر الكلمات حين لا يسعه ما بقي من التسجيل ولو بضعف سرعة الأغنية (كلمات أطول من التسجيل). له زمن (العميل القديم يحتاجه) وعلامة تمنع عرضه */
  const wc = lines.map((t) => Math.max(1, norm(t).split(' ').filter(Boolean).length));
  const gaps = []; for (let k = 0; k + 1 < at.length; k++) if (out[k] != null && out[k + 1] != null && out[k + 1] > out[k]) gaps.push((out[k + 1] - out[k]) / wc[k]);
  gaps.sort((a, b) => a - b);
  const pace = Math.max(0.25, Math.min(1.2, gaps.length ? gaps[Math.floor((gaps.length - 1) / 2)] : 0.5)); // ثوانٍ للكلمة بوسيط الأسطر المطابقة
  const free = []; for (let j = 0; j < m; j++) if (!used.has(j)) free.push(W[j].s);
  const inside = (a, b) => free.filter((s) => s > a && s <= b), enough = (n, k) => n >= Math.max(1, Math.ceil(wc[k] * 0.3));
  for (let i = 0; i < out.length; i++) {
    if (out[i] != null) continue;
    let b = i; while (b < out.length && out[b] == null) b++;
    let a = i, c = b;
    if (i) for (let t = out[i - 1] + wc[i - 1] * pace * 0.6; a < c; a++) { const h = inside(t, Math.min(t + wc[a] * pace * 1.6 + 1.5, b < out.length ? out[b] - 0.01 : Infinity)); if (!enough(h.length, a)) break; out[a] = h[0]; t = h[0] + wc[a] * pace * 0.6; }
    if (b < out.length) for (let t = out[b]; c > a; c--) { const k = c - 1, h = inside(Math.max(a ? out[a - 1] : 0, t - wc[k] * pace * 1.6 - 1), t - 0.01); if (!enough(h.length, k)) break; out[k] = h[0]; t = h[0]; }
    i = b - 1;
  }
  const heard = out.map((x) => x != null); // مطابَق أو سُمع في مكانه: ما عداه فجوة يُعاد سماعها (timeLines)
  for (let i = 0; i < out.length; i++) {
    if (out[i] != null) continue;
    let b = i; while (b < out.length && out[b] == null) b++;
    const from = i ? out[i - 1] : 0, to = b < out.length ? out[b] : Math.max(from + (b - i) * 3, Number(dur) || 0);
    let need = 0; for (let k = i; k < b; k++) need += wc[k];
    /* آخر الأغنية وحده، والمدّة معروفة: بين جارين «لا يسعه الوقت» كان في كلّ ما قيس عَرَضَ جار ثُبّت في غير موضعه لا سطرًا لم يُغنَّ (خاتمة دريل حقيقيّ أُخفيت به) */
    if (b === out.length && Number(dur) > 0 && Number(dur) - from - (i ? wc[i - 1] * pace * 0.6 : 0) < need * pace * 0.5) for (let k = i; k < b; k++) unsung[k] = true;
    const startLen = i ? len[i - 1] : 0;
    let total = startLen; for (let k = i; k < b; k++) total += len[k];
    let acc = startLen;
    for (let k = i; k < b; k++) { out[k] = from + (to - from) * (acc / (total || 1)); acc += len[k]; }
    i = b - 1;
  }
  const res = out.map((x) => Math.round(x * 100) / 100);
  Object.defineProperty(res, 'unsung', { value: unsung }); // خارج العدّ: المصفوفة تبقى أزمنة كما كانت
  Object.defineProperty(res, 'heard', { value: heard });
  return res;
}
/** نداء تفريغ واحد: { words: [{w, s}], dur } أو { fail: رمز الردّ } */
async function hear(key, buf, mime, name, ms) {
  const form = new FormData();
  form.append('file', new Blob([buf], { type: mime || 'audio/mpeg' }), name || 'song.mp3');
  form.append('model', 'whisper-large-v3');
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'word');
  const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: form, signal: AbortSignal.timeout(Math.max(3000, ms)) });
  if (!r.ok) { console.error('[song-share] timing ' + r.status); return { fail: r.status }; }
  const d = await r.json();
  return { words: (d.words || []).map((w) => ({ w: w.word, s: Number(w.start) })), dur: Number(d.duration) || 0 };
}
/* v-song-relisten (أوّل أغانٍ حقيقيّة قيست، ٢٩ ديسمبر ٢٠٢٦): المحرّك غنّى كلّ الكلمات في مواضعها، والتفريغ أسقط نافذة كاملة تبدأ بعزف —
   فكانت أسطرها تُوزَّع بالتخمين («شوف الفرق الصوت والكتابة»). كلّ فجوة يُعاد سماعها بقطع ٢٨ث تبدأ كلّ ٧ث على طولها: القطعة التي تبدأ عند الغناء تُفرَّغ.
   ثمانٍ على الأكثر، أربعًا أربعًا، وبمهلة؛ فشلها = التوقيت الأوّل كما هو. */
const PIECE = 28, STRIDE = 7, MAX_PIECES = 8, HOLE = 8, QUIET = 12;
/** فجوات الأسطر: أسطر متتالية لم تُسمع بين جارين مسموعين بينهما ٨ث فأكثر (أو من أوّل الأغنية، أو إلى آخرها) */
function holesOf(times, n, dur) {
  if (!times) return [[0, dur]];
  const out = [], h = times.heard || [];
  for (let i = 0; i < n; i++) {
    if (h[i]) continue;
    let b = i; while (b < n && !h[b]) b++;
    const from = i ? times[i - 1] : 0, to = b < n ? times[b] : dur;
    if (to - from >= HOLE) out.push([from, to]);
    i = b - 1;
  }
  return out;
}
/** فجوات التفريغ: ١٢ث فأكثر بلا كلمة مسموعة وفي الأغنية سطر لم يُسمع — نافذة سقطت وجاراها ثُبّتا في غير موضعهما فلا تظهر بين الأسطر */
function quietOf(times, n, dur, words) {
  const out = [], h = (times && times.heard) || [];
  if (!times || !h.slice(0, n).some((x) => !x)) return out;
  let prev = 0;
  for (const x of (words || []).map((w) => Number(w && w.s)).filter(Number.isFinite).sort((p, q) => p - q).concat([dur])) { if (x - prev >= QUIET) out.push([prev, x]); prev = Math.max(prev, x); }
  return out;
}
/** قطع كلّ فجوة على طولها (لا تبدأ من الصفر: نافذة السماع الأوّل نفسها)، ثمّ حصّة لكلّ فجوة من الثماني، متباعدةً فيها بالتساوي */
function piecesOf(holes, dur, room) {
  const max = Math.max(0, Math.min(MAX_PIECES, room == null ? MAX_PIECES : room));
  if (!Number.isFinite(dur) || !(dur > 0) || !max) return [];
  const per = [];
  for (const [from, to] of holes) {
    if (!Number.isFinite(from) || !Number.isFinite(to)) continue;
    const end = Math.min(dur, to), list = [];
    for (let s = Math.max(3, from - 2), k = 0; s < end - 3 && k < 64; s += STRIDE, k++) if (Math.min(dur, s + PIECE) - s >= 5 && !per.some((l) => l.some((q) => Math.abs(q[0] - s) < 3))) list.push([s, Math.min(dur, s + PIECE)]);
    if (list.length) per.push(list);
  }
  const quota = per.map(() => 0);
  for (let left = max, any = true; left > 0 && any;) { any = false; let best = -1; per.forEach((l, i) => { if (quota[i] < l.length && (best < 0 || quota[i] / l.length < quota[best] / per[best].length)) best = i; }); if (best >= 0) { quota[best]++; left--; any = true; } }
  return per.reduce((out, l, i) => out.concat(Array.from({ length: quota[i] }, (_, j) => l[Math.floor(j * l.length / quota[i])])), []);
}
/** كلمات السماع الأوّل وما أُعيد سماعه (قائمة لكلّ سماع) بترتيب الزمن؛ الكلمة نفسها في الموضع نفسه من سماعين تُؤخذ مرّة، والمكرّرة في سماع واحد تبقى */
function mergeWords(lists) {
  const { norm } = require('./song.js'), all = [], out = [];
  (lists || []).forEach((l, src) => (l || []).forEach((x) => { if (x && Number.isFinite(Number(x.s))) all.push({ w: x.w, s: Number(x.s), src }); }));
  for (const x of all.sort((p, q) => p.s - q.s || p.src - q.src)) {
    const n = norm(x.w).replace(/ /g, '');
    if (!n || out.slice(-8).some((y) => y.n === n && y.src !== x.src && x.s - y.s < 0.7)) continue;
    out.push({ w: x.w, s: x.s, n, src: x.src });
  }
  return out.map((x) => ({ w: x.w, s: x.s }));
}
async function timeLines(buf, mime, lines, opt) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const raw = Number(opt && opt.budgetMs), t0 = Date.now(), budget = Math.max(8000, Math.min(40000, Number.isFinite(raw) ? raw : 25000)), left = () => budget - (Date.now() - t0);
  const first = await hear(key, buf, mime, 'song.mp3', Math.min(15000, budget));
  if (!first || first.fail) return null;
  const C = require('./song-cut.js').cutter(buf), dur = first.dur || (C && C.dur) || 0, span = C ? Math.min(dur, C.dur) : 0;
  const times = alignLines(lines, first.words, dur);
  let pieces = [];
  if (span > 0 && lines.length) { pieces = piecesOf(holesOf(times, lines.length, span), span); pieces = pieces.concat(piecesOf(quietOf(times, lines.length, span, first.words), span, MAX_PIECES - pieces.length).filter((p) => !pieces.some((q) => Math.abs(q[0] - p[0]) < 3))); }
  const got = [];
  for (let i = 0, full = false; i < pieces.length && !full && left() > 6000; i += 4) {
    const wave = await Promise.all(pieces.slice(i, i + 4).map(async ([a, b]) => {
      try { const p = C.cut(a, b), r = p && await hear(key, p.buf, p.mime, p.name, Math.min(10000, left() - 1000)); if (r && r.fail === 429) full = true; return r && r.words ? r.words.map((w) => ({ w: w.w, s: w.s + p.from })) : null; }
      catch (e) { return null; /* guard-ok — قطعة لم تُسمع (مهلة أو شبكة): الباقي يكفي أو يبقى التوقيت الأوّل */ }
    }));
    wave.forEach((w) => { if (w) got.push(w); }); // ٤٢٩ = حصّة الخدمة امتلأت (يشاركها الإملاء الصوتيّ): لا موجة ثانية
  }
  if (!got.length) return times;
  const again = alignLines(lines, mergeWords([first.words].concat(got)), dur), count = (t, k) => (t && t[k] ? t[k].filter(Boolean).length : 0);
  console.error('[song-share] relisten ' + got.length + '/' + pieces.length + ' pieces, lines heard ' + count(times, 'heard') + ' -> ' + count(again, 'heard') + ' of ' + lines.length);
  return again && count(again, 'heard') >= count(times, 'heard') && count(again, 'unsung') <= count(times, 'unsung') ? again : times;
}

/** قاعدة ممتلئة: النسخ العابرة أوّل ما يُمحى (media-purge) */
async function dropCopies(kv) {
  const r = await kv.kvPipeline([['ZRANGE', IDX, '0', '-1']]);
  for (const m of (Array.isArray(r[0]) ? r[0] : []).map(String).filter((x) => x.split('|')[1] === 'c')) {
    const [id, , b] = m.split('|');
    await kv.kvPipeline([['DEL', KEY(id)].concat(Array.from({ length: Math.ceil(Number(b) / RAW) }, (_, i) => KEY(id) + ':' + i)), ['ZREM', IDX, m]]);
  }
}
/** بايتات سجلّ كاملة، أو null لو سقطت منه قطعة */
async function bytes(meta) {
  const all = await Promise.all(Array.from({ length: meta.n }, (_, i) => KV.kvGetRaw(KEY(meta.id) + ':' + i)));
  const b = all.every(Boolean) ? Buffer.concat(all.map((s) => Buffer.from(String(s), 'base64'))) : null;
  return b && b.length === meta.bytes ? b : null;
}
module.exports = { KEY, COPY, marks, room, drop, bytes, dropCopies, DRAFT_TTL, SHARE_TTL, RAW, MAX_AUDIO, DAILY_SHARES, IDX, put, putDraft, load, parseRange, audio, photo, publish, unpublish, ownedSongKeys, page, alignLines, timeLines, cleanLines, holesOf, quietOf, piecesOf, mergeWords };
