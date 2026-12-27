// v-unverified-email (أمر المالك ١٨ أكتوبر: «بعد ٣٠ يوم، الإيميل اللي ما تأكّد ينشال من الحساب تلقائيًا، والحساب نفسه يبقى»):
// الجرد اليوميّ. Vercel Cron ينادي /api/email-sweep (vercel.json) فيمرّ كلّ حساب ببريد على settleUnverifiedEmail في auth.js.
// بلا CRON_SECRET يُقبل النداء من أيّ أحد، لكنّه مرّة كلّ ٢٠ ساعة (قفل NX) ولا يفعل إلّا ما يفعله الجدول — ولا يعيد أعدادًا.
// بـCRON_SECRET (يرسله Vercel في Authorization) لا يمرّ غيره. الأسرار تُقرأ داخل المعالج لا في نطاق الوحدة (coldstart).
const { logError } = require('./log-error.js');

const LOCK_KEY = 'db/email-sweep/lock';
const LOCK_SEC = 20 * 60 * 60;
const LAST_KEY = 'db/email-sweep/last';

/* v-mail-why: ملخّص صغير لنتيجة الجرد — الأعداد والأسباب وحدها، بلا نصّ محادثة ولا اسم مستخدم */
function compactRun(last) {
  const day = (d) => ({ day: String((d && d.day) || '').slice(0, 10), count: Number(d && d.count) || 0, ok: !!(d && d.ok), reason: d && d.reason ? String(d.reason).slice(0, 40) : undefined, status: Number(d && d.status) || undefined, why: d && d.why ? String(d.why).slice(0, 160) : undefined });
  const part = (r) => {
    if (!r || typeof r !== 'object') return null;
    if (r.error) return { error: String(r.error).slice(0, 160) };
    return { sent: Number(r.sent) || 0, reason: r.reason ? String(r.reason).slice(0, 40) : undefined, days: Array.isArray(r.days) ? r.days.slice(0, 5).map(day) : undefined };
  };
  return { at: last.at, chats: part(last.chats), inbox: part(last.inbox) };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  // الجدول ينادي GET وحده؛ غيره ٤٠٥ بلا جرد — فيُثبت وجود المسار على الإنتاج دون تشغيله.
  if (req.method !== 'GET') { res.status(405).json({ ok: false }); return; }
  const secret = String(process.env.CRON_SECRET || '').trim();
  if (secret && String((req.headers && req.headers.authorization) || '') !== 'Bearer ' + secret) {
    res.status(401).json({ ok: false });
    return;
  }
  const { kvSetIfAbsent } = require('./kv.js');
  if (!(await kvSetIfAbsent(LOCK_KEY, String(Date.now()), LOCK_SEC))) {
    res.status(200).json({ ok: true, ran: false });
    return;
  }
  try {
    /* v-chat-mail-img: الإيميلان اليوميّان أوّلًا ثمّ جرد البريد بما بقي من ٣٠٠ ث (maxDuration). كان الجرد أوّلًا بـ٢٤٠ ث، فلا يتّسع رفع
       إيميل الصور (٣٠ ث لليوم) ويُقتل المثيل بين الإرسال والحذف فيتكرّر الإيميل أو يخرج أقدم يوم من النافذة (المراجعة الثانية). */
    const t0 = Date.now();
    const last = { at: new Date(t0).toISOString(), chats: null, inbox: null };
    // v-chat-mail: إيميل يوميّ بمحادثات المستخدمين أمس كاملة (المالك ٤ نوفمبر «الدردشه… تتحول كله على الايميل»)
    try { last.chats = await require('./chat-mail.js').dailyDigest({ deadline: t0 + 150000 }); console.log('[email-sweep] chats ' + JSON.stringify(last.chats)); } catch (e) { last.chats = { error: String((e && e.message) || e).slice(0, 160) }; logError('email-sweep:chats', e); }
    // v-owner-inbox: الإيميل اليوميّ المجمّع لبلاغات المستخدمين — ما جدّ منذ آخر إرسال، وإلّا لا شيء
    try { last.inbox = await require('./owner-inbox.js').dailyDigest(); console.log('[email-sweep] inbox ' + JSON.stringify(last.inbox)); } catch (e) { last.inbox = { error: String((e && e.message) || e).slice(0, 160) }; logError('email-sweep:inbox', e); }
    try { console.log('[email-sweep] song-cloud ' + (await require('./song-cloud.js').drain())); } catch (e) { logError('email-sweep:song-cloud', e); } // v-song-cloud: أغانٍ حُذفت والمخزن متوقّف
    /* v-mail-why: نتيجة آخر جرد فعليّ محفوظة (أرسل كم يومًا، أو فارغ، أو مطفأ، أو فشل ولماذا) — زرّ «جرّب البريد» في لوحة المالك يقرؤها.
       كانت في سجلّ Vercel وحده، فلا يُعرف أجرى الجرد أصلًا أم لم يجد محادثات أم رُفض الإرسال. */
    try { await require('./kv.js').kvPutJSON(LAST_KEY, compactRun(last)); } catch (e) { logError('email-sweep:last', e); }
    const tally = await require('./auth.js').sweepUnverifiedEmails(Date.now(), Math.max(30000, Math.min(240000, t0 + 280000 - Date.now())));
    console.log('[email-sweep] ' + JSON.stringify(tally));
  } catch (e) {
    logError('email-sweep', e);
    res.status(500).json({ ok: false });
    return;
  }
  res.status(200).json({ ok: true, ran: true });
};
module.exports.LAST_KEY = LAST_KEY;
module.exports.compactRun = compactRun;
