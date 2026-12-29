// Shared helper for the free server-proxied providers (Groq / OpenAI / Claude),
// which run on the site owner's own API keys. Enforces a daily message cap per
// logged-in account so a single account can't run up the owner's bill. Usage is
// tracked as one Redis counter per user+day+provider (db/usage/tally/<key>/<date>),
// separate from the account record in db/users/, and resets automatically each
// day (UTC) via a 2-day TTL on the counter key.
const { getUser, putUser, isBanned } = require('./auth.js');
const { kvIncr, kvIncrBy, kvExpire, kvGetJSON, kvDecrBy, kvSetIfAbsent, kvDel } = require('./kv.js');
const { isVip } = require('./_vip.js');
// v-sec-ip-net: عدّادات الزوّار على عنوان IP تُطبَّع إلى الشبكة (/64 لـIPv6) حتّى لا يمنح تدوير
// عنوانٍ داخل /64 حصّةً جديدة. الحجز والاسترجاع يستعملان المفتاح نفسه عبر هذه الدالّة.
function netOf(ip) {
  try { const n = require('./welcome-gift.js').giftNet(ip); if (n) return n; } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/_usage:13'); /* يسقط إلى القصّ */ }
  return (ip && String(ip).trim()) ? String(ip).trim().slice(0, 64) : null;
}
// v-tiers: السقف اليومي صار بحسب الطبقة (ضيف/مجاني/مشترك بباقته) لا رقمًا واحدًا،
// والمزوّدات المدفوعة للمشتركين فقط. انظر tier.js.
const tierLib = require('./tier.js');

// Combined daily limit shared across all three free server-proxied providers
// (Groq + OpenAI + Claude), per logged-in account.
const DAILY_LIMIT = 20;

// The site owner's own account never counts against any daily quota (across
// every provider and STT) — it's their own API keys and their own bill, and
// getting silently blocked mid-testing (e.g. inside the مها voice loop) was
// indistinguishable from a real bug. Case-insensitive match against the
// account username.
// v-owner-open: المالك قد يملك أكثر من حساب — OWNER_USERNAMES بفواصل تغطيها كلها.
// v-owner-core: القائمة الموحّدة من _owner.js — ‹omran› مدمج دائمًا والبيئة تضيف لا تستبدل.
const OWNER_LIST = require('./_owner.js').ownerList();
function isOwnerUsername(username) {
  return !!username && OWNER_LIST.includes(String(username).trim().toLowerCase());
}

// قائمة VIP (see _vip.js): أسماء يمنحها المالك نفس الإعفاء من الحدّ اليوميّ.
// تُفحص بعد فحص المالك دائمًا، فحساب المالك لا يمسّ Redis أصلًا، وفحص
// الباقين يمرّ من ذاكرة ٣٠ ثانية داخل العملية لا من نداء لكل رسالة.
// isVip لا ترمي أبدًا: عطبٌ في القائمة = «ليس VIP» = الحدّ كما كان.

// v-session-dedupe: رمز الجلسة كما يصنعه auth.makeToken حرفيًّا (u نصّ، exp رقم في المستقبل) — نسخة محلّيّة كانت تقبل حمولة بلا exp
function verifyToken(token) {
  return require('./_session.js').sessionUser(token);
}

function tallyKey(key) {
  return 'db/usage/tally/' + encodeURIComponent(key) + '/' + todayStr();
}

function todayStr() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

// Reads today's message count for this key via a single Redis counter
// (INCR-based). GET on the counter key returns its value as a string;
// missing key -> 0.
async function countTally(key) {
  try {
    const raw = await kvGetJSON(tallyKey(key));
    // kvGetJSON attempts JSON.parse; a bare integer string like "3" parses
    // fine to the number 3. Anything unparsable/missing comes back as null.
    const n = typeof raw === 'number' ? raw : parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  } catch (e) {
    return 0;
  }
}

// Increments today's counter for this key by one message. Sets a 2-day
// expiry on first increment so stale counters never accumulate forever
// (the daily limit naturally resets at UTC midnight since the key itself
// is date-scoped).
async function addTally(key) {
  try {
    const k = tallyKey(key);
    const newVal = await kvIncr(k);
    if (newVal === 1) {
      await kvExpire(k, 172800); // 2 days
    }
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/_usage:80');
    // Best-effort: if this fails, worst case is one extra free message slips
    // through today — never block the actual AI request over a bookkeeping write.
  }
}

// v-atomic-quota: الفحص والزيادة في أمر واحد — INCR أوّلًا ثمّ المقارنة، وما تجاوز السقف تُرجَع زيادته.
// كان countTally ثمّ addTally: عشرة طلبات متزامنة تقرأ العدّ نفسه فتمرّ كلّها فوق السقف.
// سقف صفر (الضيف افتراضيًّا) يُرفض قبل أيّ عدّ. عطل KV = مفتوح كما كان (countTally كان يرجع ٠).
// يرجع { ok, count } — count عدّ اليوم بعد هذا الطلب إن قُبل، أو العدّ الممتلئ إن رُفض.
async function takeTally(key, limit) {
  if (limit <= 0) return { ok: false, count: 0 };
  const k = tallyKey(key);
  let n;
  try {
    n = Number(await kvIncr(k));
  } catch (e) {
    return { ok: true, count: 1 }; // عطل KV = مفتوح كما كان
  }
  if (n === 1) {
    try { await kvExpire(k, 172800); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/_usage:100'); /* أفضل جهد كما في addTally: المفتاح مؤرَّخ أصلًا */ }
  }
  if (n > limit) {
    try { await kvDecrBy(k, 1); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/_usage:103'); /* زيادة باقية لا تمرّر رسالة — العدّ يبدو ممتلئًا فقط حتّى انتهاء المفتاح */ }
    return { ok: false, count: n - 1 };
  }
  return { ok: true, count: n };
}

// v-refund-custom (المراجعة المعاكسة): ردّ ما عدّه takeTally في مفتاحه — إنقاص واحد لا ينزل تحت الصفر. أفضل جهد ولا يرمي.
async function giveTally(key) {
  const k = tallyKey(key);
  try {
    const n = Number(await kvDecrBy(k, 1));
    if (n < 0) { await kvIncrBy(k, -n); await kvExpire(k, 172800); } // لا عدّ يُردّ (يوم جديد أو حجز لم يقع) — لا رصيد سالب يفتح السقف
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/_usage:115'); /* أفضل جهد: عدّ باقٍ يحجب طلبًا واحدًا حتّى نهاية اليوم ولا يمرّر شيئًا */ }
}

// v-atomic-quota: سحب رصيد المكافأة تحت قفل قصير لكلّ حساب (SET NX EX) — كان قراءة سجلّ ثمّ كتابته،
// فعشرة متزامنة برصيد ٢ تقرأ ٢ وتكتب ١ وتمرّ كلّها. من لا ينال القفل ينتظر دوره قليلًا ثمّ يُرفض.
// الغالب (لا رصيد) يُرفض بقراءة واحدة بلا قفل كما كان؛ وصاحب الرصيد يُعاد قراءة سجلّه تحت القفل.
async function spendBonus(username) {
  const first = await getUser(username);
  if (!first || first.deleted || !((first.bonusMessages || 0) > 0)) return false;
  const lock = 'db/usage/bonus-lock/' + encodeURIComponent(username);
  let held = false;
  for (let i = 0; i < 40 && !held; i++) {
    held = await kvSetIfAbsent(lock, '1', 10);
    if (!held) await new Promise((r) => setTimeout(r, 50));
  }
  if (!held) return false;
  try {
    const user = await getUser(username);
    if (!user || user.deleted || !((user.bonusMessages || 0) > 0)) return false;
    user.bonusMessages -= 1;
    await putUser(username, user);
    return true;
  } finally {
    await kvDel(lock);
  }
}

// Lifetime cap (not daily) for anonymous guests trying the app before creating
// an account. Tracked by a random client-generated id stored in localStorage
// (see aiapp_guest_id / getGuestId() in index.html), never used for anything
// sensitive — it only limits how many free trial messages one browser gets.
const GUEST_LIMIT = 20;

function isValidGuestId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(id);
}

// Verifies the session token and, if valid and under quota, atomically
// consumes one message from today's allowance (v-atomic-quota: takeTally). Returns:
//   { allowed: true,  username, remaining }
//   { allowed: false, reason: 'auth' | 'limit', username }
// If there is no valid login token but a guestId is supplied, falls back to a
// lifetime free-trial allowance for that anonymous browser instead of hard
// requiring an account (guest mode UX promise: N free messages, no login).
async function checkAndConsume(token, guestId, provider, ip, opts) {
  // Each AI provider (mistral / deepseek / cohere / openai / claude / gemini /
  // groq / openrouter / perplexity) gets its own fully independent daily
  // allowance, so "Ask All" only spends 1 message per provider instead of
  // draining a single shared pool. Callers that don't pass a provider name
  // fall back to a generic bucket ("general") to stay backward compatible.
  const providerKey = provider ? String(provider).toLowerCase() : 'general';
  const o = opts || {};
  // v-free-20-daily: مسارات المحادثة النصّية المستقلّة (groq.js/mistral.js/gemini.js/
  // openrouter.js) تمرّر chatBucket:true — غير المشترك (مجّاني/ضيف) يُعدّ فيها على سلّة
  // 'chat' نفسها التي يستعملها chat.js بدل سلّة مستقلّة لكل مزوّد، وإلا يقدر يضاعف سقفه
  // اليومي بتبديل المزوّد (تعطيل الأدوات أو إرفاق صورة يهبطان على هذه المسارات). المشترك
  // والمالك وVIP لا يتأثّرون: بقيّة الاستدعاءات (card-extract/text-swap…) بلا هذا الخيار.
  const chatBucket = !!o.chatBucket;

  const username = verifyToken(token);
  if (username) {
    // Owner account: unlimited, always allowed, never tallied. VIP accounts
    // get the exact same treatment (المالك أوّلًا: قصر الدائرة بلا نداء Redis).
    if (isOwnerUsername(username) || await isVip(username)) {
      return { allowed: true, username, remaining: Infinity, tier: isOwnerUsername(username) ? 'owner' : 'vip', subscriber: true };
    }
    // Suspended accounts keep a valid token until it expires; refuse here so
    // the ban actually costs them access instead of only the login screen.
    if (await isBanned(username)) return { allowed: false, reason: 'auth', banned: true, username };
    // v-tiers: الطبقة تحدّد السقف — مشترك بباقته، وإلا الطبقة المجانية. المزوّدات
    // المدفوعة (كلود/OpenAI/…/الوكيل) للمشتركين فقط: غير المشترك يُرفض قبل أي عدّ.
    const tier = (o.tier && typeof o.tier === 'object') ? o.tier : await tierLib.resolveTier(username);
    if (!tier.subscriber && tierLib.isPaidProvider(providerKey)) {
      return { allowed: false, reason: 'limit', subscribeOnly: true, username, tier: tier.tier, subscriber: false, message: tierLib.FREE_TEXT.subscribeOnly };
    }
    const limit = Number.isFinite(tier.cap) ? tier.cap : DAILY_LIMIT;
    // Tally key includes today's date, so yesterday's marks simply stop
    // counting (no cleanup needed) and the limit naturally resets at UTC
    // midnight.
    // v-model-lock (فحص الاشتراكات ٥ أكتوبر): والمشترك في سلّة باقته الواحدة 'plan' — نفس سلّة chat.js — بدل سلّة لكلّ
    // مزوّد كانت تضاعف «٥٠ رسالة يوميًّا» بعدد الروابط المباشرة.
    const bucketKey = chatBucket ? (tier.subscriber ? 'plan' : 'chat') : providerKey;
    const key = username + '_' + todayStr() + '_' + bucketKey;
    const taken = await takeTally(key, limit); // v-atomic-quota: INCR ثمّ المقارنة (كان فحصًا ثمّ زيادة)
    if (!taken.ok) {
      // Daily free quota for this provider is used up — fall back to the
      // user's referral bonus balance (a one-time reward pool, not tied to
      // any single provider or day) before finally blocking the request.
      try {
        if (await spendBonus(username)) {
          return { allowed: true, username, remaining: 0, usedBonus: true, tier: tier.tier, subscriber: !!tier.subscriber, plan: tier.plan || null };
        }
      } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/_usage:207'); /* if the bonus check fails, just fall through to blocking */ }
      return { allowed: false, reason: 'limit', username, tier: tier.tier, subscriber: !!tier.subscriber, plan: tier.plan || null, limit,
        message: tier.subscriber ? tierLib.FREE_TEXT.subLimit(limit) : tierLib.FREE_TEXT.freeLimit };
    }
    return { allowed: true, username, remaining: limit - taken.count, limit, tier: tier.tier, subscriber: !!tier.subscriber, plan: tier.plan || null };
  }

  // Guests are counted by network address, not by the id their own browser
  // generated. `guestId` lives in localStorage: one line of script produced a
  // fresh one per request, so the "lifetime" allowance was no allowance at all
  // and the owner's nine API keys were effectively open to anyone.
  // api/edu.js already limits by IP — this is the same approach, applied to the
  // path that actually spends money.
  // v-tiers: الضيف على السلسلة المجانية فقط (GUEST_DAILY، افتراضيًّا ٠: التسجيل أوّلًا)،
  // والمزوّدات المدفوعة مغلقة أمامه.
  if (tierLib.isPaidProvider(providerKey)) {
    return { allowed: false, reason: 'limit', subscribeOnly: true, username: null, tier: 'guest', subscriber: false, message: tierLib.FREE_TEXT.subscribeOnly };
  }
  const guestLimit = tierLib.caps().guest;
  const addr = netOf(ip); // v-sec-ip-net: الشبكة لا العنوان الكامل
  if (addr) {
    const key = 'guestip_' + addr + '_' + (chatBucket ? 'chat' : providerKey);
    const taken = await takeTally(key, guestLimit); // سقف صفر يُرفض قبل أيّ عدّ
    if (!taken.ok) {
      return { allowed: false, reason: 'limit', username: null, tier: 'guest', subscriber: false, limit: guestLimit, message: tierLib.FREE_TEXT.guestLimit };
    }
    return { allowed: true, username: null, remaining: guestLimit - taken.count, limit: guestLimit, tier: 'guest', subscriber: false };
  }

  // No address and no session: refuse rather than fall back to a
  // client-controlled identifier.
  return { allowed: false, reason: 'auth', username: null };
}

// All 9 server-proxied provider keys, used to report per-provider remaining
// quota to the client (read-only — does NOT consume anything) so the UI can
// show a quick "who still has quota today" picker without trial-and-error.
const ALL_PROVIDERS = ['mistral', 'deepseek', 'cohere', 'openai', 'claude', 'gemini', 'groq', 'openrouter', 'perplexity'];

async function getAllRemaining(token, guestId) {
  const username = verifyToken(token);
  const isGuest = !username && isValidGuestId(guestId);
  if (!username && !isGuest) {
    return { authed: false, username: null, remaining: {} };
  }
  if (username && (isOwnerUsername(username) || await isVip(username))) {
    const remaining = {};
    ALL_PROVIDERS.forEach((p) => { remaining[p] = Infinity; });
    return { authed: true, username, remaining, limit: Infinity, tier: isOwnerUsername(username) ? 'owner' : 'vip', subscriber: true };
  }
  // v-tiers: السقف المعروض بحسب الطبقة، والمزوّدات المدفوعة صفر لغير المشترك.
  const tier = username ? await tierLib.resolveTier(username) : { tier: 'guest', cap: tierLib.caps().guest, subscriber: false, plan: null };
  const limit = Number.isFinite(tier.cap) ? tier.cap : DAILY_LIMIT;
  const remaining = {};
  await Promise.all(ALL_PROVIDERS.map(async (p) => {
    if (!tier.subscriber && tierLib.isPaidProvider(p)) { remaining[p] = 0; return; }
    const key = username
      ? username + '_' + todayStr() + '_' + p
      : 'guest_' + guestId + '_' + p;
    const count = await countTally(key);
    remaining[p] = Math.max(0, limit - count);
  }));
  return { authed: true, username: username || null, remaining, limit, tier: tier.tier, subscriber: !!tier.subscriber, plan: tier.plan || null };
}

// Generic metering for endpoints that (a) have their own custom daily cap
// different from the shared text-provider DAILY_LIMIT/GUEST_LIMIT above, and
// (b) may currently be called by the frontend WITHOUT a token/guestId at all
// (e.g. tts.js / translate.js / search.js today). Behaves like
// checkAndConsume() for logged-in users and guests, but additionally falls
// back to metering by client IP when neither a token nor a guestId is
// present, instead of hard-rejecting the request — this keeps today's
// frontend working unmodified while still capping the owner's per-endpoint
// API bill. Only returns { allowed:false, reason:'auth' } if the caller has
// no token, no guestId, AND no discoverable IP (should not normally happen
// on Vercel).
async function checkAndConsumeCustom(token, guestId, ip, provider, dailyLimit) {
  const providerKey = provider ? String(provider).toLowerCase() : 'general';

  const username = verifyToken(token);
  if (username) {
    if (isOwnerUsername(username) || await isVip(username)) {
      return { allowed: true, username, remaining: Infinity };
    }
    if (await isBanned(username)) return { allowed: false, reason: 'auth', banned: true, username };
    const key = username + '_' + todayStr() + '_' + providerKey;
    const taken = await takeTally(key, dailyLimit); // v-atomic-quota
    if (!taken.ok) {
      return { allowed: false, reason: 'limit', username };
    }
    return { allowed: true, username, remaining: dailyLimit - taken.count };
  }

  // Guests: meter by network address first, so rotating the client-supplied
  // guestId (trivially reset from localStorage) can no longer mint fresh
  // per-endpoint quota. This mirrors checkAndConsume()'s guestip_ approach.
  const cleanIp = netOf(ip); // v-sec-ip-net
  if (cleanIp) {
    const key = 'ip_' + cleanIp + '_' + todayStr() + '_' + providerKey;
    const taken = await takeTally(key, dailyLimit); // v-atomic-quota
    if (!taken.ok) {
      return { allowed: false, reason: 'limit', username: null };
    }
    return { allowed: true, username: null, remaining: dailyLimit - taken.count };
  }

  // Only when no IP is discoverable at all (rare on Vercel) do we fall back to
  // the client-supplied guestId — better than nothing, and no longer the
  // primary gate. Bucketed by day to match dailyLimit semantics.
  if (isValidGuestId(guestId)) {
    const key = 'guest_' + guestId + '_' + todayStr() + '_' + providerKey;
    const taken = await takeTally(key, dailyLimit); // v-atomic-quota
    if (!taken.ok) {
      return { allowed: false, reason: 'limit', username: null };
    }
    return { allowed: true, username: null, remaining: dailyLimit - taken.count };
  }

  return { allowed: false, reason: 'auth', username: null };
}

// v-refund-custom (المراجعة المعاكسة): الحصّة تُحجز قبل النداء، وما فشل قبل أن يخدم المستخدم (رفض المزوّد، مفتاح غائب،
// مضيف محجوب، تخزين فاشل، بلا صور) كان يحرقها. يُنقص العدّاد الذي زاده checkAndConsumeCustom بالمدخلات نفسها — المفتاح
// نفسه: حساب أو IP أو guest + اليوم + السلّة. المالك وVIP لا يُعدّون فلا يُردّ لهم شيء. أفضل جهد ولا يرمي.
async function refundCustom(token, guestId, ip, provider) {
  try {
    const providerKey = provider ? String(provider).toLowerCase() : 'general';
    const username = verifyToken(token);
    if (username) {
      if (isOwnerUsername(username) || await isVip(username)) return;
      await giveTally(username + '_' + todayStr() + '_' + providerKey);
      return;
    }
    const cleanIp = netOf(ip); // v-sec-ip-net
    if (cleanIp) { await giveTally('ip_' + cleanIp + '_' + todayStr() + '_' + providerKey); return; }
    if (isValidGuestId(guestId)) await giveTally('guest_' + guestId + '_' + todayStr() + '_' + providerKey);
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/_usage:343'); /* أفضل جهد — الردّ لا يُسقط ردّ المستخدم */ }
}

// Best-effort extraction of the caller's IP from Vercel's forwarded headers.
function clientIp(req) {
  try {
    const fwd = req.headers && (req.headers['x-forwarded-for'] || req.headers['X-Forwarded-For']);
    if (fwd) return String(fwd).split(',')[0].trim();
    if (req.socket && req.socket.remoteAddress) return req.socket.remoteAddress;
  } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/_usage:352'); /* ignore */ }
  return null;
}

// v-plus-haiku: عدد رسائل اليوم في سلّة واحدة بلا استهلاك (قبل التوجيه).
async function todayCount(username, bucket) {
  if (!username) return 0;
  return countTally(username + '_' + todayStr() + '_' + String(bucket || 'general').toLowerCase());
}

// v-plan-jobs: عدّاد يوميّ لحدّ موديل داخل الباقة (Haiku/Sonnet).
async function bumpCount(username, bucket) {
  if (!username) return;
  await addTally(username + '_' + todayStr() + '_' + String(bucket || 'general').toLowerCase());
}

// v-meter-atomic (المراجعة المعاكسة): حدّ الموديل داخل الباقة كان todayCount ثمّ bumpCount بعد قبول الحصّة — فالطلبات
// المتزامنة تقرأ العدّ نفسه وتعبر الحدّ كلّها. الآن حجز ذرّيّ على نمط takeTally (INCR ثمّ المقارنة ثمّ DECR إن تجاوز):
// true = حُجز مكان في المقياس، false = المقياس ممتلئ (فيُعاد التوجيه للمسار التالي). عطل KV = مفتوح كما كان.
async function takeMeter(username, bucket, cap) {
  if (!username) return false;
  return (await takeTally(username + '_' + todayStr() + '_' + String(bucket || 'general').toLowerCase(), Number(cap) || 0)).ok;
}
// يردّ حجز takeMeter حين يفشل النداء قبل أن يخدم — أفضل جهد ولا يرمي.
async function giveMeter(username, bucket) {
  if (!username) return;
  await giveTally(username + '_' + todayStr() + '_' + String(bucket || 'general').toLowerCase());
}

// v-rename-move: تغيير الاسم لا يصفّر حدّ اليوم — حصص اليوم تنتقل مع الحساب (طلبان مجمّعان، أفضل جهد).
// v-move-buckets (المراجعة المعاكسة): وكلّ سلال checkAndConsumeCustom المستعملة — كانت سقوف الأدوات (البحث، المشاركة،
// التنزيل، الاقتراحات، الفيديو…) تتصفّر بتغيير الاسم بلا حدّ. tests/rename-move.test.cjs يستخرج السلال من الكود ويقارن.
const MOVE_BUCKETS = ['plan', 'chat', 'plan-haiku', 'plan-sonnet', 'plan-gemini', 'plan-premium' /* v-plan-models: مقياسا Pro وMax — تغيير الاسم لا يصفّرهما */, 'maha-realtime', 'agent', 'claude', 'openai', 'deepseek', 'cohere', 'perplexity', 'gemini', 'groq', 'mistral', 'openrouter', 'stt', 'general', 'share-song', 'song-write', 'song-create', 'song-cover', 'song-intent' /* v-song */,
  'prayer-plan', 'text-layout', 'free-edit', /* v-free-edit: تعديلا اليوم المجّانيّان لا يتصفّران بتغيير الاسم */
  'search', 'search-classify', 'chat-search', 'translate', 'tts', 'media-intent', 'adchat', 'adimage', 'stamps', 'cx-brief', 'video-write', 'stocks-ai', 'stocks-pf',
  'design-ideas', 'design-suggest', 'fashion-suggest', 'studio-suggest',
  'video-prompt', 'video-upscale', 'video-download', 'video-enhance', 'analyze-zip', /* v-sec-zip-gate: حصّة تحليل الأرشيف تنتقل مع تغيير الاسم */
  'video-watch', /* v-audit-video (srv-video-4): حدّ فتح رفع «شاهد الفيديو» اليوميّ لا يتصفّر بتغيير الاسم */
  'share', 'share-img', 'share-pdf', 'share-file', 'media-save-img', 'media-save-pdf', 'media-save-file'];
async function moveTodayTallies(oldUser, newUser) {
  if (!oldUser || !newUser) return;
  try {
    const { kvPipeline } = require('./kv.js');
    const d = todayStr();
    const pairs = MOVE_BUCKETS.map((b) => [tallyKey(oldUser + '_' + d + '_' + b), tallyKey(newUser + '_' + d + '_' + b)]);
    const vals = await kvPipeline(pairs.map((p) => ['GET', p[0]]));
    const cmds = [];
    vals.forEach((v, i) => { const n = parseInt(v, 10); if (n > 0) cmds.push(['INCRBY', pairs[i][1], String(n)], ['EXPIRE', pairs[i][1], '172800']); });
    if (cmds.length) await kvPipeline(cmds);
  } catch (e) { console.warn('[usage] rename tallies not moved:', e && e.message); }
}

module.exports = { todayCount, bumpCount, takeMeter, giveMeter, checkAndConsume, DAILY_LIMIT, GUEST_LIMIT, getAllRemaining, checkAndConsumeCustom, refundCustom, clientIp, moveTodayTallies, MOVE_BUCKETS };
