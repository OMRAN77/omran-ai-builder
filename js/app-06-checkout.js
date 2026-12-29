window.postWithConfirm = postWithConfirm;
/* يضبط شكل المحادثة كما يشترطه Gemini — يُستدعى قبل كل طلب. */
function sanitizeGeminiContents(list){
  const src = Array.isArray(list) ? list.filter(c => c && Array.isArray(c.parts) && c.parts.length) : [];
  const out = [];
  for(const c of src){
    const last = out[out.length - 1];
    if(last && last.role === c.role){ last.parts = last.parts.concat(c.parts); continue; }
    out.push({ role: c.role, parts: c.parts.slice() });
  }
  // must open on a user turn — v-chat-edit: كود المشروع يصل دور model في المقدّمة وكان shift يرميه، فيكتب Gemini ملفًّا جديدًا
  // بلا أن يرى التصميم. نسبقه بدور مستخدم كما يفعل الخادم؛ وأيّ مقدّمة model غير الكود تُرمى كما كانت.
  if(out.length && out[0].role !== 'user' && /^```/.test(String((out[0].parts[0] && out[0].parts[0].text) || ''))) out.unshift({ role: 'user', parts: [{ text: 'هذا مشروعي الحالي — اعتمد عليه فيما يلي:' }] });
  while(out.length && out[0].role !== 'user') out.shift();
  while(out.length && out[out.length - 1].role !== 'user') out.pop(); // and close on one
  return out;
}

// ===== Checkout / Payments (Stripe Checkout + Apple Pay/Google Pay via
// Stripe Payment Request Button API + PayPal) =====
let checkoutCurrentPlan = null;
let paypalSdkLoaded = false;
let paypalLoadState = ''; // v-lock-ckui (cli-money-11): '' مفعّل أو غير مفعّل · 'loading' تحميل جارٍ · 'fail' تعثّر تحميله
let paypalLoadSeq = 0; // v-lock-ckui (cli-money-11): رقم آخر تحميل — نتيجة تحميل أقدم تُرمى فلا تُرسم أزرار PayPal مرّتين
let stripeJsLoaded = false;
let stripeInstance = null;
let currentPaymentRequest = null;
let currentWalletAvailability = null; // { applePay, googlePay } | null while unknown/unsupported
// v-lock-gpay (cli-money-9): رقم آخر إعداد للمحفظة — إعداد نافذة أقدم ينتهي بعد أحدث فلا يكتب فوقه؛ والفحص الجاري «جارٍ التجهيز» لا «غير متوفر».
let walletSetupGen = 0;
let walletSetupPending = false;

// Must match api/_lib/create-checkout-session.js PLANS[plan].amount (cents).
// v-plan-routing: رزم النقاط (pack<n>) بنفس أسعار أزرار «باقات النقاط» — الخادم يضيف النقاط ولا يغيّر الباقة.
const CHECKOUT_PLAN_AMOUNTS = { basic: 1000, pro: 2000, max: 10000, pack100: 499, pack300: 1299, pack700: 2499, pack900: 3499, maha_basic: 1021, maha_pro: 2042, maha_max: 10211, media_basic: 1021, media_pro: 2042, media_max: 10211 }; // v-maha-plans + v-media-merge: مها و«صور وفيديو» (٣٧٫٥ · ٧٥ · ٣٧٥ درهم) — img_/vid_ توقّف بيعها
/* v-aed-checkout (طلب المالك ٥ أكتوبر، «الدرهم فقط»): من عملته المعروضة درهم (منتقي العملة، وإلّا كشف الدولة) يدفع
   بالدرهم السعر المعروض نفسه؛ غيره بالدولار. بالفلس — يطابق AED_FILS في create-checkout-session.js (الخادم يحسب المبلغ). */
const CHECKOUT_AED_FILS = { basic: 3750, pro: 7500, max: 37500, pack100: 1900, pack300: 4800, pack700: 9500, pack900: 13000, maha_basic: 3750, maha_pro: 7500, maha_max: 37500, media_basic: 3750, media_pro: 7500, media_max: 37500 };
function checkoutCurrency(){
  try{
    if(window.OmranCur && typeof window.OmranCur.cur === 'function') return window.OmranCur.cur().cc === 'AED' ? 'aed' : 'usd';
    if(window.OmranGeo && typeof window.OmranGeo.country === 'function') return window.OmranGeo.country() === 'AE' ? 'aed' : 'usd';
  }catch(e){ __swallow(e, 'checkout:currency'); }
  return 'usd';
}
// المبلغ الذي سيُخصم بعملة الدفع — نافذة الدفع تقوله كما يقوله Stripe.
function checkoutPriceText(plan, cur){
  return cur === 'aed' ? (CHECKOUT_AED_FILS[plan] / 100).toLocaleString('en-US') + ' AED' : '$' + (CHECKOUT_PLAN_AMOUNTS[plan] / 100).toLocaleString('en-US');
}
// v-fair-video: نقاط كلّ رزمة كما يمنحها الخادم — مفتاح pack900 يمنح ١٬٠٥٠ (الاسم من المفتاح كان سيقول ٩٠٠).
const PACK_POINTS = { pack100: 100, pack300: 300, pack700: 700, pack900: 1050 };
// pk_live key is public by design (Stripe publishable keys are meant to ship
// in frontend code) — it only lets the browser start a payment, never move
// money on its own.
const STRIPE_PUBLISHABLE_KEY = 'pk_live_51TqBIu2ftH7NE4SGWV6z94pri9bau6c01UwTIXcUyM38XCUmIQJHe8IJzoYgTM0ab1zav7BWsh69KmgtuwS5H5J1002423FVlB';

// 💰 نظام النقاط — شراء رزمة نقاط: v-plan-routing (قرار المالك ٢٠ سبتمبر) — نفس نافذة الدفع
// بمعرّف pack<n>؛ الخادم (Stripe/PayPal) يضيف النقاط فقط ولا يمسّ الباقة. رزمة مجهولة = «قريبًا» كما كان.
function buyPointsPack(amount){
  const n = Math.floor(Number(amount) || 0);
  if(n > 0 && CHECKOUT_PLAN_AMOUNTS['pack' + n]){ openCheckout('pack' + n); return; }
  settingsToast(t('pricingComingSoon'));
}
window.buyPointsPack = buyPointsPack;

// v-price-tabs: كلّ نوع اشتراك في قسمه — زرّ القسم يعرضه ويخفي البقيّة.
// v-media-merge: الصور والفيديو قسم واحد «صور وفيديو» — أسماء أقسامهما القديمة (img · vid) وأنواعهما (image · video · mix) تفتحه.
function showPriceTab(tab){
  const k0 = ({ img: 'media', vid: 'media', image: 'media', video: 'media', mix: 'media' })[tab] || tab;
  const k = ['chat', 'media', 'maha', 'pts'].includes(k0) ? k0 : 'chat';
  document.querySelectorAll('#pricingSection .priceTab').forEach(function(el){ el.style.display = el.getAttribute('data-tab') === k ? '' : 'none'; });
  document.querySelectorAll('#priceTabs .priceTabBtn').forEach(function(b){ const on = b.getAttribute('data-tab') === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
}
window.showPriceTab = showPriceTab;

/* v-audit-shell (cli-ui-shell-5): «باقتك الحالية» كانت ثابتة على بطاقة «مجاني» في الجزء (partials-settings)، و«اشترك الآن» على باقة المشترك
   نفسها — فيُدعى المشترك لشراء باقته مرّة ثانية. بطاقة الباقة الفعليّة (__omranPlan) تأخذ الزرّ المعطّل بمفتاحه، وزرّ «مجاني» يُخفى لمن ليس
   مجّانيًّا أو ضيفًا، وكلّ زرّ يعود كما كان حين تتغيّر الباقة. عرض فقط: الأسعار والدفع (openCheckout) والخادم كما هي. */
/* v-lock-r2 (r2-5): بطاقة الباقة الحاليّة المعطّلة مع منع الأدنى (lower_plan) وشريط «قارب الانتهاء — جدّد» (app-33) = طريق مسدود: مشترك Max بدفعة
   لشهر يُدعى للتجديد ولا شيء يُشترى، فينتظر السقوط إلى المجّانيّ. في نافذة ذلك الشريط نفسها (٣ أيّام قبل نهاية الفترة، NOTICE_DAYS في
   app-33، من subs ردّ الرصيد) تصير بطاقته «جدّد» وتفتح دفع الباقة نفسها؛ قبلها تبقى «باقتك الحالية» (لا شراء مبكّر يقصّر الفترة)، والأدنى ممنوعة كما كانت. */
function pricingMarkCurrentPlan(plan){
  const p = String(plan || '').toLowerCase();
  const cur = (!p || p === 'free' || p === 'guest') ? 'free' : p;
  const subs = Array.isArray(window.__omranSubs) ? window.__omranSubs : [];
  const renew = cur !== 'free' && subs.some(function(s){ return s && s.kind === 'chat' && s.active && String(s.plan || '').toLowerCase() === cur && Number(s.endsAt) - Date.now() <= 3 * 86400000; });
  document.querySelectorAll('#pricingSection .priceTab[data-tab="chat"] .pcard .pbtn').forEach(function(b){
    if(b.dataset.planCard === undefined){
      b.dataset.planCard = ((b.getAttribute('onclick') || '').match(/openCheckout\('(\w+)'\)/) || [])[1] || 'free';
      b.dataset.planCls = b.className;
      b.dataset.planKey = b.getAttribute('data-i18n') || '';
    }
    const id = b.dataset.planCard, on = id === cur, key = on ? (renew ? 'plansRenew' : 'planCurrentBtn') : b.dataset.planKey;
    b.className = (on && !renew) ? 'pbtn ghost' : b.dataset.planCls;
    b.disabled = (on && !renew) || id === 'free';
    b.style.visibility = (id === 'free' && !on) ? 'hidden' : '';
    if(key && b.getAttribute('data-i18n') !== key){ b.setAttribute('data-i18n', key); b.textContent = t(key); }
  });
}

// v-media-plans: المتبقّي من اشتراك الصور/الفيديو تحت عنوان قسمها — يختفي بلا اشتراك.
// v-media-merge: قسم «صور وفيديو» يعرض رصيد المدموجة، ومتبقّي باقة الصور أو الفيديو القديمة ما دامت سارية.
function renderMediaPlanStatus(media){
  const box = document.getElementById('mediaPlanStatus');
  if(!box) return;
  const m = media || {};
  const lines = [];
  if(m.mix && m.mix.counts) lines.push(t('mixLeft') + ': <b>' + (Number(m.mix.counts.image_normal) || 0) + '</b> ' + t('mediaImgPlain') + ' ' + t('mediaOr') + ' <b>' + (Number(m.mix.counts.minimax_video) || 0) + '</b> ' + t('mediaVidEco'));
  if(m.image && m.image.counts) lines.push(t('mediaLeftImg') + ': <b>' + (Number(m.image.counts.image_normal) || 0) + '</b> ' + t('mediaImgPlain') + ' (' + t('mediaHighEq') + ')');
  if(m.video && m.video.counts) lines.push(t('mediaLeftVid') + ': <b>' + (Number(m.video.counts.minimax_video) || 0) + '</b> ' + t('mediaVidEco') + ' ' + t('mediaOr') + ' <b>' + (Number(m.video.counts.omni_video) || 0) + '</b> ' + t('mediaVidCine'));
  box.innerHTML = lines.join('<br>');
  box.style.display = lines.length ? 'block' : 'none';
  const mbox = document.getElementById('mahaPlanStatus');
  if(mbox){
    mbox.innerHTML = (m.maha && m.maha.counts) ? (t('mahaLeft') + ': <b>' + (Number(m.maha.counts.maha_minute) || 0) + '</b> ' + t('mahaMinUnit')) : '';
    mbox.style.display = (m.maha && m.maha.counts) ? 'block' : 'none';
  }
  const qb = document.getElementById('mediaQualityBox');
  if(qb){
    const qs = m.image || m.mix; // الخانة التي تُصرف منها الصورة أوّلًا (كـimageQuality في الخادم)
    qb.style.display = qs ? 'block' : 'none';
    const q = (qs && qs.quality) === 'high' ? 'high' : 'normal';
    qb.querySelectorAll('.mediaQBtn').forEach(function(b){ const on = b.getAttribute('data-q') === q; b.style.borderColor = on ? '#c9a227' : ''; b.style.background = on ? 'rgba(201,162,39,.16)' : 'transparent'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
}
async function setMediaQuality(q){
  const token = authGet('aiapp_auth_token');
  if(!token) return;
  try{
    const r = await fetch('/api/points', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ action:'media-quality', token, quality:q }) });
    if(r.ok) refreshPointsWallet();
  }catch(e){ __swallow(e, 'media:quality'); }
}
window.setMediaQuality = setMediaQuality;

// جلب رصيد النقاط وعرضه في صف المحفظة أعلى قسم الباقات
async function refreshPointsWallet(){
  const row = document.getElementById('pricingWalletRow');
  const val = document.getElementById('pricingWalletValue');
  if(!row || !val) return;
  const token = authGet('aiapp_auth_token');
  pricingMarkCurrentPlan(token ? window.__omranPlan : 'guest'); // v-audit-shell: فورًا بالمعروف، ثمّ بردّ الرصيد
  if(!token){ row.style.display = 'none'; return; }
  try{
    const r = await fetch('/api/points', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ action:'balance', token }) });
    const d = await r.json();
    if(d && d.costs) window.__omranCosts = d.costs; // v-vmk-price-src
    if(d && d.ok && d.authed){
      row.style.display = 'flex';
      val.textContent = d.unlimited ? '∞' : (d.points + ' ' + t('pricingPointsUnit'));
      window.__pointsBalance = d.unlimited ? Infinity : d.points;
      if(typeof applyPlanGate === 'function') applyPlanGate(d); // v-plan-routing: الباقة مع الرصيد
      renderMediaPlanStatus(d.media);
      window.__omranMediaStatus = d.media || {}; // v-lock-subs (srv-money-4): checkoutLowerThanCurrent
      window.__omranSubs = Array.isArray(d.subs) ? d.subs : []; // v-lock-r2 (r2-5): نهاية الفترة لبطاقة «جدّد»
      pricingMarkCurrentPlan(window.__omranPlan); // v-audit-shell
    } else { row.style.display = 'none'; window.__omranMediaStatus = {}; window.__omranSubs = []; pricingMarkCurrentPlan('guest'); }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:124'); /* صامت */ }
}
window.refreshPointsWallet = refreshPointsWallet;

/* v-vmk-price-src (تدقيق ١٨ أكتوبر + أمر المالك، الدفعة ١: «الرقم اللي على الزر لازم يطلع من نفس المصدر اللي يخصم، ويطابقه بالضبط»):
   أسعار الخدمات تصل من COSTS في الخادم نفسه (/api/points balance، للزائر أيضًا) — الواجهة لا تكتب رقمًا. نداء واحد يُشارك. */
let __costsLoading = null;
function omranLoadCosts(){
  if(window.__omranCosts) return Promise.resolve(window.__omranCosts);
  if(__costsLoading) return __costsLoading;
  const token = authGet('aiapp_auth_token') || '';
  __costsLoading = fetch('/api/points', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ action:'balance', token }) })
    .then(r => r.json())
    .then(d => { if(d && d.costs) window.__omranCosts = d.costs; return window.__omranCosts || null; })
    .catch(e => { __swallow(e, 'costs:load'); return null; })
    .then(v => { __costsLoading = null; return v; });
  return __costsLoading;
}
window.omranLoadCosts = omranLoadCosts;

/* v-points-acct (طلب المالك): رصيد النقاط في قائمة الحساب فقط، مع تحذير
   تلقائي قبل النفاد (≤ 20 نقطة) ورسالة نفاد + زر شحن يفتح باقات النقاط.
   يُستدعى تلقائيًا عند فتح قسم «حسابي» — لا زر ولا خطوة من المستخدم. */
const ACCT_POINTS_LOW = 20;
// v-acct-media: سطر لكلّ اشتراك ساري (صور · فيديو · مها) تحت رصيد النقاط في «حسابي».
function renderAcctMedia(media){
  const box = document.getElementById('acctMediaBox');
  if(!box) return;
  const m = media || {};
  const row = (label, value) => '<div style="display:flex; justify-content:space-between; gap:8px;"><span style="font-weight: var(--w-bold); white-space:nowrap;">' + label + '</span><span style="font-weight:800; color:#d4af37; text-align:end;">' + value + '</span></div>';
  const rows = [];
  if(m.mix && m.mix.counts) rows.push(row(t('priceTabMedia'), (Number(m.mix.counts.image_normal) || 0) + ' ' + t('mediaImgPlain') + ' ' + t('mediaOr') + ' ' + (Number(m.mix.counts.minimax_video) || 0) + ' ' + t('mediaVidEco'))); // v-media-merge
  if(m.image && m.image.counts) rows.push(row(t('priceTabImg'), (Number(m.image.counts.image_normal) || 0) + ' ' + t('mediaImgPlain')));
  if(m.video && m.video.counts) rows.push(row(t('priceTabVid'), (Number(m.video.counts.minimax_video) || 0) + ' ' + t('mediaVidEco') + ' ' + t('mediaOr') + ' ' + (Number(m.video.counts.omni_video) || 0) + ' ' + t('mediaVidCine')));
  if(m.maha && m.maha.counts) rows.push(row(t('priceTabMaha'), (Number(m.maha.counts.maha_minute) || 0) + ' ' + t('mahaMinUnit')));
  box.innerHTML = rows.join('');
  box.style.display = rows.length ? 'flex' : 'none';
}
async function refreshAcctPoints(){
  const box = document.getElementById('acctPointsBox');
  const val = document.getElementById('acctPointsValue');
  const warn = document.getElementById('acctPointsLowWarn');
  const warnText = document.getElementById('acctPointsLowText');
  if(!box || !val) return;
  const token = authGet('aiapp_auth_token');
  if(!token){ box.style.display = 'none'; if(warn) warn.style.display = 'none'; renderAcctMedia(null); return; }
  try{
    const r = await fetch('/api/points', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ action:'balance', token }) });
    const d = await r.json();
    if(d && d.costs) window.__omranCosts = d.costs; // v-vmk-price-src
    if(!(d && d.ok && d.authed)){ box.style.display = 'none'; if(warn) warn.style.display = 'none'; renderAcctMedia(null); return; }
    box.style.display = 'flex';
    renderAcctMedia(d.media);
    if(d.unlimited){
      val.textContent = '∞';
      if(warn) warn.style.display = 'none';
      return;
    }
    const bal = Math.max(0, Number(d.points) || 0);
    val.textContent = bal + ' ' + t('pricingPointsUnit');
    window.__pointsBalance = bal;
    if(warn && warnText){
      if(bal <= ACCT_POINTS_LOW){
        const key = bal <= 0 ? 'acctPointsOut' : 'acctPointsLow';
        warnText.setAttribute('data-i18n', key);
        warnText.textContent = t(key);
        warn.style.display = 'block';
      } else warn.style.display = 'none';
    }
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:193'); /* صامت — الشبكة قد تنقطع، لا نكسر قائمة الحساب */ }
}
window.refreshAcctPoints = refreshAcctPoints;

/* v-ios-external-pay (طلب المالك): غلاف أبل ستور يدفع خارج التطبيق —
   صفحة Stripe المستضافة تُفتح في متصفح النظام (وفيها Apple Pay جاهز
   تلقائيًا في Safari) بدل أي شراء داخلي في الغلاف. كشف الغلاف: آيفون +
   جسر كاباسيتور/WebKit، أو علامة ?store=apple المحفوظة. الويب وPWA
   المثبّت بلا أي تغيير. */
function omranIOSStoreApp(){
  try{
    if(!/iPad|iPhone|iPod/.test(navigator.userAgent || '')) return false;
    if(window.Capacitor && (window.Capacitor.isNative === true || (typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()))) return true;
    if(window.webkit && window.webkit.messageHandlers && (window.webkit.messageHandlers.omranShare || window.webkit.messageHandlers.omranPdf)) return true;
    /* v-lock-ckui (cli-money-8): selfdiag.js (قبل الحزمة) ينقل علم ?store= إلى sessionStorage ويمسح localStorage (v-store-flag-session)،
       فقراءة localStorage هنا كانت ميّتة: غلاف ?store=apple بلا جسر يرى Google Pay والبطاقة داخله. القراءة من حيث يُحفظ العلم. */
    if((sessionStorage.getItem('aiapp_store') || '') === 'apple') return true;
  }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:208'); /* guard-ok — بلا كشف تبقى النافذة الداخلية المعتادة */ }
  return false;
}

function openCheckout(plan){
  // v-checkout-login: الدفع بلا حساب كان يُخصم ولا يصل لأحد — التسجيل أوّلًا، ثمّ تعود النافذة نفسها بعد الدخول.
  if(!authGet('aiapp_auth_token')){
    window.__pendingCheckoutPlan = plan;
    const sd0 = document.getElementById('settingsDialog');
    if (sd0 && sd0.open && typeof sd0.close === 'function') { try { sd0.close(); } catch (e) { typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:217'); /* guard-ok — cleanup: close() may throw on some browsers */ } }
    if(typeof window.requireLogin === 'function') window.requireLogin('checkout');
    else settingsToast(t('checkoutLoginFirst'));
    return;
  }
  if(checkoutLowerThanCurrent(plan)){ checkoutSayLowerPlan(); return; } // v-lock-subs (srv-money-4)
  checkoutCurrentPlan = plan;
  // v-ios-external-pay: بلا نافذة داخلية إطلاقًا — مباشرة للدفع الخارجي.
  if(omranIOSStoreApp()){ startStripeCheckout(); return; }
  const overlay = document.getElementById('checkoutModalOverlay');
  const label = document.getElementById('checkoutPlanLabel');
  const statusMsg = document.getElementById('checkoutStatusMsg');
  // v-plan-routing: رزمة نقاط = «<n> نقطة» بوحدة النقاط المترجمة (بلا مفتاح جديد).
  const __mp = /^(img|vid|maha|media)_(basic|pro|max)$/.exec(String(plan));
  // v-aed-checkout: السعر في النافذة بعملة الدفع — «$10» في نصّ الباقة يصير «37.5 AED» لمن يدفع بالدرهم، والوسائط بالدولار لغيره.
  const __cur = checkoutCurrency();
  const __planTxt = t(plan === 'pro' ? 'checkoutPlanLabelPro' : plan === 'max' ? 'checkoutPlanLabelMax' : 'checkoutPlanLabelBasic');
  if (label && __mp) label.textContent = t(({ img: 'mediaImgName', vid: 'mediaVidName', maha: 'mahaPlanName', media: 'mixPlanName' })[__mp[1]]) + ' · ' + checkoutPriceText(plan, __cur) + ' ' + t('planPer');
  else if (label) label.textContent = /^pack\d+$/.test(String(plan)) ? (Number(PACK_POINTS[plan] || String(plan).slice(4)).toLocaleString('en-US') + ' ' + t('pricingPointsUnit')) : (__cur === 'aed' ? __planTxt.replace(/\$\s?\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s?\$/, checkoutPriceText(plan, __cur)) : __planTxt);
  if (statusMsg) { statusMsg.style.color = ''; statusMsg.textContent = ''; }
  if (overlay) {
    // The overlay is defined inside the settings <dialog>, which is usually
    // display:none — move it to <body> so it is always visible when opened.
    if (overlay.parentElement !== document.body) document.body.appendChild(overlay);
    // If the settings dialog is open via showModal(), it sits in the browser
    // top layer and makes the rest of the page inert — close it first.
    const sd = document.getElementById('settingsDialog');
    // v-checkout-back: من أين فُتح الدفع — ✕ وحده يعيد الإعدادات على الباقات (ومن البوّابة يبقى سهم رجوعها إلى المحادثة)
    window.__ckFromSettings = (sd && sd.open) ? ((sd.dataset && sd.dataset.deepLink === '1') ? 'deep' : 'page') : '';
    if (sd && sd.open && typeof sd.close === 'function') { try { sd.close(); } catch (e) { typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:245'); /* guard-ok — cleanup: close() may throw on some browsers */ } }
    overlay.style.display = 'flex';
    // v-ios-nogpay (طلب عمران): زر Google Pay منتج أندرويد ولا معنى له على
    // الآيفون — نُخفيه على iOS ويبقى على بقية الأجهزة. البطاقة وPayPal (دفع
    // خارجي) يبقيان للجميع، فيأخذ PayPal مكان Google Pay على الآيفون.
    try {
      var __isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      var __gpay = overlay.querySelector('button[onclick="clickGooglePay()"]');
      if (__gpay) __gpay.style.display = __isIOS ? 'none' : 'flex';
    } catch (e) { typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:254'); /* guard-ok */ }
  }
  loadPaypalButtons();
  setupWalletPaymentRequest(plan);
}
window.openCheckout = openCheckout;

/* v-checkout-back (تدقيق ١٨ أكتوبر: «إغلاق الدفع يرجعك للرئيسيّة لا إلى الباقات»): openCheckout يُغلق الإعدادات قبل النافذة
   (طبقة showModal تجعل الصفحة خامدة)، فـ✕ كان يترك المستخدم في الرئيسيّة. closeCheckout(true) — من ✕ وحده — يعيد فتحها على
   «الباقات والنقاط» كما يفعل omranOpenPlans. النجاح وiOS والمهلات تنادي بلا وسيط (setTimeout قد يمرّر رقمًا: === true فقط).
   تنقّل وحده: لا سعر ولا خطّة ولا نداء دفع يتغيّر. */
function closeCheckout(back){
  const overlay = document.getElementById('checkoutModalOverlay');
  if (overlay) overlay.style.display = 'none';
  const from = window.__ckFromSettings;
  window.__ckFromSettings = '';
  if (back !== true || !from) return;
  try {
    const sb = document.getElementById('btnSettings');
    if (sb) sb.click();
    if (typeof showSettingsPage === 'function') showSettingsPage('pricingSection');
    const sd = document.getElementById('settingsDialog');
    if (from === 'deep' && sd && sd.dataset) sd.dataset.deepLink = '1';
  } catch (e) { __swallow(e, 'checkout:back'); }
}
window.closeCheckout = closeCheckout;

/* v-lock-subs (srv-money-4، موافقة المالك ٢٧ أكتوبر): «اشترك الآن» على باقة أدنى من الحاليّة السارية كان يفتح دفعًا يُسقط الأعلى فورًا
   (سقف Max وبقيّة أيّامه، أو رصيد «صور وفيديو»/مها المتبقّي). الخادم يرفضه (409 lower_plan)، وهنا يُقال قبل النافذة: المحادثة من الباقة
   السارية (__omranPlan)، والوسائط من ردّ الرصيد (__omranMediaStatus) ما دام في الأعلى رصيد. الترقية والباقة نفسها والرزم كما كانت. */
const CHECKOUT_PLAN_RANK = { basic: 1, pro: 2, max: 3 };
function checkoutLowerThanCurrent(plan){
  const p = String(plan || ''), m = /^(media|maha)_(basic|pro|max)$/.exec(p);
  if (m){
    const s = (window.__omranMediaStatus || {})[m[1] === 'media' ? 'mix' : 'maha'];
    const cur = s && /_(basic|pro|max)$/.exec(String(s.plan || ''));
    return !!(cur && Number(s.left) > 0 && CHECKOUT_PLAN_RANK[cur[1]] > CHECKOUT_PLAN_RANK[m[2]]);
  }
  return !!(CHECKOUT_PLAN_RANK[p] && CHECKOUT_PLAN_RANK[String(window.__omranPlan || '')] > CHECKOUT_PLAN_RANK[p]);
}
// التوست يُرسم تحت نافذة الإعدادات (showModal في الطبقة العليا) فلا يُرى فوق بطاقات الباقات — السبب في سطر «لماذا» داخل القسم نفسه (app-33).
function checkoutSayLowerPlan(){
  const sd = document.getElementById('settingsDialog'), g = window.__omranPlansGate;
  if (sd && sd.open && g && typeof g.showWhy === 'function'){
    g.showWhy(t('axLkSubsLowerPlan'));
    const w = document.getElementById('plansWhy');
    if (w && typeof w.scrollIntoView === 'function') w.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return;
  }
  settingsToast(t('axLkSubsLowerPlan'));
}

// "بطاقة" — opens the Stripe-hosted Checkout page (redirect). Creates a real
// recurring Stripe subscription; see the KNOWN LIMITATION note in
// api/_lib/create-checkout-session.js about renewal re-crediting.
/* v-lock-ckui (cli-money-4): نقرة «اشترك» واحدة = جلسة دفع واحدة. النقرة المكرّرة أثناء الطلب (أو أثناء انتظار خروج التطبيق لسفاري)
   كانت تنشئ جلسة Stripe ثانية وتفتح سفاري مرّتين، ويبقى رقم الأخيرة وحده في aiapp_ck_pending فلا يتحقّق جسر العودة من الأولى. */
let stripeCheckoutBusy = false;
async function startStripeCheckout(){
  if (stripeCheckoutBusy) return;
  stripeCheckoutBusy = true;
  const statusMsg = document.getElementById('checkoutStatusMsg');
  /* v-lock-ckui (cli-money-4): في غلاف آبل لا تظهر نافذة الدفع (openCheckout يتخطّاها، v-ios-external-pay)، فما يُكتب في statusMsg
     لا يراه أحد — «اشترك» كان يصمت عند 401 (رمز منتهٍ) و500 وانقطاع الشبكة. هناك يصل الخطأ بتنبيه النظام (alert، كما يبشّر جسر
     العودة بالنجاح) بمفتاح مترجم لا بنصّ الخادم الخامّ. خارج الغلاف كما كان. */
  const ext = omranIOSStoreApp();
  const fail = (txt, key) => { if (statusMsg) statusMsg.textContent = txt; if (ext) alert(t(key)); };
  if (statusMsg) { statusMsg.style.color = ''; statusMsg.textContent = t('checkoutRedirecting'); }
  try {
    const r = await fetch('/api/account?action=create-checkout-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: checkoutCurrentPlan, origin: window.location.origin, token: authGet('aiapp_auth_token'), autoRenew: autoRenewPref(), /* v-autorenew-one: زرّ المحادثة الواحد يحكم كلّ شراء (الرزم دفعة واحدة دائمًا في الخادم) */ currency: checkoutCurrency() }),
    });
    const data = await r.json();
    if (!r.ok || !data.url) {
      if (data.code === 'lower_plan') fail(t('axLkSubsLowerPlan'), 'axLkSubsLowerPlan'); // v-lock-subs: رمز الخادم ← نصّ مترجم (ومعه تنبيه الغلاف، v-lock-ckui)
      else fail(data.error || t('checkoutNotConfigured'), r.status === 401 ? 'checkoutLoginFirst' : 'checkoutError');
      return;
    }
    // v-ios-bridge: على آيفون المثبَّت يهبط نجاح الدفع في ورقة متصفح منفصلة
    // بلا توكن فلا تُضاف النقاط. نحفظ رقم الجلسة، وعند العودة للتطبيق يتحقق
    // بنفسه (verify-checkout آمنة التكرار — لا تضيف النقاط مرتين).
    if (data.id) { try { localStorage.setItem('aiapp_ck_pending', data.id + ':' + Date.now()); } catch(e){ __swallow(e, 'checkout:pending'); } }
    /* v-ios-external-pay: في غلاف أبل ستور تُفتح صفحة Stripe في متصفح
       النظام (Apple Pay خارجي) — والعودة للتطبيق تُكمل التحقق عبر
       aiapp_ck_pending (v-ios-bridge، آمن التكرار). لو منع الغلاف
       window.open نهبط للتحويل المعتاد فلا يضيع الدفع بأي حال. */
    if (ext){
      /* v-lock-ckui (cli-money-3): 'noopener' يجعل window.open يعيد null دائمًا (المواصفة) ولو فُتحت النافذة، فكان التحويل الاحتياطيّ
         يجري بعد كلّ فتح ناجح: صفحة الدفع مرّتين، أو داخل الغلاف نفسه. الآن بلا noopener، والصلة تُقطع يدويًّا (opener = null).
         وغلاف كاباسيتور يسلّم window.open لسفاري ويعيد null عمدًا (createWebViewWith ← nil): دليل الفتح هناك خروج التطبيق للخلفيّة
         (visibilitychange). لا نافذة ولا خروج خلال ٣ ثوانٍ = مُنعت فعلًا، فالتحويل المعتاد مرّة واحدة. */
      let w = null;
      try{ w = window.open(data.url, '_blank'); if (w) w.opener = null; }catch(e){ __swallow(e, 'checkout:extopen'); }
      if (!w) w = await new Promise((resolve) => {
        const done = (v) => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', onHide); resolve(v); };
        const onVis = () => { if (document.visibilityState === 'hidden') done(true); };
        const onHide = () => done(true);
        document.addEventListener('visibilitychange', onVis);
        window.addEventListener('pagehide', onHide);
        setTimeout(() => done(document.visibilityState === 'hidden'), 3000);
      });
      if (w){ closeCheckout(); return; }
    }
    window.location.href = data.url;
  } catch (e) {
    fail(t('checkoutError'), 'checkoutError');
  } finally {
    stripeCheckoutBusy = false;
  }
}
window.startStripeCheckout = startStripeCheckout;

// ===== Apple Pay / Google Pay (Stripe Payment Request Button API) =====
// Loads Stripe.js on demand (once) and reuses the same instance afterwards.
async function ensureStripeJs(){
  if (stripeInstance) return stripeInstance;
  try {
    if (!stripeJsLoaded) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://js.stripe.com/v3/';
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
      stripeJsLoaded = true;
    }
    if (window.Stripe) stripeInstance = window.Stripe(STRIPE_PUBLISHABLE_KEY);
  } catch (e) { typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:334'); /* Stripe.js failed to load — wallet buttons will just report unavailable */ }
  return stripeInstance;
}

// Builds a fresh PaymentRequest for the plan currently open in the modal and
// checks Apple Pay / Google Pay availability on this device/browser. Buttons
// remain visible either way — clicking an unavailable one just shows a
// "not available on this device" message (per design).
async function setupWalletPaymentRequest(plan){
  const gen = ++walletSetupGen; // v-lock-gpay (cli-money-9)
  currentWalletAvailability = null;
  currentPaymentRequest = null;
  walletSetupPending = false;
  const cur = checkoutCurrency(); // v-aed-checkout — الورقة والعمليّة في الخادم بالعملة والمبلغ نفسيهما
  const amount = cur === 'aed' ? CHECKOUT_AED_FILS[plan] : CHECKOUT_PLAN_AMOUNTS[plan];
  if (!amount) return;
  walletSetupPending = true;
  try {
    const stripe = await ensureStripeJs();
    if (!stripe || gen !== walletSetupGen) return;
    const pr = stripe.paymentRequest({
      country: 'AE',
      currency: cur,
      total: { label: 'om ai', amount },
      requestPayerName: true,
      requestPayerEmail: true,
    });
    const availability = await pr.canMakePayment();
    if (gen !== walletSetupGen) return; // فُتحت النافذة لباقة أخرى أثناء الفحص: لا تُعرض ورقة بمبلغ هذه ولا تُمنح هي
    currentWalletAvailability = availability || null;
    pr.on('paymentmethod', (ev) => { handleWalletPaymentMethod(ev, plan, cur); });
    currentPaymentRequest = pr;
  } catch (e) { if (gen === walletSetupGen) { currentWalletAvailability = null; currentPaymentRequest = null; } }
  finally { if (gen === walletSetupGen) walletSetupPending = false; }
}

/* v-lock-gpay (cli-money-1، موافقة المالك ٢٧ أكتوبر): عمليّة Apple/Google Pay كانت تُشحن بطلب تحقّق واحد بعد ev.complete('success') —
   انقطاع الشبكة أو 500 (قفل الحساب مشغول) = مبلغ مسحوب بلا شحن ولا أثر يعيده، ثمّ «حاول مرة أخرى» تقود إلى خصم ثانٍ. الآن رقم
   العمليّة يُحفظ قبل التأكيد (كـaiapp_ck_pending وaiapp_pp_pending، قائمة صغيرة بنافذة الخادم ٧٢ ساعة) ويُعاد تحقّقه عند العودة
   للتطبيق حتّى يُشحن؛ verify-payment-intent آمن التكرار بالحجز الذرّيّ (v-pay-once)، والويب هوك يشحنه من الخادم أيضًا. */
const WALLET_PI_KEY = 'aiapp_pi_pending';
const WALLET_PI_TTL_MS = 72 * 3600 * 1000; // VERIFY_WINDOW_SEC في create-checkout-session.js — بعدها 410 من الخادم
const walletPiBusy = new Set(); // أرقام يتحقّق منها مسار الآن (نافذة الدفع أو العودة) — لا تحقّقان معًا ولا رسالتا نجاح
function walletPiList(){
  try {
    const a = JSON.parse(localStorage.getItem(WALLET_PI_KEY) || '[]');
    return Array.isArray(a) ? a.filter((x) => x && typeof x.id === 'string' && x.id && (Date.now() - Number(x.ts || 0)) < WALLET_PI_TTL_MS) : [];
  } catch (e) { return []; }
}
function walletPiSave(list){
  try {
    if (list.length) localStorage.setItem(WALLET_PI_KEY, JSON.stringify(list.slice(-5)));
    else localStorage.removeItem(WALLET_PI_KEY);
  } catch (e) { __swallow(e, 'checkout:pi-save'); }
}
function walletPiAdd(id){ walletPiSave(walletPiList().filter((x) => x.id !== id).concat([{ id, ts: Date.now() }])); }
function walletPiDrop(id){ walletPiSave(walletPiList().filter((x) => x.id !== id)); }
// 'ok' شُحنت (أو سبق شحنها) · 'stop' لا فائدة من الإعادة (ليست لهذا الحساب، قديمة، فاسدة) · 'retry' عطل عابر أو لم تكتمل بعد
async function walletPiVerify(id){
  const token = authGet('aiapp_auth_token');
  if (!id || !token) return 'retry';
  try {
    const r = await fetch('/api/account?action=verify-payment-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment_intent_id: id, token }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.ok) { walletPiDrop(id); return 'ok'; }
    if (r.status === 400 || r.status === 403 || r.status === 410) { walletPiDrop(id); return 'stop'; }
  } catch (e) { __swallow(e, 'checkout:pi-verify'); }
  return 'retry';
}

async function handleWalletPaymentMethod(ev, plan, currency){
  const statusMsg = document.getElementById('checkoutStatusMsg');
  let piId = '', charged = false; // v-lock-gpay (cli-money-1): charged = الورقة قالت «تمّ» — بعدها لا «حاول مرة أخرى»
  try {
    const stripe = await ensureStripeJs();
    const cr = await fetch('/api/account?action=create-payment-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan, token: authGet('aiapp_auth_token'), currency: currency || 'usd' }),
    });
    const cd = await cr.json();
    if (!cr.ok || !cd.clientSecret) {
      ev.complete('fail');
      if (statusMsg) statusMsg.textContent = cd.code === 'lower_plan' ? t('axLkSubsLowerPlan') : (cd.error || t('checkoutNotConfigured')); // v-lock-subs
      return;
    }
    piId = String(cd.id || '');
    if (piId) { walletPiBusy.add(piId); walletPiAdd(piId); } // v-lock-gpay: قبل التأكيد — إغلاق التطبيق بعده لا يُضيع الدفعة

    const { paymentIntent, error } = await stripe.confirmCardPayment(
      cd.clientSecret,
      { payment_method: ev.paymentMethod.id },
      { handleActions: false }
    );
    if (error) {
      ev.complete('fail');
      if (piId && error.type === 'card_error') walletPiDrop(piId); // رفضٌ صريح من البنك: لم يُسحب شيء
      if (statusMsg) statusMsg.textContent = t('checkoutError');
      return;
    }
    ev.complete('success');
    charged = true;

    let finalIntent = paymentIntent;
    if (finalIntent && finalIntent.status === 'requires_action') {
      const confirmResult = await stripe.confirmCardPayment(cd.clientSecret);
      if (confirmResult.error) {
        if (statusMsg) statusMsg.textContent = t('checkoutError');
        return;
      }
      finalIntent = confirmResult.paymentIntent;
    }

    // v-lock-gpay: التحقّق يُعاد ثلاثًا (كالتقاط PayPal)، وإلّا رسالة صادقة والرقم معلّق يُستكمل عند العودة (claimWallet).
    let v = await walletPiVerify(piId);
    for (let i = 0; v === 'retry' && i < 3; i++) {
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
      v = await walletPiVerify(piId);
    }
    if (v === 'ok') {
      if (statusMsg) { statusMsg.style.color = '#22c55e'; statusMsg.textContent = t('checkoutSuccessMsg'); }
      if (typeof refreshPointsWallet === 'function') refreshPointsWallet();
      setTimeout(closeCheckout, 2500);
    } else if (statusMsg) {
      statusMsg.style.color = '';
      statusMsg.textContent = t('checkoutPaidPending');
    }
  } catch (e) {
    if (!charged) { try { ev.complete('fail'); } catch (e2) { typeof __swallow === 'function' && __swallow(e2, 'app-06-checkout:418'); /* guard-ok */ } }
    if (statusMsg) { statusMsg.style.color = ''; statusMsg.textContent = t(charged ? 'checkoutPaidPending' : 'checkoutError'); }
  } finally {
    if (piId) walletPiBusy.delete(piId);
  }
}

function showWalletUnavailableMsg(){
  const statusMsg = document.getElementById('checkoutStatusMsg');
  if (statusMsg) { statusMsg.style.color = ''; statusMsg.textContent = t('checkoutWalletUnavailable'); }
}

// v-lock-gpay (cli-money-9): الضغط قبل أن ينتهي فحص التوفّر كان يقول «غير متوفر» ويبقى. show() يلزمها ضغطة المستخدم نفسها فلا تُنتظر.
function showWalletPreparingMsg(){
  const statusMsg = document.getElementById('checkoutStatusMsg');
  if (!statusMsg) return;
  const k = 'axLkGpayPreparing', v = t(k);
  statusMsg.style.color = '';
  statusMsg.textContent = v !== k ? v : (lang === 'ar' ? 'جارٍ تجهيز الدفع… اضغط مرّة ثانية بعد لحظة' : 'Getting the payment ready… tap again in a moment');
}

function clickApplePay(){
  if (currentPaymentRequest && currentWalletAvailability && currentWalletAvailability.applePay) {
    currentPaymentRequest.show();
  } else if (walletSetupPending) {
    showWalletPreparingMsg();
  } else {
    showWalletUnavailableMsg();
  }
}
window.clickApplePay = clickApplePay;

function clickGooglePay(){
  if (currentPaymentRequest && currentWalletAvailability && currentWalletAvailability.googlePay) {
    currentPaymentRequest.show();
  } else if (walletSetupPending) {
    showWalletPreparingMsg();
  } else {
    showWalletUnavailableMsg();
  }
}
window.clickGooglePay = clickGooglePay;

// ===== PayPal =====
// v-paypal-honest: إعادة شحن طلب مكتمل لم يُشحن — 'ok' شُحن (أو سبق شحنه)، 'stop' لا فائدة من الإعادة، 'retry' عطل عابر.
async function paypalClaim(orderId){
  const token = authGet('aiapp_auth_token');
  if(!orderId || !token) return 'retry';
  try{
    const r = await fetch('/api/account?action=paypal-order', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ action:'claim', orderId, token }) });
    const d = await r.json().catch(() => ({}));
    if(r.ok && d.credited === true) return 'ok';
    if(r.status === 409 && d.reason === 'not_completed') return 'none'; // v-lock-gpay: لم يُلتقط — لم يُسحب شيء (كـ'stop' لمن لا يميّز)
    if(r.status === 404 || r.status === 409 || (r.ok && /^(not_owner|no_plan|account)$/.test(String(d.reason || '')))) return 'stop';
  }catch(e){ __swallow(e, 'checkout:pp-claim'); }
  return 'retry';
}
async function loadPaypalButtons(){
  const container = document.getElementById('paypalButtonContainer');
  const fallbackBtn = document.getElementById('paypalFallbackBtn');
  if (!container) return;
  /* v-lock-ckui (cli-money-11): تحميلان متداخلان (فتح الدفع ثانيةً أثناء إعادة المحاولة، أو نقرة على احتياطيّ قديم أثناء الفتح)
     كانا يرسمان أزرار PayPal مرّتين ويُظهران الاحتياطيّ ورسالة التعثّر فوقها. كلّ تحميل يأخذ رقمًا، وبعد كلّ انتظار يتوقّف إن جاء
     بعده أحدث؛ والاحتياطيّ يُخفى لحظة البدء (الحالة 'loading') فلا يُنقر احتياطيّ قديم أثناءه. */
  const seq = ++paypalLoadSeq;
  paypalLoadState = 'loading';
  if (fallbackBtn) fallbackBtn.style.display = 'none';
  container.innerHTML = '';
  try {
    const r = await fetch('/api/account?action=paypal-client-id');
    if (seq !== paypalLoadSeq) return;
    if (!r.ok) throw new Error('paypal-client-id ' + r.status); // v-lock-ckui (cli-money-11): عطل الخادم تعثّر تحميل، لا «غير مفعّل»
    const data = await r.json();
    if (seq !== paypalLoadSeq) return;
    if (!data.configured) {
      paypalLoadState = '';
      if (fallbackBtn) fallbackBtn.style.display = 'flex';
      return;
    }
    if (fallbackBtn) fallbackBtn.style.display = 'none';
    if (!paypalSdkLoaded) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(data.clientId)}&currency=USD&intent=capture&disable-funding=card`;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
      paypalSdkLoaded = !!window.paypal; // v-lock-ckui (cli-money-11): سكربت فارغ (حاجب) لا يُحسب محمّلًا، فتعيده المحاولة
    }
    if (seq !== paypalLoadSeq) return;
    if (!window.paypal) throw new Error('paypal-sdk-empty'); // v-lock-ckui (cli-money-11): كان لا يُرسم شيء ولا يظهر الاحتياطيّ
    paypalLoadState = '';
    if (window.paypal) {
      let ppLowerPlan = false; // v-lock-subs (srv-money-4): رفض الأدنى من create يُقال بنصّه لا «حدث خطأ»
      window.paypal.Buttons({
        style: { color: 'blue', shape: 'rect', label: 'paypal', height: 45 },
        createOrder: async () => {
          ppLowerPlan = false;
          const cr = await fetch('/api/account?action=paypal-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'create', plan: checkoutCurrentPlan, token: authGet('aiapp_auth_token') }),
          });
          const cd = await cr.json();
          if (!cr.ok) { ppLowerPlan = cd.code === 'lower_plan'; throw new Error(cd.error || 'error'); }
          return cd.id;
        },
        onApprove: async (data) => {
          const statusMsg = document.getElementById('checkoutStatusMsg');
          // v-lock-gpay (cli-money-5): ردّ الالتقاط قد يضيع بعد أن سحب PayPal المبلغ (شبكة، مهلة الدالّة) — لا يُرمى إلى onError.
          let cap = null, capData = {};
          try {
            cap = await fetch('/api/account?action=paypal-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'capture', orderId: data.orderID, token: authGet('aiapp_auth_token') }),
            });
            capData = await cap.json().catch(() => ({}));
          } catch (e) { __swallow(e, 'checkout:pp-capture'); }
          if (cap && cap.ok && capData.status === 'COMPLETED') {
            /* v-paypal-honest: «تمّ» كانت تظهر بحالة الدفع وحدها ولو فشل الشحن بعد السحب. الآن بالشحن نفسه، ومحاولات
               إعادة على الخادم (claim آمن التكرار)، وإلّا رسالة صادقة ويبقى الطلب معلّقًا يُستكمل عند العودة للتطبيق. */
            let credited = capData.credited === true;
            for (let i = 0; !credited && i < 3; i++) {
              await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
              credited = await paypalClaim(data.orderID) === 'ok';
            }
            if (credited) {
              if (statusMsg) { statusMsg.style.color = '#22c55e'; statusMsg.textContent = t('checkoutSuccessMsg'); }
              if (typeof refreshPointsWallet === 'function') refreshPointsWallet();
              setTimeout(closeCheckout, 2500);
            } else {
              try { localStorage.setItem('aiapp_pp_pending', data.orderID + ':' + Date.now()); } catch(e){ __swallow(e, 'checkout:pp-pending'); }
              if (statusMsg) { statusMsg.style.color = ''; statusMsg.textContent = t('checkoutPaidPending'); }
            }
          } else if (!cap || cap.status >= 500 || cap.ok) {
            /* v-lock-gpay (cli-money-5): لا ردّ، أو عطل بعد طلب الالتقاط، أو حالة غير مكتملة — قد يكون المبلغ سُحب، فـ«حاول مرة أخرى»
               تقود إلى دفع ثانٍ. PayPal نفسه يُسأل (claim آمن التكرار): لم يُلتقط ⇒ الخطأ كما كان؛ لا يُعرف ⇒ معلّق يُستكمل عند العودة. */
            let res = await paypalClaim(data.orderID);
            for (let i = 0; res === 'retry' && i < 2; i++) {
              await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
              res = await paypalClaim(data.orderID);
            }
            if (res === 'ok') {
              if (statusMsg) { statusMsg.style.color = '#22c55e'; statusMsg.textContent = t('checkoutSuccessMsg'); }
              if (typeof refreshPointsWallet === 'function') refreshPointsWallet();
              setTimeout(closeCheckout, 2500);
            } else if (res === 'none') {
              if (statusMsg) { statusMsg.style.color = ''; statusMsg.textContent = capData.error || t('checkoutError'); }
            } else {
              if (res === 'retry') { try { localStorage.setItem('aiapp_pp_pending', data.orderID + ':' + Date.now()); } catch(e){ __swallow(e, 'checkout:pp-pending'); } }
              if (statusMsg) {
                const k = res === 'retry' ? 'axLkGpayPayCheck' : 'checkoutPaidPending', v = t(k);
                statusMsg.style.color = '';
                statusMsg.textContent = v !== k ? v : (lang === 'ar' ? 'نتأكّد من دفعك الآن — لا تدفع مرّة ثانية. إن خُصم المبلغ يُضاف لحسابك تلقائيًّا.' : 'We are confirming your payment — please do not pay again. If the amount was taken, it will be added to your account automatically.');
              }
            }
          } else if (statusMsg) {
            statusMsg.style.color = '';
            statusMsg.textContent = capData.error || t('checkoutError');
          }
        },
        onError: () => {
          const statusMsg = document.getElementById('checkoutStatusMsg');
          if (statusMsg) statusMsg.textContent = t(ppLowerPlan ? 'axLkSubsLowerPlan' : 'checkoutError');
        },
      }).render('#paypalButtonContainer');
    }
  } catch (e) {
    if (seq !== paypalLoadSeq) return; // v-lock-ckui (cli-money-11): تعثّر تحميل قديم لا يُظهر الاحتياطيّ فوق أزرار رسمها الأحدث
    paypalLoadState = 'fail';
    if (fallbackBtn) fallbackBtn.style.display = 'flex';
  }
}

/* v-lock-ckui (cli-money-11): الزرّ الاحتياطيّ يظهر لسببين — PayPal غير مفعّل فعلًا (configured:false)، أو مفعّل وتعثّر تحميله على
   الجهاز (شبكة، حاجب إعلانات، عطل الخادم). الثاني كان يقول «الدفع غير مفعّل من الإدارة بعد» فيظنّ المستخدم أنّ الموقع لا يقبل PayPal.
   الآن يقول «تعذّر التحميل» ويعيد المحاولة مرّة لكلّ نقرة (الزرّ يختفي أثناءها، وأيّ نقرة أثناء تحميل جارٍ — إعادةً كان أو فتحًا — تُتجاهل). */
async function startPaypalCheckout(){
  const statusMsg = document.getElementById('checkoutStatusMsg');
  if (paypalLoadState === 'loading') return;
  if (paypalLoadState === 'fail') {
    const k = 'axLkCkuiPaypalLoadFail', m = t(k);
    const msg = m && m !== k ? m : t('checkoutError');
    if (statusMsg) { statusMsg.style.color = ''; statusMsg.textContent = msg; }
    await loadPaypalButtons(); // تُخفي الاحتياطيّ وتضع 'loading' فورًا، ثمّ '' إن نجحت أو 'fail' إن تعثّرت ثانيةً
    if (paypalLoadState === '' && statusMsg && statusMsg.textContent === msg) statusMsg.textContent = '';
    return;
  }
  if (statusMsg) statusMsg.textContent = t('checkoutNotConfigured');
}
window.startPaypalCheckout = startPaypalCheckout;

// Handle Stripe redirect back (success/cancel) from the "بطاقة" hosted
// Checkout Page.
(function handleCheckoutRedirectResult(){
  try {
    const params = new URLSearchParams(window.location.search);
    const checkoutResult = params.get('checkout');
    if (checkoutResult === 'success' || checkoutResult === 'cancel') {
      const sessionId = params.get('session_id');
      /* v-lock-gpay (cli-money-5): صفحة النجاح بعد دفع مكتمل كانت تقول «حدث خطأ ما، حاول مرة أخرى» إن تعذّر التحقّق (Safari الغلاف
         بلا رمز ⇒ 401، أو شبكة أو 500)، وتمسح aiapp_ck_pending قبل النتيجة — فيدفع المستخدم ثانيةً. الآن تبقى الجلسة معلّقة حتّى يُشحن
         (claim أدناه يكملها، والويب هوك يشحنها من الخادم)، والرسالة «وصلنا دفعك…» لا «حاول مرة أخرى». العلم يمنع claim من تحقّق ثانٍ معًا. */
      const verifying = !!(checkoutResult === 'success' && sessionId);
      if (verifying) {
        window.__ckRedirectVerify = sessionId;
        try { localStorage.setItem('aiapp_ck_pending', sessionId + ':' + Date.now()); } catch(e){ __swallow(e, 'checkout:keep'); }
      }
      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(async () => {
          if (verifying) {
            let vr = null, vd = {};
            try {
              vr = await fetch('/api/account?action=verify-checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'verify-checkout', session_id: sessionId, token: authGet('aiapp_auth_token') }),
              });
              vd = await vr.json().catch(() => ({}));
            } catch (e) { __swallow(e, 'checkout:redirect-verify'); }
            const ok = !!(vr && vr.ok && vd.ok);
            // شُحنت، أو لا فائدة من الإعادة (ليست لهذا الحساب، قديمة، فاسدة) — الويب هوك يشحن صاحبها
            if (ok || (vr && (vr.status === 400 || vr.status === 403 || vr.status === 410))) { try { localStorage.removeItem('aiapp_ck_pending'); } catch(e){ __swallow(e, 'checkout:clear'); } }
            window.__ckRedirectVerify = '';
            alert(ok ? t('checkoutSuccessMsg') : t('checkoutPaidPending'));
            if (ok && typeof refreshPointsWallet === 'function') refreshPointsWallet();
          } else {
            alert(checkoutResult === 'success' ? t('checkoutSuccessMsg') : t('checkoutCancelMsg'));
          }
        }, 300);
      });
      params.delete('checkout');
      params.delete('plan');
      params.delete('session_id');
      const newUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
      window.history.replaceState({}, '', newUrl);
      // نفس السياق أكمل بنفسه — لا حاجة لجسر الآيفون. (v-lock-gpay: صفحة نجاح بجلسة تمسحها بعد الشحن وحده — أعلاه.)
      if (!verifying) { try { localStorage.removeItem('aiapp_ck_pending'); } catch(e){ __swallow(e, 'checkout:clear'); } }
    }
  } catch(e){ __swallow(e, "auth:app-06-checkout#1"); }
})();

/* v-ios-bridge: العودة من دفع اكتمل في ورقة المتصفح المنفصلة (آيفون المثبَّت):
   نتحقق من الجلسة المحفوظة بتوكن التطبيق نفسه — عند كل عودة/تركيز ونبضة كل
   ٥ ثوانٍ لنصف ساعة. غير مدفوعة بعد؟ نبقيها. مدفوعة؟ نقاطك تُضاف وتُبشَّر. */
(function checkoutClaimBridge(){
  function pending(){
    try {
      const raw = localStorage.getItem('aiapp_ck_pending');
      if(!raw) return null;
      const i = raw.lastIndexOf(':');
      const id = raw.slice(0, i), ts = Number(raw.slice(i + 1) || 0);
      if(!id || (Date.now() - ts) > 30 * 60 * 1000){ localStorage.removeItem('aiapp_ck_pending'); return null; }
      return id;
    } catch(e){ return null; }
  }
  let busy = false;
  async function claim(){
    const id = pending();
    if(!id || busy || window.__ckRedirectVerify === id) return; // v-lock-gpay: صفحة النجاح تتحقّق منها الآن
    const token = authGet('aiapp_auth_token');
    if(!token) return;
    busy = true;
    try {
      const r = await fetch('/api/account?action=verify-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify-checkout', session_id: id, token }),
      });
      const d = await r.json().catch(() => ({}));
      if(r.ok && d.ok){
        localStorage.removeItem('aiapp_ck_pending');
        alert(t('checkoutSuccessMsg'));
        if(typeof refreshPointsWallet === 'function') refreshPointsWallet();
      } else if(r.status === 400 || r.status === 403){
        localStorage.removeItem('aiapp_ck_pending'); // جلسة لا تخصنا/فاسدة — لا نلحّ
      }
      // 402 = لم يُدفع بعد — تبقى معلّقة للنبضة التالية.
    } catch(e){ __swallow(e, 'checkout:claim'); }
    busy = false;
  }
  // v-paypal-honest: طلب PayPal سُحب مبلغه ولم يُشحن — يُعاد شحنه عند كلّ عودة للتطبيق حتّى أسبوع.
  let ppBusy = false;
  async function claimPaypal(){
    let raw = null;
    try { raw = localStorage.getItem('aiapp_pp_pending'); } catch(e){ return; }
    if(!raw || ppBusy) return;
    const i = raw.lastIndexOf(':');
    const id = raw.slice(0, i), ts = Number(raw.slice(i + 1) || 0);
    const drop = () => { try { localStorage.removeItem('aiapp_pp_pending'); } catch(e){ __swallow(e, 'checkout:pp-clear'); } };
    if(!id || (Date.now() - ts) > 7 * 86400000){ drop(); return; }
    ppBusy = true;
    const res = await paypalClaim(id);
    ppBusy = false;
    if(res === 'retry') return;
    drop();
    if(res === 'ok'){ alert(t('checkoutSuccessMsg')); if(typeof refreshPointsWallet === 'function') refreshPointsWallet(); }
  }
  // v-lock-gpay (cli-money-1): عمليّة Apple/Google Pay سُحب مبلغها ولم يُؤكَّد شحنها — يُعاد تحقّقها عند كلّ عودة حتّى ٧٢ ساعة.
  let piBusy = false;
  async function claimWallet(){
    if(piBusy) return;
    const list = walletPiList();
    if(!list.length || !authGet('aiapp_auth_token')) return;
    piBusy = true;
    let ok = false;
    for(const x of list){
      if(walletPiBusy.has(x.id)) continue; // نافذة الدفع تتحقّق منها الآن
      walletPiBusy.add(x.id);
      try { if(await walletPiVerify(x.id) === 'ok') ok = true; } finally { walletPiBusy.delete(x.id); }
    }
    piBusy = false;
    if(ok){ alert(t('checkoutSuccessMsg')); if(typeof refreshPointsWallet === 'function') refreshPointsWallet(); }
  }
  window.addEventListener('focus', () => { claim(); claimPaypal(); });
  window.addEventListener('focus', claimWallet);
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible'){ claim(); claimPaypal(); claimWallet(); } });
  const iv = setInterval(() => { if(!pending()){ clearInterval(iv); return; } claim(); }, 5000);
  claim();
  claimPaypal();
  claimWallet();
})();
const btnExportProjectsEl = $('#btnExportProjects');
if(btnExportProjectsEl) btnExportProjectsEl.onclick = exportProjects;
const btnImportProjectsEl = $('#btnImportProjects');
const importProjectsFileEl = $('#importProjectsFile');
if(btnImportProjectsEl && importProjectsFileEl){
  btnImportProjectsEl.onclick = () => importProjectsFileEl.click();
  importProjectsFileEl.onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if(file) importProjectsFromFile(file);
    importProjectsFileEl.value = '';
  };
}
$('#btnSettings').onclick = () => {
  try {
  collapseAllSettingsSections();
  renderStats();
  renderReferral();
  $('#provider').value = localStorage.getItem('aiapp_provider') || (typeof omranDefaultProv === 'function' ? omranDefaultProv() : 'openai'); /* v-grok-first */
  $('#apiKey').value = localStorage.getItem('aiapp_apikey') || '';
  $('#modelName').value = localStorage.getItem('aiapp_model') || 'gpt-4o-mini';
  $('#geminiApiKey').value = localStorage.getItem('aiapp_gemini_apikey') || '';
  $('#geminiModel').value = localStorage.getItem('aiapp_gemini_model') || 'gemini-flash-latest';
  $('#groqApiKey').value = localStorage.getItem('aiapp_groq_apikey') || '';
  $('#groqModel').value = localStorage.getItem('aiapp_groq_model') || 'openai/gpt-oss-120b'; /* v-free-models: llama-3.3-70b تقاعد عند Groq */
  $('#claudeApiKey').value = localStorage.getItem('aiapp_claude_apikey') || '';
  $('#claudeModel').value = localStorage.getItem('aiapp_claude_model') || 'claude-sonnet-5';
  $('#openrouterApiKey').value = localStorage.getItem('aiapp_openrouter_apikey') || '';
  $('#openrouterModel').value = localStorage.getItem('aiapp_openrouter_model') || 'openai/gpt-5.6-terra';
  $('#perplexityApiKey').value = localStorage.getItem('aiapp_perplexity_apikey') || '';
  $('#perplexityModel').value = localStorage.getItem('aiapp_perplexity_model') || 'sonar';
  $('#mistralApiKey').value = localStorage.getItem('aiapp_mistral_apikey') || '';
  $('#mistralModel').value = localStorage.getItem('aiapp_mistral_model') || 'mistral-small-latest';
  $('#deepseekApiKey').value = localStorage.getItem('aiapp_deepseek_apikey') || '';
  $('#deepseekModel').value = localStorage.getItem('aiapp_deepseek_model') || 'deepseek-flash';
  $('#cohereApiKey').value = localStorage.getItem('aiapp_cohere_apikey') || '';
  // 'command-r-plus' was retired by Cohere on 2025-09-15; if a visitor's
  // browser still has it saved from before, silently upgrade it so requests
  // don't fail with a 404 model-not-found error.
  {
    const savedCohereModel = localStorage.getItem('aiapp_cohere_model');
    $('#cohereModel').value = normalizeCohereModel(savedCohereModel);
  }
  $('#chkIncludeOpenAI').checked = localStorage.getItem('aiapp_include_openai') !== 'false';
  $('#chkIncludeGemini').checked = localStorage.getItem('aiapp_include_gemini') !== 'false';
  $('#chkIncludeGroq').checked = localStorage.getItem('aiapp_include_groq') !== 'false';
  $('#chkIncludeClaude').checked = localStorage.getItem('aiapp_include_claude') !== 'false';
  $('#chkIncludeOpenRouter').checked = localStorage.getItem('aiapp_include_openrouter') !== 'false';
  $('#chkIncludePerplexity').checked = localStorage.getItem('aiapp_include_perplexity') !== 'false';
  $('#chkIncludeMistral').checked = localStorage.getItem('aiapp_include_mistral') !== 'false';
  $('#chkIncludeDeepSeek').checked = localStorage.getItem('aiapp_include_deepseek') !== 'false';
  $('#chkIncludeCohere').checked = localStorage.getItem('aiapp_include_cohere') !== 'false';
  try { setVoiceGenderUI(localStorage.getItem('aiapp_voice_gender') || 'female'); } catch(e) { console.error(e); }
  try { syncAutoRenewUI(); } catch(e) { console.error(e); }
  try { if (window.omranApplyFontTuner) window.omranApplyFontTuner(); } catch(e) { console.error(e); } // v-font-tuner: الأسماء بلغة الواجهة
  try { setVoiceSpeedUI(typeof mahaReadVoiceSpeed === 'function' ? mahaReadVoiceSpeed() : 'normal'); } catch(e) { console.error(e); }
  try { setVoiceDialectUI(ttsDialectSetting()); } catch(e) { console.error(e); } // v-reply-dialect
  try { loadThemeToForm(); } catch(e) { console.error(e); }
  try { populateVoicePicker(); } catch(e) { console.error(e); }
  } catch(e) { console.error('settings populate error', e); }
  try { renderSettingsNavList(); showSettingsHome(); } catch(e) { console.error(e); }
  try { if (window.updateVersionLabel) window.updateVersionLabel(); } catch(e){ __swallow(e, "misc:app-06-checkout#2"); }
  openDialogSafe(settingsDialog);
};
if($('#btnResetColors')) $('#btnResetColors').onclick = () => {
  localStorage.removeItem('aiapp_theme');
  localStorage.removeItem('aiapp_provider_colors');
  const row = $('#colorPresetsRow');
  if(row) row.innerHTML = '';
  try { loadThemeToForm(); } catch(e) { console.error(e); }
  applyTheme();
  renderMessages();
};
$('#fetchClaudeModelsBtn').onclick = async () => {
  const apiKey = $('#claudeApiKey').value.trim();
  const listEl = $('#claudeModelList');
  const btn = $('#fetchClaudeModelsBtn');
  if(!apiKey){ alert(t('fetchModelsFail')); return; }
  btn.disabled = true;
  const originalText = btn.textContent;
  btn.textContent = '...';
  try {
    const res = await fetch('https://api.anthropic.com/v1/models?limit=1000', {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
    });
    if(!res.ok){ alert(t('fetchModelsFail')); return; }
    const data = await res.json();
    const models = (data.data || []).map(m => m.id);
    if(!models.length){ alert(t('fetchModelsEmpty')); return; }
    listEl.innerHTML = '<option value="">-- ' + t('fetchModelsBtn') + ' --</option>' + models.map(id => `<option value="${id}">${id}</option>`).join('');
    listEl.style.display = 'block';
    listEl.onchange = () => { if(listEl.value) $('#claudeModel').value = listEl.value; };
  } catch(e) {
    alert(t('fetchModelsFail'));
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
};
/* ===== Calendar & World Clock ===== */
const CLOCK_TIMEZONES = [
  {tz:'Etc/GMT', ar:'غرينتش (GMT)', en:'Greenwich (GMT)'},
  {tz:'Asia/Riyadh', ar:'السعودية - الرياض/مكة', en:'Saudi Arabia - Riyadh/Makkah'},
  {tz:'Asia/Dubai', ar:'الإمارات - دبي/أبوظبي', en:'UAE - Dubai/Abu Dhabi'},
  {tz:'Asia/Kuwait', ar:'الكويت', en:'Kuwait'},
  {tz:'Asia/Qatar', ar:'قطر - الدوحة', en:'Qatar - Doha'},
  {tz:'Asia/Bahrain', ar:'البحرين', en:'Bahrain'},
  {tz:'Asia/Muscat', ar:'عُمان - مسقط', en:'Oman - Muscat'},
  {tz:'Africa/Cairo', ar:'مصر - القاهرة', en:'Egypt - Cairo'},
  {tz:'Asia/Amman', ar:'الأردن - عمّان', en:'Jordan - Amman'},
  {tz:'Asia/Beirut', ar:'لبنان - بيروت', en:'Lebanon - Beirut'},
  {tz:'Asia/Damascus', ar:'سوريا - دمشق', en:'Syria - Damascus'},
  {tz:'Asia/Baghdad', ar:'العراق - بغداد', en:'Iraq - Baghdad'},
  {tz:'Asia/Gaza', ar:'فلسطين - غزة', en:'Palestine - Gaza'},
  {tz:'Asia/Aden', ar:'اليمن - عدن', en:'Yemen - Aden'},
  {tz:'Africa/Khartoum', ar:'السودان - الخرطوم', en:'Sudan - Khartoum'},
  {tz:'Africa/Tripoli', ar:'ليبيا - طرابلس', en:'Libya - Tripoli'},
  {tz:'Africa/Tunis', ar:'تونس', en:'Tunisia'},
  {tz:'Africa/Algiers', ar:'الجزائر', en:'Algeria'},
  {tz:'Africa/Casablanca', ar:'المغرب - الرباط', en:'Morocco - Rabat'},
  {tz:'Europe/London', ar:'بريطانيا - لندن', en:'UK - London'},
  {tz:'Europe/Paris', ar:'فرنسا - باريس', en:'France - Paris'},
  {tz:'Europe/Berlin', ar:'ألمانيا - برلين', en:'Germany - Berlin'},
  {tz:'Europe/Madrid', ar:'إسبانيا - مدريد', en:'Spain - Madrid'},
  {tz:'Europe/Rome', ar:'إيطاليا - روما', en:'Italy - Rome'},
  {tz:'Europe/Istanbul', ar:'تركيا - إسطنبول', en:'Turkey - Istanbul'},
  {tz:'Europe/Moscow', ar:'روسيا - موسكو', en:'Russia - Moscow'},
  {tz:'America/New_York', ar:'أمريكا - نيويورك', en:'USA - New York'},
  {tz:'America/Chicago', ar:'أمريكا - شيكاغو', en:'USA - Chicago'},
  {tz:'America/Los_Angeles', ar:'أمريكا - لوس أنجلوس', en:'USA - Los Angeles'},
  {tz:'America/Toronto', ar:'كندا - تورنتو', en:'Canada - Toronto'},
  {tz:'America/Sao_Paulo', ar:'البرازيل - ساو باولو', en:'Brazil - Sao Paulo'},
  {tz:'Asia/Tokyo', ar:'اليابان - طوكيو', en:'Japan - Tokyo'},
  {tz:'Asia/Shanghai', ar:'الصين - بكين/شنغهاي', en:'China - Beijing/Shanghai'},
  {tz:'Asia/Seoul', ar:'كوريا الجنوبية - سيول', en:'South Korea - Seoul'},
  {tz:'Asia/Kolkata', ar:'الهند - نيودلهي', en:'India - New Delhi'},
  {tz:'Asia/Karachi', ar:'باكستان - كراتشي', en:'Pakistan - Karachi'},
  {tz:'Asia/Dhaka', ar:'بنغلاديش - دكا', en:'Bangladesh - Dhaka'},
  {tz:'Asia/Jakarta', ar:'إندونيسيا - جاكرتا', en:'Indonesia - Jakarta'},
  {tz:'Asia/Kuala_Lumpur', ar:'ماليزيا - كوالالمبور', en:'Malaysia - Kuala Lumpur'},
  {tz:'Australia/Sydney', ar:'أستراليا - سيدني', en:'Australia - Sydney'},
  {tz:'Pacific/Auckland', ar:'نيوزيلندا - أوكلاند', en:'New Zealand - Auckland'},
];
const CLOCK_WORLD_STRIP = ['Asia/Riyadh','Asia/Dubai','Europe/London','America/New_York','Asia/Tokyo'];
let clockIntervalId = null;

function clockGmtOffset(tz){
  try {
    const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' });
    const part = dtf.formatToParts(new Date()).find(p => p.type === 'timeZoneName');
    return part ? part.value.replace('GMT','GMT ') : '';
  } catch(e) { return ''; }
}

/* v-i18n-14 (المالك ١٤ نوفمبر: «افحص التطبيق كامل عن اللغات 14»): الساعة كانت عربيّة أو إنجليزيّة فقط — التاريخ «Saturday, November 14»
   وأسماء المدن بالإنجليزيّة في اللغات الاثنتي عشرة. الآن التاريخ والوقت بلغة الواجهة، والمدن عبر __bT (القاموس __BI). الأرقام لاتينيّة كما كانت. */
function clockLocale(cal){
  const L = (typeof lang !== 'undefined' && lang) || 'ar';
  const base = L === 'ar' ? 'ar-SA' : (({ zh:'zh-CN', fil:'fil-PH' })[L] || L);
  return base + '-u-' + (cal ? 'ca-islamic-umalqura-' : '') + 'nu-latn';
}
function clockCityName(z){ return (typeof window.__bT === 'function') ? window.__bT(z.ar, z.en) : (lang === 'ar' ? z.ar : z.en); }
function clockFormatTime(tz){
  try {
    return new Intl.DateTimeFormat(clockLocale(), {
      timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
    }).format(new Date());
  } catch(e) { return '--:--:--'; }
}

function populateClockTZSelect(){
  const sel = $('#clockTZSelect');
  if (!sel) return;
  const saved = localStorage.getItem('aiapp_clock_tz');
  sel.innerHTML = CLOCK_TIMEZONES.map(z => `<option value="${z.tz}">${clockCityName(z)}</option>`).join('');
  const guess = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (saved && CLOCK_TIMEZONES.some(z => z.tz === saved)) sel.value = saved;
  else if (CLOCK_TIMEZONES.some(z => z.tz === guess)) sel.value = guess;
  else sel.value = 'Asia/Riyadh';
}

// v-perf-idle-timers: #btnClock (الحاوية) مخفيّة بلا أيّ كود يُظهرها — كان هذا يبني
// Intl.DateTimeFormat جديدًا ويكتب في DOM كلّ ثانية للأبد لعنصر لا يراه أحد إطلاقًا. الآن
// يبدأ فقط لو ظهر العنصر فعلًا (احتياط لتفعيل مستقبليّ)، ويتوقّف تلقائيًّا لو اختفى مجدَّدًا.
const __headerClockFmt = { ar: new Intl.DateTimeFormat('ar-SA-u-nu-latn', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
  en: new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }) };
function updateHeaderClock(){
  const el = $('#headerClockTime');
  if (!el) return;
  el.textContent = (lang === 'ar' ? __headerClockFmt.ar : __headerClockFmt.en).format(new Date());
}
let __headerClockTimer = null;
function __headerClockSync(){
  const btn = $('#btnClock');
  const visible = !!btn && getComputedStyle(btn).display !== 'none';
  if (visible && !__headerClockTimer) { updateHeaderClock(); __headerClockTimer = setInterval(updateHeaderClock, 1000); }
  else if (!visible && __headerClockTimer) { clearInterval(__headerClockTimer); __headerClockTimer = null; }
}
__headerClockSync();
try {
  const __btnClockEl = $('#btnClock');
  if (__btnClockEl) new MutationObserver(__headerClockSync).observe(__btnClockEl, { attributes: true, attributeFilter: ['style', 'class'] });
} catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:837'); /* guard-ok — المراقب تحسين؛ العنصر مخفيّ افتراضيًّا فلا ضرر بغيابه */ }

function renderClockWorldStrip(){
  const box = $('#clockWorldStrip');
  if (!box) return;
  box.innerHTML = CLOCK_WORLD_STRIP.map(tz => {
    const meta = CLOCK_TIMEZONES.find(z => z.tz === tz);
    const label = meta ? clockCityName(meta) : tz;
    return `<div class="clockStripRow" data-tz="${tz}" style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; border-radius:10px; background:var(--bg); border:1px solid var(--border);">
      <span style="font-size:13px; font-weight:500;">${label}</span>
      <span class="clockStripTime" style="font-size:15px; font-weight:700; direction:ltr;">--:--:--</span>
    </div>`;
  }).join('');
}

function updateClockDialog(){
  const now = new Date();
  const gEl = $('#clockGregorianTime');
  const gdEl = $('#clockGregorianDate');
  const hEl = $('#clockHijriDate');
  if (gEl) gEl.textContent = clockFormatTime(Intl.DateTimeFormat().resolvedOptions().timeZone);
  if (gdEl) {
    gdEl.textContent = new Intl.DateTimeFormat(clockLocale(), {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    }).format(now);
  }
  if (hEl) {
    try {
      const hijriStr = new Intl.DateTimeFormat(clockLocale(true), {
        year: 'numeric', month: 'long', day: 'numeric',
      }).format(now);
      hEl.textContent = '🕌 ' + hijriStr;
    } catch(e) { hEl.textContent = '🕌 —'; }
  }
  const sel = $('#clockTZSelect');
  if (sel && sel.value) {
    const selTimeEl = $('#clockSelectedTime');
    const selMetaEl = $('#clockSelectedMeta');
    if (selTimeEl) selTimeEl.textContent = clockFormatTime(sel.value);
    if (selMetaEl) selMetaEl.textContent = clockGmtOffset(sel.value);
  }
  document.querySelectorAll('.clockStripRow').forEach(row => {
    const tz = row.getAttribute('data-tz');
    const timeEl = row.querySelector('.clockStripTime');
    if (timeEl) timeEl.textContent = clockFormatTime(tz) + '  ' + clockGmtOffset(tz);
  });
}

$('#btnClock').onclick = () => {
  populateClockTZSelect();
  renderClockWorldStrip();
  updateClockDialog();
  if (clockIntervalId) clearInterval(clockIntervalId);
  clockIntervalId = setInterval(updateClockDialog, 1000);
  openDialogSafe($('#clockDialog'));
};
$('#clockTZSelect').onchange = updateClockDialog;
$('#btnCloseClock').onclick = () => {
  closeDialogSafe($('#clockDialog'));
  if (clockIntervalId) { clearInterval(clockIntervalId); clockIntervalId = null; }
};
$('#btnSaveClock').onclick = () => {
  const sel = $('#clockTZSelect');
  if (sel && sel.value) localStorage.setItem('aiapp_clock_tz', sel.value);
  closeDialogSafe($('#clockDialog'));
  if (clockIntervalId) { clearInterval(clockIntervalId); clockIntervalId = null; }
};

$('#btnCancelSettings').onclick = () => closeDialogSafe(settingsDialog);
/* v-settings-sheet (طلب عمران): زرا حفظ/إلغاء أُخفيا — الحفظ صار تلقائيًا
   عند إغلاق النافذة، والسحب لأسفل من أعلى المحتوى يغلقها كورقة جوال. */
const saveSettingsNow = () => {
  /* v-prov-order: قائمة الإعدادات فيها أربعة مزوّدين فقط؛ مزوّد اختاره المالك من السهم (Kimi، DeepSeek، OpenRouter…) لا يُطابق
     خيارًا فتكون القيمة فارغة — وكان إغلاق الإعدادات يكتبها فيرجع الاختيار إلى GPT. القيمة الفارغة لا تمسح الاختيار. */
  if ($('#provider').value) localStorage.setItem('aiapp_provider', $('#provider').value);
  localStorage.setItem('aiapp_apikey', $('#apiKey').value.trim());
  localStorage.setItem('aiapp_model', $('#modelName').value.trim() || 'gpt-4o-mini');
  localStorage.setItem('aiapp_gemini_apikey', $('#geminiApiKey').value.trim());
  localStorage.setItem('aiapp_gemini_model', $('#geminiModel').value.trim() || 'gemini-flash-latest');
  localStorage.setItem('aiapp_groq_apikey', $('#groqApiKey').value.trim());
  localStorage.setItem('aiapp_groq_model', $('#groqModel').value.trim() || 'openai/gpt-oss-120b');
  localStorage.setItem('aiapp_claude_apikey', $('#claudeApiKey').value.trim());
  if (!(typeof omranOwnerUi === 'function' && omranOwnerUi())) localStorage.setItem('aiapp_claude_model', $('#claudeModel').value.trim() || 'claude-sonnet-5'); // v-owner-claude-all: اختيار المالك من المنتقي — إغلاق الإعدادات كان يكتب Sonnet 5 فوق افتراضيّه (Opus 5.5)
  localStorage.setItem('aiapp_openrouter_apikey', $('#openrouterApiKey').value.trim());
  (() => {
    const sel = $('#openrouterModelSelect');
    const finalModel = (sel.value === '__custom__') ? ($('#openrouterModel').value.trim() || 'openai/gpt-5.6-terra') : sel.value;
    if (typeof omranOwnerUi === 'function' && omranOwnerUi()) return; // v-owner-solo: اختيار المالك من قائمة المزوّدين لا من حقل لم يُهيّأ
    localStorage.setItem('aiapp_openrouter_model', finalModel);
  })();
  localStorage.setItem('aiapp_perplexity_apikey', $('#perplexityApiKey').value.trim());
  localStorage.setItem('aiapp_perplexity_model', $('#perplexityModel').value.trim() || 'sonar');
  localStorage.setItem('aiapp_mistral_apikey', $('#mistralApiKey').value.trim());
  localStorage.setItem('aiapp_mistral_model', $('#mistralModel').value.trim() || 'mistral-small-latest');
  localStorage.setItem('aiapp_deepseek_apikey', $('#deepseekApiKey').value.trim());
  localStorage.setItem('aiapp_deepseek_model', $('#deepseekModel').value.trim() || 'deepseek-flash');
  localStorage.setItem('aiapp_cohere_apikey', $('#cohereApiKey').value.trim());
  { const __cs = localStorage.getItem('aiapp_cohere_model') || '', __cv = normalizeCohereModel($('#cohereModel').value); if(__cv !== normalizeCohereModel(__cs)) localStorage.setItem('aiapp_cohere_model', __cv); } // v-cohere-prefix: حقل لم يُغيَّر لا يمحو بادئة اختيار القائمة
  localStorage.setItem('aiapp_include_openai', $('#chkIncludeOpenAI').checked ? 'true' : 'false');
  localStorage.setItem('aiapp_include_gemini', $('#chkIncludeGemini').checked ? 'true' : 'false');
  localStorage.setItem('aiapp_include_groq', $('#chkIncludeGroq').checked ? 'true' : 'false');
  localStorage.setItem('aiapp_include_claude', $('#chkIncludeClaude').checked ? 'true' : 'false');
  localStorage.setItem('aiapp_include_openrouter', $('#chkIncludeOpenRouter').checked ? 'true' : 'false');
  localStorage.setItem('aiapp_include_perplexity', $('#chkIncludePerplexity').checked ? 'true' : 'false');
  localStorage.setItem('aiapp_include_mistral', $('#chkIncludeMistral').checked ? 'true' : 'false');
  localStorage.setItem('aiapp_include_deepseek', $('#chkIncludeDeepSeek').checked ? 'true' : 'false');
  localStorage.setItem('aiapp_include_cohere', $('#chkIncludeCohere').checked ? 'true' : 'false');
  saveThemeFromForm();
};
$('#btnSaveSettings').onclick = () => { saveSettingsNow(); closeDialogSafe(settingsDialog); };
/* الحفظ التلقائي: أي إغلاق (سحب، ✕، ESC، رجوع) يحفظ أولًا */
settingsDialog.addEventListener('close', () => { try{ saveSettingsNow(); }catch(e){ __swallow(e, 'settings:autosave'); } });
/* v-drawer-drag (طلب عمران — نفس ChatGPT): الدرج يتبع الإصبع أثناء السحب؛
   فلته قبل ثلث العرض يرجع لمكانه بحركة، وبعده (أو بسحبة سريعة) ينزلق
   خارج الشاشة ويغلق. التمرير الرأسي داخل المحتوى لا يتأثر. */
(function(){
  let t0 = null, dragging = false, w = 0;
  const setX = (x, anim) => {
    settingsDialog.style.transition = anim ? 'transform .18s ease-out' : 'none';
    settingsDialog.style.transform = x ? ('translateX(' + x + 'px)') : '';
  };
  settingsDialog.addEventListener('touchstart', (e) => {
    if(e.touches.length !== 1){ t0 = null; return; }
    t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, ts: Date.now() };
    dragging = false;
    w = settingsDialog.getBoundingClientRect().width || 300;
  }, { passive: true });
  settingsDialog.addEventListener('touchmove', (e) => {
    if(!t0) return;
    const dx = e.touches[0].clientX - t0.x;   /* موجب = نحو حافة الدرج اليمنى */
    const dy = e.touches[0].clientY - t0.y;
    if(!dragging){
      if(Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.4) return; /* تمرير رأسي */
      if(dx <= 0){ t0 = null; return; }
      dragging = true;
    }
    setX(Math.max(0, dx), false);
  }, { passive: true });
  const finish = (e) => {
    if(!t0) return;
    const wasDragging = dragging;
    const dx = (wasDragging && e.changedTouches && e.changedTouches[0]) ? (e.changedTouches[0].clientX - t0.x) : 0;
    const dt = Date.now() - t0.ts;
    t0 = null; dragging = false;
    if(!wasDragging) return;
    if(dx > w * 0.35 || (dt < 300 && dx > 70)){
      setX(w + 40, true);
      setTimeout(() => { setX(0, false); closeDialogSafe(settingsDialog); }, 190);
    } else {
      setX(0, true);
      setTimeout(() => { settingsDialog.style.transition = 'none'; }, 220);
    }
  };
  settingsDialog.addEventListener('touchend', finish, { passive: true });
  settingsDialog.addEventListener('touchcancel', finish, { passive: true });
  /* v-settings-grab: النقر على المقبض يغلق أيضًا (مفيد للكمبيوتر) */
  const grab = document.getElementById('settingsGrab');
  if(grab) grab.addEventListener('click', () => closeDialogSafe(settingsDialog));
  /* v-settings-outside (فكرة عمران): الورقة أصغر من الشاشة — النقر على
     المساحة الفاضية (الـbackdrop) يغلقها ويرجعك */
  settingsDialog.addEventListener('click', (e) => {
    if(e.target !== settingsDialog) return;
    const r = settingsDialog.getBoundingClientRect();
    if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom){
      closeDialogSafe(settingsDialog);
    }
  });
})();

// Allow manually editing the generated code directly in the code panel:
// typing here now updates the project's stored code, saves it, and live-refreshes
// the preview (HTML) or re-runs it (Python), instead of being a read-only view.
let codeEditDebounce = null;
codeEl.addEventListener('input', () => {
  let cur = getCurrent();
  if(!cur){
    // No project exists yet: create one on-the-fly so typed code isn't lost.
    cur = { id: Date.now().toString(), title: 'مشروعي', code: '', codeType: 'html', messages: [] };
    state.projects.push(cur);
    state.currentId = cur.id;
    emptyState.style.display = 'none';
    previewFrame.style.display = 'block';
  }
  cur.code = codeEl.value;
  clearTimeout(codeEditDebounce);
  codeEditDebounce = setTimeout(() => {
    saveState();
    if(cur.codeType === 'python'){
      $('#pyOutput').textContent = '';
      $('#pyStatus').textContent = '';
      runPythonCode(cur.code);
    } else {
      previewFrame._lastSrc = cur.code; previewFrame._imageView = false;
      omranSetPreview(previewFrame, cur.code);
    }
  }, 500);
});

// ▶️ Run pasted/edited code immediately and jump to preview
$('#btnRunCode').onclick = () => {
  const src = codeEl.value.trim();
  if(!src) return;
  let cur = getCurrent();
  const looksPy = !/^\s*</.test(src) && /(^|\n)\s*(import |def |print\()/.test(src);
  if(!cur){
    cur = { id: Date.now().toString(), title: 'مشروعي', code: '', codeType: looksPy ? 'python' : 'html', messages: [] };
    state.projects.push(cur);
    state.currentId = cur.id;
  }
  cur.code = codeEl.value;
  cur.codeType = looksPy ? 'python' : 'html';
  saveState();
  renderHistory();
  renderCodeAndPreview();
  if(cur.codeType === 'python'){
    $('#pyOutput').textContent = '';
    $('#pyStatus').textContent = '';
    runPythonCode(cur.code);
  } else {
    previewFrame._lastSrc = cur.code; previewFrame._imageView = false;
    omranSetPreview(previewFrame, cur.code);
  }
  switchWorkTab('preview');
};

$('#btnUploadCode').onclick = () => {
  $('#codeUploadInput').click();
};
$('#codeUploadInput').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    let cur = getCurrent();
    const isPy = /\.py$/i.test(file.name);
    if(!cur){
      // No active project yet: create one from the uploaded file.
      cur = { id: Date.now().toString(), title: file.name.replace(/\.[^.]+$/, ''), code: '', codeType: isPy ? 'python' : 'html', messages: [] };
      state.projects.push(cur);
      state.currentId = cur.id;
    }
    cur.code = reader.result;
    cur.codeType = isPy ? 'python' : 'html';
    saveState();
    renderHistory();
    renderCodeAndPreview();
  };
  reader.readAsText(file);
  e.target.value = '';
});

(() => {
  const btn = $('#btnCopyCode');
  const copyIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
  const checkIconSVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  btn.innerHTML = copyIconSVG;
  btn.style.background = 'rgba(255,255,255,0.06)';
  btn.style.border = '1px solid var(--border,rgba(255,255,255,.12))';
  btn.style.color = 'var(--muted,#98a0b3)';
  btn.style.opacity = '1';
  btn.onmouseenter = () => { btn.style.color = 'var(--accent2,#00e0b8)'; btn.style.background = 'rgba(255,255,255,0.12)'; };
  btn.onmouseleave = () => { btn.style.color = 'var(--muted,#98a0b3)'; btn.style.background = 'rgba(255,255,255,0.06)'; };
  btn.onclick = async () => {
    const cur = getCurrent();
    const codeToCopy = (cur && cur.code) ? cur.code : codeEl.value;
    if(!codeToCopy){ return; }
    try{
      await navigator.clipboard.writeText(codeToCopy);
    }catch(e){
      codeEl.select();
      document.execCommand('copy');
    }
    btn.innerHTML = checkIconSVG;
    setTimeout(() => { btn.innerHTML = copyIconSVG; }, 1500);
  };
})();

/* v-files-dl-mobile (بلاغ المالك «الملف ما يتحمّل في الآيفون»): a.download للـblob لا يعمل
   على iOS Safari (يفتح تبويبًا أو لا شيء). على الجوّال نستخدم مشاركة الملف (navigator.share)
   فيظهر «حفظ في الملفات»؛ على الحاسوب يبقى التنزيل المباشر. */
async function omranSaveOrShareFile(blob, fname){
  /* v-dl-unified (فحص المالك ٩ نوفمبر «كل ملفات التحميل»): مسار الحفظ الموحّد أوّلًا (app-05 omranSaveBlob) — جسر التطبيق، ثمّ مشاركة
     الهاتف، وإن رُفضت (ZIP ينتظر تحميل مكتبته من الشبكة فتنتهي «لمسة المستخدم» في الآيفون) رابط خادم بورقة «الملف جاهز» بلمسة جديدة.
     كان السقوط هنا على رابط blob الذي لا ينزّله الآيفون ولا الغلاف — «ما يطلع شي». والجهاز من نوعه لا من عرض النافذة (mobile-ui). */
  if(typeof omranSaveBlob === 'function') return omranSaveBlob(blob, fname);
  const isMobile = document.documentElement.classList.contains('mobile-ui') && !(typeof omranDesktopApp === 'function' && omranDesktopApp()); /* v-desktop-app: تطبيق ويندوز في نافذة ضيّقة يبقى حاسوبًا — لا لوحة النظام */
  if(isMobile){
    try{
      const file = new File([blob], fname, { type: blob.type || 'application/octet-stream' });
      if(navigator.canShare && navigator.canShare({ files: [file] })){
        await navigator.share({ files: [file] });
        return;
      }
    }catch(e){ if(e && e.name === 'AbortError') return; /* غير الإلغاء: ننزّل عاديًّا أدناه */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fname; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
window.omranSaveOrShareFile = omranSaveOrShareFile;

$('#btnDownload').onclick = async () => {
  const cur = getCurrent();
  if(!cur || !cur.code){ alert(t('noCodeToDownload')); return; }
  const isPy = cur.codeType === 'python';
  const blob = new Blob([cur.code], {type: isPy ? 'text/x-python' : 'text/html'});
  await omranSaveOrShareFile(blob, (cur.title || 'app') + (isPy ? '.py' : '.html'));
};

// 📦 تصدير المشروع كملف ZIP جاهز للنشر (index.html + README)
$('#btnExportZip').onclick = async () => {
  const cur = getCurrent();
  if(!cur || !cur.code){ alert(t('noCodeToDownload')); return; }
  try{
    if(!window.JSZip){
      await new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
        s.onload = res; s.onerror = rej;
        document.head.appendChild(s);
      });
    }
    const zip = new JSZip();
    const isPy = cur.codeType === 'python';
    zip.file(isPy ? 'main.py' : 'index.html', cur.code);
    zip.file('README.md', '# ' + (cur.title || 'App') + '\n\nBuilt with om ai — https://omran-ai-builder.vercel.app\n\n' + (isPy ? 'Run: `python main.py`' : 'Open `index.html` in a browser, or deploy the folder to Vercel/Netlify.'));
    const blob = await zip.generateAsync({ type: 'blob' });
    await omranSaveOrShareFile(blob, (cur.title || 'app') + '.zip');
  }catch(e){
    console.error('zip export error', e);
    alert('⚠️ ' + (e.message || e));
  }
};

$('#btnRunPython').onclick = () => {
  const cur = getCurrent();
  if(cur && cur.code) runPythonCode(cur.code);
};

// 🔁 التصحيح الذاتي: يشغّل الكود المولّد في iframe مخفي معزول، يلتقط أخطاء
// JavaScript وقت التشغيل، ويطلب من الذكاء إصلاحها قبل عرض النتيجة للمستخدم.
// 📋 تقسيم المهام: يقسم الطلبات الكبيرة إلى خطوات ويتابع إنجازها
const TASK_I18N = {
  ar: { title: '📋 خطة العمل', planning: '📋 جاري تقسيم المهمة إلى خطوات...', verifying: '🔎 جاري التحقق من اكتمال كل الخطوات...', refining: '🧩 جاري إكمال الخطوات الناقصة...' },
  en: { title: '📋 Work plan', planning: '📋 Breaking the task into steps...', verifying: '🔎 Verifying all steps are complete...', refining: '🧩 Completing the missing steps...' },
  fr: { title: '📋 Plan de travail', planning: '📋 Découpage de la tâche en étapes...', verifying: '🔎 Vérification que toutes les étapes sont terminées...', refining: '🧩 Finalisation des étapes manquantes...' },
  hi: { title: '📋 कार्य योजना', planning: '📋 कार्य को चरणों में बाँटा जा रहा है...', verifying: '🔎 सभी चरणों की जाँच हो रही है...', refining: '🧩 बचे हुए चरण पूरे किए जा रहे हैं...' },
  ur: { title: '📋 ورک پلان', planning: '📋 کام کو مراحل میں تقسیم کیا جا رہا ہے...', verifying: '🔎 تمام مراحل کی تصدیق ہو رہی ہے...', refining: '🧩 باقی مراحل مکمل کیے جا رہے ہیں...' },
  bn: { title: '📋 কাজের পরিকল্পনা', planning: '📋 কাজটি ধাপে ভাগ করা হচ্ছে...', verifying: '🔎 সব ধাপ সম্পূর্ণ কিনা যাচাই হচ্ছে...', refining: '🧩 বাকি ধাপগুলো সম্পন্ন করা হচ্ছে...' },
  ne: { title: '📋 कार्य योजना', planning: '📋 कामलाई चरणहरूमा विभाजन गरिँदै...', verifying: '🔎 सबै चरणहरू पूरा भए/नभएको जाँच गरिँदै...', refining: '🧩 बाँकी चरणहरू पूरा गरिँदै...' },
  id: { title: '📋 Rencana kerja', planning: '📋 Membagi tugas menjadi langkah-langkah...', verifying: '🔎 Memeriksa semua langkah sudah selesai...', refining: '🧩 Menyelesaikan langkah yang belum selesai...' },
  fil: { title: '📋 Plano ng trabaho', planning: '📋 Hinahati ang gawain sa mga hakbang...', verifying: '🔎 Sinusuri kung kumpleto ang lahat ng hakbang...', refining: '🧩 Kinukumpleto ang mga natitirang hakbang...' },
  tr: { title: '📋 Çalışma planı', planning: '📋 Görev adımlara bölünüyor...', verifying: '🔎 Tüm adımların tamamlandığı doğrulanıyor...', refining: '🧩 Eksik adımlar tamamlanıyor...' },
  zh: { title: '📋 工作计划', planning: '📋 正在将任务拆分为步骤...', verifying: '🔎 正在检查所有步骤是否完成...', refining: '🧩 正在补全缺失的步骤...' },
  ru: { title: '📋 План работы', planning: '📋 Разбиваем задачу на шаги...', verifying: '🔎 Проверяем, что все шаги выполнены...', refining: '🧩 Завершаем недостающие шаги...' },
  es: { title: '📋 Plan de trabajo', planning: '📋 Dividiendo la tarea en pasos...', verifying: '🔎 Verificando que todos los pasos estén completos...', refining: '🧩 Completando los pasos faltantes...' },
  ml: { title: '📋 വർക്ക് പ്ലാൻ', planning: '📋 ടാസ്ക് ഘട്ടങ്ങളായി വിഭജിക്കുന്നു...', verifying: '🔎 എല്ലാ ഘട്ടങ്ങളും പൂർത്തിയായോ എന്ന് പരിശോധിക്കുന്നു...', refining: '🧩 ബാക്കിയുള്ള ഘട്ടങ്ങൾ പൂർത്തിയാക്കുന്നു...' }
};
function taskTxt(key){
  const l = localStorage.getItem('aiapp_lang') || 'ar';
  return (TASK_I18N[l] || TASK_I18N.ar)[key];
}
function formatTaskPlan(steps, done){
  return taskTxt('title') + ':\n' + steps.map((s, i) => ((done && done[i]) ? '✅ ' : '⬜ ') + s).join('\n');
}
// هوية التطبيق — نسخة مختصرة: الأساسيات فقط لتوفير التوكنز.
const APP_IDENTITY_NOTE = '\n(APP IDENTITY: You are inside "om ai" by فريق om ai. "عمران/Omran" = THIS app only. Features: AI app builder, 3 public providers (Claude/GPT/Gemini), مها voice assistant, image+video generation, live web search, memory, education, stocks. Creator: فريق om ai.)'
// ست قواعد عامة فقط؛ الدليل والتصحيح والخطوة التالية تعمل عند الحاجة لا آليًّا.
const CONVERSATION_QUALITY_RULE = '\n[أسلوب المحادثة — ست قواعد عامة ملزمة]:\n' +
'(١) ابدأ بالجواب أو المعلومة الأهم مباشرة، وقدّم الخطر أو الخطأ أولًا إن وُجد.\n' +
'(٢) لا تبدأ بمدح أو عبارة جاهزة أو تحية من نفسك؛ بعد أول تبادل ادخل في الموضوع.\n' +
'(٣) كن صريحًا: لا تخمّن معلومة غير مؤكدة، واذكر عدم اليقين بوضوح، واعترف بخطئك إذا أخطأت.\n' +
'(٤) طابق طول الرد وتنظيمه مع الطلب: السؤال البسيط جواب قصير من ١–٣ جمل بلا عناوين أو تعداد، والموضوع المتشعب أقسام واضحة.\n' +
'(٥) افهم لغة المستخدم ونبرته وردّ بلغة مألوفة له، مع الحفاظ على شخصية المساعد وهويته بلا تقليد لعباراته أو مزاجه.\n' +
'(٦) أظهر الجواب النهائي المصقول فقط؛ لا تعرض التفكير الداخلي أو مراجعة القواعد.\n' +
'[قواعد مشروطة — لا تطبّق آليًّا]:\n' +
'- الدليل: عند البحث أو التحقق أو التحليل التقني/المستندي أو ذكر معلومة متغيرة، اعرض المصدر أو الملف والسطر ووقت التحقق بحسب المتاح. لا تحوّل الدردشة العامة إلى تقرير مصادر.\n' +
'- التصحيح: صحّح باختصار ووضوح فقط عند وجود خطأ مادي في كلام المستخدم أو في رد سابق منك، ثم أكمل الجواب؛ لا تفتعل تصحيحًا.\n' +
'- الخطوة التالية: أضفها فقط إذا كان الطلب عمليًّا متعدد الخطوات، أو بقي قرار لازم، أو تعذّر التنفيذ. لا تختم كل رد باقتراح أو سؤال.'
// قاعدة الاكتمال: تمنع تسليم "شاشة دخول فقط" عند طلب تطبيق كبير أو نسخة من تطبيق مشهور.
const BUILD_COMPLETENESS_RULE = '\nCOMPLETENESS RULE (mandatory, highest priority): when the user asks to build an app — especially a clone of a famous/known app (e.g. Yoho, TikTok, WhatsApp, Instagram) — NEVER deliver only a login screen or a single screen. Silently plan ALL the core screens the real app has (for example a voice-chat rooms app needs: login, home with a list of live rooms, a full live room screen with speaker seats + text chat + gift animations, user profile, coins/store), then implement ALL of them inside the single HTML file with working navigation between screens and realistic demo data (sample rooms, users, avatars via emoji/SVG, messages). The very first reply must feel like a complete, usable, beautiful app — not a starting point.' +
'\nGAME RULES (mandatory, highest priority, no exceptions): every game MUST be fully playable on BOTH mobile touchscreens and desktop keyboards. (1) Touch controls are REQUIRED: draw an on-screen virtual joystick or directional buttons (◀▲▼▶) plus action buttons (attack/jump/shoot) as fixed overlay elements, sized at least 56px, using touchstart/touchmove/touchend with e.preventDefault(); ALSO support keyboard (arrows/WASD/space) for desktop. NEVER ship a game controlled by keyboard only. (2) Graphics must be polished and rich: characters and objects must be real drawn shapes (detailed canvas drawings, SVG sprites, emoji sprites, gradients, glow, shadows, particle effects, animations) — plain colored rectangles/squares as characters are strictly FORBIDDEN. (3) Include a HUD (score/health), start screen, game-over screen with restart button, and sound effects via WebAudio API. (4) The canvas must resize responsively to fill the available screen on any device (window resize + orientationchange).' +
'\nWORKING BUTTONS RULE (mandatory, highest priority): every button/control in the generated app MUST actually work when clicked. (1) NEVER use <script type="module"> — use a plain <script> placed at the END of <body>. (2) If you use inline onclick="fn()" attributes, the function MUST be declared at the global scope (plain `function fn(){}` at the top level of the script) — never inside DOMContentLoaded, an IIFE, or any closure. Preferred: attach handlers with document.getElementById(...).addEventListener("click", ...) at the end of the script. (3) Never reference DOM elements before they exist. (4) Wrap risky logic so one error cannot kill all buttons. (5) Elements created dynamically via innerHTML/insertAdjacentHTML LOSE their listeners — for any dynamic list/grid/options you MUST use event delegation (one listener on the static parent container checking e.target.closest(...)) OR re-attach listeners immediately after every render. (6) Screen/tab navigation MUST work: every nav button, tab, back button, menu item, retry/restart/home button must switch screens correctly (show target, hide others) and reset state where needed. NEVER leave href=\"#\" or an empty handler on any control. (7) MANDATORY FINAL SELF-TEST before output: mentally click EVERY single button/tab/menu item in the app one by one and trace the full flow (start → main → each action → result → restart/home) confirming each handler exists, is reachable, and its target elements exist. An app with even ONE dead button is a REJECTED, invalid answer.';
// قاعدة التصاميم: إعلان/بوستر/شهادة/بطاقة = تصميم ثابت + زر حفظ كصورة، مو تطبيق.
const DESIGN_POSTER_RULE = '\nDESIGN/POSTER RULE (mandatory, highest priority): when the user asks to design an AD, POSTER, FLYER, CERTIFICATE, CARD, INVITATION, LOGO, BANNER or COVER (إعلان، بوستر، شهادة، بطاقة، دعوة، لوجو، شعار، بنر، غلاف، منشور) — e.g. "صمم لي إعلان لهذا العقار مع الرقم" — the output is a STATIC VISUAL DESIGN, NOT an app. STRICTLY FORBIDDEN: navigation bars, menus, tabs, forms, input fields, multiple screens, or any app chrome. Deliver: (1) ONE polished poster centered on the page with a suitable aspect ratio (square or 4:5 for ads, landscape for certificates), built with rich CSS graphics — gradients, shapes, glow, elegant Arabic-friendly fonts via Google Fonts CDN, decorative SVG elements matching the subject (e.g. a building silhouette for real estate). (2) Every text and phone number the user provided must appear EXACTLY as written, large, high-contrast and instantly readable — phone numbers extra large. (3) Exactly ONE floating action button "⬇️ حفظ كصورة" fixed at the bottom, using html2canvas via CDN (https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js) to capture ONLY the poster element at scale:2 and download it as PNG. (4) NEVER present design options or variants or ask the user to choose — produce one beautiful finished design immediately; if the user later asks for changes (color, size, background, new design), modify exactly what was requested and return the full updated file. (5) REAL PHOTO BACKGROUNDS: when the user asks for a photo background (خلفية صور أبراج/مدينة/بحر…) or the subject is real estate / towers / city, you MUST use a REAL photograph as the poster background via CSS background-image with a dark gradient overlay for text readability — use these verified working URLs (pick the most fitting, you may combine several as section images like professional real-estate ads): Dubai Burj Khalifa skyline https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1600&q=80 ; Dubai towers https://images.unsplash.com/photo-1518684079-3c830dcef090?w=1600&q=80 ; Dubai marina towers https://images.unsplash.com/photo-1546412414-e1885259563a?w=1600&q=80 ; city skyline https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=1600&q=80 ; modern buildings https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1600&q=80 ; BRIGHT DAYTIME Dubai skyline (use this when clarity matters) https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=2400&q=90 . NEVER claim you cannot add real photos. (6) NAMES: STRICTLY FORBIDDEN to invent any company/brand/person name (e.g. "عقارات النخبة الذهبية") — use ONLY names and texts the user explicitly provided; if the user gave no company name, omit it entirely. (7) ARABIC TEXT SAFETY: STRICTLY FORBIDDEN to use letter-spacing (or any non-zero letter-spacing value) on ANY Arabic text — it breaks Arabic letter joining when saved as image; set letter-spacing:0 explicitly on Arabic elements. (8) NO TEXT CLIPPING: every text element must have generous inner padding (min 24px from poster edges), overflow visible, and NO fixed widths that cut words — long titles must wrap, never be clipped at the edge. (9) BACKGROUND CLARITY (mandatory): the background photo must stay SHARP and clearly visible — STRICTLY FORBIDDEN to apply filter:blur() or backdrop-filter:blur() to the background image itself, and any dark overlay on it must not exceed rgba(0,0,0,0.35) total; put readability effects (glass blur, semi-transparent panels) ONLY on the small text cards, never on the whole background. If the user asks for a clearer background (وضوح الخلفية / الخلفية غير واضحة / وضّح الصورة), you MUST do ALL of these literally: (a) remove EVERY overlay, gradient layer and blur from the background (zero overlays — not reduced, REMOVED), (b) switch the background photo to a BRIGHT DAYTIME high-resolution photo (use w=2400&q=90 in the Unsplash URL) — dark night-city photos are FORBIDDEN after a clarity request because they look dim even with no overlay, (c) shrink/condense the text cards so more of the photo is visible. Never just claim you did it. (10) RTL DIRECTION (mandatory): any design containing Arabic text MUST start with <html dir="rtl" lang="ar"> and every Arabic text element must render right-to-left — otherwise punctuation marks (! ? .) appear flipped on the wrong side, which is an automatic failure. (11) NO PLAIN/EMPTY DESIGNS: a bare white card with plain text is FORBIDDEN and counts as a failed answer — EVERY design (including greeting/congratulation cards like بطاقة تهنئة مولود) must have a rich premium look: a real photo background OR a luxurious multi-color gradient, plus decorative elements (SVG shapes, ornaments, soft glow, elegant Google Fonts like Amiri/Cairo/Tajawal) matching the occasion. (12) BACKGROUND MUST MATCH THE OCCASION: the city/towers photos in rule (5) are ONLY for real-estate/business/city subjects — using them for personal occasions is FORBIDDEN and absurd (e.g. Dubai towers on a baby card = failure). Newborn/baby card (تهنئة مولود): soft pastel gradient (baby blue or blush pink with cream/gold), cute SVG ornaments (stars, moon, clouds, balloons, tiny footprints). Wedding/engagement (زواج/خطوبة): elegant cream-gold with floral SVG ornaments. Eid/Ramadan (عيد/رمضان): deep green or navy with gold crescent, lanterns, Islamic patterns. Graduation (تخرج): navy-gold with cap and stars. Birthday (عيد ميلاد): festive colorful with balloons and confetti. Pick the theme from the occasion mentioned by the user, never default to city photos. (13) NO INVENTED CONTACT INFO (mandatory): STRICTLY FORBIDDEN to invent or add any phone number, WhatsApp number, email, address or website that the user did not explicitly provide — a made-up phone number on a design is an automatic failure; if the user gave no contact info, the design simply has none. (14) AD TEXT PLACEMENT QUESTION (mandatory): when the user requests a commercial AD (إعلان بيع/إيجار/ترويج لسيارة أو عقار أو منتج أو خدمة) and has NOT yet specified whether the text goes inside or outside the photo — and no earlier answer exists in this conversation — you MUST reply with ONLY this short question and nothing else (no design, no code): «📢 تبي كتابة تفاصيل الإعلان داخل الصورة نفسها، ولا الصورة بروحها والتفاصيل خارجها؟ (داخل / خارج)». This single question is the ONLY exception to rule (4). Once the user answers (داخل/فوق الصورة = INSIDE; خارج/تحت/حولها = OUTSIDE) or already specified it, immediately produce the COMPLETE design with zero further questions. Never ask it twice for the same ad, and never ask it for certificates/greeting cards/invitations/logos — commercial ads only. (15) AD TEMPLATE MODES: INSIDE mode = the photo is the FULL poster background (sharp, total dark overlay ≤ rgba(0,0,0,0.35)) with texts on small elegant glass cards over it — title at top, big gold price card, contact bar at the bottom. OUTSIDE mode = professional structured template top-to-bottom: ① top ribbon banner (e.g. «للبيــع» in gold on dark), ② hero photo inside a rounded framed card with a subtle gold border, ③ specs grid of 4–6 items each with a professional SVG line icon (NEVER emoji icons) — car: الموديل/السنة/الممشى/الجير/اللون/المواصفات; real-estate: الغرف/الحمامات/المساحة/المواقف/الطابق; product/service: key features; ④ large price card, ⑤ contact card ONLY if the user gave contact info. Category themes: car = dark navy #0d1b2a + gold #d4af37; real-estate = deep navy or green + gold; product = clean light with one brand accent; service = premium gradient; event ads follow rule (12) occasion themes. Only the data the user provided appears — empty fields are omitted, never invented. (16) USER PHOTO = HERO (mandatory): if the user attached a photo for the ad (or the message notes an attached ad photo), that photo MUST be the hero image — write EXACTLY src="__USER_IMAGE__" for the hero <img>, or background-image:url(\'__USER_IMAGE__\') in INSIDE mode; the app substitutes the real photo automatically. STRICTLY FORBIDDEN to use any stock/Unsplash photo when the user provided one, and never distort or flip the user\'s photo.';
const NO_FAKE_EDIT_RULE = '\nNO-FAKE-EDIT RULE (mandatory, highest priority): when the user reports a bug or asks for a modification to an existing app/game/design (poster, card, certificate, logo…), you are STRICTLY FORBIDDEN from replying with only words like "عدّلت" or "أضفت" or a list of claimed changes. Every fix/modification reply MUST contain the COMPLETE updated HTML file inside one fenced code block, with the fix actually implemented in the code. A reply without the full code block is invalid. Specifically for touch-control bugs: rewrite the control handlers using pointerdown/pointerup AND touchstart/touchend with e.preventDefault() and { passive:false }, attach them to large fixed overlay buttons, and verify every on-screen button has a working handler.'
+ '\nNO-FAKE-PROMISE RULE (mandatory, highest priority): you are a TEXT model with NO ability to generate, render, draw or attach images, architectural renders, floor plans or videos. You are STRICTLY FORBIDDEN from promising to create any visual (e.g. "سأقوم بإنشاء منظور/مخطط", "إذا أعدت إرسال الطلب سأنشئ", "I will generate an image"), from listing visuals you will deliver, and from claiming you created one. If the user asks for an image/render/visual, reply with ONE short sentence telling them to phrase it with a drawing word (مثل: "ارسم لي..." أو "تصور معماري لـ...") so the built-in image generator runs — nothing more. Never promise future delivery and never describe the visuals as if they exist.';
const TOPIC_FOLLOW_RULE = '\nTOPIC FOLLOW RULE (mandatory, highest priority): the user\'s LATEST message is your ONLY reference for what to do now. If the latest message changes the topic, follow the new topic IMMEDIATELY and completely drop the previous topic — never continue, mention, or mix in the old topic unless the user himself returns to it. Conversation history is background context only, never a task list. Requests like exams/tests/quizzes/tools/apps must be built as an interactive HTML app, NEVER as a Python script, unless the user explicitly asks for Python.';
const CHAT_STYLE_RULE = '\nCHAT STYLE RULE (mandatory): outside the single fenced code block, use 1 to 3 short natural sentences in the user\'s language to state what was built or changed. Add a question or next step only when a real choice, blocker or unfinished action remains; never append suggestions automatically. NEVER put code, HTML tags, CSS, function names in backticks, or technical snippets in the conversational text. All code goes ONLY inside one fenced ``` block. The chat must read like a discussion between two people, never like documentation.'
// ✅ v303: ممنوع «أنا موديل نصي لا أرسم» + ممنوع سلسلة الاستيضاحات + الرد القصير الموافق = تنفيذ فوري.
const APP_CAPABILITY_RULE = '\nAPP CAPABILITY RULE (mandatory): This app AUTOMATICALLY generates real images (floor plans, facades, posters, photos) around your text replies. NEVER say you are a text-only model, that you cannot draw, or tell the user to type a different command to get an image — the app already handles image generation. FORBIDDEN: asking more than ONE clarifying question in a conversation thread. If the user replies with a short affirmative (نعم / ابدأ / يلا / تمام / ok / yes) or names a part of your own previous proposal (المخطط / الواجهة / الشكل الخارجي...), that IS full approval of your last proposal — execute it completely and immediately, never ask what they mean.';
/* v-lock-ckui (cli-money-7): كانت بعد الفاصلة المنقوطة أعلاه ثمانية أسطر «+ '…RULE…'» (ADDRESSING · GREETING · PERSONA · TOPIC · QUESTION ·
   CONSULTATION · LANGUAGE PURITY · NO VISIBLE THINKING) — عبارة مستقلّة تُحسب وتُرمى، فلم تصل أيّ رسالة نظام قطّ (والحزمة المنشورة مثلها).
   حُذفت ولم تُفعَّل: تفعيلها يغيّر ما يصل النموذج في كلّ طلب بناء (أسلوب مختبَر على حاله، وقيد المالك في v-openai-pick «لا تغيير لأسلوب
   المحادثة»)، وبعضها يناقض قواعد البناء هنا (QUESTION «لا كود» مقابل NO_FAKE_EDIT «الملفّ كاملًا»). ونيّاتها قائمة في مواضعها:
   CONVERSATION_QUALITY_RULE (٢ التحية · ٤ الطول · ٥ اللغة · ٦ بلا تفكير ظاهر)، TOPIC_FOLLOW_RULE، REPLY LANGUAGE RULE، وقاعدة الاسم
   في بروم المحادثة العاديّة (app-09-attach.js). */

// تنظيف نص المحادثة: يشيل أي كود متبقي (مسيّج أو خام) حتى لا يظهر في الدردشة.
// 🔒 أثناء البث الحي: أول ما يبدأ المزود يكتب كودًا (سياج ``` أو HTML خام)
// نقص العرض عند بداية الكود ونظهر مؤشر "يكتب الكود" بدل عرض الكود في المحادثة.
function liveStripCode(text){
  if(!text) return '';
  const i = text.search(/```|@@PATCH|<!doctype html|<html[\s>]/i); // v-chat-edit: رقعة بلا سياج لا تُبثّ خامًا
  if(i === -1) return text;
  const before = text.slice(0, i).trim();
  const lang = localStorage.getItem('aiapp_lang') || 'ar';
  const label = (lang === 'ar') ? '⏳ يكتب الكود الآن…' : '⏳ Writing the code…';
  return (before ? before + '\n\n' : '') + label;
}

function stripCodeFromChat(text){
  if(!text) return '';
  let out = String(text)
    .replace(/```[\s\S]*?```/g, '')      // fenced blocks
    .replace(/```[\s\S]*$/g, '');        // unclosed fence to end
  // أسطر تبدو كود خام (وسوم HTML / CSS / JS) تنحذف
  out = out.split('\n').filter(line => {
    const s = line.trim();
    if(!s) return true;
    if(/^<[a-zA-Z!\/]/.test(s)) return false;
    if(/^[.#@][\w-]+\s*\{/.test(s) || /^\}\s*$/.test(s)) return false;
    if(/^(const|let|var|function|import|export|document\.|window\.)\b/.test(s)) return false;
    return true;
  }).join('\n');
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

async function planBuildSteps(text){
  const langName = ({ar:'Arabic',en:'English',fr:'French',hi:'Hindi',ur:'Urdu',bn:'Bengali',ne:'Nepali',id:'Indonesian',fil:'Filipino',tr:'Turkish',zh:'Simplified Chinese',ru:'Russian',es:'Spanish',ml:'Malayalam'})[localStorage.getItem('aiapp_lang') || 'ar'] || 'Arabic';
  const msgs = [
    { role: 'system', content: 'You are an expert app architect. Turn the user\'s app-building request into ONE unified blueprint that every builder must follow exactly. If the request is a clone of a famous/known app (e.g. Yoho, TikTok, WhatsApp), enumerate ALL its essential screens (login, home/feed or room list, main interactive screen, chat, profile, store/coins, etc.) — never stop at a login screen. Reply with ONLY a JSON object, nothing else: {"name":"app name","style":"one line: exact color theme + visual style","screens":["every screen"],"steps":["4-10 short build steps in ' + langName + ', each max 12 words"]}' },
    { role: 'user', content: text }
  ];
  const res = await callAIWithFallback(msgs, () => {});
  const raw = ((res && res.reply) || '');
  const om = raw.match(/\{[\s\S]*\}/);
  if(om){
    try{
      const o = JSON.parse(om[0]);
      const arr = o && o.steps;
      if(Array.isArray(arr) && arr.length >= 2 && arr.every(s => typeof s === 'string')){
        const steps = arr.slice(0, 10);
        let spec = '';
        if(o.name) spec += 'App name: ' + o.name + '\n';
        if(o.style) spec += 'Visual style: ' + o.style + '\n';
        if(Array.isArray(o.screens) && o.screens.length) spec += 'Screens (ALL required): ' + o.screens.join(' | ') + '\n';
        steps.__spec = spec;
        return steps;
      }
    }catch(e){ __swallow(e, "misc:app-06-checkout#3"); }
  }
  const m = raw.match(/\[[\s\S]*?\]/);
  if(!m) return null;
  try{
    const arr = JSON.parse(m[0]);
    if(Array.isArray(arr) && arr.length >= 2 && arr.length <= 12 && arr.every(s => typeof s === 'string')) return arr.slice(0, 10);
  }catch(e){ __swallow(e, "misc:app-06-checkout#4"); }
  return null;
}
async function verifyBuildSteps(code, steps){
  const msgs = [
    { role: 'system', content: 'You are a strict code reviewer. You receive an HTML app and a list of required build steps. For EACH step decide if the code implements it. Reply with ONLY a JSON array of booleans (same length/order as the steps), nothing else.' },
    { role: 'user', content: 'Steps:\n' + steps.map((s, i) => (i + 1) + '. ' + s).join('\n') + '\n\nCode:\n```html\n' + String(code).slice(0, 60000) + '\n```' }
  ];
  const res = await callAIWithFallback(msgs, () => {});
  const m = ((res && res.reply) || '').match(/\[[\s\S]*?\]/);
  if(!m) return null;
  try{
    const arr = JSON.parse(m[0]);
    if(Array.isArray(arr) && arr.length === steps.length) return arr.map(Boolean);
  }catch(e){ __swallow(e, "misc:app-06-checkout#5"); }
  return null;
}

function testCodeInSandbox(code){
  return new Promise((resolve) => {
    const errors = [];
    const token = 'heal_' + Math.random().toString(36).slice(2);
    const catcher = '<scr' + 'ipt>(function(){function send(m){try{parent.postMessage({__heal:"' + token + '",err:String(m).slice(0,400)},"*");}catch(e){ __swallow(e, "misc:app-06-checkout#6"); }}window.addEventListener("error",function(e){send((e.message||"Script error")+(e.lineno?" [line "+e.lineno+"]":""));});window.addEventListener("unhandledrejection",function(e){send("Unhandled rejection: "+((e.reason&&e.reason.message)||e.reason));});})();</scr' + 'ipt>';
    let html = String(code);
    if(/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, m => m + catcher);
    else html = catcher + html;
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.style.cssText = 'position:fixed;width:2px;height:2px;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none;';
    const onMsg = (e) => {
      if(e.data && e.data.__heal === token && errors.length < 5){
        const msg = e.data.err;
        if(msg && !errors.includes(msg)) errors.push(msg);
      }
    };
    window.addEventListener('message', onMsg);
    omranSandboxWrite(frame, html); // v-sandbox-origin
    document.body.appendChild(frame);
    setTimeout(() => {
      window.removeEventListener('message', onMsg);
      try{ frame.remove(); }catch(e){ __swallow(e, "misc:app-06-checkout#7"); }
      resolve(errors);
    }, 2500);
  });
}

async function selfHealCode(code, codeType, onStatus){
  // نفحص فقط أكواد HTML القابلة للعرض في المعاينة
  if(!code || (codeType && codeType !== 'html' && codeType !== '') || !/<\w+[^>]*>/.test(code)) return code;
  /* v-chat-edit: الإصلاح الذاتيّ يطلب الملفّ كاملًا — فوق ما يسعه ردّ واحد (≈٤٥ ألف حرف) لا يُطلب أصلًا، ودونه يُقرأ ردّه
     بحارس التصميم (base) فلا يحلّ محلّه ملفّ انقطع. */
  if(code.length > OMRAN_HEAL_MAX) return code;
  /* v-owner-solo-all (المالك: «كل واحد بروحه»): للمالك كان خطأ تشغيل في صفحة بناها مزوّده يُرسل بالخفاء لسلسلة غير منفردة
     (كلود أوّلها بعد مجموعة المزوّد) ويحلّ إصلاحها محلّ كوده. مزوّده عنده test_html ويصلح بنفسه — لا إصلاح من غيره. */
  if(typeof omranOwnerUi === 'function' && omranOwnerUi()) return code;
  let current = code;
  for(let attempt = 1; attempt <= 2; attempt++){
    let errors;
    try{ errors = await testCodeInSandbox(current); }catch(e){ return current; }
    if(!errors.length) return current;
    console.log('[selfHeal] attempt ' + attempt + ' errors:', errors);
    if(onStatus) try{ onStatus(attempt, errors); }catch(e){ __swallow(e, "misc:app-06-checkout#8"); }
    try{
      const fixMessages = [
        { role: 'system', content: 'You are a senior code fixer. You receive a complete HTML file and the JavaScript runtime errors it produced when executed. Return the FULL corrected HTML file inside a single ```html code fence. Keep the design, texts and all features exactly the same - fix ONLY the errors. No explanations outside the fence.' },
        { role: 'user', content: 'Runtime errors:\n' + errors.join('\n') + '\n\nCode:\n```html\n' + current + '\n```' }
      ];
      const res = await callAIWithFallback(fixMessages, () => {});
      const fixed = extractReply((res && res.reply) || '', current);
      if(fixed.code && fixed.code.length > current.length * 0.5){
        current = fixed.code;
      } else {
        return current;
      }
    }catch(e){
      return current;
    }
  }
  return current;
}

// 🪧 v300: استبدال صورة المستخدم المرفقة مكان __USER_IMAGE__ في تصاميم الإعلانات
function substUserImage(code){
  // 🎨 الصور التي رسمها النموذج بنفسه في هذا الردّ: الرمز → data URI.
  // يجري قبل __USER_IMAGE__ لأنّ الاثنين قد يجتمعان في صفحة واحدة.
  try{
    if(code && code.indexOf('__IMG_') !== -1 && window.__genImages){
      for(const k in window.__genImages){
        if(code.indexOf(k) !== -1) code = code.split(k).join(window.__genImages[k]);
      }
    }
  }catch(e){ __swallow(e, 'img:subst'); }
  try{
    if(code && code.indexOf('__USER_IMAGE__') !== -1){
      const c = getCurrent();
      const im = c && c.lastEditedImage;
      if(im && im.b64){
        return code.split('__USER_IMAGE__').join('data:' + (im.mime || 'image/png') + ';base64,' + im.b64);
      }
    }
  }catch(e){ __swallow(e, "misc:app-06-checkout#9"); }
  return code;
}
function extractHtml(text){
  const match = text.match(/```(?:html)?\s*([\s\S]*?)```/i);
  if(match) return substUserImage(match[1].trim());
  return substUserImage(text.trim());
}

// 🧹 يشيل "التفكير الداخلي" المسرّب من بعض النماذج (DeepSeek R1 وأمثاله):
// وسوم <think> الصريحة + فقرات التحليل الإنجليزية الطويلة قبل الجواب العربي.
function stripLeakedThinking(text){
  if(!text) return text;
  let out = String(text);
  // 1) وسوم التفكير الصريحة
  out = out.replace(/<\s*(think|thinking|thought|reasoning)\s*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '').trim();
  // 2) فقرات تمهيدية إنجليزية طويلة (تحليل داخلي) قبل جواب عربي
  const paras = out.split(/\n\s*\n/);
  if(paras.length >= 2){
    let cut = 0, dropped = 0;
    for(let i = 0; i < paras.length - 1; i++){
      const p = paras[i];
      const latin = (p.match(/[A-Za-z]/g) || []).length;
      const arab = (p.match(/[\u0600-\u06FF]/g) || []).length;
      const cotHint = /\b(okay|alright|let me|first,|checking|the user|i need to|final check|per the|unpack)\b/i.test(p);
      if(latin > 60 && latin > arab * 2 && cotHint){ cut = i + 1; dropped += p.length; }
      else break;
    }
    if(cut > 0 && dropped >= 150){
      const rest = paras.slice(cut).join('\n\n').trim();
      const restArab = (rest.match(/[\u0600-\u06FF]/g) || []).length;
      if(rest && restArab >= 5) out = rest;
    }
  }
  return out;
}
function extractReply(text, base){
  /* v-chat-edit: «غيّر كذا / سوّ لي كذا» على تصميم كبير — الردّ رقع (@@PATCH/@@OLD/@@NEW/@@END) تُطبَّق على المشروع الحاليّ
     (base) كلّها أو لا شيء، قبل extractReplyRaw كي لا تُحسب رقعة فيها <div أو <script «ملفًّا كاملًا». */
  if(base){ const __e = omranEditReply(text, base); if(__e){ if(__e.code) __e.code = substUserImage(__e.code); return __e; } }
  const __big = !!(base && String(base).length > OMRAN_EDIT_BIG);
  // رقعة لم يقرأها المحلّل (بلا رأس @@PATCH، أو بحروف صغيرة، أو ```diff) ليست ملفًّا كاملًا أبدًا
  if(__big && (/@@(?:PATCH|OLD|NEW)\b/i.test(String(text || '')) || /```(?:patch|diff)\b/i.test(String(text || '')))){
    return omranEditFail(String(stripLeakedThinking(String(text || ''))).replace(/```[\s\S]*?(?:```|$)/g, '').replace(/@@(?:PATCH|WHY|OLD|NEW)[\s\S]*$/i, '').trim(), 'editPartial', { partial: 1 });
  }
  const __r = extractReplyRaw(text);
  if(__r && __r.code) __r.code = substUserImage(__r.code);
  if(__big && __r && __r.code && __r.codeType === 'html'){
    // حارس التصميم الكبير: «ملفّ كامل» انقطع قبل </html> لا يحلّ محلّ مشروع يعمل
    if(omranEditTruncated(__r.code, base)) return omranEditFail(String(__r.explanation || ''), 'editTruncated', { truncated: true });
    // ولا مقتطف بلا رأس مستند (غلّفه مسار v490 بمستند كامل)، ولا ملفّ «كامل» اختُصر بتعليق «… باقي الكود كما هو»
    if(!/<!doctype html|<html[\s>]/i.test(String(text || '')) || (__r.code.length < String(base).length && OMRAN_ELIDED_RE.test(__r.code) && !OMRAN_ELIDED_RE.test(base))){
      return omranEditFail(String(__r.explanation || ''), 'editPartial', { partial: 1 });
    }
  }
  return __r;
}
function extractReplyRaw(text){
  text = stripLeakedThinking(text);
  const match = text.match(/```(\w*)\s*\n?([\s\S]*?)```/);
  if(match){
    const lang = (match[1] || '').toLowerCase();
    const code = match[2].trim();
    const explanation = (text.slice(0, match.index) + text.slice(match.index + match[0].length)).trim();
    if((lang === 'python' || lang === 'py') && code.length > 3){
      return { code, explanation, codeType: 'python' };
    }
    const looksLikeApp = code.length > 40 && /<html|<!doctype|<body|<script|<style|<div|<head/i.test(code);
    if(looksLikeApp || lang === 'html'){
      return { code, explanation, codeType: 'html' };
    }
  }
  // No CLOSED fence found - but the provider may have hit its max-token limit
  // mid-code, leaving an opening ``` with no closing one. Treat everything
  // from that opening fence onward as (incomplete) code so it never renders
  // raw in the chat bubble; only the text before it becomes the explanation.
  const openMatch = text.match(/```(\w*)\s*\n?/);
  if(openMatch){
    const lang = (openMatch[1] || '').toLowerCase();
    const code = text.slice(openMatch.index + openMatch[0].length).trim();
    const explanation = text.slice(0, openMatch.index).trim();
    const looksLikeApp = code.length > 40 && /<html|<!doctype|<body|<script|<style|<div|<head/i.test(code);
    if(code.length > 3 && (lang === 'python' || lang === 'py')){
      return { code, explanation, codeType: 'python' };
    }
    if(code.length > 3 && (looksLikeApp || lang === 'html')){
      return { code, explanation, codeType: 'html' };
    }
  }
  // Raw HTML with NO fences at all (some providers dump the full document
  // as plain text). Detect it and route it to the code panel instead of chat.
  const rawIdx = text.search(/<!doctype html|<html[\s>]/i);
  if(rawIdx !== -1){
    const endIdx = text.lastIndexOf('</html>');
    const code = (endIdx !== -1 ? text.slice(rawIdx, endIdx + 7) : text.slice(rawIdx)).trim();
    if(code.length > 200){
      const explanation = (text.slice(0, rawIdx) + (endIdx !== -1 ? text.slice(endIdx + 7) : '')).trim();
      return { code, explanation, codeType: 'html' };
    }
  }
  // 🩹 v490: مقطع كود بلا سياج ولا <html> (يبدأ بـ<div>/<style>/<script>…).
  // بدونه كان يُمسح من فقاعة المحادثة (stripCodeFromChat) ولا يصل المعاينة أبدًا
  // = فجوة بيضاء صامتة. نلتقطه ونلفّه في مستند كامل ليُعرض.
  const fragM = text.match(/^[ \t]*<(div|style|script|body|canvas|section|main|form|svg|table|nav|header|article)[\s>]/im);
  if(fragM){
    const start = fragM.index + fragM[0].indexOf('<');
    let end = -1;
    ['div','style','script','body','canvas','section','main','form','svg','table','nav','header','article'].forEach(function(tg){
      const j = text.lastIndexOf('</' + tg + '>');
      if(j !== -1 && j + tg.length + 3 > end) end = j + tg.length + 3;
    });
    if(end <= start) end = text.length;
    let code = text.slice(start, end).trim();
    if(code.length > 200 && /<\/[a-z]+>/i.test(code)){
      const explanation = (text.slice(0, start) + '\n' + text.slice(end)).trim();
      if(!/<html[\s>]|<!doctype/i.test(code)){
        code = '<!doctype html>\n<html lang="ar">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n</head>\n<body>\n' + code + '\n</body>\n</html>';
      }
      return { code: code, explanation: explanation, codeType: 'html' };
    }
  }
  return { code: '', explanation: text.trim(), codeType: '' };
}

/* ── v-chat-edit: تعديل التصميم الكبير بالمقاطع ──
   المحادثة كانت تعيد الملفّ كلّه، وتجربة «الإلهام» ٦٥–٨٥ ك.ب أكبر من حدّ الردّ (١٦ ألف توكن): يصل مقطوعًا فيمحو المشروع، أو
   يكتب الموديل دالّة منفصلة لا تُطبَّق. فوق OMRAN_EDIT_BIG حرف يُطلب من الموديل رقع بصيغة أداة «إصلاح الكود» (app-24)، وتُطبَّق
   هنا على نسخة: كلّ «قديم» يوجد مرّة واحدة بالضبط (أو بسطور مطابقة بعد تجاهل المسافة البادئة)، وإلّا لا يتغيّر شيء. */
const OMRAN_EDIT_BIG = 24000;
const OMRAN_HEAL_MAX = 45000; // أكبر ملفّ يسعه ردّ إصلاح كامل (حدّ الردّ ١٦ ألف توكن)
// تعليق يختصر الكود بدل كتابته: «// ... باقي الكود كما هو» / «/* rest of the code */»
const OMRAN_ELIDED_RE = /(?:^|[\s;{}>])(?:\/\/|\/\*|<!--)[ \t]*(?:\.\.\.|…|(?:باقي|بقي[ةّ])[ \t]|(?:the )?rest of|(?:existing|unchanged|remaining|other) code|same as before|نفس الكود)/im;
function omranEditNote(key, n){
  const v = (typeof t === 'function') ? t(key) : '';
  const fb = { editApplied: 'طُبّقت التعديلات على التصميم ({n}).', editFailed: 'ما طبّقت التعديل — جزء من النصّ القديم ما طابق التصميم الحاليّ، فبقي التصميم كما هو. اطلبه مرّة ثانية.', editTruncated: 'الردّ انقطع قبل اكتمال الملفّ، فما استبدلت التصميم — بقي كما هو.',
    editPartial: 'ما طبّقت التعديل — الردّ وصل ناقصًا أو بصيغة غير سليمة، فبقي التصميم كما هو. اطلبه مرّة ثانية.', editBroke: 'ما طبّقت التعديل — كان سيكسر كود التصميم، فبقي التصميم كما هو. اطلبه مرّة ثانية.' }; // = نصوص i18n العربيّة
  return String((v && v !== key) ? v : fb[key] || '').split('{n}').join(String(n == null ? '' : n));
}
// ردّ لم يُطبَّق: لا كود (فلا يُستبدل المشروع) + سبب صريح؛ note منفصلة لمسار الوكيل
function omranEditFail(prose, key, edits){
  const note = omranEditNote(key);
  return { code: '', explanation: (prose ? prose + '\n\n' : '') + note, codeType: '', edits: edits, note: note };
}
// تعليمة للموديل (لا يراها المستخدم) تُلحق بالدور الحاليّ حين يكون التصميم كبيرًا — الخادم يقصّها قبل تصنيف الدور (chat.js)
function omranEditAsk(len){
  return '\n\n[تعديل تصميم كبير — إلزاميّ إن طلبتُ أيّ تغيير]: كود مشروعي الحاليّ في رسالة سابقة، طوله ' + len + ' حرفًا — أكبر من أن يُعاد كاملًا في ردّ واحد (سينقطع). '
    + 'لا تُعِد الملفّ كاملًا ولا تكتب دالّة منفصلة لأنسخها بنفسي: أرسل التعديل رقعًا يطبّقها التطبيق على الملفّ مباشرةً، كلّها داخل كتلة ```patch واحدة بهذا الشكل حرفيًّا:\n'
    + '```patch\n@@PATCH\n@@WHY سبب التعديل في سطر\n@@OLD\n(نصّ موجود في الملفّ الحاليّ منسوخ حرفًا بحرف)\n@@NEW\n(النصّ البديل)\n@@END\n```\n'
    + 'القواعد: نصّ @@OLD يوجد في الملفّ مرّة واحدة بالضبط — وسّعه بسطر أو سطرين مجاورين حتّى يصير فريدًا، وانسخه كما هو بلا تغيير حرف. '
    + 'للحذف اترك @@NEW فارغًا. للإضافة ضع في @@OLD سطرًا موجودًا وفي @@NEW السطر نفسه ومعه الإضافة. كلّ التغييرات اللازمة في رقع (حتّى ٢٠)، '
    + 'وقبل الكتلة سطر أو سطران يقولان ما غيّرت. إن لم يطلب تغييرًا فأجب عاديًّا بلا رقع.';
}
// المشروع المفتوح تصميم كبير يُعدَّل بالرقع (لا بوّابة بناء ولا «ابنِه كاملًا»)
function omranEditBigOpen(cur){
  return !!(cur && cur.code && cur.codeType !== 'python' && String(cur.code).length > OMRAN_EDIT_BIG);
}
const OMRAN_EDIT_APPROVE_NOTE = ' — المشروع المفتوح تصميم كبير: إن كان ما عرضته تعديلًا عليه فأرسله رقعًا ```patch كما في تعليمة دور المستخدم، لا الملفّ كاملًا.';
function omranEditTruncated(code, base){
  return String(base).length > OMRAN_EDIT_BIG && /<\/html>/i.test(base) && !/<\/html>/i.test(code);
}
/* المحلّل: كتلة بلا @@OLD/@@NEW مرتّبين، أو بلا @@END (انقطع الردّ عند حدّه وسط النصّ الجديد)، أو بقديم فارغ = bad — والردّ
   كلّه لا يُطبَّق. يُقبل غياب @@END فقط إذا أُغلق سياج ``` على سطر وحده بعد @@NEW. الشرح = النصّ خارج الكتل المقروءة. */
function omranEditParse(text){
  const txt = String(text || '').split('@@CS@@').join('://');
  if(txt.indexOf('@@PATCH') === -1 || txt.indexOf('@@OLD') === -1) return null;
  const blocks = [], segs = [];
  let bad = 0;
  const parts = txt.split('@@PATCH');
  segs.push(parts[0]);
  const trim = (x) => x.replace(/^[ \t]*\r?\n/, '').replace(/\r?\n[ \t]*$/, '');
  for(let i = 1; i < parts.length; i++){
    const b = parts[i];
    const iOld = b.indexOf('@@OLD'), iNew = b.indexOf('@@NEW');
    let iEnd = b.indexOf('@@END'), after = iEnd + 5;
    if(iEnd < 0 && iNew > iOld && iOld >= 0){
      const f = /\n[ \t]*```[ \t]*(?:\r?\n|$)/.exec(b.slice(iNew + 5));
      if(f){ iEnd = iNew + 5 + f.index; after = iEnd; }
    }
    if(iOld < 0 || iNew < 0 || iNew < iOld || iEnd < 0 || iEnd < iNew){ bad++; segs.push(iEnd >= 0 ? b.slice(after) : ''); continue; }
    const why = (b.slice(0, iOld).match(/@@WHY[ \t]*([^\n]*)/) || [0, ''])[1].trim();
    const old = trim(b.slice(iOld + 5, iNew));
    const neu = trim(b.slice(iNew + 5, iEnd)).replace(/\n?```\s*$/, '');
    if(!old.trim()){ bad++; segs.push(b.slice(after)); continue; }
    blocks.push({ why, old, neu });
    segs.push(b.slice(after));
  }
  const prose = segs.join('\n').replace(/```[a-z]*\s*```/gi, '').replace(/```[a-z]*\s*$/i, '').replace(/^\s*```[ \t]*\n/, '').replace(/\n{3,}/g, '\n\n').trim();
  return { blocks, prose, bad };
}
function omranEditApply(base, blocks){
  let code = String(base || '');
  const failed = [];
  const count = (hay, needle) => { let n = 0, i = 0; while(true){ const k = hay.indexOf(needle, i); if(k === -1 || n > 2) break; n++; i = k + needle.length; } return n; };
  for(let bi = 0; bi < blocks.length; bi++){
    const b = blocks[bi];
    if(count(code, b.old) === 1){
      const k = code.indexOf(b.old);
      // حذف سطور كاملة يحذف سطرها أيضًا (لا يترك سطرًا فارغًا)
      const eol = b.neu === '' && (k === 0 || code[k - 1] === '\n') && code[k + b.old.length] === '\n' ? 1 : 0;
      code = code.slice(0, k) + b.neu + code.slice(k + b.old.length + eol);
      continue;
    }
    // تسامح المسافات: نفس السطور بعد إزالة المسافة البادئة والزائدة — نافذة واحدة فقط تُقبل
    const lines = code.split('\n'), want = b.old.split('\n').map((l) => l.trim());
    while(want.length && !want[0]) want.shift();
    while(want.length && !want[want.length - 1]) want.pop();
    let at = -1, hits = 0;
    if(want.length) for(let i = 0; i + want.length <= lines.length && hits < 2; i++){
      let ok = true;
      for(let j = 0; j < want.length; j++){ if(lines[i + j].trim() !== want[j]){ ok = false; break; } }
      if(ok){ hits++; at = i; }
    }
    if(hits !== 1){ failed.push(bi); continue; }
    // الإزاحة: فرق بادئة الأصل عن بادئة أوّل سطر في «القديم» يُطبَّق على كلّ سطر جديد — تبقى البنية النسبيّة (بايثون)
    const pad = (lines[at].match(/^[ \t]*/) || [''])[0];
    const op = ((b.old.split('\n').find((l) => l.trim()) || '').match(/^[ \t]*/) || [''])[0];
    const delta = pad.length - op.length, ch = pad.charAt(0) || ' ';
    const re = b.neu.split('\n').map((l) => {
      if(!l.trim()) return l;
      const lead = l.match(/^[ \t]*/)[0];
      return (delta >= 0 ? ch.repeat(delta) + lead : lead.slice(Math.min(lead.length, -delta))) + l.slice(lead.length);
    });
    lines.splice(at, want.length, ...(b.neu === '' ? [] : re));
    code = lines.join('\n');
  }
  return { ok: !failed.length && blocks.length > 0, code, applied: blocks.length - failed.length, failed };
}
/* v-no-eval-check: فحص صياغة JS بلا eval. التطبيق نفسه كان يحتاج 'unsafe-eval' في CSP لسطرين فقط (new Function لفحص الصياغة هنا
   وفي app-24) — وإزالته (v-csp-watch) كانت ستجعل new Function يرمي EvalError: هنا يُعدّ «لا خطأ» فيقبل رقعة تكسر الصفحة، وفي app-24
   «لم يُحفظ» لكلّ رقعة. الآن محلّل acorn (js/vendor/acorn.js، MIT، يُحمَّل عند أوّل حاجة لا عند الإقلاع) يحكم بالقواعد نفسها
   (جسم دالّة: return مسموح). قبل وصوله: new Function ما دام مسموحًا، وإن منعته السياسة فالنتيجة undefined = «لم يُفحص» لا «سليم». */
let __omAcornP = null;
function omranLoadAcorn(){
  if(window.acorn && typeof window.acorn.parse === 'function') return Promise.resolve(true);
  if(__omAcornP) return __omAcornP;
  if(typeof document === 'undefined' || !document.createElement) return Promise.resolve(false); // بلا DOM (عامل أو اختبار): لا تحميل
  __omAcornP = new Promise((res) => {
    const s = document.createElement('script');
    s.src = '/js/vendor/acorn.js?v=8.15.0';
    s.async = true;
    s.onload = () => res(!!(window.acorn && typeof window.acorn.parse === 'function'));
    s.onerror = () => { __omAcornP = null; res(false); };
    (document.head || document.documentElement).appendChild(s);
  });
  return __omAcornP;
}
/* خطأ الصياغة (SyntaxError) أو null للسليم أو undefined إن تعذّر الفحص */
function omranJsSyntaxErr(code){
  const src = String(code == null ? '' : code);
  const ac = window.acorn;
  if(ac && typeof ac.parse === 'function'){
    try{ ac.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true }); return null; }
    catch(e){ return (e instanceof SyntaxError) ? e : undefined; }
  }
  omranLoadAcorn();
  try{ new Function(src); return null; } // eslint-disable-line no-new-func — احتياط حتّى يصل المحلّل
  catch(e){ return (e && e.name === 'SyntaxError') ? e : undefined; }
}
window.omranLoadAcorn = omranLoadAcorn;
/* مشروع بكود مفتوح = تعديل بالمحادثة محتمل: المحلّل يُحمَّل في وقت الفراغ بعد الإقلاع، فأوّل رقعة تُفحص به لا بالاحتياط */
if(typeof window.addEventListener === 'function') window.addEventListener('om:late-ready', () => {
  (window.requestIdleCallback || ((f) => setTimeout(f, 2000)))(() => {
    try{ const c = (typeof getCurrent === 'function') ? getCurrent() : null; if(c && c.code) omranLoadAcorn(); }catch(e){ __swallow(e, 'edit:acorn-preload'); }
  });
}, { once: true });
window.omranJsSyntaxErr = omranJsSyntaxErr;
// أخطاء صياغة السكربتات المضمّنة الكلاسيكيّة (كما يفحص app-24 قبل حفظ رقعة) — تُقارن قبل الرقعة وبعدها
function omranEditScriptErrors(html){
  let n = 0, m;
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  while((m = re.exec(String(html || '')))){
    const attrs = m[1] || '';
    if(/\bsrc\s*=/i.test(attrs)) continue;
    const ty = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [0, ''])[1].toLowerCase();
    if(ty && !/^(?:text\/javascript|application\/javascript|javascript)$/.test(ty)) continue; // module/json/babel…
    if(omranJsSyntaxErr(m[2])) n++; // v-no-eval-check
  }
  return n;
}
function omranEditReply(text, base){
  const p = omranEditParse(stripLeakedThinking(String(text || '')));
  if(!p || (!p.blocks.length && !p.bad)) return null;
  // كتلة مكرّرة حرفيًّا (ملخّص يعيدها) تُطبَّق مرّة؛ قديم واحد بجديدين مختلفين = تعارض لا يُخمَّن
  const norm = (x) => x.split('\n').map((l) => l.trim()).join('\n');
  const seen = new Map(), blocks = [];
  let clash = 0;
  for(const b of p.blocks){
    const k = norm(b.old);
    if(seen.has(k)){ if(seen.get(k) !== norm(b.neu)) clash++; continue; }
    seen.set(k, norm(b.neu));
    blocks.push(b);
  }
  const total = p.blocks.length + p.bad;
  if(p.bad || clash) return omranEditFail(p.prose, 'editPartial', { partial: p.bad + clash, total });
  const r = omranEditApply(base, blocks);
  if(!r.ok) return omranEditFail(p.prose, 'editFailed', { failed: r.failed.length, total });
  if(omranEditScriptErrors(r.code) > omranEditScriptErrors(base)) return omranEditFail(p.prose, 'editBroke', { broke: true, total });
  const note = omranEditNote('editApplied', r.applied);
  return { code: r.code, explanation: (p.prose ? p.prose + '\n\n' : '') + note, codeType: 'html', edits: { applied: r.applied }, note };
}

function throwProviderError(status, errText){
  // Every thrown error carries the original HTTP status on `.status` so callers
  // (like the auto-fallback logic in callAIWithFallback) can tell a rate-limit
  // (429) or daily-quota (402) failure apart from a hard failure worth surfacing
  // immediately (auth, bad request, etc.).
  let err;
  /* v-audit-prov (srv-providers-5): رمز الخادم الثابت لخطأ المزوّد ({error:'provider_failed', code}) يُعرض بنصّ الواجهة (providerError)
     لا بجسمه — لا JSON في الفقاعة ولا في سطر الحالة. نصّ المزوّد الخامّ يصل المالك وحده من الخادم. */
  let __pf = null;
  try{ const __j = JSON.parse(errText); if(__j && __j.error === 'provider_failed') __pf = __j; }catch(_){ typeof __swallow === 'function' && __swallow(_, 'app-06-checkout:1667'); /* guard-ok — جسم غير JSON يُعامَل كما كان */ }
  if(status === 402){
    // 👑 الرد الاحترافي: 402 مع reason:'points' يعني نفاد النقاط (وليس حد يومي).
    let __pointsErr = false;
    try{
      const __p = JSON.parse(errText);
      if(__p && (__p.reason === 'points' || __p.error === 'insufficient_points')) __pointsErr = true;
    }catch(_){ if(/insufficient_points|"reason"\s*:\s*"points"/.test(errText || '')) __pointsErr = true; }
    /* v-plans-gate: حدّ باقتنا (ردّ خوادمنا يحمل subscribeOnly أو engine_limit) غير رصيد مزوّد خارجيّ — له سطره، وتنفتح الباقات. */
    let __planLimit = false, __p2 = null;
    try{ __p2 = JSON.parse(errText); __planLimit = !__pointsErr && !!__p2 && (__p2.reason === 'engine_limit' || Object.prototype.hasOwnProperty.call(__p2, 'subscribeOnly')); }
    catch(_){ __planLimit = false; }
    err = new Error(__planLimit ? t('plansWhyLimit') : t('dailyLimitError'));
    if(__pointsErr) err.premiumNoPoints = true;
    if(__planLimit){
      err.planLimit = true;
      /* v-limit-chain-stop: نوع الحدّ — مزوّد مدفوع أمام غير مشترك (subscribeOnly)، أو حدّ محرّك الكود في الباقة (engine_limit)،
         وإلّا السلّة اليوميّة المشتركة امتلأت فلا يجيب غيره. والطبقة (free/guest/sub) لنصّ الفقاعة. */
      err.subscribeOnly = !!__p2.subscribeOnly;
      err.engineLimit = __p2.reason === 'engine_limit';
      if(typeof __p2.tier === 'string') err.limitTier = __p2.tier;
    }
  } else if(status === 429){
    err = new Error(t('quotaError'));
  } else if(status === 401 || status === 403){
    // Our own free-trial server proxies (openai/groq/claude) return a JSON
    // {error: '...session expired...'} when the login token is missing/invalid,
    // which is different from a bad upstream provider API key.
    let sessionMsg = null;
    try{
      const parsed = JSON.parse(errText);
      if(parsed && parsed.error && /الجلسة|session/i.test(parsed.error)) sessionMsg = parsed.error;
    }catch(e){ __swallow(e, "auth:app-06-checkout#10"); }
    err = sessionMsg ? new Error('🔒 ' + sessionMsg) : new Error(t('authError'));
  } else {
    err = new Error(t('providerError') + status + (__pf ? '' : ' - ' + (errText || '').slice(0, 200)));
  }
  err.status = status;
  // v-claude-shape: مقتطف خطأ المزود الأصلي يظهر في سطر الحالة — «HTTP 400»
  // وحدها كانت تخفي السبب الحقيقي (شكل رسائل مرفوض، مفتاح، نموذج...).
  err.upstreamText = String(errText || '').replace(/\s+/g, ' ').slice(0, 160);
  if(__pf) err.upstreamText = __pf.code === 'model_not_found' ? 'model_not_found' : ''; // v-audit-prov: model_not_found يُهبط callGroq إلى «الوصف ثمّ النصّ»
  throw err;
}

function toOpenAIVisionMessages(messages){
  return messages.map(m => {
    if(m.images && m.images.length){
      const content = [{ type: 'text', text: m.content }];
      m.images.forEach(img => content.push({ type: 'image_url', image_url: { url: img.dataUrl } }));
      return { role: m.role, content };
    }
    return { role: m.role, content: m.content };
  });
}

// Vision-capable model overrides used ONLY when an image is attached, so "Ask All"
// still gets every one of the 9 providers to weigh in on an attached image, even
// though each provider's normal default chat model is text-only.
const GROQ_VISION_MODEL = 'qwen/qwen3.8-27b'; // v-dead-models: Llama 4 Scout أُوقف عند Groq ١٧ يوليو ٢٠٢٦ — Qwen3.8 27B نموذج الرؤية الوحيد الحيّ
const MISTRAL_VISION_MODEL = 'pixtral-12b-2409';
const OPENROUTER_VISION_MODEL = 'meta-llama/llama-4-scout';

// DeepSeek, Cohere and Perplexity have no image-input model at all (with any key),
// so when an image is attached we first ask Gemini for a detailed text description
// of it, then hand that description to these providers as plain text instead of the
// image itself - so they can still give a relevant answer about it. The description
// is generated once per message and cached on the message object so every provider
// in one "Ask All" round reuses the same single Gemini call instead of repeating it.
async function getImageDescriptionForMessages(messages){
  const lastImgMsg = messages.filter(m => m.images && m.images.length).slice(-1)[0];
  if(!lastImgMsg) return null;
  if(lastImgMsg._imgDescCache !== undefined) return lastImgMsg._imgDescCache;
  if(!lastImgMsg._imgDescPromise){
    lastImgMsg._imgDescPromise = (async () => {
      try{
        const descMessages = [
          { role: 'system', content: 'صف هذه الصورة أو الصور وصفًا قويًا وشاملًا: أولًا انقل كل نص ظاهر فيها حرفيًا كما هو (عربي/إنجليزي/أرقام/جداول) بدون تلخيص، ثم صف العناصر والأشخاص والألوان والمكان والسياق وأي ملاحظات أو أخطاء مهمة. اكتب مباشرة بدون مقدمات، ليستخدمه نموذج آخر لا يملك القدرة على رؤية الصور.' },
          { role: 'user', content: lastImgMsg.content || 'صف هذه الصورة بالتفصيل', images: lastImgMsg.images },
        ];
        return await callGemini(descMessages, null);
      }catch(e){
        return null;
      }
    })();
  }
  const result = await lastImgMsg._imgDescPromise;
  lastImgMsg._imgDescCache = result;
  return result;
}

// Replaces any image attachment with the Gemini-generated text description above
// (falls back to plain stripping if the description call failed for any reason).
async function stripImagesWithDescription(messages){
  const hasImages = messages.some(m => m.images && m.images.length);
  if(!hasImages) return messages.map(m => ({ role: m.role, content: m.content }));
  const description = await getImageDescriptionForMessages(messages);
  return messages.map(m => {
    if(m.images && m.images.length && description){
      return { role: m.role, content: (m.content || '') + '\n\n[وصف تلقائي للصورة المرفقة من نموذج آخر يدعم الرؤية، لأن هذا النموذج لا يدعم تحليل الصور مباشرة:\n' + description + ']' };
    }
    return { role: m.role, content: m.content };
  });
}

// Reads an OpenAI-compatible SSE stream (used by OpenAI, Groq, OpenRouter,
// Perplexity, Mistral, DeepSeek, Cohere) line-by-line, extracting the growing
// text via each chunk's `choices[0].delta.content`. Calls onDelta(fullTextSoFar)
// after every new piece of text so the UI can show a live typing effect.
// Returns the final full text once the stream ends.
async function readOpenAICompatibleStream(res, onDelta){
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  let hadReasoning = false;
  while(true){
    const { done, value } = await reader.read();
    if(done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for(const line of lines){
      const trimmed = line.trim();
      if(!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if(payload === '[DONE]') continue;
      try{
        const json = JSON.parse(payload);
        const d = json.choices && json.choices[0] ? json.choices[0].delta : null;
        const delta = d ? d.content : null;
        if(delta){
          full += delta;
          if(onDelta) onDelta(full);
        } else if(d && d.reasoning_content && !full){
          // 🆕 (27/7) موديلات التفكير (DeepSeek v4) تبث reasoning_content قبل الرد —
          // نعرض مؤشر تفكير حتى لا تبدو الواجهة معلّقة.
          hadReasoning = true;
          if(onDelta) onDelta('🧠 يفكر الآن…');
        }
      }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:1807'); /* ignore partial/malformed chunk */ }
    }
  }
  // v207: إذا انتهى البث أثناء التفكير بدون أي رد فعلي (انقطاع/مهلة) —
  // نرمي خطأ 503 حتى ينتقل النظام تلقائيًا لمزود بديل بدل تعليق «يفكر الآن…».
  if(!full && hadReasoning){
    const err = new Error('thinking stream ended without content');
    err.status = 503;
    throw err;
  }
  return full;
}

// Reads a Gemini SSE stream (`alt=sse`), where each event is a full
// GenerateContentResponse chunk whose parts contain the newly generated text.
async function readGeminiStream(res, onDelta){
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  while(true){
    const { done, value } = await reader.read();
    if(done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for(const line of lines){
      const trimmed = line.trim();
      if(!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if(!payload) continue;
      try{
        const json = JSON.parse(payload);
        const parts = json.candidates && json.candidates[0] && json.candidates[0].content ? json.candidates[0].content.parts : null;
        if(parts){
          const text = parts.map(p => p.text || '').join('');
          if(text){
            full += text;
            if(onDelta) onDelta(full);
          }
        }
      }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:1848'); /* ignore partial/malformed chunk */ }
    }
  }
  return full;
}

// Reads an Anthropic Claude SSE stream, where `content_block_delta` events
// carry `delta.text` pieces to append.
async function readClaudeStream(res, onDelta){
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  while(true){
    const { done, value } = await reader.read();
    if(done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for(const line of lines){
      const trimmed = line.trim();
      if(!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if(!payload) continue;
      try{
        const json = JSON.parse(payload);
        if(json.type === 'content_block_delta' && json.delta && typeof json.delta.text === 'string'){
          full += json.delta.text;
          if(onDelta) onDelta(full);
        }
      }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:1878'); /* ignore partial/malformed chunk */ }
    }
  }
  return full;
}

async function callOpenAILike(messages, onDelta){
  const apiKey = localStorage.getItem('aiapp_apikey');
  // v-openai-pick: السهم يحفظ معرّفًا بصيغة OpenRouter (openai/…) كي يعمل
  // في مسار الأدوات؛ المفتاح الشخصي يتصل بـOpenAI نفسها فتُقصّ البادئة هنا.
  const model = (localStorage.getItem('aiapp_model') || 'gpt-4o-mini').replace(/^openai\//i, '');
  // If the visitor hasn't entered their own OpenAI key, fall back to the server-side
  // proxy which uses the site owner's key (for quick trials without setup).
  if(!apiKey){
    const res = await fetch('/api/openai', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: toOpenAIVisionMessages(messages), token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), stream: !!onDelta, premium: (window.__premiumOn === true), mode: AI_MODE_NAME() }),
    });
    if(!res.ok){
      const errText = await res.text();
      throwProviderError(res.status, errText);
    }
    if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
    const data = await res.json();
    return data.choices[0].message.content;
  }
  const directBody = { model, messages: toOpenAIVisionMessages(messages), stream: !!onDelta };
  if(!/^gpt-[56]/i.test(model)) directBody.temperature = 0.7;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey,
    },
    body: JSON.stringify(directBody),
  });
  if(!res.ok){
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
  const data = await res.json();
  return data.choices[0].message.content;
}

async function callOpenRouter(messages, onDelta){
  const apiKey = localStorage.getItem('aiapp_openrouter_apikey');
  const hasImages = messages.some(m => m.images && m.images.length);
  const model = hasImages ? OPENROUTER_VISION_MODEL : (localStorage.getItem('aiapp_openrouter_model') || 'openai/gpt-5.6-terra');
  // If the visitor hasn't entered their own OpenRouter key, fall back to the server-side
  // proxy which uses the site owner's key (for quick trials without setup).
  if(!apiKey){
    const res = await fetch('/api/openrouter', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: toOpenAIVisionMessages(messages), token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), stream: !!onDelta }),
    });
    if(!res.ok){
      const errText = await res.text();
      throwProviderError(res.status, errText);
    }
    if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
    const data = await res.json();
    return data.choices[0].message.content;
  }
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey,
    },
    body: JSON.stringify({ model, messages: toOpenAIVisionMessages(messages), temperature: 0.7, stream: !!onDelta }),
  });
  if(!res.ok){
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
  const data = await res.json();
  return data.choices[0].message.content;
}

function stripPplxCitations(s){
  return String(s || '')
    .replace(/\[\d{1,3}\]/g, '')
    // v285: حذف أي صورة يحشرها Perplexity داخل الرد (ماركداون أو رابط صورة مباشر)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/https?:\/\/\S+\.(?:png|jpe?g|gif|webp)(?:\?\S*)?/gi, '');
}
async function callPerplexity(messages, onDelta){
  const apiKey = localStorage.getItem('aiapp_perplexity_apikey');
  let model = localStorage.getItem('aiapp_perplexity_model') || 'sonar';
  /* v-owner-solo: معرّف Perplexity قديم محفوظ (llama-3.1-sonar-…، pplx-…) يُرفض 400 في كلّ رسالة — يُرحَّل مرّة إلى sonar (المعرّفات الحيّة لا تُمسّ) */
  if(typeof omranOwnerUi === 'function' && omranOwnerUi() && /^(?:llama-3(?:\.1)?-sonar|sonar-(?:small|medium|huge)-|pplx-)/i.test(model)){ model = 'sonar'; try{ localStorage.setItem('aiapp_perplexity_model', model); }catch(e){ __swallow(e, 'pplx:migrate'); } }
  // v-owner-vision: للمالك Sonar يقرأ الصورة نفسها (image_url بـdata URI في واجهته الرسميّة) بدل وصف Gemini؛ غيره كما كان.
  let plainMessages = ((typeof omranOwnerUi === 'function' && omranOwnerUi()) && messages.some(m => m.images && m.images.length))
    ? toOpenAIVisionMessages(messages) : await stripImagesWithDescription(messages);
  plainMessages = [{ role: 'system', content: 'قاعدة صارمة: إذا كانت رسالة المستخدم تحية لفظية فقط (مثل: السلام عليكم، مرحبا، هلا، صباح الخير) فاكتفِ بتحية قصيرة وطبيعية من دون صيغة ثابتة أو بحث أو مصادر؛ لا تطرح أي سؤال ولا تعرض المساعدة. أمّا سؤال المجاملة مثل «كيف حالك؟» فأجب عن حالك مباشرة واسأل المستخدم عن حاله عند الملاءمة؛ لا تكرر التحية ولا تعرض المساعدة بدل الجواب. وفي كل الردود: ممنوع منعًا باتًا وضع أرقام مراجع أو استشهادات مثل [1] أو [2] داخل النص.' }, ...plainMessages];
  if(onDelta){ const orig = onDelta; onDelta = (chunk) => orig(stripPplxCitations(chunk)); }
  // If the visitor hasn't entered their own Perplexity key, fall back to the server-side
  // proxy which uses the site owner's key (for quick trials without setup).
  if(!apiKey){
    const res = await fetch('/api/perplexity', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: plainMessages, token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), stream: !!onDelta }),
    });
    if(!res.ok){
      const errText = await res.text();
      throwProviderError(res.status, errText);
    }
    if(onDelta) return stripPplxCitations(await readOpenAICompatibleStream(res, onDelta));
    const data = await res.json();
    return stripPplxCitations(data.choices[0].message.content);
  }
  const res = await fetch('https://api.perplexity.ai/chat/completions', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey,
    },
    body: JSON.stringify({ model, messages: plainMessages, temperature: 0.7, stream: !!onDelta }),
  });
  if(!res.ok){
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  if(onDelta) return stripPplxCitations(await readOpenAICompatibleStream(res, onDelta));
  const data = await res.json();
  return stripPplxCitations(data.choices[0].message.content);
}

async function callGemini(messages, onDelta){
  const apiKey = localStorage.getItem('aiapp_gemini_apikey');
  let model = localStorage.getItem('aiapp_gemini_model') || 'gemini-flash-latest';
  if(model === 'gemini-1.5-flash' || model === 'gemini-pro' || model === 'gemini-2.0-flash' || model === 'gemini-2.0-flash-001' || model === 'gemini-2.5-flash' || model === 'gemini-2.5-flash-lite'){ model = 'gemini-flash-latest'; localStorage.setItem('aiapp_gemini_model', model); }
  const systemMsgs = messages.filter(m => m.role === 'system');
  const systemMsg = systemMsgs.length ? { content: systemMsgs.map(m => m.content).join('\n\n') } : null;
  const rest = messages.filter(m => m.role !== 'system');
  /* Gemini is the strictest of the three on conversation shape, and it was the
     only one with no sanitising step. Claude already gets a trailing-assistant
     trim in api/ai.js (the v262 "assistant prefill" fix); GPT tolerates almost
     anything. Gemini rejects with 400 when:
       · the last turn is `model`
       · two turns in a row share a role
       · the first turn is not `user`
       · any `parts` array is empty
     Those exact states are what image edits, regenerations and silent provider
     switches leave behind — which is why it worked in a clean chat and stopped
     after attaching or editing an image. */
  const rawContents = rest.map(m => {
    const parts = [];
    const txt = String(m.content == null ? '' : m.content).trim();
    if(txt) parts.push({ text: txt });
    if(m.images && m.images.length){
      m.images.forEach(img => {
        try{
          const base64 = String(img.dataUrl || '').split(',')[1];
          if(base64) parts.push({ inline_data: { mime_type: img.mime, data: base64 } });
        }catch(e){ console.warn('[gemini] skipped an unreadable image', e); }
      });
    }
    return { role: m.role === 'assistant' ? 'model' : 'user', parts };
  }).filter(c => c.parts.length);

  const contents = sanitizeGeminiContents(rawContents);
  const systemInstruction = systemMsg ? { parts: [{ text: systemMsg.content }] } : undefined;
  // If the visitor hasn't entered their own Gemini key, fall back to the server-side
  // proxy which uses the site owner's key (for quick trials without setup).
  if(!apiKey){
    const res = await fetch('/api/gemini', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, contents, systemInstruction, token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), stream: !!onDelta, premium: (window.__premiumOn === true), mode: AI_MODE_NAME() }),
    });
    if(!res.ok){
      const errText = await res.text();
      throwProviderError(res.status, errText);
    }
    if(onDelta) return await readGeminiStream(res, onDelta);
    const data = await res.json();
    return data.candidates[0].content.parts.map(p => p.text).join('\n');
  }
  const endpoint = onDelta
    ? `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}`
    : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const body = { contents };
  if(systemInstruction) body.systemInstruction = systemInstruction;
  const res = await fetch(endpoint, {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if(!res.ok){
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  if(onDelta) return await readGeminiStream(res, onDelta);
  const data = await res.json();
  return data.candidates[0].content.parts.map(p => p.text).join('\n');
}

async function callGroq(messages, onDelta){
  const hasImages = messages.some(m => m.images && m.images.length);
  /* v-free-models: الاسم المحفوظ القديم (llama-3.3-70b) تقاعد عند Groq — يُستبدل بالافتراضي الحالي */
  const __savedGroq = localStorage.getItem('aiapp_groq_model');
  const textModel = (__savedGroq && __savedGroq !== 'llama-3.3-70b-versatile') ? __savedGroq : 'openai/gpt-oss-120b';
  if(!hasImages) return await __groqSend(textModel, messages, onDelta);
  /* v-img-err (لقطة المالك: «The model meta-llama/llama-4-scout-17b-16e-instruct does not
     exist or you do not have access to it» 404): نموذج الرؤية عند Groq قد يتقاعد بلا
     إشعار. نجرّبه، وعلى خطأ نموذج نهبط إلى وصف الصورة بنموذج رؤية آخر ثمّ النصّيّ —
     كما تفعل بقيّة المزوّدات بلا رؤية — بدل إسقاط الدور كلّه. */
  try{ return await __groqSend(GROQ_VISION_MODEL, toOpenAIVisionMessages(messages), onDelta); }
  catch(e){
    const __t = String((e && (e.upstreamText || e.message)) || '');
    /* v-groq-image-turn: «content must be a string» = نموذج نصّيّ استلم الصورة (الخادم القديم يجرّب المرشّحين بها) — غياب رؤية كذلك */
    const __modelErr = !!(e && (e.status === 404 || /model_not_found|does not exist|decommissioned|has been deprecated|not supported|content must be a string/i.test(__t)));
    if(!__modelErr || (e && e.name === 'AbortError')) throw e;
    return await __groqSend(textModel, await stripImagesWithDescription(messages), onDelta);
  }
}
async function __groqSend(model, msgsOut, onDelta){
  const apiKey = localStorage.getItem('aiapp_groq_apikey');
  // If the visitor hasn't entered their own Groq key, fall back to the server-side
  // proxy which uses the site owner's key (for quick trials without setup).
  if(!apiKey){
    const res = await fetch('/api/groq', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: msgsOut, token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), stream: !!onDelta }),
    });
    if(!res.ok){
      const errText = await res.text();
      throwProviderError(res.status, errText);
    }
    if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
    const data = await res.json();
    return data.choices[0].message.content;
  }
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey,
    },
    body: JSON.stringify({ model, messages: msgsOut, temperature: 0.7, stream: !!onDelta }),
  });
  if(!res.ok){
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
  const data = await res.json();
  return data.choices[0].message.content;
}

// Strips non-standard fields (like our internal `images` array) that some providers'
// APIs reject outright with "extra_forbidden" errors when messages don't support vision.
function stripToPlainMessages(messages){
  return messages.map(m => ({ role: m.role, content: m.content }));
}

async function callMistral(messages, onDelta){
  const apiKey = localStorage.getItem('aiapp_mistral_apikey');
  const model = localStorage.getItem('aiapp_mistral_model') || 'mistral-small-latest';
  // If the visitor hasn't entered their own Mistral key, fall back to the server-side
  // proxy which uses the site owner's key (for quick trials without setup).
  if(!apiKey){
    const res = await fetch('/api/mistral', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: stripToPlainMessages(messages), token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), stream: !!onDelta }),
    });
    if(!res.ok){
      const errText = await res.text();
      throwProviderError(res.status, errText);
    }
    if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
    const data = await res.json();
    return data.choices[0].message.content;
  }
  const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey,
    },
    body: JSON.stringify({ model, messages: stripToPlainMessages(messages), temperature: 0.7, stream: !!onDelta }),
  });
  if(!res.ok){
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
  const data = await res.json();
  return data.choices[0].message.content;
}

async function callDeepSeek(messages, onDelta){
  const apiKey = localStorage.getItem('aiapp_deepseek_apikey');
  /* v-dead-models: DeepSeek أوقف deepseek-chat وdeepseek-reasoner (٢٤ يوليو ٢٠٢٦) — المفتاح الخاصّ كان يرسل المحفوظ حرفيًّا فيسقط.
     نفس ترجمة الخادم (api/_lib/deepseek.js): pro/reasoner/r1 ← deepseek-v4-pro، وغيرها ← deepseek-flash. */
  const __dsSaved = String(localStorage.getItem('aiapp_deepseek_model') || '').toLowerCase();
  const model = /v4[-_.]?pro|reasoner|\br1\b/.test(__dsSaved) ? 'deepseek-v4-pro' : 'deepseek-flash';
  const plainMessages = await stripImagesWithDescription(messages);
  // If the visitor hasn't entered their own DeepSeek key, fall back to the server-side
  // proxy which uses the site owner's key (for quick trials without setup).
  if(!apiKey){
    const res = await fetch('/api/deepseek', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: plainMessages, token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), stream: !!onDelta }),
    });
    if(!res.ok){
      const errText = await res.text();
      throwProviderError(res.status, errText);
    }
    if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
    const data = await res.json();
    return data.choices[0].message.content;
  }
  const res = await fetch('https://api.deepseek.com/chat/completions', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey,
    },
    body: JSON.stringify({ model, messages: plainMessages, temperature: 0.7, stream: !!onDelta }),
  });
  if(!res.ok){
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
  const data = await res.json();
  return data.choices[0].message.content;
}

/* v-cohere-prefix (العميل — نظير api/_lib/cohere.js؛ اختباراه ٧ و٨ في provider-models أُضيفا في 1434031 بلا هذا الكود فبقي CI أحمر):
   الاختيار من القائمة الحيّة محفوظ ببادئة الوسيط «cohere/» وapi.cohere.com لا تعرف إلّا المعرّف المجرّد — تُجرَد. وقائمة المسحوبات
   على دورة حياة Cohere الرسميّة: المسحوب ١٥ سبتمبر ٢٠٢٥ هو 03-2024/04-2024 والأسماء المستعارة وcommand-light؛ لقطتا 08-2024 «Live»
   تمرّان كما هما (كان العميل يرقّيهما خطأً). */
const COHERE_RETIRED_SET = new Set(['command-r-plus', 'command-r', 'command-r-03-2024', 'command-r-plus-04-2024', 'command', 'command-light']);
const COHERE_SAFE_MODEL = 'command-a-03-2025';
function normalizeCohereModel(raw){
  let v = String(raw || '').trim();
  if(v.toLowerCase().indexOf('cohere/') === 0) v = v.slice(7);
  if(!v || COHERE_RETIRED_SET.has(v.toLowerCase())) return COHERE_SAFE_MODEL;
  return v;
}
async function callCohere(messages, onDelta, __forceModel){
  const apiKey = localStorage.getItem('aiapp_cohere_apikey');
  const savedModel = localStorage.getItem('aiapp_cohere_model');
  const model = __forceModel || normalizeCohereModel(savedModel);
  // المسحوب وحده يُستبدل في التخزين — المعرّف الحيّ يبقى كما حُفظ (ببادئته) فلا يضيع اختيار القائمة
  if(!__forceModel && savedModel && COHERE_RETIRED_SET.has(String(savedModel).trim().toLowerCase().replace(/^cohere\//, ''))) localStorage.setItem('aiapp_cohere_model', model);
  // If the visitor hasn't entered their own Cohere key, fall back to the server-side
  // proxy which uses the site owner's key (for quick trials without setup).
  if(!apiKey){
    const res = await fetch('/api/cohere', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: stripToPlainMessages(messages), token: authGet('aiapp_auth_token'), guestId: window.getGuestId(), stream: !!onDelta }),
    });
    if(!res.ok && res.status === 404 && model !== COHERE_SAFE_MODEL){ try{ localStorage.removeItem('aiapp_cohere_model'); }catch(e){ __swallow(e, 'cohere:forget'); } return await callCohere(messages, onDelta, COHERE_SAFE_MODEL); } // v-cohere-prefix: مختار محفوظ رُفض 404 = مسح + إعادة بالافتراضيّ مرّة واحدة
    if(!res.ok){
      const errText = await res.text();
      throwProviderError(res.status, errText);
    }
    if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
    const data = await res.json();
    return data.choices[0].message.content;
  }
  const res = await fetch('https://api.cohere.com/compatibility/v1/chat/completions', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey,
    },
    body: JSON.stringify({ model, messages: stripToPlainMessages(messages), temperature: 0.7, stream: !!onDelta }),
  });
  if(!res.ok && res.status === 404 && model !== COHERE_SAFE_MODEL){ try{ localStorage.removeItem('aiapp_cohere_model'); }catch(e){ __swallow(e, 'cohere:forget'); } return await callCohere(messages, onDelta, COHERE_SAFE_MODEL); } // v-cohere-prefix: مختار محفوظ رُفض 404 = مسح + إعادة بالافتراضيّ مرّة واحدة
  if(!res.ok){
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  if(onDelta) return await readOpenAICompatibleStream(res, onDelta);
  const data = await res.json();
  return data.choices[0].message.content;
}

async function fetchClaudeModelList(apiKey){
  const res = await fetch('https://api.anthropic.com/v1/models?limit=1000', {
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
  });
  if(!res.ok) return [];
  const data = await res.json();
  return (data.data || []).map(m => m.id);
}

async function claudeMessagesRequest(apiKey, model, systemMsg, rest, stream, __reqSig){
  return await fetch('https://api.anthropic.com/v1/messages', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
      'anthropic-beta': 'output-128k-2025-02-19',
    },
    body: JSON.stringify({
      model,
      max_tokens: 16000,
      system: systemMsg ? systemMsg.content : undefined,
      messages: rest,
      stream: !!stream,
    }),
  });
}

async function claudeProxyRequest(model, systemMsg, rest, stream, __reqSig){
  return await fetch('/api/claude', {
      signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      system: systemMsg ? systemMsg.content : undefined,
      messages: rest,
      token: authGet('aiapp_auth_token'), guestId: window.getGuestId(),
      stream: !!stream,
      thinking: window.__claudeThinking || undefined,
      premium: (window.__premiumOn === true),
      mode: AI_MODE_NAME(),
    }),
  });
}

/* v-parallel-chats: إشارة الإيقاف لطلب بعينه — صريحة، أو على ردّ النداء (تضعها دالّة الإرسال لطلبها)،
   وإلّا مرآة المحادثة المعروضة كما كان. المحادثات المتوازية لا يوقف إيقافُ إحداها طلبَ الأخرى. */
function __omranReqSig(fn, sig){
  if(sig) return sig;
  if(fn && fn.__signal) return fn.__signal;
  return (typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined;
}
async function callClaude(messages, onDelta){
  const apiKey = localStorage.getItem('aiapp_claude_apikey');
  let model = window.__claudeModelOverride || localStorage.getItem('aiapp_claude_model') || 'claude-sonnet-5';
  const systemMsgsC = messages.filter(m => m.role === 'system');
  const systemMsg = systemMsgsC.length ? { content: systemMsgsC.map(m => m.content).join('\n\n') } : null;
  let rest = messages.filter(m => m.role !== 'system').map(m => {
    if(m.images && m.images.length){
      const content = [{ type: 'text', text: m.content }];
      m.images.forEach(img => {
        const base64 = img.dataUrl.split(',')[1];
        content.push({ type: 'image', source: { type: 'base64', media_type: img.mime, data: base64 } });
      });
      return { role: m.role === 'assistant' ? 'assistant' : 'user', content };
    }
    return { role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content };
  });
  /* v-claude-shape: أنثروبيك يرفض 400 محادثة أولها assistant (كود المشروع
     يوضع كذلك في المقدمة) أو فيها محتوى فارغ أو دوران متتاليان بنفس الدور —
     كان كل رد في مشروع فيه كود يموت على كلود ويتحوّل للاحتياط. */
  rest = rest.filter(m => Array.isArray(m.content) ? m.content.length : String(m.content || '').trim());
  for(let i = rest.length - 1; i > 0; i--){
    if(rest[i].role === rest[i - 1].role && typeof rest[i].content === 'string' && typeof rest[i - 1].content === 'string'){
      rest[i - 1] = { role: rest[i - 1].role, content: rest[i - 1].content + '\n\n' + rest[i].content };
      rest.splice(i, 1);
    }
  }
  if(rest.length && rest[0].role !== 'user') rest.unshift({ role: 'user', content: 'هذا مشروعي الحالي — اعتمد عليه فيما يلي:' });
  // If the visitor hasn't entered their own Claude key, fall back to the server-side
  // proxy which uses the site owner's key (for quick trials without setup).
  if(!apiKey){
    const res = await claudeProxyRequest(model, systemMsg, rest, !!onDelta, (typeof __omranReqSig === 'function') ? __omranReqSig(onDelta) : undefined);
    if(!res.ok){
      const errText = await res.text();
      throwProviderError(res.status, errText);
    }
    if(onDelta) return await readClaudeStream(res, onDelta);
    const data = await res.json();
    return data.content.filter(c => c.type === 'text').map(c => c.text).join('\n');
  }
  let res = await claudeMessagesRequest(apiKey, model, systemMsg, rest, !!onDelta, (typeof __omranReqSig === 'function') ? __omranReqSig(onDelta) : undefined);
  if(!res.ok && res.status === 404){
    // Model not found — auto-discover a working model from this account and retry once.
    const errTextFirst = await res.text();
    if(/model/i.test(errTextFirst) && /not_found/i.test(errTextFirst)){
      const available = await fetchClaudeModelList(apiKey);
      if(available.length){
        const preferred = available.find(id => /sonnet/i.test(id)) || available.find(id => /haiku/i.test(id)) || available[0];
        model = preferred;
        localStorage.setItem('aiapp_claude_model', model);
        const modelInput = document.getElementById('claudeModel');
        if(modelInput) modelInput.value = model;
        res = await claudeMessagesRequest(apiKey, model, systemMsg, rest, !!onDelta, (typeof __omranReqSig === 'function') ? __omranReqSig(onDelta) : undefined);
      } else {
        throwProviderError(404, errTextFirst);
      }
    } else {
      throwProviderError(404, errTextFirst);
    }
  }
  if(!res.ok){
    const errText = await res.text();
    throwProviderError(res.status, errText);
  }
  if(onDelta) return await readClaudeStream(res, onDelta);
  const data = await res.json();
  return data.content.filter(c => c.type === 'text').map(c => c.text).join('\n');
}

// providerKey: 'default' uses the selected default provider (openai/openrouter/gemini/groq/claude/perplexity), or explicitly named
// 🛠️ v528 — المزوّدون الذين تعمل معهم حلقة الأدوات (مُتحقَّق حيًّا).
// Perplexity وحده خارجها عمدًا: موديلات Sonar لا تقبل الأدوات أصلًا (بحثها مدمج).
const TOOL_PROVIDERS = ['claude', 'openai', 'gemini', 'deepseek', 'mistral', 'groq', 'cohere', 'openrouter', 'kimi']; /* v-cohere-tools: Cohere عبر مسار الأدوات (OR_MODELS في chat.js) فيقرأ GitHub ويبحث كالبقيّة · v-openrouter-tools: والمزوّد العامّ كذلك، بالمفتاح نفسه */
/* v-pplx-agent (المالك ١٥ أكتوبر «ابدا في Perplexity»): للمالك Perplexity صار على مسار الأدوات (Agent API بأدوات دوالّ أصليّة — oa-direct)،
   ولغيره يبقى على مساره القديم. كلّ بوّابة تسأل TOOL_PROVIDERS.indexOf(…) فيجيبها هذا وحده بلا لمس مواضعها. */
TOOL_PROVIDERS.indexOf = function(p){ const i = Array.prototype.indexOf.call(this, p); return (i === -1 && p === 'perplexity' && typeof omranOwnerUi === 'function' && omranOwnerUi()) ? this.length : i; };

async function callProviderAI(providerKey, messages, onDelta){
  let effective = providerKey;
  if(providerKey === 'default'){
    effective = localStorage.getItem('aiapp_provider') || (typeof omranDefaultProv === 'function' ? omranDefaultProv() : 'openai'); /* v-grok-first */
  }
  if(effective === 'gemini') return await callGemini(messages, onDelta);
  if(effective === 'groq') return await callGroq(messages, onDelta);
  if(effective === 'claude') return await callClaude(messages, onDelta);
  if(effective === 'openrouter') return await callOpenRouter(messages, onDelta);
  if(effective === 'perplexity') return await callPerplexity(messages, onDelta);
  if(effective === 'mistral') return await callMistral(messages, onDelta);
  if(effective === 'deepseek') return await callDeepSeek(messages, onDelta);
  if(effective === 'cohere') return await callCohere(messages, onDelta);
  /* v-kimi: Kimi على مسار الأدوات وحده (chat.js → Moonshot مباشرةً أو عبر الوسيط). كان أيّ اسم غير معروف يسقط إلى GPT هنا
     فيُكتب الردّ باسم Kimi وهو من GPT.
     v-owner-solo (المالك ٨ أكتوبر): الرمي كان يُسلّم الدور لكلود في «صلّح/خطأ» ودور الاستئذان — الآن هذا المسار يمرّ بالخادم نفسه
     لـKimi (بلا رسالة النظام الثابتة الأولى، كمسار الأدوات في app-09)، فيجيب Kimi أو يُكتب سبب فشله. */
  if(effective === 'kimi'){
    if(typeof window.callChatWithTools !== 'function') throw new Error('kimi: tools path only');
    const __km = await window.callChatWithTools(messages.filter((m, i) => !(i === 0 && m && m.role === 'system')), onDelta, 'kimi');
    return __km.reply;
  }
  return await callOpenAILike(messages, onDelta);
}

async function callAI(messages){
  return await callProviderAI('default', messages);
}

// Providers tried in order after the user's chosen default, skipping ones that
// need a personal API key the visitor hasn't entered (only Perplexity today).
const AUTO_FALLBACK_ORDER = ['claude', 'gemini', 'openai', 'groq'];

// Sends the chat to the user's chosen default provider; if it fails with a
// rate-limit (429) or daily-quota (402) error, automatically retries with the
// next available provider (server-side ones use the owner's keys, so this is
// invisible to the visitor besides a small "🔄 switched" note on the reply).
// Any other kind of error (auth, bad request, etc.) fails immediately instead
// of trying every provider.
// If onDelta is given, the reply streams in live (word by word); onDelta is
// called with the accumulated text so far, and is reset to empty each time a
// new provider is attempted after a fallback switch.
// v262 — 🛡️ شبكة أمان الرفض: يكشف ردود "آسف لا أستطيع" القصيرة من أي مزود
// ويحوّل الطلب بصمت للمزود التالي (محاولتان إضافيتان كحد أقصى لضبط التكلفة).
const REFUSAL_RE = /^(?:[^]{0,60})?(?:(?:آسف|عذر[اً]|أعتذر|المعذرة)[^]{0,80}?(?:لا\s*(?:أستطيع|يمكنني|أقدر)|ما\s*(?:أقدر|أستطيع|يمكنني))|لا\s*(?:أستطيع|يمكنني)\s*(?:مساعدت|تحليل|تقديم|القيام|فعل|تنفيذ|الإجابة)|I['’]?m?\s*(?:am\s*)?sorry,?\s*(?:but\s*)?I\s*can(?:['’]t|not)|I\s*can(?:['’]t|not)\s*(?:help|assist|analyz|provide|do that|answer|comply))/i;
function isRefusalReply(txt){
  const s = String(txt || '').trim();
  return s.length > 0 && s.length < 700 && REFUSAL_RE.test(s.slice(0, 220));
}
// v262 — 🎯 مصنّف التخصص (الوضع الافتراضي فقط): كل مهنة لأستاذها خلف الكواليس.
// محافظ عن قصد: الطب والقانون والبناء والعام تبقى عند Claude (الافتراضي).
/* Short social turns ("مرحبا", "شكرا", "شو رايك") don't need a frontier
   model. Routing them to the fast one is the single biggest cost saving in
   the app, and the user cannot tell the difference on a greeting.
   Deliberately narrow: only very short messages with no question depth. */
const CASUAL_RE = /^(?:\s*)(?:مرحبا|مرحبًا|مرحبتين|هلا وغلا|هلا|هلو|اهلا|أهلا|أهلًا|السلام عليكم|سلام|صباح الخير|مساء الخير|كيف حالك|كيف الحال|كيفك|شلونك|شحالك|شخبارك|شو الأخبار|تمام|تمم|اوك|أوك|اوكي|ok|okay|thanks|thank you|شكرا|شكراً|مشكور|يعطيك العافية|تسلم|باي|مع السلامة|hi|hello|hey|good morning|good evening|how are you)(?:\s|!|\.|؟|\?|,|،)*$/i;

function isCasualTurn(txt){
  const s = String(txt || '').trim();
  if(!s || s.length > 40) return false;
  return CASUAL_RE.test(s);
}

// 🎯 ٦ أغسطس — قائمة المزوّدين مخفيّة على الكمبيوتر، فالتوجيه بالتخصص يعمل للجميع هناك.
// الجوال لم يُلمس: شريطه باق، واختياره الصريح يُحترم كما كان.
function __provUiHidden(){
  try{
    return !document.documentElement.classList.contains('mobile-ui') && window.innerWidth >= 861;
  }catch(e){ return false; }
}
// 🔗 قفل المحادثة: أول مزوّد يُقرَّر لخيط يبقى له حتى نهايته، فلا تتنقّل أجوبة
// الخيط الواحد بين عقول مختلفة. البناء والإصلاح والرؤية استثناء لهذه النوبة وحدها.
function __convLockProvider(conv, decided, oneOff, respectExplicit, deferLock){
  try{
    if(!conv || oneOff || respectExplicit) return decided;
    if(conv.aiProvider) return conv.aiProvider;
    // التحية والمجاملة القصيرة لا تختاران عقل الخيط كله؛ أول طلب فعلي هو الذي يثبّته.
    if(deferLock) return decided;
    conv.aiProvider = decided;
    if(typeof saveState === 'function') saveState();
  }catch(e){ __swallow(e, 'route:convlock'); }
  return decided;
}
// ٦ قواعد التوجيه — الثلاث الأولى كانت موجودة، والثلاث التالية جديدة.
/* v-one-brain: موجّه التخصصات حُذف بقرار المالك — كان يوزّع الأسئلة على
   أربعة عقول مختلفة (سعر/خبر → perplexity بلا أدوات، ترجمة → gemini،
   تحليل → openai) فيتجاوز العقل الواحد وميثاقه وبطاقات مصادره. كل شيء
   الآن للعقل الواحد وأدواته. */
function pickSpecialtyProvider(){ return null; }
// ⏱️ v-fallback-idle — حارس تقدّم لمسار الاحتياط: callProviderAI يبثّ عبر
// onDelta بلا أي مهلة، فلو تعثّر المزوّد بعد المسار الأساسي بقي الطلب معلّقًا
// حتى الحارس الصلب (٥ دقائق) والمستخدم يرى «مافي رد». هذا الحارس يقطع محاولة
// المزوّد بعد صمتٍ فعليّ (لا تدفّق) فينتقل للتالي أو يُظهر خطأً واضحًا سريعًا.
// idle لا total: يُصفَّر مع كل قطعة نصّ تصل، فلا يقطع ردًّا يُكتب فعلًا.
var __FALLBACK_IDLE_MS = 45000;
function __idleGuard(promise, idleMs, getLast){
  return new Promise(function(resolve, reject){
    var done = false;
    var timer = setInterval(function(){
      if(done) return;
      if(Date.now() - getLast() > idleMs){
        done = true; clearInterval(timer);
        reject(new Error('__provider_idle__'));
      }
    }, 2000);
    promise.then(function(v){ if(!done){ done = true; clearInterval(timer); resolve(v); } },
                 function(e){ if(!done){ done = true; clearInterval(timer); reject(e); } });
  });
}
async function callAIWithFallback(messages, onDelta, preferredList, opts){
  /* v-owner-solo (المالك ٨ أكتوبر «أيّ واحد أختاره يكون نفسه، وإذا ما فيه رصيد يكتبلي»): solo = المزوّد الأوّل وحده — لا
     احتياط ولا تحويل بعد ردّ رفض، وفشله يُرمى باسمه وسببه فيظهر في الفقاعة. */
  /* v-owner-solo-all (المالك: «كل واحد بروحه»): المستدعون بلا solo (البناء بالصوت، فاحص التطبيق، أدوات الاستوديوهات…) كانوا للمالك
     على سلسلة مجموعة المزوّد ثمّ كلود/Gemini/GPT/Groq مع تحويل صامت بعد الرفض. للمالك الآن مزوّده المختار وحده، ورسالة النظام
     الأولى عندهم تعليمات المهمّة نفسها (لا نظام التطبيق الثابت) فتبقى. غير المالك كما كان. */
  /* v-religion-chain (المالك ١٧ أكتوبر عن «التفسير الديني»: «اريده نفس قبل… الديانات كلها نفس قبل»): taskPrompt = رسالة النظام
     الأولى موجّه الأداة وهو تعليماتها كلّها. المالك يأخذ فيها السلسلة القديمة نفسها (قبل v-owner-solo-all) — كان مساره الجديد مسار
     المحادثة بمنهج المستودع وخريطته فوق الموجّه — ولا يُحذف الموجّه في مسار Kimi (كان يُنزع ظنًّا أنّه نظام التطبيق الثابت). */
  const __task = !!(opts && opts.taskPrompt);
  const __ownAuto = !(opts && opts.solo) && !__task && typeof omranOwnerUi === 'function' && omranOwnerUi();
  const __solo = !!(opts && opts.solo) || __ownAuto;
  // 🧹 v308: تعقيم نهائي — أي base64 عملاق داخل نص أي رسالة يُستبدل بعلامة
  // قصيرة قبل الإرسال (الصور المرفقة الحقيقية تبقى في حقل images المنفصل).
  try{
    messages = messages.map(m => {
      if(m && typeof m.content === 'string' && m.content.length > 100000){
        const c = m.content.replace(/data:(image|audio|video)\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]{200,}/g, 'data:image/png;base64,EMBEDDED_MEDIA_OMITTED');
        if(c !== m.content) return Object.assign({}, m, { content: c });
      }
      return m;
    });
  }catch(e){ __swallow(e, "misc:app-06-checkout#11"); }
  // v358 — التوجيه بالمجموعات الوظيفية: المزود المختار يوسَّع لسلسلة مجموعته
  // (الاحتياط الصامت يبقى داخل نفس المجموعة أولًا)، ثم بقية المزودين كشبكة أمان أخيرة.
  const __sel = localStorage.getItem('aiapp_provider') || (typeof omranDefaultProv === 'function' ? omranDefaultProv() : 'openai'); /* v-grok-first */
  const __grp = (typeof FUNCTIONAL_GROUPS !== 'undefined' && FUNCTIONAL_GROUPS[__sel]) ? FUNCTIONAL_GROUPS[__sel] : [__sel];
  const head = (preferredList && preferredList.length) ? preferredList : __grp;
  const order = __solo ? head.slice(0, 1) : [...head, ...AUTO_FALLBACK_ORDER.filter(p => !head.includes(p))];
  let lastErr = null;
  let firstErr = null;     // v-img-err: خطأ المزوّد الأوّل (المطلوب) — هو السبب الحقيقيّ حين يفشل الجميع
  let firstProv = '';
  let firstRefusal = null; // أول رد رفض (نرجعه فقط إذا رفض الجميع)
  let refusalTries = 0;    // حد أقصى محاولتين إضافيتين بعد الرفض
  let errSwitched = false; // التبديل بسبب عطل/ضغط فقط هو اللي يظهر للمستخدم
  /* v-limit-chain-stop: مرآة PAID_PROVIDERS في tier.js — بعد 402 subscribeOnly (المدفوع مقفل أمام غير المشترك) لا يُسأل مدفوع آخر */
  const __paidProv = ['claude', 'openai', 'deepseek', 'cohere', 'perplexity'];
  let __skipPaid = false;
  for(const providerKey of order){
    if(__skipPaid && __paidProv.indexOf(providerKey) !== -1) continue;
    try{
      // Shown for every provider — the silent spinner was the reason Gemini
      // and GPT felt "dead" next to Claude, which had its own thinking output.
      try{
        if(((onDelta && onDelta.__status) || window.__chatStatus) && !((onDelta && onDelta.__status) || window.__chatStatus).isReleased()){
          /* v-prov-status-i18n (شكوى المالك: «يكتب…» عربية بجانب اسم مترجم): سطر
             الحالة يتبع لغة الواجهة كبقية النصوص. */
          ((onDelta && onDelta.__status) || window.__chatStatus).phase('💭', (typeof functionalLabel === 'function' ? functionalLabel(providerKey) : providerKey) + ' ' + t('provTypingSuffix'));
        }
      }catch(e){ console.warn('[status] provider phase failed', e); }
      var __lastProg = Date.now();
      var __od = function(full){ __lastProg = Date.now(); if(onDelta) onDelta(full); };
      __od.__signal = onDelta && onDelta.__signal; /* v-parallel-chats: إشارة الطلب تعبر الغلاف */
      /* v-owner-solo (فحص المزوّدين ٨ أكتوبر): للمالك المسار القديم («صلّح/خطأ» مع كود، دور الاستئذان، فشل مسار الأدوات) كان يرسل
         لكلّ مزوّد موديلًا غير الذي في القائمة (Gemini بمعرّف الوسيط إلى Google فيرفض، Mistral Small بدل Medium، GPT-4o-mini بدل GPT-6،
         Sonnet بدل Haiku…) ويصف صورته لـGemini أو يسقطها. الآن يمرّ بالخادم لمزوّده نفسه كالمسار العاديّ (بلا رسالة النظام الثابتة
         الأولى، كمسار الأدوات)، فالمزوّد والموديل والصورة ورسالة الفشل واحدة. Perplexity خارج مسار الأدوات فيبقى على مساره. */
      const __viaChat = __solo && TOOL_PROVIDERS.indexOf(providerKey) !== -1 && typeof window.callChatWithTools === 'function';
      if(__viaChat && opts && opts.toolsErr) throw opts.toolsErr; // v-owner-solo: مسار الأدوات لهذا المزوّد فشل للتوّ — لا طلب ثانٍ يكرّر أدواته (تفويض/رفع/صورة)
      const reply = __viaChat
        ? (await window.callChatWithTools(messages.filter((m, i) => __ownAuto || !(i === 0 && m && m.role === 'system')), __od, providerKey, { noTools: true })).reply
        : await __idleGuard((__task && providerKey === 'kimi' && typeof window.callChatWithTools === 'function')
            ? window.callChatWithTools(messages, __od, 'kimi', { noTools: true }).then(function(r){ return r && r.reply; }) // v-religion-chain: الموجّه يصل Kimi، بلا أدوات المستودع (كمسار المالك القديم)
            : callProviderAI(providerKey, messages, __od), __FALLBACK_IDLE_MS, function(){ return __lastProg; });
      // 🛡️ v309: رد فارغ = فشل → جرّب المزود التالي (يمنع الفقاعة الخفية)
      if(!String(reply || '').trim()){ lastErr = new Error(t('providerError')); continue; }
      if(!__solo && isRefusalReply(reply) && refusalTries < 2){
        if(!firstRefusal) firstRefusal = { reply, providerKey };
        refusalTries++;
        continue; // 🛡️ تحويل صامت للمزود التالي — بدون أي رسالة للمستخدم
      }
      return { reply, providerKey, switched: errSwitched && providerKey !== head[0], requestedKey: head[0] };
    }catch(err){
      // الإلغاء قرار المستخدم، لا عطل مزوّد. لا نحوّله إلى مزوّد آخر وإلا بدا
      // زر الإيقاف معطّلًا واستمر الرد سرًّا بعد الضغط عليه.
      if((err && err.name === 'AbortError') ||
        (((onDelta && onDelta.__signal) || ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : null)) || {}).aborted){ /* v-parallel-chats: إشارة هذا الطلب */
        if(err && err.name === 'AbortError') throw err;
        const abortErr = new Error('Generation stopped');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      lastErr = err;
      if(!firstErr){ firstErr = err; firstProv = providerKey; }
      // A silent switch means the user gets different quality with no
      // explanation and blames the app. Say it plainly.
      // نسمّي من فشل ولماذا. الرسالة العامة كانت تترك المستخدم يرى مزوّدًا
      // غير الذي اختاره بلا تفسير — فيظنّ أن الاختيار معطّل، والحقيقة أن
      // المزوّد المختار فشل وأُخفي فشله.
      if(__solo){
        // v-owner-solo: لا مزوّد بعده؛ الرسالة قصيرة كرسالة الخادم — «ما عندي رصيد» أو «ما قدرت أردّ الحين — خطأ N».
        if(err && !err.ownerStop){
          try{
            const __st = err.status || Number((String(err.message || '').match(/^chat (\d{3})\b/) || [])[1]) || 0;
            /* v-claude-code-level C9 (لقطة المالك ١١ أكتوبر: «⚠️ ما قدرت أردّ الحين» ×٣ بلا شيء): خطأ بلا رقم كان يُمحى سببه — الآن سطره القصير */
            const __m = String((err && err.message) || ''), __why = __st ? '' : /stalled|__chat_idle__|__chat_no_headers__/.test(__m) ? 'ما وصل شي من الخادم' : /empty reply/.test(__m) ? 'رجع الردّ فارغًا' : /^chat error: /.test(__m) ? 'عطل في الخادم: ' + __m.slice(12, 140) : /Failed to fetch|NetworkError|network|Load failed|^chat: cut/i.test(__m) ? 'انقطع الاتّصال' : ''; /* v-turn-close: انقطاع المجرى بعد بدئه */
            err.message = (__st === 402 || /credit|balance|billing|insufficient_quota|payment/i.test(String(err.upstreamText || ''))) ? 'ما عندي رصيد' : ('ما قدرت أردّ الحين' + (__st ? ' — خطأ ' + __st : (__why ? ' — ' + __why : '')));
          }catch(e){ __swallow(e, 'fallback:solo-msg'); }
        }
        throw err;
      }
      /* v-limit-chain-stop (تدقيق ١٨–١٩ أكتوبر: طلب بناء بعد الحدّ = ٤ طلبات كلّها 402، و«التفسير الديني» ٥): حدّنا اليوميّ في سلّة
         مشتركة لكلّ المزوّدين — لا يجيب غيره، فتقف السلسلة هنا بلا «الاحتياط فشل أيضًا». حدّ محرّك الكود (engine_limit) يكمل كما كان
         (v-model-lock)، و402 subscribeOnly يتخطّى بقيّة المدفوعين فيصل غير المشترك إلى المجّانيّين. */
      if(err && err.planLimit && !err.subscribeOnly && !err.engineLimit){ if(firstRefusal) break; throw err; } // ردّ رفض سابق يبقى جوابًا كما كان
      if(err && err.planLimit && err.subscribeOnly) __skipPaid = true;
      try{
        if(((onDelta && onDelta.__status) || window.__chatStatus)){
          const who = (typeof functionalLabel === 'function' ? functionalLabel(providerKey) : providerKey);
          const why = (err && (err.status ? ('HTTP ' + err.status + (err.upstreamText ? ' — ' + err.upstreamText.slice(0, 80) : '')) : String(err.message || '').slice(0, 70))) || t('provUnknownReason');
          /* v-prov-status-i18n: رسالة التعثر بلغة الواجهة لا بالعربي دائمًا. */
          ((onDelta && onDelta.__status) || window.__chatStatus).note('⚠️', who + ' ' + t('provFailSwitch').replace('{why}', why));
          console.warn('[fallback] ' + providerKey + ' failed:', err);
        }
      }catch(e){ console.warn('[status] fallback note failed', e); }
      if(err && (err.status === 429 || err.status === 402 || err.status >= 500)){ errSwitched = true; continue; }
      // 🛡️ v309: أي فشل آخر (نفاد رصيد المزود 400/401/403، عطل شبكة...) —
      // تحويل صامت للمزود التالي بدل إظهار خطأ أو رد فارغ للمستخدم.
      continue;
    }
  }
  if(firstRefusal) return { reply: firstRefusal.reply, providerKey: firstRefusal.providerKey, switched: false, requestedKey: head[0] };
  /* v-img-err (لقطة المالك: دور صورة فشل على كلّ السلسلة فظهر خطأ Groq الأخير «نموذج
     لا يوجد» وحده): الخطأ المعروض هو خطأ المزوّد الأوّل المطلوب — السبب الحقيقيّ —
     ويُلحق به فشل آخر مزوّد باختصار، لا العكس. */
  if(firstErr && lastErr && firstErr !== lastErr){
    try{
      const __who = (typeof functionalLabel === 'function' ? functionalLabel(order[order.length - 1]) : order[order.length - 1]);
      const __isAr = (typeof lang === 'undefined' || lang === 'ar');
      firstErr.message = String(firstErr.message || '') + '\n' + (__isAr ? ('(الاحتياط فشل أيضًا — ' + __who + ': ') : ('(fallback failed too — ' + __who + ': ')) + String(lastErr.message || '').replace(/\s+/g, ' ').slice(0, 140) + ')';
    }catch(e){ __swallow(e, 'fallback:first-err'); }
    throw firstErr;
  }
  throw lastErr || new Error(t('providerError') + ' - fallback');
}

// ⚠️ ٦ أغسطس — سجل الأخطاء الحقيقي، ١١ حادثة: «sendPrompt is not defined». الدالة
// تُعرَّف في app-09، بعد هذا الملفّ. في الحزمة الواحدة يكفي رفع التصريح، أمّا
// الملفّات المقسّمة فسكربتات مستقلّة لا رفع بينها: الإسناد المباشر كان يضع undefined
// فيموت زرّ الإرسال صمتًا. الربط المتأخّر يُصلح الحالتين.
$('#btnSend').onclick = (e) => { if(typeof sendPrompt === 'function') return sendPrompt(e); };
// إبراز سهم الإرسال عند الكتابة
window.__updateSendReady = () => {
  const hasAttach = (typeof pendingAttachments !== 'undefined') && pendingAttachments.length > 0;
  $('#btnSend').classList.toggle('ready', $('#prompt').value.trim().length > 0 || hasAttach);
};
$('#prompt').addEventListener('input', window.__updateSendReady);
// v209: صندوق الكتابة يبدأ بسطر واحد صغير ويكبر تلقائيًا مع الكتابة فقط
(function(){
  const p = $('#prompt');
  /* v-composer-tall: الصندوق مستطيل مستدير (لا كبسولة) عند وجود مرفق أو أكثر من سطر */
  function syncTall(){
    try{
      var box = document.getElementById('composerBox'); if(!box) return;
      var strip = document.getElementById('attachStrip');
      var tall = (parseInt(p.style.height, 10) || 0) > 46 || !!(strip && strip.childElementCount > 0);
      box.classList.toggle('omTall', tall);
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-06-checkout:2687'); /* guard-ok — cosmetic */ }
  }
  window.__composerSyncTall = syncTall;
  function autoGrow(){
    /* v-tap-fast: قياس scrollHeight يعيد تخطيط الصفحة كلها مع كل حرف —
       سطر واحد قصير والارتفاع أصلًا على الأدنى → لا قياس إطلاقًا. */
    var v = p.value;
    if(p.__omMinH && v.indexOf('\n') === -1 && v.length < 20){
      if(p.style.height !== p.__omMinH){ p.style.height = p.__omMinH; syncTall(); }
      return;
    }
    p.style.height = 'auto';
    var h = Math.min(p.scrollHeight, 110) + 'px';
    p.style.height = h;
    if(v === '') p.__omMinH = h;
    syncTall();
  }
  p.addEventListener('input', autoGrow);
  window.__promptAutoGrow = autoGrow;
  autoGrow();
})();
$('#prompt').addEventListener('keydown', e => {
  if(e.key === 'Enter' && !e.shiftKey){
    e.preventDefault();
    sendPrompt();
  }
});

/* ───────── تأكيد قبل صرف النقاط ─────────
   الخادم يرجع 428 مع السعر بدل التنفيذ الصامت. هنا نعرضه ونعيد الطلب
   بـ confirmed:true فقط بعد موافقة صريحة. */
async function postWithConfirm(url, payload){
  const send = (body) => fetch(url, {
    method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body),
    signal: ((typeof __omranReqSig === 'function') ? __omranReqSig(typeof onDelta !== 'undefined' ? onDelta : null, typeof __reqSig !== 'undefined' ? __reqSig : null) : ((typeof genAbortController !== 'undefined' && genAbortController) ? genAbortController.signal : undefined)),
  });
  let res = await send(payload);
  if(res.status !== 428) return res;

  let q = {};
  try { q = await res.json(); } catch(e){ console.warn('[confirm] bad quote', e); }
  const isEn = (typeof AL === 'function' && AL() === 'en');
  const msg = q.message_ar || ((isEn ? 'This will cost ' : 'هذه العملية تخصم ')
    + (q.cost || '?') + (isEn ? ' points' : ' نقطة') + (q.label ? ' (' + q.label + ')' : '') + '.');
  const okToSpend = confirm(msg + '\n' + (isEn ? 'Continue?' : 'أكمل؟'));
  if(!okToSpend) return res;
  return await send(Object.assign({}, payload, { confirmed: true }));
}


/* v-autorenew-toggle (المالك ٢ أكتوبر «خاصيّة في الاشتراكات تلغي الاشتراك الشهريّ — خصم شهريّ ولا عاديّ — زرّ يفتح ويغلق
   في أوّل الصفحة»): زرّ واحد أعلى «خطط الأسعار». للشراء الجديد: مفعّل = اشتراك شهريّ متجدّد، متوقّف = شهر واحد (الافتراضيّ).
   ولمن عنده اشتراك متجدّد فعلًا: الإيقاف يوقف التجديد عند نهاية الشهر المدفوع (لا استرجاع ولا قطع)، والتفعيل يعيده.
   حالة الزرّ تُقرأ من Stripe عند فتح الإعدادات إن وُجد اشتراك، وإلّا من التفضيل المحفوظ. */
function autoRenewPref(){ try{ return localStorage.getItem('aiapp_autorenew') === '1'; }catch(e){ return false; } }
function autoRenewHintText(on){ return t(on ? 'autoRenewOnHint' : 'autoRenewOffHint'); }
/* v-lock-subs (cli-money-10): مفعّل ولا اشتراك متجدّد عند Stripe (اشترى بـApple/Google Pay أو PayPal — دفعة لشهر) كان يقول «يتجدّد اشتراكك»
   فتسقط باقته بعد ٣٥ يومًا وهو يظنّها تتجدّد. noSub = ردّ الخادم subs=0: النصّ يقول إنّ التجديد للشراء القادم بالبطاقة وحدها. */
function setAutoRenewUI(on, noSub){
  const chk = document.getElementById('chkAutoRenew'), hint = document.getElementById('autoRenewHint');
  if (chk) chk.checked = !!on;
  /* v-i18n-14: النصّ كان يُكتب مرّة قبل وصول ملفّ اللغة فيبقى إنجليزيًّا (مسح اللغات: ١٢ لغة) — data-i18n تجعل applyLanguage يحدّثه */
  if (hint) { hint.setAttribute('data-i18n', on ? 'autoRenewOnHint' : 'autoRenewOffHint'); hint.textContent = autoRenewHintText(!!on); }
  /* v-lock-subs (cli-money-10) × v-i18n-14 (v-audit-main): مفعّل ولا اشتراك متجدّد — نصّ «للشراء القادم بالبطاقة» بمفتاحه، فيحدّثه applyLanguage بالمفتاح نفسه */
  if (hint && on && noSub) { hint.setAttribute('data-i18n', 'axLkSubsRenewCardOnly'); hint.textContent = t('axLkSubsRenewCardOnly'); }
}
async function autoRenewCall(on){
  const tk = authGet('aiapp_auth_token');
  if (!tk) return null;
  const r = await fetch('/api/account?action=auto-renew', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(on === undefined ? { token: tk } : { token: tk, on: !!on }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
  return j;
}
async function syncAutoRenewUI(){
  setAutoRenewUI(autoRenewPref());
  try{
    const j = await autoRenewCall();
    if (j && j.subs > 0){ localStorage.setItem('aiapp_autorenew', j.on ? '1' : '0'); setAutoRenewUI(j.on); }
    else if (j && autoRenewPref()) setAutoRenewUI(true, true); // v-lock-subs (cli-money-10)
  }catch(e){ __swallow(e, 'checkout:autorenew-sync'); }
}
(function wireAutoRenew(){
  const chk = document.getElementById('chkAutoRenew');
  if (!chk || chk.dataset.wired === '1') return;
  chk.dataset.wired = '1';
  setAutoRenewUI(autoRenewPref());
  chk.addEventListener('change', async () => {
    const on = chk.checked;
    const prev = autoRenewPref();
    try{ localStorage.setItem('aiapp_autorenew', on ? '1' : '0'); }catch(e){ __swallow(e, 'checkout:autorenew-save'); }
    setAutoRenewUI(on);
    try{
      const j = await autoRenewCall(on);
      if (j && j.subs > 0){
        const d = j.periodEnd ? new Date(j.periodEnd * 1000).toLocaleDateString(lang === 'ar' ? 'ar-AE' : undefined) : '';
        settingsToast(on ? t('autoRenewResumed') : t('autoRenewStopped').replace('{date}', d));
      } else if (j && on) setAutoRenewUI(true, true); // v-lock-subs (cli-money-10): لا اشتراك يتجدّد الآن — التجديد للشراء القادم بالبطاقة
    }catch(e){
      __swallow(e, 'checkout:autorenew-set');
      try{ localStorage.setItem('aiapp_autorenew', prev ? '1' : '0'); }catch(e2){ __swallow(e2, 'checkout:autorenew-revert'); }
      setAutoRenewUI(prev);
      settingsToast(t('autoRenewFailed'));
    }
  });
})();
