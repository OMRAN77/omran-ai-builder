// نظام النقاط الموحد — المحفظة الرقمية للتطبيق.
// النقاط = عملة موحدة تُصرف على مها والصور والفيديو — الأسعار في COSTS أدناه وحدها (لا أرقام في التعليقات تتقادم).
// هدية الترحيب عند التسجيل = 70 نقطة (فيديو اقتصاديّ + صورة، أو ٤ دقائق مع مها).
// المالك (omran) = بلا حدود، لا يُخصم منه شيء أبدًا.
const { getUser, putUser, isBanned } = require('./auth.js');
const { isVip } = require('./_vip.js');
const media = require('./_mediaPlans.js');
const planVideos = require('./_planVideos.js'); // v-plan-videos

// v-owner-core: قائمة المالك الموحّدة من _owner.js — ‹omran› مدمج دائمًا
// والبيئة تضيف أسماء ولا تستبدله (قيمة بيئة مغلوطة كانت تُسقط إعفاء المالك).
const OWNER_LIST = require('./_owner.js').ownerList();

// أسعار الخدمات بالنقاط — المرجع الوحيد في كل الخادم.
// v-costs-2026-09 (قرار المالك ١٢ سبتمبر): الصورة كانت ١٠ نقاط (٠.٢٠$) بينما
// المسار الإبداعي (برو + أفضل-من-٢ + إعادة محاولة) يكلّف ٠.٣٠–٠.٧٠$ — خسارة؛
// وصفحة الأسعار تعلن ٢٠ أصلًا. دقيقة مها على gpt-realtime كانت على الحافة.
// v-plan-routing (قرار المالك ٢٠ سبتمبر — جدول الباقات النهائيّ): الفيديو رُخّص (Runway ٥٥، Veo ٢٧٥)
// كي يكون في متناول الباقات (Plus فيديو، Pro فيديوان، Max ثلاثة)، والصورة الإبداعيّة (برو + أفضل-من-٢)
// تُسعَّر ٣٥ لأنّها تكلّف ضعف الصورة العاديّة تقريبًا.
const COSTS = {
  maha_minute: 15,   // دقيقة مكالمة مع مها
  runway_video: 55,  // فيديو Runway ‏10 ثواني
  // v-fair-video (قرار المالك ٥ أكتوبر، الجدول الثاني): كلّ خدمة ≈ ٣ أضعاف تكلفتها على سعر نقطة Pro. الفيديو بالصوت كان
  // ×٤٫٨ والسينمائيّ ×٩ (أرخص علينا من فيديو الصوت ويُباع أغلى منه). أسوأ ربح يبقى على مها، فهذا لا ينقصه.
  veo_video: 175,    // فيديو Veo 3 ‏8 ثواني (بالصوت) — تكلفته ٤٤٠ فلسًا (_mediaPlans UNIT_COST)
  // v-minimax-h3 (قرار المالك ١١ أكتوبر ٢٠٢٦، بكلماته «٥٥ نقطة»): الاقتصاديّ صار MiniMax-H3 بتكلفة ١٧٦ فلسًا (كان ٤٠ نقطة على ١٠٣) —
  // ٥٥ ≈ ×٣٫١ من التكلفة على سعر نقطة الرزمة ويساوي سعر الجودة العالية (runway_video)، وضمن قاعدة v-fair-video (×٢٫٤ على سعر نقطة Pro بعد الرسوم).
  minimax_video: 55, // فيديو المحرّك الاقتصادي (بصوت)
  omni_video: 120,   // فيديو المحرّك السينمائيّ (Gemini Omni) — تكلفته ٢٩٤ فلسًا ($0.10/ثانية)
  image: 20,         // توليد/تعديل صورة
  image_creative: 35, // صورة إبداعيّة (تعديل إبداعيّ على المحرّك الأقوى + أفضل-من-٢) — تُستكمل فوق image
  image_4k: 30,      // صورة بدقة 4K (طلب صريح: 4k / للطباعة / دقة عالية)
  image_upscale: 5,  // زرّ «دقّة أعلى»: ترقية صورة قائمة بمكبّر دقّة (v-img-upscale)
  /* v-song (قرار المالك ٢٥ ديسمبر ٢٠٢٦: «من الاشتراكات نفسها، من النقاط»؛ السعر ٢٠ من العرض الذي وافق عليه): أغنية من كلماته — تكلفتها
     ≈ ٣٧ فلسًا. نقاط الباقات والرزم وحدها: ليست في UNIT_COST فلا تُخصم من رصيد «صور وفيديو» (باقة أخرى لها قرارها). */
  song: 20,
  screen_guide: 5,   // جلسة إرشاد بصريّ — تُخصم مرة واحدة للجلسة كاملة
  // v-video-watch (قرار المالك ٥ أكتوبر، «الدقّة العالية»): فيديو مرفق في المحادثة يُشاهَد ويُسمَع معًا — نقطة للفيديو +
  // نقطتان لكلّ دقيقة بدأت (تكلفته ≈ ٠٫٠٩ درهم للدقيقة بالدقّة العالية ⇒ ≈ ٢٫٥–٣ أضعاف على سعر نقطة Pro). video-watch.js.
  video_watch_base: 1,
  video_watch_min: 2,
  premium_claude: 20,  // رد احترافي 👑 Claude Opus 5
  premium_openai: 15,  // رد احترافي 👑 أقوى موديل OpenAI
  premium_gemini: 12,  // رد احترافي 👑 Gemini 3.1 Pro
};

// خرائط الموديلات البريميوم — المرجع الوحيد في الخادم.
const PREMIUM_MODELS = {
  claude: 'claude-opus-5',
  openai: 'gpt-6-astra',
  gemini: 'gemini-3.1-pro-preview',
};
const PREMIUM_COST = {
  claude: 20,
  openai: 15,
  gemini: 12,
};

// هدية الترحيب للمسجلين الجدد (فيديو + صورة مجانًا فعليًا).
const WELCOME_POINTS = 70;

function isOwner(username) {
  return !!username && OWNER_LIST.includes(String(username).trim().toLowerCase());
}

// VIP = نفس معاملة المالك في النقاط بالضبط: لا خصم، لا رصيد، لا حدّ
// (see _lib/_vip.js). المالك يُفحص أوّلًا دائمًا فلا يمسّ Redis، وقائمة
// VIP تُقرأ من ذاكرة ٣٠ ثانية. isVip لا ترمي: عطبٌ فيها = مستخدم عاديّ.

// v-points-session: رمز الجلسة كما يصنعه auth.makeToken حرفيًّا (u نصّ، exp رقم في المستقبل) — النسخة المحلّيّة كانت تقبل حمولة بلا exp
function verifyToken(token) {
  return require('./_session.js').sessionUser(token);
}

// يقرأ رصيد المستخدم. الحسابات القديمة اللي انفتحت قبل نظام النقاط
// ما عندها حقل points — تُمنح هدية الترحيب 70 نقطة تلقائيًا أول قراءة.
async function readPoints(username) {
  const user = await getUser(username);
  if (!user || user.deleted) return null;
  // The live counter wins when it exists — the record is only a mirror.
  try {
    const raw = await kvGetRaw(balanceKey(username));
    if (raw !== null && raw !== undefined && String(raw) !== '') {
      const live = Number(raw);
      if (Number.isFinite(live)) return { user, points: Math.max(0, Math.floor(live)) };
    }
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/points:85'); /* fall through to the record */ }
  if (typeof user.points !== 'number' || !Number.isFinite(user.points)) {
    user.points = WELCOME_POINTS;
    user.welcomeGift = true;
    try { await putUser(username, user); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/points:89'); /* best-effort */ }
  }
  return { user, points: Math.max(0, Math.floor(user.points)) };
}

// ---------------------------------------------------------------------------
// المحفظة الذرّية
// ---------------------------------------------------------------------------
// The balance used to live only inside the user record, so spending was
// read → check → write. Ten concurrent requests all read the same number and
// all passed the check, which let a 70-point account start several 400-point
// Veo videos — a real cash cost, not a quota overrun.
//
// The live balance now lives in its own Redis integer and moves with DECRBY,
// which Redis evaluates under its own lock. The user record keeps a mirror so
// nothing else in the app has to change, and so an existing account migrates
// on first touch instead of losing its points.
const { kvIncrBy, kvDecrBy, kvSetIfAbsent, kvGetRaw, kvPipeline, kvDel } = require('./kv.js');

function balanceKey(username) {
  return 'points:' + encodeURIComponent(String(username).trim().toLowerCase());
}

/** Seeds the counter from the user record the first time we see this account. */
async function ensureBalance(username) {
  const key = balanceKey(username);
  const raw = await kvGetRaw(key);
  if (raw !== null && raw !== undefined && String(raw) !== '') return Number(raw);
  const rec = await readPoints(username);
  const seed = rec ? rec.points : 0;
  await kvSetIfAbsent(key, seed);
  const now = await kvGetRaw(key);
  return Number(now == null ? seed : now);
}

/** Keeps the user record in step with the counter. Best-effort by design. */
/* v-lock-credit (x-build-1، باب المال بموافقة المالك ٢٧ أكتوبر): المرآة كانت تقرأ السجلّ ثمّ تكتبه كاملًا خارج قفل الحساب، فقراءةٌ سبقت
   سحب باقة (استرداد أو اعتراض) تصل كتابتها بعده فتعود الباقة المسحوبة. مهلة (د) في pay-refund (٣٠٠ms) تضيّق النافذة ولا تسدّها،
   وبها كان اختبار pay-refund ٢٥ يتقلّب تحت الحمل. الآن تحت قفل الحساب نفسه (withAccount) على نسخة طازجة، والرقم من العدّاد الحيّ
   لحظتها. قفلٌ بيد عمليّة دفع أكثر من MIRROR_WAIT_MS ⇒ تُترك المرآة (العدّاد هو المرجع في readPoints) ولا ينتظر الصرف ٨ ثوانٍ. */
const MIRROR_WAIT_MS = 2000;
async function mirrorToUser(username, points) {
  try {
    await require('./create-checkout-session.js').withAccount(username, async (name, user) => {
      if (!user || user.deleted) return;
      const raw = await kvGetRaw(balanceKey(name));
      const live = (raw !== null && raw !== undefined && String(raw) !== '') ? Number(raw) : Number(points);
      if (!Number.isFinite(live)) return;
      user.points = Math.max(0, Math.floor(live));
      await putUser(name, user);
    }, MIRROR_WAIT_MS);
  } catch (e) {
    console.warn('[points] mirror failed for ' + username + ':', e && e.message);
  }
}

// يخصم نقاطًا من رصيد المستخدم. المالك لا يُخصم منه.
// يرجع { ok:true, points } أو { ok:false, reason:'insufficient'|'auth', points }.
async function spendPoints(username, amount, reason, opts) {
  if (!username) return { ok: false, reason: 'auth', points: 0 };
  // owner:true للـVIP أيضًا وعن قصد: نداءٌ واحد على الأقل يقرأ هذا الحقل
  // ليقرّر «هل أجدول استرجاعًا؟» (api/_lib/openai.js). VIP لم يُخصم منه
  // شيء، فاسترجاعه كان سيهديه نقاطًا من العدم. الحقل vip يميّز الحالتين.
  if (isOwner(username)) return { ok: true, points: Infinity, owner: true };
  if (await isVip(username)) return { ok: true, points: Infinity, owner: true, vip: true };
  // Suspended account: never let a live token drain the points balance.
  if (await isBanned(username)) return { ok: false, reason: 'auth', banned: true, points: 0 };
  // v-sec-rename-spend: تغيير الاسم ينقل الرصيد (نسخ ثمّ حذف) تحت قفل خاصّ به. خصمٌ بالاسم القديم
  // أثناء النقل كان يُخصم ثمّ يُمحى مع المفتاح القديم فيضيع — فنرفض الخصم ما دام القفل قائمًا (أقلّ
  // من ثانية، والواجهة تعيد المحاولة برمزها الجديد). القفل أفضل جهد: عطب قراءته لا يوقف خصمًا.
  try {
    if (await require('./kv.js').kvGetRaw('db/rename-lock/' + encodeURIComponent(username))) {
      return { ok: false, reason: 'renaming', points: 0 };
    }
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/points:154'); /* guard-ok — تعذّر قراءة القفل لا يوقف الخصم */ }
  const amt = Math.max(0, Math.floor(Number(amount) || 0));
  if (amt === 0) return { ok: true, points: 0 };

  // v-plan-videos: صلاحيّة فيديوهات الباقة (Pro ٢ · Max ٣) وحدها — للاقتصاديّ والترند. لا نقاط ولا رصيد اشتراك هنا:
  // نفادها يرجع ok:false فيكمل المتّصل بالتأكيد والخصم العاديّ كما كان.
  if (opts && opts.planVideoOnly) {
    try {
      const pv = await planVideos.trySpendPlanVideo(username, amt);
      if (pv) { await meterOp(username, reason); return { ok: true, points: 0, spent: 0, reason, planVideo: true, planVideosLeft: pv.left }; }
    } catch (e) { console.warn('[points] plan video skipped:', e && e.message); }
    return { ok: false, reason: 'plan_video', points: 0 };
  }

  // v-media-plans: مشترك الصور/الفيديو يُخصم من رصيد اشتراكه أوّلًا، ونفاده يرجع للنقاط.
  try {
    const m = await media.trySpendMedia(username, amt, reason);
    if (m) { await meterOp(username, reason); return { ok: true, points: 0, spent: 0, reason, media: m.media, pool: m.pool, mediaLeft: m.left }; } // pool: الخانة (v-media-merge)
  } catch (e) { console.warn('[points] media spend skipped:', e && e.message); }

  let before;
  try {
    before = await ensureBalance(username);
  } catch (e) {
    console.error('[points] balance unavailable:', e && e.message);
    return { ok: false, reason: 'auth', points: 0 };
  }
  if (!Number.isFinite(before)) return { ok: false, reason: 'auth', points: 0 };
  if (before < amt) return { ok: false, reason: 'insufficient', points: Math.max(0, before), needed: amt };

  // Deduct first, then look at the result. Losing the race means the balance
  // went negative — we hand the points straight back and refuse, so two callers
  // can never both spend the same last credit.
  let after;
  try {
    after = Number(await kvDecrBy(balanceKey(username), amt));
  } catch (e) {
    console.error('[points] DECRBY failed:', e && e.message);
    return { ok: false, reason: 'auth', points: 0 };
  }
  if (after < 0) {
    try { await kvIncrBy(balanceKey(username), amt); } catch (e) { console.error('[points] rollback failed:', e && e.message); }
    return { ok: false, reason: 'insufficient', points: Math.max(0, after + amt), needed: amt };
  }

  await mirrorToUser(username, after);
  await meterOp(username, reason);
  return { ok: true, points: after, spent: amt, reason };
}

// v-cost-meter: تكلفة العمليّة علينا (جدول الوسائط) في عدّاد الشهر لهذا الحساب — أفضل جهد، لا يوقف الخصم.
async function meterOp(username, reason) {
  try { await require('./cost-meter.js').meterOp(username, reason); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/points:206'); /* guard-ok — القياس لا يوقف خدمة */ }
}

/* v-lock-r2 (money-invariants-9): الردّ يأتي باسم وقت الخصم (تذكرة الفيديو job.u، حجز صورة مها، تذكرة الباقة) — وبعد تغيير الاسم كان
   ensureBalance يبذر عدّادًا يتيمًا للاسم الميّت من شاهده (0) ويزيده، والمرآة تتبع movedTo فلا يتغيّر رصيد الحساب: النقاط والفيديو
   (علامة الردّ نهائيّة) يضيعان معًا. الردّ يتبع الشاهد إلى الحساب الحيّ (٣٢ قفزة كالشحن)؛ تعذّر القراءة = الاسم كما جاء (كما كان). */
async function liveName(username) {
  try {
    const { name, user } = await require('./create-checkout-session.js').liveAccount(username);
    return (user && !user.deleted && name) ? String(name) : username;
  } catch (e) { return username; } // guard-ok — القراءة تحسين؛ الردّ إلى الاسم كما جاء كما كان
}

// يعيد نقاطًا للمستخدم (استرجاع عند فشل توليد بعد الخصم).
// v-refund-kind (مراجعة باب المال ١٦ أكتوبر): how اختياريّ = نتيجة spendPoints نفسها، فيعود الردّ بنوع الخصم: صلاحيّة الباقة لها
// (ضياع تذكرتها = نقاطًا كي لا يخرج بلا شيء)، ورصيد الاشتراك له ثمّ النقاط، والنقاط للنقاط وحدها. بلا how يُطابَق بالمبلغ كما كان —
// وهناك كانت تذكرة صلاحيّة قديمة بالمبلغ نفسه (فيديو ترند نجح قبل ساعة) تبتلع ردّ فيديو دُفع نقاطًا، فتبقى النقاط مخصومة.
async function refundPoints(username, amount, how) {
  if (!username || isOwner(username)) return;
  username = await liveName(username);
  if (isOwner(username)) return;
  if (await isVip(username)) return; // لم يُخصم منه شيء، فلا شيء يُعاد.
  let amt = Math.max(0, Math.floor(Number(amount) || 0));
  if (!amt) return;
  const kind = (how && typeof how === 'object') ? (how.planVideo ? 'plan' : (how.media ? 'media' : 'points')) : '';
  if (!kind || kind === 'plan') {
    try { amt = await planVideos.refundPlanVideo(username, amt); } catch (e) { console.warn('[points] plan video refund skipped:', e && e.message); } // v-plan-videos
    if (!amt) return;
  }
  if (!kind || kind === 'media') {
    try { amt = await media.refundMedia(username, amt, kind === 'media' ? (how.pool || '') : ''); } catch (e) { console.warn('[points] media refund skipped:', e && e.message); } // بالخانة نفسها حين تُعرف
    if (!amt) return;
  }
  // Must go through the same atomic counter as the deduction. A read-modify-
  // write refund running next to a concurrent spend would overwrite it and
  // silently hand back points that were legitimately taken.
  try {
    await ensureBalance(username);
    const after = Number(await kvIncrBy(balanceKey(username), amt));
    await mirrorToUser(username, after);
  } catch (e) {
    console.error('[points] refund failed for ' + username + ':', e && e.message);
  }
}

/* v-talkchar-confirm (مراجعة باب المال): هل يكفي ما عنده لسلسلة خصوم؟ steps = [[السبب، النقاط]…] بترتيب خصمها. قراءة فقط — لا خصم
   ولا تذكرة؛ الحكم عند السباق لـspendPoints. المالك وVIP نعم، والموقوف لا. كلّ خطوة يغطّيها رصيد اشتراك ساري (media.coverage، كما
   يصرفه trySpendMedia بالفلس) لا تُحسب نقاطًا، والباقي يُقارن برصيد النقاط. يُسأل قبل خطوة مدفوعة تسبق الفيديو (كرتنة الشخصيّة
   الناطقة) كي لا تُخصم ثمّ يرجع points_insufficient. عطب القراءة لا يمنع — الخصم يحكم. */
async function canAfford(username, steps) {
  if (!username) return false;
  if (isOwner(username) || (await isVip(username))) return true;
  if (await isBanned(username)) return false;
  const list = Array.isArray(steps) ? steps : [];
  let need = 0;
  try {
    const covered = await media.coverage(username, list.map((s) => s[0]));
    list.forEach((s, i) => { if (!covered[i]) need += Math.max(0, Math.floor(Number(s[1]) || 0)); });
  } catch (e) { return true; }
  if (!need) return true;
  try { return (await ensureBalance(username)) >= need; } catch (e) { return true; }
}

/* v-video-enhance-pro: ردّ بالنقاط وحدها — لخدمة سببها خارج جدول الوسائط (UNIT_COST) فخُصمت من النقاط لا من رصيد اشتراك.
   refundPoints أعلاه يمرّ أوّلًا بتذاكر فيديو الباقة ثمّ تذاكر الوسائط، فكان سيحوّل هذا الردّ إلى رصيد اشتراك لم يُخصم منه.
   يرجع true حين عادت النقاط (أو لم يكن شيء مستحقًّا: المالك وVIP والمبلغ صفر)، وfalse حين فشل القيد أو لم يُعرف مصيره — المتّصل
   يعيد لاحقًا.
   mark اختياريّ = [مفتاح، قيمة، مدّة بالثواني]: ختم «رُدّت» يُكتب مع القيد في نداء Redis واحد (pipeline: طلب واحد بترتيبه، لا
   معاملة) — ردّ وقع وختمه لم يُكتب كان يُعاد ثانيةً. معه: رصيد ليس عددًا صحيحًا = false قبل النداء (فلا يفشل INCRBY داخل النداء
   والختم ينجح)، ونداء أجاب وقيده لم يقع يُحذف ختمه (أفضل جهد) فلا يُقرأ «رُدّت» بلا قيد. وfalse مع mark قد تعني «وقع وضاع
   الجواب»: المتّصل يقرأ ختمه قبل أن يعيد. المالك وVIP والمبلغ صفر لا يصلون النداء، فالختم لا يُكتب لهم هنا. */
async function refundPointsOnly(username, amount, mark) {
  if (!username || isOwner(username)) return true;
  username = await liveName(username); // v-lock-r2 (money-invariants-9)
  if (isOwner(username)) return true;
  if (await isVip(username)) return true; // لم يُخصم منه شيء، فلا شيء يُعاد.
  const amt = Math.max(0, Math.floor(Number(amount) || 0));
  if (!amt) return true;
  let after;
  try {
    const seed = await ensureBalance(username);
    if (mark) {
      if (!Number.isInteger(seed)) throw new Error('balance is not an integer');
      const r = await kvPipeline([['INCRBY', balanceKey(username), String(amt)], ['SET', String(mark[0]), String(mark[1]), 'EX', String(mark[2])]]);
      if (r[0] == null || !Number.isFinite(Number(r[0]))) {
        await kvDel(String(mark[0]));
        throw new Error('refund not applied');
      }
      after = Number(r[0]);
    } else after = Number(await kvIncrBy(balanceKey(username), amt));
  } catch (e) { console.error('[points] refund failed for ' + username + ':', e && e.message); return false; }
  try { await mirrorToUser(username, after); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/points:283'); /* guard-ok — المرآة لا تقلب نتيجة الردّ */ }
  return true;
}

/* v-plans-gate (طلب المالك ٦ أكتوبر: «انتهاء الخدمة ولا تجديد … تحوّله إلى الاشتراك»): نهاية كلّ اشتراك من سجلّ الحساب
   وحده (بلا Stripe) — باقة المحادثة وباقات الصور والفيديو ومها، بالنافذة نفسها التي تحكم سريانها (tier.planActive
   و_mediaPlans.mediaActive: ٣٥ يومًا من آخر دفعة). الواجهة تنبّه قبل الانتهاء بثلاثة أيّام وبعده مرّة؛ وما انتهى قبل
   أكثر من شهر لا يُرسل (لا تنبيه عن اشتراك قديم). */
const SUBS_STALE_MS = 30 * 86400000;
function subsOf(user, now) {
  const out = [];
  if (!user || user.deleted) return out;
  const t = typeof now === 'number' ? now : Date.now();
  const tier = require('./tier.js');
  const add = (kind, plan, at, windowDays) => {
    const from = Number(at || 0);
    if (!(from > 0)) return;
    const endsAt = from + windowDays * 86400000;
    if (t - endsAt > SUBS_STALE_MS) return;
    out.push({ kind, plan, endsAt, active: t <= endsAt });
  };
  const plan = String(user.plan || '').toLowerCase();
  const cp = tier.chatPeriod(user, t); // v-lock-subs (srv-money-4): الفعليّة — بعد انتهاء الأعلى تسري الأدنى المدفوعة تحتها، فلا «انتهى» وهو مشترك
  if (cp) add('chat', cp.plan, cp.at, tier.SUB_WINDOW_DAYS);
  else if (tier.PLAN_KEYS.includes(plan)) add('chat', plan, user.planUpdatedAt, tier.SUB_WINDOW_DAYS);
  for (const kind of media.MEDIA_KINDS) { // v-media-merge: والمدموجة ('mix')
    const m = user.media && user.media[kind];
    if (m && media.MEDIA_PLANS[m.plan] && media.MEDIA_PLANS[m.plan].media === kind) add(kind, m.plan, m.at, media.MEDIA_WINDOW_DAYS);
  }
  return out;
}

// نفس دوال الخصم لكن عبر التوكن مباشرة (للاستخدام من نقاط النهاية الأخرى).
async function spendByToken(token, amount, reason) {
  const username = verifyToken(token);
  if (!username) return { ok: false, reason: 'auth', points: 0 };
  return spendPoints(username, amount, reason);
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  try {
    let body = req.body;
    if (!body || typeof body === 'string') body = JSON.parse(body || '{}');
    const { action, token, amount, reason } = body || {};
    const username = verifyToken(token);

    if (action === 'balance') {
      // v-vmk-price-src: الأسعار عامّة — الزائر يرى في صانع الفيديو الرقم الذي يُخصم نفسه (COSTS) لا رقمًا مكتوبًا في الواجهة.
      if (!username) { res.status(200).json({ ok: true, authed: false, points: 0, costs: COSTS }); return; }
      if (isOwner(username)) { res.status(200).json({ ok: true, authed: true, owner: true, points: null, unlimited: true, costs: COSTS, tier: 'owner', plan: null }); return; }
      // VIP: الواجهة تقرأ unlimited وحده (∞ بدل الرقم)، وowner يبقى false
      // لأنّه ليس مالكًا — لوحة التحكّم لا تُفتح له، الحدّ وحده يسقط.
      if (await isVip(username)) { res.status(200).json({ ok: true, authed: true, owner: false, vip: true, points: null, unlimited: true, costs: COSTS, tier: 'vip', plan: null }); return; }
      // v-maha-img-hold: صورة مها لم يؤكَّد حفظها خلال دقائق = لم تصل — تُردّ نقاطها قبل قراءة الرصيد فيظهر الرقم بعد الردّ.
      try { await require('./image-hold.js').settleStale(username); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/points:341'); /* guard-ok — التسوية أفضل جهد ولا توقف قراءة الرصيد */ }
      try { await require('./video-job.js').sweepStaleVideoJobs(username); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/points:342'); /* guard-ok — v-video-sweep: فيديو لم يُسلَّم تُردّ نقاطه هنا، وعطبه لا يوقف قراءة الرصيد */ }
      const rec = await readPoints(username);
      if (!rec) { res.status(200).json({ ok: true, authed: false, points: 0, costs: COSTS }); return; }
      // v-plan-routing: الباقة السارية مع الرصيد (الواجهة تقفل منتقي المزوّد لغير Max). عطب القراءة = مجّاني.
      let __t = null;
      try { __t = await require('./tier.js').resolveTier(username); } catch (e) { __t = null; }
      let __media = {};
      try { __media = await media.mediaStatus(username); } catch (e) { __media = {}; }
      res.status(200).json({
        media: __media,
        ok: true, authed: true, owner: false,
        points: rec.points,
        mahaTrialUsed: !!rec.user.mahaTrialUsed,
        costs: COSTS,
        tier: (__t && __t.tier) || 'free',
        plan: (__t && __t.plan) || null,
        subs: subsOf(rec.user), // v-plans-gate
      });
      return;
    }

    if (action === 'consume') {
      // خصم من العميل (مثال: دقيقة مها أثناء المكالمة). المبالغ المسموحة
      // محصورة بأسعار الخدمات المعروفة فقط — ما نقبل أرقام عشوائية.
      if (!username) { res.status(401).json({ ok: false, reason: 'auth' }); return; }
      const allowed = Object.values(COSTS);
      const amt = Math.floor(Number(amount) || 0);
      if (!allowed.includes(amt)) { res.status(400).json({ ok: false, reason: 'bad_amount' }); return; }
      const result = await spendPoints(username, amt, String(reason || 'client'));
      res.status(200).json(result);
      return;
    }

    // v-maha-img-hold: العميل حفظ صورة مكالمة مها في المحادثة ← يثبت خصمها (بلا هذا تُردّ تلقائيًّا بعد دقائق).
    if (action === 'image-ack') {
      if (!username) { res.status(401).json({ ok: false, reason: 'auth' }); return; }
      const r = await require('./image-hold.js').ackImage(username, body.hold);
      res.status(200).json({ ok: true, committed: !!(r && r.committed) });
      return;
    }

    // v-media-plans: إعداد جودة الصور لمشترك الصور (عاديّة/عالية). v-media-merge: ومشترك «صور وفيديو».
    if (action === 'media-quality') {
      if (!username) { res.status(401).json({ ok: false, reason: 'auth' }); return; }
      const ok = await media.setImageQuality(username, String(body.quality || ''));
      res.status(ok ? 200 : 400).json({ ok });
      return;
    }

    if (action === 'maha-trial-used') {
      // تسجيل استهلاك الدقيقة التجريبية المجانية لمها (مرة وحدة بالعمر).
      if (!username) { res.status(401).json({ ok: false, reason: 'auth' }); return; }
      if (!isOwner(username)) {
        const rec = await readPoints(username);
        if (rec && !rec.user.mahaTrialUsed) {
          rec.user.mahaTrialUsed = true;
          await putUser(username, rec.user);
        }
      }
      res.status(200).json({ ok: true });
      return;
    }

    res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    res.status(500).json({ error: 'points error' });
  }
};

module.exports.COSTS = COSTS;
module.exports.subsOf = subsOf; // v-plans-gate
module.exports.PREMIUM_MODELS = PREMIUM_MODELS;
module.exports.PREMIUM_COST = PREMIUM_COST;
module.exports.WELCOME_POINTS = WELCOME_POINTS;
module.exports.spendPoints = spendPoints;
module.exports.ensureBalance = ensureBalance; // v-pay-seed: الشحن يبذر العدّاد من السجلّ لا من صفر
module.exports.spendByToken = spendByToken;
module.exports.refundPoints = refundPoints;
module.exports.refundPointsOnly = refundPointsOnly; // v-video-enhance-pro: ردّ لا يمرّ بتذاكر الباقات
module.exports.canAfford = canAfford; // v-talkchar-confirm: قراءة فقط قبل خطوة مدفوعة تسبق الفيديو
module.exports.readPoints = readPoints;
module.exports.isOwnerUsername = isOwner;
module.exports.verifyPointsToken = verifyToken;

/**
 * بوابة تأكيد قبل أي عملية تصرف نقاطًا.
 *
 * v204 سجّل الحادثة التي وُجدت هذه من أجلها: مستخدم كتب «أريد فيديو» فقط،
 * فولّد التطبيق مقطعًا عشوائيًا وأحرق 60 نقطة على شيء لم يطلبه أحد.
 *
 * Now that tools are invoked by the model rather than by an explicit button,
 * that mistake gets easier, not harder — so the check lives in the code, not
 * in a model instruction that can be talked around.
 *
 * The caller must send { confirmed: true }. Without it the endpoint returns a
 * price quote and spends nothing.
 */
function requireConfirmation(body, cost, label) {
  const confirmed = !!(body && (body.confirmed === true || body.confirm === true));
  if (confirmed) return null;
  return {
    status: 428,
    payload: {
      error: 'confirm_required',
      needsConfirmation: true,
      cost: cost,
      label: label,
      message_ar: 'هذه العملية تخصم ' + cost + ' نقطة (' + label + '). أكّد للمتابعة.',
    },
  };
}

module.exports.requireConfirmation = requireConfirmation;
