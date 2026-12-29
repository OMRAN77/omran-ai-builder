// v-free-runaway (شكوى مستخدم ٢١ ديسمبر: سأل عن «بهارات أندومي… رامن وردي» فبدأ الردّ المجّانيّ بقائمة ثمّ انقلب عند
// «المـ» إلى أسطر تطويل «ـــــ» تملأ الشاشة بلا نهاية): نموذج علق يكرّر حرف حشو واحدًا (تطويل، شرطة، نقطة…). حارس بحالة
// أثناء البثّ: الذيل المكرَّر يُحجز ولا يُعرض حتّى يأتي بعده نصّ (خطّ فاصل «---» أو سطر تعبئة «____» قصير يمرّ كما هو)،
// وإن بلغ الحدّ فهو علوق: يُقطع البثّ ولا يرى المستخدم منه شيئًا. الحدّان: ٨٠ حرفًا متّصلًا، أو ٤٠٠ يفصلها بياض وحده.
'use strict';
const FILL = 'ـ_\\-–—─━═=~.·•*';
const TAIL_RE = new RegExp('([' + FILL + '])(?:[ \\t\\r\\n]*\\1)*[ \\t\\r\\n]*$');
const HOLD_FROM = 4, RUN_MAX = 80, TOTAL_MAX = 400;

function makeRunawayGuard() {
  let held = '';
  return {
    // يرجع { out: ما يُعرض الآن, runaway: علق النموذج؟ }
    push(chunk) {
      const s = held + String(chunk == null ? '' : chunk);
      held = '';
      const m = TAIL_RE.exec(s);
      if (!m) return { out: s, runaway: false };
      let total = 0, longest = 0;
      for (const part of m[0].split(/[ \t\r\n]+/)) { total += part.length; if (part.length > longest) longest = part.length; }
      if (longest >= RUN_MAX || total >= TOTAL_MAX) return { out: s.slice(0, m.index), runaway: true };
      if (total < HOLD_FROM) return { out: s, runaway: false };
      held = m[0];
      return { out: s.slice(0, m.index), runaway: false };
    },
    flush() { const r = held; held = ''; return r; }, // انتهى البثّ والذيل قصير: نصّ سليم يُعرض كما هو
  };
}

// ما يبقى من ردّ علق: السطر الأخير ناقص («• المـ») فيُحذف، ومعه نقاط القائمة الفارغة قبله.
function cleanCut(text) {
  const t = String(text == null ? '' : text);
  const i = t.lastIndexOf('\n');
  return (i >= 0 ? t.slice(0, i) : '').replace(/(?:\n[ \t]*(?:[-*•]|\d+[.)])?[ \t]*)+$/, '').replace(/\s+$/, '');
}

module.exports = { makeRunawayGuard, cleanCut, RUN_MAX, TOTAL_MAX };
