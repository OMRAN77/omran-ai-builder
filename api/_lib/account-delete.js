// api/_lib/account-delete.js — v-acct-delete (تدقيق ١٨ أكتوبر «ما في حذف حساب داخل التطبيق، لازم المستخدم يراسل بالإيميل»،
// وأمر المالك ٢٠ أكتوبر، الدفعة ٢: «حذف الحساب داخل التطبيق: استثناء من التجميد بموافقتي، لأنّ Apple وGoogle يطلبونه»).
//
// صاحب الحساب يحذفه بنفسه من «حسابي»: يكتب اسمه تأكيدًا، وكلمة مروره إن كان حسابه بكلمة مرور (حساب Google بلا كلمة مرور).
// الترتيب:
//   ١) إيقاف التجديد التلقائيّ في Stripe بالمسار نفسه الذي يوقفه به زرّه (autoRenewToggle on:false)، لكن إلغاءً فوريًّا لكلّ اشتراك
//      حيّ بما فيه past_due (v-lock-subs، srv-money-5)، بلا خصم جديد. تعذّر الوصول لـStripe = لا حذف (لا نترك بطاقة تُخصم لحساب لا يملكه أحد).
//   ٢) محو بياناته: المحادثات وسجلّ حذفها، الذاكرة والذاكرة الحيّة، التذكيرات واشتراك الإشعارات، المحفظة التعليميّة، سجلّ الوكيل،
//      رصيد النقاط ورصيد اشتراكات الوسائط وفيديوهات الباقة، حجوزات صور مها، مسوّدات البريد، مشاركاته العامّة والخاصّة (بمالكها)،
//      وفهارس بريده وهاتفه وربط Google إن كانت تشير إليه وحده.
//   ٣) سجلّ الحساب يصير شاهدًا {deleted:true} بلا أيّ بيانات (لا بريد ولا كلمة مرور ولا ملفّ) — والاسم يبقى محجوزًا
//      (v-name-reuse) فلا يسجّله أحد ويرث شيئًا منه.
// يبقى ما يلزم قانونًا ولا يُعرض لأحد: سجلّات الدفع عند مزوّد الدفع وعندنا (payrec وما يشبهها)، وعدّادات الاستخدام والتكلفة
// الإجماليّة. المالك لا يحذف حسابه من هنا. محاولات كلمة المرور الخاطئة لها حدّ (٥ في ١٥ دقيقة).
// v-lock-acct (باب بيانات المستخدمين، موافقة المالك ٢٧ أكتوبر): المشاركات تُطابَق بمالكها (owner) لا بالاسم المعروض، والحساب الذي
// لم يضع صاحبه كلمة مرور (Google، رمز البريد) يحذف نفسه بالاسم وحده — التفاصيل عند كلّ دالّة.
const crypto = require('crypto');

const FAIL_MAX = 5;
const FAIL_TTL = 15 * 60;

function n(u) { return encodeURIComponent(String(u || '').trim().toLowerCase()); }
function verifyPassword(password, salt, hash) {
  try {
    const a = crypto.scryptSync(String(password), String(salt), 64);
    const b = Buffer.from(String(hash || ''), 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch (e) { return false; }
}

/** مفاتيح الحساب المفردة (كلّ مكتبة تبني مفتاحها من الاسم مطبَّعًا: صغيرًا مقصوصًا ومرمَّزًا). */
function singleKeys(key) {
  const k = n(key);
  return [
    'chats:' + k, 'chats_deleted:' + k,
    'db/memory/' + k + '.json', 'db/living/' + k + '.json',
    'db/reminders/' + k + '.json', 'db/push-subs/' + k + '.json',
    'db/stocks/pf/' + k + '.json', 'db/agentrun/' + k + '.json',
    'imghold:' + k, 'points:' + k,
    'media:image:' + k, 'media:video:' + k, 'media:maha:' + k, 'media:mix:' + k,
    // v-talk-contacts-sync (ثغرة وجدتها المراجعة): جهات «غرفة الربع» (أرقام ناس آخرين) ومكالمته الواردة — بمفتاح talk-contacts.js نفسه
    'talk/contacts/' + k, 'talk/ring/' + k,
    'talk/sub/' + k, // v-talk-room-plan: اشتراك الغرفة (بمفتاح talk-plan.js نفسه)
    'talk/lang/' + k, // v-room-ml-fit: لغة صفحة الغرفة لإشعار المكالمة (بمفتاح talk-contacts.js نفسه)
  ];
}
/** بادئات مفاتيح متعدّدة باسمه (فيديوهات الباقة لكلّ فترة، مسوّدات البريد لكلّ رسالة، ثواني الغرفة المجّانيّة لكلّ يوم). */
function prefixKeys(key) {
  return ['planvid:' + n(key) + ':', 'emaildraft:' + String(key).trim().toLowerCase() + ':', 'talk/free/' + n(key) + '/'];
}
/* v-lock-r2 (userdata-6): بادئة المسوّدات بالاسم خامًا و«:» مسموحة في الاسم — فحذف «bob» كان يسرد emaildraft:bob:work:<رسالة> ويمحو مسوّدات
   الحساب الحيّ «bob:work». معرّف الرسالة بلا «:» (MSG_ID في email-list.js)، فما بقي بعد البادئة وفيه «:» ليس لهذا الاسم. */
function ownPrefixKey(prefix, k) {
  return !(prefix.startsWith('emaildraft:') && String(k).slice(prefix.length).includes(':'));
}

/* v-lock-acct (srv-auth-3): الكولباك ورمز البريد ينشئان salt/hash عشوائيّين لا يعرفهما صاحب الحساب، فكان الحذف يطلب كلمة مرور لا
   وجود لها (wrong_password دائمًا). كلمة المرور تُطلب ممّن وضعها بنفسه: حساب التسجيل، أو حساب Google/رمز البريد بعد استرجاع أو تغيير
   (passwordSet من resetWithToken وchangePassword في auth.js؛ وما قبل العلامة: sv > 0 لا يرفعه إلّا هذان). */
/* v-lock-acct (srv-auth-3، المراجعة): sv والعلامة لم يبلغا الإنتاج بعد، فالسجلّ الذي وضع صاحبه كلمته بالاسترجاع قبل هذا الإصلاح لا
   يحمل أيّهما — وكان يُحذف بالاسم وحده لمن يحمل رمز جلسته. أثره القائم resetTokenHash === null: لا يكتب null إلّا resetWithToken
   (طلب الاسترجاع وربط الهاتف يكتبان نصًّا، والكولباك ورمز البريد لا يكتبانه). */
/* v-lock-r2 (r2-6): resetTokenHash === null أثرٌ يُمحى — forgotPassword (بالاسم أو بمفتاح g_<البريد>) ورابط المالك (admin-actions reset-link)
   يكتبان فوقه نصًّا، فيعود الحساب «بلا كلمة» ويُحذف بالجلسة والاسم وحدهما. الآن علامة صريحة دائمة: passwordSet: true حيث تُوضع كلمة
   (التسجيل وchangePassword وresetWithToken)، وfalse يكتبها كولباك Google ورمز البريد عند الإنشاء. وما لا علامة له لا يُعرف ⇒ تُطلب كلمته،
   إلّا سجلًّا قديمًا لم يُصدَر له رمز استرجاع قطّ (لا مفتاح resetTokenHash): لا طريق له لكلمة يعرفها (changePassword يطلب الحاليّة العشوائيّة). */
function needsPassword(user) {
  if (!(user.hash && user.salt)) return false;
  if (!(user.googleAuth === true || user.otpOnly === true)) return true; // حساب التسجيل بكلمة مرور
  if (user.passwordSet === true || user.pwSet === true || Number(user.sv) > 0) return true; // pwSet: علامة main (v-acct-delete-nopw) لكلمة وضعها صاحبها برابط الاسترجاع
  if (user.passwordSet === false) return false;
  return Object.prototype.hasOwnProperty.call(user, 'resetTokenHash');
}

/* v-lock-acct (srv-auth-1 · pages-static-3): المشاركات كانت تُطابَق بالاسم المعروض في فهرس «استكشف» — فحذف حساب اسمه «Mohammed Ali»
   أو «زائر» يمحو مشاركات غيره بالاسم نفسه، ومشاركات حساب Google (اسمه المعروض غير مفتاحه) أو ما نُشر قبل تغيير الاسم أو الخاصّة
   (بلا مدخل فهرس) تبقى بعد «تم حذف حسابك». الآن تُقرأ سجلّات db/shares نفسها وتُطابَق بحقل owner (مفتاح الحساب من الرمز —
   v-share-owner)، والسجلّ القديم بلا owner باسمه حرفيًّا كما يفعل حذف المشاركة الواحدة في share.js، ما عدا الاسم الافتراضيّ. */
const SHARE_DEFAULT_NAME = 'زائر'; // DEFAULT_NAME في share.js: ضيف بلا حساب أو اسم لا يُعرض — ليس هويّة أحد
/* v-lock-r2 (userdata-2): الشاهد كان يُقرأ محاولةً واحدة بقراءة غير صارمة، ورميُها يُبتلع — فعطل نقل عابر (٤٢٩، مهلة) يُسقط اسمه السابق من
   مفاتيحه: مشاركاته باسمه السابق تُعدّ لغيره ويخرج «تم» وهي منشورة للأبد (جلسته ماتت). الآن صارمة: المفقود فعلًا (null) والمقفل بسرّ قديم
   ليسا له، وعطل النقل يرمي ← 503 retry قبل أيّ أثر (ownerKeys داخل ذلك الـtry). مخزن الاختبار بلا getUserOnce يقرأ بـgetUser كما كان. */
async function readHop(auth, k) {
  try {
    return typeof auth.getUserOnce === 'function' ? await auth.getUserOnce(k, { strict: true }) : await auth.getUser(k, 1);
  } catch (e) {
    if ((e && e.code === 'USER_RECORD_UNDECRYPTABLE') || e instanceof SyntaxError) return null; // لا يُفكّ أبدًا أو ليس JSON: لا يُثبت أنّه له
    throw e;
  }
}
async function leadsTo(auth, fromKey, key) {
  let rec = await readHop(auth, fromKey);
  for (let i = 0; i < 32; i++) {
    if (!rec || !rec.deleted || !rec.movedTo) return false;
    const next = String(rec.movedTo).trim().toLowerCase();
    if (next === key) return true;
    rec = await readHop(auth, next);
  }
  return false;
}
/** مفاتيح هذا الحساب: مفتاحه، وأسماؤه السابقة ومفتاح Google الأوّل إن قادت شواهدها إليه (الاسم المتروك لا يُعطى لغيره — v-name-reuse). */
async function ownerKeys(key, user, auth) {
  const keys = new Set([key]);
  const cand = (Array.isArray(user.prevUsernames) ? user.prevUsernames : []).slice(0, 20);
  if (user.googleAuth === true && user.email) cand.push('g_' + String(user.email).trim().toLowerCase());
  for (const c of cand) {
    const k = String(c || '').trim().toLowerCase();
    if (k && !keys.has(k) && await leadsTo(auth, k, key)) keys.add(k);
  }
  return keys;
}
function ownsShare(rec, keys) {
  if (!rec || typeof rec !== 'object') return false;
  if (rec.owner) return keys.has(String(rec.owner).trim().toLowerCase());
  const u = String(rec.username || '');
  return u !== SHARE_DEFAULT_NAME && keys.has(u);
}
/** مشاركاته ومداخل فهرسها — قراءة وحدها قبل أيّ أثر؛ تعذّر السرد أو قراءة سجلّ يرمي فلا يُحذف شيء. */
/* v-lock-acct (pages-static-3، المراجعة): القراءة غير الصارمة تبتلع عطل النقل (مهلة، ٤٢٩ حدّ الطلبات) فتُرجع null — فمشاركة له
   تعذّرت قراءتها تُحسب لغيره، ويخرج «تم» وهي منشورة للأبد (جلسته ماتت فلا يحذفها share.js بعدها). الآن صارمة: السجلّ التالف
   (ليس JSON) وحده يُتخطّى، وأيّ عطل آخر يرمي ← 503 retry قبل إيقاف التجديد. */
function readShare(kv, k) {
  return Promise.resolve().then(() => kv.kvGetJSON(k, { strict: true })).catch((e) => { if (e instanceof SyntaxError) return null; throw e; });
}
async function ownedShares(kv, keys) {
  const shareKeys = await kv.kvList('db/shares/');
  const exploreKeys = await kv.kvList('db/explore/');
  const owned = [];
  for (let i = 0; i < shareKeys.length; i += 16) {
    const chunk = shareKeys.slice(i, i + 16);
    const recs = await Promise.all(chunk.map((k) => readShare(kv, k)));
    recs.forEach((rec, j) => { if (ownsShare(rec, keys)) owned.push(chunk[j]); });
  }
  const idOf = (k) => { const raw = k.slice('db/shares/'.length).replace(/\.json$/, ''); try { return decodeURIComponent(raw); } catch (e) { return raw; } }; // مفتاح بترميز تالف: المعرّف كما هو
  const ids = new Set(owned.map(idOf));
  const explore = exploreKeys.filter((k) => { const m = /_([^/]+)\.json$/.exec(k); return !!(m && ids.has(m[1])); });
  return owned.concat(explore);
}

async function stopAutoRenew(token, o, names) {
  const toggle = (o && o.autoRenewToggle) || require('./create-checkout-session.js').autoRenewToggle;
  return new Promise((resolve) => {
    const res = { code: 200, status(c) { this.code = c; return this; }, json(j) { resolve({ code: this.code, body: j }); return this; } };
    // v-lock-subs (srv-money-5): immediate — الحساب يُحذف فلا فترة تُكمَّل: كلّ اشتراك (نشط وpast_due وunpaid) يُلغى فورًا، وكان past_due
    // يبقى يُعاد سحبه بعد الحذف بلا منح. الحقل على الطلب نفسه لا في جسمه: لا يصل من العميل.
    // v-lock-r2 (userdata-3): names — كلّ أسمائه المثبتة بشواهدها (ownerKeys)، على الطلب كـimmediate لا في الجسم. الزرّ يبحث بالاسم وآخر
    // ثلاثة أسماء، فاشتراكٌ اشتُري باسمٍ أقدم كان يبقى يُخصم بعد «تم» حتّى يلغيه تنبيه «دفعة لحساب محذوف».
    Promise.resolve(toggle({ body: { token, on: false }, immediate: true, names: names || undefined }, res, o && o.fetch)).catch((e) => resolve({ code: 500, body: { error: String(e && e.message || e) } }));
  });
}

/**
 * يحذف حساب صاحب الرمز. يرجع {status, body} — body.code للواجهة: name_mismatch · wrong_password · too_many · owner · billing · gone · retry.
 * o: { kv, auth, now, autoRenewToggle, fetch } للاختبار.
 */
async function deleteAccount(input, o) {
  const opt = o || {};
  const kv = opt.kv || require('./kv.js');
  const auth = opt.auth || require('./auth.js');
  const { username, token, confirmUsername, password } = input || {};
  const key = String(username || '').trim().toLowerCase();
  if (!key) return { status: 401, body: { ok: false, code: 'auth' } };
  if (require('./_owner.js').isOwnerName(key)) return { status: 403, body: { ok: false, code: 'owner' } };
  const user = await auth.getUser(key);
  if (!user || user.deleted) return { status: 404, body: { ok: false, code: 'gone' } };
  // v-lock-acct (srv-auth-3): الواجهة تقارن بالاسم المعروض (aiapp_username) — لحساب Google «Gina Smith» ومفتاحه g_<البريد>؛ كلاهما يُقبل
  const typed = String(confirmUsername || '').trim().toLowerCase();
  if (!typed || (typed !== key && typed !== String(user.username || '').trim().toLowerCase())) return { status: 400, body: { ok: false, code: 'name_mismatch' } };

  /* v-acct-delete-nopw (فحص الدخول ١٠ نوفمبر ٢٠٢٦): الكولباك ورمز البريد يكتبان لكلّ حساب salt/hash لكلمة عشوائيّة لا يعرفها صاحبه، فكان
     الشرط أدناه يطلبها منه — «كلمة المرور خاطئة» دائمًا، ولا يحذف حسابه أبدًا (Apple وGoogle يطلبان الحذف). الحساب الذي دخوله بـGoogle
     أو برمز البريد يكفيه الاسم، إلّا إن وضع كلمة مرور بنفسه برابط الاسترجاع (pwSet).
     v-audit-main: المعيار واحد — needsPassword (v-lock-acct/v-lock-r2: passwordSet وsv وأثر resetTokenHash للسجلّ القديم) ويقبل pwSet من main أيضًا؛
     needsPassword لا يطلب كلمة لسجلّ بلا salt/hash، فالشرط أدناه هو needsPassword نفسه بصيغة main. */
  const noPassword = !needsPassword(user);
  if (user.hash && user.salt && !noPassword) {
    const failKey = 'db/acct-del-fail/' + n(key);
    let fails = 0;
    try { fails = Number(await kv.kvGetRaw(failKey)) || 0; } catch (e) { fails = 0; }
    if (fails >= FAIL_MAX) return { status: 429, body: { ok: false, code: 'too_many' } };
    if (!password || !verifyPassword(password, user.salt, user.hash)) {
      try { const c = Number(await kv.kvIncr(failKey)); if (c === 1) await kv.kvExpire(failKey, FAIL_TTL); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/account-delete:76'); /* guard-ok — العدّاد أفضل جهد؛ الرفض قائم */ }
      return { status: 401, body: { ok: false, code: 'wrong_password' } };
    }
  }

  // v-lock-acct (srv-auth-1 · pages-static-3): المشاركات تُجمع قبل أيّ أثر — تعذّر السرد = لا حذف (لا «تم» ومشاركاته منشورة)
  let shareKeys, keys, songs, cloud;
  try { keys = await ownerKeys(key, user, auth); songs = await require('./song-share.js').ownedSongKeys(kv, keys); cloud = await require('./song-cloud.js').owned(keys, kv); shareKeys = (await ownedShares(kv, keys)).concat(songs.keys); } // v-song: وأغانيه المهداة
  catch (e) { console.error('[account-delete] share scan failed'); return { status: 503, body: { ok: false, code: 'retry' } }; }

  const renew = await stopAutoRenew(token, opt, [...keys]);
  if (renew.code !== 200) return { status: 502, body: { ok: false, code: 'billing' } };

  /* v-lock-r2 (userdata-1): البيانات تبقى تحت الاسم الذي كُتبت به (تغيير الاسم ينقل العدّادات وحدها — moveLiveCounters)، والفهارس تحمل
     الاسم وقت كتابتها — فحذف حساب غيّر اسمه كان يترك محادثاته وذاكرته وتذكيراته (تصل إشعاراتها جهازه بعد الحذف) واشتراك إشعاراته تحت اسمه
     السابق، وفهرسَي بريده وهاتفه (وفيهما البريد والرقم). الآن لكلّ مفاتيحه المثبتة بشواهدها (ownerKeys أعلاه، الاسم المتروك لا يُعطى لغيره). */
  const removed = [];
  const del = async (k) => { try { await kv.kvDel(k); removed.push(k); } catch (e) { console.error('[account-delete] del failed: ' + k.split(/[:/]/).slice(0, k.startsWith('db/') ? 2 : 1).join('/')); } }; // نوع المفتاح وحده: db/phone-index/<رقم> وdb/email-index/<بريد> كانا يُطبعان كاملين (v-talk-contacts-sync)
  for (const owner of keys) {
    for (const k of singleKeys(owner)) await del(k);
    for (const p of prefixKeys(owner)) {
      let list = [];
      try { list = await kv.kvList(p); } catch (e) { list = []; }
      for (const k of list) if (ownPrefixKey(p, k)) await del(k);
    }
  }
  // مشاركاته العامّة والخاصّة ومداخل «استكشف» لها (جُمعت أعلاه بمالكها — v-lock-acct)
  for (const k of shareKeys) await del(k);
  if (songs.members.length) { try { await kv.kvPipeline(songs.members.map((m) => ['ZREM', 'db/song/idx', m])); } catch (e) { require('./_swallow.js').swallow(e, '_lib/account-delete:song-idx'); /* مساحة محجوزة تنقضي بعمرها */ } }
  try { await require('./song-cloud.js').toss(cloud, kv); } catch (e) { console.error('[account-delete] song-cloud toss failed'); } // v-song-cloud: لا تُقرأ من الآن، والبايتات بعد الشاهد
  // الفهارس تُحذف إن كانت تشير إليه وحده (لا يمسّ حسابًا آخر يحمل البريد نفسه) — بأيّ من مفاتيحه (v-lock-r2، userdata-1)
  const mine = (v) => keys.has(String(v || '').trim().toLowerCase());
  const email = String(user.email || '').trim().toLowerCase();
  if (email) {
    try { const idx = await kv.kvGetJSON('db/email-index/' + email); if (idx && mine(idx.username)) await del('db/email-index/' + email); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/account-delete:106'); /* guard-ok — فهرس مقروء بعطب يبقى؛ الحساب نفسه شاهد محذوف فلا يدخل به أحد */ }
    try { const al = await kv.kvGetJSON('db/alias/g_' + email); if (al && mine(al.primary)) await del('db/alias/g_' + email); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/account-delete:107'); /* guard-ok — كما أعلاه */ }
  }
  const phone = String(user.phone || '').trim();
  if (phone) {
    try { const idx = await kv.kvGetJSON('db/phone-index/' + phone); if (idx && mine(idx.username)) await del('db/phone-index/' + phone); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/account-delete:111'); /* guard-ok — كما أعلاه */ }
    // v-talk-contacts-sync: فهرس بصمة الرقم كفهرسه (المطابقة تشترط الحساب حيًّا، فالباقي بعطب لا يطابق أحدًا)
    const hk = 'db/phone-hash/' + require('./phone-link.js').phoneHash(phone);
    try { const hx = await kv.kvGetJSON(hk); if (hx && mine(hx.username)) { await kv.kvDel(hk); removed.push(hk); } /* لا del(): سجلّ فشله يطبع المفتاح وفيه البصمة */ } catch (e) { require('./_swallow.js').swallow({ message: 'hash index delete failed' }, '_lib/account-delete:hash'); /* guard-ok — رسالة ثابتة: لا بصمة في السجلّ */ }
  }
  /* v-chat-mail-img (المراجعة العدائيّة): أدواره المنتظرة لإيميل المحادثات اليوميّ ومصغّرات صوره — كانت تصل المالك صباح الغد بعد «تم الحذف».
     عطب المخزن هنا لا يوقف الحذف: الجرد اليوميّ يُسقط أدوار أيّ حساب شاهده {deleted:true} (chat-mail.dailyDigest)، والمصغّرات تُحذف بحذف يومها */
  try { await require('./chat-mail.js').forgetUser([...keys], { kv, now: opt.now }); } catch (e) { console.error('[account-delete] chat-mail forget failed'); }
  // السجلّ: شاهد بلا بيانات — والاسم محجوز (v-name-reuse)
  await auth.putUser(key, { deleted: true, deletedAt: Number(opt.now) || Date.now(), selfDeleted: true });
  try { const c = require('./song-cloud.js'); const all = await c.owned(keys, kv); await c.toss(all, kv).catch(() => console.error('[account-delete] song-cloud toss failed')); await c.sweep(all, kv); } catch (e) { console.error('[account-delete] song-cloud sweep failed'); } // ومعها ما رُفع أثناء الحذف: بعد الشاهد لا يُحفظ جديد
  return { status: 200, body: { ok: true, removed: removed.length } };
}

module.exports = { deleteAccount, singleKeys, prefixKeys, FAIL_MAX, needsPassword, ownsShare };
