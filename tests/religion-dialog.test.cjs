'use strict';
/* v-religion-dialog — المالك ٢ ديسمبر (لقطة «تفسير الأحلام»): «كل مايخص هذي الاشياء الدينيه ويكون فيها حوار بين الاثنين».
   الأداة صارت حوارًا: بعد الجواب يكتب في الحقل نفسه متابعته، والنموذج يرى ما سبق؛ والحوار يتّسع لكلّ ما يتّصل بالدين.
   بلا أزرار ولا تبويبات جديدة («مااريد ازرار زياده»)، وتبديل التبويب أو إعادة الفتح = حوار جديد. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const ST = read('js/app-12-studios.js');
const RELIGION = ST.slice(ST.indexOf('/* ---------- 🕌 Religious Insights'), ST.indexOf('/* ---------- 📧 AI Email Assistant'));
const DREAM = (RELIGION.match(/\n\s*dream: '([^']+)'/) || [])[1];

/* DOM مصغّر فيه createElement وappendChild حتّى تُبنى أدوار الحوار */
function el(id, extra) {
  const ls = {}; const cls = new Set();
  const e = Object.assign({
    id, style: {}, dataset: {}, disabled: false, value: '', offsetHeight: 34, scrollHeight: 32, children: [], className: '',
    classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c), toggle: (c, on) => { const v = on === undefined ? !cls.has(c) : !!on; if (v) cls.add(c); else cls.delete(c); return v; } },
    addEventListener: (ty, f) => { (ls[ty] = ls[ty] || []).push(f); },
    fire: (ty, ev) => Promise.all((ls[ty] || []).map((f) => f(ev || { target: e }))),
    setAttribute: (k, v) => { e['attr:' + k] = v; },
    closest: () => null, querySelector: () => null, querySelectorAll: () => [],
    appendChild: (c) => { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); c.parentNode = e; e.children.push(c); return c; },
    removeChild: (c) => { e.children.splice(e.children.indexOf(c), 1); return c; },
  }, extra || {});
  Object.defineProperty(e, 'previousSibling', { get: () => { const p = e.parentNode; return p ? p.children[p.children.indexOf(e) - 1] || null : null; } });
  let txt = '';
  Object.defineProperty(e, 'textContent', { get: () => txt + e.children.map((c) => c.textContent).join(''), set: (v) => { txt = String(v); e.children.length = 0; } });
  return e;
}
function ctx() {
  const tabs = ['verse', 'hadith', 'dream'].map((tool) => { const b = el('tab-' + tool); b.dataset.tool = tool; b.closest = () => b; return b; });
  const els = {
    religionModal: el('religionModal'), btnReligion: el('btnReligion'), religionCloseBtn: el('religionCloseBtn'),
    religionGenerateBtn: el('religionGenerateBtn'), religionInputLabel: el('religionInputLabel'),
    religionInput: el('religionInput'), religionStatus: el('religionStatus'), religionResult: el('religionResult'),
    religionTabs: el('religionTabs', { querySelectorAll: () => tabs }),
  };
  /* اللوحة بترتيب القالب: الحقل (عنوانه داخله) ← «فسّر» ← الحالة ← النتيجة */
  const panel = el('panel'); const inputBox = el('inputBox');
  inputBox.appendChild(els.religionInputLabel);
  [inputBox, els.religionGenerateBtn, els.religionStatus, els.religionResult].forEach((n) => panel.appendChild(n));
  els.panel = panel; els.inputBox = inputBox;
  const calls = [];
  const c = {
    console, Promise, Error, String, Math, AbortController,
    document: { createElement: () => el('') },
    $: (sel) => els[sel.replace(/^#/, '')] || null, t: (k) => k, __swallow() {}, closeHeaderMenu() {},
    renderStreamingAssistant: (e, txt) => { e.textContent = txt; },
    buildSpokenWordSpans: (e, txt) => { e.textContent = txt; },
    callAIWithFallback: (messages, onDelta, pref, opts) => new Promise((resolve, reject) => { calls.push({ messages, onDelta, opts, resolve, reject }); }),
  };
  vm.createContext(c); vm.runInContext(RELIGION, c);
  return { els, tabs, calls };
}
const tick = () => new Promise((r) => setImmediate(r));
async function ask(s, q, reply) {
  s.els.religionInput.value = q;
  const d = s.els.religionGenerateBtn.fire('click');
  await tick();
  const call = s.calls[s.calls.length - 1];
  if (reply instanceof Error) call.reject(reply); else call.resolve({ reply });
  await d;
  return call;
}

test('١. الحوار: المتابعة ترسل ما سبق، والأدوار تُبنى سؤالًا ثمّ جوابًا، والحقل يفرغ ويصير حقل متابعة', async () => {
  const s = ctx();
  await s.els.btnReligion.fire('click');
  await s.els.religionTabs.fire('click', { target: s.tabs[2] });
  assert.equal(s.els.religionInputLabel.textContent, 'religionInputLabelDream');
  const c1 = await ask(s, 'حلمت أني أحدد لحيتي', 'تحديد اللحية يرمز إلى الترتيب');
  assert.equal(c1.messages.length, 2, 'الدور الأوّل: النظام والسؤال');
  assert.ok(c1.messages[0].content.startsWith(DREAM) && c1.messages[0].content.includes('[حوار متواصل]'), 'موجّه التبويب كما هو وبعده ملاحظة الحوار');
  assert.equal(s.els.religionInput.value, '', 'الحقل يفرغ للردّ التالي');
  assert.equal(s.els.religionInputLabel.textContent, 'religionFollowLabel');
  assert.equal(s.els.religionInput['attr:placeholder'], 'religionFollowPlaceholder');
  const c2 = await ask(s, 'وإذا كانت بيضاء؟', 'البياض وقار');
  assert.deepEqual(JSON.parse(JSON.stringify(c2.messages.slice(1).map((m) => [m.role, m.content]))), [
    ['user', 'حلمت أني أحدد لحيتي'], ['assistant', 'تحديد اللحية يرمز إلى الترتيب'], ['user', 'وإذا كانت بيضاء؟'],
  ], 'المتابعة ترى الدور السابق');
  const kids = s.els.religionResult.children;
  assert.deepEqual(kids.map((k) => k.className), ['relQ', 'msg-text relA', 'relQ', 'msg-text relA']);
  assert.equal(kids[2].textContent, 'وإذا كانت بيضاء؟');
  assert.equal(kids[1].textContent, 'تحديد اللحية يرمز إلى الترتيب', 'الجواب الأوّل باقٍ في الحوار');
  assert.equal(kids[3].textContent, 'البياض وقار');
});

test('٢. تبديل التبويب أو إعادة الفتح = حوار جديد بعنوان التبويب', async () => {
  const s = ctx();
  await s.els.btnReligion.fire('click');
  await ask(s, 'البقرة 255', 'آية الكرسي');
  await s.els.religionTabs.fire('click', { target: s.tabs[1] });
  assert.equal(s.els.religionInputLabel.textContent, 'religionInputLabelHadith');
  assert.equal(s.els.religionResult.children.length, 0);
  const c = await ask(s, 'إنّما الأعمال بالنيّات', 'حديث صحيح');
  assert.equal(c.messages.length, 2, 'لا شيء من حوار التبويب السابق');
  await s.els.religionCloseBtn.fire('click');
  await s.els.btnReligion.fire('click');
  const c2 = await ask(s, 'من الراوي؟', 'عمر');
  assert.equal(c2.messages.length, 2, 'إعادة الفتح تبدأ من جديد');
});

test('٣. متابعة فشلت بلا كلمة: لا يبقى سطرها معلّقًا ولا تدخل الحوار، والحوار السابق ظاهر', async () => {
  const s = ctx();
  await s.els.btnReligion.fire('click');
  await ask(s, 'البقرة 255', 'آية الكرسي');
  await ask(s, 'وما فضلها؟', new Error('انقطع'));
  assert.equal(s.els.religionStatus.textContent, 'religionError');
  assert.equal(s.els.religionResult.style.display, 'block');
  assert.equal(s.els.religionResult.children.length, 2, 'الدور الفاشل أُزيل');
  assert.equal(s.els.religionInput.value, 'وما فضلها؟', 'السؤال يبقى في الحقل ليعيده');
  const c = await ask(s, 'وما فضلها؟', 'أعظم آية');
  assert.equal(c.messages.length, 4, 'الدور الفاشل لم يدخل التاريخ');
});

test('٤. الحوار يتّسع لكلّ ما يتّصل بالدين، بلا أزرار ولا تبويبات جديدة، ومفتاحا المتابعة في ١٤ لغة', () => {
  const note = (RELIGION.match(/const DIALOG_NOTE = '([^']+)'/) || [])[1] || '';
  for (const w of ['العقيدة', 'العبادات', 'الأحكام', 'السيرة', 'الأنبياء', 'الأدعية', 'مقارنة الأديان', 'أهل العلم']) assert.ok(note.includes(w), 'ملاحظة الحوار: ' + w);
  const core = read('js/partials-core.js');
  const modal = core.slice(core.indexOf('id="religionModal"'), core.indexOf('<div id="emailAssistModal"'));
  assert.equal((modal.match(/<button/g) || []).length, 6, 'إغلاق + ٣ تبويبات + ميكروفون + «فسّر» — لا زرّ جديد');
  const ar = read('js/app-03-i18n-data.js');
  assert.equal((ar.match(/religionFollowLabel:/g) || []).length, 2, 'العربيّة والإنجليزيّة');
  assert.equal((ar.match(/religionFollowPlaceholder:/g) || []).length, 2);
  for (const L of ['bn', 'es', 'fil', 'fr', 'hi', 'id', 'ml', 'ne', 'ru', 'tr', 'ur', 'zh']) {
    const f = read('i18n/' + L + '.js');
    assert.match(f, /"?religionFollowLabel"?\s*:/, L);
    assert.match(f, /"?religionFollowPlaceholder"?\s*:/, L);
  }
});

/* المالك: «الحوار يكمل تحت مش فوق نفس الدردشة» */
test('٥. بعد أوّل جواب ينزل الحقل و«فسّر» تحت الحوار كالدردشة، والتبويب الجديد يرجع الترتيب الأصليّ', async () => {
  const s = ctx();
  const order = () => s.els.panel.children.map((n) => n.id).join(' ');
  await s.els.btnReligion.fire('click');
  assert.equal(order(), 'inputBox religionGenerateBtn religionStatus religionResult', 'قبل الحوار كما كان');
  await ask(s, 'حلمت أني أحدد لحيتي', 'جواب');
  assert.equal(order(), 'religionResult religionStatus inputBox religionGenerateBtn', 'الحقل و«فسّر» تحت الحوار');
  await ask(s, 'وإذا كانت بيضاء؟', 'جواب ٢');
  assert.equal(order(), 'religionResult religionStatus inputBox religionGenerateBtn', 'ويبقيان تحت مع كلّ متابعة');
  assert.equal(s.els.religionResult.children.length, 4);
  await s.els.religionTabs.fire('click', { target: s.tabs[0] });
  assert.equal(order(), 'inputBox religionGenerateBtn religionStatus religionResult', 'تبويب جديد = الترتيب الأصليّ');
});
