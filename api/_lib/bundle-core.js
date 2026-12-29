// api/_lib/bundle-core.js — v-auto-bundle: منطق بناء الحزمة وحده، صرفًا بلا قرص ولا شبكة.
//
// المالك ١١ أكتوبر: «المزوّد يقرأ ويرفع ويدمج بنفسه، وClaude Code ما يكون الأساسيّ». العائق كان تقنيًّا: أجزاء
// الواجهة js/app-NN-*.js تُبنى إلى js/app.bundle.js بـnpm run bundle، ولا أداة في المحادثة تبنيها، فرفعة المزوّد
// تُفشل CI (verify) وتُبقي المعاينة قديمة — فيُحال كلّ تعديل واجهة إلى Claude Code على حساب Anthropic.
// هنا الخطوات نفسها التي ينفّذها scripts/build.mjs، يستدعيها هو (القرص) وgithub-write.js (شجرة GitHub) — مصدر
// واحد فلا تنحرف الحزمة المبنيّة على الخادم عن verify حرفًا.
'use strict';

const crypto = require('crypto');

const PART_NAME_RE = /^app-\d\d-.+\.js$/; // build.mjs: readdir('js') ثمّ هذا الفلتر — المجلّد وحده لا ما تحته
const PART_PATH_RE = /^js\/app-\d\d-[^/]+\.js$/;
const BUNDLE_PATH = 'js/app.bundle.js';
const LATE_PATH = 'js/app.late.js';

/* v-fast-boot (المالك ١ ديسمبر «ابدا» على «السرعة ٥٫٥: التطبيق يحمّل كلّ شي مرّة وحدة»): أجزاء أدوات لا تحتاجها الشاشة الأولى
   تُبنى في js/app.late.js، تحمّله app-98-late.js بعد DOMContentLoaded — فالمحادثة تجهز قبل أن يُحلَّل كود الاستوديوهات والفيديو.
   شرط الجزء هنا: لا يقرأ الإقلاع اسمًا منه (المستوى الأعلى ومعالجات DOMContentLoaded/load ونداءات الإقلاع غير المتزامنة)؛
   tests/fast-boot.test.cjs يحرس ذلك بقائمة مراجَعة. المحادثة والإرسال والمرفقات والترجمة والشريط والبطاقات تبقى في الأساسيّة. */
const LATE_PARTS = [
  'app-11-video.js', 'app-11-video-trends-data.js', 'app-11-video-trends.js',
  'app-12-fx-simple.js', 'app-12-studio-more.js', 'app-12-studios.js',
  'app-15-cx-brief.js', 'app-15-cx-ideas.js', 'app-15-cx-simple.js', 'app-15-floorplan.js',
  'app-16-snapbuild.js', 'app-24-codefix.js', 'app-25-tv.js', 'app-26-qibla.js', 'app-27-codescore.js',
  'app-30-maha-wave.js', 'app-32-video-watch.js', 'app-34-gen-wait.js', 'app-35-inspire.js', 'app-42-call-agent.js', 'app-43-maha-app.js',
  'app-44-office.js', 'app-45-song.js', 'app-46-song-video.js', 'app-46-tool-dock.js', 'app-47-song-own.js', 'app-48-song-cloud.js', 'app-49-song-cover.js', 'app-50-song-mind.js',
];
const LATE_SET = new Set(LATE_PARTS);

/* رأس الحزمة المؤجّلة وذيلها. الأجزاء كُتبت لتُنفَّذ قبل DOMContentLoaded وهنا تُنفَّذ بعده: app-98-late يعلّق مستمعي
   DOMContentLoaded/load المضافين أثناء التحميل ويناديهم بالترتيب بعد آخر ملفّ مؤجّل — كما كانوا بعد الحزمة الواحدة. */
const LATE_HEAD = '/* js/app.late.js — مولَّد من أجزاء LATE_PARTS في api/_lib/bundle-core.js ويحمّله app-98-late (v-fast-boot). لا تحرّره يدويًّا. */\n';
const LATE_TAIL = 'window.__omLatePartsOk = true;\n';
const MIN_PARTS = 18;
const HEX8 = /(?<![0-9a-f])[0-9a-f]{8}(?![0-9a-f])/;

function isPartPath(p) { return PART_PATH_RE.test(String(p || '').replace(/^\/+/, '')); }
function partNames(names) { return names.filter((n) => PART_NAME_RE.test(n)).sort(); }

/** parts: { 'app-01-x.js': text, ... } → { bundle, late, hash, count }. لا فاصل بين الأجزاء: كلّ جزء شريحة تنتهي بسطر جديد.
    bundle = الأجزاء الأساسيّة بترتيبها؛ late = أجزاء LATE_PARTS بترتيبها بين رأس وذيل (فارغ إن لم يوجد منها شيء).
    البصمة واحدة للملفّين (app-98-late يشتقّ رابط late من وسم الحزمة نفسه). */
function buildBundle(parts) {
  const names = partNames(Object.keys(parts || {}));
  if (names.length < MIN_PARTS) throw new Error('توقّعتُ ' + MIN_PARTS + ' جزءًا على الأقل، وجدتُ ' + names.length);
  const bundle = names.filter((n) => !LATE_SET.has(n)).map((n) => parts[n]).join('');
  const lateNames = names.filter((n) => LATE_SET.has(n));
  const late = lateNames.length ? LATE_HEAD + lateNames.map((n) => parts[n]).join('') + LATE_TAIL : '';
  const hash = crypto.createHash('sha256').update(bundle).update(late).digest('hex').slice(0, 8);
  return { bundle, late, hash, count: names.length, lateCount: lateNames.length };
}

// بصمة المحتوى تحكم الموضعين؛ العلامة اليدويّة (532- · -g534) تبقى ويُستبدل الرقم السداسيّ عشريّ وحده.
const stamp = (v, hash, fallback) => (HEX8.test(v) ? v.replace(HEX8, hash) : fallback);
function stampHtml(html, hash) { return String(html).replace(/(app\.(?:bundle|late)\.js\?v=)([^"']*)/g, (_, k, v) => k + stamp(v, hash, hash)); }
function stampSw(sw, hash) { return String(sw).replace(/(CACHE_NAME = ')([^']*)(')/, (_, a, v, z) => a + stamp(v, hash, 'omran-ai-builder-' + hash) + z); }

module.exports = { PART_NAME_RE, PART_PATH_RE, BUNDLE_PATH, LATE_PATH, LATE_PARTS, MIN_PARTS, isPartPath, partNames, buildBundle, stampHtml, stampSw };
