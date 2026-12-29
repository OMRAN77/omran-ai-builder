// Starts a Google Veo 3 video generation via the Gemini API
// (predictLongRunning). Owner-only for now because each 8s clip costs
// real money. Uses GEMINI_API_KEY env var.
const { checkOwnerBypass } = require('./_videoUsage');
const falBackup = require('./fal-fallback.js'); /* v-fal-backup */

const GL = 'https://generativelanguage.googleapis.com/v1beta';
/* v-video-photo-identity: حدود الأمر حدودنا لا حدّ المحرّك (١٠٢٤ رمزًا) — مقسّمة حسب المسار كي لا يتجاوز
   نصّ عربيّ طويل حدّ الرموز: قوالب الترندات (إنجليزيّة غالبًا) ٢٦٠٠؛ الوصف الحرّ مع صورة ٢٠٠٠ (قفل الهويّة
   ~٣٧٠ + وصف يتّسع لأمر الممثّل كاملًا: كلامه وتزامن الشفاه و«بلا ترجمة» في آخره)؛ وبلا صورة ١٥٠٠ كما كان. */
const VEO_PROMPT_MAX = 2600;
const VEO_FREE_IMAGE_MAX = 2000;
const VEO_FREE_MAX = 1500;
/* v-video-first-frame: قفل «الإطار جاهز — حرّكه كما هو» صار في trend-people.js يشترك فيه كلّ محرّك (نصّه كما هو). */
const { FRAME_LOCK } = require('./trend-people.js');
/* v-trend-scenes: مساحة «اكتب اللي تبيه» تُحسب من حدّ Veo نفسه بعد حجز قفل الإطار الأوّل (كان ١٤٨٠/١١٧٠ فيسقط مع الصورة) */
const TREND_OPTS = { cap: VEO_PROMPT_MAX - FRAME_LOCK.length };

/* v-talkchar-confirm (مراجعة ٢): خطوات الشخصيّة الناطقة بترتيب خصمها — [سبب، نقاط] كما يخصمها maha-image ثمّ هذا الملفّ. أمر الكرتنة
   «تحويل أسلوب» (3D/chibi) فهو إبداعيّ: الأساس ثمّ فرق الإبداعيّ (image_creative كاملًا)، إلّا «العاديّة» المدفوعة من رصيد اشتراك الصور
   (بلا فرق). كان السعر ١٧٥+٢٠ والخصم ١٧٥+٣٥ — أكثر ممّا وافق عليه، ومن رصيده ١٩٥–٢٠٩ يدفع الكرتون ثمّ points_insufficient. */
async function talkSteps(username, withCartoon, C) {
  const steps = [];
  if (withCartoon) {
    const media = require('./_mediaPlans.js');
    const q = await media.imageQuality(username, '').catch(() => null);
    const base = q === 'normal' ? 'image_normal' : 'image';
    const baseCovered = (await media.coverage(username, [base]).catch(() => [false]))[0];
    steps.push([base, C.image]);
    if (!(baseCovered && q === 'normal')) steps.push(['image_creative', C.image_creative - C.image]);
  }
  steps.push(['veo_video', C.veo_video]);
  return steps;
}

/* v-trend-one-confirm (فحص الترندات، المالك ٢٤ أكتوبر «سويه»): قصّة الترند بعدّة مشاهد (بيكسار ٣ افتراضيًّا، حتّى ٥) — كلّ مشهد فيديو
   مستقلّ بسعره، فكان المستخدم يُسأل «تخصم ١٧٥» عند كلّ مشهد ولا يرى المجموع، وإلغاء الثاني يُضيع الأوّل المدفوع. السؤال الآن مرّة
   واحدة بالمجموع قبل الأوّل: ما تغطّيه صلاحيّة فيديوهات الباقة (كما يصرفها الإنشاء للترند) لا يُحسب، والباقي سعر Veo لكلّ مشهد. */
const TREND_SCENES_MAX = 5;
async function trendSteps(username, scenes, C) {
  let planLeft = 0;
  try { planLeft = Math.max(0, Number(await require('./_planVideos.js').planVideoLeft(username)) || 0); } catch (e) { planLeft = 0; }
  const paid = Math.max(0, scenes - planLeft);
  return Array.from({ length: paid }, () => ['veo_video', C.veo_video]);
}

/* v-video-dialogue-clips (المالك ١٧ نوفمبر: «اريد فيديو يبني اقصى حده على نفس الكلمات مرتب ويكون على مستوى مش شغل عشوائي»): حوار الوصف
   الحرّ الأطول من مقطع يوزّعه العميل على مقاطع متتالية (حتّى ٤، كلّ مقطع بجمله ويكمل من آخر لقطة) — كلّ مقطع فيديو مستقلّ بسعره كما هو،
   والسؤال مرّة واحدة بالمجموع قبل الأوّل كقصّة الترند. «سينمائي» بسعره لكلّ مقطع؛ «سريع» تغطّي صلاحيّة فيديوهات الباقة ما تتّسع له منه
   (كما يصرفها minimax-create) والباقي بسعره. لا سعر تغيّر. */
const DIALOGUE_CLIPS_MAX = 4;
async function dialogueSteps(username, clips, fast, C) {
  if (!fast) return Array.from({ length: clips }, () => ['veo_video', C.veo_video]);
  let planLeft = 0;
  try { planLeft = Math.max(0, Number(await require('./_planVideos.js').planVideoLeft(username)) || 0); } catch (e) { planLeft = 0; }
  return Array.from({ length: Math.max(0, clips - planLeft) }, () => ['minimax_video', C.minimax_video]);
}

/* v-trend-omni (المالك ٢٤ أكتوبر: «ننقل الترندات لمحرّك Gemini Omni Flash» — «السعر يبقى ١٧٥»): أوقفت جوجل Veo 3.1 Preview في ٢٢ أكتوبر
   (فحص الموديلات #1225: veo-3.1-fast-generate-preview وveo-3.1-generate-preview غير موجودين)، فكانت الترندات كلّها «الخدمة متوقّفة».
   الترند يمرّ هنا كما كان — الأمر والإطار الأوّل والخصم (veo_video ١٧٥ وصلاحيّة الباقة) والمهلة والتذكرة — والمحرّك وحده Omni، بنداء
   متزامن كـomni-create (الواجهة نفسها وأدواره)، ويُحفظ ناتجه بمعرّف مهمّة omni/… يقرؤه veo-status: العملاء كلّهم كما هم (op ثمّ استطلاع)،
   والتذكرة تُسوّى عند التسليم كـVeo. TREND_ENGINE=veo يعيد المسار القديم بلا نشر (لنموذج Veo حيّ لاحقًا). */
const OMNI_OP_PREFIX = 'omni/';
/* v-video-one-shot: أقصى توليدة واحدة ١٥ ثانية، والتمديد ٣–١٠ للمرّة (توثيق المحرّك). أمر التمديد سطر مستقلّ بلا نقطتين ولا تنصيص
   (ملتصقًا بسطر حوار يُعدّ كلامًا — PITFALLS) */
const OMNI_ONE_MAX = 15, OMNI_EXTEND_MAX = 10;
const OMNI_EXTEND_LEAD = 'Extend this video — the same scene continues in one unbroken take with the same people, voices, clothes and place, and the conversation simply carries on.\n';
const OMNI_OP_TTL_SEC = 2 * 86400; // كتذكرة المهمّة: يومان
function omniOpKey(op) { return 'omni:op:' + String(op); }
/* v-fal-backup (أمر المالك ٣ نوفمبر ٢٠٢٦: «موجود خارجي وصله»): نفاد رصيد Gemini (402، أو 429 «prepayment credits are depleted»)
   عند نداء الفيديو ← النموذج نفسه (Omni Flash) عند fal بالطابور (fal-fallback.startVideo)، فيرجع op «fal/<id>» يتابعه veo-status بالعقد
   نفسه، وسجلّ طابوره هنا بعمر مهامّ omni. الخصم والتذكرة كما لو أنتجه Gemini، ولا ردّ للنقاط إلّا إن رفض الاحتياط أيضًا. */
const FAL_OP_PREFIX = falBackup.VIDEO_OP_PREFIX; /* «bk/» — بلا اسم مزوّد في رقم العمليّة */
function falOpKey(op) { return 'fal:op:' + String(op); }
const OMNI_FRAME_MS = 120000; // إطار المجموعة قبل Omni: يترك للمحرّك وقته داخل حدّ الدالّة (٣٠٠ث)
function trendEngine() { return String(process.env.TREND_ENGINE || 'omni').toLowerCase() === 'veo' ? 'veo' : 'omni'; }
function cinemaEngine() { return String(process.env.CINEMA_ENGINE || 'omni').toLowerCase() === 'veo' ? 'veo' : 'omni'; }
const TREND_NO_CUTS = ' In a single continuous shot, no scene cuts.';
/* v-trends-identity-audit: التفات صغير من وضعيّة الإطار (كما في withPhotoLock) — FRAME_POSE_FIRST يؤجّل النظر للعدسة والابتسام والاقتراب إلى الفيديو،
   وFRAME_LOCK لا يقول كيف (عشرون قالبًا تطلبها). يُلحق بعد قصّ الأمر فلا يُنقص سقف القالب ولا يُسقط «اكتب اللي تبيه». لا للكشف (ينتهي بصورته) */
const TREND_TURN_GUIDE = ' Any turn toward the camera, smile or step closer is small and slow, starting from each person\'s own head angle and expression in the first frame — never a new face for a new angle.';
const TREND_REVEAL_DECL = '[# Sources <FIRST_FRAME>@Image1 <LAST_FRAME>@Image2] ';
/* v-trend-hair-lock: الكشف بلا قفل الإطار (ينتهي بصورته) — فكان Omni حرًّا في إعادة رسم الوجه والشعر قبل القطع الأخير؛ الآن يثبّت وجه
   Image1 وشعره ولحيته وجسمه حتّى القطع، والملحميّ اللبس والمكان والضوء وحدها. يبقى في MULTI_SHOT_TRENDS (القطع الأخير مقصود). */
const TREND_REVEAL_GUIDE = ' Use Image1 as the starting frame and Image2 as the final frame: the clip ends exactly on Image2, the plain real photo.'
  + ' Until that final cut, animate Image1 as it is in one continuous shot: the person keeps the exact face, hair (length and cut), facial hair and build shown in Image1 — never restyle, idealise or lengthen the hair; only the costume, setting and light are epic.';
/* v-trends-identity-audit: الكشف على الاحتياط — نقطته image-to-video بلا إطار أخير (مخطّطها image_url وحده)، فلا «صورته نفسها» في الطلب ولا Image1/Image2:
   النهاية بالشخص نفسه بلبس عاديّ، وقفل الوجه والشعر حتّى القطع الأخير كـTREND_REVEAL_GUIDE. بلا FRAME_LOCK: «اللبس كما هو» يناقض النهاية العاديّة */
const TREND_REVEAL_GUIDE_BK = ' Animate the attached image as the opening frame: until the final cut the person keeps the exact face, hair (length and cut), facial hair and build shown in it — never restyle, idealise or lengthen the hair; only the costume, setting and light are epic.'
  + ' The final shot shows that same face, hair and facial hair unchanged — only the clothes and background become plain and ordinary.';
const TREND_REF_GUIDE = ' Use the given image as a reference for video generation — keep the face and identity of the person in it. The image should not be used as a literal initial frame.';
/* v-trend-omni-refs: التوثيق يربط المرجع بالشخص داخل النصّ («a woman <IMAGE_REF_0> is walking»)، وomni-create يفعل ذلك في قفله؛
   أوامر الترندات (مكتوبة لـVeo) تقول «the reference image» بلا وسم — فيُلحق الوسم بها حين يكون للصورة مرجع واحد. */
function bindTrendRef(p) { return String(p).replace(/the reference image(?! <IMAGE_REF_)/g, 'the reference image <IMAGE_REF_0>'); }
/* صورة واحدة فيها شخصان (كشفهما الإطار): مرجعها الصورة نفسها، والإرشاد بالجمع كالأمر */
const TREND_FRAME_GUIDE_MANY = ' Use Image1 as the starting frame. Use Image2 as a reference for the video generation: it shows the same real people as Image1 — use it only to keep each person\'s own face and identity; the clothing and setting come from Image1 and the description, not from Image2.';
/* إطار المجموعة: «the reference image shows/contains N people» (أمر Veo) ← صور المراجع، كلّ صورة شخص */
function bindGroupRefs(p, n) {
  const tags = Array.from({ length: n }, (_, k) => '<IMAGE_REF_' + k + '>').join(n > 2 ? ', ' : ' and ').replace(/, (<IMAGE_REF_\d>)$/, ' and $1');
  return String(p).replace(/the reference image (shows|contains)/g, 'the reference photos ' + tags + ' show')
    .replace(/the reference image(?! <IMAGE_REF_)/g, 'the reference photos ' + tags);
}
const imgList = (n) => Array.from({ length: n }, (_, k) => 'Image' + (k + 2)).join(n > 2 ? ', ' : ' and ').replace(/, (Image\d)$/, ' and $1');
function groupRefDecl(n) { return '[# Sources <FIRST_FRAME>@Image1] [# References ' + Array.from({ length: n }, (_, k) => '<IMAGE_REF_' + k + '>@Image' + (k + 2)).join(' ') + '] '; }
function groupRefGuide(n) {
  return ' Use Image1 as the starting frame. Use ' + imgList(n) + ' as references for the video generation: each one shows one of the real people already in Image1'
    + ' — use them only to keep each person\'s own face and identity, never as extra people; the clothing and setting come from Image1 and the description.';
}
/* v-video-identity-pose: صورة المستخدم أوّل إطار + الصورة نفسها مرجعًا (Omni يقبل الدورين معًا — FRAME_DECL في omni-create). إرشاد
   محايد بلا «شخص حقيقيّ»: الأفاتار يبقى أفاتارًا والمنتج منتجًا، والمرجع يحفظ الشكل حين يلتفت أو يُرى من زاوية أخرى. */
/* v-omni-role-words (توثيق المحرّك ١٧ نوفمبر ٢٠٢٦: وسوم التحكّم داخل النصّ مهجورة في الإصدار الجديد وغير مدعومة فيما بعده — «صِف دور كلّ
   صورة بلغة طبيعيّة»): للإصدار الجديد (omni-create.roleWords) سطر أوّل يعرّف دور كلّ صورة بترتيبها في input بدل سطر الوسوم — «exact
   opening frame» هو ما كان يفعله <FIRST_FRAME> حرفيًّا — ويسمّي «the reference image» التي تقولها القوالب. الباقي هو أمر الوسوم نفسه
   بعد حذف كلّ وسم وتسمية Image1/Image2 بترتيبهما (trendOmni)، فالقوالب وأقفال الوجه حرفيًّا. الإصدار الحاليّ بوسومه كما هو. */
const FIRST_DECL_WORDS = 'One image is attached, the reference image: it is the exact opening frame of the video. ';
const REF_DECL_WORDS = 'One image is attached: it is the reference image — a reference only, never a frame of the video. ';
const REVEAL_DECL_WORDS = 'Two images are attached: the first image is the exact opening frame of the video and the second image, the reference photo, is its exact final frame. ';
function groupRefDeclWords(n) {
  return (n > 2 ? 'Four' : 'Three') + ' images are attached: the first image is the exact opening frame of the video; the '
    + (n > 2 ? 'second, third and fourth' : 'second and third') + ' images are the reference photos, one person in each. ';
}
const PHOTO_REF_GUIDE = ' Use Image1 as the starting frame. Image2 is the same subject as Image1: use it only to keep its exact look — face, proportions, colours and art style — whenever it turns, moves or is seen from another angle; never redraw it more realistic, more cartoonish or generic.';
async function trendOmni(o) {
  const omni = require('./omni-create.js');
  const input = [];
  let prompt = o.prompt;
  /* v-omni-role-words: wd = سطر تعريف الأدوار بالكلمات لهذا الفرع؛ role = دور الصور إن كان واحدًا (task الاحتياطيّ) */
  let wd = '', role = '';
  if (o.imageBase64) {
    input.push({ type: 'image', data: o.imageBase64, mime_type: o.imageMime || 'image/png' });
    /* v-trend-omni-face: Omni يصنع افتراضيًّا عدّة لقطات بقطع بينها، والقطع يعيد رسم الوجه — لقطة واحدة متّصلة (توثيقه حرفيًّا) */
    const cuts = o.multiShot ? '' : TREND_NO_CUTS; // قالب مونتاج بنصّه (عشر دول…) يبقى بلقطاته
    const refs = o.framed ? (o.refs || []).filter((r) => r && r.data).slice(0, 3) : [];
    const turn = o.trend ? TREND_TURN_GUIDE : ''; // v-trends-identity-audit: الترندات وحدها — الوصف الحرّ «سينمائي» كلامه هو الذي يقود الحركة
    if (o.framed && o.lastFrame && o.lastFrame.data) {
      /* v-trends-oct-12 («سامحوني.. هذي الحقيقة»): الإطار الأسطوريّ أوّلًا وصورته نفسها آخرًا — صيغة التوثيق حرفيًّا
         «[# Sources <FIRST_FRAME>@Image1 <LAST_FRAME>@Image2]… the second image as the final frame» */
      input.push({ type: 'image', data: o.lastFrame.data, mime_type: o.lastFrame.mime || 'image/png' });
      prompt = TREND_REVEAL_DECL + prompt + cuts + TREND_REVEAL_GUIDE;
      wd = REVEAL_DECL_WORDS; role = 'frames';
    } else if (refs.length === 1) {
      /* الإطار الأوّل بوجهه في المشهد + مرجع ملامحه (لقطة الوجه أو صورته) — أدوار omni-create حرفيًّا، والمرجع مربوط في النصّ */
      input.push({ type: 'image', data: refs[0].data, mime_type: refs[0].mime || 'image/png' });
      prompt = omni.FRAME_DECL + bindTrendRef(prompt) + cuts + (o.people > 1 ? TREND_FRAME_GUIDE_MANY : omni.FRAME_GUIDE) + turn;
      wd = omni.FRAME_DECL_WORDS;
    } else if (refs.length > 1) {
      /* إطار المجموعة + صورة كلّ شخص مرجعًا لوجهه (صيغة التوثيق لعدّة مراجع) */
      refs.forEach((r) => input.push({ type: 'image', data: r.data, mime_type: r.mime || 'image/png' }));
      prompt = groupRefDecl(refs.length) + bindGroupRefs(prompt, refs.length) + cuts + groupRefGuide(refs.length) + turn;
      wd = groupRefDeclWords(refs.length);
    } else if (o.selfRef) {
      /* «سينمائي» بالصورة كما هي، أو ترند شخص تعذّر إطاره: الصورة نفسها أوّل إطار ومرجعًا (كان التعذّر يرسم الشخص كلّه من مرجع)؛
         والمونتاج (عشر دول، يوم في حياتي، قصّة بعدّة مشاهد) يبقى بلقطاته — cuts لا «بلا قطع» ثابتًا */
      input.push({ type: 'image', data: o.imageBase64, mime_type: o.imageMime || 'image/png' });
      prompt = omni.FRAME_DECL + bindTrendRef(prompt) + cuts + PHOTO_REF_GUIDE;
      wd = omni.FRAME_DECL_WORDS;
    } else if (o.framed || !o.person) {
      /* إطار مبنيّ بلا مرجع (ترند بعمر آخر — مرجع البالغ يشدّ الطفل إلى عمره)، أو صورة يُقصد تحريكها هي نفسها
         (منتج، مكان، حيوان، «حرّك الصورة»): أوّل إطار كما كانت عند Veo (instance.image) */
      prompt = '[# Sources <FIRST_FRAME>@Image1] ' + prompt + cuts + ' Use Image1 as the starting frame.' + (o.framed ? turn : '');
      wd = FIRST_DECL_WORDS; role = 'frame';
    } else {
      /* ترند شخص بلا إطار مبنيّ (بيكسار ورمضان، أو تعذّر الإطار): الصورة مرجع لا لقطة أولى — كانت تظهر خامًا في أوّل الفيديو.
         صيغة التوثيق: «Use the given image(s) as references… should not be used as literal initial frames». */
      prompt = '[# References <IMAGE_REF_0>@Image1] ' + bindTrendRef(prompt) + cuts + TREND_REF_GUIDE;
      wd = REF_DECL_WORDS; role = 'ref';
    }
  }
  /* v-omni-role-words: الإصدار المرسَل إليه هو الحكم — الجديد يأخذ الأمر نفسه بلا أيّ وسم (ولو كتبه المستخدم) وبسطر تعريف الأدوار */
  const model = o.model || process.env.OMNI_VIDEO_MODEL || 'gemini-omni-1.1-flash';
  const W = omni.roleWords(model);
  if (W) prompt = wd ? wd + omni.imageWords(omni.stripRoleTags(prompt)) : omni.stripRoleTags(prompt);
  input.push({ type: 'text', text: prompt });
  const rf = Object.assign({ type: 'video', resolution: o.quality === 'high' ? '1080p' : '720p', aspect_ratio: o.ratio === '720:1280' ? '9:16' : '16:9', delivery: 'uri' }, o.durationSec ? { duration: o.durationSec + 's' } : {});
  /* v-video-one-shot: التمديد يرث نسبة الفيديو الممدود. v-video-full-dialogue: ودقّته الافتراضيّة (٧٢٠) لا تُرسل — طلب التمديد بأقلّ ما
     يوثّقه المحرّك (معرّف التفاعل السابق والنصّ والمدّة)، فلا يُرفض لحقل زائد */
  if (o.previous) { delete rf.aspect_ratio; if (rf.resolution === '720p') delete rf.resolution; }
  const upstream = await fetch((process.env.GEMINI_API_BASE || GL).replace(/\/+$/, '') + '/interactions', {
    method: 'POST',
    headers: { 'x-goog-api-key': o.apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({
      model,
      input,
      response_format: rf,
      background: false, store: true, stream: false, // v-omni-store: الرابط يشترط store:true (وبه يُمدّ الفيديو لاحقًا بمعرّف تفاعله)
      /* v-video-full-dialogue (تشغيلة المالك ١٩ نوفمبر: المحرّك ردّ ٤٠٠ «previous_interaction_id is not allowed when video task is set»
         فلم يُمدّ فيديوه): التمديد بمعرّف التفاعل السابق وحده، ونوعه من نصّ الأمر («Extend this video…» — توثيق المحرّك)، بلا task */
    }, o.previous ? { previous_interaction_id: o.previous } : omni.roleTask(role, W))),
    signal: AbortSignal.timeout(omni.omniTimeoutFor(Date.now() - o.t0, Number(process.env.OMNI_TIMEOUT_MS || 270000))),
  });
  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) return { status: upstream.status, msg: (data && data.error && data.error.message) ? data.error.message : JSON.stringify(data) };
  for (const s of (data.steps || [])) {
    if (!s || s.type !== 'model_output') continue;
    for (const c of (s.content || [])) if (c && c.type === 'video' && c.uri) return { uri: c.uri, id: typeof data.id === 'string' ? data.id : '' };
  }
  return { empty: true }; // اكتمل بلا فيديو (غالبًا فلاتر الأمان)
}

module.exports = async (req, res) => {
  const t0 = Date.now(); // v-trend-omni: ميزانيّة النداء المتزامن داخل حدّ الدالّة
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }
  /* v-video-giveback: خارج try — الرمية بعد الخصم (نداء الإنشاء أو إطار المجموعة) كانت تردّ ٥٠٠ بلا ردّ نقاط ولا فكّ قفل */
  let chargedUser = null;
  let videoLocked = null;
  let chargedPay = null; // v-refund-kind: نتيجة الخصم نفسها — الردّ يعود إلى نوعه
  try {
    let body = req.body;
    if (!body || typeof body === 'string') body = JSON.parse(body || '{}');
    let { promptText, ratio, token, quality, imageBase64, imageMime, durationSeconds } = body;
    /* v-video-one-shot (المالك ١٧ نوفمبر: «اريده فيديو كامل مره وحده مااريد فيديو مقاطع»): extendOp = رقم عمليّة «سينمائي» سابقة يمدّها
       المحرّك نفسه (تكملة متّصلة في آخر الفيديو، ٣–١٠ ثوانٍ للمرّة وحتّى ٣٠ ثانية للفيديو كلّه — توثيق المحرّك) فيخرج فيديو واحد لا مقاطع
       تُلصق. بلا صور (سياقه الفيديو نفسه). والتوليدة الواحدة حتّى ١٥ ثانية (أقصى ما يصنعه المحرّك في مرّة) بدل ١٠. */
    const extOp = (!body.trend && typeof body.extendOp === 'string' && body.extendOp.indexOf(OMNI_OP_PREFIX) === 0) ? body.extendOp : '';
    if (extOp) { imageBase64 = ''; imageMime = ''; }
    const SEC_MAX = extOp ? OMNI_EXTEND_MAX : OMNI_ONE_MAX;
    /* v-video-full-dialogue: التمديد يكمل مشهدًا جاريًا بلا ثانية افتتاح — ميزانيّة كلامه بنصف ثانية صمت (١٦ كلمة في ١٠ث) كخطّة العميل */
    const sayLead = extOp ? require('./video-trends.js').EXTEND_SAY_LEAD : 1;
    /* v-video-dialogue-fit: الحوار الأطول من المقطع يصل المحرّك بما يتّسع له وحده (المدّة ٣–١٠ كما يصل Omni، وغيرها ٨) — قبل حفظ
       الوصف فيبني الإطار والقفل منه؛ العميل نبّه قبل الخصم بالدالّة نفسها. الترند بقالبه */
    if (!body.trend && promptText) {
      const fitSec0 = parseInt(durationSeconds, 10);
      const fit = require('./video-trends.js').fitDialogue(promptText, fitSec0 >= 3 && fitSec0 <= SEC_MAX ? fitSec0 : 8, sayLead);
      if (fit.dropped) { promptText = fit.text; console.log('[veo-create] dialogue fitted to the clip: ' + fit.kept + '/' + fit.turns + ' lines, ' + fit.keptWords + '/' + fit.words + ' words'); }
    }
    const rawDesc = promptText; /* v-video-first-frame: وصف المستخدم قبل الأسلوب والقفل — مشهد أوّل الإطار */
    /* v-trend-people: شخصيّتان أو ثلاث — الصور الزائدة تصل في imagesBase64 ويُبنى منها أوّل إطار واحد. */
    /* v-trends-oct-12: ترند شخص واحد بطبيعته («سامحوني»، «من ينقذك؟») — الصور الزائدة تُهمل، والأولى في imageBase64 كما كانت */
    const singleSubject = !!body.trend && require('./trend-people.js').SINGLE_SUBJECT_TRENDS.has(String(body.trend));
    const trendPeople = (!singleSubject && Array.isArray(body.imagesBase64))
      ? body.imagesBase64.map((d, i) => ({ data: d, mime: (body.imagesMime || [])[i] })).filter((x) => x && x.data)
      : [];
    /* v-video-trends: ترند بلمسة — الأمر يُبنى على الخادم من قالب الترند ومدخلات المستخدم */
    const hasImage = !!(imageBase64 && String(imageBase64).trim());
    /* v-trend-omni-refs: صورة المستخدم كما رفعها — الإطار يحلّ محلّها في imageBase64، وتبقى هي مرجع الملامح عند Omni */
    const userPhoto = hasImage ? { data: String(imageBase64).trim(), mime: imageMime || 'image/png' } : null;
    /* v-video-first-frame (المالك: «كل الفيديوات»): مع صورة يُبنى أوّل إطار بوجه الشخص في مشهد الوصف أو الترند ثمّ
       يحرّكه المحرّك (trend-people.soloFirstFrame) — للوصف الحرّ، ولترندات الشخص الواحد في SOLO_FRAME_TRENDS.
       keepPhoto (شخصيّة المحادثة الكرتونيّة الجاهزة) = الصورة نفسها أوّل إطار كما كانت. */
    const tp = require('./trend-people.js');
    /* v-trend-omni-face: على Omni يُبنى الإطار أيضًا لترندات الشخص المنقول إلى مشهد أو عمر (OMNI_FRAME_TRENDS)، وللمتحوّل أثناء
       الفيديو بلحظته الأولى (OMNI_MORPH_TRENDS) — صورته الخام أوّل إطار كانت تظهر ثمّ يقطع المحرّك ويرسم وجهًا آخر. Veo كما كان. */
    const trendId = String(body.trend || '');
    const omniTrend = !!body.trend && trendEngine() === 'omni';
    const cinemaOmni = !body.trend && cinemaEngine() === 'omni';
    const morph = omniTrend && tp.OMNI_MORPH_TRENDS.has(trendId);
    const reveal = omniTrend && tp.OMNI_REVEAL_TRENDS.has(trendId); // v-trends-oct-12: إطار أسطوريّ أوّلًا وصورته نفسها آخرًا
    const soloWanted = hasImage && !body.keepPhoto && tp.firstFrameOn() && (body.trend
      ? (trendPeople.length <= 1 && (tp.SOLO_FRAME_TRENDS.has(trendId) || (omniTrend && (tp.OMNI_FRAME_TRENDS.has(trendId) || morph || reveal))))
      : !!(rawDesc && String(rawDesc).trim()) && tp.freeFrameOn(body)); // v-photo-as-is: الوصف الحرّ بلا رسم إلّا الأنمي المختار
    /* أنمي/كرتون الواجهة: سطر الأسلوب أوّل الوصف (كان لا يصل هذا المحرّك أصلًا) */
    if (!body.trend && body.style === 'anime' && promptText && String(promptText).trim()) promptText = tp.STYLE_ANIME_VIDEO + String(promptText).trim();
    let trendParams = null; /* v-two-people: لإعادة بناء أمر الترند بصيغة الجمع إن كشف الإطار شخصين في صورة واحدة */
    /* v-video-speech-pace: الوصف الحرّ الذي يطلب كلامًا يحمل قاعدة توقيت الكلام بمدّة المقطع (٣–١٠ كما يصل Omni، وغيرها ٨) — داخل
       القفل قبل سطره الأخير، وبلا صورة بعد الوصف داخل حدّه؛ يُقصّ الوصف لا هي. الترند بقالبه */
    const freeSec = parseInt(durationSeconds, 10);
    const pace = body.trend ? '' : require('./video-trends.js').speechPace(rawDesc, freeSec >= 3 && freeSec <= SEC_MAX ? freeSec : 8, sayLead);
    if (body.trend) {
      const trendsLib = require('./video-trends.js');
      const bParams = trendsLib.sceneParams(String(body.trend), Object.assign({}, body.params || {}, { hasImage }, singleSubject ? { people: 1 } : {})); /* v-trend-scenes: قبل القصّ */
      trendParams = bParams;
      let built = trendsLib.buildTrendPrompt(String(body.trend), bParams, TREND_OPTS);
      if (!built) { res.status(400).json({ error: 'unknown trend' }); return; }
      /* v-video-photo-identity: قفل الإطار الأوّل (FRAME_LOCK) يُلحق بعد البناء لترندات الأشخاص — فيُحجز له
         مكانه هنا: يُقصّ كلام المستخدم وحده (الاسم يتكرّر في بعض القوالب) لا الأقفال. أطول حالة قيست: ٢٧٨٩. */
      for (let keep = 360; (trendPeople.length > 1 || soloWanted) && built.prompt.length + FRAME_LOCK.length > VEO_PROMPT_MAX && keep >= 0; keep -= 40) {
        const cut = (v) => String(v || '').slice(0, keep);
        built = trendsLib.buildTrendPrompt(String(body.trend), Object.assign({}, bParams, { name: cut(bParams.name), text: cut(bParams.text), extra: cut(bParams.extra) }), TREND_OPTS) || built;
      }
      promptText = built.prompt; ratio = ratio || built.ratio; if (!durationSeconds) durationSeconds = 8;
    } else if (hasImage && promptText) {
      /* v-video-identity: الوصف الحرّ مع صورة — قفل الهويّة نفسه كالترندات.
         v-photo-as-is: الصورة نفسها أوّل إطار (لا رسم) — قفل محايد بلا «الشخص الحقيقيّ» (الأفاتار والكرتون يبقيان كما هما) */
      promptText = soloWanted ? require('./video-trends.js').withIdentityLock(promptText, VEO_FREE_IMAGE_MAX, undefined, undefined, pace)
        : require('./video-trends.js').withPhotoLock(promptText, VEO_FREE_IMAGE_MAX, undefined, pace);
    } else if (pace && promptText) {
      promptText = require('./video-trends.js').fitPace(promptText, pace, VEO_FREE_MAX); // v-video-speech-pace
    }
    let durSec = parseInt(durationSeconds, 10);
    const omniDur = durSec >= 3 && durSec <= SEC_MAX ? durSec : 8;
    if (![4, 6, 8].includes(durSec)) durSec = 0; // 0 = default (leave to Veo)
    if (!promptText || !String(promptText).trim()) {
      res.status(400).json({ error: 'Missing promptText' });
      return;
    }

    /* v-video-stream: فحص المفتاح قبل أيّ خصم — كان بعد spendPoints وvideoLock ويردّ ٥٠٠ بلا
       استرجاع ولا فكّ قفل، فغياب المفتاح يحرق نقاط المستخدم في كلّ محاولة. */
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) { console.error('[veo-create] missing provider key'); res.status(500).json({ error: 'تعذّر توليد الفيديو الآن. أعد المحاولة.' }); return; }

    // 💰 نظام النقاط: Veo 3 متاح للجميع — المالك بلا حدود، وغيره يدفع
    // 400 نقطة للفيديو الواحد. يُسترجع الرصيد تلقائيًا لو فشل الطلب.
    const pointsLib = require('./points.js');
    const gate = await checkOwnerBypass(token);
    /* v-talkchar-confirm (مراجعة باب المال): سؤال السعر وحده قبل خطوة مدفوعة تسبق الفيديو (كرتنة الشخصيّة الناطقة) — كانت الكرتنة
       تُخصم ثمّ يأتي سؤال الفيديو، فالإلغاء يقول «لم تُخصم أيّ نقاط» وقد خُصمت، ومن رصيده لا يكفي الفيديو يدفع الكرتون ثمّ يُردّ.
       لا خصم هنا ولا قفل ولا نداء مزوّد ولا صلاحيّة باقة؛ الموافقة يحملها العميل إلى الإنشاء (confirmed:true). */
    if (req.query && req.query.action === 'veo-price') { /* إجراء مستقلّ لا علم في الجسم: موجّه أقدم يرفضه (404) فلا يصير إنشاءً مدفوعًا عند تراجع النشر */
      if (gate.allowed) { res.status(200).json({ ok: true, priceOk: true }); return; }
      const pcUser = gate.reason === 'auth' ? null : pointsLib.verifyPointsToken(token);
      if (!pcUser) { res.status(401).json({ error: 'auth_required' }); return; }
      if (await require('./_videoSubs.js').denyFree(res, pcUser)) return; // v-video-subs: الفيديو للمشتركين — قبل سؤال الخصم
      const withCartoon = body.withCartoon === true;
      /* v-trend-one-confirm: قصّة ترند (trend + scenes) — المجموع، ومهلة الثلاث دقائق يتولّاها العميل بين المشاهد (لا تُرفض القصّة هنا) */
      const tScenes = body.trend ? Math.min(TREND_SCENES_MAX, Math.max(1, parseInt(body.scenes, 10) || 1)) : 0;
      /* v-video-dialogue-clips: حوار الوصف الحرّ على مقاطع متتالية (clips ٢–٤، engine=minimax لـ«سريع») — المجموع كالقصّة، ولا تُرفض بالمهلة */
      const dClips = Math.min(DIALOGUE_CLIPS_MAX, Math.max(0, parseInt(body.clips, 10) || 0)); // الترند بمشاهده (tScenes ≥ ١) فلا يُقرأ له
      const story = tScenes ? await trendSteps(pcUser, tScenes, pointsLib.COSTS)
        /* v-video-dialogue-merge: استئناف سلسلة توقّفت (resume) — الباقي وحده ولو مقطعًا واحدًا، بسعر محرّكه لا بسعر «سينمائي» المفرد */
        : ((dClips > 1 || (dClips === 1 && body.resume === true)) ? await dialogueSteps(pcUser, dClips, body.engine === 'minimax', pointsLib.COSTS) : null);
      const pcSteps = story || await talkSteps(pcUser, withCartoon, pointsLib.COSTS);
      const pcCost = pcSteps.reduce((a, s) => a + s[1], 0);
      const pcLeft = story ? 0 : await require('./abuse-guard.js').videoCooldownLeft(pcUser); // VIP خارج المهلة كما في videoLock أدناه (pay.owner)
      if (pcLeft > 0 && !(await require('./_vip.js').isVip(pcUser))) { res.status(429).json({ error: 'video_cooldown', retryAfter: pcLeft }); return; }
      if (!(await pointsLib.canAfford(pcUser, pcSteps))) { res.status(402).json({ error: 'points_insufficient', needed: pcCost }); return; }
      /* لا خصم على القصّة كلّها (صلاحيّة الباقة) أو على VIP (spendPoints لا يخصم منه) = لا سؤال */
      if (story && (!pcCost || await require('./_vip.js').isVip(pcUser))) { res.status(200).json({ ok: true, priceOk: true }); return; }
      const pcGate = !story
        ? (withCartoon ? pointsLib.requireConfirmation(body, pcCost, 'شخصيّة كرتونيّة ناطقة') : pointsLib.requireConfirmation(body, pcCost, 'فيديو سينمائي بالصوت'))
        : tScenes
          ? pointsLib.requireConfirmation(body, pcCost, 'قصّة ترند بعدّة مشاهد — فيديو بالصوت لكلّ مشهد') /* حرفيّ (video-names): المجموع في النصّ نفسه */
          : pointsLib.requireConfirmation(body, pcCost, 'فيديو حوار بعدّة مقاطع متتالية — فيديو بالصوت لكلّ مقطع'); /* v-video-dialogue-clips */
      if (pcGate) { res.status(pcGate.status).json(pcGate.payload); return; }
      res.status(200).json({ ok: true, priceOk: true });
      return;
    }
    /* v-video-one-shot: قبل أيّ خصم أو قفل — لا يُمدّ إلّا فيديو أنتجه المحرّك نفسه وحُفظ معرّف تفاعله (ما أنتجه الاحتياط أو انتهى عمره
       لا يُمدّ): رفضٌ بلا خصم، والعميل يكمل بلقطة مرجعيّة كما كان */
    let ext = null;
    if (extOp) {
      let rec = null;
      try { rec = JSON.parse((await require('./kv.js').kvGetRaw(omniOpKey(extOp))) || 'null'); } catch (e) { rec = null; /* سجلّ لا يُقرأ = لا يُمدّ */ }
      if (!cinemaOmni || !rec || !rec.iid) { const no = require('./_videoFail.js').startFail(409, 'extend source missing'); res.status(no.code).json(no.body); return; }
      ext = { iid: String(rec.iid) };
    }
    /* التوليدة الأطول من ١٠ ثوانٍ والتمديد وما سيُمدّ (extendable) على إصدار المحرّك الذي يصنعها؛ غيرها على إصداره كما كان */
    const longOmni = cinemaOmni && (!!ext || omniDur > 10 || body.extendable === true);
    if (!gate.allowed) {
      if (gate.reason === 'auth') { res.status(401).json({ error: 'auth_required' }); return; }
      const username = pointsLib.verifyPointsToken(token);
      if (!username) { res.status(401).json({ error: 'auth_required' }); return; }
      if (await require('./_videoSubs.js').denyFree(res, username)) return; // v-video-subs: الفيديو للمشتركين — قبل سؤال الخصم
      quality = await require('./_qualityGate.js').gateQuality(username, quality); // v-quality-gate: الجودة العالية للمشتركين والمالك
      /* v-plan-videos: الترند وحده (لا الوصف الحرّ) يُصرف من صلاحيّة فيديوهات الباقة أوّلًا — بلا تأكيد خصم. نفادها = كما كان. */
      let pay = (body.trend && (await require('./_planVideos.js').planVideoLeft(username)) > 0)
        ? await pointsLib.spendPoints(username, pointsLib.COSTS.veo_video, 'veo_video', { planVideoOnly: true }) : null;
      if (!pay || !pay.ok) {
        const gateVeo = pointsLib.requireConfirmation(body, pointsLib.COSTS.veo_video, 'فيديو سينمائي بالصوت');
        if (gateVeo) { res.status(gateVeo.status).json(gateVeo.payload); return; }
        pay = await pointsLib.spendPoints(username, pointsLib.COSTS.veo_video, 'veo_video');
      }
      if (!pay.ok) {
        res.status(402).json({ error: 'points_insufficient', needed: pointsLib.COSTS.veo_video, points: pay.points || 0 });
        return;
      }
      chargedUser = username; chargedPay = pay;
      // v-plan-routing: فيديو واحد كلّ ٣ دقائق لكلّ حساب — VIP خارجها (pay.owner). القفل يُفكّ لو فشل Veo.
      if (!pay.owner) {
        const __vl = await require('./abuse-guard.js').videoLock(username);
        if (!__vl.ok) {
          await pointsLib.refundPoints(username, pointsLib.COSTS.veo_video, pay); chargedUser = null; /* v-video-giveback: رُدّ هنا — catch لا يردّ ثانيةً */
          res.status(429).json({ error: 'video_cooldown', retryAfter: __vl.retryAfter });
          return;
        }
        videoLocked = username;
      }
    }


    /* v-trend-face-swap (المالك: «صلحة الاشكال الملامح»): برو يعيد رسم الوجه في الإطار وOmni يحفظ وجه الإطار — فبعد بنائه يُبدَّل وجه
       كلّ شخص بوجه صورته (face-swap.js). مطفأ افتراضيًّا (TREND_FACE_SWAP) والإنفاق بموافقة المالك؛ لترندات الشخص على Omni وحدها، بلا
       الفنّيّة واللعب والعمر الآخر و«فلاش باك VHS». «الزومبي» المرجع الأوّل وحده (الثاني هو المتحوّل)، و«من ينقذك؟» نسختان منه.
       مطفأ = الخيارات كما كانت حرفيًّا. */
    const swapTrend = omniTrend && tp.omniPersonTrend(trendId) && !tp.SOLO_FRAME_ART_TRENDS.has(trendId) && !tp.SOLO_FRAME_TOY_TRENDS.has(trendId)
      && !tp.AGE_SHIFT_TRENDS.has(trendId) && trendId !== 'vhsflashback' && !tp.ART_STYLE_RE.test(tp.trendScene(promptText));
    const swapOpt = (swapTrend && require('./face-swap.js').enabledFor(gate.allowed))
      ? Object.assign({ until: t0 + OMNI_FRAME_MS, owner: !!gate.allowed }, trendId === 'zombielove' ? { only: [0] } : {}, trendId === 'saveyourself' ? { multi: true } : {},
        tp.ALONE_SCENE_TRENDS.has(trendId) ? { alone: true } : {}, tp.HAT_SCENE_TRENDS.has(trendId) ? { hat: true } : {}) // v-trend-hair-lock
      : null;
    /* v-trend-hair-lock (المالك: «فعّلته وأعدت النشر» والوجه تغيّر): كلّ تخطٍّ للتبديل كان سطرًا في سجلّ Vercel وحده — الآن سطر في سجلّ
       المالك (log-error، كما fal-fallback). منتظَر بسقف ١٫٥ث ولا يرمي؛ الرسالة بلا توقيت فيجمع _errors.js تكرارها عدًّا وتنبيهًا واحدًا لكلّ سبب. */
    const ownerNote = (scope, msg) => require('./log-error.js').logErrorAndFlush(scope, new Error(msg));
    /* v-face-lock-out (المالك ٢١ نوفمبر: «الترندات تغير ملامح الوجه… كلهم» ثمّ «عدلها»): تركيب الوجه مفعّل لهذا الطلب ومزوّده متوقّف
       (رصيده خلص) — كانت الخطوة تُتخطّى بصمت ويُصنع فيديو مدفوع بوجه مرسوم. الآن كقاعدته لرصيد الصور والفيديو (v-credit-out):
       لا فيديو، والنقاط والقفل يُردّان هنا، ورمز unavailable («الخدمة متوقّفة مؤقّتًا» بلغة الواجهة)، وسطر في سجلّ المالك.
       اللبس والعطب العابر والسقف اليوميّ كما كانت: الفيديو يُصنع بالإطار نفسه. */
    const faceLockOut = (fr) => !!(swapOpt && fr && !fr.swapped && require('./face-swap.js').providerOut(fr.swapWhy));
    const faceLockStop = async (where, why) => {
      await ownerNote('face-swap/' + where, 'trend=' + trendId + ' stopped why=' + String(why || '?').slice(0, 80));
      if (chargedUser) await pointsLib.refundPoints(chargedUser, pointsLib.COSTS.veo_video, chargedPay);
      if (videoLocked) await require('./abuse-guard.js').releaseVideoLock(videoLocked);
      chargedUser = null; videoLocked = null; /* رُدّ هنا — catch لا يردّ ثانيةً */
      const fail = require('./_videoFail.js').startFail(403, '');
      res.status(fail.code).json(fail.body);
    };
    if (swapTrend && gate.allowed && !swapOpt && (soloWanted || (body.trend && trendPeople.length > 1))) {
      await ownerNote('face-swap/gate', 'trend=' + trendId + ' swap=' + require('./face-swap.js').gateWhy(true));
    }

    /* v-trend-people: أوّل إطار فيه كلّ الأشخاص معًا في مشهد الترند، ثمّ يحرّكه المحرّك. بعد القفل
       عمدًا: مهلة الثلاث دقائق هي ما يحدّ نداءات الدمج. فشله = لا خصم ولا قفل (يُردّان هنا). */
    let groupFramed = false; // v-trend-omni: الصورة صارت أوّل إطار (دور Image1 عند Omni)
    let groupRefs = null; // v-trends-identity-audit: مرجع كلّ شخص من بناء الإطار (لقطة وجهه، وإلّا صورته) — لمحرّك الفيديو
    if (body.trend && trendPeople.length > 1) {
      /* v-two-people: مشهد القالب وحده — فقرة «WHO THEY ARE» ليست مشهدًا (كانت أوّل ٧٠٠ حرف من «المشهد») */
      /* v-trend-frame-look: العمر الآخر والأسلوب الفنّيّ يصلان إطار المجموعة على المحرّكين (قفل الشكل بلا عمر آخر وبصيغته الفنّيّة)؛
         بلا خيار = undefined كما كان على Veo */
      const gOpt = Object.assign(trendEngine() === 'omni' ? { timeoutMs: OMNI_FRAME_MS } : {}, morph ? { start: true } : {},
        tp.AGE_SHIFT_TRENDS.has(trendId) ? { ageShift: true } : {}, tp.SOLO_FRAME_ART_TRENDS.has(trendId) ? { art: true } : {});
      if (swapOpt) gOpt.swap = swapOpt; // v-trend-face-swap: مطفأ = الخيارات كما كانت
      if (tp.PRESENT_SELF_TRENDS.has(trendId)) gOpt.presentSelf = true; // v-trends-identity-audit: نسخة كلّ واحد بعمره الحاليّ مقفلة (مع ageShift وحده)
      const frame = await require('./trend-people.js').groupFirstFrame(apiKey, trendPeople, tp.trendScene(promptText), ratio, Object.keys(gOpt).length ? gOpt : undefined);
      if (frame && frame.b64 && faceLockOut(frame)) { await faceLockStop('group', frame.swapWhy); return; } // v-face-lock-out
      if (frame && frame.b64) {
        imageBase64 = frame.b64; imageMime = frame.mime; groupFramed = true;
        groupRefs = Array.isArray(frame.refs) && frame.refs.length ? frame.refs : null;
        if (swapOpt) console.log('[veo-create] group frame ready swap=' + (frame.swapped || 0) + (frame.swapWhy ? ' (' + String(frame.swapWhy).slice(0, 60) + ')' : ''));
        if (swapOpt && !frame.swapped) await ownerNote('face-swap/group', 'trend=' + trendId + ' swap=0 why=' + String(frame.swapWhy || '?').slice(0, 80)); // v-trend-hair-lock
        /* v-trend-identity: الإطار الأوّل بُني للتوّ بوجوه الأشخاص الحقيقيّة داخل مشهد الترند، لكنّ أمر
           الترند نفسه يبقى «Transform the person … into …» — فيعيد المحرّك تنفيذ التحويل فوق إطار
           نُفِّذ فيه أصلًا، ويرسم وجوهًا جديدة. هذا السطر يُلحق أخيرًا فيغلب: التحويل انتهى، والمطلوب
           تحريك ما في الإطار كما هو. v-trend-omni-face: المتحوّل أثناء الفيديو (Omni) — إطاره قبل التحوّل، والقفل يمنعه. */
        if (!morph) promptText += FRAME_LOCK;
      }
      else if (frame && frame.error) {
        if (chargedUser) await pointsLib.refundPoints(chargedUser, pointsLib.COSTS.veo_video, chargedPay);
        if (videoLocked) await require('./abuse-guard.js').releaseVideoLock(videoLocked);
        chargedUser = null; videoLocked = null; /* v-video-giveback: رُدّ هنا — catch لا يردّ ثانيةً */
        /* v-trend-codes (فحص الترندات ٢٤ أكتوبر): فشل إطار المجموعة كان نصًّا عربيًّا ثابتًا «أعد المحاولة» بـ٥٠٢ لكلّ سبب — نفاد رصيد
           المزوّد يُقرأ زحامًا (والعميل لا يعرض «الخدمة متوقّفة مؤقّتًا»)، والنصّ عربيّ في اللغات الـ١٣. الآن رمز كبدء الفيديو نفسه:
           نفاد/مفتاح = unavailable، زحام = video_busy، صورة محجوبة = video_rejected؛ والعربيّ في message_ar. */
        const fail = frame.rejected
          ? { code: 502, body: { error: 'video_rejected', message_ar: String(frame.error).replace(/ \([A-Z_]+\)$/, ''), retryable: false } }
          : require('./_videoFail.js').startFail(frame.upstream || frame.status || 502, frame.tech);
        res.status(fail.code).json(fail.body);
        return;
      }
    }

    /* v-video-first-frame: شخص واحد — أوّل إطار بوجهه في المشهد (الترند: مشهد القالب وحده وأسلوبه)، ثمّ القفل نفسه
       كإطار المجموعة. أيّ عطب = الصورة نفسها أوّل إطار كما كانت، فلا يفشل فيديو بسبب الإطار. */
    let framed = false;
    let frameRef = null; // v-trend-omni: لقطة الوجه من الإطار الفرديّ (Image2 عند Omni)
    let soloPeople = 0; // v-trend-omni-refs: شخصان كشفهما الإطار في صورة واحدة — إرشاد المرجع بالجمع
    if (soloWanted) {
      const solo = await tp.soloFirstFrame(apiKey, { data: String(imageBase64).trim(), mime: imageMime },
        body.trend ? tp.trendScene(promptText) : String(rawDesc), ratio,
        Object.assign({ style: body.trend ? '' : body.style, artHint: !!body.trend && tp.SOLO_FRAME_ART_TRENDS.has(String(body.trend)), budgetMs: 90000,
          start: morph, ageShift: omniTrend && tp.AGE_SHIFT_TRENDS.has(trendId), single: singleSubject, /* v-video-identity-mirror: انعكاس المرآة ليس شخصًا ثانيًا */
          /* v-trend-frame-face: Omni يحفظ وجه الإطار طوال المقطع — فالإطار 2K بوجه كبير؛ الدمية والليغو 2K وحده (لعبة صغيرة في عبوتها) */
          detail: (omniTrend && !tp.SOLO_FRAME_TOY_TRENDS.has(trendId)) || cinemaOmni, hiRes: omniTrend || cinemaOmni }, swapOpt ? { swap: swapOpt } : {},
          /* v-trends-identity-audit: نسخته بعمره الحاليّ بشعرها ولحيتها ووضعيّتها من الصورة (احضن نفسك الصغير، كبسولة الزمن) */
          omniTrend && tp.PRESENT_SELF_TRENDS.has(trendId) ? { presentSelf: true } : {}));
      if (solo && solo.b64 && faceLockOut(solo)) { await faceLockStop('solo', solo.swapWhy); return; } // v-face-lock-out
      if (solo && solo.b64) {
        imageBase64 = solo.b64; imageMime = solo.mime;
        /* v-two-people: الإطار كشف شخصين في الصورة الواحدة — الأمر بصيغة الجمع (كلّ واحد بوجهه) قبل القفل */
        if (solo.people > 1 && !singleSubject) {
          const vt = require('./video-trends.js');
          if (body.trend) {
            const b2 = vt.buildTrendPrompt(String(body.trend), Object.assign({}, trendParams, { people: solo.people }), TREND_OPTS);
            if (b2 && b2.prompt.length + FRAME_LOCK.length <= VEO_PROMPT_MAX) promptText = b2.prompt;
          } else {
            promptText = vt.withIdentityLock((body.style === 'anime' ? tp.STYLE_ANIME_VIDEO : '') + String(rawDesc).trim(), VEO_FREE_IMAGE_MAX, undefined, solo.people, pace);
          }
        }
        /* v-trend-omni-face: المتحوّل أثناء الفيديو — إطاره قبل التحوّل، والقفل يمنعه؛ v-trends-oct-12: والكشف ينتهي بصورته لا بالإطار */
        if (!morph && !reveal) promptText += FRAME_LOCK;
        framed = true; frameRef = solo.ref || null; soloPeople = singleSubject ? 0 : (solo.people || 0);
        console.log('[veo-create] first frame ready' + (solo.cached ? ' (cached)' : '') + (body.trend ? ' for trend ' + String(body.trend).slice(0, 20) : '')
          + (swapOpt ? ' swap=' + (solo.swapped || 0) + (solo.swapWhy ? ' (' + String(solo.swapWhy).slice(0, 60) + ')' : '') : ''));
        if (swapOpt && !solo.swapped) await ownerNote('face-swap/solo', 'trend=' + trendId + ' swap=0 why=' + String(solo.swapWhy || '?').slice(0, 80) + (solo.cached ? ' cached' : '')); // v-trend-hair-lock
      } else {
        console.warn('[veo-create] first frame skipped: ' + ((solo && solo.error) || 'none'));
        /* v-trend-hair-lock: إطار ترند الشخص سقط = المحرّك يرسم وجهًا جديدًا من المرجع بلا تبديل — يُرى في سجلّ المالك */
        if (omniTrend && tp.omniPersonTrend(trendId)) await ownerNote('trend-frame/solo', 'trend=' + trendId + ' skipped why=' + String((solo && solo.error) || 'none').slice(0, 80));
      }
    }

    /* v-fal-backup: بدء الفيديو عند الاحتياط — سجلّ الطابور (عطب كتابته لا يُسقطه: veo-status يبني الرابط من الرقم) وتذكرة الخصم
       نفسها التي يكتبها النجاح، ثمّ {op}. رفضه = false فيكمل المتّصل مساره القديم (الردّ ورمز الخطأ) حرفيًّا. محاولة واحدة لكلّ طلب. */
    let falTried = false;
    const viaFal = async (spec, where) => {
      falTried = true;
      const s = await falBackup.startVideo(spec, { where });
      if (!s || !s.op) return false;
      try { await require('./kv.js').kvSetRaw(falOpKey(s.op), JSON.stringify(s.rec), OMNI_OP_TTL_SEC); }
      catch (e) { console.error('[veo-create] backup record not saved (status rebuilds it): ' + (e && e.message)); }
      await require('./video-job.js').rememberVideoJob(s.op, { username: chargedUser, cost: pointsLib.COSTS.veo_video, locked: !!videoLocked, pay: chargedPay });
      chargedUser = null; videoLocked = null;
      console.log('[veo-create] ' + (body.trend ? 'trend ' + String(body.trend).slice(0, 20) : 'cinematic') + ' started on the backup engine (' + where + ')');
      res.status(200).json({ op: s.op });
      return true;
    };
    const falRescue = (status, msg) => !falTried && falBackup.enabled() && falBackup.geminiCreditOut(status, msg);

    if (omniTrend || cinemaOmni) {
      let oPrompt = String(promptText).trim();
      if (cinemaOmni && framed) oPrompt = require('./video-trends.js').withIdentityLock((body.style === 'anime' ? tp.STYLE_ANIME_VIDEO : '') + String(rawDesc).trim(), VEO_FREE_IMAGE_MAX, 'the reference image <IMAGE_REF_0>', soloPeople > 1 ? soloPeople : undefined, pace) + FRAME_LOCK;
      const oCap = body.trend ? VEO_PROMPT_MAX : (framed ? VEO_FREE_IMAGE_MAX + FRAME_LOCK.length : (hasImage ? VEO_FREE_IMAGE_MAX : VEO_FREE_MAX));
      /* قصّة المحادثة في مقطع واحد (oneClip بعدّة مشاهد) لقطات متتالية بنصّها — كقوالب المونتاج */
      const multiShot = tp.MULTI_SHOT_TRENDS.has(trendId) || !!(trendParams && trendParams.oneClip && Array.isArray(trendParams.scenes) && trendParams.scenes.length > 1);
      /* v-fal-backup: مدخل الاحتياط — الأمر الخامّ بلا وسوم أدوار Interactions (Image1/Image2)، ودور الصورة كما يختاره trendOmni: إطار مبنيّ
         أو صورة تُحرَّك = أوّل إطار؛ صورة شخص بلا إطار = مرجع ملامح بوسم <IMAGE_REF_0> وإرشاده. الإطار مع لقطة الوجه = الإطار وحده
         (الاحتياط لا يجمع أوّل إطار ومرجعًا)، و«سامحوني» بلا صورته إطارًا أخيرًا. «بلا قطع» كما عند Omni (النموذج نفسه). */
      const oImg = imageBase64 && String(imageBase64).trim();
      /* v-video-identity-pose: مرجع الصورة نفسها مع أوّل إطار خامّ — «سينمائي» بلا إطار مرسوم، وترند الشخص الذي تعذّر إطاره (بيكسار ورمضان
         يبقيان مرجعًا وحده عمدًا: شخصيّة مستوحاة لا الصورة أوّل إطار).
         v-trends-identity-audit: يُحسب هنا قبل الاحتياط — ترند الشخص الذي تعذّر إطاره كان على الاحتياط مرجعًا وحده (يُرسم الوجه من جديد)، والآن
         صورته أوّل إطار (asRef=false) كنجاح الإطار؛ و«حرّك الصورة» بأشخاصها والتفاتها (OMNI_SELFREF_PHOTO_TRENDS) مرجعًا أيضًا عند Omni */
      const selfRef = !framed && !groupFramed && !!oImg && ((cinemaOmni && body.style !== 'anime') || (omniTrend && tp.omniPersonTrend(trendId) && !tp.OMNI_REF_TRENDS.has(trendId)
        && !tp.OMNI_REVEAL_TRENDS.has(trendId) && !tp.AGE_SHIFT_TRENDS.has(trendId) /* الكشف ينتهي بصورته، والعمر الآخر لا يبدأ بالبالغ — يبقيان مرجعًا */
        /* تحويل الأسلوب (جيبلي، صلصال، أنمي، ليغو، دمية، شخصيّة لعبة) و«أنمي» السينمائيّ: «احفظ أسلوب الصورة» يناقض الطلب — كما كانا */
        && !tp.SOLO_FRAME_ART_TRENDS.has(trendId) && !tp.ART_STYLE_RE.test(tp.trendScene(promptText))
        && trendPeople.length <= 1 && ((require('./video-trends.js').TRENDS[trendId] || {}).photo !== 'none')) /* ترند بلا خانة صورة (صورة المحادثة) يبقى مرجعًا */
        || (omniTrend && tp.OMNI_SELFREF_PHOTO_TRENDS.has(trendId)));
      const asRef = !!oImg && !(framed || groupFramed) && tp.omniPersonTrend(trendId) && !selfRef;
      const fPlain = String(promptText).trim().slice(0, oCap);
      const fCuts = oImg && !multiShot ? TREND_NO_CUTS : '';
      /* v-trends-identity-audit: الكشف بإطاره على الاحتياط — «يقطع إلى الصورة المرجعيّة نفسها» بلا صورة مرجعيّة في الطلب ← الشخص نفسه بلبس عاديّ،
         وقفل الوجه والشعر بلا وسوم Image1/Image2؛ وإطار مبنيّ (لا الكشف) يأخذ سطر الالتفات كما عند Omni */
      const fReveal = reveal && framed && !!oImg;
      const fBody = fReveal ? fPlain.replace('it cuts to the reference photo itself', 'it cuts to the same person in plain everyday clothes') + TREND_REVEAL_GUIDE_BK
        : fPlain + fCuts + (body.trend && (framed || groupFramed) && !reveal ? TREND_TURN_GUIDE : '');
      /* v-omni-role-words: الاحتياط بوسمه كما هو — صفحة نقطته (قُرئت ١٧ نوفمبر ٢٠٢٦) ما زالت توثّق ربط المرجع بـ<IMAGE_REF_0> داخل النصّ */
      const falSpec = { prompt: asRef ? bindTrendRef(fPlain) + fCuts + TREND_REF_GUIDE : fBody, portrait: ratio === '720:1280', durationSec: body.trend ? 8 : omniDur };
      if (asRef) falSpec.refs = [{ b64: oImg, mime: imageMime || 'image/png' }];
      else if (oImg) falSpec.image = { b64: oImg, mime: imageMime || 'image/png' };
      /* رصيد Gemini خلص قبل دقائق ← الاحتياط مباشرة بلا نداء فاشل قبله */
      if (!ext && await falBackup.geminiOutRecently() && await viaFal(falSpec, 'veo-create/omni')) return; /* الاحتياط لا يمدّ فيديو */
      const r = await trendOmni({ apiKey, prompt: (ext ? OMNI_EXTEND_LEAD : '') + oPrompt.slice(0, oCap), durationSec: body.trend ? 0 : omniDur,
        previous: ext ? ext.iid : '', model: longOmni ? (process.env.OMNI_LONG_MODEL || 'gemini-omni-1.2-flash') : '', imageBase64: imageBase64 && String(imageBase64).trim(),
        imageMime, framed: framed || groupFramed, ratio, quality, t0, person: tp.omniPersonTrend(trendId), trend: !!body.trend,
        /* v-trend-omni-refs (المالك بعد v-trend-omni-face: «بعده يغيّر شكل الشخصيّة في الملامح»): مرجع الملامح مع كلّ إطار مبنيّ —
           لقطة الوجه، وإلّا الصورة نفسها كما في omni-create (السيلفي: وجه يملأ الصورة لا تُقصّ له لقطة، فكان الإطار وحده)، وصور
           الأشخاص مع إطار المجموعة (كان بلا أيّ مرجع). ترند العمر الآخر بلا مرجع البالغ (يشدّ الطفل إلى عمره) إلّا رحلة العمر. */
        /* v-trends-oct-12: الكشف — صورته نفسها <LAST_FRAME> بدل المرجع */
        lastFrame: reveal && framed ? userPhoto : null,
        refs: ((tp.AGE_SHIFT_TRENDS.has(trendId) && !morph) || (reveal && framed)) ? []
          : groupFramed ? (tp.omniPersonTrend(trendId) ? (groupRefs || trendPeople).map((x) => ({ data: String(x.data).trim(), mime: x.mime || 'image/png' })) : []) /* منتج أو مكان بعدّة صور: ليست وجوه أشخاص */
            : framed ? [frameRef || userPhoto] : [],
        people: soloPeople,
        selfRef, /* v-video-identity-pose — محسوب أعلاه (يشترك فيه الاحتياط) */
        /* قصّة المحادثة في مقطع واحد (oneClip بعدّة مشاهد) لقطات متتالية بنصّها — كقوالب المونتاج */
        multiShot });
      if (!r.uri) {
        /* v-fal-backup: نفاد الرصيد وحده (لا الزحام ولا الرفض) ← الاحتياط قبل أيّ ردّ؛ قبوله {op} بخصمه وتذكرته، ورفضه المسار القديم */
        if (!ext && r.status && falRescue(r.status, r.msg)) {
          await falBackup.markGeminiOut();
          if (await viaFal(falSpec, 'veo-create/omni')) return;
        }
        if (chargedUser) await pointsLib.refundPoints(chargedUser, pointsLib.COSTS.veo_video, chargedPay);
        if (videoLocked) await require('./abuse-guard.js').releaseVideoLock(videoLocked);
        chargedUser = null; videoLocked = null; /* v-video-giveback: رُدّ هنا — catch لا يردّ ثانيةً */
        if (r.status) {
          console.error('[veo-create] omni upstream ' + r.status + ' (image=' + (ext ? 'extension' : oImg ? (body.keepPhoto ? 'kept-frame' : 'yes') : 'none') + (longOmni ? ', long ' + omniDur + 's' : '') + '): ' + String(r.msg).slice(0, 300)); /* v-video-dialogue-reject: هل رُفض ومعه لقطة مرجعيّة؟ */
          const fail = require('./_videoFail.js').startFail(r.status, r.msg); /* نفاد الرصيد unavailable · زحام video_busy · رفض video_rejected */
          res.status(fail.code).json(fail.body);
        } else {
          console.warn('[veo-create] omni: completed without a video (likely safety filters)');
          res.status(502).json({ error: 'video_rejected', message_ar: 'لم يُنتَج فيديو (قد يكون الطلب محجوبًا بفلاتر الأمان) — جرّب صورة أو وصفًا آخر.', retryable: false });
        }
        return;
      }
      const op = OMNI_OP_PREFIX + require('crypto').randomUUID();
      await require('./kv.js').kvSetRaw(omniOpKey(op), JSON.stringify(Object.assign({ uri: r.uri }, r.id ? { iid: r.id } : {})), OMNI_OP_TTL_SEC); /* v-video-one-shot: معرّف التفاعل — به يُمدّ */
      // v-video-refund: التذكرة كـVeo — veo-status يسوّيها عند التسليم، والكنس يردّها إن لم يُسلَّم
      await require('./video-job.js').rememberVideoJob(op, { username: chargedUser, cost: pointsLib.COSTS.veo_video, locked: !!videoLocked, pay: chargedPay });
      chargedUser = null; videoLocked = null;
      console.log('[veo-create] ' + (body.trend ? 'trend ' + String(body.trend).slice(0, 20) : 'cinematic') + ' ready on omni' + (ext ? ' (extension +' + omniDur + 's)' : longOmni ? ' (long ' + omniDur + 's)' : '') + ' in ' + Math.round((Date.now() - t0) / 1000) + 's');
      res.status(200).json({ op });
      return;
    }

    const model = quality === 'high' ? 'veo-3.1-generate-preview' : 'veo-3.1-fast-generate-preview';
    const aspectRatio = ratio === '720:1280' ? '9:16' : '16:9';
    /* v-video-photo-identity: حدّ ١٥٠٠ كان يقصّ قفل «الإطار الأوّل يُظهر كلّ شخص… لا تحوّل مرّة ثانية»
       في كلّ ترند متعدّد الأشخاص (٣٣٠ من ٣٣٠ قياسًا) لأنّه يُلحق بعد بناء الأمر — الحدّ الآن حسب المسار
       (انظر رأس الملفّ)، وللقفل مكانه محجوز عند البناء. */
    const prompt = String(promptText).trim().slice(0, body.trend ? VEO_PROMPT_MAX : (framed ? VEO_FREE_IMAGE_MAX + FRAME_LOCK.length : (hasImage ? VEO_FREE_IMAGE_MAX : VEO_FREE_MAX)));

    // Veo 3.1 image-to-video: attach a starting image when provided so the
    // generated clip animates that exact character (with native audio/speech).
    const instance = { prompt };
    if (imageBase64 && String(imageBase64).trim()) {
      instance.image = {
        bytesBase64Encoded: String(imageBase64).trim(),
        mimeType: imageMime || 'image/png',
      };
    }
    /* v-fal-backup: المسار القديم (TREND_ENGINE/CINEMA_ENGINE=veo) — الأمر نفسه وصورته أوّل إطار كـinstance.image */
    const falVeo = { prompt, portrait: aspectRatio === '9:16', durationSec: body.trend ? 8 : omniDur };
    if (instance.image) falVeo.image = { b64: instance.image.bytesBase64Encoded, mime: instance.image.mimeType };
    if (await falBackup.geminiOutRecently() && await viaFal(falVeo, 'veo-create/veo')) return;

    const upstream = await fetch(GL + '/models/' + model + ':predictLongRunning', {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instances: [instance],
        parameters: durSec ? { aspectRatio, durationSeconds: durSec } : { aspectRatio },
      }),
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const msg = (data && data.error && data.error.message) ? data.error.message : JSON.stringify(data);
      /* v-fal-backup: نفاد الرصيد ← الاحتياط قبل الردّ، ورفضه المسار القديم */
      if (falRescue(upstream.status, msg)) {
        await falBackup.markGeminiOut();
        if (await viaFal(falVeo, 'veo-create/veo')) return;
      }
      if (chargedUser) await pointsLib.refundPoints(chargedUser, pointsLib.COSTS.veo_video, chargedPay);
      if (videoLocked) await require('./abuse-guard.js').releaseVideoLock(videoLocked);
      chargedUser = null; videoLocked = null; /* v-video-giveback: رُدّ هنا — catch لا يردّ ثانيةً */
      console.error('[veo-create] upstream ' + upstream.status + ': ' + String(msg).slice(0, 300));
      const fail = require('./_videoFail.js').startFail(upstream.status, msg); /* v-video-names: مؤقّت · عطب عندنا · رفض للطلب (_videoFail.js) */
      res.status(fail.code).json(fail.body);
      return;
    }
    // v-video-refund: تذكرة المهمّة — فشلها لاحقًا عند الاستطلاع يردّ الخصم ويفكّ القفل.
    await require('./video-job.js').rememberVideoJob(data.name, { username: chargedUser, cost: pointsLib.COSTS.veo_video, locked: !!videoLocked, pay: chargedPay });
    chargedUser = null; videoLocked = null; /* v-video-giveback: التذكرة تملك الردّ من هنا — catch لا يردّ مرّتين (كـactor-create) */
    res.status(200).json({ op: data.name });
  } catch (e) {
    /* v-video-giveback: أيّ رمية بعد الخصم (انقطاع أو مهلة عند نداء الإنشاء) تردّ النقاط وتفكّ القفل كـomni-create — أفضل جهد لا يحجب الردّ */
    try {
      if (chargedUser) await require('./points.js').refundPoints(chargedUser, require('./points.js').COSTS.veo_video, chargedPay);
      if (videoLocked) await require('./abuse-guard.js').releaseVideoLock(videoLocked);
    } catch (e2) { typeof require === 'function' && require('./_swallow.js').swallow(e2, '_lib/veo-create:533'); /* guard-ok — فشل الاسترجاع لا يُخفي الخطأ الأصليّ، ويُسجَّل أدناه */ }
    console.error('[veo-create] ' + (e && e.stack ? e.stack : e));
    res.status(500).json({ error: 'تعذّر بدء الفيديو مؤقتًا — أعد المحاولة بعد لحظات.', retryable: true });
  }
};
module.exports.VEO_PROMPT_MAX = VEO_PROMPT_MAX;
module.exports.DIALOGUE_CLIPS_MAX = DIALOGUE_CLIPS_MAX; // v-video-dialogue-clips
module.exports.OMNI_OP_PREFIX = OMNI_OP_PREFIX;
module.exports.OMNI_ONE_MAX = OMNI_ONE_MAX; // v-video-one-shot
module.exports.OMNI_EXTEND_MAX = OMNI_EXTEND_MAX;
module.exports.omniOpKey = omniOpKey;
module.exports.FAL_OP_PREFIX = FAL_OP_PREFIX; // v-fal-backup
module.exports.falOpKey = falOpKey;
module.exports.OMNI_OP_TTL_SEC = OMNI_OP_TTL_SEC; // v-lock-vid (srv-video-5): omni-create يحفظ ناتجه بالمدّة نفسها
module.exports.trendEngine = trendEngine;
module.exports.cinemaEngine = cinemaEngine;
module.exports.TREND_NO_CUTS = TREND_NO_CUTS;
module.exports.TREND_REF_GUIDE = TREND_REF_GUIDE;
module.exports.bindTrendRef = bindTrendRef;
module.exports.groupRefDecl = groupRefDecl;
module.exports.groupRefGuide = groupRefGuide;
module.exports.bindGroupRefs = bindGroupRefs;
module.exports.TREND_FRAME_GUIDE_MANY = TREND_FRAME_GUIDE_MANY;
module.exports.TREND_REVEAL_DECL = TREND_REVEAL_DECL;
module.exports.TREND_REVEAL_GUIDE = TREND_REVEAL_GUIDE;
module.exports.VEO_FREE_IMAGE_MAX = VEO_FREE_IMAGE_MAX;
module.exports.VEO_FREE_MAX = VEO_FREE_MAX;
module.exports.FRAME_LOCK = FRAME_LOCK;
module.exports.PHOTO_REF_GUIDE = PHOTO_REF_GUIDE; // v-video-identity-pose
module.exports.TREND_TURN_GUIDE = TREND_TURN_GUIDE; // v-trends-identity-audit
module.exports.TREND_REVEAL_GUIDE_BK = TREND_REVEAL_GUIDE_BK; // v-trends-identity-audit
module.exports.FIRST_DECL_WORDS = FIRST_DECL_WORDS; // v-omni-role-words
module.exports.REF_DECL_WORDS = REF_DECL_WORDS;
module.exports.REVEAL_DECL_WORDS = REVEAL_DECL_WORDS;
module.exports.groupRefDeclWords = groupRefDeclWords;
