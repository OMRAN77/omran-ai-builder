// api/_lib/free-facts.js — v-free-facts (المالك ٢٢ ديسمبر، بعد مراجعة رسائل المستخدمين: «المعلومات غير كافية وليست دقيقة،
// وفيه عن شخصيّات سياسيّة ودينيّة وغيرها»). السلسلة المجّانيّة بلا أدوات ولا بحث حيّ، فسؤال «من هو فلان؟» يُجاب من ذاكرة
// النموذج وحدها: اسم مشابه، تاريخ مخترَع، منصب قديم. هنا شيئان بلا أيّ إنفاق (لا مزوّد ولا مفتاح بحث):
//   ١) سؤال عن شخص أو جهة أو مفهوم → تُقرأ مقدّمة مقالته من الموسوعة الحرّة (ويكيبيديا، واجهتها العامّة) وتُلحق بآخر رسالة
//      للمستخدم بالترويسة نفسها التي تفهمها FREE_NOTE («[قرأ التطبيق هذا المحتوى الآن من …]») وبسطرَي الحالة نفسيهما كقراءة
//      الروابط (free-read.js)، فلا نصّ واجهة جديد. لا نتيجة أو عطل = المحادثة كما هي، والردّ لا يتأخّر أكثر من المهلة.
//   ٢) ACCURACY_NOTE: قاعدة دقّة لكلّ ردّ مجّانيّ — لا اختراع في الأشخاص والتواريخ والأرقام، وغير المتأكَّد منه يُقال.
// البحث الحيّ المدفوع للمجّانيّ إنفاق (باب مقفل) فلم يُمسّ.
'use strict';

const TIMEOUT_MS = 4000;
const MAX_PAGES = 2;
const PER_PAGE = 1500;
const MSG_MAX = 240;   // سؤال قصير مباشر فقط — الرسائل الطويلة سياقها فيها
const SUBJECT_MAX = 60;

const ACCURACY_NOTE = '\n\n[الدقّة — إلزامي]: في الأشخاص (سياسيّين ورجال دين ومشاهير وغيرهم) والجهات والتواريخ والأرقام والمناصب والأحداث: '
  + 'لا تخترع ولا تخمّن ولا تخلط بين اسمين متشابهين. اذكر ما أنت متأكّد منه فقط، وما لست متأكّدًا منه قل صراحةً إنّك غير متأكّد منه. '
  + 'المنصب أو الحال «الحاليّ» قد يكون تغيّر بعد معلوماتك فنبّه لذلك بجملة قصيرة. في المسائل الدينيّة والسياسيّة فرّق بين الثابت المتّفق عليه '
  + 'والمختلف فيه، وانسب القول لأصحابه ولا تقدّم رأيًا على أنّه حقيقة. إن وُجد في الرسالة مرجع قرأه التطبيق فاعتمد عليه قبل ذاكرتك. '
  + 'وأجب جوابًا وافيًا: التعريف، ثمّ أهمّ الحقائق بتواريخها، لا سطرًا مبتورًا.';

const B = '(?:^|[\\s،,.:؛!?؟\\-—(«"\'])[وف]?'; // حدّ كلمة يعمل مع العربيّة (\\b لا يعرفها)
const PATTERNS = [
  new RegExp(B + '(?:من\\s*(?:هو|هي|هم|هما)|منهو|منهي|منو|مين(?:\\s+(?:هو|هي|هم))?|من\\s+(?:يكون|تكون|كان|كانت))\\s+(.+)', 'i'),
  new RegExp(B + '(?:ما\\s*(?:هو|هي)|شنو|شنهو|شنهي|شو\\s+(?:هو|هي)|ايش\\s+(?:هو|هي)|إيش\\s+(?:هو|هي)|وش\\s+(?:هو|هي)|ما\\s+معنى|ما\\s+المقصود\\s+ب)\\s*(.+)', 'i'),
  new RegExp(B + '(?:معلومات|نبذة|نبذه|سيرة|سيره|تعريف|ترجمة|ترجمه)\\s+(?:عن|حول|ب)?\\s*(.+)', 'i'),
  new RegExp(B + '(?:حد[ّ]?ثني|كل[ّ]?مني|خب[ّ]?رني|[اأ]خبرني|عر[ّ]?فني|علمني|قل\\s*لي|قول\\s*لي|قولي|احك[يِ]?\\s*لي|احكيلي|اشرح\\s*لي)\\s+(?:عن|على|حول|ب)\\s*(.+)', 'i'),
  new RegExp(B + '(?:متى|وين|[اأ]ين|كيف)\\s+(?:ولد|وُلد|ولدت|توف[يى]|تُوف[ّ]?ي|مات|ماتت|استشهد|ت[أا]سس|ت[أا]سست|[اأ]نش[ئىي]ء?|قامت|سقطت|وقعت|حدثت|بد[أا]ت|انتهت)\\s+(.+)', 'i'),
  new RegExp(B + '(?:كم\\s+عمر|ما\\s+منصب|شو\\s+منصب|ما\\s+جنسي[ةه])\\s+(.+)', 'i'),
  /(?:^|[\s,.:;!?("'])(?:who\s+(?:is|was|are|were)|what\s+(?:is|was|are)|tell\s+me\s+about|information\s+(?:about|on)|when\s+(?:was|were|did))\s+(.+)/i,
];
// ما ليس سؤالًا موسوعيًّا: المخاطَب والمتكلّم والتطبيق نفسه
const SELF_RE = /^(?:[اأإ]نت|[اأإ]نتي|[اأ]نا|هذا|هذه|هذي|هاي|ذا|هو|هي|رأيك|اسمك|عمران|مها|التطبيق|البرنامج|you|your|this|that|it|i|me|my)(?:\s|$)/i;

// سؤال رأي أو نصيحة أو فتوى أو سعر لا تعريف: الموسوعة لا تجيبه، ومقالة قريبة الاسم تشوّش
const ADVICE_RE = /^(?:ال)?(?:[اأ]فضل|[اأ]حسن|[اأ]سو[أا]|[اأ]رخص|[اأ]غلى|فرق|طريق[ةه]|طرق|سبب|[اأ]سباب|فوا[ئي]د|[اأ]ضرار|حكم|سعر|[اأ]سعار|حل|حلول|ر[أا]ي|نصيح[ةه]|نصا[ئي]ح|خطوات|علاج|best|difference|way|price|reason)(?:\s|$)/i;

function lastUserText(convo) { return require('./free-read.js').lastUserText(convo); }

/** موضوع السؤال الموسوعيّ في نصّ المستخدم، أو '' إن لم يكن سؤالًا من هذا النوع. */
function factSubject(text) {
  const t = String(text == null ? '' : text).replace(/\s*\[[^\[\]]*\]\s*$/, '').trim(); // وسم العميل في آخر الرسالة ليس من كلامه
  if (!t || t.length > MSG_MAX) return '';
  if (/https?:\/\//i.test(t) || /```|[{}<>=;]/.test(t)) return ''; // رابط (free-read يقرؤه) أو كود
  for (const re of PATTERNS) {
    const m = re.exec(t);
    if (!m) continue;
    let s = m[1].split(/[؟?!\n.،,؛:]/)[0];
    s = s.replace(/["«»“”'()]/g, ' ').replace(/\s+(?:بالتفصيل|باختصار|لو\s+سمحت|من\s+فضلك|بليز|please)\s*$/i, '').replace(/\s+/g, ' ').trim();
    if (s.length < 2 || s.length > SUBJECT_MAX || s.split(' ').length > 7 || SELF_RE.test(s) || ADVICE_RE.test(s)) return '';
    return s;
  }
  return '';
}

function wikiLang(subject) { return /[\u0600-\u06FF]/.test(subject) ? 'ar' : 'en'; }

function apiUrl(subject, lang) {
  return 'https://' + lang + '.wikipedia.org/w/api.php?action=query&format=json&redirects=1&generator=search&gsrnamespace=0&gsrlimit=' + MAX_PAGES
    + '&prop=extracts&exintro=1&explaintext=1&exlimit=' + MAX_PAGES + '&exchars=' + PER_PAGE + '&gsrsearch=' + encodeURIComponent(subject);
}

function pageUrl(title, lang) { return 'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(String(title).replace(/ /g, '_')); }

// جلب JSON من الواجهة العامّة بمهلة وبسقف حجم؛ يُستبدل في الاختبارات.
async function fetchJson(url) {
  const { fetchPublicUrl } = require('./safe-url.js');
  const { readCappedText } = require('./_html-text.js');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetchPublicUrl(url, { signal: ctrl.signal, headers: { 'User-Agent': 'OmranChat/1.0 (encyclopedia reference lookup)', Accept: 'application/json' } });
    if (!r.ok) return null;
    return JSON.parse(await readCappedText(r));
  } finally { clearTimeout(timer); }
}

/** مقدّمات المقالات المطابقة: [{ title, url, text }] مرتّبة بترتيب البحث؛ [] عند أيّ عطل أو لا نتيجة. */
async function lookup(subject, getJson) {
  const lang = wikiLang(subject);
  let data;
  try { data = await (getJson || fetchJson)(apiUrl(subject, lang)); } catch (e) { return []; } // guard-ok — الموسوعة تحسين: عطلها أو مهلتها = الردّ كما كان بلا مرجع
  const pages = data && data.query && data.query.pages;
  if (!pages || typeof pages !== 'object') return [];
  return Object.keys(pages).map((k) => pages[k])
    .filter((p) => p && p.title && typeof p.extract === 'string')
    .sort((a, b) => (Number(a.index) || 0) - (Number(b.index) || 0))
    .map((p) => ({ title: String(p.title), url: pageUrl(p.title, lang), text: p.extract.replace(/\s+\n/g, '\n').trim().slice(0, PER_PAGE) }))
    .filter((p) => p.text.length >= 80 && !/قد (?:يشير|تشير|يقصد|يُقصد)|may refer to/i.test(p.text.slice(0, 200))) // صفحة توضيح لا مقالة
    .slice(0, MAX_PAGES);
}

const REF_RULE = '(مرجع موسوعيّ قرأه التطبيق الآن: اعتمد عليه في الأسماء والتواريخ والمناصب قبل ذاكرتك. إن كان عن شخص أو شيء آخر غير '
  + 'المقصود في السؤال فتجاهله ولا تنسب ما فيه للمقصود. وما لا يغطّيه ولستَ متأكّدًا منه فقل إنّك غير متأكّد منه ولا تخمّن.)';

/** يأخذ ناتج preRead ({ convo, read }) ويُلحق المرجع الموسوعيّ بآخر رسالة للمستخدم إن كان سؤالها موسوعيًّا. لا يرمي أبدًا. */
async function preFacts(pre, args) {
  const convo = pre && pre.convo;
  const base = { convo, read: (pre && pre.read) || 0, facts: 0 };
  try {
    if (!Array.isArray(convo) || base.read || (args && args.skip)) return base; // رابط قُرئ أو صورة: السياق موجود
    const subject = factSubject(lastUserText(convo));
    if (!subject) return base;
    args.send({ status: '🌐 يقرأ صفحة…', k: 'stFetchPage' });
    const pages = await lookup(subject, args.fetchJson);
    if (!pages.length) return base;
    for (const p of pages) {
      const tl = args.trailLine('fetch_page', { url: p.url }, p.text);
      args.send({ status: '↳ ' + tl.text, k: tl.k, p: tl.p, cmd: p.url, out: p.text.slice(0, 400) });
    }
    const block = pages.map((p) => '[قرأ التطبيق هذا المحتوى الآن من ' + p.url + ']\n«' + p.title + '»:\n' + p.text).join('\n\n') + '\n\n' + REF_RULE;
    const copy = convo.slice();
    for (let i = copy.length - 1; i >= 0; i--) {
      const m = copy[i];
      if (!m || m.role !== 'user') continue;
      const extra = { type: 'text', text: '\n\n' + block };
      copy[i] = { role: 'user', content: typeof m.content === 'string' ? [{ type: 'text', text: m.content }, extra] : (Array.isArray(m.content) ? m.content : []).concat([extra]) };
      break;
    }
    return { convo: copy, read: base.read, facts: pages.length };
  } catch (e) {
    try { require('./log-error.js').logError('free-facts', e); } catch (e2) { require('./_swallow.js').swallow(e2, 'free-facts:log'); /* التسجيل نفسه تحسين */ }
    return base;
  }
}

module.exports = { preFacts, factSubject, lookup, apiUrl, pageUrl, wikiLang, ACCURACY_NOTE, REF_RULE, TIMEOUT_MS };
