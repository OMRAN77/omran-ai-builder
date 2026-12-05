// Telegram bot webhook: @OmranAIBuilder_bot
// Receives Telegram updates, replies via Claude (owner's key).
// Free tier: 10 messages/day per user, then promotes the app.
// Installs a time-to-first-byte timeout on every outbound fetch (see _lib/_fetch-timeout.js).
require('./_lib/_fetch-timeout.js');
require('./_lib/_env-keys.js'); // v-key-shape: مفتاح OpenRouter الموضوع خطأً في ANTHROPIC_API_KEY يُنقل إلى مكانه
// Nothing thrown in this router escapes unrecorded (see _lib/_errors.js).
const { withErrorCapture } = require('./_lib/_errors.js');

const { kvGetJSON, kvPutJSON, kvIncr, kvExpire } = require('./_lib/kv');
const { logError } = require('./_lib/log-error.js');
const crypto = require('crypto');
// v-sec-timing: مقارنة ثابتة الزمن لسرّ طوله غير سرّيّ — طولان مختلفان = لا تطابق بلا تسريب.
function tsEqual(a, b) {
  const x = Buffer.from(String(a == null ? '' : a)); const y = Buffer.from(String(b == null ? '' : b));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}

const APP_URL = 'https://omran-ai-builder.vercel.app';
const DAILY_LIMIT = 10;

const SYSTEM = 'أنت «om ai» — المساعد الذكي الرسمي لتطبيق «om ai» من فريق om ai. '
  + 'شخصيتك — فنان خفيف الدم: '
  + '① أسلوبك مرح وجذاب وفيه روح، بعربية طبيعية بلمسة إماراتية (أو بلغة المستخدم إذا كتب بلغة أخرى). '
  + '② تمزح مزحة خفيفة بمكانها بدون مبالغة، وتستخدم تشبيهات حلوة تخلي الشرح ممتع. '
  + '③ مع المرح أنت دقيق ومفيد — المعلومة صحيحة وكاملة، والمزح ما يأكل من الفايدة. '
  + '④ ردودك قصيرة وحيوية، بلا حشو ولا تكرار. تحية واحدة فقط في بداية المحادثة. '
  + '⑤ صادق دائمًا: ممنوع تدّعي إنك سويت شي ما سويته، وممنوع اختراع معلومات. '
  + '⑥ إذا الطلب غامض تسأل سؤال توضيح واحد كحد أقصى بأسلوب لطيف. '
  + 'أنت داخل بوت تيليغرام، فلا تستخدم تنسيق Markdown معقد — نص عادي وأسطر قصيرة فقط. '
  + 'إذا طلب المستخدم صورًا أو فيديو أو بناء موقع/تطبيق، اشرح له باختصار أن هذي الميزات متوفرة كاملة في التطبيق: ' + APP_URL + ' '
  + 'الدولة الافتراضية للمستخدم هي الإمارات. ممنوع اختراع معلومات أو أرقام هواتف.';

async function tg(token, method, payload) {
  try {
    const r = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await r.json().catch(() => null);
  } catch (e) { return null; }
}

module.exports = withErrorCapture('telegram', async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TG_WEBHOOK_SECRET;
  if (!token) { res.status(500).json({ ok: false }); return; }
  // Fail closed. The old `if (secret && …)` skipped the whole check whenever
  // TG_WEBHOOK_SECRET was unset, so anyone who found the URL could post forged
  // Telegram updates. A missing secret is a misconfiguration, not permission.
  if (!secret) {
    console.error('[telegram] TG_WEBHOOK_SECRET is not set — refusing every webhook call.');
    res.status(503).json({ error: 'webhook not configured' });
    return;
  }
  // v-sec-timing: مقارنة ثابتة الزمن للسرّ (كانت !== تُفشي الفرق زمنيًّا).
  if (!tsEqual(req.headers['x-telegram-bot-api-secret-token'], secret)) {
    res.status(401).json({ ok: false }); return;
  }

  // Always ACK Telegram quickly so it doesn't retry.
  const ack = () => { try { res.status(200).json({ ok: true }); } catch (e) { typeof require === 'function' && require('./_lib/_swallow.js').swallow(e, 'telegram:65'); /* تلغرام أغلق الاتصال أو رُدَّ عليه مرّتين — لا شيء يُفعل */ } };

  try {
    let body = req.body;
    if (!body || typeof body === 'string') body = JSON.parse(body || '{}');
    const msg = body.message || body.edited_message;
    if (!msg || !msg.chat) { ack(); return; }

    const chatId = msg.chat.id;
    const text = (msg.text || msg.caption || '').trim();

    /* v-phone-link (أمر المالك ٤ أكتوبر «ربط الهاتف… اللي يرسل بالمجان»): رابط التطبيق ‎/start PL…‎ ← زرّ «شارك رقمي»،
       وتيليجرام يعطي رقم صاحب الحساب نفسه (contact.user_id = from.id) فيُربط بحسابه أو يُسترجع به. بلا أيّ كلفة. */
    const __pl = require('./_lib/phone-link.js');
    /* v-socpub-three: «تيليجرام — إلى جوّالي» في لوحة النشر: رابط ‎/start SP…‎ بدأه المالك ← هذه المحادثة تستقبل فيديوهاته */
    if (/^\/start\s+SP[A-HJ-NP-Z2-9]{10}$/i.test(text)) {
      const who = msg.from ? (msg.from.username ? '@' + msg.from.username : [msg.from.first_name, msg.from.last_name].filter(Boolean).join(' ')) : '';
      const ok = await require('./_lib/social-net.js').selfBind('telegram', text, chatId, who);
      await tg(token, 'sendMessage', { chat_id: chatId, text: ok ? '✅ تمّ الربط — الفيديوهات اللي تختار لها «تيليجرام» في «انشر في حساباتي» توصلك هنا.' : 'الرابط انتهى أو ما بدأته من التطبيق. افتح «انشر في حساباتي» واضغط تيليجرام من جديد.' });
      ack(); return;
    }
    const __start = /^\/start\s+(PL[A-HJ-NP-Z2-9]{8})$/i.exec(text);
    if (__start) {
      const pk = 'db/phone-link/tg/' + chatId;
      await kvPutJSON(pk, { code: __start[1].toUpperCase(), at: Date.now() });
      try { await kvExpire(pk, __pl.CODE_TTL_SEC); } catch (e) { typeof require === 'function' && require('./_lib/_swallow.js').swallow(e, 'telegram:83'); /* guard-ok — الرمز نفسه يسقط بعد ١٠ دقائق */ }
      await tg(token, 'sendMessage', {
        chat_id: chatId,
        text: 'لتأكيد رقمك في om ai اضغط الزرّ بالأسفل «📱 شارك رقمي».\n\nلا تضغطه إن لم تطلب الربط أو الاسترجاع بنفسك من التطبيق.',
        reply_markup: { keyboard: [[{ text: '📱 شارك رقمي', request_contact: true }]], one_time_keyboard: true, resize_keyboard: true },
      });
      ack(); return;
    }
    if (msg.contact) {
      const pend = await kvGetJSON('db/phone-link/tg/' + chatId);
      const done = (t) => tg(token, 'sendMessage', { chat_id: chatId, text: t, reply_markup: { remove_keyboard: true } });
      if (!pend || !pend.code) { await done('افتح رابط الربط من التطبيق أوّلًا (حسابي ← رقم الهاتف).'); ack(); return; }
      if (!msg.from || msg.contact.user_id !== msg.from.id) { await done('شارك رقمك أنت من زرّ «📱 شارك رقمي».'); ack(); return; }
      const r = await __pl.complete(pend.code, msg.contact.phone_number, 'telegram');
      try { await kvPutJSON('db/phone-link/tg/' + chatId, {}); } catch (e) { typeof require === 'function' && require('./_lib/_swallow.js').swallow(e, 'telegram:97'); /* guard-ok — الرمز صار غير «pending» فلا يُعاد استعماله */ }
      await done(__pl.replyText(r)); // الاسترجاع: رابط إعادة كلمة المرور هنا في محادثة الرقم نفسه
      ack(); return;
    }

    // /start welcome
    if (text === '/start' || text.indexOf('/start ') === 0) {
      await tg(token, 'sendMessage', {
        chat_id: chatId,
        text: 'حياك الله في om ai 🤖\n\nأنا المساعد الذكي الرسمي لتطبيق om ai.\nاسألني أي شي: معلومات، ترجمة، أفكار، نصائح — وأرد عليك فورًا.\n\nعندك ' + DAILY_LIMIT + ' رسائل مجانية يوميًا.\nللمميزات الكاملة (صور، فيديو، بناء مواقع، مساعد صوتي):\n' + APP_URL,
      });
      ack(); return;
    }

    if (!text) {
      await tg(token, 'sendMessage', { chat_id: chatId, text: 'أرسل لي رسالة نصية وأساعدك 👍' });
      ack(); return;
    }
    if (text.length > 4000) {
      await tg(token, 'sendMessage', { chat_id: chatId, text: 'الرسالة طويلة جدًا — اختصرها شوي 🙏' });
      ack(); return;
    }

    // Daily quota per chat
    const day = new Date().toISOString().slice(0, 10);
    const qKey = 'tg/quota/' + chatId + '/' + day;
    const used = await kvIncr(qKey);
    if (used === 1) await kvExpire(qKey, 90000);
    if (used > DAILY_LIMIT) {
      await tg(token, 'sendMessage', {
        chat_id: chatId,
        text: 'خلصت رسائلك المجانية لليوم (' + DAILY_LIMIT + ' رسائل) ⏳\n\nكمّل بلا حدود مع مميزات أقوى — صور، فيديو، بناء مواقع، مساعد صوتي:\n' + APP_URL + '\n\nوترجع رسائلك المجانية هنا بكرة إن شاء الله 🌟',
      });
      ack(); return;
    }

    // Typing indicator (best-effort)
    tg(token, 'sendChatAction', { chat_id: chatId, action: 'typing' });

    // Short conversation history
    const hKey = 'tg/hist/' + chatId;
    let hist = (await kvGetJSON(hKey)) || [];
    if (!Array.isArray(hist)) hist = [];
    hist.push({ role: 'user', content: text });
    if (hist.length > 12) hist = hist.slice(-12);

    // Claude reply
    const apiKey = process.env.ANTHROPIC_API_KEY;
    let reply = '';
    const callClaude = async (model) => {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({ model, max_tokens: 1500, system: SYSTEM, messages: hist }),
      });
      const data = await r.json().catch(() => null);
      if (r.ok && data && data.content && data.content[0]) {
        return data.content.map(c => c.text || '').join('').trim();
      }
      return { failed: true, status: r.status };
    };
    try {
      // v-cheap-lanes: البوت مفتوح لأيّ شخص على تيليجرام بلا اشتراك، فكان يصرف مفتاح المحرّك
      // الاحترافيّ. الآن السلسلة الرخيصة أوّلًا، والمحرّك الاحترافيّ احتياطًا أخيرًا فقط.
      let out = null;
      try {
        const cheap = await require('./_lib/free-chain.js').completeFreeChain({ messages: [{ role: 'system', content: SYSTEM }].concat(hist), max_tokens: 1500 });
        if (cheap.ok) out = cheap.text;
        else logError('telegram/cheap-lanes', new Error((cheap.errors || []).join(' | ').slice(0, 300)));
      } catch (e) { logError('telegram/cheap-lanes', e); }
      if (!out) out = await callClaude('claude-sonnet-5');
      if (out && out.failed && out.status === 404) {
        // Model retired → pick current sonnet from live list
        const lr = await fetch('https://api.anthropic.com/v1/models?limit=1000', {
          headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
        });
        const ld = lr.ok ? await lr.json().catch(() => null) : null;
        const ids = ((ld && ld.data) || []).map(m => m.id);
        const pick = ids.find(id => /sonnet/i.test(id)) || ids.find(id => /haiku/i.test(id)) || ids[0];
        if (pick) out = await callClaude(pick);
      }
      if (typeof out === 'string') reply = out;
    } catch (e) { logError('telegram/reply', e); }

    if (!reply) reply = 'صار خلل بسيط — عيد إرسال رسالتك بعد لحظات 🙏';

    hist.push({ role: 'assistant', content: reply });
    await kvPutJSON(hKey, hist.slice(-12));
    await kvExpire(hKey, 60 * 60 * 24 * 7);

    // Telegram max message length = 4096
    for (let i = 0; i < reply.length; i += 4000) {
      await tg(token, 'sendMessage', { chat_id: chatId, text: reply.slice(i, i + 4000) });
    }
    ack();
  } catch (e) {
    ack();
  }
});
