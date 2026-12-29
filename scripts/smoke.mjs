// scripts/smoke.mjs — خمسة اختبارات دخان على نشرة حيّة.
//
// لماذا لا Playwright: طلبت الخطة متصفّحًا، لكن إضافته إلى تابعات
// المستودع تُثقل بناء Vercel بمئات الميغابايت لأجل خمسة تأكيدات
// معظمها على مستوى الشبكة. فالخمسة هنا بلا تابع واحد. فحص أخطاء
// الطرفية بالمتصفّح يبقى فحصًا يدويًا قبل كل ترقية إلى الإنتاج.
//
// الاستخدام:  node scripts/smoke.mjs [BASE_URL]
// افتراضيًا الإنتاج. MONITOR_KEY اختياري: بوجوده يتعمّق فحص الصحّة.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const BASE = (process.argv[2] || 'https://omran-ai-builder.vercel.app').replace(/\/$/, '');
const KEY = process.env.MONITOR_KEY || '';
let pass = 0, fail = 0;
const ok = (m) => { pass++; console.log('  ✓ ' + m); };
const no = (m) => { fail++; console.log('  ✗ ' + m); };
const get = async (p, o) => { try { return await fetch(BASE + p, o); } catch (e) { return { status: 0, err: e.message, headers: new Map(), text: async () => '' }; } };
const head = (r, k) => (r.headers.get ? r.headers.get(k) : '') || '';

// ① الصفحة وأصولها المحلّية — وتطابق بصمة الحزمة في ثلاثة أماكن.
async function page() {
  console.log('① الصفحة والأصول');
  const r = await get('/');
  r.status === 200 ? ok('/ → 200') : no(`/ → ${r.status}`);
  const html = await r.text();
  /<html/i.test(html) ? ok('HTML سليم') : no('ليس HTML');
  const m = html.match(/app\.bundle\.js\?v=([0-9a-f]+)/);
  const vHash = m ? m[1] : '';
  vHash ? ok('index يشير إلى الحزمة ببصمة ' + vHash) : no('لا بصمة ?v= في index');
  // كل أصل محلّي يشير إليه index يجب أن يُخدَم — الـ٤٠٤ الصامت يكسر الصفحة.
  const assets = [...new Set([...html.matchAll(/(?:src|href)="(\/[^"#?]+|[a-z][^":]*\.(?:js|css|png|json))(?:\?[^"]*)?"/g)].map((x) => x[1]))]
    .filter((u) => !/^https?:|^about:|^#/.test(u)).map((u) => (u.startsWith('/') ? u : '/' + u));
  let bad = [];
  for (const a of assets) { const x = await get(a, { method: 'GET' }); if (x.status !== 200) bad.push(`${a}:${x.status}`); }
  bad.length === 0 ? ok(`${assets.length} أصلًا محلّيًا كلّها ٢٠٠`) : no('أصول مفقودة → ' + bad.join(' '));
  // البصمة الحيّة مقابل المحلّية: يكشف تأخّر الأجزاء أو نشرة نصفية.
  const b = await get('/js/app.bundle.js');
  const live = createHash('sha1').update(await b.text()).digest('hex');
  const lp = 'js/app.bundle.js';
  if (existsSync(lp)) {
    const loc = createHash('sha1').update(readFileSync(lp, 'utf8')).digest('hex');
    live === loc ? ok('الحزمة الحيّة تطابق المحلّية') : no(`الحزمة الحيّة ${live.slice(0, 8)} ≠ المحلّية ${loc.slice(0, 8)}`);
  }
  return vHash;
}

// ② العامل الخدمي — وقائمة التخزين المسبق كلٌّ أو لا شيء.
async function sw(vHash) {
  console.log('② العامل الخدمي');
  const r = await get('/sw.js');
  r.status === 200 ? ok('/sw.js → 200') : no(`/sw.js → ${r.status}`);
  /javascript/i.test(head(r, 'content-type')) ? ok('نوع المحتوى javascript') : no('نوع المحتوى ' + head(r, 'content-type'));
  const src = await r.text();
  const cm = src.match(/CACHE_NAME\s*=\s*['"][^'"]*?([0-9a-f]{8})['"]/);
  if (cm && vHash) cm[1] === vHash ? ok('إصدار الذاكرة يطابق index') : no(`ذاكرة ${cm[1]} ≠ index ${vHash}`);
  // تُجرَّد التعليقات أوّلًا: قائمة sw.js تذكر داخل تعليقٍ مسارًا قديمًا
  // خاطئًا، ولولا التجريد لحسبه هذا الفحص أصلًا مفقودًا فصرخ زورًا.
  const clean = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1 ');
  const list = (clean.match(/STATIC_ASSETS\s*=\s*\[([\s\S]*?)\]/) || [, ''])[1];
  const items = [...list.matchAll(/['"]\.?(\/[^'"]*|)['"]/g)].map((x) => x[1] || '/');
  let bad = [];
  for (const a of items) { const x = await get(a); if (x.status !== 200) bad.push(`${a}:${x.status}`); }
  bad.length === 0 ? ok(`${items.length} أصلًا في التخزين المسبق كلّها ٢٠٠`) : no('التخزين المسبق سيفشل كلّه → ' + bad.join(' '));
}

const j = async (r) => { try { return JSON.parse(await r.text()); } catch { return null; } };

// ③ الدخول — يرفض الخطأ بـ٤٠١ لا ٥٠٠، ولا يسرّب سرًّا في جسم الرفض.
async function login() {
  console.log('③ الدخول');
  const r = await get('/api/account?action=auth', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'login', username: 'smoke-not-a-user', password: 'x'.repeat(12) }),
  });
  r.status >= 400 && r.status < 500 ? ok(`رفض ببيانات خاطئة → ${r.status}`) : no(`رفض ببيانات خاطئة → ${r.status}`);
  const t = await r.text();
  /eyJ|secret|sk_|AUTH_SECRET/i.test(t) ? no('جسم الرفض يسرّب شيئًا') : ok('جسم الرفض نظيف');
}

// ④ البوّابات — AI والمال بلا توكن. لا نداء حقيقي: لا رصيد يُحرق، والباب مقفل.
async function gates() {
  console.log('④ بوّابات AI والمال');
  const routes = [
    // بلا رسائل: يُختبر أنّ الحاجز قائم دون أن يُحرَق سطر واحد من الرصيد.
    ['/api/ai?action=deepseek', 'POST', '{}'],
    ['/api/account?action=create-checkout-session', 'POST', '{}'],
    ['/api/account?action=points', 'GET', null],
    ['/api/account?action=admin-stats', 'GET', null],
  ];
  for (const [p, method, body] of routes) {
    const r = await get(p, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body } : {}) });
    const t = await r.text();
    if (r.status >= 500) {
      // «الدفع غير مفعّل» ردٌّ مقصود مكتوب بيد صاحب المستودع لغياب مفتاح
      // Stripe في الإنتاج. باب مال مقفل: يُنبَّه عليه ولا يُلمَس ولا يُخفى.
      /not configured|غير مفعّل/.test(t) ? console.log(`  ⚠ ${p} → ${r.status} «الدفع غير مفعّل» — حالة معروفة، باب مقفل`)
        : no(`${p} → ${r.status} (خطأ خادم)`);
    } else if (r.status === 401 || r.status === 403) ok(`${p} → ${r.status} بلا توكن`);
    else ok(`${p} → ${r.status} (لا ٥٠٠)`);
  }
}

// ⑤ الصحّة — بمفتاح المراقب تعمّق، وبلا مفتاح تأكّد أن البوّابة قائمة.
async function health() {
  console.log('⑤ الصحّة');
  const bare = await get('/api/system?action=health');
  bare.status === 401 || bare.status === 403 ? ok('الصحّة محميّة بلا مفتاح') : no(`الصحّة بلا مفتاح → ${bare.status}`);
  if (!KEY) { console.log('  · لا MONITOR_KEY — تُخطّى القراءة العميقة'); return; }
  const r = await get('/api/system?action=health&key=' + encodeURIComponent(KEY));
  const d = await j(r);
  d && d.ok ? ok('ok: true') : no('ok غير صحيح');
  const rd = d && (d.redisOk ?? d.redis?.ok);
  rd === true ? ok('redisOk: true') : no('redis ' + JSON.stringify(rd));
  const e = d && d.env;
  if (e) (e.healthy ? ok : no)(`env healthy=${e.healthy} ${e.setCount ?? '?'}/${e.total ?? '?'}`);
  /* v-song-why: رموز أعطال الأغاني (رمز وعدد وتاريخ، بلا كلمات) — للقراءة، لا تُسقط الفحص */
  for (const x of ((d && d.serverErrors) || []).filter((y) => /^swallowed:song\//.test(String(y.route || '')))) console.log(`  · أغنية: ${x.route.slice(10)} | ${String(x.message).replace(/[^\w .-]+/g, ' ').slice(0, 120)} | ×${x.count} | ${x.lastAt || x.at}`);
}

// ⑥ مسارات يفتحها المتصفّح بتصفُّح كامل — انهيارها يُري الزائر صفحة Vercel
// نفسها لا رسالة من التطبيق، ولم تكن مغطّاة. ومعها نداء بهويّة جوّال، لأنّ
// بلاغ المالك كان «فقط في الهواتف» ومسار الجوّال يختار مزوّده بنفسه.
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 ' +
  '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

// ⓘ بطاقة هويّة النشرة خلف هذا العنوان. غرضها واحد: حين ينجح فحصٌ على
// عنوان النشرة ويفشل على النطاق بنفس الالتزام، فالسؤال ليس «ما العطب؟»
// بل «هل هما النشرة نفسها؟». رؤوس Vercel تجيب بلا تخمين.
// ② مِجسّ النشرة (v-deploy-probe): /deploy-probe.txt يكتبه الخادم من التزام النشرة الحيّة نفسها
// (VERCEL_GIT_COMMIT_SHA — api/_lib/deploy-probe.js)، ويُقارَن بالالتزام المنتظَر: EXPECT_COMMIT إن ضُبط، وإلّا
// HEAD هذه النسخة (smoke.yml يسحب deployment.sha). كان ملفًّا ثابتًا في المستودع يُقارَن بنفسه فينجح دائمًا.
// لا التزام منتظَر، أو غياب المِجسّ، أو رقم آخر = فشل — لا تخطٍّ ولا نجاح كاذب.
function expectedCommit() {
  const env = String(process.env.EXPECT_COMMIT || '').trim();
  if (env) return env.toLowerCase();
  try { return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().toLowerCase(); } catch (e) { return ''; }
}
// دمجان متتاليان: النطاق قد يخدم النشرة الأحدث قبل أن يصله فحص الأقدم — وهي تحوي التزامه، فالدمج حيّ (مراجعة النقض: كان ✗ كاذبًا
// «من نشرة أخرى»). سلف بالـgit: محلّيًّا أوّلًا، وإلّا جلب تاريخ الحيّ من origin (نسخة الورك فلو ضحلة). أيّ عطب = ليس سلفًا = ✗.
// الجلب فقط حين لا يوجد الحيّ محلّيًّا؛ SMOKE_FETCH=0 يمنعه (الاختبار بلا شبكة).
function isAncestor(want, got) {
  const git = (c) => { try { execSync('git ' + c, { stdio: 'ignore', timeout: 30000 }); return true; } catch (e) { return false; } };
  if (!git('cat-file -e ' + got + '^{commit}') && (process.env.SMOKE_FETCH === '0' || !git('fetch --quiet --depth=200 origin ' + got))) return false;
  return git('merge-base --is-ancestor ' + want + ' ' + got);
}
async function probe() {
  console.log('② مِجسّ النشرة');
  const want = expectedCommit();
  if (!/^[0-9a-f]{7,40}$/.test(want)) { no('لا التزام منتظَر (EXPECT_COMMIT أو git) — لا يُثبت شيء'); return; }
  const r = await get('/deploy-probe.txt');
  if (r.status !== 200) { no(`المِجسّ → ${r.status} — النشرة لا تعلن التزامها`); return; }
  const got = (((await r.text()).match(/commit=([0-9a-f]{7,40})\b/i) || [])[1] || '').toLowerCase();
  if (!got) { no('المِجسّ بلا رقم التزام'); return; }
  // الرقمان كاملان عادةً (٤٠)؛ إن قَصُر أحدهما فالمطابقة على طول الأقصر، ولا أقلّ من ٧.
  const n = Math.min(got.length, want.length);
  if (got.slice(0, n) === want.slice(0, n)) ok(`المِجسّ يطابق: commit=${got.slice(0, 7)}`);
  else if (got.length === 40 && want.length === 40 && isAncestor(want, got)) ok(`المِجسّ: نشرة أحدث تحوي الالتزام — حيّ=${got.slice(0, 7)} ⊇ منتظَر=${want.slice(0, 7)}`);
  else no(`المِجسّ من نشرة أخرى: حيّ=${got.slice(0, 7)} ≠ منتظَر=${want.slice(0, 7)}`);
}

async function identity() {
  console.log('\u24D8 هويّة النشرة خلف هذا العنوان');
  const r = await get('/');
  if (r.status === 0) { no('تعذّر الوصول — ' + (r.err || 'شبكة')); return; }
  for (const k of ['x-vercel-id', 'x-vercel-cache', 'x-matched-path', 'age', 'server']) {
    const v = head(r, k);
    if (v) console.log(`  · ${k}: ${String(v).slice(0, 90)}`);
  }
  const b = await get('/js/app.bundle.js');
  for (const k of ['x-vercel-id', 'x-vercel-cache', 'age']) {
    const v = head(b, k);
    if (v) console.log(`  · bundle ${k}: ${String(v).slice(0, 90)}`);
  }
}

// ⑦ اتّفاق عنوان العودة بين الخطوتين.
//
// redirect_uri_mismatch عاش لأنّ العنوان كان يُبنى مرّتين: المتصفّح من
// window.location.origin والخادم من SITE_URL. الفحص يسأل الخادم عمّا سيرسله
// فعلًا، ويقارن ما يضعه في رابط جوجل بما يعلنه — فإن افترقا مرّة أخرى ظهر
// هنا بالاسم بدل أن يظهر عند المستخدم كصفحة رفض من جوجل.
//
// ويطبع القيمتين في كلّ تشغيل: هما ما يجب أن يكون في Google Cloud Console،
// وقد ضاع علينا وقت طويل ونحن نخمّنهما.
async function oauthOrigin() {
  console.log('\u2466 اتّفاق عنوان العودة');
  const r = await get('/api/system?action=google-start&show=1');
  if (r.status !== 200) { no(`google-start&show=1 \u2192 ${r.status}`); return; }
  let j = null;
  try { j = JSON.parse(await r.text()); } catch (e) { no('show=1 \u2192 ردّ ليس JSON'); return; }
  if (!j.redirect_uri || !j.client_id) { no('show=1 \u2192 ينقصه redirect_uri أو client_id'); return; }
  // لا يُطبع redirect_uri خامًا قبل التحقّق أنّه عنوان: وُجد في الإنتاج أنّه
  // كان سرّ عميل جوجل ملصوقًا في SITE_URL، فطبعه السجلّ العلنيّ.
  let origin = null;
  try { const u = new URL(j.redirect_uri); if (u.protocol === 'https:') origin = u.origin; } catch (e) { origin = null; }
  if (!origin) { no('redirect_uri ليس عنوان https صالحًا \u2014 راجع SITE_URL في Vercel (لا يُطبع هنا)'); return; }
  console.log(`  \u00b7 redirect_uri: ${origin}/api/auth-google-callback`);
  console.log(`  \u00b7 client_id: ${j.client_id}`);
  // نصف إعداد جوجل — معرّف بلا سرّ — يعني أنّ كلّ دخول سيبلغ شاشة جوجل ثمّ
  // يفشل عند المبادلة بـ google_not_configured. حدث اليوم: السرّ لُصق في
  // خانة SITE_URL بدل GOOGLE_CLIENT_SECRET.
  if (j.client_secret_set === false) no('GOOGLE_CLIENT_SECRET غائب — الدخول بجوجل سيفشل عند المبادلة حتمًا');
  else if (j.client_secret_set === true) console.log('  \u00b7 GOOGLE_CLIENT_SECRET: \u2705 \u0645\u0636\u0628\u0648\u0637');
  if (j.site_url_set && j.site_url_valid === false) no('SITE_URL مضبوط بقيمة ليست عنوانًا \u2014 يُتجاهَل');
  console.log(`  \u00b7 client_id \u0645\u0646 \u0627\u0644\u0628\u064a\u0626\u0629: ${j.client_id_from_env ? '\u0646\u0639\u0645' : '\u0644\u0627 \u2014 \u0627\u062d\u062a\u064a\u0627\u0637 \u0645\u0643\u062a\u0648\u0628'}`);
  j.redirect_uri.endsWith('/api/auth-google-callback')
    ? ok('redirect_uri ينتهي بمسار العودة الصحيح')
    : no(`redirect_uri لا ينتهي بمسار العودة: ${j.redirect_uri}`);

  const g = await get('/api/system?action=google-start&state=smoke', { redirect: 'manual' });
  if (g.status !== 302) { no(`google-start \u2192 ${g.status} (يُنتظر 302)`); return; }
  const loc = head(g, 'location');
  if (!/^https:\/\/accounts\.google\.com\//.test(loc)) { no('التحويل ليس إلى جوجل'); return; }
  ok('يحوّل إلى accounts.google.com بـ302');
  const u = new URL(loc);
  u.searchParams.get('redirect_uri') === j.redirect_uri
    ? ok('العنوان في رابط جوجل يطابق ما يعلنه الخادم')
    : no(`افتراق: الرابط ${u.searchParams.get('redirect_uri')} \u2260 المعلَن ${j.redirect_uri}`);
  u.searchParams.get('client_id') === j.client_id
    ? ok('client_id في رابط جوجل يطابق ما يعلنه الخادم')
    : no('افتراق في client_id بين الرابط والمعلَن');
  u.searchParams.get('state') === 'smoke'
    ? ok('state يُمرَّر كما هو')
    : no('state لا يُمرَّر — حماية CSRF مكسورة');
}

async function navRoutes() {
  console.log('⑥ مسارات التصفُّح الكامل + هويّة جوّال');
  // ٥٠٠ هنا = انهيار الدالّة. أيّ رمز آخر (302 · 400 · 403 · 405) سلوك سليم.
  const routes = [
    ['/api/auth-google-callback', 'GET', null, {}],
    ['/api/auth-google-callback?error=access_denied', 'GET', null, {}],
    ['/api/media?action=img&id=smoke-probe', 'GET', null, {}],
    ['/api/raw', 'GET', null, {}],
    ['/api/ai?action=chat', 'POST', '{}', { 'user-agent': IPHONE_UA }],
    ['/api/ai?action=claude', 'POST', '{}', { 'user-agent': IPHONE_UA }],
  ];
  for (const [p, method, body, extra] of routes) {
    const r = await get(p, {
      method,
      headers: { 'content-type': 'application/json', ...extra },
      redirect: 'manual',
      ...(body ? { body } : {}),
    });
    const label = p + (extra['user-agent'] ? ' [جوّال]' : '');
    if (r.status === 0) { no(`${label} → لا استجابة (${r.err || 'شبكة'})`); continue; }
    const t = await r.text();
    if (/FUNCTION_INVOCATION_FAILED/.test(t)) no(`${label} → انهارت الدالّة`);
    else if (r.status >= 500) {
      /not configured|غير مفعّل|missing [A-Z_]+_API_KEY/.test(t)
        ? console.log(`  ⚠ ${label} → ${r.status} «مفتاح غائب» — إعداد لا انهيار`)
        : no(`${label} → ${r.status} (خطأ خادم)`);
    } else ok(`${label} → ${r.status}`);
  }
  // v-unverified-email: الجرد اليوميّ موصول (إعادة الكتابة ← system) — POST يُرفض ٤٠٥ بلا جرد؛ ٤٠٤ = غير موصول، والجدول يفشل بصمت.
  const sweepR = await get('/api/email-sweep', { method: 'POST', redirect: 'manual' });
  sweepR.status === 405 ? ok('/api/email-sweep [POST] → 405 (الجرد موصول ولم يُشغَّل)') : no('/api/email-sweep [POST] → ' + (sweepR.status || sweepR.err) + ' (المتوقّع ٤٠٥)');
  // v-funnel: عدّاد الزوّار موصول — بلا كتابة. الجسم نصّيّ كما يرسله sendBeacon: تقرير بلا رمز مالك ← ٤٠٣ (فالجسم قُرئ والباب مقفل)،
  // وحدث خارج القائمة ← ٢٠٤ بصمت. المسار يردّ ٢٠٤ حتّى عند العطل، فجسم لا يُقرأ يُسكت العدّ كلّه بلا أثر — و٤٠٣ هنا هو الدليل الوحيد من الخارج.
  const funnelPost = (body) => get('/api/system?action=funnel', { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body });
  const fnRep = await funnelPost('{"op":"report"}'), fnEv = await funnelPost('{"e":"smoke"}');
  fnRep.status === 403 ? ok('funnel [تقرير بلا رمز] → 403 (الجسم النصّيّ قُرئ، والتقرير للمالك وحده)') : no('funnel [تقرير بلا رمز] → ' + (fnRep.status || fnRep.err) + ' (المتوقّع ٤٠٣)');
  fnEv.status === 204 ? ok('funnel [حدث مجهول] → 204 (موصول، ولم يُكتب شيء)') : no('funnel [حدث مجهول] → ' + (fnEv.status || fnEv.err) + ' (المتوقّع ٢٠٤)');
}

// ⑧ v-ref-stores: رابط المالك ‎/?ref=omran‎ يُحوَّل إلى صفحة المتاجر (‎/app?ref=omran‎ — vercel.json redirects) لا إلى التطبيق؛
// و‎&install=1‎ (عودة أندرويد وماك من الصفحة نفسها) يفتح التطبيق وإلّا دار الزائر في حلقة؛ ودعوة غيره كما هي؛ ومعاينة الرابط بوستر المالك.
async function refStores() {
  console.log('⑧ رابط المالك ← المتاجر');
  const r = await get('/?ref=omran', { redirect: 'manual' });
  const loc = head(r, 'location');
  ([301, 302, 307, 308].includes(r.status) && /\/app\?ref=omran(&|$)/.test(loc))
    ? ok('/?ref=omran → ' + r.status + ' ' + loc) : no('/?ref=omran → ' + (r.status || r.err) + ' ' + loc + ' (المتوقّع تحويل إلى /app?ref=omran)');
  for (const p of ['/?ref=omran&install=1', '/?ref=smoke_probe']) {
    const x = await get(p, { redirect: 'manual' });
    x.status === 200 ? ok(p + ' → 200 (التطبيق)') : no(p + ' → ' + (x.status || x.err) + ' ' + head(x, 'location') + ' (المتوقّع ٢٠٠)');
  }
  const hub = await get('/app?ref=omran');
  const img = ((/<meta property="og:image" content="([^"]+)"/.exec(hub.status === 200 ? await hub.text() : '') || [])[1]) || '';
  if (!img) { no('/app?ref=omran بلا og:image (' + (hub.status || hub.err) + ')'); return; }
  let p = '';
  try { p = new URL(img).pathname; } catch (e) { p = ''; } // رابط غير صالح = ✗ أدناه
  const pic = p ? await get(p) : { status: 0, headers: new Map() };
  (pic.status === 200 && /^image\/jpeg/.test(head(pic, 'content-type')))
    ? ok('معاينة الرابط ' + p + ' → 200 ' + head(pic, 'content-type')) : no('معاينة الرابط ' + (p || img) + ' → ' + (pic.status || pic.err) + ' ' + head(pic, 'content-type'));
}

const vHash = await page();
await sw(vHash);
await login();
await gates();
await health();
await navRoutes();
await refStores();
await oauthOrigin();
await probe();
await identity();
console.log(`\n${fail === 0 ? '✓ الدخان أخضر' : '✗ الدخان أحمر'} — نجح ${pass} · فشل ${fail} · ${BASE}`);
process.exit(fail === 0 ? 0 : 1);
