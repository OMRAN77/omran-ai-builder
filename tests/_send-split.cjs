'use strict';
/* tests/_send-split.cjs — v-send-split: فروع __sendPromptCore الكبيرة صارت دوالّ __sendRoute* قبلها (js/app-09-attach.js).
   unsplit(src) يعيد كلّ فرع نصًّا داخل مكانه الأصليّ كما كان حرفيًّا: الاختبارات التي تقتطع كتلة فرع برأسها ونهايتها وتشغّلها في vm
   (مسار الفيديو، الشخصيّة المتكلّمة، الطوابع…) تبقى تختبر الكود نفسه. tests/send-split.test.cjs يثبت أنّ القلب دقيق. */
const acorn = require('acorn');

const CALL_RE = (name) => new RegExp('\\{\\n([ \\t]*)  const __r = await ' + name + '\\((\\{[^)]*\\})\\);\\n\\1  if\\(__r !== __SEND_FALLTHRU\\) return __r;\\n\\1\\}');

function unsplit(src) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' });
  const routes = ast.body.filter((n) => n.type === 'FunctionDeclaration' && /^__sendRoute[A-Z]\w*$/.test(n.id.name));
  if (!routes.length) return src;
  let out = src;
  for (const fn of routes.slice().reverse()) { // من الأسفل: إزالة الدالّة لا تحرّك مواضع ما قبلها
    const name = fn.id.name;
    let body = src.slice(fn.body.start + 1, fn.body.end - 1);
    body = body.replace(/\n  return __SEND_FALLTHRU;\n$/, '\n');
    body = body.replace(/\n$/, '');
    const cStart = src.lastIndexOf('/* v-send-split: ', fn.start);
    out = out.slice(0, cStart) + out.slice(fn.end + 1); // التعليق + الدالّة + سطرها
    const re = CALL_RE(name);
    if (!re.test(out)) throw new Error('نداء ' + name + ' بشكله غير موجود');
    out = out.replace(re, () => '{' + body + '}');
  }
  const h = out.indexOf('/* v-send-split (');
  const e = out.indexOf('const __SEND_FALLTHRU = Object.freeze({ fallthrough: true });\n', h);
  if (h >= 0 && e > h) out = out.slice(0, h) + out.slice(e + 'const __SEND_FALLTHRU = Object.freeze({ fallthrough: true });\n'.length);
  return out;
}
module.exports = { unsplit };
