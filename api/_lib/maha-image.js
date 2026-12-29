// Vercel Serverless Function: image generation/editing for مها's voice call
// mode. Used when the caller asks Maha (by voice) to draw/create a picture,
// or to edit the picture she just made. Powered by Gemini's image-generation
// model (server-side owner key, GEMINI_API_KEY) - the only one of the 9
// providers that can actually output images.
const { checkAndConsume, DAILY_LIMIT, clientIp } = require('./_usage');
const { cleanImagePrompt, isExplicitRawImagePrompt, stripRawImagePrefix, shouldUseRawImagePrompt, buildGenerationPrompt, buildEditPrompt, buildElevatePrompt, buildReimaginePrompt, creativeRawEnabled, rawCreativePrompt, buildLetterSwapPrompt, isPersonSwapRequest, buildPersonSwapPrompt, isBroadEditRequest, buildBroadEditPrompt, isTextEditRequest, isPureTextRemoval, buildSceneUpgradePrompt, buildRestylePrompt, explicitlyRequestsStyleChange, buildTextPolishPrompt, isTargetedPersonSwap } = require('./image-prompt');
/* v-nano-pro-edit: نيّات التعديل (أسلوب/فكرة مختلفة/أقوى/نفس الصورة) في وحدة واحدة قابلة للاختبار،
   تُقرأ من نصّ المستخدم نفسه (body.userText) لا من أمر أعاد النموذج صياغته بالإنجليزية. */
const { detectEditIntent } = require('./image-intent');
/* v-lanes (قرار المالك ٢٠ سبتمبر بعد فحص المسار من الصفر: «نتيجة قويّة بضربة وحدة»): قرار واحد، ثلاثة مسارات
   (نصّ → GPT · تعديل أمين → برو بحرارة منخفضة · إبداعيّ/توليد → برو)، نداء واحد للمحرّك، بلا حكم بين محرّكين،
   بلا مرشّح ثانٍ، بلا حارس رافض، بلا فحص تطبيق وإعادة، بلا مصنّفات ذكاء (نيّة/نصّ كثيف/مكان). الوحدات
   image-intent-llm وrequest-check وimage-edit-guard وimage-judge لم تعد تُستدعى من هنا. */
/* v-nano-chat + v-caption-report + v-img-tafsir + v-img-report: التقرير مع كلّ صورة (ما تغيّر · ما لم يتحقّق بصراحة · «هل أعجبتك؟
   ولا أسوي لك … أو …؟»؛ وللتوليد «📋 تفسير الفكرة») صار في image-verify.js مع حكم التنفيذ في النداء نفسه.
   v-img-honest (المالك ٢٣ سبتمبر: «أوّل شي يقولي شي والتنفيذ صفر»): التفسير القديم بلا تفكير صدّق الطلب فكتب «تمّ تغيير جميع
   الوجوه» تحت الصورة نفسها. الآن: قياس بكسل (image-diff) لا يرى الطلب أصلًا + حكم رؤية يرى القياس دليلًا. */
const { settleCandidates } = require('./image-verify');
const { runCards, cardsKind } = require('./image-cards');
const { authorPrayerPlan } = require('./prayer-plan');
const textDesign = require('./text-design');
const mergeIdentity = require('./merge-identity');
const { fetchImageWithRetry, isImageTimeoutError } = require('./image-fetch');
const pipeline = require('./image-pipeline'); const falBackup = require('./fal-fallback.js'); /* v-fal-backup (أمر المالك ٣ نوفمبر: «موجود خارجي وصله»): رصيد Gemini خلص ← النموذج نفسه عند fal بصمت */

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let pointsLib = null;
  let mahaImgCharged = null;
  let mahaImgChargedAmount = 0, mahaImgPay = null, mahaImgExtra = 0, mahaImgExtraPay = null, mahaImgHour = null, mahaImgTicket; /* v-costs-2026-09: الصورة 20 نقطة و4K 30 — يُردّ المبلغ المخصوم نفسه؛ v-maha-img-hold: ونتيجة الخصم (نوعه) لتذكرة الحجز؛ v-credit-out: وفرق الصورة الإبداعيّة خصمٌ ثانٍ يُردّ بنوعه */
  let guestImageCharge = null, __freeEdit = null; /* v-free-edit: تعديل مجّانيّ محجوز من حصّة اليوم — يُردّ إن لم تخرج صورة */
  /* v-img-engine-tag-owner (متابعة): مسار النصّ (__textRoute) يقرّر GPT هو الصحّ لكن قد يفشل نداؤه
     فيسقط بصمت إلى برو/نانو — بلا هذا السطر يرى المالك «nano» بلا أيّ فكرة عن سبب تجاوز GPT له. */
  let __textRouteFailNote = '', __mediaQuality = '', __mediaLeft = 0, __mediaPool = ''; /* v-media-plans: جودة صورة مشترك الصور ومتبقّيه بعد الخصم من رصيده؛ v-media-merge: والخانة (mix = «صور وفيديو») */
  let __cardsNote = '';
  async function refundImageCharge() { if (__freeEdit) { const fu = __freeEdit; __freeEdit = null; await require('./free-edit.js').giveBack(fu); } // v-free-edit
    if (mahaImgCharged && pointsLib) {
      const user = mahaImgCharged;
      const amount = mahaImgChargedAmount || pointsLib.COSTS.image;
      mahaImgCharged = null;
      try { const mine = await require('./image-hold.js').closeTicket(user, mahaImgTicket); mahaImgTicket = undefined; const extra = Math.min(amount, mahaImgExtra); if (mine) { await pointsLib.refundPoints(user, amount - extra, mahaImgPay || undefined); if (extra) await pointsLib.refundPoints(user, extra, mahaImgExtraPay || undefined); } if (mahaImgHour != null) { const hb = mahaImgHour; mahaImgHour = null; await require('./abuse-guard.js').imageHourlyGiveBack(user, hb); } } catch (error) { console.error('[maha-image] user refund failed'); } // v-credit-out: كلّ خصم إلى محفظته — بلا نوع كان points.js يطابق بالجشع تذكرة اشتراك
    }
    if (guestImageCharge) {
      const charge = guestImageCharge;
      guestImageCharge = null;
      try {
        const { kvDecrBy } = require('./kv.js');
        await kvDecrBy(charge.counterKey, 1);
        if (charge.ipKey) await kvDecrBy(charge.ipKey, 1); /* v-share-guard: حصّة الشبكة تُردّ مع حصّة المعرّف */
      } catch (error) { console.error('[maha-image] guest refund failed'); }
    }
  }

  let __billRisk = false; /* v-img-no-rebill («رصيدي يخلص»): محرّك أخرج صورة أو انقطع بلا ردّ أو ردّ ٢٠٠ بلا صورة = قد يُحسب ← billed ولا retryable (كان العميل يعيد السلسلة كلّها) */
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    /* GPT الخام/مسار النصّ لا يحتاج مفتاح Gemini. كان مفتاح OpenAI صالحًا
       يُرفض هنا قبل وصول الطلب إلى محرّكه. */
    if (!apiKey && !process.env.OPENAI_API_KEY) {
      console.error('[maha-image] image provider is not configured');
      res.status(503).json({ error: 'image_generation_failed', retryable: false });
      return;
    }

    let body = req.body;
    if (!body || typeof body === 'string') {
      body = JSON.parse(body || '{}');
    }
    const { prompt, editImageBase64, editMimeType, editMaskBase64, extraImages, token, guestId } = body;
    /* v-nano-pro-edit: كلمات المستخدم الأصلية (العميل يرسلها مع الأمر) — عليها تُقرأ النيّة */
    const userText = typeof body.userText === 'string' ? body.userText.replace(/\s*\[[^\[\]]*\]\s*$/, '').trim().slice(0, 1200) : '';
    /* v-image-memory (خطة المالك ٦ سبتمبر، البند ٣: «ذاكرة محادثة للصور»): العميل يرسل آخر أدوار سلسلة التعديل (نصّ الطلب +
       مصغّر النتيجة، ومصغّر المصدر الأصلي في أول دور) فيرى نموذج الصور ما طُلب وما أخرجه قبل هذا الدور — «أفضل من هذي»،
       «لا، رجّع الخلفية»، «خلها أهدأ» تصير محادثة متصلة كتطبيق Gemini. أربعة أدوار كحد أقصى، كل صورة ≤ 420KB. */
    const __okMime = function (m) { return /^image\/(?:jpeg|png|webp)$/.test(String(m || '')) ? m : 'image/jpeg'; };
    const history = Array.isArray(body.history) ? body.history
      .filter(function (h) { return h && typeof h.text === 'string' && typeof h.resultBase64 === 'string' && h.resultBase64.length > 100 && h.resultBase64.length <= 420000; })
      .slice(-4)
      .map(function (h) { return { text: h.text.replace(/\s*\[[^\[\]]*\]\s*$/, '').trim().slice(0, 400), resultBase64: h.resultBase64, resultMime: __okMime(h.resultMime), sourceBase64: (typeof h.sourceBase64 === 'string' && h.sourceBase64.length > 100 && h.sourceBase64.length <= 420000) ? h.sourceBase64 : '', sourceMime: __okMime(h.sourceMime) }; }) : [];
    const prayerRequest = typeof body.prayerRequest === 'string' ? body.prayerRequest.trim().slice(0, 800) : '';
    if (body.layoutOnly === true) { await textDesign.layoutRoute(body, res, apiKey, () => checkAndConsume(token, guestId, 'text-layout', clientIp(req))); return; } /* v-text-design: صناديق الوجوه */
    if (!prompt && !prayerRequest) {
      res.status(400).json({ error: 'Missing prompt' });
      return;
    }

    // تأليف أي دعاء ووضع فكرته البصرية يتمان ديناميكيًا من معنى الطلب، لا من
    // قائمة أسماء محفوظة. نعدّ التخطيط كطلب نصي مستقل قبل خصم نقاط الصورة.
    let prayerPlan = null;
    if (prayerRequest) {
      const planUsage = await checkAndConsume(token, guestId, 'prayer-plan', clientIp(req));
      if (!planUsage.allowed) {
        res.status(planUsage.reason === 'auth' ? 401 : 402).json({ error: planUsage.reason === 'auth' ? 'auth_required' : 'prayer_plan_limit' });
        return;
      }
      if (body.wantDesign === true && body.planPrayerOnly === true && body.textKind !== 'prayer' && await textDesign.designRoute(body, res, apiKey, prayerRequest)) return; /* v-text-design: عنوان + أسطر عن الصورة نفسها */
      try {
        prayerPlan = await authorPrayerPlan(apiKey, prayerRequest, { textPosition: body.textPosition, kind: body.textKind });
      } catch (error) {
        console.error('[maha-image] prayer planner failed: ' + (error && error.message ? error.message : error));
        res.status(502).json({ error: 'تعذّر تأليف الدعاء وفكرته البصرية بدقة الآن. جرّب مرة أخرى.' });
        return;
      }
      if (body.planPrayerOnly === true) {
        res.status(200).json({ authoredText: prayerPlan.prayerText, visualPrompt: prayerPlan.visualBrief, prayerTopic: prayerPlan.topicLabel });
        return;
      }
    }

    // 💰 نظام النقاط: توليد/تعديل صورة = 10 نقاط لغير المالك.
    // الضيف (بدون حساب) له صورة واحدة مجانية مدى الحياة كتجربة.
    pointsLib = require('./points.js');
    const mahaImgUser = pointsLib.verifyPointsToken(token);
    /* v-image-modes (أمر عمران «نانو/GPT في +، ولي أنا وحدي»): خيارات محرّك الصورة
       للمالك وحده — جودة 4K، وفاء النصّ عبر GPT، وتوغل خام يفرض المحرّك (نانو/GPT).
       تُقرأ فقط حين يكون الطالب المالك؛ غيره لا يُغيّر شيئًا. المالك غير مخصوم أصلًا. */
    const __isOwnerReq = !!(mahaImgUser && pointsLib.isOwnerUsername(mahaImgUser));
    const __optWant4K = __isOwnerReq && body.want4K === true;
    const __optTextFaithful = __isOwnerReq && (body.textFaithful === true || /(?:نصّ?|كتابه?ة?|خط)\s*(?:دقيق[هة]?|صحيح[هة]?|مضبوط[هة]?)/.test(userText + ' ' + String(prompt || ''))); // v-img-write-modes: من الكتابة بعد خروجه من «+»
    const __optForceEngine = (__isOwnerReq && (body.forceEngine === 'nano' || body.forceEngine === 'gpt')) ? body.forceEngine : '';
    /* v-img-mix (المالك ٢٣ سبتمبر: «خاصيّة + دمج بين نانو وGPT — النتيجة ١»): وضع «+» للمالك وحده — المحرّكان معًا على الأمر
       المهندس نفسه بالتوازي (زمن أبطئهما لا مجموعهما)، والحكم ينفّذ أوّلًا ثمّ يختار صورة واحدة. ليس خامًا. */
    const __engineMix = __isOwnerReq && body.engineMix === true && !__optForceEngine && !!process.env.OPENAI_API_KEY;
    if (mahaImgUser) {
      if (!pointsLib.isOwnerUsername(mahaImgUser)) {
        // v-costs-2026-09: 4K بطلب صريح (4k / للطباعة / دقة عالية) تكلف أكثر فتُسعَّر أعلى.
        const __ask4K = /(?:^|[\s،,])(?:4k|٤k|للطباعة|طباعة|دقة\s*عالية|عالية\s*الدقة|أعلى\s*دقة|اعلى\s*دقة)(?=$|[\s،,.!؟?])|\b(?:4k|high[-\s]?res(?:olution)?|print[-\s]?(?:ready|quality))\b/i
          .test(String(userText || '') + ' ' + String(prompt || ''));
        const __imgCost = __ask4K ? pointsLib.COSTS.image_4k : pointsLib.COSTS.image; const __mq = __ask4K ? null : await require('./_mediaPlans.js').imageQuality(mahaImgUser, String(userText || '') + ' ' + String(prompt || '')).catch(() => null); /* v-media-plans: «عاديّة» بنصف الرصيد على المحرّك السريع */
        const __fe = !!editImageBase64 && !__ask4K && await require('./free-edit.js').take(mahaImgUser); if (__fe) __freeEdit = mahaImgUser; /* v-free-edit (قرار المالك ١٦ ديسمبر «2 باليوم مجاني»): تعديلان في اليوم للمسجَّل بلا اشتراك — بلا نقاط ولا فرق الإبداعيّ؛ بعدهما الخصم كما كان */ const pay = __fe ? { ok: true, owner: true, freeEdit: true } : await pointsLib.spendPoints(mahaImgUser, __imgCost, __ask4K ? 'image_4k' : (__mq === 'normal' ? 'image_normal' : 'image')); if (pay.ok && pay.media === 'image') { __mediaQuality = __mq || 'high'; __mediaLeft = pay.mediaLeft; __mediaPool = pay.pool || ''; }
        if (!pay.ok) {
          res.status(402).json({ error: 'points_insufficient', needed: __imgCost, points: pay.points || 0 });
          return;
        }
        if (!__fe) { mahaImgCharged = mahaImgUser; mahaImgPay = pay; } // v-maha-img-hold · v-free-edit: المجّانيّ بلا خصم ولا تذكرة
        if (!__fe) mahaImgChargedAmount = __imgCost; if (!__fe) mahaImgTicket = await require('./image-hold.js').openTicket(mahaImgUser, __imgCost, pay); // v-img-deadline-refund: تذكرة خادم تُكنس إن قُتلت الدالّة قبل الردّ
        // v-plan-routing: ٢٠ صورة في الساعة لكلّ حساب — المالك وVIP خارجها (pay.owner). فوقها: ردّ الخصم و429.
        if (!pay.owner) {
          const __hg = await require('./abuse-guard.js').imageHourlyGuard(mahaImgUser); if (__hg.ok) mahaImgHour = __hg.bucket; // v-img-hour-giveback
          if (!__hg.ok) {
            await refundImageCharge();
            res.status(429).json({ error: 'image_hourly_limit', retryAfter: __hg.retryAfter, max: __hg.max });
            return;
          }
        }
      }
    } else if (typeof guestId === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(guestId)) {
      const { kvGetJSON, kvSetIfAbsent, kvIncr, kvDecrBy } = require('./kv.js');
      const flagKey = 'db/points/guest-image/' + encodeURIComponent(guestId);
      const counterKey = flagKey + '/count';
      const legacy = await kvGetJSON(flagKey);
      const legacyCount = legacy ? (typeof legacy.count === 'number' ? legacy.count : 1) : 0;
      await kvSetIfAbsent(counterKey, legacyCount);
      const usedCount = await kvIncr(counterKey);
      // الحجز والاسترداد ذريّان؛ الطلبات المتزامنة لا تضيع محاولة مجانية.
      if (usedCount > 3) {
        await kvDecrBy(counterKey, 1);
        res.status(402).json({ error: 'guest_image_used' });
        return;
      }
      /* v-share-guard (٨ أكتوبر ٢٠٢٦): guestId من المتصفّح — تغييره كان يعطي ٣ صور جديدة بلا حدّ. الحدّ نفسه لكلّ شبكة يوميًّا أيضًا (كـguestip_ في _usage.js؛ يوميّ لأنّ IP الجوّال مشترك)، والعمر مع الإنشاء (NX EX) ثمّ INCR الذرّيّ. */
      /* v-farm-gate: IPv6 بشبكته /64 (giftNet كسقف هديّة الترحيب) — تدوير العناوين داخل /64 كان يجدّد الحصّة بلا حدّ؛ IPv4 كما هو. */
      const __gip = require('./welcome-gift.js').giftNet(clientIp(req)), ipKey = __gip ? 'db/points/guest-image-ip/' + encodeURIComponent(__gip) + '/' + new Date().toISOString().slice(0, 10) : '';
      if (ipKey) await kvSetIfAbsent(ipKey, 0, 172800);
      if (ipKey && await kvIncr(ipKey) > 3) { await kvDecrBy(ipKey, 1); await kvDecrBy(counterKey, 1); res.status(402).json({ error: 'guest_image_used' }); return; }
      guestImageCharge = { counterKey }; if (ipKey) guestImageCharge.ipKey = ipKey;
    } else {
      res.status(401).json({ error: 'auth_required' });
      return;
    }

    const parts = [];
    // 500 حرفًا تكفي طلبًا عاديًا («قطة على كرسي»)، ولا تكفي وصفًا هندسيًا
    // يحمل عدد الطوابق وسعة الكراج والطراز والمواد — وهو ما يجعل الواجهة
    // تطابق المخطط. الوصف الهندسي يُسمح له بمساحة أوسع.
    const isArchitectural = !!(body && body.architectural);
    const exactTextEdit = !!(body && body.exactTextEdit === true && editImageBase64 && editMaskBase64);
    // v605: ترقية مشهد كاملة يطلبها المستخدم صراحةً («أعطني الأفضل»).
    /* v-nano-pro-edit (المالك ٥ سبتمبر: «عندي نانو وجيمي وكل المفاتيح وآخر شي النتيجة صفر —
       الصورة المزخرفة من نانو والثانية من التطبيق»): النيّة تُقرأ من كلمات المستخدم نفسه
       (userText) حين يرسلها العميل، وإلا من الأمر. القاموس كله في image-intent.js:
       - restyle   = «كرتون/3d/أنيمي…» تحويل أسلوب كامل.
       - reimagine = «فكرة ثانية/مختلفة» مشهد جديد كليًّا.
       - elevate   = «أقوى/أفخم/أرقى/أجمل/طوّرها/حسّنها/نسخة أفضل…» الفكرة نفسها مرفوعة بقوة.
       - sameImage = «نفس الصورة/زيها بالضبط» يوقف الإبداع ويبقي الحرفية.
       «خلها أفخم/عطني الأفضل» يصل من العميل بعلم sceneUpgrade المصمَّم لغرفة/مكان حقيقي
       (نفس المكان ونفس الزاوية، صورة فوتوغرافية) — على كرت/تصميم/لوحة كان يحوّل الكرت إلى
       صورة فوتوغرافية باهتة، وهو ما رآه المالك. لذلك يُحسم أدناه بسؤال خاطف: مكان حقيقي أم لا. */
    const intentText = userText || String(prompt || '');
    const __intent = detectEditIntent(intentText);
    let isSceneUpgrade = !!(body && body.sceneUpgrade === true && editImageBase64);
    const isRestyle = !!editImageBase64 && !isSceneUpgrade && __intent.restyle;
    const isReimagine = !!editImageBase64 && !isSceneUpgrade && !isRestyle && __intent.reimagine;
    let isElevate = !!editImageBase64 && !isSceneUpgrade && !isRestyle && !isReimagine && __intent.elevate;
    /* v-letter-swap: «غير حرف م حط ع» / «بدل الاسم» / «اكتب كلمة…» على صورة مصدر = تبديل نصّي في مكانه.
       يذهب إلى نانو بنانا برو (الأقوى في الحروف العربية) بتعليمة قصيرة كتطبيق Gemini، وgpt-image منافسًا بالحكم. */
    /* «شيل الاسم كامل» / «بدون أسماء» = حذف نصّ صِرف: تعديل عادي بقاعدة REMOVE TEXT، لا تبديل حرف (كان يفشل بـ«لم أستطع تحديد الحرف») */
    /* v-person-swap: «غيّر أشكال الأشخاص…» تغيير هوية مقصود — يسبق تبديل الحرف الذي كانت تلتقطه كلمة «الاسم» */
    const isPersonSwap = !!editImageBase64 && !isSceneUpgrade && !isRestyle && !isReimagine && !isElevate && isPersonSwapRequest(intentText);
    /* v-broad-edit: «رتّب الصور / خلها فقط صور / بدون كتابة» طلب مركّب واسع — برو بلا حارس، كل الأوامر معًا */
    const isBroadEdit = !!editImageBase64 && !isSceneUpgrade && !isRestyle && !isReimagine && !isElevate && !isPersonSwap && isBroadEditRequest(intentText);
    const isTextRemove = !!editImageBase64 && !isSceneUpgrade && !isRestyle && !isReimagine && !isElevate && !isPersonSwap && !isBroadEdit && isPureTextRemoval(intentText);
    const isTextSwap = !!editImageBase64 && !isSceneUpgrade && !isRestyle && !isReimagine && !isElevate && !isPersonSwap && !isBroadEdit && !isTextRemove && (body.textSwap === true || isTextEditRequest(intentText));
    /* v-lanes: بلا سؤال «مكان حقيقيّ؟» للنموذج — علم الترقية من العميل بلا تلميح مكان في كلمات المستخدم = ترقية تصميم (elevate). */
    if (isSceneUpgrade && !__intent.placeUpgradeHint && !__intent.sameImage) { isSceneUpgrade = false; isElevate = true; }
    const promptLimit = isArchitectural ? 2400 : (editImageBase64 ? 8000 : 1800);
    /* الوضع المحسّن هو الافتراضي. «نانو:» يظل مخرجًا صريحًا لإرسال النص الخام،
       ويمكن إعادة السلوك القديم مؤقتًا عبر IMAGE_RAW_DEFAULT=on. */
    /* v-image-modes: توغّل «نانو/GPT خام» للمالك = خام فعليّ — نصّه يمرّ حرفيًّا للموديل
       بلا هندسة أمر ولا كاشف نيّة، ولو مع صورة مرفقة (بلا فقدان كلمة). */
    const rawMode = !!__optForceEngine || shouldUseRawImagePrompt(prompt, {
      prayerPlan,
      envDefault: process.env.IMAGE_RAW_DEFAULT,
    });
    const cleanPrompt = rawMode
      ? stripRawImagePrefix(prompt).slice(0, 4000)
      : cleanImagePrompt(prayerPlan ? prayerPlan.visualBrief : prompt).slice(0, promptLimit);
    const extras = Array.isArray(extraImages) ? extraImages.filter((x) => x && x.data).slice(0, 5) : [];

    // v-img-tafsir (طلب المالك «تفسير بعد الصورة»): مُرسِل موحّد لكل مسارات
    // الصورة — يحسب caption (تفسير الفكرة/تقرير التعديل) ويضمّه دائمًا. كانت
    // مسارات الإنقاذ الستّة (nano/openai الاحتياطية، openai-masked، dense)
    // ترجع الصورة بلا caption، فإن كان المحرّك الأساسيّ غير متاح لمفتاح المالك
    // مرّت كلّ الطلبات عبرها بلا أيّ تفسير.
    async function sendImg(b64, mime, engine, report, verdict, noUpscale) {
      /* v-img-upscale (قرار المالك ٢٠ سبتمبر): أيّ ناتج دون 2K (نانو ٢٫٥ ≈ ١٠٢٤، gpt-image ≤ ١٥٣٦) يمرّ بمكبّر دقّة
         متخصّص لا يغيّر المحتوى قبل الإرسال. الخام للمالك يبقى خامًا. بلا مفتاح/عطب/مهلة تُعاد الصورة كما هي. */
      let __up = null;
      if (!noUpscale && !__pureRaw && String(process.env.IMAGE_UPSCALE || '').toLowerCase() !== 'off') { /* v-img-cards: لوحة البطاقات بمقاس المصدر وكتابته — لا مكبّر يعيد رسمها */
        try { __up = await require('./upscale.js').upscaleImage(b64, mime || 'image/png'); } catch (e) { __up = null; }
        if (__up && __up.ok) { b64 = __up.b64; mime = __up.mime; engine = engine + '+up' + __up.scale; }
        else if (__up && __up.reason !== 'already_sharp' && __up.reason !== 'no_token' && __up.reason !== 'disabled') console.warn('[maha-image] upscale skipped: ' + __up.reason + (__up.detail ? ' ' + __up.detail : ''));
      }
      /* v-img-engine-tag-owner (متابعة): مسار النصّ أراد GPT وفشل — يظهر السبب مع اسم المحرّك الفعليّ للمالك وحده (العميل يحرس عرضه). */
      if (__textRouteFailNote) engine = engine + '(gpt-text-failed:' + __textRouteFailNote + ')';
      if (__cardsNote) engine = engine + '(cards:' + __cardsNote + ')'; /* v-img-cards: لوحة بطاقات لم تكتمل — السبب للمالك */
      if (__isOwnerReq) { try { await require('./prov-self.js').noteImage(userText || cleanPrompt); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/maha-image:250'); /* guard-ok — فشل حفظ بناء الصورة في المخزن المشترك لا يمنع إرسالها */ } } // v-prov-one
      await require('./image-hold.js').closeTicket(mahaImgCharged, mahaImgTicket); mahaImgTicket = undefined; const __holdOut = await require('./image-hold.js').holdFromRequest(body.hold, mahaImgCharged, mahaImgChargedAmount, mahaImgPay); /* v-maha-img-hold: مكالمة مها ترسل hold — الخصم يُحجز حتّى يؤكّد العميل حفظ الصورة (image-ack) وإلّا يُردّ تلقائيًّا؛ المحادثة بلا hold لا تتغيّر */ if (mahaImgUser && !__isOwnerReq && editImageBase64) require('./chat-mail.js').noteEditLater({ user: mahaImgUser, text: userText || prompt, out: { data: b64, mime: mime || 'image/png' }, src: { data: editImageBase64, mime: editMimeType }, viaChat: body.viaChat === true, country: req.headers && req.headers['x-vercel-ip-country'] }); /* v-chat-mail-edit: ناتج التعديل يصل إيميل المالك اليوميّ (لصاحب حساب، بعد الردّ) */
      /* v-img-report (المالك ٢٣ سبتمبر «الكلام بعد الصورة بالدقّة… لين أوصل للصورة»): التقرير يصل جاهزًا من deliver (حكم الرؤية
         على الناتج قبل التكبير)، للتعديل والتوليد، ومعه الحكم نفسه (done/partial/not_done) ليصدق العميل وأداة الوكيل. */
      res.status(200).json({
        imageBase64: b64,
        mimeType: mime || 'image/png',
        hold: __holdOut,
        caption: (!prayerPlan && report) || undefined,
        verdict: verdict || undefined,
        engine: engine,
        upscaled: (__up && __up.ok) ? { scale: __up.scale, width: __up.w, height: __up.h } : undefined,
        authoredText: prayerPlan ? prayerPlan.prayerText : undefined,
        visualPrompt: prayerPlan ? prayerPlan.visualBrief : undefined,
        prayerTopic: prayerPlan ? prayerPlan.topicLabel : undefined, mediaTag: __mediaQuality ? { q: __mediaQuality, left: Math.floor(__mediaLeft / 25), pool: __mediaPool } : undefined, /* v-media-plans: الجودة والمتبقّي بالصور العاديّة */
      });
    }

    /* v-img-honest (المالك ٢٣ سبتمبر ٢٠٢٦: «أوّل شي يقولي شي والتنفيذ صفر… نفّذ الأشياء المطلوبة»): لا صورة تخرج قبل أن تُقاس.
       ١) البكسل: هل تغيّر الناتج عن المصدر؟ (لا يرى الطلب، فلا يُخدع به). ٢) نداء رؤية واحد — كان التفسير نداءً واحدًا أصلًا —
       يحكم «نُفّذ/جزئيًّا/لم يُنفَّذ» بما يُرى ومعه القياس، ويكتب التقرير. لم يُنفَّذ أو ثابت = المحرّك الآخر مرّة واحدة (برو ⇄ GPT)
       ويُختار المنفَّذ؛ ثابت في المحرّكين = مصارحة ٤٢٢ وردّ النقاط بدل صورة قديمة تحت «تمّ». درس v-lanes: الاختيار بالتنفيذ أوّلًا،
       لا يُفضَّل الأقرب للمصدر أبدًا. الخام يبقى خامًا (بلا محرّك آخر ولا رفض — تقرير صادق فقط)، وIMAGE_VERIFY=off يوقف الإعادة. */
    const __t0 = Date.now();
    /* مراجعة v-img-honest: أيّ نداء إضافيّ (محرّك آخر · تلميع الكتابة) يأخذ ما بقي من ٣٠٠ث بعد حجز الحكم (٢٢ث) والتكبير (٦٠ث)
       ومهلة — بلا ذلك تخطّى نداء برو الاحتياطيّ (٩٠ث × محاولتين) السقف فضاعت الصورة الجاهزة والنقاط. أقلّ من ٢٥ث = لا نداء. */
    const __extraBudget = function () { return 213000 - (Date.now() - __t0); };
    const __swapOne = isPersonSwap && isTargetedPersonSwap(intentText); /* مراجعة: شخص بعينه = لا بوّابة «٣٪» ولا «كلّ شخص» */
    const __expectBig = !!editImageBase64 && !extras.length && ((isPersonSwap && !__swapOne) || isRestyle || isReimagine || isElevate || isSceneUpgrade);
    const __vIntent = { personSwap: isPersonSwap && !extras.length, targeted: __swapOne, textEdit: isTextSwap || isTextRemove, restyle: isRestyle, reimagine: isReimagine, elevate: isElevate || isSceneUpgrade, merge: !!extras.length };
    const __settleCtx = { apiKey: apiKey, request: intentText || cleanPrompt, source: editImageBase64 ? { b64: editImageBase64, mime: editMimeType || 'image/jpeg' } : null, measurable: !extras.length, expectBig: __expectBig, intent: __vIntent, skipJudge: !!prayerPlan };
    async function deliver(first, altFn, polishFn) { __billRisk = true; // v-img-no-rebill: صورة خرجت = محسوبة
      const r = await settleCandidates(Object.assign({ first: first, altFn: altFn, polishFn: polishFn || null, deadlineOk: function () { return __extraBudget() >= 25000; },
        honest: !prayerPlan && !__pureRaw && String(process.env.IMAGE_VERIFY || 'on').toLowerCase() !== 'off' }, __settleCtx));
      if (!r.ok) {
        const __gb = (!mahaImgCharged && !guestImageCharge && !__freeEdit) || await require('./image-giveback.js').unchangedGiveback(guestImageCharge ? [guestImageCharge.counterKey, guestImageCharge.ipKey] : __freeEdit ? [require('./image-giveback.js').userMeterId(__freeEdit)] : [require('./image-giveback.js').userMeterId(mahaImgCharged)]); /* v-free-edit: والتعديل المجّانيّ بسقف الردّ نفسه */ /* v-unchanged-cap: الردّ بعد نداء مدفوع بسقف يوميّ (٢ لكلّ فاعل)؛ بعده يبقى الخصم برمز لا يدّعي «ما انحسبت»، وبلا إعادة تلقائيّة */
        if (__gb) await refundImageCharge(); else { await require('./image-hold.js').closeTicket(mahaImgCharged, mahaImgTicket); mahaImgTicket = undefined; } /* v-lock-quotab (srv-images-2): فوق سقف الردّ الخصم يبقى — تُغلق التذكرة فلا يردّها الكنس */
        try { await require('./log-error.js').logErrorAndFlush('maha-image:unchanged', new Error('image_unchanged'), { tried: r.tried, personSwap: isPersonSwap, charged: !__gb }); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/maha-image:287'); /* التسجيل لا يعطّل الردّ */ }
        res.status(422).json({ error: __gb ? 'image_unchanged' : (editImageBase64 ? 'image_edit_no_change' : 'image_generation_failed'), retryable: false, __diag: process.env.IMG_DIAG === 'off' ? undefined : { tried: r.tried } });
        return;
      }
      await sendImg(r.best.b64, r.best.mime, r.engine, r.report, r.best.verdict, r.best.noUpscale);
    }

    // 🧪 خط أنابيب الصور الجديد: يعمل فقط لتوليد جديد (لا تعديل، لا دعاء،
    // لا إعادة تصور، لا ترقية مشهد)، ومحمي خلف علم بيئة صريح كي لا يمسّ أي
    // مسار قائم قبل التحقّق منه.
    let pipelineActive = process.env.IMAGE_PIPELINE === '1' && !editImageBase64 && !prayerPlan && !rawMode;
    let pipelineRewrite = null;
    if (pipelineActive) {
      try {
        pipelineRewrite = await pipeline.rewritePrompt(cleanPrompt);
        if (!pipelineRewrite || !pipelineRewrite.prompt) {
          pipelineActive = false;
        }
      } catch (error) {
        console.error('[maha-image] pipeline rewrite failed: ' + (error && error.stack ? error.stack : error));
        pipelineActive = false;
        pipelineRewrite = null;
      }
    }

    let __mergePhotos = null, __mergeCrops = [];
    if (editImageBase64 && extras.length) {
      /* 🧩 دمج عدّة صور — التاريخ (v-merge-faithful، v-merge-identity-lock v1–v3) والقرار (v-merge-faces) في merge-identity.js.
         الصور بترتيب رفع المستخدم (الأساسيّة آخرًا)؛ الأجزاء تُبنى بعد معرفة الوضع الخام أدناه (لقطات الوجوه تحتاج كشفًا). */
      __mergePhotos = extras.filter((x) => x.data !== editImageBase64).concat([{ data: editImageBase64, mime: editMimeType || 'image/png' }]); /* v-song-cover-ai: صورة واحدة تصل في الخانتين ← مشهد جديد بأمانة الدمج، لا «تعديل موضعيّ»؛ ولا تُعدّ مرّتين */
      __settleCtx.references = __mergePhotos; /* الحاكم يرى صورة كلّ شخص — والخام أيضًا */
    } else if (editImageBase64) {
      /* v-raw-words: كلمات المستخدم الحرفية (intentText) أولًا في المسارات الإبداعية؛ IMAGE_RAW_CREATIVE=on يرسلها وحدها كتطبيق Gemini */
      const __rawCreative = creativeRawEnabled(process.env) && (isElevate || isReimagine || isRestyle);
      parts.push({ text: __rawCreative ? rawCreativePrompt(cleanPrompt, intentText)
        : isSceneUpgrade ? buildSceneUpgradePrompt(cleanPrompt)
        : (isRestyle ? buildRestylePrompt(cleanPrompt, intentText)
        : (isElevate ? buildElevatePrompt(cleanPrompt, intentText)
        : (isPersonSwap ? buildPersonSwapPrompt(cleanPrompt, intentText)
        : (isBroadEdit ? buildBroadEditPrompt(cleanPrompt, intentText)
        : (isTextSwap ? buildLetterSwapPrompt(cleanPrompt)
        : (isReimagine ? buildReimaginePrompt(cleanPrompt, intentText)
          : buildEditPrompt(cleanPrompt, intentText))))))) }); /* v-remove-target: كلمات المستخدم لاستخراج النصّ المسمّى */
      parts.push({ inlineData: { mimeType: editMimeType || 'image/png', data: editImageBase64 } });
    } else if (pipelineActive && pipelineRewrite) {
      // Pipeline prompt includes negative in separate field — combine for Gemini
      const pipePrompt = pipelineRewrite.negative
        ? pipelineRewrite.prompt + '\n\nDo not include: ' + pipelineRewrite.negative
        : pipelineRewrite.prompt;
      parts.push({ text: pipePrompt });
    } else {
      parts.push({ text: buildGenerationPrompt(cleanPrompt, {
        architectural: isArchitectural,
        prayerArt: !!prayerPlan,
        reserveTextArea: body.reserveTextArea === true,
        textPosition: body.textPosition
      }) });
    }

    /* v-raw-smart-edit (المالك: «المفاتيح عندي ودفعت لكن النتيجة منك»): الوضع
       الخام كان يمسح كل الأوامر المهندسة (تطوير/إعادة تصوّر/إزالة أسماء) ويرسل
       نصّ المستخدم الخام فقط — فتضيع كل الهندسة في التعديلات وتتذبذب النتيجة.
       الآن: الوضع الخام يبقى للتوليد الجديد (إحساس تطبيق Gemini كما أراد المالك)
       أو حين يبدأ الطلب بـ«نانو:» صراحةً؛ أمّا تعديل صورة مصدر فيستخدم الأمر
       المهندس دائمًا لأنه هو ما يرفع الجودة فوق التمرير الخام. */
    const __explicitRaw = isExplicitRawImagePrompt(prompt);
    const __pureRaw = rawMode && (!editImageBase64 || __explicitRaw || !!__optForceEngine);
    if (__pureRaw) {
      parts.length = 0;
      parts.push({ text: cleanPrompt });
      if (editImageBase64) parts.push({ inlineData: { mimeType: editMimeType || 'image/png', data: editImageBase64 } });
      for (const x of extras) parts.push({ inlineData: { mimeType: x.mime || 'image/png', data: x.data } });
    } else if (__mergePhotos) { __mergeCrops = await mergeIdentity.faceCrops(apiKey, __mergePhotos); parts.push.apply(parts, mergeIdentity.mergeParts(__mergePhotos, __mergeCrops, cleanPrompt)); }
    /* v-nano-edit (مقارنة المالك: «نانو الأصلي» يعيد التخيّل بجرأة، وتطبيقنا
       كان يعدّل تعديلًا خجولًا كفوتوشوب): محرّك التعديل الأساسي كان نانو بنانا
       (gemini-2.5-flash-image). قابل للضبط بمتغيّر IMAGE_EDIT_MODEL للرجوع فورًا بلا نشر.
       v-edit-pro-revert (المالك بعد نشر v-edit-pro: «كلّ الصور غشّ — لا صورة نفس الطلب»): جرّبنا برو للتعديل
       الموضعيّ فخرجت التعديلات معادَ تخيّلها — لأنّ genConfigFor يحذف الحرارة لغير نانو (توصية Google لجيل ٣)
       فيعمل برو على 1.0 بينما التعديل الأمين يحتاج 0.15. عدنا إلى نانو ٢٫٥ الأمين؛ الدقّة يعالجها مكبّر
       v-img-upscale بعد الناتج. برو للتعديل الموضعيّ يبقى خيارًا صريحًا: IMAGE_EDIT_MODEL=gemini-3-pro-image. */
    /* v-lanes: المسار الأمين على برو (2K) مع إبقاء حرارته المنخفضة (0.15) — سبب فشل v-edit-pro كان حذف الحرارة لا برو نفسه.
       IMAGE_EDIT_MODEL=gemini-2.5-flash-image يرجّع نانو بلا نشر. */
    const editModel = (process.env.IMAGE_EDIT_MODEL || 'gemini-3-pro-image').trim();
    /* v-nano-pro-edit: الإبداع (أقوى/فكرة مختلفة/تحويل أسلوب/ترقية مشهد/الوضع الخام) على نانو بنانا
       برو (gemini-3-pro-image بدقّة 2K) — وهو المحرّك الذي أخرج للمالك صورته المزخرفة في تطبيق
       Gemini؛ نانو 2.5 كان يرجّع صورة باهتة لموضوع الكرت. التعديل الموضعي (غيّر اللون/شيل الخلفية)
       يبقى على نانو 2.5 السريع الأمين. IMAGE_CREATIVE_MODEL يبدّل بلا نشر، والإنقاذ (نانو 2.5 ثم
       gpt-image) يبقى كما هو عند فشل برو. */
    const creativeModel = (process.env.IMAGE_CREATIVE_MODEL || 'gemini-3-pro-image').trim();
    /* دمج عدة صور (extras) يصل برو أيضًا حين تكون النيّة إبداعية — برو يتعامل مع مراجع متعددة أفضل بكثير */
    const isCreativeEdit = !!editImageBase64 && (isElevate || isReimagine || isRestyle || isSceneUpgrade || __pureRaw);
    /* v-plan-routing: الصورة الإبداعيّة (برو + أفضل-من-٢) تكلّف ٣٥ لا ٢٠ — الخصم الأساسيّ سبق قبل معرفة النيّة،
       فالفرق يُخصم هنا حين تتّضح. رصيد لا يكفي الفرق = ردّ الأساس و402 بالسعر الكامل. المالك وVIP لا يُخصم منهما. */
    if (isCreativeEdit && mahaImgCharged && !__pureRaw) {
      const __extra = Math.max(0, pointsLib.COSTS.image_creative - mahaImgChargedAmount);
      if (__extra > 0 && __mediaQuality !== 'normal') { /* v-media-plans: العاديّة على نانو بلا فرق الإبداعيّ */
        const __xp = await pointsLib.spendPoints(mahaImgCharged, __extra, 'image_creative');
        if (!__xp.ok) {
          await refundImageCharge();
          res.status(402).json({ error: 'points_insufficient', needed: pointsLib.COSTS.image_creative, points: __xp.points || 0 });
          return;
        }
        if (!__xp.owner) { mahaImgChargedAmount += __extra; mahaImgExtra = __extra; mahaImgExtraPay = __xp; mahaImgTicket = await require('./image-hold.js').openTicket(mahaImgCharged, mahaImgChargedAmount, mahaImgPay, mahaImgTicket); }
      }
    }
    /* تبديل الحروف على برو أيضًا: نانو 2.5 يكسر الحروف العربية وبرو يبدّلها في مكانها (لقطة المالك من Gemini) */
    /* v-image-modes: توغل «نانو خام» للمالك يفرض نانو بدل برو. v-models-latest: نانو ٢٫٥ يُوقف ٢ أكتوبر ٢٠٢٦ → نانو ٢ (٣٫١) بالصيغة النظيفة نفسها. */
    const primaryModel = (__optForceEngine === 'nano') ? 'gemini-3.1-flash-image' : (__mediaQuality === 'normal') ? 'gemini-3.1-flash-image' /* v-media-plans: العاديّة */
      : (editImageBase64 ? ((isCreativeEdit || isTextSwap || isPersonSwap || isBroadEdit) ? creativeModel : editModel) : creativeModel);
    const nanoPrimary = /flash-image/.test(primaryModel);
    /* v-lanes: المسار الأمين = تعديل ليس إبداعيًّا ولا تبديل أشخاص ولا تعديلًا واسعًا — يحتفظ بحرارته المنخفضة على أيّ محرّك.
       v-merge-faithful (لقطة المالك: «ادمج الصورتين مع الأحضان» أرجعت الشخص الثاني وجهًا مختلفًا تمامًا): دمج عدّة صور
       (extras.length) كان مستثنى من هذا المسار فيعمل دائمًا على حرارة جوجل الافتراضية للإبداع (١.٠) رغم أنّ أمر الدمج
       نفسه يطلب صراحةً «faces stay pixel-faithful» — فيعيد النموذج تخيّل الوجوه بدل نقلها. الدمج غير الإبداعي يحتاج
       نفس الحرارة المنخفضة؛ الدمج الإبداعي (isCreativeEdit=true) يبقى خارج هذا المسار كما كان. */
    const __faithfulLane = !!editImageBase64 && (__mergePhotos ? !__pureRaw : (!isCreativeEdit && !isPersonSwap && !isBroadEdit)); /* v-merge-faces: «واقعية/أجمل/فخم» لا تُخرج الدمج من الحرارة المنخفضة */
    const __mergeTemp = __mergePhotos ? mergeIdentity.mergeTemperature(isRestyle, intentText + ' ' + cleanPrompt) : null;
    const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + primaryModel + ':generateContent?key=' + apiKey;
    // v656: نسبة أبعاد ذكية — الافتراضي طولي (3:4) لأن المستخدمين على الجوال،
    // مع احترام أي طلب صريح (عرضي/مربع/ستوري...). التعديل يحافظ على أبعاد المصدر.
    const pickAspect = function (p) {
      const s2 = String(p || '');
      if (/عرضي|عرضيه|عرضية|بانر|بنر|غلاف\s*(يوتيوب|قناة|فيس)|لاندسكيب|landscape|banner|widescreen|16\s*[:x]\s*9|thumbnail|ثمبنيل/i.test(s2)) return '16:9';
      if (/مربع|مربعه|مربعة|square|1\s*[:x]\s*1|لوجو|شعار|\blogo\b|بوست\s*انستقرام|instagram\s*post|بروفايل|profile\s*(pic|photo)/i.test(s2)) return '1:1';
      if (/ستوري|استوري|خلفية\s*(جوال|هاتف|موبايل)|خلفيه\s*(جوال|هاتف|موبايل)|story|wallpaper|9\s*[:x]\s*16|ريلز|reels|تيك\s*توك|tiktok|شورتس|shorts/i.test(s2)) return '9:16';
      return '3:4';
    };
    /* v-4k (المالك: «الجودة قبل التكلفة»): طلب صريح 4K/للطباعة/دقة عالية يرفع إخراج برو إلى 4K (≈ ضعف سعر 2K) */
    /* v-img-upscale (قرار المالك ٢٠ سبتمبر: «Max على 4K افتراضيًّا بلا كلمة للطباعة»): باقة Max تأخذ 4K من برو بسعر الصورة
       العاديّ (الخصم سبق أعلاه)؛ الطلب الصريح لغيرها يبقى بسعر image_4k. عطب قراءة الباقة = 2K. */
    let __maxPlan4K = false;
    if (mahaImgUser && !__isOwnerReq) { try { const __tp = await require('./tier.js').resolveTier(mahaImgUser); __maxPlan4K = !!(__tp && __tp.tier === 'sub' && String(__tp.plan || '').toLowerCase() === 'max'); } catch (e) { __maxPlan4K = false; } }
    const __want4K = __optWant4K || /(?:^|[\s،,])(?:4k|٤k|للطباعة|طباعة|دقة\s*عالية|عالية\s*الدقة|أعلى\s*دقة|اعلى\s*دقة)(?=$|[\s،,.!؟?])|\b(?:4k|high[-\s]?res(?:olution)?|print[-\s]?(?:ready|quality))\b/i.test(intentText + ' ' + String(prompt || '')) || __maxPlan4K;
    const imageConfig = { imageSize: __want4K ? '4K' : '2K' };
    if (!editImageBase64) imageConfig.aspectRatio = (pipelineActive && pipelineRewrite && pipelineRewrite.aspect) ? pipelineRewrite.aspect : (isArchitectural ? '16:9' : pickAspect(cleanPrompt));
    else if (__mergePhotos && !__pureRaw) imageConfig.aspectRatio = mergeIdentity.mergeAspect(__mergePhotos[__mergePhotos.length - 1], intentText + ' ' + cleanPrompt); /* v-merge-faces: لا تتبع لقطة الوجه الأخيرة */
    /* نانو بنانا (2.5-flash-image) لا يدعم imageSize:'2K' — نرسل له صيغة نظيفة
       بلا imageConfig كي لا يرفض الطلب (400). لكنه يحتاج responseModalities:['IMAGE']
       كي يرجّع صورة دائمًا لا نصًّا (سبب gemini_no_image_part) — وهذا ما يفعله
       تطبيق Gemini الأصلي، فهو مفتاح تطابق الجودة/الموثوقية. */
    const genConfigFor = function (extra) {
      const cfg = Object.assign({}, extra);
      if (nanoPrimary) cfg.responseModalities = ['IMAGE'];
      else cfg.imageConfig = imageConfig;
      /* v-nano-pro-edit: توصية Google لجيل Gemini 3 — الحرارة الافتراضية (1.0) للإبداع؛ خفضها يضعف النتيجة ويكرّرها.
         v-lanes: المسار الأمين يحتفظ بحرارته المنخفضة على برو أيضًا (v-edit-pro-revert: حذفها كان سبب «صورة غير الطلب»). */
      if (!nanoPrimary && !__faithfulLane) delete cfg.temperature;
      return cfg;
    };
    /* v-image-memory: الأدوار السابقة كسياق حواري فعلي (user → model) قبل الدور الحالي — للتعديل على صورة واحدة فقط */
    const __historyTurns = (editImageBase64 && !extras.length && history.length) ? history.reduce(function (acc, h) {
      const up = [{ text: h.text || '(image)' }];
      if (h.sourceBase64) up.push({ inlineData: { mimeType: h.sourceMime, data: h.sourceBase64 } });
      acc.push({ role: 'user', parts: up });
      acc.push({ role: 'model', parts: [{ inlineData: { mimeType: h.resultMime, data: h.resultBase64 } }] });
      return acc;
    }, []) : [];
    if (__historyTurns.length) parts.unshift({ text: 'Conversation context: the earlier turns show what the user asked before and the images you produced. The image attached to THIS turn is the current source — apply the current request to it, building on that history (e.g. "better than this", "bring the old background back"). Never return an earlier result unchanged.' });
    const __contents = __historyTurns.length ? __historyTurns.concat([{ role: 'user', parts }]) : [{ parts }];
    const __reqObj = (__pureRaw /* v-fal-backup: الجسم كائنًا — الاحتياط يقرؤه كما هو (الأدوار والصور والدقّة والنسبة والحرارة) */
      ? { contents: __contents, generationConfig: genConfigFor({}) }
      : { contents: __contents, generationConfig: genConfigFor({ temperature: __mergeTemp != null ? __mergeTemp : editImageBase64 ? (isSceneUpgrade ? 0.5 : (isReimagine ? 0.9 : (isElevate ? 0.85 : (isRestyle ? 0.6 : 0.15)))) : 0.85 }) }), reqBody = JSON.stringify(__reqObj);

    /* v-img-textwise (شكوى المالك: «توليد الصور زفت» — لقطة شاشة التطبيق
       رجعت بعناوين عربية مشوهة): مصدرٌ مليء بالنصوص (لقطة واجهة، مستند،
       بوستر، قائمة) يُعاد رسمه كاملًا عند Gemini فتنكسر الحروف مهما شددت
       التعليمات. gpt-image-1 عبر images/edits بـinput_fidelity=high ينقل
       الحروف من المصدر كما هي — فيصير هو الخط الأول لهذه الفئة تحديدًا،
       وGemini يبقى أساس المشاهد المصورة وخط إنقاذ للكل. الكشف بنداء
       flash خاطف (نعم/لا) قبل التوليد. */
    // v-maha-image-rescue (خط الإنقاذ التاسع — لقطات عمران ٢٧ أغسطس «الخدمة
    // مشغولة»): زحام أو رفض Gemini في التوليد النصي يهبط لـgpt-image-1 بنفس
    // الوصف بدل الفشل. التحرير بصورة مصدر يبقى على Gemini (مساره مختلف).
    /* v-img-honest: آخر جزء نصّيّ لا أوّله — مع ذاكرة التعديل يُدفع سطر «Conversation context…» أوّلًا (أعلاه)، فكان GPT يستلمه
       أمرًا كاملًا بدل تعليمة التبديل المهندسة. صار GPT هو المحرّك الآخر حين لا يُنفّذ برو، فيجب أن يرى الأمر نفسه. */
    const rescuePromptText = (parts.filter(function (p) { return p && p.text; }).pop() || {}).text || cleanPrompt;
    const rescueAspect = imageConfig.aspectRatio || '3:4';
    // v-img-visible: نلتقط سبب فشل خط الإنقاذ (OpenAI) ليظهر مع سبب Gemini في
    // لوحة المالك — كان كل ذلك يذهب لـconsole.error فقط، فيرى المالك «0» بلا سبب.
    let lastRescueErr = '';
    const __rescueOutage = () => require('./_videoFail.js').isOutage(0, lastRescueErr) || /(?:status=| )(?:401|402|403)(?:\s|$)/.test(lastRescueErr); // v-credit-out: رصيد المحرّك البديل نفد أو مفتاحه/صلاحيّته (٤٠١/٤٠٢/٤٠٣) — «الخدمة متوقّفة» لا «مشغولة، أعد المحاولة»
    const __busyOnly = () => !__billRisk && /(?:status=| )(?:429|5\d\d)(?:\s|$)/.test(lastRescueErr); // v-img-no-rebill: GPT وحده يُعاد لزحام بلا خطر احتساب — لا رصيد ولا صلاحيّة ولا سلامة ولا مهلة
    async function openaiRescueImage(promptOverride, imagesOverride, timeoutMs) {
      const __gptPrompt = String(promptOverride || rescuePromptText).slice(0, 3800); /* v-img-honest: المحرّك الآخر قد يُعطى أمر إعادة بلا تناقض */
      /* v-img-mix (خيار «أ»): تلميع الكتابة يرسل ناتج برو أوّلًا والمصدر مرجعًا — مسار الصور المتعدّدة نفسه (image[]).
         المهلة من ميزانيّة الطلب حين تُعطى (مراجعة: نداء إضافيّ بمهلة ١٢٠ث ثابتة كان يتخطّى سقف ٣٠٠ث فتضيع الصورة والنقاط). */
      const __ord = __mergePhotos && !__pureRaw ? __mergePhotos.concat(__mergeCrops) : null; /* v-merge-faces: ترتيب الأمر نفسه؛ الخام كترتيب نانو الخام */
      const __src = imagesOverride ? imagesOverride[0] : (__ord ? __ord[0] : (editImageBase64 ? { data: editImageBase64, mime: editMimeType } : null));
      const __refs = imagesOverride ? imagesOverride.slice(1) : (__ord ? __ord.slice(1) : extras);
      const __deadline = timeoutMs ? Date.now() + timeoutMs : 0;
      const __to = function (def) { return __deadline ? Math.max(5000, __deadline - Date.now()) : def; };
      const okey = process.env.OPENAI_API_KEY;
      if (!okey) { lastRescueErr = 'no OPENAI_API_KEY'; return null; }
      /* v-gpt-2.5 (٢٠ سبتمبر ٢٠٢٦، طلب المالك: «رقّهم كلهم للأعلى» — GPT/نانو بلا كلود
         في الصور): OpenAI أصدرت GPT Image 2.5 قبل هذا القرار بـ١٢ يومًا — Sunburst
         (الأدقّ في التحكّم بالتعديل) وFlare (أسرع من gpt-image-2 بجودة أعلى للتوليد) —
         وgpt-image-1 يُوقَف نهائيًّا ٢٣ أكتوبر ٢٠٢٦ فخرج من المسار الحيّ. الأحدث أوّلًا
         مع تدرّج إلى gpt-image-2 لما يبقى متاحًا لمفتاح المالك؛ كلاهما يفرض أمانة
         عالية دائمًا ويرفض input_fidelity بخطأ 400 لو أُرسل. */
      /* v-edit-rescue (لقطة بطاقة التجنيد «غش»): التعديل كان بلا خط إنقاذ —
         إذا انشغل Gemini فشل كل تعديل صورة في المحادثة وسقط العميل على شريط الكانفس. */
      if (__src) {
        const extras = __refs;
        const bytes = Buffer.from(__src.data, 'base64');
        const editModels = ['gpt-image-2.5-sunburst', 'gpt-image-2'];
        for (let i = 0; i < editModels.length; i++) {
          const m = editModels[i];
          try {
            const form = new FormData();
            form.append('model', m);
            form.append('prompt', __gptPrompt);
            form.append('size', 'auto');
            form.append('quality', 'high');
            /* v-gpt-multi-merge-fix (لقطة المالك ٢١ سبتمبر: «تعذّر توليد الصورة الآن — 400 Duplicate
               parameter: 'image'»): v-gpt-multi-merge افترض أنّ images/edits يقبل حقل `image` مكرَّرًا
               بنفس الاسم لعدّة صور — نداء حيّ فعليّ أثبت العكس: gpt-image-2.5-sunburst (وبقيّة موديلات
               ٢/٢٫٥) يرفض بـ400 فورًا لو تكرّر اسم الحقل. الاتفاقيّة الصحيحة لتعدّد الملفّات في
               multipart/form-data لهذه النقطة هي `image[]` (صيغة مصفوفة)، لا `image` مكرّرة — تُستعمل
               فقط حين توجد صور دمج فعليّة (extras)؛ صورة واحدة تبقى بحقل `image` المفرد كما كان. */
            const __imgField = extras.length ? 'image[]' : 'image';
            form.append(__imgField, new Blob([bytes], { type: __src.mime || editMimeType || 'image/jpeg' }), exactTextEdit ? 'photo.png' : 'photo.jpg');
            if (extras.length) {
              for (const x of extras) form.append('image[]', new Blob([Buffer.from(x.data, 'base64')], { type: x.mime || 'image/jpeg' }), 'ref.jpg');
            }
            if (exactTextEdit) {
              const maskBytes = Buffer.from(editMaskBase64, 'base64');
              form.append('mask', new Blob([maskBytes], { type: 'image/png' }), 'mask.png');
            }
            const r = await fetch('https://api.openai.com/v1/images/edits', {
              method: 'POST',
              headers: { Authorization: 'Bearer ' + okey },
              signal: AbortSignal.timeout(__to(120000)),
              body: form,
            });
            const d = await r.json().catch(function () { return null; });
            if (!r.ok) {
              const msg = String((d && d.error && d.error.message) || '').slice(0, 120);
              lastRescueErr = 'openai edit ' + m + ' ' + r.status + ' ' + msg;
              const modelUnavailable = (r.status === 400 || r.status === 404) && /model/i.test(msg);
              // v-safety-model-fallback: رفض نظام السلامة لموديل واحد لا يوقف تجربة الباقي — لكلّ موديل مصنِّف سلامة مستقلّ.
              const safetyBlocked = r.status === 400 && /safety system|content policy|rejected by the safety/i.test(msg);
              if ((modelUnavailable || safetyBlocked) && i < editModels.length - 1) continue; // التالي بالقائمة
              console.error('[maha-image] edit-rescue ' + lastRescueErr);
              return null;
            }
            const b64 = d && d.data && d.data[0] && d.data[0].b64_json;
            if (b64) return b64;
            lastRescueErr = 'openai edit ' + m + ' empty-response'; __billRisk = true;
            return null;
          } catch (e) { lastRescueErr = 'openai edit ' + m + ' ' + (e && e.message); if (isImageTimeoutError(e)) __billRisk = true; console.error('[maha-image] edit-rescue error: ' + (e && e.message)); return null; }
        }
        return null;
      }
      try {
        const size = rescueAspect === '16:9' ? '1536x1024' : (rescueAspect === '1:1' ? '1024x1024' : '1024x1536');
        const genOnce = (model) => fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + okey },
          signal: AbortSignal.timeout(__to(90000)),
          body: JSON.stringify({ model, prompt: __gptPrompt, size, quality: 'high', n: 1 }),
        });
        const genModels = ['gpt-image-2.5-flare', 'gpt-image-2'];
        for (let i = 0; i < genModels.length; i++) {
          const r = await genOnce(genModels[i]);
          if (r.ok) {
            const d = await r.json().catch(function () { return null; });
            const b64 = d && d.data && d.data[0] && d.data[0].b64_json;
            if (b64) return b64;
            lastRescueErr = 'openai gen ' + genModels[i] + ' empty-response'; __billRisk = true;
            return null;
          }
          const t1 = await r.text().catch(function () { return ''; });
          lastRescueErr = 'openai gen ' + genModels[i] + ' status=' + r.status + ' ' + t1.slice(0, 120);
          // v-img-model-fallback: لو النموذج غير متاح لهذا المفتاح (400/404) نجرّب التالي بالقائمة بدل الفشل الصامت.
          const modelUnavailable = (r.status === 400 || r.status === 404) && /model/i.test(t1);
          // v-safety-model-fallback: رفض نظام السلامة لموديل واحد لا يعني رفض البقيّة — لكلّ
          // موديل مصنِّف سلامة مستقلّ (نفس منطق مسار التعديل أعلاه).
          const safetyBlocked = r.status === 400 && /safety system|content policy|rejected by the safety/i.test(t1);
          if (!(modelUnavailable || safetyBlocked) || i === genModels.length - 1) { console.error('[maha-image] rescue failed ' + lastRescueErr); return null; }
        }
        return null;
      } catch (e) { lastRescueErr = 'openai gen ' + (e && e.message); if (isImageTimeoutError(e)) __billRisk = true; console.error('[maha-image] rescue error: ' + (e && e.message)); return null; }
    }

    // v-nano-banana (طلب عمران): إذا فشل موديل الصور الأساسي، نجرّب موديل Google
    // «Nano Banana» بصيغة طلب نظيفة قبل خط إنقاذ OpenAI — كثيرًا ما يكون متاحًا لمفاتيح
    // لا يتاح لها gemini-3-pro-image، فيُنقذ التوليد.
    /* v-gpt-2.5 (٢٠ سبتمبر ٢٠٢٦، «رقّهم كلهم للأعلى»): Nano Banana 2 (gemini-3.1-flash-image)
       أحدث من Nano Banana الأصليّ (2.5) — يُجرَّب أوّلًا، و٢٫٥ يبقى في القائمة نفسها كخط
       إنقاذ مضمون لمفاتيح لا تصلها ٣٫١ بعد؛ لا يمسّ هذا التبديل نانو الأساسيّ (برو) ولا
       `nanoPrimary`/`IMAGE_EDIT_MODEL` — هذه دالّة إنقاذ فقط بعد فشل المحرّك الأساسيّ. */
    let lastNanoErr = '';
    async function geminiNanoBananaImage() { if (__creditOut) { lastNanoErr = 'credit-out'; return null; } /* v-fal-backup: رصيد المشروع خلص — نانو ٢/٢٫٥ على المفتاح نفسه يرجع الردّ نفسه (والاحتياط جُرّب في proCandidate) */
      const models = ['gemini-3.1-flash-image', 'gemini-3.1-flash-image-preview', 'gemini-2.5-flash-image'].filter(function (m) { return m !== primaryModel; }); // v-models-latest: «نانو خام» فشل عليه = لا يُعاد
      for (let i = 0; i < models.length; i++) {
        try {
          const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + models[i] + ':generateContent?key=' + apiKey, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            /* v-nano-failfast: هذا المسار لا يعمل إلا بعد فشل المحرّك الأساسي؛
               مهلة 30ث بدل 90ث توصلنا لخط الإنقاذ المجاني بسرعة بدل تجميد 90ث. */
            signal: AbortSignal.timeout(30000),
            /* responseModalities:['IMAGE'] كي يرجّع صورة دائمًا لا نصًّا (سبب gemini_no_image_part) */
            body: JSON.stringify({ contents: [{ parts: parts }], generationConfig: Object.assign({ responseModalities: ['IMAGE'] }, (__mergeTemp != null && !__pureRaw) ? { temperature: __mergeTemp } : {}) }), /* v-merge-faces: الإنقاذ لا يعيد تخيّل الوجوه */
          });
          if (!r.ok) { lastNanoErr = models[i] + ' status=' + r.status; continue; }
          const d = await r.json().catch(function () { return null; });
          const p = (((d && d.candidates || [])[0] || {}).content || {}).parts || [];
          const img = p.find(function (x) { return x.inlineData && x.inlineData.data; });
          if (img && img.inlineData.data) return img.inlineData.data;
          lastNanoErr = models[i] + ' no-image-part'; __billRisk = true;
        } catch (e) { lastNanoErr = models[i] + ' ' + (e && e.message); if (isImageTimeoutError(e)) __billRisk = true; }
      }
      return null;
    }

    // Pollinations/Flux أضعف ولا يكتب العربيّة بدقّة؛ لا يعمل إلا بتفعيل صريح.
    let lastFreeErr = '';
    async function freeFallbackImage() {
      if (editImageBase64) { lastFreeErr = 'edit-unsupported'; return null; }
      if (String(process.env.IMAGE_FREE_FALLBACK || 'off').toLowerCase() !== 'on') { lastFreeErr = 'disabled'; return null; }
      const dims = rescueAspect === '16:9' ? [1344, 768] : (rescueAspect === '1:1' ? [1024, 1024] : [768, 1024]);
      const base = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(String(rescuePromptText).slice(0, 1800));
      for (let i = 0; i < 2; i++) {
        try {
          const url = base + '?width=' + dims[0] + '&height=' + dims[1] + '&nologo=true&model=flux&seed=' + Math.floor(Math.random() * 1e9);
          const r = await fetch(url, { signal: AbortSignal.timeout(45000) });
          if (!r.ok) { lastFreeErr = 'pollinations status=' + r.status; continue; }
          const ct = String(r.headers.get('content-type') || '');
          if (!/^image\//.test(ct)) { lastFreeErr = 'pollinations non-image ' + ct.slice(0, 40); continue; }
          const buf = Buffer.from(await r.arrayBuffer());
          if (buf.length < 1500) { lastFreeErr = 'pollinations tiny ' + buf.length; continue; }
          return { b64: buf.toString('base64'), mime: ct.split(';')[0].trim() || 'image/jpeg' };
        } catch (e) { lastFreeErr = 'pollinations ' + (e && e.message ? String(e.message).slice(0, 80) : 'err'); }
      }
      return null;
    }

    // Never let an exact text replacement fall through to an unmasked renderer.
    // The client also composites only the selected region over the source.
    if (exactTextEdit) {
      const exactB64 = await openaiRescueImage();
      if (exactB64) {
        await deliver({ b64: exactB64, mime: 'image/png', engine: 'openai-masked' }, null);
        return;
      }
      await refundImageCharge(); if (__rescueOutage()) { res.status(503).json({ error: 'unavailable', retryable: false, billed: __billRisk || undefined }); return; } // v-credit-out
      res.status(502).json({ error: 'image_generation_busy', retryable: __busyOnly(), billed: __billRisk || undefined });
      return;
    }

    /* v-image-modes: توغل «GPT خام» للمالك — يذهب مباشرة إلى gpt-image (توليد/تعديل)
       متجاوزًا مسار Gemini كليًّا. للمقارنة والاختبار؛ يبقى الإنقاذ عند الفشل. */
    if (__optForceEngine === 'gpt') {
      const __gptB64 = await openaiRescueImage();
      if (__gptB64) { await deliver({ b64: __gptB64, mime: 'image/png', engine: 'openai' }, null); return; } /* الخام خام: بلا محرّك آخر ولا رفض */
      await refundImageCharge(); try { await require('./log-error.js').logErrorAndFlush('maha-image:gpt-forced-failed', new Error('image_generation_busy'), { openai: (lastRescueErr || 'no-rescue').replace(/sk-[A-Za-z0-9_*\-]{6,}/g, 'sk-…').slice(0, 200) }); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/maha-image:643'); /* guard-ok — السجلّ لا يوقف الردّ */ } // v-owner-img-why: فشل GPT المفروض كان لا يُسجَّل — سببه في سجلّ الأخطاء كالمسار العاديّ
      res.status(502).json({ error: 'image_generation_busy', retryable: __busyOnly(), billed: __billRisk || undefined, __diag: process.env.IMG_DIAG === 'off' ? undefined : { forced: 'gpt', openai: (lastRescueErr || 'no-rescue').slice(0, 160) } });
      return;
    }

    /* v-img-honest + v-img-mix: المحرّكان مرشّحان بعقد واحد { b64, mime, engine } — برو بالأمر المهندس، وGPT بالأمر نفسه
       (rescuePromptText). null = فشل؛ سبب فشل برو يبقى في __gFail لتشخيص المالك ولسلسلة الإنقاذ أدناه كما كانت. */
    let __gFail = null, __creditOut = false, __mixGpt = null; const __gErr = function (d) { return String((d && d.error && (d.error.message || d.error.status)) || ''); }; /* v-fal-backup: __creditOut = ردّ Gemini «الرصيد خلص» في هذا الطلب؛ __mixGpt = مرشّح GPT الموازي في «+» (ناتجه يكفي فلا يُدفع للاحتياط أيضًا) */
    async function proCandidate(budget) {
      const mainEngine = nanoPrimary ? (__pureRaw ? 'nano-raw' : 'nano') : (__pureRaw ? 'nano-pro-raw' : 'nano-pro'); /* v-nano-pro-edit: اسم المحرّك الحقيقي — برو أم 2.5 — ليراه المالك؛ v-fal-backup: ناتج الاحتياط بالاسم نفسه (لا اسم مزوّد في الردّ) */
      const __fbAt = Date.now(), __fbOpt = function () { return { where: 'maha-image', timeoutMs: Math.max(15000, Math.min(150000, budget ? budget - (Date.now() - __fbAt) : __extraBudget())) }; }; let __fbTried = false; if (!__mixGpt && await falBackup.geminiOutRecently()) { __fbTried = true; const f = await falBackup.imageFromGemini(primaryModel, __reqObj, __fbOpt()); if (f.b64) return { b64: f.b64, mime: f.mime, engine: mainEngine }; } /* v-fal-backup: الرصيد خلص قبل دقائق ← الاحتياط مباشرة بلا نداء فاشل، بمهلة ما بقي من ميزانيّة الطلب (التكبير والحكم محجوزان) */
      /* v-lanes: نداء واحد للمحرّك — لا مرشّح ثانٍ ولا حكم هنا؛ القياس والمحرّك الآخر للمنفَّذ فقط عبر deliver.
         budget (نداء إضافيّ): محاولة واحدة بمهلة ما بقي، لا ٩٠ث × محاولتين. */
      const imageResult = await fetchImageWithRetry({
        maxAttempts: budget ? 1 : undefined, timeoutMs: budget ? Math.max(15000, budget) : undefined, shouldRetryResponse: function (r, d) { return (r.status === 429 || r.status >= 500) && !falBackup.geminiCreditOut(r.status, __gErr(d)); }, /* v-fal-backup: ٤٢٩ الرصيد لا يُعاد ثلاثًا قبل الاحتياط */
        url: endpoint,
        init: {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: reqBody,
        },
        onRetry: ({ attempt, response, error }) => { if (error && isImageTimeoutError(error)) __billRisk = true; /* v-img-no-rebill: انقطعت بلا ردّ — قد تُحسب */
          const detail = response ? ('status=' + response.status) : ('error=' + String(error && error.name || 'fetch'));
          console.error('[maha-image] retrying upstream image request after attempt ' + attempt + ' ' + detail);
        },
      });
      const upstream = imageResult.response;
      const data = imageResult.data || {}; if (upstream && !upstream.ok && falBackup.geminiCreditOut(upstream.status, __gErr(data))) { __creditOut = true; if (!__fbTried && !(__mixGpt && await __mixGpt)) { const f = await falBackup.rescueImage(upstream.status, __gErr(data), primaryModel, __reqObj, __fbOpt()); if (f) return { b64: f.b64, mime: f.mime, engine: mainEngine }; } } /* v-fal-backup: نفاد الرصيد ← النموذج نفسه عند fal قبل سلسلة الإنقاذ؛ الناتج يمرّ بالقياس والحكم والتكبير كناتج Gemini، وفشله يكمل المسار القديم كما هو */
      if (!upstream || !upstream.ok) { if (isImageTimeoutError(imageResult.error)) __billRisk = true; __gFail = { imageResult, upstream, data, noPart: false }; return null; }
      let respParts = (((data.candidates || [])[0] || {}).content || {}).parts || [];
      let imgPart = respParts.find((p) => p.inlineData && p.inlineData.data);
      if (!imgPart) { __billRisk = true; __gFail = { imageResult, upstream, data, noPart: true }; return null; }
      /* v-lanes: لا حارس هويّة رافض بعد الناتج — النتيجة هي ما أخرجه المحرّك لكلمات المستخدم. */
      // 🔁 تحقّق + إعادة محاولة واحدة: فقط عندما خط الأنابيب فعّال ولديه قيود
      // قابلة للفحص. فشل التحقّق لا يمنع الإرجاع — نستخدم نتيجة إعادة المحاولة
      // كما هي حتى لو فشلت أيضًا، حتى لا نعطّل المستخدم.
      if (pipelineActive && pipelineRewrite) {
        try {
          const check = await pipeline.verifyImage(
            imgPart.inlineData.data,
            imgPart.inlineData.mimeType || 'image/png',
            pipelineRewrite.constraints
          );
          if (check && check.pass === false) {
            console.error('[maha-image] pipeline verification failed, retrying once: ' + (check.fix || '') + ' issues: ' + JSON.stringify(check.issues || []));
            const retryPrompt = (check.fix ? check.fix + ' ' : '') + (pipelineRewrite.negative
              ? pipelineRewrite.prompt + '\n\nDo not include: ' + pipelineRewrite.negative
              : pipelineRewrite.prompt);
            const retryParts = [{ text: retryPrompt }];
            const retryReqBody = JSON.stringify({ contents: [{ parts: retryParts }], generationConfig: genConfigFor({ temperature: 0.85 }) });
            try {
              const retryResult = await fetchImageWithRetry({
                url: endpoint,
                init: {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: retryReqBody,
                },
                onRetry: ({ attempt, response, error }) => {
                  const detail = response ? ('status=' + response.status) : ('error=' + String(error && error.name || 'fetch'));
                  console.error('[maha-image] pipeline retry: retrying upstream image request after attempt ' + attempt + ' ' + detail);
                },
              });
              const retryUpstream = retryResult.response;
              const retryData = retryResult.data || {};
              if (retryUpstream && retryUpstream.ok) {
                const retryRespParts = (((retryData.candidates || [])[0] || {}).content || {}).parts || [];
                const retryImgPart = retryRespParts.find((p) => p.inlineData && p.inlineData.data);
                if (retryImgPart) {
                  imgPart = retryImgPart;
                  respParts = retryRespParts;
                } else {
                  console.error('[maha-image] pipeline retry: no image part in retry response, keeping original');
                }
              } else {
                console.error('[maha-image] pipeline retry: upstream request failed, keeping original image');
              }
            } catch (retryError) {
              console.error('[maha-image] pipeline retry failed: ' + (retryError && retryError.stack ? retryError.stack : retryError));
            }
          }
        } catch (verifyError) {
          console.error('[maha-image] pipeline verify failed: ' + (verifyError && verifyError.stack ? verifyError.stack : verifyError));
        }
      }
      return { b64: imgPart.inlineData.data, mime: imgPart.inlineData.mimeType || 'image/png', engine: mainEngine };
    }
    async function gptCandidate(prompt, budget) {
      const b64 = await openaiRescueImage(prompt, null, budget);
      return b64 ? { b64: b64, mime: 'image/png', engine: 'openai' } : null;
    }
    /* v-img-honest: المحرّك الآخر بعد «لم يُنفَّذ» في المسار الأمين لا يُعطى قالبه نفسه — قاعدته «كلّ شخص يبقى كما هو» هي ما ثبّت
       الصورة حين أفلت طلب تبديل من كاشف النيّة. يُعطى كلمات المستخدم بتعليمة تنفيذ كامل بلا تناقض. الدمج يبقى بقالب الهويّة. */
    const __retryPrompt = 'Edit the attached image exactly as the user asks, in their own words: "' + String(intentText || cleanPrompt).slice(0, 1200) + '".\nThe first attempt returned the picture practically unchanged or without the request — this time apply the WHOLE request fully and visibly. Keep everything the request does not mention as it is, and keep every written word letter-for-letter unless the request changes it. Never write these instructions inside the image. Return one finished image.';
    const __gptAlt = process.env.OPENAI_API_KEY ? function () { return gptCandidate((__faithfulLane && !extras.length) ? __retryPrompt : '', __extraBudget()); } : null;
    let __gptTried = false;

    // v-img-textwise: مصدر نصّي كثيف → gpt-image-1 عالي الدقة أولًا؛
    // فشله أو غيابه يُكمل مسار Gemini المعتاد بلا أي خسارة.
    /* v-img-textwise-gen (صورة ChatGPT عند المالك: واجهة أدوات كاملة بعناوين
       عربية سليمة — gpt-image ينفّذها وGemini يكسر الحروف): طلب توليد جديد
       يذكر نصوصًا/عناوين/أيقونات/واجهة/شاشة يبدأ أيضًا بـgpt-image. */
    const __textCueRe = /نص|كتاب|مكتوب|عنوان|عناوين|أيقون|ايقون|واجهة|شاشة|تطبيق|قائمة|كلمات|حروف|خط\s*عرب|\btext\b|label|icon|\bui\b|screen|interface|\bapp\b|menu|typograph|lettering|caption/i;
    /* v-textedit-raw: تعديل مصدرٍ نصّيٍّ كثيف (لقطة شاشة/شعار) هو بالضبط ما
       يكسر فيه Gemini الحروف العربية، وgpt-image-1 بـinput_fidelity=high ينقلها
       كما هي. يعمل المسار أيضًا عند تفعيل الوضع الخام من البيئة؛ أمّا طلب
       «نانو:» الصريح فيبقى خامًا بالكامل كما طلب المستخدم. */
    /* v-bold-wins (المالك: «أقوى/أفضل من هذي — يرجّع نفس الصورة»): طلبات الإبداع
       (إعادة تصوّر/تحويل أسلوب) يجب ألّا يتدخّل فيها محرّك «حفظ النص» لأنه يثبّت
       الصورة كما هي؛ نتركها لنانو ليعطي نتيجة جريئة فعلًا. */
    /* v-elevate-pro-always (لقطة المالك: شبكة أيقونات + «عطني أفضل من هذي» ×٣ = الصورة نفسها): لو صنّف الفاحص
       المصدر «شاشة تطبيق» تحوّلت الترقية إلى gpt-image المحافظ (input_fidelity=high) فعادت الصورة كما هي.
       الترقية تذهب إلى نانو بنانا برو دائمًا — وهو يحفظ الحروف العربية (بدّل حرفًا في لقطة واجهة بدقّة اليوم)؛
       مسار النصّ الكثيف يبقى للتعديل الموضعي وتبديل الحروف حيث الحرفية هي المطلوب. */
    /* دمج عدة صور لا يمرّ بمسار gpt-image الأحادي (يُسقط الصور الإضافية) */
    /* v-text-gpt-oneshot (قرار المالك ٢٠ سبتمبر: «الي أريده نتيجة قويّة بضربة وحدة — حتّى الكتابة صفر»، بعد لقطة
       شبكة الخطوط: «احذف اسم عمران AI» راح لنانو ٢٫٥ فكسر الحروف وحذف نصفها): أيّ طلب يمسّ نصًّا في صورة (حذف/تبديل/
       كتابة/تغيير اسم) أو مصدر نصوصه كثيفة → GPT (images/edits بـinput_fidelity=high) نداءً واحدًا، بلا نانو وبلا حكم.
       يلغي v-letter-swap (برو يقود تبديل الحرف) وv-duo-textroute (الحكم على مسار النصّ). الإبداعيّ (أقوى/فكرة/أسلوب/
       ترقية) خارج هذا المسار كما كان، وتوغّل «نانو خام» للمالك يبقى خامًا. فشل GPT → المسار القائم كما هو. */
    const __textIntent = !!editImageBase64 && !__pureRaw && (isTextRemove || isTextSwap || __textCueRe.test(cleanPrompt) || /اكتب|أكتب|كتابة|كتابه|\bwrite\b/i.test(cleanPrompt));
    const __textRoute = !!process.env.OPENAI_API_KEY && __optForceEngine !== 'nano' /* v-owner-solo-all: Gemini المختار يرسم بـGoogle وحده */ && !prayerPlan && !isReimagine && !isRestyle && !isSceneUpgrade && !isElevate && !isPersonSwap && !isBroadEdit && !extras.length
      && (__textIntent || (editImageBase64 ? __optTextFaithful : (__optTextFaithful || (!rawMode && __textCueRe.test(cleanPrompt))))); /* v-lanes: بلا مصنّف «نصّ كثيف» */
    /* v-img-mix — خيار «أ» (المالك: «وموضوع الدمج هل فيه تغيّر ولا اسم فقط؟» ← «سوّ الخيار أ»): دمج فعليّ متسلسل لا اختيار فقط.
       ١) برو يرسم المشهد والوجوه (أقواهما فيهما). ٢) لم يُنفَّذ أو ثابت = GPT ينفّذ الطلب كاملًا. ٣) نُفّذ وفي الصورة كتابة =
       GPT يصلّح الكتابة وحدها على ناتج برو، والمصدر مرجع الحروف حرفًا بحرف ولا يُمسّ غير الكتابة. ٤) الحكم يختار بين برو وحده
       وبرو+GPT، فالتلميع لا يُفسد نتيجة (ونسخة أعادت وجوه المصدر يسقطها القياس). صورة واحدة («النتيجة ١»). */
    const __polishPrompt = buildTextPolishPrompt(intentText || cleanPrompt, !!(editImageBase64 && !extras.length));
    async function textPolish(c) {
      const imgs = [{ data: c.b64, mime: c.mime }].concat((editImageBase64 && !extras.length) ? [{ data: editImageBase64, mime: editMimeType || 'image/jpeg' }] : []);
      const b64 = await openaiRescueImage(__polishPrompt, imgs, __extraBudget());
      return b64 ? { b64: b64, mime: 'image/png', engine: c.engine + '+gpt-text' } : null;
    }
    /* v-img-cards (المالك ٢٤ سبتمبر: «مافي دمج بين الاثنين — الناتج صفر»): لوحة بطاقات + «غيّر كلّ الأشخاص / بدون تكرار / صور ثانية»
       = كلّ بطاقة وحدها بشخص جديد لا يتكرّر وبموضوعها، والكتابة من المصدر، والدمج = المحرّكان على كلّ بطاقة ويُختار الأفضل (image-cards.js).
       ليست لوحة = المسار العاديّ. للمالك وحده (٨–١٦ نداء محرّك بدل ١–٣ — تعميمه قرار مال/نقاط). IMAGE_CARDS=off يوقفه. */
    const __cardsKind = cardsKind(intentText, { personSwap: isPersonSwap && !__swapOne, reimagine: isReimagine, history: history, other: isRestyle || isElevate || isSceneUpgrade || isTextSwap || isTextRemove || isBroadEdit });
    if (__isOwnerReq && __cardsKind && editImageBase64 && !extras.length && !__pureRaw && !prayerPlan && !__want4K && String(process.env.IMAGE_CARDS || 'on').toLowerCase() !== 'off') {
      const proCard = async function (cardPrompt, crop, budget) { /* المحرّك الأساسيّ نفسه (endpoint)، ١K تكفي صورة بطاقة */ const __cb = { contents: [{ parts: [{ text: cardPrompt }, { inlineData: { mimeType: crop.mime, data: crop.b64 } }] }], generationConfig: nanoPrimary ? { responseModalities: ['IMAGE'] } : { imageConfig: { imageSize: '1K' } } };
        const r = await fetchImageWithRetry({ maxAttempts: 1, timeoutMs: Math.max(15000, budget), url: endpoint, /* مراجعة: محاولة واحدة — لا نداء يتيم بعد استسلام البطاقات */
          init: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(__cb) } });
        const cp = ((((((r || {}).data || {}).candidates || [])[0] || {}).content || {}).parts || []).find(function (x) { return x.inlineData && x.inlineData.data; });
        const dd = (r && r.data) || {}; const __cf = (r && r.response && !r.response.ok) ? await falBackup.rescueImage(r.response.status, __gErr(dd), primaryModel, __cb, { where: 'maha-image', timeoutMs: Math.max(15000, budget) }) : null; if (__cf) return { b64: __cf.b64, mime: __cf.mime }; /* v-fal-backup: الرصيد خلص وسط البطاقات ← البطاقة نفسها عند fal بدقّة 1K نفسها (بلا اختصار العلم: كشف البطاقات نجح = Gemini فيه رصيد) */ return (r && r.response && r.response.ok && cp) ? { b64: cp.inlineData.data, mime: cp.inlineData.mimeType || 'image/png' } : { error: (r && r.response ? r.response.status : 'noresp') + ' ' + ((dd.promptFeedback || {}).blockReason || ((dd.candidates || [])[0] || {}).finishReason || '') };
      };
      const gptCard = process.env.OPENAI_API_KEY ? async function (cardPrompt, crop, budget) {
        const b64 = await openaiRescueImage(cardPrompt, [{ data: crop.b64, mime: crop.mime }], budget);
        return b64 ? { b64: b64, mime: 'image/png' } : { error: String(lastRescueErr || 'fail').replace(/^openai\s+/, '') };
      } : null;
      const __cr = await runCards({ apiKey: apiKey, source: { b64: editImageBase64, mime: editMimeType || 'image/jpeg' }, kind: __cardsKind, mix: __engineMix, request: intentText,
        deadline: __t0 + 190000, engines: { pro: proCard, gpt: gptCard } }).catch(function (e) { return { ok: false, reason: 'error ' + String((e && e.message) || e).slice(0, 60) }; });
      if (__cr.ok) {
        await deliver({ b64: __cr.b64, mime: __cr.mime, engine: (__engineMix ? 'mix:' : '') + __cr.engine, noUpscale: true }, null, null);
        return;
      }
      if (__cr.reason !== 'not_cards') __cardsNote = (__cr.reason || 'fail') + (__cr.why ? ' ' + __cr.why : '');
    } /* مراجعة: فشلت البطاقات متأخّرة = لا مسار كامل يتجاوز ٣٠٠ث؛ ٤٢٢ صادقة واسترداد */
    if (__cardsNote && __extraBudget() < 150000) { await refundImageCharge(); res.status(422).json({ error: 'image_unchanged', retryable: true, __diag: process.env.IMG_DIAG === 'off' ? undefined : { cards: __cardsNote } }); return; }
    if (__engineMix) {
      /* مرشّح مستقلّ من كلّ محرّك بالتوازي، ثمّ الحاكم يختار صورة واحدة. */
      __gptTried = true; let __gptDone = null; __mixGpt = new Promise(function (r) { __gptDone = r; }); /* v-fal-backup: برو الموقوف رصيده ينتظر GPT الموازي — ناتجه يكفي فلا يُدفع للاحتياط مرّة ثانية (الترتيب كما كان: برو أوّلًا) */
      const __mixResults = await Promise.all([proCandidate().catch(function () { return null; }), gptCandidate('', __extraBudget()).catch(function () { return null; }).then(function (c) { __gptDone(c); return c; })]);
      const __mixCandidates = __mixResults.filter(Boolean);
      __mixCandidates.forEach(function (c) { c.engine = 'mix:' + c.engine; });
      const polish = !extras.length && (editImageBase64 || __textCueRe.test(cleanPrompt) || /["«“][^"»”]{2,}["»”]/.test(intentText)) ? textPolish : null; /* v-merge-faces: التلميع يرسل ناتج الدمج وحده لـGPT فيعيد رسم الوجوه */
      if (__mixCandidates.length) { await deliver(__mixCandidates, null, polish); return; }
    }

    if (__textRoute && !__engineMix) {
      const denseB64 = await openaiRescueImage();
      if (denseB64) {
        await deliver({ b64: denseB64, mime: 'image/png', engine: 'openai' }, function () { return proCandidate(__extraBudget()); }); /* v-img-honest: لم يُنفَّذ = برو مرّة */
        return;
      }
      __textRouteFailNote = (lastRescueErr || 'unknown').slice(0, 120);
      console.error('[maha-image] text route wanted GPT but it failed, falling back: ' + __textRouteFailNote);
    }

    /* v-lanes: نداء واحد للمحرّك (برو) ثمّ الإرسال؛ v-img-honest: deliver يقيسه، ولم يُنفَّذ = GPT مرّة واحدة. */
    const primary = __engineMix ? null : await proCandidate();
    if (primary) { await deliver(primary, __gptAlt); return; }
    const upstream = __gFail ? __gFail.upstream : null;
    const data = (__gFail && __gFail.data) || {};
    const imageResult = (__gFail && __gFail.imageResult) || { attempts: 0, error: null };

    if (!__gFail || !__gFail.noPart) {
      const nanoB64 = await geminiNanoBananaImage();
      if (nanoB64) {
        /* v-nano-pro-edit: فشل المحرّك الأساسي (برو غالبًا) ونجح نانو 2.5 — يُسجَّل في لوحة المالك بدل أن يختفي وراء نتيجة باهتة
           تشبه الشكوى الأصلية (مفتاح بلا برو، اسم موديل، 400 على الإعدادات…). */
        try { await require('./log-error.js').logErrorAndFlush('maha-image:primary-fallback', new Error(primaryModel + ' failed'), { model: primaryModel, status: upstream ? ('status=' + upstream.status) : 'no-response', creative: isCreativeEdit, detail: String((data && data.error && data.error.message) || '').slice(0, 160) }); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/maha-image:832'); /* التسجيل لا يعطّل الرد */ }
        await deliver({ b64: nanoB64, mime: 'image/png', engine: 'gemini-nano-banana' }, __gptAlt); return;
      }
      const rescuedB64 = (__gptTried || __optForceEngine === 'nano') ? null : await openaiRescueImage(); /* الدمج جرّب GPT وفشل — لا نداء ثانٍ (مراجعة) · v-owner-solo-all: ولا GPT خفيّ لـGemini المختار */
      /* v-prayer-carry: الإنقاذ كان يفقد الدعاء المؤلَّف فيرفضه العميل
         (missing_authored_prayer — لقطة المالك). يُمرَّر مع الصورة المنقذة. */
      if (rescuedB64) { await deliver({ b64: rescuedB64, mime: 'image/png', engine: 'openai' }, null); return; }
      // v-free-fallback: فشل المحرّكان المدفوعان (غالبًا نفاد الرصيد) — نُنتج صورة
      // مجانية بدل 502 كي لا يبقى المستخدم بلا نتيجة عند خلوّ الرصيد.
      const freeImg = __optForceEngine === 'nano' ? null : await freeFallbackImage();
      if (freeImg) {
        try { await require('./log-error.js').logErrorAndFlush('maha-image:free-fallback', new Error('paid engines failed — used free'), { gemini: upstream ? ('status=' + upstream.status) : 'no-response', nano: lastNanoErr || 'no-nano', openai: lastRescueErr || 'no-rescue' }); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/maha-image:843'); /* التسجيل لا يعطّل الرد */ }
        await deliver({ b64: freeImg.b64, mime: freeImg.mime, engine: 'pollinations-free' }, null);
        return;
      }
      await refundImageCharge();
      const timedOut = isImageTimeoutError(imageResult.error);
      const busy = !!(upstream && (upstream.status === 429 || upstream.status >= 500)), retryable = busy && !timedOut && !__billRisk, outage = !timedOut && require('./_videoFail.js').isOutage(upstream ? upstream.status : 0, (data && data.error && (data.error.message || data.error.status)) || ''); // v-img-no-rebill: زحام بلا ناتج فقط
      const errorCode = outage ? 'unavailable' : timedOut ? 'image_generation_timeout' : (busy ? 'image_generation_busy' : 'image_generation_failed'); // v-credit-out (أمر المالك ٢١ أكتوبر): نفاد الرصيد يأتي ٤٢٩ «credits are depleted» فكان «مشغولة، أعد المحاولة» — نصّه أو ٤٠١/٤٠٢/٤٠٣ = unavailable بـ503 بلا إعادة
      console.error('[maha-image] upstream image request failed after ' + imageResult.attempts + ' attempt(s)' + (upstream ? ' status=' + upstream.status : ''));
      // v-img-visible: يظهر السبب الحقيقي (رصيد/حصة/موديل) في لوحة المالك.
      try { await require('./log-error.js').logErrorAndFlush('maha-image:both-failed', new Error(errorCode), { gemini: upstream ? ('status=' + upstream.status) : 'no-response', nano: lastNanoErr || 'no-nano', openai: lastRescueErr || 'no-rescue', attempts: imageResult.attempts }); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/maha-image:853'); /* التسجيل لا يعطّل الرد */ }
      // v-img-diag (تشخيص مؤقّت — يُزال بعد كشف السبب): يكشف الحالة الحقيقية للمزوّد
      // في ردّ الفشل نفسه (حالة برو + رسالة جوجل + سبب سقوط نانو/OpenAI + مهلة أم لا).
      const __diag = process.env.IMG_DIAG === 'off' ? undefined : {
        primaryModel: primaryModel,
        gStatus: upstream ? upstream.status : 'no-response',
        gErr: String((data && data.error && (data.error.status || data.error.message)) || '').slice(0, 200),
        nano: (lastNanoErr || 'no-nano').slice(0, 120),
        openai: (lastRescueErr || 'no-rescue').slice(0, 120),
        free: (lastFreeErr || 'not-tried').slice(0, 120),
        timedOut: timedOut,
        attempts: imageResult.attempts,
        errName: String((imageResult.error && imageResult.error.name) || ''),
      };
      res.status(outage ? 503 : timedOut ? 504 : 502).json({ error: errorCode, retryable: retryable && !outage, billed: __billRisk || undefined, __diag });
      return;
    }

    {
      const nanoB64b = await geminiNanoBananaImage();
      if (nanoB64b) {
        try { await require('./log-error.js').logErrorAndFlush('maha-image:primary-fallback', new Error(primaryModel + ' returned no image part'), { model: primaryModel, status: 'no-image-part', creative: isCreativeEdit }); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/maha-image:874'); /* التسجيل لا يعطّل الرد */ }
        await deliver({ b64: nanoB64b, mime: 'image/png', engine: 'gemini-nano-banana' }, __gptAlt); return; }
      const rescuedB64b = (__gptTried || __optForceEngine === 'nano') ? null : await openaiRescueImage();
      if (rescuedB64b) { await deliver({ b64: rescuedB64b, mime: 'image/png', engine: 'openai' }, null); return; }
      const freeImgB = __optForceEngine === 'nano' ? null : await freeFallbackImage();
      if (freeImgB) { await deliver({ b64: freeImgB.b64, mime: freeImgB.mime, engine: 'pollinations-free' }, null); return; }
      await refundImageCharge();
      console.error('[maha-image] no image part in response: ' + JSON.stringify(data).slice(0, 2000));
      try { await require('./log-error.js').logErrorAndFlush('maha-image:no-image-part', new Error('gemini_no_image_part'), { nano: lastNanoErr || 'no-nano', openai: lastRescueErr || 'no-rescue' }); } catch (e) { typeof require === 'function' && require('./_swallow.js').swallow(e, '_lib/maha-image:882'); /* التسجيل لا يعطّل الرد */ }
      /* v-img-diag-owner: هذا الفشل (نجح الاتصال، رجع بلا صورة — غالبًا حجب أمان أو
         finishReason) كان بلا __diag إطلاقًا خلافًا لفشل «كلا المزوّدين»، فيرى المالك
         نفس الرسالة العامّة سواء رُفض الطلب أمنيًّا أو انقطع المفتاح. */
      const __diagNoImg = process.env.IMG_DIAG === 'off' ? undefined : {
        primaryModel: primaryModel,
        gErr: String((((data.candidates || [])[0] || {}).finishReason) || (data.promptFeedback && data.promptFeedback.blockReason) || 'no-image-part').slice(0, 120),
        nano: (lastNanoErr || 'no-nano').slice(0, 120),
        openai: (lastRescueErr || 'no-rescue').slice(0, 120),
        free: (lastFreeErr || 'not-tried').slice(0, 120),
      };
      res.status(500).json({ error: 'لم يرجع الموديل صورة، حاول توصيف مختلف.', retryable: false, billed: true, __diag: __diagNoImg }); // v-img-no-rebill: ردّ ٢٠٠ بلا صورة محسوب
      return;
    }

    return;
  } catch (e) {
    await refundImageCharge();
    console.error('[maha-image] proxy exception: ' + (e && e.stack ? e.stack : e));
    res.status(500).json({ error: 'image_generation_failed', retryable: !__billRisk, billed: __billRisk || undefined });
  }
};
