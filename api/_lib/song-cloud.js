'use strict';
/* v-song-cloud (المالك ٢٦ ديسمبر ٢٠٢٦: «أبيها تشتغل على كل أجهزتي» ثمّ «الي اريده مجاني»): نسخة دائمة من الأغنية في مخزن كائنات خارج
   Redis (بروتوكول S3؛ يوافقه Backblaze B2 المجّانيّ وغيره)، لصاحبها وحده. المسار نفسه /api/media?action=song وكلّ الأوامر POST برمز الدخول:
     keep    {id, bytes, mime, chat} ← حجز المساحة: off · done · full · big · later · go (ومعه أوّل قطعة ناقصة)
     part    {id, i} + البايتات ← قطعة PART (سقف جسم الطلب في المنصّة ٤٫٥ م.ب، فلا رفع دفعة واحدة ولا CORS على المخزن)
     pull    {id, i} ← القطعة i وعدد القطع في الرأس
     forget  {ids} ← حذف مع المحادثة
     tidy    ← يحذف ما لم يعد في محادثاته (حُذفت من جهاز آخر، أو سقطت البطاقة بتعديل رسالة، أو رفع لم يكتمل)، ويردّ ما هو محفوظ فعلًا
   بلا المفاتيح الأربعة (SONG_CLOUD_*) الأوامر نفسها في song-pass.js: نسخة عابرة أسبوعًا. الفهرس زِد‌سِت واحد «id|n|bytes|بصمة صاحبه|رفعة»: منه السقف الكلّيّ وسقف
   الحساب وجرد حذف الحساب. السقف دون العشرة المجّانيّة؛ امتلأ = الأغنية تبقى على جهازها، ولا تُحذف أغنية أحد لتسع أخرى. */
const crypto = require('crypto');
const KV = require('./kv.js');

const PART = 4 * 1024 * 1024;
const MAX_FILE = 40 * 1024 * 1024;
const DAILY_KEEPS = 60, GRACE = 48 * 3600000;
const IDX = 'db/song-cloud/idx', TRASH = 'db/song-cloud/trash';
const KEY = (id) => 'db/song-cloud/m/' + id;
const idOk = (id) => /^sd[a-f0-9]{24}$/.test(String(id || ''));
const env = (n) => String(process.env['SONG_CLOUD_' + n] || '').trim();
const num = (n, dflt) => { const v = Number(env(n)); return env(n) && Number.isFinite(v) && v >= 0 ? v : dflt; };
const whoOf = (owner) => crypto.createHash('sha256').update(String(owner || '').trim().toLowerCase()).digest('hex').slice(0, 16);

/* ───── المخزن: توقيع SigV4 على الرأس ───── */
function conf() {
  const ep = env('ENDPOINT').replace(/\/+$/, ''), c = { bucket: env('BUCKET'), key: env('KEY_ID'), secret: env('KEY') };
  if (!ep || !c.bucket || !c.key || !c.secret) return null;
  try { c.base = new URL(/^https?:\/\//.test(ep) ? ep : 'https://' + ep); } catch (e) { return null; }
  c.region = env('REGION') || (/^s3\.([a-z0-9-]+)\.backblazeb2\.com$/.exec(c.base.hostname) || [0, 'us-east-1'])[1];
  return c;
}
const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (x) => '%' + x.charCodeAt(0).toString(16).toUpperCase());
function sign(c, method, path, query, hash, now) {
  const at = new Date(now).toISOString().replace(/[-:]|\.\d{3}/g, ''), day = at.slice(0, 8), scope = day + '/' + c.region + '/s3/aws4_request';
  const qs = Object.keys(query).sort().map((k) => enc(k) + '=' + enc(query[k])).join('&');
  const names = 'host;x-amz-content-sha256;x-amz-date';
  const canon = [method, path, qs, 'host:' + c.base.host, 'x-amz-content-sha256:' + hash, 'x-amz-date:' + at, '', names, hash].join('\n');
  const mac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
  const text = ['AWS4-HMAC-SHA256', at, scope, crypto.createHash('sha256').update(canon).digest('hex')].join('\n');
  const sig = crypto.createHmac('sha256', mac(mac(mac(mac('AWS4' + c.secret, day), c.region), 's3'), 'aws4_request')).update(text).digest('hex');
  return { qs, headers: { 'x-amz-date': at, 'x-amz-content-sha256': hash, Authorization: 'AWS4-HMAC-SHA256 Credential=' + c.key + '/' + scope + ', SignedHeaders=' + names + ', Signature=' + sig } };
}
async function s3(method, object, query, body, ms) {
  const c = conf(), path = '/' + enc(c.bucket) + (object ? '/' + object.split('/').map(enc).join('/') : '');
  const s = sign(c, method, path, query || {}, crypto.createHash('sha256').update(body || '').digest('hex'), Date.now());
  const r = await fetch(c.base.origin + path + (s.qs ? '?' + s.qs : ''), { method, headers: s.headers, body: body || undefined, signal: AbortSignal.timeout(ms || 60000) });
  if (r.ok) return r;
  const text = await r.text().catch(() => ''), code = (/<Code>([^<]{1,60})/.exec(text) || [0, ''])[1];
  throw Object.assign(new Error('store ' + method + ' ' + r.status + ' ' + code), { status: r.status, code, full: /cap.?exceeded|storage cap|QuotaExceeded|usage cap/i.test(text) });
}
const dirOf = (member) => { const p = String(member).split('|'); return 'songs/' + p[0] + '/' + p[4] + '/'; }; // لكلّ رفعة مجلّدها: حذف رفعة قديمة لا يصل رفعة أحدث للأغنية نفسها
/** حذف نهائيّ: المخزن قد يحفظ النسخ القديمة، وحذف بالاسم وحده يخفيها وتبقى تُحسب من المجّانيّ — فتُجرد نسخ الأغنية وتُحذف كلّ واحدة */
async function wipe(member) {
  const dir = dirOf(member), n = Number(member.split('|')[1]) || 0;
  let list = null;
  try { list = await (await s3('GET', '', { versions: '', prefix: dir, 'max-keys': '1000' }, null, 15000)).text(); }
  catch (e) { if (e.status !== 501 && e.status !== 400) throw e; } // مخزن بلا نسخ
  if (list != null) {
    const found = [...list.matchAll(/<(Version|DeleteMarker)>([\s\S]*?)<\/\1>/g)].map((m) => ({ k: (/<Key>([^<]+)/.exec(m[2]) || [])[1], v: (/<VersionId>([^<]+)/.exec(m[2]) || [])[1] }));
    for (const f of found) if (f.k && f.k.startsWith(dir)) await s3('DELETE', f.k, f.v && f.v !== 'null' ? { versionId: f.v } : {}, null, 15000);
    if (/<IsTruncated>true/.test(list)) throw new Error('store list truncated');
    return;
  }
  for (let i = 0; i < n; i++) await s3('DELETE', dir + i, {}, null, 15000);
}

/* ───── الحذف: السجلّ أوّلًا (لا تُقرأ بعدها)، ثمّ البايتات؛ وما تعذّر حذفه يبقى محسوبًا في السلّة حتّى يُحذف ───── */
async function toss(members, kv) { // سريع: من هنا لا تُقرأ
  if (!members.length) return;
  const k = kv || KV;
  if (typeof (await k.kvPipeline([['SADD', TRASH].concat(members)]))[0] !== 'number') throw new Error('trash'); // أمر فشل وحده يرجع null بلا رمي: بلا سلّة لا يُمحى السجلّ
  await k.kvPipeline([['DEL'].concat(members.map((m) => KEY(m.split('|')[0])))]);
}
async function erase(members, kv) { await toss(members, kv); await sweep(members, kv); }
async function sweep(members, kv) {
  const until = Date.now() + 25000; // ما بقي في السلّة يحذفه الجرد اليوميّ (drain)
  let bad = 0;
  if (!conf()) return;
  for (const m of members) {
    if (Date.now() > until) return;
    try { await wipe(m); await (kv || KV).kvPipeline([['ZREM', IDX, m], ['SREM', TRASH, m]]); }
    catch (e) { console.error('[song-cloud] wipe: ' + (e && e.message)); if (++bad > 1) return; } // المخزن متوقّف: لا ننتظره لكلّ أغنية
  }
}
async function index(kv) {
  const r = await (kv || KV).kvPipeline([['ZRANGE', IDX, '0', '-1'], ['SMEMBERS', TRASH]]);
  if (!Array.isArray(r[0])) throw new Error('index'); // عدّ لا يُقرأ = لا حفظ
  return { all: r[0].map(String), trash: (Array.isArray(r[1]) ? r[1] : []).map(String) };
}

/* ───── الأوامر ───── */
/** الاسم الحيّ: من غيّر اسمه يفتح أغانيه القديمة، ومن حُذف حسابه لا يحفظ برمز قديم */
async function live(name) { const a = await require('./auth.js').liveAccount(name); return { key: a.key || String(name).toLowerCase(), gone: !!(a.user && a.user.deleted) }; }
async function mineOnly(id, me) {
  const m = idOk(id) ? await KV.kvGetJSON(KEY(id), { strict: true }) : null;
  if (!m) return { m: null };
  return m.owner === me || (await live(m.owner)).key === me ? { m } : { m: null, other: true };
}
async function daily(kind, who, add, max) {
  const k = 'db/song-cloud/d/' + kind + '/' + new Date().toISOString().slice(0, 10) + '/' + who, n = Number(await KV.kvIncrBy(k, add));
  if (n === add) await KV.kvExpire(k, 90000);
  return n <= max;
}
/** ما عُدّ اليوم بلا أن يزيد */
const spent = async (kind, who) => Number(await KV.kvGetRaw('db/song-cloud/d/' + kind + '/' + new Date().toISOString().slice(0, 10) + '/' + who)) || 0;
async function keep(req, res, body, me, user) {
  const id = String(body.id || ''), bytes = Math.trunc(Number(body.bytes));
  if (!idOk(id) || !(bytes > 0)) { res.status(400).json({ error: 'bad_data' }); return; }
  if (bytes > MAX_FILE) { res.status(200).json({ state: 'big' }); return; }
  const { m, other } = await mineOnly(id, me);
  if (other) { res.status(403).json({ error: 'forbidden' }); return; }
  if (m && m.got >= m.n) { res.status(200).json({ state: 'done' }); return; }
  if (m && m.bytes === bytes) { res.status(200).json({ state: 'go', from: m.got, part: PART }); return; }
  if (!(await daily('k', whoOf(me), 1, DAILY_KEEPS))) { res.status(200).json({ state: 'later' }); return; }
  if (m) await erase([m.member]); // رفع سابق لم يكتمل لملفّ آخر الحجم
  const n = Math.ceil(bytes / PART), who = whoOf(me), member = [id, n, bytes, who, crypto.randomBytes(4).toString('hex')].join('|');
  await KV.kvPipeline([['ZADD', IDX, String(Math.floor(Date.now() / 1000)), member]]); // يُحجز ثمّ يُعدّ: طلبان معًا لا يتجاوزان السقف
  let all = 0, his = 0;
  for (const x of (await index()).all) { const p = x.split('|'), b = Number(p[2]) || 0; all += b; if (p[3] === who) his += b; }
  const boss = require('./_owner.js').isOwnerName(me);
  if (all > num('GB', 9) * 1e9 || (!boss && his > num('USER_MB', 300) * 1e6)) { await KV.kvPipeline([['ZREM', IDX, member]]); res.status(200).json({ state: 'full' }); return; }
  const mime = /^audio\/[a-z0-9.+-]{1,40}$/i.test(String(body.mime || '')) ? String(body.mime) : ''; // نوع لا يعرفه المتصفّح يبقى مجهولًا: «mp3» مخترعة تُرسل M4A وOGG للسماع المدفوع بلا تحويل
  await KV.kvPutJSON(KEY(id), { owner: me, bytes, n, got: 0, mime, member, chat: String(body.chat || '').slice(0, 60), by: String(user).trim().toLowerCase(), at: Date.now() });
  res.status(200).json({ state: 'go', from: 0, part: PART });
}
async function part(req, res, body, me) {
  const { m } = await mineOnly(body.id, me), i = Number(body.i), buf = Buffer.isBuffer(body.audio) ? body.audio : Buffer.alloc(0);
  if (!m) { res.status(404).json({ error: 'not_found' }); return; }
  if (!Number.isInteger(i) || i < 0 || i >= m.n || i > m.got || buf.length !== (i < m.n - 1 ? PART : m.bytes - PART * (m.n - 1))) { res.status(400).json({ error: 'bad_data' }); return; }
  if (i === m.got) {
    try { await s3('PUT', dirOf(m.member) + i, {}, buf); }
    catch (e) { console.error('[song-cloud] put: ' + (e && e.message)); if (!e.full) throw e; await erase([m.member]); res.status(200).json({ state: 'full' }); return; }
    if (!(await KV.kvGetRaw(KEY(body.id), { strict: true }))) { await erase([m.member]); res.status(404).json({ error: 'not_found' }); return; } // حُذفت المحادثة أثناء الرفع: القطعة لا تبقى ولا يعود السجلّ
    m.got = i + 1;
    await KV.kvPutJSON(KEY(body.id), m);
  }
  res.status(200).json({ state: m.got >= m.n ? 'done' : 'go', from: m.got });
}
async function pull(req, res, body, me) {
  const { m } = await mineOnly(body.id, me), i = Number(body.i) || 0;
  if (!m || m.got < m.n || !Number.isInteger(i) || i < 0 || i >= m.n) { res.status(404).json({ error: 'not_found' }); return; }
  /* التنزيل المجّانيّ محدود أيضًا: سقف للكلّ في اليوم، وسقف لكلّ حساب فلا يأكله واحد */
  const size = Math.min(PART, m.bytes), mine = require('./_owner.js').isOwnerName(me) || (await daily('p', whoOf(me), size, num('USER_MB', 300) * 1e6));
  if (!mine || !(await daily('p', 'all', size, num('PULL_GB', 1) * 1e9))) { res.status(429).json({ error: 'daily_limit' }); return; }
  let buf;
  try { buf = Buffer.from(await (await s3('GET', dirOf(m.member) + i, {})).arrayBuffer()); }
  catch (e) { if (e.code !== 'NoSuchKey') throw e; await erase([m.member]); // الملفّ وحده مفقود؛ أمّا مخزن باسم خاطئ (NoSuchBucket) فعطل إعداد لا يمسح سجلّ أحد
    res.status(404).json({ error: 'not_found' }); return; }
  if (buf.length !== (i < m.n - 1 ? PART : m.bytes - PART * (m.n - 1))) throw new Error('short part');
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Song-Parts', String(m.n));
  res.setHeader('X-Song-Type', m.mime);
  res.status(200).send(buf);
}
async function forget(req, res, body, me) {
  const members = [];
  for (const id of (Array.isArray(body.ids) ? body.ids : []).slice(0, 40)) { const { m } = await mineOnly(id, me); if (m) members.push(m.member); }
  await erase(members);
  res.status(200).json({ ok: true });
}
/** محادثاته على الخادم هي الحكم، ولا يُحذف إلّا بدليل: محادثتها حُذفت، أو موجودة وليست فيها. محادثة لا يعرفها الخادم (قديمة سقطت من سقف
    المزامنة) تبقى أغنيتها. وتغيير الاسم لا ينقل المحادثات، فلا يُحكم على أغنية إلّا بمحادثات الاسم الذي حفظها. ومهلة يومين لمزامنة تأخّرت. */
async function tidy(req, res, body, me, user) {
  const ix = await index(), mine = ix.all.filter((x) => x.split('|')[3] === whoOf(me) && !ix.trash.includes(x)), dead = [], ids = [];
  if (ix.trash.length) await sweep(ix.trash.slice(0, 5));
  if (mine.length) {
    const by = String(user).trim().toLowerCase(), k = encodeURIComponent(by), strict = { strict: true };
    const rec = await KV.kvGetJSON('chats:' + k, strict), del = await KV.kvGetJSON('chats_deleted:' + k, strict);
    const chats = (rec && Array.isArray(rec.projects) ? rec.projects : []).filter(Boolean), text = JSON.stringify(chats), known = new Set(chats.map((p) => String(p.id)).concat(((del && del.ids) || []).map(String)));
    const metas = (await KV.kvPipeline([['MGET'].concat(mine.map((x) => KEY(x.split('|')[0])))]))[0];
    if (!Array.isArray(metas)) throw new Error('metas');
    for (let i = 0; i < mine.length; i++) {
      const x = mine[i], id = x.split('|')[0], m = metas[i] ? JSON.parse(metas[i]) : null, old = !m || Date.now() - m.at > GRACE;
      if (old && (!m || m.got < m.n || (m.by === by && m.chat && known.has(m.chat) && !text.includes(id)))) dead.push(x); else if (m && m.got >= m.n) ids.push(id);
    }
  }
  await erase(dead);
  res.status(200).json({ ids });
}
/** ما طلبته أجهزته (song-pass.js): هنا لا طلبات، فالنسخة دائمة */
async function wants(req, res) { res.status(200).json({ ids: [] }); }
const OPS = { keep, part, pull, forget, tidy, wants };
async function run(op, req, res, body, user) {
  const me = await live(user);
  if (me.gone) { res.status(401).json({ error: 'auth_required' }); return; }
  if (!conf()) { await require('./song-pass.js').run(op, res, body, me.key); return; }
  await OPS[op](req, res, body, me.key, user);
}

/** لحذف الحساب: أعضاء الفهرس لكلّ أسمائه. قراءة وحدها؛ عطل القراءة يرمي. */
async function owned(keys, kv) {
  if (!conf()) return [];
  const mine = new Set([...keys].map(whoOf));
  return (await index(kv)).all.filter((x) => mine.has(x.split('|')[3]));
}
/** الجرد اليوميّ (email-sweep) */
async function drain() { if (!conf()) return 'off'; const t = (await index()).trash; await sweep(t); return t.length; }
module.exports = { run, drain, toss, sweep, has: (op) => Object.prototype.hasOwnProperty.call(OPS, op), owned, erase, sign, conf, whoOf, daily, spent, idOk, PART, MAX_FILE };
