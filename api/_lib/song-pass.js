'use strict';
/* v-song-pass (المالك ٢٦ ديسمبر ٢٠٢٦: «اشغله في الهاتف بدون مفتاح»): الأغنية تعبر من جهاز صاحبها إلى أجهزته الأخرى عبر قاعدة البيانات نفسها،
   بلا مخزن خارجيّ ولا مفتاح. تعمل حين لا تُضبط مفاتيح SONG_CLOUD_*؛ ومعها يعمل song-cloud.js (نسخة دائمة). الأوامر نفسها:
     keep/part  نسخة عابرة أسبوعًا من أغنية جديدة، أو أغنية طلبها جهاز آخر
     pull       القطعة؛ وإن لم تكن هنا سُجّل طلبها ويردّ asked
     wants      ما طلبته أجهزته: الجهاز الذي فيه الملفّ يرفعه حين يُفتح
   كلّ قطعة سجلّ من نوع «c» داخل ميزانيّة SONG_STORE_MB نفسها (takeRoom): تتنحّى للأقدم فالأقدم حين يحتاج المساحةَ رابط إهداء أو نسخة استرجاع،
   فلا تزيد القاعدة بايتًا واحدًا فوق سقفها. ومن سقطت نسخته يطلبها جهازه ثانية. */
const crypto = require('crypto');
const KV = require('./kv.js');
const S = require('./song-share.js');
const { whoOf, daily, idOk, PART } = require('./song-cloud.js');

const DAYS = 7, TTL = DAYS * 86400;
const MAX_FILE = 10 * 1024 * 1024;   // بعد base64 دون ربع الميزانيّة (حصّة الحساب)
const DAILY_KEEPS = 20, DAY_USER = 200e6, DAY_ALL = 1e9;
const WANT = (me) => 'db/song-pass/w/' + whoOf(me);
const BIG = (me, id) => 'db/song-pass/big/' + whoOf(me) + '/' + id;
/** معرّف القطعة من صاحبها والأغنية: لا فهرس ثانٍ، ولا يصل إليها حساب آخر */
const partId = (me, id, i) => crypto.createHash('sha256').update('pass|' + whoOf(me) + '|' + id + '|' + i).digest('hex').slice(0, 20);
const now = () => Math.floor(Date.now() / 1000);
const count = (bytes) => Math.ceil(bytes / PART);

async function from(me, id, bytes) { // أوّل قطعة ناقصة
  for (let i = 0; i < count(bytes); i++) { const m = await S.load(partId(me, id, i)); if (!m || m.total !== bytes) return i; }
  return count(bytes);
}
async function keep(res, body, me) {
  const id = String(body.id || ''), bytes = Math.trunc(Number(body.bytes));
  if (!idOk(id) || !(bytes > 0)) { res.status(400).json({ error: 'bad_data' }); return; }
  if (bytes > MAX_FILE) { await KV.kvSetIfAbsent(BIG(me, id), '1', TTL); await KV.kvPipeline([['ZREM', WANT(me), id]]); res.status(200).json({ state: 'skip', pass: DAYS }); return; }
  const at = await from(me, id, bytes);
  if (at === count(bytes)) { await KV.kvPipeline([['ZREM', WANT(me), id]]); res.status(200).json({ state: 'done', pass: DAYS }); return; }
  if (at === 0 && !(await daily('k', whoOf(me), 1, DAILY_KEEPS))) { res.status(200).json({ state: 'later', pass: DAYS }); return; }
  res.status(200).json({ state: 'go', from: at, part: PART, pass: DAYS });
}
async function part(res, body, me) {
  const id = String(body.id || ''), i = Number(body.i), bytes = Math.trunc(Number(body.bytes)), buf = Buffer.isBuffer(body.audio) ? body.audio : Buffer.alloc(0), n = count(bytes);
  if (!idOk(id) || !(bytes > 0) || bytes > MAX_FILE || !Number.isInteger(i) || i < 0 || i >= n || buf.length !== (i < n - 1 ? PART : bytes - PART * (n - 1))) { res.status(400).json({ error: 'bad_data' }); return; }
  if (!(await daily('u', whoOf(me), buf.length, DAY_USER)) || !(await daily('u', 'all', buf.length, DAY_ALL))) { res.status(200).json({ state: 'later', pass: DAYS }); return; }
  const mime = /^audio\/[a-z0-9.+-]{1,40}$/i.test(String(body.mime || '')) ? String(body.mime) : '';
  const pid = partId(me, id, i), lock = 'db/song-pass/l/' + pid;
  if (!(await KV.kvSetIfAbsent(lock, '1', 90))) { res.status(200).json({ state: 'later', pass: DAYS }); return; } // جهازان يرفعان القطعة نفسها معًا كان كلّ منهما يمحو ما كتبه الآخر
  let ok = '';
  try {
    const was = await S.load(pid);
    await S.drop(pid, Math.ceil(PART / S.RAW), was && was.member); // بقايا قطعة من ملفّ آخر أو انتهى سجلّها
    ok = await S.put('c', { owner: me, pass: 1, parts: n, total: bytes, mime }, buf, TTL, pid);
  } finally { await KV.kvPipeline([['DEL', lock]]); }
  if (!ok) { res.status(200).json({ state: 'later', pass: DAYS }); return; }
  if (i === n - 1) await KV.kvPipeline([['ZREM', WANT(me), id]]);
  res.status(200).json({ state: i === n - 1 ? 'done' : 'go', from: i + 1, pass: DAYS });
}
async function pull(res, body, me) {
  const id = String(body.id || ''), i = Number(body.i) || 0;
  if (!idOk(id) || !Number.isInteger(i) || i < 0 || i > 2) { res.status(404).json({ error: 'not_found' }); return; }
  const first = await S.load(partId(me, id, 0)), m = i && first ? await S.load(partId(me, id, i)) : first;
  let whole = !!m && m.total === first.total, buf = null;
  for (let k = 1; whole && !i && k < first.parts; k++) whole = !!(await S.load(partId(me, id, k))); // رفع في منتصفه أو سقطت منه قطعة
  if (whole) {
    if (!(await daily('p', whoOf(me), m.bytes, DAY_USER)) || !(await daily('p', 'all', m.bytes, DAY_ALL))) { res.status(429).json({ error: 'daily_limit' }); return; }
    buf = await S.bytes(m);
    if (!buf) await S.drop(m.id, m.n, m.member); // سجلّ بلا صوته: يُرفع ثانية ولا يبقى «done»
  }
  if (!buf) {
    if (await KV.kvGetRaw(BIG(me, id))) { res.status(413).json({ error: 'big' }); return; }
    await KV.kvPipeline([['ZADD', WANT(me), String(now()), id], ['ZREMRANGEBYRANK', WANT(me), '0', '-41'], ['EXPIRE', WANT(me), String(TTL)]]); // أحدث ٤٠ طلبًا
    res.status(404).json({ error: 'asked' }); return;
  }
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Song-Parts', String(m.parts));
  res.setHeader('X-Song-Type', m.mime);
  res.setHeader('X-Song-Pass', String(DAYS));
  res.status(200).send(buf);
}
async function wants(res, me) {
  const r = await KV.kvPipeline([['ZRANGE', WANT(me), '0', '-1'], ['ZREMRANGEBYSCORE', WANT(me), '-inf', String(now() - TTL)]]);
  res.status(200).json({ pass: DAYS, ids: (Array.isArray(r[0]) ? r[0] : []).map(String).filter(idOk) });
}
async function forget(res, body, me) {
  const ids = (Array.isArray(body.ids) ? body.ids : []).filter(idOk).slice(0, 40);
  for (const id of ids) for (let i = 0; i < 3; i++) { const m = await S.load(partId(me, id, i)); if (m) await S.drop(m.id, m.n, m.member); }
  if (ids.length) await KV.kvPipeline([['ZREM', WANT(me)].concat(ids)]);
  res.status(200).json({ ok: true });
}
async function run(op, res, body, me) {
  if (op === 'keep') return keep(res, body, me);
  if (op === 'part') return part(res, body, me);
  if (op === 'pull') return pull(res, body, me);
  if (op === 'wants') return wants(res, me);
  if (op === 'forget') return forget(res, body, me);
  res.status(200).json({ pass: DAYS }); // tidy: تنتهي بعمرها
}
module.exports = { run, partId, MAX_FILE, DAYS };
