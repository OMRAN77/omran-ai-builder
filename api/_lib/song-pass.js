'use strict';
/* v-song-pass (المالك ٢٦ ديسمبر ٢٠٢٦: «اشغله في الهاتف بدون مفتاح»): الأغنية تعبر من جهاز صاحبها إلى أجهزته الأخرى عبر قاعدة البيانات نفسها،
   بلا مخزن خارجيّ ولا مفتاح. تعمل حين لا تُضبط مفاتيح SONG_CLOUD_*؛ ومعها يعمل song-cloud.js (نسخة دائمة). الأوامر نفسها:
     keep/part  نسخة عابرة أسبوعًا من أغنية جديدة، أو أغنية طلبها جهاز آخر
     pull       القطعة؛ وإن لم تكن هنا سُجّل طلبها ويردّ asked
     wants      ما طلبته أجهزته: الجهاز الذي فيه الملفّ يرفعه حين يُفتح. ومعه ما ينقص السائل من أغانيه (v-song-all)
   كلّ قطعة سجلّ من نوع «c» داخل ميزانيّة SONG_STORE_MB نفسها (takeRoom): تتنحّى للأقدم فالأقدم حين يحتاج المساحةَ رابط إهداء أو نسخة استرجاع،
   فلا تزيد القاعدة بايتًا واحدًا فوق سقفها. ومن سقطت نسخته يطلبها جهازه ثانية. */
const crypto = require('crypto');
const KV = require('./kv.js');
const S = require('./song-share.js');
const { whoOf, daily, spent, idOk, PART } = require('./song-cloud.js');

const DAYS = 7, TTL = DAYS * 86400;
const MAX_FILE = 10 * 1024 * 1024;   // بعد base64 دون ربع الميزانيّة (حصّة الحساب)
const AUTO_TTL = 4 * 86400;         // طلب الجهاز وحده يُنسى بعدها
const DAILY_KEEPS = 60, DAY_USER = 200e6, DAY_ALL = 1e9;
const OWN = 0.6, OWN_TTL = 86400;    // ما يعبر وحده: ٦٠٪ من كلّ سقف، فيبقى للجديدة والمضغوطة مكانهما؛ ونسخته يومًا
/** سقف يوميّ: ما يعبر وحده يُعدّ في حصّته أوّلًا، ولا يمسّ السقف العامّ إن انتهت */
const quota = async (kind, who, add, max, auto) => (!auto || await daily(kind + 'a', who, add, max * OWN)) && daily(kind, who, add, max);
/** يُسأل قبل الرفع ولا يزيد شيئًا. عدد الأغاني يُحسب حين تصل أوّل قطعة ('s') لا حين تُنوى: رفعٌ يفشل كان ينهي حصّة اليوم بلا أغنية؛
    والبايتات هنا أيضًا: حصّة انتهت كانت تُكتشف بعد أن تُرفع ٤ م.ب، كلّ جولة */
async function mayKeep(who, bytes, fresh, auto) {
  const caps = (auto ? [['sa', who, 1, DAILY_KEEPS * OWN], ['ua', who, bytes, DAY_USER * OWN], ['ua', 'all', bytes, DAY_ALL * OWN]] : []).concat([['s', who, 1, DAILY_KEEPS], ['u', who, bytes, DAY_USER], ['u', 'all', bytes, DAY_ALL]]);
  const was = await Promise.all(caps.map(([kind, w]) => spent(kind, w)));
  return caps.every(([kind, , add, max], k) => (kind[0] === 's' && !fresh) || was[k] + add <= max);
}
const WANT = (me) => 'db/song-pass/w/' + whoOf(me);
const AUTOS = (me) => WANT(me) + '/a'; // ما طلبه الجهاز وحده: قائمة منفصلة، فطلب ▶ يبقى طلبًا أسبوعًا
const BIG = (me, id) => 'db/song-pass/big/' + whoOf(me) + '/' + id;
/** معرّف القطعة من صاحبها والأغنية: لا فهرس ثانٍ، ولا يصل إليها حساب آخر */
const partId = (me, id, i) => crypto.createHash('sha256').update('pass|' + whoOf(me) + '|' + id + '|' + i).digest('hex').slice(0, 20);
const now = () => Math.floor(Date.now() / 1000);
const count = (bytes) => Math.ceil(bytes / PART);

async function from(me, id, bytes) { // أوّل قطعة ناقصة
  for (let i = 0; i < count(bytes); i++) { const m = await S.load(partId(me, id, i)); if (!m || m.total !== bytes) return i; }
  return count(bytes);
}
/** اكتملت نسختها. إن كانت ▶ تنتظرها (ولو رُفعت وحدها، أو جاءت الضغطة أثناء الرفع) صارت لمن ضغط: أسبوع، ولا يُزيحها نقل صامت */
async function done(me, id, n) {
  const r = await KV.kvPipeline([['ZSCORE', WANT(me), id], ['ZREM', WANT(me), id], ['ZREM', AUTOS(me), id]]);
  for (let i = 0; r[0] != null && i < (n || 0); i++) {
    const pid = partId(me, id, i), m = await S.load(pid); if (!m) continue;
    await KV.kvPipeline([['SET', S.COPY(pid), 't', 'EX', String(TTL)], ['ZADD', S.IDX, 'XX', String(now() + TTL), m.member], ['EXPIRE', S.KEY(pid), String(TTL)]].concat(Array.from({ length: m.n }, (_, k) => ['EXPIRE', S.KEY(pid) + ':' + k, String(TTL)])));
  }
}
async function keep(res, body, me) {
  const id = String(body.id || ''), bytes = Math.trunc(Number(body.bytes));
  if (!idOk(id) || !(bytes > 0)) { res.status(400).json({ error: 'bad_data' }); return; }
  if (bytes > MAX_FILE) { await KV.kvSetIfAbsent(BIG(me, id), '1', TTL); await done(me, id); res.status(200).json({ state: 'skip', pass: DAYS }); return; }
  const at = await from(me, id, bytes);
  if (at === count(bytes)) { await done(me, id, at); res.status(200).json({ state: 'done', pass: DAYS }); return; }
  if (body.auto && (await S.room(me)) < bytes - at * PART) { res.status(200).json({ state: 'later', full: 1, pass: DAYS }); return; } // نسخ سبقتها لم تُستلم بعد: لا تُزاح
  if (!(await mayKeep(whoOf(me), bytes - at * PART, at === 0, body.auto))) { res.status(200).json({ state: 'later', pass: DAYS }); return; }
  res.status(200).json({ state: 'go', from: at, part: PART, pass: DAYS });
}
async function part(res, body, me) {
  const id = String(body.id || ''), i = Number(body.i), bytes = Math.trunc(Number(body.bytes)), buf = Buffer.isBuffer(body.audio) ? body.audio : Buffer.alloc(0), n = count(bytes);
  if (!idOk(id) || !(bytes > 0) || bytes > MAX_FILE || !Number.isInteger(i) || i < 0 || i >= n || buf.length !== (i < n - 1 ? PART : bytes - PART * (n - 1))) { res.status(400).json({ error: 'bad_data' }); return; }
  const auto = body.auto ? 1 : 0;
  if (!(await quota('u', whoOf(me), buf.length, DAY_USER, auto)) || !(await quota('u', 'all', buf.length, DAY_ALL, auto))) { res.status(200).json({ state: 'later', pass: DAYS }); return; }
  const mime = /^audio\/[a-z0-9.+-]{1,40}$/i.test(String(body.mime || '')) ? String(body.mime) : '';
  const pid = partId(me, id, i), lock = 'db/song-pass/l/' + pid;
  if (!(await KV.kvSetIfAbsent(lock, '1', 90))) { res.status(200).json({ state: 'later', pass: DAYS }); return; } // جهازان يرفعان القطعة نفسها معًا كان كلّ منهما يمحو ما كتبه الآخر
  let ok = '';
  try {
    const was = await S.load(pid);
    await S.drop(pid, Math.ceil(PART / S.RAW), was && was.member); // بقايا قطعة من ملفّ آخر أو انتهى سجلّها
    const ttl = auto ? OWN_TTL : TTL;
    await KV.kvPipeline([auto ? ['SET', S.COPY(pid), 'a', 'EX', String(ttl)] : ['DEL', S.COPY(pid)]]);
    ok = await S.put('c', { owner: me, pass: 1, parts: n, total: bytes, mime, auto }, buf, ttl, pid);
  } finally { await KV.kvPipeline([['DEL', lock]]); }
  if (!ok) { res.status(200).json({ state: 'later', pass: DAYS }); return; }
  if (i === 0) await quota('s', whoOf(me), 1, DAILY_KEEPS, auto);
  if (i === n - 1) await done(me, id, n);
  res.status(200).json({ state: i === n - 1 ? 'done' : 'go', from: i + 1, pass: DAYS });
}
async function pull(res, body, me) {
  const id = String(body.id || ''), i = Number(body.i) || 0;
  if (!idOk(id) || !Number.isInteger(i) || i < 0 || i > 2) { res.status(404).json({ error: 'not_found' }); return; }
  const first = await S.load(partId(me, id, 0)), m = i && first ? await S.load(partId(me, id, i)) : first;
  let whole = !!m && m.total === first.total, buf = null;
  for (let k = 1; whole && !i && k < first.parts; k++) whole = !!(await S.load(partId(me, id, k))); // رفع في منتصفه أو سقطت منه قطعة
  if (whole) {
    if (!(await quota('p', whoOf(me), m.bytes, DAY_USER, body.auto)) || !(await quota('p', 'all', m.bytes, DAY_ALL, body.auto))) { res.status(429).json({ error: 'daily_limit' }); return; }
    buf = await S.bytes(m);
    if (!buf) await S.drop(m.id, m.n, m.member); // سجلّ بلا صوته: يُرفع ثانية ولا يبقى «done»
  }
  if (!buf) {
    if (await KV.kvGetRaw(BIG(me, id))) { res.status(413).json({ error: 'big' }); return; }
    const list = body.auto ? AUTOS(me) : WANT(me);
    await KV.kvPipeline([['ZADD', list].concat(body.auto ? ['NX'] : [], [String(now()), id]), ['ZREMRANGEBYRANK', list, '0', '-41'], ['EXPIRE', list, String(TTL)]]); // أحدث ٤٠ طلبًا
    res.status(404).json({ error: 'asked' }); return;
  }
  if (!body.auto && i === m.parts - 1) { // أخذها من ضغط ▶: من هنا يكفي أن يقول إنّها حُفظت
    const ps = Array.from({ length: m.parts }, (_, k) => S.COPY(partId(me, id, k)));
    if ((await KV.kvGetRaw(ps[0])) === 't') await KV.kvPipeline([['DEL'].concat(ps)]);
  }
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Song-Parts', String(m.parts));
  res.setHeader('X-Song-Type', m.mime);
  res.setHeader('X-Song-Pass', String(DAYS));
  res.status(200).send(buf);
}
/** ids: ما ضُغطت ▶ عليه، وauto: ما طلبه الجهاز وحده (منفصلان: صفحة أقدم ترفع كلّ ما في ids دفعة). ومعه في السؤال نفسه need: ما ينقص هذا
    الجهاز من أغانيه — ready وصلت نسخته، big لا يعبر، وأوّل ٣٠ من الباقي يُسجَّل طلبها. وgot: ما حُفظ عليه، فتتنحّى نسخته لغيرها
    (إلّا ما ضغط ▶ عليه جهاز آخر ولم يأخذه)، وmine: ما ضغط ▶ عليه هذا الجهاز ووصله، ولو من رابط الإهداء. وroom: كم يسع المكان لما يعبر وحده */
async function wants(res, body, me) {
  const need = [...new Set((Array.isArray(body.need) ? body.need : []).filter(idOk))].slice(0, 120), got = (Array.isArray(body.got) ? body.got : []).filter(idOk).slice(0, 60), mine = (Array.isArray(body.mine) ? body.mine : []).filter(idOk).slice(0, 60), ready = [], big = [], t = now();
  if (mine.length) await KV.kvPipeline([['ZREM', WANT(me)].concat(mine)].concat(mine.flatMap((id) => [0, 1, 2].map((i) => ['SET', S.COPY(partId(me, id, i)), '1', 'EX', String(TTL)]))));
  if (got.length) {
    const ps = got.flatMap((id) => [0, 1, 2].map((i) => partId(me, id, i))), was = await S.marks(ps), set = ps.filter((x, k) => was[k] !== 't' && was[k] !== '1');
    if (set.length) await KV.kvPipeline(set.map((x) => ['SET', S.COPY(x), '1', 'EX', String(TTL)]));
  }
  const r = await KV.kvPipeline([['ZREMRANGEBYSCORE', WANT(me), '-inf', String(t - TTL)], ['ZRANGE', WANT(me), '0', '-1'], ['ZREMRANGEBYSCORE', AUTOS(me), '-inf', String(t - AUTO_TTL)], ['ZRANGE', AUTOS(me), '0', '-1']].concat(need.length ? [['MGET'].concat(need.map((id) => S.KEY(partId(me, id, 0))), need.map((id) => BIG(me, id)))] : []));
  const list = (x) => (Array.isArray(x) ? x : []).map(String).filter(idOk).reverse(), ids = list(r[1]), auto = list(r[3]).filter((id) => !ids.includes(id)), has = r[4];
  if (need.length && Array.isArray(has)) {
    const ask = need.filter((id, k) => { if (has[k]) ready.push(id); else if (has[need.length + k]) big.push(id); else return true; return false; }).slice(0, 30);
    if (ask.length) await KV.kvPipeline([['ZADD', AUTOS(me), 'NX'].concat(...ask.map((id, k) => [String(t - k), id])), ['ZREMRANGEBYRANK', AUTOS(me), '0', '-41'], ['EXPIRE', AUTOS(me), String(TTL)]]);
  }
  res.status(200).json({ pass: DAYS, ids, auto, ready, big, room: auto.some((id) => !need.includes(id)) ? await S.room(me) : 0 });
}
async function forget(res, body, me) {
  const ids = (Array.isArray(body.ids) ? body.ids : []).filter(idOk).slice(0, 40);
  for (const id of ids) for (let i = 0; i < 3; i++) { const m = await S.load(partId(me, id, i)); if (m) await S.drop(m.id, m.n, m.member); }
  if (ids.length) await KV.kvPipeline([['ZREM', WANT(me)].concat(ids), ['ZREM', AUTOS(me)].concat(ids)]);
  res.status(200).json({ ok: true });
}
async function run(op, res, body, me) {
  if (op === 'keep') return keep(res, body, me);
  if (op === 'part') return part(res, body, me);
  if (op === 'pull') return pull(res, body, me);
  if (op === 'wants') return wants(res, body, me);
  if (op === 'forget') return forget(res, body, me);
  res.status(200).json({ pass: DAYS }); // tidy: تنتهي بعمرها
}
module.exports = { run, partId, MAX_FILE, DAYS };
