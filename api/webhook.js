// api/webhook.js — ويب هوك سترايب: يستقبل أحداث الدفع موقَّعة من سترايب
// ويضيف النقاط من الخادم مباشرة — لا يعتمد على رجوع المتصفح إطلاقًا
// (يغطي آيفون المثبَّت، وإغلاق الصفحة قبل العودة، وتجديد الاشتراك الشهري).
//
// الإعداد (مرة واحدة): في Stripe → Developers → Webhooks → endpoint
//   https://omran-ai-builder.vercel.app/api/webhook
// بأحداث checkout.session.completed وinvoice.paid، وينسخ «Signing secret»
// (يبدأ بـ whsec_) إلى متغير بيئة STRIPE_WEBHOOK_SECRET في Vercel.
// v-pay-refund: وأحداث charge.refunded وcharge.dispute.created (سحب ما منحته الدفعة — pay-refund.js) وcustomer.subscription.deleted
// (لا سحب: الفترة المدفوعة تكمل). v-lock-gpay: وpayment_intent.succeeded (شحن Apple Pay / Google Pay إن تعثّر تحقّق المتصفّح). وPayPal على ‎/api/webhook?src=paypal‎ بأحداث PAYMENT.CAPTURE.REFUNDED وPAYMENT.CAPTURE.REVERSED
// وCUSTOMER.DISPUTE.CREATED، ومعرّف ذلك الويب هوك في PAYPAL_WEBHOOK_ID (بلا المعرّف = رفض).
// v-lock-credit: وPAYMENT.CAPTURE.COMPLETED (شحن التقاطٍ كان PENDING حين يكتمل — بلا متصفّح الدافع).
//
// التحقق من التوقيع يدويًا بـ HMAC (بلا مكتبة stripe — المشروع كله fetch خام)،
// والمنح عبر grantPlanToUser نفسه: أمان التكرار مضمون (نفس الجلسة/الفاتورة
// لا تضيف النقاط مرتين حتى لو وصل الحدث والتحقق اليدوي معًا).
const crypto = require('crypto');
const { grantPlanToUser, PLANS, supersedeSubs, cancelSub, subIdOf } = require('./_lib/create-checkout-session.js');

/* v-lock-subs (srv-money-5، موافقة المالك ٢٧ أكتوبر): منحٌ يرجع خطأً (الحساب محذوف) كان سطرًا في السجلّ و200 — المال مأخوذ بلا خدمة
   ولا يعرف أحد. الآن: تنبيه للمالك مرّة واحدة لكلّ دفعة (ليردّ المبلغ يدويًّا)، واشتراكها يُلغى فورًا فلا يتكرّر الخصم. تعذّر
   الإلغاء يرمي ⇒ 500 فيعيد Stripe الحدث (والتنبيه لا يتكرّر بحجزه).
   v-lock-r2 (r2-1 · r2-2): «محذوف» هنا شاهدٌ مؤكَّد وحده — عطل قراءة الحساب يرمي من المنح (non-2xx فيُعاد) فلا يصل هنا؛ ودفعة المحفظة
   (payment_intent.succeeded) تمرّ به أيضًا بمبلغها (amount_received) وبلا اشتراك يُلغى. */
async function orphanPaid(obj, md, kind) {
  // v-r3 (r3-7): الحجز نفسه في PayPal — كان غير صارم فردٌّ لا يُقرأ يعني «سبق التنبيه» و200 بلا تنبيه. alertOnce صارم بمرحلتين (pay-refund.js)، وعطبه يرمي ⇒ 500 فيُعاد.
  const amount = Number(obj.amount_total || obj.amount_paid || obj.amount_received || obj.amount) || 0;
  /* v-audit-main (port-2): v-paid-ungranted في main ينبّه «دفعة وصلت ولم تُمنح» لكلّ g.error — هنا تنبيه واحد بالعنوان نفسه (ومعه «محذوف»)، مرّة
     لكلّ دفعة بالحجز الصارم، مع إلغاء الاشتراك؛ لا تنبيهان للدفعة نفسها. الجلسة بلا اسم والباقة المجهولة والتجديد بلا اسم بـalertUngranted (main). */
  await require('./_lib/pay-refund.js').alertOnce('payorphan:' + String(obj.id).slice(0, 200), '⚠️ دفعة وصلت ولم تُمنح — حساب محذوف، ردّ المبلغ',
    String(md.username || '?') + ' · ' + String(md.plan || '?') + ' · ' + (amount > 0 ? (amount / 100).toFixed(2) + ' ' + String(obj.currency || '').toUpperCase() : '?')
    + ' · ' + kind + ' ' + String(obj.id).slice(0, 60) + (obj.payment_intent ? ' · ' + String(obj.payment_intent).slice(0, 40) : ''));
  const sub = subIdOf(obj);
  if (sub) await cancelSub(sub);
}

// جسم خام — بدونه يتغير النص بعد التحليل ويفشل توقيع سترايب دائمًا.
module.exports.config = { api: { bodyParser: false } };

function rawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function verifyStripeSig(payload, sigHeader, secret) {
  try {
    let t = '';
    const v1s = [];
    for (const part of String(sigHeader || '').split(',')) {
      const i = part.indexOf('=');
      if (i < 0) continue;
      const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
      if (k === 't') t = v;
      else if (k === 'v1') v1s.push(v);
    }
    if (!t || !v1s.length) return false;
    if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false; // ٥ دقائق تسامحًا
    const expected = crypto.createHmac('sha256', secret).update(t + '.' + payload).digest('hex');
    const eb = Buffer.from(expected);
    return v1s.some((v) => {
      const vb = Buffer.from(String(v));
      return vb.length === eb.length && crypto.timingSafeEqual(vb, eb);
    });
  } catch (e) { return false; }
}

/* v-phone-link (أمر المالك ٤ أكتوبر «ربط الهاتف بالواتساب… اللي يرسل بالمجان»): ويب هوك واتساب على الدالّة نفسها (جسم خامّ،
   وحدّ الـ١٢ دالّة) — ‎?src=wa‎. ‏GET تحقّق Meta بـWHATSAPP_VERIFY_TOKEN، وPOST موقَّع بـWHATSAPP_APP_SECRET (بلا سرّ = رفض،
   وإلّا ربط أيّ أحد أيّ رقم). الرمز في نصّ الرسالة ورقم المرسل من واتساب نفسه؛ والردّ (رابط الاسترجاع) رسالة خدمة مجّانيّة. */
async function waWebhook(req, res) {
  const pl = require('./_lib/phone-link.js');
  if (req.method === 'GET') {
    const q = req.query || {};
    const vt = String(process.env.WHATSAPP_VERIFY_TOKEN || '').trim();
    if (vt && q['hub.mode'] === 'subscribe' && q['hub.verify_token'] === vt) { res.status(200).end(String(q['hub.challenge'] || '')); return; }
    res.status(403).end('forbidden');
    return;
  }
  if (req.method !== 'POST') { res.status(405).end('Method Not Allowed'); return; }
  const appSecret = String(process.env.WHATSAPP_APP_SECRET || '').trim();
  if (!appSecret) { res.status(503).json({ error: 'WHATSAPP_APP_SECRET missing' }); return; }
  let payload;
  try {
    const buf = await rawBody(req);
    if (!pl.verifyMetaSig(buf, req.headers['x-hub-signature-256'], appSecret)) { res.status(401).json({ error: 'bad signature' }); return; }
    payload = JSON.parse(buf.toString('utf8'));
  } catch (e) { res.status(400).json({ error: 'bad payload' }); return; }
  /* v-socpub-three: «واتساب — إلى جوّالي»: رسالة فيها رمز الربط من المالك تحفظ رقمه، وأيّ رسالة من رقمه المربوط تفتح نافذة الـ٢٤ ساعة */
  const net = require('./_lib/social-net.js');
  for (const e of (payload && payload.entry) || []) for (const ch of (e && e.changes) || []) for (const msg of (ch && ch.value && ch.value.messages) || []) {
    if (!msg || !msg.from) continue;
    const body = msg.type === 'text' && msg.text ? String(msg.text.body || '') : '';
    const name = (((ch.value.contacts || [])[0] || {}).profile || {}).name || '';
    if (!(body && await net.selfBind('whatsapp', body, String(msg.from), name))) await net.waInbound(String(msg.from));
  }
  for (const m of pl.waMessages(payload)) {
    const code = pl.CODE_RE.exec(m.text.toUpperCase());
    if (!code) continue;
    try { const r = await pl.complete(code[0], m.from, 'whatsapp'); if (r.status !== 'dup') await pl.waSend(m.from, pl.replyText(r)); } catch (e) { console.error('[webhook/wa]', e && e.message); }
  }
  res.status(200).json({ received: true });
}

/* v-pay-refund (قرار المالك ٨ أكتوبر «لمّا يسترجع مشترك فلوسه أو يفتح اعتراضًا في البنك: سحب الباقة والنقاط»): ويب هوك PayPal على
   الدالّة نفسها (جسم خامّ، وحدّ الـ١٢ دالّة) — ‎?src=paypal‎. التوقيع بالتحقّق الرسميّ (verify-webhook-signature بـPAYPAL_WEBHOOK_ID)
   ويفشل مغلقًا: بلا المعرّف 503، وتوقيع لا يصحّ 401 — وإلّا سحب أيّ أحد باقة أيّ أحد بحدث ملفَّق. */
async function paypalWebhook(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); res.status(405).end('Method Not Allowed'); return; }
  const hookId = String(process.env.PAYPAL_WEBHOOK_ID || '').trim();
  if (!hookId) { res.status(503).json({ error: 'PAYPAL_WEBHOOK_ID missing' }); return; }
  const pr = require('./_lib/pay-refund.js');
  let raw, event;
  try { raw = (await rawBody(req)).toString('utf8'); event = JSON.parse(raw); } catch (e) { res.status(400).json({ error: 'bad payload' }); return; }
  if (!(await pr.verifyPaypalSig(raw, req.headers || {}, hookId))) { res.status(401).json({ error: 'signature verification failed' }); return; }
  try {
    // v-lock-credit (srv-money-6): اكتمال التقاطٍ كان PENDING يشحن الطلب من الخادم (paypal-order captureCompleted)؛ والباقي استرداد وانعكاس واعتراض.
    const completed = String((event && event.event_type) || '') === 'PAYMENT.CAPTURE.COMPLETED';
    const r = completed ? await require('./_lib/paypal-order.js').captureCompleted(event) : await pr.paypalEvent(event);
    if (r && r.retry) { res.status(503).json({ error: 'busy, retry' }); return; }
    res.status(200).json({ received: true });
  } catch (e) {
    console.error('[webhook/paypal]', e && e.message); // فشل السحب فعلًا: non-2xx فيعيد PayPal (والسحب لا يتكرّر بعلامة الحدث)
    res.status(500).json({ error: 'handler error' });
  }
}

/* v-owner-link-sub: metadata التجديد. نسخة الاشتراك على الفاتورة تُجمَّد عند إصدارها — قبل basil في subscription_details، وفي basil
   وما بعده في parent.subscription_details (كان يُقرأ الأوّل وحده، ثمّ metadata أوّل سطر). اشتراكٌ ربطه المالك بحساب بعد أن دُفع بلا دخول
   (sub-link.js) تحمل فاتورته المُصدَرة قبل الربط نسخةً بلا اسم، فكانت تُتجاهل والمشتركة تدفع. الآن: النسخة كما هي إن حملت الاسم (كما
   كان حرفيًّا)؛ وإلّا metadata السطر (تعكس الاشتراك الحاليّ)؛ وإلّا metadata الاشتراك نفسه الآن من Stripe. الخطّة من النسخة أوّلًا.
   عطب Stripe العابر يرمي ⇒ 500 فيعيد Stripe الحدث (لا نبتلع الشحن)؛ ٤٠٤ أو بلا مفتاح = لا اسم كما كان. */
async function renewalMeta(obj) {
  const parent = (obj.parent && obj.parent.subscription_details) || null;
  const snap = (obj.subscription_details && obj.subscription_details.metadata) || (parent && parent.metadata) || null;
  const line = (obj.lines && obj.lines.data && obj.lines.data[0] && obj.lines.data[0].metadata) || null;
  const base = snap || line || {};
  if (base.username) return base;
  const withName = (m) => Object.assign({}, base, { username: m.username, plan: base.plan || m.plan });
  if (line && line.username) return withName(line);
  const idOf = (x) => (typeof x === 'string' ? x : (x && typeof x.id === 'string' ? x.id : ''));
  const sub = idOf(obj.subscription) || idOf(parent && parent.subscription);
  const key = String(process.env.STRIPE_SECRET_KEY || '').trim();
  if (!sub || !key) return base;
  const r = await fetch('https://api.stripe.com/v1/subscriptions/' + encodeURIComponent(sub), { headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(8000) });
  if (r.status === 404) return base;
  const d = r.ok ? await r.json().catch(() => null) : null;
  if (!d) throw new Error('stripe ' + r.status + ' subscriptions'); // عابر: 500 فيُعاد الحدث
  const live = d.metadata || {};
  return live.username ? withName(live) : base;
}

/* v-paid-ungranted (فحص Desloppify ٩ نوفمبر ٢٠٢٦، بند المال): دفعة وصلت ولم تُمنح كانت سطرًا في سجلّ Vercel وردّ 200 لـStripe — لا أحد يراها:
   حساب محذوف أو غير موجود (g.error)، جلسة مدفوعة بلا اسم (رابط دفع بلا دخول) أو بباقة لا نعرفها، أو تجديد لا يحمل اسمًا. الآن تنبيه المالك
   (دفع + سجلّ الأخطاء) بالقناة نفسها التي ينبّه بها الاسترداد. لا يغيّر المنح ولا الردّ: Stripe لا يعيد حدثًا لا تصلحه الإعادة. لا يرمي. */
async function alertUngranted(kind, obj, md, why) {
  try {
    const pr = require('./_lib/pay-refund.js');
    const amount = kind === 'renewal' ? obj.amount_paid : obj.amount_total;
    await pr.alertOwner('⚠️ دفعة وصلت ولم تُمنح — راجعها', [kind === 'renewal' ? 'تجديد' : 'دفع', String((md && md.username) || 'بلا اسم').slice(0, 40),
      String((md && md.plan) || 'بلا باقة').slice(0, 30), pr.money(amount, obj.currency), String(why || '').slice(0, 80), 'Stripe ' + String(obj.id || '?').slice(0, 40)].join(' · '));
  } catch (e) { console.error('[webhook] alert failed', e && e.message); }
}

module.exports = async (req, res) => {
  if (req.query && req.query.src === 'wa') return waWebhook(req, res); // v-phone-link
  if (req.query && req.query.src === 'paypal') return paypalWebhook(req, res); // v-pay-refund
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); res.status(405).end('Method Not Allowed'); return; }
  const secret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  if (!secret) { res.status(503).json({ error: 'STRIPE_WEBHOOK_SECRET missing' }); return; }

  let event;
  try {
    const buf = await rawBody(req);
    if (!verifyStripeSig(buf.toString('utf8'), req.headers['stripe-signature'], secret)) {
      res.status(400).json({ error: 'signature verification failed' });
      return;
    }
    event = JSON.parse(buf.toString('utf8'));
  } catch (e) {
    res.status(400).json({ error: 'bad payload' });
    return;
  }

  try {
    const obj = (event.data && event.data.object) || {};

    if (event.type === 'checkout.session.completed') {
      const md = obj.metadata || {};
      if (obj.payment_status === 'paid' && md.username && PLANS[md.plan]) {
        const g = await grantPlanToUser(md.username, md.plan, 'lastStripeSessionId', obj.id,
          { refs: [obj.payment_intent, obj.invoice], amount: obj.amount_total, currency: obj.currency }); // v-pay-refund: سجلّ المنح
        console.log('[webhook] checkout ' + obj.id + ' → ' + (g.error || (g.alreadyGranted ? 'already' : '+' + g.pointsAdded)));
        if (g.error) await orphanPaid(obj, md, 'جلسة'); // v-lock-subs (srv-money-5)
        // v-lock-subs (srv-money-3): اشتراك جديد يلغي القديم من خانته — بعد المنح وبعد «سبق المنح» أيضًا (إعادة بعد إلغاء تعذّر). يرمي ⇒ 500 فيُعاد.
        else if (obj.mode === 'subscription' && subIdOf(obj)) await supersedeSubs(md.username, md.plan, subIdOf(obj));
      } else if (obj.payment_status === 'paid') {
        await alertUngranted('checkout', obj, md, !md.username ? 'الجلسة بلا اسم مستخدم' : 'باقة غير معروفة');
      }
    } else if (event.type === 'invoice.paid') {
      // تجديد شهري فقط — فاتورة الإنشاء الأولى غطّاها حدث الجلسة أعلاه.
      const md = obj.billing_reason === 'subscription_cycle' ? await renewalMeta(obj) : {};
      if (obj.billing_reason === 'subscription_cycle' && md.username && PLANS[md.plan]) {
        const pays = (obj.payments && Array.isArray(obj.payments.data)) ? obj.payments.data.map((x) => x && x.payment).filter(Boolean) : [];
        const g = await grantPlanToUser(md.username, md.plan, 'lastStripeInvoiceId', obj.id, { // v-pay-refund: سجلّ المنح بأرقام دفعته
          refs: [obj.payment_intent, obj.charge].concat(pays.map((x) => x.payment_intent), pays.map((x) => x.charge)), amount: obj.amount_paid, currency: obj.currency });
        console.log('[webhook] renewal ' + obj.id + ' → ' + (g.error || (g.alreadyGranted ? 'already' : '+' + g.pointsAdded)));
        if (g.error) await orphanPaid(obj, md, 'تجديد'); // v-lock-subs (srv-money-5)
      } else if (obj.billing_reason === 'subscription_cycle' && Number(obj.amount_paid) > 0) {
        await alertUngranted('renewal', obj, md, !md.username ? 'التجديد بلا اسم مستخدم' : 'باقة غير معروفة');
      }
    } else if (event.type === 'payment_intent.succeeded') {
      /* v-lock-gpay (srv-money-1، موافقة المالك ٢٧ أكتوبر): Apple Pay / Google Pay كان يُشحن بطلب verify-payment-intent واحد من
         المتصفّح — انقطاع الشبكة أو إغلاق التطبيق أو BUSY بعد ev.complete('success') = مبلغ مسحوب بلا نقاط ولا باقة. الآن الحدث
         الموقَّع يشحن بالرقم نفسه والحقل نفسه (lastStripePaymentIntentId)، فالحجز الذرّيّ (v-pay-once) يمنع الازدواج مع التحقّق
         من العميل، وحجز السحب قبل الشحن (v-pay-refund) يمنع الشحن بعد استرداد. الخطّة والاسم في metadata يضعهما
         createPaymentIntent وحده — عمليّة صفحة Stripe وفواتير التجديد بلا metadata على الـPaymentIntent فلا تُشحن مرّتين. */
      const md = obj.metadata || {};
      if (obj.status === 'succeeded' && md.username && PLANS[md.plan]) {
        const g = await grantPlanToUser(md.username, md.plan, 'lastStripePaymentIntentId', obj.id,
          { refs: [obj.latest_charge], amount: obj.amount_received || obj.amount, currency: obj.currency }); // كما في verifyPaymentIntent
        console.log('[webhook] wallet ' + obj.id + ' → ' + (g.error || (g.alreadyGranted ? 'already' : '+' + g.pointsAdded)));
        /* v-lock-gpay (المراجعة المعاكسة): عطل قراءة الحساب لا يرمي — getUser يعيد null فيعود المنح {error, 404}، وكان 200 هنا
           يوقف إعادة Stripe فيبقى المبلغ مسحوبًا بلا شحن. 2xx بعد أثرٍ تمّ أو سبق فقط؛ والحجز لم يُؤخذ فالإعادة تشحن مرّة.
           v-lock-r2 (r2-1 · r2-2): عطل القراءة صار يرمي من المنح نفسه (500 أدناه، كما في الجلسة والتجديد)، فالخطأ هنا حساب محذوف يقينًا —
           كان 500 ثلاثة أيّام ثمّ يُسقطه Stripe والمال مأخوذ بلا تنبيه. الآن قاعدة الجلسة والتجديد: تنبيه المالك مرّة ليردّ المبلغ، و200. */
        if (g.error) await orphanPaid(obj, md, 'محفظة');
      }
    } else if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created') {
      // v-pay-refund: الاسترداد (بنسبة المسترد) والاعتراض البنكيّ (مع تنبيه المالك) يسحبان ما منحته الدفعة، مرّة واحدة لكلّ حدث.
      // فشل السحب يرمي ⇒ 500 أدناه فيعيد Stripe؛ والقفل المشغول ⇒ 503 فيعيد لاحقًا ولا يتكرّر السحب.
      const r = await require('./_lib/pay-refund.js').stripeEvent(event);
      if (r && r.retry) { res.status(503).json({ error: 'busy, retry' }); return; }
    } else if (event.type === 'customer.subscription.deleted') {
      // v-pay-refund: الإلغاء لا يسحب شيئًا — الفترة المدفوعة تكمل وتنتهي وحدها بنافذة الـ٣٥ يومًا من planUpdatedAt (tier.js).
      // ولا تجديد بعده: Stripe لا يصدر فاتورة لاشتراك محذوف، وinvoice.paid أعلاه يشحن subscription_cycle وحدها.
      console.log('[webhook] subscription deleted ' + obj.id + ' → لا سحب، الفترة المدفوعة تكمل');
    }

    res.status(200).json({ received: true });
  } catch (e) {
    // خطأ داخلي: 500 حتى يعيد سترايب المحاولة لاحقًا — لا نبتلع الشحن.
    console.error('[webhook]', e && e.message);
    res.status(500).json({ error: 'handler error' });
  }
};
