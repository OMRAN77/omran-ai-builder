'use strict';
/* v-send-split — تقييم الصيانة ٥: «دالّة إرسال واحدة ٣٦٠٠ سطر». ستّة فروع مستقلّة من __sendPromptCore (فيديو، شخصيّة متكلّمة، طوابع،
   تعديل صورة، توليد صورة، «اسأل الكلّ») صارت دوالّ __sendRoute* تأخذ ما تقرؤه من حالة الإرسال قيمًا. يثبت بمحلّل acorn أنّ النقل
   يساوي الإغلاق الأصليّ: كلّ اسم من نطاق __sendPromptCore تقرؤه الدالّة ممرَّر لها، ولا تعيد تعيين أيّ منه، والنداء يمرّر الأسماء نفسها
   ويُنهي الإرسال حين ينهيه الفرع؛ وأنّ tests/_send-split.cjs يعيد النصّ الأصليّ حرفيًّا (فاختبارات الفروع القائمة تختبر الكود نفسه). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');
const { unsplit } = require('./_send-split.cjs');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'js/app-09-attach.js'), 'utf8');
const P = { ecmaVersion: 'latest', sourceType: 'script', locations: true };
const ast = acorn.parse(SRC, P);
const routes = ast.body.filter((n) => n.type === 'FunctionDeclaration' && /^__sendRoute/.test(n.id.name));
const core = ast.body.find((n) => n.type === 'FunctionDeclaration' && n.id.name === '__sendPromptCore');

function pat(p, cb) { if (!p) return; if (p.type === 'Identifier') cb(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => pat(q.value || q.argument, cb)); else if (p.type === 'ArrayPattern') p.elements.forEach((e) => pat(e, cb)); else if (p.type === 'AssignmentPattern') pat(p.left, cb); else if (p.type === 'RestElement') pat(p.argument, cb); }
function each(n, f) { for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && f(c, k)); else if (v && typeof v.type === 'string') f(v, k); } }
function varsIn(n, cb) { if (!n || /Function/.test(n.type)) return; if (n.type === 'VariableDeclaration' && n.kind === 'var') n.declarations.forEach((d) => pat(d.id, cb)); each(n, (c) => varsIn(c, cb)); }
function lexical(list, cb) { for (const st of list) { if (st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') cb(st.id.name); if (st.type === 'VariableDeclaration' && st.kind !== 'var') st.declarations.forEach((d) => pat(d.id, cb)); } }

/* أسماء نطاق __sendPromptCore المرئيّة عند عقدة (مكان النداء) */
function visibleAt(node) {
  const vis = new Set(); varsIn(core.body, (x) => vis.add(x));
  const has = (n) => n.start <= node.start && n.end >= node.end;
  (function down(n) {
    if (n === node) return;
    if (n.type === 'BlockStatement') lexical(n.body, (x) => vis.add(x));
    if (n.type === 'SwitchCase') lexical(n.consequent, (x) => vis.add(x));
    if (n.type === 'CatchClause' && n.param) pat(n.param, (x) => vis.add(x));
    if (/^For(Of|In)?Statement$/.test(n.type)) { const d = n.init || n.left; if (d && d.type === 'VariableDeclaration') d.declarations.forEach((q) => pat(q.id, (x) => vis.add(x))); }
    each(n, (c) => { if (has(c)) { assert.ok(!/Function/.test(c.type), 'النداء داخل دالّة متداخلة'); down(c); } });
  })(core.body);
  return vis;
}
/* أسماء حرّة في جسم دالّة (غير مربوطة داخلها)، وما يُعاد تعيينه منها */
function freeIn(fn) {
  const used = new Set(), writes = new Set();
  const params = new Set(); fn.params.forEach((p) => pat(p, (x) => params.add(x)));
  (function walk(n, parent, key, bound) {
    let b = bound;
    const add = (names) => { if (names.length) { b = new Set(b); names.forEach((x) => b.add(x)); } };
    if (/Function/.test(n.type) && n !== fn) { const nm = []; n.params.forEach((p) => pat(p, (x) => nm.push(x))); if (n.id && n.type === 'FunctionExpression') nm.push(n.id.name); varsIn(n.body, (x) => nm.push(x)); if (n.body.type === 'BlockStatement') lexical(n.body.body, (x) => nm.push(x)); add(nm); }
    else if (n.type === 'BlockStatement') { const nm = []; lexical(n.body, (x) => nm.push(x)); add(nm); }
    else if (n.type === 'SwitchStatement') { const nm = []; n.cases.forEach((c) => lexical(c.consequent, (x) => nm.push(x))); add(nm); }
    else if (n.type === 'CatchClause' && n.param) { const nm = []; pat(n.param, (x) => nm.push(x)); add(nm); }
    else if (/^For(Of|In)?Statement$/.test(n.type)) { const d = n.init || n.left; if (d && d.type === 'VariableDeclaration') { const nm = []; d.declarations.forEach((q) => pat(q.id, (x) => nm.push(x))); add(nm); } }
    if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && !b.has(n.left.name)) writes.add(n.left.name);
    if (n.type === 'UpdateExpression' && n.argument.type === 'Identifier' && !b.has(n.argument.name)) writes.add(n.argument.name);
    if (n.type === 'Identifier') {
      const prop = (parent && parent.type === 'MemberExpression' && key === 'property' && !parent.computed) || (parent && (parent.type === 'Property' || parent.type === 'MethodDefinition') && key === 'key' && !parent.computed) || (parent && /^(Labeled|Break|Continue)Statement$/.test(parent.type));
      if (!prop && !b.has(n.name)) used.add(n.name);
    }
    each(n, (c, k) => walk(c, n, k, b));
  })(fn.body, fn, 'body', (() => { const s = new Set(); varsIn(fn.body, (x) => s.add(x)); lexical(fn.body.body, (x) => s.add(x)); return s; })());
  return { used, writes, params };
}
function callSite(name) {
  let hit = null;
  (function f(n) { if (hit) return; if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === name) { hit = n; return; } each(n, f); })(core.body);
  return hit;
}

test('١. الفروع التسعة خارج __sendPromptCore، وهي أقصر بـ١٦٠٠ سطر على الأقلّ', () => {
  assert.deepEqual(routes.map((r) => r.id.name).sort(), ['__sendRouteAdPoster', '__sendRouteAskAll', '__sendRouteImageEdit', '__sendRouteImageGen', '__sendRoutePhotoFetch', '__sendRouteStamps', '__sendRouteTalkChar', '__sendRouteVideo', '__sendRouteVideoAsk']); // v-send-split-2: +٣
  const lines = core.loc.end.line - core.loc.start.line;
  assert.ok(lines < 1970, 'أسطر __sendPromptCore: ' + lines); // v-send-split-2: ٢١٠٣ ← ١٩٦٢
  for (const r of routes) assert.ok(r.async && r.params.length === 1 && r.params[0].type === 'ObjectPattern', r.id.name);
});

test('٢. كلّ اسم من نطاق الإرسال تقرؤه الدالّة ممرَّر لها، ولا تعيد تعيين اسم ممرَّر، والنداء يمرّر الأسماء نفسها ويُرجع ما يُرجعه الفرع', () => {
  for (const r of routes) {
    const name = r.id.name;
    const call = callSite(name);
    assert.ok(call, 'نداء ' + name);
    const vis = visibleAt(call);
    const { used, writes, params } = freeIn(r);
    const missing = [...used].filter((x) => vis.has(x) && !params.has(x));
    assert.deepEqual(missing, [], name + ': أسماء من نطاق الإرسال غير ممرَّرة (كانت ستُقرأ عامّة أو ترمي)');
    assert.deepEqual([...writes].filter((x) => params.has(x)), [], name + ': تعيد تعيين اسم ممرَّر — لن يصل __sendPromptCore');
    const arg = call.arguments[0];
    assert.equal(arg.type, 'ObjectExpression');
    const passed = arg.properties.map((p) => { assert.ok(p.shorthand, name + ': تمرير بالاسم نفسه'); return p.key.name; });
    assert.deepEqual(passed.sort(), [...params].sort(), name + ': المعطى = المعامِلات');
    for (const x of passed) assert.ok(vis.has(x), name + ': ' + x + ' غير مرئيّ عند النداء');
    const line = SRC.slice(SRC.lastIndexOf('\n', call.start) + 1, SRC.indexOf('\n', SRC.indexOf('if(__r !== __SEND_FALLTHRU) return __r;', call.start)));
    assert.match(line, new RegExp('const __r = await ' + name + '\\(\\{[^)]*\\}\\);\\n\\s*if\\(__r !== __SEND_FALLTHRU\\) return __r;$'));
  }
});

test('٣. الفرع بلا return في آخره يُكمل الإرسال (__SEND_FALLTHRU)، وفي الدالّة لا this ولا arguments', () => {
  for (const r of routes) {
    const last = r.body.body[r.body.body.length - 1];
    assert.ok(last.type === 'ReturnStatement', r.id.name + ': آخرها return (الفرع نفسه أو __SEND_FALLTHRU)');
    let bad = 0;
    (function f(n, d) { if (/^Function(Declaration|Expression)$/.test(n.type) && n !== r) return; if (n.type === 'ThisExpression' || (n.type === 'Identifier' && n.name === 'arguments')) bad++; each(n, (c) => f(c)); })(r.body);
    assert.equal(bad, 0, r.id.name);
  }
});

test('٤. unsplit يعيد كلّ فرع مكانه نصًّا كما كان (اختبارات الفروع القائمة تقرأ منه)', () => {
  const back = unsplit(SRC);
  assert.ok(!back.includes('__sendRoute') && !back.includes('__SEND_FALLTHRU'));
  const b = acorn.parse(back, P).body.find((n) => n.type === 'FunctionDeclaration' && n.id.name === '__sendPromptCore');
  assert.ok(b.loc.end.line - b.loc.start.line > 3500, 'الدالّة الأصليّة كاملة');
  for (const r of routes) {
    const body = SRC.slice(r.body.start + 1, r.body.end - 1).replace(/\n  return __SEND_FALLTHRU;\n$/, '\n').replace(/\n$/, '');
    assert.ok(back.includes('{' + body + '}'), r.id.name + ' في مكانه');
  }
});
