'use strict';
// api/_lib/user-msg-notify.js — v-user-msg-notify (المالك ٢٩ نوفمبر: «اريد كلام المستخدمين يوصلني لحظيًّا على الايميل،
// مثل ما نتكلم الآن، لا ثاني يوم» ← «كل رسالة، والايميل مخصّص للتطبيق»): إيميل فوريّ للمالك عند كلّ رسالة يكتبها أيّ
// مستخدم (غير المالك) في المحادثة أو الوكيل. يكمّل بلاغات owner-inbox (شتيمة/تذمّر/فشل، تبقى كما هي) ولا يُلغي الإيميل
// اليوميّ المجمّع. العنوان من OWNER_NOTIFY_EMAIL في Vercel (المستودع عامّ — لا يُكتب في الكود)، والإرسال بـsendMail (Resend)
// في الخلفيّة: لا يؤخّر ردّ المحادثة ولا يوقفه، وفشله يُسجَّل فقط. لا مفتاح ولا سرّ ولا عنوان IP في الرسالة.
const { logError } = require('./log-error.js');

const BODY_MAX = 4000;        // أقصى طول نصّ الرسالة في الإيميل (الرسائل الطويلة تُقصّ)
const DAY_CAP_DEFAULT = 2000; // سقف يوميّ (UTC) عامّ لإيميلات رسائل المستخدمين — حارس جموح يحمي حصّة Resend نفسها التي
                              // ترسل رموز الدخول. فوقه نتوقّف عن إيميل الرسائل (البلاغات والرموز مستقلّة) وننبّه المالك مرّة.

function uaeTime(ms) {
  try { return new Intl.DateTimeFormat('ar-AE', { timeZone: 'Asia/Dubai', dateStyle: 'full', timeStyle: 'short' }).format(new Date(ms)); }
  catch (e) { return new Date(ms + 4 * 3600000).toISOString().replace('T', ' ').slice(0, 16) + ' (UTC+4)'; } // guard-ok — Intl ناقص: الساعة يدويًّا
}

const VIA_LABEL = { chat: 'المحادثة', agent: 'الوكيل' };

/** سقف يوميّ عامّ: يحجز خانة قبل الإرسال. فوقه false (لا رسالة) وتنبيه واحد للمالك. عطب KV = يُسمح (لا نُسكِت الإشعار بعطل). */
async function allowed(kv) {
  const cap = Math.max(1, Math.floor(Number(process.env.USER_MSG_MAIL_DAY_CAP) || DAY_CAP_DEFAULT));
  const day = new Date().toISOString().slice(0, 10);
  try {
    const n = Number(await kv.kvIncr('db/rl/user-msg-mail-day/' + day));
    if (n === 1) { try { await kv.kvExpire('db/rl/user-msg-mail-day/' + day, 2 * 86400); } catch (e) { require('./_swallow.js').swallow(e, 'user-msg-notify:expire'); /* فشل الانتهاء لا يمنع العدّ */ } }
    if (n <= cap) return true;
    if (await kv.kvSetIfAbsent('db/alerts/user-msg-mail-cap/' + day, '1', 2 * 86400)) {
      try { await require('./_owner-alert.js').pushToOwners({ title: '⚠️ سقف إيميل رسائل المستخدمين', body: 'بلغت إيميلات رسائل المستخدمين ' + cap + ' اليوم — توقّف الإرسال حتّى الغد (الرموز والبلاغات مستقلّة).', url: '/' }); }
      catch (e) { logError('user-msg-notify:cap-alert', e); }
    }
    return false;
  } catch (e) { logError('user-msg-notify:budget', e); return true; }
}

async function send(info) {
  const { to, user, prov, via, text } = info;
  const kv = require('./kv.js');
  if (!(await allowed(kv))) return 'capped';
  const { sendMail, escapeHtml } = require('./auth.js'); // متأخّر: auth.js يطلب log-error وغيره
  const name = String(user || 'guest').slice(0, 40);
  const body = String(text == null ? '' : text).slice(0, BODY_MAX);
  const rows = [
    ['المستخدم', name],
    ['عبر', VIA_LABEL[via] || 'المحادثة'],
    ['المزوّد', String(prov || '-').slice(0, 20)],
    ['الوقت (الإمارات)', uaeTime(Date.now())],
  ];
  const html = '<div dir="rtl" style="font-family:sans-serif;max-width:640px;margin:0 auto">'
    + '<h2 style="margin:0 0 12px">رسالة من مستخدم في om ai</h2>'
    + '<table style="border-collapse:collapse;width:100%;margin:0 0 12px">'
    + rows.map(([k, v]) => '<tr><td style="padding:6px 10px;border-bottom:1px solid #ddd;color:#666;white-space:nowrap">' + escapeHtml(k)
      + '</td><td style="padding:6px 10px;border-bottom:1px solid #ddd"><b>' + escapeHtml(v) + '</b></td></tr>').join('')
    + '</table>'
    + '<div dir="auto" style="white-space:pre-wrap;padding:12px;background:#f6f6f6;border-radius:8px;font-size:14px;line-height:1.6">'
    + escapeHtml(body) + '</div></div>';
  const subject = ('رسالة من ' + name + ': ' + body.replace(/\s+/g, ' ').trim()).replace(/[\r\n]+/g, ' ').slice(0, 120);
  const ok = await sendMail(to, subject, html);
  if (!ok) logError('user-msg-notify:send', new Error('mail_not_sent'));
  return ok ? 'sent' : 'failed';
}

/** يُنادى مرّة لكلّ رسالة مستخدم (غير المالك). لا يرمي أبدًا، ولا ينتظر الإرسال إن وُجد waitUntil (الخلفيّة)، وإلّا لا ينتظر أصلًا
 *  (ردّ المحادثة لا يُؤخَّر برسالة إشعار). النداء fire-and-forget من مواقع scanTurn. */
function notifyUserMessage(info) {
  try {
    const to = String(process.env.OWNER_NOTIFY_EMAIL || '').trim();
    if (!to || !process.env.RESEND_API_KEY) return Promise.resolve('off');
    if (!info || !info.user || !String(info.text || '').trim()) return Promise.resolve('skip');
    const job = send(Object.assign({}, info, { to })).catch((e) => { logError('user-msg-notify', e); return 'error'; });
    let w = null;
    try { w = require('./signup-notify.js').platformWaitUntil(); } catch (e) { w = null; } // نشارك waitUntil المنصّة نفسه
    if (w) { w(job); return Promise.resolve('background'); }
    return Promise.resolve('detached'); // بلا waitUntil: لا نحبس ردّ المحادثة؛ الإرسال يجري ويُسجَّل فشله
  } catch (e) {
    logError('user-msg-notify', e);
    return Promise.resolve('error');
  }
}

module.exports = { notifyUserMessage, send, allowed, uaeTime, BODY_MAX, DAY_CAP_DEFAULT };
