// cc-bridge/budget.mjs — v-mini: سقف الكلفة للجلسة كلّها لا لرسالة واحدة (المالك: «ابدأ بسقف 5 دولار»).
//
// سقف الحزمة (maxBudgetUsd) لكلّ نداء query() وحده، والجلسة المستأنفة تبدأ من صفر — فعشر رسائل بسقف ٥ = ٥٠ دولارًا.
// هنا: المصروف يُجمع باسم الجلسة في حالة الجسر (القرص الدائم)، وكلّ رسالة تأخذ ما بقي فقط. الأرقام تقدير الحزمة
// بأسعار القائمة، لا الفاتورة. وقد يتجاوز السقف بجولة واحدة: الحزمة تقف بعد الجولة التي تبلغه.
'use strict';

/* دولار لكلّ مليون رمز [إدخال، إخراج] — لتقدير تشغيل لم يصل نتيجته (أُوقف أو انهار) فقط؛ النموذج المجهول بأغلى سعر */
const PRICES = [[/haiku/i, 1, 5], [/sonnet/i, 3, 15], [/opus/i, 5, 25]];
export function estimateCost(model, usage) {
  const p = PRICES.find((x) => x[0].test(String(model || ''))) || [null, 10, 50];
  const u = usage || {}, n = (v) => Math.max(0, Number(v) || 0);
  return (n(u.input_tokens) * p[1] + n(u.cache_creation_input_tokens) * p[1] * 2 + n(u.cache_read_input_tokens) * p[1] * 0.1 + n(u.output_tokens) * p[2]) / 1e6;
}

/** سقف الجلسة من CC_MAX_BUDGET_USD: رقم موجب، وكلّ ما عداه (فارغ، صفر، نصّ) = ٥. لا قيمة تلغي السقف. */
export const sessionCap = (v) => (Number(v) > 0 && Number.isFinite(Number(v)) ? Number(v) : 5);

/** سجلّ مصروف الجلسات فوق كائن الحالة المحفوظ (state.spend = { <جلسة>: { usd, chars, at } }). */
export function createBudget({ cap, state, save }) {
  const KEEP = 60;
  const book = () => { const s = state(); if (!s.spend || typeof s.spend !== 'object') s.spend = {}; return s.spend; };
  const row = (sid) => (sid && Object.hasOwn(book(), sid) ? book()[sid] : null) || { usd: 0, chars: 0 };
  /* أحدث ٦٠ جلسة تبقى، والأقدم تُنسى */
  const trim = (b) => { const ids = Object.keys(b); if (ids.length > KEEP) for (const k of ids.sort((x, y) => (b[x].at || 0) - (b[y].at || 0)).slice(0, ids.length - KEEP)) delete b[k]; };
  function add(sid, d) {
    if (!sid) return;
    const b = book(), r = row(sid);
    b[sid] = { usd: r.usd + Math.max(0, Number(d.usd) || 0), chars: r.chars + Math.max(0, Number(d.chars) || 0), at: Date.now() };
    trim(b);
  }
  /** تشغيل واحد: يُحفظ تقديره أوّلًا بأوّل (انهيار أو إيقاف لا يضيّعه)، ثمّ تحلّ كلفة الحزمة محلّه عند النتيجة. */
  function run(sessionId) {
    let sid = String(sessionId || ''), est = 0, booked = 0, final = null, chars = 0;
    const seen = new Map();
    const book1 = (total) => { const d = total - booked; if (!sid || !d) return; const b = book(), r = row(sid); b[sid] = { usd: Math.max(0, r.usd + d), chars: r.chars, at: Date.now() }; booked = total; trim(b); };
    return {
      session(id) { /* جلسة بدأت، أو بديلة عن مفقودة: المصروف ينتقل معها فلا يُصفَّر السقف */
        const next = String(id || ''); if (!next || next === sid) return;
        const old = sid; sid = next;
        if (old) { const r = row(old); add(sid, { usd: r.usd, chars: r.chars }); delete book()[old]; } else { book1(final == null ? est : final); if (chars) add(sid, { chars }); }
        save();
      },
      message(id, model, usage) { /* الرسالة الواحدة تصل مجزّأة بالمعرّف نفسه: الأكبر لا الجمع */
        if (final != null || !usage) return;
        const c = estimateCost(model, usage), k = String(id || seen.size), was = seen.get(k) || 0;
        if (c <= was) return;
        seen.set(k, c); est += c - was; book1(est); save();
      },
      result(usd) { const n = Number(usd); if (!Number.isFinite(n) || n < 0) return; if (n === 0 && est > 0) return; final = n; book1(final); save(); },
      addChars(n) { if (sid) add(sid, { chars: n }); else chars += n; save(); },
      chars: () => row(sid).chars + (sid ? 0 : chars),
      spent: () => row(sid).usd,
    };
  }
  return { cap, run, spent: (sid) => row(sid).usd, left: (sid) => Math.max(0, cap - row(sid).usd) };
}

/** أقلّ ما تبدأ به رسالة: دونه تُرفض بدل أن تُقطع عند أوّل جولة */
export const MIN_LEFT = 0.05;
export const capText = (cap) => 'وصلت هذه الجلسة إلى سقف ' + cap + '$ فوقفتُ. للمتابعة اكتب «جلسة جديدة» ثمّ أعد الطلب (السقف من CC_MAX_BUDGET_USD في Railway).';
