'use strict';
/* v-talk-contacts (المالك ٢٤ نوفمبر: «كيف اقدر اضيف الارقام» ← «جهات اتصال مثل بوتم»): جهات اتصال «غرفة الربع».
   كلّ مستخدم يحفظ أرقام ربعه، ويرى من منهم على التطبيق، ويتّصل به: تُفتح غرفة ويصله إشعار «فلان يتّصل فيك»، وحين يردّ يدخل
   بلا انتظار موافقة (الدعوة نفسها هي الموافقة). «على التطبيق» = رقم ربطه صاحبه بحسابه وأثبته عبر واتساب/تيليجرام (phone-link)،
   فلا يدّعي أحد رقم غيره. الحفظ في الخادم لكلّ حساب؛ الرقم لا يُكشف لغير من أضافه، واسم الحساب لا يُكشف أبدًا (الاسم الذي
   كتبه المضيف هو ما يُعرض). الإضافة محدودة في اليوم (منع مسح الأرقام لمعرفة من على التطبيق).

   عبر act في talk-room.js (POST /api/system?action=room) — كلّها تحتاج جلسة (who):
     contacts     { lang? }                 -> { me: { phone: '+971•••••12' | null, name }, list: [{ phone, name, onApp }] }   (name: اسمه في الحساب ليكون اسمه في الغرفة)
                                               (lang: لغة الصفحة — تُحفظ لإشعار المكالمة بلغته، v-room-ml-fit)
                                               (no number: me.linkVia = the channels the room can link it through — v-talk-room-phone)
     contact-add  { phone, name }           -> { ok, contact }       | bad-phone | self | full | slow-down
     contact-del  { phone }                 -> { ok }
     ring         { code, key, phone, video? } -> { ok, pushed }     صاحب الغرفة يتّصل بجهة على التطبيق (غرفته وبسرّها)؛ video: مكالمة فيديو (v-rab3-calls)
                  { code, key, callee }     -> { ok, pushed }        أو برمز المتّصَل به من مطابقة جهات الهاتف (v-talk-contacts-sync، talk-sync.js):
                                                                     الرمز مربوط بالمتّصل، وصاحب الرقم يُعاد فحصه — وإلّا not-on-app
     rings        {}                        -> { ring: { code, from, video? } | null }   مكالمة واردة لهذا الحساب (تُقرأ والصفحة مفتوحة)؛
                                               غرفتها أُغلقت (المتّصل أنهى قبل الردّ) = لا مكالمة، فيقف الرنين فورًا لا بعد دقيقة
     ring-end     { code }                  -> { ok }                رفض/انتهى: تُمحى المكالمة الواردة */
const MAX_CONTACTS = 200, ADDS_PER_DAY = 40, RING_TTL = 60, LANG_TTL = 180 * 86400;
const listKey = (u) => 'talk/contacts/' + encodeURIComponent(u);
const ringKey = (u) => 'talk/ring/' + encodeURIComponent(u);
/* v-room-ml-fit: نصّ إشعار المكالمة كان عربيًّا لكلّ اللغات. الآن بلغة المتّصَل به: لغة صفحة الغرفة حين فتحها بحسابه آخر مرّة
   (تصل مع «contacts» وتُحفظ ١٨٠ يومًا في talk/lang/<حسابه>، وتُمحى مع الحساب)؛ لغة لا نعرفها = العربيّة كما كانت. العنوان «📞 اسمه» كما هو.
   كلّ نصّ بكلمات صفحة الغرفة في لغته (اسم الغرفة، و«اضغط/المس» كما في أزرارها). */
const langKey = (u) => 'talk/lang/' + encodeURIComponent(u);
const RING_BODY = {
  ar: 'يتّصل فيك في غرفة الربع — اضغط للردّ',
  en: 'Calling you in the Friends room — tap to answer',
  fr: "T'appelle dans le Salon entre amis — touche pour répondre",
  es: 'Te está llamando en la Sala de amigos — toca para contestar',
  tr: 'Arkadaş odasında seni arıyor — yanıtlamak için dokun',
  ru: 'Звонит вам в «Комнате друзей» — нажмите, чтобы ответить',
  zh: '正在好友房间呼叫你 — 点一下接听',
  hi: 'दोस्तों के रूम में आपको कॉल कर रहे हैं — उठाने के लिए टैप करें',
  ur: 'دوستوں کے کمرے میں آپ کو کال کر رہے ہیں — جواب دینے کے لیے ٹیپ کریں',
  bn: 'বন্ধুদের রুমে তোমাকে কল করছে — ধরতে ট্যাপ করো',
  ne: 'साथीहरूको कोठामा कल आउँदैछ — उठाउन ट्याप गर्नुहोस्',
  ml: 'ഫ്രണ്ട്സ് റൂമിൽ നിങ്ങളെ വിളിക്കുന്നു — എടുക്കാൻ ടാപ്പ് ചെയ്യൂ',
  id: 'Meneleponmu di Ruang teman — ketuk untuk menjawab',
  fil: 'Tumatawag sa iyo sa Kwarto ng Barkada — i-tap para sagutin',
};
const ringLang = (v) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(RING_BODY, v) ? v : '');
const cleanLabel = (v) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>&"'`]/g, '').trim().slice(0, 30);

function deps(o) {
  const x = o || {};
  return {
    pl: x.phoneLink || require('./phone-link.js'),
    auth: x.auth || require('./auth.js'),
    push: x.push || defaultPush,
  };
}
/** Web push to one user (the same subscription record as push-subscribe.js). Resolves true when sent. */
async function defaultPush(K, username, payload) {
  const env = process.env;
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return false;
  let sub = null;
  try { sub = await K.kvGetJSON('db/push-subs/' + encodeURIComponent(username) + '.json'); } catch (e) { sub = null; }
  if (!sub || !sub.endpoint) return false;
  try {
    const webpush = require('web-push');
    webpush.setVapidDetails('mailto:ommntr77@gmail.com', env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    await webpush.sendNotification(sub, JSON.stringify(payload));
    return true;
  } catch (e) { require('./_swallow.js').swallow(e, 'talk-contacts:push'); return false; }
}

async function readList(K, u) {
  try { const raw = await K.kvGetRaw(listKey(u)); const l = raw ? JSON.parse(raw) : []; return Array.isArray(l) ? l.filter((c) => c && typeof c.phone === 'string') : []; } catch (e) { return []; }
}
const writeList = (K, u, l) => K.kvSetRaw(listKey(u), JSON.stringify(l.slice(0, MAX_CONTACTS)));

/** The live account behind a verified phone, or null (never the account name to the client). */
async function ownerOf(d, phone) { const r = await d.pl.phoneOwner(phone); return r ? r.key : null; }

/** One contacts operation for the signed-in user `who`. Returns { status, json } or null when op is not a contacts op. */
async function contactsAct(b, ip, K, who, opts) {
  const op = String(b.op || '');
  if (!['contacts', 'contact-add', 'contact-del', 'ring', 'rings', 'ring-end'].includes(op)) return null;
  const bad = (error, status = 400) => ({ status, json: { error } });
  if (!who) return bad('login', 401);
  const me = String(who).trim().toLowerCase();
  const d = deps(opts);

  if (op === 'contacts') {
    const lang = ringLang(b.lang);      // v-room-ml-fit: لغة صفحته، ليصله إشعار المكالمة بها (عطل الحفظ لا يمنع القائمة)
    if (lang) { try { await K.kvSetRaw(langKey(me), lang, LANG_TTL); } catch (e) { require('./_swallow.js').swallow(e, 'talk-contacts:lang'); } }
    const list = await readList(K, me);
    let myPhone = null, myName = me;
    let heal = null, uRec = null;
    try { const u = await d.auth.getUser(me); uRec = u; myPhone = u && u.phone ? d.pl.maskPhone(u.phone) : null; myName = cleanLabel((u && (u.displayName || u.name)) || me) || me; heal = u && u.phone ? u.phone : null; } catch (e) { myPhone = null; }
    // v-talk-contacts-sync: ترميم ذاتيّ لفهرس بصمة رقمه (من ربط رقمه قبل الفهرس) — SETNX لا يكتب فوق شيء
    if (heal) { try { await K.kvSetIfAbsent('db/phone-hash/' + require('./phone-link.js').phoneHash(heal), JSON.stringify({ username: me })); } catch (e) { require('./_swallow.js').swallow({ message: 'hash self-heal failed' }, 'talk-contacts:heal'); /* رسالة ثابتة: لا بصمة في السجلّ */ } }
    const out = [];
    for (const c of list) out.push({ phone: c.phone, name: cleanLabel(c.name) || c.phone, onApp: !!(await ownerOf(d, c.phone)) });
    // v-talk-room-phone: no number yet — the free channels the room can link it through right there (one tap, like WhatsApp's first step)
    const meOut = { phone: myPhone, name: myName };
    if (!myPhone) {
      meOut.linkVia = ['whatsapp', 'telegram'].filter((ch) => { try { return !!(d.pl.channelReady && d.pl.channelReady(ch, 'link')); } catch (e) { return false; } });
      // the number becomes a way back into the account, so linking asks for the password (auth.js recoveryPasswordOk) — the box shows up front
      try { meOut.linkPw = !!(uRec && require('./account-delete.js').needsPassword(uRec)); } catch (e) { meOut.linkPw = true; }
    }
    return { status: 200, json: { me: meOut, list: out } };
  }
  if (op === 'contact-add') {
    const phone = d.pl.normalizePhone(b.phone);
    if (!phone) return bad('bad-phone');
    const day = 'rl:talk-contacts:add:' + me + ':' + new Date().toISOString().slice(0, 10);
    const n = Number(await K.kvIncr(day)); if (n === 1) await K.kvExpire(day, 2 * 86400);
    if (n > ADDS_PER_DAY) return bad('slow-down', 429);
    const owner = await ownerOf(d, phone);
    if (owner === me) return bad('self');
    const list = await readList(K, me);
    const name = cleanLabel(b.name) || phone;
    const i = list.findIndex((c) => c.phone === phone);
    if (i >= 0) list[i].name = name; else { if (list.length >= MAX_CONTACTS) return bad('full'); list.unshift({ phone, name, at: Date.now() }); }
    await writeList(K, me, list);
    return { status: 200, json: { ok: true, contact: { phone, name, onApp: !!owner } } };
  }
  if (op === 'contact-del') {
    const phone = d.pl.normalizePhone(b.phone);
    const list = await readList(K, me);
    await writeList(K, me, list.filter((c) => c.phone !== phone));
    return { status: 200, json: { ok: true } };
  }
  if (op === 'ring') {
    let callee = null;
    if (b.callee) {      // v-talk-contacts-sync: برمز المطابقة — لا قائمة في الخادم، والرمز نفسه دليل أنّ الرقم في هاتفه
      if (!/^\d{4}$/.test(String(b.code || ''))) return bad('bad-phone');
      if (!(await opts.ownsRoom(String(b.code), b.key))) return bad('key', 403);
      callee = await require('./talk-sync.js').calleeFor(b.callee, me, d.auth);
      if (!callee) return bad('not-on-app', 404);      // رمز لغيره أو منتهٍ، أو غيّر صاحبه رقمه أو حذف حسابه
      if (callee === me) return bad('self');
    } else {
      const phone = d.pl.normalizePhone(b.phone);
      if (!phone || !/^\d{4}$/.test(String(b.code || ''))) return bad('bad-phone');
      if (!(await opts.ownsRoom(String(b.code), b.key))) return bad('key', 403);
      const list = await readList(K, me);
      const c = list.find((x) => x.phone === phone);
      if (!c) return bad('not-contact', 404);           // يتّصل فقط بمن في جهاته
      callee = await ownerOf(d, phone);
      if (!callee) return bad('not-on-app', 404);
    }
    const rl = 'rl:talk-contacts:ring:' + me + ':' + Math.floor(Date.now() / 60000);
    const n = Number(await K.kvIncr(rl)); if (n === 1) await K.kvExpire(rl, 120);
    if (n > 6) return bad('slow-down', 429);
    let from = me;
    try { const u = await d.auth.getUser(me); from = cleanLabel((u && (u.displayName || u.name)) || me) || me; } catch (e) { from = me; }
    const video = b.video === 1 || b.video === true;      // v-rab3-calls: شاشة الرنين تقول «مكالمة فيديو»، والردّ يفتح الكاميرا
    await K.kvSetRaw(ringKey(callee), JSON.stringify({ code: String(b.code), from, by: me, at: Date.now(), v: video ? 1 : 0 }), RING_TTL);
    let lang = '';
    try { lang = ringLang(await K.kvGetRaw(langKey(callee))); } catch (e) { lang = ''; /* لغته غير معروفة: العربيّة كما كانت */ }
    const pushed = await d.push(K, callee, { title: '📞 ' + from, body: RING_BODY[lang || 'ar'], url: '/room?c=' + b.code + '&ring=1' + (video ? '&v=1' : ''), tag: 'talk-ring' });
    return { status: 200, json: { ok: true, pushed: !!pushed } };
  }
  if (op === 'rings') {
    let r = null;
    try { r = JSON.parse((await K.kvGetRaw(ringKey(me))) || 'null'); } catch (e) { r = null; }
    if (r && /^\d{4}$/.test(String(r.code)) && opts.roomOpen && !(await opts.roomOpen(String(r.code)))) { await K.kvPipeline([['DEL', ringKey(me)]]); r = null; }      // v-rab3-calls: المتّصل أنهى قبل الردّ
    return { status: 200, json: { ring: r && /^\d{4}$/.test(String(r.code)) ? Object.assign({ code: String(r.code), from: cleanLabel(r.from) || '…' }, r.v ? { video: true } : {}) : null } };
  }
  // ring-end
  await K.kvPipeline([['DEL', ringKey(me)]]);
  return { status: 200, json: { ok: true } };
}

/** Is `who` the person this room is calling right now? (they join without waiting for the host) */
async function invited(K, who, code) {
  if (!who) return false;
  try { const r = JSON.parse((await K.kvGetRaw(ringKey(String(who).trim().toLowerCase()))) || 'null'); return !!(r && String(r.code) === String(code)); } catch (e) { return false; }
}

module.exports = { contactsAct, invited, MAX_CONTACTS, ADDS_PER_DAY, RING_TTL, RING_BODY };
