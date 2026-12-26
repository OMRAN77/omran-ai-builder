// v-unverified-email (أمر المالك ١٨ أكتوبر: «بعد ٣٠ يوم، الإيميل اللي ما تأكّد ينشال من الحساب تلقائيًا، والحساب نفسه يبقى»):
// الجرد اليوميّ. Vercel Cron ينادي /api/email-sweep (vercel.json) فيمرّ كلّ حساب ببريد على settleUnverifiedEmail في auth.js.
// بلا CRON_SECRET يُقبل النداء من أيّ أحد، لكنّه مرّة كلّ ٢٠ ساعة (قفل NX) ولا يفعل إلّا ما يفعله الجدول — ولا يعيد أعدادًا.
// بـCRON_SECRET (يرسله Vercel في Authorization) لا يمرّ غيره. الأسرار تُقرأ داخل المعالج لا في نطاق الوحدة (coldstart).
const { logError } = require('./log-error.js');

const LOCK_KEY = 'db/email-sweep/lock';
const LOCK_SEC = 20 * 60 * 60;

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
    // v-chat-mail: إيميل يوميّ بمحادثات المستخدمين أمس كاملة (المالك ٤ نوفمبر «الدردشه… تتحول كله على الايميل»)
    try { console.log('[email-sweep] chats ' + JSON.stringify(await require('./chat-mail.js').dailyDigest({ deadline: t0 + 150000 }))); } catch (e) { logError('email-sweep:chats', e); }
    // v-owner-inbox: الإيميل اليوميّ المجمّع لبلاغات المستخدمين — ما جدّ منذ آخر إرسال، وإلّا لا شيء
    try { console.log('[email-sweep] inbox ' + JSON.stringify(await require('./owner-inbox.js').dailyDigest())); } catch (e) { logError('email-sweep:inbox', e); }
    try { console.log('[email-sweep] song-cloud ' + (await require('./song-cloud.js').drain())); } catch (e) { logError('email-sweep:song-cloud', e); } // v-song-cloud: أغانٍ حُذفت والمخزن متوقّف
    const tally = await require('./auth.js').sweepUnverifiedEmails(Date.now(), Math.max(30000, Math.min(240000, t0 + 280000 - Date.now())));
    console.log('[email-sweep] ' + JSON.stringify(tally));
  } catch (e) {
    logError('email-sweep', e);
    res.status(500).json({ ok: false });
    return;
  }
  res.status(200).json({ ok: true, ran: true });
};
