'use strict';
/* api/_lib/mail-check.js — v-mail-why (المالك ١٠ ديسمبر: «شوفلي المحادثات ماوصلت على الايميل ولا اي شي»).
   الكود كلّه شغّال محلّيًّا (المحادثة ← الحفظ ← الجرد اليوميّ ← الإرسال)، والعطل في ما لا يُرى من المستودع: مفتاح Resend، أو مرسل
   الاختبار resend.dev الذي لا يرسل إلّا لإيميل صاحب حساب Resend، أو حصّة اليوم، أو متغيّر ناقص في Vercel، أو اشتراك إشعار منتهٍ.
   زرّ «جرّب البريد والإشعار» في لوحة المالك ينادي هذا (health.js ?mailtest=1، جلسة المالك وحدها): إيميل تجربة واحد إلى
   OWNER_NOTIFY_EMAIL وإشعار تجربة واحد، ويعيد ردّ Resend نفسه (الرمز والاسم والنصّ) وحضور المتغيّرات (لا قيمها) ونتيجة آخر جرد يوميّ.
   سقف ٦ تجارب في الساعة (حصّة البريد نفسها ترسل رموز الدخول). لا سرّ يُقرأ في نطاق الوحدة. */

const HOUR_CAP = 6;

function onOff(v) { return String(v || '').trim().toLowerCase() !== 'off'; }

/** نطاق المرسل وحده (لا العنوان): الافتراضيّ resend.dev يصل صاحب حساب Resend وحده */
function senderDomain(env) {
  const from = String(env.MAIL_FROM || '').trim() || 'onboarding@resend.dev';
  const m = from.match(/@([A-Za-z0-9.-]+)/);
  return m ? m[1].toLowerCase() : '';
}

async function run(opts) {
  const o = opts || {};
  const env = o.env || process.env;
  const kv = o.kv || require('./kv.js');
  const auth = o.auth || require('./auth.js');
  const now = typeof o.now === 'number' ? o.now : Date.now();
  const to = String(env.OWNER_NOTIFY_EMAIL || '').trim();
  const keys = {
    resend: !!String(env.RESEND_API_KEY || '').trim(),
    ownerEmail: !!to,
    mailFrom: !!String(env.MAIL_FROM || '').trim(),
    chatMail: onOff(env.CHAT_MAIL),
    ownerLive: onOff(env.OWNER_LIVE),
    vapid: !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY),
    cronSecret: !!String(env.CRON_SECRET || '').trim(),
  };
  const sender = senderDomain(env);

  /* السقف قبل أيّ إرسال. عطب KV = يُسمح (لا نُسكت الفحص بعطل) */
  try {
    const key = 'db/rl/mail-check/' + new Date(now).toISOString().slice(0, 13);
    const n = Number(await kv.kvIncr(key));
    if (n === 1) { try { await kv.kvExpire(key, 2 * 3600); } catch (e) { require('./_swallow.js').swallow(e, 'mail-check:expire'); /* العدّ يكفي */ } }
    if (n > HOUR_CAP) return { ok: false, error: 'too_many', cap: HOUR_CAP, keys, sender };
  } catch (e) { require('./_swallow.js').swallow(e, 'mail-check:cap'); /* عطب KV: الفحص يجري */ }

  let mail;
  if (!keys.resend) mail = { ok: false, reason: 'no-key' };
  else if (!keys.ownerEmail) mail = { ok: false, reason: 'no-owner-email' };
  else {
    const result = {};
    const when = new Date(now).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
    const html = '<div dir="rtl" style="font-family:sans-serif;max-width:560px;margin:0 auto">'
      + '<h2 style="margin:0 0 12px">✅ تجربة بريد om ai</h2>'
      + '<p>هذا الإيميل من زرّ «جرّب البريد والإشعار» في لوحة المالك (' + auth.escapeHtml(when) + '). وصولك إيّاه يعني أنّ إيميل المحادثات اليوميّ'
      + ' وإيميل كلّ رسالة يصلان هذا العنوان نفسه.</p></div>';
    const ok = await auth.sendMail(to, '✅ تجربة بريد om ai — ' + when, html, { result });
    mail = { ok: !!ok, status: Number(result.status) || 0, why: result.why ? String(result.why).slice(0, 160) : '', error: result.error ? String(result.error).slice(0, 40) : '', to: auth.maskEmails(to) };
  }

  let push;
  try {
    push = await (o.push || require('./_owner-alert.js').pushToOwners)({ title: '🔔 تجربة إشعار om ai', body: 'وصلك هذا؟ إذن إشعار كلّ محادثة يصل جوالك.', url: '/', tag: 'om-mail-check' });
  } catch (e) { push = { sent: 0, reason: 'error' }; require('./_swallow.js').swallow(e, 'mail-check:push'); }
  push = { sent: Number(push && push.sent) || 0, reason: String((push && push.reason) || 'none').slice(0, 30), status: Number(push && push.status) || 0 };

  let last = null;
  try { last = await kv.kvGetJSON(require('./email-sweep.js').LAST_KEY); } catch (e) { last = null; require('./_swallow.js').swallow(e, 'mail-check:last'); }

  return { ok: true, keys, sender, mail, push, last: last && typeof last === 'object' ? last : null };
}

module.exports = { run, senderDomain, HOUR_CAP };
